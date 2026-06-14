const { app, BrowserWindow, shell, nativeTheme, ipcMain } = require("electron");
const path = require("path");
const { spawn } = require("child_process");

const isDev = !app.isPackaged;
nativeTheme.themeSource = "dark";

// ─── PowerShell helper (UTF-16 LE encoded to avoid escaping) ────────────────

function ps(script) {
  return new Promise((resolve, reject) => {
    const buf = Buffer.from(script, "utf16le");
    const encoded = buf.toString("base64");
    const child = spawn("powershell", [
      "-NoProfile", "-NonInteractive", "-EncodedCommand", encoded,
    ], { timeout: 15000 });
    let stderr = "";
    child.stderr.on("data", (d) => (stderr += d.toString()));
    child.on("close", (code) => {
      if (code !== 0) reject(new Error(stderr || `PowerShell exit ${code}`));
      else resolve();
    });
    child.on("error", reject);
  });
}

// ─── Robot action executor ───────────────────────────────────────────────────

async function executeRobotAction(action) {
  switch (action.type) {
    case "move": {
      await ps(`
Add-Type -AssemblyName System.Windows.Forms
[System.Windows.Forms.Cursor]::Position = [System.Drawing.Point]::new(${Math.round(action.x)}, ${Math.round(action.y)})
      `);
      break;
    }

    case "click":
    case "rightclick":
    case "doubleclick": {
      const isRight = action.type === "rightclick";
      const downFlag = isRight ? 8 : 2;
      const upFlag = isRight ? 16 : 4;
      const times = action.type === "doubleclick" ? 2 : 1;
      const clicks = Array(times).fill(`
[User32Mouse]::mouse_event(${downFlag}, 0, 0, 0, 0)
[User32Mouse]::mouse_event(${upFlag}, 0, 0, 0, 0)
Start-Sleep -Milliseconds 60
`).join("");
      await ps(`
try { Add-Type -TypeDefinition @"
using System.Runtime.InteropServices;
public class User32Mouse {
  [DllImport("user32.dll")] public static extern void mouse_event(int f, int x, int y, int b, int e);
}
"@ } catch {}
${clicks}
      `);
      break;
    }

    case "type": {
      // Use clipboard for reliable unicode text input
      const text = (action.text ?? "").replace(/'/g, "''");
      await ps(`
Set-Clipboard -Value '${text}'
Start-Sleep -Milliseconds 80
$wsh = New-Object -ComObject WScript.Shell
$wsh.SendKeys('^v')
      `);
      break;
    }

    case "key": {
      // SendKeys notation: {ENTER} {ESC} {TAB} {F1}-{F12} ^ = Ctrl % = Alt + = Shift
      // Special: {WIN} for Windows key
      if (action.key === "{WIN}" || action.key === "{LWIN}") {
        await ps(`
try { Add-Type -TypeDefinition @"
using System.Runtime.InteropServices;
public class User32Kbd {
  [DllImport("user32.dll")] public static extern void keybd_event(byte vk, byte scan, int flags, int extra);
}
"@ } catch {}
[User32Kbd]::keybd_event(0x5B, 0, 0, 0)
Start-Sleep -Milliseconds 100
[User32Kbd]::keybd_event(0x5B, 0, 2, 0)
        `);
      } else {
        const key = (action.key ?? "").replace(/'/g, "''");
        await ps(`
$wsh = New-Object -ComObject WScript.Shell
$wsh.SendKeys('${key}')
        `);
      }
      break;
    }

    case "scroll": {
      const amount = Math.round((action.amount ?? 3) * 120);
      await ps(`
try { Add-Type -TypeDefinition @"
using System.Runtime.InteropServices;
public class User32Scroll {
  [DllImport("user32.dll")] public static extern void mouse_event(int f, int x, int y, int b, int e);
  public const int MOUSEEVENTF_WHEEL = 0x800;
}
"@ } catch {}
[User32Scroll]::mouse_event([User32Scroll]::MOUSEEVENTF_WHEEL, 0, 0, ${amount}, 0)
      `);
      break;
    }

    case "sleep": {
      await new Promise((r) => setTimeout(r, action.ms ?? 500));
      break;
    }

    default:
      break;
  }
}

// ─── IPC handler ─────────────────────────────────────────────────────────────

ipcMain.handle("robot:execute", async (_event, actions) => {
  const results = [];
  for (const action of actions) {
    try {
      await executeRobotAction(action);
      results.push({ type: action.type, success: true });
    } catch (err) {
      results.push({ type: action.type, success: false, error: err.message });
    }
  }
  return results;
});

// ─── Window ──────────────────────────────────────────────────────────────────

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 800,
    minWidth: 820,
    minHeight: 600,
    show: false,
    backgroundColor: "#0d1117",
    autoHideMenuBar: true,
    title: "JARVIS",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: path.join(__dirname, "preload.cjs"),
      webSecurity: true,
    },
  });

  win.once("ready-to-show", () => { win.show(); win.focus(); });

  // Mikrofon- und Kamerazugriff automatisch erlauben
  win.webContents.session.setPermissionRequestHandler((_webContents, permission, callback) => {
    const allowed = ["media", "microphone", "camera", "audioCapture"];
    callback(allowed.includes(permission));
  });

  if (isDev) {
    win.loadURL("http://localhost:5173");
  } else {
    win.loadFile(path.join(__dirname, "..", "dist-electron-renderer", "index.html"));
  }

  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

app.whenReady().then(() => {
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

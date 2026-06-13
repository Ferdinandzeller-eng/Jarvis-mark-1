const { app, BrowserWindow, shell, nativeTheme } = require("electron");
const path = require("path");

const isDev = !app.isPackaged;
nativeTheme.themeSource = "dark";

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 800,
    minWidth: 820,
    minHeight: 600,
    show: false, // kein weißer Flash beim Start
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

  // Erst anzeigen wenn fertig gerendert
  win.once("ready-to-show", () => {
    win.show();
    win.focus();
  });

  if (isDev) {
    win.loadURL("http://localhost:5173");
  } else {
    win.loadFile(path.join(__dirname, "..", "dist-electron-renderer", "index.html"));
  }

  // Externe Links im System-Browser öffnen, nicht in Electron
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

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("jarvis", {
  executeActions: (actions) => ipcRenderer.invoke("robot:execute", actions),
  platform: process.platform,
});

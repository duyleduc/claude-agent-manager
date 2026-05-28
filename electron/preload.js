// Bridge between the sandboxed renderer (public/index.html) and the Electron
// main process. Only the explicitly-exposed methods are reachable from the
// page; the page never sees Node APIs directly.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electron', {
  // Returns the picked absolute path, or null if the user canceled.
  pickFolder: () => ipcRenderer.invoke('pick-folder')
});

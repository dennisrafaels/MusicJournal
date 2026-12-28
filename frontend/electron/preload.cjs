const { contextBridge, ipcRenderer } = require('electron');

// Safely expose Electron IPC methods to the React frontend via window.electronAPI
contextBridge.exposeInMainWorld('electronAPI', {
  logAction: (payload) => ipcRenderer.invoke('log:write', payload),
  readLogs: () => ipcRenderer.invoke('log:read'),
  openLogFolder: () => ipcRenderer.invoke('log:open-folder'),
  exportJournal: (payload) => ipcRenderer.invoke('journal:export', payload),
});

const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs');

function getLogFilePath() {
  return path.join(app.getPath('userData'), 'music-journal-activity.log');
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 820,
    backgroundColor: '#fffdf5',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  const loadDist = process.env.ELECTRON_LOAD_DIST === '1';
  if (loadDist) {
    win.loadFile(path.join(__dirname, '..', '..', 'web_src', 'musicjournal-web', 'dist', 'index.html'));
  } else {
    const startUrl = process.env.ELECTRON_START_URL || 'http://127.0.0.1:3000';
    win.loadURL(startUrl);
  }
}

// IPC 1: Append client-side user actions to a local log file
ipcMain.handle('log:write', async (_event, { action, details }) => {
  const logPath = getLogFilePath();
  const line = `[${new Date().toISOString()}] ${action} ${JSON.stringify(details || {})}\n`;
  await fs.promises.appendFile(logPath, line, 'utf8');
  return { ok: true, logPath };
});

// IPC 2: Read the local activity log file
ipcMain.handle('log:read', async () => {
  const logPath = getLogFilePath();
  let content = '';
  if (fs.existsSync(logPath)) {
    content = await fs.promises.readFile(logPath, 'utf8');
  }
  return { logPath, content };
});

// IPC 3: Reveal the local log file in Finder / File Explorer
ipcMain.handle('log:open-folder', async () => {
  const logPath = getLogFilePath();
  if (!fs.existsSync(logPath)) {
    await fs.promises.writeFile(logPath, '', 'utf8');
  }
  shell.showItemInFolder(logPath);
  return true;
});

// IPC 4: Export user's Music Journal to a chosen local JSON file
ipcMain.handle('journal:export', async (_event, payload) => {
  const { canceled, filePath } = await dialog.showSaveDialog({
    title: 'Export Music Journal',
    defaultPath: 'music-journal-export.json',
    filters: [{ name: 'JSON Files', extensions: ['json'] }],
  });
  if (canceled || !filePath) return { saved: false };
  await fs.promises.writeFile(filePath, JSON.stringify(payload, null, 2), 'utf8');
  return { saved: true, path: filePath };
});

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

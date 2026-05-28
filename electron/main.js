// Electron main process. Boots the existing Express + WebSocket server
// in-process on an OS-assigned port, then opens a BrowserWindow pointed at
// it. Native modules (node-pty, better-sqlite3) run in this process.
const { app, BrowserWindow, Menu, dialog, ipcMain, shell } = require('electron');
const path = require('path');

// Persist the SQLite DB under the app's userData folder so a packaged build
// (.dmg / .exe) doesn't dump files into the working directory. Set BEFORE
// requiring server.js, because the DB is opened at module init time.
process.env.DB_PATH = path.join(app.getPath('userData'), 'claude-sessions.db');

const { startServer, shutdown } = require('../server.js');

let mainWindow = null;
let serverPort = null;
let quitting = false;

async function createWindow() {
  if (!serverPort) {
    // port: 0 → OS assigns a free port. Avoids clashing with anything
    // already on :3000 and removes the user-configurable-port headache.
    serverPort = await startServer({ port: 0 });
  }

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    title: 'Claude Agent Manager',
    backgroundColor: '#0f172a',
    show: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.loadURL(`http://localhost:${serverPort}`);

  // External links open in the user's default browser, not inside Electron.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => { mainWindow = null; });
}

// Native folder picker — much better UX than typing absolute paths.
ipcMain.handle('pick-folder', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
    title: 'Select project folder for this agent'
  });
  if (result.canceled || !result.filePaths.length) return null;
  return result.filePaths[0];
});

app.whenReady().then(() => {
  Menu.setApplicationMenu(buildMenu());
  createWindow();
});

app.on('window-all-closed', () => {
  // macOS convention: keep app alive when all windows close; user quits via menu.
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

// Clean shutdown: stop every PTY and close SQLite before the process exits.
app.on('before-quit', async (event) => {
  if (quitting) return;
  quitting = true;
  event.preventDefault();
  try {
    await shutdown();
  } catch (e) {
    console.error('shutdown error', e);
  }
  app.exit(0);
});

function buildMenu() {
  const isMac = process.platform === 'darwin';
  return Menu.buildFromTemplate([
    ...(isMac ? [{ role: 'appMenu' }] : []),
    {
      label: 'File',
      submenu: [
        isMac ? { role: 'close' } : { role: 'quit' }
      ]
    },
    { role: 'editMenu' },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'resetZoom' },
        { role: 'zoomIn' },
        { role: 'zoomOut' },
        { type: 'separator' },
        { role: 'togglefullscreen' }
      ]
    },
    { role: 'windowMenu' }
  ]);
}

const { app, BrowserWindow, nativeImage } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  // 从 SVG 数据创建图标
  const icon = nativeImage.createFromPath(path.join(__dirname, '..', 'assets', 'icon.png'));

  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    title: 'Z的工作台',
    icon,
    show: false,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#f2f3f7',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});

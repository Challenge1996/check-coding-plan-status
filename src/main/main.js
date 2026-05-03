const { app, BrowserWindow } = require('electron');
const path = require('path');

console.log('=== 应用启动 ===');

let mainWindow;

function createWindow() {
  console.log('创建窗口...');
  
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    title: 'Coding Plan 额度查询工具',
    icon: path.join(__dirname, '../assets/icon.png'),
  });

  console.log('打开开发者工具...');
  mainWindow.webContents.openDevTools();

  console.log('加载页面:', path.join(__dirname, '../renderer/index.html'));
  mainWindow.loadFile(path.join(__dirname, '../renderer/index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  console.log('App ready, 设置 IPC handlers...');
  
  try {
    const { setupIpcHandlers } = require('./ipc-handlers');
    setupIpcHandlers();
    console.log('IPC handlers 设置成功');
  } catch (error) {
    console.error('设置 IPC handlers 失败:', error);
  }
  
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

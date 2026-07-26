const { contextBridge } = require('electron');

// 预留：如果未来需要暴露安全的 Node API 给渲染进程，可在此扩展
contextBridge.exposeInMainWorld('electronAPI', {
  platform: process.platform,
});

'use strict';
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('qrkit', {
  loadData: () => ipcRenderer.invoke('data:load'),
  saveData: (data) => ipcRenderer.invoke('data:save', data),
  authStatus: () => ipcRenderer.invoke('auth:status'),
  createPassword: (pw) => ipcRenderer.invoke('auth:create', pw),
  verifyPassword: (pw) => ipcRenderer.invoke('auth:verify', pw),
  changePassword: (oldPw, newPw) => ipcRenderer.invoke('auth:change', oldPw, newPw),
  toggleFullscreen: () => ipcRenderer.invoke('window:toggle-fullscreen'),
  isFullscreen: () => ipcRenderer.invoke('window:is-fullscreen'),
  appInfo: () => ipcRenderer.invoke('app:info'),
  onOpenSettings: (cb) => ipcRenderer.on('open-settings', () => cb()),
  onFullscreenChange: (cb) => ipcRenderer.on('fullscreen-changed', (_e, v) => cb(v))
});

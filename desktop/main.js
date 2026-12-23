'use strict';
const { app, BrowserWindow, ipcMain, Menu, shell } = require('electron');
const path = require('path');
const { createStore } = require('./lib/store');
const auth = require('./lib/auth');
const { normalizeData } = require('./src/logic');
const defaults = require('./src/defaults');

// Dữ liệu nằm ở %APPDATA%\QRKit (bản cài đặt và bản portable dùng chung).
app.setPath('userData', path.join(app.getPath('appData'), 'QRKit'));
if (process.platform === 'win32') app.setAppUserModelId('vn.thhieu.qrkit');

const DATA_FILE = 'du-lieu.json';
const AUTH_FILE = 'mat-khau.json';
// Shortcut "QR Kit - Cài đặt" mở app kèm tham số này để vào thẳng Cài đặt (vẫn hỏi mật khẩu).
const SETTINGS_ARG = '--cai-dat';

let win = null;
let store = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', (_e, argv) => {
    if (!win) return;
    if (argv.includes(SETTINGS_ARG)) win.webContents.send('open-settings');
    if (win.isMinimized()) win.restore();
    win.focus();
  });
  app.whenReady().then(start);
  app.on('window-all-closed', () => app.quit());
}

function start() {
  store = createStore(app.getPath('userData'));
  Menu.setApplicationMenu(null);
  registerIpc();

  win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 720,
    minHeight: 480,
    show: false,
    title: 'QR Kit',
    icon: path.join(__dirname, 'src', 'assets', 'logo.png'),
    backgroundColor: '#f5f4f1',
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false
    }
  });

  // Mở lên là toàn màn hình, người dân chỉ thấy mã. Phóng to trước để khi thu nhỏ vẫn là cửa sổ lớn.
  win.once('ready-to-show', () => { win.maximize(); win.show(); win.setFullScreen(true); });

  // F11 bật/tắt toàn màn hình (bắt cả khi đang gõ trong ô nhập). Esc cố ý không thoát toàn màn hình.
  win.webContents.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown' || input.key !== 'F11') return;
    event.preventDefault();
    win.setFullScreen(!win.isFullScreen());
  });
  const sendFs = () => win.webContents.send('fullscreen-changed', win.isFullScreen());
  win.on('enter-full-screen', sendFs);
  win.on('leave-full-screen', sendFs);

  // Không cho trang tự chuyển đi nơi khác hay mở cửa sổ mới.
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadFile(path.join(__dirname, 'src', 'index.html'));
}

function registerIpc() {
  // Chưa có dữ liệu (mở lần đầu) thì dùng danh mục có sẵn.
  ipcMain.handle('data:load', () => normalizeData(store.read(DATA_FILE, { items: defaults })));

  ipcMain.handle('data:save', (_e, data) => {
    store.write(DATA_FILE, normalizeData(data));
    return true;
  });

  ipcMain.handle('auth:status', () => ({ hasPassword: store.exists(AUTH_FILE), minLength: auth.MIN_LENGTH }));

  ipcMain.handle('auth:create', (_e, pw) => {
    if (store.exists(AUTH_FILE)) return { ok: false, error: 'Đã có mật khẩu rồi.' };
    const err = auth.checkNewPassword(pw);
    if (err) return { ok: false, error: err };
    store.write(AUTH_FILE, auth.hashPassword(pw));
    return { ok: true };
  });

  ipcMain.handle('auth:verify', async (_e, pw) => {
    const ok = auth.verifyPassword(pw, store.read(AUTH_FILE, null));
    if (!ok) await new Promise((r) => setTimeout(r, 700)); // chậm lại khi đoán sai
    return ok;
  });

  ipcMain.handle('auth:change', (_e, oldPw, newPw) => {
    if (!auth.verifyPassword(oldPw, store.read(AUTH_FILE, null))) return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
    const err = auth.checkNewPassword(newPw);
    if (err) return { ok: false, error: err };
    store.write(AUTH_FILE, auth.hashPassword(newPw));
    return { ok: true };
  });

  ipcMain.handle('window:toggle-fullscreen', () => {
    win.setFullScreen(!win.isFullScreen());
    return win.isFullScreen();
  });
  ipcMain.handle('window:is-fullscreen', () => win.isFullScreen());
  ipcMain.handle('app:info', () => ({ version: app.getVersion(), dataDir: app.getPath('userData'), openSettings: process.argv.includes(SETTINGS_ARG) }));
}

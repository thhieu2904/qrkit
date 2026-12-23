'use strict';
// Đọc/ghi file JSON trong thư mục dữ liệu của app. Ghi ra file tạm rồi đổi tên,
// để tắt máy giữa chừng cũng không làm hỏng file đang có.
const fs = require('fs');
const path = require('path');

function createStore(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const file = (name) => path.join(dir, name);

  function read(name, fallback) {
    try {
      return JSON.parse(fs.readFileSync(file(name), 'utf8'));
    } catch (e) {
      if (e.code !== 'ENOENT') {
        // File hỏng: giữ lại một bản để còn cứu, rồi coi như chưa có.
        try { fs.copyFileSync(file(name), file(name + '.hong-' + Date.now())); } catch (_) {}
      }
      return fallback;
    }
  }

  function write(name, value) {
    const target = file(name);
    const tmp = target + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(value, null, 2), 'utf8');
    fs.renameSync(tmp, target);
  }

  function exists(name) {
    return fs.existsSync(file(name));
  }

  return { dir, read, write, exists, path: file };
}

module.exports = { createStore };

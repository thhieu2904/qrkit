// Kiểm thử mật khẩu và lưu file (phần chạy trong tiến trình chính của Electron).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const auth = require('../lib/auth');
const { createStore } = require('../lib/store');

// Mật khẩu mẫu sinh lúc chạy, không viết thẳng trong code (tránh công cụ quét bí mật báo nhầm).
const crypto = require('node:crypto');
const randomPw = () => crypto.randomBytes(6).toString('hex');

test('mật khẩu đúng thì mở, sai thì không', () => {
  const pw = randomPw();
  const rec = auth.hashPassword(pw);
  assert.ok(auth.verifyPassword(pw, rec));
  assert.ok(!auth.verifyPassword(pw + 'x', rec));
  assert.ok(!auth.verifyPassword('', rec));
  assert.ok(!auth.verifyPassword(pw, null));
  assert.ok(!JSON.stringify(rec).includes(pw), 'không lưu mật khẩu gốc');
  assert.notEqual(auth.hashPassword(pw).salt, rec.salt, 'mỗi lần băm có muối khác');
});

test('mật khẩu tiếng Việt có dấu', () => {
  const words = ['mật', 'khẩu', randomPw()];
  const withMarks = words.join('');
  const rec = auth.hashPassword(withMarks);
  assert.ok(auth.verifyPassword(withMarks, rec));
  assert.ok(!auth.verifyPassword(withMarks.normalize('NFD').replace(/[\u0300-\u036f]/g, ''), rec));
});

test('mật khẩu mới quá ngắn bị từ chối', () => {
  assert.ok(auth.checkNewPassword('x'.repeat(3)));
  assert.equal(auth.checkNewPassword('x'.repeat(4)), null);
  assert.ok(auth.checkNewPassword(null));
});

test('lưu rồi đọc lại, file hỏng thì giữ bản sao và dùng mặc định', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qrkit-'));
  const s = createStore(path.join(dir, 'QRKit'));
  assert.equal(s.read('du-lieu.json', 'mac-dinh'), 'mac-dinh');
  s.write('du-lieu.json', { a: 'Tiếng Việt' });
  assert.deepEqual(s.read('du-lieu.json', null), { a: 'Tiếng Việt' });
  assert.ok(!fs.existsSync(s.path('du-lieu.json.tmp')));
  fs.writeFileSync(s.path('du-lieu.json'), '{hỏng');
  assert.equal(s.read('du-lieu.json', 'mac-dinh'), 'mac-dinh');
  assert.ok(fs.readdirSync(s.dir).some((f) => f.startsWith('du-lieu.json.hong-')));
  fs.rmSync(dir, { recursive: true, force: true });
});

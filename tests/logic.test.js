// Kiểm thử các hàm tách link và đặt tên trong web/index.html.
// Chạy: node --test tests/
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const html = fs.readFileSync(path.join(__dirname, '..', 'web', 'index.html'), 'utf8');
const m = html.match(/\/\* LOGIC-START[\s\S]*?\*\/([\s\S]*?)\/\* LOGIC-END \*\//);
assert.ok(m, 'không tìm thấy khối LOGIC trong index.html');
const ctx = { URL };
vm.createContext(ctx);
vm.runInContext(m[1] + '\nthis.api={splitLinks,normalizeLink,baseName,uniqueName,fileName,buildCsv,isWebLink};', ctx);
const { splitLinks, normalizeLink, baseName, uniqueName, fileName, buildCsv, isWebLink } = ctx.api;
const arr = (x) => JSON.parse(JSON.stringify(x));

test('tách theo dòng, bỏ dòng trống và khoảng trắng', () => {
  assert.deepEqual(arr(splitLinks('  https://a.vn/x  \n\n\r\nhttps://b.vn/y\n')), ['https://a.vn/x', 'https://b.vn/y']);
});

test('tách theo dấu phẩy chỉ khi sau nó là link mới', () => {
  assert.deepEqual(arr(splitLinks('https://a.vn/x, https://b.vn/y,https://c.vn/z')),
    ['https://a.vn/x', 'https://b.vn/y', 'https://c.vn/z']);
  assert.deepEqual(arr(splitLinks('https://a.vn/x,   HTTP://b.vn')), ['https://a.vn/x', 'HTTP://b.vn']);
});

test('giữ dấu phẩy nằm trong link (Google Maps)', () => {
  const maps = 'https://www.google.com/maps/place/Tra+Vinh/@9.9347,106.3455,15z';
  assert.deepEqual(arr(splitLinks(maps)), [maps]);
  assert.deepEqual(arr(splitLinks(maps + ', https://forms.gle/abc123')), [maps, 'https://forms.gle/abc123']);
  assert.deepEqual(arr(splitLinks('https://x.vn/?a=1,2,3')), ['https://x.vn/?a=1,2,3']);
});

test('tách link thiếu https:// sau dấu phẩy và khoảng trắng', () => {
  assert.deepEqual(arr(splitLinks('https://a.vn/x, forms.gle/abc123')), ['https://a.vn/x', 'forms.gle/abc123']);
  assert.deepEqual(arr(splitLinks('forms.gle/abc, www.travinh.gov.vn,  b.vn:8080/y, https://c.vn')),
    ['forms.gle/abc', 'www.travinh.gov.vn', 'b.vn:8080/y', 'https://c.vn']);
});

test('không tách nhầm dấu phẩy trong link hoặc trong câu chữ', () => {
  for (const s of ['https://x.vn/?a=1,b.vn/y', 'https://www.google.com/maps/@9.9347, 106.3455,15z', 'Xin chào, mời quét mã', 'Liên hệ, a@b.vn']) {
    assert.deepEqual(arr(splitLinks(s)), [s]);
  }
});

test('bỏ dấu phẩy thừa ở cuối', () => {
  assert.deepEqual(arr(splitLinks('https://a.vn/x,\nhttps://b.vn,')), ['https://a.vn/x', 'https://b.vn']);
});

test('ô trống thì không có link', () => {
  assert.deepEqual(arr(splitLinks('   \n , \n')), []);
});

test('thêm https:// cho link thiếu, giữ nguyên chữ thường', () => {
  assert.equal(normalizeLink('forms.gle/abc123'), 'https://forms.gle/abc123');
  assert.equal(normalizeLink('www.travinh.gov.vn'), 'https://www.travinh.gov.vn');
  assert.equal(normalizeLink('Xin chào'), 'Xin chào');
  assert.equal(normalizeLink('mailto:a@b.vn'), 'mailto:a@b.vn');
  assert.equal(isWebLink('Xin chào'), false);
});

test('tên tự sinh từ link', () => {
  assert.equal(baseName('https://dichvucong.gov.vn/khai-sinh'), 'dichvucong-khai-sinh');
  assert.equal(baseName('https://forms.gle/abc123'), 'forms-abc123');
  assert.equal(baseName('https://www.travinh.gov.vn/'), 'travinh');
  assert.equal(baseName('https://example.vn/Thủ-tục/Đăng_ký%20kết%20hôn'), 'example-thu-tuc-dang-ky-ket-hon');
  assert.equal(baseName('https://www.google.com/maps/place/Tra+Vinh/@9.9347,106.3455,15z'),
    'google-maps-place-tra-vinh-9-9347-106-3455-15z');
  assert.equal(baseName('Đường dây nóng'), 'duong-day-nong');
  assert.ok(baseName('https://a.vn/' + 'x'.repeat(200)).length <= 60);
});

test('tên trùng thì thêm -2, -3', () => {
  const taken = [];
  for (let i = 0; i < 3; i++) taken.push(uniqueName(baseName('https://forms.gle/abc123'), taken));
  assert.deepEqual(taken, ['forms-abc123', 'forms-abc123-2', 'forms-abc123-3']);
});

test('tên file PNG bỏ ký tự Windows không cho phép', () => {
  assert.equal(fileName('Khai sinh: bản/2?'), 'Khai sinh- bản-2-.png');
  assert.equal(fileName('   '), 'ma-qr.png');
});

test('CSV có BOM, xuống dòng CRLF và escape dấu ngoặc kép', () => {
  const csv = buildCsv([{ t: Date.UTC(2026, 11, 22, 1, 5), n: 'Tên "a"', u: 'https://a.vn/x,y' }]);
  assert.ok(csv.startsWith('\ufeff"Thời gian","Tên","Link"\r\n'));
  assert.ok(csv.includes('"Tên ""a""","https://a.vn/x,y"\r\n'));
});

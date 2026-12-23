// Kiểm thử các hàm thuần trong src/logic.js. Chạy: npm test
const test = require('node:test');
const assert = require('node:assert/strict');
const L = require('../src/logic.js');

const layout = (n, w, h) => { const g = L.computeGrid(n, w, h); return g.cols + 'x' + g.rows; };

test('màn hình ngang 1080p: 7 mã thành 4x2, 18 mã thành 6x3', () => {
  assert.equal(layout(7, 1872, 900), '4x2');
  assert.equal(layout(18, 1872, 900), '6x3');
  assert.equal(layout(8, 1872, 900), '4x2');
  assert.equal(layout(1, 1872, 900), '1x1');
});

test('màn hình dọc thì xếp nhiều hàng hơn cột', () => {
  assert.equal(layout(4, 1000, 1700), '2x2');
  assert.equal(layout(18, 1000, 1700), '4x5');
});

test('cách được chọn luôn cho mã to nhất trong mọi cách xếp', () => {
  for (const [w, h] of [[1872, 900], [1320, 640], [1000, 1700], [800, 800]]) {
    for (let n = 1; n <= 24; n++) {
      const g = L.computeGrid(n, w, h);
      for (let cols = 1; cols <= n; cols++) {
        const rows = Math.ceil(n / cols);
        const cw = (w - g.gap * (cols - 1)) / cols, ch = (h - g.gap * (rows - 1)) / rows;
        assert.ok(L.fitSide(cw, ch).side <= g.side + 1, `${w}x${h} n=${n}: ${cols}x${rows} to hơn ${g.cols}x${g.rows}`);
      }
      assert.ok(g.cols * g.rows >= n);
    }
  }
});

test('mã và tiêu đề luôn nằm gọn trong ô', () => {
  for (let n = 1; n <= 30; n++) {
    const g = L.computeGrid(n, 1600, 820);
    assert.ok(g.side <= g.cellW);
    assert.ok(g.side + g.font * (1.25 * 2 + 0.45) <= g.cellH + 1);
    assert.ok(g.cols * g.cellW + (g.cols - 1) * g.gap <= 1600);
    assert.ok(g.rows * g.cellH + (g.rows - 1) * g.gap <= 820);
  }
});

test('không có mã hoặc khung rỗng thì không tính lưới', () => {
  assert.equal(L.computeGrid(0, 1000, 800), null);
  assert.equal(L.computeGrid(3, 0, 800), null);
});

test('độ dày mã', () => {
  assert.equal(L.densityLevel(L.modulePixels(400, 33)), 'ok');   // ~10.8 px mỗi ô
  assert.equal(L.densityLevel(L.modulePixels(160, 41)), 'warn'); // ~3.6 px
  assert.equal(L.densityLevel(L.modulePixels(150, 77)), 'bad');  // ~1.8 px
  assert.equal(L.modulePixels(0, 33), 0);
});

test('thêm https:// cho link thiếu', () => {
  assert.equal(L.normalizeLink('  forms.gle/abc  '), 'https://forms.gle/abc');
  assert.equal(L.normalizeLink('http://a.vn'), 'http://a.vn');
  assert.equal(L.normalizeLink('Xin chào'), 'Xin chào');
});

test('dữ liệu hỏng được đưa về đúng dạng', () => {
  const d = L.normalizeData(null);
  assert.equal(d.agencyName, L.DEFAULT_AGENCY);
  assert.deepEqual(d.items, []);
  const d2 = L.normalizeData({
    agencyName: 'UBND xã', logo: 'javascript:alert(1)',
    items: [
      { id: 'a', title: 'A', type: 'link', link: 'https://a.vn', show: false },
      { id: 'a', title: 'Trùng id', type: 'link', link: 'https://b.vn' },
      { title: 'Không link', type: 'link' },
      { title: 'Ảnh lạ', type: 'image', image: 'http://x/y.png' },
      { title: 'Ảnh', type: 'image', image: 'data:image/png;base64,AAAA' },
      'rác'
    ]
  });
  assert.equal(d2.agencyName, 'UBND xã');
  assert.equal(d2.logo, '');
  assert.equal(d2.items.length, 3);
  assert.equal(d2.items[0].show, false);
  assert.notEqual(d2.items[0].id, d2.items[1].id);
  assert.equal(d2.items[2].type, 'image');
});

test('đổi thứ tự mã', () => {
  const items = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  assert.deepEqual(L.moveItem(items, 'b', -1).map((x) => x.id), ['b', 'a', 'c']);
  assert.deepEqual(L.moveItem(items, 'c', 1).map((x) => x.id), ['a', 'b', 'c']);
  assert.deepEqual(items.map((x) => x.id), ['a', 'b', 'c']);
});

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

test('dán nhiều link: tách theo dòng và dấu phẩy, giữ dấu phẩy nằm trong link', () => {
  assert.deepEqual(L.splitLinks('https://a.vn/x\r\n\n https://b.vn/y, https://c.vn/z,\n'), ['https://a.vn/x', 'https://b.vn/y', 'https://c.vn/z']);
  const maps = 'https://www.google.com/maps/place/Tra+Vinh/@9.9347,106.3455,15z';
  assert.deepEqual(L.splitLinks(maps), [maps]);
  assert.deepEqual(L.splitLinks('  \n , '), []);
});

test('tách link thiếu https:// sau dấu phẩy và khoảng trắng, không tách nhầm câu chữ', () => {
  assert.deepEqual(L.splitLinks('https://a.vn/x, forms.gle/abc123'), ['https://a.vn/x', 'forms.gle/abc123']);
  for (const s of ['https://x.vn/?a=1,b.vn/y', 'https://www.google.com/maps/@9.9347, 106.3455,15z', 'Xin chào, mời quét mã']) {
    assert.deepEqual(L.splitLinks(s), [s]);
  }
});

test('đọc ô dán link: link thường thì tiêu đề trống', () => {
  assert.deepEqual(L.parseEntries('https://a.vn/x\nforms.gle/abc'), {
    entries: [{ link: 'https://a.vn/x', title: '' }, { link: 'https://forms.gle/abc', title: '' }], skipped: 0
  });
  assert.deepEqual(L.parseEntries(' \n'), { entries: [], skipped: 0 });
});

test('đọc bảng dán từ Excel: cột nào trước cũng được, bỏ dòng tiêu đề cột và cột số thứ tự', () => {
  assert.deepEqual(L.parseEntries('STT\tTiêu đề\tLink\r\n1\tKhai sinh\thttps://a.vn/ks\r\n2\tKết hôn\tb.vn/kh\r\n'), {
    entries: [{ link: 'https://a.vn/ks', title: 'Khai sinh' }, { link: 'https://b.vn/kh', title: 'Kết hôn' }], skipped: 0
  });
  assert.deepEqual(L.parseEntries('https://a.vn/ks\tKhai sinh'), { entries: [{ link: 'https://a.vn/ks', title: 'Khai sinh' }], skipped: 0 });
  assert.deepEqual(L.parseEntries('\thttps://a.vn/ks').entries, [{ link: 'https://a.vn/ks', title: '' }]);
});

test('dòng Excel không có link thì được đếm để báo lại', () => {
  const r = L.parseEntries('Khai sinh\thttps://a.vn\nKết hôn\t\n\t\nTạm trú\tchưa có');
  assert.equal(r.entries.length, 1);
  assert.equal(r.skipped, 2);
});

test('danh mục có sẵn: 18 thủ tục, link Cổng Dịch vụ công, không trùng', () => {
  const D = require('../src/defaults.js');
  assert.equal(D.length, 18);
  assert.equal(new Set(D.map((x) => x.link)).size, 18);
  for (const x of D) assert.match(x.link, /^https:\/\/dichvucong\.gov\.vn\/tim-kiem-thu-tuc-hanh-chinh\?formalityId=[0-9a-f-]{36}&formalityCaseId=[0-9a-f-]{36}$/);
  assert.equal(L.normalizeData({ items: D }).items.length, 18);
});

test('nạp danh mục có sẵn: chỉ thêm mã còn thiếu, mã đang có giữ nguyên', () => {
  const D = require('../src/defaults.js');
  const mine = [{ id: 'x', title: 'Của tôi', link: 'https://a.vn', show: false }, Object.assign({}, D[0], { title: 'Đã sửa', show: false })];
  const out = L.addMissing(mine, D);
  assert.equal(out.length, 19);
  assert.deepEqual(out.slice(0, 2), mine);
  assert.equal(new Set(out.map((x) => x.id)).size, 19);
  assert.equal(L.addMissing(out, D).length, 19);
});

test('bảng niêm yết: mặc định bật, tắt được, giữ chữ đã sửa', () => {
  assert.equal(L.normalizeData(null).board.on, true);
  assert.deepEqual(L.normalizeData({ board: { on: false, title: 'A', note: '' } }).board, { on: false, title: 'A', note: '' });
});

test('dạng thẻ: mã, tiêu đề và lề nằm gọn trong ô; tiêu đề một dòng thì mã to hơn', () => {
  for (const [w, h] of [[1864, 912], [1024, 1700], [1480, 700]]) {
    for (let n = 1; n <= 30; n++) {
      const g1 = L.computeGrid(n, w, h, { card: true, ratio: 0.085, lines: 1 });
      const g2 = L.computeGrid(n, w, h, { card: true, ratio: 0.085, lines: 2 });
      assert.ok(g1.side >= g2.side);
      for (const [g, lines] of [[g1, 1], [g2, 2]]) {
        assert.ok(g.side + g.pad * 2 <= g.cellW + 1);
        assert.ok(g.side + g.font * (1.25 * lines + 0.45) + g.pad * 2 <= g.cellH + 2);
      }
    }
  }
});

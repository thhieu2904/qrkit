/* Các hàm thuần (không đụng tới giao diện), dùng chung cho app và cho kiểm thử. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QRLogic = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULT_AGENCY = 'Trung tâm Phục vụ Hành chính công xã Long Phú';

  // Tỉ lệ chữ tiêu đề so với cạnh mã, và số dòng tiêu đề tối đa.
  var FONT_RATIO = 0.075;
  var MIN_FONT = 13;
  var MAX_FONT = 44;
  var TITLE_LINES = 2;
  var LINE_HEIGHT = 1.25;
  var TITLE_GAP = 0.45; // khoảng cách mã -> chữ, tính theo cỡ chữ

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function titleHeight(font) { return font * (LINE_HEIGHT * TITLE_LINES + TITLE_GAP); }

  // Cạnh mã lớn nhất vừa một ô rộng cellW, cao cellH (chừa chỗ cho tiêu đề bên dưới).
  function fitSide(cellW, cellH) {
    var side = Math.min(cellW, cellH / (1 + FONT_RATIO * (LINE_HEIGHT * TITLE_LINES + TITLE_GAP)));
    var font = clamp(side * FONT_RATIO, MIN_FONT, MAX_FONT);
    side = Math.min(cellW, cellH - titleHeight(font));
    font = clamp(side * FONT_RATIO, MIN_FONT, MAX_FONT);
    return { side: Math.max(0, Math.floor(side)), font: Math.round(font * 10) / 10 };
  }

  function gapFor(width, height) {
    return Math.round(clamp(Math.min(width, height) * 0.025, 8, 36));
  }

  // Chọn số cột/hàng để mỗi mã to nhất có thể trong khung width x height.
  // Hòa nhau (lệch dưới 2px) thì chọn cách ít ô trống hơn, rồi ít hàng hơn.
  function computeGrid(count, width, height) {
    if (!(count > 0) || !(width > 0) || !(height > 0)) return null;
    var gap = gapFor(width, height);
    var best = null;
    for (var cols = 1; cols <= count; cols++) {
      var rows = Math.ceil(count / cols);
      if (cols > 1 && Math.ceil(count / (cols - 1)) === rows) continue; // thêm cột mà không bớt hàng: vô ích
      var cellW = (width - gap * (cols - 1)) / cols;
      var cellH = (height - gap * (rows - 1)) / rows;
      if (cellW <= 0 || cellH <= 0) continue;
      var fit = fitSide(cellW, cellH);
      var cand = { cols: cols, rows: rows, gap: gap, cellW: Math.floor(cellW), cellH: Math.floor(cellH), side: fit.side, font: fit.font, empty: cols * rows - count };
      if (!best || cand.side > best.side + 1 ||
          (Math.abs(cand.side - best.side) <= 1 && (cand.empty < best.empty || (cand.empty === best.empty && cand.rows < best.rows)))) {
        best = cand;
      }
    }
    return best;
  }

  // Độ dày của mã: mỗi ô vuông nhỏ (module) của mã rộng bao nhiêu điểm ảnh trên màn hình.
  var QUIET = 2; // viền trắng quanh mã, tính theo số module

  function modulePixels(side, moduleCount) {
    if (!(side > 0) || !(moduleCount > 0)) return 0;
    return side / (moduleCount + QUIET * 2);
  }

  // ok: dễ quét; warn: phải đứng gần; bad: nhiều điện thoại sẽ không quét được.
  function densityLevel(px) {
    if (px >= 5) return 'ok';
    if (px >= 3) return 'warn';
    return 'bad';
  }

  // Thêm https:// cho link dán thiếu (vd "forms.gle/abc"). Nội dung khác giữ nguyên.
  function normalizeLink(s) {
    s = String(s == null ? '' : s).trim();
    if (/^[a-z][a-z0-9+.-]*:/i.test(s)) return s;
    if (/^[^\s\/]+\.[a-z]{2,}(?::\d+)?(\/\S*)?$/i.test(s)) return 'https://' + s;
    return s;
  }

  function newId() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function str(v, max) {
    return typeof v === 'string' ? v.slice(0, max) : '';
  }

  function isImageData(v) {
    return typeof v === 'string' && /^data:image\/(png|jpeg|webp|gif);base64,/.test(v);
  }

  // Đưa dữ liệu đọc từ file về đúng dạng, bỏ những gì hỏng.
  function normalizeData(raw) {
    raw = raw && typeof raw === 'object' ? raw : {};
    var seen = {};
    var items = (Array.isArray(raw.items) ? raw.items : []).map(function (it) {
      if (!it || typeof it !== 'object') return null;
      var type = it.type === 'image' ? 'image' : 'link';
      var item = {
        id: str(it.id, 40) || newId(),
        title: str(it.title, 200),
        type: type,
        link: type === 'link' ? str(it.link, 4000) : '',
        image: type === 'image' && isImageData(it.image) ? it.image : '',
        show: it.show !== false,
        createdAt: typeof it.createdAt === 'number' ? it.createdAt : Date.now()
      };
      if (type === 'link' && !item.link) return null;
      if (type === 'image' && !item.image) return null;
      while (seen[item.id]) item.id = newId();
      seen[item.id] = true;
      return item;
    }).filter(Boolean);
    return {
      version: 1,
      agencyName: typeof raw.agencyName === 'string' ? raw.agencyName.slice(0, 200) : DEFAULT_AGENCY,
      logo: isImageData(raw.logo) ? raw.logo : '',
      items: items
    };
  }

  function moveItem(items, id, delta) {
    var i = items.findIndex(function (x) { return x.id === id; });
    var j = i + delta;
    if (i < 0 || j < 0 || j >= items.length) return items.slice();
    var out = items.slice();
    var t = out[i]; out[i] = out[j]; out[j] = t;
    return out;
  }

  function stripMarks(s) {
    return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D');
  }

  return {
    DEFAULT_AGENCY: DEFAULT_AGENCY,
    QUIET: QUIET,
    computeGrid: computeGrid,
    fitSide: fitSide,
    modulePixels: modulePixels,
    densityLevel: densityLevel,
    normalizeLink: normalizeLink,
    normalizeData: normalizeData,
    moveItem: moveItem,
    newId: newId,
    stripMarks: stripMarks
  };
}));

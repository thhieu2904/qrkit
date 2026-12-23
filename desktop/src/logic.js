/* Các hàm thuần (không đụng tới giao diện), dùng chung cho app và cho kiểm thử. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.QRLogic = factory();
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEFAULT_AGENCY = 'Trung tâm Phục vụ Hành chính công xã Long Phú';
  var DEFAULT_BOARD = {
    on: true,
    title: 'Bảng niêm yết thủ tục hành chính',
    note: 'Mở camera điện thoại và hướng vào mã QR để xem thủ tục.'
  };

  // Tỉ lệ chữ tiêu đề so với cạnh mã, và số dòng tiêu đề tối đa.
  var FONT_RATIO = 0.075;
  var MIN_FONT = 13;
  var MAX_FONT = 44;
  var TITLE_LINES = 2;
  var LINE_HEIGHT = 1.25;
  var TITLE_GAP = 0.45; // khoảng cách mã -> chữ, tính theo cỡ chữ

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function titleHeight(font, lines) { return font * (LINE_HEIGHT * lines + TITLE_GAP); }

  // Cạnh mã lớn nhất vừa một ô rộng cellW, cao cellH (chừa chỗ cho tiêu đề bên dưới).
  // opts: lines = số dòng tiêu đề cần chừa, ratio = cỡ chữ so với cạnh mã.
  function fitSide(cellW, cellH, opts) {
    var lines = (opts && opts.lines) || TITLE_LINES;
    var ratio = (opts && opts.ratio) || FONT_RATIO;
    var side = Math.min(cellW, cellH / (1 + ratio * (LINE_HEIGHT * lines + TITLE_GAP)));
    var font = clamp(side * ratio, MIN_FONT, MAX_FONT);
    side = Math.min(cellW, cellH - titleHeight(font, lines));
    font = clamp(side * ratio, MIN_FONT, MAX_FONT);
    return { side: Math.max(0, Math.floor(side)), font: Math.round(font * 10) / 10 };
  }

  // Lề trong của thẻ (dạng bảng niêm yết).
  function cardPad(cellW, cellH) { return Math.round(clamp(Math.min(cellW, cellH) * 0.04, 6, 18)); }

  function gapFor(width, height) {
    return Math.round(clamp(Math.min(width, height) * 0.025, 8, 36));
  }

  // Chọn số cột/hàng để mỗi mã to nhất có thể trong khung width x height.
  // Hòa nhau (lệch dưới 2px) thì chọn cách ít ô trống hơn, rồi ít hàng hơn.
  // opts.card = true: mỗi mã nằm trong một thẻ có lề; các opts khác xem fitSide.
  function computeGrid(count, width, height, opts) {
    if (!(count > 0) || !(width > 0) || !(height > 0)) return null;
    var gap = gapFor(width, height);
    var best = null;
    for (var cols = 1; cols <= count; cols++) {
      var rows = Math.ceil(count / cols);
      if (cols > 1 && Math.ceil(count / (cols - 1)) === rows) continue; // thêm cột mà không bớt hàng: vô ích
      var cellW = (width - gap * (cols - 1)) / cols;
      var cellH = (height - gap * (rows - 1)) / rows;
      if (cellW <= 0 || cellH <= 0) continue;
      var pad = opts && opts.card ? cardPad(cellW, cellH) : 0;
      var fit = fitSide(cellW - pad * 2, cellH - pad * 2, opts);
      var cand = { cols: cols, rows: rows, gap: gap, cellW: Math.floor(cellW), cellH: Math.floor(cellH), pad: pad, side: fit.side, font: fit.font, empty: cols * rows - count };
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

  // Tách ô nhập thành danh sách link (giống trang web): theo dòng, và theo dấu phẩy khi sau nó
  // là một link mới: link http(s), hoặc khoảng trắng rồi tới link thiếu https://.
  // Dấu phẩy nằm trong link (vd Google Maps) được giữ nguyên.
  var LINK_COMMA = /,(?:\s*(?=https?:\/\/)|\s+(?=[^\s\/,@:?#]+\.[a-z]{2,}(?::\d+)?(?:\/\S*)?\s*(?:,|$)))/i;
  function splitLinks(text) {
    var out = [];
    String(text == null ? '' : text).split(/\r?\n/).forEach(function (line) {
      line.split(LINK_COMMA).forEach(function (p) {
        p = p.trim().replace(/[\s,]+$/, '');
        if (p) out.push(p);
      });
    });
    return out;
  }

  function isWebLink(s) { return /^https?:\/\//i.test(normalizeLink(s)); }

  // Đọc ô dán link thành [{ link, title }]. Dòng có tab là bảng chép từ Excel: lấy ô là link,
  // và ô chữ đầu tiên làm tiêu đề (bỏ qua ô chỉ có số, vd cột STT). Dòng Excel không có link
  // thì bỏ và đếm vào skipped, trừ dòng đầu vì đó thường là tên cột.
  function parseEntries(text) {
    var entries = [], skipped = 0, first = true;
    String(text == null ? '' : text).split(/\r?\n/).forEach(function (line) {
      if (!line.trim()) return;
      var isFirst = first;
      first = false;
      if (line.indexOf('\t') < 0) {
        splitLinks(line).forEach(function (l) { entries.push({ link: normalizeLink(l), title: '' }); });
        return;
      }
      var cells = line.split('\t').map(function (c) { return c.trim(); }).filter(Boolean);
      var link = cells.find(isWebLink);
      if (!link) { if (!isFirst) skipped++; return; }
      var title = cells.find(function (c) { return !isWebLink(c) && !/^\d+[.)]?$/.test(c); }) || '';
      entries.push({ link: normalizeLink(link), title: title.slice(0, 200) });
    });
    return { entries: entries, skipped: skipped };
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

  function normalizeBoard(b) {
    b = b && typeof b === 'object' ? b : {};
    return {
      on: b.on !== false,
      title: typeof b.title === 'string' ? b.title.slice(0, 200) : DEFAULT_BOARD.title,
      note: typeof b.note === 'string' ? b.note.slice(0, 200) : DEFAULT_BOARD.note
    };
  }

  // Thêm những mã trong danh mục có sẵn mà danh sách chưa có (so theo link). Mã đang có giữ nguyên.
  function addMissing(items, defaults) {
    var have = {};
    items.forEach(function (x) { if (x.link) have[x.link] = true; });
    return items.concat(defaults.filter(function (d) { return !have[d.link]; }).map(function (d) {
      return Object.assign({ image: '', createdAt: Date.now() }, d, { id: newId() });
    }));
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
      board: normalizeBoard(raw.board),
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
    splitLinks: splitLinks,
    parseEntries: parseEntries,
    normalizeData: normalizeData,
    addMissing: addMissing,
    moveItem: moveItem,
    newId: newId,
    stripMarks: stripMarks
  };
}));

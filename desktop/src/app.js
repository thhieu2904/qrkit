(function () {
  'use strict';
  var L = window.QRLogic;
  var api = window.qrkit;
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  var DEFAULT_LOGO = 'assets/logo.png';
  var state = { data: null, hasPassword: false, minLength: 4, unlocked: false, tab: 'display', fullscreen: false, idleMs: 5 * 60 * 1000 };
  var $ = function (id) { return document.getElementById(id); };

  // ---------- Vẽ mã QR ----------
  var qrCache = new Map();
  // Trả về { svg, modules } hoặc ném lỗi nếu nội dung quá dài.
  function qrFor(text) {
    if (qrCache.has(text)) return qrCache.get(text);
    var q = qrcode(0, 'M');
    q.addData(text);
    q.make();
    var n = q.getModuleCount();
    var d = '';
    for (var y = 0; y < n; y++) {
      var x = 0;
      while (x < n) {
        if (!q.isDark(y, x)) { x++; continue; }
        var start = x;
        while (x < n && q.isDark(y, x)) x++;
        d += 'M' + start + ' ' + y + 'h' + (x - start) + 'v1h-' + (x - start) + 'z';
      }
    }
    var m = L.QUIET, size = n + m * 2;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="' + (-m) + ' ' + (-m) + ' ' + size + ' ' + size +
      '" shape-rendering="crispEdges" role="img"><rect x="' + (-m) + '" y="' + (-m) + '" width="' + size + '" height="' + size +
      '" fill="#fff"/><path d="' + d + '" fill="#000"/></svg>';
    var out = { svg: svg, modules: n };
    if (qrCache.size > 200) qrCache.clear();
    qrCache.set(text, out);
    return out;
  }

  function visualFor(item) {
    if (item.type === 'image') {
      var img = document.createElement('img');
      img.src = item.image;
      img.alt = '';
      return img;
    }
    var wrap = document.createElement('div');
    wrap.style.width = '100%';
    wrap.style.height = '100%';
    try { wrap.innerHTML = qrFor(item.link).svg; } catch (e) { wrap.textContent = 'Lỗi tạo mã'; }
    return wrap.firstChild && wrap.childNodes.length === 1 && wrap.firstChild.nodeName.toLowerCase() === 'svg' ? wrap.firstChild : wrap;
  }

  // ---------- Lưu dữ liệu ----------
  var saveTimer = null;
  function save(now) {
    clearTimeout(saveTimer);
    var run = function () {
      api.saveData(state.data).catch(function () { toast('Không lưu được dữ liệu. Thử lại sau.'); });
    };
    if (now) run(); else saveTimer = setTimeout(run, 400);
  }
  window.addEventListener('beforeunload', function () { if (saveTimer) { clearTimeout(saveTimer); api.saveData(state.data); } });

  // ---------- Chuyển màn hình ----------
  function setTab(tab) {
    if (tab === state.tab) return;
    if (tab !== 'settings') lock(); // rời Cài đặt là khoá lại
    state.tab = tab;
    $('view-display').hidden = tab !== 'display';
    $('view-settings').hidden = tab !== 'settings';
    if (tab === 'display') { hideCursor(); renderDisplay(); }
    else renderSettings();
    armIdle();
  }
  $('btn-settings').addEventListener('click', function () { setTab('settings'); });
  $('btn-back').addEventListener('click', function () { setTab('display'); });
  $('btn-quit').addEventListener('click', function () { window.close(); });
  // Đang ở ô hỏi mật khẩu thì Esc quay về màn hình mã.
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && state.tab === 'settings' && !state.unlocked) setTab('display');
  });

  // Mở Cài đặt rồi bỏ đi: sau một lúc không thao tác thì tự khoá và về màn hình mã.
  // Link, tiêu đề đang nhập dở trong form Thêm mã vẫn còn khi mở lại.
  var idleTimer = null;
  function armIdle() {
    clearTimeout(idleTimer);
    if (state.tab === 'settings') idleTimer = setTimeout(function () { setTab('display'); }, state.idleMs);
  }
  ['pointermove', 'pointerdown', 'wheel', 'keydown', 'input'].forEach(function (ev) {
    window.addEventListener(ev, armIdle, { passive: true });
  });

  function setFullscreen(v) {
    state.fullscreen = !!v;
    var label = state.fullscreen ? 'Thu nhỏ cửa sổ' : 'Toàn màn hình';
    $('fullscreen-label').textContent = label;
    $('btn-window').title = label + ' (F11)';
    $('btn-window').setAttribute('aria-label', label);
    $('icon-shrink').style.display = state.fullscreen ? '' : 'none';
    $('icon-grow').style.display = state.fullscreen ? 'none' : '';
    requestAnimationFrame(layoutGrid);
  }
  $('btn-fullscreen').addEventListener('click', function () { api.toggleFullscreen(); });
  $('btn-window').addEventListener('click', function () { api.toggleFullscreen(); });
  api.onFullscreenChange(setFullscreen);
  api.onOpenSettings(function () { if (state.data) setTab('settings'); });

  // ---------- Màn hình mã ----------
  function shownItems() { return state.data.items.filter(function (it) { return it.show; }); }

  function renderBanner() {
    var board = state.data.board, agency = state.data.agencyName.trim();
    var head = board.on ? board.title.trim() : agency;
    var small = board.on ? agency : '', note = board.on ? board.note.trim() : '';
    $('view-display').classList.toggle('board', board.on);
    $('banner-logo').src = state.data.logo || DEFAULT_LOGO;
    $('banner-name').textContent = head;
    $('banner-name').hidden = !head;
    $('banner-agency').textContent = small;
    $('banner-agency').hidden = !small;
    $('banner-note').textContent = note;
    $('banner-note').hidden = !note;
    $('banner').hidden = false;
  }

  function renderDisplay() {
    renderBanner();
    var grid = $('grid');
    grid.textContent = '';
    var items = shownItems();
    $('empty').hidden = items.length > 0;
    $('view-display').classList.toggle('is-empty', !items.length);
    items.forEach(function (it) {
      var cell = document.createElement('div');
      cell.className = 'cell';
      var tile = document.createElement('div');
      tile.className = 'tile';
      tile.appendChild(visualFor(it));
      var title = document.createElement('p');
      title.className = 'cell-title';
      title.textContent = it.title;
      cell.appendChild(tile);
      cell.appendChild(title);
      grid.appendChild(cell);
    });
    layoutGrid();
  }

  // Tiêu đề chiếm mấy dòng khi viết trong bề rộng `room` (ngắt theo từ, font đã đặt sẵn ở measure).
  var measure = document.createElement('canvas').getContext('2d');
  function countLines(text, room) {
    var lines = 1, line = '';
    text.split(/\s+/).forEach(function (word) {
      var next = line ? line + ' ' + word : word;
      if (line && measure.measureText(next).width > room) { lines++; line = word; } else line = next;
    });
    return measure.measureText(line).width > room ? lines + 1 : lines;
  }

  // Chia lưới cho các mã `items` trong khung w x h. Dạng bảng: chỉ chừa đúng số dòng tiêu đề
  // cần dùng (1 đến 3), tiêu đề càng ngắn thì mã càng to.
  function gridFor(items, w, h) {
    if (!state.data.board.on) return L.computeGrid(items.length, w, h);
    for (var lines = 1; ; lines++) {
      var g = L.computeGrid(items.length, w, h, { card: true, ratio: 0.085, lines: lines });
      if (!g) return null;
      g.lines = lines;
      if (lines === 3) return g;
      measure.font = '650 ' + g.font + 'px "Segoe UI", system-ui, Roboto, Arial, sans-serif';
      var room = g.cellW - g.pad * 2 - 4;
      if (items.every(function (it) { return countLines(it.title.toLocaleUpperCase('vi'), room) <= lines; })) return g;
    }
  }

  var lastGrid = null;
  function layoutGrid() {
    if (state.tab !== 'display') return;
    var grid = $('grid');
    var cells = grid.children;
    var g = gridFor(shownItems(), grid.clientWidth, grid.clientHeight);
    lastGrid = g;
    if (!g) return;
    grid.style.columnGap = g.gap + 'px';
    grid.style.rowGap = g.gap + 'px';
    for (var i = 0; i < cells.length; i++) {
      var c = cells[i];
      c.style.width = g.cellW + 'px';
      c.style.height = g.cellH + 'px';
      var tile = c.firstChild, title = c.lastChild;
      tile.style.width = g.side + 'px';
      tile.style.height = g.side + 'px';
      tile.style.borderRadius = Math.max(6, Math.round(g.side * 0.035)) + 'px';
      title.style.fontSize = g.font + 'px';
      title.style.webkitLineClamp = String(g.lines || 2);
      title.style.marginTop = Math.round(g.font * 0.45) + 'px';
      title.style.maxWidth = Math.round(state.data.board.on ? g.cellW - g.pad * 2 : Math.min(g.cellW, g.side * 1.25)) + 'px';
    }
  }
  new ResizeObserver(function () { layoutGrid(); }).observe($('grid'));

  // Con trỏ chuột và nút bánh răng chỉ hiện khi di chuột, 3 giây không động tới thì ẩn.
  var cursorTimer = null, lastMouse = '';
  function hideCursor() {
    clearTimeout(cursorTimer);
    $('view-display').classList.add('hide-cursor');
  }
  $('view-display').addEventListener('mousemove', function (e) {
    var at = e.screenX + ',' + e.screenY;
    if (at === lastMouse) return; // trình duyệt tự bắn mousemove khi giao diện đổi, chuột không hề động
    lastMouse = at;
    $('view-display').classList.remove('hide-cursor');
    clearTimeout(cursorTimer);
    cursorTimer = setTimeout(hideCursor, 3000);
  });

  // Ước lượng cỡ mã trên màn hình khi hiện các mã `items` (dùng để cảnh báo mã dày).
  function expectedSide(items) {
    if (lastGrid && state.tab === 'display') return lastGrid.side;
    var w = window.innerWidth - 56;
    var h = window.innerHeight - Math.max(80, window.innerHeight * 0.13) - 40;
    if (state.fullscreen === false && window.screen && window.screen.height) {
      // Màn hình thường để toàn màn hình khi cho dân quét: tính theo cỡ màn hình nếu lớn hơn cửa sổ.
      w = Math.max(w, window.screen.width - 56);
      h = Math.max(h, window.screen.height - Math.max(80, window.screen.height * 0.13) - 40);
    }
    var g = gridFor(items, w, h);
    return g ? g.side : 0;
  }

  // ---------- Mật khẩu ----------
  function lock() {
    state.unlocked = false;
    ['unlock-pw', 'pw-old', 'pw-new', 'pw-new2', 'create-pw', 'create-pw2'].forEach(function (id) { $(id).value = ''; });
  }

  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

  $('gate-create').addEventListener('submit', function (e) {
    e.preventDefault();
    var a = $('create-pw').value, b = $('create-pw2').value;
    if (a.length < state.minLength) return showErr('create-err', 'Mật khẩu cần ít nhất ' + state.minLength + ' ký tự.');
    if (a !== b) return showErr('create-err', 'Hai lần nhập không giống nhau.');
    api.createPassword(a).then(function (r) {
      if (!r.ok) return showErr('create-err', r.error);
      state.hasPassword = true;
      state.unlocked = true;
      lockInputs();
      toast('Đã tạo mật khẩu. Nhớ ghi lại ở nơi an toàn.');
      renderSettings();
    });
  });

  $('gate-unlock').addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = $('unlock-btn');
    btn.disabled = true;
    api.verifyPassword($('unlock-pw').value).then(function (ok) {
      btn.disabled = false;
      if (!ok) {
        $('unlock-pw').value = '';
        shake($('gate-unlock'));
        return showErr('unlock-err', 'Mật khẩu không đúng.');
      }
      state.unlocked = true;
      lockInputs();
      renderSettings();
    });
  });

  $('pw-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var o = $('pw-old').value, a = $('pw-new').value, b = $('pw-new2').value;
    if (a.length < state.minLength) return showErr('pw-err', 'Mật khẩu mới cần ít nhất ' + state.minLength + ' ký tự.');
    if (a !== b) return showErr('pw-err', 'Hai lần nhập mật khẩu mới không giống nhau.');
    api.changePassword(o, a).then(function (r) {
      if (!r.ok) return showErr('pw-err', r.error);
      ['pw-old', 'pw-new', 'pw-new2'].forEach(function (id) { $(id).value = ''; });
      showErr('pw-err', '');
      toast('Đã đổi mật khẩu.');
    });
  });

  function lockInputs() { ['unlock-pw', 'create-pw', 'create-pw2'].forEach(function (id) { $(id).value = ''; }); }

  function showErr(id, msg) { $(id).textContent = msg || ''; return false; }

  // ---------- Cài đặt ----------
  function renderSettings() {
    var needCreate = !state.hasPassword;
    var needUnlock = state.hasPassword && !state.unlocked;
    $('gate-create').hidden = !needCreate;
    $('gate-unlock').hidden = !needUnlock;
    $('settings-body').hidden = needCreate || needUnlock;
    $('page-tools').hidden = needCreate || needUnlock;
    ['create-err', 'unlock-err'].forEach(function (id) { showErr(id, ''); });
    if (needCreate) { $('create-pw').focus(); return; }
    if (needUnlock) { $('unlock-pw').focus(); return; }
    $('agency-name').value = state.data.agencyName;
    $('agency-logo').src = state.data.logo || DEFAULT_LOGO;
    $('logo-reset').disabled = !state.data.logo;
    $('board-on').checked = state.data.board.on;
    $('board-title').value = state.data.board.title;
    $('board-note').value = state.data.board.note;
    $('board-fields').hidden = !state.data.board.on;
    renderList();
  }

  $('board-on').addEventListener('change', function () {
    state.data.board.on = this.checked;
    $('board-fields').hidden = !this.checked;
    save(true);
    renderList();
  });
  $('board-title').addEventListener('input', function () { state.data.board.title = this.value; save(); });
  $('board-note').addEventListener('input', function () { state.data.board.note = this.value; save(); });

  $('agency-name').addEventListener('input', function () {
    state.data.agencyName = this.value;
    save();
  });

  $('logo-file').addEventListener('change', function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (!f) return;
    loadImage(f).then(function (img) {
      state.data.logo = imageToDataUrl(img, 512);
      save(true);
      renderSettings();
      toast('Đã đổi biểu tượng.');
    }).catch(function () { toast('Không mở được ảnh này.'); });
  });
  $('logo-reset').addEventListener('click', function () {
    state.data.logo = '';
    save(true);
    renderSettings();
  });

  // Thêm mã: dán link hoặc tải ảnh mã có sẵn.
  var addMode = 'link';
  var pendingImage = null; // { link } nếu đọc được nội dung mã, hoặc { image } nếu không
  document.querySelectorAll('.seg-btn').forEach(function (b) {
    b.addEventListener('click', function () { setAddMode(b.dataset.mode); });
  });
  function setAddMode(mode) {
    addMode = mode;
    document.querySelectorAll('.seg-btn').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.mode === mode)); });
    $('add-link-box').hidden = mode !== 'link';
    $('add-image-box').hidden = mode !== 'image';
    showErr('add-err', '');
    renderBulk();
  }

  function resetAddForm() {
    $('add-title').value = '';
    $('add-link').value = '';
    pendingImage = null;
    $('add-image-preview').hidden = true;
    $('add-image-preview').removeAttribute('src');
    $('drop-text').textContent = 'Bấm để chọn ảnh, hoặc kéo ảnh mã QR thả vào đây';
    $('add-image-note').textContent = '';
    showErr('add-err', '');
    typed = {};
    renderBulk();
  }

  $('add-image').addEventListener('change', function () {
    var f = this.files && this.files[0];
    this.value = '';
    if (f) takeImage(f);
  });
  var drop = $('drop');
  ['dragenter', 'dragover'].forEach(function (ev) {
    drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    drop.addEventListener(ev, function () { drop.classList.remove('over'); });
  });
  drop.addEventListener('drop', function (e) {
    e.preventDefault();
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) takeImage(f);
  });
  // Thả ảnh ra ngoài ô cũng không làm app mở ảnh đó.
  window.addEventListener('dragover', function (e) { e.preventDefault(); });
  window.addEventListener('drop', function (e) { e.preventDefault(); });

  function takeImage(file) {
    showErr('add-err', '');
    loadImage(file).then(function (img) {
      var text = decodeQr(img);
      if (text) {
        pendingImage = { link: text };
        $('add-image-note').textContent = 'Đã đọc được nội dung mã: ' + shorten(text, 90) + '. App sẽ vẽ lại mã này cho nét.';
      } else {
        pendingImage = { image: imageToDataUrl(img, 900) };
        $('add-image-note').textContent = 'Không đọc được nội dung mã, app sẽ hiện đúng ảnh này. Nên dùng ảnh rõ, cắt sát mã.';
      }
      var prev = $('add-image-preview');
      prev.src = pendingImage.image || imageToDataUrl(img, 300);
      prev.hidden = false;
      $('drop-text').textContent = 'Bấm để chọn ảnh khác';
    }).catch(function () { showErr('add-err', 'Không mở được ảnh này. Chọn file PNG hoặc JPG.'); });
  }

  // Dán từ 2 link trở lên (hoặc dán từ Excel có sẵn tiêu đề): mỗi link một ô tiêu đề.
  var bulk = null;  // [{ link, title, tooLong }] hoặc null khi chỉ có một link
  var typed = {};   // tiêu đề đã gõ, giữ lại khi ô link thay đổi. Khoá: link + lần xuất hiện

  function renderBulk() {
    var parsed = addMode === 'link' ? L.parseEntries($('add-link').value) : { entries: [], skipped: 0 };
    var entries = parsed.entries;
    var on = entries.length > 1 || (entries.length === 1 && !!entries[0].title);
    var ul = $('bulk-list');
    ul.textContent = '';
    bulk = null;
    $('bulk').hidden = !on;
    $('add-title-box').hidden = on;
    if (on) {
      var seen = {};
      bulk = entries.map(function (en, i) {
        seen[en.link] = (seen[en.link] || 0) + 1;
        var key = seen[en.link] + ' ' + en.link;
        var row = { link: en.link, tooLong: false, title: en.title };
        if (key in typed) row.title = typed[key];
        else if (!row.title && i === 0) row.title = $('add-title').value; // đã gõ tiêu đề trước khi dán thêm link
        try { qrFor(en.link); } catch (e) { row.tooLong = true; }

        var li = document.createElement('li');
        li.className = 'bulk-row';
        var link = document.createElement('div');
        link.className = 'bulk-link';
        link.textContent = en.link.replace(/^https?:\/\/(www\.)?/i, '');
        link.title = en.link;
        li.appendChild(link);
        if (row.tooLong) {
          var bad = document.createElement('div');
          bad.className = 'bulk-bad';
          bad.textContent = 'Link dài quá, không tạo được mã.';
          li.appendChild(bad);
        } else {
          var inp = document.createElement('input');
          inp.type = 'text';
          inp.maxLength = 200;
          inp.value = row.title;
          inp.placeholder = 'Tiêu đề mã ' + (i + 1);
          inp.setAttribute('aria-label', 'Tiêu đề cho ' + en.link);
          inp.addEventListener('input', function () { row.title = typed[key] = inp.value; updateBulk(parsed.skipped); });
          inp.addEventListener('keydown', function (e) {
            if (e.key !== 'Enter' || e.isComposing) return;
            e.preventDefault();
            if (!focusEmptyTitle(inp)) $('add-form').requestSubmit();
          });
          li.appendChild(inp);
        }
        ul.appendChild(li);
        return row;
      });
    }
    updateBulk(parsed.skipped);
  }

  function updateBulk(skipped) {
    var btn = $('add-btn'), notes = [];
    if (!bulk) {
      btn.disabled = false;
      btn.textContent = 'Thêm mã';
    } else {
      var ok = bulk.filter(function (r) { return !r.tooLong; });
      var missing = ok.filter(function (r) { return !r.title.trim(); }).length;
      btn.disabled = !ok.length || missing > 0;
      btn.textContent = ok.length ? 'Thêm ' + ok.length + ' mã' : 'Thêm mã';
      if (missing) notes.push('Còn ' + missing + ' mã chưa có tiêu đề.');
    }
    if (skipped) notes.push('Bỏ qua ' + skipped + ' dòng không có link.');
    $('bulk-note').textContent = notes.join(' ');
  }

  // Tới ô tiêu đề trống kế tiếp sau `from` (hết thì vòng lại từ đầu). Trả về false nếu đã điền đủ.
  function focusEmptyTitle(from) {
    var all = Array.from($('bulk-list').querySelectorAll('input'));
    var i = all.indexOf(from) + 1;
    var next = all.slice(i).concat(all.slice(0, i)).find(function (x) { return !x.value.trim(); });
    if (next) next.focus();
    return !!next;
  }

  $('add-link').addEventListener('input', function (e) {
    showErr('add-err', '');
    renderBulk();
    if (e.inputType === 'insertFromPaste' && bulk) focusEmptyTitle(null);
  });

  function newItem(title, fields) {
    return Object.assign({ id: L.newId(), title: title, show: true, createdAt: Date.now(), type: 'link', link: '', image: '' }, fields);
  }

  $('add-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var added, left = [];
    if (bulk) {
      if ($('add-btn').disabled) return;
      left = bulk.filter(function (r) { return r.tooLong; });
      added = bulk.filter(function (r) { return !r.tooLong; }).map(function (r) { return newItem(r.title.trim(), { link: r.link }); });
    } else {
      var link = '';
      if (addMode === 'link') {
        var one = L.parseEntries($('add-link').value).entries[0];
        if (!one) { $('add-link').focus(); return showErr('add-err', 'Dán link cần tạo mã.'); }
        link = one.link;
      } else {
        if (!pendingImage) return showErr('add-err', 'Chọn ảnh mã QR.');
        link = pendingImage.link || '';
      }
      var title = $('add-title').value.trim();
      if (!title) { $('add-title').focus(); return showErr('add-err', 'Nhập tiêu đề để người dân biết mã này dùng làm gì.'); }
      if (link) {
        try { qrFor(link); } catch (err) { return showErr('add-err', 'Link dài quá, không tạo được mã. Hãy dùng link ngắn hơn.'); }
      }
      added = [newItem(title, link ? { link: link } : { type: 'image', image: pendingImage.image })];
    }
    state.data.items = state.data.items.concat(added);
    save(true);
    resetAddForm();
    if (left.length) { // giữ lại link lỗi trong ô để sửa
      $('add-link').value = left.map(function (r) { return r.title.trim() ? r.title.trim() + '\t' + r.link : r.link; }).join('\n');
      renderBulk();
      showErr('add-err', left.length + ' link dài quá, chưa tạo được mã. Hãy dùng link ngắn hơn.');
    }
    renderList();
    toast(added.length > 1 ? 'Đã thêm ' + added.length + ' mã.' : 'Đã thêm “' + shorten(added[0].title, 40) + '”.');
  });

  function renderList() {
    var items = state.data.items;
    var shown = items.filter(function (x) { return x.show; }).length;
    $('list-count').textContent = items.length ? '(đang hiện ' + shown + '/' + items.length + ')' : '';
    $('list-empty').hidden = items.length > 0;
    var ul = $('list');
    ul.textContent = '';
    items.forEach(function (it, idx) {
      var li = document.createElement('li');
      li.className = 'item' + (it.show ? '' : ' off');

      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = it.show;
      cb.title = 'Hiện trên màn hình';
      cb.setAttribute('aria-label', 'Hiện mã “' + it.title + '” trên màn hình');
      cb.addEventListener('change', function () { it.show = cb.checked; save(true); renderList(); });

      var thumb = document.createElement('div');
      thumb.className = 'thumb';
      thumb.appendChild(visualFor(it));

      var main = document.createElement('div');
      main.className = 'item-main';
      var t = document.createElement('input');
      t.type = 'text';
      t.className = 'item-title';
      t.value = it.title;
      t.maxLength = 200;
      t.setAttribute('aria-label', 'Tiêu đề');
      t.addEventListener('input', function () { it.title = t.value; save(); });
      t.addEventListener('change', function () { it.title = t.value.trim(); t.value = it.title; save(true); });
      var src = document.createElement('div');
      src.className = 'item-src';
      src.textContent = it.type === 'image' ? 'Ảnh mã tải lên' : it.link;
      src.title = src.textContent;
      main.appendChild(t);
      main.appendChild(src);
      var warn = densityWarning(it, shown);
      if (warn) {
        var b = document.createElement('div');
        b.className = 'badge ' + warn.level;
        b.textContent = warn.text;
        main.appendChild(b);
      }

      var acts = document.createElement('div');
      acts.className = 'item-actions';
      acts.appendChild(iconBtn('↑', 'Đưa lên', idx === 0, function () { move(it.id, -1); }));
      acts.appendChild(iconBtn('↓', 'Đưa xuống', idx === items.length - 1, function () { move(it.id, 1); }));
      var del = iconBtn('Xoá', 'Xoá mã này', false, function () {
        if (!window.confirm('Xoá mã “' + it.title + '”?')) return;
        state.data.items = state.data.items.filter(function (x) { return x.id !== it.id; });
        save(true);
        renderList();
      });
      del.classList.add('danger');
      acts.appendChild(del);

      li.appendChild(cb);
      li.appendChild(thumb);
      li.appendChild(main);
      li.appendChild(acts);
      ul.appendChild(li);
    });
  }

  function densityWarning(it, shownCount) {
    if (it.type !== 'link') return null;
    var modules;
    try { modules = qrFor(it.link).modules; } catch (e) { return { level: 'bad', text: 'Link dài quá, không tạo được mã.' }; }
    var count = it.show ? shownCount : shownCount + 1;
    var items = state.data.items.filter(function (x) { return x.show || x === it; });
    var level = L.densityLevel(L.modulePixels(expectedSide(items), modules));
    if (level === 'ok') return null;
    var when = it.show ? 'với ' + count + ' mã đang hiện' : 'nếu bật hiện cùng ' + shownCount + ' mã kia';
    if (level === 'warn') return { level: 'warn', text: 'Mã khá dày ' + when + ': người dân cần đứng gần mới quét được. Link ngắn hơn sẽ dễ quét hơn.' };
    return { level: 'bad', text: 'Mã quá dày ' + when + ': nhiều điện thoại sẽ không quét được. Nên dùng link ngắn hơn hoặc hiện ít mã hơn.' };
  }

  function iconBtn(label, title, disabled, onClick) {
    var b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.title = title;
    b.setAttribute('aria-label', title);
    b.disabled = disabled;
    b.addEventListener('click', onClick);
    return b;
  }

  function move(id, delta) {
    state.data.items = L.moveItem(state.data.items, id, delta);
    save(true);
    renderList();
  }

  $('add-defaults').addEventListener('click', function () {
    var before = state.data.items.length;
    state.data.items = L.addMissing(state.data.items, window.QRDefaults);
    var n = state.data.items.length - before;
    if (n) save(true);
    renderList();
    toast(n ? 'Đã thêm ' + n + ' thủ tục có sẵn.' : 'Danh sách đã có đủ các thủ tục có sẵn.');
  });
  $('show-all').addEventListener('click', function () { setAll(true); });
  $('show-none').addEventListener('click', function () { setAll(false); });
  function setAll(v) {
    state.data.items.forEach(function (it) { it.show = v; });
    save(true);
    renderList();
  }

  // ---------- Ảnh ----------
  function loadImage(file) {
    return new Promise(function (resolve, reject) {
      if (!file || !/^image\//.test(file.type)) return reject(new Error('not image'));
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () { URL.revokeObjectURL(url); resolve(img); };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error('bad image')); };
      img.src = url;
    });
  }

  function drawScaled(img, max) {
    var w = img.naturalWidth, h = img.naturalHeight;
    var k = Math.min(1, max / Math.max(w, h));
    var c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(w * k));
    c.height = Math.max(1, Math.round(h * k));
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    return c;
  }

  function imageToDataUrl(img, max) { return drawScaled(img, max).toDataURL('image/png'); }

  function decodeQr(img) {
    var sizes = [1200, 800, 500];
    for (var i = 0; i < sizes.length; i++) {
      var c = drawScaled(img, sizes[i]);
      var data = c.getContext('2d').getImageData(0, 0, c.width, c.height);
      var r = jsQR(data.data, c.width, c.height, { inversionAttempts: 'attemptBoth' });
      if (r && r.data) return r.data;
    }
    return '';
  }

  // ---------- Tiện ích ----------
  function shorten(s, n) { s = String(s); return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  var toastTimer = null;
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }

  // ---------- Khởi động ----------
  Promise.all([api.loadData(), api.authStatus(), api.isFullscreen(), api.appInfo()]).then(function (r) {
    state.data = r[0];
    state.hasPassword = r[1].hasPassword;
    state.minLength = r[1].minLength;
    setFullscreen(r[2]);
    $('foot').textContent = 'QR Kit ' + r[3].version + ' · Dữ liệu lưu tại ' + r[3].dataDir;
    renderDisplay();
    if (r[3].openSettings) setTab('settings');
  });

  // Cho kiểm thử tự động gọi vào.
  window.__qrkit = { state: state, setTab: setTab, layoutGrid: layoutGrid, lastGrid: function () { return lastGrid; } };
})();

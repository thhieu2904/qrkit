(function () {
  'use strict';
  var L = window.QRLogic;
  var api = window.qrkit;
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];

  var DEFAULT_LOGO = 'assets/logo.png';
  var state = { data: null, hasPassword: false, minLength: 4, unlocked: false, tab: 'display', fullscreen: false };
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

  // ---------- Tab ----------
  function setTab(tab) {
    if (tab === state.tab) return;
    if (state.tab === 'settings' && tab !== 'settings') lock(); // rời Cài đặt là khoá lại
    state.tab = tab;
    $('view-display').hidden = tab !== 'display';
    $('view-settings').hidden = tab !== 'settings';
    document.querySelectorAll('.tab').forEach(function (b) { b.setAttribute('aria-selected', String(b.dataset.tab === tab)); });
    if (tab === 'display') renderDisplay();
    else renderSettings();
  }
  document.querySelectorAll('.tab').forEach(function (b) {
    b.addEventListener('click', function () { setTab(b.dataset.tab); });
  });

  function setFullscreen(v) {
    state.fullscreen = !!v;
    document.body.classList.toggle('fullscreen', state.fullscreen);
    if (state.fullscreen) setTab('display');
    requestAnimationFrame(layoutGrid);
  }
  $('btn-fullscreen').addEventListener('click', function () { api.toggleFullscreen(); });
  api.onFullscreenChange(setFullscreen);

  // ---------- Tab Hiển thị ----------
  function shownItems() { return state.data.items.filter(function (it) { return it.show; }); }

  function renderBanner() {
    var name = state.data.agencyName.trim();
    $('banner-name').textContent = name;
    $('banner-logo').src = state.data.logo || DEFAULT_LOGO;
    $('banner').hidden = false;
    $('banner-name').hidden = !name;
  }

  function renderDisplay() {
    renderBanner();
    var grid = $('grid');
    grid.textContent = '';
    var items = shownItems();
    $('empty').hidden = items.length > 0;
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

  var lastGrid = null;
  function layoutGrid() {
    if (state.tab !== 'display') return;
    var grid = $('grid');
    var cells = grid.children;
    var g = L.computeGrid(cells.length, grid.clientWidth, grid.clientHeight);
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
      title.style.marginTop = Math.round(g.font * 0.45) + 'px';
      title.style.maxWidth = Math.round(Math.min(g.cellW, g.side * 1.25)) + 'px';
    }
  }
  new ResizeObserver(function () { layoutGrid(); }).observe($('grid'));

  // Ẩn con trỏ chuột trên màn hình hiển thị khi không động tới 3 giây.
  var cursorTimer = null;
  $('view-display').addEventListener('mousemove', function () {
    var v = $('view-display');
    v.classList.remove('hide-cursor');
    clearTimeout(cursorTimer);
    cursorTimer = setTimeout(function () { v.classList.add('hide-cursor'); }, 3000);
  });

  // Ước lượng cỡ mã trên tab Hiển thị khi có `count` mã đang hiện (dùng để cảnh báo mã dày).
  function expectedSide(count) {
    if (lastGrid && state.tab === 'display') return lastGrid.side;
    var w = window.innerWidth - 56;
    var h = window.innerHeight - (state.fullscreen ? 0 : 48) - Math.max(80, window.innerHeight * 0.13) - 40;
    if (state.fullscreen === false && window.screen && window.screen.height) {
      // Màn hình thường để toàn màn hình khi cho dân quét: tính theo cỡ màn hình nếu lớn hơn cửa sổ.
      w = Math.max(w, window.screen.width - 56);
      h = Math.max(h, window.screen.height - Math.max(80, window.screen.height * 0.13) - 40);
    }
    var g = L.computeGrid(Math.max(1, count), w, h);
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

  $('btn-lock').addEventListener('click', function () { lock(); renderSettings(); });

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

  // ---------- Tab Cài đặt ----------
  function renderSettings() {
    var needCreate = !state.hasPassword;
    var needUnlock = state.hasPassword && !state.unlocked;
    $('gate-create').hidden = !needCreate;
    $('gate-unlock').hidden = !needUnlock;
    $('settings-body').hidden = needCreate || needUnlock;
    ['create-err', 'unlock-err'].forEach(function (id) { showErr(id, ''); });
    if (needCreate) { $('create-pw').focus(); return; }
    if (needUnlock) { $('unlock-pw').focus(); return; }
    $('agency-name').value = state.data.agencyName;
    $('agency-logo').src = state.data.logo || DEFAULT_LOGO;
    $('logo-reset').disabled = !state.data.logo;
    renderList();
  }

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

  $('add-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var title = $('add-title').value.trim();
    if (!title) { $('add-title').focus(); return showErr('add-err', 'Nhập tiêu đề để người dân biết mã này dùng làm gì.'); }
    var item = { id: L.newId(), title: title, show: true, createdAt: Date.now(), type: 'link', link: '', image: '' };
    if (addMode === 'link') {
      var link = L.normalizeLink($('add-link').value);
      if (!link) { $('add-link').focus(); return showErr('add-err', 'Dán link cần tạo mã.'); }
      item.link = link;
    } else {
      if (!pendingImage) return showErr('add-err', 'Chọn ảnh mã QR.');
      if (pendingImage.link) item.link = pendingImage.link;
      else { item.type = 'image'; item.image = pendingImage.image; }
    }
    if (item.type === 'link') {
      try { qrFor(item.link); } catch (err) { return showErr('add-err', 'Link dài quá, không tạo được mã. Hãy dùng link ngắn hơn.'); }
    }
    state.data.items.push(item);
    save(true);
    resetAddForm();
    renderList();
    toast('Đã thêm “' + shorten(title, 40) + '”.');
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
    var level = L.densityLevel(L.modulePixels(expectedSide(count), modules));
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
    state.fullscreen = r[2];
    document.body.classList.toggle('fullscreen', state.fullscreen);
    $('foot').textContent = 'QR Kit ' + r[3].version + ' · Dữ liệu lưu tại ' + r[3].dataDir;
    renderDisplay();
  });

  // Cho kiểm thử tự động gọi vào.
  window.__qrkit = { state: state, setTab: setTab, layoutGrid: layoutGrid, lastGrid: function () { return lastGrid; } };
})();

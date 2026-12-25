/* 戒学书院 · 阅读增强 core.js
   Shared helpers: settings/themes, data access, progress/history, notes,
   search-history, scroll memory, settings/backup sheets, update push, toast. ES5 syntax on purpose. */
(function (window, document) {
  'use strict';

  var JX = window.JX = window.JX || {};
  var PREFIX = 'jx:';
  JX.APP_VERSION = '1.5.0-reader';

  /* ------------------------------------------------------------------ *
   * Small helpers
   * ------------------------------------------------------------------ */
  function extend(target, source) {
    if (source) {
      for (var k in source) {
        if (Object.prototype.hasOwnProperty.call(source, k)) target[k] = source[k];
      }
    }
    return target;
  }
  function clamp(n, min, max) { return Math.max(min, Math.min(max, n)); }
  function hasClass(el, name) { return el && (' ' + el.className + ' ').indexOf(' ' + name + ' ') > -1; }
  function toggleClass(el, name, on) {
    if (!el) return;
    if (on) { if (!hasClass(el, name)) el.className = (el.className ? el.className + ' ' : '') + name; }
    else if (hasClass(el, name)) el.className = (' ' + el.className + ' ').replace(' ' + name + ' ', ' ').replace(/^\s+|\s+$/g, '');
  }
  function matches(el, sel) {
    var fn = el.matches || el.webkitMatchesSelector || el.msMatchesSelector;
    return fn ? fn.call(el, sel) : false;
  }
  function closest(el, sel) {
    while (el && el.nodeType === 1) {
      if (matches(el, sel)) return el;
      el = el.parentNode;
    }
    return null;
  }

  JX.qs = function (sel, root) { return (root || document).querySelector(sel); };
  JX.qsa = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  JX.closest = closest;
  JX.on = function (el, type, fn) { if (el) el.addEventListener(type, fn, false); };
  JX.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };

  /* ------------------------------------------------------------------ *
   * Icons (inline SVG for dynamic UI; static pages use the sprite)
   * ------------------------------------------------------------------ */
  var ICON_PATHS = {
    back: '<path d="M15 5l-7 7 7 7"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20.2 20.2l-3.8-3.8"/>',
    settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
    home: '<path d="M4 11l8-7 8 7"/><path d="M6.2 9.8V19h11.6V9.8"/>',
    book: '<path d="M12 6.2C10 4.7 7 4.6 4 5.1v13.7c3-.5 6-.4 8 1.1 2-1.5 5-1.6 8-1.1V5.1c-3-.5-6-.4-8 1.1z"/><path d="M12 6.2v13.7"/>',
    chevron: '<path d="M9 5l7 7-7 7"/>',
    trash: '<path d="M4 7h16M9 7V4.2h6V7M6.2 7l1 13h9.6l1-13"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7.6V12l3 2"/>',
    top: '<path d="M12 19V5M6 11l6-6 6 6"/>',
    list: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    check: '<path d="M5 12.5l4.2 4.2L19 6.8"/>',
    note: '<path d="M6.5 3.5h8L18 7v13.5H6.5z"/><path d="M14.5 3.5V7H18"/><path d="M9 11h6M9 14.5h4"/>',
    edit: '<path d="M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20z"/><path d="M13.5 6.5l4 4"/>',
    backup: '<path d="M4 7.2h16v12.3H4z"/><path d="M3 4.2h18v3H3z"/><path d="M9.5 11.6h5"/>',
    update: '<path d="M12 4v10"/><path d="M7.5 10.5L12 15l4.5-4.5"/><path d="M5 19.5h14"/>'
  };
  JX.icon = function (name, cls) {
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON_PATHS[name] || '') + '</svg>';
  };

  /* ------------------------------------------------------------------ *
   * Storage (localStorage with in-memory fallback)
   * ------------------------------------------------------------------ */
  var memStore = {};
  var storageOk = true;
  function rawGet(key) {
    try { return window.localStorage.getItem(PREFIX + key); }
    catch (e) { storageOk = false; return memStore[PREFIX + key] == null ? null : memStore[PREFIX + key]; }
  }
  function rawSet(key, value) {
    try { window.localStorage.setItem(PREFIX + key, value); }
    catch (e) { storageOk = false; memStore[PREFIX + key] = value; }
  }
  function rawRemove(key) {
    try { window.localStorage.removeItem(PREFIX + key); } catch (e) {}
    delete memStore[PREFIX + key];
  }
  function read(key, fallback) {
    var raw = rawGet(key);
    if (raw == null) return fallback;
    try {
      var v = JSON.parse(raw);
      return v == null ? fallback : v;
    } catch (e) { return fallback; }
  }
  function write(key, value) {
    try { rawSet(key, JSON.stringify(value)); } catch (e) {}
  }
  JX.storageOk = function () { return storageOk; };

  /* ------------------------------------------------------------------ *
   * Settings: theme / font size / line height
   * ------------------------------------------------------------------ */
  var THEME_COLORS = { day: '#f6f3ec', sepia: '#efe4cf', green: '#e5eee1', night: '#101214' };
  JX.THEMES = [
    { id: 'day', label: '日间' },
    { id: 'sepia', label: '米黄' },
    { id: 'green', label: '护眼' },
    { id: 'night', label: '夜间' }
  ];
  JX.FONT_MIN = 15;
  JX.FONT_MAX = 28;
  JX.LINE_HEIGHTS = [
    { label: '紧凑', value: 1.65 },
    { label: '标准', value: 1.9 },
    { label: '宽松', value: 2.15 }
  ];
  JX.defaultSettings = { theme: 'day', fontSize: 19, lineHeight: 1.9, autoUpdate: true };

  JX.getSettings = function () {
    var s = read('settings', {});
    var out = extend({}, JX.defaultSettings);
    if (s && typeof s === 'object') {
      if (s.theme && THEME_COLORS[s.theme]) out.theme = s.theme;
      if (typeof s.fontSize === 'number' && isFinite(s.fontSize)) out.fontSize = clamp(Math.round(s.fontSize), JX.FONT_MIN, JX.FONT_MAX);
      if (typeof s.lineHeight === 'number' && isFinite(s.lineHeight)) out.lineHeight = s.lineHeight;
      if (typeof s.autoUpdate === 'boolean') out.autoUpdate = s.autoUpdate;
    }
    return out;
  };

  JX.applySettings = function (settings) {
    settings = settings || JX.getSettings();
    var html = document.documentElement;
    html.setAttribute('data-theme', settings.theme);
    html.style.setProperty('--read-size', settings.fontSize + 'px');
    html.style.setProperty('--read-lh', String(settings.lineHeight));
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', THEME_COLORS[settings.theme] || THEME_COLORS.day);
    JX.updateSheet();
    return settings;
  };

  JX.saveSettings = function (patch) {
    var s = extend(JX.getSettings(), patch || {});
    s.fontSize = clamp(Math.round(s.fontSize), JX.FONT_MIN, JX.FONT_MAX);
    write('settings', s);
    return JX.applySettings(s);
  };

  /* ------------------------------------------------------------------ *
   * Books / articles data (books-data.js -> window.JX_BOOKS)
   * ------------------------------------------------------------------ */
  JX.data = function () {
    if (JX._data) return JX._data;
    var raw = window.JX_BOOKS || { v: 1, books: [] };
    var books = [], flat = [], byU = {}, byCode = {};
    (raw.books || []).forEach(function (b, bi) {
      var book = { code: b[0], name: b[1], index: bi, count: b[2].length, articles: [] };
      b[2].forEach(function (a) {
        var item = { title: a[0], u: a[1], idx: flat.length, book: book };
        book.articles.push(item);
        flat.push(item);
        byU[item.u] = item;
      });
      books.push(book);
      byCode[book.code] = book;
    });
    JX._data = { books: books, flat: flat, byU: byU, byCode: byCode, total: flat.length };
    return JX._data;
  };
  JX.article = function (u) { return JX.data().byU[u] || null; };
  JX.book = function (code) { JX.data(); return JX._byCode || JX.data().byCode[code] || null; };
  JX.resolveArticle = function (href) {
    var m = String(href || '').match(/(\d{3})\/(\d{3})\.html/);
    if (!m) return null;
    return JX.article(m[1] + '/' + m[2] + '.html');
  };
  JX.neighbors = function (item) {
    var d = JX.data();
    return { prev: d.flat[item.idx - 1] || null, next: d.flat[item.idx + 1] || null };
  };

  /* ------------------------------------------------------------------ *
   * Reading progress / history
   * ------------------------------------------------------------------ */
  var progressCache = null;
  function progressAll() {
    if (!progressCache) {
      var p = read('progress', {});
      progressCache = (p && typeof p === 'object') ? p : {};
    }
    return progressCache;
  }
  JX.DONE_P = 0.9; // 单篇读到 90% 即记为已读完（与阅读器状态一致）
  JX.getProgress = function (u) {
    var v = progressAll()[u];
    return (v && typeof v === 'object') ? v : null;
  };
  JX.setProgress = function (u, data) {
    var all = progressAll();
    var rec = all[u] || {};
    if (data.p != null) rec.p = clamp(Number(data.p) || 0, 0, 1);
    if (data.y != null) rec.y = Math.max(0, Math.round(Number(data.y) || 0));
    if (data.read != null) rec.read = Math.max(0, Math.round(Number(data.read) || 0));
    // 一旦读完，read 标记保持（重新打开或往回翻都不会掉）
    if ((Number(rec.p) || 0) >= JX.DONE_P) rec.read = Math.max(1, Number(rec.read) || 0);
    rec.ts = Date.now();
    all[u] = rec;
    write('progress', all);
    return rec;
  };
  JX.isRead = function (u) {
    var r = JX.getProgress(u);
    if (!r) return false;
    return (Number(r.read) || 0) > 0 || (Number(r.p) || 0) >= JX.DONE_P;
  };
  // 整本书的阅读情况：done = 已读完篇数；finished = 全书读完
  JX.bookState = function (code) {
    var book = (code && typeof code === 'object') ? code : JX.book(code);
    var out = { total: 0, done: 0, started: 0, sum: 0, finished: false };
    if (!book) return out;
    out.total = book.count;
    book.articles.forEach(function (a) {
      var p = JX.getProgress(a.u);
      var pct = p ? (Number(p.p) || 0) : 0;
      var read = JX.isRead(a.u);
      if (read) out.done++;
      if (read || pct > 0.02) { out.started++; out.sum += read ? 1 : pct; }
    });
    out.finished = out.total > 0 && out.done >= out.total;
    return out;
  };
  JX.progressList = function () {
    var all = progressAll(), out = [];
    for (var u in all) {
      if (!Object.prototype.hasOwnProperty.call(all, u)) continue;
      var r = all[u] || {};
      var item = JX.article(u);
      if (!item) continue;
      out.push({ u: u, p: Number(r.p) || 0, y: Number(r.y) || 0, ts: Number(r.ts) || 0, read: Number(r.read) || 0, done: JX.isRead(u), item: item });
    }
    out.sort(function (a, b) { return b.ts - a.ts; });
    return out;
  };
  JX.getLast = function () {
    var v = read('last', null);
    return (v && typeof v === 'object' && v.u) ? v : null;
  };
  JX.setLast = function (u) { write('last', { u: u, ts: Date.now() }); };
  JX.clearHistory = function () {
    progressCache = {};
    write('progress', {});
    rawRemove('last');
    write('scroll', {});
  };
  JX.removeHistory = function (u) {
    var all = progressAll();
    if (all[u]) { delete all[u]; write('progress', all); }
    var last = JX.getLast();
    if (last && last.u === u) rawRemove('last');
    var sc = read('scroll', {});
    if (sc && sc[u]) { delete sc[u]; write('scroll', sc); }
  };

  /* ------------------------------------------------------------------ *
   * Notes & highlights (position notes, highlighted quotes, quote notes)
   * ------------------------------------------------------------------ */
  JX.NOTE_MAX = 2000;
  JX.QUOTE_MAX = 800;
  JX.notes = function () {
    var a = read('notes', []);
    return Array.isArray(a) ? a : [];
  };
  function cleanNoteText(text) {
    return String(text == null ? '' : text).replace(/\r\n?/g, '\n').replace(/^\s+|\s+$/g, '').slice(0, JX.NOTE_MAX);
  }
  function cleanQuote(text) {
    return String(text == null ? '' : text).replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '').slice(0, JX.QUOTE_MAX);
  }
  function newNoteId() {
    return 'n' + Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36);
  }
  JX.addNote = function (u, text, pos, extra) {
    text = cleanNoteText(text);
    var quote = extra && extra.quote ? cleanQuote(extra.quote) : '';
    var start = extra ? Math.max(0, Math.round(Number(extra.start) || 0)) : 0;
    var end = extra ? Math.max(0, Math.round(Number(extra.end) || 0)) : 0;
    if (quote && !(end > start)) { quote = ''; start = 0; end = 0; }
    if (!u || (!text && !quote)) return null;
    var a = JX.notes();
    var note = { id: newNoteId(), u: u, text: text, ts: Date.now(), p: 0, y: 0 };
    if (pos) {
      note.p = clamp(Number(pos.p) || 0, 0, 1);
      note.y = Math.max(0, Math.round(Number(pos.y) || 0));
    }
    if (quote) {
      note.quote = quote;
      note.start = start;
      note.end = end;
    }
    a.unshift(note);
    if (a.length > 500) a.length = 500;
    write('notes', a);
    return note;
  };
  JX.updateNote = function (id, text) {
    text = cleanNoteText(text);
    if (!id) return null;
    var a = JX.notes(), found = null;
    for (var i = 0; i < a.length; i++) {
      if (a[i] && a[i].id === id) {
        if (!text && !a[i].quote) return null;
        a[i].text = text;
        a[i].ts = Date.now();
        found = a[i];
        break;
      }
    }
    if (found) write('notes', a);
    return found;
  };
  JX.removeNote = function (id) {
    var a = JX.notes().filter(function (n) { return n && n.id !== id; });
    write('notes', a);
  };
  JX.noteById = function (id) {
    if (!id) return null;
    var a = JX.notes();
    for (var i = 0; i < a.length; i++) if (a[i] && a[i].id === id) return a[i];
    return null;
  };
  JX.noteList = function () {
    var out = [];
    JX.notes().forEach(function (n) {
      if (!n || !n.id || !n.u) return;
      var item = JX.article(n.u);
      if (!item) return;
      out.push({ id: n.id, u: n.u, text: String(n.text || ''), ts: Number(n.ts) || 0, p: Number(n.p) || 0, y: Number(n.y) || 0, quote: String(n.quote || ''), start: Number(n.start) || 0, end: Number(n.end) || 0, item: item });
    });
    out.sort(function (a, b) { return b.ts - a.ts; });
    return out;
  };
  JX.notesFor = function (u) {
    return JX.noteList().filter(function (n) { return n.u === u; });
  };
  JX.noteCount = function (u) {
    if (u) return JX.notesFor(u).length;
    return JX.noteList().length;
  };

  /* ------------------------------------------------------------------ *
   * Recent searches
   * ------------------------------------------------------------------ */
  JX.recentSearches = function () {
    var a = read('recent', []);
    return Array.isArray(a) ? a : [];
  };
  JX.addRecentSearch = function (q) {
    q = String(q == null ? '' : q).replace(/^\s+|\s+$/g, '');
    if (!q) return;
    var a = JX.recentSearches().filter(function (x) { return x !== q; });
    a.unshift(q);
    write('recent', a.slice(0, 10));
  };
  JX.clearRecentSearches = function () { write('recent', []); };

  /* ------------------------------------------------------------------ *
   * Scroll memory (per article URL, independent of sessionStorage)
   * ------------------------------------------------------------------ */
  JX.getScroll = function (u) {
    var all = read('scroll', {});
    var v = all && all[u];
    return (v && typeof v === 'object') ? v : null;
  };
  JX.setScroll = function (u, y) {
    var all = read('scroll', {});
    if (!all || typeof all !== 'object') all = {};
    all[u] = { y: Math.max(0, Math.round(Number(y) || 0)), ts: Date.now() };
    var keys = Object.keys(all);
    if (keys.length > 80) {
      keys.sort(function (a, b) { return (all[a].ts || 0) - (all[b].ts || 0); });
      for (var i = 0; i < keys.length - 80; i++) delete all[keys[i]];
    }
    write('scroll', all);
  };

  /* ------------------------------------------------------------------ *
   * Formatting / URL helpers
   * ------------------------------------------------------------------ */
  JX.pct = function (p) { return Math.round(clamp(Number(p) || 0, 0, 1) * 100) + '%'; };
  JX.timeAgo = function (ts) {
    if (!ts) return '';
    var diff = Date.now() - ts;
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
    if (diff < 7 * 86400000) return Math.floor(diff / 86400000) + ' 天前';
    var d = new Date(ts);
    return (d.getMonth() + 1) + ' 月 ' + d.getDate() + ' 日';
  };
  JX.parseQuery = function () {
    var out = {}, s = window.location.search.replace(/^\?/, '');
    if (!s) return out;
    s.split('&').forEach(function (kv) {
      if (!kv) return;
      var i = kv.indexOf('='), k = i < 0 ? kv : kv.slice(0, i), v = i < 0 ? '' : kv.slice(i + 1);
      try { out[decodeURIComponent(k)] = decodeURIComponent(v.replace(/\+/g, ' ')); } catch (e) {}
    });
    return out;
  };
  JX.urlWithQuery = function (href, q) { return href + (q ? '?q=' + encodeURIComponent(q) : ''); };
  JX.estimateMinutes = function (chars) { return Math.max(1, Math.round((Number(chars) || 0) / 420)); };

  /* ------------------------------------------------------------------ *
   * Settings sheet
   * ------------------------------------------------------------------ */
  JX.sheetHTML = function () {
    var themes = JX.THEMES.map(function (t) {
      return '<button type="button" class="jx-swatch" data-theme-swatch="' + t.id + '" aria-label="' + t.label + '主题"><i></i><span>' + t.label + '</span></button>';
    }).join('');
    var lhs = JX.LINE_HEIGHTS.map(function (l) {
      return '<button type="button" data-lh-btn="' + l.value + '">' + l.label + '</button>';
    }).join('');
    return '<div class="jx-sheet-backdrop" id="jxSheetBackdrop" aria-hidden="true">' +
      '<div class="jx-sheet" role="dialog" aria-modal="true" aria-label="阅读设置">' +
        '<div class="jx-sheet-handle"></div>' +
        '<div class="jx-sheet-head">' +
          '<div class="jx-sheet-title">阅读设置</div>' +
          '<button type="button" class="jx-sheet-close" data-sheet-close aria-label="关闭设置">' + JX.icon('close') + '</button>' +
        '</div>' +
        '<div class="jx-set-row">' +
          '<div><div class="jx-set-label">阅读主题</div><div class="jx-set-sub">日间 · 米黄 · 护眼 · 夜间</div></div>' +
          '<div class="jx-swatches">' + themes + '</div>' +
        '</div>' +
        '<div class="jx-set-row">' +
          '<div><div class="jx-set-label">字号</div><div class="jx-set-sub">' + JX.FONT_MIN + ' – ' + JX.FONT_MAX + ' px</div></div>' +
          '<div class="jx-stepper">' +
            '<button type="button" class="jx-step-btn" data-size-step="-1" aria-label="减小字号">A−</button>' +
            '<span class="jx-step-val" data-size-val>19</span>' +
            '<button type="button" class="jx-step-btn" data-size-step="1" aria-label="增大字号">A+</button>' +
          '</div>' +
        '</div>' +
        '<div class="jx-set-row">' +
          '<div><div class="jx-set-label">行距</div><div class="jx-set-sub">行间疏密</div></div>' +
          '<div class="jx-seg">' + lhs + '</div>' +
        '</div>' +
        '<div class="jx-set-row">' +
          '<div><div class="jx-set-label">更新推送</div><div class="jx-set-sub">当前版本 v<span data-app-version></span> · 免 VPN 检查更新</div></div>' +
          '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" data-update-check>' + JX.icon('update') + '<span data-update-label>检查更新</span></button>' +
        '</div>' +
        '<div class="jx-set-row">' +
          '<div><div class="jx-set-label">自动弹窗提醒</div><div class="jx-set-sub">有新版时自动提醒，不自动下载或安装</div></div>' +
          '<button type="button" class="jx-switch" role="switch" aria-checked="true" aria-label="自动提醒更新" data-update-auto><i></i></button>' +
        '</div>' +
        '<div class="jx-update-status" id="jxUpdateStatus" role="status" hidden></div>' +
        '<div class="jx-set-row">' +
          '<div><div class="jx-set-label">备份与恢复</div><div class="jx-set-sub">导出设置、进度与笔记；换机或重装后恢复</div></div>' +
          '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" data-open-backup>' + JX.icon('backup') + '<span>备份</span></button>' +
        '</div>' +
        '<p class="jx-sheet-note">设置会自动保存，并对所有文章生效。夜间主题会同时调整首页、书库与搜索页的配色。更新检查只读取版本信息（经免 VPN 镜像，不上传阅读数据）；关闭「自动弹窗提醒」后仍可手动检查。</p>' +
      '</div>' +
    '</div>';
  };

  JX.initSheet = function () {
    if (document.getElementById('jxSheetBackdrop')) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = JX.sheetHTML();
    if (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    JX.updateSheet();
  };

  JX.openSheet = function () {
    JX.closeBackup();
    JX.initSheet();
    var b = document.getElementById('jxSheetBackdrop');
    if (!b) return;
    b.className = 'jx-sheet-backdrop is-show';
    b.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
  };

  JX.closeSheet = function () {
    var b = document.getElementById('jxSheetBackdrop');
    if (!b) return;
    b.className = 'jx-sheet-backdrop';
    b.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
  };

  JX.updateSheet = function () {
    var s = JX.getSettings();
    JX.qsa('[data-theme-swatch]').forEach(function (el) {
      var on = el.getAttribute('data-theme-swatch') === s.theme;
      toggleClass(el, 'is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    JX.qsa('[data-lh-btn]').forEach(function (el) {
      var on = Math.abs(parseFloat(el.getAttribute('data-lh-btn')) - s.lineHeight) < 0.01;
      toggleClass(el, 'is-on', on);
      el.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    JX.qsa('[data-size-val]').forEach(function (el) { el.textContent = s.fontSize; });
    JX.qsa('[data-size-step]').forEach(function (el) {
      var dir = parseInt(el.getAttribute('data-size-step'), 10);
      el.disabled = (dir < 0 && s.fontSize <= JX.FONT_MIN) || (dir > 0 && s.fontSize >= JX.FONT_MAX);
    });
    JX.qsa('[data-update-auto]').forEach(function (el) {
      var on = s.autoUpdate !== false;
      toggleClass(el, 'is-on', on);
      el.setAttribute('aria-checked', on ? 'true' : 'false');
    });
    JX.qsa('[data-app-version]').forEach(function (el) { el.textContent = JX.APP_VERSION; });
  };

  /* ------------------------------------------------------------------ *
   * Backup & restore (reading settings / progress / notes)
   * ------------------------------------------------------------------ */
  JX.BACKUP_PREFIX = 'JX-BACKUP-1:';
  var restoreArmed = false;
  var restoreTimer = null;

  function b64encode(text) {
    try { return window.btoa(unescape(encodeURIComponent(text))); }
    catch (e) { return ''; }
  }
  function b64decode(text) {
    try { return decodeURIComponent(escape(window.atob(text))); }
    catch (e) { return ''; }
  }
  function backupStatus(msg, isErr) {
    var el = document.getElementById('jxBackupStatus');
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
    toggleClass(el, 'is-error', !!isErr);
  }

  JX.exportBackup = function () {
    var data = {
      app: 'jxsy-reader',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: {
        settings: JX.getSettings(),
        progress: read('progress', {}),
        last: read('last', null),
        scroll: read('scroll', {}),
        notes: JX.notes(),
        recent: JX.recentSearches()
      }
    };
    var json = '';
    try { json = JSON.stringify(data); } catch (e) { return ''; }
    return JX.BACKUP_PREFIX + b64encode(json);
  };

  JX.parseBackup = function (text) {
    var t = String(text == null ? '' : text).replace(/\s+/g, '');
    if (!t) throw new Error('请先粘贴备份码');
    if (t.indexOf(JX.BACKUP_PREFIX) !== 0) throw new Error('这不是本应用的备份码');
    var b64 = t.slice(JX.BACKUP_PREFIX.length);
    if (!b64 || !/^[A-Za-z0-9+/=]+$/.test(b64)) throw new Error('备份码格式不正确');
    var json = b64decode(b64);
    if (!json) throw new Error('备份码无法解码');
    var obj = null;
    try { obj = JSON.parse(json); } catch (e) { throw new Error('备份内容已损坏'); }
    if (!obj || obj.app !== 'jxsy-reader' || Number(obj.version) !== 1 || !obj.data || typeof obj.data !== 'object') {
      throw new Error('备份格式或版本不支持');
    }
    return obj;
  };

  JX.importBackup = function (text) {
    var obj = JX.parseBackup(text);
    var d = obj.data, data = JX.data();
    var rawSettings = (d.settings && typeof d.settings === 'object') ? d.settings : {};
    var lh = Number(rawSettings.lineHeight);
    if (!isFinite(lh) || lh < 1.2 || lh > 3) lh = JX.defaultSettings.lineHeight;
    var settings = {
      theme: rawSettings.theme && THEME_COLORS[rawSettings.theme] ? rawSettings.theme : JX.defaultSettings.theme,
      fontSize: clamp(Math.round(Number(rawSettings.fontSize) || JX.defaultSettings.fontSize), JX.FONT_MIN, JX.FONT_MAX),
      lineHeight: lh,
      autoUpdate: typeof rawSettings.autoUpdate === 'boolean' ? rawSettings.autoUpdate : JX.defaultSettings.autoUpdate
    };
    var progress = {};
    if (d.progress && typeof d.progress === 'object') {
      Object.keys(d.progress).forEach(function (u) {
        if (!data.byU[u]) return;
        var r = d.progress[u];
        if (!r || typeof r !== 'object') return;
        var p = clamp(Number(r.p) || 0, 0, 1);
        var rd = Math.max(0, Math.round(Number(r.read) || 0));
        if (p >= JX.DONE_P) rd = Math.max(1, rd);
        progress[u] = { p: p, y: Math.max(0, Math.round(Number(r.y) || 0)), ts: Number(r.ts) || Date.now(), read: rd };
      });
    }
    var scroll = {};
    if (d.scroll && typeof d.scroll === 'object') {
      Object.keys(d.scroll).forEach(function (u) {
        if (!data.byU[u]) return;
        var s = d.scroll[u];
        if (!s || typeof s !== 'object') return;
        scroll[u] = { y: Math.max(0, Math.round(Number(s.y) || 0)), ts: Number(s.ts) || Date.now() };
      });
    }
    var last = null;
    if (d.last && typeof d.last === 'object' && d.last.u && data.byU[d.last.u]) {
      last = { u: d.last.u, ts: Number(d.last.ts) || Date.now() };
    }
    var notes = [], seen = {};
    if (Object.prototype.toString.call(d.notes) === '[object Array]') {
      for (var i = 0; i < d.notes.length && notes.length < 500; i++) {
        var n = d.notes[i];
        if (!n || typeof n !== 'object' || !n.u || !data.byU[n.u]) continue;
        var text = cleanNoteText(n.text);
        var quote = n.quote ? cleanQuote(n.quote) : '';
        var start = Math.max(0, Math.round(Number(n.start) || 0));
        var end = Math.max(0, Math.round(Number(n.end) || 0));
        if (quote && !(end > start)) quote = '';
        if (!text && !quote) continue;
        var id = (typeof n.id === 'string' && /^[A-Za-z0-9_-]{1,64}$/.test(n.id)) ? n.id : '';
        if (!id || seen[id]) {
          do { id = newNoteId(); } while (seen[id]);
        }
        seen[id] = 1;
        var item = { id: id, u: n.u, text: text, ts: Number(n.ts) || Date.now(), p: clamp(Number(n.p) || 0, 0, 1), y: Math.max(0, Math.round(Number(n.y) || 0)) };
        if (quote) { item.quote = quote; item.start = start; item.end = end; }
        notes.push(item);
      }
    }
    var recent = [];
    if (Object.prototype.toString.call(d.recent) === '[object Array]') {
      for (var j = 0; j < d.recent.length && recent.length < 10; j++) {
        var q = String(d.recent[j] == null ? '' : d.recent[j]).replace(/^\s+|\s+$/g, '');
        if (q && recent.indexOf(q) < 0) recent.push(q);
      }
    }
    JX.saveSettings(settings);
    progressCache = progress;
    write('progress', progress);
    if (last) write('last', last); else rawRemove('last');
    write('scroll', scroll);
    write('notes', notes);
    write('recent', recent);
    return { settings: 1, progress: Object.keys(progress).length, notes: notes.length, scroll: Object.keys(scroll).length };
  };

  JX.backupHTML = function () {
    return '<div class="jx-sheet-backdrop" id="jxBackupBackdrop" aria-hidden="true">' +
      '<div class="jx-sheet jx-backup-sheet" role="dialog" aria-modal="true" aria-label="备份与恢复">' +
        '<div class="jx-sheet-handle"></div>' +
        '<div class="jx-sheet-head">' +
          '<div class="jx-sheet-title">备份与恢复</div>' +
          '<button type="button" class="jx-sheet-close" data-backup-close aria-label="关闭备份">' + JX.icon('close') + '</button>' +
        '</div>' +
        '<p class="jx-backup-desc">备份内容包括阅读设置、阅读进度与记录、笔记与划线、最近搜索。备份码是一段文本，不会上传，也不含书籍正文。</p>' +
        '<div class="jx-backup-actions">' +
          '<button type="button" class="jx-btn jx-btn--sm" id="jxBackupCreate">' + JX.icon('backup') + '<span>生成备份</span></button>' +
          '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" id="jxBackupCopy">复制</button>' +
          '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" id="jxBackupPaste">从剪贴板粘贴</button>' +
        '</div>' +
        '<textarea id="jxBackupText" class="jx-note-input jx-backup-text" spellcheck="false" autocomplete="off" placeholder="点击「生成备份」得到备份码；恢复时把备份码粘贴到这里。"></textarea>' +
        '<div class="jx-backup-status" id="jxBackupStatus" hidden></div>' +
        '<div class="jx-backup-restore">' +
          '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" id="jxBackupRestore">恢复备份</button>' +
        '</div>' +
        '<p class="jx-backup-hint">恢复会覆盖本机的阅读设置、阅读进度、记录、笔记和划线；书籍正文不受影响。恢复成功后页面会自动刷新。建议先把备份码保存到微信收藏、备忘录或网盘。</p>' +
      '</div>' +
    '</div>';
  };

  function resetRestore() {
    restoreArmed = false;
    if (restoreTimer) { clearTimeout(restoreTimer); restoreTimer = null; }
    var btn = document.getElementById('jxBackupRestore');
    if (btn) {
      btn.disabled = false;
      btn.textContent = '恢复备份';
      btn.className = 'jx-btn jx-btn--ghost jx-btn--sm';
    }
  }

  JX.initBackup = function () {
    if (document.getElementById('jxBackupBackdrop')) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = JX.backupHTML();
    if (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    var bd = document.getElementById('jxBackupBackdrop');
    if (!bd) return;
    var ta = document.getElementById('jxBackupText');
    var btnRestore = document.getElementById('jxBackupRestore');
    JX.on(bd, 'click', function (e) { if (e.target === bd) JX.closeBackup(); });
    JX.qsa('[data-backup-close]', bd).forEach(function (el) { JX.on(el, 'click', function () { JX.closeBackup(); }); });
    JX.on(document.getElementById('jxBackupCreate'), 'click', function () {
      var code = JX.exportBackup();
      if (!code) { backupStatus('生成备份失败，请检查浏览器存储是否可用。', true); return; }
      ta.value = code;
      try { ta.setSelectionRange(0, 0); ta.scrollTop = 0; } catch (e) {}
      resetRestore();
      backupStatus('已生成备份（' + code.length + ' 字符，' + JX.progressList().length + ' 条阅读记录、' + JX.noteCount() + ' 条笔记/划线）。点「复制」保存。', false);
    });
    JX.on(document.getElementById('jxBackupCopy'), 'click', function () {
      if (!ta.value) { backupStatus('还没有备份码，请先点「生成备份」。', true); return; }
      ta.focus();
      try { ta.select(); } catch (e) {}
      var ok = false;
      try { ok = document.execCommand('copy'); } catch (e) {}
      if (ok) { backupStatus('已复制到剪贴板，请粘贴到安全的地方保存。', false); return; }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(ta.value).then(function () {
          backupStatus('已复制到剪贴板，请粘贴到安全的地方保存。', false);
        }, function () {
          backupStatus('无法自动复制，请长按输入框全选后复制。', true);
        });
        return;
      }
      backupStatus('当前环境不支持自动复制，请长按输入框全选后复制。', true);
    });
    JX.on(document.getElementById('jxBackupPaste'), 'click', function () {
      if (navigator.clipboard && navigator.clipboard.readText) {
        navigator.clipboard.readText().then(function (text) {
          if (!text) { backupStatus('剪贴板里没有内容。', true); return; }
          ta.value = String(text).replace(/^\s+|\s+$/g, '');
          resetRestore();
          backupStatus('已从剪贴板粘贴，点「恢复备份」继续。', false);
        }, function () {
          backupStatus('无法读取剪贴板，请长按输入框手动粘贴。', true);
        });
        return;
      }
      backupStatus('当前环境不支持一键粘贴，请长按输入框手动粘贴。', true);
    });
    JX.on(ta, 'input', resetRestore);
    JX.on(btnRestore, 'click', function () {
      var text = ta.value;
      if (!String(text || '').replace(/\s+/g, '')) { backupStatus('请先粘贴备份码。', true); return; }
      try { JX.parseBackup(text); }
      catch (e) { backupStatus('备份码无效：' + (e && e.message ? e.message : '无法识别'), true); resetRestore(); return; }
      if (!restoreArmed) {
        restoreArmed = true;
        btnRestore.textContent = '确认覆盖并恢复';
        btnRestore.className = 'jx-btn jx-btn--sm';
        backupStatus('将用这个备份覆盖本机数据（设置、进度、记录、笔记、划线）。请再点一次确认。', false);
        if (restoreTimer) clearTimeout(restoreTimer);
        restoreTimer = setTimeout(resetRestore, 8000);
        return;
      }
      var res = null;
      try { res = JX.importBackup(text); }
      catch (e) { backupStatus('恢复失败：' + (e && e.message ? e.message : '未知错误'), true); resetRestore(); return; }
      resetRestore();
      btnRestore.disabled = true;
      backupStatus('恢复成功：' + res.progress + ' 条阅读记录、' + res.notes + ' 条笔记/划线、' + res.scroll + ' 条滚动记忆。正在刷新…', false);
      setTimeout(function () { window.location.reload(); }, 650);
    });
  };

  JX.openBackup = function () {
    JX.closeSheet();
    JX.initBackup();
    var b = document.getElementById('jxBackupBackdrop');
    if (!b) return;
    resetRestore();
    backupStatus('', false);
    b.className = 'jx-sheet-backdrop is-show';
    b.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
  };

  JX.closeBackup = function () {
    var b = document.getElementById('jxBackupBackdrop');
    if (!b) return;
    b.className = 'jx-sheet-backdrop';
    b.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('#jxSheetBackdrop.is-show')) document.documentElement.style.overflow = '';
    resetRestore();
  };

  /* ------------------------------------------------------------------ *
   * Update push (version feed, settings row, update dialog)
   * Feed: docs/updates.json on main, read through no-VPN mirrors first.
   * ------------------------------------------------------------------ */
  JX.UPDATE_APP_ID = 'jxsy-reader';
  JX.UPDATE_INTERVAL = 6 * 60 * 60 * 1000;
  JX.UPDATE_SNOOZE = 24 * 60 * 60 * 1000;
  JX.UPDATE_TIMEOUT = 5200;
  JX.UPDATE_FEEDS = [
    'https://gh-proxy.com/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json',
    'https://gh-proxy.org/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json',
    'https://cdn.jsdelivr.net/gh/1suien/JieXueShuYuan@main/docs/updates.json',
    'https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json'
  ];
  JX.UPDATE_LINKS = {
    primary: 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    mirror: 'https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    github: 'https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    page: 'https://github.com/1suien/JieXueShuYuan/releases/latest'
  };
  JX._updateBusy = false;
  JX._currentUpdate = null;

  function versionParts(v) {
    var m = String(v == null ? '' : v).replace(/^v/i, '').match(/\d+(?:\.\d+)*/);
    if (!m) return null;
    var parts = m[0].split('.');
    for (var i = 0; i < parts.length; i++) parts[i] = parseInt(parts[i], 10) || 0;
    while (parts.length < 3) parts.push(0);
    return parts;
  }
  JX.compareVersions = function (a, b) {
    var pa = versionParts(a), pb = versionParts(b);
    if (!pa || !pb) return 0;
    var n = Math.max(pa.length, pb.length);
    for (var i = 0; i < n; i++) {
      var x = pa[i] || 0, y = pb[i] || 0;
      if (x > y) return 1;
      if (x < y) return -1;
    }
    return 0;
  };

  function updateState() {
    var s = read('update', {});
    return (s && typeof s === 'object' && Object.prototype.toString.call(s) !== '[object Array]') ? s : {};
  }
  function saveUpdateState(st) { write('update', st || {}); }
  function validFeed(f) {
    if (!f || typeof f !== 'object') return false;
    if (f.app && f.app !== JX.UPDATE_APP_ID) return false;
    if (!versionParts(f.version)) return false;
    return true;
  }
  function fetchFeed(url, done) {
    var xhr;
    try { xhr = new XMLHttpRequest(); } catch (e) { done(new Error('xhr')); return; }
    var finished = false;
    var timer = setTimeout(function () {
      if (finished) return;
      finished = true;
      try { xhr.abort(); } catch (e) {}
      done(new Error('timeout'));
    }, JX.UPDATE_TIMEOUT);
    function finish(err, feed) {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      if (err) done(err); else done(null, feed);
    }
    try {
      xhr.open('GET', url, true);
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4 || finished) return;
        if (xhr.status >= 200 && xhr.status < 300) {
          var f = null;
          try { f = JSON.parse(xhr.responseText); } catch (e) { finish(new Error('json')); return; }
          if (!validFeed(f)) { finish(new Error('feed')); return; }
          finish(null, f);
        } else {
          finish(new Error('http ' + xhr.status));
        }
      };
      xhr.onerror = function () { finish(new Error('network')); };
      xhr.ontimeout = function () { finish(new Error('timeout')); };
      xhr.timeout = JX.UPDATE_TIMEOUT;
      xhr.send();
    } catch (e2) { finish(e2); }
  }
  JX.fetchUpdateFeed = function (done) {
    var urls = JX.UPDATE_FEEDS.slice();
    var pending = urls.length;
    var settled = false;
    var totalTimer = setTimeout(function () {
      if (settled) return;
      settled = true;
      done(new Error('timeout'));
    }, JX.UPDATE_TIMEOUT + 500);
    function finish(err, feed) {
      if (settled) return;
      settled = true;
      clearTimeout(totalTimer);
      if (err) done(err); else done(null, feed);
    }
    urls.forEach(function (base) {
      var url = base + (base.indexOf('?') < 0 ? '?' : '&') + '_=' + Date.now();
      fetchFeed(url, function (err, feed) {
        if (settled) return;
        if (!err && feed) { finish(null, feed); return; }
        pending--;
        if (pending <= 0) finish(new Error('all'));
      });
    });
  };

  function httpLink(u) { return (typeof u === 'string' && /^https:\/\//i.test(u)) ? u : ''; }
  function normNotes(v) {
    var arr = [];
    function pushLine(raw) {
      var s = String(raw == null ? '' : raw).replace(/^\s+|\s+$/g, '');
      if (!s || arr.length >= 8) return;
      arr.push(s.length > 300 ? s.slice(0, 300) + '…' : s);
    }
    if (Object.prototype.toString.call(v) === '[object Array]') {
      for (var i = 0; i < v.length && arr.length < 8; i++) pushLine(v[i]);
    } else if (typeof v === 'string') {
      var lines = v.split(/\r?\n/);
      for (var j = 0; j < lines.length && arr.length < 8; j++) pushLine(lines[j]);
    }
    return arr;
  }
  function fmtSize(n) {
    n = Number(n) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  }
  function updInfo(feed) {
    var version = String(feed.version || '').replace(/^v/i, '');
    if (!versionParts(version)) return null;
    var links = (feed.links && typeof feed.links === 'object') ? feed.links : {};
    return {
      version: version,
      notes: normNotes(feed.notes),
      size: Number(feed.size) || 0,
      date: (typeof feed.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(feed.date)) ? feed.date : '',
      links: {
        primary: httpLink(links.primary) || JX.UPDATE_LINKS.primary,
        mirror: httpLink(links.mirror) || JX.UPDATE_LINKS.mirror,
        github: httpLink(links.github) || JX.UPDATE_LINKS.github,
        page: httpLink(links.page) || JX.UPDATE_LINKS.page
      }
    };
  }
  function setUpdateStatus(msg, isErr) {
    var el = document.getElementById('jxUpdateStatus');
    if (!el) return;
    el.textContent = msg || '';
    el.hidden = !msg;
    toggleClass(el, 'is-error', !!isErr);
  }
  function setUpdateBusy(busy) {
    JX.qsa('[data-update-check]').forEach(function (el) {
      el.disabled = !!busy;
      toggleClass(el, 'is-busy', !!busy);
      var lbl = el.querySelector('[data-update-label]');
      if (lbl) lbl.textContent = busy ? '检查中…' : '检查更新';
    });
  }
  function updateDialogHTML(info) {
    var notes = '';
    (info.notes || []).forEach(function (n) { notes += '<li class="jx-update-note">' + JX.esc(n) + '</li>'; });
    if (!notes) notes = '<li class="jx-update-note">更新说明暂缺，请到版本页查看详情。</li>';
    var meta = [];
    if (info.date) meta.push(JX.esc(info.date));
    if (info.size) meta.push('约 ' + JX.esc(fmtSize(info.size)));
    return '<div class="jx-update" role="dialog" aria-modal="true" aria-labelledby="jxUpdateTitle">' +
      '<button type="button" class="jx-update-x" data-update-close aria-label="稍后提醒">' + JX.icon('close') + '</button>' +
      '<div class="jx-update-icon">' + JX.icon('update') + '</div>' +
      '<div class="jx-update-kicker">发现新版本</div>' +
      '<h2 class="jx-update-title" id="jxUpdateTitle">戒学书院 v' + JX.esc(info.version) + '</h2>' +
      (meta.length ? '<div class="jx-update-meta">' + meta.join(' · ') + '</div>' : '') +
      '<div class="jx-update-section">更新内容</div>' +
      '<ul class="jx-update-notes">' + notes + '</ul>' +
      '<div class="jx-update-linkbox">' +
        '<div class="jx-update-link-label">免 VPN 下载地址</div>' +
        '<div class="jx-update-link" id="jxUpdateLink">' + JX.esc(info.links.primary) + '</div>' +
      '</div>' +
      '<p class="jx-update-tip">点「去更新」会复制下载链接并尝试打开浏览器；下载完成后直接安装即可。阅读记录、笔记与设置都会保留，不会自动下载或安装。</p>' +
      '<button type="button" class="jx-btn jx-update-go" id="jxUpdateGo">' + JX.icon('update') + '<span>去更新</span></button>' +
      '<div class="jx-update-secondary">' +
        '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" data-update-close>稍后提醒</button>' +
        '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" data-update-ignore>忽略此版本</button>' +
      '</div>' +
    '</div>';
  }
  JX.showUpdateDialog = function (info) {
    if (!info) return;
    JX._currentUpdate = info;
    JX.closeSheet();
    JX.closeBackup();
    var b = document.getElementById('jxUpdateBackdrop');
    if (!b) {
      b = document.createElement('div');
      b.id = 'jxUpdateBackdrop';
      b.className = 'jx-update-backdrop';
      b.setAttribute('aria-hidden', 'true');
      document.body.appendChild(b);
    }
    b.innerHTML = updateDialogHTML(info);
    b.className = 'jx-update-backdrop is-show';
    b.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    var st = updateState();
    st.lastSeen = info.version;
    saveUpdateState(st);
  };
  JX.closeUpdateDialog = function (snooze) {
    var b = document.getElementById('jxUpdateBackdrop');
    if (!b || !hasClass(b, 'is-show')) return;
    var info = JX._currentUpdate;
    if (snooze !== false && info) {
      var st = updateState();
      st.snoozeVersion = info.version;
      st.snoozeUntil = Date.now() + JX.UPDATE_SNOOZE;
      saveUpdateState(st);
      setUpdateStatus('已稍后提醒（24 小时内不再自动弹出）', false);
    }
    b.className = 'jx-update-backdrop';
    b.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('.jx-sheet-backdrop.is-show')) document.documentElement.style.overflow = '';
  };
  JX.ignoreUpdate = function () {
    var info = JX._currentUpdate;
    if (info) {
      var st = updateState();
      st.dismissed = info.version;
      delete st.snoozeVersion;
      delete st.snoozeUntil;
      saveUpdateState(st);
      setUpdateStatus('已忽略 v' + info.version + '，不再自动提醒', false);
    }
    JX.closeUpdateDialog(false);
    JX.toast('已忽略此版本，不再自动提醒', { duration: 2600 });
  };
  JX.copyText = function (text) {
    text = String(text == null ? '' : text);
    if (!text) return false;
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.left = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.focus();
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) {}
      try { ok = !!document.execCommand('copy'); } catch (e2) {}
      document.body.removeChild(ta);
      if (ok) { try { window.getSelection().removeAllRanges(); } catch (e3) {} }
    } catch (e4) {}
    if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
      try { navigator.clipboard.writeText(text); ok = true; } catch (e5) {}
    }
    return ok;
  };
  function cordovaScriptSrc() {
    var dir = (window.location && window.location.pathname ? window.location.pathname : '').replace(/[^\/]*$/, '');
    if (/\/html\/[^\/]+\/$/.test(dir)) return '../../cordova.js';
    if (/\/html\/$/.test(dir)) return '../cordova.js';
    return 'cordova.js';
  }
  JX.loadCordova = function (done) {
    done = done || function () {};
    var called = false;
    function finish(ok) { if (called) return; called = true; done(!!ok); }
    function has() { return !!(window.cordova && window.cordova.InAppBrowser && typeof window.cordova.InAppBrowser.open === 'function'); }
    if (has()) { finish(true); return; }
    var sc = document.getElementById('jxCordovaScript');
    if (!sc) {
      var src = cordovaScriptSrc();
      if (!src) { finish(false); return; }
      sc = document.createElement('script');
      sc.id = 'jxCordovaScript';
      sc.src = src;
      sc.onerror = function () { finish(false); };
      (document.head || document.body || document.documentElement).appendChild(sc);
    }
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (has()) { clearInterval(timer); finish(true); return; }
      if (tries >= 40) { clearInterval(timer); finish(false); }
    }, 60);
  };
  JX.openExternal = function (url) {
    if (typeof JX._openExternalHook === 'function') { JX._openExternalHook(url); return; }
    var isApp = /\/android_asset\//.test(window.location.pathname || '');
    if (!isApp) {
      try { window.open(url, '_blank'); } catch (e) {}
      return;
    }
    if (window.cordova && window.cordova.InAppBrowser && typeof window.cordova.InAppBrowser.open === 'function') {
      try { window.cordova.InAppBrowser.open(url, '_system'); return; } catch (e2) {}
    }
    JX.loadCordova(function (ok) {
      if (ok) {
        try { window.cordova.InAppBrowser.open(url, '_system'); return; } catch (e3) {}
      }
      JX.toast('下载链接已复制，请到系统浏览器粘贴下载', { duration: 3600 });
    });
  };
  JX.openUpdateDownload = function () {
    var info = JX._currentUpdate;
    var url = info && info.links ? info.links.primary : '';
    if (!url) { JX.toast('更新链接缺失，请到项目主页查看', { duration: 2600 }); return; }
    var copied = JX.copyText(url);
    JX.toast(copied ? '下载链接已复制，正在尝试打开浏览器…' : '正在尝试打开浏览器；如未打开，请手动访问项目主页', { duration: 3000 });
    JX.openExternal(url);
  };
  JX.checkForUpdate = function (opts) {
    opts = opts || {};
    var manual = !!opts.manual;
    if (JX._updateBusy) {
      if (manual) JX.toast('正在检查更新，请稍候…', { duration: 1800 });
      return;
    }
    JX._updateBusy = true;
    var pre = updateState();
    pre.lastCheck = Date.now();
    saveUpdateState(pre);
    if (manual) { setUpdateBusy(true); setUpdateStatus('正在检查更新…', false); }
    JX.fetchUpdateFeed(function (err, feed) {
      JX._updateBusy = false;
      if (manual) setUpdateBusy(false);
      if (err || !feed) {
        if (manual) {
          setUpdateStatus('检查失败，请检查网络后重试', true);
          JX.toast('检查更新失败，请检查网络后重试', { duration: 2800 });
        }
        return;
      }
      var st = updateState();
      var info = null;
      if (JX.compareVersions(feed.version, JX.APP_VERSION) > 0) info = updInfo(feed);
      st.lastCheck = Date.now();
      if (info && !manual) {
        if (st.dismissed === info.version) info = null;
        else if (st.snoozeVersion === info.version && Number(st.snoozeUntil) > Date.now()) info = null;
      }
      saveUpdateState(st);
      if (info) {
        setUpdateStatus('发现新版本 v' + info.version, false);
        if (manual) JX.toast('发现新版本 v' + info.version, { duration: 1800 });
        JX.showUpdateDialog(info);
      } else if (manual) {
        var msg = '当前已是最新版本（v' + JX.APP_VERSION + '）';
        setUpdateStatus(msg, false);
        JX.toast(msg, { duration: 2200 });
      }
    });
  };
  JX.maybeAutoCheckUpdate = function () {
    if (!JX.getSettings().autoUpdate) return;
    var testing = !!window.JX_UPDATE_TEST;
    if (!testing && !/\/android_asset\//.test(window.location.pathname || '')) return;
    if (navigator.onLine === false) return;
    var st = updateState();
    if (Date.now() - (Number(st.lastCheck) || 0) < JX.UPDATE_INTERVAL) return;
    setTimeout(function () { JX.checkForUpdate({ manual: false }); }, 500);
  };

  /* ------------------------------------------------------------------ *
   * Toast
   * ------------------------------------------------------------------ */
  var toastTimer = null;
  JX.hideToast = function () {
    var el = document.getElementById('jxToast');
    if (el) el.className = 'jx-toast';
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
  };
  JX.toast = function (message, opts) {
    opts = opts || {};
    var el = document.getElementById('jxToast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'jxToast';
      el.className = 'jx-toast';
      el.setAttribute('role', 'status');
      document.body.appendChild(el);
    }
    el.innerHTML = '<span class="jx-toast-text">' + JX.esc(message) + '</span>' +
      (opts.action ? '<button type="button" class="jx-toast-action">' + JX.esc(opts.action) + '</button>' : '');
    if (opts.action && typeof opts.onAction === 'function') {
      var btn = el.querySelector('.jx-toast-action');
      if (btn) btn.addEventListener('click', function (ev) { ev.preventDefault(); JX.hideToast(); opts.onAction(); }, false);
    }
    el.className = 'jx-toast is-show';
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.className = 'jx-toast'; toastTimer = null; }, opts.duration || 2400);
  };
  // Let the page show a toast from a link/button without writing JS.
  JX.bindToastTriggers = function (root) {
    JX.qsa('[data-toast]', root).forEach(function (el) {
      if (el.getAttribute('data-toast-bound')) return;
      el.setAttribute('data-toast-bound', '1');
      el.addEventListener('click', function (e) {
        e.preventDefault();
        JX.toast(el.getAttribute('data-toast'));
      }, false);
    });
  };

  /* ------------------------------------------------------------------ *
   * Top bar shadow on scroll
   * ------------------------------------------------------------------ */
  JX.initTopbarScroll = function () {
    var bars = JX.qsa('.jx-topbar');
    if (!bars.length) return;
    var update = function () {
      var y = window.pageYOffset || document.documentElement.scrollTop || 0;
      bars.forEach(function (b) { toggleClass(b, 'is-scrolled', y > 4); });
    };
    window.addEventListener('scroll', update, false);
    update();
  };

  /* ------------------------------------------------------------------ *
   * Global delegated handlers (settings sheet + no-op links)
   * ------------------------------------------------------------------ */
  JX.initDelegates = function () {
    if (JX._delegates) return;
    JX._delegates = true;
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (closest(t, '[data-open-settings]')) { e.preventDefault(); JX.openSheet(); return; }
      if (closest(t, '[data-sheet-close]')) { e.preventDefault(); JX.closeSheet(); return; }
      var ob = closest(t, '[data-open-backup]');
      if (ob) { e.preventDefault(); JX.closeSheet(); JX.openBackup(); return; }
      if (closest(t, '[data-update-check]')) { e.preventDefault(); JX.checkForUpdate({ manual: true }); return; }
      if (closest(t, '[data-update-auto]')) { e.preventDefault(); JX.saveSettings({ autoUpdate: !JX.getSettings().autoUpdate }); return; }
      if (closest(t, '#jxUpdateGo')) { e.preventDefault(); JX.openUpdateDownload(); return; }
      if (closest(t, '[data-update-ignore]')) { e.preventDefault(); JX.ignoreUpdate(); return; }
      if (closest(t, '[data-update-close]')) { e.preventDefault(); JX.closeUpdateDialog(true); return; }
      var ubd = closest(t, '#jxUpdateBackdrop');
      if (ubd && ubd === t) { JX.closeUpdateDialog(true); return; }
      var bd = closest(t, '#jxSheetBackdrop');
      if (bd && bd === t) { JX.closeSheet(); return; }
      var sw = closest(t, '[data-theme-swatch]');
      if (sw) { e.preventDefault(); JX.saveSettings({ theme: sw.getAttribute('data-theme-swatch') }); return; }
      var st = closest(t, '[data-size-step]');
      if (st) {
        e.preventDefault();
        var dir = parseInt(st.getAttribute('data-size-step'), 10) || 0;
        var cur = JX.getSettings();
        JX.saveSettings({ fontSize: cur.fontSize + dir });
        return;
      }
      var lh = closest(t, '[data-lh-btn]');
      if (lh) { e.preventDefault(); JX.saveSettings({ lineHeight: parseFloat(lh.getAttribute('data-lh-btn')) }); return; }
      // old placeholder links such as http://# should never navigate
      var a = closest(t, 'a');
      if (a) {
        var href = a.getAttribute('href') || '';
        if (href === 'http://#' || href === '#' || href === 'javascript:void(0)') e.preventDefault();
      }
    }, false);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' || e.keyCode === 27) {
        var ub = document.getElementById('jxUpdateBackdrop');
        if (ub && hasClass(ub, 'is-show')) { JX.closeUpdateDialog(true); return; }
        var bb = document.getElementById('jxBackupBackdrop');
        if (bb && hasClass(bb, 'is-show')) { JX.closeBackup(); return; }
        var b = document.getElementById('jxSheetBackdrop');
        if (b && hasClass(b, 'is-show')) JX.closeSheet();
      }
    }, false);
  };

  /* ------------------------------------------------------------------ *
   * Boot
   * ------------------------------------------------------------------ */
  JX.ready = function (fn) {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn, false);
    else fn();
  };
  JX.init = function () {
    JX.applySettings();
    JX.initSheet();
    JX.initDelegates();
    JX.initTopbarScroll();
    JX.maybeAutoCheckUpdate();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', JX.init, false);
  else JX.init();

})(window, document);

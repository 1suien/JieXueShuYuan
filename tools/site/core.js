/* 戒学书院 · 阅读增强 core.js
   Shared helpers: settings/themes, data access, progress/bookmarks/history,
   search-history, scroll memory, settings sheet, toast. ES5 syntax on purpose. */
(function (window, document) {
  'use strict';

  var JX = window.JX = window.JX || {};
  var PREFIX = 'jx:';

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
    bookmark: '<path d="M6.5 4.5h11a1 1 0 0 1 1 1V20l-6.5-4.2L5.5 20V5.5a1 1 0 0 1 1-1z"/>',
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
    edit: '<path d="M4 20l4.5-1 10-10a2.12 2.12 0 0 0-3-3l-10 10L4 20z"/><path d="M13.5 6.5l4 4"/>'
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
  JX.defaultSettings = { theme: 'day', fontSize: 19, lineHeight: 1.9 };

  JX.getSettings = function () {
    var s = read('settings', {});
    var out = extend({}, JX.defaultSettings);
    if (s && typeof s === 'object') {
      if (s.theme && THEME_COLORS[s.theme]) out.theme = s.theme;
      if (typeof s.fontSize === 'number' && isFinite(s.fontSize)) out.fontSize = clamp(Math.round(s.fontSize), JX.FONT_MIN, JX.FONT_MAX);
      if (typeof s.lineHeight === 'number' && isFinite(s.lineHeight)) out.lineHeight = s.lineHeight;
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
   * Bookmarks
   * ------------------------------------------------------------------ */
  JX.bookmarks = function () {
    var a = read('bookmarks', []);
    return Array.isArray(a) ? a : [];
  };
  JX.isBookmarked = function (u) {
    var a = JX.bookmarks();
    for (var i = 0; i < a.length; i++) if (a[i] && a[i].u === u) return true;
    return false;
  };
  JX.toggleBookmark = function (u, title) {
    var a = JX.bookmarks();
    for (var i = 0; i < a.length; i++) {
      if (a[i] && a[i].u === u) { a.splice(i, 1); write('bookmarks', a); return false; }
    }
    a.unshift({ u: u, t: title || '', ts: Date.now() });
    if (a.length > 600) a.length = 600;
    write('bookmarks', a);
    return true;
  };
  JX.removeBookmark = function (u) {
    var a = JX.bookmarks().filter(function (b) { return b && b.u !== u; });
    write('bookmarks', a);
  };
  JX.bookmarkList = function () {
    var out = [];
    JX.bookmarks().forEach(function (b) {
      if (!b || !b.u) return;
      var item = JX.article(b.u);
      if (!item) return;
      out.push({ u: b.u, ts: Number(b.ts) || 0, item: item });
    });
    out.sort(function (a, b) { return b.ts - a.ts; });
    return out;
  };

  /* ------------------------------------------------------------------ *
   * Notes (per-article text notes with reading position)
   * ------------------------------------------------------------------ */
  JX.NOTE_MAX = 2000;
  JX.notes = function () {
    var a = read('notes', []);
    return Array.isArray(a) ? a : [];
  };
  function cleanNoteText(text) {
    return String(text == null ? '' : text).replace(/\r\n?/g, '\n').replace(/^\s+|\s+$/g, '').slice(0, JX.NOTE_MAX);
  }
  function newNoteId() {
    return 'n' + Date.now().toString(36) + Math.floor(Math.random() * 1679616).toString(36);
  }
  JX.addNote = function (u, text, pos) {
    text = cleanNoteText(text);
    if (!u || !text) return null;
    var a = JX.notes();
    var note = { id: newNoteId(), u: u, text: text, ts: Date.now(), p: 0, y: 0 };
    if (pos) {
      note.p = clamp(Number(pos.p) || 0, 0, 1);
      note.y = Math.max(0, Math.round(Number(pos.y) || 0));
    }
    a.unshift(note);
    if (a.length > 500) a.length = 500;
    write('notes', a);
    return note;
  };
  JX.updateNote = function (id, text) {
    text = cleanNoteText(text);
    if (!id || !text) return null;
    var a = JX.notes(), found = null;
    for (var i = 0; i < a.length; i++) {
      if (a[i] && a[i].id === id) { a[i].text = text; a[i].ts = Date.now(); found = a[i]; break; }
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
      out.push({ id: n.id, u: n.u, text: String(n.text || ''), ts: Number(n.ts) || 0, p: Number(n.p) || 0, y: Number(n.y) || 0, item: item });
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
        '<p class="jx-sheet-note">设置会自动保存，并对所有文章生效。夜间主题会同时调整首页、书库与搜索页的配色。</p>' +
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
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', JX.init, false);
  else JX.init();

})(window, document);

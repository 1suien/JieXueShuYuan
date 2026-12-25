/* 戒学书院 · 阅读增强 core.js
   Shared helpers: settings/themes, data access, progress/history, notes,
   search-history, scroll memory, settings/backup sheets, update push, toast. ES5 syntax on purpose. */
(function (window, document) {
  'use strict';

  var JX = window.JX = window.JX || {};
  var PREFIX = 'jx:';
  JX.APP_VERSION = '1.6.0-reader';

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
          '<div><div class="jx-set-label">自动弹窗提醒</div><div class="jx-set-sub">每次进入软件自动检查，有新版本时弹窗提醒</div></div>' +
          '<button type="button" class="jx-switch" role="switch" aria-checked="true" aria-label="自动提醒更新" data-update-auto><i></i></button>' +
        '</div>' +
        '<div class="jx-update-status" id="jxUpdateStatus" role="status" hidden></div>' +
        '<div class="jx-set-row">' +
          '<div><div class="jx-set-label">备份与恢复</div><div class="jx-set-sub">导出设置、进度与笔记；换机或重装后恢复</div></div>' +
          '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" data-open-backup>' + JX.icon('backup') + '<span>备份</span></button>' +
        '</div>' +
        '<p class="jx-sheet-note">设置会自动保存，并对所有文章生效。夜间主题会同时调整首页、书库与搜索页的配色。进入软件时会自动检查更新（每次启动一次）；应用内下载仅在前台进行，不自动安装。关闭「自动弹窗提醒」后仍可手动检查。</p>' +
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
   * Update push + in-app update
   * Feed: docs/updates.json on main, read through no-VPN mirrors first.
   * Primary (gh-proxy.com / gh-proxy.org / raw GitHub) wins; jsDelivr @latest is fallback only
   * (tag-based, so a stale @main branch cache can never hide a release).
   * In-app download/install goes through the native UpdatePlugin.
   * ------------------------------------------------------------------ */
  JX.UPDATE_APP_ID = 'jxsy-reader';
  JX.UPDATE_SNOOZE_KEY = 'jx.update.snooze';
  JX.UPDATE_LAUNCH_KEY = 'jx.update.launch';
  JX.UPDATE_TIMEOUT = 5200;
  JX.UPDATE_FEEDS = [
    'https://gh-proxy.com/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json',
    'https://gh-proxy.org/https://raw.githubusercontent.com/1suien/JieXueShuYuan/main/docs/updates.json',
    'https://cdn.jsdelivr.net/gh/1suien/JieXueShuYuan@latest/docs/updates.json',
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
  JX._updateFlowBusy = false;
  JX._updateDownloadInfo = null;
  JX._updateReady = null;
  JX._updateDownloading = false;
  JX._updateToken = 0;
  JX._updateFlowStart = 0;
  JX._updateFlowTotal = 0;
  JX._updatePermInfo = null;
  JX._updatePermNext = 'download';
  JX._updatePermPending = false;
  JX._updatePermChecking = false;
  JX._updateBridgeLoading = false;
  JX._updateBridgeWaiters = [];
  JX._updateEventsBound = false;

  function versionParts(v) {
    var m = String(v == null ? '' : v).replace(/^v/i, '').match(/\d+(?:\.\d+)*/);
    if (!m) return null;
    return m[0].split('.').map(function (x) { return parseInt(x, 10) || 0; });
  }
  JX.compareVersions = function (a, b) {
    var pa = versionParts(a);
    var pb = versionParts(b);
    if (!pa || !pb) {
      var sa = String(a == null ? '' : a);
      var sb = String(b == null ? '' : b);
      return sa === sb ? 0 : (sa > sb ? 1 : -1);
    }
    var n = Math.max(pa.length, pb.length);
    for (var i = 0; i < n; i++) {
      var x = pa[i] || 0;
      var y = pb[i] || 0;
      if (x > y) return 1;
      if (x < y) return -1;
    }
    return 0;
  };

  function updateState() {
    try {
      var raw = window.localStorage.getItem('update');
      if (raw) {
        var p = JSON.parse(raw);
        return {
          lastCheck: Number(p.lastCheck) || 0,
          dismissed: typeof p.dismissed === 'string' ? p.dismissed : '',
          feed: p.feed && typeof p.feed === 'object' ? p.feed : null
        };
      }
    } catch (e) {}
    return { lastCheck: 0, dismissed: '', feed: null };
  }
  function saveUpdateState(st) {
    try {
      window.localStorage.setItem('update', JSON.stringify({
        lastCheck: Number(st.lastCheck) || 0,
        dismissed: st.dismissed || '',
        feed: st.feed && typeof st.feed === 'object' ? st.feed : null
      }));
    } catch (e) {}
  }
  function sessionGet(key) {
    try {
      var v = window.sessionStorage.getItem(key);
      if (v !== null) return v || '';
    } catch (e) {}
    var cache = JX._updateSession || (JX._updateSession = {});
    return cache[key] || '';
  }
  function sessionSet(key, value) {
    try { window.sessionStorage.setItem(key, String(value == null ? '' : value)); } catch (e) {}
    var cache = JX._updateSession || (JX._updateSession = {});
    cache[key] = String(value == null ? '' : value);
  }
  JX.updateSnoozeVersion = function () { return sessionGet(JX.UPDATE_SNOOZE_KEY); };
  JX.updateSessionChecked = function () { return sessionGet(JX.UPDATE_LAUNCH_KEY) === '1'; };
  JX.isUpdateSuppressed = function (version) {
    if (!version) return false;
    if (sessionGet(JX.UPDATE_SNOOZE_KEY) === version) return true;
    return updateState().dismissed === version;
  };

  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function validFeed(f) {
    return !!(f && typeof f === 'object' && f.app === JX.UPDATE_APP_ID && versionParts(f.version));
  }
  function fetchFeed(url, done) {
    var finished = false;
    function finish(v) {
      if (finished) return;
      finished = true;
      done(v);
    }
    try {
      var xhr = new XMLHttpRequest();
      xhr.open('GET', url + (url.indexOf('?') >= 0 ? '&' : '?') + '_=' + Date.now(), true);
      xhr.timeout = JX.UPDATE_TIMEOUT;
      xhr.onreadystatechange = function () {
        if (xhr.readyState !== 4) return;
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            var data = JSON.parse(xhr.responseText);
            finish(validFeed(data) ? data : null);
          } catch (e) { finish(null); }
        } else {
          finish(null);
        }
      };
      xhr.ontimeout = function () { finish(null); };
      xhr.onerror = function () { finish(null); };
      xhr.send();
    } catch (e) { finish(null); }
  }
  JX.fetchUpdateFeed = function (done) {
    var urls = JX.UPDATE_FEEDS;
    var primary = [];
    var fallback = '';
    urls.forEach(function (url) {
      if (/cdn\.jsdelivr\.net/.test(url)) fallback = url;
      else primary.push(url);
    });
    var settled = false;
    var remaining = primary.length;
    var primaryFailed = remaining === 0;
    var fallbackFeed = null;
    var fallbackDone = !fallback;
    var timer = setTimeout(function () { finish(fallbackFeed); }, JX.UPDATE_TIMEOUT + 900);
    function finish(feed) {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      done(feed || null);
    }
    function maybeFallback() {
      if (!primaryFailed) return;
      if (fallbackFeed) finish(fallbackFeed);
      else if (fallbackDone) finish(null);
    }
    primary.forEach(function (url) {
      fetchFeed(url, function (feed) {
        if (feed) { finish(feed); return; }
        remaining--;
        if (remaining <= 0) { primaryFailed = true; maybeFallback(); }
      });
    });
    if (fallback) {
      fetchFeed(fallback, function (feed) {
        fallbackFeed = feed;
        fallbackDone = true;
        maybeFallback();
      });
    }
  };
  function httpLink(v) {
    if (typeof v !== 'string') return '';
    v = v.replace(/^\s+|\s+$/g, '');
    return /^https?:\/\//i.test(v) ? v : '';
  }
  function normNotes(notes) {
    if (!Array.isArray(notes)) return [];
    var out = [];
    for (var i = 0; i < notes.length && out.length < 8; i++) {
      var s = String(notes[i] == null ? '' : notes[i]).replace(/^\s+|\s+$/g, '');
      if (s) out.push(s.length > 300 ? s.slice(0, 299) + '…' : s);
    }
    return out;
  }
  function fmtSize(n) {
    n = Number(n) || 0;
    if (n >= 1048576) return (n / 1048576).toFixed(1) + ' MB';
    if (n >= 1024) return Math.round(n / 1024) + ' KB';
    return n + ' B';
  }
  function updInfo(feed) {
    if (!feed) return null;
    var version = String(feed.version || '').replace(/^v/i, '');
    if (!versionParts(version)) return null;
    var links = (feed.links && typeof feed.links === 'object') ? feed.links : {};
    return {
      version: version,
      tag: typeof feed.tag === 'string' ? feed.tag : '',
      notes: normNotes(feed.notes),
      size: Number(feed.size) || 0,
      sha256: typeof feed.sha256 === 'string' ? feed.sha256.replace(/^\s+|\s+$/g, '').toLowerCase() : '',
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
    el.className = 'jx-update-status' + (isErr ? ' is-error' : '');
    el.hidden = !msg;
  }
  function setUpdateBusy(busy, msg) {
    var btn = document.querySelector('[data-update-check]');
    if (btn) btn.disabled = !!busy;
    var label = document.querySelector('[data-update-label]');
    if (label) label.textContent = busy ? (msg || '检查中…') : '检查更新';
  }
  function updateOverlayShown() {
    return !!document.querySelector('.jx-sheet-backdrop.is-show, #jxUpdateBackdrop.is-show, #jxUpdatePermBackdrop.is-show, #jxUpdateSheetBackdrop.is-show, #jxBackupBackdrop.is-show');
  }
  function lockUpdateScroll() { document.documentElement.style.overflow = 'hidden'; }
  function unlockUpdateScroll() { if (!updateOverlayShown()) document.documentElement.style.overflow = ''; }

  function updateBackdropEl(id, sheet) {
    var el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = sheet ? 'jx-sheet-backdrop jx-update-sheet-backdrop' : 'jx-update-backdrop';
      el.setAttribute('aria-hidden', 'true');
      document.body.appendChild(el);
    }
    return el;
  }
  function showUpdateOverlay(id, html, sheet) {
    var el = updateBackdropEl(id, sheet);
    el.innerHTML = html;
    el.setAttribute('aria-hidden', 'false');
    if (sheet) el.className = 'jx-sheet-backdrop jx-update-sheet-backdrop is-show';
    else if (el.className.indexOf('is-show') < 0) el.className += ' is-show';
    lockUpdateScroll();
    return el;
  }
  function hideUpdateOverlay(id) {
    var el = document.getElementById(id);
    if (!el) return;
    el.className = el.className.replace(/\s*is-show\b/g, '');
    el.setAttribute('aria-hidden', 'true');
    unlockUpdateScroll();
  }
  function hideUpdateFlowOverlays() {
    hideUpdateOverlay('jxUpdatePermBackdrop');
    hideUpdateOverlay('jxUpdateSheetBackdrop');
  }

  function updateDialogHTML(info) {
    var metaParts = [];
    if (info.date) metaParts.push(info.date);
    if (info.size) metaParts.push('约 ' + fmtSize(info.size));
    var meta = metaParts.length ? metaParts.join(' · ') : '新版本已发布';
    var notes = '';
    if (info.notes && info.notes.length) {
      notes = '<div class="jx-update-section">更新内容</div><ul class="jx-update-notes">' +
        info.notes.map(function (n) {
          return '<li class="jx-update-note">' + escHtml(n) + '</li>';
        }).join('') + '</ul>';
    }
    return '<div class="jx-update jx-update--v16" role="dialog" aria-modal="true" aria-label="发现新版本">' +
      '<button type="button" class="jx-update-x" data-update-close aria-label="稍后提醒">' + JX.icon('close') + '</button>' +
      '<div class="jx-update-icon">' + JX.icon('update') + '</div>' +
      '<div class="jx-update-kicker">发现新版本</div>' +
      '<h2 class="jx-update-title" id="jxUpdateTitle">戒学书院 v' + escHtml(info.version) + '</h2>' +
      '<div class="jx-update-meta">' + escHtml(meta) + '</div>' +
      notes +
      '<div class="jx-update-inline"><span class="dot"></span><span>应用内下载 · 免 VPN 镜像自动切换 · 下载后校验</span></div>' +
      '<button type="button" class="jx-btn jx-btn--primary jx-update-go" id="jxUpdateGo">' + JX.icon('update') + '立即更新</button>' +
      '<div class="jx-update-secondary jx-update-secondary--3">' +
        '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" data-update-browser>浏览器下载</button>' +
        '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" data-update-close>稍后提醒</button>' +
        '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" data-update-ignore>忽略此版本</button>' +
      '</div>' +
      '<p class="jx-update-tip">首次应用内更新需允许「安装未知应用」；下载完成后会校验安装包，再调起系统安装器。安装时系统还会再询问一次。</p>' +
    '</div>';
  }
  JX.showUpdateDialog = function (info) {
    if (!info || !info.version) return;
    JX._currentUpdate = info;
    if (JX.closeSheet) JX.closeSheet();
    if (JX.closeBackup) JX.closeBackup();
    hideUpdateFlowOverlays();
    showUpdateOverlay('jxUpdateBackdrop', updateDialogHTML(info), false);
    setUpdateStatus('发现新版本 v' + info.version, false);
  };
  JX.closeUpdateDialog = function (snooze) {
    hideUpdateOverlay('jxUpdateBackdrop');
    var info = JX._currentUpdate;
    if (snooze !== false && info && info.version) {
      sessionSet(JX.UPDATE_SNOOZE_KEY, info.version);
      setUpdateStatus('本次使用期间不再自动提醒，下次打开软件会再次检查更新。', false);
    }
  };
  JX.ignoreUpdate = function () {
    var info = JX._currentUpdate;
    if (!info || !info.version) return;
    var st = updateState();
    st.dismissed = info.version;
    saveUpdateState(st);
    sessionSet(JX.UPDATE_SNOOZE_KEY, '');
    JX.closeUpdateDialog(false);
    setUpdateStatus('已忽略此版本 v' + info.version + '；更新版本发布后会再提醒。', false);
    JX.toast('已忽略此版本 v' + info.version, { duration: 2200 });
  };

  function cordovaScriptSrc() {
    var p = (window.location && window.location.pathname) || '';
    if (/\/html\/[^/]+\/[^/]+\/?$/.test(p)) return '../../cordova.js';
    if (/\/html\//.test(p)) return '../cordova.js';
    return 'cordova.js';
  }
  function ensureCordovaScript() {
    if (document.getElementById('jxCordovaScript')) return;
    var s = document.createElement('script');
    s.id = 'jxCordovaScript';
    s.src = cordovaScriptSrc();
    s.async = true;
    (document.head || document.documentElement || document.body).appendChild(s);
  }
  JX.copyText = function (text) {
    var ok = false;
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', 'readonly');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (e) {}
      ok = document.execCommand('copy');
      document.body.removeChild(ta);
    } catch (e) {}
    if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
      try { navigator.clipboard.writeText(text); } catch (e) {}
    }
    return ok;
  };
  JX.loadCordova = function (done) {
    if (window.cordova && window.cordova.InAppBrowser && typeof window.cordova.InAppBrowser.open === 'function') {
      done();
      return;
    }
    ensureCordovaScript();
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (window.cordova && window.cordova.InAppBrowser && typeof window.cordova.InAppBrowser.open === 'function') {
        clearInterval(timer);
        done();
      } else if (tries > 40) {
        clearInterval(timer);
        done();
      }
    }, 60);
  };
  JX.openExternal = function (url) {
    if (typeof JX._openExternalHook === 'function') { JX._openExternalHook(url); return; }
    if (!window.cordova) {
      var opened = null;
      try { opened = window.open(url, '_blank'); } catch (e) {}
      if (opened) return;
    }
    JX.loadCordova(function () {
      if (window.cordova && window.cordova.InAppBrowser && typeof window.cordova.InAppBrowser.open === 'function') {
        try { window.cordova.InAppBrowser.open(url, '_system'); return; } catch (e) {}
      }
      JX.toast('下载链接已复制，请到系统浏览器粘贴下载', { duration: 2800 });
    });
  };
  JX.ensureUpdateBridge = function (done) {
    if (typeof window.JX_MOCK_UPDATE_PLUGIN === 'function') { done(true); return; }
    if (window.JX_MOCK_UPDATE_PLUGIN === false) { done(false); return; }
    if (window.cordova && typeof window.cordova.exec === 'function') { done(true); return; }
    if (JX._updateBridgeLoading) { JX._updateBridgeWaiters.push(done); return; }
    JX._updateBridgeLoading = true;
    JX._updateBridgeWaiters = [done];
    var finished = false;
    function finish(ok) {
      if (finished) return;
      finished = true;
      JX._updateBridgeLoading = false;
      var ws = JX._updateBridgeWaiters || [];
      JX._updateBridgeWaiters = [];
      ws.forEach(function (fn) { try { fn(ok); } catch (e) {} });
    }
    try {
      document.addEventListener('deviceready', function () {
        finish(!!(window.cordova && typeof window.cordova.exec === 'function'));
      }, false);
    } catch (e) {}
    ensureCordovaScript();
    var tries = 0;
    var timer = setInterval(function () {
      tries++;
      if (window.cordova && typeof window.cordova.exec === 'function') {
        clearInterval(timer);
        setTimeout(function () { finish(true); }, 80);
      } else if (tries > 44) {
        clearInterval(timer);
        finish(false);
      }
    }, 50);
  };
  JX.updateExec = function (action, args, success, error) {
    var mock = window.JX_MOCK_UPDATE_PLUGIN;
    if (typeof mock === 'function') {
      try {
        mock(action, args || {}, function (res) { if (success) success(res || {}); }, function (err) { if (error) error(err); });
      } catch (e) {
        if (error) error(String((e && e.message) || e));
      }
      return;
    }
    if (window.cordova && typeof window.cordova.exec === 'function') {
      try {
        window.cordova.exec(function (res) { if (success) success(res || {}); }, function (err) { if (error) error(err); }, 'UpdatePlugin', action, [args || {}]);
      } catch (e) {
        if (error) error(String((e && e.message) || e));
      }
      return;
    }
    if (error) error('native bridge unavailable');
  };
  JX.useBrowserDownload = function (info) {
    info = info || JX._currentUpdate || null;
    JX.closeUpdatePermission();
    JX.closeUpdateSheet();
    JX.closeUpdateDialog(false);
    var link = (info && info.links && info.links.primary) || JX.UPDATE_LINKS.primary;
    JX.copyText(link);
    JX.toast('下载链接已复制，正在尝试打开浏览器…', { duration: 2800 });
    JX.openExternal(link);
  };
  JX.openUpdateDownload = function () { JX.useBrowserDownload(JX._currentUpdate); };

  function updatePermissionHTML() {
    return '<div class="jx-update jx-update--v16 jx-update--perm" role="dialog" aria-modal="true" aria-label="允许安装未知应用">' +
      '<button type="button" class="jx-update-x" data-update-perm-close aria-label="暂不更新">' + JX.icon('close') + '</button>' +
      '<div class="jx-update-icon jx-perm-icon">' + JX.icon('check') + '</div>' +
      '<div class="jx-update-kicker">首次应用内更新</div>' +
      '<h2 class="jx-update-title">允许「安装未知应用」</h2>' +
      '<p class="jx-update-desc">系统需要你允许「戒学书院」安装应用，才能自动调起安装器。设置一次即可，后续更新不再询问。</p>' +
      '<div class="jx-perm-steps">' +
        '<div class="jx-perm-step"><b>1</b><span>点「去系统设置」，打开「允许安装未知应用」开关</span></div>' +
        '<div class="jx-perm-step"><b>2</b><span>返回软件后会自动继续下载并调起安装器</span></div>' +
      '</div>' +
      '<button type="button" class="jx-btn jx-btn--primary jx-update-go" id="jxUpdatePermGo">去系统设置</button>' +
      '<div class="jx-update-secondary jx-update-secondary--2">' +
        '<button type="button" class="jx-btn jx-btn--ghost" data-update-perm-close>暂不更新</button>' +
        '<button type="button" class="jx-btn jx-btn--ghost" data-update-browser>改用浏览器下载</button>' +
      '</div>' +
      '<p class="jx-update-tip">这是安卓系统要求，软件无法绕过；安装时系统还会再显示一次确认框。</p>' +
      '<div class="jx-perm-hint" id="jxPermHint" hidden></div>' +
    '</div>';
  }
  JX.showUpdatePermission = function (info, next) {
    info = info || JX._currentUpdate;
    if (!info) return;
    JX._updatePermInfo = info;
    JX._updatePermNext = next || 'download';
    JX._updatePermPending = false;
    JX._updatePermChecking = false;
    JX.closeUpdateDialog(false);
    JX.closeUpdateSheet();
    showUpdateOverlay('jxUpdatePermBackdrop', updatePermissionHTML(), false);
  };
  JX.closeUpdatePermission = function () {
    hideUpdateOverlay('jxUpdatePermBackdrop');
    JX._updatePermPending = false;
    JX._updatePermChecking = false;
  };
  JX.openUpdateInstallSettings = function () {
    JX._updatePermPending = true;
    var hint = document.getElementById('jxPermHint');
    if (hint) {
      hint.hidden = false;
      hint.textContent = '已打开系统设置；打开「允许安装未知应用」后返回软件即可继续。';
    }
    function fail() {
      var h = document.getElementById('jxPermHint');
      if (h) {
        h.hidden = false;
        h.textContent = '无法自动打开系统设置，请到系统设置 → 应用 → 戒学书院 → 允许安装未知应用中开启。';
      }
    }
    JX.updateExec('openInstallSettings', {}, function (res) {
      if (res && res.opened === false) fail();
    }, fail);
  };
  JX.onUpdateResume = function () {
    var bd = document.getElementById('jxUpdatePermBackdrop');
    if (!bd || bd.className.indexOf('is-show') < 0) return;
    if (!JX._updatePermPending || JX._updatePermChecking) return;
    JX._updatePermChecking = true;
    JX.updateExec('checkPermission', {}, function (res) {
      JX._updatePermChecking = false;
      if (!res || !res.granted) {
        var h = document.getElementById('jxPermHint');
        if (h) {
          h.hidden = false;
          h.textContent = '尚未开启权限；请回到系统设置打开「允许安装未知应用」后再返回。';
        }
        return;
      }
      JX._updatePermPending = false;
      var info = JX._updatePermInfo;
      var next = JX._updatePermNext;
      JX.closeUpdatePermission();
      if (next === 'install') JX.openUpdateInstaller(info);
      else JX.startUpdateDownload(info);
    }, function () { JX._updatePermChecking = false; });
  };
  JX.dismissUpdatePermission = function () {
    var info = JX._updatePermInfo;
    JX.closeUpdatePermission();
    if (info && info.version) {
      sessionSet(JX.UPDATE_SNOOZE_KEY, info.version);
      setUpdateStatus('已暂不更新 v' + info.version + '；本次使用期间不再自动提醒。', false);
    }
    JX.toast('已暂不更新', { duration: 1800 });
  };
  JX.initUpdateEvents = function () {
    if (JX._updateEventsBound) return;
    JX._updateEventsBound = true;
    window.addEventListener('focus', function () { JX.onUpdateResume(); }, false);
    document.addEventListener('resume', function () { JX.onUpdateResume(); }, false);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) JX.onUpdateResume();
    }, false);
  };

  function lineLabel(url) {
    try {
      var h = new URL(url, window.location.href).hostname;
      if (/gh-proxy\.com$/i.test(h)) return 'gh-proxy.com';
      if (/gh-proxy\.org$/i.test(h)) return 'gh-proxy.org';
      if (/jsdelivr/i.test(h)) return 'jsdelivr.net';
      if (/github/i.test(h)) return 'github.com';
      return h;
    } catch (e) { return '镜像线路'; }
  }
  function updateDlSheetHTML(info) {
    var total = fmtSize(info.size);
    return '<div class="jx-sheet jx-dl-sheet" role="dialog" aria-modal="true" aria-label="正在下载更新">' +
      '<div class="jx-sheet-handle"></div>' +
      '<div class="jx-dl-head"><div><div class="jx-dl-title">正在下载更新</div><div class="jx-dl-sub">戒学书院 v' + escHtml(info.version) + ' · 约 ' + escHtml(total) + '</div></div>' +
      '<button type="button" class="jx-sheet-close" data-update-dl-cancel aria-label="取消下载">' + JX.icon('close') + '</button></div>' +
      '<div class="jx-dl-stats"><div class="jx-dl-pct"><span id="jxDlPct">0</span><i>%</i></div><div class="jx-dl-size"><b id="jxDlBytes">0.0 MB</b> / <span id="jxDlTotal">' + escHtml(total) + '</span><div class="jx-dl-eta" id="jxDlEta">计算剩余时间…</div></div></div>' +
      '<div class="jx-dl-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="jxDlBarWrap"><i id="jxDlBar"></i></div>' +
      '<div class="jx-dl-line"><span class="dot"></span><span>当前线路：<b id="jxDlLine">连接中…</b></span></div>' +
      '<div class="jx-update-note jx-dl-note">应用内下载中，请保持软件在前台。下载完成后会校验大小与 SHA-256，再调起系统安装器。</div>' +
      '<button type="button" class="jx-btn jx-btn--ghost jx-dl-cancel" id="jxDlCancel" data-update-dl-cancel>取消下载</button>' +
    '</div>';
  }
  function showUpdateDownloadSheet(info) {
    JX._updateDownloadInfo = info;
    JX._updateFlowStart = Date.now();
    JX._updateFlowTotal = Number(info.size) || 0;
    showUpdateOverlay('jxUpdateSheetBackdrop', updateDlSheetHTML(info), true);
  }
  JX.closeUpdateSheet = function () {
    hideUpdateOverlay('jxUpdateSheetBackdrop');
    JX._updateDownloading = false;
  };
  JX.updateDownloadProgress = function (p) {
    p = p || {};
    var info = JX._updateDownloadInfo || {};
    var total = Number(p.total) || JX._updateFlowTotal || Number(info.size) || 0;
    var downloaded = Math.max(0, Number(p.downloaded) || 0);
    if (total > 0 && downloaded > total) downloaded = total;
    var pct = (typeof p.percent === 'number' && isFinite(p.percent)) ? p.percent : (total > 0 ? Math.round(downloaded * 100 / total) : 0);
    pct = Math.max(0, Math.min(100, Math.round(pct)));
    var pctEl = document.getElementById('jxDlPct');
    if (pctEl) pctEl.textContent = String(pct);
    var barEl = document.getElementById('jxDlBar');
    if (barEl) barEl.style.width = pct + '%';
    var barWrap = document.getElementById('jxDlBarWrap');
    if (barWrap) barWrap.setAttribute('aria-valuenow', String(pct));
    var bytesEl = document.getElementById('jxDlBytes');
    if (bytesEl) bytesEl.textContent = fmtSize(downloaded);
    var totalEl = document.getElementById('jxDlTotal');
    if (totalEl && total > 0) totalEl.textContent = fmtSize(total);
    var lineEl = document.getElementById('jxDlLine');
    if (lineEl && p.url) lineEl.textContent = lineLabel(p.url);
    var etaEl = document.getElementById('jxDlEta');
    if (etaEl) {
      var now = Date.now();
      var elapsed = Math.max(0.001, (now - (JX._updateFlowStart || now)) / 1000);
      if (total > 0 && downloaded >= total) {
        etaEl.textContent = '即将完成';
      } else if (downloaded > 0 && total > downloaded && elapsed >= 0.6) {
        var rate = downloaded / elapsed;
        var remain = Math.round((total - downloaded) / rate);
        if (remain > 3600) remain = 3600;
        etaEl.textContent = remain > 0 ? '剩余约 ' + remain + ' 秒' : '即将完成';
      } else {
        etaEl.textContent = '计算剩余时间…';
      }
    }
  };
  JX.startUpdateDownload = function (info) {
    info = info || JX._currentUpdate || JX._updateDownloadInfo;
    if (!info || JX._updateDownloading) return;
    var urls = [];
    ['primary', 'mirror', 'github'].forEach(function (k) {
      var u = info.links && info.links[k];
      if (u && urls.indexOf(u) < 0) urls.push(u);
    });
    if (!urls.length || !(info.size > 0) || !info.sha256) {
      JX.useBrowserDownload(info);
      return;
    }
    JX.closeUpdatePermission();
    JX.closeUpdateDialog(false);
    JX.closeUpdateSheet();
    JX._updateDownloading = true;
    var token = ++JX._updateToken;
    showUpdateDownloadSheet(info);
    JX.updateExec('download', {
      urls: urls,
      size: info.size,
      sha256: info.sha256,
      version: info.version
    }, function (res) {
      if (token !== JX._updateToken) return;
      if (res && res.phase === 'download') {
        JX.updateDownloadProgress(res);
        return;
      }
      JX._updateDownloading = false;
      if (res && res.path) {
        JX.showUpdateReady(info, res.path);
        return;
      }
      JX.showUpdateDownloadError(info, '下载完成但未返回安装包');
    }, function (err) {
      if (token !== JX._updateToken) return;
      JX._updateDownloading = false;
      var msg = String((err && err.message) || err || '');
      if (msg === 'cancelled' || msg === '已取消') {
        JX.closeUpdateSheet();
        return;
      }
      JX.showUpdateDownloadError(info, msg);
    });
  };
  JX.showUpdateDownloadError = function (info, err) {
    info = info || JX._updateDownloadInfo || JX._currentUpdate;
    if (!info) return;
    JX._updateDownloading = false;
    var msg = String(err || '请检查网络后重试，或改用浏览器下载');
    if (/downloading/i.test(msg)) msg = '已有下载任务在进行中，请稍候重试。';
    var bd = updateBackdropEl('jxUpdateSheetBackdrop', true);
    bd.innerHTML = '<div class="jx-sheet jx-dl-sheet" role="dialog" aria-modal="true" aria-label="下载失败">' +
      '<div class="jx-sheet-handle"></div>' +
      '<div class="jx-dl-head"><div><div class="jx-dl-title">下载失败</div><div class="jx-dl-sub">戒学书院 v' + escHtml(info.version) + ' · 约 ' + escHtml(fmtSize(info.size)) + '</div></div>' +
      '<button type="button" class="jx-sheet-close" data-update-dl-close aria-label="关闭">' + JX.icon('close') + '</button></div>' +
      '<div class="jx-dl-error">请检查网络后重试，或改用浏览器下载。</div>' +
      '<div class="jx-update-note jx-dl-note">' + escHtml(msg) + '</div>' +
      '<button type="button" class="jx-btn jx-btn--primary jx-update-go" id="jxDlRetry" data-update-dl-retry>' + JX.icon('update') + '重试下载</button>' +
      '<div class="jx-update-secondary jx-update-secondary--2">' +
        '<button type="button" class="jx-btn jx-btn--ghost" data-update-browser>改用浏览器下载</button>' +
        '<button type="button" class="jx-btn jx-btn--ghost" data-update-dl-close>取消</button>' +
      '</div>' +
    '</div>';
    bd.setAttribute('aria-hidden', 'false');
    bd.className = 'jx-sheet-backdrop jx-update-sheet-backdrop is-show';
    lockUpdateScroll();
  };
  JX.retryUpdateDownload = function () {
    var info = JX._updateDownloadInfo || JX._currentUpdate;
    JX.closeUpdateSheet();
    JX._updateDownloading = false;
    if (info) JX.startUpdateDownload(info);
  };
  JX.cancelUpdateDownload = function () {
    JX._updateToken++;
    JX._updateDownloading = false;
    JX.updateExec('cancelDownload', {}, function () {}, function () {});
    JX.closeUpdateSheet();
    JX.toast('已取消下载', { duration: 1800 });
  };
  JX.onUpdateSheetBackdrop = function () {
    if (JX._updateDownloading) return;
    JX.closeUpdateSheet();
  };
  function updateReadyHTML(info) {
    return '<div class="jx-sheet jx-dl-sheet jx-ready-sheet" role="dialog" aria-modal="true" aria-label="更新已下载">' +
      '<div class="jx-sheet-handle"></div>' +
      '<div class="jx-ready-icon">' + JX.icon('check') + '</div>' +
      '<div class="jx-ready-title">更新已下载并校验通过</div>' +
      '<div class="jx-ready-sub">戒学书院 v' + escHtml(info.version) + ' · 约 ' + escHtml(fmtSize(info.size)) + '</div>' +
      '<div class="jx-ready-pill">SHA-256 一致 · 安装包完整</div>' +
      '<div class="jx-update-note jx-ready-note">点击「打开安装器」后，在系统界面点「更新」即可完成安装；阅读记录、笔记与设置都会保留。如果系统没有弹出安装界面，可再次点击下方按钮。</div>' +
      '<button type="button" class="jx-btn jx-btn--primary jx-update-go" id="jxUpdateInstall">' + JX.icon('update') + '打开安装器</button>' +
      '<div class="jx-update-secondary jx-update-secondary--1"><button type="button" class="jx-btn jx-btn--ghost jx-ready-later" data-update-later>稍后安装</button></div>' +
    '</div>';
  }
  JX.showUpdateReady = function (info, path) {
    info = info || JX._updateDownloadInfo || JX._currentUpdate;
    if (!info) return;
    JX._updateDownloading = false;
    JX._updateReady = { info: info, path: path || '' };
    if (JX.closeUpdatePermission) JX.closeUpdatePermission();
    if (JX.closeUpdateDialog) JX.closeUpdateDialog(false);
    JX.closeUpdateSheet();
    showUpdateOverlay('jxUpdateSheetBackdrop', updateReadyHTML(info), true);
  };
  JX.openUpdateInstaller = function (info) {
    info = info || (JX._updateReady && JX._updateReady.info) || JX._currentUpdate;
    if (!info) return;
    var path = (JX._updateReady && JX._updateReady.path) || '';
    var btn = document.getElementById('jxUpdateInstall');
    if (btn) btn.disabled = true;
    function reset() {
      var b = document.getElementById('jxUpdateInstall');
      if (b) b.disabled = false;
    }
    JX.updateExec('install', { path: path }, function (res) {
      reset();
      if (res && res.needPermission) {
        JX.showUpdatePermission(info, 'install');
        return;
      }
      if (res && res.started) {
        JX.closeUpdateSheet();
        JX.toast('已打开系统安装器，请在系统界面点击「更新」', { duration: 3200 });
        return;
      }
      JX.toast('未能打开系统安装器，请重试或改用浏览器下载', { duration: 3000 });
    }, function (err) {
      reset();
      var msg = String((err && err.message) || err || '');
      if (/permission|权限/i.test(msg)) {
        JX.showUpdatePermission(info, 'install');
        return;
      }
      JX.toast('未能打开系统安装器：' + (msg || '请重试'), { duration: 3000 });
    });
  };
  JX.startInAppPermission = function (info) {
    info = info || JX._currentUpdate;
    if (!info) return;
    JX.updateExec('checkPermission', {}, function (res) {
      if (res && res.granted) {
        JX.startUpdateDownload(info);
        return;
      }
      JX.showUpdatePermission(info, 'download');
    }, function () {
      JX.useBrowserDownload(info);
    });
  };
  JX.startInAppUpdate = function (info) {
    info = info || JX._currentUpdate;
    if (!info || JX._updateFlowBusy) return;
    if (!info.sha256 || !(info.size > 0)) {
      JX.useBrowserDownload(info);
      return;
    }
    JX._updateFlowBusy = true;
    var btn = document.getElementById('jxUpdateGo');
    if (btn) btn.disabled = true;
    function reset() {
      JX._updateFlowBusy = false;
      var b = document.getElementById('jxUpdateGo');
      if (b) b.disabled = false;
    }
    JX.ensureUpdateBridge(function (ok) {
      if (!ok) {
        reset();
        JX.useBrowserDownload(info);
        return;
      }
      JX.updateExec('checkCached', { sha256: info.sha256, size: info.size }, function (res) {
        reset();
        if (res && res.ok && res.path) {
          JX.showUpdateReady(info, res.path);
          return;
        }
        JX.startInAppPermission(info);
      }, function () {
        reset();
        JX.startInAppPermission(info);
      });
    });
  };
  JX.handleUpdateEscape = function () {
    var sheet = document.getElementById('jxUpdateSheetBackdrop');
    if (sheet && sheet.className.indexOf('is-show') >= 0) {
      if (!JX._updateDownloading) JX.closeUpdateSheet();
      return true;
    }
    var perm = document.getElementById('jxUpdatePermBackdrop');
    if (perm && perm.className.indexOf('is-show') >= 0) {
      JX.dismissUpdatePermission();
      return true;
    }
    var upd = document.getElementById('jxUpdateBackdrop');
    if (upd && upd.className.indexOf('is-show') >= 0) {
      JX.closeUpdateDialog(true);
      return true;
    }
    return false;
  };

  JX.checkForUpdate = function (opts) {
    opts = opts || {};
    var manual = !!opts.manual;
    if (JX._updateBusy) return;
    JX._updateBusy = true;
    var pre = updateState();
    pre.lastCheck = Date.now();
    saveUpdateState(pre);
    if (manual) {
      setUpdateBusy(true, '检查中…');
      setUpdateStatus('正在检查更新…', false);
    }
    JX.fetchUpdateFeed(function (feed) {
      JX._updateBusy = false;
      if (manual) setUpdateBusy(false);
      if (!feed) {
        if (manual) {
          setUpdateStatus('检查失败，请检查网络后重试', true);
          JX.toast('检查更新失败，请检查网络后重试', { duration: 2600 });
        }
        return;
      }
      var st = updateState();
      st.feed = feed;
      saveUpdateState(st);
      var info = updInfo(feed);
      if (!info) {
        if (manual) {
          setUpdateStatus('检查失败，请检查网络后重试', true);
          JX.toast('检查更新失败，请检查网络后重试', { duration: 2600 });
        }
        return;
      }
      if (JX.compareVersions(info.version, JX.APP_VERSION) > 0) {
        if (!manual) {
          if (sessionGet(JX.UPDATE_SNOOZE_KEY) === info.version) {
            setUpdateStatus('本次使用期间不再自动提醒，下次打开软件会再次检查更新。', false);
            return;
          }
          if (updateState().dismissed === info.version) {
            setUpdateStatus('已忽略此版本 v' + info.version + '；更新版本发布后会再提醒。', false);
            return;
          }
        }
        setUpdateStatus('发现新版本 v' + info.version, false);
        if (manual) JX.toast('发现新版本 v' + info.version, { duration: 2200 });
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
    if (JX.updateSessionChecked()) return;
    sessionSet(JX.UPDATE_LAUNCH_KEY, '1');
    var cached = updateState().feed;
    if (cached && validFeed(cached) && JX.compareVersions(cached.version, JX.APP_VERSION) > 0) {
      var cachedInfo = updInfo(cached);
      if (cachedInfo && !JX.isUpdateSuppressed(cachedInfo.version)) {
        setUpdateStatus('发现新版本 v' + cachedInfo.version, false);
        JX.showUpdateDialog(cachedInfo);
      }
    }
    setTimeout(function () { JX.checkForUpdate({ manual: false }); }, 380);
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
      if (closest(t, '#jxUpdateGo')) { e.preventDefault(); JX.startInAppUpdate(); return; }
      if (closest(t, '[data-update-browser]')) { e.preventDefault(); JX.useBrowserDownload(); return; }
      if (closest(t, '#jxUpdatePermGo')) { e.preventDefault(); JX.openUpdateInstallSettings(); return; }
      if (closest(t, '[data-update-perm-close]')) { e.preventDefault(); JX.dismissUpdatePermission(); return; }
      if (closest(t, '[data-update-dl-cancel]')) { e.preventDefault(); JX.cancelUpdateDownload(); return; }
      if (closest(t, '[data-update-dl-retry]')) { e.preventDefault(); JX.retryUpdateDownload(); return; }
      if (closest(t, '[data-update-dl-close]')) { e.preventDefault(); JX.closeUpdateSheet(); return; }
      if (closest(t, '#jxUpdateInstall')) { e.preventDefault(); JX.openUpdateInstaller(); return; }
      if (closest(t, '[data-update-later]')) { e.preventDefault(); JX.closeUpdateSheet(); return; }
      if (closest(t, '[data-update-ignore]')) { e.preventDefault(); JX.ignoreUpdate(); return; }
      if (closest(t, '[data-update-close]')) { e.preventDefault(); JX.closeUpdateDialog(true); return; }
      var ubd = closest(t, '#jxUpdateBackdrop');
      if (ubd && ubd === t) { JX.closeUpdateDialog(true); return; }
      var pbd = closest(t, '#jxUpdatePermBackdrop');
      if (pbd && pbd === t) { JX.dismissUpdatePermission(); return; }
      var sbd = closest(t, '#jxUpdateSheetBackdrop');
      if (sbd && sbd === t) { JX.onUpdateSheetBackdrop(); return; }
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
        if (JX.handleUpdateEscape()) return;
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
    JX.initUpdateEvents();
    JX.maybeAutoCheckUpdate();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', JX.init, false);
  else JX.init();

})(window, document);

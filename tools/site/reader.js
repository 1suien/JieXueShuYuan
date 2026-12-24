/* 戒学书院 · 文章阅读器 (html/NNN/NNN.html)
   Adds: font/theme settings, reading progress, resume, bookmarks, notes,
   search-term highlight, prev/next navigation. ES5 syntax on purpose. */
(function () {
  'use strict';

  var $ = JX.qs;
  var bodyEl = document.getElementById('articleBody');
  if (!bodyEl) return;

  function hasClass(el, name) { return el && (' ' + el.className + ' ').indexOf(' ' + name + ' ') > -1; }
  function toggleClass(el, name, on) {
    if (!el) return;
    if (on) { if (!hasClass(el, name)) el.className = (el.className ? el.className + ' ' : '') + name; }
    else if (hasClass(el, name)) el.className = (' ' + el.className + ' ').replace(' ' + name + ' ', ' ').replace(/^\s+|\s+$/g, '');
  }
  function reEscape(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }
  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
  function scrollY() { return window.pageYOffset || document.documentElement.scrollTop || 0; }

  /* ---------------- identity ---------------- */
  var u = document.body && document.body.getAttribute('data-u');
  if (!u) {
    var m = window.location.pathname.match(/(\d{3})\/(\d{3})\.html/);
    u = m ? m[1] + '/' + m[2] + '.html' : '';
  }
  var item = u ? JX.article(u) : null;
  var book = item ? item.book : null;
  var title = item ? item.title : (document.title || '').replace(/\s*·\s*戒学书院\s*$/, '');
  var bookCode = book ? book.code : (u ? u.slice(0, 3) : '001');
  var bookHref = '../../index.html#Gallery' + bookCode;

  /* ---------------- top bar / meta ---------------- */
  var topTitle = document.getElementById('topTitle');
  if (topTitle) topTitle.textContent = title;

  var ps = bodyEl.querySelectorAll('p');
  var firstP = null;
  for (var i = 0; i < ps.length; i++) {
    if ((ps[i].textContent || '').replace(/\s+/g, '') !== '') { firstP = ps[i]; break; }
  }
  if (firstP && !hasClass(firstP, 'jx-article-title')) firstP.className = (firstP.className ? firstP.className + ' ' : '') + 'jx-article-title';

  var meta = document.getElementById('readMeta');
  var chars = (bodyEl.textContent || '').replace(/\s+/g, '').length;
  if (meta) {
    meta.innerHTML = '<a href="' + bookHref + '">' + JX.esc(book ? book.name : '戒学书院') + '</a>' +
      '<span class="dot">·</span><span>约 ' + JX.estimateMinutes(chars) + ' 分钟</span>' +
      '<span class="dot">·</span><span>' + fmtNum(chars) + ' 字</span>' +
      '<span class="dot">·</span><span id="readState">未读</span>';
  }
  var readStateEl = document.getElementById('readState');

  /* ---------------- prev / next / toc / back ---------------- */
  var nb = item ? JX.neighbors(item) : { prev: null, next: null };
  function relHref(target) {
    var h = (target.slice(0, 3) === u.slice(0, 3) ? '' : '../') + target;
    var p = JX.getProgress(target);
    if (p && Number(p.p) > 0.005 && !JX.isRead(target)) h += '?resume=1';
    return h;
  }
  var btnPrev = document.getElementById('btnPrev');
  var btnNext = document.getElementById('btnNext');
  if (btnPrev) {
    if (nb.prev) btnPrev.setAttribute('href', relHref(nb.prev.u));
    else { btnPrev.setAttribute('href', '#'); btnPrev.className += ' is-disabled'; btnPrev.setAttribute('aria-disabled', 'true'); }
  }
  if (btnNext) {
    if (nb.next) btnNext.setAttribute('href', relHref(nb.next.u));
    else { btnNext.setAttribute('href', '#'); btnNext.className += ' is-disabled'; btnNext.setAttribute('aria-disabled', 'true'); }
  }
  var btnToc = document.getElementById('btnToc');
  if (btnToc) btnToc.setAttribute('href', bookHref);
  var endHome = document.getElementById('endHome');
  if (endHome) endHome.setAttribute('href', bookHref);

  JX.on(document.getElementById('btnBack'), 'click', function (e) {
    e.preventDefault();
    if (window.history.length > 1) window.history.back();
    else window.location.href = bookHref;
  });

  /* ---------------- bookmarks ---------------- */
  var topBm = document.getElementById('btnBm');
  var endBm = document.getElementById('endBmBtn');
  function syncBm() {
    var on = JX.isBookmarked(u);
    if (topBm) {
      toggleClass(topBm, 'is-on', on);
      topBm.setAttribute('aria-pressed', on ? 'true' : 'false');
      topBm.setAttribute('aria-label', on ? '取消书签' : '加入书签');
    }
    if (endBm) {
      toggleClass(endBm, 'is-on', on);
      endBm.innerHTML = JX.icon('bookmark') + '<span>' + (on ? '已收藏' : '收藏本文') + '</span>';
    }
  }
  function onBmClick(e) {
    if (e) e.preventDefault();
    var on = JX.toggleBookmark(u, title);
    syncBm();
    if (on) {
      JX.toast('已加入书签', { action: '查看书签', duration: 2800, onAction: function () { window.location.href = '../bookmarks.html'; } });
    } else {
      JX.toast('已取消书签');
    }
  }
  JX.on(topBm, 'click', onBmClick);
  JX.on(endBm, 'click', onBmClick);
  syncBm();

  /* ---------------- progress + scroll memory ---------------- */
  var lastSave = 0;
  var saveTimer = null;
  var bootP = 0;
  var hasScrolled = false;
  function maxScroll() { return Math.max(0, document.documentElement.scrollHeight - window.innerHeight); }
  function calcP() {
    var m = maxScroll();
    if (m <= 0) return 1;
    return Math.min(1, Math.max(0, scrollY() / m));
  }
  function updateUI(p) {
    if (p == null) p = calcP();
    var bar = document.getElementById('progressBar');
    if (bar) bar.style.width = (p * 100).toFixed(1) + '%';
    if (readStateEl) {
      var shown = hasScrolled ? p : Math.max(p, bootP);
      var done = JX.isRead(u) || p >= JX.DONE_P;
      if (done) readStateEl.textContent = '已读完';
      else if (shown > 0.005) readStateEl.textContent = '已读 ' + Math.round(shown * 100) + '%';
      else readStateEl.textContent = '未读';
    }
    toggleClass(document.getElementById('btnTop'), 'is-show', scrollY() > 600);
  }
  function saveNow(p) {
    if (p == null) p = calcP();
    var y = scrollY();
    JX.setProgress(u, { p: p, y: y });
    JX.setScroll(u, y);
    lastSave = Date.now();
  }
  function flush() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    saveNow();
  }

  var ticking = false;
  function onScroll() {
    hasScrolled = true;
    if (ticking) return;
    ticking = true;
    var raf = window.requestAnimationFrame || function (cb) { return setTimeout(cb, 50); };
    raf(function () {
      ticking = false;
      var p = calcP();
      updateUI(p);
      if (Date.now() - lastSave > 600) saveNow(p);
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = setTimeout(function () { saveTimer = null; saveNow(); }, 900);
    });
  }

  JX.on(window, 'scroll', onScroll);
  JX.on(window, 'resize', function () { updateUI(calcP()); });
  JX.on(window, 'pagehide', flush);
  JX.on(window, 'beforeunload', flush);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'hidden') flush();
  }, false);
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) { hasScrolled = true; updateUI(calcP()); saveNow(); }
  }, false);

  JX.on(document.getElementById('btnTop'), 'click', function (e) {
    e.preventDefault();
    try {
      if ('scrollBehavior' in document.documentElement.style) window.scrollTo({ top: 0, behavior: 'smooth' });
      else window.scrollTo(0, 0);
    } catch (err) { window.scrollTo(0, 0); }
  });

  /* ---------------- search highlight / position helpers ---------------- */
  function highlight(q) {
    var terms = q.split(/\s+/).filter(function (t) { return t; });
    var seen = {};
    terms = terms.filter(function (t) {
      var k = t.toLowerCase();
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    });
    terms.sort(function (a, b) { return b.length - a.length; });
    if (!terms.length) return null;

    var re = new RegExp(terms.map(reEscape).join('|'), 'gi');
    var walker = document.createTreeWalker(bodyEl, NodeFilter.SHOW_TEXT, null, false);
    var nodes = [], n;
    while ((n = walker.nextNode())) {
      if (n.nodeValue && n.nodeValue.replace(/\s+/g, '') !== '') nodes.push(n);
    }
    var count = 0, firstMark = null, MAX = 300;
    for (var i = 0; i < nodes.length && count < MAX; i++) {
      var node = nodes[i];
      var text = node.nodeValue;
      re.lastIndex = 0;
      var mm = re.exec(text);
      if (!mm) continue;
      var frag = document.createDocumentFragment();
      var pos = 0;
      while (mm && count < MAX) {
        if (mm.index > pos) frag.appendChild(document.createTextNode(text.slice(pos, mm.index)));
        var mark = document.createElement('mark');
        mark.className = 'jx-mark' + (firstMark ? '' : ' jx-mark--first');
        if (!firstMark) firstMark = mark;
        mark.appendChild(document.createTextNode(mm[0]));
        frag.appendChild(mark);
        pos = mm.index + mm[0].length;
        count++;
        if (mm[0].length === 0) re.lastIndex++;
        mm = re.exec(text);
      }
      if (pos < text.length) frag.appendChild(document.createTextNode(text.slice(pos)));
      node.parentNode.replaceChild(frag, node);
    }
    return firstMark;
  }

  function scrollToY(target) {
    var m = maxScroll();
    hasScrolled = true;
    window.scrollTo(0, Math.max(0, Math.min(Number(target) || 0, m)));
    updateUI(calcP());
    saveNow(calcP());
  }

  function scrollToMark(mark) {
    if (!mark) return;
    var top = mark.getBoundingClientRect().top + scrollY() - 92;
    scrollToY(top);
  }

  function restoreScroll() {
    var m = maxScroll();
    if (m <= 0) return;
    var prog = JX.getProgress(u);
    var saved = JX.getScroll(u);
    var target = 0;
    if (prog && prog.p > 0.005) target = prog.p * m;
    else if (saved && saved.y) target = saved.y;
    else if (prog && prog.y) target = prog.y;
    if (target > 0) window.scrollTo(0, Math.max(0, Math.min(target, m)));
  }

  /* ---------------- notes ---------------- */
  var notesOpen = false;
  var editingId = null;
  var noteAnchor = { p: 0, y: 0 };
  var notesBox = null;
  var deleteArmed = null;
  var deleteTimer = null;

  function notePosText(p) {
    p = Number(p) || 0;
    if (p <= 0.005) return '文章开头';
    if (p >= 0.985) return '文章末尾';
    return '已读 ' + Math.round(p * 100) + '%';
  }

  var NOTES_HTML = '<div class="jx-sheet-backdrop" id="notesBackdrop" aria-hidden="true">' +
    '<div class="jx-sheet jx-notes-sheet" role="dialog" aria-modal="true" aria-labelledby="notesTitle">' +
      '<div class="jx-sheet-handle"></div>' +
      '<div class="jx-sheet-head">' +
        '<div class="jx-sheet-title" id="notesTitle">笔记</div>' +
        '<button type="button" class="jx-sheet-close" id="notesClose" aria-label="关闭笔记">' + JX.icon('close') + '</button>' +
      '</div>' +
      '<div class="jx-note-anchor" id="noteAnchor"></div>' +
      '<div class="jx-note-editor">' +
        '<textarea id="noteText" class="jx-note-input" rows="3" maxlength="' + JX.NOTE_MAX + '" placeholder="记下此刻的想法、要点或提醒…" aria-label="笔记内容"></textarea>' +
        '<div class="jx-note-editor-foot">' +
          '<span class="jx-note-counter" id="noteCounter">0 / ' + JX.NOTE_MAX + '</span>' +
          '<span class="jx-note-editing" id="noteEditing" hidden>正在编辑</span>' +
          '<button type="button" class="jx-btn jx-btn--ghost jx-btn--sm" id="noteCancel" hidden>取消</button>' +
          '<button type="button" class="jx-btn jx-btn--sm" id="noteSave">保存笔记</button>' +
        '</div>' +
      '</div>' +
      '<div class="jx-note-list" id="noteList"></div>' +
      '<div class="jx-note-empty" id="noteEmpty" hidden>还没有笔记。读到这里时记下想法，之后可在「书签 · 记录 · 笔记」里回看。</div>' +
    '</div>' +
  '</div>';

  function updateNoteBadge() {
    var badge = document.getElementById('noteBadge');
    var btn = document.getElementById('btnNotes');
    var n = JX.noteCount(u);
    if (badge) {
      if (n > 0) { badge.textContent = n > 99 ? '99+' : String(n); badge.hidden = false; }
      else { badge.hidden = true; }
    }
    if (btn) btn.setAttribute('aria-label', n ? '笔记（' + n + ' 条）' : '笔记');
  }

  function updateNoteCounter() {
    if (!notesBox || !notesBox.text) return;
    notesBox.counter.textContent = notesBox.text.value.length + ' / ' + JX.NOTE_MAX;
  }

  function renderNoteAnchor() {
    if (!notesBox) return;
    if (editingId) {
      var n = JX.noteById(editingId);
      notesBox.anchor.innerHTML = '正在编辑笔记' + (n ? ' · 记录位置：' + JX.esc(notePosText(n.p)) : '');
    } else {
      notesBox.anchor.innerHTML = '添加笔记 · 记录位置：' + JX.esc(notePosText(noteAnchor.p));
    }
  }

  function setNoteEditingUI() {
    if (!notesBox) return;
    var editing = !!editingId;
    notesBox.cancel.hidden = !editing;
    notesBox.editing.hidden = !editing;
    notesBox.save.textContent = editing ? '更新笔记' : '保存笔记';
  }

  function renderNotes() {
    if (!notesBox) return;
    var list = JX.notesFor(u);
    var html = '';
    list.forEach(function (n) {
      html += '<div class="jx-note-item" data-note-id="' + JX.esc(n.id) + '">' +
        '<button type="button" class="jx-note-main" data-note-jump="' + JX.esc(n.id) + '">' +
          '<span class="jx-note-text">' + JX.esc(n.text) + '</span>' +
          '<span class="jx-note-meta">记录位置：' + JX.esc(notePosText(n.p)) + ' · ' + JX.esc(JX.timeAgo(n.ts)) + '</span>' +
        '</button>' +
        '<span class="jx-note-actions">' +
          '<button type="button" class="jx-note-act" data-note-edit="' + JX.esc(n.id) + '" aria-label="编辑笔记">' + JX.icon('edit') + '</button>' +
          '<button type="button" class="jx-note-act' + (deleteArmed === n.id ? ' is-armed' : '') + '" data-note-del="' + JX.esc(n.id) + '" aria-label="删除笔记">' + JX.icon('trash') + '</button>' +
        '</span>' +
      '</div>';
    });
    notesBox.list.innerHTML = html;
    notesBox.empty.hidden = list.length > 0;
    updateNoteBadge();
  }

  function resetDelete() {
    deleteArmed = null;
    if (deleteTimer) { clearTimeout(deleteTimer); deleteTimer = null; }
  }

  function armDelete(id) {
    resetDelete();
    deleteArmed = id;
    deleteTimer = setTimeout(function () {
      deleteArmed = null;
      deleteTimer = null;
      renderNotes();
    }, 3000);
    renderNotes();
    JX.toast('再点一次删除这条笔记', { duration: 1800 });
  }

  function doDeleteNote(id) {
    resetDelete();
    if (editingId === id) {
      editingId = null;
      notesBox.text.value = '';
      updateNoteCounter();
      setNoteEditingUI();
      renderNoteAnchor();
    }
    JX.removeNote(id);
    renderNotes();
    JX.toast('已删除笔记');
  }

  function startEditNote(id) {
    var n = JX.noteById(id);
    if (!n) return;
    resetDelete();
    editingId = id;
    notesBox.text.value = n.text;
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderNotes();
    try { notesBox.text.focus(); } catch (err) {}
  }

  function cancelNoteEdit() {
    editingId = null;
    notesBox.text.value = '';
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderNotes();
  }

  function onNoteSave(e) {
    if (e) e.preventDefault();
    if (!notesBox) return;
    var text = notesBox.text.value.replace(/\r\n?/g, '\n').replace(/^\s+|\s+$/g, '');
    if (!text) { JX.toast('请先写下笔记内容'); try { notesBox.text.focus(); } catch (err) {} return; }
    if (text.length > JX.NOTE_MAX) text = text.slice(0, JX.NOTE_MAX);
    if (editingId) {
      JX.updateNote(editingId, text);
      editingId = null;
      JX.toast('笔记已更新');
    } else {
      JX.addNote(u, text, noteAnchor);
      JX.toast('笔记已保存');
    }
    notesBox.text.value = '';
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderNotes();
  }

  function scrollToNote(note) {
    if (!note) return;
    var target = 0;
    if (Number(note.y) > 0) target = Number(note.y);
    else if (Number(note.p) > 0.005) target = Number(note.p) * maxScroll();
    scrollToY(target);
    JX.toast('已定位到笔记位置', { duration: 1600 });
  }

  function onNoteListClick(e) {
    var jump = JX.closest(e.target, '[data-note-jump]');
    if (jump) {
      e.preventDefault();
      var jn = JX.noteById(jump.getAttribute('data-note-jump'));
      if (jn) { closeNotes(); scrollToNote(jn); }
      return;
    }
    var edit = JX.closest(e.target, '[data-note-edit]');
    if (edit) { e.preventDefault(); startEditNote(edit.getAttribute('data-note-edit')); return; }
    var del = JX.closest(e.target, '[data-note-del]');
    if (del) {
      e.preventDefault();
      var id = del.getAttribute('data-note-del');
      if (deleteArmed === id) doDeleteNote(id);
      else armDelete(id);
    }
  }

  function openNotes(e) {
    if (e) e.preventDefault();
    initNotesUI();
    if (!notesBox) return;
    JX.closeSheet();
    resetDelete();
    editingId = null;
    noteAnchor = { p: calcP(), y: scrollY() };
    notesBox.text.value = '';
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderNotes();
    notesOpen = true;
    notesBox.backdrop.className = 'jx-sheet-backdrop is-show';
    notesBox.backdrop.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    notesBox.list.scrollTop = 0;
  }

  function closeNotes() {
    if (!notesBox) return;
    notesOpen = false;
    notesBox.backdrop.className = 'jx-sheet-backdrop';
    notesBox.backdrop.setAttribute('aria-hidden', 'true');
    document.documentElement.style.overflow = '';
    resetDelete();
    editingId = null;
  }

  function initNotesUI() {
    if (document.getElementById('notesBackdrop')) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = NOTES_HTML;
    if (wrap.firstChild) document.body.appendChild(wrap.firstChild);
    notesBox = {
      backdrop: document.getElementById('notesBackdrop'),
      list: document.getElementById('noteList'),
      empty: document.getElementById('noteEmpty'),
      text: document.getElementById('noteText'),
      counter: document.getElementById('noteCounter'),
      editing: document.getElementById('noteEditing'),
      cancel: document.getElementById('noteCancel'),
      save: document.getElementById('noteSave'),
      anchor: document.getElementById('noteAnchor')
    };
    JX.on(notesBox.backdrop, 'click', function (e) { if (e.target === notesBox.backdrop) closeNotes(); });
    JX.on(document.getElementById('notesClose'), 'click', function (e) { e.preventDefault(); closeNotes(); });
    JX.on(notesBox.text, 'input', updateNoteCounter);
    JX.on(notesBox.save, 'click', onNoteSave);
    JX.on(notesBox.cancel, 'click', function (e) { e.preventDefault(); cancelNoteEdit(); });
    JX.on(notesBox.list, 'click', onNoteListClick);
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.keyCode === 27) && notesOpen) closeNotes();
    }, false);
    JX.on(document.getElementById('btnNotes'), 'click', openNotes);
    JX.on(document.getElementById('endNoteBtn'), 'click', openNotes);
    updateNoteBadge();
  }

  /* ---------------- boot ---------------- */
  JX.ready(function () {
    initNotesUI();
    JX.setLast(u);
    var params = JX.parseQuery();
    var q = (params.q || '').replace(/^\s+|\s+$/g, '');
    var resume = params.resume === '1';
    var fromStart = params.from === 'start';
    var noteId = params.note || '';
    var existing = JX.getProgress(u);
    bootP = (existing && !fromStart) ? (Number(existing.p) || 0) : 0;

    if ('scrollRestoration' in window.history) { try { window.history.scrollRestoration = 'manual'; } catch (e) {} }

    if (q) {
      var firstMark = highlight(q);
      window.scrollTo(0, 0);
      updateUI(0);
      if (!existing) saveNow(0);
      setTimeout(function () {
        if (firstMark) scrollToMark(firstMark);
        else if (resume) { restoreScroll(); updateUI(calcP()); saveNow(calcP()); }
        else if (!existing) saveNow(calcP());
        updateUI(calcP());
      }, 140);
      if (!firstMark) {
        JX.toast('正文中未找到「' + q + '」，已显示文章开头', { duration: 2600 });
      }
    } else if (noteId) {
      window.scrollTo(0, 0);
      updateUI(0);
      setTimeout(function () {
        var note = JX.noteById(noteId);
        if (note && note.u === u) {
          scrollToNote(note);
        } else {
          if (resume) restoreScroll();
          updateUI(calcP());
          if (!existing) saveNow(calcP());
        }
      }, 80);
    } else {
      window.scrollTo(0, 0);
      if (resume && !fromStart) {
        setTimeout(function () {
          restoreScroll();
          updateUI(calcP());
          saveNow(calcP());
        }, 80);
      } else {
        updateUI(0);
        if (!existing) saveNow(0);
      }
    }
  });
})();

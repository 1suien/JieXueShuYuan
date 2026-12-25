/* 戒学书院 · 文章阅读器 (html/NNN/NNN.html)
   Adds: font/theme settings, reading progress, resume, text highlights,
   position notes, selected-text notes, search-term highlight, prev/next navigation. ES5 on purpose. */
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
    /* 当前页在 html/NNN/，目标形如 NNN/NNN.html：一律先回上级再进入目标书籍目录 */
    var h = '../' + target;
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

  /* ---------------- notes & highlights ---------------- */
  var notesOpen = false;
  var editingId = null;
  var noteAnchor = { p: 0, y: 0 };
  var pendingQuote = null;
  var notesBox = null;
  var deleteArmed = null;
  var deleteTimer = null;
  var selBar = null;
  var hideTimer = null;
  var pendingSel = null;

  function notePosText(p) {
    p = Number(p) || 0;
    if (p <= 0.005) return '文章开头';
    if (p >= 0.995) return '文章末尾';
    return '已读 ' + JX.pct(p);
  }

  var NOTES_HTML =
    '<div class="jx-sheet-backdrop" id="notesBackdrop" aria-hidden="true">' +
      '<div class="jx-sheet jx-notes-sheet" role="dialog" aria-modal="true" aria-labelledby="notesTitle">' +
        '<div class="jx-sheet-handle"></div>' +
        '<div class="jx-sheet-head">' +
          '<div class="jx-sheet-title" id="notesTitle">笔记</div>' +
          '<button type="button" class="jx-sheet-close" id="notesClose" aria-label="关闭笔记">' + JX.icon('close') + '</button>' +
        '</div>' +
        '<div class="jx-note-anchor" id="noteAnchor"></div>' +
        '<div class="jx-note-editor">' +
          '<div class="jx-note-quote" id="noteQuoteBox" hidden>' +
            '<div class="jx-note-quote-label">划线原文</div>' +
            '<div class="jx-note-quote-text" id="noteQuoteText"></div>' +
          '</div>' +
          '<textarea id="noteText" class="jx-note-input" rows="3" maxlength="2000" placeholder="记下此刻的想法、要点或提醒（也可长按正文选中文字，再划线或记笔记）…"></textarea>' +
          '<div class="jx-note-editor-foot">' +
            '<span class="jx-note-counter" id="noteCounter">0 / 2000</span>' +
            '<span class="jx-note-editing" id="noteEditing" hidden>正在编辑</span>' +
            '<button type="button" class="jx-btn jx-btn--sm jx-btn--ghost" id="noteCancel" hidden>取消</button>' +
            '<button type="button" class="jx-btn jx-btn--sm" id="noteSave">保存笔记</button>' +
          '</div>' +
        '</div>' +
        '<div class="jx-note-list" id="noteList"></div>' +
        '<div class="jx-note-empty" id="noteEmpty" hidden>' +
          '<div class="jx-note-empty-title">还没有笔记</div>' +
          '<div class="jx-note-empty-sub">写一条，或长按正文选中文字，给文章划线、记笔记。</div>' +
        '</div>' +
      '</div>' +
    '</div>';

  var SELBAR_HTML =
    '<div class="jx-selbar" id="selBar" role="toolbar" aria-label="选中文字操作" hidden>' +
      '<span class="jx-selbar-tip">已选 <b id="selLen">0</b> 字</span>' +
      '<button type="button" class="jx-selbar-btn" data-sel-action="highlight">划线</button>' +
      '<button type="button" class="jx-selbar-btn jx-selbar-btn--note" data-sel-action="note">记笔记</button>' +
      '<button type="button" class="jx-selbar-close" id="selClose" aria-label="取消选择">' + JX.icon('close') + '</button>' +
    '</div>';

  function updateNoteBadge() {
    var b = document.getElementById('noteBadge');
    if (!b) return;
    var n = JX.noteCount(u);
    b.textContent = n > 99 ? '99+' : String(n);
    b.hidden = !n;
  }

  function updateNoteCounter() {
    if (!notesBox) return;
    notesBox.counter.textContent = notesBox.text.value.length + ' / ' + JX.NOTE_MAX;
  }

  function editingNote() {
    return editingId ? JX.noteById(editingId) : null;
  }

  function renderNoteAnchor() {
    if (!notesBox) return;
    var n = editingId ? JX.noteById(editingId) : null;
    if (editingId) {
      if (!n) { notesBox.anchor.textContent = ''; return; }
      notesBox.anchor.textContent = (n.quote ? '正在编辑划线笔记' : '正在编辑笔记') + ' · 位置：' + notePosText(n.p);
    } else if (pendingQuote) {
      notesBox.anchor.textContent = '为选中的文字记笔记 · 位置：' + notePosText(pendingQuote.p);
    } else {
      notesBox.anchor.textContent = '添加笔记 · 记录位置：' + notePosText(noteAnchor.p);
    }
  }

  function currentQuote() {
    if (pendingQuote) return pendingQuote.quote;
    var n = editingNote();
    return n && n.quote ? n.quote : '';
  }

  function renderQuoteBox() {
    if (!notesBox) return;
    var q = currentQuote();
    notesBox.quoteBox.hidden = !q;
    notesBox.quoteText.textContent = q;
  }

  function setNoteEditingUI() {
    if (!notesBox) return;
    notesBox.editing.hidden = !editingId;
    notesBox.cancel.hidden = !editingId;
    notesBox.save.textContent = editingId ? '更新笔记' : '保存笔记';
  }

  function resetDelete() {
    deleteArmed = null;
    if (deleteTimer) { clearTimeout(deleteTimer); deleteTimer = null; }
  }

  function clearSelection() {
    try { var sel = window.getSelection ? window.getSelection() : null; if (sel) sel.removeAllRanges(); } catch (err) {}
  }

  function renderNotes() {
    if (!notesBox) return;
    var list = JX.notesFor(u);
    var html = '';
    list.forEach(function (n) {
      var quoteHtml = n.quote ? '<span class="jx-note-quote-text">“' + JX.esc(n.quote) + '”</span>' : '';
      var bodyHtml;
      if (n.text) bodyHtml = '<span class="jx-note-text">' + JX.esc(n.text) + '</span>';
      else if (n.quote) bodyHtml = '<span class="jx-note-tag">仅划线</span>';
      else bodyHtml = '';
      var posLabel = n.quote ? '划线位置：' : '记录位置：';
      var armed = deleteArmed === n.id;
      html += '<div class="jx-note-item" data-note-id="' + JX.esc(n.id) + '">' +
        '<button type="button" class="jx-note-main" data-note-jump="' + JX.esc(n.id) + '">' +
          quoteHtml + bodyHtml +
          '<span class="jx-note-meta">' + posLabel + JX.esc(notePosText(n.p)) + ' · ' + JX.esc(JX.timeAgo(n.ts)) + '</span>' +
        '</button>' +
        '<div class="jx-note-actions">' +
          '<button type="button" class="jx-note-act" data-note-edit="' + JX.esc(n.id) + '" aria-label="编辑笔记" title="编辑">' + JX.icon('edit') + '</button>' +
          '<button type="button" class="jx-note-act' + (armed ? ' is-armed' : '') + '" data-note-del="' + JX.esc(n.id) + '" aria-label="' + (armed ? '再点一次删除' : '删除') + '" title="' + (armed ? '再点一次删除' : '删除') + '">' + JX.icon('trash') + '</button>' +
        '</div>' +
      '</div>';
    });
    notesBox.list.innerHTML = html;
    notesBox.empty.hidden = list.length > 0;
    notesBox.list.style.display = list.length > 0 ? '' : 'none';
    updateNoteBadge();
  }

  function armDelete(id) {
    if (deleteArmed === id) {
      doDeleteNote(id);
      return;
    }
    deleteArmed = id;
    if (deleteTimer) clearTimeout(deleteTimer);
    deleteTimer = setTimeout(function () {
      deleteTimer = null;
      deleteArmed = null;
      if (notesBox) renderNotes();
    }, 3000);
    renderNotes();
    JX.toast('再点一次删除这条标注');
  }

  function doDeleteNote(id) {
    resetDelete();
    JX.removeNote(id);
    if (editingId === id) {
      editingId = null;
      pendingQuote = null;
      if (notesBox) notesBox.text.value = '';
      setNoteEditingUI();
      updateNoteCounter();
    }
    renderNoteAnchor();
    renderQuoteBox();
    renderNotes();
    renderAnnotations();
    JX.toast('已删除标注');
  }

  function startEditNote(id) {
    var n = JX.noteById(id);
    if (!n || n.u !== u || !notesBox) return;
    editingId = id;
    pendingQuote = null;
    noteAnchor = { p: calcP(), y: scrollY() };
    notesBox.text.value = n.text || '';
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderQuoteBox();
    renderNotes();
    try { notesBox.text.focus({ preventScroll: true }); } catch (err) { try { notesBox.text.focus(); } catch (e2) {} }
  }

  function cancelNoteEdit() {
    editingId = null;
    pendingQuote = null;
    noteAnchor = { p: calcP(), y: scrollY() };
    if (notesBox) notesBox.text.value = '';
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderQuoteBox();
    renderNotes();
  }

  function onNoteSave() {
    if (!notesBox) return;
    var text = notesBox.text.value.trim();
    var editing = editingId ? JX.noteById(editingId) : null;
    if (editingId) {
      if (!editing) { editingId = null; setNoteEditingUI(); renderNotes(); return; }
      if (!text && !editing.quote) {
        JX.toast('请先写下笔记内容');
        return;
      }
      JX.updateNote(editingId, text);
      editingId = null;
      JX.toast('笔记已更新');
    } else {
      var extra = null;
      if (pendingQuote) extra = { quote: pendingQuote.quote, start: pendingQuote.start, end: pendingQuote.end };
      if (!text && !extra) {
        JX.toast('请写下笔记，或先选中正文文字使用划线');
        return;
      }
      var pos = extra ? { p: pendingQuote.p, y: pendingQuote.y } : noteAnchor;
      var added = JX.addNote(u, text, pos, extra);
      if (!added) { JX.toast('保存失败，请重试'); return; }
      pendingQuote = null;
      JX.toast(extra && !text ? '已划线' : '笔记已保存');
    }
    notesBox.text.value = '';
    noteAnchor = { p: calcP(), y: scrollY() };
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderQuoteBox();
    renderNotes();
    renderAnnotations();
  }

  function scrollToNote(note) {
    if (!note) return;
    var mark = null;
    if (note.id) {
      var marks = bodyEl.querySelectorAll('mark.jx-hl');
      for (var i = 0; i < marks.length; i++) {
        if (marks[i].getAttribute('data-note-id') === note.id) { mark = marks[i]; break; }
      }
    }
    if (mark) { scrollToMark(mark); JX.toast('已定位到笔记位置'); return; }
    var m = maxScroll();
    var target = 0;
    if (note.y) target = note.y;
    else if (note.p > 0.005) target = note.p * m;
    scrollToY(target);
    JX.toast('已定位到笔记位置');
  }

  function onNoteListClick(e) {
    var jump = JX.closest(e.target, '[data-note-jump]');
    if (jump) {
      e.preventDefault();
      var n1 = JX.noteById(jump.getAttribute('data-note-jump'));
      if (!n1) return;
      closeNotes();
      scrollToNote(n1);
      return;
    }
    var del = JX.closest(e.target, '[data-note-del]');
    if (del) {
      e.preventDefault();
      var id = del.getAttribute('data-note-del');
      if (deleteArmed === id) doDeleteNote(id);
      else armDelete(id);
      return;
    }
    var edit = JX.closest(e.target, '[data-note-edit]');
    if (edit) {
      e.preventDefault();
      startEditNote(edit.getAttribute('data-note-edit'));
    }
  }

  function initNotesUI() {
    if (notesBox) return;
    if (!document.getElementById('notesBackdrop')) {
      var wrap = document.createElement('div');
      wrap.innerHTML = NOTES_HTML;
      document.body.appendChild(wrap.firstChild);
    }
    notesBox = {
      backdrop: document.getElementById('notesBackdrop'),
      anchor: document.getElementById('noteAnchor'),
      text: document.getElementById('noteText'),
      counter: document.getElementById('noteCounter'),
      editing: document.getElementById('noteEditing'),
      cancel: document.getElementById('noteCancel'),
      save: document.getElementById('noteSave'),
      list: document.getElementById('noteList'),
      empty: document.getElementById('noteEmpty'),
      close: document.getElementById('notesClose'),
      quoteBox: document.getElementById('noteQuoteBox'),
      quoteText: document.getElementById('noteQuoteText')
    };
    notesBox.text.setAttribute('maxlength', String(JX.NOTE_MAX));
    notesBox.backdrop.addEventListener('click', function (e) { if (e.target === notesBox.backdrop) closeNotes(); });
    notesBox.close.addEventListener('click', function (e) { e.preventDefault(); closeNotes(); });
    notesBox.list.addEventListener('click', onNoteListClick);
    notesBox.save.addEventListener('click', function (e) { e.preventDefault(); onNoteSave(); });
    notesBox.cancel.addEventListener('click', function (e) { e.preventDefault(); cancelNoteEdit(); });
    notesBox.text.addEventListener('input', updateNoteCounter);
    document.addEventListener('keydown', function (e) {
      if ((e.key === 'Escape' || e.keyCode === 27) && notesOpen) { e.preventDefault(); closeNotes(); }
    }, false);
    JX.on(document.getElementById('btnNotes'), 'click', function (e) { e.preventDefault(); openNotes(); });
    JX.on(document.getElementById('endNoteBtn'), 'click', function (e) { e.preventDefault(); openNotes(); });
    updateNoteCounter();
    setNoteEditingUI();
  }

  function openNotesForSelection(info) {
    initNotesUI();
    if (!notesBox) return;
    JX.closeSheet();
    hideSelBar();
    clearSelection();
    resetDelete();
    editingId = null;
    noteAnchor = { p: info.p, y: info.y };
    pendingQuote = { quote: info.quote, start: info.start, end: info.end, p: info.p, y: info.y };
    notesBox.text.value = '';
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderQuoteBox();
    renderNotes();
    notesOpen = true;
    notesBox.backdrop.className = 'jx-sheet-backdrop is-show';
    notesBox.backdrop.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    notesBox.list.scrollTop = 0;
  }

  function openNotes(e) {
    if (e) e.preventDefault();
    initNotesUI();
    if (!notesBox) return;
    JX.closeSheet();
    hideSelBar();
    clearSelection();
    resetDelete();
    editingId = null;
    pendingQuote = null;
    noteAnchor = { p: calcP(), y: scrollY() };
    notesBox.text.value = '';
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderQuoteBox();
    renderNotes();
    notesOpen = true;
    notesBox.backdrop.className = 'jx-sheet-backdrop is-show';
    notesBox.backdrop.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    notesBox.list.scrollTop = 0;
  }

  function closeNotes(e) {
    if (e && e.preventDefault) e.preventDefault();
    if (!notesBox) return;
    notesOpen = false;
    editingId = null;
    pendingQuote = null;
    resetDelete();
    notesBox.backdrop.className = 'jx-sheet-backdrop';
    notesBox.backdrop.setAttribute('aria-hidden', 'true');
    if (!document.querySelector('#jxSheetBackdrop.is-show')) document.documentElement.style.overflow = '';
    clearSelection();
  }

  /* ---------------- highlight annotations ---------------- */
  function unwrapAnnotations() {
    var marks = bodyEl.querySelectorAll('mark.jx-hl[data-note-id]');
    for (var i = 0; i < marks.length; i++) {
      var m = marks[i], parent = m.parentNode;
      while (m.firstChild) parent.insertBefore(m.firstChild, m);
      parent.removeChild(m);
    }
    try { bodyEl.normalize(); } catch (err) {}
  }

  function wrapOffsets(start, end, noteId) {
    if (!(end > start)) return;
    var walker = document.createTreeWalker(bodyEl, NodeFilter.SHOW_TEXT, null, false);
    var list = [], n, total = 0;
    while ((n = walker.nextNode())) {
      list.push({ node: n, s: total, e: total + n.nodeValue.length });
      total += n.nodeValue.length;
    }
    var parts = [];
    for (var i = 0; i < list.length; i++) {
      var x = list[i];
      if (x.e <= start || x.s >= end) continue;
      var a = Math.max(0, start - x.s);
      var b = Math.min(x.node.nodeValue.length, end - x.s);
      if (b > a) parts.push({ node: x.node, a: a, b: b });
    }
    for (var j = 0; j < parts.length; j++) {
      var r = parts[j], node = r.node, text = node.nodeValue;
      var mark = document.createElement('mark');
      mark.className = 'jx-hl';
      mark.setAttribute('data-note-id', noteId);
      mark.setAttribute('title', '查看或编辑笔记');
      mark.appendChild(document.createTextNode(text.slice(r.a, r.b)));
      var parent = node.parentNode;
      if (!parent) continue;
      if (r.a === 0 && r.b === text.length) {
        parent.replaceChild(mark, node);
      } else {
        var before = r.a > 0 ? document.createTextNode(text.slice(0, r.a)) : null;
        var after = r.b < text.length ? document.createTextNode(text.slice(r.b)) : null;
        if (before) parent.insertBefore(before, node);
        parent.insertBefore(mark, node);
        if (after) parent.insertBefore(after, node);
        parent.removeChild(node);
      }
    }
  }

  function renderAnnotations() {
    unwrapAnnotations();
    var list = JX.notesFor(u).filter(function (n) { return n.quote && n.end > n.start; });
    list.sort(function (a, b) { return a.start - b.start; });
    for (var i = 0; i < list.length; i++) wrapOffsets(list[i].start, list[i].end, list[i].id);
  }

  JX.on(bodyEl, 'click', function (e) {
    var mark = JX.closest(e.target, 'mark.jx-hl');
    if (!mark || !mark.getAttribute('data-note-id')) return;
    var sel = window.getSelection ? window.getSelection() : null;
    if (sel && sel.rangeCount && !sel.isCollapsed) return;
    e.preventDefault();
    openNoteForEdit(mark.getAttribute('data-note-id'));
  });

  /* ---------------- selection toolbar ---------------- */
  function overlapsAnnotation(start, end) {
    var list = JX.notesFor(u);
    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (n.quote && n.end > start && n.start < end) return n;
    }
    return null;
  }

  function selectionInfo() {
    var sel = window.getSelection ? window.getSelection() : null;
    if (!sel || !sel.rangeCount) return null;
    var range = sel.getRangeAt(0);
    if (!range || range.collapsed) return null;
    if (!bodyEl.contains(range.commonAncestorContainer)) return null;
    var raw = range.toString();
    if (!raw || !raw.replace(/\s+/g, '')) return null;
    var lead = raw.length - raw.replace(/^\s+/, '').length;
    var trail = raw.length - raw.replace(/\s+$/, '').length;
    var startRel = lead, endRel = raw.length - trail;
    if (endRel <= startRel) return null;
    var rawSelected = raw.slice(startRel, endRel);
    var quote = rawSelected.replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    if (!quote) return null;
    var pre = document.createRange();
    pre.selectNodeContents(bodyEl);
    try { pre.setEnd(range.startContainer, range.startOffset); } catch (err) { return null; }
    var start = pre.toString().length + startRel;
    var end = start + (endRel - startRel);
    var rect = null;
    try { var rects = range.getClientRects(); rect = rects.length ? rects[0] : range.getBoundingClientRect(); } catch (e2) {}
    var m = maxScroll();
    var y = scrollY();
    if (rect) y = Math.max(0, Math.min(m, rect.top + scrollY() - 92));
    return { quote: quote, start: start, end: end, rawLen: rawSelected.length, p: m > 0 ? Math.min(1, Math.max(0, y / m)) : 1, y: y };
  }

  function hideSelBar() {
    pendingSel = null;
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    if (selBar) selBar.hidden = true;
  }

  function scheduleHideSelBar() {
    if (hideTimer) return;
    hideTimer = setTimeout(function () {
      hideTimer = null;
      if (notesOpen) return;
      var sel = window.getSelection ? window.getSelection() : null;
      if (sel && sel.rangeCount && !sel.isCollapsed && bodyEl.contains(sel.getRangeAt(0).commonAncestorContainer)) return;
      hideSelBar();
    }, 400);
  }

  function onSelectionChange() {
    if (notesOpen) { hideSelBar(); return; }
    var sel = window.getSelection ? window.getSelection() : null;
    if (!sel || !sel.rangeCount || sel.isCollapsed || !bodyEl.contains(sel.getRangeAt(0).commonAncestorContainer)) {
      if (pendingSel) scheduleHideSelBar();
      return;
    }
    var info = selectionInfo();
    if (!info) { if (pendingSel) scheduleHideSelBar(); return; }
    if (hideTimer) { clearTimeout(hideTimer); hideTimer = null; }
    pendingSel = info;
    if (!selBar) return;
    selBar.hidden = false;
    var lenEl = document.getElementById('selLen');
    if (lenEl) lenEl.textContent = String(info.rawLen);
  }

  function onSelBarClick(e) {
    var closeBtn = JX.closest(e.target, '#selClose');
    if (closeBtn) { e.preventDefault(); clearSelection(); hideSelBar(); return; }
    var btn = JX.closest(e.target, '[data-sel-action]');
    if (!btn) return;
    e.preventDefault();
    var info = pendingSel;
    if (!info) { hideSelBar(); return; }
    if (info.rawLen > JX.QUOTE_MAX) {
      JX.toast('选区太长，请只选择需要划线的部分（最多 ' + JX.QUOTE_MAX + ' 字）', { duration: 2600 });
      return;
    }
    var overlap = overlapsAnnotation(info.start, info.end);
    hideSelBar();
    clearSelection();
    if (overlap) {
      openNoteForEdit(overlap.id);
      return;
    }
    if (btn.getAttribute('data-sel-action') === 'note') {
      openNotesForSelection(info);
      return;
    }
    var added = JX.addNote(u, '', { p: info.p, y: info.y }, { quote: info.quote, start: info.start, end: info.end });
    if (!added) { JX.toast('划线失败，请重试'); return; }
    renderAnnotations();
    updateNoteBadge();
    JX.toast('已划线', {
      action: '记笔记',
      duration: 3600,
      onAction: function () { openNoteForEdit(added.id); }
    });
  }

  function initSelectionUI() {
    if (document.getElementById('selBar')) return;
    var wrap = document.createElement('div');
    wrap.innerHTML = SELBAR_HTML;
    document.body.appendChild(wrap.firstChild);
    selBar = document.getElementById('selBar');
    selBar.addEventListener('click', onSelBarClick);
    selBar.addEventListener('mousedown', function (e) { e.preventDefault(); });
    document.addEventListener('selectionchange', onSelectionChange, false);
    JX.on(document, 'mouseup', function () { setTimeout(onSelectionChange, 30); });
    JX.on(document, 'touchend', function () { setTimeout(onSelectionChange, 80); });
  }

  function openNoteForEdit(id) {
    var n = JX.noteById(id);
    if (!n || n.u !== u) return;
    initNotesUI();
    if (!notesBox) return;
    JX.closeSheet();
    hideSelBar();
    clearSelection();
    resetDelete();
    editingId = id;
    pendingQuote = null;
    noteAnchor = { p: calcP(), y: scrollY() };
    notesBox.text.value = n.text || '';
    updateNoteCounter();
    setNoteEditingUI();
    renderNoteAnchor();
    renderQuoteBox();
    renderNotes();
    notesOpen = true;
    notesBox.backdrop.className = 'jx-sheet-backdrop is-show';
    notesBox.backdrop.setAttribute('aria-hidden', 'false');
    document.documentElement.style.overflow = 'hidden';
    notesBox.list.scrollTop = 0;
    try { notesBox.text.focus({ preventScroll: true }); } catch (err) { try { notesBox.text.focus(); } catch (e2) {} }
  }

  /* ---------------- boot ---------------- */
  JX.ready(function () {
    JX.setLast(u);
    initNotesUI();
    initSelectionUI();
    renderAnnotations();
    updateNoteBadge();

    var params = JX.parseQuery();
    var q = params.q ? params.q.trim() : '';
    var wantResume = params.resume === '1';
    var fromStart = params.from === 'start';
    var noteId = params.note || '';
    var existing = JX.getProgress(u);
    bootP = (existing && wantResume) ? (Number(existing.p) || 0) : 0;

    try { if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; } catch (err) {}

    if (q) {
      updateUI(0);
      if (!existing) saveNow(0);
      highlight(q);
      var firstMark = bodyEl.querySelector('.jx-mark--first');
      if (firstMark) {
        setTimeout(function () { scrollToMark(firstMark); }, 160);
      } else {
        JX.toast('正文里没有找到“' + q + '”，可以回到搜索页试试别的关键词', { duration: 2800 });
      }
      return;
    }

    if (noteId) {
      var targetNote = JX.noteById(noteId);
      if (targetNote && targetNote.u === u) {
        window.scrollTo(0, 0);
        updateUI(0);
        setTimeout(function () { scrollToNote(targetNote); }, 160);
        return;
      }
    }

    if (wantResume && !fromStart) {
      setTimeout(function () {
        restoreScroll();
        updateUI(calcP());
        hasScrolled = true;
        saveNow(calcP());
      }, 80);
    } else {
      window.scrollTo(0, 0);
      updateUI(0);
      if (!existing) saveNow(0);
    }
  });
})();

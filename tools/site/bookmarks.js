/* 戒学书院 · 书签、阅读记录与笔记 (html/bookmarks.html) */
(function () {
  'use strict';

  var $ = JX.qs;
  var state = { tab: 'bookmarks' };
  var clearArmed = false;
  var clearTimer = null;
  var deleteArmed = null;
  var deleteTimer = null;
  var CHECK = '<svg class="jx-ico-12" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check" xlink:href="#i-check"></use></svg>';

  function toggleClass(el, name, on) {
    if (!el) return;
    if (on) {
      if ((' ' + el.className + ' ').indexOf(' ' + name + ' ') < 0) el.className = (el.className ? el.className + ' ' : '') + name;
    } else {
      el.className = (' ' + el.className + ' ').replace(' ' + name + ' ', ' ').replace(/^\s+|\s+$/g, '');
    }
  }

  function notePosText(p) {
    p = Number(p) || 0;
    if (p <= 0.005) return '文章开头';
    if (p >= 0.985) return '文章末尾';
    return '已读 ' + Math.round(p * 100) + '%';
  }

  function resetClear() {
    clearArmed = false;
    if (clearTimer) { clearTimeout(clearTimer); clearTimer = null; }
    var btn = $('#clearHistory');
    if (btn) {
      btn.textContent = '清空阅读记录';
      btn.className = 'jx-btn jx-btn--ghost jx-btn--sm jx-history-clear';
    }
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
      renderAll();
    }, 3000);
    renderAll();
    JX.toast('再点一次删除这条笔记', { duration: 1800 });
  }

  function renderBookmarks() {
    var list = JX.bookmarkList();
    var html = '';
    list.forEach(function (b) {
      var item = b.item;
      var p = JX.getProgress(item.u);
      var pct = p ? (Number(p.p) || 0) : 0;
      var href = item.u + (pct > 0.02 ? '?resume=1' : '');
      html += '<div class="jx-bm">' +
        '<a class="jx-bm-main" href="' + JX.esc(href) + '">' +
          '<div class="jx-bm-title">' + JX.esc(item.title) + '</div>' +
          '<div class="jx-bm-meta"><span class="book">' + JX.esc(item.book.name) + '</span><span>·</span><span>' + JX.timeAgo(b.ts) + '</span>' +
            (pct > 0.02 ? '<span>·</span><span>' + (JX.isRead(item.u) ? '已读完' : '已读 ' + JX.pct(pct)) + '</span>' : '') +
          '</div>' +
          (pct > 0.02 ? '<div class="jx-bm-progress"><i style="--p:' + Math.round(pct * 100) + '%"></i></div>' : '') +
        '</a>' +
        '<button type="button" class="jx-bm-del" data-del="' + JX.esc(item.u) + '" aria-label="移除书签">' + JX.icon('trash') + '</button>' +
      '</div>';
    });
    $('#bmList').innerHTML = html;
    $('#bmEmpty').hidden = list.length > 0;
  }

  function renderHistory() {
    var list = JX.progressList();
    var html = '';
    list.forEach(function (r) {
      var item = r.item;
      var pct = Number(r.p) || 0;
      var status;
      if (r.done || JX.isRead(item.u)) {
        status = '<span class="jx-art-badge jx-art-badge--done">' + CHECK + '已读完</span>';
      } else if (pct > 0.02) {
        status = '<span>已读 ' + JX.pct(pct) + '</span>';
      } else {
        status = '<span>刚开始</span>';
      }
      html += '<div class="jx-bm">' +
        '<a class="jx-bm-main" href="' + JX.esc(item.u) + '?resume=1">' +
          '<div class="jx-bm-title">' + JX.esc(item.title) + '</div>' +
          '<div class="jx-bm-meta"><span class="book">' + JX.esc(item.book.name) + '</span><span>·</span><span>' + JX.timeAgo(r.ts) + '</span><span>·</span>' + status + '</div>' +
          (pct > 0.02 ? '<div class="jx-bm-progress"><i style="--p:' + Math.round(pct * 100) + '%"></i></div>' : '') +
        '</a>' +
        '<button type="button" class="jx-bm-del" data-hist-del="' + JX.esc(item.u) + '" aria-label="删除这条记录">' + JX.icon('close') + '</button>' +
      '</div>';
    });
    $('#histList').innerHTML = html;
    $('#histEmpty').hidden = list.length > 0;
    $('#clearHistory').hidden = list.length === 0;
    if (!list.length) resetClear();
  }

  function renderNotes() {
    var list = JX.noteList();
    var html = '';
    list.forEach(function (n) {
      var href = n.u + '?note=' + encodeURIComponent(n.id);
      html += '<div class="jx-bm jx-note-row">' +
        '<a class="jx-bm-main" href="' + JX.esc(href) + '">' +
          '<div class="jx-note-row-text">' + JX.esc(n.text) + '</div>' +
          '<div class="jx-bm-meta"><span class="book">' + JX.esc(n.item.book.name) + '</span><span>·</span><span>' + JX.esc(n.item.title) + '</span><span>·</span><span>' + JX.timeAgo(n.ts) + '</span><span>·</span><span>' + JX.esc(notePosText(n.p)) + '</span></div>' +
        '</a>' +
        '<button type="button" class="jx-bm-del' + (deleteArmed === n.id ? ' is-armed' : '') + '" data-note-del="' + JX.esc(n.id) + '" aria-label="删除这条笔记">' + JX.icon('trash') + '</button>' +
      '</div>';
    });
    $('#noteListPage').innerHTML = html;
    $('#noteEmptyPage').hidden = list.length > 0;
  }

  function renderCounts() {
    $('#bmCount').textContent = JX.bookmarkList().length;
    $('#histCount').textContent = JX.progressList().length;
    $('#noteCount').textContent = JX.noteList().length;
  }

  function renderAll() {
    renderCounts();
    if (state.tab === 'history') renderHistory();
    else if (state.tab === 'notes') renderNotes();
    else renderBookmarks();
  }

  function setTab(tab, skipHash) {
    state.tab = (tab === 'history' || tab === 'notes') ? tab : 'bookmarks';
    JX.qsa('[data-bm-tab]').forEach(function (el) {
      var on = el.getAttribute('data-bm-tab') === state.tab;
      toggleClass(el, 'is-on', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#bmPanel').hidden = state.tab !== 'bookmarks';
    $('#histPanel').hidden = state.tab !== 'history';
    $('#notePanel').hidden = state.tab !== 'notes';
    if (!skipHash) {
      try {
        var keep = state.tab === 'bookmarks' ? window.location.pathname + window.location.search : '#' + state.tab;
        window.history.replaceState(null, '', keep);
      } catch (e) {}
    }
    resetDelete();
    renderAll();
  }

  JX.qsa('[data-bm-tab]').forEach(function (el) {
    JX.on(el, 'click', function (e) {
      e.preventDefault();
      setTab(el.getAttribute('data-bm-tab'), false);
    });
  });

  JX.on($('#bmList'), 'click', function (e) {
    var btn = JX.closest(e.target, '[data-del]');
    if (!btn) return;
    e.preventDefault();
    JX.removeBookmark(btn.getAttribute('data-del'));
    renderAll();
    JX.toast('已移除书签');
  });

  JX.on($('#histList'), 'click', function (e) {
    var btn = JX.closest(e.target, '[data-hist-del]');
    if (!btn) return;
    e.preventDefault();
    JX.removeHistory(btn.getAttribute('data-hist-del'));
    renderAll();
    JX.toast('已删除这条记录');
  });

  JX.on($('#noteListPage'), 'click', function (e) {
    var btn = JX.closest(e.target, '[data-note-del]');
    if (!btn) return;
    e.preventDefault();
    var id = btn.getAttribute('data-note-del');
    if (deleteArmed === id) {
      resetDelete();
      JX.removeNote(id);
      renderAll();
      JX.toast('已删除笔记');
    } else {
      armDelete(id);
    }
  });

  JX.on($('#clearHistory'), 'click', function (e) {
    e.preventDefault();
    var btn = $('#clearHistory');
    if (!clearArmed) {
      clearArmed = true;
      btn.textContent = '再点一次确认清空';
      btn.className = 'jx-btn jx-btn--sm jx-history-clear';
      clearTimer = setTimeout(function () {
        resetClear();
      }, 3200);
      return;
    }
    resetClear();
    JX.clearHistory();
    renderAll();
    JX.toast('阅读记录已清空');
  });

  function tabFromHash() {
    if (window.location.hash === '#history') return 'history';
    if (window.location.hash === '#notes') return 'notes';
    return 'bookmarks';
  }

  window.addEventListener('hashchange', function () {
    var tab = tabFromHash();
    if (tab !== state.tab) setTab(tab, true);
  }, false);
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) renderAll();
  }, false);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') renderAll();
  }, false);

  setTab(tabFromHash(), true);
})();

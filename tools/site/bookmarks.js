/* 戒学书院 · 阅读记录与笔记（划线/笔记）(html/bookmarks.html) */
(function () {
  'use strict';

  var $ = JX.qs;
  var state = { tab: 'history' };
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
    JX.toast('再点一次删除这条标注', { duration: 1800 });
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
      var quoteHtml = n.quote ? '<div class="jx-note-row-quote">“' + JX.esc(n.quote) + '”</div>' : '';
      var textHtml = n.text ? '<div class="jx-note-row-text">' + JX.esc(n.text) + '</div>' : (n.quote ? '<div class="jx-note-row-tag">仅划线 · 点开可补写笔记</div>' : '');
      html += '<div class="jx-bm jx-note-row">' +
        '<a class="jx-bm-main" href="' + JX.esc(href) + '">' +
          quoteHtml + textHtml +
          '<div class="jx-bm-meta"><span class="book">' + JX.esc(n.item.book.name) + '</span><span>·</span><span>' + JX.esc(n.item.title) + '</span><span>·</span><span>' + JX.timeAgo(n.ts) + '</span><span>·</span><span>' + JX.esc(notePosText(n.p)) + '</span></div>' +
        '</a>' +
        '<button type="button" class="jx-bm-del' + (deleteArmed === n.id ? ' is-armed' : '') + '" data-note-del="' + JX.esc(n.id) + '" aria-label="删除这条笔记">' + JX.icon('trash') + '</button>' +
      '</div>';
    });
    $('#noteListPage').innerHTML = html;
    $('#noteEmptyPage').hidden = list.length > 0;
  }

  function renderCounts() {
    $('#histCount').textContent = JX.progressList().length;
    $('#noteCount').textContent = JX.noteList().length;
  }

  function renderAll() {
    renderCounts();
    if (state.tab === 'notes') renderNotes();
    else renderHistory();
  }

  function setTab(tab, skipHash) {
    state.tab = tab === 'notes' ? 'notes' : 'history';
    JX.qsa('[data-bm-tab]').forEach(function (el) {
      var on = el.getAttribute('data-bm-tab') === state.tab;
      toggleClass(el, 'is-on', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#histPanel').hidden = state.tab !== 'history';
    $('#notePanel').hidden = state.tab !== 'notes';
    if (!skipHash) {
      try {
        var keep = state.tab === 'history' ? window.location.pathname + window.location.search : '#notes';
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
      JX.toast('已删除标注');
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
    return window.location.hash === '#notes' ? 'notes' : 'history';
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

/* 戒学书院 · 书签与阅读记录 (html/bookmarks.html) */
(function () {
  'use strict';

  var $ = JX.qs;
  var state = { tab: 'bookmarks' };
  var clearArmed = false;
  var clearTimer = null;

  function toggleClass(el, name, on) {
    if (!el) return;
    if (on) {
      if ((' ' + el.className + ' ').indexOf(' ' + name + ' ') < 0) el.className = (el.className ? el.className + ' ' : '') + name;
    } else {
      el.className = (' ' + el.className + ' ').replace(' ' + name + ' ', ' ').replace(/^\s+|\s+$/g, '');
    }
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

  function renderBookmarks() {
    var list = JX.bookmarkList();
    var html = '';
    list.forEach(function (b) {
      var item = b.item;
      var p = JX.getProgress(item.u);
      var pct = p ? (Number(p.p) || 0) : 0;
      html += '<div class="jx-bm">' +
        '<a class="jx-bm-main" href="' + JX.esc(item.u) + '">' +
          '<div class="jx-bm-title">' + JX.esc(item.title) + '</div>' +
          '<div class="jx-bm-meta"><span class="book">' + JX.esc(item.book.name) + '</span><span>·</span><span>' + JX.timeAgo(b.ts) + '</span>' +
            (pct > 0.02 ? '<span>·</span><span>已读 ' + JX.pct(pct) + '</span>' : '') +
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
      if (pct >= 0.85) status = '<span class="jx-art-badge jx-art-badge--done">已读</span>';
      else if (pct > 0.02) status = '<span>已读 ' + JX.pct(pct) + '</span>';
      else status = '<span>刚开始</span>';
      html += '<div class="jx-bm">' +
        '<a class="jx-bm-main" href="' + JX.esc(item.u) + '">' +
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

  function renderCounts() {
    $('#bmCount').textContent = JX.bookmarkList().length;
    $('#histCount').textContent = JX.progressList().length;
  }

  function renderAll() {
    renderCounts();
    if (state.tab === 'history') renderHistory();
    else renderBookmarks();
  }

  function setTab(tab, skipHash) {
    state.tab = tab === 'history' ? 'history' : 'bookmarks';
    JX.qsa('[data-bm-tab]').forEach(function (el) {
      var on = el.getAttribute('data-bm-tab') === state.tab;
      toggleClass(el, 'is-on', on);
      el.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    $('#bmPanel').hidden = state.tab !== 'bookmarks';
    $('#histPanel').hidden = state.tab !== 'history';
    if (!skipHash) {
      try {
        window.history.replaceState(null, '', state.tab === 'history' ? '#history' : window.location.pathname + window.location.search);
      } catch (e) {}
    }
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

  window.addEventListener('hashchange', function () {
    var tab = window.location.hash === '#history' ? 'history' : 'bookmarks';
    if (tab !== state.tab) setTab(tab, true);
  }, false);
  window.addEventListener('pageshow', function (e) {
    if (e.persisted) renderAll();
  }, false);

  setTab(window.location.hash === '#history' ? 'history' : 'bookmarks', true);
})();

/* 戒学书院 · 首页与书库列表 (index.html) */
(function () {
  'use strict';

  var $ = JX.qs;
  var state = { code: null, filter: '' };
  var filterTimer = null;

  function link(u) { return 'html/' + u; }
  function linkInProgress(u) {
    var p = JX.getProgress(u);
    return link(u) + (p && (Number(p.p) || 0) > 0.02 && !JX.isRead(u) ? '?resume=1' : '');
  }
  var CHECK = '<svg class="jx-ico-12" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-check" xlink:href="#i-check"></use></svg>';

  /* ---------------- home ---------------- */
  function renderHome() {
    var d = JX.data();
    $('#bookCount').textContent = d.books.length + ' 部 · ' + d.total + ' 篇';

    var html = '';
    d.books.forEach(function (book) {
      var st = JX.bookState(book);
      var label = '';
      if (st.finished) label = '<span class="jx-done-mark">' + CHECK + '已读完</span>';
      else if (st.done > 0) label = '<span class="jx-book-read">已读 ' + st.done + ' 篇</span>';
      else if (st.started > 0) label = '<span class="jx-book-read">在读</span>';
      var barPct = st.finished ? 100 : Math.min(100, Math.round(st.sum / Math.max(1, book.count) * 100));
      var bar = st.started > 0 ? '<div class="jx-book-bar' + (st.finished ? ' jx-book-bar--done' : '') + '"><i style="--p:' + barPct + '%"></i></div>' : '';

      html += '<a class="jx-book' + (st.finished ? ' is-done' : '') + '" href="#Gallery' + book.code + '">' +
        '<div class="jx-book-name">' + JX.esc(book.name) + '</div>' +
        '<div class="jx-book-meta"><span>' + book.count + ' 篇</span>' +
        label +
        '</div>' + bar + '</a>';
    });
    $('#bookGrid').innerHTML = html;
  }

  function renderHero() {
    var hero = $('#hero');
    var last = JX.getLast();
    var item = last ? JX.article(last.u) : null;
    var prog = item ? JX.getProgress(item.u) : null;
    var pct = prog ? (Number(prog.p) || 0) : 0;
    if (!item || pct < 0.02 || pct >= 0.98) {
      hero.hidden = true;
      return;
    }
    hero.hidden = false;
    $('#heroTitle').textContent = item.title;
    $('#heroBook').textContent = item.book.name;
    $('#heroPct').textContent = '已读 ' + JX.pct(pct);
    $('#heroBar').style.setProperty('--p', Math.round(pct * 100) + '%');
    $('#heroBtn').setAttribute('href', link(item.u) + '?resume=1');
    $('#heroRestart').setAttribute('href', link(item.u) + '?from=start');
  }

  function renderShortcuts() {
    var bm = JX.bookmarkList().length;
    var hist = JX.progressList().length;
    var notes = JX.noteList().length;
    $('#scBookmarkMeta').textContent = bm ? bm + ' 条书签' : '暂无书签';
    $('#scHistoryMeta').textContent = hist ? hist + ' 条记录' : '暂无记录';
    var nm = $('#scNoteMeta');
    if (nm) nm.textContent = notes ? notes + ' 条笔记' : '暂无笔记';
  }

  /* ---------------- gallery ---------------- */
  function setClearState() {
    var has = !!($('#galleryFilter').value || '');
    $('#galleryClear').className = 'jx-filter-clear' + (has ? ' is-show' : '');
  }

  function renderGalleryList() {
    var book = JX.book(state.code);
    if (!book) return;
    var q = (state.filter || '').replace(/^\s+|\s+$/g, '').toLowerCase();
    var terms = q ? q.split(/\s+/) : [];
    var list = book.articles.filter(function (a) {
      if (!terms.length) return true;
      var title = a.title.toLowerCase();
      for (var i = 0; i < terms.length; i++) if (title.indexOf(terms[i]) < 0) return false;
      return true;
    });
    var st = JX.bookState(book);
    var count = terms.length
      ? '找到 ' + list.length + ' 篇 / 共 ' + book.count + ' 篇'
      : '共 ' + book.count + ' 篇';
    if (!st.finished && st.done) count += ' · 已读 ' + st.done + ' 篇';
    $('#galleryCount').innerHTML = JX.esc(count) + (st.finished ? ' <span class="jx-done-mark">' + CHECK + '已读完</span>' : '');

    var html = '';
    list.forEach(function (a) {
      var p = JX.getProgress(a.u);
      var pct = p ? (Number(p.p) || 0) : 0;
      var read = JX.isRead(a.u);
      var badge = '';
      if (read) {
        badge = '<span class="jx-art-badge jx-art-badge--done">' + CHECK + '已读完</span>';
      } else if (pct > 0.02) {
        badge = '<span class="jx-art-badge">在读 ' + JX.pct(pct) + '</span>';
      }
      var n = a.idx - book.articles[0].idx + 1;
      html += '<a class="jx-art-row" href="' + linkInProgress(a.u) + '">' +
        '<div class="jx-art-main">' +
          '<div class="jx-art-title">' + JX.esc(a.title) + '</div>' +
          '<div class="jx-art-sub"><span>第 ' + n + ' 篇</span>' + badge + '</div>' +
        '</div>' +
        '<svg class="jx-art-chev" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-chevron" xlink:href="#i-chevron"></use></svg>' +
        '</a>';
    });
    $('#artList').innerHTML = html;
    $('#galleryEmpty').hidden = list.length > 0;
  }

  function parseHash() {
    var m = (window.location.hash || '').match(/^#Gallery(\d{3})$/i);
    if (m && JX.book(m[1])) return m[1];
    return null;
  }

  function showHome() {
    state.code = null;
    state.filter = '';
    $('#topbarHome').hidden = false;
    $('#topbarGallery').hidden = true;
    $('#homeView').hidden = false;
    $('#galleryView').hidden = true;
    document.title = '戒学书院';
    window.scrollTo(0, 0);
    renderHome();
    renderHero();
    renderShortcuts();
  }

  function showGallery(code) {
    var book = JX.book(code);
    if (!book) { state.code = null; showHome(); return; }
    state.code = code;
    state.filter = '';
    $('#topbarHome').hidden = true;
    $('#topbarGallery').hidden = false;
    $('#homeView').hidden = true;
    $('#galleryView').hidden = false;
    $('#galleryTopTitle').textContent = book.name;
    document.title = book.name + ' · 戒学书院';
    $('#galleryFilter').value = '';
    setClearState();
    renderGalleryList();
    window.scrollTo(0, 0);
  }

  function route() {
    var code = parseHash();
    if (code) showGallery(code);
    else showHome();
  }

  function refresh() {
    renderHome();
    renderHero();
    renderShortcuts();
    if (state.code) renderGalleryList();
  }

  /* ---------------- events ---------------- */
  function onFilter() {
    state.filter = $('#galleryFilter').value || '';
    setClearState();
    renderGalleryList();
  }
  function clearFilter(focus) {
    $('#galleryFilter').value = '';
    state.filter = '';
    setClearState();
    renderGalleryList();
    if (focus) $('#galleryFilter').focus();
  }

  JX.on($('#galleryFilter'), 'input', function () {
    if (filterTimer) clearTimeout(filterTimer);
    filterTimer = setTimeout(onFilter, 90);
  });
  JX.on($('#galleryFilter'), 'keydown', function (e) {
    if (e.key === 'Enter' || e.keyCode === 13) { $('#galleryFilter').blur(); }
  });
  JX.on($('#galleryClear'), 'click', function () { clearFilter(true); });
  JX.on($('#galleryEmptyClear'), 'click', function () { clearFilter(true); });
  JX.on($('#btnGalleryBack'), 'click', function () {
    if (window.history.length > 1) window.history.back();
    else if (window.location.hash && window.location.hash !== '#') window.location.hash = '';
    else showHome();
  });
  window.addEventListener('hashchange', route, false);
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    var code = parseHash();
    if (code !== state.code) route();
    else refresh();
  }, false);
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') refresh();
  }, false);

  route();
})();

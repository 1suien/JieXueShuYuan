/* 戒学书院 · 文章阅读器 (html/NNN/NNN.html)
   Adds: font/theme settings, reading progress, resume, bookmarks,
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
  function relHref(target) { return (target.slice(0, 3) === u.slice(0, 3) ? '' : '../') + target; }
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
      readStateEl.textContent = p >= 0.9 ? '已读完' : (p > 0.005 ? '已读 ' + Math.round(p * 100) + '%' : '未读');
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
    if (e.persisted) { updateUI(calcP()); saveNow(); }
  }, false);

  JX.on(document.getElementById('btnTop'), 'click', function (e) {
    e.preventDefault();
    try {
      if ('scrollBehavior' in document.documentElement.style) window.scrollTo({ top: 0, behavior: 'smooth' });
      else window.scrollTo(0, 0);
    } catch (err) { window.scrollTo(0, 0); }
  });

  /* ---------------- search highlight ---------------- */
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

  function scrollToMark(mark) {
    if (!mark) return;
    var top = mark.getBoundingClientRect().top + scrollY() - 92;
    window.scrollTo(0, Math.max(0, Math.min(top, maxScroll())));
    updateUI(calcP());
    saveNow(calcP());
  }

  /* ---------------- resume ---------------- */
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

  /* ---------------- boot ---------------- */
  JX.ready(function () {
    JX.setLast(u);
    var params = JX.parseQuery();
    var q = (params.q || '').replace(/^\s+|\s+$/g, '');
    var resume = params.resume === '1';

    if ('scrollRestoration' in window.history) { try { window.history.scrollRestoration = 'manual'; } catch (e) {} }

    if (q) {
      var firstMark = highlight(q);
      window.scrollTo(0, 0);
      updateUI(0);
      saveNow(0);
      setTimeout(function () {
        if (firstMark) scrollToMark(firstMark);
        else if (resume) restoreScroll();
        updateUI(calcP());
      }, 140);
      if (!firstMark) {
        JX.toast('正文中未找到「' + q + '」，已显示文章开头', { duration: 2600 });
      }
    } else {
      window.scrollTo(0, 0);
      if (resume) {
        setTimeout(function () {
          restoreScroll();
          updateUI(calcP());
          saveNow(calcP());
        }, 80);
      } else {
        updateUI(0);
        saveNow(0);
      }
    }
  });
})();

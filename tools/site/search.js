/* 戒学书院 · 搜索页 (html/search.html)
   Index: books-data.js (JX_BOOKS) + search-index.js (JX_SEARCH_INDEX)
   Search fields: article title, opening excerpt, repeated keywords, keyword context snippets. */
(function () {
  'use strict';

  var $ = JX.qs;
  var MAX_RESULTS = 80;
  var HOT = ['戒色', '断念', '心魔', '遗精', '戒为良药', '养生', '因果', '孝顺', '破戒', '戒断反应', '传统文化', '了凡四训', '邪淫', '意淫', '戒油子'];
  var currentQ = '';
  var entries = null;
  var indexMap = null;

  /* ---------------- index access ---------------- */
  function getIndex() {
    if (indexMap) return indexMap;
    indexMap = {};
    var raw = window.JX_SEARCH_INDEX || { items: [] };
    (raw.items || []).forEach(function (it) {
      indexMap[it[0]] = { excerpt: it[1] || '', tags: it[2] || [] };
    });
    return indexMap;
  }

  function getEntries() {
    if (entries) return entries;
    var idx = getIndex();
    entries = JX.data().flat.map(function (item) {
      var rec = idx[item.u] || { excerpt: '', tags: [] };
      var excerpt = rec.excerpt || '';
      var tags = (rec.tags || []).map(function (t) {
        return {
          kw: t[0] || '',
          kwLower: (t[0] || '').toLowerCase(),
          snip: t[1] || '',
          snipLower: (t[1] || '').toLowerCase()
        };
      });
      return {
        item: item,
        titleLower: item.title.toLowerCase(),
        excerpt: excerpt,
        excerptLower: excerpt.toLowerCase(),
        tags: tags
      };
    });
    return entries;
  }

  /* ---------------- highlight ---------------- */
  function highlight(text, terms) {
    text = String(text == null ? '' : text);
    if (!text || !terms || !terms.length) return JX.esc(text);
    var lower = text.toLowerCase();
    var ranges = [];
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i].toLowerCase();
      if (!t) continue;
      var at = 0;
      while (true) {
        var p = lower.indexOf(t, at);
        if (p < 0) break;
        ranges.push([p, p + t.length]);
        at = p + t.length;
      }
    }
    if (!ranges.length) return JX.esc(text);
    ranges.sort(function (a, b) { return a[0] - b[0] || b[1] - a[1]; });
    var merged = [];
    ranges.forEach(function (r) {
      var last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else merged.push([r[0], r[1]]);
    });
    var out = '', pos = 0;
    merged.forEach(function (r) {
      out += JX.esc(text.slice(pos, r[0])) + '<mark>' + JX.esc(text.slice(r[0], r[1])) + '</mark>';
      pos = r[1];
    });
    out += JX.esc(text.slice(pos));
    return out;
  }

  /* ---------------- search ---------------- */
  function matchArticle(e, terms) {
    var titleHits = 0, excerptHits = 0, tagHits = 0, snipHits = 0;
    for (var i = 0; i < terms.length; i++) {
      var t = terms[i];
      var th = e.titleLower.indexOf(t) >= 0;
      var eh = e.excerptLower.indexOf(t) >= 0;
      var tagHit = false, snipHit = false;
      for (var j = 0; j < e.tags.length; j++) {
        if (e.tags[j].kwLower.indexOf(t) >= 0) tagHit = true;
        if (e.tags[j].snipLower.indexOf(t) >= 0) snipHit = true;
      }
      if (!th && !eh && !tagHit && !snipHit) return null;
      if (th) titleHits++;
      if (eh) excerptHits++;
      if (tagHit) tagHits++;
      if (snipHit) snipHits++;
    }
    return {
      titleHits: titleHits,
      excerptHits: excerptHits,
      tagHits: tagHits,
      snipHits: snipHits
    };
  }

  function makeSnippet(e, terms) {
    var pos = -1, found = '';
    for (var i = 0; i < terms.length; i++) {
      var p = e.excerptLower.indexOf(terms[i]);
      if (p >= 0 && (pos < 0 || p < pos)) { pos = p; found = terms[i]; }
    }
    if (pos >= 0) {
      var start = Math.max(0, pos - 34);
      var end = Math.min(e.excerpt.length, pos + found.length + 86);
      return (start > 0 ? '…' : '') + e.excerpt.slice(start, end).replace(/\s+/g, ' ') + (end < e.excerpt.length ? '…' : '');
    }
    for (var j = 0; j < terms.length; j++) {
      for (var k = 0; k < e.tags.length; k++) {
        var tg = e.tags[k];
        if (tg.snip && (tg.kwLower.indexOf(terms[j]) >= 0 || tg.snipLower.indexOf(terms[j]) >= 0)) return '…' + tg.snip + '…';
      }
    }
    for (var m = 0; m < e.tags.length; m++) {
      if (e.tags[m].snip) return '…' + e.tags[m].snip + '…';
    }
    return e.excerpt.slice(0, 120) + (e.excerpt.length > 120 ? '…' : '');
  }

  function searchArticles(terms, qLower) {
    var list = [];
    getEntries().forEach(function (e) {
      var hits = matchArticle(e, terms);
      if (!hits) return;
      var score = hits.titleHits * 14 + hits.excerptHits * 6 + hits.tagHits * 3 + hits.snipHits * 2;
      if (qLower && terms.length > 1) {
        if (e.titleLower.indexOf(qLower) >= 0) score += 20;
        if (e.excerptLower.indexOf(qLower) >= 0) score += 8;
      }
      list.push({ e: e, score: score });
    });
    list.sort(function (a, b) { return (b.score - a.score) || (a.e.item.idx - b.e.item.idx); });
    return list;
  }

  function searchBooks(terms) {
    return JX.data().books.filter(function (b) {
      var n = b.name.toLowerCase();
      for (var i = 0; i < terms.length; i++) if (n.indexOf(terms[i]) < 0) return false;
      return true;
    });
  }

  function doSearch(q) {
    var qLower = q.toLowerCase();
    var raw = qLower.split(/\s+/);
    var seen = {}, terms = [];
    for (var i = 0; i < raw.length; i++) {
      if (raw[i] && !seen[raw[i]]) { seen[raw[i]] = 1; terms.push(raw[i]); }
    }
    var bookHits = searchBooks(terms);
    var scored = searchArticles(terms, qLower);
    var total = scored.length;
    var shown = scored.slice(0, MAX_RESULTS);

    /* summary */
    if (!bookHits.length && !total) {
      $('#searchSummary').innerHTML = '没有找到 <b>' + JX.esc(q) + '</b> 的相关内容。';
    } else {
      var parts = [];
      if (bookHits.length) parts.push('书库 ' + bookHits.length + ' 部');
      if (total) parts.push('文章 ' + total + ' 篇');
      $('#searchSummary').innerHTML = '搜索 <b>' + JX.esc(q) + '</b> · ' + parts.join(' · ');
    }

    /* book hits */
    $('#bookSection').hidden = bookHits.length === 0;
    if (bookHits.length) {
      var bh = '';
      bookHits.forEach(function (b) {
        bh += '<a class="jx-book-hit" href="../index.html#Gallery' + b.code + '">' +
          '<div class="jx-book-hit-icon">' + JX.icon('book') + '</div>' +
          '<div class="jx-book-hit-main">' +
            '<div class="jx-book-hit-name">' + highlight(b.name, terms) + '</div>' +
            '<div class="jx-book-hit-meta">' + b.count + ' 篇 · 进入书库</div>' +
          '</div>' +
          '<svg class="jx-art-chev" viewBox="0 0 24 24" aria-hidden="true"><use href="#i-chevron" xlink:href="#i-chevron"></use></svg>' +
          '</a>';
      });
      $('#bookHits').innerHTML = bh;
    }

    /* article hits */
    $('#articleSection').hidden = total === 0;
    if (total) {
      var html = '';
      shown.forEach(function (r) {
        var e = r.e, item = e.item, book = item.book;
        var n = item.idx - book.articles[0].idx + 1;
        html += '<a class="jx-result" href="' + JX.esc(JX.urlWithQuery(item.u, q)) + '">' +
          '<div class="jx-result-title">' + highlight(item.title, terms) + '</div>' +
          '<div class="jx-result-meta"><span class="book">' + JX.esc(book.name) + '</span><span>·</span><span>第 ' + n + ' 篇</span></div>' +
          '<div class="jx-result-snippet">' + highlight(makeSnippet(e, terms), terms) + '</div>' +
          '</a>';
      });
      $('#resultList').innerHTML = html;
      if (total > MAX_RESULTS) {
        $('#moreNote').hidden = false;
        $('#moreNote').textContent = '还有 ' + (total - MAX_RESULTS) + ' 篇文章未显示，可以再加一个关键词缩小范围。';
      } else {
        $('#moreNote').hidden = true;
      }
    } else {
      $('#resultList').innerHTML = '';
      $('#moreNote').hidden = true;
    }
    $('#searchEmpty').hidden = (bookHits.length > 0 || total > 0);
  }

  /* ---------------- hints ---------------- */
  function renderHints() {
    var hotHtml = '';
    HOT.forEach(function (w) {
      hotHtml += '<button type="button" class="jx-chip" data-q="' + JX.esc(w) + '">' + JX.esc(w) + '</button>';
    });
    $('#hotChips').innerHTML = hotHtml;

    var rec = JX.recentSearches();
    $('#recentRow').hidden = rec.length === 0;
    var recHtml = '';
    rec.forEach(function (w) {
      recHtml += '<button type="button" class="jx-chip" data-q="' + JX.esc(w) + '">' + JX.esc(w) + '</button>';
    });
    $('#recentChips').innerHTML = recHtml;
  }

  /* ---------------- url / run ---------------- */
  function syncUrl(q) {
    try {
      var next = window.location.pathname + (q ? '?q=' + encodeURIComponent(q) : '');
      window.history.replaceState(null, '', next);
    } catch (e) {}
  }

  function run(q, addRecent) {
    q = String(q == null ? '' : q).replace(/^\s+|\s+$/g, '');
    currentQ = q;
    var input = $('#searchInput');
    if (input.value !== q) input.value = q;
    $('#searchClear').className = 'jx-search-clear' + (q ? ' is-show' : '');
    syncUrl(q);
    if (addRecent && q) { JX.addRecentSearch(q); renderHints(); }
    if (!q) {
      $('#searchHints').hidden = false;
      $('#searchOut').hidden = true;
      renderHints();
      return;
    }
    $('#searchHints').hidden = true;
    $('#searchOut').hidden = false;
    doSearch(q);
  }

  /* ---------------- events ---------------- */
  var input = $('#searchInput');
  var timer = null;

  JX.on(input, 'input', function () {
    $('#searchClear').className = 'jx-search-clear' + (input.value ? ' is-show' : '');
    if (timer) clearTimeout(timer);
    timer = setTimeout(function () { run(input.value, false); }, 140);
  });
  JX.on(input, 'keydown', function (e) {
    if (e.key === 'Enter' || e.keyCode === 13) {
      e.preventDefault();
      if (timer) { clearTimeout(timer); timer = null; }
      input.blur();
      run(input.value, true);
    }
  });
  // NOTE: intentionally no 'change' listener: blur on link mousedown would
  // re-render the result list and swallow the click before it navigates.
  JX.on(input, 'search', function () {
    if (timer) { clearTimeout(timer); timer = null; }
    run(input.value, false);
  });
  JX.on($('#searchClear'), 'click', function () {
    if (timer) { clearTimeout(timer); timer = null; }
    input.value = '';
    run('', false);
    input.focus();
  });
  JX.on($('#searchHints'), 'click', function (e) {
    var chip = JX.closest(e.target, '.jx-chip');
    if (!chip) return;
    var q = chip.getAttribute('data-q') || '';
    input.value = q;
    run(q, true);
  });
  JX.on($('#recentClear'), 'click', function (e) {
    e.preventDefault();
    JX.clearRecentSearches();
    renderHints();
  });
  JX.on($('#searchOut'), 'click', function (e) {
    var a = JX.closest(e.target, 'a');
    if (a && currentQ) JX.addRecentSearch(currentQ);
  });

  /* ---------------- boot ---------------- */
  renderHints();
  var q0 = JX.parseQuery().q || '';
  if (q0) {
    input.value = q0;
    run(q0, false);
  } else {
    run('', false);
  }
})();

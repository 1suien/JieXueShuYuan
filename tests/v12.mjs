import fs from 'node:fs';
import path from 'node:path';
import { chromium, BASE, SHOTS } from './_env.mjs';

/* v1.2.0 新功能测试：
   - 书签功能已移除（无入口、无页签、无 API）
   - 文章选区 → 划线 / 划线并记笔记
   - 划线高亮渲染、持久化、回跳、点击编辑、删除后移除高亮
   - 笔记录入 / 笔记页引文展示 / 位置笔记仍然正常
*/

let pass = 0, fail = 0;
const fails = [];
function check(name, cond, extra) {
  if (cond) { pass++; console.log('ok   ' + name); }
  else { fail++; fails.push(name); console.log('FAIL ' + name + (extra ? '  ' + extra : '')); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'zh-CN' });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));

const url = (p) => BASE + p;
const article = url('html/010/001.html');

const selectInParagraph = async (idx, start, len) => page.evaluate(({ idx, start, len }) => {
  const body = document.getElementById('articleBody');
  const ps = Array.from(body.querySelectorAll('p')).filter((p) => !p.classList.contains('jx-article-title') && p.textContent.trim().length > 40);
  const p = ps[idx];
  if (!p) return { error: 'no paragraph', count: ps.length };
  p.scrollIntoView({ block: 'center' });
  let node = null;
  const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null, false);
  let n;
  while ((n = w.nextNode())) {
    if (n.nodeValue.trim().length >= start + len + 2) { node = n; break; }
  }
  if (!node) return { error: 'no text node' };
  const r = document.createRange();
  r.setStart(node, start);
  r.setEnd(node, start + len);
  const s = window.getSelection();
  s.removeAllRanges();
  s.addRange(r);
  document.dispatchEvent(new Event('selectionchange'));
  return { quote: r.toString(), start, len, y: window.scrollY };
}, { idx, start, len });

try {
  // ---------- fresh storage ----------
  await page.goto(url('index.html'), { waitUntil: 'load' });
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await page.reload({ waitUntil: 'load' });
  await sleep(250);

  // ---------- 1) 书签功能已移除 ----------
  check('v12 home: three shortcuts', (await page.locator('.jx-shortcut').count()) === 3);
  check('v12 home: no bookmark shortcut', (await page.locator('#scBookmarkMeta').count()) === 0);
  check('v12 home: no my-bookmarks label', (await page.textContent('.jx-shortcuts')).indexOf('我的书签') < 0);
  check('v12 home: bookmark APIs removed', await page.evaluate(() => typeof JX.bookmarks === 'undefined' && typeof JX.isBookmarked === 'undefined' && typeof JX.toggleBookmark === 'undefined' && typeof JX.removeBookmark === 'undefined' && typeof JX.bookmarkList === 'undefined'));
  check('v12 home: notes meta empty', (await page.textContent('#scNoteMeta')) === '暂无笔记', await page.textContent('#scNoteMeta'));

  // ---------- 2) 文章页无书签入口 ----------
  await page.goto(article, { waitUntil: 'load' });
  await page.waitForFunction(() => window.JX && document.querySelectorAll('#articleBody p').length > 10);
  await sleep(300);
  check('v12 article: no top bookmark button', (await page.locator('#btnBm').count()) === 0);
  check('v12 article: no end bookmark button', (await page.locator('#endBmBtn').count()) === 0);
  check('v12 article: notes button shown', await page.locator('#btnNotes').isVisible());
  check('v12 article: badge hidden initially', await page.evaluate(() => document.querySelector('#noteBadge').hidden));
  check('v12 article: no highlights initially', (await page.locator('#articleBody mark.jx-hl').count()) === 0);
  check('v12 article: selection bar hidden', await page.evaluate(() => document.querySelector('#selBar').hidden));

  // ---------- 3) 选区 → 划线（纯高亮） ----------
  const selA = await selectInParagraph(4, 4, 16);
  await sleep(420);
  check('v12 select A: got quote', !selA.error && typeof selA.quote === 'string' && selA.quote.trim().length >= 8, JSON.stringify(selA));
  const barA = await page.evaluate(() => {
    const b = document.getElementById('selBar');
    return { hidden: b.hidden, len: (document.getElementById('selLen') || {}).textContent, rect: b.getBoundingClientRect().toJSON() };
  });
  check('v12 select A: bar visible', barA.hidden === false && barA.rect.width > 0, JSON.stringify(barA));
  check('v12 select A: bar shows count', barA.len === String(selA.len), barA.len + ' vs ' + selA.len);
  await page.screenshot({ path: path.join(SHOTS, '50-v12-selection-bar.png') });

  await page.click('#selBar [data-sel-action="highlight"]');
  await sleep(650);
  const afterA = await page.evaluate(() => ({
    notes: JX.noteList().map((n) => ({ id: n.id, text: n.text, quote: n.quote, start: n.start, end: n.end, p: n.p, y: n.y, ts: n.ts })),
    marks: Array.from(document.querySelectorAll('#articleBody mark.jx-hl')).map((m) => ({ id: m.getAttribute('data-note-id'), text: m.textContent })),
    badge: document.getElementById('noteBadge').textContent,
    badgeHidden: document.getElementById('noteBadge').hidden,
    toast: (document.querySelector('.jx-toast') || {}).textContent || '',
    barHidden: document.getElementById('selBar').hidden,
  }));
  const noteA = afterA.notes[0];
  check('v12 highlight: saved to notes', afterA.notes.length === 1 && !!noteA, JSON.stringify(afterA.notes));
  check('v12 highlight: quote-only note', noteA && noteA.text === '' && noteA.quote === selA.quote.trim(), noteA && JSON.stringify({ q: noteA.quote, t: noteA.text }));
  check('v12 highlight: offsets valid', noteA && noteA.end > noteA.start && noteA.end - noteA.start === selA.len, noteA && (noteA.end - noteA.start));
  check('v12 highlight: mark rendered', afterA.marks.length === 1 && afterA.marks[0].text === selA.quote.trim(), JSON.stringify(afterA.marks));
  check('v12 highlight: badge 1', afterA.badge === '1' && afterA.badgeHidden === false);
  check('v12 highlight: toast with note action', /已划线/.test(afterA.toast) && /记笔记/.test(afterA.toast), afterA.toast);
  check('v12 highlight: selection bar hidden', afterA.barHidden === true);
  const noteAId = noteA && noteA.id;

  // ---------- 4) 选区 → 记笔记（划线 + 引文 + 文本） ----------
  const selB = await selectInParagraph(8, 5, 14);
  await sleep(420);
  check('v12 select B: got quote', !selB.error && selB.quote.trim().length >= 8, JSON.stringify(selB));
  await page.click('#selBar [data-sel-action="note"]');
  await sleep(500);
  const noteForm = await page.evaluate(() => ({
    open: document.getElementById('notesBackdrop').classList.contains('is-show'),
    lock: document.documentElement.style.overflow,
    quoteHidden: document.getElementById('noteQuoteBox').hidden,
    quote: document.getElementById('noteQuoteText').textContent,
    anchor: document.getElementById('noteAnchor').textContent,
    editingHidden: document.getElementById('noteEditing').hidden,
    saveLabel: document.getElementById('noteSave').textContent,
    text: document.getElementById('noteText').value,
  }));
  check('v12 note: sheet opens from selection', noteForm.open && noteForm.lock === 'hidden', JSON.stringify(noteForm));
  check('v12 note: quote box shows selection', noteForm.quoteHidden === false && noteForm.quote === selB.quote.trim(), JSON.stringify({ h: noteForm.quoteHidden, q: noteForm.quote }));
  check('v12 note: anchor mentions selection', /选中的文字/.test(noteForm.anchor) && /位置/.test(noteForm.anchor), noteForm.anchor);
  check('v12 note: form empty, not editing', noteForm.text === '' && noteForm.editingHidden === true && noteForm.saveLabel === '保存笔记');
  await page.screenshot({ path: path.join(SHOTS, '51-v12-note-from-selection.png') });

  await page.fill('#noteText', '划线记笔记测试：观心断念。');
  await page.click('#noteSave');
  await sleep(500);
  const afterB = await page.evaluate(() => ({
    notes: JX.noteList().map((n) => ({ id: n.id, text: n.text, quote: n.quote, start: n.start, end: n.end, p: n.p, y: n.y, ts: n.ts })),
    listText: document.getElementById('noteList').textContent,
    listCount: document.querySelectorAll('#noteList .jx-note-item').length,
    quoteHidden: document.getElementById('noteQuoteBox').hidden,
    anchor: document.getElementById('noteAnchor').textContent,
    badge: document.getElementById('noteBadge').textContent,
  }));
  const noteB = afterB.notes.filter((n) => n.quote === selB.quote.trim())[0];
  check('v12 note: two notes saved', afterB.notes.length === 2 && !!noteB, JSON.stringify(afterB.notes.map((n) => ({ q: n.quote, t: n.text }))));
  check('v12 note: text + quote stored', noteB && noteB.text === '划线记笔记测试：观心断念。', noteB && noteB.text);
  check('v12 note: sheet list shows quote and text', afterB.listCount === 2 && afterB.listText.indexOf(selB.quote.trim()) >= 0 && afterB.listText.indexOf('划线记笔记测试') >= 0, afterB.listText);
  check('v12 note: quote box cleared after save', afterB.quoteHidden === true);
  check('v12 note: anchor back to normal add', /添加笔记/.test(afterB.anchor) && !/选中的文字/.test(afterB.anchor), afterB.anchor);
  check('v12 note: badge 2', afterB.badge === '2');
  const noteBId = noteB && noteB.id;

  await page.click('#notesClose');
  await sleep(250);
  check('v12 note: sheet closed and unlocked', await page.evaluate(() => !document.getElementById('notesBackdrop').classList.contains('is-show') && document.documentElement.style.overflow === ''));
  check('v12 note: both marks rendered', (await page.locator('#articleBody mark.jx-hl').count()) === 2);

  // ---------- 5) 选中已有划线 → 打开已有笔记编辑（不重复新增） ----------
  await page.evaluate(() => {
    const mark = document.querySelector('#articleBody mark.jx-hl');
    mark.scrollIntoView({ block: 'center' });
    const r = document.createRange();
    r.selectNodeContents(mark);
    const s = window.getSelection();
    s.removeAllRanges();
    s.addRange(r);
    document.dispatchEvent(new Event('selectionchange'));
  });
  await sleep(420);
  check('v12 overlap: bar visible for existing highlight', await page.evaluate(() => !document.getElementById('selBar').hidden));
  await page.click('#selBar [data-sel-action="highlight"]');
  await sleep(500);
  const overlapState = await page.evaluate(() => ({
    open: document.getElementById('notesBackdrop').classList.contains('is-show'),
    editingHidden: document.getElementById('noteEditing').hidden,
    saveLabel: document.getElementById('noteSave').textContent,
    quote: document.getElementById('noteQuoteText').textContent,
    text: document.getElementById('noteText').value,
    notes: JX.noteList().length,
    items: document.querySelectorAll('#noteList .jx-note-item').length,
  }));
  check('v12 overlap: opens existing editor', overlapState.open && overlapState.editingHidden === false && overlapState.saveLabel === '更新笔记', JSON.stringify(overlapState));
  check('v12 overlap: no duplicate note', overlapState.notes === 2 && overlapState.items === 2);
  check('v12 overlap: quote prefilled', overlapState.quote === selA.quote.trim(), overlapState.quote);
  await page.click('#notesClose');
  await sleep(200);

  // ---------- 6) 刷新后划线/笔记持久化 ----------
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.JX && document.querySelectorAll('#articleBody p').length > 10);
  await sleep(450);
  const persistState = await page.evaluate(() => ({
    marks: Array.from(document.querySelectorAll('#articleBody mark.jx-hl')).map((m) => m.textContent),
    notes: JX.noteList().map((n) => ({ id: n.id, q: n.quote, t: n.text })),
    badge: document.getElementById('noteBadge').textContent,
    badgeHidden: document.getElementById('noteBadge').hidden,
  }));
  check('v12 persist: two marks after reload', persistState.marks.length === 2, JSON.stringify(persistState.marks));
  check('v12 persist: mark quotes correct', persistState.marks.indexOf(selA.quote.trim()) >= 0 && persistState.marks.indexOf(selB.quote.trim()) >= 0);
  check('v12 persist: badge 2 after reload', persistState.badge === '2' && persistState.badgeHidden === false);

  // ---------- 7) 笔记页：引文 / 纯划线标记 / 计数 ----------
  await page.goto(url('html/bookmarks.html#notes'), { waitUntil: 'load' });
  await page.waitForSelector('#noteListPage .jx-bm');
  await sleep(300);
  const pageState = await page.evaluate(() => ({
    tabs: document.querySelectorAll('.jx-tabs .jx-tab').length,
    bookmarkTab: !!document.querySelector('[data-bm-tab="bookmarks"]'),
    notesActive: document.querySelector('[data-bm-tab="notes"]').classList.contains('is-on'),
    panelShown: !document.getElementById('notePanel').hidden,
    title: document.title,
    rows: document.querySelectorAll('#noteListPage .jx-bm').length,
    text: document.getElementById('noteListPage').textContent,
    noteCount: document.getElementById('noteCount').textContent,
    histCount: document.getElementById('histCount').textContent,
  }));
  check('v12 notes page: two tabs', pageState.tabs === 2 && pageState.bookmarkTab === false);
  check('v12 notes page: notes tab active', pageState.notesActive && pageState.panelShown && /记录/.test(pageState.title) && /笔记/.test(pageState.title), pageState.title);
  check('v12 notes page: two rows', pageState.rows === 2 && pageState.noteCount === '2', pageState.rows + ' / ' + pageState.noteCount);
  check('v12 notes page: quote + text shown', pageState.text.indexOf(selA.quote.trim()) >= 0 && pageState.text.indexOf('划线记笔记测试') >= 0, pageState.text);
  check('v12 notes page: highlight-only tag shown', pageState.text.indexOf('仅划线') >= 0, pageState.text);
  await page.screenshot({ path: path.join(SHOTS, '52-v12-notes-page.png') });

  // ---------- 8) 从笔记页点纯划线笔记 → 回到文章对应高亮 ----------
  await page.click('#noteListPage a[href*="note=' + noteAId + '"]');
  await page.waitForFunction(() => window.JX && document.querySelectorAll('#articleBody p').length > 10);
  await sleep(900);
  const jump = await page.evaluate((id) => ({
    url: location.href,
    y: window.scrollY,
    m: Math.max(0, document.documentElement.scrollHeight - innerHeight),
    marks: document.querySelectorAll('#articleBody mark.jx-hl').length,
    targetY: (JX.noteById(id) || {}).y,
  }), noteAId);
  check('v12 jump: opened with note param', /010\/001\.html\?note=/.test(jump.url), jump.url);
  check('v12 jump: scrolled to highlight', jump.m > 0 && jump.y > 100 && Math.abs(jump.y - (jump.targetY || 0)) < 320, JSON.stringify({ y: jump.y, ty: jump.targetY }));
  check('v12 jump: marks present', jump.marks === 2);

  // ---------- 9) 点击划线 → 编辑补写笔记 ----------
  await page.click('#articleBody mark.jx-hl[data-note-id="' + noteAId + '"]');
  await sleep(500);
  const editHighlight = await page.evaluate(() => ({
    open: document.getElementById('notesBackdrop').classList.contains('is-show'),
    editingHidden: document.getElementById('noteEditing').hidden,
    saveLabel: document.getElementById('noteSave').textContent,
    quote: document.getElementById('noteQuoteText').textContent,
    text: document.getElementById('noteText').value,
  }));
  check('v12 mark click: opens editor', editHighlight.open && editHighlight.editingHidden === false && editHighlight.saveLabel === '更新笔记', JSON.stringify(editHighlight));
  check('v12 mark click: quote prefilled, text empty', editHighlight.quote === selA.quote.trim() && editHighlight.text === '');
  await page.fill('#noteText', '给划线补写的笔记');
  await page.click('#noteSave');
  await sleep(450);
  const afterEdit = await page.evaluate(() => ({
    notes: JX.noteList().map((n) => ({ id: n.id, q: n.quote, t: n.text })),
    marks: document.querySelectorAll('#articleBody mark.jx-hl').length,
  }));
  const editedA = afterEdit.notes.filter((n) => n.q === selA.quote.trim())[0];
  check('v12 mark click: note text saved', editedA && editedA.t === '给划线补写的笔记', JSON.stringify(editedA));
  check('v12 mark click: marks unchanged', afterEdit.marks === 2);
  await page.click('#notesClose');
  await sleep(200);

  // ---------- 10) 笔记页编辑后展示 / 删除划线笔记 → 高亮移除 ----------
  await page.goto(url('html/bookmarks.html#notes'), { waitUntil: 'load' });
  await page.waitForSelector('#noteListPage .jx-bm');
  await sleep(300);
  const editedPage = await page.evaluate(() => ({
    rows: document.querySelectorAll('#noteListPage .jx-bm').length,
    text: document.getElementById('noteListPage').textContent,
    noteCount: document.getElementById('noteCount').textContent,
  }));
  check('v12 notes page: highlight note now has text', editedPage.rows === 2 && editedPage.text.indexOf('给划线补写的笔记') >= 0);
  check('v12 notes page: no more highlight-only tag', editedPage.text.indexOf('仅划线') < 0, editedPage.text);

  await page.click('#noteListPage .jx-bm-del');
  await sleep(200);
  check('v12 delete: first tap arms', (await page.locator('#noteListPage .jx-bm').count()) === 2 && (await page.locator('#noteListPage .jx-bm-del.is-armed').count()) === 1);
  await page.click('#noteListPage .jx-bm-del');
  await sleep(300);
  const afterDel = await page.evaluate(() => ({
    rows: document.querySelectorAll('#noteListPage .jx-bm').length,
    count: document.getElementById('noteCount').textContent,
  }));
  check('v12 delete: second tap removes', afterDel.rows === 1 && afterDel.count === '1', JSON.stringify(afterDel));

  await page.goto(article, { waitUntil: 'load' });
  await page.waitForFunction(() => window.JX && document.querySelectorAll('#articleBody p').length > 10);
  await sleep(500);
  const afterDelMarks = await page.evaluate(() => ({
    marks: Array.from(document.querySelectorAll('#articleBody mark.jx-hl')).map((m) => ({ id: m.getAttribute('data-note-id'), text: m.textContent })),
    badge: document.getElementById('noteBadge').textContent,
  }));
  check('v12 delete: highlight removed from article', afterDelMarks.marks.length === 1 && afterDelMarks.marks[0].id === noteBId, JSON.stringify(afterDelMarks.marks));
  check('v12 delete: badge back to 1', afterDelMarks.badge === '1');

  // ---------- 11) 首页计数 & 默认记录页 ----------
  await page.goto(url('index.html'), { waitUntil: 'load' });
  await sleep(300);
  const homeState = await page.evaluate(() => ({
    shortcuts: document.querySelectorAll('.jx-shortcut').length,
    noteMeta: document.getElementById('scNoteMeta').textContent,
    histMeta: document.getElementById('scHistoryMeta').textContent,
  }));
  check('v12 home: three shortcuts after work', homeState.shortcuts === 3);
  check('v12 home: notes meta 1', homeState.noteMeta === '1 条笔记', homeState.noteMeta);
  check('v12 home: history meta present', /条记录/.test(homeState.histMeta), homeState.histMeta);

  await page.goto(url('html/bookmarks.html'), { waitUntil: 'load' });
  await sleep(300);
  const defaultTab = await page.evaluate(() => ({
    historyActive: document.querySelector('[data-bm-tab="history"]').classList.contains('is-on'),
    histShown: !document.getElementById('histPanel').hidden,
    noteShown: !document.getElementById('notePanel').hidden,
    rows: document.querySelectorAll('#histList .jx-bm').length,
    link: (document.querySelector('#histList .jx-bm-main') || {}).getAttribute ? document.querySelector('#histList .jx-bm-main').getAttribute('href') : '',
    bookmarkTab: !!document.querySelector('[data-bm-tab="bookmarks"]'),
  }));
  check('v12 records: default tab is history', defaultTab.historyActive && defaultTab.histShown && !defaultTab.noteShown && defaultTab.bookmarkTab === false, JSON.stringify(defaultTab));
  check('v12 records: history list rendered', defaultTab.rows >= 1 && /\?resume=1/.test(defaultTab.link), defaultTab.link);

  // ---------- 12) 320px 选区工具条不溢出；取消选择隐藏 ----------
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto(article, { waitUntil: 'load' });
  await page.waitForFunction(() => window.JX && document.querySelectorAll('#articleBody p').length > 10);
  await sleep(300);
  const selC = await selectInParagraph(4, 2, 10);
  await sleep(420);
  check('v12 320: got selection', !selC.error, JSON.stringify(selC));
  const bar320 = await page.evaluate(() => {
    const b = document.getElementById('selBar');
    const r = b.getBoundingClientRect();
    return { hidden: b.hidden, left: r.left, right: r.right, width: r.width, iw: innerWidth, sw: document.documentElement.scrollWidth };
  });
  check('v12 320: bar fits viewport', bar320.hidden === false && bar320.left >= 0 && bar320.right <= bar320.iw + 1 && bar320.sw <= bar320.iw + 1, JSON.stringify(bar320));
  await page.screenshot({ path: path.join(SHOTS, '53-v12-selbar-320.png') });
  await page.click('#selClose');
  await sleep(550);
  const cancelled = await page.evaluate(() => {
    const sel = window.getSelection();
    return { barHidden: document.getElementById('selBar').hidden, collapsed: !sel || sel.rangeCount === 0 || sel.isCollapsed };
  });
  check('v12 320: cancel clears bar and selection', cancelled.barHidden && cancelled.collapsed, JSON.stringify(cancelled));

  check('v12 no page errors', errors.length === 0, errors.join(' | '));
} catch (err) {
  fail++;
  console.log('FAIL exception: ' + (err && err.stack ? err.stack : err));
}

console.log('\n===== V12 RESULT: ' + (fail ? fail + ' FAILED' : 'ALL PASSED') + ' (' + pass + ' passed) =====');
if (fails.length) console.log('failed: ' + fails.join(', '));
await browser.close();
process.exit(fail ? 1 : 0);

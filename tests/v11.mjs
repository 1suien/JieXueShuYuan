import fs from 'node:fs';
import path from 'node:path';
import { chromium, BASE, SHOTS } from './_env.mjs';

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
const readState = () => page.textContent('#readState').catch(() => '');
const maxScroll = () => page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - innerHeight));
const scrollToRatio = async (r) => {
  const m = await maxScroll();
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(m * r));
};

try {
  // ---------- fresh storage ----------
  await page.goto(url('index.html'), { waitUntil: 'load' });
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await page.reload({ waitUntil: 'load' });
  await sleep(200);

  // ---------- 1) 阅读记录：点进去回到记录的进度位置 ----------
  await page.goto(article, { waitUntil: 'load' });
  await page.waitForFunction(() => window.JX && document.querySelectorAll('#articleBody p').length > 10);
  await sleep(200);
  check('v11 record: article ready', (await readState()) === '未读', await readState());
  await scrollToRatio(0.42);
  await sleep(1300);
  const saved = await page.evaluate(() => JX.getProgress('010/001.html') || null);
  check('v11 record: progress saved ~42%', saved && saved.p > 0.40 && saved.p < 0.44, saved && saved.p);
  check('v11 record: state shows %', (await readState()).indexOf('已读') === 0, await readState());

  await page.goto(url('html/bookmarks.html#history'), { waitUntil: 'load' });
  await page.waitForFunction(() => document.querySelectorAll('#histList .jx-bm').length > 0);
  const histHref = await page.getAttribute('#histList .jx-bm-main', 'href');
  check('v11 record: history link carries resume', /\?resume=1$/.test(histHref || ''), histHref);
  check('v11 record: history shows status', /已读/.test(await page.textContent('#histList')), await page.textContent('#histList'));
  await page.click('#histList .jx-bm-main');
  await page.waitForLoadState('load');
  await sleep(800);
  const resumed = await page.evaluate(() => {
    const m = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    return { y: scrollY, m, p: (JX.getProgress('010/001.html') || {}).p, state: (document.querySelector('#readState') || {}).textContent, url: location.href };
  });
  check('v11 record: reopens at saved position', resumed.m > 0 && Math.abs(resumed.y / resumed.m - saved.p) < 0.05, JSON.stringify(resumed));
  check('v11 record: state not reset', resumed.state.indexOf('已读') === 0, resumed.state);
  check('v11 record: progress not reset', resumed.p > 0.38, resumed.p);
  await scrollToRatio(0);
  await sleep(1200);
  check('v11 record: state follows scroll back to top', (await readState()) === '未读', await readState());

  // ---------- 2) 笔记 ----------
  await page.goto(article, { waitUntil: 'load' });
  await page.waitForFunction(() => window.JX && document.querySelector('#btnNotes'));
  await sleep(200);
  await scrollToRatio(0.30);
  await sleep(1300);
  await page.click('#btnNotes');
  await sleep(250);
  const notesOpen = await page.evaluate(() => {
    const b = document.querySelector('#notesBackdrop');
    return { show: !!b && b.classList.contains('is-show'), anchor: (document.querySelector('#noteAnchor') || {}).textContent || '', badgeHidden: document.querySelector('#noteBadge').hidden, lock: document.documentElement.style.overflow };
  });
  check('v11 notes: sheet opens', notesOpen.show && notesOpen.lock === 'hidden', JSON.stringify(notesOpen));
  check('v11 notes: anchor shows position', /已读/.test(notesOpen.anchor), notesOpen.anchor);
  check('v11 notes: empty state shown', await page.evaluate(() => !document.querySelector('#noteEmpty').hidden));
  await page.fill('#noteText', '第一条笔记：念起即断。');
  await page.click('#noteSave');
  await sleep(200);
  check('v11 notes: saved to list', (await page.locator('#noteList .jx-note-item').count()) === 1);
  check('v11 notes: badge shows 1', (await page.textContent('#noteBadge')) === '1' && !(await page.evaluate(() => document.querySelector('#noteBadge').hidden)));
  check('v11 notes: text rendered', /第一条笔记/.test(await page.textContent('#noteList')));
  check('v11 notes: meta has position', /已读 30%/.test(await page.textContent('#noteList')), await page.textContent('#noteList'));
  await page.click('#notesClose');
  await sleep(200);
  check('v11 notes: sheet closes and unlocks', await page.evaluate(() => !document.querySelector('#notesBackdrop').classList.contains('is-show') && document.documentElement.style.overflow === ''));

  // second note at 60%
  await scrollToRatio(0.60);
  await sleep(1300);
  await page.click('#btnNotes');
  await sleep(250);
  check('v11 notes: anchor updated to 60%', /已读 60%/.test(await page.textContent('#noteAnchor')), await page.textContent('#noteAnchor'));
  await page.fill('#noteText', '第二条笔记：慢前和精索专题。');
  await page.click('#noteSave');
  await sleep(200);
  check('v11 notes: two notes', (await page.locator('#noteList .jx-note-item').count()) === 2);
  check('v11 notes: badge shows 2', (await page.textContent('#noteBadge')) === '2');

  // edit newest note
  await page.click('#noteList .jx-note-item:first-child [data-note-edit]');
  await sleep(150);
  check('v11 notes: edit prefilled', (await page.inputValue('#noteText')) === '第二条笔记：慢前和精索专题。', await page.inputValue('#noteText'));
  check('v11 notes: edit mode visible', await page.evaluate(() => !document.querySelector('#noteEditing').hidden && document.querySelector('#noteSave').textContent === '更新笔记'));
  await page.fill('#noteText', '第二条笔记（已修改）：慢前和精索专题。');
  await page.click('#noteSave');
  await sleep(200);
  check('v11 notes: edit saved', /（已修改）/.test(await page.textContent('#noteList')));
  check('v11 notes: edit mode exited', await page.evaluate(() => document.querySelector('#noteEditing').hidden && document.querySelector('#noteSave').textContent === '保存笔记'));
  await page.screenshot({ path: path.join(SHOTS, '40-v11-notes-sheet.png') });

  // delete newest (two-step)
  await page.click('#noteList .jx-note-item:first-child [data-note-del]');
  await sleep(150);
  check('v11 notes: first delete only arms', (await page.locator('#noteList .jx-note-item').count()) === 2 && (await page.locator('#noteList .jx-note-item:first-child .jx-note-act.is-armed').count()) === 1);
  await page.click('#noteList .jx-note-item:first-child [data-note-del]');
  await sleep(200);
  check('v11 notes: second delete removes', (await page.locator('#noteList .jx-note-item').count()) === 1);
  check('v11 notes: badge back to 1', (await page.textContent('#noteBadge')) === '1');

  // jump to remaining note (30%)
  await page.click('#noteList .jx-note-item:first-child [data-note-jump]');
  await sleep(500);
  const jumped = await page.evaluate(() => {
    const m = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    return { y: scrollY, m, show: document.querySelector('#notesBackdrop').classList.contains('is-show'), state: (document.querySelector('#readState') || {}).textContent };
  });
  check('v11 notes: jump closes sheet', !jumped.show);
  check('v11 notes: jump reaches note position', jumped.m > 0 && Math.abs(jumped.y / jumped.m - 0.30) < 0.06, JSON.stringify(jumped));

  // persistence after reload
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.JX && document.querySelector('#btnNotes'));
  await sleep(300);
  check('v11 notes: badge persists after reload', (await page.textContent('#noteBadge')) === '1');

  // notes page
  await page.goto(url('html/bookmarks.html#notes'), { waitUntil: 'load' });
  await sleep(350);
  check('v11 notes page: notes tab active', await page.evaluate(() => document.querySelector('[data-bm-tab="notes"]').classList.contains('is-on') && !document.querySelector('#notePanel').hidden && document.title.indexOf('笔记') >= 0));
  check('v11 notes page: one row', (await page.locator('#noteListPage .jx-bm').count()) === 1);
  const notePageText = await page.textContent('#noteListPage');
  check('v11 notes page: shows text/book/article/pos', /第一条笔记/.test(notePageText) && /清风吹过纯净的灵魂/.test(notePageText) && /九年零破的核心秘髓/.test(notePageText) && /已读 30%/.test(notePageText), notePageText);
  await page.screenshot({ path: path.join(SHOTS, '41-v11-notes-page.png') });

  // open article from note link -> jump to note position
  await page.click('#noteListPage .jx-bm-main');
  await page.waitForLoadState('load');
  await sleep(800);
  const fromNote = await page.evaluate(() => {
    const m = Math.max(0, document.documentElement.scrollHeight - innerHeight);
    return { y: scrollY, m, url: location.href, state: (document.querySelector('#readState') || {}).textContent };
  });
  check('v11 notes page: link opens at note position', /010\/001\.html\?note=/.test(fromNote.url) && fromNote.m > 0 && Math.abs(fromNote.y / fromNote.m - 0.30) < 0.07, JSON.stringify(fromNote));

  // home shortcut + delete from page
  await page.goto(url('index.html'), { waitUntil: 'load' });
  await sleep(350);
  check('v11 home: three shortcuts', (await page.locator('.jx-shortcut').count()) === 3);
  check('v11 home: no bookmark shortcut', (await page.locator('#scBookmarkMeta').count()) === 0);
  check('v11 home: notes meta 1', (await page.textContent('#scNoteMeta')) === '1 条笔记', await page.textContent('#scNoteMeta'));
  await page.click('.jx-shortcut[href*="#notes"]');
  await page.waitForLoadState('load');
  await sleep(350);
  check('v11 home: notes shortcut opens notes tab', await page.evaluate(() => location.hash === '#notes' && document.querySelector('[data-bm-tab="notes"]').classList.contains('is-on')));
  await page.click('#noteListPage .jx-bm-del');
  await sleep(150);
  check('v11 notes page: delete arms', (await page.locator('#noteListPage .jx-bm').count()) === 1 && (await page.locator('#noteListPage .jx-bm-del.is-armed').count()) === 1);
  await page.click('#noteListPage .jx-bm-del');
  await sleep(200);
  check('v11 notes page: deleted with empty state', (await page.locator('#noteListPage .jx-bm').count()) === 0 && !(await page.evaluate(() => document.querySelector('#noteEmptyPage').hidden)));
  await page.goto(url('index.html'), { waitUntil: 'load' });
  await sleep(300);
  check('v11 home: notes meta empty', (await page.textContent('#scNoteMeta')) === '暂无笔记', await page.textContent('#scNoteMeta'));

  // ---------- 3) 整本书读完标记 ----------
  await page.goto(url('html/001/000.html'), { waitUntil: 'load' });
  await page.waitForFunction(() => window.JX && document.querySelectorAll('#articleBody p').length > 2);
  await sleep(200);
  await scrollToRatio(1.0);
  await sleep(1400);
  check('v11 book: last article marked done', (await readState()) === '已读完', await readState());
  await page.goto(url('index.html'), { waitUntil: 'load' });
  await sleep(400);
  const book1 = await page.locator('.jx-book[href="#Gallery001"]').evaluate((el) => ({ cls: el.className, text: el.textContent, bar: !!el.querySelector('.jx-book-bar--done') }));
  check('v11 book: one-article book marked done on home', /is-done/.test(book1.cls) && /已读完/.test(book1.text) && book1.bar, JSON.stringify(book1));
  const book10 = await page.locator('.jx-book[href="#Gallery010"]').evaluate((el) => ({ cls: el.className, text: el.textContent }));
  check('v11 book: in-progress book not marked done', !/is-done/.test(book10.cls) && !/已读完/.test(book10.text), JSON.stringify(book10));
  await page.screenshot({ path: path.join(SHOTS, '42-v11-home-done.png') });

  await page.goto(url('index.html#Gallery001'), { waitUntil: 'load' });
  await sleep(400);
  check('v11 gallery: finished mark in count', /已读完/.test(await page.textContent('#galleryCount')), await page.textContent('#galleryCount'));
  check('v11 gallery: article badge says done', /已读完/.test(await page.textContent('#artList')), await page.textContent('#artList'));

  // multi-article book: seed all articles as read, home should show done
  await page.evaluate(() => {
    JX.data().books.find((b) => b.code === '003').articles.forEach((a) => JX.setProgress(a.u, { p: 0.95, y: 0 }));
  });
  await page.goto(url('index.html'), { waitUntil: 'load' });
  await sleep(400);
  const book3 = await page.locator('.jx-book[href="#Gallery003"]').evaluate((el) => ({ cls: el.className, text: el.textContent }));
  check('v11 book: multi-article book marked done', /is-done/.test(book3.cls) && /已读完/.test(book3.text), JSON.stringify(book3));

  // overflow sanity with notes UI open (mobile)
  await page.goto(article, { waitUntil: 'load' });
  await page.waitForFunction(() => window.JX && document.querySelector('#btnNotes'));
  await sleep(250);
  await page.click('#btnNotes');
  await sleep(250);
  const overflow = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  check('v11 mobile: notes sheet no horizontal overflow', overflow.sw <= overflow.iw, JSON.stringify(overflow));
  await page.setViewportSize({ width: 320, height: 640 });
  await sleep(250);
  const overflow320 = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: innerWidth }));
  check('v11 320px: notes sheet no horizontal overflow', overflow320.sw <= overflow320.iw, JSON.stringify(overflow320));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.click('#notesClose');

  check('v11 no page errors', errors.length === 0, errors.join(' | '));
} catch (err) {
  fail++;
  console.log('FAIL exception: ' + (err && err.stack ? err.stack : err));
}

console.log('\n===== V11 RESULT: ' + (fail ? fail + ' FAILED' : 'ALL PASSED') + ' (' + pass + ' passed) =====');
if (fails.length) console.log('failed: ' + fails.join(', '));
await browser.close();
process.exit(fail ? 1 : 0);

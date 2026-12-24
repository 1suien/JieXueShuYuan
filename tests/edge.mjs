import { chromium, BASE, SHOTS } from './_env.mjs';

const fails = [], errors = [];
function check(name, cond, extra) {
  if (cond) console.log('ok   ' + name);
  else { fails.push(name + (extra ? ' :: ' + extra : '')); console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-CN' });
const page = await ctx.newPage();
page.on('pageerror', e => { errors.push(e.message); console.log('PAGEERROR', e.message); });
page.on('console', m => { if (m.type() === 'error') { errors.push(m.text()); console.log('CONSOLE.ERR', m.text()); } });

// ---- search page: empty / no-result / hot chip / recent / multi-term ----
await page.goto(BASE + 'html/search.html');
await page.waitForSelector('#searchInput');
await sleep(300);
check('search: hot chips 15', await page.locator('#hotChips .jx-chip').count() === 15);
check('search: hints visible before query', await page.locator('#searchHints').isVisible());
check('search: output hidden before query', await page.locator('#searchOut').isHidden());
await page.fill('#searchInput', '不存在的词zzz');
await page.waitForSelector('#searchEmpty:not([hidden])', { timeout: 10000 });
check('search: no-result empty state', await page.locator('#searchEmpty').isVisible());
await page.screenshot({ path: `${SHOTS}/18-search-empty.png` });
await page.click('#searchClear');
await sleep(400);
check('search: clear restores hints', await page.locator('#searchHints').isVisible());

// hot chip click (断念)
await page.click('#hotChips .jx-chip:has-text("断念")');
await page.waitForSelector('#resultList .jx-result', { timeout: 15000 });
await sleep(400);
check('search: chip fills input', await page.inputValue('#searchInput') === '断念');
check('search: chip search results', await page.locator('#resultList .jx-result').count() > 0);
check('search: recent saved by chip search', await page.evaluate(() => JX.recentSearches().indexOf('断念') >= 0));
check('search: hints hidden while searching', await page.locator('#searchHints').isHidden());
check('search: page url has q', /[?&]q=/.test(page.url()), page.url());

// reload search page with recent: recent restored
await page.reload();
await page.waitForSelector('#searchInput');
await sleep(400);
check('search: recent persists after reload', await page.locator('#recentChips .jx-chip').count() > 0);
check('search: query restored from url', await page.inputValue('#searchInput') === '断念');
check('search: results restored from url', await page.locator('#resultList .jx-result').count() > 0);

// multi-term AND
await page.fill('#searchInput', '戒色 方法');
await sleep(700);
await page.waitForSelector('#resultList .jx-result', { timeout: 10000 });
await sleep(200);
const multi = await page.evaluate(() => ({ n: document.querySelectorAll('#resultList .jx-result').length, summary: document.getElementById('searchSummary').textContent, first: document.querySelector('#resultList .jx-result').textContent.slice(0, 150) }));
check('search: multi-term has results', multi.n > 0, JSON.stringify(multi));
await page.screenshot({ path: `${SHOTS}/19-search-multi.png` });

// click a result -> article -> back -> search restored
await page.click('#resultList .jx-result >> nth=0');
await page.waitForSelector('#articleBody');
await page.waitForFunction(() => /[?&]q=/.test(location.search));
await sleep(500);
check('search: back target has q', (await page.evaluate(() => document.body.getAttribute('data-u'))) !== null);
await page.goBack();
await page.waitForSelector('#searchInput');
await sleep(600);
check('search: back restores input', await page.inputValue('#searchInput') === '戒色 方法');
check('search: back restores results', await page.locator('#resultList .jx-result').count() > 0, 'n=' + await page.locator('#resultList .jx-result').count());

// book hit -> gallery
await page.fill('#searchInput', '戒为良药');
await sleep(700);
await page.waitForSelector('#bookHits .jx-book-hit', { timeout: 10000 });
await page.click('#bookHits .jx-book-hit >> nth=0');
await page.waitForSelector('#galleryView:not([hidden])');
check('search: book hit navigates gallery', (await page.locator('#galleryTopTitle').textContent()).length > 0);

// ---- gallery empty state ----
await page.goto(BASE + 'index.html#Gallery001');
await page.waitForSelector('#galleryView:not([hidden])');
await sleep(300);
await page.fill('#galleryFilter', 'zzzz');
await sleep(400);
check('gallery: empty state visible', await page.locator('#galleryEmpty').isVisible());
check('gallery: empty count text', (await page.locator('#galleryCount').textContent()).includes('找到 0 篇'));
await page.screenshot({ path: `${SHOTS}/20-gallery-empty.png` });
await page.click('#galleryEmptyClear');
await sleep(300);
check('gallery: empty-clear restores rows', await page.locator('#artList .jx-art-row').count() === 1);

// ---- first / last article navigation ----
await page.goto(BASE + 'html/001/000.html');
await page.waitForSelector('#articleBody');
await sleep(300);
check('first article: prev disabled', await page.locator('#btnPrev.is-disabled').count() === 1);
check('first article: next href', (await page.getAttribute('#btnNext', 'href')) === '../002/000.html', await page.getAttribute('#btnNext', 'href'));
const lastU = await page.evaluate(() => { const f = JX.data().flat; return f[f.length - 1].u; });
await page.goto(BASE + 'html/' + lastU);
await page.waitForSelector('#articleBody');
await sleep(300);
check('last article: next disabled', await page.locator('#btnNext.is-disabled').count() === 1, 'lastU=' + lastU);
check('last article: prev enabled', await page.locator('#btnPrev.is-disabled').count() === 0);

// ---- q not found in body ----
const uQ = await page.evaluate(() => document.body.getAttribute('data-u'));
await page.goto(BASE + 'html/' + lastU + '?q=zzzznotfound');
await page.waitForSelector('#articleBody');
await sleep(500);
check('q-not-found: toast shown', await page.locator('.jx-toast.is-show').count() === 1);
check('q-not-found: no marks', await page.locator('#articleBody mark').count() === 0);

// ---- settings on article: escape closes, font size live ----
await page.goto(BASE + 'html/039/002.html');
await page.waitForSelector('#articleBody');
await sleep(400);
await page.click('.jx-topbar [data-open-settings]');
await page.waitForSelector('.jx-sheet-backdrop.is-show');
await page.click('[data-size-step="1"]');
await sleep(150);
const live = await page.evaluate(() => getComputedStyle(document.querySelector('#articleBody')).fontSize);
check('article: font size live update', live === '20px', live);
check('article: sheet open locks scroll', await page.evaluate(() => document.documentElement.style.overflow === 'hidden'));
await page.keyboard.press('Escape');
await sleep(200);
check('article: escape closes sheet', await page.locator('.jx-sheet-backdrop.is-show').count() === 0);
check('article: scroll unlocked', await page.evaluate(() => document.documentElement.style.overflow !== 'hidden'));
await page.evaluate(() => JX.saveSettings({ theme: 'day', fontSize: 19, lineHeight: 1.9 }));

// ---- narrow viewport overflow ----
await page.setViewportSize({ width: 320, height: 640 });
await page.goto(BASE + 'index.html');
await page.waitForSelector('#bookGrid .jx-book');
await sleep(300);
check('320px: home no overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
await page.screenshot({ path: `${SHOTS}/21-home-320.png` });
await page.goto(BASE + 'html/039/002.html');
await page.waitForSelector('#articleBody');
await sleep(400);
check('320px: article no overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
await page.screenshot({ path: `${SHOTS}/22-article-320.png` });
await page.goto(BASE + 'html/search.html');
await page.waitForSelector('#searchInput');
await sleep(300);
check('320px: search no overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
await page.goto(BASE + 'html/bookmarks.html');
await page.waitForSelector('.jx-tabs');
await sleep(300);
check('320px: bookmarks no overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));

// ---- desktop-ish width (tablet) ----
await page.setViewportSize({ width: 820, height: 1000 });
await page.goto(BASE + 'index.html');
await page.waitForSelector('#bookGrid .jx-book');
await sleep(300);
check('820px: home no overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
await page.screenshot({ path: `${SHOTS}/23-home-820.png` });
await page.goto(BASE + 'html/039/002.html');
await page.waitForSelector('#articleBody');
await sleep(400);
check('820px: article no overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
await page.screenshot({ path: `${SHOTS}/24-article-820.png` });

check('no page errors', errors.length === 0, errors.join(' | '));
await browser.close();
console.log('\n===== EDGE RESULT: ' + (fails.length ? fails.length + ' FAILED' : 'ALL PASSED') + ' =====');
if (fails.length) { console.log(fails.join('\n')); process.exit(1); }

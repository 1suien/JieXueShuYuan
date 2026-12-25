import { chromium, BASE, SHOTS } from './_env.mjs';

const fails = [];
const errors = [];
function check(name, cond, extra) {
  if (cond) { console.log('ok   ' + name); }
  else { fails.push(name + (extra ? ' :: ' + extra : '')); console.log('FAIL ' + name + (extra ? ' :: ' + extra : '')); }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

const browser = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: 'zh-CN' });
const page = await ctx.newPage();
page.on('pageerror', e => { errors.push('pageerror: ' + e.message); console.log('PAGEERROR', e.message); });
page.on('console', m => { if (m.type() === 'error') { errors.push('console: ' + m.text()); console.log('CONSOLE.ERR', m.text()); } });
page.on('requestfailed', r => { console.log('REQFAIL', r.url(), r.failure() && r.failure().errorText); });

async function shot(name) { await page.screenshot({ path: `${SHOTS}/${name}.png` }); }

// ---------- home ----------
await page.goto(BASE + 'index.html');
await page.waitForSelector('#bookGrid .jx-book');
await page.evaluate(() => localStorage.clear());
await page.reload();
await page.waitForSelector('#bookGrid .jx-book');
check('home: 62 book cards', await page.locator('#bookGrid .jx-book').count() === 62);
check('home: book count text', (await page.locator('#bookCount').textContent()).includes('62 部 · 1902 篇'));
check('home: hero hidden initially', await page.locator('#hero').isHidden());
await shot('01-home');

// ---------- settings ----------
await page.click('[data-open-settings]');
await page.waitForSelector('.jx-sheet-backdrop.is-show');
check('settings: sheet open', await page.locator('.jx-sheet-backdrop.is-show').count() === 1);
await shot('02-settings');
await page.click('[data-theme-swatch="night"]');
check('settings: night theme applied', await page.getAttribute('html', 'data-theme') === 'night');
await sleep(150);
await shot('03-home-night');
await page.click('[data-size-step="1"]');
await page.click('[data-size-step="1"]');
check('settings: font size 21', await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--read-size').trim()) === '21px');
const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('jx:settings')));
check('settings: persisted', stored.theme === 'night' && stored.fontSize === 21, JSON.stringify(stored));
await page.click('[data-sheet-close]');
check('settings: sheet closed', await page.locator('.jx-sheet-backdrop.is-show').count() === 0);
await page.click('[data-open-settings]');
await page.click('[data-theme-swatch="day"]');
await page.click('[data-size-step="-1"]');
await page.click('[data-size-step="-1"]');
await page.click('[data-sheet-close]');
const stored2 = await page.evaluate(() => JSON.parse(localStorage.getItem('jx:settings')));
check('settings: reset', stored2.theme === 'day' && stored2.fontSize === 19, JSON.stringify(stored2));

// ---------- gallery ----------
await page.click('#bookGrid a.jx-book[href="#Gallery039"]');
await page.waitForSelector('#galleryView:not([hidden])');
check('gallery: title', (await page.locator('#galleryTopTitle').textContent()) === '开始行动戒色文集');
check('gallery: 9 rows', await page.locator('#artList .jx-art-row').count() === 9);
await shot('04-gallery');
await page.fill('#galleryFilter', '破戒');
await sleep(350);
const filtered = await page.locator('#artList .jx-art-row').count();
check('gallery: filter narrows', filtered > 0 && filtered < 9, 'rows=' + filtered);
check('gallery: filter count text', (await page.locator('#galleryCount').textContent()).includes('找到 ' + filtered + ' 篇'));
await page.click('#galleryClear');
await sleep(250);
check('gallery: clear restores 9', await page.locator('#artList .jx-art-row').count() === 9);

// ---------- article ----------
await page.click('#artList .jx-art-row >> nth=2'); // 039/002.html
await page.waitForSelector('#articleBody');
await page.waitForFunction(() => document.body.getAttribute('data-u') === '039/002.html');
await sleep(500);
check('article: title in topbar', (await page.locator('#topTitle').textContent()).includes('戒色初期到突破百天'));
check('article: meta has book', (await page.locator('#readMeta').textContent()).includes('开始行动戒色文集'));
check('article: meta has chars', /\d+ 字/.test(await page.locator('#readMeta').textContent()));
check('article: title paragraph styled', await page.locator('#articleBody p.jx-article-title').count() === 1);
check('article: prev href', (await page.getAttribute('#btnPrev', 'href')) === '../039/001.html', await page.getAttribute('#btnPrev', 'href'));
check('article: next href', (await page.getAttribute('#btnNext', 'href')) === '../039/003.html', await page.getAttribute('#btnNext', 'href'));
check('article: toc href', (await page.getAttribute('#btnToc', 'href')) === '../../index.html#Gallery039');
check('article: no horizontal overflow', await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
await shot('05-article-top');
const prog0 = await page.evaluate(() => JX.getProgress('039/002.html'));
check('article: progress record created', !!prog0, JSON.stringify(prog0));

await page.evaluate(() => window.scrollTo(0, 900));
await sleep(1400);
const st1 = await page.evaluate(() => ({
  p: JX.getProgress('039/002.html').p,
  y: JX.getProgress('039/002.html').y,
  sy: window.pageYOffset,
  bar: document.getElementById('progressBar').style.width,
  state: document.getElementById('readState').textContent,
  top: document.getElementById('btnTop').className,
}));
check('scroll: progress p in (0.02,0.98)', st1.p > 0.02 && st1.p < 0.98, JSON.stringify(st1));
check('scroll: progress bar > 0', parseFloat(st1.bar) > 2, st1.bar);
check('scroll: read state text', st1.state.indexOf('已读') === 0, st1.state);
check('scroll: to-top shown', st1.top.includes('is-show'));
await shot('06-article-scrolled');

// bookmarks feature removed (v1.2)
check('bookmarks removed: no top bookmark button', await page.locator('#btnBm').count() === 0);
check('bookmarks removed: no end bookmark button', await page.locator('#endBmBtn').count() === 0);
check('bookmarks removed: no bookmark API', await page.evaluate(() => typeof JX.bookmarkList === 'undefined' && typeof JX.toggleBookmark === 'undefined'));
check('notes button shown with no notes', await page.locator('#btnNotes').count() === 1 && await page.evaluate(() => document.querySelector('#noteBadge').hidden));

// back -> gallery -> home
await page.click('#btnBack');
await page.waitForSelector('#galleryView:not([hidden])');
check('back: returns to gallery', await page.locator('#galleryView:not([hidden])').count() === 1);
await page.click('#btnGalleryBack');
await page.waitForSelector('#homeView:not([hidden])');
await sleep(300);
check('home: hero visible after reading', await page.locator('#hero').isVisible());
check('home: hero title', (await page.locator('#heroTitle').textContent()).includes('戒色初期到突破百天'));
check('home: hero link resume', (await page.getAttribute('#heroBtn', 'href')).includes('?resume=1'));
check('home: three shortcuts', (await page.locator('.jx-shortcut').count()) === 3);
check('home: no bookmark shortcut', (await page.locator('#scBookmarkMeta').count()) === 0);
check('home: history shortcut meta', (await page.locator('#scHistoryMeta').textContent()) === '1 条记录');
check('home: notes shortcut meta empty', (await page.locator('#scNoteMeta').textContent()) === '暂无笔记');
check('home: book card in-progress label', (await page.locator('#bookGrid a[href="#Gallery039"]').textContent()).includes('在读'));
await shot('08-home-hero');

// resume
await page.click('#heroBtn');
await page.waitForFunction(() => document.body.getAttribute('data-u') === '039/002.html');
await sleep(900);
const resumed = await page.evaluate(() => ({ y: window.pageYOffset, p: JX.getProgress('039/002.html').p }));
check('resume: scroll restored', resumed.y > 500, JSON.stringify(resumed));
check('resume: no bookmark button', await page.locator('#btnBm').count() === 0);

// ---------- search ----------
await page.goto(BASE + 'html/search.html');
await page.waitForSelector('#searchInput');
await sleep(300);
check('search: hot chips shown', await page.locator('#hotChips .jx-chip').count() > 0);
await page.fill('#searchInput', '断念');
await page.waitForSelector('#resultList .jx-result', { timeout: 15000 });
await sleep(500);
const nRes = await page.locator('#resultList .jx-result').count();
check('search: results found', nRes > 0, 'n=' + nRes);
check('search: summary text', (await page.locator('#searchSummary').textContent()).includes('断念'));
await shot('09-search');
await page.click('#resultList .jx-result >> nth=0');
await page.waitForSelector('#articleBody');
await page.waitForFunction(() => /[?&]q=/.test(location.search));
await sleep(800);
const hl = await page.evaluate(() => ({
  marks: document.querySelectorAll('#articleBody mark.jx-mark').length,
  first: !!document.querySelector('#articleBody mark.jx-mark--first'),
  y: window.pageYOffset,
  u: document.body.getAttribute('data-u'),
}));
check('search->article: marks highlighted', hl.marks > 0, JSON.stringify(hl));
check('search->article: first mark', hl.first);
check('search->article: scrolled to match', hl.y > 0, 'y=' + hl.y);
await shot('10-article-highlight');

// ---------- records & notes page ----------
await page.goto(BASE + 'html/bookmarks.html#history');
await page.waitForSelector('#histList');
await sleep(300);
check('records page: two tabs', (await page.locator('.jx-tabs .jx-tab').count()) === 2);
check('records page: no bookmark tab', (await page.locator('[data-bm-tab="bookmarks"]').count()) === 0);
check('records page: history tab active', await page.evaluate(() => document.querySelector('[data-bm-tab="history"]').classList.contains('is-on') && !document.querySelector('#histPanel').hidden));
const histN = await page.locator('#histList .jx-bm').count();
check('history: entries >= 2', histN >= 2, 'n=' + histN);
check('history: clear button visible', await page.locator('#clearHistory').isVisible());
await shot('11-history');
await page.click('#clearHistory');
check('history: two-step arm', (await page.locator('#clearHistory').textContent()) === '再点一次确认清空');
await page.click('#clearHistory');
await sleep(300);
check('history: cleared', await page.evaluate(() => JX.progressList().length === 0));
check('history: empty state visible', await page.locator('#histEmpty').isVisible());
await page.click('[data-bm-tab="notes"]');
await sleep(250);
check('notes tab: empty state visible', await page.locator('#noteEmptyPage').isVisible());
await shot('12-notes-empty');

// ---------- persistence & theme on article ----------
await page.evaluate(() => JX.saveSettings({ theme: 'sepia', fontSize: 24, lineHeight: 2.15 }));
await page.goto(BASE + 'html/039/002.html');
await page.waitForSelector('#articleBody');
await sleep(400);
const th = await page.evaluate(() => ({
  theme: document.documentElement.getAttribute('data-theme'),
  size: getComputedStyle(document.querySelector('#articleBody')).fontSize,
  lh: getComputedStyle(document.querySelector('#articleBody')).lineHeight,
  meta: document.querySelector('meta[name="theme-color"]').getAttribute('content'),
}));
check('persist: theme sepia on article', th.theme === 'sepia', JSON.stringify(th));
check('persist: font size 24px', th.size === '24px', th.size);
check('persist: line-height applied', parseFloat(th.lh) > 40, th.lh);
await shot('13-article-sepia');

// reset settings for cleanliness
await page.evaluate(() => JX.saveSettings({ theme: 'day', fontSize: 19, lineHeight: 1.9 }));

// ---------- huge article loads ----------
const big = await ctx.newPage();
const bigErr = [];
big.on('pageerror', e => bigErr.push(e.message));
big.on('console', m => { if (m.type() === 'error') bigErr.push(m.text()); });
const t0 = Date.now();
await big.goto(BASE + 'html/060/054.html', { timeout: 90000 });
await big.waitForSelector('#articleBody', { timeout: 90000 });
await big.waitForFunction(() => document.querySelector('#topTitle').textContent.length > 0, null, { timeout: 90000 });
await sleep(1000);
const bigInfo = await big.evaluate(() => ({
  chars: (document.getElementById('articleBody').textContent || '').length,
  title: document.getElementById('topTitle').textContent,
  p: JX.getProgress('060/054.html') ? JX.getProgress('060/054.html').p : null,
}));
console.log('big article:', JSON.stringify({ ms: Date.now() - t0, ...bigInfo, errors: bigErr }));
check('huge article: loads with title', bigInfo.title.length > 0 && bigInfo.chars > 500000);
check('huge article: no page errors', bigErr.length === 0, bigErr.join(' | '));
await big.close();

// ---------- final error check ----------
check('no page errors', errors.length === 0, errors.join(' | '));

await browser.close();
console.log('\n===== RESULT: ' + (fails.length ? fails.length + ' FAILED' : 'ALL PASSED') + ' =====');
if (fails.length) { console.log(fails.join('\n')); process.exit(1); }

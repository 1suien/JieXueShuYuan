import fs from 'node:fs';
import path from 'node:path';
import { chromium, BASE, SHOTS } from './_env.mjs';

/* v1.4.0 回归：上一篇 / 下一篇 相对链接修复。
   旧代码对“同一本书”的目标不加 `../`，导致 html/004/001.html 点击下一篇时
   跳到 html/004/004/002.html（ERR_FILE_NOT_FOUND）。本测试实际点击按钮并验证落地页。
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

async function open(u) {
  await page.goto(url('html/' + u), { waitUntil: 'load' });
  await page.waitForSelector('#articleBody');
  await page.waitForFunction((x) => document.body.getAttribute('data-u') === x, u);
  await sleep(300);
}
async function clickNav(sel) {
  await Promise.all([
    page.waitForNavigation({ waitUntil: 'load', timeout: 10000 }).catch(() => null),
    page.click(sel)
  ]);
  await sleep(350);
}
const bodyU = () => page.evaluate(() => document.body.getAttribute('data-u'));
const hrefOf = (id) => page.getAttribute('#' + id, 'href');

await page.goto(url('index.html'), { waitUntil: 'load' });
await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });

/* ---- 1. 同一本书：下一篇 / 上一篇实际点击 ---- */
await open('004/001.html');
check('004/001: prev href', (await hrefOf('btnPrev')) === '../004/000.html', await hrefOf('btnPrev'));
check('004/001: next href', (await hrefOf('btnNext')) === '../004/002.html', await hrefOf('btnNext'));
const resolve = await page.evaluate(() => {
  const a = document.getElementById('btnNext');
  return new URL(a.getAttribute('href'), location.href).href;
});
check('004/001: next resolves to html/004/002.html', resolve.endsWith('/html/004/002.html'), resolve);
check('004/001: no duplicate book segment', !resolve.includes('/html/004/004/'), resolve);

await clickNav('#btnNext');
check('next click lands 004/002.html', (await bodyU()) === '004/002.html', page.url());
check('next click: not chrome-error', !page.url().startsWith('chrome-error'), page.url());
check('next click: topbar title updated', (await page.locator('#topTitle').textContent()).includes('第1季'));
const metaNext = await page.locator('#readMeta').textContent();
check('next click: meta book stays 戒为良药', metaNext.includes('戒为良药'), metaNext);

await clickNav('#btnPrev');
check('prev click returns 004/001.html', (await bodyU()) === '004/001.html', page.url());
check('prev click: topbar title updated', (await page.locator('#topTitle').textContent()).includes('卷首篇'));

/* ---- 2. 跨书边界：上一本最后一篇 <-> 下一本第一篇 ---- */
await open('004/145.html');
check('004/last: next href cross-book', (await hrefOf('btnNext')) === '../005/000.html', await hrefOf('btnNext'));
await clickNav('#btnNext');
check('cross-book next lands 005/000.html', (await bodyU()) === '005/000.html', page.url());
check('cross-book next: meta book 以戒为师', (await page.locator('#readMeta').textContent()).includes('以戒为师'));
await clickNav('#btnPrev');
check('cross-book prev returns 004/145.html', (await bodyU()) === '004/145.html', page.url());

/* ---- 3. 全书第一篇 / 全书最后一篇 ---- */
await open('001/000.html');
check('global first: prev disabled', (await page.locator('#btnPrev.is-disabled').count()) === 1);
check('global first: next href', (await hrefOf('btnNext')) === '../002/000.html', await hrefOf('btnNext'));
await clickNav('#btnNext');
check('global first next lands 002/000.html', (await bodyU()) === '002/000.html', page.url());

const lastU = await page.evaluate(() => {
  const f = JX.data().flat;
  return { last: f[f.length - 1].u, prev: f[f.length - 2].u };
});
await open(lastU.last);
check('global last: next disabled', (await page.locator('#btnNext.is-disabled').count()) === 1);
check('global last: prev enabled', (await page.locator('#btnPrev.is-disabled').count()) === 0);
await clickNav('#btnPrev');
check('global last prev lands previous article', (await bodyU()) === lastU.prev, page.url());

/* ---- 4. 下一篇带 ?resume=1 时仍能正确跳转并恢复进度 ---- */
await open('004/001.html');
await page.evaluate(() => { JX.setProgress('004/002.html', { p: 0.42, y: 0 }); });
await open('004/001.html');
const nextResume = await hrefOf('btnNext');
check('in-progress next href carries resume', nextResume === '../004/002.html?resume=1', nextResume);
await clickNav('#btnNext');
check('resume next lands 004/002.html?resume=1', page.url().endsWith('/html/004/002.html?resume=1'), page.url());
await page.waitForFunction(() => window.scrollY > 500, null, { timeout: 3000 }).catch(() => null);
const resumed = await page.evaluate(() => ({
  y: window.scrollY,
  p: JX.getProgress('004/002.html').p,
  state: document.getElementById('readState').textContent
}));
check('resume next restores position', resumed.y > 500, JSON.stringify(resumed));
check('resume next shows progress state', /已读/.test(resumed.state), resumed.state);
await page.screenshot({ path: path.join(SHOTS, '70-v14-resume-next.png') });

/* ---- 5. 文章页无横向溢出、无脚本错误 ---- */
const ov = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: window.innerWidth }));
check('article no horizontal overflow', ov.w <= ov.iw + 1, JSON.stringify(ov));
check('no page errors', errors.length === 0, errors.join('; '));

await browser.close();
console.log('\nV14 RESULT: ' + (fail === 0 ? 'ALL PASSED' : 'FAILED') + ' (' + pass + ' passed, ' + fail + ' failed)');
if (fail) { console.log('FAILED: ' + fails.join(' | ')); process.exit(1); }

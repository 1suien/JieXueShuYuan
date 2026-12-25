// v15: update check (launch popup, manual check, dialog, browser fallback,
// session snooze / persistent ignore, launch-once per session, feed fallback, 320px)
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium, BASE, SHOTS } from './_env.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  ok  ' + name); }
  else { failed++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' :: ' + extra)); }
}

function readCoreVersion() {
  const src = fs.readFileSync(fileURLToPath(new URL('../tools/site/core.js', import.meta.url)), 'utf8');
  const m = src.match(/JX\.APP_VERSION\s*=\s*'([^']+)'/);
  return m ? m[1] : '1.6.0-reader';
}
const APP = readCoreVersion();
const NEXT = APP.replace(/(\d+)\.(\d+)\.(\d+)(-reader)?$/, (m, a, b, c, suf) => a + '.' + b + '.' + (Number(c) + 1) + (suf || ''));
const feedHigh = {
  app: 'jxsy-reader',
  version: NEXT,
  tag: 'v' + NEXT,
  date: '2026-12-31',
  size: 50000000,
  notes: ['测试更新说明一：启动即弹更新与当前版本一致。', '测试更新说明二：应用内下载安装。'],
  links: {
    primary: 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    mirror: 'https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    github: 'https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    page: 'https://github.com/1suien/JieXueShuYuan/releases/latest'
  }
};
const feedSame = JSON.parse(JSON.stringify(feedHigh));
feedSame.version = APP;
feedSame.tag = 'v' + APP;
feedSame.notes = ['当前版本。'];

let mode = 'high';
let feedHits = 0;
function makeHandler() {
  return async (route) => {
    feedHits++;
    const url = route.request().url();
    if (mode === 'fail') { await route.abort().catch(() => {}); return; }
    if (mode === 'jsdelivr' && !/cdn\.jsdelivr\.net/.test(url)) { await route.abort().catch(() => {}); return; }
    const body = mode === 'same' ? feedSame : feedHigh;
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      headers: { 'access-control-allow-origin': '*' },
      body: JSON.stringify(body)
    });
  };
}

const browser = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
const errors = [];
try {
  // ================= A. manual update flow (auto is gated off on file://) ==========
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  await ctx.route(/updates\.json/, makeHandler());
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('A:' + String(e)));
  await page.goto(BASE + 'index.html', { waitUntil: 'load' });
  await page.evaluate(() => { try { localStorage.clear(); sessionStorage.clear(); } catch (e) {} });
  await page.reload({ waitUntil: 'load' });
  await sleep(300);
  check('update: API loaded', await page.evaluate((a) => typeof JX.compareVersions === 'function' && JX.APP_VERSION === a, APP));
  check('update: version compare', JSON.stringify(await page.evaluate(([n, a]) => [
    JX.compareVersions(n, a),
    JX.compareVersions('v' + a, a),
    JX.compareVersions('1.5.9-reader', a),
    JX.compareVersions('1.10.0-reader', '1.9.9-reader')
  ], [NEXT, APP])) === '[1,0,-1,1]');
  await sleep(900);
  check('update: auto check gated off outside app path', feedHits === 0, 'hits=' + feedHits);

  // ---- settings entry / switch / manual no-update ---------------------------------
  await page.click('[data-open-settings]');
  await page.waitForSelector('#jxSheetBackdrop.is-show');
  await sleep(200);
  check('update: settings rows exist', await page.locator('[data-update-check]').count() === 1 && await page.locator('[data-update-auto]').count() === 1);
  check('update: app version shown', (await page.locator('[data-app-version]').first().textContent()).trim() === APP);
  check('update: auto switch on by default', await page.getAttribute('[data-update-auto]', 'aria-checked') === 'true');
  check('update: status hidden initially', await page.evaluate(() => { const e = document.getElementById('jxUpdateStatus'); return !!e && e.hidden; }));
  check('update: auto row describes launch check', (await page.locator('.jx-sheet').innerText()).includes('每次进入软件自动检查'));
  check('update: sheet note mentions update check', (await page.locator('.jx-sheet-note').innerText()).includes('自动检查更新'));
  await page.screenshot({ path: path.join(SHOTS, '70-v15-settings-update.png') });

  await page.click('[data-update-auto]'); await sleep(150);
  check('update: auto switch toggles off', await page.getAttribute('[data-update-auto]', 'aria-checked') === 'false' && await page.evaluate(() => JX.getSettings().autoUpdate === false));
  await page.click('[data-update-auto]'); await sleep(150);
  check('update: auto switch toggles on', await page.getAttribute('[data-update-auto]', 'aria-checked') === 'true' && await page.evaluate(() => JX.getSettings().autoUpdate === true));

  mode = 'same';
  let h = feedHits;
  await page.click('[data-update-check]');
  await page.waitForFunction(() => {
    const e = document.getElementById('jxUpdateStatus');
    return e && !e.hidden && /当前已是最新版本/.test(e.textContent);
  }, null, { timeout: 8000 });
  check('update: manual check requests feed', feedHits > h, h + ' -> ' + feedHits);
  check('update: manual no-update status', (await page.locator('#jxUpdateStatus').innerText()).includes('当前已是最新版本'));
  check('update: manual no-update toast', (await page.locator('#jxToast').innerText()).includes('当前已是最新版本'));
  check('update: no dialog on same version', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  check('update: button label restored', (await page.locator('[data-update-label]').textContent()).trim() === '检查更新' && !(await page.locator('[data-update-check]').isDisabled()));

  // ---- manual check with newer version --------------------------------------------
  mode = 'high';
  h = feedHits;
  await page.click('[data-update-check]');
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(250);
  check('update: manual check finds update + dialog', true);
  check('update: manual check requested feed', feedHits > h);
  check('update: settings sheet closed', await page.locator('#jxSheetBackdrop.is-show').count() === 0);
  check('update: dialog title', (await page.locator('#jxUpdateTitle').innerText()).includes('v' + NEXT));
  check('update: dialog notes', (await page.locator('.jx-update-notes').innerText()).includes('测试更新说明一') && (await page.locator('.jx-update-notes').innerText()).includes('测试更新说明二'));
  const metaTxt = await page.locator('.jx-update-meta').innerText();
  check('update: dialog meta', metaTxt.includes('2026-12-31') && metaTxt.includes('47.7 MB'), metaTxt);
  check('update: dialog inline note', (await page.locator('.jx-update-inline').innerText()).includes('应用内下载'));
  const secondary = (await page.locator('.jx-update-secondary .jx-btn').allInnerTexts()).map((s) => s.trim());
  check('update: dialog secondary buttons', JSON.stringify(secondary) === JSON.stringify(['浏览器下载', '稍后提醒', '忽略此版本']), JSON.stringify(secondary));
  check('update: dialog primary button', (await page.locator('#jxUpdateGo').innerText()).includes('立即更新'));
  check('update: scroll locked', await page.evaluate(() => document.documentElement.style.overflow === 'hidden'));
  check('update: dialog aria', await page.getAttribute('#jxUpdateBackdrop', 'aria-hidden') === 'false');
  await page.screenshot({ path: path.join(SHOTS, '71-v15-update-dialog.png') });

  // ---- browser download fallback --------------------------------------------------
  await page.evaluate(() => {
    window.__copied = null; window.__opened = null;
    JX.copyText = function (t) { window.__copied = t; return true; };
    JX._openExternalHook = function (u) { window.__opened = u; };
  });
  await page.click('.jx-update-secondary [data-update-browser]');
  await sleep(300);
  check('update: browser download copies primary link', await page.evaluate(() => window.__copied === 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk'));
  check('update: browser download opens primary link', await page.evaluate(() => window.__opened === 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk'));
  check('update: browser download closes dialog', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  check('update: browser download toast', (await page.locator('#jxToast').innerText()).includes('下载链接已复制'));
  check('update: scroll unlocked', await page.evaluate(() => document.documentElement.style.overflow === ''));

  // ---- snooze is session-only ------------------------------------------------------
  await page.click('[data-open-settings]'); await page.waitForSelector('#jxSheetBackdrop.is-show'); await sleep(150);
  await page.click('[data-update-check]');
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 }); await sleep(200);
  await page.click('.jx-update-secondary [data-update-close]'); await sleep(250);
  check('update: snooze closes dialog', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  const s1 = await page.evaluate(() => ({
    local: JSON.parse(localStorage.getItem('update') || '{}'),
    snooze: sessionStorage.getItem('jx.update.snooze')
  }));
  check('update: snooze kept in sessionStorage only', s1.snooze === NEXT && !('snoozeVersion' in s1.local), JSON.stringify(s1));
  check('update: snooze status', await page.evaluate(() => { const e = document.getElementById('jxUpdateStatus'); return !!e && e.textContent.indexOf('本次使用期间不再自动提醒') >= 0; }));

  // manual check still ignores snooze
  await page.click('[data-open-settings]'); await page.waitForSelector('#jxSheetBackdrop.is-show'); await sleep(150);
  await page.click('[data-update-check]');
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 }); await sleep(200);
  check('update: manual check ignores session snooze', true);

  // ---- ignore persists -------------------------------------------------------------
  await page.click('[data-update-ignore]'); await sleep(250);
  check('update: ignore closes dialog', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  const s2 = await page.evaluate(() => JSON.parse(localStorage.getItem('update') || '{}'));
  check('update: ignore persisted', s2.dismissed === NEXT, JSON.stringify(s2));
  check('update: ignore status', await page.evaluate(() => { const e = document.getElementById('jxUpdateStatus'); return !!e && e.textContent.indexOf('已忽略') >= 0; }));
  // manual check bypasses ignored version
  await page.click('[data-open-settings]'); await page.waitForSelector('#jxSheetBackdrop.is-show'); await sleep(150);
  await page.click('[data-update-check]');
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 }); await sleep(200);
  check('update: manual check bypasses ignored version', true);
  await page.click('.jx-update-secondary [data-update-close]'); await sleep(200);

  // ---- failure: manual reports error -----------------------------------------------
  mode = 'fail';
  await page.click('[data-open-settings]'); await page.waitForSelector('#jxSheetBackdrop.is-show'); await sleep(150);
  await page.click('[data-update-check]');
  await page.waitForFunction(() => {
    const e = document.getElementById('jxUpdateStatus');
    return e && !e.hidden && /检查失败/.test(e.textContent);
  }, null, { timeout: 9000 });
  check('update: manual failure status', true);
  check('update: manual failure toast', (await page.locator('#jxToast').innerText()).includes('检查更新失败'));
  check('update: button reset after failure', !(await page.locator('[data-update-check]').isDisabled()) && (await page.locator('[data-update-label]').textContent()).trim() === '检查更新');
  check('update: no dialog on failure', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);

  // ---- mirror fallback: only jsDelivr responds ------------------------------------
  mode = 'jsdelivr';
  await page.click('[data-update-check]');
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 }); await sleep(200);
  check('update: feed fallback via jsDelivr', true);
  await page.click('.jx-update-secondary [data-update-close]'); await sleep(200);
  check('no page errors (manual flow)', errors.length === 0, errors.join(' | '));

  // ================= B. launch auto-popup / snooze / ignore / launch-once ==========
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  await ctxB.addInitScript(() => { window.JX_UPDATE_TEST = true; });
  await ctxB.route(/updates\.json/, makeHandler());
  const errorsB = [];
  async function openB(file) {
    const p = await ctxB.newPage();
    p.on('pageerror', (e) => errorsB.push(String(e)));
    await p.goto(BASE + file, { waitUntil: 'load' });
    return p;
  }

  mode = 'high';
  h = feedHits;
  const pb = await openB('index.html');
  await pb.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(200);
  check('launch: popup shown immediately on first launch', true);
  check('launch: feed requested', feedHits > h);
  check('launch: dialog title has new version', (await pb.locator('#jxUpdateTitle').innerText()).includes('v' + NEXT));
  check('launch: cached feed saved', await pb.evaluate((n) => { const st = JSON.parse(localStorage.getItem('update') || '{}'); return !!(st.feed && st.feed.version === n); }, NEXT));

  // 稍后提醒 = this launch only
  await pb.click('.jx-update-secondary [data-update-close]'); await sleep(250);
  check('launch: snooze closes popup', await pb.locator('#jxUpdateBackdrop.is-show').count() === 0);
  const snoozeNow = await pb.evaluate(() => sessionStorage.getItem('jx.update.snooze'));
  check('launch: snooze stored for this session', snoozeNow === NEXT);
  h = feedHits;
  await pb.reload({ waitUntil: 'load' }); await sleep(1600);
  check('launch: reload in same session does not re-check', feedHits === h, h + ' -> ' + feedHits);
  check('launch: reload in same session keeps popup closed', await pb.locator('#jxUpdateBackdrop.is-show').count() === 0);

  // next launch = new page/session; snooze must be gone, popup returns
  h = feedHits;
  const pb2 = await openB('index.html');
  await pb2.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(900);
  check('launch: next launch re-checks feed', feedHits > h);
  check('launch: next launch shows popup again', true);
  await pb2.screenshot({ path: path.join(SHOTS, '74-v15-launch-popup.png') });

  // 忽略此版本 persists across launches
  await pb2.click('[data-update-ignore]'); await sleep(250);
  const dismissed = await pb2.evaluate(() => JSON.parse(localStorage.getItem('update') || '{}').dismissed);
  check('launch: ignore persisted', dismissed === NEXT, dismissed);
  h = feedHits;
  const pb3 = await openB('index.html');
  await sleep(1700);
  check('launch: ignored version still checks feed', feedHits > h);
  check('launch: ignored version suppresses popup', await pb3.locator('#jxUpdateBackdrop.is-show').count() === 0);

  // clear ignore; verify each new launch checks again (no 6h throttle)
  await pb3.evaluate(() => { try { localStorage.removeItem('update'); } catch (e) {} });
  mode = 'same';
  h = feedHits;
  const pb4 = await openB('index.html');
  await sleep(1500);
  check('launch: every launch checks feed (no 6h throttle)', feedHits > h, h + ' -> ' + feedHits);
  check('launch: same version no popup', await pb4.locator('#jxUpdateBackdrop.is-show').count() === 0);
  h = feedHits;
  const pb5 = await openB('index.html');
  await sleep(1500);
  check('launch: second fresh launch checks again', feedHits > h, h + ' -> ' + feedHits);

  // auto check happens only once per session/app launch
  mode = 'high';
  await pb5.evaluate(() => { try { localStorage.removeItem('update'); } catch (e) {} });
  h = feedHits;
  const pc = await openB('index.html');
  await pc.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(900);
  const afterLaunch = feedHits;
  check('launch: new launch checks again', afterLaunch > h, h + ' -> ' + afterLaunch);
  await pc.goto(BASE + 'html/039/002.html', { waitUntil: 'load' });
  await sleep(1200);
  check('launch: navigating inside app does not re-check', feedHits === afterLaunch, afterLaunch + ' -> ' + feedHits);

  // auto switch off
  await pc.evaluate(() => { JX.saveSettings({ autoUpdate: false }); try { localStorage.removeItem('update'); } catch (e) {} });
  h = feedHits;
  const pb6 = await openB('index.html');
  await sleep(1600);
  check('launch: auto disabled means no request', feedHits === h, h + ' -> ' + feedHits);
  check('launch: auto disabled no popup', await pb6.locator('#jxUpdateBackdrop.is-show').count() === 0);
  await pb6.evaluate(() => { try { JX.saveSettings({ autoUpdate: true }); } catch (e) {} });

  // auto failure: silent
  await pb6.evaluate(() => { try { localStorage.removeItem('update'); } catch (e) {} });
  mode = 'fail';
  h = feedHits;
  const pb7 = await openB('index.html');
  await sleep(1600);
  check('launch: failure attempted feed', feedHits > h);
  check('launch: failure silent (no popup)', await pb7.locator('#jxUpdateBackdrop.is-show').count() === 0);
  check('launch: failure silent (no toast)', await pb7.locator('#jxToast.is-show').count() === 0);

  // jsDelivr fallback for auto
  await pb7.evaluate(() => { try { localStorage.removeItem('update'); } catch (e) {} });
  mode = 'jsdelivr';
  const pb8 = await openB('index.html');
  await pb8.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 9000 });
  check('launch: feed fallback via jsDelivr', true);
  await pb8.click('.jx-update-secondary [data-update-close]'); await sleep(200);
  check('no page errors (launch flow)', errorsB.length === 0, errorsB.join(' | '));

  // stale jsDelivr (same/old feed) must not beat a fresh primary source
  const ctxS = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  await ctxS.addInitScript(() => { window.JX_UPDATE_TEST = true; });
  let staleHits = 0, primaryHits = 0;
  await ctxS.route(/updates\.json/, async (route) => {
    const url = route.request().url();
    if (/cdn\.jsdelivr\.net/.test(url)) {
      staleHits++;
      await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(feedSame) });
      return;
    }
    primaryHits++;
    await new Promise((r) => setTimeout(r, 220));
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(feedHigh) });
  });
  const ps = await ctxS.newPage();
  const errorsS = [];
  ps.on('pageerror', (e) => errorsS.push(String(e)));
  await ps.goto(BASE + 'index.html', { waitUntil: 'load' });
  await ps.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(200);
  check('launch: stale jsDelivr does not beat fresh primary', (await ps.locator('#jxUpdateTitle').innerText()).includes('v' + NEXT));
  check('launch: primary and fallback both queried', staleHits > 0 && primaryHits >= 2, staleHits + '/' + primaryHits);
  check('no page errors (stale fallback)', errorsS.length === 0, errorsS.join(' | '));
  await ctxS.close();

  // ================= C. 320px layouts ===============================================
  const ctx320 = await browser.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  await ctx320.addInitScript(() => { window.JX_UPDATE_TEST = true; });
  await ctx320.route(/updates\.json/, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(feedHigh) });
  });
  const p320 = await ctx320.newPage();
  const errors320 = [];
  p320.on('pageerror', (e) => errors320.push(String(e)));
  await p320.goto(BASE + 'index.html', { waitUntil: 'load' });
  await p320.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(300);
  check('update: 320 dialog fits viewport', await p320.evaluate(() => {
    const el = document.querySelector('.jx-update'); if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.left >= -0.5 && r.right <= window.innerWidth + 0.5 && r.top >= -0.5;
  }));
  check('update: 320 dialog no horizontal overflow', await p320.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  check('update: 320 secondary buttons on one row', await p320.evaluate(() => {
    const bs = Array.from(document.querySelectorAll('.jx-update-secondary .jx-btn'));
    if (bs.length !== 3) return false;
    const ys = bs.map((b) => Math.round(b.getBoundingClientRect().top));
    return ys.every((y) => Math.abs(y - ys[0]) <= 2);
  }));
  await p320.screenshot({ path: path.join(SHOTS, '72-v15-update-320.png') });
  await p320.click('.jx-update-secondary [data-update-close]'); await sleep(250);
  await p320.click('[data-open-settings]'); await p320.waitForSelector('#jxSheetBackdrop.is-show'); await sleep(250);
  check('update: 320 settings no horizontal overflow', await p320.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
  await p320.screenshot({ path: path.join(SHOTS, '73-v15-settings-320.png') });
  check('no page errors (320)', errors320.length === 0, errors320.join(' | '));

  console.log('\n' + (failed ? 'V15 RESULT: ' + failed + ' FAILED' : 'V15 RESULT: ALL PASSED') + ' (' + passed + ' passed' + (failed ? ', ' + failed + ' failed' : '') + ')');
  await browser.close();
  process.exit(failed ? 1 : 0);
} catch (e) {
  console.error('V15 ERROR:', e && e.stack || e);
  try { await browser.close(); } catch (e2) {}
  process.exit(1);
}

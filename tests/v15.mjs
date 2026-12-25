// v15: update push (settings entry, manual check, auto popup, dismiss/snooze, feed fallback, 320px)
import path from 'node:path';
import { chromium, BASE, SHOTS } from './_env.mjs';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
function check(name, cond, extra) {
  if (cond) { passed++; console.log('  ok  ' + name); }
  else { failed++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' :: ' + extra)); }
}

const feedHigh = {
  app: 'jxsy-reader',
  version: '1.6.0-reader',
  tag: 'v1.6.0-reader',
  date: '2026-12-31',
  size: 50000000,
  notes: ['测试更新说明一：新增真实更新源。', '测试更新说明二：自动弹窗提醒。'],
  links: {
    primary: 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    mirror: 'https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    github: 'https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    page: 'https://github.com/1suien/JieXueShuYuan/releases/latest'
  }
};
const feedSame = JSON.parse(JSON.stringify(feedHigh));
feedSame.version = '1.5.0-reader';
feedSame.tag = 'v1.5.0-reader';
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
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.route(/updates\.json/, makeHandler());

  // ---------- 1. fresh page, auto check must be gated off on file:// ----------------
  await page.goto(BASE + 'index.html', { waitUntil: 'load' });
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  await page.reload({ waitUntil: 'load' });
  await sleep(300);
  check('update: API loaded', await page.evaluate(() => typeof JX.compareVersions === 'function' && JX.APP_VERSION === '1.5.0-reader'));
  check('update: version compare', JSON.stringify(await page.evaluate(() => [
    JX.compareVersions('1.6.0-reader', '1.5.0-reader'),
    JX.compareVersions('v1.5.0-reader', '1.5.0-reader'),
    JX.compareVersions('1.4.9-reader', '1.5.0-reader'),
    JX.compareVersions('1.10.0-reader', '1.9.9-reader')
  ])) === '[1,0,-1,1]');
  await sleep(900);
  check('update: auto check gated off outside app path', feedHits === 0, 'hits=' + feedHits);

  // ---------- 2. settings entry / switch / manual no-update -------------------------
  await page.click('[data-open-settings]');
  await page.waitForSelector('#jxSheetBackdrop.is-show');
  await sleep(200);
  check('update: settings rows exist', await page.locator('[data-update-check]').count() === 1 && await page.locator('[data-update-auto]').count() === 1);
  check('update: app version shown', (await page.locator('[data-app-version]').first().textContent()).trim() === '1.5.0-reader');
  check('update: auto switch on by default', await page.getAttribute('[data-update-auto]', 'aria-checked') === 'true');
  check('update: status hidden initially', await page.evaluate(() => { const e = document.getElementById('jxUpdateStatus'); return !!e && e.hidden; }));
  check('update: sheet note mentions update check', (await page.locator('.jx-sheet-note').innerText()).includes('更新检查'));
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

  // ---------- 3. manual check with newer version -----------------------------------
  mode = 'high';
  h = feedHits;
  await page.click('[data-update-check]');
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(250);
  check('update: manual check finds update + dialog', true);
  check('update: manual check requested feed', feedHits > h);
  check('update: settings sheet closed', await page.locator('#jxSheetBackdrop.is-show').count() === 0);
  check('update: dialog title', (await page.locator('#jxUpdateTitle').innerText()).includes('v1.6.0-reader'));
  check('update: dialog notes', (await page.locator('.jx-update-notes').innerText()).includes('测试更新说明一') && (await page.locator('.jx-update-notes').innerText()).includes('测试更新说明二'));
  const metaTxt = await page.locator('.jx-update-meta').innerText();
  check('update: dialog meta', metaTxt.includes('2026-12-31') && metaTxt.includes('47.7 MB'), metaTxt);
  check('update: dialog link', (await page.locator('#jxUpdateLink').innerText()).trim() === feedHigh.links.primary);
  check('update: scroll locked', await page.evaluate(() => document.documentElement.style.overflow === 'hidden'));
  check('update: dialog aria', await page.getAttribute('#jxUpdateBackdrop', 'aria-hidden') === 'false');
  await page.screenshot({ path: path.join(SHOTS, '71-v15-update-dialog.png') });

  await page.evaluate(() => {
    window.__copied = null; window.__opened = null;
    JX.copyText = function (t) { window.__copied = t; return true; };
    JX._openExternalHook = function (u) { window.__opened = u; };
  });
  await page.click('#jxUpdateGo'); await sleep(250);
  check('update: go copies primary link', await page.evaluate(() => window.__copied === 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk'));
  check('update: go opens primary link', await page.evaluate(() => window.__opened === 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk'));
  check('update: go toast', (await page.locator('#jxToast').innerText()).includes('下载链接已复制'));

  // ---------- 4. snooze / ignore ---------------------------------------------------
  await page.click('.jx-update-secondary [data-update-close]'); await sleep(250);
  check('update: snooze closes dialog', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  const s1 = await page.evaluate(() => JSON.parse(localStorage.getItem('jx:update') || '{}'));
  check('update: snooze persisted', s1.snoozeVersion === '1.6.0-reader' && Number(s1.snoozeUntil) > Date.now());
  check('update: snooze status', await page.evaluate(() => { const e = document.getElementById('jxUpdateStatus'); return !!e && e.textContent.indexOf('已稍后提醒') >= 0; }));
  check('update: scroll unlocked', await page.evaluate(() => document.documentElement.style.overflow === ''));

  await page.click('[data-open-settings]'); await page.waitForSelector('#jxSheetBackdrop.is-show'); await sleep(150);
  await page.click('[data-update-check]');
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 }); await sleep(200);
  check('update: manual check ignores snooze', true);
  await page.click('[data-update-ignore]'); await sleep(250);
  check('update: ignore closes dialog', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  const s2 = await page.evaluate(() => JSON.parse(localStorage.getItem('jx:update') || '{}'));
  check('update: ignore persisted', s2.dismissed === '1.6.0-reader', JSON.stringify(s2));
  check('update: ignore status', await page.evaluate(() => { const e = document.getElementById('jxUpdateStatus'); return !!e && e.textContent.indexOf('已忽略') >= 0; }));

  // ---------- 5. auto check: dismissed version is skipped ---------------------------
  await page.addInitScript(() => { window.JX_UPDATE_TEST = true; });
  await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem('jx:update') || '{}');
    st.lastCheck = 0; delete st.snoozeVersion; delete st.snoozeUntil;
    localStorage.setItem('jx:update', JSON.stringify(st));
  });
  mode = 'high'; h = feedHits;
  await page.reload({ waitUntil: 'load' }); await sleep(1600);
  check('update: auto check runs for dismissed version', feedHits > h, h + ' -> ' + feedHits);
  check('update: auto skips dismissed version', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);

  // ---------- 6. auto popup with a fresh state -------------------------------------
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  mode = 'high'; h = feedHits;
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(200);
  check('update: auto check pops dialog', true);
  check('update: auto check requests feeds', feedHits > h);
  check('update: auto dialog content', (await page.locator('#jxUpdateTitle').innerText()).includes('v1.6.0-reader'));

  // snooze suppresses auto
  await page.click('.jx-update-secondary [data-update-close]'); await sleep(200);
  await page.evaluate(() => {
    const st = JSON.parse(localStorage.getItem('jx:update') || '{}');
    st.lastCheck = 0; delete st.dismissed;
    localStorage.setItem('jx:update', JSON.stringify(st));
  });
  h = feedHits;
  await page.reload({ waitUntil: 'load' }); await sleep(1600);
  check('update: auto respects snooze', await page.locator('#jxUpdateBackdrop.is-show').count() === 0 && feedHits > h, 'hits ' + h + ' -> ' + feedHits);

  // ---------- 7. auto throttle (same version) --------------------------------------
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  mode = 'same'; h = feedHits;
  await page.reload({ waitUntil: 'load' }); await sleep(1500);
  check('update: auto same version no dialog', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  check('update: auto check ran once', feedHits > h, h + ' -> ' + feedHits);
  const hAfter = feedHits;
  await page.reload({ waitUntil: 'load' }); await sleep(1300);
  check('update: auto throttled within 6h', feedHits === hAfter, hAfter + ' -> ' + feedHits);

  // ---------- 8. auto switch off ----------------------------------------------------
  await page.evaluate(() => {
    JX.saveSettings({ autoUpdate: false });
    const st = JSON.parse(localStorage.getItem('jx:update') || '{}');
    st.lastCheck = 0; delete st.snoozeVersion; delete st.snoozeUntil; delete st.dismissed;
    localStorage.setItem('jx:update', JSON.stringify(st));
  });
  mode = 'high'; h = feedHits;
  await page.reload({ waitUntil: 'load' }); await sleep(1500);
  check('update: auto disabled means no request', feedHits === h, h + ' -> ' + feedHits);
  check('update: auto disabled no dialog', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  await page.click('[data-open-settings]'); await page.waitForSelector('#jxSheetBackdrop.is-show'); await sleep(150);
  await page.click('[data-update-check]');
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 }); await sleep(200);
  check('update: manual works with auto off', true);
  await page.click('[data-update-ignore]'); await sleep(200);
  await page.evaluate(() => { try { JX.saveSettings({ autoUpdate: true }); } catch (e) {} });

  // ---------- 9. failure: auto silent, manual reports error ------------------------
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  mode = 'fail'; h = feedHits;
  await page.reload({ waitUntil: 'load' }); await sleep(1500);
  check('update: auto failure attempted feed', feedHits > h);
  check('update: auto failure silent (no dialog)', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  check('update: auto failure silent (no toast)', await page.locator('#jxToast.is-show').count() === 0);
  await page.click('[data-open-settings]'); await page.waitForSelector('#jxSheetBackdrop.is-show'); await sleep(150);
  await page.click('[data-update-check]');
  await page.waitForFunction(() => {
    const e = document.getElementById('jxUpdateStatus');
    return e && !e.hidden && /检查失败/.test(e.textContent);
  }, null, { timeout: 8000 });
  check('update: manual failure status', true);
  check('update: manual failure toast', (await page.locator('#jxToast').innerText()).includes('检查更新失败'));
  check('update: button reset after failure', !(await page.locator('[data-update-check]').isDisabled()) && (await page.locator('[data-update-label]').textContent()).trim() === '检查更新');
  check('update: no dialog on failure', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);

  // ---------- 10. mirror fallback: only jsDelivr responds ---------------------------
  await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
  mode = 'jsdelivr'; h = feedHits;
  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  check('update: feed fallback via jsDelivr', true);
  await page.click('[data-update-ignore]'); await sleep(200);

  check('no page errors (main)', errors.length === 0, errors.join(' | '));

  // ---------- 11. 320px: dialog + settings no overflow ------------------------------
  const ctx320 = await browser.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  const p320 = await ctx320.newPage();
  const errors320 = [];
  p320.on('pageerror', (e) => errors320.push(String(e)));
  await p320.route(/updates\.json/, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(feedHigh) });
  });
  await p320.addInitScript(() => { window.JX_UPDATE_TEST = true; });
  await p320.goto(BASE + 'index.html', { waitUntil: 'load' });
  await p320.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(300);
  check('update: 320 dialog fits viewport', await p320.evaluate(() => {
    const el = document.querySelector('.jx-update'); if (!el) return false;
    const r = el.getBoundingClientRect();
    return r.left >= -0.5 && r.right <= window.innerWidth + 0.5 && r.top >= -0.5;
  }));
  check('update: 320 dialog no horizontal overflow', await p320.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1));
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

// v16: in-app update flow with a mocked native plugin
// (permission guide, download progress, cancel/failure/retry, install, cached reuse, browser fallback, 320px)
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
  sha256: 'a1b2c3d4'.repeat(8),
  notes: ['测试更新说明一：应用内下载与校验。', '测试更新说明二：安装未知应用权限。'],
  links: {
    primary: 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    mirror: 'https://gh-proxy.org/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    github: 'https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk',
    page: 'https://github.com/1suien/JieXueShuYuan/releases/latest'
  }
};

const mockScript = () => {
  window.JX_UPDATE_TEST = true;
  window.__jxMock = {
    permGranted: false,
    permOpened: 0,
    calls: [],
    cached: false,
    downloads: 0,
    cancels: 0,
    installs: [],
    mode: 'normal',
    checkCachedCalls: 0,
    checkPermissionCalls: 0,
    openSettingsCalls: 0,
    lastDownload: null,
    _dlError: null,
    _dlSuccess: null
  };
  window.JX_MOCK_UPDATE_PLUGIN = function (action, args, success, error) {
    var m = window.__jxMock;
    m.calls.push(action);
    args = args || {};
    if (action === 'checkPermission') {
      m.checkPermissionCalls++;
      setTimeout(function () { success({ granted: !!m.permGranted, sdk: 33 }); }, 10);
    } else if (action === 'openInstallSettings') {
      m.openSettingsCalls++;
      setTimeout(function () { success({ opened: true }); }, 10);
    } else if (action === 'checkCached') {
      m.checkCachedCalls++;
      setTimeout(function () {
        if (m.cached) success({ ok: true, path: '/mock/cache/jxsy-update.apk', size: args.size, sha256: args.sha256 });
        else success({ ok: false, reason: 'missing' });
      }, 10);
    } else if (action === 'download') {
      m.downloads++;
      m.lastDownload = args;
      var total = Number(args.size) || 0;
      m._dlSuccess = success;
      m._dlError = error;
      if (m.mode === 'failDownload') {
        setTimeout(function () {
          m._dlSuccess = null; m._dlError = null;
          error('下载失败，请检查网络或改用浏览器下载');
        }, 40);
        return;
      }
      if (m.mode === 'hang') {
        setTimeout(function () {
          success({ phase: 'download', url: args.urls[0], urlIndex: 0, downloaded: Math.round(total * 0.33), total: total, percent: 33 });
        }, 30);
        return;
      }
      setTimeout(function () {
        success({ phase: 'download', url: args.urls[0], urlIndex: 0, downloaded: 0, total: total, percent: 0 });
      }, 5);
      setTimeout(function () {
        success({ phase: 'download', url: args.urls[0], urlIndex: 0, downloaded: Math.round(total * 0.53), total: total, percent: 53 });
      }, 60);
      setTimeout(function () {
        success({ phase: 'download', url: args.urls[1] || args.urls[0], urlIndex: 1, downloaded: total, total: total, percent: 100 });
      }, 1150);
      setTimeout(function () {
        m.cached = true; m._dlSuccess = null; m._dlError = null;
        success({ path: '/mock/cache/jxsy-update.apk', size: total, sha256: args.sha256, version: args.version });
      }, 1350);
    } else if (action === 'cancelDownload') {
      m.cancels++;
      var err = m._dlError;
      m._dlError = null; m._dlSuccess = null;
      if (err) { try { err('cancelled'); } catch (e) {} }
      setTimeout(function () { success({ cancelling: true, cancelled: true }); }, 10);
    } else if (action === 'install') {
      m.installs.push(args.path || '');
      setTimeout(function () {
        if (m.mode === 'needPermission') success({ needPermission: true });
        else success({ started: true, path: args.path || '' });
      }, 10);
    } else {
      setTimeout(function () { error('unknown action: ' + action); }, 10);
    }
  };
};

const browser = await chromium.launch({ args: ['--no-sandbox', '--allow-file-access-from-files'] });
const errors = [];
async function setMock(p, patch) {
  await p.evaluate((patch) => { Object.assign(window.__jxMock, patch); }, patch);
}
async function openDialog(p) {
  if (await p.locator('#jxSheetBackdrop.is-show').count() === 0) {
    await p.click('[data-open-settings]');
    await p.waitForSelector('#jxSheetBackdrop.is-show');
    await sleep(120);
  }
  await p.click('[data-update-check]');
  await p.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(200);
}
const mockFn = () => { window.JX_MOCK_UPDATE_PLUGIN = function () {}; };

try {
  // ================= A. permission -> progress -> ready -> install ==================
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  await ctx.addInitScript(mockScript);
  await ctx.route(/updates\.json/, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(feedHigh) });
  });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('A:' + String(e)));
  await page.goto(BASE + 'index.html', { waitUntil: 'load' });
  await page.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(200);
  check('inapp: launch popup shown', true);
  check('inapp: popup has in-app primary + browser fallback', (await page.locator('#jxUpdateGo').innerText()).includes('立即更新') && await page.locator('.jx-update-secondary [data-update-browser]').count() === 1);
  check('inapp: no legacy linkbox', await page.locator('#jxUpdateLink').count() === 0);

  await page.click('#jxUpdateGo');
  await page.waitForSelector('#jxUpdatePermBackdrop.is-show', { timeout: 5000 });
  await sleep(150);
  check('inapp: permission dialog opens', true);
  check('inapp: permission title', (await page.locator('#jxUpdatePermBackdrop .jx-update-title').innerText()).includes('允许「安装未知应用」'));
  check('inapp: permission steps', (await page.locator('.jx-perm-steps').innerText()).includes('去系统设置') && (await page.locator('.jx-perm-steps').innerText()).includes('自动继续下载'));
  const calls1 = await page.evaluate(() => window.__jxMock.calls.slice());
  check('inapp: checked cache then permission', calls1.includes('checkCached') && calls1.includes('checkPermission'), JSON.stringify(calls1));
  check('inapp: update dialog closed for permission', await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  await page.screenshot({ path: path.join(SHOTS, '81-v16-permission.png') });

  await page.click('#jxUpdatePermGo');
  await sleep(120);
  const hint1 = await page.locator('#jxPermHint').innerText();
  check('inapp: open install settings called', await page.evaluate(() => window.__jxMock.openSettingsCalls) === 1);
  check('inapp: permission hint appears', hint1.includes('已打开系统设置'), hint1);
  await setMock(page, { permGranted: true });
  await page.evaluate(() => { JX.onUpdateResume(); });
  await page.waitForSelector('#jxUpdateSheetBackdrop.is-show #jxDlPct', { timeout: 6000 });
  await page.waitForFunction(() => {
    const e = document.getElementById('jxDlPct');
    return e && e.textContent === '53';
  }, null, { timeout: 6000 });
  await sleep(750);
  check('inapp: download sheet opens after permission granted', true);
  check('inapp: download args', await page.evaluate((n) => {
    const a = window.__jxMock.lastDownload;
    return !!a && a.urls.length === 3 && a.size === 50000000 && a.sha256 === 'a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4a1b2c3d4' && a.version === n;
  }, NEXT));
  check('inapp: progress percent shown', (await page.locator('#jxDlPct').innerText()) === '53');
  check('inapp: progress bar width', await page.evaluate(() => { const b = document.getElementById('jxDlBar'); return b && b.style.width === '53%'; }));
  check('inapp: downloaded/total labels', (await page.locator('#jxDlBytes').innerText()).includes('25.3 MB') && (await page.locator('#jxDlTotal').innerText()) === '47.7 MB');
  check('inapp: current line label', (await page.locator('#jxDlLine').innerText()) === 'gh-proxy.com');
  check('inapp: download sheet title', (await page.locator('#jxUpdateSheetBackdrop .jx-dl-title').innerText()) === '正在下载更新');
  await page.screenshot({ path: path.join(SHOTS, '82-v16-download.png') });

  await page.waitForSelector('#jxUpdateSheetBackdrop.is-show #jxUpdateInstall', { timeout: 6000 });
  await sleep(200);
  check('inapp: ready sheet opens after download', true);
  check('inapp: ready title', (await page.locator('#jxUpdateSheetBackdrop .jx-ready-title').innerText()).includes('更新已下载并校验通过'));
  check('inapp: ready pill', (await page.locator('.jx-ready-pill').innerText()).includes('SHA-256 一致'));
  check('inapp: ready buttons', (await page.locator('#jxUpdateInstall').innerText()).includes('打开安装器') && await page.locator('[data-update-later]').count() === 1);
  check('inapp: download called once', await page.evaluate(() => window.__jxMock.downloads) === 1);
  await page.screenshot({ path: path.join(SHOTS, '83-v16-ready.png') });

  await page.click('#jxUpdateInstall');
  await page.waitForFunction(() => {
    const t = document.getElementById('jxToast');
    return t && /系统安装器/.test(t.textContent);
  }, null, { timeout: 4000 });
  await sleep(200);
  check('inapp: install called with cached path', JSON.stringify(await page.evaluate(() => window.__jxMock.installs)) === JSON.stringify(['/mock/cache/jxsy-update.apk']));
  check('inapp: install closes sheet', await page.locator('#jxUpdateSheetBackdrop.is-show').count() === 0);
  check('inapp: install toast', (await page.locator('#jxToast').innerText()).includes('已打开系统安装器'));

  // cached download can be reused without re-downloading
  await openDialog(page);
  await page.click('#jxUpdateGo');
  await page.waitForSelector('#jxUpdateSheetBackdrop.is-show #jxUpdateInstall', { timeout: 5000 });
  await sleep(200);
  check('inapp: cached package reuses ready sheet', true);
  check('inapp: cached package skips download', await page.evaluate(() => window.__jxMock.downloads) === 1);
  await page.waitForFunction(() => { const t = document.getElementById('jxToast'); return !t || !t.className.includes('is-show'); }, null, { timeout: 5000 });
  await page.click('[data-update-later]');
  await sleep(200);
  check('inapp: later closes ready sheet', await page.locator('#jxUpdateSheetBackdrop.is-show').count() === 0);

  // 暂不更新 in permission dialog
  await setMock(page, { cached: false, permGranted: false });
  await openDialog(page);
  await page.click('#jxUpdateGo');
  await page.waitForSelector('#jxUpdatePermBackdrop.is-show', { timeout: 5000 });
  await sleep(150);
  await page.click('#jxUpdatePermBackdrop [data-update-perm-close]');
  await sleep(250);
  check('inapp: dismiss permission closes it', await page.locator('#jxUpdatePermBackdrop.is-show').count() === 0);
  check('inapp: dismiss permission snoozes session', await page.evaluate(() => sessionStorage.getItem('jx.update.snooze')) === NEXT);
  check('inapp: dismiss permission toast', (await page.locator('#jxToast').innerText()).includes('已暂不更新'));

  // 改用浏览器下载 in permission dialog
  await openDialog(page);
  await page.evaluate(() => {
    window.__copied = null; window.__opened = null;
    JX.copyText = function (t) { window.__copied = t; return true; };
    JX._openExternalHook = function (u) { window.__opened = u; };
  });
  await page.click('#jxUpdateGo');
  await page.waitForSelector('#jxUpdatePermBackdrop.is-show', { timeout: 5000 });
  await sleep(150);
  await page.click('#jxUpdatePermBackdrop [data-update-browser]');
  await sleep(300);
  check('inapp: permission browser fallback copies link', await page.evaluate(() => window.__copied === 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk'));
  check('inapp: permission browser fallback opens browser', await page.evaluate(() => window.__opened === 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk'));
  check('inapp: permission browser fallback closes overlays', await page.locator('#jxUpdatePermBackdrop.is-show').count() === 0 && await page.locator('#jxUpdateSheetBackdrop.is-show').count() === 0);
  check('inapp: permission browser fallback toast', (await page.locator('#jxToast').innerText()).includes('下载链接已复制'));

  // browser fallback when native bridge is unavailable
  await setMock(page, { cached: false, permGranted: false });
  await openDialog(page);
  await page.evaluate(() => { window.JX_MOCK_UPDATE_PLUGIN = false; });
  await page.evaluate(() => { window.__copied = null; window.__opened = null; });
  await page.click('#jxUpdateGo');
  await sleep(300);
  check('inapp: missing plugin falls back to browser', await page.evaluate(() => window.__opened === 'https://gh-proxy.com/https://github.com/1suien/JieXueShuYuan/releases/latest/download/jiexue.apk') && await page.locator('#jxUpdateBackdrop.is-show').count() === 0);
  await page.evaluate(mockFn);
  check('no page errors (main flow)', errors.length === 0, errors.join(' | '));

  // ================= B. download failure / retry / cancel / install permission ======
  const ctxB = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  await ctxB.addInitScript(mockScript);
  await ctxB.route(/updates\.json/, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(feedHigh) });
  });
  const pb = await ctxB.newPage();
  const errorsB = [];
  pb.on('pageerror', (e) => errorsB.push(String(e)));
  await pb.goto(BASE + 'index.html', { waitUntil: 'load' });
  await pb.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(150);
  await setMock(pb, { permGranted: true, mode: 'failDownload' });
  await pb.click('#jxUpdateGo');
  await pb.waitForSelector('#jxUpdateSheetBackdrop.is-show .jx-dl-error', { timeout: 6000 });
  await sleep(200);
  check('inapp: failure sheet shows', true);
  check('inapp: failure sheet title', (await pb.locator('#jxUpdateSheetBackdrop .jx-dl-title').innerText()) === '下载失败');
  check('inapp: failure sheet buttons', await pb.locator('#jxDlRetry').count() === 1 && await pb.locator('#jxUpdateSheetBackdrop [data-update-browser]').count() === 1);
  await pb.screenshot({ path: path.join(SHOTS, '84-v16-download-error.png') });

  await setMock(pb, { mode: 'normal' });
  await pb.click('#jxDlRetry');
  await pb.waitForSelector('#jxUpdateSheetBackdrop.is-show #jxDlPct', { timeout: 5000 });
  check('inapp: retry restarts download', await pb.evaluate(() => window.__jxMock.downloads) === 2);
  await pb.waitForSelector('#jxUpdateSheetBackdrop.is-show #jxUpdateInstall', { timeout: 7000 });
  await sleep(150);
  check('inapp: retry reaches ready', (await pb.locator('.jx-ready-title').innerText()).includes('更新已下载并校验通过'));
  await pb.click('[data-update-later]');
  await sleep(200);

  // cancel a hanging download
  await setMock(pb, { cached: false, permGranted: true, mode: 'hang' });
  await openDialog(pb);
  await pb.click('#jxUpdateGo');
  await pb.waitForSelector('#jxUpdateSheetBackdrop.is-show #jxDlPct', { timeout: 5000 });
  await pb.waitForFunction(() => { const e = document.getElementById('jxDlPct'); return e && e.textContent === '33'; }, null, { timeout: 5000 });
  await sleep(100);
  const beforeCancel = await pb.evaluate(() => window.__jxMock.cancels);
  await pb.click('#jxDlCancel');
  await sleep(300);
  check('inapp: cancel calls native cancel', await pb.evaluate((n) => window.__jxMock.cancels > n, beforeCancel));
  check('inapp: cancel closes sheet', await pb.locator('#jxUpdateSheetBackdrop.is-show').count() === 0);
  check('inapp: cancel toast', (await pb.locator('#jxToast').innerText()).includes('已取消下载'));

  // install needs permission: ready -> install -> permission -> resume -> install
  await setMock(pb, { cached: true, permGranted: true, mode: 'normal' });
  await openDialog(pb);
  await pb.click('#jxUpdateGo');
  await pb.waitForSelector('#jxUpdateSheetBackdrop.is-show #jxUpdateInstall', { timeout: 5000 });
  await sleep(150);
  await setMock(pb, { permGranted: false, mode: 'needPermission' });
  await pb.click('#jxUpdateInstall');
  await pb.waitForSelector('#jxUpdatePermBackdrop.is-show', { timeout: 5000 });
  await sleep(150);
  check('inapp: install permission guide shown', (await pb.locator('#jxUpdatePermBackdrop .jx-update-title').innerText()).includes('允许「安装未知应用」'));
  await pb.click('#jxUpdatePermGo');
  await sleep(120);
  await setMock(pb, { permGranted: true, mode: 'normal' });
  await pb.evaluate(() => { JX.onUpdateResume(); });
  await pb.waitForFunction(() => { const t = document.getElementById('jxToast'); return t && /系统安装器/.test(t.textContent); }, null, { timeout: 5000 });
  await sleep(150);
  check('inapp: install permission resume opens installer', (await pb.evaluate(() => window.__jxMock.installs.length)) === 2);
  check('inapp: permission closed after install', await pb.locator('#jxUpdatePermBackdrop.is-show').count() === 0);
  check('no page errors (failure/cancel flow)', errorsB.length === 0, errorsB.join(' | '));

  // ================= C. 320px layouts ===============================================
  const ctx320 = await browser.newContext({ viewport: { width: 320, height: 640 }, deviceScaleFactor: 2, locale: 'zh-CN' });
  await ctx320.addInitScript(mockScript);
  await ctx320.route(/updates\.json/, async (route) => {
    await route.fulfill({ status: 200, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(feedHigh) });
  });
  const p320 = await ctx320.newPage();
  const errors320 = [];
  p320.on('pageerror', (e) => errors320.push(String(e)));
  await p320.goto(BASE + 'index.html', { waitUntil: 'load' });
  await p320.waitForSelector('#jxUpdateBackdrop.is-show', { timeout: 8000 });
  await sleep(300);
  check('inapp: 320 dialog fits', await p320.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && (() => { const r = document.querySelector('.jx-update').getBoundingClientRect(); return r.left >= -0.5 && r.right <= window.innerWidth + 0.5 && r.top >= -0.5; })()));
  await p320.screenshot({ path: path.join(SHOTS, '85-v16-320-dialog.png') });
  await p320.click('#jxUpdateGo');
  await p320.waitForSelector('#jxUpdatePermBackdrop.is-show', { timeout: 5000 });
  await sleep(250);
  check('inapp: 320 permission fits', await p320.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && (() => { const r = document.querySelector('.jx-update--perm').getBoundingClientRect(); return r.left >= -0.5 && r.right <= window.innerWidth + 0.5 && r.top >= -0.5; })()));
  await p320.screenshot({ path: path.join(SHOTS, '86-v16-320-permission.png') });
  await p320.click('#jxUpdatePermGo');
  await sleep(120);
  await setMock(p320, { permGranted: true });
  await p320.evaluate(() => { JX.onUpdateResume(); });
  await p320.waitForSelector('#jxUpdateSheetBackdrop.is-show #jxDlPct', { timeout: 6000 });
  await p320.waitForFunction(() => { const e = document.getElementById('jxDlPct'); return e && e.textContent === '53'; }, null, { timeout: 6000 });
  await sleep(300);
  check('inapp: 320 download sheet fits', await p320.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && (() => { const r = document.querySelector('.jx-dl-sheet').getBoundingClientRect(); return r.left >= -0.5 && r.right <= window.innerWidth + 0.5; })()));
  await p320.screenshot({ path: path.join(SHOTS, '87-v16-320-download.png') });
  await p320.waitForSelector('#jxUpdateSheetBackdrop.is-show #jxUpdateInstall', { timeout: 6000 });
  await sleep(250);
  check('inapp: 320 ready sheet fits', await p320.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1 && (() => { const r = document.querySelector('.jx-ready-sheet').getBoundingClientRect(); return r.left >= -0.5 && r.right <= window.innerWidth + 0.5; })()));
  await p320.screenshot({ path: path.join(SHOTS, '88-v16-320-ready.png') });
  check('no page errors (320)', errors320.length === 0, errors320.join(' | '));

  console.log('\n' + (failed ? 'V16 RESULT: ' + failed + ' FAILED' : 'V16 RESULT: ALL PASSED') + ' (' + passed + ' passed' + (failed ? ', ' + failed + ' failed' : '') + ')');
  await browser.close();
  process.exit(failed ? 1 : 0);
} catch (e) {
  console.error('V16 ERROR:', e && e.stack || e);
  try { await browser.close(); } catch (e2) {}
  process.exit(1);
}

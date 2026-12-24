import fs from 'node:fs';
import path from 'node:path';
import { chromium, BASE, SHOTS } from './_env.mjs';

/* v1.3.0 新功能测试：
   - 阅读设置里的「备份与恢复」入口
   - 生成备份码（设置 / 进度 / 记录 / 笔记 / 划线）
   - 清空本机数据后从备份码恢复：主题、字号、进度、笔记、高亮
   - 无效备份码被拒绝；恢复需两次确认
   - 320px 下备份面板不横向溢出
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

await page.goto(url('index.html'), { waitUntil: 'load' });
await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => window.JX && document.querySelector('.jx-book'));
await sleep(200);

/* ---- 1. 设置里的备份入口 ---- */
await page.click('[data-open-settings]');
await sleep(250);
check('settings: backup row exists', (await page.locator('[data-open-backup]').count()) === 1);
check('settings: backup button label', (await page.locator('[data-open-backup]').innerText()).includes('备份'));
await page.screenshot({ path: path.join(SHOTS, '60-v13-settings-backup-row.png') });
await page.click('[data-open-backup]');
await sleep(300);
check('backup sheet opens', await page.evaluate(() => document.getElementById('jxBackupBackdrop').classList.contains('is-show')));
check('backup sheet closes settings', await page.evaluate(() => !document.getElementById('jxSheetBackdrop').classList.contains('is-show')));
check('backup sheet title', (await page.textContent('#jxBackupBackdrop .jx-sheet-title')).trim() === '备份与恢复');
check('backup textarea starts empty', (await page.inputValue('#jxBackupText')) === '');
await page.screenshot({ path: path.join(SHOTS, '61-v13-backup-empty.png') });
await page.click('[data-backup-close]');
await sleep(200);
check('backup sheet closes', await page.evaluate(() => !document.getElementById('jxBackupBackdrop').classList.contains('is-show')));

/* ---- 2. 准备一份阅读数据（位置笔记 + 划线 + 设置 + 进度） ---- */
await page.goto(url('html/010/001.html'), { waitUntil: 'load' });
await page.waitForFunction(() => window.JX && document.getElementById('btnNotes'));
await sleep(200);
await page.evaluate(() => {
  const m = document.documentElement.scrollHeight - innerHeight;
  window.scrollTo(0, Math.round(m * 0.3));
});
await sleep(1200);
await page.click('#btnNotes');
await sleep(200);
await page.fill('#noteText', '备份测试笔记：观心断念。');
await page.click('#noteSave');
await sleep(200);
await page.click('#notesClose');
await sleep(200);
const selOk = await page.evaluate(() => {
  const body = document.getElementById('articleBody');
  const ps = Array.from(body.querySelectorAll('p')).filter((p) => !p.classList.contains('jx-article-title') && p.textContent.includes('观心断念'));
  if (!ps.length) return false;
  const p = ps[0];
  p.scrollIntoView({ block: 'center' });
  let node = null;
  const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT, null, false);
  let n;
  while ((n = w.nextNode())) { if (n.nodeValue.indexOf('观心断念') >= 0) { node = n; break; } }
  if (!node) return false;
  const idx = node.nodeValue.indexOf('观心断念');
  const range = document.createRange();
  range.setStart(node, idx);
  range.setEnd(node, idx + 4);
  const s = window.getSelection();
  s.removeAllRanges();
  s.addRange(range);
  document.dispatchEvent(new Event('selectionchange'));
  return true;
});
await sleep(250);
check('seed: selection bar appears', selOk && await page.evaluate(() => !document.getElementById('selBar').hidden));
await page.click('#selBar [data-sel-action="highlight"]');
await sleep(350);
check('seed: one highlight rendered', await page.evaluate(() => document.querySelectorAll('mark.jx-hl').length === 1));
check('seed: two annotations stored', await page.evaluate(() => JX.noteCount('010/001.html') === 2));
await page.evaluate(() => { JX.saveSettings({ theme: 'night', fontSize: 22, lineHeight: 2.15 }); });
await sleep(200);
const before = await page.evaluate(() => ({
  theme: JX.getSettings().theme,
  fontSize: JX.getSettings().fontSize,
  lineHeight: JX.getSettings().lineHeight,
  p: JX.getProgress('010/001.html') ? JX.getProgress('010/001.html').p : null,
  notes: JX.noteList().map((n) => ({ id: n.id, u: n.u, text: n.text, quote: n.quote || '', start: n.start || 0, end: n.end || 0 })),
  last: JX.getLast() && JX.getLast().u
}));
check('seed: notes contain position note and highlight', before.notes.length === 2 && before.notes.some((n) => n.quote === '观心断念') && before.notes.some((n) => n.text === '备份测试笔记：观心断念。'));
check('seed: progress saved', before.p > 0.02 && before.p < 0.98, String(before.p));

/* ---- 3. 生成备份码 ---- */
await page.click('[data-open-settings]');
await sleep(250);
await page.click('[data-open-backup]');
await sleep(300);
await page.click('#jxBackupCreate');
await sleep(300);
const code = await page.inputValue('#jxBackupText');
check('backup: code prefix and length', code.startsWith('JX-BACKUP-1:') && code.length > 500, String(code.length));
const status1 = await page.textContent('#jxBackupStatus');
check('backup: status reports generated', status1.includes('已生成备份') && status1.includes('2 条笔记/划线'), status1);
await page.screenshot({ path: path.join(SHOTS, '62-v13-backup-generated.png') });
await page.click('#jxBackupCopy');
await sleep(300);
check('backup: copy button gives feedback', /复制/.test(await page.textContent('#jxBackupStatus')), await page.textContent('#jxBackupStatus'));
await page.click('[data-backup-close]');
await sleep(200);

/* ---- 4. 清空数据并恢复 ---- */
await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
await page.goto(url('index.html'), { waitUntil: 'load' });
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => window.JX && document.querySelector('.jx-book'));
await sleep(200);
check('cleared: no notes', await page.evaluate(() => JX.noteList().length === 0));
check('cleared: default theme', await page.evaluate(() => JX.getSettings().theme === 'day'));

await page.click('[data-open-settings]');
await sleep(250);
await page.click('[data-open-backup]');
await sleep(300);
await page.fill('#jxBackupText', '这不是备份码');
await page.click('#jxBackupRestore');
await sleep(250);
check('invalid backup: rejected', (await page.textContent('#jxBackupStatus')).includes('备份码无效'));
check('invalid backup: not armed', (await page.textContent('#jxBackupRestore')).trim() === '恢复备份');
await page.fill('#jxBackupText', code);
await page.click('#jxBackupRestore');
await sleep(300);
check('restore: first click arms', (await page.textContent('#jxBackupRestore')).trim() === '确认覆盖并恢复');
check('restore: warning shown', (await page.textContent('#jxBackupStatus')).includes('再点一次确认'));
const nav = page.waitForNavigation({ waitUntil: 'load', timeout: 9000 }).catch(() => null);
await page.click('#jxBackupRestore');
await nav;
await sleep(500);
await page.waitForFunction(() => window.JX && document.querySelector('.jx-book'));
const after = await page.evaluate(() => ({
  theme: JX.getSettings().theme,
  fontSize: JX.getSettings().fontSize,
  lineHeight: JX.getSettings().lineHeight,
  p: JX.getProgress('010/001.html') ? JX.getProgress('010/001.html').p : null,
  notes: JX.noteList().map((n) => ({ id: n.id, u: n.u, text: n.text, quote: n.quote || '', start: n.start || 0, end: n.end || 0 })),
  last: JX.getLast() && JX.getLast().u,
  sheetOpen: !!(document.getElementById('jxBackupBackdrop') && document.getElementById('jxBackupBackdrop').classList.contains('is-show'))
}));
check('restore: theme night', after.theme === 'night');
check('restore: font 22 / line 2.15', after.fontSize === 22 && Math.abs(after.lineHeight - 2.15) < 0.01);
check('restore: annotations count', after.notes.length === before.notes.length);
check('restore: note text & quote', JSON.stringify(after.notes.map((n) => [n.text, n.quote])) === JSON.stringify(before.notes.map((n) => [n.text, n.quote])));
check('restore: progress p', Math.abs((after.p || 0) - before.p) < 0.02, (after.p || 0) + ' vs ' + before.p);
check('restore: last read', after.last === before.last);
check('restore: page reloaded with sheet closed', after.sheetOpen === false);
check('restore: home notes count', (await page.textContent('#scNoteMeta')).includes('2 条笔记'), await page.textContent('#scNoteMeta'));
await page.screenshot({ path: path.join(SHOTS, '63-v13-restored-home.png') });

/* ---- 5. 恢复后文章内高亮与主题 ---- */
await page.goto(url('html/010/001.html?resume=1'), { waitUntil: 'load' });
await page.waitForFunction(() => window.JX && document.getElementById('btnNotes'));
await sleep(500);
check('restored: highlight rendered', await page.evaluate(() => document.querySelectorAll('mark.jx-hl').length === 1));
check('restored: article theme night', await page.evaluate(() => document.documentElement.getAttribute('data-theme') === 'night'));
check('restored: article font 22px', await page.evaluate(() => {
  const b = document.querySelector('.jx-article-body');
  return b && getComputedStyle(b).fontSize === '22px';
}));
await page.click('#btnNotes');
await sleep(250);
check('restored: quote visible in notes list', (await page.textContent('#noteList')).includes('观心断念'));
await page.screenshot({ path: path.join(SHOTS, '64-v13-restored-note.png') });
await page.click('#notesClose');
await sleep(200);

/* ---- 6. 320px 备份面板不溢出 ---- */
await page.setViewportSize({ width: 320, height: 640 });
await page.goto(url('index.html'), { waitUntil: 'load' });
await page.waitForFunction(() => window.JX && document.querySelector('.jx-book'));
await page.click('[data-open-settings]');
await sleep(200);
await page.click('[data-open-backup]');
await sleep(300);
const ov = await page.evaluate(() => ({ w: document.documentElement.scrollWidth, iw: window.innerWidth }));
check('320px: no horizontal overflow with backup sheet', ov.w <= ov.iw, JSON.stringify(ov));
await page.screenshot({ path: path.join(SHOTS, '65-v13-backup-320.png') });
await page.click('[data-backup-close]');
await sleep(150);

check('no page errors', errors.length === 0, errors.join('; '));
await browser.close();
console.log('\nV13 RESULT: ' + (fail === 0 ? 'ALL PASSED' : 'FAILED') + ' (' + pass + ' passed, ' + fail + ' failed)');
if (fail) { console.log('FAILED: ' + fails.join(' | ')); process.exit(1); }

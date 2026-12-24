// Shared environment for the headless browser regression tests.
// Override any value with env vars:
//   JX_WWW=/path/to/work/base/assets/www   JX_SHOTS=/path/to/shots
//   JX_PLAYWRIGHT=playwright               (module specifier or index.mjs path)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const WWW = process.env.JX_WWW || path.join(ROOT, 'work', 'base', 'assets', 'www');
export const BASE = pathToFileURL(WWW.endsWith(path.sep) ? WWW : WWW + path.sep).href;
export const SHOTS = process.env.JX_SHOTS || path.join(HERE, 'shots');
fs.mkdirSync(SHOTS, { recursive: true });

async function loadPlaywright() {
  const specs = [
    process.env.JX_PLAYWRIGHT,
    'playwright',
    '/root/学习软件/tools/browser/node_modules/playwright/index.mjs',
  ].filter(Boolean);
  let lastErr;
  for (const spec of specs) {
    try { return await import(spec); } catch (err) { lastErr = err; }
  }
  throw lastErr;
}

export const chromium = (await loadPlaywright()).chromium;

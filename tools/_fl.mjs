import { createRequire } from 'node:module';
import fs from 'node:fs';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const src = fs.readFileSync('tools/smoke-test.mjs', 'utf8');
const body = src.slice(src.indexOf('const flicker = () => page2.evaluate(') + 'const flicker = () => page2.evaluate('.length, src.indexOf('  const memory = () =>'));
const fn = body.trim().replace(/\);\s*$/, '');
const server = await preview({ preview: { port: 4178, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 800, height: 500 } })).newPage();
try {
  await page.goto('http://localhost:4178/'); await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
  await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
  for (const place of ['town', 'pub']) {
    if (place === 'pub') { await page.evaluate(() => __wl.go('pub')); await page.waitForTimeout(3000); }
    const hits = await page.evaluate(`(${fn})()`);
    const groups = {};
    for (const h of hits) { const k = h.what; (groups[k] ||= []).push(h); }
    console.log('==', place, hits.length);
    for (const [k, v] of Object.entries(groups)) console.log(k, v.length, JSON.stringify(v.slice(0, 3).map((h) => [h.cm2, h.at])));
  }
} finally { await browser.close(); await new Promise((r) => server.httpServer.close(r)); }

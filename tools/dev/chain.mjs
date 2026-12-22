// node chain.mjs <after each: expression> <check files...> : runs checks one after another on one page
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/home/claude/wasteland/tools/x.mjs');
const { preview } = await import('/home/claude/wasteland/node_modules/vite/dist/node/index.js');
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const [probe, ...files] = process.argv.slice(2);
const server = await preview({ root: '/home/claude/wasteland', build: { outDir: process.env.DIST || 'dist' }, preview: { port: 4194, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 620 } })).newPage();
const seen = {}; page.on('pageerror', (e) => { const k = String(e.stack || e).slice(0, 900); seen[k] = (seen[k] || 0) + 1; if (seen[k] === 1) console.log('PAGE ERROR', k); });
try {
  await page.goto('http://localhost:4194/?skipcreator');
  await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
  if (process.env.TRAP) await page.evaluate(fs.readFileSync(process.env.TRAP, 'utf8'));
  for (const f of files) {
    await page.evaluate((off) => { if (off) { window.__frWas = __wl.fireRules.on; __wl.fireRules.on = false; } }, /^(throw|fire|standing)-check/.test(f)); const t = Date.now(); const r = await page.evaluate(fs.readFileSync('/home/claude/wasteland/tools/' + f + '.js', 'utf8'));
    await page.evaluate(() => { if (window.__frWas != null) { __wl.fireRules.on = window.__frWas; window.__frWas = null; } });
    console.log(f, ((Date.now() - t) / 1000).toFixed(0) + 's', r?.stage, r?.error || '', r?.jump ? JSON.stringify(r.jump) : '', JSON.stringify(await page.evaluate(probe)));
  }
} catch (e) { console.log('ERROR', String(e).slice(0, 500)); }
await browser.close(); await server.close();

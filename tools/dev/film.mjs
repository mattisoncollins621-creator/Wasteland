// node film.mjs <setup.js> <out prefix> <every ms> <most stills> [tick.js] : runs setup.js on the built game, then tick.js before each still
// (it places the camera and returns what to print; { over: true } ends it). sheet.py puts the stills side by side.
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/home/claude/wasteland/tools/x.mjs');
const { preview } = await import('/home/claude/wasteland/node_modules/vite/dist/node/index.js');
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const [setup, out, every, max, tickFile] = process.argv.slice(2);
const server = await preview({ root: '/home/claude/wasteland', preview: { port: 4193, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1000, height: 620 } })).newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', e.stack || String(e)));
try {
  await page.goto('http://localhost:4193/?skipcreator');
  await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
  console.log('setup:', JSON.stringify(await page.evaluate(fs.readFileSync(setup, 'utf8'))).slice(0, 9000));
  const tick = tickFile ? fs.readFileSync(tickFile, 'utf8') : '({})';
  let last = '', n = 0, t0 = Date.now();
  while (n < +max && Date.now() - t0 < 480000) {
    const r = await page.evaluate(tick); if (r.over) { console.log('over', ((Date.now() - t0) / 1000).toFixed(0)); break; }
    await page.waitForTimeout(150);
    const f = `${out}-${String(n).padStart(2, '0')}.jpg`; await page.screenshot({ path: f, type: 'jpeg', quality: 80 });
    console.log(n, JSON.stringify(r)); n++;
    await page.waitForTimeout(+every);
  }
  console.log('end:', JSON.stringify(await page.evaluate(() => window.__out2 || null)).slice(0, 2000));
} catch (e) { console.log('ERROR', e.stack || e); }
await browser.close(); await server.close();

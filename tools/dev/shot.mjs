// usage (from the repo folder): node /tmp/rev/s8/shot.mjs <evalFile> <out prefix> : runs the script, then takes a picture of the whole page for each name it returns in `shots` (it is called again as window.__shot(name) before each)
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire('/home/claude/wasteland/tools/x.mjs');
const { preview } = await import(require.resolve('vite').replace(/index\.cjs$/, 'dist/node/index.js')).catch(() => import('/home/claude/wasteland/node_modules/vite/dist/node/index.js'));
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const [evalFile, out] = process.argv.slice(2);
const server = await preview({ root: '/home/claude/wasteland', preview: { port: 4193, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', e.stack || String(e)));
try {
  await page.goto('http://localhost:4193/?skipcreator');
  await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
  const r = await page.evaluate(fs.readFileSync(evalFile, 'utf8'));
  console.log('result:', JSON.stringify(r).slice(0, 1500));
  for (const name of r?.shots || ['a']) {
    await page.evaluate((n) => window.__shot?.(n), name);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}-${name}.jpg`, type: 'jpeg', quality: 82 });
  }
} catch (e) { console.log('ERROR', e.stack || e); }
await browser.close(); await server.close();

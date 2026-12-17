// Screenshots of the town from fixed viewpoints in the built game (dist/), for checking the street layout.
// Usage: npm run build && node tools/street-shots.mjs <out dir>
//   VIEWS='[[name, x, z, look x, look z, pitch, floor y], ...]' to choose views; PLACE=pub to shoot inside the pub.
import { createRequire } from 'node:module';
import { preview } from 'vite';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp/street-shots';
fs.mkdirSync(out, { recursive: true });
// [name, standing at x, z, looking at x, z, pitch]
const VIEWS = process.env.VIEWS ? JSON.parse(process.env.VIEWS) : [
  ['spawn', 0.5, -21, 0.5, 30, -0.05], ['square', 2, -22, -1, -50, 0.02], ['betty', 4, -30, 0, -35, 0.12],
  ['up-street', -1, 22, 0, -30, 0.02], ['harbor', -2, 20, -4, 45, -0.08], ['plant', 6, 19, 22, 32, 0.0],
  ['beach', -28, 20, -34, 34, -0.25], ['grass', -20, -8, -30, -14, -0.3], ['quay', -14, 22, 0, 30, -0.2], ['pub', 2, -10, -11, -16, 0.05], ['store', -3, -11, 11, -16, 0.05],
];
const server = await preview({ preview: { port: 4175, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 960, height: 600 } })).newPage();
page.on('pageerror', (e) => console.error('page error:', String(e)));
page.on('console', (m) => { if (m.type() === 'error') console.error('console:', m.text()); });
try {
  await page.goto('http://localhost:4175/?skipcreator');
  await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
  await page.keyboard.press('Enter'); await page.waitForTimeout(3000);
  if (process.env.PLACE) { await page.evaluate((p) => __wl.go(p), process.env.PLACE); await page.waitForTimeout(3000); }
  // SETUP: a line of code run in the page before the shots, e.g. to put people in beds or chairs.
  if (process.env.SETUP) { await page.evaluate(process.env.SETUP); await page.waitForTimeout(1000); }
  for (const [name, x, z, tx, tz, pitch, y = 0] of VIEWS) {
    await page.evaluate(([x, z, tx, tz, pitch, y]) => {
      __wl.player.enter(__wl.area, [x, y, z], Math.atan2(-(tx - x), -(tz - z)));
      __wl.player.pitch = pitch;
    }, [x, z, tx, tz, pitch, y]);
    await page.waitForTimeout(1500);
    await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 80 });
  }
  console.log(JSON.stringify(await page.evaluate(() => ({ npcs: __wl.area.npcs.length, spots: __wl.area.spots.length, nav: Math.round(__wl.area.navMs), info: __wl.renderer?.info?.render }))));
} finally { await browser.close(); await new Promise((r) => server.httpServer.close(r)); }

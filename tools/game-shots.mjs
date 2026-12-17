// Screenshots of people at their spots in the built game (dist/), for checking sitting, sleeping and work poses.
// Usage: npm run build && node tools/game-shots.mjs <out dir> [town|pub ...]   (default: town pub)
import { createRequire } from 'node:module';
import { preview } from 'vite';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const out = process.argv[2] || '/tmp/game-shots';
const places = process.argv.slice(3).length ? process.argv.slice(3) : ['town', 'pub'];
fs.mkdirSync(out, { recursive: true });
const server = await preview({ preview: { port: 4174, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 900, height: 600 } })).newPage();
page.on('pageerror', (e) => console.error('page error:', String(e)));
try {
  await page.goto('http://localhost:4174/?skipcreator');
  await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 90000 });
  await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
  for (const place of places) {
    if (place !== 'town') { await page.evaluate((p) => __wl.go(p), place); await page.waitForTimeout(3000); }
    // People at sit, sleep and work spots, up to three of each.
    const targets = await page.evaluate(() => {
      const t = [];
      for (const type of ['sit', 'sleep', 'work']) {
        __wl.area.npcs.filter((n) => n.state === 'act' && n.spot?.type === type).slice(0, 3).forEach((n, i) => t.push({ type, i, index: __wl.area.npcs.indexOf(n) }));
      }
      return t;
    });
    for (const t of targets) {
      await page.evaluate(({ index, type }) => {
        const n = __wl.area.npcs[index], p = n.obj.position, s = n.spot;
        // stand a couple of metres away, in front of them and to the side, at eye height
        const a = type === 'sleep' ? s.yaw + Math.PI / 2 : s.yaw + 0.9, d = type === 'sleep' ? 1.9 : 2.6;   // beds: from the side
        const cam = [p.x + Math.sin(a) * d, p.y, p.z + Math.cos(a) * d];
        __wl.player.enter(__wl.area, cam, Math.atan2(-(p.x - cam[0]), -(p.z - cam[2])));
        __wl.player.pitch = type === 'sleep' ? -0.65 : -0.35;
      }, t);
      await page.waitForTimeout(1200);
      await page.screenshot({ path: `${out}/${place}-${t.type}-${t.i}.jpg`, type: 'jpeg', quality: 80 });
    }
    console.log(place, targets.map((t) => t.type).join(' '));
  }
} finally { await browser.close(); await server.close(); }

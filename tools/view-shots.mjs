// Screenshots of the built game (dist/) from any camera position, for checking how a place looks.
// Usage: npm run build && node tools/view-shots.mjs <out dir> '<json>'
//   json: { "place": "town", "people": 0, "dusk": false, "size": [1280, 720], "eval": "js run in the page first",
//           "evalFile": "a file of js run in the page (its result is printed; its `frames`, if any, are saved)",
//           "shots": [["name", [camera x, y, z], [look at x, y, z], wait ms before the picture], ...] }
// A shot with the same camera as the one before it only waits and takes the next picture (a sequence in time).
import { createRequire } from 'node:module';
import { preview } from 'vite';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const out = process.argv[2] || '/tmp/view-shots';
const job = JSON.parse(process.argv[3] || '{}');
fs.mkdirSync(out, { recursive: true });
const server = await preview({ preview: { port: 4187, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const [w, h] = job.size || [1280, 720];
const page = await (await browser.newContext({ viewport: { width: w, height: h } })).newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', e.stack || String(e)));
page.on('console', (m) => { if (m.type() === 'error') console.log('CONSOLE', m.text().slice(0, 300)); });
try {
  await page.goto('http://localhost:4187/?skipcreator');
  await page.evaluate(() => localStorage.clear()); await page.reload();
  await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
  await page.keyboard.press('Enter'); await page.waitForTimeout(1200);
  await page.evaluate(async (job) => {
    if (job.place && job.place !== 'town') await __wl.go(job.place);
    if (job.at) await __wl.go(job.place || 'town', job.at);
    if (job.people != null) __wl.area.populate(job.people);
    if (job.dusk) __wl.setTime('dusk');
    document.getElementById('stats').style.display = 'none';
  }, job);
  if (job.eval) console.log('eval:', JSON.stringify(await page.evaluate(job.eval)));
  if (job.evalFile) {
    // A film: a result with `frames` ({ name: a JPEG data URL taken in the page, at the game's own times }) is
    // saved as pictures, since a screenshot from outside stops the game's clock while it is taken.
    const r = await page.evaluate(fs.readFileSync(job.evalFile, 'utf8'));
    if (r && r.frames) { for (const [k, v] of Object.entries(r.frames)) fs.writeFileSync(`${out}/${k}.jpg`, Buffer.from(v.split(',')[1], 'base64')); r.frames = Object.keys(r.frames).length; }
    console.log('evalFile:', JSON.stringify(r, null, 1));
  }
  await page.waitForTimeout(600);
  for (const [name, pos, look, wait = 600, js] of job.shots || []) {
    await page.evaluate(([pos, look]) => __wl.view(pos, look, true), [pos, look]);
    if (js) console.log(name, JSON.stringify(await page.evaluate(js)));
    await page.waitForTimeout(wait);
    await page.screenshot({ path: `${out}/${name}.jpg`, type: 'jpeg', quality: 86 });
    console.log('shot', name);
  }
} finally { await browser.close(); await server.close(); }

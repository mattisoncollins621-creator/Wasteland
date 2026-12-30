// The game stepped by hand, to look at something quickly (D-125): its clock only moves when a script says so, and only
// the pictures asked for are drawn, so a minute of the town takes a few seconds whatever the machine.
// Usage: node tools/dev/step.mjs <script.js> <out folder> [width] [height]       (on the built dist/)
// The script is an async function given T: T.run(seconds, each) steps the game (each(t): called every frame; returning
// true ends it), T.shot(name, [camera x, y, z], [look at x, y, z], fov) draws one picture, T.own(name) one through your
// own eyes; await T.page(name) the whole page as it is seen, what is written over the game with it. What it returns is printed. tools/dev/sheet.py puts the pictures side by side.
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), require = createRequire(root + '/tools/x.mjs');
const { preview } = await import(root + '/node_modules/vite/dist/node/index.js');
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const [script, out, w = 900, h = 600] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const server = await preview({ root, build: { outDir: process.env.DIST || 'dist' }, preview: { port: +(process.env.PORT || 4195), strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: +w, height: +h } })).newPage();
const seen = new Set(); page.on('pageerror', (e) => { const k = String(e.stack || e).slice(0, 700); if (!seen.has(k)) { seen.add(k); console.log('PAGE ERROR', k); } });
page.on('console', (m) => { if (m.type() === 'log' && m.text().startsWith('>') || m.type() === 'error' && !/Failed to load resource/.test(m.text())) console.log(m.text().slice(0, 900)); });
await page.exposeFunction('__snap', (name) => page.screenshot({ path: `${out}/${name}.png` }).then(() => true));
await page.addInitScript(() => {
  const raf = window.requestAnimationFrame.bind(window), real = performance.now.bind(performance); let own = false, now = 0, id = 0; const due = new Map();
  window.requestAnimationFrame = (f) => { if (!own) return raf(() => (own ? due.set(++id, f) : f(real()))); due.set(++id, f); return id; };
  performance.now = () => (own ? now : real());
  window.__own = (ms) => { if (!own) { own = true; now = real(); } now += ms; const L = [...due.values()]; due.clear(); for (const f of L) f(now); };
});
try {
  await page.goto(`http://localhost:${process.env.PORT || 4195}/?skipcreator`);
  await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
  await page.evaluate(() => {
    const g = __wl, R = g.renderer, draw = R.render.bind(R); window.__draw = (s, c) => draw(s, c); let on = false, asked = null;
    R.render = (s, c) => { if (R.getRenderTarget()) { draw(s, c); return; } if (!on) return; draw(s, c); asked = R.domElement.toDataURL('image/jpeg', 0.86); };
    g.hud.menu(false); g.book.close?.(); document.getElementById('stats').style.display = 'none';
    const step = (ms = 1000 / 30) => window.__own(ms);
    const T = window.T = { shots: {}, step,
      run(sec, each) { for (let t = 0; t < sec; t += 1 / 30) { step(); if (each?.(t)) return t; } return sec; },
      picture(name) { on = true; step(1000 / 30); on = false; T.shots[name] = asked; },
      shot(name, pos, look, fov = 50) { const c = g.camera; g.view(pos, look, true); const f = c.fov; c.fov = fov; c.updateProjectionMatrix(); const u = c.updateProjectionMatrix; T.picture(name); c.fov = f; c.updateProjectionMatrix = u; c.updateProjectionMatrix(); g.view(null); },
      own(name) { g.view(null); T.picture(name); }, async page(name) { on = true; step(1000 / 30); on = false; await window.__snap(name); } };
  });
  await page.evaluate(() => window.__own(0)); await page.waitForTimeout(150);      // (the frame already asked of the browser comes in under the new clock)
  const r = await page.evaluate(`(${fs.readFileSync(script, 'utf8').trim().replace(/;$/, '')})(window.T)`);
  console.log(JSON.stringify(r, null, 1)?.slice(0, 12000));
  const shots = await page.evaluate(() => window.T.shots);
  for (const [k, v] of Object.entries(shots)) fs.writeFileSync(`${out}/${k}.jpg`, Buffer.from(v.split(',')[1], 'base64'));
  console.log(Object.keys(shots).length, 'pictures in', out);
} catch (e) { console.log('ERROR', String(e.stack || e).slice(0, 1500)); }
await browser.close(); await server.close();

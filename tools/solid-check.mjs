// Lists everything drawn that the player can walk through, place by place (the solid rule, docs/RULES.md; the check
// itself is src/solidcheck.js and the smoke test runs it too). Run with: npm run build && node tools/solid-check.mjs [place ...]
import { createRequire } from 'node:module';
import { preview } from 'vite';
const require = createRequire(import.meta.url);
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const server = await preview({ preview: { port: 4179, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
page.on('pageerror', (e) => console.log('PAGE ERROR', String(e)));
await page.goto('http://localhost:4179/?skipcreator'); await page.evaluate(() => localStorage.clear()); await page.reload();
await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
await page.keyboard.press('Enter'); await page.waitForTimeout(2500);
const places = process.argv.slice(2).length ? process.argv.slice(2) : ['town', 'pub', 'store', 'house-0'];
for (const id of places) {
  const r = await page.evaluate(async (id) => { await __wl.go(id); __wl.area.populate?.(0); await new Promise((r) => setTimeout(r, 600)); const t = performance.now(); const out = await __wl.solid(); return { ms: Math.round(performance.now() - t), out }; }, id);
  console.log(`== ${id}: ${r.out.length} things, ${r.ms} ms`);
  const detail = process.env.PARTS ? +process.env.PARTS : 0;
  for (const f of r.out.slice(0, 60)) { if (detail) for (const q of f.parts.slice(0, detail)) console.log(`      x ${q[0]}..${q[1]}  y ${q[2]}..${q[3]}  z ${q[4]}..${q[5]}  (${q[6]})`); console.log(`  ${f.name} @ ${f.where} (${f.size.join(' x ')} m): ${f.points} points, ${f.from}-${f.to} m up, e.g. ${f.at}`); }
}
await browser.close(); await server.close();

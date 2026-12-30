// The full test (D-145): every check in tools/checks, each in a browser of its own that starts from the same save, on the
// test's own clock and with the same dice (tools/checks/clock.js), so nothing one check does reaches another and a check
// gives the same answer each time. Two at once. One that fails is run twice more by itself: if it passes both times it
// was a fluke, which is named and does not stop a publish (Matt's card, Dec 26); if not, the test has failed.
// Run with: npm run build && npm test
//   node tools/smoke-test.mjs [names…]   only these (as `gore law`), or `--not law`
//   --seed 7     other dice (the publish always uses 1)       --real   by the wall clock, as in any browser
//   --once       no second look at what failed
//   --workers 1  how many at once                             --shots  the few pictures some of them take, to /tmp/shots
// Frame rates measured here are meaningless (software rendering) - only the Chromebook counts.
import { createRequire } from 'node:module';
import { preview } from 'vite';
import fs from 'node:fs';
import os from 'node:os';
import nodePath from 'node:path';
import { open, onClock, odds } from './checks/page.mjs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }

const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); if (i < 0) return d; const v = argv[i + 1]; argv.splice(i, 2); return v; }, flag = (n) => { const i = argv.indexOf('--' + n); if (i < 0) return false; argv.splice(i, 1); return true; };
const once = flag('once'), seed = +opt('seed', 1), workers = +opt('workers', 2), not = (opt('not', '') || '').split(',').filter(Boolean), allReal = flag('real'), shots = flag('shots'), only = argv.filter((a) => !a.startsWith('-'));
const DIR = new URL('./checks/', import.meta.url), TIMES = nodePath.join(os.tmpdir(), 'wl-times.json');
const NAMES = fs.readdirSync(DIR).filter((f) => f.endsWith('.mjs') && !['page.mjs', 'art.mjs'].includes(f)).map((f) => f.slice(0, -4));
for (const n of [...only, ...not]) if (!NAMES.includes(n)) { console.error(`There is no check called "${n}". They are: ${NAMES.join(' ')}`); process.exit(2); }
const PORT = +(process.env.PORT || 4173), server = await preview({ preview: { port: PORT, strictPort: true }, build: { outDir: process.env.DIST || 'dist' } });
// The clock is held at 9:00 (?hour=9) so every check sees the same light and the same people; the checks of the
// clock itself let it run.
// (`pier`: with one of everything on the pier, as it was before things were sold, D-155: the older checks take what they need from there. What the game is without it is tools/checks/trade.mjs's.)
const url = `http://localhost:${PORT}/?hour=9&pier`, parts = {};
for (const n of NAMES) { const m = await import(new URL(`${n}.mjs`, DIR)); parts[n] = { name: n, run: m.default, opts: m.opts || {} }; }
let times = {}; try { times = JSON.parse(fs.readFileSync(TIMES, 'utf8')); } catch { /* not run here before */ }
const launch = () => chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });

let saves = null;
/** One check, in a browser of its own. Returns what it said: [{ ok, msg }], and how long it took. */
async function one(p, browser) {
  const t0 = Date.now(), said = [], errors = [], real = allReal || !!p.opts.real, SLACK = real ? 2.5 : 1; let page = null, context = null, out;
  const check = (ok, msg) => { said.push({ ok: !!ok, msg }); }, watch = (pg) => { pg.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); pg.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 9).join(' < '))); };
  try {
    if (!p.opts.bare) { page = await open(browser, { seed, real, errors, store: p.opts.first ? null : saves[p.opts.place || 'town'], url: p.opts.first ? null : url, menu: !!p.opts.menu }); context = page.context(); }
    const shot = async (name) => { if (shots && page) { fs.mkdirSync('/tmp/shots', { recursive: true }); await page.screenshot({ path: `/tmp/shots/${name}.jpg`, type: 'jpeg', quality: 80 }); } };
    out = await Promise.race([p.run({ page, page2: page, context, browser, url, check, fs, os, nodePath, SLACK, shots, shot, errors, odds, onClock, watch, real }), new Promise((_, no) => { setTimeout(() => no(new Error('it has not ended after 12 minutes')), 720000).unref(); })]);
    if (page && !p.opts.first) { const d = await page.evaluate(() => window.__wl?.saves?.deaths ?? 0).catch(() => 0), want = p.opts.deaths || 0; if (d !== want) check(false, `the player died ${d} time${d === 1 ? '' : 's'}, not ${want}: death loads the last save, which throws a check that did not mean to die into another game (D-095)`); }
  } catch (e) { check(false, `it ran to its end (${String(e.stack || e).split('\n').slice(0, 4).join(' < ').slice(0, 900)})`); }
  if (errors.length) check(false, `no errors in the browser console: ${errors.length} of them: ${errors.slice(0, 3).map((e) => e.slice(0, 500)).join(' | ')}`);
  await (context || page?.context())?.close().catch(() => {});
  return { said, secs: (Date.now() - t0) / 1000, out };
}
const show = (p, r, again = '') => { console.log(`== ${p.name}${again} (${r.secs.toFixed(0)} s)`); for (const s of r.said) console.log(s.ok ? 'ok  ' : 'FAIL', s.msg); };

const began = Date.now(), done = {}, first = Object.values(parts).find((p) => p.opts.first);
let browser = await launch();
// The first game: a check itself, and the save all the others start from.
{ let r; for (let k = 0; k < 2 && !r?.out; k++) r = await one(first, browser); saves = r.out; if (saves && process.env.KEEP_SAVES) fs.writeFileSync(process.env.KEEP_SAVES, JSON.stringify(saves)); done[first.name] = r; show(first, r); if (!saves) { console.log('exit: no game to test'); await browser.close(); await server.close(); process.exit(1); } }
await browser.close();
const queue = Object.values(parts).filter((p) => p !== first && (!only.length || only.includes(p.name)) && !not.includes(p.name)).sort((a, b) => (times[b.name] ?? 60) - (times[a.name] ?? 60));
await Promise.all(Array.from({ length: Math.max(1, workers) }, async () => { const b = await launch(); for (let p; (p = queue.shift());) { const r = await one(p, b); done[p.name] = r; times[p.name] = r.secs; show(p, r); } await b.close(); }));
fs.writeFileSync(TIMES, JSON.stringify(times));

// A second look at what failed: by itself, twice.
const bad = Object.keys(done).filter((n) => done[n].said.some((s) => !s.ok)), flukes = [], fails = [];
for (const n of once ? [] : bad) {
  const p = parts[n], b = await launch(), again = []; for (let k = 0; k < 2; k++) { const r = await one(p, b); again.push(r); show(p, r, `, again (${k + 1} of 2)`); } await b.close();
  const was = done[n].said.filter((s) => !s.ok).map((s) => s.msg); (again.every((r) => r.said.length && r.said.every((s) => s.ok)) ? flukes : fails).push(...was.map((m) => `${n}: ${m}`));
}
await server.close();
if (once) for (const n of bad) fails.push(...done[n].said.filter((s) => !s.ok).map((s) => `${n}: ${s.msg}`));
const count = Object.values(done).reduce((a, r) => a + r.said.filter((s) => s.ok).length, 0);
console.log(`\n${count} checks passed, in ${Object.keys(done).length} parts and ${((Date.now() - began) / 60000).toFixed(1)} minutes${seed !== 1 ? `, with dice ${seed}` : ''}.`);
for (const m of flukes) console.log('FLUKE', m.slice(0, 700)); for (const m of fails) console.log('FAILED', m.slice(0, 700));
console.log(fails.length ? `The test has failed: ${fails.length}.` : flukes.length ? `Passed, with ${flukes.length} to look into (failed once, then passed twice alone).` : 'Passed.');
process.exit(fails.length ? 1 : 0);

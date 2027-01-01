// A page for a check to use: a browser of its own that knows nothing of the others, the game started from the same save,
// on the test's own clock (tools/checks/clock.js), with the odds the checks were written for. D-145.
import fs from 'node:fs';
import os from 'node:os';
import nodePath from 'node:path';

const CLOCK = fs.readFileSync(new URL('./clock.js', import.meta.url), 'utf8');
const here = new URL('../', import.meta.url), OWN = new Map(fs.readdirSync(here).filter((f) => f.endsWith('-check.js')).map((f) => [fs.readFileSync(new URL(f, here), 'utf8'), f.slice(0, -3)]));

/** Playwright's page, with the game's own time: every wait asked of it is the game's, not the wall's. */
export function onClock(page, { seed = 1, real = false } = {}) {
  const evaluate = page.evaluate.bind(page), until = page.waitForFunction.bind(page), sleep = page.waitForTimeout.bind(page);
  page.boot = async (go, ok) => { await go(); await until(ok, null, { timeout: 120000 }); if (!real) { await until(() => __T.loading === 0, null, { timeout: 60000 }).catch(() => {}); await evaluate((s) => __T.take(s), seed); } };
  page.evaluate = async (what, arg) => {
    const r = await evaluate(({ src, fn, arg }) => __T.run(fn ? (0, eval)(`(${src})`) : () => (0, eval)(src), arg), { src: String(what), fn: typeof what === 'function', arg });
    const n = OWN.get(what); if (n) fs.writeFileSync(nodePath.join(os.tmpdir(), `wl-${n}.json`), JSON.stringify(r ?? null, null, 1)); return r;      // (what each check found is kept, so a fail can be looked into without another run: D-141)
  };
  if (!real) {
    page.waitForTimeout = (ms) => page.evaluate((t) => __T.wait(t), ms);
    page.waitForFunction = async (what, arg = null, { timeout = 30000 } = {}) => { const v = await evaluate(({ src, fn, arg, ms }) => __T.run(() => __T.until(fn ? (0, eval)(`(${src})`) : () => (0, eval)(src), arg, ms).then(Boolean)), { src: String(what), fn: typeof what === 'function', arg, ms: timeout }); if (!v) throw new Error(`it never came true: ${String(what).slice(0, 160)}`); return v; };
  } else page.sleep = sleep;
  return page;
}

/** `store`: what is in the browser's storage as it opens (a save). */
export async function open(browser, { store = null, seed = 1, real = false, errors = [], url, menu = false }) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 }, storageState: store || undefined }); await context.addInitScript(CLOCK);
  const page = onClock(await context.newPage(), { seed, real });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(String(e.stack || e).split('\n').slice(0, 9).join(' < ')));
  if (url) { await page.boot(() => page.goto(url), () => window.__wl && !document.getElementById('menu').classList.contains('hidden')); await odds(page, real); if (!menu) { await page.evaluate(() => { __wl.hud.menu(false); }); await page.waitForTimeout(200); }      // (a few frames, so that the game knows it is being played again)
    }
  return page;
}

/** What the checks were written for, and each of the newer ones turns back on for itself. */
export const odds = (page, real = false) => page.evaluate((real) => {
  // (D-091: a blow that lands can knock the player down, by chance. The checks were written for a player who stays up,
  // so here the dice never floor them; tools/ground-check.js sets its own.)
  // (Nor, D-092, is anyone scared off by the gun in your hand: those checks stand people where they want them.
  // tools/standing-check.js turns it back on for its own part.)
  // (And in a fight nobody joins in or stays to watch unless a check asks for it, D-133: `was` is what the game has.)
  __wl.player.fallRnd = () => 1; __wl.OWN.drawn = 0; const b = __wl.brawl; b.was = { joins: b.BRAWLS.joins, often: b.BRAWLS.watch.often }; b.BRAWLS.joins = 0; b.BRAWLS.watch.often = 0;
  // (And the drifter wants you dead as soon as he sees you, D-155: what he is since he sells things is tools/checks/trade.mjs.)
  __wl.GUNMAN.peace = false; { const n = __wl.area?.npcs.find((m) => m.gunman); if (n) { n.actAnim = 'Pistol_Idle_Loop'; n.sendTo(__wl.NPC.point(n.gunman.home, 'stand', n.gunman.homeYaw), { anim: 'Pistol_Idle_Loop' }); } }
  // (Whoever is shot dead dies there and then, unless a check asks otherwise: D-138.)
  __wl.WOUNDED.odds.shot = __wl.WOUNDED.odds.blade = __wl.WOUNDED.drops = 0; __wl.LAID.odds = 0;
  // (Nobody gets hungry, tired or drunk unless a check asks for it: D-159. tools/checks/condition.mjs turns it on.)
  __wl.condition.on = false; __wl.player.sheet.cond = null;
  // (And whoever saw something tells at once: tools/law-check.js has them wait as they do in play, D-140.)
  __wl.LAW.tells = [0, 0];
  // (A wait in a check. On the wall's clock, D-093: this machine draws two to six frames a second, so it is given at least
  // that long and at least four frames for each second of it, and what must happen "within" so long has 2.5 times that.)
  window.__slack = real ? 2.5 : 1;
  window.__wait = real ? (ms) => (ms < 250 ? new Promise((r) => setTimeout(r, ms)) : (async () => { const t0 = performance.now(), need = ms * 0.004; let f = 0; while (performance.now() - t0 < ms || (f < need && performance.now() - t0 < ms * 4)) { await new Promise((r) => requestAnimationFrame(r)); f++; } })()) : __T.wait;
}, real);

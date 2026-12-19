// How a burn runs, in sums (D-091), and the fire-damage table's rules for it (D-093).
// One place for what a burn costs each second, how fast it spreads and how often a roll puts it out, so that the
// game (src/npc.js, src/main.js) and the tuning (tools/fire-tune.mjs) cannot disagree. Nothing here draws or moves
// anybody: `simulateBurn` plays a burn out on paper, by the same numbers and the same order of events as the game.
import { FIRE, FIRE_DAMAGE_TABLE, FIRE_TUNING } from './fire.js';

/**
 * Alight (D-091; Matt: "it lights them on fire and they try to put it out"; and after playing it: "I would like it to
 * engulf them or slowly start to engulf them if they can't get the fire out. People should run towards the water if
 * they can or try to get it out in other ways"). The fire catches on one part of them and spreads over the rest in
 * FIRE.engulf seconds (src/fire.js) unless it is put out. Someone alight who can run makes for water if there is any
 * within `water` metres of running, and is put out the moment they are `douse` deep in it. With no water near they
 * run about in panic for `panic` seconds, throw themselves down and roll for `roll` seconds (`turns` times right
 * over), which puts it out by chance: `out` is that chance when the fire has only just caught and when it is all
 * over them (in between, in between). While they roll the fire spreads `smother` times as fast. A roll that fails
 * has them up and running again, and down again. Whoever the fire gets all over dies of it, and the body burns on.
 * pace: how fast they run alight (m/s at scale 1); veer: seconds between changes of direction when they have
 * nowhere to run to; thick: how far above the ground the middle of a lying body is (metres at scale 1: they roll
 * about that line, not about the ground). What burning costs in health is FIRE.burn, taken by src/main.js.
 * (With the fire-damage table on, a burn started by something in the table goes by `burnRules` instead: see below.)
 */
export const BURN = { panic: [1.0, 1.8], water: 34, douse: 0.4, roll: [2.0, 2.8], turns: 2, thick: 0.12, out: [0.72, 0.15], smother: 0.3, pace: 4.4, veer: 0.55, caught: 0.03 };

/** The table's rules for a burn started by `source` ('oil_lantern', 'molotov'): its row and its tuning. Null for
 *  anything not in the table: that burn goes by FIRE and BURN alone, as every burn did before the table. */
export function burnRules(source) {
  const row = FIRE_DAMAGE_TABLE[source], T = FIRE_TUNING[source];
  return row && T ? { source, row, heat: T.heat, out: T.out, engulfed: T.engulfed } : null;
}
/** Health a second that burning costs someone the fire has spread `spread` (0..1) over. */
export const burnRate = (spread, R = null, engulfed = false) => FIRE.burn * (FIRE.small + (1 - FIRE.small) * spread) * (R ? R.heat * (engulfed ? R.engulfed.burn : 1) : 1);
/** How much further over someone the fire gets each second (1 is all of them). */
export const spreadRate = (R = null, engulfed = false, rolling = false) => (rolling ? BURN.smother : 1) * (R && engulfed ? R.engulfed.spread : 1) / FIRE.engulf;
/** The chance that a roll on the ground which has just ended has put the fire out. */
export const rollChance = (spread, R = null, engulfed = false) => { const o = R ? R.out : BURN.out; return (o[0] + (o[1] - o[0]) * spread) * (R && engulfed ? R.engulfed.out : 1); };
/** Where the fire stands the moment it catches. */
export const caughtAt = (R = null, engulfed = false) => (R && engulfed ? R.engulfed.start : BURN.caught);
/** Whether the fire being all over someone kills them by itself (the rule before the table; with it, health decides). */
export const fullKills = (R = null) => !R;

/**
 * What the paper burn assumes about the game. Each was measured in the game itself (tools/fire-trials.js sets
 * thousands of people alight there and times them; tools/fire-check.js checks the clips' lengths):
 * fall, rise: seconds of the forward fall and of getting up from it; after: the beat between a roll ending and
 * getting up. start, path: the run to water takes start + distance / (pace x their size x path) seconds (they are
 * out a little before the place they were making for, which is deeper in). health, armour, scale: what townsfolk
 * have (50 + 10 x Endurance of 3 to 7; work clothes or a dock coat; men and women). step: seconds a step of the sum.
 * thrown: what else the thing does when it is thrown at them and breaks on them (src/combat.js thrownStrike):
 * `floored`, how often it knocks them down, so that they roll where they lie at once; `blow`, the health it costs.
 */
export const BURN_MODEL = { fall: 0.85, rise: 1.9, after: 0.3, start: -0.2, path: 0.95, health: [80, 90, 100, 110, 120], armour: [2, 4], scale: [1, 1.68 / 1.8], step: 0.05,
  thrown: { oil_lantern: { floored: 0.13, blow: 5.4 }, molotov: { floored: 0.05, blow: 3.6 } } };

/**
 * One burn, on paper. R: burnRules(source), or null for the rules before the table. engulfed: whether they burn the
 * worse way. water: metres to water they can run to, or null (they can only roll). thrown: whether the thing was
 * thrown at them (it may knock them down, and it hurts), or they were simply set alight. rnd: a dice (0..1).
 * Returns { died, how: 'water' | 'rolled' | 'burned', t: seconds, rolls, lost: the share of their health it cost }.
 */
export function simulateBurn(R, { engulfed = false, water = null, thrown = false } = {}, rnd = Math.random) {
  const M = BURN_MODEL, pick = (a) => a[Math.floor(rnd() * a.length)], between = ([a, b]) => a + (b - a) * rnd();
  const h0 = pick(M.health), a = pick(M.armour), share = 1 - a / (a + 50), scale = pick(M.scale), hit = thrown && R ? M.thrown[R.source] : null;
  let hp = h0 - (hit ? hit.blow * share : 0), spread = caughtAt(R, engulfed), t = 0;
  /** `secs` of burning. False if it killed them. */
  const burn = (secs, rolling = false) => {
    for (let left = secs; left > 1e-9 && hp > 0; left -= M.step) {
      const dt = Math.min(M.step, left);
      hp -= burnRate(spread, R, engulfed) * share * dt; spread = Math.min(1, spread + spreadRate(R, engulfed, rolling) * dt); t += dt;
      if (fullKills(R) && spread >= 1) hp = 0;
    }
    return hp > 0;
  };
  const dead = (rolls = 0) => ({ died: true, how: 'burned', t, rolls, lost: 1 });
  let lying = !!hit && rnd() < hit.floored;
  // (Knocked down by it, they roll where they lie before anything else, water or no water.)
  if (water != null && !lying) return burn(Math.max(0, M.start + water / (BURN.pace * scale * M.path))) ? { died: false, how: 'water', t, rolls: 0, lost: (h0 - hp) / h0 } : dead();
  for (let rolls = 1; ; rolls++) {
    if (!lying && !(burn(between(BURN.panic)) && burn(M.fall))) return dead(rolls - 1);
    lying = false;
    if (!burn(between(BURN.roll), true)) return dead(rolls);
    if (rnd() < rollChance(spread, R, engulfed)) return { died: false, how: 'rolled', t, rolls, lost: (h0 - hp) / h0 };
    if (!burn(M.after + M.rise)) return dead(rolls);
    // (Up again and still alight, with water in reach: this time they run for it.)
    if (water != null) return burn(Math.max(0, M.start + water / (BURN.pace * scale * M.path))) ? { died: false, how: 'water', t, rolls, lost: (h0 - hp) / h0 } : dead(rolls);
  }
}

/** A dice that gives the same throws every time (for the tuning, and the build's check of it). */
export function dice(seed = 1) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

/**
 * How `n` burns started by `source` come out: hit 'direct' (it was thrown at them and broke on them) or 'splash'
 * (which decides how many are engulfed, and whether they took the blow of it), water true (within reach of
 * water: FIRE_TUNING.water) or false (they can only roll). `source` null: the rules before the table. Returns { fatal: the share who died, lost: the share of their health the survivors lost,
 * engulfed: the share who burned the worse way, secs: how long a burn took }.
 */
export function burnOdds(source, hit = 'direct', water = false, n = 20000, seed = 7) {
  const R = source ? burnRules(source) : null, rnd = dice(seed), [w0, w1] = FIRE_TUNING.water;
  let died = 0, lost = 0, eng = 0, secs = 0;
  for (let i = 0; i < n; i++) {
    const engulfed = !!R && rnd() < R.row[hit].engulfed; if (engulfed) eng++;
    const r = simulateBurn(R, { engulfed, water: water ? w0 + (w1 - w0) * rnd() : null, thrown: hit === 'direct' }, rnd);
    if (r.died) died++; else lost += r.lost;
    secs += r.t;
  }
  return { fatal: died / n, lost: died < n ? lost / (n - died) : 1, engulfed: eng / n, secs: secs / n };
}

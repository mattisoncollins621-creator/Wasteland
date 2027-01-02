// Dirt, blood, wet clothes and the cold (phase 4, build 8's second half, D-160; Matt, Dec 21: "You should also need to clean your clothes and bathe or risk having people smell
// you out if you wreak"). You and each thing you wear get dirty on their own, and bloody, and wet. What is on you is in the save beside how fed and rested you are (`memory.cond`);
// what is on your clothes goes with them as marks on their line of the pack (src/items.js): `d` dirt and `g` blood, hundredths in steps of five, and `m` the hour they will be dry.
// What it does to you goes on your sheet with the rest (COND.does, src/condition.js); how it shows on you is `soil` in src/blood.js; the washing itself is src/washing.js.
import { clock } from './clock.js';
import { item, marksOf, stackKey, SLOTS } from './items.js';

/**
 * steps    hundredths a mark goes up by
 * clean    under this much dirt, with no blood on you, you are clean; dirty, filthy: where those begin; bloody: where that does; says: how much blood on a garment is said after its name
 * day      dirt an hour awake puts on [your skin, your clothes]; bed: on your skin, asleep in one; ground: on both, for an hour asleep on the ground
 * run, creep, haul, load  dirt a second of running (sweat), of creeping about (your knees), of dragging somebody, of carrying a crate; fall: being knocked down; sick: having been
 * gets     how much of the dirt each thing you wear takes; stains: how much of the blood; counts: how much of each is seen
 * spill    blood from what you do: a fist that draws it, a club, a blade; gone: times that, for the blow that ends it or takes something off; near: a shot, this near; own: for each point you lose to a
 *          blade, a bullet or teeth; wrap: bandaging somebody; haul: a second of dragging somebody bloody, and the most that gives
 * fades    blood an hour wears off your skin
 * basin    a pump or a washstand: the dirt it takes, and what it can't get under; sea: what is left of the dirt once you have been in it; after: seconds in it until it has done that
 * wet      hours until what you wear is dry; fire: seconds by a fire that dry it; by: metres from one
 * cold     what a second does to how cold you are (0 to 1): in the sea, out of doors in wet clothes; warm: by a fire, indoors, indoors in wet clothes; walk: an hour out of doors in dry ones;
 *          on: where you are chilled from (and you are until none of it is left)
 * night    the hours that sleeping out of doors leaves you chilled
 * smell    metres you are smelled from, filthy; again: seconds until the same person says so again
 * asks     hours back that the watch put the blood on you together with somebody hurt or killed; sees: metres from which they can tell what it is
 */
export const CLEAN = {
  step: 5, clean: 18, dirty: 45, filthy: 80, bloody: 30, says: 20, begin: 24,
  day: [1.25, 1.0], bed: 0.35, ground: 2.2, run: 0.028, creep: 0.035, haul: 0.11, load: 0.022, fall: 6, sick: 7,
  gets: { top: 0.9, bottom: 1.15, armor: 0.8, hat: 0.35, gloves: 0.9 }, stains: { top: 1, bottom: 0.5, armor: 1, hat: 0.1, gloves: 1.2 },
  spill: { fist: 0.7, club: 3, blade: 7.5, gone: 2.2, near: [2.4, 5], own: 0.45, wrap: 16, haul: [0.55, 45] }, fades: 0.8,
  basin: [30, 24], sea: 0.5, after: 2.5, wet: 3, fire: 22, by: 2.7,
  cold: { sea: 1 / 14, damp: 1 / 75, warm: { fire: 1 / 16, in: 1 / 70, damp: 1 / 130 }, walk: 1 / 2.4, on: 0.35 }, night: [19, 8],
  smell: 3.4, again: 40, asks: 18, sees: 9,
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** What is on a garment: { d, g, wet }. */
const read = new Map();      // (each line read once: it is asked for every frame)
export const onCloth = (key) => { let c = read.get(key); if (!c) { const M = marksOf(key); if (read.size > 400) read.clear(); read.set(key, c = { d: +(M.d || 0), g: +(M.g || 0), m: +(M.m || 0) * 60 }); } return { d: c.d, g: c.g, wet: c.m > clock.total }; };
/** What is said after the name of something you can wear: "bloody, damp" (the words, part 17, section 9: blood goes first). */
export const clothWord = (key, W) => { const c = onCloth(key); return [c.g >= CLEAN.says && W[1], c.d >= CLEAN.dirty && W[0], c.wet && W[2]].filter(Boolean).join(', '); };
/** Whether it is something that can be washed. */
export const isCloth = (key) => { const s = item(key).slot; return !!s && s !== 'pack'; };

/**
 * player; S(): what is kept of you (memory.cond); area(); fires(): where there is a fire to stand by here, [[x, y, z], ...]; mutter(which, after): something you say to yourself;
 * shown(): how you look has changed; gore(): whether blood is shown at all; bloodOf(n): whether there is blood on somebody.
 */
export function makeClean({ player, S: state, area, fires = () => [], mutter = () => {}, shown = () => {}, gore = () => true, bloodOf = () => false }) {
  const part = {}; let inSea = 0, dried = 0, wasDown = false, due = 0, was = {};
  const S = () => { const s = state(); s.dirt ??= CLEAN.begin; s.blood ??= 0; s.cold ??= 0; return s; }, sheet = () => player.sheet;
  /** One thing on this line of your pack, marked otherwise. Returns its line now. */
  const mark = (key, m0) => {
    const marks = Object.fromEntries(Object.entries(m0).map(([k, v]) => [k, v || null]));
    const s = sheet(); if (!s?.stack(key)) return key; const to = stackKey(key, marks); if (to === key) return key;
    const on = SLOTS.find((x) => s.gear[x] === key); s.remove(key, 1); s.add(to, 1); if (on) s.gear[on] = to; return to;
  };
  /** More dirt (`d`) or blood (`g`) on what is worn at `slot`. */
  const onto = (slot, w, n) => {
    const key = sheet()?.gear[slot]; if (!key || slot === 'pack' || !(n > 0)) return; const k = slot + w; part[k] = (part[k] || 0) + n; if (part[k] < CLEAN.step) return;
    const up = Math.floor(part[k] / CLEAN.step); part[k] -= up * CLEAN.step; const had = onCloth(key)[w], to = clamp(had + up * CLEAN.step, 0, 100); if (to !== had) { mark(key, { [w]: to }); shown(); }
  };
  const worn = () => SLOTS.filter((s) => s !== 'pack' && sheet()?.gear[s]).map((slot) => ({ slot, key: sheet().gear[slot], ...onCloth(sheet().gear[slot]) }));
  const api = {
    CLEAN, mark, worn, on: true,      // (on: off in the checks of the first half, which are about something else)
    /** What can be seen on you: { top, bottom, hands, skin (your face and hands), under (the rest of you) }, each { d, g } from 0 to 1. (What is over your shirt hides the shirt.) */
    seen() {
      const s = S(), W = Object.fromEntries(worn().map((w) => [w.slot, w])), me = { d: s.dirt / 100, g: s.blood / 100 }, mine = { d: Math.max(0, s.dirt - (s.rinsed || 0)) / 100, g: me.g }, of = (w) => (w ? { d: w.d / 100, g: w.g / 100 } : me);
      const out = { top: of(W.armor || W.top), bottom: of(W.bottom), hands: W.gloves ? of(W.gloves) : mine, skin: mine, under: me }; if (!gore()) for (const k of Object.keys(out)) out[k] = { d: out[k].d, g: 0 }; return out;
    },
    /** How dirty and how bloody you are, all in all, and whether what you wear is wet. */
    now() {
      const s = S(), L = worn().filter((w) => w.slot === 'top' || w.slot === 'bottom' || w.slot === 'armor'), over = L.some((w) => w.slot === 'armor'), out = L.filter((w) => !(over && w.slot === 'top'));
      const d = out.length ? out.reduce((n, w) => n + w.d, 0) / out.length : 0, g = Math.max(0, ...out.map((w) => w.g)); return { dirt: Math.max(s.dirt, d), blood: gore() ? Math.max(s.blood, g) : 0, damp: L.some((w) => w.wet) };
    },
    states() {
      if (!api.on) return [];
      const n = api.now(), out = [], s = S(); if (n.blood >= CLEAN.bloody) out.push('bloody');
      if (n.dirt >= CLEAN.filthy) out.push('filthy'); else if (n.dirt >= CLEAN.dirty) out.push('dirty'); else if (n.dirt <= CLEAN.clean && n.blood < 8) out.push('clean');
      if (s.chilled) out.push('chilled'); return out;
    },
    /** Dirt, on your skin and on what you have on. */
    soil(skin, cloth = skin) { const s = S(); s.dirt = clamp(s.dirt + skin, 0, 100); for (const w of worn()) onto(w.slot, 'd', cloth * CLEAN.gets[w.slot]); },
    /** Blood: on your hands (on your gloves, with any on), and on what you have on. */
    bloody(hands, cloth = hands) {
      if (!gore()) return; const s = S(), gloves = !!sheet()?.gear.gloves; if (!gloves) s.blood = clamp(s.blood + hands, 0, 100); else onto('gloves', 'g', hands);
      const L = worn(), over = L.some((w) => w.slot === 'armor' && w.key); for (const w of L) if (w.slot !== 'gloves') onto(w.slot, 'g', cloth * CLEAN.stains[w.slot] * (over && w.slot === 'top' ? 0.3 : 1)); if (!L.length) s.blood = clamp(s.blood + cloth * 0.5, 0, 100);
    },
    /** What a blow of yours that drew blood leaves on you (src/body.js stain). */
    spill(res) { const K = CLEAN.spill, k = (res.blade ? K.blade : res.weapon ? K.club : K.fist) * (res.finish || res.maimed ? K.gone : 1); api.bloody(k * 0.8, k); },
    /** You have been hurt. how: 'blade' | 'shot' | 'teeth' | 'blow'. */
    hurt(n, how) { api.bloody(n * CLEAN.spill.own * (how === 'blow' ? 0.15 : 0.4), n * CLEAN.spill.own * (how === 'blow' ? 0.25 : 1)); },

    // ---- Washing ----
    /** Your hands and face, at a pump or in a basin: the blood, and some of the dirt. */
    basin() { const s = S(), [off, under] = CLEAN.basin; s.blood = 0; s.dirt = Math.min(s.dirt, Math.max(under, s.dirt - off)); s.rinsed = s.dirt; shown(); },
    /** All of you, in a tub. */
    bath() { const s = S(); s.dirt = 0; s.rinsed = 0; s.blood = 0; s.cold = 0; s.chilled = false; shown(); },
    /** What can be washed: the lines of your pack with dirt or blood on them, what you have on first. */
    dirty() { const on = new Set(Object.values(sheet().gear)); return [...sheet().pack.keys()].filter((k) => { const c = onCloth(k); return isCloth(k) && (c.d > 0 || c.g > 0); }).sort((a, b) => on.has(b) - on.has(a)); },
    /** What a line is with nothing on it. */
    plain: (key) => stackKey(key, { d: null, g: null, m: null }),
    /** One garment clean again, and wet with it if `wet`. */
    washed(key, wet = true) { const n = sheet().stack(key); let to = key; for (let i = 0; i < n; i++) to = mark(key, { d: null, g: null, m: wet ? Math.ceil(clock.total / 60 + CLEAN.wet) : null }); for (const k of ['d', 'g']) for (const s of SLOTS) delete part[s + k]; shown(); return to; },
    /** The sea: the blood comes out of you and of what you have on, and half the dirt; and all of it is wet. */
    sea() {
      const s = S(), until = Math.ceil(clock.total / 60 + CLEAN.wet); s.blood = 0; s.dirt *= CLEAN.sea; s.rinsed = s.dirt; for (const w of worn()) mark(w.key, { g: null, d: Math.round(w.d * CLEAN.sea / CLEAN.step) * CLEAN.step || null, m: until }); shown();
    },

    /** Hours go by (src/condition.js calls it with its own). how: 'up', 'bed' or 'rough'; inside: not out of doors, whatever it was. */
    pass(h, how = 'up', inside = false) {
      if (!api.on) return;
      const s = S(), out = area()?.id === 'town' && !inside, D = CLEAN.day; s.blood = Math.max(0, s.blood - CLEAN.fades * h);
      if (how === 'bed') { s.dirt = Math.min(100, s.dirt + CLEAN.bed * h); s.cold = 0; s.chilled = false; } else if (how === 'rough') { api.soil(CLEAN.ground * h); if (out && h > 1 && night(h)) { s.cold = 1; s.chilled = true; } } else api.soil(D[0] * h, D[1] * h);
      // (Out of doors in dry clothes you warm up as you walk, and indoors sooner: a long wait is long enough either way.)
      if (how === 'up' && !(out && api.now().damp)) s.cold = Math.max(0, s.cold - (out ? CLEAN.cold.walk : 1) * h); if (s.cold <= 0) s.chilled = false;
    },
    /** Each frame of play. Real seconds. (Worked ten times a second.) */
    tick(dt) {
      if (!api.on || (due += dt) < 0.1) return; dt = due; due = 0;
      const s = S(), P = player, C = CLEAN.cold, out = area()?.id === 'town', L = worn(), damp = L.some((w) => w.wet && w.slot !== 'hat' && w.slot !== 'gloves');
      // What you do puts dirt on you.
      if (P.running) api.soil(CLEAN.run * dt, CLEAN.run * 0.5 * dt); if (P.crouched && P.speed > 0.2) api.soil(CLEAN.creep * 0.5 * dt, CLEAN.creep * dt); if (P.held && /^crate/.test(P.held.id) && P.speed > 0.2) api.soil(CLEAN.load * dt);
      if (P.dragging && !P.swimming) { api.soil(CLEAN.haul * dt); const [a, most] = CLEAN.spill.haul; if (bloodOf(P.dragging) && api.now().blood < most) api.bloody(a * 0.7 * dt, a * dt); }
      { const down = !!P.down; if (down && !wasDown) api.soil(CLEAN.fall * 0.6, CLEAN.fall); wasDown = down; }
      // The sea.
      if (P.swimming) { const t = inSea; inSea += dt; if (t < CLEAN.after && inSea >= CLEAN.after) api.sea(); s.cold = Math.min(1, s.cold + C.sea * dt); dried = 0; } else { if (inSea >= CLEAN.after) { const until = Math.ceil(clock.total / 60 + CLEAN.wet); for (const w of worn()) mark(w.key, { m: until }); } inSea = 0; }
      // Cold, and warm again; and a fire dries what you have on.
      const f = P.feet?.() || [P.pos.x, P.pos.y, P.pos.z], fire = !P.swimming && fires().some(([x, y, z]) => Math.abs(y - f[1]) < 2 && Math.hypot(x - f[0], z - f[2]) < CLEAN.by); api.byFire = fire;
      if (!P.swimming) { if (fire) s.cold = Math.max(0, s.cold - C.warm.fire * dt); else if (!out) s.cold = Math.max(0, s.cold - (damp ? C.warm.damp : C.warm.in) * dt); else if (damp) s.cold = Math.min(1, s.cold + C.damp * dt); }
      if (fire && damp) { if ((dried += dt) >= CLEAN.fire) { dried = 0; for (const w of worn()) mark(w.key, { m: null }); } } else dried = Math.max(0, dried - dt * 0.2);
      if (s.cold >= C.on) s.chilled = true; else if (s.cold <= 0) s.chilled = false;
      // (Dry by now: the mark comes off.)
      if ((api.t = (api.t || 0) + dt) > 3) { api.t = 0; for (const k of [...sheet().pack.keys()]) { const m = marksOf(k).m; if (m != null && +m * 60 <= clock.total) for (let i = sheet().stack(k); i > 0; i--) mark(k, { m: null }); } }
      // The first time each of them comes on, you say so.
      const now = api.states(); for (const [k, after] of [['filthy', 1.5], ['bloody', 2], ['chilled', 1.5]]) { const on = now.includes(k); if (on && was[k] === false) mutter(k, after); was[k] = on; }
    },
    clear() { for (const k of Object.keys(part)) delete part[k]; inSea = 0; dried = 0; due = 0; wasDown = false; was = {}; },
  };
  /** Whether any of the last `h` hours were at night. */
  function night(h) { const [a, b] = CLEAN.night; for (let i = 0; i <= h; i++) { const t = ((clock.hour - i) % 24 + 24) % 24; if (t >= a || t < b) return true; } return false; }
  return api;
}

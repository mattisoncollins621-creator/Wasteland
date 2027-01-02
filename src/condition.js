// How you are (phase 4, build 8, D-159; Matt's cards, Dec 21 and Jan 1): fed, rested, and how much you have had to drink. Kingdom Come's way of it: you notice, and it
// never kills you. Nothing drains on the screen: a small picture comes up under your health once something costs you, and the You page says it in words.
// Everything is counted in the game's own hours (one is two and a half minutes of yours), so that waiting, sleeping and a night in the lock-up count too.
// What it does to you is a handful of numbers on your sheet (`sheet.cond`), which src/character.js reads; what the view and your feet do is `player.tipsy`, in src/player.js.
// Dirt, blood, wet clothes and the cold are src/clean.js, the second half (D-160): `condition.clean`, and its states stand here with the rest.
// (Bile, the Gator Gang's drug, comes in phase 5: it goes in here beside `drink`, as a state with hours of its own.)
import { clock } from './clock.js';
import { item, kindOfKey, marksOf, stackKey } from './items.js';
import WORDS from './data/condition.json';
import { PERK } from './perks.js';

export { WORDS as CONDITION_WORDS };
/**
 * fed      0 to 100. hour: what an hour awake takes (asleep, half of it); hungry, well: where you are hungry under, and well fed from; most: over this you have eaten too much, for `over` hours;
 *          begin: a new player's; food: what the whole of each thing puts back; sick: what being sick takes
 * up       hours you have been awake, or owe. tired, worn, nods: where each begins; bed, rough: hours paid back by an hour asleep in a bed, and on the ground; rested: hours that a good night
 *          lasts, after `night` hours of it in a bed
 * drink    counted in beers. tipsy, drunk, sit, out: where each begins for somebody with 5 Endurance (each point over or under moves it by `hardy`); gone: how much of one an hour takes away;
 *          empty: how much more a beer does on an empty stomach; feels: seconds until you feel most of what you have drunk
 * hang     hours a hangover lasts: the least, for each beer over drunk that you had, and the most
 * queasy   hours you are queasy from food that had gone bad; gets: how often it does that to you; sickAt: [least, most] real seconds until you are sick from it, and how often you are at all
 * sickness of drink: you may be sick once from this many beers, with these odds each [seconds]
 * keeps    days until each thing goes bad (what is not here keeps)
 */
export const COND = {
  fed: { hour: 3.5, hungry: 30, well: 75, most: 108, over: 2, begin: 70, sick: 25, food: { stew: 62, eel_pie: 55, loaf: 42, smoked_fish: 34, salted_fish: 30, fresh_fish: 26, beer: 6 } },
  up: { tired: 16, worn: 28, nods: 36, soon: 33, bed: 3.2, rough: 1.6, night: 5, rested: 9, begin: 1 },
  drink: { tipsy: 1.6, drunk: 3.6, sit: 6.3, out: 7, hardy: 0.04, gone: 0.5, empty: 1.3, feels: 9 },
  hang: { least: 4, each: 0.8, most: 8 },
  queasy: { hours: 4, gets: 0.85, at: [25, 50], odds: 0.75 }, sick: { from: 5, odds: 0.6, at: [6, 22] },
  keeps: { fresh_fish: 2, eel_pie: 3, loaf: 4 },
  // What each does to you: stamina (how much you have), breath (how fast it comes back), heals, learns, pace, shake (radians on your aim), speech (on the chance of a check), noise (of your steps),
  // price (times what a thing costs you, and what you are paid is divided by it).
  does: {
    hungry: { stamina: 0.85, heals: 0 }, starved: { stamina: 0.65, heals: 0, breath: 0.85 }, well: { heals: 1.6 }, over: { breath: 0.7, pace: 0.92 }, queasy: { stamina: 0.85, breath: 0.7, heals: 0 },
    rested: { learns: 1.25 }, tired: { breath: 0.72, shake: 0.007 }, worn: { stamina: 0.85, breath: 0.5, shake: 0.016, speech: -0.05 },
    tipsy: { speech: 0.12, shake: 0.006, noise: 1.15 }, drunk: { speech: -0.25, shake: 0.03, noise: 1.5, breath: 0.85 }, hungover: { stamina: 0.9, breath: 0.72, shake: 0.008, speech: -0.05, pace: 0.94 },
    clean: { speech: 0.06, price: 0.95 }, filthy: { speech: -0.15, price: 1.12 }, bloody: { speech: -0.15, price: 1.12 }, chilled: { breath: 0.62 },
  },
  aside: 9,          // real seconds at least from one thing muttered about yourself to the next
  passing: [5.5, 24, 0.5],  // metres from you that somebody says something of it in passing, real seconds from one of those to the next, and how often anybody does at all
};
const PLAIN = { stamina: 1, breath: 1, heals: 1, learns: 1, pace: 1, shake: 0, speech: 0, noise: 1, price: 1 };
/** The order the worst is in, for what people say of you (part 3 of the words: Bloody, Drunk, Filthy, Worn out). */
export const WORST = ['bloody', 'drunk', 'filthy', 'worn'];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), r2 = (v) => Math.round(v * 100) / 100;

/** Whether a line of the pack has gone bad, by the day it was made (its `f` mark). */
export const goneBad = (key, day = clock.day) => { const k = COND.keeps[kindOfKey(key)], f = marksOf(key).f; return !!k && f != null && day - +f >= k; };

/**
 * player; memory(): the save's own; area(); mutter(text): something you say to yourself; sound(kind, vol); playing(): whether the game is going (no menu, no talk);
 * passOut(): you have drunk until you drop; nodOff(): you fall asleep where you stand; beSick(why): up it comes, and whether it could; busy(): something is going on that you would not nod off in; dead(id): whether one of the named is
 */
export function makeCondition({ player, memory, area, mutter, sound = () => {}, playing = () => true, passOut, nodOff, beSick, busy = () => false, dead = () => false, random = () => Math.random() }) {
  let last = null, felt = null, quiet = 0, sickIn = null, hic = 0, yawn = 0, growl = 0, over_ = false; const due = [], was = {};
  const S = () => (memory().cond ??= { fed: COND.fed.begin, up: COND.up.begin, rest: 0, drink: 0, peak: 0, hang: 0, queasy: 0, over: 0, heard: {} });
  const hardy = () => 1 + ((player.sheet?.attributes.endurance ?? 5) - 5) * COND.drink.hardy, at = (k) => COND.drink[k] * hardy();
  const api = {
    COND, WORDS, S, get felt() { return felt ?? S().drink; },
    /** Everything you are just now, by name. */
    states() {
      const s = S(), f = api.felt, out = [];
      if (s.queasy > 0) out.push('queasy'); if (s.over > 0) out.push('over'); if (s.fed < COND.fed.hungry) out.push('hungry'); else if (s.fed >= COND.fed.well && !(s.queasy > 0) && !(s.over > 0)) out.push('well');
      if (s.up >= COND.up.worn) out.push('worn'); else if (s.up >= COND.up.tired) out.push('tired'); else if (s.rest > 0 && !(s.hang > 0)) out.push('rested');
      if (f >= at('drunk')) out.push('drunk'); else if (f >= at('tipsy')) out.push('tipsy'); else if (s.hang > 0) out.push('hungover');
      if (api.clean) out.push(...api.clean.states()); return out;
    },
    is: (k) => api.states().includes(k),
    /** What other people can see of it, the worst first. */
    seen: () => { const L = api.states(); return WORST.filter((k) => L.includes(k)); },
    /** How far gone you are, 0 to 1: nothing, tipsy, drunk, and about to drop. */
    get far() { return clamp((api.felt - at('tipsy') * 0.6) / (at('out') - at('tipsy') * 0.6), 0, 1); },
    /** What it all comes to, on your sheet. */
    put() {
      const M = { ...PLAIN }, jolly = player.sheet?.perk('happyhour'), L = api.states().map((k) => (k === 'hungry' && S().fed < COND.fed.hungry / 4 ? 'starved' : k));
      for (const k of L) { const d = COND.does[k]; if (d) for (let [w, v] of Object.entries(d)) { if (w === 'speech' && k === 'drunk' && jolly) v = COND.does.tipsy.speech; if (w === 'shake' || w === 'speech') M[w] += v; else if (w === 'heals') M[w] = v === 0 || M[w] === 0 ? 0 : M[w] * v; else M[w] *= v; } }
      if (player.sheet) { player.sheet.cond = M; if (player.sheet.stamina > player.sheet.maxStamina) player.sheet.stamina = player.sheet.maxStamina; } return M;
    },
    /** You have bothered somebody: bumped into them, yelled at them, or been sick where they could see (the watch minds that of a drunk: src/watch.js). */
    bother() { api.bothered = clock.total; }, bothered: -1e9,
    /** Hours go by. how: 'up' (awake), 'bed' (asleep in one), 'rough' (asleep on the ground, or in a chair). inside: in the lock-up, which is not out of doors. */
    pass(h, how = 'up', inside = false) {
      if (!(h > 0)) return; const s = S(), asleep = how !== 'up', past = h * (player.sheet?.perk('kitchen') ? PERK.kitchen : 1);      // (Compliments of the Kitchen: a bad head and a bad fish are over sooner)
      s.fed = clamp(s.fed - COND.fed.hour * h * (asleep ? 0.5 : 1), 0, 130); s.queasy = Math.max(0, s.queasy - past); s.over = Math.max(0, s.over - h); s.rest = Math.max(0, s.rest - h);
      if (asleep) { s.up = Math.max(0, s.up - h * (how === 'bed' ? COND.up.bed : COND.up.rough)); if (how === 'bed' && h >= COND.up.night && s.up < 4) { s.rest = COND.up.rested; s.up = 0; } } else s.up = Math.min(COND.up.nods + 2, s.up + h);
      // (What you have drunk wears off; and once it has, or you have slept on it, comes the rest of it.)
      if (s.drink <= 0) s.hang = Math.max(0, s.hang - past);
      s.drink = Math.max(0, s.drink - COND.drink.gone * h); if (asleep && h >= COND.up.night) s.drink = 0;
      if (s.drink < 0.4 && s.peak > 0) { if (s.peak >= at('drunk')) s.hang = Math.min(COND.hang.most, COND.hang.least + (s.peak - at('drunk')) * COND.hang.each); s.peak = 0; s.sick = false; }
      if (s.drink === 0 && asleep) felt = 0; api.clean?.pass(h, how, inside);
    },
    /** A bite of something, or a swallow: `share` of the whole of it. */
    bite(key, share, left = 0) {
      const s = S(), kind = kindOfKey(key), had = s.fed; if (goneBad(key)) { s.fed += (COND.fed.food[kind] || 0) * share * 0.4; if (left <= 0) api.ate(key, true); return; }
      s.fed = Math.min(130, s.fed + (COND.fed.food[kind] || 0) * share); if (s.hang > 0 && kind !== 'beer') s.hang = Math.max(0, s.hang - 2.5 * share);      // (a meal helps)
      if (kind === 'beer') { s.drink += share * (had < COND.fed.hungry ? COND.drink.empty : 1); s.peak = Math.max(s.peak, s.drink); s.hang = 0; }
      else if (s.fed > COND.fed.most) { s.over = COND.fed.over; over_ = true; }
      api.put();
    },
    /** It is down. bad: it had gone off. */
    ate(key, bad = false) {
      const s = S(); if (!bad) { if (over_) { over_ = false; api.mutter('full', 2.2); } return; }
      api.mutter(/fish/.test(kindOfKey(key)) ? 'fish' : 'bad', 2); if (random() >= COND.queasy.gets) return;
      s.queasy = COND.queasy.hours; if (random() < COND.queasy.odds) sickIn = COND.queasy.at[0] + random() * (COND.queasy.at[1] - COND.queasy.at[0]); api.put();
    },
    /** You have been sick: lighter, emptier, and the better for it. */
    wasSick(why) { const s = S(); s.fed = Math.max(4, s.fed - COND.fed.sick); s.queasy = Math.min(s.queasy, 0.6); s.over = 0; if (why === 'drink') { s.drink = Math.max(0, s.drink - 1.6); s.sick = true; } sickIn = null; api.put(); },
    /** Something said to yourself, the first time it fits; then it rests as any joke does (three game days). */
    mutter(k, after = 0) { const t = WORDS.self[k], s = S(); s.heard ??= {}; if (!t || (s.heard[k] != null && clock.total - s.heard[k] < WORDS.rest * 1440 && clock.total >= s.heard[k]) || due.some((d) => d.k === k)) return false; due.push({ k, t: after, late: 12 }); return true; },
    /** What somebody says of how you are, in place of their greeting, or null. (Somebody with lines of their own says those; a line that is resting is not said again until it has.) */
    greeting(n, heard) {
      const L = api.seen(); if (!L.length || n?.kindName || n?.sister) return null; const id = n.person?.id || (n.gunman ? 'drifter' : null), own = WORDS.own[id], k = L[0], out = area()?.id === 'town';
      const list = own ? [(id === 'amos' ? area()?.id !== 'store' : out) && own[`${k}Out`] ? own[`${k}Out`] : own[k]] : id ? [] : (L.length > 1 ? WORDS.several : WORDS.folk[k]).filter((x) => (!x.day || (clock.hour > 6 && clock.hour < 17)) && !(/\bGus\b/.test(x.text) && dead('gus'))).map((x) => x.text);
      const up = list.filter((t) => t && !heard.resting(t)); if (!up.length) return null; const t = up[Math.floor(random() * up.length)]; heard.heard({ text: t }); return t;
    },
    /** What the food in your pack is: whatever has no day on it was got today. */
    dates(sheet = player.sheet) {
      for (const key of [...sheet.pack.keys()]) { const k = kindOfKey(key); if (!COND.keeps[k] || marksOf(key).f != null) continue; const n = sheet.stack(key); sheet.remove(key, n); sheet.add(key, n, { f: clock.day }); }
    },
    /** Start again from what has been saved. */
    clear() { last = null; felt = null; api.bothered = -1e9; due.length = 0; sickIn = null; quiet = 0; player.tipsy = null; for (const k of Object.keys(was)) delete was[k]; api.clean?.clear(); },
    /** The hours that were slept have been counted (`pass`): they are not counted again. */
    caughtUp() { last = clock.total; },
    /** Each frame of play. dt: real seconds. */
    tick(dt) {
      const s = S(), now = clock.total; if (last != null && now > last) api.pass((now - last) / 60); last = now;
      felt = felt == null ? s.drink : felt + (s.drink - felt) * Math.min(1, dt / COND.drink.feels);
      api.put(); const L = api.states(), has = (k) => L.includes(k), P = player; quiet -= dt;
      // The first time each of them comes on, you say so.
      for (const [k, w, t] of [['hungry', 'hungry', 1], ['worn', 'worn', 1.5], ['tipsy', 'tipsy', 2], ['drunk', area()?.id === 'town' ? 'drunk' : 'drunkIn', 1.5], ['hungover', 'after', 3]]) { const on = has(k); if (on && was[k] === false) api.mutter(w, t); was[k] = on; }
      { const heavy = !!P.sheet?.overloaded; if (heavy && was.heavy === false) api.mutter('heavy', 0.6); was.heavy = heavy; }
      for (const d of due) { d.t -= dt; if (d.t < 0) d.late -= dt; } { const i = due.findIndex((d) => d.t <= 0); if (i >= 0 && quiet <= 0 && playing() && !P.eating) { const d = due.splice(i, 1)[0]; if (d.late > 0) { s.heard[d.k] = Math.floor(now); quiet = COND.aside; api.lastSaid = d.k; mutter(WORDS.self[d.k]); } } }
      // What the view and your feet do with it (src/player.js, src/eyes.js).
      const far = api.far, tired = clamp((s.up - COND.up.tired) / (COND.up.nods - COND.up.tired), 0, 1);
      P.tipsy = far > 0.02 ? { k: far, drunk: has('drunk') } : null; P.noisy = P.sheet?.cond?.noise || 1; api.tired = tired;
      if (!playing()) return; api.clean?.tick(dt);
      // Hiccups, a yawn, and your stomach.
      if ((has('tipsy') || has('drunk')) && (hic -= dt) <= 0) { if (hic < 0 && api.hics) { sound('hic', 0.5 + 0.3 * far); P.hiccup?.(); } api.hics = (api.hics || 0) + 1; hic = random() < 0.45 ? 2.2 + random() * 1.5 : 14 + random() * 26; }
      if (s.up >= COND.up.tired && (yawn -= dt) <= 0) { if (api.yawns) { sound('yawn', 0.55); api.yawning = 2.4; } api.yawns = (api.yawns || 0) + 1; yawn = (has('worn') ? 45 : 110) * (0.7 + random() * 0.6); }
      if (api.yawning > 0) api.yawning -= dt;
      if (has('hungry') && (growl -= dt) <= 0) { if (api.growls) sound('stomach', 0.4); api.growls = (api.growls || 0) + 1; growl = (s.fed < 10 ? 40 : 90) * (0.7 + random() * 0.6); }
      // Sick of it: once from drink, as you get to it; or from something that had gone off.
      if (sickIn == null && !s.sick && felt >= COND.sick.from * hardy()) { s.sick = true; if (random() < COND.sick.odds) { sickIn = COND.sick.at[0] + random() * (COND.sick.at[1] - COND.sick.at[0]); api.why = 'drink'; } }
      if (sickIn != null && (sickIn -= dt) <= 0) { const why = s.queasy > 0 ? 'food' : 'drink'; if (beSick(why)) sickIn = null; else sickIn = 1.5; }
      // Too much of it, and too long awake.
      if (P.slump || P.gone || P.sick) return;
      if (felt >= at('sit')) api.mutter('sit', 0);
      if (felt >= at('out') && !busy('drink')) { passOut(); return; }
      if (s.up >= COND.up.soon) api.mutter('nod', 0);
      if (s.up >= COND.up.nods && !busy('sleep')) nodOff();
    },
  };
  return api;
}

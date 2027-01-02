// Wear and mending (phase 4, build B, D-141; the plan is D-139). Matt's cards, Dec 25: "Slowly, and never break", and mended by "a kit, a work bench, or a
// person who specializes" (the Comeaux, in their workshop: phase 5).
//
// How worn a weapon is goes with it as a mark on its line of the pack (src/items.js: `w`, hundredths worn, in steps of five), so it is kept when it is put
// down, stolen or saved, and two of a kind may be worn differently: the better one is the one you fight with. A worn weapon does a little less; it never
// breaks. A mending kit puts part of it right wherever you are, more the better your Repair, and is used up; the workbench on the quay puts all of it right,
// for nothing but the time. Either way your own hands are seen to do it (src/body.js).
import * as THREE from 'three';
import { ARMS } from './arms.js';
import { GUNS, WEAPONS } from './combat.js';
import { GROW, PERK } from './perks.js';
import { inWords, item, kindOfKey, marksOf, SLOTS, stackKey } from './items.js';

/**
 * step    hundredths a mark goes up by; states: from how worn it is called worn, and badly worn; loss: the share of its harm a weapon worn right through has lost
 * heavy, clash: how many times a light blow's wear (ARMS.wear) a heavy one takes, and one stopped by something hard; guard: a blow stopped with it; world: a wall, a crate
 * kit     secs: how long your hands are at it; mends: hundredths it puts right with no Repair, and how many more for each point of it
 * bench   secs: for one weapon; mins: game minutes that go by with it; near: metres from where you stand at it
 * apart   secs: for taking one to pieces; from: how worn it must be (badly)
 * stroke  seconds from one stroke of the stone to the next
 */
export const WEAR = { step: 5, most: 100, states: [35, 70], loss: 0.35, heavy: 2, clash: 1.6, guard: 0.8, world: 1.2, kit: { secs: 3.8, mends: [30, 0.55] }, bench: { secs: 4.4, mins: 10, near: 0.95 }, apart: { secs: 3.6, from: 70 }, stroke: 0.68, look: -0.42 };      // (look: your eyes go down to what is in your hands)

/** How worn the thing on this line of a pack is, 0 to 100. */
export const wornOf = (key) => +(marksOf(key).w || 0);
/** 0: as good as new, or near it; 1: worn; 2: badly worn. */
export const stateOf = (key) => { const w = wornOf(key); return w >= WEAR.states[1] ? 2 : w >= WEAR.states[0] ? 1 : 0; };
/** What it does for the state it is in: 1 as new. */
export const keenOf = (key) => 1 - WEAR.loss * wornOf(key) / 100;
/** The line of `sheet`'s pack a weapon of `kind` is used from: the least worn of them. */
export const usedKey = (sheet, kind) => { let best = null; for (const [k, n] of sheet?.pack || []) if (n > 0 && kindOfKey(k) === kind && (best == null || wornOf(k) < wornOf(best))) best = k; return best; };
/** Whether a kind of thing wears. */
export const wears = (kind) => !!wearOf(kindOfKey(kind));
/** What a light blow, or a shot, of it wears away: hundredths. (A worn gun hits as hard as it ever did: it shoots wide, and then it sometimes only clicks. src/player.js `fire`, D-142.) */
const wearOf = (kind) => ARMS[kind]?.wear || GUNS[kind]?.wear || item(kind).wear || 0;
/** Whether it is a piece of armor (build D, D-148): it wears by what lands on it, is fixed with the same kits and bench, and still helps some worn right through. */
export const isArmor = (kind) => !!item(kind).wear;

/** player; area(); tell(text, ms); heard(kind, vol); pass(minutes); onChange(): the pack has changed; busy(): whether nothing may be begun now. */
/** onDress(): something you wear was taken off to be fixed, or put on again after. */
export function makeWear({ player, area, tell, heard, pass, onChange = () => {}, onDress = () => {} }) {
  const part = {}; let job = null;                          // (part: what each kind has worn since its last mark, not yet a whole step)
  const sheet = () => player.sheet, knows = (k) => player.sheet.perk(k);
  /** What you have fixed since you learned to do it properly wears half as fast (Built to Last: `h` on its line of the pack). */
  const slow = (key) => (marksOf(key).h ? PERK.built : 1);
  /** One on the line `key` is as worn as `w` from now on. Returns its new line. */
  const set = (key, w) => { const s = sheet(); if (!s.stack(key)) return key; w = Math.max(0, Math.min(WEAR.most, Math.round(w / WEAR.step) * WEAR.step)); const to = stackKey(key, { w: w || null }); if (to === key) return key; const on = SLOTS.find((x) => s.gear[x] === key); s.remove(key, 1); s.add(to, 1); if (on) s.gear[on] = to; onChange(key, to); return to; };
  const api = {
    WEAR, get job() { return job; }, get part() { return part; }, set,
    get share() { return job ? Math.min(1, job.t / job.secs) : 0; },
    /** What you are fighting with has been used: `times` a light blow's wear. */
    used(times = 1, kind = player.wields) {
      const W = wearOf(kind); if (!W || kind === 'limb') return null; const key = usedKey(sheet(), kind); if (!key || wornOf(key) >= WEAR.most) return null;
      part[kind] = (part[kind] || 0) + W * times * slow(key); if (part[kind] < WEAR.step) return key;
      const n = Math.floor(part[kind] / WEAR.step), was = stateOf(key); part[kind] -= n * WEAR.step; const to = set(key, wornOf(key) + n * WEAR.step);
      if (stateOf(to) > was) { api.last = { kind, state: stateOf(to) }; api.onState?.(kind, stateOf(to), inWords(to)); } return to;
    },
    /** A blow has landed on the armor on this line of your pack: `amount` of harm, before it stopped any. */
    struck(key, amount) {
      const kind = kindOfKey(key), W = wearOf(kind); if (!W || !sheet().stack(key) || wornOf(key) >= WEAR.most) return key;
      part[kind] = (part[kind] || 0) + W * amount * slow(key); if (part[kind] < WEAR.step) return key;
      const n = Math.floor(part[kind] / WEAR.step), was = stateOf(key); part[kind] -= n * WEAR.step; const to = set(key, wornOf(key) + n * WEAR.step);
      if (stateOf(to) > was) { api.last = { kind, state: stateOf(to) }; api.onState?.(kind, stateOf(to), inWords(to)); } return to;
    },
    /** What a blow of yours that has arrived takes off it. res: strike()'s answer, or null for a wall or a crate. */
    landed(res, heavy) { if (!player.wields || (res && !res.hit && !res.parried)) return; api.used((heavy ? WEAR.heavy : 1) * (!res ? WEAR.world : res.clash || res.parried ? WEAR.clash : 1)); },
    /** The lines of your pack that could be mended, the most worn first; what you have to hand before the rest. */
    worn(first = player.wield) { return [...sheet().pack.keys()].filter((k) => wears(k) && wornOf(k) > 0).sort((a, b) => (kindOfKey(b) === first) - (kindOfKey(a) === first) || wornOf(b) - wornOf(a)); },
    /** How many hundredths a kit of yours puts right. */
    get kitMends() { return Math.round((WEAR.kit.mends[0] + WEAR.kit.mends[1] * sheet().skills.repair) * (knows('little') ? PERK.little : 1)); },
    /** Whether this could be taken to pieces for a repair kit: a weapon, and badly worn. */
    canApart: (key) => knows('apart') && item(key).kind === 'weapon' && wears(key) && wornOf(key) >= WEAR.apart.from && !!sheet().stack(key),
    /** Begin on it. */
    takeApart(key) { if (job || !api.free || !api.canApart(key)) return false; const kind = kindOfKey(key); job = { key, apart: true, bench: null, t: 0, secs: WEAR.apart.secs, at: [player.pos.x, player.pos.z], off: null }; player.fixing = { kind, t: 0, rag: false, apart: true, bench: null }; return true; },
    get kits() { return sheet().count('mending_kit'); },
    get free() { return !!area() && !player.gone && !player.down && !player.swimming && !player.ladder && !player.vaulting && !player.dragging && !player.held && !player.tending && !player.mending && player.sheet.alive; },
    /** The workbench you are standing at, if there is one here. */
    get bench() { const B = area()?.workbench; return B && api.free && Math.hypot(player.pos.x - B.stand[0], player.pos.z - B.stand[1]) < WEAR.bench.near ? B : null; },

    /** Begin on `key` with a kit, wherever you are. Returns true, or why not: 'busy', 'none' (no kit), 'fine' (nothing to put right). */
    withKit(key) { if (job || !api.free) return 'busy'; if (!api.kits) return 'none'; if (!wears(key) || !sheet().stack(key) || !wornOf(key)) return 'fine'; begin(key, null); return true; },
    /** E held down at the bench, and let go. */
    atBench() { const B = api.bench; if (!B || job) return false; const key = api.worn()[0]; if (!key) return false; begin(key, B); return true; },
    stop() {
      if (!job) return; const J = job; job = null; player.fixing = null;
      if (J.off && !sheet().gear[J.off] && sheet().stack(J.key)) { sheet().equip(J.key); onDress(); }      // (what was taken off to be fixed goes on again)
    },
    tick(dt) {
      if (!job) return; const J = job, X = player.fixing;
      if (!X || !api.free || player.blow || player.fistsUp || player.armed || !sheet().stack(J.key) || (J.bench ? !api.bench : Math.hypot(player.pos.x - J.at[0], player.pos.z - J.at[1]) > 1.2)) return api.stop();
      const n0 = Math.floor(J.t / WEAR.stroke); J.t += dt; X.t = J.t; if (!J.bench && J.t < 0.7) player.pitch += (WEAR.look - player.pitch) * Math.min(1, dt * 6); if (J.apart) { if (J.t === dt) heard('takeApart', 0.9); } else if (Math.floor(J.t / WEAR.stroke) > n0 || J.t === dt) heard('mend', 0.9);
      // (Your eyes go to the work as you begin on it, and are your own after that.)
      if (J.t < 0.7) { const k = Math.min(1, dt * 7); player.pitch += ((J.bench ? -0.72 : -0.42) - player.pitch) * k; if (J.bench) { const want = J.bench.yaw, d = Math.atan2(Math.sin(want - player.yaw), Math.cos(want - player.yaw)); player.yaw += d * k; } }
      if (J.t < J.secs) return; const U = player.sheet, G = GROW.repair;
      if (J.apart) { const k = kindOfKey(J.key); sheet().remove(J.key, 1); sheet().add('mending_kit', 1); U.use('repair', 'apart'); api.last = { apart: k }; api.stop(); onChange(J.key, null); api.onApart?.(k); return; }
      if (J.bench) { const was = wornOf(J.key); J.key = set(J.key, 0); J.key = lasting(J.key); delete part[kindOfKey(J.key)]; U.use('repair', G.begin * 0.5 + G.each * was * 0.5); pass(WEAR.bench.mins); api.last = { mended: kindOfKey(J.key), bench: true }; const next = api.worn()[0], B = J.bench; api.stop(); if (next) begin(next, B); else api.onMended?.(J.key, true); return; }
      const kept = knows('buytwo') && Math.random() < PERK.buytwo, was = wornOf(J.key); if (!kept) sheet().remove('mending_kit', 1); const to = J.key = lasting(set(J.key, wornOf(J.key) - api.kitMends)); delete part[kindOfKey(J.key)]; U.use('repair', G.begin + G.each * (was - wornOf(to))); api.last = { mended: kindOfKey(to), to: wornOf(to), kept }; api.stop(); api.onMended?.(to, false);
    },
    save() { const o = {}; for (const k of Object.keys(part)) if (part[k] > 0.05) o[k] = Math.round(part[k] * 100) / 100; return o; },
    load(o) { for (const k of Object.keys(part)) delete part[k]; Object.assign(part, o || {}); api.stop(); },
  };
  /** Fixed by somebody who fixes things to last: its line of the pack is marked with it. */
  function lasting(key) { if (!knows('built') || marksOf(key).h) return key; const s = sheet(), to = stackKey(key, { h: 1 }), on = SLOTS.find((x) => s.gear[x] === key); s.remove(key, 1); s.add(to, 1); if (on) s.gear[on] = to; onChange(key, to); return to; }
  function begin(key, B) {
    const kind = kindOfKey(key), off = SLOTS.find((x) => sheet().gear[x] === key) || null; if (off) { sheet().unequip(off); onDress(); }      // (armor comes off to be fixed)
    job = { key, bench: B, t: 0, secs: WEAR[B ? 'bench' : 'kit'].secs, at: [player.pos.x, player.pos.z], off };
    // (A stone for what has an edge or a point; a rag and oil for the rest.)
    player.fixing = { kind, t: 0, rag: isArmor(kind) || !WEAPONS[kind]?.light.blade, bench: B ? { yaw: B.yaw, at: new THREE.Vector3(B.at[0], B.top, B.at[1]) } : null };
  }
  return api;
}

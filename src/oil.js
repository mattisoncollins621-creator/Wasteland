// What a light burns (phase 4, build 5's second half, D-152): a full lantern burns for about three of the game's nights, and a candle for an evening. How much of one is burnt goes
// with it wherever it goes, as the mark `b` (src/items.js: hundredths, in fives), and is said after its name in the Pack. A lantern sinks as it runs low, and goes out; it is
// filled again from a can of lamp oil, by hand. One that you put down goes on burning where it stands, and lights the street round it. Only what you have had in your
// hand burns away: the town's own lamps are seen to by the town (src/snuff.js). The words are part 12 of the plan document's "Phase 4 words", word for word.
import * as THREE from 'three';
import { clock } from './clock.js';
import { kindOf, kindOfKey, marksOf, stackKey } from './items.js';
import WORDS from './data/stealth.json';

/**
 * burns   game minutes a full one lasts: a lantern three nights of eight hours, a candle five hours
 * low     hundredths burnt from which a lantern is getting low, and says so; dim: how much of its light is left as it goes out, sinking from there
 * can     how many hundredths of a lantern a full can fills
 * found   how much of one lying about has been burnt already, [least, most] hundredths: they are used, not new
 * pour    seconds it takes to fill one; flame: how big a candle's is; near: metres off that one you put down is seen to
 */
export const OIL = { burns: { lantern: 3 * 480, candle: 300 }, low: 85, dim: 0.45, can: 150, found: { lantern: [20, 70], candle: [0, 55] }, pour: 3.1, flame: 0.34, near: 45 };
const isLight = (d) => !!d && (kindOf(d.id) === 'lantern' || kindOf(d.id) === 'candle');
/** Hundredths burnt of what is on this line of a pack. */
export const goneOf = (key) => +(marksOf(key).b || 0);
/** The line of a pack a light is taken from: the one most burnt that still has something in it. */
export const litKey = (sheet, kind) => { let best = null; for (const [k, n] of sheet?.pack || []) if (n > 0 && kindOfKey(k) === kind && (best == null || (goneOf(best) >= 100 ? goneOf(k) < goneOf(best) : goneOf(k) < 100 && goneOf(k) > goneOf(best)))) best = k; return best; };
const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };

/** player; area(); say(text, ms); sound(kind, vol): heard by you; glass(d, lit): shows a lantern lit or out; changed(): the pack has */
export function makeOil({ player, area, say = () => {}, sound = () => {}, onChange = () => {}, hush = () => false }) {
  const W = WORDS.fill; let lit = [], job = null, told = null; const _v = new THREE.Vector3();
  const gone = (d) => d.burntB ?? +(d.marks?.b || 0), kindOfD = (d) => kindOf(d.id);
  const mark = (d) => { const b = Math.min(100, Math.floor(d.burntB / 5 + 1e-6) * 5); if (b !== +(d.marks?.b || 0)) { d.marks = { ...(d.marks || {}), b: b || null }; if (!b) delete d.marks.b; } };
  /** What it looks like: a lantern's glass, lit or not; and how far down a candle is. */
  function show(d) {
    const out = !!d.out; if (kindOfD(d) === 'lantern') { if (d.shownOut === out) return; d.shownOut = out; d.mesh.traverse((o) => { if (o.name === 'lampglass') { o.userData.lit ??= o.material; o.material = out ? glassOut() : o.userData.lit; } }); }
    else d.mesh.traverse((o) => { if (o.name === 'wax') { o.userData.cold ??= o.material; o.material = out || !lit.includes(d) ? o.userData.cold : waxLit(); const k = Math.max(0.12, 1 - gone(d) / 100 * 0.88); o.scale.y = k; o.position.y = 0.02 + 0.055 * k; } });
  }
  const api = {
    OIL, WORDS: W, goneOf, get lit() { return lit; }, get job() { return job; }, gone,
    /** How much of its light one gives: less as it runs low, and unsteady. */
    strength(d) { if (!isLight(d) || d.out) return 0; const b = gone(d); if (kindOfD(d) === 'candle') return 0.7; if (b < OIL.low) return 1; const u = (b - OIL.low) / (100 - OIL.low), t = performance.now() / 1000; return (1 - (1 - OIL.dim) * u) * (1 - 0.12 * u * Math.max(0, Math.sin(t * 9) * Math.sin(t * 2.3 + 1))); },
    /** The light in your hand, as src/dark.js wants it. */
    get hand() { return isLight(player.held) ? api.strength(player.held) : 1; },
    /** On arriving: what lies about has been used already. */
    enter() { lit = []; told = null; const A = area(); if (!A) return; for (const d of A.dynamics) if (isLight(d)) { if (d.marks?.b == null && d.dropped !== true && !d.marks) { const [a, b] = OIL.found[kindOfD(d)], v = Math.round((a + (b - a) * hash(A.id + d.id)) / 5) * 5; if (v) d.marks = { b: v }; } d.out = (d.marks?.b || 0) >= 100; show(d); } },
    /** The lantern on this line of your pack (or, from a can, the emptiest you have), with as much of a can as it takes. Returns why not: 'full', 'none' (no oil), 'no' (not just now). */
    fill(key = null) {
      const S = player.sheet; if (job || player.held?.thrown || player.swimming || player.ladder || player.down || player.gone || player.sitting) return 'no';
      // (The one in your hand goes back into your pack for it, and out again after.)
      let again = false; const h = player.held; if (h && kindOfD(h) === 'lantern') { const k = stackKey('lantern', h.marks); if (key == null || key === k) { again = true; key = k; } if (!player.stow()) return 'no'; } else if (h) { if (!player.stow()) player.putDown(); }
      key ??= [...S.pack.keys()].filter((k) => kindOfKey(k) === 'lantern').sort((a, b) => goneOf(b) - goneOf(a))[0]; if (!key || !S.stack(key)) return 'no'; if (goneOf(key) <= 0) { if (again) player.holdFromPack(key); say(W.already, 2200); return 'full'; }
      const can = [...S.pack.keys()].filter((k) => kindOfKey(k) === 'lamp_oil').sort((a, b) => goneOf(b) - goneOf(a))[0]; if (!can) { if (again) player.holdFromPack(key); say(W.none, 2400); return 'none'; }
      job = { key, can, t: 0, dur: OIL.pour, again, at: [player.pos.x, player.pos.z], poured: false }; player.filling = { t: 0, u: 0 }; return true;
    },
    stop() { if (!job) return; const J = job; job = null; player.filling = null; if (J.again && !player.held && player.sheet.count('lantern')) player.holdFromPack(J.key); },
    tick(dt) {
      const A = area(); if (!A || hush()) return; const mins = dt / clock.secondsPerMinute, h = isLight(player.held) ? player.held : null;
      if (h && !lit.includes(h)) lit.push(h);
      for (const d of [...lit]) {
        if (d.gone || !A.dynamics.includes(d)) { lit.splice(lit.indexOf(d), 1); continue; } d.burntB ??= +(d.marks?.b || 0); const k = kindOfD(d), mine = d === player.held;
        if (d.burntB >= 100) { if (!d.out) { d.out = true; if (mine) { say(k === 'candle' ? W.candle : W.out, 3200); sound('snuff', 0.5); } } show(d); continue; }
        d.out = false; const was = d.burntB; d.burntB = Math.min(100, was + mins * 100 / OIL.burns[k]); mark(d); if (mine && k === 'lantern' && d.burntB >= OIL.low && (was < OIL.low || told !== d)) { told = d; say(W.low, 2800); } if (k === 'candle' || d.shownOut) show(d);
      }
      if (job) {
        const J = job, X = player.filling; if (!X || player.blow || player.fistsUp || player.armed || player.held || player.takedown || player.swimming || player.down || !player.sheet.stack(J.key) || !player.sheet.stack(J.can) || Math.hypot(player.pos.x - J.at[0], player.pos.z - J.at[1]) > 1) return api.stop();
        J.t += dt; X.t = J.t; X.u = Math.min(1, J.t / J.dur); if (J.t < 0.7) player.pitch += (-0.5 - player.pitch) * Math.min(1, dt * 7); if (!J.poured && J.t > 0.75) { J.poured = true; sound('oil', 0.9); }
        if (J.t < J.dur) return; const S = player.sheet, need = goneOf(J.key), used = goneOf(J.can) + need * 100 / OIL.can, last = used >= 97; const to = stackKey(J.key, { b: null });
        S.remove(J.key, 1); S.add(to, 1); S.remove(J.can, 1); if (!last) S.add(stackKey(J.can, { b: Math.round(used / 5) * 5 || null }), 1); job = null; player.filling = null; api.filled = (api.filled || 0) + 1; onChange(); if (J.again) player.holdFromPack(to); say(last ? W.last : W.full, 2800);
      }
    },
    /** The nearest light you have put down that is still burning, for the street's own lights (src/torch.js), or null. */
    lying() { let best = null, m = OIL.near; for (const d of lit) { if (d === player.held || d.out || d.gone) continue; const l = d.mesh.position.distanceTo(player.pos); if (l < m) { m = l; best = d; } } return best; },
    /** The candles that burn, as small flames (src/torch.js draws them with its own). */
    flames(out) { for (const d of lit) { if (d.out || d.gone || kindOfD(d) !== 'candle') continue; const p = d.mesh.position, h = d.half?.[1] ?? 0.065, k = Math.max(0.12, 1 - gone(d) / 100 * 0.88); _v.set(0, 0.02 + 0.11 * k - h + 0.006, 0).applyQuaternion(d.mesh.quaternion).add(p); out.push({ x: _v.x, y: _v.y, z: _v.z, vx: 0, vz: 0, floor: p.y - h, k: 0.8, size: OIL.flame }); } return out; },
    clear() { lit = []; job = null; player.filling = null; },
  };
  return api;
}
let _out = null; const glassOut = () => (_out ??= new THREE.MeshLambertMaterial({ color: 0x9aa79a }));
let _wax = null; const waxLit = () => (_wax ??= new THREE.MeshLambertMaterial({ color: 0xe8dcc0, emissive: 0xb07a3a, emissiveIntensity: 0.75 }));      // (its own flame through it)
export const burningWax = waxLit;
/** Its paint, for the graphics card once at the start (src/ready.js). */
export const outGlass = glassOut;

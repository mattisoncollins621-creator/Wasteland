// Putting lamps out (phase 4, build 5, D-151; Matt, Dec 19: "I want hanging lanterns and light posts to be able to be shot out"). The three lanterns that
// hang from posts at arm's length go out by hand and are lit again by hand; any lamp, and any bulb indoors, breaks if a round or a thrown thing meets it.
// Which are out or broken is kept with the save. The town lights every lamp at dusk, so one put out burns again the next evening at the latest, and before that
// the watch light it again if they come by it (src/stealth.js). A broken one is replaced on the third day, while nobody is looking.
import * as THREE from 'three';
import { clock, DAY_MINUTES } from './clock.js';
import { LAMP_OUT } from './lamps.js';
import { SUN } from './daylight.js';
import { M } from './models/materials.js';
import WORDS from './data/stealth.json';

/** reach: metres to a hanging lantern (on the flat) and how squarely you look at it (cosine) to put a hand to it; hush: metres the sound of it carries; bulb: metres round a bulb's middle that count as hitting it; loud: metres a lamp breaking is heard; under: metres from it, on the flat, that you step in to; takes: seconds until your hand has put it out, and has lit it */
export const SNUFF = { reach: 1.75, look: 0.55, hush: 3, bulb: 0.13, loud: 17, takes: [0.62, 0.5], under: 0.46, unseen: 26 };
const _d = new THREE.Vector3(), _q = new THREE.Vector3();

/**
 * save; area(); player; dark: src/dark.js; shards: src/shards.js; soundAt; done(how, at, by, lamp): one has gone 'off' (by hand), come 'on', or is 'broken';
 */
export function makeSnuff({ save, area, player, dark, shards, soundAt, done = () => {} }) {
  const mem = () => ((save.memory ??= {}).lamps ??= {});
  let list = [], place = null, asked = null;
  /** The evening after a moment of the game's time: when the town's lamps are next lit. */
  const dusk = (t) => { const d = Math.floor(t / DAY_MINUTES), at = d * DAY_MINUTES + SUN.lampsOn * 60; return t < at ? at : at + DAY_MINUTES; };
  const S = () => area()?.streetLights;
  const set = (L, how) => {
    L.how = how; if (L.bulb) { L.bulb.broken = how === 'broken'; L.glass.visible = L.halo.visible = how !== 'broken'; if (L.bulb.broken) L.bulb.light.intensity = 0; else if (area()) area()._powerApplied = null; } else S().set(L.i, how);
    dark.again();
  };
  const api = {
    SNUFF, WORDS, get list() { return list; },
    /** On arriving: which lamps and bulbs there are, and how the save has them. */
    enter() {
      const A = area(); place = A; list = []; asked = null; const m = mem(); if (!A) return;
      A.streetLights?.points.forEach((p, i) => { if (!p.moves && !p.fire) list.push({ key: `${A.id}:${i}`, i, at: new THREE.Vector3(p.x, p.y, p.z), r: LAMP_OUT.hit[p.pane ? 0 : 1], low: !!p.low, how: 'on' }); });
      (A.lamps || []).forEach((l, i) => { const g = l.light.parent; let glass = null, halo = null; g.traverse((o) => { if (o.material === M.bulbGlass()) glass = o; if (o.isSprite) halo = o; }); if (glass && halo) list.push({ key: `${A.id}:b${i}`, i, bulb: l, glass, halo, at: l.light.getWorldPosition(new THREE.Vector3()), r: SNUFF.bulb, how: 'on' }); });
      api.due(true); for (const L of list) if (m[L.key]) set(L, m[L.key][0]);
    },
    /** One lit again in the evening, or a broken one replaced: when it is time, and (unless you have only just come in) when you would not see it happen. */
    due(quiet = false) {
      const m = mem(), t = clock.total;
      for (const [k, [how, at]] of Object.entries(m)) {
        if (t >= at && t < (how === 'broken' ? at + LAMP_OUT.days * DAY_MINUTES : dusk(at))) continue; const L = list.find((x) => x.key === k);
        if (!quiet && L && how === 'broken' && !player.gone && Math.hypot(L.at.x - player.pos.x, L.at.z - player.pos.z) < SNUFF.unseen) continue;
        delete m[k]; if (L) { set(L, 'on'); if (how === 'broken' && !L.bulb) L.fresh = t; }
      }
    },
    /** The hanging lantern within your reach that you are looking at, after dark, or null. */
    near() {
      const A = area(); if (!A || place !== A || !A.streetLights || !(A.streetLights.level > 0) || player.swimming || player.ladder || player.sitting) return null;
      player.forward(_d); for (const L of list) { if (!L.low || L.how === 'broken') continue; _q.copy(L.at).sub(player.camera.position); const d = Math.hypot(_q.x, _q.z); if (d < SNUFF.reach && (_q.normalize().dot(_d) > SNUFF.look || d < 0.5)) return L; } return null;
    },
    prompt: (L) => (L.how === 'on' ? WORDS.lamp.lit : WORDS.lamp.out),
    /** Your hand is on its way up to it: it goes out, or lights, when it is there. */
    press(L) { if (!L || L.how === 'broken' || asked) return false; asked = { L, how: L.how, t: L.how === 'on' ? SNUFF.takes[0] : SNUFF.takes[1] }; const x = L.at.x - player.pos.x, z = L.at.z - player.pos.z, d = Math.hypot(x, z) || 1; if (d > SNUFF.under + 0.08) player.step = { x: x / d, z: z / d, len: d - SNUFF.under, t: 0, dur: 0.34, wait: 0 }; return true; },
    tick(dt) { if (!asked || (asked.t -= dt) > 0) return; const { L, how } = asked; asked = null; if (list.includes(L) && L.how === how) api.hand(L); },
    /** By hand: yours, or somebody else's (`by`). */
    hand(L, by = player) {
      if (!L || L.how === 'broken') return null; const how = L.how === 'on' ? 'off' : 'on', m = mem(); set(L, how); if (how === 'off') m[L.key] = ['off', Math.round(clock.total)]; else delete m[L.key];
      if (how === 'on') soundAt('ragLit', L.at, 0.6, 16); else if (by !== player) soundAt('snuff', L.at, 0.7, 16); if (by === player) area().noise(L.at, SNUFF.hush, player, 'snuff'); done(how, L.at, by, L); return how;
    },
    /** Glass flying: broken by a round or by something thrown. way: which way that was going. */
    smash(L, by, way = { x: 0, y: 0, z: 0 }, kind = 'shot') {
      if (!L || L.how === 'broken') return false; const A = area(); set(L, 'broken'); mem()[L.key] = ['broken', Math.round(clock.total)];
      shards.burst('lamp', L.at, { x: way.x * 4, y: way.y * 2, z: way.z * 4 }, A.floorAt(L.at.x, L.at.y - 0.6, L.at.z)); soundAt('breakGlass', L.at, 0.9, 45); A.noise(L.at, SNUFF.loud, null, 'crash'); done('broken', L.at, by, L, kind); return true;
    },
    /** The first of them along a line from `from`, as far as `far`: { L, dist }, or null. */
    along(from, dir, far) {
      if (place !== area()) return null; let best = null;
      for (const L of list) { if (L.how === 'broken') continue; const p = L.at, x = p.x - from.x, y = p.y - from.y, z = p.z - from.z, t = x * dir.x + y * dir.y + z * dir.z; if (t < 0.2 || t > far + L.r + 0.25 || (best && t > best.dist)) continue; if (Math.hypot(x - dir.x * t, y - dir.y * t, z - dir.z * t) < L.r) best = { L, dist: t }; } return best;
    },
    /** Something thrown went from `a` to `b` in a moment: any lamp it passed through or came up against is broken. */
    thrown(a, b, size, by, way) {
      if (place !== area()) return null; const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z, l2 = x * x + y * y + z * z || 1e-6;
      for (const L of list) { if (L.how === 'broken') continue; const u = Math.max(0, Math.min(1, ((L.at.x - a.x) * x + (L.at.y - a.y) * y + (L.at.z - a.z) * z) / l2)); if (Math.hypot(a.x + x * u - L.at.x, a.y + y * u - L.at.y, a.z + z * u - L.at.z) < L.r + size + 0.08) { api.smash(L, by, way, 'thrown'); return L; } } return null;
    },
  };
  return api;
}

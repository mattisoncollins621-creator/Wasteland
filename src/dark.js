// The dark (phase 4, build 5, D-151; the plan's "The dark has to matter" and "Light cuts both ways"): how much light there is on somebody, which is
// how far off they can be seen (src/senses.js seenFrom). By night the street between the lamps is dark, and under one, with one in your hand, by a fire
// or beneath a flare you are lit. Nothing is drawn brighter or darker for it: the picture is the lamps' and the sky's own (src/lamps.js, src/daylight.js).
//
// Indoors the light goes out when the last of them is in bed, and somebody who gets up to see puts it on again. A light in your hand then lights the room
// (it is the bulb's own light, moved to your hand: there are never more lights than there were, so nothing has to be made ready for it).
import * as THREE from 'three';
import { clock } from './clock.js';
import { SENSES } from './senses.js';
import { power, roomLight } from './power.js';
import { wornIs } from './items.js';

/**
 * Shares of the furthest anybody is seen (SENSES.far, 32 m). sky: by the hour, out of doors, [hour, share] and between two of them it blends. lamp: right under one that is
 * lit, to `full` metres from it, and nothing of it by `gone`; hand: with a light in your own; fire: by one, the same way; flare: beneath one at its brightest.
 * room, out: indoors with the lights on, and with them out; bulb: with some of a room's bulbs broken, metres one that burns reaches to its full, and at all.
 * bed: hours between which a place with everybody in it asleep is dark; off: seconds after the last of them is in bed; every: seconds between looks at it; plain: from this much light on, what you wear makes no difference.
 */
export const DARK = { sky: [[0, 0.22], [4.8, 0.22], [6, 0.62], [7, 1], [18, 1], [19.4, 0.62], [21, 0.22], [24, 0.22]], lamp: 0.84, full: 2.6, gone: 7.6, hand: 0.84, fire: 0.9, fireFull: 2.5, fireGone: 9, flare: 0.9,
  room: SENSES.indoors, out: 0.16, bulb: [3.5, 8], bed: [21.4, 5.5], off: 2.5, every: 0.25, lean: 0.55, plain: 0.62 };
/** How much light the sky gives at an hour, out of doors. */
export function skyAt(hour) { const T = DARK.sky; hour = ((hour % 24) + 24) % 24; let i = 0; while (i < T.length - 2 && hour >= T[i + 1][0]) i++; const [a, x] = T[i], [b, y] = T[i + 1]; return x + (y - x) * (hour - a) / (b - a); }
const fade = (full, gone, d) => { const t = Math.min(1, Math.max(0, (gone - d) / (gone - full))); return t * t * (3 - 2 * t); };

/** area(); player; fires(): the fires burning (src/fire.js); flare(): 0 to 1; carries(): whether you have a lit light in your hand; onRoom(): the lights of this place have just gone on or off; glim(): how much of its light the one in your hand gives, 0 to 1; lying(): { x, y, z, k } of one you have put down that still burns, or null (src/oil.js). */
export function makeDark({ area, player, fires, flare, carries, onRoom = () => {}, glim = () => 1, lying = () => null }) {
  let place = null, was = null, at = 0, last = 0, abed = 0, asks = 0;
  const _w = new THREE.Vector3(), p = new THREE.Vector3();
  const seen = (a, L, x, y, z) => { const dx = L.x - x, dy = L.y - y, dz = L.z - z, d = Math.hypot(dx, dy, dz) || 1, k = Math.max(0, d - 0.5) / d; return a.lineOfSight([x, y, z], [x + dx * k, y + dy * k, z + dz * k]); };      // (to half a metre short of it: a lamp stands in its own post)
  /** The lights of a lit room that are broken or not: the ones that burn, as points. */
  const bulbs = (a) => (a.lamps || []).filter((l) => !l.broken).map((l) => l.light.getWorldPosition(new THREE.Vector3()));
  const api = {
    DARK, skyAt, room: 1,
    /** The light on somebody at `q` (their middle), 0 to 1. hand: they have a light of their own. why: what gives it, for the eye and the tests. */
    on(q, hand = false) {
      const a = area(); if (!a) return 1; const y = q.y + 0.3; api.why = 'sky'; let L;
      if (!a.env.daylight) {
        L = api.room ? DARK.room * Math.min(1, power.level + 0.1) : DARK.out; api.why = api.room ? 'room' : 'out';
        if (api.room && (a.lamps || []).some((l) => l.broken)) { let b = 0; for (const o of bulbs(a)) { const k = fade(DARK.bulb[0], DARK.bulb[1], Math.hypot(o.x - q.x, o.z - q.z)); if (k > b && Math.abs(o.y - q.y) < 2.6 && seen(a, o, q.x, y, q.z)) b = k; } L = DARK.out + (L - DARK.out) * b; api.why = b > 0.3 ? 'room' : 'out'; }
        if (!api.room || L < 0.5) L = Math.max(L, DARK.out + 0.3 * day());
      } else {
        L = skyAt(clock.hour); const F = flare(); if (F > 0 && DARK.flare * F > L) { L = DARK.flare * F; api.why = 'flare'; }
        const S = a.streetLights; if (S && S.level > 0 && L < DARK.lamp) S.points.forEach((o, i) => { if (!S.burns(i)) return; const g = o.glow || o, d = Math.hypot(g.x - q.x, g.z - q.z); if (d >= DARK.gone) return; const v = DARK.lamp * fade(DARK.full, DARK.gone, d) * S.level * (o.moves ? Math.min(1, (o.strength ?? 1) / 0.62) : 1);      // (one that is running low: src/oil.js)
        if (v > L && seen(a, g, q.x, y, q.z)) { L = v; api.why = 'lamp'; } });
      }
      // (The pub's hearth is a fire like any other.)
      const O = a.id !== 'town' && a.sounds?.fire; if (O && Math.abs(q.y - 0.9 - O[1]) < 2.2) { const v = DARK.fire * 0.8 * fade(DARK.fireFull * 0.8, DARK.fireGone * 0.7, Math.hypot(O[0] - q.x, O[2] - q.z)); if (v > L) { L = v; api.why = 'fire'; } }
      for (const F of fires() || []) { if (F.flare && L > 0.5) continue; const d = Math.hypot(F.at.x - q.x, F.at.z - q.z); if (d >= DARK.fireGone || Math.abs((F.at.y ?? q.y - 0.9) - q.y + 0.9) > 2.2) continue; const v = DARK.fire * fade(DARK.fireFull, DARK.fireGone, d); if (v > L) { L = v; api.why = 'fire'; } }
      { const O = lying(); if (O && Math.abs(O.y - q.y + 0.9) < 2.2) { const v = DARK.lamp * O.k * fade(DARK.full * 0.8, DARK.gone * 0.75, Math.hypot(O.x - q.x, O.z - q.z)); if (v > L && seen(a, O, q.x, y, q.z)) { L = v; api.why = 'lamp'; } } }
      if (hand && L <= DARK.hand * glim()) { L = DARK.hand * glim(); api.why = 'hand'; }
      return L;
    },
    /** The light on you, worked out again when you have moved a little or a quarter of a second has gone by. */
    get you() {
      const t = performance.now(), hand = carries(), q = player.pos; if (place === area() && was === hand && t - at < DARK.every * 1000 && Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z) < 0.3) return last;
      place = area(); was = hand; at = t; p.copy(q); last = api.on(q, hand); api.yours = api.why;
      // (In the dark it matters what you have on: pale things show. Under a light everything does. D-152.)
      const deep = Math.max(0, Math.min(1, (DARK.plain - last) / (DARK.plain - 0.22))); if (deep > 0 && !hand) last *= 1 + (wornIs(player.sheet?.gear, 'dark') - 1) * deep; return last;
    },
    /** Look again now (a lamp has just gone out). */
    again() { at = -1e9; },
    /** On arriving: whether there is a light on in here. */
    enter() { api.room = !area() || area().env.daylight || !bedtime() || someoneUp() ? 1 : 0; abed = 0; roomLight(api.room); api.again(); onRoom(); },
    /** Put the lights here on or off (somebody has gone to bed, or got up). */
    set(on) { if (!!on === !!api.room || !area() || area().env.daylight) return false; api.room = on ? 1 : 0; roomLight(api.room); api.again(); onRoom(); return true; },
    tick(dt) {
      const a = area(); if (!a || a.env.daylight) return;
      hand(a); if ((asks -= dt) > 0) return; asks = 0.4;
      if (someoneUp()) { abed = 0; if (!api.room) api.set(true); } else if (!bedtime()) { if (!api.room) api.set(true); } else if (api.room && a.npcs.some((n) => n.asleep) && (abed += 0.4) > DARK.off) api.set(false);
    },
  };
  const day = () => { const h = clock.hour; return h > 5.4 && h < 19.5 ? 1 : 0; }, bedtime = () => clock.hour >= DARK.bed[0] || clock.hour < DARK.bed[1];
  /** Somebody in here awake and on their feet (or in a chair). */
  const someoneUp = () => area().npcs.some((n) => n.sheet.alive && !n.gone && !n.asleep && !['down', 'dead', 'script'].includes(n.state) && !n.limpNow && n.spot?.type !== 'sleep');
  /** A light in your hand in a dark room: one of the bulbs' own lights, for as long as it does not burn. */
  function hand(a) {
    const l = (a.lamps || []).find((x) => x.broken) || a.lamps?.[0]; if (!l) return; const on = carries() && (!api.room || l.broken);
    if (!on) { if (l.lent) { l.lent = false; l.light.position.copy(l.home); l.light.intensity = l.broken ? 0 : l.base * power.level * api.room; } return; }
    if (!l.lent) { l.home = l.light.position.clone(); l.lent = true; } player.camera.getWorldPosition(_w); const f = player.yaw; _w.x -= Math.sin(f) * 0.45 - Math.cos(f) * 0.25; _w.z -= Math.cos(f) * 0.45 + Math.sin(f) * 0.25; _w.y -= 0.35;
    l.light.parent.updateWorldMatrix(true, false); l.light.position.copy(l.light.parent.worldToLocal(_w)); l.light.intensity = l.base * 0.8;
  }
  Object.defineProperty(player, 'lit', { configurable: true, get: () => api.you });
  return api;
}

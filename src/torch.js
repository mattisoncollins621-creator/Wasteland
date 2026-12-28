// A torch (phase 4, build B, D-141): a stick with tarred rags on its end, held up in the left hand (or the right, with nothing to fight) for light. In your hand
// it lights itself with a match, burns about five minutes in all, and goes out for good when it is spent, or for a while in the water or in your pack. How much
// of it is burnt goes with it as the same mark a weapon's wear does (src/wear.js: `w`). Put down it goes on burning where it lies. Thrown, it can set whoever
// it lands on alight, and start a small fire where it comes to rest (src/blaze.js has what becomes of that).
import * as THREE from 'three';
import { TORCH } from './arms.js';
import { kindOf } from './items.js';

/** secs: how long one burns; strike: seconds in your hand before the match is put to it; size: its flame, as a rag's (src/fire.js); alight: the chance that whoever it is thrown at catches; ground: where it comes to rest, thrown: the chance of a fire there, how wide and for how long */
export const TORCHES = { secs: 300, strike: 0.45, size: 1.75, alight: 0.5, ground: { odds: 0.75, r: 0.3, life: 7 }, near: 45 };
const MID = (TORCH.tip + TORCH.foot) / 2, _v = new THREE.Vector3();
const isTorch = (d) => !!d && kindOf(d.id) === 'torch';
export const burntOf = (d) => +(d?.marks?.w || 0);

/** player; area(); fire: src/fire.js; soundAt; setAlight(who, part, by): sets somebody alight; carries(): whether what is in your hand gives light; hush(): not now (the benchmark) */
export function makeTorches({ player, area, fire, soundAt, setAlight, carries, tell = () => {}, hush = () => false, oil = () => null }) {
  let lit = [], strike = 0;
  /** The middle of its rags, in the world. */
  const head = (d, out) => out.set(MID - TORCH.flame, 0, 0).applyQuaternion(d.mesh.quaternion).add(d.mesh.position);
  const mark = (d) => { const w = Math.min(100, Math.round(d.burnt / TORCHES.secs * 20) * 5); if (w !== burntOf(d)) d.marks = { ...(d.marks || {}), w }; };
  const api = {
    TORCHES, get lit() { return lit; }, burntOf, head,
    light(d, quiet = false) { if (!isTorch(d) || d.lit || burntOf(d) >= 100) return false; d.lit = true; d.burnt = Math.max(d.burnt || 0, burntOf(d) / 100 * TORCHES.secs); d.flame = 0; lit.push(d); if (!quiet) soundAt('ragLit', d.mesh.position, 0.8, 14); return true; },
    out(d) { if (!d.lit) return; d.lit = false; mark(d); lit = lit.filter((x) => x !== d); fire.smokes?.(head(d, _v)); },
    /** One of yours has landed on somebody. */
    hit(res, who, d) { if (!isTorch(d) || !d.lit || !res?.hit || !who?.ignite || who.burning) return false; if (Math.random() >= TORCHES.alight) return false; return setAlight(who, res.part); },
    tick(dt) {
      const A = area(), h = isTorch(player.held) ? player.held : null; if (hush()) { fire.torches = null; return; }
      if (h && !h.lit && burntOf(h) < 100 && !player.throwing) { if ((strike += dt) > TORCHES.strike) api.light(h); } else strike = 0;
      const show = [];
      for (const d of [...lit]) {
        if (d.gone || !A.dynamics.includes(d)) { d.lit = false; mark(d); lit = lit.filter((x) => x !== d); continue; }
        d.burnt += dt; mark(d); const p = head(d, new THREE.Vector3()), W = A.water, v = d.body.linvel(), sp = d === player.held ? 0 : Math.hypot(v.x, v.y, v.z);
        if (W && W.surface(p.x, p.z) > p.y && A.landAt(p.x, p.y + 0.3, p.z)?.wet) { api.out(d); soundAt('splash', p, 0.25, 12); continue; }
        if (d.burnt >= TORCHES.secs) { d.burnt = TORCHES.secs; api.out(d); if (d === player.held) tell(d); continue; }
        // (Thrown, and come to rest: whatever is under it may catch.)
        if (d.flying) d.flew = d.flying.by || player; else if (d === player.held) d.flew = null; else if (d.flew && sp < 0.6) {
          const by = d.flew, y = A.floorAt(p.x, p.y + 0.1, p.z); d.flew = null;
          if (Math.random() < TORCHES.ground.odds && Math.abs(p.y - y) < 0.5) fire.start({ x: p.x, y, z: p.z }, y, by, TORCHES.ground.life, { r: TORCHES.ground.r });
        }
        // (It sinks over its last twenty seconds.)
        d.flame = Math.min(1, (d.flame || 0) + dt * 1.6); const left = TORCHES.secs - d.burnt, k = d.flame * Math.min(1, 0.35 + left / 30);
        if (Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < TORCHES.near) show.push({ x: p.x, y: p.y, z: p.z, vx: d === player.held ? player.vel?.x || 0 : v.x, vz: d === player.held ? player.vel?.y || 0 : v.z, floor: A.floorAt(p.x, p.y, p.z), k, size: TORCHES.size });
      }
      oil()?.flames(show); fire.torches = show.length ? show : null;
      // Your own light at night: it goes with you, as a watchman's does (src/lamps.js), and one lying about keeps its own. (In your own hand it is put a little ahead of it and over it, or your hand is burnt white by it.)
      const S = A.carriedLights?.[2]; if (S) { const d = carries() ? player.held : [...lit, oil()?.lying()].filter(Boolean).reduce((m, x) => (!m || x.mesh.position.distanceToSquared(player.pos) < m.mesh.position.distanceToSquared(player.pos) ? x : m), null); if (d) { const p = isTorch(d) ? head(d, _v) : _v.copy(d.mesh.position); const own = d === player.held ? 1 : 0; S.x = p.x - Math.sin(player.yaw) * 0.45 * own; S.y = p.y + 0.05 + 0.5 * own; S.z = p.z - Math.cos(player.yaw) * 0.45 * own; S.strength = (own ? 0.62 : 0.8) * (isTorch(d) ? 1 : oil()?.strength(d) ?? 1); (S.glow ??= {}).x = p.x; S.glow.y = p.y + 0.05; S.glow.z = p.z; S.ground = A.floorAt(p.x, p.y, p.z); } else { S.y = -60; S.glow = null; } }
    },
    clear() { for (const d of lit) d.lit = false; lit = []; fire.torches = null; },
  };
  return api;
}

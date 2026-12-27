// The molotov, and fire that goes further than the oil it began in (phase 4, build 4's second half, D-138; Matt, Dec 19: "Fire can spread to nearby loose
// things and scorch walls. Buildings don't burn down"). What a fire looks like and does to people is src/fire.js and src/burn.js; the molotov's own row in the
// fire-damage table has been waiting there since D-093. Here: lighting the rag before a throw, loose things that catch, blacken and fall to charcoal, and
// the soot every fire leaves behind it, on the ground and up a wall.
import * as THREE from 'three';
import { kindOf } from './items.js';

/**
 * burns    loose things that catch, and for how many seconds each burns; cloth and paper go up at once (`quick`)
 * heat     seconds in a fire, or right beside it, until a thing catches; beside: metres outside the fire that still counts; bursts: seconds until something with oil in it does
 * steps    how far from the first fire it can go: from thing to thing, at most this many times; most: things burning at once in a place
 * molotov  r, life: how far its oil spreads (m) and burns (s); lit: seconds into the throw at which the rag is alight
 * wall     metres from the middle of a fire within which a wall is blackened, past its own edge; high: how far up it, for a fire of 1 m
 */
export const BLAZE = { burns: { crate: 16, thrown: 16, bowl: 8, candle: 9, pamphlet_box: 10, pamphlet: 3, bandage: 3.5, bar_rag: 3.5, cult_banner: 6, work_gloves: 6, fingerless_gloves: 6, flat_cap: 5, knit_cap: 5, navy_sweater: 9, rust_coat: 10, red_shirt: 7, oiled_jacket: 11, canvas_pants: 11, wool_pants: 11, denim_pants: 10, patched_pants: 10, leather_apron: 12, diver_jacket: 14, company_vest: 13, satchel: 9, rucksack: 11 }, quick: new Set(['pamphlet', 'bandage', 'bar_rag', 'cult_banner']),
  heat: [1.7, 3.4], beside: 0.35, bursts: 2.2, steps: 3, most: 4, molotov: { r: 1.2, life: 13, lit: 0.42 }, wall: { near: 0.35, high: 1.7 } };
const rand = (a, b) => a + Math.random() * (b - a), _v = new THREE.Vector3(), UP = { x: 0, y: 1, z: 0 };

export function makeBlaze({ area, fire, gore, player, shards, law, soundAt, on = () => true }) {
  let flying = null; const burning = [];
  const wet = (at, floor) => !!area().landAt?.(at.x, floor + 0.4, at.z)?.wet;
  const oily = (k) => k === 'lantern' || k === 'molotov';
  /** Blackened, `k` of the way, in a paint of its own. */
  const blacken = (d, k) => { d.mesh.traverse((o) => { if (!o.isMesh) return; if (!o.userData.char) { const L = [].concat(o.material).map((m) => m.clone()); o.userData.char = L.map((m) => ({ m, c: m.color?.clone() })); o.material = Array.isArray(o.material) ? L : L[0]; } for (const { m, c } of o.userData.char) if (c) m.color.copy(c).multiplyScalar(1 - 0.9 * k); }); };
  const api = {
    BLAZE, get burning() { return burning; }, spread: 0, burnt: 0,
    /** What a fire leaves, laid down as it starts and coming up as it burns: src/fire.js `leaves`. */
    leaves(F) {
      const A = area(); if (!A || wet(F.at, F.floor)) return; const y = F.floor, out = []; if (!F.on) gore.soot({ x: F.at.x, y, z: F.at.z }, UP, F.r * 2.3, 0, 1.5); else { const g = A.floorAt(F.at.x, F.at.y, F.at.z); if (F.at.y - g < F.on.half[1] + 0.3) gore.soot({ x: F.at.x, y: g, z: F.at.z }, UP, F.r * 2.4, 0, 6); }
      for (let i = 0; i < 12; i++) {
        const a = i / 12 * 6.2832, d = { x: Math.sin(a), y: 0, z: Math.cos(a) }, hit = A.wallAt({ x: F.at.x, y: y + 0.35, z: F.at.z }, d, F.r + BLAZE.wall.near); if (!hit || Math.abs(hit.normal.y) > 0.3) continue; const n = hit.normal, face = -(n.x * d.x + n.z * d.z); if (face < 0.55) continue;
        if (out.some((o) => o.n.x * n.x + o.n.z * n.z > 0.8 && Math.hypot(o.p.x - hit.point.x, o.p.z - hit.point.z) < 1.1)) continue; const near = 1 - hit.dist / (F.r + BLAZE.wall.near), tall = A.wallAt({ x: F.at.x, y: y + 1.35, z: F.at.z }, d, F.r + BLAZE.wall.near + 0.15);
        out.push({ p: hit.point, n, near, tall: !!tall && Math.abs(tall.dist - hit.dist) < 0.25 });
      }
      out.sort((a, b) => b.near - a.near); for (const o of out.slice(0, 3)) { const h = (o.tall ? BLAZE.wall.high : 0.55) * Math.min(1.25, F.r) * (0.55 + 0.6 * o.near); gore.soot({ x: o.p.x, y, z: o.p.z }, o.n, 0.75 + F.r * 0.9 * (0.5 + 0.5 * o.near), h, F.life * 0.55); }
    },
    /** A molotov has gone up against something: where it struck, black too. */
    struck(at, vel) { const l = Math.hypot(vel.x, vel.y, vel.z); if (l < 0.5) return; const d = { x: vel.x / l, y: vel.y / l, z: vel.z / l }, hit = area().wallAt({ x: at.x - d.x * 0.35, y: at.y - d.y * 0.35, z: at.z - d.z * 0.35 }, d, 0.8); if (hit && Math.abs(hit.normal.y) < 0.4) gore.soot({ x: hit.point.x, y: hit.point.y - 0.35, z: hit.point.z }, hit.normal, 0.95, 1.15, 1.2); },
    /** Everything the fires here are beside, `step` seconds longer. */
    warm(step) {
      const A = area(), B = BLAZE; if (!A || !on()) return;
      for (const F of [...fire.fires]) {
        if (F.t < 0.6 || F.t > F.life - 0.8) continue;
        for (const d of [...A.dynamics]) {
          if (d.gone || d.gore || d.fireOn || d === player.held || d.placed || d.job || d === F.on) continue; const k = kindOf(d.id), p = d.mesh.position, reach = F.r + B.beside + Math.max(d.half[0], d.half[2]); if (Math.hypot(p.x - F.at.x, p.z - F.at.z) > reach || p.y < F.floor - 0.6 || p.y > F.floor + 1) continue;
          if (oily(k)) { if ((d.heat = (d.heat || 0) + step) > B.bursts) { d.lit = true; d.thrownBy = F.by; A.shatter(d, { x: rand(-0.6, 0.6), y: 1.2, z: rand(-0.6, 0.6) }); } continue; }
          if (!B.burns[k] || (F.steps || 0) >= B.steps || burning.length >= B.most) continue; d.heatAt ??= rand(...B.heat) * (B.quick.has(k) ? 0.35 : 1) * (F.on ? 1.5 : 1); if ((d.heat = (d.heat || 0) + step) < d.heatAt) continue; api.catch(d, F);
        }
      }
      for (let i = burning.length - 1; i >= 0; i--) {
        const { d, F } = burning[i]; if (d.gone) { burning.splice(i, 1); continue; } const u = F.t / F.life; blacken(d, Math.min(1, u * 1.7)); const p = d.mesh.position, W = A.water;
        if (W && W.surface(p.x, p.z) > p.y && wet(p, p.y)) { F.life = Math.min(F.life, F.t + 0.4); d.fireOn = null; burning.splice(i, 1); soundAt('splash', p, 0.4, 16); continue; }
        if (u < 0.93 && fire.fires.includes(F)) continue; burning.splice(i, 1); api.burnt++; const at = new THREE.Vector3(p.x, p.y, p.z), big = Math.max(...d.half) > 0.15; A.consume(d); shards.burst(big ? 'charred' : 'ash', at, { x: 0, y: 0, z: 0 }, A.floorAt(at.x, at.y + 0.1, at.z)); if (big) soundAt('woodFall', at, 0.45, 18);
      }
    },
    /** `d` has caught, from the fire `from`. */
    catch(d, from = null) {
      const k = kindOf(d.id), life = BLAZE.burns[k] || 6, p = d.mesh.position, F = fire.start({ x: p.x, y: p.y, z: p.z }, p.y - d.half[1] * 0.35, from?.by || null, life * rand(0.85, 1.15), { r: Math.max(0.2, Math.max(d.half[0], d.half[2]) * 1.45), on: d }); F.steps = (from?.steps || 0) + 1; if (from?.rules) { F.rules = from.rules; F.tried = from.tried; }
      d.fireOn = F; d.body.wakeUp(); burning.push({ d, F }); api.spread++; if (from?.by === player) law.broke(d, player); return F;
    },
    /** Each frame: the rag, alight in your hand as you draw back, and on its way through the air. */
    tick(dt) {
      const h = player.held, T = player.throwing; if (h && T && kindOf(h.id) === 'molotov' && !h.lit && T.t > BLAZE.molotov.lit) { h.lit = true; flying = h; soundAt('ragLit', h.mesh.position, 1, 14); }
      if (flying && (flying.gone || (flying.body.linvel && !player.held && flying.body.isSleeping()))) flying = null; if (!flying) { fire.torch = null; return; }
      const m = flying.mesh, q = m.quaternion, v = flying.body.linvel(), p = _v.set(0, flying.half[1] + 0.012, 0).applyQuaternion(q).add(m.position), was = fire.torch;
      if (area().water && area().water.surface(p.x, p.z) > p.y && wet(p, p.y)) { flying.lit = false; flying = null; fire.torch = null; return; }
      fire.torch = { x: p.x, y: p.y, z: p.z, vx: player.held === flying ? 0 : v.x, vz: player.held === flying ? 0 : v.z, floor: area().floorAt(p.x, p.y, p.z), k: Math.min(1, (was?.k || 0) + dt * 4) };
    },
    clear() { burning.length = 0; flying = null; fire.torch = null; },
  };
  return api;
}

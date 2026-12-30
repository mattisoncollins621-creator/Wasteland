// Chests that open (phase 4, build 6's second half, D-156). A chest is a box with walls, and a lid on hinges at the back (makeChest in src/models/furniture.js, Area.chest).
// Shut, whatever is in it can be neither seen nor taken; open, it is there to be looked at and taken like anything else that lies about, and it is somebody's.
// You open one with both hands: down to it, the latch, the lid up until it rests against its stop. The hinges are heard, less of them if you are crouched and slow about it.
// Locks are build 7's.
import * as THREE from 'three';

/**
 * reach   metres from its front you can open it, and how far to the side of it; stand: how far from its front your feet are while you do
 * wide    how far back the lid goes, in radians; hands: how far of that your hands go with it
 * secs    [your hands to it, the lid up, the lid down]
 * low     how far your head goes down to it, and leans out over it, to open it and to shut it; loud: metres the hinges are heard, standing and crouched, and the lid coming down
 */
export const CHEST = { reach: [1.35, 0.35], stand: 0.37, wide: 1.72, hands: 1.05, secs: [0.34, 0.92, 0.62], low: [0.68, 0.5], lean: [0.05, 0.3], loud: { open: [5, 2], shut: [8, 3] } };
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const _d = new THREE.Vector3();

/** player; area(); free(): whether your hands are; sound(kind, vol); noise(at, metres); looks(): whether something loose is being looked at. */
export function makeChests({ player, area, free = () => true, sound = () => {}, noise = () => {} }) {
  let job = null;
  /** A point given by the chest (x across it, y up, z out of its front), in the world. */
  const world = (c, x, y, z, out = new THREE.Vector3()) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return out.set(c.pos[0] + x * k + z * s, c.pos[1] + y, c.pos[2] - x * s + z * k); };
  const local = (c, p) => { const s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = p.x - c.pos[0], dz = p.z - c.pos[2]; return [dx * k - dz * s, p.y - c.pos[1], dx * s + dz * k]; };
  const turn = (c) => { c.lid.rotation.x = -c.u * CHEST.wide; c.lid.updateMatrixWorld(true); };
  const solid = (c) => c.top?.setEnabled(c.u < 0.02);
  const api = {
    CHEST, get job() { return job; }, world,
    /** Whether a thing lies in it. */
    holds(c, d) { const t = d.body.translation(), [x, y, z] = local(c, t); return Math.abs(x) < c.w / 2 && Math.abs(z) < c.d / 2 && y > 0 && y < c.h + 0.05; },
    inside: (c) => area().dynamics.filter((d) => !d.gone && api.holds(c, d)),
    /** The chest you are looking at and can reach, or null. */
    near() {
      const A = area(); if (!A?.chests?.length || job || player.swimming || player.ladder || player.sitting || player.held && !player.leftHeld || player.dragging) return null;
      player.forward(_d); const e = player.camera.position; let best = null, far = 2.4;
      for (const c of A.chests) {
        const [x, y, z] = local(c, player.pos); if (Math.abs(y) > 1.6 || z < c.d / 2 - 0.05 || z > c.d / 2 + CHEST.reach[0] || Math.abs(x) > c.w / 2 + CHEST.reach[1]) continue;
        // (Where the way you look meets it: its box, with the lid standing up behind it when it is open.)
        const o = local(c, e), s = Math.sin(c.yaw), k = Math.cos(c.yaw), v = [_d.x * k - _d.z * s, _d.y, _d.x * s + _d.z * k], lo = [-c.w / 2, 0, -c.d / 2 - (c.u > 0.5 ? 0.14 : 0)], hi = [c.w / 2, c.u > 0.5 ? c.h + c.d * 0.9 : c.h, c.d / 2]; let a = 0, b = far;
        for (let i = 0; i < 3 && a <= b; i++) { if (Math.abs(v[i]) < 1e-6) { if (o[i] < lo[i] || o[i] > hi[i]) b = -1; continue; } let t0 = (lo[i] - o[i]) / v[i], t1 = (hi[i] - o[i]) / v[i]; if (t0 > t1) [t0, t1] = [t1, t0]; a = Math.max(a, t0); b = Math.min(b, t1); }
        if (a <= b && a < far) { far = a; best = c; }
      }
      return best;
    },
    /** Open it, or shut it. */
    use(c) {
      if (!c || job || !free()) return false; const open = c.u < 0.5; if (!open) for (const d of api.inside(c)) if (d.body.translation().y - c.pos[1] + Math.min(...d.half) > c.h - 0.03) return false;      // (something is sticking up out of it)
      const [x] = local(c, player.pos), at = Math.max(-c.w / 2 + 0.3, Math.min(c.w / 2 - 0.3, x)), to = world(c, at, 0, c.d / 2 + CHEST.stand); job = { c, open, t: 0, x: at, to, from: [player.pos.x, player.pos.z], heard: false, w: 0 }; player.opening = job; return true;
    },
    stop() { if (job) { const { c, open } = job; c.u = open ? (job.t > CHEST.secs[0] ? 1 : c.u) : job.t > CHEST.secs[0] ? 0 : c.u; turn(c); solid(c); } job = null; player.opening = null; },
    /** Where your two hands are on the lid now, how it is turned, and how far they have hold of it. */
    hold() { const J = job, c = J.c, a = c.u * CHEST.wide, y = c.hb + Math.sin(a) * c.d, z = -c.d / 2 + Math.cos(a) * c.d; return { l: world(c, J.x - 0.17, y, z), r: world(c, J.x + 0.17, y, z), a, yaw: c.yaw, w: J.w, open: J.open }; },
    tick(dt) {
      if (!job) return; const J = job, c = J.c, S = CHEST.secs, reach = S[0], move = J.open ? S[1] : S[2]; if (player.gone || player.down || player.takedown || !area().chests?.includes(c)) { api.stop(); return; }
      J.t += dt; const g = smooth(0, reach, J.t), v = Math.min(1, Math.max(0, (J.t - reach) / move)), P = player.pos;
      if (J.t < reach + 0.05) { P.x = J.from[0] + (J.to.x - J.from[0]) * g; P.z = J.from[1] + (J.to.z - J.from[1]) * g; player.body.setTranslation(P, true); }
      const yaw = Math.atan2(player.camera.position.x - world(c, J.x * 0.6, 0, 0, _d).x, player.camera.position.z - _d.z), q = Math.min(1, dt * 7); if (J.t < reach + move) { player.yaw += Math.atan2(Math.sin(yaw - player.yaw), Math.cos(yaw - player.yaw)) * q; player.pitch += (-0.66 - player.pitch) * q; }
      if (!J.heard && J.t > reach - 0.02) { J.heard = true; const low = player.crouched ? 1 : 0; sound(J.open ? 'chestOpen' : 'chestShut', low ? 0.55 : 1); noise(c.pos, CHEST.loud[J.open ? 'open' : 'shut'][low]); }
      // (Up: slow to start, and it goes over by its own weight at the end. Down: it falls the last of the way.)
      c.u = J.open ? smooth(0, 1, v) * 0.75 + 0.25 * v * v : 1 - (0.35 * v + 0.65 * v * v * v); if (v >= 1) c.u = J.open ? 1 : 0; turn(c);
      const a = c.u * CHEST.wide; J.w = J.open ? g * (1 - smooth(CHEST.hands - 0.25, CHEST.hands + 0.1, a)) : g * (v <= 0 ? 1 : 1 - smooth(0.45, 0.8, v));
      if (J.t >= reach + move + 0.12) { solid(c); job = null; player.opening = null; if (!J.open) for (const d of api.inside(c)) d.body.sleep(); api.done = (api.done || 0) + 1; }
      else if (J.open) c.top?.setEnabled(false);
    },
    /** A new place: every chest in it is shut. */
    enter() { job = null; player.opening = null; for (const c of area()?.chests || []) { c.u = 0; turn(c); solid(c); } },
  };
  return api;
}

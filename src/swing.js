// Things that hang and swing (phase 1 step 2, D-060; the plan: "a sign you walk into swings, hanging lanterns and
// banners sway"): shop signs, the pub's sign, the Cult's banners, the lantern posts' lanterns and the ceiling bulbs on
// their cords. Each is a damped pendulum about its hinge, on one axis (a board on a bar) or two (a lamp on a cord),
// pushed by gusts of wind outside and bumped by the player and by thrown things. A model marks the part that swings
// with userData.swing = { axes, length, damping, wind, max }, with its origin at the hinge; Area.place() takes it out
// of the merged building and keeps it live. Plain arithmetic for a few dozen at most: next to nothing per frame.
import * as THREE from 'three';
import { clothTick } from './models/signs.js';
import { minds, bumped, touches } from './duck.js';

const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };
const _q = new THREE.Quaternion(), _w = new THREE.Vector3(), _c = new THREE.Vector3(), _box = new THREE.Box3();

/** A wooden sign's creak: the least swing (radians) that is heard, the swing of one pushed hard, and the seconds between two creaks. */
export const CREAK = { least: 0.035, hard: 0.22, wait: [2.5, 6.5] };

export class Swinger {
  constructor(obj, { axes = ['x'], length = 0.5, damping = 1.2, wind = 1, max = 0.9, creak = false } = {}) {
    this.obj = obj; this.q0 = obj.quaternion.clone(); this.axes = axes;
    this.world = axes.map((a) => AX[a].clone().applyQuaternion(this.q0));   // each swing axis in the world
    this.a = axes.map(() => 0); this.w = axes.map(() => 0);
    this.k = 9.81 / length; this.c = damping; this.windK = wind; this.max = max; this.length = length;
    this.phase = obj.position.x * 1.7 + obj.position.z * 0.9;              // gusts reach each one a little differently
    obj.updateMatrixWorld(true);
    _box.setFromObject(obj);
    this.center = _box.getCenter(new THREE.Vector3()); this.radius = Math.max(0.15, _box.getSize(_c).length() / 2);
    this.cool = 0;
    this.creaks = !!creak; this.creakT = 1 + Math.random() * 4; this.dir = 0; this.creaked = 0;     // a wooden sign is heard as it swings (D-085)
  }

  /** A push at the hanging part: a horizontal velocity (m/s) turned into swing about each axis. */
  kick(vx, vz, k = 1) {
    // Pushing the bottom of a pendulum along d turns it about (down x d) = (-dz, 0, dx).
    for (let i = 0; i < this.axes.length; i++) {
      const ax = this.world[i];
      this.w[i] += (-vz * ax.x + vx * ax.z) / this.length * 0.6 * k;
    }
  }

  update(dt, wind) {
    for (let i = 0; i < this.axes.length; i++) {
      const ax = this.world[i], push = wind ? (-wind.z * ax.x + wind.x * ax.z) * this.windK : 0;
      this.w[i] += (-this.k * Math.sin(this.a[i]) - this.c * this.w[i] + push) * dt;
      this.a[i] = Math.max(-this.max, Math.min(this.max, this.a[i] + this.w[i] * dt));
    }
    const o = this.obj; o.quaternion.copy(this.q0);
    for (let i = 0; i < this.axes.length; i++) o.quaternion.multiply(_q.setFromAxisAngle(AX[this.axes[i]], this.a[i]));
    if (this.cool > 0) this.cool -= dt;
    // A wooden sign creaks as it turns back at the end of a swing: at once if it was pushed hard, now and then in the wind.
    if (this.creaks) {
      this.creakT -= dt;
      const dir = Math.sign(this.w[0]), amp = Math.abs(this.a[0]);
      if (dir && this.dir && dir !== this.dir && amp > CREAK.least && (this.creakT <= 0 || (amp > CREAK.hard && this.creakT < CREAK.wait[1] - 0.5))) {
        this.creaked = Math.min(1, 0.3 + amp / CREAK.hard * 0.7); this.creakT = CREAK.wait[0] + Math.random() * (CREAK.wait[1] - CREAK.wait[0]);
      }
      if (dir) this.dir = dir;
    }
  }
}

/** The wind outside at time t: a steady breeze off the sea with gusts (a horizontal push per metre of length). */
export function windAt(t, phase, out) {
  const g = 0.35 + 0.35 * Math.sin(t * 0.31 + phase * 0.05) + 0.25 * Math.sin(t * 1.7 + phase) * Math.sin(t * 0.53);
  return out.set(0.35 * g, 0, -1.1 * g);
}

/** Swing everything in a place for one frame: wind (outside only), and bumps from the player's body (feet to head),
 *  from everybody else who walks, runs or falls into it (D-133: `people`; src/duck.js says who goes round it or under
 *  it), and from fast loose things. */
export function updateSwingers(list, dt, t, { outside, player, people = null, dynamics, heard = null }) {
  if (!list.length) return;
  if (outside) clothTick(t, windAt(t, 0, _w).length());
  for (const s of list) {
    let wind = null;
    if (outside) wind = windAt(t, s.phase, _w);
    if (player && s.cool <= 0) {
      const { x, z, feet, head, vx, vz, r } = player, c = s.center;
      const y = Math.max(feet, Math.min(head, c.y));
      if (Math.hypot(c.x - x, c.y - y, c.z - z) < s.radius * 0.7 + r && Math.hypot(vx, vz) > 0.3) { s.kick(vx, vz); s.cool = 0.4; }
    }
    if (people && s.cool <= 0) for (const n of people) {
      const p = n.obj.position, c = s.center; if (Math.abs(p.x - c.x) > 1.8 || Math.abs(p.z - c.z) > 1.8 || p.y > c.y + 0.5 || c.y - p.y > 3) continue;
      if (n.limpNow) {
        // (Falling against it, limp: whichever part of them reaches it.)
        if (!n.rag?.active) continue;
        for (const P of n.rag.parts) { const q = P.body.translation(); if (Math.hypot(q.x - c.x, q.y - c.y, q.z - c.z) > s.radius * 0.7 + 0.12) continue; const v = P.body.linvel(); if (Math.hypot(v.x, v.z) > 0.8) { s.kick(v.x, v.z, 0.6); s.cool = 0.4; break; } }
        if (s.cool > 0) break; continue;
      }
      const v = n._hung; if (!v || n.swim || Math.hypot(v.vx, v.vz) <= 0.3) continue;
      if (minds(n, s) || !touches(n, s)) continue;
      s.kick(v.vx, v.vz); s.cool = 0.4; s.by = n; bumped(n, s); break;
    }
    if (dynamics && s.cool <= 0) {
      for (const d of dynamics) {
        if (d.body.isSleeping()) continue;
        const v = d.body.linvel();
        if (v.x * v.x + v.y * v.y + v.z * v.z < 4) continue;
        const p = d.body.translation();
        if (Math.hypot(p.x - s.center.x, p.y - s.center.y, p.z - s.center.z) < s.radius * 0.8) { s.kick(v.x, v.z, 0.5); s.cool = 0.3; break; }
      }
    }
    s.update(dt, wind);
    if (s.creaked) { heard?.('signCreak', s.center, s.creaked); s.creaked = 0; }
  }
}

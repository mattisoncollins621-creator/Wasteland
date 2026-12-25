// Badly hurt, down and awake (phase 4, build 4's second half, D-138; Matt, Dec 19: "People drop when shot, and scream and panic when they lose a
// limb"; his card, Dec 25: they bleed to death in "about 2 minutes" unless somebody bandages them, faster with a limb gone). They fall limp like anybody
// (src/ragdoll.js); then, where they lie, they come to it: on their back with both hands clamped on the wound, or over onto their front and dragging
// themselves along on their arms, and still at the end. The free library has no crawling and no writhing, so both are made here, on top of the
// first moment of the two clips for getting up (flat on the back, flat on the face), on bones by their names: old bodies and new alike.
import * as THREE from 'three';
import { setupArm, placeArm } from './reach.js';

/**
 * most      people lying hurt at once in a place; over that a last blow kills or knocks out as before
 * odds      how often a round, and a blade, that would have killed leaves them like this instead (never one to the head)
 * low, drops  a round that leaves somebody under this share of their health puts them on the ground, this often
 * left      the share of their health they lie there with
 * time      seconds until they have bled to death: from a wound, and from a limb gone
 * arm       of that time, how much somebody who has lost an arm stays on their feet
 * fall      seconds a fall is given before they come to it (soonest, if they have hit the ground; latest); still: seconds they lie as they fell; first: seconds before they move from there
 * crawl     pace (m/s), how far they mean to get, for how long at a time; stride: metres to one pull of each arm; plant: the share of it that hand is on the ground
 * roll      seconds to turn over; end: the share of their time under which they only lie and hold it; faint: under which they are nearly gone
 * moan      seconds between two moans
 * after     seconds they lie there once they are bandaged; up: the share of their health they get up with
 */
export const WOUNDED = { most: 3, odds: { shot: 0.65, blade: 0.55 }, low: 0.2, drops: 0.6, left: 0.16, time: [[108, 136], [52, 68]], arm: 0.45, fall: [1.3, 2.6], still: [0.4, 1.1], first: [2.5, 5],
  crawl: { pace: 0.36, far: [5, 9], time: [7, 13], often: 0.7 }, stride: 0.56, plant: 0.62, rest: [2.5, 5], roll: 1.15, end: 0.3, faint: 0.1, moan: [3.4, 7.5], after: [9, 14], up: 0.35 };

const rand = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), ease = (u) => u * u * (3 - 2 * u), mix = (a, b, k) => a + (b - a) * k;
const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
const _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _q = Q(), _p = Q(), _w = Q();
const NAMES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r', 'clavicle_l', 'upperarm_l', 'lowerarm_l', 'hand_l', 'clavicle_r', 'upperarm_r', 'lowerarm_r', 'hand_r'];

export class Hurt {
  /** part: what was hit or lost ('body', 'leftArm', ...); at: where, in the world (or null); by: whoever did it; lost: that part is gone. */
  constructor(npc, { part = 'body', at = null, by = null, lost = false, fit = null } = {}) {
    this.n = npc; this.part = part; this.lost = lost; this.by = by; this.k = npc.scale || 1; const B = (this.b = {}); npc.obj.traverse((o) => { if (o.isBone && NAMES.includes(o.name)) B[o.name] ??= o; });
    this.phase = 'fall'; this.t = 0; this.front = false; this.m = 0; this.pain = 1; this.calm = 0; this.seed = Math.random() * 40; this.dist = 0; this.was = null; this.legs = { l: 0, r: 0 }; this.slope = 0; this.lift = 0; this.moanT = rand(1.2, 2.4); this.crawls = 0; this.clock = 0;
    this.arm = {}; for (const [s, sg] of [['l', 1], ['r', -1]]) { const A = (this.arm[s] = setupArm({ w: 0, p: V(), f: V(), n: V(), bent: 1, elbow: V() }, B, s, sg, fit?.[s])); A.sg = sg; A.home = A.upper.position.clone(); }
    this.wound = null; if (at) this.mark(at);
  }
  /** Where it hurts, kept on the nearest bone, so that the hands go to it however they turn. */
  mark(at) {
    const over = { body: ['pelvis', 'spine_01', 'spine_02', 'spine_03'], leftArm: ['upperarm_l', 'lowerarm_l'], rightArm: ['upperarm_r', 'lowerarm_r'], leftLeg: ['thigh_l', 'calf_l'], rightLeg: ['thigh_r', 'calf_r'] }[this.part] || ['spine_02']; let best = null, bd = Infinity;
    this.n.obj.updateWorldMatrix(true, true); for (const nm of over) { const b = this.b[nm]; if (!b || b.scale.x < 0.01) continue; const d = b.getWorldPosition(_a).distanceTo(at); if (d < bd) { bd = d; best = b; } }
    if (best) this.wound = { bone: best, at: best.worldToLocal(_a.set(at.x, at.y, at.z).clone()) };
  }
  has(s, what) { const B = this.b[(what === 'arm' ? 'lowerarm_' : 'calf_') + s]; return !!B && B.scale.x > 0.01 && this.b[(what === 'arm' ? 'upperarm_' : 'thigh_') + s].scale.x > 0.01; }
  get arms() { return (this.has('l', 'arm') ? 1 : 0) + (this.has('r', 'arm') ? 1 : 0); }
  /** The share of their time they have left (1: just hit; and for good once they are bandaged). */
  get left() { const B = this.n.bleed; return B ? clamp(this.n.sheet.health / (B.from || 1)) : 1; }
  get crawling() { return this.phase === 'crawl'; }

  // ---- What they do ----
  tick(dt, area) {
    const n = this.n, W = WOUNDED; this.t += dt; this.clock += dt;
    if (!this.dressed && (this.moanT -= dt) <= 0 && this.phase !== 'fall') { this.moanT = rand(...W.moan) * (this.left < W.end ? 1.5 : 1); if (this.left > W.faint) { this.pain = 1; area.onMoan?.(n, clamp(0.45 + this.left * 0.6)); } }
    this.pain = Math.max(this.dressed ? 0 : 0.12 + 0.5 * this.left, this.pain - dt * 0.55); this.calm += ((this.dressed || this.left < W.faint ? 1 : 0) - this.calm) * Math.min(1, dt * 0.8);
    const P = this.phase, go = (p) => { this.phase = p; this.t = 0; };
    if (P === 'fall') {
      // (Once they have hit the ground and all but stopped: not until the last arm lies still.)
      this.fell = (this.fell || 0) + dt; if (n.limpNow && n.rag?.active && !(this.fell > WOUNDED.fall[0] && n.rag.landed) && this.fell < WOUNDED.fall[1]) { this.t = 0; return; } this.wait ??= rand(...W.still); if (this.t < this.wait) return;
      if (!n.limpNow && !n.rag) return; this.front = !n.rag.lie().back; this.lie(this.front, 0.7); area.onLieHurt?.(n); this.wait = rand(...W.first) * (this.front ? 0.4 : 1); go('lie'); return;
    }
    if (n.blend) this.lift = this.over ? Math.sin(Math.PI * clamp(n.blend.t / n.blend.dur)) * 0.09 * this.k : 0; else { this.lift = 0; this.over = false; }
    // (Being seen to: they keep as still as they can.)
    if (this.tended && !this.dressed) { if (P === 'crawl') { n.agent.resetMoveTarget(); this.goal = null; go('lie'); } else if (this.front && !n.blend) this.turn(); this.wait = Math.max(this.wait, this.t + 1); this.pain = Math.min(this.pain, 0.6); this.place(area); return; }
    const ends = this.dressed || this.left < W.end;
    if (P === 'lie') {
      if (n.blend || this.t < this.wait) { this.place(area); return; }
      if (this.dressed) { if (this.front) { this.turn(); return; } if (this.t > this.dressed.for) { this.over = false; n.mend?.(); return; } }
      else if (!ends && this.arms && this.crawls < 4 && this.to(area)) { if (this.front) go('crawl'); else { this.turn(); this.wait = W.roll + 0.3; } return; }
      else if (this.front && this.t > this.wait + 1.5) { this.turn(); return; }
      this.place(area); return;
    }
    if (P === 'crawl') {
      const C = W.crawl, there = !this.goal || Math.hypot(n.obj.position.x + this.off.x - this.goal.x, n.obj.position.z + this.off.z - this.goal.z) < 0.5;
      if (this.t > this.for || there || ends || this.blocked > 0.8) { this.crawls++; this.goal = null; this.wait = rand(...W.rest) * (ends ? 0.4 : 1); n.agent.resetMoveTarget(); go('lie'); return; }
      this.drag(dt, area);
    }
  }
  /** Somewhere to drag themselves to: away from whoever did it, on ground they could walk on. */
  to(area) {
    if (this.goal) return true; if (this.tried === false || Math.random() > WOUNDED.crawl.often + (this.crawls ? -0.25 : 0.2)) { this.tried = false; return false; }
    const n = this.n, p = n.fightPos(_a), b = this.by?.fightPos?.(_b), head = n.rag.lie().yaw, C = WOUNDED.crawl; let best = null, bs = -Infinity;
    for (let i = 0; i < 9; i++) {
      const a = head + (i - 4) * 0.36, d = rand(...C.far), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d, q = area.onNav(x, n.obj.position.y, z), l = Math.hypot(q.x - p.x, q.z - p.z); if (l < 2 || Math.abs(q.y - n.obj.position.y) > 0.6) continue;
      const way = area.query.computePath({ x: p.x, y: n.obj.position.y, z: p.z }, q); if (!way?.success || way.path.length > 4) continue;
      const s = (b ? ((q.x - b.x) * (p.x - b.x) + (q.z - b.z) * (p.z - b.z)) / (l * (Math.hypot(p.x - b.x, p.z - b.z) || 1)) : 0) - Math.abs(i - 4) * 0.12; if (s > bs) { bs = s; best = q; }
    }
    if (!best) { this.tried = false; return false; } this.goal = { x: best.x, y: best.y, z: best.z }; this.for = rand(...C.time); this.blocked = 0; return true;
  }
  /** One frame of dragging: they go only while an arm on the ground pulls. */
  drag(dt, area) {
    const n = this.n, ag = n.agent, G = this.goal, live = ['l', 'r'].filter((s) => this.has(s, 'arm')), one = live.length === 1, W = WOUNDED, slow = mix(0.55, 1, clamp((this.left - W.end) / 0.5));
    let sp = 0; if (one && this.stroke(live[0]) >= W.plant) this.dist += dt * 0.62 * W.stride * (1 - W.plant) / 0.55; else sp = W.crawl.pace * slow * this.k * (0.55 + 0.9 * Math.sin(Math.PI * ((this.stroke('l') / W.plant) % 1)) ** 2);
    if (this.sent !== G) { this.sent = G; ag.teleport(area.onNav(n.obj.position.x + this.off.x, n.obj.position.y, n.obj.position.z + this.off.z)); n.fightMode(true); ag.requestMoveTarget(G); } ag.maxSpeed = Math.max(0.02, sp);
    const p = ag.position(), x0 = n.obj.position.x + this.off.x, z0 = n.obj.position.z + this.off.z, dx = p.x - x0, dz = p.z - z0, d = Math.hypot(dx, dz), step = Math.min(d, sp * dt * 1.6); this.blocked = sp > 0.1 && d < sp * dt * 0.2 ? this.blocked + dt : 0;
    const v = ag.velocity(); if (Math.hypot(v.x, v.z) > 0.05) { const w = Math.atan2(v.x, v.z), o = Math.atan2(Math.sin(w - n.yaw), Math.cos(w - n.yaw)); n.yaw += clamp(o, -0.7 * dt, 0.7 * dt); }
    this.dist += step; this.at = { x: x0 + (d ? dx / d * step : 0), y: p.y, z: z0 + (d ? dz / d * step : 0) }; this.place(area);
    if ((this.smear = (this.smear || 0) + step) > 0.17) { this.smear = 0; area.onSmear?.(n, this.at, n.yaw); }
  }
  /** Where they are set, by where their hips are; the lie of the ground under them. */
  place(area) {
    const n = this.n, o = n.obj, c = Math.cos(n.yaw), s = Math.sin(n.yaw), H = this.hip; this.off = { x: H.x * c + H.z * s, z: H.z * c - H.x * s }; this.at ??= { x: o.position.x + this.off.x, y: o.position.y, z: o.position.z + this.off.z };
    if ((this.askT = (this.askT || 0) - 1) <= 0) { this.askT = this.phase === 'crawl' ? 5 : 40; const f = this.front ? 1 : -1, r = 0.55 * this.k, y = this.at.y + 0.4, h = area.floorAt(this.at.x + s * r * f, y, this.at.z + c * r * f), t = area.floorAt(this.at.x - s * r * f, y, this.at.z - c * r * f), m = area.floorAt(this.at.x, y, this.at.z); this.lay = { y: Math.max(m, (h + t) / 2 - 0.03), slope: clamp(Math.atan2(h - t, 2 * r), -0.3, 0.3) }; }
    this.slope += (this.lay.slope - this.slope) * 0.15; this.y = this.y == null ? this.lay.y : this.y + (this.lay.y - this.y) * 0.25; o.position.set(this.at.x - this.off.x, this.y, this.at.z - this.off.z);
  }
  /** Over onto the other side. */
  turn() { this.lie(!this.front, WOUNDED.roll); this.over = true; this.phase = 'lie'; this.t = 0; this.wait = WOUNDED.roll + rand(0.2, 1); }
  /** From however they lie, into lying on their front or their back: the clip's first moment, eased into, with what is below on top of it. */
  lie(front, dur) { const n = this.n; this.was = null; this.hip = n.lieInto(front ? 'Rise_Front' : 'LayToIdle', front, dur); this.front = front; this.at = null; this.y = n.obj.position.y; this.askT = 0; this.m = 0;
    // (The clip's own first pose, not the one being eased out of, is what everything below is laid on.)
    const C = n.blend.clip, S = (this.was = { at: n.blend.clipP.clone() }); for (const nm of NAMES) if (C[nm]) S[nm] = C[nm].clone();
  }
  /** Bandaged (by you, or a neighbor): it stops, and after a while they are up, if they can be. */
  dress(by) { if (this.dressed) return false; this.dressed = { by, for: rand(...WOUNDED.after) }; this.n.bleed = null; this.wait = 0; this.goal = null; if (this.phase === 'crawl') { this.n.agent.resetMoveTarget(); this.phase = 'lie'; } if (this.phase === 'lie') this.t = 0; return true; }
  /** Hit, or knelt on: it goes through them. */
  jolt() { this.pain = 1.4; this.moanT = Math.min(this.moanT, 0.5); }
  /** Where the wound is now, in the world (their belly if nobody knows). */
  where(out) { if (this.wound && this.wound.bone.scale.x > 0.01) return this.wound.bone.localToWorld(out.copy(this.wound.at)); return this.b.spine_01.getWorldPosition(out); }

  // ---- How it looks ----
  /** Where an arm is in its pull, 0 to 1. */
  stroke(s) { return (((this.dist / (WOUNDED.stride * this.k) + (s === 'l' ? 0 : 0.5)) % 1) + 1) % 1; }
  before() { const S = this.was; if (!S) return; this.was = null; for (const n of NAMES) if (S[n]) this.b[n].quaternion.copy(S[n]); this.b.pelvis.position.copy(S.at); for (const s of ['l', 'r']) this.arm[s].upper.position.copy(this.arm[s].home); }
  /** Turn a bone about a way in the world. */
  twist(name, axis, a) { const b = this.b[name]; if (!b || !a) return; b.parent.getWorldQuaternion(_p); _w.copy(_p).multiply(b.quaternion).premultiply(_q.setFromAxisAngle(axis, a)); b.quaternion.copy(_p.invert().multiply(_w)); }
  /** Turn a bone so that the one named after it lies along `dir` (in the world), k of the way. */
  aim(name, kid, dir, k = 1) { const b = this.b[name], c = this.b[kid]; if (!b || !c) return; b.getWorldPosition(_a); c.getWorldPosition(_b).sub(_a); if (_b.lengthSq() < 1e-8) return; _b.normalize(); _q.setFromUnitVectors(_b, _d.copy(dir).normalize()); if (k < 1) _q.slerp(_w.identity(), 1 - k); b.parent.getWorldQuaternion(_p); _w.copy(_p).multiply(b.quaternion).premultiply(_q); b.quaternion.copy(_p.invert().multiply(_w)); }
  /** The neck laid along a line `e` radians up from `way` over the ground, and the crown of the head along one `c` up; then the face turned `side` about that. */
  hold(way, e, c, side, tilt = null, by = 0) {
    this.aim('neck_01', 'Head', _e.copy(way).multiplyScalar(Math.cos(e)).addScaledVector(UP, Math.sin(e))); const b = this.b.Head; if (!b) return; b.getWorldQuaternion(_w); _b.set(0, 1, 0).applyQuaternion(_w); _e.copy(way).multiplyScalar(Math.cos(c)).addScaledVector(UP, Math.sin(c)); if (tilt) _e.addScaledVector(tilt, by); _e.normalize();
    _q.setFromUnitVectors(_b, _e); _w.premultiply(_q).premultiply(_q.setFromAxisAngle(_e, side)); b.parent.getWorldQuaternion(_p); b.quaternion.copy(_p.invert().multiply(_w));
  }
  /** A leg with its foot at `foot`, the knee toward `pole`. */
  leg(s, foot, pole) {
    const T = this.b['thigh_' + s], C = this.b['calf_' + s], F = this.b['foot_' + s], h = T.getWorldPosition(V()), l1 = C.getWorldPosition(_a).distanceTo(h), l2 = F.getWorldPosition(_b).distanceTo(_a), to = foot.clone().sub(h), d = clamp(to.length(), Math.abs(l1 - l2) + 0.02, (l1 + l2) * 0.995); to.normalize();
    const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), n = pole.clone().addScaledVector(to, -pole.dot(to)).normalize(), knee = h.clone().addScaledVector(to, x).addScaledVector(n, y), end = h.clone().addScaledVector(to, d);
    this.aim('thigh_' + s, 'calf_' + s, knee.clone().sub(h)); this.aim('calf_' + s, 'foot_' + s, end.sub(knee));
  }
  after(dt, yaw) {
    if (this.phase === 'fall' || !this.hip) return; const B = this.b, S = (this.was = { at: B.pelvis.position.clone() }), k = this.k, t = this.clock + this.seed; for (const n of NAMES) if (B[n]) S[n] = B[n].quaternion.clone();
    const F = _c.set(Math.sin(yaw), 0, Math.cos(yaw)).clone(), R = V().set(-F.z, 0, F.x), G = this.n.obj.position.y, going = this.phase === 'crawl' ? 1 : 0; this.m += (going - this.m) * Math.min(1, dt * 3.2); const m = this.m;
    // (Over the lie of the ground, and lifted a little as they turn over.)
    B.pelvis.getWorldPosition(_a); _a.y += this.lift + 0.012 * k; B.pelvis.position.copy(B.pelvis.parent.worldToLocal(_a)); this.twist('pelvis', R, this.front ? this.slope : -this.slope * -1);
    if (this.front) this.onFront(dt, { F, R, G, m, t }); else this.onBack(dt, { F, R, G, t });
  }
  onFront(dt, { F, R, G, m, t }) {
    const B = this.b, k = this.k, tired = 1 - this.calm, arms = ['l', 'r'].filter((s) => this.has(s, 'arm')), W = WOUNDED, wob = Math.sin(this.dist / (W.stride * k) * Math.PI * 2);
    this.twist('pelvis', UP, wob * 0.13 * m); this.twist('pelvis', F, wob * 0.16 * m);
    // Up on their elbows as they go; down on the ground, cheek to it, when they stop.
    const breath = Math.sin(t * 5.2) * 0.012, up = mix(0.07 + 0.05 * this.pain, 0.5, m) * tired + breath; this.twist('spine_01', R, up * 0.42); this.twist('spine_02', R, up * 0.34); this.twist('spine_03', R, up * 0.24); this.twist('spine_02', UP, -wob * 0.2 * m);
    this.hold(F, mix(-0.12, 0.42, m) + this.slope, mix(0.04, 0.95 + 0.16 * Math.sin(t * 0.9), m) + this.slope, 0.95 * (1 - m) + Math.sin(t * 0.55) * 0.3 * m, R, 0.12 * wob * m);
    for (const s of ['l', 'r']) {
      const side = R.clone().multiplyScalar(s === 'l' ? -1 : 1), A = this.arm[s], u = this.stroke(s), hurt = this.part === (s === 'l' ? 'leftLeg' : 'rightLeg'), whole = this.has(s, 'leg');
      // The knee comes up to the side as the other arm reaches, and pushes; a hurt leg is dragged behind.
      const o = this.stroke(s === 'l' ? 'r' : 'l'), draw = o < 0.5 ? 1 - ease(o / 0.5) : ease(clamp((o - 0.55) / 0.42)), want = (hurt && whole ? 0.06 : whole ? 1 : 0.4) * draw * m + (hurt ? 0 : 0.1) * (1 - m); this.legs[s] += (want - this.legs[s]) * Math.min(1, dt * 9); const x = this.legs[s];
      const a = 0.09 + 0.95 * x, c = 0.02 + 0.3 * x; this.aim('thigh_' + s, 'calf_' + s, _e.copy(F).multiplyScalar(-Math.cos(a)).addScaledVector(side, Math.sin(a)).addScaledVector(UP, this.slope * -0.9 - 0.05)); if (whole) this.aim('calf_' + s, 'foot_' + s, _e.copy(F).multiplyScalar(-Math.cos(c)).addScaledVector(side, -Math.sin(c)).addScaledVector(UP, -0.02 - this.slope * 0.9));
      if (!this.has(s, 'arm')) continue;
      // The hand: on the ground ahead, then drawn back past the shoulder as the body comes up to it, then out again.
      const sh = A.upper.getWorldPosition(V()), pull = W.stride * W.plant; let ahead, high = 0.028, out = 0.05; if (u < W.plant) ahead = 0.45 - pull * (u / W.plant); else { const v = (u - W.plant) / (1 - W.plant); ahead = 0.45 - pull + pull * ease(v); high += 0.1 * Math.sin(Math.PI * v); out += 0.08 * Math.sin(Math.PI * v); }
      const rest = s === (arms.length > 1 ? 'l' : arms[0]) ? { a: 0.2, o: -0.1 } : { a: 0.13, o: 0.17 }; ahead = mix(rest.a, ahead, m); out = mix(rest.o, out, m); high = mix(0.028, high, m);
      A.p.copy(sh).addScaledVector(F, ahead * k).addScaledVector(side, out * k); A.p.y = G + (high + 0.02) * k + this.slope * (ahead + 0.5) * k; A.f.copy(F).addScaledVector(side, mix(rest.o < 0 ? -0.7 : 0.35, -0.12, m)).addScaledVector(UP, u >= W.plant ? -0.25 * m : 0.02).normalize(); A.n.set(0, -1, 0);
      A.elbow.copy(side).multiplyScalar(mix(1, 0.75, m)).addScaledVector(UP, -0.25 * m).addScaledVector(F, -0.25); A.w += (1 - A.w) * Math.min(1, dt * 5); placeArm(A, { fx: F.x, fz: F.z, rx: R.x, rz: R.z });
    }
  }
  onBack(dt, { F, R, G, t }) {
    // (F is the way their feet point: their head lies the other way.)
    const B = this.b, k = this.k, p = Math.min(1.2, this.pain) * (1 - this.calm * 0.85), slow = Math.sin(t * 1.15), slower = Math.sin(t * 0.47 + 1.3), quick = Math.sin(t * 7.3) * Math.max(0, this.pain - 0.75);
    this.twist('pelvis', F, (slow * 0.13 + slower * 0.1) * (0.35 + p * 0.8)); const curl = 0.05 + 0.2 * p + 0.03 * Math.sin(t * 4.6) + quick * 0.03; this.twist('spine_01', R, -curl * 0.4); this.twist('spine_02', R, -curl * 0.45); this.twist('spine_03', R, -curl * 0.35); this.twist('spine_02', F, slower * 0.1 * p);
    const look = clamp(slower * 1.3 + 0.35) * p; this.hold(_c.copy(F).negate().clone(), 0.1 + 0.42 * look - curl * 0.3, 0.06 + 0.8 * look, (1 - look) * (slow * 0.55 + 0.2) + quick * 0.06, R, slower * 0.14);
    const leg = this.part.endsWith('Leg') ? this.part[0] : null;
    for (const s of ['l', 'r']) {
      const side = R.clone().multiplyScalar(s === 'l' ? -1 : 1), mine = leg === s, w = 0.5 + 0.5 * Math.sin(t * (s === 'l' ? 0.83 : 0.71) + (s === 'l' ? 0 : 2.4)), up = (mine ? 0.82 + 0.12 * slow : 0.15 + 0.75 * w * p) * (1 - this.calm * (mine ? 0.45 : 0.9)); this.legs[s] += (up - this.legs[s]) * Math.min(1, dt * 2.6); const x = this.legs[s];
      if (!this.has(s, 'leg')) { this.aim('thigh_' + s, 'calf_' + s, _e.copy(F).multiplyScalar(Math.cos(0.95 * x)).addScaledVector(UP, Math.sin(0.95 * x)).addScaledVector(side, 0.16)); continue; }
      const hip = B['thigh_' + s].getWorldPosition(V()), foot = hip.clone().addScaledVector(F, mix(0.88, 0.4, x) * k).addScaledVector(side, mix(0.09, 0.04, x) * k); foot.y = G + 0.075 * k; this.leg(s, foot, V().copy(UP).addScaledVector(side, 0.22 + 0.2 * slower * p)); this.aim('foot_' + s, 'foot_' + s, F);
    }
    // Both hands on it (one, if the other arm is what is hurt or gone), pressed to them by where the wound lies on them.
    const W = this.where(V()), arm = this.part.endsWith('Arm') ? this.part[0] : null; const mid = V(), n = V();
    if (leg) { const T = B['thigh_' + leg].getWorldPosition(V()), C = B['calf_' + leg].getWorldPosition(V()); if (!this.has(leg, 'leg') || W.distanceTo(T) > 0.4 * k) W.copy(T).lerp(C, this.lost ? 0.8 : 0.72); mid.copy(T).lerp(C, clamp(W.clone().sub(T).dot(C.clone().sub(T)) / C.distanceToSquared(T))); n.copy(UP).multiplyScalar(0.8).addScaledVector(F, -0.5); W.copy(mid).addScaledVector(n.normalize(), 0.085 * k); n.negate(); }
    else if (arm) { const E = B['upperarm_' + arm].getWorldPosition(V()), C = B['lowerarm_' + arm].getWorldPosition(V()); mid.copy(E).lerp(C, this.lost ? 0.85 : 0.55); n.copy(UP); W.copy(mid).addScaledVector(UP, 0.06 * k); n.negate(); }
    else { const P0 = B.pelvis.getWorldPosition(V()), P1 = B.spine_03.getWorldPosition(V()), ax = P1.clone().sub(P0), u = clamp(W.clone().sub(P0).dot(ax) / ax.lengthSq(), 0.05, 1); mid.copy(P0).addScaledVector(ax, u); const o = W.clone().sub(mid).dot(R); mid.addScaledVector(R, clamp(o, -0.09, 0.09)); W.copy(mid).addScaledVector(UP, 0.125 * k); n.set(0, -1, 0); }
    for (const s of ['l', 'r']) {
      const A = this.arm[s], side = R.clone().multiplyScalar(s === 'l' ? -1 : 1); if (!this.has(s, 'arm')) continue; const own = arm === s, free = own || (leg && s !== leg && !this.lost);
      if (own) { A.p.copy(B.spine_01.getWorldPosition(_a)).addScaledVector(side, 0.1 * k).addScaledVector(UP, 0.12 * k); A.f.copy(side).multiplyScalar(-1).addScaledVector(F, 0.3).normalize(); A.n.set(0, -1, 0); A.elbow.copy(side).addScaledVector(UP, -0.4); A.want = 0.9; }
      else if (free && this.calm < 0.5) { const sh = A.upper.getWorldPosition(V()); A.p.copy(sh).addScaledVector(F, (0.32 + 0.04 * slow) * k).addScaledVector(side, 0.2 * k); A.p.y = G + 0.04; A.f.copy(F).addScaledVector(side, 0.25).normalize(); A.n.set(0, -1, 0); A.elbow.copy(side).addScaledVector(UP, 0.4); A.want = 1; }
      else {
        const top = s === 'l' ? 1 : 0; A.f.copy(side).multiplyScalar(-1).addScaledVector(F, leg ? -0.15 : 0.28).normalize(); A.n.copy(n); A.p.copy(W).addScaledVector(A.f, -0.07 * k).addScaledVector(n, -(0.018 + top * 0.02) * k).addScaledVector(side, 0.02 * k).addScaledVector(F, (top ? -0.018 : 0.018) * k); A.p.y += quick * 0.006;
        A.elbow.copy(side).addScaledVector(UP, -0.35).addScaledVector(F, -0.15); A.want = this.dressed ? 1 - this.calm * 0.35 : this.left < WOUNDED.faint ? 0.25 : this.tended ? 0 : 1;
      }
      A.w += (A.want - A.w) * Math.min(1, dt * 3.4); placeArm(A, { fx: F.x, fz: F.z, rx: R.x, rz: R.z });
    }
  }
}

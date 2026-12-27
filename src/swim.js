// Townsfolk in the water (phase 4, build 2, D-125; Matt, Dec 19: "I want the ability to push people into the water").
// Somebody pushed, struck or thrown past an edge goes over it limp, and in with a splash (src/npc.js `goOver`). If they
// have their wits they come up, look for who did it, and swim for the nearest way out (src/watermap.js): a ladder, which
// they climb rung by rung with their hands and feet on it, or the beach, where they get their feet under them and wade.
// They stand and drip for a moment, say what they have to say, and then come after whoever did it, or go home.
// Somebody knocked out floats, and goes under after a while unless they are swum to the beach; somebody who has lost a
// limb or is nearly dead cannot swim, struggles, and then floats as if knocked out. Whoever goes under is gone for good
// (Matt's card, Dec 23: "Gone under for good").
//
// While they are in the water their place in the crowd waits at the way out they are making for: the crowd steers over
// the walking map, and there is none out here. The library's two swims are made about the water's surface (their y is 0
// there), and the water is not see-through, so what is under it never shows.
import * as THREE from 'three';
import { clips, PACE } from './assets.js';
import { FIGHT } from './combat.js';
import { CLIMB } from './ladders.js';
import { WATERMAP } from './watermap.js';

/**
 * past      metres beyond the push itself at which an edge still takes them (their weight is over it by then)
 * push      metres each kind of push carries somebody who is going down with it (a knockout or a death, as well as on
 *           their feet: src/combat.js has theirs), for whether there is an edge within it
 * throw     m/s their body goes over with: at least this much, and enough to be past the edge in `clear` seconds; up: and lifted
 * sink      metres their middle is under the still surface treading water, and swimming; dive: how deep they go in
 * up        seconds from there to the surface; gasp: seconds they tread water before they make for the way out [least, most]
 * pace      metres a second swimming, dressed; turn: radians a second at most; ease: how fast they get going
 * apart     metres swimmers keep from one another; wait: metres off a ladder somebody else is on; clearOf: metres from its
 *           foot that they get out of the way to if they are nearer than that when it is not their turn; way: metres a
 *           second they make way for whoever's turn it is; nearer: metres nearer it somebody has to be to have the turn
 *           off one who is still swimming for it
 * weak      with less than this share of their health they cannot swim for it; struggle: seconds of that before they go limp
 * air       seconds somebody floating knocked out has before they go under; back: how fast that comes back while they are held up
 * deep      metres of water in which somebody lying in it is drowning; under: seconds they take to go
 * round     seconds till somebody saved comes round on the ground [least, most]
 * lost      seconds in the water after which they are put at their way out wherever they are (nobody swims for ever), not
 *           counting those they wait for somebody else to be off the ladder
 * block     seconds that you, afloat at the ladder's foot, keep somebody whose turn it is from it
 */
export const SWIMMER = {
  past: 0.3, push: { blow: 0.75, thrown: 0.9, shot: 0.45, none: 0 }, throw: 2.5, clear: 0.4, up: 1.1,
  sink: [0.03, 0.02], dive: 1.5, rise: 0.95, gasp: [1.1, 2.0], pace: 0.95, turn: 1.9, ease: 2.2, apart: 0.95, wait: 1.9, clearOf: 1.35, way: 1.25, nearer: 0.4,
  weak: 0.15, struggle: 12, air: 30, back: 1.5, deep: 0.5, under: 3.4, round: [5, 8], lost: 150, block: 5,
};
/**
 * Climbing out by a ladder. off: metres their middle is from its wall; pace: metres a second up it, and pulse the share
 * of each rung's rise that comes as one pull; swing: the part of each rung's time in which a hand and a foot move;
 * lift: metres they come off it on the way; hand: how high over a shoulder the lower hand is when it lets go; on, over:
 * seconds to take hold, and to get from the last rungs onto the edge; in: metres in from the edge they then stand;
 * round: seconds more for each radian they have to turn to it first;
 * lean: how far they bend to it (radians); knees: how far apart the knees go (0: straight ahead, 1: out to the side).
 */
export const LADDER = { off: 0.55, pace: 0.55, pulse: 0.45, swing: [0.08, 0.86], lift: 0.08, hand: -0.03, on: 0.6, over: 1.9, in: 0.72, lean: 0.16, knees: 0.42, foot: 0.105, hold: 0.17, wide: 0.12, round: 0.3 };
/** Out of it: seconds they stand and drip [least, most]; wet: how dark their clothes are, and seconds they take to dry;
 *  home: game minutes somebody who goes home to change is away; near: metres within which whoever did it is gone for. */
export const ASHORE = { stand: [2.6, 3.8], wet: 0.42, dry: 170, home: 50, near: 17 };
/** These seven never hit back (Matt's card, Dec 22): they take it, talk, or get away. */
export const NEVER_FIGHT = new Set(['hester', 'faye', 'eli', 'amos', 'price', 'verna', 'corwin']);

const rand = (a, b) => a + Math.random() * (b - a), ease = (u) => u * u * (3 - 2 * u), cl = (u) => Math.max(0, Math.min(1, u)), smooth = (a, b, x) => ease(cl((x - a) / (b - a)));
const turned = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const V = () => new THREE.Vector3(), _a = V(), _b = V(), _c = V(), _d = V(), _e = V(), _UP = new THREE.Vector3(0, 1, 0);
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _qi = new THREE.Quaternion();

/** Turn a bone by `q` (in the world) on top of how it is. */
function turnBone(b, q) { b.parent.getWorldQuaternion(_q3); b.quaternion.copy(_qi.copy(_q3).invert().multiply(q).multiply(_q3).multiply(b.quaternion)); b.updateWorldMatrix(false, true); }

/**
 * Two feet put where they are to stand (a rung, the edge), the knees bent to suit and out to the sides, as anybody's are on a
 * ladder: on top of the clip that plays, and taken off again before the next (as src/stance.js, which is for level ground).
 */
class Feet {
  constructor(obj, scale) {
    const B = {}; obj.traverse((o) => { if (o.isBone) B[o.name] = o; });
    this.scale = scale; this.pelvis = B.pelvis; this.leg = {};
    for (const [s, side] of [['l', 1], ['r', -1]]) this.leg[s] = { side, thigh: B['thigh_' + s], calf: B['calf_' + s], foot: B['foot_' + s], at: V(), w: 0, off: 0 };
    this.bones = [B.pelvis, ...['l', 'r'].flatMap((s) => [this.leg[s].thigh, this.leg[s].calf, this.leg[s].foot])];
    this.clip = this.bones.map((b) => b.quaternion.clone()); this.mine = this.bones.map(() => new THREE.Quaternion(9, 9, 9, 9));
    this.hip = B.pelvis.position.clone(); this.hipMine = new THREE.Vector3(1e9, 0, 0);
  }
  before() { this.bones.forEach((b, i) => { if (b.quaternion.equals(this.mine[i])) b.quaternion.copy(this.clip[i]); }); if (this.pelvis.position.equals(this.hipMine)) this.pelvis.position.copy(this.hip); }
  /** yaw: the way they face; knees: LADDER.knees. */
  after(yaw, knees) {
    this.bones.forEach((b, i) => this.clip[i].copy(b.quaternion)); this.hip.copy(this.pelvis.position);
    const fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz, lz = -fx, L = this.leg;
    this.pelvis.updateWorldMatrix(true, true);
    for (const s of ['l', 'r']) L[s].len ??= L[s].thigh.getWorldPosition(_a).distanceTo(L[s].calf.getWorldPosition(_b)) + L[s].calf.getWorldPosition(_a).distanceTo(L[s].foot.getWorldPosition(_b));
    // (The hips no higher than both feet can be reached from.)
    const p = this.pelvis.getWorldPosition(V()); let down = 0;
    for (const s of ['l', 'r']) { const G = L[s]; if (G.w < 0.02) continue; const H = G.thigh.getWorldPosition(_a), len = G.len * 0.99, flat = Math.hypot(H.x - G.at.x, H.z - G.at.z), high = Math.sqrt(Math.max(0.01, len * len - flat * flat)); down = Math.max(down, (H.y - G.at.y - high) * G.w); }
    if (down > 0) { p.y -= Math.min(down, 0.2); this.pelvis.position.copy(this.pelvis.parent.worldToLocal(p)); this.pelvis.updateWorldMatrix(false, true); }
    for (const s of ['l', 'r']) {
      const G = L[s]; if (G.w < 0.004) { G.off = null; continue; }
      const was = [G.thigh, G.calf, G.foot].map((b) => b.quaternion.clone());
      const H = G.thigh.getWorldPosition(V()), K = G.calf.getWorldPosition(V()), F = G.foot.getWorldPosition(V()), l1 = K.distanceTo(H), l2 = F.distanceTo(K);
      const to = V().subVectors(G.at, H); let d = Math.min(to.length(), (l1 + l2) * 0.998); to.normalize(); d = Math.max(d, Math.abs(l1 - l2) + 0.02);
      const pole = V().set(fx * (1 - knees * 0.6) + lx * G.side * knees, 0.25, fz * (1 - knees * 0.6) + lz * G.side * knees); pole.addScaledVector(to, -pole.dot(to)).normalize();
      const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along)), knee = V().copy(H).addScaledVector(to, along).addScaledVector(pole, out), end = V().copy(H).addScaledVector(to, d);
      turnBone(G.thigh, _q.setFromUnitVectors(K.sub(H).normalize(), knee.clone().sub(H).normalize()));
      const K2 = G.calf.getWorldPosition(V()), F2 = G.foot.getWorldPosition(V());
      turnBone(G.calf, _q.setFromUnitVectors(F2.sub(K2).normalize(), end.clone().sub(K2).normalize()));
      // (The foot flat, its toes ahead and a little out: at rest the bones have the world's own axes.)
      G.calf.getWorldQuaternion(_q3); G.foot.quaternion.copy(_q3.invert().multiply(_q.setFromAxisAngle(_UP, yaw + G.side * 0.16)));
      if (G.w < 1) [G.thigh, G.calf, G.foot].forEach((b, i) => { _q.copy(b.quaternion); b.quaternion.copy(was[i]).slerp(_q, G.w); });
      G.foot.updateWorldMatrix(true, true); G.off = G.foot.getWorldPosition(_a).distanceTo(G.at);
    }
    this.bones.forEach((b, i) => this.mine[i].copy(b.quaternion)); this.hipMine.copy(this.pelvis.position);
  }
}

/** One person in the water, from going over the edge to walking off (`npc.swim`, while their state is 'swim'). */
export class Swim {
  /** by: whoever put them in, or null; how: 'pushed', or 'leapt' (alight, of their own accord: they are flying already);
   *  v: a leap's own speed { x, y, z }. */
  constructor(n, { by = null, how = 'pushed', v = null } = {}) {
    this.n = n; this.by = by; this.how = how; this.phase = how === 'leapt' ? 'leap' : 'fall'; this.t = 0; this.all = 0; this.queued = 0; this.speed = 0; this.stroke = 0; this.v = v;
    this.H = { l: { p: V(), f: V(), n: V(), firm: true }, r: { p: V(), f: V(), n: V(), firm: true } }; this.exit = null; this.said = false; this.hidden = false;
  }
  get area() { return this.n.area; }
  get map() { return this.area.waterMap; }
  surface() { const p = this.n.obj.position; return this.area.water.surface(p.x, p.z); }
  to(phase) { this.phase = phase; this.t = 0; }
  update(dt) {
    this.t += dt; this.all += dt;
    this[this.phase](dt);
    if (this.phase !== 'ashore' && this.phase !== 'climb' && this.phase !== 'over' && this.all - this.queued > SWIMMER.lost && this.n.swim === this) this.putOut();
  }

  // ---- Going in ----
  /** Limp, on the way over and down (src/ragdoll.js): until the water has closed over them. */
  fall() {
    const R = this.n.rag; if (!R) return this.putOut();
    if (R.active && R.wetT > 0) {
      let top = -Infinity; for (const p of R.parts) top = Math.max(top, p.body.translation().y);
      if (top < this.area.water.level - 0.1 || R.wetT > 0.9) this.gone();
      return;
    }
    // (They never got to the water: caught on the edge, or come down in a boat.)
    if (!R.active || this.t > 3.5) this.dry();
  }
  /** Of their own accord: in the air, running still, and in feet first. */
  leap(dt) {
    const n = this.n, o = n.obj.position, v = this.v, A = this.area;
    v.y -= 9.81 * dt; o.x += v.x * dt; o.y += v.y * dt; o.z += v.z * dt;
    n.play('Panic_Run', { fade: 0.1 }); n.current?.setEffectiveTimeScale?.(0.9);
    const s = A.water.surface(o.x, o.z);
    if (o.y < s && !this.wet) { this.wet = true; A.splash?.(o.x, o.z, 1, true); A.onIntoWater?.(n, -v.y); }
    if (o.y < s - 1.75 * n.scale || this.t > 3) this.gone();
  }
  /** Under: whatever pose they went in with is not seen again. They come up treading water. */
  gone() {
    const n = this.n, A = this.area, R = n.rag, M = this.map; let p = n.obj.position;
    if (n.limpNow) { p = R.parts[0]?.body.translation() || p; n.unlimp(); }
    const k = M.near(p.x, p.z, 4), c = k >= 0 && !M.free[M.index(p.x, p.z)] ? M.at(k) : p;
    if (n.burning && !n.burning.out) n.burnOut('water');
    n.obj.position.set(c.x, A.water.surface(c.x, c.z) - SWIMMER.dive, c.z);
    n.play('Swim_Idle_Loop', { fade: 0 }); n.mixer.update(0); n.body.setEnabled(true); n.untouchable = false; n.soak(1);
    this.to('rising'); this.wantYaw = this.by?.fightPos ? this.faceYaw(this.by) : n.yaw; n.yaw = this.wantYaw;
    A.bubbles?.(c.x, c.z, 1);
  }
  rising() {
    const n = this.n, o = n.obj.position, u = cl(this.t / SWIMMER.rise), s = this.surface();
    o.y = s - SWIMMER.dive + (SWIMMER.dive - SWIMMER.sink[0]) * (1 - (1 - u) ** 2);
    if (u > 0.62 && !this.broke) { this.broke = true; this.area.splash?.(o.x, o.z, 0.3, true); this.area.onSurfaced?.(n, this); }
    if (u >= 1) { this.gasp = rand(...SWIMMER.gasp); this.to(this.cannot ? 'struggle' : 'tread'); }
  }
  /** Too badly hurt to swim: a limb gone, or nearly dead of something other than the fire that sent them in (by the
   *  fire-damage table, D-093, water puts a fire out and who dies of it has died before they got there). */
  get cannot() {
    const n = this.n, s = n.sheet; if (n.bleed) return true;
    return s.health < s.maxHealth * SWIMMER.weak && !(n.burnedAt > 0);
  }

  // ---- In the water ----
  float(dt, k, speed = 0) {
    const n = this.n, o = n.obj.position, deep = SWIMMER.sink[0] + (SWIMMER.sink[1] - SWIMMER.sink[0]) * k;
    o.y += (this.surface() - deep * n.scale - o.y) * Math.min(1, dt * 7);
    n.play(speed > 0.28 ? 'Swim_Fwd_Loop' : 'Swim_Idle_Loop', { fade: 0.4 });
    if (speed > 0.28) n.current.setEffectiveTimeScale(Math.max(0.75, speed / SWIMMER.pace));
    // (Each stroke leaves a ring where the hands sweep out; treading water, a small one now and then.)
    const rate = speed > 0.28 ? speed / SWIMMER.pace / clips.Swim_Fwd_Loop.duration : 0.42, was = this.stroke; this.stroke = (this.stroke + dt * rate) % 1;
    if (this.stroke < was) { const f = speed > 0.28 ? 0.35 : 0; this.area.splashes?.ring(o.x + Math.sin(n.yaw) * f, o.z + Math.cos(n.yaw) * f, speed > 0.28 ? 0.95 : 0.6); if (speed > 0.28) this.area.onStroke?.(n); }
  }
  /** Kept apart from the others in the water. Whose turn it is at the ladder is let through: the others make way for them
   *  (Matt, Dec 23: "After pushing multiple people in, they could not climb up the ladder"), sideways if a post is behind them. */
  spread(dt) {
    const o = this.n.obj.position, M = this.map, mine = this.myTurn;
    const step = (x, z) => { const i = M.index(x, z); if (i < 0 || !M.free[i]) return false; o.x = x; o.z = z; return true; };
    const off = (x, z, r, v = 0.8) => {
      const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d > r || d < 1e-3) return;
      const m = Math.min(r - d, dt * v), ux = dx / d, uz = dz / d; if (step(o.x + ux * m, o.z + uz * m)) return;
      if (!step(o.x - uz * m, o.z + ux * m)) step(o.x + uz * m, o.z - ux * m);
    };
    if (!mine) for (const m of this.area.npcs) {
      const S = m.swim; if (m === this.n || !m.obj.visible) continue;
      if (S?.afloat || S?.phase === 'mount' || (S?.phase === 'climb' && S.s < 4) || (m.limpNow && m.rag?.inSea)) off(m.obj.position.x, m.obj.position.z, SWIMMER.apart, S?.myTurn ? SWIMMER.way : 0.8);
    }
    const h = this.area.hero; if (h?.swimming && !(mine && this.t > SWIMMER.block)) off(h.pos.x, h.pos.z, SWIMMER.apart);
  }
  /** Out of sight, or in the air: they notice nothing. low: only their head and shoulders are there to be seen or hit. */
  get under() { return this.phase === 'fall' || this.phase === 'leap' || (this.phase === 'rising' && !this.broke); }
  get low() { return this.afloat || this.phase === 'stand'; }
  get afloat() { return this.phase === 'tread' || this.phase === 'swim' || this.phase === 'wait' || this.phase === 'struggle' || this.phase === 'rising'; }
  faceYaw(who) { const f = who.fightPos(_a), o = this.n.obj.position; return Math.atan2(f.x - o.x, f.z - o.z); }
  turnTo(yaw, dt, most = SWIMMER.turn) { const n = this.n, d = turned(yaw, n.yaw), m = most * dt; n.yaw += Math.max(-m, Math.min(m, d * Math.min(1, dt * 4))); return Math.abs(turned(yaw, n.yaw)); }
  /** Up, and getting their breath: they look for whoever did it, then for the way out. */
  tread(dt) {
    const by = this.by; this.float(dt, 0); this.spread(dt);
    if (by?.fightPos && by.sheet?.alive && !by.gone && this.t < this.gasp * 0.75) this.turnTo(this.faceYaw(by), dt, 3);
    else { const w = this.look(); if (w) this.turnTo(Math.atan2(w.x - this.n.obj.position.x, w.z - this.n.obj.position.z), dt); }
    if (this.t > this.gasp) { this.speed = 0; this.to('swim'); }
  }
  /** Where to swim next (looked for a few times a second). */
  look() {
    const o = this.n.obj.position;
    if (!this.way || this.wayAt == null || this.all - this.wayAt > 0.25) { this.way = this.map.way(o.x, o.z); this.wayAt = this.all; }
    return this.way;
  }
  /** They have the ladder, and are swimming to it. */
  get myTurn() { return this.exit?.kind === 'ladder' && this.exit.by === this.n; }
  /** Whether they may have the ladder now: nobody is on it, and of those in the water for it they are the nearest. (Not the
   *  first to ask: with several in, that can be the one behind all the others, and nobody gets to it.) */
  first(E) {
    if (E.by && (E.by.gone || E.by.swim?.exit !== E)) E.by = null;
    if (this.yours(E)) return false;
    if (E.by === this.n) return true;
    const d = this.toGo(E), has = E.by?.swim;
    if (has && (has.phase !== 'swim' || has.toGo(E) < d + SWIMMER.nearer)) return false;
    for (const m of this.area.npcs) { const S = m.swim; if (S && S !== this && S !== has && (S.phase === 'swim' || S.phase === 'wait') && S.way?.exit === E && S.toGo(E) < d - 1e-6) return false; }
    return true;
  }
  /** You are on it. (Got to first, it is yours: whoever was on their way to it waits.) */
  yours(E) { return this.area.hero?.ladder?.L === E.L; }
  toGo(E) { const o = this.n.obj.position; return Math.hypot(E.x - o.x, E.z - o.z); }
  take(E) { const was = E.by?.swim; if (was && was !== this) was.exit = null; E.by = this.n; this.exit = E; }
  swim(dt) {
    const n = this.n, o = n.obj.position, w = this.look(); if (!w) return this.putOut();
    const E = w.exit, atLadder = E.kind === 'ladder' ? this.toGo(E) : Infinity;
    if (this.exit && (this.exit !== E || this.yours(E))) this.free();
    if (atLadder < SWIMMER.wait + 0.6 && !this.myTurn) {
      if (this.first(E)) { this.take(E); this.t = 0; } else { this.speed = Math.max(0, this.speed - dt * 1.6); if (atLadder < SWIMMER.wait) { this.to('wait'); return; } }
    }
    this.park(E);
    // (Straight to its foot once there is nothing in between: under a pier there are posts.)
    const mine = this.myTurn, direct = mine && (atLadder < 0.9 || this.map.clear(o.x, o.z, E.x, E.z)), tx = direct ? E.x : w.x, tz = direct ? E.z : w.z, d = Math.hypot(tx - o.x, tz - o.z);
    if (mine && atLadder < 0.3) { this.speed = 0; this.to('mount'); return; }
    if (E.kind === 'beach' && this.deepHere() < WATERMAP.stand[1] - 0.05) { this.to('stand'); return; }
    const off = this.turnTo(Math.atan2(tx - o.x, tz - o.z), dt), hurt = Math.max(0.6, n.sheet.moveFactor);
    const want = SWIMMER.pace * hurt * (off > 1.2 ? 0.25 : off > 0.5 ? 0.65 : 1) * (direct ? Math.max(0.3, Math.min(1, d / 0.9)) : 1);
    this.speed += (want - this.speed) * Math.min(1, dt * SWIMMER.ease);
    // (Along the way they face; the last of it, straight to the ladder's foot.)
    const k = direct && d < 1 ? 1 - d : 0, hx = Math.sin(n.yaw) * (1 - k) + (tx - o.x) / (d || 1) * k, hz = Math.cos(n.yaw) * (1 - k) + (tz - o.z) / (d || 1) * k, x = o.x + hx * this.speed * dt, z = o.z + hz * this.speed * dt, M = this.map, i = M.index(x, z);
    if (i >= 0 && (M.free[i] || direct)) { o.x = x; o.z = z; } else { const s = Math.min(d, this.speed * dt); o.x += (tx - o.x) / (d || 1) * s; o.z += (tz - o.z) / (d || 1) * s; }
    this.spread(dt); this.float(dt, 1, this.speed);
  }
  /** Somebody else has the ladder: near it, out of their way, until it is their turn. */
  wait(dt) {
    const o = this.n.obj.position, w = this.look(), E = w?.exit; this.float(dt, 0); this.spread(dt); this.queued += dt;
    if (!E || E.kind !== 'ladder' || this.first(E)) { this.speed = 0; this.to('swim'); return; }
    const d = this.toGo(E); if (d < SWIMMER.clearOf && d > 1e-3) { const x = o.x + (o.x - E.x) / d * 0.35 * dt, z = o.z + (o.z - E.z) / d * 0.35 * dt, i = this.map.index(x, z); if (i >= 0 && this.map.free[i]) { o.x = x; o.z = z; } }
    this.turnTo(Math.atan2(E.L.x - o.x, E.L.z - o.z), dt);
  }
  /** Not able to swim for it: up and under and beating at the water, until they have no more in them. */
  struggle(dt) {
    const n = this.n, o = n.obj.position, T = this.t, tired = cl(T / SWIMMER.struggle);
    this.float(dt, 0); this.spread(dt); n.current?.setEffectiveTimeScale(1.9 - tired * 0.7);
    o.y -= (0.1 + 0.12 * tired) * (0.5 + 0.5 * Math.sin(T * 3.1)) * n.scale * Math.min(1, dt * 7);
    const k = n.scale, fx = Math.sin(n.yaw), fz = Math.cos(n.yaw), s = this.surface(), hurtL = n.sheet.limbs.leftArm <= 0, hurtR = n.sheet.limbs.rightArm <= 0;
    // (The hands come up out of the water by turns and beat down on it.)
    for (const [g, sg, ph] of [[this.H.l, 1, 0], [this.H.r, -1, Math.PI]]) {
      const b = Math.sin(T * (7.5 - tired * 2.5) + ph), x = sg * (0.36 + 0.08 * Math.cos(T * 5)) * k, z = (0.3 + 0.06 * b) * k;
      g.p.set(o.x + fz * x + fx * z, s + (0.12 + 0.24 * b * (1 - tired * 0.6)) * k, o.z - fx * x + fz * z); g.f.set(fx * 0.7 + fz * sg * 0.3, 0.55 * b, fz * 0.7 - fx * sg * 0.3).normalize(); g.n.set(fx * 0.2, -1, fz * 0.2); g.firm = false;
      if (b < -0.85 && !g.hit) { g.hit = true; this.area.splash?.(g.p.x, g.p.z, 0.14 + 0.12 * (1 - tired), false); } else if (b > 0) g.hit = false;
    }
    n.handsOn(hurtL ? null : this.H.l, hurtR ? null : this.H.r, 0, 'water'); this.area.onThrash?.(n, 1 - tired * 0.5);
    if (T > SWIMMER.struggle) { n.handsOn(null); const by = this.by; this.end(); n.goDown(null); n.downBy = by; n.air = SWIMMER.air * 0.5; }
  }

  // ---- Out by the beach ----
  /** How deep the water is over the ground people can walk on here (Infinity: no ground in reach). */
  deepHere() { const o = this.n.obj.position, s = this.surface(), r = this.area.query.findClosestPoint({ x: o.x, y: s - 1.2, z: o.z }, { halfExtents: { x: 0.35, y: 0.9, z: 0.35 } }); if (!r.success) return Infinity; this.ground = r.point; return s - r.point.y; }
  /** Their feet find the ground: from treading water to standing in it. */
  stand(dt) {
    const n = this.n, o = n.obj.position, u = cl(this.t / 0.7);
    if (!this.from) { this.deepHere(); this.from = o.clone(); this.foot = this.ground ? V().copy(this.ground) : o.clone(); n.play('Idle_Loop', { fade: 0.6 }); this.landAt = this.shoreOf(this.foot); this.rise = [o.y, this.foot.y]; }
    o.x = this.from.x + (this.foot.x - this.from.x) * ease(u); o.z = this.from.z + (this.foot.z - this.from.z) * ease(u);
    if (u >= 1) {
      this.from = this.rise = null; o.copy(this.foot); n.agent.teleport(n.area.onNav(o.x, o.y, o.z)); this.wide(true); n.agent.maxSpeed = 0.5;
      n.agent.requestMoveTarget(this.landAt); this.to('wade');
    }
  }
  /** The nearest dry ground from somewhere in the shallows. */
  shoreOf(p) {
    const A = this.area, W = A.water; let best = null, bd = Infinity;
    for (let i = 0; i < 16; i++) for (const r of [2, 4, 6, 8, 11, 14]) {
      const x = p.x + Math.sin(i / 16 * 6.2832) * r, z = p.z + Math.cos(i / 16 * 6.2832) * r, q = A.query.findClosestPoint({ x, y: W.level + 0.6, z }, { halfExtents: { x: 0.4, y: 0.75, z: 0.4 } });
      if (!q.success || q.point.y < W.level + 0.18) continue;
      const d = Math.hypot(q.point.x - p.x, q.point.z - p.z); if (d < bd) { bd = d; best = { x: q.point.x, y: q.point.y, z: q.point.z }; }
    }
    return best || A.onNav(p.x, p.y, p.z);
  }
  /** Walking in through the shallows, slower the deeper it is. */
  wade(dt) {
    const n = this.n, o = n.obj.position, p = n.agent.position(), v = n.agent.velocity(), sp = Math.hypot(v.x, v.z), deep = this.area.water.surface(p.x, p.z) - p.y;
    o.set(p.x, p.y, p.z); n.agent.maxSpeed = PACE[n.walk] * (1 - 0.5 * cl(deep / 1.2)) * Math.max(0.6, n.sheet.moveFactor);
    if (sp > 0.12) this.turnWalk(Math.atan2(v.x, v.z), dt);
    n.stepAt(sp);
    if (deep > 0.15 && (this.ringT = (this.ringT || 0) - dt) <= 0) { this.ringT = 0.75; this.area.splashes?.ring(o.x, o.z, 0.7); this.area.onStroke?.(n, 0.5); }
    this.slow = sp < 0.08 ? (this.slow || 0) + dt : 0;
    if (deep < 0.05 && (Math.hypot(p.x - this.landAt.x, p.z - this.landAt.z) < 0.4 || this.slow > 1) || this.t > 25) this.ashoreNow();
  }
  turnWalk(yaw, dt) { const n = this.n, d = turned(yaw, n.yaw), m = 5 * dt; n.yaw += Math.max(-m, Math.min(m, d * Math.min(1, dt * 7))); }

  // ---- Out by a ladder ----
  /** The hold and the footing of each limb, `s` rungs up (0: a foot on the lowest): one hand and the other foot move
   *  while the other two hold, two rungs at a time, turn about, as anybody climbs. */
  limbs(s) {
    const E = this.exit, { L, I } = E, k = this.n.scale, n0 = Math.floor(s), u = s - n0, up = ease(cl((u - LADDER.swing[0]) / (LADDER.swing[1] - LADDER.swing[0]))), even = ((n0 % 2) + 2) % 2 === 0;
    const Fx = -I.nx, Fz = -I.nz, Lx = Fz, Lz = -Fx, wx = L.x + I.nx * CLIMB.out, wz = L.z + I.nz * CLIMB.out, yOf = (r) => I.low + r * CLIMB.rung;
    this.a ??= Math.round((this.shoulder() + LADDER.hand) / CLIMB.rung);             // (how many rungs the hands are above the feet: by how tall they are)
    for (const [side, sg, moves] of [['l', 1, even], ['r', -1, !even]]) {
      const h = this.H[side], r0 = moves ? n0 + this.a : n0 + this.a + 1, a = this.grip(r0, sg, _a), b = moves ? this.grip(r0 + 2, sg, _b) : a, lift = moves ? LADDER.lift * Math.sin(Math.PI * up) : 0;
      h.p.set(a.x + (b.x - a.x) * (moves ? up : 0) - Fx * lift, a.y + (b.y - a.y) * (moves ? up : 0), a.z + (b.z - a.z) * (moves ? up : 0) - Fz * lift); h.firm = true;
      const rail = yOf(moves && up > 0.5 ? r0 + 2 : r0) > L.top - 0.1;
      h.f.set(Fx, rail ? 0.45 : 0.3, Fz).normalize(); h.n.set(rail ? -Lx * sg : Fx * 0.25, rail ? 0 : -1, rail ? -Lz * sg : Fz * 0.25).normalize(); h.held = !moves || up <= 0 || up >= 1;
    }
    for (const [side, sg, moves] of [['l', 1, !even], ['r', -1, even]]) {
      const G = this.feet.leg[side], r0 = moves ? n0 : n0 + 1, y0 = yOf(r0), y1 = moves ? yOf(r0 + 2) : y0, y = y0 + (y1 - y0) * (moves ? up : 0), out = moves ? 0.1 * Math.sin(Math.PI * up) : 0;
      G.at.set(wx - Fx * (LADDER.foot * k + out) + Lx * sg * LADDER.wide * k, y + 0.0175 + 0.088 * k, wz - Fz * (LADDER.foot * k + out) + Lz * sg * LADDER.wide * k);
      G.want = y0 >= I.low - 0.01 ? 1 : moves && y1 >= I.low - 0.01 ? up : 0; G.held = !moves || up <= 0 || up >= 1;     // (under the last rung a foot hangs free)
    }
  }
  shoulder() { return 1.4 * this.n.scale; }
  /** Where the palm is on rung `r`: the rung, a hand to each side; above the top one, the rails. */
  grip(r, sg, out) {
    const { L, I } = this.exit, Lx = -I.nz, Lz = I.nx, y = I.low + r * CLIMB.rung, rail = y > L.top - 0.1, w = rail ? CLIMB.rail + 0.026 : LADDER.hold;
    return { x: L.x + I.nx * CLIMB.out + Lx * sg * w, y: rail ? Math.min(y + 0.02, L.top + 0.37) : y + 0.02, z: L.z + I.nz * CLIMB.out + Lz * sg * w };
  }
  /** Their hands go to it, and they come round to face it, still in the water. */
  mount(dt) {
    const n = this.n, o = n.obj.position, E = this.exit, { L, I } = E, to = Math.atan2(-I.nx, -I.nz);
    if (!this.from) {
      this.feet = new Feet(n.obj, n.scale); this.from = o.clone(); this.yaw0 = n.yaw; this.round = turned(to, n.yaw); this.on = LADDER.on + Math.abs(this.round) * LADDER.round; n.play('Idle_Loop', { fade: this.on * 0.85 });
      // (As high on it as they float: the hips are where they were, and the feet under them.)
      this.s = Math.max(-3.2, (this.surface() - 1.46 * n.scale - I.low) / CLIMB.rung); this.rise = [o.y, I.low + this.s * CLIMB.rung];
    }
    const u = cl(this.t / this.on), e = ease(u), x = L.x + I.nx * LADDER.off, z = L.z + I.nz * LADDER.off, r = ease(cl(u / 0.8));
    o.x = this.from.x + (x - this.from.x) * e; o.z = this.from.z + (z - this.from.z) * e; n.yaw = this.yaw0 + this.round * r;
    this.limbs(this.s); for (const s of ['l', 'r']) this.feet.leg[s].w = this.feet.leg[s].want * e;
    // (They take hold once it is in front of them: whoever came to it from the side turns first.)
    if (Math.abs(this.round) * (1 - r) < 0.75) n.handsOn(this.H.l, this.H.r, LADDER.lean * e, 'ladder');
    if (u >= 1) { this.from = this.rise = null; n.yaw = to; this.to('climb'); }
  }
  climb(dt) {
    const n = this.n, o = n.obj.position, { L, I } = this.exit, was = Math.floor(this.s), end = I.rungs - 2;
    this.s = Math.min(end, this.s + LADDER.pace * Math.max(0.6, n.sheet.moveFactor) * dt / CLIMB.rung);
    const fr = this.s - Math.floor(this.s), h = this.s - LADDER.pulse * Math.sin(fr * Math.PI * 2) / (Math.PI * 2);
    o.set(L.x + I.nx * LADDER.off, I.low + h * CLIMB.rung, L.z + I.nz * LADDER.off);
    this.limbs(this.s); for (const s of ['l', 'r']) { const G = this.feet.leg[s]; G.w += (G.want - G.w) * Math.min(1, dt * 8); }
    n.handsOn(this.H.l, this.H.r, LADDER.lean, 'ladder');
    if (Math.floor(this.s) > was) this.area.onRung?.(n);
    n.drip(dt, 1);
    if (o.y > this.surface() + 0.15 && !this.poured) { this.poured = true; this.area.onOutOfWater?.(n); }
    // (Somebody standing right where they would come up, you: they hang on at the top a few seconds for you to move.)
    const h0 = this.area.hero; if (this.s >= end && h0 && !h0.gone && !h0.ladder && (this.topWait = (this.topWait || 0) + dt) < 4 && Math.hypot(h0.pos.x - (L.x - I.nx * LADDER.in), h0.pos.z - (L.z - I.nz * LADDER.in)) < 0.6 && Math.abs(h0.pos.y - L.top - 0.95) < 0.6) return;
    if (this.s >= end) { this.top = { p: o.clone(), h: { l: this.H.l.p.clone(), r: this.H.r.p.clone() }, f: { l: this.feet.leg.l.at.clone(), r: this.feet.leg.r.at.clone() }, low: ((end % 2) + 2) % 2 === 0 ? 'r' : 'l' }; this.to('over'); }
  }
  /** Over the edge between the rails: hands on their tops, one foot up onto it, up on that leg, and the other brought in. */
  over(dt) {
    const n = this.n, o = n.obj.position, { L, I } = this.exit, T = this.top, k = n.scale, v = cl(this.t / LADDER.over), Fx = -I.nx, Fz = -I.nz, Lx = Fz, Lz = -Fx;
    const nav = (T.nav ??= this.area.onNav(L.x + Fx * LADDER.in, L.top, L.z + Fz * LADDER.in)), stand = (T.in ??= Math.max(0.45, (nav.x - L.x) * Fx + (nav.z - L.z) * Fz));
    // The body: up over the first foot, then in. (in: metres in from the edge; the last of it straight above where they will stand.)
    const IN = [[0, -LADDER.off], [0.3, -0.36], [0.55, -0.02], [0.78, stand * 0.62], [1, stand]], UP = [[0, T.p.y - L.top], [0.24, T.p.y - L.top + 0.05], [0.52, -0.1], [0.72, 0], [1, 0]];
    const at = (K, x) => { for (let i = 1; i < K.length; i++) if (x <= K[i][0]) { const [a, p] = K[i - 1], [b, q] = K[i]; return p + (q - p) * ease((x - a) / (b - a)); } return K.at(-1)[1]; };
    const inn = at(IN, v), up = at(UP, v); o.set(L.x + Fx * inn, L.top + up, L.z + Fz * inn);
    const foot = (s, to, a, b, high) => { const G = this.feet.leg[s], from = G.at0 ?? T.f[s], u = ease(cl((v - a) / (b - a))), sg = G.side, y1 = L.top + 0.088 * k, tx = L.x + Fx * to + Lx * sg * 0.1 * k, tz = L.z + Fz * to + Lz * sg * 0.1 * k; return { x: from.x + (tx - from.x) * u, y: from.y + (y1 - from.y) * u + high * Math.sin(Math.PI * u), z: from.z + (tz - from.z) * u, u }; };
    const A = T.low, B = A === 'l' ? 'r' : 'l', LA = this.feet.leg[A], LB = this.feet.leg[B];
    if (v < 0.74) { const p = foot(A, 0.17, 0.04, 0.34, 0.12); LA.at.set(p.x, p.y, p.z); T.fa = LA.at.clone(); } else { LA.at0 = T.fa; const p = foot(A, stand + 0.06, 0.76, 0.97, 0.06); LA.at.set(p.x, p.y, p.z); }
    { const p = foot(B, stand - 0.02, 0.42, 0.72, 0.12); LB.at.set(p.x, p.y, p.z); }
    const wane = 1 - smooth(0.9, 1, v); LA.w = LB.w = wane;
    // (The hands press on the rails until they are up over them, then let go: first the side of the second foot.)
    for (const [s, sg, off] of [['l', 1, B === 'l' ? 0.5 : 0.58], ['r', -1, B === 'r' ? 0.5 : 0.58]]) {
      const h = this.H[s], e = ease(cl(v / 0.16)), y = L.top + 0.475; h.gone = v > off;
      h.p.set(T.h[s].x + (L.x + I.nx * 0.07 + Lx * sg * CLIMB.rail - T.h[s].x) * e, T.h[s].y + (y - T.h[s].y) * e, T.h[s].z + (L.z + I.nz * 0.07 + Lz * sg * CLIMB.rail - T.h[s].z) * e);
      h.f.set(Fx, -0.1, Fz).normalize(); h.n.set(-Lx * sg * (1 - e), -e, -Lz * sg * (1 - e)); if (h.n.lengthSq() < 0.01) h.n.set(0, -1, 0); h.n.normalize();
    }
    n.handsOn(this.H.l.gone ? null : this.H.l, this.H.r.gone ? null : this.H.r, 0.12 + 0.4 * Math.sin(Math.PI * cl(v / 0.8)), 'ladder');
    n.drip(dt, 1);
    if (v > 0.6 && this.exit.by === n) this.exit.by = null;      // (off the rungs: the next one can come in to it)
    if (v >= 1) { this.free(); this.feet.before(); this.feet = null; n.handsOn(null); n.agent.teleport({ x: nav.x, y: nav.y, z: nav.z }); this.wide(true); this.ashoreNow(); }
  }
  /** Put on top of the clip, and taken off again (src/npc.js playOn). */
  before() { this.feet?.before(); }
  after() {
    // (From swimming to standing: the two clips are made about different heights, the surface and the ground, so how high
    // they are goes exactly with how far the one has faded into the other.)
    if (this.rise) {
      const n = this.n; let w = 0, all = 0; for (const k in n.actions) { const a = n.actions[k], x = a.isRunning() ? a.getEffectiveWeight() : 0; all += x; if (!k.startsWith('Swim_')) w += x; }
      n.obj.position.y = this.rise[0] + (this.rise[1] - this.rise[0]) * (all > 0 ? w / all : 1);
    }
    this.feet?.after(this.n.yaw, LADDER.knees * (this.phase === 'over' ? 1 - 0.75 * smooth(0.1, 0.45, this.t / LADDER.over) : 1)); }

  // ---- Out of it ----
  ashoreNow() {
    const n = this.n; this.stay = rand(...ASHORE.stand); this.look0 = n.yaw; this.to('ashore'); n.agent.resetMoveTarget(); n.play('Idle_Loop', { fade: 0.3 });
    if (!this.poured) this.area.onOutOfWater?.(n);
    n.dryT = ASHORE.dry; this.fights = this.willFight(); this.does = this.area.onAshore?.(n, this) || null;
    if (this.does?.stay) this.stay = Math.max(this.stay, this.does.stay);
  }
  /** Standing there dripping, turned to whoever did it, seeing to their wet clothes as they speak. */
  ashore(dt) {
    const n = this.n, o = n.obj.position, p = n.agent.position(), by = this.by, k = Math.min(1, dt * 6);
    o.x += (p.x - o.x) * k; o.y += (p.y - o.y) * k; o.z += (p.z - o.z) * k;
    if (by?.fightPos && by.sheet?.alive && !by.gone && Math.hypot(by.fightPos(_a).x - o.x, _a.z - o.z) < 30) this.turnWalk(this.faceYaw(by), dt * 0.6);
    wringOut(n, this.does?.do, this.t, this);
    n.drip(dt, 0.7);
    if (this.t > this.stay) this.leave();
  }
  willFight() {
    const n = this.n, by = this.by; if (!by?.sheet?.alive || by.gone || by === n) return false;
    if (n.person && NEVER_FIGHT.has(n.person.id)) return false;
    if (n.sheet.health < n.sheet.maxHealth * FIGHT.fleeBelow || n.bleed) return false;
    const f = by.fightPos(_a), o = n.obj.position; if (Math.hypot(f.x - o.x, f.z - o.z) > ASHORE.near) return false;
    return !!n.gunman || !!n.person || n.brave;
  }
  /** And then after whoever it was, or home. */
  leave() {
    const n = this.n, by = this.by, A = this.area, fight = this.willFight(); this.end(); n.handsOn(null);
    if (n.gunman) { if (by === A.hero || fight) n.alarm(by); else n.standDown(); return; }
    n.state = 'act'; n.spot = n.constructor.point(n.obj.position, 'stand', n.yaw); n.timer = 0;
    if (fight) { n.spot = null; n.startFight(by); return; }
    n.settle(A);
    if (!n.person && A.fillers && n.agent) { (A.changing ??= new Map()).set(n.index, ASHORE.home); if (n.canBeSent()) n.goHome(A.fillers.door(n.index)); }
  }

  // ---- The rest ----
  /** Their place in the crowd waits, taking up no room, where they will come out. */
  park(E) {
    if (this.parked === E) return; this.parked = E;
    const a = this.n.agent, o = this.n.obj.position, p = E.kind === 'ladder' ? this.area.onNav(E.L.x - E.I.nx * LADDER.in, E.L.top, E.L.z - E.I.nz * LADDER.in) : this.area.onNav(o.x, o.y, o.z);
    this.wide(false); a.teleport(p); a.resetMoveTarget();
  }
  wide(on) { const a = this.n.agent; if (!a) return; if (on) { if (this.was != null) { a.radius = this.was; this.was = null; } } else if (this.was == null) { this.was = a.radius; a.radius = 0.05; } }
  free() { if (this.exit?.by === this.n) this.exit.by = null; this.exit = null; }
  /** Nothing of it is left on them (they are somebody ordinary again, or limp, or gone). */
  end() { const n = this.n; this.free(); this.feet?.before(); this.feet = null; this.wide(true); if (n.handsFor === 'ladder' || n.handsFor === 'water' || n.handsFor === 'wet') n.handsOn(null); if (n.swim === this) n.swim = null; }
  /** A blow, a shove or a round that reaches them in it. Returns true if that is all it does. */
  struck(res, by) {
    const n = this.n, P = this.phase;
    if (P === 'ashore') { this.end(); n.state = 'act'; n.spot = n.constructor.point(n.obj.position, 'stand', n.yaw); return false; }
    if (!n.sheet.alive || res.out) { this.end(); n.downBy = by; if (res.lethal && !n.sheet.alive) n.die(by); else n.goDown(by); return true; }
    if (res.maimed) { if (res.maimed.endsWith('Leg')) this.end(); n.maim(res.maimed, by); n.downBy = by; if (!n.swim) return true; }
    // (On the ladder, or getting over the top of it: a shove or a blow puts them back in.)
    if ((P === 'climb' || P === 'over') && (res.attack === 'shove' || (res.hit && !res.shot)) && n.obj.position.y > this.surface() - 1.1) { const { I } = this.exit; this.end(); n.goOver(by, res, { ux: I.nx, uz: I.nz, d: 0.1 }); }
    else if (this.cannot && P !== 'struggle' && this.afloat) this.to('struggle');
    return true;
  }
  /** Not on the way to anywhere (caught on something, or come down in a boat): they get up where they are and step off. */
  dry() {
    const n = this.n;
    if (!stranded(n)) { const by = this.by; this.end(); n.state = 'down'; n.flat = true; n.timer = rand(0.8, 1.6); n.foe = by?.sheet ? by : null; return; }
    this.aboardFor = n.riseFromLimp(true); this.to('aboard');
  }
  aboard() {
    const n = this.n, o = n.obj.position;
    if (this.t < this.aboardFor + 0.5) return;
    const M = this.map, k = M.near(o.x, o.z, 6); if (k < 0) return this.putOut();
    n.blend = null; n.riseSlide = null; n.prone = false; n.untouchable = true;
    const c = M.at(k), d = Math.hypot(c.x - o.x, c.z - o.z) || 1; n.yaw = Math.atan2(c.x - o.x, c.z - o.z);
    this.v = { x: (c.x - o.x) / d * Math.max(1.6, d / 0.75), y: 2.4, z: (c.z - o.z) / d * Math.max(1.6, d / 0.75) }; this.to('leap');
  }
  /** The last resort: out on the ground at the nearest way out. */
  putOut() {
    const n = this.n, A = this.area; if (n.limpNow) n.unlimp();
    const E = this.look()?.exit, o = n.obj.position, q = E?.kind === 'ladder' ? A.onNav(E.L.x - E.I.nx * LADDER.in, E.L.top, E.L.z - E.I.nz * LADDER.in) : this.shoreOf(o);
    this.free(); this.feet?.before(); this.feet = null; n.handsOn(null); n.agent.teleport(q); this.wide(true); o.set(q.x, q.y, q.z); n.body.setEnabled(true); n.untouchable = false; this.ashoreNow();
  }
}

/** Whether somebody lies (or stands) where there is no walking home from: in a rowboat, on a buoy, on a beam under the pier. */
export function stranded(n) {
  const A = n.area, o = n.obj.position; if (!A.water || o.y > A.water.level + 1.4) return false;
  const q = A.onNav(o.x, o.y, o.z); if (Math.hypot(q.x - o.x, q.z - o.z) > 0.9 || Math.abs(q.y - o.y) > 0.5) return true;
  const E = A.waterMap.exits.find((e) => e.kind === 'ladder'); if (!E) return false;
  const to = A.onNav(E.L.x - E.I.nx * LADDER.in, E.L.top, E.L.z - E.I.nz * LADDER.in), r = A.query.computePath(q, to), end = r.success && r.path?.length ? r.path.at(-1) : null;
  return !end || Math.hypot(end.x - to.x, end.z - to.z) > 1.2;
}

/**
 * What people do about being wet, standing there (the Story side's words say it for some of them: Eli wrings out one sleeve and
 * then the other, Lottie her apron, Amos pats his coat for the receipts, Junie spits out some of the harbor, Faye's teeth
 * chatter). `what`: 'sleeves', 'apron', 'pat', 'spit', 'shiver', or nothing in particular: a hand wiped down the face.
 */
function wringOut(n, what, t, S) {
  const H = S.H, k = n.scale, o = n.obj.position, fx = Math.sin(n.yaw), fz = Math.cos(n.yaw), lx = fz, lz = -fx;
  const p = (h, l, u, f) => h.p.set(o.x + lx * l * k + fx * f * k, o.y + u * k, o.z + lz * l * k + fz * f * k), d = (v, l, u, f) => v.set(lx * l + fx * f, u, lz * l + fz * f).normalize();
  H.l.firm = H.r.firm = false;
  const drops = (x, y, z, every, some) => { const i = Math.floor(t / every); if (i !== S.dropI) { S.dropI = i; n.area.splashes?.drip(x, y, z, n.area.floorAt(o.x, o.y, o.z), some); } };
  if (what === 'sleeves') {
    // One forearm held out across them, the other hand closed round it and drawn down it to the wrist, twisting; then the other.
    const half = 2.1, second = t > half + 0.35, u = cl((t - 0.35 - (second ? half : 0)) / (half - 0.35)), w = Math.sin(t * 9) * 0.5, A = second ? H.r : H.l, B = second ? H.l : H.r, sg = second ? -1 : 1;
    p(A, sg * -0.02, 1.1, 0.4); d(A.f, sg * -0.85, 0.1, 0.5); d(A.n, 0, -1, 0.1);
    const v = 0.5 + 0.5 * Math.cos(u * Math.PI * 3); p(B, sg * (0.1 + 0.1 * v), 1.1 - 0.02 * v, 0.34 - 0.06 * v); d(B.f, sg * 0.2, 0.55 + w * 0.3, 0.8); d(B.n, sg * 0.2, -1, w);
    n.handsOn(H.l, H.r, 0.16, 'wet'); drops(B.p.x, B.p.y - 0.06, B.p.z, 0.22, 2);
  } else if (what === 'apron') {
    // Both fists full of it at the belly, wrung one against the other.
    const w = Math.sin(t * 4.2), down = 0.93 + 0.02 * Math.sin(t * 2.1);
    p(H.l, 0.075, down + 0.025 * w, 0.27); d(H.l.f, -0.75, 0.35 * w, 0.5); d(H.l.n, -0.2, -0.75 * w - 0.2, -0.6);
    p(H.r, -0.075, down - 0.025 * w, 0.27); d(H.r.f, 0.75, -0.35 * w, 0.5); d(H.r.n, 0.2, 0.75 * w - 0.2, -0.6);
    n.handsOn(H.l, H.r, 0.2, 'wet'); drops(H.l.p.x, H.l.p.y - 0.08, H.l.p.z, 0.16, 3);
  } else if (what === 'pat') {
    // Patting himself down: a side, a pocket, the other side, quicker as he goes.
    const at = [[-0.13, 1.24], [0.12, 1.0], [-0.12, 1.0], [0.13, 1.24]], beat = 0.34, i = Math.floor(t / beat), u = (t % beat) / beat, off = 0.09 * Math.abs(Math.cos(u * Math.PI));
    for (const [h, sg, q] of [[H.l, 1, at[(i + 1) % 4]], [H.r, -1, at[i % 4]]]) { p(h, sg * Math.abs(q[0]) * 0.8, q[1], 0.175 + off * (i % 2 === (sg > 0 ? 0 : 1) ? 1 : 0.25)); d(h.f, -sg * 0.8, 0.35, 0.1); d(h.n, -sg * 0.1, 0, -1); }
    n.handsOn(H.l, H.r, 0.14, 'wet');
  } else if (what === 'spit') {
    // Bent over with a hand on a knee, a mouthful of harbor out, then the back of the hand across the mouth.
    const bend = smooth(0, 0.45, t) * (1 - smooth(1.3, 1.9, t)), wipe = smooth(1.5, 1.8, t) * (1 - smooth(2.4, 2.8, t));
    p(H.l, 0.16, 0.78, 0.26); d(H.l.f, 0, -0.6, 0.8); d(H.l.n, 0, -1, -0.4); p(H.r, 0.02 - 0.12 * smooth(1.75, 2.3, t), 1.5, 0.2); d(H.r.f, 0.8, 0.35, 0.1); d(H.r.n, 0, -0.1, 1);
    n.handsOn(bend > 0.25 ? H.l : null, wipe > 0.2 ? H.r : null, 0.75 * bend, 'wet');
    if (t > 0.75 && !S.spat) { S.spat = true; const h = n.headAt(_c); n.area.splashes?.spray(h.x + fx * 0.13, h.y - 0.03, h.z + fz * 0.13, fx * 1.6, 0.3, fz * 1.6, n.area.floorAt(o.x, o.y, o.z), 9); }
  } else if (what === 'shiver') {
    // Arms held tight across them, shaking.
    const s = Math.sin(t * 38) * 0.006, q = Math.sin(t * 31 + 1) * 0.005; p(H.l, -0.1 + s, 1.16 + q, 0.2); d(H.l.f, -0.9, 0.3, 0.1); d(H.l.n, 0, 0, -1); p(H.r, 0.1 + q, 1.1 + s, 0.22); d(H.r.f, 0.9, 0.3, 0.1); d(H.r.n, 0, 0, -1);
    n.handsOn(H.l, H.r, 0.1 + s * 3, 'wet');
  } else {
    // A hand wiped down the face and shaken off.
    const u = smooth(0.25, 0.6, t) * (1 - smooth(1.6, 1.95, t)), v = smooth(0.6, 1.15, t), f = smooth(1.15, 1.4, t);
    p(H.r, -0.02 - 0.24 * f, 1.62 - 0.16 * v - 0.4 * f, 0.17 + 0.14 * f); d(H.r.f, 0.45 - 0.6 * f, 0.85 - 1.3 * f, 0.2 + 0.5 * f); d(H.r.n, 0, 0, -1 + 0.6 * f);
    n.handsOn(null, u > 0.3 ? H.r : null, 0.12 * u, 'wet'); if (f > 0 && f < 1) drops(H.r.p.x, H.r.p.y, H.r.p.z, 0.08, 1);
  }
}

/**
 * Somebody lying limp in the water, each frame: they ride the swell; knocked out, they have SWIMMER.air seconds unless
 * they are held up, and then they go under. Returns true once they are gone.
 */
export function afloat(n, dt, area) {
  const R = n.rag, o = n.obj.position, W = area.water; if (!R || !W) return false;
  if (R.frozen) { const s = W.surface(o.x, o.z); if (n.rideAt == null) n.rideAt = o.y - s; o.y = s + n.rideAt; } else n.rideAt = null;
  if (n.state !== 'down') return false;
  const ground = area.floorAt(o.x, W.level + 0.2, o.z), deep = ground < W.level - 0.01 && W.level + 0.2 - ground < 3.4 ? W.level - ground : ground >= W.level - 0.01 && ground < W.level + 0.19 ? 0 : 9;
  if (deep < SWIMMER.deep) return false;
  // (Only knocked flat, and rolled in: they have their wits, and swim.)
  if (n.flat) { const by = n.foe; n.flat = false; n.state = 'swim'; n.swim = new Swim(n, { by }); if (!R.active) n.swim.gone(); else R.over = true; area.onOver?.(n, by, { hit: true, rolled: true }); return false; }
  n.air ??= SWIMMER.air; n.timer = Math.max(n.timer, 6); n.dunked = true; n.soak(1);
  if (R.hold) { n.air = Math.min(SWIMMER.air, n.air + dt * SWIMMER.back); return false; }
  n.air -= dt; if (n.air > 0) return false;
  // (Somebody nothing can kill comes round as they go under, and swims: PROTECT in src/npc.js, D-133.)
  if (n.spared) { const by = n.downBy; n.air = null; n.sheet.health = Math.max(n.sheet.health, n.sheet.maxHealth * 0.35); n.state = 'swim'; n.swim = new Swim(n, { by: by?.sheet ? by : null }); if (!R.active) n.swim.gone(); else R.over = true; area.onComeRound?.(n); return false; }
  // Under: they settle, and the water closes over them.
  const U = (n.sinking ??= { t: 0, from: null }); if (R.active) R.freeze(false);
  U.t += dt; U.from ??= n.rideAt ?? 0; const u = cl(U.t / SWIMMER.under); n.rideAt = U.from - 1.7 * u * u; o.y = W.surface(o.x, o.z) + n.rideAt;
  if ((U.b = (U.b || 0) - dt) <= 0) { U.b = 0.5; area.bubbles?.(o.x, o.z, 0.6); }
  if (!U.told) { U.told = true; area.onGoingUnder?.(n); }
  if (u >= 1) { n.drown(); return true; }
  return false;
}

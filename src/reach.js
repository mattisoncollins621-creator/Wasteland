// Hands on what they are doing (D-120; Matt, Dec 22: "we need to try and make it so that people actually look like
// they are doing the task they are doing"). The clips move a person's arms through the air; this puts the hands on the
// thing itself: a crate's sides, a cart's handles, a body being washed. Two bones and a wrist (inverse kinematics):
// the palm goes to a point, the elbow follows. The player's own arms (src/body.js) are placed by the same sum.
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _ax = new THREE.Vector3();
/** How far a shoulder comes forward for a hand to reach what is just out of the arm's length. */
export const SHRUG = 0.16;
/** A rotation that takes direction a to direction b, applied on top of q (so q's roll is kept). */
const swing = (q, from, to, out) => out.setFromUnitVectors(from, to).multiply(q);

/** An arm as `placeArm` needs it, from a skeleton at rest: its bones, lengths, and the hand's own directions
 *  (fingers: along the hand; palm: out of it; in the hand bone's own space). sg: 1 the left arm, -1 the right. */
export function setupArm(A, B, s, sg, fit = null) {
  A.clav = B['clavicle_' + s]; A.upper = B['upperarm_' + s]; A.lower = B['lowerarm_' + s]; A.hand = B['hand_' + s];
  A.c1 = A.lower.position.clone().normalize(); A.c2 = A.hand.position.clone().normalize();
  // Lengths as they are in the world (a build makes arms a little longer or shorter).
  const wu = A.upper.getWorldPosition(new THREE.Vector3()), wl = A.lower.getWorldPosition(new THREE.Vector3()), wh = A.hand.getWorldPosition(new THREE.Vector3());
  A.l1 = wl.distanceTo(wu); A.l2 = wh.distanceTo(wl);
  const fingers = fit ? new THREE.Vector3(...fit.y) : A.c2.clone(), palm = fit ? new THREE.Vector3(...fit.z) : new THREE.Vector3(-sg, 0, 0);
  palm.addScaledVector(fingers, -palm.dot(fingers)).normalize();
  // (What turns the hand bone so the fingers point one way and the palm faces another.)
  A.restInv = new THREE.Matrix4().makeBasis(fingers, palm, new THREE.Vector3().crossVectors(fingers, palm)).invert();
  A.side = -sg; A.rest = A.upper.position.clone();
  return A;
}

/**
 * Put the wrist of arm `A` at A.p with the fingers along A.f and the palm facing A.n, as far as A.w says (0: as the
 * clip has it, 1: there). The elbow hangs down and out to its own side, a little behind (fx, fz: the way the person
 * faces; rx, rz: their right). What is just past the arm's length the shoulder goes forward for, as yours does (the
 * outfits' arms are short). A.elbow, A.bent: a way for the elbow to point instead (in the world), and how far it does (0..1).
 */
export function placeArm(A, { fx, fz, rx, rz }) {
  const S = A.upper.getWorldPosition(_a), parentQ = A.clav.getWorldQuaternion(_q);
  const to = _b.subVectors(A.p, S); let d = to.length();
  const max = (A.l1 + A.l2) * 0.985, min = Math.abs(A.l1 - A.l2) + 0.02;
  to.normalize();
  if (d > max) {
    const more = Math.min(d - max, SHRUG) * A.w;
    S.addScaledVector(to, more); d -= more;
    A.upper.position.copy(A.clav.worldToLocal(_c.copy(S)));
  }
  A.short = Math.max(0, d - max);                                  // (metres the hand falls short of what it reaches for)
  d = Math.max(min, Math.min(max, d));
  const pole = _c.set(rx * A.side * 0.55 - fx * 0.3, -1, rz * A.side * 0.55 - fz * 0.3);
  // (Somewhere of its own while it is drawn back for a swing or comes round in a hook: up and out, not hanging. D-136.)
  if (A.bent > 0.01) pole.multiplyScalar(1 - A.bent).addScaledVector(A.elbow, A.bent);
  pole.addScaledVector(to, -pole.dot(to)).normalize();
  const along = (A.l1 * A.l1 - A.l2 * A.l2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, A.l1 * A.l1 - along * along));
  const E = _d.copy(S).addScaledVector(to, along).addScaledVector(pole, off);
  const T = _e.copy(S).addScaledVector(to, d);
  // Upper arm: from how the shoulder girdle sits now, swung to point at the elbow. Forearm: on from there to the wrist.
  const e1 = E.clone().sub(S).normalize(), e2 = T.clone().sub(E).normalize();
  const Qu = swing(parentQ, A.c1.clone().applyQuaternion(parentQ), e1, new THREE.Quaternion());
  const Ql = swing(Qu, A.c2.clone().applyQuaternion(Qu), e2, new THREE.Quaternion());
  // The hand: fingers along f, palm facing n. Its twist about the forearm is given to the forearm (as a real
  // forearm turns), so the wrist bends but does not wring.
  const f = A.f, n = _c.copy(A.n).addScaledVector(f, -A.n.dot(f)).normalize();
  _m.makeBasis(f, n, _b.crossVectors(f, n)).multiply(A.restInv);
  const Qh = _q2.setFromRotationMatrix(_m);
  const rel = _q3.copy(Ql).invert().multiply(Qh);                 // forearm to hand
  const ax = A.c2, dot = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z;
  const tw = new THREE.Quaternion(ax.x * dot, ax.y * dot, ax.z * dot, rel.w);
  if (tw.lengthSq() < 1e-8) tw.identity(); else tw.normalize();
  Ql.multiply(tw);
  const qu = parentQ.clone().invert().multiply(Qu), ql = Qu.clone().invert().multiply(Ql), qh = Ql.clone().invert().multiply(Qh);
  A.upper.quaternion.slerp(qu, A.w); A.lower.quaternion.slerp(ql, A.w); A.hand.quaternion.slerp(qh, A.w);
}

/**
 * A townsperson's hands put to something. Each frame, whoever gives them the work says where (`to`): for each hand
 * { p: the point the palm is on, f: the way the fingers point, n: the way the palm faces }, or null to let it go; and
 * how far they bend over it (`lean`, radians). It eases in and out by itself.
 *
 * The clips' player (THREE.AnimationMixer) writes a bone only when its own value for it has changed, so what is put
 * on top of a clip is taken off again before the clips are played on (`before`), or it would pile up frame by frame.
 */
export const REACH = { ease: 9, turn: 26, follow: 20, palm: 0.075, thick: 0.02, lean: 0.75 };
export class Reach {
  constructor(obj, fit, scale = 1) {
    const B = {}; obj.traverse((o) => { if (o.isBone) B[o.name] = o; });
    this.obj = obj; this.scale = scale; this.arm = {}; this.lean = 0; this.twist = 0; this.goal = { l: null, r: null, lean: 0, twist: 0 };
    /** Metres of nothing to do with their work: how far they bend their back to go under something (src/duck.js). */
    this.dip = 0;
    /** And how far over to one side their back hangs (somebody drunk: src/drunks.js). */
    this.loll = 0; this.over = 0;
    for (const [s, sg] of [['l', 1], ['r', -1]]) this.arm[s] = setupArm({ w: 0, p: new THREE.Vector3(), f: new THREE.Vector3(0, 0, 1), n: new THREE.Vector3(0, -1, 0), set: false }, B, s, sg, fit?.[s]);
    this.spine = ['spine_01', 'spine_02', 'spine_03'].map((n) => B[n]).filter(Boolean);
    this.bones = [...this.spine, ...['l', 'r'].flatMap((s) => [this.arm[s].upper, this.arm[s].lower, this.arm[s].hand])];
    this.clip = this.bones.map((b) => b.quaternion.clone()); this.mine = this.bones.map(() => new THREE.Quaternion(9, 9, 9, 9));
  }
  /** twist: how far the shoulders are turned (radians, toward their left). A hand's goal may say `drive` (0..1): then the arm is
   *  exactly that much its own and not the clip's, with no easing of its own (a blow: src/blows.js). */
  to(l, r, lean = 0, twist = 0) { this.goal.l = l; this.goal.r = r; this.goal.lean = lean; this.goal.twist = twist; }
  /** Nothing asked of them and nothing left to ease away. */
  get idle() { return !this.goal.l && !this.goal.r && !this.goal.lean && !this.goal.twist && !this.dip && !this.loll && Math.abs(this.over) < 0.004 && Math.abs(this.twist) < 0.004 && this.arm.l.w < 0.004 && this.arm.r.w < 0.004 && Math.abs(this.lean) < 0.004; }
  /** Before the clips are played on: what was put on top of them is taken off. */
  before() {
    this.bones.forEach((b, i) => { if (b.quaternion.equals(this.mine[i])) b.quaternion.copy(this.clip[i]); });
    for (const s of ['l', 'r']) this.arm[s].upper.position.copy(this.arm[s].rest);
  }
  /** After them: bent over the work, and the hands on it. yaw: the way they face. */
  after(dt, yaw) {
    this.bones.forEach((b, i) => this.clip[i].copy(b.quaternion));
    const fx = Math.sin(yaw), fz = Math.cos(yaw), rx = -Math.cos(yaw), rz = Math.sin(yaw), G = this.goal, k = Math.min(1, dt * REACH.ease);
    this.lean += (G.lean + this.dip - this.lean) * k; this.twist += (G.twist - this.twist) * Math.min(1, dt * REACH.turn);
    this.over += (this.loll - this.over) * k;
    if (Math.abs(this.lean) > 0.003 || Math.abs(this.twist) > 0.003 || Math.abs(this.over) > 0.003) for (const b of this.spine) {
      b.parent.getWorldQuaternion(_q); _q2.copy(_q).multiply(b.quaternion);
      _q2.premultiply(_q3.setFromAxisAngle(_ax.set(fz, 0, -fx), this.lean / this.spine.length));
      if (Math.abs(this.over) > 0.003) _q2.premultiply(_q3.setFromAxisAngle(_ax.set(fx, 0, fz), this.over / this.spine.length));
      if (Math.abs(this.twist) > 0.003) _q2.premultiply(_q3.setFromAxisAngle(_ax.set(0, 1, 0), this.twist / this.spine.length));
      b.quaternion.copy(_q.invert()).multiply(_q2);
    }
    for (const s of ['l', 'r']) {
      const A = this.arm[s], g = G[s];
      if (g?.drive != null) A.w = g.drive; else A.w += ((g ? 1 : 0) - A.w) * k;
      if (g) {
        // (The palm's middle on the point: the wrist is back along the fingers and off it by the hand's thickness.)
        const n = _c.copy(g.n).addScaledVector(g.f, -g.n.dot(g.f)).normalize();
        const p = _a.copy(g.p).addScaledVector(g.f, -REACH.palm * this.scale).addScaledVector(n, -REACH.thick * this.scale), e = A.set ? Math.min(1, dt * REACH.follow) : 1;
        A.p.lerp(p, e); A.f.lerp(g.f, e).normalize(); A.n.lerp(n, e).normalize(); A.set = true;
        // (What moves with them, a handle or a crate, is followed exactly once the hand is on it.)
        if (g.drive != null || (g.firm && A.w > 0.9)) { A.p.copy(p); A.f.copy(g.f); A.n.copy(n); }
        A.bent = g.bent || 0; if (A.bent) (A.elbow ??= new THREE.Vector3()).copy(g.elbow);
      }
      if (A.w < 0.004) { A.set = false; continue; }
      placeArm(A, { fx, fz, rx, rz });
    }
    this.bones.forEach((b, i) => this.mine[i].copy(b.quaternion));
  }
  /** Where the middle of a palm is just now (what they hold goes there). */
  palm(s, out) { const A = this.arm[s]; return A.hand.getWorldPosition(out).addScaledVector(A.f, REACH.palm * this.scale).addScaledVector(A.n, REACH.thick * this.scale); }
  /** For the checks: how far each hand is from what it was put to (metres), or null. */
  off() {
    const o = {};
    for (const s of ['l', 'r']) { const A = this.arm[s], g = this.goal[s]; if (!g) { o[s] = null; continue; } const n = _c.copy(g.n).addScaledVector(g.f, -g.n.dot(g.f)).normalize(); o[s] = A.hand.getWorldPosition(_a).sub(_b.copy(g.p).addScaledVector(g.f, -REACH.palm * this.scale).addScaledVector(n, -REACH.thick * this.scale)).length(); }
    return o;
  }
}

// Legs that belong to the work (D-123; Matt, Dec 22: "The motion of lottie splitting wood could look a little better").
// On top of whatever clip a townsperson plays, their two feet stand where they are put, and stay there: apart for a
// swing, stepping one after the other as they turn. Their hips go down, forward or back over them, and the knees bend to
// suit. It goes with src/reach.js, which puts the hands to something and bends the back: hips and legs here, first.
import * as THREE from 'three';

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0), _ax = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _qi = new THREE.Quaternion();
const turned = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b)), ease = (u) => u * u * (3 - 2 * u);

/** step: seconds a step takes; lift: how high the foot is picked up; off, turn: how far a foot may be from where it belongs
 *  (metres, radians) before it steps; leash: how far from under them it may ever be left; ease: how fast it comes on and goes; follow: how fast the hips go after the feet; toes: how far they point out (radians). */
export const STANCE = { step: 0.3, lift: 0.07, off: 0.13, turn: 0.42, ease: 7, follow: 5, toes: 0.24, straight: 0.992, leash: 0.46 };

/** Turn a bone by `q` (in the world) on top of how it is. */
function turnBone(b, q) { b.parent.getWorldQuaternion(_q3); b.quaternion.copy(_qi.copy(_q3).invert().multiply(q).multiply(_q3).multiply(b.quaternion)); }

export class Stance {
  constructor(obj, scale = 1) {
    const B = {}; obj.traverse((o) => { if (o.isBone) B[o.name] = o; });
    this.obj = obj; this.scale = scale; this.w = 0; this.on = false; this.pelvis = B.pelvis;
    this.leg = {}; for (const [s, side] of [['l', 1], ['r', -1]]) this.leg[s] = { side, thigh: B['thigh_' + s], calf: B['calf_' + s], foot: B['foot_' + s], at: null, step: null };
    this.bones = [B.pelvis, ...['l', 'r'].flatMap((s) => [this.leg[s].thigh, this.leg[s].calf, this.leg[s].foot])];
    this.clip = this.bones.map((b) => b.quaternion.clone()); this.mine = this.bones.map(() => new THREE.Quaternion(9, 9, 9, 9));
    this.hip = B.pelvis.position.clone(); this.hipMine = new THREE.Vector3(1e9, 0, 0);
    /** What is asked: down, ahead (metres the hips go), tip, twist (radians they bend and turn), apart, lead (metres the feet
     *  stand apart, and the left ahead of the right), go (metres they step up to the thing from where they stand). Moving about in
     *  a fight (D-133): vx, vz (metres a second they are going: a foot is put down that much ahead of them), quick (seconds a step takes). */
    this.goal = { down: 0, ahead: 0, tip: 0, twist: 0, apart: 0.3, lead: 0, go: 0, vx: 0, vz: 0, quick: 0 }; this.went = 0;
  }
  get idle() { return !this.on && this.w < 0.004; }
  /** Before the clips are played on: what was put on top of them is taken off (src/reach.js, `before`). */
  before() {
    this.bones.forEach((b, i) => { if (b.quaternion.equals(this.mine[i])) b.quaternion.copy(this.clip[i]); });
    if (this.pelvis.position.equals(this.hipMine)) this.pelvis.position.copy(this.hip);
  }
  /** After them: the hips, then each leg to its foot. yaw: the way they face; ground: the height they stand at. */
  after(dt, yaw, ground) {
    this.bones.forEach((b, i) => this.clip[i].copy(b.quaternion)); this.hip.copy(this.pelvis.position);
    this.w += ((this.on ? 1 : 0) - this.w) * Math.min(1, dt * STANCE.ease); const G = this.goal, w = this.w, k = this.scale;
    this.went += (G.go - this.went) * Math.min(1, dt * STANCE.follow);
    if (w < 0.004) { this.went = 0; this.leg.l.at = this.leg.r.at = null; this.bones.forEach((b, i) => this.mine[i].copy(b.quaternion)); this.hipMine.copy(this.pelvis.position); return; }
    const o = this.obj.position, fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz, lz = -fx;                           // ahead, and to their left
    // Where each foot is in the clip just now (the ankle, and how the foot is turned), before the hips are moved.
    for (const s of ['l', 'r']) { const L = this.leg[s]; L.was = L.foot.getWorldPosition(L.was || new THREE.Vector3()); L.rot = L.foot.getWorldQuaternion(L.rot || new THREE.Quaternion()); }
    this.feet(dt, yaw, o, lx, lz, fx, fz, G, k);
    // The hips: moved, tipped and turned.
    const p = this.pelvis.getWorldPosition(_a); const on = (G.ahead + this.went) * k * w; p.x += fx * on; p.z += fz * on; p.y -= G.down * k * w;
    // (No lower than asked, but low enough for both feet to be reached.)
    for (const s of ['l', 'r']) { const L = this.leg[s], T = this.target(L, s, w, _b), H = L.thigh.getWorldPosition(_c).sub(this.pelvis.getWorldPosition(_d)).add(p), len = this.length(L), flat = Math.hypot(H.x - T.x, H.z - T.z), high = Math.sqrt(Math.max(0.01, len * len - flat * flat)); if (H.y - T.y > high) p.y -= H.y - T.y - high; }
    this.pelvis.position.copy(this.pelvis.parent.worldToLocal(p));
    if (G.tip || G.twist) { _q.setFromAxisAngle(_up, G.twist * w); _q2.setFromAxisAngle(_ax.set(fz, 0, -fx), G.tip * w); turnBone(this.pelvis, _q.multiply(_q2)); }
    this.pelvis.updateWorldMatrix(true, true);
    for (const s of ['l', 'r']) this.place(this.leg[s], this.target(this.leg[s], s, w, _b), yaw, w);
    this.bones.forEach((b, i) => this.mine[i].copy(b.quaternion)); this.hipMine.copy(this.pelvis.position);
  }
  length(L) { return (L.len ??= (L.thigh.getWorldPosition(new THREE.Vector3()).distanceTo(L.calf.getWorldPosition(new THREE.Vector3())) + L.calf.getWorldPosition(new THREE.Vector3()).distanceTo(L.foot.getWorldPosition(new THREE.Vector3()))) * STANCE.straight); }
  /** Each foot stays where it is until it is too far from where it belongs; then it steps there, one at a time. */
  feet(dt, yaw, o, lx, lz, fx, fz, G, k) {
    let worst = null, by = 1; const T = G.quick || STANCE.step;
    for (const s of ['l', 'r']) {
      // (A foot that is at something of its own, round behind somebody's leg: src/lessons.js, D-161.)
      if (G.sweep?.s === s) { const W = G.sweep, L = this.leg[s]; L.step = null; L.at = { x: W.x, z: W.z, yaw: W.yaw, up: W.up }; L.busy = true; continue; } this.leg[s].busy = false;
      const L = this.leg[s], side = L.side * G.apart / 2 * k, lead = (L.side * G.lead / 2 + G.go) * k, want = (L.want ??= {});
      want.x = o.x + lx * side + fx * lead + G.vx * T * 0.75; want.z = o.z + lz * side + fz * lead + G.vz * T * 0.75; want.yaw = yaw + L.side * STANCE.toes;
      if (!L.at) L.at = { x: L.was.x, z: L.was.z, yaw: yaw + L.side * 0.1, up: 0 };
      if (L.step) {
        const S = L.step, u = Math.min(1, (S.t += dt) / T), e = ease(u);
        L.at.x = S.x + (want.x - S.x) * e; L.at.z = S.z + (want.z - S.z) * e; L.at.yaw = S.yaw + turned(want.yaw, S.yaw) * e; L.at.up = Math.sin(Math.PI * u) * STANCE.lift * k; if (u >= 1) { L.step = null; L.at.up = 0; }
      } else { const bad = Math.max(Math.hypot(want.x - L.at.x, want.z - L.at.z) / STANCE.off, Math.abs(turned(want.yaw, L.at.yaw)) / STANCE.turn); if (bad > by) { by = bad; worst = L; } }
    }
    // (A long step in goes faster than a foot can follow it: past `leash` the foot left behind is drawn along the ground after them. Left where it was, it pulled
    // the hips down until they were all but sitting. D-141.)
    for (const s of ['l', 'r']) { const L = this.leg[s]; if (L.step || L.busy) continue; const hx = o.x + lx * L.side * G.apart / 2 * k, hz = o.z + lz * L.side * G.apart / 2 * k, dx = L.at.x - hx, dz = L.at.z - hz, d = Math.hypot(dx, dz), most = STANCE.leash * k; if (d > most) { L.at.x = hx + dx * most / d; L.at.z = hz + dz * most / d; } }
    if (worst && !this.leg.l.step && !this.leg.r.step) worst.step = { t: 0, x: worst.at.x, z: worst.at.z, yaw: worst.at.yaw };
  }
  get stepping() { return !!(this.leg.l.step || this.leg.r.step); }
  /** Where an ankle goes: its foot's place at the height the clip stands it, as far as this is on. */
  target(L, s, w, out) { return out.set(L.was.x + (L.at.x - L.was.x) * w, L.was.y + L.at.up * w, L.was.z + (L.at.z - L.was.z) * w); }
  /** One leg: the thigh and the shin turned so that the ankle is at T, the knee ahead over the toes. */
  place(L, T, yaw, w) {
    const turn = turned(L.at.yaw - L.side * 0.1, yaw) * w, toe = yaw + L.side * 0.08 + turn, H = L.thigh.getWorldPosition(_c);
    turnBone(L.thigh, _q.setFromAxisAngle(_up, turn)); L.thigh.updateWorldMatrix(false, true);
    const K = L.calf.getWorldPosition(_d), F = L.foot.getWorldPosition(_e), l1 = K.distanceTo(H), l2 = F.distanceTo(K);
    const to = new THREE.Vector3().subVectors(T, H); let d = Math.min(to.length(), (l1 + l2) * 0.999); to.normalize(); d = Math.max(d, Math.abs(l1 - l2) + 0.02);
    const pole = new THREE.Vector3(Math.sin(toe), 0.12, Math.cos(toe)); pole.addScaledVector(to, -pole.dot(to)).normalize();
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d), out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
    const knee = new THREE.Vector3().copy(H).addScaledVector(to, along).addScaledVector(pole, out);
    turnBone(L.thigh, _q.setFromUnitVectors(_a.subVectors(K, H).normalize(), _b.subVectors(knee, H).normalize().clone())); L.thigh.updateWorldMatrix(false, true);
    const K2 = L.calf.getWorldPosition(new THREE.Vector3()), F2 = L.foot.getWorldPosition(new THREE.Vector3()), end = new THREE.Vector3().copy(H).addScaledVector(to, d);
    turnBone(L.calf, _q.setFromUnitVectors(F2.sub(K2).normalize(), end.sub(K2).normalize())); L.calf.updateWorldMatrix(false, true);
    // The foot as the clip has it on the ground, turned to where its toes point (and the heel up a little as it steps).
    _q.setFromAxisAngle(_up, turn).multiply(L.rot); if (L.at.up > 0) _q.premultiply(_q2.setFromAxisAngle(_ax.set(Math.cos(toe), 0, -Math.sin(toe)), Math.min(0.6, L.at.up / STANCE.lift * 0.35)));
    L.calf.getWorldQuaternion(_q3); L.foot.quaternion.copy(_q3.invert().multiply(_q));
  }
  /** For the checks: how far a foot that is down is from where it was put (metres), and how the knees are bent (radians). */
  state() {
    const g = (b) => b.getWorldPosition(new THREE.Vector3()), out = {};
    for (const s of ['l', 'r']) { const L = this.leg[s]; if (!L.at) return null; const h = g(L.thigh), k = g(L.calf), f = g(L.foot); out[s] = { off: Math.hypot(f.x - L.at.x, f.z - L.at.z), up: L.at.up, knee: k.clone().sub(h).angleTo(f.clone().sub(k)) }; }
    return out;
  }
}

// Down on both knees, upright (D-137): somebody begging for their life. The bought clips have only a mender's crouch over his
// work, so the legs are folded here, on top of whatever clip is playing: the hips come down and a little forward, the thighs
// stay under them, and the shins lie back along the ground. It works on bones by their names, so on old and new bodies alike.
import * as THREE from 'three';

/** time: seconds to go down, and to get up again; shin, thigh, foot: how far each is turned when right down (radians: back, forward, stretched out behind); on: metres the hips go forward; lean: the back bent over the knees; knee: how high the knee joint is with the knee on the ground. */
export const KNEEL = { time: [0.42, 0.7], shin: 1.5, thigh: 0.1, foot: 1.0, on: 0.16, lean: 0.12, knee: 0.062 };
const NAMES = ['pelvis', 'spine_01', 'thigh_l', 'calf_l', 'foot_l', 'thigh_r', 'calf_r', 'foot_r'];
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _r = new THREE.Vector3(), _q = new THREE.Quaternion(), _p = new THREE.Quaternion(), _w = new THREE.Quaternion();
export class Kneel {
  constructor(obj, scale = 1) { this.b = {}; obj.traverse((o) => { if (o.isBone && NAMES.includes(o.name)) this.b[o.name] ??= o; }); this.obj = obj; this.k = scale; this.w = 0; /* slow: a share of its pace, for somebody whose knees go little by little (src/takedown.js) */ this.slow = 1; this.want = 0; this.was = null; this.ok = NAMES.every((n) => this.b[n]); }
  get idle() { return !this.ok || (this.w <= 0 && !this.want && !this.kick); }
  /** Before the clips are played on: each bone back to where the clip left it. */
  before() { const S = this.was; if (!S) return; this.was = null; for (const n of NAMES) this.b[n].quaternion.copy(S[n]); this.b.pelvis.position.copy(S.at); }
  /** After them. yaw: the way they face. */
  after(dt, yaw) {
    this.w = Math.max(0, Math.min(1, this.w + (this.want ? dt / KNEEL.time[0] * (this.slow ?? 1) : -dt / KNEEL.time[1]))); if (this.w <= 0 && !this.kick) return;
    const B = this.b, K = KNEEL, u = this.want ? this.w * this.w * (2.2 - 1.2 * this.w) : this.w * this.w * (3 - 2 * this.w), S = this.was = { at: B.pelvis.position.clone() }; for (const n of NAMES) S[n] = B[n].quaternion.clone();
    this.obj.updateWorldMatrix(true, true); const fx = Math.sin(yaw), fz = Math.cos(yaw); _r.set(-fz, 0, fx);
    // (How long their shins and thighs are, measured from the bones: the hips end the thigh's length above the knee.)
    const hip = B.thigh_l.getWorldPosition(_a).clone(), knee = B.calf_l.getWorldPosition(_b).clone(), high = hip.distanceTo(knee) * Math.cos(K.thigh) + K.knee * this.k, down = Math.max(0, hip.y - this.obj.position.y - high) * u;
    B.pelvis.getWorldPosition(_a); _a.x += fx * K.on * u * this.k; _a.z += fz * K.on * u * this.k; _a.y -= down; B.pelvis.position.copy(B.pelvis.parent.worldToLocal(_a));
    B.pelvis.updateWorldMatrix(false, true);
    const turn = (n, a) => { const b = B[n]; b.parent.getWorldQuaternion(_p); _w.copy(_p).multiply(b.quaternion).premultiply(_q.setFromAxisAngle(_r, a)); b.quaternion.copy(_p.invert().multiply(_w)); b.updateWorldMatrix(false, true); };
    // (The legs as they stand are not quite straight down: each is first brought to the line of the other bones' own.)
    for (const s of ['l', 'r']) {
      const lean = (from, to) => { B[from].getWorldPosition(_a); B[to].getWorldPosition(_b); _b.sub(_a); return Math.atan2(_b.x * fx + _b.z * fz, -_b.y); };      // (radians it already points forward of straight down)
      turn(`thigh_${s}`, (K.thigh - lean(`thigh_${s}`, `calf_${s}`)) * u); turn(`calf_${s}`, (-K.shin - lean(`calf_${s}`, `foot_${s}`)) * u); turn(`foot_${s}`, -K.foot * u);
      // (kick: how far each foot is up off the ground, as they struggle: src/npc.js heldTick.)
      const up = (this.kick?.[s === 'l' ? 0 : 1] || 0) * (1 - u); if (up > 0.01) { turn(`thigh_${s}`, 0.6 * up); turn(`calf_${s}`, -1.0 * up); }
    }
    turn('spine_01', -K.lean * u);
  }
}

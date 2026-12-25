// How a body takes a blow (D-136; Matt's clips of Kingdom Come 2: heads snap round, people are turned, fold up and stumble back).
// The library has two flinches, the same whatever hit and from wherever. This goes on top of them: the back and the neck are
// knocked the way the blow was going, on springs that bring them round again. Straight to the face throws the head back; a hook or a
// swing from the side turns it and the shoulders with it; one to the body doubles them over; one from above drives the head down.
import * as THREE from 'three';

/**
 * Radians at the furthest, for a light punch: how far the top of them goes along the blow, across it, and round, the back and then the head.
 *   hard     times that: [a light punch, a heavy one, a light blow of something in the hand, a heavy one]; blocked: the share that comes through a guard
 *   back, head   the springs: how stiff, how damped, and as much of it as is there at once as the blow lands (it is held a beat there)
 *   most     no further than this, whatever lands on top of what
 */
export const JAR = {
  head: [[0.2, 0, 0], [0.62, 0, 0]], hook: [[0.1, 0.26, 0.5], [0.16, 0.36, 0.85]], body: [[-0.62, 0, 0], [-0.3, 0, 0]], down: [[-0.34, 0.04, 0.12], [-0.62, 0.1, 0.2]],
  hard: [1, 1.45, 1.3, 1.7], blocked: 0.3, back: [70, 9, 0.35], neck: [140, 12.5, 0.5], most: [0.95, 1.15],
};
const _ax = new THREE.Vector3(), _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

export class Jar {
  constructor(obj) {
    const B = {}; obj.traverse((o) => { if (o.isBone) B[o.name] = o; });
    this.back = ['spine_01', 'spine_02', 'spine_03'].map((n) => B[n]).filter(Boolean); this.neck = ['neck_01', 'Head'].map((n) => B[n]).filter(Boolean);
    this.bones = [...this.back, ...this.neck]; this.clip = this.bones.map((b) => b.quaternion.clone()); this.mine = this.bones.map(() => new THREE.Quaternion(9, 9, 9, 9));
    /** [toward +x, toward +z, round], for the back and for the head: where they are, how fast they go. */
    this.x = [[0, 0, 0], [0, 0, 0]]; this.v = [[0, 0, 0], [0, 0, 0]];
  }
  get idle() { return this.x.every((a) => a.every((n) => Math.abs(n) < 0.004)) && this.v.every((a) => a.every((n) => Math.abs(n) < 0.05)); }
  /** A blow going (dx, dz) over the ground, a unit way, on somebody who faces `yaw`. res: what `strike` said of it. */
  take(res, dx, dz, yaw) {
    const side = res.side, hook = side === 'left' || side === 'right', K = hook ? JAR.hook : side === 'body' ? JAR.body : res.weapon ? JAR.down : JAR.head;
    const k = JAR.hard[(res.weapon ? 2 : 0) + (res.heavy ? 1 : 0)] * (res.blocked ? JAR.blocked : 1) * (0.9 + Math.random() * 0.25);
    // (Across: one from the left of whoever threw it goes to their right.)
    const sg = side === 'left' ? 1 : side === 'right' ? -1 : Math.random() < 0.5 ? 1 : -1, lx = -dz * sg, lz = dx * sg, round = Math.sign(Math.cos(yaw) * lx - Math.sin(yaw) * lz) || 1;
    for (const i of [0, 1]) {
      const [a, l, t] = K[i], [st, c, now] = i ? JAR.neck : JAR.back, w = Math.sqrt(st), z = c / (2 * w), up = w * Math.exp(z * Math.acos(z) / Math.sqrt(1 - z * z)) * (1 - now), want = [(dx * a + lx * l) * k, (dz * a + lz * l) * k, t * round * k];
      for (let j = 0; j < 3; j++) { this.x[i][j] = want[j] * now + this.x[i][j] * (1 - now); this.v[i][j] = want[j] * up; }
    }
  }
  /** Before the clips are played on: what was put on top of them is taken off (as src/reach.js does). */
  before() { this.bones.forEach((b, i) => { if (b.quaternion.equals(this.mine[i])) b.quaternion.copy(this.clip[i]); }); }
  after(dt) {
    for (let left = Math.min(dt, 0.5); left > 1e-6; left -= 1 / 90) {
      const h = Math.min(left, 1 / 90);
      for (const i of [0, 1]) { const [st, c] = i ? JAR.neck : JAR.back, X = this.x[i], V = this.v[i]; for (let j = 0; j < 3; j++) { V[j] += (-st * X[j] - c * V[j]) * h; X[j] += V[j] * h; } }
    }
    this.bones.forEach((b, i) => this.clip[i].copy(b.quaternion));
    this.bend(this.back, this.x[0], JAR.most[0]); this.bend(this.neck, this.x[1], JAR.most[1]);
    this.bones.forEach((b, i) => this.mine[i].copy(b.quaternion));
  }
  bend(bones, [x, z, t], most) {
    const lean = Math.hypot(x, z), a = Math.min(most, lean) / bones.length, r = Math.max(-most, Math.min(most, t)) / bones.length; if (lean < 0.002 && Math.abs(t) < 0.002) return;
    _ax.set(z, 0, -x).normalize();                               // (the top goes toward (x, z))
    for (const b of bones) {
      b.parent.getWorldQuaternion(_pq); _wq.copy(_pq).multiply(b.quaternion);
      if (lean >= 0.002) _wq.premultiply(_q.setFromAxisAngle(_ax, a));
      _wq.premultiply(_q.setFromAxisAngle(UP, r)); b.quaternion.copy(_pq.invert()).multiply(_wq);
    }
  }
}

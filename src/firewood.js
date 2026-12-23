// Splitting firewood (D-123; Matt, Dec 22: "it doesn't look like the wood is actually splitting and then she never picks
// up another log and she doesn't make a pile either"). Two things: the wood at a chopping block (Woodpile: the whole logs,
// the log on the block, the halves as they fall and as they are stacked, and the axe), and somebody at work on it
// (Splitter). They free the axe from the block, swing it over their head, split the log, sink the axe in the block again,
// lay the two halves on the pile, fetch the next log and stand it up. Whoever is there does it: Lottie, before the
// pub's fire is lit, and anybody else who comes by to lend a hand. What they do with their legs is src/stance.js, and
// with their hands src/reach.js.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { M } from './models/materials.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v) => Math.min(1, Math.max(0, v)), ease = (u) => { u = clamp(u); return u * u * (3 - 2 * u); }, smooth = (a, b, x) => ease((x - a) / (b - a));
const _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), _one = V(1, 1, 1);

/**
 * r, long: a log's half-width and length. whole, split: how many of each lie there when nobody has been at it; few, many:
 * when there are no more than `few` whole logs or `many` halves left it is put right again, as soon as nobody can see.
 * room: the most halves the pile holds. at: where on the block the log stands (ahead of whoever splits it, and the block's
 * height there). logs, pile: how far to the right (+) and the left they turn to the whole logs and to the pile (radians);
 * far, off: how far off the middle of each is. (Between them and the pub's wall there is room to walk in, from either side.)
 * axe: where its edge is sunk in the block between logs (right, up, ahead) and how its handle slopes.
 */
export const WOOD = {
  r: 0.085, long: 0.42, whole: 9, split: 6, few: 2, many: 20, room: 26,
  at: { up: 0.5, ahead: 1.0 }, logs: 1.05, far: 0.9, pile: -0.95, off: 0.95,
  axe: { right: 0.2, up: 0.54, ahead: 1.23, th: -0.6, reach: 0.585, edge: 0.135 },
};
const R = WOOD.r, L = WOOD.long;

/** A log's shape, its length along y: whole, or the half of it on the -x side, its cut face towards +x. */
function logShape(half) {
  const N = half ? 7 : 11, p = [], n = [], uv = [], bark = [], cut = [], from = half ? Math.PI / 2 : 0, turn = half ? Math.PI : Math.PI * 2;
  const put = (x, y, z, a, b, c, u, v) => { p.push(x, y, z); n.push(a, b, c); uv.push(u, v); return p.length / 3 - 1; };
  const at = (i) => { const a = from + turn * i / N, k = 1 + 0.06 * Math.sin(a * 3 + 1); return [Math.cos(a) * R * k, Math.sin(a) * R * k, Math.cos(a), Math.sin(a), i / N]; };
  for (let i = 0; i < N; i++) { const [x0, z0, a0, b0, u0] = at(i), [x1, z1, a1, b1, u1] = at(i + 1); const q = [put(x0, -L / 2, z0, a0, 0, b0, u0, 0), put(x1, -L / 2, z1, a1, 0, b1, u1, 0), put(x1, L / 2, z1, a1, 0, b1, u1, 1.4), put(x0, L / 2, z0, a0, 0, b0, u0, 1.4)]; bark.push(q[0], q[2], q[1], q[0], q[3], q[2]); }
  for (const e of [-1, 1]) { const c = put(0, e * L / 2, 0, 0, e, 0, 0.5, 0.5), ring = []; for (let i = 0; i <= N; i++) { const [x, z] = at(i); ring.push(put(x, e * L / 2, z, 0, e, 0, 0.5 + x * 3, 0.5 + z * 3)); } for (let i = 0; i < N; i++) cut.push(...(e > 0 ? [c, ring[i + 1], ring[i]] : [c, ring[i], ring[i + 1]])); }
  if (half) { const [, z0] = at(0), [, z1] = at(N), q = [put(0, -L / 2, z0, 1, 0, 0, 0, 0), put(0, -L / 2, z1, 1, 0, 0, 0.5, 0), put(0, L / 2, z1, 1, 0, 0, 0.5, 1.2), put(0, L / 2, z0, 1, 0, 0, 0, 1.2)]; cut.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex([...bark, ...cut]); g.addGroup(0, bark.length, 0); g.addGroup(bark.length, cut.length, 1); return g;
}

/** The wood at a chopping block. base: where whoever splits it stands ({x, y, z}); yaw: the way they face the block. */
export class Woodpile {
  constructor(area, base, yaw, axeMesh) {
    this.A = area; this.base = { ...base }; this.yaw = yaw; this.group = new THREE.Group(); this.group.name = 'firewood'; area.group.add(this.group);
    const mats = [M.bark(), M.bleached()];
    this.meshes = { whole: new THREE.InstancedMesh(logShape(false), mats, WOOD.whole + 2), half: new THREE.InstancedMesh(logShape(true), mats, WOOD.room + 6) };
    for (const [k, m] of Object.entries(this.meshes)) { m.name = `firewood-${k}`; m.castShadow = m.receiveShadow = true; m.frustumCulled = true; this.group.add(m); }
    this.axe = axeMesh; axeMesh.name = 'firewood-axe'; this.group.add(axeMesh); this.axeAt = { right: 0, up: 0, ahead: 0, th: 0 };
    // (Both heaps are solid, as high as they are just now.)
    const solid = (turn, ahead, w, d) => { const c = area.world.createCollider(RAPIER.ColliderDesc.cuboid(w / 2, 0.1, d / 2).setRotation({ x: 0, y: Math.sin((yaw - turn) / 2), z: 0, w: Math.cos((yaw - turn) / 2) }), area.fixed); return { c, turn, ahead, w, d, high: 0 }; };
    this.solids = { whole: solid(WOOD.logs, WOOD.far, L, 0.7), half: solid(WOOD.pile, WOOD.off, 0.88, 0.54) };
    this.unseen = 0; this.tidy();
    // (Drawn or not by where the wood can be, not by where each piece is: a sphere round all of it.)
    for (const m of Object.values(this.meshes)) m.boundingSphere = new THREE.Sphere(this.p(V(), 0, 0.5, 0.4), 2.2);
  }
  /** A point that far to the right, up and ahead of where they stand, facing `turn` radians to the right of the block. */
  p(out, right, up, ahead, turn = 0) { const y = this.yaw - turn, s = Math.sin(y), c = Math.cos(y); return out.set(this.base.x - c * right + s * ahead, this.base.y + up, this.base.z + s * right + c * ahead); }
  d(out, right, up, ahead, turn = 0) { const y = this.yaw - turn, s = Math.sin(y), c = Math.cos(y); return out.set(-c * right + s * ahead, up, s * right + c * ahead); }
  /** The same, from where somebody stands and faces just now. */
  pAt(out, n, right, up, ahead) { const s = Math.sin(n.yaw), c = Math.cos(n.yaw), o = n.obj.position; return out.set(o.x - c * right + s * ahead, this.base.y + up, o.z + s * right + c * ahead); }
  /** A turn that takes a log's x and y axes to these two directions. */
  q(x, y, out = new THREE.Quaternion()) { _x.copy(x).normalize(); _y.copy(y).addScaledVector(_x, -y.dot(_x)).normalize(); _z.crossVectors(_x, _y); return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); }

  /** Where whole log number i lies: three, two and one in rows, across the way they face it. */
  wholeAt(i) {
    const rows = [4, 3, 2]; let k = i, layer = 0; while (layer < 2 && k >= rows[layer]) k -= rows[layer++];
    const t = WOOD.logs, ahead = WOOD.far + (k - (rows[layer] - 1) / 2) * 0.178;
    return { p: this.p(V(), 0.02 * Math.sin(i * 7), R + layer * 0.152, ahead, t), q: this.q(this.d(V(), 0, Math.cos(i * 2.4), Math.sin(i * 2.4), t), this.d(V(), 1, 0, 0.05 * Math.sin(i * 5), t)) };
  }
  /** Where half number i lies on the pile, end to end in twos, the far row first: three rows bark up, and on them two rows
   *  at a time, cut face up, the first of them down in the hollows. */
  halfAt(i) {
    const j = i - 6, layer = j < 0 ? 0 : 1 + Math.floor(j / 4), row = j < 0 ? i >> 1 : (j % 4) >> 1, side = i % 2 ? 1 : -1, t = WOOD.pile;
    const ahead = WOOD.off + (layer ? 0.091 - row * 0.182 + 0.012 * Math.sin(i * 9) : 0.182 - row * 0.182), up = layer ? 0.145 + (layer - 1) * R * 1.03 : 0.012, x = layer ? 1 : -1;
    return { p: this.p(V(), side * 0.226 + 0.016 * Math.sin(i * 3), up, ahead, t), q: this.q(this.d(V(), 0.05 * Math.sin(i * 5), x, 0.06 * Math.sin(i * 11), t), this.d(V(), side, 0, 0.075 * Math.sin(i * 4 + 1), t)) };
  }
  /** The log on the block, and where its halves lie once they have fallen (side: -1 the left, 1 the right; u: 0 stood, 1 down). */
  stood() { return { p: this.p(V(), 0, WOOD.at.up + L / 2, WOOD.at.ahead), q: this.q(this.d(V(), 1, 0, 0), V(0, 1, 0)) }; }
  falling(side, u) {
    const a = u * Math.PI / 2, s = Math.sin(a), c = Math.cos(a), gap = 0.012 + 0.03 * Math.min(1, u * 3);          // (turning over its own outer edge)
    const right = side * (R + gap + -(R * c - L / 2 * s)), up = WOOD.at.up + R * s + L / 2 * c;
    return { p: this.p(V(), right, up, WOOD.at.ahead), q: this.q(this.d(V(), -side * c, s, 0), this.d(V(), side * s, c, 0)) };
  }

  /** As it is when nobody has been at it: some whole logs, a few split, one stood ready and the axe in the block. */
  tidy() {
    this.whole = Array.from({ length: WOOD.whole }, (_, i) => this.wholeAt(i)); this.halves = Array.from({ length: WOOD.split }, (_, i) => this.halfAt(i));
    this.log = this.stood(); this.pair = null; this.held = []; this.fallen = []; this.setAxe({ ...WOOD.axe, sunk: true }); this.axeDown = null; this.unseen = 0; this.draw();
  }
  /** The axe, by where the middle of its edge is and the slope of its handle: from the lower hand to the head, th up from level. */
  setAxe(a) { Object.assign(this.axeAt, a); const { p, q } = this.axePose(this.axeAt); this.axe.position.copy(p); this.axe.quaternion.copy(q); }
  axePose({ right, up, ahead, th }) {
    const s = Math.sin(th), c = Math.cos(th), W = WOOD.axe, z = this.d(V(), 0, s, c), y = this.d(V(), 0, c, -s);
    return { p: this.p(V(), right, up - W.reach * s + W.edge * c, ahead - W.reach * c - W.edge * s), z, y, q: new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(_x.crossVectors(y, z), y, z)) };
  }
  /** Everything in somebody's hands falls: they were hit, or ran. It lies there until nobody is looking. */
  drop() {
    for (const h of this.held) this.fallen.push({ kind: h.kind, p: h.p.clone(), q: h.q.clone(), v: 0, spin: (Math.random() - 0.5) * 4 }); this.held = [];
    if (!this.axeAt.sunk) { this.axeDown = { v: 0 }; this.axeAt.sunk = false; }
    this.user = null;
  }
  /** They have gone and nobody saw how: what they were at is done, or put back. */
  settle() {
    const n = (this.pair ? 2 : 0) + this.held.filter((h) => h.kind === 'half').length; for (let i = 0; i < n && this.halves.length < WOOD.room; i++) this.halves.push(this.halfAt(this.halves.length));
    if (this.held.some((h) => h.kind === 'whole')) this.log = this.stood(); this.pair = null; this.held = []; this.setAxe({ ...WOOD.axe, sunk: true }); this.user = null; this.draw();
  }
  get ready() { return !this.axeDown && !!this.axeAt.sunk; }

  tick(dt) {
    // (Whoever was at it was hit, ran, or was sent off while nobody looked: their hands are off it now.)
    const N = this.user?.npc; if (N && (N.state !== 'act' || N.work?.live !== this.user)) { if (N.work?.live === this.user) { N.work.end(); N.work = null; } else this.user.end(); }
    let moved = false;
    if (this.pair) for (const h of this.pair) if (h.u < 1) {
      h.w += (5 + 26 * Math.sin(h.u * Math.PI / 2)) * dt * h.rate; h.u = Math.min(1, h.u + h.w * dt); moved = true;
      if (h.u >= 1) this.A.onSound?.('woodFall', h.p, 0.8, 24); Object.assign(h, this.falling(h.side, h.u));
    }
    const ground = this.base.y - 0.02;
    for (const f of this.fallen) if (f.v !== null) { f.v -= 9.8 * dt; f.p.y += f.v * dt; moved = true; f.q.premultiply(_q.setFromAxisAngle(this.d(_x, 1, 0, 0), f.spin * dt)); if (f.p.y <= ground + R) { f.p.y = ground + R; f.v = null; const a = V(0, 1, 0).applyQuaternion(f.q).setY(0); if (a.lengthSq() < 1e-3) this.d(a, 1, 0, 0); this.q(V(0, 1, 0), a, f.q); this.A.onSound?.('woodFall', f.p, 0.8, 24); } }
    if (this.axeDown && this.axeDown.v !== null) { const D = this.axeDown; D.v -= 9.8 * dt; this.axe.position.y += D.v * dt; if (this.axe.position.y <= ground + 0.05) { this.axe.position.y = ground + 0.05; D.v = null; const f = V(0, 0, 1).applyQuaternion(this.axe.quaternion).setY(0).normalize(); this.axe.quaternion.setFromRotationMatrix(_m.makeBasis(V(0, 1, 0), _y.crossVectors(f, V(0, 1, 0)), f)); } }
    if (moved || this.dirty) this.draw();
    // (Put right again while nobody can see it: the pile carried in, whole logs brought, whatever was dropped picked up.)
    const need = this.fallen.length || this.axeDown || (!this.user && (!this.log || this.pair)) || this.whole.length <= WOOD.few || this.halves.length >= WOOD.many || (!this.user && this.halves.length > WOOD.split);
    this.unseen = need && !(this.user?.busy) && !this.A.errands.seen(this.p(V(), 0, 0.4, 0.4)) ? this.unseen + dt : 0;
    if (this.unseen > (this.user ? 1 : 6)) this.tidy();
  }
  draw() {
    const put = (mesh, list) => { let n = 0; for (const o of list) if (n < mesh.instanceMatrix.count) mesh.setMatrixAt(n++, _m.compose(o.p, o.q, _one)); mesh.count = n; mesh.instanceMatrix.needsUpdate = true; };
    const of = (k) => [...this.held, ...this.fallen].filter((o) => o.kind === k);
    put(this.meshes.whole, [...this.whole, ...(this.log ? [this.log] : []), ...of('whole')]); put(this.meshes.half, [...this.halves, ...(this.pair || []), ...of('half')]); this.dirty = false;
    const n = this.whole.length, m = this.halves.length; this.heap(this.solids.whole, n > 7 ? 3 : n > 4 ? 2 : n ? 1 : 0, 0.17, 0.152); this.heap(this.solids.half, m > 6 ? 1 + Math.ceil((m - 6) / 4) : m ? 1 : 0, 0.1, 0.0875);
  }
  heap(S, layers, first, more) {
    const high = layers ? first + (layers - 1) * more : 0.02; if (high === S.high) return; S.high = high;
    S.c.setHalfExtents({ x: S.w / 2, y: high / 2, z: S.d / 2 }); S.c.setTranslationWrtParent(this.p(V(), 0, high / 2 - 0.02, S.ahead, S.turn));
  }
  dispose() { for (const m of Object.values(this.meshes)) { m.geometry.dispose(); m.dispose(); } }
}
const _q = new THREE.Quaternion();

/**
 * What each part of the work takes (seconds) and where it leaves them: down, ahead, tip, twist (the hips: src/stance.js),
 * lean (the back), apart (the feet), go (how far they step up to it), turn (the way they face: 0 the block).
 */
export const SPLIT = {
  grip: { s: 0.8, down: 0.08, tip: 0.2, lean: 0.36, go: 0.3 }, free: { s: 0.45, down: 0.05, tip: 0.1, lean: 0.26, go: 0.3 }, ready: { s: 0.95, down: 0.07, tip: 0.1, lean: 0.24 },
  raise: { s: 0.85, down: 0.0, ahead: 0.035, tip: -0.05, twist: -0.1, lean: -0.14 }, strike: { s: 0.17, down: 0.17, ahead: -0.03, tip: 0.26, twist: 0.06, lean: 0.6 }, stuck: { s: 0.5, down: 0.15, ahead: -0.02, tip: 0.24, lean: 0.58 },
  work: { s: 0.75, down: 0.12, ahead: -0.04, tip: 0.18, lean: 0.48 }, park: { s: 0.8, down: 0.1, tip: 0.2, lean: 0.4, go: 0.3 },
  reach: { s: 0.7, down: 0.16, tip: 0.42, lean: 0.7, go: 0.4 }, lift: { s: 0.5, down: 0.03, tip: 0.04, lean: 0.12, go: 0.2 }, toPile: { s: 0.8, down: 0.03, lean: 0.08, turn: WOOD.pile, apart: 0.36 },
  lay: { s: 1.0, down: 0.46, ahead: -0.08, tip: 0.55, lean: 0.95, turn: WOOD.pile, apart: 0.42, go: 0.36 }, rise: { s: 0.55, down: 0.02, lean: 0.06, turn: WOOD.pile, apart: 0.36 }, toLogs: { s: 0.95, down: 0.03, lean: 0.06, turn: WOOD.logs, apart: 0.36 },
  take: { s: 0.95, down: 0.42, ahead: -0.08, tip: 0.48, lean: 0.78, turn: WOOD.logs, apart: 0.42, go: 0.34 }, raiseLog: { s: 0.55, down: 0.03, lean: 0.08, turn: WOOD.logs, apart: 0.38 }, toBlock: { s: 0.8, down: 0.03, lean: 0.08, go: 0.2 },
  stand: { s: 1.0, down: 0.1, tip: 0.3, lean: 0.5, go: 0.4 }, look: { s: 0.5, down: 0.02, lean: 0.1 }, ease: { s: 0.6, down: 0.02, lean: 0.04, apart: 0.36 },
};
const ORDER = ['grip', 'free', 'ready', 'raise', 'strike', 'stuck', 'work', 'park', 'reach', 'lift', 'toPile', 'lay', 'rise', 'toLogs', 'take', 'raiseLog', 'toBlock', 'stand', 'look'];
/** Where they can stop for as long as somebody talks to them, and whether they can turn to them there (the axe is not in their hands). */
const REST = { ready: false, ease: true, lift: true, toPile: true, rise: true, toLogs: true, raiseLog: true, toBlock: true, look: true, wait: true };
const BODY = ['down', 'ahead', 'tip', 'twist', 'lean', 'apart', 'turn'];

/** Somebody splitting wood at `pile`. */
export class Splitter {
  constructor(npc, pile) {
    this.npc = npc; this.W = pile; pile.user = this; this.k = npc.scale || 1; this.body = { down: 0, ahead: 0, tip: 0, twist: 0, lean: 0, apart: 0.42, turn: 0 };
    this.hand = { l: null, r: null }; this.splits = 0; this.done = false; this.begin(!pile.ready ? 'wait' : pile.log ? 'grip' : pile.whole.length ? 'toLogs' : 'wait');
  }
  /** The way they face just now (npc.js turns them to it). */
  get yaw() { return this.W.yaw - (SPLIT[this.phase]?.turn || 0); }
  /** Talked to (`wait`), they have got to where it can wait, and may turn from it. */
  get canTurn() { return !!this.wait && !!REST[this.phase] && this.t >= (SPLIT[this.phase]?.s || 0) * 0.9; }
  /** Something in their hands: they see it through before they go. */
  get busy() { return this.phase !== 'wait' && !(this.t < 0.06 && (this.phase === 'grip' || this.phase === 'toLogs')); }
  begin(name) {
    this.phase = name; this.t = 0; this.from = { ...this.body }; this.axeFrom = { ...this.W.axeAt }; this.grab = this.g ?? 0.3; this.last = {};
    for (const s of ['l', 'r']) this.last[s] = this.hand[s] ? { p: this.hand[s].p.clone(), f: this.hand[s].f.clone(), n: this.hand[s].n.clone() } : null;
  }
  next() {
    const W = this.W, P = this.phase;
    if (P === 'grip') W.axeAt.sunk = false;
    if (P === 'park') { W.axeAt.sunk = true; }
    if (P === 'reach' && W.pair) { W.held = W.pair.map((h) => ({ kind: 'half', side: h.side, p: h.p, q: h.q, rel: this.handQ(this.hand[h.side < 0 ? 'l' : 'r']).invert().multiply(h.q) })); W.pair = null; }
    if (P === 'lay' && W.held.length) { for (let i = 0; i < 2; i++) W.halves.push(W.halfAt(W.halves.length)); W.A.onSound?.('woodFall', W.p(V(), 0, 0.2, 0.7, WOOD.pile), 0.45, 20); W.held = []; }
    if (P === 'take' && W.whole.length) { const o = W.whole.pop(); W.held = [{ kind: 'whole', p: o.p, q: o.q }]; }
    if (P === 'stand' && W.held.length) { W.log = W.stood(); W.held = []; }
    W.dirty = true;
    let to = ORDER[(ORDER.indexOf(P) + 1) % ORDER.length];
    if (P === 'rise' && (!W.whole.length || this.leaving)) to = 'wait'; if (P === 'look' && (this.leaving || W.halves.length + 2 > WOOD.room)) to = 'wait'; if (P === 'reach' && !W.held.length) to = 'toLogs';
    if (P === 'park' && this.wait) to = 'ease'; if (P === 'ease') to = 'reach';                 // (talked to with the halves on the block: they leave them lie and stand up)
    if (to === 'wait') this.done = true;
    this.begin(to);
  }
  /** Where the lower and the upper hand go on the axe as it is now. */
  onAxe(a, g, H) {
    const A = this.W.axePose(a), z = A.z, y = A.y, right = this.W.d(V(), 1, 0, 0);
    H.l.p.copy(A.p); H.r.p.copy(A.p).addScaledVector(z, g);
    // (Fingers over the handle from each side, the palms on it.)
    H.l.f.copy(right).multiplyScalar(0.5).addScaledVector(y, -0.75); H.l.n.copy(right).multiplyScalar(0.85).addScaledVector(y, -0.45);
    H.r.f.copy(right).multiplyScalar(-0.5).addScaledVector(y, -0.75); H.r.n.copy(right).multiplyScalar(-0.85).addScaledVector(y, -0.45);
  }
  /** How a hand is turned: its fingers one way and its palm the other. */
  handQ({ f, n }) { const a = f.clone().normalize(), b = n.clone().addScaledVector(a, -n.dot(a)).normalize(); return new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(a, b, V().crossVectors(a, b))); }
  /** A half in each hand, the arms hanging: the cut face to the palm, the bark to the leg. */
  hanging(H, turn) { for (const [h, s] of [[H.l, -1], [H.r, 1]]) { h.p.copy(this.W.pAt(V(), this.npc, s * 0.33, 0.8 * this.k, 0.12)); this.W.d(h.f, 0, -0.9, 0.42, turn); this.W.d(h.n, -s, -0.1, 0, turn); } }
  /** Both hands on two halves lying cut side up, from above; or (`whole`) at the two ends of a log lying across them. */
  onWood(H, pl, pr, turn, whole) {
    const W = this.W; H.l.p.copy(pl); H.r.p.copy(pr);
    for (const [h, s] of [[H.l, -1], [H.r, 1]]) { if (whole) { W.d(h.f, -s * 0.12, -0.35, 0.9, turn); W.d(h.n, -s, -0.12, 0, turn); } else { W.d(h.f, -s * 0.1, -0.35, 0.9, turn); W.d(h.n, 0, -0.93, -0.36, turn); } }
  }
  tick(dt, H) {
    const W = this.W, P = this.phase, D = SPLIT[P], n = this.npc, k = this.k; this.seen = W.A.time;
    if (P === 'wait') { H.l.p = H.r.p = null; for (const b of BODY) this.body[b] = lerp(this.body[b], b === 'apart' ? 0.3 : 0, Math.min(1, dt * 4)); this.done = true; if (W.ready && !this.leaving && W.log && W.halves.length + 2 <= WOOD.room) { this.done = false; this.begin('grip'); } return this.give(H); }
    const facing = Math.abs(Math.atan2(Math.sin(n.yaw - this.yaw), Math.cos(n.yaw - this.yaw)));
    this.t = Math.min(this.t + dt, this.wait && P in REST ? D.s : facing > 0.25 ? D.s * 0.9 : 9); const u = clamp(this.t / D.s), e = P === 'strike' ? u * u : ease(u);
    for (const b of BODY) this.body[b] = lerp(this.from[b], D[b] ?? (b === 'apart' ? 0.44 : 0), e);
    // ---- the axe ----
    const X = WOOD.axe, S = WOOD.at, over = { right: 0, up: S.up + L + 0.025, ahead: S.ahead - 0.02, th: 0.1 }, hit = { right: 0, up: S.up - 0.012, ahead: S.ahead, th: -0.42 }, F = this.axeFrom, to = (a, q) => ({ right: lerp(F.right, a.right, q), up: lerp(F.up, a.up, q), ahead: lerp(F.ahead, a.ahead, q), th: lerp(F.th, a.th, q) });
    let axe = null, g = this.grab;
    // (Swung, it goes round by the lower hand's path and the handle's slope: from before them, over the head, and back.)
    const swing = (q) => { const th = lerp(over.th, 2.3, q), a = Math.sin(Math.PI * q); const s0 = Math.sin(over.th), c0 = Math.cos(over.th), u0 = over.up - X.reach * s0 + X.edge * c0, a0 = over.ahead - X.reach * c0 - X.edge * s0, bu = lerp(u0, 1.74 * k, q) - 0.05 * a, ba = lerp(a0, 0.13, q) + 0.1 * a, s = Math.sin(th), c = Math.cos(th); return { right: 0, up: bu + X.reach * s - X.edge * c, ahead: ba + X.reach * c + X.edge * s, th }; };
    if (P === 'free') { axe = to({ right: X.right, up: X.up + 0.16, ahead: X.ahead - 0.06, th: -0.4 }, e); axe.right += 0.02 * Math.sin(u * 14) * (1 - u); g = 0.3; }
    else if (P === 'ready') { axe = to(over, e); axe.up += 0.12 * Math.sin(Math.PI * u); g = 0.3; }
    else if (P === 'raise') { axe = swing(ease(Math.min(1, u * 1.12))); g = 0.3 + 0.1 * Math.sin(Math.PI * smooth(0.1, 0.95, u)) - 0.02 * u; }
    else if (P === 'strike') {
      const q = u * u, a = swing(1 - Math.min(1, q * 1.02)), b = smooth(0.72, 1, q); axe = { right: 0, up: lerp(a.up, hit.up, b), ahead: lerp(a.ahead, hit.ahead, b), th: lerp(a.th, hit.th, b) }; g = lerp(0.28, 0.1, q);
      if (W.log && axe.up < S.up + L && q > 0.5) this.split();
    } else if (P === 'stuck') { if (W.log) this.split(); axe = { ...hit, th: hit.th + 0.03 * Math.sin(u * 30) * Math.exp(-u * 6) }; g = 0.1; }
    else if (P === 'work') { const rock = smooth(0, 0.15, u) * (1 - smooth(0.6, 0.7, u)), out = smooth(0.62, 1, u); axe = { right: 0, up: hit.up + 0.14 * out, ahead: hit.ahead - 0.05 * out, th: hit.th + 0.11 * Math.sin(u * 17) * rock + 0.1 * out }; }
    else if (P === 'park') { g = lerp(this.grab, 0.2, e); axe = to(X, smooth(0, 0.8, u)); axe.up += 0.2 * Math.sin(Math.PI * smooth(0, 0.86, u)) + (u > 0.8 ? 0 : 0.03); if (u > 0.84 && !this.sank) { this.sank = true; W.A.onSound?.('axeChop', W.p(V(), X.right, X.up, X.ahead), 0.3, 18); } }
    if (P === 'grip') this.sank = false;
    if (axe) { W.setAxe({ ...axe, sunk: false }); } this.g = g;
    // ---- the hands ----
    const up = 0.96 * k, carry = (s, w = 0.225) => W.pAt(V(), n, s * w, up, 0.4);
    // (The upper hand has the handle as far up as the arm goes, and slides down it as it must.)
    const arm = n.reach?.arm.r; if (arm && arm.w > 0.9) this.slide = Math.min(0.28, Math.max(0, (this.slide || 0) + (arm.short > 0.003 ? Math.min(2.4 * dt, arm.short) : -0.35 * dt)));
    if (axe || P === 'grip') this.onAxe(W.axeAt, Math.max(0.1, (P === 'grip' ? 0.3 : g) - (this.slide || 0)), H);
    else if (P === 'reach') { const h = W.pair || []; const a = h.find((q) => q.side < 0), b = h.find((q) => q.side > 0); if (!a || !b) { this.next(); return this.give(H); } this.onWood(H, a.p, b.p, 0); }
    else if (P === 'lift' || P === 'toPile') this.hanging(H, this.face());
    else if (P === 'lay') { const i = W.halves.length, a = W.halfAt(i), b = W.halfAt(i + 1); this.onWood(H, a.p, b.p, WOOD.pile); }
    else if (P === 'rise' || P === 'toLogs' || P === 'look' || P === 'ease') { H.l.p = H.r.p = null; }
    else if (P === 'take') { const o = W.whole[W.whole.length - 1]; if (!o) { this.begin('wait'); return this.give(H); } const ax = W.d(V(), 1, 0, 0, WOOD.logs); this.onWood(H, o.p.clone().addScaledVector(ax, -L / 2), o.p.clone().addScaledVector(ax, L / 2), WOOD.logs, true); }
    else if (P === 'raiseLog' || P === 'toBlock') this.onWood(H, carry(-1, L / 2), carry(1, L / 2), this.face(), true);
    // ---- from where they were to there ----
    const share = clamp(this.t / (D.s * (P === 'grip' || P === 'reach' || P === 'take' || P === 'lay' ? 0.82 : axe ? 0.4 : 1))), b = ease(share);
    if (P === 'stand') this.standUp(H, u);
    else for (const [s, h] of [['l', H.l], ['r', H.r]]) {
      if (!h.p) { this.hand[s] = null; continue; }
      const f = this.last[s]; if (f && b < 1 && !(axe && P !== 'free')) { h.p.lerpVectors(f.p, h.p, b); h.p.y += (P === 'reach' || P === 'take' ? 0.05 : 0.02) * Math.sin(Math.PI * b); h.f.lerpVectors(f.f, h.f, b); h.n.lerpVectors(f.n, h.n, b); }
      h.f.normalize(); h.n.normalize(); this.hand[s] = { p: h.p.clone(), f: h.f.clone(), n: h.n.clone() };
    }
    // What is carried goes with the hands: a half under each palm, a log between them.
    if (W.held.length && P !== 'stand' && H.l.p && H.r.p) {
      const t = this.face(); W.dirty = true;
      if (W.held[0].kind === 'half') for (const h of W.held) {
        const s = h.side < 0 ? H.l : H.r; h.p.copy(s.p); h.q.copy(this.handQ(s)).multiply(h.rel);
        if (P === 'lay') { const o = W.halfAt(W.halves.length + (h.side < 0 ? 0 : 1)); h.q.slerp(o.q, smooth(0.4, 0.8, u)); }
      }
      else { const h = W.held[0], ax = V().subVectors(H.r.p, H.l.p); h.p.copy(H.l.p).add(H.r.p).multiplyScalar(0.5); W.q(W.d(V(), 0, 0.3, 1, t), ax, h.q); }
    }
    this.give(H);
    if (this.t >= D.s && facing < 0.25 && !(this.wait && P in REST)) this.next();
  }
  /** How far they are turned from the block just now (to the right). */
  face() { return Math.atan2(Math.sin(this.W.yaw - this.npc.yaw), Math.cos(this.W.yaw - this.npc.yaw)); }
  /** The log brought over the block and stood on its end: the right hand on its top, the left at its side. */
  standUp(H, u) {
    const W = this.W, k = this.k, S = WOOD.at, h = W.held[0]; if (!h) return;
    const a = ease(Math.min(1, u / 0.62)) * Math.PI / 2, over = smooth(0, 0.6, u), down = smooth(0.55, 0.85, u), c = Math.cos(a), s = Math.sin(a);
    const mid = { right: 0, up: lerp(0.96 * k, S.up + L / 2 + 0.07, over) - 0.07 * down + 0.04 * Math.sin(Math.PI * over), ahead: lerp(0.4, S.ahead, over) };
    W.p(h.p, 0, mid.up, mid.ahead); const ax = W.d(V(), c, s, 0); W.q(W.d(V(), -s, c, 0), ax, h.q); W.dirty = true;
    const slide = smooth(0.35, 0.62, u);                                                       // (the left hand comes round from its lower end to its side)
    H.r.p.copy(h.p).addScaledVector(ax, L / 2); W.d(H.r.f, -0.12 * c - 0.5 * s, -0.35 * c, 0.9); W.d(H.r.n, -c, -s - 0.12, 0);
    H.l.p.copy(h.p).addScaledVector(ax, lerp(-L / 2, -0.02, slide)).add(W.d(V(), -R * slide * 0.75, 0, -R * slide * 0.66)); W.d(H.l.f, 0.12, -0.35 * (1 - slide) + 0.1 * slide, 0.9); W.d(H.l.n, 1, -0.12, 0.7 * slide);
    for (const [i, q] of [['l', H.l], ['r', H.r]]) this.hand[i] = { p: q.p.clone(), f: q.f.clone(), n: q.n.clone() };
  }
  /** Once the arms are placed (npc.js): what they carry is where their palms have really got to. */
  hold() {
    const W = this.W, R = this.npc.reach; if (!W.held.length || this.phase === 'stand' || !R || !this.hand.l || !this.hand.r) return;
    const l = R.palm('l', V()), r = R.palm('r', V()), D = this.phase === 'lay' ? smooth(0.62, 1, this.t / SPLIT.lay.s) : 0;
    if (W.held[0].kind === 'whole') W.held[0].p.copy(l).add(r).multiplyScalar(0.5);
    else for (const h of W.held) { h.p.copy(h.side < 0 ? l : r); if (D) h.p.lerp(W.halfAt(W.halves.length + (h.side < 0 ? 0 : 1)).p, D); }
    W.draw();
  }
  split() {
    const W = this.W, p = W.p(V(), 0, WOOD.at.up + L, WOOD.at.ahead); W.log = null; this.splits++;
    W.pair = [-1, 1].map((side) => ({ side, u: 0.02, w: 1.6, rate: side < 0 ? 1 : 0.82, ...W.falling(side, 0.02) })); W.dirty = true; W.A.onSound?.('axeChop', p, 1, 34);
  }
  give(H) { const b = this.body, short = Math.max(0, 1 - this.k),             // (somebody small stands that much nearer, and bends more)
      G = this.npc.stand(true).goal; G.down = b.down; G.ahead = b.ahead; G.tip = b.tip; G.twist = b.twist; G.apart = b.apart; G.go = this.phase === 'wait' ? 0 : ((SPLIT[this.phase].go || 0) + short) / this.k; G.lead = this.phase === 'wait' ? 0 : 0.06; H.lean = b.lean * (1 + short * 2.4); }
  /** They go: the feet and hands are their own again, and what they still held falls. */
  end() { const W = this.W; if (W.user === this) { if (W.held.length || W.pair || (!W.axeAt.sunk && !W.axeDown)) { if (['act', 'walk', 'load'].includes(this.npc.state) && W.A.time - (this.seen ?? 0) > 0.3) W.settle(); else W.drop(); } W.user = null; } this.npc.stand(false); }
}

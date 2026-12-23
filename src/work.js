// What people do with their hands at their places (D-122; Matt, Dec 22: "we need to try and make it so that people
// actually look like they are doing the task they are doing"). Until now somebody at the bar, the stove or a stall
// played a clip that waved near the thing. Here each place says what is done there and where the thing is, and the
// hands are on it (npc.handsOn, src/reach.js), with what the work needs in them: a cloth, a spoon, a poker, an axe,
// a plate, a netting needle. And a crate is somewhere before it is carried and after: it stands at each end of an
// errand, is picked up from there and set down there (Errands, and `load` in src/npc.js).
import * as THREE from 'three';
import { makeNetHeap } from './models/market.js';

const TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a + (b - a) * t;

/** near: metres within which hands are put to work (further off, people only stand at their places); bend: how much
 *  further than usual they lean over to get to it (radians). */
export const TASK = { near: 24, bend: 0.5 };

// ---- What is in their hands: a few plain shapes in one material, made once and shared ----
const paint = (g, hex) => { const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
function join(parts) {
  const n = parts.reduce((t, g) => t + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of parts) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, 3)); }
  for (const g of parts) g.dispose();
  return out;
}
/** A round stick along +z from z0 to z1. */
const stick = (r, z0, z1, hex, r1 = r, seg = 7) => paint(new THREE.CylinderGeometry(r1, r, z1 - z0, seg).rotateX(Math.PI / 2).translate(0, 0, (z0 + z1) / 2), hex);
const block = (w, h, d, x, y, z, hex) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), hex);
// (Each is held at its origin, the middle of the palm; +z is the way it points, +y away from the palm's side.)
const MAKE = {
  cloth() {
    const g = new THREE.PlaneGeometry(0.2, 0.17, 6, 5).rotateX(-Math.PI / 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), e = Math.max(Math.abs(x) / 0.1, Math.abs(z) / 0.085); p.setXYZ(i, x * (1 + 0.1 * Math.sin(z * 60)), 0.004 + 0.009 * Math.sin(x * 55 + z * 31) * e + (e < 0.7 ? 0.008 : 0), z * (1 + 0.12 * Math.sin(x * 50))); }
    const under = g.clone(); under.index.array.reverse(); g.computeVertexNormals(); under.computeVertexNormals();
    return join([paint(g, 0xb9ad93), paint(under, 0xa0947c)]);
  },
  spoon: () => join([stick(0.007, -0.06, 0.2, 0x8a6238), paint(new THREE.SphereGeometry(1, 8, 6).scale(0.022, 0.009, 0.032).translate(0, 0, 0.225), 0x7c5630)]),
  poker: () => join([stick(0.008, -0.1, 0.94, 0x35322f), stick(0.016, -0.14, -0.02, 0x4a4038), block(0.012, 0.05, 0.012, 0, -0.022, 0.9, 0x35322f)]),
  // (Held at the lower hand; the blade is out along +z, its edge towards -y, the way it is swung.)
  axe: () => join([stick(0.015, -0.06, 0.62, 0x8d6a42, 0.013), block(0.03, 0.09, 0.075, 0, 0, 0.585, 0x55524e), paint(new THREE.CylinderGeometry(0.006, 0.026, 0.11, 4, 1).rotateY(Math.PI / 4).scale(0.5, 1, 1.9).rotateX(Math.PI).translate(0, -0.09, 0.585), 0x8b8983)]),
  plate: () => paint(new THREE.LatheGeometry([[0, 0], [0.065, 0], [0.105, 0.014], [0.107, 0.018], [0.066, 0.006], [0, 0.006]].map(([r, y]) => new THREE.Vector2(r, y)), 18), 0x9a9a96),
  needle: () => join([block(0.022, 0.006, 0.13, 0, 0, 0.05, 0xa78454), stick(0.004, 0.11, 0.17, 0xa78454, 0.001)]),
  linen: () => join([block(0.36, 0.016, 0.26, 0, 0.008, 0, 0xc9bfa6), block(0.35, 0.016, 0.25, 0.004, 0.024, -0.003, 0xb8ad93), block(0.34, 0.016, 0.245, -0.004, 0.04, 0.002, 0xc4b99f)]),
};
const shapes = {}; let toolMat = null;
function toolMesh(name) {
  const m = new THREE.Mesh((shapes[name] ??= MAKE[name]()), (toolMat ??= new THREE.MeshLambertMaterial({ vertexColors: true })));
  m.name = `tool-${name}`; m.castShadow = true; return m;
}
/** Every shape people work with, for the graphics card once at the start (assets.js warmPeople). */
export const toolShapes = () => Object.keys(MAKE).map((k) => (shapes[k] ??= MAKE[k]()));

/**
 * The tasks. `at`: the point of the thing worked on, in the place's own metres. Each is called every frame with
 * T: seconds at it; K: the worker's frame: K.p(right, up, forward) a point that far from `at`, K.d(right, up,
 * forward) a direction; H: what to fill in: H.l, H.r { p, f, n } (p null: that arm goes with the clip), H.lean, and
 * H.tools[side] = { y, z }: the way the tool's own +y and +z point.
 * clip: what the rest of the body does; tools: what is in the left and the right hand.
 */
export const TASKS = {
  /** Wiping a counter down: a cloth under the right hand in slow rounds along the top, the left hand leant on it. */
  wipe: { clip: 'Idle_Loop', tools: { r: 'cloth' }, do(T, K, H) {
    const a = T * 3.1, along = 0.13 * Math.sin(T * 0.55), press = 0.008;
    K.p(H.r.p, 0.1 + along + 0.075 * Math.cos(a), press, -0.02 + 0.055 * Math.sin(a)); K.d(H.r.f, -0.25, -0.12, 1); K.d(H.r.n, 0, -1, 0);
    K.p(H.l.p, -0.24, 0, -0.1); K.d(H.l.f, 0.2, -0.05, 1); K.d(H.l.n, 0, -1, 0);
    H.lean = 0.3 + 0.03 * Math.sin(a); H.tools.r.y.set(0, 1, 0); K.d(H.tools.r.z, 0, 0, 1);
  } },
  /** Both hands leant on a counter or a cart's side, the weight going from one to the other. */
  rest: { clip: 'Idle_Loop', tools: {}, do(T, K, H) {
    const s = Math.sin(T * 0.6);
    for (const [h, x] of [[H.l, -0.24], [H.r, 0.24]]) { K.p(h.p, x, 0, 0.02); K.d(h.f, -x * 0.7, -0.25, 1); K.d(h.n, 0, -1, 0); }
    H.lean = 0.24 + 0.03 * s;
  } },
  /** Smoothing and squaring folded linen on top of the drawers: out from the middle, and back. */
  fold: { clip: 'Idle_Loop', tools: {}, do(T, K, H) {
    const u = (T % 4.2) / 4.2, out = u < 0.62 ? 0.5 - 0.5 * Math.cos(u / 0.62 * TAU * 2) : 0, side = smooth(0.62, 0.7, u) * (1 - smooth(0.92, 1, u)), tap = side * 0.012 * Math.sin(T * 13);
    for (const [h, s] of [[H.l, -1], [H.r, 1]]) {
      K.p(h.p, s * mix(0.05 + 0.1 * out, 0.182 + tap * s, side), mix(0.052, 0.028, side), mix(-0.03, 0, side));
      K.d(h.f, -s * 0.15, mix(-0.05, -0.3, side), 1); K.d(h.n, -s * side, -(1 - side) - 0.02, 0);
    }
    H.lean = 0.3;
  } },
  /** Goods on a shelf put straight: a hand round one, turned a little, then the next; the other on the board below. */
  shelve: { clip: 'Idle_Loop', tools: {}, do(T, K, H, o) {
    const n = o.points.length, k = Math.floor(T / 2.6), u = (T % 2.6) / 2.6, a = o.points[k % n], b = o.points[(k + 1) % n], go = smooth(0.62, 1, u), away = 0.1 * Math.sin(Math.PI * go);
    H.r.p.lerpVectors(a, b, go); K.add(H.r.p, 0.03, 0.01 * Math.sin(u * 9) * (1 - go), -0.015 - away);
    K.d(H.r.f, -0.35 + 0.12 * Math.sin(u * 7) * (1 - go), 0.05, 1); K.d(H.r.n, -1, 0, -0.3);
    if (o.board) { H.l.p.copy(o.board); K.add(H.l.p, 0.04 * Math.sin(T * 0.4), 0, 0); K.d(H.l.f, 0.15, 0.05, 1); K.d(H.l.n, 0, -1, 0); } else H.l.p = null;
    H.lean = 0.1;
  } },
  /** A pot on the stove, stirred: the left hand on its handle, the right going round with the spoon. at: the rim's middle. */
  stir: { clip: 'Idle_Loop', tools: { r: 'spoon' }, do(T, K, H) {
    const a = T * 2.3, r = 0.036, c = Math.cos(a), s = Math.sin(a);
    // The spoon's bowl goes round in the pot; the hand, above and to the right of it, half as far.
    K.p(H.r.p, 0.1 + r * 0.6 * c, 0.155, -0.075 + r * 0.6 * s);
    const tip = K.p(K.t, r * c, -0.045, r * s); H.tools.r.z.subVectors(tip, H.r.p).normalize(); K.d(H.tools.r.y, 0, 1, 0);
    K.d(H.r.f, -0.75, -0.3, 0.55); K.d(H.r.n, -0.25, -0.75, 0.35);
    K.p(H.l.p, -0.105, 0.0, -0.215); K.d(H.l.f, 0.45, -0.1, 0.8); K.d(H.l.n, 0.1, -1, 0);
    H.lean = 0.26;
  } },
  /** Washing up: a plate held over the basin, and the cloth going round on it. at: the middle of the basin's rim. */
  dishes: { clip: 'Idle_Loop', tools: { l: 'plate', r: 'cloth' }, do(T, K, H) {
    const a = T * 4.2, dip = smooth(0.8, 0.88, (T % 7) / 7) * (1 - smooth(0.94, 1, (T % 7) / 7)), up = 0.1 - 0.075 * dip;
    // (The plate leans towards them; the left hand is under it, the right on its face.)
    const tilt = 0.5, y = Math.cos(tilt), z = -Math.sin(tilt), r = 0.035 * (1 - dip), u = r * Math.cos(a), w = r * Math.sin(a);
    K.p(H.l.p, -0.035, up - 0.012, 0.0); K.d(H.l.f, 0.75, 0.05, 0.6); K.d(H.l.n, 0.05, y, z);
    K.p(H.r.p, u, up + 0.022 * y + w * Math.sin(tilt), 0.022 * z + w * Math.cos(tilt)); K.d(H.r.f, -0.8, 0.0, 0.5); K.d(H.r.n, 0, -y, -z);
    K.d(H.tools.l.y, 0, y, z); K.d(H.tools.l.z, 0, Math.sin(tilt), Math.cos(tilt)); K.d(H.tools.r.y, 0, y, z); K.d(H.tools.r.z, 0.2, Math.sin(tilt), Math.cos(tilt));
    H.lean = 0.34;
  } },
  /** Washing their hands in a basin: one turned over the other. at: the middle of its rim. */
  hands: { clip: 'Idle_Loop', tools: {}, do(T, K, H) {
    const a = T * 5, rub = 0.028 * Math.sin(a), t = 0.5 + 0.5 * Math.sin(T * 0.9), dip = -0.03 * smooth(0.7, 0.8, (T % 6) / 6);
    K.p(H.l.p, -0.012, 0.035 + dip, 0.0); K.d(H.l.f, 0.7, -0.15, 0.6); K.d(H.l.n, 0.25 * t, 1, -0.2);
    K.p(H.r.p, 0.012 + rub * 0.6, 0.052 + dip, rub); K.d(H.r.f, -0.7, -0.2, 0.6); K.d(H.r.n, -0.25 * t, -1, 0.2);
    H.lean = 0.36;
  } },
  /** Seeing to the fire: the poker in the right hand, its end among the logs, the left on their thigh. at: the logs' middle. */
  fire: { clip: 'Idle_Loop', tools: { r: 'poker' }, do(T, K, H) {
    const u = (T % 5) / 5, jab = smooth(0.1, 0.2, u) * (1 - smooth(0.24, 0.36, u)) + smooth(0.42, 0.5, u) * (1 - smooth(0.54, 0.66, u)), lift = smooth(0.7, 0.8, u) * (1 - smooth(0.86, 0.98, u));
    const tip = K.p(K.t, 0.02 + 0.07 * Math.sin(T * 0.8), 0.02 + 0.1 * lift, -0.1 + 0.09 * jab);
    K.p(H.r.p, 0.17, 0.5 + 0.03 * lift - 0.02 * jab, -0.89 + 0.08 * jab); H.tools.r.z.subVectors(tip, H.r.p).normalize(); K.d(H.tools.r.y, 0, 1, 0);
    K.d(H.r.f, -0.45, -0.35, 0.75); K.d(H.r.n, -0.75, -0.3, -0.3);
    K.p(H.l.p, -0.12, 0.585, -1.2); K.d(H.l.f, 0.35, -1, 0.25); K.d(H.l.n, 0, -0.25, -1);
    H.lean = 0.5 + 0.05 * jab;
  } },
  /** Splitting firewood: both hands on the axe, up over the shoulder, and down on the log. at: the top of the log. */
  chop: { clip: 'Idle_Loop', tools: { l: 'axe' }, do(T, K, H) {
    const P = 3.1, u = (T % P) / P, up = smooth(0.18, 0.5, u), fall = u < 0.56 ? 0 : Math.min(1, ((u - 0.56) / 0.075) ** 2), s = up * (1 - fall);
    // The butt's hand: by the belt as the blade is on the log, over the head as it is raised. th: how far up the axe points from straight ahead.
    const th = mix(-0.2, 2.35, s), arc = Math.sin(Math.PI * s), y = Math.sin(th), z = Math.cos(th), L = 0.585;
    const bx = 0.0, by = mix(-L * Math.sin(-0.2) + 0.12, 0.82, s) + 0.1 * arc, bz = mix(-L * Math.cos(-0.2), -0.66, s) + 0.14 * arc;
    K.d(H.tools.l.z, 0, y, z); K.d(H.tools.l.y, 0, z, -y);                               // (its edge is on the under side)
    K.p(H.l.p, bx, by, bz); K.p(H.r.p, bx, by + y * mix(0.2, 0.3, s), bz + z * mix(0.2, 0.3, s));
    // (Fingers over the handle from each side, palms on it.)
    K.d(H.l.f, 0.55, z * 0.8, -y * 0.8); K.d(H.l.n, 0.8, -z * 0.5, y * 0.5); K.d(H.r.f, -0.55, z * 0.8, -y * 0.8); K.d(H.r.n, -0.8, -z * 0.5, y * 0.5);
    H.lean = mix(0.36, -0.06, s) + 0.1 * fall * (1 - smooth(0.68, 0.9, u)); H.quick = u > 0.55 && u < 0.7;
  } },
  /** Mending a net on their knees: a fold of it held up in the left hand, the needle through and drawn tight with the right. at: that fold. */
  net: { clip: 'Fixing_Kneeling', tools: { r: 'needle' }, do(T, K, H) {
    const u = (T % 2.8) / 2.8, thru = smooth(0, 0.25, u) * (1 - smooth(0.25, 0.4, u)), draw = smooth(0.4, 0.62, u) * (1 - smooth(0.78, 1, u)), step = 0.02 * Math.sin(Math.floor(T / 2.8) * 2.1);
    K.p(H.l.p, -0.07 + step, 0.0, 0.0); K.d(H.l.f, 0.6, 0.05, 0.75); K.d(H.l.n, 0.6, -0.55, -0.1);
    K.p(H.r.p, 0.1 - 0.05 * thru + 0.13 * draw + step, 0.015 + 0.2 * draw, -0.03 + 0.03 * thru - 0.07 * draw); K.d(H.r.f, -0.8, 0.1 + 0.3 * draw, 0.5); K.d(H.r.n, -0.35, -0.8, -0.2);
    K.d(H.tools.r.z, -0.9, -0.1, 0.35); K.d(H.tools.r.y, 0, 1, 0);
  } },
  /** A stack of papers on a table, squared up between the hands and set out. at: the middle of the stack, on the table. */
  papers: { clip: 'Idle_Loop', tools: {}, needs: 'papers', do(T, K, H) {
    const u = (T % 3.6) / 3.6, tap = u < 0.4 ? Math.abs(Math.sin(u * 20)) * 0.02 : 0, turn = smooth(0.45, 0.6, u) * (1 - smooth(0.85, 1, u));
    K.p(H.l.p, -0.1, 0.03, 0); K.d(H.l.f, 0.12, -0.25, 1); K.d(H.l.n, 1, -0.1, 0);
    K.p(H.r.p, 0.1 - 0.06 * turn, 0.03 + tap + 0.05 * turn, -0.02 * turn); K.d(H.r.f, -0.12, -0.25, 1); K.d(H.r.n, -(1 - turn) - 0.1, -turn - 0.05, 0);
    H.lean = 0.34;
  } },
};

/** The frame a task is worked in: round a point, turned the way the worker's place faces. */
class Frame {
  constructor(at, yaw) { this.at = at.isVector3 ? at.clone() : V(...at); this.s = Math.sin(yaw); this.c = Math.cos(yaw); this.t = V(); }
  /** right, up, forward -> the place's own axes. (Their right, looking along (s, c), is (-c, s).) */
  d(out, r, u, f) { return out.set(-this.c * r + this.s * f, u, this.s * r + this.c * f).normalize(); }
  add(out, r, u, f) { out.x += -this.c * r + this.s * f; out.y += u; out.z += this.s * r + this.c * f; return out; }
  p(out, r, u, f) { return this.add(out.copy(this.at), r, u, f); }
}
/** The goods on a shelf a hand can reach from here (those still on it), and the board they stand on. */
function shelf(area, at, K) {
  const pts = [], d = V();
  for (const g of area.goods || []) {
    if (g.awake) continue; d.subVectors(g.c, K.at); const right = -K.c * d.x + K.s * d.z, ahead = K.s * d.x + K.c * d.z;
    if (Math.abs(ahead) < 0.3 && d.y > 0 && d.y < 0.3 && right > -0.12 && right < 0.45) pts.push([right, K.add(g.c.clone(), g.r, 0.01, 0)]);
  }
  pts.sort((a, b) => a[0] - b[0]);
  const points = pts.map((p) => p[1]).slice(0, 4); if (points.length > 2) points.push(...points.slice(1, -1).reverse());
  return points.length ? { points, board: K.p(V(), -0.26, 0.005, -0.1) } : null;
}
const hand = () => ({ p: V(), f: V(0, 0, 1), n: V(0, -1, 0), firm: false });

/** Somebody at work: the hands' places kept for them, and what they hold. One for each person while they are at it. */
export class Work {
  constructor(npc, spot) {
    this.npc = npc; this.spot = spot; this.task = TASKS[spot.work.do]; this.t = Math.random() * 3; this.K = new Frame(spot.work.at, spot.yaw);
    this.L = hand(); this.R = hand(); this.H = { l: this.L, r: this.R, lean: 0, tools: { l: { y: V(0, 1), z: V(0, 0, 1) }, r: { y: V(0, 1), z: V(0, 0, 1) } } };
    // (Nothing left on the shelf: they lean on it. Kneeling at a net, the fold of it they hold comes up with their hand.)
    this.o = spot.work; if (spot.work.do === 'shelve' && !(this.o = shelf(npc.area, spot.work.at, this.K))) { this.o = spot.work; this.task = TASKS.rest; }
    if (spot.work.do === 'net') { const m = (this.drape = makeNetHeap()); m.position.set(spot.approach.x, spot.approach.y, spot.approach.z); m.rotation.y = spot.yaw; m.visible = false; npc.area.group.add(m); }
    this.tools = {};
    for (const [s, name] of Object.entries(this.task.tools)) { const m = toolMesh(name); m.visible = false; npc.area.group.add(m); this.tools[s] = m; }
  }
  tick(dt) {
    this.t += dt; const H = this.H, pl = this.L.p, pr = this.R.p;
    // (`needs`: a thing of the place's that comes and goes. Without it they lean there.)
    const t = this.task.needs && !this.npc.area[this.task.needs]?.visible ? TASKS.rest : this.task;
    t.do(this.t, this.K, H, this.o);
    const l = H.l.p ? H.l : null, r = H.r.p ? H.r : null;
    if (l) l.firm = !!H.quick; if (r) r.firm = !!H.quick;
    // (They bend as far as it takes to get to it: somebody short, or a table one cannot stand close to.)
    const A = this.npc.reach?.arm, short = A ? Math.max(l && A.l.w > 0.9 ? A.l.short || 0 : 0, r && A.r.w > 0.9 ? A.r.short || 0 : 0) : 0;
    this.more = Math.min(TASK.bend, Math.max(0, (this.more || 0) + (short > 0.004 ? 0.9 : short < 0.001 ? -0.02 : 0) * dt));
    this.npc.handsOn(l, r, H.lean + this.more, 'work');
    H.l.p = pl; H.r.p = pr;                                       // (a task that has no use for a hand sets its point to null)
  }
  /** What they hold goes where the hand has just gone (called after the hands are placed). */
  hold() {
    if (this.drape) { const w = smooth(0.1, 0.9, this.npc.reach?.arm.l.w ?? 0); this.drape.visible = w > 0.02; this.drape.scale.y = Math.max(0.02, w); }
    for (const s of ['l', 'r']) {
      const m = this.tools[s]; if (!m) continue;
      const A = this.npc.reach?.arm[s], w = A ? smooth(0.35, 0.8, A.w) : 0; m.visible = w > 0.01; if (!m.visible) continue;
      const T = this.H.tools[s]; this.npc.reach.palm(s, m.position);
      _z.copy(T.z); _x.crossVectors(T.y, _z).normalize(); _y.crossVectors(_z, _x);
      m.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z)); m.scale.setScalar(w);
    }
  }
  end() { for (const m of Object.values(this.tools)) m.removeFromParent();
    if (this.drape) { this.drape.traverse((m) => m.geometry?.dispose()); this.drape.removeFromParent(); }
    if (this.npc.handsFor === 'work') this.npc.handsOn(null); }
}
const _x = V(), _y = V(), _z = V(), _m = new THREE.Matrix4();

// ---- Crates at an errand's two ends (D-122) ----
/** up, down: seconds to take one up and to set it down; low: a crate this near the ground is crouched for; bend, over,
 *  deep: how far they bend to one on a counter, down in a cart, and crouched; more: how much further, if they cannot reach;
 *  near: metres from you within which none comes or goes, seen or not; again: seconds before another stands where one was
 *  just taken from. */
export const LOAD = { up: 1.75, down: 1.5, low: 0.34, bend: 0.42, over: 0.8, deep: 0.62, more: 0.45, near: 5, far: 45, again: 60 };
/**
 * The crates that stand where errands begin and end. A place's `slots` (area.addSpot) says where, from where its
 * worker stands: { x: to their right, y: the height of what it stands on, z: ahead }. `want(name)` says how many
 * should be there at this hour (src/routines.js crateAt). One comes or goes only where nobody can see it; anything
 * you do see is somebody picking it up or setting it down. They are real: you can take one, and then it is not there.
 */
export class Errands {
  constructor(area, make) { this.A = area; this.make = make; this.at = new Map(); this.n = 0; }
  slots(spot) {
    if (!spot?.slots) return null;
    let S = this.at.get(spot); if (S) return S;
    const b = spot.type === 'sit' ? spot.approach : spot.seat, s = Math.sin(spot.yaw), c = Math.cos(spot.yaw);
    S = spot.slots.map(({ x, y, z, yaw, at }) => (at ? { x: at[0], y: at[1], z: at[2], yaw, up: at[1] - b.y, d: null } : { x: b.x - c * x + s * z, y: b.y + y, z: b.z + s * x + c * z, yaw: spot.yaw - Math.atan2(x, z) * (y < 0.4 ? 1 : 0.7), up: y, d: null }));        // (square to whoever sets it down, more or less)
    this.at.set(spot, S); return S;
  }
  has(slot) { if (slot.d && (slot.d.gone || slot.d.placed !== slot)) slot.d = null; return !!slot.d; }
  /** The crate to take from here (the last one set down), or the place for the next one, or null. */
  top(spot) { const S = this.slots(spot); if (!S) return null; for (let i = S.length - 1; i >= 0; i--) if (this.has(S[i])) return S[i]; return null; }
  free(spot) { const S = this.slots(spot); if (!S) return null; let i = S.length; while (i > 0 && !this.has(S[i - 1])) i--; return S[i] || null; }
  put(slot) { if (this.A.full) return null; const d = this.make(`crate-e${this.n++}`, slot); d.placed = slot; d.spill = 0; slot.d = d; return d; }
  take(slot) { slot.took = this.A.time; const d = slot.d; slot.d = null; if (d && !d.gone) { d.placed = null; this.A.removeLoose(d); } }
  /** Whether you could see a thing come or go there. */
  seen(p) {
    const h = this.A.hero, cam = h?.camera?.position; if (!cam) return false;
    const dx = p.x - cam.x, dz = p.z - cam.z, far = Math.hypot(dx, dz), y = h.yaw || 0; if (far < LOAD.near) return true;
    return far < LOAD.far && (-Math.sin(y) * dx - Math.cos(y) * dz) / far > 0.35 && this.A.lineOfSight([cam.x, cam.y, cam.z], [p.x, p.y + 0.3, p.z]);
  }
  /** Now and then (all: as the place is loaded, when nobody can see anything yet): as many at each place as the hour wants. */
  tick(want, all = false) {
    for (const spot of this.A.spots) {
      if (!spot.slots || !spot.name) continue;
      const S = this.slots(spot), have = S.reduce((n, s) => n + this.has(s), 0), n = Math.min(S.length, want(spot.name));
      if (have === n) continue;
      if (have > n) { const t = this.top(spot); if (all || !this.seen(t)) this.take(t); } else { const f = this.free(spot); if (f && (all || (!this.seen(f) && !S.some((s) => this.A.time - (s.took ?? -1e9) < LOAD.again)))) { this.put(f); if (all) this.tickOne(spot, n); } }
    }
  }
  tickOne(spot, n) { for (let i = 0; i < 6; i++) { const S = this.slots(spot); if (S.reduce((k, s) => k + this.has(s), 0) >= n) return; const f = this.free(spot); if (!f || !this.put(f)) return; } }
}

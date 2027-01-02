// What the watch carry (phase 4, build A, D-140): a club on the belt, a lantern after dark, and the watch's one old shotgun on the back of
// whoever has it. The club and the gun are Matt's pictures (art/weapons, sheets 2 and 3), cut out by tools/make_watch_gear.py: 55 cm and 110 cm,
// the sizes the Art tab gives. The lantern is the town's own (src/models/furniture.js), made here in one piece.
//
// None of it can be taken off them: finding and carrying more weapons comes with gear (build C and later).
import * as THREE from 'three';
import G from './data/gear.json';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const load = (file) => { const t = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'assets/props/' + file); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
const made = (pos, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; };

// ---- The club: +y up it from the fist, as every weapon is held (src/bar.js) ----
let clubGeo = null, clubMat = null;
function clubShape() {
  const pos = [], uv = [], N = 9, R = G.club.rings, at = ([y, r], i) => { const a = (i / N) * Math.PI * 2; return [Math.cos(a) * r, y, Math.sin(a) * r]; }, u = ([, , c, w], i) => c + Math.cos((i / N) * Math.PI * 2) * w * 0.48;
  const tri = (...q) => { for (const [p, a, b] of q) { pos.push(...p); uv.push(a, b); } };
  for (let j = 0; j + 1 < R.length; j++) for (let i = 0; i < N; i++) { const A = R[j], B = R[j + 1], a = [at(A, i), u(A, i), A[4]], b = [at(A, i + 1), u(A, i + 1), A[4]], c = [at(B, i + 1), u(B, i + 1), B[4]], d = [at(B, i), u(B, i), B[4]]; tri(a, c, b); tri(a, d, c); }
  for (const [r, up] of [[R[0], false], [R.at(-1), true]]) for (let i = 1; i + 1 < N; i++) { const t = [[at(r, 0), r[2], r[4]], [at(r, i), r[2], r[4]], [at(r, i + 1), r[2], r[4]]]; tri(...(up ? [t[0], t[2], t[1]] : t)); }
  return made(pos, uv);
}
export function clubMesh() {
  if (!clubGeo) { clubGeo = clubShape(); clubMat = new THREE.MeshLambertMaterial({ map: load('watch_club.jpg') }); clubMat.name = 'watch_club'; }
  const m = new THREE.Mesh(clubGeo, clubMat); m.castShadow = true; m.name = 'watch_club'; return m;
}

// ---- The shotgun: like the revolver, it points along -z with its grip at the origin, +y up ----
/** grip: from the butt to the middle of the right hand (m), and how far under the barrels; fore: to the left hand, and the wood's underside there; barrel: how thick one is (the picture draws them thicker than they are made). */
export const SHOTGUN = { grip: [0.335, 0.066], fore: [0.55, -0.062], r: 0.0132, butt: 0.335, muzzle: V(0, 0.066, -0.765) };
// (The wood and the lock, out of the picture's outline without the barrels, the hammers and the guard under the triggers: those are made round.)
const WOOD = [[0.0139, -0.1966], [0.0534, -0.1966], [0.2364, -0.1269], [0.2852, -0.1432], [0.2985, -0.1437], [0.3299, -0.1043], [0.3787, -0.0822], [0.4, -0.0735], [0.4908, -0.0624], [0.6429, -0.0613], [0.845, -0.0456], [0.8659, -0.0398], [0.881, -0.016], [0.5, -0.014], [0.497, 0.0165], [0.4791, 0.0183], [0.4623, 0.0078], [0.4298, 0.0026], [0.4054, -0.0035], [0.3903, -0.0142], [0.3694, -0.0258], [0.309, -0.0468], [0.2875, -0.0491], [0.2526, -0.0328], [0.0081, -0.0537], [0, -0.0764]];
const wide = (x) => (x < 0.24 ? 0.021 - 0.004 * (x / 0.24) : x < 0.34 ? 0.0165 : x < 0.41 ? 0.0165 + 0.0075 * ((x - 0.34) / 0.07) : x < 0.6 ? 0.024 : 0.024 - 0.006 * ((x - 0.6) / 0.28));
// (And cut at the breech, for your own hands, D-152: the stock, and the barrels with the wood under them, which turn down on a pin to be loaded.)
const FORE = [[0.5, -0.0622], [0.6429, -0.0613], [0.845, -0.0456], [0.8659, -0.0398], [0.881, -0.016], [0.5, -0.014]], STOCK = [...WOOD.slice(0, 9), [0.5, -0.0622], ...WOOD.slice(13)];
/** The pin its barrels turn on, in the gun's own space. */
export const SHOTGUN_PIN = [0, 0.021, -(0.56 - 0.335)];
let gunGeo = null, gunMat = null; const cuts = {};
/** which: 'all' of it, or its 'body', or its 'barrels', about their pin. */
function gunShape(which = 'all') {
  const OUT = which === 'body' ? STOCK : which === 'barrels' ? FORE : WOOD, some = which !== 'all';
  const pos = [], uv = [], [x0, y0, x1, y1] = G.gun.box, [gx, gy] = SHOTGUN.grip, put = (x, y, side, u = x, v = y) => { pos.push(side, y + gy, -(x - gx)); uv.push((u - x0) / (x1 - x0), (v - y0) / (y1 - y0)); };
  // (Two layers a side: the outline, drawn in, stands out furthest, so the edges are not square.)
  const C = OUT.map(([x, y]) => new THREE.Vector2(x, y)), n = C.length, inner = C.map((p, i) => { const a = C[(i + n - 1) % n], b = C[(i + 1) % n], d1 = p.clone().sub(a).normalize(), d2 = b.clone().sub(p).normalize(), nx = -(d1.y + d2.y), ny = d1.x + d2.x, l = Math.hypot(nx, ny) || 1; return new THREE.Vector2(p.x + (nx / l) * 0.0055, p.y + (ny / l) * 0.0055); });
  const faces = THREE.ShapeUtils.triangulateShape(inner, []);
  for (const s of [1, -1]) {
    for (const f of faces) for (const k of s < 0 ? [f[0], f[2], f[1]] : f) put(inner[k].x, inner[k].y, s * wide(inner[k].x));
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, q = [[C[i], 0.55], [C[j], 0.55], [inner[j], 1], [inner[i], 1]], o = s < 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const k of o) { const [p, w] = q[k]; put(p.x, p.y, s * w * wide(p.x), inner[k === 0 || k === 3 ? i : j].x, inner[k === 0 || k === 3 ? i : j].y); } }
  }
  for (let i = 0; i < n; i++) { const j = (i + 1) % n, a = C[i], b = C[j], wa = 0.55 * wide(a.x), wb = 0.55 * wide(b.x), ia = inner[i], ib = inner[j]; for (const [p, w, t] of [[a, wa, ia], [a, -wa, ia], [b, -wb, ib], [a, wa, ia], [b, -wb, ib], [b, wb, ib]]) put(p.x, p.y, w, t.x, t.y); }
  // Round things: a tube from [x, y, side] to another, its paint a patch of the picture: from u0 to u1 along it, v0 to v1 across.
  const tube = (a, b, ra, rb, [u0, v0, u1, v1], N = 8, cap = false) => {
    const A = V(a[2], a[1], -a[0]), B = V(b[2], b[1], -b[0]), d = B.clone().sub(A).normalize(), e = Math.abs(d.y) > 0.9 ? V(1, 0, 0) : V(0, 1, 0), s = V().crossVectors(d, e).normalize(), t = V().crossVectors(s, d);
    const at = (P, r, i) => { const w = (i / N) * Math.PI * 2; return P.clone().addScaledVector(s, Math.cos(w) * r).addScaledVector(t, Math.sin(w) * r); }, vv = (i) => v0 + (v1 - v0) * (0.5 + 0.48 * Math.sin((i / N) * Math.PI * 2));
    const p = (P, x, v) => { pos.push(P.x, P.y + gy, P.z + gx); uv.push((x - x0) / (x1 - x0), (v - y0) / (y1 - y0)); };
    for (let i = 0; i < N; i++) for (const [k, q] of [[0, 0], [1, 1], [0, 1], [0, 0], [1, 0], [1, 1]]) p(at(k ? B : A, k ? rb : ra, i + q), k ? u1 : u0, vv(i + q));
    if (cap) for (let i = 1; i + 1 < N; i++) for (const k of [0, i + 1, i]) p(at(B, rb, k), 0.36, -0.12);        // (dark: the hole down it)
  };
  const brl = which !== 'body', own = which !== 'barrels';
  for (const s of [1, -1]) { if (brl) tube([0.497, 0, s * SHOTGUN.r], [1.1, 0, s * SHOTGUN.r * 0.95], SHOTGUN.r * 1.18, SHOTGUN.r * 0.94, [0.53, -0.019, 1.085, 0.017], 9, true); if (!own) continue; tube([0.468, 0.004, s * 0.015], [0.449, 0.034, s * 0.015], 0.006, 0.0035, [0.42, -0.04, 0.44, -0.02], 5); tube([0.449, 0.034, s * 0.015], [0.438, 0.034, s * 0.015], 0.0035, 0.004, [0.42, -0.04, 0.44, -0.02], 5); }
  if (brl) { tube([0.72, 0.0125, 0], [1.095, 0.0115, 0], 0.0032, 0.0032, [0.6, 0, 1, 0.01], 5); tube([1.088, 0.012, 0], [1.088, 0.021, 0], 0.0022, 0.0022, [0.42, -0.04, 0.44, -0.02], 5); }
  if (own) {
  const guard = [[0.372, -0.079], [0.385, -0.1], [0.41, -0.112], [0.45, -0.113], [0.482, -0.1], [0.494, -0.078], [0.489, -0.062]]; for (let i = 0; i + 1 < guard.length; i++) tube([...guard[i], 0], [...guard[i + 1], 0], 0.0034, 0.0034, [0.42, -0.045, 0.45, -0.02], 5);
  for (const x of [0.41, 0.438]) tube([x, -0.068, 0], [x - 0.006, -0.099, 0], 0.0032, 0.0022, [0.42, -0.045, 0.45, -0.02], 5);
  }
  if (some && which === 'barrels') for (let i = 0; i < pos.length; i += 3) { pos[i + 1] -= SHOTGUN_PIN[1]; pos[i + 2] -= SHOTGUN_PIN[2]; }
  return made(pos, uv);
}
const gunPaint = () => { if (!gunMat) { gunMat = new THREE.MeshPhongMaterial({ map: load('shotgun.jpg'), specular: 0x3a3a3a, shininess: 24 }); gunMat.name = 'shotgun'; } return gunMat; };
/** One of its two halves, for your own hands: 'body' or 'barrels' (src/guns.js). */
export function shotgunPart(which) { const m = new THREE.Mesh((cuts[which] ??= gunShape(which)), gunPaint()); m.castShadow = true; return m; }
export function shotgunMesh() {
  gunGeo ??= gunShape(); const m = new THREE.Mesh(gunGeo, gunPaint()); m.castShadow = true; m.name = 'shotgun'; return m;
}

// ---- The lantern: it hangs from the origin, the middle of its handle ----
let lampGeo = null, lampMat = null, glassGeo = null, glassMat = null, glassOut = null;
export function lanternMesh() {
  if (!lampGeo) {
    const parts = [], paint = (g, hex) => { g = g.toNonIndexed(); g.deleteAttribute('uv'); const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); parts.push(g); };
    const turn = (pts) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y - 0.29)), 8);
    paint(turn([[0, 0], [0.07, 0], [0.07, 0.04], [0.045, 0.05]]), 0x5c7a63); paint(turn([[0.052, 0.158], [0.055, 0.17], [0.03, 0.2], [0.03, 0.23], [0, 0.23]]), 0x5c7a63);
    for (let i = 0; i < 4; i++) paint(new THREE.CylinderGeometry(0.003, 0.003, 0.12, 4).translate(0.051 * Math.cos(i * Math.PI / 2 + 0.78), 0.105 - 0.29, 0.051 * Math.sin(i * Math.PI / 2 + 0.78)), 0x4a3a2c);
    const bail = [[-0.052, 0.2], [-0.052, 0.268], [-0.036, 0.29], [0.036, 0.29], [0.052, 0.268], [0.052, 0.2]]; for (let i = 0; i + 1 < bail.length; i++) { const [a, b] = [bail[i], bail[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); paint(new THREE.CylinderGeometry(0.0035, 0.0035, l, 5).rotateZ(Math.atan2(a[0] - b[0], b[1] - a[1])).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.29, 0), 0x5a4030); }
    const n = parts.reduce((t, g) => t + g.attributes.position.count, 0); lampGeo = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let o = 0; for (const g of parts) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } lampGeo.setAttribute(k, new THREE.BufferAttribute(a, 3)); }
    lampMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); glassGeo = new THREE.CylinderGeometry(0.04, 0.045, 0.108, 8).translate(0, 0.104 - 0.29, 0);
    glassMat = new THREE.MeshBasicMaterial({ color: 0xffd38a }); glassOut = new THREE.MeshLambertMaterial({ color: 0x9aa79a });
  }
  const m = new THREE.Mesh(lampGeo, lampMat), glass = new THREE.Mesh(glassGeo, glassOut); m.castShadow = true; m.name = 'watch_lantern'; m.add(glass); m.userData.lit = (on) => { glass.material = on ? glassMat : glassOut; }; return m;
}
/** Every shape of it, for the graphics card once at the start. */
export const watchShapes = () => [clubMesh(), shotgunMesh(), lanternMesh()];

/**
 * belt: where on the hips the club hangs (metres out from their left side, up, ahead), and behind it the lantern when both hands are wanted; lean: how the club hangs, radians.
 * lamp: where the left hand carries the lantern (left, up, ahead), and, up: where it goes to look at somebody by; flat: what a lantern swings.
 * sling: where the gun's grip is on the back, and the way it points. aim: the shoulder the butt is at. port: the grip, and the way it points, on the move.
 * far: metres from which the small things are not drawn. strap: metres the gun on the back comes in as they bend right over.
 */
export const CARRY = {
  belt: [0.03, 0.97, 0.02], lean: [0.1, 0.1], hip: [0.055, 0.88, -0.13],
  lamp: [0.27, 0.86, 0.13], up: [0.3, 1.42, 0.36], sling: [0.02, 0.98, -0.018], back: [0.42, 0.9, 0.02],
  aim: [-0.145, 1.47, 0.03], port: [-0.12, 1.02, 0.22], way: [0.62, 0.66, 0.42], far: 32, ease: 7, strap: 0.11,
};
/** How far out the hips are to the side and the back is behind, clothes and all, on somebody as they were drawn: [metres, metres (negative)]. Measured once for each outfit and build. */
const sizes = new Map();
function sizeOf(n) {
  const key = `${n.look?.outfit}|${n.look?.build}|${n.look?.top || ''}|${n.look?.bottom || ''}|${n.look?.armor || ''}`; if (sizes.has(key)) return sizes.get(key);
  const A = (n.mesh.userData.lods?.[0] || n.mesh.geometry).attributes, p = A.position, I = A.skinIndex, Wt = A.skinWeight, m = n.mesh.bindMatrix, arm = n.mesh.skeleton.bones.map((b) => /arm|hand|clav|thumb|index|middle|ring|pinky|finger/i.test(b.name)), v = V(); let hip = 0, back = 0;
  for (let i = 0; i < p.count; i++) { let on = 0; for (let j = 0; j < 4; j++) if (arm[I.getComponent(i, j)]) on += Wt.getComponent(i, j); if (on > 0.3) continue; v.fromBufferAttribute(p, i).applyMatrix4(m); if (v.y > 0.72 && v.y < 0.98 && Math.abs(v.z) < 0.14) hip = Math.max(hip, Math.abs(v.x)); if (v.y > 0.95 && v.y < 1.4 && Math.abs(v.x) < 0.12) back = Math.min(back, v.z); }
  const out = [Math.min(0.32, hip || 0.17), Math.max(-0.3, back || -0.14)]; sizes.set(key, out); return out;
}
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), _p = V(), _s = V();
const goal = () => ({ p: V(), f: V(0, 0, 1), n: V(0, -1, 0), firm: true });

/** One of the watch and what they carry. Made with their body, while it still stands as it was drawn (src/npc.js). */
export class WatchGear {
  constructor(npc) {
    this.n = npc; const B = npc.boneMap(), hips = B.pelvis, back = B.spine_03 || B.spine_02; npc.obj.updateWorldMatrix(true, true);
    this.L = goal(); this.R = goal(); this.lit = false; this.raise = 0; this.lamp = 0; this.gunW = 0; this.aiming = 0; this.kick = 0; this.swing = 0; this.sv = 0; this.was = V();
    // (What hangs on them hangs on the bone, put there in the standing pose: from then on it goes where they go.)
    const hang = (mesh, bone, at, quat) => { mesh.position.set(...at); mesh.quaternion.copy(quat); npc.obj.add(mesh); mesh.updateMatrixWorld(true); bone?.attach(mesh); return mesh; };
    const [hip, spine] = this.size = sizeOf(npc), k = npc.look?.set === 'f' ? 0.97 : 1, out = ([x, y, z]) => [x + Math.sign(x) * hip, y * k, z];
    this.club = hang(clubMesh(), hips, out(CARRY.belt), _q.setFromEuler(new THREE.Euler(Math.PI + CARRY.lean[0], 0, CARRY.lean[1])));
    this.slung = null; this.gun = null; this.hipAt = out(CARRY.hip); this.backBone = back; this.hipBone = hips;
    this.light = lanternMesh(); this.light.visible = false; npc.area.group.add(this.light);
    // (Where the hips are at rest, so that the lantern can hang on them when it is let go of.)
    this.hipSpot = V(...this.hipAt); npc.obj.localToWorld(this.hipSpot); if (hips) hips.worldToLocal(this.hipSpot);
  }
  /** The watch's gun is theirs to carry, or somebody else's. */
  haveGun(on) {
    if (!!on === !!this.slung) return; const n = this.n;
    if (!on) { this.slung.removeFromParent(); this.gun.removeFromParent(); this.slung = this.gun = null; this.out = false; return; }
    // (On the back it is put with the skeleton as it was at rest: the same place whatever they are doing when they are given it.)
    this.slung = shotgunMesh(); this.gun = shotgunMesh(); this.gun.visible = false; n.area.group.add(this.gun);
    const sk = n.mesh.skeleton, i = sk.bones.indexOf(this.backBone); _z.set(...CARRY.back).normalize().negate(); _x.set(0, 0, -1); _y.crossVectors(_z, _x).normalize(); _x.crossVectors(_y, _z);
    _m.makeBasis(_x, _y, _z).setPosition(CARRY.sling[0], CARRY.sling[1], this.size[1] + CARRY.sling[2]);
    if (i >= 0) { const rest = sk.boneInverses[i].clone().multiply(n.mesh.bindMatrix).multiply(_m); rest.decompose(this.slung.position, this.slung.quaternion, _s); this.slungAt = this.slung.position.clone(); this.slungIn = V(0, 0, 1).transformDirection(_m.copy(sk.boneInverses[i]).multiply(n.mesh.bindMatrix)); this.backBone.add(this.slung); this.slung.scale.setScalar(1 / n.scale); } else n.obj.add(this.slung);
  }
  /** Standing on their round they look about them, this way and that (radians off the way the place faces). Not with somebody to see to. */
  about(dt) {
    if (this.n.aimAt || this.n.lampUp || this.out || this.n.spot?.temp) { this.turned = 0; return 0; }
    if ((this.nextTurn = (this.nextTurn ?? 3) - dt) <= 0) { this.nextTurn = 3.5 + Math.random() * 5; this.turned = Math.random() < 0.3 ? 0 : (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 1.6); } return this.turned || 0;
  }
  /** The gun in both hands (`out`), or on the back again. */
  draw(on) { this.out = !!on && !!this.gun; }
  get busy() { const s = this.n.state; return s === 'fight' || s === 'lesson' || s === 'hit' || s === 'yield' || s === 'take' || !!this.n.blow || !!this.n.sprints || !!this.n.wields; }
  get lying() { const n = this.n; return n.limpNow || n.state === 'down' || n.state === 'dead' || !!n.floored || !!n.swim; }
  /** What their fingers do, for src/npc.js fistTick: { l, r }, or null to leave them be. */
  grip() { if (this.gunW > 0.4) return { l: 'grip', r: 'grip' }; if (this.inHand) return { l: 'grip', r: null }; return null; }
  get inHand() { return this.lit && this.lamp > 0.4; }
  /** Before the hands are placed: where they are to go. */
  hands(dt) {
    const n = this.n, o = n.obj.position, yaw = n.yaw, k = n.scale, e = Math.min(1, dt * CARRY.ease), fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz, lz = -fx;
    const at = (out, [l, u, f]) => out.set(o.x + (lx * l + fx * f) * k, o.y + u * k, o.z + (lz * l + fz * f) * k), way = (out, [l, u, f]) => out.set(lx * l + fx * f, u, lz * l + fz * f).normalize();
    const free = !this.lying && !n.carried && !n.load && (!n.handsFor || n.handsFor === 'watch'), gun = this.out && free ? 1 : 0;
    this.gunW += (gun - this.gunW) * e; const aim = gun && n.aimAt ? 1 : 0; this.aiming += (aim - this.aiming) * Math.min(1, dt * 9); this.kick = Math.max(0, this.kick - dt * 3.4);
    const lamp = this.lit && free && !gun && !this.busy ? 1 : 0; this.lamp += (lamp - this.lamp) * e; this.lift = (this.lift ?? 0) + ((n.lampUp ? 1 : 0) - (this.lift ?? 0)) * Math.min(1, dt * 5);
    if (this.gunW > 0.02 && this.gun) {
      // The gun first, then the hands on it: between held across them on the move, and at the shoulder.
      const a = this.aiming; way(_z, CARRY.way); if (n.aimAt) { at(_p, CARRY.aim); _y.copy(n.aimAt).sub(_p).normalize(); } else way(_y, [0, 0, 1]);
      const d = (this.dir ??= V()).copy(_z).lerp(_y, a).normalize(); d.y += this.kick * 0.22 * a; d.normalize();
      const P = (this.at ??= V()); at(P, CARRY.port); at(_s, CARRY.aim); _s.addScaledVector(d, (SHOTGUN.butt - 0.02 - this.kick * 0.05) * k); _s.y -= SHOTGUN.grip[1] * k; P.lerp(_s, a);
      // (Its own up: straight up as it is aimed; turned with its flat to their chest as it is carried.)
      const up = (this.up ??= V()); up.set(fx * (1 - a) * 0.9, 0.25 + a, fz * (1 - a) * 0.9).addScaledVector(d, -up.dot(d)).normalize(); const side = _x.crossVectors(d, up).normalize();       // (side: the gun's own right)
      const R = this.R, L = this.L, g = SHOTGUN;
      R.p.copy(P).addScaledVector(side, 0.02 * k).addScaledVector(d, -0.01 * k); R.n.copy(side).negate(); R.f.copy(d).multiplyScalar(0.8).addScaledVector(up, -0.52).addScaledVector(side, -0.22).normalize();
      L.p.copy(P).addScaledVector(d, (g.fore[0] - g.grip[0]) * k).addScaledVector(up, (g.grip[1] + g.fore[1]) * k); L.n.copy(up).addScaledVector(side, 0.25).normalize(); L.f.copy(d).multiplyScalar(0.62).addScaledVector(side, 0.72).normalize();
      if (free) n.handsOn(L, R, 0.06 * a, 'watch', 0.5 * a); n.dipNeck = gun ? 0.2 * a : 0;
    } else if (this.lamp > 0.02) {
      if (!free) return;
      const u = this.lift, H = this.L; at(H.p, CARRY.lamp).lerp(at(_p, CARRY.up), u); H.p.y += 0.012 * Math.sin((this.t = (this.t || 0) + dt) * 1.7);
      // (Taken off the belt, and hung on it again: the hand goes there first.)
      const c = Math.max(0, Math.min(1, (this.lamp - 0.5) / 0.45)); if (c < 1 && this.hipBone) H.p.lerp(this.hipBone.localToWorld(_s.copy(this.hipSpot)), 1 - c * c * (3 - 2 * c));
      way(H.f, [-0.1 + 0.25 * u, -0.92 + 1.1 * u, 0.36 + 0.4 * u]); way(H.n, [-1 + 0.4 * u, -0.1 - 0.5 * u, 0.1 + 0.2 * u]);
      n.handsOn(lamp ? H : null, null, 0, 'watch');
    } else if (n.handsFor === 'watch') n.handsOn(null);
  }
  /** What was in their hands as they went down falls, and lies there: the gun on its side, the lantern on its foot, out (D-150: both hung in the air where the hands had been). */
  fall(dt) {
    const n = this.n, A = n.area, F = (this.fell ??= [this.gun?.visible && [this.gun, 0.03], this.light.visible && [this.light, 0.29]].filter(Boolean).map(([m, up]) => {
      const q = m.quaternion.clone(), way = V(0, 0, 1).applyQuaternion(q).setY(0); if (way.lengthSq() < 0.01) way.set(Math.sin(n.yaw), 0, Math.cos(n.yaw)); way.normalize();
      const to = new THREE.Quaternion().setFromRotationMatrix(m === this.gun ? new THREE.Matrix4().makeBasis(V(0, 1, 0), V().crossVectors(way, V(0, 1, 0)), way) : new THREE.Matrix4().makeRotationY(n.yaw)); if (m === this.light) m.userData.lit(false);
      return { m, up, q, to, y0: m.position.y, v: 0, x: (Math.random() - 0.5) * 0.7, z: (Math.random() - 0.5) * 0.7 };
    }));
    for (const f of F) {
      if (f.done) continue; const p = f.m.position; f.v += 9.8 * dt; p.y -= f.v * dt; p.x += f.x * dt; p.z += f.z * dt;
      const L = A.landAt(p.x, Math.max(p.y, n.obj.position.y), p.z), land = L.y + f.up; f.m.quaternion.slerpQuaternions(f.q, f.to, Math.min(1, Math.max(0, (f.y0 - p.y) / Math.max(0.05, f.y0 - land))));
      if (p.y <= land) { p.y = land; f.m.quaternion.copy(f.to); f.done = true; if (L.wet) f.m.visible = false; }      // (into the sea: gone)
    }
  }
  /** Out of your sight they are not moved, and what they carry is not left behind in the air: the gun is not drawn, and the lantern's light goes with them. */
  unseen() {
    if (this.lying) return; if (this.gun) this.gun.visible = false; const M = this.light, n = this.n, o = n.obj.position; if (!M.visible) return;
    const fx = Math.sin(n.yaw), fz = Math.cos(n.yaw), [l, u, f] = CARRY.lamp; M.position.set(o.x + fz * l + fx * f, o.y + u, o.z - fx * l + fz * f); this.was.copy(M.position);
  }
  /** After: what they hold goes where the hands have gone, and what hangs, hangs. */
  hold(dt) {
    if (this.lying && !this.n.swim) { this.club.visible = this.n.wields !== 'watch_club' && this.n.sheet.count('watch_club') > 0; this.fall(dt); if (this.slung) this.slung.visible = !this.fell.some((f) => f.m === this.gun); return; }
    this.fell = null;
    const n = this.n, k = n.scale, drawn = (n.eyeD2 ?? 0) < CARRY.far ** 2 && n.obj.visible; this.club.visible = drawn && n.wields !== 'watch_club' && n.sheet.count('watch_club') > 0;
    if (this.slung) {
      const inHands = this.gunW > 0.35 && !this.lying; this.slung.visible = !inHands && drawn; this.gun.visible = inHands;
      // (Bent over, kneeling by somebody, it comes in with the strap: hung clear of a straight back, it stood a hand's breadth off a bent one.)
      if (this.slungAt && this.slung.visible) { const e = this.backBone.matrixWorld.elements, up = e[5] / Math.hypot(e[4], e[5], e[6]), t = Math.max(0, Math.min(1, (0.93 - up) / 0.35)); this.slung.position.copy(this.slungAt).addScaledVector(this.slungIn, CARRY.strap * t * t * (3 - 2 * t)); }
      if (inHands) { _x.crossVectors(this.dir, this.up).normalize(); this.gun.quaternion.setFromRotationMatrix(_m.makeBasis(_x, this.up, _z.copy(this.dir).negate())); this.gun.position.copy(this.at); this.gun.scale.setScalar(1); }
    }
    const M = this.light; M.visible = this.lit && n.obj.visible && !(n.swim && n.swim.phase !== 'ashore'); if (!M.visible) return;
    const w = this.lying ? 0 : this.lamp; if (n.reach && w > 0.02) { n.reach.palm('l', _p); _p.addScaledVector(n.reach.arm.l.n, 0.012 * k); }
    this.hipBone.localToWorld(_s.copy(this.hipSpot)); if (w > 0.5 && n.reach?.arm.l.w > 0.75) _s.copy(_p); if (this.lying) _s.y = Math.max(_s.y, n.obj.position.y + 0.3);
    // (It swings as they go: a little pendulum, pushed by the change of their pace.)
    const v = this.was.distanceToSquared(_s) < 1 && dt > 0 ? Math.hypot(_s.x - this.was.x, _s.z - this.was.z) / Math.max(dt, 0.008) : 0; this.was.copy(_s); const push = (v - (this.pace || 0)); this.pace = v; this.sv += (-this.swing * 42 - this.sv * 2.2 - push * 1.6) * Math.min(dt, 0.04); this.swing = Math.max(-0.5, Math.min(0.5, this.swing + this.sv * Math.min(dt, 0.04)));
    M.position.copy(_s); M.quaternion.setFromEuler(new THREE.Euler(this.swing, n.yaw, 0, 'YXZ')); M.userData.lit(true);
  }
  /** The end of the barrels, in the world. */
  muzzle(out) { return this.gun ? this.gun.localToWorld(out.copy(SHOTGUN.muzzle)) : out.copy(this.n.obj.position); }
  /** Where the lantern's light is, or null if it is not lit. */
  shine(out) { return this.lit && this.light.visible ? out.copy(this.light.position).setY(this.light.position.y - 0.19) : null; }
  end() { this.haveGun(false); this.light.removeFromParent(); this.club.removeFromParent(); }
}

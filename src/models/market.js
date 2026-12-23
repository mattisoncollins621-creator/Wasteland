// Market and harbor props from Matt's Gemini picture (art/props/market_harbor.jpg), built in code: a market stall
// with a striped awning, a handcart, a drying rack with nets and fish, lobster pots, a stack of crates and sacks, and
// a mooring bollard on its timber plinth. Front faces +z. Nothing hangs loose that would need to swing.
import * as THREE from 'three';
import { box, rod, painted, shared, lambert, texture } from './kit.js';
import { M } from './materials.js';
import { makeCrate } from './crate.js';

const add = (g, m) => { g.add(m); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
const wood = () => M.drift(), dark = () => M.driftDark();

// Rope and sacking: Matt's woven cloth, tinted. Net: knotted mesh painted in code, see-through between the cords.
const linenBoth = () => shared('linenBoth', () => { const m = lambert({ map: texture('cloth.jpg'), side: THREE.DoubleSide }); m.color.setRGB(1.05, 1.02, 0.94); return m; });
const rope = () => shared('rope', () => { const m = lambert({ map: texture('cloth.jpg') }); m.color.setRGB(0.95, 0.82, 0.6); return m; });
const sacking = () => shared('sacking', () => { const m = lambert({ map: texture('cloth.jpg') }); m.color.setRGB(1.05, 0.9, 0.66); return m; });
const net = () => shared('net', () => lambert({
  map: painted('net', 256, (c, s) => {
    c.clearRect(0, 0, s, s); c.strokeStyle = '#d8d0bc'; c.lineWidth = 3;
    for (let i = -s; i < 2 * s; i += 32) { c.beginPath(); c.moveTo(i, 0); c.lineTo(i + s, s); c.stroke(); c.beginPath(); c.moveTo(i + s, 0); c.lineTo(i, s); c.stroke(); }
    c.fillStyle = '#c8bea6'; for (let x = 0; x < s; x += 32) for (let y = 0; y < s; y += 32) c.fillRect(x - 3, y - 3, 6, 6);   // knots
  }), transparent: true, alphaTest: 0.4, side: THREE.DoubleSide,
}));
const fishMat = () => shared('fish', () => lambert({
  map: painted('fish', 64, (c, s) => {
    const g = c.createLinearGradient(0, 0, 0, s); g.addColorStop(0, '#5f6f78'); g.addColorStop(0.5, '#aab4b4'); g.addColorStop(1, '#d9d2c0');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    c.fillStyle = 'rgba(60,70,80,0.35)'; for (let i = 0; i < 40; i++) c.fillRect((i * 37) % s, (i * 23) % (s / 2), 3, 2);
  }),
}));

/** Market stall: a plank counter, four posts, a striped awning sloping to the front with a patch, two open crates
 *  under the counter. 1.7 wide, 2.15 tall at the front. */
export function makeStall() {
  const g = new THREE.Group(); g.name = 'market_stall';
  const W = 1.7, D = 0.8;
  add(g, box(W, 0.06, D, M.woodTop(), { tile: 1.2, pos: [0, 0.9, 0] }));                                   // counter top
  add(g, box(W, 0.78, 0.04, wood(), { tile: 1.2, swap: true, pos: [0, 0.48, D / 2 - 0.02] }));             // front boards
  for (const s of [-1, 1]) add(g, box(0.04, 0.78, D, wood(), { tile: 1.2, swap: true, pos: [s * (W / 2 - 0.02), 0.48, 0] }));
  add(g, box(W - 0.1, 0.04, D - 0.1, dark(), { pos: [0, 0.2, 0] }));                                     // shelf under
  for (const [sx, sz, h] of [[-1, 1, 2.15], [1, 1, 2.15], [-1, -1, 1.95], [1, -1, 1.95]]) {
    add(g, box(0.08, h, 0.08, wood(), { tile: 1.2, swap: true, pos: [sx * (W / 2 + 0.02), h / 2, sz * (D / 2 + 0.02)] }));
  }
  for (const s of [-1, 1]) {                                                                              // braces
    const b = add(g, box(0.05, 0.5, 0.05, wood(), { pos: [s * (W / 2 + 0.02), 1.25, D / 2 - 0.12] })); b.rotation.x = 0.7;
  }
  const slope = Math.atan2(0.2, D + 0.3);
  const aw = add(g, box(W + 0.3, 0.015, D + 0.45, M.awning(), { pos: [0, 2.08, 0.05] })); aw.rotation.x = slope;
  const val = add(g, box(W + 0.3, 0.22, 0.012, M.awning(), { pos: [0, 2.06, D / 2 + 0.28] })); val.rotation.x = 0.08;   // front drop
  add(g, box(0.3, 0.004, 0.22, sacking(), { pos: [0.35, 2.12, 0.0] })).rotation.x = slope;               // a patch
  for (const [x, r] of [[-0.42, 0.1], [0.38, -0.15]]) {                                                    // open crates on the shelf
    const c = add(g, new THREE.Group()); c.position.set(x, 0.22, 0.02); c.rotation.y = r;
    add(c, box(0.5, 0.03, 0.36, wood(), { pos: [0, 0.015, 0] }));
    for (const [w, d, px, pz] of [[0.5, 0.02, 0, 0.17], [0.5, 0.02, 0, -0.17], [0.02, 0.36, 0.24, 0], [0.02, 0.36, -0.24, 0]]) add(c, box(w, 0.24, d, wood(), { pos: [px, 0.12, pz] }));
  }
  return g;
}

/** A two-wheeled handcart: a plank box with a band of old sage paint, iron corners, spoked wheels, two handles. */
export function makeHandcart() {
  const g = new THREE.Group(); g.name = 'handcart';
  g.userData.solids = [[0.6, 0.5, 0.95, 0, 0.25, -1.07]];     // the handles, out past the box the cart is placed with
  const L = 1.2, Wd = 0.75, y0 = 0.42;
  add(g, box(Wd, 0.04, L, M.planks(), { tile: 1.2, pos: [0, y0, 0] }));
  for (const s of [-1, 1]) {
    add(g, box(0.04, 0.36, L, wood(), { tile: 1.2, pos: [s * (Wd / 2), y0 + 0.2, 0] }));
    add(g, box(0.045, 0.1, L * 0.6, M.greenPaint(), { pos: [s * (Wd / 2 + 0.002), y0 + 0.24, 0.1] }));
    add(g, box(Wd, 0.36, 0.04, wood(), { tile: 1.2, pos: [0, y0 + 0.2, s * (L / 2)] }));
    for (const e of [-1, 1]) add(g, box(0.06, 0.38, 0.06, M.iron(), { pos: [s * (Wd / 2), y0 + 0.2, e * (L / 2)] }));
    const h = add(g, box(0.05, 0.05, 1.0, wood(), { pos: [s * 0.25, y0 - 0.02, -L / 2 - 0.45] })); h.rotation.x = -0.18;   // handles
    // wheel: rim, hub and spokes, on the side, axle under the middle
    const wh = add(g, new THREE.Group()); wh.position.set(s * (Wd / 2 + 0.08), 0.36, 0.1);
    const rim = add(wh, new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.035, 6, 22), dark())); rim.rotation.y = Math.PI / 2;
    const hub = add(wh, rod(0.06, 0.06, 0.1, M.iron(), 8)); hub.rotation.z = Math.PI / 2;
    for (let k = 0; k < 8; k++) { const sp = add(wh, rod(0.014, 0.014, 0.64, wood(), 5)); sp.rotation.x = k * Math.PI / 8; }
  }
  add(g, rod(0.025, 0.025, Wd + 0.2, M.iron(), 6)).rotation.z = Math.PI / 2;
  g.children.at(-1).position.set(0, 0.36, 0.1);
  return g;
}

/**
 * The Mouton sisters' handcart (D-120): a flat bed as long as a person, low rails, open at both ends so somebody can be
 * slid onto it, two spoked wheels that turn (`userData.axle`), and two handles that come up to the hands at the back
 * (-z). userData: grips: where the palms go on the handles, left then right; bed: the height of its boards; wheel: the
 * wheels' radius; handAt: how far behind its middle the grips are.
 */
export function makeBodyCart() {
  const g = new THREE.Group(); g.name = 'body-cart';
  const L = 1.72, Wd = 0.6, y0 = 0.5, R = 0.375, frame = add(g, new THREE.Group()), axle = add(g, new THREE.Group());
  frame.name = 'frame'; axle.name = 'axle';
  add(frame, box(Wd, 0.04, L, M.planks(), { tile: 1.2, pos: [0, y0, 0] }));
  for (const z of [-0.62, 0, 0.62]) add(frame, box(Wd + 0.04, 0.05, 0.07, wood(), { pos: [0, y0 - 0.045, z] }));               // cross pieces under the boards
  for (const s of [-1, 1]) {
    add(frame, box(0.035, 0.1, L, wood(), { tile: 1.2, pos: [s * (Wd / 2), y0 + 0.07, 0] }));                                      // rails
    add(frame, box(0.05, 0.07, L * 0.96, wood(), { pos: [s * (Wd / 2 - 0.06), y0 - 0.05, 0] }));                                 // long beams
    for (const z of [-0.8, 0.8]) add(frame, box(0.045, 0.13, 0.05, M.iron(), { pos: [s * (Wd / 2 + 0.004), y0 + 0.055, z] }));   // corner irons
    // The handle: out of the beam at the back, up to the hand, and level where it is held.
    const from = [s * 0.25, y0 - 0.03, -L / 2 + 0.1], to = [s * 0.27, 0.86, -1.3], len = Math.hypot(to[1] - from[1], to[2] - from[2]);
    const h = add(frame, box(0.045, 0.045, len + 0.04, wood(), { pos: [s * 0.26, (from[1] + to[1]) / 2, (from[2] + to[2]) / 2] })); h.rotation.x = Math.atan2(to[1] - from[1], -(to[2] - from[2]));
    add(frame, box(0.04, 0.04, 0.3, dark(), { pos: [s * 0.27, 0.86, -1.42] }));
    const leg = add(frame, box(0.045, 0.42, 0.045, wood(), { pos: [s * 0.24, 0.25, -0.68] })); leg.rotation.x = 0.08;              // it stands on two legs when it is let go
    // Wheel: rim, hub and spokes.
    const wh = add(axle, new THREE.Group()); wh.position.x = s * (Wd / 2 + 0.1);
    const rim = add(wh, new THREE.Mesh(new THREE.TorusGeometry(R - 0.03, 0.03, 6, 22), dark())); rim.rotation.y = Math.PI / 2;
    const hub = add(wh, rod(0.055, 0.055, 0.11, dark(), 8)); hub.rotation.z = Math.PI / 2;
    for (let k = 0; k < 6; k++) { const sp = add(wh, rod(0.014, 0.014, (R - 0.04) * 2, wood(), 5)); sp.rotation.x = k * Math.PI / 6; }
  }
  add(axle, rod(0.024, 0.024, Wd + 0.2, dark(), 6)).rotation.z = Math.PI / 2;
  axle.position.set(0, R, 0.06);
  g.userData = { grips: [[0.27, 0.885, -1.45], [-0.27, 0.885, -1.45]], bed: y0 + 0.02, wheel: R, handAt: 1.45, axle: 'axle' };
  return g;
}

/** Somebody washed and wrapped in linen, feet to head along +z, lying on y = 0 (`long` metres, crown to heel), with
 *  the cord round it in four places. `show(u)`: how far up from the feet the linen has been drawn, 0 to 1. */
export function makeWrapped(long = 1.8) {
  // (Half the width and the whole height, from the heels to the crown.)
  const P = [[0, 0.03, 0.05], [0.02, 0.135, 0.22], [0.06, 0.15, 0.27], [0.12, 0.14, 0.2], [0.25, 0.165, 0.2], [0.36, 0.2, 0.22], [0.46, 0.255, 0.235], [0.56, 0.275, 0.24], [0.68, 0.275, 0.265], [0.78, 0.25, 0.255], [0.835, 0.15, 0.2], [0.88, 0.115, 0.225], [0.94, 0.115, 0.24], [0.985, 0.08, 0.17], [1, 0.02, 0.09]];
  const RINGS = 56, SEG = 14, pos = [], uv = [], idx = [], at = (t) => { let i = 1; while (i < P.length - 1 && P[i][0] < t) i++; const [a, b] = [P[i - 1], P[i]], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0]))), e = k * k * (3 - 2 * k); return [a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e]; };
  for (let r = 0; r <= RINGS; r++) {
    const t = r / RINGS, [w, h] = at(t);
    for (let s = 0; s <= SEG; s++) {
      const a = s / SEG * Math.PI * 2, fold = 1 + 0.035 * Math.sin(a * 3 + t * 9) + 0.025 * Math.sin(t * 46 + a * 2);
      const c = Math.cos(a), sn = Math.sin(a), k = Math.pow(Math.abs(sn), 0.8) * Math.sign(sn);
      pos.push(c * w * fold, Math.max(0.004, h / 2 + k * h / 2 * (sn > 0 ? fold : 1)), (t - 0.5) * long); uv.push(s / SEG * 1.4, t * 2.6);
    }
  }
  for (let r = 0; r < RINGS; r++) for (let s = 0; s < SEG; s++) { const a = r * (SEG + 1) + s, b = a + SEG + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const g = new THREE.Group(); g.name = 'wrapped-body';
  const cloth = add(g, new THREE.Mesh(geo, linenBoth())); cloth.castShadow = true;
  const cords = [0.13, 0.36, 0.62, 0.83].map((t) => { const [w, h] = at(t), c = add(g, new THREE.Mesh(new THREE.TorusGeometry(1, 0.055, 5, 18), rope())); c.scale.set(w * 1.05, h / 2 * 1.06, 0.2); c.position.set(0, h / 2, (t - 0.5) * long); return { t, c }; });
  // (`loose`: how loose it lies, 1 as it is drawn up over them, 0 once it is tied; the cords go on from the feet up as it is drawn in.)
  g.userData.show = (u, loose = 0) => { geo.setDrawRange(0, Math.round(Math.max(0, Math.min(1, u)) * RINGS) * SEG * 6); cloth.scale.set(1 + 0.32 * loose, 1 + 0.55 * loose, 1); for (const { t, c } of cords) c.visible = u >= 1 && 1 - loose >= t; };
  g.userData.dispose = () => { geo.dispose(); for (const { c } of cords) c.geometry.dispose(); };
  g.userData.show(1);
  return g;
}

/** A-frame drying rack: lashed poles, two rails, nets hung over them (see-through) and two fish on hooks. */
export function makeDryingRack() {
  const g = new THREE.Group(); g.name = 'drying_rack';
  const W = 1.9, H = 1.9;
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    const p = add(g, rod(0.035, 0.04, H + 0.15, wood(), 6)); p.position.set(s * W / 2, H / 2, f * 0.32); p.rotation.x = -f * 0.17;
  }
  for (const y of [H - 0.08, 1.05]) { const r = add(g, rod(0.03, 0.03, W + 0.3, wood(), 6)); r.rotation.z = Math.PI / 2; r.position.set(0, y, y > 1.5 ? 0 : 0.17); }
  for (const s of [-1, 1]) add(g, new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 4, 10), rope())).position.set(s * W / 2, H - 0.08, 0);   // lashings
  for (const [x, w, drop] of [[-0.45, 0.7, 0.85], [0.35, 0.6, 0.7]]) {                                       // nets over the top rail
    const n = add(g, new THREE.Mesh(new THREE.PlaneGeometry(w, drop, 4, 4), net()));
    const p = n.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin((p.getY(i) / drop + 0.5) * Math.PI) * Math.cos(p.getX(i) * 9));   // sagging folds
    n.geometry.computeVertexNormals(); n.position.set(x, H - 0.08 - drop / 2, 0.02);
  }
  for (const [x, l] of [[0.55, 0.3], [0.75, 0.26]]) {                                                       // fish, hanging by the gills
    const f = add(g, new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6), fishMat())); f.scale.set(0.045, l / 2, 0.022); f.position.set(x, H - 0.25 - l / 2, 0.04);
    const tail = add(g, new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.07, 4), fishMat())); tail.position.set(x, H - 0.25 - l - 0.02, 0.04);
    add(g, box(0.006, 0.14, 0.006, M.iron(), { pos: [x, H - 0.15, 0.04] }));
  }
  return g;
}

/** A net off the rack for mending, spread before whoever kneels at it (their place at 0, ahead of them +z), with a fold
 *  of it raised to where a hand holds it: 0.42 up and 0.42 ahead. `high` 0.16: the net as it lies there. */
export function makeNetHeap(high = 1) {
  const g = new THREE.PlaneGeometry(1.15, 1.0, 20, 18).rotateX(-Math.PI / 2), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i) + 0.62, r = Math.hypot((x - 0.05) * 1.15, z - 0.42), lift = 0.40 * Math.exp(-((r / 0.13) ** 1.1));
    p.setXYZ(i, x * (1 - 0.35 * lift), 0.03 + lift + 0.028 * (1 + Math.sin(x * 17 + z * 5) * Math.cos(z * 14 - x * 6)), z); if (high < 1) p.setY(i, p.getY(i) * high); uv.setXY(i, uv.getX(i) * 1.6, uv.getY(i) * 1.4);
  }
  g.computeVertexNormals();
  const o = new THREE.Group(); o.name = 'net_heap'; add(o, new THREE.Mesh(g, net())); return o;
}

/** Firewood at a chopping block: a log stood on the block to be split (its top 0.8 up, at 0, 0) and a few split pieces
 *  on the ground by whoever is splitting them (they stand at +z). */
export function makeFirewood() {
  const g = new THREE.Group(); g.name = 'firewood';
  const cut = shared('cut-wood', () => lambert({ color: 0xb08d5e }));
  add(g, rod(0.085, 0.095, 0.46, M.bark(), 9)).position.set(0, 0.57, 0); add(g, rod(0.078, 0.078, 0.006, cut, 9)).position.set(0, 0.802, 0);
  for (const [x, y, z, ry, rz] of [[-0.72, 0.055, 0.72, 0.4, 0], [-0.62, 0.055, 0.92, 0.1, 0], [-0.68, 0.14, 0.82, 0.9, 0.06], [-0.95, 0.055, 0.9, 1.5, 0]]) {
    const h = add(g, new THREE.Group()); h.position.set(x, y, z); h.rotation.set(0, ry, rz);
    const half = add(h, new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.42, 7, 1, false, 0, Math.PI), M.bark())); half.rotation.set(0, 0, Math.PI / 2); half.rotation.x = -Math.PI / 2;
    add(h, box(0.42, 0.006, 0.165, cut, { pos: [0, -0.002, 0] }));
  }
  return g;
}

/** Lobster pots: wooden bases, bent-wood hoops, slats and netting, three stacked (two below, one on top). */
export function makeLobsterPots() {
  const g = new THREE.Group(); g.name = 'lobster_pots';
  const pot = (x, y, z, r) => {
    const p = add(g, new THREE.Group()); p.position.set(x, y, z); p.rotation.y = r;
    const L = 0.7, R = 0.24;
    add(p, box(0.52, 0.04, L, wood(), { pos: [0, 0.02, 0] }));
    for (const z0 of [-L / 2 + 0.04, 0, L / 2 - 0.04]) { const h = add(p, new THREE.Mesh(new THREE.TorusGeometry(R, 0.012, 4, 14, Math.PI), wood())); h.position.set(0, 0.04, z0); }
    for (let k = 1; k < 6; k++) { const a = k * Math.PI / 6; const s = add(p, rod(0.01, 0.01, L, wood(), 4)); s.rotation.x = Math.PI / 2; s.position.set(Math.cos(a) * R, 0.04 + Math.sin(a) * R, 0); }
    const n = add(p, new THREE.Mesh(new THREE.CylinderGeometry(R - 0.01, R - 0.01, L - 0.06, 14, 1, true, -Math.PI / 2, Math.PI), net()));
    n.rotation.x = -Math.PI / 2; n.position.y = 0.04;                                   // the netted half arches up
    return p;
  };
  pot(-0.29, 0, 0, 0.05); pot(0.29, 0, 0.02, -0.04); pot(0, 0.27, 0.02, 0.1);
  add(g, new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.018, 5, 14), rope())).position.set(0.42, 0.04, 0.42);  // a coil of line beside
  g.children.at(-1).rotation.x = Math.PI / 2;
  return g;
}

/** Cargo: two crates (one painted sage), one on top with a coil of rope, and two sacks leaning on them. */
export function makeCargoStack() {
  const g = new THREE.Group(); g.name = 'cargo_stack';
  const a = add(g, makeCrate(0.55)); a.position.set(-0.3, 0, 0); a.rotation.y = 0.1;
  const b = add(g, makeCrate(0.5)); b.position.set(0.3, 0, -0.05); b.rotation.y = -0.2;
  const c = add(g, makeCrate(0.42)); c.position.set(-0.25, 0.55, 0); c.rotation.y = 0.35;
  const coil = add(g, new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.03, 6, 16), rope())); coil.rotation.x = Math.PI / 2; coil.position.set(-0.25, 0.99, 0);
  for (const [x, z, h] of [[0.15, 0.38, 0.5], [0.55, 0.3, 0.42]]) {
    const prof = [[0, 0], [0.13, 0.01], [0.16, 0.08], [0.165, 0.3], [0.14, 0.62], [0.09, 0.8], [0.05, 0.88], [0.07, 0.96], [0, 1]];
    const s = add(g, new THREE.Mesh(new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 12), sacking()));
    s.scale.set(1, h, 0.85); s.position.set(x, 0, z); s.rotation.z = 0.1;
    add(g, new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 4, 8), rope())).position.set(x + 0.08 * h, h * 0.86, z);   // tied neck
    g.children.at(-1).rotation.x = Math.PI / 2;
  }
  return g;
}

/** Mooring bollard: a rusted iron post with a mushroom cap on a plate, bolted to a timber plinth, rope wound round. */
export function makeBollard() {
  const g = new THREE.Group(); g.name = 'bollard';
  add(g, box(0.62, 0.12, 0.62, M.planks(), { tile: 1.2, pos: [0, 0.06, 0] }));
  add(g, box(0.44, 0.03, 0.44, M.rust(), { pos: [0, 0.135, 0] }));
  for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) add(g, rod(0.018, 0.018, 0.03, M.iron(), 6)).position.set(x, 0.16, z);
  const post = add(g, new THREE.Mesh(new THREE.LatheGeometry([[0.12, 0], [0.1, 0.05], [0.09, 0.3], [0.12, 0.36], [0.16, 0.4], [0.15, 0.45], [0, 0.47]].map(([r, y]) => new THREE.Vector2(r, y)), 12), M.rust()));
  post.position.y = 0.15;
  for (const [y, k] of [[0.27, 1], [0.31, 0.97]]) { const r = add(g, new THREE.Mesh(new THREE.TorusGeometry(0.115 * k, 0.022, 5, 16), rope())); r.rotation.x = Math.PI / 2; r.position.y = y; }
  return g;
}

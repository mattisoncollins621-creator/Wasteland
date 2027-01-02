// What people wash at and in (D-160): the iron pump in the square with its stone trough, Lottie's bath room behind the pub and the laundry basket by its door, and the water in all of
// them. The washstand is in src/models/furniture.js and the tin tub in src/models/home.js, as they were. Built in code from textures the game already has.
import * as THREE from 'three';
import { box, panel } from './kit.js';
import { M } from './materials.js';

const lathe = (pts, mat, seg = 14) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
const cyl = (r0, r1, h, mat, seg = 10) => new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, seg), mat);

/**
 * The pump, in its own space: its front is +z, where you stand (`stand` metres from the middle of it). trough: [half its width, half its depth, how high its rim is, how high the water is];
 * tip: the end of the spout; pivot: what the handle turns on; grip: the end of the handle from there, [out to the side, down, forward], when it is down; swing: how far up it goes, in radians.
 */
export const PUMP = { stand: 0.5, trough: [0.42, 0.25, 0.56, 0.44], tip: [0, 0.97, 0.02], pivot: [0.055, 1.27, -0.33], grip: [0.29, -0.3, 0.36], swing: 0.72 };
/** The pump and its trough, without the handle: that moves (`pumpHandle`). */
export function makePump() {
  const g = new THREE.Group(); g.name = 'pump'; const [w, d, rim, water] = PUMP.trough, iron = M.stoveIron(), stone = M.slab(), t = 0.085, add = (m) => (g.add(m), m);
  // The trough: four thick stone sides on a plinth, and water in it.
  add(box(w * 2 + 0.16, 0.09, d * 2 + 0.24, stone, { tile: 1.1, pos: [0, 0.045, -0.125] }));
  for (const s of [-1, 1]) { add(box(w * 2, rim - 0.06, t, stone, { tile: 1.1, pos: [0, (rim + 0.06) / 2, s * (d - t / 2)] })); add(box(t, rim - 0.065, d * 2 - t * 2 + 0.01, stone, { tile: 1.1, pos: [s * (w - t / 2), (rim + 0.055) / 2, 0] })); }
  add(box(w * 2 - t, 0.05, d * 2 - t, stone, { tile: 1.1, pos: [0, 0.12, 0] }));
  const still = add(new THREE.Mesh(new THREE.PlaneGeometry(w * 2 - t * 2 + 0.01, d * 2 - t * 2 + 0.01).rotateX(-Math.PI / 2), waterPaint())); still.position.y = water;
  // The pump itself: a fluted iron column on a foot, its head, and the spout that bends over the trough.
  const col = [[0.0, 0.09], [0.13, 0.09], [0.125, 0.14], [0.085, 0.17], [0.072, 0.2], [0.064, 0.92], [0.078, 0.95], [0.09, 0.99], [0.086, 1.05], [0.07, 1.08], [0.074, 1.14], [0.05, 1.21], [0.022, 1.25], [0.022, 1.33], [0.03, 1.36], [0.016, 1.39], [0, 1.395]];
  const c = add(lathe(col, iron, 16)); c.position.z = PUMP.pivot[2];
  for (const y of [0.5, 0.95]) { const ring = add(new THREE.Mesh(new THREE.TorusGeometry(y > 0.9 ? 0.082 : 0.07, 0.011, 6, 18), iron)); ring.rotation.x = Math.PI / 2; ring.position.set(0, y, PUMP.pivot[2]); }
  const tip = PUMP.tip, curve = new THREE.CatmullRomCurve3([[0, 1.02, PUMP.pivot[2] + 0.04], [0, 1.035, PUMP.pivot[2] + 0.16], [0, 1.04, tip[2] - 0.1], [0, 1.02, tip[2] - 0.02], [0, tip[1], tip[2]]].map((p) => new THREE.Vector3(...p)));
  add(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.03, 9, false), iron)); const lip = add(new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.007, 6, 12), iron)); lip.rotation.x = Math.PI / 2; lip.position.set(...tip); const dark = add(new THREE.Mesh(new THREE.CircleGeometry(0.027, 12).rotateX(Math.PI / 2), M.soot())); dark.position.set(tip[0], tip[1] + 0.004, tip[2]);
  // What the handle turns on, on its right side.
  add(box(0.05, 0.1, 0.05, iron, { pos: [0.03, PUMP.pivot[1] - 0.02, PUMP.pivot[2]] }));
  return g;
}
/** Its handle: a group at the pivot; turned by `pumpAt`. */
export function pumpHandle() {
  const g = new THREE.Group(), iron = M.stoveIron(), G = new THREE.Vector3(...PUMP.grip), len = G.length(); g.name = 'pump handle'; g.position.set(...PUMP.pivot);
  const arm = new THREE.Group(), rod = cyl(0.0125, 0.015, len - 0.1, iron, 8); rod.rotation.x = Math.PI / 2; rod.position.z = (len - 0.1) / 2; arm.add(rod); const grip = cyl(0.0165, 0.0165, 0.135, M.woodTop(), 10); grip.rotation.x = Math.PI / 2; grip.position.z = len - 0.03; arm.add(grip);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.021, 8, 6), iron); knob.position.z = len + 0.045; arm.add(knob); const pin = cyl(0.02, 0.02, 0.05, iron, 8); pin.rotation.z = Math.PI / 2; arm.add(pin); arm.lookAt(G); g.add(arm); g.userData.arm = arm; return g;
}
const _x = new THREE.Vector3(1, 0, 0), _g = new THREE.Vector3();
/** Where the middle of the grip is, and the way the handle points, with it `u` of the way down (0: up; 1: down), in the pump's own space. */
export function gripAt(u, out = new THREE.Vector3(), way = null) { out.set(...PUMP.grip).applyAxisAngle(_x, -PUMP.swing * (1 - u)); if (way) way.copy(out).normalize(); const l = out.length(); return out.multiplyScalar((l - 0.03) / l).add(_g.set(...PUMP.pivot)); }
export function pumpAt(handle, u) { handle.rotation.x = -PUMP.swing * (1 - u); }

let paint = null;
/** Still water in something, by itself: dark, a little green, and what is under it shows through. */
export function waterPaint() { return (paint ??= Object.assign(new THREE.MeshPhongMaterial({ color: 0x33413d, specular: 0x28322f, shininess: 24, transparent: true, opacity: 0.8, depthWrite: false }), { name: 'still water' })); }
/** The water in the tin tub: an oval, milky with soap. Its middle at the middle of the tub. */
export const TUB = { high: 0.37, half: [0.6, 0.327], floor: 0.08 };
let suds = null;
export function tubWater() {
  if (!suds) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 144; const g = c.getContext('2d'); g.fillStyle = '#9fa79c'; g.fillRect(0, 0, 256, 144); let s = 5; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 70; i++) { g.fillStyle = `rgba(${r() < 0.5 ? '186,192,180' : '128,138,130'},0.12)`; g.beginPath(); g.ellipse(r() * 256, r() * 144, 10 + r() * 34, 4 + r() * 14, r() * 3, 0, 6.3); g.fill(); }
    // (Suds: little rings in rafts, most of them round the edge.)
    for (let k = 0; k < 46; k++) { const a = r() * 6.28, q = 0.3 + r() ** 0.6 * 0.66, x = 128 + Math.cos(a) * 126 * q, y = 72 + Math.sin(a) * 70 * q; for (let i = 0; i < 26; i++) { const d = r() ** 0.7 * 15, b = r() * 6.28, R = 0.5 + r() ** 2 * 2.6; g.fillStyle = `rgba(228,231,222,${0.2 + r() * 0.3})`; g.beginPath(); g.arc(x + Math.cos(b) * d, y + Math.sin(b) * d * 0.7, R, 0, 6.3); g.fill(); g.strokeStyle = 'rgba(150,160,150,0.25)'; g.lineWidth = 0.4; g.stroke(); } }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; suds = new THREE.MeshPhongMaterial({ map: t, specular: 0x44504a, shininess: 40, transparent: true, opacity: 0.95 }); suds.name = 'bath water';
  }
  const geo = new THREE.CircleGeometry(1, 36).rotateX(-Math.PI / 2), m = new THREE.Mesh(geo, suds); m.scale.set(TUB.half[0], 1, TUB.half[1]); m.name = 'tub water'; return m;
}
/** Linen over the edge of a wicker basket, for Lottie's laundry. Round, 0.62 m across; `full`: with somebody's clothes in it. */
export function makeBasket() {
  const g = new THREE.Group(), wick = M.barrelWood(); g.name = 'laundry basket'; const b = lathe([[0, 0.02], [0.2, 0.0], [0.235, 0.12], [0.265, 0.3], [0.285, 0.33], [0.27, 0.345], [0.248, 0.32], [0.215, 0.1], [0.18, 0.05], [0, 0.05]], wick, 18); g.add(b);
  for (const y of [0.06, 0.13, 0.2, 0.27]) { const r = 0.212 + y * 0.18, t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0085, 5, 20), M.woodTop()); t.rotation.x = Math.PI / 2; t.position.y = y; g.add(t); }
  for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.011, 5, 10, Math.PI), M.woodTop()); h.position.set(s * 0.275, 0.335, 0); h.rotation.y = Math.PI / 2; g.add(h); } return g;
}
/** A towel on a peg: folded over it, hanging. */
export function makeTowel() { const g = new THREE.Group(); g.name = 'towel'; g.add(box(0.3, 0.52, 0.035, M.linen(), { tile: 0.5, pos: [0, -0.26, 0.03] }), box(0.29, 0.34, 0.03, M.linen(), { tile: 0.5, pos: [0.005, -0.17, 0.055] }), box(0.05, 0.05, 0.1, M.drift(), { pos: [0, 0.01, 0.02] })); return g; }

/**
 * Lottie's bath room, behind the pub (src/areas/pub.js builds it inside, src/models/pub.js out): x from and to, z from the back wall of the pub and out, in the pub's own space, metres; high: its
 * walls at the back; door: the middle of the way in, in the pub's back wall, and how wide and high; window: along its back wall.
 */
export const BATH = { x: [3.1, 6.0], z: [-5, -8.0], high: 2.35, rise: 0.55, door: [5.36, 0.86, 2.02], window: 4.5, tub: [4.12, -7.3], stove: [3.95, -5.62], pipe: [3.95, -5.44] };
/** The lean-to, from outside: boards, a shingled slope, one small window and the stove's pipe. Added to the pub's own group. */
export function bathOutside({ add, B, siding, sage, sageDark, roofMat, drift, shingledSlab }) {
  const [x0, x1] = BATH.x, [zb, z1] = BATH.z, w = x1 - x0, d = zb - z1, cx = (x0 + x1) / 2, cz = (zb + z1) / 2, h = BATH.high, r = BATH.rise, T = { tile: 2.4, tileU: 5.2 };
  add(B(w, h, 0.12, siding, { ...T, pos: [cx, h / 2, z1 + 0.06] })); for (const s of [-1, 1]) { const x = s < 0 ? x0 + 0.06 : x1 - 0.06; add(B(0.12, h, d - 0.12, siding, { ...T, pos: [x, h / 2, cz + 0.06] }));
    const tri = new THREE.BufferGeometry(), X = s < 0 ? x0 : x1, P = s < 0 ? [X, h, zb, X, h + r, zb, X, h, z1] : [X, h, zb, X, h, z1, X, h + r, zb], U = s < 0 ? [0, h / 2.4, 0, (h + r) / 2.4, d / 5.2, h / 2.4] : [0, h / 2.4, d / 5.2, h / 2.4, 0, (h + r) / 2.4]; tri.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); tri.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); tri.computeVertexNormals(); add(new THREE.Mesh(tri, siding)); }
  const a = Math.atan2(r, d), len = (d + 0.3) / Math.cos(a), slab = shingledSlab(w + 0.4, 0.1, len, roofMat, drift, { pos: [cx, h + r / 2 + 0.06 - 0.15 * Math.tan(a), cz - 0.15], slope: -a, seed: 9 }); add(slab);
  for (const x of [x0, x1]) add(B(0.14, h, 0.14, sage, { pos: [x, h / 2, z1] })); add(B(w + 0.3, 0.12, 0.08, sage, { pos: [cx, h + 0.0, z1 - 0.04] }));
  add(B(0.72, 0.56, 0.07, sage, { pos: [BATH.window, 1.72, z1 - 0.02] })); const p = panel(0.56, 0.4, M.window4(), 0.04); p.position.set(BATH.window, 1.72, z1 - 0.045); p.rotation.y = Math.PI; add(p); add(B(0.84, 0.05, 0.13, sageDark, { pos: [BATH.window, 1.42, z1 - 0.05] }));
  const [px, pz] = BATH.pipe, top = h + r + 0.95, pipe = cyl(0.07, 0.07, top - 1.6, M.rust(), 10); pipe.position.set(px, (top + 1.6) / 2, pz); add(pipe); const cap = cyl(0.03, 0.12, 0.09, M.rust(), 10); cap.position.set(px, top + 0.06, pz); add(cap);
  return [[w, h + r * 0.5, d, cx, (h + r * 0.5) / 2, cz]];
}

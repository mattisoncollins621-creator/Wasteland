// What the guns fire, lying about and in your fingers (phase 4, build C, D-142), after Matt's picture of it (art/items/items-3-ammunition.jpg; the sizes are
// the Art tab's): the red box of .38 rounds, shotgun shells tied in a bundle, rifle rounds in a strip of canvas, the Company's tin, flares and spears. Made
// in code, each kind in one piece on one material; the tin's brass disc has the Company's mark on it, so that nobody takes it for a Betty.
import * as THREE from 'three';
import MADE from '../data/guns.json';
import { gunPaint } from '../gun.js';

let mat = null; const paint = () => (mat ??= Object.assign(new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x3c3830, shininess: 34 }), { name: 'ammo' }));
const C = { shell: 0xcf9f3a, base: 0xa8823f, brass: 0xb8944a, copper: 0xae6c3c, canvas: 0xc4b797, red: 0xa9483f, worn: 0xb9a48c, cream: 0xd8cbb0, green: 0x4a6b54, band: 0xd6c79f, steel: 0x8b8d92, tip: 0xc08a42, orange: 0xcb5f38, wax: 0xe2d6ba, iron: 0x74777c, cord: 0x5a4334, fold: 0xb98a2f, lead: 0x6a675f };
const add = (L, g, hex) => { g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const c = new THREE.Color(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.computeVertexNormals(); L.push(g); return L; };
const joined = (L) => { const n = L.reduce((t, g) => t + g.attributes.position.count, 0), o = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color']) { const a = new Float32Array(n * 3); let i = 0; for (const g of L) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; } o.setAttribute(k, new THREE.BufferAttribute(a, 3)); } return o; };
/** A round thing along -z, its back at 0: [metres along, radius] all the way up it. */
const turned = (pts, N = 9) => new THREE.LatheGeometry(pts.map(([z, r]) => new THREE.Vector2(r, z)), N).rotateX(-Math.PI / 2);
/** One of each: along -z, the end that goes in first ahead, its back at the origin. long: metres. */
const ONE = {
  rounds: { long: 0.034, make: (L) => { add(L, turned([[0, 0], [0, 0.0056], [0.002, 0.0056], [0.002, 0.005], [0.022, 0.005], [0.022, 0]], 8), C.brass); add(L, turned([[0.0218, 0.0046], [0.028, 0.0042], [0.0335, 0.0018], [0.034, 0]], 8), C.lead); } },
  shells: { long: 0.07, make: (L) => { add(L, turned([[0, 0], [0, 0.0108], [0.003, 0.0108], [0.003, 0.01], [0.017, 0.01], [0.017, 0.009]]), C.base); add(L, turned([[0.0165, 0.0097], [0.066, 0.0097], [0.07, 0.0085]]), C.shell); add(L, turned([[0.07, 0.0085], [0.0675, 0.0045], [0.0675, 0]]), C.fold); } },
  rifle_rounds: { long: 0.08, make: (L) => { add(L, turned([[0, 0], [0, 0.0062], [0.0028, 0.0062], [0.0028, 0.0054], [0.0044, 0.0054], [0.005, 0.0062], [0.044, 0.0058], [0.05, 0.0043], [0.059, 0.0042], [0.059, 0]]), C.brass); add(L, turned([[0.0588, 0.004], [0.066, 0.0037], [0.074, 0.0022], [0.08, 0]]), C.copper); } },
  company_rounds: { long: 0.03, make: (L) => { add(L, turned([[0, 0], [0, 0.0058], [0.0018, 0.0058], [0.0018, 0.005], [0.0032, 0.005], [0.0036, 0.0056], [0.02, 0.0056], [0.02, 0]], 8), C.steel); add(L, turned([[0.0198, 0.005], [0.026, 0.0043], [0.0295, 0.0018], [0.03, 0]], 8), C.tip); } },
  flares: { long: 0.09, make: (L) => { add(L, turned([[0, 0], [0, 0.0158], [0.004, 0.0158], [0.004, 0.0148], [0.024, 0.0148], [0.024, 0.014]], 11), C.base); add(L, turned([[0.0235, 0.0146], [0.088, 0.0146], [0.09, 0.0138], [0.09, 0.0116], [0.086, 0.0112]], 11), C.orange); add(L, turned([[0.0862, 0.0114], [0.0872, 0.006], [0.0866, 0]], 11), C.wax); } },
  spears: { long: 0.8, make: (L) => { add(L, turned([[0, 0], [0, 0.0044], [0.7, 0.0044], [0.7, 0.0062], [0.72, 0.0064], [0.72, 0.0085], [0.752, 0.0092], [0.8, 0]], 6), C.iron); for (const s of [1, -1]) { const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute([[0, 0.004, -0.75], [0, 0.02, -0.722], [0, 0.004, -0.733]].flatMap(([x, y, z]) => [x, y * s, z]), 3)); const two = b.clone(); two.setAttribute('position', new THREE.Float32BufferAttribute([[0, 0.004, -0.733], [0, 0.02, -0.722], [0, 0.004, -0.75]].flatMap(([x, y, z]) => [x, y * s, z]), 3)); add(L, b, C.steel); add(L, two, C.steel); } } },
};
export const ROUNDS = Object.keys(ONE);
const geo = {}, oneGeo = (kind) => (geo[kind] ??= (() => { const L = []; ONE[kind].make(L); return joined(L); })());
export const roundLong = (kind) => ONE[kind]?.long || 0.03;
/** One round of `kind` (src/items.js), for a hand to carry to a gun, or its empty case (`spent`: without what flew out of it). */
export function makeRound(kind, spent = false) {
  const g = spent ? (geo[`${kind}-`] ??= (() => { const L = []; ONE[kind].make(L); return joined(kind === 'shells' || kind === 'flares' ? L : L.slice(0, 1)); })()) : oneGeo(kind), m = new THREE.Mesh(g, paint()); m.name = kind; return m;
}
/** How each is found, its middle at the origin: { mesh, half } as src/area.js wants a loose thing. */
const cord = (r, tube, at) => new THREE.TorusGeometry(r, tube, 5, 14).rotateX(Math.PI / 2).translate(...at);
const FOUND = {
  ammo_box: { half: [0.065, 0.035, 0.045], make: (L) => {
    add(L, new THREE.BoxGeometry(0.13, 0.066, 0.09).translate(0, -0.002, 0), C.red); add(L, new THREE.BoxGeometry(0.126, 0.004, 0.086).translate(0, 0.032, 0), C.worn); add(L, new THREE.BoxGeometry(0.046, 0.0705, 0.0925).translate(0.004, -0.001, 0), C.cream);
    for (const [x, z, r] of [[-0.012, 0.006, 0.35], [0.014, -0.004, 0.22]]) add(L, oneGeo('rounds').clone().translate(0, 0, 0.017).rotateY(r).translate(x, 0.0395, z), C.brass);
  } },
  shell_bundle: { half: [0.022, 0.0355, 0.022], make: (L) => { for (const [x, z] of [[0.0104, 0.0104], [-0.0104, 0.0104], [0.0104, -0.0104], [-0.0104, -0.0104]]) for (const p of parts('shells')) L.push(p.clone().rotateX(Math.PI / 2).translate(x, -0.035, z)); add(L, cord(0.0215, 0.0016, [0, 0.004, 0]), C.cord); add(L, cord(0.0215, 0.0016, [0, 0.0075, 0]), C.cord); } },
  rifle_strip: { half: [0.044, 0.008, 0.041], make: (L) => { for (let i = 0; i < 5; i++) for (const p of parts('rifle_rounds')) L.push(p.clone().translate((i - 2) * 0.0165, 0, 0.04)); add(L, new THREE.BoxGeometry(0.088, 0.0022, 0.024).translate(0, -0.0068, 0.012), C.canvas); for (let i = 0; i < 5; i++) add(L, new THREE.CylinderGeometry(0.0073, 0.0073, 0.0235, 8, 1, true).rotateX(Math.PI / 2).translate((i - 2) * 0.0165, 0, 0.012), C.canvas); } },
  company_tin: { half: [0.05, 0.0145, 0.035], make: (L) => {
    const lid = new THREE.Shape(), w = 0.05, d = 0.035, r = 0.011; lid.moveTo(-w + r, -d); lid.lineTo(w - r, -d); lid.quadraticCurveTo(w, -d, w, -d + r); lid.lineTo(w, d - r); lid.quadraticCurveTo(w, d, w - r, d); lid.lineTo(-w + r, d); lid.quadraticCurveTo(-w, d, -w, d - r); lid.lineTo(-w, -d + r); lid.quadraticCurveTo(-w, -d, -w + r, -d);
    const slab = (h, y, k = 1) => new THREE.ExtrudeGeometry(lid, { depth: h, bevelEnabled: false, curveSegments: 3 }).rotateX(-Math.PI / 2).scale(k, 1, k).translate(0, y, 0);
    add(L, slab(0.0165, -0.0145, 0.98), C.green); add(L, slab(0.0022, 0.0015, 1.012), C.steel); add(L, slab(0.0105, 0.0034, 0.985), C.green); add(L, new THREE.BoxGeometry(0.02, 0.0004, 0.069).translate(0.018, 0.0141, 0), C.band); for (const z of [1, -1]) add(L, new THREE.BoxGeometry(0.02, 0.0265, 0.0004).translate(0.018, -0.0005, z * 0.0347), C.band);
    for (const [x, z, a] of [[-0.03, 0.004, 0.5], [-0.012, -0.012, 0.75]]) for (const p of parts('company_rounds')) L.push(p.clone().translate(0, 0, 0.015).rotateY(a).translate(x, 0.0198, z));
  } },
  flare_pair: { half: [0.036, 0.0155, 0.047], make: (L) => { for (const p of parts('flares')) { L.push(p.clone().translate(-0.0175, 0, 0.045)); L.push(p.clone().rotateY(0.12).translate(0.0195, 0, 0.043)); } } },
  spear_bundle: { half: [0.02, 0.0125, 0.4], make: (L) => { for (const x of [-0.0085, 0, 0.0085]) for (const p of parts('spears')) L.push(p.clone().rotateZ(Math.PI / 2 - x * 40).translate(x, x ? -0.002 : 0.004, 0.4)); for (const z of [0.26, 0.254, 0.248, -0.22, -0.226, -0.232]) add(L, new THREE.TorusGeometry(0.0125, 0.0017, 5, 12).scale(1, 0.62, 1).translate(0, 0, z), C.cord); } },
};
function parts(kind) { const L = []; ONE[kind].make(L); return L; }
export const FOUND_KINDS = Object.keys(FOUND);
export function makeAmmo(kind = 'ammo_box') {
  const F = FOUND[kind], g = new THREE.Group(), m = new THREE.Mesh((geo[`=${kind}`] ??= (() => { const L = []; F.make(L); return joined(L); })()), paint()); g.name = kind; m.castShadow = true; g.add(m);
  if (kind === 'company_tin') { const [u, v, du, dv] = MADE.disc, d = new THREE.CircleGeometry(0.0105, 14), t = d.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, u + (t.getX(i) - 0.5) * 2 * du, v + (t.getY(i) - 0.5) * 2 * dv); d.rotateX(-Math.PI / 2).translate(0.018, 0.0146, 0); g.add(new THREE.Mesh(d, gunPaint('short'))); }
  return { mesh: g, half: F.half };
}
/** One round lying by itself. */
export function looseRound(kind) { const g = new THREE.Group(), m = makeRound(kind), l = roundLong(kind), r = kind === 'spears' ? 0.012 : kind === 'flares' ? 0.016 : kind === 'shells' ? 0.011 : 0.0075; m.position.z = l / 2; m.castShadow = true; g.name = kind; g.add(m); return { mesh: g, half: [r, r, l / 2] }; }

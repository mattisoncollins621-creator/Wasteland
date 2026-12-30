// Food and drink (phase 4, build 6, D-155), from Matt's picture (art/items/items-2-food-and-drink.jpg) at the sizes the Art tab gives: a loaf 22 cm across, wrapped in
// a cloth with its top showing, a fresh fish 35 cm long, a salted one 30, a pair of smoked ones 20, a pie 16 across in its tin, and a bottle of beer. The paint is the
// picture's own (tools/make_food.py), so the crust, the scales and the salt are as he had them drawn. The beer is the town's green bottle, with a cork and an ear of wheat
// (the picture has it brown: the Story chat's words say green, and it is the bottle the molotov is made of).
//
// `foodShape(kind, eaten)`: eaten is how many bites are out of it, 0 to 3. A bite is really gone: what is inside shows where it was.
import * as THREE from 'three';
import { M } from './materials.js';
import NET from '../data/food.json';

let paintMat = null; const flats = {};
const paint = () => { if (paintMat) return paintMat; const t = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'assets/props/food.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; paintMat = new THREE.MeshLambertMaterial({ map: t }); paintMat.name = 'food'; return paintMat; };
const flat = (hex) => (flats[hex] ??= Object.assign(new THREE.MeshLambertMaterial({ color: hex, side: THREE.DoubleSide }), { name: 'food_flat' }));
const INSIDE = { loaf: 0xe6cf9c, eel_pie: 0x8c7145, fresh_fish: 0xe2b9a6, salted_fish: 0xe9dcc2, smoked_fish: 0xc98a4a, stew: 0x7a5230 };
/** The loaf's cloth: the town's own woven cloth, both sides of it. */
let clothMat = null; const cloth = () => (clothMat ??= Object.assign(M.linen().clone(), { side: THREE.DoubleSide, name: 'food_cloth' }));
const lathe = (pts, mat, seg = 12) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
const uvOf = ([x, y, w, h], u, v) => [x + w * u, 1 - (y + h * v)];
const made = (pos, uv, mat) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = true; return m; };
/** The same small unevenness every time, for the point (a, b). */
const rough = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s) - 0.5; };

/** A round top (a loaf's, a pie's): `up(r, a)` its height there, `look(x, y, z)` where that is on the sheet; bites are out of the side toward -z (whoever holds it to their mouth). */
function crust(R, up, look, inside, eaten, { rings = 7, seg = 16, floor = 0, bite = 0.4 } = {}) {
  const V = [], at = (i, j) => V[i * (seg + 1) + j];
  const holes = [[0, -1.0], [-0.42, -0.72], [0.45, -0.6]].slice(0, eaten).map(([x, z]) => [x * R, z * R, R * bite * 1.45]);
  for (let i = 0; i <= rings; i++) for (let j = 0; j <= seg; j++) {
    const r = R * (i / rings), a = (j % seg) / seg * Math.PI * 2, x = Math.sin(a) * r, z = Math.cos(a) * r; let y = up(r, a), out = false;
    for (const [hx, hz, hr] of holes) { const d = Math.hypot(x - hx, z - hz); if (d < hr) { out = true; y = Math.min(y, floor + 0.004 + 0.007 * (rough(i, j) + 0.5)); } }
    V.push({ x, y, z, out, uv: look(x, out ? up(r, a) : y, z) });
  }
  const P = [], U = [], I = [];
  for (let i = 0; i < rings; i++) for (let j = 0; j < seg; j++) for (const t of i ? [[at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]] : [[at(0, j), at(1, j), at(1, j + 1)]]) {
    if (t.some((v) => v.out)) for (const v of t) I.push(v.x, v.y, v.z); else for (const v of t) { P.push(v.x, v.y, v.z); U.push(...v.uv); }
  }
  const g = new THREE.Group(); g.add(made(P, U, paint())); if (I.length) g.add(made(I, null, flat(inside))); return g;
}

/** A fish: its two sides from the flat net, bulging apart; and where a bite is out of it, a wall of what is inside. Lying on its side, its length along x and its head at -x. */
function fish(kind, eaten) {
  const N = NET[kind], p = N.p, n = p.length, top = Math.max(...p.map((q) => q[1])), g = new THREE.Group(), P = [], U = [], I = [], k = N.long / 0.35;
  // (The bites are out of the edge of its back, the thick part, one beside the other.)
  const ridge = (x) => { let y = 0; for (const q of p) if (Math.abs(q[0] - x) < N.long * 0.06 && q[2] > 0.004) y = Math.max(y, q[1]); return y; };
  const holes = [[-0.045, 0.036], [0.01, 0.034], [-0.09, 0.034]].slice(0, eaten).map(([x, r]) => [x * k, ridge(x * k) - 0.006, r * k + 0.006]), gone = (a, b, c) => { const x = (p[a][0] + p[b][0] + p[c][0]) / 3, y = (p[a][1] + p[b][1] + p[c][1]) / 3; return holes.some(([hx, hy, hr]) => Math.hypot(x - hx, y - hy) < hr); };
  const v = (i, s) => [p[i][0], s * p[i][2], -p[i][1]], put = (i, s) => { P.push(...v(i, s)); U.push(...uvOf(N.at, p[i][3], p[i][4])); }, edge = new Map();
  for (let t = 0; t < N.t.length; t += 3) { const [a, b, c] = N.t.slice(t, t + 3); if (gone(a, b, c)) continue; for (const i of [a, b, c]) put(i, 1); for (const i of [a, c, b]) put(i, -1); for (const [i, j] of [[a, b], [b, c], [c, a]]) { const key = Math.min(i, j) * 1000 + Math.max(i, j); edge.has(key) ? edge.delete(key) : edge.set(key, [i, j]); } }
  g.add(made(P, U, paint()));
  for (const [i, j] of edge.values()) { if (i < N.edge && j < N.edge && p[i][2] < 0.002 && p[j][2] < 0.002) continue; const [a, b, c, d] = [v(i, 1), v(j, 1), v(j, -1), v(i, -1)]; I.push(...a, ...c, ...b, ...a, ...d, ...c); }
  if (I.length) g.add(made(I, null, flat(INSIDE[kind]))); const low = Math.max(...p.map((q) => q[2])); for (const m of g.children) m.position.y = low; g.userData.top = top; return g;
}

const S37 = 0.6, C37 = 0.8;      // (the loaf is drawn from 37 degrees above it)
function loafLook(R, H) {
  return (x, y, z) => { const n = x / (R * R) * 0 + (y - H / 2) / (H * H / 4) * S37 + z / (R * R) * C37, zz = n < 0 ? -z : z, up = (y - H / 2) * C37 - zz * S37, most = Math.hypot(H / 2 * C37, R * S37); return uvOf(NET.loaf.at, 0.5 + x / R * 0.485, 0.5 - up / most * 0.485); };
}
export const FOOD = {
  loaf: (eaten = 0) => {
    const g = new THREE.Group(), R = 0.108, H = 0.112, dome = crust(R, (r) => H / 2 + H / 2 * Math.sqrt(Math.max(0, 1 - (r / R) ** 2)), loafLook(R, H), INSIDE.loaf, eaten, { floor: 0.048 }); g.add(dome);
    // (The cloth: up round the lower half of it, its edge turned out in folds.)
    const cup = lathe([[0, 0], [0.075, 0.001], [0.103, 0.02], [0.113, 0.046], [0.1125, 0.06], [0.118, 0.07], [0.128, 0.068], [0.139, 0.055], [0.136, 0.052], [0.124, 0.062], [0.115, 0.06]], cloth(), 24), A = cup.geometry.attributes.position;
    // (A square of cloth: its four corners hang out further than its sides, and it is never quite even.)
    for (let i = 0; i < A.count; i++) { const x = A.getX(i), y = A.getY(i), z = A.getZ(i), r = Math.hypot(x, z); if (r < 0.09) continue; const a = Math.atan2(x, z), lip = Math.max(0, (r - 0.116) / 0.023), corner = Math.max(0, Math.cos(a * 4 + 0.5)) ** 1.6, w = 1 + 0.018 * Math.sin(a * 5 + 0.7) + 0.014 * Math.sin(a * 11 + 2) + lip * (0.13 * corner + 0.05 * Math.sin(a * 7)); A.setXYZ(i, x * w, Math.max(0.002, y + (y > 0.04 ? 0.006 * Math.sin(a * 6 + 1.2) : 0) - lip * corner * 0.034), z * w); }
    cup.geometry.computeVertexNormals(); cup.castShadow = true; g.add(cup); return g;
  },
  fresh_fish: (eaten = 0) => fish('fresh_fish', eaten), salted_fish: (eaten = 0) => fish('salted_fish', eaten), smoked_fish: (eaten = 0) => fish('smoked_fish', eaten),
  eel_pie: (eaten = 0) => {
    const g = new THREE.Group(), R = 0.077; g.add(lathe([[0, 0], [0.062, 0], [0.066, 0.004], [0.077, 0.04], [0.074, 0.04], [0.062, 0.006], [0, 0.006]], M.enamel(), 16)); const rim = new THREE.Mesh(new THREE.TorusGeometry(0.0785, 0.0022, 5, 20), M.greenPaint()); rim.rotation.x = Math.PI / 2; rim.position.y = 0.0405; g.add(rim);
    g.add(crust(R, (r, a) => { const e = r / R; return e > 0.99 ? 0.037 : e > 0.8 ? 0.052 + 0.0025 * Math.sin(a * 16) : 0.046 + 0.006 * Math.sqrt(1 - (e / 0.86) ** 2 * 0.9); }, (x, y, z) => uvOf(NET.pie.at, 0.5 + x / R * 0.475, 0.5 + z / R * 0.475), INSIDE.eel_pie, eaten, { floor: 0.024, seg: 32, bite: 0.42 })); return g;
  },
  beer: (eaten = 0) => {
    const g = new THREE.Group(); g.add(lathe([[0, 0], [0.035, 0], [0.037, 0.17], [0.014, 0.22], [0.013, 0.28], [0, 0.28]], M.glassGreen(), 8)); if (!eaten) { const cork = lathe([[0, 0.272], [0.0095, 0.272], [0.0125, 0.302], [0, 0.302]], flat(0xc39a62), 8); g.add(cork); }
    const twine = flat(0x8d7350), T = new THREE.Mesh(new THREE.TorusGeometry(0.0155, 0.0021, 5, 10), twine); T.rotation.x = Math.PI / 2; T.position.y = 0.221; g.add(T); const T2 = T.clone(); T2.position.y = 0.2255; T2.rotation.y = 0.12; g.add(T2);
    // (The ear of wheat, hanging from the knot: two rows of grains up a stalk, and the beards.)
    const W = new THREE.Group(), gold = flat(0xd3ab57), pale = flat(0xe3c47c), stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.0012, 0.0012, 0.03, 4), twine); stalk.position.y = -0.012; W.add(stalk);
    for (let i = 0; i < 6; i++) for (const s of [-1, 1]) { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.0052), i % 2 ? gold : pale); m.scale.set(0.72, 1.5, 0.72); m.position.set(s * 0.0042, -0.03 - i * 0.0085, 0); m.rotation.z = s * -0.42; W.add(m); }
    for (const a of [-0.3, 0, 0.32]) { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.0004, 0.0009, 0.032, 3), pale); b.position.set(Math.sin(a) * 0.012, -0.092, 0); b.rotation.z = a; W.add(b); }
    W.position.set(0.0175, 0.221, 0.004); W.rotation.z = 0.2; g.add(W); return g;
  },
  /** Not a thing you can carry: it is eaten where it is set down. */
  stew: (eaten = 0) => {
    const g = new THREE.Group(); g.add(lathe([[0, 0], [0.045, 0], [0.075, 0.055], [0.069, 0.06], [0.042, 0.012], [0, 0.012]], M.bowlWood())); const y = 0.047 - eaten * 0.0095, r = 0.0615 - eaten * 0.0055;
    const soup = lathe([[r, y], [0, y + 0.0004]], flat(INSIDE.stew), 12); g.add(soup); if (eaten < 3) for (const [x, z, s, c] of [[0.02, 0.012, 0.011, 0xd8cbb0], [-0.026, 0.006, 0.0095, 0xb06a34], [0.004, -0.03, 0.01, 0xd8cbb0], [-0.012, 0.034, 0.008, 0x6f7a3c], [0.036, -0.014, 0.0085, 0xb06a34], [-0.036, -0.02, 0.008, 0xcdbb94]].slice(0, 6 - eaten)) { const m = new THREE.Mesh(new THREE.DodecahedronGeometry(s), flat(c)); m.position.set(x * (1 - eaten * 0.12), y + 0.001, z * (1 - eaten * 0.12)); m.scale.y = 0.6; m.rotation.set(x * 40, z * 50, 0); g.add(m); }
    return g;
  },
};
/** A wooden spoon: its bowl at the origin, its handle up along +y. */
export function spoon() {
  const g = new THREE.Group(), w = M.bowlWood(), bowl = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 5), w); bowl.scale.set(0.85, 1.2, 0.42); g.add(bowl); const h = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0055, 0.15, 6), w); h.position.y = 0.092; g.add(h);
  // (What is in it on the way up: `load`, of either kind.)
  for (const k of ['eel_pie', 'stew']) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.015, 7, 5), flat(INSIDE[k])); m.name = `load_${k}`; m.scale.set(0.82, 1.15, 0.5); m.position.z = 0.0055; m.visible = false; g.add(m); }
  return g;
}
/** All of its paint, for the graphics card once at the start (src/ready.js). */
export const foodPaint = () => [paint(), cloth(), ...Object.values(INSIDE).map(flat), ...[0xc39a62, 0x8d7350, 0xd3ab57, 0xe3c47c, 0xd8cbb0, 0xb06a34, 0x6f7a3c, 0xcdbb94].map(flat)];
export const FOOD_KINDS = ['loaf', 'fresh_fish', 'salted_fish', 'smoked_fish', 'eel_pie', 'beer'];

// A trader's camp (phase 4, build 6, D-155), out of what somebody on the road would have: a fire in a ring of stones, a plank on two crates with a blanket over it for what
// he has to sell, a box to sit on, a sheet of canvas on two poles and a bedroll under it. And two things for Lottie's bar: the pot her stew is in, and the board it is
// written on. The words on the board are the trading page's own (src/data/trade.json), and its prices are src/trade.js's, so the two never disagree.
import * as THREE from 'three';
import { box, painted } from './kit.js';
import { M } from './materials.js';
import { makeFire } from './furniture.js';

const add = (g, m) => (g.add(m), m), lathe = (pts, mat, seg = 14) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);
const both = (key, m) => (both[key] ??= Object.assign(m().clone(), { side: THREE.DoubleSide, name: key }));

/** The ring of stones, the ash and the logs. The flames move, so they are apart: makeCampFlames(). */
export function makeCampfire() {
  const g = new THREE.Group(); g.name = 'campfire';
  const ash = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.46, 0.05, 12), M.soot())); ash.position.y = 0.025;
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + (i % 3) * 0.06, s = 0.1 + 0.025 * ((i * 7) % 4) / 3, m = add(g, new THREE.Mesh(new THREE.DodecahedronGeometry(s), M.rock())); m.position.set(Math.sin(a) * 0.47, s * 0.55, Math.cos(a) * 0.47); m.scale.set(1.15, 0.8, 0.95); m.rotation.set(i, i * 1.7, i * 0.6); }
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4, l = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.52, 7), M.bark())); l.position.set(Math.sin(a) * 0.17, 0.15, Math.cos(a) * 0.17); l.rotation.set(0.95 * Math.cos(a), 0, -0.95 * Math.sin(a)); }
  return g;
}
/** The flames and the coals of it, without a light of their own (the town's few real lights are shared out: src/lamps.js). { object, tick(t) } */
export function makeCampFlames() { const f = makeFire(); f.light.removeFromParent(); f.light.dispose?.(); f.object.name = 'campflames'; f.object.position.y = -0.03; return f; }

/** A plank on two crates, a blanket over the middle of it. Its long side is along x, `wide` metres; the top is `CAMP_TABLE.top` up. He stands behind it, at -z. */
export const CAMP_TABLE = { wide: 1.7, deep: 0.62, top: 0.8 };
export function makeCampTable() {
  const g = new THREE.Group(), { wide, deep, top } = CAMP_TABLE; g.name = 'camp_table';
  for (const s of [-1, 1]) { const x = s * (wide / 2 - 0.3); for (const [h, y, w, r] of [[0.42, 0.21, 0.5, 0.04 * s], [0.34, 0.59, 0.46, -0.05 * s]]) { const c = add(g, new THREE.Group()); c.position.set(x, y, 0); c.rotation.y = r; add(c, box(w, h, w, M.barrelWood(), { tile: 1.2 })); for (const e of [-1, 1]) for (const f of [-1, 1]) add(c, box(0.045, h + 0.004, 0.045, M.driftDark(), { pos: [e * (w / 2 - 0.018), 0, f * (w / 2 - 0.018)] })); } }
  for (const z of [-0.155, 0.155]) add(g, box(wide, 0.035, 0.3, M.drift(), { tile: 1.2, pos: [0, top - 0.024, z] }));
  // The blanket: over the top, and hanging down in front in folds.
  const w = 1.12, P = [], U = [], n = 14, Z = [-0.29, -0.1, 0.1, 0.3, 0.317], m = Z.length + 2, at = (i, j) => { const x = (i / n - 0.5) * w, fall = Math.max(0, j - Z.length + 1) / 3; return [x * (1 + 0.012 * Math.sin(j)), j < Z.length ? top + (j === Z.length - 1 ? -0.006 : 0.003) : top - 0.36 * fall - 0.012 * Math.sin(i * 0.9 + 1) * fall, fall ? 0.322 + 0.014 * Math.sin(i * 1.7) * fall + 0.006 * Math.sin(i * 3.1) * fall : Z[j]]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); U.push(q[k][0] * 2, q[k][2] * 2 - q[k][1] * 2); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.computeVertexNormals(); add(g, new THREE.Mesh(geo, both('camp_blanket', M.blanket)));
  return g;
}
/** A sheet of canvas from two poles down to the ground behind, 2 m wide, open at +z; a bedroll and a sack under it. */
export function makeLeanTo() {
  const g = new THREE.Group(); g.name = 'lean_to'; const H = 1.55, W = 2.0, D = 1.7;
  for (const s of [-1, 1]) { const p = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, H + 0.08, 6), M.drift())); p.position.set(s * W / 2, (H + 0.08) / 2, D / 2); p.rotation.z = -s * 0.03; const r = add(g, box(0.008, 1.25, 0.008, M.linen(), { pos: [s * (W / 2 + 0.24), H / 2, D / 2 + 0.28] })); r.rotation.set(-0.42, 0, s * 0.36); }
  const bar = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, W + 0.2, 6), M.drift())); bar.rotation.z = Math.PI / 2; bar.position.set(0, H, D / 2);
  const n = 8, m = 6, P = [], U = [], at = (i, j) => { const u = i / n, v = j / m, sag = 0.09 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI); return [(u - 0.5) * (W + 0.1), H + 0.025 - (H + 0.0) * v ** 1.12 - sag, D / 2 + 0.02 - (D + 0.05) * v - 0.02 * Math.sin(i * 2)]; };
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const q = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)]; for (const k of [0, 1, 2, 0, 2, 3]) { P.push(...q[k]); U.push(q[k][0], q[k][2]); } }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.computeVertexNormals(); add(g, new THREE.Mesh(geo, both('camp_canvas', M.linen)));
  const bed = add(g, box(1.7, 0.07, 0.62, M.blanket(), { tile: 0.8, pos: [0, 0.035, -0.05] })); bed.rotation.y = 0.03; const roll = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.5, 9), M.blanket())); roll.rotation.x = Math.PI / 2; roll.position.set(-0.72, 0.15, -0.05);
  const sack = add(g, lathe([[0, 0], [0.17, 0.02], [0.2, 0.14], [0.15, 0.3], [0.06, 0.36], [0.085, 0.42], [0, 0.4]], both('camp_canvas', M.linen), 9)); sack.position.set(0.72, 0, 0.42); sack.rotation.y = 1; return g;
}

/** Lottie's stew, in an iron pot with a ladle standing in it: 34 cm across, on three short legs. */
export function makeStewPot() {
  const g = new THREE.Group(), iron = M.stoveIron(); g.name = 'stew_pot';
  add(g, lathe([[0, 0.06], [0.1, 0.065], [0.165, 0.12], [0.175, 0.2], [0.155, 0.27], [0.168, 0.285], [0.158, 0.288], [0.146, 0.27], [0.15, 0.24]], both('stew_iron', M.stoveIron), 16));
  for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, l = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.01, 0.09, 6), iron)); l.position.set(Math.sin(a) * 0.12, 0.045, Math.cos(a) * 0.12); }
  const stew = add(g, new THREE.Mesh(new THREE.CircleGeometry(0.152, 16), new THREE.MeshLambertMaterial({ color: 0x7a5230 }))); stew.rotation.x = -Math.PI / 2; stew.position.y = 0.242;
  for (const [x, z, s, c] of [[0.05, 0.02, 0.018, 0xd8cbb0], [-0.06, 0.03, 0.016, 0xb06a34], [0.01, -0.07, 0.017, 0xd8cbb0], [-0.03, 0.09, 0.013, 0x6f7a3c], [0.09, -0.04, 0.015, 0xb06a34], [-0.09, -0.05, 0.014, 0xcdbb94]]) { const m = add(g, new THREE.Mesh(new THREE.DodecahedronGeometry(s), new THREE.MeshLambertMaterial({ color: c }))); m.position.set(x, 0.243, z); m.scale.y = 0.55; m.rotation.y = x * 60; }
  const bail = add(g, new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.005, 5, 14, Math.PI), iron)); bail.position.y = 0.275; bail.rotation.set(-1.25, 0, 0);
  const lad = add(g, box(0.02, 0.3, 0.008, M.pewter(), { pos: [0.085, 0.34, 0.02] })); lad.rotation.z = -0.42; return g;
}

/** A blackboard in a wooden frame, `wide` by `high` metres, facing +z, its middle at the origin. rows: [[what, price]], in chalk. */
export function makeChalkboard(rows, wide = 1.0, high = 0.72) {
  const g = new THREE.Group(); g.name = 'chalkboard'; const px = 640, tall = Math.round(px * high / wide);
  const map = painted(`chalkboard${rows.map((r) => r.join('')).join('')}`, px, (c, s) => {
    c.save(); c.scale(1, s / tall); let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.fillStyle = '#23292a'; c.fillRect(0, 0, px, tall);
    // (What has been wiped off it, over and over.)
    for (let i = 0; i < 26; i++) { c.globalAlpha = 0.02 + rnd() * 0.035; c.strokeStyle = '#cfd6cf'; c.lineWidth = 26 + rnd() * 60; c.beginPath(); const y = rnd() * tall; c.moveTo(-20, y); c.quadraticCurveTo(px / 2, y + (rnd() - 0.5) * 120, px + 20, y + (rnd() - 0.5) * 90); c.stroke(); }
    const step = (tall - 70) / rows.length; c.textBaseline = 'middle';
    const chalk = (text, x, y, size, right) => { c.font = `italic 700 ${size}px "Segoe Print", "Bradley Hand", "Comic Sans MS", "Trebuchet MS", Georgia, serif`; const w = c.measureText(text).width; let at = right ? x - w : x; for (const ch of text) { const cw = c.measureText(ch).width; c.save(); c.translate(at + cw / 2, y + (rnd() - 0.5) * 4); c.rotate((rnd() - 0.5) * 0.07); c.fillStyle = '#e9e6d6'; for (let k = 0; k < 3; k++) { c.globalAlpha = 0.34; c.fillText(ch, -cw / 2 + (rnd() - 0.5) * 1.6, (rnd() - 0.5) * 1.6); } c.restore(); at += cw; } return w; };
    rows.forEach(([what, price], i) => { const y = 35 + step * (i + 0.5), w = chalk(what, 40, y, 54, false); chalk(String(price), px - 44, y, 62, true); c.fillStyle = '#e9e6d6'; for (let x = 40 + w + 22; x < px - 105; x += 19) { c.globalAlpha = 0.45 + rnd() * 0.25; c.beginPath(); c.arc(x, y + 15 + (rnd() - 0.5) * 2, 2.3, 0, 7); c.fill(); } });
    // (And rubbed off in specks, as chalk is.)
    c.globalAlpha = 0.5; c.fillStyle = '#23292a'; for (let i = 0; i < 2600; i++) c.fillRect(rnd() * px, rnd() * tall, 1 + rnd() * 1.6, 1 + rnd() * 1.6); c.restore();
  });
  add(g, new THREE.Mesh(new THREE.PlaneGeometry(wide, high), Object.assign(new THREE.MeshLambertMaterial({ map }), { name: 'chalkboard' }))).position.z = 0.012;
  for (const s of [-1, 1]) { add(g, box(0.05, high + 0.1, 0.035, M.drift(), { tile: 1.2, swap: true, pos: [s * (wide / 2 + 0.02), 0, 0.006] })); add(g, box(wide + 0.09, 0.05, 0.035, M.drift(), { tile: 1.2, pos: [0, s * (high / 2 + 0.02), 0.006] })); }
  add(g, box(wide * 0.6, 0.014, 0.05, M.drift(), { pos: [0, -high / 2 - 0.045, 0.04] })); const stub = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.05, 6), M.linen())); stub.rotation.z = Math.PI / 2; stub.position.set(0.12, -high / 2 - 0.033, 0.045); return g;
}

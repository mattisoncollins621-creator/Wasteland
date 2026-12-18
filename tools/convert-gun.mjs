// Converts the revolver (Quaternius gun pack, CC0, art/weapons/Revolver_1.obj) into the small file the game loads:
// public/assets/props/revolver.json. Flat triangles with a colour each, in metres, the barrel along -z (the way
// you look), the middle of the wooden grip at the origin, so a hand holds it there. `muzzle` is where shots leave.
// The cylinder is written apart from the rest (`cyl`), measured from its own axis, so that the game can turn it
// as you fire and swing it out as you load (D-090; Matt, Dec 18: "Can we make it so the cylinder rolls as you fire").
// It is found by shape: the gun's pieces are told apart by which triangles touch, and the cylinder is the widest.
// Usage: node tools/convert-gun.mjs
import fs from 'fs';
const LENGTH = 0.25;                                   // metres from the back of the frame to the muzzle
const obj = fs.readFileSync('art/weapons/Revolver_1.obj', 'utf8').split('\n');
const mtl = fs.readFileSync('art/weapons/Revolver_1.mtl', 'utf8').split('\n');
const colors = {}; let cur = null;
for (const l of mtl) { const a = l.trim().split(/\s+/); if (a[0] === 'newmtl') cur = a[1]; else if (a[0] === 'Kd') colors[cur] = a.slice(1, 4).map(Number); }
// (The pack's metals are almost black; lifted a little so the gun's shape reads in the hand and at night.)
const tint = { Metal: [0.16, 0.165, 0.17], LightMetal: [0.3, 0.31, 0.33], Wood: [0.3, 0.19, 0.13] };
const v = [], tris = []; let mat = null;
for (const l of obj) {
  const a = l.trim().split(/\s+/);
  if (a[0] === 'v') v.push(a.slice(1, 4).map(Number));
  else if (a[0] === 'usemtl') mat = a[1];
  else if (a[0] === 'f') { const idx = a.slice(1).map((s) => parseInt(s) - 1); for (let i = 1; i + 1 < idx.length; i++) tris.push([idx[0], idx[i], idx[i + 1], mat]); }
}
const xs = v.map((p) => p[0]), scale = LENGTH / (Math.max(...xs) - Math.min(...xs));
const wood = new Set(); for (const t of tris) if (t[3] === 'Wood') for (let i = 0; i < 3; i++) wood.add(t[i]);
const g = [0, 1, 2].map((k) => [...wood].reduce((s, i) => s + v[i][k], 0) / wood.size);
// the pack's x (barrel) becomes -z, its z (thickness) becomes x
const P = (p) => [(p[2] - g[2]) * scale, (p[1] - g[1]) * scale, -(p[0] - g[0]) * scale];
// The gun's separate pieces: triangles that share a corner (corners at one place count as one) are one piece.
const key = new Map(), par = v.map((_, i) => i), find = (x) => { while (par[x] !== x) { par[x] = par[par[x]]; x = par[x]; } return x; };
v.forEach((p, i) => { const k = p.map((n) => n.toFixed(4)).join(','); if (key.has(k)) par[find(i)] = find(key.get(k)); else key.set(k, i); });
for (const t of tris) { par[find(t[1])] = find(t[0]); par[find(t[2])] = find(t[0]); }
const pieces = new Map(); for (const t of tris) { const r = find(t[0]); if (!pieces.has(r)) pieces.set(r, []); pieces.get(r).push(t); }
const span = (ts, k) => { const xs = ts.flatMap((t) => [t[0], t[1], t[2]].map((i) => v[i][k])); return [Math.min(...xs), Math.max(...xs)]; };
// (the cylinder: the piece that is widest across the gun)
const cylTris = [...pieces.values()].sort((a, b) => (span(b, 2)[1] - span(b, 2)[0]) - (span(a, 2)[1] - span(a, 2)[0]))[0], isCyl = new Set(cylTris);
const cx = span(cylTris, 0), cy = span(cylTris, 1), cz = span(cylTris, 2), mid = [(cx[0] + cx[1]) / 2, (cy[0] + cy[1]) / 2, (cz[0] + cz[1]) / 2], C = P(mid);
const round = (n) => Math.round(n * 10000) / 10000;
const pos = [], col = [], cpos = [], ccol = [];
for (const t of tris) { const c = tint[t[3]] || colors[t[3]] || [0.2, 0.2, 0.2], cyl = isCyl.has(t);
  for (const i of [t[0], t[1], t[2]]) { const q = P(v[i]); if (cyl) { cpos.push(round(q[0] - C[0]), round(q[1] - C[1]), round(q[2] - C[2])); ccol.push(...c); } else { pos.push(...q.map(round)); col.push(...c); } } }
const cyl = { pos: cpos, col: ccol, at: C.map(round), r: round((cy[1] - cy[0]) / 2 * scale), len: round((cx[1] - cx[0]) * scale) };
const top = Math.max(...v.map((p) => p[0])), barrel = v.filter((p) => p[0] > top - 0.02), by = barrel.reduce((s, p) => s + p[1], 0) / barrel.length;
const muzzle = P([top, by, g[2]]).map((n) => Math.round(n * 1000) / 1000);
fs.mkdirSync('public/assets/props', { recursive: true });
fs.writeFileSync('public/assets/props/revolver.json', JSON.stringify({ pos, col, muzzle, cyl }));
console.log(`${tris.length} triangles (${cylTris.length} of them the cylinder: ${(cyl.r * 200).toFixed(1)} cm across, ${(cyl.len * 100).toFixed(1)} cm long, its axis at ${cyl.at}), muzzle at ${muzzle}, ${(fs.statSync('public/assets/props/revolver.json').size / 1024).toFixed(1)} KB`);

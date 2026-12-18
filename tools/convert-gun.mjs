// Converts the revolver (Quaternius gun pack, CC0, art/weapons/Revolver_1.obj) into the small file the game loads:
// public/assets/props/revolver.json. Flat triangles with a colour each, in metres, the barrel along -z (the way
// you look), the middle of the wooden grip at the origin, so a hand holds it there. `muzzle` is where shots leave.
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
const pos = [], col = [];
for (const t of tris) { const c = tint[t[3]] || colors[t[3]] || [0.2, 0.2, 0.2]; for (const i of [t[0], t[1], t[2]]) { pos.push(...P(v[i]).map((n) => Math.round(n * 10000) / 10000)); col.push(...c); } }
const top = Math.max(...v.map((p) => p[0])), barrel = v.filter((p) => p[0] > top - 0.02), by = barrel.reduce((s, p) => s + p[1], 0) / barrel.length;
const muzzle = P([top, by, g[2]]).map((n) => Math.round(n * 1000) / 1000);
fs.mkdirSync('public/assets/props', { recursive: true });
fs.writeFileSync('public/assets/props/revolver.json', JSON.stringify({ pos, col, muzzle }));
console.log(`${tris.length} triangles, muzzle at ${muzzle}, ${(fs.statSync('public/assets/props/revolver.json').size / 1024).toFixed(1)} KB`);

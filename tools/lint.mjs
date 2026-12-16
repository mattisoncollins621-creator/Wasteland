// Quick checks on the source that the build does not make. Run by `npm test` before the browser test.
// 1. No name is defined twice in the shared materials list (the second silently replaces the first: in December
//    2026 a plain grey "tin" for mugs replaced the rusted tin sheet, and roof patches went flat grey).
// 2. No unseeded randomness in the code that lays out places: the world must be the same on every load, or saves
//    and tests drift.
import fs from 'node:fs';
let bad = 0;
const fail = (m) => { console.log('FAIL', m); bad++; };
const mats = fs.readFileSync('src/models/materials.js', 'utf8');
const seen = new Map();
for (const [i, line] of mats.split('\n').entries()) {
  const m = line.match(/^  (\w+): \(\) =>/); if (!m) continue;
  if (seen.has(m[1])) fail(`material "${m[1]}" is defined twice in src/models/materials.js (lines ${seen.get(m[1])} and ${i + 1})`);
  seen.set(m[1], i + 1);
}
const layout = ['src/ground.js', 'src/water.js', 'src/props.js', ...fs.readdirSync('src/areas').map((f) => 'src/areas/' + f), ...fs.readdirSync('src/models').filter((f) => f.endsWith('.js')).map((f) => 'src/models/' + f)];
for (const f of layout) {
  const n = (fs.readFileSync(f, 'utf8').match(/Math\.random\(/g) || []).length;
  if (n) fail(`${f} uses Math.random() ${n} time(s): use a seeded random so the place is the same on every load`);
}
// 3. Every part builder is in the parts catalog (src/models/catalog.js), so docs/CATALOG.md shows everything there is.
const catalog = fs.readFileSync('src/models/catalog.js', 'utf8');
let builders = 0;
for (const f of fs.readdirSync('src/models').filter((f) => f.endsWith('.js') && f !== 'catalog.js')) {
  for (const m of fs.readFileSync('src/models/' + f, 'utf8').matchAll(/^export function (make\w+|tableware)\(/gm)) {
    builders++;
    if (!catalog.includes(m[1])) fail(`${m[1]} (src/models/${f}) is not in the parts catalog, src/models/catalog.js`);
  }
}
// 4. Every head reaches down into the collar all the way round: a head whose neck stops short at the back shows
//    a see-through gap under the hair or hat on other bodies (Matt's photo, Dec 15: the wool cap on the trader).
//    (Positions are read as plain floats: run it on files as the build tools write them.)
function glbMeshes(file) {
  const d = fs.readFileSync(file), jl = d.readUInt32LE(12), G = JSON.parse(d.subarray(20, 20 + jl).toString());
  const bin = d.subarray(20 + jl + 8);
  const pos = (i) => { const a = G.accessors[i], v = G.bufferViews[a.bufferView], o = bin.byteOffset + (v.byteOffset || 0) + (a.byteOffset || 0);
    return new Float32Array(bin.buffer.slice(o, o + a.count * 12)); };
  return Object.fromEntries(G.meshes.map((m) => [m.name, pos(m.primitives[0].attributes.POSITION)]));
}
const headFiles = [...fs.readdirSync('public/assets/characters/heads').map((f) => 'public/assets/characters/heads/' + f),
  ...fs.readdirSync('public/assets/characters').filter((f) => f.endsWith('.glb')).map((f) => 'public/assets/characters/' + f)];
let headCount = 0;
for (const f of headFiles) {
  const meshes = glbMeshes(f), p = meshes.head; if (!p) continue;
  headCount++;
  // The front always runs down under the chin; the back is where a high cut leaves a gap (the collar's ring sits
  // 3.5 cm above the Head bone at the back, so the neck must reach below the bone there).
  let back = Infinity;     // lowest point of the back of the neck, in the Head bone's space
  for (let i = 0; i < p.length; i += 3) if (p[i + 2] < -0.03) back = Math.min(back, p[i + 1]);
  if (back > -0.02) fail(`${f}: the back of the neck stops ${(back * 100).toFixed(1)} cm from the Head bone; it must reach 2 cm below it (see tools/fit_head.py)`);
}
// 5. Cost limits for people (D-035): an outfit body at most 6,100 triangles, a head at most 2,600.
const triCount = (file, mesh) => { const d = fs.readFileSync(file), jl = d.readUInt32LE(12), G = JSON.parse(d.subarray(20, 20 + jl).toString());
  const m = G.meshes.find((x) => x.name === mesh) || G.meshes[0]; return m ? G.accessors[m.primitives[0].indices].count / 3 : 0; };
let people = 0;
for (const f of fs.readdirSync('public/assets/characters').filter((f) => f.endsWith('.glb'))) {
  people++; const t = triCount('public/assets/characters/' + f, 'body');
  if (t > 6100) fail(`public/assets/characters/${f}: ${t} triangles in the body; the limit is 6,100 (tools/shrink.mjs ... 6000)`);
}
for (const f of fs.readdirSync('public/assets/characters/heads')) {
  const t = triCount('public/assets/characters/heads/' + f, 'head');
  if (t > 2600) fail(`public/assets/characters/heads/${f}: ${t} triangles; the limit is 2,600 (tools/shrink.mjs ... 2500)`);
}
console.log(bad ? `lint: ${bad} problem(s)` : `ok   lint: ${seen.size} materials, no duplicates; layout code is seeded; all ${builders} part builders are in the catalog; all ${headCount} heads reach into the collar; ${people} outfits and the heads within their triangle limits`);
process.exit(bad ? 1 : 0);

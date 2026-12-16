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
console.log(bad ? `lint: ${bad} problem(s)` : `ok   lint: ${seen.size} materials, no duplicates; layout code is seeded; all ${builders} part builders are in the catalog`);
process.exit(bad ? 1 : 0);

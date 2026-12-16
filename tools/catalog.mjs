// Renders every part in src/models/catalog.js and every texture, and writes docs/CATALOG.md with the pictures.
// Usage: npm run catalog     (pictures go to docs/catalog/, small JPEGs, committed so GitHub shows them)
import { createRequire } from 'node:module';
import { createServer } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const OUT = 'docs/catalog';
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const server = await createServer({ server: { port: 4182, strictPort: true }, logLevel: 'error' });
await server.listen();
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 480, height: 360 } })).newPage();
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');

// The list itself, read from the page so the file stays the one source.
await page.goto('http://localhost:4182/preview.html?model=part&i=0');
await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
const list = await page.evaluate(async () => (await import('/src/models/catalog.js')).CATALOG.map(([g, n, call, , note]) => [g, n, call, note]));
const rows = [];
for (const [i, [group, name, call, note]] of list.entries()) {
  await page.goto(`http://localhost:4182/preview.html?model=part&i=${i}&angle=30`);
  await page.waitForFunction(() => window.__ready, null, { timeout: 90000 });
  const st = await page.evaluate(() => window.__stats);
  const file = `${String(i).padStart(2, '0')}_${slug(name)}.jpg`;
  await page.screenshot({ path: path.join(OUT, file), type: 'jpeg', quality: 72 });
  rows.push({ group, name, call, note, file, tris: st.tris, size: st.size.map((v) => v.toFixed(1)).join(' x '), draws: st.materials });
  process.stdout.write('.');
}
await browser.close(); await server.close();
console.log();

// Size chart (D-035): heights things must have so a person fits them; the build of the catalog fails on any outside.
const SIZE_CHART = {
  'Table': [0.72, 0.82, 'top at 0.76, a little more for the legs and lip'], 'Chair': [0.85, 1.05, 'seat 0.45, back to about 1 m'],
  'Bar stool': [0.6, 0.8, 'seat for the bar'], 'Bar': [1.0, 1.6, 'counter about 1.05 m, rail and shelf above'],
  'Bed': [0.8, 1.1, 'mattress 0.42, headboard to 1 m'], 'Double bed': [0.8, 1.1, 'as the bed, 1.42 m wide'], 'Plank door': [2.1, 2.4, 'opening 2.2 m with its frame'],
  'Plank door, inside': [2.1, 2.4, 'as the outside door'], 'Iron lamp post': [3.0, 3.8, 'lantern above head height'],
  'Lantern post': [2.8, 3.2, 'lantern clears a head'], 'Market stall': [2.0, 2.3, 'awning clears a head'],
  'Barrel': [0.7, 0.95, 'waist height'], 'Rain barrel': [0.7, 0.95, 'waist height'], 'Crate': [0.75, 0.85, 'makeCrate(0.8)'],
  'Picket fence': [0.9, 1.2, 'waist to chest'], 'Signpost': [2.2, 2.8, 'signs above head height'], 'Handcart': [0.7, 1.0, 'box at hip height'],
  'Mooring bollard': [0.5, 0.75, 'knee height on its plinth'],
};
const sizeRows = [], sizeBad = [];
for (const r of rows) {
  const c = SIZE_CHART[r.name]; if (!c) continue;
  const h = +r.size.split(' x ')[1];
  const ok = h >= c[0] - 0.05 && h <= c[1] + 0.05;           // sizes are measured to 0.1 m
  sizeRows.push(`| ${r.name} | ${c[0]} to ${c[1]} m | ${h} m | ${c[2]} | ${ok ? 'ok' : '**outside**'} |`);
  if (!ok) sizeBad.push(`${r.name} is ${h} m tall; the size chart says ${c[0]} to ${c[1]} m`);
}

// Textures: a small swatch of each, and which materials in src/models/materials.js use it.
const mats = fs.readFileSync('src/models/materials.js', 'utf8');
const uses = {};
for (const m of mats.matchAll(/^  (\w+): \(\) => tex\('\w+', '([\w.]+)'/gm)) (uses[m[2]] ??= []).push('M.' + m[1] + '()');
const tex = fs.readdirSync('public/assets/textures').filter((f) => /\.(jpg|png)$/.test(f) && !['signs.png', 'decals.png'].includes(f)).sort();
execFileSync('python3', ['-I', '-c', `
import cv2, sys, os
src, out = sys.argv[1], sys.argv[2]
for f in sys.argv[3:]:
    a = cv2.imread(os.path.join(src, f))
    cv2.imwrite(os.path.join(out, 'tex_' + os.path.splitext(f)[0] + '.jpg'), cv2.resize(a, (160, 160), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 75])
`, 'public/assets/textures', OUT, ...tex]);

let md = `# Parts catalog

Everything built for the game so far, so a new building, room or street starts from what exists.
Made by \`npm run catalog\` from \`src/models/catalog.js\` on ${new Date().toISOString().slice(0, 10)}; do not edit by hand.
The grey block is a 1.75 m person for scale. Triangles and draws are before merging (a placed part merges into its
place's draws by material, so a part's own draw count matters little).

Rules for new parts are in [RULES.md](RULES.md); how to build one is in [ART.md](ART.md).
`;
let group = '';
for (const r of rows) {
  if (r.group !== group) { group = r.group; md += `\n## ${group}\n\n| Picture | Part | Call | Size (m) | Triangles | Notes |\n| --- | --- | --- | --- | --- | --- |\n`; }
  md += `| ![${r.name}](catalog/${r.file}) | ${r.name} | \`${r.call}\` | ${r.size} | ${r.tris.toLocaleString('en-US')} | ${r.note} |\n`;
}
md += `\n## Textures and materials\n\nEvery surface uses a material from \`src/models/materials.js\`. Trim, paint, concrete, metal and cloth tile by size on their own.\n\n| Texture | File | Materials that use it |\n| --- | --- | --- |\n`;
for (const f of tex) md += `| ![${f}](catalog/tex_${path.parse(f).name}.jpg) | \`${f}\` | ${(uses[f] || ['used directly in code']).join(', ')} |\n`;
md += `\nPainted in code (no file): shop window, sash window, awning stripes, leaf cards, glass, hull paint.\n`;
md += `\nSigns, posters, the rug and wear marks come from two atlases made by \`tools/cutout.py\`: \`signs.png\` and \`decals.png\`.\n`;
md += `\n## Size chart\n\nHeights a part must have so people fit it (people are 1.80 m, women shown at 1.68 m). Checked every time this\ncatalog is built; a part outside its range fails the build of the catalog.\n\n| Part | Allowed height | Measured | Why | |\n| --- | --- | --- | --- | --- |\n${sizeRows.join('\n')}\n`;
fs.writeFileSync('docs/CATALOG.md', md);
if (sizeBad.length) { console.log('FAIL size chart: ' + sizeBad.join('; ')); process.exitCode = 1; }
console.log(`docs/CATALOG.md: ${rows.length} parts, ${tex.length} textures${errors.length ? '; page errors: ' + errors.slice(0, 3).join(' | ') : ''}`);

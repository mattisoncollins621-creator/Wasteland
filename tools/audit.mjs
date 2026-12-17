// Audits the built game in headless Chrome against the art and cost rules (docs/RULES.md):
// untextured surfaces, triangles and draw calls per view, textures and their memory, loose objects,
// what is downloaded, files shipped but never loaded, and whether going in and out of a building leaks.
// Run with: npm run build && node tools/audit.mjs [--json out.json]
import { createRequire } from 'node:module';
import { preview } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const server = await preview({ preview: { port: 4178, strictPort: true } });
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await (await browser.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
const loaded = new Map();
page.on('response', async (r) => { const u = new URL(r.url()); if (u.host.startsWith('localhost')) { try { loaded.set(decodeURIComponent(u.pathname), (await r.body()).length); } catch { loaded.set(decodeURIComponent(u.pathname), 0); } } });
const errors = []; page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto('http://localhost:4178/?skipcreator');
await page.evaluate(() => localStorage.clear()); await page.reload();
await page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 120000 });
await page.keyboard.press('Enter'); await page.waitForTimeout(2500);

// Everything measured inside the page for the area the player is in.
const measure = () => page.evaluate(() => {
  const w = __wl, scene = (() => { let o = w.area.group; while (o.parent) o = o.parent; return o; })();
  const va = new w.THREE.Vector3(), vb = new w.THREE.Vector3(), vc = new w.THREE.Vector3(), e1 = new w.THREE.Vector3(), e2 = new w.THREE.Vector3();
  const mats = new Map(); let tris = 0, meshes = 0;
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    for (let p = o.parent; p; p = p.parent) if (!p.visible) return;
    const g = o.geometry, pos = g.attributes.position; if (!pos) return;
    const idx = g.index, n = idx ? idx.count : pos.count, inst = o.isInstancedMesh ? o.count : 1;
    meshes++; tris += (n / 3) * inst;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const m = list[0];
    const custom = m.isShaderMaterial || m.userData?.customShader || (m.onBeforeCompile && m.onBeforeCompile.toString().length > 40);
    const textured = !!m.map || custom;
    const key = m.uuid;
    let rec = mats.get(key);
    if (!rec) mats.set(key, rec = { color: m.color ? '#' + m.color.getHexString() : '', textured, type: m.type, area: 0, tris: 0, biggest: 0, at: null, skinned: !!o.isSkinnedMesh, name: o.name || o.parent?.name || '' });
    rec.tris += (n / 3) * inst;
    if (o.isSkinnedMesh || o.isInstancedMesh) return;        // people are always textured; instances are tufts and pebbles
    let area = 0;
    for (let i = 0; i < n; i += 3) {
      const a = idx ? idx.getX(i) : i, b = idx ? idx.getX(i + 1) : i + 1, c = idx ? idx.getX(i + 2) : i + 2;
      va.fromBufferAttribute(pos, a).applyMatrix4(o.matrixWorld); vb.fromBufferAttribute(pos, b).applyMatrix4(o.matrixWorld); vc.fromBufferAttribute(pos, c).applyMatrix4(o.matrixWorld);
      const t = e1.subVectors(vb, va).cross(e2.subVectors(vc, va)).length() / 2;
      area += t;
      if (t > rec.biggest) { rec.biggest = t; rec.at = [va.x, va.y, va.z].map((v) => +v.toFixed(1)); }
    }
    rec.area += area;
  });
  const texs = new Map();
  scene.traverse((o) => { if (!o.isMesh) return; for (const m of (Array.isArray(o.material) ? o.material : [o.material])) for (const k of ['map', 'alphaMap', 'emissiveMap']) { const t = m[k]; if (t?.image) texs.set(t.source.uuid, { w: t.image.width, h: t.image.height, src: (t.image.src || t.name || 'made in code').split('/').pop() }); } });
  return {
    area: w.area.id, tris: Math.round(tris), meshes, people: w.area.npcs.length, loose: w.area.dynamics.length, spots: w.area.spots.reduce((o, s) => (o[s.type] = (o[s.type] || 0) + 1, o), {}),
    mats: [...mats.values()].map((r) => ({ ...r, area: +r.area.toFixed(2), biggest: +r.biggest.toFixed(3) })),
    textures: [...texs.values()], memory: { ...w.renderer.info.memory }, programs: w.renderer.info.programs?.length,
  };
});
const view = async (x, z, tx, tz) => { await page.evaluate(([x, z, tx, tz]) => { __wl.player.enter(__wl.area, [x, 0, z], Math.atan2(-(tx - x), -(tz - z))); __wl.player.pitch = 0; }, [x, z, tx, tz]); await page.waitForTimeout(1500); return page.evaluate(() => ({ calls: __wl.renderer.info.render.calls, tris: __wl.renderer.info.render.triangles })); };

const hasThree = await page.evaluate(() => !!__wl.THREE);
if (!hasThree) { console.error('window.__wl.THREE is missing (src/main.js)'); process.exit(1); }
const out = { views: {} };
out.town = await measure();
for (const [name, ...v] of [['top of the street', 0.5, -21, 0.5, 30], ['square', 0, -24, 0, -50], ['up the street', -1, 22, 0, -30], ['harbor', -2, 20, -4, 45]]) out.views[name] = await view(...v);
const mem0 = await page.evaluate(() => ({ ...__wl.renderer.info.memory }));
await page.evaluate(() => __wl.go('pub')); await page.waitForTimeout(3000);
out.pub = await measure();
out.views['pub, from the door'] = await page.evaluate(() => ({ calls: __wl.renderer.info.render.calls, tris: __wl.renderer.info.render.triangles }));
for (let i = 0; i < 3; i++) { await page.evaluate(() => __wl.go('town')); await page.waitForTimeout(2500); await page.evaluate(() => __wl.go('pub')); await page.waitForTimeout(2500); }
await page.evaluate(() => __wl.go('town')); await page.waitForTimeout(3000);
const mem1 = await page.evaluate(() => ({ ...__wl.renderer.info.memory }));
out.leak = { before: mem0, afterFourRoundTrips: mem1 };
await browser.close(); server.httpServer.close();

// What ships and what was actually loaded.
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk('dist').map((f) => ({ f: '/' + path.relative('dist', f), size: fs.statSync(f).size }));
out.shipped = { files: files.length, bytes: files.reduce((s, x) => s + x.size, 0) };
out.loadedBytes = [...loaded.values()].reduce((s, x) => s + x, 0);
out.neverLoaded = files.filter((x) => !loaded.has(x.f) && x.f !== '/index.html').sort((a, b) => b.size - a.size);
out.errors = errors;

const mb = (b) => (b / 1048576).toFixed(1) + ' MB';
for (const k of ['town', 'pub']) {
  const a = out[k];
  console.log(`\n== ${k}: ${a.tris.toLocaleString()} triangles in ${a.meshes} meshes, ${a.people} people, ${a.loose} loose objects, spots ${JSON.stringify(a.spots)}`);
  const flat = a.mats.filter((m) => !m.textured && !m.skinned).sort((x, y) => y.area - x.area);
  console.log(`   untextured: ${flat.reduce((s, m) => s + m.area, 0).toFixed(1)} m2 across ${flat.length} materials`);
  for (const m of flat.filter((m) => m.area > 0.25).slice(0, 25)) console.log(`     ${m.color} ${m.type.replace('Mesh', '').replace('Material', '')}  ${m.area} m2  biggest face ${m.biggest} m2 near ${JSON.stringify(m.at)} ${m.name}`);
  const gpu = a.textures.reduce((s, t) => s + t.w * t.h * 4 * 1.33, 0);
  console.log(`   textures in use: ${a.textures.length}, about ${mb(gpu)} of graphics memory; biggest: ${a.textures.sort((x, y) => y.w * y.h - x.w * x.h).slice(0, 6).map((t) => `${t.src} ${t.w}x${t.h}`).join(', ')}`);
  console.log(`   renderer: ${a.memory.geometries} geometries, ${a.memory.textures} textures, ${a.programs} shader programs`);
}
console.log('\n== views (draw calls, triangles)'); for (const [k, v] of Object.entries(out.views)) console.log(`   ${k}: ${v.calls} calls, ${v.tris.toLocaleString()} triangles`);
console.log(`\n== leak check: geometries ${mem0.geometries} -> ${mem1.geometries}, textures ${mem0.textures} -> ${mem1.textures} after four trips into the pub and back`);
console.log(`\n== download: ${mb(out.loadedBytes)} loaded to play town and pub; ${mb(out.shipped.bytes)} shipped in ${out.shipped.files} files`);
console.log(`   shipped but never loaded: ${out.neverLoaded.length} files, ${mb(out.neverLoaded.reduce((s, x) => s + x.size, 0))}`);
for (const x of out.neverLoaded.slice(0, 30)) console.log(`     ${(x.size / 1024).toFixed(0).padStart(6)} KB  ${x.f}`);
if (errors.length) console.log('\n== console errors:', errors.slice(0, 5));
const j = process.argv.indexOf('--json'); if (j > 0) fs.writeFileSync(process.argv[j + 1], JSON.stringify(out, null, 1));

// Automated check of the built site in headless Chrome: boots, walks through the door both ways,
// saves, reloads, and confirms the save came back. Run with: npm run build && npm test
// Frame rates measured here are meaningless (software rendering) - only the Chromebook counts.
import { createRequire } from 'node:module';
import { preview } from 'vite';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }

const shots = process.argv.includes('--shots');
const server = await preview({ preview: { port: 4173, strictPort: true } });
const url = 'http://localhost:4173/';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// One browser profile for the whole test, so closing and reopening the page keeps its storage like a real browser does.
const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
const fail = (msg) => { console.error('FAIL:', msg); process.exitCode = 1; };
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) process.exitCode = 1; };
const ready = () => page.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 90000 });
const shot = async (name) => { if (shots) { fs.mkdirSync('/tmp/shots', { recursive: true }); await page.screenshot({ path: `/tmp/shots/${name}.jpg`, type: 'jpeg', quality: 80 }); } };

try {
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await ready();
  check((await page.textContent('#savebox')).includes('No save yet'), 'first visit reports no save');
  let s = await page.evaluate(() => ({ area: __wl.area.id, npcs: __wl.area.npcs.length, dyn: __wl.area.dynamics.length, spots: __wl.area.spots.length, nav: Math.round(__wl.area.navMs) }));
  check(s.area === 'town' && s.npcs === 50, `town loads with 50 characters (${JSON.stringify(s)})`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(4000);
  await shot('town-start');

  // Standards check from the plan: no more than three people idle within a few metres of each other.
  const cluster = await page.evaluate(() => {
    const idle = __wl.area.npcs.filter((n) => n.state === 'act' && n.spot?.type === 'stand');
    let worst = 0;
    for (const a of idle) worst = Math.max(worst, idle.filter((b) => a.obj.position.distanceTo(b.obj.position) < 3).length);
    return worst;
  });
  check(cluster <= 3, `no cluster of more than three idle people (largest group: ${cluster})`);

  // Physics: throw a crate, it must fall and come to rest on the ground.
  await page.keyboard.press('KeyT');
  await page.waitForTimeout(3500);
  const crate = await page.evaluate(() => { const d = __wl.area.dynamics.at(-1); const t = d.body.translation(); return { id: d.id, y: t.y }; });
  check(crate.id.startsWith('thrown') && crate.y < 1 && crate.y > 0, `thrown crate landed (${JSON.stringify(crate)})`);

  // Character controller: walk forward for two seconds, position must change and stay on the ground.
  const before = await page.evaluate(() => __wl.player.feet());
  await page.keyboard.down('KeyW'); await page.waitForTimeout(2000); await page.keyboard.up('KeyW');
  const after = await page.evaluate(() => __wl.player.feet());
  check(Math.hypot(after[0] - before[0], after[2] - before[2]) > 1 && Math.abs(after[1]) < 0.2, `player walks on the ground (${after.map((n) => n.toFixed(2))})`);

  // Door: load the interior, check both floors are connected for navigation.
  // Every spot people stand, sit or work at must be reachable on its own floor (not on a counter or a table top).
  const offFloor = await page.evaluate(() => __wl.area.spots.filter((s) => s.type !== 'sleep' && Math.abs(s.approach.y - s.seat.y) > 0.3).length);
  check(offFloor === 0, `every town spot is reachable on its own floor (${offFloor} are not)`);

  await page.evaluate(() => __wl.go('pub'));
  await page.waitForFunction(() => __wl.area.id === 'pub');
  await page.waitForTimeout(3000);
  s = await page.evaluate(() => {
    const a = __wl.area;
    const from = a.onNav(2, 0, 3.6), to = a.onNav(-1.5, 3.2, 0);
    const path = a.query.computePath(from, to);
    const end = path.path?.at(-1);
    return { area: a.id, npcs: a.npcs.length, dyn: a.dynamics.length, upstairs: !!end && Math.abs(end.y - 3.2) < 0.4, nav: Math.round(a.navMs) };
  });
  check(s.area === 'pub' && s.npcs >= 6, `pub interior loads at the door (${JSON.stringify(s)})`);
  const pubOff = await page.evaluate(() => __wl.area.spots.filter((s) => s.type !== 'sleep' && Math.abs(s.approach.y - s.seat.y) > 0.3).map((s) => s.type + '@' + [s.seat.x, s.seat.z].join(',')));
  check(pubOff.length === 0, `every pub spot is reachable on its own floor (${pubOff.join(' ') || 'all are'})`);
  check(s.upstairs, 'navigation connects the ground floor to the upper floor by the stairs');
  await shot('pub-door');

  // Stairs: the player walks up them with the character controller.
  await page.evaluate(() => { const p = __wl.player; p.pos.set(-5.2, 0.9, 4.3); p.yaw = 0; p.pitch = -0.3; });
  // People are solid and use the same stairs, so if someone blocks the way, step back and try again.
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.keyboard.down('KeyW');
    const up = await page.waitForFunction(() => __wl.player.feet()[1] > 2.9, null, { timeout: 15000 }).then(() => true, () => false);
    await page.keyboard.up('KeyW');
    if (up) break;
    await page.evaluate(() => { const p = __wl.player; p.pos.set(-5.2, 0.9, 4.3); p.yaw = 0; });
    await page.waitForTimeout(3000);
  }
  const up = await page.evaluate(() => __wl.player.feet());
  check(up[1] > 2.9, `player climbs the stairs to the upper floor (height ${up[1].toFixed(2)} m)`);
  await shot('pub-upstairs');

  // Save, close the page, open a new one: the save must come back.
  await page.evaluate(() => __wl.doSave('test'));
  const saved = await page.evaluate(() => __wl.player.feet());
  await page.close();
  const page2 = await context.newPage();
  page2.on('pageerror', (e) => errors.push(String(e)));
  await page2.goto(url);
  await page2.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 90000 });
  const box = await page2.textContent('#savebox');
  const back = await page2.evaluate(() => ({ area: __wl.area.id, feet: __wl.player.feet(), visit: __wl.save.launches, townBodies: __wl.save.bodies.town?.some((b) => b.thrown) }));
  check(box.includes('visit 2') && back.area === 'pub', `save survives closing the page (visit ${back.visit}, in ${back.area})`);
  check(Math.hypot(back.feet[0] - saved[0], back.feet[1] - saved[1], back.feet[2] - saved[2]) < 0.3, 'player is back where they stopped');
  check(back.townBodies === true, 'the crate thrown in town is still in the save');
  if (shots) await page2.screenshot({ path: '/tmp/shots/reload-menu.jpg', type: 'jpeg', quality: 80 });
  // Art rule (D-034): no flat, untextured surface. Any untextured face bigger than 0.1 m2 fails, in the town and the pub.
  const flatFaces = () => page2.evaluate(() => {
    const T = __wl.THREE, a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3();
    let worst = { area: 0 };
    __wl.area.group.updateMatrixWorld(true);
    __wl.area.group.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh) return;
      const m = Array.isArray(o.material) ? o.material[0] : o.material;
      if (m.map || m.isShaderMaterial || m.userData.backdrop || m.transparent || (m.onBeforeCompile && String(m.onBeforeCompile).length > 40)) return;
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count;
      for (let i = 0; i < n; i += 3) {
        a.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld); c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
        const t = e1.subVectors(b, a).cross(e2.subVectors(c, a)).length() / 2;
        if (t > worst.area) worst = { area: +t.toFixed(3), color: '#' + m.color.getHexString(), at: [a.x, a.y, a.z].map((v) => +v.toFixed(1)) };
      }
    });
    return worst;
  });
  const memory = () => page2.evaluate(() => __wl.renderer.info.memory.geometries);
  await page2.keyboard.press('Enter'); await page2.waitForTimeout(2500);     // start playing from the save, in the pub
  const flatPub = await flatFaces();
  // Art rule: no two solid things overlap (a tree through a lamp post, a log through a trunk).
  const overlapsPub = await page2.evaluate(() => __wl.area.overlaps());
  check(overlapsPub.length === 0, `nothing solid overlaps in the pub${overlapsPub.length ? ': ' + overlapsPub.slice(0, 3).join('; ') : ''}`);
  check(flatPub.area <= 0.1, `no flat untextured surface in the pub (biggest untextured face ${JSON.stringify(flatPub)})`);
  await page2.evaluate(() => __wl.go('town')); await page2.waitForTimeout(3000);
  const flatTown = await flatFaces();
  const overlapsTown = await page2.evaluate(() => __wl.area.overlaps());
  check(overlapsTown.length === 0, `nothing solid overlaps in the town${overlapsTown.length ? ': ' + overlapsTown.slice(0, 3).join('; ') : ''}`);
  check(flatTown.area <= 0.1, `no flat untextured surface in the town (biggest untextured face ${JSON.stringify(flatTown)})`);
  // Cost rule: one place on the graphics card at a time. Two more trips through the door must not pile shapes up.
  const trip = async () => { await page2.evaluate(() => __wl.go('pub')); await page2.waitForTimeout(2500); await page2.evaluate(() => __wl.go('town')); await page2.waitForTimeout(2500); };
  await trip(); const geo0 = await memory();          // the count once both places have been drawn
  await trip(); await trip(); await trip();
  const geo1 = await memory();
  check(geo1 <= geo0 + 5, `leaving a place frees its shapes from the graphics card (${geo0} before, ${geo1} after three more trips)`);
  // The benchmark (quick mode) runs every step to the end and puts the game back as it was, so Matt's run can't hang.
  await page2.evaluate(() => __wl.startBench({ quick: true }));
  await page2.waitForFunction(() => !document.getElementById('bench').classList.contains('hidden'), null, { timeout: 240000 });
  const bench = await page2.evaluate(() => ({ steps: __wl.save.lastBench.results.length, failed: __wl.save.lastBench.results.filter((r) => r.failed).map((r) => r.label),
    area: __wl.area.id, loose: (__wl.save.bodies.pub || []).filter((b) => String(b.id).startsWith('bench-')).length }));
  check(bench.steps === 13 && !bench.failed.length && bench.area === 'town' && bench.loose === 0,
    `the benchmark runs all its steps and tidies up (${bench.steps} steps, ${bench.failed.length} failed, back in ${bench.area}, ${bench.loose} benchmark objects left in the save)`);
  check(errors.length === 0, `no errors in the browser console${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
} catch (e) { fail(e.stack || e); if (errors.length) console.error(errors.slice(0, 5)); }
await browser.close();
await server.close();

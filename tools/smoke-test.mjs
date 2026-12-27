// Automated check of the built site in headless Chrome: boots, walks through the door both ways,
// saves, reloads, and confirms the save came back. Run with: npm run build && npm test
// Frame rates measured here are meaningless (software rendering) - only the Chromebook counts.
import { createRequire } from 'node:module';
import { preview } from 'vite';
import fs from 'node:fs';
import os from 'node:os';
import nodePath from 'node:path';
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }

const shots = process.argv.includes('--shots');
const server = await preview({ preview: { port: 4173, strictPort: true } });
// The clock is held at 9:00 (?hour=9) so every check sees the same light and the same people; the checks of the
// clock itself (step 4, below) let it run and put it back.
const url = 'http://localhost:4173/?hour=9';
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
// One browser profile for the whole test, so closing and reopening the page keeps its storage like a real browser does.
const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
const page = await context.newPage();
const errors = [];
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
page.on('pageerror', (e) => errors.push((e.stack || String(e))));
const fail = (msg) => { console.error('FAIL:', msg); process.exitCode = 1; };
const check = (ok, msg) => { console.log(ok ? 'ok  ' : 'FAIL', msg); if (!ok) process.exitCode = 1; };
const ready = () => page.waitForFunction(() => window.__wl && (!document.getElementById('menu').classList.contains('hidden') || __wl.creator.isOpen), null, { timeout: 90000 });
const shot = async (name) => { if (shots) { fs.mkdirSync('/tmp/shots', { recursive: true }); await page.screenshot({ path: `/tmp/shots/${name}.jpg`, type: 'jpeg', quality: 80 }); } };

try {
  await page.goto(url);
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  // A new game opens the character creator (D-065; the new Jonah and Wren, D-130). It is used here as a player would: a woman
  // of 1.75 m, another haircut and skin, her face shaped a little and scarred, a tattoo, other clothes, and the attribute
  // points spent, one attribute lowered for another.
  await page.waitForFunction(() => window.__wl && __wl.creator.isOpen, null, { timeout: 90000 });
  {
    const blocked = await page.evaluate(() => document.getElementById('cDone').disabled);
    await page.click('button[data-choose="set"][data-v="m"]');
    await page.click('button[data-choose="set"][data-v="f"]');
    const was = await page.evaluate(() => { const l = __wl.creator.state.look; return { hair: l.hairStyle, top: l.top, bottom: l.bottom }; });
    for (const b of ['button[data-step="hairStyle"][data-d="1"]', 'button[data-step="top"][data-d="1"]', 'button[data-step="bottom"][data-d="-1"]', 'button[data-skin="6"]', 'button[data-hair="black"]', 'button[data-choose="scar:cheek"][data-v="l"]']) await page.click(b);
    await page.evaluate(() => { delete __wl.creator.state.look.marks.handR; }); await page.click('button[data-step="mark:handR"][data-d="1"]');
    await page.click('button[data-choose="build"][data-v="heavy"]');
    await page.evaluate(() => { const r = document.querySelector('input[data-range="height"]'); r.value = 7; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.evaluate(() => { const r = document.querySelector('input[data-morph="2"]'); r.value = 0.6; r.dispatchEvent(new Event('input', { bubbles: true })); });
    // (The whole name is fixed, D-108: it follows the body, Jonah for a man and Wren for a woman; nothing is typed.)
    const whole = await page.evaluate(() => ({ label: document.querySelector('#cpanel h3').textContent, shown: document.getElementById('cFull').textContent, box: !!document.getElementById('cName') }));
    const stillBlocked = await page.evaluate(() => document.getElementById('cDone').disabled);
    await page.click('button[data-attr="strength"][data-d="-1"]');
    for (const a of ['agility', 'agility', 'wits', 'charm', 'charm', 'endurance']) await page.click(`button[data-attr="${a}"][data-d="1"]`);
    const full = await page.evaluate(() => [...document.querySelectorAll('button[data-attr][data-d="1"]')].every((b) => b.disabled));
    const preview = await page.evaluate(() => { const p = __wl.creator.state.person; let draws = 0; p.obj.traverse((o) => { if (o.isMesh) draws++; }); return { head: p.head, set: p.set, draws, morph: +p.headMesh.morphTargetInfluences[2].toFixed(2) }; });
    await page.click('#cDone');
    await page.waitForTimeout(1500);
    const made = await page.evaluate(() => ({ open: __wl.creator.isOpen, name: __wl.player.sheet.name, a: __wl.player.sheet.attributes, look: __wl.save.look, eye: +__wl.player.eye.toFixed(3), bodyEye: +__wl.body.eyeHeight.toFixed(3),
      stored: JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => localStorage.getItem(k).includes('"look"')) || '{}')).look?.set }));
    const a = made.a;
    check(blocked && stillBlocked && full && !made.open && made.name === 'Wren' && whole.label === 'Name' && whole.shown === 'Wren Marlowe' && !whole.box && a.strength === 4 && a.agility === 7 && a.wits === 6 && a.charm === 7 && a.endurance === 6
      && made.look.set === 'f' && made.look.height === 7 && made.look.build === 'heavy' && Math.abs(made.look.face[2] - 0.6) < 0.01 && preview.morph === 0.6
      && made.look.base && made.look.outfit === 'wren' && preview.head === 'wren' && preview.draws === 2 && made.look.hairStyle !== was.hair && made.look.top !== was.top && made.look.bottom !== was.bottom
      && made.look.skin === 6 && made.look.hair === 'black' && made.look.scars.cheek === 'l' && !!made.look.marks.handR && Math.abs(made.eye + 0.9 - made.bodyEye) < 0.002 && made.bodyEye > 1.75 * 0.9 && made.bodyEye < 1.75 * 0.96 && made.stored === 'f',
    `a new game opens the character creator: the name follows the body, with nothing to type (a woman: "${whole.shown}"), all points are needed, lowering one attribute frees a point, and the look, sheet and eye height are kept (${JSON.stringify({ blocked, stillBlocked, full, preview, ...made, look: { ...made.look, face: undefined } })})`);
  }
  check((await page.textContent('#savebox')).includes('No save yet'), 'first visit reports no save');
  // Graphics presets (D-050): a new save starts on the Chromebook settings, and the menu switches both ways.
  const pre = await page.evaluate(() => {
    const sel = document.getElementById('setPreset'), s = __wl.settings, fire = (el) => el.dispatchEvent(new Event('change'));
    const out = { first: sel.value, now: [s.resolution, s.shadows, s.fps].join(',') };
    sel.value = 'stronger'; fire(sel); out.strong = [s.resolution, s.shadows, s.fps].join(',');
    const sh = document.getElementById('setShadows'); sh.value = '0'; fire(sh); out.custom = sel.value;
    sel.value = 'chromebook'; fire(sel); out.back = [s.resolution, s.shadows, s.fps].join(',') + ' ' + sel.value;
    return out;
  });
  check(pre.first === 'chromebook' && pre.now === '0.75,false,30' && pre.strong === '1,true,0' && pre.custom === 'custom' && pre.back === '0.75,false,30 chromebook',
    `graphics presets: a new save starts on Chromebook (75%, shadows off, steady 30) and the menu switches both ways (${JSON.stringify(pre)})`);
  let s = await page.evaluate(() => ({ area: __wl.area.id, npcs: __wl.area.npcs.filter((n) => !n.gunman).length, drifter: __wl.area.npcs.filter((n) => n.gunman).length, dyn: __wl.area.dynamics.length, spots: __wl.area.spots.length, nav: Math.round(__wl.area.navMs) }));
  // (At 9:00 Lottie is behind her bar and Amos behind his counter, so 48 of the 50 are out in the town.)
  // (The drifter at his camp, D-080, is one more body and not one of the town's fifty.)
  check(s.area === 'town' && s.npcs === 48 && s.drifter === 1, `town loads with 50 characters, 48 of them on the street at 9:00, and the drifter at his camp (${JSON.stringify(s)})`);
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
  await page.keyboard.press('KeyK');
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
  check(s.area === 'pub' && s.npcs >= 1, `pub interior loads at the door, Lottie in it at 9:00 (${JSON.stringify(s)})`);
  const pubOff = await page.evaluate(() => __wl.area.spots.filter((s) => s.type !== 'sleep' && Math.abs(s.approach.y - s.seat.y) > 0.3).map((s) => s.type + '@' + [s.seat.x, s.seat.z].join(',')));
  check(pubOff.length === 0, `every pub spot is reachable on its own floor (${pubOff.join(' ') || 'all are'})`);
  check(s.upstairs, 'navigation connects the ground floor to the upper floor by the stairs');
  await shot('pub-door');

  // Stairs: the player walks up them with the character controller.
  await page.evaluate(() => { const p = __wl.player; p.pos.set(-5.2, 0.9, 4.3); p.yaw = 0; p.pitch = -0.3; });
  // People are solid and use the same stairs, so if someone blocks the way, step back and try again.
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.keyboard.down('KeyW');
    // (Up means on the upper floor, 3.2 m, not on the tread below it: the key used to come up as the feet passed
    // 2.9 m, which left them on that tread at 2.90 to 3.03 m, and once at exactly 2.90. D-093.)
    const up = await page.waitForFunction(() => __wl.player.feet()[1] > 3.1, null, { timeout: 15000 }).then(() => true, () => false);
    await page.keyboard.up('KeyW');
    if (up) break;
    await page.evaluate(() => { const p = __wl.player; p.pos.set(-5.2, 0.9, 4.3); p.yaw = 0; });
    await page.waitForTimeout(3000);
  }
  const up = await page.evaluate(() => __wl.player.feet());
  // (Read again once the key is up, the feet may have settled a hair under the 3.1 m they were seen to pass: one run
  // read 3.098 m and failed, D-096. The tread below is at 2.90 to 3.03 m, so over 3.05 m is still the upper floor.)
  check(up[1] > 3.05, `player climbs the stairs to the upper floor (height ${up[1].toFixed(2)} m)`);
  await shot('pub-upstairs');

  // The same stairs at Chromebook-sized steps (D-091; tools/stairs-check.js): up and down again, each in a few
  // seconds of the game and never stopped for long on the way. (The build before D-090 never got up them like this.)
  {
    const r = await page.evaluate(fs.readFileSync(new URL('./stairs-check.js', import.meta.url), 'utf8'));
    const ok = (g) => g && g.done && g.secs < 5 && g.stall < 0.8;
    check(ok(r.up) && ok(r.down) && r.up.step < 0.05, `at Chromebook-sized steps (${r.up?.step} s of the game a frame) the player walks up the pub stairs in ${r.up?.secs} s and down in ${r.down?.secs} s, never stopped for more than ${Math.max(r.up?.stall ?? 9, r.down?.stall ?? 9)} s (${JSON.stringify(r)})`);
  }

  // Save, close the page, open a new one: the save must come back.
  await page.evaluate(() => __wl.doSave('test'));
  const saved = await page.evaluate(() => __wl.player.feet());
  // (D-095: the count of visits is the device's now, kept apart from any save and written when a page is left,
  // so the page that was emptied and loaded again at the top of this test was already a visit. What is asked
  // is that the next page is one visit more.)
  const visitWas = await page.evaluate(() => __wl.save.launches);
  await page.close();
  const page2 = await context.newPage();
  // (The first few are said as they happen, with where in the build they came from: at the end nobody knows which check they fell in.)
  page2.on('pageerror', (e) => { if (errors.length < 4) console.log('      page error: ' + String(e.stack || e).split('\n').slice(0, 9).join(' < ')); errors.push((e.stack || String(e))); });
  // (What every check that is played out in the page found is kept beside the run, so that a fail can be looked into without another run: D-141.)
  {
    const dir = new URL('./', import.meta.url), own = new Map(fs.readdirSync(dir).filter((f) => f.endsWith('-check.js')).map((f) => [fs.readFileSync(new URL(f, dir), 'utf8'), f.slice(0, -3)])), run = page2.evaluate.bind(page2);
    page2.evaluate = async (what, ...rest) => { const r = await run(what, ...rest), n = own.get(what); if (n) fs.writeFileSync(nodePath.join(os.tmpdir(), `wl-${n}.json`), JSON.stringify(r ?? null, null, 1)); return r; };
  }
  await page2.goto(url);
  await page2.waitForFunction(() => window.__wl && !document.getElementById('menu').classList.contains('hidden'), null, { timeout: 90000 });
  // (D-091: a blow that lands can knock the player down, by chance. The checks that follow were written for a
  // player who stays up, so here the dice never floor them; tools/ground-check.js sets its own.)
  // (Nor, D-092, is anyone scared off by the gun in your hand: those checks stand people where they want them.
  // tools/standing-check.js turns it back on for its own part.)
  // (And in a fight nobody joins in or stays to watch unless a check asks for it, D-133: `was` is what the game has.)
  await page2.evaluate(() => { __wl.player.fallRnd = () => 1; __wl.OWN.drawn = 0; const b = __wl.brawl; b.was = { joins: b.BRAWLS.joins, often: b.BRAWLS.watch.often }; b.BRAWLS.joins = 0; b.BRAWLS.watch.often = 0;
    // (Whoever is shot dead dies there and then, unless a check asks otherwise: D-138.)
    __wl.WOUNDED.odds.shot = __wl.WOUNDED.odds.blade = __wl.WOUNDED.drops = 0; __wl.LAID.odds = 0;
    // (And whoever saw something tells at once: tools/law-check.js has them wait as they do in play, D-140.)
    __wl.LAW.tells = [0, 0]; });
  // (D-093: the older checks give each thing so many seconds by the wall clock to happen, and this machine draws
  // two to six frames a second, fewer on a slow day, when the game gets through less in those seconds. Four runs
  // in one morning each failed a different check that way. So every such wait is given this many times longer;
  // a wait ends the moment the thing happens, so a run that would have passed takes no longer.)
  const SLACK = 2.5;
  await page2.evaluate((s) => { window.__slack = s; }, SLACK);
  // (And a plain wait in a check, "give it 1.2 seconds", is given at least that long by the clock and at least
  // four frames for each second of it: at two frames a second the game had done half of what the check was
  // written to wait for. Short waits, under a quarter of a second, are left as they are: some time a key press.)
  await page2.evaluate(() => {
    window.__wait = (ms) => (ms < 250 ? new Promise((r) => setTimeout(r, ms)) : (async () => {
      const t0 = performance.now(), need = ms * 0.004; let f = 0;
      while (performance.now() - t0 < ms || (f < need && performance.now() - t0 < ms * 4)) { await new Promise((r) => requestAnimationFrame(r)); f++; }
    })());
  });
  const box = await page2.textContent('#savebox');
  // The creator from the menu (test scene): it opens with the saved look and name, and Cancel changes nothing.
  {
    const r = await page2.evaluate(async () => {
      const before = JSON.stringify(__wl.save.look);
      document.getElementById('btnCreator').click(); await new Promise((res) => setTimeout(res, 600));
      const o = { open: __wl.creator.isOpen, name: document.getElementById('cFull').textContent, head: __wl.creator.state.look.hairStyle };
      document.querySelector('button[data-step="hairStyle"][data-d="1"]').click();
      document.querySelector('button[data-act="cancel"]').click(); await new Promise((res) => setTimeout(res, 300));
      return { ...o, closed: !__wl.creator.isOpen, menu: !document.getElementById('menu').classList.contains('hidden'), same: JSON.stringify(__wl.save.look) === before, savedHead: __wl.save.look.hairStyle };
    });
    check(r.open && r.name === 'Wren Marlowe' && r.head === r.savedHead && r.closed && r.menu && r.same, `the creator opens from the menu with your look and name, and Cancel changes nothing (${JSON.stringify(r)})`);
  }
  // Bare hands take the colour of the face above them (D-065): the farmhand's forearms under a dark face and a fair one.
  {
    const r = await page2.evaluate(() => {
      const make = (head, skin = 0) => __wl.people.makePerson(__wl.people.validLook({ set: 'm', outfit: 'farmer', head, skin }));
      const lum = (p) => { const c = p.skinColour; return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
      const dark = make('curly'), fair = make('elder'), darker = make('elder', -3), hasMask = !!dark.body.material.userData.own;
      return { hasMask, dark: +lum(dark).toFixed(3), fair: +lum(fair).toFixed(3), darker: +lum(darker).toFixed(3), gloved: !__wl.people.makePerson(__wl.people.validLook({ set: 'm', outfit: 'mechanic', head: 'curly' })).body.material.userData.own };
    });
    check(r.hasMask && r.dark < r.fair * 0.8 && r.darker < r.fair && r.gloved, `bare hands are coloured to match the face (forearm colour under a dark face ${r.dark}, a fair one ${r.fair}, a darker shade ${r.darker}; gloved outfits untouched: ${r.gloved})`);
  }
  const back = await page2.evaluate(() => ({ area: __wl.area.id, feet: __wl.player.feet(), visit: __wl.save.launches, townBodies: __wl.save.bodies.town?.some((b) => b.thrown) }));
  check(box.includes(`visit ${visitWas + 1}`) && /Save found/.test(box) && back.area === 'pub', `save survives closing the page (visit ${back.visit} after visit ${visitWas}, in ${back.area})`);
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
  // Rule (D-036): no flicker. Two surfaces drawn in the same place, facing the same way, fight over which shows
  // (the chimney through the upstairs floor did). Any pair of solid faces facing the same way and within 8 mm of each
  // other where they overlap by more than 20 x 20 cm fails (D-052). Decals, glass and water are drawn on top on purpose and are left out, and so are
  // faces nobody can see (pressed against another solid, or undersides on the ground). Smaller overlaps (joints in
  // furniture and crates, a few cm2 each) are listed by the same function, an open item in DECISIONS.md.
  const flicker = () => page2.evaluate(() => {
    const T = __wl.THREE, faces = new Map(), out = [];
    const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), N = new T.Vector3(), U = new T.Vector3(), V = new T.Vector3();
    __wl.area.group.updateMatrixWorld(true);
    __wl.area.group.traverse((o) => {
      if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || !o.visible) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      const g = o.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count;
      const groups = g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
      for (const gr of groups) {
        const m = mats[gr.materialIndex] || mats[0];
        if (!m || m.transparent || m.polygonOffset || m.isShaderMaterial || m.userData.backdrop || m.depthWrite === false || m.alphaTest > 0 || !m.visible) continue;
        for (let i = gr.start; i < gr.start + gr.count; i += 3) {
          A.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(o.matrixWorld);
          B.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(o.matrixWorld);
          C.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(o.matrixWorld);
          N.subVectors(B, A).cross(V.subVectors(C, A)); const area2 = N.length(); if (area2 < 0.004) continue; N.divideScalar(area2);
          if (N.y < -0.9 && (A.y + B.y + C.y) / 3 < 0.1) continue;            // undersides resting on the ground: never seen
          const nk = [Math.round(N.x * 25), Math.round(N.y * 25), Math.round(N.z * 25)].join(','), d = N.dot(A);
          const key = nk + '|' + Math.round(d / 0.004);
          if (!faces.has(key)) faces.set(key, []);
          faces.get(key).push({ pts: [A.clone(), B.clone(), C.clone()], n: N.clone(), id: o.uuid + ':' + gr.materialIndex, name: (o.name ? o.name + ':' : '') + (m.map?.image?.src?.split('/').pop() || m.map?.image?.width && 'painted' || '#' + m.color.getHexString()) });
        }
      }
    });
    // 2D overlap area of two triangles in their shared plane (one clipped by the other)
    const clip = (poly, a, b) => { const res = [], side = (q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]);
      for (let i = 0; i < poly.length; i++) { const P = poly[i], Q = poly[(i + 1) % poly.length], sp = side(P), sq = side(Q);
        if (sp >= 0) res.push(P); if ((sp >= 0) !== (sq >= 0)) { const t = sp / (sp - sq); res.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } } return res; };
    const areaOf = (poly) => { let s = 0; for (let i = 0; i < poly.length; i++) { const P = poly[i], Q = poly[(i + 1) % poly.length]; s += P[0] * Q[1] - Q[0] * P[1]; } return Math.abs(s) / 2; };
    const ccw = (t) => (areaOf(t) && ((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0])) < 0 ? [t[0], t[2], t[1]] : t);
    // A face pressed flat against another solid's face (the back of a board against a wall) can't be seen: left out.
    const covered = (f) => {
      const nk = [Math.round(-f.n.x * 25), Math.round(-f.n.y * 25), Math.round(-f.n.z * 25)].join(','), d = -f.n.dot(f.pts[0]);
      const c = [f.pts[0], f.pts[1], f.pts[2]].reduce((s, q) => s.add(q), new T.Vector3()).divideScalar(3);
      for (const dk of [Math.round(d / 0.004) - 1, Math.round(d / 0.004), Math.round(d / 0.004) + 1]) for (const g of faces.get(nk + '|' + dk) || []) {
        const e0 = new T.Vector3(), e1 = new T.Vector3(), w = new T.Vector3();   // is the face's middle inside the facing triangle?
        const [a, b, cc] = g.pts; e0.subVectors(b, a); e1.subVectors(cc, a); w.subVectors(c, a);
        const d00 = e0.dot(e0), d01 = e0.dot(e1), d11 = e1.dot(e1), d20 = w.dot(e0), d21 = w.dot(e1), den = d00 * d11 - d01 * d01;
        const v = (d11 * d20 - d01 * d21) / den, u = (d00 * d21 - d01 * d20) / den;
        if (v >= -0.01 && u >= -0.01 && u + v <= 1.01) return true;
      }
      return false;
    };
    for (const [key, list] of faces) {
      const [nk, dk] = key.split('|'), others = [...list, ...(faces.get(nk + '|' + (+dk + 1)) || [])].filter((f) => !covered(f));
      if (others.length < 2) continue;
      const n = list[0].n; U.set(1, 0, 0); if (Math.abs(n.x) > 0.9) U.set(0, 1, 0); U.cross(n).normalize(); V.crossVectors(n, U);
      const flat = others.map((f) => { const t = f.pts.map((q) => [q.dot(U), q.dot(V)]); return { ...f, t: ccw(t), lo: [Math.min(...t.map((q) => q[0])), Math.min(...t.map((q) => q[1]))], hi: [Math.max(...t.map((q) => q[0])), Math.max(...t.map((q) => q[1]))] }; });
      flat.sort((a, b) => a.lo[0] - b.lo[0]);
      for (let i = 0; i < flat.length && out.length < 400; i++) for (let j = i + 1; j < flat.length && flat[j].lo[0] < flat[i].hi[0]; j++) {
        const a = flat[i], b = flat[j];
        if (a.lo[1] >= b.hi[1] || b.lo[1] >= a.hi[1]) continue;
        let poly = a.t; for (let k = 0; k < 3 && poly.length; k++) poly = clip(poly, b.t[k], b.t[(k + 1) % 3]);
        const ov = poly.length > 2 ? areaOf(poly) : 0;
        if (ov <= 0.04) continue;
        // Really in the same place: nearly the same direction, and within 8 mm of each other where they overlap.
        // (The plane groups alone let two gently tilted faces far apart match: the ground and the land under it, D-052.)
        if (a.n.dot(b.n) < 0.999) continue;
        const cx = poly.reduce((s2, q) => s2 + q[0], 0) / poly.length, cy = poly.reduce((s2, q) => s2 + q[1], 0) / poly.length;
        const P = new T.Vector3().addScaledVector(U, cx).addScaledVector(V, cy);
        const lift = (f) => (f.n.dot(f.pts[0]) - f.n.dot(P)) / f.n.dot(n);
        if (Math.abs(lift(a) - lift(b)) > 0.008) continue;
        out.push({ cm2: Math.round(ov * 1e4), at: a.pts[0].toArray().map((v) => +v.toFixed(2)), what: [a.name, b.name].join(' / '),
          c: P.clone().addScaledVector(n, lift(a)).toArray().map((v) => +v.toFixed(2)), n: a.n.toArray().map((v) => +v.toFixed(2)) });
      }
    }
    out.sort((a, b) => b.cm2 - a.cm2);
    return out;
  });
  // Flicker known on Dec 16 (trim boards flush with walls on the houses and store, slabs under the tidal plant) is
  // listed in tools/flicker-known.json and is to be fixed; anything not on it fails. FLICKER_UPDATE=1 rewrites the list.
  const knownFile = 'tools/flicker-known.json', known = fs.existsSync(knownFile) ? JSON.parse(fs.readFileSync(knownFile, 'utf8')) : {};
  const fkey = (h) => h.what + '@' + h.at.map((v) => Math.round(v * 2) / 2).join(',');
  const newFlicker = (place, hits) => {
    if (process.env.FLICKER_UPDATE) { known[place] = [...new Set(hits.map(fkey))].sort(); fs.writeFileSync(knownFile, JSON.stringify(known, null, 1)); return []; }
    const k = new Set(known[place] || []); return hits.filter((h) => !k.has(fkey(h)));
  };
  // Art rules with numbers (D-035, docs/RULES.md): same sharpness, colours and wear, cost limits.
  const artRules = () => page2.evaluate(() => {
    const T = __wl.THREE, A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), mats = new Map(), big = [];
    __wl.area.group.updateMatrixWorld(true);
    __wl.area.group.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const ms = Array.isArray(o.material) ? o.material : [o.material], g = o.geometry, p = g.attributes.position, uv = g.attributes.uv, ix = g.index, n = ix ? ix.count : p.count;
      for (const gr of (g.groups.length ? g.groups : [{ start: 0, count: n, materialIndex: 0 }])) {
        const m = ms[gr.materialIndex] || ms[0]; if (!m) continue;
        const img = m.map?.image, custom = m.isShaderMaterial || (m.onBeforeCompile && String(m.onBeforeCompile).length > 40);
        if (img && !custom && (img.width > 1024 || img.height > 1536)) big.push(`${img.src?.split('/').pop() || 'painted'} ${img.width}x${img.height}`);   // (the ground's paint map is data, not a picture)
        if (custom || m.isMeshBasicMaterial || m.userData.backdrop || m.transparent || m.alphaTest > 0 || o.isSkinnedMesh) continue;
        if (!mats.has(m.uuid)) mats.set(m.uuid, { name: img?.src?.split('/').pop() || (img ? `${o.name || o.parent?.name || 'painted'} (${img.width} px)` : '#' + m.color.getHexString()), m, img, d: [], area: 0 });
        const r = mats.get(m.uuid);
        for (let i = gr.start; i < gr.start + gr.count; i += 3) {
          const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
          A.fromBufferAttribute(p, a).applyMatrix4(o.matrixWorld); B.fromBufferAttribute(p, b).applyMatrix4(o.matrixWorld); C.fromBufferAttribute(p, c).applyMatrix4(o.matrixWorld);
          const wa = B.clone().sub(A).cross(C.clone().sub(A)).length() / 2; if (wa < 0.01) continue;
          r.area += wa;
          if (uv && img) { const rx = m.map.repeat.x * img.width, ry = m.map.repeat.y * img.height;
            const ta = Math.abs((uv.getX(b) - uv.getX(a)) * (uv.getY(c) - uv.getY(a)) - (uv.getX(c) - uv.getX(a)) * (uv.getY(b) - uv.getY(a))) * rx * ry / 2;
            if (ta > 0) r.d.push([Math.sqrt(ta / wa), wa]); }
        }
      }
    });
    const blurry = [], loud = [];
    for (const r of mats.values()) {
      if (r.img && r.area >= 1 && r.d.length) {        // sharpness: the texels per metre most of the surface gets
        r.d.sort((x, y) => x[0] - y[0]); const tot = r.d.reduce((s, x) => s + x[1], 0); let acc = 0, med = 0;
        for (const [d, w] of r.d) { acc += w; if (acc >= tot / 2) { med = d; break; } }
        if (med < 120) blurry.push(`${r.name} ${Math.round(med)} px/m over ${r.area.toFixed(0)} m2`);
      }
      if (!r.img && r.area >= 0.05) { const hsl = r.m.color.getHSL({}); if (hsl.s > 0.55 || hsl.l < 0.06 || hsl.l > 0.94) loud.push(`${r.name} over ${r.area.toFixed(2)} m2`); }
      if (r.img && Math.max(r.m.color.r, r.m.color.g, r.m.color.b) > 1.35) loud.push(`${r.name} tinted ${r.m.color.getHexString()} (washed out)`);
    }
    __wl.renderer.render(__wl.area.group.parent, __wl.camera);
    const info = __wl.renderer.info.render;
    return { blurry, loud, big: [...new Set(big)], calls: info.calls, tris: info.triangles };
  });
  const LIMITS = { town: { calls: 300, tris: 500000 }, pub: { calls: 200, tris: 300000 }, store: { calls: 200, tris: 300000 }, 'house-0': { calls: 200, tris: 300000 } };
  const checkArt = async (place) => {
    const r = await artRules(), L = LIMITS[place];
    check(r.blurry.length === 0, `same sharpness in the ${place}: every textured surface gets at least 120 texels a metre${r.blurry.length ? ': ' + r.blurry.join('; ') : ''}`);
    check(r.loud.length === 0, `colours and wear in the ${place}: no loud or washed-out colour${r.loud.length ? ': ' + r.loud.join('; ') : ''}`);
    check(r.big.length === 0 && r.calls <= L.calls && r.tris <= L.tris, `cost limits in the ${place}: ${r.calls} draws (max ${L.calls}), ${r.tris} triangles (max ${L.tris}), pictures at most 1024 wide${r.big.length ? ': too big ' + r.big.join(', ') : ''}`);
  };
  const memory = () => page2.evaluate(() => __wl.renderer.info.memory.geometries);
  await page2.keyboard.press('Enter'); await page2.waitForTimeout(2500);     // start playing from the save, in the pub
  const flatPub = await flatFaces();
  // Art rule: no two solid things overlap (a tree through a lamp post, a log through a trunk).
  const overlapsPub = await page2.evaluate(() => __wl.area.overlaps());
  check(overlapsPub.length === 0, `nothing solid overlaps in the pub${overlapsPub.length ? ': ' + overlapsPub.slice(0, 3).join('; ') : ''}`);
  check(flatPub.area <= 0.1, `no flat untextured surface in the pub (biggest untextured face ${JSON.stringify(flatPub)})`);
  await checkArt('pub');
  const flickPub = newFlicker('pub', await flicker());
  check(flickPub.length === 0, `no new flicker in the pub (two surfaces in the same place)${flickPub.length ? ': ' + JSON.stringify(flickPub.slice(0, 4)) : ''}`);
  await page2.evaluate(() => __wl.go('town')); await page2.waitForTimeout(3000);
  // (For the record, since how fast this machine draws decides how much the game gets done in a check's waits.)
  { const fps = await page2.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(), f = () => { if (++n > 12) res(12000 / (performance.now() - t0)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    console.log(`note the test machine is drawing ${fps.toFixed(1)} frames a second in town today`); }
  const flatTown = await flatFaces();
  const overlapsTown = await page2.evaluate(() => __wl.area.overlaps());
  check(overlapsTown.length === 0, `nothing solid overlaps in the town${overlapsTown.length ? ': ' + overlapsTown.slice(0, 3).join('; ') : ''}`);
  check(flatTown.area <= 0.1, `no flat untextured surface in the town (biggest untextured face ${JSON.stringify(flatTown)})`);
  await checkArt('town');
  const flickTown = newFlicker('town', await flicker());
  check(flickTown.length === 0, `no new flicker in the town (two surfaces in the same place)${flickTown.length ? ': ' + JSON.stringify(flickTown.slice(0, 4)) : ''}`);
  // The pamphlets quest's places (Story tab): every named landmark stands on solid ground, and Lottie, at the pub's
  // handcart or its door, can see Faye's table (the story makes her a witness only if she can).
  const lm = await page2.evaluate(() => { const a = __wl.area, L = a.landmarks || {}, t = L.faye_table?.pos;
    const eye = (p) => [p[0], p[1] + 1.6, p[2]], at = t && [t[0], 0.9, t[2]];
    const door = a.doors.find((d) => d.to === 'pub');
    return { names: Object.keys(L), cart: !!(t && L.pub_handcart && a.lineOfSight(eye(L.pub_handcart.pos), at)),
      door: !!(t && door && a.lineOfSight([door.pos.x, 1.6, door.pos.z], at)) }; });
  check(['faye_table', 'faye_chair', 'bench_by_betty', 'pub_handcart', 'chopping_block', 'quay_bench'].every((n) => lm.names.includes(n)), `the quest's places are all in the town (${lm.names.join(', ')})`);
  check(lm.cart && lm.door, `Lottie can see Faye's table from the pub's handcart and its door (cart: ${lm.cart}, door: ${lm.door})`);
  // Trade signs (D-056): every building in src/models/trade-signs.json that has been built shows its sign in town,
  // and every trade sign in the atlas belongs to a building, so no shop goes up without one.
  {
    const T = JSON.parse(fs.readFileSync('src/models/trade-signs.json', 'utf8')).buildings;
    const placed = await page2.evaluate(() => [...__wl.area.signs]);
    const built = T.filter((t) => fs.existsSync(t.model)), waiting = T.filter((t) => !fs.existsSync(t.model));
    const missing = built.filter((t) => !placed.includes(t.sign)).map((t) => `${t.building} (${t.sign})`);
    const atlas = JSON.parse(fs.readFileSync('src/models/atlas.json', 'utf8')).rects;
    const homeless = Object.keys(atlas).filter((n) => n.startsWith('sign_') && !T.some((t) => t.sign === n));
    check(missing.length === 0 && homeless.length === 0, `every built shop shows its sign (${built.map((t) => t.building).join(', ')}; waiting for their buildings: ${waiting.map((t) => t.building.split(' (')[0]).join(', ')})${missing.length ? '; missing: ' + missing.join(', ') : ''}${homeless.length ? '; signs with no building in trade-signs.json: ' + homeless.join(', ') : ''}`);
  }
  // Phase 1 step 1: the store's and a house's insides. Each opens from its door in town, matches the rules every
  // place keeps, has every spot on its own floor, and its door leads back out to the street.
  for (const place of ['store', 'house-0']) {
    const d = await page2.evaluate((p) => { const d = __wl.area.doors.find((x) => x.to === p); return d && { spawn: d.spawn }; }, place);
    check(!!d, `the town has a door into the ${place}`);
    if (!d) continue;
    await page2.evaluate(([p, sp]) => __wl.go(p, sp), [place, d.spawn]); await page2.waitForTimeout(3000);
    const r = await page2.evaluate(() => { const a = __wl.area, f = __wl.player.feet();
      const off = a.spots.filter((s) => s.type !== 'sleep' && Math.abs(s.approach.y - s.seat.y) > 0.3).map((s) => s.type + '@' + [s.seat.x, s.seat.z].join(','));
      let upstairs = null;
      if (a.id.startsWith('house')) { const from = a.onNav(a.spawn.pos[0], 0, a.spawn.pos[2]), to = a.onNav(0, 2.8, 0), end = a.query.computePath(from, to).path?.at(-1); upstairs = !!end && Math.abs(end.y - 2.8) < 0.4; }
      return { id: a.id, npcs: a.npcs.length, off, upstairs, feet: f.map((v) => +v.toFixed(2)), out: a.doors.find((x) => x.to === 'town')?.spawn };
    });
    // (At 9:00 Amos is at his counter. Odessa and Eli are both out, so their house is empty: the day check sees them at home.)
    check(r.id === place && (r.npcs >= 1 || place.startsWith('house')) && Math.abs(r.feet[1]) < 0.3, `the ${place} loads at its door${place.startsWith('house') ? '' : ' with people inside'} (${JSON.stringify({ npcs: r.npcs, feet: r.feet })})`);
    check(r.off.length === 0, `every ${place} spot is reachable on its own floor (${r.off.join(' ') || 'all are'})`);
    // Electric light (D-058): every inside has bulbs that follow the plant's power, within the light limit.
    const L = await page2.evaluate(() => { const a = __wl.area; let n = 0; a.group.traverse((o) => { if (o.isPointLight) n++; });
      const base = a.lamps.map((l) => l.light.intensity); __wl.power.setPlant(false); for (let i = 0; i < 200; i++) __wl.power.tick(0.05);
      __wl.power.apply(a); const dark = a.lamps.every((l) => l.light.intensity < 0.05); __wl.power.setPlant(true); for (let i = 0; i < 200; i++) __wl.power.tick(0.05); __wl.power.apply(a);
      return { n, lamps: a.lamps.length, lit: base.every((v) => v > 1), dark, back: a.lamps.every((l) => l.light.intensity > 1) }; });
    check(L.lamps >= 1 && L.n <= 4 && L.lit && L.dark && L.back, `the ${place}'s bulbs light it and follow the plant's power, ${L.n} lights in all, at most 4 (${JSON.stringify(L)})`);
    if (r.upstairs !== null) check(r.upstairs, `navigation in the ${place} connects the door to the upper floor by the stairs`);
    const ov = await page2.evaluate(() => __wl.area.overlaps());
    check(ov.length === 0, `nothing solid overlaps in the ${place}${ov.length ? ': ' + ov.slice(0, 3).join('; ') : ''}`);
    const flat = await flatFaces();
    check(flat.area <= 0.1, `no flat untextured surface in the ${place} (biggest untextured face ${JSON.stringify(flat)})`);
    await checkArt(place);
    const fl = newFlicker(place, await flicker());
    check(fl.length === 0, `no new flicker in the ${place}${fl.length ? ': ' + JSON.stringify(fl.slice(0, 4)) : ''}`);
    await page2.evaluate((sp) => __wl.go('town', sp), r.out); await page2.waitForTimeout(3000);
    const back = await page2.evaluate(() => { const f = __wl.player.feet(); return { id: __wl.area.id, y: +f[1].toFixed(2), stuck: __wl.area.overlaps ? 0 : 0 }; });
    check(back.id === 'town' && Math.abs(back.y) < 0.6, `the ${place}'s door leads back out to the street (${JSON.stringify(back)})`);
  }
  // Cost rule: one place on the graphics card at a time. Two more trips through the door must not pile shapes up.
  const trip = async () => { await page2.evaluate(() => __wl.go('pub')); await page2.waitForTimeout(2500); await page2.evaluate(() => __wl.go('town')); await page2.waitForTimeout(2500); };
  await trip(); const geo0 = await memory();          // the count once both places have been drawn
  const later = []; for (let i = 0; i < 3; i++) { await trip(); later.push(await memory()); }
  const geo1 = Math.min(...later);
  // (The count wanders with which people are near enough to be drawn in full: over 34 runs with nothing kept, one
  // reading against another was anywhere from 14 fewer to 16 more. A place that was not freed adds its dozens of
  // shapes on every trip and never gives them back, so the lowest of the three later readings is what is judged:
  // with a leak even that one is dozens up; chance alone does not put all three over the line. Measured with
  // nobody in town on Dec 17 (D-081): 200, 200, 199, 200 over four trips.)
  check(geo1 <= geo0 + 15, `leaving a place frees its shapes from the graphics card (${geo0} before; ${later.join(', ')} after each of three more trips)`);
  // A place that fails to load shows the error screen with a way out, and Try again works.
  await page2.evaluate(() => __wl.go('nowhere')); await page2.waitForTimeout(500);
  const failShown = await page2.evaluate(() => !document.getElementById('failbox').classList.contains('hidden') && document.getElementById('faildetail').textContent.includes('nowhere'));
  await page2.evaluate(() => document.getElementById('btnRetry').click()); await page2.waitForTimeout(3500);
  const recovered = await page2.evaluate(() => document.getElementById('failbox').classList.contains('hidden') && __wl.area?.id === 'town');
  check(failShown && recovered, `a place that fails to load shows the error screen, and Try again recovers (shown: ${failShown}, back in town: ${recovered})`);
  // The house stairs (Dec 16, Matt couldn't get round onto them): walk into the landing at their foot, turn and climb.
  {
    const wait = (ms) => page2.waitForTimeout(ms);
    await page2.evaluate(() => __wl.go('house-0').then(() => __wl.area.populate(0))); await wait(1500);
    // From the room, along the front of the house into the landing at the stairs' foot, then turn and climb.
    const side = await page2.evaluate(() => { const P = __wl.player; P.pos.set(1.6, 0.9, 2.6); P.yaw = -Math.PI / 2; P.pitch = 0; return true; });
    // (Walk until level with the landing, not for a fixed time: on slow headless frames a fixed 550 ms fell short.)
    await page2.keyboard.down('KeyW');
    await page2.waitForFunction(() => __wl.player.pos.x > 3.42, null, { timeout: 6000 }).catch(() => {});   // against the wall: 3.48
    await page2.evaluate(() => { __wl.player.yaw = 0; });
    const up = await page2.waitForFunction(() => __wl.player.feet()[1] > 2.6, null, { timeout: 12000 }).then(() => true, () => false);
    await page2.keyboard.up('KeyW');
    const landing = await page2.evaluate(() => { const W = __wl.area.world, R = __wl.RAPIER;
      const hit = W.intersectionWithShape({ x: 3.25, y: 1.0, z: 2.75 }, { x: 0, y: 0, z: 0, w: 1 }, new R.Capsule(0.5, 0.3), undefined, undefined, __wl.player.collider);
      return !hit; });
    const where = await page2.evaluate(() => { const P = __wl.player; return { at: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(2)), area: __wl.area.id, enabled: P.enabled, safe: P.safe, gone: !!P.gone, sitting: !!P.sitting, menu: __wl.hud.menuOpen(), keys: [...P.keys] }; });
    check(side && up && landing, `in the house you can walk round onto the stairs from the landing at their foot and climb them (up: ${up}, room at the foot: ${landing}, ${JSON.stringify(where)})`);
  }
  // Outfits (D-061): the openings at hips and waists are closed at load, so nobody can be seen through.
  {
    const h = await page2.evaluate(() => __wl.holes());
    const bad = Object.entries(h).filter(([, v]) => v.biggestLeft > 6).map(([k, v]) => `${k} ${v.biggestLeft}`);
    const closed = Object.values(h).reduce((n, v) => n + v.closed, 0);
    check(bad.length === 0 && closed >= 10, `no outfit has an opening left below the collar (${closed} closed at load${bad.length ? '; still open: ' + bad.join(', ') : ''})`);
    // Hems (D-061): the cloth of the coats and aprons hangs from the hips and both thighs.
    const hems = Object.fromEntries(Object.entries(h).map(([k, v]) => [k, v.hem]));
    check(hems.pub_cook > 100 && hems.trader > 100 && hems.dockhand > 50, `coat and apron cloth below the hips follows the hips and both thighs (points changed: ${JSON.stringify(hems)})`);
  }
  // The tidal plant's turbines and pipes are solid (D-061): a ray from over the water toward them stops at the pipe.
  {
    const toi = await page2.evaluate(async () => {
      await __wl.go('town'); await new Promise((r) => setTimeout(r, 1500));
      const R = __wl.RAPIER, hit = __wl.area.world.castRay(new R.Ray({ x: 33, y: 1.0, z: 33 }, { x: -1, y: 0, z: 0 }), 10, true);
      return hit ? +hit.timeOfImpact.toFixed(2) : null;
    });
    check(toi != null && toi < 2.5, `the tidal plant's turbine pipes are solid (a ray from over the water stops ${toi} m in)`);
  }
  // Carrying (D-060): in the pub (emptied of people), pick up a mug from a table, carry it, throw it; pick up another
  // and put it down.
  {
    const wait = (ms) => page2.waitForTimeout(ms);
    const mugs = await page2.evaluate(async () => {
      await __wl.go('pub'); __wl.area.populate(0);
      return __wl.area.dynamics.filter((x) => x.id.startsWith('mug-') && x.body.translation().y > 0.6).slice(0, 3).map((d) => { const t = d.body.translation(); return { id: d.id, x: t.x, z: t.z }; });
    });
    const one = async (m, fn) => {
      await page2.evaluate((m) => __wl.go('pub', { pos: [m.x, 0, m.z + 1.2], yaw: 0 }).then(() => __wl.area.populate(0)), m); await wait(1800);
      return page2.evaluate(fn, m.id);
    };
    const carryThrow = async (id) => {
      const P = __wl.player, d = __wl.area.dynamics.find((x) => x.id === id), w = (ms) => new Promise((r) => setTimeout(r, ms));
      const picked = P.pickUp(d); await w(800);
      const tgt = P.holdTarget(new __wl.THREE.Vector3()), t = d.body.translation(), near = Math.hypot(t.x - tgt.x, t.y - tgt.y, t.z - tgt.z), held = !!P.held;
      P.pitch = 0.3; await w(300);                                                     // aim a little up, over the table
      const before = { ...d.body.translation() }, gone = () => { const t = d.body.translation(); return Math.hypot(t.x - before.x, t.y - before.y, t.z - before.z); };
      P.throwHeld(); for (let k = 0; k < 10 && gone() < 0.5; k++) await w(300);     // slow headless frames: wait on the distance, not the clock
      const after = d.body.translation();
      return { picked, held, near: +near.toFixed(2), flew: +Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z).toFixed(2) };
    };
    // (On slow headless frames a carried mug can snag on the table's edge and be let go: one more try, another mug.)
    let a = await one(mugs[0], carryThrow);
    if (!a.held && mugs[2]) a = { ...(await one(mugs[2], carryThrow)), secondTry: true };
    const b = await one(mugs[1], async (id) => {
      const P = __wl.player, d = __wl.area.dynamics.find((x) => x.id === id), w = (ms) => new Promise((r) => setTimeout(r, ms));
      const again = P.pickUp(d); await w(700); const down = P.putDown(); await w(1500);
      return { again, down, rests: !P.held && Math.abs(d.body.linvel().y) < 0.5 };
    });
    const r = { ...a, ...b };
    check(mugs.length >= 2 && r.picked && r.held && r.near < 0.35 && r.flew > 0.5 && r.again && r.down && r.rests, `you can pick up a mug, carry it in front of you, throw it, and put another down (${JSON.stringify(r)})`);
  }
  // The character sheet (D-063): the same rules for everyone; a tap of E takes a mug into the pack and holding E picks
  // one up in your hands; the mug stays gone after leaving and coming back; dropped, it is back in the world (and
  // stays); Tab shows the pack; carrying too much stops running; the sheet is in the save.
  {
    const rules = await page2.evaluate(() => {
      const C = __wl.Character, P = __wl.player, s = new C(), t = new C({ attributes: { strength: 8 } });
      const hurtLeg = new C(); hurtLeg.hurt(30, 'leftLeg'); hurtLeg.hurt(30, 'leftLeg');
      const npcSheets = __wl.area.npcs.every((n) => n.sheet && n.sheet.maxHealth > 0);
      return { health: s.maxHealth, carry: s.carryLimit, strong: t.carryLimit, skill: s.skills.speech, player: P.sheet.carryLimit,
        legHurt: hurtLeg.isHurt('leftLeg'), slower: +hurtLeg.moveFactor.toFixed(2), npcSheets };
    });
    check(rules.health === 100 && rules.carry === 200 && rules.strong === 230 && rules.skill === 15 && rules.player === 205 /* Strength 4 from the creator, plus the satchel */ && rules.legHurt && rules.slower < 0.8 && rules.npcSheets,
      `one character sheet for everyone: 100 health, 200 lb at 5 Strength, skills from their attribute, a hurt leg slows you (${JSON.stringify(rules)})`);
    const m = await page2.evaluate(async () => {
      await __wl.go('pub'); __wl.area.populate(0); await new Promise((r) => setTimeout(r, 1200));
      const onTables = () => __wl.area.dynamics.filter((x) => x.id.startsWith('mug-') && x.body.translation().y > 0.6 && x.body.translation().y < 1.5);
      // Stand where the mug can be looked at: chairs are solid (D-064), and a place 1.2 m from one mug may be a chair's,
      // or have a chair's back between your eyes and the mug (it depends on your height and on where the mug settled).
      // So each mug is tried from a few sides.
      for (const d of onTables().reverse().map((x) => ({ id: x.id, t: { ...x.body.translation() } }))) {     // going there rebuilds the pub: keep ids and places, not bodies
        const t = d.t;
        for (const [ox, oz] of [[0, 1.2], [0, -1.2], [1.2, 0], [-1.2, 0]]) {
          await __wl.go('pub', { pos: [t.x + ox, 0, t.z + oz], yaw: 0 }); __wl.area.populate(0); await new Promise((r) => setTimeout(r, 1500));
          const c = __wl.camera.position; __wl.player.pitch = -Math.atan2(c.y - t.y, Math.hypot(c.x - t.x, c.z - t.z));
          __wl.player.yaw = Math.atan2(c.x - t.x, c.z - t.z);
          await new Promise((r) => setTimeout(r, 300));
          if (__wl.player.lookAtLoose()?.id === d.id) return { id: d.id, looking: d.id };
        }
      }
      return { id: null };
    });
    await page2.keyboard.down('KeyE'); await page2.waitForTimeout(60); await page2.keyboard.up('KeyE'); await page2.waitForTimeout(300);
    const a = await page2.evaluate((id) => ({ took: __wl.player.sheet.count('mug'), gone: !__wl.area.dynamics.some((d) => d.id === id) }), m.id);
    const hold = await page2.evaluate(async () => {
      const mugs = __wl.area.dynamics.filter((x) => x.id.startsWith('mug-') && x.body.translation().y > 0.6 && x.body.translation().y < 1.5);
      for (const d of mugs.map((x) => ({ id: x.id, t: { ...x.body.translation() } }))) {
        const t = d.t;
        for (const [ox, oz] of [[0, 1.2], [0, -1.2], [1.2, 0], [-1.2, 0]]) {
          await __wl.go('pub', { pos: [t.x + ox, 0, t.z + oz], yaw: 0 }); __wl.area.populate(0); await new Promise((r) => setTimeout(r, 1500));
          const c = __wl.camera.position; __wl.player.pitch = -Math.atan2(c.y - t.y, Math.hypot(c.x - t.x, c.z - t.z));
          __wl.player.yaw = Math.atan2(c.x - t.x, c.z - t.z); await new Promise((r) => setTimeout(r, 300));
          if (__wl.player.lookAtLoose()?.id === d.id) return { looking: d.id };
        }
      }
      return { looking: null };
    });
    // (E is held until the mug is in your hands, as a person holds it, and no longer than four seconds: the game
    // counts 0.35 s of holding, and on this machine a slow frame once made that longer than the 0.7 s this used to
    // hold for, so that the key came up first and the hold was taken for a tap. D-093.)
    await page2.keyboard.down('KeyE'); await page2.waitForFunction(() => !!__wl.player.held, null, { timeout: 4000 }).catch(() => {}); await page2.keyboard.up('KeyE'); await page2.waitForTimeout(200);
    const b = await page2.evaluate(async (id) => {
      const P = __wl.player, inHands = !!P.held; P.putDown(); await new Promise((r) => setTimeout(r, 600));
      __wl.doSave('test'); await __wl.go('town'); await new Promise((r) => setTimeout(r, 800)); await __wl.go('pub'); await new Promise((r) => setTimeout(r, 800));
      const stillGone = !__wl.area.dynamics.some((d) => d.id === id);
      const dropped = P.dropFromPack('mug'); await new Promise((r) => setTimeout(r, 800));
      const back = __wl.area.dynamics.filter((d) => d.dropped === 'mug').length;
      __wl.doSave('test'); await __wl.go('town'); await new Promise((r) => setTimeout(r, 800)); await __wl.go('pub'); await new Promise((r) => setTimeout(r, 800));
      const stays = __wl.area.dynamics.filter((d) => d.dropped === 'mug').length;
      return { inHands, stillGone, dropped, back, stays, count: P.sheet.count('mug') };
    }, m.id);
    await page2.keyboard.press('Tab'); await page2.waitForTimeout(300);
    // (The Pack opens at its Weapons, D-141: Bandages are two pages on.)
    const tab = await page2.evaluate(() => { const open = __wl.pack.open; document.querySelector('#packbody [data-sect="food"]')?.click(); return { open, shows: document.getElementById('packbody').textContent.includes('Bandage') }; });
    await page2.keyboard.press('Tab'); await page2.waitForTimeout(200);
    const shut = await page2.evaluate(() => !__wl.pack.open);
    await page2.evaluate(() => { __wl.player.sheet.add('jug', 100); });
    await page2.keyboard.down('ShiftLeft'); await page2.keyboard.down('KeyW'); await page2.waitForTimeout(500);
    const heavy = await page2.evaluate(() => ({ over: __wl.player.sheet.overloaded, running: __wl.player.running, f: +__wl.player.sheet.moveFactor.toFixed(2) }));
    await page2.keyboard.up('KeyW'); await page2.keyboard.up('ShiftLeft');
    const saved = await page2.evaluate(() => { __wl.player.sheet.remove('jug', 100); __wl.doSave('test'); return __wl.save.character?.pack?.bandage === 2 && __wl.save.character.attributes.wits === 6; });
    const r = { ...m, ...a, hold: hold.looking, ...b, tab, shut, heavy, saved };
    check(m.looking === m.id && hold.looking && a.took === 1 && a.gone && b.inHands && b.stillGone && b.dropped && b.back === 1 && b.stays === 1 && b.count === 0 && tab.open && tab.shows && shut && heavy.over && !heavy.running && heavy.f < 0.85 && saved,
      `tap E takes a mug into the pack, hold E picks one up; taken stays gone and dropped stays put; Tab shows the pack; too much weight stops running; the sheet is saved (${JSON.stringify(r)})`);
  }
  // Vaulting (D-060): a 0.9 m wall in the street is climbed over with Space; a 2 m wall is not.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      await __wl.go('town', { pos: [3, 0, 6.2], yaw: 0 }); await wait(1500);
      const W = __wl.area.world, R = __wl.RAPIER;
      const low = W.createCollider(R.ColliderDesc.cuboid(1.5, 0.45, 0.15).setTranslation(3, 0.45, 5.4));
      W.step();
      // (Waited for until it is over, not for a count of milliseconds: the test machine's frames vary.)
      const P = __wl.player, before = P.feet(), ok = P.tryVault(), why = P.vaultWhy; for (let t = 0; t < 60 && P.vaulting; t++) await wait(100); await wait(300);
      const after = P.feet();
      W.removeCollider(low, false);
      const high = W.createCollider(R.ColliderDesc.cuboid(1.5, 1.0, 0.15).setTranslation(3, 1.0, after[2] - 1.1)); W.step();
      const refused = !P.tryVault();
      W.removeCollider(high, false);
      return { ok, why, refused, whyHigh: P.vaultWhy, from: +before[2].toFixed(2), to: +after[2].toFixed(2), feetY: +after[1].toFixed(2), done: !P.vaulting };
    });
    check(r.ok && r.done && r.to < 5.0 && Math.abs(r.feetY) < 0.4 && r.refused, `Space climbs over a 0.9 m wall and lands on the far side, and a 2 m wall is not climbed (${JSON.stringify(r)})`);
  }
  // The solid rule (D-064; Matt, Dec 16: "anything that you couldn't just walk through in real life is unable to be
  // walked through in the game"): in every place, nothing that is drawn and stands still has room for the player's
  // body inside it (src/solidcheck.js). And a house's porch: the step is a real step up to the door, and from the
  // side the deck stops you.
  {
    const found = await page2.evaluate(async () => {
      const out = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const id of ['town', 'pub', 'store', 'house-0']) {
        await __wl.go(id); __wl.area.populate(0); await wait(500);
        out[id] = (await __wl.solid()).map((f) => `${f.name} at (${f.where}), ${f.points} points, for one (${f.at})`);
      }
      return out;
    });
    const bad = Object.entries(found).flatMap(([id, list]) => list.map((t) => `${id}: ${t}`));
    check(bad.length === 0, `nothing that is drawn can be walked through, in the town, the pub, the store and the house${bad.length ? ' (' + bad.length + ' things: ' + bad.slice(0, 6).join(' | ') + ')' : ''}`);
    const at = (pos, yaw) => page2.evaluate(async ([pos, yaw]) => { await __wl.go('town', { pos: [pos[0], 0, pos[1]], yaw }); __wl.area.populate(0); await new Promise((r) => setTimeout(r, 1200)); return __wl.area.porches[0]; }, [pos, yaw]);
    const feet = () => page2.evaluate(() => ({ feet: __wl.player.feet().map((v) => +v.toFixed(2)), prompt: document.getElementById('prompt').style.display !== 'none' ? document.getElementById('prompt').textContent : '' }));
    const po = await page2.evaluate(async () => { await __wl.go('town'); return __wl.area.porches[0]; });
    await at(po.foot, po.yaw);
    await page2.keyboard.down('KeyW'); await page2.waitForTimeout(1500); await page2.keyboard.up('KeyW'); await page2.waitForTimeout(300);
    const up = await feet();
    await at(po.beside, po.besideYaw);
    const b0 = await feet();
    await page2.keyboard.down('KeyW'); await page2.waitForTimeout(1200); await page2.keyboard.up('KeyW'); await page2.waitForTimeout(300);
    const b1 = await feet(), moved = Math.hypot(b1.feet[0] - b0.feet[0], b1.feet[2] - b0.feet[2]);
    check(Math.abs(up.feet[1] - po.deck) < 0.06 && /Enter the house/.test(up.prompt) && b1.feet[1] < 0.1 && moved > 0.2 && moved < 0.75,
      `a porch is solid: walking at its step takes you up onto the deck by the door, and walking at its side stops at the deck (${JSON.stringify({ onDeck: up.feet[1], prompt: up.prompt.slice(0, 30), besideY: b1.feet[1], moved: +moved.toFixed(2) })})`);
  }
  // Swimming (D-061): walking off the end of the pier drops you in with a splash and you swim with your eyes above
  // the water; swimming into the pier's ladder climbs you out onto the planks; swimming in to the beach, you walk out.
  {
    const until = (fn, ms) => page2.waitForFunction(fn, null, { timeout: ms * SLACK }).then(() => true, () => false);
    await page2.evaluate(async () => {
      await __wl.go('town', { pos: [-6, 0, 24 + 15.2], yaw: Math.PI }); await new Promise((r) => setTimeout(r, 1200));
      const a = __wl.area; a.splashCount = 0; const s0 = a.splash; a.splash = (...x) => { a.splashCount++; s0(...x); };
    });
    await page2.keyboard.down('KeyW'); const inWater = await until(() => __wl.player.swimming, 15000); await page2.keyboard.up('KeyW');
    await page2.waitForTimeout(1500);
    const a = await page2.evaluate(() => {
      const P = __wl.player, c = __wl.camera.position, s = __wl.area.water.surface(c.x, c.z);
      return { splashes: __wl.area.splashCount, eyesAbove: +(c.y - s).toFixed(2), feet: +P.feet()[1].toFixed(2) };
    });
    await page2.evaluate(() => { const P = __wl.player; P.pos.x = -3.0; P.pos.z = 24 + 14.5; P.yaw = Math.PI / 2; });
    // (Swum into, the ladder is taken hold of; forward held climbs it and takes you over its top: D-110.)
    await page2.keyboard.down('KeyW'); const climbed = await until(() => !__wl.player.swimming && !__wl.player.vaulting && !__wl.player.ladder && __wl.player.grounded, 30000); await page2.keyboard.up('KeyW');
    const b = await page2.evaluate(() => { const f = __wl.player.feet(); return { onPier: Math.abs(f[1]) < 0.15 && f[0] > -8 && f[0] < -4, at: f.map((v) => +v.toFixed(2)) }; });
    // (Off the beach where it is over your head: the solid slope runs out to 24 + 18.2 since D-066.)
    await page2.evaluate(async () => { await __wl.go('town', { pos: [-40, 0, 24 + 20], yaw: 0 }); await new Promise((r) => setTimeout(r, 1500)); });
    const swimsOff = await page2.evaluate(() => __wl.player.swimming);
    await page2.keyboard.down('KeyW'); const walked = await until(() => !__wl.player.swimming && __wl.player.feet()[2] < 24 + 8.6, 60000); await page2.keyboard.up('KeyW');
    const c = await page2.evaluate(() => { const f = __wl.player.feet(); return { beach: f.map((v) => +v.toFixed(2)) }; });
    const r = { inWater, ...a, climbed, ...b, swimsOff, walked, ...c };
    check(inWater && r.splashes >= 1 && r.eyesAbove > 0.02 && r.eyesAbove < 0.4 && climbed && r.onPier && swimsOff && walked && r.beach[1] > -1.7 && r.beach[2] <= 24 + 8.6 /* (rounded to the centimetre; `walked` is the exact test) */,
      `off the end of the pier with a splash, swimming with your eyes above the water, out by the ladder, and walking out onto the beach (${JSON.stringify(r)})`);
  }
  // Floating and sinking (D-061): a crate dropped in the harbor bobs at the surface; anything else sinks to the bottom.
  // Waves near the shore: the water rises and falls unevenly along the quay and the beach, and lies flat out in the harbor.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      await __wl.go('town', { pos: [-12, 0, 22], yaw: Math.PI }); await wait(1500);
      const a = __wl.area, crates = a.dynamics.filter((d) => d.id.startsWith('crate') && !d.placed).slice(-2);
      const home = crates.map((d) => ({ ...d.body.translation() }));
      crates.forEach((d, i) => { d.body.setTranslation({ x: -14 + i * 3, y: 1.5, z: 31 }, true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); });
      crates[1].floats = false;                    // stands in for a bottle or a tin: it sinks
      for (let k = 0; k < 50 && crates[1].body.translation().y > a.water.level - 3.5; k++) await wait(400);
      await wait(1500);
      const surf = a.water.surface(-14, 31), y0 = crates[0].body.translation().y, y1 = crates[1].body.translation().y;
      crates.forEach((d, i) => { d.body.setTranslation(home[i], true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); d.floats = undefined; d.wet = false; });
      const S = a.water.surface, quay = [], open = [];
      for (let k = 0; k < 6; k++) { for (let x = -20; x <= 12; x += 2) quay.push(S(x, 24.3)); open.push(S(-10, 52)); await wait(400); }
      const spread = (v) => Math.max(...v) - Math.min(...v);
      return { float: +(y0 - surf).toFixed(2), sank: +(y1 - surf).toFixed(2), quayRange: +spread(quay).toFixed(3), openRange: +spread(open).toFixed(3) };
    });
    check(Math.abs(r.float) < 0.35 && r.sank < -3 && r.quayRange > 0.1 && r.openRange < 0.12,
      `a crate floats in the harbor and other things sink; waves run in unevenly along the shore (${JSON.stringify(r)})`);
  }
  // Swinging (D-060): the town's signs, banners and lanterns hang live and sway in the wind; walking into the Cult's
  // banner swings it; the pub's bulbs swing on their cords when knocked.
  {
    const r0 = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      await __wl.go('town'); await wait(3000);
      const S = __wl.area.swingers, names = S.map((s) => s.obj.name), moving = S.filter((s) => s.a.some((v) => Math.abs(v) > 0.002)).length;
      const banner = S.find((s) => s.obj.name === 'banner_hang'), before = Math.abs(banner.w[0]) + Math.abs(banner.a[0]);
      return { S: S.length, names, moving, before, c: [banner.center.x, banner.center.z] };
    });
    // Walk into the banner: start 1.4 m away (across the square from its post), facing it, and hold W.
    const [cx, cz] = r0.c, sx = cx + 1.4, sz = cz + 0.5, yaw = Math.atan2(-(cx - sx), -(cz - sz));
    await page2.evaluate(([p, y]) => __wl.go('town', { pos: p, yaw: y }), [[sx, 0, sz], yaw]); await page2.waitForTimeout(1500);
    await page2.evaluate(() => { const b = __wl.area.swingers.find((s) => s.obj.name === 'banner_hang'); b.cool = 0; b.hit = 0; const u = b.update.bind(b); b.kick0 = b.kick; b.kick = (...a) => { b.hit++; b.kick0(...a); }; });
    await page2.keyboard.down('KeyW'); await page2.waitForTimeout(900); await page2.keyboard.up('KeyW');
    const r = await page2.evaluate(async (r0) => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const kicked = __wl.area.swingers.find((s) => s.obj.name === 'banner_hang').hit > 0;
      const S = { length: r0.S }, names = r0.names, moving = r0.moving, before = r0.before;
      await __wl.go('pub'); await wait(1500);
      const bulbs = __wl.area.swingers.filter((s) => s.obj.name === 'bulb_hang'); bulbs[0].kick(2, 0); await wait(400);
      const light = bulbs[0].obj.children.find((o) => o.isPointLight), lw = light.getWorldPosition(new __wl.THREE.Vector3());
      return { count: S.length, kinds: [...new Set(names)], moving, kicked, before: +before.toFixed(3), bulbs: bulbs.length, bulbSwings: Math.abs(bulbs[0].a[0]) + Math.abs(bulbs[0].a[1]) > 0.01, lightMoves: Math.abs(lw.x - bulbs[0].obj.position.x) + Math.abs(lw.z - bulbs[0].obj.position.z) > 0.005 };
    }, r0);
    check(r.count >= 8 && r.kinds.includes('sign_hang') && r.kinds.includes('banner_hang') && r.kinds.includes('lantern_hang') && r.moving >= 4 && r.kicked && r.bulbs === 3 && r.bulbSwings && r.lightMoves,
      `signs, banners and lanterns sway in the wind and swing when walked into; the pub's bulbs swing with their light (${JSON.stringify(r)})`);
  }
  // Your own body (D-066; Matt, Dec 16): made from your look, seen from its own eyes. The head is not drawn; the
  // hands are out of view until they are busy (or the menu says always); F raises them; they hold what you carry;
  // they shove and reach; looking down your feet are below you; you can sit where the townsfolk sit; swimming, the
  // strokes leave rings; and with Real shadows on the whole body, head included, casts its shadow.
  {
    const wait = (ms) => page2.waitForTimeout(ms);
    const until = (fn, ms, arg) => page2.waitForFunction(fn, arg, { timeout: ms * SLACK }).then(() => true, () => false);
    await page2.evaluate(async () => { await __wl.go('town', { pos: [0.5, 0, 9], yaw: 0 }); __wl.area.populate(0); __wl.player.pitch = 0; });
    await wait(900);
    const seen = (h) => h.z < 1 && Math.abs(h.x) < 1 && h.y > -1.25 && h.y < 1;        // the wrist on the screen (the fingers are above it)
    const hands = () => page2.evaluate(() => __wl.body.hands(__wl.camera));
    const made = await page2.evaluate(() => {
      const b = __wl.body, P = __wl.player, c = __wl.camera.position, f = P.feet();
      return { outfit: b.person.look?.outfit ?? b.look.outfit, saved: __wl.save.look.outfit, eyeAt: +(c.y - f[1]).toFixed(3), eyeHeight: +b.eyeHeight.toFixed(3),
        head: b.headParts.length, headDrawn: b.headParts.some((h) => h.mesh.visible && h.mesh.material.colorWrite !== false), inScene: !!b.person.obj.parent && b.person.obj.visible };
    });
    const rest = await hands();
    await page2.evaluate(() => { const s = document.getElementById('setArms'); s.value = 'always'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(700);
    const always = await hands();
    await page2.evaluate(() => { const s = document.getElementById('setArms'); s.value = 'busy'; s.dispatchEvent(new Event('change', { bubbles: true })); }); await wait(900);
    const hidden = await hands();
    await page2.keyboard.press('KeyF'); await wait(700); const fists = await hands();
    await page2.keyboard.press('KeyF'); await wait(900); const lowered = await hands();
    check(made.inScene && made.outfit === made.saved && Math.abs(made.eyeAt - made.eyeHeight) < 0.03 && made.head >= 1 && !made.headDrawn
      && rest.l.busy === 0 && rest.r.busy === 0 && !seen(rest.l) && !seen(rest.r) && always.l.busy > 0.9 && always.r.busy > 0.9 && seen(always.l) && seen(always.r)
      && hidden.l.busy < 0.05 && fists.l.busy > 0.9 && fists.r.busy > 0.9 && seen(fists.l) && seen(fists.r) && fists.l.y > always.l.y && lowered.r.busy < 0.05,
      `your own body: made from your look, eyes at its eye height, head not drawn; hands out of view until the menu says always or F raises them (${JSON.stringify({ ...made, rest: [rest.l.y, rest.r.y], always: [always.l.y, always.r.y], fists: [fists.l.y, fists.r.y] })})`);

    // Carrying: the right hand is at a mug, both hands at a crate's sides; a shove and a reach use the arms.
    const carry = await page2.evaluate(async () => {
      const P = __wl.player, a = __wl.area, c = __wl.camera.position, w = (ms) => new Promise((r) => setTimeout(r, ms)), b = __wl.body;
      const gap = (h, d, side) => { const t = d.body.translation(); return +Math.hypot(h.at[0] - t.x, h.at[1] - t.y, h.at[2] - t.z).toFixed(2) - (side ? d.half[0] : 0); };
      const mug = a.drop('mug', [c.x, c.y - 0.3, c.z - 0.9]); P.pickUp(mug); await w(1000);
      let h = b.hands(__wl.camera); const m = { busy: h.r.busy, left: h.l.busy, gap: gap(h.r, mug), y: h.r.y };
      P.throwHeld(); await w(120); const thrown = b.act?.kind; await w(700);
      const crate = a.crate('body-test', [c.x, c.y - 0.3, c.z - 1.0], 0.5); P.pickUp(crate); await w(1100);
      h = b.hands(__wl.camera); const k = { l: h.l.busy, r: h.r.busy, gapL: +gap(h.l, crate, true).toFixed(2), gapR: +gap(h.r, crate, true).toFixed(2), apart: +Math.hypot(h.l.at[0] - h.r.at[0], h.l.at[2] - h.r.at[2]).toFixed(2) };
      P.putDown(); await w(500);
      P.shove(); await w(130); h = b.hands(__wl.camera); const shove = { kind: b.act?.kind, l: h.l.busy, r: h.r.busy };
      await w(700);
      return { m, thrown, k, shove };
    });
    check(carry.m.busy > 0.9 && carry.m.left < 0.1 && carry.m.gap < 0.2 && carry.thrown === 'throw' && carry.k.l > 0.9 && carry.k.r > 0.9 && carry.k.gapL < 0.2 && carry.k.gapR < 0.2 && carry.k.apart > 0.45
      && carry.shove.kind === 'shove' && carry.shove.l > 0.3 && carry.shove.r > 0.3,
      `your hands hold what you carry (one at a mug, one on each side of a crate), follow a throw through, and shove (${JSON.stringify(carry)})`);

    // The jointed hands (D-067; Matt, Dec 16: "the hands need to be working"): your body has a hand with fingers that
    // bend on each wrist in place of the outfit's drawn one, in the outfit's glove colour or your skin's; F closes
    // them into fists; carrying a mug the fingers are round it.
    {
      const reach = () => page2.evaluate(() => {
        const b = __wl.body, V = __wl.THREE.Vector3, out = {};
        for (const s of ['l', 'r']) { const h = b.arm[s].jointed; out[s] = +(h.bones.index_03.getWorldPosition(new V()).distanceTo(h.root.getWorldPosition(new V())) / b.arm[s].size).toFixed(3); }
        return out;            // the index finger's last joint from the wrist, in metres at the hand's own size
      });
      const made = await page2.evaluate(() => {
        const b = __wl.body, T = __wl.THREE, body = b.person.body, own = body.geometry, orig = body.userData.lods[0], bones = body.skeleton.bones, m = new T.Matrix4();
        let left = 0;
        for (const s of ['l', 'r']) {
          const hi = bones.findIndex((x) => x.name === 'hand_' + s), li = bones.findIndex((x) => x.name === 'lowerarm_' + s);
          const H = new T.Vector3().setFromMatrixPosition(m.copy(body.skeleton.boneInverses[hi]).invert()), E = new T.Vector3().setFromMatrixPosition(m.copy(body.skeleton.boneInverses[li]).invert());
          const al = H.clone().sub(E).normalize(), p = new T.Vector3(), si = orig.attributes.skinIndex, sw = orig.attributes.skinWeight;
          for (const i of new Set(own.index.array)) {
            let w = 0; for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === hi) w += sw.getComponent(i, k);
            if (w > 0.1 && p.fromBufferAttribute(own.attributes.position, i).sub(H).dot(al) > 0.035) left++;
          }
        }
        const colour = (s) => { const c = b.arm[s].jointed.mesh.geometry.attributes.color, a = [0, 0, 0]; for (let i = 0; i < c.count; i++) { a[0] += c.getX(i); a[1] += c.getY(i); a[2] += c.getZ(i); } return a.map((v) => v / c.count); };
        const fit = __wl.handsFit(b.look.outfit), glove = b.person.skinColour;
        const near = (a, t) => a.every((v, k) => v > t[k] * 0.8 && v < t[k] * 1.1);
        return { both: !!(b.arm.l.jointed && b.arm.r.jointed), triangles: b.arm.r.jointed.mesh.geometry.index.count / 3, joints: b.arm.r.jointed.mesh.skeleton.bones.length,
          cut: orig.index.count - own.index.count, left, mode: fit.mode, skinMatches: near(colour('r'), [glove.r, glove.g, glove.b]) && near(colour('l'), [glove.r, glove.g, glove.b]),
          inScene: !!b.arm.r.jointed.mesh.parent && b.arm.r.jointed.mesh.visible, casts: b.arm.r.jointed.mesh.castShadow };
      });
      const open = await reach();
      await page2.keyboard.press('KeyF'); await wait(800); const fist = await reach();
      await page2.keyboard.press('KeyF'); await wait(800); const again = await reach();
      const mug = await page2.evaluate(async () => {
        const P = __wl.player, a = __wl.area, c = __wl.camera.position, w = (ms) => new Promise((r) => setTimeout(r, ms));
        const d = a.drop('mug', [c.x, c.y - 0.3, c.z - 0.9]); P.pickUp(d); await w(1100);
        const b = __wl.body, V = __wl.THREE.Vector3, h = b.arm.r.jointed, t = d.body.translation();
        const r = { reach: +(h.bones.index_03.getWorldPosition(new V()).distanceTo(h.root.getWorldPosition(new V())) / b.arm.r.size).toFixed(3),
          // the fingertip joints are round the mug: nearer its middle than the wrist is
          tip: +h.bones.middle_03.getWorldPosition(new V()).distanceTo(new V(t.x, t.y, t.z)).toFixed(3), wrist: +h.root.getWorldPosition(new V()).distanceTo(new V(t.x, t.y, t.z)).toFixed(3) };
        P.putDown(); await w(500);
        return r;
      });
      // A gloved outfit (the townsfolk's, for the gear to come): the hands take the glove's colour.
      const gloved = await page2.evaluate(() => {
        const b = __wl.body, mine = b.look, fit = __wl.handsFit('dockhand'), look = __wl.people.validLook({ set: 'm', outfit: 'dockhand', head: 'deckhand' });
        b.make(look);
        const c = b.arm.r.jointed.mesh.geometry.attributes.color, a = [0, 0, 0], g = new __wl.THREE.Color().setRGB(...fit.glove[look.colour], __wl.THREE.SRGBColorSpace); let n = 0;
        for (let i = 0; i < c.count; i++) { a[0] += c.getX(i); a[1] += c.getY(i); a[2] += c.getZ(i); n++; }
        const r = { mode: fit.mode, glove: a.every((v, k) => v / n > [g.r, g.g, g.b][k] * 0.8 && v / n < [g.r, g.g, g.b][k] * 1.1) };
        b.make(mine); __wl.player.setEyeHeight(b.eyeHeight, b.scale);
        return r;
      });
      check(made.both && made.inScene && made.casts && made.triangles > 1000 && made.triangles <= 1700 && made.joints === 17 && made.cut > 100 && made.left === 0 && made.mode === 'bare' && made.skinMatches
        && fist.l < open.l * 0.72 && fist.r < open.r * 0.72 && Math.abs(again.r - open.r) < 0.01 && mug.reach < open.r - 0.008 && mug.tip < mug.wrist && gloved.mode === 'glove' && gloved.glove,
        `your hands have fingers that bend: the outfit's drawn hands are off and jointed ones are on your wrists, in the glove's colour or your skin's; F closes them to fists; they close round a mug (${JSON.stringify({ made, open, fist, again, mug, gloved })})`);
    }

    // Looking down: the body stands back from the camera and your feet are below you, on the screen.
    await page2.evaluate(() => { __wl.player.pitch = -1.45; }); await wait(900);
    const down = await page2.evaluate(() => {
      const b = __wl.body, cam = __wl.camera, V = __wl.THREE.Vector3, P = __wl.player;
      const scr = (n) => { const v = b.bones[n].getWorldPosition(new V()).project(cam); return [+v.x.toFixed(2), +v.y.toFixed(2), v.z < 1]; };
      const neck = b.bones.Head.getWorldPosition(new V()), f = P.forward(new V());
      return { back: +((cam.position.x - neck.x) * -Math.sin(P.yaw) + (cam.position.z - neck.z) * -Math.cos(P.yaw)).toFixed(2), l: scr('ball_l'), r: scr('ball_r'), onGround: +(b.bones.ball_l.getWorldPosition(new V()).y - P.feet()[1]).toFixed(2) };
    });
    await page2.evaluate(() => { __wl.player.pitch = 0; });
    const inView = (s) => s[2] && Math.abs(s[0]) < 1 && Math.abs(s[1]) < 1;
    check(down.back > 0.24 && inView(down.l) && inView(down.r) && Math.abs(down.onGround) < 0.12, `looking down, your body is below you with its feet on the ground and on the screen (${JSON.stringify(down)})`);

    // Sitting: E at a free seat sits you on it (eyes lower, the seat yours), and a move key stands you up again.
    const sat = await page2.evaluate(async () => {
      const w = (ms) => new Promise((r) => setTimeout(r, ms)), P = __wl.player;
      const s = __wl.area.spots.find((x) => x.type === 'sit' && !x.claimedBy);
      // Stand where people step in to it, facing it.
      await __wl.go('town', { pos: [s.approach.x, s.approach.y, s.approach.z], yaw: 0 }); __wl.area.populate(0);
      const t = __wl.area.spots.filter((x) => x.type === 'sit').sort((p, q) => p.seat.distanceTo(P.pos) - q.seat.distanceTo(P.pos))[0];
      P.yaw = Math.atan2(-(t.seat.x - P.pos.x), -(t.seat.z - P.pos.z)); await w(600);
      return { standing: +(__wl.camera.position.y - P.feet()[1]).toFixed(2), near: !!P.seatNear(), prompt: document.getElementById('prompt')?.textContent || '' };
    });
    await page2.keyboard.press('KeyE'); await wait(1200);
    const seated = await page2.evaluate(() => { const P = __wl.player, st = P.sitting; return { sitting: !!st, claimed: !!st && st.spot.claimedBy === P, eye: st ? +(__wl.camera.position.y - st.spot.approach.y).toFixed(2) : 0, pose: +__wl.body.weights.sit.toFixed(2), prompt: document.getElementById('prompt')?.textContent || '' }; });
    await page2.keyboard.down('KeyW'); await wait(500); await page2.keyboard.up('KeyW'); await wait(300);
    const stood = await page2.evaluate(() => ({ sitting: !!__wl.player.sitting, free: __wl.area.spots.filter((x) => x.type === 'sit').every((x) => x.claimedBy !== __wl.player), eye: +(__wl.camera.position.y - __wl.player.feet()[1]).toFixed(2) }));
    check(sat.near && /Seat: E sit/.test(sat.prompt) && seated.sitting && seated.claimed && seated.eye < sat.standing - 0.3 && seated.eye > 0.8 && seated.pose > 0.9 && /stand up/.test(seated.prompt) && !stood.sitting && stood.free && Math.abs(stood.eye - sat.standing) < 0.1,
      `you can sit on a free seat with E and stand up again by moving (${JSON.stringify({ sat, seated, stood })})`);

    // Swimming: each stroke puts a ring in the water ahead of each hand, and the arms are in the stroke.
    await page2.evaluate(async () => {
      await __wl.go('town', { pos: [-40, 0, 24 + 20], yaw: Math.PI }); await new Promise((r) => setTimeout(r, 1800));
      const s = __wl.area.splashes; s.made = []; const r0 = s.ring.bind(s); s.ring = (x, z, size) => { if (__wl.player.swimming && __wl.player.stroking) s.made.push([x, z, __wl.player.stroke, __wl.player.pos.x, __wl.player.pos.z]); r0(x, z, size); };
    });
    await page2.keyboard.down('KeyW'); await until(() => __wl.area.splashes.made.length >= 4, 20000); const swimHands = await hands(); await page2.keyboard.up('KeyW');
    const swim = await page2.evaluate(() => {
      const P = __wl.player, R = __wl.area.splashes.made, f = [-Math.sin(P.yaw), -Math.cos(P.yaw)];
      const ahead = R.map((r) => +((r[0] - r[3]) * f[0] + (r[1] - r[4]) * f[1]).toFixed(2));
      return { swimming: P.swimming, rings: R.length, at: R.map((r) => +r[2].toFixed(2)), ahead };
    });
    check(swim.swimming && swim.rings >= 4 && swim.rings % 2 === 0 && swim.at.every((t) => t >= 0.28 && t < 0.5) && swim.ahead.every((d) => d > 0.4 && d < 0.9) && swimHands.l.busy > 0.9 && swimHands.r.busy > 0.9,
      `swimming forward, each stroke leaves a ring ahead of each hand as the arms reach (${JSON.stringify(swim)})`);

    // Real shadows: the head (not drawn) still casts its shadow with the rest of you; with them off it is not there.
    const sh = await page2.evaluate(async () => {
      const w = (ms) => new Promise((r) => setTimeout(r, ms)), s = document.getElementById('setShadows'), b = __wl.body, was = s.value;
      await __wl.go('town', { pos: [0.5, 0, 9], yaw: 0 }); __wl.area.populate(0);
      const set = async (v) => { s.value = v; s.dispatchEvent(new Event('change', { bubbles: true })); await w(400); return b.headParts.every((h) => h.mesh.visible && h.mesh.castShadow && h.mesh.material.colorWrite === false) && b.person.body.castShadow; };
      const on = await set('1'), offAll = await set('0'); const off = b.headParts.every((h) => !h.mesh.visible);
      await set(was);
      return { on, off, offAll };
    });
    check(sh.on && sh.off && !sh.offAll, `with Real shadows on, your whole body casts its shadow, the head you can't see included (${JSON.stringify(sh)})`);
  }

  // Sitting (D-060): a person arriving at a chair steps round it into the seat with no jump, sits, and on standing
  // steps back out the same way.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      await __wl.go('pub'); __wl.setTime(19); __wl.area.populate(50); await wait(1500);      // the evening: ordinary patrons are in
      const A = __wl.area, s = A.spots.find((x) => x.type === 'sit' && !x.claimedBy && !x.reserved), n = A.npcs.find((x) => !x.person && (x.state === 'walk' || x.state === 'stroll' || (x.state === 'act' && x.spot?.type !== 'sit' && x.spot?.type !== 'sleep')));
      if (!s || !n) { __wl.setTime(9); return { none: true }; }
      if (n.spot) n.spot.claimedBy = null;
      // (Whatever they were doing where the test found them, at the bar or by the fire, is not what they do in the chair.)
      n.actAnim = null;
      s.claimedBy = n; n.spot = s; n.agent.teleport({ x: s.approach.x, y: s.approach.y, z: s.approach.z }); n.obj.position.copy(s.approach); n.state = 'walk';
      const states = new Set();
      // The fastest they were moved in any one step, by the game's own clock (a jump would be most of a metre in one).
      const track = async (ms) => { let max = 0; const own = n.update; n.update = function (dt, ...a) { const was = n.obj.position.clone(), v = own.call(this, dt, ...a); const d = n.obj.position.distanceTo(was); if (dt > 1e-3 && d > 0.08) max = Math.max(max, d / dt); states.add(n.state); return v; }; await wait(ms); delete n.update; return max; };
      // (Three seconds is enough at full speed; a slow test machine gets two more tries before it is called a failure.)
      const isSeated = () => n.state === 'act' && /Sitting/.test(n.currentName);
      let maxStep = await track(3000);
      for (let i = 0; i < 2 && !isSeated(); i++) maxStep = Math.max(maxStep, await track(3000));
      const seated = isSeated();
      n.timer = 0; const outStep = await track(4000);
      __wl.setTime(9);
      return { seated, maxIn: +maxStep.toFixed(2), maxOut: +outStep.toFixed(2), states: [...states] };
    });
    // (A step round a chair is about 1 m/s; a real jump is 30 cm or more in one frame, 9 m/s or more. Measured on the
    // game's clock since D-120: between drawn frames a slow one was sometimes timed against a short one.)
    check(!r.none && r.seated && r.maxIn < 6 && r.maxOut < 6 && r.states.includes('glide') && r.states.includes('rise'),
      `people step round a chair into the seat and back out with no jumps, never faster than 6 m/s (${JSON.stringify(r)})`);
  }
  // Fighting by the same rules (D-070): the player, a townsperson and the creature at the edge of town all take and
  // give blows by one sum. Played out in the page by tools/fight-check.js with the dice fixed.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./fight-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the fighting check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(r.sum && Object.values(r.sum).every(Boolean), `one sum for every blow: the same numbers give the same blow whoever throws it; Strength hits harder, Agility is harder to hurt, a blow that reaches lands whatever the dice say (D-135), and can land on a limb; the player, a townsperson and the creature have the same sheet (${show(r.sum)})`);
    check(r.dog && r.dog.home < 9 && r.dog.far !== 'watch' && r.dog.near === 'watch' && r.dog.close === 'warn' && r.dog.unhurt && r.dog.menuSafe && r.dog.crowded.state === 'attack' && r.dog.crowded.bit > 3 && /bit you/.test(r.dog.crowded.panel),
      `the wild dog keeps to its patch, watches you from 10 m, warns you off from 5 m without biting, bites when you crowd it, and waits while your menu is open (${show(r.dog)})`);
    check(r.punchDog?.threw && r.punchDog.who && r.punchDog.hit && r.punchDog.took > 2 && r.punchDog.foe && r.dogFlees?.state === 'flee' && r.dogFlees.ran > 3,
      `with fists up your punch lands on the dog in front of you, and badly hurt it runs (${show(r.punchDog)} ${show(r.dogFlees)})`);
    const Kn = r.punchDog?.knocked || {}, Bw = r.punchDog?.bowled || {};
    // (The roll is a quick there-and-back seen in two or three of the test machine's frames: any of it counts.)
    check(Kn.roll > 0.15 && Kn.roll < 0.8 && Kn.slid > 0.3 && Bw.over && Bw.beat > 0.1 && Bw.roll > 1.1 && Bw.lying >= 2 && Bw.slid > 1.2 && Bw.up && Bw.alive,
      `a blow is seen to land on the dog: a light one knocks it ${Kn.roll} radians sideways and ${Kn.slid} m back; a heavy one holds it for a beat (${Bw.beat} s) and bowls it over onto its side (${Bw.roll} radians, ${Bw.slid} m), where it lies a moment and gets up`);
    check(r.person?.who && r.person.took > 2 && r.person.first === 'hit' && r.person.then === 'fight' && r.person.hitBack > 2 && r.runner?.state === 'flee' && r.runner.ran > 1.5,
      `a townsperson you hit flinches, then one hits you back and another runs (${show(r.person)} ${show(r.runner)})`);
    check(r.knockOut?.down && r.knockOut.said && !r.knockOut.solid && r.knockOut.up !== 'down' && r.knockOut.health >= 30 && r.knockOut.solidAgain,
      `at no health a townsperson is knocked out, and gets up later with some health back (${show(r.knockOut)})`);
    check(r.dogAndPerson?.dogTook > 2 && r.dogAndPerson.dogFoe && r.dogAndPerson.personTook > 3 && r.dogDies?.down && r.dogDies.state === 'dead' && !r.dogDies.solid,
      `the dog and a townsperson fight each other by the same sum, and the dog dies at no health (${show(r.dogAndPerson)} ${show(r.dogDies)})`);
    check(r.blackOut?.down && !r.blackOut.lethal && r.blackOut.gone && /black out/.test(r.blackOut.screen) && r.blackOut.samePlace && r.blackOut.back && r.blackOut.health === Math.round(r.blackOut.of * 0.3) && r.blackOut.moved < 1 && r.blackOut.noSaveLoaded && r.blackOut.newDog,
      `knocked out in a fistfight you black out and come to where you fell with 30% of your health, and no save is loaded (${show(r.blackOut)})`);
  }
  // The clock, the light and the lamps (phase 1 step 4, D-071 and D-072): one real hour is one day, the light follows
  // the hour, the night is dim but never black, and the street lamps burn from dusk to dawn.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const c = __wl.clock, out = {}, lum = (hex) => { const k = new __wl.THREE.Color(hex); return 0.2126 * k.r + 0.7152 * k.g + 0.0722 * k.b; };
      await __wl.go('town'); __wl.hud.menu(false);
      const heldWas = c.held; c.held = null;
      c.set(8, 1); c.advance(150); out.hour = c.minutes - 480;                     // 150 real seconds
      c.set(23.9, 1); c.advance(60); out.nextDay = c.day; out.label = c.label();
      const L = (h) => { const o = __wl.lightAt(h, {}); const r3 = (n) => Math.round(n * 1000) / 1000; return { sun: r3(o.sunI), sky: r3(lum(o.top)), lamps: o.lamps, night: o.night }; };
      out.noon = L(12); out.midnight = L(0); out.dusk = L(19);
      __wl.timeTo(12, 1); await wait(500); const sl = __wl.area.streetLights;
      out.lampsNoon = { lit: sl.lit, real: sl.lights.filter((l) => l.visible).length };
      __wl.timeTo(23, 1); await wait(700);
      out.lampsNight = { lit: sl.lit, real: sl.lights.filter((l) => l.visible).length, lamps: sl.lights.length, near: Math.min(...sl.lights.map((l) => l.position.distanceTo(__wl.camera.position))) };
      out.hud = document.getElementById('clock')?.textContent;
      // The night is not black: the picture's average brightness, measured from the canvas.
      await wait(400);
      const cv = document.createElement('canvas'); cv.width = 64; cv.height = 36; const g = cv.getContext('2d');
      __wl.renderer.render(__wl.area.group.parent, __wl.camera); g.drawImage(__wl.renderer.domElement, 0, 0, 64, 36);
      const d = g.getImageData(0, 0, 64, 36).data; let sum = 0; for (let i = 0; i < d.length; i += 4) sum += d[i] * 0.2126 + d[i + 1] * 0.7152 + d[i + 2] * 0.0722;
      out.nightBrightness = Math.round(sum / (d.length / 4));
      __wl.timeTo(9, 1); if (heldWas != null) __wl.setTime(heldWas / 60);
      __wl.hud.menu(true);
      return out;
    });
    const show = (o) => JSON.stringify(o);
    check(Math.abs(r.hour - 60) < 0.01 && r.nextDay === 2 && /^Day 2 · 0:\d\d$/.test(r.label),
      `the clock: 150 real seconds are one game hour (one real hour a day), and midnight starts the next day (${r.hour} minutes, "${r.label}")`);
    check(r.noon.sun > r.dusk.sun && r.midnight.sun > 0 && r.midnight.sun < r.noon.sun * 0.6 && r.midnight.sky < r.noon.sky * 0.5 && r.midnight.night === 1 && r.noon.night === 0,
      `the light follows the hour: noon is brightest, the night is moonlit and dimmer (noon ${show(r.noon)}, midnight ${show(r.midnight)})`);
    check(r.nightBrightness >= 18 && r.nightBrightness < 120, `at 23:00 the street can still be seen: the picture's average brightness is ${r.nightBrightness} of 255 (18 or more)`);
    check(!r.lampsNoon.lit && r.lampsNoon.real === 0 && r.lampsNight.lit && r.lampsNight.real === 3 && r.noon.lamps === 0 && r.midnight.lamps === 1,
      `the street lamps are out by day and lit at night, with real light from the three nearest (${show(r.lampsNoon)} ${show(r.lampsNight)})`);
    check(/23:0\d/.test(r.hud || ''), `the time of day shows beside your health ("${r.hud}")`);
  }
  // Waiting and sleeping (step 4): hours pass at once, you mend, people are where their day puts them, and it is
  // saved. A bed with an owner is not yours; the pub's spare bed is.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const P = __wl.player, c = __wl.clock, out = {}, heldWas = c.held;
      const prompt = () => { const el = document.getElementById('prompt'); return !el || el.style.display === 'none' ? '' : el.textContent.trim(); };
      await __wl.go('town'); __wl.hud.menu(false); __wl.timeTo(14, 1);
      P.sheet.health = 40; P.sheet.limbs.leftLeg = 0.2; const limb0 = P.sheet.limbs.leftLeg;
      out.opened = __wl.wait.show('wait'); out.choices = [...document.querySelectorAll('#waitBtns button')].map((b) => b.textContent);
      document.querySelector('#waitBtns button[data-mins="180"]')?.click();
      await wait(1600);
      out.afterWait = { time: c.time(), health: Math.round(P.sheet.health), open: __wl.wait.open };
      // A bed: the pub's spare one is offered, an owned one is not.
      await __wl.go('pub'); await wait(600);
      __wl.hud.menu(false);                                       // (with no mouse to capture, the menu comes back when a panel closes)
      const beds = __wl.area.spots.filter((s) => s.type === 'sleep'); out.beds = beds.map((b) => b.owner || 'free');
      const at = async (b) => {
        P.pos.set(b.approach.x, b.approach.y + 0.92, b.approach.z); P.body.setTranslation(P.pos, true); P.vy = 0;
        P.yaw = Math.atan2(-(b.seat.x - P.pos.x), -(b.seat.z - P.pos.z)); P.pitch = -0.5; P.syncCamera(); await wait(500);
        return { bed: !!P.bedNear(), prompt: prompt() };
      };
      out.owned = await at(beds.find((b) => b.owner)); out.free = await at(beds.find((b) => !b.owner));
      const h0 = P.sheet.health;
      await __wl.passTime(c.until(6), true); await wait(300);
      out.afterSleep = { time: c.time(), day: c.day, health: Math.round(P.sheet.health), healed: P.sheet.health > h0, limb: P.sheet.limbs.leftLeg > limb0 };
      out.saved = __wl.saves.newest()?.data.clock; out.savedAs = __wl.saves.newest()?.meta.reason;
      out.lottie = __wl.director.where('lottie').target;
      out.sleepers = __wl.area.npcs.filter((n) => n.person && n.currentName === 'Lie_Idle').map((n) => n.person.id).sort();
      P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1);
      __wl.timeTo(9, 1); if (heldWas != null) __wl.setTime(heldWas / 60); __wl.hud.menu(true);
      return out;
    });
    const show = (o) => JSON.stringify(o);
    check(r.opened && r.choices.length >= 5 && r.afterWait.time === '17:00' && r.afterWait.health > 40 && !r.afterWait.open,
      `waiting (T): three hours pass at once and you mend a little (${show(r.afterWait)}; choices ${r.choices.join(', ')})`);
    check(r.beds.filter((b) => b === 'free').length === 1 && !r.owned.bed && !/sleep/.test(r.owned.prompt) && r.free.bed && /Bed: E sleep/.test(r.free.prompt),
      `somebody's own bed is not offered to you; the pub's spare bed is, with its prompt (beds ${r.beds.join(', ')}; owned ${show(r.owned)}; free ${show(r.free)})`);
    check(/^6:0\d$/.test(r.afterSleep.time) && r.afterSleep.day === 2 && r.afterSleep.healed && r.afterSleep.limb && r.saved && r.saved.day === 2 && r.savedAs === 'on sleeping' && r.sleepers.join() === 'faye' && r.lottie === 'town:chopping-block',
      `sleeping until 6:00 brings the next morning, heals you and mends a hurt leg, is kept as an autosave, and at 6:00 Faye is still asleep in her bed while Lottie is up and on her way to chop wood (${show(r.afterSleep)}, saved ${show(r.saved)}, asleep ${r.sleepers}, Lottie bound for ${r.lottie})`);
  }
  // The six people's days (step 4; the design brief's check: "a test follows each of the six through a full day").
  // Played out in the page by tools/day-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./day-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the day check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(r.steps >= 50 && r.reached === r.steps && r.clashes === 0 && !r.problems.some((p) => /no spot|nowhere|both at/.test(p)),
      `each of the six is followed through a full day: all ${r.steps} steps are reached in time at a real, named spot, and no two of them are ever at one spot (late: ${show(r.late)}; ${show(r.problems.slice(0, 4))})`);
    check(r.wrongBodies === 0 && r.bodies.length >= 20,
      `at 3:00, 9:30, 12:30 and 19:40, in every place, each of the six who should be there is at their spot in the right pose (asleep, sitting, at work) and nobody is in two places (${r.bodies.length} sightings; ${show(r.problems.slice(0, 4))})`);
    check(r.eli?.before === 'drying-rack' && r.eli.walking === 'walk' && r.eli.moved > 1 && r.eli.after?.arrived && r.eli.after.at === 'faye-visitor',
      `at 11:00 Eli gets up from the nets and walks up to Faye's table (${show(r.eli)})`);
    check(r.drifter && r.drifter.fromCamp < 0.5 && r.drifter.state === 'act' && r.drifter.clip === 'Pistol_Idle_Loop', `the drifter has stayed at his camp for that minute, standing with his gun (${JSON.stringify(r.drifter)})`);
    check(r.odessa?.before === 'quay-bench' && r.odessa.leaving === 'exit' && r.odessa.gone && r.odessa.then === 'pub' && r.odessa.inPub && r.odessa.sat?.at === 'table-a',
      `at noon Odessa walks to the pub's door, is gone from the street, and inside the pub comes in and sits at her table (${show(r.odessa)})`);
    check(r.noon >= 30 && r.night === 0 && r.evening.goingHome > 3 && r.evening.left > 3,
      `everyone else keeps simple days: ${r.noon} are out at noon, none at 2:00, and in the evening they walk home through their doors (${show(r.evening)})`);
  }
  // The crate job (step 4, D-071): asking Junie during her shift, a crate by the stack, pay owed for each one set down
  // in the chalk square, and paid when you find her. Played out in the page by tools/job-check.js.
  {
    await page2.evaluate(() => { const S = __wl.witness.state; S.word = null; S.knows = {}; S.standing = null; });      // nothing held against you from the fights before (D-080), and standing as on day one (D-092)
    const r = await page2.evaluate(fs.readFileSync(new URL('./job-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the crate job check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(!r.shiftEarly && r.shift && r.who === 'junie' && /Junie: E talk/.test(r.promptAsk) && /Ask Junie for work/.test(r.does) && r.asked && r.on && r.mark && r.crate && r.crateRests,
      `during her shift, looking at Junie offers work; taking it chalks the square by the stall and puts a crate by her stack (${show({ early: r.shiftEarly, prompt: r.promptAsk, on: r.on, mark: r.mark, crateAt: r.crateAt })})`);
    check(r.done === 3 && r.owed === 6 && r.moneyBefore === 0 && r.saved?.done === 3 && r.notSaved && /Junie: E talk/.test(r.promptOn) && r.kept === 1 && r.restocked,
      `three crates set down in the chalk square are three crates' pay owed, kept in the save (${show({ done: r.done, owed: r.owed, saved: r.saved })})`);
    check(!r.afterShift.on && r.afterShift.owed === 6 && !r.afterShift.mark && r.pierEnd === 'pier-end' && /Collect your pay.*6 Betties/.test(r.promptPay) && r.paid && r.money === 6 && r.owedAfter === 0 && r.nextDay.done === 0 && r.daysPay === 40,
      `when her shift ends the job stops with the pay still owed, she pays it at the end of the pier that evening, and the next day starts from none (a full shift pays ${r.daysPay}; ${show(r.afterShift)}, money ${r.money})`);
    const Q = r.quay || {};
    check(Q.stack === 1 && Q.quayside === 1 && Q.errand === 1 && Q.street === 0 && Q.left === 17 && Q.sheet === 17 && /Crate 3 of 20/.test(Q.said) && Q.again && Q.kept,
      `any crate off the quay counts in the chalk square, and one from the street does not (Matt, Dec 23): ${Q.left} to go by Junie, ${Q.sheet} on the sheet, "${Q.said}", and a crate counted once stays counted in the save`);
    check(Q.toStack && Q.pennant && Q.board && Q.point?.up > 1.2 && Q.point.off < 0.5 && Q.point.out > 0.4 && Q.pay === 6 && /finished \(paid\).*3 crates counted, 6 Betties paid/.test(Q.log),
      `whatever crate you hold the pennant points at the square, a board marks it from down the street, Junie's arm goes up the way to it (hand ${Q.point?.up} m up, ${Q.point?.off} radians off the way), and the playtest log has the count and the pay ("${Q.log}")`);
  }
  // Melee (step 5a, D-075; Matt, Dec 17: "the punches don't look like they actually land"). Blows are measured where
  // they are seen: the fist or the teeth on the target's body at the moment the blow is counted. Played out in the
  // page by tools/melee-check.js with the dice fixed.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./melee-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the melee check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(r.rules && Object.values(r.rules).every(Boolean),
      `the rules of a blow: a heavy one hits harder and knocks further; a guard takes most of a light blow and half of a heavy one; a counter turns it aside and tells the attacker; a dodge makes it miss; nothing else does (a blow that reaches lands: Matt's card, Dec 24, D-135); someone open is hit harder; a shove does no harm (${show(r.rules)})`);
    const landed = (b, min) => b.hit && b.target && b.stepped >= min && b.apart > 0.75 && b.apart < 1.2 && b.fistFromBody < 0.48 && b.fistHeight > 1.0 && b.fistHeight < 1.75;
    check(landed(r.light, 0.3) && landed(r.heavy, 0.4) && Math.min(r.heavy.stepped, r.light.stepped) > 0.3,
      `your blow is seen to land: you step in, and when it is counted your fist is on their body at chest to head height, an arm's length apart (light ${show(r.light)}; heavy ${show(r.heavy)}; loose things moved off the stage: ${r.cleared})`);
    // (The turn is read at the moment the blow lands and is still easing in: on a slow frame it reads lower.)
    check(r.light.twist > 0.2 && r.heavy.twist > r.light.twist + 0.04,
      `your shoulders turn into the blow, further for a heavy one (the hip turn: ${r.light.twist} and ${r.heavy.twist} radians)`);
    check(r.light.state === 'hit' && /^Hit_/.test(r.light.clip) && r.light.knockedBack > 0.2 && r.heavy.knockedBack > r.light.knockedBack + 0.3,
      `they react the moment it lands: the flinch starts and they are knocked back, further by a heavy blow (${r.light.clip}, ${r.light.knockedBack} m and ${r.heavy.knockedBack} m)`);
    check(r.knockdown.floored && r.knockdown.clip === 'Hit_Knockback' && r.knockdown.cannotBeHit && r.knockdown.rose && r.knockdown.up && r.knockdown.canBeHit && r.knockdown.alive && /fight|flee/.test(r.knockdown.then),
      `a heavy blow that lands clean knocks them down: they cannot be hit on the ground, get to their feet, and carry on (${show(r.knockdown)})`);
    check(r.runs.jog > 0.8 && r.runs.sprint > 0.8 && /Sprint_Loop|Jog_Fwd_Loop/.test(r.flee.near.clip) && r.flee.near.speed > 3.4 && r.flee.far.clip === 'Jog_Fwd_Loop',
      `people run upright, hips at ${r.runs.jog} and ${r.runs.sprint} of standing height at the lowest (it was 0.72: a crouch), flat out while you are near and at a jog further off (${show(r.flee)})`);
    const theirs = (b) => b.res?.hit && b.facing < 0.25 && b.fistFromYou < 0.56 && b.fistHeight > 1.1 && b.jolted && b.shovedBack > 0.1;
    check(theirs(r.theirLight) && theirs(r.theirHeavy) && r.theirHeavy.windup > r.theirLight.windup + 0.25 && r.theirHeavy.res.damage > r.theirLight.res.damage * 1.5,
      `a townsperson's blow is seen to land: they face you, step in, the fist is at your body when it is counted, your view is knocked and you are shoved back; a heavy one is slower to come and hits harder (light ${show(r.theirLight)}; heavy ${show(r.theirHeavy)})`);
    check(r.blocked.res?.blocked && r.blocked.res.damage < r.theirLight.res.damage * 0.3 && r.blocked.guardPose && r.blocked.health > r.theirLight.health,
      `with your guard up (right button) a blow is mostly stopped (${show(r.blocked.res)}, health ${r.blocked.health})`);
    check(r.countered.res?.parried && r.countered.unhurt && r.countered.open && r.afterCounter.wasOpen && r.afterCounter.hit && r.afterCounter.took > r.light.damage * 1.3,
      `a guard raised just as the blow arrives turns it aside (the counter): no harm, they reel open, and your next blow cannot miss and is harder (${show(r.countered.res)}, then ${show(r.afterCounter)})`);
    check(r.dodged.unhurt && r.dodged.moved > 1 && !r.dodged.res?.hit, `a dodge (Q) takes you out from under a blow (moved ${r.dodged.moved} m, health ${r.dodged.health})`);
    check(r.buttons.first === 'light' && r.buttons.light === 'light' && r.buttons.drawn > 0.3 && r.buttons.slow && r.buttons.heavy === 'heavy' && r.buttons.guardUp && r.buttons.guardDown,
      `the buttons: a press is a light blow at once; held, the fist is drawn back and letting go is a heavy blow; the right button is the guard (${show(r.buttons)})`);
    check(r.shove.pushedBack > 0.5 && r.shove.unhurt && r.shove.state === 'hit' && r.shove.only && !/fight|flee/.test(r.shove.after) && /fight|flee/.test(r.shove.fedUp),
      `a shove pushes someone back a step, unhurt, and they go back to their day; shoved three times they have had enough (${show(r.shove)})`);
    check(r.thrown.got && r.thrown.threw && r.thrown.told?.hit && r.thrown.told.who && r.thrown.took > 0.5 && r.thrown.foe,
      `something thrown at a person hits them as a blow: they are hurt and know who threw it (${show(r.thrown)})`);
    check(r.sign.found && r.sign.swung && r.sign.speed > 0.8 && r.sign.angle > 0.08 && r.sign.shoveSpeed > 0.8,
      `a hanging sign swings when punched and when shoved (${show(r.sign)})`);
    // (How far it springs is whatever its teeth lack of your legs from where it stopped: 0.16 m in most runs, 0.07 to
    // 0.09 in three where it had stopped a little nearer. What is asked is that it springs and that its teeth arrive.)
    check(r.dog.bodyOff < 0.2 && r.dog.headOff < 0.45 && r.dog.noseFirst && r.dog.standsOff > 1.1 && r.dog.teethFromYou < 0.6 && r.dog.sprang > 0.04 && r.dog.bit > 3 && r.dog.headDown,
      `the dog faces whoever it fights, body and head, keeps a spring's length off, and springs so its teeth are at your legs when the bite is counted; your view goes down to it (${show(r.dog)})`);
    check(r.dogHit.hit && r.dogHit.target && r.dogHit.took > 3 && r.dogHit.fistFromDog < 0.9 && r.dogHit.fistHeight < 1.1 && r.dogHit.dipped > 0.2 && r.dogHit.knockedBack > 0.2 && r.dogHit.reels,
      `you can hit the dog though it is low: you stoop, the fist goes down to it, and it is knocked back and reels (${show(r.dogHit)})`);
    check(r.deadDog.dead && r.deadDog.headTurned < 0.02 && r.deadDog.headMoved < 0.02 && r.deadDog.whole,
      `a dead dog lies still: its head does not turn and its shape stays whole (${show(r.deadDog)})`);
    check(r.pad.walked > 0.8 && Math.abs(r.pad.turned) > 0.3 && r.pad.rb && r.pad.rt && r.pad.lt && r.pad.ltReleased && r.pad.b && r.pad.dodgedBack > 0.8 && r.pad.y && r.pad.stopped,
      `a controller: the left stick walks you, the right turns you, RB punches, RT (a fifth of the way pulled) throws a heavy blow, LT guards, B dodges, Y lowers your fists, and letting go stops you (${show(r.pad)})`);
    check(r.coin.shown && r.coin.loaded && /Bett/.test(r.coin.text), `the pack shows the Betty's face beside the count (${show(r.coin)})`);
    // The second round of tuning (D-077): stamina, lock-on, aimed blows, combinations, vibration, the knockdown.
    const near = (v, want, by = 0.04) => Math.abs(v - want) <= by;
    check(r.stamina && r.stamina.full === 100 && near(r.stamina.weak, 0.6) && r.stamina.blockCost > 3 && r.stamina.blockHeld && r.stamina.broke && r.stamina.waits && r.stamina.back > 5 && r.stamina.slowBehindGuard < 0.6,
      `stamina, by the rules: 100 at 5 Endurance; with none a blow is ${r.stamina?.weak} as hard; a blow on a guard costs the one guarding ${r.stamina?.blockCost}, and with none left the guard gives way and it lands whole; it comes back after a pause, slower behind a guard (${show(r.stamina)})`);
    check(r.sides && near(r.sides.hook, 1.2) && r.sides.hookTurns && r.sides.hookReels && near(r.sides.body, 0.75) && r.sides.wind >= 10 && r.sides.headWind === 0,
      `aimed blows, by the rules: a hook is ${r.sides?.hook} times as hard and knocks them sideways (each hand its own way); a body blow is ${r.sides?.body} as hard and takes ${r.sides?.wind} of their stamina (${show(r.sides)})`);
    check(r.combos && r.combos.names.length === 3 && r.combos.oneTwo === 'One-two-hook' && r.combos.oneTwoR === 'One-two-hook' && r.combos.bodies === 'Body-body-head' && r.combos.hooks === 'Left-right-straight'
      && !r.combos.sameHandTwice && !r.combos.tooShort && !r.combos.wrong && near(r.combos.bonus, 1.6, 0.05) && r.combos.longer && r.combos.floors && r.combos.opens,
      `combinations, by the rules: three are known by their blows in order (two hooks must be one from each hand), and the last blow gets the bonus: harder, a longer reel, a knockdown or an opening (${show(r.combos)})`);
    const L = r.lock || {};
    check(L.free && L.byKey && L.sideL === 'left' && L.sideR === 'right' && L.sideD === 'body' && L.sideMid === 'right' && L.aimTurned < 0.01 && L.mark?.shown && L.mark.on === 'right' && L.mark.chain === '' && L.followed < 0.15 && L.letGo && L.hidden,
      `lock-on (X): your view holds on them and follows when they move (${L.followed} radians off), a flick of the mouse aims your blows left, right or down without turning you and they stay so, the mark in the middle shows which, and X lets go (${show(L)})`);
    check(L.byBlow && L.ranOff && L.outCold && L.fistsDown, `hitting someone with your fists up locks on to them; running, their being knocked out, and lowering your fists let go (${show({ byBlow: L.byBlow, ranOff: L.ranOff, outCold: L.outCold, fistsDown: L.fistsDown })})`);
    const A = r.aimed || {}, ok = (b, side) => b && b.hit && b.side === side;
    check(ok(A.head, 'head') && ok(A.left, 'left') && ok(A.right, 'right') && ok(A.body, 'body') && A.left.hand === -1 && A.right.hand === 1 && A.left.fistAcross < -0.1 && A.right.fistAcross > 0.1
      && A.head.fistHeight > 1.35 && A.left.fistHeight > 1.35 && A.body.fistHeight < 1.36 && A.body.fistHeight > 0.85 && A.left.knockedRight > 0.15 && A.right.knockedRight < -0.15 && Math.abs(A.head.knockedRight) < 0.05
      && A.left.damage > A.head.damage * 1.1 && A.body.damage < A.head.damage * 0.85 && A.body.wind >= 10 && A.body.clip === 'Hit_Chest' && A.head.clip === 'Hit_Head',
      `aimed blows in play: a straight one and the hooks land at the head (the left hook with the left hand on its side of their face, knocking them to your right; the right the other way), a body blow lands at the ribs and takes their wind (${show(A)})`);
    const K = r.combo || {};
    check(K.oneTwoHook?.[2] === 'One-two-hook' && !K.oneTwoHook[0] && !K.oneTwoHook[1] && K.hookDamage > A.right.damage * 1.4 && K.chainMid === 'head head' && K.markMid?.chain.length >= 3 && K.chainAfter === ''
      && K.bodyBodyHead?.[2] === 'Body-body-head' && K.open && K.hooksThenStraight?.[2] === 'Left-right-straight' && K.floored && K.floorClip === 'Hit_Knockback' && K.run === 2 && K.broken === 0 && !K.afterBroken,
      `combinations in play: straight, straight, hook lands ${K.hookDamage} (a plain hook: ${A.right?.damage}); body, body, straight leaves them open; hook, hook, straight knocks them down; the run of blows shows under the mark, and a blow landing on you ends it (${show(K)})`);
    const T = r.tired || {};
    check(T.heavyCost > T.lightCost && T.lightCost > 0 && T.dodgeCost > 0 && T.noHeavy && T.noDodge && T.stillLight && T.barEmpty === '0%' && T.cameBack && T.guardCost > 0 && T.guardHeld && T.guardGave && T.windedHolds && T.swingsAgain,
      `stamina in play: a heavy blow costs ${T.heavyCost}, a light one ${T.lightCost}, a dodge ${T.dodgeCost}; with none you cannot dodge or throw a heavy blow, your guard gives way, and the bar shows it empty; it comes back; a townsperson out of breath stops swinging until some is back (${show(T)})`);
    const R = r.rumble || {};
    check(R.mine?.type === 'dual-rumble' && R.mine.duration > 0 && R.kindMine === 'hit' && R.myHeavy?.strongMagnitude > R.mine.strongMagnitude && R.theirs?.duration > 0 && R.kindTheirs === 'hurt' && R.offSilent && R.setting && R.rsLocks && R.stickSide === 'left' && R.stickBack === 'left' && Math.abs(R.yawHeld) < 0.12,
      `a controller shakes when your blow lands (harder for a heavy one) and when one lands on you, and not with the menu's switch off; a click of the right stick locks on, and locked on a flick of the right stick aims your blows, and they stay so when it is let go (${show(R)})`);
    const F = r.fall || {};
    check(F.floored && F.lay && F.lowest > -0.06 && F.rises === 1 && F.endHips > 0.6 && F.roomHere && !F.roomNever && !F.noRoom?.floored && /^Hit_(Head|Chest)$/.test(F.noRoom?.clip || '') && F.recorded,
      `a knockdown from start to finish: the hips never go under the ground (lowest ${F.lowest} m), they lie flat, get up once (their hips come up through knee height ${F.rises} time, not twice as when the clip snapped), and end on their feet (hips ${F.endHips} m); with no room to fall they only reel (${show(F)})`);
  }
  // Step 5b (D-080): senses, the eye, witnesses and memory, the revolver, death for good, the drifter. Played out in
  // the page by tools/senses-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./senses-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the senses check ran to its end${r.error ? ': ' + r.error : ''}`);
    const G = r.gunRules || {};
    check(G.lethal && G.kills && G.head > 1.5 && G.leg < 0.9 && G.legLimb && G.chamber === 6 && G.near > G.far + 0.15 && G.moving < G.near - 0.1 && G.dodging < G.moving,
      `a gun's sums: a round to the head is ${G.head} times one to the body and one to a leg ${G.leg}; it kills where a fist knocks out; someone else's aim is worse further off (${G.near} at 6 m, ${G.far} at 22 m), at a runner (${G.moving}) and at a dodge (${G.dodging})`);
    const S = r.seeing || {};
    check(S.front > 0.5 && S.behind === 0 && S.beside > 0 && S.wallAt > 0 && S.wall === 0 && S.far20 > 0 && S.stand16 > 0 && S.crouch16 === 0 && S.night20 === 0 && S.night6 > 0 && S.lightNight < 0.5 && S.lightDay === 1,
      `seeing: in front yes, behind no (but right beside them yes), not through a wall; by day at 20 m, at night only close by; crouched you are seen from under half as far (${show(S)})`);
    const N = r.noticing || {};
    check(N.noticed && N.gradual && N.forgot && N.eyeSeen?.shown && /Seen/.test(N.eyeSeen.note) && !N.eyeSeen.hostile && N.eyeHidden?.note === 'Hidden' && N.heardNear >= 0.5 && N.heardFar === 0 && !N.eyeStanding,
      `noticing takes time (${N.tookMs} ms at 5 m) and is forgotten out of sight; a footstep is heard 3 m off and not 9 m; crouched, the eye says Hidden or Seen (${show(N)})`);
    const K = r.sneak || {};
    check(K.drop > 0.4 && K.creptPace < K.walkedPace * 0.7 && K.crept > 0.3 && K.quiet > 0 && K.quiet < K.stepLoud,
      `crouched you are lower (${K.drop} m), slower (${K.creptPace} m a second of the game against ${K.walkedPace}: ${K.crept} m in ${K.secs?.[0]} s, ${K.walked} m in ${K.secs?.[1]} s) and quieter (heard ${K.quiet} m off against ${K.stepLoud} m)`);
    const W = r.witness || {};
    check(W.crime?.kind === 'assault' && W.crime.seen === 1 && W.ran && W.knows === 'assault' && W.victimKnows === 'assault' && !W.unseenKnows && !W.wordYet && W.oneBeatingOneCrime,
      `a witness: hit someone with one person watching and one behind a wall: the watcher runs and knows, the one who could not see does not, and one beating is one crime (${show(W)})`);
    check(W.wordOut === -30 && W.word === 'Wary' && !W.everyoneKnows && W.coldToAll === 'cold' && W.toldOnce && W.letGo && W.witnessStill === 'assault' && W.unseen?.seen === 0 && W.unseen.down && !W.unseen.word,
      `memory: once a witness has told, Goodhaven thinks less of you (Wary: people are cold, though only those who saw it know), once for the one crime; days later the town has let it go and the witness has not; with nobody watching and the victim out cold, nobody is told (${show({ wordOut: W.wordOut, word: W.word, coldToAll: W.coldToAll, toldOnce: W.toldOnce, letGo: W.letGo, witnessStill: W.witnessStill, unseen: W.unseen })})`);
    const U = r.gun || {};
    check(U.found?.gun && U.found.box && U.found.gunNow === 1 && U.found.roundsNow === 6 && U.noGunFire && U.drew && U.armed && U.fistsDown && U.reloading && U.loaded === 6 && U.roundsUsed === 6 && U.aiming && U.fov < 60 && U.gunShown,
      `the revolver: it and a box of 6 rounds lie outside the pub; drawn empty it is loaded from your pack (six rounds); right button aims and narrows the view (${show({ found: U.found, loaded: U.loaded, fov: U.fov })})`);
    check(U.chest?.who && U.chest.part === 'body' && U.head?.part === 'head' && /Leg/.test(U.leg?.part || '') && U.head.took > U.chest.took * 1.4 && U.leg.took < U.chest.took && U.left === 3 && U.kicked && U.emptyRefused && U.holstered,
      `shots land where they are aimed: the chest ${U.chest?.took}, the head ${U.head?.took}, a leg ${U.leg?.took}; each uses a round, kicks the view, and an empty gun does not fire (${show({ chest: U.chest, head: U.head, leg: U.leg, left: U.left })})`);
    check(U.shotScares && !U.scaredKnows && U.sign?.swung && U.crate?.knocked && U.crate.speed > 0.3,
      `a shot is heard: someone out of sight runs from it (and holds nothing against you); a hanging sign swings when shot and a loose crate is knocked (${show({ sign: U.sign, crate: U.crate })})`);
    check(U.kill?.state === 'dead' && !U.kill.alive && U.kill.dead && U.kill.crime === 'killing' && U.kill.seen === 1 && U.kill.filed && U.kill.cannotBeHit && U.kill.witnessRuns && U.kill.witnessKnows === 'killing',
      `a gun kills for good: the body lies where it fell, the death is kept in the save, and a witness runs knowing it was a killing (${show(U.kill)})`);
    const D = r.drifter || {};
    check(D.made && D.name === 'Drifter' && D.hostile && D.armedWith && D.clip === 'Pistol_Idle_Loop' && D.creptBehind?.aware < 0.5 && D.creptBehind.state === 'act',
      `the drifter is at his camp with his revolver, and does not notice you crouched 9 m behind him (${show({ at: D.at, creptBehind: D.creptBehind })})`);
    check(D.alarmed && D.eye?.hostile && D.eye.note === 'Spotted' && D.shot?.hit && D.shot.took > 10 && D.shot.warned > 0.5 && D.shot.loadedLeft === 5,
      `he sees you standing 14 m in front of him (${D.alarmMs} ms), the eye turns red, he holds his aim on you ${D.shot?.warned} s before he fires, and his round takes ${D.shot?.took} of your health`);
    check(D.cover?.hidden && D.cover.moved > 1, `after his shots he goes ${D.cover?.moved} m to where you cannot see him and gets down (${show(D.cover)})`);
    check(D.follows?.came && !D.follows.inPubAtOnce && D.follows.etaMs > 1000 && D.follows.state === 'gun' && D.follows.place === 'pub',
      `he follows you through a door: into the pub ${D.follows?.etaMs} ms behind you, still after you (${show(D.follows)})`);
    check(D.killed?.hit && D.killed.state === 'dead' && D.killed.dead && /revolver/.test(D.killed.dropped) && /ammo_box/.test(D.killed.dropped) && !D.killed.crime && D.staysDead,
      `shot dead, he drops his revolver and rounds, it is no crime, and he does not come back (${show(D.killed)})`);
  }
  // Pick-ups that can be found, the gun in the hand, limb shots and blood (D-081; Matt, Dec 17): played out in the
  // page by tools/gore-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./gore-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the blood check ran to its end${r.error ? ': ' + r.error : ''}`);
    const Pt = r.parts || {};
    check(Pt.chest === 'body' && Pt.shoulder === 'body' && Pt.noSide === 'body' && Pt.right === 'rightArm' && Pt.left === 'leftArm' && Pt.head === 'head' && Pt.rightLeg === 'rightLeg' && Pt.leftLeg === 'leftLeg',
      `where a round lands: the chest, an arm out to either side of it, the head above, and the leg on the side it struck (${show(Pt)})`);
    const L = r.limbs || {}, Bw = r.blows || {};
    check(L.legHurt && L.pace === 0.75 && L.jump === false && L.armHurt && L.aim > 0.05 && L.shake > 0.01 && L.part === 'leftLeg' && L.armPart === 'rightArm' && L.left < 0.2,
      `a round through a limb puts it out of use at once: a leg slows them to ${L.pace} of their pace and stops them jumping, an arm takes ${L.aim} off their chance to hit and shakes your own aim; it mends in about ${L.minutes} minutes or with a bandage`);
    check(L.gore === 1 && Bw.gun === 1 && Bw.heavy > 0 && Bw.heavy < 0.6 && Bw.light === 0 && Bw.bite > 0 && Bw.bite < 1,
      `how bloody a wound is belongs to what made it: a round ${Bw.gun}, a bite ${Bw.bite}, a heavy fist ${Bw.heavy}, a jab ${Bw.light}`);
    const Gl = r.glow || {};
    check(Gl.near?.gun && Gl.near.box && !Gl.near.mug && Gl.near.width === Gl.near.full && Gl.fading?.gun && Gl.fading.width < Gl.near.width && !Gl.far?.gun && !Gl.far.box,
      `things worth picking up glow when you are near: the revolver and the rounds at 3 m (a pool of light ${Gl.near?.width} m wide), smaller at 7.5 m (${Gl.fading?.width} m), not at 12 m; a mug never (${show(Gl.near)})`);
    check(Gl.height < 0.6 && Gl.flat < 0.05 && Gl.additive && Gl.breathes?.[1] > Gl.breathes?.[0] + 0.2 && Gl.box?.group && Gl.box.parts >= 1 && Gl.shiny,
      `the glow is a pool on the ground with a spark ${Gl.height} m up at most (no beam), and it breathes (${show(Gl.breathes)}); the rounds are in a made box (${Gl.box?.parts} parts) and the revolver's steel shines`);
    check(Gl.take?.glowing && Gl.take.took === 'took' && Gl.take.rounds > 0 && Gl.take.inHands && Gl.take.handsEmpty && Gl.take.drawn >= 12 && Gl.take.errors === 0 && !Gl.take.lightLeft,
      `a glowing thing taken from beside it goes into the pack and the game goes on (it froze for good: Matt, Dec 18); so does one cleared away while in your hands (${show(Gl.take)})`);
    const H = r.held || {}, spread = Math.max(...['still', 'walk', 'run', 'strafe', 'up'].map((k) => (H[k]?.[1] ?? 9) - (H[k]?.[0] ?? 0)));
    check(H.shown && spread < 0.004, `the revolver stays in the hand: the grip is the same distance from the wrist standing, walking, running, stepping sideways and looking up (it moved ${spread.toFixed(3)} m at most; ${show(H)})`);
    const Bl = r.blood || {};
    check(/Leg/.test(Bl.leg?.part || '') && Bl.leg.flying > 5 && Bl.leg.landed && Bl.leg.marks >= Bl.leg.flying && Bl.leg.near && Bl.leg.onGround && Bl.leg.alive,
      `a round in the leg throws ${Bl.leg?.flying} drops of blood, and each leaves its mark on the ground where it lands (${show(Bl.leg)})`);
    check(Bl.leg?.hurt === 1 && Bl.limp?.lean > 0.05 && Bl.limp.moved > 2 && Bl.arm?.who && /Arm/.test(Bl.arm.part) && Bl.arm.hurt === 1,
      `shot in the leg they limp: leaning ${Bl.limp?.lean} onto it at each step; a round out to the side lands in the arm (${show({ limp: Bl.limp, arm: Bl.arm })})`);
    check(Bl.kill?.who && Bl.kill.down && Bl.kill.state === 'dead' && Bl.kill.pool && Bl.kill.growsTo > 0.3 && Bl.kill.grew > Bl.kill.from && !Bl.kill.off && Bl.kill.head && Bl.kill.lying === 0,
      `a body lies in a pool of blood that spreads (to ${Bl.kill?.growsTo} m); with the odds at nothing, nothing comes off (${show(Bl.kill)})`);
    // (D-090, Matt, Dec 18: a head shot off "should actually either explode like it might in real life or cave in".)
    check(Bl.head?.part === 'head' && Bl.head.off && Bl.head.hidden && Bl.head.burst && Bl.head.flying >= 8 && Bl.head.loose === 0 && Bl.head.stump && !Bl.head.saved && Bl.head.bits >= 8 && Bl.head.stillFlying === 0,
      `a killing round from close to bursts the head: it is gone, the neck ends in raw flesh, ${Bl.head?.flying} bits of it fly and ${Bl.head?.bits} lie where they fell, and none of it is a loose thing or kept in the save (${show(Bl.head)})`);
    const Cv = Bl.cave || {};
    check(Cv.part === 'head' && Cv.caved && !Cv.off && Cv.shown && Cv.ownShape && Cv.pits === 2 && Cv.marks >= 2 && Cv.moved?.points > 20 && Cv.moved.most >= 0.01 && Cv.moved.most <= 0.09 && Cv.then,
      `or the head caves in: it stays on, its own shape pressed in where the round went in and came out (${Cv.moved?.points} of its ${Cv.moved?.of} points moved, ${Cv.moved?.most} m at the most), raw flesh in both places, ${Cv.marks} marks of blood on the face and the back of the head; and another round to it bursts it (${show(Cv)})`);
    check(Bl.armOff?.off && /Arm/.test(Bl.armOff.part) && Bl.armOff.bone < 0.01 && Bl.armOff.boneAfter < 0.01 && Bl.armOff.verts > 60 && Bl.armOff.stump && Bl.legOff?.off && /Leg/.test(Bl.legOff.part) && Bl.legOff.bone < 0.01 && Bl.legOff.verts > 60,
      `or an arm at the elbow, or a leg at the knee: cut from their own shape (${Bl.armOff?.verts / 3} and ${Bl.legOff?.verts / 3} triangles), and it stays off while they lie there (${show({ arm: Bl.armOff, leg: Bl.legOff })})`);
    // D-086 (Matt, Dec 18: more gore): the wall behind a wound, marks on the body, limbs off the living, bodies that come apart.
    check(Bl.wall?.ground > 0.9 && Bl.wall.front !== null && Bl.wall.front < 0.4 && Bl.wall.made >= 2 && Bl.wall.counted === Bl.wall.made && Bl.wall.upright && Bl.wall.real && Bl.leg?.wounds >= 2 && Bl.leg.onBone,
      `a wound sprays the wall behind it (${Bl.wall?.made} marks standing up on it; the game's own ray finds the ground and a housefront ${Bl.wall?.frontAt} m along), and the round leaves its marks on the body, in and out (${show({ wall: Bl.wall, wounds: Bl.leg?.wounds, streaks: Bl.leg?.streaks })})`);
    const ML = Bl.maimLeg || {}, MA = Bl.maimArm || {};
    check(/Leg/.test(ML.part || '') && ML.maimed === ML.part && ML.off && ML.alive && ML.state === 'down' && ML.bleeding && ML.pumping > 0 && ML.health1 < ML.health0 && ML.later === 'down' && !ML.solid,
      `a round can take a leg off someone it does not kill: they go down, the stump pumps, they bleed (${ML.health0} to ${ML.health1} in a few seconds) and they do not get up (${show(ML)})`);
    check(Bl.finish?.onHurt && Bl.finish.who && Bl.finish.state === 'dead' && Bl.finish.dead && Bl.apart?.corpse && Bl.apart.headOff && Bl.apart.foreOff && Bl.apart.upperOff && Bl.apart.head === 'head' && /Arm/.test(Bl.apart.fore) && /Arm/.test(Bl.apart.upper),
      `a round into them where they lie finishes them, and a dead body comes apart under more: the head, a forearm, then the rest of the arm at the shoulder (${show({ finish: Bl.finish, apart: Bl.apart })})`);
    check(/Arm/.test(MA.part || '') && MA.maimed === MA.part && MA.off && MA.alive && MA.bleeding && !MA.brave && MA.state !== 'down' && MA.end === 'dead' && MA.counted === 'killing',
      `or an arm: they stay on their feet, with no fight left in them, bleeding as they go, and die of it, which is your killing (${show(MA)})`);
    check(Bl.limit?.lying <= Bl.limit?.most && Bl.limit.counted === Bl.limit.lying && Bl.limit.twice && Bl.dog?.flying > 0 && Bl.dog.pool === 1 && Bl.dog.off === 0,
      `never more than ${Bl.limit?.most} severed parts lie about (the oldest go), nothing comes off twice, and the dog bleeds (what it can lose is in tools/hurt-check.js) (${show({ limit: Bl.limit, dog: Bl.dog })})`);
    check(Bl.menu?.there && Bl.menu.was === 'on' && Bl.menu.off && !Bl.menu.off.on && Bl.menu.off.marks === 0 && Bl.menu.off.after === 0 && Bl.menu.off.sever && Bl.menu.on && Bl.newPlace?.before > 0 && Bl.newPlace.after === 0 && Bl.newPlace.lying === 0,
      `"Blood and gore" in the menu turns all of it off (what there was is wiped) and on again; a new place has none of the last one's blood (${show({ menu: Bl.menu, newPlace: Bl.newPlace })})`);
  }
  // Recorded sounds and ambience (D-078): the fight's sounds are Kenney's recordings, and the air of the place
  // follows the hour, is quieter indoors, loops without stopping, and goes quiet with the menu's switch.
  {
    const r = await page2.evaluate(async () => {
      const w = (ms) => new Promise((res) => setTimeout(res, ms)), until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms) { if (fn()) return true; await w(100); } return !!fn(); };
      const s = __wl.sound, P = __wl.player, was = s.on, menu = __wl.hud.menuOpen(); __wl.hud.menu(false); s.on = true;
      const o = { recorded: [...s.recorded].sort().join(' '), kinds: {} };
      P.onImpact({ hit: true }, null, 'light'); await w(1200);                       // the first sound opens the recordings
      const said = (fn) => { fn(); return s.lastWas + ':' + s.last; };
      o.kinds.hit = said(() => P.onImpact({ hit: true }, null, 'light')); o.kinds.heavy = said(() => P.onImpact({ hit: true }, null, 'heavy'));
      o.kinds.block = said(() => P.onImpact({ hit: true, blocked: true }, null, 'light')); o.kinds.knock = said(() => P.onImpact(null, null, 'light'));
      o.kinds.miss = said(() => P.onImpact({ hit: false }, null, 'light')); o.kinds.hurt = said(() => P.onHurt({ hit: true, damage: 1 }, __wl.area.npcs[0]));
      P.sheet.health = P.sheet.maxHealth;
      // The air in layers (D-085): each loop is as loud as the place's mix says and the rest are silent.
      const A = () => s.ambience(), G = (k) => A().loops[k]?.gain || 0, loud = () => s.volume * __wl.AMBIENCE.level;
      const follows = () => until(() => { const a = A(); return Object.entries(a.loops).every(([k, L]) => { const want = Math.min(1, loud() * (a.mix[k] || 0)); return want > 0.01 ? L.playing && Math.abs(L.gain - want) < want * 0.15 + 0.005 : L.gain < 0.01; }); }, 30000);
      const heard = () => Object.entries(A().loops).filter(([, L]) => L.gain > 0.01 && L.playing).map(([k]) => k).sort().join(' ');
      const me = (x, z) => { P.pos.set(x, 0.95, z); P.body.setTranslation(P.pos, true); };
      o.kindsListed = A().kinds.sort().join(' ');
      // (A change of hour or place is waited out for a few frames before the loops are asked to have followed it:
      // until the next frame the mix is still the old one, and they match that already.)
      // (And for three frames of the game itself: a long frame on the test machine once outlasted the wait, and the
      // old hour's mix was read as the new one's, D-119.)
      const fr = async (k) => { for (let i = 0; i < k; i++) await new Promise((res) => requestAnimationFrame(res)); };
      __wl.setTime(9); me(0, 0); await w(1200); await fr(3); o.day = await follows(); o.dayHeard = heard(); o.windGain = G('wind'); o.length = A().loops.wind.length; o.wavesStreet = G('waves');
      // The end of one pass runs into the start of the next: jump to 3 s before the end and it is still playing after.
      s.ambienceSeek('wind', o.length - 3); await w(5500); const a2 = A().loops.wind; o.looped = a2.playing && a2.gain > o.windGain * 0.8;
      me(0, 23); await w(1200); await fr(3); o.quay = await follows(); o.wavesQuay = G('waves');                       // at the water the waves are louder
      __wl.setTime(23); me(0, 0); await w(1200); await fr(3); o.night = await follows(); o.nightHeard = heard();
      __wl.setTime(19); await w(1200); await fr(3); o.evening = await follows(); o.eveningHeard = heard();
      await __wl.go('pub'); await w(1200); await fr(3); o.pub = await follows(); o.pubHeard = heard(); o.pubWind = G('wind'); o.pubPeople = __wl.area.npcs.length;
      s.on = false; o.off = await until(() => Object.values(A().loops).every((L) => L.gain === 0 && !L.playing), 25000);
      s.on = was; __wl.setTime(9); await __wl.go('town'); __wl.hud.menu(menu);
      // What the mix is made of, place by place and hour by hour (the rule itself, with nothing playing).
      const mix = (S) => Object.entries(__wl.airMix(S)).filter(([, v]) => v > 0.001).map(([k]) => k).sort().join(' '), far = { town: true, shore: 0.5, pubDoor: 60 };
      o.rule = { morning: mix({ ...far, hour: 9 }), afternoon: mix({ ...far, hour: 14 }), evening: mix({ ...far, hour: 19 }), night: mix({ ...far, hour: 23 }), dawn: mix({ ...far, hour: 6 }),
        byPub: mix({ ...far, hour: 20, pubDoor: 3 }), byPubShut: mix({ ...far, hour: 3, pubDoor: 3 }),
        pub: mix({ pub: true, indoors: true, hour: 20, crowd: 3, fire: 2 }), pubBusy: mix({ pub: true, indoors: true, hour: 21, crowd: 7, fire: 20 }), pubEmpty: mix({ pub: true, indoors: true, hour: 4, crowd: 0, fire: 20 }),
        house: mix({ indoors: true, hour: 14, crowd: 2 }) };
      const W = (S) => __wl.airMix(S); o.levels = { wavesFar: W({ ...far, hour: 9, shore: 0 }).waves, wavesNear: W({ ...far, hour: 9, shore: 1 }).waves, windIn: W({ indoors: true, hour: 9 }).wind, windOut: W({ ...far, hour: 9 }).wind, pubAt3m: W({ ...far, hour: 20, pubDoor: 3 }).pubOutside, pubAt13m: W({ ...far, hour: 20, pubDoor: 13 }).pubOutside };
      return o;
    });
    check(['block', 'click', 'counter', 'fall', 'heavy', 'hit', 'hurt', 'impact', 'knock', 'miss', 'reload', 'shot', 'shotFar', 'whiz'].every((k) => r.recorded.split(' ').includes(k)) && ['hit', 'heavy', 'block', 'knock', 'hurt', 'miss'].every((k) => r.kinds[k] === 'recorded:' + k),
      `the fight's and the gun's sounds are recordings (a blow, a heavy blow, a guard, a miss, wood, a blow taken, a fall, a counter; a shot near and far, a click, a reload, a round striking and one passing) (${JSON.stringify(r.kinds)})`);
    const Ru = r.rule || {}, Lv = r.levels || {};
    check(r.kindsListed === 'eveningHarbor eveningVillage fire pubCrowd1 pubCrowd2 pubMusic1 pubMusic2 pubOutside villageVoices villageWalk waves wind windNight'
      && Ru.morning === 'villageWalk waves wind' && Ru.afternoon === 'villageVoices waves wind' && Ru.evening === 'eveningHarbor eveningVillage waves wind' && Ru.night === 'waves windNight' && Ru.dawn === 'waves wind'
      && Ru.byPub === 'eveningHarbor eveningVillage pubOutside waves wind' && Ru.byPubShut === 'waves windNight'
      && Ru.pub === 'fire pubCrowd1 pubMusic1 waves wind' && Ru.pubBusy === 'pubCrowd1 pubCrowd2 pubMusic2 waves windNight' && Ru.pubEmpty === 'waves windNight' && Ru.house === 'waves wind',
      `the air is made of Matt's loops in layers: wind and waves always, the village by day and in the evening, the tavern through its wall near the door in its hours, and in the pub the crowd, the music and the fire (${JSON.stringify(Ru)})`);
    check(Lv.wavesNear > Lv.wavesFar * 2 && Lv.windIn < Lv.windOut * 0.5 && Lv.pubAt3m > Lv.pubAt13m && Lv.pubAt13m > 0,
      `the waves are louder at the water, the wind fainter indoors, the tavern louder at its door (${JSON.stringify(Lv)})`);
    check(r.day && r.night && r.evening && r.pub && r.quay && r.dayHeard === 'villageWalk waves wind' && (r.nightHeard || '').replace('pubOutside ', '') === 'waves windNight' && /eveningVillage/.test(r.eveningHeard) && r.wavesQuay > r.wavesStreet * 1.15 && r.pubWind < r.windGain * 0.5 && /pubMusic/.test(r.pubHeard) && r.length > 9,
      `in the game each loop follows that mix and the rest are silent: in the street at 9:00 (${r.dayHeard}), at 23:00 (${r.nightHeard}), at 19:00 (${r.eveningHeard}), on the quay (waves ${r.wavesQuay} against ${r.wavesStreet}), in the pub (${r.pubHeard}; ${r.pubPeople} people)`);
    check(r.looped && r.off, `a loop runs from the end of a pass into the start of the next and all of them stop with the sound switch off (${JSON.stringify({ looped: r.looped, off: r.off })})`);
  }
  // The sound test room (D-082; the plan: "One screen plays every sound in the game on demand, so each can be
  // approved, swapped or turned down by ear"), with Matt's twelve Ludo sounds in it, and the two new sounds of
  // rounds. Played out in the page by tools/sound-check.js. (Nothing here can say how anything sounds.)
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./sound-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the sound check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(r.list?.same && r.list.ambience.split(' ').sort().join(' ') === r.list.loops && r.opened?.button && r.opened.open && r.opened.menuHidden && r.opened.rows === r.list.listed.split(' ').length + r.list.ambience.split(' ').length,
      `every sound the game can play has a row in the sound test room, and it opens from the menu (${r.opened?.rows} rows: ${r.list?.listed}; the air: ${r.list?.ambience})`);
    const T = r.takes || {};
    check(r.ready && T.notReady === '' && T.yours === 'axeChop bandage bandsPull barBlock barDrop barHit barSwing block bodyDrag bodyIn boltOpen boltShut boxFall boxThud breakGlass breakGlassBody breakLantern breakLanternFire breakMug breakPlate cartRoll click coins companyShot dogBark dogBite dogGrowl dogWhimper dogYelp doorBolt doorClose doorOpen doorShut downMan downWoman fall fireBomb flareShot goUnder groanMan groanWoman gunOpen gunShut heavy hit homemadeShot hurtMan hurtWoman impact knifeHit knobPull land leverWork loadRound mend miss moanMan moanWoman painMan painWoman pickup pipeHit plateIn plateOut ragLit reload rifleShot rung screamMan screamWoman search shellIn shot shotFar shotgunShot shovelHit signCreak spearIn spearPull spearShot spearStick splash splat splatCrunch stepDirt stepGravel stepStone stepWood swim thrash waterOff whiz woodBlock woodDrop woodFall woodHit' && T.kenney === 'counter hurt knock' && T.none === 'dodge' && T.spare >= 20 && T.reload <= T.reloadTime && T.longest < 3.6 && T.held?.every((x) => x >= 3 && x <= 8),
      `every recording opens: Matt's Ludo sounds are what the game plays for ${T.yours}; Kenney's for ${T.kenney}; ${T.spare} spare takes wait in the room; the three that are kept going (a body dragged, the cart's wheels, somebody struggling in the water) are ${T.held?.join(', ')} s; the reload (${T.reload} s) fits inside the ${T.reloadTime} s it takes (${show({ none: T.none, notReady: T.notReady })})`);
    check(r.asInGame?.nothing === '' && r.asInGame.made === 'dodge' && r.take?.file === 'ludo_punch_light.ogg' && r.take.was === 'recorded' && r.madeUp?.was === 'made' && r.spare?.file?.startsWith('impactPunch_medium') && r.spare.used === false,
      `each row's buttons play what they say: a take as recorded, the made-up sound, a spare take, and what the game would play (made-up only for: ${r.asInGame?.made}) (${show({ take: r.take, spare: r.spare })})`);
    check(r.swapped?.plays === r.swapped?.want && r.allOff?.was === 'made' && r.back?.file === 'ludo_punch_light.ogg' && r.back.forgotten,
      `takes can be swapped: with only a spare ticked the game plays that one every time, with none ticked the made-up sound, and ticked back it is as it was (${show({ swapped: r.swapped?.plays, allOff: r.allOff })})`);
    check(r.volume && Math.abs(r.volume.gain - r.volume.own * 0.5) < 0.006 && r.volume.shown === '50%' && r.volume.made === 0.5 && r.verdicts?.shot === 'right' && r.verdicts.reload === 'wrong' && r.verdicts.note === 'too quiet' && r.verdicts.lit && r.unmarked,
      `each sound can be turned down (half on the slider is half the level, the made-up sound too), marked right or not right with a note, and unmarked again (${show({ volume: r.volume, verdicts: r.verdicts })})`);
    check(r.stored?.heavy === 0.5 && r.stored.shot === 'right' && r.stored.keys === 'heavy reload shot' && r.summary?.right && r.summary.wrong && r.summary.changed && r.summary.unjudged && r.summary.readsBack && r.reset?.choices === 0 && r.reset.stored === '{}' && r.reset.vol === '100',
      `the choices are kept in the browser, written out in words with a last line that reads back exactly, and "Back to the game's own" clears them (${show({ stored: r.stored, summary: r.summary })})`);
    check(r.quiet && r.night && r.nightQuieter && r.stopped && r.closed && !r.closed.open && r.closed.menu && r.closed.audition === null && r.closed.dayBack,
      `the room is quiet until something is played; an ambience can be heard at any hour (night at noon), turned down and stopped; Escape closes the room back to the menu and the hour's own air returns (${show(r.closed)})`);
    check(r.ground?.heard === 'shot impact' && r.ground.gain < 0.5 && r.ground.gain > 0.2 && r.sky?.heard === 'shot' && /^shot( impact)? whiz( impact)?$/.test(r.missed) && r.struck === 'shot' && /^shotFar( impact)? whiz( impact)?$/.test(r.farMiss) && r.atAnother === 'shot',
      `a round is heard striking what it hits (${r.ground?.dist} m off, quieter with distance; nothing when it meets nothing), and a shot that misses you is heard going past, and into whatever is behind you (D-138; near: ${r.missed}; far: ${r.farMiss}; one that hits you: ${r.struck}; at the ground: "${r.ground?.heard}" at ${r.ground?.gain}; at the sky: "${r.sky?.heard}")`);
    // Matt's 33 sounds of Dec 18 (D-085).
    const U = r.under || {}, St = r.steps || {};
    check(U.street === 'stone' && U.quay === 'stone' && U.beach === 'gravel' && U.earth === 'dirt' && U.boards === 'wood' && St.street === 'stepStone' && St.earth === 'stepDirt' && /stepGravel/.test(St.beach || '') && r.landed && r.door?.floor === 'stepWood',
      `a step sounds of what is under it: stone on the street, earth on the lane, shingle on the beach, boards indoors; and coming down onto the beach is heard landing (${JSON.stringify({ under: U, steps: St, landed: r.landed })})`);
    check(r.water === 'splash swim pickup' && r.dog === 'dogGrowl dogBark dogBite dogYelp' && r.dogFar === '' && /^box(Fall|Thud)$/.test(r.crate || '') && r.signs > 0 && r.creak && r.door?.through && r.door.heard === 'doorOpen doorClose',
      `the water, a pick-up, the dog's four voices (not from 70 m), a crate let fall (${r.crate}), a wooden sign pushed (${r.signs} of them creak), and the pub's door opening and shutting are all heard (${JSON.stringify({ water: r.water, dog: r.dog, door: r.door })})`);
    const O = r.others || {};
    check(O.near?.feet >= 3 && /stepStone/.test(O.near.heard || '') && O.farFeet === 0 && O.loud?.run[0] > O.loud.walk[0] && O.loud.run[1] > O.loud.walk[1] && ['Walk_Loop', 'Walk_F_Loop', 'Walk_Carry_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop'].every((c) => O.feetDown?.[c]?.length === 2),
      `other people's steps are heard: ${O.near?.feet} feet of someone walking past you on the street came down in a few seconds (${O.near?.heard}), none are told from 60 m off, a run is louder and carries further than a walk, and every walk and run has the two moments its feet come down`);
  }
  // How the hand holds each small thing (D-090). Played out in the page by tools/hold-check.js: with your own
  // hands, the smallest (the barkeep's) and the largest (the fisher's).
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./hold-check.js', import.meta.url), 'utf8'));
    const kinds = ['mug', 'jug', 'bowl', 'plate', 'candle', 'lantern', 'bottle'], hands = ['own', 'barkeep', 'fisher'];
    const byHandle = (h) => h.hold === 'handle' && h.through?.every(Boolean) && h.under && h.thumbOver && h.left < 0.1;
    const onHand = (h, pose) => h.hold === pose && h.under >= 3 && h.below;
    const good = (R) => !!R && kinds.every((k) => R[k]?.picked && R[k].inside?.length === 0) && byHandle(R.mug) && byHandle(R.jug) && onHand(R.bowl, 'cup') && onHand(R.plate, 'tray') && onHand(R.candle, 'tray')
      && R.lantern.hold === 'hook' && R.lantern.over && R.lantern.hooked && R.lantern.oneHand && R.bottle.hold === 'round';
    const wrong = hands.flatMap((t) => kinds.filter((k) => r[t]?.[k]?.inside?.length).map((k) => `${t}'s ${k}: ${r[t][k].inside}`));
    check(!r.error && hands.every((t) => good(r[t])) && r.barkeep.size < r.fisher.size * 0.9,
      `the hand holds each small thing as it is made to be held, and no finger is inside any of them, with hands of three sizes (${hands.map((t) => `${t} ${r[t]?.size}`).join(', ')}): a mug and a jug by the handle, the first two fingers through it (their ends at ${r.own?.mug?.tips} m from the mug's middle, inside its rod at ${r.own?.mug?.rod}), the other two under it and the thumb along the top; a bowl, a plate and a candle on the open hand; a lantern hung from the fist by its wire; a bottle round its body${r.error ? ' ' + r.error : ''}${wrong.length ? ' INSIDE ' + wrong.join('; ') : ''}`);
  }
  // Heads (D-090): the sides and the crown of every library head are drawn from views of their own, and a dyed
  // head is dyed all over its hair and nowhere on its lower face.
  {
    const r = await page2.evaluate(() => __wl.hairReport());
    const lib = Object.entries(r).filter(([n]) => n !== 'fisher'), dyed = lib.filter(([, h]) => h.dye);
    check(lib.length >= 11 && lib.every(([, h]) => h.inOwnViews >= 400) && dyed.length >= 6 && dyed.every(([, h]) => h.dye.scalp >= 0.8 && h.dye.sides >= 0.4 && h.dye.lowerFace <= 0.08),
      `the ${lib.length} library heads have views of their own for the sides and the crown (${Math.min(...lib.map(([, h]) => h.inOwnViews))} to ${Math.max(...lib.map(([, h]) => h.inOwnViews))} of a head's points are drawn from them), and dye takes all over the hair and not on the lower face (share of the scalp, the sides, the lower face: ${dyed.map(([n, h]) => `${n} ${h.dye.scalp} ${h.dye.sides} ${h.dye.lowerFace}`).join('; ')})`);
  }
  // Falls and fighting on the ground (D-091). Played out in the page by tools/ground-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./ground-check.js', import.meta.url), 'utf8'));
    const F = r.falls || {}, D = r.deaths || {}, T = r.trip || {}, G = r.ground || {}, O = r.groundOut || {}, A = r.fresh || {}, B = r.tired || {}, S = r.struckDown || {};
    check(!r.error && F.front?.clip === 'Hit_Knockback' && !F.front.prone && F.front.away > 0.4 && F.front.headUp < 0.4 && F.behind?.clip === 'Fall_Front' && F.behind.prone && F.behind.away > 0.5 && F.behind.headUp < 0.45 && F.side?.away > 0.4 && F.side.headUp < 0.4
      && D.behind?.limp && D.behind.away > 0.1 && D.behind.headUp < 0.6 && D.front?.limp && D.front.away > 0.3 && D.front.headUp < 0.6 && D.behind.state === 'dead',
      `people fall the way the blow goes: knocked down from in front they land on their back with their head ${F.front?.away} m beyond their feet away from it, from the side ${F.side?.away} m, and from behind forward onto their face, ${F.behind?.away} m; killed, they go limp, and their head comes to lie away from whoever did it: from behind ${D.behind?.away} m forward of where they stood, from in front ${D.front?.away} m back${r.error ? ' ' + r.error : ''}`);
    check(r.rise?.up && r.rise.headUp > 1.3 && !r.rise.prone && F.behind?.up === 'Rise_Front' && F.front?.up === 'LayToIdle', `someone lying face down gets up again from there (head ${r.rise?.headUp} m up afterwards)`);
    check(T.ran && T.tripped && T.clip === 'Fall_Front' && T.on > 0.5 && T.headUp < 0.45 && T.hurt > 1 && T.hurt < 6 && T.up,
      `a mug thrown at the legs of someone running trips them: forward onto their face ${T.on} m further on, ${T.hurt} health off, and they get up again (${JSON.stringify(T)})`);
    check(F.front?.touchable && F.front.low && G.locked && G.pitch < -0.6 && G.stoop && G.drop >= 0.5 && G.tall === 0.3 && G.midUp < 0.4 && G.landed && G.damage > 2 && G.hits >= 1 && G.stillDown,
      `locked on to someone knocked down, your view goes down to them (${G.pitch} radians); a blow takes you down on a knee beside them (eyes ${G.drop} m lower) and lands on them on the ground (${G.damage} health off) and they stay down longer (${JSON.stringify({ ...G, touchable: F.front?.touchable, low: F.front?.low })})`);
    check(O.state === 'down' && !O.dead && !O.alive && O.limp && O.moved < 0.5, `the blow that takes the last health of someone on the ground leaves them lying where they are, limp, knocked out and not dead (${JSON.stringify(O)})`);
    check(A.down && A.drop > 1.1 && A.roll > 0.4 && !A.canFight && A.low && A.helpless && A.moved < 0.1 && !A.attack && A.rose && A.dropAfter < 0.1 && A.spare && r.spared && r.guarded,
      `knocked down, your eyes go ${A.drop} m down and your view lies over; you cannot walk or strike; you get up, and for a moment after nothing floors you again; a blow taken on your guard never does (${JSON.stringify(A)})`);
    check(A.count >= 3 && A.count <= 8 && B.down && B.rose && B.count >= A.count * 1.6, `getting up takes ${A.count} taps of Space fresh and ${B.count} with no stamina left`);
    check(S.clip === 'Melee_Hook' && S.landed && S.hurt > 0 && S.stillDown, `while you are down, someone fighting you swings down at you and it lands (${JSON.stringify(S)})`);
  }
  // Things that break, thrown things as blows, and Hold from the pack (D-091). Played out by tools/throw-check.js.
  {
    // (Fire as it was before the table, D-113: this check's numbers are the old rules'; the table has its own check.)
    await page2.evaluate(() => { window.__frWas = __wl.fireRules.on; __wl.fireRules.on = false; });
    const r = await page2.evaluate(fs.readFileSync(new URL('./throw-check.js', import.meta.url), 'utf8')).finally(() => page2.evaluate(() => { __wl.fireRules.on = window.__frWas; }));
    const K = r.breaks || {}, kinds = ['bottle', 'mug', 'plate', 'jug', 'lantern'], Bl = r.blows || {}, H = r.hard || {}, N = r.onBody || {};
    const bad = kinds.filter((k) => !(K[k]?.held && K[k].broke && K[k].gone && K[k].pieces === K[k].wanted && K[k].far > 1.5 && K[k].sound === K[k].wantSound && K[k].inPack === 0));
    check(!r.error && bad.length === 0 && K.bowl?.held && !K.bowl.broke && r.flying === 0 && r.shards >= 50,
      `a bottle, a mug, a plate, a jug and a lantern taken from the pack into the hand and thrown each break where they land (${kinds.map((k) => `${k} ${K[k]?.far} m off in ${K[k]?.pieces} pieces, "${K[k]?.sound}"`).join('; ')}); a wooden bowl does not; the pieces come to rest${kinds.filter((k) => K[k]?.why).map((k) => `; the ${k} took a second throw, the first having come to this: ${JSON.stringify(K[k].why)}`).join('')}${bad.length ? ' NOT: ' + bad.join(', ') + ' ' + JSON.stringify(K) : ''}${r.error ? ' ' + r.error : ''}`);
    check(r.dropped?.r === true && !r.dropped.broke, 'a plate dropped from the pack does not break');
    check(H.mug > 3 && H.mug < 5 && H.jug > H.mug && H.crate > 10 && Bl.trip?.tripped && Bl.trip.floored && Bl.trip.limb === 'leftLeg' && Bl.trip.damage > 2 && Bl.trip.damage < 5 && !Bl.legStanding?.tripped && !Bl.legStanding.floored && Bl.out?.out && !Bl.out.floored && Bl.floor?.floored && !Bl.floor.out && Bl.crate?.floored && Bl.crate.damage > 7,
      `a thrown thing is a small blow by one rule: a mug lands as hard as ${H.mug?.toFixed(1)}, a jug ${H.jug?.toFixed(1)}, a crate ${H.crate?.toFixed(1)}; on the leg of someone running it trips them and of someone standing it does not; with the dice low it knocks them down, or out if it was on the head (${JSON.stringify(Bl)})`);
    check(N.broke && N.on && N.hurt > 1 && N.hurt < 6 && N.sound === 'breakGlassBody', `a bottle thrown at someone ${N.far} m off breaks on them (${N.hurt} health off, on the ${N.part}) with the sound of glass on a body`);
  }
  // How things are thrown, the lantern's fire, people alight, and a crash as a distraction (D-091 build 2).
  // Played out in the page by tools/fire-check.js.
  {
    // (Fire as it was before the table, D-113: this check's numbers are the old rules'; the table has its own check.)
    await page2.evaluate(() => { window.__frWas = __wl.fireRules.on; __wl.fireRules.on = false; });
    const r = await page2.evaluate(fs.readFileSync(new URL('./fire-check.js', import.meta.url), 'utf8')).finally(() => page2.evaluate(() => { __wl.fireRules.on = window.__frWas; }));
    const T = r.throws || {}, over = (t) => t && t.style === 'overhand' && t.began && t.act === 'throw' && t.heldStill && t.took > t.wind - 0.06 && t.took < t.wind + 0.2 && t.up > 0.2 && t.tumble > 6 && t.flat < 4 && t.speed > 8 && t.flying;
    check(!r.error && over(T.bottle) && over(T.mug) && T.plate?.style === 'flick' && T.plate.began && T.plate.heldStill && T.plate.side < -0.15 && T.plate.flat > 15 && T.plate.tumble < 4 && T.plate.speed > 8 && T.plate.took > T.plate.wind - 0.06 && T.plate.took < T.plate.wind + 0.2,
      `a throw is drawn back and let go a moment later: a bottle and a mug go overhand (up ${T.bottle?.up} m beside your head, away after ${T.bottle?.took} s, tumbling end over end at ${T.bottle?.tumble} radians a second); a plate is flicked from across your body (${T.plate?.side} m to the left first, away after ${T.plate?.took} s, spinning flat at ${T.plate?.flat})${r.error ? ' ' + r.error : ''} (${JSON.stringify(T)})`);
    const F = r.fire || {};
    check(r.noFire?.fires === 0 && r.noFire.sound === 'breakLantern' && F.fires === 1 && F.sound === 'breakLanternFire' && F.far > 1.5 && F.cards >= 15 && F.parts?.pools === 1 && F.parts.tongues >= 10 && F.parts.smoke >= 4 && F.parts.flashes === 1 && F.hurtYou > 3 && F.hurtYou < 12 && r.walkedIn?.alight && r.walkedIn.flames && r.walkedIn.legsFirst && r.burnedOut?.fires === 0 && r.burnedOut.marks >= 1,
      `a thrown oil lantern that breaks starts a small fire when its oil catches (${F.far} m off, with its own sound, drawn as a pool of burning oil with ${F.parts?.tongues} tongues of flame standing in it, ${F.parts?.smoke} lumps of smoke, sparks, and a flash as it catches: ${F.cards} pieces) and none when it does not; standing in it costs ${F.hurtYou} health a second; someone who walks into it is alight from the feet up; it burns out and leaves a scorch (${JSON.stringify({ noFire: r.noFire, fire: F, walkedIn: r.walkedIn, burnedOut: r.burnedOut })})`);
    const A = r.alight || {};
    check(A.alight && A.state === 'burn' && A.phase === 'run' && !A.water && A.spread0 < 0.1 && A.clip === 'Panic_Run' && A.ranFar > 1 && A.flames && A.fires === 0 && A.roll > 9 && A.untouchable && A.bystanderRan && A.how === 'rolled'
      && A.spread > 0.12 && A.spread < 0.6 && A.hurt > 5 && A.hurt < 40 && A.burns >= 1 && A.char > 0.03 && A.alive && A.up && !A.stillAlight && A.tilt < 0.05,
      `a lantern thrown at someone sets them alight where it lands: the fire starts small (${A.spread0} of the way over them), they run about in panic (${A.ranFar} m), throw themselves down and roll over and over; the roll puts it out with the fire ${A.spread} of the way over them, ${A.hurt} health gone, and they get up with ${A.burns} patches of burned flesh; no fire is left under them, nothing else lands on them as they roll, and whoever stood near runs (${JSON.stringify(A)})`);
    const E = r.engulfed || {};
    check(E.died && E.rolls >= 2 && E.runs >= 2 && E.secs > E.engulf && E.mean > 0.95 && E.burningOn && E.outAfter && E.burns >= E.most - 4 && E.char > 0.85 && E.lying < 0.5 && E.crime === 'killing' && E.cardsMost >= 24 && E.skin === 1 && E.tonguesMost >= 24 && E.glow > 0.5 && E.glowAfter === 0,
      `someone whose rolls do not put it out is up and running again and down again (${E.rolls} rolls), the fire spreading all the while, a skin of fire on them with up to ${E.tonguesMost} soft flames standing on it; after ${E.secs} s it is all over them and they die of it; the body burns on and is left with ${E.burns} patches of burned flesh, ${E.char} of the way to black, and it is a killing (${JSON.stringify(E)})`);
    const K = r.killed || {};
    check(K.dead && K.secs < 3 && K.spreadAtDeath < 0.9 && K.burning && K.spreadAfter >= 1 && K.outAfter && K.burns >= 10 && K.lying < 0.5,
      `fire kills: someone with almost no health left, set alight, is dead in ${K.secs} s, not knocked out, and the body burns on until the fire is all over it (${JSON.stringify(K)})`);
    const Tk = r.taken || {};
    check(Tk.lit && Tk.alight && Tk.gone && Tk.stops && Tk.out && Tk.runs, `somebody alight who goes through a door takes the fire with them, and nothing touches the body they no longer have (${JSON.stringify(Tk)})`);
    const Wt = r.water || {};
    check(Wt.spots > 3 && Wt.goal && Wt.phases === 'run' && Wt.out && Wt.how === 'water' && Wt.deep >= 0.35 && Wt.alive && Wt.steam,
      `someone set alight near the water runs for it and is put out the moment they are ${Wt.deep} m deep in it, ${Wt.secs} s later, with a burst of steam (${JSON.stringify(Wt)})`);
    const G = r.drifter || {}, Dg = r.dog || {};
    check(r.glance?.heard && r.glance.turned > 0.3 && r.glance.stayed && G.stateWas === 'act' && G.went && G.nearest < 2.5 && G.back && !G.alarmed && Dg.went && Dg.there && Dg.nearest < 1.5,
      `a crash draws them: a townsperson turns their head to it (${r.glance?.turned} radians) and stays put; the drifter leaves his camp, walks to within ${G.nearest} m of where it was ${G.from} m off, and goes back without having seen you; the dog trots over and noses about (${JSON.stringify({ drifter: G, dog: Dg })})`);
  }
  // The fire-damage table (D-093): Matt's numbers for a molotov and an oil lantern, off unless it is turned on.
  // Played out in the page by tools/firetable-check.js. (How many die of it is measured apart, in thousands, by
  // tools/fire-trials.js; here it is the rules, with the dice held.)
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./firetable-check.js', import.meta.url), 'utf8'));
    if (r.error) console.log('  fire table check error:', r.error, 'at', r.stage);
    const show = (o) => JSON.stringify(o), L = r.lantern || {}, Mo = r.molotov || {};
    check(!r.error && r.stage === 'done' && r.off && r.off.on === true && r.off.menu === null && r.off.table,
      `the fire-damage table ships switched on (D-113), with no switch for it left in the menu, and Matt's numbers as he gave them (${show(r.off)}${r.error ? '; ' + r.error : ''})`);
    check(r.classic?.alight && !r.classic.engulfed && r.classic.source === null && r.classic.spread === 0.03 && r.classic.ground === 0 && r.classicDud && !r.classicDud.alight && r.classicDud.ground === 0,
      `off, fire is as it was: whoever a lantern breaks on is alight by the old rules, and one lantern in ten does not light at all (${show(r.classic)})`);
    check(L.caughtEngulfed?.alight && L.caughtEngulfed.engulfed && L.caughtEngulfed.source === 'oil_lantern' && L.caughtEngulfed.spread === 0.5 && L.caughtPlain?.alight && !L.caughtPlain.engulfed && L.caughtPlain.spread === 0.03
      && L.spared && !L.spared.alight && L.spared.ground === 1 && L.spared.spared && L.head?.alight && L.legs?.alight && L.legs.engulfed && L.legsSpared && !L.legsSpared.alight && L.legsSpared.ground === 1,
      `on, an oil lantern that breaks on someone's body or head sets them alight 60 times in 100 and engulfs 25 in 100 of those (half of them alight at once); at the legs it is a splash, 20 and 5; someone it spares has the fire at their feet (${show({ spared: L.spared, legs: L.legs })})`);
    check(Mo.caughtEngulfed?.alight && Mo.caughtEngulfed.engulfed && Mo.caughtEngulfed.source === 'molotov' && Mo.caughtPlain?.alight && !Mo.caughtPlain.engulfed && Mo.spared && !Mo.spared.alight && Mo.spared.ground === 1 && Mo.legs?.alight && Mo.legs.engulfed && Mo.legsSpared && !Mo.legsSpared.alight,
      `a molotov's entry (there is none to throw yet: the check names it): 90 in 100 alight and 50 in 100 of those engulfed on a direct hit, 35 and 10 at the legs`);
    check(r.sparedStays && !r.sparedStays.alight && r.sparedStays.fires === 1 && r.alwaysLights && !r.alwaysLights.alight && r.alwaysLights.ground === 1 && r.alwaysLights.rules === 'oil_lantern',
      `each person has one chance with each fire: spared by it, they stand in it and do not catch; and with the table on a lantern that breaks always lights, its chances being the entry's (${show(r.alwaysLights)})`);
    const Sp = r.splash || {}, Pu = r.puddle || {};
    check(Sp.caught?.near && !Sp.caught.nearEngulfed && !Sp.caught.far && Sp.caught.tried === 'true,false' && Sp.caught.fires === 1 && Sp.spared && !Sp.spared.near && Sp.spared.tried === 'true,false' && Sp.lantern?.near && Sp.lantern.nearEngulfed
      && Pu.unlucky === false && Pu.unluckyLater === false && Pu.lucky && Pu.luckyFrom === 'oil_lantern' && !Pu.luckyEngulfed,
      `a near miss splashes whoever is within a metre and a half (by the entry's splash chances) and nobody further off; someone who steps into the burning oil has the same one chance (${show({ splash: Sp.caught, puddle: Pu })})`);
    const Co = r.cost || {}, near = (c) => c && Math.abs(c.lost - c.sums) <= Math.max(0.6, c.sums * 0.12);
    check(near(Co.old) && near(Co.lantern) && near(Co.lanternEngulfed) && near(Co.molotov) && near(Co.molotovEngulfed) && Co.lantern.lost > Co.old.lost * 1.3 && Co.molotov.lost > Co.lantern.lost * 1.7 && Co.lanternEngulfed.lost > Co.lantern.lost * 4 && Co.molotovEngulfed.lost > Co.molotov.lost * 1.8
      && Co.lanternEngulfed.start === 0.5 && Co.lanternEngulfed.spread >= 0.99 && Co.lantern.spread < 0.3,
      `what two seconds alight cost, in the game and by the sums: the old rules ${Co.old?.lost} (${Co.old?.sums}), a lantern ${Co.lantern?.lost} (${Co.lantern?.sums}), a molotov ${Co.molotov?.lost} (${Co.molotov?.sums}); engulfed, with the fire all over them inside two seconds, ${Co.lanternEngulfed?.lost} (${Co.lanternEngulfed?.sums}) and ${Co.molotovEngulfed?.lost} (${Co.molotovEngulfed?.sums})`);
    const Fu = r.full || {};
    check(Fu.table?.alive && Fu.table.state !== 'dead' && Fu.table.health > 50 && Fu.tableWeak && !Fu.tableWeak.alive && Fu.tableWeak.state === 'dead' && Fu.old && !Fu.old.alive && Fu.old.state === 'dead',
      `by the table the fire being all over someone does not kill them by itself, their health does (alive a second later with ${Fu.table?.health} health; dead when they had 4); before the table it killed at once, and with the table off it still does`);
    const Pa = r.paper || {}, off = (g, w) => Math.abs(g - w) <= 0.03;
    check(Pa.lantern && off(Pa.lantern[0], 0.45) && off(Pa.lantern[1], 0.15) && off(Pa.molotov[0], 0.70) && off(Pa.molotov[1], 0.25) && Math.abs(Pa.fall - Pa.model[0]) < 0.03 && Math.abs(Pa.rise - Pa.model[1]) < 0.03,
      `the tuning: played out on paper by the game's own sums, a direct hit kills ${Math.round(100 * Pa.lantern?.[0])}% with no water and ${Math.round(100 * Pa.lantern?.[1])}% within reach of it for a lantern (the table asks 45 and 15), ${Math.round(100 * Pa.molotov?.[0])}% and ${Math.round(100 * Pa.molotov?.[1])}% for a molotov (70 and 25); the fall and the getting up are as long as the sums take them to be (${Pa.fall} s, ${Pa.rise} s)`);
  }
  // Factions and reputation (step 6, D-092; the plan doc's "Step 6"). Played out in the page by
  // tools/standing-check.js: both favors, a seen and an unseen theft from the stall, a private room, a gun, fading.
  // (The numbers are the build's first guesses, for Matt to tune by play: a check that names one says so.)
  {
    // (Fire as it was before the table, D-113: this check's numbers are the old rules'; the table has its own check.)
    await page2.evaluate(() => { window.__frWas = __wl.fireRules.on; __wl.fireRules.on = false; });
    const r = await page2.evaluate(fs.readFileSync(new URL('./standing-check.js', import.meta.url), 'utf8')).finally(() => page2.evaluate(() => { __wl.fireRules.on = window.__frWas; }));
    if (r.error) console.log('  standing check error:', r.error, 'at', r.stage);
    const show = (o) => JSON.stringify(o), allNeutral = (w) => w && w.council === 'Neutral' && w.cult === 'Neutral' && w.town === 'Neutral';
    check(!r.error && r.stage === 'done', `the standing check ran to its end${r.error ? ': ' + r.error : ''} (${r.stage})`);
    const D1 = r.dayOne || {};
    check(allNeutral(D1.words) && D1.sheet && !D1.numbers,
      `day one: you are Neutral with the Council, the Cult and the townsfolk, and the Tab sheet says so in words, with no numbers (${show(D1.words)})`);
    const Pm = r.pamphlets || {};
    check(Pm.offer?.who === 'faye' && /Faye: E talk/.test(Pm.offer.prompt) && /Welcome! Have you had your guide\?/.test(Pm.offer.said) && Pm.offer.tone === 'neutral' && Pm.onceAnHour && Pm.asked && /tiniest favor/.test(Pm.ask) && Pm.state === 'on' && Pm.given === 3,
      `Faye, at her table, greets you the plain way when you first look at her (once a game hour, not every time), and asks her favor: three guides in your pack (${show({ prompt: Pm.offer?.prompt, said: Pm.offer?.said, given: Pm.given })})`);
    check(Pm.townsperson?.ok && /From you\? Sure, I guess\./.test(Pm.townsperson.said) && Pm.townsperson.left === 2 && Pm.eli?.ok && /Same one, is it\? I’ll keep it with the other/.test(Pm.eli.said) && Pm.eli.left === 1
      && Pm.junie?.ok && /wipe my ass with it/.test(Pm.junie.said) && Pm.junie.left === 1 && Pm.junie.placed === 2 && /Ask Junie for work/.test(Pm.junieAfter)
      && /Odessa: E talk/.test(Pm.herFavorFirst) && Pm.odessa?.ok && /carrying her paper/.test(Pm.odessa.said) && Pm.odessa.left === 1 && Pm.odessaMinds === 'slight' && Pm.odessaCold?.tone === 'cold' && /nothing for you today/.test(Pm.odessaCold.said) && Pm.odessaCold.offers === ''
      && Pm.second?.ok && Pm.second.left === 0 && Pm.second.placed === 3,
      `handing them out: a townsperson and Eli take one; Junie will not (and is not asked twice); Odessa will not, remembers it, turns cold and has no favor to ask of you; a third taker makes three (${show({ notes: Pm.notes, odessa: Pm.odessaCold })})`);
    check(Pm.giverDied?.state === 'ended' && Pm.giverDied.note === 'Faye is dead. There’s nobody left to hand out pamphlets for.' && Pm.giverDied.unchanged,
      `if the giver dies part-way the favor ends with a note and no change in standing (${show(Pm.giverDied)})`);
    check(/Tell Faye/.test(Pm.tell) && Pm.told && /star by your name/.test(Pm.done?.said) && Pm.done.state === 'done' && Pm.done.words.cult === 'Liked' && Pm.done.words.council === 'Neutral' && Pm.done.vals.cult === 30 && Pm.done.vals.council === -8 && Pm.done.vals.town === 0
      && Pm.done.notes.join('|') === 'The Cult thinks better of you.|The Council thinks less of you.' && Pm.done.sheet && /favorite associate/.test(Pm.warm) && Pm.onceOnly === '',
      `told that three are placed, Faye is pleased: the Cult thinks better of you (Liked, on the sheet too) and the Council a little less, each with its note; she greets you warmly now, and the favor is not offered twice (${show(Pm.done?.vals)})`);
    const Fd = r.fading || {};
    check(Fd.three?.vals.cult === 21 && Fd.three.vals.council === 0 && Fd.three.words.cult === 'Liked' && Fd.three.odessa === 'neutral' && Fd.four?.vals.cult === 18 && Fd.four.words.cult === 'Neutral' && Fd.four.notes.join('|') === 'The Cult thinks less of you.'
      && Fd.memories?.killing && !Fd.memories.oldBeating && Fd.memories.beating,
      `days go by: standing creeps back towards the middle (the Cult ${Fd.before?.cult}, then ${Fd.three?.vals.cult} after three days and ${Fd.four?.vals.cult} after four, with a note as Liked becomes Neutral; the Council back to 0); Odessa's slight is forgotten in three days, a beating someone saw in twenty, a killing never (${show(Fd.memories)})`);
    const Bn = r.banner || {};
    check(Bn.hungBefore === 2 && Bn.noPromptYet && /Odessa: E talk/.test(Bn.offer?.prompt) && Bn.asked && /rag by the square/.test(Bn.ask) && Bn.state === 'on' && /Cult banner: E pull down \(Steal\)/.test(Bn.near?.prompt) && Bn.near.witnesses === 0
      && Bn.unseen?.pull?.seen === 0 && Bn.unseen.has === 1 && Bn.unseen.hung === 1 && Bn.unseen.cult === 0 && /Nobody who minds saw/.test(Bn.unseen.said),
      `Odessa's favor: asked, you can take hold of a Cult banner at the square (not before) and pull it down; the cloth is gone from its post and in your pack; with nobody watching the Cult thinks no less of you (${show(Bn.unseen)})`);
    check(/Give Odessa the banner/.test(Bn.give) && Bn.gave && /It goes in the stove tonight\. If anyone asks, the wind had it/.test(Bn.done?.said) && Bn.done.state === 'done' && Bn.done.has === 0 && Bn.done.words.council === 'Liked' && Bn.done.vals.council === 30 && Bn.done.notes.join('|') === 'The Council thinks better of you.' && /Walk with me a minute/.test(Bn.warm) && Bn.onceOnly === '',
      `brought to Odessa, the banner is hers: the Council thinks better of you (Liked), she greets you warmly, and the favor is not offered twice (${show(Bn.done?.vals)})`);
    check(Bn.seenBy?.includes('faye') && Bn.seen?.pull?.faye && Bn.seen.cult === -8 && Bn.seen.fayeMinds === 'slight' && Bn.seen.flagged && /That banner was hand-stitched\. I’m not angry\./.test(Bn.fayeLine) && /I’ll make another/.test(Bn.fayeLine) && !/hand-stitched/.test(Bn.fayeOnce) && Bn.seen.notes.join('|') === 'The Cult thinks less of you.' && Bn.fayeCold?.tone === 'cold' && /I forgive you/.test(Bn.fayeCold.said),
      `the same with Faye watching: the Cult thinks a little less of you, and she takes it personally ("${Bn.seen?.said}"), cold to you afterwards ("${Bn.fayeCold?.said}")`);
    const Sl = r.stall || {};
    check(Sl.out?.join(',') === 'ammo_box-stall,bandage-stall,lantern-stall' && Sl.owner === 'amos,amos,amos' && Sl.rest && Sl.nextDay?.length === 3 && Sl.evening === 0,
      `Amos's stall: three things of value lie on its counter in his hours (${Sl.out}), all his; what was taken is set out again the next morning, and after six in the evening the counter is bare`);
    check(/Bandage: E Steal, hold E carry/.test(Sl.unseen?.prompt) && Sl.unseen.witnesses === 0 && /Stole the bandage.*Nobody saw/.test(Sl.unseen.said) && Sl.unseen.has > 0 && Sl.unseen.town === Sl.unseen.town0 && Sl.unseen.amos === 'neutral' && Sl.unseen.last === 'theft:0' && Sl.unseen.gone.includes('bandage'),
      `a theft nobody sees: the prompt says "steal", the bandage is yours, Goodhaven thinks no less of you and Amos is none the wiser (${show(Sl.unseen)})`);
    check(Sl.seenBy >= 1 && /Stole the box of \.38 rounds/.test(Sl.seen?.said) && Sl.seen.rounds === 6 && Sl.seen.town === -12 && Sl.seen.amos === 'cold' && Sl.seen.watcher === 'theft' && Sl.seen.notes.join('|') === 'The townsfolk think less of you.' && Sl.cold?.tone === 'cold' && /Keep walking|We know what you did|Not near my door/.test(Sl.cold.said),
      `a theft that is seen: Goodhaven thinks less of you (${Sl.seen?.town}), Amos is told and is cold to you, and so is the townsperson who saw it ("${Sl.cold?.said}")`);
    check(Sl.held?.owner === 'amos' && Sl.held.town === Sl.dayTown && !Sl.carried?.owner && Sl.carried.free && Sl.carried.dropped === 'bandage' && Sl.carried.renamed && Sl.carried.gone.includes('bandage')
      && Sl.breakSeenBy >= 1 && Sl.broke?.town === -6 && Sl.broke.last === 'broke' && Sl.broke.gone && !Sl.broke.back,
      `in your hands an owned thing is still its owner's until you have carried it off (four metres: then it is taken, seen or not); and breaking what is someone's where it is seen is a smaller offence (${Sl.broke?.town}; in hand ${show(Sl.held)}; carried off ${show(Sl.carried)}; broken ${show(Sl.broke)}, seen by ${Sl.breakSeenBy})`);
    const Gn = r.gun || {};
    check(Gn.drawn?.ran && /Put that away|Not in the square/.test(Gn.drawn.said) && Gn.drawn.town === 0 && Gn.drawn.farStays && Gn.seenBy >= 1 && Gn.fired?.town === -5 && Gn.fired.last === 'gunfire' && Gn.fired.farMinds === 'slight' && Gn.again === -5 && Gn.unseenBy === 0 && Gn.unseen === -5,
      `a gun in town: in your hand it sends whoever is near and sees it backing off, with a word about it ("${Gn.drawn?.said}"), and is no crime; fired where someone sees, Goodhaven thinks less of you (${Gn.fired?.town}, seen by ${Gn.fired?.lastNow?.seen} of ${Gn.seenBy}), once for a burst of shots (${Gn.again}), and not at all unseen (${Gn.unseen}, ${Gn.unseenBy} looking${Gn.lookers?.length ? ', after ' + Gn.lookers.join(' and ') + ' had been turned away' : ''})`);
    const Jb = r.job || {};
    check(Jb.full?.done === 20 && Jb.full.town === 10 && Jb.onTheWay?.held && Jb.onTheWay.cost === 0 && Jb.walkedOff?.walked && Jb.walkedOff.cost === -12 && Jb.none?.town === 7 && /Junie: E talk/.test(Jb.refused?.prompt) && Jb.refused.talked && /I saw what you did\. No work for you here/.test(Jb.refused.said),
      `the crate job: a full shift and Goodhaven thinks better of you (+${Jb.full?.town}); work taken and none done costs a little; a crate carried on the job's way is no theft and one walked off with (${Jb.walkedOff?.at} m west of the stall) is; and Junie has no work for someone she saw steal (${show(Jb)})`);
    const Ht = r.hated || {};
    check(Ht.vals?.council === -70 && Ht.vals.town === -40 && Ht.words.council === 'Hated' && Ht.words.town === 'Wary' && Ht.notes.join('|') === 'The Council thinks less of you.|The townsfolk think less of you.' && Ht.sheet
      && Ht.odessa?.tone === 'refuse' && /nothing to say to you/.test(Ht.odessa.said) && /wants nothing to do with you/.test(Ht.odessa.prompt) && Ht.odessa.offers === '',
      `a killing of one of the Council's that is told: the largest drop with the Council (Hated), and Goodhaven's as well (Wary); someone who hates you will not talk ("${Ht.odessa?.said}")`);
    check(r.saved?.v?.council === 22 && r.saved.v.cult === -8 && r.saved.v.town === 10 && r.saved.favors?.join(',') === 'done,done' && r.saved.stall && r.saved.warned,
      `standing, the favors, the stall and who has warned you are in the save, with the memories (${show(r.saved)})`);
    const Rm = r.rooms || {};
    check(Rm.pub?.common === null && Rm.pub.freeBed === null && Rm.pub.landing === null && Rm.pub.sleep && Rm.pub.faye === 'pub-faye' && Rm.pub.lottie === 'pub-lottie' && Rm.pub.keeper === 'lottie' && /lantern:lottie/.test(Rm.pub.owned) && Rm.pub.freeJunk > 5
      && Rm.store?.shopByDay === null && Rm.store.backByDay === 'store-back' && Rm.store.shopAtNight === 'store-front' && Rm.home?.things > 0 && Rm.home.owned === Rm.home.things,
      `private rooms: the pub's common room and its free bed are open (you can sleep in it) and the bedsides of Faye's and Lottie's beds are theirs; the pub's lanterns are Lottie's and its mugs and bottles nobody's; the store's shop is open by day and shut at night, its back room private always; everything in the house is its owners'`);
    check(Rm.warned?.warned && Rm.words?.every(Boolean) && Rm.warned.cost === 0 && Rm.stayed && !Rm.stayed.warned && Rm.stayed.replies >= 2 && Rm.stayed.cost === -6 && Rm.stayed.minds === 'cold' && Rm.onceAVisit === -6
      && Rm.back && !Rm.back.warned && Rm.back.cost === -12,
      `caught in the house: ${Rm.warned?.by} tells you to leave first, at no cost ("${Rm.warned?.said}"); you stay, they say so to your face ("${Rm.stayed?.said}"), and walking off costs with their group (${Rm.stayed?.group} ${Rm.stayed?.cost}), once for the visit; come back and there is no second warning (${Rm.back?.cost} in all${Rm.back?.why ? '; nobody caught you the second time: ' + show(Rm.back.why) : ''})`);
    const Lk = r.looks || {};
    check(Lk.fixed && Lk.distinct === 9 && Lk.clashKey === 0 && Lk.clashPair === 0 && Lk.outfits === 'council_member,recruiter,barkeep,trader,harbor_hand,fisher,dockhand,salvager,watchwoman',
      `the six have fixed looks of their own (${Lk.outfits}), and none of the first 200 townsfolk is given the same outfit with the same head`);
  }
  // Step 7, save and load (D-095; the choices are Matt's, Dec 19). tools/save-check.js: the step's own test (save
  // partway through one of step 6's favors, load, finish it), and round it every rule of the step.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./save-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  save check error:', r.error || r.cleanup, 'at', r.stage);
    const show = (o) => JSON.stringify(o);
    const Pw = r.partway || {}, Nm = r.named || {}, Ld = r.load || {}, Fn = r.finish || {};
    check(!r.error && !r.cleanup && r.stage === 'done', `the save check ran to its end (${r.stage})`);
    check(Pw.asked && Pw.gave && Pw.put && Pw.favor === 'on' && Pw.given === 1 && Pw.pamphlets === 2 && Nm.ok && Nm.listed === 1 && Nm.kind === 'manual' && Nm.name === 'check: partway' && Nm.who && Nm.place === 'town' && Nm.day === 5 && Nm.minutes === 552 && Nm.v === 8 && Nm.newestFirst && Nm.holds && Nm.leavesOut?.length === 0,
      `partway through Faye's favor (asked, one pamphlet placed, two in the pack) the game is saved under a name: the list shows the name, whose game it is, the place and day ${Nm.day}, ${Math.floor(Nm.minutes / 60)}:${String(Nm.minutes % 60).padStart(2, '0')}, and the save holds the game and none of the device's settings (${show(Nm)})`);
    check(Ld.loaded && Ld.differed && Ld.same && !Ld.menu && Ld.eliAlive && Ld.playerUp && /Loaded .check: partway.: day 5, 9:12/.test(Ld.said) && Ld.ms < 20000,
      `then everything is changed (another pamphlet placed, standing, two more dead, the pack, money, the name, health, the hour, the place) and the save is loaded where the game stands, in ${Ld.ms} ms: it is all as it was saved, the thing put down lying where it lay (${show(Ld.back)})`);
    check(Fn.notTwice && Fn.g2 && Fn.g3 && /Tell Faye/.test(Fn.tell || '') && Fn.told && Fn.state === 'done' && Fn.placed === 3 && Fn.left === 0 && Fn.cult === 30 && Fn.word === 'Liked',
      `and the favor is finished from there: whoever had a pamphlet is not offered another, two more are placed, Faye is told, and the Cult thinks better of you (${show(Fn)})`);
    const Qk = r.quick || {}, Au = r.auto || {};
    check(/^Saved\.$/.test(Qk.said) && Qk.kind === 'quick' && /Press L again/.test(Qk.asked) && Qk.waited && Qk.same && /Loaded .Quicksave./.test(Qk.loadedSaid) && Qk.one === 1,
      `P quicksaves (the handbook's slip says "Saved."); L asks first ("${Qk.asked}") and L again loads it: you are back where you quicksaved, and there is one quicksave`);
    check(Au.ids === 'auto-1 auto-2 auto-3 auto-1' && Au.kept === 3 && Au.fourthOverFirst && Au.leavingOnce && Au.stillThree === 3 && Au.quickKept && Au.namedKept,
      `autosaves: three are kept and the fourth is written over the oldest (${Au.ids}); leaving the tab twice in a row writes one autosave, not two; the quicksave and the named saves are never touched by it`);
    const Bl = r.blocked || {};
    check(Bl.calm === '' && /someone is after you/.test(Bl.hunted) && Bl.quicksave === false && /someone is after you/.test(Bl.said) && Bl.autosave === false && Bl.wrote === 0 && /someone is after you/.test(Bl.screen) && Bl.disabled && /someone is after you/.test(Bl.justAfter) && Bl.freeAfter > Bl.calmSecs - 0.6 && Bl.freeAfter < Bl.calmSecs + 3 && Bl.then === '',
      `with someone fighting you the game cannot be saved, by the quicksave, an autosave or the save screen ("${Bl.said}"), and nothing is written; ${Bl.freeAfter} s after they stop it can be again`);
    const De = r.death || {};
    check(De.down && De.gone && /You died\./.test(De.screen) && /wild dog killed you/.test(De.screen) && /check: before dying/.test(De.screen) && De.deaths === 1 && De.loaded && De.same && De.alive && /You died\. Loaded/.test(De.said)
      && De.wentBack && De.leftBehind && De.playing,
      `death loads the last save, which is the one last written or loaded and not the newest by the clock: with a later save left behind by loading an earlier one, killed by the dog, the screen says "${De.screen}", and you are back as you were in the earlier one, alive (${show({ health: De.health, said: De.said, leftBehind: De.leftBehind })})`);
    const Fi = r.file || {};
    check(/^wasteland-check-partway\.json$/.test(Fi.file || '') && Fi.mark === 'save' && Fi.v === 8 && Fi.deleted && Fi.in && /check: partway \(imported\)/.test(Fi.name || '') && Fi.kind === 'manual' && Fi.loaded && Fi.same
      && /not a Wasteland save/.test(Fi.bad) && /not a Wasteland save/.test(Fi.wrong) && /newer build/.test(Fi.newer) && /earlier build/.test(Fi.old),
      `a save is written out as a file (${Fi.file}), deleted, read back in as "${Fi.name}" and loaded: the same game; a file that is not a save is refused ("${Fi.wrong}"), one from a newer build too, and one from an earlier build ("${Fi.old}", D-132)`);
    const Se = r.settings || {}, Br = r.broken || {};
    check(Se.loaded && Se.bob && Se.characters === 25 && Se.sameObject && Se.benchKept && Se.visits,
      `loading a save leaves the device's settings as they are (a setting changed after the save was made is still changed), and the last benchmark and the count of visits with them`);
    check(Br.bid && Br.tid && Br.goneNow && Br.stamped && !Br.sameDay?.broken && !Br.sameDay.taken && !Br.twoDays?.broken && Br.threeDays?.broken && !Br.threeDays.taken && Br.threeDays.replaced === 1 && !Br.listedStill && Br.days === 3,
      `broken things come back: a mug broken in the pub is still gone the same day and two days later, and has been replaced when you come in after ${Br.days} game days; one you took is not (${show({ sameDay: Br.sameDay, twoDays: Br.twoDays, threeDays: Br.threeDays })})`);
    const Sc = r.screen || {};
    check(Sc.open && Sc.inBook && /Goodhaven, day \d+, \d+:\d\d/.test(Sc.suggested) && Sc.rows === Sc.listed && Sc.rows >= 4 && Sc.made && /check: by hand.*Goodhaven.*day \d+, \d+:\d\d.*made \d+ s ago/.test(Sc.row) && /Saved as/.test(Sc.note)
      && Sc.btns === 'Load|Save over|Export|Delete' && Sc.autoBtns === 'Load|Export|Delete' && /Delete it for good/.test(Sc.askedDel || '') && Sc.stillListed && Sc.deleted && (Sc.keeps === true || Sc.keeps === false || Sc.keeps === null)
      && (Sc.keeps === true ? /has promised to keep/ : Sc.keeps === false ? /has not promised to keep/ : /cannot be asked/).test(Sc.keepText) && /Export and Import/.test(Sc.keepText) && Sc.closed && r.left?.checkSaves === 0,
      `the save screen opens from the menu with every save (${Sc.rows}), each with its name, whose game, the place, the game day and when it was made ("${Sc.row}"); a save is made by name; deleting asks twice; and it says plainly what the browser promised (${Sc.keeps === true ? 'to keep them' : Sc.keeps === false ? 'nothing: export the ones that matter' : 'it cannot be asked'})`);
  }
  // Step 8, conversations (D-096; the choices are Matt's, Dec 19; the words the Story tab's final scripts).
  // tools/talk-check.js plays them out: the panel, checks, cold people, the crate job, Faye's favor, Lottie's gossip.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./talk-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  talk check error:', r.error || r.cleanup, 'at', r.stage);
    const show = (o) => JSON.stringify(o);
    check(!r.error && !r.cleanup && r.stage === 'done', `the conversation check ran to its end (${r.stage})`);
    const Pn = r.panel || {};
    check(/Faye: E talk/.test(Pn.prompt) && Pn.open && Pn.first?.who === 'Faye' && /welcome home to Goodhaven/.test(Pn.first.text) && Pn.first.replies[0] === 'What is this?' && Pn.first.replies.at(-1) === 'Not today.'
      && Pn.stopped?.clock === 0 && Pn.stopped.walker === 0 && Pn.mouth > 0.3 && Pn.cross === 'none' && Pn.turned?.off < 0.05 && Pn.turned.from > 0.3 && Math.abs(Pn.turned.fov - 60) < 0.5 && Math.abs(Pn.fovWas - 70) < 0.5,
      `E on someone opens a conversation: Faye says her first line and the replies are listed; while it is open the clock stands still (${Pn.stopped?.clock} minutes in 26 frames) and nobody moves (${Pn.stopped?.walker} m), her mouth moves (opened ${Pn.mouth} of the way), and the view comes round to her face (${Pn.turned?.from} to ${Pn.turned?.off} radians off) and narrows from ${Pn.fovWas} to ${Pn.turned?.fov} degrees`);
    check(Pn.one?.view === 'answer' && /So You’ve Survived/.test(Pn.one.text) && Pn.one.replies.join() === 'Back.' && Pn.back?.view === 'list' && /How are we doing today/.test(Pn.back.text) && Pn.back.asked.join() === 'What is this?'
      && /Head Office/.test(Pn.third) && Pn.lastLine === 'Not today.' && Pn.closed && /Faye: “Every day is a good day to start! Have a Greater Good day.”/.test(Pn.bye) && Pn.runsAgain && Math.abs(Pn.fovAfter - 70) < 1,
      `a reply is picked by its number, or with the arrows and E; Q goes back to the list, where what was asked is marked; walking away is always the last line, Faye says her parting line ("${Pn.bye}"), and the clock runs again with the view back at ${Pn.fovAfter} degrees`);
    const Ck = r.checks || {};
    check(/^\[Speech: Unlikely\]/.test(Ck.even) && /^\[Speech: Likely\]/.test(Ck.likely) && /^\[Speech: Slim\]/.test(Ck.slim) && /^\[Speech: Even\]/.test(Ck.charm)
      && Ck.passed?.pass && /Marta read to me/.test(Ck.pass) && Ck.trained && Ck.failed && !Ck.failed.pass && /That’s mine to carry/.test(Ck.fail) && Ck.nobody === null,
      `a skill check shows its skill and its odds as a word (Speech 15: Unlikely; 60: Likely; 2: Slim; 15 with Charm 10: Even); the roll is the conversation's own, so under the chance Eli answers ("${(Ck.pass || '').slice(0, 30)}…") and over it he does not ("${Ck.fail}"); trying trains the skill`);
    const Cd = r.cold || {};
    check(/I’d sooner be left alone/.test(Cd.eliOpens) && Cd.eliReplies?.join('|') === 'How’s the mending?|Walk away.' && Cd.eliSays === '“Slow.” *He doesn’t look up from the net.*' && Cd.over && Cd.only?.join() === 'Walk away.'
      && Cd.folk?.length === 3 && Cd.folk.every((f) => f.same && f.n === 2 && f.an) && new Set(Cd.folk.map((f) => f.q)).size === 3 && /Keep walking|We know what you did|Not near my door/.test(Cd.wary?.text) && Cd.wary.replies.join() === 'Walk away.',
      `someone cold answers their first subject with their own cold line and the talk is over (Eli: ${Cd.eliSays}); a townsperson has their greeting and one exchange, the same each time and not the same as their neighbor's (${(Cd.folk || []).map((f) => f.q).join(' / ')}), and none when the townsfolk are Wary of you`);
    const Jb = r.job || {};
    check(/two arms and nothing in them/.test(Jb.opens?.[0]) && /Paid by the crate/.test(Jb.opens[1]) && /the damn hill/.test(Jb.opens[2]) && /Lift with your legs/.test(Jb.opens[3]) && Jb.on
      && Jb.sheet?.plain === 'Crates for Junie' && Jb.sheet.facts.join('|') === '2 Betties a crate. 20 crates is a full shift.|Junie has work from 6:45 to 11:30 and from 12:15 to 16:00.|Find Junie any time to collect your pay.|20 crates left today.'
      && /^“17 to go\./.test(Jb.shift) && Jb.shiftReplies.join('|') === 'I’m done for today.|Back to it.|Walk away.' && /Half a job, half the pay/.test(Jb.quit) && !Jb.afterQuit?.on && Jb.afterQuit.paid === 6 && Jb.afterQuit.town === -3
      && Jb.afterQuit.sheet?.closed && Jb.afterQuit.sheet.company === 'SHIFT COMPLETE! Rest is unpaid.' && Jb.afterQuit.sheet.end === 'Junie paid you 6 Betties.'
      && /All of them, and none in the harbor/.test(Jb.full) && Jb.paidFull === 40 && Jb.saw?.text === '“I saw what you did. No work for you here.”' && Jb.saw.replies.join() === 'Walk away.',
      `the crate job is a conversation: Junie offers it, answers, and "I'll take it" starts the shift with its sheet in the handbook (${Jb.sheet?.plain}: ${Jb.sheet?.facts.length} facts); in a shift she says how many are left; "I'm done for today" pays for what was carried (${Jb.afterQuit?.paid}) and costs a little with the townsfolk (${Jb.afterQuit?.town}); the whole stack is 40; and she has no work for someone she saw commit a crime`);
    const Fv = r.favor || {};
    check(/welcome home to Goodhaven/.test(Fv.first) && Fv.guide === 1 && /tiniest favor/.test(Fv.offer) && /The offer stands/.test(Fv.no) && /How are we doing today/.test(Fv.sameDay)
      && /Ms\. Pruitt/.test(Fv.take?.[3]) && Fv.have === 4 && Fv.facts?.[0] === '3 pamphlets left to hand out.'
      && /wipe my ass with it/.test(Fv.gJ?.an) && Fv.gJ.left === 4 && !Fv.gJ.again && /See that rag/.test(Fv.herOwn) && /I’ll remember that/.test(Fv.gO?.an) && Fv.gO.left === 4 && Fv.odessaMinds === 'slight'
      && /Same one, is it\?/.test(Fv.gE?.an) && Fv.gE.left === 3 && Fv.g1?.an === '“From you? Sure, I guess.”' && Fv.g2?.left === 1 && Fv.left2?.[0] === '0 pamphlets left to hand out.'
      && /first star I’ve given out here/.test(Fv.star) && Fv.state === 'done' && Fv.cult === 30 && Fv.council === -8 && Fv.closed?.company === 'ASSIGNMENT COMPLETE! A star has been placed by your name.',
      `Faye's favor is a conversation: she holds out a guide the first time, asks once a day at her table until it is taken, and gives three; "Faye asked me to give you this" is a reply with everyone, once each (Junie: ${Fv.gJ?.an}; Odessa, after her own asking, remembers it; Eli and two townsfolk take one); then Faye's star, the Cult ${Fv.cult} and the Council ${Fv.council}`);
    check(JSON.stringify(Jb.slips) === JSON.stringify(['New: Crates for Junie / “You’ve been chosen!”', 'The townsfolk think less of you. / “A concern has been raised.”', 'Closed: Crates for Junie / “Rest is unpaid.”', 'New: Crates for Junie / “You’ve been chosen!”', 'Closed: Crates for Junie / “Rest is unpaid.”', 'Someone saw that. / “Someone will be along to help you improve.”', 'The townsfolk think less of you. / “A concern has been raised.”'])
      && JSON.stringify(Fv.slips) === JSON.stringify(['New: Pamphlets for Faye / “You’ve been chosen!”', 'The Cult thinks better of you. / “A kind word has been said about you.”', 'The Council thinks less of you. / “A concern has been raised.”', 'Closed: Pamphlets for Faye / “A star has been placed by your name.”']),
      `the handbook's slips say it in the Story tab's words: a new assignment, a finish with the second half of its company line, standing up or down by its plain name, and a crime seen with the standing slip after it (${show(Fv.slips)})`);
    const Gs = r.gossip || {};
    check(Gs.here && /Junie had words with her father/.test(Gs.lines?.[0]) && /Eli orders the soup/.test(Gs.lines[1]) && /The recruiter wrote something down/.test(Gs.lines[2]) && Gs.lines.every((l) => /^“I hear everything\./.test(l)),
      `Lottie's gossip is about whichever of the six you last changed things with (Junie, then Eli, then Faye)`);
  }
  // Step 8, the pamphlets quest (D-096). tools/quest-check.js: the step's own test (save partway, load, and finish
  // it each of the three ways), and round them every other ending the Story tab wrote.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./quest-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  quest check error:', r.error || r.cleanup, 'at', r.stage);
    const show = (o) => JSON.stringify(o);
    check(!r.error && !r.cleanup && r.stage === 'done' && r.left?.checkSaves === 0, `the quest check ran to its end (${r.stage})`);
    const St = r.start || {};
    check(St.props?.stack && St.props.box && !St.props.card && /Pamphlets: E take one/.test(St.tookOne?.prompt) && St.tookOne.has === 1 && St.tookOne.standing && St.tookOne.stackStill && St.guides === 1
      && St.read?.open && St.read.closed && St.read.known && /I’m on the Council/.test(St.ask?.[1]) && /eleven days/.test(St.ask[2]) && /Forty Betties/.test(St.ask[3]) && /How is up to you/.test(St.ask[4]) && St.state === 'on'
      && St.sheet?.title === 'ASSIGNMENT: LITERATURE MANAGEMENT' && St.sheet.plain === 'Odessa’s job' && /gone from the square, with Faye unhurt and no scene/.test(St.sheet.goal)
      && St.sheet.facts.join('|') === 'Odessa is paying 40 Betties out of her own pocket.|Faye’s pamphlet tells her to meet people “where it is comfortable.”|By day the pamphlets sit on Faye’s table in the square.'
      && St.slips[0] === 'New: Odessa’s job / “You’ve been chosen!”' && St.slips[1] === 'Updated: Odessa’s job' && r.saved?.ok,
      `the pamphlets quest starts: by day the stack is on Faye's table and the box under it; a pamphlet off the stack is free to take and can be read; Odessa asks, answers and is told yes; its sheet is in the handbook under its plain name with what you know so far (${St.sheet?.facts.length} facts), and it is saved partway`);
    const Ak = r.ask || {}, Ae = Ak.end || {};
    check(Ak.hubHas === 2 && /^\[Speech: Even\] Nobody’s upset/.test(Ak.labels?.[0]) && /^\[Speech: Likely\] Your own guide says/.test(Ak.labels[1]) && Ak.res?.pass && Ak.res.word === 'Likely' && /Feedback is a gift/.test(Ak.asked?.[2])
      && Ak.after?.asked === 'pass' && Ak.after.box === 'room' && !Ak.after.stack && !Ak.after.boxShown && Ak.after.faye.some((s) => /pub:bed-faye/.test(s) && !/^21:30/.test(s)) && !Ak.after.canAskAgain
      && /Twenty years on the Council and I never once tried asking/.test(Ak.told?.[1]) && Ae.end === 'asked' && Ae.paid === 40 && Ae.moved.council === 30 && Ae.moved.cult === 10 && Ae.moved.town === 0
      && Ae.sheet?.closed && Ae.sheet.company === 'ASSIGNMENT COMPLETE! Feedback was given and received.' && Ae.sheet.end === 'Faye put the pamphlets away. Odessa paid you 40 Betties.' && Ae.likes.join() === 'true,true',
      `way one, asking: having read her pamphlet, quoting it back is a word easier (${(Ak.labels || []).slice(0, 2).map((l) => l.slice(0, 16)).join(' / ')}); she agrees, the stack and the box leave the square and she carries the box to her room; Odessa pays 40, the Council ${Ae.moved?.council} and the Cult ${Ae.moved?.cult}; the sheet closes ("${Ae.sheet?.company}")`);
    check(/You talked her out of it/.test(Ak.junie) && /two arms and nothing in them/.test(Ak.junieAgain) && /lose an argument and say thank you/.test(Ak.lottie) && /Nobody robbed, nobody shouting/.test(Ak.amos) && Ak.eli?.[0] === '12:15 town:betty-bench-b',
      `and afterwards each of them has a line for it, once (Junie: ${Ak.junie}), and Eli talks at Faye's table longer and reads less (his bench at ${Ak.eli?.[0]?.split(' ')[0]}, not 11:30)`);
    const Tk = r.take || {}, Te = Tk.end || {};
    check(Tk.back?.loaded && Tk.back.state === 'on' && Tk.back.asked === 'no' && Tk.back.box === 'table' && Tk.back.facts === 3 && !Tk.back.closed
      && !Tk.night?.stack && Tk.night.box && /Pamphlet box: E Steal/.test(Tk.took?.prompt) && Tk.took.has === 1 && Tk.took.taking?.seen === 0 && Tk.after?.box === 'pack' && !Tk.after.known && Tk.after.tellers === 0 && !Tk.after.boxShown && Tk.after.fact && Tk.after.moved
      && Tk.morning?.card && !Tk.morning.stack && /How are we doing today/.test(Tk.morning.faye) && /They go in the stove with the kindling/.test(Tk.told?.[1]) && Te.end === 'unseen' && Te.paid === 40 && Te.box === 'odessa' && Te.has === 0
      && Te.moved.council === 30 && Te.moved.cult === 0 && Te.moved.town === 0 && Te.sheet?.end === 'The pamphlets are gone and nobody knows who took them. Odessa paid you 40 Betties.' && Te.likesJunie,
      `the save is loaded and the quest is as it was; way two, taking: at 2:00 the stack is in the box and nobody is about; the prompt says Steal; the box goes into the pack unseen and nothing is known; in the morning Faye's "Guides coming soon!" card is on the table; Odessa takes the box and pays 40, the Council ${Te.moved?.council}, the Cult unchanged`);
    check(Tk.habits?.odessa === '15:00 town:stall-talk' && Tk.habits.amos.includes('17:30 town:amos-stall') && Tk.habits.amos.includes('17:42 store:counter') && /Didn’t see a damn thing/.test(Tk.junie) && /Felt like the mail not coming/.test(Tk.eli),
      `and afterwards Odessa no longer watches the table at 15:00 (${Tk.habits?.odessa}), Amos fetches his crate home at 17:30, and Junie and Eli have their lines (${Tk.eli})`);
    const Gn = r.gone || {};
    check(Gn.burned?.box === 'burned' && /I didn’t ask where\. Good\./.test(Gn.burned.told?.[1]) && Gn.burned.end === 'unseen' && Gn.burned.paid === 40 && Gn.sunk?.box === 'sunk' && Gn.sunk.report,
      `the box can be put on the pub fire (it burns: "They're gone for good", ${Gn.burned?.paid} paid) or thrown in the sea off the pier (it sinks, and can be reported the same)`);
    const Sn = r.seen || {}, Se = Sn.end || {}, Bk = Sn.back || {};
    check(Sn.took?.taking?.tell?.length === 1 && !Sn.night?.known && Sn.night.moved && !Sn.noon?.before && Sn.noon.known && Sn.noon.fayeKnows && Sn.noon.moved.cult === -15 && Sn.noon.moved.town === -8 && Sn.noon.moved.council === 0 && Sn.noon.amos === 'theft'
      && /I understand you borrowed my guides/.test(Sn.faye?.[0]) && /Oh, I know\. Bless her\./.test(Sn.faye[1]) && /put you down as ‘interested\.’/.test(Sn.faye[2]) && /How are we doing today/.test(Sn.fayeAfter)
      && /Lottie had it all over the bar before noon\. I said no scene/.test(Sn.told?.[1]) && Se.end === 'seen' && Se.paid === 20 && Se.council === 10 && /the town knows it was you\. Odessa paid you 20 Betties/.test(Se.sheet?.end) && /Next time bring me/.test(Sn.junie)
      && Sn.slips.includes('Someone saw that. / “Someone will be along to help you improve.”'),
      `taken with a townsperson looking: nothing is known that night; by noon the town knows (the Cult ${Sn.noon?.moved?.cult}, the townsfolk ${Sn.noon?.moved?.town}, Amos counts his stock); Faye knows and forgives ("${(Sn.faye?.[0] || '').slice(0, 44)}…"); Odessa pays half, 20, and the Council thinks only a little better (${Se.council})`);
    check(/That took character/.test(Bk.gave?.[1]) && Bk.end === 'back' && Bk.box === 'table' && Bk.has === 0 && Bk.stack && Bk.boxShown && !Bk.card && Bk.sheet?.company === 'ASSIGNMENT WITHDRAWN. Honesty is its own reward!'
      && /carried a box across the square twice for nothing/.test(Bk.told?.[1]) && Bk.paid === 0 && Bk.toldOnce,
      `or the box is given back to Faye: the pamphlets are on the table again, the quest ends with no pay, and Odessa has her say once ("${(Bk.told?.[1] || '').slice(0, 60)}…")`);
    const El = r.eli || {};
    check(El.seated?.spot === 'betty-bench-b' && El.took?.taking?.eli && El.took.taking.tell.length === 0 && El.night?.saw === 6 && !El.night.known && El.night.tellers === 0 && El.night.moved && /Tide’s on the turn/.test(El.night.sameDay)
      && /Saw you last night\. By Betty\./.test(El.next?.[0]) && /My sister sent you/.test(El.next[2]) && /asks how I’m doing/.test(El.next[3]) && /Tide’s on the turn/.test(El.once) && El.stillUnknown && El.moved && El.fact,
      `Eli on the bench by Betty sees it taken at 20:00 and tells nobody: nothing is known and no standing moves; the next morning he speaks of it ("${(El.next?.[0] || '').slice(0, 40)}…"), once`);
    const Fl = r.fail || {};
    check(/I do hear you, and I’ve written it down/.test(Fl.asked?.[2]) && Fl.pass === false && Fl.got === 2 && Fl.state === 'fail' && Fl.gone && Fl.goneAfterLoad && Fl.stillOn === 'on' && Fl.stack,
      `asking and failing: Faye declines, hands over two pamphlets, and the asking replies are gone for good, through a save and a load too; the quest is still open`);
    const Rf = r.refuse || {}, R1 = Rf.round || {}, R2 = Rf.no || {}, R3 = Rf.warn || {}, R4 = Rf.atOnce || {};
    check(/Won’t\. Not can’t\./.test(R1.said?.[1]) && /That’s what I’d tell anyone else/.test(R1.said[2]) && R1.end === 'round' && R1.moved && R1.likes && R1.supper === '18:30 house-0:kitchen-a' && R1.sheet?.company === 'ASSIGNMENT RECONSIDERED. No further action is required.' && R1.stack && /Heard you told Odessa no/.test(R1.lottie),
      `way three, refusing: talked round, Odessa drops it ("${(R1.said?.[2] || '').slice(0, 50)}…"), the pamphlets stay, no standing moves, and she has supper with Eli at 18:30 instead of the argument at Lottie's`);
    check(/Easy to say when you’ve been gone/.test(R2.said?.[2]) && R2.end === 'refused' && R2.council === -8 && R2.cold === 'cold' && R2.sheet?.end === 'You told Odessa no.' && R2.due === null
      && R2.evening?.due === 'today' && R2.evening.step === '19:15 town:faye-visitor' && R2.evening.box === 'table' && R2.took?.box === 'odessa' && R2.took.odessaTook && R2.took.eliWatched && !R2.took.boxShown && R2.took.eli === '5:30 pub:stool-far' && R2.morning?.card && !R2.morning.stack,
      `not talked round, she is cold and the Council thinks a little less (${R2.council}); two evenings later she walks up to the table at 19:15 and takes the box herself, Eli watches from the bench and eats his breakfast at the bar from then on, and Faye's card is out in the morning`);
    check(/I’ll take the box up to my room at night from now on/.test(R3.said?.[1]) && R3.end === 'warned' && R3.moved?.council === -8 && R3.moved.cult === 30 && /Faye takes the box to her room at night now/.test(R3.sheet?.end) && R3.dayStack && R3.dayBox && !R3.night?.box && !R3.night.stack
      && /It is\. And I’d have paid you for it/.test(R4.said?.[2]) && R4.end === 'refused' && R4.sheet?.company === 'ASSIGNMENT DECLINED. That’s allowed!' && R4.slips.at(-1) === 'Closed: Odessa’s job / “That’s allowed!”' && /I’ve nothing for you today/.test(R4.again),
      `or Faye is warned: the Cult thinks better of you (${R3.moved?.cult}) and the Council a little less, and the box is no longer under the table at night; and a plain no when Odessa first asks closes it at once ("${R4.sheet?.company}")`);
    const Dg = r.deaths?.gone || {}, Db = r.deaths?.blood || {}, Da = r.deaths?.amos || {};
    check(Dg.fact && Dg.took?.has === 1 && /She’d have wanted them burned/.test(Dg.eli) && Dg.end === 'eli' && Dg.paid === 0 && Dg.has === 0
      && /I asked for paper\. Not blood\./.test(Db.odessa) && Db.end === 'blood' && Db.paid === 0 && Db.moved?.council === -15 && Db.moved.cult === -45 && !Db.stack
      && Da.junie?.[1] === '6:45 store:counter' && Da.job === false && Da.where === 'store:counter',
      `if someone dies: with Odessa gone the sheet says the pamphlets are your call and Eli takes the box from you for no pay; with Faye killed by you Odessa will not pay ("${Db.odessa}"); with Amos gone Junie serves at the store counter and the crate job stops`);
  }
  // Step 8's two sneaking additions (D-096; Matt, Dec 19). tools/sneak-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./sneak-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  sneak check error:', r.error || r.cleanup, 'at', r.stage);
    const N = r.notice || {}, B = r.bump || {}, K = r.wake || {};
    check(!r.error && !r.cleanup && r.stage === 'done' && N.stand0 > 0.3 && Math.abs(N.stand0 - N.stand100) < 0.45 && N.creep0 > 0.3 && N.creep100 > N.creep0 * 2 && N.creep100 > N.stand100 * 2,
      `Sneak slows how fast you are noticed while creeping: 4.5 m in front of someone at noon, Sneak 0 is seen in ${N.creep0} s of the game and Sneak 100 in ${N.creep100} s; standing, it is ${N.stand0} s and ${N.stand100} s whatever your Sneak`);
    check(B.standing?.noise === null && !B.standing.head && B.creeping?.noise === 'bump' && B.creeping.loud === B.of && B.creeping.head
      && K.was?.asleep && !K.was.senses && K.stillAsleep && K.noise === 'bump' && K.woken && K.senses && K.stillInBed && /You woke someone/.test(K.said),
      `knocking a loose thing while creeping makes a noise (heard to ${B.of} m): someone with their back to you turns their head, and a sleeper wakes where they lie and can see you ("${K.said}"); the same knock standing is no noise of its own`);
  }
  // Step 8's second build (D-097): the older screens on the handbook, and the play screen. tools/handbook-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./handbook-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  handbook check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-handbook-check.json'), JSON.stringify(r, null, 1));   // (to look at when a line below fails)
    const show = (o) => JSON.stringify(o);
    check(!r.error && !r.cleanup && r.stage === 'done', `the handbook check ran to its end (${r.stage})`);
    const B = r.book || {}, ids = ['pack', 'you', 'assignments', 'standing', 'map', 'saves', 'settings'];
    check(B.opened?.open && B.opened.tab === 'pack' && B.opened.menu && B.opened.packOpen && /Your Belongings!/.test(B.opened.heading) && B.opened.hud === 'none' && B.ran > 0.1 && B.stood === 0 && B.moved < 0.01 && B.again > 0.1 && !B.shut?.open && B.shut.menu && B.shut.hud !== 'none',
      `Tab opens the handbook at the Pack page ("${(B.opened?.heading || '').slice(0, 17)}"); while it is open the game is paused (the clock ran ${B.ran} min before, ${B.stood} while it was open, and nobody moved: ${B.moved} m), the play screen is put away, and Tab shuts it and the game goes on`);
    const heads = [/^Your Belongings!“Please report any belongings that are not yours\.”$/, /^Getting To Know You!“We’ve measured you, so you don’t have to\.”$/, /^Today’s Opportunities!“There are no problems\. Only assignments\.”$/, /^How Are We Doing\?“Your community is always keeping notes\.”$/,
      /^Welcome To Goodhaven!“Guests who leave the marked paths do so as volunteers\.”$/, /^Your Permanent Record“Remember: what’s written down really happened\.”$/, /^Take A Moment“A rested associate is a productive associate\.”$/];
    check(B.tabs?.join('|') === 'Pack|You|Assignments|Standing|Map|Saves|Settings and pause' && B.pages?.length === 7 && B.pages.every((p, i) => p.tab === ids[i] && p.on === ids[i] && p.shows === ids[i] && heads[i].test(p.head))
      && B.back === 'saves' && B.on === 'settings' && B.j === 'assignments' && B.jShut && B.m === 'settings' && B.escShut
      && B.cover?.title === 'GREATER GOOD GROWERS: ASSOCIATE HANDBOOK' && /^Property of: \S+ Marlowe\. If found, please return to your nearest supervisor\.$/.test(B.cover.owner) && B.cover.ring === 'btnOpen' && / · build \w+$/.test(B.cover.build || '') && B.coverPlays,
      `one handbook, seven page tabs with plain names (${(B.tabs || []).join(', ')}); each page has the company's heading and aside as the Story tab wrote them; 1 to 7 and Page Up and Down turn pages, J opens it at Assignments, M at Settings and pause, Esc shuts it; shut, it is the cover ("${B.cover?.owner}"; ${(B.cover?.build || '').split(' · ').pop()}) and Enter plays`);
    const Pk = r.pack || {};
    check(Pk.groups?.join('|') === 'Tools Of The Trade|Looking Your Best|Snacks And Wellness|Junk Odds And Ends|Notes Required Reading'
      && Pk.lines?.join(' / ') === '.38 round × 9 | 0.3 lb | 18 / Revolver | 2.4 lb | 120 / Dock coat | 6 lb | 25 / Bandage × 3 | 0.3 lb | 12 / Bottle | 1 lb | 1 / Stoneware mug × 2 | 1.6 lb | 2 / Greater Good pamphlet | 0.05 lb | –'
      && Pk.first?.sel === 'rounds' && Pk.first.ring === 'rounds' && /One round for the revolver or the lever-action rifle\./.test(Pk.first.about) && /Carrying [\d.]+ of \d+ lb/.test(Pk.top) && /14 Betties/.test(Pk.top) && Pk.coin,
      `the pack is a sorted list in its sections with the company's small print over each (${(Pk.groups || []).join(', ')}), every line with its weight and worth, and the first thing picked is described beside the list ("${(Pk.first?.about || '').slice(0, 44)}…")`);
    check(Pk.band?.sel === 'bandage' && /A clean bandage\. Use it to get some health back and help a hurt arm or leg\. It does more the better your Medicine\./.test(Pk.band.about) && /Worth 4 Betties each/.test(Pk.band.about) && Pk.band.acts === 'Use|Drop' && Pk.used?.left === 2 && Pk.used.healed && /Bandage × 2/.test(Pk.used.line)
      && Pk.worn?.gear === 'dock_coat' && /\(worn\)/.test(Pk.worn.line) && Pk.worn.acts === 'Take off|Drop' && Pk.read?.reader && Pk.read.over && Pk.read.bookStill && Pk.read.closed && Pk.heavy?.over && Pk.heavy.text && Pk.you
      && Pk.stand === 'The CouncilNeutralThe CultNeutralThe townsfolkNeutralThe watchThe watch has nothing on you.',
      `picking a thing shows what it is and what can be done with it (a bandage: ${Pk.band?.acts}; used, ${Pk.used?.left} are left; a coat worn says so and offers ${Pk.worn?.acts}); a pamphlet is read over the open book and E comes back to it; carrying too much says so in the company's words and plainly; You and Standing are pages of their own`);
    const Ct = r.controller || {};
    check(Ct.opened?.open && Ct.opened.tab === 'pack' && Ct.opened.ring && Ct.right?.inAbout && Ct.left && Ct.rb === 'you' && Ct.lb === 'settings' && Ct.start === 'btnPlay' && Ct.onText && Ct.medium?.value === 'medium' && Ct.small?.value === 'small' && Ct.stepped === 'medium' && Ct.closed
      && Ct.wait?.opened && Ct.wait.w1 && Ct.wait.w2 && Ct.wait.w1 !== Ct.wait.w2 && Ct.wait.shut && Ct.creator?.open && Ct.creator.onName && Ct.creator.whole === (Ct.creator.named === 'f' ? 'Wren Marlowe' : 'Jonah Marlowe') && Ct.creator.before !== Ct.creator.whole && Ct.creator.shut,
      `a controller works the menus: D-pad down opens the handbook, the D-pad moves a ring from line to line and across to a thing's buttons (${Ct.right?.ring}), LB and RB turn pages, left and right change a setting and A steps it on, B shuts the book; the same ring works waiting (${Ct.wait?.w1} to ${Ct.wait?.w2}) and the creator, where picking the other body changes the whole name ("${Ct.creator?.before}" to "${Ct.creator?.whole}")`);
    check(Ct.big === 19 && Ct.medium?.px === 17 && Ct.small?.px === 15 && Ct.medium.kept === 'medium' && /ui-medium/.test(Ct.medium.cls) && Ct.sizeNow === 'large' && Ct.pxNow === 19,
      `text is large unless changed (${Ct.big} px), with medium (${Ct.medium?.px}) and small (${Ct.small?.px}) in Settings, kept on the device`);
    const Mp = r.map || {};
    check(Mp.first?.places === 13 && Mp.first.company && Mp.first.local === 0 && Mp.first.here && Mp.first.colours > 30 && Mp.first.sharp && Math.abs(Mp.hereM?.[0] - 0.5) < 0.3 && Math.abs(Mp.hereM[1] + 8) < 0.3
      && Mp.after?.pub === 'Lottie’s' && Mp.after.square === 'The square' && Mp.after.store === '' && Mp.after.knownPub && !Mp.after.foundPub && Mp.named?.docks === 'The docks' && Mp.named.stalls === 'The stalls' && Mp.named.marks === 0 && Mp.marked === 1,
      `the visitor map is drawn from the town's own layout: thirteen places by their company names, none by what people call it until you know (named to you: ${Mp.after?.pub}; been there: ${Mp.after?.square}; an assignment that names places puts them on: ${Mp.named?.docks}, ${Mp.named?.stalls}), the star where you stand (${show(Mp.hereM)}), and a pennant where the work in hand points`);
    const Pl = r.places || {};
    check(Pl.none === 0 && Pl.found && Pl.slips?.join() === 'Found: The square / “Add it to your tour!”' && Pl.again === 1 && Pl.pubFound && Pl.pubSlip && Pl.saved,
      `a place is found by going there, once, with a slip (${(Pl.slips || []).join()}); a building's is found by going in (Lottie's); what is found is in the save`);
    check(Pl.winds === 'NESW' && Pl.heads?.upStreet === 90 && Pl.heads.toSea === 270 && Pl.heads.minusX === 0 && Pl.heads.plusX === 180 && Pl.rings0 > 0 && Pl.ringsAfter < Pl.rings0 && Pl.rings > 0
      && Pl.marks === 1 && Pl.q?.shown && Math.abs(Pl.q.off) < 6 && Pl.pennant && Pl.qAway && !Pl.qAway.shown && Pl.noneNow === 0 && Pl.inMark === 1 && Pl.door && Pl.inHead === 180,
      `the compass: up the street from the water is east and the sea is west, as the sun goes; places near and not yet found are rings (${Pl.rings0}, then ${Pl.ringsAfter} once the square is found); the crate job's pennant is in the middle when you face the stack (${Pl.q?.off}°) and off the strip with your back to it; indoors it points at the door, and north is the same way in as out (facing Lottie's door from inside: ${Pl.inHead}°)`);
    const Sc = r.screen || {};
    check(Sc.faded && Sc.op0 && Sc.back && Sc.bars === 2 && /^\d+%$/.test(Sc.width || '') && /^Day 3 · \d+:\d\d$/.test(Sc.clock || '') && Sc.free?.text === 'Mug: E take, hold E carry' && !Sc.free.steal
      && Sc.theirs?.text === 'Bandage: E Steal, hold E carry' && Sc.theirs.steal && Sc.theirs.colour === 'rgb(255, 122, 92)' && /Tab handbook/.test(Sc.help) && /^\d+ FPS$/.test(Sc.stats) && Sc.statsMode === 'small',
      `the play screen: health and stamina are two thin bars that fade when both are full and come back when you are hurt; the clock sits under the compass (${Sc.clock}); pointing at a thing gives its name and what E does ("${Sc.free?.text}"), and what is someone's says Steal in red ("${Sc.theirs?.text}")`);
  }
  // A controller (phase 2, build 1, D-106): every menu walked, the tabs, the game noticing, the keyboard, no jump. tools/controller-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./controller-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  controller check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-controller-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && !r.cleanup && r.stage === 'done', `the controller check ran to its end (${r.stage})`);
    const Wk = r.walk || {}, menus = Object.entries(Wk), bad = menus.filter(([, a]) => !a || a.n < 1 || a.unreachable.length || a.skipped.length);
    check(menus.length >= 14 && !bad.length,
      `walked the way a controller walks them, every menu has nothing out of reach and nothing jumped over going up or down: the handbook's eight pages, the settings with both folds open, waiting, the creator scrolled to its top, part way and its foot, and the sound test room (${menus.map(([k, a]) => `${k} ${a?.n}`).join(', ')})${bad.length ? '; wrong: ' + JSON.stringify(bad).slice(0, 600) : ''}`);
    const Tb = r.tabs || {};
    check(Tb.across === 'settings' && Tb.up === 'saves' && Tb.chose?.tab === 'saves' && Tb.chose.ring === 'saves' && Tb.next === 'map' && Tb.into && Tb.lastDown && Tb.scrolled > 0,
      `coming across from a page into the tabs lands on the open tab (${Tb.across}), not the one level with you; a tab chosen with A keeps the ring on the tabs, so up goes on to the next one (${Tb.chose?.ring}, then ${Tb.next}), and right goes back into the page; past the last thing on a long page, down scrolls it on (${Tb.scrolled} px)`);
    const Md = r.mode || {};
    check(/LB RB pages/.test(Md.foot || '') && Md.padPrompt === 'Faye: X talk' && /pX/.test(Md.padButton || '') && Md.help && Md.stays && Md.keyPrompt === 'Faye: E talk' && Md.body === false,
      `with a controller in use the prompts name its buttons ("${Md.padPrompt}", X in blue), the handbook's foot and the corner help say what the buttons do; the keyboard or the mouse used for real puts the keys back ("${Md.keyPrompt}")`);
    const Kb = r.keyboard || {};
    check(Kb.kb?.open && Kb.kb.start === 'Q' && !Kb.kb.walk?.unreachable?.length && !Kb.kb.walk?.skipped?.length && Kb.kb.typed === 'Ae' && Kb.kb.shut && Kb.kb.ringBack === 'saveName' && Kb.kb.bookStill
      && Kb.creator && !Kb.creator.box && /^(Jonah|Wren) Marlowe$/.test(Kb.creator.whole),
      `a name box chosen with a controller opens an on-screen keyboard: the D-pad moves across its keys, A types (a capital first), B rubs out, Menu finishes and the ring goes back to the box (a save named "${Kb.kb?.typed}"); the creator has nothing to type: the name follows the body ("${Kb.creator?.whole}")`);
    const Jp = r.jump || {};
    check(Jp.started && Jp.shut && Jp.held === 0 && Jp.again > 0.5 && Jp.spaceShut && Jp.spaceHeld === 0 && Jp.bookShut && Jp.bookHeld === 0,
      `the A that shuts a conversation does not jump while it is held (rose ${Jp.held} m), and let go and pressed again it jumps (${Jp.again} m); the same for Space shutting one (${Jp.spaceHeld} m) and A shutting the handbook (${Jp.bookHeld} m)`);
  }
  // Full screen (D-124), with the keyboard's own keys: chosen in the menu, Esc lent to the game, left the browser's way, asked for again.
  {
    const now = () => page2.evaluate(() => ({ on: __wl.full.on, esc: __wl.full.esc, want: __wl.save.settings.full, list: document.getElementById('setFull').value, book: __wl.book.open, page: __wl.book.is('settings'),
      kept: Object.values(localStorage).some((v) => /"full":true/.test(v)), row: !document.getElementById('rowFull').classList.contains('hidden') }));
    const until = (f) => page2.waitForFunction(f, null, { timeout: 20000 }).catch(() => {});
    await page2.evaluate(() => { __wl.hud.menu(false); __wl.book.show('settings'); }); const before = await now();
    await page2.selectOption('#setFull', 'on'); await until(() => __wl.full.on && __wl.full.esc); const chosen = await now();
    await page2.keyboard.press('KeyM'); await until(() => !__wl.book.open); const play = await now();
    await page2.keyboard.press('Escape'); await until(() => __wl.book.open); const esc = await now();
    await page2.keyboard.press('Escape'); await until(() => !__wl.book.open); const shut = await now();
    await page2.evaluate(() => document.exitFullscreen()); await until(() => !__wl.save.settings.full); const left = await now();
    // (Wanted but not granted, as after a reload: the next key brings it.)
    await page2.evaluate(() => { __wl.save.settings.full = true; }); await page2.keyboard.press('ShiftLeft'); await until(() => __wl.full.on); const again = await now();
    await page2.evaluate(() => __wl.book.show('settings')); await page2.selectOption('#setFull', 'off'); await until(() => !__wl.full.on); const off = await now();
    await page2.keyboard.press('KeyM'); await until(() => !__wl.book.open);
    check(before.row && !before.on && before.list === 'off' && chosen.on && chosen.esc && chosen.list === 'on' && chosen.kept && !play.book && play.on && esc.book && esc.page && esc.on && !shut.book && shut.on,
      'full screen: chosen under Settings and pause it happens at once and is kept with the device\'s settings; back in the game Esc opens Settings and pause and shuts it again, and the screen stays full');
    check(!left.on && !left.want && !left.kept && again.on && again.want && !off.on && !off.want && off.list === 'off',
      'full screen left the browser\'s way (Esc held down) puts the setting to Off; wanted but not granted yet, as after a reload, it comes at the next key; Off in the menu leaves it');
  }
  // Phase 2, build 2 (D-108): boats, blood and glass off an edge, shelf goods, the quest timer, the lantern, the look. tools/build2-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./build2-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  build 2 check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-build2-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && !r.cleanup && r.stage === 'done', `the build 2 check ran to its end (${r.stage})`);
    const Bo = r.boats || {}, Ed = r.edge || {};
    check(Bo.n === 2 && Bo.clear > 0.03,
      `the rowboats float: their floorboards stay ${Bo.clear} m clear of the sea at the top of the swell and the bottom of the boat's bob, so no water shows inside them (${Bo.n} boats)`);
    check(Ed.sank > 0 && Ed.inAir === 0 && Ed.glassSank > 0,
      `blood thrown off the pier's side goes into the water (${Ed.sank} drops), none of it left lying in the air at the pier's height (${Ed.inAir}); broken glass thrown off it sinks too (${Ed.glassSank} pieces)`);
    const Sh = r.shelves || {};
    check(Sh.goods > 40 && Sh.inst === 3 && Sh.looks?.length === 3 && Sh.shot?.broke && Sh.shot.gone && Sh.shove?.fell > 0.4 && Sh.crate >= 1 && Sh.whenFull && Sh.saved >= 2 && Sh.same && Sh.brokenBack,
      `the ${Sh.goods} bottles and mugs on the pub's shelves are drawn in ${Sh.inst} draws; one shot breaks; one struck falls off its shelf (${Sh.shove?.fell} m) without breaking; a crate thrown at them knocks ${Sh.crate} off; in a full place nothing comes off; leaving and coming back keeps which came off and which broke (${Sh.woke})`);
    const Ti = r.timer || {};
    check(Ti.done && Ti.minutes > 0.02 && Ti.skipped === 45 && Ti.steps === 1 && Ti.step >= 0 && Ti.paused && /Odessa/.test(Ti.line) && /finished/.test(Ti.log),
      `the quest timer writes down each assignment's minutes of play (${Ti.minutes}), each thing learned on it and when (${Ti.step} min), the game minutes waited or slept through (${Ti.skipped}), and stops while the handbook is open; it shows on the frame counter ("${Ti.line}") and copies as a playtest log ("${Ti.log}")`);
    const Ln = r.lantern || {}, Lk = r.look || {};
    check(Ln.held && Math.abs(Ln.turning - Ln.still) < 0.02,
      `a carried lantern stays in the hand on a quick turn: the hand is ${Ln.still} m from its middle standing still and at most ${Ln.turning} m turning (it was left behind by a step)`);
    check(Lk.paper === '#ceb992' && /207, 74, 58/.test(Lk.health || '') && /120, 184, 79/.test(Lk.stamina || '') && Lk.edge === 'rgb(168, 132, 63)',
      `the handbook's paper is the older paper Matt chose (${Lk.paper}); health is red and stamina green, on a dark plate with a worn brass edge (${Lk.edge})`);
  }
  // Phase 2, build 3 (D-110): bodies that fall beside something solid, hauling out of the water, ladders you climb. tools/build3-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./build3-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  build 3 check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-build3-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && !r.cleanup && r.stage === 'done', `the build 3 check ran to its end (${r.stage})`);
    const H = r.haul || {}, hw = H.work || {}, hr = H.row || {}, hp = H.pier || {}, hq = H.quay || {};
    check(hw.started && hw.grounded && !hw.swimAfter && Math.abs(hw.above - 0.56) < 0.1 && hw.inSolid === 0 && hw.handOff < 0.05 && hw.prompt === H.want
      && hr.started && hr.grounded && !hr.swimAfter && Math.abs(hr.above - 0.19) < 0.1 && hr.inSolid === 0 && hr.handOff < 0.05 && hr.prompt === H.want,
      `Space in the water at a boat's side hauls you out onto it ("${hw.prompt}"): the work boat's deck (its edge ${hw.spot} m over the water; you stand ${hw.above} m over it) and a rowboat (its side ${hr.spot} m; you stand ${hr.above} m), the view inside nothing on the way (${hw.inSolid}, ${hr.inSolid} frames) and the hands on the edge as you rise (${hw.handOff}, ${hr.handOff} m off it)`);
    check(hp.swim && hp.spot == null && !hp.started && hp.swimAfter && hp.prompt !== H.want && hq.swim && hq.spot == null && !hq.started && hq.swimAfter && hq.prompt !== H.want,
      `the pier and the quay are too high to haul out onto (over ${H.reach} m): Space there does nothing and no prompt offers it (pier ${JSON.stringify({ spot: hp.spot, started: hp.started })}, quay ${JSON.stringify({ spot: hq.spot, started: hq.started })})`);
    const Ld = r.ladder || {}, up = Ld.up || {}, dn = Ld.down || {}, W_ = Ld.want || {};
    check(Ld.ladders >= 3 && Ld.promptUp === W_.up && Ld.nearUp === 'up' && Ld.eTook && Ld.promptOn === W_.on && Ld.promptDown === W_.down && Ld.nearDown === 'down' && Ld.eDown,
      `a ladder says what E does and E does it: from the water "${Ld.promptUp}", on it "${Ld.promptOn}", from the top "${Ld.promptDown}"`);
    check(Ld.climbedTo > 0.6 && Ld.hang < 0.005 && Ld.backDown > 0.3 && Ld.stickUp > 0.3 && Ld.lookMost <= Ld.numbers?.look + 0.01 && Ld.handsStay && Ld.blocked,
      `you climb it yourself: forward climbs (${Ld.climbedTo} m up the rungs), letting go you hang (moved ${Ld.hang} m in 20 frames), back goes down (${Ld.backDown} m), a controller's stick does the same (${Ld.stickUp} m); you look round ${Ld.lookMost} rad and no further; the gun and fists keys do nothing and there is no saving on it`);
    check(Ld.top?.over && Ld.top.onPier && Ld.top.grounded && up.inSolid === 0 && up.noHold === 0 && up.notRung === 0 && up.rungs?.length >= 4 && up.handOff < 0.08,
      `up and over the top onto the pier (${JSON.stringify(Ld.top?.at)}): a hand held on a rung of the ladder itself in every frame of the climb (${up.noHold} frames with neither; rungs ${JSON.stringify(up.rungs)}; ${up.handOff} m off its hold at most, with an arm of ${Ld.numbers?.arm} m), and the view inside nothing (${up.inSolid} of ${up.frames} frames)`);
    check(Ld.turned != null && Ld.turned < 0.06 && Math.abs(Ld.under - Ld.numbers?.stand) < 0.02 && Ld.letGo && Ld.notAtOnce && Ld.inWater && Ld.offBottom && dn.inSolid === 0 && dn.noHold === 0 && dn.notRung === 0,
      `from the top you turn round to it (${Ld.turned} rad off facing it at the end) and step down until your feet are ${Ld.under} m under the edge; Space lets go and you drop into the water; going down past the last rung lets go too (the view inside nothing: ${dn.inSolid} of ${dn.frames} frames; ${dn.noHold} with no hand held)`);
  }
  // Phase 2, build 4 (D-113): the fireplace's fire on people, fewer flames far off, turned down in the sun. tools/build4-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./build4-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  build 4 check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-build4-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && !r.cleanup && r.stage === 'done', `the build 4 check ran to its end (${r.stage})`);
    const Fl = r.flames || {}, Su = r.sun || {};
    check(r.table?.on === true && r.table.style === 'B' && Fl.near >= 24 && Fl.tongues === 0 && Fl.meshes === 1 && Fl.skinNear === 1,
      `someone engulfed wears the fireplace's fire (style ${r.table?.style}, with the fire-damage table on): the soft skin of fire and ${Fl.near} soft flames, all of them one mesh (${Fl.meshes}), and no solid tongues on them (${Fl.tongues})`);
    check(Fl.mid > 0 && Fl.mid < Fl.near * 0.7 && Fl.far === 0 && Fl.skinFar === 1,
      `further off they cost less: ${Fl.mid} flames past ${20} m, none past ${36} m, where the skin of fire alone is drawn`);
    check(Su.noon > 0.95 && Su.night === 0 && Su.inside === 0 && Su.down > 0.2 && Su.down < 0.5,
      `in full sun the flames are turned down by ${Su.down} of their brightness (sunlit ${Su.noon}); not at night (${Su.night}) or indoors (${Su.inside})`);
  }
  // Phase 4, build 2 (D-125): people in the water, saved from it, alight and into it; what is said and what it costs. tools/water-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./water-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  water check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-water-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o), W5 = r.runs || [], full = /^fall( rising)? tread swim( wait swim)* mount climb over ashore (walk|act|stroll)$/;
    check(!r.error && !r.cleanup && r.stage === 'done', `the water check ran to its end (${r.stage})`);
    check(r.map?.ok && r.map.brinks > 40 && /ladder/.test(r.map.exits) && /beach/.test(r.map.exits) && !r.far && W5.length === 5 && W5.every((x) => x.in && full.test(x.phases.join(' ')) && x.took < 60 && Math.abs(x.y - 0.1) < 0.15),
      `a push over the edge of the pier (three sides) or the quay (two places) puts somebody in the harbor, and they come up, swim to a ladder and climb out onto the top of it by themselves, in ${W5.map((x) => x.took).join(', ')} s; from further off than a push carries they only stagger`);
    check(r.crowd?.length === 3 && r.crowd.every((c) => c.at.every((t) => t != null) && c.idle < 5 && c.most === 1), `several pushed in at once all climb out, one at a time, the nearest first, and none of them waits by a ladder that is free (${J(r.crowd)})`);
    check(r.click?.shoved && r.click.in, `a click with your hands down, beside somebody at the pier's edge, sends them over it (${J(r.click)})`);
    check(W5.every((x) => x.held > 60 && x.worst < 0.09 && x.feet < 0.05 && x.low > -0.2 && x.jump < 0.12),
      `they climb with their hands and feet on the rungs: a hand that holds is never more than ${Math.max(...W5.map((x) => x.worst))} m off its rung and a foot ${Math.max(...W5.map((x) => x.feet))} m (each frame of five climbs); swimming, their heads stay out of the water (lowest ${Math.min(...W5.map((x) => x.low))} m), and nobody is moved more than ${Math.max(...W5.map((x) => x.jump))} m in a frame`);
    check(W5.every((x) => x.radius === 0.3 && x.body && x.touch && x.wet > 100 && x.home), `out again they can be bumped into and hit as before, are wet through, and go home to change`);
    const N = r.named || {}, last = (x) => x?.said?.at(-1) || '';
    check(N.odessa?.fights && N.odessa.state === 'fight' && N.junie?.fights && N.junie.state === 'fight' && !N.eli?.fights && N.eli?.state !== 'fight' && !N.faye?.fights && N.faye?.state !== 'fight' && r.brave?.fights && r.brave.state === 'fight' && r.brave.foe,
      `Odessa and Junie come after you once they are out, and so does a townsperson with the nerve; Eli and Faye never do (Matt's card, Dec 22)`);
    check(/own boats/.test(last(N.odessa)) && /wrings out one sleeve/.test(last(N.eli)) && N.eli.does === 'sleeves' && /spits out some of the harbor/.test(last(N.junie)) && N.junie.does === 'spit' && /That was bracing/.test(last(N.faye)) && N.faye.does === 'shiver' && /Again/.test(last(N.again)) && !/wrings|Again/.test(last(N.third)) && /better be running/.test(last(r.brave)),
      `each has a line of their own the first time, with their hands doing what it says; the second time it is "${last(N.again)}", and while that rests only a look`);
    check(r.rest && Object.values(r.rest).every(Boolean), `a line rests three game days once it has been heard; when all that fit are resting the plainest is used, or nothing where it should be nothing; Odessa says nothing with a swear word in it (${J(r.rest)})`);
    const Sn = r.seen || {};
    check(Sn.kind === 'assault' && Sn.seen === 2 && Sn.victim === 'assault' && Sn.told && Sn.fled === 0 && Sn.eyes === 2 && Sn.came < 4.5 && (Sn.lines || []).some((l) => /That was a push|You don’t do that/.test(l)),
      `a push that is seen counts as a blow does and is told; those who saw it do not run for their lives but come to the edge and look (nearest ${Sn.came} m), and one of them says so`);
    const U = r.under || {}, Wk = r.weak || {};
    check(U.sea && U.high > -0.16 && U.lying === 1 && U.air > 20 && U.took > 20 && U.took < 45 && U.gone && U.left === 0 && U.dead && U.crime === 'killing' && U.rags === 0,
      `knocked out at the edge, somebody goes in limp and floats (their head ${U.high} m from the surface), and after ${U.took} s goes under and is gone for good: no body, nothing to search, and it counts as a killing (Matt's card, Dec 23)`);
    check(Wk.struggled > 8 && Wk.state === 'down' && Wk.limp && Wk.air > 5 && Wk.by, `somebody nearly dead cannot swim: they beat at the water for ${Wk.struggled} s and then float as if knocked out, and it is your doing`);
    check(/^burn leap rising tread/.test(r.fire?.phases || '') && r.fire.out && r.fire.alive && r.fire.said, `somebody alight on the pier runs to the edge and jumps in, and is out, alive, and says so (${r.fire?.phases})`);
    check(/aboard leap/.test(r.boat?.phases || '') && r.boat.out && Math.abs(r.boat.y - 0.1) < 0.15, `somebody pushed into the rowboat gets up in it, goes over the side and swims for it (${r.boat?.phases})`);
    check(r.kicked?.phase === 'fall' && /tread|swim|rising/.test(r.kicked.then || '') && r.kicked.exit <= 1, `a shove puts somebody on a ladder back in the water (${J(r.kicked)})`);
    const R = r.rescue || {};
    check(R.afloat && R.near && /hold E take hold/.test(R.prompt) && R.hold && R.sea && R.faceUp > 0.8 && R.headNear > 0.2 && R.headNear < 0.9 && R.head > -0.12 && R.hands?.every((h) => h < 0.2) && R.airUp,
      `swimming, you take hold of somebody floating by both shoulders (your hands ${R.hands?.join(' and ')} m from them) and they turn face up with their head by you, ${R.head} m from the surface, and stop drowning`);
    check(R.ashore && R.stood && R.ground && R.kept && R.went > 6 && R.saved && R.timer <= 8 && R.up && R.alive, `you swim them in, feel the beach under you, drag them up it, and they come round on the sand (${R.went} m in ${R.sec} s)`);
    const K = r.keep || {};
    check(K.air > 0 && K.air < 27 && K.mine === 1 && K.sea === 1 && K.back?.sea && K.back.air > 0 && Math.abs(K.back.air - K.air) < 2 && K.back.by && K.left?.gone && K.left.lying === 0 && K.left.dead,
      `a save keeps somebody floating, how long they have left (${K.air} s) and that it is your doing; leave them there and they are gone out`);
    check(r.sounds?.ready === 'bodyIn thrash rung waterOff goUnder' && /bodyIn/.test(r.sounds.swim) && /rung/.test(r.sounds.swim) && /waterOff/.test(r.sounds.swim) && r.sounds.own >= 3, `the five water sounds open and are played: a fall in, the rungs and the water running off somebody (${r.sounds?.swim}), and your own rungs (${r.sounds?.own})`);
    check(!r.awake?.can || (r.awake.held && !r.awake.menu && r.awake.back), `the screen is kept awake while you play, let go in the menu, and asked for again after it (${J(r.awake)})`);
  }
  // Phase 4, build 3 (D-133): signs and heads, the pry bar, how people fight, give up, watch and join in, who cannot be killed, waking up, breath. tools/brawl-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./brawl-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  brawl check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-brawl-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o), S = r.signs || {}, near = (a, b, k) => Math.abs(a - b) <= k;
    check(!r.error && !r.cleanup && r.stage === 'done', `the brawl check ran to its end (${r.stage})`);
    { const ok = S.dip?.there && S.dip.swung === 0 && S.dip.low < 1.5 && S.dip.groans === 0 && S.round?.there && S.round.swung === 0 && S.round.side > 0.5 && S.round.low > 1.5; check(ok,
      `somebody who sees a low sign dips under it in their stride (head down to ${S.dip?.low} m, the sign at 1.55 m less the hair) or goes round it (${S.round?.side} m to the side), and leaves it hanging still${ok ? '' : ' ' + J({ dip: S.dip, round: S.round })}`); }
    { const ok = S.miss?.there && S.miss.swung === 1 && S.miss.groans === 1 && S.miss.rub >= 1.1 && S.miss.rub <= 2.2 && S.miss.hand < 0.26 && S.run?.swung === 1 && S.run.groans === 1 && S.run.rub === 0 && S.carry?.swung === 1 && S.carry.rub < 0.9 && S.carry.hand === 9 && S.banner?.swung >= 1 && S.banner.groans === 0; check(ok,
      `somebody who does not see it walks into it: it swings, they groan and stand rubbing their head for ${S.miss?.rub} s (hand ${S.miss?.hand} m from it), then go on under it; running scared they only groan; with a crate in their arms they only stop; a banner swings and hurts nobody${ok ? '' : ' ' + J({ miss: S.miss, run: S.run, carry: S.carry, banner: S.banner })}`); }
    const R = r.rules || {};
    check(R.bar > R.fist * 1.6 && R.bare > R.bar * 0.4 && R.bare < R.bar * 0.5 && R.steel < R.bar * 0.25 && R.clash && !R.bareClash && !R.last?.lethal && R.last?.state === 'down' && R.finish?.lethal && R.finish.state === 'dead' && R.ground?.lethal && R.ground.state === 'dead' && !R.fists?.lethal && R.fists?.state === 'down',
      `the pry bar by the rules: ${R.bar} against a fist's ${R.fist}; a bare arm lets ${R.bare} of it through and another bar ${R.steel}; beaten down with it they are knocked out; a blow of it on somebody on the ground kills, and a fist never does (Matt's card, Dec 24)`);
    const Y = r.yours || {}, W4 = Object.values(Y.swings || {});
    check(Y.pier?.on === 'wood' && Y.pier.kind === 'pry_bar' && Y.has && Y.first === 'pry_bar' && Y.tap === 'pry_bar' && Y.down?.[0] === false && Y.opens && Y.held?.[0] === true && Y.held[1] === null && Y.lit === 'pry_bar' && Y.again === 'pry_bar',
      `a pry bar lies on the pier; taken, a tap of F raises it and lowers it, and holding F opens the wheel, for your fists and back`);
    check(W4.length === 4 && W4.every((x) => x.ok && x.hit && x.off < 0.35 && x.hand < 0.13) && Y.swings.head.side === 'head' && Y.swings.right.side === 'right' && Y.swings.left.side === 'left' && Y.swings.body.side === 'body' && Y.swings.head.up > 1.3 && Y.swings.body.up < 1.32 && Y.guard?.up && Y.guard.pose === 'press' && Y.guard.apart > 0.2 && Y.guard.apart < 0.45,
      `aimed up, right, left or down the bar's head is on them when it lands (${W4.map((x) => x.off).join(', ')} m from their middle), in your hand all the while; held as a guard your left hand is behind it (${J(Y.guard)})`);
    check(Y.fistCold === 'down' && Y.beaten > 2 && Y.cold?.ok && Y.cold.last && Y.cold.state === 'dead', `looking down at somebody lying out cold, one punch lands and hurts them (${Y.beaten} of the ${Y.kill} that would kill) and the bar kills them`);
    const F = r.withFists || {}, B2 = r.withBar || {};
    { const ok = [F, B2].every((x) => Object.keys(x.sides || {}).length >= 4 && x.combos >= 1 && x.runs >= 3 && x.hits >= 5 && x.min > 0.6 && x.max < 3 && x.circled > 2.5 && x.foot < 0.03) && B2.tips?.length >= 4 && B2.tips.every((v) => v < 0.65) && B2.tips.filter((v) => v > 0.3).length <= Math.ceil(B2.tips.length / 15); check(ok,
      `a townsperson fights with straight blows, hooks and blows to the body, in runs and combinations, going round you and in and out (${F.min} to ${F.max} m; ${F.circled} radians round in 45 s), with their feet planted between steps; with a pry bar its head is on you at every blow that lands (${Math.max(...(B2.tips || [9]))} m at most)${ok ? '' : ' ' + J({ F, B2 })}`); }
    const En = r.enough || {};
    check(En.yields >= 3 && En.yields + En.runs === 10 && En.hands > 0 && !/fight/.test(En.after?.[0]) && /flee|yield|hit/.test(En.after?.[1]) && /flee|yield/.test(En.outdone), `badly hurt they put their hands up (${En.yields} of 10) or run (${En.runs}); it stays over, and hit again they run or beg; against a pry bar with their bare hands they have had enough sooner`);
    const M = r.meek || {};
    check(['eli', 'faye', 'amos'].every((k) => M[k] && !M[k].fought && M[k].states.includes('take')) && M.odessa?.fought && M.eli.hands > 0.05 && M.faye.off > 1.6 && M.amos.states.at(-1) === 'flee' && /arms up over his head/.test(M.eli.said.join()) && /keeps backing up/.test(M.faye.said.join()) && /I give up! I gave up already!/.test(M.amos.said.join()) && /answer for that/.test(M.odessa.said.join()),
      `Eli puts his arms over his head, Faye backs away with her hands open, Amos puts his up and runs: none of them ever hits back, and each says their own two lines; Odessa fights (Matt's card, Dec 22)`);
    const Wa = r.watch || {};
    check(Wa.most >= 2 && Wa.most <= 4 && Wa.near > 3.2 && Wa.far < 6 && Wa.against === 2 && Wa.helps === 1 && Wa.said?.includes('“Get off my neighbor!”') && Wa.left === 0 && Wa.odds === 0.25, `a fistfight draws a few to watch it (${Wa.most}, ${Wa.near} to ${Wa.far} m off) who go when it is over; a neighbor joins in, one fight in four, and never a third against you`);
    const Bu = r.bump || {};
    check(/not the only one in this town/.test(Bu.odessa?.[0]?.[0] || '') && /^“(Hey\.|Watch it\.)”$/.test(Bu.odessa[1][0] || '') && !Bu.odessa[2].length && Bu.filler?.[0].length === 1 && /twice|on purpose/.test(Bu.filler[1][0] || '') && !Bu.filler[2].length && Bu.dropped && /Look at that/.test(Bu.carry?.[0] || '') && /light/.test(Bu.night?.[0] || '') && /hurry|on fire/.test(Bu.run?.[0] || ''),
      `walked into, one of the six says their own line once a day, then "Hey." or "Watch it.", and the third time only looks; anybody else has a line, a second and a look; run into with a crate they drop it; in the dark they tell you to get a light`);
    const Sp = r.spared || {};
    check(Sp.shot?.[0] === 'down' && !Sp.shot[1] && Sp.shot[2] === false && Sp.bar?.[0] === 'down' && Sp.bar[2] && Sp.fire?.[0] === 'down' && !Sp.fire[1] && Sp.sea && Sp.under?.[0] === 'swim' && !Sp.under[1] && Sp.out?.[1] > -0.1 && Sp.may === false && Sp.mayDied === 'dead' && Sp.back,
      `the six cannot be killed: shot, brought down on with the bar, burned or gone under, they are knocked out and come round (in the harbor they swim out); a quest can end that for one of them`);
    const Tu = r.touch || {};
    check(Tu.lands === 60 && Tu.slips > 0 && Tu.duck?.dodged && Tu.duck.low > 0.2 && Tu.back?.dodged && Tu.back.gave > 0.3, `a blow that reaches lands (${Tu.lands} of 60, by somebody with no skill), and whoever is missed is seen to get out of its way: under one from the side (head ${Tu.duck?.low} m down) or back from one from above (${Tu.back?.gave} m) (${J(Tu.duck)} ${J(Tu.back)})`);
    check(Tu.kept?.join() === 'left,left,left,left' && Tu.up === 'head', `the side you flick to stays: through one blow and the next, with nobody in reach, and with nobody held on to; a flick up is the downward swing again (${Tu.kept})`);
    check(['left', 'right'].every((k) => Tu.cross?.[k]?.frames >= 5 && Tu.cross[k].span > 0.7 && Tu.cross[k].high > -0.35) && Tu.cross.left.from < 0 && Tu.cross.right.from > 0, `a swing from either side goes across your view: its head is in sight for ${Tu.cross?.left?.frames} and ${Tu.cross?.right?.frames} frames of its way (30 a second), over ${Tu.cross?.left?.span} and ${Tu.cross?.right?.span} of half the screen, and level with their head as it lands (${J(Tu.cross)})`);
    check(Tu.near > 0.9 && Tu.spun < 0.6 && Tu.next, `held on somebody, walking at them brings you to arm's length and no nearer (${Tu.near} m); stepping over somebody on the ground does not spin your view (${Tu.spun} radians); and when one is out of it your view goes to the next who is at you`);
    check(Tu.nerve?.same && Tu.nerve.few === 'flee' && Tu.nerve.firm === 'fight' && Tu.nerve.spread > 0.5 && Tu.prompt === '', `people differ in what they take, each the same every time: one runs after a single blow, one is still fighting with a tenth of their health; and nothing is offered in the middle of a fight (${J(Tu.nerve)})`);
    // D-136: the melee after Kingdom Come 2.
    const Cl = r.close || {}, Bs = Object.entries(Cl.blows || {});
    check(Bs.length === 8 && Bs.every(([, b]) => b.hit && b.from > 1.5 && b.at < b.from - 0.25 && b.at > 0.75 && b.out > b.at + 0.25 && b.sway > 0.03 && b.rest < 0.004), `each blow goes in from a step and a half off and you are out of reach again after it, your view going with it and coming back (${J(Cl.blows)})`);
    check(Cl.jar?.left > 0.25 && Cl.jar.right < -0.25 && Cl.jar.head > 0.2 && Cl.jar.body < -0.2 && Cl.jar.over < 0.06, `they take it by where it comes from: a swing from your left turns their head to your right (${Cl.jar?.left} rad), one from your right the other way (${Cl.jar?.right}); a straight one throws it back (${Cl.jar?.head}), one to the body doubles them over (${Cl.jar?.body}); and it passes off (${Cl.jar?.over})`);
    check(Cl.still?.sway === 0 && Cl.still.fwd < 0.02 && Cl.still.hit && Cl.slider, `with the setting at none your view does not move with your blows, and they land all the same (${J(Cl.still)})`);
    check(Cl.low?.thrown >= 20 && Cl.low.landed === Cl.low.thrown && Cl.low.knelt && Cl.low.view < -0.7, `on somebody on the ground every blow lands, from whatever side you come at them, falling, lying or out cold (${Cl.low?.landed} of ${Cl.low?.thrown}); you are on a knee and looking down at them (${Cl.low?.view} rad)`);
    check(Cl.beat?.punches >= 4 && Cl.beat.punches <= 9 && Cl.beat.state === 'dead' && Cl.beat.crime && Cl.spare?.state === 'down' && Cl.up?.step && Cl.up.idle, `enough punches kill somebody out cold (${Cl.beat?.punches}; Matt's card, Dec 24), and it is a killing; one of the six only stays out; a step, or a moment without a blow, gets you up (${J({ beat: Cl.beat, spare: Cl.spare, up: Cl.up })})`);
    const Yo = Cl.parry?.mine || {}, Hi = Cl.parry?.theirs || {}, ways = [Yo.fists, Yo.left, Yo.bars];
    check(ways.every((o) => o?.parried && o.cue > 0.3 && o.mark && o.act === 'parry') && Yo.bars?.sparks && !Yo.fists?.sparks, `the moment to parry is shown before a blow at you lands (from ${Yo.fists?.cue} s; ${Yo.bars?.cue} with bars), and a guard raised to it knocks the blow aside with the arm on that side, or the bar, with sparks off steel (${JSON.stringify(Cl.parry?.mine)})`);
    check(ways.every((o) => o?.open && o.back > 0.2 && o.head > 1 && o.answer < o.usual * 0.75) && Yo.tapped && !Yo.tapped.parried && Yo.tapped.blocked, `whoever is parried is thrown back (${Yo.fists?.back} m) with their arm and head knocked round and left open, and your answer comes quicker (${Yo.fists?.answer} s, usually ${Yo.fists?.usual}); a guard tapped over and over only blocks`);
    check([Hi.fists, Hi.bars, Hi.heavy, Hi.hot].every((o) => o?.parried && !o.hurt && o.act === 'turned' && o.cool > 0.4 && o.back && o.guard) && Hi.bars?.sparks && Hi.most && !Hi.most.parried, `somebody who fights for a living parries you, and so does somebody with a temper, but nobody else (Matt, Dec 24): your arm is thrown wide, it is a moment before you can strike again, and theirs comes back at you (${Hi.fists?.after} s after), which you can guard against (${JSON.stringify(Cl.parry?.theirs)})`);
    check(Cl.parry?.hot > 0.1 && Cl.parry.hot < 0.3 && ['on', 'off'].includes(Cl.parry.setting), `about one in five townsfolk has the temper for it (${Math.round(100 * (Cl.parry?.hot || 0))}%), and the mark can be turned off in Settings`);
    const Le = Cl.left || {}, Bg = Le.beg || {}, Mk = Le.marks || {}, Kn = Le.blade || {}, gone = (o) => o?.gone?.join();
    check(Le.up?.landed === Le.up?.thrown && Le.up?.thrown === 16 && Le.wide?.near && Le.wide.far && !Le.wide.behind, `nobody getting up off the ground is swung through (${Le.up?.landed} of ${Le.up?.thrown}; Matt, Dec 24), nor somebody close by whom you are not quite looking at; somebody behind you is not hit (${JSON.stringify(Le.wide)}${Le.up?.missed?.length ? '; ' + Le.up.missed.join(', ') : ''})`);
    check(Bg.kneel > 45 && Bg.run < 45 && Bg.run > 5 && Bg.spared?.begs && Bg.spared.prompt && Bg.spared.head > 0.85 && Bg.spared.head < 1.3 && Math.max(...Bg.spared.knees) < 0.2 && Bg.spared.hips < 0.65 && Bg.spared.hands > 0.8 && Bg.spared.spare && Bg.spared.head2 > 1.35, `most who are beaten beg for their life on both knees with their hands up (${Bg.kneel} of 100; ${Bg.stand} only put their hands up, ${Bg.run} run), and get up when you let them go (${JSON.stringify(Bg.spared)})`);
    check(Bg.killed?.dead && Bg.killed.cruel && Bg.killed.cost < Bg.plain && Bg.plain < 0, `killing somebody who begs costs more than any other killing, once it is told (${Bg.killed?.cost}, not ${Bg.plain})`);
    check(Mk.fist?.includes(1) && Mk.bar >= 1 && Mk.grew > 1.5 && Mk.raw && Mk.cut && !Mk.other && Mk.draws?.[0] === Mk.draws?.[1] && Mk.most <= 12 && /marks/.test(Mk.keys) && Mk.keep < 2600, `blows leave their marks where they land: bruises, blood that grows with each, raw flesh in the end, cuts from a blade; on nobody else who looks the same, and with nothing more to draw (${JSON.stringify(Mk)})`);
    check(Kn.fresh?.hit && Kn.fresh.wields === 'machete' && !gone(Kn.fresh) && Kn.light?.hit && !gone(Kn.light) && gone(Kn.hurt) === 'leftArm' && Kn.hurt.alive && gone(Kn.left) === 'rightArm' && /Leg$/.test(gone(Kn.leg)) && gone(Kn.kills) === 'head' && !Kn.kills.alive, `the machete takes an arm or a leg only off somebody badly hurt and only with a heavy swing, from the side it came from, and a head only as it kills (Matt, Dec 24; ${JSON.stringify(Kn)})`);
    check(Kn.cold?.caved && Kn.cold.state === 'dead' && !gone(Kn.cold), `a bar on somebody out cold caves the head in and it stays on (his card, Dec 24)`);
    check(Le.club?.held && Le.club.wields === 'limb' && !Le.club.loose && Le.club.hit === 'limb' && Le.club.drawn === 'limb' && Le.club.back === 'arm' && !Le.club.club, `an arm you carry goes up as a club with F, hits, and comes down as a thing carried (${JSON.stringify(Le.club)})`);
    check(Le.swap?.join() === 'pry_bar,machete,,pry_bar' && Le.steps?.slider === 'range', `the wheel goes from one weapon to the next and to your fists (${Le.swap?.map((x) => x || 'fists').join(', ')})`);
    const Dr = r.drifter || {};
    check(Dr.has && Dr.close?.[1] === 'pry_bar' && !Dr.close[2] && Dr.gunHid && Dr.away?.[0] === 'gun' && !Dr.away[1] && Dr.empty?.[1] === 'pry_bar' && ((Dr.nerve === 'flee' && /worth it|Take it/.test((Dr.said || []).join())) || (Dr.nerve === 'yield' && /I’m done/.test((Dr.said || []).join()))) && Dr.dropped && Dr.empty2 === 0 && /revolver/.test(Dr.loot || '') && Dr.fist?.on && Dr.fist.tris[0] < Dr.fist.tris[1] && Dr.fist.off > 0.05 && Dr.fist.off < 0.14 && Dr.open && Dr.woke?.[1] === 1 && Dr.noGun?.[1] === 'pry_bar',
      `the drifter puts his gun away and comes at you with a pry bar, a closed fist round it, when you are on top of him or the gun is empty, goes back to it when you are off, and begs or runs when badly hurt; knocked out he drops the bar and has his gun on him to be taken, and takes the bar up again when he wakes`);
    check(r.newer?.length === 3 && r.newer.every((x) => x.base && x.fists && x.bar > 0.05 && x.bar < 0.14 && x.off && x.own && x.kept && x.marks) && r.newer[0].empty,
      `townsfolk on the new bodies fight with closed fists, hold the bar in one, carry blood and cuts on their own skin and clothes, and lose a limb as the others do; the part keeps its picture when they are gone (${J(r.newer)})`);
    const Dk = r.dark || {};
    check(Dk.lost === 11 && Dk.left === 20 && near(Dk.mins, 62, 5) && near(Dk.health, 0.3, 0.04) && Dk.moved < 0.6 && Dk.took === 11 && Dk.onHim === 31 && Dk.fists?.lost === 0 && Dk.fists.money === 30 && /stay there|Go home, Marlowe/.test(Dk.fists.said || '') && near(Dk.fists.mins, 120, 4) && near(Dk.fists.at[0], 0.5, 0.6),
      `beaten down by the drifter's pry bar you wake where you fell an hour later with a third of your Betties gone (${Dk.lost} of 31), and they are on him; beaten by a townsperson you keep them; a quest can have you wake somewhere else, later (${J(Dk)})`);
    const Br = r.breath || {};
    check(near(Br.run, 20, 1.2) && Br.after === 0 && Br.back > 0.5 && Br.back < 5 && near(Br.jump, 8, 0.6) && Br.up && Br.tired && near(Br.drag, 12, 2.5) && Br.dragging,
      `you can run flat out for ${Br.run} s, then only walk until some of your breath is back (${Br.back} s); a jump costs ${Br.jump} and is not to be had without it; dragging somebody costs ${Br.drag} in 3 s (Matt's card, Dec 24)${Br.gate ? '; your keys were off: ' + JSON.stringify(Br.gate) : ''}`);
    const La = r.lantern || {};
    check(La.took && La.left && La.can && La.wields === 'pry_bar' && La.hand < 0.16 && La.side < -0.05 && La.swung && La.kept && La.back, `with a lantern in your hand F moves it to your left, held by its handle there, and the right swings the bar; hands down, it is in your right again (${J(La)})`);
    check(r.sounds === 'painMan painWoman hurtMan hurtWoman downMan downWoman groanMan groanWoman barHit barBlock barSwing barDrop' && ['Man', 'Woman'].every((w) => r.voices?.[w]?.join(' ') === `pain${w} hurt${w} hurt${w} down${w}`), `the sounds of build 3 open (${r.sounds}); a light blow is a huff, a heavy one or the bar a cry, and somebody put out goes down with the breath leaving them, for men and women each (${J(r.voices)}) (D-135)`);
  }
  // Phase 4, build 4's second half (D-138): the badly hurt, bandages, you bleeding, coming on a body, the molotov, spreading fire, bullet holes, the dog. tools/hurt-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./hurt-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  hurt check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-hurt-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o), H = r.hurt || {}, Sx = r.six || {}, Me = r.mercy || {}, Lo = r.lost?.leg || {}, Ba = r.bandage || {}, La = r.laid || {}, Wo = r.words || {}, Ne = r.neighbor || {}, Yo = r.you || {}, Fo = r.found || {}, Mo = r.molotov || {}, Sp = r.spread || {}, Ho = r.holes || {}, Do = r.dog || {}, Ds = r.dogs || {}, Ke = r.kept || {};
    check(!r.error && !r.cleanup && r.stage === 'done', `the hurt check ran to its end (${r.stage})`);
    check(H.at?.state === 'down' && H.at.hurt && H.at.badly && !H.at.down && H.at.crime === 'assault' && H.took > 100 && H.took < 140 && H.phases === 'crawl,fall,lie' && H.moans > 8 && H.crawled > 0.8 && H.hands < 0.3 && H.low < 0.3 && H.end?.[0] === 'dead' && H.killing === 'killing' && H.blood, `shot down but not dead, somebody lies there awake, holds the wound (hand ${H.hands} m from it), moans, drags themselves off (${H.crawled} m), and bleeds to death in ${H.took} s (Matt's card, Dec 25: about 2 minutes), and then it is a killing (${J(H.at)})`);
    check(H.head === 'dead' && H.fist?.[0] === 'down' && !H.fist[1] && H.most === H.of, `never of a round in the head, nor of fists, and no more than ${H.of} of them at once in a place`);
    check(Sx.lies?.[0] === 'down' && Sx.lies[1] && Sx.lies[2] === 0 && Sx.end?.[0] === 'down' && !Sx.end[1] && !Sx.end[2] && Sx.end[3] && Sx.crime !== 'killing' && Sx.up && Sx.bar?.[0] === 'down' && !Sx.bar[1] && !Sx.bar[2], `the people the story still needs lie there like anybody, and pass out instead of dying of it, or of a bar as they lie there; they come round (the Story chat's rule, Dec 25; ${J(Sx)})`);
    check(Me.who && Me.state === 'dead' && Me.kind === 'killing' && Me.still === 'dead', `a shot into somebody lying there ends it, and it is a killing (${J(Me)})`);
    check(Lo.maimed === 'leftLeg' && Lo.off && Lo.lost && Lo.state === 'down' && Lo.screams > 0 && Lo.crawled > 0.5, `a leg off, they scream, go down, and drag themselves along on their arms (${J(Lo)})`);
    check(Ba.near && !Ba.none && Ba.promptNone === 'Townsperson: badly hurt. You have no bandage.' && Ba.prompt === 'Townsperson: E bandage them' && Ba.quick === 2 && Ba.slow > 3.3 && Ba.began && Math.abs(Ba.took - Ba.slow) < 0.3 && Ba.left === 2 && Ba.dressed && !Ba.bleeds && Ba.gained > 5 && Ba.cloth && Ba.steady && Ba.up < 22 && Ba.moves && Ba.health >= 0.3 && Ba.health < 0.6, `E puts a bandage on them (${Ba.took} s; ${Ba.quick} s with all of Medicine), the bleeding stops, the cloth shows, and ${Ba.up} s later they get up and walk off with a third of their health; with no bandage it says so`);
    check(Ba.mended && Ba.counts && Ba.back === 'town 13' && Ba.once, `somebody you hurt yourself: it makes up for part of what the beating cost you, once, and says so (Matt's card, Dec 25; ${Ba.back})`);
    check(La.hurt && La.waits && La.state === 'down' && La.alive && La.laid === 1, `with a leg off they cannot walk home: bandaged, they lie there until they are fetched, and stay home for good (${J(La)})`);
    const by = /Not you\.|You’re helping\?/, not = /Go ahead\.|Talk to me\./, call = /Somebody! Over here|I’m holding it|Don’t go\.|I left the stove/;
    check(call.test(Wo.mine?.called) && by.test(Wo.mine.tied) && /That doesn’t make us even/.test(Wo.mine.tied) && call.test(Wo.not?.called) && not.test(Wo.not.tied) && /What do I \*owe\* you/.test(Wo.not.tied) && not.test(Wo.unseen?.tied) && !by.test(Wo.unseen.tied) && /I’d have left me there/.test(Wo.began?.tied) && /Please\. I’m done|You got anything for this/.test(Wo.drifter?.called) && /I’d have left me there/.test(Wo.drifter.tied), `they call for help, and what they say as you bandage them goes by who hurt them, as far as they know (${J({ mine: Wo.mine?.tied, not: Wo.not?.tied, began: Wo.began?.tied })})`);
    check(/Put something on it|Go get Celeste/.test(Wo.more?.called) && ['eli', 'faye', 'amos'].every((k) => Wo[k]?.called === '') && /You remembered the knot/.test(Wo.eli?.tied) && /very good at this/.test(Wo.faye?.tied) && /one of my bandages/.test(Wo.amos?.tied), `a neighbor who sees it shouts what they would do; the ones who never fight back lie there without calling, and each has one line of their own for the bandage`);
    check(Ne.dressed && Ne.near < 1.2 && Ne.how === 'Fixing_Kneeling' && Ne.took < 45, `a neighbor who sees it comes, kneels down by them (${Ne.near} m) and bandages them (${Ne.took} s in)`);
    check(!Yo.fist && !Yo.guarded && Yo.cut && Yo.label && /^You’re bleeding\. A bandage stops it/.test(Yo.told || '') && Yo.secs > 50 && Yo.secs < 70 && Yo.over === 'The bleeding has stopped.' && Yo.lost > 4 && Yo.lost < 16 && Yo.drips > 20 && Yo.floor >= 5 && Yo.stopped && Yo.labelOff && /Hold still/.test(Yo.said || ''), `a blade, a bite or a round makes you bleed, not a fist and not through your guard: ${Yo.lost} health over ${Yo.secs} s, never to death, and it stops by itself, or at once with a bandage (Matt's card, Dec 25)`);
    check(Fo.known === '“It’s Lottie. It’s Lottie.”' && Fo.comes < 1.6 && /Oh, no\. No, no|Somebody come here|Go get the sisters/.test(Fo.stranger || '') && /What did you do/.test(Fo.you || '') && /Somebody’s going to have to tell somebody/.test(Fo.alone || ''), `whoever finds a body goes up to it (${Fo.comes} m) and says so: a name if they knew them, "What did you do?" with you standing there; alone, you say it to yourself (${J(Fo)})`);
    check(Mo.laid === 3 && Mo.held && Mo.unlit && Mo.dry?.join() === '1,0' && Mo.style === 'bomb' && Mo.litHeld && Mo.fire?.r === 1.2 && Mo.fire.life > 10 && Mo.fire.far > 3 && Mo.soot >= 1 && Mo.flames > 14, `three molotovs lie on the pier; the rag is lit as you draw back to throw, it breaks into a fire ${Mo.fire?.r * 2} m across that burns ${Mo.fire?.life} s and leaves its black on the ground; one that was never lit only breaks (${J(Mo)})`);
    check(Sp.spread >= 2 && Sp.burnt === Sp.spread && Sp.most <= 7 && Sp.gone?.every(Boolean) && Sp.far && Sp.dark < 0.35 && Sp.walls >= 1 && Sp.ground >= 1 && Sp.stands && Sp.left === 0 && Sp.took < 60, `fire goes from the oil to a crate beside it and on to the next, blackens them and leaves charcoal, blackens the wall, and goes out; a crate further off is not touched and the building stands (${J(Sp)})`);
    check(Ho.wall === 1 && Ho.off < 0.05 && Ho.upright && Ho.ground === 2 && Ho.person?.[0] && Ho.person[1] === 2 && Ho.sea?.[0] === 0 && Ho.most <= Ho.cap, `a round leaves a hole in the wall or the ground where it hit (${Ho.off} m off), none in the sea or behind somebody it hit, and never more than ${Ho.cap} marks of the kind`);
    check(Do.root === 0 && Do.aim?.[0] && /front/.test(Do.aim[2] || '') && Do.off?.maimed === 'frontLeft' && Do.off.state === 'hurt' && Do.off.alive && Do.off.bone && Do.off.piece === 1 && Do.took > 14 && Do.took < 28 && Do.lift > 0.05 && Do.whimpers >= 3 && Do.end?.[0] === 'dead' && Do.low < 0.5, `a round can take a leg off the dog: it goes down whimpering, tries to lift its head (${Do.lift} m), and bleeds to death in ${Do.took} s; nothing of it is left hanging in the air (${J(Do.off)})`);
    check(Do.apart?.[0] === 'frontLeft,head,rearRight' && Do.apart[1] && Do.apart[2] === 'doghead' && Do.found && Do.kept?.dead === 1 && Do.kept.cut === Do.apart[0] && Do.kept.pose && Do.again?.[0] === 'dead' && Do.again[1] && Do.again[2], `dead, it can still come apart, and it lies there without them when you are back (${J(Do.again)})`);
    check(Ds.laid?.[0] === 'hurt' && Ds.laid[1] && !Ds.laid[2] && Ds.laid[3] === 'dead' && Ds.head?.[0] === 'dead' && Ds.not?.[0] === 'dead', `what would kill it can leave it lying badly hurt instead, never a round in the head, and a blow ends it (${J(Ds)})`);
    check(Ke.was && Ke.rec?.part === 'leftLeg' && Ke.back?.part === 'leftLeg' && Ke.back.alive && Ke.back.bleeds && Ke.back.state === 'down' && Ke.later?.dead && !Ke.later.hurt, `left lying hurt, they lie there still, and bleed still, when you are back; gone too long, they are dead (${J(Ke)})`);
    check(r.sounds?.ready === 'moanMan moanWoman screamMan screamWoman ragLit fireBomb bandage dogWhimper', `the eight new sounds open (${r.sounds?.ready})`);
  }
  // Phase 4, build A (D-140): the law, being caught, keeping people quiet, the watch, the lock-up, working off a fine. tools/law-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./law-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  law check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-law-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o), Re = r.record || {}, Qu = r.quiet || {}, Ca = r.caught || {}, St = r.stops || {}, Ch = r.chase || {}, Gu = r.gun || {}, Lk = r.lockup || {}, Am = r.amends || {}, To = r.town || {};
    check(!r.error && !r.cleanup && r.stage === 'done', `the law check ran to its end (${r.stage})`);
    check(Re.held === 'junie,lottie' && Re.first?.[0] === '' && !Re.one?.[0] && Re.one[1] === 'steal' && /Nobody can prove it/.test(Re.one[3]) && /somebody stole from Amos/.test(Re.word?.[0]) && /it was you/.test(Re.word[1]) && Re.minds?.[0] === 'cold' && Re.minds[1] === -12 && Re.two?.[0] && Re.two[1] === 'Wanted by the watch: stealing.' && /People think it was you\./.test(Re.slips?.join()) && /The watch is looking for you\./.test(Re.slips.join()),
      `one record of every crime: somebody who saw it keeps it a while; the first to tell makes you suspected and costs you, the second is proof (${J(Re.one)}; ${J(Re.two)})`);
    check(Re.quiet?.[0] === 0 && Re.quiet[1] && Re.guard, `Eli never tells, Faye writes it down for the Cult, and one of the watch seeing it is proof enough`);
    check(Re.miss >= 70 && Re.miss <= 260 && Re.noticed?.[0] && Re.noticed[1] === 'Junie noticed something’s gone.' && /somebody stole from Junie/.test(Re.around) && Re.free === 0 && Re.nameless?.[0] === 'Somebody noticed something’s gone.' && Re.nameless[1] === 'Word is going around Goodhaven that there’s a thief.' && Re.near?.[0] === 'steal' && Re.week?.[0] === 0 && Re.week[1] === 'People have stopped asking about you.',
      `a theft nobody saw is missed ${Re.miss} minutes later and talked about; if two people saw you near it, it is you they mean; and a week on nobody asks (${J(Re.near)}, ${J(Re.week)})`);
    check(Qu.sixInTen > 15 && Qu.sixInTen < 32 && Qu.knows && /Leave it\./.test(Qu.opens?.[1]?.join()) && Qu.cost > 0 && Qu.waits === 0 && Qu.secrets === 1 && Qu.kept && Qu.still === 1 && Qu.hushed === 0 && Qu.sooner && Qu.wont !== Qu.paid,
      `somebody who saw can be paid (${Qu.cost} Betties; ${Qu.sixInTen} of 40 townsfolk take it) or frightened into silence, or not, and then they tell the sooner ("${Qu.paid}", "${Qu.wont}", "${Qu.scared}", "${Qu.not}")`);
    check(Qu.out?.[0] === 0 && Qu.out[1] && Qu.out[2] === 'steal' && Qu.says && Qu.once === null, `a secret can come out: it costs you with the town, it is known, and the one who talked says so once ("${Qu.says}")`);
    check(Ca.caught && Ca.after < 3 && Ca.replies?.length === 4 && /Put it back/.test(Ca.replies.join()) && Ca.gave?.join() === '0,true,0' && Ca.keeps?.join() === '0,1,0' && Ca.left === 3 && Ca.price > 0 && Ca.walk?.[0] === 'steal' && Ca.walk[1] === 'cold' && Ca.run === 'steal',
      `whoever's it is catches you at it and says so: put it back and it lies where it lay, talk them round and it is yours, pay (${Ca.price}), or go, and then it is proved (${J(Ca.replies)})`);
    check(St.gear?.every(Boolean) && St.night < 6 && St.near < 2.6 && /light/i.test(St.light?.[0]) && St.light[1].length === 4 && St.lamp > 0.9 && St.lampAt < 0.05 && St.shines && !St.again && St.back && St.held && !St.withLight,
      `out at night with no light Gus comes over with his lantern up (in his hand to ${St.lampAt} m, and it lights the street), asks once a night, and not at all if you carry one ("${St.go}")`);
    check(!St.walking && St.creep < 10 && St.creepSays?.[1]?.length === 2 && /good enough|had to ask|boring|If you say so/.test(St.through || '') && St.after === 1 && St.asks < 6 && St.suspect?.[1]?.length === 4 && St.packReplies?.length === 4 && St.clean && !St.twice, `creeping about by the store is asked about, walking there is not, and you can talk your way past them ("${St.through}"); suspected, you are asked once a day and your pack looked in ("${St.pack}" "${St.clean}")`);
    check(St.found && St.took === 0 && St.proof && St.fineReplies?.length === 3 && St.or?.length === 4 && /You owe a fine: \d+ Betties/.test(St.owes) && !St.notYet && St.owe && St.paid?.[0] && St.paid[1] === null,
      `stolen goods in it are taken and are proof; the fine can be paid, worked off or sat out, or owed, and they ask again another day (${St.owes})`);
    check(St.no && St.bad?.every(Boolean), `saying no to a search is allowed, and looks bad ("${St.no}")`);
    check(Ch.comes < 6 && Ch.says?.[1]?.[0] === '“All right. I’ll come.”' && Ch.on && /Remy: /.test(Ch.stop) && Ch.fights < 6 && Ch.wields === 'watch_club' && Ch.club?.[0] && !Ch.club[1] && Ch.hits > 0 && Ch.hurt >= 25 && Ch.gives < 2 && Ch.give,
      `with proof they come for you; walk off and it is a chase ("${Ch.stop}") with the club off the belt and in the fist (${Ch.hits} blows, ${Ch.hurt} health); hands down and standing still is giving up`);
    check(Ch.speed > 5.4 && Ch.speed < 6.2 && Ch.clip === 'Sprint_Loop' && Ch.lost > 13 && Ch.lost < 16 && Ch.over, `Nola runs at ${Ch.speed} m/s, faster than you; and they give up ${Ch.lost} s after losing sight of you`);
    check(/Get the shotgun/.test(Gu.says) && Gu.gone === 'gus' && Gu.comes < 6 && Gu.from < 4 && Gu.aims < 20 && Gu.true > 0.995 && Gu.hands?.[0] < 0.03 && Gu.hands[1] < 0.03 && Gu.range < 14.5 && Gu.other > 5 && Gu.fires < 6 && Gu.lowers < 5 && Gu.slung?.[0] && !Gu.slung[1],
      `a gun in your hand: Gus comes out of the visitor center with the shotgun, both hands on it (${Gu.hands?.join(' and ')} m), the barrels on you, and fires; put yours away and his goes on his back again (${J(Gu)})`);
    const N = Lk.night || {}, Ma = Lk.mark || {}, Th = Lk.three || {};
    check(N.shown?.[0] === 'Somebody carried you here.' && N.shown.at(-1) === 'They took back what you stole.' && N.day === 1 && N.time === '7:00' && N.at < 1.5 && N.mug === 0 && N.thefts === 1 && N.health && N.lines === 'The watch has nothing on you.' && /Nobody look at me/.test(Lk.out?.at(-1)) && Lk.who,
      `knocked out you wake in the lock-up: a night of dark lines, what you stole is taken back, and at seven one of them lets you out by the visitor center (${J(N.shown)}; ${J(Lk.out)})`);
    check(Ma.marked && Ma.look === 'thief' && Ma.shown?.filter((x) => /^Gus: /.test(x)).length === 3 && /thief’s mark/.test(Ma.line) && Th.days === 3 && Th.time === '7:00' && Th.bar === 0 && Th.fine === 150 && Th.shown?.length === 3,
      `a second theft is the thief's mark, put on by Gus and drawn on your wrist; a killing is three days, your weapons, and ${Th.fine} Betties owed (${J(Th.shown)})`);
    check(Am.sheet?.[0] === 'Working off your fine' && /Carry 11 crates/.test(Am.sheet[1]) && /The pay goes to Amos\./.test(Am.sheet[2]) && !Am.junie && !Am.done?.[0] && Am.done[1] === 0 && Am.done[2] === null && Am.end?.[0] && Am.nets?.[0] === 'The pay goes to the winter stores.' && Am.near && Am.begun && Am.one === 1 && !Am.late?.[0] && Am.late[1],
      `a fine can be worked off with crates, for no pay, or by mending nets on the beach; leave it two days and it is owed again (${J(Am.sheet)}; ${J(Am.end)})`);
    check(To.sus && To.only === null && To.hook && To.table?.join('|') === '1,3||2,4,5|3,4||1,2,3,4,5,7' && To.shut?.[0] && To.shut[1] && !To.open, `people who suspect you say so, once a day, and see the hook; nobody says a line the table keeps from them; and those who hate you keep the door shut ("${To.sus}" "${To.hook}" "${To.shut?.[1]}")`);
    check(To.goes < 15 && To.kneels === 'Fixing_Kneeling' && To.beside < 2 && To.said?.length === 3 && To.known?.[0] && To.known[1] && /anybody|Nobody|accident|fault|just happened/.test(To.nobody || ''), `one of the watch goes to a body, kneels by it (${To.beside} m), and says whether somebody did it (${J(To.said)}; "${To.nobody}")`);
  }
  // Phase 4, build B (D-141): the hand weapons and the torch, wear and mending, the weapon wheel, the Pack's sections. tools/arms-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./arms-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  arms check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-arms-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o), Yo = r.yours || {}, Wy = r.ways || {}, Th = r.theirs || [], We = r.wear || {}, Wh = r.wheel || {}, Pa = r.pack || {}, To = r.torch || {}, Pl = r.places || {};
    check(!r.error && !r.cleanup && r.stage === 'done', `the arms check ran to its end (${r.stage})`);
    const kinds = Object.keys(Yo), off = kinds.filter((k) => { const y = Yo[k]; return !(y.up === k && y.shown && y.view && y.r < 0.12 && (y.l == null || y.l < 0.12) && [y.head, y.right].every((b) => b?.[0] && b[1] > 3 && b[2] < (k === 'shovel' ? 0.85 : 0.75) && b[3])); });
    check(kinds.length === 11 && !off.length && Yo.boat_hook.l && Yo.shovel.l, `eleven hand weapons, each held where a hand holds it (the boat hook and the shovel in both), landing with its own end from the front and from the side${off.length ? ': not ' + off.map((k) => k + ' ' + J(Yo[k])).join('; ') : ''}`);
    check(/knifeHit/.test(Yo.gutting_knife?.head?.[3]) && ['belaying_pin', 'watch_club', 'baton'].every((k) => Yo[k]?.head[3] === 'woodHit') && Yo.pipe?.head[3] === 'pipeHit' && Yo.shovel?.head[3] === 'shovelHit' && Yo.pry_bar?.head[3] === 'barHit' && Yo.sickle?.head[3] === 'splat', `each is heard as what it is (${kinds.map((k) => Yo[k].head?.[3]).join(', ')})`);
    check(Wy.round?.[0] && Wy.round[1] === 0.6 && Wy.round[2] === 0.45 && Wy.gaff?.join() === 'true,true' && Wy.hook?.join() === 'false,true,true' && Wy.knife?.every(Boolean) && Wy.shovel && Wy.reach && Wy.gentle?.join() === 'false,true',
      `each has its own way: a sickle comes round a guard (${Wy.round?.[1]} of it gets by, not ${Wy.round?.[2]}), a heavy gaff from the side hauls them in and opens them, a boat hook is thrust, or swept round, from out of reach, a knife is quick and close, a shovel floors them; and in the watch's hands nothing kills`);
    check(Th.length === 6 && Th.filter((t) => t.newer).length === 3 && Th.every((t) => t.wields === t.k && t.r < 0.06 && (t.l == null || t.l < 0.07) && t.hit && t.near < 0.7 && t.low > 0.68), `anybody can use them, on the old bodies and the new: hands on it, both where it takes both, it lands, and a long step in does not sit them down (${Th.map((t) => `${t.k} ${t.r}${t.l != null ? '/' + t.l : ''} m, hips at ${t.low}`).join('; ')})`);
    check(We.blows > 90 && We.blows < 140 && We.state === 1 && We.keen === 0.88 && We.told && We.heavy === 0.6 && We.sickle === 0.65 && We.most?.join() === '100,true,0.65' && We.better?.join() === '0,1' && We.worse === 100,
      `a pry bar is worn after ${We.blows} blows that land, a sickle sooner; worn right through it does ${We.most?.[2]} of its harm and never breaks; of two, you use the better`);
    check(We.none === 'none' && We.fine === 'fine' && We.kit === true && We.secs > 3.6 && We.secs < 4.1 && We.after?.[0] === 60 && We.after[1] === 2 && We.after[2] && We.hands?.[0] < 0.13 && We.hands[1] < 0.13 && We.hands[2] > 1 && We.hands[3] && We.stone >= 4 && We.gone && We.stopped?.join() === 'true,2',
      `a repair kit puts part of it right anywhere (100 to ${We.after?.[0]} at 20 Repair), and your own hands do it, ${We.secs} s, the left on the handle and the right along it with the stone (${We.hands?.[2]} m of it), heard at each stroke; broken off, the kit is kept`);
    check(We.near && /Workbench: hold E to fix your \w+/.test(We.prompt) && We.began && We.on < 0.05 && We.look?.[0] < 0.1 && We.look[1] && We.benched === 0 && We.mins >= 10 && We.mins <= 60 && We.away && We.letGo?.join() === 'true,50',
      `at the workbench on the quay, holding E fixes all you have, one after another, on its top and for nothing but the time (${We.mins} minutes); let go, and it stops ("${We.prompt}")`);
    check(Wh.on?.split(',').sort().join() === 'gutting_knife,pry_bar,revolver,shovel' && !Wh.tap0 && Wh.tap && !Wh.away && Wh.held && Wh.stays && Wh.slow < 0.1 && Wh.shown === 5 && Wh.fists === 'fists' && Wh.points === 'shovel' && Wh.stick?.[0] && Wh.eyes && Wh.name === 'Shovel' && Wh.taken?.join() === 'false,shovel,true,shovel' && Wh.before === 'pry_bar',
      `the weapon wheel: a tap of 2 or right on the D-pad is the gun, held it opens and stays up, time all but stops, the stick points and what it points at stays lit, RT takes it (${J(Wh.taken)})`);
    check(Wh.again?.join() === 'true,pry_bar' && Wh.closed?.join() === 'false,shovel,false' && Wh.byF?.join() === 'true,true' && Wh.scroll && !Wh.two && !Wh.down && Wh.auto?.join() === 'true,false' && Wh.full?.join() === 'true,8,8' && Wh.kept && Wh.saved,
      `it opens on what you had before; right on the D-pad, or 2, closes it and nothing changes; F held opens it too; being knocked down shuts it; new weapons go on by themselves up to eight, what you took off stays off, and a place is kept for what you put down`);
    check(Pa.tabs === 'Weapons|Clothes|Food and medicine|Quest things|The rest' && Pa.lists?.weapons === 'Pry bar,Repair kit × 2' && /Work clothes/.test(Pa.lists.clothes) && /Bandage/.test(Pa.lists.food) && /Cult banner/.test(Pa.lists.quest) && /Stoneware mug/.test(Pa.lists.rest) && Pa.round === 'weapons' && Pa.back === 'rest' && Pa.pad === 'weapons',
      `the Pack is in five sections across the top (${Pa.tabs}), turned with Q and E or LT and RT`);
    check(/Fix it \(2 kits\)\|.*wheel\|Hold\|Drop/.test(Pa.acts) && Pa.bar && Pa.pic && Pa.wheel0 && !Pa.wheel1 && Pa.wheel2 && Pa.mends?.join() === 'false,true' && Pa.company === 'Fix your Company baton' && /Company baton, badly beat up\|Repair kit\|Torch, burned out$/.test(Pa.marks), `a weapon there shows how worn it is and is put on the wheel, taken off it, or fixed, and the book shuts while your hands do it (${Pa.acts})`);
    check(!To.first && To.lit && To.hand < 0.16 && To.upright && To.flame && To.left?.[0] && To.left[1] && To.left[2] === 'pry_bar' && To.left[3] < 0.16 && To.shines?.[0] && To.shines[1] < 1.6 && To.two?.every(Boolean), `a torch lights itself in your hand and is held up; with a weapon out it is in the left, and for one that takes both hands it is set down, still lit; at night it lights the street round you (${J(To.left)})`);
    check(To.burnt?.join() === '0,50' && To.packed === 'torch,torch|w=50' && To.fresh && To.spent?.[0] === false && To.spent[1] === 100 && To.spent[2] && To.alight && To.fire && To.sea?.join() === 'true,false', `it burns five minutes in all, and how much is left is kept; thrown it can set somebody alight, or start a fire where it lands; the sea puts it out (${J(To.spent)})`);
    check(Pl.pub?.[0] === 'lottie' && Pl.store?.length === 4 && Pl.store.every((x) => /^amos:/.test(x)) && Pl.free?.split(',').length === 14 && Pl.owned === 'eli:shovel-3,junie:gaff-3,odessa:boat_hook-3,odessa:gutting_knife-3' && Pl.dry && Pl.bench && Pl.far && Pl.close && Pl.big === false && Pl.took === 'took',
      `one of each lies on the pier, free to take, and a few where people use them, which are somebody's (${Pl.owned}; ${Pl.store?.join(', ')}); from far off the small ones are not drawn`);
    check(Pl.club?.join() === '1,true' && Pl.fell?.[0] && Pl.fell[1] === 'gus' && Pl.fell[2] === 0 && Pl.fell[3] === '' && Pl.later === 'watch_club', `a watchman's club falls from his hand and can be taken, his, and he has another in three days`);
    check(r.sounds === 'knifeHit woodHit pipeHit shovelHit woodBlock woodDrop mend', `the seven new sounds open (${r.sounds})`);
  }
  // Phase 4, build C (D-142): the nine guns, in your hands, fired, worked and loaded; worn; close up; spears; the flare and the watch; old guns at home. tools/guns-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./guns-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  guns check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-guns-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o), Ki = r.kinds || {}, Ha = r.hands || {}, Fi = r.fired || {}, Fo = r.found || {}, Wo = r.worn || {}, Cl = r.close || {}, Sp = r.spears || {}, Fl = r.flare || {}, Wh = r.wheel || {}, Pl = r.places || {};
    const not = (o, f) => Object.keys(o).filter((k) => !f(o[k], k)), said = (l) => (l.length ? ': not ' + l.join(', ') : '');
    check(!r.error && !r.cleanup && r.stage === 'done', `the guns check ran to its end (${r.stage})`);
    const kinds = Object.keys(Ki), kOff = not(Ki, (k) => k.long > 0.15 && k.long < 1.25 && k.paints === 1 && k.name && k.about > 40 && k.icon && k.spots);
    check(kinds.length === 9 && !kOff.length && Ki.shotgun.long > 1 && Ki.company_pistol.long < 0.25, `nine guns, each with one sheet of paint, a name, a line, a picture on the wheel and three places for a part to go on (${kinds.map((k) => `${Ki[k].name} ${Ki[k].long} m`).join(', ')}${said(kOff)})`);
    const G9 = Object.fromEntries(kinds.map((k) => [k, Ha[k]])), hOff = not(G9, (h) => h?.shown && h.view && h.right < 0.16 && (h.left == null || (h.left < 0.13 && h.short < 0.03)) && Math.abs(h.sights[0]) < 0.03 && h.sights[1] <= 0.01 && h.sights[1] > -0.16);
    check(kinds.length === 9 && !hOff.length && ['shotgun', 'hunting_rifle', 'lever_rifle', 'speargun'].every((k) => Ha[k].left != null), `each is really held: your right hand on its grip, your left under the four long ones, and at your eye the end of its barrel is in the middle of your view (${kinds.map((k) => J(Ha[k]?.sights)).join(' ')}${said(hOff)})`);
    const CUES = { shotgun: 'gunOpen shellIn shellIn gunShut', hunting_rifle: 'boltOpen loadRound loadRound loadRound loadRound loadRound boltShut', lever_rifle: Array(8).fill('loadRound').join(' '), sawed_off: 'gunOpen shellIn shellIn gunShut', homemade_gun: 'doorBolt shellIn doorShut', speargun: 'spearIn bandsPull', flare_gun: 'gunOpen shellIn gunShut', company_pistol: 'plateOut plateIn knobPull', revolver: '' };
    const lOff = not(G9, (h, k) => h?.load.full && h.load.spent === { revolver: 6, shotgun: 2, hunting_rifle: 5, lever_rifle: 8, sawed_off: 2, homemade_gun: 1, speargun: 1, flare_gun: 1, company_pistol: 8 }[k] && Math.abs(h.load.took - h.load.secs) < 0.12 && h.load.short < 0.05 && h.load.cues.join(' ') === CUES[k]);
    check(kinds.length === 9 && !lOff.length, `each is loaded its own way, both hands on what they work and every step heard (${kinds.map((k) => `${k} ${Ha[k]?.load.secs} s`).join(', ')}${said(lOff)})`);
    check(Ha.wall?.[0] > 0.3 && Ha.wall[1] > 0.8 && Ha.open < 0.05, `a long gun is brought up out of the way of a wall in front of you (${J(Ha.wall)}; ${Ha.open} in the open)`);
    const OUT = { revolver: 1, shotgun: 7, hunting_rifle: 1, lever_rifle: 1, sawed_off: 7, homemade_gun: 7, speargun: 1, flare_gun: 1, company_pistol: 1 }, F9 = Object.fromEntries(kinds.map((k) => [k, Fi[k]])), fOff = not(F9, (f, k) => f && f.out === OUT[k] && f.left === { revolver: 5, shotgun: 1, hunting_rifle: 4, lever_rifle: 7, sawed_off: 1, homemade_gun: 0, speargun: 0, flare_gun: 0, company_pistol: 7 }[k] && f.loud[1] === 'shot' && !f.again && (['speargun', 'flare_gun'].includes(k) || f.holes === OUT[k]) && f.empties === (/rifle/.test(k) ? 1 : 0));
    check(kinds.length === 9 && !fOff.length && Fi.speargun.loud[0] < 12 && Fi.hunting_rifle.loud[0] === Math.max(...kinds.map((k) => Fi[k].loud[0])) && Fi.company_pistol.every < Fi.revolver.every && Fi.revolver.every < Fi.lever_rifle.every && Fi.lever_rifle.every < Fi.hunting_rifle.every, `each fires its own way: seven pellets from a shell, a hole for each in the wall, an empty thrown from the two rifles, and heard as far as it should be (${kinds.map((k) => `${k} ${Fi[k]?.loud?.[0]} m, every ${Fi[k]?.every} s`).join('; ')}${said(fOff)})`);
    check(['hunting_rifle', 'lever_rifle'].every((k) => Fi[k]?.cut && Fi[k].cut.after < 1.3 && Fi[k].cut.left === 1 && Fi[k].cut.spent === 2) && Fi.none === 'Empty, and you have nothing to load it with.' && Fi.more === 'Empty. R to reload.', `pull the trigger while a rifle is being loaded round by round and it is shut and fired with what is in it (${Fi.hunting_rifle?.cut?.after} and ${Fi.lever_rifle?.cut?.after} s); empty says so ("${Fi.more}", "${Fi.none}")`);
    const GIVES = { ammo_box: ['rounds', 6], shell_bundle: ['shells', 4], rifle_strip: ['rifle_rounds', 5], company_tin: ['company_rounds', 8], flare_pair: ['flares', 2], spear_bundle: ['spears', 3] };
    check(Object.entries(GIVES).every(([k, v]) => Fo[k]?.[0] === v[0] && Fo[k][1] === v[1] && Fo[k][2]) && ['rounds', 'shells', 'rifle_rounds', 'company_rounds', 'flares', 'spears'].every((k) => Fo[k]?.[0] === 1 && Fo[k][1] && Fo[k][2] > 20) && Fo.letGo?.join() === '6,0', `six kinds of ammunition, and what each find gives (${Object.keys(GIVES).map((k) => `${Fo[k]?.[2]}: ${Fo[k]?.[1]}`).join(', ')}); let go of a loaded gun and its rounds stay with you`);
    check(Wo.fine?.[1] === 0 && Wo.beat?.[1] === 0 && Wo.beat[0] > Wo.fine[0] * 1.35 && Wo.bad?.[0] > Wo.beat[0] * 1.1 && Wo.bad[1] > 0.04 && Wo.bad[1] < 0.24 && Wo.home?.[1] > 0.12 && Wo.home[1] < 0.4 && Wo.last === 100 && Wo.unbroken && /beat up/.test(Wo.shots?.[2] || ''), `a gun beat up shoots wider (${Wo.fine?.[0]} to ${Wo.beat?.[0]} rad), badly beat up wider still, and about one shot in eight only clicks (${Wo.bad?.[1]}); it never breaks (Matt's card, Dec 26); the homemade one clicks one time in four from the start (${Wo.home?.[1]})`);
    check(Wo.kit && Wo.rag && Wo.mended, 'a gun is fixed with a kit, by your own hands with a rag');
    check(Cl.off?.[0] >= 3 && Cl.off[1] === 0 && Cl.off[2] === 0 && Cl.head?.off.includes('head') && Cl.tame === 0, `a shotgun within 3 m that puts somebody down can take off what it hit (${Cl.off?.[0]} of 6 legs; a head), never further off, never one that did not put them down, and never with blood and gore off (Matt's card)`);
    check(Cl.harm?.[0] > Cl.harm?.[1] && Cl.harm[1] > Cl.harm[2] * 2 && Cl.harm[0] > 70 && Cl.rifle > 45, `a shotgun does most close up (${Cl.harm?.join(', ')} at 2, 8 and 20 m); the hunting rifle still hits hard at 20 m (${Cl.rifle})`);
    check(Sp.in?.slice(0, 3).every(Boolean) && Sp.in[3] < 12 && Sp.off < 0.5 && !Sp.standing && Sp.down && Sp.back?.[0] && Sp.back[1] === 1 && Sp.back[2] === 0 && Sp.wall?.join() === 'true,1' && Sp.wallBack && Sp.saved === 1 && Sp.left?.join() === '0,1', `the speargun is quiet (${Sp.in?.[3]} m); its spear stays in who or what it hits, moves with them, and can be pulled out of a wall or of somebody down, not of somebody on their feet; leave, and it lies there (${J(Sp)})`);
    check(Fl.sky?.[0] && Fl.sky[1] === 'flare' && Fl.light?.[1] > Fl.light?.[0] * 2 && Fl.up?.every((u) => u[0] && u[1]) && Fl.says && Fl.out?.every(Boolean), `a flare fired up lights the street at night (${Fl.light?.join(' to ')}) and goes out again; people look up at it, and one says so (${Fl.says})`);
    check(Fl.goes?.[0] === 'remy' && Fl.goes[1] && Fl.comes?.[1] < 4 && Fl.there && Fl.done && Fl.crimes === 0, `and whoever of the watch is out comes to see what's wrong (Matt's card), from ${Fl.comes?.[0]} m to ${Fl.comes?.[1]}: "${Fl.goes?.[1]}", then ${Fl.there}; it is no crime`);
    check(Fl.hurt?.[0] === 'down' && Fl.hurt[1] && Fl.hurt[2] && Fl.hurt[3] && Fl.hurt[4] < 2.4, `and with somebody hurt there they go to them and say what they say at a body, never that nobody is hurt (Matt's note, Dec 26: ${J(Fl.hurt)})`);
    check(Fl.on?.every(Boolean) && Fl.ground >= 1, 'a flare that hits somebody sets them on fire, and one shot at the ground burns there');
    check(Wh.on === 8 && Wh.took?.join() === 'true,shotgun' && Wh.swapped?.join() === 'true,company_pistol' && Wh.saved?.join() === 'company_pistol,1,7' && Wh.loaded?.join() === 'speargun,1,0' && Wh.old?.join() === 'revolver,4' && Wh.key?.[0] && Wh.lamp?.join() === 'true,true' && Wh.lampDown?.join() === 'true,false', `the wheel holds eight of them; each keeps what is loaded in it, in a save too, and an older save's revolver is read; a light goes on burning in your left hand beside a small gun and is set down for a long one (${J(Wh)})`);
    // (An earlier check has taken the revolver by now, or not.)
    const nine = (Pl.town || []).map((x) => x[0]).filter((x) => x !== 'revolver-1').sort().join(), first = kinds.filter((k) => k !== 'revolver').map((k) => `${k}-1`).sort().join();
    check(nine === first && Pl.pub?.[0]?.join() === 'shotgun-2,lottie,55' && Pl.store?.[0]?.join() === 'lever_rifle-2,amos,40' && Pl.house?.[0]?.join() === 'hunting_rifle-2,odessa,45' && Pl.ammo >= 6 && Pl.molotov, `one of each by the pier, with its ammunition (${Pl.ammo}); and old guns at home, worn and somebody's: ${J([Pl.pub, Pl.store, Pl.house])}`);
  }
  // The game does not stop to make a paint's program in the middle of play (D-144). tools/ready-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./ready-check.js', import.meta.url), 'utf8'));
    if (r.error) console.log('  ready check error:', r.error, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-ready-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && r.stage === 'done' && r.held > 100 && [r.dusk, r.dawn, r.shot, r.limb, r.again].every((n) => n === 0) && r.kept && r.broken === 0, `every paint's program is made while a place loads and kept: none at the first dusk, for somebody shot, or for a limb off (${JSON.stringify(r)})`);
    check(r.freeze?.[0] && r.freeze[1] === 'input' && r.freeze[2], `the freeze log has a stall in it, with which part of the game it was (${JSON.stringify(r.freeze)})`);
  }
  // Phase 4, build 1 (D-119): limp bodies, bodies that stay, pockets and searching, dragging, the sisters. tools/bodies-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./bodies-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  bodies check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-bodies-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o);
    check(!r.error && !r.cleanup && r.stage === 'done', `the bodies check ran to its end (${r.stage})`);
    const Ft = r.town || {}, Fp = r.pub || {};
    check(Ft.cases >= 10 && Ft.solid >= 5 && Ft.inSolid === 0 && Ft.notLimp === 0 && Ft.nan === 0 && Ft.high === 0 && Fp.cases >= 4 && Fp.solid >= 2 && Fp.inSolid === 0 && Fp.notLimp === 0 && Fp.nan === 0,
      `knocked out or killed, people go limp and fall against what is really there: in the street ${Ft.cases} (${Ft.solid} of them beside a wall or a post) and in the pub ${Fp.cases} (${Fp.solid}), and no bone of any of them came to rest inside something solid (${Ft.inSolid} and ${Fp.inSolid}${Ft.worst || Fp.worst ? ': ' + (Ft.worst || Fp.worst) : ''}); every one lies low and still, each pushed the way with room to lie (${Ft.clear} and ${Fp.clear} had room)`);
    const Cp = r.cap || {}, Ri = r.rise || {};
    check(Cp.most === Cp.limit && Ft.moving <= Cp.limit && Fp.moving <= Cp.limit && Cp.allLimp && Cp.low === 8 && Cp.clipFalls === 4 && Cp.timers && Cp.down?.[0] >= 100 && Cp.down[1] <= 140,
      `eight knocked out in the same moment: ${Cp.most} fall as ragdolls (never more than ${Cp.limit} move at a time) and the other ${Cp.clipFalls} by the fall's clip, nobody is stopped half way down (${Cp.low} of 8 lie low), and they are out for about two minutes (${Cp.down?.join(' to ')} s; Matt's card)`);
    check(Ri.up === Ri.of && Ri.of === 8 && Ri.clipsRight && Ri.headUp > 1.2 && Ri.far < 1.7 && Ri.health,
      `the knocked out get up from where they landed: ${Ri.up} of ${Ri.of} on their feet again (${Ri.backs} from their backs, the rest from their faces, each by the clip for how they lay), heads ${Ri.headUp} m up, standing within ${Ri.far} m of where their hips lay`);
    const Cr = r.crate || {}, St = r.stairs || {};
    check(Cr.hard >= Cr.flatAt && Cr.state === 'down' && Cr.flat && Cr.limp && Cr.alive && Cr.low < 0.7 && Cr.upAgain && Cr.after !== 'down' && Cr.mug && !Cr.mug.limp && Cr.mug.hard < Cr.flatAt,
      `a thrown crate that lands (as hard as ${Cr.hard}; ${Cr.flatAt} or more knocks flat) puts someone on the ground limp, alive, their head ${Cr.low} m up; they get up and go on (${Cr.after}); a mug (${Cr.mug?.hard}) does not`);
    check(St.top && St.fell > 0.45 && St.along > 0.6 && St.limp, `killed on the pub's stairs and sent down them, a body tumbles down: ${St.fell} m lower and ${St.along} m along (${J(St)})`);
    const Dg = r.dog || {}, Fo = r.follow || {};
    check(Dg.none || (Dg.state === 'dead' && Dg.began && Dg.rested && Dg.finite && Dg.highest < 0.8 && Dg.kept?.dead && Dg.kept.limp && Dg.kept.at < 0.3 && Dg.kept.saved === 1),
      `the dog goes limp too (${Dg.parts} parts), comes to rest whole and low (${Dg.highest} m at its highest), and lies there still, as it lay, after you have been through a door and back (${J(Dg)})`);
    check(Fo.fireAt != null && Fo.fireAt < 1.2 && Fo.pooled && Fo.marks >= 1 && Fo.legless && Fo.limp,
      `fire, blood and a lost limb follow the body: someone alight and killed burns where they come to lie (the fire ${Fo.fireAt} m from their hips), the blood pools there, and a leg taken off a body is no longer a part of it when it is moved again (${J(Fo)})`);
    const Sy = r.stay || {}, Sv = r.saved || {}, La = r.later || {};
    check(Sy.kept === 2 && Sy.one && Sy.dead && Sy.out && Sy.where?.[0] < 0.35 && Sy.where[1] < 0.35 && Sy.out2,
      `bodies stay: through a door and back, the dead one and the one knocked out lie where they lay, as they lay (heads ${Sy.where?.join(' and ')} m from where they were), each there once (${J(Sy)})`);
    check(Sv.ok && Sv.v === 8 && Sv.lying === 2 && Sv.dead && Sv.out && Sv.where?.[0] < 0.35 && Sv.where[1] < 0.35,
      `and in a save (version ${Sv.v}): loaded, both lie as they lay (${Sv.where?.join(' and ')} m)`);
    check(La.outUp && La.recGone && La.deadThere && La.notOut, `two game hours later the one knocked out is up and about, and the dead one lies there still (${J(La)})`);
    const Lo = r.loot || {};
    check(Lo.table?.odessa?.money === 8 && Lo.table.odessa.items?.join(',') === 'key_seabreeze,catch_tally,folding_knife,gull_feather' && Lo.table.drifter?.money === 20 && Lo.table.names === 10 && Lo.onSheet === Lo.had?.money && Lo.had.money <= 4,
      `people carry what is theirs: the Story lock's table for the named (Odessa: ${Lo.table?.odessa?.money} Betties, ${Lo.table?.odessa?.items?.join(', ')}; the drifter ${Lo.table?.drifter?.money}), a few Betties for anyone else (${Lo.had?.money})`);
    check(/Townsperson: E search, hold E drag/.test(Lo.prompt || '') && Lo.at && Lo.open && Lo.paused && Lo.steal && Lo.lines?.length === 2 && Lo.pad?.walk?.n >= 3 && Lo.pad.walk.unreachable?.length === 0 && Lo.pad.walk.skipped === 0 && Lo.pad.on === 'money' && Lo.pad.money === Lo.betties && Lo.pad.left?.join() === 'bottle',
      `looking at someone knocked out the play screen says "${Lo.prompt}"; a tap of E opens the page on their pockets, with the game paused; a controller reaches everything on it (${Lo.pad?.walk?.n} things, none skipped) and A on a line takes it (${Lo.pad?.money} Betties)`);
    check(Lo.page?.head === 'Townsperson, knocked outIs Your Neighbor Resting?“A good neighbor always stops to check.”' && Lo.page.note === 'This is theirs. Taking it is stealing if anyone sees you, and it will be marked as stolen.' && /All the money they have on them\.$/.test(Lo.page.about) && Lo.page.empty === 'Their pockets are empty.'
      && Lo.free?.note === 'They came after you first. Taking this isn’t stealing.' && r.collect?.slip?.plain === 'Someone found the body.' && r.collect.slip.small === '“Housekeeping is on the way!”' && r.collect.named === 'Someone found Eli Pruitt’s body.' && r.drag?.snag === 'Something’s in the way. You lost your grip.',
      `the search page and the lines about bodies are the plan doc's words (Phase 4 words, part 1, final Dec 22; D-123) (${J({ page: Lo.page, free: Lo.free?.note, slip: r.collect?.slip, named: r.collect?.named, snag: r.drag?.snag })})`);
    check(Lo.took >= 1 && Lo.stolen === 2 && Lo.plain === 0 && Lo.count === 2 && Lo.unseen && /Nobody saw/.test(Lo.told || '') && Lo.empty === 0 && Lo.words === 'stolen' && Lo.packSays && Lo.dropped && Lo.again === 2,
      `what is taken from a townsperson is marked stolen ("${Lo.words}": 2 bottles on a line of their own in the pack, which says so), unseen it costs nothing ("${Lo.told}"), and a stolen thing put down and picked up again is still stolen (${Lo.again})`);
    check(Lo.seen?.seen >= 1 && /Someone saw/.test(Lo.seen.told || '') && Lo.seen.moved < 0 && Lo.seen.stolen === 1 && Lo.free?.had === 20 && Lo.free.take && !Lo.free.theft && Lo.free.goods === 1 && Lo.free.marked === 0 && /drifter/i.test(Lo.free.name || '') && Lo.padShut && Lo.robbed === 0 && Lo.refilled === Lo.had?.money,
      `seen at it, it is theft (standing ${Lo.seen?.moved}); from the drifter, who was trying to kill you, it is free and unmarked; B shuts the page; someone robbed has no Betties for ${3} days, then ${Lo.refilled} again`);
    const Dr = r.drag || {}, Th = Dr.through || {};
    check(Dr.atBody && Dr.held && /Dragging Townsperson: E let go/.test(Dr.prompt || '') && Dr.went > 2 && Dr.still && Dr.came > 1.2 && Dr.behind < 1.9 && Dr.pace < Dr.walk * 0.5 && Dr.pace > Dr.walk * 0.18,
      `E held takes hold of a body ("${Dr.prompt}"): walking ${Dr.went} m with it, it came ${Dr.came} m along behind (${Dr.behind} m from you at the end), at ${Dr.pace} m/s (a walk is ${Dr.walk}; no running)`);
    check(Dr.two?.hands === 2 && Dr.two.parts?.length === 2 && Dr.two.short?.every((v) => v < 0.12) && Dr.look?.turned > 2.8 && Dr.look.still && Dr.look.bodyMoved < 0.3,
      `it takes both hands (Matt, Dec 22): one on each of ${(Dr.two?.parts || []).join(' and ')}, the arms reaching them (${(Dr.two?.short || []).join(', ')} m short standing still); and you can look right round behind you (${Dr.look?.turned} radians) with the body staying where it is (${Dr.look?.bodyMoved} m)`);
    const Ca = r.carried || {};
    check(Ca.still !== null && Ca.still < 0.03 && Ca.walk?.seen > 5 && Ca.walk.worst < 0.05 && Ca.walk.clip === 'Walk_Carry_Loop' && Ca.before === 0 && Ca.hit?.crates === 1 && !Ca.hit.inHands && Ca.hit.handsBack && Ca.hit.solid && Ca.hit.onGround !== null && (Ca.hit.onGround < 0.3 || (Ca.hit.calm >= 6 && Ca.hit.onGround < 0.45)) && Ca.hit.top < 6 && Ca.killed?.crates === 2 && !Ca.killed.inHands && Ca.cleared === 0,
      `somebody carrying a crate has both hands on it, standing (${Ca.still} m off) and walking (${Ca.walk?.worst} m at worst); struck, they drop it and it is a real crate that lands, not one hanging in the air (its middle ${Ca.hit?.onGround} m over what it lies on); so does someone killed; what is dropped is cleared away once you are gone from it (${J(Ca)})`);
    check(/, and bring them with you$/.test(Dr.doorPrompt || '') && Dr.stillAtDoor && Th.place === 'pub' && Th.there && Th.dead && Th.dragging && Th.near < 2.2 && Th.pubList === 1 && Th.townList === 0 && Dr.rested,
      `at a door the play screen says "${Dr.doorPrompt}", and E takes them through with you: in the pub they lie ${Th.near} m from you, still in your hold, kept with the pub and no longer with the town; let go, they come to rest (${J(Th)})`);
    const Co = r.collect || {}, Dn = Co.done || {}, Aw = r.away || {};
    check(Co.lastOut === true, `the second of the sisters may leave a step after the first and their cart (${Co.lastOut})`);
    check(Co.rec && Co.unseen && Co.stillThere && Co.found && Co.called && Co.wait >= Co.range?.[0] && Co.wait <= Co.range[1],
      `a body nobody has seen stays where it lies (five game hours, and nobody came); when someone comes by and sees it, it is found and the sisters are called (${Co.wait} game minutes on; Matt's card: "Stays until someone finds it")`);
    check(Co.sisters?.two === 2 && Co.sisters.women && Co.sisters.cart && Dn.phases?.join() === 'come,wash,lift,go' && Dn.gone && Dn.rec && Dn.sistersLeft && Dn.cartMoved > 10 && Dn.wrapped && Dn.solidCart === 1 && Dn.cartGone,
      `the Mouton sisters come in at the end of the lane with their handcart (it is solid, and rolls ${Dn.cartMoved} m), wash and wrap the body, lift it between them, and wheel it away: the body is gone, nothing is kept of it, and they leave with the cart (${J(Dn)})`);
    const Wk = Co.work || {}, Sp = r.stopped || {};
    check(Wk.steps?.join() === 'come-walk,come-park,come-kneel,wash-settle,wash-lay,wash-wash,wash-wrap,wash-tie,lift-hold,lift-up,lift-across,lift-on,lift-down,go-round,go-about,go-out'
      && Wk.push?.n > 10 && Wk.push.half < 0.04 && Wk.push.most < 0.14 && Wk.work?.n > 3 && Wk.work.half < 0.25 && Wk.bear?.n > 3 && Wk.bear.half < 0.25 && Wk.cloths === 2 && Wk.laid?.flat < 0.45 && Wk.laid.long > 0.45 && Wk.bodyShown === false && Wk.onCart?.off < 0.25 && Wk.onCart.up > 0.4,
      `they are seen to do it (Matt, Dec 22): she who pushes has both hands on the cart's handles (${Wk.push?.half} m off, ${Wk.push?.most} at most of the times looked); they lay the body straight, wash it with a cloth each, draw the linen up and tie it, all with their hands on it (${Wk.work?.half} m off, looked at with the clock run at three times its pace), carry it between them (${Wk.bear?.half} m) and lay it on the cart, not through the end of it (${J(Wk)})`);
    check(/^(across|on)$/.test(Sp.step || '') && Sp.over && Sp.there && Sp.shown && Sp.limp && Sp.up < 0.4 && Sp.near < 0.6 && !Sp.linen && Sp.cart && Sp.rec && Sp.again > 0 && Sp.again < 1e6 && Sp.cartGone,
      `one of them struck while they carry it: the body is put down where they were (${Sp.near} m) and lies there, the cart is left standing until nobody sees it go, and they are called again (${J(Sp)})`);
    const In = r.indoors || {};
    check(In.steps?.filter((s) => s !== 'come-kneel').join() === 'come-walk,wash-settle,wash-lay,wash-wash,wash-wrap,wash-tie,lift-hold,lift-up,lift-ends,go-out' && !In.cart && In.gone && !In.rec && In.sisters === 0 && !In.linen && In.door < 1.2,
      `inside a building they come without the cart and carry the body out between them, through the door (${In.door} m from it at the last); nothing of theirs is left behind (${J(In)})`);
    check(Aw.plainSoon && !Aw.plainLater && Aw.hidden && Aw.hiddenDays && Aw.wild && !Aw.wildDays && Aw.out && !Aw.outUp,
      `while you are elsewhere: a body in plain view is found and taken within hours; a hidden one stays until someone finds it, three days on too (Matt's card); one outside town is gone after three days; someone knocked out is up when their time is (${J(Aw)})`);
    const So = r.sounds || {};
    check(So.ready === 'fall search bodyDrag cartRoll' && So.falls === 1 && So.landed && So.search === 1 && So.drag && !So.drag.standing && So.drag.moving > 0.3 && !So.drag.stopped && So.drag.stillHeld && So.cart?.rolling > 0.05 && So.cart.washing === 0 && !So.cart.after,
      `the sounds of it (Matt's Ludo recordings): a limp body lands with one thud (${So.falls}); opening someone's pockets rustles (${So.search}); the drag is heard while you move with them (${So.drag?.moving}) and not standing still with them in hand; the handcart's wheels are heard while it rolls (${So.cart?.rolling} from where you stand) and not while they kneel by the body (${J(So)})`);
    const Wi = r.wild || {};
    check(Wi.watched && Wi.gone && Wi.dropped && Wi.townStays && Wi.far > 30,
      `in front of you: a body outside town that has lain three days is still there while you look at it, and is gone once you are ${Wi.far} m off; one in town that nobody has found lies there still (${J(Wi)})`);
  }
  // The new Jonah and Wren (D-130). tools/base-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./base-check.js', import.meta.url), 'utf8')), J = (o) => JSON.stringify(o);
    if (r.error) console.log('  base check error:', r.error, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-base-check.json'), J(r));
    check(!r.error && r.stage === 'done', `the check of the new Jonah and Wren ran to its end (${r.stage})`);
    const D = r.draws || {}, Cl = r.collars || {}, Pi = r.pictures || {}, Fr = r.freed || {}, Ol = r.old || {}, Cr = r.crowd || {}, sum = (a) => (a || [0, 0, 0]).reduce((x, y) => x + y, 0);
    check(D.looks === 98 && D.most === 2 && D.body <= 7200 && D.head <= 3400 && D.far < 0.35, `Jonah and Wren are two things to draw whatever they wear: ${D.looks} sets of clothes, haircuts and beards, ${D.body} triangles in a dressed body at most and ${D.head} in a head with its hair and beard (${J(D)})`);
    check(Cl.seen === 120 && Cl.through < 25, `no skin comes through a collar, standing, running, crouching, swimming or sitting (${Cl.seen} views of the eight tops; ${Cl.through} pixels of 40,000 at worst, 406 before it was mended)`);
    check(sum(Pi.fair) > 480 && sum(Pi.dark) < 200 && sum(Pi.black) < 170 && sum(Pi.blond) > 340 && Pi.shared && Pi.changed > 0.1 && Pi.changed < 5, `a face is painted in the skin and hair asked for, with its scar and tattoo, and two who look alike share one picture (${J(Pi)})`);
    check(Fr.during > Fr.before + 30 && Fr.after <= Fr.before + 2, `thirty of them made and thrown away leave nothing on the graphics card (${J(Fr)})`);
    check(J(Ol.f) === '["wren","braids","auburn","heavy",5,0.4,"sweater","wool"]' && J(Ol.m) === '["jonah","bald","mustache","coat"]' && Ol.same && Ol.mine, `a character from an older save is moved over to them: as tall and as broad, the face's own shape, the nearest hair, beard and clothes (${J(Ol)})`);
    check(Cr.people?.[0] === 24 && Cr.people[1] === 24 && Cr.ours === 2 && Cr.ours <= Cr.theirs && Cr.walked > 3, `a crowd of them in town takes ${Cr.ours} draws a person where the townsfolk take ${Cr.theirs}, and walks about like anybody (${J(Cr)})`);
  }
  // The fix pass (D-122): the drag's end, the walks, the faces, the narrow gap, hands on the work, the crates. tools/fixes-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./fixes-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  fixes check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-fixes-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o);
    check(!r.error && r.stage === 'done', `the fixes check ran to its end (${r.stage})`);
    const Wa = r.walks || {}, wk = (n, most) => { const w = Wa[n]; return w && w.stand < most && w.hips > 0.88 && w.planted !== null && Math.abs(w.planted - w.pace) < 0.13; };
    check(wk('Walk_Loop', 20) && wk('Walk_F_Loop', 20) && wk('Walk_Carry_Loop', 24) && Wa.Walk_Loop.swing < 78,
      `people walk upright (D-122; before it their knees were bent 16 to 37 degrees with their weight on them): the leg stood on is bent ${Wa.Walk_Loop?.stand} degrees, the women's ${Wa.Walk_F_Loop?.stand} and carrying ${Wa.Walk_Carry_Loop?.stand}, and the foot that is down goes back at the pace they are moved by (${J(Wa)})`);
    const Fa = r.faces || {};
    check(Fa.random === 80 && Fa.kinds > 70 && Fa.met?.length === 11 && Fa.town === 4 && JSON.stringify([Fa.moved, Fa.movedF]) === '[["jonah","bald","mustache"],["wren","bun","grey"]]',
      `the creator makes only Jonah and Wren (${Fa.kinds} different ones in 80 random looks, ${Fa.met?.length} haircuts either can wear), the four older faces are the townsfolk's only, and a look from before them is moved over with its hair and beard (${J(Fa)})`);
    const Ga = r.gap || {};
    check(Ga.got === 2 && Ga.secs < 25 && Ga.near > 0.4 && Ga.unreachable === 0,
      `two people who meet in a gap one of them wide both get by, one stepping aside (in ${Ga.secs} s, never nearer than ${Ga.near} m), and of ${Ga.strolls} places people were sent for a stroll ${Ga.unreachable} could not be reached${Ga.got === 2 && Ga.secs < 25 ? '' : ' ' + J(Ga.saw)}`);
    const Dg = r.drag || {}, Li = r.limbs || [];
    check(Dg.held && Dg.still && Dg.went > 2 && Dg.off < 0.25 && Dg.rest && Dg.high < 0.45,
      `after eleven seconds of dragging somebody (${Dg.went} m, your hands ${Dg.off} m short of their wrists at worst) you let go and they fall and lie still: no hand, elbow or foot more than ${Dg.high} m off the ground (it was three quarters of a metre, frozen: ${J(Dg)})`);
    check(Li.length === 2 && Li.every((l) => l.hold), `a severed arm or leg has a place of its own to be held by (${J(Li)})`);
    const Wo = Object.entries(r.work || {}), rows = Wo.flatMap(([p, v]) => v.rows.map((q) => ({ ...q, place: p }))), bad = rows.filter((q) => !(q.on && q.short < 0.12 && q.tools === q.shown && q.left === 0));
    check(rows.length >= 22 && bad.length === 0 && Wo.every(([, v]) => v.still.every((n) => /^Idle_/.test(n))),
      `at every one of the ${rows.length} places where somebody works in the town, the pub, the store and the house, their hands are on the thing (${[...new Set(rows.map((q) => q.do))].join(', ')}; ${Math.max(...rows.map((q) => q.short))} m off at worst), with what they use in them and put away after; and where there is nothing to do, they stand (${J(bad)})`);
    const Er = r.errand || {};
    check(Er.before?.join() === '2,0' && Er.takes && Er.taken?.[0] === 1 && Er.taken[1] && Er.walks && Er.sets && Er.after?.join() === '1,1,false' && Er.both === 0 && Er.off < 0.3 && Er.at === 'quay-handcart',
      `somebody fetching a crate takes it up from where it stands and sets it down where it goes, both hands on it all the way (${Er.off} m off at worst), and there is never one too many (${J(Er)})`);
    check(Er.took && Er.byE?.length === 2 && Er.byE.every((q) => q.seen && q.held && !q.placed && q.off < 0.9) && Er.inCart === 4 && Er.cartLeft === 3 && Er.gone === 0 && Er.without?.[0] === 'walk' && Er.without[1] === false && Er.watched === 0 && Er.unseen === 1 && Er.day?.join() === '1,1,4,0',
      `those crates are real: you can take one with E, off a stack or out of a handcart (${J(Er.byE)}), and then they go without; and none comes or goes while you are looking (${Er.watched} then, ${Er.unseen} with your back turned)`);
    const Fw = r.wood || {}, one = ['raise', 'strike', 'stuck', 'work', 'park', 'reach', 'lift', 'toPile', 'lay', 'rise', 'toLogs', 'take', 'raiseLog', 'toBlock', 'stand', 'look', 'grip', 'free', 'ready', 'raise'];
    check(Fw.start?.join() === '9,6,true' && Fw.splits === 2 && Fw.two && Fw.apart > 0.3 && Fw.flat < 0.75 && Fw.after?.join() === '8,8' && one.every((p, i) => Fw.phases[i + Fw.phases.indexOf('raise')] === p) && Fw.sounds?.axeChop >= 3 && Fw.sounds.woodFall >= 3,
      `splitting firewood (D-123) splits it: the log falls in two halves (${Fw.apart} m apart), they are laid on the pile (${Fw.start?.[1]} halves, then ${Fw.after?.[1]}) and the next log is taken and stood on the block (${Fw.start?.[0]} whole, then ${Fw.after?.[0]}), with a sound for each blow and each fall (${J(Fw.sounds)})`);
    check(Fw.slip < 0.03 && Fw.off < 0.16 && Fw.floats < 0.05 && Fw.knees > 80 && Fw.turns > 0.9,
      `and it is done with the whole body: feet planted (${Fw.slip} m), stepping round to each pile, knees bent to the ground (${Fw.knees} degrees), hands on the axe and the wood (${Fw.off} m off at worst) and what is carried in them (${Fw.floats} m)`);
    check(Fw.stays === 'act' && Fw.leaves?.[1] === 0 && Fw.leaves[2] === false && Fw.leaves[3] && Fw.dropped?.[0] === 'flee' && Fw.dropped[1] && Fw.dropped[2] < 0.12 && Fw.dropped[3] && Fw.lies && Fw.tidied && Fw.drawn?.join() === '10,6',
      `sent away in the middle of it they finish the log first; frightened off, the axe falls and lies there until nobody is looking (${J({ stays: Fw.stays, leaves: Fw.leaves, dropped: Fw.dropped, lies: Fw.lies, tidied: Fw.tidied, drawn: Fw.drawn })})`);
  }
  // The view when the game takes the mouse back (D-099). tools/look-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./look-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('      look-check: ' + (r.error || r.cleanup));
    const near = (a, b) => Array.isArray(a) && Math.abs(a[0] - b[0]) < 0.002 && Math.abs(a[1] - b[1]) < 0.002, none = (a) => near(a, [0, 0]);
    check(r.stage === 'done' && r.playing && r.freed && r.taken && r.shut && r.armed && near(r.ordinary, [-0.11, 0.044]) && none(r.first) && none(r.second) && near(r.third, [-0.11, 0.044])
      && none(r.spike) && near(r.afterSpike, [0.088, -0.022]) && none(r.atOnce) && near(r.later, [0.088, -0.022]) && r.dropped >= 9,
      `shutting the handbook does not throw the view about: the first two reports of movement after the game takes the mouse back are let go by (a jump of 430 across and 260 up turned the view ${JSON.stringify(r.first)}, the next ${JSON.stringify(r.second)}), ` +
      `the hand's own movement after them turns it as always (${JSON.stringify(r.third)}), nothing in the moment of taking it is believed (${JSON.stringify(r.atOnce)}), and one report of 2,400 across never is (${JSON.stringify(r.spike)})` +
      ` (taken ${r.taken}, armed ${r.armed}, ordinary ${JSON.stringify(r.ordinary)}, after the spike ${JSON.stringify(r.afterSpike)}, later ${JSON.stringify(r.later)}, ${r.dropped} let go)`);
  }

  // The six pieces of writing the Story tab added ("Step 8: lines the build found missing (final)", D-097). tools/scene-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./scene-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  scene check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-scene-check.json'), JSON.stringify(r, null, 1));      // (to look at when a line below fails)
    check(!r.error && !r.cleanup && r.stage === 'done', `the scene check ran to its end (${r.stage})`);
    const Cl = r.closing || {};
    check(Cl.blood?.company === 'ASSIGNMENT CLOSED. An associate has been separated.' && Cl.blood.plain === 'You killed Faye. Odessa won’t pay you, and the Cult will come asking.' && /“An associate has been separated\.”/.test(Cl.blood.slip)
      && Cl.fayeGone?.company === 'ASSIGNMENT CLOSED. Circumstances have changed.' && Cl.fayeGone.plain === 'Faye is dead. Odessa took the box herself. No pay.' && Cl.eli?.company === 'ASSIGNMENT COMPLETE! Forwarded to next of kin.'
      && Cl.eli.plain === 'You gave the box to Eli. He says he’ll burn it for her. No pay.' && /“Forwarded to next of kin\.”/.test(Cl.eli.slip) && !Cl.blood.standIn && !Cl.fayeGone.standIn && !Cl.eli.standIn
      && Cl.favorFaye?.company === 'ASSIGNMENT CLOSED. Your supervisor is unavailable.' && Cl.favorFaye.plain === 'Faye is dead. There’s nobody left to hand out pamphlets for.' && !Cl.favorFaye.standIn
      && Cl.favorOdessa?.company === 'ASSIGNMENT CLOSED. The request has been withdrawn.' && Cl.favorOdessa.plain === 'Odessa is dead. Nobody is waiting for the banner.' && !Cl.favorOdessa.standIn,
      `the three deaths close Odessa's sheet in the Story tab's words (${Cl.blood?.company} / ${Cl.fayeGone?.company} / ${Cl.eli?.company}), and each favor has its own for a giver who dies (${Cl.favorFaye?.company} / ${Cl.favorOdessa?.company})`);
    const Ar = r.argument || {};
    check(Ar.seats?.odessa === 'corner-a' && Ar.seats.amos === 'corner-b' && Ar.heard?.started && Ar.heard.done && Ar.heard.who?.join() === 'amos,odessa,amos,odessa,amos,odessa' && Ar.heard.lines.length === 6
      && /^Amos: “It’s one office, Odessa\. One desk\./.test(Ar.heard.lines[0]) && Ar.heard.lines[5] === 'Odessa: “Then somebody can take the paper away.”' && Ar.st?.argued && Ar.st.overheard && Ar.once && Ar.notOnTheJob && /^“You’re back\. Good\./.test(Ar.asks || ''),
      `Odessa and Amos have it out at the corner table at 18:30 and you hear all six lines from nearby, once an evening and not once the job is yours; speaking to Odessa afterwards is her asking ("${(Ar.asks || '').slice(0, 30)}…")`);
    const Lo = r.lottie || {};
    check(Lo.where?.spot === 'bar' && Lo.heard?.done && Lo.heard.who?.join() === 'lottie,lottie,lottie' && Lo.heard.lines.length === 3 && /^Lottie: “Her room’s paid through the month\. Somebody from that Head Office is going to come for her things\.”$/.test(Lo.heard.lines[0]) && /I’m not lying for anybody/.test(Lo.heard.lines[2]) && Lo.once,
      `the first evening after you kill Faye, Lottie tells the pub from behind her bar what is coming ("${(Lo.heard?.lines?.[1] || '').slice(9, 60)}…"), once`);
    const Th = r.thanks || {}, Fg = r.forgiven || {};
    check(Th.set?.end === 'warned' && Th.there?.faye === 'faye-chair' && Th.there.odessa < 7.5 && Th.heard?.done && Th.heard.who?.join() === 'faye,faye,odessa' && Th.heard.lines[0] === 'Faye: “Ms. Pruitt! Good morning! I heard you were worried about my guides.”'
      && Th.heard.lines[2] === 'Odessa: <i>A stiff pause.</i> “...Morning.” <i>She keeps walking.</i>' && Th.once && Th.late === 'missed' && !Th.lateScene,
      `the day after you warn Faye, she thanks Odessa across the square the first time Odessa passes her table (${Th.there?.odessa} m off), and Odessa says "...Morning." and keeps walking; a day late, the moment has gone`);
    check(Fg.took?.took && Fg.took.day === 8 && Fg.took.box === 'odessa' && Fg.folk === 1 && Fg.heard?.done && Fg.heard.who?.join() === 'faye,faye,,townsperson' && Fg.heard.lines[0] === 'Faye: “Ms. Pruitt! I saw you take my guides last night. It’s all right. I forgive you.”'
      && Fg.heard.lines[2] === '<i>Odessa says nothing, and doesn’t stop.</i>' && Fg.heard.lines[3] === 'Townsperson: “Hell of a thing to do to somebody who waves at everybody.”' && Fg.once,
      `the day after Odessa takes the box herself, Faye forgives her out loud, Odessa says nothing, and a townsperson nearby has the last word ("${(Fg.heard?.lines?.[3] || '').slice(13, 60)}…")`);
    const Nm = r.byName || {};
    check(Nm.all?.join('|') === '“Tester.” *She nods.*|“Good. It’s you, Tester.”|“Tester. Eli asked about you. Don’t tell him I said so.”' && Nm.warm && Nm.cold === null && Nm.other === null && Nm.hub === '“Good. It’s you, Tester.”' && Nm.greeted === 'Good. It’s you, Tester.'
      && Nm.noEli?.every((l) => !/Eli/.test(l)) && Nm.nameless === null && Nm.otherEnd === null,
      `once Faye has put the pamphlets away for the asking, Odessa greets you by name, one of three each time (${(Nm.all || []).join(' ')}), in a conversation and in passing, unless she is cold; with Eli dead she does not speak of him`);
    const Co = r.cold || {}, want = { odessa: '“They float. Go on.”', faye: '“Head Office! I’d tell you more, but I don’t think you’re really asking.”', lottie: '“Better when you’re not in it.”',
      amos: '“Oh. I’m closing up. Well, not closing. But I’m busy. Sorry.” *He glances around to see who’s watching.*', junie: '“Move your ass. You’re standing where the crates go.”', eli: '“Slow.” *He doesn’t look up from the net.*' };
    check(Object.keys(want).every((id) => Co[id]?.tone === 'cold' && Co[id].ans === want[id] && Co[id].over === true && Co[id].replies.split('|').length === 2),
      `each of the six, cold, has one reply to give and their own cold answer, and the talk is over (${Object.keys(want).map((id) => `${id}: ${Co[id]?.ans}`).join(' ')})`);
  }
  // Music (D-089): seven pieces by Kevin MacLeod, CC BY 4.0. Played out in the page by tools/music-check.js.
  // (Nothing here can say how it sounds, or whether a piece suits its hour: that is Matt's to correct.)
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./music-check.js', import.meta.url), 'utf8'));
    if (r.error) console.log('  music check error:', r.error);
    const Ru = r.rule || {}, Pl = r.plays || {}, Fi = r.fight || {};
    check(!r.error && Ru.morning === 'morning:morning,southern' && Ru.day === 'day:southern,morning' && Ru.evening === 'evening:evening,southern' && Ru.night === 'night:darkling,scp,baba' && Ru.small === Ru.night && Ru.fight === 'fight:drums,titans' && Ru.pub === 'pub:' && Ru.pubFight === 'fight:drums,titans' && JSON.stringify(r.pick) === '["a","b","a",null]',
      `music by the hour: ${Ru.morning}; ${Ru.day}; ${Ru.evening}; ${Ru.night}; a fight has its own piece anywhere (${Ru.fight}); none in the pub (it has its own); and the next piece is not the last one when there is another`);
    check(r.pieces === 8 && r.files === 8 && r.playable === 8 && r.credited === 8 && r.macleod === 7 && r.rows === 8 && r.licence && r.setting === 'on quiet off',
      `every piece the game can play (${r.pieces}) has its file, which plays in the browser (${r.playable}), a button in the menu's list to hear it, and its credit there: ${r.macleod} of them Kevin MacLeod's, in his form with the licence (Creative Commons: By Attribution 4.0), and Matt's own; the Music setting is on, quiet or off`);
    check(Pl.before === null && Pl.first === 'morning' && Pl.comingIn && Pl.src && Math.abs(Pl.full - Pl.level) < 0.01 && r.quiet < Pl.full && r.indoors < Pl.full && r.paused < Pl.full && r.keeps
      && Fi.now === 'drums' && Fi.loud > Pl.full && Fi.other < Pl.full && Fi.stillAfter === 'drums' && Fi.then === null && Fi.wait >= 27 && Fi.gone === 0 && Fi.next === 'titans' && r.next === 'southern' && r.pub === null && r.gap?.[0] && r.gap[1]
      && r.off?.now === null && r.off.vols && r.audition?.on === 'evening' && r.audition.sign && r.audition.vol > 0 && r.audition.off === null && r.audition.signOff,
      `how it plays: nothing until its time, then a piece fading in to its level (${Pl.full}; quieter on Quiet ${r.quiet}, indoors ${r.indoors} and with the menu open ${r.paused}), left to finish when the hour moves on; a fight's piece takes over (${Fi.loud} over ${Fi.other}), stays a few seconds after the last blow, then goes (${Fi.gone}) and leaves ${Fi.wait} s of quiet, and the next fight has the other piece (${Fi.now}, then ${Fi.next}); the next piece is another one (${r.next}); none in the pub; off silences all of it; and a button in the menu plays one piece by itself and stops it`);
  }
  // How you and the townsfolk move (D-083; Matt, Dec 17: "look over the movement of my character and the NPCs
  // around me... throwing punches... shooting... the pathfinding and the thinking"). Played out in the page by
  // tools/walk-check.js. (It measures; it cannot say how any of it feels.)
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('./walk-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the movement check ran to its end${r.error ? ': ' + r.error : ''}`);
    const W = r.walk || {}, Rn = r.run || {};
    check(Math.abs(W.top - W.want) < 0.12 && W.firstFrame < W.top * 0.75 && W.to95 <= 0.4 && W.stopsIn <= 0.45 && Math.abs(Rn.top - Rn.want) < 0.2,
      `your pace is gathered and lost over a moment: ${W.firstFrame} m/s after the first frame, a walk of ${W.top} m/s within ${W.to95} s, stopped ${W.stopsIn} s after letting go; a run of ${Rn.top} m/s`);
    check(r.back <= W.top * 0.86 && r.back >= W.top * 0.7 && r.backRun <= r.back + 0.12 && r.side <= W.top * 0.97 && r.side >= W.top * 0.85,
      `backing up is slower (${r.back} m/s) and cannot be run (${r.backRun} m/s with the run key); stepping sideways is a little slower (${r.side} m/s)`);
    const J = r.jump || {};
    check(Rn.bob > 0.04 && Rn.bob < 0.075 && r.bobOff < 0.006 && J.air > 0.48 && J.air < 0.78 && J.high > 0.7 && J.high < 1.25 && J.dip > 0.015 && J.dip < 0.085 && r.air?.up && r.air.speed > 2,
      `the view moves ${Rn.bob} m with your steps at a run (and ${r.bobOff} m with it switched off); a jump is ${J.high} m high, ${J.air} s in the air, the view dips ${J.dip} m on landing, and letting go in the air you keep your way (${r.air?.speed} m/s)`);
    const Op = r.open || {};
    check(Op.street?.frames > 100 && Op.street.short === 0 && Op.kerb?.short === 0 && Op.street.went > 35 && Op.street.bumped + Op.kerb.bumped < 12 && Op.wall?.end.speed < 0.5 && Op.wall.end.pace < 1.5 && Op.wall.went < 8 && Op.wall.bumped > 20,
      `nothing stops you on open ground: running the street end to end ${Op.street?.short} frames of ${Op.street?.frames} fell short of your pace (${Op.street?.went} m run), and ${Op.kerb?.short} of ${Op.kerb?.frames} along the kerb (the solid world had to be asked again ${Op.street?.askedAgain} and ${Op.kerb?.askedAgain} times: each of those was a stop before); and a wall still takes your pace (${Op.wall?.end.pace} m/s left after running at one, ${Op.wall?.went} m from where you set off); steps short because something upright was in the way, a loose thing kicked along: ${Op.street?.bumped} and ${Op.kerb?.bumped}${[...(Op.street?.what || []), ...(Op.kerb?.what || [])].length ? ' (' + [...Op.street.what, ...Op.kerb.what].join('; ') + ')' : ''}`);
    const F = r.feet || {};
    check(Math.abs(F.walk) <= 0.1 && Math.abs(F.slowWalk) <= 0.1 && Math.abs(F.jog) <= 0.35 && Math.abs(F.womanWalk) <= 0.12 && Math.abs(F.womanJog) <= 0.4 && F.walkWas > 0.12,
      `feet stay where they are put: a foot on the ground moves ${F.walk} m/s under a walker, ${F.slowWalk} under a slow one, ${F.jog} under a jogger (it was ${F.walkWas} m/s under every walker; women ${F.womanWalk} and ${F.womanJog})`);
    // The runs (D-088; Matt, Dec 18: people running "are gliding or ice skating a little bit"). Before, at the
    // speeds people run: both feet off the ground at once for none of the time, the foot on the ground moving 4.0 m/s
    // under a sprinter, a foot lifted 12 cm jogging and 17 sprinting, and the shoulders turning 41 and 27 degrees each way.
    const Rj = r.runs?.jog || {}, Rs = r.runs?.sprint || {}, Rw = r.runs?.womanJog;
    check(Rj.slide <= 0.3 && Rs.slide <= 0.4 && Rj.air >= 0.15 && Rj.air <= 0.5 && Rs.air >= 0.3 && Rs.air <= 0.65 && Rj.lift >= 0.18 && Rs.lift >= 0.22 && Rj.bob >= 0.04 && Rj.bob <= 0.12 && Rs.bob >= 0.03 && Rs.bob <= 0.12 && (!Rw || Rw.slide <= 0.35),
      `running feet: the foot on the ground moves ${Rj.slide} m/s under a jogger and ${Rs.slide} under a sprinter (a woman jogging: ${Rw ? Rw.slide : 'none in this crowd'}); both feet are off the ground for ${Rj.air} and ${Rs.air} of the time; a foot lifts ${Rj.lift} m and ${Rs.lift} m; the hips rise and fall ${Rj.bob} m and ${Rs.bob} m; two steps take ${Rj.seconds} s and ${Rs.seconds} s`);
    check(Rj.turn <= 22 && Rs.turn <= 22 && r.gaits?.names === 'none walk walk jog jog walk jog jog sprint sprint jog jog' && r.gaits.rates.every((x, i) => i < 3 || i === 5 || (x >= 0.6 && x <= 1.5)) && r.far?.runner30 === 8 && r.far.walker30 === 4 && r.far.runner60 === 4,
      `a runner's shoulders turn ${Rj.turn} degrees each way jogging and ${Rs.turn} sprinting; which legs go with which speed: ${r.gaits?.names} (0.2, 1, 1.5, 2, 1.5, 1.2, 3 and 4.5 m/s, then flat out at 4.5, 3.4, 3 and 3.5); someone running 30 m off is animated in ${r.far?.runner30} frames of 8 (walking: ${r.far?.walker30}; running 60 m off: ${r.far?.runner60})`);
    const L = r.look || {};
    check(L.side?.off < 0.2 && Math.abs(L.side.turned) > 0.5 && L.close?.off < 0.25 && L.behind?.turned === 0 && L.far?.turned === 0 && L.notYet?.turned === 0 && L.glance,
      `people look at you: the head turns to within ${L.side?.off} radians of you from the side when they glance, and whenever you are close; not when you are behind them or 7 m off; and they glance in their own time (${show(L)})`);
    const Cy = r.cylinder || {};
    check(Cy.chambers === 6 && Cy.mid?.out > Cy.across * 0.6 && Cy.mid.shown >= 1 && Cy.mid.shown < 6 && Cy.mid.going === 6 && Cy.carried && Math.abs(Cy.shut) < 0.002 && Cy.full === 6 && Cy.loaded === 6 && Cy.turnsWithAShot === 1 && Cy.spent === 1,
      `the revolver's cylinder: loading, it swings ${Cy.mid?.out} m out to the left (it is ${Cy.across} m across) and the backs of the rounds show as they go in (${Cy.mid?.shown} of ${Cy.mid?.going} half way), each carried there in the left hand; it shuts with ${Cy.full} showing; and a shot turns it ${Cy.turnsWithAShot} chamber`);
    check(r.flee?.toward <= 1 && r.flee.gain > 3, `running from you they go away from you: ${r.flee?.toward} of ${r.flee?.of} came nearer first, and after 2 s they were ${r.flee?.gain} m further off on average`);
    check(r.punch?.hit && r.punch.wristFromHead <= 0.42 && r.reload?.shown && Math.abs(r.reload.x) < 0.8 && r.reload.y > -0.85 && r.reload.y < 0.6 && r.reload.ahead > 0.2 && r.reload.ahead < 0.7 && r.reload.left && r.sway?.most > 0.003 && r.sway.most <= r.sway.limit + 0.001 && r.sway.back < 0.004,
      `a jab from 1.05 m brings the wrist to ${r.punch?.wristFromHead} m from the middle of their head at worst (one hand and then the other: ${r.punch?.each}; it was 0.46 m); loading, the gun is in view (${show(r.reload)}); turning, the gun lags ${r.sway?.most} m and comes back`);
    check(r.springs && r.springs.most > 0.02 && r.springs.most < 1 && r.springs.left < 0.01, `after a knock the view settles even at ten frames a second: it swings ${r.springs?.most} radians at most and ${r.springs?.left} is left after two seconds (before, it grew by two thirds every frame below twelve frames a second)`);
    const Tn = r.town || {};
    check(Tn.people > 20 && Tn.worstTurn <= Tn.limit * 1.15 && Tn.longestStuck < 9 && Tn.jumps === 0,
      `forty seconds of the town at noon (${Tn.people} people): nobody turns faster than ${Tn.worstTurn} radians a second (the limit is ${Tn.limit}; it was whatever the frame allowed), nobody stands stuck behind another for longer than ${Tn.longestStuck} s (${Tn.steppedRound} stepped round someone; before, some stood over 20 s), nobody jumps (${Tn.jumps}${Tn.jumps ? ': ' + JSON.stringify(Tn.jumped) : ''})`);
  }
  // The limit on loose things (D-068; Matt, Dec 17): no place is built with more than 100, and at the limit the
  // game refuses one more (put down from the pack, or a thrown crate) without removing anything.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const counts = {}, ids = __wl.places;
      for (const id of ids) { await __wl.go(id); await wait(300); counts[id] = __wl.area.dynamics.length; }
      await __wl.go('store'); await wait(300);
      const A = __wl.area, P = __wl.player, L = __wl.LIMITS.loose, own = A.dynamics.length, added = [];
      while (A.dynamics.length < L) added.push(A.crate('limit-' + added.length, [0, 40 + added.length, 0], 0.3));
      P.sheet.add('mug');
      const had = P.sheet.count('mug');
      const out = { counts, limit: L, full: A.full, drop: A.drop('mug', [0, 1, 0]), fromPack: P.dropFromPack('mug'), kept: P.sheet.count('mug') === had, thrown: A.throwCrate({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), at: A.dynamics.length };
      for (const d of added) { A.dynamics.splice(A.dynamics.indexOf(d), 1); A.world.removeRigidBody(d.body); d.mesh.removeFromParent(); }
      out.after = A.dynamics.length === own; out.room = !A.full && P.dropFromPack('mug') === true;
      const put = A.dynamics.at(-1); if (out.room && put?.dropped === 'mug') A.take(put);
      await __wl.go('town'); await wait(300);
      return out;
    });
    const most = Math.max(...Object.values(r.counts));
    check(most <= r.limit, `no place is built with more than ${r.limit} loose things (${Object.entries(r.counts).map(([k, v]) => `${k} ${v}`).join(', ')})`);
    check(r.full && r.drop === null && r.fromPack === 'full' && r.kept && r.thrown === false && r.at === r.limit && r.after && r.room,
      `at ${r.limit} loose things a place refuses one more and you keep the thing; with room again it goes down (${JSON.stringify({ ...r, counts: undefined })})`);
  }
  // Wet stones on the beach (D-069): where a wave has just been the stones are darker, drying as it pulls back.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const a = __wl.area, g = a.group.getObjectByName('ground'), beachY = (z) => -(z - 24) * 3 / 16, x = -36;
      const menuWas = __wl.hud.menuOpen(); __wl.hud.menu(false);          // (the sea stands still while the handbook is open: D-097)
      const out = { define: !!g.material.defines.GROUND_SHORE, dryAbove: a.wetAt(x, beachY(31), 31), fresh: 0, dries: 0, moves: false };
      const ph0 = g.material.userData.shore?.uSea.value.y;
      // Watch a few stones up the beach from the still-water line for some waves: a stone is wet when the water has
      // just left it (the water below it, the stone dark), and the higher ones dry off before the next wave.
      const stones = [32.2, 32.4, 32.6, 32.8, 33.0].map((z) => ({ z, y: beachY(z), was: false, most: 0, least: 1 }));
      for (let i = 0; i < 110; i++) {
        await wait(100);
        for (const s of stones) {
          const under = a.seaAt(x, s.z) > s.y, w = a.wetAt(x, s.y, s.z);
          if (!under) { s.most = Math.max(s.most, w); s.least = Math.min(s.least, w); if (s.was) out.fresh = Math.max(out.fresh, w); }
          s.was = under;
        }
      }
      out.dries = +Math.max(...stones.map((s) => s.most - s.least)).toFixed(2);
      out.moves = g.material.userData.shore?.uSea.value.y !== ph0;
      __wl.hud.menu(menuWas);
      return out;
    });
    check(r.define && r.moves && r.dryAbove === 0 && r.fresh > 0.8 && r.dries > 0.4,
      `the beach's stones are wet where a wave has just been and dry off as it pulls back; above its reach they stay dry (${JSON.stringify(r)})`);
  }
  // The benchmark (quick mode) runs every step to the end and puts the game back as it was, so Matt's run can't hang.
  await page2.evaluate(() => { window.__deadWas = JSON.stringify(__wl.witness.state.dead); window.__lyingWas = JSON.stringify(Object.values(__wl.save.memory.lying || {}).flat()); __wl.startBench({ quick: true }); });
  await page2.waitForFunction(() => !document.getElementById('bench').classList.contains('hidden'), null, { timeout: 420000 });
  // (D-101; Matt, Dec 19: with the results up "I can still move my persons camera in the background so I can't scroll
  // through the menu". The game let the mouse go for them and took it straight back. Here the mouse is let go as the
  // results do it.)
  { const m = await page2.evaluate(async () => { const c = __wl.renderer.domElement, w = (ms) => new Promise((r) => setTimeout(r, ms));
      // (The test browser will not always give the mouse back so soon after it was let go, so what is watched is
      // whether the game asks for it: the mouse is let go as the results do it, and the browser's word of it is sent.)
      const ask = c.requestPointerLock; let asked = 0; c.requestPointerLock = function (...a) { asked++; return ask.apply(this, a); };
      try { document.exitPointerLock(); document.dispatchEvent(new Event('pointerlockchange')); await w(800); } finally { c.requestPointerLock = ask; }
      return { asked, enabled: __wl.player.enabled, shown: !document.getElementById('bench').classList.contains('hidden') }; });
    check(m.asked === 0 && !m.enabled && m.shown, `with the benchmark's results up the game leaves the mouse free to scroll them and the view behind does not turn (${JSON.stringify(m)})`); }
  const bench = await page2.evaluate(() => ({ steps: __wl.save.lastBench.results.length, failed: __wl.save.lastBench.results.filter((r) => r.failed).map((r) => r.label),
    heads: __wl.save.lastBench.results.filter((r) => r.part === 'people').map((r) => r.people), clockAfter: [__wl.clock.held, __wl.director.enabled],
    area: __wl.area.id, loose: (__wl.save.bodies.pub || []).filter((b) => String(b.id).startsWith('bench-')).length,
    fight: __wl.save.lastBench.results.find((r) => r.part === 'fight') || null, blaze: __wl.save.lastBench.results.find((r) => r.part === 'fire') || null, fireLeft: __wl.fire.burning + __wl.fire.cards + __wl.shards.count + __wl.fire.bodies, goreLeft: __wl.area.dynamics.filter((d) => d.gore).length + __wl.gore.marks, deadSame: JSON.stringify(__wl.witness.state.dead) === window.__deadWas,
    limp: __wl.save.lastBench.results.find((r) => r.part === 'bodies') || null, brawl: __wl.save.lastBench.results.find((r) => r.part === 'brawl') || null, barsLeft: __wl.area.npcs.filter((n) => n.wields || n.state === 'fight').length, bases: __wl.save.lastBench.results.find((r) => r.part === 'bases') || null, fifty: __wl.save.lastBench.results.find((r) => r.label === '50 people, steady 30') || null, water: __wl.save.lastBench.results.find((r) => r.part === 'water') || null, wetLeft: __wl.area.npcs.filter((n) => n.swim).length, range: __wl.save.lastBench.results.filter((r) => r.part === 'range'), hot: __wl.save.lastBench.results.filter((r) => r.part === 'hot'), doors: __wl.bench.doorRun || null,
    ragMost: __wl.RAG.most, limpLeft: __wl.area.npcs.filter((n) => n.limpNow).length, ragsLeft: __wl.area.rags.size, lyingSame: JSON.stringify(Object.values(__wl.save.memory.lying || {}).flat()) === window.__lyingWas, farNow: __wl.camera.far, farFull: __wl.bench.farWas ?? __wl.camera.far,
    playAgain: __wl.prof.on, text: document.getElementById('benchtext').textContent }));
  const sys = bench.text.split('\n').filter((l) => /^(Per system|  .*: [\d.]+ ms \(|loading:|In the pub|In a gunfight|In a fire|Phase 1 check|  A steady 30|  Every part|  Only at work)/.test(l));
  console.log(sys.map((l) => '      ' + l.trim()).join('\n'));
  check(/Per system/.test(bench.text) && /Animation: [\d.]+ ms/.test(bench.text) && /store \d+ ms/.test(bench.text) && /house \d+ ms/.test(bench.text) && /Processor speed: the yardstick/.test(bench.text) && (bench.text.match(/yardstick [\d.]+ ms$/gm) || []).length === 28,
    'the benchmark reports one line per system against its budget, every place\'s loading time, and how fast the processor was going at each step (a yardstick sum)');
  // (v11, D-100, step 9: every row of the design brief's time budget has a figure, the parts that only work in play
  // are timed from the play before the run, and the brief's line for phase 1 is answered from the figures.)
  { const T = bench.text, rows = ['Sending the picture to the graphics chip', 'Animation', 'Crowd steering', 'Physics and movement', "People's decisions", 'Senses and memory', 'Combat basics', 'Characters, factions and reputation', 'Quests and dialogue', 'Interface and compass', 'Sound'];
    const count = (name) => (T.match(new RegExp('^  ' + name.replace(/[()]/g, '\\$&') + '[^:]*: [\\d.]+ ms \\([\\d.]+\\) of [\\d.]+ - (ok|OVER)$', 'gm')) || []).length;
    const play = T.match(/^Per system in play, the (\d+) s you played before this run \((.+), (\d+) people there at the end; (\d+)% of frames on the beat, (\d+)% late/m);
    check(rows.every((n) => count(n) === 2) && play && +play[1] > 10 && !/Not built yet: .*(quests|factions)/.test(T) && /^Phase 1 check \(the design brief/m.test(T) && /^  A steady 30 with 50 people: (held|NOT HELD) \(\d+% of frames on the beat/m.test(T)
      && /^  Every part inside its budget: (yes, in the benchmark and in play|NO - over: .+)\.$/m.test(T) && bench.playAgain,
      `the benchmark has a figure for every row of the brief's time budget, twice over: in its own 50 people step and in the ${play?.[1]} s of play before the run (${play?.[2]}); it answers the brief's line for phase 1; and play is being timed again after it`); }
  // (28 steps since v15's brawl, D-133; 27 since v14's crowd on the new bodies, D-130; 26 since v13's people in the water; 25 since v12's limp bodies, fog's end and hot steps; 19 since v9's fire; 18 since v7's gunfight; 17 since v6's night step. Head counts are exact: the six named people are away while it counts, and at
  // night everyone is still out for it.)
  check(bench.heads.join() === '25,50,75,100,50,50,50,100,50' && bench.clockAfter[0] === 540 && bench.clockAfter[1],
    `the benchmark's people steps have exactly the number of people they say, at night too, and the clock and the six are put back after it (${bench.heads.join(', ')}; clock ${bench.clockAfter})`);
  // (v7, D-086: a gunfight step, with blood. Nobody it kills is kept dead and none of its blood is left behind.)
  check(bench.fight && !bench.fight.failed && bench.fight.people === 50 && bench.fight.blood?.marks > 20 && bench.fight.blood.parts > 0 && bench.fight.blood.wounds > 0 && /In a gunfight \(50 people, steady 30; \d+ marks of blood/.test(bench.text) && bench.goreLeft === 0 && bench.deadSame,
    `the benchmark has a gunfight in it: 50 people, with ${bench.fight?.blood?.marks} marks of blood, ${bench.fight?.blood?.parts} parts lying about and ${bench.fight?.blood?.wounds} marks on bodies while it was measured; afterwards none of it is left and nobody is kept dead`);
  // (v9, D-091: a fire step. Three fires on the ground, three bodies burning with all their burned flesh, someone alight, and the broken pieces at their limit.)
  { const B = bench.blaze, F = B?.fire || {};
    check(B && !B.failed && B.people === 50 && F.fires === 3 && F.alight >= 3 && F.cards >= 250 && F.cards <= 720 && F.skins >= 3 && F.burns >= 70 && F.shards >= 140 && /WASTELAND BENCHMARK v15/.test(bench.text) && /In a fire \(50 people, steady 30; 3 fires on the ground/.test(bench.text) && /fire [\d.]+/.test(bench.text) && bench.fireLeft === 0 && bench.deadSame,
      `the benchmark has a fire in it: 50 people, ${F.fires} fires on the ground, ${F.alight} people alight, ${F.cards} pieces of fire and ${F.skins} skins of fire, ${F.burns} patches of burned flesh and ${F.shards} broken pieces while it was measured; afterwards none of it is left and nobody is kept dead`); }
  // (v12, D-119: limp bodies, and D-118's three tests: drawn only to the fog's end, the same steps again hot, and
  // memory over the door trips. Quick mode: 4 trips, not 50.)
  { const N = bench.bases, F50 = bench.fifty;
    check(N && !N.failed && N.people === 50 && F50 && N.calls <= F50.calls + 5 && /^The new Jonah and Wren, worn by the whole crowd:/m.test(bench.text), `the benchmark has a step with fifty people on the new bodies, which takes no more draws than the townsfolk do (${N?.calls} against ${F50?.calls})`); }
  { const L = bench.limp, Rg = bench.range, H = bench.hot, D = bench.doors || {}, T = bench.text;
    const Bw = bench.brawl; check(Bw && !Bw.failed && Bw.people === 50 && Bw.brawl?.fighting >= 8 && Bw.brawl.bars >= 4 && Bw.brawl.thrown >= 8 && /^A brawl \(six pairs/m.test(T) && /^In a brawl \(50 people, steady 30; \d+ people fighting, \d+ of them with pry bars, \d+ blows thrown/m.test(T) && bench.barsLeft === 0,
      `the benchmark has a brawl in it: ${Bw?.brawl?.fighting} of the 50 fighting, ${Bw?.brawl?.bars} of them with pry bars, ${Bw?.brawl?.thrown} blows thrown while it was measured; afterwards nobody has a bar and no fight is left`);
    const Wt = bench.water;
    check(Wt && !Wt.failed && Wt.people === 50 && Wt.water?.over >= 6 && Wt.water.in >= 1 && /^People in the water \(/m.test(T) && /^With people in the water \(50 people, steady 30; \d+ swimming, \d+ on the ladders, \d+ over the edge/m.test(T) && bench.wetLeft === 0,
      `the benchmark has a step with people in the harbor (${Wt?.water?.over} went over the pier's edge, ${Wt?.water?.in} still in it as the short step ended) and nobody is left in the water after it`);
    check(L && !L.failed && L.people === 50 && L.bodies?.lying >= 4 && L.bodies.moving >= 1 && L.bodies.moving <= bench.ragMost && /^With limp bodies \(50 people, steady 30; \d+ lying limp, \d+ of them moving/m.test(T) && bench.limpLeft === 0 && bench.ragsLeft === 0 && bench.lyingSame && bench.deadSame,
      `the benchmark has limp bodies in it: 50 people, ${L?.bodies?.lying} lying limp and ${L?.bodies?.moving} of them moving (never more than ${bench.ragMost}) while it was measured; afterwards nobody is left lying and no body is kept`);
    check(Rg.length === 2 && Rg.every((x) => !x.failed && x.far > 60 && x.far < bench.farFull) && bench.farNow === bench.farFull && (T.match(/^Drawn to the fog’s end \(\d+ m, not \d+ m\)/gm) || []).length === 2,
      `the benchmark draws two of its steps only as far as the fog's end (${Rg.map((x) => x.far).join(' and ')} m, not ${bench.farFull} m) beside the same steps drawn in full, and puts the drawing range back (${bench.farNow} m)`);
    check(H.length === 3 && H.every((x) => !x.failed && x.people === 50) && H[1].blood?.marks > 20 && H[2].bodies?.lying >= 4 && (T.match(/^Hot, 50 people/gm) || []).length === 3,
      `the benchmark runs three steps a second time at the end of the run (hot): ${H.map((x) => x.label).join('; ')}`);
    check(D.trips === 4 && D.at?.length === 2 && D.pub?.length === 2 && D.town?.length === 2 && D.at.every((x) => x.geo > 50 && x.tex > 50) && D.at[1].geo < D.at[0].geo * 1.25 && /^Through the doors 4 times \(town and pub\): memory in use /m.test(T),
      `the benchmark goes through the pub's door and back (${D.trips} times here, 50 in a real run) and reads out the memory: ${D.at?.map((x) => `${x.n}: ${x.heap?.toFixed(0)} MB, ${x.geo} shapes, ${x.tex} pictures`).join('; ')}; loading the pub ${D.pub?.join(', ')} ms, the town ${D.town?.join(', ')} ms`); }
  check(bench.steps === 28 && !bench.failed.length && bench.area === 'town' && bench.loose === 0,
    `the benchmark runs all its steps and tidies up (${bench.steps} steps, ${bench.failed.length} failed, back in ${bench.area}, ${bench.loose} benchmark objects left in the save)`);
  // (D-095: death now loads the last save, which would throw a check that did not mean to die into another game.)
  { const deaths = await page2.evaluate(() => __wl.saves.deaths);
    check(deaths === 1, `in the whole run the player died ${deaths} time${deaths === 1 ? '' : 's'}: once, where the save check has the dog kill them`); }
  // An old save (D-132, Matt's card of Dec 24): a browser that holds saves of an earlier build, an autosave and a
  // quicksave of version 5 with settings of its own, starts this one. None is played: a new game starts, saying why;
  // the settings are kept; the old saves are in the list, marked, and can only be deleted.
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(() => { try {
      if (localStorage.getItem('wasteland.saves')) return;
      const game = { v: 5, playSeconds: 900, area: 'pub', player: { p: [2, 1, 2], yaw: 0, pitch: 0 }, bodies: {}, look: { base: true, set: 'f' }, character: { name: 'Wren', money: 7, pack: { bottle: 2 } }, clock: { day: 4, minutes: 600 }, memory: { knows: {} } };
      const meta = (id, kind, name, at) => ({ id, kind, name, at, v: 5, reason: null, who: 'Wren Marlowe', place: 'pub', day: 4, minutes: 600, played: 900 });
      localStorage.setItem('wasteland.save.auto-1', JSON.stringify(game)); localStorage.setItem('wasteland.save.quick', JSON.stringify(game));
      localStorage.setItem('wasteland.saves', JSON.stringify([meta('auto-1', 'auto', 'Autosave', Date.now() - 60000), meta('quick', 'quick', 'Quicksave', Date.now() - 90000)]));
      localStorage.setItem('wasteland.device', JSON.stringify({ v: 1, settings: { text: 'small', bob: false, characters: 25 }, launches: 6, lastBench: null, last: 'auto-1' }));
    } catch { /* the check will say so */ } });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push((e.stack || String(e))));
    await pg.goto('http://localhost:4173/');
    await pg.waitForFunction(() => window.__wl && __wl.creator.isOpen, null, { timeout: 120000 });
    const o = await pg.evaluate(async () => {
      const SV = __wl.saves, S = __wl.settings, note = document.getElementById('cOld')?.textContent || '';
      const read = await SV.restore('auto-1'), said = document.getElementById('toast').textContent;
      return { note, box: document.getElementById('savebox').textContent, area: __wl.area.id, look: __wl.save.look, money: __wl.player.sheet.money, day: __wl.clock.day, listed: SV.list().map((m) => m.id + ' ' + m.v).join(', '),
        text: S.text, bob: S.bob, characters: S.characters, visits: __wl.save.launches, read, said };
    });
    check(/earlier build/.test(o.note) && /earlier build/.test(o.box) && /Your settings are kept/.test(o.note) && o.area === 'town' && o.look === null && o.day === 1 && o.read === false && /earlier build/.test(o.said) && errs.length === 0,
      `saves from an earlier build are not played (D-132): the new game starts with the character creator, which says "${o.note}", and loading one says "${o.said}"${errs.length ? ' ' + errs[0] : ''}`);
    check(o.text === 'small' && o.bob === false && o.characters === 25 && o.visits === 7 && o.listed.split(', ').length === 2, `the settings and the count of visits are kept, and the old saves are still in the list (${o.listed}; text ${o.text}, visits ${o.visits})`);
    const g = await pg.evaluate(async () => {
      const W = __wl; W.creator.finish() || (W.creator.state.attrs.strength += 5, W.creator.finish()); await new Promise((r) => setTimeout(r, 1500));
      W.hud.menu(true); document.getElementById('btnSave').click(); await new Promise((r) => setTimeout(r, 200));
      const row = document.querySelector('.saverow[data-id="auto-1"]'), btns = [...row.querySelectorAll('button')].map((b) => b.textContent).join('|'), mark = row.textContent, head = document.getElementById('savesnow').textContent;
      row.querySelector('button').click(); row.querySelector('button').click(); await new Promise((r) => setTimeout(r, 100));
      return { btns, mark: /from an earlier build/.test(mark), head, left: W.saves.list().map((m) => m.id).join(',') };
    });
    check(g.btns === 'Delete' && g.mark && /earlier build/.test(g.head) && !/auto-1/.test(g.left), `on the Saves page an old save is marked and can only be deleted (${g.head})`);
    // A new game: asked for twice, starts with the character creator, and keeps every save.
    await pg.evaluate(() => { __wl.hud.menu(true); });
    const kept = await pg.evaluate(() => __wl.saves.list().length);
    // (Both clicks are the page's own, one straight after the other: the button asks again after four seconds.)
    const asks = await pg.evaluate(() => { const b = document.getElementById('btnReset'); b.click(); return b.textContent; });
    await pg.evaluate(() => { document.getElementById('btnReset').click(); }).catch(() => {});
    await pg.waitForFunction(() => window.__wl && __wl.creator.isOpen, null, { timeout: 120000 });
    const n = await pg.evaluate(() => ({ saves: __wl.saves.list().length, look: __wl.save.look, creator: __wl.creator.isOpen, note: !!document.getElementById('cOld'), box: document.getElementById('savebox').textContent }));
    check(/Click again/.test(asks) && n.saves === kept && n.look === null && n.creator && !n.note && /New game/.test(n.box),
      `a new game is asked for twice, starts with the character creator, and keeps every save (${n.saves} kept; the menu says "${n.box.slice(0, 60)}…")`);
    await ctx.close();
  }
  check(errors.length === 0, `no errors in the browser console${errors.length ? ': ' + errors.length + ' of them: ' + errors.slice(0, 3).join(' | ') : ''}`);
} catch (e) { fail(e.stack || e); if (errors.length) console.error(errors.slice(0, 5)); }
await browser.close();
await server.close();

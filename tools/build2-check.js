// Phase 2, build 2 (D-108), played out in the page and judged in tools/smoke-test.mjs: the rowboats float clear of
// the swell; blood and glass that fly off the pier's edge go into the water, not into the air at the pier's height;
// the bottles and mugs on the pub's shelves are drawn together and come off when shot, struck or hit by something
// thrown, and the save keeps which; the quest timer counts minutes of play; a carried lantern stays in the hand on a
// fast turn; the old paper and the red and green bars. Each part writes what it found under its own name.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const P = __wl.player, B = __wl.body, hud = __wl.hud, V = __wl.THREE.Vector3, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), timerWas = JSON.stringify(__wl.timer.state), questsWas = JSON.stringify(__wl.quests.state);
  try {
    hud.menu(false); __wl.view(null); __wl.drifter.dead = true; __wl.saves.calmNow();
    if (__wl.area.id !== 'town') await __wl.go('town');
    let a = __wl.area; const W = a.water.level;

    // ---- 1. The rowboats: the floorboards above the sea, at the top of the swell and the bottom of the boat's bob ----
    out.stage = 'boats';
    { const boats = a.group.children.filter((o) => o.name === 'rowboat'); let low = 9;
      for (let i = 0; i < 40; i++) { await raf(); for (const o of boats) low = Math.min(low, o.position.y + 0.056 - a.water.surface(o.position.x, o.position.z)); }
      out.boats = { n: boats.length, clear: +low.toFixed(3) }; }

    // ---- 2. Blood and glass off the pier's side: into the water ----
    out.stage = 'edge';
    { let edge = null, z = 32;
      for (let x = -6; x < 2; x += 0.05) if (a.landAt(x, 0.5, z).wet) { edge = x; break; }
      const deck = a.floorAt(edge - 0.4, 0.5, z), at = new V(edge - 0.3, deck + 1.2, z), dir = new V(1, 0, 0);
      const sank0 = __wl.gore.sank, marks0 = __wl.gore.markList().length;
      __wl.gore.burst(at, dir, 40, deck);
      const shard0 = __wl.shards.sank; __wl.shards.burst('bottle', at, { x: 3, y: 1, z: 0 }, deck);
      await wait(2500);
      const air = __wl.gore.markList().filter((m) => !m.wall && m.x > edge + 0.05 && m.y > W + 0.3);
      out.edge = { edge: +edge.toFixed(2), deck: +deck.toFixed(2), sank: __wl.gore.sank - sank0, marks: __wl.gore.markList().length - marks0, inAir: air.length, glassSank: __wl.shards.sank - shard0 }; }

    // ---- 3. The pub's shelves ----
    out.stage = 'shelves';
    { await __wl.go('pub'); await wait(600); a = __wl.area;
      const looks = Object.keys(a.goodMeshes || {}), goods = a.goods?.length || 0, inst = a.group.children.filter((o) => o.isInstancedMesh && o.name.startsWith('shelf-goods')).length;
      const g0 = a.goods.find((g) => !g.awake && g.kind === 'bottle'), from = new V(g0.c.x + g0.out.x * 0.5, g0.c.y, g0.c.z + g0.out.z * 0.5);
      const met = a.shoot(from, g0.out.clone().negate(), __wl.GUNS.revolver, P);
      const shot = { broke: !!met.broke, gone: !a.dynamics.some((d) => d.id === g0.id), id: g0.id };
      const g1 = a.goods.find((g) => !g.awake && g.c.y > 1.2), d1 = a.pokeGood(new V(g1.c.x + g1.out.x, g1.c.y, g1.c.z + g1.out.z), g1.out.clone().negate(), 1.5, 2.2);
      await wait(1800); const t1 = d1?.body.translation();
      const shove = { id: d1?.id, fell: t1 ? +(g1.c.y - t1.y).toFixed(2) : null, gone: d1 ? !a.dynamics.includes(d1) : null };
      const g2 = a.goods.find((g) => !g.awake && g.c.y > 1.45 && g.c.y < 1.9), n0 = a.goods.filter((g) => g.awake).length;
      const c = a.crate('thrown-build2', [g2.c.x + g2.out.x * 0.9, g2.c.y, g2.c.z + g2.out.z * 0.9], 0.45, { thrown: true }); c.body.setLinvel({ x: -g2.out.x * 7, y: 0.5, z: -g2.out.z * 7 }, true);
      await wait(1500); const crate = a.goods.filter((g) => g.awake).length - n0;
      // (a full place: nothing more comes off)
      const g3 = a.goods.find((g) => !g.awake); Object.defineProperty(a, 'full', { value: true, configurable: true });
      const whenFull = !a.wakeGood(g3, { x: 0, y: 0, z: 0 }) && !g3.awake; delete a.full;
      const saved = a.dynamicState().filter((s) => /-s\d+$/.test(s.id)), woke = a.goods.filter((g) => g.awake).map((g) => g.id).sort();
      await __wl.go('town'); await wait(400); await __wl.go('pub'); await wait(600); a = __wl.area;
      const back = a.goods.filter((g) => g.awake).map((g) => g.id).sort();
      const brokenBack = !a.dynamics.some((d) => d.id === shot.id) && a.goods.find((g) => g.id === shot.id)?.awake;
      out.shelves = { goods, looks, inst, shot, shove, crate, whenFull, saved: saved.length, same: JSON.stringify(back) === JSON.stringify(woke), brokenBack, woke: woke.length };
      await __wl.go('town'); await wait(400); a = __wl.area; }

    // ---- 4. The quest timer ----
    out.stage = 'timer';
    { const T = __wl.timer, Q = __wl.quests;
      delete Q.state.pamphlets; delete T.state.quests.pamphlets;
      Q.start('pamphlets', [], true); await wait(2500);
      const facts = Object.keys(Q.data.sheets.pamphlets.facts); Q.fact('pamphlets', facts[0], null, true);
      T.skipped(45); await wait(800);
      const row1 = T.rows().find((r) => r.id === 'pamphlets'), line = hud.questLine?.() || '';
      hud.menu(true); await raf(); const m0 = row1.minutes; await wait(1500); const inMenu = T.rows().find((r) => r.id === 'pamphlets').minutes; hud.menu(false); await raf();
      const ends = Object.keys(Q.data.sheets.pamphlets.ends); Q.end('pamphlets', ends[0]);
      const row = T.rows().find((r) => r.id === 'pamphlets'), log = T.log('test');
      out.timer = { minutes: row.minutes, done: row.done, how: row.how, skipped: row.skipped, steps: row.steps.length, step: row.steps[0]?.minutes, paused: Math.abs(inMenu - m0) < 0.005, line, log: log.split('\n').slice(0, 3).join(' | ') }; }

    // ---- 5. A lantern stays in the hand on a quick turn ----
    out.stage = 'lantern';
    { P.pos.set(0.5, 0.95, 4); P.body.setTranslation(P.pos, true); P.yaw = 0; P.pitch = -0.2; P.syncCamera(); await wait(300); B.fists = false;
      const cam = __wl.camera.position, d = a.drop('lantern', [cam.x, cam.y - 0.3, cam.z - 0.9]); await raf(); P.pickUp(d); await wait(1500);
      const A = B.arm.r, gap = () => { const h = A.hand.getWorldPosition(new V()), t = d.body.translation(); return Math.hypot(h.x - t.x, h.y - t.y, h.z - t.z); };
      const still = gap(); let most = 0;
      for (let i = 0; i < 20; i++) { P.yaw += 0.3; P.syncCamera(); await raf(); most = Math.max(most, gap()); }
      out.lantern = { still: +still.toFixed(3), turning: +most.toFixed(3), held: P.held === d };
      P.putDown(); await wait(300); a.take(d); }

    // ---- 6. The paper and the bars ----
    out.stage = 'look';
    { const paper = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim();
      P.sheet.health = P.sheet.maxHealth - 30; hud._vk = null; hud._vt = 0; hud.vitals(P.sheet, true); await raf();
      const bar = document.querySelector('#vitals .bar i'), stam = document.querySelector('#vitals .bar.stam i'), plate = getComputedStyle(document.getElementById('vitals'));
      out.look = { paper, health: getComputedStyle(bar).backgroundImage, stamina: getComputedStyle(stam).backgroundImage, edge: plate.borderTopColor, plate: plate.backgroundImage.slice(0, 40) };
      P.sheet.health = P.sheet.maxHealth; }
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  try {
    if (P.held) P.putDown();
    Object.assign(__wl.timer.state, JSON.parse(timerWas)); for (const k of Object.keys(__wl.quests.state)) delete __wl.quests.state[k]; Object.assign(__wl.quests.state, JSON.parse(questsWas));
    if (__wl.area.id !== 'town') await __wl.go('town');
    hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

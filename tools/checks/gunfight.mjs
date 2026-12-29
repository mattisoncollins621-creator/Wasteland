export default async ({ page2, check }) => {
  // The picture that stood still in gunfights, and the weapons left in the air (D-150, Matt, Dec 27: "the game still freezes up during gun fights. The gun will still fire and the enemies health bar will
  // go down but the game doesn't do anything"). A mistake in one part of a frame used to end the frame, and every one after it, for as long as whatever set it off was there.
  const r = await page2.evaluate(async () => {
    const W = __wl, P = W.player, G = W.watch, C = W.crimes, D = W.director, out = {}, r2 = (v) => Math.round(v * 100) / 100, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wait = (ms) => new Promise((f) => setTimeout(f, ms)), wrongs = () => [...W.freezes.wrongs.keys()].map((k) => k.slice(0, 260));
    const step = async (sec, until, each) => { for (let t = 0; t < sec; t += 1 / 30) { await new Promise((f) => requestAnimationFrame(() => f())); each?.(t); if (until?.()) return r2(t); } return until ? null : sec; }, put = (x, z) => { const q = W.area.onNav(x, 0, z); P.pos.set(q.x, q.y + 0.97, q.z); P.body.setTranslation(P.pos, true); };
    const fresh = async (hour, place = 'town') => { G.reset(true); for (const k of Object.keys(C.state)) delete C.state[k]; C.state; W.timeTo(hour, 5); await W.go(place, place === 'town' ? { pos: [0, 0, 4], yaw: 0 } : null); await wait(200); P.fistsUp = false; P.sheet.health = P.sheet.maxHealth; await step(0.7); };
    const well = () => { if (P.sheet.health < 60) P.sheet.health = P.sheet.maxHealth; if (P.down) P.getUp(); }, up = (m) => { const p = m.position; return r2(p.y - W.area.landAt(p.x, p.y, p.z).y); };
    for (const k of W.GUN_KINDS) { const g = W.GUNS[k]; if (!P.sheet.count(g.item)) P.sheet.add(g.item, 1); P.sheet.add(g.rounds, 80); } const on0 = G.on;
    try {
      // Gus, his shotgun on you, is hit: he reels, gets over it, and time goes on all the while. Then he goes down: the gun and the lantern lie on the ground by him.
      out.stage = 'hit'; await fresh(22); G.on = true; P.draw(true, 'revolver'); C.record('kill', { whose: 'nobody-1', place: 'town', at: [0, 0], seen: ['a', 'b'] }); const gus = D.hold('gus', [4, 0, 0]); G.begin([gus]); G.chase.warned = 1; const g = gus.gear;
      const keep = () => { well(); if (G.chase) { G.chase.warned ??= 1; G.chase.unseen = 0; } if (!P.armed) P.draw(true, 'revolver'); const q = gus.obj.position; P.yaw = Math.atan2(P.pos.x - q.x, P.pos.z - q.z); P.pitch = 0; if (W.talk.open) W.talk.close?.(); };
      out.aims = await step(20, () => g.out && g.gunW > 0.9 && !!gus.aimAt && gus.canBeSent(), keep); const o = gus.obj.position;
      if (out.aims != null) { gus.sheet.health = gus.sheet.maxHealth; gus.onStruck(Object.assign(W.shoot(P, gus, { ...W.GUNS.revolver, damage: [5, 5], spread: [0, 0] }, 'body'), { hit: true, at: { x: o.x, y: o.y + 1.2, z: o.z } }), P);
        out.reels = [gus.state, !!gus.spot]; const f0 = W.renderer.info.render.frame, t0 = W.area.time; out.over = await step(6, () => gus.state !== 'hit', keep); out.went = [W.renderer.info.render.frame - f0, r2(W.area.time - t0)]; await step(3, null, keep); }
      out.stage = 'falls'; G.on = false; g.lit = true; g.draw(true); W.view([o.x + 3, o.y + 1.4, o.z + 3], [o.x, o.y + 0.9, o.z], true); await step(1.2, null, () => { well(); g.haveGun(true); g.draw(true); }); const held = [g.gun?.visible && up(g.gun), g.light.visible && up(g.light)]; gus.sheet.health = 0; gus.die(P); await step(2.2);
      out.falls = { held, lie: [g.gun.visible && up(g.gun), g.light.visible && up(g.light)], back: g.slung.visible }; W.view(null); D.dead.delete('gus');
      // Nola after you for a killing, alone, and she goes down: Gus comes with the shotgun all the same, and Remy. And with none of them on their feet out there, a shot brings Gus.
      out.stage = 'call'; { const all = () => { W.save.memory.lying = {}; for (const k of ['gus', 'remy', 'nola']) { D.out?.delete(k); D.dead.delete(k); } }; all(); await fresh(9); G.on = true; const ids = () => G.members().filter((n) => n.sheet.alive && n.state !== 'down').map((n) => n.person.id).sort().join(); P.draw(true, 'revolver'); const c = C.record('kill', { whose: 'nobody-1', place: 'town', at: [0, 0], seen: ['a', 'b'] }); const nola = D.hold('nola', [5, 0, 0]); G.begin([nola]); C.told(c, 'a'); C.told(c, 'b');
        await step(0.5, null, well); nola.sheet.health = 0; nola.goDown(P); out.call = { gus: await step(12, () => /gus/.test(ids()), well), remy: await step(14, () => /remy/.test(ids()), well) };
        all(); await fresh(9); G.on = true; if (P.armed) P.holster(); const m = G.members(), on = ids(); for (const n of m) { n.sheet.health = 0; n.goDown(P); } await step(0.3); W.area.noise(P.pos, 70, P, 'shot'); out.call.none = { on, comes: await step(1, () => /gus/.test(ids()), well), wanted: C.wanted().length }; all(); }
      // A messy gunfight in the town, by day and after dark, and in the pub: every gun, at everybody.
      out.stage = 'mess'; out.shots = 0; out.air = []; const rnd = Math.random, pick = (L) => L[Math.floor(rnd() * L.length)]; let n0 = 0;
      for (const [place, hour] of [['town', 12], ['pub', 20], ['town', 22]]) {
        await fresh(hour, place); G.on = true; if (place === 'town') { const d = W.gunmanHere() || W.placeDrifter(); if (d) put(d.obj.position.x + 6, d.obj.position.z + 4); } let tgt = null, f = 0;
        await step(16, null, () => {
          well(); if (W.talk.open) W.talk.close?.(); f++; if (f % 120 === 1) { const k = pick(W.GUN_KINDS); P.draw(true, k); P.gun.loaded = W.GUNS[k].chamber; }
          if (f % 40 === 2) { const L = W.area.npcs.filter((n) => !n.gone && n.sheet.alive).sort((a, b) => flat(a.obj.position, P.pos) - flat(b.obj.position, P.pos)), foes = L.filter((n) => n.gear || n.state === 'gun' || n.state === 'fight'); tgt = (foes.length && rnd() < 0.7 ? foes : L)[0]; if (tgt && flat(tgt.obj.position, P.pos) > 9) put(tgt.obj.position.x + 4, tgt.obj.position.z + 3); }
          if (tgt) { const q = tgt.obj.position, dx = q.x - P.pos.x, dz = q.z - P.pos.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(q.y + pick([0.4, 1, 1.3, 1.6]) - W.camera.position.y, Math.hypot(dx, dz)); }
          if (f % 7 === 0 && P.armed) { if (P.gun.loaded <= 0) P.gun.loaded = W.GUNS[P.gun.kind].chamber; if (P.fire()) out.shots++; }
        });
        n0 += W.area.npcs.filter((n) => !n.sheet.alive || n.state === 'down').length; G.on = false; await step(1.5, null, well);
        for (const n of W.area.npcs) if (n.limpNow) for (const [what, m] of [['shotgun', n.gear?.gun], ['lantern', n.gear?.light], ['revolver', n.gun]]) if (m?.visible && m.parent && up(m) > 0.6) out.air.push([what, n.state, up(m)]);
      }
      out.down = n0; out.wrongs = wrongs();
      // And if the program does make a mistake, in the watch's part of a frame and over one person: it is noted once, the rest goes on, and the picture is drawn.
      out.stage = 'net'; await fresh(12); const said = [], ce = console.error, tk = G.tick, n = W.area.npcs.find((x) => x.agent && x.sheet.alive && !x.person), up0 = n.update, was = W.freezes.wrongs.size; console.error = (...a) => said.push(String(a[0]));
      try { G.tick = () => { throw new Error('made up for the check'); }; n.update = () => { throw new Error('and this'); }; const f0 = W.renderer.info.render.frame, t0 = W.area.time, m0 = W.clock.total; await step(1.5); out.net = { drawn: W.renderer.info.render.frame - f0, time: r2(W.area.time - t0), clock: W.clock.total > m0, noted: W.freezes.wrongs.size - was, what: [...W.freezes.wrongs.keys()].slice(was).filter((k) => !/made up for the check|and this/.test(k)).map((k) => k.slice(0, 400)), said: said.length, log: /MISTAKES the game carried on past:\n.*the watch: Error: made up for the check/.test(W.freezes.log()) }; }
      finally { G.tick = tk; delete n.update; if (n.update !== up0) n.update = up0; console.error = ce; for (const k of [...W.freezes.wrongs.keys()]) if (/made up for the check|and this/.test(k)) W.freezes.wrongs.delete(k); }
    } catch (e) { out.error = String(e.stack || e).slice(0, 700); } finally { G.reset(true); for (const k of Object.keys(C.state)) delete C.state[k]; C.state; G.on = on0; W.view(null); if (P.armed) P.holster(); P.sheet.health = P.sheet.maxHealth; }
    return out;
  });
  if (r.error) console.log('  gunfight check error:', r.error, 'at', r.stage); const J = (o) => JSON.stringify(o), F = r.falls || {}, N = r.net || {};
  check(r.aims != null && r.reels?.[0] === 'hit' && r.over != null && r.went?.[0] >= 1 && r.went[1] > 0.1, `Gus, hit while he has the shotgun on you, reels and gets over it, and the game goes on all the while (${J([r.aims, r.reels, r.over, r.went])})`);
  check(F.held?.[0] > 0.7 && F.held[1] > 0.5 && F.lie?.[0] < 0.1 && F.lie[0] !== false && F.lie[1] > 0.2 && F.lie[1] < 0.35 && !F.back, `the gun and the lantern in the hands of somebody shot lie on the ground by them, not in the air (${J(F)})`);
  const K = r.call || {}; check(K.gus != null && K.gus > 1 && K.remy != null && K.none?.comes != null && !K.none.wanted, `with Nola down who was after you for a killing, Gus comes, and then Remy; and a shot with nobody left on duty brings Gus out to look (${J(K)})`);
  check(r.shots > 25 && r.down > 2 && r.wrongs && !r.wrongs.length, `${r.shots} shots in the town and the pub, by day and after dark, with every gun, ${r.down} down: no mistake in any part of the game (${J(r.wrongs)})`);
  check(r.air && !r.air.length, `nothing anybody was holding is left in the air over them (${J(r.air)})`);
  check(N.drawn >= 2 && N.time > 1 && N.clock && N.noted >= 2 && N.noted <= 4 && N.said === N.noted && !N.what.length && N.log, `a mistake in one part of the game does not stop the rest: the picture is drawn, time goes on, and the freeze log says what it was (${J(N)})`);
};

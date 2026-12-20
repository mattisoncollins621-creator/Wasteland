// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): step 7, save and load
// (D-095). The step's own test, Matt's choice: save partway through one of step 6's favors, load, and finish it.
// Around it: everything a save holds comes back as it was; the quicksave and its keys; the autosaves' rotation;
// saving blocked while someone is after you; death loading the last save; a save written out to a file and read
// back; broken things replaced after three game days; settings left alone by a load; and the save screen.
// Returns what it found, for the test to judge. Waits are counted on the game's own clock.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const P = __wl.player, W = __wl.witness, ST = __wl.standing, F = __wl.favors, J = __wl.job, C = __wl.clock, D = __wl.director, hud = __wl.hud, SV = __wl.saves, V = __wl.THREE.Vector3;
  const r2 = (v) => Math.round(v * 100) / 100, out = { stage: 'start' };
  let gt = 0; const update = P.update; P.update = function (dt, ...rest) { gt += dt; return update.call(this, dt, ...rest); };
  const until = async (ok, ms = 6000) => { const g0 = gt, t0 = performance.now(); while (gt - g0 < ms / 1000 && performance.now() - t0 < ms * 10) { if (ok()) return true; await raf(); } return !!ok(); };
  const pass = async (ms) => { await until(() => false, ms); };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(W.state), packWas = JSON.stringify(P.sheet.toJSON()), gunWas = P.gun.loaded, jobWas = JSON.stringify(J.state);
  const clockWas = { minutes: C.minutes, day: C.day, held: C.held }, idsWas = new Set(SV.list().map((m) => m.id)), settingsWas = JSON.stringify(__wl.settings), deathsWas = SV.deaths;
  const said = () => document.getElementById('toast').textContent;
  const prompt = () => { const el = document.getElementById('prompt'); return !el || el.style.display === 'none' ? '' : el.textContent.trim(); };
  const key = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
  const me = (x, z, yaw = 0, y = 0.95, pitch = 0) => { P.pos.set(x, y, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = pitch; P.knockV?.set(0, 0, 0); P.syncCamera(); };
  const face = (f, d = 1.5) => {
    const p = f.fightPos(new V()), feet = f.obj.position, ang = f.yaw ?? 0, x = feet.x + Math.sin(ang) * d, z = feet.z + Math.cos(ang) * d;
    me(x, z, Math.atan2(-(p.x - x), -(p.z - z)), feet.y + 0.92);
    const c = __wl.camera.position; P.pitch = Math.atan2(p.y - c.y, Math.hypot(p.x - c.x, p.z - c.z)); P.syncCamera();
  };
  const meet = async (f, d = 1.5) => { F.forgetGreetings(); face(f, d); await pass(250); face(f, d); await pass(350); return { prompt: prompt(), said: said() }; };
  let a = __wl.area;
  const stand = (m, x, z, yaw) => {
    m.update = () => { m.mixer.update(1 / 60); }; m.state = 'act'; m.timer = 99; m.foe = null; m.saw = null; m.knows = null; m.calm = 0;
    const to = a.onNav(x, 0, z); m.agent.teleport(to); m.agent.resetMoveTarget(); m.obj.position.set(to.x, to.y, to.z); m.yaw = yaw; m.obj.rotation.y = yaw;
    m.body.setEnabled(true); m.body.setTranslation({ x: to.x, y: to.y + 0.975, z: to.z }, true); m.play('Idle_Loop', { fade: 0 });
  };
  const folk = () => a.npcs.filter((n) => !n.person && !n.gunman && n.agent), six = (id) => D.byId[id].npc;
  const vals = () => ({ council: r2(ST.value('council')), cult: r2(ST.value('cult')), town: r2(ST.value('town')) });
  /** The stage again after a place has been built afresh: four townsfolk put where the check wants them. */
  const stage = async () => { a = __wl.area; a.setFillers(4, true); await pass(300); const f = folk(); f.forEach((n, i) => stand(n, 40 + i * 1.5, 34, 0)); return f; };
  /** What a save should bring back, read off the game. */
  const state = () => ({ place: __wl.area.id, at: P.feet().map(r2), day: C.day, minutes: Math.round(C.minutes), name: P.sheet.name, health: Math.round(P.sheet.health), money: P.sheet.money,
    pamphlets: P.sheet.count('pamphlet'), bandages: P.sheet.count('bandage'), favor: F.state.pamphlets.state, given: F.state.pamphlets.given.length, v: vals(),
    deadFolk: W.state.dead.fillers.length, deadNamed: W.state.dead.named.length, gun: P.gun.loaded,
    dropped: __wl.area.dynamics.filter((d) => d.dropped === 'bandage').map((d) => { const t = d.body.translation(); return [r2(t.x), r2(t.z)]; }) });
  const same = (x, y) => x.place === y.place && Math.hypot(x.at[0] - y.at[0], x.at[2] - y.at[2]) < 0.35 && x.day === y.day && Math.abs(x.minutes - y.minutes) <= 2 && x.name === y.name && x.health === y.health && x.money === y.money
    && x.pamphlets === y.pamphlets && x.bandages === y.bandages && x.favor === y.favor && x.given === y.given && JSON.stringify(x.v) === JSON.stringify(y.v) && x.deadFolk === y.deadFolk && x.deadNamed === y.deadNamed && x.gun === y.gun
    && x.dropped.length === y.dropped.length && x.dropped.every((p, i) => Math.hypot(p[0] - y.dropped[i][0], p[1] - y.dropped[i][1]) < 0.4);
  try {
    // ---- the stage: a morning in the square, the favors not yet asked, nobody hostile ----
    hud.menu(false); __wl.view(null); __wl.drifter.dead = true; SV.calmNow();
    W.state.knows = {}; W.state.standing = null; W.state.dead.fillers.length = 0;
    await __wl.go('town'); __wl.timeTo(9.2, 5); C.held = C.minutes; await wait(600);
    let [t1, t2] = await stage();
    P.sheet.health = P.sheet.maxHealth; if (P.armed) P.holster(); __wl.body.fists = false; P.sheet.remove('pamphlet', 99); P.sheet.remove('bandage', 99); P.sheet.add('bandage', 3);
    for (const d of a.dynamics) { const t = d.body.translation(); if (Math.abs(t.x - 0.5) < 4 && t.z > -16 && t.z < 2 && !/revolver|ammo/.test(d.id)) d.body.setTranslation({ x: 32, y: 1, z: 33 }, true); }

    // ---- 1. Partway through Faye's favor: asked, one pamphlet placed, two in the pack ----
    out.stage = 'partway';
    const faye = six('faye'); await until(() => D.where('faye').arrived, 20000);
    const m0 = await meet(faye); const asked = /Faye: E talk/.test(m0.prompt) && F.talk(P.personNear()); await pass(200);
    stand(t1, 0.5, -6, 0); const m1 = await meet(t1); const gave = /Offer/.test(F.promptFor(P.personNear())) && F.talk(P.personNear()); await pass(200);
    // and a few other things a save must hold: something of yours put down, a better name with the Council, health lost
    me(4, -8, 0); await pass(200); const put = !!P.dropFromPack('bandage'); await pass(700);
    ST.move('council', 6, { quiet: true }); P.sheet.health = Math.round(P.sheet.maxHealth * 0.8);
    me(2.5, -9.5, 0.6); await pass(250);
    const A = state();
    out.partway = { asked: !!asked, gave: !!gave, put, ...A };

    // ---- 2. A named save: in the list with its name, whose game, where and when ----
    out.stage = 'named';
    C.held = null;                                           // (a held clock would put its own time back after a load)
    const listed0 = SV.list().length, okNamed = __wl.doSave('', 'manual', { name: 'check: partway' }), mA = SV.last?.meta;
    const row = SV.list().find((m) => m.id === mA?.id), blob = mA ? JSON.parse(localStorage.getItem('wasteland.save.' + mA.id)) : null;
    out.named = { ok: okNamed, listed: SV.list().length - listed0, kind: row?.kind, name: row?.name, who: row?.who, place: row?.place, day: row?.day, minutes: row?.minutes, v: row?.v, newestFirst: SV.list()[0]?.id === mA?.id,
      leavesOut: blob ? ['settings', 'launches', 'lastBench'].filter((k) => k in blob) : null, holds: blob ? ['area', 'player', 'bodies', 'character', 'clock', 'memory', 'job', 'look'].every((k) => k in blob) : false };

    // ---- 3. Everything is changed, then the save is loaded: it is all as it was ----
    out.stage = 'load';
    stand(t2, 3.5, -6, 0); const m2 = await meet(t2); if (/Offer/.test(F.promptFor(P.personNear()))) F.talk(P.personNear()); await pass(150);
    ST.move('town', -30, { quiet: true }); W.state.dead.fillers.push(t2.index); W.state.dead.named.push('eli');
    P.sheet.remove('bandage', 9); P.sheet.money += 40; P.sheet.name = 'Somebody Else'; P.sheet.health = 5; P.gun.loaded = 3;
    for (const d of __wl.area.dynamics.filter((x) => x.dropped === 'bandage')) __wl.area.removeLoose(d);
    C.skip(2 * 1440 + 200); await __wl.go('pub'); await wait(300);
    const changed = state();
    const t0 = performance.now(), loaded = await SV.restore(mA.id), ms = Math.round(performance.now() - t0);
    [t1, t2] = await stage();
    const B = state();
    out.load = { loaded, ms, differed: !same(changed, A), same: same(B, A), back: B, said: said(), menu: hud.menuOpen(), eliAlive: !D.dead.has('eli'), playerUp: !P.gone && P.sheet.alive };

    // ---- 4. The favor is finished after the load: two more placed, Faye told, the Cult thinks better of you ----
    out.stage = 'finish';
    C.held = C.minutes;
    const eli = six('eli'), cult0 = ST.value('cult');
    stand(t1, 0.5, -6, 0); stand(t2, 3.5, -6, 0); if (eli) stand(eli, -2.5, -6, 0);
    const again = await meet(t1), againDoes = F.promptFor(t1);       // (they have had theirs: it is not offered twice)
    const o2 = await meet(t2); const g2 = /Offer/.test(F.promptFor(P.personNear())) && F.talk(P.personNear()); await pass(150);
    const o3 = eli ? await meet(eli) : null; const g3 = !!o3 && /Offer/.test(F.promptFor(P.personNear())) && F.talk(P.personNear()); await pass(150);
    const fy = six('faye'); if (fy) await until(() => D.where('faye').arrived, 20000);
    const tell = fy ? await meet(fy) : null; if (tell) tell.prompt = F.promptFor(fy); const told = !!tell && F.talk(P.personNear()); await pass(250);
    out.finish = { notTwice: !/Offer/.test(againDoes), g2: !!g2, g3: !!g3, tell: tell?.prompt, told: !!told, state: F.state.pamphlets.state, placed: F.state.pamphlets.given.length, left: P.sheet.count('pamphlet'), cult: r2(ST.value('cult') - cult0), word: ST.word('cult') };

    // ---- 5. The quicksave: P makes it, L asks and L again loads it ----
    out.stage = 'quick';
    C.held = null; me(-3, -12, 1.2); await pass(250);
    hud.toast(''); const slipsWas = __wl.quests.count; key('KeyP'); await raf(); const qSaid = __wl.quests.since(slipsWas).map((s) => s.plain).join(' '), q = SV.list().find((m) => m.id === 'quick'), Q = state();
    me(6, -4, 0); P.sheet.money += 7; await pass(200);
    hud.toast(''); key('KeyL'); await raf(); const askSaid = said(), stillThere = Math.hypot(P.pos.x - 6, P.pos.z + 4) < 0.5;
    key('KeyL'); await until(() => SV.restore.last?.id === 'quick' && !P.gone && !!__wl.area && Math.hypot(P.pos.x + 3, P.pos.z + 12) < 1, 15000); [t1, t2] = await stage();
    out.quick = { said: qSaid, kind: q?.kind, name: q?.name, asked: askSaid, waited: stillThere, same: same(state(), Q), loadedSaid: said(), one: SV.list().filter((m) => m.kind === 'quick').length };

    // ---- 6. Autosaves: three kept, the oldest written over; leaving the tab twice writes one ----
    out.stage = 'auto';
    for (const m of SV.list().filter((x) => x.kind === 'auto')) SV.remove(m.id);
    const ids = []; for (let i = 0; i < 4; i++) { SV.autosave('at a door'); ids.push(SV.last?.meta.id); await wait(12); }
    const autos = () => SV.list().filter((m) => m.kind === 'auto');
    const after4 = autos().map((m) => m.id).sort().join(' ');
    SV.autosave('on leaving'); const h1 = SV.last?.meta.id; await wait(12); SV.autosave('on leaving'); const h2 = SV.last?.meta.id;
    out.auto = { ids: ids.join(' '), kept: autos().length, after4, fourthOverFirst: ids[3] === ids[0], leavingOnce: h1 === h2, stillThree: autos().length, reason: autos()[0]?.reason, quickKept: SV.list().some((m) => m.id === 'quick'), namedKept: SV.list().some((m) => m.id === mA.id) };

    // ---- 7. Saving is blocked while someone is after you, and for a few seconds after ----
    out.stage = 'blocked';
    const calm0 = SV.blocked();
    stand(t1, P.pos.x + 1.5, P.pos.z, 0); t1.foe = P; t1.state = 'fight';
    const why = SV.blocked(), listN = SV.list().length; hud.toast(''); const qs = SV.quicksave(), qsSaid = said(), as = SV.autosave('at a door');
    SV.screen.show(); const screenWhy = document.getElementById('saveWhy').textContent, disabled = document.getElementById('btnSaveNew').disabled; SV.screen.hide();
    t1.foe = null; t1.state = 'act';
    const justAfter = SV.blocked(), tb = performance.now();
    while (SV.blocked() && performance.now() - tb < 12000) await new Promise((r) => setTimeout(r, 100));
    out.blocked = { calm: calm0, hunted: why, quicksave: qs, said: qsSaid, autosave: as, wrote: SV.list().length - listN, screen: screenWhy, disabled, justAfter, freeAfter: r2((performance.now() - tb) / 1000), calmSecs: SV.SAVES.calm, then: SV.blocked() };

    // ---- 8. Death loads the last save (a dog's teeth; a knockout in a fistfight is tools/fight-check.js) ----
    out.stage = 'death';
    me(1, -10, 0); await pass(200);
    __wl.doSave('', 'manual', { name: 'check: before dying' }); const mD = SV.last?.meta, Dn = state();
    // (The last save is the one last written or loaded, not the newest by the clock: a later save is made, in a
    // game that is then left behind by loading the earlier one. Death must go back to the earlier one.)
    ST.move('town', -9, { quiet: true }); me(8, -6, 0); await pass(200);
    await new Promise((r) => setTimeout(r, 30)); __wl.doSave('', 'manual', { name: 'check: left behind' }); const mL = SV.last?.meta;
    const wentBack = await SV.restore(mD.id); [t1, t2] = await stage(); const loadAt = SV.restore.last?.at;
    const newerIs = SV.newest()?.meta.id, playingIs = SV.playing()?.meta.id;
    ST.move('town', -9, { quiet: true }); me(8, -6, 0); await pass(200);
    a.removeCreatures(); const dog = a.addCreature('dog', [P.pos.x + 1, P.pos.y - 0.9, P.pos.z]);
    P.sheet.health = 1; let bite = null; for (let i = 0; i < 12 && P.sheet.alive; i++) bite = __wl.combat.strike(dog, P, __wl.combat.ATTACKS.bite);
    P.onStruck(bite, dog); await raf();
    const screen = document.getElementById('loadtext').textContent + ' | ' + document.getElementById('loadsub').textContent, goneNow = !!P.gone;
    await until(() => SV.restore.last && SV.restore.last.at !== loadAt && !P.gone && P.sheet.alive, 20000); [t1, t2] = await stage();
    out.death = { down: !!bite?.down, gone: goneNow, screen, deaths: SV.deaths - deathsWas, loaded: SV.restore.last?.id === mD?.id && SV.restore.last.at !== loadAt,
      wentBack, leftBehind: !!mL && mL.id !== mD.id && newerIs === mL.id, playing: playingIs === mD.id, same: same(state(), Dn), said: said(), alive: P.sheet.alive, health: Math.round(P.sheet.health) };

    // ---- 9. Out to a file and back in: the same game; and what is not a save is refused ----
    out.stage = 'file';
    const f = SV.exportSave(mA.id), wrap = f ? JSON.parse(f.text) : null; SV.remove(mA.id);
    const goneFromList = !SV.list().some((m) => m.id === mA.id), back = SV.importSave(f?.text || '', f?.file || '');
    const okIn = back.ok && await SV.restore(back.meta.id); [t1, t2] = await stage();
    const R = state();
    const bad = SV.importSave('this is not a save', 'x.json'), wrong = SV.importSave(JSON.stringify({ hello: 'there' }), 'y.json'), newer = SV.importSave(JSON.stringify({ wasteland: 'save', v: 99, name: 'later', data: { v: 99, area: 'town', character: {} } }), 'z.json');
    const old = SV.importSave(JSON.stringify({ v: 1, area: 'town', launches: 3, settings: { shadows: true }, character: { name: 'Bare Old Save' }, player: null, bodies: {} }), 'bare.json');
    out.file = { file: f?.file, mark: wrap?.wasteland, v: wrap?.v, deleted: goneFromList, in: back.ok, name: back.meta?.name, kind: back.meta?.kind, loaded: !!okIn, same: same(R, A),
      bad: bad.ok ? 'taken' : bad.why, wrong: wrong.ok ? 'taken' : wrong.why, newer: newer.ok ? 'taken' : newer.why, old: old.ok, oldV: old.meta?.v, oldWho: old.meta?.who,
      oldClean: old.ok ? !('settings' in JSON.parse(localStorage.getItem('wasteland.save.' + old.meta.id))) : null };

    // ---- 10. A load leaves the device's settings alone ----
    out.stage = 'settings';
    { const S = __wl.settings, bobWas = S.bob, charsWas = S.characters; S.bob = !bobWas; S.characters = 25;
      const ok = await SV.restore(back.meta.id); [t1, t2] = await stage();
      out.settings = { loaded: ok, bob: S.bob === !bobWas, characters: S.characters, sameObject: S === __wl.save.settings, benchKept: __wl.save.lastBench === SV.device.lastBench, visits: __wl.save.launches === SV.device.launches };
      S.bob = bobWas; S.characters = charsWas; }

    // ---- 11. Broken things are replaced after three game days, while you are away; a thing taken is not ----
    out.stage = 'broken';
    C.held = null;
    await __wl.go('pub'); a = __wl.area; a.setFillers(0, true); await wait(400);
    { const own = a.dynamics.filter((d) => !d.dropped && !d.stall && !d.job && /^(mug|plate|bowl|bottle|jug)/.test(d.id));
      const brk = own[0], tk = own.find((d) => d !== brk && /^(mug|bottle)/.test(d.id)) || own[1];
      const bid = brk?.id, tid = tk?.id, n0 = a.dynamics.length;
      if (brk) a.shatter(brk, { x: 0, y: 1, z: 0 }); if (tk) { a.take(tk); }
      await pass(300);
      const has = (id) => __wl.area.dynamics.some((d) => d.id === id);
      const goneNow = !has(bid) && !has(tid), stamp = a.brokenAt?.get(bid) ?? null;
      await __wl.go('town'); await wait(200); await __wl.go('pub'); await wait(300);
      const sameDay = { broken: has(bid), taken: has(tid) };
      await __wl.go('town'); await wait(200); C.skip(2 * 1440); await __wl.go('pub'); await wait(300);
      const twoDays = { broken: has(bid), taken: has(tid) };
      await __wl.go('town'); await wait(200); C.skip(1440 + 5); await __wl.go('pub'); await wait(300);
      const threeDays = { broken: has(bid), taken: has(tid), replaced: __wl.area.replaced || 0 };
      // and it stays replaced: saved again, it is no longer listed as broken
      await __wl.go('town'); await wait(200);
      const listedStill = (__wl.save.bodies.pub || []).some((s) => s.id === bid && s.gone);
      out.broken = { had: n0, bid, tid, goneNow, stamped: stamp != null, sameDay, twoDays, threeDays, listedStill, days: __wl.REPLACED?.days };
      // (the pub is put back as it was for whatever runs next: the taken thing too)
      __wl.save.bodies.pub = (__wl.save.bodies.pub || []).filter((s) => s.id !== tid); }

    // ---- 12. The save screen: the list, a save made and named by hand, deleting asked twice, what the browser promised ----
    out.stage = 'screen';
    a = __wl.area; hud.menu(true); document.getElementById('btnSave').click(); await raf();
    { const $ = (id) => document.getElementById(id), rows = () => [...document.querySelectorAll('#saverows .saverow')];
      const open = SV.screen.open && !$('saves').classList.contains('hidden'), inBook = hud.menuOpen() && __wl.book.tab === 'saves', suggested = $('saveName').value, n0 = rows().length, listN0 = SV.list().length;
      const top = rows()[0]?.textContent.replace(/\s+/g, ' ') || '';
      $('saveName').value = 'check: by hand'; $('btnSaveNew').click(); await raf();
      const mine = rows().find((r) => /check: by hand/.test(r.textContent)), txt = mine?.textContent.replace(/\s+/g, ' ') || '', noteSaved = $('savesnote').textContent;
      const btns = mine ? [...mine.querySelectorAll('button')].map((b) => b.textContent).join('|') : '';
      const del = () => rows().find((r) => /check: by hand/.test(r.textContent))?.querySelector('[data-act="remove"]');
      del()?.click(); await raf(); const askedDel = del()?.textContent, stillListed = SV.list().some((m) => m.name === 'check: by hand');
      del()?.click(); await raf(); const deleted = !SV.list().some((m) => m.name === 'check: by hand');
      const autoRow = rows().find((r) => /autosave/.test(r.textContent)), autoBtns = autoRow ? [...autoRow.querySelectorAll('button')].map((b) => b.textContent).join('|') : '';
      const keep = $('saveskeep').textContent;
      $('btnSavesClose').click(); await raf();
      out.screen = { open, inBook, suggested, rows: n0, listed: listN0, top, made: !!mine, row: txt, note: noteSaved, btns, askedDel, stillListed, deleted, autoBtns, keeps: SV.keeps, keepText: keep, closed: !SV.screen.open && !hud.menuOpen() }; __wl.hud.menu(false); }
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- everything put back: the check's own saves deleted, the game as it was ----
  try {
    for (const m of SV.list()) if (!idsWas.has(m.id) && m.kind === 'manual') SV.remove(m.id);
    Object.assign(__wl.settings, JSON.parse(settingsWas));
    for (const k of Object.keys(W.state)) delete W.state[k]; Object.assign(W.state, JSON.parse(memoryWas));
    D.dead = new Set(W.state.dead.named);
    __wl.player.sheet = __wl.Character.fromJSON(JSON.parse(packWas)); P.gun.loaded = gunWas;
    Object.assign(J.state, JSON.parse(jobWas));
    C.held = null; C.minutes = clockWas.minutes; C.day = clockWas.day; C.held = clockWas.held;
    P.update = update; delete P.update; SV.calmNow();
    await __wl.go('town'); __wl.director.resync(); __wl.area.populate();
    out.left = { saves: SV.list().length, manual: SV.list().filter((m) => m.kind === 'manual').length, checkSaves: SV.list().filter((m) => /^check:/.test(m.name)).length };
    hud.menu(menuWas);
    __wl.doSave('after the save check');
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

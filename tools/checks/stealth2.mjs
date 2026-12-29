export default async ({ page2, check }) => {
  // Stealth, the second half (phase 4, build 5, D-152): from behind, a hand in a pocket, the dead in the dark, what you wear, lamp oil, and the watch's shotgun.
  const J = (o) => JSON.stringify(o);
  const tools = `const J = JSON.stringify, W = __wl, P = W.player, S = W.stealth, D = W.director, C = W.crimes, G = W.watch, O = W.oil, X = W.watchgun, out = {}, r2 = (v) => Math.round(v * 100) / 100, wait = (ms) => new Promise((f) => setTimeout(f, ms));
    const step = async (sec, until, each) => { let t = 0; for (; t < sec; t += 1 / 30) { await new Promise((f) => requestAnimationFrame(() => f())); each?.(t); if (until?.()) return r2(t); } return until ? null : sec; };
    const put = (x, z, yaw = 0, y = 0) => { P.pos.set(x, y + 0.97, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = 0; P.step = null; P.syncCamera(); W.dark.again(); };
    const clean = () => { G.reset(true); X.clear?.(); for (const k of Object.keys(C.state)) delete C.state[k]; C.state; W.save.memory.said = {}; W.save.memory.lying = {}; for (const k of [...D.out || []]) D.out.delete(k); W.takedown.stop(); W.pocket.clear(); S.said.length = 0; P.crouched = false; P.keys.clear(); if (P.armed) P.holster(); if (P.held) { const h = P.held; P.putDown(); W.area.removeLoose(h); } P.lower?.(); P.fistsUp && W.raise(false); P.sheet.health = P.sheet.maxHealth; W.book.hide?.(); if (W.talk.open) W.talk.close?.(); };
    const fresh = async (hour, place = 'town', day = 5) => { clean(); W.timeTo(hour, day); await W.go(place, place === 'town' ? { pos: [0, 0, 4], yaw: 0 } : undefined); await wait(300); S.on = false; G.on = false; for (const n of W.area.npcs) n.blind = true; await step(0.5); };
    const make = (i, x, z, yaw = 0) => { const n = new W.NPC(i, W.area, { at: [x, 0, z] }); W.area.npcs.push(n); stand(n, x, z, yaw); return n; };
    const stand = (n, x, z, yaw = 0) => { const q = W.area.onNav(x, 0, z); n.agent.teleport(q); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = yaw; n.path = null; n.going = null; n.spot = W.NPC.point(q, 'stand', yaw); n.state = 'act'; n.play('Idle_Loop'); n.timer = 999; };
    const back = (n, d = 0.95) => { const o = n.obj.position, y = n.yaw; put(o.x - Math.sin(y) * d, o.z - Math.cos(y) * d, y + Math.PI, o.y); P.crouch(true); n.aware = 0; };
    const by = (k) => W.area.npcs.find((n) => n.person?.id === k), text = (id) => document.getElementById(id).textContent, key = (t, code) => dispatchEvent(new KeyboardEvent(t, { code, bubbles: true })), kinds = () => C.state.crimes.map((c) => c.kind);
    const pack0 = [...P.sheet.pack], money0 = P.sheet.money, gear0 = { ...P.sheet.gear }, tidy = () => { P.sheet.pack.clear(); for (const [k, v] of pack0) P.sheet.pack.set(k, v); P.sheet.money = money0; Object.assign(P.sheet.gear, gear0); };`;
  const run = (body) => page2.evaluate(async (src) => await (new Function(`return (async () => { ${src} })()`))(), `${tools} try { ${body} } catch (e) { out.error = String(e.stack || e).slice(0, 700); } finally { clean(); tidy(); S.on = false; G.on = false; } return out;`);

  // ---- From behind ----
  const a = await run(`
    await fresh(12); const n = make(11, -9, 16), m = make(2, 20, 16); n.blind = m.blind = false; await step(0.4);
    const o = n.obj.position; put(o.x, o.z + 1, 0); P.crouch(true); await step(0.3); out.front = !!W.takedown.near(); n.aware = 0; n.seesHero = 0; back(n); P.crouched = false; await step(0.1); out.tall = !!W.takedown.near(); back(n); n.aware = 0; await step(0.3); out.near = !!W.takedown.near(); out.prompt = text('prompt');
    P.sheet.add('revolver', 1); P.draw(true, 'revolver'); await step(0.5); back(n); await step(0.2); out.gun = text('prompt'); W.attackDown(); await step(0.1); out.withGun = !!W.takedown.on; P.holster(); await step(0.4);
    back(n); await step(0.3); W.attackDown(false); W.attackUp(); await step(0.6); out.on = [n.state, W.takedown.on?.kill, P.takedown != null]; out.heard = (W.sound.log || []).filter((x) => x === 'grab').length; out.took = await step(6, () => !W.takedown.on); await step(1); out.down = [n.state, n.sheet.alive || n.state !== 'dead', P.crouched]; out.rec = C.state.crimes.map((c) => [c.kind, !!c.known, c.wakeAt > W.clock.total]);
    C.state.crimes.length = 0; back(m); await step(0.3); W.attackDown(true); const t0 = await step(4, () => !W.takedown.on); await step(0.6); W.attackUp(); out.kill = [m.state, t0, kinds().join()];
    // Somebody the story needs is only put to sleep, however long it is held; and somebody hit lets go.
    const od = by('odessa') || D.hold('odessa', [-9, 0, 16]); stand(od, -9, 16); od.blind = false; await step(0.3); back(od); await step(0.3); out.sparedPrompt = text('prompt'); W.attackDown(true); await step(6, () => !W.takedown.on); W.attackUp(); await step(0.5); out.spared = od.state;
    const q = make(5, -15, 16); q.blind = false; await step(0.3); back(q); await step(0.3); W.attackDown(false); W.attackUp(); await step(0.7); const held = q.state; W.takedown.stop(); await step(0.5); out.loose = [held, q.state, !!W.takedown.on, P.takedown];`);
  if (a.error) console.log('  stealth2 check error:', a.error);
  check(!a.front && !a.tall && a.near && /knock/i.test(a.prompt) && a.prompt.includes('right click to kill') && !/\n/.test(a.prompt) && (a.prompt.match(/Townsperson/g) || []).length === 1 && a.gun === 'Put your gun away first.' && !a.withGun, `crouched behind somebody who hasn't seen you there is a choice (${a.prompt}); not from the front, not standing, and not with a gun out ("${a.gun}")`);
  check(a.on?.join() === 'held,false,true' && a.took > 1.5 && a.took < 4 && a.down?.[0] === 'down' && a.down[2] && a.rec?.length === 1 && !a.rec[0][1] && a.rec[0][2] && a.heard >= 1, `a click takes hold of them and puts them to sleep in ${a.took} s; nobody knows until they come round (${J([a.down, a.rec, a.heard])})`);
  check(a.kill?.[0] === 'dead' && a.kill[1] < 2.5 && a.kill[2] === 'kill', `the other button kills, in ${a.kill?.[1]} s (${J(a.kill)})`);
  check(a.spared === 'down' && !/kill/.test(a.sparedPrompt) && a.loose?.[0] === 'held' && a.loose[1] !== 'held' && !a.loose[2] && !a.loose[3], `whoever the story still needs is only ever knocked out (${a.sparedPrompt}); and if you are hit they get loose (${J(a.loose)})`);

  // ---- From a couple of steps off, with a button for each; E never a talk; the neck; the mouse's own speed (D-153; Matt, Dec 28 and 29) ----
  const z = await run(`
    await fresh(12); const n = make(11, -2, 20), m = make(2, 5, 21); await step(0.3); const far = async (d) => { back(n, d); await step(0.25); return [!!W.takedown.near(), !!W.pocket.near()]; };
    out.at = [await far(1.8), await far(2.3)]; const c = document.querySelector('canvas'), mouse = (t, b) => c.dispatchEvent(new MouseEvent(t, { button: b, bubbles: true }));
    n.sheet.money = 0; n.sheet.pack?.clear?.(); W.bodies.loot(n); await far(1.8); key('keydown', 'KeyE'); await step(0.1); key('keyup', 'KeyE'); await step(0.5); out.tap = [W.talk.open, text('toast'), !!W.talk.open]; await step(0.6);
    // The right button, from there: it is a killing from the first, their head goes round with your hands on it, and it stays round.
    if (!P.locked) { mouse('mousedown', 0); await step(0.4); }      // (the first click only takes the mouse)
    await far(1.8); const d0 = Math.hypot(P.pos.x - n.obj.position.x, P.pos.z - n.obj.position.z); mouse('mousedown', 2); await step(0.05); mouse('mouseup', 2); out.right = [W.takedown.on?.kill, P.fistsUp]; let most = 0, off = 0, near = 9; const H = n.obj.getObjectByName('Head'), v = P.pos.clone(), w = v.clone(), hand = W.body.arm;
    out.took = await step(4, () => !W.takedown.on || W.takedown.on.phase === 'drop', () => { const G = W.takedown.on; if (!G || G.phase === 'drop') return; most = Math.max(most, Math.abs(n.lookYaw || 0)); near = Math.min(near, Math.hypot(P.pos.x - n.obj.position.x, P.pos.z - n.obj.position.z)); if (G.t > G.g + 0.1) { n.headPoint(w); for (const s of ['l', 'r']) off = Math.max(off, hand[s].hand.getWorldPosition(v).distanceTo(w)); } });
    out.neck = [r2(d0), r2(near), r2(most), r2(off)]; await step(3.5); const lay = n.obj.getObjectByName('foot_l').getWorldPosition(v).y, lay2 = n.obj.getObjectByName('foot_r').getWorldPosition(w).y; out.lies = [n.state, r2(Math.max(lay, lay2) - n.obj.position.y)]; C.state.crimes.length = 0; C.state.sus = {};
    back(m, 1.5); await step(0.3); mouse('mousedown', 0); await step(0.05); mouse('mouseup', 0); out.left = [W.takedown.on?.n === m, W.takedown.on?.kill]; await step(6, () => !W.takedown.on); out.leftEnd = m.state;
    // Nothing between you as low as a counter.
    const q = make(5, 1, 21), A = W.area, los = A.lineOfSight.bind(A); back(q, 1.7); await step(0.2); const open = !!W.takedown.near(); A.lineOfSight = (a, b) => (b[1] < 0.8 ? false : los(a, b)); await step(0.1); out.counter = [open, !!W.takedown.near()]; delete A.lineOfSight; if (A.lineOfSight([0, 9, 0], [0, 9.1, 0]) === undefined) out.error = 'line of sight';
    const s0 = document.getElementById('setMouse'), was = s0.value, k0 = P.mouseSpeed; s0.value = '200'; s0.dispatchEvent(new Event('input')); out.mouse = [k0, P.mouseSpeed, W.settings?.mouse ?? 2]; s0.value = was; s0.dispatchEvent(new Event('input')); out.mouse.push(P.mouseSpeed);`);
  if (z.error) console.log('  stealth2 check error:', z.error);
  check(z.at?.join() === 'true,true,false,false' && z.counter?.join() === 'true,false', `you can do either from 1.8 m off and go the rest of the way by yourself, but not over a counter (${J([z.at, z.counter])})`);
  check(z.tap && !z.tap[0] && z.tap[1] === 'You let go too soon.', `E let go at once behind somebody is never a conversation ("${z.tap?.[1]}")`);
  check(z.right?.[0] === true && !z.right[1] && z.left?.join() === 'true,false' && z.leftEnd === 'down', `right click kills and click knocks out, each from the moment it is pressed (${J([z.right, z.left, z.leftEnd])})`);
  check(z.neck?.[1] < 0.75 && z.neck[2] > 1.1 && z.neck[3] < 0.3 && z.lies?.[0] === 'dead' && z.lies[1] < 0.45, `their head goes round ${z.neck?.[2]} radians with both hands on it the whole time, and they lie flat after (${J([z.neck, z.lies])})`);
  check(z.mouse?.[1] === 2 && z.mouse[3] === z.mouse[0], `the mouse has a speed of its own in Settings (${J(z.mouse)})`);

  // ---- A hand in their pocket ----
  const b = await run(`
    await fresh(12); const n = make(11, -9, 16), m = make(13, 20, 16); await step(0.3); W.bodies.loot(n); n.sheet.pack?.clear?.(); n.sheet.money = 3; n.sheet.add('sweets', 1); n.sheet.add('crate_hook', 1); m.sheet.money = 0; m.sheet.pack?.clear?.();
    const pick = async (v, secs, force) => { back(v); await step(0.4); out.prompt ??= text('prompt'); key('keydown', 'KeyE'); await wait(420); const heard = []; let last = ''; await step(secs, () => !W.pocket.on, () => { const t = text('toast'); if (t !== last) heard.push(last = t); if (force && W.pocket.on && W.pocket.on.got.length + (W.pocket.on.money ? 1 : 0)) W.pocket.on.felt = 1.2; }); key('keyup', 'KeyE'); await step(0.6); return heard; };
    const rnd = Math.random; Math.random = () => 0.999; P.sheet.skills.sneak = 60; const cash = P.sheet.money; out.all = await pick(n, 9); out.end = text('toast'); out.mine = [P.sheet.money - cash, P.sheet.count('sweets'), P.sheet.count('crate_hook')]; out.rec = C.state.crimes.map((c) => [c.kind, !!c.known, c.whose != null]); out.talk = W.talk.open; Math.random = rnd;
    await pick(m, 0.2); out.soon = text('toast'); await pick(m, 3); out.none = text('toast'); out.recs = C.state.crimes.length;
    // With a lantern in your hand: it stays in your right until your hand goes in, and is back there after.
    P.sheet.add('lantern', 1); P.holdFromPack('lantern'); await step(0.5); m.sheet.money = 0; back(m); await step(0.4); out.lamp = [P.leftHeld]; key('keydown', 'KeyE'); await wait(420); await step(0.3); out.lamp.push(P.leftHeld, !!W.pocket.on); key('keyup', 'KeyE'); await step(0.9); out.lamp.push(P.leftHeld, !!P.held); { const h = P.held; if (h) { P.putDown(); W.area.removeLoose(h); } }
    n.sheet.money = 5; n.blind = false; C.state.crimes.length = 0; const c1 = P.sheet.money; await pick(n, 5, true); out.felt = await step(3, () => W.talk.open); out.line = text('talk').slice(0, 160); out.kept = P.sheet.money - c1; W.talk.close?.();`);
  if (b.error) console.log('  stealth2 check error:', b.error);
  check(/pocket/i.test(b.prompt || '') && b.mine?.join() === '3,1,1' && b.all?.length >= 3 && b.rec?.length === 1 && b.rec[0][0] === 'steal' && !b.rec[0][1] && !b.talk, `E held, and what is in their pocket comes out one thing at a time, light things first (${J(b.all)}); nobody the wiser yet`);
  check(b.soon && b.none && b.soon !== b.none && b.recs === 1, `let go too soon, or nothing in it, is said, and is no crime ("${b.soon}" "${b.none}")`);
  check(b.lamp?.join() === 'false,true,true,false,true', `a lantern in your hand goes into the other while one is in their pocket, and only then (${J(b.lamp)})`);
  check(b.felt != null && b.line?.length > 10 && !/nothing in it/.test(b.line) && b.kept === 5, `and felt, they have something to say about the hand ("${b.line}")`);

  // ---- The dead in the dark; what you wear ----
  const c = await run(`
    await fresh(12); const n = make(11, 0, 12), m = make(12, 0, 16), A = W.area; const far = (x, z) => { n.obj.position.set(x, 0, z); n.fightPos = (o) => o.set(x, 0.1, z); let best = 0; for (let d = 0.5; d < 24; d += 0.25) for (const an of [0, 1.57, 3.14, 4.71]) { m.obj.position.set(x + Math.sin(an) * d, 0, z + Math.cos(an) * d); m.yaw = an + Math.PI; if (W.bodies.sees(m, n)) best = Math.max(best, d); } return best; };
    const L = A.streetLights.points.find((p) => !p.moves && !p.low), g = A.tall.patches[0]; const all = () => [far(0, 12), far(L.x + 1, L.z + 0.6), far(g.x, g.z)]; out.day = all(); W.clock.minutes = 23 * 60; await step(1); out.night = all(); A.removeNpc?.(n); A.removeNpc?.(m);
    put(0, 12); P.crouch(true); const Z = P.sheet, wear = async (list) => { for (const k of ['top', 'bottom', 'armor', 'hat', 'gloves']) Z.gear[k] = null; for (const k of list) { if (!Z.count(k)) Z.add(k, 1); Z.equip(k); } await step(0.3); W.dark.again(); return [r2(W.seenFrom(P)), r2(P.tread())]; };
    out.home = await wear(['navy_sweater', 'canvas_pants']); out.quiet = await wear(['navy_sweater', 'wool_pants', 'knit_cap']); out.oiled = await wear(['oiled_jacket', 'canvas_pants']); out.guard = await wear(['rust_coat', 'canvas_pants', 'company_vest']); W.clock.minutes = 12 * 60; await step(0.5); W.dark.again(); const d1 = W.seenFrom(P); await wear(['navy_sweater', 'wool_pants', 'knit_cap']); out.byDay = r2(d1 / W.seenFrom(P));`);
  if (c.error) console.log('  stealth2 check error:', c.error);
  check(c.day?.[0] > 12 && c.day[2] < 5 && c.night?.[0] < 7 && c.night[1] > 9 && c.night[2] < 1.6, `somebody lying there is found from ${c.day?.[0]} m by day, ${c.night?.[0]} between the lamps at night, ${c.night?.[1]} under one, and ${c.day?.[2]} or ${c.night?.[2]} in tall grass`);
  check(c.quiet?.[0] < c.home?.[0] && c.quiet[1] < c.home[1] && c.oiled?.[1] > c.home[1] * 1.1 && c.guard?.[0] > c.home[0] * 1.05 && c.byDay === 1, `dark soft clothes hide you at night and an oiled jacket is heard, and by day no clothes hide you (${J([c.home, c.quiet, c.oiled, c.guard, c.byDay])})`);

  // ---- Lamp oil, and candles ----
  const d = await run(`
    await fresh(22); put(-9, 16, 0.4); for (const k of [...P.sheet.pack.keys()]) if (/^(lantern|lamp_oil|candle)/.test(k)) P.sheet.pack.delete(k); P.sheet.add('lantern', 1, { b: 80 }); P.sheet.add('lamp_oil', 1); const T = []; let last = ''; const hear = () => { const t = text('toast'); if (t !== last) T.push(last = t); };
    W.takeUp('lantern'); await step(0.8, null, hear); P.held.burntB = 84.99; await step(2, () => { hear(); return P.held.marks?.b >= 85; }, hear); await step(0.3, null, hear); W.dark.again(); out.lit = r2(P.lit); P.held.burntB = 99.995; await step(4, () => P.held.out, hear); await step(0.4, null, hear); W.dark.again(); out.out = [P.held.out, r2(P.lit)];
    out.fill = O.fill(null); await step(6, () => !O.job && P.held, hear); await step(0.5, null, hear); W.dark.again(); out.after = [P.held?.marks?.b || 0, r2(P.lit), [...P.sheet.pack.keys()].filter((k) => /^lamp_oil/.test(k))]; out.again = O.fill(null); await step(0.3, null, hear);
    const h = P.held; P.putDown(); await step(1, null, hear); out.lying = [O.lying() === h, O.strength(h)]; W.area.removeLoose(h); out.said = T.filter(Boolean);
    P.sheet.add('candle', 1); P.holdFromPack('candle'); await step(0.5); const cd = P.held; cd.burntB = 0; const t0 = W.clock.total, b0 = cd.burntB; await step(2); out.candle = r2((cd.burntB - b0) / 100 / (W.clock.total - t0) * 300); P.putDown(); W.area.removeLoose(cd);
    const cans = {}; for (const p of ['town', 'store', 'pub', 'house-0']) { await W.go(p); await wait(150); cans[p] = W.area.dynamics.filter((x) => /^lamp_oil/.test(x.id)).map((x) => x.owner || null); } out.cans = cans;`);
  if (d.error) console.log('  stealth2 check error:', d.error);
  check(d.lit > d.out?.[1] + 0.3 && d.out?.[0] && d.fill === true && d.after?.[0] === 0 && d.after[1] > d.out[1] + 0.3 && d.after[2]?.length === 1 && d.again === 'full' && d.lying?.[0] && d.lying[1] === 1, `a lantern runs low, goes out, and is filled again by hand from a can, which has some left; put down, it goes on burning (${J([d.lit, d.out, d.after])}; ${J(d.said)})`);
  check(Math.abs(d.candle - 1) < 0.1 && d.cans?.town?.join() === '' && d.cans.town.length === 1 && d.cans.store?.join() === 'amos,amos' && d.cans.pub?.join() === 'lottie' && d.cans['house-0']?.join() === 'odessa', `a candle lasts five hours; and oil is kept where it is used: ${J(d.cans)}`);

  // ---- The watch's shotgun ----
  const e = await run(`
    await fresh(12); G.on = true; const gus = by('gus') || D.hold('gus', [-9, 0, 16]), remy = by('remy') || D.hold('remy', [30, 0, 0]), log = W.overboard.barks.log, said = () => log.map((x) => x.who + ': ' + x.text); stand(gus, -9, 16); stand(remy, 30, 0); remy.blind = true; for (const n of W.area.npcs) if (!n.gear) n.blind = true; await step(0.4); log.length = 0;
    out.holder = X.holder(); back(gus); await step(0.3); W.attackDown(false); W.attackUp(); await step(6, () => !W.takedown.on); await step(1.5); out.loot = J(W.bodies.loot(gus)).includes('watch_shotgun'); W.search.show(gus); W.search.take('watch_shotgun'); W.book.hide(); await step(0.3); out.taken = [P.sheet.count('watch_shotgun'), X.gone, X.holder(), !!gus.gear.gun, C.state.crimes.some((c) => J(c.what || '').includes('watch_shotgun') && !c.known)];
    // Another of them comes on him: it is missed.
    put(-20, 24); gus.timer = 900; stand(remy, gus.obj.position.x + 2.2, gus.obj.position.z, -1.57); await step(12, () => said().some((x) => /^remy/.test(x))); out.missed = said().filter((x) => /^remy/.test(x))[0]; out.knows = X.knows('remy');
    // Seen in your hands it is proof; and off the ground they take it back.
    gus.blind = true; stand(remy, -9, 24, Math.PI); remy.blind = false; P.sheet.add('shells', 4); put(-9, 17, Math.PI); P.crouched = false; W.drawGun('watch_shotgun'); await step(10, () => C.wanted().length > 0); out.proof = [C.wanted().length > 0, P.gun.kind]; P.holster(); await step(0.3); G.finish?.(); for (const x of C.state.crimes) x.done = true; C.state.sus = {}; W.save.memory.lying = {}; if (W.talk.open) W.talk.close?.();
    P.dropFromPack([...P.sheet.pack.keys()].find((k) => /^watch_shotgun/.test(k))); await step(0.6); const g = W.area.dynamics.find((x) => /watch_shot/.test(x.id)); put(-20, 24); stand(remy, g.mesh.position.x + 3, g.mesh.position.z, -1.57); remy.blind = false; out.back = await step(16, () => !X.gone); await step(0.5); out.has = [!!remy.gear.gun, X.holder(), W.area.dynamics.filter((x) => /watch_shot/.test(x.id)).length];`);
  if (e.error) console.log('  stealth2 check error:', e.error);
  check(e.holder === 'gus' && e.loot && e.taken?.join() === '1,true,,false,true', `Gus's shotgun can be taken from him when he is down, and the watch go without it (${J(e.taken)})`);
  check(e.missed && e.knows, `whoever comes on him misses it ("${e.missed}")`);
  check(e.proof?.join() === 'true,watch_shotgun' && e.back != null && e.has?.[0] && e.has[1] && e.has[2] === 0, `seen in your hands it is proof; left on the ground they have it back (${J([e.proof, e.back, e.has])})`);
};

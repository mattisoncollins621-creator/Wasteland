export default async ({ page2, check }) => {
  // Stealth, the first half (phase 4, build 5, D-151): the light on you, lamps, what your feet stand on, grass, leaning, listening, the ladder everybody climbs
  // one step at a time, a night on edge, sleepers, and the watch coming round the side when you wait at their door.
  const J = (o) => JSON.stringify(o);
  const tools = `const J = JSON.stringify, W = __wl, P = W.player, S = W.stealth, D = W.director, C = W.crimes, G = W.watch, K = W.snuff, out = {}, r2 = (v) => Math.round(v * 100) / 100, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wait = (ms) => new Promise((f) => setTimeout(f, ms));
    const step = async (sec, until, each) => { let t = 0; for (; t < sec; t += 1 / 30) { await new Promise((f) => requestAnimationFrame(() => f())); each?.(t); if (until?.()) return r2(t); } return until ? null : sec; };
    const put = (x, z, yaw = 0, y = 0) => { P.pos.set(x, y + 0.97, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = 0; P.step = null; P.syncCamera(); W.dark.again(); };
    const clean = () => { G.reset(true); for (const k of Object.keys(C.state)) delete C.state[k]; C.state; W.save.memory.said = {}; W.save.memory.lamps = {}; W.save.memory.lying = {}; for (const k of [...D.out || []]) D.out.delete(k); S.said.length = 0; P.crouched = false; P.keys.clear(); if (P.armed) P.holster(); };
    const fresh = async (hour, place = 'town', day = 5) => { clean(); W.timeTo(hour, day); await W.go(place, place === 'town' ? { pos: [0, 0, 4], yaw: 0 } : undefined); await wait(300); S.on = true; G.on = false; await step(0.6); };
    const tp = (n, x, z, yaw = 0) => { const q = W.area.onNav(x, 0, z); n.agent.teleport(q); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = yaw; if (n.spot?.temp) n.spot.yaw = yaw; };
    const by = (k) => W.area.npcs.find((n) => n.person?.id === k), lamp = (k) => K.list.find((l) => l.key === k), text = (id) => document.getElementById(id).textContent, key = (t, code) => dispatchEvent(new KeyboardEvent(t, { code, bubbles: true }));`;
  const run = (body) => page2.evaluate(async (src) => await (new Function(`return (async () => { ${src} })()`))(), `${tools} try { ${body} } catch (e) { out.error = String(e.stack || e).slice(0, 700); } finally { S.on = false; P.crouched = false; P.keys.clear(); } return out;`);

  // ---- Light, and the lamps ----
  const a = await run(`
    await fresh(12); const lit = (x, z) => { put(x, z); return r2(P.lit); }, far = () => r2(W.seenFrom(P)); P.speed = 1; out.day = lit(9, 9);
    await fresh(1); S.on = false; out.dark = lit(9, 9); P.speed = 1; out.darkM = [far(), (P.crouched = true, far())]; P.crouched = false; out.under = lit(4, 3.4); P.speed = 1; out.underM = [far(), (P.crouched = true, far())]; P.crouched = false; out.behind = lit(12.6, 2);
    P.sheet.add('lantern', 1); { const d = W.area.drop('lantern', [9, 0.4, 9.4]); await step(0.4); put(9, 9, Math.PI); P.pickUp(d); await step(0.3); out.hand = [!!P.held, r2(P.lit), W.dark.yours]; const h = P.held; if (h) { P.putDown(); W.area.removeLoose(h); } }
    // By hand: the prompt, the key, and the words again.
    put(-5.4, -18.4, 0); P.pitch = 0.4; await step(0.3); const L = lamp('town:7'), glow = () => W.area.streetLights.burns(L.i); out.prompt = text('prompt'); out.was = glow(); out.quiet = lit(-5.4, -18.2); put(-5.4, -18.4, 0); P.pitch = 0.4; await step(0.1); key('keydown', 'KeyE'); key('keyup', 'KeyE'); await step(1.4); out.off = [L.how, glow(), r2(flat(P.pos, L.at)), text('prompt')]; out.now = lit(-5.4, -18.2); out.kept = J(W.save.memory.lamps);
    // It is kept over a door, and burns again the next evening.
    await W.go('store'); await wait(200); await W.go('town', { pos: [0, 0, 4], yaw: 0 }); await wait(200); await step(0.4); out.still = lamp('town:7').how; W.timeTo(19, 5); K.due(true); out.next = lamp('town:7').how;
    // A round, and a bottle: the iron lamps are out of reach and not out of range.
    W.timeTo(1, 6); await step(0.3); { const L2 = lamp('town:2'), from = { x: 0, y: 1.6, z: -2 }, d = new W.THREE.Vector3(L2.at.x, L2.at.y, L2.at.z).sub(from).normalize(), wide = d.clone(); wide.x += 0.12; wide.normalize(); const miss = W.area.shoot(from, wide, W.GUNS.revolver, P), hit = W.area.shoot(from, d, W.GUNS.revolver, P); out.shot = [!!miss.lamp, !!hit.lamp, L2.how, W.area.streetLights.burns(L2.i), W.shards?.count > 0]; }
    { const L3 = lamp('town:3'); put(-1.2, 5.5, Math.PI / 2); P.crouched = false; let got = null; for (let i = 0; i < 6 && !got; i++) { const d = W.area.drop('bowl', [-2.0, 1.9, 5.5]); await step(0.03); const v = { x: L3.at.x + 2.0, y: L3.at.y - 1.9 }, t = Math.hypot(v.x, v.y) / 11; d.flying = { by: P, t: 0 }; d.body.setTranslation({ x: -2.0, y: 1.9, z: 5.5 }, true); d.body.setLinvel({ x: v.x / t, y: v.y / t + 4.9 * t, z: 0 }, true); got = await step(1.2, () => L3.how === 'broken'); } out.thrown = [L3.how, got]; }
    // Replaced on the third day, while you are not looking.
    put(4, 6); W.timeTo(1, 8); K.due(); out.two = lamp('town:2').how; put(-30, -30); W.timeTo(9, 9); K.due(); out.three = lamp('town:2').how; out.mem = Object.keys(W.save.memory.lamps).length; clean(); await W.go('town', { pos: [0, 0, 4], yaw: 0 });`);
  if (a.error) console.log('  stealth check error:', a.error);
  check(a.day === 1 && a.dark < 0.25 && a.under > 0.8 && a.behind < 0.3 && a.darkM?.[0] < 7.5 && a.darkM?.[1] < 3.6 && a.underM?.[0] > 25 && a.underM?.[1] > 9 && a.underM?.[1] < 13, `by night you are seen from ${a.darkM?.[0]} m between the lamps and ${a.darkM?.[1]} crouched, and from ${a.underM?.[0]} and ${a.underM?.[1]} under one; a wall keeps its light off you (${J([a.day, a.dark, a.under, a.behind])})`);
  check(a.hand?.[0] && a.hand[1] > 0.8 && a.hand[2] === 'hand', `with a lit lantern in your hand you are the easiest thing in the street to see (${J(a.hand)})`);
  check(a.prompt === 'The lamp: E put it out' && a.was && a.off?.[0] === 'off' && !a.off[1] && a.off[2] < 0.7 && a.off[3] === 'The lamp: E light it' && a.quiet > 0.8 && a.now < 0.5, `a hanging lantern goes out by hand: you step in to it, its light goes, and it is dark under it (${J([a.prompt, a.off, a.quiet, a.now])})`);
  check(/town:7/.test(a.kept || '') && a.still === 'off' && a.next === 'on', `it stays out through a door, and is lit again the next evening (${J([a.kept, a.still, a.next])})`);
  check(a.shot?.[1] && !a.shot[0] && a.shot[2] === 'broken' && !a.shot[3] && a.thrown?.[0] === 'broken', `the iron lamps break to a round, and to a thrown bowl, and not to one that goes by (${J(a.shot)}, ${J(a.thrown)})`);
  check(a.two === 'broken' && a.three === 'on' && a.mem === 0, `a broken one is replaced on the third day (${J([a.two, a.three, a.mem])})`);

  // ---- Your noise, what hides you, leaning, listening ----
  const b = await run(`
    await fresh(1); S.on = false; const tread = (x, z, crouch, speed) => { put(x, z); P.crouched = crouch; P.speed = speed; P.running = false; const v = r2(P.tread() / W.hush.covered()); P.crouched = false; return v; };
    out.stone = tread(0, -10, false, 3); out.dirt = tread(10, -8, false, 3); out.gravel = tread(-40, 26, false, 3); out.wood = tread(-6, 33, false, 3); out.grass = tread(9.3, 6.6, false, 3); out.creep = tread(0, -10, true, 1.6); out.slow = tread(0, -10, true, 0.3);
    { const p = W.area.sounds.pubDoor; put(p[0], p[1]); const at = r2(W.hush.covered()); W.timeTo(20, 5); const eve = r2(W.hush.covered()); put(0, 23.5); out.cover = [at, eve, r2(W.hush.covered())]; W.timeTo(1, 5); }
    // The loose board: once for each step on to it, walking or creeping.
    { const B = W.area.creaks[0]; let n = 0; const was = W.area.noise.bind(W.area); W.area.noise = (p, l, y, k) => { if (k === 'creak') n++; return was(p, l, y, k); }; put(B.x, B.z - 1.2); await step(0.3); const before = n; put(B.x, B.z); await step(0.7); const on = n; put(B.x, B.z + 1.2); await step(1.2); P.crouched = true; put(B.x, B.z); await step(0.5); out.board = [before, on, n]; W.area.noise = was; P.crouched = false; }
    // Grass and bushes, crouched only; and nobody can see round a corner until you put your head out.
    put(9.3, 6.6); out.grassUp = P.cover; P.crouched = true; out.grassLow = P.cover; { const h = W.area.bushes[0]; put(h.x + 1.5, h.z); out.bush = P.cover; } put(0, 0); out.open = P.cover; P.crouched = false;
    { W.timeTo(12, 5); D.setEnabled(false); W.area.setFillers(1, true); await step(0.3); const n = W.area.npcs.find((x) => x.agent && !x.gunman && !x.person); n.update = () => {}; const at = (x, z, yaw) => { n.obj.position.set(x, 0, z); n.yaw = yaw; n.state = 'act'; };
      // (House 0's corner by the street: you stand behind it, they are along its front.)
      at(-6.4, 2, Math.PI); put(-8.6, -7.6, -Math.PI / 2); await step(0.2); const hid = r2(W.sees(n, P, W.area)); P.keys.add('KeyV'); P.keys.add('KeyD'); await step(0.6); const o = r2(P.leaning); P.keys.delete('KeyD'); P.keys.delete('KeyV'); await step(0.5); out.lean = [hid, o, r2(P.leaning)];
      const x0 = P.pos.x, z0 = P.pos.z; P.keys.add('KeyV'); P.keys.add('KeyA'); await step(0.8); out.stays = r2(Math.hypot(P.pos.x - x0, P.pos.z - z0)); out.left = [r2(P.leaning), r2(P.camera.position.distanceTo(P.pos))]; at(-4, -7.6 + 0.3, Math.PI / 2); P.keys.clear(); await step(0.6);
      put(0, 0); n.blind = true; at(0, -4, 0); out.blind = [W.sees(n, P, W.area), (n.blind = false, W.sees(n, P, W.area) > 0)]; delete n.update; D.setEnabled(true); }
    // A door: held, you listen; tapped, you go in.
    await fresh(2); S.on = false; { const d = W.area.doors.find((x) => x.to === 'house-0'); const E = document.getElementById('toast'); put(d.pos.x, d.pos.z, Math.PI / 2, 0.42); await step(0.3); out.door = text('prompt'); key('keydown', 'KeyE'); await step(2.2); out.ear = [E.textContent, W.area.id, r2(P.ear)]; key('keyup', 'KeyE'); await step(0.6); out.after = [W.area.id, r2(P.ear)]; key('keydown', 'KeyE'); await step(0.07); key('keyup', 'KeyE'); out.in = await step(20, () => W.area.id === 'house-0' && !W.busy) != null; await wait(400); }
    const hear = (h, to) => { W.timeTo(h, 5); return W.listen.inside(to).line; }; out.lines = [hear(20, 'pub'), hear(23.3, 'pub'), hear(2, 'store'), hear(12, 'house-0')]; out.odessa = (W.timeTo(22.5, 5), D.dead.add('eli'), W.listen.inside('house-0').line); D.dead.delete('eli');`);
  if (b.error) console.log('  stealth check error:', b.error);
  check(b.stone === 1 && b.wood > 1.2 && b.gravel > 1.2 && b.dirt < 0.75 && b.grass < b.dirt && b.creep === 1 && b.slow < 0.55, `boards and shingle tell on you, earth and grass do not, and going slowly is quieter still (${J([b.stone, b.wood, b.gravel, b.dirt, b.grass, b.creep, b.slow])})`);
  check(b.cover?.[0] > 0.9 && b.cover[1] < 0.7 && b.cover[2] < 0.7, `the pub's din covers you by its door while it is open, and the waves do by the water (${J(b.cover)})`);
  check(b.board?.[0] === 0 && b.board[1] === 1 && b.board[2] === 2, `the loose board on the pier is heard once for each time you step on it (${J(b.board)})`);
  check(b.grassUp === 1 && b.grassLow < 0.5 && b.bush < 0.7 && b.open === 1, `tall grass and a bush hide you when you are down in them (${J([b.grassUp, b.grassLow, b.bush, b.open])})`);
  check(b.lean?.[0] === 0 && b.lean[2] === 0 && b.stays < 0.05 && b.left?.[0] < -0.9 && b.left[1] > 0.75, `leaning puts your head out and leaves your feet where they are (${J([b.lean, b.stays, b.left])})`);
  check(b.blind?.[0] === 0 && b.blind[1], `somebody made blind hears and does not see (${J(b.blind)})`);
  check(b.door === 'E Enter the house, hold E listen' && b.ear?.[0] === 'More than one person is asleep in there.' && b.ear[1] === 'town' && b.ear[2] > 0.8 && b.after?.[0] === 'town' && b.after[1] < 0.1 && b.in, `E held at a door puts your ear to it, and tapped still goes in (${J([b.door, b.ear, b.after, b.in])})`);
  check(b.lines?.[0] === 'People are talking in there.' && /up and moving/.test(b.lines[1]) && /More than one/.test(b.lines[2]) && /don’t hear anything/.test(b.lines[3]) && b.odessa === 'Somebody’s asleep in there.', `what you hear is what is going on in there (${J(b.lines)}, ${b.odessa})`);

  // ---- The ladder, a night on edge, and the day after ----
  const c = await run(`
    await fresh(1); const n = by('gus'), steps = [], see = (m, sec, until) => { let was = S.of(m); steps.length = 0; steps.push(was); return step(sec, until, () => { const v = S.of(m); if (v !== was) { steps.push(v); was = v; } }); };
    // You whistle from the grass and are gone: he wonders, comes, looks, and gives it up, with a word at each end.
    tp(n, 1, -4); put(9.3, 6.6); await step(0.2); out.whistled = S.whistle(); await step(0.2); out.one = S.of(n); out.heardMark = text('eyeNote'); put(-40, -40); const over = await see(n, 60, () => S.of(n) === 0); out.whistle = { steps: steps.join(''), over, said: S.said.map((x) => x[1]).length, close: r2(flat(n.obj.position, { x: 9.3, z: 6.6 })) };
    // Something more while he looks: he searches, and never goes from the bottom of it to the top.
    clean(); await step(1); tp(n, 1, -4); put(9.3, 6.6); await step(0.2); S.said.length = 0; S.whistle(); put(-40, -40); await step(5); const at2 = S.of(n); const clue = () => S.clue(n, { x: 9.3, y: 0, z: 6.6 }, 'creak'); await step(25, () => S.wary.get(n)?.there != null); clue(); put(-22, 6); const o3 = await see(n, 60, () => S.of(n) === 0); out.search = { at2, steps: steps.join(''), over: o3, errand: D.byId.gus.errand }; await step(0.3);
    // Found, bent low, with nothing to prove: his own words, and no questions after it.
    clean(); tp(n, 1, -4); await step(0.5); put(5.4, 2.2); P.crouched = true; S.whistle(); const f = await see(n, 40, () => S.of(n) === 4); await step(1.2); out.found = { f, steps: steps.join(''), said: S.said.at(-1), light: !!C.state.asked?.light }; P.crouched = false; await step(6);
    // By day it is only a noise; and a townsperson whom you can be seen by is not asked to wonder.
    await fresh(12); { const m = W.area.npcs.find((x) => !x.person && !x.gunman && x.agent && x.canBeSent()); put(m.obj.position.x + 6, m.obj.position.z); S.whistle(); out.day = [S.of(m), S.wary.size]; }
    // Half seen in the dark, and got away: the two on duty stay together.
    await fresh(1); { const g = by('gus'), r = by('remy'); put(-40, -40); S.edge({ x: 0, y: 0, z: 8 }); tp(g, 0, -4); tp(r, 2, -10); S.said.length = 0; let apart = 0, went = 99; const near = () => { went = Math.min(went, ...[g, r].map((q) => flat(q.obj.position, { x: 0, z: 8 }))); }; await step(16, null, near); await step(60, null, () => { near(); apart = Math.max(apart, flat(g.obj.position, r.obj.position)); }); out.pair = { on: !!S.pair, apart: r2(apart), went: r2(went) }; const p = r.obj.position; put(p.x + 5, p.z); P.crouched = false; G.on = false; S.pair && (S.pair.talk = 0); await step(14, null, () => { const q = r.obj.position; put(q.x + 7, q.z); }); out.words = S.said.filter((x) => x[0] === 'gus' || x[0] === 'remy').map((x) => x[1]);
      put(-40, -40); W.timeTo(2.9, 5); await step(0.5); S.edge({ x: 0, y: 0, z: 8 }); await step(40); out.late = G.members().map((q) => q.person.id).sort().join(); }
    // The next day: each says it once, until the morning after; and nobody does if somebody was hurt that night.
    { C.state.crept = 4; C.state.edge = { night: 4, at: [0, 8] }; W.timeTo(10, 5); const m = { index: 7, person: null }, o = { person: { id: 'odessa' } }; out.next = [S.day(o), S.day(o), !!S.day(m), S.day(m)]; W.timeTo(10, 6); out.dayAfter = S.day({ index: 9, person: null }); W.timeTo(10, 5); C.record('hurt', { whose: 'f3', place: 'town', at: [0, 0], seen: [] }); C.state.crimes.at(-1).t = 4 * 1440 + 60; out.blood = S.day({ index: 11, person: null }); }
    // Somebody who saw you creeping round their stall thinks of you when a thing is gone.
    clean(); { const crime = C.record('steal', { whose: 'amos', place: 'town', at: [40, 40], seen: [] }); (C.state.creeping ??= {}).amos = crime.t - 60; C.foundOut(crime); const other = C.record('steal', { whose: 'faye', place: 'town', at: [40, 40], seen: [] }); C.foundOut(other); out.blame = [!!crime.blame, !!other.blame]; } clean();`);
  if (c.error) console.log('  stealth check error:', c.error); const X = c.whistle || {}, Y = c.search || {}, F = c.found || {};
  check(c.whistled && c.one === 1 && X.steps === '120' && X.over != null && X.close > 0, `you whistle and are gone: the watch stop and listen, come and look, and give it up (${J(X)})`);
  check(Y.at2 === 2 && Y.steps === '230' && Y.over != null && !Y.errand, `something more, and they search; then they go back to their round (${J(Y)})`);
  check(F.f != null && /^1?24$|^014$|^14$|^124$|^0124$/.test(F.steps) && F.said?.[0] === 'gus' && /Marlowe\. What are you doing|down there/.test(F.said[1]) && F.light, `he finds you bent low, says his piece, and asks nothing about a light after it (${J(F)})`);
  check(c.day?.[0] === 0 && c.day[1] === 0, `by day a whistle turns heads and sends nobody (${J(c.day)})`);
  check(c.pair?.on && c.pair.apart < 4.6 && c.pair.went < 2.5 && c.words?.length >= 2 && /gus/.test(c.late) && /remy/.test(c.late), `somebody half seen and lost: the two on duty stay together until morning, and Gus stays out past three (${J(c.pair)}, ${J(c.words)}, ${c.late})`);
  check(/^“Somebody was creeping around last night/.test(c.next?.[0] || '') && c.next[1] === null && c.next[2] && c.next[3] === null && c.dayAfter === null && c.blood === null, `the next day each of them speaks of it once, and nobody does if there was blood (${J([c.next, c.dayAfter, c.blood])})`);
  check(c.blame?.[0] && !c.blame[1], `an owner who saw you creeping about their place thinks of you when something is gone (${J(c.blame)})`);

  // ---- Asleep, the lights, and the watch's own door ----
  const d = await run(`
    await fresh(2, 'house-0'); const od = by('odessa'), eli = by('eli'), B = W.area.creaks[0], H = B.y; P.crouched = true; put(B.x - 1, B.z, 0, H); await step(0.5); out.room = [W.dark.room, r2(P.lit), W.power.level]; S.said.length = 0;
    out.abed = [od.asleep, eli.asleep]; put(B.x, B.z, 0, H); await step(0.5); out.half = [od.asleep, S.of(od), S.said.map((x) => x.join(': '))]; await step(25); put(B.x + 1.2, B.z, 0, H); await step(1); out.settled = [od.asleep, W.dark.room]; put(B.x, B.z, 0, H); await step(0.5); out.again = [od.asleep, S.of(od)]; put(B.x + 1.2, B.z, 0, H); await step(1.2); put(B.x, B.z, 0, H); await step(0.3); put(2.7, 2.6, 0, H); P.crouched = true;
    out.up = await step(6, () => !od.asleep && W.dark.room === 1); put(2.7, 2.6, 0, 0); const back = await step(80, () => od.asleep); await step(4); out.back = [back, W.dark.room]; put(2.7, 2.6, 0, H);
    // A crash has them up at once.
    W.area.noise(P.pos, 16, null, 'crash'); out.crash = await step(5, () => !od.asleep && W.dark.room === 1);
    // The job: the rifle off her chest while she sleeps, going round the board.
    clean(); await fresh(2, 'house-0'); { const o2 = by('odessa'), r = W.area.dynamics.find((x) => x.id === 'hunting_rifle-2'), t = r.body.translation(); P.crouched = true; put(t.x + 0.75, t.z, Math.PI / 2, H); await step(1); P.pitch = -0.9; await step(0.3); const look = P.lookAtLoose(); if (look) P.takeIntoPack(look); await step(0.6); out.job = [look?.id, P.sheet.count('hunting_rifle') > 0, o2.asleep, S.of(o2)]; P.sheet.remove('hunting_rifle', 1); }
    // The visitor center's door, with a gun in your hand and somebody dead: they come together, round the side.
    await fresh(9); { G.on = true; P.sheet.add('revolver', 1); P.sheet.add('rounds', 6); P.draw(true, 'revolver'); put(-1.5, -37); await step(1); const ids = () => G.members().map((n) => n.person.id).sort().join(), before = ids(), camped = G.camped(), seen = (n) => W.area.lineOfSight([P.pos.x, P.pos.y + 0.7, P.pos.z], [n.obj.position.x, n.obj.position.y + 1.3, n.obj.position.z]);
      const k = C.record('kill', { whose: 'nobody-3', place: 'town', at: [2, -36], seen: [] }); C.prove(k); let first = null; const come = await step(30, () => ids() === 'gus,nola,remy', () => { P.sheet.health = P.sheet.maxHealth; if (!first && ids() !== before) first = G.members().filter((n) => !before.includes(n.person.id)).map((n) => [n.person.id, r2(n.obj.position.x), r2(n.obj.position.z), seen(n)]); }); out.door = { before, camped, come, first };
      P.holster(); put(-40, 0); out.away = G.camped(); G.reset(true); G.on = false; clean(); P.sheet.health = P.sheet.maxHealth; P.sheet.remove('revolver', 1); await fresh(12); }`);
  if (d.error) console.log('  stealth check error:', d.error); const Dr = d.door || {};
  check(d.room?.[0] === 0 && d.room[1] < 0.2 && d.abed?.[0] && d.abed[1], `with everybody in bed the lights are out, and it is dark in there (${J(d.room)})`);
  check(d.half?.[0] && d.half[1] === 0 && /odessa: “Eli\? Go to bed\.”/.test(d.half[2]?.join() || '') && d.settled?.[0] && d.again?.[0] && d.up != null, `one noise and she talks in her sleep; leave it a while and it is one noise again; two close together and she is up, and the light is on (${J([d.half, d.settled, d.again, d.up])})`);
  check(d.back?.[0] != null && d.back[1] === 0 && d.crash != null, `she goes back to bed and the light goes out; a crash has her up at once (${J([d.back, d.crash])})`);
  check(d.job?.[1] && d.job[2] && d.job[3] === 0, `you can take the rifle out of her bedroom while she sleeps (${J(d.job)})`);
  check(Dr.camped && Dr.come != null && Dr.first?.length === 2 && Dr.first.every((q) => !q[3] && Math.abs(q[1]) > 5.5) && !d.away, `wait at the visitor center's door with a gun and they come out together, round the side of it, where you can't see (${J(Dr)})`);
};

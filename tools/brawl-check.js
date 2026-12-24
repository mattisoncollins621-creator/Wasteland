// Phase 4, build 3 (D-133), played out in the page and judged in tools/smoke-test.mjs: people and what hangs over their
// heads; the pry bar (its rules, yours, the drifter's); how townsfolk fight, give up or run; those who never hit back; who
// watches and who joins in; walking into people; who cannot be killed; being knocked out; breath; a lantern in the left hand.
// The world is stepped by hand where only the townsfolk are in it.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms)));
  const W = __wl, P = W.player, hud = W.hud, T = W.THREE, B = W.bodies, { witness, clock, overboard, brawl } = W, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const r2 = (v) => Math.round(v * 100) / 100, menuWas = hud.menuOpen(), memoryWas = JSON.stringify(witness.state), packWas = JSON.stringify(P.sheet.toJSON()), rnd = Math.random, wieldWas = P.wield;
  const until = async (f, ms = 30000, step = 60) => { for (let t0 = performance.now(); performance.now() - t0 < ms;) { if (f()) return true; await new Promise((r) => setTimeout(r, step)); } return !!f(); };
  const me = (x, z, yaw = 0, pitch = 0) => { const y = W.area.floorAt(x, 0.5, z) + 0.95; P.body.setTranslation({ x, y, z }, true); P.pos.set(x, y, z); P.yaw = yaw; P.pitch = pitch; P.vy = 0; P.vel?.set(0, 0); P.knockV.set(0, 0, 0); P.step = null; };
  const put = (n, x, z, yaw = 0) => { const a = W.area, q = a.onNav(x, 0.1, z); if (n.spot && !n.spot.temp) n.spot.claimedBy = null; n.agent.teleport(q); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.obj.rotation.set(0, yaw, 0); n.yaw = yaw; n.spot = n.constructor.point(q, 'stand', yaw); n.state = 'act'; n.timer = 900; n.dest = null; n.leaving = false; n.play('Idle_Loop', { fade: 0 }); };
  const make = (i, x, z, o = {}) => { const a = W.area, n = new W.NPC(i, a, { at: [x, 0, z], ...o }); a.npcs.push(n); put(n, x, z, o.yaw || 0); n.obj.visible = true; return n; };
  const empty = async () => {
    if (P.dragging) P.letGo(); if (W.book.open) W.book.hide(); if (P.held) P.putDown(); W.body.fists = false; P.fistsUp = false; W.view(null); if (W.area.id !== 'town') { await W.go('town'); await wait(500); }
    const a = W.area; W.director.setEnabled(false); B.leave(); for (const n of [...a.npcs]) a.removeNpc(n);
    const m = W.save.memory; m.lying = {}; m.out = []; m.pockets = {}; m.dead = { named: [], fillers: [], byPlayer: [] }; m.knows = {}; m.said = {}; m.own = []; m.wet = {}; m.bumped = {}; m.mayDie = {}; W.director.dead = new Set(); B.reload(); witness.sync(a); a.setFillers(0, true);
    a.onDeath = (x) => { witness.death(x); if (x.drowned) B.lost(x); else B.died(x); }; overboard.attach(a); brawl.attach(a); a.fillerWant = 0; P.sheet.health = P.sheet.maxHealth; P.sheet.stamina = P.sheet.maxStamina; P.down = null; return a;
  };
  const DT = 1 / 30, step = (sec, each) => { for (let t = 0; t < sec; t += DT) { W.step(DT); brawl.tick(DT); overboard.tick(DT); if (each?.(t)) return t; } return sec; };
  const said = () => overboard.barks.log, D = W.director, named = (id, x, z, yaw) => { const p = D.byId[id]; return make(p.index, x, z, { person: p, yaw }); };
  const hero = (k = 1) => ({ sheet: P.sheet, fightRadius: P.fightRadius, fightPos: (o) => P.fightPos(o), k });
  // (Stepped by hand a minute takes a second or two: a line does not wait here for a message on the screen to be read.)
  const busyWas = overboard.barks.busy; overboard.barks.busy = null;
  try {
    if (hud.menuOpen()) hud.menu(false);
    let a = await empty(); W.setTime(12);

    // ---- 1. What hangs over people's heads ----
    out.stage = 'signs';
    const sign = a.swingers.find((s) => s.obj.name === 'sign_hang' && Math.abs(s.center.x + 6) < 0.3 && s.center.y < 2.1), banner = a.swingers.find((s) => /banner/.test(s.obj.name)); out.signs = {};
    W.view([-3, 1.8, -15], [-6, 1.4, -18], true);
    for (const how of ['dip', 'round', 'miss', 'run', 'carry']) {
      const n = make(3, -2.6, -18.1, { yaw: -Math.PI / 2 }); n.minds = how === 'run' ? 'miss' : how === 'carry' ? 'miss' : how; if (how === 'carry') n.setCarry(true); a.bumps = 0; let groans = 0; a.onGroan = () => groans++;
      const S = sign, R = { low: 9, side: 0, swung: 0, rub: 0, hand: 9, over: 99 }; S.kickedBy = null; const kick = S.kick.bind(S); S.kick = (...x) => { R.swung++; kick(...x); };
      if (how === 'run') { n.foe = P; me(-1, -14); n.state = 'flee'; n.calm = 9; n.target = new T.Vector3(-7.2, 0, -18.1); n.agent.maxSpeed = 4; n.agent.requestMoveTarget(a.onNav(-7.3, 0, -18.1)); n.runFrom = () => {}; } else n.sendTo(n.constructor.point(a.onNav(-7.4, 0, -18.1), 'stand', 0), how === 'carry' ? { carry: true, now: true } : {});
      const h = new T.Vector3(), w = new T.Vector3();
      R.sec = r2(step(how === 'run' ? 2.6 : 9, () => { n.headAt(h); const d = Math.abs(n.obj.position.x + 6); if (d < 0.35) { R.low = Math.min(R.low, h.y); R.side = Math.max(R.side, Math.abs(n.obj.position.z + 18.1)); } if (n.sore) { R.rub += DT; n.obj.updateMatrixWorld(true); if (n.sore.t > 0.6 && n.sore.t < n.sore.dur - 0.4) R.hand = Math.min(R.hand, n.reach?.bones?.at(-1).getWorldPosition(w).distanceTo(h) ?? 9); } return n.state === 'act' && n.obj.position.x < -6.9; }));
      for (const k of ['low', 'side', 'rub', 'hand']) R[k] = r2(R[k]); R.groans = groans; R.there = n.obj.position.x < -6.9; delete S.kick; out.signs[how] = R; a.removeNpc(n); step(4);
    }
    { const n = make(5, banner.center.x, banner.center.z - 2.2); n.minds = 'miss'; a.bumps = 0; let g = 0; a.onGroan = () => g++; const kick = banner.kick.bind(banner); let k = 0; banner.kick = (...x) => { k++; kick(...x); }; n.foe = P; me(banner.center.x, banner.center.z - 6); n.state = 'flee'; n.calm = 9; n.runFrom = () => {}; n.target = new T.Vector3(banner.center.x, 0, banner.center.z + 4); n.agent.maxSpeed = 4; n.agent.requestMoveTarget(a.onNav(banner.center.x, 0, banner.center.z + 4)); step(2.2); delete banner.kick; out.signs.banner = { swung: k, groans: g }; a.removeNpc(n); }
    { // (How often each happens, left to chance: two hundred walkers up to a sign that has no way round it in the test's head.)
      const N = { miss: 0, seen: 0 }; for (let i = 0; i < 300; i++) if (Math.random() < W.DUCK.miss[0]) N.miss++; else N.seen++; out.signs.odds = W.DUCK.miss.map(r2); }
    W.view(null);

    // ---- 2. The pry bar, by the rules ----
    out.stage = 'rules'; a = await empty();
    { const C = W.combat, WP = W.WEAPONS.pry_bar, mk = () => { const n = make(4, 3, -14); n.sheet.health = n.sheet.maxHealth; return n; }, hit = (n, at, o) => { const res = C.strike(P, n, at, () => 0.5, o); return res; };
      const n = mk(), fist = hit(n, C.ATTACKS.light).damage, bar = hit(n, WP.light).damage; n.guardUp = 1; me(3, -13, 0); n.yaw = 0; const bare = hit(n, WP.light), fistB = hit(n, C.ATTACKS.light); n.wields = 'pry_bar'; const steel = hit(n, WP.light); n.wields = null; n.guardUp = 0;
      const R = out.rules = { fist: r2(fist), bar: r2(bar), bare: r2(bare.damage), fistB: r2(fistB.damage), steel: r2(steel.damage), clash: steel.clash, bareClash: bare.clash };
      n.sheet.health = 3; const last = hit(n, WP.light); n.onStruck(last, P); R.last = { lethal: !!last.lethal, state: n.state }; step(1); const res = W.finish(P, n, WP.light); n.finished(res, P); R.finish = { lethal: res.lethal, state: n.state };
      const m = mk(); m.floored = { rise: false, t: 1, fall: 0.5, up: 'LayToIdle' }; m.state = 'hit'; m.timer = 2; m.sheet.health = 3; const g = hit(m, WP.light); m.onStruck(g, P); R.ground = { lethal: !!g.lethal, state: m.state };
      const f = mk(); f.floored = { rise: false, t: 1, fall: 0.5, up: 'LayToIdle' }; f.state = 'hit'; f.timer = 2; f.sheet.health = 3; const h = hit(f, C.ATTACKS.light); f.onStruck(h, P); R.fists = { lethal: !!h.lethal, state: f.state }; }

    // ---- 3. Yours: found, raised, swung, held across ----
    out.stage = 'yours'; a = await empty();
    { const Y = out.yours = {}, d = a.dynamics.find((x) => /^pry_bar/.test(x.id)); Y.pier = d ? { on: a.surfaceAt(d.body.translation().x, d.body.translation().z, 0), kind: d.mesh.name } : null; P.sheet.remove('pry_bar', P.sheet.count('pry_bar') || 0); P.wield = null; await wait(500);
      if (d) P.takeIntoPack(d); Y.has = P.hasBar; if (!P.hasBar) P.sheet.add('pry_bar', 1); await until(() => P.wield === 'pry_bar', 4000); Y.first = P.wield; Object.defineProperty(P, 'locked', { value: true, configurable: true });
      const key = (type) => dispatchEvent(new KeyboardEvent(type, { code: 'KeyF', bubbles: true })), tap = async () => { key('keydown'); await wait(60); key('keyup'); await wait(120); };
      me(3, -14); await tap(); Y.tap = P.wields; await tap(); Y.down = [W.body.fists, P.wields]; key('keydown'); await until(() => P.wield === null && W.body.fists, 2500); key('keyup'); await wait(80); Y.held = [W.body.fists, P.wields]; key('keydown'); await until(() => P.wield === 'pry_bar', 2500); key('keyup'); await wait(200); Y.again = P.wields;
      // Four swings at somebody: the bar's head is on them at the moment it is counted.
      const n = make(5, 3, -15.25); n.onStruck = () => {}; n.sheet.hurt = () => 9; Y.swings = {}; Math.random = () => 0.3;
      for (const side of ['head', 'right', 'left', 'body']) { me(3, -14); P.punchCool = 0; P.sheet.stamina = 100; P.lockOn(n); await wait(700); P.lockOn(n); const was = P.lastPunch; const ok = P.attack('light', side); let head = null; const tip = new T.Vector3();
        // (Held at the moment it lands, as the game holds it, only longer: this browser draws a few frames a second.)
        const imp = P.onImpact; P.onImpact = (...x) => { imp(...x); if (W.body.act) { W.body.act.t = W.body.act.peak; W.body.freeze = 9; } }; await until(() => P.lastPunch !== was, 3000, 5); P.onImpact = imp; await wait(200); if (W.body.barObj) W.body.barObj.localToWorld(tip.set(0, W.bar.BAR.head[0], W.bar.BAR.head[1])); const c = n.fightPos(new T.Vector3()); Y.swings[side] = { ok, side: P.lastPunch?.res?.side, hit: P.lastPunch?.res?.hit, off: r2(Math.hypot(tip.x - c.x, tip.z - c.z)), up: r2(tip.y - n.obj.position.y), hand: r2(W.body.barAt ? W.body.barAt.p.distanceTo(W.body.arm.r.hand.getWorldPosition(new T.Vector3())) : 9) }; W.body.freeze = 0; await wait(500); }
      Math.random = rnd; const cv = document.querySelector('canvas'); cv.dispatchEvent(new MouseEvent('mousedown', { button: 2, bubbles: true })); await wait(500); const G = W.body.goals, l = W.body.arm.l.hand.getWorldPosition(new T.Vector3()), r = W.body.arm.r.hand.getWorldPosition(new T.Vector3()); Y.guard = { up: P.guarding, apart: r2(l.distanceTo(r)), pose: G?.l?.hand }; dispatchEvent(new MouseEvent('mouseup', { button: 2 })); a.removeNpc(n);
      // Brought down on somebody lying out cold: it kills, and with fists it does nothing.
      const m = make(6, 3, -15); m.goDown(P); await wait(2500); const c = m.fightPos(new T.Vector3()); me(c.x, c.z + 0.95, 0, 0); P.unlock(); P.pitch = Math.atan2(c.y - (P.pos.y + P.eye), 0.95); P.punchCool = 0; P.sheet.stamina = 100; P.wield = null; P.attack('light'); await wait(500); Y.fistCold = m.state; P.wield = 'pry_bar'; P.pitch = Math.atan2(c.y - (P.pos.y + P.eye), 0.95); await wait(700); P.punchCool = 0; Y.cold = { ok: P.attack('heavy') }; await wait(900); Y.cold.state = m.state; Y.cold.last = !!P.lastPunch?.res?.finish; delete P.locked; W.raise(false); }

    // ---- 4. How a townsperson fights ----
    out.stage = 'fights'; a = await empty(); W.view([3, 2.2, -8.5], [3, 1, -14], true); P.sheet.hurt = () => 6;
    for (const bar of [false, true]) {
      const n = make(5, 3, -17); n.brave = true; n.sheet.skills.melee = 40; if (bar) { n.sheet.add('pry_bar', 1); n.takeUp('pry_bar'); } me(3, -14); n.startFight(P);
      const R = { sides: {}, combos: 0, runs: 0, min: 9, max: 0, foot: 0, tip: 9, hits: 0, circled: 0 }, was = new T.Vector3(), tip = new T.Vector3(); let inn = false, last = null, a0 = null; const strike0 = P.onStruck; P.onStruck = (res) => { if (res.hit) R.hits++; if (n.lastBlow !== res) { /* (told before it is kept) */ } };
      step(45, (t) => {
        P.sheet.health = P.sheet.maxHealth; const o = n.obj.position, d = Math.hypot(o.x - 3, o.z + 14); if (d < 1.6) inn = true; if (inn) { R.min = Math.min(R.min, d); R.max = Math.max(R.max, d); }
        if (n.blow && n.blow !== last) { last = n.blow; R.sides[n.blow.side] = (R.sides[n.blow.side] || 0) + 1; if (n.blow.combo) R.combos++; if (n.bout?.plan.length) R.runs++; }
        if (inn && n.stance && n.bout?.feet && n.stance.w > 0.98) { const s = n.stance.state(); if (s) for (const k of ['l', 'r']) if (!s[k].up) R.foot = Math.max(R.foot, s[k].off); }
        const an = Math.atan2(o.x - 3, o.z + 14); if (inn && a0 != null) R.circled += Math.abs(Math.atan2(Math.sin(an - a0), Math.cos(an - a0))); a0 = an;
        if (bar && n.blow?.done && !n.blow.counted && n.lastBlow?.hit) { n.blow.counted = true; n.obj.updateMatrixWorld(true); n.bar.localToWorld(tip.set(0, W.bar.BAR.head[0], W.bar.BAR.head[1])); R.tip = Math.min(R.tip, Math.hypot(tip.x - 3, tip.z + 14)); (R.tips ??= []).push(r2(Math.hypot(tip.x - 3, tip.z + 14))); }
      });
      P.onStruck = strike0; for (const k of ['min', 'max', 'foot', 'circled', 'tip']) R[k] = r2(R[k]); out[bar ? 'withBar' : 'withFists'] = R; a.removeNpc(n);
    }
    delete P.sheet.hurt;

    // ---- 5. Enough: hands up, or away; and it stays over ----
    out.stage = 'enough'; const E = out.enough = { yields: 0, runs: 0, hands: 9, after: [] };
    for (let i = 0; i < 10; i++) { a = i ? a : await empty(); const n = make(7, 3, -15.1); n.nerve = 0.55; n.brave = true; me(3, -14); n.startFight(P); step(0.4); n.sheet.health = n.sheet.maxHealth * 0.3; step(0.5, () => n.state !== 'fight'); if (n.state === 'yield') { E.yields++; step(1.2); n.obj.updateMatrixWorld(true); const g = (b) => n.obj.getObjectByName(b).getWorldPosition(new T.Vector3()); E.hands = Math.min(E.hands, r2(Math.min(g('hand_l').y, g('hand_r').y) - g('upperarm_r').y)); if (E.yields === 1) { me(3, -8); step(12); E.after.push(n.state); n.onStruck({ hit: true, damage: 2, stagger: 0.3, push: 0.2, attack: 'punch' }, P); step(1); E.after.push(n.state); } } else if (n.state === 'flee') E.runs++; a.removeNpc(n); }
    { const n = make(8, 3, -15.1); n.nerve = 0.4; n.brave = true; me(3, -14); P.sheet.add('pry_bar', 1); P.wield = 'pry_bar'; P.fistsUp = true; W.body.fists = true; n.startFight(P); step(0.4); n.sheet.health = n.sheet.maxHealth * 0.55; step(0.4, () => n.state !== 'fight'); E.outdone = n.state; a.removeNpc(n); W.raise(false); }

    // ---- 5b. The touch-up (D-135): what reaches lands, the side kept, swings across your view, arm's length, their own nerve ----
    out.stage = 'touch'; { const R = out.touch = { lands: 0, slips: 0 }, rnd = Math.random; a = await empty(); W.view(null);
      { const n = make(5, 3, -15.1); n.sheet.skills.melee = 0; for (let i = 0; i < 60; i++) { P.sheet.health = P.sheet.maxHealth; P.guarding = false; P.dodge = null; if (W.combat.strike(n, P, W.WEAPONS.fists.light, () => 0.999).hit) R.lands++; } a.removeNpc(n); }
      for (const [k, side] of [['duck', 'left'], ['back', 'head']]) { const n = make(5, 3, -15.1); me(3, -14); n.brave = true; n.sheet.attributes.agility = 9; n.startFight(P); step(0.5); n.blow = null; n.cool = 9; n.guardUp = 0; if (n.bout) { n.bout.swing = null; n.bout.plan.length = 0; }
        const h = new T.Vector3(), y0 = n.headAt(h).y, z0 = Math.hypot(n.obj.position.x - 3, n.obj.position.z + 14); let i = 0; Math.random = () => (i++ === 0 ? 0.99 : 0.001); n.onAttackComing(P, W.WEAPONS.pry_bar.light, 0.35, side); Math.random = rnd; if (n.slip) R.slips++; const r = { how: n.slip?.how, low: 0, gave: 0 };
        step(0.33, () => {}); r.dodged = !!W.combat.strike(P, n, W.WEAPONS.pry_bar.light, () => 0.5, { side }).dodged; step(0.1, () => { r.low = Math.max(r.low, r2(y0 - n.headAt(h).y)); r.gave = Math.max(r.gave, r2(Math.hypot(n.obj.position.x - 3, n.obj.position.z + 14) - z0)); }); R[k] = r; a.removeNpc(n); }
      // Your own side of it, from your own eyes.
      Object.defineProperty(P, 'locked', { value: true, configurable: true }); P.sheet.health = P.sheet.maxHealth; if (!P.hasBar) P.sheet.add('pry_bar', 1); P.wield = 'pry_bar'; W.raise(true);
      const n = make(5, 3, -15.15); n.sheet.health = 9999; const still = () => { n.agent.teleport({ x: 3, y: n.obj.position.y, z: -15.15 }); n.obj.position.set(3, n.obj.position.y, -15.15); n.state = 'hit'; n.timer = 99; n.floored = null; n.yaw = 0; }; me(3, -14); still(); step(0.6, still); P.lockOn(n);
      const ready = () => { P.punchCool = 0; P.blow = null; P.sheet.stamina = P.sheet.maxStamina; }; R.kept = []; P.aimBy(-2, 0); step(0.4, still); ready(); P.attack('light'); R.kept.push(P.blow?.dir); step(0.9, still); ready(); P.attack('light'); R.kept.push(P.blow?.dir); step(0.9, still);
      P.unlock(true); me(3, -9); step(0.2); ready(); P.attack('light'); R.kept.push(P.blow?.dir, P.side); step(0.9); P.lockOn(n); P.aimBy(0, -2); step(0.3); R.up = P.side; P.unlock(true);
      // (By the poses themselves: where the bar's head is on your screen, frame by frame at 30 a second, for somebody a step away.)
      R.cross = {}; for (const side of ['left', 'right']) { const c = R.cross[side] = { frames: 0, lo: 9, hi: -9, from: null, near: 9 }, dur = 0.85, peak = 0.35 / dur; for (let t = 0.35 * 0.45; t < 0.35 + 0.2; t += DT) { const S = W.swingPose(side, t / dur, peak, [0.02, -0.12, 0.85], { landed: t > 0.35, aim: side }), h = S.g.map((v, i) => v + S.d[i] * W.bar.BAR.head[0]), x = h[0] / Math.max(0.05, h[2]) / 1.42, y = h[1] / Math.max(0.05, h[2]) / 0.7; c.near = Math.min(c.near, r2(S.g[2])); if (Math.abs(x) < 1 && Math.abs(y) < 1) { c.frames++; c.from ??= r2(x); c.lo = Math.min(c.lo, x); c.hi = Math.max(c.hi, x); } } c.span = r2(c.hi - c.lo); c.lo = r2(c.lo); c.hi = r2(c.hi); }
      // Arm's length; over somebody on the ground; and on to the next.
      me(3, -12); P.lockHold = 0; P.lockOn(n); { const up = P.update.bind(P); P.update = () => {}; P.keys.add('KeyW'); for (let q = 0; q < 75; q++) { still(); up(DT); R.near = Math.min(R.near ?? 9, r2(Math.hypot(P.pos.x - 3, P.pos.z + 15.15))); } P.keys.delete('KeyW'); delete P.update; }
      { me(3, -14); n.state = 'fight'; n.foe = P; n.timer = 0; n.onStruck({ hit: true, damage: 1, floored: true, heavy: true, push: 0.2, stagger: 0.7, attack: 'heavy punch' }, P); step(1.1); R.flat = n.fightTall; me(n.obj.position.x + 0.05, n.obj.position.z + 1.2); P.lockHold = 0; P.lockOn(n); for (let q = 0; q < 20; q++) P.lockTick(DT); const y0 = P.yaw; let most = 0; const pass = P.pos.z; for (let q = 0; q < 30; q++) { P.pos.z = pass - q * 0.06; P.body.setTranslation(P.pos, true); P.lockTick(DT); most = Math.max(most, Math.abs(Math.atan2(Math.sin(P.yaw - y0), Math.cos(P.yaw - y0)))); } R.spun = r2(most); n.floored = null; P.unlock(true); }
      { me(3, -14); const m = make(6, 3.6, -16); m.brave = true; m.startFight(P); P.lockHold = 0; P.lockOn(n); n.state = 'down'; P.lockTick(DT); R.next = P.lock === m; W.body.fists = true; P.fistsUp = true; await wait(400); R.held = P.lock === m; { const q = document.getElementById('prompt'); R.prompt = q && q.style.display !== 'none' ? q.textContent : ''; } P.unlock(true); a.removeNpc(m); n.state = 'hit'; }
      a.removeNpc(n); W.raise(false); P.wield = null; delete P.locked;
      { const N = R.nerve = {}, one = make(9, 3, -15.1), two = make(9, 6, -15.1); N.same = one.nerve === two.nerve; a.removeNpc(two); const all = Array.from({ length: 40 }, (_, i) => { const q = make(i, 8, -10); const v = q.nerve; a.removeNpc(q); return v; }); N.spread = r2(Math.max(...all) - Math.min(...all));
        const go = (nerve, hp) => { const q = make(9, 3, -15.1); q.nerve = nerve; q.brave = true; me(3, -14); q.onStruck({ hit: true, damage: 2, stagger: 0.3, push: 0.2, attack: 'punch' }, P); q.sheet.health = q.sheet.maxHealth * hp; step(1.2); const s = q.state; a.removeNpc(q); return s === 'hit' || s === 'fight' ? 'fight' : s; }; a.removeNpc(one); N.few = go(0.05, 0.95); N.firm = go(0.95, 0.1); }
    }

    // ---- 6. The ones who never hit back ----
    out.stage = 'meek'; out.meek = {};
    for (const id of ['eli', 'faye', 'amos', 'odessa']) {
      a = await empty(); const n = named(id, 3, -15.05); me(3, -14); W.view([5, 1.7, -12.5], [3, 1.2, -15], true); const R = { states: [], fought: false }, hit = () => { const res = { hit: true, damage: 4, stagger: 0.34, push: 0.4, attack: 'punch', turn: 0 }; n.sheet.health -= 4; n.onStruck(res, P); };
      const see = () => { if (R.states.at(-1) !== n.state) R.states.push(n.state); if (n.state === 'fight') R.fought = true; };
      hit(); step(1.4, see); hit(); step(1.4, see); hit(); step(1.6, see); n.obj.updateMatrixWorld(true); const g = (b) => n.obj.getObjectByName(b).getWorldPosition(new T.Vector3()); if (n.state === 'take') R.hands = r2(Math.min(g('hand_l').y, g('hand_r').y) - g('Head').y); R.off = r2(Math.hypot(n.obj.position.x - 3, n.obj.position.z + 14)); step(9, see); R.said = said().filter((x) => x.who === id).map((x) => x.text); out.meek[id] = R; said().length = 0;
    }

    // ---- 7. Who watches, and who joins in ----
    out.stage = 'watch'; a = await empty(); { const c = 3; const n = make(9, 3, -15); n.brave = true; const L = []; for (let i = 0; i < 7; i++) { const m = make(20 + i, 3 + Math.sin(i * 0.9 + 0.6) * 9, -14 + Math.cos(i * 0.9 + 0.6) * 9, { yaw: i }); m.brave = i !== 2; L.push(m); }
      me(3, -14); W.view([3, 9, -4], [3, 0, -14], true); said().length = 0; const res = { hit: true, damage: 4, stagger: 0.34, push: 0.4, attack: 'punch', turn: 0 }; const joins = W.brawl.BRAWLS.joins; W.brawl.BRAWLS.joins = 1; const hurt = P.sheet.hurt; P.sheet.hurt = () => 1; const R = out.watch = { most: 0, against: 0, near: 99, far: 0 };
      n.onStruck(res, P); n.sheet.health = 9999;
      step(16, (t) => { n.sheet.health = 200; P.sheet.health = P.sheet.maxHealth; R.most = Math.max(R.most, brawl.lookers.length); R.against = Math.max(R.against, brawl.against().length); if (t > 9) for (const l of brawl.lookers) if (l.n.state === 'act') { const d = Math.hypot(l.n.obj.position.x - 3, l.n.obj.position.z + 14.5); R.near = Math.min(R.near, d); R.far = Math.max(R.far, d); } });
      delete P.sheet.hurt; void hurt; void c; R.near = r2(R.near); R.far = r2(R.far); R.helps = L.filter((m) => m.helps === n).length; R.said = said().map((x) => x.text); n.sheet.health = 0; n.goDown(P); for (const m of L) if (m.foe) m.settle(a); step(8); R.left = brawl.lookers.length; W.brawl.BRAWLS.joins = joins; R.odds = brawl.was?.joins ?? joins; }

    // ---- 8. Walking into people ----
    out.stage = 'bump'; a = await empty(); { const R = out.bump = {}; W.setTime(12); const run = (n, sp, fast) => { said().length = 0; me(3, -12.2); P.vel.set(0, -sp); P.running = fast; P.meantSpeed = sp; P.pos.z = n.obj.position.z + 0.7; brawl.tick(DT); P.vel.set(0, 0); P.running = false; P.meantSpeed = undefined; step(2.2); const s = said().map((x) => x.text); P.pos.z = -8; step(1.2); return s; };
      const o = named('odessa', 3, -14); R.odessa = [run(o, 3), run(o, 3), run(o, 3)]; a.removeNpc(o); const f = make(12, 3, -14); R.filler = [run(f, 3), run(f, 3), run(f, 3)]; a.removeNpc(f); const c = make(13, 3, -14); c.setCarry(true); step(0.2); R.carry = run(c, 5.4, true); R.dropped = !c.carried; a.removeNpc(c); const q = make(14, 3, -14); W.setTime(23); R.night = run(q, 3); W.setTime(12); a.removeNpc(q); const g = make(15, 3, -14); R.run = run(g, 5.4, true); a.removeNpc(g); }

    // ---- 9. Who cannot be killed ----
    out.stage = 'spared'; a = await empty(); { const R = out.spared = {}, C = W.combat; const n = named('lottie', 3, -15); n.sheet.health = 5; const res = C.shoot(P, n, C.GUNS.revolver, 'head', () => 0.5); n.onStruck(res, P); R.shot = [n.state, n.dead || false, res.lethal]; step(1); const k = W.finish(P, n, W.WEAPONS.pry_bar.heavy); n.finished(k, P); R.bar = [n.state, k.lethal, n.timer > 60]; a.removeNpc(n);
      const e = named('eli', 3, -15); e.sheet.health = 1; e.ignite(P, 'body'); e.sheet.health = 0; e.die(P); R.fire = [e.state, !!e.burning && !e.burning.out]; a.removeNpc(e);
      const j = named('junie', -7.5, 36); W.view([-13, 1.5, 40], [-6, -1, 33], true); me(-6.2, 36, Math.PI / 2); j.goDown(P); step(3); R.sea = !!j.rag?.inSea; step(45, () => j.state === 'swim'); R.under = [j.state, j.gone || false]; step(60, () => !j.swim); R.out = [j.state, r2(j.obj.position.y)]; a.removeNpc(j); W.view(null);
      W.mayDie('amos'); const m = named('amos', 3, -15); R.may = m.spared; m.sheet.health = 5; m.onStruck(C.shoot(P, m, C.GUNS.revolver, 'body', () => 0.5), P); R.mayDied = m.state; W.mayDie('amos', false); R.back = m.spared; a.removeNpc(m); W.save.memory.dead = { named: [], fillers: [], byPlayer: [] }; W.director.dead = new Set(); }

    // ---- 10. The drifter ----
    out.stage = 'drifter'; a = await empty(); { const R = out.drifter = {}, mk = (x, z, o = {}) => make(W.GUNMAN.look, x, z, { gunman: { loaded: 6, ...o } }); P.sheet.hurt = () => 0; W.view([5, 2, -8], [3, 1, -14], true);
      const n = mk(3, -16.2); me(3, -14); R.has = n.hasBar; n.alarm(P); step(1.2, () => n.state === 'fight'); R.close = [n.state, n.wields, n.gun.visible]; step(3); R.gunHid = !n.gun.visible && n.bar.visible; { const F = n.fist, w = new T.Vector3(), h = new T.Vector3(); R.fist = { on: !!F && F.mesh.visible && n.mesh.geometry === F.shape, tris: F?.was ? [F.shape.index.count / 3, F.was[0].index.count / 3] : null, off: F ? r2(n.bar.getWorldPosition(w).distanceTo(n.obj.getObjectByName('hand_r').getWorldPosition(h))) : null }; } me(3, -4); step(5, () => n.state === 'gun'); R.away = [n.state, n.wields]; n.gunman.loaded = 0; me(3, r2(n.obj.position.z) + 6); step(1.5, () => n.state === 'fight'); R.empty = [n.state, n.wields];
      said().length = 0; n.sheet.health = n.sheet.maxHealth * 0.3; step(0.3, () => n.state === 'flee'); R.nerve = n.state; step(1); R.said = said().map((x) => x.text); n.sheet.health = n.sheet.maxHealth; n.state = 'fight'; n.takeUp('pry_bar'); n.sheet.health = 0; const loose = a.dynamics.length; n.goDown(P); step(2.5); R.dropped = a.dynamics.some((d) => /^pry_bar/.test(d.id) && d.dropped); R.empty2 = n.sheet.count('pry_bar'); R.open = !n.fist?.mesh.visible && n.mesh.geometry !== n.fist?.shape; void loose;
      const L = B.loot(n).items.map((x) => x.key); R.loot = L.filter((k) => /revolver|rounds/.test(k)).join(); n.timer = 0.05; step(6, () => n.state !== 'down'); R.woke = [n.state, n.sheet.count('pry_bar')]; a.removeNpc(n);
      const g = mk(3, -16.2, { armed: false }); me(3, -14); g.alarm(P); step(0.5); R.noGun = [g.state, g.wields, g.gun.visible]; a.removeNpc(g); delete P.sheet.hurt; }

    // ---- 10b. Townsfolk on the new bodies (phase 5 puts everybody on them; Matt, Dec 24) ----
    out.stage = 'newer'; a = await empty(); { const R = out.newer = [], back = W.newBodies(), goreWas = W.gore.on; W.gore.on = true; P.sheet.hurt = () => 0; W.view([5, 1.7, -13], [3, 1.2, -15], true);
      try { for (const [i, part] of [[2, 'rightArm'], [3, 'leftArm'], [9, 'leftLeg']]) {
        const n = make(i, 3, -15.2), r = { base: !!n.look?.base, part }; await W.painted(); me(3, -14); n.sheet.health = n.sheet.maxHealth; n.brave = true; n.startFight(P); step(0.5); r.fists = !!n.fist?.mesh.visible && n.mesh.geometry === n.fist.shape;
        n.sheet.add('pry_bar', 1); n.takeUp('pry_bar'); n.cool = 3; step(0.6); r.bar = r2(n.bar.getWorldPosition(new T.Vector3()).distanceTo(n.obj.getObjectByName('hand_r').getWorldPosition(new T.Vector3())));
        const q = W.gore.sever(n, part, { x: 0, y: 0, z: -1 }, a), paint = []; q?.mesh.traverse((o) => { if (o.material?.userData?.canvas) paint.push(o.material.userData.canvas); }); r.off = !!q; r.empty = !n.wields; r.own = part === 'leftLeg' || n.mesh.geometry !== n.fist.shape;
        const c = n.mesh.material.userData.canvas; a.removeNpc(n); r.kept = paint.length > 0 && paint.every((x) => x === c && !x.dead && x.ready); if (q) a.removeLoose(q); R.push(r); } }
      finally { back(); W.gore.on = goreWas; delete P.sheet.hurt; W.gore.clear(); } }

    // ---- 11. Knocked out, and robbed ----
    out.stage = 'dark'; { const R = out.dark = {}; a = await empty(); W.view(null); W.setTime(10); clock.held = null; const by = make(W.GUNMAN.look, 3, -15.2, { gunman: { loaded: 6 } }); me(3, -14, 0.4); P.sheet.money = 31; R.drWas = { ...W.drifter }; witness.state.drifter = W.drifter; Object.assign(W.drifter, { dead: false, place: 'town', health: null, loaded: 6, took: 0 }); const t0 = clock.total, at = [P.pos.x, P.pos.z]; by.toBar(P); P.sheet.health = 0; P.onHurt({ hit: true, damage: 20, weapon: 'pry_bar', attack: 'pry bar', push: 0.3, stagger: 0.4 }, by);
      await until(() => W.blackOut.last?.lost != null && !P.gone, 20000); const L = W.blackOut.last || {}; R.lost = L.lost; R.left = P.sheet.money; R.mins = Math.round(clock.total - t0); R.health = r2(P.sheet.health / P.sheet.maxHealth); R.moved = r2(Math.hypot(P.pos.x - at[0], P.pos.z - at[1])); R.took = witness.state.drifter.took; const d = W.area.npcs.find((n) => n.gunman); R.onHim = d ? d.sheet.money : null; W.blackOut.last = null;
      a = await empty(); const n = make(6, 3, -15.1); me(3, -14); P.sheet.money = 30; P.sheet.health = 0; W.wakeAt = () => ({ area: 'town', pos: [0.5, 0.1, -21], yaw: 1, mins: 120 }); const t1 = clock.total; P.onHurt({ hit: true, damage: 9, attack: 'punch' }, n); await until(() => W.blackOut.last?.lost != null && !P.gone, 20000); W.wakeAt = null; R.fists = { lost: W.blackOut.last?.lost, said: W.blackOut.last?.said, mins: Math.round(clock.total - t1), at: [r2(P.pos.x), r2(P.pos.z)], money: P.sheet.money }; W.blackOut.last = null; for (const k of Object.keys(W.drifter)) delete W.drifter[k]; Object.assign(W.drifter, R.drWas); W.drifter.took = 0; }

    // ---- 12. Breath, and a lantern in the left hand ----
    out.stage = 'breath'; a = await empty(); { const R = out.breath = {}, S = P.sheet; Object.defineProperty(P, 'locked', { value: true, configurable: true }); S.health = S.maxHealth; S.limbs = Object.fromEntries(Object.keys(S.limbs).map((k) => [k, 1])); W.raise(false);
      // (Your own legs, stepped by hand round the square: how long a run lasts, at 5 Endurance.)
      S.attributes.endurance = 5; S.stamina = S.maxStamina; const keys = P.keys, up = P.update.bind(P); P.update = () => {}; keys.add('KeyW'); keys.add('ShiftLeft'); let t = 0; me(0, -4, 0); for (; t < 60 && !P.puffed; t += DT) { if (P.pos.z < -20) me(0, -4, 0); up(DT); } R.run = r2(t); let ran = 0; for (let i = 0; i < 20; i++) { up(DT); if (P.running) ran++; } R.after = ran; let back = 0; keys.clear(); for (; back < 20 && P.sheet.fresh < W.BREATH.again; back += DT) up(DT); R.back = r2(back); up(DT);
      S.stamina = 100; me(0, -10); for (let i = 0; i < 10; i++) up(DT); const s0 = S.stamina; keys.add('Space'); up(DT); keys.clear(); R.jump = r2(s0 - S.stamina); R.up = P.vy > 0 || !P.grounded; for (let i = 0; i < 60; i++) up(DT); S.stamina = 3; keys.add('Space'); up(DT); R.tired = P.grounded; keys.clear(); for (let i = 0; i < 30; i++) up(DT);
      const n = make(16, 0, -11.2); n.goDown(P); step(2.5); me(0, -10.2, 0); S.stamina = 100; P.drag(n); const d0 = S.stamina; keys.add('KeyS'); for (let i = 0; i < 90; i++) { up(DT); W.step(DT); } R.drag = r2(d0 - S.stamina); R.dragging = P.dragging === n; keys.clear(); P.letGo(); P.update = up; delete P.update; a.removeNpc(n); S.stamina = 100; }
    out.stage = 'lantern'; { const R = out.lantern = {}; me(3, -14, 0, 0); await wait(400); P.sheet.add('lantern', 1); R.took = P.holdFromPack('lantern'); await wait(500); R.right = W.body.goals?.r && !W.body.goals?.l ? true : !!W.body.goals?.r; const cam = new T.Vector3(); P.wield = 'pry_bar'; if (!P.hasBar) P.sheet.add('pry_bar', 1); W.raise(true); await wait(700); R.left = P.leftHeld; R.can = P.canFight; R.wields = P.wields; const hold = P.held?.mesh.userData.hold, w = new T.Vector3().fromArray(hold?.at || [0, 0, 0]); P.held?.mesh.updateMatrixWorld(true); P.held?.mesh.localToWorld(w); R.hand = r2(W.body.arm.l.hand.getWorldPosition(cam).distanceTo(w)); R.side = r2((w.x - P.pos.x) * Math.cos(P.yaw)); P.punchCool = 0; P.sheet.stamina = 100; const cv = document.querySelector('canvas'); cv.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); await wait(120); R.swung = W.body.act?.bar === true; dispatchEvent(new MouseEvent('mouseup', { button: 0 })); await wait(800); R.kept = !!P.held && P.leftHeld; W.raise(false); await wait(300); R.back = !P.leftHeld && !!P.held; P.putDown(); delete P.locked; }

    // ---- 13. The sounds of build 3, and how somebody hurt is heard (D-135) ----
    out.stage = 'sounds'; { const snd = W.sound; snd.on = true; W.warmSound(); const K = ['painMan', 'painWoman', 'hurtMan', 'hurtWoman', 'downMan', 'downWoman', 'groanMan', 'groanWoman', 'barHit', 'barBlock', 'barSwing', 'barDrop'], has = (k) => snd.takes(k).some((t) => t.ready && t.used); await until(() => K.every(has), 15000); out.sounds = K.filter(has).join(' ');
      // (A light blow, a heavy one, the bar, and one that puts them out: which recording is heard of each, for a man and for a woman.)
      a = await empty(); me(3, -14, 0, 0); const V = out.voices = {}; for (const index of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]) { const n = make(index, 3, -15.4), who = n.walk === 'Walk_F_Loop' ? 'Woman' : 'Man'; if (V[who]) { a.removeNpc(n); continue; }
        const heard = (res) => { for (let q = 0; q < 14; q++) { n.criedAt = -9; const from = snd.count || 0; a.onHit(n, { hit: true, damage: 6, ...res }, P); const got = snd.log.slice(-((snd.count || 0) - from) || snd.log.length).filter((k) => /Man$|Woman$/.test(k)); if ((snd.count || 0) > from && got.length) return got[0]; } return ''; };
        V[who] = [heard({ attack: 'punch' }), heard({ attack: 'heavy punch', heavy: true }), heard({ attack: 'pry bar', weapon: 'pry_bar' })]; const hp = n.sheet.health; n.sheet.health = 0; V[who].push(heard({ attack: 'punch', down: true })); n.sheet.health = hp; a.removeNpc(n); } }
    out.stage = 'done';
  } catch (e) { out.error = `${out.stage}: ${String(e && e.stack || e).slice(0, 700)}`; }
  try {
    overboard.barks.busy = busyWas; Math.random = rnd; delete P.locked; delete P.sheet.hurt; if (Object.hasOwn(P, 'update')) delete P.update; W.wakeAt = null; W.view(null); P.keys.clear(); if (P.dragging) P.letGo(); if (P.held) P.putDown(); if (W.book.open) W.book.hide(); W.body.fists = false; P.fistsUp = false; P.leftHeld = false; P.puffed = false;
    B.forget(); await W.go('pub'); await W.go('town');
    const m = JSON.parse(memoryWas); for (const k of Object.keys(witness.state)) delete witness.state[k]; Object.assign(witness.state, m); W.director.dead = new Set(witness.state.dead.named);
    B.reload(); P.sheet = W.Character.fromJSON(JSON.parse(packWas)); P.wield = wieldWas; W.fire.clear?.(); W.gore.clear();
    W.setTime(9); W.director.setEnabled(true); W.director.resync(); W.area.populate(W.settings.characters);
    me(0.5, -21, Math.PI, 0); await wait(400);
    hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e && e.stack || e).slice(0, 400); }
  return out;
})()

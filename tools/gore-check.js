// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): D-081.
// The glow on things worth picking up, the gun staying in the hand, arms as a place a round can land, limbs put out
// of use by a shot, and blood: drops, marks, pools, and what a killing round takes off. Returns what it found.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { if (fn()) return true; await raf(); } return !!fn(); };
  const frames = async (n) => { for (let i = 0; i < n; i++) await raf(); };
  const T = __wl.THREE, V = T.Vector3, { GUNS, shoot, shotChance, GORE, GLOW, gore, witness } = __wl, { partAt, strike, ATTACKS } = __wl.combat, C = __wl.Character;
  const out = {}, dice = Math.random, menuWas = __wl.hud.menuOpen(), soundWas = __wl.sound.on, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
  const memoryWas = JSON.stringify(witness.state), packWas = JSON.stringify(__wl.player.sheet.toJSON()), gunWas = __wl.player.gun.loaded, severWas = { ...GORE.sever }, burstWas = [...GORE.head.burst], goreWas = gore.on;
  __wl.hud.menu(false); __wl.view(null); __wl.sound.on = false;
  try {
    // ---- 1. The sums, with no bodies ----
    const mk = () => ({ sheet: new C({ skills: { guns: 40 } }), fightPos: (o) => o.set(0, 1, 0) }), R = GUNS.revolver, mid = () => 0.5;
    out.parts = { chest: partAt(1.2, 1.75, 0), right: partAt(1.2, 1.75, 0.25), left: partAt(1.2, 1.75, -0.25), head: partAt(1.7, 1.75, 0.25), rightLeg: partAt(0.4, 1.75, 0.1), leftLeg: partAt(0.4, 1.75, -0.1), shoulder: partAt(1.2, 1.75, 0.1), noSide: partAt(1.2, 1.75) };
    { const a = mk(), t = mk(), leg = shoot(a, t, R, 'leftLeg', mid), free = mk(), aimWas = shotChance(free, mk(), 10), shakeWas = free.sheet.aimShake; const arm = shoot(a, free, R, 'rightArm', mid);
      out.limbs = { legHurt: t.sheet.isHurt('leftLeg'), pace: t.sheet.moveFactor, jump: t.sheet.canJump, gore: leg.gore, part: leg.part, armHurt: free.sheet.isHurt('rightArm'), aim: r2(aimWas - shotChance(free, mk(), 10)), shake: r3(free.sheet.aimShake - shakeWas), armPart: arm.part,
        left: r2(t.sheet.limbs.leftLeg), minutes: Math.round((0.35 - t.sheet.limbs.leftLeg) / 0.02) }; }
    { const hit = () => 0.5, A = new C({ attributes: { strength: 6 }, skills: { melee: 40 } });
      out.blows = { heavy: strike(A, new C({}), ATTACKS.heavy, hit).gore, light: strike(A, new C({}), ATTACKS.punch, hit).gore, bite: strike(A, new C({}), ATTACKS.bite, hit).gore, gun: R.gore }; }

    // ---- the stage: five townsfolk and you on the open street, at noon ----
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(7, true); __wl.setTime(12); await until(() => __wl.senseLight.now === 1, 6000);
    const a = __wl.area, P = __wl.player, B = __wl.body, folk = a.npcs.filter((m) => !m.gunman).slice(0, 7), [n, n1, n2, n3, n4, n5, n6] = folk, X = 0.5, Z = -6;
    const stand = (m, x, z, yaw) => { m.update = () => { m.mixer.update(1 / 60); }; m.state = 'act'; m.spot = null; m.timer = 99; m.foe = null; m.saw = null; m.knows = null; m.aware = 0; m.wrongedAt = 0; m.sheet.health = m.sheet.maxHealth; m.untouchable = false;
      m.agent.teleport({ x, y: 0, z }); m.agent.resetMoveTarget(); m.obj.position.set(x, 0, z); m.yaw = yaw; m.obj.rotation.y = yaw; m.body.setEnabled(true); m.body.setTranslation({ x, y: 0.975, z }, true); m.play('Idle_Loop', { fade: 0 }); };
    const real = new Map(folk.map((m) => [m, m.update.bind(m)]));
    const me = (x, z, yaw = 0) => { P.pos.set(x, 0.95, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = 0; P.knockV.set(0, 0, 0); P.speed = 0; P.running = false; P.syncCamera(); };
    const park = () => folk.forEach((m, i) => stand(m, 38 + i * 1.5, 30, 0));
    P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1); P.crouch(false); P.holster(); B.fists = false; P.unlock(); park();

    // ---- 2. The glow on what is worth picking up ----
    // (Its own revolver and box, on the street: the ones by the pub door may have been picked up already.)
    const glow = {}, GX = X + 1.2, GZ = 8, gunThing = a.thing('revolver-glowtest', 'revolver', [GX, 0.3, GZ]), boxThing = a.thing('ammo_box-glowtest', 'ammo_box', [GX - 0.4, 0.3, GZ + 0.3]);
    for (const d of a.dynamics) { const t = d.body.translation(); if (d !== gunThing && d !== boxThing && Math.hypot(t.x - GX, t.z - GZ) < 14 && /^(revolver|ammo_box)/.test(d.id)) d.body.setTranslation({ x: 34, y: 1, z: 36 }, true); }
    me(GX, GZ + 12); await until(() => gunThing.body.isSleeping() || Math.abs(gunThing.body.linvel().y) < 0.01 && gunThing.body.translation().y < 0.2, 3000);
    {
      const gt = gunThing.body.translation(), shown = (d) => !!d.glow?.visible, width = (d) => r2(d.glow?.children[0].scale.x || 0);
      const mug = a.thing('mug-glowtest', 'mug', [gt.x + 0.5, 0.3, gt.z + 0.4]);
      me(gt.x, gt.z + 3); await frames(14); glow.near = { gun: shown(gunThing), box: shown(boxThing), mug: shown(mug), width: width(gunThing), full: r2(gunThing.glowW) };
      // (no beam: the whole of it is within arm's reach of the ground)
      { const g = gunThing.glow, pool = g.children[0], spark = g.children[1], low = gt.y - a.floorAt(gt.x, gt.y, gt.z); glow.height = r2(low + spark.position.y + spark.scale.y / 2); glow.flat = r2(low + pool.position.y); glow.additive = pool.material.blending === T.AdditiveBlending; }
      { const m0 = gunThing.glow.children[0].material; let lo = 9, hi = 0; const t0 = performance.now(); while (performance.now() - t0 < 2200) { await raf(); lo = Math.min(lo, m0.opacity); hi = Math.max(hi, m0.opacity); } glow.breathes = [r2(lo), r2(hi)]; }
      me(gt.x, gt.z + 7.5); await frames(14); glow.fading = { gun: shown(gunThing), width: width(gunThing) };
      me(gt.x, gt.z + 12); await frames(14); glow.far = { gun: shown(gunThing), box: shown(boxThing) };
      glow.box = { parts: boxThing.mesh.children?.length || 0, group: !!boxThing.mesh.isGroup }; { let shiny = false; gunThing.mesh.traverse((o) => { if (o.material?.specular && o.material.shininess > 20) shiny = true; }); glow.shiny = shiny; }
      // Taken while it glows, from beside it, as a player takes it. (D-084: this froze the game for good. No test had
      // ever taken a thing from near enough for it to be glowing.)
      { let errors = 0; const onErr = () => { errors++; }; addEventListener('error', onErr);
        me(gt.x, gt.z + 1.2); await frames(14); const had = P.sheet.count('rounds'), drawsWas = window.__T?.draws; if (window.__T) __T.draws = 1; const f0 = __wl.renderer.info.render.frame;      // (every frame drawn here: the freeze it looks for was in the drawing)
        glow.take = { glowing: shown(boxThing) && shown(gunThing), took: P.takeIntoPack(boxThing) };
        await frames(12); glow.take.rounds = P.sheet.count('rounds') - had; if (glow.take.rounds > 0) P.sheet.remove('rounds', glow.take.rounds);
        // And a thing cleared away while it is in your hands (the oldest severed part is, when a seventh falls).
        glow.take.inHands = !!P.pickUp(gunThing); await frames(4); a.removeLoose(gunThing); await frames(12);
        glow.take.handsEmpty = !P.held; glow.take.drawn = __wl.renderer.info.render.frame - f0; if (window.__T) __T.draws = drawsWas; glow.take.errors = errors; glow.take.lightLeft = !!(boxThing.glow || gunThing.glow);
        removeEventListener('error', onErr); }
      a.removeLoose(mug); glow.most = GLOW.most;
    }
    out.glow = glow;

    // ---- 3. The gun stays in the hand ----
    { me(X, 14, 0); await frames(3); if (!P.sheet.count('revolver')) P.sheet.add('revolver'); P.sheet.add('rounds', 30); P.gun.loaded = 6; P.draw(true); await wait(700);
      let hand = null; B.person.obj.traverse((o) => { if (o.isBone && o.name === 'hand_r') hand = o; });
      const gap = () => hand.getWorldPosition(new V()).distanceTo(new V().setFromMatrixPosition(B.gunObj.matrix));
      const sample = async (ms, keys) => { for (const k of keys) P.keys.add(k); let max = 0, min = 9; const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { await raf(); const d = gap(); max = Math.max(max, d); min = Math.min(min, d); } for (const k of keys) P.keys.delete(k); return [r3(min), r3(max)]; };
      const held = { still: await sample(400, []), walk: await sample(1200, ['KeyW']), run: await sample(1000, ['KeyW', 'ShiftLeft']), strafe: await sample(800, ['KeyD']) }; P.pitch = 0.5; held.up = await sample(900, ['KeyW']); P.pitch = 0;
      held.shown = !!B.gunObj.visible; out.held = held; }

    // ---- 4. Blood ----
    for (const d of a.dynamics) { const t = d.body.translation(); if (Math.abs(t.x - X) < 4 && t.z > Z - 6 && t.z < Z + 10 && !/revolver|ammo/.test(d.id)) d.body.setTranslation({ x: 32, y: 1, z: 33 }, true); }
    gore.clear(); gore.on = true; GORE.sever.head = 0; GORE.sever.limb = 0; GORE.sever.living = 0;
    const aimAt = (m, h, side = 0) => { const c = m.obj.position, cam = P.camera.position, dx = c.x + side - cam.x, dz = c.z - cam.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(c.y + h - cam.y, Math.hypot(dx, dz)); P.syncCamera(); };
    const fireAt = async (m, h, side = 0) => { P.gun.cool = 0; P.gun.reloading = 0; P.gun.loaded = 6; P.kick.pitch = 0; P.kick.vp = 0; aimAt(m, h, side); Math.random = () => 0; const r = P.fire(); Math.random = dice; await raf(); return r; };
    const bone = (m, name) => { let b = null; m.obj.traverse((o) => { if (o.isBone && o.name === name) b = o; }); return b; };
    const lying = () => a.dynamics.filter((d) => d.gore);
    const blood = {};
    // a leg: drops, a puff, marks where they land; a limp
    stand(n, X, Z, 0); me(X, Z + 4, 0); await frames(3);
    { const m = await fireAt(n, 0.45, 0.08); blood.leg = { part: m?.part, flying: gore.flying, hurt: n.sheet.hurtLegs, pace: n.sheet.moveFactor, alive: n.sheet.alive };
      await until(() => gore.flying === 0, 4000); blood.leg.marks = gore.marks; blood.leg.landed = gore.flying === 0;
      const S = gore.stains.filter((s) => s && !s.wall); blood.leg.near = S.every((s) => Math.hypot(s.x - X, s.z - Z) < 4.5); blood.leg.onGround = S.every((s) => Math.abs(s.y - a.floorAt(s.x, 0.3, s.z)) < 0.05);
      blood.leg.wounds = n._wounds?.length || 0; blood.leg.onBone = !!n._wounds?.every((w) => w.parent?.isBone); blood.leg.streaks = S.filter((s) => s.cell === 1).length;
      // (let go, they run from you: leaning onto the hurt leg at each step, at three quarters of the pace)
      n.update = real.get(n); let lean = 0, moved = 0; const p0 = n.obj.position.clone(); await until(() => { lean = Math.max(lean, Math.abs(n.obj.rotation.z)); moved = n.obj.position.distanceTo(p0); return moved > 2.5; }, 6000);
      blood.limp = { lean: r2(lean), moved: r2(moved), state: n.state }; stand(n, 38, 34, 0); }
    // an arm
    stand(n1, X, Z, 0); me(X, Z + 4, 0); await frames(3);
    { const m = await fireAt(n1, 1.15, -0.24); blood.arm = { who: m?.who === n1, part: m?.part, hurt: n1.sheet.hurtArms, alive: n1.sheet.alive }; stand(n1, X, Z, 0); await frames(2); }
    // a killing round with the odds at nothing: a pool, and nothing comes off
    // (Since D-119 the body goes limp, and the pool spreads under it where it comes to rest.)
    n1.sheet.health = 3; { const m = await fireAt(n1, 1.62 * n1.scale); await until(() => n1.rag && !n1.rag.active, 15000); await frames(3); const pool = gore.stains.slice(0, GORE.pools).find(Boolean);
      blood.kill = { who: m?.who === n1, part: m?.part, down: !!m?.res?.down, state: n1.state, off: !!n1.severed, head: n1.headMesh?.visible !== false, lying: lying().length, pool: !!pool, growsTo: r2(pool?.R || 0), from: r2(pool?.r || 0) };
      await wait(1200); blood.kill.grew = r2(gore.stains.slice(0, GORE.pools).find(Boolean)?.r || 0); }
    // with the odds certain: the head, an arm, a leg
    GORE.sever.head = 9; GORE.sever.limb = 9;
    stand(n2, X + 2, Z, 0); me(X + 2, Z + 4, 0); await frames(3); n2.sheet.health = 3;
    // A killing round to the head (D-090): the head does not come off whole. From close to it bursts (forced here):
    // gone, the neck a raw end, bits of it in the air and then lying about, none of it a loose thing or in the save.
    { GORE.head.burst = [1, 1]; const lay0 = lying().length, m = await fireAt(n2, 1.62 * n2.scale); await frames(2);
      blood.head = { part: m?.part, off: !!n2.severed?.head, hidden: n2.headMesh?.visible === false, burst: !!n2.burst, flying: gore.bitsFlying, loose: lying().length - lay0, stump: !!bone(n2, 'Head')?.children.some((c) => c.userData.stump), saved: a.dynamicState().some((s) => /^head/.test(s.id)) };
      await wait(1500); await until(() => gore.bitsFlying === 0, 8000);
      blood.head.bits = gore.bits; blood.head.stillFlying = gore.bitsFlying; }
    stand(n3, X - 2, Z, 0); me(X - 2, Z + 4, 0); await frames(3); n3.sheet.health = 3;
    { const m = await fireAt(n3, 1.15, -0.24), side = /left/.test(m?.part || '') ? 'l' : 'r'; await frames(2); const piece = lying().find((d) => /^arm/.test(d.id));
      blood.armOff = { part: m?.part, off: !!n3.severed?.[m?.part], bone: bone(n3, 'lowerarm_' + side)?.scale.x, verts: piece?.mesh.children[0]?.geometry.attributes.position.count || 0, stump: !!bone(n3, 'upperarm_' + side)?.children.some((c) => c.userData.stump) };
      await wait(600); blood.armOff.boneAfter = bone(n3, 'lowerarm_' + side)?.scale.x; }
    stand(n4, X - 2, Z - 3, 0); me(X - 2, Z + 1, 0); await frames(3); n4.sheet.health = 3;
    { const m = await fireAt(n4, 0.45, 0.08), side = /left/.test(m?.part || '') ? 'l' : 'r'; await frames(2); const piece = lying().find((d) => /^leg/.test(d.id));
      blood.legOff = { part: m?.part, off: !!n4.severed?.[m?.part], bone: bone(n4, 'calf_' + side)?.scale.x, verts: piece?.mesh.children[0]?.geometry.attributes.position.count || 0 }; }
    // ---- D-086: the wall behind a wound, limbs off the living, and a body that comes apart ----
    { // (the real ray first: it finds the ground under you, and a housefront along the street)
      const down = a.wallAt({ x: X, y: 1, z: Z }, { x: 0, y: -1, z: 0 }, 3), side = a.wallAt({ x: 0, y: 1.3, z: 0 }, { x: 1, y: 0, z: 0 }, 40);
      const w0 = gore.wall, m0 = gore.wallMarks; gore.wall = (from, d) => ({ point: { x: from.x + d.x, y: from.y + d.y, z: from.z + d.z }, normal: { x: -d.x, y: 0, z: -d.z }, dist: 1 });
      Math.random = () => 0.5; const made = gore.spray({ x: X, y: 1.2, z: Z }, { x: 0, z: -1 }, 1); Math.random = dice; gore.wall = w0;
      const W = gore.stains.filter((s) => s?.wall);
      blood.wall = { ground: r2(down?.normal.y ?? 0), front: side ? r2(Math.abs(side.normal.y)) : null, frontAt: side ? r2(side.dist) : null, made, counted: gore.wallMarks - m0, upright: W.length > 0 && W.every((s) => Math.abs(new V(0, 0, 1).applyQuaternion(s.q).y) < 0.3), real: typeof w0 === 'function' }; }
    const aimP = (v) => { const cam = P.camera.position, dx = v.x - cam.x, dz = v.z - cam.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(v.y - cam.y, Math.hypot(dx, dz)); P.syncCamera(); };
    const fireP = async (v) => { P.gun.cool = 0; P.gun.reloading = 0; P.gun.loaded = 6; P.kick.pitch = 0; P.kick.vp = 0; aimP(v); Math.random = () => 0; const r = P.fire(); Math.random = dice; await raf(); return r; };
    const wpos = (m, name) => bone(m, name).getWorldPosition(new V()), midOf = (m, a1, b1) => wpos(m, a1).add(wpos(m, b1)).multiplyScalar(0.5);
    GORE.sever.living = 9;
    // a leg off someone alive: they go down where they are, bleed, and do not get up
    stand(n5, X + 4, Z, 0); me(X + 4, Z + 4, 0); await frames(3);
    { const m = await fireAt(n5, 0.45, 0.08); n5.update = real.get(n5); await frames(3);
      blood.maimLeg = { part: m?.part, maimed: m?.res?.maimed || null, off: !!n5.severed?.[m?.part], alive: n5.sheet.alive, state: n5.state, bleeding: !!n5.bleed, pumping: gore.pumping, health0: r2(n5.sheet.health), solid: n5.body.isEnabled() };
      await wait(2500); blood.maimLeg.health1 = r2(n5.sheet.health); blood.maimLeg.later = n5.state;
      // a round into them as they lie finishes them: they die where they lie
      const s1 = wpos(n5, 'spine_01'), kid = bone(n5, 'spine_01').children.find((c) => c.isBone), hip = kid ? s1.clone().add(kid.getWorldPosition(new V())).multiplyScalar(0.5) : s1;
      me(X + 4, Z + 3, 0); await frames(2); const f = await fireP(hip); await frames(4);
      blood.finish = { onHurt: !!f?.res?.onHurt, who: f?.who === n5, part: f?.part, state: n5.state, dead: n5.dead === true, clip: n5.currentName };
      // and dead, it comes apart: the head (caved in by the first round to it, burst by the second), a forearm, then the
      // rest of that arm at the shoulder
      const neck = wpos(n5, 'neck_01'), hd = wpos(n5, 'Head'), headMid = hd.clone().add(hd.clone().sub(neck).normalize().multiplyScalar(0.09));
      GORE.head.burst = [0, 0]; const shape0 = n5.headMesh.geometry, hc = await fireP(headMid); await frames(2);
      const cave = { part: hc?.part, caved: !!n5.caved, off: !!n5.severed?.head, shown: n5.headMesh.visible !== false, ownShape: n5.headMesh.geometry !== shape0, pits: bone(n5, 'Head').children.filter((c) => c.userData.stump).length, marks: n5._wounds?.length || 0,
        moved: (() => { const p0 = shape0.attributes.position, p1 = n5.headMesh.geometry.attributes.position; let far = 0, n = 0; for (let i = 0; i < p0.count; i++) { const d = Math.hypot(p1.getX(i) - p0.getX(i), p1.getY(i) - p0.getY(i), p1.getZ(i) - p0.getZ(i)); if (d > 0.002) n++; far = Math.max(far, d); } return { points: n, of: p0.count, most: r3(far) }; })() };
      // (A round into a body moves it, D-119: the head is found again where it now lies.)
      await until(() => !n5.rag?.active, 12000); await frames(2);
      const neck2 = wpos(n5, 'neck_01'), hd2 = wpos(n5, 'Head'), headMid2 = hd2.clone().add(hd2.clone().sub(neck2).normalize().multiplyScalar(0.09));
      const h = await fireP(headMid2); await frames(2); cave.then = !!n5.severed?.head; blood.cave = cave;
      await until(() => !n5.rag?.active, 12000); await frames(2);
      const fore = await fireP(midOf(n5, 'lowerarm_l', 'hand_l')); await frames(2);
      await until(() => !n5.rag?.active, 12000); await frames(2);
      const upper = await fireP(wpos(n5, 'upperarm_l')); await frames(2);
      blood.apart = { head: h?.part, headOff: !!n5.severed?.head, fore: fore?.part, foreOff: !!n5.severed?.leftArm, upper: upper?.part, upperOff: !!n5.severed?.leftArmHigh, corpse: !!(h?.corpse && fore?.corpse && upper?.corpse), pieces: lying().length, wounds: n5._wounds?.length || 0 }; }
    // an arm off someone alive: they stay on their feet, bleed, run, and die of it
    stand(n6, X - 4, Z, 0); me(X - 4, Z + 4, 0); await frames(3);
    { const m = await fireAt(n6, 1.15, -0.24); n6.update = real.get(n6); await frames(3);
      blood.maimArm = { part: m?.part, maimed: m?.res?.maimed || null, off: !!n6.severed?.[m?.part], alive: n6.sheet.alive, state: n6.state, bleeding: !!n6.bleed, brave: !!n6.brave };
      const marks0 = gore.marks; await wait(2500); blood.maimArm.later = n6.state; blood.maimArm.trail = gore.marks > marks0 || gore.marks >= GORE.stains;
      witness.last = null; n6.bleed.rate = 1e4; await until(() => n6.state === 'dead', 6000); blood.maimArm.end = n6.state; blood.maimArm.counted = witness.last?.kind || null; }
    GORE.sever.living = 0;
    // never more parts lying about than the limit; and none of it without the switch
    { const dir = { x: 0, z: -1 }; for (const m of [n2, n3, n4]) for (const part of ['head', 'leftArm', 'rightArm', 'leftLeg', 'rightLeg']) gore.sever(m, part, dir, a); await frames(2);
      blood.limit = { lying: lying().length, counted: gore.lying, most: GORE.pieces, twice: gore.sever(n2, 'head', dir, a) === null }; }
    { // the dog bleeds and lies in a pool, and loses nothing
      const pools = () => gore.stains.slice(0, GORE.pools).filter(Boolean).length, p0 = pools(), l0 = lying().length;
      __wl.wound({ obj: { position: new V(X + 5, 0, Z) }, kindName: 'dog' }, { gore: 1, hit: true, down: true, shot: true, part: 'head', at: new V(X + 5, 0.5, Z) }, P); blood.dog = { flying: gore.flying, pool: pools() - p0, off: lying().length - l0 }; }
    { // the switch in the menu
      const sel = document.getElementById('setGore'); blood.menu = { there: !!sel, was: sel?.value };
      if (sel) { sel.value = 'off'; sel.dispatchEvent(new Event('change')); blood.menu.off = { on: gore.on, marks: gore.marks, flying: gore.flying };
        __wl.wound({ obj: { position: new V(X + 5, 0, Z) }, kindName: 'dog' }, { gore: 1, hit: true, down: true, shot: true, part: 'body', at: new V(X + 5, 0.5, Z) }, P); blood.menu.off.after = gore.marks + gore.flying; blood.menu.off.sever = gore.sever(n, 'head', { x: 0, z: -1 }, a) === null;
        sel.value = 'on'; sel.dispatchEvent(new Event('change')); blood.menu.on = gore.on; } }
    // a new place has none of the last one's blood
    { __wl.wound({ obj: { position: new V(X + 5, 0, Z) }, kindName: 'dog' }, { gore: 1, hit: true, down: true, shot: true, part: 'body', at: new V(X + 5, 0.5, Z) }, P); const before = gore.marks + gore.flying; P.holster(); await __wl.go('pub'); blood.newPlace = { before, after: gore.marks + gore.flying, lying: gore.lying }; }
    out.blood = blood;
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- put everything back as it was ----
  Math.random = dice; __wl.sound.on = soundWas; Object.assign(GORE.sever, severWas); GORE.head.burst = burstWas; gore.on = goreWas; { const sel = document.getElementById('setGore'); if (sel) sel.value = goreWas ? 'on' : 'off'; __wl.settings.gore = goreWas; }
  const P = __wl.player; P.holster(); P.crouch(false); P.keys.clear(); P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1);
  { const s = JSON.parse(packWas); P.sheet.pack = new Map(Object.entries(s.pack)); P.gun.loaded = gunWas; }
  { const m = JSON.parse(memoryWas), S = __wl.witness.state; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, m); }
  __wl.setTime(9); __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  return out;
})()

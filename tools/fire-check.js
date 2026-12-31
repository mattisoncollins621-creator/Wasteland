// How things are thrown, the lantern's fire, people alight, and a crash as a distraction (step 5d, D-091).
// Run in the town by tools/smoke-test.mjs (and alone by tools/view-shots.mjs with "evalFile"); returns numbers.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  // (Waits are counted on the game's own clock, `ms` thousandths of a second of it, since late in a whole run this
  // machine draws only two or three frames a second; and never longer than ten times that by the wall clock.)
  let gt = 0;
  const until = async (ok, ms = 9000) => { const g0 = gt, t0 = performance.now(); while (gt - g0 < ms / 1000 && performance.now() - t0 < ms * 10) { if (ok()) return true; await raf(); } return !!ok(); };
  const out = {}, dice = Math.random, menuWas = __wl.hud.menuOpen(), soundWas = __wl.sound.on, r2 = (v) => Math.round(v * 100) / 100;
  const P = __wl.player, V = __wl.THREE.Vector3, FIRE = __wl.FIRE, BURN = __wl.BURN, DISTRACT = __wl.DISTRACT, fire = __wl.fire, S = __wl.sound;
  const fallWas = P.fallRnd, lifeWas = FIRE.life, timeWas = DISTRACT.time, corpseWas = FIRE.corpse;
  const drifterWas = { ...__wl.drifter };
  // (If the check before this one left the player blacked out, that is over before this one starts: a blackout
  // loads the town afresh two seconds later, under whatever is running by then. D-093.)
  for (let t0 = performance.now(); __wl.player.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  __wl.hud.menu(false); __wl.view(null);
  const heard = (mark) => { const n = Math.min(24, (S.count || 0) - mark); return n > 0 ? S.log.slice(-n) : []; };
  try {
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(10, true); __wl.setTime(12);
    const a = __wl.area; await wait(600);
    P.fallRnd = () => 1; P.sheet.health = P.sheet.maxHealth; P.sheet.stamina = P.sheet.maxStamina;
    // (The people this check throws lanterns at hit back, as the game means them to, and over the minute or two it
    // runs they could beat the player to nothing: a blackout, which loads the town afresh under the check's feet. That
    // happened in two runs of three on Dec 19, D-093. The check keeps the player on their feet: under 60 health, mended.)
    const update = P.update; P.update = function (dt, ...rest) { gt += dt; if (this.sheet.health < 60) this.sheet.health = this.sheet.maxHealth; return update.call(this, dt, ...rest); };
    const folk = a.npcs.filter((n) => n.agent && n.sheet.alive && !n.gunman && !n.person && !n.untouchable);
    const home = a.onNav(P.pos.x, P.pos.y - 0.9, P.pos.z), start = P.pos.clone(), yaw0 = P.yaw;
    const put = (n, x, z, yaw, y = home.y) => { const to = a.onNav(x, y, z); n.offSpot?.(); n.agent.teleport(to); n.agent.resetMoveTarget(); n.obj.position.set(to.x, to.y, to.z); n.yaw = yaw; n.obj.rotation.y = yaw; n.state = 'hit'; n.timer = 30; n.foe = null; n.floored = null; n.untouchable = false; n.spin = null; n.play('Idle_Loop'); return to; };
    const stand = (x, z, yaw, pitch = 0, y = home.y) => { P.pos.set(x, y + 0.92, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = pitch; P.vel.set(0, 0); P.knockV.set(0, 0, 0); P.syncCamera(); };
    const give = async (kind) => { P.sheet.add(kind); const r = P.holdFromPack(kind); await wait(600); return r; };
    const headUp = (n) => r2(n.obj.getObjectByName('Head').getWorldPosition(new V()).y - n.obj.position.y);
    // (Nobody is animated unseen: to measure how someone lies, the player comes and looks at them.)
    const lookAt = async (n) => { const q = n.obj.position, to = a.onNav(q.x, q.y, q.z - 3.5); P.pos.set(to.x, to.y + 0.92, to.z); P.body.setTranslation(P.pos, true); P.vel.set(0, 0); P.yaw = Math.atan2(-(q.x - to.x), -(q.z - to.z)); P.pitch = -0.25; P.syncCamera(); const g = gt; while (gt - g < 1.2) await raf(); };

    // 1. How each thing is thrown: drawn back first, let go a moment later, and turning in the air as its throw turns it.
    out.throws = {};
    stand(home.x, home.z, Math.PI, -0.3);
    for (const kind of ['bottle', 'plate', 'mug']) {
      await give(kind); const d = P.held, style = __wl.throwStyle(d), W = __wl.THROW[style];
      const g0 = gt, began = P.throwHeld(), act = __wl.body.act?.kind, heldStill = P.held === d && !!P.throwing;
      let back = 0; const p0 = d.body.translation(), f = { x: -Math.sin(P.yaw), z: -Math.cos(P.yaw) }, r = { x: Math.cos(P.yaw), z: -Math.sin(P.yaw) }, s0 = { x: p0.x, y: p0.y, z: p0.z };
      let side = 0, up = 0;
      while (P.held === d && gt - g0 < 2) { await raf(); const t = d.body.translation(); back = Math.min(back, (t.x - s0.x) * f.x + (t.z - s0.z) * f.z); const sd = (t.x - s0.x) * r.x + (t.z - s0.z) * r.z; if (Math.abs(sd) > Math.abs(side)) side = sd; up = Math.max(up, t.y - s0.y); }
      const took = gt - g0, w = d.body.angvel(), v = d.body.linvel();
      out.throws[kind] = { style, began, act, heldStill, wind: W.wind, took: r2(took), back: r2(back), side: r2(side), up: r2(up), speed: r2(Math.hypot(v.x, v.y, v.z)), flat: r2(Math.abs(w.y)), tumble: r2(Math.hypot(w.x, w.z)), flying: !!d.flying };
      await until(() => !a.dynamics.includes(d), 4000);
    }
    // 2. A lantern that breaks: its oil catches (the dice say so) and there is a small fire; with the dice against, none.
    FIRE.life = 5;
    {
      // (Nobody in the way of the throw here either: on Dec 31 a passer-by took this lantern three times running, with dice 2.)
      const aside = () => a.npcs.filter((o) => o.agent && o.sheet.alive && !o.burning).forEach((o, i) => { if (Math.hypot(o.obj.position.x - home.x, o.obj.position.z - home.z) < 14 || folk.includes(o)) put(o, home.x - 9 - (i % 4) * 1.2, home.z - 9 - Math.floor(i / 4) * 1.2, 0); });
      aside();
      __wl.fireDice = () => 1; let m = S.count || 0, b = a.broken || 0; __wl.sound.on = true;
      await give('lantern'); P.throwHeld(); await until(() => (a.broken || 0) > b, 5000); await raf();
      out.noFire = { fires: fire.fires.length, sound: heard(m).find((k) => /^break/.test(k)) || null };
      aside();
      __wl.fireDice = () => 0; m = S.count || 0; b = a.broken || 0;
      await give('lantern'); P.throwHeld(); await until(() => (a.broken || 0) > b, 5000); await raf(); await raf();
      out.fire = { fires: fire.fires.length, sound: heard(m).find((k) => /^break/.test(k)) || null, far: fire.fires[0] ? r2(Math.hypot(fire.fires[0].at.x - P.pos.x, fire.fires[0].at.z - P.pos.z)) : 0, cards: fire.cards, parts: fire.parts };
      __wl.sound.on = false;
      // Standing in it hurts; someone who walks into it is alight, from the feet up.
      const F = fire.fires[0];
      if (F) {
        await wait(400); const hp = P.sheet.health; stand(F.at.x, F.at.z, Math.PI, -0.8); { const g1 = gt; while (gt - g1 < 1) await raf(); } out.fire.hurtYou = r2(hp - P.sheet.health);
        stand(home.x, home.z, Math.PI, -0.3);
        const n = folk[3]; put(n, F.at.x, F.at.z, 0); n.burnDice = () => 0; await until(() => !!n.burning, 2500);
        const B = n.burning, legs = B ? Math.max(B.level[9], B.level[11]) : 0;
        out.walkedIn = { alight: !!B, flames: fire.people.some((x) => x.npc === n), from: B ? ['calf', B.map.dist[9], B.map.dist[11], B.map.dist[3]].join(' ') : null, legsFirst: !!B && legs > 0 && B.level[3] === 0 };
      }
      await until(() => fire.fires.length === 0, 12000);
      out.burnedOut = { fires: fire.fires.length, marks: fire.marks };
    }
    // 3. Someone set alight with no water near, whose roll puts it out (the dice say so): the fire starts small and
    //    spreads; they run about, throw themselves down, roll, and get up burned but alive. Nothing else lands on
    //    them while they roll, whoever stood near runs, and no fire is left on the ground under them.
    {
      const n = folk[0], m = folk[1]; put(n, home.x, home.z + 3.2, Math.PI); put(m, home.x + 2.6, home.z + 4.4, Math.PI);
      m.state = 'act'; m.spot = { type: 'stand', approach: m.obj.position.clone(), seat: m.obj.position.clone(), yaw: 0, temp: true, claimedBy: m }; m.timer = 60;
      // (Nobody else in the way of the throw: on Dec 22 a passer-by took the lantern meant for this one, and burned instead.)
      folk.forEach((o, i) => { if (o !== n && o !== m && o.sheet.alive && !o.burning) put(o, home.x - 9 - (i % 3) * 1.2, home.z - 9 - Math.floor(i / 3) * 1.2, 0); });
      stand(home.x, home.z - 0.4, Math.PI, 0.03); await wait(400);
      n.sheet.health = n.sheet.maxHealth; n.burnDice = () => 0;
      const hp = n.sheet.health, b = a.broken || 0, firesWas = fire.fires.length, at0 = n.obj.position.clone();
      // (The lantern is a blow as well, and a blow can knock someone down, who then rolls where they lie: here the
      // dice are held so that it does not, and they are seen to run first.)
      await give('lantern'); Math.random = () => 0.99; P.throwHeld(); await until(() => (a.broken || 0) > b, 5000); await raf(); Math.random = dice; await raf();
      const B = n.burning, first = { alight: !!B, other: a.npcs.filter((o) => o !== n && o.burning && !o.burning.out).length, state: n.state, phase: B?.phase, water: !!B?.goal, spread0: r2(B?.spread ?? -1), cards0: fire.cards, flames: fire.people.some((x) => x.npc === n), fires: fire.fires.length - firesWas };
      let roll = 0, untouchable = true, ran = false, ranFar = 0, clip = null, cardsMost = 0, spreadMost = 0;
      const g2 = gt; while (gt - g2 < 14 && n.burning && !n.burning.out) { await raf(); const Bn = n.burning; if (!Bn) break; roll = Math.max(roll, Math.abs(n.obj.rotation.z)); if (Bn.phase === 'run') { clip = n.currentName; ranFar = Math.max(ranFar, Math.hypot(n.obj.position.x - at0.x, n.obj.position.z - at0.z)); } if (Bn.phase === 'roll' && n.floored && n.floored.t >= n.floored.fall && !n.untouchable) untouchable = false; if (m.state === 'flee') ran = true; cardsMost = Math.max(cardsMost, fire.cards); spreadMost = Math.max(spreadMost, Bn.spread); }
      const how = n.burning?.how || null, outAt = { hurt: r2(hp - n.sheet.health), char: r2(n._char?.k || 0), burns: n._burns?.n || 0, alive: n.sheet.alive };
      const g3 = gt; while (gt - g3 < 6 && n.floored) await raf(); const up = !n.floored; await wait(300);
      out.alight = { ...first, clip, ranFar: r2(ranFar), roll: r2(roll), untouchable, bystanderRan: ran, how, spread: r2(spreadMost), cardsMost, ...outAt, up, after: n.state, stillAlight: !!n.burning && !n.burning.out, tilt: r2(Math.abs(n.obj.rotation.z)) };
      n.foe = null; n.calm = 0; n.settle?.(a);
    }
    // 4. Someone whose rolls never put it out: up and running again, down again, and the fire spreads until it is
    //    all over them. They die of it; the body burns on for a while and is left burned all over.
    {
      const n = folk[2]; put(n, home.x - 4, home.z + 3, Math.PI); stand(home.x - 4, home.z - 1.5, Math.PI, -0.1); await raf();
      n.sheet.health = 9999; n.burnDice = () => 1; FIRE.corpse = 2.5;
      __wl.setFire(new V(n.obj.position.x, n.obj.position.y + 1.2, n.obj.position.z), n.obj.position.y, P, n);
      let rolls = 0, runs = 0, last = null, cardsMost = 0, meanAtDeath = 0, skin = 0, tonguesMost = 0, glow = 0;
      const g4 = gt; while (gt - g4 < 22 && n.state !== 'dead') { await raf(); const B = n.burning; if (!B) break; if (B.phase !== last) { if (B.phase === 'roll') rolls++; if (B.phase === 'run') runs++; last = B.phase; } cardsMost = Math.max(cardsMost, fire.cards); meanAtDeath = B.mean; skin = Math.max(skin, fire.skins); tonguesMost = Math.max(tonguesMost, fire.parts.flames); glow = Math.max(glow, fire.people.find((x) => x.npc === n)?.glow || 0); }
      const died = n.state === 'dead', secs = r2(gt - g4), burningOn = !!n.burning && !n.burning.out;
      const g5 = gt; while (gt - g5 < 8 && n.burning) { await raf(); cardsMost = Math.max(cardsMost, fire.cards); }
      await lookAt(n);
      out.engulfed = { died, secs, engulf: FIRE.engulf, rolls, runs, mean: r2(meanAtDeath), burningOn, cardsMost, skin, tonguesMost, glow: r2(glow), glowAfter: r2(n._char?.list?.[0]?.m.emissive?.r ?? -1), flamesLeft: !!n.obj.getObjectByName('flames'), outAfter: !n.burning, burns: n._burns?.n || 0, most: FIRE.burns, char: r2(n._char?.k || 0), lying: headUp(n), crime: __wl.witness.last?.kind || null };
    }
    // 4b. Someone with almost no health left, set alight, dies of it at once (fire kills: dead, not knocked out), and
    //     the body burns on until the fire is all over it.
    {
      const n = folk[6], engulfWas = FIRE.engulf; put(n, home.x + 4, home.z + 3, Math.PI); stand(home.x + 4, home.z - 0.5, Math.PI, -0.1); await raf();
      n.sheet.health = 2; n.burnDice = () => 1; FIRE.engulf = 4; FIRE.corpse = 1.5;
      __wl.setFire(new V(n.obj.position.x, n.obj.position.y + 1.2, n.obj.position.z), n.obj.position.y, P, n);
      const g = gt; while (gt - g < 4 && n.state !== 'dead') await raf();
      const dead = n.state === 'dead', secs = r2(gt - g), spreadAtDeath = r2(n.burning?.spread ?? -1), burning = !!n.burning && !n.burning.out;
      let most = 0; const g2 = gt; while (gt - g2 < 9 && n.burning) { await raf(); most = Math.max(most, n.burning?.spread || 0); }
      await lookAt(n);
      out.killed = { dead, secs, spreadAtDeath, burning, spreadAfter: r2(most), outAfter: !n.burning, burns: n._burns?.n || 0, lying: headUp(n) };
      FIRE.engulf = engulfWas; FIRE.corpse = 2.5;
    }
    // 5. Near the water: they run for it, and in it the fire is out.
    {
      const n = folk[4], wet = a.wetSpots(), w = wet.reduce((m, s) => (!m || s.z < m.z ? s : m), null);
      out.water = { spots: wet.length };
      if (w) {
        const at = put(n, w.x, w.z - 13, 0, w.y + 2); stand(at.x + 5, at.z - 3, 0, 0, at.y); await raf(); await raf();
        n.sheet.health = n.sheet.maxHealth; n.burnDice = () => 1;
        const hp = n.sheet.health; __wl.setFire(new V(at.x, at.y + 1.2, at.z), at.y, P, n);
        const B = n.burning, goal = !!B?.goal; let phases = '';
        const g6 = gt; while (gt - g6 < 12 && n.burning && !n.burning.out) { await raf(); const p = n.burning?.phase; if (p && !phases.endsWith(p)) phases += (phases ? ' ' : '') + p; }
        out.water = { spots: wet.length, goal, phases, out: !!n.burning?.out || !n.burning, how: n.burning?.how || null, deep: r2(a.water.surface(n.obj.position.x, n.obj.position.z) - n.obj.position.y), secs: r2(gt - g6), alive: n.sheet.alive, hurt: r2(hp - n.sheet.health), steam: !!fire.puffs };
      }
    }
    // 6. A crash as a distraction. The player well away; something breaks near a townsperson, the drifter's camp and the dog.
    {
      // (The drifter at his camp, whatever earlier checks did with him; put back as he was afterwards.)
      Object.assign(__wl.drifter, { dead: false, place: 'town', health: null, loaded: 6 });
      const G = __wl.gunmanHere() || __wl.placeDrifter(), dog = a.creatures.find((c) => c.sheet.alive);
      await wait(400);
      const still = { x: 0, y: 0, z: 0 };
      // a townsperson standing, the crash off to their left
      const t = folk[5]; put(t, home.x + 8, home.z, 0); t.state = 'act'; t.spot = { type: 'stand', approach: t.obj.position.clone(), seat: t.obj.position.clone(), yaw: 0, temp: true, claimedBy: t }; t.timer = 60;
      stand(home.x + 8, home.z - 30, 0); await raf();
      const c1 = new V(t.obj.position.x + 4, t.obj.position.y + 0.3, t.obj.position.z + 1);
      a.onBreak('bottle', c1, still, null, null);
      let turned = 0; await until(() => { turned = Math.max(turned, Math.abs(t.lookYaw || 0)); return turned > 0.5; }, 3000);
      out.glance = { heard: !!t.crashAt, turned: r2(turned), stayed: t.state === 'act' };
      if (G) {
        const gh = G.gunman.home, far = Math.hypot(P.pos.x - gh.x, P.pos.z - gh.z);
        // (the player out of his sight: on the far side of the camp from the crash, a long way off)
        const dirx = (gh.x - home.x) / (Math.hypot(gh.x - home.x, gh.z - home.z) || 1), dirz = (gh.z - home.z) / (Math.hypot(gh.x - home.x, gh.z - home.z) || 1);
        const cr = a.onNav(gh.x - dirx * 9, gh.y, gh.z - dirz * 9), c2 = new V(cr.x, cr.y + 0.3, cr.z);
        DISTRACT.time = 16; const stateWas = G.state;
        a.onBreak('bottle', c2, still, null, null); await raf();
        const went = !!G.curious; let nearest = 99;
        await until(() => { nearest = Math.min(nearest, Math.hypot(G.obj.position.x - cr.x, G.obj.position.z - cr.z)); return !G.curious; }, 60000);
        const back = await until(() => Math.hypot(G.obj.position.x - gh.x, G.obj.position.z - gh.z) < 1.5 && G.state === 'act', 60000);
        out.drifter = { stateWas, went, nearest: r2(nearest), from: 9, back, state: G.state, alarmed: G.state === 'gun', playerFar: r2(far) };
      }
      if (dog) {
        const dh = dog.home, cr = a.onNav(dh.x + 6, dh.y, dh.z + 5), c3 = new V(cr.x, cr.y + 0.3, cr.z), looked = dog.looked || 0;
        stand(dh.x - 40, dh.z - 40, 0); await raf();
        dog.foe = null; dog.setState('idle'); dog.timer = 30;
        a.onBreak('bottle', c3, still, null, null); await raf();
        const went = dog.state === 'roam' && !!dog.curious;
        const there = await until(() => (dog.looked || 0) > looked, 40000);
        out.dog = { went, there, nearest: r2(Math.hypot(dog.obj.position.x - cr.x, dog.obj.position.z - cr.z)), state: dog.state, sniffs: dog.pose };
      }
    }
    // Somebody alight who is taken out of the place (gone through a door): the fire goes with them, and nothing that
    // reaches them afterwards touches the body they no longer have. It stopped the physics for good, D-141.
    {
      const p = a.onNav(home.x + 4, home.y, home.z), n = new __wl.NPC(5, a, { at: [p.x, p.y, p.z] }); a.npcs.push(n); n.sheet.health = 12;
      const G = out.taken = { lit: n.ignite(null, 'body') }; fire.ignite(n); await wait(700); G.alight = fire.people.some((x) => x.npc === n); a.removeNpc(n); G.gone = n.gone;
      const h0 = n.sheet.health; await wait(1500); G.stops = n.sheet.health === h0; await until(() => !fire.people.some((x) => x.npc === n), 20000); G.out = !fire.people.some((x) => x.npc === n);
      for (const f of [() => n.onStruck({ hit: true, damage: 99, down: true, lethal: true, weapon: 'pry_bar' }, null), () => n.die(null), () => n.goDown(null)]) f();
      const y0 = P.pos.y; a.world.step(); await raf(); G.runs = Number.isFinite(P.body.translation().y) && Math.abs(P.pos.y - y0) < 1;
    }
    delete P.update;
    P.pos.copy(start); P.body.setTranslation(P.pos, true); P.yaw = yaw0;
  } catch (e) { out.error = String(e?.stack || e).slice(0, 600); }
  Math.random = dice; __wl.sound.on = soundWas; __wl.fireDice = null; FIRE.life = lifeWas; FIRE.corpse = corpseWas; DISTRACT.time = timeWas; fire.clear();
  P.fallRnd = fallWas; P.down = null; P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1); P.sheet.stamina = P.sheet.maxStamina; delete P.update;
  { const W = __wl.witness.state; W.word = null; W.knows = {}; W.standing = null; W.dead.named = []; W.dead.fillers = []; __wl.director.dead?.clear(); }
  for (const k of Object.keys(__wl.drifter)) delete __wl.drifter[k]; Object.assign(__wl.drifter, drifterWas);
  __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  return out;
})()

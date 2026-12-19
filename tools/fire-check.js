// How things are thrown, the lantern's fire, people alight, and a crash as a distraction (step 5d build 2, D-091).
// Run in the town by tools/smoke-test.mjs (and alone by tools/view-shots.mjs with "evalFile"); returns numbers.
(async () => {
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), raf = () => new Promise((r) => requestAnimationFrame(r));
  // (Waits are counted on the game's own clock, `ms` thousandths of a second of it, since late in a whole run this
  // machine draws only two or three frames a second; and never longer than ten times that by the wall clock.)
  let gt = 0;
  const until = async (ok, ms = 9000) => { const g0 = gt, t0 = performance.now(); while (gt - g0 < ms / 1000 && performance.now() - t0 < ms * 10) { if (ok()) return true; await raf(); } return !!ok(); };
  const out = {}, dice = Math.random, menuWas = __wl.hud.menuOpen(), soundWas = __wl.sound.on, r2 = (v) => Math.round(v * 100) / 100;
  const P = __wl.player, V = __wl.THREE.Vector3, FIRE = __wl.FIRE, DISTRACT = __wl.DISTRACT, fire = __wl.fire, S = __wl.sound;
  const fallWas = P.fallRnd, lifeWas = FIRE.life, timeWas = DISTRACT.time;
  const drifterWas = { ...__wl.drifter };
  __wl.hud.menu(false); __wl.view(null);
  const heard = (mark) => { const n = Math.min(24, (S.count || 0) - mark); return n > 0 ? S.log.slice(-n) : []; };
  try {
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(8, true); __wl.setTime(12);
    const a = __wl.area; await wait(600);
    P.fallRnd = () => 1; P.sheet.health = P.sheet.maxHealth; P.sheet.stamina = P.sheet.maxStamina;
    const update = P.update; P.update = function (dt, ...rest) { gt += dt; return update.call(this, dt, ...rest); };
    const folk = a.npcs.filter((n) => n.agent && n.sheet.alive && !n.gunman && !n.person && !n.untouchable);
    const home = a.onNav(P.pos.x, P.pos.y - 0.9, P.pos.z), start = P.pos.clone(), yaw0 = P.yaw;
    const put = (n, x, z, yaw) => { const to = a.onNav(x, home.y, z); n.offSpot?.(); n.agent.teleport(to); n.agent.resetMoveTarget(); n.obj.position.set(to.x, to.y, to.z); n.yaw = yaw; n.obj.rotation.y = yaw; n.state = 'hit'; n.timer = 30; n.foe = null; n.floored = null; n.untouchable = false; n.spin = null; n.play('Idle_Loop'); return to; };
    const stand = (x, z, yaw, pitch = 0) => { P.pos.set(x, home.y + 0.92, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = pitch; P.vel.set(0, 0); P.knockV.set(0, 0, 0); P.syncCamera(); };
    const give = async (kind) => { P.sheet.add(kind); const r = P.holdFromPack(kind); await wait(600); return r; };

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
      __wl.fireDice = () => 1; let m = S.count || 0, b = a.broken || 0; __wl.sound.on = true;
      await give('lantern'); P.throwHeld(); await until(() => (a.broken || 0) > b, 5000); await raf();
      out.noFire = { fires: fire.fires.length, sound: heard(m).find((k) => /^break/.test(k)) || null };
      __wl.fireDice = () => 0; m = S.count || 0; b = a.broken || 0;
      await give('lantern'); P.throwHeld(); await until(() => (a.broken || 0) > b, 5000); await raf();
      out.fire = { fires: fire.fires.length, sound: heard(m).find((k) => /^break/.test(k)) || null, far: fire.fires[0] ? r2(Math.hypot(fire.fires[0].at.x - P.pos.x, fire.fires[0].at.z - P.pos.z)) : 0 };
      __wl.sound.on = false;
      // Standing in it hurts; someone who walks into it is alight.
      const F = fire.fires[0];
      if (F) {
        await wait(400); const hp = P.sheet.health; stand(F.at.x, F.at.z, Math.PI, -0.8); { const g1 = gt; while (gt - g1 < 1) await raf(); } out.fire.hurtYou = r2(hp - P.sheet.health);
        stand(home.x, home.z, Math.PI, -0.3);
        const n = folk[3]; put(n, F.at.x, F.at.z, 0); await until(() => !!n.burning, 2500);
        out.walkedIn = { alight: !!n.burning, flames: fire.people.some((x) => x.npc === n) };
      }
      await until(() => fire.fires.length === 0, 12000);
      out.burnedOut = { fires: fire.fires.length, marks: fire.marks };
    }
    // 3. A lantern thrown at someone: they are alight, drop, roll it out and get up scorched; no fire is left under
    //    them; whoever is near runs; and nothing lands on them while they burn.
    {
      const n = folk[0], m = folk[1]; put(n, home.x, home.z + 3.2, Math.PI); put(m, home.x + 2.6, home.z + 4.4, Math.PI);
      m.state = 'act'; m.spot = { type: 'stand', approach: m.obj.position.clone(), seat: m.obj.position.clone(), yaw: 0, temp: true, claimedBy: m }; m.timer = 60;
      stand(home.x, home.z - 0.4, Math.PI, 0.03); await wait(400);
      n.sheet.health = n.sheet.maxHealth; const hp = n.sheet.health, b = a.broken || 0, firesWas = fire.fires.length;
      await give('lantern'); P.throwHeld(); await until(() => (a.broken || 0) > b, 5000); await raf();
      const first = { alight: !!n.burning, state: n.state, clip: n.currentName, flames: fire.people.some((x) => x.npc === n), fires: fire.fires.length - firesWas };
      let roll = 0, untouchable = true, ran = false;
      // (Waited for by the game's own clock: late in a whole run this machine draws two or three frames a second.)
      const g2 = gt; while (gt - g2 < 9 && n.burning && !n.burning.out) { await raf(); roll = Math.max(roll, Math.abs(n.obj.rotation.z)); if (n.burning && !n.burning.out && n.floored && !n.untouchable) untouchable = false; if (m.state === 'flee') ran = true; }
      const outAt = { hurt: r2(hp - n.sheet.health), char: r2(n._char?.k || 0), alive: n.sheet.alive };
      const g3 = gt; while (gt - g3 < 6 && n.floored) await raf(); const up = !n.floored; await wait(300);
      out.alight = { ...first, roll: r2(roll), untouchable, bystanderRan: ran, ...outAt, up, after: n.state, stillAlight: !!n.burning && !n.burning.out, tilt: r2(Math.abs(n.obj.rotation.z)) };
      n.foe = null; n.calm = 0; n.settle?.(a);
    }
    // 4. Fire kills: someone with little health left, set alight, is dead and not knocked out.
    {
      const n = folk[2]; put(n, home.x - 3, home.z + 3, Math.PI); stand(home.x - 3, home.z, Math.PI, -0.1); await raf();
      n.sheet.health = 3; __wl.setFire(n.obj.position.clone(), n.obj.position.y, P, n);
      const dead = await until(() => n.state === 'dead', 6000);
      out.killed = { dead, state: n.state, lying: r2(n.obj.getObjectByName('Head').getWorldPosition(new V()).y - n.obj.position.y) };
    }
    // 5. A crash as a distraction. The player well away; something breaks near a townsperson, the drifter's camp and the dog.
    {
      // (The drifter at his camp, whatever earlier checks did with him; put back as he was afterwards.)
      Object.assign(__wl.drifter, { dead: false, place: 'town', health: null, loaded: 6 });
      const G = __wl.gunmanHere() || __wl.placeDrifter(), dog = a.creatures.find((c) => c.sheet.alive);
      await wait(400);
      const still = { x: 0, y: 0, z: 0 };
      // a townsperson standing, the crash off to their left
      const t = folk[4]; put(t, home.x + 8, home.z, 0); t.state = 'act'; t.spot = { type: 'stand', approach: t.obj.position.clone(), seat: t.obj.position.clone(), yaw: 0, temp: true, claimedBy: t }; t.timer = 60;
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
    delete P.update;
    P.pos.copy(start); P.body.setTranslation(P.pos, true); P.yaw = yaw0;
  } catch (e) { out.error = String(e?.stack || e).slice(0, 600); }
  Math.random = dice; __wl.sound.on = soundWas; __wl.fireDice = null; FIRE.life = lifeWas; DISTRACT.time = timeWas; fire.clear();
  P.fallRnd = fallWas; P.down = null; P.sheet.health = P.sheet.maxHealth; P.sheet.stamina = P.sheet.maxStamina; delete P.update;
  { const W = __wl.witness.state; W.word = null; W.knows = {}; W.dead.named = []; W.dead.fillers = []; __wl.director.dead?.clear(); }
  for (const k of Object.keys(__wl.drifter)) delete __wl.drifter[k]; Object.assign(__wl.drifter, drifterWas);
  __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  return out;
})()

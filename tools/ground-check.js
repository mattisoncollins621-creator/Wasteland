// Falls and fighting on the ground (step 5d, D-091): people fall the way the blow goes, a runner hit on the legs
// trips, someone on the ground can be looked at and hit, and the player can be knocked down and gets up by tapping.
// Run in the town by tools/smoke-test.mjs (and alone by tools/view-shots.mjs with "evalFile"); returns numbers.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const until = async (ok, ms = 9000) => { const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { if (ok()) return true; await raf(); } return !!ok(); };
  const fallWas = __wl.player.fallRnd, out = {}, dice = Math.random, menuWas = __wl.hud.menuOpen(), soundWas = __wl.sound.on, r2 = (v) => Math.round(v * 100) / 100;
  __wl.hud.menu(false); __wl.view(null); __wl.sound.on = false;
  const P = __wl.player, V = __wl.THREE.Vector3, C = __wl.combat, FALL = __wl.FALL, clips = __wl.clips;
  try {
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(8, true);
    const a = __wl.area; await wait(600);
    P.sheet.health = P.sheet.maxHealth; P.sheet.stamina = P.sheet.maxStamina; P.sheet.mendLimbs(1);
    const folk = a.npcs.filter((n) => n.agent && n.sheet.alive && !n.gunman && !n.person && !n.untouchable);
    // An open piece of the street to work on: where the player stands when the test starts, checked for room.
    const home = a.onNav(P.pos.x, P.pos.y - 0.9, P.pos.z);
    const put = (n, x, z, yaw) => {
      const to = a.onNav(x, home.y, z); n.offSpot?.(); n.agent.teleport(to); n.agent.resetMoveTarget(); n.obj.position.set(to.x, to.y, to.z); n.yaw = yaw; n.obj.rotation.y = yaw;
      n.state = 'hit'; n.timer = 30; n.foe = null; n.floored = null; n.untouchable = false; n.spin = null; n.slide.set(0, 0, 0); n.play('Idle_Loop');
      return to;
    };
    const stand = (x, z, yaw = P.yaw) => { P.pos.set(x, home.y + 0.92, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.vel.set(0, 0); P.knockV.set(0, 0, 0); P.syncCamera(); };
    const by = (x, z) => ({ fightPos: (o) => o.set(x, home.y + 0.9, z), sheet: P.sheet });
    const head = (n) => n.obj.getObjectByName('Head').getWorldPosition(new V()), feet = (n) => n.obj.position;

    // 1. Knocked down from in front, from behind and from the side: each time the head ends up away from whoever
    //    did it; from behind they go forward onto their face, otherwise onto their back.
    out.falls = {};
    stand(home.x - 6, home.z + 1.5, -Math.PI / 2); P.pitch = -0.1; P.syncCamera();      // (the player off to one side, watching: nobody is animated unseen)
    for (const [name, bx, bz] of [['front', 0, 2], ['behind', 0, -2], ['side', 2, 0]]) {
      const n = folk[0]; put(n, home.x, home.z, 0); await raf(); await raf();
      const B = by(home.x + bx, home.z + bz);
      n.floor({ hit: true, push: 0.2, floored: true }, B);
      const clip = n.currentName, prone = !!n.prone;
      // (Twelve seconds, not four: on a slow test machine the fall once outlasted the wait, and they were measured
      // before they lay low: the "locked on to someone knocked down" line's chance failure, D-119.)
      await until(() => n.floored && n.floored.t > n.floored.fall + 0.15, 12000); await raf();
      n.fightPos(new V());      // (How low they lie is told when somebody looks at them: with nobody near it was still what it had been, the chance failure of Dec 22.)
      const h = head(n), f = feet(n), away = ((h.x - f.x) * -bx + (h.z - f.z) * -bz) / 2;       // metres the head lies beyond the feet, away from the blow
      out.falls[name] = { clip, prone, away: r2(away), headUp: r2(h.y - f.y), touchable: !n.untouchable, low: n.fightTall < 0.6, up: n.floored?.up || null };
      if (name === 'behind') {
        // ...and gets up again from lying face down.
        const ok = await until(() => !n.floored, 7000); await wait(300);
        out.rise = { up: ok, clipWas: n.floored ? null : 'Rise_Front', headUp: r2(head(n).y - feet(n).y), prone: !!n.prone };
      }
    }
    // 2. Killed from behind, they fall forward; from in front, back.
    out.deaths = {};
    // (They go down another way when somebody or something stands where they would lie: seen once in some twenty passes, and
    // never in 72 falls with nobody about. So a second may be tried: both the wrong way is a fault.)
    for (const [name, bz, who] of [['behind', -2, [1, 6]], ['front', 2, [2, 7]]]) for (const w of who) {
      const n = folk[w]; if (!n || (out.deaths[name] && out.deaths[name].away > 0.3)) continue;
      put(n, home.x + 3, home.z + (name === 'front' ? 3 : 0), 0); await raf();
      const stood = n.obj.position.clone();
      n.sheet.health = 0; n.onStruck({ hit: true, lethal: true, shot: true, damage: 30, push: 0.2 }, by(home.x + 3, home.z + (name === 'front' ? 3 : 0) + bz));
      // (Since phase 4's ragdolls, D-119: they go limp and fall as the physics has them. Measured once they lie still:
      // how far their head lies from where they stood, away from whoever did it.)
      const limp = !!n.limpNow; await until(() => n.rag && !n.rag.active, 12000);
      const h = head(n);
      out.deaths[name] = { limp, state: n.state, away: r2((h.z - stood.z) * -Math.sign(bz)), headUp: r2(h.y - stood.y), tries: (out.deaths[name]?.tries || 0) + 1 };
    }
    // 3. Someone running, hit on the leg by a thrown mug, trips: forward onto their face, further on than where
    //    they were hit, and gets up again. Standing still, the same mug on the leg does not bring them down.
    {
      const n = folk[3]; put(n, home.x - 3, home.z, 0); n.state = 'fight'; n.foe = P; n.calm = 20; n.brave = false; stand(home.x - 3, home.z - 3, Math.PI);
      n.runFrom(a);
      const ran = await until(() => n.speed > C.THROWN.tripSpeed + 0.3, 5000);
      const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };
      const at = n.obj.position.clone(), yaw = n.yaw, hp = n.sheet.health;
      const res = C.thrownStrike(P, n, 0.8, 10, 'leftLeg', seq(0.5, 0.5));
      n.onStruck(res, P);
      const clip = n.currentName, tripped = !!n.floored?.tripped;
      await until(() => n.floored && n.floored.t > n.floored.fall, 3000);
      const on = (n.obj.position.x - at.x) * Math.sin(yaw) + (n.obj.position.z - at.z) * Math.cos(yaw);
      const hLow = r2(head(n).y - feet(n).y);
      const up = await until(() => !n.floored, 8000);
      out.trip = { ran, speed: r2(res.hit ? C.THROWN.tripSpeed : 0), tripped, clip, on: r2(on), headUp: hLow, hurt: r2(hp - n.sheet.health), up, after: n.state };
      n.foe = null; n.calm = 0; n.settle?.(a);
    }
    // 4. On the ground: your view goes down to them when you are locked on; a blow takes you down on a knee beside them (D-136), and lands.
    {
      const n = folk[4]; n.sheet.health = n.sheet.maxHealth; put(n, home.x, home.z + 4, Math.PI); n.brave = true;
      stand(home.x, home.z + 2.9, Math.PI);                  // facing them (the player looks along -z at yaw 0: at pi, along +z)
      __wl.body.fists = true; P.fistsUp = true; await raf();
      Math.random = () => 0.5;
      n.floor({ hit: true, push: 0.3, floored: true }, P);
      P.lockOn(n);
      await until(() => n.floored && n.floored.t > n.floored.fall + 0.1, 4000);
      const c = n.fightPos(new V()), flat = Math.hypot(c.x - P.pos.x, c.z - P.pos.z);
      // (Walk up to them as a player would.)
      stand(c.x, c.z - 0.95, Math.PI); P.lock = n; await wait(700);
      const look = { pitch: r2(P.pitch), locked: P.lock === n, tall: n.fightTall, midUp: r2(n.fightPos(new V()).y - n.obj.position.y), flatWas: r2(flat) };
      const hp = n.sheet.health, timerWas = n.timer;
      P.punchCool = 0; P.lastPunch = null; n.timer = Math.max(n.timer, 2.5);      // (they would be getting up by now: kept down for the blow)
      n.floored.rise = false;
      const threw = P.attack('light'); await until(() => P.lastPunch, 2500); look.stoop = !!P.kneel && P.stoop; look.drop = r2(P.viewDrop);
      const L = P.lastPunch || {};
      out.ground = { ...look, threw, landed: L.who === n && !!L.res?.hit, damage: r2(hp - n.sheet.health), hits: n.floored?.hits || 0, stillDown: !!n.floored && n.lying, clip: n.currentName };
      // The blow that takes the last of their health leaves them where they lie, knocked out (fists do not kill).
      n.sheet.health = 1; P.punchCool = 0; P.lastPunch = null; n.timer = Math.max(n.timer, 2.5); if (n.floored) n.floored.rise = false;
      await wait(450); P.punchCool = 0; n.timer = Math.max(n.timer, 2.5); P.attack('light'); await until(() => P.lastPunch, 2500);
      await raf();
      const lay = n.fightPos(new V());
      out.groundOut = { state: n.state, limp: !!n.limpNow, moved: r2(Math.hypot(lay.x - n.obj.position.x, lay.z - n.obj.position.z)), alive: n.sheet.alive, dead: !!n.dead, locked: !!P.lock };      // (limp where they lay: D-119)
      P.unlock(); n.sheet.health = n.sheet.maxHealth;
    }
    // 5. The player knocked down: eyes to the ground, nothing to be done but get up; each tap of Space brings you
    //    up sooner, and it takes more of them with no stamina left.
    {
      const n = folk[5]; put(n, home.x + 6, home.z + 1.2, Math.PI); stand(home.x + 6, home.z, 0);
      out.fallChance = { light: FALL.light, heavy: FALL.heavy };
      const taps = async (stamina) => {
        P.down = null; P.downSpare = 0; P.fallRnd = () => 0; P.sheet.health = P.sheet.maxHealth; P.sheet.stamina = stamina;
        P.onStruck({ hit: true, heavy: true, damage: 5, push: 0.3, stagger: 0.5, attack: 'heavy punch' }, n);
        P.fallRnd = null;
        if (!P.down) return { down: false };
        await wait(700);
        const got = { down: true, drop: r2(P.viewDrop), roll: r2(Math.abs(P.lieRoll)), canFight: P.canFight, low: P.fightTall < 0.6, helpless: !!P.helpless, moved: 0, count: 0 };
        const x0 = P.pos.x, z0 = P.pos.z; P.keys.add('KeyW'); await wait(400); P.keys.delete('KeyW'); got.moved = r2(Math.hypot(P.pos.x - x0, P.pos.z - z0));
        got.attack = P.attack('light');
        const hold = setInterval(() => { P.sheet.stamina = stamina; }, 30);
        const upWas = P.down.up;
        while (P.down && !P.down.rising && got.count < 60) { P.keys.add('Space'); await raf(); await raf(); P.keys.delete('Space'); await raf(); await raf(); got.count = P.down?.taps ?? got.count; }
        clearInterval(hold);
        got.upWas = r2(upWas);
        got.rose = await until(() => !P.down, 3000); await wait(600);
        got.dropAfter = r2(P.viewDrop); got.spare = P.downSpare > 0;
        return got;
      };
      out.fresh = await taps(P.sheet.maxStamina);
      out.tired = await taps(0);
      // (Just up, the next blow does not put you straight back down.)
      P.fallRnd = () => 0; P.onStruck({ hit: true, heavy: true, damage: 1, push: 0.1, attack: 'heavy punch' }, n); P.fallRnd = null;
      out.spared = !P.down; P.down = null; P.downSpare = 0;
      // A blow taken on a guard never floors you.
      P.fallRnd = () => 0; P.onStruck({ hit: true, blocked: true, heavy: true, damage: 1, push: 0.1, attack: 'heavy punch' }, n); P.fallRnd = null;
      out.guarded = !P.down; P.down = null;
    }
    // 6. Down, with someone who means you harm standing over you: they swing down at you, and it lands.
    {
      const n = folk[5]; n.sheet.health = n.sheet.maxHealth; n.sheet.stamina = n.sheet.maxStamina; n.brave = true;
      put(n, home.x + 6, home.z + 1.0, Math.PI); stand(home.x + 6, home.z, 0);
      P.sheet.health = P.sheet.maxHealth; P.down = null; P.downSpare = 0; P.knockDown(n);
      Math.random = () => 0.2;
      n.state = 'fight'; n.foe = P; n.calm = 20; n.cool = 0; n.lastBlow = null; n.fightMode(true);
      const hold = setInterval(() => { if (P.down && !P.down.rising) P.down.up = 0; }, 30);
      let clip = null; const hp = P.sheet.health;
      await until(() => { if (n.blow && !clip) clip = n.currentName; return !!n.lastBlow; }, 7000);
      clearInterval(hold);
      out.struckDown = { clip, landed: !!n.lastBlow?.hit, hurt: r2(hp - P.sheet.health), stillDown: !!P.down };
      n.foe = null; n.calm = 0; n.settle?.(a); P.down = null; P.downSpare = 0;
    }
  } catch (e) { out.error = String(e?.stack || e).slice(0, 600); }
  Math.random = dice; __wl.sound.on = soundWas;
  P.fallRnd = fallWas; P.down = null; P.downSpare = 0; P.unlock(); P.keys.clear(); __wl.body.fists = false;
  P.sheet.health = P.sheet.maxHealth; P.sheet.stamina = P.sheet.maxStamina; P.sheet.mendLimbs(1);
  { const S = __wl.witness.state; S.word = null; S.knows = {}; S.standing = null; S.dead.named = []; S.dead.fillers = []; __wl.director.dead?.clear(); }
  __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  return out;
})()

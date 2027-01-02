// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): step 5a's melee
// (D-075). Blows that are seen to land (the fist or the teeth measured on the target's body at the moment the blow
// is counted), the moves (light, heavy, block, counter, dodge), and things and people reacting to punches, shoves
// and thrown objects. Returns what it found, for the test to judge.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { if (fn()) return true; await raf(); } return !!fn(); };
  const T = __wl.THREE, V = T.Vector3, { strike, ATTACKS, FIGHT } = __wl.combat, C = __wl.Character;
  const out = {}, dice = Math.random, menuWas = __wl.hud.menuOpen(), soundWas = __wl.sound.on;
  __wl.hud.menu(false); __wl.view(null); __wl.sound.on = false;
  const r2 = (v) => Math.round(v * 100) / 100;
  try {
    // ---- 1. The rules, with no bodies: guard, counter, dodge, an opening, a heavy blow, a shove ----
    const mk = (extra = {}) => { const s = new C({ attributes: { strength: 5 }, skills: { melee: 40 } }); return { sheet: s, fightPos: (o) => o.set(0, 1, 0), ...extra }; };
    const hit = () => 0.1, dmg = (target, attack = ATTACKS.light, by = mk()) => { const r = strike(by, target, attack, hit); return r; };
    const plain = dmg(mk()), heavy = dmg(mk(), ATTACKS.heavy), blocked = dmg(mk({ defence: () => 'block' })), blockedHeavy = dmg(mk({ defence: () => 'block' }), ATTACKS.heavy);
    let told = 0; const parried = dmg(mk({ defence: () => 'parry' }), ATTACKS.light, mk({ onParried: () => told++ }));
    const dodged = dmg(mk({ defence: () => 'dodge' })), open = strike(mk(), mk({ open: true }), ATTACKS.light, () => 0.999), shut = strike(mk(), mk(), ATTACKS.light, () => 0.999);
    const shoved = dmg(mk(), ATTACKS.shove);
    // Stamina and aimed blows (D-077), still with no bodies.
    const { SIDES, COMBOS, STAMINA, comboFor } = __wl.combat, aimed = (side, extra = {}, target = mk()) => ({ r: strike(mk(), target, ATTACKS.light, hit, { side, ...extra }), target });
    const hookL = aimed('left'), hookR = aimed('right'), toBody = aimed('body'), toHead = aimed('head');
    const tired = mk(); tired.sheet.stamina = 0; const weak = strike(tired, mk(), ATTACKS.light, hit);
    const guardFresh = mk({ defence: () => 'block' }), gF = dmg(guardFresh), guardSpent = mk({ defence: () => 'block' }); guardSpent.sheet.stamina = 0; const gS = dmg(guardSpent);
    const breath = new C({}); breath.spend(50); const b0 = breath.stamina; breath.breathe(0.5); const b1 = breath.stamina; breath.breathe(1); const b2 = breath.stamina; breath.breathe(1, true); const b3 = breath.stamina;
    const bonus = aimed('right', { power: 1.6, stagger: 1.5 }), floors = aimed('head', { floors: true }), opens = aimed('head', { opens: true });
    out.stamina = {
      full: new C({}).maxStamina, costs: [ATTACKS.light.tire, ATTACKS.heavy.tire, STAMINA.dodge],
      weak: r2(weak.damage / plain.damage), blockCost: r2(guardFresh.sheet.maxStamina - guardFresh.sheet.stamina), blockHeld: gF.blocked && !gF.broke,
      broke: gS.broke && !gS.blocked && Math.abs(gS.damage - plain.damage) < 0.01,
      waits: b1 === b0, back: r2(b2 - b1), slowBehindGuard: r2((b3 - b2) / (b2 - b1 || 1)),
    };
    out.sides = {
      hook: r2(hookL.r.damage / toHead.r.damage), hookTurns: hookL.r.turn < 0 && hookR.r.turn > 0, hookReels: hookL.r.stagger > toHead.r.stagger,
      body: r2(toBody.r.damage / toHead.r.damage), wind: r2(toBody.target.sheet.maxStamina - toBody.target.sheet.stamina), headWind: r2(toHead.target.sheet.maxStamina - toHead.target.sheet.stamina),
      names: [hookL.r.side, hookR.r.side, toBody.r.side, toHead.r.side].join(' '),
    };
    out.combos = {
      names: COMBOS.map((c) => c.name), oneTwo: comboFor(['head', 'head'], 'left')?.name, oneTwoR: comboFor(['body', 'head', 'head'], 'right')?.name, bodies: comboFor(['body', 'body'], 'head')?.name,
      hooks: comboFor(['left', 'right'], 'head')?.name, sameHandTwice: comboFor(['left', 'left'], 'head')?.name || null, tooShort: comboFor(['head'], 'left')?.name || null, wrong: comboFor(['head', 'body'], 'left')?.name || null,
      bonus: r2(bonus.r.damage / hookR.r.damage), longer: bonus.r.stagger > hookR.r.stagger * 1.3, floors: floors.r.floored && !toHead.r.floored, opens: opens.r.opened && !toHead.r.opened,
    };
    out.rules = {
      heavyHarder: heavy.damage > plain.damage * 1.6 && heavy.push > plain.push && heavy.stagger > plain.stagger,
      block: blocked.hit && blocked.blocked && Math.abs(blocked.damage / plain.damage - FIGHT.block[0]) < 0.05 && blocked.stagger === 0,
      blockHeavy: blockedHeavy.blocked && Math.abs(blockedHeavy.damage / heavy.damage - FIGHT.block[1]) < 0.05 && blockedHeavy.stagger > 0,
      parry: parried.parried && !parried.hit && parried.damage === 0 && told === 1,
      dodge: dodged.dodged && !dodged.hit,
      open: open.hit && open.damage > shut.damage * 1.4, lands: shut.hit && shut.damage > 0,
      shove: shoved.hit && shoved.damage === 0 && shoved.push > 0.5,
    };

    // ---- the stage: one townsperson and you on the open street ----
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(3, true);
    const a = __wl.area, P = __wl.player, B = __wl.body, n = a.npcs[0];
    for (const m of a.npcs) if (m !== n) { m.update = () => {}; m.obj.visible = false; m.body.setEnabled(false); m.agent.teleport({ x: 40, y: 0, z: 40 }); }     // the others are out of it, body and all
    const realUpdate = n.update.bind(n), X = 0.5, Z = -6;
    // Loose things lying on the stage (a crate thrown earlier in the smoke test comes to rest where it likes) are
    // moved off it: one in the way stops a step in, and the blow is then judged short.
    out.cleared = 0;
    for (const d of a.dynamics) { const t = d.body.translation(); if (Math.abs(t.x - X) < 2.5 && t.z > Z - 3 && t.z < Z + 9) { d.body.setTranslation({ x: 30 + out.cleared * 1.2, y: 1, z: 31 }, true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); out.cleared++; } }
    const bone = (obj, name) => { let b = null; obj.traverse((o) => { if (o.isBone && o.name === name && !b) b = o; }); return b; };
    const at = (b) => b.getWorldPosition(new V());
    const scene = (dist) => {
      n.update = realUpdate; n.fightMode(false); n.foe = null; n.blow = null; n.lunge = null; n.state = 'act'; n.spot = null; n.timer = 99; n.guardUp = 0; n.openT = 0; n.slide.set(0, 0, 0); n.shoves = []; n.onlyShoved = false; n.floored = null; n.untouchable = false; n.hitStop = 0;
      n.sheet.health = n.sheet.maxHealth; n.sheet.mendLimbs(1); n.brave = true;
      n.agent.teleport({ x: X, y: 0, z: Z }); n.agent.resetMoveTarget(); n.obj.position.set(X, 0, Z); n.yaw = 0; n.obj.rotation.y = 0; n.play('Idle_Loop', { fade: 0 });
      n.body.setTranslation({ x: X, y: n.body.translation().y, z: Z }, true);      // their solid body with them (it is only moved by their own update)
      n.update = () => { n.mixer.update(1 / 60); };                // stands still until the test says otherwise
      P.pos.set(X, 0.95, Z + dist); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = 0; P.pitch = 0; P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1);
      __wl.melee.guardUp(); __wl.melee.attackUp(); P.punchCool = 0; P.blow = null; P.step = null; P.dodge = null; P.dodgeCool = 0; P.knockV.set(0, 0, 0); P.lastPunch = null;
      P.unlock(); P.lockHold = 0; P.chain.length = 0; P.aim.x = P.aim.y = 0; P.pick = 'head'; P.sheet.stamina = P.sheet.maxStamina; n.sheet.stamina = n.sheet.maxStamina; n.winded = false;
      B.fists = true; P.fistsUp = true; B.freeze = 0; B.act = null; P.syncCamera(); __wl.view(null);
    };
    // Standing about with nothing to do, as someone between two errands (a state the game can run for as long as the test needs).
    const loiter = () => { n.state = 'stroll'; n.target = new V(X, 0, Z - 40); n.stuck = 0; n.agent.resetMoveTarget(); };
    Math.random = () => 0.5;                                       // every blow lands, on the body, for middling damage

    // ---- 2. Your blow: thrown from a step and a half off (D-136), the fist is on their body when it is counted, and they react then ----
    const myBlow = async (kind, dist) => {
      scene(dist); await wait(250);
      let seen = null; const was = P.onImpact;
      P.onImpact = (res, who, k) => { was?.(res, who, k); B.freeze = 99; seen = { res, who, state: n.state, clip: n.currentName, npcZ: n.agent.position().z }; };
      const z0 = P.pos.z; kind === 'heavy' ? P.attack('heavy') : P.attack('light');
      const side = P.punchSide, plan = P.step ? { by: r2(P.step.len), x: r2(P.step.x * P.step.len) } : null;
      await until(() => seen, 2500); P.onImpact = was;
      await raf(); await raf();
      const fist = at(bone(B.person.obj, side > 0 ? 'hand_r' : 'hand_l')), c = n.fightPos(new V());
      const o = { hit: !!seen?.res?.hit, damage: seen ? r2(seen.res.damage) : 0, target: seen?.who === n, stepped: r2(z0 - P.pos.z), apart: r2(Math.abs(P.pos.z - Z)),
        fistFromBody: r2(Math.hypot(fist.x - c.x, fist.z - Z)), fistHeight: r2(fist.y), twist: r2(B.twist * side), state: seen?.state, clip: seen?.clip, knockedBack: r2(Z - (seen?.npcZ ?? Z)),
        plan, yaw: r2(P.yaw), pitch: r2(P.pitch), eye: r2(P.camera.position.y), offX: r2(P.pos.x - X), theirs: r2(n.fightPos(new V()).y) };
      B.freeze = 0; return o;
    };
    out.light = await myBlow('light', 1.5);
    out.heavy = await myBlow('heavy', 1.6);

    // ---- 2b. Knocked down: a heavy blow that lands clean puts them on the ground; they get up and carry on ----
    { scene(1.3); await wait(200); n.update = realUpdate; loiter(); n.agent.resetMoveTarget(); await raf();
      P.attack('heavy'); await until(() => n.floored, 2500);
      const fell = { floored: !!n.floored, clip: n.currentName, cannotBeHit: !!n.untouchable, health: r2(n.sheet.health) };
      let rose = false; await until(() => { if (n.currentName === 'LayToIdle') rose = true; return !n.floored; }, 6000);
      out.knockdown = { ...fell, rose, up: !n.floored, canBeHit: !n.untouchable, then: n.state, alive: n.sheet.alive }; }

    // ---- 2c. The runs are upright: hips near standing height, not a crouch ----
    { scene(4); const pel = bone(n.obj, 'pelvis'), y = (clip, f) => { n.play(clip, { once: true, fade: 0 }); const A = n.actions[clip]; n.mixer.stopAllAction(); A.reset(); A.setLoop(T.LoopOnce, 1); A.clampWhenFinished = true; A.setEffectiveWeight(1); A.play(); n.mixer.update(A._clip.duration * f); n.obj.updateMatrixWorld(true); return at(pel).y; };
      n.update = () => {}; const stand = y('Idle_Loop', 0.1), low = (clip) => Math.min(...[0.05, 0.2, 0.35, 0.5, 0.65, 0.8, 0.95].map((f) => y(clip, f)));
      out.runs = { stand: r2(stand), jog: r2(low('Jog_Fwd_Loop') / stand), sprint: r2(low('Sprint_Loop') / stand) }; n.mixer.stopAllAction(); n.current = null; n.currentName = ''; }
    // Running from you: flat out while you are near, a jog once they have some distance.
    { scene(1.1); await wait(200); n.update = realUpdate; n.brave = false; loiter(); const res = strike(P, n, ATTACKS.light); n.onStruck(res, P);
      await until(() => n.state === 'flee' && n.currentName === 'Sprint_Loop', 4000); await wait(900); const v = n.agent.velocity();
      const near = { state: n.state, clip: n.currentName, speed: r2(Math.hypot(v.x, v.z)) };
      await until(() => { const p = n.agent.position(); P.pos.set(p.x, 0.95, p.z + 13); P.body.setTranslation(P.pos, true); return n.state === 'flee' && n.currentName === 'Jog_Fwd_Loop'; }, 5000);
      out.flee = { near, far: { state: n.state, clip: n.currentName } }; n.brave = true; }

    // ---- 3. Their blow at you: they face you, step in, and the fist is at your body when it is counted ----
    const theirBlow = async (kind, defend) => {
      scene(1.6); await wait(200);
      // (What they throw is said here, D-133: a run of one straight blow, light or heavy. Left to themselves they choose: src/bout.js.)
      n.update = realUpdate; n.foe = a.hero; n.calm = 30; n.state = 'fight'; n.fightMode(true); n.cool = 0; n.lastBlow = null; n.blow = null;
      (n.bout ??= new __wl.Bout(n)).plan = [{ side: 'head', kind }]; n.bout.hand = 1;
      await until(() => n.blow, 5000); Math.random = () => 0.5;
      const windup = n.blow ? n.blow.t : 0, clip = n.currentName, kick0 = { ...P.kick };
      if (defend === 'block') { __wl.melee.guardDown(); await until(() => P.guarding, 1500); P.guardT = 1; }      // a guard that has been up a while
      const pz = P.pos.z;
      while (n.blow && !n.blow.done) {
        if (defend === 'parry' && n.blow.t < 0.12 && !P.guarding) __wl.melee.guardDown();
        if (defend === 'dodge' && n.blow.t < 0.17 && !P.dodge) P.dodgeNow();
        await raf();
      }
      n.update = () => {};
      const fist = at(bone(n.obj, clip === 'Punch_Jab' ? 'hand_l' : 'hand_r')), face = Math.atan2(P.pos.x - n.obj.position.x, pz - n.obj.position.z);
      const o = { clip, windup: r2(windup), res: n.lastBlow && { hit: n.lastBlow.hit, damage: r2(n.lastBlow.damage), blocked: n.lastBlow.blocked, parried: n.lastBlow.parried, dodged: n.lastBlow.dodged },
        fistFromYou: r2(Math.hypot(fist.x - P.pos.x, fist.z - pz)), fistHeight: r2(fist.y), facing: r2(Math.abs(Math.atan2(Math.sin(face - n.yaw), Math.cos(face - n.yaw)))),
        open: n.open, health: Math.round(P.sheet.health), unhurt: P.sheet.health >= P.sheet.maxHealth - 0.01 };
      await raf(); await raf();
      // (On a slow test machine two screen refreshes can pass with no step of the game: wait for the shove to show.)
      for (let i = 0; i < 12 && Math.abs(P.pos.z - pz) < 0.02; i++) await raf();
      o.jolted = Math.abs(P.kick.vp) + Math.abs(P.kick.vr) + Math.abs(P.kick.pitch) > 0.05; o.shovedBack = r2(P.pos.z - pz); o.guardPose = B.guard;
      return o;
    };
    out.theirLight = await theirBlow('light');
    out.theirHeavy = await theirBlow('heavy');
    out.blocked = await theirBlow('light', 'block');
    out.countered = await theirBlow('heavy', 'parry');
    // After a counter they are open: your next blow cannot miss, and is harder.
    { __wl.melee.guardUp(); await raf(); Math.random = () => 0.999; P.punchCool = 0; P.lastPunch = null; const h = n.sheet.health; n.update = realUpdate;
      const pd = Math.abs(P.pos.z - n.agent.position().z); if (pd > 1.1) { P.pos.z = n.agent.position().z + 1.05; P.body.setTranslation(P.pos, true); P.syncCamera(); await raf(); }
      P.attack('light'); await until(() => P.lastPunch, 1500); out.afterCounter = { wasOpen: out.countered.open, hit: !!P.lastPunch?.res?.hit, took: r2(h - n.sheet.health) }; Math.random = () => 0.5; }
    out.dodged = await theirBlow('light', 'dodge');
    out.dodged.moved = r2(Math.hypot(P.pos.x - X, P.pos.z - (Z + 1.6)));

    // ---- 4. The buttons: a press is a light blow at once; held, then let go, a heavy one; right button the guard ----
    { scene(1.05); await wait(200); __wl.melee.attackDown(); const first = P.blow?.kind; await wait(120); __wl.melee.attackUp();
      await until(() => P.lastPunch, 1500); const light = P.lastPunch?.kind; P.lastPunch = null; scene(1.05); await wait(200);
      __wl.melee.attackDown(); await wait(520); const drawn = r2(B.charge), slow = P.charging; __wl.melee.attackUp();
      await until(() => P.lastPunch?.kind === 'heavy', 2500);
      __wl.melee.guardDown(); await raf(); await raf(); const up = P.guarding && B.guard; __wl.melee.guardUp(); await raf(); await raf();
      out.buttons = { first, light, drawn, slow, heavy: P.lastPunch?.kind, guardUp: up, guardDown: !P.guarding && !B.guard }; }

    // ---- 5. A shove: hands down, they are pushed back unhurt and go back to their day; shoved three times they have had enough ----
    { scene(1.0); B.fists = false; await wait(200); const h = n.sheet.health; n.update = realUpdate; loiter(); n.agent.resetMoveTarget();
      P.shove(); await raf(); await raf(); const back = r2(Z - n.agent.position().z), st = n.state, only = n.onlyShoved;
      await until(() => n.state !== 'hit', 4000);
      const after = n.state;
      for (let i = 0; i < 2; i++) { P.pos.set(n.agent.position().x, 0.95, n.agent.position().z + 1.0); P.body.setTranslation(P.pos, true); P.yaw = 0; P.syncCamera(); n.yaw = 0; await raf(); P.shove(); await wait(120); }
      await until(() => n.state === 'fight' || n.state === 'flee', 3000);
      out.shove = { pushedBack: back, unhurt: n.sheet.health === h, state: st, only, after, fedUp: n.state }; }

    // ---- 6. A thrown thing: it hits them as a blow, as hard as it is heavy and fast ----
    { scene(2.6); await wait(200); n.update = realUpdate; loiter(); n.agent.resetMoveTarget(); const h = n.sheet.health;
      const d = a.crate('crate-thrown9', [X, 1.3, Z + 1.9], 0.3); await raf();
      const got = P.pickUp(d); await wait(350); P.yaw = 0; P.pitch = 0.05; P.syncCamera(); let told = null; const was = P.onThrownHit; P.onThrownHit = (res, who, thing) => { told = { hit: res.hit, who: who === n }; was?.(res, who, thing); };
      const threw = P.throwHeld(); await until(() => told, 7000); P.onThrownHit = was;      // (a throw takes a moment to leave the hand now: D-091)
      out.thrown = { got, threw, told, took: r2(h - n.sheet.health), state: n.state, foe: n.foe === P }; a.removeLoose(d); }

    // ---- 7. A hanging sign: a punch swings it, and so does a shove ----
    { const s = a.swingers.filter((x) => x.center.y < 3.2).sort((p, q) => Math.hypot(p.center.x, p.center.z + 6) - Math.hypot(q.center.x, q.center.z + 6))[0];
      if (s) {
        const stand = (pitchFix = 0) => { const c = s.center; let px = c.x, pz = c.z + 0.75; const g = a.onNav(px, 0, pz);
          P.pos.set(g.x, g.y + 0.95, g.z); P.body.setTranslation(P.pos, true); P.vy = 0; P.syncCamera(); const cam = __wl.camera.position;
          P.yaw = Math.atan2(-(c.x - cam.x), -(c.z - cam.z)); P.pitch = Math.atan2(c.y - cam.y, Math.hypot(c.x - cam.x, c.z - cam.z)) + pitchFix; P.syncCamera(); };
        n.agent.teleport({ x: 40, y: 0, z: 38 }); stand(); await wait(300); s.w = s.w.map(() => 0); s.a = s.a.map(() => 0); s.cool = 0;
        B.fists = true; P.punchCool = 0; P.lastPunch = null; P.attack('light'); await until(() => P.lastPunch, 1500);
        const w1 = Math.max(...s.w.map(Math.abs)); await wait(400); const a1 = Math.max(...s.a.map(Math.abs));
        s.w = s.w.map(() => 0); s.a = s.a.map(() => 0); s.cool = 0; B.fists = false; stand(); await raf(); P.shove(); await raf();
        const w2 = Math.max(...s.w.map(Math.abs));
        out.sign = { found: true, y: r2(s.center.y), swung: !!P.lastPunch?.swung, speed: r2(w1), angle: r2(a1), shoveSpeed: r2(w2) };
      } else out.sign = { found: false };
    }

    // ---- 8. The dog: it faces whoever it fights, nose first, and its teeth are at your legs when the bite is counted ----
    { const dog = a.creatures[0], h = dog.home; n.agent.teleport({ x: 40, y: 0, z: 38 });
      dog.agent.teleport({ x: h.x, y: h.y, z: h.z }); dog.yaw = 2.2; dog.sheet.health = dog.sheet.maxHealth;
      P.pos.set(h.x + 2.4, h.y + 0.95, h.z + 0.7); P.body.setTranslation(P.pos, true); P.vy = 0; P.sheet.health = P.sheet.maxHealth; __wl.melee.guardUp(); B.fists = true;
      const cam0 = () => { P.yaw = Math.atan2(-(dog.obj.position.x - P.pos.x), -(dog.obj.position.z - P.pos.z)); P.pitch = -0.5; P.syncCamera(); }; cam0();
      const dogUpdate = dog.update.bind(dog);
      dog.foe = a.hero; dog.mood = 14; dog.setState('attack'); dog.cool = 0.9;
      await until(() => dog.state === 'attack' && !dog.blow && Math.hypot(dog.agent.velocity().x, dog.agent.velocity().z) < 0.1 && dog.cool < 0.5, 5000);
      const hips = bone(dog.obj, 'hips'), chest = bone(dog.obj, 'chest'), head = bone(dog.obj, 'head');
      const hp = at(hips), cp = at(chest), hd = at(head), spine = Math.atan2(cp.x - hp.x, cp.z - hp.z), toYou = Math.atan2(P.pos.x - hp.x, P.pos.z - hp.z), neck = Math.atan2(hd.x - cp.x, hd.z - cp.z);
      const off = (u, v) => r2(Math.abs(Math.atan2(Math.sin(u - v), Math.cos(u - v))));
      out.dog = { bodyOff: off(spine, toYou), headOff: off(neck, toYou), noseFirst: Math.hypot(hd.x - P.pos.x, hd.z - P.pos.z) < Math.hypot(hp.x - P.pos.x, hp.z - P.pos.z), standsOff: r2(Math.hypot(hp.x - P.pos.x, hp.z - P.pos.z)) };
      const ph = P.sheet.health; await until(() => dog.blow, 4000); const pitch0 = P.kick.pitch;
      await until(() => dog.blow?.done, 3000); dog.update = () => {};
      const hd2 = at(head); out.dog.teethFromYou = r2(Math.hypot(hd2.x - P.pos.x, hd2.z - P.pos.z)); out.dog.sprang = dog.lunge ? r2(dog.lunge.far) : null; out.dog.bit = r2(ph - P.sheet.health);
      await raf(); await raf(); out.dog.headDown = P.kick.vp < 0 || P.kick.pitch < pitch0;
      const headBone = head;
      // Your punch reaches it though it is low, and it is knocked back and reels.
      // (It is made to stand and growl while you set yourself: a dog that is springing about is no test of your arm.)
      dog.update = dogUpdate; dog.blow = null; dog.lunge = null; dog.cool = 5; dog.foe = null; dog.crowded = -5; dog.setState('warn'); dog.agent.resetMoveTarget(); await wait(500);
      const dd = Math.hypot(dog.obj.position.x - P.pos.x, dog.obj.position.z - P.pos.z);
      { const k = 1.05 / (dd || 1); P.pos.x = dog.obj.position.x + (P.pos.x - dog.obj.position.x) * k; P.pos.z = dog.obj.position.z + (P.pos.z - dog.obj.position.z) * k; P.body.setTranslation(P.pos, true); P.vy = 0; }
      P.syncCamera(); const c = dog.fightPos(new V()), cam = __wl.camera.position; P.yaw = Math.atan2(-(c.x - cam.x), -(c.z - cam.z)); P.pitch = Math.atan2(c.y - cam.y, Math.hypot(c.x - cam.x, c.z - cam.z)); P.syncCamera();
      let seen = null; const was = P.onImpact; P.onImpact = (res, who, k) => { was?.(res, who, k); B.freeze = 99; seen = { res, who, stoop: P.punchView?.dip ?? 0 }; };
      const d0 = dog.sheet.health, at0 = dog.agent.position(), a0 = [at0.x, at0.z], dc = dog.fightPos(new V()).clone(); P.punchCool = 0; P.attack('light'); const side = P.punchSide;
      await until(() => seen, 2500); P.onImpact = was; await raf(); await raf();
      const fist = at(bone(B.person.obj, side > 0 ? 'hand_r' : 'hand_l')), a1 = dog.agent.position();
      out.dogHit = { hit: !!seen?.res?.hit, target: seen?.who === dog, took: r2(d0 - dog.sheet.health), fistFromDog: r2(fist.distanceTo(dc)), fistHeight: r2(fist.y - (P.pos.y - 0.9)), dipped: r2(seen?.stoop ?? 0), knockedBack: r2(Math.hypot(a1.x - a0[0], a1.z - a0[1])), reels: !!dog.reel };
      B.freeze = 0;
      // Dead, it lies still: its head where the fall left it, not winding round (Matt's videos, Dec 17), its shape whole.
      dog.sheet.health = 1; const kill = strike(P, dog, ATTACKS.light); dog.onStruck(kill, P);
      // (Since D-119 it goes limp and falls as the physics has it: it is looked at once it has come to rest.)
      await until(() => dog.rag ? !dog.rag.active : false, 15000); await wait(600);
      const q1 = headBone.getWorldQuaternion(new T.Quaternion()), p1 = at(headBone); await wait(1300);
      const q2 = headBone.getWorldQuaternion(new T.Quaternion()), p2 = at(headBone);
      out.deadDog = { dead: dog.state === 'dead', headTurned: r2(q1.angleTo(q2)), headMoved: r2(p1.distanceTo(p2)), whole: Number.isFinite(p2.x) && p2.distanceTo(dog.obj.position) < 2.5 };
    }

    // ---- 9. A controller: the sticks move and turn you, and its buttons are the game's own moves ----
    { scene(6); await wait(200); n.agent.teleport({ x: 40, y: 0, z: 38 });
      const btn = (v = 0) => ({ pressed: v > 0.5, value: v }), pad = { connected: true, mapping: 'standard', axes: [0, -1, 0.8, 0], buttons: Array.from({ length: 17 }, () => btn(0)) };
      const real = navigator.getGamepads; navigator.getGamepads = () => [pad];
      pad.axes = [0, -1, 0, 0]; const p0 = P.pos.clone(), yaw0 = P.yaw; let frames = 0; const t0 = performance.now(); while (performance.now() - t0 < 500) { await raf(); frames++; }
      const walked = r2(Math.hypot(P.pos.x - p0.x, P.pos.z - p0.z)); pad.axes = [0, 0, 0.8, 0]; await wait(400);
      const turned = r2(yaw0 - P.yaw);
      pad.axes = [0, 0, 0, 0]; await wait(150); B.fists = true; P.punchCool = 0;
      pad.buttons[5] = btn(1); await until(() => P.blow || P.lastPunch, 800); const rb = !!(P.blow || P.lastPunch); pad.buttons[5] = btn(0); await wait(700);
      pad.buttons[6] = btn(1); await until(() => P.guarding, 800); const lt = P.guarding; pad.buttons[6] = btn(0); await until(() => !P.guarding, 800);
      // (Facing up the open street, so the way back is clear.)
      P.yaw = 0; await raf(); const x0 = P.pos.z; pad.buttons[1] = btn(1); await until(() => P.dodge, 800); const b = !!P.dodge; pad.buttons[1] = btn(0); await wait(500);
      pad.buttons[3] = btn(1); await wait(150); pad.buttons[3] = btn(0); await wait(100); const y = B.fists === false;
      B.fists = true; P.punchCool = 0; P.lastPunch = null; pad.buttons[7] = { pressed: false, value: 0.2 }; await until(() => P.blow?.kind === 'heavy' || P.lastPunch?.kind === 'heavy', 900); const rt = P.blow?.kind === 'heavy' || P.lastPunch?.kind === 'heavy'; pad.buttons[7] = btn(0); await wait(600); B.fists = false;
      navigator.getGamepads = real; await wait(100);
      out.pad = { frames, walked, turned, rb, rt, lt, ltReleased: !P.guarding, b, dodgedBack: r2(P.pos.z - x0), y, stopped: P.stick.x === 0 && P.stick.z === 0 }; }

    // ---- 11. Lock-on, aimed blows, combinations, stamina, vibration (D-077) ----
    {
      const rose = () => { const el = document.getElementById('rose'); return { shown: el.style.display === 'block', on: el.querySelector('i.on')?.dataset.side || '', chain: document.getElementById('chain').textContent }; };
      // Lock-on by its key: your view holds on them, the mouse aims the blow instead of turning you, the key lets go.
      scene(1.3); await wait(250);
      const free = !P.lock; __wl.lockKey(); const byKey = P.lock === n; await raf(); await raf();
      const yawBefore = P.yaw; P.aimBy(-2, 0); const sideL = P.side; P.aim.x = 0; P.aim.y = 0; P.aimBy(0, 2); const sideD = P.side; P.aim.y = 0; P.aimBy(2, 0); const sideR = P.side; await raf(); await raf(); const shown = rose();
      P.aim.x = 0; P.aim.y = 0; const sideMid = P.side, aimTurned = r2(Math.abs(P.yaw - yawBefore));
      n.agent.teleport({ x: X + 1.2, y: 0, z: Z }); n.obj.position.set(X + 1.2, 0, Z); await wait(900);
      const want = Math.atan2(-1.2, 1.3), followed = r2(Math.abs(Math.atan2(Math.sin(P.yaw - want), Math.cos(P.yaw - want))));
      __wl.lockKey(); await raf(); await raf(); const letGo = !P.lock, hidden = !rose().shown;
      // By hitting someone; and it lets go when you run, when they are knocked out, and when your fists come down.
      scene(1.05); await wait(200); P.attack('light'); const byBlow = P.lock === n; await wait(500);
      P.keys.add('ShiftLeft'); P.keys.add('KeyS'); await until(() => !P.lock, 2500); const ranOff = !P.lock; P.keys.delete('ShiftLeft'); P.keys.delete('KeyS');
      scene(1.3); await wait(150); P.lockOn(n); n.sheet.health = 0; await until(() => !P.lock, 1500); const outCold = !P.lock; n.sheet.health = n.sheet.maxHealth;
      scene(1.3); await wait(150); P.lockOn(n); B.fists = false; await until(() => !P.lock, 1500); const fistsDown = !P.lock; B.fists = true;
      out.lock = { free, byKey, sideL, sideR, sideD, sideMid, aimTurned, mark: shown, followed, letGo, hidden, byBlow, ranOff, outCold, fistsDown };

      // Aimed blows, each thrown from a step away at someone standing still: which hand, where the fist is when it
      // lands, which way they are knocked, what it takes off them.
      const aims = { head: [0, -1], left: [-1, 0], right: [1, 0], body: [0, 1] };
      const blowAt = async (side, kind = 'light') => {
        const p = n.agent.position(); n.obj.position.set(p.x, p.y, p.z); n.floored = null; n.untouchable = false; n.guardUp = 0; n.slide.set(0, 0, 0);
        P.pos.set(p.x, 0.95, p.z + 1.05); P.body.setTranslation(P.pos, true); P.knockV.set(0, 0, 0); P.step = null; P.punchCool = 0; P.blow = null; P.yaw = 0; P.lockOn(n);
        [P.aim.x, P.aim.y] = aims[side]; const st0 = n.sheet.stamina, hp0 = n.sheet.health;
        let seen = null; const was = P.onImpact; P.onImpact = (res, who, k) => { was?.(res, who, k); B.freeze = 99; seen = { res }; };
        P.attack(kind); const hand = P.punchSide; await until(() => seen, 2500); P.onImpact = was; await raf(); await raf();
        const fist = at(bone(B.person.obj, hand > 0 ? 'hand_r' : 'hand_l')), q = n.agent.position(), res = seen?.res || {};
        B.freeze = 0;
        return { side: res.side, hand, hit: !!res.hit, damage: r2(n.sheet.health - hp0 < 0 ? hp0 - n.sheet.health : 0), fistHeight: r2(fist.y), fistAcross: r2(fist.x - p.x), knockedRight: r2(q.x - p.x), knockedBack: r2(p.z - q.z),
          wind: r2(st0 - n.sheet.stamina), clip: n.currentName, combo: res.combo || null, floored: !!res.floored, opened: !!res.opened, open: !!n.open, chain: P.chain.join(' ') };
      };
      const one = async (side) => { scene(1.05); await wait(200); return blowAt(side); };
      out.aimed = { head: await one('head'), left: await one('left'), right: await one('right'), body: await one('body') };

      // (Each is a Melee perk of yours: D-161.)
      P.sheet.perks = new Set(['third', 'dessert', 'downfront']);
      // Combinations: three blows landed in order; the mark shows the run so far; a blow landing on you ends it.
      scene(1.05); await wait(200);
      const c1 = [await blowAt('head'), await blowAt('head')]; await raf(); await raf(); const markMid = rose(); c1.push(await blowAt('right'));
      n.sheet.health = n.sheet.maxHealth; n.openT = 0; P.sheet.stamina = P.sheet.maxStamina;
      const c2 = [await blowAt('body'), await blowAt('body'), await blowAt('head')];
      n.sheet.health = n.sheet.maxHealth; n.openT = 0; P.sheet.stamina = P.sheet.maxStamina; n.sheet.stamina = n.sheet.maxStamina;
      const c3 = [await blowAt('left'), await blowAt('right'), await blowAt('head')];
      n.sheet.health = n.sheet.maxHealth; n.openT = 0; n.floored = null; n.untouchable = false; P.sheet.stamina = P.sheet.maxStamina;
      await blowAt('head'); await blowAt('head'); const run = P.chain.length; P.onStruck({ hit: true, blocked: false, push: 0, stagger: 0, damage: 0 }, n); const broken = P.chain.length; const after = await blowAt('right');
      P.sheet.health = P.sheet.maxHealth;
      out.combo = { oneTwoHook: c1.map((b) => b.combo), hookDamage: c1[2].damage, chainMid: c1[1].chain, markMid, chainAfter: c1[2].chain,
        bodyBodyHead: c2.map((b) => b.combo), open: c2[2].open, openClip: c2[2].clip, hooksThenStraight: c3.map((b) => b.combo), floored: c3[2].floored, floorClip: c3[2].clip, run, broken, afterBroken: after.combo };

      // Stamina in your own hands: what blows cost, what you cannot do with none, that it comes back, and its bar.
      scene(4); await wait(150); const S = P.sheet, full = S.stamina;
      P.attack('heavy'); const heavyCost = r2(full - S.stamina); P.punchCool = 0; P.blow = null; P.attack('light'); const lightCost = r2(full - heavyCost - S.stamina); P.blow = null; P.punchCool = 0;
      const d0 = S.stamina; P.dodgeNow(0, 1); const dodgeCost = r2(d0 - S.stamina); await wait(500); P.dodge = null; P.dodgeCool = 0;
      S.stamina = 0; S.spentAgo = -60; P.punchCool = 0; const noHeavy = P.attack('heavy') === false, noDodge = P.dodgeNow(0, 1) === false, stillLight = P.attack('light') === true; P.blow = null; P.punchCool = 0;
      await raf(); await raf(); await wait(300); const barEmpty = document.getElementById('stamI')?.style.width;
      S.spentAgo = 0; S.stamina = 10; await until(() => S.stamina > 25, 6000); const cameBack = S.stamina > 25;
      // Your guard: a blow on it costs stamina; with none left it gives way.
      scene(1.1); await wait(150); __wl.melee.guardDown(); await until(() => P.guarding, 1500); P.guardT = 1;
      const g0 = S.stamina, held = strike(n, P, ATTACKS.light); const guardCost = r2(g0 - S.stamina); S.stamina = 0; const gave = strike(n, P, ATTACKS.light); __wl.melee.guardUp();
      // A townsperson out of breath stops swinging until some of it is back.
      scene(1.0); await wait(150); n.update = realUpdate; n.foe = a.hero; n.calm = 30; n.state = 'fight'; n.fightMode(true); n.cool = 0; n.sheet.stamina = 3; n.sheet.spentAgo = -60;
      let swung = false; const t0 = performance.now(); while (performance.now() - t0 < 1800) { if (n.blow) swung = true; n.calm = 30; await raf(); }
      const windedNow = !!n.winded; n.sheet.stamina = n.sheet.maxStamina; const again = await until(() => { n.calm = 30; return !!n.blow; }, 6000);
      out.tired = { full, heavyCost, lightCost, dodgeCost, noHeavy, noDodge, stillLight, barEmpty, cameBack, guardCost, guardHeld: held.blocked && !held.broke, guardGave: gave.broke && !gave.blocked && gave.damage > held.damage * 2,
        windedHolds: !swung && windedNow, swingsAgain: again };

      // Vibration: a controller that can shake is told to when your blow lands and when one lands on you.
      scene(1.05); await wait(150);
      const calls = [], btn = () => ({ pressed: false, value: 0 }), pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, btn), vibrationActuator: { playEffect: (type, o) => { calls.push({ type, ...o }); return Promise.resolve(); } } };
      const real = navigator.getGamepads; navigator.getGamepads = () => [pad]; await raf(); await raf();
      await blowAt('head'); const mine = calls.length ? { ...calls[calls.length - 1] } : null, kindMine = __wl.rumbling.last;
      n.floored = null; n.untouchable = false; await blowAt('head', 'heavy'); const myHeavy = calls.length ? { ...calls[calls.length - 1] } : null;
      const c0 = calls.length; P.onStruck({ hit: true, blocked: false, push: 0.2, stagger: 0, damage: 3 }, n); const theirs = calls.length > c0 ? { ...calls[calls.length - 1] } : null, kindTheirs = __wl.rumbling.last;
      __wl.rumbling.on = false; const c1n = calls.length; P.onStruck({ hit: true, blocked: false, push: 0.2, stagger: 0, damage: 3 }, n); const offSilent = calls.length === c1n; __wl.rumbling.on = true;
      // The right stick click is the lock key, and locked on the right stick aims the blow.
      P.unlock(); P.lockHold = 0; pad.buttons[11] = { pressed: true, value: 1 }; await until(() => P.lock, 800); const rsLocks = P.lock === n; pad.buttons[11] = btn();
      pad.axes = [0, 0, -0.9, 0]; await raf(); await raf(); await raf(); const stickSide = P.side, yawHeld = r2(P.yaw); pad.axes = [0, 0, 0, 0]; await raf(); await raf(); await raf(); const stickBack = P.side;
      navigator.getGamepads = real; P.sheet.health = P.sheet.maxHealth;
      out.rumble = { mine, kindMine, myHeavy, theirs, kindTheirs, offSilent, rsLocks, stickSide, stickBack, yawHeld, setting: !!document.getElementById('setRumble') };

      // A knockdown, watched from start to finish: the hips never go under the ground, they lie flat, they end up
      // standing, and nothing snaps (the height of the hips never jumps between one frame and the next).
      scene(1.3); await wait(200); n.update = realUpdate; loiter(); await raf();
      const pel = bone(n.obj, 'pelvis'), hy = () => pel.getWorldPosition(new V()).y - n.obj.position.y;
      const roomHere = n.roomBehind(P, 1.5), roomNever = n.roomBehind(P, 400);
      const res = strike(P, n, ATTACKS.heavy); n.onStruck(res, P);
      // (Counted, not timed, so a slow test machine reads the same: once they are down, the hips come up through
      // knee height exactly once. The old fault came up twice: a snap to a crouch, back down, then the real rise.)
      let low = 9, lay = false, rises = 0, prev = hy(), frames = 0;
      await until(() => { const y = hy(); frames++; low = Math.min(low, y); if (y < 0.2) lay = true; if (lay && prev < 0.4 && y >= 0.4) rises++; prev = y; return !n.floored; }, 7000);
      const endY = hy();
      // Against a wall (no room to fall) a heavy blow only sends them reeling.
      scene(1.3); await wait(150); n.roomBehind = () => false; const r2nd = strike(P, n, ATTACKS.heavy); n.onStruck(r2nd, P); const noRoom = { floored: !!n.floored, clip: n.currentName }; delete n.roomBehind;
      out.fall = { floored: res.floored, frames, lowest: r2(low), lay, rises, endHips: r2(endY), roomHere, roomNever, noRoom, recorded: Array.isArray(__wl.sound.recorded) };
    }

    // ---- 10. The Betty in the pack ----
    { __wl.pack.toggle(true); await wait(500); const img = document.querySelector('#packbody img');
      out.coin = { shown: !!img, loaded: !!img && img.complete && img.naturalWidth > 0, text: (document.querySelector('#packbody')?.textContent.match(/\d+ Bett(y|ies)/) || [''])[0] };
      __wl.pack.toggle(false); }
  } catch (e) { out.error = String(e?.stack || e).slice(0, 800); }
  Math.random = dice; __wl.sound.on = soundWas; __wl.melee.guardUp(); __wl.melee.attackUp(); __wl.body.fists = false; __wl.player.unlock(); __wl.rumbling.on = true; navigator.getGamepads = Object.getPrototypeOf(navigator).getGamepads?.bind(navigator) || navigator.getGamepads;
  const P = __wl.player; P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1);
  // (Nor who it left lying, the dead dog among them: D-119.)
  __wl.bodies.forget();
  __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  // (What the town saw you do in this test is not to be remembered by the tests that follow: D-080.)
  { const S = __wl.witness.state; S.word = null; S.knows = {}; S.standing = null; S.dead.named = []; S.dead.fillers = []; __wl.director.dead?.clear(); }
  return out;
})()

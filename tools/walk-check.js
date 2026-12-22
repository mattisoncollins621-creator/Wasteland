// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): D-083, the review of
// how you and the townsfolk move. Your own pace gathered and lost, the walking view, the jump; feet that stay where
// they are put (walking and jogging); heads that turn to look at you; a limit on how fast people turn; walkers who
// step round someone in their way; running away from you, not past you; a punch that reaches; a reload you can see.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { if (fn()) return true; await raf(); } return !!fn(); };
  const T = __wl.THREE, V = T.Vector3, { MOVE, BOB, GAIT, LOOK, PACE, RUN, SWAY, PLAYER, BRAWL } = __wl, P = __wl.player, B = __wl.body;
  const out = {}, dice = Math.random, menuWas = __wl.hud.menuOpen(), soundWas = __wl.sound.on, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
  const packWas = JSON.stringify(P.sheet.toJSON()), gunWas = P.gun.loaded, memoryWas = JSON.stringify(__wl.witness.state), bobWas = P.bob.on;
  __wl.hud.menu(false); __wl.view(null); __wl.sound.on = false;
  const me = (x, z, yaw = 0) => { P.pos.set(x, 0.95, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = 0; P.knockV.set(0, 0, 0); P.syncCamera(); };
  try {
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(0, true); __wl.setTime(12); await wait(300);
    P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1); P.crouch(false); P.holster(); B.fists = false; P.unlock(); P.bob.on = true;
    // ---- 1. Your own pace: gathered and lost over a moment; slower backward; no running backward ----
    // (`game`: the keys are held for `ms` of the game's own time, not the wall's, so a slow test machine still gives
    // enough frames to measure by: the view's bob was read from two frames once, D-119.)
    const pace = async (keys, ms, after = 0, game = false) => { const S = [], t0 = performance.now(); let gt = 0, off = false; const u = P.update.bind(P); P.update = (dt, ...r) => { gt += dt; return u(dt, ...r); }; for (const k of keys) P.keys.add(k);
      const held = () => (game ? gt * 1000 >= ms : performance.now() - t0 >= ms), over = () => (game ? off !== false && (gt - off) * 1000 >= after : performance.now() - t0 >= ms + after);
      while (!over() && performance.now() - t0 < 15000) { await raf(); if (off === false && held()) { for (const k of keys) P.keys.delete(k); off = gt; } S.push([gt, P.speed, P.camera.position.y - P.pos.y]); }
      P.update = u; return { S, off, top: Math.max(...S.map((s) => s[1])) }; };
    me(0.5, 16); await wait(250);
    { const w = await pace(['KeyW'], 900, 600), first = w.S.find((s) => s[0] > 0)?.[1] ?? 0, at = (f) => (w.S.find((s) => s[1] >= w.top * f) || [9])[0], stop = (w.S.find((s) => s[0] > w.off && s[1] < 0.15) || [9])[0] - w.off;
      out.walk = { top: r2(w.top), firstFrame: r2(first), to95: r2(at(0.95)), stopsIn: r2(stop), want: PLAYER.walk }; }
    me(0.5, 16); await wait(250);
    { const w = await pace(['KeyW', 'ShiftLeft'], 1300, 200, true), ys = w.S.filter((s) => s[0] > 0.6 && s[0] < w.off).map((s) => s[2]); out.run = { top: r2(w.top), bob: r3(Math.max(...ys) - Math.min(...ys)), want: PLAYER.run }; }
    me(0.5, 0); await wait(250); out.back = r2((await pace(['KeyS'], 800, 100)).top);
    me(0.5, 0); await wait(250); out.backRun = r2((await pace(['KeyS', 'ShiftLeft'], 800, 100)).top);
    me(0.5, 0); await wait(250); out.side = r2((await pace(['KeyD'], 800, 100)).top);
    P.bob.on = false; me(0.5, 16); await wait(250); { const w = await pace(['KeyW', 'ShiftLeft'], 1000, 100, true), ys = w.S.filter((s) => s[0] > 0.5 && s[0] < w.off).map((s) => s[2]); out.bobOff = r3(Math.max(...ys) - Math.min(...ys)); } P.bob.on = true;
    // a jump: how high, how long, and the dip of the view on landing; let go in the air and you keep your way
    me(0.5, 0); await wait(350);
    { const y0 = P.pos.y, eye = P.camera.position.y - P.pos.y; let gt = 0, hi = 0, air = 0, dip = 0, up = false; const u = P.update.bind(P); P.update = (dt, ...r) => { gt += dt; if (!P.grounded) air += dt; return u(dt, ...r); };
      P.keys.add('Space'); await raf(); await raf(); P.keys.delete('Space'); const t0 = performance.now();
      while (performance.now() - t0 < 1700) { await raf(); hi = Math.max(hi, P.pos.y - y0); if (!P.grounded) up = true; if (up && P.grounded) dip = Math.max(dip, eye - (P.camera.position.y - P.pos.y)); }
      P.update = u; out.jump = { high: r2(hi), air: r2(air), dip: r3(dip) }; }
    me(0.5, 16); await wait(250); P.keys.add('KeyW'); await wait(450); P.keys.add('Space'); await raf(); await raf(); P.keys.delete('Space'); P.keys.delete('KeyW'); await wait(180); out.air = { speed: r2(P.speed), up: !P.grounded }; await wait(900);

    // ---- 1b. Nothing stops you on open ground (D-090). The street, end to end, at a run, in steps the size a
    // Chromebook takes (a thirtieth of a second each): no frame falls short of your pace. The solid world still says
    // "no movement" now and then (counted: how often it had to be asked again), and a real wall still takes your pace. ----
    { const town = __wl.area, away = []; for (const m of town.npcs) { away.push([m, m.update]); m.update = () => {}; m.obj.position.set(60, 0, -80); m.body.setTranslation({ x: 60, y: 1, z: -80 }, true); }
      let gdt = 0; const u = P.update.bind(P); P.update = (dt, ...r) => { gdt = dt; return u(dt, ...r); }; const paceWas = __wl.pace; __wl.pace = 0.33;
      const dash = async (x, z, yaw, secs) => { me(x, z, yaw); P.swimming = false; await wait(300); let t = 0, short = 0, frames = 0, top = 0; const a0 = P.askedAgain || 0; P.keys.add('KeyW'); P.keys.add('ShiftLeft');
        const what = [];
        let bumped = 0;
        while (t < secs) { await raf(); if (!gdt) continue; t += gdt; gdt = 0; if (t > 1.2) { frames++; if (P.speed < PLAYER.run * 0.9) {
          // What was met on a short step: where, how fast, and the way each thing met faces. Something upright in
          // the way (a wall; a loose thing an earlier test left lying, which you kick along) is a bump, and right:
          // a step that is short with nothing met but floor is the stop this test is for.
          const C = P.controller, met = []; let upright = false;
          for (let i = 0; i < C.numComputedCollisions(); i++) { const c = C.computedCollision(i); if (c.normal1.y < 0.7) upright = true; if (i < 3) met.push([r2(c.normal1.x), r2(c.normal1.y), r2(c.normal1.z)].join(' ')); }
          if (upright) bumped++; else short++;
          if (what.length < 4) what.push(`${upright ? 'bump' : 'STOP'} at ${r2(P.pos.x)},${r2(P.pos.z)} ${r2(P.speed)} m/s met ${met.join(' | ') || 'nothing'}`); } } top = Math.max(top, P.speed); }
        const end = { speed: r2(P.speed), pace: r2(Math.hypot(P.vel.x, P.vel.y)) }; P.keys.delete('KeyW'); P.keys.delete('ShiftLeft'); await wait(200);
        return { frames, short, bumped, what, askedAgain: (P.askedAgain || 0) - a0, top: r2(top), end, went: r2(Math.hypot(P.pos.x - x, P.pos.z - z)) }; };
      out.open = { street: await dash(0, 21, 0, 7.5), kerb: await dash(-3.2, 21, 0, 7.5), wall: await dash(0, 0, Math.PI / 2, 3) };
      __wl.pace = paceWas; P.update = u; for (const [m, f] of away) m.update = f; }

    // ---- 2. Feet that stay where they are put: a walker and a jogger, played as the game plays them ----
    __wl.area.setFillers(6, true); await wait(400);
    const a = __wl.area, folk = a.npcs.filter((m) => !m.gunman), man = folk.find((m) => m.walk === 'Walk_Loop'), woman = folk.find((m) => m.walk === 'Walk_F_Loop');
    const bone = (m, name) => { let b = null; m.obj.traverse((o) => { if (o.isBone && o.name === name) b = o; }); return b; };
    const slip = (m, speed, how) => {
      const upd = m.update; m.update = () => {}; m.obj.rotation.set(0, 0, 0); m.yaw = 0; m.stepping = false; const p = m.obj.position; p.set(0.5, 0, -6);
      const balls = [bone(m, 'ball_l'), bone(m, 'ball_r')], last = [null, null], w = new V(), dt = 1 / 60, P1 = [[], []];
      for (let i = 0; i < 40; i++) { how(m, speed); m.mixer.update(dt); }                 // into its stride
      for (let i = 0; i < 300; i++) { how(m, speed); m.mixer.update(dt); p.z += speed * dt; m.obj.updateWorldMatrix(true, true); balls.forEach((b, k) => { b.getWorldPosition(w); P1[k].push([w.y, w.z]); }); }
      const v = [];
      P1.forEach((S) => { const lo = Math.min(...S.map((q) => q[0])); for (let i = 1; i < S.length; i++) if (S[i][0] < lo + 0.012 && S[i - 1][0] < lo + 0.012) v.push((S[i][1] - S[i - 1][1]) / dt); });
      v.sort((x, y) => x - y); m.update = upd; m.mixer.stopAllAction(); m.currentName = ''; m.current = null; m.play('Idle_Loop', { fade: 0 });
      return v.length ? r2(v[Math.floor(v.length / 2)]) : null;                             // the middle speed of a foot on the ground, along the way they go: 0 is planted
    };
    const walkAs = (m, s) => m.stepAt(s), jogAs = (m, s) => { m.play('Jog_Fwd_Loop'); m.current.setEffectiveTimeScale(Math.max(0.5, s / (RUN.jog * m.scale))); };
    out.feet = { walk: slip(man, 1.25, walkAs), slowWalk: slip(man, 0.7, walkAs), jog: slip(man, BRAWL.jog, jogAs), womanWalk: woman ? slip(woman, 1.25, walkAs) : 0, womanJog: woman ? slip(woman, BRAWL.jog, jogAs) : 0,
      // what it was: the walk played for 1.25 m/s feet and the jog for 2.4 m/s feet
      walkWas: slip(man, 1.25, (m, s) => { m.play(m.walk); m.current.setEffectiveTimeScale(Math.max(0.6, s / 1.25)); }) };

    // ---- 2b. The runs (D-088): one stride of each, played as the game plays it for someone going at `speed` ----
    const stride = (m, clip, speed, made) => {
      const upd = m.update; m.update = () => {}; m.obj.rotation.set(0, 0, 0); m.yaw = 0; const p = m.obj.position; p.set(0.5, 0, -6);
      m.play(clip, { fade: 0 }); m.mixer.stopAllAction(); const A = m.actions[clip]; A.reset(); A.setEffectiveWeight(1); A.setEffectiveTimeScale(speed / (made * m.scale)); A.play(); m.current = A; m.currentName = clip;
      const J = ['l', 'r'].map((s) => ['foot_', 'ball_', 'ball_leaf_'].map((n) => bone(m, n + s)).filter(Boolean)), pel = bone(m, 'pelvis'), aL = bone(m, 'upperarm_l'), aR = bone(m, 'upperarm_r');
      const w = new V(), w2 = new V(), dt = 1 / 120, n = Math.round(2 * A.getClip().duration / A.getEffectiveTimeScale() / dt), S = [];
      for (let i = 0; i < n; i++) {
        m.mixer.update(dt); p.z += speed * dt; m.obj.updateWorldMatrix(true, true);
        const feet = J.map((list) => list.map((b) => { b.getWorldPosition(w); return [w.y, w.z]; }));
        pel.getWorldPosition(w); const hips = w.y; aL.getWorldPosition(w); aR.getWorldPosition(w2);
        S.push({ feet, hips, turn: Math.atan2(w.z - w2.z, w.x - w2.x) });
      }
      const lowOf = (f) => Math.min(...f.map((q) => q[0])), floor = [0, 1].map((k) => Math.min(...S.map((s) => lowOf(s.feet[k])))), slides = []; let air = 0, lift = 0;
      for (let i = 1; i < S.length; i++) {
        let up = 0;
        for (const k of [0, 1]) {
          const h = lowOf(S[i].feet[k]) - floor[k], h0 = lowOf(S[i - 1].feet[k]) - floor[k]; if (h > 0.03) up++; lift = Math.max(lift, h);
          if (h < 0.012 && h0 < 0.012) { const j = S[i].feet[k].findIndex((q) => q[0] === lowOf(S[i].feet[k])); slides.push(Math.abs(S[i].feet[k][j][1] - S[i - 1].feet[k][j][1]) / dt); }   // the part of the foot that is on the ground
        }
        if (up === 2) air++;
      }
      slides.sort((x, y) => x - y); const hips = S.map((s) => s.hips), turns = S.map((s) => s.turn);
      m.update = upd; m.mixer.stopAllAction(); m.currentName = ''; m.current = null; m.play('Idle_Loop', { fade: 0 });
      return { slide: slides.length ? r2(slides[Math.floor(slides.length / 2)]) : null, down: r2(slides.length / (2 * S.length)), air: r2(air / S.length), lift: r2(lift), bob: r3(Math.max(...hips) - Math.min(...hips)),
        turn: Math.round((Math.max(...turns) - Math.min(...turns)) * 90 / Math.PI), seconds: r2(A.getClip().duration / (speed / (made * m.scale))) };
    };
    out.runs = { jog: stride(man, 'Jog_Fwd_Loop', BRAWL.jog, RUN.jog), sprint: stride(man, 'Sprint_Loop', RUN.sprint, RUN.sprint), womanJog: woman ? stride(woman, 'Jog_Fwd_Loop', BRAWL.jog, RUN.jog) : null };
    // Which legs for which speed (NPC.runAt): the walk under a trot, the jog, the sprint only flat out and near its
    // own pace; and a speed wavering about a change does not flick between two.
    { const m = man, k = m.scale, upd = m.update; m.update = () => {}; m.gait = null;
      const at = (v, flat) => (m.runAt(v * k, flat) ? [m.gait, r2(m.current.getEffectiveTimeScale())] : ['none', 0]);
      const seq = [at(0.2), at(1.0), at(1.5), at(2.0), at(1.5), at(1.2), at(3.0), at(4.5), at(4.5, true), at(3.4, true), at(3.0, true), at(3.5, true)];
      out.gaits = { names: seq.map((g) => g[0]).join(' '), rates: seq.map((g) => g[1]) };
      m.update = upd; m.gait = null; m.mixer.stopAllAction(); m.currentName = ''; m.current = null; m.play('Idle_Loop', { fade: 0 }); }
    // Someone running 30 m off is animated every frame, someone walking there every other frame, and a runner 60 m
    // off every other frame (legs that move every other frame under a body that moves every frame look like sliding).
    { const m = man, upd = m.update; m.update = () => {};
      const cam = new T.PerspectiveCamera(60, 16 / 9, 0.1, 300); cam.position.set(0.5, 1.6, 24); cam.lookAt(0.5, 1, -40); cam.updateMatrixWorld(true);
      const fr = new T.Frustum().setFromProjectionMatrix(new T.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse));
      const shown = (z, run) => { m.obj.position.set(0.5, 0, z); if (run) m.runAt(3 * m.scale); else m.stepAt(1.2 * m.scale); let c = 0; for (let f = 0; f < 8; f++) if (m.animate(0, cam, fr, f, true)) c++; return c; };
      out.far = { runner30: shown(-6, true), walker30: shown(-6, false), runner60: shown(-36, true) };
      m.update = upd; m.gait = null; m.mixer.stopAllAction(); m.currentName = ''; m.current = null; m.play('Idle_Loop', { fade: 0 }); }

    // ---- 3. They look at you ----
    const n = man, X = 0.5, Z = -6;
    for (const m of folk) if (m !== n) { m.agent.teleport({ x: 38 + folk.indexOf(m), y: 0, z: 30 }); m.update = () => {}; m.obj.position.set(38 + folk.indexOf(m), 0, 30); }
    const realUpdate = n.update.bind(n); n.update = () => { n.obj.rotation.y = n.yaw; };
    n.state = 'act'; n.spot = { type: 'stand', approach: new V(X, 0, Z), yaw: 0, temp: true }; n.agent.teleport({ x: X, y: 0, z: Z }); n.obj.position.set(X, 0, Z); n.yaw = 0; n.play('Idle_Loop', { fade: 0 });
    const head = bone(n, 'Head');
    const stood = async (ang, d, looking) => { me(X + d * Math.sin(ang), Z + d * Math.cos(ang)); n.looking = looking; n.lookT = 60; const t0 = performance.now(); while (performance.now() - t0 < 1300) await raf();
      n.obj.updateWorldMatrix(true, true); const f = new V(0, 0, 1).applyQuaternion(head.getWorldQuaternion(new T.Quaternion())), e = P.camera.position, hp = head.getWorldPosition(new V()), to = new V(e.x - hp.x, e.y - hp.y, e.z - hp.z).normalize();
      return { off: r2(Math.acos(Math.max(-1, Math.min(1, f.dot(to))))), turned: r2(n.lookYaw || 0) }; };
    out.look = { side: await stood(0.8, 2.2, true), close: await stood(-0.9, 1.2, false), behind: await stood(2.8, 2.2, true), far: await stood(0.5, 7, true), notYet: await stood(0.6, 3, false) };
    n.lookT = 0.01; me(X + 3 * Math.sin(0.6), Z + 3 * Math.cos(0.6)); out.look.glance = await until(() => Math.abs(n.lookYaw || 0) > 0.3, 3000);

    // ---- 4. Running away: away from you, not past you ----
    { n.update = realUpdate; let toward = 0, gain = 0; const spots = [[0.5, -6], [0.5, 12], [-8, -2], [9, 6], [0.5, -18], [6, -12]], N = 6;
      for (let k = 0; k < N; k++) {
        const [x, z] = spots[k], ang = k * 2.4, q = a.onNav(x, 0, z), pp = a.onNav(x + Math.sin(ang) * 3, 0, z + Math.cos(ang) * 3);
        n.agent.teleport(q); n.obj.position.set(q.x, q.y, q.z); n.sheet.health = n.sheet.maxHealth; n.sheet.mendLimbs(1); n.calm = 20; me(pp.x, pp.z); await raf(); await raf();
        n.foe = P; n.runFrom(a); const d0 = Math.hypot(n.obj.position.x - P.pos.x, n.obj.position.z - P.pos.z); let min = d0; const t0 = performance.now();
        while (performance.now() - t0 < 2200) { await raf(); min = Math.min(min, Math.hypot(n.obj.position.x - P.pos.x, n.obj.position.z - P.pos.z)); }
        if (min < d0 - 0.4) toward++; gain += Math.hypot(n.obj.position.x - P.pos.x, n.obj.position.z - P.pos.z) - d0; n.settle(a);
      }
      out.flee = { toward, of: N, gain: r2(gain / N) }; }

    // ---- 5. A punch that reaches; a reload you can see; the gun's lag as you turn ----
    { const stand = (m, x, z) => { m.update = () => { m.mixer.update(0); }; m.state = 'act'; m.spot = { type: 'stand', approach: new V(x, 0, z), yaw: 0, temp: true }; m.timer = 99; m.foe = null; m.sheet.health = m.sheet.maxHealth; m.untouchable = false;
        m.agent.teleport({ x, y: 0, z }); m.agent.resetMoveTarget(); m.obj.position.set(x, 0, z); m.yaw = 0; m.obj.rotation.y = 0; m.body.setEnabled(true); m.body.setTranslation({ x, y: 0.975, z }, true); m.play('Idle_Loop', { fade: 0 }); };
      stand(n, X, Z); me(X, Z + 1.05); await wait(200); B.fists = true; P.fistsUp = true; P.lockOn(n); await wait(500); P.punchCool = 0; Math.random = () => 0.5;
      const hand = bone({ obj: B.person.obj }, 'hand_l'), hr = bone({ obj: B.person.obj }, 'hand_r');
      // (The game's time is slowed to a quarter while the blow is watched: at the test machine's six frames a second the
      // moment the arm is straight falls between two frames. Two jabs, one after the other, so that each hand is measured:
      // which hand leads depends on what was thrown before, and they do not reach quite alike.)
      const jab = async () => {
        let best = 9; P.lastPunch = null; P.punchCool = 0; P.attack('light', 'head'); const t0 = performance.now(); __wl.pace = 0.25;
        while (performance.now() - t0 < 3600) { await raf(); n.obj.updateWorldMatrix(true, true); B.person.obj.updateWorldMatrix(true, true); const h = head.getWorldPosition(new V()); for (const b of [hand, hr]) { const w = b.getWorldPosition(new V()); if (Math.abs(w.y - h.y) < 0.25) best = Math.min(best, Math.hypot(w.x - h.x, w.z - h.z)); } }
        __wl.pace = 1; return { best: r2(best), side: P.punchSide ?? null, hit: !!P.lastPunch?.res?.hit };
      };
      const j1 = await jab(); n.sheet.health = n.sheet.maxHealth; stand(n, X, Z); me(X, Z + 1.05); await wait(900); const j2 = await jab();
      Math.random = dice; out.punch = { wristFromHead: Math.max(j1.best, j2.best), each: [j1.best, j2.best], sides: [j1.side, j2.side], hit: j1.hit && j2.hit, reach: __wl.REACH.reach }; P.unlock(); B.fists = false; P.fistsUp = false; n.sheet.health = n.sheet.maxHealth; stand(n, 38, 34); await wait(300);
      me(X, 10); if (!P.sheet.count('revolver')) P.sheet.add('revolver'); P.sheet.add('rounds', 12); P.blow = null; P.punchCool = 0; await wait(400); await until(() => P.draw(true) || P.armed, 3000); await wait(600); P.gun.loaded = 0; P.gun.cool = 0; P.reload();
      await until(() => P.gun.reloading > 0 && P.gun.reloading < __wl.GUNS.revolver.reload * 0.55, 3000); await raf();
      { // where the gun is in your view: metres to the right, up and ahead of your eyes (worked out from where the camera is now), and on the screen
        const cam = P.camera; cam.updateMatrixWorld(true); const inv = new T.Matrix4().copy(cam.matrixWorld).invert(), w = new V().setFromMatrixPosition(B.gunObj.matrix), c = w.clone().applyMatrix4(inv), g = c.clone().applyMatrix4(cam.projectionMatrix);
        out.reload = { x: r2(g.x), y: r2(g.y), right: r2(c.x), up: r2(c.y), ahead: r2(-c.z), shown: !!B.gunObj.visible, left: !!B.arm?.l && B.arm.l.w > 0.5, armed: P.armed, loading: r2(P.gun.reloading), held: !!P.held, sitting: !!P.sitting, view: __wl.viewing?.() ?? null, scale: r2(B.scale || 1),
          rw: r2(B.arm?.r?.w ?? -1), act: B.act?.name ?? B.act?.kind ?? (B.act ? 'some' : null), wantAt: B.gunAt ? (() => { const q = B.gunAt.p.clone().applyMatrix4(inv); return [r2(q.x), r2(q.y), r2(-q.z)]; })() : null, hand: (() => { const q = B.arm.r.hand.getWorldPosition(new V()).applyMatrix4(inv); return [r2(q.x), r2(q.y), r2(-q.z)]; })(),
          swim: !!P.swimming, down: !!P.down, vault: !!P.vaulting, lock: !!P.lock, fists: !!B.fists, pitch: r2(P.pitch), yaw: r2(P.yaw), eye: r2(P.eye), bodyShown: !!B.person?.obj?.visible, crippled: P.sheet.crippled ? JSON.stringify(P.sheet.crippled) : null }; }
      // The cylinder (D-090): half way through the loading it is swung out to the left of the gun, and the backs of
      // the rounds put in so far show in it; a round is seen in the left hand on its way; it shuts with all six in.
      { const Gs = B.gunShape?.userData.gun, C = __wl.gunInfo.cylinder, seen = () => Gs.rounds.filter((x) => x.visible).length, mid = { out: r3(C.at.x - Gs.crane.position.x), shown: seen(), going: B.loadN };
        let carried = false, most = seen(); while (P.gun.reloading > 0) { await raf(); carried = carried || !!B.roundObj?.visible; most = Math.max(most, seen()); }
        await wait(250); const turned0 = Gs.want;
        P.gun.cool = 0; P.pitch = 0.2; P.syncCamera(); P.fire(); await raf();
        out.cylinder = { chambers: Gs.rounds.length, mid, carried, shut: r3(C.at.x - Gs.crane.position.x), full: seen(), loaded: P.gun.loaded + 1, turnsWithAShot: r2((turned0 - Gs.want) / (Math.PI * 2 / Gs.rounds.length)), spent: B.spent, across: r3(C.r * 2) }; }
      await until(() => P.gun.reloading <= 0, 3000); await wait(200);
      { let most = 0; const t1 = performance.now(); while (performance.now() - t1 < 500) { await raf(); P.yaw += 0.1; P.syncCamera(); most = Math.max(most, Math.abs(B.sway?.x || 0)); } await wait(500); out.sway = { most: r3(most), limit: SWAY.most, back: r3(Math.abs(B.sway?.x || 0)) }; }
      P.holster();
      // The view's springs after a knock, worked in frames of a tenth of a second as a slow machine would: they settle.
      // (Before D-083 they grew by two thirds every such frame.)
      { const K = P.kick, was = { ...K }; K.pitch = K.vp = K.roll = K.vr = K.yaw = K.vy = 0; P.jolt(0, -1, 1); let most = 0;
        for (let i = 0; i < 20; i++) { P.viewTick(0.1); most = Math.max(most, Math.abs(K.pitch) + Math.abs(K.roll) + Math.abs(K.yaw)); }
        out.springs = { most: r3(most), left: r3(Math.abs(K.pitch) + Math.abs(K.roll) + Math.abs(K.yaw)) }; Object.assign(K, was, { pitch: 0, vp: 0, roll: 0, vr: 0, yaw: 0, vy: 0 }); } }

    // ---- 6. The town for forty seconds: nobody turns on the spot in a frame, nobody stands stuck behind somebody ----
    { await __wl.go('town'); __wl.director.setEnabled(true); __wl.setTime(12); await wait(1500); for (let i = 0; i < 24; i++) await raf();    // (by frames as well as by the clock: on a busy machine the hour's change had not put everyone in place after 1.5 s, and being put there was counted as a jump)
      me(0.5, 2);
      const ar = __wl.area, S = new Map(), n0 = ar.npcs.length; let worstTurn = 0, longest = 0, frames = 0, jumps = 0, last = performance.now(), gdt = 0; const t0 = last, jumped = [];
      // (Turning is judged by the game's own time for the frame it turned in, not the clock's: the game draws every other refresh.)
      const upd = ar.update.bind(ar); ar.update = (d, ...r) => { gdt += d; return upd(d, ...r); };
      while (performance.now() - t0 < 40000) { await raf(); const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000), turned = gdt; gdt = 0; last = now; frames++;
        for (const m of ar.npcs) { if (!m.agent || m.left) continue; const p = m.obj.position; let s = S.get(m); if (!s) { S.set(m, { x: p.x, z: p.z, yaw: m.yaw, still: 0, state: m.state }); continue; }
          const walking = m.state === 'walk' || m.state === 'stroll', was = s.state === 'walk' || s.state === 'stroll', d = Math.hypot(p.x - s.x, p.z - s.z), dy = Math.abs(Math.atan2(Math.sin(m.yaw - s.yaw), Math.cos(m.yaw - s.yaw)));
          const standing = m.state === 'act' && m.spot?.type !== 'sit' && m.spot?.type !== 'sleep';
          if (turned > 0.004 && ((walking && was) || (standing && (was || s.state === 'act')))) worstTurn = Math.max(worstTurn, dy / turned);
          if (walking && was) { if (d > 0.6 && d > turned * 6) { jumps++; if (jumped.length < 4) jumped.push({ who: m.person || 'filler ' + m.index, far: r2(d), in: r3(turned), from: [r2(s.x), r2(s.z)], to: [r2(p.x), r2(p.z)], state: m.state, t: r2((now - t0) / 1000) }); }     // (further than anyone could have gone in the game's time since the last look)
            s.still = d / dt < 0.12 ? s.still + dt : 0; longest = Math.max(longest, s.still); } else s.still = 0;
          s.x = p.x; s.z = p.z; s.yaw = m.yaw; s.state = m.state; } }
      ar.update = upd;
      out.town = { people: __wl.area.npcs.length, worstTurn: r2(worstTurn), limit: GAIT.turn, longestStuck: r2(longest), jumps, jumped, steppedRound: [...S.keys()].reduce((t, m) => t + (m.sidesteps || 0), 0), fps: Math.round(frames / 40) }; }
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- put everything back as it was ----
  Math.random = dice; __wl.sound.on = soundWas; __wl.pace = 1; P.bob.on = bobWas; P.keys.clear(); P.holster(); P.unlock(); __wl.body.fists = false; P.fistsUp = false; P.sheet.health = P.sheet.maxHealth;
  { const k = JSON.parse(packWas); P.sheet.pack = new Map(Object.entries(k.pack)); P.gun.loaded = gunWas; }
  { const m = JSON.parse(memoryWas), W = __wl.witness.state; for (const k of Object.keys(W)) delete W[k]; Object.assign(W, m); }
  __wl.setTime(9); __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  return out;
})()

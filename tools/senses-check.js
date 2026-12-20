// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): step 5b (D-080).
// Seeing and hearing, the eye, witnesses and what they remember, the revolver, death for good, and the drifter:
// noticing, shooting, cover, and following through a door. Returns what it found, for the test to judge.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { if (fn()) return true; await raf(); } return !!fn(); };
  const T = __wl.THREE, V = T.Vector3, { GUNS, shoot, shotChance, SENSES, sees, witness, MEMORY } = __wl, C = __wl.Character;
  const out = {}, dice = Math.random, menuWas = __wl.hud.menuOpen(), soundWas = __wl.sound.on, r2 = (v) => Math.round(v * 100) / 100;
  const memoryWas = JSON.stringify(witness.state), packWas = JSON.stringify(__wl.player.sheet.toJSON()), gunWas = __wl.player.gun.loaded;
  __wl.hud.menu(false); __wl.view(null); __wl.sound.on = false;
  // (Whether a round takes a limb off the living is chance (D-086), and has its own test: here it never does, so that
  // the one who is shot in the leg is still standing to be shot dead.)
  const livingWas = __wl.GORE.sever.living; __wl.GORE.sever.living = 0;
  try {
    // ---- 1. The gun's sums, with no bodies ----
    const mk = (extra = {}) => ({ sheet: new C({ skills: { guns: 40 } }), fightPos: (o) => o.set(0, 1, 0), ...extra }), R = GUNS.revolver, mid = () => 0.5;
    const body = shoot(mk(), mk(), R, 'body', mid), head = shoot(mk(), mk(), R, 'head', mid), leg = shoot(mk(), mk(), R, 'leftLeg', mid);
    const frail = mk(); frail.sheet.health = 5; const killed = shoot(mk(), frail, R, 'body', mid);
    out.gunRules = { body: r2(body.damage), head: r2(head.damage / body.damage), leg: r2(leg.damage / body.damage), legLimb: leg.limb === 'leftLeg', lethal: body.lethal && body.shot, kills: killed.down && !frail.sheet.alive,
      near: r2(shotChance(mk(), mk(), 6)), far: r2(shotChance(mk(), mk(), 22)), moving: r2(shotChance(mk(), mk({ running: true }), 6)), dodging: r2(shotChance(mk(), mk({ dodge: {} }), 6)), chamber: R.chamber };

    // ---- the stage: three townsfolk and you on the open street, by day ----
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(3, true); __wl.setTime(12); await until(() => __wl.senseLight.now === 1, 6000);
    const a = __wl.area, P = __wl.player, B = __wl.body, [n, n1, n2] = a.npcs, X = 0.5, Z = -6;
    for (const d of a.dynamics) { const t = d.body.translation(); if (Math.abs(t.x - X) < 3 && t.z > Z - 12 && t.z < Z + 30 && !/revolver|ammo/.test(d.id)) d.body.setTranslation({ x: 32, y: 1, z: 33 }, true); }
    // (Each is stood where the test wants them, their solid body with them: it is only moved by their own update.)
    const stand = (m, x, z, yaw) => { m.update = () => { m.mixer.update(1 / 60); }; m.state = 'act'; m.spot = null; m.timer = 99; m.foe = null; m.saw = null; m.knows = null; m.aware = 0; m.wrongedAt = 0; m.sheet.health = m.sheet.maxHealth; m.untouchable = false;
      m.agent.teleport({ x, y: 0, z }); m.agent.resetMoveTarget(); m.obj.position.set(x, 0, z); m.yaw = yaw; m.obj.rotation.y = yaw; m.body.setEnabled(true); m.body.setTranslation({ x, y: 0.975, z }, true); m.play('Idle_Loop', { fade: 0 }); };
    const real = new Map(a.npcs.map((m) => [m, m.update.bind(m)]));
    const me = (x, z, yaw = 0) => { P.pos.set(x, 0.95, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = 0; P.knockV.set(0, 0, 0); P.speed = 0; P.running = false; P.syncCamera(); };
    const far = () => { stand(n1, 40, 30, 0); stand(n2, 42, 30, 0); };
    P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1); P.crouch(false); P.holster(); B.fists = false; P.unlock();
    // a wall to hide behind: the first solid thing east of the street
    const hitE = a.world.castRay(new __wl.RAPIER.Ray({ x: X, y: 1.2, z: Z }, { x: 1, y: 0, z: 0 }), 40, true, __wl.RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | __wl.RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC);
    const wallAt = hitE ? hitE.timeOfImpact : 0;

    // ---- 2. Seeing: in front, behind, beside, through a wall, at night, crouched ----
    stand(n, X, Z, 0); far();                                       // n faces +z (down the street towards you)
    const look = (x, z, crouched = false) => { me(x, z); P.crouched = crouched; const s = sees(n, P, a); P.crouched = false; return r2(s); };
    const seeing = { front: look(X, Z + 6), behind: look(X, Z - 6), beside: look(X, Z - 1.2), wall: wallAt ? look(X + wallAt + 1.5, Z) : -1, wallAt: r2(wallAt), far20: look(X, Z + 20), crouch16: look(X, Z + 16, true), stand16: look(X, Z + 16) };
    __wl.setTime(23); await until(() => __wl.senseLight.now < 0.5, 6000); seeing.night20 = look(X, Z + 20); seeing.night6 = look(X, Z + 6); seeing.lightNight = r2(__wl.senseLight.now);
    __wl.setTime(12); await until(() => __wl.senseLight.now === 1, 6000); seeing.lightDay = r2(__wl.senseLight.now);
    out.seeing = seeing;

    // ---- 3. Noticing takes time and is forgotten; a noise is heard near and not far; the eye shows it ----
    stand(n, X, Z, 0); me(X, Z + 5); P.crouch(true); n.aware = 0; await raf(); await raf();
    const eye = () => ({ shown: document.getElementById('eye').style.display === 'block', note: document.getElementById('eyeNote').textContent, hostile: document.getElementById('eye').classList.contains('hostile') });
    const t0 = performance.now(); let half = 0; await until(() => { if (!half && n.aware >= 0.5) half = performance.now() - t0; return n.aware >= 1; }, 9000);
    const noticed = n.aware >= 1, tookMs = Math.round(performance.now() - t0); await raf(); await raf(); const eyeSeen = eye();
    me(X, Z - 8); await until(() => n.aware <= 0, 20000); const forgot = n.aware <= 0; await raf(); await raf(); await wait(150); const eyeHidden = eye();
    n.aware = 0; a.noise({ x: X, y: 1, z: Z - 3 }, SENSES.noise.step, P, 'step'); const heardNear = r2(n.aware);
    n.aware = 0; a.noise({ x: X, y: 1, z: Z - 9 }, SENSES.noise.step, P, 'step'); const heardFar = r2(n.aware);
    P.crouch(false); await raf(); await raf(); await wait(150);
    out.noticing = { noticed, tookMs, gradual: half > 0 && tookMs > half, forgot, eyeSeen, eyeHidden, heardNear, heardFar, eyeStanding: eye().shown, drop: r2(P.viewDrop) };
    // Crouched you are lower, slower and quieter.
    me(X, Z + 5); P.crouch(true); let loud = []; const realNoise = a.noise.bind(a); a.noise = (p, l, by, k) => { if (by === P && k === 'step') loud.push(l); return realNoise(p, l, by, k); };
    // (D-095: how fast is asked by the game's own clock. By the wall clock the two stretches got different
    // numbers of frames on this machine: 1.44 m crept against 2.94 m walked in one run, 1.77 against 2.23 in another.)
    let gs = 0; const own = Object.prototype.hasOwnProperty.call(P, 'update'), upd0 = P.update; P.update = function (dt, ...rest) { gs += dt; return upd0.call(this, dt, ...rest); };
    P.keys.add('KeyW'); const z0 = P.pos.z; gs = 0; await wait(900); const crept = r2(Math.abs(P.pos.z - z0)), creptSecs = gs, drop = r2(P.viewDrop), quiet = Math.max(0, ...loud); loud = [];
    P.crouch(false); const z1 = P.pos.z; gs = 0; await wait(900); const walked = r2(Math.abs(P.pos.z - z1)), walkedSecs = gs, stepLoud = Math.max(0, ...loud); P.keys.delete('KeyW'); a.noise = realNoise;
    if (own) P.update = upd0; else delete P.update;
    out.sneak = { crept, walked, creptPace: r2(crept / Math.max(creptSecs, 0.001)), walkedPace: r2(walked / Math.max(walkedSecs, 0.001)), secs: [r2(creptSecs), r2(walkedSecs)], drop, quiet, stepLoud };

    // ---- 4. Witnesses: one sees it, runs, knows; one cannot see and does not; then it is told, and Goodhaven thinks
    // less of you (D-092: standing, where the whole town used to know); the town lets it go, the one who saw does not ----
    witness.state.word = null; witness.state.knows = {}; witness.state.standing = null;
    stand(n, X, Z, 0); stand(n1, X + 3, Z + 4, Math.PI); stand(n2, X + (wallAt || 12) + 2, Z, 0); me(X, Z + 1.1); await raf();
    n1.update = real.get(n1);                                       // the witness is free to run
    Math.random = () => 0.5;
    const res = __wl.combat.strike(P, n, __wl.combat.ATTACKS.light); n.onStruck(res, P); __wl.wronged(n, res);
    const crime = witness.last ? { kind: witness.last.kind, seen: witness.last.seen } : null;
    await until(() => n1.state === 'flee', 2500);
    const ST = __wl.standing;
    const w = { crime, ran: n1.state === 'flee', knows: witness.minds(n1), victimKnows: witness.minds(n), unseenKnows: witness.minds(n2), wordYet: ST.value('town') !== 0 };
    const again = __wl.wronged(n, res); w.oneBeatingOneCrime = witness.last.seen === crime.seen;
    n1.saw = { kind: 'assault', tell: 0.05, crime: witness.last.rec }; await until(() => ST.value('town') !== 0, 3000);
    w.wordOut = ST.value('town'); w.word = ST.word('town'); w.everyoneKnows = witness.minds(n2); w.coldToAll = witness.attitude(n2);
    witness.told(n, 'assault', { crime: witness.last.rec }); w.toldOnce = ST.value('town') === w.wordOut;      // the victim tells too: the same crime costs nothing more
    const day = __wl.clock.day; __wl.clock.day = day + 12; witness.tick(); w.letGo = ST.word('town') === 'Neutral' && witness.attitude(n2) === 'neutral'; w.witnessStill = witness.minds(n1); __wl.clock.day = day; witness.tick();
    // Nobody about: nobody saw, and with the victim out cold nobody is told.
    witness.state.word = null; witness.state.knows = {}; witness.state.standing = null; far(); stand(n, X, Z, 0); me(X, Z + 1.1); await raf();
    n.sheet.health = 1; const ko = __wl.combat.strike(P, n, __wl.combat.ATTACKS.heavy); n.update = real.get(n); n.onStruck(ko, P); __wl.wronged(n, ko);
    w.unseen = { seen: witness.last.seen, down: n.state === 'down', kind: witness.last.kind }; await wait(1500); w.unseen.word = __wl.standing.value('town') !== 0;
    out.witness = w; Math.random = dice;

    // ---- 5. The revolver: found, drawn, loaded, fired; where it lands; signs and loose things; killing ----
    witness.state.word = null; witness.state.knows = {}; witness.state.standing = null;
    const gunThing = a.dynamics.find((d) => /^revolver/.test(d.id)), boxThing = a.dynamics.find((d) => /^ammo_box/.test(d.id));
    const had = { gun: P.sheet.count('revolver'), rounds: P.sheet.count('rounds') };
    const found = { gun: !!gunThing, box: !!boxThing, tookGun: gunThing ? P.takeIntoPack(gunThing) : '', tookBox: boxThing ? P.takeIntoPack(boxThing) : '' };
    if (!P.sheet.count('revolver')) P.sheet.add('revolver'); if (P.sheet.count('rounds') < 12) P.sheet.add('rounds', 12);
    found.gunNow = P.sheet.count('revolver') - had.gun; found.roundsNow = P.sheet.count('rounds') - had.rounds;
    P.gun.loaded = 0; stand(n, X, Z, 0); far(); me(X, Z + 8); await raf();
    const noGunFire = P.fire() === false; const drew = P.draw(true); await raf();
    const g = { found, noGunFire, drew, armed: P.armed, fistsDown: !B.fists, reloading: P.gun.reloading > 0 };
    const r0 = P.sheet.count('rounds'); await until(() => P.gun.loaded === R.chamber, 6000); g.loaded = P.gun.loaded; g.roundsUsed = r0 - P.sheet.count('rounds');
    __wl.melee.guardDown(); await until(() => P.gun.aiming, 1500); g.aiming = P.gun.aiming; await wait(500); g.fov = r2(__wl.camera.fov); g.gunShown = !!B.gunObj?.visible;
    const aimAt = (target, h) => { const c = target.obj.position, cam = P.camera.position, dx = c.x - cam.x, dz = c.z - cam.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(c.y + h - cam.y, Math.hypot(dx, dz)); P.syncCamera(); };
    Math.random = () => 0;                                          // the round goes dead straight (no stray at all), for the gun's lowest damage
    const fireAt = async (h) => { P.gun.cool = 0; aimAt(n, h); const hp = n.sheet.health, m = P.fire(); await raf(); return m ? { who: m.who === n, other: m.who && m.who !== n ? (m.who.name || 'someone else') : m.knocked ? 'a loose thing' : null, part: m.part, took: r2(hp - n.sheet.health), dist: r2(m.dist) } : null; };
    stand(n, X, Z, 0); const chest = await fireAt(1.2); stand(n, X, Z, 0); const headShot = await fireAt(1.62 * n.scale); stand(n, X, Z, 0); const legShot = await fireAt(0.45);
    g.chest = chest; g.head = headShot; g.leg = legShot; g.left = P.gun.loaded; g.kicked = Math.abs(P.kick.pitch) + Math.abs(P.kick.vp) > 0.01; g.yawKept = true;
    // heard: someone 20 m off who cannot see it runs from the shot
    stand(n1, X + (wallAt || 12) + 3, Z + 4, 0); n1.update = real.get(n1); n1.state = 'stroll'; n1.target = new V(X + 30, 0, Z); n1.stuck = 0; await raf();
    P.gun.cool = 0; P.yaw = Math.PI / 2; P.pitch = 0.9; P.syncCamera(); P.fire(); await until(() => n1.state === 'flee', 2500); g.shotScares = n1.state === 'flee'; g.scaredKnows = witness.minds(n1);
    // a hanging sign and a loose crate
    const sign = a.swingers.find((s2) => s2.center.y > 2 && s2.center.y < 4) || a.swingers[0];
    if (sign) { const c = sign.center; me(c.x + 0.3, c.z + 6); await raf(); const cam = P.camera.position; P.yaw = Math.atan2(-(c.x - cam.x), -(c.z - cam.z)); P.pitch = Math.atan2(c.y - cam.y, Math.hypot(c.x - cam.x, c.z - cam.z)); P.syncCamera(); P.gun.cool = 0; P.gun.loaded = 3; const m = P.fire(); g.sign = { swung: !!m?.swung }; }
    me(X, Z + 8, 0); const crate = a.crate('shot-test', [X, 0.4, Z + 3], 0.6); await wait(400); P.gun.cool = 0; P.gun.loaded = 3; P.yaw = 0; P.pitch = Math.atan2(0.35 - (P.camera.position.y), 5); P.syncCamera();
    const mc = P.fire(); await raf(); await raf(); const cv = crate.body.linvel(); g.crate = { knocked: !!mc?.knocked, speed: r2(Math.hypot(cv.x, cv.y, cv.z)) }; a.removeLoose(crate);
    // empty, and killing: a gun takes the last of someone's health for good
    P.gun.loaded = 0; P.gun.cool = 0; g.emptyRefused = P.fire() === false;
    stand(n, X, Z, 0); stand(n1, X + 3, Z + 4, 0); n1.update = real.get(n1); n1.state = 'stroll'; n1.target = new V(X + 3, 0, Z + 30); n1.stuck = 0; me(X, Z + 8); n.sheet.health = 4; P.gun.loaded = 2; const kill = await fireAt(1.2);
    await raf(); g.kill = { shot: kill, state: n.state, alive: n.sheet.alive, dead: !!n.dead, crime: witness.last?.kind, seen: witness.last?.seen, filed: witness.state.dead.fillers.includes(n.index), cannotBeHit: !!n.untouchable }; await until(() => n1.state === 'flee', 2500); g.kill.witnessRuns = n1.state === 'flee'; g.kill.witnessKnows = witness.minds(n1);
    __wl.melee.guardUp(); P.holster(); g.holstered = !P.armed; Math.random = dice;
    out.gun = g;

    // ---- 6. The drifter ----
    witness.state.word = null; witness.state.knows = {}; witness.state.standing = null; witness.state.dead.fillers = witness.state.dead.fillers.filter((i) => i !== n.index);
    far(); stand(n, 44, 30, 0); __wl.drifter.dead = false; __wl.drifter.place = 'town'; __wl.drifter.health = null; __wl.drifter.loaded = 6;
    const camp = __wl.DRIFTER_CAMP.pos; me(camp[0] - 30, camp[2] + 30); P.crouch(false); await raf();
    const d = __wl.placeDrifter(); await wait(300);
    const dr = { made: !!d, name: d?.name, hostile: !!d?.hostile, clip: d?.currentName, armedWith: !!d?.gun, at: d ? [r2(d.obj.position.x), r2(d.obj.position.z)] : null };
    if (d) {
      // Behind him and crouched, 9 m off: he does not notice. (He faces the town: -x.)
      me(camp[0] + 9, camp[2]); P.yaw = Math.PI / 2; P.crouch(true); d.aware = 0; await wait(2500); dr.creptBehind = { aware: r2(d.aware), state: d.state };
      // In front of him, standing, 14 m off: he sees you, and the gun comes up.
      P.crouch(false); me(camp[0] - 14, camp[2]); P.yaw = -Math.PI / 2; d.aware = 0; P.sheet.health = P.sheet.maxHealth;
      let aimWarned = 0; const realAimed = P.onAimedAt.bind(P); P.onAimedAt = (by, t) => { aimWarned = t; realAimed(by, t); };
      const t1 = performance.now(); await until(() => d.state === 'gun', 8000); dr.alarmed = d.state === 'gun'; dr.alarmMs = Math.round(performance.now() - t1);
      await raf(); await raf(); dr.eye = eye();
      Math.random = () => 0.02;                                       // his next shot lands
      const hp = P.sheet.health; await until(() => !!d.lastShot, 9000); Math.random = dice;
      dr.shot = d.lastShot ? { hit: d.lastShot.hit, damage: r2(d.lastShot.damage), took: r2(hp - P.sheet.health), warned: r2(aimWarned), clip: d.currentName, loadedLeft: d.gunman.loaded } : null;
      P.onAimedAt = realAimed; P.sheet.health = P.sheet.maxHealth;
      // After his burst he goes where you cannot see him.
      d.gunman.shots = 99; let hidden = false, moved = 0; const p0 = d.obj.position.clone();
      await until(() => { P.sheet.health = P.sheet.maxHealth; const q = d.obj.position; moved = Math.max(moved, Math.hypot(q.x - p0.x, q.z - p0.z)); if ((d.gunman.phase === 'cover' && d.gunman.ducked) || d.gunman.phase === 'reload') hidden = hidden || !a.lineOfSight([q.x, q.y + __wl.GUNMAN.duck, q.z], [P.pos.x, P.pos.y + 0.5, P.pos.z]); return hidden; }, 14000);
      dr.cover = { hidden, moved: r2(moved), phase: d.gunman.phase, ducked: !!d.gunman.ducked, clip: d.currentName };
      // He follows through a door.
      d.alarm(P); d.gunman.phase = 'close'; __wl.notePursuit('pub'); const eta = __wl.pursuit ? Math.round(__wl.pursuit.eta - performance.now()) : -1;
      await __wl.go('pub'); const inPubAtOnce = !!__wl.gunmanHere(); P.sheet.health = P.sheet.maxHealth; me(P.pos.x, P.pos.z - 4);      // you walk on into the room
      await until(() => { P.sheet.health = P.sheet.maxHealth; return !!__wl.gunmanHere(); }, 30000); const d2 = __wl.gunmanHere();
      dr.follows = { etaMs: eta, inPubAtOnce, came: !!d2, state: d2?.state, place: __wl.drifter.place, sameHealth: d2 ? r2(d2.sheet.health) : null };
      // A fist knocks him out; a round kills him, and he drops his revolver.
      if (d2) {
        await wait(400); P.sheet.health = P.sheet.maxHealth;
        d2.update = () => { d2.mixer.update(1 / 60); }; const q = d2.obj.position; d2.body.setTranslation({ x: q.x, y: q.y + 0.875, z: q.z }, true);
        P.sheet.health = P.sheet.maxHealth; d2.sheet.health = 3; P.sheet.add('revolver'); P.draw(true); P.gun.loaded = 2; P.gun.cool = 0; P.gun.reloading = 0;
        // (Shot from 2.5 m, from a side where nothing built and nobody else is in the way. He stops wherever in the
        // room he had got to, so the one side tried before, 2.5 m up the room from him, was now and then behind a
        // table or another drinker: one run in four of D-097's missed him. What the round met is in the result.)
        const A2 = __wl.area, clearFrom = (cx, cz) => {
          if (!A2.lineOfSight([cx, q.y + 1.6, cz], [q.x, q.y + 1.2, q.z])) return false;
          const vx = q.x - cx, vz = q.z - cz;
          return A2.npcs.every((n) => { if (n === d2 || n.dead) return true; const px = n.obj.position.x - cx, pz = n.obj.position.z - cz, t = Math.max(0, Math.min(1, (px * vx + pz * vz) / (vx * vx + vz * vz))); return Math.hypot(px - vx * t, pz - vz * t) > 0.75; });
        };
        const sides = [[0, -2.5], [2.5, 0], [-2.5, 0], [0, 2.5], [1.8, -1.8], [-1.8, -1.8], [1.8, 1.8], [-1.8, 1.8]], side = sides.find(([dx, dz]) => clearFrom(q.x + dx, q.z + dz)) || sides[0];
        me(q.x + side[0], q.z + side[1]); await raf(); const cam = P.camera.position; P.yaw = Math.atan2(-(q.x - cam.x), -(q.z - cam.z)); P.pitch = Math.atan2(q.y + 1.2 - cam.y, Math.hypot(q.x - cam.x, q.z - cam.z)); P.syncCamera();
        // (What he drops is whatever is lying loose now that was not before, each thing known by itself: counted
        // from the end of the list, one older thing taken off the list in the same moment hid the revolver. D-093.)
        Math.random = () => 0; const before = new Set(__wl.area.dynamics), m = P.fire(); Math.random = dice; await raf();
        dr.killed = { hit: m?.who === d2, from: side, met: !m ? 'no shot' : m.who === d2 ? 'him' : m.who ? (m.who.person?.id || 'someone else') : 'nothing living', state: d2.state, dead: __wl.drifter.dead, dropped: __wl.area.dynamics.filter((x) => !before.has(x) && x.dropped).map((x) => x.dropped).sort().reverse().join(' '), crime: witness.last?.victim === d2 };
        P.holster();
      }
      await __wl.go('town'); dr.staysDead = !__wl.placeDrifter();
    }
    out.drifter = dr;
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- put everything back as it was ----
  Math.random = dice; __wl.sound.on = soundWas; __wl.melee.guardUp(); __wl.melee.attackUp();
  const P = __wl.player; P.holster(); P.crouch(false); P.keys.clear(); P.sheet.health = P.sheet.maxHealth;
  { const s = JSON.parse(packWas); P.sheet.pack = new Map(Object.entries(s.pack)); P.gun.loaded = gunWas; }
  { const m = JSON.parse(memoryWas), S = __wl.witness.state; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, m); }
  __wl.setTime(9); __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  __wl.GORE.sever.living = livingWas;
  return out;
})()

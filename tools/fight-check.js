// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): the fighting rules,
// played out between the player, a townsperson and the creature (D-070). Returns what happened, for the test to judge.
// Dice are fixed while it runs (every blow lands, on the body), so the outcome is the same every time.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms)));
  const until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { if (fn()) return true; await wait(100); } return !!fn(); };
  const { strike, ATTACKS, FIGHT, hitChance, hitPower } = __wl.combat, C = __wl.Character, V = __wl.THREE.Vector3;
  const out = {};
  const dice = Math.random, menuWas = __wl.hud.menuOpen();
  __wl.hud.menu(false); __wl.view(null);      // a fight needs the game running: nobody lands a blow while the menu is open
  try {
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(8, true);   // eight ordinary people, the six away
    let a = __wl.area; const P = __wl.player;
    P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1);
    const flat = (u, v) => Math.hypot(u.x - v.x, u.z - v.z);
    // Stand the player `d` metres from a fighter, looking at the middle of its body.
    const face = (f, d = 1.05) => {
      const p = f.fightPos(new V()), feet = f.obj.position, ang = f.yaw ?? 0;
      const x = feet.x + Math.sin(ang) * d, z = feet.z + Math.cos(ang) * d;
      P.pos.set(x, feet.y + 0.9 + 0.02, z); P.body.setTranslation(P.pos, true); P.vy = 0;
      P.yaw = Math.atan2(-(p.x - x), -(p.z - z)); P.syncCamera();
      const c = __wl.camera.position; P.pitch = Math.atan2(p.y - c.y, Math.hypot(p.x - c.x, p.z - c.z)); P.syncCamera();
    };
    const punch = async (f) => { face(f); P.punchCool = 0; P.lastPunch = null; __wl.body.fists = true; const ok = P.punch(); await until(() => P.lastPunch, 1500); return { ok, ...(P.lastPunch || {}) }; };

    // 1. One sum for everyone: the same numbers give the same blow whoever throws it and whoever takes it.
    const seq = (list) => { let i = 0; return () => list[i++ % list.length]; };
    const mk = (attributes, skills) => new C({ attributes, skills });
    const A = mk({ strength: 6 }, { melee: 40 }), A2 = mk({ strength: 6 }, { melee: 40 }), T1 = mk({}), T2 = mk({});
    const b1 = strike({ sheet: A }, { sheet: T1 }, ATTACKS.punch, seq([0.1, 0.9, 0.5])), b2 = strike(A2, T2, ATTACKS.punch, seq([0.1, 0.9, 0.5]));
    const dog = a.creatures[0], someone = a.npcs.find((n) => n.agent);
    out.sum = {
      same: b1.hit && b2.hit && b1.damage === b2.damage && T1.health === T2.health && T1.health < T1.maxHealth,
      lands: strike(A, T1, ATTACKS.punch, seq([0.999])).hit === true,
      stronger: hitPower(mk({ strength: 9 })) > hitPower(mk({ strength: 3 })), nimble: hitChance(A, mk({ agility: 9 })) < hitChance(A, mk({ agility: 2 })),
      sheets: [P.sheet, dog?.sheet, someone?.sheet].every((s) => s instanceof C),
      limb: (() => { const t = mk({}); const r = strike(A, t, ATTACKS.punch, seq([0.1, 0.1, 0.5])); return r.limb && t.limbs[r.limb] < 1; })(),
    };
    Math.random = () => 0.5;          // from here every blow lands, on the body, for middling damage

    // 2. The dog at peace: it keeps to its patch; near it, it watches; nearer, it warns.
    out.dog = { kind: dog.name, health: dog.sheet.maxHealth, fromFile: __wl.creatureInfo('dog').fromFile, home: +flat(dog.obj.position, dog.home).toFixed(1) };
    const dp = dog.obj.position;
    P.pos.set(dp.x + 30, dp.y + 0.92, dp.z); P.body.setTranslation(P.pos, true); await wait(700);
    out.dog.far = dog.state;
    P.pos.set(dog.obj.position.x + 7.5, dp.y + 0.92, dog.obj.position.z); P.body.setTranslation(P.pos, true); await until(() => dog.state === 'watch', 2500);
    out.dog.near = dog.state;
    P.pos.set(dog.obj.position.x + 3.6, dp.y + 0.92, dog.obj.position.z); P.body.setTranslation(P.pos, true); await until(() => dog.state === 'warn', 2500);
    out.dog.close = dog.state; out.dog.unhurt = P.sheet.health === P.sheet.maxHealth;
    // Crowd it with the menu open and nothing lands; close the menu and it bites.
    const h0 = P.sheet.health;
    __wl.hud.menu(true); face(dog, 1.2); await wait(3200); out.dog.menuSafe = P.sheet.health >= h0; __wl.hud.menu(false);
    face(dog, 1.2); await until(() => P.sheet.health < h0, 6000);
    out.dog.crowded = { state: dog.state, bit: +(h0 - P.sheet.health).toFixed(1), panel: document.getElementById('foe').textContent.slice(0, 60) };

    // 3. You hit it: it takes the blow by the same sum, and turns on you.
    dog.rolled = 0; const d0 = dog.sheet.health, at0 = { x: dp.x, z: dp.z }, p1 = await punch(dog);
    out.punchDog = { threw: p1.ok, who: p1.who === dog, hit: !!p1.res?.hit, took: +(d0 - dog.sheet.health).toFixed(1), state: dog.state, foe: dog.foe === P };
    // (D-090: and it is seen to take it. A light blow knocks it sideways and back, held for a beat; a heavy one bowls
    // it over onto its side, where it lies a moment before it is up again.)
    { const raf = () => new Promise((f) => requestAnimationFrame(f)); let roll = 0; const t0 = performance.now(); while (performance.now() - t0 < 900 && dog.reel) { await raf(); roll = Math.max(roll, dog.rolled || 0); }      // (kept by the dog itself: a slow frame here missed the whole of it)
      out.punchDog.knocked = { roll: +roll.toFixed(2), slid: +Math.hypot(dp.x - at0.x, dp.z - at0.z).toFixed(2), over: false };
      dog.sheet.health = dog.sheet.maxHealth; const at1 = { x: dp.x, z: dp.z }; dog.knock({ hit: true, heavy: true, push: 1.2, stagger: 0.75 }, P); const beat = dog.hitStop || 0;
      let most = 0, lying = 0, frames = 0; const over = !!dog.reel?.over, t1 = performance.now(); while (performance.now() - t1 < 6000 && dog.reel) { await raf(); const z = Math.abs(dog.obj.rotation.z); most = Math.max(most, z); frames++; if (z > 1) lying++; }
      await raf(); await raf();
      out.punchDog.bowled = { over, beat, roll: +most.toFixed(2), lying, frames, slid: +Math.hypot(dp.x - at1.x, dp.z - at1.z).toFixed(2), up: Math.abs(dog.obj.rotation.z) < 0.05 && !dog.reel, alive: dog.sheet.alive };
      // (Back to where it was: the next part wants it with room to run inside its leash.)
      dog.agent.teleport(a.onNav(at0.x, dp.y, at0.z)); dog.slide.set(0, 0, 0); await raf(); await raf(); }
    // Badly hurt, it runs.
    dog.sheet.health = dog.sheet.maxHealth * FIGHT.fleeBelow + 1; await punch(dog);
    const from = flat(dog.obj.position, P.pos); await wait(1800);
    out.dogFlees = { state: dog.state, ran: +(flat(dog.obj.position, P.pos) - from).toFixed(1) };

    // 4. A townsperson who stands their ground: hit, they flinch, turn and hit back by the same sum.
    // (People out on the open street and square, where there is room to stand in front of them and room for them to run.)
    const open = (n) => Math.abs(n.obj.position.x) < 14 && n.obj.position.z > -30 && n.obj.position.z < 14 && Math.abs(n.obj.position.y) < 0.5;
    const calm = a.npcs.filter((n) => n.agent && open(n) && (n.state === 'walk' || n.state === 'stroll' || (n.state === 'act' && n.spot?.type === 'stand')));
    // (If fewer than two happen to be out in the open just now, two of the others are put there: the check is of the
    // fight, not of where eight people chose to walk.)
    for (const m of a.npcs) {
      if (calm.length >= 2) break;
      if (!m.agent || calm.includes(m) || m.person || m.gunman) continue;
      if (m.state === 'flee' || m.state === 'fight' || m.state === 'hit') m.settle(a);
      if (m.state === 'rise' || m.state === 'glide' || m.state === 'down') continue;
      m.offSpot(); const at = [[0.5, -6], [-2, 2]][calm.length];
      m.agent.teleport({ x: at[0], y: 0, z: at[1] }); m.obj.position.set(at[0], 0, at[1]); m.stroll(a); calm.push(m);
    }
    if (calm.length < 2) throw new Error(`only ${calm.length} of ${a.npcs.length} people could be put on the open street`);
    await wait(300);
    const bold = calm[0], shy = calm[1];
    bold.brave = true; bold.nerve = 0.6; shy.brave = false; shy.nerve = 0.4;      // (one who neither runs at a blow nor parries: D-136)
    const bh = bold.sheet.health, p2 = await punch(bold);
    const ph = P.sheet.health; out.person = { who: p2.who === bold, took: +(bh - bold.sheet.health).toFixed(1), first: bold.state };
    await until(() => { face(bold, 1.0); return P.sheet.health < ph - 1; }, 9000);
    out.person.then = bold.state; out.person.hitBack = +(ph - P.sheet.health).toFixed(1);
    // Knocked out at no health; up again after a while with some of it back.
    bold.cool = 9; bold.blow = null; bold.lunge = null; await wait(400);      // (between their blows, so yours is not knocked off its mark)
    bold.sheet.health = 1; const p3 = await punch(bold);
    out.knockOut = { down: bold.state === 'down' && !bold.sheet.alive, said: !!p3.res?.down, solid: bold.body.isEnabled() };
    bold.timer = 0.05; await until(() => bold.state !== 'down', 9000);
    out.knockOut.up = bold.state; out.knockOut.health = Math.round(bold.sheet.health); out.knockOut.solidAgain = bold.body.isEnabled();
    // One who runs instead.
    await punch(shy); await wait(900); const s0 = flat(shy.obj.position, P.pos); await wait(1800);
    out.runner = { state: shy.state, ran: +(flat(shy.obj.position, P.pos) - s0).toFixed(1) };

    // 5. The creature and a person, with no player in it: a new dog, hit by a townsperson, bites them back.
    a.removeCreatures();
    const dog2 = a.addCreature('dog', [bold.obj.position.x + 1.1, bold.obj.position.y, bold.obj.position.z]);
    P.pos.set(bold.obj.position.x, bold.obj.position.y + 0.92, bold.obj.position.z + 40); P.body.setTranslation(P.pos, true);
    // (Having watched you hit someone, they may still be keeping away from you: D-080. This part has no player in it.)
    bold.saw = null; if (bold.state === 'flee' || bold.state === 'fight' || bold.state === 'hit') { bold.settle(a); await wait(200); }
    bold.brave = true; bold.sheet.health = bold.sheet.maxHealth;
    const g0 = dog2.sheet.health, res = strike(bold, dog2, ATTACKS.punch); dog2.onStruck(res, bold);
    const n0 = bold.sheet.health; await until(() => bold.sheet.health < n0, 7000);
    out.dogAndPerson = { dogTook: +(g0 - dog2.sheet.health).toFixed(1), dogFoe: dog2.foe === bold, personTook: +(n0 - bold.sheet.health).toFixed(1), person: bold.state };
    // The dog dies at no health and stays where it fell, no longer solid.
    dog2.sheet.health = 1; const kill = strike(P, dog2, ATTACKS.punch); dog2.onStruck(kill, P); await wait(300);
    out.dogDies = { down: kill.down, state: dog2.state, solid: dog2.collider.isEnabled(), left: a.creatures.includes(dog2) };

    // 6. You, at no health in a fistfight: you black out and come to where you fell with some of your health back
    // (D-095: a knockout is not a death, and loads no save; what kills you is tools/save-check.js).
    a.removeCreatures();
    const hitter = a.npcs.find((n) => n.agent && n.sheet.alive && !n.person && !n.gunman), fell = P.feet(), placeWas = a.id, deathsWas = __wl.saves.deaths, loadWas = __wl.saves.restore.last;
    P.sheet.health = 1; let last = null; for (let i = 0; i < 12 && P.sheet.alive; i++) last = strike(hitter, P, ATTACKS.punch); P.onStruck(last, hitter);
    out.blackOut = { down: !!last?.down, lethal: !!last?.lethal, gone: !!P.gone, screen: document.getElementById('loadtext').textContent };
    await until(() => !P.gone && __wl.area && __wl.area !== a, 15000);
    a = __wl.area;
    out.blackOut.place = a.id; out.blackOut.samePlace = a.id === placeWas; out.blackOut.health = Math.round(P.sheet.health); out.blackOut.of = P.sheet.maxHealth; out.blackOut.back = !P.gone;
    out.blackOut.moved = +Math.hypot(P.feet()[0] - fell[0], P.feet()[2] - fell[2]).toFixed(1);
    out.blackOut.noSaveLoaded = __wl.saves.deaths === deathsWas && __wl.saves.restore.last === loadWas;
    out.blackOut.newDog = a.creatures.length === 1 && a.creatures[0].sheet.alive;
  } catch (e) { out.error = String(e?.stack || e).slice(0, 600); }
  Math.random = dice; __wl.hud.menu(menuWas);
  const P = __wl.player; P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1); __wl.body.fists = false;
  // (What the town saw you do in this test is not to be remembered by the tests that follow: D-080.)
  { const S = __wl.witness.state; S.word = null; S.knows = {}; S.standing = null; S.dead.named = []; S.dead.fillers = []; __wl.director.dead?.clear(); }
  return out;
})()

// Things that break, thrown things as blows, and Hold from the pack (step 5d, D-091). Run in the town by
// tools/smoke-test.mjs; returns numbers for it to judge.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  // (Waits are counted on the game's own clock, `ms` thousandths of a second of it: late in a whole run this machine
  // draws two or three frames a second, and a throw that takes 0.3 s to leave the hand and half a second to land was
  // not always over in six seconds of the wall's clock. Never longer than ten times that by the wall's.)
  let gt = 0;
  const until = async (ok, ms = 9000) => { const g0 = gt, t0 = performance.now(); while (gt - g0 < ms / 1000 && performance.now() - t0 < ms * 10) { if (ok()) return true; await raf(); } return !!ok(); };
  // (If the check before this one left the player blacked out, that is over before this one starts: a blackout
  // loads the town afresh two seconds later, under whatever is running by then. D-093.)
  for (let t0 = performance.now(); __wl.player.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = __wl.hud.menuOpen(); __wl.hud.menu(false); __wl.view?.(null);
  await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(8, true); await wait(600);
  const a = __wl.area, p = __wl.player, out = { breaks: {}, blows: {} };
  p.sheet.health = p.sheet.maxHealth;
  const update = p.update; p.update = function (dt, ...rest) { gt += dt; return update.call(this, dt, ...rest); };
  __wl.fireDice = () => 1;                                  // (no lantern's oil catches here: the fire has its own check)
  const C = __wl.combat, K = __wl.BREAKS, S = __wl.sound;
  // (The sounds played since `mark`: the log keeps the last 24.)
  const heard = (mark) => { const n = Math.min(24, (S.count || 0) - mark); return n > 0 ? S.log.slice(-n) : []; };
  // An open piece of street, nobody near, looking level along it.
  const at = { x: p.pos.x, y: p.pos.y, z: p.pos.z };
  p.unlock?.(); p.pitch = -0.1;
  const give = (kind) => { p.sheet.add(kind); return p.holdFromPack(kind); };
  // 1. Each kind that breaks, thrown at the ground a few metres off: gone, in pieces, with its own sound.
  for (const kind of ['bottle', 'mug', 'plate', 'jug', 'lantern', 'bowl']) {
    const was = { broken: a.broken || 0, shards: __wl.shards.count, n: a.dynamics.length, log: S.count || 0 };
    p.pitch = -0.35; p.syncCamera();
    // (A thing that should break and does not is thrown once more, and what became of the first is kept, `why`:
    // twice in the builds' runs, Dec 18 and Dec 19, the bottle was held, did not break, and was still there, and
    // nothing in a run alone has shown how. Whether it ever left the hand is the first thing to know. D-093.)
    let held, d, id, broke, tries = 0, why = null;
    for (;;) {
      held = give(kind); await wait(500);
      d = p.held; id = d?.id;
      let flew = false; const fly = p.letFly; p.letFly = function (...rest) { flew = true; return fly.apply(this, rest); };
      const threw = p.throwHeld();
      broke = await until(() => (a.broken || 0) > was.broken, kind === 'bowl' ? 2500 : 6000);
      delete p.letFly; await raf();
      if (broke || !K[kind] || tries++ > 0) break;
      const t = d?.body && a.dynamics.includes(d) ? d.body.translation() : null, v = t ? d.body.linvel() : null;
      why = { threw, flew, stillHeld: p.held === d, said: document.getElementById('toast').textContent.slice(0, 50), off: t ? +Math.hypot(t.x - p.pos.x, t.z - p.pos.z).toFixed(1) : null, up: t ? +t.y.toFixed(2) : null, speed: v ? +Math.hypot(v.x, v.y, v.z).toFixed(1) : null, asleep: t ? d.body.isSleeping() : null, down: !!p.down, gone: !!p.gone };
      if (p.held) p.putDown(); if (d && a.dynamics.includes(d)) a.removeLoose(d); await raf();
    }
    out.breaks[kind] = { held: held === true, broke, gone: !a.dynamics.some((x) => x.id === id), pieces: __wl.shards.count - was.shards, wanted: K[kind]?.pieces ?? 0,
      far: broke ? +Math.hypot(a.lastBreak.at.x - p.pos.x, a.lastBreak.at.z - p.pos.z).toFixed(1) : 0, sound: heard(was.log).find((k) => /^break/.test(k)) || null, wantSound: K[kind]?.sound ?? null, inPack: p.sheet.count(kind), tries, why };
    if (!broke && d && a.dynamics.includes(d)) a.removeLoose(d);
  }
  // The pieces come to rest on the ground.
  await until(() => __wl.shards.flying === 0, 5000);
  out.flying = __wl.shards.flying; out.shards = __wl.shards.count;
  // 2. Put down from the pack (not thrown), a thing does not break.
  { const was = a.broken || 0; p.sheet.add('plate'); p.pitch = 0; const r = p.dropFromPack('plate'); await wait(1800); out.dropped = { r, broke: (a.broken || 0) > was }; }
  // 3. The rule for a thrown thing (src/combat.js): how hard, and what it does, with the dice fixed.
  const T = C.THROWN, dummy = (speed) => ({ sheet: { alive: true, health: 100, hurt(n) { this.health -= n; return n; }, attributes: { agility: 5 }, hurtLegs: 0 }, speed, fightPos: (o) => o.set(0, 0, 0) });
  const me = { sheet: p.sheet };
  out.hard = { mug: C.thrownHard(0.8, 10), jug: C.thrownHard(2.5, 10), crate: C.thrownHard(30, 7) };
  const seq = (...v) => { let i = 0; return () => v[Math.min(i++, v.length - 1)]; };
  { const r = C.thrownStrike(me, dummy(4), 0.8, 10, 'leftLeg', seq(0.5, 0.5)); out.blows.trip = { hit: r.hit, tripped: !!r.tripped, floored: r.floored, damage: +r.damage.toFixed(1), limb: r.limb }; }
  { const r = C.thrownStrike(me, dummy(0), 0.8, 10, 'leftLeg', seq(0.5, 0.5)); out.blows.legStanding = { tripped: !!r.tripped, floored: r.floored }; }
  { const r = C.thrownStrike(me, dummy(0), 0.8, 10, 'head', seq(0.5, 0.01, 0.1)); out.blows.out = { out: !!r.out, floored: r.floored }; }
  { const r = C.thrownStrike(me, dummy(0), 0.8, 10, 'body', seq(0.5, 0.01)); out.blows.floor = { out: !!r.out, floored: r.floored }; }
  { const r = C.thrownStrike(me, dummy(0), 30, 7, 'body', seq(0.99, 0.3)); out.blows.crate = { floored: r.floored, damage: +r.damage.toFixed(1) }; }
  // 4. A bottle thrown at someone standing in front of you: it breaks on them, with the sound of glass on a body, and hurts a little.
  {
    const n = a.npcs.find((m) => m.agent && m.sheet.alive && !m.gunman && !m.person && m.state !== 'down');
    if (n) {
      const yaw = p.yaw, fx = -Math.sin(yaw), fz = -Math.cos(yaw), to = a.onNav(p.pos.x + fx * 3, p.pos.y - 0.9, p.pos.z + fz * 3);
      // (Held still where they are put: their own frame is stopped for the moment, their solid body moved by hand.)
      // (And nobody else near: now and then somebody running from the crockery came between, and the bottle broke on them, D-150.)
      for (const o of a.npcs.filter((m) => m !== n && Math.hypot(m.obj.position.x - p.pos.x, m.obj.position.z - p.pos.z) < 14)) a.removeNpc(o);
      const frame = n.update; n.update = () => {};
      n.agent.teleport(to); n.obj.position.set(to.x, to.y, to.z); n.body.setNextKinematicTranslation({ x: to.x, y: to.y + 0.9, z: to.z });
      await raf(); await raf(); await raf();
      const hp = n.sheet.health, was = { broken: a.broken || 0, log: S.count || 0 };
      p.yaw = Math.atan2(-(n.obj.position.x - p.pos.x), -(n.obj.position.z - p.pos.z)); p.pitch = 0.02; p.syncCamera();
      give('bottle'); await wait(700);                             // (the hand brings it to where it is held)
      p.throwHeld();
      await until(() => (a.broken || 0) > was.broken, 5000); await raf();
      out.onBody = { broke: (a.broken || 0) > was.broken, hurt: +(hp - n.sheet.health).toFixed(1), sound: heard(was.log).find((k) => /^break/.test(k)) || null, part: a.lastThrown?.part || null, on: a.lastBreak?.on === n, far: +Math.hypot(n.obj.position.x - p.pos.x, n.obj.position.z - p.pos.z).toFixed(1) };
      n.update = frame;
    }
  }
  delete p.update;
  p.pos.set(at.x, at.y, at.z); p.body.setTranslation(p.pos, true);
  { const S = __wl.witness.state; S.word = null; S.knows = {}; S.standing = null; S.dead.named = []; S.dead.fillers = []; __wl.director.dead?.clear(); }
  __wl.fireDice = null;
  __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  return out;
})()

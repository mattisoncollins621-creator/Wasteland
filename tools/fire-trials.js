// The fire-damage table measured in the game itself (D-093): people are set alight by the table's rules, four at a
// time, and the world is stepped without drawing until each is out or dead. Not part of the build's tests (it takes
// minutes): run alone with tools/view-shots.mjs and "evalFile", after setting window.__trials if the defaults
// (60 burns a case) are not wanted. tools/fire-tune.mjs plays the same cases out on paper; the two should agree.
(async () => {
  const cfg = Object.assign({ n: 60, dt: 1 / 20, most: 70, cases: ['classic', 'oil_lantern', 'molotov'], water: true, roll: true }, window.__trials || {});
  const a0 = __wl.area, out = { cfg, cases: {} }, V = __wl.THREE.Vector3;
  __wl.hud.menu(false); await __wl.go('town'); __wl.director.setEnabled(false); __wl.setTime(12); __wl.pace = 1e-6; __wl.view([0, 40, 0], [0, 0, -1]);
  const a = __wl.area, fire = __wl.fire, rnd = Math.random;
  __wl.drifter.dead = true; a.setFillers(0, true); a.wetSpots();
  // where there is no water to run to, and a line of places 4 to 34 m from where the water is deep enough
  const dry = [[-3, -6], [0.5, -6], [3.5, -6], [0.5, -10]];
  const wetLine = []; for (let z = 34; z > 2 && wetLine.length < 400; z -= 0.5) for (const x of [-40, -36, -32, -28]) { const p = a.onNav(x, 0, z); const g = a.waterNear(p, __wl.BURN.water); if (g && Math.hypot(p.x - x, p.z - z) < 0.6) { const d = Math.hypot(g.x - p.x, g.z - p.z); if (d >= 4 && d <= 34) wetLine.push({ x: p.x, y: p.y, z: p.z, d }); } }
  out.dryHasWater = dry.map(([x, z]) => !!a.waterNear(a.onNav(x, 0, z), __wl.BURN.water)).join(','); out.wetPlaces = wetLine.length;
  out.wetSpan = wetLine.length ? [Math.min(...wetLine.map((w) => w.d)).toFixed(1), Math.max(...wetLine.map((w) => w.d)).toFixed(1)] : null;
  let next = 200;
  const batch = (source, water) => {
    const R = source === 'classic' ? null : __wl.burnRules(source), ids = [next++, next++, next++, next++];
    fire.clear(); a.fillers.list = () => ids; a.setFillers(4, true);
    const folk = a.npcs.filter((n) => !n.person && !n.gunman), trials = [];
    folk.forEach((n, i) => {
      let at; if (water) { const w = wetLine[Math.floor(rnd() * wetLine.length)]; at = { x: w.x + (i - 1.5) * 0.8, y: w.y, z: w.z }; } else at = a.onNav(dry[i][0], 0, dry[i][1]);
      n.offSpot?.(); n.agent.teleport(at); n.agent.resetMoveTarget(); n.obj.position.set(at.x, at.y, at.z); n.state = 'stroll'; n.target = new V(at.x, at.y, at.z); n.stuck = 0; n.spot = null;
      const engulfed = !!R && rnd() < R.row.direct.engulfed, h0 = n.sheet.health;
      if (!n.ignite(null, 'body', R ? { rules: R, engulfed } : null)) return;
      fire.ignite(n);
      const g = n.burning.goal; trials.push({ n, engulfed, h0, d: g ? Math.hypot(g.x - at.x, g.z - at.z) : null, t: 0, done: false });
    });
    let t = 0;
    while (t < cfg.most && trials.some((T) => !T.done)) {
      __wl.step(cfg.dt); t += cfg.dt;
      for (const T of trials) if (!T.done) { const n = T.n, B = n.burning; if (!n.sheet.alive || n.state === 'dead') { T.done = true; T.died = true; T.t = t; T.rolls = B?.rolls ?? null; } else if (!B || B.out) { T.done = true; T.died = false; T.t = t; T.how = B?.how || 'out'; T.rolls = B?.rolls ?? null; T.lost = (T.h0 - n.sheet.health) / T.h0; } }
    }
    return trials.map(({ n, ...T }) => T);
  };
  const t0 = performance.now();
  for (const source of cfg.cases) for (const water of [false, true]) {
    if ((water && !cfg.water) || (!water && !cfg.roll) || (water && !wetLine.length)) continue;
    const all = []; while (all.length < cfg.n) { all.push(...batch(source, water)); await new Promise((r) => setTimeout(r, 0)); }
    const died = all.filter((T) => T.died).length, live = all.filter((T) => T.done && !T.died), eng = all.filter((T) => T.engulfed);
    out.cases[`${source} ${water ? 'water' : 'no water'}`] = { n: all.length, fatal: +(died / all.length).toFixed(3), unfinished: all.filter((T) => !T.done).length, engulfed: eng.length, engulfedFatal: eng.length ? +(eng.filter((T) => T.died).length / eng.length).toFixed(2) : null,
      plainFatal: all.length > eng.length ? +(all.filter((T) => !T.engulfed && T.died).length / (all.length - eng.length)).toFixed(2) : null, lost: live.length ? +(live.reduce((s, T) => s + T.lost, 0) / live.length).toFixed(2) : null,
      secs: +(all.reduce((s, T) => s + (T.t || 0), 0) / all.length).toFixed(1), rolls: +(all.reduce((s, T) => s + (T.rolls || 0), 0) / all.length).toFixed(2), how: [...new Set(live.map((T) => T.how))].join(','), meanD: water ? +(all.reduce((s, T) => s + (T.d || 0), 0) / all.length).toFixed(1) : null, noGoal: water ? all.filter((T) => T.d == null).length : null,
      raw: all.map((T) => [T.engulfed ? 1 : 0, T.d == null ? -1 : +T.d.toFixed(1), T.died ? 1 : 0, +(T.t || 0).toFixed(1), T.rolls ?? 0]) };
  }
  out.ms = Math.round(performance.now() - t0);
  return out;
})()

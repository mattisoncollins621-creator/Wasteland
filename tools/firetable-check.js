// The fire-damage table (D-093): off unless it is turned on; turned on, a direct hit and a splash each have the
// table's chance of setting someone alight and of engulfing them, each person gets one chance with each fire, a
// burn costs what the sums say, and the fire being all over someone no longer kills them by itself.
// Run in the page by tools/smoke-test.mjs (and alone by tools/view-shots.mjs with "evalFile"); returns what it found.
// (The world is stepped by the check itself, a twentieth of a second at a time: nothing here waits on the clock.)
(async () => {
  const out = { stage: 'start' }, r2 = (v) => Math.round(v * 100) / 100;
  const P = __wl.player, fire = __wl.fire, FR = __wl.fireRules, T = __wl.FIRE_DAMAGE_TABLE, W = __wl.witness;
  const menuWas = __wl.hud.menuOpen(), memoryWas = JSON.stringify(W.state), drifterWas = { ...__wl.drifter }, onWas = FR.on, paceWas = __wl.pace;
  // (If the check before this one left the player blacked out, that is over before this one starts: a blackout
  // loads the town afresh two seconds later, under whatever is running by then. D-093.)
  for (let t0 = performance.now(); __wl.player.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  __wl.hud.menu(false); __wl.view(null);
  const queue = (...v) => { const q = [...v]; __wl.fireDice = () => (q.length ? q.shift() : 0.999); return q; };
  const steps = (secs) => { for (let t = 0; t < secs - 1e-6; t += 0.05) __wl.step(0.05); };
  try {
    // ---- 0. As it ships: on (D-113), with no switch left in the menu, and Matt's numbers as he gave them ----
    const sel = document.getElementById('setFireTable');
    out.off = { on: onWas, setting: !!__wl.settings.fireTable, menu: sel ? sel.value : null,
      table: JSON.stringify(T) === JSON.stringify({ molotov: { direct: { ignite: 0.9, engulfed: 0.5 }, splash: { ignite: 0.35, engulfed: 0.1 }, water: { fatal: 0.25, loss: 'heavy' }, roll: { fatal: 0.7 } },
        oil_lantern: { direct: { ignite: 0.6, engulfed: 0.25 }, splash: { ignite: 0.2, engulfed: 0.05 }, water: { fatal: 0.15, loss: 'moderate' }, roll: { fatal: 0.45 } } }) };
    __wl.drifter.dead = true;
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(6, true); __wl.setTime(12); __wl.pace = 1e-6;
    const a = __wl.area, folk = a.npcs.filter((n) => n.agent && !n.person && !n.gunman), [n1, n2, n3, n4] = folk;
    P.pos.set(30, 0.95, 30); P.body.setTranslation(P.pos, true);
    const put = (n, x, z, yaw = 0) => { const to = a.onNav(x, 0, z); n.offSpot?.(); n.burning = null; n.burnedAt = 0; n.agent.teleport(to); n.agent.resetMoveTarget(); n.obj.position.set(to.x, to.y, to.z); n.yaw = yaw; n.state = 'hit'; n.timer = 60; n.foe = null; n.floored = null; n.untouchable = false; n.prone = false; n.sheet.health = n.sheet.maxHealth; return to; };
    const clear = () => { fire.clear(); folk.forEach((n, i) => put(n, 40 + i * 2, 30)); };
    const at = (n, h) => ({ x: n.obj.position.x, y: n.obj.position.y + h * n.scale, z: n.obj.position.z }), floor = (p) => a.floorAt(p.x, p.y + 0.1, p.z);
    const hit = (n, h, source, ...dice) => { clear(); put(n, 0.5, -6); queue(...dice); const p = at(n, h); __wl.setFire(p, a.floorAt(p.x, n.obj.position.y + 0.1, p.z), null, n, source);
      const B = n.burning, F = fire.fires[fire.fires.length - 1]; return { alight: !!B, engulfed: !!B?.engulfed, source: B?.rules?.source || null, spread: B ? r2(B.spread) : null, ground: fire.fires.length, spared: !!F?.tried?.has(n) }; };

    // ---- 1. Off: as before the table. Whoever a lantern breaks on is alight, by the old rules ----
    FR.on = false; out.classic = hit(n1, 1.2, null, 0.5);
    { clear(); put(n1, 0.5, -6); __wl.fireDice = () => 0.95; const p = at(n1, 1.2); a.onBreak('lantern', new __wl.THREE.Vector3(p.x, p.y, p.z), { x: 0, y: 0, z: 0 }, n1, null); out.classicDud = { alight: !!n1.burning, ground: fire.fires.length }; }

    // ---- 2. On: a direct hit, a hit at the legs, by each entry's own chances ----
    FR.on = true; out.stage = 'direct';
    out.lantern = { caughtEngulfed: hit(n1, 1.2, 'oil_lantern', 0.59, 0.24), caughtPlain: hit(n1, 1.2, 'oil_lantern', 0.59, 0.26), spared: hit(n1, 1.2, 'oil_lantern', 0.61),
      legs: hit(n1, 0.4, 'oil_lantern', 0.19, 0.04), legsSpared: hit(n1, 0.4, 'oil_lantern', 0.21), head: hit(n1, 1.62, 'oil_lantern', 0.59, 0.9) };
    out.molotov = { caughtEngulfed: hit(n1, 1.2, 'molotov', 0.89, 0.49), caughtPlain: hit(n1, 1.2, 'molotov', 0.89, 0.51), spared: hit(n1, 1.2, 'molotov', 0.91), legs: hit(n1, 0.4, 'molotov', 0.34, 0.09), legsSpared: hit(n1, 0.4, 'molotov', 0.36) };
    // (someone it failed to set alight stands in the fire at their feet, and has had their chance with it)
    { hit(n1, 1.2, 'oil_lantern', 0.61); __wl.fireDice = () => 0; steps(1.5); out.sparedStays = { alight: !!n1.burning, fires: fire.fires.length }; }
    // (with the table on a lantern that breaks always lights: its chances are the entry's, not FIRE.chance)
    { clear(); put(n1, 0.5, -6); queue(0.95); const p = at(n1, 1.2); a.onBreak('lantern', new __wl.THREE.Vector3(p.x, p.y, p.z), { x: 0, y: 0, z: 0 }, n1, null); out.alwaysLights = { alight: !!n1.burning, ground: fire.fires.length, rules: fire.fires[0]?.rules?.source || null }; }

    // ---- 3. A near miss: whoever is within the splash of it is tried once; whoever is further off is not ----
    out.stage = 'splash';
    const miss = (source, ...dice) => { clear(); put(n1, 0.5, -6); put(n2, 4.2, -6); queue(...dice); const g = a.onNav(0.5 + 1.1, 0, -6); __wl.setFire({ x: g.x, y: g.y + 0.05, z: g.z }, g.y, null, null, source); const F = fire.fires[0];
      return { near: !!n1.burning, nearEngulfed: !!n1.burning?.engulfed, part: n1.burning ? 'feet' : null, far: !!n2.burning, tried: F ? [F.tried.has(n1), F.tried.has(n2)].join(',') : null, fires: fire.fires.length }; };
    out.splash = { caught: miss('molotov', 0.34, 0.5), spared: miss('molotov', 0.36), lantern: miss('oil_lantern', 0.19, 0.04) };

    // ---- 4. Stepping into the burning oil: one chance each ----
    out.stage = 'puddle';
    { clear(); queue(); const g = a.onNav(0.5, 0, -6); __wl.setFire({ x: g.x, y: g.y + 0.05, z: g.z }, g.y, null, null, 'oil_lantern');
      put(n3, 0.5, -6); __wl.fireDice = () => 0.9; steps(0.6); const first = !!n3.burning; __wl.fireDice = () => 0; steps(1.0); const stays = !!n3.burning;
      put(n4, 0.7, -6.1); queue(0.1, 0.9); steps(0.6);
      out.puddle = { unlucky: first, unluckyLater: stays, lucky: !!n4.burning, luckyFrom: n4.burning?.rules?.source || null, luckyEngulfed: !!n4.burning?.engulfed }; }

    // ---- 5. What a burn costs: hotter by the entry, hotter still engulfed, as the sums say ----
    out.stage = 'cost';
    const cost = (source, engulfed, secs = 2) => { clear(); put(n1, 0.5, -6); const R = source ? __wl.burnRules(source) : null; n1.ignite(null, 'body', R ? { rules: R, engulfed } : null); fire.ignite(n1); const h0 = n1.sheet.health, s0 = n1.burning.spread; steps(secs);
      // (the same two seconds by the sums alone: the rate at each step, with their clothes taking their share)
      const a2 = n1.sheet.clothes, share = 1 - a2 / (a2 + 50); let sum = 0, s = s0; for (let t = 0; t < secs - 1e-6; t += 0.05) { sum += __wl.burnRate(s, R, engulfed) * share * 0.05; s = Math.min(1, s + 0.05 * (R && engulfed ? R.engulfed.spread : 1) / __wl.FIRE.engulf); }
      return { lost: r2(h0 - n1.sheet.health), sums: r2(sum), start: r2(s0), spread: r2(n1.burning?.spread ?? -1), alive: n1.sheet.alive }; };
    out.cost = { old: cost(null, false), lantern: cost('oil_lantern', false), lanternEngulfed: cost('oil_lantern', true), molotov: cost('molotov', false), molotovEngulfed: cost('molotov', true) };

    // ---- 6. The fire all over someone: by the table their health decides; before it, it killed them ----
    out.stage = 'full';
    const full = (n, source, health) => { clear(); put(n, 0.5, -6); const R = source ? __wl.burnRules(source) : null; n.ignite(null, 'body', R ? { rules: R, engulfed: false } : null); fire.ignite(n); n.burning.spread = 1; if (health) n.sheet.health = health; steps(1); return { alive: n.sheet.alive, state: n.state, health: r2(n.sheet.health) }; };
    out.full = { table: full(n2, 'oil_lantern'), tableWeak: full(n3, 'oil_lantern', 4), old: full(n4, null) };

    // ---- 7. The sums the tuning rests on: the paper burn's rates, and the lengths of the moves it assumes ----
    out.stage = 'paper';
    const odds = (s, w) => r2(__wl.burnOdds(s, 'direct', w, 30000, 5).fatal);
    out.paper = { lantern: [odds('oil_lantern', false), odds('oil_lantern', true)], molotov: [odds('molotov', false), odds('molotov', true)], fall: r2(__wl.clips.Fall_Front.duration), rise: r2(__wl.clips.Rise_Front.duration), model: [__wl.BURN_MODEL.fall, __wl.BURN_MODEL.rise] };
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 700); }
  // ---- everything back as it was ----
  FR.on = onWas; __wl.fireDice = null; __wl.pace = paceWas; fire.clear();
  { const m = JSON.parse(memoryWas), S = W.state, dr = __wl.drifter; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, m); for (const k of Object.keys(dr)) delete dr[k]; Object.assign(dr, drifterWas); S.drifter = dr; }
  __wl.director.dead?.clear(); for (const id of W.state.dead?.named || []) __wl.director.dead.add(id);
  __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  return out;
})()

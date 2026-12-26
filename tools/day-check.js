// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): follows each of the six
// people through a full day (the design brief's check for phase 1 step 4). Returns what it found, for the test to judge.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms)));
  const until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { if (fn()) return true; await wait(150); } return !!fn(); };
  const D = __wl.director, out = { problems: [] };
  const menuWas = __wl.hud.menuOpen(), heldWas = __wl.clock.held; __wl.hud.menu(false); __wl.view(null);
  try {
    // 1. Every spot a routine names is a real spot in the place it says, of the kind the step needs.
    const named = {};
    for (const place of __wl.places) { await __wl.go(place); named[place] = Object.fromEntries(Object.entries(__wl.area.named).map(([k, s]) => [k, s.type])); }
    out.spots = Object.fromEntries(Object.entries(named).map(([k, v]) => [k, Object.keys(v).length]));
    for (const p of D.people) for (const s of p.steps) for (const r of [s, s.haul]) if (r && r.place !== 'hall' && !named[r.place]?.[r.spot])       // (the visitor center has no inside until phase 5: D-140)
      out.problems.push(`${p.name}: no spot ${r.place}:${r.spot}`);
    // 2. By the clock alone, every 5 minutes for a whole day: everyone is somewhere, reaches each step's spot before
    // the step ends, and no two of them are ever at the same spot at once.
    out.steps = 0; out.reached = 0; const late = [];
    for (const p of D.people) for (let i = 0; i < p.steps.length; i++) {
      const s = p.steps[i], nx = p.steps[(i + 1) % p.steps.length]; let len = nx.t - s.t; if (len <= 0) len += 1440;
      out.steps++;
      __wl.clock.held = null; __wl.clock.set((s.t + len - 0.5) / 60, 2); D.resync();
      const w = D.where(p.id);
      if (w.arrived && w.target === `${s.place}:${s.spot}`) out.reached++; else late.push(`${p.name} ${Math.floor(s.t / 60)}:${String(s.t % 60).padStart(2, '0')} ${s.place}:${s.spot} (leg ${w.leg}/${w.legs})`);
    }
    out.late = late;
    let clashes = 0;
    for (let m = 0; m < 1440; m += 5) {
      __wl.clock.set(m / 60, 2); D.resync();
      const seen = {};
      for (const p of D.people) { const w = D.where(p.id); if (!w.place) out.problems.push(`${p.name} nowhere at ${m}`); if (w.arrived) { if (seen[w.target]) { clashes++; out.problems.push(`${p.name} and ${seen[w.target]} both at ${w.target} at ${m}`); } seen[w.target] = p.name; } }
    }
    out.clashes = clashes;
    // 3. With bodies: at four times of day, in each place, whoever the clock says has arrived there is really at
    // that spot, in the right pose, and whoever it says is elsewhere is not here.
    out.bodies = []; let wrong = 0;
    for (const hour of [3, 9.5, 12.5, 19.7]) for (const place of __wl.places) {
      await __wl.go(place); __wl.timeTo(hour, 2); await wait(900);
      const a = __wl.area;
      for (const p of D.people) {
        const w = D.where(p.id), here = a.npcs.filter((n) => n.person === p);
        if (w.place !== place) { if (here.length) { wrong++; out.problems.push(`${p.name} has a body in ${place} at ${hour} but is in ${w.place}`); } continue; }
        const n = here[0], spot = a.named[w.spot];
        const ok = here.length === 1 && (!w.arrived || (n.spot === spot && n.state === 'act' && (spot.type !== 'sit' || /Sitting/.test(n.currentName)) && (spot.type !== 'sleep' || n.currentName === 'Lie_Idle')));
        if (!ok) { wrong++; out.problems.push(`${p.name} at ${hour} in ${place}: bodies ${here.length}, at ${n?.spot?.name}, ${n?.state}, ${n?.currentName}; wanted ${w.spot}`); }
        else if (w.arrived) out.bodies.push(`${hour} ${p.id} ${place}:${w.spot} ${n.currentName}`);
      }
    }
    out.wrongBodies = wrong;
    // 4. A walk in the open: Eli gets up from the nets at 11:00 and walks up the street to Faye's table.
    await __wl.go('town'); __wl.timeTo(10.97, 2); await wait(600);
    const eli = D.byId.eli, n0 = eli.npc, from = n0 ? n0.obj.position.clone() : null;
    out.eli = { before: D.where('eli').at };
    await until(() => D.where('eli').step === 2, 8000);
    await wait(2500);
    out.eli.walking = eli.npc?.state; out.eli.moved = eli.npc && from ? +eli.npc.obj.position.distanceTo(from).toFixed(1) : 0;
    // (The whole walk is 60 m, a minute of the game's time at the slowest anyone walks; on a slow test machine the
    // game's time runs at half the clock's, so it is the game's time that is waited for, and he is watched as he goes.)
    { let g = 0; const ar = __wl.area, upd = ar.update.bind(ar), log = []; ar.update = (d, ...r) => { g += d; return upd(d, ...r); }; let next = 0;
      await until(() => { if (g >= next && eli.npc) { next += 10; const q = eli.npc.obj.position; log.push([Math.round(g), +q.x.toFixed(1), +q.z.toFixed(1), eli.npc.state, eli.npc.sidesteps || 0]); } return D.where('eli').arrived || g > 85; }, 240000);
      ar.update = upd; out.eli.gameSeconds = Math.round(g); out.eli.log = log; }
    out.eli.after = D.where('eli'); out.eli.time = __wl.clock.time();
    { const m = eli.npc, q = m?.obj.position, a2 = m?.spot?.approach, pl = __wl.player.pos; out.eli.how = m ? { at: [+q.x.toFixed(1), +q.z.toFixed(1)], left: a2 ? +Math.hypot(a2.x - q.x, a2.z - q.z).toFixed(1) : null, stepped: m.sidesteps || 0, walked: +m.stuck.toFixed(0), spot: m.spot?.name || m.spot?.type, temp: !!m.spot?.temp, you: +Math.hypot(pl.x - q.x, pl.z - q.z).toFixed(1) } : null; }
    // (The drifter is at his camp all this while: until D-083 he slid off across the town as soon as he was put there.)
    { const d = __wl.area.npcs.find((m) => m.gunman), q = d?.obj.position, home = d?.gunman.home; out.drifter = d ? { fromCamp: +Math.hypot(q.x - home.x, q.z - home.z).toFixed(1), state: d.state, clip: d.currentName } : null; }
    // 5. Through a door: Odessa leaves the quay bench for the pub at 12:00; she walks to the pub's door and is gone
    // from the town; inside the pub she comes in at the door and sits at her table.
    __wl.timeTo(11.985, 2); await wait(500);
    const od = D.byId.odessa; out.odessa = { before: D.where('odessa').at };
    await until(() => D.where('odessa').step === 3 && od.npc?.state === 'walk', 9000);
    out.odessa.leaving = od.npc?.spot?.type;
    // put her near the door rather than wait for the whole street
    const door = __wl.area.doors.find((d) => d.to === 'pub');
    if (od.npc) od.npc.agent.teleport({ x: door.pos.x + 2.5, y: 0, z: door.pos.z }), od.npc.sendTo(od.npc.spot);
    await until(() => !od.npc, 45000);
    { const m = od.npc, q = m?.obj.position, a2 = m?.spot?.approach, pl = __wl.player.pos; out.odessa.how = m ? { at: [+q.x.toFixed(1), +q.z.toFixed(1)], left: a2 ? +Math.hypot(a2.x - q.x, a2.z - q.z).toFixed(1) : null, stepped: m.sidesteps || 0, walked: +m.stuck.toFixed(0), state: m.state, you: +Math.hypot(pl.x - q.x, pl.z - q.z).toFixed(1) } : 'through'; }
    out.odessa.gone = !od.npc && !__wl.area.npcs.some((n) => n.person === od); out.odessa.then = D.where('odessa').place;
    await __wl.go('pub'); await wait(400);
    out.odessa.inPub = !!od.npc; await until(() => D.where('odessa').arrived && od.npc?.state === 'act', 25000);
    out.odessa.sat = D.where('odessa');
    // 6. Everyone else: out by day, home by night.
    await __wl.go('town'); __wl.timeTo(12, 2); await wait(500); out.noon = __wl.area.npcs.filter((n) => !n.person && !n.gunman).length;
    __wl.timeTo(2, 2); await wait(500); out.night = __wl.area.npcs.filter((n) => !n.person && !n.gunman).length;
    __wl.timeTo(18.4, 2); await wait(300); const eve0 = __wl.area.npcs.filter((n) => !n.person && !n.gunman).length;
    __wl.clock.set(20.2, 2); await wait(2500); const going = __wl.area.npcs.filter((n) => n.leaving).length;
    await until(() => __wl.area.npcs.filter((n) => !n.person && !n.gunman).length < eve0 - 3, 60000);
    out.evening = { out: eve0, goingHome: going, left: eve0 - __wl.area.npcs.filter((n) => !n.person && !n.gunman).length };
  } catch (e) { out.error = String(e?.stack || e).slice(0, 700); }
  __wl.timeTo(9, 1); if (heldWas != null) __wl.setTime(heldWas / 60);       // the clock is left as it was found
  __wl.hud.menu(menuWas);
  return out;
})()

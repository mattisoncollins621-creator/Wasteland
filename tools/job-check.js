// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): the crate job at the
// harbor, from asking Junie to being paid (phase 1 step 4). Returns what it found, for the test to judge.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms)));
  const until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { if (fn()) return true; await wait(120); } return !!fn(); };
  const P = __wl.player, J = __wl.job, C = __wl.CRATE_JOB, D = __wl.director, out = {};
  const menuWas = __wl.hud.menuOpen(), heldWas = __wl.clock.held; __wl.hud.menu(false); __wl.view(null);
  const prompt = () => { const el = document.getElementById('prompt'); return !el || el.style.display === 'none' ? '' : el.textContent.trim(); };
  try {
    await __wl.go('town'); Object.assign(J.state, { day: 0, done: 0, owed: 0, on: false }); P.sheet.money = 0;
    // Before her shift she has no work to give.
    __wl.timeTo(6.3, 3); await wait(300); out.shiftEarly = J.shiftOn();
    __wl.timeTo(8, 3); await wait(700);
    const junie = D.byId.junie.npc; out.junieHere = !!junie; out.shift = J.shiftOn();
    const V = __wl.THREE.Vector3;
    // Stand the player in front of her, looking at the middle of her body.
    const face = (f = D.byId.junie.npc, d = 1.5) => {
      const p = f.fightPos(new V()), feet = f.obj.position, ang = f.yaw ?? 0;
      const x = feet.x + Math.sin(ang) * d, z = feet.z + Math.cos(ang) * d;
      P.pos.set(x, feet.y + 0.9 + 0.02, z); P.body.setTranslation(P.pos, true); P.vy = 0;
      P.yaw = Math.atan2(-(p.x - x), -(p.z - z)); P.syncCamera();
      const c = __wl.camera.position; P.pitch = Math.atan2(p.y - c.y, Math.hypot(p.x - c.x, p.z - c.z)); P.syncCamera();
    };
    face(); await wait(500); face(); await wait(300);
    out.who = P.personNear()?.person?.id ?? null; out.promptAsk = prompt(); out.does = J.promptFor(P.personNear());
    out.asked = J.talk(P.personNear()); await wait(700);
    out.on = J.state.on; out.mark = !!__wl.area.group.getObjectByName('crate job chalk mark');
    await until(() => __wl.area.dynamics.some((d) => d.job), 3000);
    const crate = () => __wl.area.dynamics.find((d) => d.job && !d.delivered);
    const c0 = crate(); out.crate = !!c0;
    if (c0) { await wait(900); const t = c0.body.translation(); out.crateAt = [+t.x.toFixed(1), +t.y.toFixed(2), +t.z.toFixed(1)]; out.crateRests = c0.body.linvel().y > -0.5 && t.y > 0.1; }
    // Carry three up to the chalk square (set down there by the test: walking 40 m is the smoke test's other checks).
    // (A new crate is put by the stack once you have walked away from it, so the test stands up by the stall.)
    P.pos.set(C.drop[0] + 2.5, 0.95, C.drop[2] + 2.5); P.body.setTranslation(P.pos, true); P.vy = 0; await wait(300);
    out.kept = __wl.area.dynamics.filter((d) => d.job).length;      // still one: none appears while one waits
    for (let i = 0; i < 3; i++) {
      await until(() => crate(), 3000); const c = crate(); if (!c) break;
      c.body.setTranslation({ x: C.drop[0] + (i - 1) * 0.55, y: 0.4, z: C.drop[2] }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true);
      await until(() => J.state.done === i + 1, 3000);
    }
    await until(() => crate(), 3000); out.restocked = !!crate();   // and the next one is by the stack again
    out.done = J.state.done; out.owed = J.state.owed; out.moneyBefore = P.sheet.money;
    out.saved = (() => { __wl.doSave('test'); return __wl.saves.newest().data.job; })();
    out.notSaved = !__wl.area.dynamicState().some((s) => /crate-job/.test(s.id));
    face(); await wait(400); out.promptOn = prompt(); J.talk(P.personNear()); await wait(200);
    // The shift ends at 16:00 with pay owed: the job stops, and she pays when asked.
    __wl.timeTo(16.3, 3); await wait(900);
    out.afterShift = { on: J.state.on, owed: J.state.owed, mark: !!__wl.area.group.getObjectByName('crate job chalk mark') };
    __wl.timeTo(18.5, 3); await wait(900);                        // she is sitting at the end of the pier now
    const j2 = D.byId.junie.npc; out.pierEnd = j2?.spot?.name;
    out.promptPay = J.promptFor(j2); out.paid = J.talk(j2); out.money = P.sheet.money; out.owedAfter = J.state.owed;
    out.promptLater = J.promptFor(j2);
    // The next day the count starts again.
    __wl.timeTo(8, 4); await wait(500); J.promptFor(D.byId.junie.npc); out.nextDay = { done: J.state.done, day: J.state.day };
    out.daysPay = __wl.DAYS_PAY;
  } catch (e) { out.error = String(e?.stack || e).slice(0, 700); }
  Object.assign(J.state, { day: 0, done: 0, owed: 0, on: false }); P.sheet.money = 0; J.sync(__wl.area);
  for (const d of __wl.area.dynamics.filter((d) => d.job)) __wl.area.removeLoose(d);
  __wl.timeTo(9, 1); if (heldWas != null) __wl.setTime(heldWas / 60);       // the clock is left as it was found
  __wl.hud.menu(menuWas);
  return out;
})()

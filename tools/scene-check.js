// The six pieces the Story tab added for step 8 ("Step 8: lines the build found missing (final)", Matt's sign-off
// of Dec 19; D-097), played out in the page and judged in tools/smoke-test.mjs: the three closing lines on Odessa's
// sheet, the 18:30 argument overheard, Faye and Odessa in the square (thanked, and forgiven), Lottie's warning,
// Odessa's greetings by name, and a cold answer for each of the six. (Nothing here can say how any of it reads.)
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const P = __wl.player, W = __wl.witness, ST = __wl.standing, F = __wl.favors, C = __wl.clock, D = __wl.director, hud = __wl.hud, T = __wl.talk, Q = __wl.quests, pq = __wl.pq, SV = __wl.saves;
  const out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(W.state), favorsWas = JSON.stringify(F.state), standWas = JSON.stringify(ST.state.v), clockWas = { minutes: C.minutes, day: C.day, held: C.held }, nameWas = P.sheet.name, dice = Math.random, paceWas = __wl.pace, toastWas = hud.toast;
  const deadWas = [...D.dead];
  let gt = 0; const update = P.update; P.update = function (dt, ...rest) { gt += dt; return update.call(this, dt, ...rest); };
  const until = async (ok, ms = 6000) => { const g0 = gt, t0 = performance.now(); while (gt - g0 < ms / 1000 && performance.now() - t0 < ms * 10) { if (ok()) return true; await raf(); } return !!ok(); };
  const pass = async (ms) => { await until(() => false, ms); };
  const me = (x, z, yaw = 0, y = 0.95) => { P.pos.set(x, y, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = 0; P.knockV?.set(0, 0, 0); if (P.crouched) P.crouch(false); P.syncCamera(); };
  const npc = (id) => D.byId[id].npc;
  let a = __wl.area;
  const stand = (m, x, z, yaw) => {
    m.update = () => { m.mixer.update(1 / 60); }; m.state = 'act'; m.timer = 99; m.foe = null; m.saw = null; m.knows = null; m.calm = 0;
    const to = a.onNav(x, 0, z); m.agent.teleport(to); m.agent.resetMoveTarget(); m.obj.position.set(to.x, to.y, to.z); m.yaw = yaw; m.obj.rotation.y = yaw;
    m.body.setEnabled(true); m.body.setTranslation({ x: to.x, y: to.y + 0.975, z: to.z }, true); m.play('Idle_Loop', { fade: 0 });
  };
  const at = async (hour, day = C.day, n = 0) => { __wl.timeTo(hour, day); C.held = C.minutes; a = __wl.area; a.setFillers(n, true); await wait(350); const f = a.npcs.filter((x) => !x.person && !x.gunman && x.agent); f.forEach((x, i) => stand(x, 40 + i * 1.5, 34, 0)); return f; };
  const fresh = () => { for (const k of Object.keys(pq.state)) delete pq.state[k]; delete __wl.save.memory.pq; delete Q.state.pamphlets; D.dead.clear(); W.state.dead.named.length = 0; (W.state.dead.byPlayer ||= []).length = 0; D.vary(__wl.habits()); return pq.state; };
  /** Listen for a scene's lines from now on (they are the only ones shown with their directions in italics, whoever
   *  else happens to greet you meanwhile). Started before the hour is set, so the first line is never missed. */
  const listen = () => { const lines = [], toast = hud.toast; hud.toast = function (text, t, html) { if (html) lines.push(text); return toast.call(this, text, t, html); }; return { lines, stop() { hud.toast = toast; } }; };
  /** Watch scene `id` through (the game's time runs fast while it plays); `go` puts you where you can hear it. */
  const watch = async (id, L, go, ms = 90000) => {
    go(); __wl.pace = 3;
    const started = await until(() => pq.lastScene?.id === id || !!pq.scene, 12000);
    const done = await until(() => pq.lastScene?.id === id && !pq.scene, ms);
    __wl.pace = 1; L.stop();
    return { started, done, who: pq.lastScene?.id === id ? pq.lastScene.said.slice() : null, lines: L.lines };
  };
  const opens = (n) => { if (!n || !T.start(n)) return null; const r = T.read(); T.close(); return r; };
  try {
    hud.menu(false); __wl.view(null); __wl.drifter.dead = true; SV.calmNow(); D.setEnabled(true); P.sheet.name = 'Tester';
    await __wl.go('town'); a = __wl.area;

    // ---- 1. The closing lines on Odessa's sheet for the three deaths: a company line and a plain one, no stand-ins ----
    out.stage = 'closing';
    { const E = Q.data.sheets.pamphlets.ends, half = (id) => { fresh(); Q.start('pamphlets', [], true); const n0 = Q.count; Q.end('pamphlets', id); const sh = Q.sheets().find((s) => s.id === 'pamphlets'); return { company: sh.company, plain: sh.end, slip: Q.since(n0).map((s) => s.plain + ' / ' + s.small).join(), standIn: !!E[id].standIn }; };
      const favor = (id) => { const e = Q.data.sheets[id].ends.over; return { company: e.company, plain: e.plain, standIn: !!e.standIn }; };
      out.closing = { blood: half('blood'), fayeGone: half('fayeGone'), eli: half('eli'), favorFaye: favor('favor-pamphlets'), favorOdessa: favor('favor-banner') }; fresh(); }

    // ---- 2. Odessa and Amos at the corner table, 18:30: heard from nearby, once an evening, a way into the job ----
    out.stage = 'argument';
    { fresh(); await __wl.go('pub'); a = __wl.area; const L = listen(); await at(19, 6);
      const od = npc('odessa'), am = npc('amos'), seats = { odessa: od?.spot?.name, amos: am?.spot?.name, states: [od?.state, am?.state].join() };
      const heard = await watch('argument', L, () => me(od.obj.position.x + 3.2, od.obj.position.z + 2.4, 0.9));
      const st = { argued: pq.state.argued === C.day, overheard: pq.state.overheard, state: pq.state.state };
      await pass(1500); const once = !pq.scene && pq.lastScene.said.length === heard.who.length;
      // the next evening, with the job taken: they do not have it out again for you
      pq.state.state = 'on'; await at(19, 7); me(npc('odessa').obj.position.x + 3.2, npc('odessa').obj.position.z + 2.4, 0.9); await pass(1500); const notOnTheJob = !pq.scene;
      // talking to Odessa afterwards is the asking
      fresh(); pq.state.overheard = true; const asks = opens(npc('odessa'));
      out.argument = { seats, heard, st, once, notOnTheJob, asks: asks?.text?.slice(0, 90) }; }

    // ---- 3. Lottie, from behind her bar, the first evening after you killed Faye ----
    out.stage = 'lottie';
    { fresh(); D.dead.add('faye'); W.state.dead.named.push('faye'); W.state.dead.byPlayer.push('faye'); const L = listen(); await at(19, 6);
      const lo = npc('lottie'), where = { spot: lo?.spot?.name, state: lo?.state };
      const heard = await watch('lottie', L, () => me(lo.obj.position.x + 0.5, lo.obj.position.z + 4, 0));
      await pass(1500); const once = !pq.scene && pq.state.lottieSaid === true;
      out.lottie = { where, heard, once }; }

    // ---- 4. Faye thanks Odessa in the square, the day after you warned her; a day late, the moment has gone ----
    out.stage = 'thanks';
    { fresh(); await __wl.go('town'); a = __wl.area; await at(12, 6); pq.state.state = 'on'; Q.start('pamphlets', [], true); pq.finish('warned');
      const set = { end: pq.state.end, day: pq.state.warnedDay };
      const L = listen(); await at(15.4, 7); const fa = npc('faye'), od = npc('odessa'), t = __wl.FAYE_TABLE;
      const there = { faye: fa?.spot?.name, fayeState: fa?.state, odessa: od ? +Math.hypot(od.obj.position.x - t[0], od.obj.position.z - t[1]).toFixed(1) : null, odessaSpot: od?.spot?.name };
      const heard = await watch('thanks', L, () => me(t[0] + 5, t[1] + 6, 0.6));
      await pass(1500); const once = !pq.scene && pq.state.thanked === true;
      // missed: warned on day 6, and you are not there until day 9
      fresh(); await at(12, 6); pq.state.state = 'on'; Q.start('pamphlets', [], true); pq.finish('warned'); await at(15.4, 9); me(t[0] + 5, t[1] + 6, 0.6); await pass(1600);
      out.thanks = { set, there, heard, once, late: pq.state.thanked, lateScene: !!pq.scene }; }

    // ---- 5. Faye forgives Odessa, the day after Odessa took the box herself; a townsperson has the last word ----
    out.stage = 'forgiven';
    { fresh(); await at(12, 6); pq.state.state = 'on'; Q.start('pamphlets', [], true); pq.finish('refused');
      await at(19.4, 8); await pass(1500);                                   // two evenings later, 19:15: she takes it
      const took = { took: pq.state.odessaTook, day: pq.state.tookDay, box: pq.state.box };
      const L = listen(); const f = await at(15.4, 9, 1), t = __wl.FAYE_TABLE; if (f[0]) stand(f[0], t[0] + 4.5, t[1] + 2.5, 2.4);
      const heard = await watch('forgiven', L, () => me(t[0] + 5, t[1] + 6, 0.6), 120000);
      await pass(1500);
      out.forgiven = { took, folk: f.length, heard, once: !pq.scene && pq.state.forgave === true }; }

    // ---- 6. Odessa greets you by name once Faye has put the pamphlets away for the asking, unless she is cold ----
    out.stage = 'by name';
    { fresh(); await at(10, 6); pq.state.state = 'done'; pq.state.end = 'asked';
      const all = [0, 0.4, 0.8].map((r) => pq.greeting('odessa', 'neutral', () => r));
      const warm = pq.greeting('odessa', 'warm', () => 0), cold = pq.greeting('odessa', 'cold', () => 0), other = pq.greeting('faye', 'neutral', () => 0);
      F.state.banner.state = 'done'; Math.random = () => 0.4; const hub = opens(npc('odessa'))?.text;
      F.forgetGreetings(); const od = npc('odessa'); const g = F.greet(od); Math.random = dice;
      D.dead.add('eli'); const noEli = [0, 0.4, 0.8].map((r) => pq.greeting('odessa', 'neutral', () => r)); D.dead.delete('eli');
      P.sheet.name = ''; const nameless = pq.greeting('odessa', 'neutral', () => 0); P.sheet.name = 'Tester';
      pq.state.end = 'unseen'; const otherEnd = pq.greeting('odessa', 'neutral', () => 0);
      out.byName = { all, warm, cold, other, hub, greeted: g?.line, noEli, nameless, otherEnd }; }

    // ---- 7. Each of the six, cold: one reply, their own cold answer, and the talk is over ----
    out.stage = 'cold';
    { fresh(); await at(10, 6); const coldOnes = {};
      // (Lottie, Amos and Junie are at their work at 10:00: the pub, the store, the quay)
      for (const [id, place, hour] of [['odessa', 'town', 10], ['faye', 'town', 10], ['eli', 'town', 10], ['junie', 'town', 10], ['amos', 'store', 10], ['lottie', 'pub', 10]]) {
        if (__wl.area.id !== place) { await __wl.go(place); a = __wl.area; await at(hour, 6); }
        const n = npc(id); if (!n) { coldOnes[id] = { here: false, place: D.where(id).place }; continue; }
        // (Junie has nothing to say about work to someone she saw do wrong, so she is made cold the other way: the townsfolk Wary.)
        if (id === 'junie') ST.state.v.town = -30; else W.note(id, 'banner');
        if (!T.start(n)) { coldOnes[id] = { here: true, talks: false, tone: W.attitude(n) }; continue; }
        const first = T.read(), q = first.replies[0], ans = T.choose(q), then = T.read(); T.close();
        coldOnes[id] = { tone: W.attitude(n), opens: first.text.slice(0, 40), replies: first.replies.join('|'), q, ans, over: then ? then.over : 'closed' };
        ST.state.v.town = 0;
      }
      if (__wl.area.id !== 'town') { await __wl.go('town'); a = __wl.area; }
      out.cold = coldOnes; }
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- everything put back ----
  try {
    T.close(); Math.random = dice; __wl.pace = paceWas || 1; hud.menu(false); hud.toast = toastWas;
    for (const k of Object.keys(pq.state)) delete pq.state[k]; delete Q.state.pamphlets;
    for (const k of Object.keys(W.state)) delete W.state[k]; Object.assign(W.state, JSON.parse(memoryWas));
    D.dead.clear(); for (const id of deadWas) D.dead.add(id);
    P.sheet.name = nameWas; F.forgetGreetings(); Object.assign(F.state, JSON.parse(favorsWas)); Object.assign(ST.state.v, JSON.parse(standWas));
    if (__wl.area.id !== 'town') await __wl.go('town');
    C.held = null; C.set(clockWas.minutes / 60, clockWas.day); C.held = clockWas.held; D.vary(__wl.habits()); D.resync(); __wl.area.setFillers?.(null);
    P.update = update === Object.getPrototypeOf(P).update ? (delete P.update, P.update) : update;
    hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

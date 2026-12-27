// Conversations, played out in the page (phase 1 step 8, D-096; judged in tools/smoke-test.mjs). The words asked
// for here are the Story tab's final script ("Step 8: everyday conversations (final)"), as it is in
// src/data/talk.json. Each part writes what it found under its own name.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const P = __wl.player, W = __wl.witness, ST = __wl.standing, F = __wl.favors, J = __wl.job, C = __wl.clock, D = __wl.director, hud = __wl.hud, T = __wl.talk, Q = __wl.quests, pq = __wl.pq, SV = __wl.saves;
  const r2 = (v) => Math.round(v * 100) / 100, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(W.state), packWas = JSON.stringify(P.sheet.toJSON()), jobWas = JSON.stringify(J.state);
  const clockWas = { minutes: C.minutes, day: C.day, held: C.held };
  const frames = async (n) => { for (let i = 0; i < n; i++) await raf(); };
  const said = () => { const now = document.getElementById('toast').textContent; return /^Word is going around/.test(now) && lastSaid ? lastSaid : now; };      // (word going round the town may be said over it)
  let lastSaid = ''; const toastWas = hud.toast; hud.toast = function (t, ...x) { if (!/^Word is going around/.test(String(t))) lastSaid = String(t).replace(/<[^>]*>/g, ''); return toastWas.call(hud, t, ...x); };
  const prompt = () => { const el = document.getElementById('prompt'); return !el || el.style.display === 'none' ? '' : el.textContent.trim(); };
  const key = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
  const V = __wl.THREE.Vector3;
  const me = (x, z, yaw = 0, y = 0.95, pitch = 0) => { P.pos.set(x, y, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = pitch; P.knockV?.set(0, 0, 0); P.syncCamera(); };
  const face = (f, d = 1.6) => {
    const p = f.fightPos(new V()), feet = f.obj.position, ang = f.yaw ?? 0, x = feet.x + Math.sin(ang) * d, z = feet.z + Math.cos(ang) * d;
    me(x, z, Math.atan2(-(p.x - x), -(p.z - z)), feet.y + 0.92);
    // (at their face, as someone talking to them looks)
    const c = __wl.camera.position; P.pitch = Math.atan2(p.y + 0.3 - c.y, Math.hypot(p.x - c.x, p.z - c.z)); P.syncCamera();
  };
  const npc = (id) => D.byId[id].npc;
  const slipsFrom = (n) => Q.since(n).map((s) => s.plain + (s.small ? ' / ' + s.small : ''));
  /** Open a talk with `n` and pick each reply in turn (by the words it begins with; '<' goes back). Returns what was said. */
  const say = (n, ...picks) => {
    if (!T.start(n)) return null;
    const got = [T.read().text];
    for (const p of picks) { if (p === '<') { T.back(); continue; } const a = T.choose(p); got.push(a); if (!T.open) break; }
    return got;
  };
  const fresh = () => { for (const k of ['pq', 'quests', 'met', 'likes', 'lastWith']) delete W.state[k]; W.state.knows = {}; W.state.standing = null; W.state.dead.fillers.length = 0; F.forgetGreetings(); };
  let a = __wl.area;
  try {
    // ---- the stage: a morning in town, nothing yet asked of anyone ----
    hud.menu(false); __wl.view(null); __wl.drifter.dead = true; SV.calmNow();
    fresh(); J.state.on = false; J.state.owed = 0; J.state.done = 0;
    await __wl.go('town'); a = __wl.area; __wl.timeTo(9.2, 5); C.held = null; await wait(900);
    const faye = npc('faye'), junie = npc('junie'), odessa = npc('odessa'), eli = npc('eli');
    out.here = { faye: !!faye, junie: !!junie, odessa: !!odessa, eli: !!eli };
    // (Four townsfolk, stood well away from the square, so that who is looked at is who is meant.)
    const stand = (m, x, z, yaw) => {
      m.update = () => { m.mixer.update(1 / 60); }; m.state = 'act'; m.timer = 99; m.foe = null; m.saw = null; m.knows = null; m.calm = 0;
      const to = a.onNav(x, 0, z); m.agent.teleport(to); m.agent.resetMoveTarget(); m.obj.position.set(to.x, to.y, to.z); m.yaw = yaw; m.obj.rotation.y = yaw;
      m.body.setEnabled(true); m.body.setTranslation({ x: to.x, y: to.y + 0.975, z: to.z }, true); m.play('Idle_Loop', { fade: 0 });
    };
    const stage = async () => { a = __wl.area; a.setFillers(4, true); await wait(300); const f = a.npcs.filter((n) => !n.person && !n.gunman && n.agent); f.forEach((n, i) => stand(n, 40 + i * 1.5, 34, 0)); return f; };
    let folkAll = await stage();

    // ---- 1. E opens it; time stops; the view turns and narrows; their mouth moves; walking away ends it ----
    out.stage = 'panel';
    { F.forgetGreetings(); face(faye, 2.2); P.yaw += 0.5; P.syncCamera(); await frames(3);
      face(faye, 2.2); await frames(4);
      const pr = prompt(); const fovWas = __wl.camera.fov;
      // (turned a little away, so the view has somewhere to come round from)
      P.yaw += 0.35; P.syncCamera(); const yawOff = P.yaw;
      T.fixRoll = 0.5; key('KeyE'); await frames(2);
      const open = T.open, first = T.read();
      const t0 = C.total, walker = a.npcs.find((n) => n !== faye && n.agent && (n.state === 'walk' || n.state === 'stroll')) || a.npcs.find((n) => n !== faye && n.agent), w0 = walker ? [walker.obj.position.x, walker.obj.position.z] : null;
      let mouth = 0, cross = '';
      for (let i = 0; i < 26; i++) { await raf(); mouth = Math.max(mouth, faye.headMesh.morphTargetInfluences[__wl.MOUTH.index] || 0); }
      cross = getComputedStyle(document.getElementById('cross')).display;
      const stopped = { clock: r2(C.total - t0), walker: walker ? r2(Math.hypot(walker.obj.position.x - w0[0], walker.obj.position.z - w0[1])) : null };
      const hp = faye.obj.position, c = __wl.camera.position, want = Math.atan2(-(hp.x - c.x), -(hp.z - c.z));
      const turned = { off: r2(Math.abs(Math.atan2(Math.sin(want - P.yaw), Math.cos(want - P.yaw)))), from: r2(Math.abs(Math.atan2(Math.sin(want - yawOff), Math.cos(want - yawOff)))), fov: r2(__wl.camera.fov) };
      for (let i = 0; i < 70 && mouth <= 0.3; i++) { await raf(); mouth = Math.max(mouth, faye.headMesh.morphTargetInfluences[__wl.MOUTH.index] || 0); }      // (some dice open with a pause)
      // by number, by the arrows and E, back with Q, and away with Q
      key('Digit1'); await raf(); const one = T.read();
      key('KeyQ'); await raf(); const back = T.read();
      key('ArrowDown'); key('ArrowDown'); key('KeyE'); await raf(); const third = T.read();
      key('Digit1'); await raf();
      const lastLine = T.read().replies[T.read().replies.length - 1];
      key('KeyQ'); await frames(3);
      const closed = !T.open, bye = said();
      const t1 = C.total; await frames(12);
      out.panel = { prompt: pr, open, first, stopped, mouth: r2(mouth), cross, turned, fovWas: r2(fovWas), one, back, third: third.text, lastLine, closed, bye, runsAgain: C.total > t1, fovAfter: null };
      await frames(30); out.panel.fovAfter = r2(__wl.camera.fov);
    }

    // ---- 2. A skill check: the word for its odds, the roll set when the talk opens, one word easier or harder ----
    out.stage = 'checks';
    { const s = P.sheet, speechWas = s.skills.speech, charmWas = s.attributes.charm;
      s.skills.speech = 15; s.attributes.charm = 5;
      const label = (n) => { T.start(n); const l = T.read().replies.find((x) => /^\[/.test(x)); T.close(); return l; };
      const even = label(eli);                                  // hard 20, Speech 15: a little under even
      s.skills.speech = 60; const likely = label(eli);
      s.skills.speech = 2; const slim = label(eli);
      s.skills.speech = 15; s.attributes.charm = 10; const charm = label(eli); s.attributes.charm = 5;
      // the roll is the conversation's: under the chance it passes, over it fails
      T.fixRoll = 0.01; const pass = say(eli, 'You miss her'); const passed = T.last; T.close();
      const trained = s.skills.speech > 15; s.skills.speech = 15;
      T.fixRoll = 0.99; const fail = say(eli, 'You miss her'); const failed = T.last; T.close();
      T.fixRoll = 0.01; const barter = say(null, '') ;       // (nobody: no talk)
      out.checks = { even, likely, slim, charm, pass: pass?.[1], passed, trained, fail: fail?.[1], failed, nobody: barter };
      s.skills.speech = speechWas; s.attributes.charm = charmWas;
    }

    // ---- 3. Someone cold answers their first subject shortly and that is all; a townsperson has one exchange, kept ----
    out.stage = 'cold';
    { T.fixRoll = 0.5;
      const warm = say(odessa); const topics = T.read().replies.length; T.close();
      W.note('eli', 'banner');                                  // (a slight: Eli is cold for a few days)
      T.start(eli); const cold = T.read(); const ans = T.choose('How’s the mending?'); const over = T.read().over, only = T.read().replies; T.leave();
      delete W.state.knows.eli;
      const folk = folkAll.slice(0, 3);
      const each = folk.map((n) => { T.start(n); const r = T.read(); const q = r.replies[0], an = T.choose(q); T.leave(); T.start(n); const again = T.read().replies[0]; T.leave(); return { index: n.index, greet: r.text, q, an, same: again === q, n: r.replies.length }; });
      ST.move('town', -30, { quiet: true });                    // Wary: no exchange, only the cold greeting
      T.start(folk[0]); const wary = T.read(); T.leave();
      ST.move('town', 30, { quiet: true });
      out.cold = { odessaTopics: topics, odessaOpens: warm?.[0], eliOpens: cold.text, eliReplies: cold.replies, eliSays: ans, over, only, folk: each, wary: { text: wary.text, replies: wary.replies } };
    }

    // ---- 4. The crate job in conversation ----
    out.stage = 'job';
    { const n0 = Q.count, townWas = ST.value('town');
      const opens = say(junie, 'What’s the work?', '<', 'Why not carry them yourself?', '<', 'I’ll take it.'); const on = J.state.on; T.leave();
      const sheet = Q.sheets().find((s) => s.id === 'crates');
      J.state.done = 3; J.state.owed = 6;                        // (three carried, as if)
      T.start(junie); const shift = T.read(); const moneyWas = P.sheet.money; const quit = T.choose('I’m done for today.'); T.leave();
      const afterQuit = { on: J.state.on, paid: P.sheet.money - moneyWas, town: r2(ST.value('town') - townWas), sheet: Q.sheets().find((s) => s.id === 'crates') };
      // the whole stack down: she pays the day's pay with her own line
      J.state.done = 20; J.state.owed = 40; J.state.on = false; Q.start('crates', ['rate']);
      const m2 = P.sheet.money; T.start(junie); const full = T.read(); T.leave();
      const paidFull = P.sheet.money - m2;
      // she saw you do something: no work
      W.offence('theft', { seen: [junie] }); T.start(junie); const saw = T.read(); T.leave(); delete W.state.knows.junie; junie.knows = null;
      ST.move('town', -ST.value('town'), { quiet: true }); ST.move('cult', -ST.value('cult'), { quiet: true });
      J.state.done = 0; J.state.owed = 0;
      out.job = { opens, on, sheet, shift: shift.text, shiftReplies: shift.replies, quit, afterQuit, full: full.text, paidFull, saw: { text: saw.text, replies: saw.replies }, slips: slipsFrom(n0) };
    }

    // ---- 5. Faye's favor in conversation ----
    out.stage = 'favor';
    { const n0 = Q.count; delete W.state.met; W.state.standing.favors = null; P.sheet.remove('pamphlet', 99);
      const first = say(faye); const guide = P.sheet.count('pamphlet'); T.leave();
      T.start(faye); const offer = T.read(); const no = T.choose('I’d rather not.'); T.leave();
      T.start(faye); const sameDay = T.read().text; T.leave();
      C.held = null; __wl.timeTo(9.3, 6); await wait(600);       // the next day she asks again
      folkAll = await stage();
      const f2 = npc('faye');
      const take = say(f2, 'Why don’t they take them from you?', '<', 'What do I get out of it?', '<', 'All right. Give them here.'); T.leave();
      const have = P.sheet.count('pamphlet'), sheet = Q.sheets().find((s) => s.id === 'favor-pamphlets');
      const j2 = npc('junie'), o2 = npc('odessa'), e2 = npc('eli'), folk = folkAll.slice(0, 2);
      // (Odessa brings up her own job first: put off, she can be offered Faye's paper.)
      const putOff = say(o2, 'Let me think about it.'); T.leave();
      const herOwn = say(o2); T.leave();                       // (and then her own favor, once a day: step 6's rule that hers comes first)
      const give = (n) => { T.start(n); const has = T.read().replies.includes('Faye asked me to give you this.'); const an = has ? T.choose('Faye asked me') : null; const again = has ? (T.back(), T.read().replies.includes('Faye asked me to give you this.')) : null; T.leave(); return { has, an, again, left: P.sheet.count('pamphlet') }; };
      const gJ = give(j2), gO = j2 && o2 ? give(o2) : null, odessaMinds = W.minds(o2), gE = give(e2), g1 = give(folk[0]), g2 = give(folk[1]);
      const sheet2 = Q.sheets().find((s) => s.id === 'favor-pamphlets');
      const cultWas = ST.value('cult'), councilWas = ST.value('council');
      T.start(f2); const star = T.read(); T.leave();
      delete W.state.knows.odessa; if (o2) o2.knows = null;
      out.favor = { putOff: putOff?.[1], thinking: pq.state.state, herOwn: herOwn?.[0], first: first?.[0], guide, offer: offer.text, offerReplies: offer.replies, no, sameDay, take, have, facts: sheet?.facts, gJ, gO, odessaMinds, gE, g1, g2, left2: sheet2?.facts, star: star.text, state: F.state.pamphlets.state,
        cult: r2(ST.value('cult') - cultWas), council: r2(ST.value('council') - councilWas), closed: Q.sheets().find((s) => s.id === 'favor-pamphlets'), slips: slipsFrom(n0) };
      ST.move('cult', -ST.value('cult'), { quiet: true }); ST.move('council', -ST.value('council'), { quiet: true });
    }

    // ---- 6. Lottie's gossip is about whoever you last changed things with ----
    out.stage = 'gossip';
    { await __wl.go('pub'); a = __wl.area; await wait(500);
      const lottie = npc('lottie'); const g = [];
      if (lottie) for (const id of ['junie', 'eli', 'faye']) { W.state.lastWith = id; T.start(lottie); g.push(T.choose('Heard anything lately?')); T.leave(); }
      out.gossip = { here: !!lottie, lines: g };
      await __wl.go('town'); a = __wl.area; await wait(400);
    }
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- everything put back ----
  try {
    T.close(); T.fixRoll = null;
    for (const k of Object.keys(W.state)) delete W.state[k]; Object.assign(W.state, JSON.parse(memoryWas));
    D.dead = new Set(W.state.dead.named);
    __wl.player.sheet = __wl.Character.fromJSON(JSON.parse(packWas));
    Object.assign(J.state, JSON.parse(jobWas));
    C.held = null; C.minutes = clockWas.minutes; C.day = clockWas.day; C.held = clockWas.held;
    SV.calmNow(); __wl.habits && D.vary(__wl.habits());
    await __wl.go('town'); D.resync(); F.forgetGreetings();
    hud.toast = toastWas; hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

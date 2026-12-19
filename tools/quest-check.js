// The pamphlets quest, played out in the page (phase 1 step 8, D-096; judged in tools/smoke-test.mjs). The step's
// own test: save partway through the quest, load, and finish it each of the three ways (ask Faye, take the box,
// refuse), and round them every other ending the Story tab wrote. Each part writes what it found under its name.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const P = __wl.player, W = __wl.witness, ST = __wl.standing, F = __wl.favors, J = __wl.job, C = __wl.clock, D = __wl.director, hud = __wl.hud, T = __wl.talk, Q = __wl.quests, pq = __wl.pq, SV = __wl.saves;
  const r2 = (v) => Math.round(v * 100) / 100, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(W.state), packWas = JSON.stringify(P.sheet.toJSON()), jobWas = JSON.stringify(J.state);
  const clockWas = { minutes: C.minutes, day: C.day, held: C.held }, idsWas = new Set(SV.list().map((m) => m.id));
  const frames = async (n) => { for (let i = 0; i < n; i++) await raf(); };
  /** Long enough for the quest's own look round (every 0.4 s of the game) to have happened twice. */
  const beat = async () => { let g = 0; const u = P.update; P.update = function (dt, ...r) { g += dt; return u.call(this, dt, ...r); }; const t0 = performance.now(); while (g < 1.0 && performance.now() - t0 < 15000) await raf(); if (u === Object.getPrototypeOf(P).update) delete P.update; else P.update = u; };
  const prompt = () => { const el = document.getElementById('prompt'); return !el || el.style.display === 'none' ? '' : el.textContent.trim(); };
  const key = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
  const me = (x, z, yaw = 0, y = 0.95, pitch = 0) => { P.pos.set(x, y, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = pitch; P.knockV?.set(0, 0, 0); if (P.crouched) P.crouch(false); P.syncCamera(); };
  const aim = (o) => { const c = __wl.camera.position, dx = o.x - c.x, dy = o.y - c.y, dz = o.z - c.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); P.syncCamera(); };
  const npc = (id) => D.byId[id].npc;
  const vals = () => ({ council: r2(ST.value('council')), cult: r2(ST.value('cult')), town: r2(ST.value('town')) });
  const slipsFrom = (n) => Q.slips.slice(n).map((s) => s.plain + (s.small ? ' / ' + s.small : ''));
  const sheet = () => Q.sheets().find((s) => s.id === 'pamphlets') || null;
  const say = (n, ...picks) => {
    if (!n || !T.start(n)) return null;
    const got = [T.read().text];
    for (const p of picks) { if (p === '<') { T.back(); continue; } const a = T.choose(p); got.push(a); if (!T.open) break; }
    T.close();
    return got;
  };
  const opens = (n) => { if (!n || !T.start(n)) return null; const r = T.read(); T.close(); return r; };
  let a = __wl.area;
  const stand = (m, x, z, yaw) => {
    m.update = () => { m.mixer.update(1 / 60); }; m.state = 'act'; m.timer = 99; m.foe = null; m.saw = null; m.knows = null; m.calm = 0;
    const to = a.onNav(x, 0, z); m.agent.teleport(to); m.agent.resetMoveTarget(); m.obj.position.set(to.x, to.y, to.z); m.yaw = yaw; m.obj.rotation.y = yaw;
    m.body.setEnabled(true); m.body.setTranslation({ x: to.x, y: to.y + 0.975, z: to.z }, true); m.play('Idle_Loop', { fade: 0 });
  };
  /** The hour set, the clock held there, and `n` townsfolk stood well away (or nobody about at all). */
  const at = async (hour, day = C.day, n = 0) => { __wl.timeTo(hour, day); C.held = C.minutes; a = __wl.area; a.setFillers(n, true); await wait(350); const f = a.npcs.filter((x) => !x.person && !x.gunman && x.agent); f.forEach((x, i) => stand(x, 40 + i * 1.5, 34, 0)); return f; };
  const load = async (id) => { const ok = await SV.restore(id); a = __wl.area; T.fixRoll = null; return ok; };
  const keep = (name) => { __wl.doSave('', 'manual', { name }); return SV.last?.meta; };
  /** Stand by Faye's table, look squarely at the box under it, and press E. */
  const takeBox = async () => {
    hud.menu(false);                                            // (a page with no mouse to hold opens the menu when a talk closes)
    const b = pq.box.position; me(b.x + 1.0, b.z + 0.95); aim(b); await frames(3);
    const pr = prompt(), near = !!pq.boxNear(); key('KeyE'); await frames(2);
    return { prompt: pr, near, has: P.sheet.count('pamphlet_box'), taking: pq.lastTaking, box: pq.state.box };
  };
  const steps = (id) => D.byId[id].steps.map((s) => `${Math.floor(s.t / 60)}:${String(Math.round(s.t % 60)).padStart(2, '0')} ${s.place}:${s.spot}`);
  const fresh = () => { for (const k of ['pq', 'quests', 'met', 'likes', 'lastWith']) delete W.state[k]; W.state.knows = {}; W.state.standing = null; W.state.dead.fillers.length = 0; W.state.dead.named.length = 0; W.state.dead.byPlayer = []; D.dead = new Set(); F.forgetGreetings(); };
  try {
    // ---- the stage: a morning in town, day 5, nothing yet asked of anyone ----
    hud.menu(false); __wl.view(null); __wl.drifter.dead = true; SV.calmNow();
    fresh(); J.state.on = false; J.state.owed = 0; J.state.done = 0; P.sheet.remove('pamphlet', 99); P.sheet.remove('pamphlet_box', 9); P.sheet.money = 0; P.sheet.skills.speech = 15; P.sheet.attributes.charm = 5;
    D.vary(__wl.habits());
    await __wl.go('town'); await at(9.2, 5);

    // ---- 1. The start: the stack and the box; Faye's guide, read; Odessa asks; the sheet ----
    out.stage = 'start';
    { const n0 = Q.slips.length;
      const props = { stack: pq.stack?.visible, box: pq.box?.visible, card: pq.card?.visible, stackAt: pq.stack ? [r2(pq.stack.position.x), r2(pq.stack.position.y), r2(pq.stack.position.z)] : null };
      // a pamphlet off the stack is nobody's loss
      hud.menu(false); me(pq.stack.position.x + 0.1, pq.stack.position.z + 1.1); aim({ x: pq.stack.position.x, y: pq.stack.position.y + 0.05, z: pq.stack.position.z }); await frames(3);
      const stackPrompt = prompt(); const vWas = JSON.stringify(vals()); key('KeyE'); await frames(2);
      const tookOne = { has: P.sheet.count('pamphlet'), prompt: stackPrompt, standing: JSON.stringify(vals()) === vWas, stackStill: pq.stack.visible };
      const first = say(npc('faye')); const guides = P.sheet.count('pamphlet');
      __wl.reader.show('pamphlet'); const page = document.getElementById('readerbody').textContent; key('KeyE'); await raf();
      const read = { open: /SO YOU’VE SURVIVED/.test(page) && /meets the community where it is comfortable/.test(page), closed: !__wl.reader.open, known: pq.state.read };
      const ask = say(npc('odessa'), 'Why not tell her yourself?', '<', 'What’s the harm in a few pamphlets?', '<', 'What’s in it for me?', '<', 'I’ll take care of it.');
      me(pq.stack.position.x + 2, pq.stack.position.z + 3); await beat();
      out.start = { props, tookOne, first: first?.[0], guides, read, ask, state: pq.state.state, sheet: sheet(), slips: slipsFrom(n0) };
    }
    // ---- 2. Saved partway: asked to do it, nothing yet done ----
    const mQ = keep('check: quest partway');
    out.saved = { ok: !!mQ, name: mQ?.name, facts: sheet()?.facts.length };

    // ---- 3. Way one: ask Faye (having read her pamphlet, the second way of asking is a word easier) ----
    out.stage = 'ask';
    { const n0 = Q.slips.length, v0 = vals(), money0 = P.sheet.money;
      T.start(npc('faye')); const hubHas = T.read().replies.filter((r) => /Some people would rather|Odessa Pruitt asked/.test(r)).length; T.choose('Some people would rather'); const labels = T.read().replies.slice(); T.close();
      T.fixRoll = 0.6;                                          // over an even chance, under a likely one
      const asked = say(npc('faye'), 'Some people would rather', 'Your own guide says'); const res = T.last;
      await beat();
      const after = { asked: pq.state.asked, box: pq.state.box, stack: pq.stack.visible, boxShown: pq.box.visible, faye: steps('faye').filter((s) => /bed-faye|faye-chair/.test(s)), canAskAgain: opens(npc('faye'))?.replies.some((r) => /Some people would rather/.test(r)) };
      const told = say(npc('odessa'), 'She’s put them away. I asked.');
      const end = { state: pq.state.state, end: pq.state.end, paid: P.sheet.money - money0, moved: { council: r2(vals().council - v0.council), cult: r2(vals().cult - v0.cult), town: r2(vals().town - v0.town) }, sheet: sheet(), likes: [W.likes('odessa'), W.likes('faye')] };
      const junie = opens(npc('junie')), junieAgain = opens(npc('junie'));
      const eli = steps('eli').filter((s) => /betty-bench-b/.test(s));
      await __wl.go('pub'); a = __wl.area; await wait(300); const lottie = opens(npc('lottie'));
      await __wl.go('store'); a = __wl.area; await wait(300); const amos = opens(npc('amos'));
      await __wl.go('town'); a = __wl.area;
      out.ask = { hubHas, labels, asked, res, after, told, end, junie: junie?.text, junieAgain: junieAgain?.text, lottie: lottie?.text, amos: amos?.text, eli, slips: slipsFrom(n0) };
    }

    // ---- 4. Loaded, and way two: take the box at night with nobody about ----
    out.stage = 'take';
    let mB = null;
    { const loaded = await load(mQ.id); await at(2, 6);
      const back = { loaded, state: pq.state.state, asked: pq.state.asked, box: pq.state.box, facts: sheet()?.facts.length, closed: sheet()?.closed };
      const n0 = Q.slips.length, v0 = vals(), money0 = P.sheet.money;
      await beat(); const night = { stack: pq.stack.visible, box: pq.box.visible };
      const took = await takeBox(); await beat();
      const after = { box: pq.state.box, known: pq.state.known, tellers: pq.state.tellers.length, boxShown: pq.box.visible, fact: sheet()?.facts.some((f) => /Taking them is stealing/.test(f)), moved: JSON.stringify(vals()) === JSON.stringify(v0) };
      mB = keep('check: quest box');
      await at(9.2, 6); await beat();
      const morning = { card: pq.card.visible, stack: pq.stack.visible, faye: opens(npc('faye'))?.text };
      const told = say(npc('odessa'), 'Here’s all of it.');
      const end = { end: pq.state.end, paid: P.sheet.money - money0, box: pq.state.box, has: P.sheet.count('pamphlet_box'), moved: { council: r2(vals().council - v0.council), cult: r2(vals().cult - v0.cult), town: r2(vals().town - v0.town) }, sheet: sheet(), likesJunie: W.likes('junie') };
      const habits = { odessa: steps('odessa').find((s) => s.startsWith('15:00')), amos: steps('amos').filter((s) => /amos-stall|17:42/.test(s)) };
      out.take = { back, night, took, after, morning, told, end, habits, junie: opens(npc('junie'))?.text, eli: opens(npc('eli'))?.text, slips: slipsFrom(n0) };
    }
    // ---- 5. The box on the pub fire, and in the sea ----
    out.stage = 'gone';
    { await load(mB.id); await __wl.go('pub'); a = __wl.area; await wait(300);
      const h = a.sounds.fire; me(h[0] - 1.1, h[2], -Math.PI / 2); aim({ x: h[0], y: 0.5, z: h[2] }); await frames(3);
      const dropped = P.holdFromPack('pamphlet_box'); await frames(2); P.pitch = 0; P.syncCamera(); const thrown = P.throwHeld?.() ?? P.putDown(); let n = 0;
      for (; n < 30 && pq.state.box !== 'burned'; n++) await beat();
      const burned = { dropped, thrown: !!thrown, box: pq.state.box, beats: n, hearth: h.map(r2) };
      await __wl.go('town'); a = __wl.area; await at(9.2, 6);
      const money0 = P.sheet.money; const told = say(npc('odessa'), 'They’re gone for good.');
      burned.told = told; burned.end = pq.state.end; burned.paid = P.sheet.money - money0;
      await load(mB.id); await at(9.2, 6);
      const pier = D.byId.junie.steps.find((s) => s.spot === 'pier-end'), spot = a.named['pier-end'];
      me(spot.seat.x, spot.seat.z - 0.3, Math.PI); await frames(3);
      const held = P.holdFromPack('pamphlet_box'); await frames(2); P.pitch = 0.2; P.syncCamera(); P.throwHeld?.(); let m = 0;
      for (; m < 40 && pq.state.box !== 'sunk'; m++) await beat();
      out.gone = { burned, sunk: { held, box: pq.state.box, beats: m, pier: !!pier, report: opens(npc('odessa'))?.replies.includes('They’re gone for good.') } };
    }
    // ---- 6. Taken with a townsperson looking: the town knows by noon; Faye forgives; half pay; or give it back ----
    out.stage = 'seen';
    { await load(mQ.id); const folk = await at(2, 6, 1);
      const b = pq.box.position; stand(folk[0], b.x + 1.2, b.z + 5.5, Math.PI); await frames(4);
      const n0 = Q.slips.length, v0 = vals(), money0 = P.sheet.money;
      const took = await takeBox(); await beat();
      const night = { known: pq.state.known, tellers: pq.state.tellers.slice(), moved: JSON.stringify(vals()) === JSON.stringify(v0) };
      await at(11.9, 6); await beat(); const before = pq.state.known;
      await at(12.1, 6); await beat();
      const noon = { before, known: pq.state.known, fayeKnows: pq.state.fayeKnows, moved: { council: r2(vals().council - v0.council), cult: r2(vals().cult - v0.cult), town: r2(vals().town - v0.town) }, amos: W.state.knows.amos?.kind };
      const mS = keep('check: quest seen');
      const faye = say(npc('faye'), 'Odessa put me up to it.', '<', 'I’m not giving them back.');
      const fayeAfter = opens(npc('faye'))?.text;
      const told = say(npc('odessa'), 'It’s done.');
      const end = { end: pq.state.end, paid: P.sheet.money - money0, council: r2(vals().council - v0.council), sheet: sheet(), odessaMinds: W.state.knows.odessa?.what };
      const junie = opens(npc('junie'))?.text;
      // or: give them back
      await load(mS.id); await at(12.1, 6);
      const m1 = P.sheet.money; const gave = say(npc('faye'), 'Here. Take them.'); await beat();
      const back = { gave, end: pq.state.end, box: pq.state.box, has: P.sheet.count('pamphlet_box'), stack: pq.stack.visible, boxShown: pq.box.visible, card: pq.card.visible, sheet: sheet(), told: say(npc('odessa'), 'I gave them back.'), paid: P.sheet.money - m1, toldOnce: !opens(npc('odessa'))?.replies.includes('I gave them back.') };
      out.seen = { took, night, noon, faye, fayeAfter, told, end, junie, back, slips: slipsFrom(n0) };
    }
    // ---- 7. Eli on the bench sees it: he tells nobody, and speaks of it the next morning ----
    out.stage = 'eli';
    { await load(mQ.id); await at(20, 6); await beat();
      const eli = npc('eli'), v0 = vals();
      const seated = eli ? { state: eli.state, spot: eli.spot?.name } : null;
      const b = pq.box.position; if (eli) { me(b.x + 1.0, b.z + 0.95); aim(b); }
      const sees = eli ? a.witnesses().some((n) => n === eli) : false;        // (by the way he faces alone; on that bench he is watching the square)
      const took = await takeBox(); await beat();
      const night = { saw: pq.state.eliSaw, known: pq.state.known, tellers: pq.state.tellers.length, moved: JSON.stringify(vals()) === JSON.stringify(v0), sameDay: opens(npc('eli'))?.text };
      await at(9.2, 7); await beat();
      const next = say(npc('eli'), 'Odessa asked me to.', '<', 'Are you going to tell anyone?', '<', 'You shouldn’t be reading that stuff.');
      const once = opens(npc('eli'))?.text;
      out.eli = { seated, sees, took, night, next, once, stillUnknown: !pq.state.known, moved: JSON.stringify(vals()) === JSON.stringify(v0), fact: sheet()?.facts.some((f) => /Eli sits on the bench/.test(f)) };
    }
    // ---- 8. Asking and failing: two pamphlets, and the asking is gone for good, through a save too ----
    out.stage = 'fail';
    { await load(mQ.id); await at(9.2, 6);
      const had = P.sheet.count('pamphlet'); T.fixRoll = 0.99;
      const asked = say(npc('faye'), 'Some people would rather', 'Nobody’s upset.'); const res = T.last;
      const gone = !opens(npc('faye'))?.replies.some((r) => /Some people would rather/.test(r));
      const mF = keep('check: quest failed'); await load(mF.id); await at(9.2, 6);
      out.fail = { asked, pass: res?.pass, word: res?.word, got: P.sheet.count('pamphlet') - had, state: pq.state.asked, gone, goneAfterLoad: !opens(npc('faye'))?.replies.some((r) => /Some people would rather/.test(r)), stillOn: pq.state.state, stack: pq.stack.visible };
    }
    // ---- 9. Way three: refuse. Talked round; or not, and two evenings later she takes it herself; or warn Faye ----
    out.stage = 'refuse';
    { await load(mQ.id); await at(9.2, 6);
      const v0 = vals(); T.fixRoll = 0.01;
      const round = say(npc('odessa'), 'No. I won’t do that.', 'If the Council starts');
      const r1 = { said: round, end: pq.state.end, moved: JSON.stringify(vals()) === JSON.stringify(v0), likes: W.likes('odessa'), supper: steps('odessa').find((s) => s.startsWith('18:30')), sheet: sheet(), stack: pq.stack.visible };
      await __wl.go('pub'); a = __wl.area; await wait(300); r1.lottie = opens(npc('lottie'))?.text; await __wl.go('town'); a = __wl.area;
      await load(mQ.id); await at(9.2, 6);
      const v1 = vals(); T.fixRoll = 0.99;
      const no = say(npc('odessa'), 'No. I won’t do that.', 'If the Council starts');
      const r2_ = { said: no, end: pq.state.end, council: r2(vals().council - v1.council), cold: W.attitudeOf('odessa'), sheet: sheet(), due: pq.odessaDue() };
      await at(18.9, 8); await beat(); r2_.evening = { due: pq.odessaDue(), step: steps('odessa').find((s) => s.startsWith('19:15')) || null, box: pq.state.box };
      await at(19.3, 8); await beat(); r2_.took = { due: pq.odessaDue(), box: pq.state.box, odessaTook: pq.state.odessaTook, eliWatched: pq.state.eliWatched, boxShown: pq.box.visible, eli: steps('eli')[0] };
      await at(9.2, 9); await beat(); r2_.morning = { card: pq.card.visible, stack: pq.stack.visible };
      await load(mQ.id); await at(9.2, 6);
      const v2 = vals();
      const warn = say(npc('faye'), 'Odessa Pruitt asked me');
      const r3 = { said: warn, end: pq.state.end, moved: { council: r2(vals().council - v2.council), cult: r2(vals().cult - v2.cult) }, sheet: sheet(), dayStack: pq.stack.visible, dayBox: pq.box.visible };
      await at(2, 7); await beat(); r3.night = { box: pq.box.visible, stack: pq.stack.visible };
      // refused at the asking, before it was ever taken on
      fresh(); D.vary(__wl.habits()); await at(9.2, 6); const n0 = Q.slips.length;
      const first = say(npc('odessa'), 'No. I won’t do that.', 'It’s her paper.');
      out.refuse = { round: r1, no: r2_, warn: r3, atOnce: { said: first, end: pq.state.end, sheet: sheet(), slips: slipsFrom(n0), again: opens(npc('odessa'))?.text } };
    }
    // ---- 10. If someone dies ----
    out.stage = 'deaths';
    { await load(mQ.id); await at(2, 6);
      W.state.dead.named.push('odessa'); D.dead.add('odessa'); D.vary(__wl.habits()); await beat();
      const gone = { fact: sheet()?.facts.includes('Odessa is gone. The pamphlets are your call.') };
      gone.took = await takeBox(); await at(9.2, 6); await beat();
      const m0 = P.sheet.money; const eli = say(npc('eli'));
      gone.eli = eli?.[0]; gone.end = pq.state.end; gone.paid = P.sheet.money - m0; gone.has = P.sheet.count('pamphlet_box'); gone.sheet = sheet();
      await load(mQ.id); await at(9.2, 6);
      W.state.dead.named.push('faye'); W.state.dead.byPlayer = ['faye']; D.dead.add('faye'); D.vary(__wl.habits()); D.resync(); await beat();
      const v0 = vals(), m1 = P.sheet.money; const od = say(npc('odessa'));
      const blood = { odessa: od?.[0], end: pq.state.end, paid: P.sheet.money - m1, moved: { council: r2(vals().council - v0.council), cult: r2(vals().cult - v0.cult) }, sheet: sheet(), stack: pq.stack.visible };
      // Amos dead: Junie serves at the store counter and the crate job stops
      await load(mQ.id); await at(9.2, 6);
      W.state.dead.named.push('amos'); D.dead.add('amos'); D.vary(__wl.habits()); D.resync(); await beat();
      const amos = { junie: steps('junie').slice(0, 3), job: J.open, where: D.where('junie').target };
      out.deaths = { gone, blood, amos };
    }
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- everything put back: the check's own saves deleted, the game as it was ----
  try {
    T.close(); T.fixRoll = null; if (__wl.reader.open) __wl.reader.hide(); if (P.held) P.putDown();
    for (const m of SV.list()) if (!idsWas.has(m.id) && m.kind === 'manual') SV.remove(m.id);
    for (const k of Object.keys(W.state)) delete W.state[k]; Object.assign(W.state, JSON.parse(memoryWas));
    D.dead = new Set(W.state.dead.named);
    __wl.player.sheet = __wl.Character.fromJSON(JSON.parse(packWas));
    Object.assign(J.state, JSON.parse(jobWas));
    C.held = null; C.minutes = clockWas.minutes; C.day = clockWas.day; C.held = clockWas.held;
    SV.calmNow(); D.vary(__wl.habits());
    await __wl.go('town'); D.resync(); __wl.area.populate?.(); F.forgetGreetings();
    out.left = { checkSaves: SV.list().filter((m) => /^check:/.test(m.name)).length };
    hud.menu(menuWas);
    __wl.doSave('after the quest check');
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

// Factions and reputation (phase 1 step 6, D-092): standing with the Council, the Cult and Goodhaven, the words on
// the sheet, greetings, both favors, a seen and an unseen theft from Amos's stall, private rooms, a gun in town,
// standing fading over game days, the crate job, and the six's fixed looks.
// Run in the page by tools/smoke-test.mjs (and alone by tools/view-shots.mjs with "evalFile"); returns what it found.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  // (Waits are counted on the game's own clock, since late in a whole run this machine draws two or three frames a
  // second; and never longer than ten times that by the wall clock.)
  let gt = 0;
  const until = async (ok, ms = 6000) => { const g0 = gt, t0 = performance.now(); while (gt - g0 < ms / 1000 && performance.now() - t0 < ms * 10) { if (ok()) return true; await raf(); } return !!ok(); };
  const pass = async (ms) => { await until(() => false, ms); };
  const out = { stage: 'start' }, r2 = (v) => Math.round(v * 100) / 100;
  const P = __wl.player, V = __wl.THREE.Vector3, D = __wl.director, ST = __wl.standing, W = __wl.witness, F = __wl.favors, L = __wl.law, OWN = __wl.OWN, J = __wl.job, C = __wl.clock, hud = __wl.hud;
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(W.state), packWas = JSON.stringify(P.sheet.toJSON()), gunWas = P.gun.loaded, jobWas = JSON.stringify(J.state);
  const clockWas = { minutes: C.minutes, day: C.day, held: C.held }, ownWas = { ...OWN }, moneyWas = P.sheet.money, dice = Math.random;
  const drifterWas = { ...__wl.drifter }; __wl.drifter.dead = true;       // (the drifter stays out of this: a shot would bring him)
  // (If the check before this one left the player blacked out, that is over before this one starts: a blackout
  // loads the town afresh two seconds later, under whatever is running by then. D-093.)
  for (let t0 = performance.now(); __wl.player.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  hud.menu(false); __wl.view(null);
  const words = () => Object.fromEntries(ST.rows().map((r) => [r.group, r.word]));
  const vals = () => ({ council: r2(ST.value('council')), cult: r2(ST.value('cult')), town: r2(ST.value('town')) });
  const sheet = () => { __wl.pack.render(); return document.getElementById('standingbody').textContent.replace(/\s+/g, ' '); };
  // (Word of what an earlier check did can go round just now, over what somebody has said: not what is asked here. As in tools/talk-check.js.)
  const T0 = __wl.hud, toast0 = T0.toast; T0.toast = function (t, ...x) { return /^Word is going around/.test(String(t)) ? undefined : toast0.call(this, t, ...x); };
  const said = () => document.getElementById('toast').textContent;
  const prompt = () => { const el = document.getElementById('prompt'); return !el || el.style.display === 'none' ? '' : el.textContent.trim(); };
  const notes = (from) => (hud.notes || []).slice(from);
  const key = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
  const me = (x, z, yaw = 0, y = 0.95, pitch = 0) => { P.pos.set(x, y, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = pitch; P.knockV?.set(0, 0, 0); P.syncCamera(); };
  /** Stand in front of someone, looking at the middle of them. */
  const face = (f, d = 1.5) => {
    const p = f.fightPos(new V()), feet = f.obj.position, ang = f.yaw ?? 0, x = feet.x + Math.sin(ang) * d, z = feet.z + Math.cos(ang) * d;
    me(x, z, Math.atan2(-(p.x - x), -(p.z - z)), feet.y + 0.92);
    const c = __wl.camera.position; P.pitch = Math.atan2(p.y - c.y, Math.hypot(p.x - c.x, p.z - c.z)); P.syncCamera();
  };
  /** Look at someone and let the game see it (the prompt, and their greeting). */
  const meet = async (f, d = 1.5) => { F.forgetGreetings(); face(f, d); await pass(250); face(f, d); await pass(350); return { who: P.personNear()?.person?.id ?? (P.personNear() ? 'townsperson' : null), prompt: prompt(), does: F.promptFor(f) || J.promptFor(f), said: said(), tone: W.attitude(f) }; };
  try {
    // ---- the stage: a morning in the square with the six at their day and four townsfolk the check places ----
    W.state.knows = {}; W.state.standing = null;
    await __wl.go('town'); __wl.timeTo(9.2, 5); C.held = C.minutes; __wl.area.setFillers(4, true); await wait(900);
    const update = P.update; P.update = function (dt, ...rest) { gt += dt; return update.call(this, dt, ...rest); };
    let a = __wl.area;
    P.sheet.health = P.sheet.maxHealth; if (P.armed) P.holster(); __wl.body.fists = false;
    const real = new Map();
    /** Someone stood where the check wants them, facing `yaw`, staying put (their own update only keeps them posed). */
    const stand = (m, x, z, yaw) => {
      if (!real.has(m)) real.set(m, m.update);
      m.update = () => { m.mixer.update(1 / 60); }; m.state = 'act'; m.timer = 99; m.foe = null; m.saw = null; m.knows = null; m.calm = 0;
      const to = a.onNav(x, 0, z); m.agent.teleport(to); m.agent.resetMoveTarget(); m.obj.position.set(to.x, to.y, to.z); m.yaw = yaw; m.obj.rotation.y = yaw;
      m.body.setEnabled(true); m.body.setTranslation({ x: to.x, y: to.y + 0.975, z: to.z }, true); m.play('Idle_Loop', { fade: 0 });
    };
    const free = (m) => { if (real.has(m)) { m.update = real.get(m); real.delete(m); } };
    const away = (m, k = 0) => stand(m, 40 + k * 1.5, 34, 0);          // out of the way, looking at nothing
    const folk = () => a.npcs.filter((n) => !n.person && !n.gunman && n.agent);
    const six = (id) => D.byId[id].npc;
    for (const d of a.dynamics) { const t = d.body.translation(); if (Math.abs(t.x - 0.5) < 4 && t.z > -16 && t.z < 2 && !/revolver|ammo/.test(d.id)) d.body.setTranslation({ x: 32, y: 1, z: 33 }, true); }
    folk().forEach((n, i) => away(n, i)); for (const w of ['gus', 'remy', 'nola']) if (six(w)) away(six(w), 8);          // (the watch have a check of their own: tools/law-check.js)
    const tell = async () => { __wl.crimes.tick(); await pass(60); };        // (whoever saw it tells: at once in a test, D-140)

    // ---- 1. Day one: Neutral with all three, on the sheet, in words and never numbers ----
    out.stage = 'day one';
    const sh = sheet();
    out.dayOne = { words: words(), vals: vals(), sheet: /The Council\s*Neutral/.test(sh) && /The Cult\s*Neutral/.test(sh) && /The townsfolk\s*Neutral/.test(sh), numbers: /Neutral\s*-?\d/.test(sh) };

    // ---- 2. Faye's favor: offered at her table; three guides to three neighbors; the Cult up, the Council a little down ----
    out.stage = 'pamphlets';
    const faye = six('faye'), eli = six('eli'), junie = six('junie'), odessa = six('odessa');
    out.here = { faye: !!faye, eli: !!eli, junie: !!junie, odessa: !!odessa, fayeSpot: faye?.spot?.name || null };
    hud.notes ??= []; const n0 = hud.notes.length;
    const m1 = await meet(faye);
    // (once a game hour each: looked at again at once she says nothing; an hour on, she greets you again)
    hud.toast(''); face(faye); await pass(400); const quiet = said() === '';
    const heldWas = C.held; C.held += 61; C.minutes = C.held; face(faye); await pass(400); const again = said(); C.held = heldWas; C.minutes = heldWas; F.forgetGreetings(); face(faye); await pass(400);
    const fav = { offer: m1, onceAnHour: quiet && /Welcome/.test(again), asked: F.talk(P.personNear()) };
    await pass(200); fav.ask = said(); fav.state = F.state.pamphlets.state; fav.given = P.sheet.count('pamphlet');
    const [t1, t2] = folk();
    stand(t1, 0.5, -6, 0); stand(t2, 3.5, -6, 0); stand(eli, -2.5, -6, 0); stand(junie, 0.5, -11, 0); stand(odessa, 3.5, -11, 0);
    const offer = async (n) => { const m = await meet(n); const ok = /Offer/.test(m.does) && F.talk(P.personNear()); await pass(150); return { prompt: m.prompt, ok: !!ok, said: said(), left: P.sheet.count('pamphlet'), placed: F.state.pamphlets.given.length }; };
    fav.townsperson = await offer(t1);
    fav.eli = await offer(eli);
    fav.junie = await offer(junie); fav.junieAfter = (await meet(junie)).does;
    // (Her own favor would be asked first. The check holds it back, to see what a pamphlet does to her.)
    fav.herFavorFirst = (await meet(odessa)).prompt; F.state.banner.state = 'held';
    fav.odessa = await offer(odessa); fav.odessaMinds = W.minds(odessa); F.state.banner.state = 'none';
    const od = await meet(odessa); fav.odessaCold = { tone: od.tone, said: od.said, prompt: od.prompt, offers: F.promptFor(odessa) };
    fav.second = await offer(t2);
    fav.notes = notes(n0);
    // (If Faye died now the favor would end with a note and nothing would change. The check lets her die and live again.)
    { const nd = hud.notes.length, v = JSON.stringify(vals()); D.dead.add('faye'); F.tick(); const sh2 = __wl.quests.sheets().find((s) => s.id === 'favor-pamphlets'); fav.giverDied = { state: F.state.pamphlets.state, note: sh2?.closed ? sh2.end : '', unchanged: JSON.stringify(vals()) === v }; D.dead.delete('faye'); F.state.pamphlets.state = 'on'; W.state.quests['favor-pamphlets'].state = 'open'; }
    const n1 = hud.notes.length, m2 = await meet(faye);
    fav.tell = m2.does; fav.told = F.talk(P.personNear()); await pass(200);
    fav.done = { said: said(), state: F.state.pamphlets.state, words: words(), vals: vals(), notes: notes(n1), sheet: /The Cult\s*Liked/.test(sheet()) };
    fav.warm = (await meet(faye)).said; fav.onceOnly = F.promptFor(faye);
    out.pamphlets = fav;

    // ---- 3. Days go by: standing creeps back to the middle; a slight is forgotten; a killing never is ----
    out.stage = 'fading';
    const day0 = C.day, n2 = hud.notes.length, fade = { before: vals() };
    W.state.knows.f901 = { kind: 'killing', day: day0 - 400, what: 'killing' }; W.state.knows.f902 = { kind: 'assault', day: day0 - 25, what: 'assault' }; W.state.knows.f903 = { kind: 'assault', day: day0 - 10, what: 'assault' };
    W.tick(); C.day = day0 + 3; W.tick();
    fade.three = { vals: vals(), words: words(), odessa: W.attitudeOf('odessa') };
    C.day = day0 + 4; W.tick();
    fade.four = { vals: vals(), words: words(), notes: notes(n2) };
    fade.memories = { killing: !!W.state.knows.f901, oldBeating: !!W.state.knows.f902, beating: !!W.state.knows.f903 };
    for (const k of ['f901', 'f902', 'f903']) delete W.state.knows[k];
    odessa.knows = null;
    out.fading = fade;

    // ---- 4. Odessa's favor: a Cult banner pulled down and brought to her; the Cult minds only if it is seen ----
    out.stage = 'banner';
    const ban = {}, hung = () => a.swingers.filter((s) => s.obj.name === 'banner_hang');
    ban.hungBefore = hung().length; ban.noPromptYet = !F.bannerNear();
    const m3 = await meet(odessa);
    ban.offer = m3; ban.asked = F.talk(P.personNear()); await pass(200); ban.ask = said(); ban.state = F.state.banner.state;
    // nobody watching: the six who are out are turned away
    stand(faye, -2.2, -29.05, Math.PI); for (const n of folk()) away(n, folk().indexOf(n)); away(eli, 5); away(junie, 6); stand(odessa, 3.5, -11, 0);
    const under = async (s) => { const c = s.center; me(c.x + 0.2, c.z + 1.7, 0); await raf(); const cam = P.camera.position; P.yaw = Math.atan2(-(c.x - cam.x), -(c.z - cam.z)); P.pitch = Math.atan2(c.y - cam.y, Math.hypot(c.x - cam.x, c.z - cam.z)); P.syncCamera(); await pass(300); };
    const west = hung().find((s) => s.center.x < 0), east = hung().find((s) => s.center.x > 0), cultWas = ST.value('cult');
    await under(west);
    ban.near = { prompt: prompt(), witnesses: a.witnesses().length };
    key('KeyE'); await pass(200);
    ban.unseen = { pull: F.lastPull || null, has: P.sheet.count('cult_banner'), hung: hung().length, said: said(), cult: r2(ST.value('cult') - cultWas), taken: F.state.banner.taken };
    const m4 = await meet(odessa), n3 = hud.notes.length;
    ban.give = m4.does; ban.gave = F.talk(P.personNear()); await pass(200);
    ban.done = { said: said(), state: F.state.banner.state, has: P.sheet.count('cult_banner'), words: words(), vals: vals(), notes: notes(n3) };
    ban.warm = (await meet(odessa)).said; ban.onceOnly = F.promptFor(odessa);
    // the same again with Faye watching (the check hands the favor back for this): the Cult thinks less, and she takes it personally
    F.state.banner.state = 'on'; F.state.banner.taken = null; F.lastPull = null;
    const cult1 = ST.value('cult'), n4 = hud.notes.length;
    await under(east); const at = P.pos.clone();
    stand(faye, at.x - 2.5, at.z + 2.5, Math.atan2(2.5, -2.5)); await pass(300); await under(east);
    ban.seenBy = a.witnesses().map((n) => n.person?.id || 'townsperson');
    key('KeyE'); await pass(200);
    ban.seen = { pull: F.lastPull || null, said: said(), cult: r2(ST.value('cult') - cult1), fayeMinds: W.minds(faye), flagged: F.state.banner.seen, notes: notes(n4), hung: hung().length };
    const fy = await meet(faye); ban.fayeCold = { tone: fy.tone, said: fy.said };
    // (She says so the next time you speak to her, once: step 8, the Story tab's final script.)
    __wl.talk.start(faye); ban.fayeLine = __wl.talk.read()?.text; __wl.talk.close(); await pass(300); __wl.talk.start(faye); ban.fayeOnce = __wl.talk.read()?.text; __wl.talk.close(); await pass(400); hud.menu(false); await pass(100);
    P.sheet.remove('cult_banner'); F.state.banner.state = 'done';
    out.banner = ban;

    // ---- 5. Amos's stall: his goods are his; a theft nobody sees costs nothing, one that is seen costs with Goodhaven ----
    out.stage = 'stall';
    const stl = {}, goods = () => a.dynamics.filter((d) => d.stall), good = (k) => goods().find((d) => d.id.startsWith(k));
    W.state.knows = {}; faye.knows = null; ST.state.v.town = 0; L.stall(a);
    stl.out = goods().map((d) => d.id).sort(); stl.owner = goods().map((d) => L.owned(d)).join(',');
    stl.rest = goods().every((d) => { const t = d.body.translation(); return t.y > 0.9 && t.y < 1.2 && Math.abs(t.z - __wl.AMOS_STALL.pos[1]) < 0.5; });
    const reach = async (d) => { const t = d.body.translation(); me(t.x, t.z + 1.25, 0); await raf(); const cam = P.camera.position; P.pitch = Math.atan2(t.y - cam.y, Math.hypot(t.x - cam.x, t.z - cam.z)); P.syncCamera(); await pass(300); };
    // unseen: everyone turned away
    stand(faye, -2.2, -29.05, Math.PI); for (const n of folk()) away(n, folk().indexOf(n));
    await reach(good('bandage'));
    stl.unseen = { prompt: prompt(), witnesses: a.witnesses().length, town0: ST.value('town') };
    key('KeyE'); await pass(200);
    Object.assign(stl.unseen, { said: said(), has: P.sheet.count('bandage'), town: ST.value('town'), amos: W.attitudeOf('amos'), last: W.last?.kind + ':' + W.last?.seen, gone: [...ST.state.stall.gone] });
    // seen: a townsperson is looking
    const watcher = folk()[0]; await reach(good('ammo_box'));
    stand(watcher, P.pos.x - 2.5, P.pos.z + 2.5, Math.atan2(2.5, -2.5)); await pass(300); await reach(good('ammo_box'));
    stl.seenBy = a.witnesses().length; const roundsWas = P.sheet.count('rounds'), n5 = hud.notes.length;
    key('KeyE'); await pass(200); const stole = said(); await tell();
    stl.seen = { said: stole, rounds: P.sheet.count('rounds') - roundsWas, town: ST.value('town'), words: words().town, amos: W.attitudeOf('amos'), watcher: W.minds(watcher), notes: notes(n5) };
    const wm = await meet(watcher); stl.cold = { tone: wm.tone, said: wm.said };
    // the next morning the stall is set out again
    // (The new day is told to the town here and now: a day lets a little of a bad name go, and left to the game's
    // own look at the calendar that landed wherever it fell in what follows, once before the thing was in hand.)
    C.day += 1; W.tick(); L.stall(a); stl.nextDay = goods().map((d) => d.id).sort(); stl.dayTown = ST.value('town');
    // carried off in the hands: it is yours to look at until you have gone four metres with it
    const pick = good('bandage'), lt = { ...pick.body.translation() }; away(watcher, 0); await reach(pick);
    P.pickUp(pick); await pass(500);
    stl.held = { owner: L.owned(pick), town: ST.value('town'), inHand: P.held === pick };
    // (Walked off with, a step at a time. What this part is about is whose the thing is, not how well it is carried:
    // if it catches on something and is put down before the four metres are up, that is counted, it is picked up
    // again where it lies, and the walk goes on.)
    let snags = 0, lag = 0;
    for (let dz = 1.5; dz <= 7; dz += 0.35) {
      me(lt.x, lt.z + dz, 0); await pass(120);
      if (P.held === pick) { const t = pick.body.translation(); lag = Math.max(lag, Math.hypot(t.x - P.pos.x, t.z - P.pos.z)); }
      else if (L.owned(pick) && snags < 4) { snags++; const t = pick.body.translation(); me(t.x, t.z + 1.0, 0); await raf(); const cam = P.camera.position; P.pitch = Math.atan2(t.y - cam.y, Math.hypot(t.x - cam.x, t.z - cam.z)); P.syncCamera(); await pass(200); P.pickUp(pick); await pass(400); dz -= 0.35; }
    }
    await until(() => !L.owned(pick), 4000);
    stl.carried = { owner: L.owned(pick), free: !!pick.free, dropped: pick.dropped || null, renamed: pick.id !== 'bandage-stall', said: said(), town: ST.value('town'), gone: [...ST.state.stall.gone].sort(), snags, lag: r2(lag), inHand: P.held === pick };
    P.putDown(); await pass(300);
    // breaking what is his, seen, is a smaller offence
    const lamp2 = good('lantern'); stand(watcher, P.pos.x - 2.5, P.pos.z + 2.5, Math.atan2(2.5, -2.5)); await pass(300);
    const townB = ST.value('town'); stl.breakSeenBy = a.witnesses().length;
    lamp2.thrownBy = P; __wl.fireDice = () => 1; a.shatter(lamp2, { x: 0, y: 1, z: 0 }); __wl.fireDice = null; await pass(200);
    stl.broke = { town: r2(ST.value('town') - townB), last: W.last?.kind, gone: ST.state.stall.gone.includes('lantern'), back: !!good('lantern') };
    C.held = 18.5 * 60; C.minutes = C.held; L.stall(a); stl.evening = goods().length;
    C.held = 9.2 * 60; C.minutes = C.held; L.stall(a);
    out.stall = stl;

    // ---- 6. A gun in town: in your hand it scares people (no crime); fired where someone sees, Goodhaven thinks less ----
    out.stage = 'gun';
    const gun = {}; W.state.knows = {}; ST.state.v.town = 0; watcher.knows = null;
    if (!P.sheet.count('revolver')) P.sheet.add('revolver'); P.gun.loaded = 6;
    me(0.5, -2, 0); const near = folk()[1], far = folk()[2];
    stand(near, 0.5, -6.5, 0); stand(far, 0.5, -13, 0); await pass(400);       // (both face you; whether one runs is whether the game says so)
    OWN.drawn = ownWas.drawn || 7; hud.toast(''); const townG = ST.value('town');
    P.draw(true); await until(() => near.state === 'flee', 5000);
    gun.drawn = { ran: near.state === 'flee', said: said(), town: ST.value('town') - townG, farStays: far.state !== 'flee' };
    OWN.drawn = 0; away(near, 1); stand(far, 0.5, -13, 0); await pass(300);
    gun.seenBy = a.witnesses().length;
    const can = { armed: P.armed, canFight: P.canFight, held: !!P.held, down: !!P.down, reloading: P.gun.reloading, loaded: P.gun.loaded, light: r2(__wl.senses?.light?.now ?? -1), sees: a.witnesses().map((n) => n.person?.id || n.person?.name || 'folk') };
    P.gun.cool = 0; P.pitch = 1.2; P.syncCamera(); const shot = P.fire(); const lastNow = W.last ? { ...W.last } : null; await pass(150);
    gun.fired = { town: ST.value('town') - townG, said: said(), last: W.last?.kind, farMinds: W.minds(far), shot: shot === false ? false : (shot?.who ? 'hit someone' : 'fired'), can, lastNow, farState: far.state };
    P.gun.cool = 0; P.fire(); await pass(150); gun.again = ST.value('town') - townG;
    // (Unseen means unseen by anyone: whoever else happens to be looking, one of the six on their rounds as likely
    // as not, is stood out of the way with their back turned, like the one who was put there to watch.)
    OWN.gun = 0; stand(far, 0.5, -13, Math.PI); gun.lookers = a.witnesses().map((w) => w.person?.id || 'folk'); a.witnesses().forEach((w, i) => away(w, 4 + i)); await pass(300); gun.unseenBy = a.witnesses().length;
    P.gun.cool = 0; P.fire(); await pass(150); gun.unseen = ST.value('town') - townG;
    OWN.gun = ownWas.gun; P.holster();
    out.gun = gun;

    // ---- 7. The crate job: a full shift and Goodhaven thinks better of you; Junie gives no work to someone she saw steal ----
    out.stage = 'job';
    const job = {}; ST.state.v.town = 0; W.state.knows = {}; junie.knows = null;
    Object.assign(J.state, { day: C.day, done: __wl.CRATE_JOB.shift - 1, owed: 0, on: true, from: 0 }); J.sync(a);
    const [dx, , dz] = __wl.CRATE_JOB.drop; me(dx + 3, dz + 3, 0);
    const cr = a.crate('crate-job-check', [dx, 0.4, dz], __wl.CRATE_JOB.size, { color: 1 }); cr.job = true;
    await until(() => !J.state.on, 5000);
    job.full = { done: J.state.done, town: ST.value('town'), on: J.state.on }; a.removeLoose(cr);
    // carrying one the job's way is no theft; carried well off it, with someone looking, it is
    { const c2 = a.crate('crate-job-check2', [3, 0.4, -25], __wl.CRATE_JOB.size, { color: 1 }); c2.job = true; c2.delivered = true; await pass(400);
      const w = folk()[0], t0 = ST.value('town'); stand(w, -2, -20, Math.atan2(-4, -3.6));
      me(3, -23.6, 0, 0.95, -0.5); await pass(300); const picked = P.pickUp(c2); await pass(500);
      job.onTheWay = { picked, held: P.held === c2, said: said(), cost: ST.value('town') - t0 };
      // (A passer-by in the way knocks it out of your hands now and then, as on Dec 24: then it is picked up again and carried on.)
      let again = 0;
      for (let x = 3; x >= -9; x -= 0.3) { me(x, -23.6, 0, 0.95, -0.5); await pass(110); if (c2.walked) break; if (P.held !== c2 && again < 4) { again++; const t = c2.body.translation(); me(t.x, t.z + 1.1, 0, 0.95, -0.5); await pass(200); P.pickUp(c2); await pass(400); x = Math.min(x, P.pos.x) + 0.3; } }
      job.again = again;
      const walkSaid = said(); await tell(); job.walkedOff = { walked: !!c2.walked, at: r2(P.pos.x), held: P.held === c2, cost: ST.value('town') - t0, last: W.last?.kind + ':' + W.last?.seen, said: walkSaid };
      P.putDown(); await pass(200); a.removeLoose(c2); ST.state.v.town = 10; W.state.knows = {}; away(w, 0); }
    // (The clock is put on to noon first and the town told of it, and only then is its standing set: the hours
    // between let a third of a point of a good name go, whenever the game next looked at the calendar.)
    Object.assign(J.state, { done: 3, on: true, from: 3 }); C.held = 12 * 60; C.minutes = C.held; W.tick(); ST.state.v.town = 10; D.resync?.(); await until(() => !J.state.on, 5000);
    job.none = { town: ST.value('town'), on: J.state.on };
    C.held = 9.2 * 60; C.minutes = C.held; D.resync?.(); await pass(600); a = __wl.area;
    const junie2 = six('junie');
    if (junie2) { stand(junie2, 0.5, -11, 0); W.offence('theft', { seen: [junie2] }); const mj = await meet(junie2); job.refused = { prompt: mj.prompt, tone: mj.tone, talked: J.talk(P.personNear()) }; await pass(150); job.refused.said = said(); }
    Object.assign(J.state, JSON.parse(jobWas)); J.sync(a);
    out.job = job;

    // ---- 8. A killing that is told: the largest drop with the victim's group, and with Goodhaven as well; Hated means no talk ----
    out.stage = 'hated';
    const hate = {}; W.state.knows = {}; ST.state.v = { council: 0, cult: 0, town: 0 };
    const n6 = hud.notes.length, od2 = six('odessa');
    W.told(null, 'killing', { crime: { kind: 'killing', group: 'council', told: false } });
    hate.vals = vals(); hate.words = words(); hate.notes = notes(n6); hate.sheet = /The Council\s*Hated/.test(sheet());
    if (od2) { stand(od2, 3.5, -11, 0); od2.knows = null; const mo = await meet(od2); hate.odessa = { tone: mo.tone, said: mo.said, prompt: mo.prompt, offers: F.promptFor(od2) }; }
    out.hated = hate;

    // ---- 9. It is all in the save ----
    out.stage = 'save';
    ST.state.v = { council: 22, cult: -8, town: 10 };
    __wl.doSave('standing check');
    const raw = __wl.saves.newest()?.data;      // (D-095: several saves are kept now; the one just written is the newest)
    out.saved = raw ? { v: raw.memory.standing.v, favors: [raw.memory.standing.favors?.pamphlets?.state, raw.memory.standing.favors?.banner?.state], stall: !!raw.memory.standing.stall, warned: !!raw.memory.standing.warned } : null;

    // ---- 10. Private rooms ----
    out.stage = 'rooms';
    const rooms = {}; W.state.knows = {}; W.state.standing = null; OWN.warn = 1.5;
    // the pub: the common room and the free bed upstairs are open; the two owned bedsides are not
    await __wl.go('pub'); a = __wl.area; await wait(500);
    const H = 3.2, room = (x, y, z) => { me(x, z, 0, y + 0.95); return L.roomAt(a)?.id || null; };
    rooms.pub = { common: room(0, 0, 2), freeBed: room(2.75, H, -3.3), faye: room(-0.2, H, -3.4), lottie: room(4.1, H, -2.9), landing: room(-5, H, -1) };
    me(2.75, -3.3, Math.atan2(0.95, 0.6), H + 0.95); await pass(250); rooms.pub.sleep = !!P.bedNear(); rooms.pub.keeper = a.keeper;
    rooms.pub.owned = [...new Set(a.dynamics.filter((d) => d.owner).map((d) => d.id.replace(/-.*/, '') + ':' + d.owner))].sort().join(' '); rooms.pub.freeJunk = a.dynamics.filter((d) => /^(mug|bottle|plate|bowl)/.test(d.id) && !d.owner).length;
    // the store: the shop is open in its hours and shut outside them; the back room is the Teagues' at any hour
    await __wl.go('store'); a = __wl.area; await wait(500);
    rooms.store = { shopByDay: room(1, 0, 2), backByDay: room(-1.5, 0, -2.6) };
    C.held = 20 * 60; C.minutes = C.held; rooms.store.shopAtNight = room(1, 0, 2); C.held = 9.2 * 60; C.minutes = C.held;
    // the house: Odessa's and Eli's at all hours. Caught: told to leave; staying costs; and so does coming back.
    await __wl.go('town'); __wl.timeTo(6.4, C.day); C.held = C.minutes; await wait(400);
    L.lastTrespass = null; const cost = () => r2(ST.value('council') + ST.value('town'));       // (whichever of them catches you: Odessa is Council, Eli a townsman)
    await __wl.go('house-0'); a = __wl.area; await wait(300);
    const od3 = six('odessa'), el3 = six('eli'), host = od3 || el3; rooms.home = { odessa: !!od3, eli: !!el3, things: a.dynamics.length, owned: a.dynamics.filter((d) => d.owner).length };
    if (host) {
      const other = host === od3 ? el3 : od3; if (other) { real.set(other, other.update); other.update = () => { other.mixer.update(1 / 60); }; other.yaw = other.yaw; }
      const hp = host.obj.position; real.set(host, host.update); host.update = () => { host.mixer.update(1 / 60); };
      me(a.spawn.pos[0], a.spawn.pos[2], 0); await raf();
      const turn = () => { host.yaw = Math.atan2(P.pos.x - hp.x, P.pos.z - hp.z); if (other) other.yaw = Math.atan2(other.obj.position.x - P.pos.x, other.obj.position.z - P.pos.z); };
      turn();
      await until(() => !!L.lastTrespass, 4000);
      rooms.warned = { ...L.lastTrespass, said: said(), cost: cost() };
      L.lastTrespass = null; turn(); await until(() => !!L.lastTrespass, 6000);
      // (They say so to your face, and leaving it at that is what costs: D-140, src/caught.js.)
      const face_ = async () => { const T = __wl.talk; await until(() => T.open, 16000); const t = T.read(); if (T.open) T.leave(); await pass(200); return t; };
      const t1 = await face_(); rooms.stayed = { ...L.lastTrespass, said: t1?.text || said(), replies: t1?.replies?.length || 0, cost: cost(), minds: L.lastTrespass ? W.attitudeOf(L.lastTrespass.by) : null, group: L.lastTrespass ? __wl.MEMBERS[L.lastTrespass.by] : null };
      L.lastTrespass = null; await pass(2500); rooms.onceAVisit = !L.lastTrespass && cost();
      // out and back in: no second warning
      await __wl.go('town'); await wait(300); L.lastTrespass = null; await __wl.go('house-0'); a = __wl.area; await wait(300);
      const host2 = six(host.person.id), other2 = six(host === od3 ? 'eli' : 'odessa');
      if (host2) {
        host2.update = () => { host2.mixer.update(1 / 60); }; if (other2) other2.update = () => { other2.mixer.update(1 / 60); };
        me(a.spawn.pos[0], a.spawn.pos[2], 0); await raf(); host2.yaw = Math.atan2(P.pos.x - host2.obj.position.x, P.pos.z - host2.obj.position.z);
        if (other2) other2.yaw = Math.atan2(other2.obj.position.x - P.pos.x, other2.obj.position.z - P.pos.z);
        // (Whoever is to catch you is awake and keeps facing you, as on the first visit; and if nobody does catch
        // you, what they were doing is written down.)
        const woke = !host2.senses; if (woke) { host2.offSpot?.(); host2.state = 'hit'; host2.timer = 99; }
        const why = { state: host2.state, woke, spot: host2.spot?.type || null, seen: a.witnesses().includes(host2), room: L.roomAt(a)?.id || null };
        await until(() => { host2.yaw = Math.atan2(P.pos.x - host2.obj.position.x, P.pos.z - host2.obj.position.z); return !!L.lastTrespass; }, 6000);
        const t2 = await face_(); rooms.back = { ...L.lastTrespass, said: t2?.text || said(), cost: cost(), why: L.lastTrespass ? null : { ...why, later: { state: host2.state, senses: !!host2.senses, seen: a.witnesses().includes(host2), room: L.roomAt(a)?.id || null } } };
      }
    }
    { const by = rooms.warned?.by, w = __wl.LAW_WORDS.caught[by] || {}, bare = (s) => String(s || '').replace(/[*“”]/g, '').replace(/^\w+: /, '').trim(); rooms.words = [bare(rooms.warned?.said) === bare(w.room), bare(rooms.stayed?.said) === bare(w.still)]; }
    out.rooms = rooms;

    // ---- 11. The six's looks: fixed, and nobody else is given the same outfit and head ----
    out.stage = 'looks';
    const PP = __wl.people, lk = {}, pair = (l) => l.outfit + '|' + l.head;
    const mine = D.people.map((p) => PP.validLook(p.look)), keys = new Set(mine.map(PP.lookKey)), pairs = new Set(mine.map(pair));
    let clashKey = 0, clashPair = 0; for (let i = 0; i < 200; i++) { const l = PP.lookFor(i); if (keys.has(PP.lookKey(l))) clashKey++; if (pairs.has(pair(l))) clashPair++; }
    lk.fixed = D.people.every((p) => !!p.look) && mine.every((l, i) => { const k = D.people[i].look; return (k.base ? ['set', 'faceOf', 'skin', 'top', 'bottom', 'hairStyle', 'beard', 'hat', 'glasses', 'build'] : ['outfit', 'head']).every((q) => k[q] === undefined || l[q] === k[q]); });
    lk.distinct = keys.size; lk.clashKey = clashKey; lk.clashPair = clashPair; lk.outfits = mine.map((l) => (l.base ? l.faceOf : l.outfit)).join(',');
    out.looks = lk;
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 700); }
  // ---- everything back as it was ----
  delete P.update; Math.random = dice; __wl.fireDice = null;
  T0.toast = toast0;
  Object.assign(OWN, ownWas);
  // (The drifter's record is put back in place: the game holds on to that very object.)
  { const m = JSON.parse(memoryWas), S = W.state, dr = __wl.drifter; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, m); for (const k of Object.keys(dr)) delete dr[k]; Object.assign(dr, drifterWas); S.drifter = dr; }
  __wl.director.dead?.clear(); for (const id of W.state.dead?.named || []) __wl.director.dead.add(id);
  { const s = JSON.parse(packWas); P.sheet.pack = new Map(Object.entries(s.pack)); P.sheet.money = moneyWas; P.sheet.health = P.sheet.maxHealth; }
  if (P.armed) P.holster(); P.gun.loaded = gunWas; if (P.held) P.putDown();
  Object.assign(J.state, JSON.parse(jobWas));
  C.held = null; C.minutes = clockWas.minutes; C.day = clockWas.day; C.held = clockWas.held;
  F.forgetGreetings(); __wl.director.setEnabled(true); await __wl.go('town'); __wl.director.resync?.(); __wl.hud.menu(menuWas);
  __wl.doSave('after the standing check');
  return out;
})()

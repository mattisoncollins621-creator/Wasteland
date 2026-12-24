// Phase 4, build 2 (D-125), played out in the page and judged in tools/smoke-test.mjs: people pushed over the pier's and
// the quay's edges go in, swim, and climb out by the ladders with their hands and feet on the rungs, or wade out by the
// beach; who fights and who goes home; what is said, and that a line rests; a push that is seen counts; somebody knocked
// out floats, goes under and is gone for good, or is swum in by you and comes round; too badly hurt to swim; alight and in
// off the pier; into a rowboat and out of it; put back in off the ladder; saving and leaving with somebody in the water.
// The world is stepped by hand where only the townsfolk are in it, so a minute of theirs takes a few seconds.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms)));
  const W = __wl, P = W.player, hud = W.hud, T = W.THREE, B = W.bodies, { witness, clock, overboard } = W, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const r2 = (v) => Math.round(v * 100) / 100, menuWas = hud.menuOpen(), memoryWas = JSON.stringify(witness.state), packWas = JSON.stringify(P.sheet.toJSON()), until = async (f, ms = 30000, step = 100) => { for (let t0 = performance.now(); performance.now() - t0 < ms;) { if (f()) return true; await new Promise((r) => setTimeout(r, step)); } return !!f(); };
  const me = (x, y, z, yaw = 0, pitch = 0) => { P.body.setTranslation({ x, y, z }, true); P.pos.set(x, y, z); P.yaw = yaw; P.pitch = pitch; P.vy = 0; P.vel?.set(0, 0); };
  const put = (n, x, z, yaw = 0) => { const a = W.area, q = a.onNav(x, 0.1, z); if (n.spot && !n.spot.temp) n.spot.claimedBy = null; n.agent.teleport(q); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.obj.rotation.set(0, yaw, 0); n.yaw = yaw; n.spot = n.constructor.point(q, 'stand', yaw); n.state = 'act'; n.timer = 900; n.dest = null; n.leaving = false; n.play('Idle_Loop', { fade: 0 }); };
  const make = (i, x, z, o = {}) => { const a = W.area, n = new W.NPC(i, a, { at: [x, 0, z], ...o }); a.npcs.push(n); put(n, x, z); n.brave = false; n.obj.visible = true; return n; };
  const empty = async (place = 'town') => {
    if (P.dragging) P.letGo(); if (W.book.open) W.book.hide(); W.view(null); if (W.area.id !== place) { await W.go(place); await wait(500); }
    const a = W.area; W.director.setEnabled(false); B.leave(); for (const n of [...a.npcs]) a.removeNpc(n);
    const m = W.save.memory; m.lying = {}; m.out = []; m.pockets = {}; m.dead = { named: [], fillers: [], byPlayer: [] }; m.knows = {}; m.said = {}; m.own = []; m.wet = {}; W.director.dead = new Set(); B.reload(); witness.sync(a); a.setFillers(0, true); overboard.attach(a);
    a.onDeath = (x) => { witness.death(x); if (x.drowned) B.lost(x); else B.died(x); }; a.fillerWant = 0; return a;
  };
  // (Everybody animated and in view as far as the world knows: the camera of the game stands off the pier's end.)
  const DT = 1 / 30, step = (sec, each) => { for (let t = 0; t < sec; t += DT) { W.step(DT); overboard.tick(DT); if (each?.(t)) return t; } return sec; };
  const shove = (n, ux, uz) => { const p = n.obj.position; me(p.x - ux * 1.1, 0.97, p.z - uz * 1.1, Math.atan2(-ux, -uz)); const res = { attack: 'shove', hit: true, push: W.combat.ATTACKS.shove.push, damage: 0, stagger: 0.5, turn: 0 }; n.onStruck(res, P); return n.state === 'swim'; };
  const said = () => overboard.barks.log.map((x) => x.text);
  try {
    const busyWas = overboard.barks.busy; overboard.barks.busy = null; out.tidy = () => { overboard.barks.busy = busyWas; };      // (stepped by hand, the screen's own clock stands still)
    hud.menu(false); W.view(null); W.drifter.dead = true; W.saves.calmNow(); W.setTime(12); P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1); P.crouch(false); P.holster(); W.body.fists = false; P.unlock(); P.keys.clear();

    // ---- 1. Over the edge, and out by the ladders ----
    out.stage = 'edges'; let a = await empty(); const M = a.waterMap;
    out.map = { exits: M.exits.map((e) => e.kind).join(' '), brinks: M.brinks.length, ok: M.brinks.every((b) => a.landAt(b.x + b.ux * 1.6, b.y, b.z + b.uz * 1.6).wet) };
    W.view([-13, 1.5, 40], [-6, -1, 33], true);
    const runs = []; let k = 0;
    for (const [x, z, ux, uz] of [[-7.5, 36, -1, 0], [-4.5, 30.5, 1, 0], [-6, 39.5, 0, 1], [2, 23.6, 0, 1], [-12, 23.6, 0, 1]]) {
      const n = make(k++, x, z), at = n.obj.position.clone(), R = { in: shove(n, ux, uz), phases: [], worst: 0, held: 0, low: 9, jump: 0, turn: 0 }; let last = '', was = at.clone();
      me(-6, 0.97, 18, 0);
      R.took = r2(step(75, () => {
        const S = n.swim, ph = S?.phase || n.state, o = n.obj.position; if (ph !== last) { R.phases.push(ph); last = ph; }
        if (S?.phase === 'climb') { n.mixer && n.obj.updateMatrixWorld(true); const off = n.reach?.off(), F = S.feet?.leg; if (S.t > 0.5 && off) for (const [s, h] of [['l', S.H.l], ['r', S.H.r]]) { if (h.held && off[s] != null) { R.worst = Math.max(R.worst, off[s]); R.held++; } if (F?.[s].held && F[s].want === 1 && F[s].w > 0.98 && F[s].off != null) R.feet = Math.max(R.feet || 0, F[s].off); } }
        if (S?.afloat && S.phase !== 'rising') { const h = n.headAt(new T.Vector3()); R.low = Math.min(R.low, h.y - a.water.surface(h.x, h.z)); }
        if (S && !S.under && S.phase !== 'rising') R.jump = Math.max(R.jump, Math.hypot(o.x - was.x, o.z - was.z)); was.copy(o);
        return !S && R.phases.length > 3;
      }));
      R.worst = r2(R.worst); R.feet = r2(R.feet || 0); R.low = r2(R.low); R.jump = r2(R.jump); R.y = r2(n.obj.position.y); R.radius = r2(n.agent.radius); R.body = n.body.isEnabled(); R.wet = r2(n.dryT || 0); R.home = !!a.changing?.has(n.index); R.touch = !n.untouchable;
      runs.push(R); a.removeNpc(n);
    }
    out.runs = runs;
    // (Several at once, D-129: Matt, Dec 23, "After pushing multiple people in, they could not climb up the ladder". One at a
    //  time on it, the nearest first, and nobody waits at a ladder nobody is on or coming to.)
    out.crowd = [];
    for (const [N, x, z, ux, uz, sx, sz] of [[5, -7.5, 34, -1, 0, 0, 1.1], [5, -7.5, 36.5, -1, 0, 0, 0.9], [4, 2, 23.6, 0, 1, 1, 0]]) {
      const L = []; for (let i = 0; i < N; i++) { const n = make(i, x + sx * (i % 4), z + sz * (i % 4)); L.push(n); shove(n, ux, uz); step(1.1); }
      me(-6, 0.97, 18, 0); let idle = 0, worst = 0, most = 0; const at = L.map(() => null);
      step(120, (t) => {
        L.forEach((n, i) => { if (at[i] == null && (!n.swim || n.swim.phase === 'ashore')) at[i] = r2(t); }); most = Math.max(most, ...M.exits.map((e) => L.filter((n) => /climb|mount/.test(n.swim?.phase || '') && n.swim.exit === e).length));
        const stuck = M.exits.some((e) => e.kind === 'ladder' && L.some((n) => n.swim?.phase === 'wait' && n.swim.way?.exit === e) && !L.some((n) => n.swim?.exit === e && n.swim.phase !== 'swim')); idle = stuck ? idle + DT : 0; worst = Math.max(worst, idle); return at.every((v) => v != null);
      });
      out.crowd.push({ n: N, at, idle: r2(worst), most }); for (const n of L) a.removeNpc(n);
    }
    // (By your own hands: a click with them down. RULES: a check of something the player does presses the player's button.
    //  The game is told that it has the mouse: asked for it here, the test browser gives it and takes it back when it likes,
    //  and each time it does the handbook opens and the world stands still for whatever check comes next.)
    { const n = make(7, -7.5, 34); W.view(null); me(-6.45, 0.97, 34, Math.PI / 2, -0.1); await wait(500); me(-6.45, 0.97, 34, Math.PI / 2, -0.1); await wait(200); const c = document.querySelector('canvas'), before = P.lastShove; Object.defineProperty(P, 'locked', { value: true, configurable: true }); for (let i = 0; i < 4 && n.state !== 'swim'; i++) { c.dispatchEvent(new MouseEvent('mousedown', { button: 0, bubbles: true })); dispatchEvent(new MouseEvent('mouseup', { button: 0, bubbles: true })); await wait(900); }
      out.click = { shoved: P.lastShove !== before && P.lastShove?.who === n, in: n.state === 'swim' }; delete P.locked; a.removeNpc(n); W.view([-13, 1.5, 40], [-6, -1, 33], true); }
    // (From further off than a shove carries, they only stagger.)
    { const n = make(6, -6.2, 34); out.far = shove(n, -1, 0); step(1); a.removeNpc(n); }

    // ---- 2. Who comes after you, and what they say ----
    out.stage = 'lines'; const D = W.director, named = (id) => { const p = D.byId[id]; return make(p.index, -7.5, 37, { person: p }); };
    const once = (n) => { overboard.barks.log.length = 0; const from = 0;       // (the game keeps the last sixty: counted from the end of a full list, nothing new is ever found)
      shove(n, -1, 0); me(-5.4, 0.97, 35.5, 1.8); step(60, () => n.swim?.phase === 'ashore'); const f = n.swim?.fights, does = n.swim?.does?.do || null; step(6, () => !n.swim); step(1); return { fights: f, does, state: n.state, said: overboard.barks.log.slice(from).filter((x) => x.who === (n.person?.id || 'f' + n.index)).map((x) => x.text) }; };
    out.named = {};
    for (const id of ['odessa', 'eli', 'junie', 'faye']) { a = await empty(); W.view([-13, 1.5, 40], [-6, -1, 33], true); const n = named(id); out.named[id] = once(n); if (id === 'eli') { put(n, -7.5, 37); out.named.again = once(n); put(n, -7.5, 37); out.named.third = once(n); } a.removeNpc(n); }
    a = await empty(); W.view([-13, 1.5, 40], [-6, -1, 33], true);
    { const n = make(3, -7.5, 37); n.brave = true; const x = once(n); out.brave = { fights: x.fights, state: n.state, foe: n.foe === P, said: x.said }; a.removeNpc(n); }
    // Rest: two lines of a group are used before either comes again; a rested one may be heard again after three days.
    { const b = overboard.barks, m = W.save.memory; m.said = {}; const p1 = b.pick('over'), day = clock.day; m.said[p1.text] = clock.total / 1440; const p2 = b.pick('over'); m.said[p2.text] = clock.total / 1440; const p3 = b.pick('over'), strict = b.pick('over', null, { strict: true }); m.said[p1.text] -= 3.1; const p4 = b.pick('over'); void day;
      out.rest = { other: p1 !== p2, plain: !!p3.plain, strict: strict === null, back: p4 === p1, odessa: b.pick('out', { person: { id: 'odessa' } }) === null && !!b.pick('out', { person: { id: 'eli' } }) }; m.said = {}; }

    // ---- 3. Seen ----
    out.stage = 'seen'; a = await empty(); W.view([-13, 1.5, 40], [-6, -1, 33], true);
    { const n = make(4, -7.5, 34), w = make(5, -6, 29.5), w2 = make(7, -5.4, 27.5); put(w, -6, 29.5, 0); put(w2, -5.4, 27.5, 0); step(0.4); witness.last = null; shove(n, -1, 0); const L = witness.last; let near = 9;
      step(9, () => { near = Math.min(near, ...[w, w2].map((q) => Math.hypot(q.obj.position.x + 7.5, q.obj.position.z - 34))); }); const eyes = [w, w2].filter((q) => q.eyes?.who === n || overboard.lookers.some((l) => l.n === q)).length;
      out.seen = { kind: L?.kind, seen: L?.seen, victim: witness.minds(n), fled: [w, w2].filter((q) => q.state === 'flee').length, eyes, came: r2(near), lines: said().slice(-6), told: null }; step(20); out.seen.told = L?.rec.told; for (const q of [n, w, w2]) a.removeNpc(q); }

    // ---- 4. Knocked out: afloat, under, and gone for good ----
    out.stage = 'under'; a = await empty(); W.view([-13, 1.5, 40], [-6, -1, 33], true);
    { const n = make(2, -7.5, 37); me(-6.3, 0.97, 37, Math.PI / 2); n.goDown(P); B.note(n); me(-6, 0.97, 18, 0); step(3); const h = n.headAt(new T.Vector3()), U = out.under = { sea: !!n.rag?.inSea, high: r2(h.y - a.water.surface(h.x, h.z)), air: r2(n.air), lying: B.list.length };
      witness.last = null; U.took = r2(step(45, () => n.gone)); U.gone = n.gone && !a.npcs.includes(n); U.left = B.list.length; U.dead = W.save.memory.dead.fillers.includes(2); U.crime = witness.last?.kind; U.rags = a.rags.size; }
    // Too badly hurt to swim: they beat at the water, and then float.
    { const n = make(3, -7.5, 37); n.sheet.health = n.sheet.maxHealth * 0.1; shove(n, -1, 0); me(-6, 0.97, 18, 0); let str = 0; step(30, () => { if (n.swim?.phase === 'struggle') str += DT; return n.state === 'down'; }); out.weak = { struggled: r2(str), state: n.state, limp: !!n.limpNow, air: r2(n.air), by: n.downBy === P }; a.removeNpc(n); }

    // ---- 5. Alight, and in off the pier; into the rowboat; put back in off the ladder ----
    out.stage = 'ways'; a = await empty(); W.view([-13, 1.5, 40], [-6, -1, 33], true);
    { const n = make(4, -6, 34); me(-6, 0.97, 27, Math.PI); n.ignite(null, 'body'); const ph = []; let last = ''; step(25, () => { const x = n.swim?.phase || n.state; if (x !== last) { ph.push(x); last = x; } return n.swim?.phase === 'climb' || n.state === 'dead'; }); out.fire = { phases: ph.join(' '), out: !!n.burning?.out || !n.burning, alive: n.sheet.alive, said: said().includes('“It’s out. Oh, God. It’s out.”') }; a.removeNpc(n); }
    for (let k2 = 0; k2 < 5 && !/aboard/.test(out.boat?.phases || ''); k2++) { const n = make(5, -7.5, 28.2 + k2 * 0.3); shove(n, -1, 0); me(-6, 0.97, 18, 0); const ph = []; let last = ''; step(70, () => { const x = n.swim?.phase || n.state; if (x !== last) { ph.push(x); last = x; } return !n.swim && ph.length > 3; }); out.boat = { phases: ph.join(' '), y: r2(n.obj.position.y), out: !n.swim, tries: k2 + 1 }; a.removeNpc(n); }
    { const n = make(6, -6, 39.5); shove(n, 0, 1); me(-6, 0.97, 18, 0); step(40, () => n.swim?.phase === 'climb' && n.obj.position.y > -1.2); const y0 = r2(n.obj.position.y); n.onStruck({ attack: 'shove', hit: true, push: 0.9, damage: 0, stagger: 0.5, turn: 0 }, P); const S = n.swim?.phase; step(3); out.kicked = { y0, phase: S, then: n.swim?.phase, exit: M.exits.filter((e) => e.by && !e.by.gone).length }; a.removeNpc(n); }

    // ---- 6. You swim somebody in ----
    out.stage = 'rescue'; a = await empty(); W.view(null);
    { const n = make(3, -7.5, 37); me(-6.3, 0.97, 37, Math.PI / 2); n.goDown(P); step(3); const R = out.rescue = { afloat: !!n.rag?.inSea };
      // (Carried over to where the beach shelves, so that the swim is a short one.)
      if (n.rag.frozen) n.rag.start(null, true); const p0 = n.rag.parts[0].body.translation(), dx = -27.5 - p0.x, dz = 43 - p0.z; for (const p of n.rag.parts) { const t = p.body.translation(); p.body.setTranslation({ x: t.x + dx, y: t.y, z: t.z + dz }, true); }
      step(0.5); me(-27.5, -2.45, 41.7, Math.PI); await until(() => P.swimming, 8000); const look = () => { const q = n.rag.bones.spine_02.getWorldPosition(new T.Vector3()), e = P.camera.position, ddx = q.x - e.x, ddz = q.z - e.z; P.yaw = Math.atan2(-ddx, -ddz); P.pitch = Math.atan2(q.y - e.y, Math.hypot(ddx, ddz)); };
      look(); await wait(400); look(); await wait(300); R.near = W.bodyAt === n; R.prompt = document.getElementById('prompt')?.textContent || ''; const air0 = n.air;
      const key = (type) => dispatchEvent(new KeyboardEvent(type, { code: 'KeyE', bubbles: true })); key('keydown'); await until(() => P.dragging === n, 5000); key('keyup'); R.hold = P.dragging === n; R.sea = !!P.tow?.sea; await wait(2200);
      { const q = n.rag.byBone.spine_02.body.rotation(), up = new T.Vector3(0, 0, 1).applyQuaternion(new T.Quaternion(q.x, q.y, q.z, q.w)), H = n.headAt(new T.Vector3()); R.faceUp = r2(up.y); R.headNear = r2(Math.hypot(H.x - P.pos.x, H.z - P.pos.z)); R.head = r2(H.y - a.water.surface(H.x, H.z)); const S = n.rag.shoulders(); R.hands = ['l', 'r'].map((s, i) => r2(W.body.arm[s].hand.getWorldPosition(new T.Vector3()).distanceTo(S[i]))); }
      R.airUp = n.air >= air0; R.prompt2 = document.getElementById('prompt')?.textContent || ''; P.yaw = 0.35; P.pitch = -0.2; P.keys.add('KeyW'); let stood = false, ground = false; const z0 = P.pos.z, t0 = performance.now();
      R.ashore = await until(() => { P.yaw = Math.atan2(-(-29.5 - P.pos.x), -(30 - P.pos.z)); if (!P.swimming) stood = true; if (P.tow && !P.tow.sea) ground = true; return ground && !n.rag.inSea && P.pos.z < 32.5 || !P.dragging; }, 90000); P.keys.clear();
      R.stood = stood; R.ground = ground; R.went = r2(z0 - P.pos.z); R.sec = r2((performance.now() - t0) / 1000); R.kept = P.dragging === n; P.letGo(); step(0.6); R.saved = !n.dunked; R.timer = r2(n.timer); step(16, () => n.state !== 'down'); step(1); R.up = n.state !== 'down' && n.state !== 'dead'; R.alive = n.sheet.alive; me(-6, 0.97, 18, 0); await wait(200); a.removeNpc(n); }

    // ---- 6b. The five sounds, your own rungs, and the screen kept awake ----
    out.stage = 'sounds';
    { const snd = W.sound; snd.on = true; W.warmSound(); const K = ['bodyIn', 'thrash', 'rung', 'waterOff', 'goUnder'], has = (k) => snd.takes(k).some((t) => t.ready && t.used); await until(() => K.every(has), 15000); out.sounds = { ready: K.filter(has).join(' ') };
      a = await empty(); W.view([-13, 1.5, 40], [-6, -1, 33], true); const heard = new Set(), playedAt = () => { for (const k of snd.log) heard.add(k); }; const n = make(1, -7.5, 37); shove(n, -1, 0); me(-6, 0.97, 33, 0); step(40, () => { playedAt(); return !n.swim; }); a.removeNpc(n); out.sounds.swim = K.filter((k) => heard.has(k)).join(' '); W.view(null);
      snd.log.length = 0; const L = a.water.ladders.find((l) => l.x === 5); me(5, -2.2, 24.7, 0); await wait(400); P.grabLadder(L, 'up'); P.keys.add('KeyW'); await until(() => !P.ladder, 15000); P.keys.clear(); out.sounds.own = snd.log.filter((k) => k === 'rung').length;
      W.awakeScreen.tick(); await wait(300); out.awake = { can: !!navigator.wakeLock, held: !!W.awakeScreen.held }; hud.menu(true); W.awakeScreen.tick(); await wait(100); out.awake.menu = !!W.awakeScreen.held; hud.menu(false); W.awakeScreen.tick(); await wait(300); out.awake.back = !!W.awakeScreen.held; }

    // ---- 7. Saving and leaving with somebody in the water ----
    out.stage = 'keeping'; a = await empty(); W.view(null);
    { const n = make(3, -7.5, 37); me(-6.3, 0.97, 37, Math.PI / 2); n.goDown(P); B.note(n); me(-6, 0.97, 18, 0); step(9); B.snapshot(); const rec = B.list[0], K = out.keep = { air: rec?.air, mine: rec?.mine, sea: rec?.sea }; const copy = JSON.parse(JSON.stringify(rec)); a.removeNpc(n);
      const m = B.spawn(a, copy); step(0.3); K.back = { sea: !!m?.rag?.inSea, air: r2(m?.air ?? -1), by: m?.downBy === P }; B.snapshot(true); K.left = { gone: !!m?.gone, lying: B.list.length, dead: W.save.memory.dead.fillers.includes(3) }; }
    out.stage = 'done';
  } catch (e) { out.error = `${out.stage}: ${String(e && e.stack || e).slice(0, 600)}`; }
  // Put things back: nobody lying, nothing remembered, the pack and the clock as they were.
  try {
    out.tidy?.(); delete out.tidy; W.view(null); P.keys.clear(); if (P.dragging) P.letGo(); if (W.book.open) W.book.hide();
    B.forget(); await W.go('pub'); await W.go('town');
    const m = JSON.parse(memoryWas); for (const k of Object.keys(witness.state)) delete witness.state[k]; Object.assign(witness.state, m); W.director.dead = new Set(witness.state.dead.named);
    B.reload(); P.sheet = W.Character.fromJSON(JSON.parse(packWas)); W.fire.clear?.(); W.gore.clear();
    W.setTime(9); W.director.setEnabled(true); W.director.resync(); W.area.populate(W.settings.characters);
    me(0.5, 1.2, -21, Math.PI, 0); await wait(400);
    hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e && e.stack || e).slice(0, 400); }
  return out;
})()

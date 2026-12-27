export default async ({ page2, check }) => {
  // What Matt found playing build D (D-149): the watch comes to a shot and looks for a killer; a long gun stays out in front of you when you look down; a bare arm ends
  // in a clean wrist; and nobody goes through anybody on a ladder. Then the watch's own faces and jacket.
  const r = await page2.evaluate(async () => {
    const W = __wl, P = W.player, V = W.THREE, B = W.body, G = W.watch, C = W.crimes, D = W.director, out = {}, r2 = (v) => Math.round(v * 100) / 100, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
    const step = async (sec, until, each) => { let t = 0; for (; t < sec; t += 1 / 30) { await new Promise((f) => requestAnimationFrame(() => f())); each?.(t); if (until?.()) return r2(t); } return until ? null : sec; };
    const put = (x, y, z, yaw = 0) => { P.pos.set(x, y + 0.97, z); P.body.setTranslation(P.pos, true); P.vel?.set(0, 0); P.vy = 0; P.yaw = yaw; }, wait = (ms) => new Promise((f) => setTimeout(f, ms));
    try {
      // ---- A long gun, looking down ----
      out.stage = 'gun'; await W.go('town', { pos: [0, 0, 4], yaw: 0 }); await wait(400); G.on = false; for (const [k, n] of [['hunting_rifle', 1], ['speargun', 1], ['spears', 2], ['rifle_rounds', 5]]) P.sheet.add(k, n);
      const bend = (s) => { const A = B.arm[s], e = A.lower.getWorldPosition(new V.Vector3()), w = A.hand.getWorldPosition(new V.Vector3()), f = new V.Vector3(0, 1, 0).applyQuaternion(A.jointed.root.getWorldQuaternion(new V.Quaternion())); return Math.round(w.sub(e).normalize().angleTo(f) * 57.3); };
      out.gun = {}; for (const kind of ['hunting_rifle', 'speargun']) { if (P.armed) P.holster(); await step(0.5); P.draw(true, kind); await step(8); const L = out.gun[kind] = []; for (const p of [0, -0.7, -1.5]) { P.pitch = p; await step(0.8); P.pitch = p; await step(0.07); B.person.obj.updateMatrixWorld(true); L.push([Math.round(-Math.asin(B.gunAt.F.y) * 57.3), bend('r')]); } }
      P.holster(); await step(0.5); P.pitch = 0;
      // ---- A bare arm ----
      out.stage = 'arm'; if (!P.sheet.count('red_shirt')) P.sheet.add('red_shirt', 1); P.sheet.equip('red_shirt'); await step(1); await W.painted?.(); await step(0.5); B.person.obj.updateMatrixWorld(true);
      { const A = B.arm.r, J = A.jointed, m = B.person.body, pos = m.geometry.attributes.position, si = m.geometry.attributes.skinIndex, idx = m.geometry.index.array, li = m.skeleton.bones.findIndex((b) => b.name === 'lowerarm_r'), w = A.hand.getWorldPosition(new V.Vector3()), q = J.anchor.getWorldQuaternion(new V.Quaternion()), Y = new V.Vector3(0, 1, 0).applyQuaternion(q), p = new V.Vector3(); let past = -9, wide = 0; const used = new Set(idx);
        for (const i of used) { if (si.getX(i) !== li) continue; m.getVertexPosition(i, p); p.applyMatrix4(m.matrixWorld).sub(w); const a = p.dot(Y); if (a > 0.12 || a < -0.06) continue; past = Math.max(past, a); wide = Math.max(wide, p.addScaledVector(Y, -a).length()); } out.arm = { past: r2(past * 100), wide: r2(wide * 100) }; }
      // ---- A ladder ----
      out.stage = 'ladder'; { const a = W.area; D.setEnabled(false); for (const n of [...a.npcs]) a.removeNpc(n); a.setFillers?.(0, true); a.fillerWant = 0;
        const make = (i, x, z) => { const n = new W.NPC(i, a, { at: [x, 0, z] }); a.npcs.push(n); const q = a.onNav(x, 0.1, z); if (n.spot && !n.spot.temp) n.spot.claimedBy = null; n.agent.teleport(q); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = 0; n.spot = n.constructor.point(q, 'stand', 0); n.state = 'act'; n.timer = 900; n.dest = null; n.leaving = false; n.play('Idle_Loop', { fade: 0 }); n.brave = false; n.obj.visible = true; return n; };
        const L = a.water.ladders.find((l) => l.x === 5), shove = (n) => { const p = n.obj.position; put(p.x, 0, p.z - 1.1, Math.PI); n.onStruck({ attack: 'shove', hit: true, push: W.combat.ATTACKS.shove.push, damage: 0, stagger: 0.5, turn: 0 }, P); };
        const apart = (n) => { const o = n.obj.position, f = P.pos.y - 0.95; return Math.hypot(o.x - P.pos.x, o.z - P.pos.z) < 0.5 ? Math.abs(o.y - f) : 9; };
        const one = async (when) => { const n = make(3, 5, 23.4); shove(n); await step(0.5); put(6.6, 0, 22.2, Math.PI); const got = await step(60, () => when(n)); put(L.x, 0, L.z - 0.8, Math.PI); P.ladderCool = 0; await step(0.04); put(L.x, 0, L.z - 0.8, Math.PI); return [n, got]; };
        { const [n, got] = await one((x) => x.swim?.phase === 'climb'), near = !!P.ladderNear(), took = P.grabLadder(L, 'down'); if (P.ladder) P.dropLadder(0); put(6.6, 0, 22.2); const upAt = await step(20, () => !n.swim); await step(0.3); const mine = (put(L.x, 0, L.z - 0.8, Math.PI), P.ladderCool = 0, await step(0.05), !!P.ladderNear()); out.first = { got, near, took, up: upAt, mine }; a.removeNpc(n); }
        { const [n, got] = await one((x) => x.swim?.phase === 'swim' && x.swim.myTurn), took = P.grabLadder(L, 'down'); let min = 9; await step(10, null, () => { if (P.ladder) min = Math.min(min, apart(n)); }); const waits = n.swim?.phase; P.dropLadder(0); put(-6, 0, 18); const then = await step(40, () => !n.swim); out.second = { got, took, min: r2(min), waits, then }; a.removeNpc(n); } }
      D.setEnabled(true);
    } catch (e) { out.error = String(e.stack || e).slice(0, 700); }
    return out;
  });
  if (r.error) console.log('  playtest D check error:', r.error, 'at', r.stage); const J = (o) => JSON.stringify(o), R = r.gun?.hunting_rifle || [], S = r.gun?.speargun || [], F = r.first || {}, N = r.second || {};
  check(R[0]?.[0] < 12 && R[1]?.[0] > 30 && R[2]?.[0] > 45 && R[2]?.[0] < 66 && S[2]?.[0] < 66 && [...R, ...S.slice(1)].every(([, b]) => b < 72), `a long gun at your hip follows your view down and then stays out in front of you, and your wrist does not fold double (degrees down, and the wrist's: ${J(R)}, ${J(S)})`);
  check(r.arm?.past < -2.5 && r.arm?.wide < 3.6 && r.arm?.wide > 1.5, `a bare forearm ends in a clean ring inside the wrist, short of the joint, whichever way the hand bends (${J(r.arm)} cm)`);
  check(F.got != null && !F.near && !F.took && F.up != null && F.mine, `somebody climbing out of the water has the ladder until they are off it, and then it is yours (${J(F)})`);
  check(N.got != null && N.took && N.min > 0.8 && N.waits === 'wait' && N.then != null, `on it first, it is yours: they wait in the water, and climb out when you are off it (${J(N)})`);

  const w = await page2.evaluate(async () => {
    const W = __wl, P = W.player, G = W.watch, C = W.crimes, D = W.director, out = {}, r2 = (v) => Math.round(v * 100) / 100, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), wait = (ms) => new Promise((f) => setTimeout(f, ms));
    const step = async (sec, until, each) => { let t = 0; for (; t < sec; t += 1 / 30) { await new Promise((f) => requestAnimationFrame(() => f())); each?.(t); if (until?.()) return r2(t); } return until ? null : sec; }, put = (x, z) => { const q = W.area.onNav(x, 0, z); P.pos.set(q.x, q.y + 0.97, q.z); P.body.setTranslation(P.pos, true); };
    const fresh = async (hour) => { G.reset(true); for (const k of Object.keys(C.state)) delete C.state[k]; C.state; W.timeTo(hour, 5); await W.go('town', { pos: [0, 0, 4], yaw: 0 }); await wait(300); if (P.armed) P.holster(); P.fistsUp = false; P.sheet.health = P.sheet.maxHealth; G.on = true; await step(1.5); };
    const victim = () => W.area.npcs.filter((n) => n.sheet.alive && !n.gone && !n.person && !n.gunman && !n.sister && !['swim', 'down', 'dead'].includes(n.state)).sort((a, b) => flat(a.obj.position, P.pos) - flat(b.obj.position, P.pos))[0], ids = () => G.members().map((n) => n.person.id).sort().join();
    const kill = (v) => { v.sheet.health = 1; W.witness.crime('killing', v); v.die(P); };
    try {
      // Their looks: a face, and the jacket nobody else has.
      out.stage = 'looks'; await fresh(22); out.looks = G.members().map((n) => [n.person.id, n.look.faceOf, n.look.armor, n.look.hat || '', n.look.hairStyle, n.look.beard]); out.others = W.area.npcs.filter((n) => !n.person?.watch && n.look?.armor === 'watch').length;
      // A shot, and nothing wrong: whoever is on duty runs to it, looks about, and goes back to the round. Nothing is held against you for it by them.
      out.stage = 'shot'; await fresh(12); { const n = G.members()[0]; put(-20, 0); await step(0.3); const o = { ...n.obj.position }, from = r2(flat(o, P.pos)); let fast = 0, close = 99, was = { x: o.x, z: o.z }; W.area.noise(P.pos, 70, P, 'shot'); const hunts = !!G.hunt; put(30, 40); P.crouched = true;
        const at = { x: -20, z: 0 }, ends = await step(60, () => !G.hunt, () => { const p = n.obj.position; fast = Math.max(fast, flat(p, was) * 30); was = { x: p.x, z: p.z }; close = Math.min(close, flat(p, at)); }); P.crouched = false; out.shot = { who: n.person.id, from, hunts, close: r2(close), fast: r2(fast), ends, wanted: C.wanted().length, errand: D.byId[n.person.id].errand }; }
      // A shot of their own, and one too far off, are not news.
      out.stage = 'deaf'; await fresh(12); { const n = G.members()[0]; W.area.noise(n.obj.position, 70, n, 'shot'); const own = !!G.hunt; G.heard({ x: n.obj.position.x + 60, y: 0, z: n.obj.position.z }, 14, P); out.deaf = [own, !!G.hunt]; }
      // Somebody shot dead, and you over them with the gun in your hand: caught at it, with no witness needed; Gus is fetched though he is off duty.
      out.stage = 'red'; await fresh(12); { P.sheet.add('revolver', 1); P.sheet.add('rounds', 12); P.draw(true, 'revolver'); P.gun.loaded = 6; const before = ids(), v = victim(), o = v.obj.position; put(o.x + 2, o.z + 1); await step(0.1); const others = W.area.npcs; W.area.noise(P.pos, 70, P, 'shot'); const c0 = C.state.n || 0; v.sheet.health = 1; C.record('kill', { whose: 'nobody-1', place: 'town', at: [o.x, o.z], seen: [] }); v.die(P);
        const sees = await step(40, () => !!G.chase, () => { P.sheet.health = P.sheet.maxHealth; }), got = C.wanted().length, gus = await step(15, () => ids().includes('gus') && G.members().some((n) => n.person.id === 'gus' && n.gear.slung), () => { P.sheet.health = P.sheet.maxHealth; }); out.red = { before, sees, got, gus, chase: [...(G.chase?.who || [])].map((n) => n.person.id).sort().join() }; }
      // You get away: they look for you where they lost you, and then give it up. Somebody sees you again: they are told.
      out.stage = 'lost'; { const last = { ...P.pos }; P.holster(); G.on = false; const box = [-52, -40]; put(...box); P.sheet.health = P.sheet.maxHealth; G.on = true; const Ch = G.chase; if (Ch) { Ch.unseen = 20; Ch.at = { x: last.x, y: 0, z: last.z }; } P.crouched = true; for (const n of W.area.npcs) n.seesHero = 0;
        G.finish(true); const H = G.hunt; out.lost = { looks: !!H && H.what, there: H && r2(flat(H.at, last)), who: H ? [...H.who].map((n) => n.person.id).sort().join() : '' }; G.reset(true); for (const k of ['gus', 'remy', 'nola']) D.release(k); await step(0.5);
        const t = W.area.npcs.find((n) => !n.person?.watch && n.sheet.alive); G.sighted([t]); out.lost.told = await step(8, () => !!G.hunt); out.lost.at = G.hunt && r2(flat(G.hunt.at, P.pos)); G.reset(true); P.crouched = false; }
      // Two people tell of a killing nobody on the watch saw: they turn out, all three, and go to where it was.
      out.stage = 'told'; await fresh(12); { const before = ids(), c = C.record('kill', { whose: 'nobody-2', place: 'town', at: [20, 0], seen: ['a', 'b'] }); put(-40, 30); P.crouched = true; C.told(c, 'a'); const one = !!G.hunt; C.told(c, 'b'); const H = G.hunt; let close = 99; const near = () => { for (const n of G.members()) close = Math.min(close, flat(n.obj.position, { x: 20, z: 0 })); }; const all = await step(14, () => ids() === 'gus,nola,remy', near); await step(20, null, near); out.told = { before, one, what: H?.what, all, close: r2(close) }; P.crouched = false; }
      // Inside a building: they come in at the door.
      out.stage = 'pub'; await fresh(12); { await W.go('pub'); await wait(300); await step(1); const v = victim(); W.area.noise(P.pos, 70, P, 'shot'); if (v) kill(v); const comes = await step(22, () => G.members().length > 0); out.pub = { v: !!v, comes, who: ids() }; }
    } catch (e) { out.error = String(e.stack || e).slice(0, 700); } finally { G.reset(true); for (const k of Object.keys(C.state)) delete C.state[k]; C.state; G.on = false; if (P.armed) P.holster(); P.sheet.health = P.sheet.maxHealth; }
    return out;
  });
  if (w.error) console.log('  playtest D check error:', w.error, 'at', w.stage); const L = Object.fromEntries((w.looks || []).map(([k, ...x]) => [k, x.join()])), Sh = w.shot || {}, Rd = w.red || {}, Lo = w.lost || {}, To = w.told || {};
  check(L.gus === 'gus,watch,oilskin,cropped,mustache' && L.nola === 'nola,watch,,knot,none' && w.others === 0, `Gus and Nola have their own faces, and the watch's jacket, which nobody else in town wears (${J(w.looks)})`);
  check(Sh.hunts && Sh.from > 5 && Sh.close < 2 && Sh.fast > 3 && Sh.ends > 4 && Sh.ends < 41 && !Sh.wanted && !Sh.errand && !w.deaf?.[0] && !w.deaf?.[1], `a shot in town brings whoever is on duty at a run, from ${Sh.from} m; with nothing wrong they look about and go back to their round (${J(Sh)}; ${J(w.deaf)})`);
  check(Rd.sees != null && Rd.sees < 40 && Rd.got > 0 && !/gus/.test(Rd.before) && Rd.gus != null && /gus/.test(Rd.chase), `with a gun in your hand over somebody just shot, you are caught at it, and Gus comes with the shotgun though he was off duty (${J(Rd)})`);
  check(Lo.looks === 'kill' && Lo.there < 1 && Lo.who && Lo.told != null && Lo.told > 3 && Lo.at < 2, `get away from them and they look for you where they lost you; and with a killer about, whoever sees you sends them there (${J(Lo)})`);
  // (Eight to thirteen seconds, and up to four more while you stand in the doorway they come in by.)
  check(!To.one && To.what === 'kill' && To.all != null && To.close < 2.5 && w.pub?.v && w.pub.comes > 6 && w.pub.comes < 18, `two people telling of a killing turns out all three of them, to where it was done; and into a building they come by the door (${J(To)}; ${J(w.pub)})`);
};

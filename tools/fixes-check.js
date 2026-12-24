// The fix pass (D-122), played out in the page and judged in tools/smoke-test.mjs: a body let go of after a long drag
// comes to rest instead of freezing; the hands on it are round its wrists; a limb comes off clean, with a place to hold
// it by; people walk on straight legs that stay where they are put; two who meet in a narrow gap get by; nobody is sent
// for a stroll to somewhere they cannot get; the player's faces; at every place somebody works, their hands are on it;
// and a crate stands somewhere before it is carried and after, for you to take with E (D-123: this used to call the
// game's own function for it, and so never saw that the key did nothing). Splitting firewood, D-123, is here too. Each part writes what it found under its own name.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms)));
  const W = __wl, P = W.player, hud = W.hud, T = W.THREE, B = W.bodies, { RAG, witness, clock } = W, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const r2 = (v) => Math.round(v * 100) / 100, menuWas = hud.menuOpen(), memoryWas = JSON.stringify(witness.state), dice = Math.random;
  const until = async (f, ms = 30000, step = 100) => { for (let t0 = performance.now(); performance.now() - t0 < ms;) { if (f()) return true; await new Promise((r) => setTimeout(r, step)); } return !!f(); };
  // (Counted on the game's own clock: `s` seconds of it.)
  const game = async (s, each = null) => { const a = W.area, t0 = a.time; await until(() => { each?.(); return a.time - t0 >= s; }, 60000, 30); };
  const bone = (n, name) => { const b = n.rag?.bones[name] || n.obj.getObjectByName(name); return b ? b.getWorldPosition(new T.Vector3()) : null; };
  const me = (x, y, z, yaw = 0, pitch = 0) => { P.body.setTranslation({ x, y, z }, true); P.pos.set(x, y, z); P.yaw = yaw; P.pitch = pitch; P.vy = 0; };
  const put = (n, x, y, z, yaw = 0) => { const a = W.area, q = a.onNav(x, y, z); if (n.spot && !n.spot.temp) n.spot.claimedBy = null; n.agent.teleport(q); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = yaw; n.obj.rotation.y = yaw; n.target = null; n.going = null; n.aside = null; n.spot = W.NPC.point(q, 'stand', yaw); n.state = 'act'; n.timer = 1e9; n.play('Idle_Loop', { fade: 0 }); };
  const people = () => W.area.npcs.filter((n) => !n.gunman && !n.sister && n.state !== 'dead' && n.state !== 'down' && !n.gone);
  const fresh = async (place, count) => {
    if (P.dragging) P.letGo(); W.view(null);
    if (W.area.id !== place) { await W.go(place); await wait(600); }
    const a = W.area; W.director.setEnabled(false); B.leave(); for (const n of [...a.npcs]) a.removeNpc(n);
    W.save.memory.lying = {}; W.save.memory.out = []; W.save.memory.pockets = {}; W.save.memory.dead = { named: [], fillers: [], byPlayer: [] }; W.director.dead = new Set(); B.reload(); witness.sync(a);
    a.onDeath = null; a.onLimp = null; a.onLimpRest = null; a.onComeRound = null; a.setFillers(count, true); await wait(400); return a;
  };
  // Somebody at a place of the area's, looked at from `off` (right, up, ahead of where they face).
  const at = (a, spot, index = 9400) => { const n = new W.NPC(index, a, { startSpot: spot, person: { id: `check-${index}`, name: 'Someone', steps: [] } }); a.npcs.push(n); n.timer = 1e9; n.actAnim = 'Interact'; return n; };
  // The real key, looking at the middle of a loose thing from where somebody can stand by it.
  const takeByE = async (d, from) => {
    const c = d.mesh.position; me(from.x, from.y ?? 1.2, from.z, 0, 0); await wait(200); const cam = P.camera.position; P.yaw = Math.atan2(-(c.x - cam.x), -(c.z - cam.z)); P.pitch = Math.atan2(c.y - cam.y, Math.hypot(c.x - cam.x, c.z - cam.z)); await wait(150);
    const seen = P.lookAtLoose() === d; for (const t of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(t, { code: 'KeyE', bubbles: true })); await game(1.2); return { seen, held: P.held === d, off: r2(d.mesh.position.distanceTo(cam)), placed: !!d.placed };
  };
  const watch = (n, side = 1.6, back = 1.2, up = 1.5) => { const s = Math.sin(n.yaw), c = Math.cos(n.yaw), o = n.obj.position; W.view([o.x - c * side - s * back, o.y + up, o.z + s * side - c * back], [o.x + s * 0.4, o.y + 0.9, o.z + c * 0.4]); };
  try {
    hud.menu(false); W.view(null); W.drifter.dead = true; W.saves.calmNow(); W.setTime(12); P.keys.clear(); P.holster(); W.body.fists = false; P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1);

    // ---- 1. The walks, off the clips themselves: how straight the leg they stand on is, how far the hips drop, and how
    // fast the planted foot goes back under them (what PACE says it does). ----
    out.stage = 'walks'; out.walks = {};
    for (const [name, look] of [['Walk_Loop', { set: 'm', outfit: 'farmer', head: 'curly' }], ['Walk_F_Loop', { set: 'f', outfit: 'net_mender', head: 'braids' }], ['Walk_Carry_Loop', { set: 'm', outfit: 'farmer', head: 'curly' }]]) {
      const p = W.people.makePerson(W.people.validLook(look)), mx = new T.AnimationMixer(p.obj), clip = W.clips[name]; mx.clipAction(clip).play();
      const N = 48, rows = [], g = (b) => p.obj.getObjectByName(b).getWorldPosition(new T.Vector3());
      for (let i = 0; i < N; i++) { mx.setTime(clip.duration * i / N); p.obj.updateMatrixWorld(true); const h = g('pelvis').y / p.scale; rows.push(['l', 'r'].map((s) => { const a = g('thigh_' + s), k = g('calf_' + s), f = g('foot_' + s), b = g('ball_' + s); return { h, knee: 180 - k.clone().sub(a).negate().angleTo(f.clone().sub(k)) * 180 / Math.PI, y: Math.min(f.y - 0.07 * p.scale, b.y) / p.scale, z: b.z / p.scale }; })); }
      const stand = [], bends = [], back = [], dt = clip.duration / N;
      for (let i = 0; i < N; i++) for (const s of [0, 1]) { const q = rows[i][s], o = rows[i][1 - s], n = rows[(i + 1) % N][s]; bends.push(q.knee); if (q.y < o.y - 0.035 && Math.abs(q.z) < 0.12) stand.push(q.knee); if (q.y < o.y - 0.02 && n.z < q.z) back.push((q.z - n.z) / dt); }
      const mid = (l) => [...l].sort((a, b) => a - b)[l.length >> 1] ?? null;
      out.walks[name] = { stand: r2(mid(stand)), swing: r2(Math.max(...bends)), hips: r2(Math.min(...rows.map((r) => r[0].h))), planted: r2(mid(back)), pace: W.PACE[name] };
      mx.stopAllAction(); p.body.skeleton.dispose();
    }

    // ---- 2. The player's faces: Jonah's and Wren's own (D-130), and the four older heads the townsfolk's only ----
    out.stage = 'faces';
    {
      const C = W.creator, old = ['ponytail', 'scarred', 'elder', 'silver_bun'], step = (d) => document.querySelector(`[data-step="hairStyle"][data-d="${d}"]`)?.click(), hair = () => C.state.look.hairStyle, o = out.faces = {};
      const L = Array.from({ length: 80 }, (_, i) => C.randomLook(i % 2 ? 'm' : 'f')); o.random = L.filter((l) => l.base && l.head === (l.set === 'f' ? 'wren' : 'jonah')).length; o.kinds = new Set(L.map((l) => [l.hairStyle, l.top, l.bottom, l.skin].join())).size;
      C.open('edit', { look: { set: 'm', outfit: 'fisher', head: 'elder', tint: 0 } }); o.moved = [C.state.look.head, hair(), C.state.look.beard]; const met = [hair()]; for (let i = 0; i < 11; i++) { step(1); met.push(hair()); }
      C.open('edit', { look: { set: 'f', outfit: 'net_mender', head: 'silver_bun', tint: 0 } }); o.movedF = [C.state.look.head, hair(), C.state.look.hair];
      o.met = [...new Set(met)]; o.town = W.people.headNames().filter((h) => old.includes(h)).length;
      document.querySelector('#cpanel [data-act="cancel"]')?.click(); await wait(200); hud.menu(false);          // (Cancel goes back to the menu, where the game waits)
    }

    // ---- 3. Two who meet where there is room for one; and strolls only to where one can get ----
    out.stage = 'gap';
    {
      const a = await fresh('town', 2), [n, m] = people(); let near = 9; const o = out.gap = {};
      me(8, 1.2, -10, 0, 0); put(n, -4.2, 0, -32.5, 0); put(m, -4.3, 0, -26.4, Math.PI); const A = a.onNav(-3.2, 0, -25.5), Z = a.onNav(-4.0, 0, -33); await wait(200);
      n.sendTo(W.NPC.point(A, 'stand')); m.sendTo(W.NPC.point(Z, 'stand')); const t0 = a.time;
      // (Each by the moment they get there. Whoever is first stands only a few seconds and may have gone on by the time the other
      // comes: waiting for both to be standing at once failed one full run, Dec 24.)
      const at = [0, 0], saw = [];
      await until(() => { near = Math.min(near, Math.hypot(n.obj.position.x - m.obj.position.x, n.obj.position.z - m.obj.position.z)); [[n, A], [m, Z]].forEach(([x, q], i) => { if (!at[i] && x.state === 'act' && Math.hypot(x.obj.position.x - q.x, x.obj.position.z - q.z) < 0.6) at[i] = a.time - t0; }); const s = `${n.state} ${m.state}`; if (saw.at(-1)?.[1] !== s && saw.length < 14) saw.push([r2(a.time - t0), s]); return at[0] && at[1]; }, 40000, 30);
      Object.assign(o, { got: at.filter(Boolean).length, secs: r2(Math.max(...at)), near: r2(near), saw });
      let bad = 0; for (let i = 0; i < 120; i++) { const q = n.randomPlace(a), f = n.agent.position(), way = a.query.computePath(f, { x: q.x, y: q.y, z: q.z }), e = way.path?.[way.path.length - 1]; if (!way.success || !e || Math.hypot(e.x - q.x, e.z - q.z) > 0.5) bad++; }
      o.strolls = 120; o.unreachable = bad;
    }

    // ---- 4. Ten seconds and more of dragging, then let go: they fall and lie still, arms and all ----
    out.stage = 'drag';
    {
      const a = await fresh('town', 2), n = people()[0], o = out.drag = {}; put(n, 0, 0, -6, 0); me(0, 1.2, -3.5, 0, 0); await wait(200);
      n.sheet.health = 0; n.goDown({ fightPos: (v) => v.set(0, 1, -5), sheet: { alive: true } }); await until(() => n.limpNow && a.rags.size === 0, 30000);
      const w = bone(n, 'hand_l'), h = bone(n, 'pelvis'), d = Math.hypot(w.x - h.x, w.z - h.z) || 1, dx = (w.x - h.x) / d, dz = (w.z - h.z) / d; me(w.x + dx * 0.6, 1.2, w.z + dz * 0.6, Math.atan2(dx, dz), -0.9); await wait(300); o.held = P.drag(n) && P.dragging === n;
      if (P.dragging) {
        // (Backwards, away from them, up and down the street.)
        let off = 0, seen = 0, t0 = a.time; const A = W.body.arm, x0 = P.pos.x, z0 = P.pos.z; P.keys.add('KeyS');
        await game(11, () => { if (a.time - t0 > 1.2) { off = Math.max(off, A.l.short || 0, A.r.short || 0); seen++; } }); P.keys.delete('KeyS'); o.off = r2(off); o.seen = seen; o.went = r2(Math.hypot(P.pos.x - x0, P.pos.z - z0)); o.still = P.dragging === n;
        P.letGo(); n.timer = 1e9; await game(3.5); await until(() => !n.rag?.active, 12000);
        const floor = (p) => p.y - a.floorAt(p.x, p.y + 0.3, p.z); o.high = r2(Math.max(...['hand_l', 'hand_r', 'foot_l', 'foot_r', 'lowerarm_l', 'lowerarm_r'].map((b) => floor(bone(n, b))))); o.rest = !n.rag?.active;
      }
    }

    // ---- 5. A limb taken off: a clean piece with somewhere to hold it by ----
    out.stage = 'limbs';
    {
      const a = await fresh('town', 2), o = out.limbs = [], G = W.gore; me(0, 1.2, 4, 0, 0);
      for (const [part, i] of [['leftArm', 0], ['rightLeg', 1]]) {
        const n = people()[0]; put(n, -2 + i * 4, 0, -1, 0); await wait(200); n.sheet.health = 0; n.die({ fightPos: (v) => v.set(-2 + i * 4, 1, 1), sheet: { alive: true } });
        const was = new Set(a.dynamics); const d = G.sever(n, part, new T.Vector3(0, 0.5, -1), a); await wait(300); const q = (d && d.mesh ? d : null) || a.dynamics.find((x) => !was.has(x) && x.gore);
        if (!q) { o.push({ part, none: true }); continue; }
        const H = q.mesh.userData.hold || q.mesh.children?.[0]?.userData.hold; o.push({ part, hold: !!H });
      }
    }

    // ---- 6. At work: every place where something is done, somebody at it, and how far their hands are from it ----
    out.stage = 'work'; out.work = {};
    for (const place of ['town', 'pub', 'store', 'house-0']) {
      const a = await fresh(place, 0), rows = [], still = [];
      for (const s of a.spots.filter((x) => x.type === 'work' || x.work)) {
        if (!s.work) { still.push(s.anim || 'none'); continue; }
        const n = at(a, s); me(s.approach.x - Math.sin(s.yaw) * 6, s.approach.y + 1.2, s.approach.z - Math.cos(s.yaw) * 6, s.yaw + Math.PI, 0); watch(n);
        await game(1.8); let short = 0, on = 0, looks = 0; await game(1.2, () => { const f = n.reach?.off(); looks++; if (!f) return; const v = [f.l, f.r].filter((q) => q != null); if (v.length) { on++; short = Math.max(short, ...v); } });
        const tools = Object.values(n.work?.tools || {}); rows.push({ do: s.work.do, name: s.name, short: r2(short), on: on === looks && on > 0, tools: tools.length, shown: tools.filter((m) => m.visible).length });
        a.removeNpc(n); rows[rows.length - 1].left = a.group.children.filter((m) => /^tool-/.test(m.name)).length;
      }
      out.work[place] = { rows, still };
    }
    W.view(null);

    // ---- 7. A crate at an errand's two ends ----
    out.stage = 'errand';
    {
      const a = await fresh('town', 0), E = a.errands, wantWas = a.errandsWant, A = a.named['quay-stack'], Z = a.named['quay-handcart'], o = out.errand = {}, count = (s) => E.slots(s).filter((q) => E.has(q)).length; a.errandsWant = null;
      while (E.top(A)) E.take(E.top(A)); while (E.top(Z)) E.take(E.top(Z)); E.put(E.free(A)); E.put(E.free(A));
      const n = at(a, A); me(A.approach.x - 4, 1.2, A.approach.z - 1, -Math.PI / 2, 0); watch(n, 2, 1); await game(0.8);
      o.before = [count(A), count(Z)]; n.sendTo(Z, { carry: true }); let both = 0, off = 0, bent = 0, seen = 0;
      const look = () => { const f = n.reach?.off(), held = !!n.carried?.visible; if (n.load) { bent++; if (n.load.up && held && n.load.slot.d) both++; } if (held && f && n.reach.arm.l.w > 0.9) { off = Math.max(off, f.l || 0, f.r || 0); seen++; } };
      o.takes = n.state === 'load'; await until(() => { look(); return n.state !== 'load'; }, 20000, 30); o.taken = [count(A), !!n.carried]; o.walks = n.state === 'walk';
      await until(() => { look(); watch(n, 2, 1); return n.state === 'load'; }, 60000, 60); o.sets = n.state === 'load'; await until(() => { look(); return n.state !== 'load'; }, 20000, 30);
      o.after = [count(A), count(Z), !!n.carried]; Object.assign(o, { both, off: r2(off), bent, seen, at: n.spot?.name, state: n.state });
      // Yours to take: then it is not there for them, and they go without.
      W.view(null); const d = E.top(A).d; o.byE = [await takeByE(d, { x: d.mesh.position.x - 1.2, z: d.mesh.position.z })]; o.took = P.held === d; o.gone = count(A); P.keys.clear(); P.putDown(); await wait(200); a.removeLoose(d);
      // (Out of a handcart, over its side, and from between the other crates in it.)
      const C = a.named['pub-handcart']; while (E.free(C)) E.put(E.free(C)); await wait(200); const e = E.top(C).d; o.inCart = count(C); o.byE.push(await takeByE(e, { x: e.mesh.position.x + 1.2, z: e.mesh.position.z + 0.35 })); o.cartLeft = count(C); P.putDown(); await wait(100); a.removeLoose(e); while (E.top(C)) E.take(E.top(C));
      put(n, A.approach.x, 0, A.approach.z, A.yaw); n.spot = A; n.sendTo(Z, { carry: true }); await wait(400); o.without = [n.state, !!n.carried];
      // One comes only where you are not looking.
      a.errandsWant = (name) => (name === 'quay-stack' ? 1 : 0); while (E.top(A)) E.take(E.top(A)); E.slots(A).forEach((s) => { s.took = -1e9; }); W.view(null);
      const S = E.slots(A)[0]; me(S.x - 7, 1.2, S.z, -Math.PI / 2, 0); await wait(300); a.errandTick(); o.watched = count(A); me(S.x - 7, 1.2, S.z, Math.PI / 2, 0); await wait(300); a.errandTick(); o.unseen = count(A);
      // What the day wants at its two ends.
      const D = W.director; o.day = [D.crateAt('town', 'chopping-block', 6.5 * 60), D.crateAt('pub', 'fire', 7.5 * 60), D.crateAt('town', 'pier-crates', 8 * 60), D.crateAt('town', 'chopping-block', 14 * 60)];
      a.errandsWant = wantWas;
    }

    // ---- 8. Splitting firewood: the log breaks in two, the halves go on the pile, and another log is stood up ----
    out.stage = 'wood';
    {
      const a = await fresh('town', 0), w = a.wood, o = out.wood = { phases: [] }, sounds = {}, was = a.onSound; a.onSound = (k, ...r) => { sounds[k] = (sounds[k] || 0) + 1; return was?.(k, ...r); };
      w.tidy(); o.start = [w.whole.length, w.halves.length, !!w.log]; const C = a.named['chopping-block']; let n = at(a, C, 9409); const see = () => { me(-10.6, 1.2, -26.6, Math.PI, 0); W.view([-9.6, 1.5, -25.4], [-11.2, 0.7, -23]); }; see();
      let slip = 0, off = 0, knees = 0, turns = 0, floats = 0, on = 0; const holds = ['free', 'raise', 'strike', 'stuck', 'work', 'lift', 'toPile', 'raiseLog', 'toBlock'];
      const look = () => {
        const L = n.work?.live, s = n.stance?.state(), f = n.reach?.off(); if (!L) return; on++; if (o.phases[o.phases.length - 1] !== L.phase) o.phases.push(L.phase);
        if (s && n.stance.w > 0.98) for (const k of ['l', 'r']) { if (!s[k].up) slip = Math.max(slip, s[k].off); knees = Math.max(knees, s[k].knee); }
        if (f && holds.includes(L.phase) && L.t > 0.12) off = Math.max(off, f.l || 0, f.r || 0); turns = Math.max(turns, Math.abs(L.face()));
        if (w.pair) { o.two = true; o.apart = Math.max(o.apart || 0, r2(w.pair[0].p.distanceTo(w.pair[1].p))); o.flat = Math.min(o.flat ?? 9, r2(Math.max(...w.pair.map((h) => h.p.y)))); }
        if (w.held.length && L.phase !== 'stand') { const l = n.reach.palm('l', new T.Vector3()), r = n.reach.palm('r', new T.Vector3()); for (const h of w.held) floats = Math.max(floats, h.kind === 'whole' ? h.p.distanceTo(l.add(r).multiplyScalar(0.5)) : L.phase === 'lay' ? 0 : h.p.distanceTo(h.side < 0 ? l : r)); }
      };
      await until(() => { look(); return (n.work?.live?.splits || 0) >= 2; }, 90000, 25); o.after = [w.whole.length, w.halves.length]; Object.assign(o, { splits: n.work?.live?.splits, slip: r2(slip), off: r2(off), knees: Math.round(knees * 57.3), turns: r2(turns), floats: r2(floats), on }); o.sounds = { ...sounds };
      // Sent away with the axe in the block's middle and two halves lying there: that is seen to first.
      n.sendTo(a.named['drying-rack']); await wait(100); o.stays = n.state; await until(() => n.state !== 'act', 30000, 50); o.leaves = [n.state, w.held.length, !!w.pair, w.axeAt.sunk, w.halves.length]; a.removeNpc(n);
      // Frightened off in the middle of it: what they held falls, and is put right only once nobody can see.
      w.tidy(); n = at(a, C, 9409); see(); await until(() => n.work?.live?.phase === 'raise' && n.work.live.t > 0.5, 20000, 25); n.scare(a.hero, 8); await game(1.5); o.dropped = [n.state, !!w.axeDown, r2(w.axe.position.y - 0.05), w.user === null];
      await game(3); o.lies = !!w.axeDown; W.view(null); me(-30, 1.2, -12, Math.PI / 2, 0); await until(() => !w.axeDown, 40000, 200); o.tidied = !w.axeDown && w.axeAt.sunk && !!w.log;
      a.onSound = was; a.removeNpc(n); o.drawn = Object.values(w.meshes).map((m) => m.count);
    }
    W.view(null);
    out.stage = 'done';
  } catch (e) { out.error = `${out.stage}: ${e.stack || e}`; }
  Math.random = dice; W.view(null); P.keys.clear(); if (P.dragging) P.letGo(); for (const k of Object.keys(witness.state)) delete witness.state[k]; Object.assign(witness.state, JSON.parse(memoryWas)); W.director.setEnabled(true); if (menuWas) hud.menu(true);
  return out;
})();

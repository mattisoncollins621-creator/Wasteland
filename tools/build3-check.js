// Phase 2, build 3 (D-110), played out in the page and judged in tools/smoke-test.mjs: someone knocked out or shot
// beside a wall, a post or a crate does not come to lie in it (the fall is turned, or the body eased clear), and in
// the open falls as before; a swimmer hauls out over a boat's side and not onto the pier or the quay; a ladder is
// climbed by the player (up from the water, hanging, down, over the top, down from the top with a turn round, let go
// of), with a hand on a real rung all the way and the view never inside anything. Each part writes what it found
// under its own name.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const frames = async (n) => { for (let i = 0; i < n; i++) await raf(); };
  const P = __wl.player, B = __wl.body, hud = __wl.hud, T = __wl.THREE, V = T.Vector3, R = __wl.RAPIER, { LIE, CLIMB, HAUL, LADDER_PROMPT, witness } = __wl, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(witness.state), r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;
  const ID = { x: 0, y: 0, z: 0, w: 1 }, fixed = (c) => { const b = c.parent(); return !c.isSensor() && (!b || b.isFixed()); };
  const promptNow = () => { const p = document.getElementById('prompt'); return p && p.style.display !== 'none' ? p.textContent : ''; };
  const text = (html) => { const d = document.createElement('div'); d.innerHTML = html; return d.textContent; };
  try {
    hud.menu(false); __wl.view(null); __wl.drifter.dead = true; __wl.saves.calmNow(); __wl.director.setEnabled(false); __wl.setTime(12);
    P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1); P.crouch(false); P.holster(); B.fists = false; P.unlock(); P.keys.clear();

    // ---- 1. Falls: knocked out or shot beside something solid ----
    out.stage = 'falls';
    const BONES = ['head', 'neck_01', 'spine_03', 'spine_01', 'pelvis', 'hand_l', 'hand_r', 'lowerarm_l', 'lowerarm_r', 'foot_l', 'foot_r', 'calf_l', 'calf_r', 'thigh_l', 'thigh_r'];
    const fallsIn = async (place, { crates = 0, open = 0, most = 12 } = {}) => {
      if (__wl.area.id !== place) { await __wl.go(place); await wait(700); }
      const a = __wl.area, W = a.world, ball = new R.Ball(0.04); a.onDeath = null;
      if (place === 'town') { a.setFillers(most, true); await wait(500); }
      const inside = (p) => { let hit = null; W.intersectionsWithShape({ x: p.x, y: p.y, z: p.z }, ID, ball, (c) => { const b = c.parent(); if (c.isSensor()) return true; if (b && (b.handle === P.body.handle || a.npcs.some((n) => n.body?.handle === b.handle))) return true; if (b && b.isDynamic()) { const d = a.dynamics.find((q) => q.body.handle === b.handle); if (!d || Math.max(...d.half) < LIE.loose) return true; hit = 'loose ' + d.id; return false; } const sh = c.shape, t = c.translation(); hit = `${b ? (b.isFixed() ? 'fixed' : 'moved') : 'fixed'} ${sh.halfExtents ? [sh.halfExtents.x, sh.halfExtents.y, sh.halfExtents.z].map(r2).join('x') : 'r' + r2(sh.radius || 0)} at ${[t.x, t.y, t.z].map(r2).join(',')}`; return false; }); return hit; };
      const ray = (x, y, z, dx, dz, len) => { const h = W.castRay(new R.Ray({ x, y, z }, { x: dx, y: 0, z: dz }), len, true, undefined, undefined, undefined, undefined, fixed); return h ? h.timeOfImpact : null; };
      // Places to stand: beside something solid (0.3 to 0.9 m off, at the shins or the chest), and out in the open.
      const near = [], clear = [];
      for (let x = -30; x <= 30; x += 0.5) for (let z = -30; z <= 22; z += 0.5) {
        const n = a.onNav(x, 0, z); if (!n || Math.hypot(n.x - x, n.z - z) > 0.1 || Math.abs(n.y) > 0.3) continue;
        let least = 9, way = 0;
        for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4, dx = Math.sin(an), dz = Math.cos(an), d = Math.min(ray(n.x, n.y + 1.0, n.z, dx, dz, 3) ?? 9, ray(n.x, n.y + 0.3, n.z, dx, dz, 3) ?? 9); if (d < least) { least = d; way = an; } }
        if (least > 0.3 && least < 0.9) near.push({ x: n.x, y: n.y, z: n.z, dx: Math.sin(way), dz: Math.cos(way), d: r2(least) });
        else if (least > 2.9 && (place !== 'town' || Math.abs(n.x) < 3)) clear.push({ x: n.x, y: n.y, z: n.z, dx: 1, dz: 0, d: 9 });
      }
      const apart = (list, n, gap) => { const got = []; for (let i = 0; i < list.length && got.length < n; i++) { const s = list[Math.floor((i * 7919) % list.length)]; if (got.every((g) => Math.hypot(g.x - s.x, g.z - s.z) > gap) && used.every((g) => Math.hypot(g.x - s.x, g.z - s.z) > gap)) got.push(s); } used.push(...got); return got; };
      const used = [];
      const men = a.npcs.filter((n) => n.state !== 'dead' && !n.gunman).slice(0, most);
      const nOpen = Math.min(open, Math.max(0, men.length - 1)), nCrate = Math.min(crates, Math.max(0, men.length - 1 - nOpen));
      const setups = [
        ...apart(clear, nCrate, 5).map((s) => ({ ...s, kind: 'crate' })),
        ...apart(clear, nOpen, 5).map((s) => ({ ...s, kind: 'open' })),
      ];
      setups.unshift(...apart(near, men.length - setups.length, 3).map((s) => ({ ...s, kind: 'wall' })));
      const cases = [], crateList = [];
      // (Everyone is stood out of the way and held still first: someone strolling by shoves a crate. Then the crates,
      // and time to come to rest: a body is asked where there is room at the moment it falls.)
      const real = new Map(men.map((m) => [m, m.update]));
      if (crates) men.forEach((m, i) => { m.update = () => {}; m.offSpot?.(); m.agent.teleport({ x: 36 + i * 1.4, y: 0, z: -34 }); m.agent.resetMoveTarget(); m.obj.position.set(36 + i * 1.4, 0, -34); });
      for (const [i, s] of setups.entries()) if (s.kind === 'crate') { s.crate = a.crate('b3c-' + i, [s.x + s.dx * 0.8, s.y + 0.32, s.z + s.dz * 0.8], 0.6); crateList.push(s.crate); }
      if (crateList.length) await wait(900);
      for (const [m, u] of real) m.update = u;
      for (const [i, s] of setups.entries()) {
        const n = men[i]; if (!n) break;
        // Even ones stand with their back to it and are struck from in front (they go over backwards into it); odd
        // ones face it and are struck from behind (onto their face, into it). Half are knocked out, half shot dead.
        const back = i % 2 === 0, yaw = Math.atan2(back ? -s.dx : s.dx, back ? -s.dz : s.dz) + ((i % 3) - 1) * 0.4;
        n.offSpot?.(); n.agent.teleport({ x: s.x, y: s.y, z: s.z }); n.agent.resetMoveTarget(); n.obj.position.set(s.x, s.y, s.z); n.yaw = yaw; n.obj.rotation.set(0, yaw, 0); n.state = 'idle'; n.play('Idle_Loop', { fade: 0 });
        cases.push({ i, n, s, kind: s.kind, how: i % 4 < 2 ? 'out' : 'dead', back });
      }
      await frames(3);
      for (const c of cases) {
        const { n, s } = c, by = { fightPos: (v) => (v || new V()).set(s.x - s.dx * 2, s.y, s.z - s.dz * 2) };
        if (c.how === 'out') { n.goDown(by); n.timer = 1e9; /* (they do not come round and walk off before they are measured) */ } else n.die(by);
        c.fell = { ...n.fellTo }; c.clip = n.lieClip;
      }
      for (let k = 0; k < 900 && cases.some((c) => c.n.current && c.n.current.time < c.n.current.getClip().duration - 0.03 || c.n.rest); k++) await raf();
      await frames(4);
      const res = { men: men.length, walls: 0, crates: 0, open: 0, inSolid: 0, turned: 0, moved: 0, nowhere: 0, worst: null, openTurned: 0, openMoved: 0, openAway: 0, bad: [] }, v = new V();
      for (const c of cases) {
        const n = c.n; n.obj.updateMatrixWorld(true); const In = {};
        for (const b of BONES) { const o = n.obj.getObjectByName(b); if (!o) continue; o.getWorldPosition(v); const h = inside(v); if (h) In[b] = h; }
        res[c.kind === 'wall' ? 'walls' : c.kind === 'crate' ? 'crates' : 'open']++;
        if (Object.keys(In).length) { res.inSolid++; res.bad.push({ i: c.i, kind: c.kind, how: c.how, at: [r2(c.s.x), r2(c.s.z)], lies: [r2(n.obj.position.x), r2(n.obj.position.z)], d: c.s.d, in: In, fell: c.fell, crates: crateList.map((d) => { const t = d.body.translation(); return [d.id, r2(t.x), r2(t.y), r2(t.z)].join(' '); }), spots: setups.map((q) => `${q.kind} ${r2(q.x)},${r2(q.z)}`) }); }
        if (!c.fell.clear) res.nowhere++;
        if (c.kind === 'open') {
          if (c.fell.turned) res.openTurned++; if (c.fell.moved) res.openMoved++;
          // (Still the way the blow goes: the head ends further from where it came from than the feet.)
          const head = n.obj.getObjectByName('head').getWorldPosition(new V()), foot = n.obj.getObjectByName('foot_l').getWorldPosition(new V()), bx = c.s.x - c.s.dx * 2, bz = c.s.z - c.s.dz * 2;
          if (Math.hypot(head.x - bx, head.z - bz) > Math.hypot(foot.x - bx, foot.z - bz)) res.openAway++;
        } else { if (c.fell.turned) res.turned++; if (c.fell.moved) res.moved++; res.worst = Math.max(res.worst || 0, r2(c.fell.moved)); }
      }
      for (const d of crateList) a.removeLoose(d);
      return res;
    };
    out.falls = { pub: await fallsIn('pub'), town: await fallsIn('town', { crates: 3, open: 2, most: 12 }) };

    // ---- 2. Hauling out of the water ----
    out.stage = 'haul';
    await __wl.go('town'); await wait(600);
    let a = __wl.area; a.setFillers(0, true); const W = a.world, L0 = a.water.level, ball = new R.Ball(0.08), PX = -6, Q = 24;
    const inWater = (x, z, yaw) => { P.ladder = null; P.vaulting = null; P.ladderCool = 0; P.pos.set(x, L0 + 0.16 - P.eye, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = 0; P.swimming = false; P.syncCamera(); };
    const eyeInSolid = () => { const c = __wl.camera.position; return !!W.intersectionWithShape({ x: c.x, y: c.y, z: c.z }, ID, ball, undefined, undefined, P.collider, undefined, fixed); };
    const handOff = () => { let m = 0; for (const s of ['l', 'r']) { const g = B.goals?.[s]; if (g) m = Math.max(m, B.arm[s].hand.getWorldPosition(new V()).distanceTo(g.p)); } return m; };
    const haulAt = async (x, z, yaw) => {
      inWater(x, z, yaw); await frames(16);
      const r = { swim: !!P.swimming, spot: P.haulAt ? r2(P.haulAt.height) : null, prompt: promptNow() };
      P.keys.add('Space'); await frames(2); P.keys.delete('Space');
      r.started = !!P.vaulting?.haul; let inSolid = 0, off = 0, top = 0, n = 0;
      while (P.vaulting && n < 200) { await raf(); n++; if (eyeInSolid()) inSolid++; const v = P.vaulting; if (v && v.t > 0.3 && v.t < 0.6) off = Math.max(off, handOff()); top = Math.max(top, __wl.camera.position.y - L0); }
      await frames(8);
      return { ...r, inSolid, handOff: r3(off), above: r2(P.feet()[1] - L0), grounded: !!P.grounded, swimAfter: !!P.swimming };
    };
    { let hx = null; for (let x = PX + 3.5; x < PX + 7.5; x += 0.05) { const h = W.castRay(new R.Ray({ x, y: 3, z: Q + 14 }, { x: 0, y: -1, z: 0 }), 6, true, undefined, undefined, P.collider, undefined, fixed); if (h && 3 - h.timeOfImpact - L0 > 0.3) { hx = x; break; } }
      out.haul = { want: text(LADDER_PROMPT.haul), reach: HAUL.maxH,
        work: await haulAt(hx - 0.6, Q + 14, -Math.PI / 2), row: await haulAt(PX - 3.2 - 1.25, Q + 5, -Math.PI / 2),
        pier: await haulAt(PX + 2.0 + 0.6, Q + 8, Math.PI / 2), quay: await haulAt(0, Q + 0.6, 0) }; }

    // ---- 3. Ladders ----
    out.stage = 'ladder';
    { const L = a.ladders[2], I = L.info || (await (async () => { inWater(L.x + 0.8, L.z, Math.PI / 2); await frames(3); P.ladderNear(); return L.info; })()), lad = { ladders: a.ladders.length, want: { up: text(LADDER_PROMPT.up), down: text(LADDER_PROMPT.down), on: text(LADDER_PROMPT.on) } };
      const key = (code) => { document.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true })); document.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
      const rungAt = (g) => g && g.rung != null && Math.abs(g.p.y - (L.top - CLIMB.first - g.rung * CLIMB.rung)) < 0.12;
      // Watching a stretch of climbing: the view inside nothing, a hand held on a real rung every frame, how far off its hold a held hand is.
      const watch = { inSolid: 0, noHold: 0, off: 0, rungs: new Set(), frames: 0, notRung: 0 };
      const look = () => { const A = P.ladder; watch.frames++; if (eyeInSolid()) watch.inSolid++; if (!A || A.mode !== 'on') return;
        let held = 0; for (const s of ['l', 'r']) { const g = B.goals?.[s]; if (!g?.held) continue; held++; watch.off = Math.max(watch.off, B.arm[s].hand.getWorldPosition(new V()).distanceTo(g.p)); if (g.rung != null) { watch.rungs.add(g.rung); if (!rungAt(g)) watch.notRung++; } }
        if (!held) watch.noHold++; };
      // a. From the water: the prompt, E takes hold, forward climbs.
      inWater(L.x + 0.8, L.z, Math.PI / 2); await frames(10);
      lad.promptUp = promptNow(); lad.nearUp = P.ladderNear()?.way || null;
      key('KeyE'); await frames(2); lad.eTook = !!P.ladder; if (!P.ladder) P.grabLadder(L, 'up');
      P.keys.add('KeyW'); let n = 0; while (P.ladder && P.ladder.mode !== 'on' && n++ < 200) { await raf(); look(); }
      await frames(2); lad.promptOn = promptNow(); lad.blocked = !!__wl.saves.blocked();
      const f0 = P.ladder.feet; n = 0; while (P.ladder && P.ladder.feet < f0 + 0.75 && n++ < 400) { await raf(); look(); }
      // b. Letting go of forward: you hang. Back: down. The stick does as the keys do.
      P.keys.delete('KeyW'); await frames(3); const h0 = P.ladder.feet, y0 = __wl.camera.position.y; for (let k = 0; k < 20; k++) { await raf(); look(); }
      lad.hang = r3(Math.abs(P.ladder.feet - h0) + Math.abs(__wl.camera.position.y - y0)); lad.climbedTo = r2(h0 - I.low);
      P.keys.add('KeyS'); for (let k = 0; k < 200 && P.ladder && h0 - P.ladder.feet < 0.4; k++) { await raf(); look(); } P.keys.delete('KeyS'); lad.backDown = r2(h0 - P.ladder.feet);
      const s0 = P.ladder.feet; P.stick.z = -1; for (let k = 0; k < 200 && P.ladder && P.ladder.feet - s0 < 0.4; k++) { await raf(); look(); } P.stick.z = 0; lad.stickUp = r2(P.ladder.feet - s0);
      // c. Looking round: no further than a neck turns.
      P.yaw = I.face + 2.6; await frames(2); lad.lookMost = r2(Math.abs(Math.atan2(Math.sin(P.yaw - I.face), Math.cos(P.yaw - I.face)))); P.yaw = I.face;
      // d. The keys that need a hand do nothing on a ladder.
      { const armed = P.armed, fists = B.fists; key('Digit2'); key('KeyF'); await frames(2); lad.handsStay = P.armed === armed && B.fists === fists && !!P.ladder; }
      // e. On up, and over the top onto the pier.
      P.keys.add('KeyW'); n = 0; let sawOver = false; while (P.ladder && n++ < 600) { await raf(); look(); if (P.ladder?.mode === 'over') sawOver = true; }
      P.keys.delete('KeyW'); await frames(4);
      { const f = P.feet(); lad.top = { over: sawOver, at: f.map(r2), onPier: Math.abs(f[1] - L.top) < 0.12 && Math.hypot(f[0] - L.out[0], f[2] - L.out[1]) < 0.3, grounded: !!P.grounded }; }
      lad.up = { inSolid: watch.inSolid, noHold: watch.noHold, handOff: r3(watch.off), rungs: [...watch.rungs].sort((x, y) => x - y), notRung: watch.notRung, frames: watch.frames };
      // f. From the top: the prompt, E, a turn round, and down onto it.
      P.yaw = I.face + Math.PI; P.pitch = 0; await wait(900); await frames(3);
      lad.promptDown = promptNow(); lad.nearDown = P.ladderNear()?.way || null;
      Object.assign(watch, { inSolid: 0, noHold: 0, off: 0, frames: 0, notRung: 0 }); watch.rungs = new Set();
      key('KeyE'); await frames(2); lad.eDown = P.ladder?.mode === 'down'; if (!P.ladder) P.grabLadder(L, 'down');
      n = 0; while (P.ladder && P.ladder.mode === 'down' && n++ < 300) { await raf(); look(); }
      lad.turned = P.ladder ? r2(Math.abs(Math.atan2(Math.sin(P.yaw - I.face), Math.cos(P.yaw - I.face)))) : null; lad.under = P.ladder ? r2(L.top - P.ladder.feet) : null;
      // g. Space lets go: into the water, and the ladder is not taken again at once.
      P.keys.add('KeyS'); n = 0; while (P.ladder && P.ladder.feet > L.top - 1.6 && n++ < 300) { await raf(); look(); } P.keys.delete('KeyS');
      P.keys.add('Space'); await frames(2); P.keys.delete('Space'); lad.letGo = !P.ladder; await frames(2); lad.notAtOnce = !P.ladder;
      n = 0; while (!P.swimming && n++ < 300) await raf(); lad.inWater = !!P.swimming;
      // h. And all the way down: off the last rung into the water.
      await wait(900); inWater(L.x + 0.8, L.z, Math.PI / 2); await frames(6); P.grabLadder(L, 'up'); n = 0; while (P.ladder && P.ladder.mode !== 'on' && n++ < 200) await raf();
      P.keys.add('KeyW'); n = 0; while (P.ladder && P.ladder.feet < I.low + 0.5 && n++ < 200) { await raf(); look(); } P.keys.delete('KeyW');
      P.keys.add('KeyS'); n = 0; while (P.ladder && n++ < 300) { await raf(); look(); } P.keys.delete('KeyS'); n = 0; while (!P.swimming && n++ < 300) await raf();
      lad.offBottom = !P.ladder && !!P.swimming;
      lad.down = { inSolid: watch.inSolid, noHold: watch.noHold, handOff: r3(watch.off), rungs: [...watch.rungs].sort((x, y) => x - y), notRung: watch.notRung, frames: watch.frames };
      lad.numbers = { speed: CLIMB.speed, low: r2(I.low), stand: CLIMB.stand, look: CLIMB.look, arm: r3(B.armLength || 0), scale: r2(B.scale || 1) };
      out.ladder = lad; }
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  try {
    P.keys.clear(); P.stick.z = 0; P.ladder = null; P.vaulting = null; P.swimming = false; P.holster(); B.fists = false;
    { const m = JSON.parse(memoryWas), S = witness.state; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, m); }
    __wl.setTime(9); __wl.director.setEnabled(true);
    await __wl.go('town'); hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

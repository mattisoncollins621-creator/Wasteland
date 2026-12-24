// Phase 4, build 1 (D-119), played out in the page and judged in tools/smoke-test.mjs: someone knocked out or killed
// goes limp and falls against what is really there (in the open, beside walls and crates, down the pub's stairs); the
// knocked out get up from where they landed; no more ragdolls move at once than may; a thrown crate knocks someone
// flat; the dog goes limp; bodies stay across doors and a save; pockets, searching, stolen marks and theft when
// seen; dragging, and through a door; a body nobody has found stays, one that is found is collected by the Mouton
// sisters with their handcart. Each part writes what it found under its own name.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const W = __wl, P = W.player, hud = W.hud, T = W.THREE, R = W.RAPIER, B = W.bodies, { RAG, BODIES, witness, clock } = W, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const r2 = (v) => Math.round(v * 100) / 100, menuWas = hud.menuOpen(), memoryWas = JSON.stringify(witness.state), packWas = JSON.stringify(P.sheet.toJSON());
  const ID = { x: 0, y: 0, z: 0, w: 1 };
  const until = async (f, ms = 30000, step = 120) => { for (let t0 = performance.now(); performance.now() - t0 < ms;) { if (f()) return true; await new Promise((r) => setTimeout(r, step)); } return !!f(); };
  const BONES = ['Head', 'neck_01', 'spine_03', 'spine_01', 'pelvis', 'hand_l', 'hand_r', 'lowerarm_l', 'lowerarm_r', 'foot_l', 'foot_r', 'calf_l', 'calf_r', 'thigh_l', 'thigh_r'];
  const bone = (n, name) => { const b = n.rag?.bones[name] || n.obj.getObjectByName(name); return b ? b.getWorldPosition(new T.Vector3()) : null; };
  const put = (n, x, y, z, yaw = 0) => { const a = W.area, q = a.onNav(x, y, z); if (n.spot && !n.spot.temp) n.spot.claimedBy = null; n.agent.teleport(q); n.agent.resetMoveTarget(); n.obj.position.set(q.x, q.y, q.z); n.yaw = yaw; n.obj.rotation.y = yaw; n.target = null; n.going = null; n.spot = W.NPC.point(q, 'stand', yaw); n.state = 'act'; n.timer = 9999; n.play('Idle_Loop', { fade: 0 }); return q; };
  const me = (x, y, z, yaw = 0, pitch = 0) => { P.body.setTranslation({ x, y, z }, true); P.pos.set(x, y, z); P.yaw = yaw; P.pitch = pitch; P.vy = 0; };
  const from = (x, z, y = 1) => ({ fightPos: (o) => o.set(x, y, z), sheet: { alive: true } });
  const people = () => W.area.npcs.filter((n) => !n.gunman && !n.sister && n.state !== 'dead' && n.state !== 'down' && !n.gone);
  // A place with only `count` ordinary people in it: nobody named, nobody lying, nothing kept from the part before.
  const fresh = async (place, count) => {
    if (P.dragging) P.letGo(); if (W.book.open) W.book.hide(); W.view(null);
    if (W.area.id !== place) { await W.go(place); await wait(600); }
    const a = W.area; W.director.setEnabled(false); B.leave();
    for (const n of [...a.npcs]) a.removeNpc(n);
    W.save.memory.lying = {}; W.save.memory.out = []; W.save.memory.pockets = {}; W.save.memory.dead = { named: [], fillers: [], byPlayer: [] }; W.director.dead = new Set(); B.reload(); witness.sync(a);
    a.onDeath = null; a.onLimp = null; a.onLimpRest = null; a.onComeRound = null;
    a.setFillers(count, true); await wait(500); return a;
  };
  const keep = (a) => { a.onLimp = (x) => B.note(x); a.onLimpRest = (x) => B.rested(x); a.onDeath = (x) => { witness.death(x); B.died(x); }; a.onComeRound = (x) => { if (P.dragging === x) P.letGo(); B.cameRound(x); }; };
  const promptNow = () => { const p = document.getElementById('prompt'); return p && p.style.display !== 'none' ? p.textContent : ''; };
  const key = (code, type) => dispatchEvent(new KeyboardEvent(type, { code, bubbles: true }));
  try {
    hud.menu(false); W.view(null); W.drifter.dead = true; W.saves.calmNow(); W.director.setEnabled(false); W.setTime(12);
    P.sheet.health = P.sheet.maxHealth; P.sheet.mendLimbs(1); P.crouch(false); P.holster(); W.body.fists = false; P.unlock(); P.keys.clear(); if (P.dragging) P.letGo();

    // ---- 1. Limp falls: in the open, and beside something solid ----
    out.stage = 'falls';
    const fallsIn = async (place, most) => {
      const a = await fresh(place, most), Wd = a.world, ball = new R.Ball(0.012);
      const fixed = (c) => { const b = c.parent(); return !c.isSensor() && (!b || b.isFixed()); };
      // (More than 2 cm into it: an elbow lying on a kerb is a few millimetres into the ground, which nobody sees.)
      const deep = (c, p) => { const h = c.projectPoint(p, false); return !h || !h.isInside ? 0 : Math.hypot(h.point.x - p.x, h.point.y - p.y, h.point.z - p.z); };
      const inside = (p) => { let hit = false; Wd.intersectionsWithShape({ x: p.x, y: p.y, z: p.z }, ID, ball, (c) => { if (c.isSensor()) return true; const b = c.parent(); if ((!b || b.isFixed()) && deep(c, p) > 0.02) { hit = true; return false; } return true; }); return hit; };
      const ray = (x, y, z, dx, dz, len) => { const h = Wd.castRay(new R.Ray({ x, y, z }, { x: dx, y: 0, z: dz }), len, true, undefined, undefined, undefined, undefined, fixed); return h ? h.timeOfImpact : null; };
      const near = [], open = [];
      for (let x = -30; x <= 30; x += 0.5) for (let z = -30; z <= 22; z += 0.5) {
        const n = a.onNav(x, 0, z); if (!n || Math.hypot(n.x - x, n.z - z) > 0.1 || Math.abs(n.y) > 0.3) continue;
        let least = 9, way = 0;
        for (let k = 0; k < 8; k++) { const an = k * Math.PI / 4, dx = Math.sin(an), dz = Math.cos(an), d = Math.min(ray(n.x, n.y + 1.0, n.z, dx, dz, 3) ?? 9, ray(n.x, n.y + 0.3, n.z, dx, dz, 3) ?? 9); if (d < least) { least = d; way = an; } }
        if (least > 0.3 && least < 0.9) near.push({ x: n.x, y: n.y, z: n.z, dx: Math.sin(way), dz: Math.cos(way) }); else if (least > 2.9 && (place !== 'town' || Math.abs(n.x) < 3)) open.push({ x: n.x, y: n.y, z: n.z, dx: 1, dz: 0 });
      }
      const used = [], apart = (list, n, gap) => { const got = []; for (let i = 0; i < list.length && got.length < n; i++) { const s = list[(i * 7919) % list.length]; if ([...got, ...used].every((g) => Math.hypot(g.x - s.x, g.z - s.z) > gap)) got.push(s); } used.push(...got); return got; };
      const men = people().slice(0, most), spots = [...apart(near, Math.ceil(men.length * 0.7), 2.6), ...apart(open, men.length, 2.6)].slice(0, men.length);
      me(place === 'town' ? 40 : spots[0].x, 3, place === 'town' ? -40 : spots[0].z);
      const cases = [];
      spots.forEach((s, i) => { const n = men[i]; put(n, s.x, s.y, s.z, Math.atan2(-s.dx, -s.dz)); cases.push({ n, s, kill: i % 2 === 0, solid: near.includes(s) }); });
      await wait(400);
      let most4 = 0;
      for (const c of cases) {
        // (The blow comes from the open side: it would send them into the wall.)
        c.n.sheet.health = 0; const by = from(c.s.x - c.s.dx * 1.2, c.s.z - c.s.dz * 1.2);
        if (c.kill) c.n.die(by); else c.n.goDown(by);
        most4 = Math.max(most4, a.rags.size);
        await until(() => { most4 = Math.max(most4, a.rags.size); return a.rags.size < RAG.most; }, 20000, 60);
      }
      await until(() => a.rags.size === 0, 40000);
      const res = { cases: cases.length, solid: cases.filter((c) => c.solid).length, moving: most4, inSolid: 0, worst: null, high: 0, notLimp: 0, moved: 0, nan: 0, clear: 0 };
      for (const c of cases) {
        const n = c.n; n.obj.updateMatrixWorld(true);
        if (!n.limpNow || n.rag?.active) res.notLimp++;
        if (n.fellTo?.clear) res.clear++;
        const floor = a.floorAt(n.obj.position.x, n.obj.position.y + 0.4, n.obj.position.z);
        for (const nm of BONES) { const p = bone(n, nm); if (!p || !Number.isFinite(p.x + p.y + p.z)) { res.nan++; continue; } if (inside(p)) { res.inSolid++; res.worst ??= `${nm} of a body at ${r2(c.s.x)}, ${r2(c.s.z)}`; } }
        const head = bone(n, 'Head'), hips = bone(n, 'pelvis');
        if (head.y - floor > 1.1 || hips.y - floor > 0.8) res.high++;
        if (Math.hypot(hips.x - c.s.x, hips.z - c.s.z) > 0.15) res.moved++;
      }
      return res;
    };
    out.town = await fallsIn('town', 12);
    out.pub = await fallsIn('pub', 6);

    // ---- 2. The knocked out get up from where they landed; no more move at once than may ----
    out.stage = 'rise';
    {
      const a = await fresh('town', 10), men = people().slice(0, 8);
      me(40, 3, -40); W.view([0, 7, 0], [0, 0, -9.5]);
      men.forEach((n, i) => put(n, -3 + (i % 4) * 2, 0, -8 - Math.floor(i / 4) * 2.4, 0));
      await wait(300);
      let most = 0;
      men.forEach((n, i) => { n.sheet.health = 0; n.goDown(from(n.obj.position.x + (i % 2 ? 1 : -1), n.obj.position.z + (i % 3 ? 1 : -1))); most = Math.max(most, a.rags.size); });
      const clipFalls = men.filter((n) => !n.rag?.active).length;
      await until(() => { most = Math.max(most, a.rags.size); return a.rags.size === 0 && men.every((n) => n.limpNow); }, 40000, 40);
      const lay = men.map((n) => { const L = n.rag.lie(); return { n, back: L.back, hips: L.hips.clone(), head: bone(n, 'Head') }; });
      out.cap = { most, limit: RAG.most, clipFalls, allLimp: men.every((n) => n.limpNow && !n.rag.active), low: lay.filter((l) => l.head.y < 0.7).length, down: [W.BRAWL.down[0], W.BRAWL.down[1]], timers: men.every((n) => n.timer > 60 && n.timer <= W.BRAWL.down[1]) };
      for (const n of men) n.timer = 0.05;
      await until(() => men.every((n) => n.rising > 0 || n.state !== 'down'), 8000, 30);
      const clips = men.map((n) => n.currentName);
      await until(() => men.every((n) => n.state !== 'down'), 30000);
      await wait(500);
      out.rise = { up: men.filter((n) => n.state !== 'down' && !n.limpNow && n.body.isEnabled()).length, of: men.length, backs: lay.filter((l) => l.back).length,
        clipsRight: lay.every((l, i) => clips[i] === (l.back ? 'LayToIdle' : 'Rise_Front') || men[i].state !== 'down'), headUp: r2(Math.min(...men.map((n) => bone(n, 'Head').y - n.obj.position.y))),
        far: r2(Math.max(...lay.map((l) => Math.hypot(l.n.obj.position.x - l.hips.x, l.n.obj.position.z - l.hips.z)))), health: men.every((n) => n.sheet.health > 0) };
      W.view(null);
    }

    // ---- 3. A thrown crate knocks someone flat; they get up and go on ----
    out.stage = 'crate';
    {
      const a = await fresh('town', 3), n = people()[0];
      put(n, 0, 0, -8, 0); me(0, 1.2, -3, 0);
      await wait(300);
      const hard = W.combat.thrownHard(W.combat.THROWN ? 30 : 30, 7), was = n.sheet.health;
      const res = { hit: true, thrown: true, hard, part: 'body', damage: 4, push: 0.5 };
      n.sheet.health = Math.max(20, n.sheet.health);
      n.onStruck(res, P);
      out.crate = { hard: r2(hard), flatAt: W.LIMP_FALL.flatAt, state: n.state, flat: !!n.flat, limp: !!n.limpNow, alive: n.sheet.health > 0 };
      await until(() => a.rags.size === 0, 20000);
      out.crate.low = r2(bone(n, 'Head').y);
      await until(() => n.state !== 'down', 40000);
      out.crate.after = n.state; out.crate.upAgain = !n.limpNow && bone(n, 'Head').y - n.obj.position.y > 1.2;
      // (A mug does not.)
      const m = people()[1]; put(m, 3, 0, -8, 0); await wait(200);
      m.onStruck({ hit: true, thrown: true, hard: W.combat.thrownHard(0.8, 10), part: 'body', damage: 2, push: 0.2 }, P);
      out.crate.mug = { hard: r2(W.combat.thrownHard(0.8, 10)), limp: !!m.limpNow };
    }

    // ---- 3b. What somebody carries: in both hands, and dropped when something happens to them (D-120) ----
    out.stage = 'carried';
    {
      const a = await fresh('town', 3), [n, m] = people(), crates = () => a.dynamics.filter((d) => d.spill !== undefined && !d.placed).length, off = (x) => { const o = x.reach?.off(); return o && o.l != null ? r2(Math.max(o.l, o.r)) : null; };
      const C = W.CARRIED, was = { stay: C.stay }, o = out.carried = {};
      put(n, -24, 0, 21.5, 0); put(m, 30, 0, -30, 0); me(-24, 1.2, 17, 0); W.view([-22, 1.8, 19], [-24, 0.9, 21.5]); await wait(300);
      n.setCarry(true); n.play('Idle_Loop', { fade: 0 }); await wait(900); o.still = off(n);
      n.sendTo(W.NPC.point(a.onNav(-24, 0, 30), 'stand', 0), { carry: true }); let worst = 0, seen = 0;
      await wait(700); for (let i = 0; i < 25 && n.state === 'walk'; i++) { const v = off(n); if (v != null) { worst = Math.max(worst, v); seen++; } await wait(60); }
      o.walk = { worst: r2(worst), seen, clip: n.currentName }; o.before = crates();
      n.onStruck({ hit: true, damage: 3, lethal: false, down: false, attack: 'light', push: 0, part: 'body', side: 'r', type: 'blunt' }, P); n.sheet.health = Math.max(20, n.sheet.health);
      await wait(800); const d = a.dynamics.find((x) => x.spill !== undefined && !x.placed);
      // (Until it has stopped; then how far under it the nearest solid thing is, whatever that is: ground, a lobster pot, a foot.)
      await until(() => { const v = d?.body.linvel(); return !d || Math.hypot(v.x, v.y, v.z) < 0.05; }, 12000, 100); const t = d?.body.translation();
      // (Or it leans: on its corner against a leg or a pot its middle is higher, and it is held up all the same. Then what it touches says so.)
      let leans = 0; if (d) { const c = d.body.collider(0); a.world.contactPairsWith(c, (o2) => a.world.contactPair(c, o2, (m2) => { if (m2.numContacts() > 0) leans++; })); }
      const under = t && a.world.castRay(new R.Ray({ x: t.x, y: t.y, z: t.z }, { x: 0, y: -1, z: 0 }), 5, true, undefined, undefined, undefined, d.body);
      o.hit = { crates: crates(), inHands: !!n.carried?.visible, handsBack: off(n) == null, onGround: under ? r2(under.timeOfImpact) : null, up: t ? r2(t.y - a.floorAt(t.x, t.y, t.z)) : null, touches: leans, solid: !!d?.body.numColliders() };
      put(m, -21, 0, 24, 0); m.setCarry(true); await wait(300); m.sheet.health = 0; m.sheet.mend?.(0); m.die(from(-21, 22)); await wait(700); o.killed = { crates: crates(), inHands: !!m.carried?.visible };
      // (Left lying a while, and with you gone from it, it is cleared away.)
      C.stay = 1; W.view(null); me(30, 1.2, -30, Math.PI, 0); await until(() => crates() === 0, 15000); o.cleared = crates(); C.stay = was.stay;
    }

    // ---- 4. Down the pub's stairs ----
    out.stage = 'stairs';
    {
      const a = await fresh('pub', 3), n = people()[0];
      // A place on the stairs: walkable ground between the two floors, and the way down from it.
      let top = null;
      for (let x = -8; x <= 12; x += 0.25) for (let z = -8; z <= 8; z += 0.25) {
        const q = a.onNav(x, 2.2, z); if (Math.hypot(q.x - x, q.z - z) > 0.1 || q.y < 1.9 || q.y > 2.7) continue;
        for (let k = 0; k < 4; k++) { const an = k * Math.PI / 2, dx = Math.sin(an), dz = Math.cos(an), f = a.onNav(q.x + dx * 0.8, q.y - 0.4, q.z + dz * 0.8);
          if (Math.hypot(f.x - q.x - dx * 0.8, f.z - q.z - dz * 0.8) < 0.15 && q.y - f.y > 0.3 && q.y - f.y < 0.8 && (!top || q.y > top.y)) top = { x: q.x, y: q.y, z: q.z, dx, dz }; }
      }
      out.stairs = { top: top && [r2(top.x), r2(top.y), r2(top.z)] };
      if (top) {
        put(n, top.x, top.y, top.z, Math.atan2(top.dx, top.dz)); me(top.x + top.dx * 4, top.y - 1, top.z + top.dz * 4);
        n.obj.position.set(top.x, top.y, top.z); await wait(300);
        const h0 = bone(n, 'pelvis');
        n.sheet.health = 0; n.die(from(top.x - top.dx * 1.2, top.z - top.dz * 1.2, top.y + 1));
        await wait(150);
        // (A shove as they go, as a round or a boot would give.)
        n.limpKnock('body', { x: top.dx * 2.4, y: 0.2, z: top.dz * 2.4 });
        await until(() => a.rags.size === 0 && n.limpNow, 40000);
        const h = bone(n, 'pelvis');
        out.stairs.fell = r2(h0.y - h.y); out.stairs.along = r2((h.x - top.x) * top.dx + (h.z - top.z) * top.dz); out.stairs.limp = n.limpNow && !n.rag.active;
      }
    }

    // ---- 5. The dog ----
    out.stage = 'dog';
    {
      // (A dog of its own: whatever an earlier check did to the town's is forgotten, and the town made again.)
      B.forget(); await W.go('pub'); await wait(200);
      const a = await fresh('town', 2), c = a.creatures.find((k) => k.sheet.alive);
      if (c) {
        const p = c.obj.position.clone(); me(p.x + 30, 3, p.z - 30);
        c.sheet.health = 0; c.onStruck({ hit: true, damage: 99, down: true, lethal: true }, from(p.x + 1, p.z + 1));
        const began = !!c.limpNow && c.rag?.active;
        await until(() => !c.rag?.active, 30000);
        let ok = true, low = 0; c.obj.updateMatrixWorld(true);
        for (const b of c.rag.order) { const q = b.getWorldPosition(new T.Vector3()); if (!Number.isFinite(q.x + q.y + q.z)) ok = false; low = Math.max(low, q.y - a.floorAt(q.x, q.y + 0.3, q.z)); }
        out.dog = { state: c.state, began, rested: c.limpNow && !c.rag.active, finite: ok, highest: r2(low), parts: W.DOG.parts.length, moved: r2(Math.hypot(c.obj.position.x - p.x, c.obj.position.z - p.z)) };
        // (Kept across a door: it lies there still, as it lay.)
        const at = c.obj.position.clone();
        await W.go('pub'); await wait(300); await W.go('town'); await wait(500);
        const c2 = W.area.creatures[0];
        out.dog.kept = { dead: c2.state === 'dead', limp: !!c2.limpNow, at: r2(Math.hypot(c2.obj.position.x - at.x, c2.obj.position.z - at.z)), saved: W.save.memory.creatures?.town?.[0]?.dead };
        W.save.memory.creatures = {};
      } else out.dog = { none: true };
    }

    // ---- 6. Fire, blood and a lost limb follow the body ----
    out.stage = 'follow';
    {
      const a = await fresh('town', 3), n = people()[0], onWas = W.fireRules.on; W.fireRules.on = false;
      put(n, 0, 0, -8, 0); me(0, 1.2, -4.5, 0); await wait(300);
      const marks = W.gore.marks;
      a.onLimpRest = (x) => B.rested(x);
      n.ignite(null, 'body'); n.burning.spread = 1; n.burning.hold = true; W.fire.ignite?.(n);
      n.sheet.health = 0; n.poolOwed = true; n.die(from(0, -6.6));
      await until(() => a.rags.size === 0, 30000);
      const hips = bone(n, 'pelvis');
      await wait(400);
      const F = W.fire.people?.find((x) => x.npc === n);
      W.gore.sever(n, 'leftLeg', { x: 1, z: 0 }, a);
      n.limpKnock('body', { x: 0.6, y: 0.3, z: 0 });
      const partsNow = n.rag.parts.map((p) => p.P.bone);
      await until(() => a.rags.size === 0, 30000);
      out.follow = { fireAt: F ? r2(Math.hypot(F.x - hips.x, F.z - hips.z)) : null, pooled: !n.poolOwed, marks: W.gore.marks - marks, legless: !partsNow.includes('calf_l') && partsNow.includes('calf_r'), parts: partsNow.length, limp: n.limpNow };
      n.burning.hold = false; n.burning.out = true; W.fire.clear(); W.gore.clear(); W.fireRules.on = onWas;
      for (const d of [...a.dynamics]) if (d.gore) a.removeLoose(d);
    }

    // ---- 7. Bodies stay: across a door, with time passing, and in a save ----
    out.stage = 'stay';
    {
      // (The town as it is in play, with its six and fourteen of its ordinary people: two of the ordinary ones.)
      let a = await fresh('town', 0); W.settings.characters = Math.max(20, W.settings.characters); W.director.setEnabled(true); a.populate(20); await wait(500); keep(a);
      const [d, k] = people().filter((n) => !n.person);
      put(d, 1, 0, -8, 0); put(k, -2, 0, -8, 0); me(40, 3, -40);
      await wait(300);
      d.sheet.health = 0; d.die(from(1, -6.8)); k.sheet.health = 0; k.goDown(from(-2, -6.8));
      await until(() => a.rags.size === 0, 30000);
      const whoD = W.whoOf(d), whoK = W.whoOf(k), at = { d: bone(d, 'Head'), k: bone(k, 'Head') };
      W.witness.death(d);
      const recs = JSON.parse(JSON.stringify(B.list));
      await W.go('pub'); await wait(300);
      const kept = JSON.parse(JSON.stringify(W.save.memory.lying.town || []));
      await W.go('town'); await wait(600); a = W.area;
      const find = (w) => a.npcs.filter((n) => W.whoOf(n) === w && !n.sister);
      const d2 = find(whoD)[0], k2 = find(whoK)[0];
      out.stay = { recs: recs.map((r) => [r.who === whoD ? 'dead' : 'out', r.dead, !!r.pose, r.up != null]), kept: kept.length, one: find(whoD).length === 1 && find(whoK).length === 1,
        dead: d2?.state === 'dead' && d2.limpNow && !d2.rag.active, out: k2?.state === 'down' && k2.limpNow && k2.timer > 20,
        where: d2 && k2 ? [r2(bone(d2, 'Head').distanceTo(at.d)), r2(bone(k2, 'Head').distanceTo(at.k))] : null, out2: W.save.memory.out?.includes(k.index) };
      // (A save, and loading it: the same two, lying as they lay.)
      const snap = W.saves.snapshot(), st = W.saves.store('manual', snap, { name: 'bodies check' });
      for (const n of [...a.npcs]) if (n.limpNow) a.removeNpc(n);
      W.save.memory.lying = {}; W.save.memory.out = [];
      const ok = await W.saves.restore(st.meta.id); await wait(700); a = W.area;
      const d3 = a.npcs.find((n) => W.whoOf(n) === whoD), k3 = a.npcs.find((n) => W.whoOf(n) === whoK);
      out.saved = { ok, v: snap.v, lying: (snap.memory?.lying?.town || []).length, dead: d3?.state === 'dead' && d3.limpNow, out: k3?.state === 'down' && k3.limpNow, where: d3 && k3 ? [r2(bone(d3, 'Head').distanceTo(at.d)), r2(bone(k3, 'Head').distanceTo(at.k))] : null };
      W.saves.remove(st.meta.id);
      // (Time passes while you are away: the one knocked out is up and about, the dead one lies there still.)
      await W.go('pub'); await wait(200);
      // (Nobody had found the dead one, and it lies out of sight: it is not collected while you are away.)
      { const rd = (W.save.memory.lying.town || []).find((r) => r.who === whoD); if (rd) { rd.found = null; delete rd.call; rd.hid = 1; } }
      W.setTime(null); clock.skip(120); W.setTime(clock.minutes / 60);
      await W.go('town'); await wait(600); a = W.area;
      const k4 = a.npcs.filter((n) => W.whoOf(n) === whoK), d4 = a.npcs.find((n) => W.whoOf(n) === whoD);
      out.later = { outUp: k4.every((n) => n.state !== 'down' && !n.limpNow), recGone: !(W.save.memory.lying.town || []).some((r) => r.who === whoK), deadThere: d4?.state === 'dead', notOut: !W.save.memory.out?.includes(k.index) };
      // (Older saves are converted: a version 3 save has nobody lying anywhere and a pack of plain counts.)
      const old = { v: 3, area: 'town', bodies: {}, character: { name: 'Jonah', pack: { bottle: 2, bandage: 1 }, gear: {}, money: 3 }, memory: { knows: {}, dead: { named: [], fillers: [] } } };
      const conv = W.saves.exportSave ? null : null; void conv;
      const mig = W.saves.migrate ? W.saves.migrate(JSON.parse(JSON.stringify(old))) : null;
      out.old = mig ? { v: mig.v, lying: JSON.stringify(mig.memory.lying), pack: JSON.stringify(mig.character.pack), pockets: !!mig.memory.pockets } : null;
    }

    // ---- 8. Pockets, searching, stolen marks, theft when seen ----
    out.stage = 'loot';
    {
      const a = await fresh('town', 4), [v, w] = people(), S = P.sheet; keep(a);
      const table = { odessa: B.pockets('p:odessa'), drifter: B.pockets('g'), names: Object.keys(W.POCKETS).length };
      const who = W.whoOf(v), had = B.pockets(who), onSheet = v.sheet.money;
      put(v, 0, 0, -8, 0); put(w, 30, 0, -30, 0); for (const o of people()) if (o !== v && o !== w) put(o, 32, 0, -32, 0);
      me(0, 1.2, -5.6, Math.PI, 0); await wait(300);
      v.sheet.add('bottle', 2); v.sheet.money = Math.max(1, v.sheet.money);
      // (The sounds, D-119: the thud when they land, once; the rustle when their pockets are opened.)
      const snd = W.sound; snd.on = true; W.warmSound(); await until(() => ['fall', 'search', 'bodyDrag', 'cartRoll'].every((k) => snd.takes(k).some((t) => t.ready)), 20000);
      out.sounds = { ready: ['fall', 'search', 'bodyDrag', 'cartRoll'].filter((k) => snd.takes(k).some((t) => t.ready)).join(' ') }; snd.log.length = 0;
      v.sheet.health = 0; v.goDown(from(0, -6.5));
      await until(() => a.rags.size === 0, 30000);
      out.sounds.falls = snd.log.filter((k) => k === 'fall').length; out.sounds.landed = v.rag.landed; snd.log.length = 0;
      const h = bone(v, 'spine_02'); me(h.x, h.y + 0.95, h.z + 1.2, 0, -0.8); await until(() => W.bodyAt === v, 6000, 60);
      const prompt = promptNow(), at = W.bodyAt === v;
      // (A tap of E opens the page on their pockets; the game is paused while it is open.)
      key('KeyE', 'keydown'); await new Promise((r) => setTimeout(r, 60)); key('KeyE', 'keyup'); await new Promise((r) => setTimeout(r, 250));
      const open = W.search.open, lines = W.search.lines().map((l) => [l.key, l.n]), paused = W.book.open, text = document.getElementById('searchbody').textContent, page = { head: document.getElementById('bookhead').textContent, note: document.querySelector('#searchbody p small').textContent, about: document.getElementById('searchabout').textContent };
      out.sounds.search = snd.log.filter((k) => k === 'search').length;
      const money0 = S.money, betties = v.sheet.money;
      // (With a controller: every line and button can be reached, A on a line takes it.)
      W.useController(true); await new Promise((r) => setTimeout(r, 80));
      const au = W.nav.audit(document.getElementById('menu'), W.nav.current), firstLine = W.nav.current?.dataset?.kind || null;
      W.padButtons.down('A'); W.padButtons.up('A'); await new Promise((r) => setTimeout(r, 120));
      const padTook = { walk: { n: au.n, unreachable: au.unreachable, skipped: au.skipped.length }, on: firstLine, money: S.money - money0, left: W.search.lines().map((l) => l.key) };
      const took = W.search.take('all'); await new Promise((r) => setTimeout(r, 100));
      page.empty = document.querySelector('#searchbody .bettyline').textContent;
      out.loot = { page, table, had, onSheet, prompt, at, open, lines, paused, pad: padTook, steal: /Steal all/.test(text), took: took?.length, money: S.money - money0, betties, stolen: S.stack('bottle|s=goodhaven'), plain: S.stack('bottle'), count: S.count('bottle'),
        told: W.search.told, unseen: W.search.last?.seen === 0, empty: W.search.lines().length, after: B.pockets(who), words: W.items.markWords('bottle|s=goodhaven') };
      W.pack.renderPack(); out.loot.packSays = /Bottle × 2\s*\(stolen\)/.test(document.getElementById('packbody').textContent);
      W.book.hide(); await wait(200);
      // (Dropped and picked up again, a stolen thing is still stolen.)
      const dropped = P.dropFromPack('bottle|s=goodhaven'); await wait(600);
      const loose = a.dynamics.find((d) => d.marks?.s);
      out.loot.dropped = dropped === true && !!loose; if (loose) { P.takeIntoPack(loose); } out.loot.again = S.stack('bottle|s=goodhaven');
      // (Seen doing it, it is theft: someone standing over you as you take.)
      S.remove('bottle|s=goodhaven', 2);
      put(w, h.x + 1.5, 0, h.z + 2.4, Math.PI * 1.1); await wait(1200);
      v.sheet.add('mug', 1);
      const st0 = W.standing.value ? W.standing.value('town') : null;
      W.search.show(v); await new Promise((r) => setTimeout(r, 150)); W.search.take('all'); await new Promise((r) => setTimeout(r, 100));
      out.loot.seen = { seen: W.search.last?.seen, told: W.search.told, moved: W.search.last?.moved, stolen: S.stack('mug|s=goodhaven') };
      W.book.hide(); S.remove('mug|s=goodhaven', 1);
      // (From someone who was trying to kill you it is free: no mark, no theft.)
      const g = new W.NPC(W.GUNMAN.look, a, { at: [3, 0, -8], gunman: { loaded: 2, health: 1 } }); a.npcs.push(g);
      const gHad = g.sheet.money; g.sheet.health = 0; g.die(from(3, -6.5));
      await until(() => a.rags.size === 0, 30000);
      W.search.show(g); await new Promise((r) => setTimeout(r, 150)); const gl = W.search.lines().map((l) => l.key), gt = document.getElementById('searchbody').textContent;
      W.search.take('all'); await new Promise((r) => setTimeout(r, 100));
      out.loot.free = { had: gHad, lines: gl, take: /Take all/.test(gt), theft: W.search.last, goods: S.stack('trade_goods'), marked: S.stack('trade_goods|s=goodhaven'), name: document.getElementById('bookhead').textContent, note: document.querySelector('#searchbody p small').textContent };
      // (B shuts the page, and the game goes on.)
      W.padButtons.down('B'); W.padButtons.up('B'); await new Promise((r) => setTimeout(r, 150));
      out.loot.padShut = !W.book.open; W.useController(false);
      if (W.book.open) W.book.hide(); S.remove('trade_goods', 1); S.remove('photograph', 1); S.money = money0;
      a.removeNpc(g); W.save.memory.lying = {}; B.reload();
      // (Robbed, their purse is empty for a few days; what else was taken is gone for good.)
      const dayWas = clock.day; out.loot.robbed = B.pockets(who).money; clock.day = dayWas + BODIES.purse; out.loot.refilled = B.pockets(who).money; clock.day = dayWas;
    }

    // ---- 9. Dragging, and through a door ----
    out.stage = 'drag';
    {
      let a = await fresh('town', 3); const v = people()[0], door = a.doors.find((d) => d.to === 'pub'); keep(a);
      for (const o of people()) if (o !== v) put(o, 30, 0, -30, 0);
      const sx = door.pos.x + 4.5, sz = door.pos.z;
      put(v, sx, 0, sz, 0); me(sx, 1.2, sz + 2.6, Math.PI, 0); await wait(300);
      v.sheet.health = 0; v.die(from(sx, sz + 1.5));
      await until(() => a.rags.size === 0, 30000);
      // (Stood on the door's side of them, so that the way to the door is not over the body.)
      const h0 = bone(v, 'pelvis'); me(h0.x - 1.1, h0.y + 0.95, h0.z, -Math.PI / 2, -0.8); await until(() => W.bodyAt === v, 6000, 60);
      // (E held down takes hold of them.)
      const atBody = W.bodyAt === v;
      key('KeyE', 'keydown'); await new Promise((r) => setTimeout(r, 600)); key('KeyE', 'keyup'); await wait(300);
      const held = P.dragging === v, prompt = promptNow();
      // (Until it hangs still in your hands: taking hold draws its arms up and it settles.)
      { let was = bone(v, 'pelvis'), calm = 0; for (let i = 0; i < 40 && calm < 4; i++) { await wait(250); const b = bone(v, 'pelvis'); calm = b.distanceTo(was) < 0.01 ? calm + 1 : 0; was = b; } }
      // (Both hands, on two different parts of them; and you can look behind you: the body stays put while you do.)
      const hip = () => bone(v, 'pelvis'), hands = v.rag.hold?.hands || [], b0 = hip(), yaw0 = P.yaw, arms = W.body.arm;
      const two = { hands: hands.length, parts: [...new Set(hands.map((h) => h.part?.P?.bone))], short: arms ? [arms.l, arms.r].map((A) => r2(A?.short)) : null };
      P.yaw = yaw0 + Math.PI * 0.95; await wait(900); const b1 = hip();
      const look = { turned: r2(Math.abs(P.yaw - yaw0)), bodyMoved: r2(Math.hypot(b1.x - b0.x, b1.z - b0.z)), still: P.dragging === v, tow: r2(P.towYaw) }; P.yaw = yaw0; await wait(500); { const b2 = hip(); look.after = r2(Math.hypot(b2.x - b0.x, b2.z - b0.z)); }
      // Walk backwards, away from them, towards the pub's door: they come along behind.
      const p0 = P.pos.clone(), t0 = performance.now(); let gt = 0; const upd = P.update; P.update = function (dt, ...r) { gt += dt; return upd.call(this, dt, ...r); };
      P.yaw = Math.atan2(P.pos.x - door.pos.x, P.pos.z - door.pos.z) + Math.PI; P.pitch = -0.4;
      P.keys.add('KeyS'); P.keys.add('ShiftLeft');
      let dragHeard = 0; const hadBefore = 'bodyDrag' in W.sound.held();
      await until(() => { dragHeard = Math.max(dragHeard, W.sound.held().bodyDrag || 0); return Math.hypot(P.pos.x - p0.x, P.pos.z - p0.z) > 2.6 || !P.dragging; }, 40000, 50);
      P.keys.clear(); const went = Math.hypot(P.pos.x - p0.x, P.pos.z - p0.z), pace = went / Math.max(gt, 1e-3); P.update = upd;
      await wait(400); await new Promise((r) => setTimeout(r, 500));
      if (out.sounds) out.sounds.drag = { standing: hadBefore, moving: r2(dragHeard), stopped: 'bodyDrag' in W.sound.held(), stillHeld: P.dragging === v };
      const h1 = bone(v, 'pelvis');
      out.drag = { two, look, atBody, held, prompt, went: r2(went), pace: r2(pace), walk: r2(W.PLAYER.walk * P.sheet.moveFactor), still: P.dragging === v, came: r2(Math.hypot(h1.x - h0.x, h1.z - h0.z)), behind: r2(Math.hypot(h1.x - P.pos.x, h1.z - P.pos.z)), moving: a.rags.size };
      // (At a door, E takes them through with you.)
      me(door.pos.x + 0.3, P.pos.y, door.pos.z, P.yaw, -0.3); await wait(900);
      out.drag.doorPrompt = promptNow(); out.drag.stillAtDoor = P.dragging === v;
      const who = W.whoOf(v);
      key('KeyE', 'keydown'); key('KeyE', 'keyup');
      await until(() => W.area.id === 'pub' && !document.getElementById('loading')?.classList.contains('show') && W.area.npcs.some((n) => W.whoOf(n) === who), 30000);
      await wait(800); a = W.area;
      const v2 = a.npcs.find((n) => W.whoOf(n) === who);
      out.drag.through = { place: a.id, there: !!v2, dead: v2?.state === 'dead', dragging: P.dragging === v2 && !!v2, near: v2 ? r2(Math.hypot(v2.obj.position.x - P.pos.x, v2.obj.position.z - P.pos.z)) : null, pubList: (W.save.memory.lying.pub || []).length, townList: (W.save.memory.lying.town || []).length };
      // (Left behind on something, your hold is lost, and the page says what happened: the words are the plan doc's, D-123.)
      { const at = P.pos.clone(); me(at.x, at.y + 5, at.z, P.yaw, -0.3); await until(() => !P.dragging, 6000, 30); out.drag.snag = document.getElementById('toast').textContent; me(at.x, at.y, at.z, P.yaw, -0.3); }
      P.letGo(); await until(() => a.rags.size === 0, 20000);
      out.drag.rested = !!v2?.limpNow && !v2.rag.active && bone(v2, 'Head').y - a.floorAt(v2.obj.position.x, v2.obj.position.y + 0.3, v2.obj.position.z) < 0.7;
      W.save.memory.lying = {}; B.reload();
    }

    // ---- 10. Found, and the sisters; hidden and never found ----
    out.stage = 'collect';
    {
      const a = await fresh('town', 3), [v, w, x] = people(); keep(a);
      put(v, -24, 0, 21.5, 0); put(w, 30, 0, -30, 0); put(x, 31, 0, -31, 0); me(-24, 1.2, 10, 0); W.view([-20, 4, 14], [-24, 0.5, 21.5]);
      await wait(300);
      v.sheet.health = 0; v.die(from(-24, 20.2));
      await until(() => a.rags.size === 0, 30000);
      await wait(1500);
      const rec = B.list.find((r) => r.who === W.whoOf(v)), npcs0 = a.npcs.length;
      out.collect = { rec: !!rec, unseen: rec?.found == null, wild: rec?.wild, hidWouldBe: null };
      // (Left for hours with nobody near, it is still there: nobody has found it.)
      const callWas = rec.call; clock.skip(300); await wait(1500); out.collect.stillThere = a.npcs.includes(v) && B.list.includes(rec) && !B.collecting; out.collect.call = callWas ?? null;
      // (Someone comes by and sees it: found. The sisters are called.)
      put(w, -24, 0, 17.5, 0); await wait(2000);
      out.collect.found = rec.found != null; out.collect.called = rec.call > rec.found; out.collect.wait = rec.call - rec.found; out.collect.range = BODIES.call; out.collect.slip = W.quests.slips.filter((s) => /^body/.test(s.kind)).at(-1); W.quests.slip('bodyNamed', { name: 'Eli Pruitt' }); out.collect.named = W.quests.slips.at(-1).plain;
      put(w, 30, 0, -30, 0);
      rec.call = clock.total; W.pace = 3;
      await until(() => !!B.collecting, 20000);
      const C = B.collecting; out.collect.sisters = C ? { two: C.two.length, women: C.two.every((m) => m.sister), cart: !!C.cart, from: C.two.map((m) => r2(Math.hypot(m.obj.position.x - a.collect.from[0], m.obj.position.z - a.collect.from[2]))) } : null;
      // (The cart leaves with the first of them; her sister is a step behind, or two. D-130: that step stopped the game.)
      if (C) { const G = Object.create(Object.getPrototypeOf(C)); Object.assign(G, { two: [{ left: true }, { left: false }], cart: null, over: true, step: 'out', A: a }); try { G.go(0.03); const early = !!G.done; G.two[1].left = true; G.go(0.03); out.collect.lastOut = !early && G.done === true; } catch (e) { out.collect.lastOut = String(e).slice(0, 120); } }
      let phases = new Set(), cartMoved = 0, c0 = null, wrapped = false, solidCart = 0, cartHeard = 0, washHeard = 0;
      const steps = [], offs = { push: [], work: [], bear: [] }, seenAt = {}; const gap = (m) => { const o = m.reach?.off(); return o && o.l != null ? Math.max(o.l, o.r) : null; };
      await until(() => { const c = B.collecting; if (c) { phases.add(c.phase); const hr = W.sound.held().cartRoll || 0; { const s = c.phase + '-' + c.step; if (steps[steps.length - 1] !== s) steps.push(s);
          if ((s === 'come-walk' || s === 'go-out' || s === 'go-about') && c.st > 1) offs.push.push(gap(c.two[0]) ?? 9); if (s === 'wash-wash' && c.st > 0.6) { offs.work.push(Math.max(gap(c.two[0]) ?? 9, gap(c.two[1]) ?? 9)); seenAt.cloths = c.cloths.length; } if (c.phase === 'lift' && c.step !== 'hold' && c.step !== 'up' && c.st > 0.5) offs.bear.push(Math.max(gap(c.two[0]) ?? 9, gap(c.two[1]) ?? 9));
          if (s === 'wash-wash') { const h = bone(v, 'Head'), p = bone(v, 'pelvis'); seenAt.laid = { flat: r2(Math.max(h.y, p.y) - a.floorAt(p.x, p.y + 0.2, p.z)), long: r2(Math.hypot(h.x - p.x, h.z - p.z)) }; }
          if (c.phase === 'lift') seenAt.bodyShown = v.obj.visible; if (c.phase === 'go' && c.load && c.cart) { const l = c.load.getWorldPosition(new W.THREE.Vector3()), g = c.cart.g.position; seenAt.onCart = { off: r2(Math.hypot(l.x - g.x, l.z - g.z)), up: r2(l.y - g.y) }; } }
        if (c.phase === 'wash' || c.phase === 'lift') { if (c.phase === 'lift' || c.t > 1) washHeard = Math.max(washHeard, hr); } else cartHeard = Math.max(cartHeard, hr); if (c.cart) { c0 ??= c.cart.g.position.clone(); cartMoved = Math.max(cartMoved, c.cart.g.position.distanceTo(c0)); solidCart = c.cart.body.numColliders(); if (c.load) wrapped = true; } } return !c; }, 240000, 100);
      W.pace = 1;
      await until(() => a.npcs.filter((m) => m.sister).length === 0, 60000);
      await new Promise((r) => setTimeout(r, 600)); if (out.sounds) out.sounds.cart = { rolling: r2(cartHeard), washing: r2(washHeard), after: 'cartRoll' in W.sound.held() };
      const mid = (l) => { const s = [...l].sort((p, q) => p - q); return s.length ? { half: r2(s[s.length >> 1]), most: r2(s[Math.floor(s.length * 0.9)]), n: s.length } : null; };
      out.collect.work = { steps, push: mid(offs.push), work: mid(offs.work), bear: mid(offs.bear), ...seenAt };
      out.collect.done = { phases: [...phases], gone: !a.npcs.includes(v), rec: !B.list.includes(rec), sistersLeft: a.npcs.filter((m) => m.sister).length === 0, npcs: [npcs0, a.npcs.length], cartMoved: r2(cartMoved), wrapped, solidCart, cartGone: !a.group.getObjectByName('sisters-handcart') };
      W.view(null);
      // (While you are elsewhere: one in plain view is found and taken within hours; one hidden is not, however long
      // (Matt's card: it stays until someone finds it); one outside town is never collected and is gone in three days.)
      const now = clock.total, base = { who: 'f:99', dead: 1, at: now, p: [0, 0, -8], yaw: 0, pose: null, found: null, wild: 0 };
      const t = (o, later) => { const r = { ...base, ...o }; const was = clock.day; clock.day += Math.floor(later / 1440); const m = clock.minutes; clock.minutes = Math.min(1439, m + later % 1440); const ok = B.stillThere(r, 'pub'); clock.day = was; clock.minutes = m; return ok; };
      out.away = { plainSoon: t({ hid: 0, left: now }, 60), plainLater: t({ hid: 0, left: now }, BODIES.away + BODIES.call[1] + 5), hidden: t({ hid: 1, left: now }, 1200), hiddenDays: t({ hid: 1, left: now }, BODIES.clear * 1440 + 10), wild: t({ wild: 1, found: now, call: now }, 1400), wildDays: t({ wild: 1 }, BODIES.clear * 1440 + 10), out: t({ dead: 0, up: now + 40 }, 30), outUp: t({ dead: 0, up: now + 40 }, 50) };
      const hide = a.spots.length; out.collect.spots = hide;
    }
    // ---- They are stopped at it: the body is put down where they are, the cart left, and they come again ----
    out.stage = 'stopped';
    {
      const a = await fresh('town', 3), [v, w, x] = people(); keep(a);
      put(v, -24, 0, 21.5, 0); put(w, 30, 0, -30, 0); put(x, 31, 0, -31, 0); me(-24, 1.2, 10, 0); W.view([-20, 4, 14], [-24, 0.5, 21.5]); await wait(300);
      v.sheet.health = 0; v.die(from(-24, 20.2)); await until(() => a.rags.size === 0 && v.limpNow, 30000); await wait(800);
      const rec = B.list.find((r) => r.who === W.whoOf(v)); rec.found = rec.at; rec.call = 1e12; W.pace = 3;
      const C = B.collect(rec, v); await until(() => C.step === 'across' || C.done, 120000, 50); await wait(500); W.pace = 1;
      const step = C.step, m = C.two[0], at = { ...C.B };
      m.onStruck({ hit: true, damage: 3, lethal: false, down: false, attack: 'light', push: 0, part: 'body', side: 'r', type: 'blunt' }, P); await wait(500);
      await until(() => a.rags.size === 0, 15000); const h = bone(v, 'pelvis');
      out.stopped = { step, over: !B.collecting, there: a.npcs.includes(v), shown: v.obj.visible, limp: !!v.limpNow, up: r2(h.y - a.floorAt(h.x, h.y + 0.2, h.z)), near: r2(Math.hypot(h.x - at.x, h.z - at.z)), linen: !!a.group.getObjectByName('wrapped-body'), cart: !!a.group.getObjectByName('sisters-handcart'), rec: B.list.includes(rec), again: rec.call - clock.total };
      for (const s of C.two) a.removeNpc(s); W.view(null); me(40, 1.2, -30, 0, 0); W.pace = 5; await until(() => !a.group.getObjectByName('sisters-handcart'), 40000); W.pace = 1; out.stopped.cartGone = !a.group.getObjectByName('sisters-handcart');
    }
    // ---- Inside a building: no cart, they carry the body out between them ----
    out.stage = 'indoors';
    {
      const a = await fresh('pub', 2), [v, w] = people(); keep(a);
      put(w, -6, 0, 3, 0); put(v, 1, 0, -2, 0.6); const p0 = a.onNav(5, 0, 0.5); me(p0.x, p0.y + 1, p0.z, 0, 0); await wait(300);
      v.sheet.health = 0; v.die(from(2, 0)); await until(() => a.rags.size === 0 && v.limpNow, 30000); await wait(800);
      const rec = B.list.find((r) => r.who === W.whoOf(v)), steps = []; rec.found = rec.at; rec.call = 1e12; W.pace = 3;
      const C = B.collect(rec, v), door = a.doors.find((d) => d.to === 'town').pos; let carried = 1e9, bear = [], t0 = C.t;
      await until(() => { if (steps[steps.length - 1] !== C.phase + '-' + C.step) steps.push(C.phase + '-' + C.step); if (C.phase === 'go' && C.load) { const l = C.load.position; carried = Math.min(carried, Math.hypot(l.x - door.x, l.z - door.z)); } return !B.collecting; }, 180000, 60);
      W.pace = 1; await wait(600);
      out.indoors = { steps, cart: !!C.cart || !!a.group.getObjectByName('sisters-handcart'), gone: !a.npcs.includes(v), rec: B.list.includes(rec), sisters: a.npcs.filter((m) => m.sister).length, linen: !!a.group.getObjectByName('wrapped-body'), door: r2(carried) };
    }
    // ---- Outside town a body is cleared after three days, never while you look; in town an unfound one stays ----
    out.stage = 'wild';
    {
      const a = await fresh('town', 2), [v, w] = people(); keep(a);
      put(v, 0, 0, -12, 0); put(w, 3, 0, -12, 0); me(1.5, 1.2, -8, 0, -0.2); await wait(300);
      v.sheet.health = 0; v.die(from(0, -10)); w.sheet.health = 0; w.die(from(3, -10));
      await until(() => a.rags.size === 0 && v.limpNow && w.limpNow, 30000); await wait(400);
      const rv = B.list.find((r) => r.who === W.whoOf(v)), rw = B.list.find((r) => r.who === W.whoOf(w)), old = clock.total - BODIES.clear * 1440 - 5;
      if (rv && rw) {
        // (Both as if they had lain three days: one counted as outside town, one in it and never found.)
        rv.wild = 1; rv.found = null; delete rv.call; rv.at = old; rw.wild = 0; rw.found = null; delete rw.call; rw.at = old;
        await wait(1500); const watched = a.npcs.includes(v);
        me(30, 1.2, -30, 0, 0); await until(() => !a.npcs.includes(v), 10000); await wait(600);
        out.wild = { watched, gone: !a.npcs.includes(v), dropped: !B.list.includes(rv), townStays: a.npcs.includes(w) && B.list.includes(rw) && rw.found == null, far: r2(Math.hypot(P.pos.x - v.obj.position.x, P.pos.z - v.obj.position.z)) };
      } else out.wild = { recs: [!!rv, !!rw] };
    }
    out.stage = 'done';
  } catch (e) { out.error = String(e && e.stack || e).slice(0, 600); }
  // Put things back: nobody lying, nothing remembered, the pack and the clock as they were.
  try {
    W.pace = 1; W.view(null); P.keys.clear(); if (P.dragging) P.letGo(); if (W.book.open) W.book.hide();
    // (The town made again with nobody lying in it and its dog alive.)
    B.forget(); await W.go(W.area.id === 'town' ? 'pub' : 'town'); if (W.area.id !== 'town') await W.go('town');
    const m = JSON.parse(memoryWas); for (const k of Object.keys(witness.state)) delete witness.state[k]; Object.assign(witness.state, m); W.director.dead = new Set(witness.state.dead.named);
    B.reload();
    P.sheet = W.Character.fromJSON(JSON.parse(packWas));
    W.fire.clear?.(); W.gore.clear();
    W.setTime(9); W.director.setEnabled(true); W.director.resync(); W.area.populate(W.settings.characters);
    me(0.5, 1.2, -21, Math.PI, 0); await wait(400);
    hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e && e.stack || e).slice(0, 400); }
  return out;
})()

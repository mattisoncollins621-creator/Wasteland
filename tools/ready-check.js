// Nothing's drawing program is made in the middle of play (D-144, src/ready.js): the first dusk, somebody hurt, a limb off, a shot, a fire.
// Run in the page by tools/smoke-test.mjs; returns how many were made at each.
(async () => {
  const W = __wl, P = W.player, D = W.renderer.info.programs, R = { stage: 'start' }, wait = (ms) => (window.__wait || ((x) => new Promise((r) => setTimeout(r, x))))(ms), update = P.update, was = W.clock.minutes, held = W.clock.held, own = P.sheet.hurt;
  // (What a face or a body is painted with, once, off the screen, has two of its own: src/base.js. Not counted.)
  const count = () => D.filter((p) => p.type !== 'ShaderMaterial').length;
  try {
    P.sheet.hurt = () => 0; W.setTime(12); await W.go('town'); W.hud.menu(false); W.book.close?.(); await W.painted(); await wait(900); const a = W.area, frames = async (ms = 700, round = false) => { if (round) for (let k = 0; k < 6; k++) { P.yaw += Math.PI / 3; await wait(ms / 6); } else await wait(ms); };
    let n0 = count(); await frames(1500, true); n0 = count(); const made = async (f, ms, round) => { f(); await frames(ms, round); const n = count(), k = n - n0; n0 = n; return k; };
    R.held = n0; R.stage = 'dusk'; R.dusk = await made(() => W.setTime(21.5), 1800, true); R.dawn = await made(() => W.setTime(12), 700);
    R.stage = 'hurt'; const f = { x: -Math.sin(P.yaw), z: -Math.cos(P.yaw) }, body = (d) => { const n = new W.NPC(3, a, { at: [P.pos.x + f.x * d, 0, P.pos.z + f.z * d] }); a.npcs.push(n); return n; };
    const hit = (n, part, hp) => { n.sheet.health = hp; const res = W.combat.shoot(P, n, W.GUNS.revolver, part, () => 0); res.at = n.obj.position.clone(); res.at.y += part === 'head' ? 1.6 : 0.5; n.onStruck(res, P); W.wound(n, res, P); };
    const one = body(3), two = body(4); await frames(500); n0 = count();
    R.shot = await made(() => hit(one, 'leftLeg', 90)); R.limb = await made(() => hit(two, 'rightLeg', 6), 1200);
    // (Whoever is gone takes nobody else's with them.)
    R.stage = 'gone'; const before = count(); for (const n of [one, two]) a.removeNpc(n); await frames(300); R.kept = count() === before; R.again = await made(() => { const n = body(3); hit(n, 'leftLeg', 90); R.last = n; }); a.removeNpc(R.last); delete R.last;
    // (And every one of them works: a paint whose program cannot be built draws nothing.)
    { const gl = W.renderer.getContext(); R.broken = D.filter((p) => !gl.getProgramParameter(p.program, gl.LINK_STATUS)).length; }
    // The freeze log: a stall is written down with what it was, a loaded place is not.
    R.stage = 'freeze'; const F = W.freezes, k = F.list.length, top = Math.max(0, ...F.list.map((e) => e.ms)); let once = true; const s0 = performance.now(); P.update = function (...x) { if (once) { once = false; while (performance.now() - s0 < 1600 + top) { /* still */ } } return update.apply(P, x); }; for (let i = 0; i < 40 && !F.list.some((x) => x.ms > 1300 + top); i++) await wait(150); P.update = update; const e = F.list.filter((x) => x.ms > 1300 + top).pop(); R.freeze = e ? [Math.round(e.work) > 1200, e.parts[0]?.[0], F.log('x').includes(' ms  Goodhaven')] : null; void k;
    R.stage = 'done';
  } catch (e) { R.error = String(e.stack || e); }
  P.sheet.hurt = own; P.update = update; W.setTime(was / 60); W.clock.held = held; return R;
})()

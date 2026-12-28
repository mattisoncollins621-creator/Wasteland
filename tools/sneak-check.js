// The two sneaking additions of step 8 (D-096; Matt, Dec 19; the plan's "Notes for step 8"), played out in the page
// and judged in tools/smoke-test.mjs: a higher Sneak makes someone creeping slower to be noticed, and knocking a
// loose thing while creeping makes a noise that turns a head and wakes a sleeper.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const P = __wl.player, W = __wl.witness, C = __wl.clock, D = __wl.director, hud = __wl.hud, SV = __wl.saves;
  const r2 = (v) => Math.round(v * 100) / 100, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(W.state), packWas = JSON.stringify(P.sheet.toJSON()), clockWas = { minutes: C.minutes, day: C.day, held: C.held };
  let gt = 0; const update = P.update; P.update = function (dt, ...rest) { gt += dt; return update.call(this, dt, ...rest); };
  const until = async (ok, ms = 6000) => { const g0 = gt, t0 = performance.now(); while (gt - g0 < ms / 1000 && performance.now() - t0 < ms * 10) { if (ok()) return true; await raf(); } return !!ok(); };
  const pass = async (ms) => { await until(() => false, ms); };
  const me = (x, z, yaw = 0, y = 0.95) => { P.pos.set(x, y, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = 0; P.knockV?.set(0, 0, 0); P.syncCamera(); };
  let a = __wl.area;
  const stand = (m, x, z, yaw) => {
    m.update = () => { m.mixer.update(1 / 60); }; m.state = 'act'; m.timer = 99; m.foe = null; m.saw = null; m.knows = null; m.calm = 0;
    const to = a.onNav(x, 0, z); m.agent.teleport(to); m.agent.resetMoveTarget(); m.obj.position.set(to.x, to.y, to.z); m.yaw = yaw; m.obj.rotation.y = yaw;
    m.body.setEnabled(true); m.body.setTranslation({ x: to.x, y: to.y + 0.975, z: to.z }, true); m.play('Idle_Loop', { fade: 0 });
  };
  try {
    hud.menu(false); __wl.view(null); __wl.drifter.dead = true; SV.calmNow(); __wl.director.setEnabled(false);
    await __wl.go('town'); a = __wl.area; __wl.timeTo(12, 5); C.held = C.minutes; a.setFillers(1, true); await wait(400);
    const n = a.npcs.find((x) => !x.person && !x.gunman && x.agent);
    // ---- 1. Creeping, a higher Sneak is slower to be noticed; standing, Sneak changes nothing ----
    out.stage = 'notice';
    { stand(n, 0.5, -8, 0); me(0.5, -3.5, 0); await pass(300);               // 4.5 m in front of them, in plain view at noon
      const time = async (crouch, sneak) => {
        if (P.crouched !== crouch) P.crouch(crouch); P.sheet.skills.sneak = sneak; me(0.5, -15, 0); await pass(400); n.aware = 0; n.seesHero = 0;
        me(0.5, -3.5, 0); const g0 = gt; const ok = await until(() => n.aware >= 1, 20000); return ok ? r2(gt - g0) : null;
      };
      // (Standing, each is the quicker of two goes: how soon someone looks is worked out a few times a second, and on
      // a slow machine one go can land half a second late by itself. One run of D-097's read 1.55 s against 1.03.)
      const best = async (crouch, sneak) => { const t1 = await time(crouch, sneak), t2 = await time(crouch, sneak); return t1 == null ? t2 : t2 == null ? t1 : Math.min(t1, t2); };
      const stand0 = await best(false, 0), stand100 = await best(false, 100), creep0 = await time(true, 0), creep100 = await time(true, 100);
      if (P.crouched) P.crouch(false);
      out.notice = { stand0, stand100, creep0, creep100, slow: __wl.SENSES.sneakSlow };
    }
    // ---- 2. Creeping, you knock a loose thing: a noise; a head turns; standing, it is no noise of its own ----
    out.stage = 'bump';
    { stand(n, 0.5, -8, 0); me(0.5, -11, 0); await pass(300);                // behind them, 3 m off, their back to you
      const mug = a.drop('mug', [1.0, 0.4, -10.8]); await pass(500);
      const knock = async () => { mug.bumpedAt = -1e9; a.lastNoise = null; n.crashAt = null; mug.body.setLinvel({ x: 0.9, y: 0.2, z: 0 }, true); const t = mug.body.translation(); me(t.x - 0.5, t.z, 0); mug.body.setLinvel({ x: 0.9, y: 0.2, z: 0 }, true); await until(() => a.lastNoise?.kind === 'bump', 2500); return { noise: a.lastNoise?.kind || null, loud: a.lastNoise?.loud ?? null, head: !!n.crashAt }; };
      if (P.crouched) P.crouch(false); const standing = await knock();
      P.crouch(true); await pass(200); const creeping = await knock();
      P.crouch(false);
      out.bump = { standing, creeping, of: __wl.SENSES.noise.bump };
      a.removeLoose(mug);
    }
    // ---- 3. And it wakes a sleeper, who then sees you in their house ----
    out.stage = 'wake';
    { __wl.director.setEnabled(true); __wl.timeTo(2, 6); C.held = C.minutes; await __wl.go('house-0'); a = __wl.area; await wait(600);
      const eli = D.byId.eli.npc;
      const was = eli ? { asleep: eli.asleep, senses: eli.senses } : null;
      if (eli) {
        const e = eli.obj.position; me(e.x + 1.6, e.z + 0.4, 0, e.y + 0.95); P.crouch(true); await pass(300);
        P.crouch(false); const mug = a.drop('mug', [P.pos.x + 0.4, e.y + 0.15, P.pos.z]); await pass(900); P.crouch(true); await pass(200);      // (set down standing: no noise yet)
        const stillAsleep = eli.asleep && !(eli.woken > 0);
        // (Since D-151 the first noise only half wakes them, and they say something and settle: a second one soon after has them awake. src/stealth.js)
        const S = __wl.stealth, knock = () => { mug.bumpedAt = -1e9; a.lastNoise = null; const t = mug.body.translation(); P.pos.set(t.x - 0.45, P.pos.y, t.z); P.body.setTranslation(P.pos, true); mug.body.setLinvel({ x: 0.8, y: 0.2, z: 0.3 }, true); };
        S.on = true; hud.toast(''); knock(); await until(() => eli.halfT > 0, 3000); const half = { stirred: eli.halfT > 0, asleep: eli.asleep && !(eli.woken > 0), said: S.said.at(-1)?.join(': ') }; await pass(1500); hud.toast(''); knock();
        await until(() => eli.woken > 0, 3000);
        S.on = false; out.wake = { half, was, stillAsleep, noise: a.lastNoise?.kind || null, woken: eli.woken > 0, senses: eli.senses, stillInBed: eli.asleep, said: document.getElementById('toast').textContent, awakeFor: __wl.WOKEN.awake };
        P.crouch(false);
      } else out.wake = { was: null };
    }
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  try {
    if (P.crouched) P.crouch(false);
    for (const k of Object.keys(W.state)) delete W.state[k]; Object.assign(W.state, JSON.parse(memoryWas));
    __wl.player.sheet = __wl.Character.fromJSON(JSON.parse(packWas));
    __wl.director.setEnabled(true); C.held = null; C.minutes = clockWas.minutes; C.day = clockWas.day; C.held = clockWas.held;
    P.update = update; delete P.update; SV.calmNow();
    await __wl.go('town'); D.resync(); __wl.area.populate?.();
    hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

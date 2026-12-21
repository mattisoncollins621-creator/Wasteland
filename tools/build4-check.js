// Phase 2, build 4 (D-113), played out in the page and judged in tools/smoke-test.mjs: someone alight wears the
// fireplace's fire (Matt's card: "B: skin plus flames"): the soft skin of fire and soft flames standing on the limbs,
// every flame on every person drawn in one go and no solid tongues on a person; fewer flames past FIRE_LOOK.near and
// none past FIRE_LOOK.far (the skin alone); the flames turned down in full sun and not indoors or at night; and the
// fire-damage table on. Each part writes what it found under its own name.
(async () => {
  const raf = () => new Promise((r) => requestAnimationFrame(r)), wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms)));
  const frames = async (k) => { for (let i = 0; i < k; i++) await raf(); };
  const P = __wl.player, fire = __wl.fire, L = __wl.FIRE_LOOK, hud = __wl.hud, out = { stage: 'start' }, r2 = (v) => Math.round(v * 100) / 100;
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(__wl.witness.state);
  let n = null, upd = null;
  try {
    hud.menu(false); __wl.drifter.dead = true; __wl.director.setEnabled(false); __wl.setTime(12);
    if (__wl.area.id !== 'town') await __wl.go('town');
    const a = __wl.area; a.onDeath = null; a.setFillers(2, true); await wait(500); fire.clear();
    out.table = { on: __wl.fireRules.on, style: L.style };
    n = a.npcs.find((m) => !m.gunman && m.sheet.alive && m.agent);
    const X = 0.6, Z = -4, to = a.onNav(X, 0, Z);
    n.offSpot?.(); n.agent.teleport(to); n.agent.resetMoveTarget(); n.obj.position.set(to.x, to.y, to.z); n.yaw = 0; n.obj.rotation.set(0, 0, 0);
    n.ignite(null, 'body'); fire.ignite(n); upd = n.update; n.update = (dt) => { n.mixer.update(dt); }; n.play('Idle_Loop', { fade: 0 });
    const B = n.burning, all = () => { B.level.fill(1); B.mean = 1; B.spread = 1; B.t = 0.5; B.out = false; };
    const look = async (d) => { __wl.view([X, to.y + 1.5, Z + d], [X, to.y + 1, Z], true); for (let i = 0; i < 8; i++) { all(); await raf(); } return { ...fire.parts, skins: fire.skins }; };
    // 1. Near, far, further.
    out.stage = 'near';
    const near = await look(3), mid = await look(L.near + 5), far = await look(L.far + 6);
    out.flames = { near: near.flames, mid: mid.flames, far: far.flames, tongues: near.tongues, skinNear: near.skins, skinFar: far.skins };
    // (every flame on a person in one go: one mesh drawn for all of them)
    out.flames.meshes = near.flameDraws;
    // 2. The sun: full by day in the street, none at night or indoors.
    out.stage = 'sun';
    __wl.setTime(12); await frames(4); const noon = fire.sunlit; __wl.setTime(23); await frames(4); const night = fire.sunlit;
    n.update = upd; upd = null; fire.clear(); n.burning = null;
    __wl.view(null); await __wl.go('pub'); await wait(400); const inside = fire.sunlit;
    out.sun = { noon: r2(noon), night: r2(night), inside: r2(inside), down: L.sun };
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  try {
    if (n && upd) n.update = upd; fire.clear(); __wl.view(null);
    { const m = JSON.parse(memoryWas), S = __wl.witness.state; for (const k of Object.keys(S)) delete S[k]; Object.assign(S, m); }
    __wl.setTime(9); __wl.director.setEnabled(true); await __wl.go('town'); hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

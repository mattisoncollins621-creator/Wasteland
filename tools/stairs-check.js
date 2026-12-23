// The pub stairs at Chromebook-sized steps (D-091). The test machine draws about six frames a second, so a frame of
// the game is three times as long here as on Matt's Chromebook, and a fault that only shows with short steps (the
// build before D-090 never got past the first stair at a thirtieth of a second) is not seen by a test that walks
// at the machine's own pace. Here the game is slowed (`__wl.pace`) so each frame is about a thirtieth of a second
// of the game, and the player walks up the stairs and down again. Returns the game's own seconds for each, and
// the longest time spent stopped on the way.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const P = __wl.player, out = {};
  let gdt = 0; const update = P.update; P.update = function (dt, ...rest) { gdt += dt; return update.call(this, dt, ...rest); };
  const paceWas = __wl.pace; __wl.pace = 0.33;
  const go = async (from, yaw, done, secs) => {
    P.pos.set(...from); P.body.setTranslation(P.pos, true); P.vy = 0; P.vel.set(0, 0); P.yaw = yaw; P.pitch = -0.2; P.syncCamera();
    await wait(400); gdt = 0;
    let t = 0, stall = 0, worst = 0, frames = 0, met = 0;
    P.keys.add('KeyW');
    while (t < secs && !done()) {
      await raf(); const d = gdt; gdt = 0; if (!d) continue;
      t += d; frames++;
      if (P.speed < 0.3) { stall += d; worst = Math.max(worst, stall); if (__wl.area.npcs.some((n) => Math.hypot(n.obj.position.x - P.pos.x, n.obj.position.z - P.pos.z) < 1.1 && Math.abs(n.obj.position.y + 0.9 - P.pos.y) < 1.4)) met += d; } else stall = 0;
    }
    P.keys.delete('KeyW'); await wait(200);
    return { done: !!done(), secs: +t.toFixed(2), stall: +worst.toFixed(2), step: +(t / Math.max(1, frames)).toFixed(3), feet: +P.feet()[1].toFixed(2), met: +met.toFixed(2) };
  };
  // (People are solid and use the same stairs: if someone is in the way, or was for more than a moment (met), wait and try
  // again. More of them do since D-122, when the upstairs became somewhere a stroll can be to.)
  for (let n = 0; n < 5; n++) { out.up = await go([-5.2, 0.9, 4.3], 0, () => P.feet()[1] > 3.1 && P.pos.z < -1.2, 8); out.up.tries = n + 1; if (out.up.done && out.up.met < 0.5) break; await wait(2500); }
  for (let n = 0; n < 5; n++) { out.down = await go([-5.2, 4.15, -1.6], Math.PI, () => P.feet()[1] < 0.1 && P.pos.z > 3.8, 8); out.down.tries = n + 1; if (out.down.done && out.down.met < 0.5) break; await wait(2500); }
  __wl.pace = paceWas; delete P.update;
  return out;
})()

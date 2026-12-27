export default async ({ page2, check }) => {
  // Carrying (D-060): in the pub (emptied of people), pick up a mug from a table, carry it, throw it; pick up another
  // and put it down.
  {
    const wait = (ms) => page2.waitForTimeout(ms);
    const mugs = await page2.evaluate(async () => {
      await __wl.go('pub'); __wl.area.populate(0);
      return __wl.area.dynamics.filter((x) => x.id.startsWith('mug-') && x.body.translation().y > 0.6).slice(0, 3).map((d) => { const t = d.body.translation(); return { id: d.id, x: t.x, z: t.z }; });
    });
    const one = async (m, fn) => {
      await page2.evaluate((m) => __wl.go('pub', { pos: [m.x, 0, m.z + 1.2], yaw: 0 }).then(() => __wl.area.populate(0)), m); await wait(1800);
      return page2.evaluate(fn, m.id);
    };
    const carryThrow = async (id) => {
      const P = __wl.player, d = __wl.area.dynamics.find((x) => x.id === id), w = (ms) => new Promise((r) => setTimeout(r, ms));
      const picked = P.pickUp(d); await w(800);
      const tgt = P.holdTarget(new __wl.THREE.Vector3()), t = d.body.translation(), near = Math.hypot(t.x - tgt.x, t.y - tgt.y, t.z - tgt.z), held = !!P.held;
      P.pitch = 0.3; await w(300);                                                     // aim a little up, over the table
      const before = { ...d.body.translation() }, gone = () => { const t = d.body.translation(); return Math.hypot(t.x - before.x, t.y - before.y, t.z - before.z); };
      P.throwHeld(); for (let k = 0; k < 10 && gone() < 0.5; k++) await w(300);     // slow headless frames: wait on the distance, not the clock
      const after = d.body.translation();
      return { picked, held, near: +near.toFixed(2), flew: +Math.hypot(after.x - before.x, after.y - before.y, after.z - before.z).toFixed(2) };
    };
    // (On slow headless frames a carried mug can snag on the table's edge and be let go: one more try, another mug.)
    let a = await one(mugs[0], carryThrow);
    if (!a.held && mugs[2]) a = { ...(await one(mugs[2], carryThrow)), secondTry: true };
    const b = await one(mugs[1], async (id) => {
      const P = __wl.player, d = __wl.area.dynamics.find((x) => x.id === id), w = (ms) => new Promise((r) => setTimeout(r, ms));
      const again = P.pickUp(d); await w(700); const down = P.putDown(); await w(1500);
      return { again, down, rests: !P.held && Math.abs(d.body.linvel().y) < 0.5 };
    });
    const r = { ...a, ...b };
    check(mugs.length >= 2 && r.picked && r.held && r.near < 0.35 && r.flew > 0.5 && r.again && r.down && r.rests, `you can pick up a mug, carry it in front of you, throw it, and put another down (${JSON.stringify(r)})`);
  }
};

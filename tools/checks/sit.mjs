export default async ({ page2, check }) => {
  // Sitting (D-060): a person arriving at a chair steps round it into the seat with no jump, sits, and on standing
  // steps back out the same way.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      await __wl.go('pub'); __wl.setTime(19); __wl.area.populate(50); await wait(1500);      // the evening: ordinary patrons are in
      // (A chair with nobody beside it: somebody set down where another is standing is moved apart from them at once, and
      // that is the test's own doing. D-149.)
      const A = __wl.area, clear = (x) => A.npcs.every((o) => o.obj.position.distanceTo(x.approach) > 1.2), free = A.spots.filter((x) => x.type === 'sit' && !x.claimedBy && !x.reserved), s = free.find(clear) || free[0], n = A.npcs.find((x) => !x.person && (x.state === 'walk' || x.state === 'stroll' || (x.state === 'act' && x.spot?.type !== 'sit' && x.spot?.type !== 'sleep')));
      if (!s || !n) { __wl.setTime(9); return { none: true }; }
      if (n.spot) n.spot.claimedBy = null;
      // (Whatever they were doing where the test found them, at the bar or by the fire, is not what they do in the chair.)
      n.actAnim = null;
      s.claimedBy = n; n.spot = s; n.agent.teleport({ x: s.approach.x, y: s.approach.y, z: s.approach.z }); n.obj.position.copy(s.approach); n.state = 'walk';
      const states = new Set();
      // The fastest they were moved in any one step, by the game's own clock (a jump would be most of a metre in one).
      const track = async (ms) => { let max = 0; const own = n.update; n.update = function (dt, ...a) { const was = n.obj.position.clone(), v = own.call(this, dt, ...a); const d = n.obj.position.distanceTo(was); if (dt > 1e-3 && d > 0.08) max = Math.max(max, d / dt); states.add(n.state); return v; }; await wait(ms); delete n.update; return max; };
      // (Three seconds is enough at full speed; a slow test machine gets two more tries before it is called a failure.)
      const isSeated = () => n.state === 'act' && /Sitting/.test(n.currentName);
      let maxStep = await track(3000);
      for (let i = 0; i < 2 && !isSeated(); i++) maxStep = Math.max(maxStep, await track(3000));
      const seated = isSeated();
      n.timer = 0; const outStep = await track(4000);
      __wl.setTime(9);
      return { seated, maxIn: +maxStep.toFixed(2), maxOut: +outStep.toFixed(2), states: [...states] };
    });
    // (A step round a chair is about 1 m/s; a real jump is 30 cm or more in one frame, 9 m/s or more. Measured on the
    // game's clock since D-120: between drawn frames a slow one was sometimes timed against a short one.)
    check(!r.none && r.seated && r.maxIn < 6 && r.maxOut < 6 && r.states.includes('glide') && r.states.includes('rise'),
      `people step round a chair into the seat and back out with no jumps, never faster than 6 m/s (${JSON.stringify(r)})`);
  }
};

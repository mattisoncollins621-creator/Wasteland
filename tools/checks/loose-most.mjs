export default async ({ page2, check }) => {
  // The limit on loose things (D-068; Matt, Dec 17): no place is built with more than 100, and at the limit the
  // game refuses one more (put down from the pack, or a thrown crate) without removing anything.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const counts = {}, ids = __wl.places;
      for (const id of ids) { await __wl.go(id); await wait(300); counts[id] = __wl.area.dynamics.length; }
      await __wl.go('store'); await wait(300);
      const A = __wl.area, P = __wl.player, L = __wl.LIMITS.loose, own = A.dynamics.length, added = [];
      while (A.dynamics.length < L) added.push(A.crate('limit-' + added.length, [0, 40 + added.length, 0], 0.3));
      P.sheet.add('mug');
      const had = P.sheet.count('mug');
      const out = { counts, limit: L, full: A.full, drop: A.drop('mug', [0, 1, 0]), fromPack: P.dropFromPack('mug'), kept: P.sheet.count('mug') === had, thrown: A.throwCrate({ x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }), at: A.dynamics.length };
      for (const d of added) { A.dynamics.splice(A.dynamics.indexOf(d), 1); A.world.removeRigidBody(d.body); d.mesh.removeFromParent(); }
      out.after = A.dynamics.length === own; out.room = !A.full && P.dropFromPack('mug') === true;
      const put = A.dynamics.at(-1); if (out.room && put?.dropped === 'mug') A.take(put);
      await __wl.go('town'); await wait(300);
      return out;
    });
    const most = Math.max(...Object.values(r.counts));
    check(most <= r.limit, `no place is built with more than ${r.limit} loose things (${Object.entries(r.counts).map(([k, v]) => `${k} ${v}`).join(', ')})`);
    check(r.full && r.drop === null && r.fromPack === 'full' && r.kept && r.thrown === false && r.at === r.limit && r.after && r.room,
      `at ${r.limit} loose things a place refuses one more and you keep the thing; with room again it goes down (${JSON.stringify({ ...r, counts: undefined })})`);
  }
};

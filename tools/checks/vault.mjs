export default async ({ page2, check }) => {
  // Vaulting (D-060): a 0.9 m wall in the street is climbed over with Space; a 2 m wall is not.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      await __wl.go('town', { pos: [3, 0, 6.2], yaw: 0 }); await wait(1500);
      const W = __wl.area.world, R = __wl.RAPIER;
      const low = W.createCollider(R.ColliderDesc.cuboid(1.5, 0.45, 0.15).setTranslation(3, 0.45, 5.4));
      W.step();
      // (Waited for until it is over, not for a count of milliseconds: the test machine's frames vary.)
      const P = __wl.player, before = P.feet(), ok = P.tryVault(), why = P.vaultWhy; for (let t = 0; t < 60 && P.vaulting; t++) await wait(100); await wait(300);
      const after = P.feet();
      W.removeCollider(low, false);
      const high = W.createCollider(R.ColliderDesc.cuboid(1.5, 1.0, 0.15).setTranslation(3, 1.0, after[2] - 1.1)); W.step();
      const refused = !P.tryVault();
      W.removeCollider(high, false);
      return { ok, why, refused, whyHigh: P.vaultWhy, from: +before[2].toFixed(2), to: +after[2].toFixed(2), feetY: +after[1].toFixed(2), done: !P.vaulting };
    });
    check(r.ok && r.done && r.to < 5.0 && Math.abs(r.feetY) < 0.4 && r.refused, `Space climbs over a 0.9 m wall and lands on the far side, and a 2 m wall is not climbed (${JSON.stringify(r)})`);
  }
};

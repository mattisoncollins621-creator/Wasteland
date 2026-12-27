export default async ({ page2, check }) => {
  // Wet stones on the beach (D-069): where a wave has just been the stones are darker, drying as it pulls back.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const a = __wl.area, g = a.group.getObjectByName('ground'), beachY = (z) => -(z - 24) * 3 / 16, x = -36;
      const menuWas = __wl.hud.menuOpen(); __wl.hud.menu(false);          // (the sea stands still while the handbook is open: D-097)
      const out = { define: !!g.material.defines.GROUND_SHORE, dryAbove: a.wetAt(x, beachY(31), 31), fresh: 0, dries: 0, moves: false };
      const ph0 = g.material.userData.shore?.uSea.value.y;
      // Watch a few stones up the beach from the still-water line for some waves: a stone is wet when the water has
      // just left it (the water below it, the stone dark), and the higher ones dry off before the next wave.
      const stones = [32.2, 32.4, 32.6, 32.8, 33.0].map((z) => ({ z, y: beachY(z), was: false, most: 0, least: 1 }));
      for (let i = 0; i < 110; i++) {
        await wait(100);
        for (const s of stones) {
          const under = a.seaAt(x, s.z) > s.y, w = a.wetAt(x, s.y, s.z);
          if (!under) { s.most = Math.max(s.most, w); s.least = Math.min(s.least, w); if (s.was) out.fresh = Math.max(out.fresh, w); }
          s.was = under;
        }
      }
      out.dries = +Math.max(...stones.map((s) => s.most - s.least)).toFixed(2);
      out.moves = g.material.userData.shore?.uSea.value.y !== ph0;
      __wl.hud.menu(menuWas);
      return out;
    });
    check(r.define && r.moves && r.dryAbove === 0 && r.fresh > 0.8 && r.dries > 0.4,
      `the beach's stones are wet where a wave has just been and dry off as it pulls back; above its reach they stay dry (${JSON.stringify(r)})`);
  }
};

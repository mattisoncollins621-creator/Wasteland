export default async ({ page2, check }) => {
  // Floating and sinking (D-061): a crate dropped in the harbor bobs at the surface; anything else sinks to the bottom.
  // Waves near the shore: the water rises and falls unevenly along the quay and the beach, and lies flat out in the harbor.
  {
    const r = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      await __wl.go('town', { pos: [-12, 0, 22], yaw: Math.PI }); await wait(1500);
      const a = __wl.area, crates = a.dynamics.filter((d) => d.id.startsWith('crate') && !d.placed).slice(-2);
      const home = crates.map((d) => ({ ...d.body.translation() }));
      crates.forEach((d, i) => { d.body.setTranslation({ x: -14 + i * 3, y: 1.5, z: 31 }, true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); });
      crates[1].floats = false;                    // stands in for a bottle or a tin: it sinks
      for (let k = 0; k < 50 && crates[1].body.translation().y > a.water.level - 3.5; k++) await wait(400);
      await wait(1500);
      const surf = a.water.surface(-14, 31), y0 = crates[0].body.translation().y, y1 = crates[1].body.translation().y;
      crates.forEach((d, i) => { d.body.setTranslation(home[i], true); d.body.setLinvel({ x: 0, y: 0, z: 0 }, true); d.floats = undefined; d.wet = false; });
      const S = a.water.surface, quay = [], open = [];
      for (let k = 0; k < 6; k++) { for (let x = -20; x <= 12; x += 2) quay.push(S(x, 24.3)); open.push(S(-10, 52)); await wait(400); }
      const spread = (v) => Math.max(...v) - Math.min(...v);
      return { float: +(y0 - surf).toFixed(2), sank: +(y1 - surf).toFixed(2), quayRange: +spread(quay).toFixed(3), openRange: +spread(open).toFixed(3) };
    });
    check(Math.abs(r.float) < 0.35 && r.sank < -3 && r.quayRange > 0.1 && r.openRange < 0.12,
      `a crate floats in the harbor and other things sink; waves run in unevenly along the shore (${JSON.stringify(r)})`);
  }
};

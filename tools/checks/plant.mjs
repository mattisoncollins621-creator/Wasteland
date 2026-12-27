export default async ({ page2, check }) => {
  // The tidal plant's turbines and pipes are solid (D-061): a ray from over the water toward them stops at the pipe.
  {
    const toi = await page2.evaluate(async () => {
      await __wl.go('town'); await new Promise((r) => setTimeout(r, 1500));
      const R = __wl.RAPIER, hit = __wl.area.world.castRay(new R.Ray({ x: 33, y: 1.0, z: 33 }, { x: -1, y: 0, z: 0 }), 10, true);
      return hit ? +hit.timeOfImpact.toFixed(2) : null;
    });
    check(toi != null && toi < 2.5, `the tidal plant's turbine pipes are solid (a ray from over the water stops ${toi} m in)`);
  }
};

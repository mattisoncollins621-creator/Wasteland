export default async ({ page2, check, SLACK }) => {
  // Swimming (D-061): walking off the end of the pier drops you in with a splash and you swim with your eyes above
  // the water; swimming into the pier's ladder climbs you out onto the planks; swimming in to the beach, you walk out.
  {
    const until = (fn, ms) => page2.waitForFunction(fn, null, { timeout: ms * SLACK }).then(() => true, () => false);
    await page2.evaluate(async () => {
      await __wl.go('town', { pos: [-6, 0, 24 + 15.2], yaw: Math.PI }); await new Promise((r) => setTimeout(r, 1200));
      const a = __wl.area; a.splashCount = 0; const s0 = a.splash; a.splash = (...x) => { a.splashCount++; s0(...x); };
    });
    await page2.keyboard.down('KeyW'); const inWater = await until(() => __wl.player.swimming, 15000); await page2.keyboard.up('KeyW');
    await page2.waitForTimeout(1500);
    const a = await page2.evaluate(() => {
      const P = __wl.player, c = __wl.camera.position, s = __wl.area.water.surface(c.x, c.z);
      return { splashes: __wl.area.splashCount, eyesAbove: +(c.y - s).toFixed(2), feet: +P.feet()[1].toFixed(2) };
    });
    await page2.evaluate(() => { const P = __wl.player; P.pos.x = -3.0; P.pos.z = 24 + 14.5; P.yaw = Math.PI / 2; });
    // (Swum into, the ladder is taken hold of; forward held climbs it and takes you over its top: D-110.)
    await page2.keyboard.down('KeyW'); const climbed = await until(() => !__wl.player.swimming && !__wl.player.vaulting && !__wl.player.ladder && __wl.player.grounded, 30000); await page2.keyboard.up('KeyW');
    const b = await page2.evaluate(() => { const f = __wl.player.feet(); return { onPier: Math.abs(f[1]) < 0.15 && f[0] > -8 && f[0] < -4, at: f.map((v) => +v.toFixed(2)) }; });
    // (Off the beach where it is over your head: the solid slope runs out to 24 + 18.2 since D-066.)
    await page2.evaluate(async () => { await __wl.go('town', { pos: [-40, 0, 24 + 20], yaw: 0 }); await new Promise((r) => setTimeout(r, 1500)); });
    const swimsOff = await page2.evaluate(() => __wl.player.swimming);
    await page2.keyboard.down('KeyW'); const walked = await until(() => !__wl.player.swimming && __wl.player.feet()[2] < 24 + 8.6, 60000); await page2.keyboard.up('KeyW');
    const c = await page2.evaluate(() => { const f = __wl.player.feet(); return { beach: f.map((v) => +v.toFixed(2)) }; });
    const r = { inWater, ...a, climbed, ...b, swimsOff, walked, ...c };
    check(inWater && r.splashes >= 1 && r.eyesAbove > 0.02 && r.eyesAbove < 0.4 && climbed && r.onPier && swimsOff && walked && r.beach[1] > -1.7 && r.beach[2] <= 24 + 8.6 /* (rounded to the centimetre; `walked` is the exact test) */,
      `off the end of the pier with a splash, swimming with your eyes above the water, out by the ladder, and walking out onto the beach (${JSON.stringify(r)})`);
  }
};

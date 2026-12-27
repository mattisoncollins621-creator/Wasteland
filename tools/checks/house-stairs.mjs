export default async ({ page2, check }) => {
  // The house stairs (Dec 16, Matt couldn't get round onto them): walk into the landing at their foot, turn and climb.
  {
    const wait = (ms) => page2.waitForTimeout(ms);
    await page2.evaluate(() => __wl.go('house-0').then(() => __wl.area.populate(0))); await wait(1500);
    // From the room, along the front of the house into the landing at the stairs' foot, then turn and climb.
    const side = await page2.evaluate(() => { const P = __wl.player; P.pos.set(1.6, 0.9, 2.6); P.yaw = -Math.PI / 2; P.pitch = 0; return true; });
    // (Walk until level with the landing, not for a fixed time: on slow headless frames a fixed 550 ms fell short.)
    await page2.keyboard.down('KeyW');
    await page2.waitForFunction(() => __wl.player.pos.x > 3.42, null, { timeout: 6000 }).catch(() => {});   // against the wall: 3.48
    await page2.evaluate(() => { __wl.player.yaw = 0; });
    const up = await page2.waitForFunction(() => __wl.player.feet()[1] > 2.6, null, { timeout: 12000 }).then(() => true, () => false);
    await page2.keyboard.up('KeyW');
    const landing = await page2.evaluate(() => { const W = __wl.area.world, R = __wl.RAPIER;
      const hit = W.intersectionWithShape({ x: 3.25, y: 1.0, z: 2.75 }, { x: 0, y: 0, z: 0, w: 1 }, new R.Capsule(0.5, 0.3), undefined, undefined, __wl.player.collider);
      return !hit; });
    const where = await page2.evaluate(() => { const P = __wl.player; return { at: [P.pos.x, P.pos.y, P.pos.z].map((v) => +v.toFixed(2)), area: __wl.area.id, enabled: P.enabled, safe: P.safe, gone: !!P.gone, sitting: !!P.sitting, menu: __wl.hud.menuOpen(), keys: [...P.keys] }; });
    check(side && up && landing, `in the house you can walk round onto the stairs from the landing at their foot and climb them (up: ${up}, room at the foot: ${landing}, ${JSON.stringify(where)})`);
  }
};

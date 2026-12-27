export default async ({ page2, check }) => {
  // Swinging (D-060): the town's signs, banners and lanterns hang live and sway in the wind; walking into the Cult's
  // banner swings it; the pub's bulbs swing on their cords when knocked.
  {
    const r0 = await page2.evaluate(async () => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      await __wl.go('town'); await wait(3000);
      const S = __wl.area.swingers, names = S.map((s) => s.obj.name), moving = S.filter((s) => s.a.some((v) => Math.abs(v) > 0.002)).length;
      const banner = S.find((s) => s.obj.name === 'banner_hang'), before = Math.abs(banner.w[0]) + Math.abs(banner.a[0]);
      return { S: S.length, names, moving, before, c: [banner.center.x, banner.center.z] };
    });
    // Walk into the banner: start 1.4 m away (across the square from its post), facing it, and hold W.
    const [cx, cz] = r0.c, sx = cx + 1.4, sz = cz + 0.5, yaw = Math.atan2(-(cx - sx), -(cz - sz));
    await page2.evaluate(([p, y]) => __wl.go('town', { pos: p, yaw: y }), [[sx, 0, sz], yaw]); await page2.waitForTimeout(1500);
    await page2.evaluate(() => { const b = __wl.area.swingers.find((s) => s.obj.name === 'banner_hang'); b.cool = 0; b.hit = 0; const u = b.update.bind(b); b.kick0 = b.kick; b.kick = (...a) => { b.hit++; b.kick0(...a); }; });
    await page2.keyboard.down('KeyW'); await page2.waitForTimeout(900); await page2.keyboard.up('KeyW');
    const r = await page2.evaluate(async (r0) => {
      const wait = (ms) => new Promise((res) => setTimeout(res, ms));
      const kicked = __wl.area.swingers.find((s) => s.obj.name === 'banner_hang').hit > 0;
      const S = { length: r0.S }, names = r0.names, moving = r0.moving, before = r0.before;
      await __wl.go('pub'); await wait(1500);
      const bulbs = __wl.area.swingers.filter((s) => s.obj.name === 'bulb_hang'); bulbs[0].kick(2, 0); await wait(400);
      const light = bulbs[0].obj.children.find((o) => o.isPointLight), lw = light.getWorldPosition(new __wl.THREE.Vector3());
      return { count: S.length, kinds: [...new Set(names)], moving, kicked, before: +before.toFixed(3), bulbs: bulbs.length, bulbSwings: Math.abs(bulbs[0].a[0]) + Math.abs(bulbs[0].a[1]) > 0.01, lightMoves: Math.abs(lw.x - bulbs[0].obj.position.x) + Math.abs(lw.z - bulbs[0].obj.position.z) > 0.005 };
    }, r0);
    check(r.count >= 8 && r.kinds.includes('sign_hang') && r.kinds.includes('banner_hang') && r.kinds.includes('lantern_hang') && r.moving >= 4 && r.kicked && r.bulbs === 3 && r.bulbSwings && r.lightMoves,
      `signs, banners and lanterns sway in the wind and swing when walked into; the pub's bulbs swing with their light (${JSON.stringify(r)})`);
  }
};

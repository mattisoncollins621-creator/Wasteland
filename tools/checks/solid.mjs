export default async ({ page2, check }) => {
  // The solid rule (D-064; Matt, Dec 16: "anything that you couldn't just walk through in real life is unable to be
  // walked through in the game"): in every place, nothing that is drawn and stands still has room for the player's
  // body inside it (src/solidcheck.js). And a house's porch: the step is a real step up to the door, and from the
  // side the deck stops you.
  {
    const found = await page2.evaluate(async () => {
      const out = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms));
      for (const id of ['town', 'pub', 'store', 'house-0']) {
        await __wl.go(id); __wl.area.populate(0); await wait(500);
        out[id] = (await __wl.solid()).map((f) => `${f.name} at (${f.where}), ${f.points} points, for one (${f.at})`);
      }
      return out;
    });
    const bad = Object.entries(found).flatMap(([id, list]) => list.map((t) => `${id}: ${t}`));
    check(bad.length === 0, `nothing that is drawn can be walked through, in the town, the pub, the store and the house${bad.length ? ' (' + bad.length + ' things: ' + bad.slice(0, 6).join(' | ') + ')' : ''}`);
    const at = (pos, yaw) => page2.evaluate(async ([pos, yaw]) => { await __wl.go('town', { pos: [pos[0], 0, pos[1]], yaw }); __wl.area.populate(0); await new Promise((r) => setTimeout(r, 1200)); return __wl.area.porches[0]; }, [pos, yaw]);
    const feet = () => page2.evaluate(() => ({ feet: __wl.player.feet().map((v) => +v.toFixed(2)), prompt: document.getElementById('prompt').style.display !== 'none' ? document.getElementById('prompt').textContent : '' }));
    const po = await page2.evaluate(async () => { await __wl.go('town'); return __wl.area.porches[0]; });
    await at(po.foot, po.yaw);
    await page2.keyboard.down('KeyW'); await page2.waitForTimeout(1500); await page2.keyboard.up('KeyW'); await page2.waitForTimeout(300);
    const up = await feet();
    await at(po.beside, po.besideYaw);
    const b0 = await feet();
    await page2.keyboard.down('KeyW'); await page2.waitForTimeout(1200); await page2.keyboard.up('KeyW'); await page2.waitForTimeout(300);
    const b1 = await feet(), moved = Math.hypot(b1.feet[0] - b0.feet[0], b1.feet[2] - b0.feet[2]);
    check(Math.abs(up.feet[1] - po.deck) < 0.06 && /Enter the house|^Locked/.test(up.prompt) && b1.feet[1] < 0.1 && moved > 0.2 && moved < 0.75,
      `a porch is solid: walking at its step takes you up onto the deck by the door, and walking at its side stops at the deck (${JSON.stringify({ onDeck: up.feet[1], prompt: up.prompt.slice(0, 30), besideY: b1.feet[1], moved: +moved.toFixed(2) })})`);
  }
};

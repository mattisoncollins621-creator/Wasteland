export default async ({ page2, check }) => {
  // The character sheet (D-063): the same rules for everyone; a tap of E takes a mug into the pack and holding E picks
  // one up in your hands; the mug stays gone after leaving and coming back; dropped, it is back in the world (and
  // stays); Tab shows the pack; carrying too much stops running; the sheet is in the save.
  {
    const rules = await page2.evaluate(() => {
      const C = __wl.Character, P = __wl.player, s = new C(), t = new C({ attributes: { strength: 8 } });
      const hurtLeg = new C(); hurtLeg.hurt(30, 'leftLeg'); hurtLeg.hurt(30, 'leftLeg');
      const npcSheets = __wl.area.npcs.every((n) => n.sheet && n.sheet.maxHealth > 0);
      return { health: s.maxHealth, carry: s.carryLimit, strong: t.carryLimit, skill: s.skills.speech, player: P.sheet.carryLimit,
        legHurt: hurtLeg.isHurt('leftLeg'), slower: +hurtLeg.moveFactor.toFixed(2), npcSheets };
    });
    check(rules.health === 100 && rules.carry === 200 && rules.strong === 230 && rules.skill === 15 && rules.player === 205 /* Strength 4 from the creator, plus the satchel */ && rules.legHurt && rules.slower < 0.8 && rules.npcSheets,
      `one character sheet for everyone: 100 health, 200 lb at 5 Strength, skills from their attribute, a hurt leg slows you (${JSON.stringify(rules)})`);
    const m = await page2.evaluate(async () => {
      await __wl.go('pub'); __wl.area.populate(0); await new Promise((r) => setTimeout(r, 1200));
      const onTables = () => __wl.area.dynamics.filter((x) => x.id.startsWith('mug-') && x.body.translation().y > 0.6 && x.body.translation().y < 1.5);
      // Stand where the mug can be looked at: chairs are solid (D-064), and a place 1.2 m from one mug may be a chair's,
      // or have a chair's back between your eyes and the mug (it depends on your height and on where the mug settled).
      // So each mug is tried from a few sides.
      for (const d of onTables().reverse().map((x) => ({ id: x.id, t: { ...x.body.translation() } }))) {     // going there rebuilds the pub: keep ids and places, not bodies
        const t = d.t;
        for (const [ox, oz] of [[0, 1.2], [0, -1.2], [1.2, 0], [-1.2, 0]]) {
          await __wl.go('pub', { pos: [t.x + ox, 0, t.z + oz], yaw: 0 }); __wl.area.populate(0); await new Promise((r) => setTimeout(r, 1500));
          const c = __wl.camera.position; __wl.player.pitch = -Math.atan2(c.y - t.y, Math.hypot(c.x - t.x, c.z - t.z));
          __wl.player.yaw = Math.atan2(c.x - t.x, c.z - t.z);
          await new Promise((r) => setTimeout(r, 300));
          if (__wl.player.lookAtLoose()?.id === d.id) return { id: d.id, looking: d.id };
        }
      }
      return { id: null };
    });
    await page2.keyboard.down('KeyE'); await page2.waitForTimeout(60); await page2.keyboard.up('KeyE'); await page2.waitForTimeout(300);
    const a = await page2.evaluate((id) => ({ took: __wl.player.sheet.count('mug'), gone: !__wl.area.dynamics.some((d) => d.id === id) }), m.id);
    const hold = await page2.evaluate(async () => {
      const mugs = __wl.area.dynamics.filter((x) => x.id.startsWith('mug-') && x.body.translation().y > 0.6 && x.body.translation().y < 1.5);
      for (const d of mugs.map((x) => ({ id: x.id, t: { ...x.body.translation() } }))) {
        const t = d.t;
        for (const [ox, oz] of [[0, 1.2], [0, -1.2], [1.2, 0], [-1.2, 0]]) {
          await __wl.go('pub', { pos: [t.x + ox, 0, t.z + oz], yaw: 0 }); __wl.area.populate(0); await new Promise((r) => setTimeout(r, 1500));
          const c = __wl.camera.position; __wl.player.pitch = -Math.atan2(c.y - t.y, Math.hypot(c.x - t.x, c.z - t.z));
          __wl.player.yaw = Math.atan2(c.x - t.x, c.z - t.z); await new Promise((r) => setTimeout(r, 300));
          if (__wl.player.lookAtLoose()?.id === d.id) return { looking: d.id };
        }
      }
      return { looking: null };
    });
    // (E is held until the mug is in your hands, as a person holds it, and no longer than four seconds: the game
    // counts 0.35 s of holding, and on this machine a slow frame once made that longer than the 0.7 s this used to
    // hold for, so that the key came up first and the hold was taken for a tap. D-093.)
    await page2.keyboard.down('KeyE'); await page2.waitForFunction(() => !!__wl.player.held, null, { timeout: 4000 }).catch(() => {}); await page2.keyboard.up('KeyE'); await page2.waitForTimeout(200);
    const b = await page2.evaluate(async (id) => {
      const P = __wl.player, inHands = !!P.held; P.putDown(); await new Promise((r) => setTimeout(r, 600));
      __wl.doSave('test'); await __wl.go('town'); await new Promise((r) => setTimeout(r, 800)); await __wl.go('pub'); await new Promise((r) => setTimeout(r, 800));
      const stillGone = !__wl.area.dynamics.some((d) => d.id === id);
      const dropped = P.dropFromPack('mug'); await new Promise((r) => setTimeout(r, 800));
      const back = __wl.area.dynamics.filter((d) => d.dropped === 'mug').length;
      __wl.doSave('test'); await __wl.go('town'); await new Promise((r) => setTimeout(r, 800)); await __wl.go('pub'); await new Promise((r) => setTimeout(r, 800));
      const stays = __wl.area.dynamics.filter((d) => d.dropped === 'mug').length;
      return { inHands, stillGone, dropped, back, stays, count: P.sheet.count('mug') };
    }, m.id);
    await page2.keyboard.press('Tab'); await page2.waitForTimeout(300);
    // (The Pack opens at its Weapons, D-141: Bandages are two pages on.)
    const tab = await page2.evaluate(() => { const open = __wl.pack.open; document.querySelector('#packbody [data-sect="food"]')?.click(); return { open, shows: document.getElementById('packbody').textContent.includes('Bandage') }; });
    await page2.keyboard.press('Tab'); await page2.waitForTimeout(200);
    const shut = await page2.evaluate(() => !__wl.pack.open);
    await page2.evaluate(() => { __wl.player.sheet.add('jug', 100); });
    await page2.keyboard.down('ShiftLeft'); await page2.keyboard.down('KeyW'); await page2.waitForTimeout(500);
    const heavy = await page2.evaluate(() => ({ over: __wl.player.sheet.overloaded, running: __wl.player.running, f: +__wl.player.sheet.moveFactor.toFixed(2) }));
    await page2.keyboard.up('KeyW'); await page2.keyboard.up('ShiftLeft');
    const saved = await page2.evaluate(() => { __wl.player.sheet.remove('jug', 100); __wl.doSave('test'); return __wl.save.character?.pack?.bandage === 2 && __wl.save.character.attributes.wits === 6; });
    const r = { ...m, ...a, hold: hold.looking, ...b, tab, shut, heavy, saved };
    check(m.looking === m.id && hold.looking && a.took === 1 && a.gone && b.inHands && b.stillGone && b.dropped && b.back === 1 && b.stays === 1 && b.count === 0 && tab.open && tab.shows && shut && heavy.over && !heavy.running && heavy.f < 0.85 && saved,
      `tap E takes a mug into the pack, hold E picks one up; taken stays gone and dropped stays put; Tab shows the pack; too much weight stops running; the sheet is saved (${JSON.stringify(r)})`);
  }
};

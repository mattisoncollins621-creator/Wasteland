export const opts = { first: true };
export default async ({ context, page, url, check, fs, shot, shots, odds, onClock, watch }) => {
  // (The browser knows nothing of the game yet. It opens it, leaves, and opens it again: two visits.)
  await page.goto(url); await page.waitForFunction(() => window.__wl, null, { timeout: 90000 });
  // A new game opens the character creator (D-065; the new Jonah and Wren, D-130). It is used here as a player would: a woman
  // of 1.75 m, another haircut and skin, her face shaped a little and scarred, a tattoo, other clothes, and the attribute
  // points spent, one attribute lowered for another.
  await page.boot(() => page.reload(), () => window.__wl && __wl.creator.isOpen);
  {
    // (First of all, who you were: six to choose from, each shown in what they came home in. D-161.)
    const bgs = await page.evaluate(() => { const c = __wl.creator, L = [...document.querySelectorAll('#cpanel [data-bg]')]; return { ids: L.map((b) => b.dataset.bg).join(), head: document.querySelector('#cpanel h1').textContent, done: !!document.getElementById('cDone') }; });
    await page.click('#cpanel [data-bg="trapper"]'); await page.click('[data-act="bgBack"]'); await page.click('#cpanel [data-bg="gambler"]');
    const blocked = await page.evaluate(() => document.getElementById('cDone').disabled);
    await page.click('button[data-choose="set"][data-v="m"]');
    await page.click('button[data-choose="set"][data-v="f"]');
    const was = await page.evaluate(() => { const l = __wl.creator.state.look; return { hair: l.hairStyle, top: l.top, bottom: l.bottom }; });
    for (const b of ['button[data-step="hairStyle"][data-d="1"]', 'button[data-step="top"][data-d="1"]', 'button[data-step="bottom"][data-d="-1"]', 'button[data-skin="6"]', 'button[data-hair="black"]', 'button[data-choose="scar:cheek"][data-v="l"]']) await page.click(b);
    await page.evaluate(() => { delete __wl.creator.state.look.marks.handR; }); await page.click('button[data-step="mark:handR"][data-d="1"]');
    await page.click('button[data-choose="build"][data-v="heavy"]');
    await page.evaluate(() => { const r = document.querySelector('input[data-range="height"]'); r.value = 7; r.dispatchEvent(new Event('input', { bubbles: true })); r.dispatchEvent(new Event('change', { bubbles: true })); });
    await page.evaluate(() => { const r = document.querySelector('input[data-morph="2"]'); r.value = 0.6; r.dispatchEvent(new Event('input', { bubbles: true })); });
    // (The whole name is fixed, D-108: it follows the body, Jonah for a man and Wren for a woman; nothing is typed.)
    const whole = await page.evaluate(() => ({ label: [...document.querySelectorAll('#cpanel h3')].slice(0, 2).map((h) => h.textContent).join(), shown: document.getElementById('cFull').textContent, box: !!document.getElementById('cName') }));
    const stillBlocked = await page.evaluate(() => document.getElementById('cDone').disabled);
    await page.click('button[data-attr="strength"][data-d="-1"]');
    for (const a of ['agility', 'agility', 'wits', 'charm', 'charm', 'endurance']) await page.click(`button[data-attr="${a}"][data-d="1"]`);
    const full = await page.evaluate(() => [...document.querySelectorAll('button[data-attr][data-d="1"]')].every((b) => b.disabled));
    const preview = await page.evaluate(() => { const p = __wl.creator.state.person; let draws = 0; p.obj.traverse((o) => { if (o.isMesh) draws++; }); return { head: p.head, set: p.set, draws, morph: +p.headMesh.morphTargetInfluences[2].toFixed(2) }; });
    await page.click('#cDone');
    await page.waitForTimeout(1500);
    const made = await page.evaluate(() => ({ open: __wl.creator.isOpen, name: __wl.player.sheet.name, a: __wl.player.sheet.attributes, look: __wl.save.look, eye: +__wl.player.eye.toFixed(3), bodyEye: +__wl.body.eyeHeight.toFixed(3),
      stored: JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => localStorage.getItem(k).includes('"look"')) || '{}')).look?.set }));
    const a = made.a, home = await page.evaluate(() => { const s = __wl.player.sheet; return { bg: s.background, money: s.money, speech: s.skills.speech, barter: s.skills.barter, guns: s.skills.guns, deck: s.count('card_deck'), hat: s.gear.hat, perks: __wl.waiting(s, 'speech') }; });
    check(bgs.ids === 'deckhand,guard,salvager,medic,trapper,gambler' && bgs.head === 'Where Have You Been?' && !bgs.done && home.bg === 'gambler' && home.money === 60 && home.speech >= 20 && home.barter >= 20 && home.guns < 20 && home.deck === 1 && home.hat === 'flat_cap' && home.perks === 1, `a new game asks first who you were, and you come home with it (${JSON.stringify({ bgs, home })})`);
    check(blocked && stillBlocked && full && !made.open && made.name === 'Wren' && whole.label === 'Gambler,Name' && whole.shown === 'Wren Marlowe' && !whole.box && a.strength === 4 && a.agility === 7 && a.wits === 6 && a.charm === 7 && a.endurance === 6
      && made.look.set === 'f' && made.look.height === 7 && made.look.build === 'heavy' && Math.abs(made.look.face[2] - 0.6) < 0.01 && preview.morph === 0.6
      && made.look.base && made.look.outfit === 'wren' && preview.head === 'wren' && preview.draws === 2 && made.look.hairStyle !== was.hair && made.look.top !== was.top && made.look.bottom !== was.bottom
      && made.look.skin === 6 && made.look.hair === 'black' && made.look.scars.cheek === 'l' && !!made.look.marks.handR && Math.abs(made.eye + 0.9 - made.bodyEye) < 0.002 && made.bodyEye > 1.75 * 0.9 && made.bodyEye < 1.75 * 0.96 && made.stored === 'f',
    `a new game opens the character creator: the name follows the body, with nothing to type (a woman: "${whole.shown}"), all points are needed, lowering one attribute frees a point, and the look, sheet and eye height are kept (${JSON.stringify({ blocked, stillBlocked, full, preview, ...made, look: { ...made.look, face: undefined } })})`);
  }
  check((await page.textContent('#savebox')).includes('No save yet'), 'first visit reports no save');
  // Graphics presets (D-050): a new save starts on the Chromebook settings, and the menu switches both ways.
  const pre = await page.evaluate(() => {
    const sel = document.getElementById('setPreset'), s = __wl.settings, fire = (el) => el.dispatchEvent(new Event('change'));
    const out = { first: sel.value, now: [s.resolution, s.shadows, s.fps].join(',') };
    sel.value = 'stronger'; fire(sel); out.strong = [s.resolution, s.shadows, s.fps].join(',');
    const sh = document.getElementById('setShadows'); sh.value = '0'; fire(sh); out.custom = sel.value;
    sel.value = 'chromebook'; fire(sel); out.back = [s.resolution, s.shadows, s.fps].join(',') + ' ' + sel.value;
    return out;
  });
  check(pre.first === 'chromebook' && pre.now === '0.75,false,30' && pre.strong === '1,true,0' && pre.custom === 'custom' && pre.back === '0.75,false,30 chromebook',
    `graphics presets: a new save starts on Chromebook (75%, shadows off, steady 30) and the menu switches both ways (${JSON.stringify(pre)})`);
  let s = await page.evaluate(() => ({ area: __wl.area.id, npcs: __wl.area.npcs.filter((n) => !n.gunman).length, drifter: __wl.area.npcs.filter((n) => n.gunman).length, dyn: __wl.area.dynamics.length, spots: __wl.area.spots.length, nav: Math.round(__wl.area.navMs) }));
  // (At 9:00 Lottie is behind her bar and Amos behind his counter, so 48 of the 50 are out in the town.)
  // (The drifter at his camp, D-080, is one more body and not one of the town's fifty.)
  check(s.area === 'town' && s.npcs === 48 && s.drifter === 1, `town loads with 50 characters, 48 of them on the street at 9:00, and the drifter at his camp (${JSON.stringify(s)})`);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(4000);
  await shot('town-start');

  // Standards check from the plan: no more than three people idle within a few metres of each other.
  const cluster = await page.evaluate(() => {
    const idle = __wl.area.npcs.filter((n) => n.state === 'act' && n.spot?.type === 'stand');
    let worst = 0;
    for (const a of idle) worst = Math.max(worst, idle.filter((b) => a.obj.position.distanceTo(b.obj.position) < 3).length);
    return worst;
  });
  check(cluster <= 3, `no cluster of more than three idle people (largest group: ${cluster})`);

  // Physics: throw a crate, it must fall and come to rest on the ground.
  await page.keyboard.press('KeyK');
  await page.waitForTimeout(3500);
  const crate = await page.evaluate(() => { const d = __wl.area.dynamics.at(-1); const t = d.body.translation(); return { id: d.id, y: t.y }; });
  check(crate.id.startsWith('thrown') && crate.y < 1 && crate.y > 0, `thrown crate landed (${JSON.stringify(crate)})`);

  // Character controller: walk forward for two seconds, position must change and stay on the ground.
  const before = await page.evaluate(() => __wl.player.feet());
  await page.keyboard.down('KeyW'); await page.waitForTimeout(2000); await page.keyboard.up('KeyW');
  const after = await page.evaluate(() => __wl.player.feet());
  check(Math.hypot(after[0] - before[0], after[2] - before[2]) > 1 && Math.abs(after[1]) < 0.2, `player walks on the ground (${after.map((n) => n.toFixed(2))})`);

  // Door: load the interior, check both floors are connected for navigation.
  // Every spot people stand, sit or work at must be reachable on its own floor (not on a counter or a table top).
  const offFloor = await page.evaluate(() => __wl.area.spots.filter((s) => s.type !== 'sleep' && Math.abs(s.approach.y - s.seat.y) > 0.3).length);
  check(offFloor === 0, `every town spot is reachable on its own floor (${offFloor} are not)`);

  await page.evaluate(() => __wl.go('pub'));
  await page.waitForFunction(() => __wl.area.id === 'pub');
  await page.waitForTimeout(3000);
  s = await page.evaluate(() => {
    const a = __wl.area;
    const from = a.onNav(2, 0, 3.6), to = a.onNav(-1.5, 3.2, 0);
    const path = a.query.computePath(from, to);
    const end = path.path?.at(-1);
    return { area: a.id, npcs: a.npcs.length, dyn: a.dynamics.length, upstairs: !!end && Math.abs(end.y - 3.2) < 0.4, nav: Math.round(a.navMs) };
  });
  check(s.area === 'pub' && s.npcs >= 1, `pub interior loads at the door, Lottie in it at 9:00 (${JSON.stringify(s)})`);
  const pubOff = await page.evaluate(() => __wl.area.spots.filter((s) => s.type !== 'sleep' && Math.abs(s.approach.y - s.seat.y) > 0.3).map((s) => s.type + '@' + [s.seat.x, s.seat.z].join(',')));
  check(pubOff.length === 0, `every pub spot is reachable on its own floor (${pubOff.join(' ') || 'all are'})`);
  check(s.upstairs, 'navigation connects the ground floor to the upper floor by the stairs');
  await shot('pub-door');

  // Stairs: the player walks up them with the character controller.
  await page.evaluate(() => { const p = __wl.player; p.pos.set(-5.2, 0.9, 4.3); p.yaw = 0; p.pitch = -0.3; });
  // People are solid and use the same stairs, so if someone blocks the way, step back and try again.
  for (let attempt = 0; attempt < 3; attempt++) {
    await page.keyboard.down('KeyW');
    // (Up means on the upper floor, 3.2 m, not on the tread below it: the key used to come up as the feet passed
    // 2.9 m, which left them on that tread at 2.90 to 3.03 m, and once at exactly 2.90. D-093.)
    const up = await page.waitForFunction(() => __wl.player.feet()[1] > 3.1, null, { timeout: 15000 }).then(() => true, () => false);
    await page.keyboard.up('KeyW');
    if (up) break;
    await page.evaluate(() => { const p = __wl.player; p.pos.set(-5.2, 0.9, 4.3); p.yaw = 0; });
    await page.waitForTimeout(3000);
  }
  const up = await page.evaluate(() => __wl.player.feet());
  // (Read again once the key is up, the feet may have settled a hair under the 3.1 m they were seen to pass: one run
  // read 3.098 m and failed, D-096. The tread below is at 2.90 to 3.03 m, so over 3.05 m is still the upper floor.)
  check(up[1] > 3.05, `player climbs the stairs to the upper floor (height ${up[1].toFixed(2)} m)`);
  await shot('pub-upstairs');

  // The same stairs at Chromebook-sized steps (D-091; tools/stairs-check.js): up and down again, each in a few
  // seconds of the game and never stopped for long on the way. (The build before D-090 never got up them like this.)
  {
    const r = await page.evaluate(fs.readFileSync(new URL('../stairs-check.js', import.meta.url), 'utf8'));
    const ok = (g) => g && g.done && g.secs < 5 && g.stall < 0.8;
    check(ok(r.up) && ok(r.down) && r.up.step < 0.05, `at Chromebook-sized steps (${r.up?.step} s of the game a frame) the player walks up the pub stairs in ${r.up?.secs} s and down in ${r.down?.secs} s, never stopped for more than ${Math.max(r.up?.stall ?? 9, r.down?.stall ?? 9)} s (${JSON.stringify(r)})`);
  }

  // Save, close the page, open a new one: the save must come back.
  await page.evaluate(() => __wl.doSave('test'));
  const saved = await page.evaluate(() => __wl.player.feet());
  // (D-095: the count of visits is the device's now, kept apart from any save and written when a page is left,
  // so the page that was emptied and loaded again at the top of this test was already a visit. What is asked
  // is that the next page is one visit more.)
  const visitWas = await page.evaluate(() => __wl.save.launches);
  await page.close();
  const page2 = onClock(await context.newPage()); watch(page2);
  await page2.boot(() => page2.goto(url), () => window.__wl && !document.getElementById('menu').classList.contains('hidden')); await odds(page2);
  const box = await page2.textContent('#savebox');
  // The creator from the menu (test scene): it opens with the saved look and name, and Cancel changes nothing.
  {
    const r = await page2.evaluate(async () => {
      const before = JSON.stringify(__wl.save.look);
      document.getElementById('btnCreator').click(); await new Promise((res) => setTimeout(res, 600));
      const o = { open: __wl.creator.isOpen, name: document.getElementById('cFull').textContent, head: __wl.creator.state.look.hairStyle };
      document.querySelector('button[data-step="hairStyle"][data-d="1"]').click();
      document.querySelector('button[data-act="cancel"]').click(); await new Promise((res) => setTimeout(res, 300));
      return { ...o, closed: !__wl.creator.isOpen, menu: !document.getElementById('menu').classList.contains('hidden'), same: JSON.stringify(__wl.save.look) === before, savedHead: __wl.save.look.hairStyle };
    });
    check(r.open && r.name === 'Wren Marlowe' && r.head === r.savedHead && r.closed && r.menu && r.same, `the creator opens from the menu with your look and name, and Cancel changes nothing (${JSON.stringify(r)})`);
  }
  // Bare hands take the colour of the face above them (D-065): the farmhand's forearms under a dark face and a fair one.
  {
    const r = await page2.evaluate(() => {
      const make = (head, skin = 0) => __wl.people.makePerson(__wl.people.validLook({ set: 'm', outfit: 'farmer', head, skin }));
      const lum = (p) => { const c = p.skinColour; return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b; };
      const dark = make('curly'), fair = make('elder'), darker = make('elder', -3), hasMask = !!dark.body.material.userData.own;
      return { hasMask, dark: +lum(dark).toFixed(3), fair: +lum(fair).toFixed(3), darker: +lum(darker).toFixed(3), gloved: !__wl.people.makePerson(__wl.people.validLook({ set: 'm', outfit: 'mechanic', head: 'curly' })).body.material.userData.own };
    });
    check(r.hasMask && r.dark < r.fair * 0.8 && r.darker < r.fair && r.gloved, `bare hands are coloured to match the face (forearm colour under a dark face ${r.dark}, a fair one ${r.fair}, a darker shade ${r.darker}; gloved outfits untouched: ${r.gloved})`);
  }
  const back = await page2.evaluate(() => ({ area: __wl.area.id, feet: __wl.player.feet(), visit: __wl.save.launches, townBodies: __wl.save.bodies.town?.some((b) => b.thrown) }));
  check(box.includes(`visit ${visitWas + 1}`) && /Save found/.test(box) && back.area === 'pub', `save survives closing the page (visit ${back.visit} after visit ${visitWas}, in ${back.area})`);
  check(Math.hypot(back.feet[0] - saved[0], back.feet[1] - saved[1], back.feet[2] - saved[2]) < 0.3, 'player is back where they stopped');
  check(back.townBodies === true, 'the crate thrown in town is still in the save');
  if (shots) await page2.screenshot({ path: '/tmp/shots/reload-menu.jpg', type: 'jpeg', quality: 80 });
  // Every other check starts from here (tools/smoke-test.mjs): as saved in the pub, and as saved out in the town.
  const pub = await context.storageState();
  await page2.evaluate(async () => { await __wl.go('town'); __wl.hud.menu(false); await __T.wait(1500); __wl.doSave('test'); });
  const town = await context.storageState();
  return { pub, town };
};

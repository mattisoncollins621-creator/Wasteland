export default async ({ page2, check, browser }) => {
  // Full screen (D-124), with the keyboard's own keys: chosen in the menu, Esc lent to the game, left the browser's way, asked for again.
  {
    const now = () => page2.evaluate(() => ({ on: __wl.full.on, esc: __wl.full.esc, want: __wl.save.settings.full, list: document.getElementById('setFull').value, book: __wl.book.open, page: __wl.book.is('settings'),
      kept: Object.values(localStorage).some((v) => /"full":true/.test(v)), row: !document.getElementById('rowFull').classList.contains('hidden') }));
    const until = (f) => page2.waitForFunction(f, null, { timeout: 20000 }).catch(() => {});
    await page2.evaluate(() => { __wl.hud.menu(false); __wl.book.show('settings'); }); const before = await now();
    await page2.selectOption('#setFull', 'on'); await until(() => __wl.full.on && __wl.full.esc); const chosen = await now();
    await page2.keyboard.press('KeyM'); await until(() => !__wl.book.open); const play = await now();
    await page2.keyboard.press('Escape'); await until(() => __wl.book.open); const esc = await now();
    await page2.keyboard.press('Escape'); await until(() => !__wl.book.open); const shut = await now();
    await page2.evaluate(() => document.exitFullscreen()); await until(() => !__wl.save.settings.full); const left = await now();
    // (Wanted but not granted, as after a reload: the next key brings it.)
    await page2.evaluate(() => { __wl.save.settings.full = true; }); await page2.keyboard.press('ShiftLeft'); await until(() => __wl.full.on); const again = await now();
    await page2.evaluate(() => __wl.book.show('settings')); await page2.selectOption('#setFull', 'off'); await until(() => !__wl.full.on); const off = await now();
    await page2.keyboard.press('KeyM'); await until(() => !__wl.book.open);
    check(before.row && !before.on && before.list === 'off' && chosen.on && chosen.esc && chosen.list === 'on' && chosen.kept && !play.book && play.on && esc.book && esc.page && esc.on && !shut.book && shut.on,
      'full screen: chosen under Settings and pause it happens at once and is kept with the device\'s settings; back in the game Esc opens Settings and pause and shuts it again, and the screen stays full');
    check(!left.on && !left.want && !left.kept && again.on && again.want && !off.on && !off.want && off.list === 'off',
      'full screen left the browser\'s way (Esc held down) puts the setting to Off; wanted but not granted yet, as after a reload, it comes at the next key; Off in the menu leaves it');
  }
};

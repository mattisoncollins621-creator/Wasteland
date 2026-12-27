export const opts = { real: true, bare: true };
export default async ({ browser, check, url }) => {
  // An old save (D-132, Matt's card of Dec 24): a browser that holds saves of an earlier build, an autosave and a
  // quicksave of version 5 with settings of its own, starts this one. None is played: a new game starts, saying why;
  // the settings are kept; the old saves are in the list, marked, and can only be deleted.
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 } });
    await ctx.addInitScript(() => { try {
      if (localStorage.getItem('wasteland.saves')) return;
      const game = { v: 5, playSeconds: 900, area: 'pub', player: { p: [2, 1, 2], yaw: 0, pitch: 0 }, bodies: {}, look: { base: true, set: 'f' }, character: { name: 'Wren', money: 7, pack: { bottle: 2 } }, clock: { day: 4, minutes: 600 }, memory: { knows: {} } };
      const meta = (id, kind, name, at) => ({ id, kind, name, at, v: 5, reason: null, who: 'Wren Marlowe', place: 'pub', day: 4, minutes: 600, played: 900 });
      localStorage.setItem('wasteland.save.auto-1', JSON.stringify(game)); localStorage.setItem('wasteland.save.quick', JSON.stringify(game));
      localStorage.setItem('wasteland.saves', JSON.stringify([meta('auto-1', 'auto', 'Autosave', Date.now() - 60000), meta('quick', 'quick', 'Quicksave', Date.now() - 90000)]));
      localStorage.setItem('wasteland.device', JSON.stringify({ v: 1, settings: { text: 'small', bob: false, characters: 25 }, launches: 6, lastBench: null, last: 'auto-1' }));
    } catch { /* the check will say so */ } });
    const pg = await ctx.newPage(); const errs = [];
    pg.on('pageerror', (e) => errs.push((e.stack || String(e))));
    await pg.goto(url.split('?')[0]);
    await pg.waitForFunction(() => window.__wl && __wl.creator.isOpen, null, { timeout: 120000 });
    const o = await pg.evaluate(async () => {
      const SV = __wl.saves, S = __wl.settings, note = document.getElementById('cOld')?.textContent || '';
      const read = await SV.restore('auto-1'), said = document.getElementById('toast').textContent;
      return { note, box: document.getElementById('savebox').textContent, area: __wl.area.id, look: __wl.save.look, money: __wl.player.sheet.money, day: __wl.clock.day, listed: SV.list().map((m) => m.id + ' ' + m.v).join(', '),
        text: S.text, bob: S.bob, characters: S.characters, visits: __wl.save.launches, read, said };
    });
    check(/earlier build/.test(o.note) && /earlier build/.test(o.box) && /Your settings are kept/.test(o.note) && o.area === 'town' && o.look === null && o.day === 1 && o.read === false && /earlier build/.test(o.said) && errs.length === 0,
      `saves from an earlier build are not played (D-132): the new game starts with the character creator, which says "${o.note}", and loading one says "${o.said}"${errs.length ? ' ' + errs[0] : ''}`);
    check(o.text === 'small' && o.bob === false && o.characters === 25 && o.visits === 7 && o.listed.split(', ').length === 2, `the settings and the count of visits are kept, and the old saves are still in the list (${o.listed}; text ${o.text}, visits ${o.visits})`);
    const g = await pg.evaluate(async () => {
      const W = __wl; W.creator.finish() || (W.creator.state.attrs.strength += 5, W.creator.finish()); await new Promise((r) => setTimeout(r, 1500));
      W.hud.menu(true); document.getElementById('btnSave').click(); await new Promise((r) => setTimeout(r, 200));
      const row = document.querySelector('.saverow[data-id="auto-1"]'), btns = [...row.querySelectorAll('button')].map((b) => b.textContent).join('|'), mark = row.textContent, head = document.getElementById('savesnow').textContent;
      row.querySelector('button').click(); row.querySelector('button').click(); await new Promise((r) => setTimeout(r, 100));
      return { btns, mark: /from an earlier build/.test(mark), head, left: W.saves.list().map((m) => m.id).join(',') };
    });
    check(g.btns === 'Delete' && g.mark && /earlier build/.test(g.head) && !/auto-1/.test(g.left), `on the Saves page an old save is marked and can only be deleted (${g.head})`);
    // A new game: asked for twice, starts with the character creator, and keeps every save.
    await pg.evaluate(() => { __wl.hud.menu(true); });
    const kept = await pg.evaluate(() => __wl.saves.list().length);
    // (Both clicks are the page's own, one straight after the other: the button asks again after four seconds.)
    const asks = await pg.evaluate(() => { const b = document.getElementById('btnReset'); b.click(); return b.textContent; });
    await pg.evaluate(() => { document.getElementById('btnReset').click(); }).catch(() => {});
    await pg.waitForFunction(() => window.__wl && __wl.creator.isOpen, null, { timeout: 120000 });
    const n = await pg.evaluate(() => ({ saves: __wl.saves.list().length, look: __wl.save.look, creator: __wl.creator.isOpen, note: !!document.getElementById('cOld'), box: document.getElementById('savebox').textContent }));
    check(/Click again/.test(asks) && n.saves === kept && n.look === null && n.creator && !n.note && /New game/.test(n.box),
      `a new game is asked for twice, starts with the character creator, and keeps every save (${n.saves} kept; the menu says "${n.box.slice(0, 60)}…")`);
    await ctx.close();
  }
};

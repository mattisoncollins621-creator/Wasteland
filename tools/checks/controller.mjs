export default async ({ page2, check, fs, os, nodePath }) => {
  // A controller (phase 2, build 1, D-106): every menu walked, the tabs, the game noticing, the keyboard, no jump. tools/controller-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../controller-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  controller check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-controller-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && !r.cleanup && r.stage === 'done', `the controller check ran to its end (${r.stage})`);
    const Wk = r.walk || {}, menus = Object.entries(Wk), bad = menus.filter(([, a]) => !a || a.n < 1 || a.unreachable.length || a.skipped.length);
    check(menus.length >= 14 && !bad.length,
      `walked the way a controller walks them, every menu has nothing out of reach and nothing jumped over going up or down: the handbook's eight pages, the settings with both folds open, waiting, the creator scrolled to its top, part way and its foot, and the sound test room (${menus.map(([k, a]) => `${k} ${a?.n}`).join(', ')})${bad.length ? '; wrong: ' + JSON.stringify(bad).slice(0, 600) : ''}`);
    const Tb = r.tabs || {};
    check(Tb.across === 'settings' && Tb.up === 'saves' && Tb.chose?.tab === 'saves' && Tb.chose.ring === 'saves' && Tb.next === 'map' && Tb.into && Tb.lastDown && Tb.scrolled > 0,
      `coming across from a page into the tabs lands on the open tab (${Tb.across}), not the one level with you; a tab chosen with A keeps the ring on the tabs, so up goes on to the next one (${Tb.chose?.ring}, then ${Tb.next}), and right goes back into the page; past the last thing on a long page, down scrolls it on (${Tb.scrolled} px)`);
    const Md = r.mode || {};
    check(/LB RB pages/.test(Md.foot || '') && Md.padPrompt === 'Faye: X talk' && /pX/.test(Md.padButton || '') && Md.help && Md.stays && Md.keyPrompt === 'Faye: E talk' && Md.body === false,
      `with a controller in use the prompts name its buttons ("${Md.padPrompt}", X in blue), the handbook's foot and the corner help say what the buttons do; the keyboard or the mouse used for real puts the keys back ("${Md.keyPrompt}")`);
    const Kb = r.keyboard || {};
    check(Kb.kb?.open && Kb.kb.start === 'Q' && !Kb.kb.walk?.unreachable?.length && !Kb.kb.walk?.skipped?.length && Kb.kb.typed === 'Ae' && Kb.kb.shut && Kb.kb.ringBack === 'saveName' && Kb.kb.bookStill
      && Kb.creator && !Kb.creator.box && /^(Jonah|Wren) Marlowe$/.test(Kb.creator.whole),
      `a name box chosen with a controller opens an on-screen keyboard: the D-pad moves across its keys, A types (a capital first), B rubs out, Menu finishes and the ring goes back to the box (a save named "${Kb.kb?.typed}"); the creator has nothing to type: the name follows the body ("${Kb.creator?.whole}")`);
    const Jp = r.jump || {};
    check(Jp.started && Jp.shut && Jp.held === 0 && Jp.again > 0.5 && Jp.spaceShut && Jp.spaceHeld === 0 && Jp.bookShut && Jp.bookHeld === 0,
      `the A that shuts a conversation does not jump while it is held (rose ${Jp.held} m), and let go and pressed again it jumps (${Jp.again} m); the same for Space shutting one (${Jp.spaceHeld} m) and A shutting the handbook (${Jp.bookHeld} m)`);
  }
};

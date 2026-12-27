export default async ({ page2, check, fs }) => {
  // How the hand holds each small thing (D-090). Played out in the page by tools/hold-check.js: with your own
  // hands, the smallest (the barkeep's) and the largest (the fisher's).
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../hold-check.js', import.meta.url), 'utf8'));
    const kinds = ['mug', 'jug', 'bowl', 'plate', 'candle', 'lantern', 'bottle'], hands = ['own', 'barkeep', 'fisher'];
    const byHandle = (h) => h.hold === 'handle' && h.through?.every(Boolean) && h.under && h.thumbOver && h.left < 0.1;
    const onHand = (h, pose) => h.hold === pose && h.under >= 3 && h.below;
    const good = (R) => !!R && kinds.every((k) => R[k]?.picked && R[k].inside?.length === 0) && byHandle(R.mug) && byHandle(R.jug) && onHand(R.bowl, 'cup') && onHand(R.plate, 'tray') && onHand(R.candle, 'tray')
      && R.lantern.hold === 'hook' && R.lantern.over && R.lantern.hooked && R.lantern.oneHand && R.bottle.hold === 'round';
    const wrong = hands.flatMap((t) => kinds.filter((k) => r[t]?.[k]?.inside?.length).map((k) => `${t}'s ${k}: ${r[t][k].inside}`));
    check(!r.error && hands.every((t) => good(r[t])) && r.barkeep.size < r.fisher.size * 0.9,
      `the hand holds each small thing as it is made to be held, and no finger is inside any of them, with hands of three sizes (${hands.map((t) => `${t} ${r[t]?.size}`).join(', ')}): a mug and a jug by the handle, the first two fingers through it (their ends at ${r.own?.mug?.tips} m from the mug's middle, inside its rod at ${r.own?.mug?.rod}), the other two under it and the thumb along the top; a bowl, a plate and a candle on the open hand; a lantern hung from the fist by its wire; a bottle round its body${r.error ? ' ' + r.error : ''}${wrong.length ? ' INSIDE ' + wrong.join('; ') : ''}`);
  }
};

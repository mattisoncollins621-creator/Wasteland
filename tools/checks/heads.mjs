export default async ({ page2, check }) => {
  // Heads (D-090): the sides and the crown of every library head are drawn from views of their own, and a dyed
  // head is dyed all over its hair and nowhere on its lower face.
  {
    const r = await page2.evaluate(() => __wl.hairReport());
    const lib = Object.entries(r).filter(([n]) => n !== 'fisher'), dyed = lib.filter(([, h]) => h.dye);
    check(lib.length >= 11 && lib.every(([, h]) => h.inOwnViews >= 400) && dyed.length >= 6 && dyed.every(([, h]) => h.dye.scalp >= 0.8 && h.dye.sides >= 0.4 && h.dye.lowerFace <= 0.08),
      `the ${lib.length} library heads have views of their own for the sides and the crown (${Math.min(...lib.map(([, h]) => h.inOwnViews))} to ${Math.max(...lib.map(([, h]) => h.inOwnViews))} of a head's points are drawn from them), and dye takes all over the hair and not on the lower face (share of the scalp, the sides, the lower face: ${dyed.map(([n, h]) => `${n} ${h.dye.scalp} ${h.dye.sides} ${h.dye.lowerFace}`).join('; ')})`);
  }
};

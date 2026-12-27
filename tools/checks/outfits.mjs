export default async ({ page2, check }) => {
  // Outfits (D-061): the openings at hips and waists are closed at load, so nobody can be seen through.
  {
    const h = await page2.evaluate(() => __wl.holes());
    const bad = Object.entries(h).filter(([, v]) => v.biggestLeft > 6).map(([k, v]) => `${k} ${v.biggestLeft}`);
    const closed = Object.values(h).reduce((n, v) => n + v.closed, 0);
    check(bad.length === 0 && closed >= 10, `no outfit has an opening left below the collar (${closed} closed at load${bad.length ? '; still open: ' + bad.join(', ') : ''})`);
    // Hems (D-061): the cloth of the coats and aprons hangs from the hips and both thighs.
    const hems = Object.fromEntries(Object.entries(h).map(([k, v]) => [k, v.hem]));
    check(hems.pub_cook > 100 && hems.trader > 100 && hems.dockhand > 50, `coat and apron cloth below the hips follows the hips and both thighs (points changed: ${JSON.stringify(hems)})`);
  }
};

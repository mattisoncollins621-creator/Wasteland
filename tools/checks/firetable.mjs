export default async ({ page2, check, fs }) => {
  // The fire-damage table (D-093): Matt's numbers for a molotov and an oil lantern, off unless it is turned on.
  // Played out in the page by tools/firetable-check.js. (How many die of it is measured apart, in thousands, by
  // tools/fire-trials.js; here it is the rules, with the dice held.)
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../firetable-check.js', import.meta.url), 'utf8'));
    if (r.error) console.log('  fire table check error:', r.error, 'at', r.stage);
    const show = (o) => JSON.stringify(o), L = r.lantern || {}, Mo = r.molotov || {};
    check(!r.error && r.stage === 'done' && r.off && r.off.on === true && r.off.menu === null && r.off.table,
      `the fire-damage table ships switched on (D-113), with no switch for it left in the menu, and Matt's numbers as he gave them (${show(r.off)}${r.error ? '; ' + r.error : ''})`);
    check(r.classic?.alight && !r.classic.engulfed && r.classic.source === null && r.classic.spread === 0.03 && r.classic.ground === 0 && r.classicDud && !r.classicDud.alight && r.classicDud.ground === 0,
      `off, fire is as it was: whoever a lantern breaks on is alight by the old rules, and one lantern in ten does not light at all (${show(r.classic)})`);
    check(L.caughtEngulfed?.alight && L.caughtEngulfed.engulfed && L.caughtEngulfed.source === 'oil_lantern' && L.caughtEngulfed.spread === 0.5 && L.caughtPlain?.alight && !L.caughtPlain.engulfed && L.caughtPlain.spread === 0.03
      && L.spared && !L.spared.alight && L.spared.ground === 1 && L.spared.spared && L.head?.alight && L.legs?.alight && L.legs.engulfed && L.legsSpared && !L.legsSpared.alight && L.legsSpared.ground === 1,
      `on, an oil lantern that breaks on someone's body or head sets them alight 60 times in 100 and engulfs 25 in 100 of those (half of them alight at once); at the legs it is a splash, 20 and 5; someone it spares has the fire at their feet (${show({ spared: L.spared, legs: L.legs })})`);
    check(Mo.caughtEngulfed?.alight && Mo.caughtEngulfed.engulfed && Mo.caughtEngulfed.source === 'molotov' && Mo.caughtPlain?.alight && !Mo.caughtPlain.engulfed && Mo.spared && !Mo.spared.alight && Mo.spared.ground === 1 && Mo.legs?.alight && Mo.legs.engulfed && Mo.legsSpared && !Mo.legsSpared.alight,
      `a molotov's entry (there is none to throw yet: the check names it): 90 in 100 alight and 50 in 100 of those engulfed on a direct hit, 35 and 10 at the legs`);
    check(r.sparedStays && !r.sparedStays.alight && r.sparedStays.fires === 1 && r.alwaysLights && !r.alwaysLights.alight && r.alwaysLights.ground === 1 && r.alwaysLights.rules === 'oil_lantern',
      `each person has one chance with each fire: spared by it, they stand in it and do not catch; and with the table on a lantern that breaks always lights, its chances being the entry's (${show(r.alwaysLights)})`);
    const Sp = r.splash || {}, Pu = r.puddle || {};
    check(Sp.caught?.near && !Sp.caught.nearEngulfed && !Sp.caught.far && Sp.caught.tried === 'true,false' && Sp.caught.fires === 1 && Sp.spared && !Sp.spared.near && Sp.spared.tried === 'true,false' && Sp.lantern?.near && Sp.lantern.nearEngulfed
      && Pu.unlucky === false && Pu.unluckyLater === false && Pu.lucky && Pu.luckyFrom === 'oil_lantern' && !Pu.luckyEngulfed,
      `a near miss splashes whoever is within a metre and a half (by the entry's splash chances) and nobody further off; someone who steps into the burning oil has the same one chance (${show({ splash: Sp.caught, puddle: Pu })})`);
    const Co = r.cost || {}, near = (c) => c && Math.abs(c.lost - c.sums) <= Math.max(0.6, c.sums * 0.12);
    check(near(Co.old) && near(Co.lantern) && near(Co.lanternEngulfed) && near(Co.molotov) && near(Co.molotovEngulfed) && Co.lantern.lost > Co.old.lost * 1.3 && Co.molotov.lost > Co.lantern.lost * 1.7 && Co.lanternEngulfed.lost > Co.lantern.lost * 4 && Co.molotovEngulfed.lost > Co.molotov.lost * 1.8
      && Co.lanternEngulfed.start === 0.5 && Co.lanternEngulfed.spread >= 0.99 && Co.lantern.spread < 0.3,
      `what two seconds alight cost, in the game and by the sums: the old rules ${Co.old?.lost} (${Co.old?.sums}), a lantern ${Co.lantern?.lost} (${Co.lantern?.sums}), a molotov ${Co.molotov?.lost} (${Co.molotov?.sums}); engulfed, with the fire all over them inside two seconds, ${Co.lanternEngulfed?.lost} (${Co.lanternEngulfed?.sums}) and ${Co.molotovEngulfed?.lost} (${Co.molotovEngulfed?.sums})`);
    const Fu = r.full || {};
    check(Fu.table?.alive && Fu.table.state !== 'dead' && Fu.table.health > 50 && Fu.tableWeak && !Fu.tableWeak.alive && Fu.tableWeak.state === 'dead' && Fu.old && !Fu.old.alive && Fu.old.state === 'dead',
      `by the table the fire being all over someone does not kill them by itself, their health does (alive a second later with ${Fu.table?.health} health; dead when they had 4); before the table it killed at once, and with the table off it still does`);
    const Pa = r.paper || {}, off = (g, w) => Math.abs(g - w) <= 0.03;
    check(Pa.lantern && off(Pa.lantern[0], 0.45) && off(Pa.lantern[1], 0.15) && off(Pa.molotov[0], 0.70) && off(Pa.molotov[1], 0.25) && Math.abs(Pa.fall - Pa.model[0]) < 0.03 && Math.abs(Pa.rise - Pa.model[1]) < 0.03,
      `the tuning: played out on paper by the game's own sums, a direct hit kills ${Math.round(100 * Pa.lantern?.[0])}% with no water and ${Math.round(100 * Pa.lantern?.[1])}% within reach of it for a lantern (the table asks 45 and 15), ${Math.round(100 * Pa.molotov?.[0])}% and ${Math.round(100 * Pa.molotov?.[1])}% for a molotov (70 and 25); the fall and the getting up are as long as the sums take them to be (${Pa.fall} s, ${Pa.rise} s)`);
  }
};

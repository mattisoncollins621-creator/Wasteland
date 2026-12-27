import { measures } from './art.mjs';
export default async ({ page2, check, fs }) => {
  const { flatFaces, flicker, newFlicker, checkArt } = measures({ page2, check, fs });
  // Phase 1 step 1: the store's and a house's insides. Each opens from its door in town, matches the rules every
  // place keeps, has every spot on its own floor, and its door leads back out to the street.
  for (const place of ['store', 'house-0']) {
    const d = await page2.evaluate((p) => { const d = __wl.area.doors.find((x) => x.to === p); return d && { spawn: d.spawn }; }, place);
    check(!!d, `the town has a door into the ${place}`);
    if (!d) continue;
    await page2.evaluate(([p, sp]) => __wl.go(p, sp), [place, d.spawn]); await page2.waitForTimeout(3000);
    const r = await page2.evaluate(() => { const a = __wl.area, f = __wl.player.feet();
      const off = a.spots.filter((s) => s.type !== 'sleep' && Math.abs(s.approach.y - s.seat.y) > 0.3).map((s) => s.type + '@' + [s.seat.x, s.seat.z].join(','));
      let upstairs = null;
      if (a.id.startsWith('house')) { const from = a.onNav(a.spawn.pos[0], 0, a.spawn.pos[2]), to = a.onNav(0, 2.8, 0), end = a.query.computePath(from, to).path?.at(-1); upstairs = !!end && Math.abs(end.y - 2.8) < 0.4; }
      return { id: a.id, npcs: a.npcs.length, off, upstairs, feet: f.map((v) => +v.toFixed(2)), out: a.doors.find((x) => x.to === 'town')?.spawn };
    });
    // (At 9:00 Amos is at his counter. Odessa and Eli are both out, so their house is empty: the day check sees them at home.)
    check(r.id === place && (r.npcs >= 1 || place.startsWith('house')) && Math.abs(r.feet[1]) < 0.3, `the ${place} loads at its door${place.startsWith('house') ? '' : ' with people inside'} (${JSON.stringify({ npcs: r.npcs, feet: r.feet })})`);
    check(r.off.length === 0, `every ${place} spot is reachable on its own floor (${r.off.join(' ') || 'all are'})`);
    // Electric light (D-058): every inside has bulbs that follow the plant's power, within the light limit.
    const L = await page2.evaluate(() => { const a = __wl.area; let n = 0; a.group.traverse((o) => { if (o.isPointLight) n++; });
      const base = a.lamps.map((l) => l.light.intensity); __wl.power.setPlant(false); for (let i = 0; i < 200; i++) __wl.power.tick(0.05);
      __wl.power.apply(a); const dark = a.lamps.every((l) => l.light.intensity < 0.05); __wl.power.setPlant(true); for (let i = 0; i < 200; i++) __wl.power.tick(0.05); __wl.power.apply(a);
      return { n, lamps: a.lamps.length, lit: base.every((v) => v > 1), dark, back: a.lamps.every((l) => l.light.intensity > 1) }; });
    check(L.lamps >= 1 && L.n <= 4 && L.lit && L.dark && L.back, `the ${place}'s bulbs light it and follow the plant's power, ${L.n} lights in all, at most 4 (${JSON.stringify(L)})`);
    if (r.upstairs !== null) check(r.upstairs, `navigation in the ${place} connects the door to the upper floor by the stairs`);
    const ov = await page2.evaluate(() => __wl.area.overlaps());
    check(ov.length === 0, `nothing solid overlaps in the ${place}${ov.length ? ': ' + ov.slice(0, 3).join('; ') : ''}`);
    const flat = await flatFaces();
    check(flat.area <= 0.1, `no flat untextured surface in the ${place} (biggest untextured face ${JSON.stringify(flat)})`);
    await checkArt(place);
    const fl = newFlicker(place, await flicker());
    check(fl.length === 0, `no new flicker in the ${place}${fl.length ? ': ' + JSON.stringify(fl.slice(0, 4)) : ''}`);
    await page2.evaluate((sp) => __wl.go('town', sp), r.out); await page2.waitForTimeout(3000);
    const back = await page2.evaluate(() => { const f = __wl.player.feet(); return { id: __wl.area.id, y: +f[1].toFixed(2), stuck: __wl.area.overlaps ? 0 : 0 }; });
    check(back.id === 'town' && Math.abs(back.y) < 0.6, `the ${place}'s door leads back out to the street (${JSON.stringify(back)})`);
  }
};

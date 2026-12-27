import { measures } from './art.mjs';
export const opts = { place: 'pub' };
export default async ({ page2, check, fs }) => {
  const { flatFaces, flicker, newFlicker, checkArt } = measures({ page2, check, fs });
  await page2.keyboard.press('Enter'); await page2.waitForTimeout(2500);     // start playing from the save, in the pub
  const flatPub = await flatFaces();
  // Art rule: no two solid things overlap (a tree through a lamp post, a log through a trunk).
  const overlapsPub = await page2.evaluate(() => __wl.area.overlaps());
  check(overlapsPub.length === 0, `nothing solid overlaps in the pub${overlapsPub.length ? ': ' + overlapsPub.slice(0, 3).join('; ') : ''}`);
  check(flatPub.area <= 0.1, `no flat untextured surface in the pub (biggest untextured face ${JSON.stringify(flatPub)})`);
  await checkArt('pub');
  const flickPub = newFlicker('pub', await flicker());
  check(flickPub.length === 0, `no new flicker in the pub (two surfaces in the same place)${flickPub.length ? ': ' + JSON.stringify(flickPub.slice(0, 4)) : ''}`);
  await page2.evaluate(() => __wl.go('town')); await page2.waitForTimeout(3000);
  // (For the record, since how fast this machine draws decides how much the game gets done in a check's waits.)
  { const fps = await page2.evaluate(() => new Promise((res) => { let n = 0; const t0 = performance.now(), f = () => { if (++n > 12) res(12000 / (performance.now() - t0)); else requestAnimationFrame(f); }; requestAnimationFrame(f); }));
    console.log(`note the test machine is drawing ${fps.toFixed(1)} frames a second in town today`); }
  const flatTown = await flatFaces();
  const overlapsTown = await page2.evaluate(() => __wl.area.overlaps());
  check(overlapsTown.length === 0, `nothing solid overlaps in the town${overlapsTown.length ? ': ' + overlapsTown.slice(0, 3).join('; ') : ''}`);
  check(flatTown.area <= 0.1, `no flat untextured surface in the town (biggest untextured face ${JSON.stringify(flatTown)})`);
  await checkArt('town');
  const flickTown = newFlicker('town', await flicker());
  check(flickTown.length === 0, `no new flicker in the town (two surfaces in the same place)${flickTown.length ? ': ' + JSON.stringify(flickTown.slice(0, 4)) : ''}`);
  // The pamphlets quest's places (Story tab): every named landmark stands on solid ground, and Lottie, at the pub's
  // handcart or its door, can see Faye's table (the story makes her a witness only if she can).
  const lm = await page2.evaluate(() => { const a = __wl.area, L = a.landmarks || {}, t = L.faye_table?.pos;
    const eye = (p) => [p[0], p[1] + 1.6, p[2]], at = t && [t[0], 0.9, t[2]];
    const door = a.doors.find((d) => d.to === 'pub');
    return { names: Object.keys(L), cart: !!(t && L.pub_handcart && a.lineOfSight(eye(L.pub_handcart.pos), at)),
      door: !!(t && door && a.lineOfSight([door.pos.x, 1.6, door.pos.z], at)) }; });
  check(['faye_table', 'faye_chair', 'bench_by_betty', 'pub_handcart', 'chopping_block', 'quay_bench'].every((n) => lm.names.includes(n)), `the quest's places are all in the town (${lm.names.join(', ')})`);
  check(lm.cart && lm.door, `Lottie can see Faye's table from the pub's handcart and its door (cart: ${lm.cart}, door: ${lm.door})`);
  // Trade signs (D-056): every building in src/models/trade-signs.json that has been built shows its sign in town,
  // and every trade sign in the atlas belongs to a building, so no shop goes up without one.
  {
    const T = JSON.parse(fs.readFileSync('src/models/trade-signs.json', 'utf8')).buildings;
    const placed = await page2.evaluate(() => [...__wl.area.signs]);
    const built = T.filter((t) => fs.existsSync(t.model)), waiting = T.filter((t) => !fs.existsSync(t.model));
    const missing = built.filter((t) => !placed.includes(t.sign)).map((t) => `${t.building} (${t.sign})`);
    const atlas = JSON.parse(fs.readFileSync('src/models/atlas.json', 'utf8')).rects;
    const homeless = Object.keys(atlas).filter((n) => n.startsWith('sign_') && !T.some((t) => t.sign === n));
    check(missing.length === 0 && homeless.length === 0, `every built shop shows its sign (${built.map((t) => t.building).join(', ')}; waiting for their buildings: ${waiting.map((t) => t.building.split(' (')[0]).join(', ')})${missing.length ? '; missing: ' + missing.join(', ') : ''}${homeless.length ? '; signs with no building in trade-signs.json: ' + homeless.join(', ') : ''}`);
  }
};

export default async ({ page2, check, fs }) => {
  // Things that break, thrown things as blows, and Hold from the pack (D-091). Played out by tools/throw-check.js.
  {
    // (Fire as it was before the table, D-113: this check's numbers are the old rules'; the table has its own check.)
    await page2.evaluate(() => { window.__frWas = __wl.fireRules.on; __wl.fireRules.on = false; });
    const r = await page2.evaluate(fs.readFileSync(new URL('../throw-check.js', import.meta.url), 'utf8')).finally(() => page2.evaluate(() => { __wl.fireRules.on = window.__frWas; }));
    const K = r.breaks || {}, kinds = ['bottle', 'mug', 'plate', 'jug', 'lantern'], Bl = r.blows || {}, H = r.hard || {}, N = r.onBody || {};
    const bad = kinds.filter((k) => !(K[k]?.held && K[k].broke && K[k].gone && K[k].pieces === K[k].wanted && K[k].far > 1.5 && K[k].sound === K[k].wantSound && K[k].inPack === 0));
    check(!r.error && bad.length === 0 && K.bowl?.held && !K.bowl.broke && r.flying === 0 && r.shards >= 50,
      `a bottle, a mug, a plate, a jug and a lantern taken from the pack into the hand and thrown each break where they land (${kinds.map((k) => `${k} ${K[k]?.far} m off in ${K[k]?.pieces} pieces, "${K[k]?.sound}"`).join('; ')}); a wooden bowl does not; the pieces come to rest${kinds.filter((k) => K[k]?.why).map((k) => `; the ${k} took a second throw, the first having come to this: ${JSON.stringify(K[k].why)}`).join('')}${bad.length ? ' NOT: ' + bad.join(', ') + ' ' + JSON.stringify(K) : ''}${r.error ? ' ' + r.error : ''}`);
    check(r.dropped?.r === true && !r.dropped.broke, 'a plate dropped from the pack does not break');
    check(H.mug > 3 && H.mug < 5 && H.jug > H.mug && H.crate > 10 && Bl.trip?.tripped && Bl.trip.floored && Bl.trip.limb === 'leftLeg' && Bl.trip.damage > 2 && Bl.trip.damage < 5 && !Bl.legStanding?.tripped && !Bl.legStanding.floored && Bl.out?.out && !Bl.out.floored && Bl.floor?.floored && !Bl.floor.out && Bl.crate?.floored && Bl.crate.damage > 7,
      `a thrown thing is a small blow by one rule: a mug lands as hard as ${H.mug?.toFixed(1)}, a jug ${H.jug?.toFixed(1)}, a crate ${H.crate?.toFixed(1)}; on the leg of someone running it trips them and of someone standing it does not; with the dice low it knocks them down, or out if it was on the head (${JSON.stringify(Bl)})`);
    check(N.broke && N.on && N.hurt > 1 && N.hurt < 6 && N.sound === 'breakGlassBody', `a bottle thrown at someone ${N.far} m off breaks on them (${N.hurt} health off, on the ${N.part}) with the sound of glass on a body`);
  }
};

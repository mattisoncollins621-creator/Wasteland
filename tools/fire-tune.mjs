// The fire-damage table's tuning (D-093). The table (FIRE_DAMAGE_TABLE, src/fire.js) says how many of the people a
// molotov or an oil lantern sets alight should die, with water in reach and without. This plays each case out on
// paper many thousands of times, by the same sums as the game (src/burn.js), and prints what the dials in
// FIRE_TUNING make of it beside what the table asks for. Run it after changing a dial: node tools/fire-tune.mjs
// (The build runs the same sums, fewer of them, and fails if a rate is more than 3 points off: tools/lint.mjs.)
import { FIRE_DAMAGE_TABLE, FIRE_TUNING } from '../src/fire.js';
import { burnOdds } from '../src/burn.js';

const n = Number(process.argv[2]) || 200000, pct = (v) => (100 * v).toFixed(1).padStart(5) + '%';
console.log(`${n} burns a case. "within reach of water" is ${FIRE_TUNING.water[0]} to ${FIRE_TUNING.water[1]} m from it.\n`);
const before = burnOdds(null, 'direct', false, n), beforeW = burnOdds(null, 'direct', true, n);
console.log(`before the table:  no water ${pct(before.fatal)} die (survivors lose ${pct(before.lost)})   water ${pct(beforeW.fatal)} die (survivors lose ${pct(beforeW.lost)})\n`);
for (const [source, row] of Object.entries(FIRE_DAMAGE_TABLE)) {
  console.log(`${source}   ${JSON.stringify(FIRE_TUNING[source])}`);
  for (const hit of ['direct', 'splash']) {
    const roll = burnOdds(source, hit, false, n), water = burnOdds(source, hit, true, n);
    const want = hit === 'direct' ? `   the table asks ${pct(row.roll.fatal)} and ${pct(row.water.fatal)} (${row.water.loss} loss)` : '';
    console.log(`  ${hit.padEnd(6)} (${pct(roll.engulfed)} engulfed)  no water ${pct(roll.fatal)} die, survivors lose ${pct(roll.lost)}, ${roll.secs.toFixed(1)} s   water ${pct(water.fatal)} die, survivors lose ${pct(water.lost)}${want}`);
  }
  console.log('');
}

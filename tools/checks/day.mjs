export default async ({ page2, check, fs }) => {
  // The six people's days (step 4; the design brief's check: "a test follows each of the six through a full day").
  // Played out in the page by tools/day-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../day-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the day check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(r.steps >= 50 && r.reached === r.steps && r.clashes === 0 && !r.problems.some((p) => /no spot|nowhere|both at/.test(p)),
      `each of the six is followed through a full day: all ${r.steps} steps are reached in time at a real, named spot, and no two of them are ever at one spot (late: ${show(r.late)}; ${show(r.problems.slice(0, 4))})`);
    check(r.wrongBodies === 0 && r.bodies.length >= 20,
      `at 3:00, 9:30, 12:30 and 19:40, in every place, each of the six who should be there is at their spot in the right pose (asleep, sitting, at work) and nobody is in two places (${r.bodies.length} sightings; ${show(r.problems.slice(0, 4))})`);
    check(r.eli?.before === 'drying-rack' && r.eli.walking === 'walk' && r.eli.moved > 1 && r.eli.after?.arrived && r.eli.after.at === 'faye-visitor',
      `at 11:00 Eli gets up from the nets and walks up to Faye's table (${show(r.eli)})`);
    check(r.drifter && r.drifter.fromCamp < 0.5 && r.drifter.state === 'act' && r.drifter.clip === 'Pistol_Idle_Loop', `the drifter has stayed at his camp for that minute, standing with his gun (${JSON.stringify(r.drifter)})`);
    check(r.odessa?.before === 'quay-bench' && r.odessa.leaving === 'exit' && r.odessa.gone && r.odessa.then === 'pub' && r.odessa.inPub && r.odessa.sat?.at === 'table-a',
      `at noon Odessa walks to the pub's door, is gone from the street, and inside the pub comes in and sits at her table (${show(r.odessa)})`);
    check(r.noon >= 30 && r.night === 0 && r.evening.goingHome > 3 && r.evening.left > 3,
      `everyone else keeps simple days: ${r.noon} are out at noon, none at 2:00, and in the evening they walk home through their doors (${show(r.evening)})`);
  }
};

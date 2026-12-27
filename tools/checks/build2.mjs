export default async ({ page2, check, fs, os, nodePath }) => {
  // Phase 2, build 2 (D-108): boats, blood and glass off an edge, shelf goods, the quest timer, the lantern, the look. tools/build2-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../build2-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  build 2 check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-build2-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && !r.cleanup && r.stage === 'done', `the build 2 check ran to its end (${r.stage})`);
    const Bo = r.boats || {}, Ed = r.edge || {};
    check(Bo.n === 2 && Bo.clear > 0.03,
      `the rowboats float: their floorboards stay ${Bo.clear} m clear of the sea at the top of the swell and the bottom of the boat's bob, so no water shows inside them (${Bo.n} boats)`);
    check(Ed.sank > 0 && Ed.inAir === 0 && Ed.glassSank > 0,
      `blood thrown off the pier's side goes into the water (${Ed.sank} drops), none of it left lying in the air at the pier's height (${Ed.inAir}); broken glass thrown off it sinks too (${Ed.glassSank} pieces)`);
    const Sh = r.shelves || {};
    check(Sh.goods > 40 && Sh.inst === 3 && Sh.looks?.length === 3 && Sh.shot?.broke && Sh.shot.gone && Sh.shove?.fell > 0.4 && Sh.crate >= 1 && Sh.whenFull && Sh.saved >= 2 && Sh.same && Sh.brokenBack,
      `the ${Sh.goods} bottles and mugs on the pub's shelves are drawn in ${Sh.inst} draws; one shot breaks; one struck falls off its shelf (${Sh.shove?.fell} m) without breaking; a crate thrown at them knocks ${Sh.crate} off; in a full place nothing comes off; leaving and coming back keeps which came off and which broke (${Sh.woke})`);
    const Ti = r.timer || {};
    check(Ti.done && Ti.minutes > 0.02 && Ti.skipped === 45 && Ti.steps === 1 && Ti.step >= 0 && Ti.paused && /Odessa/.test(Ti.line) && /finished/.test(Ti.log),
      `the quest timer writes down each assignment's minutes of play (${Ti.minutes}), each thing learned on it and when (${Ti.step} min), the game minutes waited or slept through (${Ti.skipped}), and stops while the handbook is open; it shows on the frame counter ("${Ti.line}") and copies as a playtest log ("${Ti.log}")`);
    const Ln = r.lantern || {}, Lk = r.look || {};
    check(Ln.held && Math.abs(Ln.turning - Ln.still) < 0.03,
      `a carried lantern stays in the hand on a quick turn: the hand is ${Ln.still} m from its middle standing still and at most ${Ln.turning} m turning (it was left behind by a step)`);
    check(Lk.paper === '#ceb992' && /207, 74, 58/.test(Lk.health || '') && /120, 184, 79/.test(Lk.stamina || '') && Lk.edge === 'rgb(168, 132, 63)',
      `the handbook's paper is the older paper Matt chose (${Lk.paper}); health is red and stamina green, on a dark plate with a worn brass edge (${Lk.edge})`);
  }
};

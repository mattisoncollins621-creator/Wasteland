export default async ({ page2, check, fs, os, nodePath }) => {
  // Phase 4, build 2 (D-125): people in the water, saved from it, alight and into it; what is said and what it costs. tools/water-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../water-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  water check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-water-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o), W5 = r.runs || [], full = /^fall( rising)? tread swim( wait swim)* mount climb over ashore (walk|act|stroll)$/;
    check(!r.error && !r.cleanup && r.stage === 'done', `the water check ran to its end (${r.stage})`);
    check(r.map?.ok && r.map.brinks > 40 && /ladder/.test(r.map.exits) && /beach/.test(r.map.exits) && !r.far && W5.length === 5 && W5.every((x) => x.in && full.test(x.phases.join(' ')) && x.took < 60 && Math.abs(x.y - 0.1) < 0.15),
      `a push over the edge of the pier (three sides) or the quay (two places) puts somebody in the harbor, and they come up, swim to a ladder and climb out onto the top of it by themselves, in ${W5.map((x) => x.took).join(', ')} s; from further off than a push carries they only stagger`);
    check(r.crowd?.length === 3 && r.crowd.every((c) => c.at.every((t) => t != null) && c.idle < 5 && c.most === 1), `several pushed in at once all climb out, one at a time, the nearest first, and none of them waits by a ladder that is free (${J(r.crowd)})`);
    check(r.click?.shoved && r.click.in, `a click with your hands down, beside somebody at the pier's edge, sends them over it (${J(r.click)})`);
    check(W5.every((x) => x.held > 60 && x.worst < 0.09 && x.feet < 0.05 && x.low > -0.2 && x.jump < 0.12),
      `they climb with their hands and feet on the rungs: a hand that holds is never more than ${Math.max(...W5.map((x) => x.worst))} m off its rung and a foot ${Math.max(...W5.map((x) => x.feet))} m (each frame of five climbs); swimming, their heads stay out of the water (lowest ${Math.min(...W5.map((x) => x.low))} m), and nobody is moved more than ${Math.max(...W5.map((x) => x.jump))} m in a frame`);
    check(W5.every((x) => x.radius === 0.3 && x.body && x.touch && x.wet > 100 && x.home), `out again they can be bumped into and hit as before, are wet through, and go home to change`);
    const N = r.named || {}, last = (x) => x?.said?.at(-1) || '';
    check(N.odessa?.fights && N.odessa.state === 'fight' && N.junie?.fights && N.junie.state === 'fight' && !N.eli?.fights && N.eli?.state !== 'fight' && !N.faye?.fights && N.faye?.state !== 'fight' && r.brave?.fights && r.brave.state === 'fight' && r.brave.foe,
      `Odessa and Junie come after you once they are out, and so does a townsperson with the nerve; Eli and Faye never do (Matt's card, Dec 22)`);
    check(/own boats/.test(last(N.odessa)) && /wrings out one sleeve/.test(last(N.eli)) && N.eli.does === 'sleeves' && /spits out some of the harbor/.test(last(N.junie)) && N.junie.does === 'spit' && /That was bracing/.test(last(N.faye)) && N.faye.does === 'shiver' && /Again/.test(last(N.again)) && !/wrings|Again/.test(last(N.third)) && /better be running/.test(last(r.brave)),
      `each has a line of their own the first time, with their hands doing what it says; the second time it is "${last(N.again)}", and while that rests only a look`);
    check(r.rest && Object.values(r.rest).every(Boolean), `a line rests three game days once it has been heard; when all that fit are resting the plainest is used, or nothing where it should be nothing; Odessa says nothing with a swear word in it (${J(r.rest)})`);
    const Sn = r.seen || {};
    check(Sn.kind === 'assault' && Sn.seen === 2 && Sn.victim === 'assault' && Sn.told && Sn.fled === 0 && Sn.eyes === 2 && Sn.came < 4.5 && (Sn.lines || []).some((l) => /That was a push|You don’t do that/.test(l)),
      `a push that is seen counts as a blow does and is told; those who saw it do not run for their lives but come to the edge and look (nearest ${Sn.came} m), and one of them says so`);
    const U = r.under || {}, Wk = r.weak || {};
    check(U.sea && U.high > -0.16 && U.lying === 1 && U.air > 20 && U.took > 20 && U.took < 45 && U.gone && U.left === 0 && U.dead && U.crime === 'killing' && U.rags === 0,
      `knocked out at the edge, somebody goes in limp and floats (their head ${U.high} m from the surface), and after ${U.took} s goes under and is gone for good: no body, nothing to search, and it counts as a killing (Matt's card, Dec 23)`);
    check(Wk.struggled > 8 && Wk.state === 'down' && Wk.limp && Wk.air > 5 && Wk.by, `somebody nearly dead cannot swim: they beat at the water for ${Wk.struggled} s and then float as if knocked out, and it is your doing`);
    check(/^burn leap rising tread/.test(r.fire?.phases || '') && r.fire.out && r.fire.alive && r.fire.said, `somebody alight on the pier runs to the edge and jumps in, and is out, alive, and says so (${r.fire?.phases})`);
    check(/aboard leap/.test(r.boat?.phases || '') && r.boat.out && Math.abs(r.boat.y - 0.1) < 0.15, `somebody pushed into the rowboat gets up in it, goes over the side and swims for it (${r.boat?.phases})`);
    check(r.kicked?.phase === 'fall' && /tread|swim|rising/.test(r.kicked.then || '') && r.kicked.exit <= 1, `a shove puts somebody on a ladder back in the water (${J(r.kicked)})`);
    const R = r.rescue || {};
    check(R.afloat && R.near && /hold E take hold/.test(R.prompt) && R.hold && R.sea && R.faceUp > 0.8 && R.headNear > 0.2 && R.headNear < 0.9 && R.head > -0.12 && R.hands?.every((h) => h < 0.2) && R.airUp,
      `swimming, you take hold of somebody floating by both shoulders (your hands ${R.hands?.join(' and ')} m from them) and they turn face up with their head by you, ${R.head} m from the surface, and stop drowning`);
    check(R.ashore && R.stood && R.ground && R.kept && R.went > 6 && R.saved && R.timer <= 8 && R.up && R.alive, `you swim them in, feel the beach under you, drag them up it, and they come round on the sand (${R.went} m in ${R.sec} s)`);
    const K = r.keep || {};
    check(K.air > 0 && K.air < 27 && K.mine === 1 && K.sea === 1 && K.back?.sea && K.back.air > 0 && Math.abs(K.back.air - K.air) < 2 && K.back.by && K.left?.gone && K.left.lying === 0 && K.left.dead,
      `a save keeps somebody floating, how long they have left (${K.air} s) and that it is your doing; leave them there and they are gone out`);
    check(r.sounds?.ready === 'bodyIn thrash rung waterOff goUnder' && /bodyIn/.test(r.sounds.swim) && /rung/.test(r.sounds.swim) && /waterOff/.test(r.sounds.swim) && r.sounds.own >= 3, `the five water sounds open and are played: a fall in, the rungs and the water running off somebody (${r.sounds?.swim}), and your own rungs (${r.sounds?.own})`);
    check(!r.awake?.can || (r.awake.held && !r.awake.menu && r.awake.back), `the screen is kept awake while you play, let go in the menu, and asked for again after it (${J(r.awake)})`);
  }
};

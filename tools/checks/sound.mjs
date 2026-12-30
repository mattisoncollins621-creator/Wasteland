export default async ({ page2, check, fs, browser }) => {
  // The sound test room (D-082; the plan: "One screen plays every sound in the game on demand, so each can be
  // approved, swapped or turned down by ear"), with Matt's twelve Ludo sounds in it, and the two new sounds of
  // rounds. Played out in the page by tools/sound-check.js. (Nothing here can say how anything sounds.)
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../sound-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the sound check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(r.list?.same && r.list.ambience.split(' ').sort().join(' ') === r.list.loops && r.opened?.button && r.opened.open && r.opened.menuHidden && r.opened.rows === r.list.listed.split(' ').length + r.list.ambience.split(' ').length,
      `every sound the game can play has a row in the sound test room, and it opens from the menu (${r.opened?.rows} rows: ${r.list?.listed}; the air: ${r.list?.ambience})`);
    const T = r.takes || {};
    check(r.ready && T.notReady === '' && T.yours === 'axeChop bandage bandsPull barBlock barDrop barHit barSwing block board bodyDrag bodyIn boltOpen boltShut boxFall boxThud breakGlass breakGlassBody breakLantern breakLanternFire breakMug breakPlate cartRoll chestOpen chestShut chew click coins companyShot cork dogBark dogBite dogGrowl dogWhimper dogYelp doorBolt doorClose doorOpen doorShut doorTalk downMan downWoman drink eat fall fireBomb flareShot goUnder grab grass groanMan groanWoman gunOpen gunShut heavy hit homemadeShot hurtMan hurtWoman impact knifeHit knobPull land leverWork loadRound mend miss moanMan moanWoman neck oil painMan painWoman pickup pipeHit plateIn plateOut ragLit reload rifleShot rung screamMan screamWoman search shellIn shot shotFar shotgunShot shovelHit signCreak snoreMan snoreWoman snuff spearIn spearPull spearShot spearStick splash splat splatCrunch stepDirt stepGravel stepStone stepWood swim thrash waterOff whistle whiz woodBlock woodDrop woodFall woodHit' && T.kenney === 'counter hurt knock' && T.none === 'dodge' && T.spare >= 20 && T.reload <= T.reloadTime && T.longest < 3.6 && T.held?.every((x) => x >= 3 && x <= 8),
      `every recording opens: Matt's Ludo sounds are what the game plays for ${T.yours}; Kenney's for ${T.kenney}; ${T.spare} spare takes wait in the room; the three that are kept going (a body dragged, the cart's wheels, somebody struggling in the water) are ${T.held?.join(', ')} s; the reload (${T.reload} s) fits inside the ${T.reloadTime} s it takes (${show({ none: T.none, notReady: T.notReady })})`);
    check(r.asInGame?.nothing === '' && r.asInGame.made === 'dodge' && r.take?.file === 'ludo_punch_light.ogg' && r.take.was === 'recorded' && r.madeUp?.was === 'made' && r.spare?.file?.startsWith('impactPunch_medium') && r.spare.used === false,
      `each row's buttons play what they say: a take as recorded, the made-up sound, a spare take, and what the game would play (made-up only for: ${r.asInGame?.made}) (${show({ take: r.take, spare: r.spare })})`);
    check(r.swapped?.plays === r.swapped?.want && r.allOff?.was === 'made' && r.back?.file === 'ludo_punch_light.ogg' && r.back.forgotten,
      `takes can be swapped: with only a spare ticked the game plays that one every time, with none ticked the made-up sound, and ticked back it is as it was (${show({ swapped: r.swapped?.plays, allOff: r.allOff })})`);
    check(r.volume && Math.abs(r.volume.gain - r.volume.own * 0.5) < 0.006 && r.volume.shown === '50%' && r.volume.made === 0.5 && r.verdicts?.shot === 'right' && r.verdicts.reload === 'wrong' && r.verdicts.note === 'too quiet' && r.verdicts.lit && r.unmarked,
      `each sound can be turned down (half on the slider is half the level, the made-up sound too), marked right or not right with a note, and unmarked again (${show({ volume: r.volume, verdicts: r.verdicts })})`);
    check(r.stored?.heavy === 0.5 && r.stored.shot === 'right' && r.stored.keys === 'heavy reload shot' && r.summary?.right && r.summary.wrong && r.summary.changed && r.summary.unjudged && r.summary.readsBack && r.reset?.choices === 0 && r.reset.stored === '{}' && r.reset.vol === '100',
      `the choices are kept in the browser, written out in words with a last line that reads back exactly, and "Back to the game's own" clears them (${show({ stored: r.stored, summary: r.summary })})`);
    check(r.quiet && r.night && r.nightQuieter && r.stopped && r.closed && !r.closed.open && r.closed.menu && r.closed.audition === null && r.closed.dayBack,
      `the room is quiet until something is played; an ambience can be heard at any hour (night at noon), turned down and stopped; Escape closes the room back to the menu and the hour's own air returns (${show(r.closed)})`);
    check(r.ground?.heard === 'shot impact' && r.ground.gain < 0.5 && r.ground.gain > 0.2 && r.sky?.heard === 'shot' && /^shot( impact)? whiz( impact)?$/.test(r.missed) && r.struck === 'shot' && /^shotFar( impact)? whiz( impact)?$/.test(r.farMiss) && r.atAnother === 'shot',
      `a round is heard striking what it hits (${r.ground?.dist} m off, quieter with distance; nothing when it meets nothing), and a shot that misses you is heard going past, and into whatever is behind you (D-138; near: ${r.missed}; far: ${r.farMiss}; one that hits you: ${r.struck}; at the ground: "${r.ground?.heard}" at ${r.ground?.gain}; at the sky: "${r.sky?.heard}")`);
    // Matt's 33 sounds of Dec 18 (D-085).
    const U = r.under || {}, St = r.steps || {};
    check(U.street === 'stone' && U.quay === 'stone' && U.beach === 'gravel' && U.earth === 'dirt' && U.boards === 'wood' && St.street === 'stepStone' && St.earth === 'stepDirt' && /stepGravel/.test(St.beach || '') && r.landed && r.door?.floor === 'stepWood',
      `a step sounds of what is under it: stone on the street, earth on the lane, shingle on the beach, boards indoors; and coming down onto the beach is heard landing (${JSON.stringify({ under: U, steps: St, landed: r.landed })})`);
    check(r.water === 'splash swim pickup' && r.dog === 'dogGrowl dogBark dogBite dogYelp' && r.dogFar === '' && /^box(Fall|Thud)$/.test(r.crate || '') && r.signs > 0 && r.creak && r.door?.through && r.door.heard === 'doorOpen doorClose',
      `the water, a pick-up, the dog's four voices (not from 70 m), a crate let fall (${r.crate}), a wooden sign pushed (${r.signs} of them creak), and the pub's door opening and shutting are all heard (${JSON.stringify({ water: r.water, dog: r.dog, door: r.door })})`);
    const O = r.others || {};
    check(O.near?.feet >= 3 && /stepStone/.test(O.near.heard || '') && O.farFeet === 0 && O.loud?.run[0] > O.loud.walk[0] && O.loud.run[1] > O.loud.walk[1] && ['Walk_Loop', 'Walk_F_Loop', 'Walk_Carry_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop'].every((c) => O.feetDown?.[c]?.length === 2),
      `other people's steps are heard: ${O.near?.feet} feet of someone walking past you on the street came down in a few seconds (${O.near?.heard}), none are told from 60 m off, a run is louder and carries further than a walk, and every walk and run has the two moments its feet come down`);
  }
};

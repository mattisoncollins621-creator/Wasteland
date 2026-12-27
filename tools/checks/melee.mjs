export default async ({ page2, check, fs }) => {
  // Melee (step 5a, D-075; Matt, Dec 17: "the punches don't look like they actually land"). Blows are measured where
  // they are seen: the fist or the teeth on the target's body at the moment the blow is counted. Played out in the
  // page by tools/melee-check.js with the dice fixed.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../melee-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the melee check ran to its end${r.error ? ': ' + r.error : ''}`);
    check(r.rules && Object.values(r.rules).every(Boolean),
      `the rules of a blow: a heavy one hits harder and knocks further; a guard takes most of a light blow and half of a heavy one; a counter turns it aside and tells the attacker; a dodge makes it miss; nothing else does (a blow that reaches lands: Matt's card, Dec 24, D-135); someone open is hit harder; a shove does no harm (${show(r.rules)})`);
    const landed = (b, min) => b.hit && b.target && b.stepped >= min && b.apart > 0.75 && b.apart < 1.2 && b.fistFromBody < 0.48 && b.fistHeight > 1.0 && b.fistHeight < 1.75;
    check(landed(r.light, 0.3) && landed(r.heavy, 0.4) && Math.min(r.heavy.stepped, r.light.stepped) > 0.3,
      `your blow is seen to land: you step in, and when it is counted your fist is on their body at chest to head height, an arm's length apart (light ${show(r.light)}; heavy ${show(r.heavy)}; loose things moved off the stage: ${r.cleared})`);
    // (The turn is read at the moment the blow lands and is still easing in: on a slow frame it reads lower.)
    check(r.light.twist > 0.2 && r.heavy.twist > r.light.twist + 0.04,
      `your shoulders turn into the blow, further for a heavy one (the hip turn: ${r.light.twist} and ${r.heavy.twist} radians)`);
    check(r.light.state === 'hit' && /^Hit_/.test(r.light.clip) && r.light.knockedBack > 0.2 && r.heavy.knockedBack > r.light.knockedBack + 0.3,
      `they react the moment it lands: the flinch starts and they are knocked back, further by a heavy blow (${r.light.clip}, ${r.light.knockedBack} m and ${r.heavy.knockedBack} m)`);
    check(r.knockdown.floored && r.knockdown.clip === 'Hit_Knockback' && r.knockdown.cannotBeHit && r.knockdown.rose && r.knockdown.up && r.knockdown.canBeHit && r.knockdown.alive && /fight|flee/.test(r.knockdown.then),
      `a heavy blow that lands clean knocks them down: they cannot be hit on the ground, get to their feet, and carry on (${show(r.knockdown)})`);
    check(r.runs.jog > 0.8 && r.runs.sprint > 0.8 && /Sprint_Loop|Jog_Fwd_Loop/.test(r.flee.near.clip) && r.flee.near.speed > 3.4 && r.flee.far.clip === 'Jog_Fwd_Loop',
      `people run upright, hips at ${r.runs.jog} and ${r.runs.sprint} of standing height at the lowest (it was 0.72: a crouch), flat out while you are near and at a jog further off (${show(r.flee)})`);
    const theirs = (b) => b.res?.hit && b.facing < 0.25 && b.fistFromYou < 0.56 && b.fistHeight > 1.1 && b.jolted && b.shovedBack > 0.1;
    check(theirs(r.theirLight) && theirs(r.theirHeavy) && r.theirHeavy.windup > r.theirLight.windup + 0.25 && r.theirHeavy.res.damage > r.theirLight.res.damage * 1.5,
      `a townsperson's blow is seen to land: they face you, step in, the fist is at your body when it is counted, your view is knocked and you are shoved back; a heavy one is slower to come and hits harder (light ${show(r.theirLight)}; heavy ${show(r.theirHeavy)})`);
    check(r.blocked.res?.blocked && r.blocked.res.damage < r.theirLight.res.damage * 0.3 && r.blocked.guardPose && r.blocked.health > r.theirLight.health,
      `with your guard up (right button) a blow is mostly stopped (${show(r.blocked.res)}, health ${r.blocked.health})`);
    check(r.countered.res?.parried && r.countered.unhurt && r.countered.open && r.afterCounter.wasOpen && r.afterCounter.hit && r.afterCounter.took > r.light.damage * 1.3,
      `a guard raised just as the blow arrives turns it aside (the counter): no harm, they reel open, and your next blow cannot miss and is harder (${show(r.countered.res)}, then ${show(r.afterCounter)})`);
    check(r.dodged.unhurt && r.dodged.moved > 1 && !r.dodged.res?.hit, `a dodge (Q) takes you out from under a blow (moved ${r.dodged.moved} m, health ${r.dodged.health})`);
    check(r.buttons.first === 'light' && r.buttons.light === 'light' && r.buttons.drawn > 0.3 && r.buttons.slow && r.buttons.heavy === 'heavy' && r.buttons.guardUp && r.buttons.guardDown,
      `the buttons: a press is a light blow at once; held, the fist is drawn back and letting go is a heavy blow; the right button is the guard (${show(r.buttons)})`);
    check(r.shove.pushedBack > 0.5 && r.shove.unhurt && r.shove.state === 'hit' && r.shove.only && !/fight|flee/.test(r.shove.after) && /fight|flee/.test(r.shove.fedUp),
      `a shove pushes someone back a step, unhurt, and they go back to their day; shoved three times they have had enough (${show(r.shove)})`);
    check(r.thrown.got && r.thrown.threw && r.thrown.told?.hit && r.thrown.told.who && r.thrown.took > 0.5 && r.thrown.foe,
      `something thrown at a person hits them as a blow: they are hurt and know who threw it (${show(r.thrown)})`);
    check(r.sign.found && r.sign.swung && r.sign.speed > 0.8 && r.sign.angle > 0.08 && r.sign.shoveSpeed > 0.8,
      `a hanging sign swings when punched and when shoved (${show(r.sign)})`);
    // (How far it springs is whatever its teeth lack of your legs from where it stopped: 0.16 m in most runs, 0.07 to
    // 0.09 in three where it had stopped a little nearer. What is asked is that it springs and that its teeth arrive.)
    check(r.dog.bodyOff < 0.2 && r.dog.headOff < 0.45 && r.dog.noseFirst && r.dog.standsOff > 1.1 && r.dog.teethFromYou < 0.6 && r.dog.sprang > 0.04 && r.dog.bit > 3 && r.dog.headDown,
      `the dog faces whoever it fights, body and head, keeps a spring's length off, and springs so its teeth are at your legs when the bite is counted; your view goes down to it (${show(r.dog)})`);
    check(r.dogHit.hit && r.dogHit.target && r.dogHit.took > 3 && r.dogHit.fistFromDog < 0.9 && r.dogHit.fistHeight < 1.1 && r.dogHit.dipped > 0.2 && r.dogHit.knockedBack > 0.2 && r.dogHit.reels,
      `you can hit the dog though it is low: you stoop, the fist goes down to it, and it is knocked back and reels (${show(r.dogHit)})`);
    check(r.deadDog.dead && r.deadDog.headTurned < 0.02 && r.deadDog.headMoved < 0.02 && r.deadDog.whole,
      `a dead dog lies still: its head does not turn and its shape stays whole (${show(r.deadDog)})`);
    check(r.pad.walked > 0.8 && Math.abs(r.pad.turned) > 0.3 && r.pad.rb && r.pad.rt && r.pad.lt && r.pad.ltReleased && r.pad.b && r.pad.dodgedBack > 0.8 && r.pad.y && r.pad.stopped,
      `a controller: the left stick walks you, the right turns you, RB punches, RT (a fifth of the way pulled) throws a heavy blow, LT guards, B dodges, Y lowers your fists, and letting go stops you (${show(r.pad)})`);
    check(r.coin.shown && r.coin.loaded && /Bett/.test(r.coin.text), `the pack shows the Betty's face beside the count (${show(r.coin)})`);
    // The second round of tuning (D-077): stamina, lock-on, aimed blows, combinations, vibration, the knockdown.
    const near = (v, want, by = 0.04) => Math.abs(v - want) <= by;
    check(r.stamina && r.stamina.full === 100 && near(r.stamina.weak, 0.6) && r.stamina.blockCost > 3 && r.stamina.blockHeld && r.stamina.broke && r.stamina.waits && r.stamina.back > 5 && r.stamina.slowBehindGuard < 0.6,
      `stamina, by the rules: 100 at 5 Endurance; with none a blow is ${r.stamina?.weak} as hard; a blow on a guard costs the one guarding ${r.stamina?.blockCost}, and with none left the guard gives way and it lands whole; it comes back after a pause, slower behind a guard (${show(r.stamina)})`);
    check(r.sides && near(r.sides.hook, 1.2) && r.sides.hookTurns && r.sides.hookReels && near(r.sides.body, 0.75) && r.sides.wind >= 10 && r.sides.headWind === 0,
      `aimed blows, by the rules: a hook is ${r.sides?.hook} times as hard and knocks them sideways (each hand its own way); a body blow is ${r.sides?.body} as hard and takes ${r.sides?.wind} of their stamina (${show(r.sides)})`);
    check(r.combos && r.combos.names.length === 3 && r.combos.oneTwo === 'One-two-hook' && r.combos.oneTwoR === 'One-two-hook' && r.combos.bodies === 'Body-body-head' && r.combos.hooks === 'Left-right-straight'
      && !r.combos.sameHandTwice && !r.combos.tooShort && !r.combos.wrong && near(r.combos.bonus, 1.6, 0.05) && r.combos.longer && r.combos.floors && r.combos.opens,
      `combinations, by the rules: three are known by their blows in order (two hooks must be one from each hand), and the last blow gets the bonus: harder, a longer reel, a knockdown or an opening (${show(r.combos)})`);
    const L = r.lock || {};
    check(L.free && L.byKey && L.sideL === 'left' && L.sideR === 'right' && L.sideD === 'body' && L.sideMid === 'right' && L.aimTurned < 0.01 && L.mark?.shown && L.mark.on === 'right' && L.mark.chain === '' && L.followed < 0.15 && L.letGo && L.hidden,
      `lock-on (X): your view holds on them and follows when they move (${L.followed} radians off), a flick of the mouse aims your blows left, right or down without turning you and they stay so, the mark in the middle shows which, and X lets go (${show(L)})`);
    check(L.byBlow && L.ranOff && L.outCold && L.fistsDown, `hitting someone with your fists up locks on to them; running, their being knocked out, and lowering your fists let go (${show({ byBlow: L.byBlow, ranOff: L.ranOff, outCold: L.outCold, fistsDown: L.fistsDown })})`);
    const A = r.aimed || {}, ok = (b, side) => b && b.hit && b.side === side;
    check(ok(A.head, 'head') && ok(A.left, 'left') && ok(A.right, 'right') && ok(A.body, 'body') && A.left.hand === -1 && A.right.hand === 1 && A.left.fistAcross < -0.1 && A.right.fistAcross > 0.1
      && A.head.fistHeight > 1.35 && A.left.fistHeight > 1.35 && A.body.fistHeight < 1.36 && A.body.fistHeight > 0.85 && A.left.knockedRight > 0.15 && A.right.knockedRight < -0.15 && Math.abs(A.head.knockedRight) < 0.05
      && A.left.damage > A.head.damage * 1.1 && A.body.damage < A.head.damage * 0.85 && A.body.wind >= 10 && A.body.clip === 'Hit_Chest' && A.head.clip === 'Hit_Head',
      `aimed blows in play: a straight one and the hooks land at the head (the left hook with the left hand on its side of their face, knocking them to your right; the right the other way), a body blow lands at the ribs and takes their wind (${show(A)})`);
    const K = r.combo || {};
    check(K.oneTwoHook?.[2] === 'One-two-hook' && !K.oneTwoHook[0] && !K.oneTwoHook[1] && K.hookDamage > A.right.damage * 1.4 && K.chainMid === 'head head' && K.markMid?.chain.length >= 3 && K.chainAfter === ''
      && K.bodyBodyHead?.[2] === 'Body-body-head' && K.open && K.hooksThenStraight?.[2] === 'Left-right-straight' && K.floored && K.floorClip === 'Hit_Knockback' && K.run === 2 && K.broken === 0 && !K.afterBroken,
      `combinations in play: straight, straight, hook lands ${K.hookDamage} (a plain hook: ${A.right?.damage}); body, body, straight leaves them open; hook, hook, straight knocks them down; the run of blows shows under the mark, and a blow landing on you ends it (${show(K)})`);
    const T = r.tired || {};
    check(T.heavyCost > T.lightCost && T.lightCost > 0 && T.dodgeCost > 0 && T.noHeavy && T.noDodge && T.stillLight && T.barEmpty === '0%' && T.cameBack && T.guardCost > 0 && T.guardHeld && T.guardGave && T.windedHolds && T.swingsAgain,
      `stamina in play: a heavy blow costs ${T.heavyCost}, a light one ${T.lightCost}, a dodge ${T.dodgeCost}; with none you cannot dodge or throw a heavy blow, your guard gives way, and the bar shows it empty; it comes back; a townsperson out of breath stops swinging until some is back (${show(T)})`);
    const R = r.rumble || {};
    check(R.mine?.type === 'dual-rumble' && R.mine.duration > 0 && R.kindMine === 'hit' && R.myHeavy?.strongMagnitude > R.mine.strongMagnitude && R.theirs?.duration > 0 && R.kindTheirs === 'hurt' && R.offSilent && R.setting && R.rsLocks && R.stickSide === 'left' && R.stickBack === 'left' && Math.abs(R.yawHeld) < 0.12,
      `a controller shakes when your blow lands (harder for a heavy one) and when one lands on you, and not with the menu's switch off; a click of the right stick locks on, and locked on a flick of the right stick aims your blows, and they stay so when it is let go (${show(R)})`);
    const F = r.fall || {};
    check(F.floored && F.lay && F.lowest > -0.06 && F.rises === 1 && F.endHips > 0.6 && F.roomHere && !F.roomNever && !F.noRoom?.floored && /^Hit_(Head|Chest)$/.test(F.noRoom?.clip || '') && F.recorded,
      `a knockdown from start to finish: the hips never go under the ground (lowest ${F.lowest} m), they lie flat, get up once (their hips come up through knee height ${F.rises} time, not twice as when the clip snapped), and end on their feet (hips ${F.endHips} m); with no room to fall they only reel (${show(F)})`);
  }
};

export default async ({ page2, check, fs, shots }) => {
  // Pick-ups that can be found, the gun in the hand, limb shots and blood (D-081; Matt, Dec 17): played out in the
  // page by tools/gore-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../gore-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the blood check ran to its end${r.error ? ': ' + r.error : ''}`);
    const Pt = r.parts || {};
    check(Pt.chest === 'body' && Pt.shoulder === 'body' && Pt.noSide === 'body' && Pt.right === 'rightArm' && Pt.left === 'leftArm' && Pt.head === 'head' && Pt.rightLeg === 'rightLeg' && Pt.leftLeg === 'leftLeg',
      `where a round lands: the chest, an arm out to either side of it, the head above, and the leg on the side it struck (${show(Pt)})`);
    const L = r.limbs || {}, Bw = r.blows || {};
    check(L.legHurt && L.pace === 0.75 && L.jump === false && L.armHurt && L.aim > 0.05 && L.shake > 0.01 && L.part === 'leftLeg' && L.armPart === 'rightArm' && L.left < 0.2,
      `a round through a limb puts it out of use at once: a leg slows them to ${L.pace} of their pace and stops them jumping, an arm takes ${L.aim} off their chance to hit and shakes your own aim; it mends in about ${L.minutes} minutes or with a bandage`);
    check(L.gore === 1 && Bw.gun === 1 && Bw.heavy > 0 && Bw.heavy < 0.6 && Bw.light === 0 && Bw.bite > 0 && Bw.bite < 1,
      `how bloody a wound is belongs to what made it: a round ${Bw.gun}, a bite ${Bw.bite}, a heavy fist ${Bw.heavy}, a jab ${Bw.light}`);
    const Gl = r.glow || {};
    check(Gl.near?.gun && Gl.near.box && !Gl.near.mug && Gl.near.width === Gl.near.full && Gl.fading?.gun && Gl.fading.width < Gl.near.width && !Gl.far?.gun && !Gl.far.box,
      `things worth picking up glow when you are near: the revolver and the rounds at 3 m (a pool of light ${Gl.near?.width} m wide), smaller at 7.5 m (${Gl.fading?.width} m), not at 12 m; a mug never (${show(Gl.near)})`);
    check(Gl.height < 0.6 && Gl.flat < 0.05 && Gl.additive && Gl.breathes?.[1] > Gl.breathes?.[0] + 0.2 && Gl.box?.group && Gl.box.parts >= 1 && Gl.shiny,
      `the glow is a pool on the ground with a spark ${Gl.height} m up at most (no beam), and it breathes (${show(Gl.breathes)}); the rounds are in a made box (${Gl.box?.parts} parts) and the revolver's steel shines`);
    check(Gl.take?.glowing && Gl.take.took === 'took' && Gl.take.rounds > 0 && Gl.take.inHands && Gl.take.handsEmpty && Gl.take.drawn >= 12 && Gl.take.errors === 0 && !Gl.take.lightLeft,
      `a glowing thing taken from beside it goes into the pack and the game goes on (it froze for good: Matt, Dec 18); so does one cleared away while in your hands (${show(Gl.take)})`);
    const H = r.held || {}, spread = Math.max(...['still', 'walk', 'run', 'strafe', 'up'].map((k) => (H[k]?.[1] ?? 9) - (H[k]?.[0] ?? 0)));
    check(H.shown && spread < 0.004, `the revolver stays in the hand: the grip is the same distance from the wrist standing, walking, running, stepping sideways and looking up (it moved ${spread.toFixed(3)} m at most; ${show(H)})`);
    const Bl = r.blood || {};
    check(/Leg/.test(Bl.leg?.part || '') && Bl.leg.flying > 5 && Bl.leg.landed && Bl.leg.marks >= Bl.leg.flying && Bl.leg.near && Bl.leg.onGround && Bl.leg.alive,
      `a round in the leg throws ${Bl.leg?.flying} drops of blood, and each leaves its mark on the ground where it lands (${show(Bl.leg)})`);
    check(Bl.leg?.hurt === 1 && Bl.limp?.lean > 0.05 && Bl.limp.moved > 2 && Bl.arm?.who && /Arm/.test(Bl.arm.part) && Bl.arm.hurt === 1,
      `shot in the leg they limp: leaning ${Bl.limp?.lean} onto it at each step; a round out to the side lands in the arm (${show({ limp: Bl.limp, arm: Bl.arm })})`);
    check(Bl.kill?.who && Bl.kill.down && Bl.kill.state === 'dead' && Bl.kill.pool && Bl.kill.growsTo > 0.3 && Bl.kill.grew > Bl.kill.from && !Bl.kill.off && Bl.kill.head && Bl.kill.lying === 0,
      `a body lies in a pool of blood that spreads (to ${Bl.kill?.growsTo} m); with the odds at nothing, nothing comes off (${show(Bl.kill)})`);
    // (D-090, Matt, Dec 18: a head shot off "should actually either explode like it might in real life or cave in".)
    check(Bl.head?.part === 'head' && Bl.head.off && Bl.head.hidden && Bl.head.burst && Bl.head.flying >= 8 && Bl.head.loose === 0 && Bl.head.stump && !Bl.head.saved && Bl.head.bits >= 8 && Bl.head.stillFlying === 0,
      `a killing round from close to bursts the head: it is gone, the neck ends in raw flesh, ${Bl.head?.flying} bits of it fly and ${Bl.head?.bits} lie where they fell, and none of it is a loose thing or kept in the save (${show(Bl.head)})`);
    const Cv = Bl.cave || {};
    check(Cv.part === 'head' && Cv.caved && !Cv.off && Cv.shown && Cv.ownShape && Cv.pits === 2 && Cv.marks >= 2 && Cv.moved?.points > 20 && Cv.moved.most >= 0.01 && Cv.moved.most <= 0.09 && Cv.then,
      `or the head caves in: it stays on, its own shape pressed in where the round went in and came out (${Cv.moved?.points} of its ${Cv.moved?.of} points moved, ${Cv.moved?.most} m at the most), raw flesh in both places, ${Cv.marks} marks of blood on the face and the back of the head; and another round to it bursts it (${show(Cv)})`);
    check(Bl.armOff?.off && /Arm/.test(Bl.armOff.part) && Bl.armOff.bone < 0.01 && Bl.armOff.boneAfter < 0.01 && Bl.armOff.verts > 60 && Bl.armOff.stump && Bl.legOff?.off && /Leg/.test(Bl.legOff.part) && Bl.legOff.bone < 0.01 && Bl.legOff.verts > 60,
      `or an arm at the elbow, or a leg at the knee: cut from their own shape (${Bl.armOff?.verts / 3} and ${Bl.legOff?.verts / 3} triangles), and it stays off while they lie there (${show({ arm: Bl.armOff, leg: Bl.legOff })})`);
    // D-086 (Matt, Dec 18: more gore): the wall behind a wound, marks on the body, limbs off the living, bodies that come apart.
    check(Bl.wall?.ground > 0.9 && Bl.wall.front !== null && Bl.wall.front < 0.4 && Bl.wall.made >= 2 && Bl.wall.counted === Bl.wall.made && Bl.wall.upright && Bl.wall.real && Bl.leg?.wounds >= 2 && Bl.leg.onBone,
      `a wound sprays the wall behind it (${Bl.wall?.made} marks standing up on it; the game's own ray finds the ground and a housefront ${Bl.wall?.frontAt} m along), and the round leaves its marks on the body, in and out (${show({ wall: Bl.wall, wounds: Bl.leg?.wounds, streaks: Bl.leg?.streaks })})`);
    const ML = Bl.maimLeg || {}, MA = Bl.maimArm || {};
    check(/Leg/.test(ML.part || '') && ML.maimed === ML.part && ML.off && ML.alive && ML.state === 'down' && ML.bleeding && ML.pumping > 0 && ML.health1 < ML.health0 && ML.later === 'down' && !ML.solid,
      `a round can take a leg off someone it does not kill: they go down, the stump pumps, they bleed (${ML.health0} to ${ML.health1} in a few seconds) and they do not get up (${show(ML)})`);
    check(Bl.finish?.onHurt && Bl.finish.who && Bl.finish.state === 'dead' && Bl.finish.dead && Bl.apart?.corpse && Bl.apart.headOff && Bl.apart.foreOff && Bl.apart.upperOff && Bl.apart.head === 'head' && /Arm/.test(Bl.apart.fore) && /Arm/.test(Bl.apart.upper),
      `a round into them where they lie finishes them, and a dead body comes apart under more: the head, a forearm, then the rest of the arm at the shoulder (${show({ finish: Bl.finish, apart: Bl.apart })})`);
    check(/Arm/.test(MA.part || '') && MA.maimed === MA.part && MA.off && MA.alive && MA.bleeding && !MA.brave && MA.state !== 'down' && MA.end === 'dead' && MA.counted === 'killing',
      `or an arm: they stay on their feet, with no fight left in them, bleeding as they go, and die of it, which is your killing (${show(MA)})`);
    check(Bl.limit?.lying <= Bl.limit?.most && Bl.limit.counted === Bl.limit.lying && Bl.limit.twice && Bl.dog?.flying > 0 && Bl.dog.pool === 1 && Bl.dog.off === 0,
      `never more than ${Bl.limit?.most} severed parts lie about (the oldest go), nothing comes off twice, and the dog bleeds (what it can lose is in tools/hurt-check.js) (${show({ limit: Bl.limit, dog: Bl.dog })})`);
    check(Bl.menu?.there && Bl.menu.was === 'on' && Bl.menu.off && !Bl.menu.off.on && Bl.menu.off.marks === 0 && Bl.menu.off.after === 0 && Bl.menu.off.sever && Bl.menu.on && Bl.newPlace?.before > 0 && Bl.newPlace.after === 0 && Bl.newPlace.lying === 0,
      `"Blood and gore" in the menu turns all of it off (what there was is wiped) and on again; a new place has none of the last one's blood (${show({ menu: Bl.menu, newPlace: Bl.newPlace })})`);
  }
};

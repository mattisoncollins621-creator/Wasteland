export default async ({ page2, check, fs }) => {
  // How you and the townsfolk move (D-083; Matt, Dec 17: "look over the movement of my character and the NPCs
  // around me... throwing punches... shooting... the pathfinding and the thinking"). Played out in the page by
  // tools/walk-check.js. (It measures; it cannot say how any of it feels.)
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../walk-check.js', import.meta.url), 'utf8'));
    const show = (o) => JSON.stringify(o);
    check(!r.error, `the movement check ran to its end${r.error ? ': ' + r.error : ''}`);
    const W = r.walk || {}, Rn = r.run || {};
    check(Math.abs(W.top - W.want) < 0.12 && W.firstFrame < W.top * 0.75 && W.to95 <= 0.4 && W.stopsIn <= 0.45 && Math.abs(Rn.top - Rn.want) < 0.2,
      `your pace is gathered and lost over a moment: ${W.firstFrame} m/s after the first frame, a walk of ${W.top} m/s within ${W.to95} s, stopped ${W.stopsIn} s after letting go; a run of ${Rn.top} m/s`);
    check(r.back <= W.top * 0.86 && r.back >= W.top * 0.7 && r.backRun <= r.back + 0.12 && r.side <= W.top * 0.97 && r.side >= W.top * 0.85,
      `backing up is slower (${r.back} m/s) and cannot be run (${r.backRun} m/s with the run key); stepping sideways is a little slower (${r.side} m/s)`);
    const J = r.jump || {};
    check(Rn.bob > 0.04 && Rn.bob < 0.075 && r.bobOff < 0.006 && J.air > 0.48 && J.air < 0.78 && J.high > 0.7 && J.high < 1.25 && J.dip > 0.015 && J.dip < 0.085 && r.air?.up && r.air.speed > 2,
      `the view moves ${Rn.bob} m with your steps at a run (and ${r.bobOff} m with it switched off); a jump is ${J.high} m high, ${J.air} s in the air, the view dips ${J.dip} m on landing, and letting go in the air you keep your way (${r.air?.speed} m/s)`);
    const Op = r.open || {};
    check(Op.street?.frames > 100 && Op.street.short === 0 && Op.kerb?.short === 0 && Op.street.went > 35 && Op.street.bumped + Op.kerb.bumped < 45 && Op.wall?.end.speed < 0.5 && Op.wall.end.pace < 1.5 && Op.wall.went < 8 && Op.wall.bumped > 20,
      `nothing stops you on open ground: running the street end to end ${Op.street?.short} frames of ${Op.street?.frames} fell short of your pace (${Op.street?.went} m run), and ${Op.kerb?.short} of ${Op.kerb?.frames} along the kerb (the solid world had to be asked again ${Op.street?.askedAgain} and ${Op.kerb?.askedAgain} times: each of those was a stop before); and a wall still takes your pace (${Op.wall?.end.pace} m/s left after running at one, ${Op.wall?.went} m from where you set off); steps short because something upright was in the way, a loose thing kicked along: ${Op.street?.bumped} and ${Op.kerb?.bumped}${[...(Op.street?.what || []), ...(Op.kerb?.what || [])].length ? ' (' + [...Op.street.what, ...Op.kerb.what].join('; ') + ')' : ''}`);
    const F = r.feet || {};
    check(Math.abs(F.walk) <= 0.1 && Math.abs(F.slowWalk) <= 0.1 && Math.abs(F.jog) <= 0.35 && Math.abs(F.womanWalk) <= 0.12 && Math.abs(F.womanJog) <= 0.4 && F.walkWas > 0.12,
      `feet stay where they are put: a foot on the ground moves ${F.walk} m/s under a walker, ${F.slowWalk} under a slow one, ${F.jog} under a jogger (it was ${F.walkWas} m/s under every walker; women ${F.womanWalk} and ${F.womanJog})`);
    // The runs (D-088; Matt, Dec 18: people running "are gliding or ice skating a little bit"). Before, at the
    // speeds people run: both feet off the ground at once for none of the time, the foot on the ground moving 4.0 m/s
    // under a sprinter, a foot lifted 12 cm jogging and 17 sprinting, and the shoulders turning 41 and 27 degrees each way.
    const Rj = r.runs?.jog || {}, Rs = r.runs?.sprint || {}, Rw = r.runs?.womanJog;
    check(Rj.slide <= 0.3 && Rs.slide <= 0.4 && Rj.air >= 0.15 && Rj.air <= 0.5 && Rs.air >= 0.3 && Rs.air <= 0.65 && Rj.lift >= 0.18 && Rs.lift >= 0.22 && Rj.bob >= 0.04 && Rj.bob <= 0.12 && Rs.bob >= 0.03 && Rs.bob <= 0.12 && (!Rw || Rw.slide <= 0.35),
      `running feet: the foot on the ground moves ${Rj.slide} m/s under a jogger and ${Rs.slide} under a sprinter (a woman jogging: ${Rw ? Rw.slide : 'none in this crowd'}); both feet are off the ground for ${Rj.air} and ${Rs.air} of the time; a foot lifts ${Rj.lift} m and ${Rs.lift} m; the hips rise and fall ${Rj.bob} m and ${Rs.bob} m; two steps take ${Rj.seconds} s and ${Rs.seconds} s`);
    check(Rj.turn <= 22 && Rs.turn <= 22 && r.gaits?.names === 'none walk walk jog jog walk jog jog sprint sprint jog jog' && r.gaits.rates.every((x, i) => i < 3 || i === 5 || (x >= 0.6 && x <= 1.5)) && r.far?.runner30 === 8 && r.far.walker30 === 4 && r.far.runner60 === 4,
      `a runner's shoulders turn ${Rj.turn} degrees each way jogging and ${Rs.turn} sprinting; which legs go with which speed: ${r.gaits?.names} (0.2, 1, 1.5, 2, 1.5, 1.2, 3 and 4.5 m/s, then flat out at 4.5, 3.4, 3 and 3.5); someone running 30 m off is animated in ${r.far?.runner30} frames of 8 (walking: ${r.far?.walker30}; running 60 m off: ${r.far?.runner60})`);
    const L = r.look || {};
    check(L.side?.off < 0.2 && Math.abs(L.side.turned) > 0.5 && L.close?.off < 0.25 && L.behind?.turned === 0 && L.far?.turned === 0 && L.notYet?.turned === 0 && L.glance,
      `people look at you: the head turns to within ${L.side?.off} radians of you from the side when they glance, and whenever you are close; not when you are behind them or 7 m off; and they glance in their own time (${show(L)})`);
    const Cy = r.cylinder || {};
    check(Cy.chambers === 6 && Cy.mid?.out > Cy.across * 0.6 && Cy.mid.shown >= 1 && Cy.mid.shown < 6 && Cy.mid.going === 6 && Cy.carried && Math.abs(Cy.shut) < 0.002 && Cy.full === 6 && Cy.loaded === 6 && Cy.turnsWithAShot === 1 && Cy.spent === 1,
      `the revolver's cylinder: loading, it swings ${Cy.mid?.out} m out to the left (it is ${Cy.across} m across) and the backs of the rounds show as they go in (${Cy.mid?.shown} of ${Cy.mid?.going} half way), each carried there in the left hand; it shuts with ${Cy.full} showing; and a shot turns it ${Cy.turnsWithAShot} chamber`);
    check(r.flee?.toward <= 1 && r.flee.gain > 3, `running from you they go away from you: ${r.flee?.toward} of ${r.flee?.of} came nearer first, and after 2 s they were ${r.flee?.gain} m further off on average`);
    check(r.punch?.hit && r.punch.wristFromHead <= 0.42 && r.reload?.shown && Math.abs(r.reload.x) < 0.8 && r.reload.y > -0.85 && r.reload.y < 0.6 && r.reload.ahead > 0.2 && r.reload.ahead < 0.7 && r.reload.left && r.sway?.most > 0.003 && r.sway.most <= r.sway.limit + 0.001 && r.sway.back < 0.004,
      `a jab from 1.05 m brings the wrist to ${r.punch?.wristFromHead} m from the middle of their head at worst (one hand and then the other: ${r.punch?.each}; it was 0.46 m); loading, the gun is in view (${show(r.reload)}); turning, the gun lags ${r.sway?.most} m and comes back`);
    check(r.springs && r.springs.most > 0.02 && r.springs.most < 1 && r.springs.left < 0.01, `after a knock the view settles even at ten frames a second: it swings ${r.springs?.most} radians at most and ${r.springs?.left} is left after two seconds (before, it grew by two thirds every frame below twelve frames a second)`);
    const Tn = r.town || {};
    check(Tn.people > 20 && Tn.worstTurn <= Tn.limit * 1.15 && Tn.longestStuck < 9 && Tn.jumps === 0,
      `forty seconds of the town at noon (${Tn.people} people): nobody turns faster than ${Tn.worstTurn} radians a second (the limit is ${Tn.limit}; it was whatever the frame allowed), nobody stands stuck behind another for longer than ${Tn.longestStuck} s (${Tn.steppedRound} stepped round someone; before, some stood over 20 s), nobody jumps (${Tn.jumps}${Tn.jumps ? ': ' + JSON.stringify(Tn.jumped) : ''})`);
  }
};

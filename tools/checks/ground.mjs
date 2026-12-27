export default async ({ page2, check, fs }) => {
  // Falls and fighting on the ground (D-091). Played out in the page by tools/ground-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../ground-check.js', import.meta.url), 'utf8'));
    const F = r.falls || {}, D = r.deaths || {}, T = r.trip || {}, G = r.ground || {}, O = r.groundOut || {}, A = r.fresh || {}, B = r.tired || {}, S = r.struckDown || {};
    check(!r.error && F.front?.clip === 'Hit_Knockback' && !F.front.prone && F.front.away > 0.4 && F.front.headUp < 0.4 && F.behind?.clip === 'Fall_Front' && F.behind.prone && F.behind.away > 0.5 && F.behind.headUp < 0.45 && F.side?.away > 0.4 && F.side.headUp < 0.4
      && D.behind?.limp && D.behind.away > 0.1 && D.behind.headUp < 0.6 && D.front?.limp && D.front.away > 0.3 && D.front.headUp < 0.6 && D.behind.state === 'dead',
      `people fall the way the blow goes: knocked down from in front they land on their back with their head ${F.front?.away} m beyond their feet away from it, from the side ${F.side?.away} m, and from behind forward onto their face, ${F.behind?.away} m; killed, they go limp, and their head comes to lie away from whoever did it: from behind ${D.behind?.away} m forward of where they stood, from in front ${D.front?.away} m back${r.error ? ' ' + r.error : ''}`);
    check(r.rise?.up && r.rise.headUp > 1.3 && !r.rise.prone && F.behind?.up === 'Rise_Front' && F.front?.up === 'LayToIdle', `someone lying face down gets up again from there (head ${r.rise?.headUp} m up afterwards)`);
    check(T.ran && T.tripped && T.clip === 'Fall_Front' && T.on > 0.5 && T.headUp < 0.45 && T.hurt > 1 && T.hurt < 6 && T.up,
      `a mug thrown at the legs of someone running trips them: forward onto their face ${T.on} m further on, ${T.hurt} health off, and they get up again (${JSON.stringify(T)})`);
    check(F.front?.touchable && F.front.low && G.locked && G.pitch < -0.6 && G.stoop && G.drop >= 0.5 && G.tall === 0.3 && G.midUp < 0.4 && G.landed && G.damage > 2 && G.hits >= 1 && G.stillDown,
      `locked on to someone knocked down, your view goes down to them (${G.pitch} radians); a blow takes you down on a knee beside them (eyes ${G.drop} m lower) and lands on them on the ground (${G.damage} health off) and they stay down longer (${JSON.stringify({ ...G, touchable: F.front?.touchable, low: F.front?.low })})`);
    check(O.state === 'down' && !O.dead && !O.alive && O.limp && O.moved < 0.5, `the blow that takes the last health of someone on the ground leaves them lying where they are, limp, knocked out and not dead (${JSON.stringify(O)})`);
    check(A.down && A.drop > 1.1 && A.roll > 0.4 && !A.canFight && A.low && A.helpless && A.moved < 0.1 && !A.attack && A.rose && A.dropAfter < 0.1 && A.spare && r.spared && r.guarded,
      `knocked down, your eyes go ${A.drop} m down and your view lies over; you cannot walk or strike; you get up, and for a moment after nothing floors you again; a blow taken on your guard never does (${JSON.stringify(A)})`);
    check(A.count >= 3 && A.count <= 8 && B.down && B.rose && B.count >= A.count * 1.6, `getting up takes ${A.count} taps of Space fresh and ${B.count} with no stamina left`);
    check(S.clip === 'Melee_Hook' && S.landed && S.hurt > 0 && S.stillDown, `while you are down, someone fighting you swings down at you and it lands (${JSON.stringify(S)})`);
  }
};

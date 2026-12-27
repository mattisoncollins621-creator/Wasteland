export default async ({ page2, check, fs }) => {
  // How things are thrown, the lantern's fire, people alight, and a crash as a distraction (D-091 build 2).
  // Played out in the page by tools/fire-check.js.
  {
    // (Fire as it was before the table, D-113: this check's numbers are the old rules'; the table has its own check.)
    await page2.evaluate(() => { window.__frWas = __wl.fireRules.on; __wl.fireRules.on = false; });
    const r = await page2.evaluate(fs.readFileSync(new URL('../fire-check.js', import.meta.url), 'utf8')).finally(() => page2.evaluate(() => { __wl.fireRules.on = window.__frWas; }));
    const T = r.throws || {}, over = (t) => t && t.style === 'overhand' && t.began && t.act === 'throw' && t.heldStill && t.took > t.wind - 0.06 && t.took < t.wind + 0.2 && t.up > 0.2 && t.tumble > 6 && t.flat < 4 && t.speed > 8 && t.flying;
    check(!r.error && over(T.bottle) && over(T.mug) && T.plate?.style === 'flick' && T.plate.began && T.plate.heldStill && T.plate.side < -0.15 && T.plate.flat > 15 && T.plate.tumble < 4 && T.plate.speed > 8 && T.plate.took > T.plate.wind - 0.06 && T.plate.took < T.plate.wind + 0.2,
      `a throw is drawn back and let go a moment later: a bottle and a mug go overhand (up ${T.bottle?.up} m beside your head, away after ${T.bottle?.took} s, tumbling end over end at ${T.bottle?.tumble} radians a second); a plate is flicked from across your body (${T.plate?.side} m to the left first, away after ${T.plate?.took} s, spinning flat at ${T.plate?.flat})${r.error ? ' ' + r.error : ''} (${JSON.stringify(T)})`);
    const F = r.fire || {};
    check(r.noFire?.fires === 0 && r.noFire.sound === 'breakLantern' && F.fires === 1 && F.sound === 'breakLanternFire' && F.far > 1.5 && F.cards >= 15 && F.parts?.pools === 1 && F.parts.tongues >= 10 && F.parts.smoke >= 4 && F.parts.flashes === 1 && F.hurtYou > 3 && F.hurtYou < 12 && r.walkedIn?.alight && r.walkedIn.flames && r.walkedIn.legsFirst && r.burnedOut?.fires === 0 && r.burnedOut.marks >= 1,
      `a thrown oil lantern that breaks starts a small fire when its oil catches (${F.far} m off, with its own sound, drawn as a pool of burning oil with ${F.parts?.tongues} tongues of flame standing in it, ${F.parts?.smoke} lumps of smoke, sparks, and a flash as it catches: ${F.cards} pieces) and none when it does not; standing in it costs ${F.hurtYou} health a second; someone who walks into it is alight from the feet up; it burns out and leaves a scorch (${JSON.stringify({ noFire: r.noFire, fire: F, walkedIn: r.walkedIn, burnedOut: r.burnedOut })})`);
    const A = r.alight || {};
    check(A.alight && A.state === 'burn' && A.phase === 'run' && !A.water && A.spread0 < 0.1 && A.clip === 'Panic_Run' && A.ranFar > 1 && A.flames && A.fires === 0 && A.roll > 9 && A.untouchable && A.bystanderRan && A.how === 'rolled'
      && A.spread > 0.12 && A.spread < 0.6 && A.hurt > 5 && A.hurt < 40 && A.burns >= 1 && A.char > 0.03 && A.alive && A.up && !A.stillAlight && A.tilt < 0.05,
      `a lantern thrown at someone sets them alight where it lands: the fire starts small (${A.spread0} of the way over them), they run about in panic (${A.ranFar} m), throw themselves down and roll over and over; the roll puts it out with the fire ${A.spread} of the way over them, ${A.hurt} health gone, and they get up with ${A.burns} patches of burned flesh; no fire is left under them, nothing else lands on them as they roll, and whoever stood near runs (${JSON.stringify(A)})`);
    const E = r.engulfed || {};
    check(E.died && E.rolls >= 2 && E.runs >= 2 && E.secs > E.engulf && E.mean > 0.95 && E.burningOn && E.outAfter && E.burns >= E.most - 4 && E.char > 0.85 && E.lying < 0.5 && E.crime === 'killing' && E.cardsMost >= 24 && E.skin === 1 && E.tonguesMost >= 24 && E.glow > 0.5 && E.glowAfter === 0,
      `someone whose rolls do not put it out is up and running again and down again (${E.rolls} rolls), the fire spreading all the while, a skin of fire on them with up to ${E.tonguesMost} soft flames standing on it; after ${E.secs} s it is all over them and they die of it; the body burns on and is left with ${E.burns} patches of burned flesh, ${E.char} of the way to black, and it is a killing (${JSON.stringify(E)})`);
    const K = r.killed || {};
    check(K.dead && K.secs < 3 && K.spreadAtDeath < 0.9 && K.burning && K.spreadAfter >= 1 && K.outAfter && K.burns >= 10 && K.lying < 0.5,
      `fire kills: someone with almost no health left, set alight, is dead in ${K.secs} s, not knocked out, and the body burns on until the fire is all over it (${JSON.stringify(K)})`);
    const Tk = r.taken || {};
    check(Tk.lit && Tk.alight && Tk.gone && Tk.stops && Tk.out && Tk.runs, `somebody alight who goes through a door takes the fire with them, and nothing touches the body they no longer have (${JSON.stringify(Tk)})`);
    const Wt = r.water || {};
    check(Wt.spots > 3 && Wt.goal && Wt.phases === 'run' && Wt.out && Wt.how === 'water' && Wt.deep >= 0.35 && Wt.alive && Wt.steam,
      `someone set alight near the water runs for it and is put out the moment they are ${Wt.deep} m deep in it, ${Wt.secs} s later, with a burst of steam (${JSON.stringify(Wt)})`);
    const G = r.drifter || {}, Dg = r.dog || {};
    check(r.glance?.heard && r.glance.turned > 0.3 && r.glance.stayed && G.stateWas === 'act' && G.went && G.nearest < 2.5 && G.back && !G.alarmed && Dg.went && Dg.there && Dg.nearest < 1.5,
      `a crash draws them: a townsperson turns their head to it (${r.glance?.turned} radians) and stays put; the drifter leaves his camp, walks to within ${G.nearest} m of where it was ${G.from} m off, and goes back without having seen you; the dog trots over and noses about (${JSON.stringify({ drifter: G, dog: Dg })})`);
  }
};

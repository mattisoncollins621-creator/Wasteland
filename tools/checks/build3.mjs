export default async ({ page2, check, fs, os, nodePath }) => {
  // Phase 2, build 3 (D-110): bodies that fall beside something solid, hauling out of the water, ladders you climb. tools/build3-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../build3-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  build 3 check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-build3-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && !r.cleanup && r.stage === 'done', `the build 3 check ran to its end (${r.stage})`);
    const H = r.haul || {}, hw = H.work || {}, hr = H.row || {}, hp = H.pier || {}, hq = H.quay || {};
    check(hw.started && hw.grounded && !hw.swimAfter && Math.abs(hw.above - 0.56) < 0.1 && hw.inSolid === 0 && hw.handOff < 0.05 && hw.prompt === H.want
      && hr.started && hr.grounded && !hr.swimAfter && Math.abs(hr.above - 0.19) < 0.1 && hr.inSolid === 0 && hr.handOff < 0.05 && hr.prompt === H.want,
      `Space in the water at a boat's side hauls you out onto it ("${hw.prompt}"): the work boat's deck (its edge ${hw.spot} m over the water; you stand ${hw.above} m over it) and a rowboat (its side ${hr.spot} m; you stand ${hr.above} m), the view inside nothing on the way (${hw.inSolid}, ${hr.inSolid} frames) and the hands on the edge as you rise (${hw.handOff}, ${hr.handOff} m off it)`);
    check(hp.swim && hp.spot == null && !hp.started && hp.swimAfter && hp.prompt !== H.want && hq.swim && hq.spot == null && !hq.started && hq.swimAfter && hq.prompt !== H.want,
      `the pier and the quay are too high to haul out onto (over ${H.reach} m): Space there does nothing and no prompt offers it (pier ${JSON.stringify({ spot: hp.spot, started: hp.started })}, quay ${JSON.stringify({ spot: hq.spot, started: hq.started })})`);
    const Ld = r.ladder || {}, up = Ld.up || {}, dn = Ld.down || {}, W_ = Ld.want || {};
    check(Ld.ladders >= 3 && Ld.promptUp === W_.up && Ld.nearUp === 'up' && Ld.eTook && Ld.promptOn === W_.on && Ld.promptDown === W_.down && Ld.nearDown === 'down' && Ld.eDown,
      `a ladder says what E does and E does it: from the water "${Ld.promptUp}", on it "${Ld.promptOn}", from the top "${Ld.promptDown}"`);
    check(Ld.climbedTo > 0.6 && Ld.hang < 0.005 && Ld.backDown > 0.3 && Ld.stickUp > 0.3 && Ld.lookMost <= Ld.numbers?.look + 0.01 && Ld.handsStay && Ld.blocked,
      `you climb it yourself: forward climbs (${Ld.climbedTo} m up the rungs), letting go you hang (moved ${Ld.hang} m in 20 frames), back goes down (${Ld.backDown} m), a controller's stick does the same (${Ld.stickUp} m); you look round ${Ld.lookMost} rad and no further; the gun and fists keys do nothing and there is no saving on it`);
    check(Ld.top?.over && Ld.top.onPier && Ld.top.grounded && up.inSolid === 0 && up.noHold === 0 && up.notRung === 0 && up.rungs?.length >= 4 && up.handOff < 0.08,
      `up and over the top onto the pier (${JSON.stringify(Ld.top?.at)}): a hand held on a rung of the ladder itself in every frame of the climb (${up.noHold} frames with neither; rungs ${JSON.stringify(up.rungs)}; ${up.handOff} m off its hold at most, with an arm of ${Ld.numbers?.arm} m), and the view inside nothing (${up.inSolid} of ${up.frames} frames)`);
    check(Ld.turned != null && Ld.turned < 0.06 && Math.abs(Ld.under - Ld.numbers?.stand) < 0.02 && Ld.letGo && Ld.notAtOnce && Ld.inWater && Ld.offBottom && dn.inSolid === 0 && dn.noHold === 0 && dn.notRung === 0,
      `from the top you turn round to it (${Ld.turned} rad off facing it at the end) and step down until your feet are ${Ld.under} m under the edge; Space lets go and you drop into the water; going down past the last rung lets go too (the view inside nothing: ${dn.inSolid} of ${dn.frames} frames; ${dn.noHold} with no hand held)`);
  }
};

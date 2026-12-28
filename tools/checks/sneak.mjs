export default async ({ page2, check, fs }) => {
  // Step 8's two sneaking additions (D-096; Matt, Dec 19). tools/sneak-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../sneak-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  sneak check error:', r.error || r.cleanup, 'at', r.stage);
    const N = r.notice || {}, B = r.bump || {}, K = r.wake || {};
    check(!r.error && !r.cleanup && r.stage === 'done' && N.stand0 > 0.3 && Math.abs(N.stand0 - N.stand100) < 0.45 && N.creep0 > 0.3 && N.creep100 > N.creep0 * 2 && N.creep100 > N.stand100 * 2,
      `Sneak slows how fast you are noticed while creeping: 4.5 m in front of someone at noon, Sneak 0 is seen in ${N.creep0} s of the game and Sneak 100 in ${N.creep100} s; standing, it is ${N.stand0} s and ${N.stand100} s whatever your Sneak`);
    check(B.standing?.noise === null && !B.standing.head && B.creeping?.noise === 'bump' && B.creeping.loud === B.of && B.creeping.head
      && K.was?.asleep && !K.was.senses && K.stillAsleep && K.half?.stirred && K.half.asleep && /^eli: “/.test(K.half.said) && K.noise === 'bump' && K.woken && K.senses && K.stillInBed && /You woke someone/.test(K.said),
      `knocking a loose thing while creeping makes a noise (heard to ${B.of} m): someone with their back to you turns their head; a sleeper half wakes and mumbles (${K.half?.said}), and at the next one soon after wakes where they lie and can see you ("${K.said}"); the same knock standing is no noise of its own`);
  }
};

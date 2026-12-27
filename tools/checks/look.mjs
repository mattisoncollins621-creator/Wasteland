export default async ({ page2, check, fs }) => {
  // The view when the game takes the mouse back (D-099). tools/look-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../look-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('      look-check: ' + (r.error || r.cleanup));
    const near = (a, b) => Array.isArray(a) && Math.abs(a[0] - b[0]) < 0.002 && Math.abs(a[1] - b[1]) < 0.002, none = (a) => near(a, [0, 0]);
    check(r.stage === 'done' && r.playing && r.freed && r.taken && r.shut && r.armed && near(r.ordinary, [-0.11, 0.044]) && none(r.first) && none(r.second) && near(r.third, [-0.11, 0.044])
      && none(r.spike) && near(r.afterSpike, [0.088, -0.022]) && none(r.atOnce) && near(r.later, [0.088, -0.022]) && r.dropped >= 9,
      `shutting the handbook does not throw the view about: the first two reports of movement after the game takes the mouse back are let go by (a jump of 430 across and 260 up turned the view ${JSON.stringify(r.first)}, the next ${JSON.stringify(r.second)}), ` +
      `the hand's own movement after them turns it as always (${JSON.stringify(r.third)}), nothing in the moment of taking it is believed (${JSON.stringify(r.atOnce)}), and one report of 2,400 across never is (${JSON.stringify(r.spike)})` +
      ` (taken ${r.taken}, armed ${r.armed}, ordinary ${JSON.stringify(r.ordinary)}, after the spike ${JSON.stringify(r.afterSpike)}, later ${JSON.stringify(r.later)}, ${r.dropped} let go)`);
  }
};

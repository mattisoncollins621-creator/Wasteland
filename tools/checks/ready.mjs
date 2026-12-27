export default async ({ page2, check, fs, os, nodePath }) => {
  // The game does not stop to make a paint's program in the middle of play (D-144). tools/ready-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../ready-check.js', import.meta.url), 'utf8'));
    if (r.error) console.log('  ready check error:', r.error, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-ready-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && r.stage === 'done' && r.held > 100 && [r.dusk, r.dawn, r.shot, r.limb, r.again].every((n) => n === 0) && r.kept && r.broken === 0, `every paint's program is made while a place loads and kept: none at the first dusk, for somebody shot, or for a limb off (${JSON.stringify(r)})`);
    check(r.freeze?.[0] && r.freeze[1] === 'input' && r.freeze[2], `the freeze log has a stall in it, with which part of the game it was (${JSON.stringify(r.freeze)})`);
  }
};

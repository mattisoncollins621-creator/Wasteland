export default async ({ page2, check, fs, os, nodePath }) => {
  // Phase 2, build 4 (D-113): the fireplace's fire on people, fewer flames far off, turned down in the sun. tools/build4-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../build4-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  build 4 check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-build4-check.json'), JSON.stringify(r, null, 1));
    check(!r.error && !r.cleanup && r.stage === 'done', `the build 4 check ran to its end (${r.stage})`);
    const Fl = r.flames || {}, Su = r.sun || {};
    check(r.table?.on === true && r.table.style === 'B' && Fl.near >= 24 && Fl.tongues === 0 && Fl.meshes === 1 && Fl.skinNear === 1,
      `someone engulfed wears the fireplace's fire (style ${r.table?.style}, with the fire-damage table on): the soft skin of fire and ${Fl.near} soft flames, all of them one mesh (${Fl.meshes}), and no solid tongues on them (${Fl.tongues})`);
    check(Fl.mid > 0 && Fl.mid < Fl.near * 0.7 && Fl.far === 0 && Fl.skinFar === 1,
      `further off they cost less: ${Fl.mid} flames past ${20} m, none past ${36} m, where the skin of fire alone is drawn`);
    check(Su.noon > 0.95 && Su.night === 0 && Su.inside === 0 && Su.down > 0.2 && Su.down < 0.5,
      `in full sun the flames are turned down by ${Su.down} of their brightness (sunlit ${Su.noon}); not at night (${Su.night}) or indoors (${Su.inside})`);
  }
};

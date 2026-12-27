export default async ({ page2, check, fs, os, nodePath }) => {
  // The new Jonah and Wren (D-130). tools/base-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../base-check.js', import.meta.url), 'utf8')), J = (o) => JSON.stringify(o);
    if (r.error) console.log('  base check error:', r.error, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-base-check.json'), J(r));
    check(!r.error && r.stage === 'done', `the check of the new Jonah and Wren ran to its end (${r.stage})`);
    const D = r.draws || {}, Cl = r.collars || {}, Pi = r.pictures || {}, Fr = r.freed || {}, Ol = r.old || {}, Cr = r.crowd || {}, sum = (a) => (a || [0, 0, 0]).reduce((x, y) => x + y, 0);
    check(D.looks === 98 && D.most === 2 && D.body <= 7200 && D.head <= 3400 && D.far < 0.35, `Jonah and Wren are two things to draw whatever they wear: ${D.looks} sets of clothes, haircuts and beards, ${D.body} triangles in a dressed body at most and ${D.head} in a head with its hair and beard (${J(D)})`);
    const Ei = r.eight || {}; check(Ei.n === 11 && Ei.most === 2 && Ei.body <= 8700 && Ei.head <= 3500 && Ei.far < 0.35 && Ei.kept && Ei.faces === 11, `the eleven named people on these bodies (the watch too, since D-149), with faces, clothes, hats and glasses of their own, are two things to draw too, and their pictures are kept for the whole game (${J(Ei)})`);
    check(Cl.seen === 255 && Cl.through < 25, `no skin comes through a collar, standing, running, crouching, swimming or sitting (${Cl.seen} views of the tops and the watch's jacket; ${Cl.through} pixels of 40,000 at worst, 406 before it was mended)`);
    check(sum(Pi.fair) > 480 && sum(Pi.dark) < 200 && sum(Pi.black) < 170 && sum(Pi.blond) > 340 && Pi.shared && Pi.changed > 0.1 && Pi.changed < 5, `a face is painted in the skin and hair asked for, with its scar and tattoo, and two who look alike share one picture (${J(Pi)})`);
    check(Fr.during > Fr.before + 30 && Fr.after <= Fr.before + 2, `thirty of them made and thrown away leave nothing on the graphics card (${J(Fr)})`);
    check(J(Ol.f) === '["wren","braids","auburn","heavy",5,0.4,"sweater","wool"]' && J(Ol.m) === '["jonah","bald","mustache","coat"]' && Ol.same && Ol.mine, `a character from an older save is moved over to them: as tall and as broad, the face's own shape, the nearest hair, beard and clothes (${J(Ol)})`);
    check(Cr.people?.[0] === 24 && Cr.people[1] === 24 && Cr.ours === 2 && Cr.ours <= Cr.theirs && Cr.walked > 3, `a crowd of them in town takes ${Cr.ours} draws a person where the townsfolk take ${Cr.theirs}, and walks about like anybody (${J(Cr)})`);
  }
};

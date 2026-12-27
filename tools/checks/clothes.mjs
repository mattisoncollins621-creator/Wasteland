export default async ({ page2, check, fs, os, nodePath }) => {
  // Clothes and armor (phase 4, build D, D-148). tools/clothes-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../clothes-check.js', import.meta.url), 'utf8'));
    if (r.error) console.log('  clothes check error:', r.error, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-clothes-check.json'), JSON.stringify(r, null, 1));
    const J = JSON.stringify, Pg = r.pages || {}, St = r.stops || {}, Wo = r.worn || {}, Ly = r.lying || {}, Sd = r.said || {}, Do = r.doors || {};
    check(!r.error && r.stage === 'done', `the clothes check ran to its end (${r.stage})`);
    check(r.first?.same && r.first.gear.pack === 'satchel' && r.saved?.gear && r.saved.bare && r.saved.dropped, `a new game starts in the clothes chosen on the page where you are made (${r.first?.seen}); what you wear is kept in a save, and a save from before there were clothes puts those on (${J(r.saved)})`);
    check(Pg.heads === 'Top|Pants and boots|Armor|Hat|Gloves' && Pg.lines === 16 && Pg.over === 'What You’re Wearing' && Pg.shown && Pg.put === 'Put it on' && /Rust work coat \(wearing it\)/.test(Pg.line) && !Pg.was && Pg.acts === 'Take it off|Drop' && /A canvas work coat the color of rust, so nobody can tell when it’s dirty\./.test(Pg.about) && /Armor 5 ▲ 2 more than your navy sweater/.test(Pg.about),
      `the Pack's clothes are listed by where they are worn (${Pg.heads}), each says what it stops beside what you have on, and "Put it on" puts it on (${Pg.acts})`);
    check(Pg.onlyWorn && Pg.changed && Pg.drawn && Math.abs(Pg.turned - 0.79) < 0.12 && Pg.green > 60 && Pg.paper > 500 && Pg.gone && /What You’re Wearing/.test(Pg.you) && /HatCompany security helmetTopRust work coatArmorCompany security vestGlovesWork glovesPants and bootsCanvas pantsBagnothing/.test(Pg.you) && Pg.you.includes(`Armor ${Pg.armor}`),
      `the turning figure shows only what is worn, never what is picked, and turns (${Pg.turned}); the You page has it too, with each place named; it is thrown away when the book shuts`);
    check(Pg.after === 'coat,canvas,vest,helmet,work' && Pg.draws === 2 && Pg.glove && r.bare?.seen === 'none,none,,,' && r.bare.armor === 0 && r.bare.hand, `what you wear is what you see on yourself once the book is shut (${Pg.after}), gloves on your own hands too, still two draws; with nothing on you are in an undershirt and drawers (${r.bare?.seen})`);
    check(r.marks?.bare === 'true,true' && r.marks.work === 'false,false' && r.marks.fingerless === 'false,false', `the thief's hook and any mark on a hand are hidden while gloves are on (${J(r.marks)})`);
    check(r.sets?.n === 40 && r.sets.bad.length === 0, `every top, or none, goes under every kind of armor on both bodies, in two draws (${r.sets?.n} sets, ${J(r.sets?.bad)})`);
    check(St.none?.every((v) => v === 100) && St.coat?.[0] < 95 && St.coat[1] === St.coat[0] && St.coat[2] === 100 && St.shirt?.[1] === 100 && St.vest?.[0] < 56 && St.vest[1] === 100 && St.vest[2] === 100 && St.helmet?.[0] < 60 && St.helmet[1] === 100 && St.apron?.[0] < 80 && St.apron[1] === 100 && St.diver?.[1] < St.diver[0] && St.diver[2] < 80 && St.worn > St.vest[0] + 8 && St.worn < 75 && St.fire === 100 && St.back?.join() === 'true,false',
      `armor stops a blow where it covers you, and nowhere else: of 100, the vest lets ${St.vest?.[0]} through to the body and all of it to an arm; the helmet ${St.helmet?.[0]} to the head; the apron ${St.apron?.[0]} from in front and ${St.apron?.[1]} from behind; the diver's jacket ${St.diver?.[0]}, or ${St.diver?.[1]} of a club; a vest worn right through ${St.worn}; none of it helps in a fire`);
    check(Wo.first > 8 && Wo.first < 60 && Wo.second > Wo.first && Wo.told === 'Your Company security vest is getting beat up. It won’t stop as much now.' && Wo.told2 === 'Your Company security vest is badly beat up. It still helps some, but it needs fixing.' && /^company_vest\|w=7\d$/.test(Wo.key) && Wo.legs,
      `armor wears by what lands on it (${Wo.first} hard blows, then ${Wo.second}), and says so in the Story chat's words ("${Wo.told}")`);
    check(Wo.begun && Wo.kind === 'company_vest' && Wo.off && Wo.shown === 'company_vest' && /^company_vest/.test(Wo.on || '') && Wo.on !== Wo.key && Wo.back === 'vest' && Wo.kits === 1, `to be fixed it comes off, is worked on in your hands, and goes on again (${Wo.key} to ${Wo.on})`);
    check(Ly.pier === 'company_helmet:,company_vest:,diver_jacket:,leather_apron:' && Ly.store === 'canvas_pants,denim_pants,fingerless_gloves,knit_cap,navy_sweater,oiled_jacket,patched_pants,red_shirt,rust_coat,wool_pants' && Ly.his && Ly.up && Ly.sizes === '',
      `the four tops, four pairs of pants, the knit cap and the fingerless gloves are in the store and Amos's; the armor is on the pier to try out, and nobody's; each as large as it is drawn (${Ly.sizes || 'all'})`);
    const seven = 'odessa,eli,lottie,junie,faye,gus';
    check(Sd.names === seven && Sd.again === null && Sd.shared >= 3 && Sd.green === 'odessa,eli,lottie,amos,junie,faye,gus' && Sd.once === 'true,false' && Sd.noHelmet && Sd.vestLines >= 3 && Sd.plain,
      `out in your underclothes, or in the Company's green, the seven say their own line first (Amos his only in the store: ${Sd.names}), strangers a shared one (${Sd.shared} heard), nobody twice in a day, and the green once a day; of other clothes nobody says anything`);
    check(Do.ready && Do.here === 'town' && Do.dark && /^Loading /.test(Do.words) && Do.lifting && Do.hidden && Do.more <= 4, `through a door the view goes dark for a blink and comes up again; the insides' drawing programs are made ahead, while the handbook is open, and next to none is left for the first time in (${J(Do)})`);
  }
};

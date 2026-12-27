export default async ({ page2, check, fs, os, nodePath }) => {
  // The fix pass (D-122): the drag's end, the walks, the faces, the narrow gap, hands on the work, the crates. tools/fixes-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../fixes-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  fixes check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-fixes-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o);
    check(!r.error && r.stage === 'done', `the fixes check ran to its end (${r.stage})`);
    const Wa = r.walks || {}, wk = (n, most) => { const w = Wa[n]; return w && w.stand < most && w.hips > 0.88 && w.planted !== null && Math.abs(w.planted - w.pace) < 0.13; };
    check(wk('Walk_Loop', 20) && wk('Walk_F_Loop', 20) && wk('Walk_Carry_Loop', 24) && Wa.Walk_Loop.swing < 78,
      `people walk upright (D-122; before it their knees were bent 16 to 37 degrees with their weight on them): the leg stood on is bent ${Wa.Walk_Loop?.stand} degrees, the women's ${Wa.Walk_F_Loop?.stand} and carrying ${Wa.Walk_Carry_Loop?.stand}, and the foot that is down goes back at the pace they are moved by (${J(Wa)})`);
    const Fa = r.faces || {};
    check(Fa.random === 80 && Fa.kinds > 70 && Fa.met?.length === 11 && Fa.town === 4 && JSON.stringify([Fa.moved, Fa.movedF]) === '[["jonah","bald","mustache"],["wren","bun","grey"]]',
      `the creator makes only Jonah and Wren (${Fa.kinds} different ones in 80 random looks, ${Fa.met?.length} haircuts either can wear), the four older faces are the townsfolk's only, and a look from before them is moved over with its hair and beard (${J(Fa)})`);
    const Ga = r.gap || {};
    check(Ga.got === 2 && Ga.secs < 25 && Ga.near > 0.4 && Ga.unreachable === 0,
      `two people who meet in a gap one of them wide both get by, one stepping aside (in ${Ga.secs} s, never nearer than ${Ga.near} m), and of ${Ga.strolls} places people were sent for a stroll ${Ga.unreachable} could not be reached${Ga.got === 2 && Ga.secs < 25 ? '' : ' ' + J(Ga.saw)}`);
    const Dg = r.drag || {}, Li = r.limbs || [];
    check(Dg.held && Dg.still && Dg.went > 2 && Dg.off < 0.25 && Dg.rest && Dg.high < 0.45,
      `after eleven seconds of dragging somebody (${Dg.went} m, your hands ${Dg.off} m short of their wrists at worst) you let go and they fall and lie still: no hand, elbow or foot more than ${Dg.high} m off the ground (it was three quarters of a metre, frozen: ${J(Dg)})`);
    check(Li.length === 2 && Li.every((l) => l.hold), `a severed arm or leg has a place of its own to be held by (${J(Li)})`);
    const Wo = Object.entries(r.work || {}), rows = Wo.flatMap(([p, v]) => v.rows.map((q) => ({ ...q, place: p }))), bad = rows.filter((q) => !(q.on && q.short < 0.12 && q.tools === q.shown && q.left === 0));
    check(rows.length >= 22 && bad.length === 0 && Wo.every(([, v]) => v.still.every((n) => /^Idle_/.test(n))),
      `at every one of the ${rows.length} places where somebody works in the town, the pub, the store and the house, their hands are on the thing (${[...new Set(rows.map((q) => q.do))].join(', ')}; ${Math.max(...rows.map((q) => q.short))} m off at worst), with what they use in them and put away after; and where there is nothing to do, they stand (${J(bad)})`);
    const Er = r.errand || {};
    check(Er.before?.join() === '2,0' && Er.takes && Er.taken?.[0] === 1 && Er.taken[1] && Er.walks && Er.sets && Er.after?.join() === '1,1,false' && Er.both === 0 && Er.off < 0.3 && Er.at === 'quay-handcart',
      `somebody fetching a crate takes it up from where it stands and sets it down where it goes, both hands on it all the way (${Er.off} m off at worst), and there is never one too many (${J(Er)})`);
    check(Er.took && Er.byE?.length === 2 && Er.byE.every((q) => q.seen && q.held && !q.placed && q.off < 0.9) && Er.inCart === 4 && Er.cartLeft === 3 && Er.gone === 0 && Er.without?.[0] === 'walk' && Er.without[1] === false && Er.watched === 0 && Er.unseen === 1 && Er.day?.join() === '1,1,4,0',
      `those crates are real: you can take one with E, off a stack or out of a handcart (${J(Er.byE)}), and then they go without; and none comes or goes while you are looking (${Er.watched} then, ${Er.unseen} with your back turned)`);
    const Fw = r.wood || {}, one = ['raise', 'strike', 'stuck', 'work', 'park', 'reach', 'lift', 'toPile', 'lay', 'rise', 'toLogs', 'take', 'raiseLog', 'toBlock', 'stand', 'look', 'grip', 'free', 'ready', 'raise'];
    check(Fw.start?.join() === '9,6,true' && Fw.splits === 2 && Fw.two && Fw.apart > 0.3 && Fw.flat < 0.75 && Fw.after?.join() === '8,8' && one.every((p, i) => Fw.phases[i + Fw.phases.indexOf('raise')] === p) && Fw.sounds?.axeChop >= 3 && Fw.sounds.woodFall >= 3,
      `splitting firewood (D-123) splits it: the log falls in two halves (${Fw.apart} m apart), they are laid on the pile (${Fw.start?.[1]} halves, then ${Fw.after?.[1]}) and the next log is taken and stood on the block (${Fw.start?.[0]} whole, then ${Fw.after?.[0]}), with a sound for each blow and each fall (${J(Fw.sounds)})`);
    check(Fw.slip < 0.03 && Fw.off < 0.16 && Fw.floats < 0.05 && Fw.knees > 80 && Fw.turns > 0.9,
      `and it is done with the whole body: feet planted (${Fw.slip} m), stepping round to each pile, knees bent to the ground (${Fw.knees} degrees), hands on the axe and the wood (${Fw.off} m off at worst) and what is carried in them (${Fw.floats} m)`);
    check(Fw.stays === 'act' && Fw.leaves?.[1] === 0 && Fw.leaves[2] === false && Fw.leaves[3] && Fw.dropped?.[0] === 'flee' && Fw.dropped[1] && Fw.dropped[2] < 0.12 && Fw.dropped[3] && Fw.lies && Fw.tidied && Fw.drawn?.join() === '10,6',
      `sent away in the middle of it they finish the log first; frightened off, the axe falls and lies there until nobody is looking (${J({ stays: Fw.stays, leaves: Fw.leaves, dropped: Fw.dropped, lies: Fw.lies, tidied: Fw.tidied, drawn: Fw.drawn })})`);
  }
};

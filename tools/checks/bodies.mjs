export default async ({ page2, check, fs, os, nodePath }) => {
  // Phase 4, build 1 (D-119): limp bodies, bodies that stay, pockets and searching, dragging, the sisters. tools/bodies-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../bodies-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  bodies check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-bodies-check.json'), JSON.stringify(r, null, 1));
    const J = (o) => JSON.stringify(o);
    check(!r.error && !r.cleanup && r.stage === 'done', `the bodies check ran to its end (${r.stage})`);
    const Ft = r.town || {}, Fp = r.pub || {};
    check(Ft.cases >= 10 && Ft.solid >= 5 && Ft.inSolid === 0 && Ft.notLimp === 0 && Ft.nan === 0 && Ft.high === 0 && Fp.cases >= 4 && Fp.solid >= 2 && Fp.inSolid === 0 && Fp.notLimp === 0 && Fp.nan === 0,
      `knocked out or killed, people go limp and fall against what is really there: in the street ${Ft.cases} (${Ft.solid} of them beside a wall or a post) and in the pub ${Fp.cases} (${Fp.solid}), and no bone of any of them came to rest inside something solid (${Ft.inSolid} and ${Fp.inSolid}${Ft.worst || Fp.worst ? ': ' + (Ft.worst || Fp.worst) : ''}); every one lies low and still, each pushed the way with room to lie (${Ft.clear} and ${Fp.clear} had room)`);
    const Cp = r.cap || {}, Ri = r.rise || {};
    check(Cp.most === Cp.limit && Ft.moving <= Cp.limit && Fp.moving <= Cp.limit && Cp.allLimp && Cp.low === 8 && Cp.clipFalls === 4 && Cp.timers && Cp.down?.[0] >= 100 && Cp.down[1] <= 140,
      `eight knocked out in the same moment: ${Cp.most} fall as ragdolls (never more than ${Cp.limit} move at a time) and the other ${Cp.clipFalls} by the fall's clip, nobody is stopped half way down (${Cp.low} of 8 lie low), and they are out for about two minutes (${Cp.down?.join(' to ')} s; Matt's card)`);
    check(Ri.up === Ri.of && Ri.of === 8 && Ri.clipsRight && Ri.headUp > 1.2 && Ri.far < 1.7 && Ri.health,
      `the knocked out get up from where they landed: ${Ri.up} of ${Ri.of} on their feet again (${Ri.backs} from their backs, the rest from their faces, each by the clip for how they lay), heads ${Ri.headUp} m up, standing within ${Ri.far} m of where their hips lay`);
    const Cr = r.crate || {}, St = r.stairs || {};
    check(Cr.hard >= Cr.flatAt && Cr.state === 'down' && Cr.flat && Cr.limp && Cr.alive && Cr.low < 0.7 && Cr.upAgain && Cr.after !== 'down' && Cr.mug && !Cr.mug.limp && Cr.mug.hard < Cr.flatAt,
      `a thrown crate that lands (as hard as ${Cr.hard}; ${Cr.flatAt} or more knocks flat) puts someone on the ground limp, alive, their head ${Cr.low} m up; they get up and go on (${Cr.after}); a mug (${Cr.mug?.hard}) does not`);
    check(St.top && St.fell > 0.45 && St.along > 0.6 && St.limp, `killed on the pub's stairs and sent down them, a body tumbles down: ${St.fell} m lower and ${St.along} m along (${J(St)})`);
    const Dg = r.dog || {}, Fo = r.follow || {};
    check(Dg.none || (Dg.state === 'dead' && Dg.began && Dg.rested && Dg.finite && Dg.highest < 0.8 && Dg.kept?.dead && Dg.kept.limp && Dg.kept.at < 0.3 && Dg.kept.saved === 1),
      `the dog goes limp too (${Dg.parts} parts), comes to rest whole and low (${Dg.highest} m at its highest), and lies there still, as it lay, after you have been through a door and back (${J(Dg)})`);
    check(Fo.fireAt != null && Fo.fireAt < 1.2 && Fo.pooled && Fo.marks >= 1 && Fo.legless && Fo.limp,
      `fire, blood and a lost limb follow the body: someone alight and killed burns where they come to lie (the fire ${Fo.fireAt} m from their hips), the blood pools there, and a leg taken off a body is no longer a part of it when it is moved again (${J(Fo)})`);
    const Sy = r.stay || {}, Sv = r.saved || {}, La = r.later || {};
    check(Sy.kept === 2 && Sy.one && Sy.dead && Sy.out && Sy.where?.[0] < 0.35 && Sy.where[1] < 0.35 && Sy.out2,
      `bodies stay: through a door and back, the dead one and the one knocked out lie where they lay, as they lay (heads ${Sy.where?.join(' and ')} m from where they were), each there once (${J(Sy)})`);
    check(Sv.ok && Sv.v === 10 && Sv.lying === 2 && Sv.dead && Sv.out && Sv.where?.[0] < 0.35 && Sv.where[1] < 0.35,
      `and in a save (version ${Sv.v}): loaded, both lie as they lay (${Sv.where?.join(' and ')} m)`);
    check(La.outUp && La.recGone && La.deadThere && La.notOut, `two game hours later the one knocked out is up and about, and the dead one lies there still (${J(La)})`);
    const Lo = r.loot || {};
    check(Lo.table?.odessa?.money === 8 && Lo.table.odessa.items?.join(',') === 'key_seabreeze,catch_tally,folding_knife,gull_feather' && Lo.table.drifter?.money === 20 && Lo.table.names === 10 && Lo.onSheet === Lo.had?.money && Lo.had.money <= 4,
      `people carry what is theirs: the Story lock's table for the named (Odessa: ${Lo.table?.odessa?.money} Betties, ${Lo.table?.odessa?.items?.join(', ')}; the drifter ${Lo.table?.drifter?.money}), a few Betties for anyone else (${Lo.had?.money})`);
    check(/Townsperson: E search, hold E drag/.test(Lo.prompt || '') && Lo.at && Lo.open && Lo.paused && Lo.steal && Lo.lines?.length === 2 && Lo.pad?.walk?.n >= 3 && Lo.pad.walk.unreachable?.length === 0 && Lo.pad.walk.skipped === 0 && Lo.pad.on === 'money' && Lo.pad.money === Lo.betties && Lo.pad.left?.join() === 'bottle',
      `looking at someone knocked out the play screen says "${Lo.prompt}"; a tap of E opens the page on their pockets, with the game paused; a controller reaches everything on it (${Lo.pad?.walk?.n} things, none skipped) and A on a line takes it (${Lo.pad?.money} Betties)`);
    check(Lo.page?.head === 'Townsperson, knocked outIs Your Neighbor Resting?“A good neighbor always stops to check.”' && Lo.page.note === 'This is theirs. Taking it is stealing if anyone sees you, and it will be marked as stolen.' && /All the money they have on them\.$/.test(Lo.page.about) && Lo.page.empty === 'Their pockets are empty.'
      && Lo.free?.note === 'They came after you first. Taking this isn’t stealing.' && r.collect?.slip?.plain === 'Someone found the body.' && r.collect.slip.small === '“Housekeeping is on the way!”' && r.collect.named === 'Someone found Eli Pruitt’s body.' && r.drag?.snag === 'Something’s in the way. You lost your grip.',
      `the search page and the lines about bodies are the plan doc's words (Phase 4 words, part 1, final Dec 22; D-123) (${J({ page: Lo.page, free: Lo.free?.note, slip: r.collect?.slip, named: r.collect?.named, snag: r.drag?.snag })})`);
    check(Lo.took >= 1 && Lo.stolen === 2 && Lo.plain === 0 && Lo.count === 2 && Lo.unseen && /Nobody saw/.test(Lo.told || '') && Lo.empty === 0 && Lo.words === 'stolen' && Lo.packSays && Lo.dropped && Lo.again === 2,
      `what is taken from a townsperson is marked stolen ("${Lo.words}": 2 bottles on a line of their own in the pack, which says so), unseen it costs nothing ("${Lo.told}"), and a stolen thing put down and picked up again is still stolen (${Lo.again})`);
    check(Lo.seen?.seen >= 1 && /Someone saw/.test(Lo.seen.told || '') && Lo.seen.moved < 0 && Lo.seen.stolen === 1 && Lo.free?.had === 20 && Lo.free.take && !Lo.free.theft && Lo.free.goods === 1 && Lo.free.marked === 0 && /drifter/i.test(Lo.free.name || '') && Lo.padShut && Lo.robbed === 0 && Lo.refilled === Lo.had?.money,
      `seen at it, it is theft (standing ${Lo.seen?.moved}); from the drifter, who was trying to kill you, it is free and unmarked; B shuts the page; someone robbed has no Betties for ${3} days, then ${Lo.refilled} again`);
    const Dr = r.drag || {}, Th = Dr.through || {};
    check(Dr.atBody && Dr.held && /Dragging Townsperson: E let go/.test(Dr.prompt || '') && Dr.went > 2 && Dr.still && Dr.came > 1.2 && Dr.behind < 1.9 && Dr.pace < Dr.walk * 0.5 && Dr.pace > Dr.walk * 0.18,
      `E held takes hold of a body ("${Dr.prompt}"): walking ${Dr.went} m with it, it came ${Dr.came} m along behind (${Dr.behind} m from you at the end), at ${Dr.pace} m/s (a walk is ${Dr.walk}; no running)`);
    check(Dr.two?.hands === 2 && Dr.two.parts?.length === 2 && Dr.two.short?.every((v) => v < 0.12) && Dr.look?.turned > 2.8 && Dr.look.still && Dr.look.bodyMoved < 0.3,
      `it takes both hands (Matt, Dec 22): one on each of ${(Dr.two?.parts || []).join(' and ')}, the arms reaching them (${(Dr.two?.short || []).join(', ')} m short standing still); and you can look right round behind you (${Dr.look?.turned} radians) with the body staying where it is (${Dr.look?.bodyMoved} m)`);
    const Ca = r.carried || {};
    check(Ca.still !== null && Ca.still < 0.03 && Ca.walk?.seen > 5 && Ca.walk.worst < 0.05 && Ca.walk.clip === 'Walk_Carry_Loop' && Ca.before === 0 && Ca.hit?.crates === 1 && !Ca.hit.inHands && Ca.hit.handsBack && Ca.hit.solid && Ca.hit.onGround !== null && (Ca.hit.onGround < 0.3 || (Ca.hit.calm >= 6 && Ca.hit.onGround < 0.45)) && Ca.hit.top < 6 && Ca.killed?.crates === 2 && !Ca.killed.inHands && Ca.cleared === 0,
      `somebody carrying a crate has both hands on it, standing (${Ca.still} m off) and walking (${Ca.walk?.worst} m at worst); struck, they drop it and it is a real crate that lands, not one hanging in the air (its middle ${Ca.hit?.onGround} m over what it lies on); so does someone killed; what is dropped is cleared away once you are gone from it (${J(Ca)})`);
    check(/, and bring them with you$/.test(Dr.doorPrompt || '') && Dr.stillAtDoor && Th.place === 'pub' && Th.there && Th.dead && Th.dragging && Th.near < 2.2 && Th.pubList === 1 && Th.townList === 0 && Dr.rested,
      `at a door the play screen says "${Dr.doorPrompt}", and E takes them through with you: in the pub they lie ${Th.near} m from you, still in your hold, kept with the pub and no longer with the town; let go, they come to rest (${J(Th)})`);
    const Co = r.collect || {}, Dn = Co.done || {}, Aw = r.away || {};
    check(Co.lastOut === true, `the second of the sisters may leave a step after the first and their cart (${Co.lastOut})`);
    check(Co.rec && Co.unseen && Co.stillThere && Co.found && Co.called && Co.wait >= Co.range?.[0] && Co.wait <= Co.range[1],
      `a body nobody has seen stays where it lies (five game hours, and nobody came); when someone comes by and sees it, it is found and the sisters are called (${Co.wait} game minutes on; Matt's card: "Stays until someone finds it")`);
    check(Co.sisters?.two === 2 && Co.sisters.women && Co.sisters.cart && Dn.phases?.join() === 'come,wash,lift,go' && Dn.gone && Dn.rec && Dn.sistersLeft && Dn.cartMoved > 10 && Dn.wrapped && Dn.solidCart === 1 && Dn.cartGone,
      `the Mouton sisters come in at the end of the lane with their handcart (it is solid, and rolls ${Dn.cartMoved} m), wash and wrap the body, lift it between them, and wheel it away: the body is gone, nothing is kept of it, and they leave with the cart (${J(Dn)})`);
    const Wk = Co.work || {}, Sp = r.stopped || {};
    check(Wk.steps?.join() === 'come-walk,come-park,come-kneel,wash-settle,wash-lay,wash-wash,wash-wrap,wash-tie,lift-hold,lift-up,lift-across,lift-on,lift-down,go-round,go-about,go-out'
      && Wk.push?.n > 10 && Wk.push.half < 0.04 && Wk.push.most < 0.14 && Wk.work?.n > 3 && Wk.work.half < 0.25 && Wk.bear?.n > 3 && Wk.bear.half < 0.25 && Wk.cloths === 2 && Wk.laid?.flat < 0.45 && Wk.laid.long > 0.45 && Wk.bodyShown === false && Wk.onCart?.off < 0.25 && Wk.onCart.up > 0.4,
      `they are seen to do it (Matt, Dec 22): she who pushes has both hands on the cart's handles (${Wk.push?.half} m off, ${Wk.push?.most} at most of the times looked); they lay the body straight, wash it with a cloth each, draw the linen up and tie it, all with their hands on it (${Wk.work?.half} m off, looked at with the clock run at three times its pace), carry it between them (${Wk.bear?.half} m) and lay it on the cart, not through the end of it (${J(Wk)})`);
    check(/^(across|on)$/.test(Sp.step || '') && Sp.over && Sp.there && Sp.shown && Sp.limp && Sp.up < 0.4 && Sp.near < 0.6 && !Sp.linen && Sp.cart && Sp.rec && Sp.again > 0 && Sp.again < 1e6 && Sp.cartGone,
      `one of them struck while they carry it: the body is put down where they were (${Sp.near} m) and lies there, the cart is left standing until nobody sees it go, and they are called again (${J(Sp)})`);
    const In = r.indoors || {};
    check(In.steps?.filter((s) => s !== 'come-kneel').join() === 'come-walk,wash-settle,wash-lay,wash-wash,wash-wrap,wash-tie,lift-hold,lift-up,lift-ends,go-out' && !In.cart && In.gone && !In.rec && In.sisters === 0 && !In.linen && In.door < 1.2,
      `inside a building they come without the cart and carry the body out between them, through the door (${In.door} m from it at the last); nothing of theirs is left behind (${J(In)})`);
    check(Aw.plainSoon && !Aw.plainLater && Aw.hidden && Aw.hiddenDays && Aw.wild && !Aw.wildDays && Aw.out && !Aw.outUp,
      `while you are elsewhere: a body in plain view is found and taken within hours; a hidden one stays until someone finds it, three days on too (Matt's card); one outside town is gone after three days; someone knocked out is up when their time is (${J(Aw)})`);
    const So = r.sounds || {};
    check(So.ready === 'fall search bodyDrag cartRoll' && So.falls === 1 && So.landed && So.search === 1 && So.drag && !So.drag.standing && So.drag.moving > 0.3 && !So.drag.stopped && So.drag.stillHeld && So.cart?.rolling > 0.05 && So.cart.washing === 0 && !So.cart.after,
      `the sounds of it (Matt's Ludo recordings): a limp body lands with one thud (${So.falls}); opening someone's pockets rustles (${So.search}); the drag is heard while you move with them (${So.drag?.moving}) and not standing still with them in hand; the handcart's wheels are heard while it rolls (${So.cart?.rolling} from where you stand) and not while they kneel by the body (${J(So)})`);
    const Wi = r.wild || {};
    check(Wi.watched && Wi.gone && Wi.dropped && Wi.townStays && Wi.far > 30,
      `in front of you: a body outside town that has lain three days is still there while you look at it, and is gone once you are ${Wi.far} m off; one in town that nobody has found lies there still (${J(Wi)})`);
  }
};

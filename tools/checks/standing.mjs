export default async ({ page2, check, fs, shots }) => {
  // Factions and reputation (step 6, D-092; the plan doc's "Step 6"). Played out in the page by
  // tools/standing-check.js: both favors, a seen and an unseen theft from the stall, a private room, a gun, fading.
  // (The numbers are the build's first guesses, for Matt to tune by play: a check that names one says so.)
  {
    // (Fire as it was before the table, D-113: this check's numbers are the old rules'; the table has its own check.)
    await page2.evaluate(() => { window.__frWas = __wl.fireRules.on; __wl.fireRules.on = false; });
    const r = await page2.evaluate(fs.readFileSync(new URL('../standing-check.js', import.meta.url), 'utf8')).finally(() => page2.evaluate(() => { __wl.fireRules.on = window.__frWas; }));
    if (r.error) console.log('  standing check error:', r.error, 'at', r.stage);
    const show = (o) => JSON.stringify(o), allNeutral = (w) => w && w.council === 'Neutral' && w.cult === 'Neutral' && w.town === 'Neutral';
    check(!r.error && r.stage === 'done', `the standing check ran to its end${r.error ? ': ' + r.error : ''} (${r.stage})`);
    const D1 = r.dayOne || {};
    check(allNeutral(D1.words) && D1.sheet && !D1.numbers,
      `day one: you are Neutral with the Council, the Cult and the townsfolk, and the Tab sheet says so in words, with no numbers (${show(D1.words)})`);
    const Pm = r.pamphlets || {};
    check(Pm.offer?.who === 'faye' && /Faye: E talk/.test(Pm.offer.prompt) && /Welcome! Have you had your guide\?/.test(Pm.offer.said) && Pm.offer.tone === 'neutral' && Pm.onceAnHour && Pm.asked && /tiniest favor/.test(Pm.ask) && Pm.state === 'on' && Pm.given === 3,
      `Faye, at her table, greets you the plain way when you first look at her (once a game hour, not every time), and asks her favor: three guides in your pack (${show({ prompt: Pm.offer?.prompt, said: Pm.offer?.said, given: Pm.given })})`);
    check(Pm.townsperson?.ok && /From you\? Sure, I guess\./.test(Pm.townsperson.said) && Pm.townsperson.left === 2 && Pm.eli?.ok && /Same one, is it\? I’ll keep it with the other/.test(Pm.eli.said) && Pm.eli.left === 1
      && Pm.junie?.ok && /wipe my ass with it/.test(Pm.junie.said) && Pm.junie.left === 1 && Pm.junie.placed === 2 && /Ask Junie for work/.test(Pm.junieAfter)
      && /Odessa: E talk/.test(Pm.herFavorFirst) && Pm.odessa?.ok && /carrying her paper/.test(Pm.odessa.said) && Pm.odessa.left === 1 && Pm.odessaMinds === 'slight' && Pm.odessaCold?.tone === 'cold' && /nothing for you today/.test(Pm.odessaCold.said) && Pm.odessaCold.offers === ''
      && Pm.second?.ok && Pm.second.left === 0 && Pm.second.placed === 3,
      `handing them out: a townsperson and Eli take one; Junie will not (and is not asked twice); Odessa will not, remembers it, turns cold and has no favor to ask of you; a third taker makes three (${show({ notes: Pm.notes, odessa: Pm.odessaCold })})`);
    check(Pm.giverDied?.state === 'ended' && Pm.giverDied.note === 'Faye is dead. There’s nobody left to hand out pamphlets for.' && Pm.giverDied.unchanged,
      `if the giver dies part-way the favor ends with a note and no change in standing (${show(Pm.giverDied)})`);
    check(/Tell Faye/.test(Pm.tell) && Pm.told && /star by your name/.test(Pm.done?.said) && Pm.done.state === 'done' && Pm.done.words.cult === 'Liked' && Pm.done.words.council === 'Neutral' && Pm.done.vals.cult === 30 && Pm.done.vals.council === -8 && Pm.done.vals.town === 0
      && Pm.done.notes.join('|') === 'The Cult thinks better of you.|The Council thinks less of you.' && Pm.done.sheet && /favorite associate/.test(Pm.warm) && Pm.onceOnly === '',
      `told that three are placed, Faye is pleased: the Cult thinks better of you (Liked, on the sheet too) and the Council a little less, each with its note; she greets you warmly now, and the favor is not offered twice (${show(Pm.done?.vals)})`);
    const Fd = r.fading || {};
    check(Fd.three?.vals.cult === 21 && Fd.three.vals.council === 0 && Fd.three.words.cult === 'Liked' && Fd.three.odessa === 'neutral' && Fd.four?.vals.cult === 18 && Fd.four.words.cult === 'Neutral' && Fd.four.notes.join('|') === 'The Cult thinks less of you.'
      && Fd.memories?.killing && !Fd.memories.oldBeating && Fd.memories.beating,
      `days go by: standing creeps back towards the middle (the Cult ${Fd.before?.cult}, then ${Fd.three?.vals.cult} after three days and ${Fd.four?.vals.cult} after four, with a note as Liked becomes Neutral; the Council back to 0); Odessa's slight is forgotten in three days, a beating someone saw in twenty, a killing never (${show(Fd.memories)})`);
    const Bn = r.banner || {};
    check(Bn.hungBefore === 2 && Bn.noPromptYet && /Odessa: E talk/.test(Bn.offer?.prompt) && Bn.asked && /rag by the square/.test(Bn.ask) && Bn.state === 'on' && /Cult banner: E pull down \(Steal\)/.test(Bn.near?.prompt) && Bn.near.witnesses === 0
      && Bn.unseen?.pull?.seen === 0 && Bn.unseen.has === 1 && Bn.unseen.hung === 1 && Bn.unseen.cult === 0 && /Nobody who minds saw/.test(Bn.unseen.said),
      `Odessa's favor: asked, you can take hold of a Cult banner at the square (not before) and pull it down; the cloth is gone from its post and in your pack; with nobody watching the Cult thinks no less of you (${show(Bn.unseen)})`);
    check(/Give Odessa the banner/.test(Bn.give) && Bn.gave && /It goes in the stove tonight\. If anyone asks, the wind had it/.test(Bn.done?.said) && Bn.done.state === 'done' && Bn.done.has === 0 && Bn.done.words.council === 'Liked' && Bn.done.vals.council === 30 && Bn.done.notes.join('|') === 'The Council thinks better of you.' && /Walk with me a minute/.test(Bn.warm) && Bn.onceOnly === '',
      `brought to Odessa, the banner is hers: the Council thinks better of you (Liked), she greets you warmly, and the favor is not offered twice (${show(Bn.done?.vals)})`);
    check(Bn.seenBy?.includes('faye') && Bn.seen?.pull?.faye && Bn.seen.cult === -8 && Bn.seen.fayeMinds === 'slight' && Bn.seen.flagged && /That banner was hand-stitched\. I’m not angry\./.test(Bn.fayeLine) && /I’ll make another/.test(Bn.fayeLine) && !/hand-stitched/.test(Bn.fayeOnce) && Bn.seen.notes.join('|') === 'The Cult thinks less of you.' && Bn.fayeCold?.tone === 'cold' && /I forgive you/.test(Bn.fayeCold.said),
      `the same with Faye watching: the Cult thinks a little less of you, and she takes it personally ("${Bn.seen?.said}"), cold to you afterwards ("${Bn.fayeCold?.said}")`);
    const Sl = r.stall || {};
    check(Sl.out?.join(',') === 'ammo_box-stall,bandage-stall,lantern-stall' && Sl.owner === 'amos,amos,amos' && Sl.rest && Sl.nextDay?.length === 3 && Sl.evening === 0,
      `Amos's stall: three things of value lie on its counter in his hours (${Sl.out}), all his; what was taken is set out again the next morning, and after six in the evening the counter is bare`);
    check(/Bandage: E Steal, hold E carry/.test(Sl.unseen?.prompt) && Sl.unseen.witnesses === 0 && /Stole the bandage.*Nobody saw/.test(Sl.unseen.said) && Sl.unseen.has > 0 && Sl.unseen.town === Sl.unseen.town0 && Sl.unseen.amos === 'neutral' && Sl.unseen.last === 'theft:0' && Sl.unseen.gone.includes('bandage'),
      `a theft nobody sees: the prompt says "steal", the bandage is yours, Goodhaven thinks no less of you and Amos is none the wiser (${show(Sl.unseen)})`);
    check(Sl.seenBy >= 1 && /Stole the box of \.38 rounds/.test(Sl.seen?.said) && Sl.seen.rounds === 6 && Sl.seen.town === -12 && Sl.seen.amos === 'cold' && Sl.seen.watcher === 'theft' && Sl.seen.notes.join('|') === 'The townsfolk think less of you.' && Sl.cold?.tone === 'cold' && /Keep walking|We know what you did|Not near my door/.test(Sl.cold.said),
      `a theft that is seen: Goodhaven thinks less of you (${Sl.seen?.town}), Amos is told and is cold to you, and so is the townsperson who saw it ("${Sl.cold?.said}")`);
    check(Sl.held?.owner === 'amos' && Sl.held.town === Sl.dayTown && !Sl.carried?.owner && Sl.carried.free && Sl.carried.dropped === 'bandage' && Sl.carried.renamed && Sl.carried.gone.includes('bandage')
      && Sl.breakSeenBy >= 1 && Sl.broke?.town === -6 && Sl.broke.last === 'broke' && Sl.broke.gone && !Sl.broke.back,
      `in your hands an owned thing is still its owner's until you have carried it off (four metres: then it is taken, seen or not); and breaking what is someone's where it is seen is a smaller offence (${Sl.broke?.town}; in hand ${show(Sl.held)}; carried off ${show(Sl.carried)}; broken ${show(Sl.broke)}, seen by ${Sl.breakSeenBy})`);
    const Gn = r.gun || {};
    check(Gn.drawn?.ran && /Put that away|Not in the square/.test(Gn.drawn.said) && Gn.drawn.town === 0 && Gn.drawn.farStays && Gn.seenBy >= 1 && Gn.fired?.town === -5 && Gn.fired.last === 'gunfire' && Gn.fired.farMinds === 'slight' && Gn.again === -5 && Gn.unseenBy === 0 && Gn.unseen === -5,
      `a gun in town: in your hand it sends whoever is near and sees it backing off, with a word about it ("${Gn.drawn?.said}"), and is no crime; fired where someone sees, Goodhaven thinks less of you (${Gn.fired?.town}, seen by ${Gn.fired?.lastNow?.seen} of ${Gn.seenBy}), once for a burst of shots (${Gn.again}), and not at all unseen (${Gn.unseen}, ${Gn.unseenBy} looking${Gn.lookers?.length ? ', after ' + Gn.lookers.join(' and ') + ' had been turned away' : ''})`);
    const Jb = r.job || {};
    check(Jb.full?.done === 20 && Jb.full.town === 10 && Jb.onTheWay?.held && Jb.onTheWay.cost === 0 && Jb.walkedOff?.walked && Jb.walkedOff.cost === -12 && Jb.none?.town === 7 && /Junie: E talk/.test(Jb.refused?.prompt) && Jb.refused.talked && /I saw what you did\. No work for you here/.test(Jb.refused.said),
      `the crate job: a full shift and Goodhaven thinks better of you (+${Jb.full?.town}); work taken and none done costs a little; a crate carried on the job's way is no theft and one walked off with (${Jb.walkedOff?.at} m west of the stall) is; and Junie has no work for someone she saw steal (${show(Jb)})`);
    const Ht = r.hated || {};
    check(Ht.vals?.council === -70 && Ht.vals.town === -40 && Ht.words.council === 'Hated' && Ht.words.town === 'Wary' && Ht.notes.join('|') === 'The Council thinks less of you.|The townsfolk think less of you.' && Ht.sheet
      && Ht.odessa?.tone === 'refuse' && /nothing to say to you/.test(Ht.odessa.said) && /wants nothing to do with you/.test(Ht.odessa.prompt) && Ht.odessa.offers === '',
      `a killing of one of the Council's that is told: the largest drop with the Council (Hated), and Goodhaven's as well (Wary); someone who hates you will not talk ("${Ht.odessa?.said}")`);
    check(r.saved?.v?.council === 22 && r.saved.v.cult === -8 && r.saved.v.town === 10 && r.saved.favors?.join(',') === 'done,done' && r.saved.stall && r.saved.warned,
      `standing, the favors, the stall and who has warned you are in the save, with the memories (${show(r.saved)})`);
    const Rm = r.rooms || {};
    check(Rm.pub?.common === null && Rm.pub.freeBed === null && Rm.pub.landing === null && Rm.pub.sleep && Rm.pub.faye === 'pub-faye' && Rm.pub.lottie === 'pub-lottie' && Rm.pub.keeper === 'lottie' && /lantern:lottie/.test(Rm.pub.owned) && Rm.pub.freeJunk > 5
      && Rm.store?.shopByDay === null && Rm.store.backByDay === 'store-back' && Rm.store.shopAtNight === 'store-front' && Rm.home?.things > 0 && Rm.home.owned === Rm.home.things,
      `private rooms: the pub's common room and its free bed are open (you can sleep in it) and the bedsides of Faye's and Lottie's beds are theirs; the pub's lanterns are Lottie's and its mugs and bottles nobody's; the store's shop is open by day and shut at night, its back room private always; everything in the house is its owners'`);
    check(Rm.warned?.warned && Rm.words?.every(Boolean) && Rm.warned.cost === 0 && Rm.stayed && !Rm.stayed.warned && Rm.stayed.replies >= 2 && Rm.stayed.cost === -6 && Rm.stayed.minds === 'cold' && Rm.onceAVisit === -6
      && Rm.back && !Rm.back.warned && Rm.back.cost === -12,
      `caught in the house: ${Rm.warned?.by} tells you to leave first, at no cost ("${Rm.warned?.said}"); you stay, they say so to your face ("${Rm.stayed?.said}"), and walking off costs with their group (${Rm.stayed?.group} ${Rm.stayed?.cost}), once for the visit; come back and there is no second warning (${Rm.back?.cost} in all${Rm.back?.why ? '; nobody caught you the second time: ' + show(Rm.back.why) : ''})`);
    const Lk = r.looks || {};
    check(Lk.fixed && Lk.distinct === 9 && Lk.clashKey === 0 && Lk.clashPair === 0 && Lk.outfits === 'odessa,faye,lottie,amos,junie,eli,dockhand,salvager,watchwoman',
      `the six have faces and clothes of their own, the watch looks of its own (${Lk.outfits}), and none of the first 200 townsfolk is given the same outfit with the same head`);
  }
};

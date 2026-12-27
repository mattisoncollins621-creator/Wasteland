export default async ({ page2, check, fs }) => {
  // Step 8, the pamphlets quest (D-096). tools/quest-check.js: the step's own test (save partway, load, and finish
  // it each of the three ways), and round them every other ending the Story tab wrote.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../quest-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  quest check error:', r.error || r.cleanup, 'at', r.stage);
    const show = (o) => JSON.stringify(o);
    check(!r.error && !r.cleanup && r.stage === 'done' && r.left?.checkSaves === 0, `the quest check ran to its end (${r.stage})`);
    const St = r.start || {};
    check(St.props?.stack && St.props.box && !St.props.card && /Pamphlets: E take one/.test(St.tookOne?.prompt) && St.tookOne.has === 1 && St.tookOne.standing && St.tookOne.stackStill && St.guides === 1
      && St.read?.open && St.read.closed && St.read.known && /I’m on the Council/.test(St.ask?.[1]) && /eleven days/.test(St.ask[2]) && /Forty Betties/.test(St.ask[3]) && /How is up to you/.test(St.ask[4]) && St.state === 'on'
      && St.sheet?.title === 'ASSIGNMENT: LITERATURE MANAGEMENT' && St.sheet.plain === 'Odessa’s job' && /gone from the square, with Faye unhurt and no scene/.test(St.sheet.goal)
      && St.sheet.facts.join('|') === 'Odessa is paying 40 Betties out of her own pocket.|Faye’s pamphlet tells her to meet people “where it is comfortable.”|By day the pamphlets sit on Faye’s table in the square.'
      && St.slips[0] === 'New: Odessa’s job / “You’ve been chosen!”' && St.slips[1] === 'Updated: Odessa’s job' && r.saved?.ok,
      `the pamphlets quest starts: by day the stack is on Faye's table and the box under it; a pamphlet off the stack is free to take and can be read; Odessa asks, answers and is told yes; its sheet is in the handbook under its plain name with what you know so far (${St.sheet?.facts.length} facts), and it is saved partway`);
    const Ak = r.ask || {}, Ae = Ak.end || {};
    check(Ak.hubHas === 2 && /^\[Speech: Even\] Nobody’s upset/.test(Ak.labels?.[0]) && /^\[Speech: Likely\] Your own guide says/.test(Ak.labels[1]) && Ak.res?.pass && Ak.res.word === 'Likely' && /Feedback is a gift/.test(Ak.asked?.[2])
      && Ak.after?.asked === 'pass' && Ak.after.box === 'room' && !Ak.after.stack && !Ak.after.boxShown && Ak.after.faye.some((s) => /pub:bed-faye/.test(s) && !/^21:30/.test(s)) && !Ak.after.canAskAgain
      && /Twenty years on the Council and I never once tried asking/.test(Ak.told?.[1]) && Ae.end === 'asked' && Ae.paid === 40 && Ae.moved.council === 30 && Ae.moved.cult === 10 && Ae.moved.town === 0
      && Ae.sheet?.closed && Ae.sheet.company === 'ASSIGNMENT COMPLETE! Feedback was given and received.' && Ae.sheet.end === 'Faye put the pamphlets away. Odessa paid you 40 Betties.' && Ae.likes.join() === 'true,true',
      `way one, asking: having read her pamphlet, quoting it back is a word easier (${(Ak.labels || []).slice(0, 2).map((l) => l.slice(0, 16)).join(' / ')}); she agrees, the stack and the box leave the square and she carries the box to her room; Odessa pays 40, the Council ${Ae.moved?.council} and the Cult ${Ae.moved?.cult}; the sheet closes ("${Ae.sheet?.company}")`);
    check(/You talked her out of it/.test(Ak.junie) && /two arms and nothing in them/.test(Ak.junieAgain) && /lose an argument and say thank you/.test(Ak.lottie) && /Nobody robbed, nobody shouting/.test(Ak.amos) && Ak.eli?.[0] === '12:15 town:betty-bench-b',
      `and afterwards each of them has a line for it, once (Junie: ${Ak.junie}), and Eli talks at Faye's table longer and reads less (his bench at ${Ak.eli?.[0]?.split(' ')[0]}, not 11:30)`);
    const Tk = r.take || {}, Te = Tk.end || {};
    check(Tk.back?.loaded && Tk.back.state === 'on' && Tk.back.asked === 'no' && Tk.back.box === 'table' && Tk.back.facts === 3 && !Tk.back.closed
      && !Tk.night?.stack && Tk.night.box && /Pamphlet box: E Steal/.test(Tk.took?.prompt) && Tk.took.has === 1 && Tk.took.taking?.seen === 0 && Tk.after?.box === 'pack' && !Tk.after.known && Tk.after.tellers === 0 && !Tk.after.boxShown && Tk.after.fact && Tk.after.moved
      && Tk.morning?.card && !Tk.morning.stack && /How are we doing today/.test(Tk.morning.faye) && /They go in the stove with the kindling/.test(Tk.told?.[1]) && Te.end === 'unseen' && Te.paid === 40 && Te.box === 'odessa' && Te.has === 0
      && Te.moved.council === 30 && Te.moved.cult === 0 && Te.moved.town === 0 && Te.sheet?.end === 'The pamphlets are gone and nobody knows who took them. Odessa paid you 40 Betties.' && Te.likesJunie,
      `the save is loaded and the quest is as it was; way two, taking: at 2:00 the stack is in the box and nobody is about; the prompt says Steal; the box goes into the pack unseen and nothing is known; in the morning Faye's "Guides coming soon!" card is on the table; Odessa takes the box and pays 40, the Council ${Te.moved?.council}, the Cult unchanged`);
    check(Tk.habits?.odessa === '15:00 town:stall-talk' && Tk.habits.amos.includes('17:30 town:amos-stall') && Tk.habits.amos.includes('17:42 store:counter') && /Didn’t see a damn thing/.test(Tk.junie) && /Felt like the mail not coming/.test(Tk.eli),
      `and afterwards Odessa no longer watches the table at 15:00 (${Tk.habits?.odessa}), Amos fetches his crate home at 17:30, and Junie and Eli have their lines (${Tk.eli})`);
    const Gn = r.gone || {};
    check(Gn.burned?.box === 'burned' && /I didn’t ask where\. Good\./.test(Gn.burned.told?.[1]) && Gn.burned.end === 'unseen' && Gn.burned.paid === 40 && Gn.sunk?.box === 'sunk' && Gn.sunk.report,
      `the box can be put on the pub fire (it burns: "They're gone for good", ${Gn.burned?.paid} paid) or thrown in the sea off the pier (it sinks, and can be reported the same)`);
    const Sn = r.seen || {}, Se = Sn.end || {}, Bk = Sn.back || {};
    check(Sn.took?.taking?.tell?.length === 1 && !Sn.night?.known && Sn.night.moved && !Sn.noon?.before && Sn.noon.known && Sn.noon.fayeKnows && Sn.noon.moved.cult === -15 && Sn.noon.moved.town === -8 && Sn.noon.moved.council === 0 && Sn.noon.amos === 'theft'
      && /I understand you borrowed my guides/.test(Sn.faye?.[0]) && /Oh, I know\. Bless her\./.test(Sn.faye[1]) && /put you down as ‘interested\.’/.test(Sn.faye[2]) && /How are we doing today/.test(Sn.fayeAfter)
      && /Lottie had it all over the bar before noon\. I said no scene/.test(Sn.told?.[1]) && Se.end === 'seen' && Se.paid === 20 && Se.council === 10 && /the town knows it was you\. Odessa paid you 20 Betties/.test(Se.sheet?.end) && /Next time bring me/.test(Sn.junie)
      && Sn.slips.includes('Someone saw that. / “Someone will be along to help you improve.”'),
      `taken with a townsperson looking: nothing is known that night; by noon the town knows (the Cult ${Sn.noon?.moved?.cult}, the townsfolk ${Sn.noon?.moved?.town}, Amos counts his stock); Faye knows and forgives ("${(Sn.faye?.[0] || '').slice(0, 44)}…"); Odessa pays half, 20, and the Council thinks only a little better (${Se.council})`);
    check(/That took character/.test(Bk.gave?.[1]) && Bk.end === 'back' && Bk.box === 'table' && Bk.has === 0 && Bk.stack && Bk.boxShown && !Bk.card && Bk.sheet?.company === 'ASSIGNMENT WITHDRAWN. Honesty is its own reward!'
      && /carried a box across the square twice for nothing/.test(Bk.told?.[1]) && Bk.paid === 0 && Bk.toldOnce,
      `or the box is given back to Faye: the pamphlets are on the table again, the quest ends with no pay, and Odessa has her say once ("${(Bk.told?.[1] || '').slice(0, 60)}…")`);
    const El = r.eli || {};
    check(El.seated?.spot === 'betty-bench-b' && El.took?.taking?.eli && El.took.taking.tell.length === 0 && El.night?.saw === 6 && !El.night.known && El.night.tellers === 0 && El.night.moved && /Tide’s on the turn/.test(El.night.sameDay)
      && /Saw you last night\. By Betty\./.test(El.next?.[0]) && /My sister sent you/.test(El.next[2]) && /asks how I’m doing/.test(El.next[3]) && /Tide’s on the turn/.test(El.once) && El.stillUnknown && El.moved && El.fact,
      `Eli on the bench by Betty sees it taken at 20:00 and tells nobody: nothing is known and no standing moves; the next morning he speaks of it ("${(El.next?.[0] || '').slice(0, 40)}…"), once`);
    const Fl = r.fail || {};
    check(/I do hear you, and I’ve written it down/.test(Fl.asked?.[2]) && Fl.pass === false && Fl.got === 2 && Fl.state === 'fail' && Fl.gone && Fl.goneAfterLoad && Fl.stillOn === 'on' && Fl.stack,
      `asking and failing: Faye declines, hands over two pamphlets, and the asking replies are gone for good, through a save and a load too; the quest is still open`);
    const Rf = r.refuse || {}, R1 = Rf.round || {}, R2 = Rf.no || {}, R3 = Rf.warn || {}, R4 = Rf.atOnce || {};
    check(/Won’t\. Not can’t\./.test(R1.said?.[1]) && /That’s what I’d tell anyone else/.test(R1.said[2]) && R1.end === 'round' && R1.moved && R1.likes && R1.supper === '18:30 house-0:kitchen-a' && R1.sheet?.company === 'ASSIGNMENT RECONSIDERED. No further action is required.' && R1.stack && /Heard you told Odessa no/.test(R1.lottie),
      `way three, refusing: talked round, Odessa drops it ("${(R1.said?.[2] || '').slice(0, 50)}…"), the pamphlets stay, no standing moves, and she has supper with Eli at 18:30 instead of the argument at Lottie's`);
    check(/Easy to say when you’ve been gone/.test(R2.said?.[2]) && R2.end === 'refused' && R2.council === -8 && R2.cold === 'cold' && R2.sheet?.end === 'You told Odessa no.' && R2.due === null
      && R2.evening?.due === 'today' && R2.evening.step === '19:15 town:faye-visitor' && R2.evening.box === 'table' && R2.took?.box === 'odessa' && R2.took.odessaTook && R2.took.eliWatched && !R2.took.boxShown && R2.took.eli === '5:30 pub:stool-far' && R2.morning?.card && !R2.morning.stack,
      `not talked round, she is cold and the Council thinks a little less (${R2.council}); two evenings later she walks up to the table at 19:15 and takes the box herself, Eli watches from the bench and eats his breakfast at the bar from then on, and Faye's card is out in the morning`);
    check(/I’ll take the box up to my room at night from now on/.test(R3.said?.[1]) && R3.end === 'warned' && R3.moved?.council === -8 && R3.moved.cult === 30 && /Faye takes the box to her room at night now/.test(R3.sheet?.end) && R3.dayStack && R3.dayBox && !R3.night?.box && !R3.night.stack
      && /It is\. And I’d have paid you for it/.test(R4.said?.[2]) && R4.end === 'refused' && R4.sheet?.company === 'ASSIGNMENT DECLINED. That’s allowed!' && R4.slips.at(-1) === 'Closed: Odessa’s job / “That’s allowed!”' && /I’ve nothing for you today/.test(R4.again),
      `or Faye is warned: the Cult thinks better of you (${R3.moved?.cult}) and the Council a little less, and the box is no longer under the table at night; and a plain no when Odessa first asks closes it at once ("${R4.sheet?.company}")`);
    const Dg = r.deaths?.gone || {}, Db = r.deaths?.blood || {}, Da = r.deaths?.amos || {};
    check(Dg.fact && Dg.took?.has === 1 && /She’d have wanted them burned/.test(Dg.eli) && Dg.end === 'eli' && Dg.paid === 0 && Dg.has === 0
      && /I asked for paper\. Not blood\./.test(Db.odessa) && Db.end === 'blood' && Db.paid === 0 && Db.moved?.council === -15 && Db.moved.cult === -45 && !Db.stack
      && Da.junie?.[1] === '6:45 store:counter' && Da.job === false && Da.where === 'store:counter',
      `if someone dies: with Odessa gone the sheet says the pamphlets are your call and Eli takes the box from you for no pay; with Faye killed by you Odessa will not pay ("${Db.odessa}"); with Amos gone Junie serves at the store counter and the crate job stops`);
  }
};

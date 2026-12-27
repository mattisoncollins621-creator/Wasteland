export default async ({ page2, check, fs }) => {
  // Step 8, conversations (D-096; the choices are Matt's, Dec 19; the words the Story tab's final scripts).
  // tools/talk-check.js plays them out: the panel, checks, cold people, the crate job, Faye's favor, Lottie's gossip.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../talk-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  talk check error:', r.error || r.cleanup, 'at', r.stage);
    const show = (o) => JSON.stringify(o);
    check(!r.error && !r.cleanup && r.stage === 'done', `the conversation check ran to its end (${r.stage})`);
    const Pn = r.panel || {};
    check(/Faye: E talk/.test(Pn.prompt) && Pn.open && Pn.first?.who === 'Faye' && /welcome home to Goodhaven/.test(Pn.first.text) && Pn.first.replies[0] === 'What is this?' && Pn.first.replies.at(-1) === 'Not today.'
      && Pn.stopped?.clock === 0 && Pn.stopped.walker === 0 && Pn.mouth > 0.3 && Pn.cross === 'none' && Pn.turned?.off < 0.05 && Pn.turned.from > 0.3 && Math.abs(Pn.turned.fov - 60) < 0.5 && Math.abs(Pn.fovWas - 70) < 0.5,
      `E on someone opens a conversation: Faye says her first line and the replies are listed; while it is open the clock stands still (${Pn.stopped?.clock} minutes in 26 frames) and nobody moves (${Pn.stopped?.walker} m), her mouth moves (opened ${Pn.mouth} of the way), and the view comes round to her face (${Pn.turned?.from} to ${Pn.turned?.off} radians off) and narrows from ${Pn.fovWas} to ${Pn.turned?.fov} degrees`);
    check(Pn.one?.view === 'answer' && /So You’ve Survived/.test(Pn.one.text) && Pn.one.replies.join() === 'Back.' && Pn.back?.view === 'list' && /How are we doing today/.test(Pn.back.text) && Pn.back.asked.join() === 'What is this?'
      && /Head Office/.test(Pn.third) && Pn.lastLine === 'Not today.' && Pn.closed && /Faye: “Every day is a good day to start! Have a Greater Good day.”/.test(Pn.bye) && Pn.runsAgain && Math.abs(Pn.fovAfter - 70) < 1,
      `a reply is picked by its number, or with the arrows and E; Q goes back to the list, where what was asked is marked; walking away is always the last line, Faye says her parting line ("${Pn.bye}"), and the clock runs again with the view back at ${Pn.fovAfter} degrees`);
    const Ck = r.checks || {};
    check(/^\[Speech: Unlikely\]/.test(Ck.even) && /^\[Speech: Likely\]/.test(Ck.likely) && /^\[Speech: Slim\]/.test(Ck.slim) && /^\[Speech: Even\]/.test(Ck.charm)
      && Ck.passed?.pass && /Marta read to me/.test(Ck.pass) && Ck.trained && Ck.failed && !Ck.failed.pass && /That’s mine to carry/.test(Ck.fail) && Ck.nobody === null,
      `a skill check shows its skill and its odds as a word (Speech 15: Unlikely; 60: Likely; 2: Slim; 15 with Charm 10: Even); the roll is the conversation's own, so under the chance Eli answers ("${(Ck.pass || '').slice(0, 30)}…") and over it he does not ("${Ck.fail}"); trying trains the skill`);
    const Cd = r.cold || {};
    check(/I’d sooner be left alone/.test(Cd.eliOpens) && Cd.eliReplies?.join('|') === 'How’s the mending?|Walk away.' && Cd.eliSays === '“Slow.” *He doesn’t look up from the net.*' && Cd.over && Cd.only?.join() === 'Walk away.'
      && Cd.folk?.length === 3 && Cd.folk.every((f) => f.same && f.n === 2 && f.an) && new Set(Cd.folk.map((f) => f.q)).size === 3 && /Keep walking|We know what you did|Not near my door/.test(Cd.wary?.text) && Cd.wary.replies.join() === 'Walk away.',
      `someone cold answers their first subject with their own cold line and the talk is over (Eli: ${Cd.eliSays}); a townsperson has their greeting and one exchange, the same each time and not the same as their neighbor's (${(Cd.folk || []).map((f) => f.q).join(' / ')}), and none when the townsfolk are Wary of you`);
    const Jb = r.job || {};
    check(/two arms and nothing in them/.test(Jb.opens?.[0]) && /Paid by the crate/.test(Jb.opens[1]) && /the damn hill/.test(Jb.opens[2]) && /Lift with your legs/.test(Jb.opens[3]) && Jb.on
      && Jb.sheet?.plain === 'Crates for Junie' && Jb.sheet.facts.join('|') === '2 Betties a crate. 20 crates is a full shift.|Junie has work from 6:45 to 11:30 and from 12:15 to 16:00.|Find Junie any time to collect your pay.|20 crates left today.'
      && /^“17 to go\./.test(Jb.shift) && Jb.shiftReplies.join('|') === 'I’m done for today.|Back to it.|Walk away.' && /Half a job, half the pay/.test(Jb.quit) && !Jb.afterQuit?.on && Jb.afterQuit.paid === 6 && Jb.afterQuit.town === -3
      && Jb.afterQuit.sheet?.closed && Jb.afterQuit.sheet.company === 'SHIFT COMPLETE! Rest is unpaid.' && Jb.afterQuit.sheet.end === 'Junie paid you 6 Betties.'
      && /All of them, and none in the harbor/.test(Jb.full) && Jb.paidFull === 40 && Jb.saw?.text === '“I saw what you did. No work for you here.”' && Jb.saw.replies.join() === 'Walk away.',
      `the crate job is a conversation: Junie offers it, answers, and "I'll take it" starts the shift with its sheet in the handbook (${Jb.sheet?.plain}: ${Jb.sheet?.facts.length} facts); in a shift she says how many are left; "I'm done for today" pays for what was carried (${Jb.afterQuit?.paid}) and costs a little with the townsfolk (${Jb.afterQuit?.town}); the whole stack is 40; and she has no work for someone she saw commit a crime`);
    const Fv = r.favor || {};
    check(/welcome home to Goodhaven/.test(Fv.first) && Fv.guide === 1 && /tiniest favor/.test(Fv.offer) && /The offer stands/.test(Fv.no) && /How are we doing today/.test(Fv.sameDay)
      && /Ms\. Pruitt/.test(Fv.take?.[3]) && Fv.have === 4 && Fv.facts?.[0] === '3 pamphlets left to hand out.'
      && /wipe my ass with it/.test(Fv.gJ?.an) && Fv.gJ.left === 4 && !Fv.gJ.again && /See that rag/.test(Fv.herOwn) && /I’ll remember that/.test(Fv.gO?.an) && Fv.gO.left === 4 && Fv.odessaMinds === 'slight'
      && /Same one, is it\?/.test(Fv.gE?.an) && Fv.gE.left === 3 && Fv.g1?.an === '“From you? Sure, I guess.”' && Fv.g2?.left === 1 && Fv.left2?.[0] === '0 pamphlets left to hand out.'
      && /first star I’ve given out here/.test(Fv.star) && Fv.state === 'done' && Fv.cult === 30 && Fv.council === -8 && Fv.closed?.company === 'ASSIGNMENT COMPLETE! A star has been placed by your name.',
      `Faye's favor is a conversation: she holds out a guide the first time, asks once a day at her table until it is taken, and gives three; "Faye asked me to give you this" is a reply with everyone, once each (Junie: ${Fv.gJ?.an}; Odessa, after her own asking, remembers it; Eli and two townsfolk take one); then Faye's star, the Cult ${Fv.cult} and the Council ${Fv.council}`);
    check(JSON.stringify(Jb.slips) === JSON.stringify(['New: Crates for Junie / “You’ve been chosen!”', 'The townsfolk think less of you. / “A concern has been raised.”', 'Closed: Crates for Junie / “Rest is unpaid.”', 'New: Crates for Junie / “You’ve been chosen!”', 'Closed: Crates for Junie / “Rest is unpaid.”', 'Someone saw that. / “Someone will be along to help you improve.”', 'The townsfolk think less of you. / “A concern has been raised.”'])
      && JSON.stringify(Fv.slips) === JSON.stringify(['New: Pamphlets for Faye / “You’ve been chosen!”', 'The Cult thinks better of you. / “A kind word has been said about you.”', 'The Council thinks less of you. / “A concern has been raised.”', 'Closed: Pamphlets for Faye / “A star has been placed by your name.”']),
      `the handbook's slips say it in the Story tab's words: a new assignment, a finish with the second half of its company line, standing up or down by its plain name, and a crime seen with the standing slip after it (${show(Fv.slips)})`);
    const Gs = r.gossip || {};
    check(Gs.here && /Junie had words with her father/.test(Gs.lines?.[0]) && /Eli orders the soup/.test(Gs.lines[1]) && /The recruiter wrote something down/.test(Gs.lines[2]) && Gs.lines.every((l) => /^“I hear everything\./.test(l)),
      `Lottie's gossip is about whichever of the six you last changed things with (Junie, then Eli, then Faye)`);
  }
};

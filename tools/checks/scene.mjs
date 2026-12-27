export default async ({ page2, check, fs, os, nodePath }) => {
  // The six pieces of writing the Story tab added ("Step 8: lines the build found missing (final)", D-097). tools/scene-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../scene-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  scene check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-scene-check.json'), JSON.stringify(r, null, 1));      // (to look at when a line below fails)
    check(!r.error && !r.cleanup && r.stage === 'done', `the scene check ran to its end (${r.stage})`);
    const Cl = r.closing || {};
    check(Cl.blood?.company === 'ASSIGNMENT CLOSED. An associate has been separated.' && Cl.blood.plain === 'You killed Faye. Odessa won’t pay you, and the Cult will come asking.' && /“An associate has been separated\.”/.test(Cl.blood.slip)
      && Cl.fayeGone?.company === 'ASSIGNMENT CLOSED. Circumstances have changed.' && Cl.fayeGone.plain === 'Faye is dead. Odessa took the box herself. No pay.' && Cl.eli?.company === 'ASSIGNMENT COMPLETE! Forwarded to next of kin.'
      && Cl.eli.plain === 'You gave the box to Eli. He says he’ll burn it for her. No pay.' && /“Forwarded to next of kin\.”/.test(Cl.eli.slip) && !Cl.blood.standIn && !Cl.fayeGone.standIn && !Cl.eli.standIn
      && Cl.favorFaye?.company === 'ASSIGNMENT CLOSED. Your supervisor is unavailable.' && Cl.favorFaye.plain === 'Faye is dead. There’s nobody left to hand out pamphlets for.' && !Cl.favorFaye.standIn
      && Cl.favorOdessa?.company === 'ASSIGNMENT CLOSED. The request has been withdrawn.' && Cl.favorOdessa.plain === 'Odessa is dead. Nobody is waiting for the banner.' && !Cl.favorOdessa.standIn,
      `the three deaths close Odessa's sheet in the Story tab's words (${Cl.blood?.company} / ${Cl.fayeGone?.company} / ${Cl.eli?.company}), and each favor has its own for a giver who dies (${Cl.favorFaye?.company} / ${Cl.favorOdessa?.company})`);
    const Ar = r.argument || {};
    check(Ar.seats?.odessa === 'corner-a' && Ar.seats.amos === 'corner-b' && Ar.heard?.started && Ar.heard.done && Ar.heard.who?.join() === 'amos,odessa,amos,odessa,amos,odessa' && Ar.heard.lines.length === 6
      && /^Amos: “It’s one office, Odessa\. One desk\./.test(Ar.heard.lines[0]) && Ar.heard.lines[5] === 'Odessa: “Then somebody can take the paper away.”' && Ar.st?.argued && Ar.st.overheard && Ar.once && Ar.notOnTheJob && /^“You’re back\. Good\./.test(Ar.asks || ''),
      `Odessa and Amos have it out at the corner table at 18:30 and you hear all six lines from nearby, once an evening and not once the job is yours; speaking to Odessa afterwards is her asking ("${(Ar.asks || '').slice(0, 30)}…")`);
    const Lo = r.lottie || {};
    check(Lo.where?.spot === 'bar' && Lo.heard?.done && Lo.heard.who?.join() === 'lottie,lottie,lottie' && Lo.heard.lines.length === 3 && /^Lottie: “Her room’s paid through the month\. Somebody from that Head Office is going to come for her things\.”$/.test(Lo.heard.lines[0]) && /I’m not lying for anybody/.test(Lo.heard.lines[2]) && Lo.once,
      `the first evening after you kill Faye, Lottie tells the pub from behind her bar what is coming ("${(Lo.heard?.lines?.[1] || '').slice(9, 60)}…"), once`);
    const Th = r.thanks || {}, Fg = r.forgiven || {};
    check(Th.set?.end === 'warned' && Th.there?.faye === 'faye-chair' && Th.there.odessa < 7.5 && Th.heard?.done && Th.heard.who?.join() === 'faye,faye,odessa' && Th.heard.lines[0] === 'Faye: “Ms. Pruitt! Good morning! I heard you were worried about my guides.”'
      && Th.heard.lines[2] === 'Odessa: <i>A stiff pause.</i> “...Morning.” <i>She keeps walking.</i>' && Th.once && Th.late === 'missed' && !Th.lateScene,
      `the day after you warn Faye, she thanks Odessa across the square the first time Odessa passes her table (${Th.there?.odessa} m off), and Odessa says "...Morning." and keeps walking; a day late, the moment has gone`);
    check(Fg.took?.took && Fg.took.day === 8 && Fg.took.box === 'odessa' && Fg.folk === 1 && Fg.heard?.done && Fg.heard.who?.join() === 'faye,faye,,townsperson' && Fg.heard.lines[0] === 'Faye: “Ms. Pruitt! I saw you take my guides last night. It’s all right. I forgive you.”'
      && Fg.heard.lines[2] === '<i>Odessa says nothing, and doesn’t stop.</i>' && Fg.heard.lines[3] === 'Townsperson: “Hell of a thing to do to somebody who waves at everybody.”' && Fg.once,
      `the day after Odessa takes the box herself, Faye forgives her out loud, Odessa says nothing, and a townsperson nearby has the last word ("${(Fg.heard?.lines?.[3] || '').slice(13, 60)}…")`);
    const Nm = r.byName || {};
    check(Nm.all?.join('|') === '“Tester.” *She nods.*|“Good. It’s you, Tester.”|“Tester. Eli asked about you. Don’t tell him I said so.”' && Nm.warm && Nm.cold === null && Nm.other === null && Nm.hub === '“Good. It’s you, Tester.”' && Nm.greeted === 'Good. It’s you, Tester.'
      && Nm.noEli?.every((l) => !/Eli/.test(l)) && Nm.nameless === null && Nm.otherEnd === null,
      `once Faye has put the pamphlets away for the asking, Odessa greets you by name, one of three each time (${(Nm.all || []).join(' ')}), in a conversation and in passing, unless she is cold; with Eli dead she does not speak of him`);
    const Co = r.cold || {}, want = { odessa: '“They float. Go on.”', faye: '“Head Office! I’d tell you more, but I don’t think you’re really asking.”', lottie: '“Better when you’re not in it.”',
      amos: '“Oh. I’m closing up. Well, not closing. But I’m busy. Sorry.” *He glances around to see who’s watching.*', junie: '“Move your ass. You’re standing where the crates go.”', eli: '“Slow.” *He doesn’t look up from the net.*' };
    check(Object.keys(want).every((id) => Co[id]?.tone === 'cold' && Co[id].ans === want[id] && Co[id].over === true && Co[id].replies.split('|').length === 2),
      `each of the six, cold, has one reply to give and their own cold answer, and the talk is over (${Object.keys(want).map((id) => `${id}: ${Co[id]?.ans}`).join(' ')})`);
  }
};

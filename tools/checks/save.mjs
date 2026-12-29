export const opts = { deaths: 1 };      // (the dog kills them, once: the check of what death does)
export default async ({ page2, check, fs, browser }) => {
  // Step 7, save and load (D-095; the choices are Matt's, Dec 19). tools/save-check.js: the step's own test (save
  // partway through one of step 6's favors, load, finish it), and round it every rule of the step.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../save-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  save check error:', r.error || r.cleanup, 'at', r.stage);
    const show = (o) => JSON.stringify(o);
    const Pw = r.partway || {}, Nm = r.named || {}, Ld = r.load || {}, Fn = r.finish || {};
    check(!r.error && !r.cleanup && r.stage === 'done', `the save check ran to its end (${r.stage})`);
    check(Pw.asked && Pw.gave && Pw.put && Pw.favor === 'on' && Pw.given === 1 && Pw.pamphlets === 2 && Nm.ok && Nm.listed === 1 && Nm.kind === 'manual' && Nm.name === 'check: partway' && Nm.who && Nm.place === 'town' && Nm.day === 5 && Nm.minutes === 552 && Nm.v === 10 && Nm.newestFirst && Nm.holds && Nm.leavesOut?.length === 0,
      `partway through Faye's favor (asked, one pamphlet placed, two in the pack) the game is saved under a name: the list shows the name, whose game it is, the place and day ${Nm.day}, ${Math.floor(Nm.minutes / 60)}:${String(Nm.minutes % 60).padStart(2, '0')}, and the save holds the game and none of the device's settings (${show(Nm)})`);
    check(Ld.loaded && Ld.differed && Ld.same && !Ld.menu && Ld.eliAlive && Ld.playerUp && /Loaded .check: partway.: day 5, 9:12/.test(Ld.said) && Ld.ms < 20000,
      `then everything is changed (another pamphlet placed, standing, two more dead, the pack, money, the name, health, the hour, the place) and the save is loaded where the game stands, in ${Ld.ms} ms: it is all as it was saved, the thing put down lying where it lay (${show(Ld.back)})`);
    check(Fn.notTwice && Fn.g2 && Fn.g3 && /Tell Faye/.test(Fn.tell || '') && Fn.told && Fn.state === 'done' && Fn.placed === 3 && Fn.left === 0 && Fn.cult === 30 && Fn.word === 'Liked',
      `and the favor is finished from there: whoever had a pamphlet is not offered another, two more are placed, Faye is told, and the Cult thinks better of you (${show(Fn)})`);
    const Qk = r.quick || {}, Au = r.auto || {};
    check(/^Saved\.$/.test(Qk.said) && Qk.kind === 'quick' && /Press L again/.test(Qk.asked) && Qk.waited && Qk.same && /Loaded .Quicksave./.test(Qk.loadedSaid) && Qk.one === 1,
      `P quicksaves (the handbook's slip says "Saved."); L asks first ("${Qk.asked}") and L again loads it: you are back where you quicksaved, and there is one quicksave`);
    check(Au.ids === 'auto-1 auto-2 auto-3 auto-1' && Au.kept === 3 && Au.fourthOverFirst && Au.leavingOnce && Au.stillThree === 3 && Au.quickKept && Au.namedKept,
      `autosaves: three are kept and the fourth is written over the oldest (${Au.ids}); leaving the tab twice in a row writes one autosave, not two; the quicksave and the named saves are never touched by it`);
    const Bl = r.blocked || {};
    check(Bl.calm === '' && /someone is after you/.test(Bl.hunted) && Bl.quicksave === false && /someone is after you/.test(Bl.said) && Bl.autosave === false && Bl.wrote === 0 && /someone is after you/.test(Bl.screen) && Bl.disabled && /someone is after you/.test(Bl.justAfter) && Bl.freeAfter > Bl.calmSecs - 0.6 && Bl.freeAfter < Bl.calmSecs + 3 && Bl.then === '',
      `with someone fighting you the game cannot be saved, by the quicksave, an autosave or the save screen ("${Bl.said}"), and nothing is written; ${Bl.freeAfter} s after they stop it can be again`);
    const De = r.death || {};
    check(De.down && De.gone && /You died\./.test(De.screen) && /wild dog killed you/.test(De.screen) && /check: before dying/.test(De.screen) && De.deaths === 1 && De.loaded && De.same && De.alive && /You died\. Loaded/.test(De.said)
      && De.wentBack && De.leftBehind && De.playing,
      `death loads the last save, which is the one last written or loaded and not the newest by the clock: with a later save left behind by loading an earlier one, killed by the dog, the screen says "${De.screen}", and you are back as you were in the earlier one, alive (${show({ health: De.health, said: De.said, leftBehind: De.leftBehind })})`);
    const Fi = r.file || {};
    check(/^wasteland-check-partway\.json$/.test(Fi.file || '') && Fi.mark === 'save' && Fi.v === 10 && Fi.deleted && Fi.in && /check: partway \(imported\)/.test(Fi.name || '') && Fi.kind === 'manual' && Fi.loaded && Fi.same
      && /not a Wasteland save/.test(Fi.bad) && /not a Wasteland save/.test(Fi.wrong) && /newer build/.test(Fi.newer) && /earlier build/.test(Fi.old),
      `a save is written out as a file (${Fi.file}), deleted, read back in as "${Fi.name}" and loaded: the same game; a file that is not a save is refused ("${Fi.wrong}"), one from a newer build too, and one from an earlier build ("${Fi.old}", D-132)`);
    const Se = r.settings || {}, Br = r.broken || {};
    check(Se.loaded && Se.bob && Se.characters === 25 && Se.sameObject && Se.benchKept && Se.visits,
      `loading a save leaves the device's settings as they are (a setting changed after the save was made is still changed), and the last benchmark and the count of visits with them`);
    check(Br.bid && Br.tid && Br.goneNow && Br.stamped && !Br.sameDay?.broken && !Br.sameDay.taken && !Br.twoDays?.broken && Br.threeDays?.broken && !Br.threeDays.taken && Br.threeDays.replaced === 1 && !Br.listedStill && Br.days === 3,
      `broken things come back: a mug broken in the pub is still gone the same day and two days later, and has been replaced when you come in after ${Br.days} game days; one you took is not (${show({ sameDay: Br.sameDay, twoDays: Br.twoDays, threeDays: Br.threeDays })})`);
    const Sc = r.screen || {};
    check(Sc.open && Sc.inBook && /Goodhaven, day \d+, \d+:\d\d/.test(Sc.suggested) && Sc.rows === Sc.listed && Sc.rows >= 4 && Sc.made && /check: by hand.*Goodhaven.*day \d+, \d+:\d\d.*made \d+ s ago/.test(Sc.row) && /Saved as/.test(Sc.note)
      && Sc.btns === 'Load|Save over|Export|Delete' && Sc.autoBtns === 'Load|Export|Delete' && /Delete it for good/.test(Sc.askedDel || '') && Sc.stillListed && Sc.deleted && (Sc.keeps === true || Sc.keeps === false || Sc.keeps === null)
      && (Sc.keeps === true ? /has promised to keep/ : Sc.keeps === false ? /has not promised to keep/ : /cannot be asked/).test(Sc.keepText) && /Export and Import/.test(Sc.keepText) && Sc.closed && r.left?.checkSaves === 0,
      `the save screen opens from the menu with every save (${Sc.rows}), each with its name, whose game, the place, the game day and when it was made ("${Sc.row}"); a save is made by name; deleting asks twice; and it says plainly what the browser promised (${Sc.keeps === true ? 'to keep them' : Sc.keeps === false ? 'nothing: export the ones that matter' : 'it cannot be asked'})`);
  }
};

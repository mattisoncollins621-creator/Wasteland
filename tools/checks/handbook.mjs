export default async ({ page2, check, fs, os, nodePath }) => {
  // Step 8's second build (D-097): the older screens on the handbook, and the play screen. tools/handbook-check.js.
  {
    const r = await page2.evaluate(fs.readFileSync(new URL('../handbook-check.js', import.meta.url), 'utf8'));
    if (r.error || r.cleanup) console.log('  handbook check error:', r.error || r.cleanup, 'at', r.stage);
    fs.writeFileSync(nodePath.join(os.tmpdir(), 'wl-handbook-check.json'), JSON.stringify(r, null, 1));   // (to look at when a line below fails)
    const show = (o) => JSON.stringify(o);
    check(!r.error && !r.cleanup && r.stage === 'done', `the handbook check ran to its end (${r.stage})`);
    const B = r.book || {}, ids = ['pack', 'you', 'assignments', 'standing', 'map', 'saves', 'settings'];
    check(B.opened?.open && B.opened.tab === 'pack' && B.opened.menu && B.opened.packOpen && /Your Belongings!/.test(B.opened.heading) && B.opened.hud === 'none' && B.ran > 0.1 && B.stood === 0 && B.moved < 0.01 && B.again > 0.1 && !B.shut?.open && B.shut.menu && B.shut.hud !== 'none',
      `Tab opens the handbook at the Pack page ("${(B.opened?.heading || '').slice(0, 17)}"); while it is open the game is paused (the clock ran ${B.ran} min before, ${B.stood} while it was open, and nobody moved: ${B.moved} m), the play screen is put away, and Tab shuts it and the game goes on`);
    const heads = [/^Your Belongings!“Please report any belongings that are not yours\.”$/, /^Getting To Know You!“We’ve measured you, so you don’t have to\.”$/, /^Today’s Opportunities!“There are no problems\. Only assignments\.”$/, /^How Are We Doing\?“Your community is always keeping notes\.”$/,
      /^Welcome To Goodhaven!“Guests who leave the marked paths do so as volunteers\.”$/, /^Your Permanent Record“Remember: what’s written down really happened\.”$/, /^Take A Moment“A rested associate is a productive associate\.”$/];
    check(B.tabs?.join('|') === 'Pack|You|Assignments|Standing|Map|Saves|Settings and pause' && B.pages?.length === 7 && B.pages.every((p, i) => p.tab === ids[i] && p.on === ids[i] && p.shows === ids[i] && heads[i].test(p.head))
      && B.back === 'saves' && B.on === 'settings' && B.j === 'assignments' && B.jShut && B.m === 'settings' && B.escShut
      && B.cover?.title === 'GREATER GOOD GROWERS: ASSOCIATE HANDBOOK' && /^Property of: \S+ Marlowe\. If found, please return to your nearest supervisor\.$/.test(B.cover.owner) && B.cover.ring === 'btnOpen' && / · build \w+$/.test(B.cover.build || '') && B.coverPlays,
      `one handbook, seven page tabs with plain names (${(B.tabs || []).join(', ')}); each page has the company's heading and aside as the Story tab wrote them; 1 to 7 and Page Up and Down turn pages, J opens it at Assignments, M at Settings and pause, Esc shuts it; shut, it is the cover ("${B.cover?.owner}"; ${(B.cover?.build || '').split(' · ').pop()}) and Enter plays`);
    const Pk = r.pack || {};
    check(Pk.groups?.join('|') === 'Tools Of The Trade|Top|Snacks And Wellness|Junk Odds And Ends|Notes Required Reading'
      && Pk.lines?.join(' / ') === '.38 round × 9 | 0.3 lb | 18 / Revolver | 2.4 lb | 120 / Rust work coat | 4 lb | 20 / Bandage × 3 | 0.3 lb | 12 / Bottle | 1 lb | 1 / Stoneware mug × 2 | 1.6 lb | 2 / Greater Good pamphlet | 0.05 lb | –'
      && Pk.first?.sel === 'rounds' && Pk.first.ring === 'rounds' && /One round for the revolver or the lever-action rifle\./.test(Pk.first.about) && /Carrying [\d.]+ of \d+ lb/.test(Pk.top) && /14 Betties/.test(Pk.top) && Pk.coin,
      `the pack is a sorted list in its sections with the company's small print over each (${(Pk.groups || []).join(', ')}), every line with its weight and worth, and the first thing picked is described beside the list ("${(Pk.first?.about || '').slice(0, 44)}…")`);
    check(Pk.band?.sel === 'bandage' && /A clean bandage\. Use it to get some health back and help a hurt arm or leg\. It does more the better your Medicine\./.test(Pk.band.about) && /Worth 4 Betties each/.test(Pk.band.about) && Pk.band.acts === 'Use|Drop' && Pk.used?.begun && Pk.used.left === 2 && Pk.used.healed && /Bandage × 2/.test(Pk.used.line)
      && Pk.worn?.gear === 'rust_coat' && /\(wearing it\)/.test(Pk.worn.line) && Pk.worn.acts === 'Take it off|Drop' && Pk.read?.reader && Pk.read.over && Pk.read.bookStill && Pk.read.closed && Pk.heavy?.over && Pk.heavy.text && Pk.you
      && Pk.stand === 'The CouncilNeutralThe CultNeutralThe townsfolkNeutralThe watchThe watch has nothing on you.',
      `picking a thing shows what it is and what can be done with it (a bandage: ${Pk.band?.acts}; used, ${Pk.used?.left} are left; a coat worn says so and offers ${Pk.worn?.acts}); a pamphlet is read over the open book and E comes back to it; carrying too much says so in the company's words and plainly; You and Standing are pages of their own`);
    const Ct = r.controller || {};
    check(Ct.opened?.open && Ct.opened.tab === 'pack' && Ct.opened.ring && Ct.right?.inAbout && Ct.left && Ct.rb === 'you' && Ct.lb === 'settings' && Ct.start === 'btnPlay' && Ct.onText && Ct.medium?.value === 'medium' && Ct.small?.value === 'small' && Ct.stepped === 'medium' && Ct.closed
      && Ct.wait?.opened && Ct.wait.w1 && Ct.wait.w2 && Ct.wait.w1 !== Ct.wait.w2 && Ct.wait.shut && Ct.creator?.open && Ct.creator.onName && Ct.creator.whole === (Ct.creator.named === 'f' ? 'Wren Marlowe' : 'Jonah Marlowe') && Ct.creator.before !== Ct.creator.whole && Ct.creator.shut,
      `a controller works the menus: D-pad down opens the handbook, the D-pad moves a ring from line to line and across to a thing's buttons (${Ct.right?.ring}), LB and RB turn pages, left and right change a setting and A steps it on, B shuts the book; the same ring works waiting (${Ct.wait?.w1} to ${Ct.wait?.w2}) and the creator, where picking the other body changes the whole name ("${Ct.creator?.before}" to "${Ct.creator?.whole}")`);
    check(Ct.big === 19 && Ct.medium?.px === 17 && Ct.small?.px === 15 && Ct.medium.kept === 'medium' && /ui-medium/.test(Ct.medium.cls) && Ct.sizeNow === 'large' && Ct.pxNow === 19,
      `text is large unless changed (${Ct.big} px), with medium (${Ct.medium?.px}) and small (${Ct.small?.px}) in Settings, kept on the device`);
    const Mp = r.map || {};
    check(Mp.first?.places === 13 && Mp.first.company && Mp.first.local === 0 && Mp.first.here && Mp.first.colours > 30 && Mp.first.sharp && Math.abs(Mp.hereM?.[0] - 0.5) < 0.3 && Math.abs(Mp.hereM[1] + 8) < 0.3
      && Mp.after?.pub === 'Lottie’s' && Mp.after.square === 'The square' && Mp.after.store === '' && Mp.after.knownPub && !Mp.after.foundPub && Mp.named?.docks === 'The docks' && Mp.named.stalls === 'The stalls' && Mp.named.marks === 0 && Mp.marked === 1,
      `the visitor map is drawn from the town's own layout: thirteen places by their company names, none by what people call it until you know (named to you: ${Mp.after?.pub}; been there: ${Mp.after?.square}; an assignment that names places puts them on: ${Mp.named?.docks}, ${Mp.named?.stalls}), the star where you stand (${show(Mp.hereM)}), and a pennant where the work in hand points`);
    const Pl = r.places || {};
    check(Pl.none === 0 && Pl.found && Pl.slips?.join() === 'Found: The square / “Add it to your tour!”' && Pl.again === 1 && Pl.pubFound && Pl.pubSlip && Pl.saved,
      `a place is found by going there, once, with a slip (${(Pl.slips || []).join()}); a building's is found by going in (Lottie's); what is found is in the save`);
    check(Pl.winds === 'NESW' && Pl.heads?.upStreet === 90 && Pl.heads.toSea === 270 && Pl.heads.minusX === 0 && Pl.heads.plusX === 180 && Pl.rings0 > 0 && Pl.ringsAfter < Pl.rings0 && Pl.rings > 0
      && Pl.marks === 1 && Pl.q?.shown && Math.abs(Pl.q.off) < 6 && Pl.pennant && Pl.qAway && !Pl.qAway.shown && Pl.noneNow === 0 && Pl.inMark === 1 && Pl.door && Pl.inHead === 180,
      `the compass: up the street from the water is east and the sea is west, as the sun goes; places near and not yet found are rings (${Pl.rings0}, then ${Pl.ringsAfter} once the square is found); the crate job's pennant is in the middle when you face the stack (${Pl.q?.off}°) and off the strip with your back to it; indoors it points at the door, and north is the same way in as out (facing Lottie's door from inside: ${Pl.inHead}°)`);
    const Sc = r.screen || {};
    check(Sc.faded && Sc.op0 && Sc.back && Sc.bars === 2 && /^\d+%$/.test(Sc.width || '') && /^Day 3 · \d+:\d\d$/.test(Sc.clock || '') && Sc.free?.text === 'Mug: E take, hold E carry' && !Sc.free.steal
      && Sc.theirs?.text === 'Bandage: E Steal, hold E carry' && Sc.theirs.steal && Sc.theirs.colour === 'rgb(255, 122, 92)' && /Tab handbook/.test(Sc.help) && /^\d+ FPS$/.test(Sc.stats) && Sc.statsMode === 'small',
      `the play screen: health and stamina are two thin bars that fade when both are full and come back when you are hurt; the clock sits under the compass (${Sc.clock}); pointing at a thing gives its name and what E does ("${Sc.free?.text}"), and what is someone's says Steal in red ("${Sc.theirs?.text}")`);
  }
};

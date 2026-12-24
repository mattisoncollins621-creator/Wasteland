# For the build chat: how this repo is worked on

Written by the build chat on 2026-12-19, at Matt's rule that nothing should live only in an old chat (plan doc,
"When to start a new chat"). A new build chat reads this first, then `DECISIONS.md` from D-096 on, then the plan
doc's newest sections. `ARCHITECTURE.md` says what each file is; `docs/RULES.md` lists every rule and its check.

## Matt, and what he has asked for

- Matt builds Wasteland for an Acer Chromebook 315 (2 cores, 4 GB, Intel UHD); he also tests on a work PC. He
  plays with a mouse and an Xbox controller. He reads on his phone: keep replies short.
- His standing instructions: "ask me open decisions as question cards in chat, not as lists in a doc. You can't
  hear sound or see the game running on my Chromebook, so tell me what you couldn't test and what I need to check.
  Keep the plan doc updated as decisions are made."
- **Push back first (Matt, Dec 20, D-111):** before building what he asks for, check it against the plan. If it
  disagrees with the plan, or a later phase will replace the work, say so before starting (which part of the plan,
  what would be thrown away, what to do instead) and let him decide, as a question card. "I can always push back of
  course but I also don't always know for sure if what I'm asking for goes against the plan."
- Every published step ends with a build and a short Chromebook checklist. Where a reading had to be taken, say
  which, and that it is his to overrule.
- Story words are used as written (Matt, Dec 19: "Use the words as written. Where the quest and the game differ,
  follow the "matched to what is built" list."). The lint holds some of the game's words to `docs/STORY.md`.

## Where things are

- Repo: `mattisoncollins621-creator/Wasteland` (GitHub says it "moved"; pushes work). The Story chat and the
  planning chat push to it too: if a push is refused, fetch, look at what came in, rebase, push. Never force-push.
- Live site: https://mattisoncollins621-creator.github.io/Wasteland/ . The workspace cannot reach it, so the live
  page is never confirmed from here. The handbook's cover shows the build number; Matt reloads once if it is old.
- Plan doc: https://claude.ai/artifact/RCQueDbPdZNzDx4Kt5YBgt. Since Dec 22 each phase has its own tab under Plan ("Phase 4" is the build
  chat's: the plan, the parked notes and each build's "as built" record). The Story chat writes the Story tab and its sub-tabs, the Art
  chat the Art tab: read those, never write to them. Read a tab again before writing to it. `docs/PLAN.md` and `docs/STORY.md` are copies;
  their first lines say of which revision. `docs/PLAN.md` is from before the split (revision 385): read the doc, not the copy.
- The plan's "Which model to use for each part" table says which model and thinking level each piece is for.

## Publishing

1. Commit the code first. Then `npm run deploy` (build, `node tools/lint.mjs`, `node tools/smoke-test.mjs`, then
   `node tools/deploy.mjs`, which publishes to gh-pages and stamps the short commit). About 50 minutes for some 380
   checks, so run it in the background, writing to a log, and poll the log for `^ok`, `^FAIL`, `Published`, `exit`.
2. Then `git push origin HEAD`. Hold docs commits until the run has finished, so the published commit is the code
   that was tested. Publish only from a full pass.
3. While a test or a deploy runs in the repo folder: do not build there, do not run `tools/view-shots.mjs` or the
   helper runners there, and do not edit the check files under `tools/` (editing `src/` is safe: the run uses the
   `dist/` it built at its start). Look first: `pgrep -fa "view-shots|smoke-test|vite"`. Stop only programs you
   started. A background job can be lost if the workspace restarts.
4. There is no `npm run lint`: use `node tools/lint.mjs`.
5. **A side copy to build in while a pass runs:** `git worktree add /home/claude/ww -b <branch>`, with a link to the packages folder (`ln -s /home/claude/wasteland/node_modules`). Never commit that link: merged
   to main it takes the packages folder's place (D-130's night; `npm ci` puts it back; `.gitignore` now covers it). Build there with `npx vite build --outDir dist2` and look with `DIST=dist2 PORT=4196 node tools/dev/step.mjs ...`.

## The test machine

About 7 frames a second in town, with the game's time capped at 0.1 s a frame. A new check counts its waits on
the game's clock, not the wall's. `player.update` is not called while the handbook or a page is open. The test
browser gives pointer lock without a click, and tells the page so more than a frame late (D-099). `__wl` on the
page holds what the checks reach. Frame rates measured here mean nothing; only Matt's Chromebook says.

## Helper scripts (`tools/dev/`)

`bash tools/dev/setup.sh` puts them in `/tmp/rev`, where they expect to be. They use the built `dist/`, so run
`npx vite build` after a change to `src/` (never during a test or deploy).

- `/tmp/rev/runchk.sh <check name>`: runs `tools/<name>.js` alone and judges it by the suite's own lines.
- `/tmp/rev/s8/run.sh <script.js> [parts]`: runs any check-style script alone and prints what it returned.
- `/tmp/rev/s8/shot.mjs <evalFile> <out prefix>`: screenshots of the page, to look at.
- `tools/dev/chain.mjs`, `tools/dev/film.mjs`, `tools/dev/sheet.py` (run from anywhere): checks one after another on one
  page; a run of stills of something happening, with the camera and the readings yours to set; the stills on one sheet.
- `/tmp/rev/plan-refresh2.py <exported plan> docs/PLAN.md '<first header line>'`: refreshes the repo's copy.
- `/tmp/rev/s8/chk/words.py <story.md> <json...>`: every quoted line of the Story's sections against the data.

## Writing to the plan doc

- New content and exact fixes are saved directly. Never tick or edit the "Phase 1 sound checklist": it is Matt's.
- Insert markdown after or before a block by its id; replace quoted words inside one text node; tick list items
  by setting `checked`. Replacing a whole block needs both guards, `ifHash` and `ifRev`, from a read of it.
- A build's record goes at the end of its phase's tab, and in `DECISIONS.md`. Words the game takes from the Story side are copied into
  `docs/STORY.md`, where the lint holds the game to them.

## Limits still in force

- **Meshy:** ask Matt before spending any credits, say which models and what they cost, show thumbnails, and ask
  before a download. Spent by the build chat so far: 320, on the night of Dec 23, with his leave for that night (D-130); 1,908 left.
- **Network:** do not work around the workspace's allowlist. kenney.nl refuses downloads from here and that was
  not got round; a third-party mirror repo was refused by the permission check and is not to be fetched another
  way. Do not build web addresses that were not given.
- **Sound (D-079):** Matt picks sounds by ear; the build chat cuts, levels and wires them. The repo is public, so
  raw paid or licensed packs never go in it, only the cuts the game plays. Music from incompetech is CC BY 4.0:
  each piece played is credited in the game. `art/music/deep-drums.mp3` is not played (composer not confirmed).
- **Assets:** `docs/ASSETS.md` gets a row for every third-party or generated file before it is committed.
- **Downloads and exports:** each in its own new empty folder, scripts kept elsewhere, Python run with `-I`.
- **Art:** pictures at most 1024 by 1536; draw and triangle limits per place; no flat colour over 0.05 m² that is
  strongly coloured or near black or white; 120 texels a metre. The art hold is over (D-104); the menu art is in
  (D-106).
- **Fire-damage table:** on since phase 2's build 4 (Matt, D-113), and it stays on unless he says otherwise: the lint fails the build if
  `ENABLE_FIRE_DAMAGE_TABLE` is false.
- **Mouths:** "don't change the heads in a way that would make adding mouth shapes harder" (Matt, Dec 19).
- **Lip sync later:** Rhubarb Lip Sync's licence is to be checked on its own page and entered in the assets list
  when it is first used.
- When Matt is away: take the most reasonable reading, say which, and carry on; stop only at a decision that
  cannot be undone and could go either way.

## Next: Matt's look at the new Jonah and Wren, then builds 3 and 4 (fuller combat)

**The live build is `638a005`** (434 checks, none failed): the new Jonah and Wren and their creator (D-130), on top of build 2, water (D-125), and its ladder put right (D-129, `f6d9e1f`).
The order after them (D-121): builds 3 and 4, then a planning session with Matt for phase 4's other half, then build 5 and the rest as planned.

**Waiting on Matt from D-130:** he asked for it to be built overnight without his cards, and reviews it in the morning. Seven choices are his to overrule (listed at the end of D-130). **Answered on Dec 24:** "People are able to get up the ladder just fine now" (D-129) and "Jonah and Wren look good as well."
"Arms, legs, and boots look good." The old save was not tried: he restarts a lot to test things and deletes his saves as he goes. Nothing of D-129 or D-130 is waiting on him now. **Benchmark v14 is read (D-131):** fifty people on the new bodies hold a steady 30 and cost the same as the townsfolk (fewer draws, no time saved).

**Older saves need not work until phase 6 begins** (Matt's card, Dec 24, D-132). Build 3 makes the change first: an older save shows a note and a new game is started; settings are kept.

**What the new bodies leave for later builds:**

- **Gear:** the apron, the Company vest and helmet, and the diver's jacket are drawn and checked and not made: `tools/people/README.md`, "A new garment". The underclothes stop at the knee and have to be painted to the ankle before
  clothes can come off. The pack's "dock coat" and what the player is seen in are still two different things (they always were).
- **The townsfolk on these bodies** (Matt, Dec 23; the Chromebook holds 25 different looks on 50 people, D-131; more is not tried): `makePerson` takes such a look for anybody (`{ base: true, ... }`), and `opts.size: 512` paints them smaller. Six shared faces: a face is `face.webp` with `face-parts.webp` in the
  base's folder, so another face is another pair of files on the same head. The benchmark's crowd (`newBodies` in `src/main.js`) shows what it costs.
- **Crime and law:** the hook and the thief's brand are cut out already (`public/assets/characters/marks/hook.webp`, `thief.webp`): add them to `MARKS` in `src/base.js`.

**After builds 3 and 4, before build 5: plan phase 4's other half with Matt, on question cards.** Crime and law (suspicion, the watch, punishments, fences, trials), gear and changing clothes
(armour, taking clothes, disguises, the guns and melee weapons), and backgrounds. Its story was finished Dec 21 and 22: the Story lock's "Lore: Goodhaven's law" and "Lore: law, fences and gear", the Phase 4
tab's "How the phase 4 notes connect", and phase 4's rows in Game needs. Stealth and trading depend on it. **Bring it up with him if he doesn't.**
Three more for the same session (Matt, Dec 24; the Phase 4 tab, "Three more for that planning session"): **the menu must stay organized as things are added** (every build that adds things to carry, wear or fit says where they go;
the Pack is one long list under headings today, `src/pack.js`); gun attachments must be seen on the gun, with no mini game needed (phase 7, the three marked spots the same on every gun); and a turning 3D preview for clothes and
armour with the gear build, which must look good in the menu (the creator's figure can be used again; the Pack page is empty below the item's card and the You page under the portrait; show him a picture of both pages before building them).

**Still waiting on Matt from build 2:** the rest of the Chromebook list at the end of the Phase 4 tab, "Build 2 as built". Answered on Dec 23: the benchmark (D-128); the five water sounds are "All good"; build 2 plays "Good, with small problems", so **Opus 5.6 goes on with builds 3 to 6**. The problem was people jamming at the ladder: put right the same night (D-129).

**What build 2 left for later builds:**

- **Builds 3 and 4:** the six (and later the fifteen) can go under for good until the protection switch is in. `NEVER_FIGHT` (`src/swim.js`) is the seven who never hit back: so far
  only climbing out of the water asks it. **Their words are final (Matt, Dec 23): use them exactly as written, and write no stand-ins.** What to take is under "The words are final" below. They go into
  `src/data/barks.json`; `overboard.js` shows how a line is asked for (`barks.say(group, who, { after, alive })`).
- **Build 3, small (Matt, Dec 23):** townsfolk who walk or run into a hanging sign, a lantern or a banner make it swing or wave, as you do. Somebody he had chasing him ran through a banner and a sign, and neither
  moved. Today `updateSwingers` (`src/swing.js`) looks only at the player's body (`area.swingPlayer`) and at loose things. Give it everybody near a hanging thing, and limp bodies, with the same reach and `cool`;
  the push comes from their speed, so a run swings it harder. Look only at people close by, so 100 in town cost next to nothing, and add a check to the smoke test (a runner through a sign and through a banner).
  **They try not to (Matt, the same day):** "In real life people would duck or go around it but they don't always have to in the game. People don't always pay attention." So, once for each hanging thing as somebody
  comes up to it: go round it if the walking map has room beside it (as `npc.js` steps round people), or else dip the head and shoulders under it as they pass, or else not notice and hit it. First guesses, for Matt to
  overrule: walking, about 1 in 6 doesn't notice; chasing, running scared or talking as they walk, about half (drunk too, from build 8). The dip is a bend of the neck and back made in code, in stride, and never the crouch clip: Matt
  has already disliked people who "get into a crouch to run away" (DECISIONS.md, "Running away"). Look at it close up and from the side. Check that the hits still happen, so the swing is seen.
  **Hitting their head hurts (Matt, the same day):** a wooden sign or a lantern, never a banner or other cloth. Calm: a groan, a stop of a second or two with one hand rubbing the head (`npc.handsOn`, as Junie's pointing
  uses it: `src/reach.js`), then on their way. In a fight: only the groan. Chasing the player: nothing, they are too angry to notice (the sign still swings). Running scared: only the groan. Somebody with both hands full
  or a missing arm doesn't rub. People hit in a fight groan as well. The groans are the pain sounds this build makes anyway (Matt picks them by ear): ask for one or two soft ones for this, with the Ludo cost first.
  No new words are needed. He said it can be left out if it costs too much: it draws nothing new, so only the sounds playing at once need a cap.
- **Build 8, small (Matt, Dec 23): drunk townsfolk.** "When they are drunk they groan, maybe swear, then rub their head and stumble off." Only the player was going to get drunk, so this adds a few background townsfolk
  leaving Lottie's late at night, weaving on their way home, who miss hanging things about half the time. Not the named people (the build chat's reading: Matt can overrule). It builds on build 3's groan and head rub.
  The weave is made in code on the ordinary walk: there is no stumbling clip in the library (look again, free ones first). Their few lines are final (Matt, Dec 23): the plan doc's Story tab, "Phase 4 words", part 4, "Going home drunk". Use them exactly as written.
- **The new Jonah and Wren:** your own hands are put on somebody's shoulders in the water in `src/body.js` (`player.tow.sea`); their arms' length sets how far off you hold them (`TOW`).
- **Phase 5 and any new water:** give the place `water` with `bounds`, `level`, `surface` and `ladders`; everything else follows (`src/watermap.js`). Boats people can fall into work by themselves.
- **Quest 1:** Verna's line has "(brother)" in it: put the name in where `barks.own` is called for her.
- **Warm months:** `cold` in `makeBarks` says yes always (act one is late in the fall): it needs the calendar when there is one.
- **A quick look at anything:** `tools/dev/step.mjs <script.js> <out folder>` steps the game by hand and draws only the pictures asked for (the header says how).

**The words are final: parts 1 to 6 of "Phase 4 words" (Matt, Dec 23; the plan doc's Story tab, "Phase 4 words" sub-tab, revision 59).** Builds 3 to 8 use them exactly as written. No build
writes stand-ins for anything they cover; if a line is missing or does not fit what is built, ask Matt (the Story chat writes it). Only part 7, the perks, is open: it waits for build 9 to
send each perk's effect.

- **Builds 3 and 4 take:** part 3, the fifteen's own "Bumped", "Hit", "If you keep hitting" and "Waking up" (all fifteen have all four); part 4, "Running into people", "In a fight", "On fire" (in the
  game since build 2) and "Finding a body"; part 6, what goes with those (hurt, badly hurt, out of breath, out of rounds, on fire, bandaging, winning one, a first killing, finding a body alone, a dead
  person's pockets, dragging somebody).
- **How often a line is heard** is in part 2, under that heading: three game days' rest, the plainest one if all are resting, one own "Bumped" line a day, then "Hey." or "Watch it.", and a look the third time
  in a row. `src/barks.js` has the rest rule already; the bump rule is new.
- **Who fights back** is at the top of part 3. Hester, Faye, Eli, Amos, Price, Verna and Corwin never hit back (`NEVER_FIGHT`), and never use the shared fight lines. The other eight may, but Odessa only the ones
  with no swearing. Amos, Faye, Hester, Price and Verna never swear. After you hurt one of the seven, you say nothing to yourself.
- **Other builds:** getting caught, bribes and threats (part 2, build 6); a hand in a pocket and people looking for you in the dark (parts 3 and 4, build 5); haggling (part 5, build 6); the bath and
  the laundry (part 5, build 8); filthy, bloody, drunk and worn out (parts 3, 4 and 6, build 8).
- **When a build starts,** read the tab again, copy the parts it needs into `docs/STORY.md` (only part 1 and the water and fire lines are there now), and hold the game to them in the lint, as `barks.json` is.

**Read these before planning (all in the plan doc):**

- **Builds 3, 4 and 6:** the Phase 4 tab, "Three more from Matt's cards after the reviews": a good liar keeps what they took (6), secrets fade
  after about a week of game days (6), and seven people never hit back: Hester, Faye, Eli, Amos, Price, Verna and Corwin (3 and 4; build 2 too).
- **Before build 7:** remind Matt about a second builder. The publish guard has to be built first (the Plan tab, "Two builders at once",
  says what `tools/deploy.mjs` must refuse). It is not built.
- **The stealth build:** the Game needs tab, under "Quest 6: Company Property". Four rows are marked for stealth: moving by sound, throwing
  something or whistling, somebody else's noise, and fighting from behind a gate. The watch hounds cannot see, so they
  test hearing on its own. (Quest 6 itself is final and is phase 6 work.)
- **Before the tunnels are laid out (phases 5 and 6):** the Map lock tab, "What quest 6 adds". The long tunnel should pass under the Brooms' porch about
  halfway along, but the porch is 15 m from the grate at its end: they do not line up yet. Bring Matt the options.
- **The new Jonah and Wren (after build 2):** `docs/ART.md`, "Jonah and Wren". The twelve pictures are in `art/jonah-and-wren/`. How hair,
  beards, scars, tattoos and clothes are drawn is answered (Dec 23; `docs/ART.md`, under it). **The test set (one haircut and the leather apron) passed on Dec 23: they lift off cleanly, one apron fits both, and the Art chat is
  drawing the rest. All the hair, beards, scars, tattoos and the law's marks (48 pictures), all 24 clothes and all the armor are drawn, checked and in the repo; `docs/ART.md` lists all 96 under "The pictures so far", with the notes to read before
  planning the creator. New clothes are checked the same way: the new picture less the finished one, at 12 and at 30 levels; parts and holes; the same marks at the same heights in the three views; how far each stands off
  the body and off the other pieces.** (`docs/ART.md`, "The test set passed" and "The sweater and the trousers passed", say what to mend as they are built.)
- **Weapons (Matt, Dec 23):** `docs/ART.md`, "Weapons and lights". The pry bar comes first, as the melee weapon for builds 3 and 4 (the
  drifter carries one); the rest come with gear, and the Rangers' rifle with quest 6. The pictures are in `art/weapons/`.
- **Small items (Matt, Dec 23):** `docs/ART.md`, "Small items", says which build makes which: the molotov and the bandage in 3 and 4, the oil can in 5, the food and
  the beer in 6, the lockpicks and the padlock in 7, the jar of Bile in 8, the ammunition with the guns. The pictures are in `art/items/`.

What it left that a later build will meet:

- **A thing worked on in many parts** (a log split, stacked and replaced) has a file of its own: `live` in `TASKS` (`src/work.js`) hands the whole
  round to it (`src/firewood.js`). Legs come from `npc.stand` (`src/stance.js`). `hold()` puts what is carried where the palms have really got to.

- **Work with the hands** is in `src/work.js`. A new place where somebody works gets `work: { do, at }` in `addSpot` (a task
  from `TASKS`, and the point of the thing it is done to); a place an errand begins or ends gets `slots`. Look at it close
  up from three sides before it is published; `tools/fixes-check.js` then measures it with the rest by itself.
- **A crate that somebody may see** never comes or goes (`Errands.seen`). A crate at an errand's end is fixed until you
  take hold of it (`d.placed`), so it can stand in a cart, whose solid shape is a plain box.
- **The walks** are made in code from `WALK` (`src/assets.js`). If a clip changes, `PACE` and `STEPS` follow from it:
  `tools/fixes-check.js` measures the leg, the hips and the planted foot off the clip itself.
- **The creator's Cancel goes back to the menu**, which pauses the game: a check that opens the creator must shut the menu.
- **A quick way to look at things:** step the game's clock by hand (take over `requestAnimationFrame` and
  `performance.now` before the page loads) and draw only the pictures wanted. Two hundred seconds of town take about ten.

## Where things stand (2026-12-24, after the new Jonah and Wren)

- **The new Jonah and Wren are published** (D-130): `638a005`, 434 checks; benchmark v14.
- **Build 2's ladder is put right** (D-129): `f6d9e1f`, 425 checks.
- **Phase 4, build 2 (water) is published** (D-125): `19acf26`, 424 checks; benchmark v13, saves version 5.
- **Phase 2's four builds are published** (D-106, D-108, D-110, D-113); the last is `e782f17`, 358 checks. Builds 1
  to 3 are signed off by Matt (D-112). Build 4's list is in the plan's "Build 4 as built", with his benchmark run.
- **Phase 2 is done** (D-114): Matt signed off build 4 on the Chromebook, benchmark and play.
- **Phase 4, build 1 (ragdolls and bodies) is published** (D-119): `c0965ae` with its sounds (382 checks, none
  failed; first published as `e816cff`); benchmark v12, saves version 4. Matt has heard its sounds ("good") and
  run the benchmark (read in D-120), and what he saw of the falls, the drag and the sisters became D-120 and D-122.
- **Its touch-up is published** (D-123): `a265907`, 400 checks: Lottie's firewood, the errands' crates with E, the final words of build 1. Waiting on Matt:
  the splitting in motion, the two axe sounds, the search page. Benchmark v12 run again on Dec 23 (read at the end of D-123): a steady 30
  throughout, and every part inside its budget, in the benchmark and in play.
- **Full screen is published** (D-124): `8501962`, 402 checks. Waiting on Matt: Esc and the frame rate in full screen on the Chromebook.
- **The fix pass is published** (D-122): `1e6d1f5`, 396 checks. Matt played it on Dec 22: "It seems like everything is working."
  The two things he saw (Lottie's firewood, the errands' crates) became D-123.
- **Build 1 touched up** (D-120, Matt's six points of Dec 22): published as `a751a76` (387 checks, none failed). Hands on the cart's
  handles, on the body and on a carried crate (`npc.handsOn`, `src/reach.js`); the sisters' whole work done over
  (`src/sisters.js`); a two-handed drag with weight and a free view; a dropped crate is real. His standing rule from
  it: "make it so that people actually look like they are doing the task they are doing". (Every place
  where somebody works was gone through by that rule in the fix pass, D-122.) Benchmark v12 on his Chromebook is read in D-120 (steady 30 everywhere; drawing
  only to the fog's end is not worth building).
- **Matt, Dec 22:** the sisters' uniform and faces wait for phase 5 (the Story chat has decided them). **Ludo is
  connected to the build chat** (`mcp__Ludo__*`): Matt would rather the build chat wrote the prompts and made the
  sounds than upload them himself. One take each ("they usually get it right the first time as long as you prompt
  it well enough"); say what a batch costs in credits before making it; download each file at once with curl (the
  links die in 7 days; `storage.googleapis.com` is allowed in his settings), cut and level it with ffmpeg, add its
  row to `docs/ASSETS.md` and its kind to `SOUND_LIST` and `sounds.json`. A sound that lasts as long as something
  does is held (`hold(kind, vol)` in `src/sound.js`), not played. Build 1's sounds are in (D-119). The Story chat writes the pocket items' words.
- **The plan doc is split into phase tabs (Dec 22; Matt confirmed it).** Phase 4's plan and parked notes are in the
  doc's "Phase 4" tab (under Plan), and each build's "as built" record goes at the end of that tab: build 1's is
  there (written Dec 22, the tab's revision 5). `docs/PLAN.md` here is still the copy from before the split
  (revision 385): read the doc's own tabs, not the copy, until someone refreshes it.
- **The model for builds 2 to 9 (Matt, Dec 22, in the Phase 4 tab):** build 2 runs on Opus 5.6, high, in a fresh
  chat, and Matt plays it to decide. Builds 3 to 6 follow on Opus 5.6 if build 2 plays well; if it doesn't, they
  stay on Fable 5.2, high. Builds 7 to 9 move to Opus 5.6. Go back to Fable if the same bug survives two fixes, if
  something that worked in phase 1 or 2 breaks, or if the Chromebook drops below 30. "Build 2 starts when Matt
  says so."
- **Build 1's pieces:** `src/ragdoll.js` (`RAG`, `HUMAN`, `DOG`, the groups, `Ragdoll`, `ragKeeper`), `src/bodies.js`
  (`BODIES`, `POCKETS`, `SISTERS`, records in `save.memory`), `src/search.js` (the search page), `npc.limp`,
  `riseFromLimp`, `tumble`, `dropCarried`, `handsOn`, `layOut` (`src/npc.js`), `player.drag` (`src/player.js`), marks (`stackKey` in `src/items.js`).
  For build 7 (lockpicking): the keys in `POCKETS` open nothing yet. For
  build 8 (condition): the `f` (fresh) and `d` (dirty) marks have words and no effect.
- **The Story chat's words for builds 3 to 8 are final** (Matt, Dec 23): see "The words are final" above. The perks' names (9) wait for the
  build chat to send each perk's effect. Tell the
  Opus chat for builds 7 to 9 that the player's condition must cover drugs (Bile) as well as drinking. Do not
  change the Story tab or the Story lock.
- **Next:** phase 4's story-free half, beside the Story chat's phase 3 (D-115), planned with Matt in D-116 and hole-checked in D-117: nine
  builds, in the plan doc's "Phase 4, first half: the plan" (which model runs each is above): builds 1 to 6 (ragdolls and bodies,
  into the water, fuller combat in two, stealth, trading); builds 7 to 9 (lockpicking, the player's condition, skills and perks). Backgrounds, crime and law, and gear wait for the story lock. A new build chat reads
  this file, `DECISIONS.md` from D-110 on, that plan section, and phase 4's rows in the plan's Game needs tab (the
  Story chat's sub-tab, Dec 20: when the build chat starts a phase, it reads that phase's rows).
- **Fire:** the fire-damage table is on (`ENABLE_FIRE_DAMAGE_TABLE` true; the lint fails if it is false). Checks
  written for fire as it was turn `fireRules.on` off while they run. People burn with `FIRE_LOOK` style B.
- **Build 3's pieces:** `LIE`/`fallRoom` (`src/npc.js`; phase 4's ragdolls keep `fallRoom`), `HAUL`/`haulSpot`,
  `CLIMB`/`ladderStep` (`src/player.js`), `CLIMB_HANDS` (`src/body.js`). A new ladder is one entry in `area.ladders`.
  No sounds for the ladder or the haul yet (Matt's to choose).
  For phase 4 (the plan's "Water needs townsfolk who can swim"): the ladders' data is anyone's, the climbing is
  the player's own; townsfolk need their own mover over `area.ladders` (D-112).
- **Draws:** sending the picture is 10.5 to 11.1 ms of 11 on the Chromebook with 50 people (v12 to v14, D-128, D-131), on the old bodies and the new alike, and 10.7 to 11.1 in the gunfight step.
  Builds 1 and 2 added none in town (the shelf
  goods are one draw per look indoors). Keep new draws down.
- **New checks:** `tools/controller-check.js` (every menu walked; a new menu or page goes into its walk),
  `tools/build2-check.js`, `tools/build3-check.js` and `tools/bodies-check.js` (D-119; its `fresh(place, count)`
  empties a place of people and memory before each part, because main's `populate` puts the six back). A check
  that kills or knocks someone out waits for the body to come to rest (`!n.rag?.active`) before measuring it. In a check, wait on what is measured, not on a count of
  frames, and keep knocked-out people down until they are measured (both bit build 3's check).
- **Two more chance failures, mended on Dec 24:** somebody killed who fell the other way because something stood where they would lie (a second try now), and a dropped crate leaning on something counted as hanging in the air.
- **Known chance failures in a full run:** the pub stairs line. ("Locked on to someone knocked down" was a wait
  of four seconds on the wall's clock that a slow machine outlasted: twelve since D-119.)
  The shot-sound line was a crate settling or a sign creaking at the moment of the shot: since D-119 it counts only
  a gun's own sounds.
  Four more were found and fixed in D-119, all from a wait counted on the wall's clock on a slow test machine: the
  air's mix read before a frame had passed (now three frames are waited as well), the vault
  (waited 900 ms; now waits for the vault to end), the view's bob (read from too few frames; now timed on the
  game's clock) and the new game's two clicks (the test browser's own clicks came more than the button's four
  seconds apart; now the page's own). A check that leaves the dog dead or anyone lying calls `__wl.bodies.forget()`
  before it goes back to town, or the next check finds them so. A fifth was the game's own: a private room's visit was not over
  if you went out and back in within a moment (`src/owners.js`; a door trip now always starts a new visit).
- **A line that fails only in the full run** is usually something an earlier check left behind: all of them share one
  page. `tools/dev/chain.mjs '<expression>' <checks...>` runs checks one after another on one page and prints the
  expression after each (D-120: the fire check left the player with a hurt leg, and nobody jumps on one).
- **Never ask the test browser for the mouse in a check** (D-125): it gives it late and takes it back when it likes, and each time it is taken the handbook opens and the game stands
  still for whatever check comes next. To press the mouse button, tell the game it has the mouse: `Object.defineProperty(P, 'locked', { value: true, configurable: true })`, and `delete P.locked`
  after. The suite says a page error, with where it came from, when it happens.
- **One error not explained** (D-125): the first full run of build 2 ended with "Cannot read properties of undefined (reading 'length')" three times or more in the browser's console, with
  nothing to say where from. It was the run the handbook kept opening in. The two full runs after it had none, nor did the water check with the handbook opened and shut all through it. If it comes
  back, the suite now prints where it came from.
- **Wait for the run to end** before starting another: `until grep -q "^exit" log`. A wait that times out has not
  seen the end; check `pgrep -fa "npm run deploy"` first. (Twice in build 2 a second run was started over one.)
- Still open and Matt's: his "Copy my choices" paste from the sound test room, and his ear on the breaking sounds. (The fire is signed off, D-114; phases 1 and 2 are done.)
- **The pamphlets quest gets a second pass** (Matt finished it in under three minutes, Dec 23): the Story tab's "Side quest 1: The Pamphlets". It is rebuilt in phase 5, when the quest moves into the real
  square. Nothing to do before then.
- Still the build chat's own words in the game: each item's worth in Betties (`src/items.js`) and the handbook's
  small plain labels (`src/data/handbook.json`, "plain").

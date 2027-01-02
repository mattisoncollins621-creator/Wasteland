# For the build chat: how this repo is worked on

Written by the build chat on 2026-12-19, at Matt's rule that nothing should live only in an old chat (plan doc,
"When to start a new chat"). A new build chat reads this first, then `DECISIONS.md` from D-096 on, then the plan
doc's newest sections. `ARCHITECTURE.md` says what each file is; `docs/RULES.md` lists every rule and its check.

## Matt, and what he has asked for

- **Laptop first (Matt's card, Dec 26, D-146).** The game is built for his HP Victus (RTX 3050, Ryzen 5 7535HS, 8 GB, a 144 Hz screen). The simpler setting made for his old Chromebook stays in the game, for weak machines.
- **The Chromebook is not tested any more (Matt, Jan 2, D-162).** No build is judged by it or held up for it, and there is no Chromebook check at the end of a build or a phase. Phase 5's hard test is a steady frame rate on his laptop with the whole town in. Where older notes here ask for a Chromebook run, read the laptop.
- He also tests on a work PC. He
  plays with a mouse and an Xbox controller. He reads on his phone: keep replies short.
- His standing instructions: "ask me open decisions as question cards in chat, not as lists in a doc. You can't
  hear sound or see the game running on my Chromebook (now: the laptop), so tell me what you couldn't test and what I need to check.
  Keep the plan doc updated as decisions are made."
- **Push back first (Matt, Dec 20, D-111):** before building what he asks for, check it against the plan. If it
  disagrees with the plan, or a later phase will replace the work, say so before starting (which part of the plan,
  what would be thrown away, what to do instead) and let him decide, as a question card. "I can always push back of
  course but I also don't always know for sure if what I'm asking for goes against the plan."
- Every published step ends with a build and a short checklist for the laptop. Where a reading had to be taken, say
  which, and that it is his to overrule.
- Story words are used as written (Matt, Dec 19: "Use the words as written. Where the quest and the game differ,
  follow the "matched to what is built" list."). The lint holds some of the game's words to `docs/STORY.md`.

## Where things are

- Repo: `mattisoncollins621-creator/Wasteland` (GitHub says it "moved"; pushes work). The Story chat and the
  planning chat push to it too: if a push is refused, fetch, look at what came in, rebase, push. Never force-push.
- **The kernel sometimes kills the benchmark's browser** in a whole run (this workspace has 8 GB and the test runs two browsers): "Target crashed", and then it passes twice by itself. The game takes no more than before (3.2 GB in all, measured on both builds, Dec 31). Run nothing heavy beside it.
- Live site: https://mattisoncollins621-creator.github.io/Wasteland/ . The workspace cannot reach it, so the live
  page is never confirmed from here. The handbook's cover shows the build number; Matt reloads once if it is old.
- Plan doc: https://claude.ai/artifact/RCQueDbPdZNzDx4Kt5YBgt. Since Dec 22 each phase has its own tab under Plan ("Phase 4" is the build
  chat's: the plan, the parked notes and each build's "as built" record). The Story chat writes the Story tab and its sub-tabs, the Art
  chat the Art tab: read those, never write to them. Read a tab again before writing to it. `docs/PLAN.md` and `docs/STORY.md` are copies;
  their first lines say of which revision. `docs/PLAN.md` is from before the split (revision 385): read the doc, not the copy.
- The plan's "Which model to use for each part" table says which model and thinking level each piece is for.

## Publishing

1. Commit the code first. Then `npm run deploy` (build, `node tools/lint.mjs`, `node tools/smoke-test.mjs`, then
   `node tools/deploy.mjs`, which publishes to gh-pages and stamps the short commit). About 17 minutes for some 550
   checks, so run it in the background, writing to a log, and poll the log for `^FAIL`, `^FLUKE`, `^FAILED`, `Published`, `^exit`.
   A `FLUKE` (failed once, then passed twice by itself) does not stop a publish: name it in the report to Matt and fix it (his card, Dec 26).
   Before a build is published, run everything once with other dice too (`node tools/smoke-test.mjs --seed 2`).
   **The publish guard (D-154):** the publish is refused, before the tests and again right before the push, if anything is not committed, if the
   commit is missing anything on `origin/main`, if GitHub cannot be asked, or if `SAVE_VERSION` is lower than the live game's. The refusal says
   what is missing: bring it in, test again, publish. `node tools/deploy.mjs --check` only asks. There is no way round it, on purpose. **To go
   back to an older game,** undo the work with new commits on top of main (`git revert`) and leave `SAVE_VERSION` as it is, or higher.
2. Then `git push origin HEAD`. Hold docs commits until the run has finished, so the published commit is the code
   that was tested. Publish only from a full pass.
3. While a test or a deploy runs in the repo folder: do not build there, do not run `tools/view-shots.mjs` or the
   helper runners there, and do not edit anything in that folder: the tests use the `dist/` made at the start, but since D-154 a
   change that is not committed when they end has the publish refused. Work on in a side copy (point 5). Look first: `pgrep -fa "view-shots|smoke-test|vite"`. Stop only programs you
   started. A background job can be lost if the workspace restarts.
4. There is no `npm run lint`: use `node tools/lint.mjs`.
5. **A side copy to build in while a pass runs:** `git worktree add /home/claude/ww -b <branch>`, with a link to the packages folder (`ln -s /home/claude/wasteland/node_modules`). Never commit that link: merged
   to main it takes the packages folder's place (D-130's night; `npm ci` puts it back; `.gitignore` now covers it). Build there with `npx vite build --outDir dist2` and look with `DIST=dist2 PORT=4196 node tools/dev/step.mjs ...`.

## The checks (D-145)

- `node tools/smoke-test.mjs` runs all of `tools/checks/*.mjs`, two at a time, each in a browser of its own that starts from the same save. `node tools/smoke-test.mjs law gore` runs only those; `--not a,b`, `--seed 2`, `--once` (no second look), `--real` (the wall clock), `--shots`. Needs a fresh `npx vite build`.
- **A new check** is a new file there: `export default async ({ page2, check, fs, ... }) => {...}`, with `export const opts = { place: 'pub', real: true, deaths: 1, menu: true }` if it needs them. The long ones that run inside the page stay in `tools/*-check.js`. It may count on nothing another check did, and need not tidy up after itself.
- **Time in a check is the test's own** (`tools/checks/clock.js`): 30 frames a second of game time, moving only while an awaited check waits or steps the game by hand (`__wl.step(dt)`), and still while things load. Never wait in a loop on `performance.now()`: use `__T.jump(ms)`. One frame in 15 is drawn (`__T.draws = 1` for all of them).
- **If you step `player.update` by hand,** step the solid world with it (`W.area.world.step()`), or your body is left behind and you sink.
- When a check fails, first find out which it is: a fault in the game, or in the check.
- `__wl` on the page holds what the checks reach. The test browser gives pointer lock without a click. Frame rates measured here mean nothing; only Matt's own computers say.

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
  before a download. The last of it: 80 for the eight named people (D-147) and 40 for the watch's hat and hair (D-149); 2,312 left. **How:** the workspace cannot reach Meshy's upload address, so push the pictures to the repo (with their row in `docs/ASSETS.md`) and give their raw.githubusercontent.com addresses; the finished shape comes down with curl.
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

## Next: phase 5, build 1, the ground (planned Jan 2, D-163)

**Phase 5 is thirteen builds** (the plan doc's Phase 5 tab, "The plan for phase 5"; D-163 has Matt's cards and what the code has to change for build 1). Build 1 is the ground, by one builder alone; a second builder starts after it. Read for it: the Phase 5 tab's "Build 1, the ground", "What stealth needs from every place" and "Where that clashes with the story", then the Map lock tab. The one thing waiting on Matt is playing build 9, before build 1 is published.

**Build 9 is done:** skills, perks, backgrounds and lessons (D-161), published all at once (Matt's card, Jan 2). He is to play it and say. Build 8's checklist is still open too. **The second builder** is settled: after build 1 (D-163). **Waiting for something else to be built:** Survival's perks (hunting and cooking; the Trapper's pick waits for them), Royce's lesson and his Shove (his words are in the data already: `lessons.royce`, `taught.royce`, `keys.royce`), and Gus's lesson indoors (the Watch hall has no inside yet: he gives it in the street, in the evening).

**To check when the slip at the foot of Main Street is built** (phase 5, with rowing; the Story chat, Jan 1): quest 13's boat goes off it at midnight, about three and a half hours after low water, and sinks 15, 10 or 6 m out, by how much of the crowd went home. It has to be deep enough to swim in for 15 m straight out. Today the bottom off the quay there is 5 m down from the edge on, with no tides; two boats lie tied up about 10 m out (x 0 to 4, z 35 to 41), and that lane has to be clear. Timed on Jan 1 with two people floating 3 m apart: the second is reached after 8 s at 6 m, 17 to 19 s at 10 m and 23 to 31 s at 15 m, and they have 20 s. At 15 m Beau goes in for the other as soon as you take hold of the first; at 10 m only if you are too slow.

**The live build is `53426fc`** (762 checks in 72 parts, Jan 2): build 9, skills, perks, backgrounds and lessons (D-161), all at once, with which build 9 is done; Matt has not said anything about it yet. Before it `62e3061` (739 checks in 71 parts, Jan 2): build 8's second half (D-160). Before it `522a227` (721 checks in 70 parts, Jan 1): build 8's first half, how you are (D-159), with Lottie's beer never running out, which Matt found (she had six; it takes seven to drop). He likes how being drunk feels ("seems pretty good!"); the rest of it he has not spoken of yet. Before it: build 7, lockpicking (D-158, `8bf4d42`; "Lockpicking felt good!"), with "Give it back." (D-157); trading and fences, the second half (D-156, `b00c8b4`), with which build 6 is done and which he has not said anything about; the first half (D-155; he found nothing wrong), stealth after Matt's playtest (D-153: the neck snap, the struggle, 6 feet, a button for each, E, one line, the mouse's speed), stealth's second half (D-152), with which build 5 was done, stealth's first half (D-151), the freeze in gunfights (D-150), what Matt found playing build D, and the watch's own faces (D-149), clothes and armor (D-148), the eight named people on the new bodies (D-147), build C, nine guns, spears and the flare (D-142); no more stops on Windows, with a freeze log (D-144); and better checks (D-145). **A new paint that first shows in the middle of play goes to `ready.stand`** (`src/ready.js`), or the game stops for it on Matt's laptop. **Phase 4's other half is planned (D-139, Dec 25): read that record first, it has every answer Matt gave.**

**Skills and perks: their pieces** (D-161 says what each does). `src/perks.js`: `GROW` (**a new use is a line there**, and `sheet.use(skill, 'name', times)`; a name it does not know throws), `HOUR` (what an hour of it is taken to be, for the check's sums), `PERK` (every number), `waiting`, `takePerk`. **A new perk is a line in the Story chat's part, the `IDS` of `tools/perk_words.py`, a number in `PERK`, and one place that asks `sheet.perk(id)`.** Only you have `perks`; on townsfolk it is null. `src/perkpage.js` (`perkPage.show(skill)`), `src/bgpage.js`, `src/background.js` (`SIX`, `begin(sheet, id, whole)`), `src/learned.js` (`memory.perks`: `told`, `again`, `once`, `warm`, `kid`, `kids`). `src/lessons.js`: while it goes on they are in the state `'lesson'` (`n.lesson` has `tick`, `struck`, `coming`, `defence`), `player.rooted` holds you still, and the watch leaves it alone; **Royce's is a third function beside `nola` and `gus`** and his id in `ready`. `player.trip(who)`, `TRIP`, `legOut` and `tripGoals` in `src/body.js`; `stance.goal.sweep` puts a townsperson's foot somewhere of its own. `src/bindup.js` (`binder.start`, `binder.finish` does it at once, for checks). `DROP` and `player.fell(v)`; `norush.slow` is multiplied into the frame's time in `turn`. **The kneeling clip only plays its middle now** (`KNEELS`). `?picks=3` gives every skill three picks. `tools/checks/perks.mjs` has all of it; a check that opens the game from a save with no background sets `bgPage.asked = true` first, or the book opens on that page.

**How you are, the first half: its pieces** (D-159 says what each does). `src/condition.js`: `COND` (every number; **a new state is a line in `COND.does`**, and a name in `states()`), `condition.S()` (= `memory.cond`: `fed`, `up`, `rest`, `drink`, `peak`, `hang`, `queasy`, `over`, `heard`), `put()` writes `sheet.cond`, which `src/character.js` reads, and `greeting(n, heard)` is what anybody says of how you are. **Hours that are skipped are counted once:** whoever moves the clock on calls `condition.pass(hours, 'up' | 'bed' | 'rough')` and then `condition.caughtUp()` (`passTime`, the lock-up, `sunk`); a clock that is only set counts as hours awake. `src/sick.js` (`sick.begin(n)`, null for you), `src/eyes.js`, `src/drunks.js` (`drunks.send(who, { at, to, sickly })`), `REEL` and `tipsy` in `src/player.js`, `sinkDown`, `sunk` and `pickedUp` in `src/main.js`, `drunkNode` in `src/watch.js`. Food has the day it was got on it as its `f` mark (`goneBad(key)`). The words: parts 4 to 6 and 17 in `docs/STORY.md`, by `tools/condition_words.py`. **In a test's page `condition.on` is false**, like `watch.on`: a check turns it on. `tools/checks/condition.mjs` has all of it. **For the second half:** filthy, bloody and chilled go in `states()` beside the rest; `WORST`, everybody's lines for them (`folk`, `several`, `own`) and "Feeling filthy", "Feeling bloody", "Clean again" and "Chilled" (`self`) are in the data already. Bile, in phase 5, is a field of its own beside `drink`.

**How you are, the second half: its pieces** (D-160 says what each does). `src/clean.js`: `CLEAN` (every number), `condition.clean` (the same as `clean` in `src/main.js`): `soil(skin, cloth)`, `bloody(hands, cloth)`, `basin()`, `bath()`, `washed(key)`, `seen()`; what is on you is `memory.cond` (`dirt`, `blood`, `rinsed`, `cold`, `chilled`), and what is on a garment is in its key (`d`, `g`, `m`; `onCloth(key)` reads it, **`clean.mark(key, marks)` is the one way to change it**: it keeps what you wear on you). A price is `forYou` and `toYou` in `src/trade.js`, from `sheet.cond.price`. `soil(mesh, top, under)` in `src/blood.js` shows it, `body.soil` on you. `src/washing.js`: **a new place to wash is a line in an area's `basins`** (`{ kind: 'pump' | 'stand' | 'home' | 'lottie', at, yaw, out }`), and a place to get warm a point in its `warm`; `hold()` says where your hands are, `washGoals` and `tubbed` in `src/body.js` put them and your legs there. **Your own house in phase 5** needs a tub of kind `home` and a washstand; Beau's "wash your face" in act two (the washbasin) is `washing.basin`. `src/laundry.js`: `memory.lottie` (`bath`, `wash`, `said`, `after`). `holdNose(n)` and `bloodSeen()` in `src/main.js`; `crimes.state.red` is when the watch last saw blood on you. The pub has a fourth bulb, in the bath room. The words: part 17, sections 8 to 12, and "Lottie's bath and laundry" (part 5). `tools/checks/clean.mjs` has all of it; `clean.on` off is for the first half's checks. **In `tools/dev/step.mjs`, what goes on through the dark of a blink (a bath, clothes) needs real time:** run it in little steps with a wait between.

**Lockpicking: its pieces** (D-158 says what each does). `src/locks.js`: `LOCKS` (**a new lock is a line there**: how hard, whose, what kind; a door asks `throughDoor` in `src/main.js`, a chest `c.lock`), `PICK` (every number of how it feels), `memory.locks = { open, held, bought, told }`. **For quests:** `locks.keep(id, why)` holds a lock open past its hours until `locks.letGo(id, why)`, and says so to everybody who asks (act one needs Amos's store open after six on two nights: phase 6); `locks.setOpen(id, true)` is for tests. `soldPick` and `memory.locks.bought` remember a lockpick bought from Amos. `src/models/locks.js` has the pick, the bar, the padlock, the plates and the roll; `body.lockGoals` puts the hands on them, and `src/hands.js` has the `pinch` (cut with `tools/dev/pinch.mjs`). Getting caught is `atLock` and `brokeIn` in `src/caught.js`; the owner finding it later is `break` in `src/crimes.js`, quiet unless somebody saw you. The words: part 16 in `docs/STORY.md`, by `tools/lock_words.py`. `tools/checks/locks.mjs` has all of it. **A check that goes in at a locked door or a chest opens it first with `setOpen`.** The body kneels with its back straight (`UPRIGHT`, undone before the mixer every frame, because the mixer does not write a bone that did not change).

**Trading, the first half: its pieces** (D-155 says what each does). `src/trade.js` (`TRADERS`: **a new trader is a line there**, their words in `src/data/trade.json` and `area.sell(d, who)` for each thing on their shelf; `TRADE`: the haggling's numbers; state in `memory.trade`), `src/tradepage.js`, `src/eat.js`, `src/models/food.js`, `src/models/camp.js`. A thing with `forSale` and an owner is bought from the page and stolen by hand; `owners.brokenAt` brings it back on the third day. The drifter: `GUNMAN.peace`, `hostile`, `angry`, `atEase` in `src/npc.js`, `robbed`, `theirs`, `offered` in `src/caught.js`, `drifterCross` and `campTick` in `src/main.js`. **The test's pages** open with `?pier` and the old drifter who shoots; `tools/checks/trade.mjs` has a page of its own without either. The words: parts 5, 14 and 15 in `docs/STORY.md`, by `tools/trade_words.py`. **For quests:** `memory.sold[kind]` = `{ to, day, from }` for anything stolen that you sold on: act two's quest 7 asks whether Amos's rifle (`lever_rifle`) was sold (the Story chat, Dec 29). "You sold it to somebody else" and "If he hears about the coat first" wait for phase 5; "If you're selling, set it down" is kept for The Drifter's Photograph.

**Trading, the second half: its pieces** (D-156 says what each does). `src/chests.js` with `area.chest(id, pos, { yaw })` and `area.chests` (the locks are on these since build 7), `src/orders.js` (`ORDERS.list`: a job is a line there and its words in `drifter.jobs`; state in `memory.orders`; `crimes.onTaken` and caught's `went` tell it that a thing went back), `src/holdup.js` (`n.alarm(player, 'hold')` begins it, `n.holdsUp` says it is on, `gunman.hands` that he would still say something first; `witness.state.drifter.away` while he is gone), `src/inhand.js` (`n.takeHold(what)`: for a person who has to have a thing in their hands while they talk; **a new thing is a branch in `hands` and `hold`**, and it is seen in `tools/dev/step.mjs` from odd angles only with `player.syncCamera` put aside, or the talk takes the camera back), `src/yell.js` (`WORDS.temper` for the named), and `n.mood = { kind: 'fear' | 'anger', t }` for a face. `talk`'s `extra(n)` adds a reply to whatever anybody opens with. `tools/checks/jobs.mjs` has all of it. **For build 8:** the drifter's Bloody, Drunk, Filthy and Worn out lines go before his other openings (`drifterNode` in `src/main.js`).

**Stealth, the first half: its pieces** (D-151 says what each does). `src/dark.js` (`player.lit`: the light on you, which `seenFrom` in `src/senses.js` goes by; `dark.room`: whether the lights of the place you are in are on), `src/snuff.js` with `src/lamps.js` (each lamp and bulb lit, out or broken; saved as `memory.lamps`), `src/hush.js` (`player.tread`, `player.cover`, the loose boards, `area.creaks`), `src/grass.js` (`area.tall`), `src/listen.js`, `lean` in `src/player.js`, `src/stealth.js` (the ladder: `clue(n, at, kind)` is something to go on, `sure` is seeing you; the pair on a night on edge; sleepers: `stir`; the next day: `day`). `watch.occupied(n)` says whether the watch have their hands full, and then the ladder leaves them alone. A line of it is said by `barks.put`, so nobody talks over anybody. The words: `src/data/stealth.json`, from `docs/STORY.md` by `tools/stealth_words.py`. **In a test's page `stealth.on` is false**, like `watch.on`: a check turns it on. `tools/checks/stealth.mjs` has all of it. `tools/dev/step.mjs` with a random prowler found the one mistake the checks had not (somebody held and never let go): do that again after changing the ladder.

**Stealth, the second half: its pieces** (D-152 says what each does). `src/takedown.js` (`near(pocket)`: who is in front of you with their back to you and no idea, from 1.85 m; `begin(n, kill)`, `stop`; `T.g`, `T.snapAt` and `T.over` are its moments; the held one's side is `seize`, `heldTick`, `letGo` in `src/npc.js`, your arms `holdGoals` in `src/body.js`), `src/pocket.js`, `src/oil.js` (the mark `b` on a lantern, a candle or a can: hundredths used, in fives; `strength(d)`), `src/watchgun.js` (`crimes.state.gun` while it is gone; `holder()` is who has it), `noise` and `dark` on every garment (`src/items.js`, `WORN`), and `bodies.lightAt`. `n.headTurn(q)` is how somebody's head is really turned, for a hand that has to be on it. `unaware(n)` is the one rule for whether somebody has no idea of you: use it. **`player.canLeft` asks whether what you carry would go into your left hand, `player.toLeft()` puts it there:** the first cut of this asked with the second, and the lantern jumped hands. The words: `src/data/stealth.json` (parts 12 and 13) and `pocket` on each sheet in `src/data/law.json`. `tools/checks/stealth2.mjs` has all of it. **For build 6:** oil and the watch's shotgun need prices and people who will or won't buy them, and Amos sells no oil once act one's quests are in (phase 6).

**Build D is done: clothes and armor (D-148) and the eight named people on the new bodies (D-147).** The eight's things are `TOWN` in `src/base.js`, made by `tools/people/town.py` (`WHO`, `SPEC`, `FACES`), `loose.py` (coats, aprons) and `worn.py` (cap, glasses); a look says `faceOf`, `hat`, `glasses`, `brow`, `beardHair`; `keepLook` holds their pictures for the whole game. The rest of the town follows the same way in phase 5.

**Build D's pieces:** what a thing to wear is: a row in `ITEMS` (`src/items.js`: `slot`, `look`, `stops`, `wear`), its words in `src/data/clothes.words.json` ("Phase 4 words", part 11), its shape in both bodies' files (`tools/people/gear.py` and `export.py`; `python3 export.py wren` makes one body alone) and folded (`folded.py`, `FOLDED` in `src/models/clothes.js`). `lookOf(gear)` turns what you have on into a look; `dressed` and `bodyMaterial` in `src/base.js` join and paint it, a page of the picture for the body, the top and the armor; `gloved` in `src/hands.js` puts gloves on the jointed hands; `src/figure.js` is the turning figure; `src/rumour.js` `dress` is what people say about it. A sheet's `hurt(amount, limb, { part, club, behind, fire })` says where a blow lands. **The body is made again** when what you wear has changed and the book is shut (`wearing` in `src/main.js`). **A check that empties the pack** leaves you in your underclothes. **Doors:** `hud.veil`, and `ahead` (`src/main.js`, `src/ready.js`) makes the insides' drawing programs while the handbook is open. **The export takes 16 minutes and a gigabyte and a half: run it alone** (a browser beside it had it killed).

**Before stealth, done (D-149, Dec 27):** the watch run to shots and look for a killer (`HUNT`, `lookFor`, `hunting`, `comeIn`, and `heard`, `wanted`, `sighted` in the api, `src/watch.js`; `area.onBang` tells them of a shot, `crimes.onWanted` of proof): **stealth's ladder grows out of this, it is not to be built beside it.** `droop` and `ELBOW` in `src/gunhold.js`; `wristRing` in `src/hands.js`; `onLadder` in `src/ladders.js`; `armor: 'watch'` (a jacket over a sweater, as the diver's is). `tools/checks/playtest-d.mjs` holds all of it. A check that steps the game itself does it by frames (`requestAnimationFrame`): `__wl.step` alone does not work the watch or your own body.

**Anything new in the frame goes in a `part('what', () => …)` of its own** (`src/main.js`, D-150): a mistake there is noted in the freeze log, under MISTAKES, and the rest of the game goes on. Before that one mistake anywhere stopped the picture for as long as it lasted. `tools/checks/gunfight.mjs` shoots at everybody with every gun: when the watch or the guns change, run it with a few seeds. The workspace can restart in the middle of a publish run and kill it without a word: if the count of parts in the log stands still, look whether it is still running.

**The watch's shotgun** can be taken (D-152). It is a thing of its own ("The watch's shotgun", `watch_shotgun`), beside the ordinary Shotgun; the one on Gus's back is drawn by `src/gear.js` and the one in your hands by `src/guns.js`, from the same shapes. Killed instead of knocked out, whoever had it, all three say the Anybody lines. **For phase 5:** the places that must stay shut or hidden for the quests are a table in the Phase 5 tab, "Where that clashes with the story". The Pruitt house in the test town is a stand-in: nothing on its shelves is to be picked up or read (the real Volume Six is on that house's shelf, quest 9). **The laptop's limits and the open coast** are written into the Story tab's act two plan and the Map lock (the Story chat, Dec 27).

**The order now:** 7 lockpicking (one builder: Matt, Dec 29; a second builder is looked at again before phase 5), 8 the player's condition, 9 skills, perks and backgrounds. Builds 5 to 9 keep their old numbers because the Story tab's words are marked with them.

**Build C's pieces:** `src/guns.js` (`HELD`: how each gun is held, aimed, kicks and is loaded; `spotsOn`: where attachments will go), `src/gunhold.js` (both hands on it, the loading step by step, its moving parts, its sounds), `src/data/guns.json` and the two sheets of paint (from `tools/make_guns.py`), `GUNS` in `src/combat.js` (what each does), `src/models/ammo.js`, `src/data/guns.words.json` ("Phase 4 words", part 10), `src/spears.js`, `src/flare.js`, `signal` in `src/watch.js`. **A new gun** is a cut in `make_guns.py`, a row in `HELD` and in `GUNS`, its words, and a picture from `tools/make_arm_icons.py`; the wheel, the Pack, wear and fixing follow. The watch's own shotgun is `watch_shotgun`: yours to fire is `GUNS.watch_shotgun`, theirs `WATCH_GUN`. `tools/guns-check.js` tries all of it. **A check that brings the watch out** starts by clearing `memory.law`: a crime left over from an earlier check has them arrest you instead (D-142's first full run).

**The words of the law** are `src/data/law.json`, made from `docs/STORY.md` by `tools/law_words.py`: change a line there (from the plan doc) and run it again. `W.work.nets.goalNow` is the nets line until the net loft is built (phase 5): then it goes.

**Build B's pieces:** `src/arms.js` (the table `ARMS`: how each hand weapon is held, swung, heard and worn), `src/data/arms.json` (their shapes, from `tools/make_arms.py`), `src/data/arms.words.json` (their words, from "Phase 4 words", part 9), `src/wear.js` (`WEAR`; the mark `w` on a pack line), `src/wheel.js` (`WHEEL`), `src/torch.js` (`TORCHES`), `src/models/workbench.js`. **A new hand weapon** is a cut in `make_arms.py`, a row in `ARMS`, a row in `WEAPONS` (`src/combat.js`), swings in `src/blows.js`, its words, and a picture from `tools/make_arm_icons.py`; the wheel, the Pack, wear and mending follow by themselves. **A thing's name inside a sentence** is `inWords(kind)` (`src/items.js`), which keeps "Company" its capital. **On the screen it is "fix" and "repair", never "mend"**, but for nets and cloth (Matt, Dec 26; the keys in the code keep `mend`). **A note or key that belongs to a quest** goes under Quest things until the quest closes, and then back under The rest: build that with the first quest that has one (part 9, section 7). `tools/arms-check.js` tries all of it.
**What each check in the page found** is kept as `/tmp/wl-<check>.json` by the full test: look there first when one fails. **"unreachable" or "recursive use of an object" in a run** means something touched a Rapier body that had been removed: look for a person or a thing used after `gone` (D-141). **Run nothing else beside the full test:** on Dec 26 five steps failed in a run that shared the machine, and none of them in the next two runs.

**Build A's pieces:** `src/crimes.js` (the record, `LAW`), `src/caught.js` (owners and witnesses, `CAUGHT`), `src/watch.js` (`WATCH`), `src/gear.js` (club, shotgun, lantern, `CARRY`), `src/lockup.js`, `src/amends.js`, `src/rumour.js`. A crime of a new kind goes through `crimes.record` and `crimes.hold`; everything after that follows. A conversation node can be made on the spot (`src/talk.js`). `director.hold(id, at)` borrows one of the named for something, `release` gives them back to their day. `tools/law-check.js` tries all of it; on `?skipcreator` and `?hour=` pages the watch keep to themselves until `watch.on` is set.

**Not in phase 4 any more:** taking clothes off people, disguises, the public shamings, the real cell and breaking out of it (phase 5); trials, exile and the boat (phase 6).

**What build 4 left to build on:** marks on a body go through `markBody` in `src/blood.js` (kinds `BLOOD`, `BRUISE`, `CUT`, `RAW`, and `WRAP` for a bandage), never into a picture; marks on the world (blood, holes, soot) are one mesh, `src/gore.js`; what comes off goes through `lose` and `gore.sever`, the dog's too; what a body keeps between visits is `rec.hurt` and `rec.wound` in `src/bodies.js`. A new hand weapon is a shape in `src/bar.js` (`weaponMesh`, `LOOSE_WEAPONS`), a row in `WEAPONS` (`src/combat.js`) and swings in `src/blows.js`; everything else follows. A loose thing burns if it is in `BLAZE.burns` (`src/blaze.js`).
**A check that shoots somebody dead** gets them dead: the suite turns off `WOUNDED.odds`, `WOUNDED.drops` and `LAID.odds` at its start, and `tools/hurt-check.js` turns on what it needs. Without that, about 6 in 10 would lie there hurt.
**Build 5:** molotovs can be made (a bottle, a rag, lamp oil), if Matt wants it. **The character creator** asks which parent died, one day: put it in `memory.parent` ('mother' or 'father') and Verna's line follows.
**A blow that reaches lands** (D-135 to D-137), unless it is blocked, parried or they are seen to get out of its way. A swing is a row in `SWING` (`src/blows.js`): judge a new one by its frame of contact beside Matt's Kingdom Come clips, not by numbers alone. **The watch are `fighter`s (D-140); give the Rangers `fighter: true` too:** that is what makes them parry.
**Moves learned over time are build 9's** (Matt's card, Dec 24: "Both ways"): picks as Melee goes up, and a few special ones taught by people.

- **Everything put on people must work on the new bodies too** (Matt, Dec 24): the townsfolk move to them in phase 5. Try it on a few townsfolk wearing them (`__wl.newBodies()`, then make people; it returns what puts the old ones back; `await __wl.painted()` before a picture), as `tools/brawl-check.js` does in "newer".
- **Never paint blood or a wound into a person's picture on the new bodies:** everybody who looks the same shares it (`shared` in `src/base.js`), so it would show on all of them. Lay it on as its own thing (as the wounds and burns are now), or give that one person a picture of their own.
- **A part that comes off keeps the picture** with `samePaint` (D-133). Whatever else outlives its owner must do the same, or it goes black.

**Older saves need not work until phase 6 begins** (D-132): a save from another build is listed, not played, and a new game starts; settings are kept. Raise `SAVE_VERSION` (8 now) whenever what is saved changes.

**Build 3's pieces:** `src/blows.js` (the poses of every swing, yours and theirs), `src/bout.js` (how a townsperson fights; `plead`), `src/stance.js` (feet that plant), `src/brawl.js` (onlookers, joining in, bumps, what is said), `src/duck.js` (hanging things), `src/bar.js` (the pry bar), `closingHands` in `src/hands.js` (hands that close, for a fighter near by),
`WEAPONS` and `finish` in `src/combat.js`, `PROTECT`, `TAKES`, `YIELDS`, `DRIFTER_BAR` in `src/npc.js`, `BREATH` and `BARHAND` in `src/player.js`, `KNOCKED`, `blackOut`, `wakeAt`, `mayDie` in `src/main.js`. `tools/brawl-check.js` tries all of it. In other checks the odds of joining in and of onlookers are held at none (`brawl.was` puts them back).
**A shape read by hand after a person has been moved and before they are drawn** needs `body.updateMatrixWorld(true)` first (an arm did not come off in a test that drew nothing, D-133).

**What the new bodies leave for later builds:**

- **Gear:** the apron, the Company vest and helmet, and the diver's jacket are drawn and checked and not made: `tools/people/README.md`, "A new garment". The underclothes stop at the knee and have to be painted to the ankle before
  clothes can come off. The pack's "dock coat" and what the player is seen in are still two different things (they always were).
- **The townsfolk on these bodies** (Matt, Dec 23; the Chromebook holds 25 different looks on 50 people, D-131; more is not tried): `makePerson` takes such a look for anybody (`{ base: true, ... }`), and `opts.size: 512` paints them smaller. Six shared faces: a face is `face.webp` with `face-parts.webp` in the
  base's folder, so another face is another pair of files on the same head. The benchmark's crowd (`newBodies` in `src/main.js`) shows what it costs.
- **Crime and law:** the hook and the thief's brand are cut out already (`public/assets/characters/marks/hook.webp`, `thief.webp`): add them to `MARKS` in `src/base.js`.

**For phase 5: the art of everybody in Goodhaven, of the town, and of all twelve side quests, is drawn and approved (the Art chat, Dec 24). Nothing to do before then.**

- **The people** (all of them but the children, who come later in phase 5, and five visitors): the plan doc's Art tab, stage 5; the newest sections are "The first six and the Mouton sisters, redrawn" and "The ten who share a face, and five visitors". Each has a table of who wears what and a hand-off list.
  All 260 files are listed in `people-files.csv`, asset `d565014b9fd505bdb7dd445784e07868` of the plan doc. The six shared faces are among them.
- **Nola Breaux, Dell's little sister on the watch, is drawn too, and Matt has approved her** (the Art chat, Dec 25). She is for when the town's people move to the new bodies; not before. The plan doc's Art tab, stage 5, "Nola Breaux", has the hand-off list.
  - Pictures, with `read_asset`, slug `c3f33e2e-c2f5-4522-8690-2862ed290569` (both tried on Dec 26, and they come through): `face-nola-front.jpg` is `e05e3f5647c42442b9fe4c2329ed11d2`, `face-nola-side.jpg` is `9908e69931d3dcc69005d71593aae442`. For the back, `wren-head-back.jpg`.
  - Wren's body and head. Skin Tan, the same as Dell and Mae. Hair `hair-knot`, dyed the same brown as Dell's, with brown eyebrows (Luc and Nita have the same haircut in black, so there is no new hair shape). `outfit-watch` over `shirt-blue`, with `trousers-patched`: all drawn already.
  - About 21, and the fastest runner in town. Her smile is small on purpose: she doesn't joke when somebody's dead.
  - The eyebrow and eye check passes on her pictures, but nobody has tried her on the real head or seen her in the game. If a picture does not give what is needed, tell Matt: he takes it back to the Art chat.
- **The eight creatures:** stage 7, "The eight creatures", with sizes, asset ids and a hand-off list. Each needs a model and a skeleton.
- **Two act two creatures, Old Tusk and the big watch hound, are drawn and approved too (the Art chat, Dec 26). Nothing to do before phase 5, when their bodies are made.** Stage 7, "Old Tusk and the big watch hound": sizes, prompts and a hand-off list. PNGs with a clear background, 1536 by 1152, from `read_asset`, slug `c3f33e2e-c2f5-4522-8690-2862ed290569`.
  - **Old Tusk:** 4.2 m from snout to rump, 2.3 m at the shoulder (2.6 to the top of the mane), 1.7 m wide. `old-tusk-front` `0a32170e9cd28e8212006d6381b0522d`, `-back` `c0f1fdbd94ae4989c81f3fe3127bb221`, `-side` (his left) `6aca2a09fc83864d2a58ca48d9bf6634`, `-right` `3875e82f78da8c1a91854cad089fb4c4`.
    - His two sides differ, so there is a picture of each. The long tusk is on his own left, the snapped stump on his own right.
    - Four spearheads are healed into his hide. Left: one high on the shoulder under the mane, one just in front of the hip. Right: one in the middle of the shoulder, one in the ribs.
    - He isn't the ordinary boar made bigger: higher shoulders, a long matted mane, thicker legs. The boar's skeleton may still fit him with the bones moved.
  - **The big watch hound:** 1.5 m at the shoulder (2 m to the ear tips), 2.8 m long with the tail, 95 cm wide. Check that width against the doors it has to turn sideways in. `big-hound-front` `3b48abdd6fe94c3978adec29a9abeec1`, `-back` `cf92444784a76da2c398c78b9a777722`, `-side` (its left; flip it for the right) `dec447b958abe3b5cefd9604994c8a96`.
    - Drawn to use the ordinary hound's skeleton, about 1.67 times as big: the side pictures match almost line for line. The neck, chest and lower legs are thicker, and the feet stand a little farther apart.
  - For both: go by the front picture for width, because the back ones are drawn a little narrower. Nothing on them glows. Nobody has tried either one in 3D yet. **Ask Matt first, with the total in credits, before spending any on them.**
- **The town itself is drawn too (the Art chat, Dec 24), all of it approved:** 63 pictures of Goodhaven and its surroundings, in the plan doc's Art tab, stage 6, and the 4 close-ups for The Winter Thief, in stage 8. Nothing of it is built before its turn, and nobody has tried any of it in 3D yet.
  - When a place's turn comes, read its part of stage 6 first: the pictures, their asset ids, the real sizes and a hand-off list ("Hand-off to the Build chat: the whole town" sums it up). Get the pictures with `read_asset`, slug `c3f33e2e-c2f5-4522-8690-2862ed290569`; tell Matt if that does not work.
  - Go by the sizes in the hand-off lists and the Map lock, not by how big things look in the pictures. Use the copies in the Art tab, not the ones in Meshy: many were fixed after they were drawn.
  - Every sign, page and board is blank on purpose: the game writes the words. They are in the quests' own tabs, and in the Story lock under "Words on the town's signs and posters" and "The ships that call". The trading ships are the Good Enough, the tug No Smoking and the House Call.
  - The granary: its sacks hold flour; its hatches are solid planks, so that Tully's candle cannot show through them; its sacks, barrels, floor board and one piece of lattice all have to move.
  - Betty needs a new shape for her empty tray, about 20 Meshy credits. Ask Matt first, with the total, before spending any credits on the town.
  - When phase 5 is planned, tell Matt if a picture does not give what is needed: he takes it back to the Art chat.
- **All twelve side quests' pictures are drawn too (the Art chat, Dec 24), all approved:** the plan doc's Art tab, stage 8, under "The other nine side quests' close-ups" and "The Founders' Night Boat Race". Not to be built out of turn, and nobody has tried any of it in 3D or in the game.
  - When a quest's turn comes, read its lines in those hand-off lists first. Get the pictures with `read_asset`, slug `c3f33e2e-c2f5-4522-8690-2862ed290569`; tell Matt if that does not work.
  - Every page, sign, tag and board is blank: the game writes the words, and they are in the quests' own tabs.
  - **Gerald, the swan pedal boat, is the only big new shape:** 3 m long, 1.5 m wide, his head 2 m above the water. He has to float, lean, fill up and go down tail first. His second look, with tar along the bottom, is only new paint.
  - The four skiffs are the game's own rowboat in new paint: mustard, slate with rust red, plum, and sky blue.
  - The children's drawings go on top of the primer's page, on Betty's tray. Augie's scar, the red and the pencil lines go on his own leg. Sabine's chalk has a see-through png for the live well's wall.
  - The oars are drawn with handles that are too short: build them 2.4 m long.
  - Ask Matt first, with the total, before spending any Meshy credits on these. When phase 5 is planned, tell him if a picture does not give what is needed.
- **Small extras the new bodies leave out today:** Odessa, Amos and Pearl need their glasses, and Eli his navy cap.
- **`trousers-pressed` was replaced on Dec 24** (a stray line round the legs): take it fresh from the Art tab. No copy of it was in the repo then.
- **Meshy:** some pieces need new 3D shapes. Count them all, give Matt the total in credits, and get his yes before making any.

**The Company's mark, for whenever you next work on Company gear (the Art chat, Dec 25; approved).** `docs/ART.md` says the brass discs on the vest, the baton, the pistol and the Rangers' rifle are blank because the game adds the GGG mark. Now there is a picture of it: three G's in a ring. **Put `mark-new.png` on those discs when that gear's turn comes**, not before.

- White and see-through, so the game can color them: `mark-new.png` (`27ac26c61417ba512561da10ff281991`), `mark-worn.png` (`1063a8c53252d0c2db72295083f4d581`), `mark-faint.png` (`6a2f49c4b9b2ada77fc3d42bab68be43`). A round sleeve patch: `mark-patch.png` (`74206524b9c960c51984e5625c29b9c9`). All four to look at: `company-mark.jpg` (`68901b6bc2f12c222bffeaf9a0e45df0`).
- Get them with `read_asset`, slug `c3f33e2e-c2f5-4522-8690-2862ed290569` (tried on Dec 25: it works).

**For phase 6: almost everything the six main quests still needed is drawn and approved (the Art chat, Dec 25). Nothing to do before then, and none of it is built out of turn.** The hatch tunnels, Weir and his post, the papers and small things the player reads or holds, and the Rangers' uniform, cap and camp.

- It is all in the plan doc's Art tab, stage 8, under "The main quests": the asset ids in the table there, the real sizes in the three hand-off lists after the pictures. Get the pictures with `read_asset`, slug `c3f33e2e-c2f5-4522-8690-2862ed290569`; tell Matt if that does not work.
- Go by the sizes in the hand-off lists, not by how big things look in the pictures.
- Every sign, page, tag and board is blank: the game writes the words, and they are in the quests' own tabs.
- The uniform and the cap fit Jonah's body and head, like the other outfits. Voss needs it fitted to Wren's body.
- **Voss is under 18. The rules for the town's children hold for her: she is always fully dressed, and nothing can be taken off her.**
- The chalk by the pump and the mark are see-through pngs that go on top of what is already there.
- Three faces are still to come: Captain Rourke, Voss and Warren. They go in the same table: check it when phase 6 is planned.
- Ask Matt first, with the total, before spending any Meshy credits on these.
- Nobody has tried any of it in 3D or in the game. When phase 6 is planned, tell Matt if a picture does not give what is needed: he takes it back to the Art chat.

**Phase 4's other half is planned (D-139).** Its story: the Story lock's "Lore: Goodhaven's law" and "Lore: law, fences and gear", the Phase 4 tab's "How the phase 4 notes connect", and phase 4's rows in Game needs.
All eight side quests are final, and what they ask of that session is in the Phase 4 tab, "What the final side quests ask of that session" (Story chat, Dec 24): locked doors and whose pocket the key is in, a witness who says nothing, a theft noticed days later, fences who change their minds, the gull stool.
Three more for the same session (Matt, Dec 24; the Phase 4 tab, "Three more for that planning session"): **the menu must stay organized as things are added** (every build that adds things to carry, wear or fit says where they go;
the Pack is one long list under headings today, `src/pack.js`); gun attachments must be seen on the gun, with no mini game needed (phase 7, the three marked spots the same on every gun); and a turning 3D preview for clothes and
armour with the gear build, which must look good in the menu (the creator's figure can be used again; the Pack page is empty below the item's card and the You page under the portrait; show him a picture of both pages before building them).

**The gloves are in the game (D-148).** Both pairs hide whatever is on a hand or a wrist (`kindIn` in `src/base.js`): the exile's hook, when it is built, goes in `LAW_MARKS` and is hidden the same way. They go on the new bodies alike, so the townsfolk of phase 5 can wear them (`look.gloves`). Other colors are only a recolor.

**Still waiting on Matt from build 2:** the rest of the Chromebook list at the end of the Phase 4 tab, "Build 2 as built". Answered on Dec 23: the benchmark (D-128); the five water sounds are "All good"; build 2 plays "Good, with small problems", so **Opus 5.6 goes on with builds 3 to 6**. The problem was people jamming at the ladder: put right the same night (D-129).

**What builds 2 and 3 left for later builds:**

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

- **Build 3 took all of these but "Finding a body", bandaging and the dead person's pockets, which are build 4's:** part 3, the fifteen's own "Bumped", "Hit", "If you keep hitting" and "Waking up" (all fifteen have all four); part 4, "Running into people", "In a fight", "On fire" (in the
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
- **One builder so far (Matt, Dec 29).** The publish guard is built (D-154), so rule 1 of the Plan tab's "Two builders at once" is met. **Remind Matt
  about a second builder again before phase 5 is planned.**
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

## Where things stood (2026-12-26, after build B)

- **Phase 4, build B (hand weapons, the wheel, wear and repair) is published** (D-141): `0a6522b`, 536 checks; benchmark v15, saves version 8.
- **Phase 4, build A (the law and the watch) was published** (D-140): `78b102f`, 518 checks.
- **Phase 4, build 4 is published**, both halves: the badly hurt, bandages, the molotov, spreading fire, bullet holes, the dog's legs (D-138): `74c161e`, 499 checks; begging, blood and wounds, the machete, lost limbs (D-137): `9f974a1`, 477 checks. Benchmark v15, saves version 6.
- **Phase 4, build 3 (the fight itself) is published** (D-133): `ebe0456`, 455 checks; benchmark v15, saves version 6.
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
  something that worked in phase 1 or 2 breaks, or if his laptop (the Chromebook then) drops below 30. "Build 2 starts when Matt
  says so."
- **Build 1's pieces:** `src/ragdoll.js` (`RAG`, `HUMAN`, `DOG`, the groups, `Ragdoll`, `ragKeeper`), `src/bodies.js`
  (`BODIES`, `POCKETS`, `SISTERS`, records in `save.memory`), `src/search.js` (the search page), `npc.limp`,
  `riseFromLimp`, `tumble`, `dropCarried`, `handsOn`, `layOut` (`src/npc.js`), `player.drag` (`src/player.js`), marks (`stackKey` in `src/items.js`).
  The keys in `POCKETS` open their owners' locks since build 7. For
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

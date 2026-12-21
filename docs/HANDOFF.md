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
- Plan doc: https://claude.ai/artifact/RCQueDbPdZNzDx4Kt5YBgt (tabs Plan, Story, Design brief). The Story chat
  writes final scripts into the Story tab and keeps editing the doc. After step 9 the Plan tab is to be split into
  tabs by phase (plan doc, "To do after step 9 is published"): read the doc again before writing to it, since
  every block id will have changed. `docs/PLAN.md` and `docs/STORY.md` are copies; their first lines say of which
  revision.
- The plan's "Which model to use for each part" table says which model and thinking level each piece is for.

## Publishing

1. Commit the code first. Then `npm run deploy` (build, `node tools/lint.mjs`, `node tools/smoke-test.mjs`, then
   `node tools/deploy.mjs`, which publishes to gh-pages and stamps the short commit). About 37 minutes for 331
   checks, so run it in the background, writing to a log, and poll the log for `^ok`, `^FAIL`, `Published`, `exit`.
2. Then `git push origin HEAD`. Hold docs commits until the run has finished, so the published commit is the code
   that was tested. Publish only from a full pass.
3. While a test or a deploy runs in the repo folder: do not build there, do not run `tools/view-shots.mjs` or the
   helper runners there, and do not edit the check files under `tools/` (editing `src/` is safe: the run uses the
   `dist/` it built at its start). Look first: `pgrep -fa "view-shots|smoke-test|vite"`. Stop only programs you
   started. A background job can be lost if the workspace restarts.
4. There is no `npm run lint`: use `node tools/lint.mjs`.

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
- `/tmp/rev/plan-refresh2.py <exported plan> docs/PLAN.md '<first header line>'`: refreshes the repo's copy.
- `/tmp/rev/s8/chk/words.py <story.md> <json...>`: every quoted line of the Story's sections against the data.

## Writing to the plan doc

- New content and exact fixes are saved directly. Never tick or edit the "Phase 1 sound checklist": it is Matt's.
- Insert markdown after or before a block by its id; replace quoted words inside one text node; tick list items
  by setting `checked`. Replacing a whole block needs both guards, `ifHash` and `ifRev`, from a read of it.
- After a change, export the Plan tab as markdown into its own new folder, refresh `docs/PLAN.md`, commit, push.

## Limits still in force

- **Meshy:** ask Matt before spending any credits, say which models and what they cost, show thumbnails, and ask
  before a download. None have been spent by the build chat.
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
- **Fire-damage table:** `ENABLE_FIRE_DAMAGE_TABLE` stays `false` until Matt says to switch it on (his words are in
  D-091 and D-093); the lint fails the build if it is true. It waits for phase 2's fire pass.
- **Mouths:** "don't change the heads in a way that would make adding mouth shapes harder" (Matt, Dec 19).
- **Lip sync later:** Rhubarb Lip Sync's licence is to be checked on its own page and entered in the assets list
  when it is first used.
- When Matt is away: take the most reasonable reading, say which, and carry on; stop only at a decision that
  cannot be undone and could go either way.

## Where things stand (2026-12-21)

- **Phase 2's four builds are published** (D-106, D-108, D-110, D-113); the last is `e782f17`, 358 checks. Builds 1
  to 3 are signed off by Matt (D-112). Build 4's list is in the plan's "Build 4 as built", with his benchmark run.
- **Phase 2 is done** (D-114): Matt signed off build 4 on the Chromebook, benchmark and play.
- **Next:** phase 4's story-free half, beside the Story chat's phase 3 (D-115), planned with Matt in D-116 and hole-checked in D-117: nine
  builds, in the plan doc's "Phase 4, first half: the plan". Builds 1 to 6 on Fable, high (ragdolls and bodies,
  into the water, fuller combat in two, stealth, trading); builds 7 to 9 on Opus, high (lockpicking, the player's
  condition, skills and perks). Backgrounds, crime and law, and gear wait for the story lock. A new build chat reads
  this file, `DECISIONS.md` from D-110 on, that plan section, and phase 4's rows in the plan's Game needs tab (the
  Story chat's sub-tab, Dec 20: when the build chat starts a phase, it reads that phase's rows).
- **Fire:** the fire-damage table is on (`ENABLE_FIRE_DAMAGE_TABLE` true; the lint fails if it is false). Checks
  written for fire as it was turn `fireRules.on` off while they run. People burn with `FIRE_LOOK` style B.
- **Build 3's pieces:** `LIE`/`fallRoom` (`src/npc.js`; phase 4's ragdolls keep `fallRoom`), `HAUL`/`haulSpot`,
  `CLIMB`/`ladderStep` (`src/player.js`), `CLIMB_HANDS` (`src/body.js`). A new ladder is one entry in `area.ladders`.
  No sounds for the ladder or the haul yet (Matt's to choose).
  For phase 4 (the plan's "Water needs townsfolk who can swim"): the ladders' data is anyone's, the climbing is
  the player's own; townsfolk need their own mover over `area.ladders` (D-112).
- **Draws:** sending the picture is 10.6 ms of 11 on the Chromebook with 50 people, and 11.5 in the gunfight step
  (D-114). Builds 1 and 2 added none in town (the shelf
  goods are one draw per look indoors). Keep new draws down.
- **New checks:** `tools/controller-check.js` (every menu walked; a new menu or page goes into its walk),
  `tools/build2-check.js` and `tools/build3-check.js`. In a check, wait on what is measured, not on a count of
  frames, and keep knocked-out people down until they are measured (both bit build 3's check).
- **Known chance failures in a full run:** the pub stairs line, the shot-sound line, and "locked on to someone
  knocked down" (`tools/ground-check.js`, once in build 3; its line prints what it measured).
- **Wait for the run to end** before starting another: `until grep -q "^exit" log`. A wait that times out has not
  seen the end; check `pgrep -fa "npm run deploy"` first. (Twice in build 2 a second run was started over one.)
- Still open and Matt's: his ear on the breaking sounds and the fire crackle; his "Copy my choices" paste from
  the sound test room; unticked checklist items for the fire, step 7 and step 8 (builds 1 to 3 are signed off, D-112; the playtest
  log of the pamphlets quest is still to be pasted to the Story chat).
- Still the build chat's own words in the game: each item's worth in Betties (`src/items.js`) and the handbook's
  small plain labels (`src/data/handbook.json`, "plain").

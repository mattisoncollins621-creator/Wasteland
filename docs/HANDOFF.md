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
  strongly coloured or near black or white; 120 texels a metre. No new pictures until step 9 has passed (things
  drawn in code are allowed). Matt's menu art waits for him to add the files to the repo.
- **Fire-damage table:** `ENABLE_FIRE_DAMAGE_TABLE` stays `false` until Matt says to switch it on (his words are in
  D-091 and D-093); the lint fails the build if it is true. It waits for phase 2's fire pass.
- **Mouths:** "don't change the heads in a way that would make adding mouth shapes harder" (Matt, Dec 19).
- **Lip sync later:** Rhubarb Lip Sync's licence is to be checked on its own page and entered in the assets list
  when it is first used.
- When Matt is away: take the most reasonable reading, say which, and carry on; stop only at a decision that
  cannot be undone and could go either way.

## Where things stand (2026-12-20, afternoon)

- **Phase 1 is done** (D-104): Matt's fourth v11 run on `ffeaf71` held a steady 30 with every part inside its budget,
  in the benchmark and in play. His four runs are in `docs/bench/`. Sending the picture is 10.8 ms of 11 there: keep
  new draws down (merge by material: `mergedByMaterial`, `mergeInPlace` in `src/area.js`) and watch that line.
- **Next: phase 2**, the short pass: the fixes under the plan's "Parked for phase 2" (new ones were added Dec 20: a
  controller's on-screen keyboard, the game noticing a controller, menus with a controller, no jump when A closes a
  conversation; and the fire look with the fire-damage table switched on together, only when Matt says). The art hold
  is over: the menu art goes in. Opus at medium thinking; high for the body-fall stopgap, climbing out of the water and
  the ladder. Before writing to the plan doc, read it again: the Story chat is to split the Plan tab by phase now.
- The menu art is in `art/menu/` (the Story chat's commit `dfa2328`): in phase 2 the sheets are cut out and shrunk
  into `public/assets/ui/`, the way the Betty icon was, and get rows in `docs/ASSETS.md` as they go in.
- Still open and Matt's: his ear on the breaking sounds and the fire crackle; his "Copy my choices" paste from
  the sound test room; unticked checklist items for the fire, step 7 and step 8.
- Still the build chat's own words in the game: each item's worth in Betties (`src/items.js`) and the handbook's
  small plain labels (`src/data/handbook.json`, "plain").

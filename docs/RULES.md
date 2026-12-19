# Rules

Every rule the game is built to, where it came from, and how it is checked. A rule with no check gets one before
the phase that depends on it. "Build" means `npm test` (run by `npm run deploy`, which refuses to publish on a failure).
Audited on 2026-12-15 (D-036); the art rules and groundwork checks were added on 2026-12-16 (D-044).

## How we work (Matt's rules)

| Rule | How it is kept |
| --- | --- |
| Phase 1 does not start until Matt has tried the test scene on the Chromebook and signed off on the brief | Nothing from the eight foundation systems is in the repository. Checked by hand at the Dec 15 audit |
| Open decisions go to Matt as question cards in chat, not as lists in a doc | By hand |
| Every report says what could not be tested (sound, the Chromebook) and what Matt needs to check | By hand |
| The plan doc is updated as decisions are made; DECISIONS.md gets an entry | By hand; ARCHITECTURE.md had fallen behind and was rewritten at the audit |
| Matt sees each new asset before it is treated as done | Pictures of every new model go to Matt in chat |
| Only freely redistributable files go in the repository; each has a row in docs/ASSETS.md | By hand. Meshy shapes are owned outright (paid plan, Dec 15) |

## The plan's standards

| Rule | Check | State |
| --- | --- | --- |
| No clustering: every activity is at a spot one person claims | Build: no more than three idle people within a few metres | Passing |
| No "stand here": every routine step is a visible action at a real object | A test follows each person through a day | Phase 1 (system 4). The test scene still has 53 "stand" spots in town and 6 in the pub as filler |
| Quests only point at people and objects that exist | The build refuses a quest naming something not placed | Phase 1 (system 7) |

## Performance budget (Acer Chromebook 315, default settings)

| Rule | Check | State |
| --- | --- | --- |
| At least 30 frames per second | Benchmark on the Chromebook (press B, about 3 minutes) | **Met** (v5 run, Dec 17, D-068): at steady 30 every frame lands on the 33 ms beat with 50 people, and with 100 |
| About 50 active people at once | Benchmark: 25 / 50 / 75 / 100 people | **Met**: 100 people hold a steady 30; uncapped, 50 people run at 59.6 |
| How big the town can be | Benchmark: 9 / 23 / 37 / 51 buildings in view | 51 buildings in view run at 54 (drawing takes 15 ms of the game's 24). A much bigger town needs loading in pieces first |
| At most 100 loose things in a room (Matt, Dec 17) | `LIMITS.loose`. The test counts each place as it loads, and checks that one more thing is refused at the limit | Passing. The pub holds 27. On the Chromebook 102 take 15.3 ms of the game's 24, and 202 take 21.2 |
| One place on the graphics card at a time | Build: shapes on the card do not grow over repeated trips through a door | Passing since the audit (a leak of about 60 shapes a round trip was fixed) |

Measured in a headless browser at the audit (`npm run audit`), for comparing builds, not machines:

| View | Draw calls | Triangles |
| --- | --- | --- |
| Top of the street | 151 | 166,000 |
| Square | 86 | 237,000 |
| Up the street from the harbor | 138 | 243,000 |
| Harbor | 78 | 117,000 |
| Pub, from the door | 80 | 109,000 |

Textures in use: about 223 MB of graphics memory in the town and 158 MB in the pub (estimated as uncompressed
pictures with their smaller copies). Download to play both places: about 15 MB.

## Art rules

| Rule | Check | State |
| --- | --- | --- |
| No flat, untextured surfaces (D-034) | Build: no untextured face bigger than 0.1 m2 in the town or the pub. The far hills are exempt (a silhouette in haze) | Passing since the audit |
| Reuse first: every part is in `src/models/catalog.js` and shown in docs/CATALOG.md; a new building starts from those parts | Build (lint): any part builder missing from the catalog fails | Passing since Dec 15 (D-039) |
| Every material comes from `src/models/materials.js`, each name once | Build (lint): no name defined twice | Passing since the audit |
| A place is the same on every load | Build (lint): no unseeded randomness in layout code | Passing since the audit |
| No two solid things overlap (trees: trunk and crown checked separately) | Build: every solid thing placed, in the town and the pub | Passing since Dec 15 (D-038) |
| One shared water level (with the tide) that everything touching water reads: shore foam, wet stones, boats, later swimming and splashes | The sea laps from one level in `src/water.js` and the foam follows it (D-042) | Water and foam done; boats, wet stones and swimming still to read it |
| Things that would move in real life move: hanging signs and lanterns swing when bumped, banners and cloth sway, gates open, small things can be knocked over | Phase 1, system 2 | Until then, moving parts are built as separate parts of their model (D-038) |
| Floors, ceilings and furniture never meet flush (they flicker) | Build: no two solid surfaces facing the same way within 8 mm of each other where they overlap by more than 20 x 20 cm, in the town and the pub; `tools/flicker-known.json` holds any spot accepted to fix later, anything new fails | Passing (D-044, D-052). **No known spots** (the list is empty since Dec 16) |
| Size chart: things are the size people need (tables, chairs, beds, doors, posts, stalls...) | Catalog build (`npm run catalog`) fails outside the chart in docs/CATALOG.md | Passing (D-044) |
| Cost limits: at most 300 draws and 500,000 triangles in town at the start, 200 and 300,000 in the pub; pictures at most 1024 wide (1536 tall for people); an outfit 6,100 triangles (7,100 if it is given hands or forearms from another outfit, D-064), a head 2,600 | Build (smoke test and lint) | Passing: 181 draws and 203,000 triangles in town, 24 and 30,000 in the pub, 52 and 43,000 in the store, 35 and 22,000 in the house (headless, Dec 16, after D-064) |
| Colours and wear: no loud or washed-out colour; everything worn (Matt's pictures carry the wear) | Build: no flat colour more saturated than 0.55 or near pure white or black over 0.05 m2; no texture tinted brighter than 1.35 | Passing (D-044) |
| Same sharpness: no surface noticeably blurrier than its neighbours | Build: every textured surface gets at least 120 texels a metre (most get 200 to 900) | Passing (D-044); the far hills are exempt |
| Every head reaches into its collar (no see-through gap at the back of the neck) | Build (lint) | Passing (D-042) |
| A place that fails to load says so and offers a way out | Build: a place is made to fail and the error screen and Try again are checked | Passing (D-044) |
| Standing places at least 3.1 m apart | Built into `stand()` in the town; the cluster check catches failures | Passing |
| The benchmark always finishes and tidies up | Build: the smoke test runs it in quick mode | Passing since Dec 15 (D-040) |
| Posters and banners never go on a wall of their own colour | By eye | |
| At most 4 lights in a place, the fire counting; electric bulbs follow the plant's power (D-058) | Build (smoke test): the store and the house have bulbs that light them, go dark when the plant stops and come back, with at most 4 lights | Passing: pub 4 (3 bulbs and the fire), store 2, house 2 |
| Only glass and a few metal things inside are shiny; the colour filter is a switch, not a cost (D-058) | By eye; headless frame times in DECISIONS D-058 | Shiny: bottles, panes, the stove, tub and pots, pewter |
| Every building with a trade shows its sign; houses carry none (Matt, Dec 16) | Build (smoke test): each built building in `src/models/trade-signs.json` shows its sign in town, and every trade sign in the atlas belongs to a building | Passing (D-056): pub, store, tidal plant. Clinic and mechanic's workshop wait for their buildings |
| Women are built with a woman's build (narrower shoulders, slimmer arms, a waist) | `BASE_BUILD` in `src/assets.js` applies it to every woman | Since Dec 15 (D-038) |
| People vary in build: half average, a quarter slim, a quarter heavy, picked per person | `BUILD_VARIANTS` in `src/assets.js` | Since Dec 15 (D-039) |
| The player makes their character at the start (Matt, Dec 16, D-065): name, body and height, a face shaped with sliders, skin shade, hair colour, ordinary clothes, and attribute points that must all be spent | Build (the smoke test makes a character through the screen as a player would, and opens and cancels it from the menu) | Passing (Dec 16) |
| Bare hands and forearms match the face's skin, on the player and every townsperson | Build (smoke test: a dark and a fair face give different hands; gloved outfits are left alone) | Passing (Dec 16, D-065) |
| The player's body is their character (Matt, Dec 16, D-066): one whole person made from the look, seen from its eyes. Hands are out of view until they are busy, unless the menu says always; the head is never drawn for your own eyes but casts its shadow | Build (smoke test: made from the saved look, eyes at its eye height, hands hidden, shown by the menu and by F, at what you carry; feet below you looking down; the head casts with Real shadows on) | Passing (D-066) |
| The player's hands work (Matt, Dec 16, D-067): fingers and thumbs with joints, a fist that closes, fingers round what is held, in the outfit's glove colour or the face's skin colour | Build (smoke test: the drawn hands are off and jointed ones on, F closes them, they close round a mug, glove and skin colours match; lint: the hand is within 1,700 triangles and every outfit has its fit) | Passing (D-067) |
| One clean look for every menu and panel (Matt, Dec 16): the pause menu, the pack, the health bar, the creator's panel, and every screen added later | By eye until step 8 makes the shared style; until then a new screen reuses the styles in `index.html` and adds none of its own | Wish saved Dec 16; to be built in step 8 |
| People look right (Matt, Dec 16): faces the same size on every head and never stretched; hats, glasses, scarves, eyepatches and packs are fitted to the head and body they go on and never run into each other; every outfit has hands; nobody leans or hunches standing or walking | Every head has its marks in `HEAD_MARKS` (the game stops loading a head without them); add-ons are built from `headFit` and `bodyFit`; arms from `fit.json`. By eye: `node tools/render-preview.mjs` lineups, front, side and back | Since Dec 16 (D-064). Checked by eye on all 19 outfits and 12 heads; no automatic check of the look itself |
| New women's outfits: trousers, no skirts or long coats; arms clear of the body; nothing hanging from belts | The prompt in docs/ART.md | Since Dec 15 (D-039) |
| One house style: every prompt starts with the style paragraph in docs/ART.md | By hand | |
| Sources for everything made for the game are kept in `art/` | By hand | |
| Sizes: doors, seats, tables, counters, beds, stairs and ceilings follow one chart | Build | **To build** (chosen Dec 15) |
| Cost limits per building, prop, person and view | Build | **To build** (chosen Dec 15); the audit report is the start |
| Colours and wear: a fixed faded palette, nothing looks new | Build where it can be measured, else by eye | **To build** (chosen Dec 15) |
| Same sharpness: textures show the same detail per metre | Build | **To build** (chosen Dec 15) |

## Town, building and world rules

| Rule | Check | State |
| --- | --- | --- |
| **The solid rule (Matt, Dec 16): anything you couldn't just walk through in real life can't be walked through in the game** (posts, porches, furniture, bushes, piles in the water). Not solid, because you do pass them: anything lower than 25 cm, water, grass, a tree's twigs and leaves, the outer 30 cm of a bush, ladders, a floating buoy, cloth. A new model lists its solid parts in `userData.solids`; something you pass through is placed with `soft: true` | Build (smoke test: `src/solidcheck.js` takes points over everything drawn in each place and asks whether the player's body can stand or swim with its middle on one; `node tools/solid-check.mjs` lists them) | Passing in the town, the pub, the store and the house (Dec 16, D-064) |
| A porch is part of the ground: its deck and step are solid and the step is low enough to walk up (32 cm at most) | Build (smoke test walks up a house's step to the door, and into the deck's side) | Passing (D-064) |
| The player's body is 1.8 m tall with its eyes where the made body's are; anything lower than that over a place you can walk is solid or raised (a signboard at 1.72 m was raised) | Build: the solid rule's check uses the player's own body | Passing (D-066) |
| The player can use what people use: a seat a townsperson can sit on, the player can (E), unless someone has it | Build (smoke test sits on a free seat and stands up) | Passing for seats (D-066) |
| One set of fighting rules: the player, a townsperson and a creature take and give blows by the same sum, on the same character sheet (`src/combat.js`). Nothing takes health in a fight any other way | Build (the smoke test plays a fight out between all three with fixed dice: `tools/fight-check.js`) | Passing (D-070) |
| Every step of a named person's day is an action at a real, named spot in a place that is built, and one spot holds one person: no two of the six are ever due at the same spot, and nobody else may take a spot one of them needs | Build (`tools/day-check.js`: every spot a routine names exists; every step is reached before it ends; a whole day in 5-minute steps finds no two at one spot; bodies are at their spots in the right pose at four times of day) | Passing (D-072) |
| People carry on out of sight: where everyone is follows from the time alone, so loading, waiting and sleeping put them where their day has them | Build (the same test moves the clock and looks in every place) | Passing (D-072) |
| A bed has one owner and only its owner sleeps in it; the player sleeps only in a bed with no owner | Build (the smoke test is refused at an owned bed and offered the pub's spare one) | Passing (D-072); renting comes with step 6 |
| The night is never black: with no light of your own you can find your way down the street | Build (the picture's average brightness at 23:00 is at least 18 of 255); Matt's eyes on the Chromebook | Passing (D-072) |
| At most three street lamps cast real light at once (the nearest), whatever the number of lamps | Build (the smoke test counts them at night, and none by day) | Passing (D-072) |
| **A blow is seen to land (Matt, Dec 17: "the punches don't look like they actually land"):** it is thrown facing the target, the fist or the teeth are on the target's body at the moment the blow is counted, and the target's reaction (flinch, knock back) starts that same moment. True for the player, townsfolk and creatures | Build (`tools/melee-check.js` measures the hand or head bone against the target's body at that moment, the attacker's facing, the step in, the shoulders' turn, and the reaction) | Passing in the test browser (D-075); how it looks in motion is Matt's to judge |
| Your aim is yours: a blow taken never moves where you are looking (it knocks the view on springs that return it). The one thing that turns your view is a lock you took yourself (by hitting someone with your fists up, or the lock key), and running, lowering your fists or the lock key always lets go | By reading (`player.kick`); build (`tools/melee-check.js`: the lock follows, and each of the ways out lets go) | Passing (D-075, D-077) |
| Stamina is one rule for everyone (`src/combat.js`, `Character.spend`): starting a blow costs the attacker, a blow on a guard costs the one guarding, a tired fighter hits softer, and a guard with nothing behind it gives way. Nothing in a fight is free for the player and paid for by others, or the reverse | Build (the same test, with no bodies and in play: costs, the weak blow, the broken guard, a townsperson out of breath) | Passing (D-077) |
| A clip that is played once ends on its own last pose: no converted clip's last frame is its first again | Build (the same test watches a knockdown frame by frame: hips never under the ground, up off the ground once and not twice, ending on their feet) | Passing (D-077) |
| Senses are one rule for everyone (`src/senses.js`): what a townsperson, a creature and a hostile see and hear is decided the same way, and the eye on screen reads those same numbers back. Nothing notices the player by distance alone | Build (`tools/senses-check.js`: in front, behind, beside, through a wall, at night, crouched; noticing over time; a noise near and far; the eye's words) | Passing (D-080) |
| Nobody knows what nobody saw: a crime is remembered only by those who saw it, were its victim, or were told by one of them; and nothing is remembered for ever | Build (the same test: a watcher and one behind a wall; the word getting out; three days later; a victim out cold with nobody about) | Passing (D-080) |
| A gun is one sum for everyone (`shoot` in `src/combat.js`) and what it kills stays dead: no one a gun has killed is put back by loading, waiting or sleeping | Build (the same test: head, body and leg; a killing kept in the save; the drifter does not come back) | Passing (D-080) |
| A hostile gives warning: he must have noticed the player by the senses, and holds his aim for a moment that the player is told about, before he fires | Build (the same test: not noticed crouched behind him; the warning time before his shot) | Passing (D-080) |
| Anything the player is meant to find can be found without a beam of light: things worth picking up glow softly on the ground when near (`GLOW` in `src/area.js`), junk does not, and nothing rises more than arm's reach from the ground | Build (`tools/gore-check.js` in the smoke test: the revolver and the rounds glow at 3 m and not at 12 m, a mug never; the glow's height; it breathes) | Passing (D-081) |
| What the player holds is drawn in the hand that holds it: placed from where the wrist really is after the arm is solved, never from where it was asked to be | Build (the same test: the grip's distance from the wrist is the same standing, walking, running, stepping sideways and looking up) | Passing (D-081) |
| How bloody a wound is belongs to what made it (`gore` on each attack and gun in `src/combat.js`); blood, pools and severed parts are made in code, are capped (64 marks, 8 pools, 6 parts), are never saved, and the menu's "Blood and gore" turns all of it off | Build (the same test: drops and marks from a leg shot; a pool under a body; head, arm and leg off with the odds forced and never with them at nothing; the cap; the dog; the switch; a new place is clean) | Passing (D-081) |
| A round through a limb puts it out of use at once, for the player and everyone else by the same sheet (`Character.cripple`) | Build (the same test: pace, jumping, aim; someone shot in the leg limps) | Passing (D-081) |
| Sound is judged by ear in the sound test room, never by Claude: every sound the game can play has a row there (`SOUND_LIST` in `src/sound.js`), with each take playable as recorded, switchable, and adjustable in level; a new sound is not finished until it is in the room | Build (`tools/sound-check.js` in the smoke test: the room's list against what the game can play; every recording opens; takes, level, verdicts, the written note, ambience at any hour) | Passing (D-082) |
| A pace an animation is played at is measured, never assumed: every walk and run is played at the rate that keeps the foot on the ground where it is, for that body's size (`PACE`, `RUN` in `src/assets.js`); when a clip or its stride changes, it is measured again | Build (`tools/walk-check.js` in the smoke test: the slide of a foot on the ground under a walker, a slow walker and a jogger, men and women) | Passing (D-083) |
| Nobody turns faster than a person can (`GAIT.turn`), nobody is placed facing a new way in one frame except into a seat or a bed, and a walker stopped by someone standing in the way steps round or goes elsewhere: nobody stands stuck | Build (the same test: forty seconds of the town at noon: the fastest turn, the longest anyone stands stuck, no jumps) | Passing (D-083) |
| What the player's body does is what the numbers say it does: a blow reaches what it hits (`MELEE.reach` is measured), and what the hands are doing is in view | Build (the same test: the wrist's distance from the head at full reach; the gun on screen during loading) | Passing (D-083) |
| Nothing keeps hold of a loose thing across frames without checking that it is still in the world (`d.gone`): asking the physics about a body that has been removed does not fail, it stops the physics for good. A thing that leaves (`Area.take`, `Area.removeLoose`) leaves every list it is on, and your hands | Build (a glowing thing is taken from beside it and a carried thing is cleared away: the game goes on drawing with no error) | Passing (D-084, after it froze Matt's game) |
| A test takes a thing the way a player does (from beside it, looking at it), not from across the street | Review | In force (D-084) |
| Nothing is built or filmed in a folder while a test or a publish is being served from it: a publish of one fix is run from a clean copy of that fix | Review | In force (D-084: a publish was spoiled that way) |
| While a test or a publish runs, nothing else runs on the test machine (it has two processors, and the tests keep time by the clock): check that nothing is left running before one is started | Review | In force (D-089: two publishes were spoiled by a stray command spinning beside them) |
| Every sound the game plays is listed in the sound test room with when it plays, and each third-party or generated recording has its row in `docs/ASSETS.md` before it is committed | Build (the room's rows are the game's kinds and loops) | Passing (D-082, D-085) |
| A step sounds of what is under it, and the place says what that is (`area.surfaceAt`) | Build (five places in town, and the step heard walking on three) | Passing (D-085) |
| The air of a place is a mix of loops by hour, place and where you stand (`airMix`), and every loop follows it and nothing else plays | Build (the rule by place and hour; each loop in the game against it) | Passing (D-085) |
| A run is made by saying where the feet and hips go and bending the legs to suit, never by scaling a leg's angles: a foot on the ground stays where it is, both feet leave the ground between steps, and the foot coming forward is lifted (`RUN` in `src/assets.js`; a clip that runs must be in `RUNS` in `tools/convert-animations.mjs`, which puts it on the ground once for the whole clip) | Build (`tools/walk-check.js`: under a jogger and a sprinter at the speeds people run, the slide of the foot on the ground, the share of the time both feet are up, how high a foot lifts, the hips' rise and fall, the shoulders' turn) | Passing (D-088, after Matt saw people "gliding or ice skating") |
| Which legs go with which speed is one rule for everyone who runs (`NPC.runAt`): the walk under a trot, the jog, the sprint only flat out and near its own pace, with a margin so a wavering speed does not flick between two; someone running near you is animated every frame | Build (the same test: twelve speeds in a row; a runner and a walker 30 m off, a runner 60 m off) | Passing (D-088) |
| Other people's steps are heard as each foot comes down, by what is under it, from the same recordings as yours: whether or not they are in view | Build (`tools/sound-check.js`: someone walking past on the street; nobody told from 60 m) | Passing (D-088) |
| Music is streamed, never opened whole in memory; every piece the game can play is in `PIECES` (`src/music.js`) with its file, a button in the menu to hear it, and its credit on the menu in the composer's form; which piece plays when is one rule (`musicFor`) | Build (`tools/music-check.js`: the rule by hour, fight and place; each piece's file, that it plays, its button and its credit; how a piece comes, stays, gives way to a fight and goes) | Passing (D-089) |
| A benchmark number is read beside how fast the processor was going when it was taken (the yardstick, benchmark v8): two runs are not compared step by step without it | Review (the report says when the processor slowed during a run) | In force (D-088) |
| Open ground never stops you: a step the character controller answers short, with nothing met but floor, is asked again without its downward part; and what stops you only takes your pace after 0.07 s against it (`MOVE.wall`) | Build (`tools/walk-check.js`: a dash down the street and along the kerb with no short step, and a wall that still stops you) | Passing (D-090) |
| A small thing is held as it is made to be held (`HOLDS` in `src/models/furniture.js`): by its handle with two fingers through it, on the open hand, hung from the fist, or round its body; and no joint or fingertip of the hand is inside it, whatever the size of the hand | Build (`tools/hold-check.js`: seven things, with your own hands, the smallest and the largest) | Passing (D-090) |
| A part is put in its place inside a model by its own position, never with `group.add(part).position…`: `add` gives back the group, and the whole model moves instead | Review (D-090: the candle stood through its dish and the lantern's glass hung out of its base) | In force (D-090) |
| A blow that lands is seen to land on whatever it lands on: a person flinches, an animal is knocked sideways and a heavy blow bowls it over (`KNOCK` in `src/creature.js`); what the eye is shown never changes the sum of the fight | Build (`tools/fight-check.js`: the dog's roll and slide for a light and a heavy blow, and that it gets up) | Passing (D-090) |
| A part of a head that both of its pictures see edge-on (the sides, the crown) has a view of its own in the head's picture, painted from what the two pictures show and from the hair where it is seen square on; a picture is trusted only from six pixels inside its outline | Build (`hairReport`: every library head draws at least 400 of its points from those views) | Passing (D-090) |
| Dye takes on all of a head's hair, across the seams of its picture, and never on the eyes or the lower face (a beard keeps its own colour) | Build (the same check: on the six heads that can be dyed, at least 0.8 of the scalp, 0.4 of the sides, at most 0.08 of the lower face) | Passing (D-090) |
| A gun's moving parts are parts of its model that move (the revolver's cylinder turns with each shot and swings out to load, and the rounds are seen going in): the converter splits them off the model, nothing is drawn beside it to stand for them | Build (`tools/walk-check.js`: a chamber's turn for a shot; the cylinder out, the rounds counted in, shut) | Passing (D-090) |
| Blood is made in code and bounded: no more drops, marks, pools, body marks or severed parts at once than `GORE` says, the oldest going first; all of it is off with the menu's switch | Build (the limits, and the switch) | Passing (D-081, D-086) |
| Whatever is added that could cost frames gets a step in the benchmark, so that Matt's own machine can measure it: a benchmark that cannot see a feature says nothing about it | Build (the gunfight step runs with blood in it and leaves none behind) | Passing (D-087) |
| Nobody is laid out through a wall, off a pier or through a porch: a knockdown needs a metre of level ground behind them, or they only reel | Build (the same test: room on the open street, none where there is no ground, and a heavy blow with no room does not floor) | Passing (D-077) |
| Things that could move in real life react to a punch, a shove, a thrown thing (and, from 5b, a shot): hanging things swing, loose things are knocked, people stagger | Build (the same test: a sign punched and shoved, a person shoved, a person hit by a thrown crate) | Passing (D-075); shots in 5b |
| A model that does not face the way the game faces it is corrected in its data, and a check measures its spine against its target | Build (the same test: the dog's spine within 0.2 radians of its target, its head nearer the target than its hips) | Passing (D-075) |
| Things that would break in real life break when thrown: a bottle, a mug, a plate, a jug, a lantern; a wooden bowl does not, and nothing breaks from being put down or dropped from the pack | Build (`tools/throw-check.js`: each thrown from the hand breaks where it lands, in pieces, with its own sound; a bowl thrown and a plate dropped do not) | Passing (D-091) |
| A thrown thing is a blow by one rule for everyone (`thrownStrike`): a little damage by its weight and speed, a small chance of a knockdown, or a knockout on the head; on the legs of someone running it trips them | Build (the same test, with the dice fixed; and `tools/ground-check.js`: a runner hit on the leg falls forward and gets up) | Passing (D-091) |
| People fall the way the blow or the round goes: onto their face when it comes from behind, onto their back otherwise, turned so the fall goes away from whoever did it | Build (`tools/ground-check.js`: knocked down and killed from in front, behind and the side, the head ends up beyond the feet away from the blow) | Passing (D-091) |
| Someone on the ground is where they lie for every rule: the lock looks down at them, a blow reaches them there and lands, and one that takes their last health leaves them lying | Build (the same test: view pitched down, stooped, a punch landed on the ground, knocked out without getting up to fall again) | Passing (D-091) |
| What can happen to others can happen to you: the player can be knocked down, can be hit there, and gets up sooner by tapping, later the more tired they are | Build (the same test: down, no walking or striking, taps fresh and exhausted, a blow landed on the downed player) | Passing (D-091) |
| A test that walks or climbs is also run at the size of step the target machine takes, not only the test machine's | Build (`tools/stairs-check.js`: the pub stairs up and down at a thirtieth of a second a frame) | Passing (D-091) |
| Nobody is hurt without a blow being thrown at them: a creature warns before it bites, and townsfolk never start a fight | Build (the same test: the dog watches, then warns, and only bites when crowded or hit) | Passing (D-070) |

Roads first, buildings on lots that never overlap a road or each other, interiors that load at the door and match
their outsides, everything owned, the player can use what people use: these are in docs/PLAN.md and are built
and given their checks in phase 1 (systems 1, 4 and 6). In phase 0 only "interiors match exteriors" is in work
(D-031); today the pub is 12 x 10 m inside and 8 x 7 m outside.

# Architecture

How Wasteland's code is organised. Read this and [DECISIONS.md](DECISIONS.md) before changing anything.
Update both in the same commit as the change they describe.

**State of the project (2026-12-15):** phase 0. The repository holds the *test scene* - a throwaway
build that measures the Chromebook. Phase 1 replaces most of `src/` with the eight foundation systems.
What phase 1 should keep is listed at the end.

## Stack

| Part | Choice | Notes |
| --- | --- | --- |
| Language | Plain JavaScript, ES modules | No TypeScript yet. Decide in the phase 1 plan |
| 3D | three.js 0.187, WebGL renderer | Lambert materials; Phong only for glass and a few metal things (D-058). No post-processing pass: the colour filter is folded into each surface's shader (custom tone mapping, `src/grade.js`) |
| Physics | Rapier 0.21 (`@dimforge/rapier3d-compat`) | One physics world per loaded place. Player uses Rapier's character controller |
| Navigation | recast-navigation-js 0.44 | Navigation mesh baked in the browser when a place loads; Detour crowd moves people |
| Mesh simplifier | meshoptimizer 1.3 (runs in the browser at load) | Makes the far-away versions of people and heads |
| Build | Vite 8 | `base: './'` so the same build runs on GitHub Pages and inside a desktop wrapper |
| Tests | A source lint, then Playwright driving headless Chrome | `tools/lint.mjs` and `tools/smoke-test.mjs`, run by `npm test` against the built site; `npm run audit` prints the cost report |
| Hosting | GitHub Pages from the `gh-pages` branch | `npm run deploy` asks the guard (D-154), builds, tests, asks it again and force-pushes `dist/` there |

Target machine: Acer Chromebook 315. Target: at least 30 frames per second at default settings.

## Folders

```
index.html            page shell, HUD markup and styles
src/
  main.js             boot, main loop, door transitions, save triggers, menu wiring
  config.js           tunables and default settings
  assets.js           loads people, heads and animation clips; each person's look (lookFor, validLook) and
                      makePerson(look); body builds; the women's walk; coat and apron hems; far-away meshes
  base.js             Jonah and Wren (D-130): the two base people, what there is to wear and to look like, clothes and hair joined
                      into one shape each, and the painter that puts skin, clothes, dye, scars and tattoos into one picture
  creator.js          the character creator's screen: the figure drawn by the game, the panel, the result (D-065, D-130)
  body.js             the player's own body, seen from its eyes: legs from clips, arms placed by reaching (D-066)
  hands.js            the jointed hand: loads it, colours it (skin, glove, fingerless), poses its fingers (D-067)
  meshfix.js          closes openings in the clothes below the collar when an outfit loads (see-through sides)
  solidcheck.js       the solid rule's check: can the player stand inside anything that is drawn? (tests only)
  character.js        the one character sheet (D-063): attributes, skills that grow with use, health and limbs, the
                      pack by weight, gear slots; the player, townsfolk and creatures all have one
  combat.js           fighting, one sum for everyone (D-070, D-075): the ways to hit (light, heavy, bite, shove,
                      thrown), `strike` (dodged, turned aside, blocked, landed; how hard; on which limb), who
                      is in reach, who a blow aimed along a line lands on, whether a guard faces a blow;
                      and (D-077) stamina's costs, where an aimed blow goes (`SIDES`), combinations (`COMBOS`)
  sound.js            sound: the fight's recordings (listed in public/assets/sounds/sounds.json; made in the browser for a kind
                      with none) and the ambience by the hour (streamed loops, quieter indoors)
  music.js            music (D-089): which piece for the hour or a fight (a pure rule), a piece then a gap then another,
                      streamed; the list of pieces with the credit each needs
  senses.js           seeing and hearing, one rule for everyone: view, light, crouching, line of sight, noise, noticing over time
  witness.js          crimes, who saw them and tells, what each person remembers and for how long, how each treats you
                      (`attitude`), small offences that count when seen (`offence`), who is dead for good
  standing.js         standing with the Council, the Cult and Goodhaven (D-092): the numbers, the five words, fading
  owners.js           whose things are, theft, breaking, private rooms, a gun fired in town, the goods on Amos's stall
  favors.js           Faye's pamphlets and Odessa's banner (asked and done in conversation), and greetings
  talk.js             conversations: the panel, time stopped, the view turned, skill checks (D-096)
  talkrules.js        what the names in the conversation data mean (conditions and actions)
  quests.js           the handbook's assignment sheets and notice slips
  pamphlets.js        the pamphlets quest: the stack and the box, who saw, the endings, whose day changes
  data/talk.json      every line anyone says (the Story tab's final scripts)
  data/quests.json    every word the handbook prints: the sheets, the slips, the sizes standing moves by
  gun.js              the revolver's shape (loaded once, shared by every revolver in the world): a frame and, since
                      D-090, a cylinder that turns with each shot and swings out to load, with six round heads in it
  gore.js             blood made in code: drops, marks on the ground, pools under bodies, and limbs cut from a person's own shape
  shards.js           things that break (D-091): which do and what each is made of (BREAKS), and the pieces, one shape drawn many times
  fire.js             a lantern's small fire (D-091): the rules' numbers (FIRE), how fire is drawn (D-094: tongues, a skin of fire, smoke, burning oil), and `char` to darken someone burned;
                      and the fire-damage table (D-093): Matt's numbers, the flag (false), the switch's state, the tuning
  burn.js             the sums of a burn, once, for the game and the tuning alike: what it costs a second, how fast it spreads,
                      how often a roll puts it out, by the old rules or by the table's; and a burn played out on paper
  soundroom.js        the sound test room: every sound on demand, takes switched and levelled by ear, the choices written out
  ragdoll.js          limp bodies (phase 4, build 1, D-119): a body as solid parts joined at the joints, made from the pose
                      its bones are in, moved by the place's physics and drawn by turning those bones; frozen once at
                      rest (no parts, the pose kept) and woken when something moves it; at most RAG.most moving in a
                      place. HUMAN and DOG say what each kind is made of. Dragging (grab, dragTo), the pose to keep
  bodies.js           bodies that stay (D-119): who lies dead or knocked out in each place and how (save.memory.lying), a
                      place's creatures (save.memory.creatures), what people carry (POCKETS, the Story lock's table) and what
                      has been taken from them, who has found a body, the Mouton sisters collecting the dead with
                      their handcart, bodies outside town cleared after three days, a body brought through a door;
                      forget() is for the checks (nothing remembered, the next place as a new game finds it)
  sisters.js          the Mouton sisters at their work (D-120): one body collected, from their setting out to their going:
                      the cart pushed by its handles, the body laid straight, washed, wrapped, carried and loaded; or
                      carried out by its ends indoors; stopped half way (breakOff). bodies.js decides when they come
  work.js             what people do with their hands at their places (D-122): the tasks, the tools in them, and the crates
                      that stand at the two ends of an errand
  fullscreen.js       full screen (D-124): wanted or not, asked for at a click or a key, Esc lent to the game, the setting kept true
  swim.js             townsfolk in the water (phase 4, build 2, D-125): one person from going over the edge to walking off (Swim, a
                      small state machine of its own: fall, tread, swim, wait, struggle, mount, climb, over, stand, wade, ashore), their
                      feet on the rungs (Feet), what they do about being wet, and whoever floats out cold (afloat)
  watermap.js         where open water is, the way from any of it to the nearest ladder or beach, and the edges people go in by (D-125);
                      worked out once from what is solid, when a place with water is loaded
  ladders.js          what a ladder is: its rungs, rails and way up, for you and for townsfolk (D-125; it was src/player.js's own)
  overboard.js        somebody in the water, and everybody else (D-125): the lines and sounds of it, who comes to look, what it costs you
  barks.js            short lines said in passing (D-125): which may be said, when each rests, one at a time; words in data/barks.json
  firewood.js         splitting firewood (D-123): the logs, halves, pile and axe at a chopping block (Woodpile), and somebody at work on
                      them, part by part (Splitter; SPLIT says how long each part takes and how they stand in it)
  stance.js           legs that belong to the work (D-123): two planted feet that step one at a time, hips and knees to suit
                      (npc.stand); goes on top of any clip, before reach.js
  reach.js            hands put to things, on top of any clip (D-120): the arm solver the player's body and the townsfolk
                      share, and Reach, which holds a townsperson's two hands to two points (npc.handsOn) and leans them
  trade.js            trading (D-155): each trader as one line, prices, what is for sale, what they pay, haggling; words in data/trade.json
  tradepage.js        the trading page: for sale, the deal, your pack; a handbook page with no tab
  eat.js              eating and drinking with your own hands, in three bites (D-155)
  chests.js           chests that open (D-156): the lid, your two hands on it, what lies inside, how far the hinges are heard
  perks.js            skills growing and the 52 perks (D-161): what each use counts for (`GROW`), what each perk does in numbers (`PERK`), picks earned, waiting and taken; whoever needs one asks `sheet.perk(id)`
  perkpage.js, bgpage.js   one skill's page of the handbook, off the You page; and who you were, asked of an older game
  background.js       the six backgrounds (D-161): skills, money, clothes, the thing brought home, their own replies, the "as a kid" lines
  learned.js          what skills and a past give you outside any one thing (D-161): the notice, a second try, something small let go of, your own replies; `memory.perks`
  lessons.js          Nola's and Gus's lessons, acted out (D-161): their state 'lesson', step by step
  bindup.js           bandaging yourself with your own hands (D-161); `bindGoals` in body.js puts them there
  norush.js           time slowed while you aim (D-161)
  models/keepsakes.js the six things brought home
  locks.js            locks and picking them (D-158): what is locked and when, the pick, who finds it open; a quest's `keep` and `letGo`; its pieces are src/models/locks.js
  condition.js        how you are (D-159): hunger, sleep and drink by the game's hours, what they do to your sheet, what is said of it; words in data/condition.json
  clean.js            dirt, blood, wet clothes and the cold (D-160): on you, and as marks on each thing you wear; `condition.clean`
  washing.js          washing at a pump, a basin or a tub, and clothes by hand (D-160): where your hands are, the water, the hour that goes by
  laundry.js          Lottie's bath and laundry (D-160): what you ask her, the page, and the clothes back in the morning
  sick.js             being sick (D-159), you and anybody else: the bend, what falls and what lies there
  eyes.js             your eyelids, the dark at the edges and the blur (D-159)
  drunks.js           the townsfolk who go home drunk (D-159): `Reeling` is somebody's legs with drink in them (npc.drunk)
  orders.js           the drifter's three jobs (D-156): what is wanted, whose, the pay and the days; giving a thing back
  holdup.js           his gun on you before he uses it, and the ways past it (D-156); the state is NPC.gunman.phase 'hold'
  inhand.js           what somebody has in their hands while they talk to you: his gun, or the thing you brought him (npc.takeHold)
  yell.js             warning somebody off and yelling at them (D-156): who takes it how; words in data/yell.json
  search.js           the page for searching a body: a handbook page with no tab; taking, "Steal" and theft when seen
  gamepad.js          a controller: sticks into the player, buttons into the game's own actions, vibration when blows land
  creature.js         a creature (the wild dog at the edge of town): its sheet, its body (the animal's own file,
                      or a stand-in of blocks), and how it behaves: wander, watch, warn, bite, run, die
  items.js            what things are: names, weights in pounds, gear slots, armour, healing
  pack.js             three pages of the handbook: Pack (groups, weight, worth, the thing picked), You, Standing
  handbook.js         the handbook: the one book every menu is a page of, its tabs, its cover (D-097)
  menunav.js          the ring: moving round any menu with a controller or the arrow keys
  padkeys.js          the on-screen keyboard: typing a name with a controller (D-106)
  places.js           the town's places as the player comes to know them: found, named, on the compass
  visitormap.js       the Map page: the company's visitor map, drawn from the town's layout
  data/handbook.json  the handbook's own words: tabs, the pack's groups, the map's names
  people.js           townsfolk variety: hair dye masks and colours, add-ons built in code (caps, headscarves,
                      glasses, eyepatches, scarves, packs) on shared shapes
  clock.js            the game's clock (D-071): one real hour a day, the day count, skipping hours, held for tests
  daylight.js         the light for any hour: four looks (night, dawn, day, dusk) blended; when lamps are lit
  lamps.js            street lamps at night: a glow and a warm pool each, real light from the three nearest
  wait.js             the waiting and sleeping panel (T, and E at a free bed)
  routines.js         the six people's days as data, and the Director that runs them: bodies in the place you
                      are in, a few numbers for everyone elsewhere (D-072)
  job.js              the crate job at the harbor, and what money is called
  props.js            loads the nature props (trees, rocks, Betty) and repaints them with our textures
  area.js             Area: one loaded place (picture + physics world + navigation + people + loose objects)
  ground.js           the outdoor ground: one height grid, a painted blend map, tufts and pebbles near the player
  water.js            the sea (laps from one level, waves rolling in near the shore, heightAt for swimmers and
                      floating things; `wet`: the shader code the beach uses to darken stones a wave has
                      just left, D-069), the sky dome with drifting clouds, and the far shore
  splash.js           splashes where things go into the water: drops and spreading rings, reused per place
  areas/town.js       the sample street: square, main street, harbor
  areas/pub.js        the pub's two-storey interior
  areas/store.js      the store's inside: the shop and Amos and Junie's back room
  areas/house.js      a town house's two-storey inside (house 0, by the pub, is Odessa's and Eli's)
  areas/interior.js   shared inside parts built from the outside's own openings list: shell, windows, front door,
                      stairs with handrails, ceiling bulbs with their light (at most 4 lights a place)
  swing.js            things that hang and swing (signs, banners, lanterns, bulbs): damped pendulums, wind, bumps
  power.js            the tidal plant's power level: every electric bulb follows it (dips, the story's blackout)
  grade.js            the colour filter (Goodhaven grade) and the dark screen edges; a menu switch
  prof.js             per-frame timing by part (and the graphics chip where the browser allows), for the benchmark;
                      a part for each row of the brief's time budget, and play timed all the while for its report (D-100)
  npc.js              a person: animation, claimable-spot routine, crowd agent, collider, far-away switch; one of
                      the six is sent from step to step (sendTo), ordinary people keep simple days (goHome);
                      hit, they flinch, then fight back or run, and are knocked out at no health (D-070)
  player.js           first-person controller on Rapier's character controller; carrying, throwing, vaulting,
                      wading, swimming (the stroke clock), hauling out over a boat's side (`HAUL`, `haulSpot`,
                      `haul`) and ladders the player climbs (`CLIMB`, `ladderInfo`, `ladderNear`, `grabLadder`,
                      `ladderStep`: `player.ladder` is { L, I, mode: mount | on | over | down, feet }, D-110); sitting
  save.js             the saves in localStorage: named, one quicksave, three autosaves, each with a version; old
                      ones converted; files out and in; the device's own data (D-095)
  savescreen.js       the handbook's Saves page
  hud.js              the play screen: compass and clock, health and stamina, the pointing line, frame counter, loading and error screens
  bench.js            benchmark v14: people, the new bodies, town size, a gunfight, a fire, limp bodies, the water and a cluttered room in one run; one line per
                      system against the design brief's time budget, every place's loading time, and how fast the
                      processor was going at each step (a yardstick sum)
  preview.js          the model preview page (preview.html, dev only)
  models/kit.js       helpers for things built in code: box() (tiles by real size), gable(), shingle roofs, rod(),
                      bake() (merges a model into one mesh per material), shared() materials
  models/materials.js THE list of materials. Every surface uses one of these, so a whole place merges by material
  models/pub.js store.js house.js visitor.js tidal.js    building exteriors, each from its Gemini picture
  models/wash.js      the pump and its handle, Lottie's bath room from outside, the laundry basket, a towel, the water in a tub (D-160)
  models/door.js      shared plank door and stair railing
  models/furniture.js pub and bedroom furniture, tableware, the outdoor bench, the fireplace and its moving fire
  models/market.js    market stall, handcart, the sisters' cart, a wrapped body, drying rack, lobster pots, cargo stack, mooring bollard
  models/street.js    lamp posts, lantern posts, fences, signpost, rain barrel
  models/boats.js     rowboat, work boat, buoy
  models/crate.js     the crate
  models/food.js      food and drink, whole and bitten (its paint from tools/make_food.py), and the spoon
  models/camp.js      the drifter's camp: fire, table, lean-to; Lottie's stew pot and chalkboard
  models/signs.js     signs, posters, banners, rug, wear marks (pictures from atlas.json, made by tools/cutout.py)
  models/catalog.js   THE list of every part, with how to call it (docs/CATALOG.md is made from it)
public/assets/        what ships: characters/ (bodies, heads, colour versions, animations.json), props/, textures/
art/                  source pictures and shapes for everything made for the game (never loaded by the game)
tools/
  lint.mjs            source checks the build does not make (duplicate material names, unseeded layout, parts
                      missing from the catalog)
  solid-check.mjs     lists everything drawn that can be walked through, place by place (the solid rule)
  fight-check.js day-check.js job-check.js    run inside the page by the smoke test: a fight between all three
                      kinds of fighter; each of the six followed through a day; the crate job start to pay
  melee-check.js senses-check.js gore-check.js sound-check.js    the same for the melee round (D-075 to D-077), for senses,
                      witnesses, the revolver and the drifter (D-080), for the glow, the gun in the hand, limb shots and blood
                      (D-081), for the sound test room and the sounds of rounds (D-082), and walk-check.js for how everyone moves (D-083)
  view-shots.mjs      pictures of the built game from any camera, at any hour, after any script
  smoke-test.mjs      automated browser check of the built site (the rules in docs/RULES.md, flicker and the art
                      rules included; tools/flicker-known.json lists known flicker still to fix)
  audit.mjs           cost report: untextured surfaces, triangles, draw calls, texture memory, leaks, unused files
  catalog.mjs         renders every part and texture into docs/CATALOG.md (npm run catalog)
  deploy.mjs          publishes dist/ to gh-pages, if its guard says the copy is up to date (D-154); deploy-check.mjs tries every refusal on a pretend GitHub
  street-shots.mjs game-shots.mjs render-preview.mjs    screenshots of the built game and of single models
  body-shots.mjs      the player's own body from its eyes and from outside (shot@side, @front, @high, @hands)
  make_hand.py        builds the jointed hand (hand.glb) and its joints' axes (hands.json); no input files
  hand_fit.py         measures where that hand goes on every outfit, its size, bare or gloved, the glove colours
  seamless.py         makes a Gemini texture tile without seams and shrinks it
  cutout.py           cuts signs, posters and wear marks out of their backgrounds into two atlases
  resize-textures.mjs resizes the pictures inside character files
  convert-animations.mjs  converts the Quaternius animation libraries onto our skeleton (animations.json)
  shrink.mjs picture_landmarks.py fit_character.py fit_head.py fit_statue.py split_lineup.py cut_lineup_picture.py
  outfit_colors.py make-character.sh reskin.mjs         the character and statue pipeline (docs/ART.md)
  graft_arms.py make-all-characters.sh              hands and forearms for outfits drawn without them; rebuild every outfit
  skin_mask.py                                       where each outfit's hands and forearms are bare skin, for matching the face
docs/                 plan, story, rules, asset register, art guide
```

## How the test scene works

**One place at a time.** An `Area` owns everything for one place: a `THREE.Group`, a Rapier world, a
navigation mesh with its crowd, the people, and the loose objects. Walking through a door calls
`go(id)` in `main.js`, which saves the loose objects of the old area, disposes it completely (every shape it
put on the graphics card is freed; the smoke test checks nothing piles up), shows the loading screen and
builds the next area. Nothing from the town is drawn or simulated while the player is in the pub. (The real
game needs a cheap off-screen simulation here; the test scene has none.) Textures stay loaded across places.

**Building a place.** Everything is built in code from Matt's Gemini pictures; no ready-made kit pieces are
left. A builder makes models with the helpers in `models/kit.js` and the materials in `models/materials.js`,
and places them with `area.place()`, which puts each in a holder and keeps the model's own position, turn and
scale. Solid things are recorded, and the smoke test fails if two overlap (trees as a trunk and a crown). At `finalize()` every placed model is merged into one mesh per material,
so a whole street is a few dozen draws however many pieces it has. Invisible `area.box()` shapes give physics
and navigation their walls and floors. `finalize()` also bakes the navigation mesh: 0.3 m cells outdoors,
0.1 m cells indoors (0.15 m was too coarse for stairs to connect the floors). Layout code uses seeded random
numbers only, so a place is identical on every load (`tools/lint.mjs` checks this).

**Materials.** `M.<name>()` in `models/materials.js` is the only place materials are made. Trim wood, paint,
concrete, metal and cloth carry a "grain", and `box()` tiles them by the box's real size with no extra
arguments. A new name must not repeat an old one (the lint fails the build if it does).

**People.** Each person is a clone of an outfit body made with the character pipeline (below): thirteen
outfits and twelve heads in the test scene. Their clips come from the Quaternius Universal Animation Library,
converted onto our skeleton at build time (`tools/convert-animations.mjs`, `animations.json`). At load the sit
and lie poses are measured (the sit pose by posing the mesh, to find the seat of the trousers; the lying body
from crown to toes), so seats (45 cm, `seatH` on the spot) and beds place people correctly.
All people share one set of clips, so every character must use the same Quaternius bone names. Each character
file holds a skinned body (the outfit) and a separate head mesh on the Head bone; `makeCharacter()` swaps the head
for one from the head library, picks one of the outfit's colour versions, and sets the head's shape-tweak morph
targets, all from a generator seeded by the person's number. Each person also gets a body build (`BUILDS` in
`assets.js`): a base for women (narrower shoulders, slimmer arms, a waist) and slim, average or heavy for everyone,
set on their own copy of the skeleton (animations only turn bones, so it stays). People move as
Detour crowd agents; a kinematic Rapier capsule follows each one so the player and loose objects collide
with them. The player has a motionless crowd agent so people path around them.

**Routines in miniature.** Every activity happens at a *spot* that one person claims: a stand point, a
work point, a seat or a bed. A person walks to their spot, plays its animation for a while, releases it
and claims another. This is the plan's "no clustering" rule in its simplest form and the smoke test
checks it. The "stand" spots are test-scene filler: the plan bans "stand here" steps, so phase 1's
schedules replace them with actions at objects.

**The day (D-071, D-072).** `clock.js` is the one clock. `routines.js` holds each of the six people's day as a list
of steps (a time, `place:spot`, what they do there) and a Director that keeps, for each person, which step they are
on and how far along the walk to it. Only the loaded place has bodies: the Director gives a body to whoever is in
it and sends that body from spot to spot (`NPC.sendTo`); a body that reaches a door is taken out and the walk
carries on as numbers. `resync()` works everyone's position out from the time alone (after loading, waiting or
sleeping). Spots have names (`area.named`), beds have owners, and the Director reserves the spots the six need.
Everyone else is a `fillers` rule on each place: who they are, the hours they are out, the door they go home by
(`area.setFillers`, `area.tickFillers`). People for a place are set through one function, `populate(count)` in
`main.js`: a count of 0 empties the place, and the benchmark's counts leave the six out.

**A blow that is seen to land (D-075).** `strike` in `combat.js` only does the sum. Making it look right is each
fighter's own work, by one rule: thrown facing the target, the fist or teeth on the target's body when `strike` is
called, the reaction starting then. The player's arm is sent to the point where the line of sight meets the other's
body (`Player.attack` finds it, `PlayerBody` takes the fist there), the player steps in by what the arm lacks
(`player.step`) and the view leans and stoops (`player.kick`, springs on the camera that never touch the aim). A
townsperson plays a clip whose reach and moment are written down (`BLOWS` in `npc.js`) and is drawn stepped in by
what that fist lacks (`npc.lunge`); a creature springs the same way (`creature.lunge`, `snout` in creatures.json).
Whoever is hit is moved back at once and drawn sliding there (`slide`). A model whose shape does not face the way
the game faces it is corrected in its data (`turn`, `neck`, `neckFix` in creatures.json), not in its file.

**Lock-on, aimed blows, combinations, stamina (D-077).** All four sit on the same `strike`. `Player.lock` is the
fighter the view is held on (`lockTick` turns yaw and pitch to them; `lockOn`, `unlock`, `toggleLock`). While it is
set the mouse and the right stick move `player.aim` (a point in a circle) instead of the view, and `player.side`
reads it as `head`, `left`, `right` or `body`. `Player.attack` sends the fist to that part of them and passes the
side to `strike` as `how.side`; `PlayerBody` bends the fist's path (`act.swing`). `player.chain` holds the sides of
the blows landed clean in a row; `comboFor` says when the next completes one, and its bonus rides in `how`.
Stamina is on the sheet (`Character.stamina`, `spend`, `breathe`, `fresh`): whoever starts a blow calls `tire`,
and `strike` charges a guard and weakens a tired attacker. `hud.fight` draws the mark and the bar each frame.
The clips are converted by `tools/convert-animations.mjs`; a clip that falls or lies must be in its `NOT_GROUNDED`.
A clip that runs must be in its `RUNS` (put on the ground once for the whole clip, so the time both feet are in the
air is kept); every other clip has its lower foot put on the ground frame by frame.

**The runs (D-088).** The library's jog and sprint are a hero's leap, so `townsfolkClips` in `src/assets.js` makes a
person's run out of each (`upright`, settings in `RUN`): it moves time from the leaps to the steps, keeps each
foot's path under the hips but less far fore and aft and less high, sets the hips' height and rise and fall, and
bends each leg to put its ankle there (two bones: hip to knee to ankle, the knee kept on the side the library has
it); the foot keeps the library's own turn, so it is flat while it is down. Then the back is brought up and the
shoulders' swing reduced. `RUN.jog` and `RUN.sprint` are the paces the result is made for, measured;
`NPC.runAt(speed, flatOut)` is the one place that picks walk, jog or sprint and the rate it plays at, and the
player's body (`src/body.js`) blends the same three by its own speed. `STEPS` holds the two moments of each walk
and run when a foot comes down, which `NPC.stepTick` turns into `area.onStep(who)` for the sound of their steps.

**Senses, witnesses, the gun and the drifter (D-080).** `area.senseTick` asks `sees()` for a few watchers each frame
and keeps each one's `aware` of the player; `area.noise()` tells whoever `hears()` a sound (`onHeard`); `area.watched()`
is what the eye shows. A crime goes to `witness.crime()` (from `wronged()` in `main.js`, called where the player's
blows, thrown things and shots land): it asks `area.witnesses()`, each of whom runs (`npc.witness`) and later tells
(`area.onTold`). `witness.minds(n)` is what anyone holds against the player. The revolver is `player.armed` and
`player.gun`; `player.fire()` asks `area.shoot()` what the round met (a ray through the physics world: a person's
solid body, a loose thing, a hanging sign) and `shoot()` in `combat.js` does the sum; `PlayerBody` draws the gun in
the view's own frame and puts the hands on it. Death is `npc.die()` and `area.onDeath`. The drifter is an NPC made
with `gunman`: his own state `'gun'` and `gunfight()` (close, aim, cover, reload), noticing by `aware` like anyone.
`main.js` keeps him between places (`drifter`, `pursuit`, `placeDrifter`, `notePursuit`, `drifterTick`).

**How bodies move (D-083).** *You:* `Player.update` turns the keys into a wanted velocity and moves `this.vel`
toward it by `MOVE` (ground, reversing, air); `this.step` (the step into a blow), a dodge and `knockV` are added on
top as before. `this.bob` (how strongly, how many steps along, the landing dip) is read by `syncCamera`, which is
the only place the view is placed. `viewTick` works the view's springs in steps of 1/120 s at most (a whole slow
frame at a time they grow instead of settling). `PlayerBody.update` plays each gait at `speed / (pace x scale)` and keeps
`this.sway` (the gun's lag) from how fast the view is turning. *Townsfolk:* `NPC.stepAt(speed)` picks walking or
standing and the walk's rate from `PACE`; `turnBy()` is the one way anyone's facing changes on their feet;
`NPC.getOn()` watches a walker's progress and, when it has stopped for 1.6 s, asks the crowd for a short way to one
side and on (whether or not anyone is in front), and calls a walker arrived only after `GAIT.lost` seconds of covering no ground; `lookTick()` and
`applyLook()` (called from `animate`, after the mixer) turn the neck and head on top of the animation. `runFrom()`
scores a dozen random places by the path to each (`area.query.computePath`). Anyone made with `at` and no spot is
sent strolling by the constructor: whatever is then stood somewhere (the drifter, `makeGunman`) must take that order back. The paces in `PACE` and `RUN` are measured by `tools/walk-check.js`: change a walk or
a run's stride and they must be measured again (the check fails if feet slide).

**Sound (D-075, D-078, D-082).** `src/sound.js` plays a sound by kind: `play(kind, vol)`. A kind with recordings
(`public/assets/sounds/sounds.json`: a `gain`, how far its pitch wanders, and `takes`, some of them `spare`) plays
one of the takes in use, else the sound made in code (`KINDS`). Recordings are fetched at load and decoded on the
first click or key. `sound.choices` (kept in `localStorage`, not in the save) lets one browser override which takes
are in use and each kind's level; `src/soundroom.js` is the screen that edits them and writes them out
(`summary()`), and `audition()` / `auditionAmbience()` are what its buttons call. Ambience is three streamed loops
picked by the hour (`ambienceFor`), quieter indoors. Sounds are not placed in space: `main.js` only makes a far
thing quieter (`heardAt`) and later (distance / 340 m/s).

**Pick-ups, limb shots and blood (D-081).** `area.glowTick` puts a pool of light and a spark on the nearest loose
things that `worth()` in `main.js` says are more than junk (looked for every tenth frame; one shared material, so
they breathe together). `partAt(height, tall, side)` says which part a round landed on (`area.shoot` works out how
far to the person's own right of their middle it struck); `shoot()` cripples a limb it hits and puts `part` and
`gore` on its result, as `strike()` puts `gore` on a blow's. Whoever is struck tells the place (`area.onWound`,
from `NPC.onStruck` and `Creature.onStruck`), and `wound()` in `main.js` asks `src/gore.js` for the rest:
`burst` (drops in one InstancedMesh that fall and call `stain` where they land, asking `area.floorAt` for the real
ground), `pool`, and `sever(npc, part, dir, area)`. Marks are drawn after the ground (`renderOrder` 11: the ground
is drawn last of the solid things, D-048, and would cover them). `sever` lifts the rigid head off its bone, or for
a limb bakes the skinned triangles that hang on the bones below the elbow or knee into a new mesh
(`SkinnedMesh.getVertexPosition`), shrinks that bone to nothing so the body closes at the joint, caps both ends,
and hands the piece to `area._addDynamic` as a loose thing marked `gore` (not saved, no glow). The gun in the view
is placed in `PlayerBody.update` after `solveArm`, shifted by how far the solved wrist is from its goal.

**Cheap people.** Past 17 m a person's body and head switch to simpler meshes made at load (about a quarter
of the triangles, same skinning and texture). With "animation LOD" on, a person off screen is not animated at
all, beyond 22 m they animate every second frame, and beyond 45 m every fourth. Blob shadows are one
instanced mesh.

**Physics.** Fixed 60 Hz steps, at most three per frame. Loose objects are cuboid bodies that sleep when
still. Thrown crates are capped at 30 per place.

**Saves (D-095).** `src/save.js` keeps them in `localStorage`: a list, `wasteland.saves` (one line a save: id,
kind `manual`, `quick` or `auto`, name, when made, version, whose game, place, day, minutes), and the save
itself under `wasteland.save.<id>` (`quick`, `auto-1` to `auto-3`, or `m` and a number for a named one).
`storeSave(kind, data, { name, id, reason })` writes one and returns `{ ok, meta }` or `{ ok: false, why }`
(`full` when the browser has no room); an autosave takes the free slot or the oldest, and a second "on leaving"
within `SAVES.hideAgain` seconds takes the first one's. They stay in `localStorage` because a save made as the
tab closes has to be written at once, which it does and IndexedDB cannot promise; a save is a few thousand
characters of about five million.

What belongs to the device is kept apart under `wasteland.device`: `{ settings, launches, lastBench, last }`. While
the game runs those three hang on the game's `save` object as before (so every part that reads `save.settings`
still does), and `snapshot()` in `src/main.js` leaves them out of what is written.

Every save has `v` (`SAVE_VERSION` in `src/config.js`, 2 now) and goes through `migrate()` when read, from a
slot or from a file; version 1 was one save under `wasteland.testscene.save`, which `convertOld()` turns into a
named save the first time the game starts and leaves where it was. A new shape means: the version goes up,
`migrate` gets a step, and `tools/fixtures/` gets a save of the old shape with a check that it still loads.

`doSave(reason, kind, opts)` in `main.js` writes; `autosave`, `quicksave` and the save screen first ask
`saveBlocked()`, which answers with the sentence to show or `''`: not while `hunted()` (someone whose foe is the
player and who is attacking, an animal at them, the drifter with his gun out or following through a door) nor
for `SAVES.calm` seconds after. Autosaves are made by the door handler once `go()` has built the new place, on sleeping, and on
`visibilitychange` to hidden or `pagehide`.

`restore(id)` loads where the game stands. `replaceInto(save, data)` puts the loaded game into the game's own
`save` object part by part, so that everything handed a piece of it when the page started (the job, memories,
standing, the drifter) still holds the same object; then the sheet, look and body, gun, clock, the dead and the
six's day are set from it and `goNow` builds the place, with `restoring` set so that the place being left is not
written into the game just loaded. Anything thrown on the way starts the page again with that save
(`sessionStorage` `wasteland.boot` names it; `'new'` there starts a new game, which is how "New game" works).

Dying: `player.onStruck` in `main.js` sends a blow that leaves you at no health to `blackOut(by)` when it came
from a person's bare fists (not lethal, not a shot, not an animal, not the drifter) and to `die(by, res)`
otherwise; fire goes to `die` too. `die` shows why for `SAVES.dead` seconds and loads `lastUsed()`: the save
whose id is in `device.last`, which `doSave` and `restore` set (the save last written or loaded here), or the
newest by the clock if that one is gone. The page starts from the same one.

Broken things: `area.shatter` stamps what breaks with `area.now()` (the clock's minutes since the game began);
`dynamicState` keeps it as `broke`, and `applyDynamicState` leaves out, and so puts back, whatever broke
`REPLACED.days` or more ago.

`exportSave(id)` gives `{ file, text }` (the save wrapped with `wasteland: 'save'`, its version, name and
dates) and the save screen hands it to the browser as a download; `importSave(text)` takes that or a bare save, runs
`migrate`, and stores it as a new named save.

### Sound (D-078, D-082, D-085)

`src/sound.js` plays everything. A sound is a *kind* listed in `public/assets/sounds/sounds.json` with its takes
(one is picked each time, never the same twice running), or a made-up sound in code, or both. `play(kind, vol)`
is the only way in; `main.js` wraps it as `soundAt(kind, pos, vol, reach)` for things heard from a place (the dog,
a sign, a crate, a wound), which the area and the creatures reach through `area.onSound`. The player's own doings
come through `player.onAct` (`step`, `land`, `splash`, `stroke`, `pick`).
The air is `airMix(S)`: a pure rule from the place, the hour, how near the water, the pub's door and a fire you
are, and how many are in the room, to `{ loop: level }`. `main.js` asks it every frame and `ambienceTick` eases
every loop toward its level. A place says where its sounds come from in `area.sounds` and what its ground is made
of in `area.surfaceAt(x, z, feetY)`. The sound test room (`src/soundroom.js`) is drawn from `SOUND_LIST` and
`AMBIENCE_LIST`: a new sound needs a row there, and a test fails without it.
Other people's steps (D-088): `NPC.stepTick` keeps where each person near you is in their stride every frame (from
the clip when it has just been played on, by the clock when they are out of view) and sets `stepped` as a foot
comes down; `Area.update` passes that to `area.onStep`, and `stepOf` in `main.js` plays the step for what is under
them (`OTHERS_STEPS`: how loud and from how far for a walk and a run, and no more than four in a quarter second).

### Matt's notes before step 6 (D-090)

**The stutter.** `Player.update` asks Rapier's character controller for each step. On flat ground it sometimes
answers with no movement (the query's downward part meets the ground the capsule already rests on). A short answer
with nothing met but floor (`onlyFloor()`: every collision's normal is upward) is asked again with `y: 0`, and
the better answer kept. D-083's loss of pace against a wall now needs `MOVE.wall` (0.07 s) of being stopped first.

**Heads and raw ends** (`src/gore.js`). `api.head(npc, at, dir, dist, floor)` is what a killing round to the head
does: `'burst'` (the head's meshes hidden, a raw neck end that pumps, `GORE.head.bits` bits) or `'cave'` (the head's
geometry cloned and dented at the way in and the way out, a pit of flesh at each, wounds for the blood); a caved
head hit again bursts. Bits are one InstancedMesh (`GORE.bits` at most), thrown, bounced once, then left. A raw end
(`rawEnd`) is one of three `fleshGeometry` shapes: strands and lumps with vertex colours, torn skin, bone, sinew.

**The revolver's cylinder** (`src/gun.js`). `tools/convert-gun.mjs` finds the model's connected pieces and writes
the widest as `cyl` beside the frame. `gunMesh()` returns the frame with `crane` > `cyl` > six round heads;
`gunTurn(m)` asks for one more chamber's turn, `gunTick(m, dt, open)` eases the turn and the swing-out,
`gunRounds(m, n)` shows n heads, `chamberAt(m, k, out)` says where chamber k is. `PlayerBody.cylinderTick` runs the
loading: out, cases tipped, a round in the left hand to each chamber in turn (`GUN_VIEW.load.open`, `.feed`), shut.

**The dog knocked about** (`src/creature.js`, `KNOCK`). `Creature.knock` slides it `push x KNOCK.push`, and sets
`reel.over` for a heavy blow or a combination's last: over onto its side for the length of its stagger (at least
`KNOCK.down`), then up. A light blow is a roll, a twist and a dip for `KNOCK.flinch` seconds. `hitStop` holds its
clips for a beat, as a person's are held.

**Holds** (`HOLDS` in `src/models/furniture.js`; `PlayerBody` in `src/body.js`). `tableware(kind)` leaves
`mesh.userData.hold` on things that are not simply gripped round the body: `{ at, palm, fingers, tube, pose, off,
along, turn, lift }` in the thing's own centred space. The body puts the right palm there by the thing's own axes
(it is kept upright and turned to your facing plus `turn`), with that hand pose (`handle`, `hook`, `cup`, `tray` in
`src/hands.js`). `twoHanded(d)` in `src/player.js` is the one rule for what takes both hands. Handles are made
by `earHandle` (a tube along a curve), sized for two fingers.

**Throwing, breaking, falls and the ground (D-091).**

- *Breaking* (`src/shards.js`, `Area.shatter` in `src/area.js`). `BREAKS` says which kinds of thing break and what
  each is made of; `Area.breakOf(d)` is the one question asked of a loose thing. In the place's loop over its loose
  things, a thing that breaks and whose movement changed by more than `BREAKS[kind].lose` between two frames is
  taken out of the place for good (`Area.take`), and `area.onBreak(kind, at, vel, on, by)` tells `main.js`, which
  asks `makeShards` for the pieces, plays the kind's own sound and calls `area.noise(at, loud, null, 'crash')`. A
  thing that was not thrown needs `SHARDS.unthrown` times the jolt, so dropping one from the pack does not break
  it. `Player.release(v)` tells the thing the speed it is sent off at, so being thrown is not taken for being
  stopped. A round breaks what breaks (`Area.shotAlong`). The pieces are one `InstancedMesh`, not drawn until
  something has broken, at most `SHARDS.most` at once.
- *A thrown thing as a blow* (`thrownStrike`, `THROWN` in `src/combat.js`). `Area.flyingTick` finds who a flying
  thing has reached (`flyingOn`) and `thrownBlow` asks the one rule: how hard by the item's weight and its speed,
  on the part of them it reached (`partAt`), with `tripped`, `floored` or `out` on what comes back. A thing that
  breaks does so on them; the place's own loop does the same when their solid body stopped it first.
- *Out of the pack* (`Player.holdFromPack`, the pack's "Hold" button for items with `hold: true` in
  `src/items.js`): the thing is put down at the hand and picked up.
- *Falls* (`FALLS`, `fallWay`, `fallClip`, `floor`, `die`, `goDown` in `src/npc.js`). `fallWay(by)` says whether a
  blow from `by` throws them forward onto their face or onto their back, and the way they are turned to as they
  fall (`npc.spin`, eased at the top of `update`, for the dead too). The forward fall and the way up from it
  (`Fall_Front`, `Rise_Front`) are made in `townsfolkClips` (`src/assets.js`) by `made(name, poses)`: a pose
  names how far each bone is turned from rest in the world's axes, and bones not named turn with their parent.
- *Room to lie* (D-110; `LIE`, `fallInto`, `fallRoom`, `lieClear` in `src/npc.js`). A knock-out or a death fall asks
  `fallRoom(way)` first: the floor the body would cover (`LIE.back`, `LIE.front`, measured from the clips) must have
  floor under it and nothing fixed, no door, crate or barrel in a slab of air just over it (people and small loose
  things do not count). It tries the way the blow goes, then turned by `LIE.turns`, then the same from places up to
  `LIE.rings` away over the floor (never through a wall); the body is eased there by `npc.rest` at the top of
  `update`. Nothing is shoved. A knockdown that gets up again still uses `roomBehind`. This is the stopgap until
  phase 4's ragdolls, which keep `fallRoom` for the way of their first push.
  `npc.prone` says which way up they lie, so the right clip gets them up.
- *On the ground* (`lying`, `fightPos`, `fightTall`, `helpless`, `groundHit` in `src/npc.js`). While someone lies,
  `fightPos` is where their hips really are and `fightTall` is low, so the lock, the reach of a blow and where a
  fist goes all find them there with no rule of their own. They cannot be hit while they fall (`untouchable`), and
  can from the moment they are down until they are up; a blow there lands for certain (`helpless` in `strike`),
  throws them flat again and adds `FALLS.ground` seconds. `Player.stoop` (set in `viewTick`) brings your eyes and
  your drawn body down as a crouch does while you are locked on to someone lying within `GROUND.stoop`.
- *The player knocked down* (`FALL`, `knockDown`, `downTick` in `src/player.js`). `onStruck` rolls for it on a
  blow that lands clean; `player.down` is `{ t, up, taps, rising, side }`. While it is set there is no walking,
  striking, guard or dodge (`canFight`, `defence`), `fightPos` and `fightTall` are low (others swing down, as at an
  animal), the view is `FALL.drop` lower and lies over, and the drawn body is hidden. `downTick` fills `up` by
  itself and by each press of Space or A, both scaled by stamina; at 1 you rise for `FALL.rise` seconds.
  `main.js` draws the prompt and its bar (`downPrompt`).

- *How a throw goes* (`THROW`, `throwStyle`, `throwHeld`, `letFly` in `src/player.js`). `throwHeld` only starts
  it (`player.throwing = { t, style, W }`); `holdTarget` moves the carried thing along the style's path (back, then
  fore), `carry` counts the wind and calls `letFly`, which is the old throw with the style's lift and spin.
  `PlayerBody.play('throw', …, { windup, swing: style })` covers the wind and the follow-through; until the thing
  leaves, the hand is on it by the ordinary carrying rule.
- *The fire-damage table is on* since phase 2's build 4 (Matt, D-113; it was stored and off from D-091). `FIRE_DAMAGE_TABLE` in
  `src/fire.js`: a molotov's and the oil lantern's chances to set alight and to engulf, and how many should die with and without water.
- *Fire* (`src/fire.js`; `setFire`, `fireTick` in `src/main.js`; `ignite`, `burnGo`, `burnRun`, `burnDrop`,
  `burnStep` in `src/npc.js`). `broke()` in `main.js` rolls `FIRE.chance` for a kind with `fire: true` in `BREAKS`
  and calls `setFire(at, floor, by, on)`: on a person, `on.ignite(by, part)` and `fire.ignite(on)`; otherwise
  `fire.start`. `npc.burning` is `{ spread, map, level, mean, phase, out, by, ... }`: `burnMap(part)` says how many
  joins each of the twelve `FIRE_BONES` is from where it caught, and `burnLevels(map, spread, level)` how much of
  each is alight. `burnStep(dt)` runs every frame for anyone alight, dead or alive: it spreads the fire, settles a
  finished roll by `BURN.out` (a test sets `npc.burnDice`), kills whoever it is all over, and puts a body out after
  `FIRE.corpse`. On their feet they are in state `'burn'` (`burnRun`: to `area.waterNear(p, BURN.water)`, or about
  in panic, then `burnDrop`), which uses the knockdown's own machinery to fall and get up. `area.wetSpots()` is
  the walking map's places under 0.6 to 1.15 m of water, found once.
  `fireTick` draws every frame and, every `FIRE.every` seconds, takes health from whoever stands in a fire or is
  alight, sets alight people who walk in, darkens the burning (`char`) and lays burned flesh on them (`fire.scar`).
  What is drawn (D-094) is four things laid out again each frame, each one `Mesh` over an
  `InstancedBufferGeometry` with a `ShaderMaterial` of its own (`instanced()`): tongues of flame (a solid pointed
  shape), lumps of smoke (a twenty-sided shape), pools of burning oil (a flat square whose program cuts the
  splash), and small cards turned to the eye (sparks, steam, the flash where a fire catches). Someone alight also
  wears a skin of fire: a `SkinnedMesh` on their own skeleton and a `Mesh` on their head, made by `wrap()` from
  the far-off body's points (`bareShape`), with one of six `ShaderMaterial`s (`shellMats`) whose `lv` says how
  far the fire has got on each bone; `unwrap()` takes it off. A place's programs are all made when it loads
  (`renderer.compile`), these and burned flesh's included, so nothing is built the first time something burns.
  `fire.tick` updates a burning person's world matrices before it reads their joints.
  Burned flesh is one `SkinnedMesh` for each burned body, bound to the body's own skeleton, its patches written
  into buffers made once (`FIRE.burns` patches of `burnGeometry`'s points, each on one bone).
  The benchmark's fire is `blaze` in `main.js`, beside `gunfight`.
- *A crash heard* (`heardCrash` in `src/npc.js`, `Creature.onHeard`). `area.noise(at, loud, null, 'crash')` reaches
  `onHeard(pos, by, 'crash')`: a townsperson gets `crashAt` (read by `lookTick`), the drifter `curious` and a
  `sendTo` the place and later home, the dog a `roam` to it with `curious.stay`.

### The fire-damage table (D-093)

- *On since D-113.* `fireRules.on` (`src/fire.js`) is `ENABLE_FIRE_DAMAGE_TABLE`, set at start (a check may turn it off while it
  runs; the menu's testing switch is gone). Only `broke()` in `main.js` asks it: on, a thing that
  breaks into fire is given `burnRules(FIRE_SOURCES[kind])` (its row of `FIRE_DAMAGE_TABLE` and its dials from
  `FIRE_TUNING`); off, it is given none.
- *A burn carries its rules.* `setFire(at, floor, by, on, rules)` tosses the row's chances and calls
  `npc.ignite(by, part, { rules, engulfed })`; the ground fire it leaves keeps `F.rules` and `F.tried` (who has had
  their one chance with it). `npc.burning.rules` and `.engulfed` then decide everything through `src/burn.js`:
  `caughtAt`, `spreadRate`, `burnRate`, `rollChance`, `fullKills`. A burn with no rules (the table off, the
  benchmark's fire, a test's) runs exactly as before the table.
- *Tuning.* `node tools/fire-tune.mjs` prints what the dials give on paper beside what the table asks.
  `tools/fire-trials.js` (run alone with `tools/view-shots.mjs`, `evalFile`) measures the same in the game with
  `__wl.step(dt)`, which steps the world once without drawing it. `BURN_MODEL` in `src/burn.js` is what the paper
  burn assumes about the game; change the game's timings and it must be measured again.
- *A molotov* needs only a kind in `BREAKS` (`src/shards.js`) with `fire: true`, an item, and its name in
  `FIRE_SOURCES`: the rest is built.

### Factions and reputation (D-092)

- *Where it is kept.* `save.memory.standing = { v: { council, cult, town }, at, favors, warned, stall }`, beside
  `save.memory.knows` (what each person remembers, by `keyOf(npc)`: one of the six by id, anyone else `f` + their
  number). Every part looks `memory.standing` up each time it needs it, because a test may put the whole of the
  memories back.
- *The flow of a crime.* `wronged()` in `main.js` calls `witness.crime(kind, victim)`: each witness gets
  `saw = { kind, tell, crime }` and runs; `NPC.update` counts `tell` down and calls `area.onTold(npc, kind, saw)`;
  `witness.told` moves standing once for that `crime` record. A small offence goes straight to
  `witness.offence(what, { group, owner, seen })`, which moves standing if `seen` (or `area.witnesses()`) is not empty.
- *How someone treats you.* `witness.attitude(npc)` is `'warm' | 'neutral' | 'cold' | 'refuse'`: the worse of
  `standing.tone(groupOf(npc))` and what `witness.minds(npc)` returns. Greetings, the talk prompts, the favors and
  Junie's work all read it.
- *Owners.* Each place sets `area.keeper` (whose its things of value are) and `area.private` (a list of
  `{ id, owners, inside(x, y, z), open: [from, to] }`). `law.claim(area)` runs when a place is built, before the
  save moves anything, and sets `d.owner` on each loose thing; `d.free` (kept in `dynamicState`) marks one you made
  off with. `law.tick` (four times a second) looks at what you hold, the room you are in, and the stall.
- *The stall.* `AMOS_STALL` in `src/areas/town.js` is where it stands and how high its counter is; `law.stall(area)`
  puts `STALL.goods` on it in `STALL.hours` as loose things marked `stall` (never saved with the place: the clock
  puts them back) and takes them in afterwards. The benchmark takes them in before it starts.
- *Favors.* `favors.promptFor(npc)` and `favors.talk(npc)` come before the job's in `main.js`; `favors.bannerNear()`
  finds a `banner_hang` swinger in reach and `favors.pull()` takes it off its post.
- *Looks.* A `Person` with a `look` is made by `makePerson(validLook(look))`; `reserveLook` in `src/assets.js` keeps
  `lookFor` from giving anyone else that outfit with that head.
- *Tests.* `__wl.standing`, `__wl.law`, `__wl.favors`, `__wl.witness`, and the numbers `STANDING`, `MEMORY`, `OWN`,
  `STALL`, `FAVORS`. The older checks set `__wl.OWN.drawn = 0` so nobody they have placed is scared off by a gun.

### Conversations, the handbook and the pamphlets quest (D-096)

**The data.** `src/data/talk.json`: `greetings` (by person and by how they treat you), `people` (for each of the
six: `entries`, the first of which whose conditions hold decides what they open with; `replies`, what bears on
the work in hand; `topics`, their everyday subjects; `open` and `leave`, their own opening and parting lines),
`nodes` (a line and its replies), `townsfolk` (eight exchanges; a townsperson has the one their number picks),
`offer`, `gossip`, `after` (what each says once the quest is over, by how it ended), `pamphlet` and `card`. A
reply has `you`, and `say` or a `check` with `pass` and `fail`; `if`, `do`, `goto`, `end`. Text between asterisks
is a direction and is shown in italics. `src/data/quests.json`: `sheets` (title, tagline, plain name, goal,
facts, ends), `slips`, `groups`, `sizes`.

**The names.** Conditions and actions are words with colons (`pq:start`, `!tone:cold`, `fav:p:give`).
`src/talkrules.js` turns them into calls on the job, the favors and the quest, and lists them (`TALK_NAMES`) for
the lint; the quest's own (`pq:...`) are the `case` labels in `src/pamphlets.js` `cond` and `act`. Adding a
quest means a data file for its words and a module like `pamphlets.js` for its rules, handed to `makeTalkRules`.

**A conversation** (`src/talk.js`). `talk.start(npc)` rolls once, picks the node (the first entry that holds,
else the hub: greeting, work replies, topics) and shows the panel; `pick(i)` runs a reply; an answer is a view
of its own with "Back." or, when the reply ends the talk, the way out. `talk.read()` gives what is on the panel
as words, and `talk.choose('first words')` picks by text (tests). While `talk.open` the main loop skips the
clock, the director, the area's update and every tick but the sound, calls `talk.frame(dt)` (the view comes
round; `npc.talkTick` turns them to you, keeps their animation going and moves their mouth), and draws the
frame. Keys go to `talk.key` first. The mouse is freed for the panel and taken back on closing (`lockMouse`);
the `pointerlockchange` handler does not open the menu while a conversation, the Assignments page or the
reader is open.

**Sheets and slips** (`src/quests.js`). `quests.start(id, facts)`, `fact(id, fact, n)`, `end(id, ending, n)`;
state in `memory.quests`. `slip(kind, blanks)` queues a notice; `tick()` shows them one at a time at the top
right. `standing.move` tells through `quests.standing(group, up)`; `witness` tells a seen crime through
`slip('crime')` before standing moves, so the standing slip follows it.

**The quest** (`src/pamphlets.js`). Its state is `memory.pq`. The stack, the box and Faye's card are three
plain meshes at her table, shown by the hour and the state (`show()`); the box as a thing you carry is the item
`pamphlet_box`, which the place keeps like any dropped thing, and `tick()` follows it (pack, loose, burned in
a fire, sunk in the sea). `taking()` asks who can see you as it leaves the table. `finish(ending)` pays, moves
standing, notes what each of them makes of it (`witness.like`, `witness.note`), closes the sheet and calls
`vary`. `variants()` is the list of changed steps for `director.vary`, to which `main.js` adds what a death
changes (`habits()`).

**Mouths.** `addHeadMorphs` (`src/assets.js`) adds `open` after the six face shapes; `MOUTH.index` is 6. A
head's `morphTargetInfluences` is the six of its look and one for the mouth. `npc.say(seconds)` starts it
moving; `mouthTick` runs with the animation, so someone off screen costs nothing.

### The handbook, the play screen and places (D-097)

**The handbook** (`src/handbook.js`) is the element `#menu`: a rail of seven tabs and one section for each page
(`data-page`), plus the cover. `book.show(tab)` opens it or turns to a page, `book.hide()` shuts it, `book.is(tab)`
asks; `hud.menu(on)` and `hud.menuOpen()` are the book at Settings and pause, and open at all. Each page is drawn
by its owner, given to `makeHandbook` as `{ render, enter, leave }`: `pack.renderPack`, `pack.renderYou`,
`pack.renderStanding`, `quests.render`, `drawMap` (main.js), `saveScreen.render`, `fillMenu`. `pack.open`,
`quests.open` and `saveScreen.open` are true when the book is open at their page. While `book.open` (or the reader
is up) the main loop treats the game as paused: the same `still` that a conversation sets, and the player is not
updated at all.

**The ring** (`src/menunav.js`): `nav.enter(root)` gives it a menu, `nav.key(e)` takes the arrow keys and Enter,
`nav.stick(x, y, dt)` the left stick, `nav.put(el)` follows the mouse. In main.js, `ring(root)` enters a menu the
first time a key reaches it, and the stick enters `menuRoot()` itself (D-106). A controller's buttons become keys
(`PAD_MENU`) whenever `inMenu()`. Since D-106: left and right keep to the row; a slider or list pushed past its end
moves on; coming into a `data-navhome` group (the handbook's tabs) lands on its `.on` one; past the last thing a
page scrolls on, and `nav.scrollStick` scrolls with the right stick; `nav.audit(root)` walks a menu as a controller
does (tools/controller-check.js holds every menu to it); `nav.onText(el)` opens the on-screen keyboard
(`src/padkeys.js`) for a name box chosen with a controller.

**Controller or keys** (`src/gamepad.js`, D-106): `input.pad` is true while a controller is in use (connected, or a
button or stick used) and false once a real key, click or mouse move is; `useController(on)` sets it and the body's
`pad` class. `hud.prompt` gives `<kbd>` keys as Xbox buttons (`padMarkup`, `PAD_NAMES`) while it is true; markup with
`keysonly` and `padonly` classes shows one or the other. When a screen shuts (`inMenu() || talk.open` turns false)
the main loop calls `player.spend()`: the jump button still held from shutting it does nothing until let go.

**Shelf goods** (D-108, `src/area.js`): `place()` takes anything marked `userData.shelfGood` off its model into
`area.goods` ({ id, kind, look, m, c, r, out, awake }); `_buildGoods()` draws each look as one InstancedMesh.
`wakeGood(g, vel)` turns one into a loose thing (refused when `full`); `goodAlong` (shots), `pokeGood` (fists and
shoves) and `goodsTick` (fast loose things) wake them; `applyDynamicState` brings back the woken and the broken.
A model solid only where drawn is placed with `collider: 'parts'` and lists its boxes in `userData.solids`.

**Landing** (D-108): `area.landAt(x, y, z)` gives { y, wet } for something falling there: the ground up to 8 m down,
or the water's surface. `gore.land` and `shards.land` use it; what lands wet goes into the water.

**Quest timer** (D-108, `src/questtimer.js`): `timer.start/fact/end` from the quests' `onStart/onFact/onEnd`,
`timer.skipped(minutes)` from `passTime`, `timer.tick(ms, playing)` each frame; `rows()`, `overlay()`, `log()`.

**Menu art** (D-106): Matt's pictures, cut into `public/assets/ui/` (docs/ASSETS.md), are named in the page's styles
as `--art-cover`, `--art-plain`, `--art-fancy`, `--art-tabs`, `--art-you`, `--art-stamps`, `--art-betty`, set by
`src/handbook.js` from the game's own address. `seal(name)` and `betty(pose)` there give the markup for a stamp or
a pose; they are page pictures, so they add nothing to what the graphics chip draws.

**Places** (`src/places.js`): `TOWN_PLACES` (in `src/areas/town.js`) gives each place a mark `at` and how it is
found (`rect`, `r` or `inside` a building); `places.tick` finds them, `places.name(id)` puts a name on the map
without the player having been there (an assignment's `places` and `factPlaces` in `src/data/quests.json`).
`questMarks()` in main.js says where open assignments point, as `{ area, at }`; `markHere` turns one into a point
in the loaded place for the compass (the door on the way, if it is elsewhere) and `markOnMap` into a point on the
town's map.

**The map** (`src/visitormap.js`): `drawVisitorMap(canvas, { map: TOWN_MAP, places, here, facing, marks, words, px })`
draws everything from `TOWN_MAP`; `LABELS` in that file says where each name is printed.

**The play screen** (`src/hud.js`): `hud.compass(facing, pos, places, quests)`, `hud.vitals(sheet, busy)`,
`hud.prompt(html)` (the pointing line), `hud.setStats(mode)`. `COMPASS.north` is the one place north is defined.

**Scenes** (`src/pamphlets.js` `sceneWatch`, `sceneTick`; `SCENES` for the distances and hours): a scene is started
when its people are where the script has them and the player is near, and says one line at a time through
`line(npc, text)` (main.js `sceneLine`).

### Music (D-089)

`src/music.js`. `musicFor(S)` is a pure rule from the hour, the place and whether someone is fighting you to the
pieces that suit; `musicTick(dt, S)` is called once a frame from `main.js` and does the rest: a wait, a piece, a
gap, another; a fight's piece taking over and going; each piece's volume eased toward what is wanted of it. A
piece is an `<audio>` element made the first time it is wanted and streamed by the browser. `PIECES` is every
piece the game can play; the menu's "Music and credits" is drawn from it and from `creditLines()`, and a test
fails if a piece has no file, button or credit. The setting is `settings.music` (`on`, `quiet`, `off`); music is
off with the sound off, in the benchmark and in the sound test room.

### Blood (D-081, D-086)

`src/gore.js` owns all of it and knows nothing of the game: `main.js` gives it the ground (`gore.ground`), the
still world (`gore.wall`) and a way to be heard (`gore.heard`), and calls it from `wound(who, res, by)`, which is
`area.onWound`. Drops are one instanced shape; marks are one instanced plane with four drawn shapes on one sheet
(a per-mark `cell` picks the shape in the shader), on the ground or standing on a wall; marks on a body are small
planes on the nearest bone, placed by a line through the body's posed shape (`THREE.Raycaster` on the skinned
mesh, once a wound). A severed part is cut from the body's own triangles and becomes a loose thing; both raw ends
are one pre-made shape. What pumps or drips is a short list of emitters walked each frame. A dead body has no
collider, so `Area.corpseAt` tries a round against its bones; `NPC.maim` and `NPC.bleedTick` are the living who
have lost a limb.

## Making characters

See docs/ART.md for the step-by-step. In short: a shape from an image-to-3D tool, cut to about 6,000
triangles, is painted with the character's front and back Gemini pictures by projecting each triangle from
the side it faces, and given a 25-bone skeleton with Quaternius names (pelvis, spine_01..03, neck_01, Head,
clavicle, upperarm, lowerarm, hand, thigh, calf, foot, ball). Joint positions come from the picture's outline
(shoulders, elbows, wrists, fingertips, trunk and leg centres) and the shape's thickness; skin weights come
from each vertex's distance to the bones. Bind rotations are identity, so only positions matter. The body's
own head is cut off as a separate mesh, and the hole it leaves becomes a collar closing in to a neck-sized ring.

Every body is bound in the fisherman's rest pose: each bone's bind rotation turns the fisherman's bone direction
(`tools/skeleton_reference.json`) into this body's, so with the bones unrotated every body stands like him. The
animation clips are converted once, on his skeleton, so this is what lets one set of clips play on bodies whose
arms hang at different angles.

Women are built on the same skeleton at the men's size and shown at 1.68 / 1.80 (`SET_SCALE` in `assets.js`), so
one set of clips serves everyone; seats and beds scale their offsets by the person's scale.

Outfits made without a head ("headless", from a Gemini lineup) are scaled to a given collar height, get their
arms from the 3D shape (sleeves hide the gap between arm and coat in the picture), and take every head from the
library. Below where each arm leaves the body, only the arm's own piece follows the arm bones, so a coat beside a
hanging hand does not swing out with it.

Every body's trunk (pelvis, spine, neck, collarbones) is bound exactly as it was drawn; only the arms and legs are
turned to the fisherman's directions (D-064: turning the trunk too pitched chests and necks by tens of degrees).
`tools/convert-animations.mjs` leaves the same seven bones uncorrected, so a clip turns each trunk by what the
library's own figure turns.

An outfit's `art/characters/<name>/fit.json` (optional) tells the fitter what each arm of the shape ends in when
it isn't a hand ("cuff", "elbow", "mirror"), whether the forearms are drawn against the coat ("part_sleeves"), and
what to add: `tools/graft_arms.py` takes a hand, a forearm or a whole sleeve from another outfit, or from the
outfit's own other arm mirrored, sets it on the arm's joint and makes it part of the outfit's one shape and one
texture (its picture goes into a free place in the atlas, listed in `keep.json` so colour versions leave it alone).
`sh tools/make-all-characters.sh` rebuilds every headless outfit, donors first, with each one's collar height.
Builds are repeatable: an unchanged outfit comes out byte for byte the same.

At load (`src/assets.js`): openings in each outfit are closed (`src/meshfix.js`, per limb where a sleeve was parted
from a coat); a person's build is one size per bone (`applyBuild`: child joints move, the bone's own skin is
scaled, nothing shears); each head is sized by its own marks (`HEAD_MARKS`, eye to chin the same on all) and
measured (`headFit`), each body measured (`bodyFit`), and add-ons are built from those measurements
(`makeAddon` in `src/people.js`, one mesh per material). `townsfolkClips` makes the relaxed stand and the upright
versions of the talking and carrying clips from the library's. Each head's skin colour is measured off its cheeks
(`headSkin`), and outfits with bare hands or forearms (`skin.json` and masks from `tools/skin_mask.py`) get a
per-person material that colours that skin to match.

The player's look is `save.look` (made by the character creator, `src/creator.js`, from the lists in `CREATOR` in
`src/assets.js`). Since D-130 it is a look on the base people: `base: true`, set, top, bottom, hairStyle, hair (its colour),
beard, skin (an index into `SKINS`), scars (`{ cheek: 'l' }`), marks (`{ armL: 'anchor' }`), six face shapes, build and height.
`toBase` moves an older look (an outfit with a head on it) over when a save is read; the townsfolk still wear those.

**Jonah and Wren (`src/base.js`, D-130).** `base/jonah.glb` and `wren.glb` hold a body in underclothes, every top, every pair of
trousers (with their boots), every haircut and beard, and the head, all on the game's one skeleton, so every clip fits. Each
garment says which triangles of the body it covers, and each haircut which of the head (`extras.hide`, a bit a triangle).
`dressed(name, top, bottom)` joins what shows into one shape (kept, and shared by everybody dressed so), `headed(name, hair,
beard)` does the same for the head: **two draws a person, whatever they wear.** `bodyMaterial(look)` and `headPaint(look)` paint
one picture each on the graphics card from the files on disk: skin in its shade, marks on it, trousers over it, and the top on a
half of the picture to itself (its edge lies on skin, which would show the sweater's colour there); the face with its shade,
eyebrows, stubble, scars and neck marks, and beside it the hair and the beard in their dye. Those who look alike share a picture;
the last of them to go takes it away (`dispose` on the material). `painted()` settles when nothing is waiting to be painted. A
lost graphics context paints them again. The files are made by `tools/people` (its README).

The player's own arms (`withoutHands` in `src/body.js`): a sleeve is known by its half of the picture and keeps its shape; its
turned-in rim (`extras.rim`) goes in to the wrist, and a bare forearm narrows into the jointed hand. A hand's tattoo or scar is a
picture of its own on the jointed hand (`handMark`).

The player's own body (`src/body.js`, D-066) is a whole person made from that look by `makePerson`, added to the
scene (not to a place, so it goes with you through doors) and updated after the player each frame. The camera is
at its eyes: `PlayerBody.eyeHeight` is measured off the made body and given to `Player.setEyeHeight`, so the solid
body (a 1.8 m capsule, `PLAYER` in `src/config.js`) and the view agree with the look. Legs and trunk are a blend
of five clips by speed; the body is placed by its Head joint each frame, a set distance behind the camera that
grows as you look down (`BACK`). Each arm has a goal or none (`armGoals`): none leaves it to the clip; a goal is a
hand position, a finger direction and a palm direction in the world, and `solveArm` reaches for it (two bones,
the shoulder coming forward up to `SHRUG` when it is too far) and blends in by a weight. The player tells the body
what it does through `player.onAct(kind, arg)` ('throw', 'shove', 'reach'); carrying, vaulting, hauling out, ladders (each hand on a rung of
the ladder itself: `CLIMB_HANDS`, and the body facing the ladder whichever way you look), swimming
(`player.stroke`, 0 to 1) and sitting (`player.sitting`) are read from the player's state. The head and anything
on the Head joint are swapped to a material that writes no colour, so they cast a shadow without being drawn; a
test's fixed view (`__wl.view`) shows the head. `PlayerBody.hands(camera)` says where the hands are on the screen
(tests), and `freeze(t)` holds a short action still for a picture.

The player's hands are not the outfit's (D-067). `withoutHands` in `src/body.js` copies the body's shape and draws
the outfit's own fused hands in to the wrist; `makeHand` (`src/hands.js`) makes a jointed hand from
`public/assets/characters/hand.glb`, whose wrist joint is hung on the body's hand bone and whose `forearm` joint on
the forearm bone, turned and sized from `hands.json` (`outfits.<name>`: the hand's `y` and `z` axes per side, `scale`,
`mode`, `glove` colours; written by `tools/hand_fit.py`). The hand's own space is +Y along the fingers, +X the
thumb's side, +Z the palm; `hands.json`'s `hand.axes` gives each joint's bending axis. `HAND_POSES` are the poses;
an arm's goal names one (`hand:`), or gives a pose of its own (the grip sized to what is held), and `palmOn` turns
"the middle of the palm here, fingers this way, palm facing that way" into the wrist's place. The preview page
shows the hand alone: `preview.html?model=hand&poses=flat,fist&rod=0,0.02&mode=glove`.

Fighting (`src/combat.js`, D-070). A fighter is anything with a `sheet` (a `Character`), `fightPos(out)` (the
middle of its body), `fightRadius`, and `onStruck(result, by)`: the player (`player.js`), a person (`npc.js`) and a
creature (`creature.js`). `strike(attacker, target, attack)` is the only place health is taken in a fight; it
returns `{ hit, damage, limb, down }` and the target's `onStruck` decides what they do about it. `inReach` is the
one test of distance (along the ground, surface to surface). The player's punch (`Player.punch`, fists up and a
click) lands `ATTACKS.punch.windup` seconds later on whoever `targetAlong` finds on the line of sight within
reach; a person's and a creature's blows land the same way from their own clips. `area.fighters()` lists everyone
but the player; `area.hero` is the player. A creature's body is behind `play(name)` and `update(dt)` with the
logical moves `idle walk run alert growl sniff howl bite die`; `public/assets/creatures/creatures.json` maps them
to the clips in the animal's file, and a kind with no file there gets the stand-in of blocks.
`tools/fight-check.js` plays a whole fight out in the page with fixed dice (the smoke test runs it; so does
`node tools/view-shots.mjs <dir> '{"evalFile":"tools/fight-check.js","shots":[]}'`).

Heads for the head library are fitted by `tools/fit_head.py`: it finds the neck on true cross-sections of the
shape, scales the head so neck-to-crown is 23 cm, puts the middle of the neck 3.8 cm above the Head bone, trims
the shoulders with a cut sloped like the body's, and paints the head from its picture. Every head therefore
shares one frame on the Head bone, and the shape tweaks in `assets.js` use that frame. The Python tools need
`pip install numpy opencv-python-headless scipy`.

A head's picture (D-090) is five views: the front and the back side by side (512 wide each), and under them, in a
band that begins just below the lowest row the head is drawn from, the +x side, the -x side and the crown at half
scale. It stays 1024 wide (the cost limit) and is 100 to 350 rows taller than the pictures it is made from. Each triangle is drawn from the view that sees
it best: front or back by the way it faces; the side views if it is edge-on to both, faces sideways and is on the
outer half of the head; the crown view if it is edge-on, faces up and is in the top 30% of the head. Nothing in
the game reads the layout: `hairMask` (people.js), `headSkin` and `hairReport` (assets.js) go by each point's own
place on the picture. `hairMask` draws three kinds of ground (hair's own, the face, never dyed), decides hair by
colour on each, closes small gaps, and carries the mask past the edge of each view so the seams are dyed too.
`tuckNeck` (assets.js) presses the fisherman outfit's own bare neck down into its collar when it loads (`neck:
true` in `OUTFITS`).

## What is solid

What is drawn and what is solid are made separately. `Area.box` makes a solid box (drawn or not); `Area.place`
puts a model in the world with `collider: [w, h, d]` (a box that size under it), `'bounds'` (its outline) or
`'none'`. A model's own solid parts go in `userData.solids = [[w, h, d, x, y, z], ...]` in the model's frame (a
porch's deck, step and posts; the pub's posts and chimney; the tidal plant's turbines), and `place` makes them solid
wherever the model is put. `soft: true` marks something you pass through in real life. `nav: false` keeps a solid
thing out of people's paths (chairs: solid to the player, but people still reach their seats).

The solid rule (docs/RULES.md) is checked by `src/solidcheck.js`, loaded only by tests (`__wl.solid()`): points
all over everything drawn that stands still; for each one at body height over a floor that a path reaches, or in a
swimmer's way in deep water, can the player's capsule be there with its middle on the point? `node
tools/solid-check.mjs [place]` prints what it finds (`PARTS=5` adds where on each thing).

## Rules that carry forward

1. **Every rule is in docs/RULES.md with how it is checked.** The plan's three standards (no clustering, every
   routine step is a visible action at a real object, quests only reference things placed in the world) and the art
   and cost rules are engine rules; a rule without a check gets one before the phase that depends on it.
2. **Content is data.** Quests, items, people, dialogue and places live in data files, not in engine code.
   (The test scene breaks this on purpose: its two places are built in code.)
3. **Saves never break.** Every save carries a version; every format change adds a migration step.
   (Lifted by Matt until phase 6 begins, D-132: an older save shows a note and a new game is started. The version is still raised.)
4. **Every third-party file has a row in docs/ASSETS.md** before it is committed.
5. **Every release is built, tested and published** with `npm run deploy`, from a committed state.
6. **The Chromebook is the judge.** Headless-browser frame rates mean nothing.

## What phase 1 should keep, and what it should throw away

Keep: the Area idea (one place, one physics world, one navigation mesh), the door transition, the
character pipeline and animation conversion, far-away people and animation LOD, the spot-claiming idea, the
save versioning, the HUD frame counter, the benchmark, the kit and materials list, the models, the tools
and the checks (lint, smoke test, audit).

Throw away or redo: places built in code (move to data files), `localStorage` saves (file export is built, D-095;
IndexedDB only if saves outgrow it), the random spot-hopping of everyone but the six (the six have schedules, D-072), kinematic
capsules per person if they prove costly on the Chromebook, and the "stand" spots.

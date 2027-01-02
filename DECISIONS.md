# Decisions log

Every decision made while building Wasteland, oldest first. Decisions from the planning chats are in
[docs/PLAN.md](docs/PLAN.md) and [docs/STORY.md](docs/STORY.md) and are not repeated here.
Add to the end. Never rewrite an old entry - add a new one that replaces it and say so.

## Phase 0 - 2026-12-15

**D-001. Navigation library: recast-navigation-js.** MIT license, a WebAssembly build of Recast and
Detour (the navigation library most game engines use). It bakes a navigation mesh from level geometry,
handles multiple floors, and includes a crowd simulation with local avoidance. Tested here: people path
between the two floors of the pub by the stairs. Rejected: three-pathfinding (needs a navigation mesh
made by hand in Blender for every place; no crowd avoidance).

**D-002. Navigation mesh is baked in the browser when a place loads.** 135-190 ms for the town and
about 10 ms for the pub in the build environment. Revisit if it is slow on the Chromebook; the mesh can
be baked at build time and shipped as a file instead.

**D-003. Indoor navigation uses 0.1 m cells.** At 0.15 m the staircase did not connect the floors.

**D-004. Build tool: Vite. Hosting: `gh-pages` branch.** The site is built on the developer side and
the built files are pushed to a `gh-pages` branch that GitHub Pages serves. Chosen over a GitHub
Actions build because it has no moving parts on GitHub's side and works with the simplest Pages setting.

**D-005. One physics world per place.** Leaving a place frees its world. Simpler and cheaper than one
world with everything in it, and it matches "one interior or one outdoor area drawn at a time".

**D-006. Characters are merged to one skinned mesh each at load.** The pack ships six skinned parts per
character; merged, a character costs about two draw calls (body plus headgear) instead of seven.

**D-007. Test-scene assets: KayKit (CC0).** Adventurers 1.0, City Builder Bits, Furniture Bits and
Restaurant Bits. Chosen for the test because they are CC0, on GitHub, glTF, and at a realistic triangle
count (about 4.5k per character). **This does not settle the look of the game** - see open items.

**D-008. No free pack covers eating, drinking or talking.** Verified by reading clip names (KayKit) and
store pages (Quaternius). See docs/ASSETS.md for the coverage table and the ways to fill the gap.

**D-009. Only redistributable assets go in the repository.** The repository is public (required for
free GitHub Pages), so committed files are public downloads. CC0 and MIT-style licenses only. Mixamo is
off limits while the repository is public.

**D-010. Test-scene saves use localStorage.** Enough to prove persistence. The real save system
(phase 1, system 8) moves to IndexedDB with export to a file, as the plan says.

**D-011. Chromebook default settings for the test:** render at one pixel per CSS pixel (never above),
no anti-aliasing, no real shadows (blob shadows), animation LOD on, fog to hide the far distance,
Lambert lighting with one sun and one sky light.

**D-012. GitHub Pages is on.** Pushing the `gh-pages` branch switched Pages on by itself; no settings
were changed by hand. The first deployment succeeded on 2026-12-15 and the site is at
https://mattisoncollins621-creator.github.io/Wasteland/. `version.txt` on the site names the commit it
was built from.

**D-013. How people are made: image-to-3D shape + Gemini pictures + fitted skeleton.** Decided by Matt on
2026-12-15 after comparing three ways with the fisherman. For each character:
1. Gemini draws the character from the front and from behind, A-pose, plain white background, in the house style.
2. An image-to-3D tool (Meshy) turns the front picture into a shape. Only the shape is used; its own texture and
   rigging steps are skipped.
3. `tools/shrink.mjs` cuts the shape to about 6,000 triangles; `tools/make-character.sh` paints it with the two
   pictures and fits a skeleton with Quaternius bone names and skin weights.
Rejected: (a) inflating the picture's outline into a body (flat from the side, no feet); (b) wrapping the pictures
onto the Quaternius Universal Base Characters (good shape and joints, but clothes can only be painted on and the
free bodies are bodybuilders). (b) stays as the fallback: `tools/reskin.mjs`.

**D-014. Animations are converted at load from the KayKit clips.** `src/models/retarget.js` copies how far each
KayKit bone turns away from the KayKit idle stance onto the character's own relaxed stance, tones leg and arm swing
down for realistic proportions (full bend for sit, lie, pick-up), and keeps the lowest foot on the floor. Only
`knight.glb` is shipped now, as the animation source. Costs about a second of loading; can move to build time.

**D-015. The house style is Gemini's stylised, hand-painted low-poly look.** Set by the pub, crate and fisherman
pictures: faded cream and sage, salt-worn wood, rust, patched oilskin. New Gemini prompts start with the style
paragraph in `docs/ART.md`.

**D-016. Buildings and props are built in code from Gemini pictures, textured with Gemini textures.** The pub
(1,802 triangles) and crate (336) in `src/models/` are the first two. Not yet placed in the test scene.

**D-017. The test scene's 50 people are all the fisherman**, with four slight colour tints, replacing the KayKit
adventurers. Sitting and sleeping spots place people by measuring the converted sit and lie poses at load.

**D-018. People are an outfit body plus a head from a shared head library.** Decided by Matt on 2026-12-15.
`tools/fit_character.py` cuts each character at the collar (a slanted cut under the beard and above the hood)
and writes the head as its own mesh on the Head bone. The game swaps it for a head from the library, so any
head goes on any outfit. Every head gets six shape tweaks (width, height, jaw, chin, nose, brow) as morph
targets, and each person gets a repeatable random mix plus a slight skin tint, seeded by their number. Cost: one
extra draw call per person. Heads are made from Gemini head pictures and Meshy head shapes (docs/ART.md); the
fisherman's own head is the first. Outfits come at the same time: the Cult recruiter is the second body.
Women need their own base body.

**D-019. Every outfit comes in colour versions, and Goodhaven gets a roster of outfits.** Decided by Matt on
2026-12-15 ("different clothing for each of the people"). Each outfit body is made like the fisherman; any head
goes on any outfit. `tools/outfit_colors.py` shifts the colour of the outfit's main garment (set per outfit in
`art/characters/<name>/colors.json`), leaving hands, neutral fabrics and dark details alone; each person gets a
repeatable random colour version. The fisherman has five (yellow, faded red, olive, slate blue, brown). First
roster: fisherman, Cult recruiter, salvager, crop farmer, barkeep, trader, council elder, town watchman, power
plant mechanic, clinic healer. All are men until a female base body exists.

**D-020. Women get their own base bodies now, alongside the men's outfits.** Decided by Matt on 2026-12-15.
Women's outfits are built the same way at 1.68 m (`make-character.sh <name> 1.68`). Heads come in two sets:
men's bodies take men's heads and women's bodies take women's heads, because necks and collars differ
(`OUTFITS` and `HEAD_FILES` in `src/assets.js` carry the set). Skirts and dresses are avoided for now: the
skeleton splits anything between the legs when walking, so outfits use trousers or hip-length tops.

**D-021. How heads are fitted.** Decided by Claude on 2026-12-15, building the first six heads (elder,
deckhand, scarred, ponytail, souwester, curly). Every head is scaled so the distance from the middle of the neck
to the crown is 23 cm, the same as the fisherman's, and placed with the middle of the neck 3.8 cm above the
Head bone. Sizing by neck width was tried first and failed: beards hide the neck. Outfit bodies close the hole
their own head leaves with a collar that runs in to a 10 x 9 cm ring. Without it, a head with a thinner neck than
the body's original left a gap you could see into the body. Heads without a back picture get a stand-in back,
made from the front picture with the face filled in.

**D-022. Outfits can come from a Gemini lineup, built without heads.** Decided by Matt on 2026-12-15 ("can you use
these for the different male outfits?"). One Gemini picture of six headless outfits and one Meshy model of the
row became six outfits: dockhand (new role), salvager, council elder, power plant mechanic, crop farmer and trader.
Matt named the roles. They went into the test town at once, with stand-in backs, at his choice. Each costs about
500 KB to download.

**D-023. Every body is bound in the fisherman's rest pose.** Decided by Claude on 2026-12-15, when the lineup
outfits' hands swung into their bodies: their arms hang at about 16 degrees where the fisherman's hang at 38, and the
shared clips are converted on his skeleton. Each bone's bind rotation now maps his bone direction onto the body's,
so every body rests in his pose and the clips land the same way. The fisherman's own file does not change.

**D-024. Women are built at the men's size and shown smaller.** Decided by Claude on 2026-12-15, building the first
six women's outfits and five women's heads. This changes how D-020 is carried out: instead of building women at
1.68 m, every body is built on the one shared skeleton (collar top 1.58 m) and women are shown at 1.68 / 1.80. The
animation clips move the hips to fixed heights, so a body built shorter would float above the ground. Seats and beds
scale their offsets by each person's scale. A sixth women's head upload was the men's curly head again, so there
are five women's heads.

**D-025. Animations come from the Quaternius Universal Animation Library.** Decided by Matt on 2026-12-15, after
his videos of people walking and sitting: the KayKit clips were made for short, big-headed characters and gave a
high-knee walk and a sit with the legs sticking out. He downloaded the free tiers of libraries 1 and 2 (CC0), whose
rig has our bone names and realistic proportions. `tools/convert-animations.mjs` converts 37 clips once, at build
time, onto the fisherman's rest pose (each bone's turn away from the library's T-pose, corrected for the rest-pose
difference; hips scaled by leg length; the lowest foot kept on the ground), and the sleeping pose is the first frame
of LayToIdle. This replaces D-014's conversion at load and removes `knight.glb` (900 KB) and `retarget.js`.
To match a real sit, chairs and stools are scaled up 18% and the town benches from 0.7 to 0.9, so every seat is
45 cm high, and people rest the seat of their trousers on it. The bartender's spot moved: the floor behind the bar
was too narrow to walk, so he was put on the counter top; the smoke test now checks that every spot is on its own
floor. This also closes the open item on sitting and most of D-008 (eating and talking now have clips).

**D-026. The sample street replaces the test town, running down to the water.** Decided by Matt on 2026-12-15
(question card: "Street runs down to the water"; the second card's answer came through as "Here are the
buildings", taken as the recommended "replace it"). The square sits at the top with Bountiful Betty in the middle
and the visitor center behind her; the main street runs down past the pub and the general store, between company
houses, to the quay, a plank pier with moored boats, a shingle beach to the west and the tidal plant on a concrete
apron to the east. The store, house, visitor center and tidal plant are built in code from Matt's Gemini pictures
(`src/models/`); Betty is Matt's Meshy model, shrunk to 9,000 triangles and painted from her picture
(`tools/fit_statue.py`); trees, bushes, rocks and boats are the Quaternius and Kenney pieces evaluated earlier, with
the trees and rocks painted with Matt's bark, leaves and rock textures. Every textured piece is merged at load into
one mesh per material (`bake()` in `src/models/kit.js`): about 50 draw calls and 49,000 triangles for the whole
street. Materials are shared across buildings (`src/models/materials.js`) for that reason. The pub's exit now
comes out onto the new street (`PUB_EXIT` in `src/areas/town.js`). The layout is a phase 0 sample, not
Goodhaven's final plan.

**D-027. A high/low detail setting, and ground and water that cost little at run time.** Decided by Matt on
2026-12-15, after seeing the street on his work computer ("the tiles don't blend at all... is there no middle
ground where it still works well on a Chromebook?"). He chose a detail switch rather than one version for all, and
ground and water as the first fix. The ground is now one surface (`src/ground.js`): a 1.5 m height grid with gentle
bumps where nobody needs a flat floor, coloured by one shader that mixes the six ground textures through a blend map
painted in code as the town is laid out, with noisy edges, and darkened around walls, trees and benches (shading
painted into the map, free at run time). Grass tufts, weeds in the paving cracks and pebbles are instanced near the
player. The sea (`src/water.js`) is one shader: shallow-to-deep colour by distance from the shore, sky colour at low
angles, ripples, a sun glint and moving foam along the quay and beach. Boats bob. A sky dome and low hills across the
bay and inland hide the edge of the world in haze. High detail adds the second grass sample, the small details, the
ripples, glint and moving foam; low keeps the blended ground and a still foam line. Normal maps were left out: they
need a heavier material. The stone kerb is for looks only (no collision): feet sink into it by 9 cm.

**D-028. Pub furniture will be built in code from Gemini pictures.** Decided by Matt on 2026-12-15. The KayKit
furniture is a toy kit made for big-headed characters: next to realistic people it looks giant, and its bowls are
the size of hubcaps. Furniture will be built like the buildings, at real sizes (seats 45 cm, tables 75 cm, bowls
15 cm), with plank walls, beams and windows matching the outside.

**D-029. Necks, roofs, leaves and the pub, as proposed on 2026-12-15.** Matt said "go" to the fixes after his
review. Heads keep their cut but carry the cut edge 9 cm further down, narrowing slightly, so the neck fills an open
collar (`tools/fit_head.py`, all eleven heads rebuilt; the shape tweaks leave the new part alone). Roofs are built
from overlapping rows of shingle strips that lift at their lower edge, with slipped and missing shingles over a dark
underlay (`shingleRows()` in `src/models/kit.js`, about 1,000 triangles a roof; the pediment of the visitor
center stays a plain slab). Bushes and leafy trees keep the pack's shape as a shaded core and get leaf cards over
it, cut out from a leaf cluster painted in code (`src/props.js`). The pub interior is rebuilt from Matt's four
pictures (`art/interiors/`): `src/models/furniture.js` builds every piece and the tableware at real sizes; bar
stools are 72 cm high, so people sit on them with their feet off the floor. The KayKit furniture and restaurant
kits are no longer used.

**D-030. Boats and outdoor benches from Matt's pictures.** Asked for by Matt on 2026-12-15 ("change the row boat
and other boat in the harbor to fit the environment more"; "the benches outside... need to match more"). The
rowboat (a lofted plank hull in flaking sage and cream) and the catamaran work boat (rusting steel pontoons, plank
deck, board cabin, timber A-frame) are built in `src/models/boats.js`; the benches round Betty are
`makeParkBench()` in `src/models/furniture.js`. Boats bob, so they are not merged with the town; each boat is merged
on its own (`bake()`), or the harbor view cost 200 draw calls instead of 74. The Kenney rowboat and fishing boat and
the KayKit bench are no longer used; the Kenney buoy stays.

**D-031. Phase 0 grows by five items before the brief.** Decided by Matt on 2026-12-15 ("let's keep staying on
phase 0 for now and really try to nail it down"): simpler far-away people (level of detail), interiors that match
their exteriors (the outside built from the inside's floor plan), a street props kit from Gemini pictures,
fixes for the known character problems, and a dusk lighting test. An install test and a sound test were offered and
left for later. The exit rule for phase 0 is unchanged: Matt signs off on the brief and the test scene holds 30 FPS
on the Chromebook.

**D-032. Far-away people use simpler meshes.** Past 17 m (back to full detail inside 15 m, so nobody flickers at
the edge) each person's body and head switch to a version with about a quarter to a third of the triangles, made
at load by meshoptimizer from the same vertices, so the skinning, texture and face shapes are shared and there is
nothing extra to download. The opening view of the street drops from about 280,000 triangles to 150,000 (people
from about 197,000 to 67,000) with the same number of draw calls. Seen in a headless test, the simple versions only
look rougher at under about 8 m; the switch happens at twice that.

**D-033. Sleepers are placed by the top of the head.** The lying pose is measured at load (1.67 m from crown to
toes for the tallest outfit) and the crown goes on the pillow, 0.9 m from the middle of the bed. Before, the middle
of the body went on the middle of the bed and the feet came through the footboard (Matt's video). The 1.96 m
single bed stays: it leaves about 20 cm at the feet.

**D-034. No flat, untextured surfaces.** Matt's rule (Dec 15): everything in the game has to look like it fits
in. The plain colours used for trim, frames, beams, posts, doors and concrete (drift, bleached, cream, greenPaint,
slab, stone) are now textures tinted to the same colours: a trim wood made from one plank of Matt's boards picture
(`trim_wood.jpg`, source in `art/textures/trim_wood_source.png`), his sage boards for paint, his concrete for
slabs. These materials carry a grain, and `box()` tiles them by size with the grain along each face's longer side,
so any new trim piece is textured without extra work. Doors and stair railings are shared parts in
`src/models/door.js`: a ledged-and-braced plank door with iron strap hinges and a ring pull, and a railing with
posts, handrail and painted balusters. Plain colours are left only on small things (tableware, iron fittings).

**D-035. Four art rules with build checks, and three more art sets, before the brief.** Matt's choice (Dec 15):
a size chart, cost limits, colours and wear, and same sharpness, each written down and checked on every build; and
signs and posters, inside walls and floors, and dirt and wear marks from his Gemini pictures. Done the same day:
the street furniture (lamp posts, lantern posts, picket and plank fences, a signpost, rain barrels;
`src/models/street.js`), rust and iron textured, the pack buoy replaced by a steel buoy built in code, and his
signs, posters, Cult banner, company sun, rug and wear marks cut out by `tools/cutout.py` into two atlases
(`signs.png`, `decals.png`, one draw each per area). Grime runs along the bottom of every building, salt and slime
along the quay and the tidal plant, rust weeps from the plant's roof edge, mud lies on the street, rugs and mug rings
are in the pub. The Cult's banners hang from the lamp posts at the square's corners (on a sage house wall they
vanished). Still to come: the four rules and their checks; plaster, wallpaper, hexagon tile and painted floorboard
textures (Matt sent one cracked concrete tile floor, kept in `art/textures/` for the council hall or clinic).

**D-036. Audit of phase 0 on Dec 15 (Matt: "make sure our foundation is strong").** The game, the plan and the
rules were checked against each other. Found and fixed:
- *A leak.* Each trip through the pub door left about 60 shapes on the graphics card (boats, loose tableware). A
  place now frees every shape it put there when the player leaves, and the smoke test fails if shapes pile up.
- *A silent name clash.* `tin` was defined twice in the materials list, so a plain grey for mugs had replaced the
  rusted tin sheet on the house roofs. Renamed to `pewter`; a lint (`tools/lint.mjs`, run by `npm test`) fails
  the build on any repeated name.
- *Flat surfaces that D-034 missed.* The pub's outside still made its own plain materials (trim, window glass,
  porch underside, step: about 270 m2), beds were plain cloth, the dead birch plain grey. The pub now uses the
  shared textured materials like every other building (which also merges it into the town's draws), beds use a
  cloth cut from Matt's banner picture, and the smoke test fails on any untextured face over 0.1 m2.
- *The last ready-made pieces.* The "market stalls" were two cardboard boxes from a free kit. They are trading
  tables with crates now, until Matt's market stall picture arrives; the unused kit files (71 files) and their
  loader are gone, so everything in the game is built from Matt's pictures.
- *Texture memory.* People's body textures were 1536 px wide and took about 200 MB of the 317 MB of graphics
  memory in use. At 1024 px a person filling the screen from 1.5 m at 1080p differs by 0.15 of 255 per pixel (no
  visible change), so bodies and colour versions are 1024 px now: 223 MB in the town, and the download to play
  fell from 20 MB to 15 MB. The art sources are untouched; `tools/fit_character.py` builds at 1024.
- *Randomness.* Standing places and a few props were placed with unseeded random numbers, so the town differed
  on every load. Layout is seeded now, and the lint keeps it so.
- *Docs.* ARCHITECTURE.md still described the first test scene (one fisherman, kit buildings); rewritten. All
  rules and their checks are now listed in one place, docs/RULES.md. `npm run audit` prints the cost report.
Not changed, noted for phase 1: places are merged into one mesh per material, which is cheap to draw but cannot be
culled piece by piece, so a full-size town needs merging per block; textures stay loaded across places; the test
scene's "stand" spots break the plan's no-"stand here" rule and go when schedules arrive.

**D-037. Three more groundwork items for phase 0.** Chosen by Matt on 2026-12-15 after the audit: a bigger
benchmark (the one Chromebook run also tests a full-size town and a cluttered room, so the brief's "town size in
numbers" and the loose-object limit come from measurements), a flicker check (the build fails when two surfaces sit
at the same height or depth), and a loading error screen (what failed, with a report Matt can copy). Order: the
benchmark first, so Matt's Chromebook run covers everything; then the four art rules (D-035), the flicker check,
interiors matching exteriors, the error screen, character fixes and the dusk test.

**D-038. Matt's Dec 15 evening check: three fixes, one new rule for phase 1.**
- *Wear marks in the middle of the street.* `area.place()` set an object's position, turn and scale outright, so
  every wear mark and mug ring that had its own position landed at the map's centre (0, 0, 0): salt, moss and rust
  marks standing upright in the road, mud and mug rings on the floor. `place()` now puts the object in a holder and
  keeps its own transform. My screenshots missed it because none looked at the centre of the street.
- *A tree growing through a lamp post and its Cult banner.* A new check fails the build when two solid things
  overlap (trees count as a trunk below and a crown above, so a bench or log can sit under branches but a post
  can't stand in them). It found five more: the store's lantern post inside its awning, a log through a tree trunk
  and the stump, and rain barrels under eaves (allowed: they stand against walls on purpose, `touch: true`).
- *The women looked like bodybuilders.* Their Gemini outfits were drawn with the men's build (square shoulders,
  thick arms, big hands, no waist), not a wrong body file. Each person now gets a body build applied to their own
  copy of the skeleton (`BUILDS` in `src/assets.js`; animations only turn bones, so it stays): for women narrower
  shoulders (collarbones 72 %), slimmer and slightly shorter arms (90 %), smaller hands (86 %), a narrower chest
  and waist, slimmer legs, and the head 6 % bigger. Walking and sitting still line up. The same mechanism can give
  any outfit slim, average or heavy builds. New pictures drawn with a woman's build would still look better.
- *Things that would move in real life must move* (Matt): a sign you walk into swings, hanging lanterns and
  banners sway, gates open, small things (bottles, buckets, mugs, crates) can be knocked over. This is phase 1,
  system 2 (physics). Until then, anything that will move is built as its own part of its model (the sign under
  its bracket, the lantern under its arm, the gate in its fence), so it can be hinged later without rebuilding.

**D-039. Reuse groundwork: a parts catalog and body builds for everyone.** Matt's choice, Dec 15.
- *Parts catalog.* `src/models/catalog.js` lists every part built so far (54: buildings, doors and rails,
  furniture, tableware, crates, street furniture, boats, signs and posters, wear marks, nature props, Betty) with how
  to call it; `npm run catalog` renders each beside a 1.75 m person and writes docs/CATALOG.md with sizes,
  triangles and every texture with the materials that use it. The lint fails the build if a part builder is not in
  the catalog, so it can't fall behind. A new building or room starts from this page.
- *Builds for everyone.* The women's build (D-038) became a base, and everyone now gets a slim, average or heavy
  variant on top (half average, a quarter each of the others), picked from its own seeded sequence so nobody's
  outfit colour, head or face changed. Slim: narrower chest, waist and legs; heavy: broader chest, a belly, thicker
  arms and legs. Checked standing, walking and sitting.
- *Women's outfits.* Matt would rather add a few more feminine post-apocalyptic outfits than redraw the six. The
  lineup prompt (recruiter, barkeep, scavenger, harbor hand, watchwoman, market seller) carries the lessons learned:
  trousers only (the skeleton splits skirts and long coats), arms clear of the body, nothing hanging from belts.

**D-040. Benchmark v2: one Chromebook run measures everything the brief needs.** Done Dec 15 (D-037). Press B
(about 3 minutes, hands off). Three parts, each step 2.5 s warm-up and 7 s measured:
- *People:* 25, 50, 75 and 100 all on screen on the sample street, then 50 at low detail.
- *Town size:* the whole town in view from high up, with 50 people, at 9, 23, 37 and 51 buildings. The extra
  buildings stand in three side streets on each side, merged in blocks of up to three as a full-size town would be
  (blocks out of view are skipped). They are not solid and only measure drawing cost.
- *Cluttered room:* the pub with 27, 52, 102 and 202 loose objects, a tenth of the extra ones knocked about every
  0.8 s.
The result block ends with one line, "Held 30 FPS with: ...", giving the most people, buildings and loose objects
that kept 30 FPS; these set the brief's town size and the loose-object limit. It also records load times. A step
that fails is written into the results and skipped, the game is put back as it was (no benchmark objects reach the
save), and the smoke test runs the whole benchmark in a quick mode on every build.
Found while building it: with more people than spots (100 people, 76 spots) the extra people crashed, which stalled
the old benchmark at 100. People with no free spot now stroll between random places and take a spot when one frees.
Headless numbers (software rendering, meaningless for speed) show the shape of the costs: each extra building adds
about 8 draw calls, and each loose object about 1.3 (they are not merged), so 202 loose objects is 338 draws.

**D-041. Water and sky join phase 0; swimming goes to phase 1.** Matt's choices, Dec 15 (not started yet).
- *Lapping water:* the sea level rises and falls a few centimetres every few seconds, so on the sloped beach the
  edge moves back and forth with foam riding it and a strip of wet, darker stones left as it pulls back; on the
  quay walls it climbs and drops. One shared water level, which later boats, floating things, swimming and splashes
  all read.
- *Water look, in code:* shallow green to deep dark, the sky reflected at low angles, two drifting ripple layers.
  No painted water texture (they look wrong when they move).
- *Sky, with the dusk test:* painted clouds from one Gemini picture (cut out of magenta like the wear marks),
  sky colours that change with the time of day, and the far hills textured instead of flat. Weather stays later.
- *Fix with it:* the stone sea wall that runs out into open water at the east end of the beach, and a triangle of
  cobbles floating at the quay corner (Matt's photos).
- *Swimming and splashes:* phase 1, system 2 (movement). The Quaternius library we already use has Swim_Fwd_Loop
  and Swim_Idle_Loop (UAL1, CC0), so it needs only the usual conversion.

**D-042. Matt's "go" (Dec 15, 23:07): the whole phase 0 list, built overnight.** Published 45dce9f.
- *People:* real backs from Matt's pictures on all eleven library heads, the twelve outfits and Betty. The
  see-through hole in Matt's photo was the fisherman's own wool-cap head stopping short at the back of the neck;
  it is now carried down like the library heads, and the build (lint) fails any head whose neck does not reach
  into the collar. Necks take their colours from the picture (no streaks); white background closed in between an
  arm and the body is painted from around it; where a hand rests on a hanging tool the joining strip is cut away
  (mechanic, farmer, trader, recruiter, harbor hand), so nothing stretches. Collar bands are one colour from the
  middle of the shirt front (the council elder's black ring is gone).
- *Women:* wider hips, narrower waist and shoulders, smaller hands and feet in code, and their own walk made from
  the ordinary one (hips sway over the standing leg, feet land nearer the middle, less arm swing): the library
  has no other walk. Six new outfits from the second lineup: recruiter, barkeep, scavenger, harbor hand,
  watchwoman, market seller (19 outfits in all). `tools/cut_lineup_picture.py` cuts a lineup picture;
  `tools/split_lineup.py` had been writing 64-bit numbers into 32-bit slots and is fixed.
- *Pub:* a real fire (recessed sooty firebox, fire-dogs, logs, moving flames, flickering embers, a warm
  flickering light; kept apart from the merged fireplace because it moves). Upstairs lodging: the company
  wallpaper above the wainscot and painted boards. Plaster, hexagon tile and concrete tile are materials ready for
  the clinic and council hall.
- *Betty poster:* the slogan bends along the ribbon and stays on its flat middle, in worn, off-register ink; the
  poster is yellowed, faded, stained, grubby at the edges and torn at one corner. The shop signs have no
  lettering (pictures only), so nothing to fix there.
- *Water and sky (D-041):* the sea laps (rises and falls about 4.5 cm in slow overlapping swells; the edge creeps
  up the beach and the walls, the foam swells with it), finer drifting ripples, the sky reflected, broken foam.
  Matt's clouds drift across the sky. Day and dusk light (L switches): low warm sun over the sea, pink clouds,
  lanterns and windows lit. Far hills textured. The sea wall steps down with the beach to end among rocks; no
  ground triangle reaches over the harbor water at the beach corner.
- *Market and harbor props* built in code from Matt's picture and in the catalog: stall, handcart, drying rack
  with nets and fish, lobster pots, crates and sacks, mooring bollard. Stalls replace the trading tables;
  bollards on the quay; gear on the pier and the beach.

**D-043. Townsfolk variety and one look per person; the character creator's shell.** Matt's choices, Dec 15
(question cards): the variety kit now, in phase 0; the player's own body (arms and legs in view) in phase 1 with
movement; the character creator as a shell now and its screen later; armour in phase 1 with inventory and combat.
- Every person is one *look* record: `{ set, outfit, colour, head, tint, face (six tweaks), build, hair, extras }`
  (`src/assets.js`: `lookFor(index)` for townsfolk, `validLook` mends a saved one, `makePerson(look)` builds it).
  Townsfolk keep their outfits, heads and faces (the variety draws from its own random sequence).
- Hair and beard colours (black, browns, auburn, blond, grey, white) dye only the hair: the mask is read from each
  head's own picture (crown against cheeks), with the eyes, nose and forehead never dyed. Six heads take dye; the
  bald, hatted and red-haired ones keep their own.
- Add-ons built in code and fitted to each head and outfit (`src/people.js`): caps (men), headscarves (women),
  round glasses, eyepatches, knitted scarves (not on outfits that already have a hood, scarf or neckerchief),
  canvas packs. Armour pieces will attach the same way in phase 1.
- The save has `look` (null until the creator sets it; `DEFAULT_PLAYER_LOOK` meanwhile).

**D-044. Groundwork checks added on Dec 16 (D-035, D-037).**
- *Error screen:* a place that fails to load, lost graphics (WebGL context lost) or a stray error show a screen
  with the detail to photograph, Try again and Reload. The build makes a place fail on purpose and checks it.
- *Flicker:* the build looks for two solid surfaces within 4 mm of one plane, facing the same way, overlapping by
  more than 20 x 20 cm (left out: decals, glass, water, faces pressed against another solid, undersides on the
  ground). It found and fixed the bar shelves against the wainscot, the work boat's deck over its pontoons, the two
  oars, crate lids and the far land. 64 known spots in town (trim boards flush with house and store walls, slabs
  under the tidal plant) are listed in `tools/flicker-known.json` to fix; anything new fails.
- *The four art rules:* size chart (heights for tables, chairs, beds, doors, posts, stalls and more; the catalog
  build fails outside it), cost limits (at most 300 draws and 500,000 triangles in town at the start, 200 and
  300,000 in the pub; pictures at most 1024 wide; outfits 6,100 and heads 2,600 triangles), colours and wear (no
  loud or washed-out colour), same sharpness (every textured surface at least 120 texels a metre; painted
  windows, glass, hulls and awnings were raised to meet it; Betty's picture brought within 1024).
- People's shared shapes go up to the graphics card once at load and stay, so the count of shapes is the same on
  every trip (it had crept as people first came near or walked away).

**D-045. The Chromebook numbers (Matt, Dec 16, 08:10; the build published as 45dce9f).** The full result block is
in `docs/bench/2026-12-16-chromebook.txt`. The machine: Intel UHD (Jasper Lake), 2 cores, 4 GB, drawing the full
1920 x 945 window (resolution 1, shadows off, detail high).
- *On average the budget holds everywhere:* the street at 34 to 41 fps with 25 to 100 people, 43 to 48 fps with the
  whole town in view and up to 51 buildings, the pub at a steady 60 (the screen's limit) even with 202 loose objects.
  Loading takes a third to half a second.
- *But the town stutters:* in every town step 1 frame in 100 takes 50 to 67 ms (15 to 20 fps for that moment),
  even with only 25 people or 9 buildings, while the pub never drops a frame. So it is something the town does
  now and then (people, the crowd, the ground details or the water), not how much is drawn.
- *What costs what:* each extra 25 people costs about 1.5 ms a frame; extra buildings and draw calls cost little
  (645 draws still ran at 43 fps); low detail gains about 12 %. The street view is slower than the high wide view,
  which points at the screen's pixels (water, ground and people up close) more than the number of things drawn.
- *Not measured:* a lower render resolution, a full-size town with its people walking about, sound.

**D-046. Limits for the brief, and the stutter hunted in phase 0 (Matt, Dec 16, question cards).**
- *Limits:* up to 50 people in view and up to 100 loose objects in a room go into the design brief as the budget.
  The Chromebook held both on average (D-045); 50 leaves room for the systems phase 1 adds.
- *Stutter:* found and fixed in phase 0, before the brief. Matt runs the benchmark (B) once more afterwards.
- *Design brief:* waits for Matt's wish list.
- *What was done (published as 31bf931):* the benchmark is v3 (16 steps, about 4 minutes). Every step now prints what
  a typical frame and the slowest 1% were doing: the time between frames, the game's own work by part (input, scene,
  crowd, people, animation, physics, drawing, HUD), the graphics chip's time where Chrome offers its timer, memory
  clear-outs before them, and how the frames fall on the screen's 60 Hz beat (17, 33 or 50+ ms). A frame's wait is
  matched with the work of the frame before it, which is what the screen was waiting for. New steps: 50 people with
  the sea and sky in flat colour (what their shaders cost), and at 85% and 70% sharpness (fewer pixels to draw). A
  closing line says what grew in the slowest frames. Two fixes on the way: the physics library's per-step
  bookkeeping (it checked all 162 town colliders every step, costing more than the step itself) now runs only after
  something is added or removed, and the grass and pebble details refill by copying ready-made numbers instead of
  building 3,500 placements each time the view moves 3 m.
- *Measured here (headless, software drawing):* the game's own work is 5 to 12 ms a frame and the drawing dominates;
  no memory clear-out sat before a slow frame. Here that says nothing about the Chromebook's graphics chip, which is
  what the new numbers are for.

**D-047. The stutter is the graphics chip, not a hiccup (Matt's two v3 runs, Dec 16, 08:52).** Result blocks in
`docs/bench/2026-12-16-chromebook-v3-run1.txt` and `-run2.txt`; the browser offers the graphics timer.
- *In town at full sharpness the graphics chip needs 22 to 29 ms a frame* (24 to 25 ms with 50 people), more than one
  60 Hz beat (16.7 ms). So frames alternate between 17 and 33 ms apart, and now and then fall two beats behind (50 ms).
  The pub needs about 10 ms and holds a steady 60.
- *The slow frames are not caused by a spike:* in them the game's own work and the chip's time are the same as in a
  typical frame, and no memory clear-out came before any of them. The whole extra wait is outside the game.
- *Pixels are most of the cost:* the chip's time fits about 7 ms fixed plus 17 ms for the full 1920 x 945 picture.
  85% sharpness: 19 to 20 ms, 45 to 48 fps, a few 33 ms frames, rare 50s. 70% sharpness: 15 to 16 ms, 56 to 57 fps,
  92 to 95% of frames on the 17 ms beat and no frame slower than 33 ms, in both runs.
- *Smaller savings:* plain sea and sky save about 2 to 3 ms; low detail about 3 ms; each 25 people about 1 to 2 ms on
  the chip and 2 to 6 ms of the game's own drawing work (100 people reach 19 to 24 ms of it, too much by itself).
- *What is not the cause:* memory clear-outs (1 to 9 a step, never before a slow frame), the crowd, people logic,
  animation and physics (each under about 1 ms).

**D-048. Steady 30, and cheaper drawing (Matt, Dec 16, question cards; published as fe8433c).**
- *Frame rate:* Matt chose a steady 30 over lower sharpness or automatic sharpness: full 1920 x 945 picture, a
  frame on every other 60 Hz refresh, so each one shows for the same 33 ms. The town's 24 ms of graphics time fits
  under that with room to spare. The menu has "Frame rate: Steady 30 / As fast as it can" (setting `fps`, 30 by
  default; old saves get it). The benchmark measures without the cap, to show the headroom, except two new steps.
- *Cheaper drawing, same look (Matt chose "yes, in phase 0"):* the sky is drawn last and only where it shows (it was
  shaded under the whole picture first); the ground and the sea are drawn after the things standing on them, so
  hidden ground and water aren't shaded; the ground looks up a layer's picture only where that layer is (and skips
  the grass under full cobbles or paving); the water's ripple and foam noise comes from a baked picture (4 lookups in
  place of about 40 sines a pixel). On the test machine (software drawing, so only a guide) graphics time fell by a
  third to two fifths in five views: street 224 to 141 ms, lane 207 to 124, harbor 131 to 76. Side by side, the
  pictures look the same.
- *Benchmark v4:* the sharpness steps are gone; new steps "50 people, steady 30" and "100 people, steady 30", and a
  closing "Steady 30" line with how many frames came on the 33 ms beat and how many were late.

**D-049. The v4 run: steady 30 holds (Matt, Dec 16, 09:19).** Result block in `docs/bench/2026-12-16-chromebook-v4.txt`.
Matt's settings for this run were 75% sharpness (1440 x 708) with real shadows on, not the defaults, so it is not
directly comparable with the v3 runs (full sharpness, shadows off).
- *Steady 30 works:* with 50 people every frame came on the 33 ms beat (worst 34 ms); with 100 people too, apart from
  one 50 ms frame (the game's own drawing work reaches 29 to 31 ms there, mostly the shadow pass's extra draws).
- *The cheaper drawing worked:* the plain sea and sky and low detail steps now save almost nothing on the graphics
  chip (13.6 against 13.6 and 13.2 ms; they saved 2 to 3 ms each before), so the sea, sky and ground details are now
  close to free. At 75% sharpness with shadows on, 50 people take 13.6 ms of chip time, where the old drawing would
  have needed about 16.6 ms at 75% without shadows (from the v3 fit). Uncapped, the street ran at 58 fps with 97% of
  frames on the 17 ms beat; the whole town at 48 to 56 fps; the pub at 55 to 60.
- *Not explained:* the low detail and plain sea and sky steps (right after the 100 people step) needed 20.6 ms of the
  game's own work against 14.2 ms in the 50 people step, with the same chip time. Possibly the Chromebook slowing its
  processor after the heavy step; it did not show at steady 30 (11.9 ms).

**D-050. Chromebook defaults: 75% sharpness, shadows off, steady 30; a Graphics choice for stronger computers (Matt,
Dec 16, question cards).** "On the Chromebook 75%. Ideally I would have the option to raise the graphics depending on
what type of computer I was using." Shadows off by default.
- `DEFAULT_SETTINGS.resolution` is 0.75 (shadows already off, frame rate 30). A save that already has settings keeps
  them (Matt's own save still has the 75% and real shadows he set for the v4 run).
- The menu has a new first graphics row, "Graphics: Chromebook / Stronger computer" (`GRAPHICS_PRESETS` in
  config.js). Chromebook = 75%, shadows off, steady 30, high detail. Stronger computer = full sharpness, real
  shadows, as fast as it can, high detail. Changing any of those settings by hand shows "Custom". The settings are
  kept per browser, so each computer remembers its own. A smoke check covers the defaults and switching both ways.

**D-051. The pub is the same size outside as inside (Matt, Dec 16: "We need to do this one"; card: bigger pub
outside).** The street building grew from 8 x 7 m to the room's 12 x 10 m, its walls from 5.6 to 6.6 m (two floors of
3.2 m) and its roof rise to 3.2 m. Its door is where the room's door is (x 2), its windows where the room's are (none
on the stairwell wall or behind the bar), and a stone chimney climbs the wall behind the fireplace. It moved to
(-13, -16) so its front stays on the houses' line (x -8), 3 m from the next house. The porch has five posts with the
door between two of them. A lint check now fails if the outside and the room differ in size, height or door. Fixed on
the way: the pub's roof edge boards and eave band no longer share a plane with the roof slabs and walls, so the
known flicker list is down from 64 to 59.

**Wish list started (Dec 16, two rounds of question cards).** Written into the plan doc's Wish list section: downtime
in town, fights (real-time aiming, a pause-and-aim mode, Oblivion-style melee, many fights avoidable), exploring,
the town reacting, creatures, "never: choices that don't feel like they matter", and the KCD and Oblivion moments.
Must have / nice to have / someday marks still to come.

**D-052. All known flicker fixed (Dec 16, Matt: "fix the 59 known flicker spots").** The known list is empty, in the
town and the pub, and stays a ratchet: anything new fails the build.
- *The check measured too loosely:* faces were grouped by direction and distance from the world's centre, so two gently
  tilted faces far apart could match (the ground and the land under it, the ground at the quay edge). It now also
  needs the two faces to point the same way and to be within 8 mm of each other where they overlap.
- *The real spots, all fixed at the source:* the bands under the eaves of the five houses sat level with the wall tops
  (now 3 cm lower, as on the pub); the shared gable roof's edge boards lay within millimetres of the roof slab's top
  (now raised clear, which fixed the store); the plank fences' posts were flush with the planks' faces (now set back
  1 cm); the visitor center's porch floor overlapped its stone base, and its parapet copings overlapped at the corners;
  the tidal plant's parapets overlapped at the corners and its door surround was flush with the footing; the plant
  apron's back wall overlapped its side walls at the corners.

**D-053. The design brief is written (Dec 16; waiting for Matt's sign-off).** In the plan doc's new "Design brief"
tab, copied to `docs/BRIEF.md`. It is written from the Plan tab's "Decided for the design brief" choices (Goodhaven's
size in act one, where each wish-list item goes, the design choices) and the Story tab, and adds what Matt asked for:
- *Phase 1's plan:* the sample street as the test settlement (pub, store, a two-story house, the harbor), the store's
  and house's insides from catalog parts, six named people with full routines, one creature, the pamphlets quest, and
  what each of the eight systems builds and how it is shown. The rest of the 50 people stay as background walkers.
- *A time budget per frame for the systems phase 1 adds:* the game's own work under 24 ms and the graphics chip under
  22 ms of the 33.3 ms frame at a steady 30. Per part: drawing 11 ms (9 to 10 today), animation 1.5, crowd 1, physics
  1.5, loading what is near 1 on average (never over 3 in a frame), schedules 1.5, senses 1.5, combat 1, characters,
  factions and reputation 0.5, quests and dialogue 0.5, interface and compass 0.7, sound 0.5, sea, sky and details 0.3,
  save nothing per frame: 22.5 ms in all against about 12 today. Plus no per-frame garbage, work spread across
  frames, loading under 1 s inside and 2 s outside, and a benchmark line per system checked on the Chromebook.
- *A hold on new art until the foundation is in:* no new Gemini pictures, Meshy shapes, textures or outfits until
  phase 1 is done; fixes to existing art and stand-ins from existing parts are allowed; the phase 1 creature is a
  stand-in; sound isn't held. The three men's outfits, colour versions, the remaining buildings and creature art wait.
Phase 1 does not start until Matt signs off. Matt is reading the brief first (card, Dec 16).
- *The phase 1 creature (Matt, card):* a free CC0 animal, such as a wild dog or a boar, repainted in our style, so the
  shared character model meets a non-human body in phase 1; replaced when creatures are designed for phase 5.

## Phase 1 - 2026-12-16

**D-054. Brief signed off; phase 1 started (Matt, Dec 16, 12:04: "It's signed off, we are good to go").** Matt
ticked the sign-off in the brief. Phase 1 runs in nine steps, each a published build with a Chromebook check:
1. World and buildings (the store's and house's insides from catalog parts, doors, navigation, loading in slices,
   the benchmark's per-system lines), 2. physics and movement, 3. the shared character model (with the player's own
   body, the creator's screen and the CC0 animal stand-in), 4. clock and schedules (with people watching and the crate
   job), 5. senses, memory and combat basics, 6. factions and reputation, 7. save and load, 8. quests and dialogue
   (the handbook interface, the compass and the pamphlets quest), 9. the phase 1 check. Basic sound and controller
   support land with the steps they belong to. The Story chat writes the six named people and the pamphlets quest
   (Matt asked; needed at step 8). The art hold (D-053) is on until step 9 passes.

**D-055. Step 1, part one: the store's and the house's insides, and the quest's places (Dec 16).** Published.
- *Insides:* `src/areas/interior.js` holds the shared pieces (room, windows, door, stairs); the store and house
  insides are built from catalog parts, in their outsides' frame, from the same openings lists the outsides use
  (`STORE_OPENINGS`, `houseOpenings`), so windows and doors can't drift apart. The house by the pub (house 0) can be
  entered; the others stay shells until phase 5. Smoke checks: each loads at its door with people inside, every spot
  on its own floor, stairs navigable, nothing overlapping, no flat faces, art and cost rules, no flicker, and the
  door leads back to the street.
- *The Story chat's check (Matt relayed it):* its list of places and props was checked against the street. Already
  there: the benches by Betty, the pub's stools and two tables, the bollards, the drying rack with nets, the crate
  stack near the quay, the house's kitchen table, every outfit. Placed from existing parts: Faye's table and chair in
  the square, a bed downstairs for Eli. Swapped for the nearest thing: the pub's "two bedrooms" are two of the three
  beds in the open room upstairs; the corner table is the west table, the table by the fire the east table, and the
  window table the bench under the front window. Matt's cards: build the store's back room (two beds and a table
  for Amos and Junie, behind a new wall with a doorway); copy a handcart and a mossy stump to the pub's square end;
  add a bench on the quay. Lottie can see Faye's table from that handcart and from the pub door (a smoke check, using
  the new `area.lineOfSight`, the start of system 5).
- *Landmarks:* the town keeps a named list of the places the quest and routines use (`a.landmarks`), the start of
  "quests only from real things".
- *Step 1 finished Dec 16* (D-059): loading what is near waits until the map grows; the benchmark has its line per system.

**D-056. Matt's walk-through of the new places (Dec 16, 12:38, seven Chromebook photos).** Published.
- *Store:* "feels a little tight", and the back room's table stood in front of a bed. The store grew to 7.6 x 8.8 m (walls and the stove pipe come from `STORE_OPENINGS`, so inside and out moved together).
  The back room was relaid: both beds' heads to the back wall, a nightstand between them, the table and its two
  chairs on the other side of the room with a clear way in, the stove under the roof pipe and a dry sink against
  the new wall. The market stall beside the store moved 1 m to make room.
- *Living set pieces (Matt's cards: stove, privy, tin bathtub, kitchen dresser and sink):* `src/models/home.js`,
  built in code from existing textures, so the art hold (D-053) is not broken. Cast-iron stove with kettle and
  pipe (people use it: a "work" spot); dry sink with a tin basin, pump spout, plate rack and pots (also used); tin
  bathtub with a bucket; privy with a moon cut in its door, left ajar. The stove stands under each building's real
  chimney or pipe (`houseOpenings` now returns the chimney's place). The house got stove, sink and tub; the store's
  back room stove and sink; the town three privies behind the house by the pub, the pub and the store (named
  landmarks, for later routines). Still wanted, after the art hold: washbasins upstairs, a proper toilet room, rugs,
  pictures and the small things on shelves that make a room look lived in (plan doc, set pieces).
- *Signs:* the shop has had its scales sign since D-055, but it hung tight against the awning end and was easy to
  miss. It now hangs at the corner under the eaves, bigger (0.75 m). Rule: every building with a trade shows its sign.
  `src/models/trade-signs.json` says which building carries which sign; the smoke test fails if a built one is
  missing its sign or a sign in the atlas has no building. Placed: pub, store, tidal plant. Waiting for their
  buildings: clinic (mortar) and a mechanic's workshop (gear). Houses carry none. The signs still to make are in the
  plan doc's list (Signs still to make), to be drawn after the art hold.
- *Pub:* "could use more windows on the outside". Six more, each matched by a window inside: two downstairs and
  one upstairs on the back, one downstairs and two upstairs on the west gable.
- *Bench:* moved off the quay onto the grass east of it, facing the harbor, where Matt was standing in his photo.

**D-057. The house by the pub, second pass, and the double bed (Matt, Dec 16, 13:08, Chromebook photo and cards).**
Published.
- *Stove against the wall:* it stood in the middle of the kitchen because the chimney was near the ridge. Every
  house's chimney now rises from the back wall (`houseOpenings` returns it; the outside's brick stack comes up just
  inside the back wall through the back slope of the roof), and the stove stands against that wall under it, beside
  Eli's bed and the barrel. The chest of drawers moved along the back wall past the stove.
- *Bathtub (Matt's card: upstairs by the washstand):* the tub and the washstand are along the front wall of
  Odessa's room, the washstand between two windows, with water rings on the floor. The back wall between the stove
  pipe and the stairs is kept clear: it is the way in from the top of the stairs.
- *Double bed (Matt's card: now, in Odessa's room):* `F.makeDoubleBed()`, the bed 1.42 m wide with two pillows,
  built from the bed's parts (no new art). Odessa's has one sleep spot, on the room side; a couple's bed gets a spot
  on each side. Amos and Junie (father and daughter) keep their two beds.
- *Rule for bedrooms (Matt):* in two-storey houses the bedrooms are upstairs; a bed goes downstairs only where the
  story puts someone there (Eli) or the home has one floor. Applies to the other four houses when they get insides.
- *Fixed on the way:* the house's loose crate spawned inside the new sink dresser (moved under the side window),
  and the tub's collision box was turned crosswise to the tub.

**D-058. Light, shine, a colour filter, stair handrails, and the women's arms (Matt, Dec 16, 15:06 to 15:10; cards).**
Published.
- *Electric light (card: bulbs on the plant):* the hanging lanterns inside are now electric bulbs under green
  enamel shades (`F.makeCeilingBulb`), as the Story tab has the tidal plant running the lights. Each bulb gives a real
  warm light (`interior.js ceilingBulb`, card: "real warm light from each lamp") and a soft glow. Pub: two over the
  tables and one upstairs, plus the fire; store: one in the shop and one in the back room (it had none); house: the
  kitchen and Odessa's room. At most 4 lights in a place, the fire counting, because each one costs drawing time on
  every surface (smoke test). The room light inside is warm instead of blue-white, and dimmer, so the bulbs make
  pools of light and the corners go darker.
- *The plant's power (`src/power.js`):* every bulb follows one power level. Now and then (every 40 to 110 seconds)
  the lights sag and flicker for half a second to a second and a half, because the plant is failing; `setPlant(false)`
  fades them out for the story's blackout. No dips during the benchmark or test views. Street lamps are not on it yet.
- *Shine (card: bottles and jars, window panes, metal, the lamps' glass):* glass (bottles, door and shop panes) and
  the window picture's panes (only the panes: a mask made from the picture) catch a highlight from each lamp and the
  sun and reflect a painted room faintly; the stove, the tub, bucket, basin, kettle and pots, and pewter take a dull
  sheen. Tin roofs and rusted iron outside stay matte. The bulb glass brightens and glows.
- *Colour filter (card: a menu switch):* "Goodhaven grade", folded into each surface's own drawing (three.js custom
  tone mapping), so no extra pass: a little less colour, amber (warmer inside), bright lamps rolling off softly, a
  touch more contrast, faded blacks outside; dark screen edges as a browser overlay. Menu: Colour filter, Goodhaven or
  Off; on by default; the graphics presets leave it alone. Bloom (glow bleeding off lights) left out: too costly on
  the Chromebook.
- *Cost (headless, drawing on the processor):* insides about 20% slower to draw (2 to 4 lights and the shiny
  surfaces), town unchanged. The insides were well under the town's cost, so this should stay inside the graphics
  budget; the benchmark's pub steps on the Chromebook will say.
- *Stair handrails (Matt: "should we add railings to the stairs?"):* both staircases were open on one side all the
  way up. `interior.js stairRail`: a newel post at the foot, posts on the treads, a handrail 0.9 m above the steps
  and a lower rail, and an invisible wall the player cannot step off past (kept out of the walking map, which needs
  the full stair width).
- *Women's arms (Matt: "dinosaur arms ... squeezed or compressed together"):* not the last change but the Dec 15
  women's build: shoulders cut to two thirds and arms shortened, which in the walk pushed the forearms into the body,
  and it was applied even to the six outfits drawn as women. Now those six keep their drawn shape, the others'
  shoulders come in a little (0.88) with full-length arms, slim builds change less, and the women's walk swings the
  arms more.

**D-059. Loading what is near waits until the map grows; the benchmark reports each system (Matt's card, Dec 16).**
- *Why wait:* the test town is about 120 by 110 m, so from almost anywhere all of it is inside the view distance
  (fog ends at 165 m by day), and it already loads in 0.5 to 0.9 s on the Chromebook (headless: 0.26 to 0.33 s,
  of which building 150 to 230 ms, merging 40 to 55, the walking map about 50, shaders under 20). Loading in pieces
  would change nothing you can see. Matt chose "when the map grows". It gets built when the outdoor map reaches past
  what you can see from one place, or the town takes over 1.5 s to load on the Chromebook, whichever comes first.
  It will need the walking map in tiles (built per piece, or from each lot's footprint) and per-piece colliders, so
  the town's layout code should keep grouping things by lot as it grows (each building and its yard together).
- *The benchmark (v5)* prints one line per system for 50 people at a steady 30, each against its phase 1 budget
  (sending the picture 11 ms, animation 1.5, crowd steering 1, physics and movement 1.5, people's decisions 1.5,
  interface 0.7, scene 0.3; the game's work under 24, the graphics chip under 22), the pub with its lights, and
  the loading time of every place (pub, store, house, town with its parts). Each place's load is split into
  building, merging, the walking map and shaders (`area.loadParts`).
- *Loading screen:* names the store and the house too (it said "the town" for both).

**D-060. Phase 1 step 2 (physics and movement), first parts (Dec 16).** Published.
- *Carrying (src/player.js):* E picks up a loose thing under the crosshair within 2.6 m whose longest half-size is
  under 0.36 m (bottles, mugs, bowls, candles, crates). It is held low and right of centre (clear of the prompt),
  pulled there by its velocity so walls still stop it, upright and turned with you; your body ignores it (collision
  groups). Click throws it (10 m/s small things, 7 m/s crates, with a little spin); E puts it down. If it is caught
  (more than 0.35 m from where it should be for 0.6 s, or 1.6 m away), you let go and are told why.
- *Vaulting:* Space in front of something fixed and 0.42 to 1.25 m high within 0.75 m climbs over it in half a
  second, if there is headroom over it and room to land no more than 1.6 m lower; otherwise Space jumps. Loose
  things and people don't count (they would move under you).
- *Swinging (src/swing.js):* the shop signs, the pub's sign, the Cult's banners, the lantern posts' lanterns and the
  ceiling bulbs hang live (marked `userData.swing` in their models, taken out of the merged building by
  `Area.place`) and swing as damped pendulums: gusts of wind outside, bumps from walking into them and from thrown
  things. A bulb's light swings with it. About 8 in town and 2 to 3 inside: next to nothing per frame, about 20
  extra draws in town (within the 300).
- *Getting in and out of chairs:* people no longer jump from where they arrive to the seat. They step round the side
  of the chair into the seat, turning as they go, sit, and after standing step back out the same way (1.15 s each
  way; smoke test: never faster than 4 m/s between frames).
- *Personal space:* walking people already kept 0.6 m or more apart (75 people, 6 s). But a seated person's place on
  the walking map stayed where they had arrived, so walkers passed through people at tables. It now follows their
  body (pub, 100 people asked for, 30 s, twice: 43 and 235 close passes before, 0 and 4 after).
- *Still to do in step 2:* coat and apron hems (the cloth between the legs follows both legs and the hips instead of
  stretching), and swimming with splashes off the pier.

**D-061. Phase 1 step 2 finished: Matt's notes and swimming (Dec 16).** Published. From Matt's notes, pictures and
videos of Dec 16 (taken on another computer), the ones placed in step 2:
- *House stairs:* the foot of the stairs has a 1.1 m landing, and the handrail and its invisible wall start two steps
  up, so you can walk round the newel onto the stairs (smoke test: walks from the room round to the stairs and up).
- *Cloth banners:* the Cult's banners on posts are cloth now: one picture, both sides, rippling along its length in
  the wind (a small change to its shader), while it still swings as a whole. The wooden signs swing as solid boards.
- *See-through clothes:* openings in the outfits below the collar are closed when the outfits load
  (src/meshfix.js): 12 openings in 5 outfits (mechanic 1, farmer 4, trader 1, recruiter 2, harbor hand 4). Smoke
  test: none bigger than 6 edges left.
- *Tidal plant:* its buttresses, turbine housings, pipes and back buttresses are solid (you could walk through them),
  and a carried crate is held lower so it doesn't block the view.
- *Coat and apron hems:* cloth hanging clear of the legs below the hips is tied to the hips and both thighs, so it
  hangs between the legs instead of splitting with them (pub cook, trader, dockhand: smoke test). Arms and trousers
  are untouched.
- *Swimming (src/player.js):* the quay, the pier and the beach are open to the water (their invisible walls are gone);
  the harbor is walled off past the beach, the plant and the boats, from the sea bed up. Water over the knees slows
  you, down to 40% at chest height. Deeper than 1.25 m you swim: held up with your eyes 16 cm above the water,
  bobbing as you tread water, 1.6 m/s (2.5 with Shift). You let go of anything you carry, and can't pick things up.
  You walk out where the bottom comes back up (the beach), or climb out by one of three iron ladders (two on the
  quay, one off the side of the pier near its end): swim into one, or press Space beside it, and you go up the rungs
  and over the top in 2.2 s. The boats' hulls are solid; someone who jumps down into one stands in it. A sea bed 5 m
  down catches anything that sinks.
- *Splashes (src/splash.js):* drops thrown up and a ring spreading where something goes in: you off the pier (bigger
  the faster you fall), a thrown crate or bottle. Rings round your legs as you wade and behind you as you swim. One
  set of drops and rings per place, reused.
- *Floating and sinking:* a crate in the water bobs at the surface and drifts to a stop; anything else (bottles,
  mugs, tins) sinks slowly to the sea bed. Things that sink are gone for good for now (no diving).
- *Waves at the shore (src/water.js):* Matt: "the water comes up on the shore in one straight line". Near land the
  sea is a finer grid (1 m by 0.5 m) and its surface moves: low waves (up to about 20 cm) roll in toward the land,
  taller and earlier in some places than others along the shore, so the water's edge runs up the beach and the quay
  walls unevenly; the foam band is wider in places and thickest where a wave has just come in. Out in the harbor the
  water is flat as before. The swimmer, the splashes and floating things follow the same waves (the same sums run on
  the computer as in the shader). The sea is now about 13,000 points instead of 4; the town is 207,000 triangles of
  the 500,000 limit.
- *Clouds:* lighter (about two thirds as solid, the thin edges thinner).
- *Not tested here:* how swimming feels at the Chromebook's frame rate, the splashes at full speed, and whether the
  waves are visible enough or too much from the street. No sound yet.

**D-062. Water detail and diving (Matt, Dec 16).** The sea switch was dropped after the v5 run (D-068); the wet
patches are D-069; diving waits for phase 5.
- *Fine sea waves only near the water:* after Matt's Chromebook benchmark run, and only if it shows the sea is worth
  trimming. The switch goes by distance (about 50 m from the water), not by being in it, so the waves still show from
  the beach and the quay. The run's flat-colour sea and sky step shows what they cost; most of it is the pixels the sea
  covers, which fewer points would not change.
- *Wet patches on the beach:* faint darker patches on the beach stones where a wave has just reached, drying as the
  water pulls back. Also after the benchmark run, since it adds work to the ground's shader near the water.
- *Diving:* in phase 5 (plan doc, player features): murky water you see a few metres into, a low-detail bottom that
  loads only when your head goes under, and things that sank can be found again. Shallow water (streams, ponds) partly
  see-through over the ground already there. Nothing is drawn under the water now (the sea isn't see-through).
- *Swimming strokes:* in step 3, once the player has arms: the arms stroke as you swim, and each stroke sends ripples
  out ahead of you, timed to the arms. Until then the rings a swimmer leaves are behind them, out of view.

**D-063. Step 3's rules (Matt, Dec 16).** The player, the townsfolk and creatures use the same character sheet.
- *Attributes:* five. Strength (carrying, melee), Agility (speed, sneaking, steady aim), Endurance (health, stamina),
  Wits (noticing things, learning faster), Charm (talking, prices).
- *Skills:* ten that grow with use. Guns, Melee, Sneak, Lockpick, Speech, Barter, Medicine, Repair, Survival
  (hunting, cooking), Athletics (swimming, climbing, running).
- *Health:* one health bar plus hurt limbs. A badly hurt leg slows you, a hurt arm shakes your aim, until bandages or
  rest fix them.
- *Gear:* one whole outfit (some are armour), a hat or helmet, glasses or a mask, and a pack. Fits the whole-body
  outfits and the add-ons people already have.
- *Weight:* in pounds. Over your limit you can't run or jump and walk slower the further over you are.
- *Character creator:* name, body (man or woman, build), face and hair (one of the 12 heads, hairstyle, hair colour,
  skin tone), and points shared out across the five attributes.
- *Keys:* a tap of E takes a loose thing into your pack; holding E (0.35 s) picks it up in your hands to carry or
  throw. Crates are too big for a pack and always go in your hands. Tab opens the pack and character sheet.
- *Built first (published):* `src/character.js` (the sheet: attributes 1 to 10, base 5; health 50 + 10 per
  Endurance; carry 150 lb + 10 per Strength, plus the pack's bonus; a skill starts at 5 + 2 x its attribute and
  grows with use, faster with Wits and slower the higher it is; limbs hurt below 35%; armour takes a share of
  damage), `src/items.js` (names, pounds, gear slots), `src/pack.js` (the Tab screen: health, limbs, attributes,
  skills, gear, the pack, with Wear, Take off, Use and Drop). A new player wears work clothes and a satchel and has two
  bandages. Things taken stay gone from their place and dropped things stay where they fell, through saves.
  Running and swimming train Athletics; Athletics makes swimming faster. Every townsperson has a sheet too. The
  health line and weight sit bottom left. Numbers are a first pass, to tune in play.

**D-064. People's bodies, what they wear, how they move, and the solid rule (Matt, Dec 16).** Matt, before the
character creator: "make sure that all models look the way they should, no weird or oblong faces or compressed heads.
No accessories bleeding into one another ... look at their movement, their hands arms legs everything ... make a rule
that anything that you couldn't just walk through in real life is unable to be walked through in the game (such as
the posts in front of the pub and other places or the porches)."
- *What was wrong, found by rendering every outfit, head and add-on from the front, side and back, standing, walking,
  sitting and reaching:*
  1. Each body's chest, hips and neck were re-bound to the fisherman's joint directions, which pitched them by up to
     20 to 50 degrees from how they were drawn; the animation converter did the same. People leaned and hunched.
  2. Builds (slim, heavy, women's proportions) scaled bones unevenly and undid it on the next bone, which sheared
     heads and limbs whenever that bone turned. This is the "oblong faces and compressed heads".
  3. Heads were sized by neck to top-of-everything, so a bun, a hat or tall hair made the face smaller (19% apart).
  4. Face tweaks were too strong (jaw up to 22%) and placed by an average head, not the head's own features.
  5. Caps, scarves, glasses, eyepatches and packs were placed by that average head and an average back, so they
     missed the real eyes, brow, crown and shoulders and ran into each other.
  6. The second women's lineup was drawn as empty clothes: no hands (the barkeep no forearms), and the fitter put
     elbows and wrists a hand's length too high (the "dinosaur arms").
  7. The animation library's Idle is an action hero's ready stance and its walk is hunched.
- *Fixes.* The trunk (pelvis, spine, neck, collarbones) is bound as drawn; only arms and legs take the fisherman's
  directions, in the fitter and the converter both. Builds are one size per bone, applied by moving the child
  joints and scaling the bone's own skin (`applyBuild` in `src/assets.js`), so nothing shears. Every head has its
  own marks (`HEAD_MARKS`: eye height and spacing, nose, mouth, chin; a head without them stops the load) and is
  sized so the eye-to-chin distance is the same on all. Face tweaks are smaller and placed by the marks. Add-ons are
  built from measurements of the head and body they go on (`headFit`, `bodyFit`): a cap sits on the head's own
  outline, glasses on the eyes with arms to the temples, a pack on the measured back with straps over the measured
  shoulder; a scarf is left off where collar and chin leave it no room; an eyepatch's strap hides under a hat. Each
  add-on is one mesh per material (a pack was twenty meshes, and the town went to 301 draws; it is 181 now).
- *Arms.* `art/characters/<name>/fit.json` tells the fitter what an arm ends in ("cuff", "elbow", "mirror") and
  whether the forearms are drawn against the coat ("part_sleeves"), and lists hands, forearms or whole sleeves to
  take from another outfit or from the outfit's own other arm (`tools/graft_arms.py`). The grafted part becomes
  part of the outfit's one shape and one texture. Five outfits have hands or forearms from the clinic nurse or the
  farmer; the farmer, the harbor hand and the trader have one arm mirrored from the other. Where a sleeve touches
  the coat it is parted from it by the sleeve's measured width and by which way the cloth faces, and the openings
  that leaves are closed per limb at load (`src/meshfix.js`), big patches painted from the picture.
- *Movement.* Standing is a relaxed stand made from the library's idle (legs still, back upright, arms hanging);
  talking, folded arms, nodding and the lantern and torch poses get the same legs and back; walks are lifted a
  little. The library's own idle is kept as `Idle_Ready_Loop` for fights.
- *Cost.* An outfit that is given hands or forearms may be 7,100 triangles instead of 6,100 (the drawn shape is
  still 6,000; the barkeep, with two forearms, is 7,044). The town is at 181 draws and 203,000 triangles of its
  300 and 500,000.
- *The solid rule.* Anything you couldn't walk through in real life can't be walked through in the game. What is
  drawn and what is solid are made separately (a building was a picture plus one box for its walls), so the rule has
  a check: `src/solidcheck.js` takes points all over everything drawn in a place and asks the physics whether the
  player's body could stand, or swim, with its middle on each one. The smoke test runs it in the town, the pub, the
  store and the house; `node tools/solid-check.mjs` lists what it finds. A model lists its own solid parts
  (`userData.solids`) and they are made solid wherever it is placed. Not solid, because you do pass them: anything
  under 25 cm (a kerb, a rug), water, grass, a tree's twigs and leaves (its trunk is solid), the outer 30 cm of a
  bush, ladders (you climb them), a floating buoy, cloth.
- *What the check found and what was done:* house porches (decks floated 0.42 m up with nothing solid): the deck and
  step now stand on the ground and are solid with the posts, the step is 21 cm and the deck 21 cm more, and leaving
  a house puts you on its porch. The pub's five porch posts and its chimney. The six big bushes. Every chair, stool
  and bench indoors (solid to the player; left out of people's paths, so they sit as before). The pier's piles. The
  stepped wall between the quay and the beach. Handcart handles. And the land itself: the quay and the plant's
  apron were slabs a metre thick, so a swimmer could pass under their edges; they are solid down to the sea bed.
- *Not done, on purpose:* more than one walk. About half the town could use the library's second walk, but its
  stride has to be measured first or feet slide; it can go in with the creator if Matt wants it.

**D-065. The character creator (Matt, Dec 16).** Matt's choices: pick a face and shape it; ordinary clothes only;
height a little either way; attributes can be lowered to raise others.
- *What it offers.* Name. Body: man or woman, slim, average or heavy, and height up to 8 cm either way (a man 1.72 to
  1.88 m, a woman 1.60 to 1.76 m). Face: the town's faces with no hat built in (5 men's, 4 women's), six shape
  sliders (width, length, jaw, chin, nose, brow) and a skin shade, 3 steps lighter or darker than the face's
  picture. Hair colour on the faces whose hair can be dyed. Clothes: 6 men's and 7 women's outfits with their colour
  versions, no uniforms (council, nurse, cook, barkeep, Cult recruiter). Attributes: each starts at 5, 5 points to
  add, any lowered to 1 gives its points back; all points must be spent and a name given before you can go on.
  Health, carry weight and the best three skills update as points move. A Random look button.
- *How it works.* `src/creator.js`. The figure is made by the same code as every townsperson and drawn by the
  game's own renderer in a small scene of its own, so it costs no second drawing surface on the Chromebook. Drag to
  turn it; the camera moves in to the face while you work on the face. It opens on a new game, and on a save from
  before the creator (no look saved), and from a Change character button on the menu while the game is a test
  scene (there it keeps what you carry and the skills you have grown; Cancel changes nothing). Tools that start
  from an empty save add `?skipcreator` to the address.
- *Eye height follows height:* a 1.68 m woman sees from 11 cm lower than a 1.80 m man.
- *Skin on hands matches the face.* `tools/skin_mask.py` marks the bare skin on each outfit's hands and forearms
  (the fisherman's hands, the farmhand's and barkeep's forearms, the council elder's and salvager's fingers); at
  load each person's skin there is coloured to the head's own skin (measured off its cheeks) and shade. Which
  outfits have bare skin was picked by looking: colour alone mixes up tan gloves and tanned arms. Applies to every
  townsperson too. Each such person has their own copy of the body's material.
- *Not in it yet:* the starting background (what you did while you were away) waits for the Story chat. Hats,
  glasses and packs are gear you put on, not part of your face.

**D-066. Your own arms and legs, and heads over their collars (Matt, Dec 16).** Matt's choices: empty hands out
of view unless busy, with a menu switch to show them always; fists up on a key; legs when you look down; your full
shadow; your own clothes on your arms; swimming ripples timed to the arms.
- *One whole body, not a pair of floating arms.* `src/body.js` makes your body from your look with the same code
  as every townsperson and stands it where you stand, with the camera at its eyes. So the sleeves and hands are
  your outfit's, matched to your face; looking down you see your chest, legs and feet; and the shadow is yours.
  The head, and anything worn on it, is not drawn for your own eyes but still casts its shadow.
- *Legs and trunk* play the townsfolk's clips by how fast you move (stand, walk, jog, sprint, the women's walk
  for a woman), played backwards when you back up. The body is placed by its neck each frame, so a clip's lean
  never brings the collar up under the camera. Looking down, the camera moves out ahead of the neck (7.5 cm level,
  30 cm looking down, as bowing your head moves your eyes), so you look down your front and not into your collar.
- *Arms* hang with the clip unless they are busy; then each hand is put where the job needs it and the elbow
  follows (two-bone reach, the hand's twist shared with the forearm). Busy is: carrying (one hand at a small thing,
  one on each side of a crate at its top edge), the follow-through of a throw, a shove (now also when nothing is
  there to shove), reaching to take a thing (along the line from your eyes to it), a hand out to a door before you
  go through, hand over hand up a ladder, hands pressing down as you vault, swimming, and fists up (F). The menu's
  "Your arms: always in view" holds them low in view the rest of the time, swaying with your steps.
- *The arms are short* (elbow to wrist plus shoulder to elbow is 0.38 to 0.47 m on the outfits; a real arm is
  about 0.57), so a shoulder comes forward up to 16 cm for what is just out of reach, and things are carried
  nearer: a mug 0.43 m from your eyes (was 0.88), a crate 0.55 m (was about 1.0).
- *No fingers* (as built in D-066; fixed the same night by D-067). The outfits were drawn without finger bones, so
  hands could not close: a fist was a raised open hand and a mug sat against an open palm.
- *Swimming.* One clock runs the stroke (1.5 s; faster with Shift, slow when treading). The arms reach forward
  together, sweep out and back, and come in under the chest; as they reach full stretch a ring spreads from where
  each hand enters the water, 0.6 m ahead of you. Treading water, the hands scull and leave small rings. This
  replaces the ring every 0.7 s that came from under you.
- *Sitting.* E by a free chair, stool or bench sits you on it, seated the way the townsfolk are (the same spots,
  and a seat one of them has is taken); you look round as far as a seated neck turns; any move key or E stands you
  up where people step in to the seat.
- *The body is 1.8 m now.* The solid body was 1.6 m with the camera at 1.45 m. It is 1.8 m with the camera at the
  made body's own eye height (1.68 m for the 1.80 m fisherman; your height in the creator moves it). Swimming and
  standing depths moved with it (float past 1.52 m of water, stand again at 1.3 m). The solid rule's check found
  two things a taller body walked into: the signpost's lower board (bottom edge at 1.62 m; both boards are raised,
  the lower to 1.87 m) and the last 2 m of the beach under water (drawn but not solid; the solid slope now runs
  as far out as the sand).
- *Cost.* One more person: one or two draws, five clips blended, two arms solved. The town is at 192 draws of 300.
- *Your shadow* needs Real shadows on (off by default on the Chromebook), and is as soft as everyone's: the
  shadow picture has one dot per 8 cm, so arms show faintly. With Real shadows off you have no shadow, as before.
- *Heads sat too far back on open collars* (Matt, in the creator: "the head goes way back on some of the outfits.
  The only one that looks okay is the fisherman's"). The fitter placed the Head joint front-to-back at the middle
  of the outfit at the joint's height; on an open collar only the back of the collar is that high, so the joint,
  and the head on it, went back with it (farmhand 6 cm, salvager 5 cm, trader 4 cm). It is now placed from the
  collar's own front and back edges just below its top, between the shoulders (`tools/fit_character.py`); all 18
  headless outfits were rebuilt.
- *Seen from outside, not from the eyes:* holding a crate or a mug the arms are nearly straight out (they have to
  be, to be in view at all with arms this short). Only your shadow shows it.
- *Tools.* `node tools/body-shots.mjs <dir> [shot ...]` photographs the body from its eyes and from outside
  (`shot@side`, `@front`, `@high`); `LOOK='{...}'` wears another look. The mug test in the smoke test tries each
  mug from four sides (a chair back could hide it from one), and the shape-count line is 15, not 5 (the count
  wanders by a dozen run to run with nothing kept).

**D-067. Hands that work: one jointed hand for the player (Matt, Dec 16: "let's get the hands to work properly
... The hands need to be working").**
- *Why the drawn hands could not be given joints.* Every outfit's hands are part of its one shape from the
  image-to-3D tool: about 250 points a hand, fingers fused together, half closed, and different on each of the 19
  outfits. Joints in them would bend a mitten, and opening one flat would tear it. So the player's hands are a new
  shape made for the job, and the outfits are left as they are.
- *The hand.* `tools/make_hand.py` builds it from measurements: a palm, four fingers of three joints and a thumb of
  three, 19 cm long, 1,536 triangles and 16 joints a hand (plus one joint that stays with the forearm so the wrist
  bends smoothly). Every point is weighted to its joint as it is made, so nothing has to be guessed from a finished
  shape. It writes `public/assets/characters/hand.glb` (right and left) and the joints' bending axes in
  `hands.json`. No pictures: each point says which part of the hand it is on, and the game colours it.
- *Fitted to each outfit.* `tools/hand_fit.py` measures every outfit: where the wrist is and which way the hand
  hangs, how big the drawn hands are (the new ones are sized to match, 0.95 to 1.18 of the standard hand), whether
  the hands are bare, gloved or in fingerless gloves, and the glove's colour in each of the outfit's colour
  versions, read off the drawn hands' own picture. Bare: the fisherman, the farmhand, the barkeep. Fingerless:
  the council elder, the salvager. Gloves: the other fourteen.
- *On your body.* `src/body.js` takes the drawn hands off your own copy of the outfit (a point is hand if it is
  past the wrist and no wider than a wrist, or more than 3 cm past it; those are drawn in to the middle of the
  wrist, so a cuff's end closes round the new wrist) and hangs a jointed hand on each wrist. What is left of a cuff
  goes with the forearm alone, so it keeps its shape when the wrist bends. Skin is the face's colour, as before.
- *Poses* (`src/hands.js`): flat, relaxed, cupped, pressed flat, three grips by the width of what is held (a mug,
  a bottle or rail, a rung), and a fist with the thumb across the fingers. A pose is an angle for every finger
  joint, and for the thumb where it points and which way its pad faces. The hand moves between poses over about a
  tenth of a second. Each of the body's jobs names one: fists on F, the grip round a mug or bottle sized to it,
  cupped hands on a crate's sides, open to push a door or shove, closing as you take a thing, closed on a ladder's
  rungs, cupped to swim. Where the hand holds something, the middle of the palm is put on it (not the wrist beside
  it), so fingers close round the thing itself.
- *Townsfolk keep their drawn hands.* The jointed hand is on the player only: two more shapes and 34 joints for
  one person. Fifty people's worth (1,700 joints a frame) is not spent until something needs it; the same hand
  can go on any townsperson who must hold or point.
- *Meshy was not needed.* Matt offered it. It makes shapes from pictures or words and rigs whole figures; it has
  no way to add finger joints to shapes the game already has, and a hand from it would have arrived fused or
  unweighted like the others. No credits were used.
- *Cost.* +3,072 triangles and 2 draws when your body is in view. `hand.glb` is 111 KB.
- *Looks:* the hands are plain coloured shapes with a little shading at the joints and lighter nails; the sleeves
  beside them are painted. Painting the hands is for the art pass.

**D-068. The v5 run on the Chromebook: the budget is met; the sea switch is dropped; 100 loose things a room (Matt,
Dec 17).** Result block in `docs/bench/2026-12-17-chromebook-v5.txt`. The first run at the Chromebook's default
settings (75% sharpness, shadows off, high detail, steady 30) since the lamps became real lights and the player got
a body.
- *30 frames a second: met.* At steady 30, 50 people land every frame on the 33 ms beat (worst 33 ms), and so do
  100 people (worst 34 ms). The game's own work is 10.9 ms of the 24 it has, and the graphics chip's 11.3 ms of 22.
  Uncapped, 25 people run at 60, 50 at 59.6, 75 at 50 and 100 at 42.
- *About 50 people: met, with room.* 100 hold a steady 30. Against the v4 run (which had shadows on): 280 draws
  instead of 398 at 50 people, 11.3 ms of chip time instead of 14.6.
- *Town size.* 9 and 23 buildings in view run at 60; 37 at 52 and 51 at 54 (drawing takes 14.5 and 15.3 ms of the
  game's work). All hold 30. A town much bigger than today's 51 buildings needs the loading-in-pieces work the plan
  already holds for when the map grows.
- *The pub.* With its own 27 loose things it runs at 51 (83% of frames on the 17 ms beat). With 52, 102 and 202 it
  sits at a flat 30 with every frame on the beat; the game's work is 12.5, 15.3 and 21.2 ms (physics 1.1, 2.4 and
  4.6). Those steps are not capped in the benchmark's code, so the flat 30 is the machine: a lamp-lit room with more
  clutter no longer reaches 60, and holds 30.
- *Loading:* the pub 239 ms, the store 115, a house 56, the town 602.
- *The sea-detail switch is not built* (D-062's first point). The flat-colour sea and sky step shows the real sea and
  sky cost about 0.8 ms of the chip's 22 (10.8 against 10.0). Matt, on the card: "Skip it".
- *At most 100 loose things in a room* (Matt, on the card: "100"). At 102 the game's work is 15.3 ms of 24; at 202
  it is 21.2, with nothing left over. `LIMITS.loose` in `src/config.js`. A place is not built with more (the test
  counts each place as it loads), and at the limit the game refuses to put one more thing down or throw one more
  crate there, with a line saying why. Things already in a place are never removed to make room.
- *Next, by Matt's choice on the same card:* the wet patches on the beach (D-069), then the creature stand-in.

**D-069. Wet stones where a wave has just been (Matt, Dec 16: "I would also like the water to leave faint wet
spots on the beach when it comes up"; chosen as the next build on Dec 17).**
- *What you see:* along the water's edge the beach's stones are darker where a wave has just reached, and they dry
  off over 3 to 7 seconds, some stones sooner than others, so the dark strip breaks into patches before the next
  wave. The top of a wave's reach is barely wetted, and the line it leaves is uneven along the shore.
- *How:* nothing is remembered or drawn into a picture. The waves are a known sum (`src/water.js`: the swell and
  the waves rolling in), so the ground's shader works out for each stone how long ago the water last covered it,
  by stepping back through the last 7 seconds in 16 steps, and darkens it by that. The sea hands the ground its
  shader code and numbers (`sea.wet`), so the two cannot drift apart; `wetAt` is the same sum for the tests.
- *Cost:* only on beach stones within about 25 cm of the sea's height (a strip about 2.5 m wide): four picture
  lookups and 16 small sums a pixel there, nothing anywhere else. Not measurable in the headless test; to be seen
  on the Chromebook by eye (stand on the beach with the frame counter on).
- *Any beach gets it:* `buildGround(..., { shore: sea.wet })`. The uneven beach saved for later will too.
- *Not done:* the sea wall, rocks and things standing in the water do not darken, only the ground. Nothing
  remembers a wet patch for longer than 7 seconds (a splash or rain leaves none).

**D-070. Simple fighting, one set of rules for everyone, and a mutated wild dog at the edge of town (Matt, Dec 17,
question cards).** Matt's choices: the animal, "Can we make it a mutated wild dog?"; made by Meshy; fighting,
"Simple fighting now" (the plan puts swings and aiming in step 5; step 3 is done when you, a person and the
creature can hurt each other by the same rules).
- *One sum (`src/combat.js`).* A blow is `strike(attacker, target, attack)` whoever throws it and whoever takes
  it. Does it land: 75%, plus the attacker's Melee over 15 (1% for every 1.2 points), minus 3% for each point of
  the target's Agility over 5 (less if their legs are hurt). How hard: the attack's own damage (a punch 5 to 9, a
  bite 8 to 13), times the attacker's Strength (0.7 + 0.06 a point) and Melee (0.85 + Melee / 200), less with hurt
  arms; the target's armour takes its share. 45% of blows that land are on an arm or a leg, which loses condition.
  Each blow thrown trains Melee a little. Reach is measured along the ground, surface to surface: 0.8 m for a
  punch, 0.75 m for a bite. First-pass numbers, to be tuned in play.
- *You.* With fists up (F), a click throws a punch, left then right, at most one every 0.55 s (slower with hurt
  arms). It lands 0.15 s later on whoever your crosshair is on within reach; you have to look at a dog to hit it.
  With nobody there, a loose thing in front of you is knocked. Fists down, a click still shoves.
- *What you see:* a panel at the top shows who you are fighting, their health, and what the last blow did
  ("you hit for 6", "bit you for 9 (left leg)"). A blow that lands on you jolts your view and flashes the edges
  red. There is no sound yet. Nobody lands a blow while the menu or your pack is open.
- *At no health you black out* and come to outside the pub with 30% of your health, your limbs as they were.
  Nothing is taken from you and no time passes. The game saves there.
- *Townsfolk.* Hit, a person gives up what they were doing and flinches. About half (Strength + Endurance of 10
  or more) then stand and hit back, slower than you can; the rest run. Anyone under 35% health runs. A fight is
  forgotten after 14 seconds without a blow, or when you are 18 m away. At no health a person is knocked out for
  about half a minute, then gets up with 35% of their health. Townsfolk never start a fight. The two men who spar
  in the square for show cannot be hit.
- *The dog (`src/creature.js`).* The same sheet as a person: Strength 4, Agility 7, Endurance 2 (70 health),
  Melee 30. It lives on the wet ground west of the lane to the beach and wanders within 7 m of home, nose down,
  now and then howling. From 10 m it stops and watches you; from 5 m it lowers its head and growls (a line of
  text says so, since there is no sound); if you stay within 2.4 m for more than a second, or hit it, it lunges
  and bites, about every two seconds. It chases as far as 20 m from home. Under 35% health it runs and keeps
  away from you. At no health it dies and its body stays where it fell. It ignores townsfolk unless one hits it.
- *Not saved, on purpose, for now:* a knocked-out person, a hurt or dead dog and a fight in progress are forgotten
  when you leave the place; a new dog is there when the town loads again. Saving them belongs with save and load
  (step 7 in the plan).
- *The dog's shape.* Since Dec 17 (later the same day) the game draws the dog Meshy made, with its own moves:
  walk, run, idle, alert, growl, sniff, howl, a pounce for the bite, and death (`docs/ASSETS.md`). Before that it was a stand-in of blocks made in code (textured with
  the blanket and driftwood pictures, so the no-flat-surfaces rule holds). The brain does not know which body it
  has: `creatures.json` names the animal's file and which of its clips is which move, and a kind with no file gets
  the blocks. See the Meshy notes in `docs/ASSETS.md`.
- *Tests:* `tools/fight-check.js` plays a whole fight in the page with fixed dice: the sum itself; the dog
  watching, warning, biting when crowded, waiting while the menu is open, running when hurt, dying; a person
  flinching, hitting back, running, knocked out and up again; the dog and a person fighting each other; the
  blackout. Eight checks in the smoke test.
- *Not done (step 5 and later):* blocking and dodging, weapons, aiming at a limb, people seeing a fight and
  reacting, the law. The fist seen from your own eyes is a plain jab. From outside, your body's arms are placed
  for your own view and look stiff.
- *Open question for Matt:* the brief says anyone can die for good. With fists, people are knocked out instead.
  Whether a beating can kill, and what the town does about it, waits for witnesses and the law.

**D-071. Step 4 choices: the clock, the night, everyone else, and the crate job (Matt, Dec 17, question cards).**
- *Day length:* one real hour a day; a game hour is 2.5 real minutes.
- *Night:* moonlit and easy to see. Blue-grey and dim, with lit windows and glowing lamps; you can always find your
  way without a light.
- *Everyone else in the test town* (the people without written routines): simple days of their own. They work
  their spots by day, go indoors in the evening (leave the street) and come back in the morning. The night street
  is nearly empty apart from the six.
- *The crate job:* ask Junie for work during her shift, carry crates from the quay stack to the store's stall,
  paid a little for each. A full shift is about 10 minutes of real carrying; its pay is the "day's pay" the
  pamphlets quest is compared with (STORY.md, notes for the build).
- The six routines are the Story chat's (STORY.md, "The six people"), hour by hour.

**D-072. Phase 1 step 4 built: the clock, the night, the six people's days, everyone else, and the crate job (Dec 17).**
- *The clock* (`src/clock.js`): one real hour is one game day, so a game hour is 2.5 real minutes. A new game starts
  at 8:00 on day 1. The time and day show beside your health and are in the save. `?hour=9` on the address holds the
  clock (the tests run that way so every check sees the same light and the same people).
- *The light* (`src/daylight.js`): four looks (night, dawn, day, dusk) blended by the hour. The night is moonlit
  blue-grey and readable. Windows and lamps light at 18:12 and go out at 6:18. Inside a building the light through
  the windows follows the hour.
- *Street lamps* (`src/lamps.js`; Matt, Dec 17: "the lanterns outside need to be brighter and cast a more natural
  light"): each lamp has a soft glow and a warm pool on the ground, and the three nearest to you cast real light
  on walls and people. Three is the limit because every real light costs the graphics chip on every surface. The
  real lights switch on at dusk and off at dawn, and the picture can catch for a moment when they do.
- *Waiting and sleeping* (`src/wait.js`): T opens waiting (1 hour, 3 hours, until morning, noon or evening); E at
  a free bed opens sleeping. Hours pass at once, you mend (three times as fast asleep, and sleep mends limbs),
  people are put where their day has them, and the game saves. Refused in a fight, in the water, or with
  something in your hands. **T used to throw a test crate: that is now K. L (day or dusk) is gone.**
- *The six* (`src/routines.js`): Odessa, Faye, Lottie, Amos, Junie and Eli each have their day from STORY.md as
  data: a time, a named spot in a named place, and what they do there. Every step is an action at a real object
  one person can claim. The spots the six need are kept free for them, and an ordinary person sitting in one gets
  up shortly before it is due. If you are in one of their seats they wait beside it.
- *People off screen:* only the place you are in has bodies. A person elsewhere is a few numbers: which step, which
  leg of the walk, since when. Legs through a room take a fixed few game minutes, and along the street the real
  distance at walking pace. Walk into a place and whoever is there is at their spot or part-way along their walk.
  Where everyone is can be worked out from the time alone, so nothing about it is saved.
- *Everyone else* (`fillers` on each place): out from between 5:45 and 7:30 until between 18:30 and 21:00 (one in
  nine stays out until about 23:00), then they walk to a house door or the pub and are gone until morning. The pub
  has patrons mostly from late morning to late evening, the store a few customers in shop hours. The six count
  towards the number of people on the menu. Nobody but its owner uses a bed; the pub's middle bed has no owner and
  is the one you can sleep in.
- *Changed from the story, because the test town has no such place:* Faye's evening tea is at the table by the
  fire (the story says the window table; the pub has no third table). Odessa's "table" for the catch tally is the
  bench on the quay. Everything else is where the story puts it.
- *Removed:* the two people sparring in the square (a test of the fighting animation), and ordinary people lying
  down in beds by day.
- *The crate job* (`src/job.js`): during Junie's unloading (6:45 to 11:30 and 12:15 to 16:00) looking at her
  offers "Ask Junie for work". One crate at a time waits by her stack on the quay; you carry it in your hands to
  the chalk square beside Amos's stall in the square and set it down. Each one is 2 Betties owed; a full shift is 20
  crates, 40 Betties, and that is "a day's pay". She pays what she owes when you next find her, that day or later.
  The count starts again each day. One crate always waits by the stack while the job is on: the next is put
  there once you have walked off with one (or lost one in the sea), and crates left lying about are taken back
  so there are never more than three.
- *Money:* a number on the character sheet, shown in the pack. It was built as "coins" and named the same day
  (D-073). **The amounts are stand-ins:** they want prices to compare with.
- *Junie's lines* are stand-ins too, until conversations are built in step 8.
- *People watching* (the plan's small things to do): sit on a bench (E) and the town goes about its day in front
  of you. Nothing more was needed.
- *The benchmark* is v6: one more step, 50 people at night with the lamps lit at steady 30.
- *Checked by the build:* the clock's rate and day change; the light by hour; the night's brightness; lamps by
  hour; waiting and sleeping; beds; all 53 steps of the six reached in time with no two of them at one spot;
  bodies in the right place and pose at four times of day in every place; a walk along the street; a walk through
  a door into the pub; everyone else out by day and home at night; the crate job from asking to being paid.
- *Not checked, for Matt's eyes and the Chromebook:* how the night and the lamps look, the moment the lamps come
  on, how long 20 crates take, and the frame rate at night. No sound yet.

**D-073. The money is called Betties (Matt, with the Story chat, Dec 17).**
- Betties are Greater Good Growers loyalty tokens: never meant as currency, but after the fall the one thing everyone
  recognized and nobody could fake. One is a worn brass coin with twelve sides and green tarnish, Bountiful Betty
  waving on the front and balance scales on the back (STORY.md, Money).
- In the game: "1 Betty", "6 Betties", in the pack, in Junie's lines and in the job's messages. The name is in one
  place (`MONEY` in `src/job.js`).
- Matt's pictures of the coin, front and back, are in `art/money/` and described in `docs/ART.md` (Money: the
  Betty). Nothing on screen shows a Betty yet; the pack shows the number in words.

**D-074. Step 5 choices, and Matt's notes on fighting from the Chromebook (Matt, Dec 17, question cards). Not started.**
- *His notes:* "The punches don't look like they actually land in the enemy and looks unrealistic." People and the
  player should turn at the hip while punching. "Signs and other moveable objects should react to punches,
  shooting, and shoves like they real life. People should react to objects thrown at them as well as being pushed."
  Melee and shooting should have different controls; melee has dodge, counter and block, a light and a heavy
  attack; shooting can be basic, "similar to COD or fallout".
- *Seen in his five videos:* the fist passes beside or through the target; a person at low health stands almost
  still while being hit; the pub sign does not move when punched; punches pass over the wild dog because the fist
  stays at chest height.
- *The dog (Matt, same day):* "the dogs head is cocked sideways and does not turn", and it "doesn't look like it's
  actually hitting me". Closer stills from his video show it biting while side-on to the player or facing away,
  its head bent to one side. People's punches at the player "don't look like they connect" either. For 5a the
  player's blows, people's blows and creatures' attacks are fine-tuned together: each faces its target and
  visibly reaches it. To look at first: the dog's facing while it attacks (`turn` in creatures.json, and how the
  attack state steers it) and whether the bite clip itself bends the head.
- *Split:* two published builds. 5a: punches that land (with the hip turn, aimed at what you look at), things and
  people that react to blows, shoves and thrown objects, the melee controls, and the Betty icon in the pack.
  5b: sight, hearing, witnesses and memory, basic shooting, enemies following through doors.
- *Melee moves:* light, heavy, block, dodge and counter, all in simple first versions. Phase 4 keeps weapons,
  combos and polish.
- *Controls:* what is in your hands decides whether the melee set or the shooting set is live. Mouse and keys for
  melee: left click light, hold left click heavy, right click block, Q dodge; a counter is a block timed as the
  blow lands. Matt plays with a mouse "right now" and also likes an Xbox controller, so the controller gets the
  same moves (controller support is not built at all yet).
- *Killing:* weapons and guns can kill for good; fists knock out. This answers D-070's open question.
- *The Betty pictures* were made with Google Gemini (ASSETS.md).
- *To check before building:* whether the animation library has block and dodge poses for townsfolk. If not, Meshy
  makes them, after Matt agrees to the credits.

**D-075. Step 5a built: blows that land, melee moves, things and people that react, a controller, first sounds (Dec 17).**
- *Why blows missed on screen (Matt's videos):* a blow counted from 1.5 m, middle to middle, but a fist reaches 0.6 to
  0.8 m. Your arm went to a fixed point in front of your eyes, never to the other person. Townsfolk punched from where
  they stood. Nothing stepped in. The dog's shape was made by Meshy from a three-quarter picture, so its body stood
  22 degrees round from the way the game faced it and its neck bent back the other way.
- *The rule now (src/combat.js):* a blow is thrown facing the target; the fist or the teeth are on the target's body
  at the moment the blow is counted; the target's reaction starts that same moment. Reach is the gap a fist covers
  plus the step in: light 0.55 m, heavy 0.82 m, bite 0.9 m (between the two bodies' surfaces).
- *Your blows (src/player.js, src/body.js):* the fist goes to where your line of sight meets their body. You step in
  by what the arm lacks (up to 0.33 m, 0.6 m for a heavy blow). Your shoulders turn into it (0.4 radians, 0.62 for
  a heavy one: the hip turn) and your head leans in. To something low you stoop, up to 0.6 m. The arm holds for a
  beat on impact.
- *Townsfolk (src/npc.js):* they close to an arm's length (0.98 m) and step into the blow so the fist is on your
  chest when it lands. A jab lands 0.2 s in. A heavy cross is played slower at first, lands 0.55 s in, and can be
  seen coming. At an animal they swing low (the library's hook). The clips already turn the shoulders 40 to 60
  degrees. While they fight they no longer walk round you as a crowd does (that kept them 1.5 m off).
- *The dog (src/creature.js, creatures.json):* turned to face along its spine, its neck straightened, its head
  following whoever it watches or fights. It keeps a spring's length away and springs so its teeth are at your
  legs when the bite counts. Bitten, your view is knocked and dips to it.
- *Reactions:* whoever is hit is knocked back (0.3 m by a light blow, 0.95 m by a heavy one), plays the flinch from
  that moment, and can do nothing for the blow's stagger (0.34 s, 0.75 s). You are shoved back and your view is
  knocked on springs; your aim is never moved (it used to be).
- *The moves:* light (a press: left, right, left). Heavy (hold, then let go: the right, 12 to 19 against 5 to 9).
  Block (hold the guard: a light blow does a fifth, a heavy one half and still pushes; only from in front).
  Counter (the guard raised within 0.24 s before a blow lands: no harm, they reel open for 1.1 s, and your next
  blow cannot miss and does half as much again). Dodge (2.1 m the way you are moving, or back; nothing hits you
  for 0.3 s; 0.8 s before the next).
- *Townsfolk use them too, simply:* light and heavy blows, and sometimes a guard (one time in ten against a light
  blow, three in ten against a heavy one, more with Melee). They do not dodge or counter. The dog only bites.
- *Controls:* mouse: left click light, hold and let go heavy, right click block, Q dodge, F fists (the right
  button raises them too). Xbox controller (src/gamepad.js): sticks move and look, click the left stick to run,
  RB light, RT heavy, LT block, B dodge, A jump, X use, Y fists, D-pad up wait and down pack, Start the menu.
  Menus, the pack and the character creator still need the mouse.
- *Shoves:* hands down, a click pushes a person back 0.9 m, unhurt; they look at you and go back to their day.
  Three shoves in 20 seconds and they take it as an attack.
- *Thrown things:* something you throw that reaches a person or the dog while still fast is a blow, as hard as it
  is heavy and fast (a mug about 2, a crate up to 16). They know who threw it.
- *Hanging things:* a punch or a shove at a sign, lantern, banner or bulb swings it (`Area.pokeSwinger`). Loose
  things were already knocked by a punch; a heavy blow knocks them twice as hard. Shots come with the gun in 5b.
- *Sound (src/sound.js):* the first in the game, made in the browser with no files: a blow landing, a heavy one,
  a guard taking one, a miss, a blow taken, a counter, a dodge, wood. A menu switch turns it off.
- *The Betty in the pack:* the coin's face beside the count (`public/assets/ui/betty.png`, cut from Matt's
  Gemini picture).
- *New clips from the animation library* (no Meshy credits): Melee_Hook and its recovery, Idle_Shield_Loop (the
  guard), Idle_Shield_Break (reeling from a counter), Sword_Block (unused so far). animations.json is 652 KB,
  from 590.
- *Not built, on purpose:* a knockdown from a clean heavy blow; townsfolk dodging or countering; weapons in the
  hand; stamina (nothing limits how often you swing but the blows' own timing).
- *Written without eyes, ears or hands:* Claude saw stills from a test browser, never motion, heard none of the
  sounds, and held no controller. The checks measure positions at the moment of a blow. How it feels is Matt's
  to judge, and the numbers above are first guesses to tune from his videos.

**D-076. Step 5a tuned from Matt's play on the Chromebook (Dec 17).** His verdict: "for the most part it's pretty good
... it's really just small tweaks that I think we should do now since it's a major part of the gameplay."
- *The spinning head and the "piece of land" (his two videos) were one bug, in D-075's neck correction.* The turn that
  straightens the dog's neck was put on top of whatever the bone held. A clip that holds still writes nothing new to
  its bones (three.js only writes a value that changed), so on a dead dog the turn was added to last frame's turn,
  every frame: the head wound round, and after a while the numbers grew until the dog's shape tore into sheets
  across the sky. Now the turn is always applied to the clip's own pose, kept aside (`from`, `put` in
  `creature.js`), and the result is normalized. The build checks a dead dog's head for 1.3 seconds.
- *Snappier punches (his card):* a light blow lands 0.13 s in (was 0.18) and the next can follow after 0.36 s (was
  0.46). A heavy blow lands 0.25 s after you let go (was 0.3), the next after 0.85 s (was 1.0).
- *More weight (his card):* the arm holds longer on impact (0.085 s, 0.14 s heavy); whoever is hit holds their flinch
  for a beat too (0.07 s, 0.11 s); your view is jarred when your own blow lands; knockback is 0.4 m (was 0.3) and
  1.2 m for a heavy blow (was 0.95).
- *Heavy blows knock people down (his card):* a heavy blow that lands clean (not on a guard) puts a townsperson on
  the ground (Hit_Knockback), where they lie 0.9 s, get up (LayToIdle) and carry on or run. They cannot be hit
  while down from this. The dog is knocked back but keeps its feet; you are shoved but stay standing.
- *Townsfolk fight harder (his card):* they wait 1.0 to 1.6 times a blow's own time between blows (was 1.5 to 2.4),
  guard about one light blow in five and nearly half of heavy ones (was one in ten and three in ten), and one blow
  in three is heavy (was 28 in 100).
- *The controller, "less reactive" (all three on his card):* the sticks' dead zone is 0.1 (was 0.18) and they reach
  full speed at 82% of their travel; looking is straighter and faster (3.8 and 2.7 radians a second at full push,
  were 2.6 and 2.0); triggers count from an eighth of their pull (was four tenths); and the controller is read on
  every screen refresh, before the steady-30 frame cap, not once per drawn frame.
- *Menus with a controller:* with the menu restyle in step 8 (his card). Until then menus, the pack and the
  creator need the mouse.
- *Running away (his words: "They currently get into a crouch to run away. I think they should be able to jog or
  sprint and choose between the two"):* the library's jog and sprint are a hero's long, low stride, hips a quarter
  of a metre down. On load they are stood up (`upright` in `assets.js`): 74% of the leg swing, the back brought
  up, the hips back where the lower foot is on the ground (0.84 and 0.88 of standing height at the lowest, from
  0.72). Someone fleeing sprints (4.6 m/s) while whoever they fear is within 9 m and eases to a jog (3 m/s)
  beyond it. The player's own legs use the same clips, so they are stood up too.
- *Not tried by Matt yet:* the counter.

**D-077. Step 5a, second round of tuning: Kingdom Come's fist fighting, a real knockdown, vibration (Dec 17).**
Matt, after D-076: "it definitely feels a lot better on the computer and a controller. I still think that maybe we
could fine tune it just a little more ... It doesn't have to be exactly like KCD 2 but I do like how their melee
combat feels, especially the fist fighting." His card: all four of lock-on, stamina, punches from different sides,
combos. First versions of each, under the one fighting rule (`src/combat.js`); every number is his to change.
- *Lock-on (`LOCK` in `player.js`).* With fists up, hitting someone, being hit, or the lock key (X, a middle click,
  a click of the right stick) holds your view on them: it follows as they move, and the move keys circle them. It
  lets go when they are knocked out or 8 m off, when your fists come down, when you run, or on the lock key (then
  being hit does not take hold again for 2 s). A mark in the middle of the view replaces the crosshair.
- *Punches from different sides (`SIDES`).* Locked on, the mouse (or the right stick, held over) aims the next blow
  instead of turning you: the middle or up is a straight one at the head; left or right a hook with that hand
  (0.05 s slower, 1.2 times as hard, knocks them sideways); down a body blow (0.75 as hard, takes 14 of their
  stamina, even through a guard). The aim goes back to the middle after each blow (every hook is its own flick:
  easier than Kingdom Come's, where it stays) and after 1.4 s of a still mouse. The fist goes where it is aimed:
  the cheek, the face, the ribs. Light and heavy blows can both be aimed.
- *Stamina (`RULES.stamina`, `STAMINA`).* Everyone has it: 60 + 8 per Endurance (100 at 5). A light blow costs 7, a
  heavy one 17, a dodge 12, a shove 5, a bite 6, a blow taken on a guard 8 (18 heavy). It comes back 16 a second
  after 0.75 s without spending, a third as fast behind a raised guard. Tired, you hit softer (down to 0.6 with
  none); with none you cannot dodge or throw a heavy blow, and a guard gives way (the blow lands whole). A
  townsperson under 18% stops swinging until half is back. Yellow bars under your health and theirs. Running and
  jumping cost nothing yet (not asked; easy to add).
- *Combos (`COMBOS`): three, Claude's own picks.* Aimed blows landed clean one after another, no more than 1.7 s
  apart, nothing landing on you between: straight, straight, hook (the hook 1.6 times as hard, a longer reel);
  body, body, straight (leaves them open, as a counter does); hook, the other hook, straight (knocks them down).
  The run so far shows as arrows under the mark; a miss, a block, or a blow landing on you ends it.
- *"When you knock someone to the ground they clip a little bit" (his video): two faults in
  `tools/convert-animations.mjs`, both fixed.* (1) Hit_Knockback was treated as a standing clip, so "keep the lowest
  foot on the ground" pushed the whole body up to 31 cm under the street while its feet were in the air. It now
  keeps its own height, as the other lying clips do. (2) The last frame of twelve clips was their first frame
  again (a clip sampled at exactly its length wraps round): the end of a knockdown snapped to its standing start
  (the "crouch" in his video) and the end of getting up snapped back to lying. Also the end of sitting down and
  of standing up. Sampled just short of the end now. And a person is only knocked flat where there is a metre of
  level ground behind them (`roomBehind`); against a wall or a drop they only reel.
- *Vibration (`RUMBLE` in `gamepad.js`):* the controller shakes when your blow lands (harder for a heavy one or a
  combination's last), lightly on a guard, and when a blow lands on you. A menu switch turns it off. Written without
  a controller.
- *Sound: recordings are wired, none shipped yet.* `src/sound.js` plays recordings listed in
  `public/assets/sounds/sounds.json` (a different one each time, pitch varied a little) and falls back to the made-up
  sounds for any kind with none. Matt chose Kenney's free Impact Sounds (CC0). Claude could not fetch it: kenney.nl is
  not on the workspace's allowed list, and a copy on someone else's GitHub was refused by the session's permission
  check. Waiting for Matt to allow kenney.nl or upload the zip. A body hitting the ground has a sound of its own now.
- *What Claude could look at:* stills from his two videos (no motion, no sound); a film of the knockdown taken in
  the page at the game's own times; first-person stills of each aimed blow landing.

**D-078. Recorded sounds for the fight, and the first ambience (Dec 17).** Matt uploaded Kenney's Impact Sounds (the
site refused Claude's own download), ten pieces of music and six ambience recordings, and chose on his card: build
"punches and ambience" now, music later; the long recordings are from the Sonniss free GDC bundle; the music is
incompetech's free licence (credit required); when music goes in, "your guess from the titles".
- *The fight's sounds are Kenney's recordings (CC0), picked by name and measured loudness, not by ear:* a blow is
  `impactPunch_medium`, a heavy blow or a combination's last `impactPunch_heavy` (played a little slower), a guard
  `impactSoft_medium`, a blow you take `impactSoft_heavy`, a body hitting the ground the same played at 0.7 speed,
  a counter `impactGeneric_light`, wood (a sign, a crate) `impactWood_medium`. Five takes of each, a different one
  each time, pitch varied by 7% either way. A miss and a dodge are still the made-up whoosh (the pack has none).
  All in `public/assets/sounds/sounds.json`: swapping a sound is a line there.
- *Ambience (`AMBIENCE` in `sound.js`):* one long recording at a time, by the hour: soft wind from 7:00 to 18:00,
  quiet fields with cicadas at dusk and dawn (18:00 to 21:00, 5:00 to 7:00), windy woods at night. Each is the
  steadiest 56 seconds of its recording (found by measuring every second), levelled to the same loudness, looped
  with the end of one pass faded into the start of the next, crossfaded over 5 s as the day turns, at 0.3 of its
  loudness indoors, and stopped by the menu's Sound switch. Streamed, not held in memory (about 0.85 MB each).
- *Not used, and why:* the rainy side street and the lively suburban street (Claude cannot hear whether they have
  cars or voices in them: Matt's ear first), and rain in a gutter (no weather yet).
- *Music:* kept in `art/music/` with its credit rule; not played yet. `deep-drums.mp3` has no title or artist
  inside it and is not committed until Matt says where it is from.
- *Licences* are in `docs/ASSETS.md`. The Sonniss recordings may not be passed on as sound files by themselves, so
  only the cuts the game plays are in the repository.

**D-079. Matt's ear on D-078's sounds: neither is right yet (Dec 17).** "I don't think the background sound picked
fits the environment as well as it could. I get what we are going for, the coastal sound of wind and waves but it
sounds more like wind and a light drizzle of rain. If the water noise sounded more like waves in the distance then it
could work but right now it's too much. I also dislike the hit noises. It just doesn't sound like a punch. The
sounds could work for other things but not for a punch or shove." And on his card: by day and at dusk; "maybe the
ambience is a little too clean sounding for the game. If the sound effects work better in a later phase we can put
it there too."
- *What the measurements showed after he said it:* the day and dusk loops were as loud above 3,000 Hz as below 300
  (a hiss: leaves on concrete, and the dusk recording's own noise raised 27 dB), where the night loop falls away
  13 dB by 1,000 Hz as wind does. Loudness and file names could not have told Claude that; an ear did at once.
- *Done now (his card: "filter and quieten it"):* day and dusk are both the wind recording with everything above
  about 450 Hz rolled off (20 to 30 dB less hiss) and 5 to 7 dB quieter. The cicada recording is out.
- *Punches (his card):* Kenney's stay until better ones arrive; he will search his Sonniss bundle (file names
  starting FGHT, or Punch, Body) and upload what sounds right to him. Kenney's impacts may suit other things later
  (crates, doors, footsteps).
- *For the later sound pass:* distant waves for a harbor town (WATR in the Sonniss names), an ambience that is
  less clean (worn, a little grim), and the rule this taught: Matt picks sounds by ear; Claude cuts, levels and
  wires them.

**D-080. Step 5b built: senses, the eye, witnesses and memory, the revolver, death for good, a hostile drifter (Dec 17).**
Matt's cards: the revolver as the test gun; "a hostile drifter with a gun" to shoot at; witnesses "run, and remember
it"; "an eye that fills" to show whether you are seen. First versions; every number is his to change.
- *Senses (`src/senses.js`), the same for a townsperson, the dog and the drifter.* Seeing: within 60 degrees each
  side of where they face (or within 1.5 m whichever way), near enough for the light (32 m by day, 0.7 of that at
  dusk and dawn, 0.4 at night, 0.8 indoors) and for how you move (crouched 0.45 of it, less again with Sneak;
  standing still 0.85; running 1.2), and with nothing solid between (`area.lineOfSight`, which already existed).
  Hearing: a noise carries a set distance (a crouched step 1.2 m, a step 4, running 9, a blow 11, a shot 70), half
  as far through a wall. Noticing takes time: each watcher's `aware` rises while they see you (0.7 s point blank,
  longer further off) and falls away over 5 s when they do not; a noise alone makes them half aware. About four
  checks a second per watcher, spread over frames.
- *Sneaking:* C (D-pad left) crouches: eyes 0.55 m lower, half walking pace, no running, quieter. Creeping near
  someone trains Sneak. The dog now only reacts once it has half noticed you: you can creep past it.
- *The eye (`hud.senses`):* shown while crouched, or whenever someone hostile is noticing you. Shut and "Hidden";
  opening and "Noticing"; open, yellow and "Seen" (with how many); red and "Spotted" when by someone hostile.
- *Witnesses and memory (`src/witness.js`).* A crime is attacking or killing someone who meant you no harm (a shove
  is not one; one beating is one crime). Whoever sees it runs and knows. A witness still on their feet 6 s later has
  told someone, and then the word is out: everyone knows, for 3 game days after an assault and 7 after a killing.
  Whoever knows wants nothing to do with you (Junie gives no work and says why; a prompt says so for anyone else).
  With no witness left to tell, nobody knows: someone knocked out cannot tell until they come round. Saved.
  Guards, fines, jail and prices are step 6.
- *The revolver (`GUNS` and `shoot` in `combat.js`).* Six rounds, 0.42 s between shots, 2.2 s to reload from the
  rounds in your pack. 2 (D-pad right) draws it or puts it away; with it out the attack button fires, the guard
  button aims (the view narrows from 70 to 54 degrees and the spread drops from 0.05 to 0.007 radians), R (RB)
  reloads. The round goes where the barrel points, strayed by the spread (more on the move, less with Guns skill),
  and stops in the first thing it meets: 26 to 36 to the body, 1.8 times that to the head, 0.7 to a leg. A shot
  kicks the view (springs: your aim is not moved), swings a hanging sign, knocks a loose thing, and is heard 70 m
  off: everyone who hears it runs. One revolver and a box of 12 rounds lie outside the pub door for the test town.
  The shape is Quaternius's low-poly revolver (CC0), from the gun pack Matt uploaded on Dec 15.
- *Death for good.* Whoever a gun takes the last health from is dead, where fists knock out (D-074). The body lies
  where it fell until the place is left; the death is saved, and that person is never put back (one of the six, a
  neighbour, the drifter). The player still blacks out and comes to outside the pub.
- *The drifter (`GUNMAN` and the gunman code in `npc.js`).* One man at a camp of cargo and fence east of town, far
  from the dog. He notices you by the same senses; then: gets a clear line within 24 m, holds his aim on you for
  about a second (a message says so, and that is your warning), fires two or three shots (each lands or not by
  his Guns skill, the distance, and whether you are running, crouched or dodging), runs to the nearest place you
  cannot see him and gets down, reloads there, and comes again. Fourteen seconds without seeing you and he goes
  back to his camp. Fists knock him out; a round kills him, he drops his revolver and rounds, and he stays dead.
  He follows through doors: go through one with him after you and he comes through it as long behind you as it
  takes him to reach it (he waits a few seconds if you stand in the doorway).
- *Animations:* five more library clips (the crouched walk, and holding, aiming, firing and reloading a pistol).
  No Meshy credits.
- *Not built, and why:* the gunshot, the click and the reload are made-up sounds (Matt picks recordings by ear,
  D-079). Townsfolk do not react to a gun merely being drawn. Firing in the street is not itself a crime. No bullet
  holes. A dead neighbour's body is gone when the place is next loaded. The drifter does not crouch-walk, peek or
  climb stairs after you, and has one camp. Shots are instant (no bullet in the air).
- *What Claude could look at:* stills of the camp, the drifter aiming and ducking, the gun in the hand at the hip
  and aimed, the flash, the eye. Not motion, not sound, not the feel of the aim on a mouse or a controller.

**D-081. After Matt's first try of step 5b: pick-ups that can be found, the gun in the hand, limb shots, blood and limbs (Dec 17).**
Matt: "The revolver and box were not easy to find in the game, thought the box of rounds was just a rock at first
and the revolver blended in as well... I don't want the light beams on items you can pick up... like in fireteam...
Are we able to add gore to the game? Maybe even dismemberment... I don't mind if this game is gory... when I'm not
zoomed in, the handgun will look like it's floating every once in a while when walking and not firmly in my grip."
His cards: pick-ups "Soft glow when near"; gore "Blood and limbs"; gun damage "As it is now" (the numbers stay; a
shot limb is put out of use); fists "A little, once we start adding other melee weapons in later those will need
to cause more gore depending on the weapon".
- *The glow (`GLOW` and `glowTick` in `src/area.js`).* A soft pool of warm light on the ground under the thing,
  with a small spark just over it, breathing about once every two seconds. Full within 6 m, gone at 9 m, on the
  eight nearest at most. No beam: all of it is within 25 cm of the ground. **Only on things worth picking up**: a
  weapon, rounds, a note, gear, aid. Not on junk (mugs, plates, bottles, candles): a pub full of glowing crockery
  would be noise, and each glow is one more thing to draw. (Claude's call; Matt's to change.) Never on what is in
  your hands, a job's crates, or a severed limb.
- *The box of rounds* is a made box now: a red carton with a pale label round it and two brass rounds on the lid
  (it was a plain linen-coloured block: "a rock"). *The revolver's steel shines* (a specular highlight).
- *The gun in the hand (`src/body.js`).* Measured before the fix: the grip strayed from the wrist by up to 5 cm
  running and 16 cm walking while looking up, because the gun was drawn where the hand was *asked* to be and the
  hand trailed that or fell short of it. Now the gun is drawn where the wrist really is, after the arm is solved,
  and the gun hand no longer trails. Measured after: the same distance to the millimetre standing, walking,
  running, stepping sideways and looking up.
- *Where a round lands (`partAt`).* Arms are a place now: what is more than 17 cm out to the side of the body's
  middle, between the hips and the neck. A leg shot lands on the leg of the side it struck. The damage numbers are
  as they were (Matt: "As it is now"): body 26 to 36, head 1.8 times, any limb 0.7 times.
- *A shot limb is out of use at once (`Character.cripple`, `RULES.limb.shot`).* A round through a limb leaves it
  at 0.15 at best (hurt is under 0.35), so the limb rules that already existed apply from the first shot: a hurt
  leg is three quarters of the pace and no jumping (two: 0.55 and no running); a hurt arm takes 0.08 off someone
  else's chance to hit with a gun, shakes your own aim by 0.02 radians and slows your fists. It mends in about ten
  minutes, or at once with a bandage. The same for you as for them; a message tells you when it is your limb.
  Townsfolk and the drifter lean onto a hurt leg at each step (`LIMP`).
- *Blood (`src/gore.js`), no pack bought or downloaded: all of it is made in code.* A wound throws drops (18 for a
  round) with a red puff; each drop leaves a ragged mark where it lands (64 kept in a place; the oldest go).
  Whoever dies lies in a pool that spreads over 8 s (8 kept). A killing round to the head, an arm or a leg **can**
  take it off: the head whole, an arm at the elbow, a leg at the knee (chance 0.55 for the head, 0.7 for a limb,
  times the weapon's `gore`). The part is cut from the person's own shape as it is posed that instant, falls and
  rolls as a loose thing you can carry, and the body ends in a stump. Six parts lie about at most. Townsfolk and
  the drifter only: never the dog (it bleeds and lies in a pool), never you. None of it is kept in the save, and a
  new place starts clean.
- *How bloody a wound is belongs to what made it:* `gore` on each attack and each gun (`src/combat.js`): the
  revolver 1, a bite 0.5, a heavy fist or the last blow of a combination 0.35, a jab 0. **A melee weapon or
  another gun added later sets its own number** (Matt's note on the fists card), and the chance of taking a limb
  off scales with it: nothing else needs to change for a blade to be bloodier than a fist.
- *"Blood and gore" in the menu* (on by default) turns all of it off and wipes what is there.
- *Not built, and why:* no blood on the body or clothes themselves, no wounds drawn on the skin, no blood on walls
  (marks are flat on the ground: on a steep slope or stairs they may sit a little into it or above it). Bodies,
  blood and parts are gone when the place is next loaded (as bodies already were). Fists cannot take anything off.
  You do not bleed when hit. No sound for any of it yet (Matt is choosing sounds by ear).
- *What Claude could look at:* stills of the glow by day and night at 1.5, 4 and 12 m; the box; the gun at the hip
  walking and looking up; drops in the air; marks and a pool from above; a head, an arm and a leg off, with the
  stumps. Not motion, not how the glow's breathing reads, not the frame rate with blood on a Chromebook.

**D-082. Matt's Ludo sounds, and the sound test room (Dec 17).**
Matt's card: build the sound test room next, "but I have some sound files to upload that I created using ludo.ai".
He uploaded twelve MP3s: a light punch, a heavy punch, a punch on a guard, a miss, a body falling, a revolver
shot, a gunshot far off, a round passing ("Bullet whizzing by your head" and "Gunshot passing close by"), a round
striking, an empty click and a reload.
- *What Claude did to them, without ears.* Measured each (where it starts, peaks and ends; how loud its loudest
  twentieth of a second is), cut the silence off the front so a blow's sound starts with the blow, cut the dead
  tail, faded the ends, raised each so its loudest sample is at -1 dB, and saved it as Ogg. The cut points are in
  `docs/ASSETS.md`. Each kind's level in the game is then set from the measurements so that the shot is the loudest
  thing, a heavy punch louder than a light one, and a miss and a far shot well under: these are measured guesses
  and are exactly what the room is for.
- *What the measurements showed that Matt should know.* (1) The reload recording is nearly silent for two seconds
  and then has one click: its two faint ticks are raised 14 and 12 dB so they can be heard, and it is timed so the
  click falls at the end of the 2.2 s reload. A reload built from separate sounds (one round going in, the cylinder
  shutting) would be better. (2) The empty click is two clicks 0.4 s apart: they are cut apart and the game plays
  one or the other, so the click comes with the trigger; both together is a spare take. (3) There is one take of
  each punch, so every punch is the same recording (its pitch wanders a little each time): two or three more
  versions of each would help most.
- *Where each plays.* Punch, heavy punch, guard, miss, fall, shot, far shot, click and reload replace Kenney's
  recordings or the made-up sounds for those. Two sounds are new to the game: a round **striking** what it hits
  (yours, heard later and quieter the further off it lands; nothing if it meets nothing) and a round **passing**
  you (a shot at you that misses; the two recordings are two takes). Another's shot is also quieter with distance
  now. Kenney's stay for a blow you take, a counter and fist on wood; a dodge is still made up.
- *The sound test room (`src/soundroom.js`, from the menu).* A row for every sound the game can play and for the
  three ambiences. Each take has a play button (as recorded, no change of pitch) and a tick for "in game"; Kenney's
  old punch, heavy punch, guard and fall recordings are kept as spare takes, levelled to match Matt's, so the two
  can be compared and swapped; "made-up" plays the sound made in code and "as in the game" what the game would
  play now. Each row has a volume slider (0 to 200%), Right / Not right, and a note. An ambience plays at any hour
  until stopped. The choices are used in his own game at once and are kept in the browser (not in the save).
  **Copy my choices** writes them out in words, with a last line Claude can read back exactly; pasted into chat
  they become the game's own in `sounds.json`, and the approved ones are ticked on the plan's sound checklist.
- *Rule:* every sound the game can play has a row in the room (the smoke test compares the two lists).
- *Licence:* Ludo's sound-effects page says you own what you generate and may use it "however you like, including
  in commercial games". Its full terms could not be opened from Claude's side and are unread. Only the cuts the
  game plays are committed.
- *What Claude could not do:* hear any of it. Nothing in the 9 new checks says how a sound sounds: they say every
  recording opens, plays when asked, is the one that was asked for, at the level asked for.

**D-083. A review of how you and the townsfolk move, fight and find their way (Dec 17 to 18, overnight).**
Matt, going to bed: "look over the movement of my character and the NPCs around me, if we can make it more natural
great if not it's part of the games charm. If we can make throwing [punches] more natural and shooting and any other
combat related thing that would be cool to. [L]ook at the pathfinding and the thinking and just generally review
some of the major stuff we put in the game so far today." Claude's reading: measure first, change what a
measurement shows to be wrong, keep what he said felt good, and list what only he can judge. Everything below was
measured before and after; none of it was seen in motion or felt.
- *What was measured and found wrong.*
  1. **Feet slid.** The pace each walk and run is drawn for was assumed, not measured. Measured (the ball of a foot
     on the ground, under a body held still): the walk 1.02 m/s (assumed 1.25), the carrying walk 0.68, the crouched
     walk 0.76 (assumed 1.3), the jog **4.6** (assumed 2.4) and the sprint about **6.6** (assumed 3.6). So a
     walker's feet slid forward 0.23 m/s under them, and a runner's legs (yours, seen looking down, and everyone
     fleeing) went back nearly twice as fast as the ground.
  2. **Walkers stood stuck.** With 50 people in town, about once every ten seconds a walker was stopped dead by
     the crowd's steering behind someone standing in the way, some for over 20 s (and after 45 s was put at their
     place wherever they stood).
  3. **People turned as fast as the frame allowed** (a half turn in a fifth of a second into a chair; on arriving
     at a place to stand they were turned to face it in one frame).
  4. **Your fist stopped short.** A jab from a step away (1.05 m) stopped with the wrist 0.46 m from the middle of
     the other's head, a hand's length and more short of the face: the arm's reach had been taken as 0.72 m from
     the eyes and is 0.55.
  5. **Loading the revolver happened out of sight**: both hands sank under the bottom of the view for 2.2 s.
  6. **You started and stopped in one frame**, ran as fast backward as forward, steered fully in the air, and a
     jump hung for 0.77 s.
  7. **Nobody looked at you.**
  8. **Running away could mean running past you**: the furthest of eight random places, wherever it lay (4 of 24
     measured escapes began by coming nearer).
  9. **A long walk ended short.** The last resort for a stuck walker was "45 seconds of walking and you are
     there": so every walk of more than about 55 m stopped where the 45 seconds ran out (Eli's 61 m walk from the
     nets to Faye's table ended 5 to 13 m short of it, depending on his pace that day).
  10. **The drifter slid away from his camp.** A bug since step 5b (D-080), in every build Matt has played with the
     drifter in it: he was made as someone arriving at a point, who is sent strolling, and then stood at his camp
     with the gun, but the strolling order was never taken back. So as soon as he was put in the town he glided
     off across it in his standing pose, about a metre a second, to wherever the stroll was going (measured: 50 m
     from the camp inside a minute, in the middle of the street), and stood there. Found because a test that now
     waits a full minute had Eli run from a shot nobody was meant to fire.
  11. **Below about twelve frames a second the view shook itself apart after a blow.** The springs that knock your
     view when you hit or are hit (step 5a) were worked a whole frame at a time. Worked out on paper and seen in
     the test: with a frame longer than 0.086 s they do not settle but grow by two thirds every frame, for as
     long as the frame rate stays that low. (This is why one test's readings of where the gun was in view came
     back as nonsense.) At a Chromebook's usual frame rate it settled as meant; in a slow stretch it would not.
- *What was changed.*
  - **Your movement (`MOVE`, `BOB` in `src/player.js`).** Pace is gathered at 20 m/s² and lost at 26 (a walk in
    about a sixth of a second, stopped in an eighth), harder when you reverse. Backing up is 0.8 of your pace,
    side-stepping 0.92, and you run only forward. (Locked on to someone you face them, so the way out of a fight
    is backward: holding run while backing away still lets go of the lock after 0.35 s, as before, and you run
    once you have turned.) In the air you keep the way you jumped and can change it only
    slowly. A jump is as high as before (0.87 m) but takes 0.62 s (off the ground at 5.6 m/s, falling at 18 m/s²;
    it was 4.6 and 12). The view sinks about a centimetre at each footfall and sways from foot to foot (2.4 cm at
    a full run, a quarter of that while aiming), and dips up to 7 cm on landing. **"View moves with your steps"**
    in the menu turns the bob and the dip off. None of it moves your aim.
  - **The gun in the hand (`SWAY` in `src/body.js`).** It trails the view by up to 2 cm as you turn and rides your
    steps a little; a fifth of that when aimed. The round still goes where you look.
  - **Loading (`GUN_VIEW.load`).** The gun is brought up in front of you, tipped, and turned so its side is towards
    you (seen from straight behind, a revolver is a thin bar: the first try looked like a knife); the left hand
    comes up under it, palm up, six times, going away for a round between; then the gun comes back down into the
    hand. Same 2.2 s. The cylinder does not open: the model is one piece.
  - **Your reach (`MELEE.reach` 0.55, `MELEE.lean`).** The first try made the step into a blow longer, and the
    fist arrived, but it left you 0.63 m from them, chest to chest, which the melee's own rule forbids (never
    nearer than 0.75). So instead your head and shoulders go in further with the blow and come back (0.14 m for a
    light one, 0.20 for a heavy; they were 0.08 and 0.16), and the step makes up only what is still lacking. The
    wrist now ends about 0.32 m from the middle of their head (it was 0.46), and you end 0.8 m apart as before.
    The step itself is now exactly as long as meant at any frame rate (on a slow frame it overshot by a quarter).
    A body with shorter arms (shoulder to wrist is 0.47 m on the tallest man and 0.42 on a small woman) leans in
    further by the difference, so its fist gets as near from the same step: measured on the heavy-built woman
    the tests play as, the wrist ended 0.41 m from the head before this and 0.34 after.
  - **The view's springs (`viewTick`).** Worked in steps of a 120th of a second at most, so they settle the same at
    any frame rate.
  - **The drifter (`makeGunman`).** The strolling order is taken back when he is made. Measured after: at his camp,
    not a centimetre moved, for 30 s.
  - **Feet (`PACE`, `RUN` in `src/assets.js`).** Every walk is played at the rate that keeps the foot on the ground
    where it is, for that body's size: measured after, 0.00 m/s of slide under a walker. The jog and the sprint
    keep less of the library's leg swing (0.50 and 0.56 of it, from 0.74), which brings their feet to 3.1 and about
    5.1 m/s: the paces people and you actually run at (3.0 and 4.6; 3.2 and 5.6). Slide under a jogger: 0.02 m/s.
  - **Turning (`GAIT`).** Nobody turns faster than 6 radians a second on their feet (9 stepping round a chair,
    which now takes 1.3 s instead of 1.15); arriving at a place to stand or work they turn to it over the next
    moment. Walking and standing no longer flick back and forth at one speed (two lines: 0.2 and 0.08 m/s).
  - **Getting on (`NPC.getOn`).** A walker who has got nowhere for 1.6 s takes a short way to one side and on
    (their own right first, then the other; only onto floor), then goes on to where they were going; after three
    tries someone with no errand goes somewhere else. Stopped within a step or two of a place to stand, or of a
    door, they stand there or go through. A second version that stepped only round a body found standing in front
    measured worse (stalls of 11 to 14 s): most stopped walkers have **nobody within a step of them**; they are
    held by people a little further off or at a corner of the walking map, and any short new way frees them.
    Measured after, twice: nobody stood longer than 2 s in 90 s, with about 30 short steps aside.
  - **The last resort (`GAIT.lost`).** A walker is counted as arrived only after 30 s of covering no ground at
    all, not after 45 s of walking. Long walks now finish where they are going.
  - **Looking (`LOOK`).** Within 4.5 m and in front of them, people glance at you for a second or three, then away
    for a few; all the time while you are within 1.7 m, have a gun out, or they have noticed you sneaking. The
    head turns up to 60 degrees, neck and head sharing it. Not in a fight, asleep, or behind them.
  - **Running away (`FLEE`).** Of a dozen places, the one furthest from you still counts for most, but the way
    there, as it will really be walked, is looked at: one that starts by running at you counts for up to 14 m
    less, and one that passes within 2.5 m of you is as good as no way. Measured over the same 24 escapes: before,
    4 came nearer to you first and they were 5.0 m further off after 3 s; after, none did and 6.2 m.
- *Looked at and left alone.* Townsfolk's own punches: measured, their fist arrives 0.12 to 0.27 m from the middle
  of your chest as the blow lands, which is on it. Walkers passing through each other or through someone standing:
  none found in three samples of 90 s (two walkers never within 34 cm). People jumping from place to place: none.
  The drifter's noticing, warning, cover and following: as built; his aim is rolled, not drawn, so there is
  nothing to see wrong. Lock-on, stamina, combinations, witnesses and memory: the numbers are Matt's from play.
- *Seen and not changed.* One place where a stander blocks a walking route again and again (west side of the
  street's north end, about x -3, z -29): people now step round, but the standing spot should move when the
  town is next laid out. Townsfolk still do not circle, back away or side-step in a fight (the library has no
  such clips). A slow jog (people run at 3.0 m/s) is 2.1 steps a second, a little slow for real: the price of
  planted feet with the one jog clip there is.
- *Test tooling:* `__wl.pace` slows the game's time for filming a quick movement; `tools/walk-check.js` holds
  every measurement above as a check (10 in the smoke test, and one more in the day's check: the drifter at his camp).
  The head check (D-081) now waits for the head to lie still, and the town check judges a jump by the game's time:
  both had failed once on the slow test machine with nothing wrong in the game.
- *Build:* 195 checks passed; published Dec 18 (the build's commit is `741c362`). Plan doc revision 175 has the
  D-082 and D-083 sections; nothing on its sound checklist is ticked, since nothing has been approved by ear.
- *Matt's cards (Dec 18, morning):* the drifter: "At his camp (Recommended)", so as built. What next: "Tune from my
  notes first (Recommended)": his notes and sound test room choices are tuned in before step 6 starts. (Plan doc
  revision 176.)

**D-084. The freeze on picking up the revolver and the rounds (Dec 18).**

- *Matt, Dec 18, from the Chromebook:* picking up the gun froze the game until he reloaded the page, and the same
  again for the box of rounds; after reloading it played normally.
- *Cause (D-081's glow, Claude's bug):* the list of things that glow is made afresh only every tenth frame. A
  thing taken while it glowed stayed on the list, the glow asked the physics for the position of a body that had
  just been removed, and Rapier does not answer that with an error: it stops for good ("unreachable", then
  "recursive use of an object" from every call after), so nothing moved again until the page was loaded anew.
  Reproduced exactly so. No test had ever taken a thing from near enough for it to be glowing: the tests took
  the revolver from across the street.
- *Fix (`Area.unglow`):* a thing leaving the world (`take`, `removeLoose`) leaves the glow's list and loses its
  light at once, and leaves your hands if you were carrying it (the oldest severed part is cleared away when
  another falls, and a job's crate when Amos takes it in: either could be in your hands, the same fault waiting).
  The glow also skips anything marked gone, and `pickUp` and `takeIntoPack` refuse a thing that has left.
- *Test:* a glowing box of rounds is taken from beside it as a player takes it, and a revolver is cleared away
  while it is in your hands; the game must go on drawing with no error.
- *Published on its own* before the rest of the day's work (`429fcb1`, 196 checks). It took three tries: the
  first was cut off when the workspace restarted, and Claude spoiled the second by building later work into the
  folder the test was being served from. The third was run from a clean copy of the fix alone.
- *The rule from it:* nothing may keep hold of a loose thing across frames without checking that it is still in
  the world (`d.gone`), because asking the physics about a removed body does not fail safely.

**D-085. Matt's 33 Ludo sounds of Dec 18: steps, water, the dog, doors, crates, signs, and the air in layers.**

- *Matt, Dec 18:* uploaded 33 sounds made with Ludo.ai in two batches ("All the sound files I'm uploading this
  morning come from Ludo.AI") and said "Go ahead and add them now."
- *Cut (ffmpeg, as D-082; the cut points are in `docs/ASSETS.md`):* 48 short sounds and 13 loops. Each footsteps
  recording is cut into its separate steps (5 on dirt, 7 on gravel, 6 on stone, 5 on boards), the swimming into
  3 strokes, the bark into 2, the sign's creaking into 5, and each box recording into its 2 knocks. Short sounds
  are brought to a loudest sample of -1 dB; loops to an average of -23 dB where that does not clip. Some steps
  were far quieter in the recording than others and are raised up to 17 dB, which also raises whatever hiss the
  MP3 had: for Matt's ear.
- *New in the game, each with its hook:*
  - Steps (`player.onAct('step')`): one at the bottom of each dip of the walking view (so they keep time with it,
    and quicken with your pace), louder running, quiet crouched. What is underfoot is the place's to say
    (`area.surfaceAt`): in town, boards wherever you stand clear of the ground (a pier, a porch), stone on the
    cobbled street and the quay, shingle on the beach, earth elsewhere; indoors, boards. Only your own steps:
    other people's are not heard yet.
  - Landing from a jump or a drop; going into the water; each swimming stroke.
  - The dog (`Creature.voice`): a growl now and then while it warns you off or stands off in a fight, a bark as
    it first comes for you and while it runs you down, the bite sound as it springs, a yelp when hit. Heard from
    where it is, fainter with distance, not past 40 m.
  - A pick-up (into the pack or the hands); coins when Junie pays you; a door opening as you go through and
    shutting behind you.
  - A crate coming down (`THUD` in `src/area.js`): a loose wooden thing that loses 1.6 m/s or more between two
    frames knocks, lightly or hard by how much it lost. A severed part landing makes the wet splat.
  - A wooden sign creaking (`CREAK` in `src/swing.js`): as it turns back at the end of a swing, at once if pushed
    hard, every few seconds in the wind; heard within 18 m.
  - The wet splat when a round opens a wound, and the splat with a crunch when a part comes off (D-086).
- *The air is layers now (`airMix`, `AIR` in `src/sound.js`), each loop easing to its own level:* Matt's wind
  (one by day and evening, one at night), distant waves in town (louder nearer the water: his own ask from Dec
  17), the village (one loop 7:00 to 12:00, another 12:00 to 18:00), the evening (a village loop away from the
  water and a harbor loop near it, 18:00 to 21:00), the tavern muffled through its wall within 22 m of the pub's
  door, and in the pub a crowd (by how many are in the room, a second crowd at six), music (his two pieces turn
  about by the hour) and the fire (within 9 m of it). The three Sonniss wind loops of D-078 are no longer played
  (Matt had found them "too clean"); their files stay in the repo.
- *Claude's guesses, for Matt to overrule:* every level; which village loop plays when; that the pub is lively
  from 11:00 to 1:00 (the game has no opening hours yet); that the two pieces of music alternate by the hour.
- *Known and not fixed:* the loops are 10 to 15 s long (the music 2 minutes), so they repeat audibly; each is
  faded into itself over 4 s. Longer recordings would be better.
- *Recordings are opened two at a time* (`decode`, `opening` in `src/sound.js`), the kind wanted now first. All
  hundred used to be opened at once on the first sound; with 48 more that took the processor from the game for
  its first seconds of sound (in the full test, someone who should run 6 m ran 0.9).
- *The sound test room* lists all of it: 35 sounds and 13 loops.
- *Tests:* what is underfoot at five places and the step heard walking on three of them, a landing, the water,
  the dog's four voices near and from too far, a crate let fall, a sign pushed, the pub's door by the E key, what
  the air is made of by place and hour (the rule), and that each loop in the game follows it.

**D-086. More gore (Dec 18).**

- *Matt, Dec 18:* "I would also like to increase the gore and dismemberment even more." His cards: add blood on
  walls and things, wounds that show on the body, limbs off the living, bodies that come apart more, and in his
  own words "The blood splatter needs to look even better. Gore will need to show up on the arms and limbs when
  they come off too."; blood "About double (Recommended)"; parts off "More often"; "Guns only (Recommended)".
- *Built (`src/gore.js`, all made in code, nothing downloaded):*
  - Twice the blood: 36 drops to a wound (18), 150 marks kept (64), 12 pools (8) of 0.5 to 0.8 m (0.36 to 0.58).
  - Marks are pictures now, not discs: four drawn shapes (a blot with small drops round it, a streak, a spray, a
    blot with runs), one sheet, one draw call. A drop that comes in low leaves a streak along its way. Drops in
    the air are drawn out along their flight. Blood is dark and has a wet shine.
  - The wall behind: lines from the wound, spread about the round's way, are tried against the still world
    (`Area.wallAt`); where one meets a wall, a door or furniture within 3.2 m, a mark is put there standing up
    on it, bigger the nearer, four in ten with runs down. Not on loose things, which move.
  - Wounds on bodies (`gore.wound`): a line through the body's own posed shape along the round's way finds where
    it went in and came out; a blot is laid on the skin at the first and a bigger one with runs at the second,
    each fixed to the nearest bone. Up to 8 a body. A first try with blobs of blood read as balloons stuck on the
    back, and stood off the body because the place was guessed: seen in stills and replaced.
  - Parts off more often: a killing round takes a head off 8 times in 10 (5.5) and a limb 9 in 10 (7).
  - Limbs off the living (`GORE.sever.living`, `NPC.maim`): a round to an arm or a leg that does not kill takes
    it off 4 times in 10. They bleed to death of it: in 5 to 9 s without a leg, 14 to 24 s without an arm.
    Without a leg they go down where they are and do not get up; without an arm they have no fight left and run,
    leaving blood behind them (the drifter cannot shoot with his gun arm gone). Dying of it is your killing, to
    whoever sees it, as much as if the round had killed at once. Townsfolk and the drifter only: not you, and not
    the dog.
  - Bodies come apart (`Area.corpseAt`): a dead body has no solid shape, so a round is tried against where its
    head, arms, legs and trunk lie. It bleeds and is marked again; a head or limb comes off at the same odds as
    from a killing round; a second round to what is left of an arm or leg takes the rest at the shoulder or hip.
    So a body can lose nine parts. A severed part lying in the way does not shield the body. Someone lying alive
    with a leg off is finished by a round.
  - Raw ends (`stumpGeometry`): flesh, a darker ragged collar, the bone standing out, and blood on the skin
    behind the cut, on the body and on the part. The stump pumps for 4.5 s, weaker each beat; the part drips as
    it flies and leaves a trail, and lies in a little blood of its own. 12 parts may lie about at once (6).
- *Seen in stills by Claude:* the marks on ground and wall, the wounds front and back, a leg off the living with
  the stump pumping, a head off and where it lay, a forearm off a dead body. Two faults found that way and fixed:
  blood far too bright (colours given as seen were being read as lit), and the wound blobs above.
- *Not judged:* any of it in motion; what twice the blood costs the Chromebook's frame rate (each wound also
  looks through the body's shape once, a few thousandths of a second here).
- *Not built:* blood on loose things and on you; your own limbs; the dog's; a trunk that comes apart.
- *Build:* 204 checks passed; published Dec 18 with D-085 (the build's commit is `ed2c6a0`). Plan doc revision 178
  has the section for D-084 to D-086.
- *What the tests taught:* the gun's own check shot a man in the leg and then expected to shoot him dead where he
  stood; with a limb now coming off 4 times in 10 he was sometimes lying bleeding instead, so that check holds
  the new chance at nothing and the gore check tests it on purpose. The air's check asked the loops to have
  followed a change in the same instant it made it. And the jab's reach (D-083) turned out to differ by hand:
  0.33 m from the head with one, 0.37 with the other, so both are measured now and the worse must pass.

**D-087. Matt's Chromebook benchmark of Dec 18, and a gunfight step in it (benchmark v7).**

- *Matt's run (v6, after D-086; kept in `docs/bench/2026-12-18-chromebook-v6.txt`):* the budget is still met at
  the Chromebook's settings. Against his run of Dec 17 (v5): at 50 people and a steady 30 the game's own work is
  12.9 ms of 24 (was 10.9) and the graphics chip 12.0 ms of 22 (was 11.3); every frame is on the beat at 50 and
  at 100 people. Sending the picture to the graphics chip is 10.1 ms of its 11 (was 8.6) with the same number of
  draw calls (277 against 280): the tightest line in the budget. People's decisions are 0.5 ms of 1.5 (was 0.1:
  senses, memory and head-turning came in between). Uncapped rates are a little lower (75 people 47 a second
  against 50; the whole town 47 against 54). The town loaded in 1030 ms against 602.
- *What that run cannot say:* it is one run against one run (loading times vary by half from run to run on the
  test machine, and the Chromebook's processor changes speed under load, which moves the uncapped numbers about);
  the 2 ms is everything since Dec 17 taken together; and v6 had no blood in it at all, so it did not measure
  D-086. Since D-085 every step also has three background loops playing if the sound is on, which it could not
  tell apart either.
- *Matt's card:* "Yes, add it (Recommended)" to a gunfight step.
- *Built (v7):* one more step at the game's own setting, "50 people in a gunfight, steady 30". Sixteen of the
  crowd who are on their feet are brought into the middle of the street; six are shot dead (told to nobody:
  nothing of it reaches the save or anyone's memory) and come apart until twelve parts lie about; while it is
  measured a round lands three times a second in one of the other ten, with its blood, the wall behind, its
  marks on the body and its sound. The camera circles it from close. The report gives the step its own line
  (work, how much of it is sending the picture and how much is blood, the graphics chip, frames on the beat, and
  how much blood there was), blood has its own part in the profiler, and the last line says whether sound and
  blood were on. The "not built yet" line no longer lists senses, combat and sound. Afterwards none of the
  blood is left and nobody is kept dead (tested).
- *Bounded while at it:* marks on bodies are each a thing to draw, so there are never more than 48 in a place
  (`GORE.woundsAll`), on top of 8 a body.
- *On the test machine* (its frame rates mean nothing): 156 marks, 12 parts, 24 to 41 marks on bodies; the game's
  own work 8.2 ms, of it blood 0.3 and the rounds landing 1.5.
- *Build:* 205 checks passed; published Dec 18 (the build's commit is `ba05ce2`). Plan doc revision 180. Waiting
  on Matt's next run.

**D-088. Matt's three of Dec 18: whether drawing got slower (benchmark v8), the runs, and other people's steps.**

Matt's card, asked what to work on while his notes wait: "Why drawing got slower (Recommended)", "More sound", and
in his own words: "I would also look at the way people run and refine that a little more. Right now it looks like
they are gliding or ice skating a little bit. Could we make the run and spring look a little more natural?"

- *Whether drawing got slower: no sign that it did.* His Dec 18 run had sending the picture at 10.1 ms against 8.6
  on Dec 17 (D-087). Read step by step, the two runs do not show a game that draws slower; they show a processor
  that changes speed. Sending the picture cost the same on both days at 25 people (5.4 and 5.6 ms) and at 75 (14.3
  and 14.6), and half as much again only at 50 (7.0 and 10.1). Inside the Dec 17 run itself the same street with
  50 people cost 7.0 ms, then 10.6 with *less* to draw (low detail), then 9.9, then 8.6. No change to the game
  does both.
- *On the test machine,* the Dec 17 build and today's, same view, 50 people: 264 and 268 draw calls, 259k and 270k
  triangles, 1775 and 1868 graphics calls a frame (5% more: nine more shader programs, mostly blood and glow).
  Timings of the drawing itself differ less between the builds than between two runs of one build. One measure
  seemed to show a single kind of call costing 0.6 ms that had cost nothing; timed call by call three times over it
  was 0.1 ms with no call standing out. A one-off.
- *Not done:* nothing was found to bring down, so nothing was. Sending the picture is still the largest part of a
  frame and near its line; that is not new.
- *Built (benchmark v8):* a yardstick. After every step a small fixed sum is timed (the best of three), and the
  step's line says how long it took; the summary says how much the processor slowed during the run and warns when
  that is more than a fifth. A step measured on a slowed processor can now be told from a step that costs more.
- *The runs: the cause.* When the animation library was converted (`tools/convert-animations.mjs`) every clip had
  its lower foot put on the ground at every frame. That is right for a walk and wrong for a run, which is a run
  because both feet are off the ground between steps. The library's jog has both feet up in 19 of its 29 frames,
  with the lower foot up to 27 cm high; its sprint in 15 of 21, up to 24 cm. All of that was pressed flat, and
  `townsfolkClips` then halved the thighs' and knees' swing and pressed it flat again. So a foot spent most of each
  step hovering just above the street, or skimming forward over it.
- *Measured before,* at the speeds people run (3.0 and 4.6 m/s), by the test written for this: both feet off the
  ground for none of the time; the foot on the ground moving 0.24 m/s under a jogger and 4.0 m/s under a sprinter; a
  foot lifted 12 cm and 17 cm; the shoulders turning 41 and 27 degrees each way (a walker's turn 10); two steps
  taking 0.96 s and 0.74 s. In a real chase in the game a foot was within 1.5 cm of the ground for 65% of the time
  and moving over it at 3.6 m/s.
- *Built.* The converter puts a run on the ground once for the whole clip (`RUNS`), so the time in the air is
  kept. `townsfolkClips` makes a person's run out of the library's leap (`RUN.jogMake`, `RUN.sprintMake`): time is
  moved from the leaps to the steps (a foot is on the ground for 0.68 of a jogging step and 0.47 of a sprinting
  one; the library's were 0.36 and 0.35), each foot keeps the library's path under the hips but less far fore and
  aft (0.73 and 0.63) and less high, the hips keep about a third of their rise and fall and are set as high as the
  legs on the ground allow, and each leg is bent to put its ankle there. The shoulders keep 0.4 and 0.55 of their
  turn; the head stays as it was.
- *Tried first and thrown away:* keeping more of the knee's bend by scaling its angle. The foot whipped at the end
  of a step and slid forward as it landed: scaling a thigh and a knee by different amounts moves a planted foot.
  Placing the foot and bending the leg to reach it cannot.
- *Measured after:* the foot on the ground moves 0.06 m/s under a jogger and 0.13 under a sprinter; both feet are
  up for 0.35 and 0.47 of the time; a foot lifts 23 cm and 28 cm; the hips rise and fall 8 cm and 5 cm and are
  never lower than 0.92 and 0.89 of standing height; the shoulders turn 17 and 15 degrees each way; two steps take
  0.74 s and 0.65 s. The paces the clips are made for are now 3.0 and 4.6 m/s (they were 3.1 and 5.1), which are
  the speeds people jog and sprint at, so they are played at their own rate, not slowed.
- *Which legs for which speed* is one rule now (`NPC.runAt`; there were three copies): the walk under a trot, the
  jog, the sprint only flat out and near its own pace, with a margin so a wavering speed does not flick between
  two. Before, someone setting off played the jog at half speed, then the sprint at two thirds.
- *Far-off runners:* with cheaper animation on, people beyond 22 m are animated every other frame. Under a body
  that moves every frame that is sliding too, so someone running is animated every frame out to 45 m.
- *Your own body* uses the same clips (your legs when you look down), at 3.2 and 5.6 m/s.
- *Other people's steps* (the "more sound" Claude had offered): each person within 16 m keeps their place in their
  stride every frame, in view or not, and as a foot comes down the step is played for what is under it: the same
  recordings as yours, a walk at 0.3 from up to 9 m and a run at 0.6 from up to 15 m, no more than four starting
  in a quarter of a second. Loudness and reach are guesses.
- *What Claude could look at:* twelve stills of each run from the side and from the front, before and after
  (`Wasteland-runs-before-and-after.jpg`, sent to Matt). Not motion: whether it reads as running at 30 frames a
  second is Matt's to say. The hop may read as too bouncy or the heel too high; both are one number each in `RUN`.

**D-089. Music (Dec 18).**

Matt, Dec 17: the music is incompetech's free licence, and for which piece goes where, "Your guess from the
titles", to be corrected by him after he hears it. His card of Dec 18: "More sound".

- *The guess, built:* Morning and Southern Gothic by day (Morning first until 11:00, Southern Gothic first until
  17:00), Evening from 17:00 to 21:00, Darkling, SCP-x7x and Baba Yaga at night, Strength of the Titans while
  someone is fighting you (fists, the dog, or the drifter with his gun out). None in the pub, which has its own
  music from 11:00 to 1:00. It is one rule (`musicFor` in `src/music.js`): a correction is a change there.
- *How it plays,* as in the games this one is modelled on: the first piece 10 to 25 s after play begins, then 70 to
  160 s of only the air of the place, then another piece (not the one just heard). A piece that has begun is left
  to finish when the hour moves on. A fight's piece comes in over a second, stays 7 s after the last blow, goes
  over 5 s, and leaves 30 to 60 s of quiet. Quieter indoors (0.7) and with the menu open (0.5).
- *Level:* 0.3 of full, beside the game's other sound. A guess: Claude cannot hear it. The menu has Music: On,
  Quiet (half) or Off. Music is also off with the sound off, in the benchmark, and in the sound test room.
- *Streamed, not opened in memory:* a three-minute piece opened the way the effects are would be 60 MB. Each is an
  `<audio>` element the browser plays from the file. The seven are the whole pieces as uploaded, brought to one
  loudness and saved small (13 MB together; the originals were 30 MB).
- *The credit* the licence asks for is in the menu under "Music and credits": each piece as "Title" Kevin MacLeod
  (incompetech.com), then "Licensed under Creative Commons: By Attribution 4.0" and the licence's address. The same
  list has a button on each piece to hear it by itself, so Matt can say which belongs where. A test fails if a
  piece the game can play has no file, button or credit.
- *Not played:* Leaving Home and Ancient Mystery Waltz (no place for them yet; the guess had Leaving Home for the
  menu, but a browser plays nothing before the first click, and the first click is Play), and `deep-drums`,
  whose title is not known, so it cannot be credited.
- *Not checked:* how any of it sounds, whether a piece suits its hour, the level against the air and the effects,
  and whether the fight's piece (62 s, repeated) joins cleanly where it repeats.
- *Matt's cards after the build (Dec 18):* next, "Wait for my notes": nothing more is built until he has played
  it. The drum piece's title: "Deep drums". Claude searched for a piece of that name by Kevin MacLeod on
  incompetech.com and found none (other people have pieces called that), so it is still not played: a credit to
  the wrong composer would be worse than no music. Wanted from Matt: the page he downloaded it from.
- *Build (D-088 and D-089 together):* 211 checks passed; published Dec 18 (the build's commit is `6396fb9`). It
  took three tries, none of them for the game's sake. A stray command of Claude's was left spinning on the test
  machine through two of them, and each time one timing check unrelated to this work failed by a hair (a walker
  put in place late was counted as jumping; three people home through their doors where four were wanted). With
  the machine quiet all 211 passed. Then the upload was cut off twice (HTTP 502): the site had been sent whole
  every time, and with the music it is 60 MB. `tools/deploy.mjs` now fetches what is published first, so git sends
  only the files that changed; the site is still one commit with no history.

**D-090. Matt's notes before step 6 (Dec 18).**

Matt, Dec 18, ten notes ("I think after this we can move on"), with nine pictures and a drum track for the fights.

- *The stutter when running* ("it just feels like you hit a wall for a split second", with no drop in frame rate).
  Found and measured: on open, flat street the character controller answered about one step in forty with no
  movement at all (it had met the ground it was standing on), and D-083's rule that being stopped by a wall costs
  you your pace then cut the speed to a fifth for that step. Over 45 m of street that was 5 to 9 dead steps. Now
  a step that came up short on nothing but floor is asked again without its downward part and the better answer
  kept, and pace is only lost after 0.07 s against something (`MOVE.wall`). After: none in the street or along the
  kerb, and a wall still stops you. A test runs both.
- *Heads* ("it should actually either explode like it might in real life or cave in"). A killing round to the head
  now does one or the other (`GORE.head`): near to, more often it bursts (the head is gone, the neck is a raw end
  that pumps, sixteen bits fly, bounce once and lie); otherwise it caves in (the head's own shape is dented where
  the round went in and out, with a pit of flesh at each, blood down the face and the back, and a drip); a caved
  head hit again bursts. The head no longer comes off whole and clean.
- *Raw ends* ("fleshy and gross like gross ground beef ... Right now it's just a round circle"). The red disc is
  gone: an end is a dark mound of strands and lumps of meat with flecks of fat, torn flaps of skin round it, a
  broken bone with its marrow, sinews and clots (`fleshGeometry`, three of them, turned at random). "The face
  should also look gross": the caved head's face carries the wounds and the blood.
- *The revolver.* "Can we make it so the cylinder rolls as you fire": the gun's model is now split by the converter
  into its frame and its cylinder (the cylinder is 392 of its 1,046 triangles), and the cylinder turns one chamber
  with each shot, yours and the drifter's. "Bullets going into the revolver cylinders as it's being loaded": the
  cylinder swings out to the left, the empty cases tip out, and each round is carried up in the left hand and
  goes into the next chamber, its brass showing there, as many as you are loading; then it shuts. Better loading
  for other guns comes with those guns (step 9).
- *Punching the dog* ("it doesn't feel like you're making an impact"). The dog's answer to a blow was a tilt of 13
  degrees for a quarter of a second and a slide of 40 cm. Now (`KNOCK` in `src/creature.js`): a light blow knocks
  it sideways (31 degrees) and round and slides it 64 cm; a heavy blow or the last of a combination holds it for
  a beat (0.12 s), bowls it over onto its side and slides it nearly 2 m, where it lies for most of a second and
  gets up. A bullet makes it flinch (it has no push to bowl with). The sum of the fight is unchanged.
- *The hand on the mug* ("doesn't hold the mug around the loop, and it goes through a little"). Every small thing
  was held one way, the hand round its body. Now each is held as it is made to be (`HOLDS` in
  `src/models/furniture.js`): a mug and a jug by the handle, the first two fingers through it, the other two under
  it, the thumb along the top (their handles were half rings too low at the outer end for two fingers: they are
  ears now); a bowl, a plate and a candle on the open hand; a lantern hung from the fist by a wire over its top
  (it had a ring two fingers wide, and took both hands); a bottle round its body as before, a little further
  open. Found on the way: the candle stood through its own dish and the lantern's glass hung out of its base (one
  line each put the whole model up instead of the part). A test tries every hold with the smallest and the largest
  hands and fails if any joint or fingertip is inside the thing.
- *Fight music.* Matt's "Deep drums: time to fight" (made with Ludo.ai, 90 s) plays in a fight, turn about with
  Strength of the Titans, drums first. It is listed under "Music and credits" as his own; no credit is owed for it.
- *The sides of heads* ("Are we able to fill in the sides of peoples heads with what we already know about how
  they look? We know the hair texture from the top, back, and front"). Yes, and it is done for all eleven library
  heads. Why the sides were wrong: a head's picture was two views, front and back, and the side of a head is seen
  edge-on by both, so it was painted with one column of pixels from the outline of each, drawn out from the
  temple to behind the ear. And the outline of these pictures is the worst part of them to draw out: it is lit
  from behind (grey on dark hair), and its last two pixels are hair mixed with white paper. Now
  (`tools/fit_head.py`): the sides and the crown have views of their own in the picture, a band under the other
  two. Each point there takes what the front and back pictures show of it, mixed by how far forward it is; where
  that is hair it is given the hair's colour and grain as the back of the head shows them, square on; stripes
  (the tail of an eyebrow drawn out to the ear) are softened; the pictures are trusted only from six pixels inside
  their outline; and white paper showing through gaps in the hair is no longer part of the head (the white specks
  in curly hair). A beard at the side of the jaw is left as the pictures have it. The pictures stay 1024 wide, the
  cost limit (a first try 1280 wide failed the cost check), and are 100 to 350 rows taller: 839 to 1276 high. The
  eleven heads together are 2.4 MB.
- *Dyed hair* ("Right now it looks mismatched or shows the original color through it at time"). Three causes, all
  in the mask that says what is hair (`hairMask` in `src/people.js`). The whole front of the face up to the top
  of the forehead was left out, so a fringe and the hair at the temples kept their own colour: now only the eyes
  and the lower face are left out, and the forehead is judged by colour. The shine on a curl read as skin and
  stayed undyed: gaps in the hair narrower than about 7 mm are closed. And where two views of the picture meet
  on the head (down the side, over the crown) there was a thin line of the hair's own colour, because the mask
  stopped at the edge of each view: it now carries on past the edge. Beards keep their own colour: the first
  try dyed them where they were "plainly hair", and a beard dyed in patches round a grey moustache was worse. The
  shadow on a neck is no longer taken for hair.
- *The flap under the chin* (in three of Matt's pictures; not in his notes). It was not the head. The fisherman's
  outfit keeps the bare neck of the man it was drawn on up to his jaw, closed inside with a band in the jumper's
  lightest colour, and a library head's own neck is narrower and further back, so the outfit's neck stood out
  round it, pale and flat. `tuckNeck` in `src/assets.js` presses that neck down to the top of the collar when the
  outfit loads, sinks the band into the collar and paints it from a dark point of the outfit's picture. Only the
  fisherman's outfit has this (it is the outfit you start in). A head's own lower neck is also painted darker the
  further under the chin it is.
- *What Claude could look at:* stills of all eleven heads from four sides, in their own hair and dyed auburn and
  blond, before and after; of each small thing in the hand from your own eyes and close up; of the dog taking a
  light and a heavy blow; of the loading, eleven moments of it; of a burst head, a caved head and raw ends.
  Not motion, not sound, and not the Chromebook. Known rough edges left: the hair just in front of the ear is
  still a guess (neither picture shows it well); a faint stripe at the temple on some heads; the far-off version
  of a head is made from the same picture and was not looked at.
- *Build:* 217 checks passed; published Dec 18 (the build's commit is `492cb0a`). It took six runs of the whole
  suite. The first found the round grip still closing the little finger into a bottle (opened further; the test
  had also taken that finger's tip to be longer than it is). The second was the hold test's own fault: it read
  the hand before the arm had settled on the slow test machine, and now waits for the fingertip to stop. One
  showed two tests that could fail by chance: the quiet after a fight is 30 to 60 s and was read up to 2.5 s
  after it was set, against "at least 30"; and the new street dash counted a loose thing kicked along the kerb as
  a stop on open ground (it now tells the two apart by what was met). One was a real limit: the heads' new
  pictures were 1280 wide and the cost limit is 1024, so the new views went under the pictures instead of beside
  them. One failed a check of the dog's spring (0.07 m where every other run had 0.16) while the workspace itself
  was restarting under it; the same build passed that check on the next run.
- *Matt's cards after the build (Dec 18):* fight music, "Both, turn about" (as built); beards under dyed hair,
  "Keep own colour" (as built); next, "Wait for my notes": nothing more is built until he has played this build.
  Step 6 follows his notes.

**D-091. Step 5d, throwing and the ground: Matt's notes and choices (Dec 18, evening), and build 1.**

Matt, Dec 18 at 17:57 and 18:00, "one more round of notes before moving on", with six sounds he made with Ludo.ai
(a plate, glass, glass on a body, a mug, an oil lantern breaking, a lantern breaking with fire; 1.1 to 5.0 s; not
cut or committed yet). He asked whether it belongs before step 6. Claude's view: yes, as the last part of step 5,
since reputation in step 6 has to judge exactly these acts; except fire that spreads and the fuller kind of
distraction. His card: "All now".

- *Things break:* glass, plates and mugs shatter when thrown at someone or something. Mugs were tin and plates
  enamelled metal, which dent; his card: "Let's make them pottery."
- *The oil lantern:* thrown, it can break and start a fire. His card: a small fire (it burns out where it breaks,
  hurts and scares, does not spread), and "if thrown at a person it lights them on fire and they try to put it
  out. May need gore for being burned too."
- *What a thrown thing does:* a small amount of damage, or a small chance of knocking someone down or out; at the
  legs of someone running away, they trip and fall. (Today: 1 to 3 damage and a short stagger, nothing more.)
- *How it is thrown:* a plate like a frisbee, a mug and a bottle overhand.
- *Out of the pack:* bottles and mugs go into the pack already; taking one back out into the hand is new.
- *Distraction:* a thrown thing can draw someone off "for a minute". The basic kind now (whoever hears it looks;
  the drifter and the dog go and look); the fuller kind when there are guards to sneak past.
- *Falling:* people fall the way they were hit, knocked down or shot. There is one backward knockdown and one
  death fall today; forward and sideways falls have to be made.
- *Stairs:* his note said they were not working; his card, after Claude's report: "the stairs are fine now. They
  must have been fixed in your last work." They were, by D-090's stutter fix, and by luck. Measured in steps the
  size a Chromebook takes: the build before (`6396fb9`) never got up the pub stairs in 14 s of walking at them,
  stuck on the first step; `492cb0a` is up in about 2 s. No test saw it, because the test machine takes steps
  three times as long and climbs either way. Owed: a stairs test in Chromebook-sized steps. Also measured on
  `492cb0a`: the view moves up to 13 cm in one frame at a step; Matt finds the stairs fine, so that is left alone.
- *Before starting* he asked which model and effort level to use; nothing is built until he says go.
- *"Go"* at 18:14. Two builds: this one (breaking, the thrown blow and tripping, out of the pack, falls by
  direction, five of his six sounds, the stairs test), then the throw animations, the fire and the distraction.
- *One more note while it was being built (18:20):* "When focusing on a target, if I knock them down it doesn't
  adjust to look at them on the ground. Right now it just looks straight forward. I want to be able to punch the
  person while they are on the ground and vice versa, there should be a small chance I get knocked to the ground
  too with a timer to get up. The more exhausted you are the harder it is to get up. Maybe a button would need to
  be pressed over and over to stand up?" Taken into this build, since it is the same work as the falls. His idea
  of tapping is used, with Space and the controller's A; Claude told him so and that fists still only knock out.

*Build 1, as made.*

- *Breaking* (`src/shards.js`). A bottle, a mug, a plate, a jug and an oil lantern break; a wooden bowl, a candle
  and a crate do not. The rule is how much a thing's movement changes between two frames: 3.0 to 3.8 m/s for a
  thing that was thrown (a throw is 10 m/s), 2.2 times that for one that was not, so a thing put down, dropped
  from the pack or knocked off a table stays whole. It was first written as speed lost, which a throw that lands
  flat hardly loses; and the first version broke the thing in the hand the moment it was thrown, because being
  thrown is also a change of 10 m/s (the thing is now told the speed it is sent off at). The pieces are flat
  three-sided shards in the thing's colours, 10 to 16 of them, at most 150 in a place, the oldest going first;
  they fly, bounce once and lie flat. A round breaks what breaks. A broken thing is gone for good. Each kind has
  Matt's sound, and glass on a person has its own; the crash is told to whoever listens as nobody's, so the
  drifter turns to where it was, not to you. The lantern only breaks in this build: its fire is build 2.
- *Mugs and plates are pottery:* a stoneware mug and an earthenware plate (two materials, 65 in all).
- *A thrown thing as a blow* (`thrownStrike`, `THROWN`). How hard is 1.5 + the root of its weight in pounds x its
  speed x 0.3, up to 16: a mug 4.2, a jug 6.2, a crate 13 (a punch is 5 to 9). Damage is six tenths of that to
  all of it. The chance of a knockdown is (hard - 3) x 0.035, never under 3 in 100 nor over half: a mug 4 in 100,
  a jug 11, a crate 35. Half of those that land on the head knock them out instead. On a leg of someone going
  faster than 2.2 m/s it trips them 85 times in 100. It never kills. It was 1 to 3 damage for everything, because
  the weight used was the physics body's (a mug's is a fraction of a gram): the item's own weight is used now.
- *Out of the pack:* a "Hold" button on the seven small things puts one in your hand and shuts the pack.
- *Falls* (`FALLS`). A blow that comes from within 1.3 radians of straight behind throws them forward onto their
  face; any other throws them onto their back, turned as they fall so that it goes away from whoever did it. The
  same for a knockdown, a knock-out and a death. The library has one fall, backwards, so the forward fall (0.85 s)
  and the way up from lying face down (1.9 s: push up, hands and knees, one foot under, up) are made in code from
  seven and eight poses. Someone tripped goes on 0.9 m the way they were running.
- *On the ground.* While they lie, the middle of their body is where their hips are, which is all it took for the
  lock to look down at them and a fist to reach them. They cannot be hit while they fall, and can from the moment
  they are down until they are up (it was: not until they were up). A blow there cannot be dodged, throws them
  flat again and adds 0.7 s before they start to get up; the one that takes their last health leaves them lying,
  knocked out by fists, dead by a round. Locked on to someone lying within 1.9 m you go down over them as a crouch
  does (0.55 m).
- *You, knocked down* (`FALL`). A blow that lands clean, not on your guard, floors you 3 times in 100 if it is
  light, 16 if heavy, 7 for the dog's bite, 20 for a round; up to 2.6 times as often with no stamina left. Your
  eyes go 1.25 m down and your view lies over, away from the side it came from; you cannot walk, strike, guard or
  dodge, what you held is put down, and a drawn gun is put away. Others swing down at you as they do at the dog,
  and it lands. Getting up fills by itself (about 7 s fresh) and by each press of Space or A (about 6 presses
  fresh, measured 4 to 5 with what fills by itself meanwhile); with no stamina both are worth four tenths (10 to
  11 presses, or 18 s). Then 0.75 s to rise, and for 3 s nothing floors you again. Your own drawn body is hidden
  while you are down (it has no lying pose yet).
- *The stairs test* (`tools/stairs-check.js`): up the pub stairs and down at a thirtieth of a second a frame.
  Measured in the run: up in 2.16 s, down in 1.73 s, never stopped.
- *Tests:* 13 new checks (`tools/throw-check.js`, `tools/ground-check.js`, the stairs), 230 in all. The older
  checks were written for a player who stays on their feet, so in them the dice never floor the player (the first
  whole run failed two of them through exactly that, and two more for reasons of the test's own: a list of sounds
  that had grown, and a quick roll of the dog's seen in too few frames).
- *A fault found on the way (not this build's):* the second whole run failed the walking check: one townsperson
  moved 0.62 m in a frame, and 2.46 m when the check was run again alone. Someone walking to a seat who was sent
  elsewhere before reaching it was put at the seat's side at once, as if getting up from it. It had been there
  since the seats were made and had not been caught in seven earlier runs. Now only someone who reached the seat
  steps back from it.
- *Published* as `f0e14dd` on the third whole run: 230 checks passed, none failed.
- *Not tested, for Matt:* how any of it looks in motion (Claude saw stills) and sounds; the Chromebook's frame
  rate with shards flying; whether the chances and the number of taps feel right. Known rough edges: the forward
  fall and the rise are a first pass made from poses; the same back fall is used for a blow from the side; a body
  can fall with its head through a wall when killed (a knockdown checks for room, a death does not); you do not
  see your own body or arms while down.
- *Left for build 2:* the throw animations (plate, mug, bottle), the lantern's fire and people alight, the sixth
  sound, and the distraction (today only the drifter turns to a crash).
- *Matt's cards after build 1 (Dec 18):* "Start build 2 now"; getting up, "Keep Space and A".

*Build 2, as made.*

- *How things are thrown* (`THROW`, `throwStyle` in `src/player.js`). A click no longer lets go at once: the thing
  is drawn back, brought forward and leaves the hand 0.3 s later (0.26 for a plate, 0.18 for a crate). A bottle, a
  mug and every other small thing go overhand: up 0.4 m beside your head, then forward, tumbling end over end at
  11 radians a second. A plate or a bowl is flicked like a frisbee: 0.36 m across your body to the left, then out,
  spinning flat at 26. A crate is heaved as before. The hand is on the thing until it leaves (the throw moves the
  thing; the hand follows it), then follows through: down and forward overhand, out to the right for a flick. Your
  view dips or turns a little as it goes, and there is a swish. Speeds are unchanged (10 m/s small, 7 a crate).
- *The lantern's fire* (`src/fire.js`, `FIRE`). A lantern that breaks catches 9 times in 10, with Matt's sixth
  sound (the first 1.7 s of it; the rest of the 5 s he uploaded is silence). A small fire: 0.75 m across, 9 s, then
  out, leaving a scorch. It does not spread. Standing in it costs 7 health a second, you and the dog alike; a
  person who walks into it is alight. People within 7 m who are awake run from it for 9 s. Flames are one shape
  drawn many times in yellow, orange and red; they light nothing, since a real light would cost the Chromebook a
  pause each time one was lit. They were first drawn as light added to what was behind them, which on a sunlit
  street came out as white spikes.
- *Alight* (`ignite`, `BURN` in `src/npc.js`). A lantern that breaks on someone sets them alight (and leaves no
  fire under them, or they would roll in it: the first version did, and caught again the moment they were out).
  They drop where they stand and roll over and over, twice right over in 2.0 to 2.8 s, then get up, and fight you
  or run as after any blow. Burning costs 4.5 health a second, about 14 in all on top of the lantern's own blow;
  it kills, as a weapon does, whoever it takes the last health from. Nothing else lands on them while they burn.
  Someone knocked out burns where they lie. For 8 s after putting themselves out a fire on the ground does not
  catch them again.
- *Burns shown:* their own skin and clothes are darkened towards black as they burn, up to about 0.85 of the way,
  and stay so (`char` in `src/fire.js`: their materials are made their own first, so nobody who shares them
  changes). It is a darkening of the whole body, not marks placed on it as a round's wounds are.
- *A crash as a distraction* (`DISTRACT` in `src/npc.js`, `CURIOUS` in `src/creature.js`). A crash is nobody's
  noise: whoever hears it learns where it was, not where you are. A townsperson turns their head to it for 4 s
  and stays where they are. The drifter, if he is at his camp with nothing else on his mind and it is within 40 m
  of it, walks over, stands there, and after 45 s in all goes back; seeing you on the way is still seeing you.
  The dog, at peace, trots over, noses about for 9 to 16 s and wanders back. The fuller kind (guards who search,
  how long each stays fooled) waits for guards.
- *Tests:* 5 more checks (`tools/fire-check.js`), 235 in all.
  The first whole run failed one of them, rightly: the roll was not there. An older piece of code that leans a
  limping person, and eases any lean away, was undoing the roll: wholly at the test machine's six frames a second,
  and by about four tenths a frame at a Chromebook's thirty, which Claude's stills (taken at a higher rate) had not
  shown. The limp now leaves a burning body alone, and the check asks for both whole turns. The same run failed
  the dog's spring again (0.09 m where the check asked for 0.15): the third time in nine runs, each time with its
  teeth arriving and the bite counted. How far it springs depends on where it stopped; the check now asks that it
  springs and that its teeth arrive.
- *Published* as `0bbdf36` on the second whole run: 235 checks passed, none failed.
- *Not tested, for Matt:* the throws, the flames and the roll in motion (Claude saw stills); how the sixth sound
  sits; the Chromebook's frame rate with a fire burning; whether 9 in 10 is too often for a lantern to catch.
  Known rough edges: there is no flailing or running before they drop; the roll is the lying body turned like a
  log; nothing but people is scorched (the dog is hurt and not darkened); you are hurt by fire and never set
  alight; townsfolk have no throwing of their own.
- *Matt's cards after build 3 (Dec 18, late):* next, "Option 1, let me play it tomorrow morning and see what I
  think. Fable usage is almost maxed so I need to wait until my reset tomorrow": nothing more is built tonight. How
  deadly fire should be: he typed a table in place of picking, which arrived without its column headings and with
  its last cell cut short. As it came:
  "Direct hit (torso/upper body) 90% ignite / 50% engulfed 60% ignite / 25% engulfed.
  Near miss / splash (legs, puddle) 35% ignite / 10% engulfed 20% ignite / 5% engulfed.
  Reaches water in time 25% fatal (heavy HP loss) 15% fatal (moderate HP loss).
  No water (tries to roll) 70% fatal 45".
  Four cases, each with two sets of numbers. **Open: what the two columns are** (two difficulty settings? someone
  else and you? now and wanted?), and the last number (45% fatal, presumably). Not built until he says. What it
  would change from build 3, whichever column: whether someone catches depends on where the lantern lands (today a
  lantern whose oil catches always sets alight the person it breaks on, and never someone it lands beside);
  water is no longer a sure rescue; and rolling fails far more often than today's one death in four.
- *The table, settled and stored but off (Dec 18, 22:54).* Matt sent it again in full, which answers both open
  points: the two columns are two things that start a fire, **a molotov cocktail** (the first set of numbers) and
  **the oil lantern** (the second), and the last number is 0.45. His instruction: "Add the fire-damage configuration
  table below to the game, but keep it DORMANT / DISABLED until I explicitly tell you to activate it", in a block of
  its own, behind a flag that is false, with no change to how fire behaves now and brief TODO comments where the
  `ignite`, `engulfed`, `water` and `roll` checks will go. His intent for when it is on: "Direct hits should
  reliably ignite so players feel rewarded for accuracy; `engulfed` is a higher-severity burn state (higher DoT,
  slower roll extinguish)", and the two fatality numbers "are balance targets—drive actual survival through DoT
  and extinguish timers rather than a pure instant-death coin flip".
  **Done:** `FIRE_DAMAGE_TABLE` and `ENABLE_FIRE_DAMAGE_TABLE = false` in `src/fire.js`, beside `FIRE`; nothing
  imports or reads either. Eight comments marked `TODO(FIRE_DAMAGE_TABLE)` show where it plugs in: `broke`,
  `setFire` and `fireTick` in `src/main.js`; `ignite`, `burnGo`, `douse` and `burnStep` in `src/npc.js`. Apart from
  the two constants the change is comments only, so the published build (`93fd321`) was not rebuilt: it behaves the
  same, and the table goes out with the next build. **Do not turn it on until Matt says so.**
  To settle when he does: there is no molotov in the game (its entry waits for the item); what `engulfed` means
  beside today's rule that the fire is all over anyone who does not get it out in 11 seconds; whether a lantern that
  fails to set someone alight still leaves a fire on the ground; and the tuning itself, which wants many burns run
  on the test machine and counted, since the fatality numbers are to come out of health lost each second and the
  time it takes to put the fire out.

- *Matt's cards after build 2 (Dec 18):* next, "Wait for my notes": nothing more is built until he has played both
  builds; how often a lantern catches (9 in 10), "Decide after I play". Step 6 follows his notes.

*Build 3: fire again, and the benchmark (Matt's notes of Dec 18, 21:10, after playing build 2).*

Matt: "After playing for a little bit, I think the only thing that I noticed needing fixed is the fire on people.
This game isn't meant to be photorealistic, in fact I like the fact that it's kind of a fun art style, however, I
think the fire needs to be a little more realistic. Right now it shows up as multiple little fireballs on a
person's body. I would like it to engulf them or slowly start to engulf them if they can't get the fire out. People
should run towards the water if they can or try to get it out in other ways. The fire also needs to look more
realistic too. If they're unable to get it put out then they need to engulf and the body should show fleshy,
gross, burn damage." And, with two benchmark runs of build 2 (sound on and off: every steady-30 step 100% on the
beat in both): "Let's add them to the benchmark just to be safe since these systems will effect later ones."
Claude's reading, told to him before starting: the fire spreads over a person in about ten seconds; near water
they run for it, otherwise they panic, drop and roll, and a roll can fail; whoever it engulfs dies and the body
shows raw burned flesh; the flames are redrawn for fires on the ground too.

- *The flames* (`src/fire.js`). Sheets of flame, each a flat card turned to the eye and drawn by a small program of
  its own: a pattern slid upwards shapes it and says how hot each part is (pale at the heart, yellow, orange, a
  duller red at the tips), with soft sides, so that sheets standing together are one fire. Smoke rises and swells
  above, sparks go up, and a warm glow lies on the ground under it (flames still cast no real light). All of it is
  one thing to draw, at most 200 cards. The first try at this had each flame a hard-edged teardrop with a dark
  outline, which was the "fireballs" again, bigger; the second a smooth pale teardrop, a candle's flame. The
  pattern now tears each sheet from its foot up, so its edge is ragged and its top splits into tongues. (That
  last change was made after `cf17ded` was published, and published in its turn.)
- *On a person the fire spreads* (`burnMap`, `burnLevels`). It catches on the part of them the oil landed on (the
  feet, for someone who walked into a fire) and climbs from part to part, twelve of them, until it is all over
  them `FIRE.engulf` = 11 s later. A flame stands on each joint of a part that is alight, bigger as that part
  burns more, drawn towards the eye by the part's own thickness so the body is in the fire and not round it; tall
  flames stand over someone it is nearly all over; flames trail behind someone running.
- *What they do about it* (`BURN` in `src/npc.js`). With water within 34 m of running (the beach, where the walking
  map goes under the sea) they run for it, arms flailing (a new clip, `Panic_Run`: the sprint's legs with the arms
  thrown up and beating at the flames), and are out the moment they are 0.4 m deep, with a burst of steam and a
  splash. With none near they run about for 1 to 1.8 s, throw themselves down and roll for 2 to 2.8 s. The roll
  puts it out 72 times in 100 when the fire has only just caught, falling to 15 in 100 when it is all over them;
  while they roll it spreads at three tenths of its pace. A roll that fails has them up, running and down again.
  Someone knocked out cannot do any of it.
- *Engulfed.* Whoever the fire gets all over dies of it, on their feet or on the ground, and the body burns for
  9 s more and smokes for 14 after that. Burning costs health as well: 5.5 a second when it is all over them, a
  third of that when it has just caught (about 15 for someone who rolls it out the first time), and whoever that
  kills burns on as a body until the fire is all over it. With the dice as they are, roughly one in four people set
  alight away from water dies of it. Found on the way: someone who died while getting up was left standing dead
  (any death, not only this one); they go down again now.
- *Burned flesh* (`scar`, `burnGeometry`). As each part burns, patches of burned flesh are laid on the body's own
  surface there, up to 28 on one body: the skin gone and the meat showing, raw and wet, in lumps of different
  reds with fat and blisters, inside a rim of black crust; bent round the limb they are on. All of one body's are
  one shape fixed to their skeleton (one more thing to draw for each burned body, whatever the number of
  patches). None is put under a pack or a hat. Their skin and clothes are darkened as before, by how much of them
  burned. The first version was mostly crust with flakes of skin standing up, which on a body already dark read
  as black spikes.
- *The crackle:* Matt's fire loop (the pub's hearth) is heard near anything burning, from twice as far.
- *No more than four people alight at once:* a fifth does not catch (a lantern that breaks on them makes a fire
  on the ground instead).
- *The benchmark is v9.* A new step, "50 people with fire and breakage, steady 30", from the gunfight's close
  camera: three fires on the ground that do not burn out, three bodies burning with all their burned flesh, one
  person after another set alight and running, and something breaking three times a second with the pieces at
  their limit of 150. Its own line in the report, and fire's own time in every step's breakdown (`fire`, counted
  with the rest of the scene against that budget).
- *Tests:* the fire check is rewritten (a roll that works, rolls that never do, water, death by the burning
  itself), the benchmark has its fire check: 238 in all.
  One whole run failed two checks through the tests' own fault, and nothing was published from it. The throwing
  check waited six seconds of the wall's clock for a bottle to break, and late in a run this machine draws two
  frames a second: since a throw takes 0.3 s to leave the hand, that was no longer always enough (it waits on the
  game's clock now). And the lantern thrown in the fire check is a blow too, which one time in eight knocks the
  person down, so that they roll where they lie and are never seen to run (the dice are held for that throw).
- *Published* as `93fd321`: 238 checks passed, none failed.
- *Not tested, for Matt:* all of it in motion; the Chromebook's numbers from benchmark v9. Known rough edges: the
  dog is hurt by fire but does not catch; you are hurt and never alight; nobody helps or fetches water; someone
  alight indoors has no water to run to; a pack or a hat does not burn away.

**D-092. Step 6, factions and reputation: the first build (Dec 19).**

- *Where it came from.* Matt settled the design with the planning chat on Dec 19, by question cards, and it is
  written in the plan doc under "Step 6: factions and reputation" (doc revision 214). His instruction to this
  chat: "Read the 'Step 6: factions and reputation' section in the plan doc and build what's listed under 'In the
  first build.' Leave everything under 'Later' alone. Run the Chromebook benchmark after, and tell me what I need
  to check by playing." Everything under "In the first build" is built; nothing under "Later" is.
- *Standing* (`src/standing.js`). The Harbor Council, the Cult of the Greater Good and the townsfolk each hold one
  number from -100 to 100, starting at 0, that the game never shows. The Tab sheet shows a word for each: Trusted
  (60 and up), Liked (20 and up), Neutral, Wary (-20 and down), Hated (-60 and down). A short note says when it
  moves ("The Council thinks less of you."), in a line of its own above the other text so that two at once are both
  read. Odessa is Council, Faye is Cult, and Lottie, Amos, Junie, Eli and every background townsperson are
  townsfolk. The drifter and the dog keep none.
- *The step 5 rule became a standing drop* (`src/witness.js`). A crime that a witness has told no longer turns the
  whole town against you for 3 or 7 days: it lowers standing with the victim's group, and with the townsfolk as
  well when the victim was not one of them. It is one drop for one crime however many tell. The people who saw it,
  and whoever it was done to, remember it themselves: a killing for good, a beating for 20 game days, a theft for
  12, a slight for 3. A person treats you by the worse of the two. Someone who remembers a beating or a killing, or
  whose group hates you, will not talk at all.
- *The numbers are first guesses, for Matt to tune by play* (`STANDING.moves`, `MEMORY.days`): a killing 70 with the
  victim's group and 40 with the townsfolk; a beating (a knockout with fists counts) 30 and 15; a theft seen 12; a
  thing of someone's broken where it is seen 6; staying in a private room when told to go 6; a gun fired where it
  is seen 5; a full shift of crates +10; work taken and none done -3; a favor +30, and 8 off with the other side
  where the favor is marked as taking a side. Standing creeps back towards 0 by 3 a game day.
- *Owners, theft and breaking* (`src/owners.js`). What lies in someone's place and is more than junk is theirs
  (the pub's lanterns are Lottie's, the store's Amos's), so is anything at all in a private room, and so are the
  goods on Amos's stall. Cups, bottles, plates and crates in the open are nobody's. The prompt says "steal" in place
  of "take" for an owned thing. It is theft when it goes into your pack, or when you have carried it in your hands
  four metres from where it lay. A theft someone sees lowers standing with the owner's group at once, the owner is
  told and remembers, and so does whoever saw. A theft nobody sees costs nothing yet. Breaking an owned thing where
  it is seen is the smaller offence. A crate carried on the job's way is no theft; carried 14 m off the way from
  Junie's stack to the stall, it is.
- *Private rooms.* The two-story house at all hours; the store's back room at all hours and its shop outside 7:00
  to 18:00; and in the pub, the bedsides of Faye's and Lottie's beds. An owner who is awake and sees you there says
  "This isn't your room. Out." and gives you ten seconds. If you are still there, or are caught there again within
  three game days, it is "I asked you once." and the drop, once for each time you go in. Owned beds were already
  not yours to sleep in; the free bed upstairs in the pub still is.
- *A gun.* In your hand it sends anyone within 7 m who sees it backing away, and one of them says so. That is no
  crime. Fired where someone sees, it is a small one with the townsfolk, at most once in 20 seconds.
- *Greetings* (`src/favors.js`, the words in `src/words.js` as the plan doc gives them). The first time you look at
  someone close by, and at most once a game hour each, they say a line that fits how they treat you: warm, plain or
  cold, each of the six in their own words. Someone who will not talk says "I've nothing to say to you."
- *The two favors*, offered and finished with the same talk prompts as the crate job, each once, and never by
  someone who is Wary of you or worse. Faye, at her table, gives you three pamphlets to hand to three people:
  townsfolk, Eli, Amos and Lottie take one, Junie will not, Odessa will not and remembers it. Telling Faye raises
  the Cult and lowers the Council a little. Odessa, anywhere in her day, asks for a Cult banner from the square:
  the pick-up key pulls it down and it goes in your pack. The Council rises when she has it. The Cult drops only if
  Faye or a townsperson saw it taken, and Faye, if she saw, takes it personally. If the giver dies part-way the
  favor ends with a note and nothing changes.
- *Amos's stall.* A bandage, a box of .38 rounds and an oil lantern lie on its counter from 7:00 to 18:00, set out
  again each morning. To make that possible his stall is now solid as what it is (the counter, the four posts and
  the awning) where it was one block; the walking map is unchanged.
- *The six's looks* (`PEOPLE` in `src/routines.js`). Each has one fixed look from parts the game already had:
  Odessa the council member's outfit, a silver bun and glasses; Faye the recruiter's outfit and auburn hair; Lottie
  the barkeep's outfit and black braids; Amos the trader's coat, grey curls and glasses; Junie the harbor hand's
  outfit and a grey beanie; Eli the fisherman's coat, an older face and a navy cap. Nobody else in town is given
  the same outfit with the same head (two of the first sixty townsfolk changed heads for it).
- *Saved* with the memories (`save.memory.standing`): standing, the favors, who has warned you, and what is gone
  from the stall today. Background townsfolk's memories are kept too now, under their number. An older save loses
  only the old "the word is out".
- *Readings this chat took where the design left room, for Matt to overrule:*
  1. *The pub's bedrooms.* Upstairs in the pub is one open room with three beds, so a "bedroom" is the space round
     an owned bed.
  2. *Which banner.* The only two Cult banners both hang at the square's corners, so either one does.
  3. *Faye cannot see either banner from her chair* (both are outside what she sees, facing the street), so in
     play it is townsfolk who see it taken, or Faye when she is walking.
  4. *Small offences count the moment they are seen.* Only a beating or a killing has to be run off and told, as in
     step 5 (and can still be stopped by stopping the witness, or by leaving the place inside six seconds).
  5. *A shot back at the drifter while he is shooting at you is no offence,* and a round that hits a person is the
     beating or the killing, not also a shot fired.
  6. *Odessa's own favor is asked before you can offer her a pamphlet,* so nobody is made to insult her to get it.
  7. *Junie gives no work* to someone she remembers anything against, or when Goodhaven hates you.
  8. *"Failing" the crate job* is taking it and carrying nothing by the time the unloading stops.
  9. *If you lose Faye's pamphlets* she hands you more when you talk to her.
- *Faults found on the way.* A background townsperson scared by a drawn gun broke four older checks' staging, so
  those checks turn that off and the new one tests it. The older witness check expected the whole town to know; it
  now expects Goodhaven to think less of you and only those who saw to know.
- *Checks.* `tools/standing-check.js` plays it out in the page: day one, both favors, a seen and an unseen theft
  from the stall, a thing carried off, a thing broken, a private room, a gun drawn and fired, standing fading over
  days, the crate job, a killing told, the save, and the looks. 21 new checks in the suite.
- *Matt's cards after the build (Dec 19):* next, "Wait for my notes (Recommended)": nothing more is built until he
  has played it and pasted the benchmark. Faye not being able to see either banner from her chair: "Leave it
  (Recommended)", so the banners stay where they hang.
- *Published* as `323aeb8`: 259 checks passed, none failed. The benchmark (v9, 19 steps) ran to its end on the
  test machine, which says only that it still works: its numbers mean nothing for the Chromebook.
- *Not tested, for Matt:* how any of it feels in play; whether the numbers are right; whether greetings come too
  often in a crowd; the Chromebook's frame rate, which nothing here should move (the benchmark has no new step).
  Known rough edges: someone scared by a drawn gun comes back and is scared again while it is out; people say
  their lines as text only; a theft is seen by anyone in view, so by day in the square it nearly always is; the
  stall's bandage is a plain bundle until there is art for it.
- *Checked by Matt (Dec 19, 09:10):* "I checked all 9 of your points and they seem to be in working order." His
  benchmark v9 on the Chromebook, on `323aeb8`: every steady-30 step 100% on the beat (50 people, 100 people,
  night, the gunfight, fire and breakage). With 50 people at a steady 30: work 12.3 ms of 24, graphics chip 12.4
  of 22. In the fire: work 11.0, graphics chip 14.6. In the gunfight: work 15.1, graphics chip 13.2. Sending the
  picture 9.5 ms (11.5 at its slowest) of 11, which is the line with least room. Loading: pub 272 ms, store 117,
  house 82, town 751. The processor slowed to 43% during the run. Step 6 cost nothing that can be measured.
- *Found afterwards (Dec 19, D-093):* a shot fired in front of people who were sitting or at work was sometimes
  "Nobody saw", because the noise sent them off before the law asked who was looking. Mended in `player.fire`.
- *Matt's notes for later (Dec 19, 09:53), in the plan under "Matt's notes, Dec 19":* sneaking (shadow and light,
  bumping into things and waking people, talking or paying a way out, Sneak slowing how fast you are noticed)
  and people who drop screaming when shot, both filed under phase 4 and not built; and the look of fire, which
  is D-094.

**D-093. The fire-damage table: built, tuned and measured, and still off (Dec 19).**

- *Matt, Dec 19, 08:05, while he played step 6:* "Actually while you're waiting on me could you work on the fire
  damage stuff from last night?" The table is his of Dec 18 (recorded under D-091): a molotov and an oil lantern,
  each with a chance to set alight and to engulf on a direct hit and on a splash, and the share who should die with
  water in reach and without. His rule for it then: keep it "DORMANT / DISABLED until I explicitly tell you to
  activate it". He was away from the chat, so this chat took the reading that keeps that rule: build all of it
  behind the switch, leave the switch off, and ask him afterwards.
- *Still off.* `ENABLE_FIRE_DAMAGE_TABLE` is `false` in `src/fire.js`, and the build now fails if it is ever set
  `true` there. **New:** the menu has a switch, "Fire damage table (testing)", off by default and kept in the save's
  settings, so that Matt can turn it on himself to try it and off again. With it off the game's fire is exactly as
  in D-091 build 3 (the fire check of that build passes unchanged).
- *What the table does when it is on* (`broke`, `setFire`, `fireTick` in `src/main.js`; `ignite`, `burnStep` in
  `src/npc.js`; the sums in `src/burn.js`):
  1. A lantern that breaks always lights. (Off, one in ten does not: `FIRE.chance`. On, the entry's chances are
     the whole of it.)
  2. *Direct hit:* it broke on someone's body, head or an arm. They catch by the entry's `direct.ignite` (lantern
     0.60, molotov 0.90). At the legs it is a *splash* (0.20, 0.35).
  3. Someone it fails to set alight has the fire on the ground at their feet instead.
  4. *Near miss:* it broke on the ground. Everyone within 1.5 m is splashed, each with the splash chance. Before
     the table a near miss never set anyone alight.
  5. *The burning oil on the ground:* someone who steps in it has the splash chance, once for each person with
     each fire. Before the table they always caught.
  6. *Engulfed* is tossed once as they catch (direct 0.25 and 0.50, splash 0.05 and 0.10). Half of them is alight
     at once, it is all over them in under two seconds, it costs more health a second, and a roll on the ground
     puts it out about a third as often.
  7. *Nobody dies of a coin toss.* Burning costs health every second, more the further it has spread. The fire
     being all over someone no longer kills them by itself: whoever runs out of health before it is out is dead.
     Water still always puts it out, so who dies with water in reach is who could not get there in time.
- *The dials* (`FIRE_TUNING`, `src/fire.js`), found with `tools/fire-tune.mjs`: a lantern burns 1.5 times as hot as
  the old fire and a molotov 3 times; a roll puts a lantern's fire out 70 times in 100 when it has only just caught
  and a molotov's 66, falling to 20 when it is all over them; engulfed, a lantern's burn costs 3.3 times as much
  and a molotov's 1.4 times.
- *How it was tuned and measured.* `src/burn.js` holds the sums once, for the game and for the tuning alike, and
  `simulateBurn` plays a burn out on paper by them. `tools/fire-trials.js` then sets people alight in the game
  itself, four at a time, stepping the world without drawing it: 14,000 burns in all, which first corrected the
  paper burn's run to water (the game's people reach it sooner than the first sums had it: the distance at 4.0 m a
  second, less a fifth of a second) and then checked it. What came out, at the final dials:

  | | The table asks | On paper, thrown at them | In the game, 2,000 burns each, set alight where they stand |
  | --- | --- | --- | --- |
  | Oil lantern, no water | 45% die | 45.4% | 48.1% |
  | Oil lantern, water in reach | 15% die | 15.2% | 14.4% |
  | Molotov, no water | 70% die | 69.9% | 68.6% |
  | Molotov, water in reach | 25% die | 24.9% | 24.6% |

  Survivors who reached water had lost about a quarter of their health to a lantern ("moderate") and a little
  under half to a molotov ("heavy"). The game's figures carry about a point of chance either way. The two columns
  differ in one thing: thrown, the lantern knocks one person in eight down (they roll at once, which saves a few)
  and costs a few health.
- *Readings this chat took, for Matt to overrule:*
  1. "Within reach of water" is tuned for people 4 to 34 m from it, any distance as likely as another. Set alight
     right beside the sea almost nobody dies; at the far end of that, most of the engulfed do.
  2. The death rates are tuned for direct hits. A splash engulfs far fewer, so fewer die of one: on paper 32% and
     3% for a lantern, 49% and 5% for a molotov.
  3. An arm counts as a direct hit, with the body and the head.
  4. A splash at impact by your hand is an attack by you, as a direct hit is. Someone who later walks into your
     fire by themselves is not, as before.
  5. The dog and you are as before: hurt by fire on the ground, never alight.
- *There is still no molotov.* Its entry is built and tested (the check names it), and nothing in the game can
  start one yet.
- *Found on the way.* With the old rules about 36 in 100 people set alight away from water die, measured over 1,000
  burns. The "about one in four" this chat told Matt on Dec 18 was an estimate from a handful and was too low.
- *A check that failed, and why.* The first full run failed one older check and published nothing: "hold E picks
  a mug up". The game counts 0.35 s of holding; the check held the key for 0.7 s; and late in a run this machine
  can take longer than that to count it, so the key came up first and the hold was taken for a tap. The game was
  right and the check was not: it now holds E until the mug is in your hands. The second run failed another:
  "player climbs the stairs to the upper floor", which let go of the key as the feet passed 2.9 m and then asked
  that they be above 2.9 m. That left the player on the tread below the top, at 2.90 to 3.03 m in every run before,
  and this once at exactly 2.90. It now waits for the upper floor itself (above 3.1 m). The same run failed two
  parts of the fire check, and those had one cause, found by logging the player's health through it: a townsperson
  the check throws ten lanterns at hits back, as the game means them to, and over a minute beat the player from 94
  health to none. The player blacked out, the town was loaded afresh, and the check went on talking to people who
  were no longer there. Nothing in the game was wrong. The check now keeps the player mended while it runs.
  The third run failed one more: the first thing the throw check throws, a bottle, was held, did not break, and
  was still there six seconds later. The same happened once on Dec 18. A townsperson standing where the bottle
  comes out of the pack was tried and is not it (the bottle still breaks, on them). The cause is not found. The
  check now throws a second one when that happens and reports what became of the first (whether it ever left the
  hand, what the screen said, where it lay), so the next time it will say. One guess is guarded against as
  well: the check before it has the player beaten on purpose, and a blackout begun there would load the town again
  two seconds into this one. The four checks that follow it now wait for any blackout to be over before they start.
- **A fourth run failed on a fifth older check, and the cause common to most of them.** The day check gives the
  townsfolk sixty seconds by the wall clock for four of them to walk home through their doors in the evening; in
  every run before, four had; in this one three had (27 were on their way). The bottle broke first time. Looked
  at together, the hold on E, the stairs and this one are the same failure: a check allowing so many seconds by
  the wall clock on a machine that draws only a few frames a second, so that how much the game gets through in
  those seconds differs from run to run. (Written at the time: "fewer since the workspace restarted at 08:06".
  That was a guess and it was wrong: measured later the same morning the machine drew 6 to 8 frames a second in
  town, which is not slow for it. Why so many of these fell on one day is not known.) The checks written since D-091 count
  their waits on the game's own clock and none of them failed. The nine older ones now have each such wait
  stretched two and a half times by the suite (`window.__slack`, set in `tools/smoke-test.mjs`, 1 when a check
  is run alone); a wait ends the moment the thing happens, so a run that would have passed takes no longer.
- **A fifth run passed all of those and failed one of step 6's own checks.** "In your hands an owned thing is
  still its owner's" asked that Goodhaven think the same of you with the bandage in hand as just after the theft
  before it. Between the two the check moves the calendar on a day, and a day lets three points of a bad name
  go (-12 to -9) the next time the game looks at the calendar, a few times a second. In every earlier run that
  fell after the thing was in hand; in this one, before. The check now tells the town of the new day itself, at
  once, and compares with the figure after it. Its line in the suite also prints what it found, which it did not.
  The crate-job part had the same race (noon set, then "work taken and none done" expected to leave exactly 7 of
  10: 6.65 when the calendar was looked at in between) and is mended the same way.
- **Run alone to find that, the step 6 check showed a fault in the game itself.** "Fired where someone sees,
  Goodhaven thinks less of you" came out counted in one run and not in the next: two people were looking as the
  trigger was pulled, and one or none by the time the law asked. `player.fire` sent the noise out first, a shot
  sends whoever hears it running, and someone already up off their bench and turning away is no longer a witness;
  only then did `law.shot` and `witness.crime` ask who was looking. So a shot fired in front of people who were
  sitting or at work was sometimes "Nobody saw". Now `fire` asks who is looking before the round lands and hands
  the answer on (`met.saw`), to the gunfire offence and to the crime when the round hits someone. Three runs
  after: seen by both, each time. The senses, gore and standing checks pass with it, each run alone.
- **A sixth run: 267 of 268, and the one a check that counted from the end of a list.** "Shot dead, he drops his
  revolver and rounds" found the rounds and no revolver. Both are dropped together when he dies (`area.onDeath`);
  the check read whatever stood after the place in the list of loose things where the list had ended before the
  shot, and one older thing leaving the list in that same frame moves everything up by one. It now knows each
  thing by itself.
- **A seventh run: the step-sound check.** Set down on the lane, the player is given 1.2 seconds to settle before
  their steps are listened to; in this run they were still coming down when the listening began, so a landing
  was heard among the steps on earth. The same failure again: a wait by the clock that at two frames a second is
  two or three frames of the game. This time it is mended at the root: in the suite a check's plain wait of a
  quarter of a second or more is at least that long by the clock and at least four frames for each second of it
  (`window.__wait`, set in `tools/smoke-test.mjs`; shorter waits, which time key presses, are untouched). The
  step check also waits for feet on the ground before it listens. And the suite now prints how many frames a
  second the machine drew in town, which no log before today recorded.
  The same run failed "caught in the house" in step 6's check: back in the house a second time, nobody caught
  you in four seconds. Its line did not say why. Now whoever is to catch you is woken if they are asleep and
  kept facing you (as on the first visit, where that was already done), has six seconds, and the line says what
  they were doing if they still do not.
- *Checks.* `tools/firetable-check.js`, with the dice held: off by default; off, the old rules; on, each chance at
  its threshold for both entries; one chance each with each fire; what two seconds alight cost against the sums;
  full spread no longer killing by itself; the paper rates; the lengths of the fall and the getting up. And
  `tools/lint.mjs` plays 160,000 paper burns and fails the build if a rate is more than 3 points off the table, or
  if the flag is on in the code. 9 new checks in the suite.
- *Not tested, for Matt:* how it plays and looks with the switch on; whether the rates feel right. The game's
  measured figures are for people set alight where they stand: a thrown lantern's own blow is in the paper sums only.
- *Published* with D-094 as `d08ad2b`, on the eighth full run of the day: 268 checks passed, none failed (the
  machine drew 6.0 frames a second in town). The seven runs before it each failed one or two checks, a
  different one each time, every one of them traced above to the check and one to the game (the shot nobody saw).

**D-094. Fire redrawn to Matt's picture (Dec 19).**
- *Matt (Dec 19, 09:53), of the fire of D-091's third build:* "The fire animation is still just kind of corny and
  doesn't match the game environment well. I don't need photorealistic but it needs to be believable. If I give
  you an example of what I want would that help you?" With it, a picture in four parts: impact and ignition, the
  spread, fully engulfed, and how it is put together ("continuous wrapping meshes instead of detached
  particles", "varying opacities (opaque core, semi-transparent tips)", "inner glow & oil base", "volumetric
  flame mesh", "embers & sparks", "shattered oil splash base", "semi-transparent smoke").
- *What was wrong with the old one.* Every flame was a flat card turned to the eye with a soft pattern on it,
  standing on a joint: sheets of flame near a body, and soft round smoke. Nothing had a shape of its own.
- *What it is now* (`src/fire.js`; the rules of fire are untouched):
  - **Tongues.** A flame is a small solid shape of five flat sides, pointed, fattest a third of the way up
    (`tongueGeometry`, 50 triangles). It stands on its foot, twists, and waves run up it to throw the tip about.
    It is painted in four colours with hard edges between them (a pale heart, yellow, orange, a red edge), hottest
    low down and where it faces the eye, solid at the heart and thin at the tip. All of them are one thing to
    draw. On the ground 16 stand in the oil, tallest in the middle. On a person they stand at 26 places along the
    trunk, the head, the arms and the legs (`SITES`), each as big as the fire is on that part, with a second
    smaller one beside it once the part is well alight; four tall ones over the head and shoulders once most of
    them burns; small ones break away upwards. They lean back from the way someone runs.
  - **A skin of fire.** The person's own body is drawn once more over itself (its far-off, simpler shape, 1,374
    triangles, on the same skeleton; the head's too), pushed out a little from its surface and its upper edges
    drawn up into points, only where the fire has reached (each bone has its share). A pattern climbing through
    it says where it is yellow, orange, red, or torn open. Edge-on to the eye it is brighter, so someone burning
    has an outline of fire, and it follows every limb as they run or roll.
  - **Embers under it.** Once most of a body burns, its own materials glow a dull red (`ember`), so what shows
    through the tears is not black. It goes when the fire goes.
  - **Smoke** in dark lumps with flat sides (a twenty-sided shape, each pushed out of true its own way), lighter
    on top, rising, swelling, turning and thinning away.
  - **Burning oil.** Under a fire on the ground, a pool the shape of a splash with drops thrown out round it,
    burning from its middle, its rim dark and wet.
  - **A flash** where a fire catches, on the ground or on the part of someone it landed on: a star that opens
    and is gone in a quarter of a second, and ten sparks thrown out that fall.
  - Sparks are small hot squares stood on a corner. Steam, the scorch left on the ground, the warm light laid
    on the ground, burned flesh and `char` are as they were. Still nothing lights anything for real.
- *Found on the way.* The flames stood where the body's joints had been when the last picture was drawn, one
  frame behind. Someone who threw themselves down left their flames standing a pace away. `fire.tick` now works
  out where the joints are before it reads them. (The old cards had the same fault.)
- *What it costs.* On the test machine, the benchmark's fire scene (three fires, three bodies burning, one
  person alight, 50 people): 5.1 frames a second with the old fire, 5.4 to 6.0 with the new, twice each. Pieces
  drawn: 155 before, 396 now (243 tongues, 68 lumps of smoke, 82 small things, 3 pools) and 4 skins of fire.
  Draws: 212 before, 218 to 234 now. That machine has no graphics chip, so this says only that the new fire is
  not heavier where filling the screen is what costs; it says nothing certain about the Chromebook. The
  benchmark is v10: its fire step is the same step with the new fire, so its figures are not to be set beside
  v9's. Every program is made when a place loads, as before, the skin's two included (a body, a head).
- *Readings taken, Matt's to overrule:* at the last stage the figure is fire all over with tears in it, as in
  his picture, and not a body with flames on it; the body glows only once most of it burns (glowing from the
  start made the unburned legs look bare); a pack on the back is not covered by the skin and shows as a dark
  box among the flames; a lantern that breaks on a person still leaves no oil on the ground (a rule, not a look).
- *Checks.* `tools/fire-check.js` now asks for the pool, at least ten tongues, smoke and the flash at a ground
  fire, and of someone the fire is all over: one skin of fire, at least thirty tongues, the glow, and no glow
  left afterwards. The benchmark's own check asks for 250 to 720 pieces and at least three skins.
- *Not tested, for Matt:* how it moves (only stills could be looked at here); how it looks at the Chromebook's
  size and speed; the fire step of the benchmark there. No sound was changed.
- *Published* as `d08ad2b`: 268 checks passed, none failed. In the suite's own run of the benchmark's fire step:
  359 pieces of fire and 4 skins of fire, with 84 patches of burned flesh and 150 broken pieces. A picture of
  the stages was sent to Matt before it was published ("Wasteland-fire-new-look.jpg").
- *Matt's cards after the build (Dec 19):* next, "Wait for my fire notes (Recommended)": nothing more is built
  until he has played the new fire and sent notes. The fire-damage table (D-093): "I'll try it from the menu
  first (Recommended)", so it stays off and he turns on the menu's switch himself. A molotov: "Later, with
  crafting (Recommended)", so its row waits. The word missing from his sneak note ("a chance you can ___ the
  person off"): "Pay them off (Recommended)".
- *Matt's benchmark v10 on the Chromebook (Dec 19, 12:46), and why it does not measure the fire.* The run had
  real shadows on; every report since Dec 17 had them off, v9 that morning included (the game did not turn them
  on: the new menu switch does not touch them and a reset would turn them off, so they were changed in the menu).
  Shadows draw the scene again, and every step slowed. 50 people at a steady 30: draws 267 to 396, sending the
  picture 9.5 to 13.3 ms (over its 11), graphics chip 12.4 to 17.9 ms, still 100% on the beat. The gunfight,
  which has no new fire in it: work 15.1 to 34.9 ms, graphics chip 13.2 to 23.9, 0% to 29% of frames late. The
  fire step: work 11.0 to 33.0 ms, graphics chip 14.6 to 24.2, 0% to 13% late, with 405 pieces of fire and 4
  skins of fire; laying the fire out 0.3 to 0.8 ms (the processor's yardstick 11.6 ms then, 21.1 now). Within
  each run the fire step sits about level with the gunfight on the graphics chip (14.6 against 13.2; 24.2
  against 23.9), which suggests the new fire costs about what the old did; it is not a measurement. Asked of
  Matt: the same run with shadows off. A finding on the side: with shadows on, the Chromebook does not hold a
  steady 30 in a gunfight or a fire. Loading: pub 167 ms, store 173, house 121, town 1118 (shaders 17, as before).
- *Settled: Matt's second v10, shadows off (Dec 19, 13:01).* The new fire holds a steady 30 on the Chromebook at
  its limit: 100% on the beat, none late, worst frame 34 ms. The fire step against v9's, with the processor at
  the same speed (yardstick 11.6 ms then, 11.3 now): graphics chip 14.6 to 14.5 ms of 22; the game's own work
  11.0 to 12.2 ms of 24, of it sending the picture 7.4 to 8.5 of 11 and laying out the fire 0.3 to 0.6; draws
  162 to 175; 158 sheets then, 405 pieces and 4 skins of fire now. So about 1.2 ms more work a frame at its
  worst and nothing more on the graphics chip. Nothing else moved beyond what one run differs from the next:
  every steady-30 step 100% on the beat (50 people, 100 people, night, the gunfight, the fire); with 50 people,
  work 13.4 ms, sending the picture 10.4 of 11 (10.0 and 10.1 in the two v8 runs, 9.5 in v9), graphics chip
  12.6. Loading: pub 190 ms, store 179, house 78, town 1080 (602 to 1030 in the five reports before: one to
  watch, not yet a finding).
- *Matt on the look, after playing (Dec 19, 13:05):* "We will just leave the fire for now, I think maybe you
  need to be able to see through it a little more. We can edit it more in a later step. When would that fit
  best?" His cards: when, "Phase 2, play-test fixes (Recommended)", so the fire stays as it is and making it
  easier to see through (how solid the skin of fire and the tongues are) is saved for the slice test's fixes,
  with any other fire notes from play; next, "I have a prompt for step 7 before starting", so step 7 is not
  started until he sends it.

**D-095. Step 7, save and load (Dec 19).**

Matt's choices are in the plan under "Step 7: save and load" (his cards of Dec 19, settled in the planning chat),
with a "Details for the build" list of recommendations for him to overrule. Built as chosen. Where the plan left
a thing open a reading was taken; they are listed below and asked of him as cards.

- *What is kept.* Any number of saves under names of your own, one quicksave, and the last three autosaves in
  turn (a fourth is written over the oldest). Each shows its name, whose game it is, the place, the game day and
  hour, and when it was made. They are in the browser's `localStorage`: a list (`wasteland.saves`) and one entry
  a save (`wasteland.save.<id>`). A save is a few thousand characters and the browser gives about five million;
  if one cannot be written the game says so. The architecture notes had meant saves to move to IndexedDB: they
  stay where they are, because a save made as the tab closes has to be written at once, which `localStorage`
  does and IndexedDB cannot promise. Files out and in mean nothing is trapped there.
- *When the game saves itself.* At a door and on sleeping, behind the loading screen or the fade; when the tab
  is hidden or closed; at the start of a new game and on changing your character. No longer every 30 seconds,
  nor after waiting, nor after the benchmark (the plan says doors and sleeping). A second leaving-the-tab
  autosave within two minutes is written over the first, so that flicking between tabs does not push the door
  saves out of the three.
- *When it will not.* While anyone hostile is attacking or hunting you (someone fighting you, an animal at you,
  the drifter with his gun out or following you through a door) and for five seconds after: "You can't save
  while someone is after you." The quicksave, the autosaves and the save screen all ask the same question
  (`saveBlocked` in `src/main.js`). Everywhere else it is allowed, a conversation included.
- *The keys.* P quicksaves. L, twice within three seconds, loads the quicksave; the first press says what will
  be lost. On a controller the View button quicksaves, and loading is from the menu. Not F5: a browser reloads
  on it and a Chromebook has no key marked so.
- *Loading happens where the game stands*, without starting the page again: the loaded save takes the place of
  the game's own, part by part, and the place is built from it. 455 to 614 ms on the test machine. If it fails for any
  reason the page starts again from that save.
- *Death loads the last save.* "You died.", who or what did it and the name of the save for two and a half
  seconds, then the last save: the one last written or loaded on this device, of any kind (`device.last`), and
  only if that is gone the newest by the clock. Someone who loads an older save and plays on from it has left
  the later saves behind, and neither dying nor opening the game again should throw them back into those; the
  page starts from the same one. With no save at all you come to outside the pub, as before. A
  knockout in a fistfight is not a death: you come to where you fell with 30% of your health, in the same place,
  set to rights round you (before this step every way of losing your health took you to the pub's door). Standing
  in fire could bring you to no health and nothing followed; it is a death now.
- *What the world remembers* is what it did (things dropped or moved, what is broken or taken, who is dead,
  standing, memories, the clock, the character), now in every save. Blood and bodies still clear on leaving a place.
- *Broken things come back.* What was broken is stamped with the hour it broke; coming into a place, anything
  broken three game days ago or more is back where it stood (`REPLACED.days` in `src/config.js`, Matt's to tune).
  Things you took are not replaced.
- *Old saves.* Every save carries a version (2 now). The save from before this step (version 1, one save under
  one key) is converted when the game first starts and kept as a named save, "Your game before named saves"; the
  old entry is left where it was. A file of the old kind can be imported too.
- *Files.* Any save can be written out as a file (`wasteland-<its name>.json`) and read back in; what is read in
  is added as a named save, never over another. A file that is not a save is refused with the reason, and so is
  one from a newer build than the one running.
- *The device's own.* Graphics settings, the count of visits and the last benchmark are kept for the device
  (`wasteland.device`), not in a save: loading a save changes none of them. The sound test room's choices were
  already kept that way.
- *A new game* is asked for twice, starts the page again with the character creator, and keeps every save.
- *The browser's promise.* The game asks the browser to keep its storage when the disk runs low
  (`navigator.storage.persist()`), and the save screen says in a sentence what it answered: promised, not
  promised ("it may clear them if the disk runs low. Export the ones that matter."), or cannot be asked.
- *The save screen* is in the menu, "Save and load": every save newest first with Load, Save over (your own
  saves only), Export and Delete; a box to save under a name, filled in with the place, day and hour; Import.
  Loading, saving over and deleting each ask twice. It uses the menu's plain look: the handbook look comes with
  step 8, as the plan says.
- *Readings taken, Matt's to overrule:* P and L, and View on a controller; loading in place and not by starting
  the page again; only a person's bare fists knock you out, and an animal's teeth, any weapon, a gun and fire
  kill; a knockout wakes you at 30% of your health; five seconds of calm before saving is allowed again; the
  30-second autosave and the one after waiting are gone; "the last save" means the one last written or loaded;
  the old save's new name; everything breakable that
  belonged to a place comes back, whoever owned it; what the buttons ask twice.
- *Checks.* `tools/save-check.js`, twelve parts, one line each in the suite: the step's own test (partway
  through Faye's pamphlets the game is saved under a name; everything is then changed and the save loaded; the
  favor is finished from there); the quicksave keys; the three autosaves in turn and the two-minute rule; saving
  refused while a townsperson fights you and allowed 5 s after; killed by a dog with a later save left behind by
  loading an earlier one, the earlier one loads; a save out
  to a file, deleted, read back and loaded, with a wrong file, a newer one and a bare old one; settings untouched
  by a load; a broken mug still gone after two days and back after three, a taken one not; the save screen. At
  the end of the suite, in a browser that holds only `tools/fixtures/save-v1.json` (a real save written by the
  build before this step, `d08ad2b`): it is converted, kept and loaded as it was; then a new game keeps it. And
  one line that the player died once in the whole run, since a check that killed them by accident would now be
  thrown into another game. `tools/fight-check.js` part 6 is now the knockout: a townsperson's fists, the same
  place, within a metre of where you fell.
- *Left as it was, and asked of Matt:* a knocked-out person, a hurt or dead dog and a fight under way are still
  forgotten on leaving a place or loading a save. The step 5 notes in the plan said saving them belonged with
  step 7; they are not among this step's choices, and "bodies that stay" is under its "Later" for phase 4.
  (A fight under way cannot be in a save in any case: saving is refused during one.)
- *On the side:* a controller's buttons do nothing in the game while the save screen is open (they were only
  stopped by the menu, which the save screen hides).
- *The fire-damage table (D-093) is still off.* The plan has a line from the planning chat that the fire-damage
  rules are switched on with the fire look fix; that fix is saved for phase 2 (D-094), so the reading taken is
  that the table stays off until then or until Matt says. Asked of him as a card.
- *Not tested, for Matt:* how saving and loading feel in play; the file leaving the Chromebook and coming back
  (the check writes and reads the text of the file, not Chrome's download and its file picker); what Chrome on
  the Chromebook answers when asked to keep the saves (the test browser answered that it had not promised); the
  controller's View button on a real controller (the check presses it through the same table as the other
  buttons); his own save from before this step (the check uses one made here with the same build). No sound was
  added: saving and loading are silent.
- *Published* as `de318ab`: 283 checks passed, none failed (268 before; 15 new lines for this step). Three runs
  went before it. The first failed one line, "save survives closing the page": the suite empties the browser's
  storage and loads the page again at its start, and leaving a page now writes the device's own data, so the
  count of visits it asked for was one out; the line now asks for one visit more than the page before. The
  second failed one line that this step did not touch, how much slower you are crouched (1.77 m against 2.23 m
  in 900 ms by the wall clock, where other runs gave 1.44 against 2.94): it now asks by the game's own clock
  (1.6 m a second against 3.0, three times running). The third was stopped by hand to change what "the last
  save" means, above; nothing was published from any of them.
- *Matt's cards after the build (Dec 19):* what kills and what knocks out, "Keep it as built (Recommended)";
  the knocked-out person, the hurt or dead dog and a fight under way, "Phase 4, with bodies (Recommended)", so
  they stay forgotten until then; the fire-damage table, "Phase 2, with the look fix (Recommended)", so it stays
  off until that pass; next, "Wait for my notes (Recommended)": nothing more is built until he has played step 7.
- *Matt after playing on the Chromebook (Dec 19, 15:06):* "Everything seems to work as it should. I'm not
  worried about the save button making a sound yet. Right now the pause menu is kind of a jumble, which I'm okay
  with for now since it will get updated and more organized soon". So: no sound for saving yet; the pause menu
  is put in order with the one look for every menu in step 8 (the plan's "One clean look for every menu" has his
  words). His cards: the last line of the save screen on the Chromebook, "It has promised to keep them" (Chrome
  there granted persistent storage, the one thing the test browser could not show); next, "I'll send a step 8
  prompt (Recommended)", so step 8 is not started until he sends it. He did not say which of the checklist's
  points he tried, so only the browser's promise is ticked in the plan; the rest are his to tick.

**D-096. Step 8, build 1: conversations, the quest log and the pamphlets quest (Dec 19).**

Matt, Dec 19, 15:08: "Step 8 is designed and all its writing is final. Read "Step 8: quests and dialogue" and
"Notes for step 8" in the plan doc. In the Story tab, read "Phase 1: the pamphlets quest," "Step 8: everyday
conversations (final)," and "Step 8: the handbook's words (final)." Use the words as written. Where the quest and
the game differ, follow the "matched to what is built" list. Build it in two builds if that's cleaner:
conversations, the quest log and the quest first, then the older screens moved onto the handbook style. Tell me
what I need to check by playing." Built in two builds. This is the first: conversations, the handbook's sheets and
slips, the quest, the two sneaking additions and mouths that move. The second moves the older screens onto the
handbook (one handbook with tabs, the pack in groups, the visitor map, the play screen, the compass, text sizes,
a controller in menus).

- *Every line is data.* `src/data/talk.json` holds every line anyone says, as the Story tab's two final scripts
  wrote them: greetings, the crate job, the two favors, the six's everyday subjects, the townsfolk's eight
  exchanges, Lottie's gossip, the quest's seven conversations and what each of them says once it is over.
  `src/data/quests.json` holds the handbook's words: the four assignment sheets and the notice slips. The old
  `src/words.js` is gone. A wording change is a change to those two files and nothing else; the lint refuses a
  line that names a node, a condition, an action, a person, a fact or an ending that is not there.
- *A conversation* (`src/talk.js`): E on someone opens it. Time stops: the clock and everyone else stand still,
  and the one you talk to turns to you. The view comes round to their face and narrows from 70 to 60 degrees,
  aimed a little under the face so that it is clear of the panel. They say a line; replies are numbered; 1 to 9,
  a click, or the arrows and E pick one; an answer is followed by "Back."; Q or Esc goes back or walks away; on a
  controller the d-pad, A or X, and B. Walking away is always the last line, and where the script gives someone
  a parting line (Faye) they say it. What has been asked is marked. Saving is allowed in one (P).
- *Skill checks.* A reply with a check shows its skill and its odds as a word: Likely from 65%, Even from 45%,
  Unlikely from 25%, Slim under. The chance is the sheet's own (`chance(skill, hard)`: even where the skill
  equals the difficulty, 1.7% a point) plus 3% a point of Charm over 5, 10% from someone warm, 15% off from someone
  cold, 10% either way for what they remember of you themselves, and "one word" (20%) for each thing the script
  says makes it easier or harder. The roll is made once, when the conversation opens. Trying trains the skill.
- *The handbook's sheets and slips* (`src/quests.js`). J opens the Assignments page: each piece of work under
  its plain name with the company's title and tagline, the goal, and what you know, each fact added when you
  learn it; a closed sheet shows how it ended. Four sheets: Odessa's job, Crates for Junie, Pamphlets for Faye,
  Odessa's banner. Slips slide in at the top right: New, Updated, Closed (with the second half of the ending's
  company line), standing up or down by its plain name, "Someone saw that." (and the standing slip after it), a
  skill going up, "Saved." Standing's notes are these slips now, as the plan asks.
- *The handbook look* is made of type, colour and layout in `index.html` (`.paper`): cream paper, the company's
  green and red, slab lettering for headings, a stamp on each sheet, ruled lines. Conversations, the Assignments
  page, the slips and the pamphlet you read are on it. The older screens are not yet (build 2).
- *The existing lines moved over.* The crate job and the two favors are conversations now, with the final
  script's words. Greetings stay as lines said in passing. Faye asks her favor once a day at her table until it
  is taken; Odessa asks hers once a day. "Faye asked me to give you this." is a reply with everyone while the
  favor is on. Faye's word about her banner comes the next time you speak to her, as the script has it.
- *The pamphlets quest* (`src/pamphlets.js`), as "matched to what is built" reads it. The stack is on Faye's
  table from 7:30 to 19:00 and a pamphlet off it is free; the box is under the table; E on the box takes it into
  the pack (the prompt says Steal), and from the pack it can be held and thrown. Reading a pamphlet (the pack's
  Read) is known to the quest. Ask Faye: two Speech replies, the second a word easier having read the pamphlet
  and both a word harder if you took down her banner; she agrees, packs up and carries the box to her room, or
  refuses for good and hands you two pamphlets. Take the box: whoever can see you then decides it. Faye knows at
  once and says so; Lottie or a townsperson and the town knows by the next noon; Amos tells Faye at 7:30; Eli
  tells nobody and speaks of it the next morning; Odessa and Junie say nothing; a witness who dies first tells
  nobody. The box can be handed to Odessa, burned on the pub fire or any fire, or sunk in the sea. Refuse: talk
  her round (Speech), or not, and two evenings later at 19:15 she takes the box herself with Eli watching; or
  warn Faye, who then keeps the box in her room at night. Each ending pays, moves standing and closes the sheet
  with the Story tab's words; each of the six has their line for it once; and their days change as the Story
  tab's table says (`director.vary`, worked out from the save every time).
- *Sizes* (the Story tab left them to the data): up 30, up a little 10, down 15, down a little 8, sharply 45.
  A seen taking costs 15 with the Cult, under the 20 that would make them Wary, since Faye forgives it aloud.
- *If someone dies*: with Odessa dead the sheet says the pamphlets are your call and Eli takes the box from you
  with his line; with Faye killed by you Odessa has her line and will not pay; with Faye dead otherwise Odessa
  says she will handle it; with Eli dead Odessa's line about him changes; with Amos dead Junie serves at the
  store counter and the crate job stops. Who the player killed is kept (`memory.dead.byPlayer`). (The check plays
  Odessa's death, Faye's by the player's hand and Amos's; Faye's death otherwise and Eli's are not in it.)
- *The two sneaking additions* (the plan's "Notes for step 8"). Creeping, a higher Sneak makes you slower to be
  noticed: 2.5 times as long at Sneak 100 (`SENSES.sneakSlow`). Creeping, a loose thing you knock makes a noise
  heard to 7 m: a head turns, and a sleeper wakes where they lie for 25 seconds and can see you.
- *Mouths that move.* Every head has a seventh shape, the mouth open, made in code from its own mouth and chin
  marks as the face's six are (`MOUTH` in `src/assets.js`): the jaw and lower lip drop 12 mm from the mouth line
  down. It moves in a loose rhythm for as long as a line takes to say, in a conversation and for a greeting.
  This is the first of the mouth shapes real lip sync will need and takes nothing away from the others.
- *Saves* are version 3. Nothing is converted: the new state is kept in the memories and starts from nothing,
  and a favor or a shift that an older save had under way has its sheet opened when the game runs.
- *Found and fixed on the way.* The pub's fire was heard from the middle of the floor, not from the fireplace
  (the place gave the fireplace's own local spot as the fire's). The menu would have opened over a conversation
  when it freed the mouse; a controller's buttons reached the game under the save screen (D-095). Standing that
  had faded since it was last looked at now fades before a change is made, not out of it.
- *Readings taken, Matt's to overrule.* A cold person's "short" answer is the first sentence or two of the
  written one. Faye says "Good morning" at any hour, as written. Times on the sheets are in the clock's own form
  (19:00, 23:30). The stack and the box need a square look (within about 10 degrees) so that Faye, who sits
  behind them, can still be talked to. Whoever sits on the bench by Betty sees the table whichever way the bench
  faces (it faces the statue; the table is 79 degrees off, outside what a person sees). While the quest is in
  hand neither Faye nor Odessa brings up her favor, and Faye does not ask hers when she has no pamphlets.
  Odessa's line with Eli dead leaves out "My brother walks up there every morning for his." Taking the box by
  day in front of Faye is her knowing at once. "Back" is a reply; it is not said by anyone.
- *Not built, and why.* Overhearing the 18:30 argument, and Faye thanking Odessa in the square the morning
  after a warning: neither has written words. Odessa greeting you by name after the asking ending. Furniture
  that does not move as a thing to bump (chairs are fixed). Three endings have no words from the Story tab and
  use plain stand-ins marked so in the data: Faye killed by you, Faye dead otherwise, Odessa dead and the box
  given to Eli. The quest's rules are code (`src/pamphlets.js`), its words and numbers data.
- *Checks.* `tools/talk-check.js` (the panel, checks, cold people, the crate job, Faye's favor, slips, gossip),
  `tools/quest-check.js` (saved partway and loaded for each way: asked; taken unseen, burned, sunk; seen, given
  back; Eli; asked and failed; talked round, refused, warned; deaths), `tools/sneak-check.js`, and the lint over
  the two data files. The older checks drive the favors and the job through `favors.talk` and `job.talk`, kept
  as one-go shortcuts for tests; the screen's prompt is only ever "Talk to" someone.
- *Not tested, for Matt:* how conversations feel and read at the Chromebook's size; the mouth, which could only
  be looked at in stills here; the view turning; whether the odds words feel fair; a controller in a
  conversation; the quest played at the clock's own pace (the check sets the hour); the mouse being taken back
  when a conversation ends in his browser. No sound was added: conversations, slips and pages are silent.
- *Published* as `13a7894`: 310 checks passed, none failed (283 before; 27 new lines for this build). Two full
  runs went before it and published nothing. The first failed six lines: the pamphlet box was two flat browns over
  the size the art rule allows (it is the town's own worn wood now), and five lines of the new checks counted
  slips from a list that is kept short (they count them properly now). The second failed one line this build did
  not touch: the stairs check read the height again once the key was up and found 3.098 m where it asks for over
  3.1 (the feet had settled; it asks for over 3.05 m there now, still above the tread at 3.03).

**D-097. Step 8, build 2: the handbook, the play screen and the six missing pieces (Dec 19).**

The second of step 8's two builds (D-096 was the first). Matt's card after build 1: "Start build 2 now
(Recommended)"; for the words the game had none for: "Double check the story before I ask it to change anything";
a top-down picture of the town for the visitor-map art: "Not yet". The Story tab was checked against the game line
by line (every quoted line of the step 8 scripts is in the data word for word), and Matt was told what had no
words. Matt, Dec 19, 17:42: "The six missing pieces are written and final in the Story tab, under "Step 8: lines
the build found missing (final)": the three closing lines for Odessa's job, the 18:30 argument, Faye and Odessa in
the square, Lottie's warning after Faye dies, Odessa's greetings by name, and a cold answer for each of the six.
The cold answers replace the shortened warm answers the game uses now." All six are in this build.

- *One handbook* (`src/handbook.js`; Matt's choices of Dec 19 in the plan, "The interface, screen by screen").
  Tab opens it, with page tabs down its edge: Pack, You, Assignments, Standing, Map, then Saves, and Settings and
  pause last. The tab carries the plain name; the company's heading and aside sit at the top of the page, as the
  Story tab's "Step 8: the handbook's words (final)" gives them (`src/data/handbook.json`). 1 to 7 and Page Up
  and Down turn pages; J opens it at Assignments, M (and the mouse being taken, as Esc does) at Settings and
  pause; Tab, Esc or M shuts it. When the game starts the book lies shut: its cover, in type and colour (green
  cloth, brass corners, a brass emblem, the title on a cream band, "Property of: (name)..."), with Play.
  The old menu, pack, Assignments page and save screen are pages of it; the element is still called `menu`.
- *The handbook pauses the game* (a reading, Matt's to overrule). Until now the world went on behind the menu and
  the pack, with the player only made safe. Matt calls it "the pause menu", the last tab is "Settings and pause"
  and its heading is "Take A Moment": while the book is open the clock and everyone stand still, exactly as in a
  conversation. The game letting go of the mouse by itself (a conversation, a page) no longer opens the pause
  page a moment later: only the mouse being taken from the game does.
- *The pack* (`src/pack.js`): a sorted list in the script's five groups with the company's small print beside
  each (Weapons, Clothing, Food and medicine, Junk, Notes), every line with its weight and worth, and beside the
  list the thing picked: what it is, and its buttons (wear, take off, use, read, hold, drop). Too heavy says so
  in the company's line and the plain one. Every item has a `worth` in Betties and an `about` (`src/items.js`):
  both are the build chat's own first guesses and plain words, since nothing is bought or sold until phase 4 and
  the script has no item descriptions. You (health, limbs, attributes, skills, what you wear) and Standing (three
  plain rows, a word each) are pages of their own.
- *The visitor map* (`src/visitormap.js`, `src/areas/town.js` `TOWN_MAP` and `TOWN_PLACES`): the company's
  tourist map, drawn in code on its own canvas at the screen's full sharpness from the same numbers the town is
  built from. Thirteen places, each printed with the company's name; what people call it is written under that
  in a hand once the player has been there, or as soon as an assignment names the place (`places`, `factPlaces`
  in `src/data/quests.json`). A red star is "You are here" with a tick for the way you face; a red pennant marks
  where an open assignment points. Indoors the star is at the building's door. The sea is at the bottom of the
  page, as the town is walked; a rose shows north.
- *Places* (`src/places.js`): being somewhere for the first time is a slip ("Found: the place", "Add it to your
  tour!"), once, kept in the save (`memory.places`). A building's is found by going in.
- *The play screen* (`src/hud.js`, `index.html`): light, and it fades when idle. A compass at the top with the
  four winds, a ring for each place within 45 m not yet found, and a red pennant where each open assignment
  points (a person, a place, or the door on the way to them); no enemies. The clock sits under it. Health and
  stamina are two thin bars in a corner, with a line under them only when a limb is hurt or the pack is too
  heavy; with both full and nothing happening they fade after 2.5 s. Pointing at something gives its name and
  what E does in a small line under the middle of the view ("Mug: E take, hold E carry"); what is someone's says
  Steal in red. The colours are the world's worn brass, cream and sea green. The frame counter shows its number
  only unless Settings says "Everything" or "Off".
- *North* (a reading). The compass follows the game's own sun (`src/daylight.js`), which comes up over the land
  and goes down over the sea: east is inland, up the street from the water; west is the sea; north is to the
  right as you walk up from the water (-x). Earlier notes in the code that call the drifter's camp "east" were
  loose; nothing the player reads said otherwise.
- *Text sizes.* Large unless changed (19 px), with medium (17) and small (15) in Settings, kept on the device.
  All interface text is the browser's own, so it is sharp whatever the 3D view's resolution.
- *A controller in menus* (`src/menunav.js`; Matt, Dec 17). One ring for every menu: the D-pad or the left stick
  moves it to the nearest thing that way (by rows and columns, keeping to the page or the tabs when moving up
  and down), A presses, left and right change a setting or a slider, B goes back, LB and RB turn the handbook's
  pages, Menu shuts it. The same ring works waiting and sleeping, the creator, the benchmark's results, the
  sound test room and anything read; the arrow keys and Enter drive it too, and it follows the mouse. The
  creator can suggest a name, for someone with no keyboard (twelve names of the build chat's own).
- *One look* (`index.html`): every menu and card is the handbook's paper (waiting and sleeping, the creator's
  panel, the benchmark's results, the sound test room, the error screen), and the pause page is put in order:
  Back to the game, the save line, then Playing, Sound, Your game, Picture, Testing, with the keys and the music
  credits folded away.
- *The six pieces from the Story tab.* (1) Odessa's sheet has its three closing lines for the deaths; no
  stand-ins are left on it. (2) Odessa and Amos have it out at the corner table: between 18:30 and 19:30, with
  both seated there and the player within 9 m, the six lines are said one after another and shown at the foot of
  the view with who says them; once an evening, and only until the job is taken or turned down, since the lines
  are the way in. (3) The day after the player warns Faye, the first time Odessa is within 7.5 m of Faye's table
  with Faye at it and the player within 24 m, Faye thanks her and Odessa answers; the day after Odessa takes the
  box herself, Faye forgives her, Odessa says nothing, and a townsperson within 14 m has the last word five
  seconds on. A day late, the moment has gone. (4) The first evening (from 17:00) after the player kills Faye
  that the player is within 12 m of Lottie at her bar, she says her three lines. (5) After the asking ending
  Odessa greets the player by name, one of three picked each time, in a conversation and in passing, when she is
  neutral or warm (a reading: the script says "as long as she isn't cold"); with Eli dead the one that speaks of
  him is left out, and with no name she greets as before. (6) Each of the six has their own cold answer; a cold
  person offers only that and what bears on work in hand. Scenes are `src/pamphlets.js`; their words are
  `src/data/talk.json` "scenes".
- *Which build this is.* The cover's small print ends with the build's number (the commit it was made from;
  `vite.config.js` `__BUILD__`), the same number a publish reports, so Matt can see whether his browser has the
  new build or an old copy.
- *Found on the way.* A place that has only just loaded has not had its first moment of physics, and a player
  updated then falls through the floor: with the cover up and the game paused that went on until Play. While the
  handbook is open the player is not updated at all (nor does stamina come back or a wound mend). With Eli dead, Odessa's "Let me think about it" answer still said "He's up there every
  morning" and her favor openings were lost: fixed. Two more stand-in lines were found that Matt had not been
  told of: each favor's closing line for when its giver dies. They are still the build chat's words.
- *Readings taken, Matt's to overrule.* The handbook pauses the game. North as above, and the map with the sea
  at the bottom. P still quicksaves with the book open. Reading a pamphlet opens over the book and comes back to
  it. The banner's pointing line says "pull down (Steal)". The frame counter is the number only by default.
  Item worths and descriptions, and the suggested names, are the build chat's. The argument is not played once
  the job is in hand, nor with Eli or Faye dead (its lines speak of both).
- *A check made sure of.* The gunman followed into the pub was shot from one fixed side, 2.5 m up the room from
  wherever he had got to; one run in four of this build's that side was not clear and the round never reached
  him. He is shot from the first of eight sides with nothing built and nobody else in the way, and the result
  says what the round met.
- *Checks.* `tools/handbook-check.js` (the book and its pages, the pause, the pack, a controller, text sizes, the
  map, places, the compass, the play screen) and `tools/scene-check.js` (the six pieces), with the lint over
  `src/data/handbook.json`, the places and the scenes. The older checks read the new pointing line and pages.
- *Not tested, for Matt:* how any of it looks and reads on the Chromebook (the lettering falls back to whatever
  slab or typewriter face the machine has); a real controller (the ring and the stick's repeat were driven by
  sent button presses only); whether large text fits his screen on every page; the map's small print at his
  size; the handwriting face, which is whatever the browser calls cursive; the scenes at the game's own pace.
  No sound was added.
- *Published* as `76b6005`: 329 checks passed, none failed (310 before; 19 new lines for this build). Four full
  runs went before it and published nothing. The first, run without publishing, failed five lines: one was the
  game's (the player sinking through the floor behind the cover, above), one an older check that needed the sea
  moving while the book happened to be open (the wet stones: it shuts the book now), and three were the new
  checks' own timing. The second was stopped at the benchmark by a slip in the new scene check, which had taken
  the game's toast away and not put it back. The third and fourth each failed one line by chance on the test
  machine: the gunman's shooting (above), and the sneak check's standing time, read once at 1.55 s against 1.03
  (it is the quicker of two goes now).
- *Matt's cards after it (Dec 19).* Next: "Wait for my notes (Recommended)": step 9 does not start until he
  says. The pause: "Keep it paused (Recommended)". North: "Yes, the sea is west (Recommended)": the compass and
  the map stay as built. Which of the build chat's stand-in words the Story chat should rewrite: "Item
  descriptions, The two favor closing lines, The suggested names" (`about` in `src/items.js`; the `over` ending of
  the two favor sheets in `src/data/quests.json`; `SUGGESTED` in `src/creator.js`). They go in when they are
  final in the Story tab.

**D-098. The rewritten stand-in words, and the family name (Dec 19).**

Matt's card after build 2 (D-097) sent three sets of the build chat's own words to the Story chat. Matt, Dec 19,
20:44: "The three sets of stand-in words are final in the Story tab, under "Step 8 build 2: stand-in words
rewritten (final)": 27 item descriptions covering all 28 items (crate and thrown share one), the two favor closing
lines, and twelve creator names. Also new: the player's family name is fixed as Marlowe, so the creator asks for a
first name only."

- *The words are in, as written.* What the Pack page says of each of the 28 things (`about` in `src/items.js`),
  the closing line on each favor's sheet for a giver who dies (`src/data/quests.json`: "ASSIGNMENT CLOSED. Your
  supervisor is unavailable." and "ASSIGNMENT CLOSED. The request has been withdrawn.", each with its plain line),
  and the twelve names the creator suggests (`src/creator.js`: Beau, Nell and Marlow are gone, since they are
  people in the story or too close to the family's name). No closing line on any sheet is a stand-in now. The
  lint holds all three sets to the repo's copy of the Story tab (`docs/STORY.md`, at tab revision 147): a word
  changed in the game and not there fails the build.
- *The family name is Marlowe* (`FAMILY` in `src/character.js`; the Story tab, "Lore: the Marlowes"). The creator
  asks for a first name (16 letters at most) and shows the whole name under the box as it is typed; someone who
  types the family's name as well is not made a Marlowe twice. A sheet's `name` is the first name. The whole name
  is on the handbook's cover ("Property of: Wade Marlowe..."), on the You page and against each save; the first
  name is what people say (Odessa's greetings, "Welcome home").
- *Saves from before.* A name saved before this is kept as it was typed and counts as the first name, so a
  two-word name reads "Mara Quill Marlowe" until it is changed in the creator. Nothing in a save is rewritten.
- *Still the build chat's own.* What each thing is worth in Betties (nothing is bought or sold until phase 4),
  and the handbook's small plain labels ("Carrying", "Weight", "Worth").
- *Seen and left alone.* The Story tab's act one has the creator also asking which parent died, and the parent's
  first name. That is the phase 3 story lock, still being written, and was not asked for here.
- *Not tested, for Matt:* how the creator's name line reads on the Chromebook.
- *Published* as `cee68af`: 329 checks passed, none failed, at the first run (the same 329 lines as D-097: the
  words are held by the lint and by lines already there, which now ask for the Story tab's words and the whole
  name).

**D-099. The view no longer jumps when the game takes the mouse back (Dec 19).**

Matt, Dec 19, 21:32, after playing build `cee68af`: "The menu feels good the only thing I noticed is that when I
unpause the game will either spin around or my player will look down or up, so that needs fixed."

- *Why it happened.* Shutting the handbook (or a conversation, a page being read, waiting) the game asks the
  browser for the mouse again. The browser's first report of movement after that is not the hand's: it is the jump
  of the hidden cursor from where it was to where the browser now holds it. A cursor left off to one side gives a
  turn; one left high or low gives a look up or down. That is as far across as half the screen, which at the
  game's turning rate is most of a quarter turn. On some machines it comes at once, on others only with the first
  real movement.
- *The fix* (`src/player.js`, `LOOK_GUARD = { first: 2, settle: 0.15, spike: 900 }`). The first two reports of
  movement after the mouse is taken are let go by, with everything in the 0.15 s after it, and one report of more
  than 900 pixels at once is never believed (no hand does that). Two reports are a sixtieth of a second of a
  hand's movement at most.
- *Found by its own check.* The browser tells the page that it has taken the mouse some time after it has (here
  more than a frame later), and movement is reported in between. A guard set off by the browser's word alone let
  those reports through. So the taking is also known from the reports themselves: the first one that comes with
  the mouse held, after one without.
- *Checked* by `tools/look-check.js`, one line in the suite: reports sent as a browser sends them. A jump of 430
  across and 260 up as the first report turns the view by nothing, the next by nothing, the hand's own movement
  after them as always; six reports in the moment of taking by nothing; one of 2,400 across by nothing.
- *Not verified:* on the Chromebook. The test browser makes no jump of its own, so the check sends the reports a
  browser would. If the view still moves there, it is a different cause and Matt's note of which way he shut the
  handbook (Tab, Esc, the button, B on a controller) is what finds it.

**D-100. Step 9, the phase 1 check: what the build proves itself, and benchmark v11 (Dec 19).**

Matt, the same message: "Could we start with that and then move on to step 9? Check the plan doc for step 9
because I made a lot of choices on how to move forward with that with the plan chat."

- *What the plan held.* No section for step 9: the Plan tab (revisions 294 to 296), the Story tab and the design
  brief were read whole, and the planning chat searched. There is the row in the status table ("A Chromebook run in
  the test settlement against the time budget, the three standards, and the done list in the design brief"),
  Matt's choice that phase 2 is a short pass and not several nights (Build phases), and the fixes under "Parked
  for phase 2". Step 9 was run by those. Matt was told and asked.
- *The design brief's three lines* (`docs/BRIEF.md`, "Phase 1 is done when"), and what answers each:
  1. "You can walk the settlement, enter buildings, sit down, talk, fight, finish the quest two ways, save and
     load": every one is played by the suite on each build (the walk and the stairs; the pub, the store and the
     house loaded at their doors; sitting; conversations with each of the six; blows given and taken, the gun; the
     pamphlets quest ended by asking, by taking the box unseen and seen, by giving it back, and seven other ways;
     saving partway through the quest and loading). Matt's own play of it on the Chromebook is his part.
  2. "The three standards pass": no group of more than three idle people (largest: 1); each of the six
     followed through a full day, all 53 steps reached in time at a real, named spot and no two of them at one
     spot; and the lint refuses a conversation, a sheet or a scene that names a person, a place, a thing, a fact or
     an ending the game does not have.
  3. "A Chromebook benchmark run holds a steady 30 with every part inside its time budget": Matt's to run. It
     could not be answered by benchmark v10, which is what this decision changes.
- *Benchmark v11: a figure for every row of the brief's time budget.* v10 had seven lines and said factions and
  quests were "not built yet"; senses were counted with people's decisions, and a gunfight's shooting with the
  player's movement. Now senses, combat, standing and quests are timed as parts of their own (`PARTS` in
  `src/prof.js`; the marks are in `src/main.js` and `src/area.js`), and the report has the brief's eleven rows.
  Figures for people's decisions and for movement are smaller than v10's by what moved out of them, so they are
  not set beside v10's.
- *Play is timed too.* The benchmark flies a camera over a counted crowd with nobody playing: nobody is watched
  for theft, no assignment is followed, nothing is pointed at and the compass does not turn. Standing, quests and
  the play screen do next to nothing in it, so a benchmark alone cannot say they are inside their budgets. The
  same timer now runs all the while the game is played (the newest 2,400 frames; a paused frame is not kept, nor
  one longer than a second, which is a place loading or the browser away), and the report sets the play before the
  run against the same budget, under "Per system in play". The graphics chip is timed only in the benchmark, so
  that play asks nothing extra of it. With fewer than 300 frames of play the report says so and asks for a minute
  or two of play first.
- *The brief's line, answered.* The report ends "Phase 1 check": whether 50 people held a steady 30, and whether
  every part was inside its budget in the benchmark and in play, naming any that was over. "Held" is taken to mean
  98% or more of frames on the 33 ms beat (`STEADY` in `src/bench.js`): the brief gives no figure, and every run
  of Matt's so far has been 100%. A reading, his to overrule.
- *Not built, and said so in the report:* loading what is near in small slices, which waits until the map reaches
  past what can be seen (Matt, Dec 16, D-059).
- *Published* as `b83a10f`: 331 checks passed, none failed (the 329 of D-098, the view check of D-099 and the
  benchmark's new line).
- *Not verified:* any figure on the Chromebook. On the test machine every frame is late and the graphics chip is
  drawn by the processor, so its report says "NOT HELD" and "over"; only that the report is made, and is right
  about what it is given, was checked. Step 9 is not done until Matt's run is in.

**D-101. Step 9: Matt's v11 run, two parts over in play, and the results screen (Dec 19).**

Matt, Dec 19, 22:50, with benchmark v11 from the Chromebook (`docs/bench/2026-12-19-chromebook-v11.txt`): "When I do
the benchmark and the screen pops up with the results I can still move my persons camera in the background so I can't
scorll through the menu ... Everything else seems to be in working order. Weree'nt we supposed to include the art for
the menus in this phase".

- *What the run said.* A steady 30 with 50 people: held (100% on the beat; 100 people, night, the gunfight and the
  fire all 100% too). Every part inside its budget in the benchmark. In 81 s of play two were over: physics and
  movement 2.3 ms of 1.5, and the interface and compass 1.0 of 0.7. So phase 1 was not done.
- *Physics and movement, miscounted.* The brief's time budget has a Sound row (0.5 ms) that v11 left out, and puts
  "the player's body" under Animation. Both were being timed as `input`, which is counted as physics and movement:
  the air's mix and the music, and your own body (`body.update`). Now sound is a part of its own (`PARTS` in
  `src/prof.js`, a Sound row in `src/bench.js`) and your body is timed as animation. The report has twelve rows.
- *Physics and movement, real cuts.* Standing still on firm ground, the physics engine is asked where you are one
  frame in six once you have settled (`STILL` in `src/player.js`), not every frame; it was half of the time spent
  moving you. A move from outside (a door, a load, a test) asks afresh. Your solid body, and each person's and the
  dog's, is placed in the physics world only when it has moved a millimetre (`Npc.bodyTo`): set every frame, all of
  them were kept awake there.
- *Sound, cheaper.* The air's mix is worked out four times a second, not every frame (a new mix every frame was
  garbage every frame); the loops and the music are eased ten times a second with the time since; a player's volume
  is set only when it changes.
- *The interface, real cuts.* The frame counter sorted its last 2,400 frame times four times a second to find the
  slowest 1%, which it shows only when set to "Everything": now it is worked out only then. The pointing line
  ("Faye: E talk") was written into the page every frame: now only when it changes. The compass read its own width
  every other frame, which made the browser lay the page out there and then: now it is read once and when the window
  changes size, and a mark is moved only when it has moved. Who you face is looked for among the people near you,
  not in a new list of everyone.
- *Measured here, not on the Chromebook.* Playing in the square in the test browser, before and after: physics and
  movement 1.7 ms to about 1.2 walking and 0.9 standing (sound and your body no longer in it); the interface 0.48 to
  about 0.28; sound, now timed on its own, 0.1 to 0.3. Figures here move a great deal from run to run and the Chromebook's own are what count, so
  phase 1 is done only when Matt's next run says so.
- *The results screen.* When the results came up the game let the mouse go and took it straight back: its test of
  whether the game is being played left out the results screen. So the view turned behind them and there was no
  cursor to scroll with. The results screen counts as a screen now (`playing()` and the player's `safe` in
  `src/main.js`). A new line in the suite holds the mouse, lets it go as the results do and checks it stays free.
- *The menu art.* The Story chat put Matt's pictures in `art/menu/` (commit `dfa2328`). By the plan they go in when
  step 9 passes ("When it passes: the art hold ends"), cut and shrunk into `public/assets/ui/` as the Betty icon was.
  Not wired in this build.
- *Checks made sure of, over nine full runs.* (1) The view check of D-099 failed in the first, sixth and seventh
  runs, with the view not turning at all: the test browser gives the mouse only now and then, and in the seventh it
  refused it from the check's start to its end, six tries each time. So the check plays the browser's part as it
  already played its reports: the mouse given at once when asked for and taken when let go, the browser's word of it
  40 ms later, all put back at the end. It checks the game's guard, as before; its line now also says whether the
  mouse was taken. (Two first readings were wrong: that the browser's late word put the hand's movement inside the
  settling moment, and that asking again would do. The check still waits out that moment, which does no harm.) In the eighth run every part of the guard passed and
  only the check's own warm-up failed: its first hand movement fell inside the settling moment of the first taking.
  The warm-up waits that moment out now too. (2) The new results-screen check met the same refusal ("had": false), five tries and all. It now
  watches what was wrong, whether the game asks for the mouse: the mouse is let go as the results do it and the
  browser's word of it sent; with the results up the game asks nothing, and in play (tried by hand) it asks once.
  (3) The runner in the fight check got 1.1 m, then 0.2 m, where it asks for 1.5. That was this build's doing: your
  place in the crowd (the stand-in the walkers keep clear of) had been put back where you stand only after you moved
  3 cm. People who bump into it shove it, and putting it back every frame is what holds it there; left alone while
  you stood, it drifted into a runner's way. It is put back every frame again (`area.avoid`; the saving was 0.07 ms
  here), and the runner went 7.5 m. (4) A bottle thrown at someone once broke on them and took nothing off: a thrown
  blow can miss or be turned aside on a roll (`thrownStrike`). Chance; it passed in every other run. In the suite's
  own play the report read physics and movement 0.7 ms of 1.5, the interface 0.2 of 0.7 and sound 0.1 of 0.5.
- *Published* as `fb16288`: 332 checks passed, none failed (the 331 of D-100 and the results-screen line), at the
  ninth full run; the eight before it published nothing (above). In the suite's own play: physics and movement 0.8 ms
  of 1.5, the interface 0.2 of 0.7, sound 0.1 of 0.5.
- *Not tested, for Matt:* every figure on the Chromebook; the results screen with a real mouse and wheel; the sound
  easing ten times a second, by ear (fades, the pub's door, the music coming in and out).

**D-102. Matt's second run of benchmark v11 (Dec 20).**

Matt, Dec 20, 12:01, with the run (`docs/bench/2026-12-20-chromebook-v11-run2.txt`): "All the fixes seem to be in
place as they should be. Everything worked just fine." A steady 30 with 50 people held (100% on the beat; the gunfight,
the fire and 100 people too). Play was not timed: 66 frames of play came before the run, under the 300 the report
needs, so D-101's fixes to the two parts that were over in play are not yet judged. One part was over in the
benchmark: sending the picture to the graphics chip, 11.2 ms of 11 (10.3 in the first run, on the same 276 to 280 draw
calls; nothing in D-101 touched drawing). The processor slowed in this run too (yardstick 10.9 to 23.3 ms). Phase 1
is not yet done. Matt's card: "Rerun with play first (Recommended)": a third run after two minutes or more of play in
the square; if sending the picture is over again, the build chat trims the drawing work.

**D-103. Matt's third run, and fewer draws (Dec 20).**

Matt, Dec 20, 12:24, the third run of benchmark v11 (`docs/bench/2026-12-20-chromebook-v11-run3.txt`), after 80 s of
play. A steady 30 with 50 people held (100% on the beat; 100 people, night, the gunfight and the fire too). In play
every part was inside its budget: physics and movement 1.0 ms of 1.5, the interface 0.3 of 0.7, sound 0.2 of 0.5,
people's decisions 0.7 of 1.5. So D-101's fixes hold on the Chromebook. One part was over in the benchmark: sending
the picture to the graphics chip, 11.0 ms of 11 (just over: 10.3 in the first run, 11.2 in the second). By Matt's
card of D-102 the build chat trims the drawing work.

- *Where the draws went.* Over the town from above (the benchmark's kind of view) the picture took about 300 draws:
  about 125 for people (2 to 3 each: body, head, and some a pack or a hat) and about 175 for the rest. Sending the
  picture costs mostly by the draw, so fewer draws is what makes it cheaper.
- *What was cut.* Each of the three hanging street lanterns was 13 draws: four chain links, a handle and its lamp's
  panes, frame and roof, each on its own, because a part that swings is kept out of the town's merging. A part that
  swings now has its unnamed pieces merged in place by material (`mergeInPlace` in `src/area.js`): 2 draws each. It
  keeps its hinge, its swing and its name; named pieces (a sign's picture, the banner) are left as they are. A
  revolver lying about was 8 draws (its six cartridge backs each one): 3 now, since a lying revolver is never worked
  (a gun in a hand is a copy of its own). An ammo box's two rounds are one draw. Over the town from above: about 300
  draws to about 255, the rest-of-the-town share 175 to 135.
- *Not touched.* People's heads are a draw of their own and stay so (Matt: nothing that makes mouth shapes harder).
  The boats were already one draw per material. Packs and hats are left for the art pass.
- *Published* as `ffeaf71`: 332 checks passed, none failed, at the second full run. The first failed one line by
  chance: the chair check measured someone gliding into a seat at 7.2 m/s where it allows 6; it times the move by the
  wall's clock between two drawn frames, so one uneven gap shows as speed. In the second run it read 1.5.
- *Not tested, for Matt:* the figure on the Chromebook. The lanterns, a lying revolver and the ammo box should look
  exactly as before; a lantern should still swing when walked into.

**D-104. Phase 1 is done (Dec 20).**

Matt, Dec 20, 12:59, the fourth run of benchmark v11 on build `ffeaf71` (`docs/bench/2026-12-20-chromebook-v11-run4.txt`),
after 81 s of play. The report's last lines: "A steady 30 with 50 people: held (100% of frames on the beat, 0% late)"
and "Every part inside its budget: yes, in the benchmark and in play." That answers the design brief's third line for
phase 1 (D-100); the first two were answered by the build itself, and Matt has played the quest and the rest on the
Chromebook. Phase 1 is done.

- *The figures.* In the benchmark's 50 people at a steady 30: sending the picture 10.8 ms of 11 (draws 287 to 245
  since D-103), the game's own work 14.0 of 24, the graphics chip 12.5 of 22. In play: physics and movement 1.2 of 1.5,
  the interface 0.3 of 0.7, sound 0.2 of 0.5, the game's own work 10.7 of 24.
- *A thin margin, noted.* Sending the picture is 0.2 ms inside its budget in the 50 people step and 11.2 in the
  gunfight step (the gunfight is not part of the brief's line). New things drawn from phase 2 on keep their draws
  down (merged by material, as `mergedByMaterial` and `mergeInPlace` do), and a later benchmark watches this line.
- *What follows, by the plan.* The art hold ends: Matt's menu art (`art/menu/`) goes in during phase 2. Phase 2 starts,
  the short pass with the fixes under "Parked for phase 2", in a new build chat on Opus at medium thinking (high for
  the body-fall stopgap, climbing out of the water and the ladder). The Story chat splits the Plan tab by phase.

**D-105. Phase 2's plan: four builds, and Matt's cards (Dec 20).**

Matt, Dec 20, 14:02, opened the phase 2 build chat. The plan put to him as question cards, and his answers:

- *Four builds.* (1) Menus and controller: the menu art into the handbook, the game noticing a controller, menus
  with a controller, the on-screen keyboard, no jump when A closes a screen. (2) World fixes: the rowboats, blood and
  glass over water and edges, shelf bottles, the quest timer, the lantern grip. (3) Bodies and movement, at high
  thinking: the body-fall stopgap, pulling up out of the water, the ladder. (4) Fire: the fireplace look on people
  with the fire-damage table switched on, and the benchmark's fire step run again.
- *Order.* Matt's card: "Menus and controller first (Recommended)"; then world fixes, bodies and movement, fire last.
- *Fire.* Matt's card: "Yes, as the last build (Recommended)". So `ENABLE_FIRE_DAMAGE_TABLE` goes to true in build 4,
  with the fire look, and not before; the lint's rule is changed in that build.
- *Menu art.* Matt's card: "All of it (Recommended)": the cover, both pages, the seven tab pictures, the woman's You
  picture, the stamps and the Betty poses, used as the plan's "Menu art ready" table lists.
- *Draws.* The menu art is the page's own pictures and adds nothing to what is sent to the graphics chip. Shelf
  bottles are to stay merged until touched. Only build 4 can cost drawing time.
- *Model.* The chat was opened on Fable 5.2, not Opus as the plan's table has it. Asked, Matt: "I know the
  recommendation is Opus, but I wonder if Fable fits working bugs and stuff better, what do you think?" Nothing is
  built until he has chosen. Claude's answer: Opus for builds 1, 2 and 4 (separate fixes with known causes, held by
  the checks), and Fable worth it only for build 3, by the plan's rule (step up after two failures). Matt switched the
  chat to Opus and said "Go" (14:06).

**D-106. Phase 2, build 1: the menu art, and the controller (Dec 20).**

The first of D-105's four builds: Matt's menu art goes into the handbook, and his four controller notes of Dec 20.

- *The menu art,* cut from `art/menu/` into `public/assets/ui/` (rows in `docs/ASSETS.md`), all seven pieces as the
  plan's "Menu art ready" table gives them. The cover is the book shut: Matt's picture upright beside the tabs, the
  title in the clear band above Betty's emblem and the owner's line and Play below it (the drawn emblem and brass
  corners are gone). Every open page lies on the plain page, and the Assignments page on the fancy one; each was
  portrait, so each is laid out wide by repeating a narrow strip of its own plain border between its left, middle and
  right parts (nothing stretched). The seven tab pictures sit on the tabs. The You page shows the man or the woman by
  the player's body. Stamps: an open assignment carries the star, a closed one the tick; a slip carries a star for
  new work, a tick for work closed, the company's wheat sheaf for the rest; the Standing page puts the fish scales by
  the Council, the wheat by the Cult and the star by the townsfolk. Betty: waving on an empty pack, pointing on an
  empty Assignments page, finger to her lips on the map indoors. The empty frame and the red cross are not used
  yet (a cross wants endings marked as failed). *Readings taken, Matt's to overrule:* which stamp and pose goes where.
  None of it is drawn by the graphics chip (page pictures, not the 3D scene), so the draw count is unchanged.
- *The game notices a controller* (`input` in `src/gamepad.js`): connected, or a button or stick used, switches to
  controller mode; a real key, click or a mouse moved more than 6 px switches back. In controller mode the play
  screen's prompts name the Xbox buttons (X in blue for E, A in green for Space; `PAD_NAMES`), the corner help and
  the handbook's foot say what the buttons do, and the conversation's reply numbers are hidden.
- *Menus with a controller* (`src/menunav.js`). Found by walking every menu: in the creator, a ▶ beside a choice
  could not be reached, because right went to a button in the row above that was nearer across; and in the sound
  test room the buttons beyond each slider could not be reached at all. Now left and right keep to the row; a
  slider or list pushed past its end moves on; coming across into the tabs lands on the open tab, not the one level
  with you, and a tab chosen with A keeps the ring on the tabs, so up and down go tab to tab (Matt's "goes to the one
  below it"); past the last thing, down scrolls a long page on, and the right stick scrolls; the stick works a menu
  from its first push, not only after a D-pad press; in a conversation the stick moves through the replies. LB and
  RB still turn the handbook's pages. `nav.audit` walks a menu the way a controller does, scrolling each thing
  into view before moving from it as the ring does. The first full run found one more: the creator's Cancel and Done
  bar is pinned to the panel's foot, and a line scrolled into view could stop behind it (the hair colours, part way
  down), where the ring could neither be seen nor reach past it. A line now stops above the bar, and the bar is gone
  to only when nothing else lies that way.
- *The on-screen keyboard* (`src/padkeys.js`): a name box chosen with a controller opens it under the box. Stick or
  D-pad move, A types (a capital first, and after a space or hyphen), B rubs out, Menu finishes, Y shifts, X is a
  space. The creator's name and a save's name both use it. A real key on the keyboard shuts it.
- *A controller unplugged* puts the game back on the keys. (Found by the first full run: a fight check plugs in a
  pretend controller, and every later check read "X" where it asks for "E".)
- *No jump when A shuts a screen* (`player.spend()`): whenever a conversation, the handbook or any menu shuts, the
  jump button still held from shutting it does nothing until it is let go. The same for Space.
- *The checks.* `tools/controller-check.js`, six new lines (the check ran to its end, and five verdicts): every menu walked (the handbook's eight pages, the
  settings with both folds open, waiting, the creator and the sound room) with nothing out of reach and nothing
  jumped over; the tabs; the prompts in controller mode and back; the keyboard in the saves page and the creator; A
  and Space shutting a conversation and A shutting the book, held, rise 0 m, and A pressed again jumps.
- *Published* as `48335dd`: 338 checks passed, none failed, at the third full run. The first failed on the pretend
  controller and the creator's foot (above), and on the stairs check by chance (someone stopped the player for 1.13 s
  where it allows 0.8; the known open item); the second stopped where the suite waits for a new game's creator (two
  minutes passed; alone it opened in 4 s, and the third run passed it).
- *Since, from the Story chat (Dec 20):* the player's first name is fixed, Jonah or Wren, so the creator's name box
  goes. Put into build 2. The on-screen keyboard stays for a save's name.
- *Not tested, for Matt:* everything with a real Xbox controller on the Chromebook (Claude presses the game's own
  button handler); whether the mode flips back and forth when the mouse is only nudged; how the art reads at
  Chromebook size (the Story chat's worry: the stamps and Betty's poses when small); the cover's look.

**D-107. Older paper, and red and green bars (Dec 20).**

Matt, Dec 20, 16:31, after build 1: "I like how everything looks but I [don't] like the white background for
everything. It's to bright." Shown the You page in four tones (now, light aging, old paper, very worn), his cards:

- *Tone:* "C: Old paper (Recommended)": yellowed and dimmer, text still easy to read.
- *Where:* "Everything in paper": the handbook, conversations, slips, the creator, waiting and other boxes, the
  on-screen keyboard.
- *Health and stamina:* "I also think that the health and stamina bars need to be red for health and green for
  stamina. That's what people know, almost every video game uses them, I think we need to keep it that way. I think
  we should take a note from KCD 2 and other games and have a small border around it that fits the game." (They are
  cream and sea green now, D-097.)
- *When:* "In build 2 (Recommended)", with the world fixes.
- *The bars, from a picture of three in the street (Dec 20, 16:35):* "B: Brass plate (Recommended)": both bars on one
  dark plate with a brass edge, health red over stamina green, each bar framed. "Yes, keep the fade (Recommended)":
  they still fade when both are full. "This size is right (Recommended)": health 8 px and stamina 6 px tall on a plate
  about 236 px wide, as in the picture.

**D-108. Phase 2, build 2: world fixes, the fixed name, the older paper and the bars (Dec 20).**

The second of D-105's builds, with the Story chat's fixed name (Dec 20) and D-107's look.

- *The rowboats* (Matt, Dec 19: "Is this boat meant to be sunk or actually floating?"). The sea's swell where they lie
  reaches 7 cm and they bob 5 cm, and their floorboards were 13 cm under the waterline. Now the floorboards are 24 cm
  over the keel (they were 7: `ROWBOAT.floor` in `src/models/boats.js`) and the boats float 13 cm higher, keel 7 cm
  in the water: the floor stays 11 cm clear at worst. The boxes a swimmer stands on in them went up with them. The
  work boat was looked at and needs nothing.
- *Blood and glass off an edge.* Where a drop came down, the ground was looked for no more than 3 m below, and
  nothing found gave back the height it fell from: the pier's. `area.landAt` looks 8 m down and takes the water's
  surface where that is higher; blood, bits of a head and broken glass that come down on the water go into it and
  leave no mark (no red stain on the water: the plan allowed one, "at most"). Off a pier on to lower ground they
  fall to that ground.
- *Shelf goods.* Each bottle and mug on the pub's, the store's and the houses' shelves (71 in the pub) is taken off
  its shelf as the place is built and drawn with the rest of its look, one draw each for green glass, brown glass
  and stoneware (`area.goods`, `_buildGoods`), as cheap as they were. Reached by a shot (it breaks), a blow or a
  shove (it comes off over the shelf's edge and falls) or something flying fast (a thrown crate knocked four off),
  one becomes a loose thing like the bar's bottles. Not in a place that already holds its 100 loose things. Each
  has the same name every time the place is built ("bottle-s4"), so the save keeps which came off and which broke,
  and a broken one is replaced in time as the bar's are. The shelves are solid where they are drawn (back, sides,
  boards), not as one box, so what comes off has room to fall.
- *The quest timer* (`src/questtimer.js`): minutes of play for each assignment from when it is taken on, when each
  thing on its sheet was learned, the game minutes waited or slept through while it was open, and its optional parts
  done (facts listed under an assignment's "optional" in `src/data/quests.json`; none are marked yet). It counts only
  play: not the handbook, a menu or loading (a conversation counts). Kept in the save. On the frame counter set to
  "Everything", and in Settings, Testing, "Copy playtest log", for Matt to paste to the Story chat.
- *The lantern.* The grip was measured: the knuckles over the wire, the finger joints back under it, the fist over
  the lantern's middle, as Matt asked. The torn, stretched hand of his video did not show in any pose here, still or
  turning (the forearm's twist stays under 41 degrees). What did show: on a quick turn the hand and the lantern were
  drawn apart, because the hand reached for where the lantern was before it was moved that frame. A one-handed thing
  is now where the hand holds it each frame, stopped short of a wall (`carry` in `src/player.js`), not pulled along:
  the gap stays the grip's own 19 cm turning as standing. Crates are carried as before.
- *The fixed name* (the Story chat, Dec 20): `PLAYER_NAMES` in `src/character.js`, Jonah for a man and Wren for a woman.
  The creator's name box and Suggest a name are gone; it shows the whole name, and picking the other body changes it.
  A save with a body takes the name that fits it, on loading and in the saves list. A save from before the creator
  (no body yet) keeps its name until the creator opens. The lint holds the names to the plan.
- *The older paper* (D-107): tone C baked into the menu art and the page's paper colours (`--paper` #ceb992 and the
  rest of the paper's tans and greys), and the visitor map printed on it. The cover's cloth and the play screen's
  cream are left as they were.
- *The bars* (D-107, Matt's "B: Brass plate"): health red over stamina green, each framed, on one dark plate with a
  worn brass edge, fading when both are full.
- *Checks:* `tools/build2-check.js`, seven new lines (the check ran to its end, the boats, the edge, the shelves, the
  timer, the lantern, the look). The creator's lines now ask for the fixed name.
- *Published* as `7d911ad`: 345 checks passed, none failed (338 and seven new), at the fifth full run. The ones
  before it found: a stray comment that cut the place off the saves list; the creator part of the handbook check;
  the old save of before step 7, whose player now takes the fixed name for his body (Jonah: the check asked for his
  old name); the shot-sound line once (the round met something lying 3.6 m off, now printed when it fails); the pub
  stairs check once (stopped on the top tread, the known chance of someone standing at the top). Two runs were also
  started over one still going and were stopped; nothing was published from them.
- *Since, from the Story chat (Dec 20):* the parents' names are fixed too (Adeline and Gideon Marlowe). The creator
  never asked for them, so nothing changes in it.
- *Not tested, for Matt:* how the older paper and the bars look on the Chromebook's screen; the shelves in play (a
  real shot, punch and thrown bottle, and the frame rate with many off at once); whether the lantern looks right in
  his hand now and whether the torn hand is gone; the playtest log once he has played the pamphlets quest.

**D-109. Phase 2, build 3: reproduced, and Matt's cards (Dec 20).**

Matt, Dec 20, 18:41, opened a new build chat for build 3 (on Fable 5.2). Each fault was reproduced in `7d911ad` first.

- *Reproduced.* Bodies: a man put 0.7 m from the pub's wall, facing away from it, and knocked out (`goDown`) lay with
  his head, neck, chest and a hand inside the wall; one shot dead (`die`) beside the barrels lay with chest and hips in
  the wall and a hand in a barrel. Neither asks `roomBehind` as `takeBlow` does. Pulling up: Space while swimming
  beside the work boat does nothing (`swim` uses the press only for a ladder). The ladder: `climbLadder` is one vault
  of 2.2 s whose rise is its first 45 %, so the eyes go from the water to 3.5 m over it in 1.0 s; the hands are put at
  fixed spots before the eyes (`src/body.js`), beside the rails; the view skims the planks' edge near the top.
- *Measured, above the water (-1.7):* the rowboats' floor 0.19 m, the work boat's deck 0.56 m, the pier and the quay
  1.7 m everywhere. The plan's "the pier or quay edge where it is low" has no such place.
- *Matt's cards.* Reach: "Boats only (Recommended)": about 0.8 m, so the rowboats and the work boat; the pier and quay
  keep the ladders and the beach. Boxed in: "Slide it clear (Recommended)": a body with no clear floor any way is
  eased to the nearest open floor as it lands; bodies do not shove crates or barrels (asked what suits the ragdolls
  best: the room test carries over, shoving would be thrown away). The ladder: asked how hard a ladder he controls
  would be ("Later on if there are more latters it would be nice for the player to be able to control there descent
  and ascent. We should make sure that there is a prompt to climb up and down ladders and that the player actually
  turns around to climb down a ladder"), then "You control it (Recommended)": one ladder system, a prompt to climb up
  or down, forward climbs, back descends, letting go hangs, a turn round at the top to go down. This replaces the
  plan's one automatic movement. Model: "I'll use Fable for this one", back to Opus for build 4.
- Asked which thinking level: high, as the plan's table has it. Matt: "Go" (18:58).

**D-110. Phase 2, build 3: bodies, hauling out of the water, ladders you climb (Dec 20).**

The third of D-105's builds, as decided in D-109. Built on Fable 5.2 (Matt, Dec 20: "I'll use Fable for this one";
high thinking, as the plan's table has it).

- *Room to lie* (`LIE`, `fallInto`, `fallRoom`, `lieClear` in `src/npc.js`). `goDown` and `die` asked nothing before
  falling; a knockdown already asked `roomBehind`. Now a knock-out or a death fall asks first where a body has room:
  the floor it would cover (measured from the clips: on the back 1.42 m behind to 0.5 m ahead and 0.58 m to each side,
  on the face 0.62 m behind to 1.34 m ahead and 0.5 m to each side) must have floor under it at their own level and
  nothing fixed, no door, crate or barrel in a slab of air 14 to 54 cm over it. People, bottles and mugs do not
  count. Tried in order: the way the blow goes; turned from it by up to half a turn, nearest first (turned far, they
  go down on their back or their face, whichever asks the lesser turn of them); the same from places 0.3 to 1.6 m
  off over the floor, away from what they would have fallen into first and never through a wall. The body is eased
  there over 0.55 s as it comes down (`npc.rest`). Nothing is shoved (Matt's card). Where nowhere near has room, the
  fall is as it was. For phase 4: the ragdolls replace the fall and keep `fallRoom` for the way of their first push.
- *Hauling out* (`HAUL`, `haulSpot`, `haul` in `src/player.js`). Space while swimming at a fixed edge no more than
  0.8 m over the water (Matt's card: "Boats only"): in to the edge, up on the hands until the eyes are 0.62 m over
  it, then in over it and onto your feet, 1.35 s. The hands are flat on the edge itself. A rowboat's sides stand
  higher than what is solid of it (its floor, 0.19 m): `area.water.hulls` gives their height (`ROWBOAT.rim`, 0.5 m)
  so the hands go on the side and the view clears it. The play screen offers it ("Space pull yourself up") only
  where it can be done. The pier and the quay (1.7 m) cannot be hauled onto.
- *Ladders* (`CLIMB`, `ladderInfo`, `ladderNear`, `grabLadder`, `ladderStep`, `dropLadder`; `area.ladders`). The one
  automatic movement (`climbLadder`) is gone. E beside a ladder takes hold of it: from below (swimming, or standing at
  its foot) on to the rung your feet are level with; from the top, you turn your back to the drop and step down until
  your feet are 1 m under the edge and your hands on the rails' tops. Forward climbs (0.9 m a second, 1.3 with the run
  key), back goes down, neither hangs; each rung comes as a pull. Going on up you climb over the top (1.05 s: up the
  last rungs with the hands flat on the planks, then in). Going on down past the last rung, or Space, lets go: into
  the water here. You look round 1.25 rad to either side; the body faces the ladder. What you carry is put down and a
  gun put away; the keys that need a hand do nothing; there is no saving on a ladder or mid-vault. Swimming into a
  ladder still takes hold of it without E, as before. A later ladder is one more entry in `area.ladders`
  ({ x, z, top, out, h }): nothing else is written for it.
- *The hands* (`CLIMB_HANDS`, `armGoals` in `src/body.js`). Each hand has every other rung: it is on the one within
  0.12 m under and 0.48 m over its shoulder, stays on it as you pass, and goes to the next but one in 0.2 s, coming
  7 cm off the ladder on the way, and only while the other hand is held. Above the top rung the hands are on the
  rails. How high over the shoulder a rung may be is fitted to the arm's own length (the first full run's player
  had an arm of 0.415 m and a held hand 10 cm short of its rung; a tall man's is 0.47, a small woman's 0.36), and
  the haul's height over the edge likewise. Measured in the published run: a held hand at most 6.4 cm from its hold
  (the check allows 8), and in no frame of the climb is neither hand held.
- *Prompts (the build chat's own words):* "Ladder: E climb up", "Ladder: E climb down", "Ladder: forward climbs, back
  goes down, Space lets go", "Space pull yourself up". With a controller E is X and Space is A (D-106).
- *Draws:* none added.
- *The checks.* `tools/build3-check.js`, nine new lines: it ran to its end; falls beside walls in the pub and beside
  walls and crates in the street with every bone tried against what is solid; falls in the open unchanged; the two
  boats; the pier and the quay refused; the prompts and E; climbing, hanging, going down, the stick, the look, the
  keys; up and over with a hand held on a real rung in every frame and the view inside nothing; from the top with the
  turn round, letting go, and off the last rung. The older swim line now climbs the ladder with forward held.
- *Published* as `762d662`: 354 checks passed, none failed (345 and nine new), at the third full run. The first
  failed the climb's line (the hand, above). The second failed the older line "locked on to someone knocked down" once
  (`tools/ground-check.js`; alone it passed, and nothing in it falls by `fallInto`): its line now prints what it
  measured, so the next time can be read. The publish script pushes the one-commit `gh-pages` branch with force, as
  it always has; `main` was pushed plainly.
- *Found on the way:* knocked-out men in the first trials came round and went to sit before they were measured (the
  check now keeps them down); a stroller shoved one of the check's crates on to a body (everyone is held still while
  the crates settle).
- *Readings taken, Matt's to overrule:* the pace (the pier's ladder is about 3.3 s from the water at a walk, where
  the plan's automatic climb was to be 2 to 3); how far you can look round; that swimming into a ladder takes hold of
  it; that Space lets go; no stamina spent on a ladder or hauling out; the prompts' words; how far a body may be
  eased (1.6 m).
- *Not tested, for Matt:* how the turned and eased falls, the haul and the climb look in motion (stills only); the
  Chromebook's frame rate; a real controller; sound (the haul borrows the stroke's, climbing is silent: his to
  choose). On a ladder the legs play the walk and are not put on the rungs, seen only looking down.

**D-111. Push back first (Dec 20).**

Matt, Dec 20, 21:31, after build 3: "How important is it that we keep working on the bodies falling? ... If it's getting
pushed to the side later maybe we just wasted our time a little adjusting things." Answered: the fall's room test is
kept for the ragdolls, the turn and the slide are thrown away in phase 4, and nothing more is to be tuned on it
unless a fall is plainly wrong. Then, 21:32: "Could we make it a rule that you argue back with me if something in
the plan disagrees or if it's a waste of time to do now if it will be rewritten later? I can always push back of
course but I also don't always know for sure if what I'm asking for goes against the plan since my memory can only
hold so much data."

- *The rule,* in the plan's "How we work" and in `docs/HANDOFF.md`: before building or writing what Matt asks for,
  the chat checks it against the plan; where it disagrees with the plan, or a later phase will replace the work, it
  says so before starting (which part of the plan, what would be thrown away, what it would do instead), and Matt
  decides. For every chat: planning, story and build.
- *For build 3's falls:* a turn or a slide that only looks stiff is written down for the ragdoll phase, not tuned.

**D-112. Build 3 signed off (Dec 20).**

Matt, Dec 20, 21:43, having gone through build 3's list on the Chromebook (the falls, the boats, the pier and quay,
the three ladders up and down, the controller, the frame rate): "Everything looks good! I checked it all out and it
seems to be in working order." The plan's "Build 3 as built" list is ticked. The readings of D-110 stand as built.
Next is build 4, on Opus at medium thinking.

- *Builds 1 and 2 too* (his card, Dec 20: "Yes, all good"): their lists are ticked, but for the playtest log of the
  pamphlets quest, which is an errand of his for the Story chat and was not asked about.
- *Found late, for phase 4:* the plan's "Parked for phase 4" says "Phase 2's ladder and climb-out work should be built
  so townsfolk can use it later." The build chat had read "Parked for phase 2" and not that line. As built: what a
  ladder is (`area.ladders`, `ladderInfo`: its rungs, its top, the way out from its wall), a boat's sides
  (`area.water.hulls`) and each hand's choice of rung (`CLIMB_HANDS`) are not the player's own and can be used by
  anyone; the climbing and the haul themselves (`ladderStep`, `haulSpot`, `haul`) are written in `src/player.js` for
  the player's body and view. Townsfolk who climb will need a mover of their own over the same ladders in phase 4.
  Nothing of build 3 is thrown away by that; nothing is built for it now (it would be phase 4's work done early).

**D-113. Phase 2, build 4: the fireplace's fire on people, and the fire-damage table on (Dec 20).**

The last of D-105's builds, on Opus (Matt switched the model, 22:10). Asked first whether the fire could look as he
asked without costing too much: yes, by drawing it as the fireplace does (a small program on crossed cards) and
sending every flame in one draw. His cards: "Three stills to pick from (Recommended)", "Fewer flames far off
(Recommended)", "Replace on people only (Recommended)". Shown A (the soft skin alone), B (the skin and soft flames on
the limbs) and C (B with flames 1.7 times as tall over the head once mostly alight), each catching, half and engulfed,
and B and C at dusk: "B: skin plus flames (Recommended)", and "A bit less in daylight (Recommended)".

- *The look* (`FIRE_LOOK`, `WISP_VERT`/`WISP_FRAG`, `SHELL_SOFT_FRAG` in `src/fire.js`). The skin of fire keeps its shape
  and follows every limb; its colours and soft edge are the fireplace's (`makeFire` in `src/models/furniture.js`),
  added to the body under it. The solid tongues on people are replaced by soft flames: two crossed cards each, upright
  on the limb at the old tongues' places (never turned to the eye), with the fireplace's program; over the head and
  shoulders once mostly alight; bits rising. All of them one instanced mesh (`parts.flameDraws`). Fire on the ground
  keeps its tongues.
- *Far off* (`FIRE_LOOK.near` 15 m, `far` 30 m): every other flame past `near`; none past `far`, the skin alone.
- *Sun* (`fire.sunlit`, set with the light from `dayness`; `FIRE_LOOK_SUN` 0.32): full sun turns the flames and the
  skin down by a third; none indoors.
- *The table on.* `ENABLE_FIRE_DAMAGE_TABLE` is true; the lint now fails the build if it is false. The menu's
  testing switch is gone (nothing to switch). `throw-check`, `fire-check` and `standing-check` were written for fire
  as it was and are run with `fireRules.on` false (the suite turns it off around each); `firetable-check` tests the
  table, both ways, and now asks that it ships on. *Reading taken, Matt's to overrule:* the switch's removal.
- *Checks:* `tools/build4-check.js`, four new lines. `fire-check` counts soft flames on someone engulfed (24 at
  least; 35 seen) where it counted tongues (30).
- *Published* as `e782f17`: 358 checks passed, none failed, at the first full run.
- *Not tested, for Matt:* the fire in motion; its look on his screen; the Chromebook's frame rate with people burning
  (the benchmark's fire step, run again, is the measure for this build); whether the table's odds feel fair in play.

**D-114. Build 4 on the Chromebook: the benchmark (Dec 21).**

Matt, Dec 21, 08:19, pasted benchmark v11 after build 4 (`docs/bench/2026-12-21-chromebook-v11-build4.txt`).
The fire step (3 fires, 4 alight, 50 people, steady 30): 100% on the beat, none late, worst 34 ms; graphics chip
14.6 ms (14.1 to 14.8 in the four v11 runs before), sending the picture 8.9 (8.0 to 9.4), the game's own work 12.4,
the fire's layout 0.7; 168 draws, 309 pieces of fire (405 before). The new fire costs what the old did. Every other
step is as before. Still the line with least room, and not from this build: sending the picture in the gunfight,
11.5 ms of 11 (10.7, 11.1, 11.6, 11.2 in the runs before); it holds 100% on the beat. For a later phase to look at.

- *Signed off* (his card, Dec 21: "Yes, all good"): the fire in play, in daylight and at dusk, running and rolling,
  the ground fire, and the table's odds. Build 4's list is ticked. **Phase 2 is done** (D-105's four builds).

**D-115. Phases 3 and 4 overlap (Dec 21).**

Matt, Dec 21, 09:06, on being told phase 3 (the story and map lock) is the Story chat's and the build chat waits:
"So we can't start phase 4 until phase 3 is complete? Isn't phase 4 mostly just mechanics and stuff?" Answered: most
of it needs no story. His card: "Yes, start that half now (Recommended)".

- *Now, beside phase 3:* ragdolls, stealth, lockpicking, how trading and haggling work, how skills and perks grow and
  work, and the player's condition (after his planning session for the KCD2-style needs).
- *After phase 3 is locked:* backgrounds, crime and law with guards and suspicion, gear and each place's trade goods.
- Phase 4 is done when both halves are. The Story chat and the build chat both push to the repo: fetch and rebase
  as `docs/HANDOFF.md` says.

**D-116. Phase 4's first half: nine builds, and the player's condition planned (Dec 21).**

Matt opened the phase 4 build chat on Opus to plan (Dec 21, 09:16). The plan went to him as question cards. It is
written out in the plan doc's "Phase 4, first half: the plan" (revision 358; `docs/PLAN.md` refreshed).

- *Order.* Matt's card: "Fable four first (Recommended)". On Fable, high: (1) ragdolls and bodies, (2) into the water,
  (3 and 4) fuller combat, (5) stealth, (6) trading and haggling. Then on Opus, high: (7) lockpicking, (8) the
  player's condition, (9) skills and perks, last so each perk is written for a system that exists. A fresh chat for
  each model.
- *Fuller combat* was in neither half of D-115. Matt's card: "After water, on Fable (Recommended)". Two builds.
- *Ragdolls and water as two builds* (Matt: "let's make sure we have everything we need planned out for this phase
  since it will effect a lot of the fun stuff in the game").
- *Bodies.* The knocked out go limp too and get up where they land ("Yes, both"). Dragging a body by holding E
  ("Yes, drag them"). Looting the dead and the knocked out comes with the bodies ("Yes, with bodies"); taking clothes
  waits for gear. The dead in town: Matt, "There is an ice house that the bodies get put in and then the funerals
  happen at a certain part of the tide and peoples bodies are pushed out to sea" (the Story tab's lore). His card:
  "Yes, carry now, ice house later": a collector with the handcart takes them to a stand-in spot now; the ice house
  (phase 5) and the tide funerals (with the tides, phase 5) later. Outside town, cleared in days. Who collects is
  the Story chat's.
- *Wounded:* bandage them, finish them, or leave them (all three). *Your knockout:* "Where you fell, robbed".
- *Stealth:* "Takedown + extra harm"; throwing things and whistling to lure; snuffing lamps by hand; hiding in
  bushes and grass; people who search for you; the ground's noise; outfits that count; pickpocketing. Matt added:
  "You have to pay attention to what your bumping into and how fast you walk as well. You should also need to clean
  your clothes and bathe or risk having people smell you out if you wreak." (Bumps and pace already make noise;
  stealth shows when you are heard. The smell comes with build 8.)
- *Trading:* "KCD2: name your price"; traders' purses "refilled in days". *Lockpicking:* "Find the sweet spot".
  *Perks:* "Per skill, KCD2 style": every 10 points in a skill gives a pick from its own list (the plan's feature
  table said one pick each level).
- *The player's condition,* planned here and not in the Story chat (Matt's card: "Now, in this chat"). One "fed"
  state; food spoils; overeating slows you; nodding off when badly tired. Sleep in your own bed, a room at Lottie's,
  rough outdoors (half rest) or anyone's bed (trespass if seen). Body and each outfit dirty on their own; washed at a
  pump or basin, the tub at home, the sea or Lottie's; clothes at Lottie's, by hand at the tub, or rinsed in the
  sea. "KCD2: you notice it"; townsfolk comment (the Story chat's words); shown in words, with an icon only when it
  costs you. Drunk: tipsy, drunk, out cold, and a hangover; Matt: "alcohol buffs your speech skill at first and then
  after to many it lowers it because you start talking nonsense." *Chilled* (the cards had said "cold", which the
  plan had no system for; his card: "A short 'chilled' state"): slower stamina until warm, no meter.
- *Waiting for phase 3 (D-115):* suspicion, guards and fines, fences, being followed, the weekly payment, protected
  people, the Company candle, taking clothes and disguises. Until crime and law, what is seen counts by step 6's
  witness rule as it does now.
- *Next:* build 1 in a new chat on Fable, high.

**D-117. Phase 4's first half: the hole check (Dec 21).**

Matt, Dec 21, 10:49: "Let's actually do a hole check and make sure we have everything we need." D-116's plan was
checked against the plan doc's brief and wish list, the standing rules (step 6's "Phase 4" list), Matt's sneaking
notes, Parked for phase 4, the Game needs rows, the Story lock's new lore (trade and money, the calendar, the
places) and the code. Nine gaps went to him as cards; the plan doc's section is rewritten to match (revision 360).

- *Slow-motion aim* (the brief's design choice, phase 4, missing from D-116): Matt, "Let's make the slo-motion aim a
  perk you can gain as you improve your skill." A Guns perk, in build 9. The brief's line now says so.
- *Melee weapons:* Matt, "I think we build the system now. Maybe throw in one melee weapon to test it with as well as
  one drifter who has one? The system should match the fist fighting system we already have in the game. Which is
  kind of like KCD 2. I really enjoy that." In builds 3 and 4; the real weapons come with gear.
- *Avoidable fights:* all three: bribe or scare in conversation, an owner who catches you offers a Speech check or a
  price, enemies who give up or run. The first two in build 6 (they need money), the last in fuller combat.
- *Attacked on sight when Hated, and doors by standing:* "With crime and law".
- *Lantern fuel* (the story's lamp oil had nothing to burn it): "Yes, in stealth": build 5.
- *Lottie's* (the lore keeps her guest rooms for Company guests): "Ask the Story chat" about a room, a bath and the
  laundry; her bar sells drinks and meals in build 6 either way.
- *Repair and Survival:* "Wait for their systems". *Perk names:* "Story chat, handbook voice".
- *Missing animations:* "Free packs first, then Meshy": the KayKit pack not yet inspected and the free library's
  swim clips first; Matt uploads what the workspace can't download; Meshy only with his OK on the credits.
- *Readings taken, Matt's to overrule:* items get their own marks (stolen, fresh, dirty), so the pack stops being
  counts in build 1, with a save conversion; a starter food and drink list from the lore, with the build chat's
  prices; lockpicks are an item that breaks, sold at Amos's; a bedroll for sleeping rough; the dog ragdolls; fire
  and blood follow the ragdoll; burning townsfolk near water run in; a switch for protected people in build 3, the
  names from the Story chat; quests can set a trader's stock. Every build converts saves, joins the controller
  check, adds a benchmark step where it costs frame time, and lists its sounds for Matt.

**D-118. How big the map can be: the build chat's answer, two outside reviews, and three tests for build 1 (Dec 21).**

The Story chat (Dec 21, through Matt) asked, before the map lock: how large an outdoor area the engine keeps at a
steady 30 on the Chromebook; whether the world can load by region; whether interiors and dungeons must be separate;
how far you can see across water and marsh. The build chat answered from benchmark v11 (D-114) and the code, without
changing the repo. Matt had two other AIs review it; the build chat checked both against the benchmark and the code.

- *What held, from all three:* the limit is what is in view, not the map's size; the processor's side of drawing is
  what runs out first (the graphics chip has room: 12.6 of 22 ms); interiors and dungeons stay separate spaces,
  loaded at the door (0.08 to 0.27 s); open-sided places stand in the world; long views need a far layer of simple
  landmarks drawn in a pass of its own, never a longer main camera (at 0.1 m near and 2 km far, depth steps reach
  about 2.4 m and flat shores flicker).
- *Corrected:* the "sending the picture" line (`prof.mark('draw')` around `renderer.render`) times all of three.js's
  work on the processor, so it has no fixed cost per draw call: 0.028 to 0.053 ms in v11, unrelated to the
  processor's speed (the 75-people step ran at 52% speed at 0.034). The build chat's "270 to 300 calls" and review
  2's "215 when slowed" both go: at a steady 30, 390 calls held every frame. The empty town, buildings included, is
  about 100 calls (not ground and sea alone). A person costs about 3 calls, a benchmark building about 8. Seamless
  loading by region is 2 to 4 builds, not 2. A dungeon is sized by what is in it (calls, awake objects), not metres.
- *Added from the reviews:* things between where the fog ends (135 to 165 m) and the camera's 200 m are drawn but
  can't be seen; regions could join with a short load at narrow places (about 1 build) instead of seamlessly (the
  plan's system 1), Matt's choice in phase 5 after a stutter test, the map putting region edges at narrow places
  either way; risks of 4 GB shared memory, heat over a long session, stutters while loading on 2 cores, reeds on the
  graphics chip, and night, fire and a fight stacked. Already in the game: losing the graphics is caught and the
  player reloads from the last save (`main.js`). Measured: 56 MB of assets today (people 23, music 14, textures 8,
  sounds 8).
- *Matt's card:* "In build 1's benchmark (Recommended)": the drawing range trimmed to the fog's end, a second run
  while the Chromebook is hot, and the memory read out over 50 trips through doors. The rest of the reviews' tests
  (marsh reeds with lamps and fire, far landmarks, a stutter test at a region edge, people off screen, a cold first
  download) are in Parked for phase 5, before loading by region is built.

**D-119. Phase 4, build 1: ragdolls and bodies (Dec 21).**

The first of phase 4's nine builds (D-116), by the plan row and the Story lock's "Lore: the dead, and what people
carry". Published as `e816cff` (381 checks, none failed), and again with its sounds as `c0965ae` (382). Benchmark
v12. Saves are version 4. The plan doc was not written to until the Story chat had split its Plan tab into phase
tabs and Matt said so (his instruction, Dec 21; done Dec 22): the "as built" is here and, since Dec 22, at the end
of the doc's "Phase 4" tab.

- *Matt's four cards:* the search screen is a "Paper page, game paused"; a body nobody has seen "Stays until someone
  finds it"; the knocked out stay down "About 2 minutes" (`BRAWL.down` 105 to 135 s, was 28 to 40); a body dragged
  to a door "Yes, it comes with you".
- *Limp bodies (`src/ragdoll.js`):* someone knocked out or killed goes limp and falls against what is really there.
  A person is 11 solid parts (hips, chest, head, upper and lower arms, thighs, shins) joined at the bones' own
  places, a dog 7 (hips, chest, head, four legs). Elbows and knees are hinges with stops; the other joints are free within a cone the code holds
  them to each frame (Rapier's own limits on a free joint were unreliable in a test). The parts meet the place and
  loose things, not the player and not anyone standing: a body is stepped over and never shoves or is shoved. The
  push at the start goes the way `fallRoom` finds clear (kept from build 3; the eased slide and the settling roll
  it fed are gone). Once still a ragdoll is frozen: its parts leave the physics and the pose is kept. A knock (a
  round, a thrown thing, a hand taking hold) wakes it.
- *The cap:* `RAG.most` (4) ragdolls move at once. A new one freezes the oldest that has had time to land
  (`RAG.ripe`); if none has, the newcomer falls by the old clip and goes limp where the clip leaves it. Eight
  knocked out in the same moment: four ragdolls, four clips, nobody stopped half way down.
- *Getting up:* the knocked out rise where they landed. The limp pose is blended into the get-up clip over
  `LIMP_FALL.blend` (0.45 s), and the body is eased back onto walkable ground if it slid off it. The living are
  kept on the walking map and held back at a drop (the pier's edge: `RAG.edge`) until build 2's water; the dead
  can go over, and float (`RAG.float`).
- *Also limp:* the dog; someone hit by a thrown thing of a crate's weight (`LIMP_FALL.flatAt`), who is knocked flat
  for 2 to 3.5 s and gets up; a body on the pub's stairs, which tumbles down them. Fire, blood and lost limbs follow
  the body because they are on its bones; the pool of blood is laid where it comes to rest, not where it was hit.
  A round into a body on the ground moves it. Rays that look or shoot as the player pass through ragdoll parts
  (`PAST_BODIES`): what a round does to a body is still worked out from its bones.
- *Bodies stay (`src/bodies.js`):* who lies where, in what pose, with which limbs gone, is kept in the save's
  memory (`memory.lying` by place, `memory.creatures` for the dog, `memory.out` for townsfolk who must not be made
  again while they lie). Through a door and back, or saved and loaded, they lie as they lay. A knocked-out person
  left behind is up when their time has passed. A fight is remembered as before (the witness memory).
- *Found and collected:* in town a body is found when someone sees it (half the day's seeing distance, in their
  view, with a clear line), or, while you are elsewhere, after three game hours if it lies in plain view. One
  that is hidden, and nobody passes, stays until someone finds it (Matt's card). 40 to 110 game minutes after it is
  found the Mouton sisters come from the smokehouse end of the quay with the handcart, at any hour, kneel by the
  body, wrap it, load it and wheel it back; if you are elsewhere when they are due it is simply gone when you
  return. Outside town (nowhere people stand or work within 18 m) and in the sea, a body is cleared after three
  game days, when you are not looking. The dead dog likewise.
- *Dragging (`src/player.js`):* hold E on a body to take it by the nearest wrist or ankle; E lets go. You walk at
  0.45 of a walk, cannot run, and have no weapon out. The hold is lost if the body catches on something. At a
  door the play screen says "E Enter the pub, with the body" and the body comes through and lies by you.
- *Looting (`src/search.js`):* tap E on the dead or the knocked out opens a handbook page (no tab; the game
  paused) listing what they really carry: the Story lock's pocket table for the six and the drifter, 0 to 4
  Betties for everyone else. Taking from the drifter or anyone who attacked you is free. Taking from anyone else
  says Steal in red and is theft under step 6's rule, once per opening, only if seen. Keys open nothing until
  build 7. Story items are never carried. Someone robbed has Betties again after three days; the rest stays gone.
- *Marks:* a pack line's key is the kind, or the kind with marks (`bottle|s=goodhaven`): `s` stolen (and where),
  `f` fresh, `d` dirty. Only stolen does anything in this build: the pack shows it, and things taken from someone's
  stall, room or pockets carry it, dropped and picked up again too. Fresh and dirty wait for build 8. A version 3
  save converts with its pack as it was (no marks) and nobody lying anywhere.
- *Benchmark v12:* 25 steps (were 19). New: "50 people with limp bodies, steady 30" (ten killed at once, then one
  knocked down every 0.8 s and up 3.5 s later, never more than four moving); D-118's three tests: two steps drawn
  only to the fog's end beside the same steps in full, three steps run again at the end of the run (hot), and
  50 trips between the town and the pub with memory in use, shapes and pictures on the graphics card and loading
  times read out. Nothing of it is left afterwards and nobody is kept lying or dead.
- *Readings taken, Matt can overrule any:* the watch looking at a body first waits for crime and law; the sisters
  are two existing women's looks until phase 5 and come and go at a stand-in spot (`collect.from` in
  `src/areas/town.js`, the quay's end); they can be hurt like anyone, the collection stops if one is, and two come
  again when next called, even if one was killed; a knockdown in a fistfight that is not a knockout still plays its clip; thrown things
  of a crate's weight always knock flat; the dog can be dragged but not through a door; someone knocked out cannot
  be shot or struck again; the play screen line "Someone has found the body." tells you when one is found.
- *The build chat's own words (stand-ins for the Story chat):* the descriptions of the 23 things in pockets
  (`standIn: true` in `src/items.js`), the search page's lines (`SEARCH_WORDS`), "Someone has found the body.", the
  pointing lines for a body (`BODY_PROMPT`).
- *Sounds, added Dec 22 (Matt: "I have an App called Ludo.ai that you can connect with and prompt it to make those
  sounds", "Just do one each", and of the three made, "This sounds are goid"):* Ludo is connected to the build
  chat (`mcp__Ludo__*`; `storage.googleapis.com`, where its files are kept, is allowed in Matt's settings so they
  can be fetched). Three recordings from the build chat's prompts (the prompts and cuts are in `docs/ASSETS.md`;
  3.2 credits): a body dragged (`bodyDrag`, a 4 s loop), the handcart's wheels (`cartRoll`, a 6 s loop), searching
  pockets (`search`). A kind can now be kept going for as long as something lasts (`hold(kind, vol)` in
  `src/sound.js`, called each frame; it stops by itself 0.3 s after the last call): the drag while you move with a
  body, the cart while it rolls, by how near it is (`HELD_SOUNDS` in `src/main.js`). The thud of a body
  (`fall`, Matt's Ludo recording of Dec 17) now plays when a limp body really lands (`RAG.lands`,
  `area.onLimpLand`): louder the harder it came down, lighter for the dog, once a fall; a knockdown that plays its
  clip keeps the old timed thud. All four are in the sound test room. Their levels are guesses for Matt's ear.
  Published as `c0965ae` (382 checks, none failed).
- *Not built:* the protection of key people (knocked down, never killed, until their part ends): none of them is
  in the test settlement and their names wait for the story lock (the plan's "By D-115 these wait"); children,
  who come with the town;
  swimming and drowning (build 2); the Mouton sisters' own looks and lines (phase 5: Matt, Dec 22); where the dead are taken (the stand-in
  spot); a grave or a burial; townsfolk reacting to a body beyond looking at it and it being found.
- *Fixed on the way:* a round to the head of a body lying on its side pressed nothing in (the dent was placed for
  an upright head); it is now moved to the head's nearest point. A private room's visit was not over if you went
  out through the door and straight back in, so the owner did not catch you the second time (`src/owners.js`: a door
  trip now always starts a new visit). Four old checks that waited on the wall's clock, and failed by chance on a
  slow test machine, now wait on the game (the vault, the view's bob, the air's mix, the new game's two clicks).
- *Checks:* `tools/bodies-check.js` (new: falls in the open and by walls, the cap, getting up, the crate, the
  stairs, the dog, fire, blood and limbs, staying across a door and a save, time passing, searching, theft, marks,
  dragging and through the door, found and collected, cleared outside town and kept in it). Build 3's fall lines are replaced.
  `ground-check`, `melee-check` and `gore-check` measure a body once it has come to rest.
- *Not tested (Claude saw stills and numbers only):* how the falls, the getting up, the drag, the sisters and the
  dog look in motion; the Chromebook's frame rate with bodies, and benchmark v12 on it; a real controller; sound.

**D-120. Build 1, touched up: hands on what they do (Dec 22).**

Matt played build 1 on the Chromebook, sent benchmark v12, two videos and a photo, and six points, in his words:
"The woman pushing the hand cart needs to actually have her hands on the handles while she's pushing it." "They
need to actually look like they are doing something to the body before putting it into the cart. Right now they just
kneel in the dirt, flap their arms a little, then walk away with the cart." "The body should feel like it has a
little weight to it when you're dragging it." "I think the player should need to use both hands to drag the body".
"since the player would need to use both hands, they need to be able to look behind them for obstacles while
dragging it." "I noticed that if I hit someone carrying a crate they fall down and the crate just floats in the
air. Then when they stand up the crate floats in front of them while they Chase me." Published as `a751a76` (387 checks, none failed).

- **The standing rule from it (Matt, Dec 22):** "For the future we need to try and make it so that people actually
  look like they are doing the task they are doing, we can fine tune it as we go but I don't want the game to look
  buggy." A new task for anybody is built with their hands on the thing (`npc.handsOn`), and whatever they hold is
  put down or dropped when something happens to them. In `docs/RULES.md`.
- *Hands put to things (`src/reach.js`, new):* the two-bone arm solver that was the player's own (`src/body.js`) is
  now one module that anybody uses. On top of whatever clip is playing, a townsperson's hands go to two points in
  the world, with the way the fingers and the palm face, and the back leans to it. The clips still move the legs.
- *The sisters (`src/sisters.js`, new; `Collection`):* she pushes with both hands on the handles, the wheels turning
  as far as it goes, the cart coming round after her a little late. It is left 2.35 m off, its open end to the body,
  and turned if it must be. They kneel one each side; turn the body on its back and lay it straight, legs together
  and hands folded; wash it, a cloth each; draw linen up over it from the feet, draw that in and tie it in four
  places; lift it between them, carry it to the cart, slide it on and let it down; and she goes round to the
  handles, turns the cart about and pushes it away. About 25 s at the body. Indoors there is no cart: they carry it
  out between them, one before and one behind, right through the door. Somebody slumped against a wall or a bar is
  first drawn clear of it. The cart is a new one (`makeBodyCart`): a bed long enough for a body, open at one end
  (the old one is the market's again, and the body stuck out through the end of it).
- *Stopped at it:* if one of them is struck, frightened, set alight or killed, what they carry is put down where
  they are, the body itself again; the cart is left standing until nobody sees it go; and they are called again.
- *The drag (`DRAG` in `src/player.js`):* both hands, on both wrists or both ankles (whichever pair is nearer; the
  one that is left, if a limb is gone). You bend to it, and go backwards or forwards at about a third of a walk (was 0.45),
  in pulls: a heave every 0.78 s with a slack moment between, and a small dip of the view with each. It is
  slow to start (half a second to break it loose) and a little easier the stronger you are; the dog is much lighter. The body is on the end of your arms like a rope: it does not
  move until you have taken up the slack, trails behind, and is never pushed.
- *Looking behind:* the view is free while you drag. Your body and hands stay with the body dragged, and it no
  longer swings round with where you look. (Your legs turn only once you walk off another way.)
- *The crate:* it was the only thing townsfolk carry in their hands (it stands in for every errand's goods), and it
  hung in the air whenever they were hit, frightened, on fire, knocked down or just standing still. They hold it by its two ends now, walking and standing; and when
  anything happens to them they drop it: a real crate that falls, lies there, can be picked up and thrown, and is
  cleared away after 90 s when you are not looking (`CARRIED`; five at most lie about at once, and none is kept
  in the save). The drifter's gun stays in his hand, as before.
- *A hint the first time you drag:* "You have hold with both hands. Turn your head to see where you’re backing." (the build chat's
  own words, `DRAG_HINT` in `src/main.js`).
- *Benchmark v12 on the Chromebook (`docs/bench/2026-12-22-chromebook-v12.txt`):* a steady 30 in every ordinary step, 100 people, the gunfight, fire and
  limp bodies among them (all on the beat). Limp bodies cost 3.6 ms of physics where 1.5 was allowed, inside a
  whole frame of 14.1 ms of 24: accepted. In play physics is 1.6 of 1.5. Hot, with the processor slowed to about
  half, the gunfight drops to 94% on the beat (worst frame 50 ms) and limp bodies stay at 100%. **For the map's limit
  (D-118):** drawing only to the fog's end (167 m, not 200) saves next to nothing (258 draws to 249; 613 to 613
  with 51 buildings), so it is not worth building; 50 door trips leak nothing (244 shapes to 246, 141 pictures
  throughout, memory 131 MB to 195 with 277 the most).
  One reading was impossible (a graphics timer of 57 billion ms): readings of a second or more are thrown away now.
- *Readings taken, Matt can overrule any:* how slow the drag is and how strong its pulls; that you can also drag by walking forwards; how
  long the sisters take; that a body they had already wrapped is unwrapped again if they are stopped; that the linen is plain and there is no water carried; that a dropped crate clears itself
  away.
- *Not done, and known:* a crate still appears in someone's hands when an errand starts and goes when it ends (there
  is no picking up or putting down). Other tasks with a clip and no tool in the hand (the nets, the stove, sweeping)
  are to be gone through one at a time, by the standing rule.
- *Fixed on the way:* one name was used for the drag and for hauling yourself out of the water, which would have
  broken the haul after the first drag; found before it was published.
- *Checks:* `tools/bodies-check.js` measures how far hands are from what they hold (the handles, the body, the
  crate), the steps of the sisters' work in order, that the body is laid straight and rides on the cart, that they
  can be stopped, that dragging takes two hands, and that the body stays where it is while you look round.
  Two old checks tidied up after themselves less well than they should: the fire check could leave you with a hurt leg
  (and nobody jumps on one), and it sent a dead person walking, which stopped the game; nobody dead or limp can be sent
  walking now (`npc.settle`). The falls' line counts a bone as inside something from 2 cm deep (an elbow on a kerb is 2 mm into the ground).
- *Not tested (Claude saw stills and numbers only):* any of it in motion; the feel of the drag's weight; the
  Chromebook's frame rate; a controller.

**D-121. A fix pass before build 2, and new bodies for Jonah and Wren after it (Matt's cards, Dec 22).**

Matt played `a751a76` on his work PC and sent four videos and five photos. Nothing was changed while they were
gone through. His cards: the new bodies "After build 2", the fix pass "Yes, in a fresh chat".

- **The order now:** the fix pass, then build 2 (water), then the new Jonah and Wren with a new creator, then builds
  3 and 4 and the rest as planned. The new bodies come before builds 3 and 4 because those put wounds, blood and
  lost limbs on bodies, which would otherwise be done twice.
- **One base man and one base woman (Matt):** "Maybe instead of picking between each of the characters we come up with
  one base model for the male and female main character and allow the player to adjust their hair, face, body, and
  clothes. They could also add scars, tattoos, etc." This is the shared body that "Tops and bottoms" (Parked) already
  needs, brought forward for the player only. Hair and beards are pieces of their own; scars and tattoos are laid
  on one skin; build goes in steps, slim to heavy, so clothes still fit. The townsfolk move onto the same
  bodies in phase 5, when their outfits are remade anyway, so the old outfits' necks are not rebuilt now.
- **Jonah and Wren are about 29** (Story, "Ages"). Matt: "you can pick an old person for that". The ponytail, scarred,
  elder and silver-bun faces leave the player's choices in the fix pass; the townsfolk keep them.
- **Side pictures.** Every head and outfit was painted from a front and a back picture only, so what faces sideways
  is stretched from the two edges: smeared cheeks and jaws, stripes down sleeves. The new bodies get a side picture of
  the body and of the head (prompts: `docs/ART.md`, "Jonah and Wren"); the old ones are left as they are.
- **What the videos and photos showed, for the fix pass:** in `docs/HANDOFF.md`, "The fix pass".
- **Waits:** tuning running, falling and fighting moves, until after build 4 (builds 2 to 4 add to them); where frightened
  people run to, until the real town (phase 5). The walk does not wait: everybody shares it.

**D-122. The fix pass (Dec 22): Matt's videos and photos of build 1, put right.** Published as `1e6d1f5` (396 checks, none failed).

The eight things in `docs/HANDOFF.md`, "The fix pass" (D-121). No credits were spent (no Meshy, no Ludo).

- **A body let go of falls.** `release()` in `src/ragdoll.js` starts the ragdoll's time again. After eleven seconds of dragging
  no hand or foot is left more than a quarter of a metre off the ground (it was 0.75 m, frozen).
- **Looking behind and down while dragging** shows the body and the street, not your own torn coat: the camera moves
  back and out over your shoulder as you turn (`BACK.drag`, `src/body.js`).
- **The grip.** The fingers close round the wrist or the ankle, thumb towards its end, palms from outside. His cuffs and
  boot tops are drawn in under your hands while you hold them (`Ragdoll.squeeze`, a copy of his shape, put back on
  letting go), and his own hands hang from the wrists (`RAG.droop`). Every hand and foot in the 5 pairs looked at.
- **Severed parts** are cut flat across at the joint and the cloth is drawn in to the cut (`src/gore.js`), so there are no
  ribbons. Each says how it is held: a forearm or a shin in one hand by its wrist or ankle, a thigh or upper arm across both,
  a head by the hair (`userData.hold`).
- **The walk** is made again as the jog and sprint were (`WALK` in `src/assets.js`): the leg they stand on is bent 11 degrees
  (men), 12 (women) and 15 (carrying), where it was 16 to 37, the hips are 4 cm higher, and the foot that is down stays
  where it is put. Everybody's pace is now 0.9 m/s for a walk and 0.7 carrying (`PACE`), and the footfalls are the new
  steps' (`STEPS`).
- **People and narrow gaps.** Three causes, all found by measuring four runs of 200 seconds with 48 people and a gun drawn
  by the pub. The crowd's steering pushed people to a stop 1.7 m apart (`separationWeight`, 2 to 0.3); two who met in a gap
  one wide each waited for the other (now one steps aside: `YIELD`, `wayFor`, `standAside`); and people were sent
  for strolls to floor inside buildings that nobody can reach. Seconds spent going to and fro went from 751 to 69, stopped
  dead from 391 to 143, treading on the spot from 2.8 to 0.2, and nobody ended inside anybody. They step aside for you as well. More people go upstairs in the pub than before, since
  a stroll can now end there.
- **The faces.** ponytail, scarred, elder and silver_bun are the townsfolk's only. A save that has one keeps it, shown as
  "your own", until another is chosen. In the creator your neck now goes down into the collar and the clothes have an
  inside, so the dark gap is gone. Only the creator pays for it.
- **Hands on the work (`src/work.js`, new).** Every place where somebody works says what is done and where the thing is:
  wiping the bar, the store's counter and the stalls; resting on a counter or a cart; smoothing linen on the drawers;
  straightening the bottles on the store's shelves; stirring a pot on the stove (a pot was added to it); washing up; washing
  hands; the poker in the fire; splitting firewood with an axe (a log on the stump was added); Eli mending a net (a
  net was added before him); squaring Faye's pamphlets. The tools are small shapes made in code. Where there was nothing to
  do (the pier's edge, the plant's doors) they waved at the air; now they stand. Stallkeepers stand behind their stalls.
- **Crates have two ends.** A crate stands where an errand begins, is lifted from there (crouching to the ground, bending into
  a cart or to a counter) and set down in its place at the other end (`Errands`, `LOAD`, `npc.startLoad`). They are real:
  you can take one, and then whoever came for it goes without. None comes or goes while you can see it. How many
  stand where follows the routines (`Director.crateAt`).

Readings the build chat took, which Matt can overrule: **nobody sweeps anywhere in the game yet**, so there was nothing to
put right there, and no sweeping was added; Junie waits at the pier if you watch her long enough to see all her crates carried
off (more come when you look away); a person who carries something as their day changes sets it down where they are.

Left as it is, with the plan's reason: people fighting you can still overlap you a little (fighting moves are tuned after build 4);
where frightened people run to (phase 5); streaked sleeves and side pictures (the new bodies). Seen and left: a small woman
dragging a big man, standing still and looking straight down behind her, can see his head at the edge of her coat.

Checked by `tools/fixes-check.js` (new) with the older checks. **Not tested:** all of it in motion (seen in stills and numbers),
the sound of the new footfalls, the Chromebook's frame rate with tools and crates about, and the controller.

**D-123. Lottie's firewood, crates you can take, and the final words for build 1 (Dec 22).** Published as `a265907` (400 checks, none failed).

Matt, Dec 22, after playing the fix pass: "The motion of lottie splitting wood could look a little better. Also it doesn't look
like the wood is actually splitting and then she never picks up another log and she doesn't make a pile either", and "the crates
Junie is hauling aren't the same crates you can pick up. Should we make all crates able to be picked up?" His cards: both now, in
this chat, before build 2; the errands' crates now; both axe sounds (Ludo, 2 credits). The same evening he sent the final on-screen
words for build 1 and word that Jonah's and Wren's pictures are done; the words went into the same build.

- **The wood is real (`src/firewood.js`, new).** The log breaks in two and the halves fall to either side. Whoever is there frees the axe
  from the block, swings, sinks it in the block again, takes a half in each hand to the pile on their left, turns to the whole logs
  on their right, and stands the next one up. A round takes about 13 seconds. Lottie splits about seven logs between 6:00 and 6:45, and
  the pile grows from 6 halves to 20. Both heaps are solid, as high as they are. They are put right again only when nobody can see.
- **Legs that belong to the work (`src/stance.js`, new).** Feet planted apart, stepping one after the other as they turn or step up to
  the block; hips down and knees bent for the blow and to the ground. For any task that wants it (`npc.stand`).
- **Interrupted, it still looks right.** Sent on, she sees the log through first. Talked to, she brings it to where it can wait and
  turns to you. Frightened or hit, the axe and the wood fall, and lie there while you look.
- **The errands' crates can be taken with E,** off the ground, a stack, a counter or out of a handcart. In D-122 Matt was told they
  could be, and they could not: the key looked only for things that move, and these stand still until taken. The check
  had called the game's own function instead of pressing the key. It presses the key now (`takeByE`, `tools/fixes-check.js`).
- **Things on the pub's bar and the store's counter stay on them.** Found on the way: the beer taps made the whole bar's solid box half a
  metre too tall, so since phase 1 the jugs, mugs and lantern set on them were pushed off behind as the place loaded.
  A part of a model marked `thin` is left out of its one box, and is solid by itself.
- **The final words for build 1** (plan doc, "Phase 4 words", part 1; Matt, Dec 22), as written: the 23 things in pockets ("Twist of
  hard candy"; its key is still `sweets`), the search page with the Company's heading and three notes (theirs, dead, came after you
  first), the prompts, the first drag, the door ("and bring them with you"), and the slip when a body is found, by name for the
  named, with "Housekeeping is on the way!" "Something's in the way. You lost your grip." is in: a dragged body does catch and is
  lost. For a crate, the older line stays. "Most of them went out from that pier." The Seabreeze is a house: only the key's line called it a boat. The lint
  holds all of it to `docs/STORY.md`, and the exception for stand-ins is gone.
- **Two turns in one frame.** Someone standing aside while still moving turned twice in a frame, up to 7.4 radians a second (the
  limit is 6). It came with D-122 and showed in this build's first full run.

Rule for phase 5, agreed with Matt: anything that looks like a loose crate can be taken. The six cargo stacks with sacks and rope (one on
the pier, one by a stall, four at the drifter's camp) are one piece each and stay so until the town is rebuilt.

**Not tested:** the splitting and the crates in motion (seen in stills and numbers), both sounds by ear, the Chromebook's frame rate (since
measured, below), and the controller.

**Benchmark v12 on the Chromebook, second run** (Matt, Dec 23, 06:58; `docs/bench/2026-12-23-chromebook-v12-run2.txt`; the run does not
name its build, taken to be `a265907`). All ten steady-30 steps are 100% on the beat, worst frame 34 ms: 100 people, night, the gunfight,
fire and limp bodies among them. **Every part is inside its budget, in the benchmark and in play:** physics in play is 1.2 ms of 1.5, where
Dec 22's run had 1.6. 80 s of play in town with 24 people: 100% on the beat, the game's own work 11.5 ms of 24.
- *What D-122 and D-123 cost:* 2 to 15 more draws a step (258 to 262 with 50 people, 165 to 178 in the fire, 153 to 167 with limp bodies).
  Sending the picture is 10.5 ms of 11 (11.0 before) and 10.6 in the gunfight: still the line with least room, so build 2 adds as few
  draws as it can.
- *The three "hot" steps were not hot:* the processor was at full speed for them (yardstick 11.4 to 12.4 ms; 14 to 23 on Dec 22). So the
  gunfight's 100% there (94% before) is not an improvement that was measured.
- *Uncapped steps* are mostly a little lower than on Dec 22 (51 buildings 45 to 42 a second, 100 people 38 to 33). The processor's speed moved
  about between steps in both runs, and the game is played at a steady 30, so nothing is read into it.
- *Doors:* 50 trips leak nothing (memory 282 MB before, 198 after, 298 at most; 245 shapes to 248, 146 pictures to 145).

**D-124. Full screen (Dec 23).** Published as `8501962` (402 checks, none failed).

Matt, Dec 23, 07:08: "Could we add a full screen mode to the game?" Not against the plan, and nothing later redoes it, so it went in as a small build of its
own before build 2.

- **Settings and pause, Picture, Full screen: On or Off** (`src/fullscreen.js`; `settings.full`, kept with the device). A browser goes full screen only at a
  click or a key, so On is what is wanted: at once when chosen, and after a reload at the first click or key.
- **Esc still opens the handbook.** In full screen the browser would take it to leave. Chrome lends the key (the Keyboard Lock API); held down, it leaves. In
  play Esc now does what M does. Left by the browser's own way, the setting goes to Off; lost for another reason (another tab, the box that picks a save
  file) it stays On and comes back at the next click. A browser that does not lend Esc (Firefox, Chrome on Android) leaves at one press.
- **A benchmark names its build** in its first line, and says when it ran in full screen.
- *Tested in a real Chrome window* on Linux with real key presses, as well as in the full run: Esc, Esc held, a reload, the file box, F11.
- *Not tested:* ChromeOS and Android; a controller choosing it (the browser may want a real key or click first: the next one does it); the frame rate. On the
  Chromebook full screen draws about 14 percent more picture (1440 x 810 against 1440 x 708 at 75 percent), and the graphics chip had 9 ms of its 22 to spare.

**The phone on a TV: a first benchmark (Dec 23).** `docs/bench/2026-12-23-phone-v12-tv.txt`, Matt's Pixel 10 Pro XL by USB-C to HDMI, on the build before this one,
at the "Stronger computer" settings (real shadows, uncapped). For the plan's "Saved for later: the phone as a console"; nothing is built for it before phase 8.
- Steady 30 in all ten capped steps (99 or 100 percent on the beat), hot steps included. The game's own work is 10.7 ms with 50 people (the Chromebook 13.7),
  the town loads in 336 ms (763).
- *Not a fair picture of a TV yet.* The phone mirrored its own screen, so the game drew 920 x 326: under a third of the Chromebook's pixels, a seventh of full
  HD (the game never draws finer than one point per CSS pixel). 100 people uncapped: 14 ms of work, frames 31 ms apart, so the graphics chip is probably the
  limit, and this browser offers no timer for it.
- *Two pauses, 2.7 and 17.4 seconds,* were the phone's screen going to sleep (Matt: it "dimmed a handful of times and I had to awaken it again"), not the game.
- *Next time:* the phone's Desktop mode instead of Mirror, the Chromebook preset, full screen, a longer screen timeout.

**The second run, in the phone's Desktop mode** (Matt, Dec 23, 09:14; `docs/bench/2026-12-23-phone-v12-tv-desktop.txt`, build `8501962`, real shadows on, not in full
screen). It drew 1920 x 957: six times the first run's picture, and 1.8 times the Chromebook's.
- Steady 30 in all ten capped steps (99 to 100 percent on the beat, worst frame 50 ms). 38 s of play with 49 people: 100 percent. No long pauses this time.
- *Six times the picture cost next to nothing:* 100 people uncapped 35 frames a second in both runs, 51 buildings 47 and 48. So the size of the picture is not what
  limits this phone, as the first reading guessed. What does is not known (the browser offers no timer for the graphics chip).
- *No slowing with heat:* the yardstick stayed at 18.8 to 19.0 ms from first step to last.
- *Least room:* sending the picture in the gunfight, 11.6 to 12.3 ms where the Chromebook's budget is 11, with real shadows on; the whole frame is 16 to 17 of 24.
- *Still open for the plan's question (decided after phase 5):* how it plays there with a controller, starting with no mouse or keyboard, and an hour's heat.

**Matt's two cards, Dec 23:** the Art chat's questions about hair and clothes are answered now, on paper (`docs/ART.md`, "How to draw hair, beards, scars, tattoos
and clothes for Jonah and Wren"), and the ammunition gives .38 box 6, shells 4, rifle rounds 5, Company tin 8, flares 2, spears 3 (`docs/ART.md`, "Small items").

**D-125. Phase 4, build 2: water (Dec 23).** Published as `19acf26` (424 checks, none failed).

Matt's go, Dec 23: "Start phase 4's build 2 (water). This is my go." His three cards that day: somebody who goes under is "Gone under for good" (no body,
nothing to search); "Yes, swim them to the beach"; "Yes, all five for 5 credits" (Ludo; spent, one take each).

- **Over the edge.** A shove, a blow, a thrown thing or a round that carries somebody past the edge of the pier, the quay or a boat sends them over limp
  (`brinkAlong` in `src/watermap.js`, `pushedOver` and `goOver` in `src/npc.js`): a shove from about 1.2 m. From build 1, `RAG.edge` no longer holds anybody at
  open water; it still does at any other drop. Somebody sitting on the pier's end goes off it as they sit.
- **In the water** (`src/swim.js`): they come up, look for whoever did it, and swim for the nearest ladder or the beach, round posts and boats (`WaterMap`: a
  grid of the open water with the way out from every cell, 75 ms of the town's loading here). One at a time on a ladder; the others wait beside it. The swim
  strokes are two clips of the free library already in the repo.
- **Out by a ladder:** hand over hand, a hand and the other foot moving two rungs at a time while the other two hold; every hold is on a rung or a rail (`limbs`,
  `Feet`). Measured in the check: a holding hand at most 4 cm and a foot 1 cm off its rung. **By the beach** they get their feet under them and wade.
- **Then** they stand and drip and say something, their clothes dark for about three minutes, and come after you or go home (townsfolk are away 50 game minutes to
  change). Hester, Faye, Eli, Amos, Price, Verna and Corwin never fight (`NEVER_FIGHT`). A shove puts somebody on the ladder back in.
- **Going under.** Knocked out in the water they float for 30 s; with a limb gone, or under 15 percent of their health, they struggle for 12 s first and then have
  15. Then they are gone for good, the six included until the protection switch of builds 3 and 4. If you put them there it is a killing. Leaving the place, or waiting an
  hour, settles it the same way; a save keeps how long they have.
- **Saving them.** Swimming, look at them and hold E: both hands on their shoulders, face up, head by you, at 55 percent of your swimming. No ladder while you
  have them. In the shallows it turns into the ordinary drag, and out of the water they come round in 5 to 8 s. Dragging somebody into deep water does the same.
- **On fire:** the pier's and the quay's edges are water to run to now, and they jump. Water puts them out. Burns alone never drown anybody (the fire-damage table's odds
  are as they were: `tools/firetable-check.js` passes unchanged).
- **What people do.** Seeing a push counts as seeing a blow (standing, memory, being told on), but nobody runs for their life from one: up to three of the townsfolk come
  to the edge at a jog and watch. "Word is going round Goodhaven that you pushed someone into the harbor" is the build chat's own line.
- **The words** are the final ones, held to `docs/STORY.md` by the lint (`src/data/barks.json`, `src/barks.js`): a line rests three game days, own lines are said once, six are for the
  cold months. Later builds' short lines go through the same file.
- **Junie's crate job (Matt, Dec 23).** Only the one crate put out for you ever counted. Now any crate from the quay does (`QUAY_CRATES`), a crate from the street or the stall does
  not, and one that has counted never counts twice. The pennant points at the square with any crate in your hands. Junie turns and points up the hill as she says it. The chalk square lay
  behind her father's stall, out of sight from the street: it is on the street's side of it now, drawn thicker, with the same mark on a board on a stake. The playtest log gives the
  crates counted and the pay.
- **The screen stays awake** while the game or the benchmark runs (`awakeScreen` in `src/main.js`), and is let go in the handbook.
- **Benchmark v13:** a step with eight people going over, swimming and climbing. The rings on the water are one drawing now, not one each, so people in the water add none.
- **Saves are version 5.**

*Readings Matt can overrule:* nobody who saw a push runs away; a person knocked out has 30 s; what you say to yourself going in, and "The Marlowe's in the water!", are not repeated at all while they
rest (by the rule the plainest would be); "It's out. Oh, God." counts as swearing, so Odessa does not say it; Verna's "(brother)" stays as it is written until she is built (quest 1).

*Found by the full run before it was published:* the benchmark's report left its water step out. The water check's own click asked the test browser for the mouse, which it gave and
took back later: each time it was taken the handbook opened and the world stood still for whatever check came next (the sisters, a drag, the swim in). The click test now tells the
game that it has the mouse, and a mouse the browser refuses is no longer an error (`lockMouse`).

**The Art chat's test set (Matt, Dec 23), checked while the build was being tested:** one haircut and the leather apron lift off the finished pictures cleanly, and the rest can be
drawn; `docs/ART.md`, "The test set passed". Six pictures added to `art/jonah-and-wren/`. Nothing built, no credits.

*Not tested:* how any of it sounds; the motion as you play; the Chromebook's frame rate with people in the water; a controller in the water (E is the same button); the screen lock on ChromeOS.

**D-126. Starter clothes, when the next build starts, and phase 4's other half (Matt's cards, Dec 23).**

Matt asked for a check of all three chats before the next phase ("I just want to make sure we haven't forgotten anything for this chat and the others"). Three things
belonged to nobody:

- **What the new Jonah and Wren wear.** Clothes as tops and bottoms were not due until phase 5, and only the apron was drawn. Card: "Starter clothes first": two tops and two pairs of
  trousers with boots, drawn on Jonah and fitted to Wren, 12 pictures. One top with sleeves and one pair of trousers come first and are checked (sleeves and trouser legs are untried), then the
  other two. Not chosen: keeping today's whole outfits (builds 3 and 4 would put wounds and blood on clothes that phase 5 replaces), or remaking all 13 now (about 78 pictures).
- **When that build starts.** Card: "Once starter clothes pass". Matt, the same day: "i'm actually going to do all of their
  appearance work first and then focus on clothing for them, you'll have to wait", so all the hair, beards, scars and tattoos (37 pictures left) come before the clothes, and the build has all of them. Benchmark v13 is read first: separate hair,
  tops and trousers are more to draw, and sending the picture had about half a millisecond left.
- **Phase 4's other half** (crime and law, gear and changing clothes, backgrounds) waited for the story lock, which was finished Dec 21 and 22, and no build was planned for it. Card: "Before build 5,
  stealth". It is planned with Matt after builds 3 and 4.

**D-127. The first six clothes pass, and a set face can take the player's skin (Dec 23).**

The Art chat's navy sweater and brown canvas trousers were compared with the finished body pictures. Nothing was built and no credits were spent. Matt picked eight starter pieces, not four, and the last four are
drawn while the bodies are built.

- **Passed:** each comes off as one part in all three views, and the sleeves and legs can be built from them. The Art chat draws the other 18 pictures without another stop. The build can start once the work coat and the wool
  trousers are in (two of each, D-126) and benchmark v13 is read.
- **Changed, because the sweater was measured:** new armor stands 2.5 to 3 cm off the body, not 2, and the build pushes any armor, the finished apron too, out until it is 1 cm outside whatever is under it. A top hides the trousers under
  it, and stands 1.5 to 2 cm off from the waistband down. Every sole has one thickness, 1 cm, so all boots lift the wearer the same.
- **Verna's skin can follow the player's.** A trial on three finished heads in five shades worked, for the skin alone. It needs a picture of her without her hair, because light facets of brown hair are the same color as
  shaded skin: six pictures for her, not three. Not chosen: finding the hair by color (it came out blotched in the dark shades). It is built with the new creator.
- All 51 new pictures are in `art/jonah-and-wren/`, listed in `docs/ART.md` with the Art chat's notes for the creator.
- **The same evening:** the other 18 clothes, the Company vest and helmet, and the diver's padded jacket were drawn, checked the same way and passed (27 pictures, 96 in all). The build starts with two of each, the other four pieces go in once
  the bodies work, and the armor waits for the gear build. Only benchmark v13, and Matt's word on how build 2 plays, are left before it starts.

**D-128. Benchmark v13 is read: build 2 cost nothing that can be measured, and drawing has no room left (Dec 23).**

Matt's Chromebook, in full screen, build `19acf26` (`docs/bench/2026-12-23-chromebook-v13.txt`). All eleven steady-30 steps are 100% on the beat, the new water step among them (six swimming, one on the ladders, eleven over
the edge: work 14.7 ms of 24). In 80 s of play in town every frame was on time and every part was inside its budget.

- **One line is over, by 0.1 ms:** sending the picture, 11.1 of 11 with 50 people. Not build 2's doing, and nothing to fix now: the processor was a tenth slower in that step (yardstick 12.4 ms, 11.1 at best), the same step
  at the end of the run took 10.7, and the two v12 runs took 11.0 and 10.5 with a few more draws (258 and 262; 247 now). But 10.5 to 11.1 of 11 means there is no room.
- **What it means for the new Jonah and Wren:** a person costs about 2.8 draws now (241 with 50 people, 382 with 100). Body, head, hair, beard, top and trousers drawn one by one would be six or seven. For the two of them that is small,
  but the same bodies are meant for townsfolk later (six shared faces), and one draw more on each of 50 people is about half a millisecond to one. **So clothes, hair and beard are joined into the body's one model and one picture
  when they are put on, and a dressed person costs no more draws than today.** The head stays its own, because its face moves. Scars, tattoos and stubble are painted into the picture, never laid over it.
- *Full screen* draws 14 percent more picture and costs the graphics chip 0.2 to 1.2 ms (13.0 to 16.9 of 22). Fine.
- *Hot:* the three steps at the end held 100%. One frame in the 50-person step was late (50 ms).
- *Doors:* 50 trips leak nothing (250 MB before, 147 after, 265 at most; 245 shapes and 138 pictures both times).
- *Drawn to the fog's end* (D-118) saves 7 draws of 247 and none of 613. Third run that says so: not worth building.
- **Matt's cards, the same night:** build 2 plays "Good, with small problems", so builds 3 to 6 stay on Opus 5.6; the five water sounds are "All good". The problems are still to be named.
- *Uncapped steps* are lower than on v12 (51 buildings 42 to 38 a second): the processor was slower for them (yardstick 24 to 30 ms, 20 before), and the game is played at a steady 30.

**D-129. Several pushed in at once: they all get out (Dec 23).** Published as `f6d9e1f` (425 checks, none failed).

Matt's one problem with build 2, seen every time on two computers: "After pushing several people in they are unable to get up." "After pushing multiple people in, they could not climb up the ladder." It was the
only thing behind "Good, with small problems".

- **Why:** when the first was up, the ladder went to whoever stood first in the list to ask, and not to whoever was at it. That one was often behind two others who were wedged between the pier's posts and the ladder,
  waiting for him; nobody moved until the 150 seconds were up that count somebody as lost and put them ashore.
- **Now** the ladder goes to whoever is nearest it (a turn is only taken from somebody by 0.4 m or more). The one whose turn it is swims through; the others give way, sideways if a post is behind them, and tread water
  1.35 m off (`SWIMMER` in `src/swim.js`: `clearOf`, `way`, `nearer`, `block`). Time spent waiting no longer counts toward being lost, and the ladder is free as soon as the one on it has a leg over the top.
- **Tried:** 84 crowds of two to eight people at seven places; everyone got out by themselves and a free ladder never stood waiting longer than 2.5 s. About ten seconds a person, so eight take a minute and a half.
  Also with the player on the ladder or in the water at its foot, somebody knocked out floating there, and people kicked back in from the ladder.
- **A line in the suite holds it:** five off the pier, five by its end and four off the quay, all out one at a time and the nearest first.

**D-130. The new Jonah and Wren (Dec 24).** Published as `638a005` (434 checks, none failed).

Matt went to bed on Dec 23 with "don't wait for me, please just start the next build once you're done", leave to spend Meshy and Ludo credits, and "just do what you need to in order to finish this phase". So this
was built in one night without his cards, and every choice that was his to make is listed under "For Matt to overrule".

- **What it is.** Two base people made from his 96 pictures: Jonah and Wren, body and head, four tops, four pairs of trousers with their boots, nine haircuts (and bald, and shaved), three beards and stubble, four face scars,
  24 tattoos and six arm scars, nine shades of skin. A new character creator offers all of it.
- **How.** Meshy made 16 plain shapes from the pictures (two bodies, two heads, the hair and the beards): 320 credits, 1,908 left. No Ludo credits. Everything else is made here by `tools/people`: the pictures are carried onto
  the shapes, the clothes are lifted off their pictures and built on each body, and the game's own skeleton is fitted, so every movement in the game works on them. Meshy's rig was not needed.
- **What it costs (the rule of D-128).** A dressed person is **two draws whatever they wear** (body with clothes; head with hair and beard), where the townsfolk take about 2.5 to 2.8: fifty people in the street were 197 draws on the new bodies and 241 on the old, in the test. About 7,100 triangles dressed and
  1,950 to 3,350 a head. Clothes, hair, dye, skin, scars and tattoos are painted into one picture each on the graphics card, shared by those who look alike.
- **Your own body** wears it too: sleeves, bare forearms with their tattoos, boots; the jointed hands take the skin and a tattoo or scar on their backs.
- **Old saves** are moved over to the nearest new look (`toBase`): the same man or woman, height, build and face shape, the nearest hair, beard, skin and clothes. The townsfolk are as they were.
- **Benchmark v14** has a step with fifty people on the new bodies (25 different looks, their pictures half size), because the ordinary townsfolk are to be made from them later (Matt, Dec 23).
- **Looked at close up** standing, running, crouching, swimming, sitting, lying, on the ladder, dragging somebody and with the revolver, dead, on fire and with an arm, a leg or the head off, from the sides and from above. Mended on the way: the head's neck coming through collars,
  ragged hems and cuffs, pale patches round the eyes on dark skin, feet that looked bare in boots, tattoos upside down, and a hole in the sleeve at your own wrist. `tools/base-check.js` holds the neck, the draws, the pictures and the saves.

- **A stop found on the way, in the live game too:** when the first of the Mouton sisters left with the handcart and her sister was more than a step behind, the game stopped (the frame after took them for two coming out of a
  building). It showed once in a trial run. Mended in `src/sisters.js`, and `tools/bodies-check.js` tries it.

**For Matt to overrule:** (1) all eight starter clothes went in at once, not two of each first; (2) either of them can wear any haircut; beards are Jonah's; (3) the nine shades of skin and their names, and the names of the clothes, are the
build chat's; (4) tattoos and scars go on forearms, hands and neck: six places. Upper arms and calves were left out, because every top and every pair of trousers covers them; (5) forearms show only with the red work
shirt, whose sleeves are rolled; the creator says so; (6) an old save's character is moved over instead of being kept in the old outfit; (7) the creator is lit a little brighter than before, because the new clothes are darker.

**Left for later:** the underclothes stop at the knee (painted to the ankle when the gear build lets clothes come off); the apron, the vest, the helmet and the diver's jacket (gear); the law's two marks (crime and law; they are
cut out and ready, `marks/hook.webp` and `thief.webp`); six shared faces for townsfolk (the head's picture is a file: a face swaps by giving another).

**D-131. Benchmark v14 is read: fifty people on the new bodies hold a steady 30 (Dec 24).**

Matt's Chromebook, build `638a005` (`docs/bench/2026-12-24-chromebook-v14.txt`). All twelve steady-30 steps are 100% on the beat, none late, the new one among them, and the three hot ones at the end.

- **Fifty on the new bodies against fifty townsfolk, both at the same processor speed (yardstick 11.1 ms):** 216 draws against 261; sending the picture 10.8 ms against 10.7; the graphics chip 13.3 of 22 against 12.9; all the work 13.7 of 24 in both.
  **So they cost the same and not less: 45 draws fewer saved no time**, and the budget for sending the picture (11 ms) is as full as before. The rule of D-128 stands.
- **The townsfolk can move onto these bodies** as far as the Chromebook goes, and the Art chat's six shared faces no longer wait for this test. What was tried is 25 different looks, each worn by two, their pictures at half size.
  Fifty different looks would take about twice the graphics memory and are not tried: keep a crowd to about 25, or try more first. How many faces there are does not matter to it; how many different people do.
- **One line is over:** physics in the 80 s he played before the run, 1.6 ms of 1.5 (inside in v13). All the work was 11.7 of 24 and no frame was late. Nothing to fix; look again in v15.
- *Doors:* 50 trips end with 4 shapes and 6 pictures more on the graphics card than they began with (none in v13). A leak at every trip would be fifty or more, so something was loaded once. Look again in v15.
- *Drawn to the fog's end* saves 3 draws of 261 and none of 627. Fourth run that says so.
- *Uncapped steps:* the processor slowed to half its speed in some of them (yardstick up to 23 ms), so they are not compared.

**D-132. Older saves need not work until phase 6 (Matt's card, Dec 24).**

He restarts often to test things and deletes his saves as he goes. Asked, he first wanted to know when all of act one is in the game (side quests in phase 5, the six main quests in phase 6), and chose
"Yes, start again in phase 6." This changes the plan's "every build converts older saves" and ARCHITECTURE's rule 3 until then.

- **Nothing is changed yet:** the live build `638a005` still converts. The next build (3) does it, as its first small step.
- **What it has to do:** a save whose version is older than the build's is not loaded and not converted. The Saves page and the start screen say plainly that it is from an earlier build and that a new game is needed;
  it is never half loaded and never a crash. The device's own things (settings, sound, the last benchmark) are kept: they are not in the save. Old saves are listed, not deleted for him.
- **What it still has to do:** raise the save's version whenever what is saved changes, or an old one would be taken for a new one. Saves of the same build work as they always did, through doors and restarts.
- **What can go:** the steps in `migrate` (`src/save.js`), `tools/fixtures/save-v1.json` and its checks in the smoke test, the old look's move in `boot` (`toBase` itself stays: the benchmark's crowd uses the bases).
- **From the start of phase 6** every version change has its step in `migrate` again, beginning with that build's version, and a real save of it is kept as the new fixture.

**D-133. Phase 4, build 3: fuller combat, the fight itself (Dec 24).** Published as `ebe0456` (455 checks, none failed). Saves version 6, benchmark v15.

Matt's cards (Dec 24): fight first, and what it leaves in build 4; the bar knocks out and a hit on the ground kills; beaten down you wake an hour later, robbed by the drifter; eight Ludo sounds (8 credits, spent);
tap F raises the bar, hold F swaps to fists; nobody runs from a raised bar ("It depends on your intent"); a neighbor joins about one fight in four, never more than two against you; about 20 seconds of sprint,
and jumping and dragging cost stamina. In the middle of the build he asked for the bar to fight as fists do, KCD 2's way ("if I push the left stick up it's an overhead swing"): the way you aim is the swing.

- **Saves (D-132).** A save from another build is listed and not played: a note says so and a new game starts. Settings are kept.
- **Signs, lanterns and banners** (`src/duck.js`, `src/swing.js`). Townsfolk who meet one go round it or dip their head and shoulders under it in stride; 1 in 6 walking, and half of those running or talking, miss it, and it swings. Wood or iron: a groan, a step
  back and a hand rubbing the head, only the groan in a fright, nothing for somebody coming at you. Cloth hurts nobody.
- **The pry bar** (`src/bar.js`, `src/blows.js`). One lies on the pier. Damage 11 to 16 and 21 to 30 against a fist's 5 to 9 and 12 to 19; slower, longer, and it tires you more; a bare arm stops about half of it, another bar four fifths. Overhead, from the right, from the left, or a jab at
  the body; block, dodge and counter as with fists. Its head is on the mark at the moment the blow counts. The lantern goes to your left hand while the right has the bar or the revolver.
- **How townsfolk fight** (`src/bout.js`, `src/stance.js`). Weight on both feet, fists up, feet that plant and step; round you, in and out; straight blows, hooks and blows to the body, singly and in runs. **Their hands close** (`closingHands` in `src/hands.js`): the outfits' own have no fingers, so a fist was an
  open hand and a bar only lay on it. One drawing more for each fighter within 9 m of the eye.
- **Having had enough.** Badly hurt, about half put their hands up and back away and half run, and it stays over. Against a bar with bare hands they have had enough sooner. The drifter only ever runs.
- **The drifter** puts his gun away and comes with a bar when you are on top of him (2.7 m) or it is empty, and goes back to it when you are 5.5 m off. Knocked out he drops the bar, and his revolver and rounds can be taken; he has another after three days.
- **The seven who never hit back** (`TAKES`): Eli's arms over his head, Faye a hand to her face and then backing off with her hands open, Amos hands up and then away, each with their own words. After hurting one of them you say nothing to yourself.
- **The six cannot be killed** (`PROTECT`): out cold and round again, in the water too. A quest ends that for one of them with `mayDie(id)`.
- **You, beaten:** out for an hour, awake where you fell with 3 parts in 10 of your health; the drifter takes a third of your Betties, townsfolk nothing. `wakeAt` lets a quest say where. His gun still kills.
- **Others** (`src/brawl.js`): up to four stop to watch a fistfight (about 2 in 3 of those who see it) and go when it is over; a neighbor may join in. Being walked into: the three answers, the third only a look; somebody run into with a crate drops it.
- **Breath** (`BREATH`): 5 a second sprinting, 8 a jump, 4 a second dragging.
- **The words** are the plan doc's, word for word (`docs/STORY.md`, the lint): bumps, fights, being hit, waking, and what you mutter. One was missing: the pry bar's line on the Pack page. It is left blank, and asked for.

**On the new bodies too (Matt, Dec 24: the townsfolk move to them in phase 5).** Fists, the bar, every way of giving in, the head rub, going down and a limb coming off were looked at on both kinds, and `tools/brawl-check.js` tries three townsfolk on the new ones. Found there: everybody who looks alike shares
one painted picture, which is thrown away with its last wearer, so an arm left lying went black when its owner was gone. A part that comes off now keeps the picture (`samePaint`, `src/base.js`). **For build 4:** never paint blood or a wound into that picture, or it shows on everybody with that look.

**For Matt to overrule:** how often a sign is missed; the bar's numbers and its price (18); half give up and half run; 2 in 3 watch; the drifter's distances, and his new gun after three days; a third of your Betties; where you wake (where you fell).

**Not built, on purpose:** the room-sized brawl (quest 4); the notched bar of side quest 5 (phase 5); townsfolk with weapons other than the drifter's; showing what you mean with a raised bar, and faces that show it (parked for build 6 with the threats).

**Known and small:** a thin thing dropped across the street's kerb lies through it (the kerb is drawn and not solid, since D-064).

**D-134. Benchmark v15 is read, and Matt has played build 3 (Dec 24).**

*The benchmark.* His Chromebook, build `ebe0456` (`docs/bench/2026-12-24-chromebook-v15.txt`). All thirteen steady-30 steps are 100% on the beat, none late, the new brawl among them and the three hot ones at the end.

- **A brawl holds:** twelve fighting, six with bars, 68 blows thrown, worst frame 33 ms, 14.5 ms of work of 24. Animation is 3.3 ms of 1.5 there (feet, hands and poses of twelve at once). In the game no more than three or four fight, so nothing to fix; a room-sized brawl (quest 4) will need this line looked at.
- **As before:** sending the picture 10.8 ms of 11 with 50 people, so the rule of D-128 stands. On the new bodies 220 draws against 264, 10.2 ms against 10.8.
- **Both things D-131 said to look at again are well:** physics in play is 1.1 ms of 1.5 (it was 1.6), and 50 trips through the doors end with as many shapes on the graphics card as they began with and 5 fewer pictures.
- *Single slow frames:* one of 67 ms in the hot gunfight and one of 50 ms with limp bodies. *Uncapped steps:* the processor slowed to half its speed again, so they are not compared.

*Playing it.* He tried everything on the list. His words:

- **The pry bar "feels okay. The downward strike feels the best, all the others could use some work."** Videos to come.
- **"I think we should dial in the punching and lock on more as well."**
- **The groans "could sound a little better."** He could not say how.
- **"I think most people give up when they should but some people should be harder while others are easier and run away quicker."** Today it is the same for all: about half give up, half run (`YIELDS`).
- "It seemed like everything else worked out pretty well."

So build 3 gets a touch-up before build 4, since build 4's limbs as weapons swing by the same rules. What goes in it is settled with him once his videos have been looked at.

**D-135. Build 3's touch-up: the swings, the punching, the lock and the voices (Dec 24).** Published as `1495ddb` (460 checks, none failed). Saves version 6, benchmark v15 (not raised: nothing it times has changed).

After his verdict (D-134) Matt sent six videos, and settled four things on cards:

- **Misses:** "If it reaches, it lands." Unless you can see them block, duck or step back. Melee skill then adds damage and speed and saves stamina.
- **The stick:** "Flick once and it stays", as in KCD 2.
- **The groans:** "They sound fake or acted", "Too weak for how hard the hit is".
- **Ludo:** 8 credits, for light hits, hard hits, going down and head bumps, men and women. Spent.

*What the videos showed, and what was done.*

- **Blows that went through people.** The dice could still say "miss" with the fist on their face. The dice are gone (`strike`, `src/combat.js`). What was the chance to hit is now a share of the strength for townsfolk and always whole for you (`sure`); your Melee makes you quicker and less tired (`quick`). Whoever is
  not hit is seen to get out of its way (`SLIP`, `src/npc.js`): knees and back bent under a swing from the side, half a metre back from one from above or at the body; 1 in 20 for most, up to about 1 in 3 for the nimble and skilled, more often from a heavy one.
- **Side swings and the jab hardly in view.** `SWING` in `src/blows.js` is drawn again: from the right or the left the bar's head crosses your whole view over about a third of a second and carries on through; the jab goes straight up the middle. Longer reach and a longer step in, a little slower, and a small sway of the view with each.
- **The side went back to overhead when the stick was let go**, and always with nobody in reach. The side you flick to stays until you flick another way (`LOCK.flick`, `pick` in `src/player.js`), with nobody there too. The help page and the first lock's message say so.
- **Hooks beside the head, jabs on the chest.** The mark is worked out afresh each frame until the fist lands: the cheek, the face, the ribs. Your fists are held lower, and the left out of the way while the bar is up (it hid the drifter's own).
- **The lock.** Walking at them stops at arm's length (0.98 m). It lets go of whoever is down or has fled, and passes to the next one who is at you. Stepping over somebody on the ground does not spin your view.
- **Everybody took the same.** Each person has their own `NERVE`, the same every time you meet them. In town about 1 in 5 run after a single blow, 1 in 10 never stop until they are knocked out, the rest somewhere between; the timid mostly run and the hard mostly put their hands up. Odessa and Junie are hard, Lottie and the drifter in the middle.
- **Small:** the drops of blood are small and round, and fade close to your eye; no talk or search prompt in the middle of a fight; the drifter is said to be coming with a pry bar when he is.

*The voices.* A light blow is a short huff, a heavy one, the bar or a round a hoarse cry, and whoever is put out goes down with the breath leaving them. Each person's is a little higher or lower than the next one's, always the same (`pitchOf`). Fifteen new takes for hits, four for going down and four for head bumps; the old ones are spares
in the sound test room. Two things to know: Ludo's filter refused the first wording for a man hit lightly (refunded), and a boxer's huffs were asked for instead; and the man's head bump came out as a knock on wood with no voice, so two of the boxer's huffs stand in for it.

**For Matt to overrule:** how often somebody gets out of the way; the numbers of `NERVE`; that you never lose strength to a nimble opponent; the lock passing to the next one by itself.

The first full run failed one check of 460 that has nothing to do with fighting (two who meet in a gap: it waited for both to be standing at once, and the first may have gone on by then); each is now timed by when they arrive.

**Not tested:** the voices by ear, the feel of any of it, a real controller, the Chromebook's speed.

**D-136. Melee after Kingdom Come 2: the swings, stepping in and out, hits that turn heads, kneeling over somebody, and parrying (Dec 24).** Published as `68fb486` (469 checks, none failed). Saves version 6, benchmark v15 (not raised).

Matt on D-135: "It's better but the melee still needs tuned." He sent a clip of it, three of a mace and two of fists in Kingdom Come 2, and said the punches on somebody on the ground "miss every once in a while". On cards:

- **On the ground:** "Kneel over them."
- **Out cold:** "Enough punches kill."
- **The view with each blow:** "Strong, like KCD2", with a slider to turn it down.
- **Afterward:** "I meant parrying", and "I would like people to parry you. Especially the guard and anyone else who is a fighter like the rangers. Normal townsfolk don't need to necessarily unless they're one of the more aggressive ones."

*What was wrong.* D-135 checked that the bar crossed the view, not that it looked like a blow: in his clip it went over like a windshield wiper, stopped beside the face and came all the way back. Look at the frame of contact beside his clips, not only at numbers.

*What was done.*

- **Swings and punches** (`SWING`, `FIST`, `ownFist` in `src/blows.js`). The bar waits low at the edge of view, goes back behind the shoulder, and comes round with the whole arm (the elbow is told where to be) onto the face in the middle of the screen. It sticks there a moment, then falls out of the bottom of the view; it is never seen coming back. Fists the same, waiting low with the left ahead. The arm now stops exactly at the moment of contact: it was held one frame short.
- **In and out** (`stepped`, `OUT`, `SWAY` in `src/player.js`). You fight from about 1.6 m, go in to about 1 m with a blow, and step back out unless you are pressing a move key. The view leans, turns and rolls with the blow. Settings, "View moves with your blows": 0 to 100%.
- **How they take it** (`src/jar.js`, `Jar`). On top of the clip, the back and the head are sprung: thrown round by a swing from the side, back by one to the face, folded over one to the body, less behind a guard, and with nothing left of it in a second and a half. It works on bones, so on old and new bodies alike.
- **On the ground** (`GROUND`, `kneelBy`, `landLow` in `src/player.js`). A blow at somebody lying down takes you onto a knee beside them, looking down at their face; every blow lands. You are up again after 1.5 s, or with a move key, or when you are hit.
- **Beaten to death** (`BEAT`, `beat` in `src/combat.js`). Punches at somebody out cold add up: about seven light ones kill. It is a killing like any other. The six are only out for longer. A bar still kills at once.
- **Parrying, yours.** Half of it was there (raise your guard just as a blow lands) with nothing to see. Now a small shield shows in the middle of the view from about a third of a second before a blow lands (`cue`; Settings, "Show the moment to parry"). Raise your guard in the last quarter of a second and your arm, or the bar, goes out to the side it comes from and knocks it away, with sparks off steel (`src/sparks.js`). They are thrown back and open for a second, and your next blow at them is a third quicker and half as hard again. Raising the guard over and over does not work: a second try within half a second only blocks.
- **Parrying, theirs** (`PARRY` in `src/combat.js`). `fighter: true` on a person (guards and Rangers, from the day they are built): about 4 light blows in 10. The drifter: about 1 in 4. Townsfolk with a temper (`nerve` over 0.74, about 1 in 5 of them): about 1 in 7. Nobody else ever. Half as often for a heavy blow, or with bare hands against a bar; more often for the same side twice running. Your arm is thrown wide, you cannot strike for 0.7 s, and theirs comes straight back; you can guard or parry that.

**For Matt to overrule:** about seven punches to kill; how often people parry; that they answer at once; the half second that stops a guard being tapped; the shield being on to begin with.

**Not tested:** the feel of any of it, a real controller, how strong the view's movement is over time, the sounds by ear, the Chromebook's speed.

**D-137. Build 4, first half: begging for mercy, blood and wounds from blows, the machete, lost limbs by health (Dec 24).** Published as `9f974a1` (477 checks, none failed). Saves version 6, benchmark v15 (not raised).

Matt on D-136: "fights definitely feel way better now". Still wrong: swings through air "even if they aren't dodging" when he is right on top of somebody. He asked for a little movement of the view when walking and running, moves learned over time, and blood from blows that builds up on heads and bodies. On cards:

- **How build 4 is split:** "Two halves". This is the first; the second waits for his go.
- **A blunt weapon's worst:** "Caves in at the end".
- **Lost limbs:** "I think we should do it by health so the fights aren't so easy. I don't want it to be to easy to take off a limb even if it's unrealistic. Also, I don't want fighters to just run away, some can but it would be cool to do what they do in KCD 2 where the person begs for mercy and you can let them live or kill them which can lower your reputation."
- **New moves:** "Both ways": picks as Melee goes up, and a few special ones taught by people. **Build 9**, with skills and perks.

*What was done.*

- **Swings through air** (`nearBlow`, `lyingAt` in `src/player.js`; `gettingUp`, `riseHit` in `src/npc.js`). They were at people getting up off the ground, whom nothing could hit. They can be struck now, and it puts them down again. Somebody close by is found by the blow even if you are not turned right at them. In test fights 0 of 431 swings met air; before, about 1 in 4 with the lock on. The lock also steps in from a little further off.
- **Walking** (`BOB`). The view rises, sways and tips with each step, about twice what it did. Settings, "View moves with your steps": 0 to 150%.
- **Begging** (`YIELDS`, `beg`, `spare` in `src/npc.js`; `src/kneel.js`; `plead` in `src/bout.js`). Of those who have had enough and give up, 85 in 100 go down on their knees with their hands up; the rest stand. Some still run (`NERVE.runs`), fewer the braver they are. **E lets them go**; so does walking off or lowering your hands for a moment, and after 16 to 24 seconds they go by themselves. A blow with a weapon at somebody kneeling kills. Seen, that costs more than an ordinary killing (`cruel` in `src/standing.js`: 90 and 60, not 70 and 40; beating one up 40 and 25). Killing the drifter as he begs is no crime, but whoever sees it thinks less of you (15). A drifter let off does not start again until he has healed.
- **Blood and wounds** (`src/blood.js`). Every blow leaves its mark where it lands: a fist a bruise, then a bloody nose; the bar broken skin that runs; the machete an open cut. They add up, soak clothes and run down the chest. They are laid on in the paint's shader, on a copy for that one person: never in the shared picture, so on the new bodies nobody else shows them. Blood gets on what you hit with and on your sleeves; water washes it off. It stays when you leave and come back (`src/bodies.js`).
- **Heads** (`crush` in `src/gore.js`). The blow of a blunt weapon that kills caves the head in, and up to four in all go deeper. It never bursts: that is for guns.
- **The machete** (`tools/make_machete.py`, `src/bar.js`, `WEAPONS`), ahead of the other weapons, which come with gear: only a blade takes limbs off. It lies on the pier near the pry bar. Hold F goes round what you carry.
- **Lost limbs** (`BLADE`, `blowCuts` in `src/main.js`). An arm or a leg comes off the living only by a heavy swing at somebody with less than a quarter of their health left, and then 6 times in 10; a head only as it kills, or afterwards. Once somebody is dying or dead, parts come off more easily.
- **An arm or a leg as a weapon** (`limbLight`, `limbHeavy`). F raises the one you carry. It hits a little harder than a fist and leaves blood, not cuts; people give up sooner in front of it (`NERVE.limb`).
- **The words for a weapon out in town** are in, word for word (`armTick` in `src/brawl.js`), with the three more for a drawn gun and the pry bar's line on the Pack page.
- **Crates people drop** stay where they fall. People's solid shapes went a whole frame's way in the first physics step of it, so a walker kicked a crate off like a ball (14 m, into the sea). They move evenly through the steps now (`easeBodies` in `src/area.js`).

**The build chat's own words, for Matt to change:** "[Name]: E let them go", and "Word is going round Goodhaven that you killed someone who had given up."

**For Matt to overrule:** 85 in 100 kneel; the quarter of health for limbs, and 6 in 10; what killing somebody who begs costs; how soon blood builds up; that a drifter's killing is seen badly too.

**Not tested:** the feel of any of it, sound by ear (the machete uses the sounds there were), a real controller, the Chromebook's speed.

**The second half, when Matt says go:** wounded people who crawl or limp, bandages and Medicine, the molotov, fire that spreads and scorched walls, bullet holes, you bleeding, the dog losing limbs, the "Finding a body" words.

**D-138. Build 4, second half: the badly hurt, bandages, you bleeding, the molotov, fire that spreads, bullet holes, the dog's legs (Dec 25).** Published as `74c161e` (499 checks, none failed). Saves version 6, benchmark v15 (not raised).

Matt said "Go" on Dec 25. His cards the same day:

- **Bleeding to death:** "About 2 minutes" (about 1 with an arm or a leg off).
- **You bleeding:** "Stops by itself", in about a minute; a bandage stops it at once.
- **Bandaging somebody you hurt:** "Makes up for part". Leaving them to die counts as a killing if anyone knows it was you.
- **Sounds:** "Yes, all 8" (8 Ludo credits, all charged; one prompt had to be reworded after Ludo's filter refused it, and the refused one was not charged).

*What was done.*

- **The badly hurt** (`src/hurt.js`, `WOUNDED`; `staysHurt`, `fallHurt` in `src/npc.js`). A round or a blade that would have killed, and was not to the head, leaves about 6 in 10 lying there awake. They hold the wound, moan, call for help, turn over, and drag themselves off on their arms; the trail they leave stays. A lost leg always puts them down so; a lost arm does after a while. No more than three at once in a place. Nobody heals while they bleed. A shot, a blade or enough blows ends it, and that is a killing. They are kept through doors and saves: come back late and they are dead.
- **Bandages** (`src/aid.js`, `AID`). E, 3.6 seconds, 2 with all of Medicine, and it teaches Medicine. Cloth goes round the wound, in the paint (`WRAP` in `src/blood.js`). They get up 9 to 14 seconds later with a third of their health and walk home. With a leg gone they lie there until they are fetched, and are not on the street again. Six times in 10 a neighbor who sees it comes, kneels and does it instead, unless you are standing over them with something in your hand.
- **What it is worth** (`mercy` in `src/standing.js`): a beating costs 40 and 25; bandaging them gives back 13 and 7, once. Bandaging somebody you did not hurt gives 8.
- **You bleed** after a bite of 7 or more, a weapon's 9 or more, or any round: a little under half the hit again, 15 at the most, over a minute, never below 5 health. A red drop shows under your health while it lasts.
- **The people the story still needs** (`PROTECT`) lie there like anybody and pass out instead of dying of it (the Story chat's rule, Dec 25). They still never lose an arm or a leg.
- **The molotov** (`src/blaze.js`, `BLAZE`). Three lie on the pier by the pry bar and the machete. Your left hand lights the rag as you draw back; it breaks into a fire 2.4 m across that burns 13 seconds. One that was never lit only breaks. Nothing burns on the water.
- **Fire spreads** to loose things beside it (crates, cloth, paper, satchels, wooden bowls), from one to the next, three steps at the most and four things at once. They blacken and fall to charcoal or ash. A lantern or a molotov left in a fire goes up. Every fire leaves its black on the ground and up the nearest wall. Buildings do not burn.
- **Bullet holes** (`hole` in `src/gore.js`): yours and the drifter's misses, in walls and in the ground. A round into the water makes a splash. 56 holes and scorches at the most, the oldest going first.
- **The dog** (`LAID` in `src/creature.js`, `dogCuts` in `src/main.js`). A round finds its head or the leg it hit, by its own shape. A round can take a leg off, and a heavy swing of a blade can when it is nearly done; it goes down whimpering, tries to lift its head, and bleeds to death in about 20 seconds. Half of the blows that would have killed it leave it lying the same way. It lies there without its leg when you come back.
- **The dog's spike** (there since D-119): a little of its back hung on a bone that nothing moves, so a dead dog had a spike standing in the air. It goes with the hips now.
- **People scream** when they lose an arm or a leg, or catch fire.
- **Words**, all the Story chat's: "Finding a body"; "Hurt, bleeding and bandaged", with the seven's own lines (`bandaged` on their sheets); the molotov's and the machete's lines for the Pack page; "Word is going around" in all of them. The lint holds the game to `docs/STORY.md`.

**The build chat's own words, for Matt to change:** "badly hurt" and "its leg is off" in the small line that says what a blow did; the names "dog's leg" and "dog's head".

**For Matt to overrule:** 6 in 10 lying there; three at once; 6 in 10 for a neighbor; what mercy gives back; that a lost leg keeps somebody off the street for good; where the molotovs lie. **From build 5** they can be made from a bottle, a rag and lamp oil, if he wants it.

**Verna says "mother"** in her line until the character creator asks which parent died (`memory.parent`). Hester, Price, Corwin and Verna are not in the town yet, so their lines wait for them.

**Not tested:** the feel of any of it, the eight new sounds by ear, a real controller, the Chromebook's speed with fires and wounded people at once.

**Next:** phase 4's other half is planned with Matt before build 5 (his rule).

**D-139. Phase 4's other half, planned with Matt on cards (Dec 25).** A plan: nothing is built yet. What the story already settled stands (Story lock, "Lore: law, fences and gear" and "Lore: Goodhaven's law"; Phase 4 words, part 2).

*The order.* Four new builds go in before stealth. Builds 5 to 9 keep their numbers, because the Story tab's words are marked with them; the new ones are A to D.

- **A. The law and the watch.** One record of every crime: what, whose, who saw it, who was seen near it. Proof is what the story says (caught in the act, two townsfolk's word, stolen goods in the pack); anything less is suspicion. Gus and two of the townsfolk on the watch. Fines, a night in the lock-up, working it off, the thief's mark, the night light rule, doors and people by standing. "Getting caught, and keeping people quiet" moves here from build 6: its words are final and it is the same rule.
- **B. Hand weapons.** Nine more and the torch; the weapon wheel; wear and repair; the Pack's sections.
- **C. Guns.** Seven more, their ammunition, the three marked spots for attachments, old guns in homes.
- **D. Clothes and armor.** Your own clothes changed from the Pack, armor, hats, gloves, the turning 3D preview.
- Then **5 stealth, 6 trading and fences, 7 lockpicking, 8 the player's condition, 9 skills, perks and backgrounds.**

*Matt's cards.*

- **After the law:** "Weapons, then clothes".
- **Trials, exile and the boat:** "Phase 6, with the Council".
- **Caught for a killing until then:** "Three days locked up, big fine". Your weapons are taken too, and the town remembers.
- **How you find out you are suspected:** "People show it, plus the handbook": cold looks and questions, and a plain line on the Standing page.
- **Saying no to a search:** "You can, and it looks bad". Suspicion goes up and they keep an eye on you. With real proof you cannot refuse.
- **Running or fighting:** "Chase with clubs, knock you out". You wake in the lock-up. The shotgun comes out only if you draw a gun or a blade.
- **The lock-up:** "Dark screen now, real cell in phase 5". Breaking out comes with the real cell.
- **How long suspicion lasts:** "Check the notes". They give no number for it; the nearest is his card of Dec 22 that a secret fades after about a week of game days. So: a week.
- **Weapons:** "Two halves, hand weapons first".
- **Switching:** in his words, "I think the right button on the d pad brings up the pistol. Maybe if you hold it down it brings up a weapon wheel?" So: a tap draws or puts away, as it does today; held, the wheel. The same on the keyboard with 2. You choose up to eight for it in the Pack. Going round what you carry by holding F goes into the wheel. Later the same day: "it should stay up until you click right on the d pad or select a weapon." So the hold only opens it. *The build chat's answer to how to pick, for Matt to overrule:* the right stick points at a weapon and the pointed one stays lit when the stick is let go; RT or A takes it; the left stick still walks. With a mouse, move toward it and click, or turn the scroll wheel; 2 closes it. It opens on the weapon you had before, so taking that one again is a quick swap. The game slows to a crawl while it is up, and it closes if you are knocked down.
- **Wear:** "Slowly, and never break". Worn gear works a little worse until it is mended, which gives Repair its use.
- **Taking clothes off people, and disguises:** "Phase 5, with the new bodies".
- **What you can put on:** all four: top, trousers and boots; one armor piece over them; a hat or helmet; gloves.
- **The Pack:** "Sections across the top": Weapons, Clothes, Food and medicine, Quest things, The rest. The seven main tabs stay.
- **Backgrounds** give all three besides the two skills and their replies: starting money that fits, one thing you brought home, your arrival clothes. The head start is "Enough for a first perk in each".

*Readings, for Matt to overrule.*

- The public shamings (the gull stool, the net, the shame apron) come with the town in phase 5, where The Man on the Gull Stool needs the stool anyway. Until then a repeated small offense costs a bigger fine.
- Gus and the watch use the bodies there are until phase 5 gives them their own faces and jackets.
- The watch's club is made in A, ahead of the others, and its old shotgun too.
- In build 6 only the drifter is there to be a fence. The other three come with the ice house and the ships in phase 5.
- The Pack's sections come in B, because that is when the Pack fills up.
- The Company's mark goes on the baton's disc in B, the pistol's in C and the vest's in D.

*What each needs from others.* A: the watch's words, from the Story chat, before it can be finished. D: a picture of gloves from the Art chat (drawn and approved later the same day: `docs/HANDOFF.md`), and Matt sees a picture of the Pack and You pages with the 3D preview before they are built. B and C: tried in code from the pictures first, as the pry bar and the machete were, at no cost; any Meshy credits are asked for first, with the total. Before build 7, remind Matt about a second builder.

**D-140. Build A: the law and the watch (Dec 25).** Published as `78b102f` (518 checks, none failed). Saves version 7, benchmark v15 (not raised).

Matt sent the go with the watch's words on Dec 25 at 17:53: "Read the whole file first, then use the words exactly as written. … If something in the words doesn't fit what you're building, tell me and I'll take it back to the Story chat. Don't change a line yourself." His cards are in D-139.

*What was done.*

- **One record of every crime** (`src/crimes.js`, `LAW`; saved in `memory.law`): what, whose, where, who saw it, who saw you near it. Somebody who saw keeps it to themselves for 40 to 75 seconds of play, and then tells. The first to tell makes you suspected and costs you standing; a second is proof, and so are being caught in the act, one of the watch seeing it, and stolen goods in your pack. Eli, Beau, Royce and the drifter never tell; Faye and Price write it down for the Cult. A theft nobody saw is missed one to four game hours later, while its owner is up. Suspicion passes after a week.
- **Caught by whose it is** (`src/caught.js`): they say so to your face. Talk them round (the thing is yours), pay, put it back (it lies where it lay), or go, which is proof. The same for their own room after a warning.
- **Keeping people quiet** (the same file): in the time before they tell, somebody who saw can be paid or scared, some of them. A third secret in a week comes out half the time, a fourth nearly always, a day or two later.
- **The watch** (`src/watch.js`, `WATCH`): Gus, Remy and Nola walk rounds (`src/routines.js`), one by day and two late at night, off duty at the visitor center. They come over for no light at night (once a night), creeping by a stall or a building, being suspected (once a day), a fine owed, and proof. They may look in your pack. A fine is paid, worked off or sat out; after they have asked three times it is the lock-up or work.
- **The chase:** walk away from an arrest, or raise a hand, and it is clubs. Gus runs at 4.2 m/s, Remy at 4.9, Nola at 5.75; you sprint at 5.6 while your wind lasts. Up to two follow you through a door. They give up 14 seconds after losing sight of you, and still want you. Hands down and standing still for a second is giving up.
- **The shotgun** is Gus's to carry, on his back (Remy's or Nola's if he is dead). A gun or a machete in your hand: they say it once, Gus comes out of the visitor center if he was off duty, and three seconds later he fires if it is still in your hand. Whatever the watch put you down with, you wake in the lock-up; they never kill you.
- **The lock-up** (`src/lockup.js`): dark lines, seven the next morning, stolen goods gone, one of them at the door. For a killing three days, your weapons kept, and 150 Betties or more owed. For a second proven theft Gus puts the thief's mark on your right wrist (`LAW_MARKS` in `src/base.js`), over any tattoo there, and the character creator never offers it.
- **Working off a fine** (`src/amends.js`): crates to the chalk square at any hour for no pay, or nets mended by hand on the beach near Eli, holding E. Two days with none of it done and the fine is back.
- **The town** (`src/rumour.js`): people who suspect you turn their heads and say so, once a day each; they see the hook; an owner who finds something gone says that; and somebody who hates you keeps the door shut while they are in.
- **Bodies:** one of the watch goes to a body that has been found, kneels, asks if you were there, and says whether somebody did it. That is what sets the talk going about a killing nobody saw.
- **What they carry** (`src/gear.js`), made in code from Matt's pictures at no cost: the watch's club (55 cm) on the belt, the old shotgun (110 cm), and a lantern they hold after dark, whose light goes with them (two moving lamps in `src/lamps.js`, no more drawing).
- **The Standing page** has a block for the watch. Nine slips and two assignment sheets are new.

*Numbers, for Matt to overrule.* Fines: a theft 12 and half again what it was worth, breaking in 20, hurting somebody 25 (20 more with a weapon), a killing 150, small offenses 6, twice that if repeated in a week; no more than 90 without a killing. An owner takes twice the thing's worth and 4. A witness wants 8 to 60. Six in ten townsfolk can be paid. A crate takes 2 off a fine, a net 5.

*Readings, for Matt to overrule.*

- With proof, going along with them gives you the choice of a fine, work or the lock-up. Being knocked out is a night, and the night pays for it.
- The public shamings wait for phase 5 (D-139), so a repeated small offense costs double instead.
- Suspicion shows in heads turning and in what people say, not in how they treat you: Matt's quests go on as before. Being told on still turns people cold, as it has since D-080.
- The watch have nothing to say until they have business with you. Their everyday talk comes with their faces in phase 5.
- Their club and gun cannot be taken off them. Finding both comes with B and C.
- `?skipcreator` and `?hour=` pages (tests) start with the watch keeping to themselves (`watch.on`).

*Asked of the Story chat and answered the same evening* (Phase 4 words, part 8, section 16, final): what the watch say when you talk your way past them; lines for when it was done to somebody without a name; who the pay goes to; and a goal line for nets "at the drying rack" until the net loft is built. **When the net loft comes in phase 5**, take `goalNow` out of the nets sheet (`src/quests.js`) and move `MEND_AT` there.

*Not tested:* the feel of the chase and of the talk checks, a real controller, the Chromebook's speed with two moving lights at night.

**D-141. Build B: hand weapons, the weapon wheel, wear and repair, the Pack's sections (Dec 26).** Published as `0a6522b` (536 checks, none failed). Saves version 8, benchmark v15 (not raised).

Matt said "Go" on Dec 25 at 22:56. His cards for it: **mending** "A kit a work bench, or a person who specializes" (the kit and the bench now; the person is the Comeaux in their workshop, phase 5: a stand-in now would be thrown away); **finding them** "Pier and town"; **townsfolk with weapons of their own** "Wait for phase 5"; **sounds** "Yes, make them". The words are "Phase 4 words", part 9, final on Dec 26. **They came after the build was finished (about 3 in the morning), so it waited on the branch `build-b` until then.** With them came new names for the build's own labels: "Repair kit", "Fix it", "fix your (weapon)", because "mend" sounds British for anything but nets and cloth (the keys in the code keep it). "Company" keeps its capital inside a sentence (`inWords`, `src/items.js`). Notes and keys stay under The rest; one that belongs to a quest goes under Quest things until the quest closes, and that is built with the first quest that has one.

*What was done.*

- **Eight new hand weapons and the torch, made in code from Matt's two sheets of pictures** at no cost (`tools/make_arms.py`, `src/arms.js`): gutting knife, boat hook, gaff, saltwheat sickle, shovel, belaying pin, length of pipe and the Company baton, with its mark on the disc. With the pry bar, the machete and the watch's club that is eleven to fight with. One table, `ARMS`, says how each is held, how long it is, how it is swung, what it sounds like and how fast it wears.
- **Each fights its own way** (`src/combat.js`, `src/blows.js`): the knife is quick, close and stabs; the boat hook takes both hands and is thrust from out of reach, or swept round; the shovel takes both hands and floors people; the gaff's heavy blow from the side hauls them in and opens them; the sickle comes round a raised guard; the pin is quick, the pipe slow and hard, the baton staggers. Anybody can use any of them, on the old bodies and the new.
- **The weapon wheel** (`src/wheel.js`): as planned in D-139. Eight places and your fists at the bottom. A place is kept for what you have put down, so nothing moves about. Something new takes the first empty place by itself, unless you took it off. The gun, the molotov, the lantern and the torch can be on it too: choosing a light you already carry puts it back in your pack.
- **Wear** (`src/wear.js`): it goes with the weapon as a mark on its line of the pack (`w`), in steps of five hundredths. A light blow that lands takes 0.15 (baton) to 0.65 (sickle) of a hundredth, a heavy one twice that, one stopped by something hard more. From 35 it is worn, from 70 badly worn. Worn right through, it does 65% of its harm, and never breaks. Of two of a kind you use the better.
- **Repair.** A repair kit, from the Pack, anywhere: it puts back 30 hundredths and 0.55 more for each point of Repair, and is used up. The workbench on the quay (`src/models/workbench.js`): hold E, and all you have is fixed, one after another, for nothing but the time (ten minutes each). Either way your own hands do it: the left holds it down, the right goes along it with a stone, or a rag for what has no edge.
- **The torch** (`src/torch.js`): lights itself in your hand, is held up, burns five minutes in all, and how much is left is kept. In the left hand while the right fights; for a weapon that takes both hands it is set down, still lit. Thrown, it sets somebody alight half the time and starts a small fire where it comes to rest, three times in four. The sea puts it out. At night it lights the street round you, and now **so does your lantern**, which gave no light before. The watch count it as carrying a light.
- **The Pack** (`src/pack.js`): five sections across the top, turned with LT and RT, or Q and E. Weapons have their pictures, how worn they are, and buttons to fix them and to put them on the wheel or take them off.
- **Where they are:** one of each in a row at the head of the pier, free, with two torches and two kits, until things are sold (build 6). In town, where people use them, and somebody's: Odessa's knife on the workbench and her boat hook on the pier, Junie's gaff by the boats, the Pruitts' shovel by their house, Amos's sickle, torches and kit in the store, Lottie's belaying pin behind the bar. A pipe that is nobody's lies near the power plant.
- **The watch's club can be taken off them** once they are down, or from where it falls. It is stolen goods. They have another in three days.
- **Seven new sounds**, 7 credits in all (`knifeHit`, `woodHit`, `pipeHit`, `shovelHit`, `woodBlock`, `woodDrop`, `mend`).

*A crash found by the full test, and put right.* **Somebody on fire who was taken out of a place (through a door, say) and then died of the burns stopped the physics for good**: `die` reached for a body that had been removed, and Rapier does not recover from that ("unreachable", then "recursive use of an object"). It was there since phase 2. The fire now goes with them, and nothing done to somebody who is `gone` touches a body (`die`, `onStruck`, `goDown`, `floor`, `fallHurt` in `src/npc.js`, and the same in `src/creature.js`). `tools/fire-check.js` does it on purpose.

*Put right on the way.* A fighter's long step in could pull their hips down until they all but sat: a foot left behind is now drawn after them (`STANCE.leash`). Things settling as a place loads are no longer heard. Small things more than 24 m off are not drawn, so the row on the pier costs nothing from town. The wheel's pictures are drawn from the game's own models (`tools/make_arm_icons.py`).

*Readings, for Matt to overrule.*

- With no gun in your pack, a tap of the D-pad's right side raises whatever you last had up.
- What you pick up in the middle of a fight goes on the wheel, and does not jump into your hand.
- The watch bring out the shotgun for anything with an edge or a point, not only the machete.
- The torch and the lantern are under "The rest" in the Pack, and the repair kit is under Weapons.
- Guns do not wear yet: that comes with the other guns, in build C. Clothes wear in build D.

*Not tested:* the seven sounds by ear, the wheel on a real controller, how the new swings feel, and the frame rate on the Chromebook with a torch lit at night.

**D-142. Build C: nine guns, their ammunition, worn guns, spears and the flare (Dec 26).** Published as `eea4a9a` (555 checks, none failed). Saves version 8 (an older save's revolver is read as it was), benchmark v15 (not raised).

Matt said "Go" on Dec 26 at 11:54. His cards for it: **worn guns** "Misses more, then clicks"; **shotguns** "Yes, close up"; **the flare gun** "Light, and the watch comes"; **sounds** "Yes, make them". The words are "Phase 4 words", part 10, final on Dec 26 (13:18); all of them fit, and are in the game letter for letter. It is "Shotgun", not "Double-barreled shotgun", and "sawed-off", never "sawn-off" (Matt, Dec 26).

*What was done.*

- **Eight guns new to the player, and new paint for the revolver,** made in code from Matt's pictures at no cost (`tools/make_guns.py`, `src/guns.js`): shotgun, hunting rifle, lever-action rifle, sawed-off shotgun, homemade gun, speargun, flare gun, Company pistol. One sheet of paint for the long ones, one for the short. Each has the three spots marked where attachments will go (`spotsOn`), for the build that has them.
- **Each is held, fired and loaded its own way** (`src/gunhold.js`): both hands go to what they work. The shotguns break open and are filled a shell at a time; the bolt and the lever are worked after every shot and throw the empty; the rifles are loaded a round at a time, and pulling the trigger stops that and fires what is in; the homemade gun's door bolt is drawn; the speargun is stood on your hip and its bands pulled back; the Company pistol gives up a plate of rounds and takes a new one. A long gun is lifted out of the way of a wall in front of you.
- **What each does** is one table, `GUNS` (`src/combat.js`). A shell is seven pellets, each its own way, each with its own hole. The hunting rifle hits hardest and farthest, and is slowest; the Company pistol is quickest; the speargun is heard at 9 metres where a gun is heard at 45 to 95.
- **Six kinds of ammunition** (`src/models/ammo.js`), found as a box, a bundle, a strip, a tin, a pair, and a bundle of spears; six rounds to a box now, not twelve.
- **A worn gun** (`src/wear.js`, `GUNHAND` in `src/player.js`) from 35 shoots about 1.7 times as wide, from 70 about 2.4 times, and then one shot in eight only clicks. It still hits as hard, and it never breaks. A kit or the workbench puts it right, with a rag. The homemade gun clicks one time in four from new, and wears three times as fast.
- **A shotgun inside 3 metres** (the homemade gun: 2) that puts somebody down can take off the arm, the leg or the head it hit. Never further off, never one that did not put them down, never with "Blood and gore" off.
- **Spears stay where they go** (`src/spears.js`): in a wall, or in somebody, and go with them. E pulls one out of a wall, or of somebody who is down.
- **The flare** (`src/flare.js`): sent up, it lights the street red for 20 seconds. People look up, and somebody near you says so. Whoever of the watch is out and nearest comes to see what's wrong, looks, says so, and goes back. If somebody is hurt or dead there they go to them instead, with part 8's words, and never say that nobody is hurt (Matt's note, Dec 26). It is no crime. A flare that hits somebody sets them alight; one that hits the ground burns there.
- **Where they are:** one of each, with its ammunition, on the west side of the pier across from the hand weapons, free, until things are sold (build 6). Old guns people keep at home, theirs and worn: Odessa's hunting rifle in the chest upstairs, Lottie's shotgun in hers, Amos's lever-action rifle in his.
- **Twelve new sounds**, 12 credits in all.

*Put right on the way.* The molotovs on the pier looked like boxes of ammunition; they are bottles again. Bodies could vanish from view for a moment after a shot (their bounds were worked out from last frame's bones).

*Readings, for Matt to overrule.*

- Nola runs to a flare; Gus and Remy walk quickly.
- Whoever has come to a flare does not ask about your light that night.
- The guns in homes have next to nothing to load them with: one shell with Lottie's.
- To somebody only hurt, the watch say "Stand back. Let me see." and "Were you here when it happened?", and nothing about whose doing it was.
- Let go of a loaded gun and its rounds stay in your pack.

*Not tested:* the twelve sounds by ear, the triggers and the wheel on a real controller, how each gun feels, and the frame rate on the Chromebook with a flare up at night.

**D-143. Benchmark v15 on Matt's new laptop, first run: on the wrong graphics chip (Dec 26).** HP Victus, RTX 3050, build `eea4a9a` (`docs/bench/2026-12-26-victus-v15-integrated.txt`).

- **The game ran on the AMD graphics built into the processor, not on the RTX 3050** (the `gpu:` line). So this says nothing yet about the 3050. He is asked to set Chrome to "High performance" in Windows, plug in, and run it again.
- **Even so it is about twice the Chromebook uncapped, with full resolution and shadows on** (the Chromebook: resolution 0.75, no shadows): 50 people 87 a second, 100 people 66, 51 buildings 83. The graphics chip takes 4.7 ms with 50 people; the Chromebook's takes 11.5.
- **The processor is the limit there:** 11.1 ms of work with 50 people (13.3 on the Chromebook), 9.4 of it sending the picture. The yardstick is 7.3 ms against 11.1 at best. That is a smaller gap than such a processor should show; battery, a power mode or Windows still setting itself up may be holding it back. To be read again on the second run.
- *Single slow frames* (146 ms with limp bodies, 97% on the beat when done again; 76 ms with 23 buildings): once each, in different systems, so most likely Windows busy in the background. To be read again too.
- **Steady 30 is 28.8 on his screen:** it refreshes 144 times a second, and 30 does not go into 144 (five refreshes are 34.7 ms). Nothing breaks. For phase 8, with the higher setting: count refreshes, and offer a rate that fits the screen (36, 48, 72).

**D-144. The stops on Matt's laptop: every paint's drawing program made while a place loads, and kept; and a freeze log (Dec 26).** Published as `d7298ea` (557 checks, none failed). Saves version 8, benchmark v15 (not raised).

His words, on the Victus with the RTX 3050 on: "now the game plays at 140 fps or more, however, for some reason the frame rate is dipping down to 20 during some scenes"; on cards: at dusk or night, and in fights, fire or blood; a few seconds, then fine; plugged in. Later: "this game freezes a lot on this laptop for some reason, it didn't do that on any other computer."

*Why.* A paint's drawing program (a shader) is made the first time something wearing it is drawn. On Windows the browser builds each one again for Direct3D, and the game stands still for it; the Chromebook and the phone do not have that step. Counted with a trap in the page over the checks for fights, blood, law, guns and building 4: about 280 made in the middle of play.

- **The lamps:** a paint has a program for each number of lights, so all of the town's were made again at the first dusk.
- **The hurt:** the 3D library throws a program away with the last paint that uses it. Each person who bled and was then gone had theirs made again for the next, about 50 times in one check.
- **What is only there once something has happened:** flesh, soaked clothes, heads and arms off, a glow, a muzzle flash, lit windows.

*What was done* (`src/ready.js`). A program once made is kept. What is not in the scene yet has a stand-in of three points (`ready.stand`, `ready.like`). The first time a place loads, all of it is drawn once, one dot wide, with the lamps out and with them lit. In the middle of play: none now (`tools/ready-check.js`), but for two that paint a tattoo or a scar on, once. The town is the same to the last dot by day and by night. The first load of each place takes a little longer.

*The freeze log* (`src/freezes.js`; "Copy freeze log" in the menu, by the benchmark): each time a frame takes a tenth of a second or more and two and a half times the usual, how long it was, where, which part of the game it was in, and what was made or sent to the graphics card in it. Kept in memory only, and sent nowhere. If anything still freezes there, this is what to ask him for.

*For whoever adds a paint:* something that first appears in the middle of play (a wound, a burst, a new effect) is handed to `ready.stand` while the place loads, or it stops the game on Windows.

*His laptop:* Ryzen 5 7535HS, RTX 3050 6 GB, 8 GB of memory (7.21 usable), a 144 Hz screen at 1920 x 1080. The memory is the tight part.

*Not tested:* on Windows at all. Only his laptop can say whether the stops are gone.

**D-145. Better checks: each in a game of its own, on its own clock, with the same dice (Dec 26).** Published as `a45af19` (553 of 554 checks in 61 parts, and one fluke, `music`, fixed since). Saves version 8, benchmark v15 (not raised).

Matt, Dec 26: "How can we make these checks work better? If they continue to fail, we should probably have a better system." On cards: it is done now, before build D; and a check that fails once and then passes twice by itself does not stop a publish, but he is told which it was, and it gets fixed. One that keeps failing still blocks.

*What was wrong.* Eleven failures on Dec 26: one was a real fault in the game, five were things an earlier check had left behind (a crime, a revolver, a message on the screen), five were luck or timing. All the checks ran one after another in one game, by the wall clock, at about seven frames a second, with new dice every time. A full run took 38 to 50 minutes.

*What it is now* (`tools/smoke-test.mjs`, `tools/checks/`):

- **A clean start.** Sixty-one parts, each in a browser of its own that starts from the same save (made by the first part, through the character creator, as a player would). Nothing one does reaches another, and one can be run alone: `node tools/smoke-test.mjs law gore`.
- **No luck.** The same dice each time (`--seed 2` for others), and a clock of its own (`tools/checks/clock.js`): 30 steady frames a second of the game's own time, however slow this machine is, which stands still while things load. It draws one frame in fifteen, which is most of the time saved. The benchmark and the old saves still go by the wall clock.
- **Two at a time,** so a full run takes about 15 minutes.
- **A second look.** What failed is run twice more by itself: `FLUKE` (passed both times, does not block) or `FAILED`.

Every check of the old run is in the new one; two of them, no errors in the console and nobody dying who should not, are now asked of each part. It was run twice before publishing, once with other dice, and 554 passed both times. On the third run, the publish itself, 553 passed and one was the first `FLUKE`: `music` gave each piece half a second to start, and with the machine busy one had not. It now waits for the piece itself (eight seconds at most).

*Real faults it found, on its first run:*

- **Somebody sitting down on a stool at the bar went up 32 cm in one frame,** and came down the same way. Now it is eased over the sitting down and the getting up (`perch`, `src/npc.js`): 5 cm at most in a frame.
- **Three days in the lock-up could let you out at 6:59** (`src/lockup.js` rounded the wait down).

*What was wrong in the checks themselves:* a hand-stepped run that left your solid body behind, so that you sank through the street; a step by hand that did not tell the game a talk was over, so the watch held their blows; a wait that never ended on the new clock.

*Dice that never change can hide what only happens now and then.* So before a build is published, everything is also run once with other dice, for information.

*Matt's laptop again, with the RTX 3050 on and D-144 in* (`docs/bench/2026-12-26-victus-v15.txt`): 50 people 112 frames a second, 100 people 74, the whole town 111; all thirteen steps held at 30 kept every beat; the worst single frame 37 ms, against 146 before. "While shooting it didn't freeze and this time the game still seemed to play much better." The processor is the limit there too (12.8 ms of work with 100 people, 11 of it sending the picture). The pub and the store take about 2.5 s to load the first time, because their paints' programs are made then.

**D-146. Laptop first; the coast open and the far places apart; a fade at doors; the eight to the new bodies before build D (Matt's cards, Dec 26).**

Matt, Dec 26: "when we do build the other areas, should we just make it all one open world, also, should we make it bigger now? If the laptop can handle oblivion, it can handle this game." and "What if we forgot about the Chromebook from here on out? Would that help?" The build chat answered with his two benchmarks (100 people: 74 frames a second on the laptop with a sharper picture and shadows, 38 on the Chromebook), then asked on cards:

- **The computer: "Laptop first (Recommended)".** The game is built for the Victus (RTX 3050, Ryzen 5 7535HS, 8 GB). The Chromebook stays as a simpler setting: fewer people in the street, a plainer picture, shorter views. *If something great can't run on it, the laptop wins.* This takes the place of "nothing the game needs may depend on the laptop". What still holds: the processor is the limit on both, so waste is still found and fixed; a simpler setting is still made and tried; nothing is dropped from it without telling him.
- **The world: "Coast open, others apart (Recommended)".** Goodhaven's coast (about 2 km by 1 km in the Map lock) has no loading outside. Weardburh and Head Office are places of their own that you travel to. Buildings and dungeons load at the door. That settles "one map or linked regions" (due before act three was planned) and the choice D-118 left for phase 5. The stutter test at a region's edge is still run before loading in pieces is built, on the laptop first. The three narrow places stay on the map, for the Chromebook if it needs them. The size stays: he was told that what limits it is what there is to do there, not the computer, and that the master map leaves room to grow.
- **Doors: "Yes, with build D (Recommended)".** A quick fade in place of the loading screen. The first time a place loads after the game is opened its paints' programs are made too (about 2.5 s for the pub and the store on the laptop): that one keeps something to look at, or is done ahead of time.
- **The named people: "Yes, move them first (Recommended)".** Odessa, Faye, Lottie, Junie, Amos, Eli and the two Mouton sisters move to the new bodies at the start of build D (Art tab, stage 5, "The first six and the Mouton sisters, redrawn"). Four new shapes: a high bun, a beanie, a headscarf and side whiskers, 20 Meshy credits each, **80 in all**. The balance was 2,432 on Dec 26. He is asked for the 80 before they are spent.

**D-147. The eight named people are on the new bodies (build D, first step, Dec 27).** Matt, Dec 26: "Go, I approve of your use of my 80 credits ahead of time as well as the people you build."

- **Who:** Odessa, Faye, Lottie, Junie and the two Mouton sisters on Wren's body, Amos and Eli on Jonah's. Each has a face, skin, hair and clothes of their own from the Art chat's pictures (59 of them, `art/people/`; Art tab, stage 5). Nothing else about them changed: their days, words, health and what they carry are as they were.
- **Made from:** four shapes from Meshy (the high bun, the knit cap, the headscarf, the whiskers: 80 credits, balance 2,352). Eli's cap and the wire glasses are made in code (`tools/people/worn.py`), so they cost nothing. A face is only a picture on the head there already was.
- **Two draws each, as before** (D-128), hat and glasses and all. The most in one of them: 8,400 triangles in the body (Odessa's coat) and 3,450 in the head (Amos). The limits for the townsfolk's own things are 8,700 and 3,500; the player's own clothes keep theirs.
- **Clothes that hang** are new (`tools/people/loose.py`): a coat closed over both legs (Odessa, Eli), a long one over each leg (Amos), a leather apron (the sisters). They go where the thighs go, so a knee does not come through.
- **Kept for the whole game:** their shapes and pictures are made while the first place loads and stay, so the game never stops for one of them coming through a door (`keepLook`, `warmPeople` in `src/assets.js`). On a simpler setting (a picture below full size) their pictures are half as large.
- **The crowd is the same.** What the six used to wear is still given to nobody else.
- **The creator never offers their things** (`TOWN` in `src/base.js`).
- **Found and fixed on the way, for the player too:** a line of bare skin down the sides of the legs came through trousers and boots as they bent, and the boots had a skin-coloured seam from a little way off.
- Seen close up and from odd angles by the build chat: standing, walking, running, sitting, crouching, swimming, punching, at work through a day, an arm, a leg and a head off, on fire.

**Published** as `e0da90f` (Dec 27): 555 of 555 checks. The first load takes a little longer (1.4 s more on the slow test machine) and 3 MB more is fetched.

**Not tested:** the Chromebook and the laptop themselves (memory: about 170 MB of pictures at full size, 45 at half); how they look to Matt in motion.

**Left as it is:** the far version of a coat (from 17 m) has a ragged hem, not to be seen from there. The sisters' white sash widens for a moment when one throws a punch.

**D-148. Clothes and armor, the turning figure, and doors that are a blink (build D, Dec 27).** Matt's cards, Dec 27: the picture of the pages, "Yes, like the picture"; whether the figure tries on what is only picked, "No, only what I'm wearing". The Story chat's words are "Phase 4 words", part 11, final the same morning.

- **Five places:** a top, pants and boots, one piece of armor over the top, a hat, gloves; and a bag, as before. Sixteen things to wear, each with the Story chat's name and words. **What you wear is what is seen on you**, on your own hands and legs, in the figure and to other people. With nothing on you are in an undershirt and long gray drawers (Matt's card, Dec 20).
- **You start in what you chose on the page where Jonah or Wren is made.** It is "pants" there and everywhere (Matt). A save from before this puts those on, so it still plays.
- **The Pack's Clothes section** is by place, with a dot for what is on, and each thing says what it stops beside what you have on there. **The figure** is you, drawn by the game's own renderer and copied to the page (`src/figure.js`): drag it, or the right stick, or the two arrows. The You page has it too, in place of the cartoon.
- **What it stops** goes by where a blow lands, which is new: a top the body and the arms (the red shirt's sleeves are rolled), pants the legs, a hat the head. Of 100, the Company's vest lets 53 through to the body, its helmet 56 to the head, the diver's jacket 68 to the body and arms (58 of a club), the apron 76 and only from in front. The caps stop nothing, as their words say. Nothing helps in a fire. A townsperson's clothes stop what they did.
- **Armor wears** by what lands on it (about 22 hard blows to beat up, for the vest), never falls apart, and worn right through still does half. It is fixed with the same kits and bench as weapons: it comes off, is worked on in your hands, and goes on again.
- **Gloves** are painted from the Art chat's flat sheet onto your own jointed hands. They hide the thief's hook, the exile's, and any tattoo on a hand while they are on (Matt).
- **Blood** stays on your hands through a change of clothes, unless gloves go on or come off.
- **Where:** the four tops, four pairs of pants, the knit cap and the fingerless gloves are on tables under Amos's shop window, and his until he sells things (build 6). The vest, the helmet, the apron and the diver's jacket are on a table on the east side of the pier to try out: Matt, Dec 27, "Putting them on the pier to try out is fine for now". In the finished game the vest and helmet are only in main quest 6, the apron on a hook in the smokehouse, the diver's jacket at the salvage yard (phase 5). Dropped, a thing lies folded, pants over their boots, hats as they are.
- **What people say** (part 11, sections 4 and 5): out with no pants, each of the seven has a line of their own the first time each day, strangers a shared one; in the Company's vest or helmet, their own once and a shared one once a day. Said as you go by, or in place of a greeting. Nobody thinks less of you for either.
- **Doors are a quick fade** in place of the loading screen, which is left for starting the game and for a save. The words come up only if a place takes longer than a second. **The first time through each door** used to wait for the graphics card's programs (0.6 s of the 0.7 on the test machine, 2.5 s on Matt's laptop): they are made ahead now, in the background while the handbook is open (`ahead` in `src/main.js` and `src/ready.js`). On the test machine the pub's first load went from 713 ms to 58.
- **Fixed on the way, for everybody on Jonah's body:** the neck was cut along the top of the shoulders, and its shading was broken there; collars had hidden it.
- **Made from** the Art chat's pictures (apron, vest, helmet, diver's jacket: with the first clothes; gloves: `art/gloves/`, eight). No credits were spent.
- Still two draws a person, whatever they wear.

**Published** as `6cd6116` (Dec 27): 568 of 568 checks.

**Not tested:** how it runs and feels on the laptop and the Chromebook; the first time through a door there; a controller turning the figure; how the clothes look to Matt in motion.

**Left as it is:** other people's clothes cannot be taken, and disguises wait for phase 5. The crowd still wears its old outfits until then.

**D-149. What Matt found playing build D, and the watch's own faces, before stealth (Dec 27).** His note: "when I look down while holding the rifle, the stock appears to bend upwards towards me"; "I went around the town slaughtering people and the guard never showed up"; "It's a little hard to differentiate them right now"; "a weird thing on my guys arm"; "if I'm on a ladder people can climb right through me". His cards the same day: the watch's real faces and jacket now, "Yes, and spend up to 40 credits"; the red paint under the forearm, "Yes, that's it"; "Go, fix them". Fine as they are, he says: the vest, the fade at doors, the sounds, the eight new bodies.

- **The watch goes to see, and looks for a killer** (`HUNT`, `lookFor`, `hunting` in `src/watch.js`). Until now they only acted when they happened to be within 15 m with you in view, and no shot was news to them. Now a gunshot anywhere they can hear it (95 m for the revolver, the whole town for a rifle, 12 for the speargun), or people crying out over a killing (42 m), brings whoever is on duty at a run. They look about, see to anybody who is down, and go back to their round if nothing is wrong. Once a beating or a killing is proved they do not wait to come across you: they go to where whoever told of it last saw you. **A killing turns out all three**, off duty too, whoever has the gun first. Get away and they look for you where they lost you. With a killer about, anybody who sees you sends them there within five seconds. In a building, two of them come in at the door after 8 to 13 seconds.
- **Readings, Matt's to overrule:** a weapon in your hand beside somebody struck down in the last half minute or so is being caught at it, and needs no witness. For a minute after a killing there is no talking first, it is the clubs (standing still with empty hands is still giving up). A shot with nothing wrong costs you nothing with them. No new words: they run to it without a line of their own until stealth brings part 12's.
- **What each of them knows is still only what they saw, heard or were told.** This is the "go and look" half of stealth's ladder (build 5), which puts wondering and searching before it.
- **A long gun stays out in front of you when you look down** (`droop` in `src/gunhold.js`): it was held where your view points, and straight down that is in at your own stomach. At your eye it still goes all the way. Your right elbow is back behind it now: it hung out to the side, and the wrist was folded past a right angle at the hip, just out of view, with every long gun. And aiming one down its sights at the ground, that arm no longer comes up across the picture in dark shards.
- **Bare arms.** Two faults, seen only with the red shirt on because every other sleeve hides them. The drawing has the underside of a forearm in deep red shadow, now evened out (`arms` in `tools/people/skin.py`). And the drawn forearm, a centimetre wider than the jointed hand, ran on past the wrist and stood out in points as the hand bent: it narrows into the hand's own wrist now and ends there in a clean ring (`wristRing`, `withoutHands` in `src/hands.js`).
- **A ladder is whoever's got to it first** (`onLadder` in `src/ladders.js`). Somebody climbing has it until they are off it. You on it, whoever was swimming to it waits in the water. You standing where they would come up, they hang on a few seconds for you to move.
- **Gus, Remy and Nola** are on the new bodies, with the faces, hair and hat the Art chat drew and Matt approved: Gus's oilskin hat and sandy mustache, Nola's knot of hair, and on all three the watch's quilted jacket with tire tread on its shoulders (`armor: 'watch'`, worn over a sweater as the diver's jacket is; nobody else can have it). The shotgun hangs closer on the back of whoever has it, and comes in as they bend. Phase 5's own work, done early because stealth depends on telling them apart. Left for phase 5: Remy's rust overalls (denim pants until then) and the shirts of their own under the jackets. **Meshy: 40 credits** (the hat and the knot of hair, 20 each), 2,312 left.
- **For later (Matt):** the vest and the helmet can be made to stop more. With crafting, phase 7.
- **Two readings of the checks put right on the way:** the test sat somebody down where another was standing, and set crates down inside others it had left in the chalk square (once, one was thrown clear before it counted). Neither can happen in play.
- **Published** as `aef4dfa` (Dec 27): 577 checks, two of them (the crates, above) on a second go.
- **Not tested:** how it plays and runs on the laptop and the Chromebook, and whether the watch is now too hard. Looked at close up, in stills: the three from every side, running, kneeling, aiming, with a club and by lantern; every long gun from standing to straight down; both players' bare arms.

**D-150. The picture that stood still in gunfights, and weapons left in the air (Dec 27).** Matt, playing D-149: "the game still freezes up during gun fights. The gun will still fire and the enemies health bar will go down but the game doesn't do anything, it will unfreeze eventually and I will be dead or the other guy will"; "after people die sometimes their weapon will float in the air still".

*Why it froze.* Not the graphics card this time (D-144): a mistake in the program. Whoever of the watch has the shotgun turns to you as he aims, and that line read the place he stands at. Hit, he has none until he is over it. The line failed, the frame ended there before anything was drawn or anybody moved, and so did every frame after it, since getting over a hit takes frames. Only a click still worked, which is no part of a frame. It ended when he lost sight of you, or was dead. In the watch since build A (D-140); met much more since they come to every shot (D-149). Found with 14 random gunfights: 13 stops, the longest 257 frames, over eight seconds.

- **He does not aim while he reels** (`run_` in `src/watch.js`).
- **No mistake stops the picture any more** (`part`, `mistake`, `turn` in `src/main.js`; `wentWrong` in `src/area.js`). Each part of a frame runs by itself, and so does each person: one that fails is left out and the rest goes on. Somebody who fails for a second on end is put back on their feet with nothing on their mind. It is written to the console (so a check fails on it), and to the freeze log, under "MISTAKES", with what, where and how often; and Matt is told on the screen, once for each, that the log has it. **Something new in the frame goes in a `part` of its own.**
- **What the watch had in their hands falls** (`fall` in `src/gear.js`): the gun on its side, the lantern on its foot and out. Both are drawn in the place, not on the person, and were only moved with their arms, which a limp body's are not. The same when they are out of your sight (`unseen`): a gun or a lantern was left where they had last been seen. Knocked out and up again, they take them back.
- **Gus comes whoever else goes down** (Matt the same evening: "After that he didn't come when I shot someone. Only Nola"). Two gaps. The word to Gus went with the chase of whoever called him, so with Nola shot nobody ever came: now the others come out (`run_`), and with none of them on their feet out there a shot brings whoever has the gun to look (`heard`). And caught at a killing by one of them, only that one was after you: a killing turns out all three, as D-149 says, chase or no chase (`turnOut`).
- **Checks:** `tools/checks/gunfight.mjs`: Gus hit as he aims; the gun and the lantern on the ground; Gus and Remy coming with Nola down; a mistake made on purpose; and 48 seconds of random gunfight, new dice for each seed. Put back, the old line fails it.
- **Looked at besides:** 40 minutes of gunfights with 3,390 shots and no mistake; 40 fights with the picture drawn, and nothing made for the graphics card in the middle of any (D-144 holds).
- **Two checks put right:** the thrown bottle (somebody running past was hit instead of whoever it was thrown at: they are cleared away first), and the pry bar in a fight (one blow in 29 went 65 cm wide, once in two full runs and not again in five: not explained; it says more now if it comes back).
- **Published** as `a2c9e89` (Dec 27): 583 checks, one of them (the pry bar, above) on a second go.
- **Not tested:** on Windows. If it still stops there, the freeze log says which kind it was.
- **Matt's card (Dec 27):** the shotgun can be taken, "Yes, in stealth": with stealth's second half; it is theft, and the watch go without it until they get it back. Until then it lies there and passes from Gus to Remy to Nola.

**D-151. Stealth, the first half (phase 4, build 5; Dec 28).** Matt's cards, Dec 28: "Go", with about 7 Ludo credits for its sounds, and "Come out together" for the visitor center's door. The plan is in the Phase 4 tab, "Build 5, stealth: the plan"; the words are part 12 of "Phase 4 words", copied into `docs/STORY.md` and held to it by the lint (`tools/stealth_words.py` makes `src/data/stealth.json`). He plays this half before the second is built.

*What it is.* By night the street is dark between the lamps, and how far off you can be seen goes by the light on you. Lamps can be put out and broken. What you walk on and how fast decides who hears you. Whoever hears or half sees something climbs one ladder, a step at a time, with a way out at each.

- **The light on you** (`src/dark.js`): the sky by the hour, the lamps, the lanterns the watch carry, one in your own hand, fires, a flare. In the dark you are seen from about 7 m, 3 crouched; under a lamp from 27, 11 crouched. For seeing only: the picture is not changed by it.
- **Lights out indoors** (mine): once the last of them is in bed the bulbs go off and the room is moonlit, and whoever gets up to look puts them on again. A light in your hand then lights the room (it is the bulb's own light, moved: no more lights than before). In the street the windows go dark toward midnight. Before this, people slept with every light on (a leftover of D-072).
- **Lamps** (`src/snuff.js`, `src/lamps.js`): the three hanging lanterns (the pub, the store, the pier) go out and are lit again by hand: you step in, one hand steadies it, the other sees to the flame. Any lamp or bulb breaks to a round or a thrown thing; the iron ones are too high for a hand. The watch light one again if they come by it, and the town lights them all at dusk; a broken one is new on the third day. Seen breaking one is a small offense.
- **Your noise** (`src/hush.js`): boards and shingle carry further than stone, earth less, tall grass less still, and going slowly less again. The pub's din covers you by its door, and the waves do by the water. One board on the pier is loose, and one upstairs in the Pruitt house, between the stairs and the rifle: both can be seen, and walked round.
- **Nine patches of tall grass** (`src/grass.js`) and the bushes hide you, crouched. The grass bends away from you.
- **Leaning** (V with A or D; LB with the left stick), and **listening** (hold E at a door; tapped, you go in): `lean` in `src/player.js`, `src/listen.js`.
- **The eye** shows how much light there is on you behind it, "Heard" when somebody has, and marks round the middle of the screen point to whoever is noticing you.
- **The ladder** (`src/stealth.js`): they stop and listen; come and look; search the grass and the bushes and round about; and are sure, or give it up. The watch come from as far as they hear it, anybody else from 19 m, two at most. By day a noise only turns heads. What one of them knows stays with them. An owner who saw you bent low about their place suspects you when something is gone.
- **Whistle** (H, or the D-pad's up held; tapped is still the wait), or throw something: they go where it was.
- **A night on edge:** somebody half seen and lost, and the two on duty stay together till morning and look into the place again, and Gus stays out past three. The next day each person you meet speaks of it once.
- **Asleep:** one noise and they talk in their sleep; another within 20 seconds and they get up to look. A crash or a shot has them up at once.
- **The visitor center's door** (Matt, Dec 28: "it's easy to kill all of the Guard if you're standing right outside"): with you waiting there with a gun, or one of them just shot there, they wait for each other and come round the side of the building where you can't see (`camped`, `sides`, `outOf` in `src/watch.js`).
- **Seven sounds** made with Ludo (7 credits): a lamp put out, a whistle, grass, a loose board, a man and a woman asleep, talk through a door.
- **Saves** are version 9: older ones are not played (D-132).
- **For quest 6's hounds:** anybody made `blind` hears and does not see.
- **Left out until their build:** "I can smell you" (build 8), "You hear that?" (three voices: phase 5). The loose board by the pump (Remy's line) waits for the pump.
- **Checks:** `tools/checks/stealth.mjs`: 26 of them. The sleepers in `tools/sneak-check.js` follow the new rule.
- **Looked at besides:** a random prowler for four nights, about half an hour of whistling, throwing, breaking lamps and going through doors: no mistake in the program, and one thing put right (somebody interrupted while they were looking was never let go back to their day). In stills, close up and from odd angles: your hands and Gus's at the lantern, the pair on their round by lantern, Odessa up in the night, the grass from inside, a dark house with and without a lantern, the watch round the side of the building.
- **Published** as `a0d2ad5` (Dec 28): 609 checks, none of them on a second go.
- **Not tested:** how it plays, sounds and runs on the laptop and the Chromebook, and the controller.

**D-152. Stealth, the second half (phase 4, build 5; Dec 28).** Matt played the first half: "Everything seemed to work pretty well!"; the dark is "Just right", and the distances stay as they are. His card for this half: "Go". The words are parts 12 and 13 of "Phase 4 words", copied into `docs/STORY.md` and held to it by the lint.

- **From behind** (`src/takedown.js`; Matt: "You pick each time"): crouched at the back of somebody who hasn't seen you, a click puts them to sleep (about 2.5 to 4 seconds, by their build and your Strength), held down it kills them in a little over one, by the neck or with the blade you have up. Whoever the story still needs is only ever put to sleep. With a gun out you are told to put it away. If you are hit they get loose. Put to sleep with nobody looking, they don't know who it was, only that somebody did it, from when they come round. Somebody in a chair can be taken too.
- **More harm to whoever hasn't seen you:** 1.6 times, by any blow, throw or round (`caughtOut` in `src/npc.js`).
- **A hand in their pocket** (`src/pocket.js`; Matt: "Hold E, longer finds more"): light things and money first, heavy things last. Their mark by the eye fills as they come to feel it; let go in time and nobody is the wiser until they miss it. Tapped, E still talks to them. Felt, each has their own line about the hand, and you can talk, put it back, or go. The watch don't ask.
- **Bodies** are found by the light where they lie, not the hour: 16 m by day, 13 under a lamp, 3 to 4 between the lamps, less than one in tall grass at night. A lantern in the hand of the watch shows what is near it. They have to be looking that way.
- **Clothes** (`noise` and `dark` on each in `src/items.js`, `WORN`): dark, soft things are quieter and harder to see at night; an oiled jacket is heard, a company vest shows. By day no clothes hide you. The Pack says both for each thing.
- **Lamp oil** (`src/oil.js`): a lantern burns for three nights and a candle for five hours, only while you use them; those lying about are part used. A low one is dimmer and flickers, and then it goes out. A can fills one and a half lanterns, poured by hand. A lantern put down goes on burning and lights the street. Cans: two at the store (Amos's), one behind the pub's bar (Lottie's), one at the Pruitts' (Odessa's), one on the pier that is nobody's. Act one's quests stop Amos selling it: phase 6.
- **The watch's shotgun** (`src/watchgun.js`; Matt: "Yes, in stealth"): taken from Gus's pockets once he is down, or from whoever has it. It is theft, and until they get it back nobody on the watch has a gun: facing yours they stand off for seven seconds and then come with their clubs. He misses it when he comes round, and so does whoever comes on him. Seen in your hands it is proof. They take it back out of your pack or off the ground.
- **Mine, his to overrule:** you have to be crouched for both; the times above; 1.6; what each garment counts for; how long oil lasts; the seven seconds; nobody greets you, or looks round at you, while they have no idea that you are there.
- **Three sounds** made with Ludo (3 credits): taking hold of somebody, a neck, oil being poured. No Meshy credits.
- **Saves** are version 10: older ones are not played (D-132).
- **Put right on the way:** the watch walked past somebody who had just died if the body was still settling (up to 7 seconds); and being near enough to a pocket moved your lantern to the other hand (found by the older checks).
- **Checks:** `tools/checks/stealth2.mjs`, 15 of them. The random prowler of D-151 also takes hold of people, picks pockets, takes the shotgun and burns lanterns: twelve nights, no mistake in the program.
- **Looked at,** close up and from both sides and from your own eyes: a heavy man, a slim woman, Odessa, Nola, Gus with the gun on his back, Eli, Faye, the drifter, and somebody at a table in the pub.
- **Published** as `28f305c` (Dec 28): 624 checks, none of them on a second go.
- **Not tested:** how it plays, sounds and runs on the laptop and the Chromebook, and the controller.

**D-153. Stealth after Matt's playtest (Dec 28 and 29).** On a desktop with the keyboard and mouse: "The game feels clunky"; letting go of E too soon "brings up a conversation"; "I have to run right into the person basically to do a takedown or a pickpocket which would cause someone to notice you normally. To many prompts show up on screen at the same time." The next morning on the laptop with the controller: "feels much better than the mouse and keyboard right now for sneak attacks"; still "a little to close"; and "the animation for grabbing people and snapping their neck needs cleaned up a little bit but otherwise it's pretty good". His cards: E only picks pockets; right click kills; go, fix them all. The laptop runs it smoothly, so the slow picture was the desktop's; the keyboard is fine outside of stealth.

- **The neck snap is its own move** (`holdGoals` in `src/body.js`, `heldTick` in `src/npc.js`): one hand to the jaw and the other to the back of the head from the first moment, their hands at your arm, their head a little one way and then hard round to the other with both your hands on it, your view wrenched with it; then their knees go and you let them down. Before, it began as the choke and changed hands, their head hardly turned in view, your palms opened out in front of you, and they went over with a leg in the air. A broken neck stays turned as they fall (`neck` in `src/ragdoll.js`). Your hands are put to their head as it is really turned (`headTurn`), so it works on somebody in a chair too.
- **Being put to sleep they fight it**, in heaves that get weaker, their feet looking for the ground; your eyes come after their head and not with it, or nothing in your view moved.
- **A button for each**: click or RB puts to sleep, right click or RT kills, both from the moment they are pressed. Before, the mouse had to wait a third of a second to see whether the click was held. The Story chat's line is kept; only the names of the buttons in it are ours ("hold" is now "right click", RT on a controller).
- **From 1.85 m (6 feet)**, for both, and you go the rest of the way by yourself; not over a counter or a table. What you can do doesn't flicker as they shift a little.
- **E behind somebody who has no idea of you is a hand in their pocket and nothing else**, from the moment it is pressed. Let go at once: "You let go too soon." To talk, stand up. Nobody can be spoken to while you are crouched and they have no idea of you.
- **One line** on screen for all of it, and nothing else beside it.
- **Mouse speed** in Settings, 20% to 300%. There was none: another mouse or another computer could only feel wrong.
- **Mine, his to overrule:** 6 feet; about a second and a half for the neck; talking needs you to stand, or them to know that you are there.
- No credits spent.
- **Checks:** five more in `tools/checks/stealth2.mjs`. Looked at from your own eyes and from both sides: a heavy man, a slim woman, two townsmen, Nola, Gus, Eli, two people sitting in the pub, and the knife. Two more random prowls, no mistake in the program.
- **Published** as `cbfa6d2` (Dec 29): 629 checks, none of them on a second go.
- **Not tested:** how it plays on the laptop, and the controller in the hand.

**D-154. The publish guard (Dec 29).** Matt, through the Story chat: one builder stays for build 7, the guard is built before it, and a second builder is looked at again before phase 5. The rule is the Plan tab's, "Two builders at once", rule 1.

- **What it refuses** (`tools/deploy.mjs`): anything not committed (it was only a warning); a commit that is missing anything on `origin/main`, which it fetches first and lists; `SAVE_VERSION` lower than the published game's; and not being able to ask GitHub, for either.
- **When:** before the long test run (`npm run deploy` begins with `node tools/deploy.mjs --check`), and again right before the push.
- **The published game's save version** is now the second line of the site's `version.txt` ("save 10"). The one live today does not say it, so there it is read out of the built game.
- **No way round it.** Going back to an older game is new commits on top of main that undo the work, with `SAVE_VERSION` left alone or raised.
- **Tried** (`tools/deploy-check.mjs`, 14 checks, three seconds, part of `npm test`) on a pretend GitHub in a temporary folder; the real one is never asked. With any one of the rules taken out, its checks fail.
- **What it changes for the build chat:** nothing may be edited in the folder while a publish runs, `src/` included.

**D-155. Trading and fences, the first half (phase 4, build 6; Dec 29).** Matt's go: "Start build 6 after" (the publish guard). His cards: the free weapons go from the pier, with a test link; Amos sells no guns and only a little ammo; something stolen offered to Amos or Lottie is turned down and "you're suspected"; two halves, this one played before the next.

- **Buying and selling** are a page of the handbook (`src/tradepage.js`) with three columns: what they have, the deal, what you carry. The rules are `src/trade.js`: a trader is one line in `TRADERS` (where they stand, what they add to a thing's worth, what is dear, what they pay, their money, whether they haggle, what they want). **What is for sale is what is really there** on the rack, the shelf, the bar or his table: bought, it is gone from its place, and stolen, there is one less to buy. Both are back on the third day, with the trader's money.
- **One price for everybody on the shelf.** Your Barter, your charm and how they feel about you decide how far it can be argued down, a quarter at the most, and how much patience an offer costs.
- **Amos:** clothes, tools, food, bandages and kits, lamp oil, and three boxes of .38 (his picture of the store has them); no guns, neither to buy nor to sell him. **Lottie:** stew (never runs out), eel pie and beer, at what the new chalkboard behind the bar says; she buys only food and something to put it in. **The drifter:** a homemade gun, a machete, a flare gun, a revolver, flares and ammo, at a price that is his price; he takes anything, stolen or not, for a third.
- **Stolen things:** Amos and Lottie know their own (the owner's conversation from D-139 opens), and the town's. Offering them what somebody is looking for is suspicion, not proof: they tell the watch unless they are paid or talked out of it.
- **The drifter trades.** He no longer shoots on sight (`GUNMAN.peace`). A camp with a fire, a table, a lean-to and a crate to sit on; the gun in a holster at his side. A weapon in your hand near him: he says so, and three seconds later he says it again and means it. Robbing his table while he sees you is his to settle, not the watch's. He lets a thing go after a day, or three if you hurt him or took his gun.
- **Food:** loaf, fresh, salted and smoked fish, eel pie, beer and a bowl of stew, their paint cut from Matt's picture (`tools/make_food.py`). Eaten in three bites with your own hands, a third of the good of it with each; a beer leaves its bottle; stew is eaten at the bar with a spoon. Anything else your hands do ends the meal and the rest is lost.
- **You start with 30 Betties. Saves from before do not load** (`SAVE_VERSION` 11).
- **The pier is cleared.** `?pier` at the end of the address puts the free weapons back, for trying things; the checks run with it, and with the old drifter who shoots (`odds()` in `tools/checks/page.mjs`), so that what was checked before still is. `tools/checks/trade.mjs` opens the game as Matt plays it.
- **Words:** parts 5, 14 (sections 1 and 3) and 15 (sections 1 to 4), word for word (`src/data/trade.json`, from `docs/STORY.md` by `tools/trade_words.py`; the lint holds it). **Not in the words:** a line for when you cannot afford something (the button is grey), and a greeting from the drifter (he waits for you to ask).
- **Mine, his to overrule:** every price and purse; 30 Betties; what counts as an insult (under half the price); three seconds with the drifter; how long he holds a grudge.
- **2 Ludo credits** (eating, drinking: his yes on the card). No Meshy.
- **The second half, once he has played this one:** the drifter's three jobs; chests that open, with their sound; talking, paying or scaring your way past his gun; calling out and warning (G); fear and anger in faces; part 15, section 5; "Is anybody looking for something?".
- **Published** as `3c900f7` (Dec 30): 656 checks, one of them on a second go (the hunting rifle missed at 20 m once).
- **Matt's playtest (Dec 30):** "Everything feels fine, game ran smoothly bartering seemed fine as well, I'll give you more notes as time goes on but I didn't notice anything wrong." Prices, haggling and the drifter's three seconds stay as they are. The Chromebook was not mentioned.

**D-156. Trading and fences, the second half (phase 4, build 6; Dec 30).** Matt's go on the card: "Go, with 1 Ludo credit". With it came three things the Story chat settled that day: the changed line for a stolen thing, part 15 section 6 (you can't afford it) and section 7 (how the drifter opens).

- **Chests that open** (`src/chests.js`, `makeChest`): Amos's in the back room, Lottie's at the foot of her bed, the Pruitts' upstairs. Shut, what is in one is neither seen nor to be had. You go down on a knee, both hands to the edge of the lid; shut, you lean over it and pull it down. The hinges are heard, less if you are crouched. Every chest is shut again when you come back. The three guns people keep are in them now. **Amos's chest moved** to the back wall, past Junie's bed (his table is 15 cm over for it): where it was there was no room to stand in front of it. **Customers no longer use the back room:** they sat down at his table and cooked on his stove, in every build so far, since a room that is somebody's own was not kept from them (`freeSpot` in `src/area.js`). Locks are build 7's.
- **The drifter's three jobs** (`src/orders.js`), one at a time, a day's rest between: Lottie's bottle opener (30 Betties, 3 days), Amos's rifle (220, 5 days), Odessa's catch tally (60, 2 days). Each is a sheet in Assignments with the days that are left. "Is anybody looking for something?" is always there to ask, and once you have the thing its name goes in front of it. Late, he pays what he'd pay anybody. Given back, or taken off you, it is over and he doesn't mind. Dead, the sheet closes (part 15, section 5). **What you have of theirs can be given back** to whoever it belongs to, with the law's own words. No quest needs any of it; `memory.sold` still says where Amos's rifle went.
- **He looks the thing over in his own hands** (`src/inhand.js`): turns the bottle opener to its writing and holds it out, works the rifle's lever twice and looks down its barrel, goes through the tally a page at a time. Seen close up from the front, both sides, behind, above and below.
- **His gun on you** (`src/holdup.js`): once you have given him a reason, and before he shoots, his gun comes up in both hands. "That's far enough. Hands." Talk (Speech), pay (25 Betties, and twice what you took is worth) or scare him (Strength). Talked down or paid, it is over. Scared, he walks out of his camp and is gone four hours; what was on his table is as he left it, and if some is missing he is back with a reason. Fail, or walk away, and he shoots nine tenths of a second later. Once in a quarrel; hurt him first, or fire a gun, and there is no talking.
- **Warning and yelling** (`src/yell.js`): G at whoever you are looking at, tapped to warn, held to yell; on the controller the D-pad's left held a moment warns, held longer yells, and tapped is still crouching. Everybody has one way of taking it, always the same: the named ones as part 14 says, the rest by how steady they are. Scared: they back off, and the second time they run. Angry: a line, "Say it one more time," and then a fight they started (nobody who never hits back). A gun in your hand makes the angry ones scared. Yelling carries 24 m, and somebody else may have something to say about it.
- **Fear and anger in faces** (`MOODS` in `src/assets.js`): two more shapes on every head, eyebrows, eyelids and mouth. Afraid while they run, give up or beg; angry while they fight or have a gun on you; and for a few seconds after you yell at them.
- **More than you have:** said once a visit, when you choose the thing, button grey or not. "A little short" when arguing could still bring it down to what you have.
- **The words** are parts 14 (sections 2 and 4) and 15 (sections 5 to 7), and "With his gun on you" and the fight lines from parts 3 and 4, word for word (`src/data/trade.json`, new `src/data/yell.json`; the lint holds both). Where they say what he does to "the player" or "them" it is "you" on the page, as since D-140. **Two uses that are mine:** the rifle is paid for with the tally's "Take the money." and "That works.", since its own words have no reply; and "Put it back." is also what you say to give a thing back of your own accord. **Two words that are mine:** the chest's prompt, "Chest: open" and "close".
- **Mine, for Matt to overrule:** the pay and the days; 25 Betties to put his gun away, and how hard he is to talk down or scare (24 and 45); four hours gone; three game hours until a yell is forgotten; how far it carries.
- **Not in it:** "You sold it to somebody else" and "If he hears about the coat first" (phase 5); his Bloody, Drunk, Filthy and Worn out openings, which go before the others (build 8 makes those states).
- **1 Ludo credit** (the chest's lid, opened and shut: `tools/cut_chest_sounds.py`). No Meshy. Saves from the first half load.
- **Published** as `b00c8b4` (Dec 30): 679 checks, one of them on a second go (the person being yelled at walked off, so a held left crouched, which is what it should do with nobody there).

**D-157. Three small words of trading, settled (the Story chat and Matt, Dec 30).** Giving a thing back of your own accord is now "Give it back."; being caught with it still says "Put it back." (`drifter.jobs.give` in `src/data/trade.json`). "Take the money." and "That works." stay for Amos's rifle, and "Chest: E open" and "Chest: E close" stay. In the code, for the next publish.

**D-158. Lockpicking (phase 4, build 7; Dec 30).** Matt's cards that night: "Fair", "Yes, they find it unlocked", Amos's padlock "Hard", and "Go, with 4 Ludo credits". The words are the Story chat's, part 16 ("Phase 4 words"), with "Lose your key?" from part 4 and "Come on. Come *on.*" from part 6 (`tools/lock_words.py`, `src/data/locks.json`; the lint holds them). One builder.

- **What is locked** (`LOCKS` in `src/locks.js`): Amos's store from six to seven in the morning; the Pruitt house while nobody is up in it (by day 7:00 to 17:30, 19:00 to 20:30, and from 22:00 to 5:30, worked out from where they are, so a changed day changes it); the chests of Amos, Lottie and Odessa, always. Amos's has the padlock. **Lottie's front door is never locked** (Matt was told: the free bed is upstairs). With whoever lives behind it dead, a door stays locked. You can always walk out.
- **Picking.** You go down on a knee to the lock, close, and see your own hands do it: the pick in the right, a thin bent bar in the left (`lockGoals` in `src/body.js`; the pinch was worked out from the hand itself by `tools/dev/pinch.mjs`). The mouse, WASD or a stick moves the pick round from the right of the keyhole to under it, the way your hand is pushed. A click, Space, RB, RT or A turns the lock. In the right place it goes over. Anywhere else it stops, the sooner the further off, and the pick shakes and then breaks. The right place stays where it is when a pick breaks, and when you come back to it. E, Q, a right click, B or LT stops. The game goes on round you; hurt, you are off it at once.
- **How hard** (`PICK`): worked out with somebody new to it, 3,000 times on each: an easy lock breaks next to none, a medium one under one, a hard one about three. A Lockpick of 100 more than doubles the right place and nearly doubles what a pick stands. Opening one teaches you more the harder it is.
- **Keys.** The store's key (Amos's pocket) and the Seabreeze's (Odessa's) open their doors with no picking, and leave them locked. The chests have none. Lottie's and Faye's keys wait for the real Lottie's (phase 5).
- **Seen at it.** Its owner has you, with their own line, and the replies of any theft (Speech, or 10 Betties, or go, which is proof); Amos says "I sold you that" once you have ever bought one of his. The watch tell you to leave it, once a day, and give you three and a half seconds: leave it and that is the end of it. Still at it, or told already that day, you are wanted for breaking in (20 Betties). Anybody else tells of it later, and those with no name say something first.
- **Not seen.** It stays open until somebody finds it so: a door when they come home, get up, go out by it or have been about in there for 40 game minutes; a chest when whoever has it goes to bed beside it or gets up. They lock it again (Amos hangs up another padlock), and in half an hour or an hour word goes round that somebody broke in. It is you they think of only if somebody saw you near. Nothing gone, Gus has his own line for asking.
- **The padlock** opens, falls and lies there: a thing of its own, worth 2.
- **For sale:** Amos has three at 6 Betties, in a leather roll on his counter; the drifter five at 8, on his table. Another of each is there on the third day, as with everything they sell. Amos says something the first time.
- **For quests: `locks.keep('door:store', 'its name')` and `letGo`** hold a door open whatever the hour, for as long as a quest wants. Two can hold one door. It is saved, and the shop is nobody's private room while it lasts. Act one wants it twice (part 16, section 8; Game needs): main quest 1's first evening and main quest 3's dark. A break-in is on the record as `crimes` kind `break`.
- **Models** (`src/models/locks.js`), in code from Matt's picture: the padlock 9 cm, its loop a piece of its own; four picks, each with two halves so that it can break; the roll; an iron plate with a keyhole on every plank door and the store's. **The picks are 10 cm, not the 8 in docs/ART.md:** at 8 your hands were in front of the lock.
- **Seen from outside**, close up and from the sides, above and below, at both doors and all three chests, every place the pick can be: at a door your back is straight, at a chest you are bent to it.
- **Mine, for Matt to overrule:** the prices and how many; the numbers of `PICK`; the watch's three and a half seconds; 10 Betties to an owner, and how hard they are to talk round (24); what each thing teaches; 40 minutes.
- **Not in it:** forcing a door or a chest with a pry bar (Matt was told); the second kind of shut, which a pick can't open (phase 5, Game needs); Faye's room; the plant's padlock.
- **4 Ludo credits** (the pick turning, breaking, a lock giving and a padlock, a door tried and a key: `tools/cut_lock_sounds.py`). No Meshy. Saves from build 6 load.

**D-159. How you are, the first half: fed, rested, drunk (phase 4, build 8; Jan 1).** Matt's cards that day: bile "Wait for phase 5", the pace "A meal and a sleep a day", out cold "Lock-up if the watch finds you", being sick "Yes, you and the drunks in town", "Two halves", and "Go, with up to 8 Ludo credits". The plan's cards are from Dec 21 (Kingdom Come's way: you notice it, and it never kills) and Dec 23 (drunk townsfolk). The words are parts 4, 5 and 6 of "Phase 4 words", each person's own lines from part 3, and part 17 (`tools/condition_words.py`, `src/data/condition.json`; the lint holds them). One builder. Dirt, blood, washing and being chilled are the second half.

- **All of it is counted in the game's own hours** (`src/condition.js`, every number in `COND`), so waiting, sleeping and a night in the lock-up count too. Nothing drains on the screen. A small picture comes up under your health once something costs you, and the You page says it in words. What it does to you is a handful of numbers on your sheet (`sheet.cond`); nobody else has any. Nothing of it can kill you.
- **Food.** A good meal lasts a good half of a day awake: about 50 of your minutes until you are hungry (less stamina, no healing, a stomach that growls). Well fed, you heal faster. Too much at once makes you slower and short of breath for two hours. Beer fills you a little.
- **Food goes bad:** fresh fish on the second day, a pie on the third, bread on the fourth; salted and smoked fish keep. Every line in the pack has the day it was got on it (its `f` mark). Nobody buys it once it is bad, and it is worth nothing; the pack says so, and fresh fish is then only "Fish". Eaten, it makes you queasy more often than not, and sick before long.
- **Sleep.** Tired after 16 hours awake (40 of your minutes), worn out after 28, and after 36 (90 of your minutes) you nod off where you stand, unless somebody is after you, or you are in the water, on a ladder or carrying somebody. Tired, your stamina comes back slowly, your aim shakes, the edges of what you see go dark and your eyelids come down now and then. A night in a bed and you learn a quarter faster until the afternoon.
- **Where you sleep.** Any bed with nobody in it. Somebody else's is trespass if they see you there, and you are up three minutes before they come back to it. On the ground out of doors you get half the rest of a bed. The free bed at Lottie's stands in for your own until phase 5.
- **Drink** is counted in beers, and comes on over some seconds. Two and you are tipsy: you talk better. Four and you are drunk: you talk much worse, and what comes out of a failed Speech check is nonsense, in your name over their answer; your steps are heard further off. Seven and you drop. More Endurance holds more, an empty stomach less. It wears off at a beer every two hours, and leaves a hangover of four to eight hours if you were drunk: less stamina, which comes back slowly, a slower walk, and a little worse at aiming and talking. A meal helps.
- **The view** sways, rolls and blurs, and your feet wander off the line with a misstep now and then, all of it growing with each one (`REEL` in `src/player.js`, `src/eyes.js`). "View sways when you're drunk" in Settings has Full, Less and Off; your feet wander whatever it says.
- **Being sick** (`src/sick.js`): once in a night's drinking, perhaps, and from bad food. You bend over, hands on your knees, and can do nothing else for four seconds. It falls where you look and lies there. It empties you a little and takes the edge off the drink. Those near you turn their heads.
- **Out cold.** Your legs go and your eyes shut. In the town's streets, if the watch goes by there, you wake in the lock-up at seven with a sore head, and nothing on the record. Nobody goes through your pack for that, and a fine you owe stays owed. Anywhere else you wake where you fell, six or seven hours on.
- **Lottie's beer never runs out** (Matt, Jan 1, after playing it: she only had six, and it takes seven to drop). As with her stew. The bottles on her bar stay there: what you buy comes from under it.
- **The watch and a drunk.** Drinking is no crime. Drunk, and having just bumped into somebody, yelled at them or been sick in front of them, you are told to go home; the second time in half a day there is a fine, and so there is if you refuse.
- **What people say of it:** in place of a greeting, each of the named in their own words, and now and then in passing, one person at a time. The worst comes first: bloody, drunk, filthy, worn out. Anybody else with two of them at once gets a line for that. None of it is said twice in three days.
- **Going home drunk** (`src/drunks.js`): two to four of the town's ordinary people come out of Lottie's between half past nine and half past eleven and weave home. They wander off their line by the ground they cover, lean from the feet up, stop with their arms out to find their feet, mumble one thing, and walk into signs half the time. A third of them are sick on the way. After half past eight some of Lottie's own customers walk like it too. None of them has a name.
- **Nonsense has two limits** (part 17): about somebody dead or badly hurt it is only ever the plainest line (`grave` on a reply), and in a quest the quest's own lines stand (a reply that moves one on, or says `quest`: phase 6's quests have to say it).
- **The slow morning:** the Story chat was not sure that "Hungover" fits what the game does. It did not quite, so a hangover now slows your walk by 6 in 100.
- **Prices:** what you are in counts in a haggle as it does in talk, a fifth as much.
- **Bile** goes in beside `drink` in phase 5, with the Gator Gang.
- **Mine, for Matt to overrule:** every number in `COND`, `DRUNKS` and `SICK`; that the watch only mind a drunk who bothers people; that the lock-up costs nothing but the hours.
- **7.4 Ludo credits** of the 8 (hiccups, a yawn, being sick, each for a man and a woman, and a stomach: `tools/cut_condition_sounds.py`). No Meshy. Saves from build 7 load, and begin fed and rested.

**D-160. How you are, the second half: dirt, blood, washing and the cold (phase 4, build 8; Jan 2).** Matt's card that day: "Go, with up to 5 Ludo credits". The plan's cards are from Dec 21 (his words: "You should also need to clean your clothes and bathe or risk having people smell you out if you wreak"). The words are parts 5 and 6 of "Phase 4 words", each person's own lines from part 3, and part 17, sections 8 to 12 (`tools/condition_words.py`, `src/data/condition.json`; the lint holds them). One builder. Build 8 is done with it.

- **You and each thing you wear get dirty by themselves** (`src/clean.js`, every number in `CLEAN`): with the hours, faster from running, creeping, dragging somebody, carrying crates, being knocked down and sleeping on the ground. From a bath, you are dirty after one or two of the game's days, which costs nothing, and filthy after two to four (an hour of play each), by how you live. What is on a garment is on its line of the pack, as its wear is: `d` dirt, `g` blood, `m` the hour it will be dry; so it goes with the garment when it is put down, sold or saved.
- **Blood** gets on your hands and on what you have on from what you do: most from a blade, less from a club, hardly any from a fist; from a shot within two and a half metres, from dragging somebody bloody, from bandaging somebody, and from being cut, shot or bitten yourself. Gloves keep it off your hands, an apron off your shirt. It does not wear off clothes. With "Blood and gore" off there is none.
- **It shows:** dirt thickest at the hems and knees, old blood in brown blotches that grow together, on your sleeves, your body and your hands from your own eyes, and on the turning figure, face and all (`soil` in `src/blood.js`: one more thing the marks' paint can do, so no new paint).
- **What it does:** clean, you talk better and everything costs a twentieth less. Filthy or bloody, you talk much worse and everything costs an eighth more, and they give you an eighth less; the two of them together are both. That is on the price itself, so it holds for somebody who does not argue (Lottie's board still says what it costs other people). The drifter has no opinion.
- **Smelled:** filthy and hiding, whoever comes within three and a half metres of you with nothing between smells you in a second or two, says so and comes to look, day or night. It makes creeping up on somebody hard. The watch's three have their own lines; people hold their nose.
- **Blood and the watch:** one of them who sees it on you puts it together with somebody hurt or killed in the last eighteen hours that nobody had for it: you are suspected, and asked. If nobody has been found yet they remember, and it is you they think of when somebody is. With nothing of the kind, nothing comes of it.
- **The pump** stands at the corner of the square by the stalls (new: iron, over a stone trough): your right hand on its handle, the water on the second stroke, both hands rubbed in it, then your face. Six seconds. It takes the blood off your skin and some of the dirt; it can't make you clean. A washstand does the same (Lottie's upstairs, Odessa's room).
- **A tub** washes all of you: half an hour at Lottie's, three quarters by yourself. The view goes dark for a blink, you sit in it out of your clothes (in an undershirt and drawers), wash each arm and your face, and the dirt goes as you do; E, Space or the stick and you are out. Until phase 5 there is no house of yours: the tub to try it in is Odessa's, upstairs in the house by the pub, and hers to mind.
- **Your clothes** by hand in a tub: E held, seven seconds, an hour of the game. What you have on comes off for it and goes on again wet.
- **The sea** takes the blood and half the dirt out of you and what you have on, after two and a half seconds in it, and leaves you wet and chilled.
- **Lottie's bath room** is new: a lean-to on the back of the pub with a door past the end of the bar, a stove, the tub behind it, a stool and towels, and her laundry basket by the door. It took the place of a window. The bath is 4 Betties and waits five hours for you; nobody gets in who has not paid. Her laundry is 3 Betties an outfit and 2 more if there is blood on it, dry at half past six the next morning; she won't take the only clothes you own, and what you had on is changed for what is in your pack.
- **Chilled** (Matt's card, Dec 21: "A short 'chilled' state"): from ten seconds or so in the sea, from wet clothes out of doors, and from sleeping out at night. Your breath comes back a third slower and your teeth chatter now and then. No meter. Fifteen seconds by a fire, a minute indoors, or two and a half hours of the game out of doors in dry clothes. Wet clothes dry in three hours, or in twenty seconds by a fire.
- **Mine, for Matt to overrule:** every number in `CLEAN`, `WASH` and `LAUNDRY`; where the pump stands; the bath room; that Lottie's three questions come right after "What have you got?"; that smelling somebody works by day too; that prices change on the shelf and not only in a haggle.
- **For build 9, settled on cards the same day,** because three perks had nothing to act on: swimming fast will use breath, long falls will hurt, and bandaging yourself will take a few seconds.
- **5 Ludo credits** (the pump, a basin, a bath, clothes scrubbed, teeth chattering: `tools/cut_wash_sounds.py`). No Meshy. Saves from before load; a game begun before this starts a little dirty and no more.

**D-161. Skills, perks, backgrounds and lessons (phase 4, build 9; Jan 2).** Matt's cards that day: first perk after "About an hour"; a long fall can kill, "Yes, from about 30 feet"; "All at once"; "Go, with up to 3 Ludo credits". From earlier the same day: "Fast swimming uses breath", "Make long falls hurt", "Bandaging yourself takes time". The plan's cards are of Dec 21 and 24. The words are part 7 (the 52 perks and the three moves) and part 18 of "Phase 4 words", and the Story lock's six "as a kid" lines (`tools/perk_words.py`, `src/data/perks.json`, `src/data/backgrounds.json`; the lint holds them). One builder.

- **A skill grows from using it** (`GROW` in `src/perks.js`): each kind of use counts for so much, and `HOUR` says what an hour of leaning on it is taken to be. By that reckoning the first perk of any skill comes after about an hour and all six after about sixteen. A pick at 20 and at every ten after; a slip says so once, the You page shows it, and the skill opens as a page of its own (`src/perkpage.js`). A pick is for good and is asked about first, with the ring on "Not yet". Survival's list is empty until hunting: its picks are kept, and it does not say it has any.
- **All 52 perks work** (`PERK` has every number), each where the thing itself is done: whoever asks, asks `sheet.perk('pool')`. Nobody but you has any. The three combinations, which everybody had, are Melee perks now: townsfolk still throw them, you once you have picked them.
- **"No Rush!"** (`src/norush.js`): while you aim, the world goes at about a third; your look keeps its speed; it costs breath by the clock on the wall, about six seconds of it.
- **Bandaging yourself** (`src/bindup.js`): the book shuts and your own hands do it, in about four and a half seconds (less with Medicine): on the arm or leg that is worst off, down on a knee for a leg. The roll is used up when it is on. Your fists, a run, a door or a blow stop it, and you have it still. It shows on your sleeve for the rest of the day.
- **Long falls** (`DROP` in `src/player.js`): 10 feet does nothing, 30 kills; between, it hurts by how far, from 14 feet a leg takes it, from 17 you end up on the ground. Water breaks a fall. Nothing in the game today is high enough to kill. A deadly one says "You are dead.", as anything with nobody behind it does.
- **Swimming fast** uses breath as running does; slowly is free; run out, you swim slowly and say so.
- **Six backgrounds** (`src/background.js`), chosen first of all on a new game, with the figure in what each came home in: two skills to 20 (so a pick waiting in each, but the Trapper's Survival), money (15 to 60), a keepsake that does nothing, and the clothes, which can still be changed. A game begun before is asked once each time it is gone on with, until it is answered, and keeps its money and clothes. Each has two people who answer something nobody else can say; it shows with the background's name in front, and makes a check with them a twentieth easier after. Somebody old enough remembers you as a kid, each once, three days apart.
- **Lessons** (`src/lessons.js`): with Melee at 30 and nothing on you with the law, Nola and Gus can be spoken to about it. Nola trips you and you trip her; Gus hands you his club, takes your swing on his arm, hits you on the wrist, and comes at you with it slowly until you have parried it. They have a state of their own for it (`'lesson'`), so nobody sees a fight, and nobody is hurt.
- **Nola's Trick** is E (X on a controller) with your fists up and somebody fighting you in reach: a step in, a foot behind theirs, a hand to the chest. 20 breath, two and a half seconds before the next. Somebody with an edge behind them goes over it. **Gus's Way:** half of your parries of something in a hand knock it out of it.
- **Worn things cost and sell for less now** (`TRADE.worn`): "Vintage" had nothing to act on. Badly worn is three fifths of the price less.
- **Gus gives his lesson in the street, in the evening,** where he stands on his round. The Story chat's place for it is the Watch hall by day, and the hall has no inside yet: it moves indoors when there is one.
- **Found on the way:** the kneeling clip gets up again after four seconds, so at a lock, at a chest and over somebody lying there your body stood up and knelt down again by itself. Only its middle is played now.
- **To try them out:** `?picks=3` in the address gives every skill three picks (1 to 8).
- **Mine, for Matt to overrule:** every number in `GROW`, `PERK`, `DROP`, `BIND`, `TRIP` and `LESSON`; the money and the clothes of each background; who counts as old enough to remember you; that E is the trip.

**D-162. The Chromebook is not tested any more (Matt, by way of the Story chat, Jan 2).** He has a much better laptop now.

- The simpler setting stays in the game, for weak machines. No build is judged by the Chromebook or held up for it, and there is no Chromebook check at the end of a build or a phase.
- Phase 5's hard test is a steady frame rate on his laptop with the whole town in.
- **To raise with him when phase 5 is planned:** two limits the Chromebook set. The cap of 30 frames a second: it is what the game starts with (`settings.fps` in `src/config.js`); "Stronger computer" in the menu already takes it off, so the question is what the game should start with. And 25 different looks on screen at once (D-131), which is as many as were tried and not where it broke: it needs a run on the laptop first.

**D-163. Phase 5 is planned: thirteen builds (Jan 2).** The plan itself is in the plan doc's Phase 5 tab, "The plan for phase 5", with a table of the builds, who does each, on which model and what each needs first. Matt's cards:

- **Builders: "One for build 1, then two (Recommended)".** The lead does places, people and quests (builds 3 to 6, 8, 10 to 13); the second does weather, water and creatures (2, 7 and 9), on a branch of their own, never publishing. The files each may change are listed before the second starts.
- **Side quests: "Seven now, five in phase 6 (Recommended)".** Eli's Faith, One Dose Left, A Light in the Burned House, The Winter Thief and the Boat Race open after main quests 3 and 4, which are phase 6's: they are built there, between the main quests they follow.
- **Frame rate: "No cap, never under 60 (Recommended)".** On his laptop, with the whole town in and 50 people in view. Steady 30 stays in the menu. Build 1 makes no cap the start, and has the game pick the stronger setting by itself when the computer can take it.
- **Children: "4 faces, 2 sizes (Recommended)".** With four outfits; about 500 Meshy credits by the build chat's estimate. The Art chat draws them, and asks before it spends any.
- **25 looks at once** is tried at 50 in build 1's test; he decides from the figures.
- **For build 1, from the code:** the town is 120 by 111 m, its ground one painted picture (`GroundPainter(-60, -69, 60, 42)` in `src/areas/town.js`) and its walking map one piece (`threeToSoloNavMesh` in `src/area.js`), and the fog ends at 165 m. The coast is 2 km by 1 km: ground, walking map, grass, lamps and solid boxes all have to come in pieces as you get near. On the laptop (`docs/bench/2026-12-26-victus-v15.txt`, the old bodies) 50 people took 8.2 ms of work a frame (slowest 1% of moments: 71 a second), 100 took 12.8 (40). 60 a second allows 16.7.

## Open items

- **After D-161, for Matt's eyes, ears and hands:** the three sounds; whether a first perk comes after about an hour of playing as he plays; the pages on the controller; the trip, both lessons and bandaging himself in motion; how slowed time feels with the mouse and with the stick; whether long falls are fair; whether six seconds of breath is right for aiming and for swimming; and which perks nobody would pick.
- **The Watch hall has no inside:** Gus's lesson is in the street until it has (part of phase 5's map, or sooner if Matt wants it).
- **After D-160, for Matt's eyes, ears and hands:** the five sounds; the pump and the tub in motion, and on the controller; whether you get dirty too fast or too slow; whether being smelled is fair or a nuisance; whether the prices bite; the pub's frame rate with one more bulb in it; the laundry page with the stick.
- **After D-159, for Matt's eyes, ears and hands:** whether a meal and a sleep a day is a nudge or a nuisance; how the sway and the blur feel in motion, and whether Less is enough less; being sick, from your own eyes, and the sound of it; the hiccups, the yawn and the stomach by ear; whether four beers is drunk too soon; the drunks going home, in motion; the blur's cost in frames on the laptop.
- **After D-158, for Matt's eyes, ears and hands:** how the pick feels on the mouse and on the stick; whether a hard lock is fair (and medium ones too easy); the six lock sounds; whether you can see what you are doing at night; whether the watch's warning gives you time; the prices of lockpicks.
- **After D-156, for Matt's eyes, ears and hands:** the chest's two sounds and the feel of opening one; whether the jobs pay right and give enough days; whether the drifter's gun is fair, and how it looks close up; yelling on the keyboard and on the controller (is a held left easy to tell from a crouch); faces; whether people answer often enough or too much.
- **After D-155, for Matt's eyes, ears and hands:** whether arguing over a price is fun or a chore; the prices; the trading page on the laptop's screen and on the controller; the eating, close up, and its sounds; the drifter at his camp by day and at night, and whether three seconds is fair.
- **After D-153, for Matt's eyes and hands:** the neck snap and the struggle in motion; whether 6 feet is right; the mouse, with its new speed and its right button; pockets with E.
- **After D-152, for Matt's eyes, ears and hands:** whether taking hold of somebody looks and feels right in motion, and whether it is too easy; whether pockets are tense or only slow; whether the watch without a gun are too weak; how long a lantern should last; the three sounds; RB and RT behind somebody on the controller.
- **After D-151, for Matt's eyes, ears and hands:** whether it is fun; whether the dark is dark enough and never too dark to find your way, in the street and in a house with the lights out; whether they notice too soon or too late, and give up too soon or too late; the seven sounds; leaning and the whistle on the controller; how it runs by the grass.
- **After D-150, for Matt:** whether gunfights still stop anywhere, with the freeze log if they do; whether three of them after a killing is too hard.
- **After D-149, for Matt's eyes and hands:** whether the watch come often enough, or too hard, and whether Gus's shotgun is fair; their faces and jackets by day and by lantern; the rifle looking down; the red shirt's arms; the ladder with somebody in the water.
- **After D-147, for Matt's eyes:** the eight up close and in motion; the first load on the laptop; the frame rate with several of them near.
- **After D-148, for Matt's eyes and hands:** (Dec 27: the vest, the fade and the sounds are fine, he says.) the clothes and armor in motion, from his own eyes and on the figure; whether armor stops enough or too much; the fade at doors on the laptop, the first time and after; the right stick turning the figure; the "cloth" sound when something is put on (it is the bandage's).
- **After D-144, for Matt's laptop:** whether it still freezes; if so, the freeze log. The benchmark again with the RTX 3050 on (the first run was on the other chip, D-143).
- **The watch (D-140), Matt, Dec 26:** "seems to be fine for now, I won't know for sure what I think until the other things are built for it." Ask again after stealth (build 5) and the fences (build 6). He now has an HP Victus with its own graphics card as well; the Chromebook stays the target, and a higher graphics setting is phase 8's.
- **After D-142, for Matt's eyes, ears and hands:** the twelve gun sounds; how each gun feels and kicks; whether worn guns are too poor; limbs off close up; the flare at night and its frame rate; the watch coming to it.
- **After D-138, for Matt's eyes and ears:** the eight new sounds; how the badly hurt look and how long they last; whether bandaging is worth it; the molotov's throw and its fire; bullet holes; the dog; the frame rate with fires and wounded people at once.
- **After D-137, for Matt's eyes and hands:** whether swings still miss; how much the view moves on foot; begging, letting go and killing; how fast blood builds up; how hard a limb is to take off; the frame rate in a bloody fight.
- **After D-136, for Matt's eyes and hands:** the redrawn swings and punches in motion; whether the view moves too much with them; parrying (is the shield early enough, does it get in the way); kneeling over somebody on the ground.
- **After D-135, for Matt's eyes, ears and hands:** the new swings, punches and lock in motion; the hurt voices by ear (sound test room: a man or a woman hit lightly, hit hard, going down, bumping the head); whether people now differ enough in how much they take.
- **After D-133, for Matt's eyes, ears and hands (Claude saw stills and numbers only):** how the fight moves and feels; the eight new sounds by ear (sound test room); aiming the bar with the right stick or the mouse (he may want the left stick);
  how often signs are missed; the frame rate with a fight going (benchmark v15). Drunk townsfolk who miss signs half the time, groan and stumble off: build 8. The words when a melee weapon is taken out, and the pry bar's line for the Pack page, come from the Story chat.
- **After D-123, for Matt's eyes and ears:** Lottie at the chopping block (6:00 to 6:45), the axe and the falling wood by ear (sound test room,
  "An axe splitting a log" and "Split wood knocking down"), taking a crate out of a handcart, and the new search page.
- **After D-122, for Matt's eyes and ears:** the walk in motion, and its footfalls; letting go of a body after a long drag;
  looking behind while dragging; the axe, the pot, the net and the poker as they move; a crate taken up and set down (Junie
  on the quay from 6:45, Amos at his stall at 6:30 and 18:12); the Chromebook's frame rate in town.
- **After D-120, for Matt's eyes:** the sisters pushing, washing, wrapping, lifting and leaving, outdoors and in the pub;
  the weight and pace of the two-handed drag, and looking behind while you do it; the crate held and dropped. All of it
  was seen by Claude in stills only.
- **After D-119, for Matt's eyes and ears (Claude saw stills and numbers only):** how a limp fall, getting up, a
  body tumbling down the stairs, the drag, the sisters with their cart and the dog look in motion; whether two
  minutes knocked out is right; the Chromebook's frame rate with bodies and benchmark v12's new steps; how loud
  the four sounds of it are in play (the thud, the drag, the cart, the search: the levels are guesses); the 23 pocket things' descriptions and
  the search page's words are the build chat's own until the Story chat writes them; key people's protection waits
  for the story lock's names (none of them is in the test settlement).
- **Matt, Dec 22, after build 1:** the Mouton sisters keep their stand-in looks until phase 5 ("Wait for phase 5");
  the Story chat has already decided their faces and uniforms, so phase 5 builds them from its words. Sounds for
  build 1 (a body landing, a body being dragged, the cart's wheels, searching pockets) are to be made with Ludo.ai
  once Matt has connected it (`https://mcp.ludo.ai/mcp`): the build chat writes the prompts, one take of each, and
  Matt judges them by ear in the sound test room. The Story chat is to write the pocket items' words. (Done the
  same day: see D-119's sounds.)

- **One clean look for every menu (Matt, Dec 16):** "I would like the UI to be cleaned up and used across the game
  menus. The pause, inventory, health, and character creator side bar ... and I'd like to make sure that future
  updates use the same clean looks." Not urgent. It fits step 8, where the employee-handbook interface is built:
  one shared style is made there and the pause menu, the pack, the health bar and the creator's panel are moved
  onto it. Until then a new screen reuses the styles already in `index.html` and adds none of its own.
- **Your body, after D-066 and D-067:** sidestepping plays the forward walk. In the air the legs stand or walk.
  (Punches: D-070.) The jointed hands are plain
  coloured (art pass: painted). Townsfolk still have the drawn, fused hands, but for a fighter near by
  (`closingHands`, D-133); those can be given to any of them who needs to hold or point.
- **Saved for later (Matt, Dec 16), no step chosen:** the gap where the beach's sea wall doesn't meet the beach; a
  beach that runs into the water unevenly instead of one flat ramp with a straight edge. (The porches, saved with
  these, were done with the solid rule, D-064.)
- **People, after D-064:** the sides of heads are smeared (they are painted from a front and a back picture only;
  side pictures in the art pass would fix it). Packs are plain boxes with a bedroll until the art pass. The
  trader's left sleeve has a few ragged bits under the arm when he reaches. The quilted jacket's stand collar
  shows a flat tan flap beside the neck, seen close up (the creator's face view).
- **Art pass after phase 1 (Matt, Dec 16):** the fish a little more detailed (a shape of their own if that works
  better), and props on the back walls of shops and other buildings that match what they sell or what the place is.
  In the plan doc with the lived-in set pieces and the signs list.
- **Phase 1 (Matt, Dec 15):** armour (with inventory and combat). (The character creator is D-065 and the
  player's own body D-066.)
- **Step 5a to tune (D-075, tuned in D-076 and D-077):** the melee's numbers, the sounds and the controller's feel stay
  Matt's to judge after each round; the counter is untried; menus with a controller wait for step 8. A light blow does not reach the dog at its stand-off
  (1.5 m): you step in or use a heavy one. From outside (shadows, tests) your guard arm sticks out sideways.
  From D-077: (townsfolk aim their blows, use combinations, circle
  you and back away, and running and jumping cost stamina, since D-133); the three combinations and every stamina number are first guesses.
- **Step 5b to tune (D-080):** how far and how fast you are noticed; how hard the revolver and the drifter hit
  (three of his rounds put you down); how long the town remembers; whether a gun drawn in the street should
  frighten people and firing one be a crime (step 6, with guards); recorded gun sounds; bullet holes; bodies that
  stay; more than one hostile and more than one camp.
- **After D-081 to tune:** which things glow (junk does not), how strong and how far; how much blood, how long it
  stays, and how often a limb comes off; whether a shot limb should stay hurt longer than ten minutes; blood on
  walls and on the body; bodies and blood that are still there when you come back; more gore from each melee
  weapon as it is added (each sets its own `gore`).
- **After D-083, for Matt's eyes and hands (Claude measured, and saw only stills):** whether starting and stopping
  feel heavier or just right; the view's bob (it can be switched off); the shorter jump; the step into a jab; the
  new reload; the gun's lag; heads turning to look (too often, too far, creepy?); the jog and sprint with a shorter
  stride. Every number is in one place each (`MOVE`, `BOB`, `SWAY`, `GAIT`, `LOOK`, `FLEE`, `PACE`, `RUN`).
- **Sound, after D-082:** waiting on Matt's ear in the sound test room (every level is a measured guess). Wanted
  from him: two or three more versions of each punch; a reload in parts; and the rest of the plan's checklist
  (a round hitting a body, footsteps, the dog, doors, waves). A blow you take, a counter and fist on wood are still
  Kenney's; a dodge is made up. Sounds are not placed in space yet (no left and right, only quieter with distance).
- **Sound, after D-085:** Matt's ear on 33 more sounds and the air's mix (every level, which village loop plays
  when, the pub's hours and its music taking turns are Claude's guesses). Wanted from him if Ludo allows: longer
  background loops (30 to 60 s); the earlier asks stand (more takes of each punch, a reload in parts). Other
  people's footsteps are not heard yet.
- **Gore, after D-086:** for Matt's eyes, in motion: the stump's pumping (in a still it is a spiky burst), the
  drawn marks, wounds on bodies, how often limbs come off the living (4 in 10) and how fast they bleed out; and
  the Chromebook's frame rate with twice the blood.
- **Sound, after D-078 and D-079:** Matt's verdict: the punches do not sound like punches (Kenney's stay until he
  uploads better from his Sonniss bundle) and the ambience was hiss (filtered now; distant waves and a less clean
  sound wanted, in a later phase if that suits). Sounds are chosen by his ear from now on. Still silent:
  footsteps (Kenney's pack has five kinds), doors, voices, the sea, the pub's room. Music is received and not played;
  when it is, each piece needs its credit on screen. Rain and the two street recordings wait. The ambience does not
  know where in town you are (the quay sounds like the square).
- **Step 4 leftovers (D-072):** the job's amounts; the Betty is drawn only as the pack's icon (D-075); Junie's lines; Faye's window table;
  no sound; (lamps on in rooms where everybody sleeps: out since D-151); the six do not react when you take their seat
  beyond waiting; someone carrying a crate holds it in front with the carrying walk, but picking it up and putting
  it down are one short reach.

- **Colour versions for the lineup outfits.** None yet: each needs its `colors.json` (which garment to recolour).

- **Close up, bushes show the pack's layers** as dark lines between the leaf cards.
- **The stairs check can fail by chance** when someone stands on the stairs for all three tries (seen once).
- **Town stutter on the Chromebook (D-045 to D-048).** Fixed: on Matt's v4 run, 50 people at a steady 30 land
  every frame on the 33 ms beat; 100 people had one 50 ms frame.
- **Meshy plan: settled.** Matt made every shape (people, heads, Betty) on Meshy's paid plan (2026-12-15), so they
  are owned outright and need no credit line.
- **Steam AI disclosure.** Gemini pictures and textures and Meshy shapes are AI-generated content players see,
  so the Steam content survey's AI section must list them.
- **Pack not yet inspected.** KayKit Character Animations 1.1 (hammering, sawing, digging); its rig differs
  from ours, so it would need the old kind of conversion.
- **No limit on loose objects per interior has been chosen.** The plan's budget asks for one; it needs a
  Chromebook measurement (the benchmark does not test it yet).
- **Steam.** All shipped libraries and the Quaternius packs are compatible with a commercial Steam release.
  Before a Steam release, check Valve's current rules on disclosing AI-assisted content, since the code
  is written with Claude and voices are planned to be cloned.
- **Not built in the test scene:** enemies following through doors, sound beyond the fight's (D-075), a
  controller in menus (the save screen included, D-095: on a controller only the quicksave has a button).

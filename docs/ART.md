# Art guide

How Wasteland's pictures, textures, buildings and people are made. The look was set on 2026-12-15 by the pub,
crate and fisherman pictures (DECISIONS.md, D-015).

## The style paragraph

Every Gemini prompt for a model starts with this, unchanged, so pieces match:

```
Stylized low-poly 3D game asset, flat muted colors, chunky simple shapes, hand-painted look, no fine detail, no text. Gritty weathered coastal post-apocalyptic world, 200 years after collapse: salt-stained wood, rusted metal, faded cheerful corporate colors (pale green and cream).
```

Then a paragraph describing the one thing, then the framing line.

- **Props and buildings:** `One object only, centered, whole object in frame. Three-quarter view from slightly above. Plain white background, soft even lighting, no shadows, no ground, no other objects.`
  Buildings should look lived in, with large simple shapes: no holes, no boarded windows, no nets or hanging signs
  (those are separate props), one clearly visible door.
- **Characters:** replace "low-poly 3D game asset" with "low-poly 3D game character", add `Realistic adult body
  proportions, not cartoon or big-headed.` and frame with `Full body, standing straight, facing the camera
  directly, A-pose with arms held out from the sides at 45 degrees, legs slightly apart, neutral expression. Plain
  white background, soft even lighting, no shadows, no ground, no other objects.` Empty hands. Then ask for
  "the same character from directly behind, same pose". Hip-length jackets sit better than long coats.
- **Textures:** `Flat seamless tileable texture, straight-on view, no perspective, no shadows, even lighting.
  Stylized hand-painted look, flat muted colors, chunky simple shapes.` + the surface + `Fills the entire square
  image edge to edge.`

## People

1. Gemini: front and back pictures (above). Save them as `art/characters/<name>/front.jpg` and `back.jpg`.
2. Meshy: make a model from the front picture (add the back picture if offered). Skip texturing and rigging;
   download the GLB. Make shapes that will ship on a paid plan (ASSETS.md).
3. `node tools/shrink.mjs <download>.glb art/characters/<name>/shape.glb 6000`
4. `sh tools/make-character.sh <name>` writes `public/assets/characters/<name>.glb`.
5. Check it: `npm run dev`, open `/preview.html?model=lineup&n=7&clip=Walk_Loop&t=0.3` (everyone, with heads), or
   render images with `tools/render-preview.mjs`. Add the outfit to `OUTFITS` in `src/assets.js`.

### Outfits from a lineup (no heads)

Several headless outfits can come from one Gemini picture and one Meshy model of the whole row (the first:
`art/lineups/men-1-front.jpg`).

1. Split the Meshy model: `python3 -I tools/split_lineup.py lineup.glb /tmp/part_` (one file per figure, by the
   gaps between them), then shrink each to 6,000 triangles as in step 3.
2. Cut the picture the same way into `art/characters/<name>/front.jpg`, one figure each, and the back picture
   (the same row from directly behind, same order) into `back.jpg`: `python3 -I tools/cut_lineup_picture.py
   art/lineups/<lineup>-front.jpg front <name> <name> ...` and the same with `back`.
3. `sh tools/make-character.sh <name> 1.80 headless <collar top>`. All figures from one lineup share one scale:
   give each the height of its collar top so the middle figure's is 1.58 m (the first lineup: dockhand 1.597,
   salvager 1.561, council_elder 1.579, mechanic 1.581, farmer 1.541, trader 1.602).

What makes a good lineup figure: arms held a hand's width away from the body all the way up, hands not touching
anything, and nothing hanging from the belt. Where a hand touches a hanging rope, wrench or carabiner in the
Meshy shape, that item stretches when the arm swings.

## Outfits

Each outfit is a body made like the fisherman (People, above). The prompt adds after the description: `Nothing
loose, flowing or dangling: no straps, scarf ends, tools or bags hanging off. No hat. Empty hands.` The face does
not matter (heads come from the head library), but the collar must cover the neck.

Built so far: fisherman (oilskin coat), and from the first lineup dockhand (yellow oilskin, rope coil), salvager
(green jacket, harness), council elder (navy double-breasted peacoat, turtleneck), power plant mechanic (rust
coveralls, tool belt), crop farmer (canvas vest over a jumper) and trader (long patched coat, scarf). The six
lineup outfits have stand-in backs (blurred fronts) until there is a back picture of the lineup.

Original roster prompts: fisherman (oilskin coat, done), Cult recruiter (pale green and cream uniform, high collar,
neckerchief), salvager (patched canvas vest over a roll-neck sweater, cargo trousers), crop farmer (faded blue
overalls over a work shirt, knotted neckerchief, rubber boots), barkeep (shirt buttoned to the top, waist apron
to the knees), trader (waistcoat, high-collared shirt, snug scarf), council elder (dark green frock coat, high
stand collar, company pin), town watchman (high-collared padded jacket with armour cut from tyres and sports
gear), power plant mechanic (coveralls zipped to the throat, tight tool belt, gloves), clinic healer (long cream
coat from an old company lab coat, buttoned to the neck, rubber gloves).

Women's outfits built so far (each from its own Gemini picture and Meshy shape, headless, collar top 1.58 m on the
shared skeleton, shown at 1.68 / 1.80 of full size): net_mender (yellow smock, `Weathered_Fisherman_Outfit`),
clinic_nurse (cream coat, `Patchwork_Wanderer`), council_member (green jacket with pin, `Patchwork_Ranger_Uniform`),
crop_grower (overalls, `Patchwork_Farmhand`), salvage_diver (harness suit, `Wasteland_Harness_Suit`), pub_cook
(apron, `Weathered_Workshop_Apron`). Build: `sh tools/make-character.sh <name> 1.80 headless 1.58` (set 'f' in
`OUTFITS`). All have real backs (Dec 16). The second women's lineup (`art/lineups/women-1-*`): recruiter, barkeep,
scavenger, harbor hand, watchwoman, market seller, collar tops 1.571 / 1.577 / 1.585 / 1.575 / 1.575 / 1.560.

Women's roster prompts (women's heads only): net mender (hip-length oilskin smock over a roll-neck
sweater, rolled work trousers, rubber boots), council member (fitted dark green wool jacket buttoned to a high
collar, company pin, trousers tucked into boots), clinic nurse (hip-length cream work coat with a high collar,
rubber gloves), crop grower (faded overalls over a long-sleeved shirt, knotted neckerchief), Cult recruiter
(the same uniform as the men's), salvage diver (patched rubber coverall zipped to the throat, harness tight to the
body), pub cook (shirt buttoned up, close-fitting apron to the knees). No skirts or dresses for now (D-020).
Women's heads: hair short or tied up, nothing past the jaw, so it never pushes through the collar.

Colour versions: add `art/characters/<name>/colors.json` naming the garment's hue range and the versions
(see `tools/outfit_colors.py`); `make-character.sh` builds them, and `OUTFIT_COLORS` in `src/assets.js` says how
many each outfit has.

**Arms and hands (D-064).** If a lineup's clothes come out with empty sleeves, no forearms, or a hand fused to
something on the belt, give the outfit an `art/characters/<name>/fit.json`:

```json
{"arms": {"l": "cuff", "r": "mirror"}, "part_sleeves": false,
 "graft": [{"to": "r", "from": "self", "side": "l", "part": "forearm"},
           {"to": "l", "from": "clinic_nurse", "side": "l", "part": "hand", "scale": 0.86}]}
```

`arms`: what each arm of the shape ends in ("cuff": an empty sleeve end at the wrist; "elbow": a sleeve rolled to
the elbow with nothing below; "mirror": fused to something, take its joints from the other arm). `part_sleeves`:
the forearms are drawn against the coat. `graft`: parts to add, in order ("hand", "forearm" or "sleeve"; from
another outfit, which must be built first, or from "self", the other arm). Build with `make-character.sh` as usual,
or rebuild everyone with `sh tools/make-all-characters.sh` (add a new outfit and its collar height to its list).
Then look at it: `node tools/render-preview.mjs <dir> '[["x","model=lineup&n=1&first=<index>&clip=none",null,1,[700,700]]]'`,
and again with `clip=Interact&t=0.9&turn=60`, which lifts an arm away from the coat.

**Bare skin on the arms (D-065).** If a new outfit shows bare hands, forearms or fingers, add it to `SKIN` in
`tools/skin_mask.py` with the skin's colour (Lab) and how far from it still counts, then run it with `--debug <dir>`
and look at the pictures: only the skin should be marked. Its hands then take the colour of whatever face is on top.
A new outfit for the character creator also needs adding to `CREATOR.outfits` in `src/assets.js`, and a new face
to `CREATOR.faces` (faces with a hat built in are left out).

**A new head needs its marks.** Add a line to `HEAD_MARKS` in `src/assets.js` (eye height, half the distance
between the eyes, nose, mouth and chin, in metres from the Head bone); the game stops loading a head without one.
`model=lineup&heads=1&only=<head>&marks=1` draws dots on the marks to check them against the face.


## Heads

Any head goes on any outfit body. Gemini prompt: the character opening with "game character head" in place of
"game character", then the description, then `Head and neck only, like a sculpted bust cut off at the base of the
neck, no shoulders, no clothing except a hat if described. Facing the camera directly, neutral expression, mouth
closed, eyes open. Plain white background, soft even lighting, no shadows, no other objects.` Then the same head
from directly behind. Shape it in Meshy like a body (a bust with shoulders is fine; the tool trims them).

Put the files in `art/heads/<name>/`: `front.jpg`, `back.jpg` (optional) and `shape.glb` (the Meshy shape run
through `node tools/shrink.mjs in.glb shape.glb 2500`). Then
`python3 -I tools/fit_head.py art/heads/<name> public/assets/characters/fisher.glb public/assets/characters/heads/<name>.glb`
and add the name to `HEAD_FILES` in `src/assets.js`. The tool finds the neck, sizes the head so neck-to-crown is
23 cm (the fisherman's), puts it on the Head bone and paints it. Without `back.jpg` the back of the head is the
front picture with the face filled in by the hair and skin around it: fine from a distance, wrong up close.

Since D-090 the tool also makes the sides and the crown, which both pictures see edge-on: they get views of their
own (a band under the front and back views, so a head's picture is still 1024 wide but taller), painted from
what the two pictures show and, where that is hair, from the hair of the back of the head. Two things in a picture
help it: a plain white background all the way round (white seen through gaps in the hair is taken out, but only
if it is paper white), and no strong light from behind (a lit outline is what gets drawn out over the sides).
Run it again for every head after changing the tool: `for h in art/heads/*/; do python3 -I tools/fit_head.py $h
public/assets/characters/fisher.glb public/assets/characters/heads/$(basename $h).glb; done`.
Check it with `/preview.html?model=lineup&heads=1` (every head, untweaked; add `&only=<name>` for one).

### Jonah and Wren (the base man and the base woman, D-121)

**The twelve pictures are done (Matt, Dec 22).** They are in `art/jonah-and-wren/`: `jonah-body-front.jpg`, `-back`,
`-side`, `jonah-head-front.jpg`, `-back`, `-side`, and the same six for `wren`; all 1728 x 2304 on white. The final
prompts are in the plan doc's Art tab, "Stage 1: Jonah and Wren" (https://claude.ai/artifact/RCQueDbPdZNzDx4Kt5YBgt);
the first drafts that stood here are out of date and gone. The files were read from that tab (its "Hand-off to the
Build chat" has each picture's id) and match it byte for byte.

**Not before build 2 (water) is done** (Matt, Dec 22). Then read the Art tab's "Stage 1" and "Notes for the Build
chat" again, plan the bodies, and ask Matt before spending any Meshy credits, with the total first. What to hold to:

- Use these files, not Gemini's originals: some were cleaned up (the far leg cut out of both body side views, the far
  eyebrow out of both head side views, Wren's eyebrows leveled).
- The side views show the left side. Flip them for the right.
- The head pictures decide the face. Wren's eyebrows differ in her body picture; her eye is blue in her body side view and
  should be grey.
- The body side views have a thin dark outline, about 4 pixels, which the front and back do not: take the paint from just
  inside it. The near arm covers part of the ribs and the hip (that patch comes from the front and the back), and Wren's
  shorts have a faint smudge under her hand.
- One base body each, so the creator needs a wider range of skin colors than it has now (today darker skin comes with the curly
  and braids faces, and a face is shaded about 25% darker or 18% lighter at most). Eyebrows are painted medium brown, to be
  dyed with the hair.
- The game's own jointed hands: the drawn ones are seen from the thumb side and will probably fuse.
- Do not darken their necks: the shadow under the chin is in the pictures already, and `tools/fit_head.py` paints one by itself.
- The underclothes stop at the knee. Someone stripped of their clothes is left in an undershirt and long drawers (the card of
  Dec 20), so the cloth has to be painted down to the ankle.

**Two answers Matt needs when these bodies are planned, for the Art chat** (Dec 22 and 23):

1. How hair, beards, scars and tattoos should be drawn: which views, what size, how they attach to the head. Its stage 3 waits for that.
2. How clothes should be drawn for the new bodies. Armor is the first of it: a leather apron, a diver's padded jacket, a Company
   security vest and a helmet. (The Art chat has nothing else to draw until these two are answered: Dec 23.)

Outfit bodies need a collar that hides the join (turtleneck, high collar, neckerchief) and no hat. When a body
is built, the hole its own head leaves is closed with a collar that runs in to a neck-sized ring, painted with
whatever is just under the chin at the front, so heads with thin necks and no beard still fit.

Women's heads so far (set 'f'): `silver_bun` (grey hair in a bun), `auburn` (red pixie cut, freckles), `braids`
(cornrows, low bun), `grey_beanie` (beanie, grey ponytail), `short_dark` (short dark hair). All have back pictures.
They are fitted against the fisherman like the men's heads (`tools/fit_head.py ... fisher.glb ...`); the whole
woman is scaled down in the game, head included.

Men's heads so far: the fisherman's own (wool cap, beard), `elder` (bald, white mutton-chops), `deckhand` (young,
messy dark hair), `scarred` (shaved head, grey stubble), `ponytail` (grey ponytail, bushy grey beard),
`souwester` (yellow sou'wester, mustache), `curly` (curly black hair, beard). Every head has a back picture (Dec 16).

In the game, each person draws a head from the library and a random mix of six shape tweaks (wide, tall, jaw,
chin, nose, brow), seeded by their number, so the same person always looks the same.

## Weapons and lights (act one; pictures done, nothing built yet)

**The eight pictures are done (Matt, Dec 23)** and are in `art/weapons/`, 2496 x 1664 on white: 21 weapons and lights, and new paint for
the revolver. The prompts, the real sizes (stage 4's list), each picture's id and what to watch for are in the plan doc's Art tab,
"Stage 4: Weapons and gear" and "Notes for the Build chat" (https://claude.ai/artifact/RCQueDbPdZNzDx4Kt5YBgt). Read both before
planning any of them.

| Picture | What is on it | When it is built |
|---|---|---|
| `pry-bar.jpg` | Pry bar, 60 cm | First: the melee weapon for phase 4's builds 3 and 4 |
| `weapons-1-work-tools.jpg` | Gutting knife, boat hook, gaff, saltwheat sickle, shovel | With gear |
| `weapons-2-clubs-and-torch.jpg` | Belaying pin, watch club, pipe, machete, Company baton, torch (drawn unlit) | With gear |
| `weapons-3-guns.jpg` | Break-action shotgun, bolt-action rifle, speargun, flare gun | With gear |
| `weapons-4-more-guns.jpg` | Lever-action rifle, sawn-off shotgun, homemade one-shot gun | With gear |
| `company-pistol.jpg` | Company security pistol | With gear |
| `revolver-paint.jpg` | New paint for the revolver in the game | With gear |
| `rangers-rifle.jpg` | The Rangers' rifle | With quest 6 (phase 6) |

- **Not out of turn, and ask Matt before spending any Meshy credits,** with the total first.
- The pry bar takes one hand, so a light fits in the other. The drifter carries one.
- Who carries each gun, and what it fires, is in the plan doc: Game needs, "Act one guns", and the Story lock, "Lore: law, fences and
  gear". The sawn-off and the homemade gun fire the shotgun's shells, and the lever-action the revolver's .38 rounds.
- Use these files, not Gemini's originals: some were cleaned up.
- Everything on a sheet is drawn the same height or length, so go by the size list. Most handles and barrels are drawn too thick: the
  notes give the thickness to build (the pry bar 2.5 cm, tool shafts 3 cm, pipe, baton and club grip 3.5 cm).
- The revolver only gets new paint. Its shape stays, and the cylinder must still turn and swing out.
- Look in the Quaternius gun pack for a close shape before building a gun from scratch. The pack is not in the repo (ASSETS.md): ask
  Matt to attach `Gunpack.zip` again.
- Leave room for attachments on every gun, for phase 7: mark the muzzle, the top for a sight, and the stock or grip.
- The brass discs on the baton, the pistol and the Rangers' rifle are blank. The GGG mark goes on in the game.

## Small items (act one; pictures done, nothing built yet)

**The three sheets are done (Matt, Dec 23)** and are in `art/items/`, 18 items on white. The real sizes, the prompts, each picture's id and what to watch
for are in the plan doc's Art tab, "Stage 4: Weapons and gear" and "Notes for the Build chat". Read both before making any of them.

| Item | Picture | Real size | Made in |
|---|---|---|---|
| Molotov | `items-1-tools.jpg` | 28 cm to the rim | Builds 3 and 4 |
| Rolled bandage | `items-1-tools.jpg` | 7 cm | Builds 3 and 4 |
| Lamp oil can | `items-1-tools.jpg` | 22 cm | Build 5 |
| Saltwheat loaf, fresh fish, salted fish, smoked fish, eel pie, saltwheat beer | `items-2-food-and-drink.jpg` | 22 cm across, 35, 30, 20 (a pair), 16 across, 28 | Build 6, for Amos and Lottie |
| Lockpicks in a leather roll, padlock | `items-1-tools.jpg` | 16 cm (each pick 8), 9 cm | Build 7 |
| Jar of Bile | `items-1-tools.jpg` | 12 cm | Build 8, with the rest of the player's condition |
| .38 box, shotgun shells, rifle rounds, Company tin, flares, spears | `items-3-ammunition.jpg` | 13 cm wide, 7 each, 8 each, 10 wide, 9 each, 80 | With the guns, when gear is built |

- **Not out of turn.** Most are simple enough to build in code. Ask Matt before spending any Meshy credits, with the total first.
- Everything on a sheet is drawn about the same size: go by the sizes above.
- **Use what the game has.** The molotov and the beer are the game's own bottle (green, half full; brown, corked). The oil can is the lantern's green. The
  .38 box is `ammoBox` in `src/area.js` with new paint. The spears are the speargun's spear three times, side by side. Beer at Lottie's bar can go
  in the mugs there are, and the pie's tin can stay behind as an empty dish.
- **Change from the pictures:** a shorter rag on the molotov; no stitched band on the bandage (a plain roll with its pin); the ear of saltwheat flat
  against the beer bottle; the brass disc set flat into the lid of the Company tin, with the GGG mark on it, so that nobody takes it for a Betty.
- **Separate pieces:** the padlock's loop, so it can open, and each lockpick, so one can be held and broken.
- The food is drawn fresh: darken its colors when it spoils (build 8). The Company tin without its two rounds is the sealed one beside Weir's pistol in quest 6.
- **How many rounds each gives** is not what is drawn. Matt asked for the build chat's numbers (Dec 23). Proposed, for him to change: the .38 box 6 (12
  today), shells 4, rifle rounds 5, the Company tin 8, flares 2, spears 3, which can be pulled out and used again.

## Variety (hair colours and add-ons)

Each person's look (D-043) can dye the hair (`HAIR_COLOURS` in `src/people.js`; the mask is read from the head's
own picture, so a new head needs nothing extra, but bald, hatted or red-haired heads should stay out of `DYEABLE`
in `src/assets.js`) and add caps, headscarves, glasses, eyepatches, scarves and packs, built in code and fitted to
the head and outfit. A new add-on: a builder in `makeAddon` using the shared shapes there (never a shape per
person), and a chance in `lookFor`.

## Buildings and props

Built in code in `src/models/` from the Gemini picture, textured with Gemini textures in
`public/assets/textures/`. Preview with `/preview.html?model=<name>`. Textures repeat by real size (`tile`
in `box()`), so planks are the same width on every wall.

| Model | Code | Picture | Notes |
|---|---|---|---|
| Pub (outside) | `pub.js` | (the second pub picture) | cream siding, sage trim, porch |
| General store | `store.js` | `art/buildings/store.jpg` | gable to the street, striped awning (painted in code), shop window with goods painted in |
| Company house | `house.js` | `art/buildings/company_house.jpg` | `makeHouse(variant)`: odd variants mirror the door and chimney, boarded windows vary |
| Visitor center | `visitor.js` | `art/buildings/visitor_center.jpg` | sash windows are one painted texture each, not frames |
| Tidal plant | `tidal.js` | `art/buildings/tidal_plant.jpg` | turbines on the -x side, which goes over the water |

| Rowboat, work boat | `boats.js` | `art/buildings/rowboat.jpg`, `work_boat.jpg` | origin at the waterline; merged per boat with `bake()` because they bob. Preview: `?model=boats` |
| Outdoor bench | `furniture.js` (`makeParkBench`) | `art/buildings/bench.jpg` | two seats at x = +-0.45 |
| Pub furniture and tableware | `furniture.js` | `art/interiors/*.jpg` | table, chair, stool, bench, bar, shelves, fireplace, bed, drawers, nightstand, chest, washstand, barrel, hanging lantern; `tableware(kind)` for loose mugs, bowls, plates, bottles, jugs, lanterns, candles. Preview: `?model=furniture` |

Roofs: `gable()` lays overlapping shingle rows by default (`flat: true` for a plain slab); single slopes such as
porch roofs use `shingledSlab()` in place of a box.

All of them take their materials from `src/models/materials.js`, one per surface for the whole town, so the town
merges every wall of a kind into one draw (`bake()`). A new building should do the same rather than make its own
materials.

**Statues and other figures** are too organic to build from boxes: Gemini picture, then Meshy, then
`node tools/shrink.mjs shape.glb small.glb 9000` and `python3 -I tools/fit_statue.py <dir> small.glb <height> out.glb`.
The tool paints the front from the picture, the back from a blurred copy, and the plinth top from where the
picture shows it.

**The town's ground** is painted, not placed: `src/areas/town.js` paints where the cobbles, dirt, paving, wet
ground and beach go (and which spots stay flat, which get no small details, and where the ground is shaded) with
a `GroundPainter`, and `buildGround()` turns that into one surface. To add a path, paint it there; don't lay a
textured box on the grass. A new ground texture means a new layer in `src/ground.js` (the blend maps have room
for one more).

**Textures** go through `python3 -I tools/seamless.py in.jpg out.jpg 1024 [band] [axes]` before they ship: it
cross-fades the edges so the repeat has no seam, and shrinks to 1024 px. Use `none` for textures with a regular
pattern (the checker paving, the riveted steel), whose own edges already match, and `x` for the quay stone, which
only repeats sideways.

## No flat surfaces (D-034)

Every surface bigger than a hand gets a texture. For trim, frames, beams, posts and rails use `M.drift()`,
`M.bleached()` or `M.cream()` (trim wood), `M.greenPaint()` / `M.greenPaintDark()` (painted boards) and `M.slab()` /
`M.stone()` (concrete). They carry a grain, so a plain `box(w, h, d, M.drift())` comes out textured with the grain
along the long side; no `tile` needed. Doors and railings: `makeDoor()` and `makeRailing()` in `src/models/door.js`.

## Signs, posters and wear marks (D-035)

Pictures on a plain background (white, or solid magenta for soft marks) go in `art/signs/`, `art/decals/` or
`art/interiors/`; `python3 -I tools/cutout.py` cuts them out and packs `public/assets/textures/signs.png` and
`decals.png`, with their rectangles in `src/models/atlas.json`. White is found by flooding in from the edges, so cream
paint inside a sign survives; magenta is unmixed, and soft edges take the colour of the solid paint beside them.
Builders in `src/models/signs.js`: `picture()`, `makeBracketSign()`, `makeBeamSign()`, `makePostBanner()`,
`makePoster()`, `makeRug()`, `wearMark()` and `wallGrime()` (grime, or salt, along the bottom of a building, moss on
its back). Keep posters off walls of the same colour: a sage banner on a sage wall disappears.

## Women's outfit lineup (D-039)

Same house style paragraph, then: "A row of six separate women's outfits on invisible mannequins, no heads, no hands,
all at the same scale, with a woman's build: narrower shoulders, a defined waist, fitted clothes." List the outfits,
then: "Trousers on every outfit, no skirts or long coats. Arms held slightly away from the body, nothing hanging from
belts or hands. Straight front view, standing upright, plain white background, soft even lighting, no shadows."
The back picture is the same prompt with "Straight back view, the same six outfits in the same order, seen from
directly behind". Run the front through Meshy as one shape; `tools/split_lineup.py` cuts both.

## Money: the Betty (D-073)

Goodhaven's money is the Betty, an old Greater Good Growers loyalty token (docs/STORY.md, Money). Matt's two
pictures are the reference for anything that shows one: `art/money/betty-front.jpg` and `art/money/betty-back.jpg`
(2048 x 2048, white background).

- **Shape:** a worn brass coin with twelve sides, a raised rim, dents and nicks, and green tarnish that gathers at
  the rim and in the low parts.
- **Front:** Bountiful Betty in a straw hat and apron, waving, with a basket of vegetables on her arm. "GREATER GOOD
  GROWERS" runs round the top, a ribbon at the bottom reads "BOUNTIFUL BETTY", and a sprig of wheat stands on
  each side. Betty and her vegetables are in colour; the rest is brass.
- **Back:** a set of balance scales, the same words round the top, the wheat sprigs, and a ribbon reading "LOYALTY
  TOKEN" over "FOR THE GREATER GOOD". All brass.
- **Not used in the game yet.** The pack shows the number of Betties in words. The pictures are ready for a pack
  icon, a coin on a counter, or a pay screen (cut out of the white background first, as `tools/cutout.py` does
  for signs).


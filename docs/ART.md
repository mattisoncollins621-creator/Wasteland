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

**They are built (Dec 24, D-130):** `tools/people/README.md` says how a picture becomes a body, a garment or a haircut, and what to do for a new one. What follows was written before that, and was held to.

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

### How to draw hair, beards, scars, tattoos and clothes for Jonah and Wren (the build chat's answers, Dec 23)

Matt's card, Dec 23: answered "now, on paper", and checked the same day on a test set of six pictures, then on the first six clothes. Nothing is built for it before the bodies are. The same text is in the plan doc's Phase 4 tab, for the Art chat. Every finished picture is listed under "The pictures so far", with what to know before planning the creator.

#### The test set passed (Dec 23)

Six pictures by the Art chat, in `art/jonah-and-wren/`, each a finished picture with only the new piece added (all 1728 x 2304; the files match the plan doc's byte for byte):

| Picture | Compare it with | What lifts off (parts, share of the picture) |
| --- | --- | --- |
| `hair-cropped-front.jpg` | `jonah-head-front.jpg` | 1 part, 6.4% |
| `hair-cropped-back.jpg` | `jonah-head-back.jpg` | 1 part, 20.8% |
| `hair-cropped-side.jpg` | `jonah-head-side.jpg` | 1 part, 14.7% |
| `apron-front.jpg` | `jonah-body-front.jpg` | 1 part, 8.0% |
| `apron-back.jpg` | `jonah-body-back.jpg` | 2 parts (straps and belt, the piece between the legs), 2.4% |
| `apron-side.jpg` | `jonah-body-side.jpg` | 2 parts (his arm crosses the belt), 2.4% |

The Art chat can draw the rest. Neither piece needs redrawing. The rules below already hold the changes.

1. **Both pieces lift off cleanly in all three views.** Outside them no pixel differs by more than 10 levels of 255, and they still come off whole when only differences above 30 count. The parts the arm hides are in the front and back views.
2. **The three views agree well enough to build from.** The hair's outline matches to 11 pixels (0.2 cm) between front and back; its top, fringe, sideburns and neck edge sit within 17 pixels (0.3 cm) of the same heights. Wrapped round a rough stand-in head, the front and side hairlines met at the temples and it looked right from odd angles. The apron's bib, straps, belt and hem line up. One part does not: from the side its lower half is drawn about 8 cm deep, so its back edge would run 2 to 3 cm into the thighs. **When it is built, take its width from the front view and stop its edge at the thigh.**
3. **The hair is thick enough, and the apron is close enough.** The hair stands 0.4 to 0.5 cm off the scalp for the most part (0.8 at most), and thins to nothing at the neck and sideburns: cut away the scalp under it, so that skin never shows through. That is as thin as a style should go. The apron stands 2 cm off at the chest and waist and 4.6 cm at the hem. **Bring the hem in to 2.**
4. **One apron fits both of them.** Laid over Wren's pictures, the shoulders, belt and hem land at the right heights. It is taken in about a tenth at the waist and let out about a tenth at the hips.
5. **The changed rules** are about how clearly a piece stands out, the light, the thickness of hair, one-sided haircuts, stubble and face scars, and how clothes look from the side.

Also for the build: the side of the hair is about a quarter darker in the front view than in the side view (72 against 93), so even that out where the two meet. Its brown is the eyebrows' own. The apron has a thin dark outline painted on its edges.

This proves the pictures, not the finished pieces. Those can only be tried once the new bodies are built.

#### The sweater and the trousers passed (Dec 23)

The navy sweater and the brown canvas trousers with their boots, front, back and left side, checked against the finished body pictures. **The Art chat can draw the rest, all 18 pictures, without another stop.** Neither piece needs redrawing. The rules under "Clothes" below already hold the changes.

1. **Both pieces lift off cleanly in all three views.** Each comes off as one part in every view, and still does when only differences above 30 levels count. Outside them no pixel differs by more than 10. The only holes are a few specks along the hem of the shorts underneath, 41 pixels at most, and the game fills those. From the side his hand leaves a hand-shaped gap in the sweater's hem and the trousers' hip. The game paints it over with the cloth around it.
2. **The three views agree well enough to build the sleeves and the legs.** His arm's pose doesn't matter, because a sleeve is the arm's own shape made thicker. Measured along the arm, the cuff ends 21 to 22 cm from the fingertips from the front and the back, and his hand starts at the same place from the side. The sleeve stands 1 to 1.5 cm off the arm all the way round. Front and back agree to 0.9 cm in width everywhere above the boots, and the waistband and the sweater's hem to 3 pixels in height. The soles sit 1 cm below his bare feet in all three. Three small spots don't agree, and the build mends them:
   - The collar sits 2.5 cm higher at the throat from the side (row 499) than from the front (row 527). **Go by the front.**
   - From the side the cuff is drawn 2 to 3 cm longer, with his bare hand laid over it. **Go by the front and back.**
   - The trousers end 1 to 2 cm lower from the back and the side (rows 2043 and 2047 to 2054) than from the front (row 2031). **Go by the side.**
3. **The cloth is the right distance off for a top over trousers, except at the hem. Armor needs more room than it had.** At the waistband the sweater clears the trousers by up to 1.3 cm. Over its last 10 cm it is only 0 to 0.7 cm outside them, and at the very hem it lies flush. **Hide the trousers under a top, and let its hem out to half a cm outside them.** The sweater stands 1 cm off the body at the chest, belly and back, and up to 2.5 cm at the sides of the waist. Armor at 2 cm would touch it, and the finished apron does at the chest (0.9 to 1.2 cm off). **Push any armor out until it is 1 cm outside whatever is worn under it.** The rule for new armor is now 2.5 to 3 cm.
4. **The changed rules** are about the hem of a top, the cuff in the side view, how loose cloth can be, the hips of trousers, the soles, rolled sleeves, very dark cloth and armor. The coat and the wool trousers have a table of their own.
5. **Yes, a face with a set look can take the creator's skin shades,** so Verna can match the player. How to draw her is under "Verna, and anyone else whose skin follows the player's".

Both fit Wren the way the apron did: about a tenth narrower from the shoulders to the waist, a tenth wider at the hips, and the same length in the arms and legs.

#### The other 18 clothes, the vest, the helmet and the diver's jacket passed too (Dec 23)

27 pictures, checked the same way. **Nothing needs redrawing.** The Art chat's own measurements are in the Art tab under its three hand-offs, and they held up.

- **Lift-off:** every piece comes off whole in every view. The shirt is two parts from the side, because his bare arm crosses it. A few small specks lie between his fingers or on his throat: keep parts of 400 pixels and more, and add the coat's and the
  diver's jacket's bits of hem between the fingers by hand (258 and 53 pixels). The scuffs of bare gray metal on the vest look like the undershirt, so fill holes under 3,000 pixels.
- **The views agree** to 1.5 cm at the collar and 1 cm everywhere else. The coat's, the shirt's and the jacket's collars match at the throat, unlike the sweater's. The boot tops (rows 1758 and 1759) and the turn-ups (1972 to 1974) are level all round.
  The cuffs come out 2 to 3 cm longer from the side again, on every sleeve: **go by the front and back** (21 to 22 cm from the fingertips).
- **Any top over any trousers:** 16 pairs measured from the waistband to the hem. The coat and the shirt clear all four. The sweater lets the patched trousers through by 0.5 cm at the waistband and the wool and the denim by 0.3 cm, and the jacket the patched
  ones by 0.2 cm. The build's rule covers it: hide the trousers under the top, and let its hem out to half a centimeter outside them.
- **Armor over any top:** the vest clears the sweater by 1 cm and the coat, shirt and jacket by 0.2 to 0.4 cm at the back of the waist, where they stand 2.5 cm off. The diver's jacket clears them by 0.3 cm or more. **Still push armor out to 1 cm outside what is under it.**
- **Soles** are 1 to 1.3 cm below his bare feet on all four pairs, so take 1.1 cm for all of them.
- **The helmet** stands 2 to 2.6 cm off the scalp. All six of Jonah's haircuts fit under the shell, so only the hair above the rim has to be hidden: what hangs below it (the shaggy hair, the bob, the tail) can stay. Not measured on Wren's three. Hide the strap
  under a big beard.

**What is used when (the Art chat and D-126):** the build starts with two of each, the sweater, the coat, the canvas trousers and the wool trousers (12 pictures). The other four pieces go in once the bodies work. The apron, the vest, the helmet and the
diver's jacket wait for the gear build.

**One rule for hair, beards, face scars and clothes: draw the new piece on the finished picture of Jonah or Wren, and change nothing else.** Attach the finished picture, ask for the same picture with only the new piece added, and keep the size at 1728 x 2304. The game then compares the two pictures, takes what is new, and knows where it sits. The Art chat lays only the new piece onto the finished picture, as it did for the test set, so nothing outside the piece changes at all.

**The new piece has to stand out from what is behind it.** Everywhere along its edge it is at least 30 levels out of 255 lighter or darker than the skin, the gray underclothes and the white background. So no white cloth, and no faint paint.

**The three views have to match.** The same marks (top, fringe, sideburns, collar at the throat, belt, hem, boot tops) sit at the same heights, within 15 pixels in a head picture and 10 in a body picture. The light is the same too.

**Sizes to go by.** In a head picture 1 cm is about 52 pixels. In a body picture it is about 11.

#### Hair

- **Views:** front, back and left side, on the bald head pictures. Three pictures for each style. The game flips the left side for the right, so a style whose two sides differ needs a fourth picture, of the right side. A fringe that only sweeps to one side doesn't.
- **How it attaches:** as a separate piece on the head, so any hair goes with any beard. The game hides it under a hat.
- **Color:** the same medium brown as the eyebrows, with soft light and dark only. The game dyes it. No gray streaks, no colored shine.
- **Shape:** a few solid, chunky clumps with a closed edge, at the back of the head too. No loose strands, no gaps that show white, and no dark outline.
- **Thickness:** half a centimeter to 3 cm off the scalp, thinning to nothing only at the neck and the sideburns. A bun can stand 4 cm. Say in the first side prompt that the hair stands off the scalp at the crown and the back, and that the fringe lies flat against the forehead.
- **Length:** nothing below the jaw. Longer hair is tied up, or in a short tail that ends above the base of the neck.
- **Face and ears:** the eyes and eyebrows stay clear. An ear is fully showing or fully covered. Sideburns end at the middle of the ear.
- **Which head:** a style both can wear is drawn once, on either of them.
- **Not needed:** bald and shaved. The game paints those.

#### Beards (Jonah)

- **Views:** front and left side, on the bald head pictures. No back.
- **How it attaches:** as a separate piece on the face that moves with the jaw.
- **Color and shape:** as for hair. The lips stay clear, because mouths will move later.
- **Size:** at most 3 cm below the chin. The top ends at the middle of the ear, where sideburns end.
- **Stubble** is drawn the same way, as flat paint. Make it clearly darker than the skin, or it can't be lifted off. The game can fade it.

#### Scars

- **On the face:** one scar for each picture, on Jonah's front head picture. One that runs onto the cheek or temple needs the left side too. The game can move it to Wren and flip it to the other side. Draw it stronger than it should look, clearly lighter or darker than the skin. The game can soften it.
- **On the arms and hands:** flat, straight on, by themselves, six on a wide sheet (2496 x 1664), on one flat mid-gray background. Draw them only in grays: lighter than the background where the scar is paler than skin, darker where it is darker. That way they work on every skin color.
- **How they attach:** painted onto the skin. They have no thickness.

#### Tattoos

- **Views:** flat, straight on, by themselves, six on a wide sheet, on plain white. No skin and no arm in the picture.
- **Color:** one faded blue-black ink, with bold lines. The white drops away and the ink darkens whatever skin is under it.
- **How they attach:** painted onto the skin, like the scars.
- **Sizes, at most:** forearm 14 x 7 cm, back of the hand 6 x 6, upper arm 12 x 8, side of the neck 6 x 5, calf 18 x 8. A band round an arm is a straight strip 28 x 3 cm whose two ends match.
- **No letters or numbers.** The game flips them for the other arm.
- **Forearms and hands first.** Those are the ones a player sees all the time. Leave out the chest and back, which clothes cover.

#### Clothes

- **Views:** front, back and left side, on the finished body pictures, one piece of clothing for each set of three. The arm stays where it is in the side view. **Draw the whole cuff there, with the hand coming out of it:** lay the bare hand back only below the end of the sleeve.
- **How they attach:** each piece is its own shape on the shared body, and the game hides the skin under it. The head and body are one piece now, so a collar no longer has to hide a join: open necks and rolled sleeves are fine.
- **Draw them on Jonah first.** The game fits them to Wren. Don't draw a set for her unless a build chat asks for one.
- **Tops** reach the hip and cover the waistband. The hem is level all round and closed, 12 to 16 cm below the top of the waistband (rows 1216 to 1260), so it stays clear of the crotch when he sits or climbs. **From the waistband down a top stands 1.5 to 2 cm off the body,** so that it goes over any trousers.
- **Bottoms** sit at the waist with a plain flat waistband at the height of the first pair (row 1082), and their boots are part of them. **From the waistband to 15 cm below it they stand at most 1 cm off:** no belt, buckle or bulging pocket there. **Every sole is as thick as the first pair's,** 1 cm below his bare feet, so all boots lift him by the same amount. Then any top goes with any bottom.
- **Close to the body.** Shirts, sleeves and trousers stand half a centimeter to 1.5 cm off it. Loose cloth can reach 2.5 cm at the knees, the calves and the sides of the waist, and no more. Nothing hanging, swinging or see-through: no tools, rope or loose ends, and straps lie flat. A thin dark outline like the apron's is fine.
- **Hands stay bare.** Long sleeves end at the wrist. Rolled ones end about 3 cm above the bend of the elbow, with the roll at most 2 cm off the arm, so the elbow can bend. A turned-up trouser end is at most 2.5 cm off the leg.
- **Color:** one main color for the cloth. Not the gray of the underclothes and not the tan of the skin, or the game can't tell where the piece ends. Dark cloth is fine, but never pure black: its light and dark facets have to show by lamplight. Boots are at least 20 levels lighter or darker than the trousers, as in the first pair.
- **Armor is worn over clothes,** so draw it 2.5 to 3 cm off the body all the way down, the hem included (it was 2 before the sweater was measured). From the side, a piece that hangs in front of the legs shows about 3 cm of its own side and no more, so that its back edge doesn't run into the thigh.

| Armor | How to draw it |
| --- | --- |
| Leather apron | Done Dec 23. On the body. From the chest to just above the knee, flat, narrow enough that the outsides of the thighs show. Straps flat against the back, with no hanging ends |
| Diver's padded jacket | On the body, as a top. Hip length, sleeves to the wrist, padding in a few big blocks. No hoses, rope or buckles hanging |
| Company vest | On the body. No sleeves, ends at the waist, wide armholes so the arms can lift. A blank brass disc for the Company's mark |
| Company helmet | On the bald head pictures, front, back and left side. About 2 cm off the scalp to leave room for hair, at most 3.5 cm above the crown. Face and eyes clear, chin strap flat |

| The next two pieces | How to draw them |
| --- | --- |
| Work coat, rust brown canvas (`top-coat-...`) | A top like any other: over the undershirt, never over the sweater. Buttoned all the way up, so no undershirt shows, with one row of flat, dark, painted buttons. 1 to 1.5 cm off the chest, back and arms, 1.5 to 2 cm from the waistband down. Hem level and closed, with no split and no flap. The collar is folded flat on the shoulders. At the nape it is no higher than the sweater's (level with his chin), and at the throat it ends at least 5 cm below the chin, so the longest hair and the big beard clear it. Pockets are flat patches, whole in the front view, and not behind his hand in the side view. Keep the brown dark: about RGB 110, 55, 35, and never lighter than 130, 70, 45 at the collar and cuffs. His skin in shade there is about 157, 98, 79 |
| Wool trousers, near black, in sea boots (`trousers-wool-...`) | Wool about RGB 55, 55, 60, with facets between about 35 and 85. Boots at least 20 levels lighter than the wool, for example a dark olive gray, with no shine. The boot tops are level, at the same height in all three views, about 5 cm below the kneecap (row 1760), so the knee can bend. The boot stands 1.5 to 2 cm off the leg, outside the cloth. The cloth goes straight in: it puffs out at most 2.5 cm just above, and never folds down over the edge. No straps, buckles or turned-down tops. Folds at the ankle are paint. The soles are like the first pair's |

**The rest of the starter clothes need no more stops (Dec 23).** They come before the Company's vest and helmet, because the new Jonah and Wren can't go into the game without them. Matt picked four tops and four pairs of trousers with their boots, 24 pictures, all drawn on Jonah. **All 24 are drawn and checked (Dec 23), and so are the vest, the helmet and the diver's jacket.** The build starts with two of each, the sweater, the coat, the canvas trousers and the wool trousers (D-126). The dark red shirt with rolled sleeves, the dark green oiled jacket, the dark blue denim turned up over leather boots, and the olive patched trousers go in once the bodies work.

#### Verna, and anyone else whose skin follows the player's

**Yes: a face with a set look can take the creator's skin shades.** Tried on the finished pictures (Dec 23): Wren's bald head, Jonah with the short beard, and Jonah with the braids, each in five shades from pale to very dark. Only the skin is recolored, and its painted light and shadow stay. The eyes stayed clean in every shade. It works because the finished pictures are painted in one light skin color, and a light color can be made any other. The hands take the same shade, as they do now (`skinMaterial` in `src/assets.js`).

One thing went wrong: in the dark shades, brown hair came out blotched, because its lighter facets are the same color as shaded skin. The game can't find the edge of the hair by color. It has to know it from a picture without the hair. (The eyebrows had the same trouble at their edges. They are small, so the build marks them by hand on Jonah, Wren and Verna.) So for Verna:

- **Draw her bald first:** front, back and left side, with her own face and eyebrows. Then draw the same three pictures with her hair added and nothing else changed, as for the player's haircuts. That is six pictures for her instead of three.
- **Give her Wren's skin color exactly,** whatever the player will pick: cheeks about RGB 239, 183, 153, forehead about 248, 203, 172. Attach `wren-head-front.jpg` for it.
- **Wrinkles are lighter and darker skin only.** No blush, freckles, age spots or red nose, and the lips only a little darker than the skin.
- **Her hair is a cool, dark gray-brown** with the gray in it, and the wooden pin is darker than her skin. The hair isn't dyed or shaded by the game.
- **No flour on her face or arms in the pictures.** White paint on skin would take the shade too. The game can dust it on afterwards.

The same goes for the found parent and any other blood relative of the player's who should match. Not built yet: today's shades (`skinShade`) darken or lighten a head's whole picture, eyes and hair too. The new creator's shades, for the skin alone and in a wider range, come with the new Jonah and Wren, and Verna's face uses them in phase 5.

#### The pictures so far (96, all in `art/jonah-and-wren/`)

Read from the Art tab on Dec 23, and every file matches the plan doc's byte for byte. Heads and bodies are 1728 x 2304, sheets 2496 x 1664. "f, b, s" means the names end in `-front.jpg`, `-back.jpg` and `-side.jpg`. All the hair, beards and face scars lift off cleanly too: outside a piece no pixel differs by more than 10 levels.

| Pictures | What they are | Compare with |
| --- | --- | --- |
| `jonah-body-`, `jonah-head-`, `wren-body-`, `wren-head-` (f, b, s) | The two finished people | |
| `hair-cropped-` (f, b, s) | Short crop | `jonah-head-` |
| `hair-combed-` (f, b, s) and `hair-combed-right.jpg` | Combed to one side | `jonah-head-`; the right one with `jonah-head-side.jpg` flipped |
| `hair-slick-` (f, b, s) | Slicked back | `jonah-head-` |
| `hair-curls-` (f, b, s) | Short curls | `jonah-head-` |
| `hair-braids-` (f, b, s) | Braided rows | `jonah-head-` |
| `hair-shaggy-` (f, b, s) | Shaggy to the jaw | `jonah-head-` |
| `hair-bob-` (f, b, s) | Straight bob | `wren-head-` |
| `hair-tail-` (f, b, s) | Short tail | `wren-head-` |
| `hair-bun-` (f, b, s) | Low bun | `wren-head-` |
| `beard-stubble-`, `beard-short-`, `beard-big-`, `beard-mustache-` (f, s) | Beards | `jonah-head-` |
| `scar-cheek-`, `scar-jaw-` (f, s); `scar-eyebrow-front.jpg`, `scar-lip-front.jpg` | Face scars (the jaw's is a burn) | `jonah-head-` |
| `scars-arms.jpg` | Six arm scars on gray: a long cut, a burn, a bite, a rope burn, a stitched cut, claw marks | |
| `tattoos-1-harbor.jpg` | Anchor, eel, rope knot, compass, crossed oars, wave band | |
| `tattoos-2-marsh.jpg` | Heron, crab, moth, cattails, snake, fish bones | |
| `tattoos-3-home.jpg` | Lantern, saltwheat, candle, swallow, open hand, wreath | |
| `tattoos-4-bands.jpg` | Three armbands and three patterns | |
| `marks-hooks.jpg` | The law's two marks on gray: the exile's hook (back of the hand), the thief's small hook (wrist) | |
| `apron-` (f, b, s) | Leather apron, armor | `jonah-body-` |
| `top-sweater-` (f, b, s) | Navy sweater | `jonah-body-` |
| `top-coat-` (f, b, s) | Rust brown work coat | `jonah-body-` |
| `top-shirt-` (f, b, s) | Dark red work shirt, sleeves rolled to above the elbow | `jonah-body-` |
| `top-jacket-` (f, b, s) | Dark green oiled jacket, short | `jonah-body-` |
| `trousers-canvas-` (f, b, s) | Brown canvas trousers over laced boots | `jonah-body-` |
| `trousers-wool-` (f, b, s) | Near-black wool trousers in tall sea boots | `jonah-body-` |
| `trousers-denim-` (f, b, s) | Dark blue denim turned up over brown leather boots | `jonah-body-` |
| `trousers-patched-` (f, b, s) | Olive trousers with knee patches over dark laced boots | `jonah-body-` |
| `armor-vest-` (f, b, s) | Company security vest (gear build) | `jonah-body-` |
| `armor-helmet-` (f, b, s) | Company security helmet (gear build) | `jonah-head-` |
| `armor-diver-` (f, b, s) | Diver's padded jacket (gear build) | `jonah-body-` |

**Before planning the creator (the Art chat's notes, Dec 23):**

- **Use these copies, not the originals** from Gemini or Meshy. Many were mended by hand.
- **Gray sheets** (`scars-arms`, `marks-hooks`): the background is gray 128. Lighter means paler than the skin, darker means darker.
- **Things that go round an arm** (the wave band, the three armbands, the rope burn) are straight strips whose two ends match. The bands start 100 pixels from the left edge and are 2296 pixels long.
- **Tattoo ink** is one color everywhere, about RGB 40, 54, 74, and the solid parts have no specks.
- **Everything on a sheet is drawn about the same size.** Go by the sizes under "Tattoos" and "Scars".
- **The law's marks are never offered in the creator.** They show on top of any tattoo or scar on the same spot. No tattoo or scar the player can pick looks like a hook.
- **Stubble is flat paint.** The other three beards stand off the face. The lips are clear in all four.
- **The bob hangs 2 to 3 cm off her neck.** The bob, the bun and the shaggy hair cover the ears, so hide the ears under them.
- **Hair next to skin is found by the lift-off, never by color** (see Verna, above).

**What the pieces will cost.** Short hair, stubble, beards, scars, tattoos and the leather apron should need no Meshy credits. Buns, braids and most clothes probably will. Matt gets the total before any are spent.

How the build chat means to use them (the lifting off is proven, the making is not): the new picture less the finished one gives the piece's outline and
its paint. A close piece is made in code by pushing the skin's own surface out to the drawn outline; a bulky one is shaped in Meshy with its wearer and
the wearer cut away. Hair is dyed by `hairMaterial` (`src/people.js`), which keeps light and dark between 0.45 and 1.5 of the mean. A beard takes
its movement from the nearest points of the face.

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

#### The first of the townsfolk (59 pictures, `art/people/`; in the game since Dec 27, D-147)

The eight named people, from the Art tab, stage 5. Each file matches the plan doc's byte for byte. What the pictures needed, for the next ones:

- **A face is two pictures** (front and left side) over the body's own bald head. The end of an eyebrow lay in another place from the side than from in front and came out twice, so eyebrows are taken from the front picture alone.
- **A vest over a shirt:** the armhole lies in another place in each view. The sleeve and the vest are now told apart by which bone moves them.
- **A coat** is drawn standing. Its skirt is made as a closed shape down to the drawn hem and goes with both thighs; a long open coat (Amos) hangs down each leg.
- **An open collar** (Eli) showed where the head's neck is let into the body's. It is drawn in round the neck, 2 cm. A shirt or a scarf at the throat needs nothing.
- **A sash or anything that crosses the body** needs its right side drawn too (`-right.jpg`), as the sisters' is.

#### Armor, hats and gloves (in the game since Dec 27, D-148; `tools/people/gear.py`)

- **The vest and the diver's jacket** go 9 mm outside every top there is, so one shape fits over any of them and over the undershirt. The vest's side picture is not used: its arm hides the plates.
- **The apron** is a panel from bib to hem that moves as whatever is behind it does, stretched between the two legs; its straps and belt are paint on each top. One picture from the front was enough for the panel.
- **The helmet** is made from its three pictures' outlines. The strap in the picture must hang clear of the jaw, or the shell's edge cannot be told from it.
- **The Company's mark** (`art/weapons/company-mark-new.png`) is laid on the brass discs of the vest and the helmet: the discs were drawn blank.
- **Gloves** need the flat sheet, both sides of both, over the jointed hand's own outline; nothing else gives the fingers seams that meet. What is drawn runs on past the outline in the game's copy, or a white line shows down each finger.
- **A cuff over a bare forearm** shows only with short sleeves; under a long one it is hidden.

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
| `weapons-4-more-guns.jpg` | Lever-action rifle, sawed-off shotgun, homemade one-shot gun | With gear |
| `company-pistol.jpg` | Company security pistol | With gear |
| `revolver-paint.jpg` | New paint for the revolver in the game | With gear |
| `rangers-rifle.jpg` | The Rangers' rifle | With quest 6 (phase 6) |

- **Not out of turn, and ask Matt before spending any Meshy credits,** with the total first.
- The pry bar takes one hand, so a light fits in the other. The drifter carries one.
- The machete is in the game (D-137), cut from sheet 2 by `tools/make_machete.py`: 65 cm, one hand.
- Who carries each gun, and what it fires, is in the plan doc: Game needs, "Act one guns", and the Story lock, "Lore: law, fences and
  gear". The sawed-off and the homemade gun fire the shotgun's shells, and the lever-action the revolver's .38 rounds.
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
| Lockpicks in a leather roll, padlock | `items-1-tools.jpg` | 16 cm (each pick 8), 9 cm | Build 7, done in code (D-158; each pick 10 cm, so that the hands clear the lock) |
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
- **How many rounds each gives (Matt's card, Dec 23):** the .38 box 6 (12 today: it changes when the guns are built), shells 4, rifle rounds 5, the Company
  tin 8, flares 2, spears 3, which can be pulled out and used again.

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


# Assets and libraries

Every third-party thing in the game, where it came from, and whether its license allows a commercial
release on Steam. **Nothing goes into the repository without a row here.**

The repository is public, so anything committed can be downloaded by anyone. Only assets whose license
allows redistribution of the files themselves (CC0, MIT and similar) may be committed.

## Code libraries (shipped in the build)

| Library | Version | Use | License | Steam |
| --- | --- | --- | --- | --- |
| [three.js](https://github.com/mrdoob/three.js) | 0.187.0 | 3D engine, WebGL renderer | MIT | Allowed. Keep the license text in the build |
| [Rapier](https://github.com/dimforge/rapier.js) (`@dimforge/rapier3d-compat`) | 0.21.0 | Physics and character controller | Apache-2.0 | Allowed. Keep the license text in the build |
| [recast-navigation-js](https://github.com/isaac-mason/recast-navigation-js) | 0.44.0 | Navigation mesh, pathfinding, crowd | MIT (wraps Recast/Detour, zlib) | Allowed. Keep the license text in the build |

None of these is copyleft, so none conflicts with the Steamworks SDK.

meshoptimizer (MIT) ships with the game since 2026-12-15: it makes the simpler far-away meshes at load. Keep the license text in the build.

Build tools only (not shipped): Vite (MIT), glTF-Transform (MIT), Playwright (Apache-2.0).
Python tools: NumPy, OpenCV, SciPy (all BSD-style).

## Made for Wasteland (AI-assisted)

Everything here was made for this game with AI tools, so it must be listed in the Steam content survey's
AI-generated content section. Source files are in `art/`.

| Asset | Made with | Files | Rights |
| --- | --- | --- | --- |
| Fisherman pictures (front, back) | Google Gemini | `art/characters/fisher/front.jpg`, `back.jpg` | Matt's output under Google's terms |
| The Betty, Goodhaven's money (front, back) | Google Gemini | `art/money/betty-front.jpg`, `betty-back.jpg`; the pack's icon `public/assets/ui/betty.png` is the front, cut out and shrunk to 128 px | Matt's output under Google's terms. Shipped in the game since step 5a (AI-made art a player sees: Steam disclosure) |
| Fisherman shape | Meshy (image-to-3D), shrunk to 6k triangles | `art/characters/fisher/shape.glb` | Owned outright: made on Meshy's paid plan (Matt, 2026-12-15) |
| Fisherman game model | Built from the three files above by `tools/make-character.sh` | `public/assets/characters/fisher.glb` | As above |
| The jointed hand (the player's hands, D-067) | Built from measurements by `tools/make_hand.py`: no outside source, no picture | `public/assets/characters/hand.glb`, `hands.json` | The project's own |
| Wardrobe lineup picture (six men's outfits, front only so far) | Google Gemini | `art/lineups/men-1-front.jpg`, cut into `art/characters/<outfit>/front.jpg` | Matt's output under Google's terms |
| Wardrobe lineup shapes (dockhand, salvager, council_elder, mechanic, farmer, trader) | Meshy (image-to-3D, one model of the row), split and shrunk to 6,000 triangles each | `art/characters/<outfit>/shape.glb` | Owned outright (Meshy paid plan) |
| Wardrobe game models (same six) | Built by `tools/make-character.sh <outfit> 1.80 headless <collar top>` | `public/assets/characters/<outfit>.glb` | As above |
| Women's outfit pictures (net mender, clinic nurse, council member, crop grower, salvage diver, pub cook; front only so far) | Google Gemini | `art/characters/<outfit>/front.jpg` | Matt's output under Google's terms |
| Women's outfit shapes (same six) | Meshy (image-to-3D), shrunk to 6,000 triangles | `art/characters/<outfit>/shape.glb` | Owned outright (Meshy paid plan) |
| Women's head pictures and shapes (silver_bun, auburn, braids, grey_beanie, short_dark) | Google Gemini, Meshy | `art/heads/<name>/` | As above |
| Head pictures (front only so far): elder, deckhand, scarred, ponytail, souwester, curly | Google Gemini | `art/heads/<name>/front.jpg` | Matt's output under Google's terms |
| Head shapes (same six) | Meshy (image-to-3D), shrunk to 2,500 triangles | `art/heads/<name>/shape.glb` | Owned outright (Meshy paid plan) |
| Head game models (same six) | Built from the files above by `tools/fit_head.py` | `public/assets/characters/heads/` | As above |
| Textures: cream siding, sage trim, shingles, rusted tin, crate side | Google Gemini | `public/assets/textures/` | Matt's output under Google's terms |
| Building pictures: general store, company house, visitor center, tidal plant, Betty | Google Gemini | `art/buildings/` | Matt's output under Google's terms |
| Betty statue shape | Meshy (image-to-3D), shrunk to 9,000 triangles, painted by `tools/fit_statue.py` | `art/buildings/betty/`, `public/assets/props/betty.glb` | Owned outright (Meshy paid plan) |
| Mutated wild dog: picture and shape (the phase 1 creature stand-in, D-070) | Meshy, through its connection in the build chat (Dec 17): the picture by Meshy's default picture model from our style prompt; the shape by image-to-3D with Smart Topology (5,000 triangles asked for; Meshy reports the model used as `meshy-t2.5`) and the N1 texture painted from the picture. Meshy's check found it fit for a four-legged skeleton. Rigged as a four-legged animal (its walk and run come with the skeleton) and given eight moves from Meshy's library on Dec 17, after Matt said the shape looked fine. 54 credits in all | In Matt's Meshy account. Picture `01a282b0-1beb-71b5-a728-d4fbc6149428`; shape `01a282b1-b717-754d-91e5-9663f548629f`; skeleton (with walk and run) `01a2844a-2231-7491-a6dd-d180f6943e68`; moves, each a file of the skinned dog with one clip: idle (wolf idle) `01a2844b-96c7-77cd-ad7c-8d3b44a59efd`, alert (wolf alert) `01a2844b-997a-7596-9e5d-64b20736cd31`, growl (wolf fighting stance) `01a2844b-9b84-74ac-86d5-9b4687777207`, die (wolf death) `01a2844b-9d93-722f-8231-acab892e7412`, bite (leopard pounce 1) `01a2844b-a035-74d2-8ded-67461fdd9382`, bite, second choice (leopard pounce 2) `01a2844b-a29d-731f-bef3-043da08e4de3`, howl (wolf howl) `01a2844b-a4d9-7454-9165-63680b999c57`, sniff (fox sniff) `01a2844b-a6e4-7669-a054-fa5e8754a3f1`. Fetched Dec 17 once Matt allowed Meshy's servers. Sources: `art/creatures/dog/picture.png`, `art/creatures/dog/rigged.glb` (5,268 triangles, 44 bones). Game file: `public/assets/creatures/dog.glb` (1.4 MB), built by `tools/make-creature.mjs`, which copies the moves onto the rigged dog and shrinks its picture to 1024 px; `creatures.json` says which clip is which move, its size (1.25 times Meshy's, about 1.2 m nose to tail) and the lift onto the ground. The second pounce is used as the bite (1.1 s); the first (3.3 s) is kept in the file unused | Owned outright (Meshy paid plan, Matt's account) |
| Ground textures: dry grass, cobbles, dirt road, checker paving, beach shingle, dock planks | Google Gemini | `art/textures/` (sources), `public/assets/textures/` (1024 px, seams smoothed) | Matt's output under Google's terms |
| Texture sources for the sample street (2048 px; the game copies are 1024 px in `public/assets/textures/`): wet grass, mossy bark, dusty leaves, lichen rock, grey boards, green rusted steel, concrete panels, quay stone (barnacles along the bottom edge, so it tiles sideways only), green plaster, red brick, four-pane window (a single picture, not a tile) | Google Gemini | `art/textures/` | Matt's output under Google's terms |
| Pub and crate models | Code (`src/models/`), from Gemini reference pictures | none | Ours |
| Store, company house, visitor center, tidal plant | Code (`src/models/`), from Gemini reference pictures | none | Ours |
| Pub interior pictures: room, pub furniture, bedroom furniture, tableware | Google Gemini | `art/interiors/` | Matt's output under Google's terms |
| Pub furniture and tableware | Code (`src/models/furniture.js`), from the pictures above | none | Ours |
| Boat and bench pictures: rowboat, work boat, outdoor bench | Google Gemini | `art/buildings/` | Matt's output under Google's terms |
| Rowboat, work boat, outdoor bench | Code (`src/models/boats.js`, `furniture.js`), from the pictures above | none | Ours |
| Bitter font (slab serif), for the Betty poster's slogan | Google Fonts (SIL Open Font License), baked into `public/assets/textures/signs.png` by `tools/cutout.py` | `/usr/share/fonts/truetype/google-fonts/ofl/bitter/` (not shipped as a font) | OFL: free to use in artwork; the font file itself is not redistributed |
| Received Dec 15 (in the game since Dec 16): women's outfit lineup front, back and Meshy shape, clouds, plaster, wallpaper, painted floorboards, backs for the eleven heads, the men's lineup, the six women's outfits and Betty, market and harbor props | Google Gemini | `art/lineups/`, `art/textures/`, `art/heads/<name>/back.jpg`, `art/characters/<outfit>/back.jpg`, `art/buildings/betty/back.jpg`, `art/props/market_harbor.jpg`, `art/lineups/women-1.glb` | Matt's output under Google's terms |
| Street furniture, signs, posters, Cult banner, company logo, rug, wear marks (Matt's Gemini pictures in `art/props/`, `art/signs/`, `art/decals/`, `art/interiors/`) | Matt (Gemini) | `src/models/street.js`, `signs.png`, `decals.png` | Matt's own |
| Trees, bushes, rocks, stump, log (Ultimate Nature Pack) (the Kenney buoy, rowboat and fishing boat were replaced by boats built in code on 2026-12-15) | Quaternius, Kenney (CC0) | `public/assets/props/` | CC0 |

## Animation

| Pack | Source | What the game uses |
| --- | --- | --- |
| Quaternius Universal Animation Library 1 (Standard, free) | [itch.io](https://quaternius.itch.io/universal-animation-library) | 21 of its 43 clips (idle, talking, walking, jogging, sprinting, sitting down / idle / talking / standing up, interact, pick up, kneeling repair, punches, hits, death, crouch, push, torch) |
| Quaternius Universal Animation Library 2 (Standard, free) | [itch.io](https://quaternius.itch.io/universal-animation-library-2) | 16 of its 43 clips (folded arms, yes and no, eating and drinking, harvest, planting, watering, tree chopping, carrying, opening a chest, lantern, leaning on a rail, throwing, knockback, and getting up from lying, whose first frame is the sleeping pose) |

Both are **CC0** (License.txt in each zip, read on 2026-12-15). The two library files are committed in
`art/animations/` with the license. `node tools/convert-animations.mjs` converts the chosen clips onto our skeleton
and writes `public/assets/characters/animations.json` (576 KB); the list of clips is at the top of that tool.
They replaced the KayKit Adventurers clips on 2026-12-15 (D-025).

## Models (used by the phase 0 test scene)

All by Kay Lousberg (KayKit), all **CC0** - "free to use in personal, educational and commercial projects",
no attribution required. The license file inside each pack was read on 2026-12-15.

| Pack | Source | What the test scene uses |
| --- | --- | --- |
| KayKit City Builder Bits 1.0 | [GitHub](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | Nothing since 2026-12-15 (D-036); removed from the repository |
| KayKit Furniture Bits 1.0 | [GitHub](https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0) | Nothing since 2026-12-15 (D-029); removed on 2026-12-15 (D-036), was in `public/assets/`, never loaded |
| KayKit Restaurant Bits 1.0 | [GitHub](https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0) | Nothing since 2026-12-15 (D-029); removed on 2026-12-15 (D-036), was in `public/assets/`, never loaded |

The full packs are not committed (about 200 MB). `tools/build-assets.mjs` trims them into
`public/assets/` (2.9 MB). To rebuild: clone the four repositories into one folder and run
`node tools/build-assets.mjs <that folder>`.

## Animation coverage against what routines need

Checked by reading the clip names inside the library files.

| Routine needs | Quaternius UAL 1 and 2 (free tiers) | Verdict |
| --- | --- | --- |
| Walking | Walk_Loop, Walk_Formal_Loop, Jog_Fwd_Loop, Sprint_Loop, Walk_Carry_Loop | Covered |
| Sitting | Sitting_Enter / Idle_Loop / Exit, Sitting_Talking_Loop | Covered, with sit-down, stand-up and talking while seated |
| Sleeping | No lying-idle clip; the first frame of LayToIdle is held, and LayToIdle itself gets up | Covered by the held pose |
| Working | Interact, PickUp_Table, Fixing_Kneeling, Farm_Harvest / PlantSeed / Watering, TreeChopping_Loop, Chest_Open, Push_Loop | Better. No hammering, cooking or sweeping |
| Eating and drinking | Consume | Covered |
| Fighting | Punch_Jab / Cross, Hit_Chest / Head / Knockback, Death01 (swords and pistols in the libraries, not converted) | Covered for unarmed |
| Talking | Idle_Talking_Loop, Sitting_Talking_Loop, Yes, Idle_No_Loop | Covered |

Where the gaps could be filled:

- **KayKit Character Animations 1.1** (CC0, [itch.io](https://kaylousberg.itch.io/kaykit-character-animations)):
  adds hammering, sawing, chopping, digging, pickaxing, fishing, lockpicking and generic working for the
  newer "Rig_Medium" characters. Its page lists eating and drinking as planned, not included.
  Not yet downloaded or inspected - itch.io cannot be reached from the build environment, so Matt has to
  download it and add it to the repository's `assets-src` hand-off (see DECISIONS.md, open items).
- **Quaternius Universal Animation Library Pro / Source** (paid, CC0): about 30-40% more clips than the free tiers.
- **Made in code.** Eating, drinking and talking are small upper-body motions on a seated or standing pose.
  They can be authored as short clips on the arm and head bones and layered over Sit_Chair_Idle or Idle.
- **Mixamo** has eating, drinking and talking clips and allows use in commercial games, but, as far as its published terms read, its files are not
  CC0 and may not be redistributed as stand-alone assets, which a public repository effectively does.
  Treated as off limits unless the repository goes private.

## Evaluated, not shipped

- **Quaternius Ultimate Nature Pack** (CC0, License.txt read 2026-12-15; Matt's upload, not committed, 97 MB):
  150 flat-coloured low-poly models in OBJ/FBX/Blend only. Worth using once recoloured to dusty tones: the dead
  trees, rocks, mossy logs and stumps, bushes, wheat and corn. Snow, palm, cactus and autumn sets don't fit.
  Convert with obj2gltf. Trees need about 2x scale. **Now partly shipped:** four trees, a bush, two rocks, a stump
  and a log are in `public/assets/props/` (see the table above).
- **Kenney Watercraft Kit 2.1** (CC0, License.txt read 2026-12-15; Matt's upload, not committed; the rowboat, small
  fishing boat and buoy now ship in `public/assets/props/`): 46 models in
  GLB, all coloured from one 512 px palette image, so one weathered copy of that image (faded, rust-tinted)
  weathers every boat. Worth using for the harbor: rowboats, small fishing boat, tugs, buoys, cargo containers,
  wooden docks. Liners, pirate ships, speedboats and race gates don't fit. Real size needs 1.3x to 2.6x scale.
- **Quaternius Ultimate Gun Pack** (CC0, License.txt read 2026-12-15; Matt's upload, not committed): 55 guns
  plus scopes, silencers, knives and bipods, flat-coloured. Kept for combat later.


| Pack | License | Why not used |
| --- | --- | --- |
| Quaternius Universal Base Characters, free version | CC0 | Only "Superhero" (bodybuilder) bodies; clothes can only be painted on. Kept as the fallback route (`tools/reskin.mjs`). Not committed |

## Weapons

| What | Source | Where it is | Licence |
| --- | --- | --- | --- |
| The revolver's shape (Revolver_1 of 5) | Quaternius, low-poly gun pack, uploaded by Matt Dec 15 (`Gunpack.zip`) | `art/weapons/Revolver_1.obj`, `.mtl`; shipped as `public/assets/props/revolver.json` (made by `tools/convert-gun.mjs`: scaled to 25 cm, colours lifted from near black) | CC0 (the pack's License.txt, kept beside it). The other 54 guns and attachments in the pack are not committed |
| Five more animation clips: Crouch_Fwd_Loop, Pistol_Idle_Loop, Pistol_Aim_Neutral, Pistol_Shoot, Pistol_Reload | Quaternius Universal Animation Library (already listed under Animation) | in `public/assets/characters/animations.json` | CC0 |

## Sound, music, fonts

| What | Source | Where it is | Licence |
| --- | --- | --- | --- |
| The fight's sounds: 30 recordings (`impactPunch_medium`, `impactPunch_heavy`, `impactSoft_medium`, `impactSoft_heavy`, `impactWood_medium`, `impactGeneric_light`, five of each), unchanged | Kenney, Impact Sounds 1.0 (kenney.nl), uploaded by Matt Dec 17 | `public/assets/sounds/impact*.ogg`; which sound plays which is in `sounds.json`. Since D-082 the game plays them for a blow you take, a counter and fist on wood; the punch, heavy punch, guard and fall recordings are spare takes in the sound test room | CC0 (the pack's License.txt). No credit needed |
| Light punch ("Light Punch fist in face or body"): 0.00 to 0.31 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for a jab landing (`hit`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_punch_light.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | Matt's own, made with Ludo.ai. Ludo's sound-effects page (read Dec 17): you own what you generate and may use it "however you like, including in commercial games". Its full terms could not be opened from here and are unread |
| Heavy punch ("Heavy punch deeper body thud"): 0.00 to 0.42 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for a heavy blow landing (`heavy`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_punch_heavy.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| Punch on a guard ("Punch with fist when hitting someone with their gu..."): 0.005 to 0.31 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for a blow on a raised guard (`block`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_punch_guard.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| Swing and miss ("Missed punch attack"): 0.00 to 0.30 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for a punch that meets nothing (`miss`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_swing_miss.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| Body falling ("The sound of someone falling and hitting the groun..."): 0.085 to 1.23 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for someone knocked off their feet (`fall`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_bodyfall.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| Revolver shot ("Revolver or pistol gunshot"): 0.00 to 1.25 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for a shot, yours or within 30 m (`shot`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_revolver_shot.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| Gunshot far off ("Gunshot from far off in the distance"): 0.00 to 0.76 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for a shot over 30 m away (`shotFar`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_gunshot_far.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| Empty click ("Empty gun when trying to fire Dry click sound"): its two clicks cut apart, 0.200 to 0.335 s and 0.595 to 0.705 s, and both together as a spare take; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for the trigger on an empty gun (`click`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_dry_click_1.ogg`, `public/assets/sounds/ludo_dry_click_2.ogg`, `public/assets/sounds/ludo_dry_click_both.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| Reload ("Reload Cylinder open rounds going in cylinder shut"): 0.375 to 2.56 s. The recording is nearly silent but for one click at its end; its two faint ticks (at 0.83 and 1.66 s of the original) are raised by 14 and 12 dB so they can be heard; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for loading the revolver (`reload`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_reload.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| A round striking ("Bullet impact"): 0.00 to 0.30 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for your round hitting the world (`impact`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_bullet_impact.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| A round passing ("Bullet whizzing by your head"): 0.185 to 1.22 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for a shot at you that misses (`whiz`, one of two takes) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_bullet_whiz.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| A round passing ("Gunshot passing close by"): 0.005 to 0.76 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Plays for the same (`whiz`, the other take) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 17 as MP3 | `public/assets/sounds/ludo_bullet_pass.ogg`. The MP3 he uploaded is not committed (he has it in Ludo) | the same |
| Footsteps on dirt ("Footsteps on dirt"): five steps cut at 0.21, 0.69, 1.56, 1.96 and 2.43 s (about 0.4 s each); each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. A step on earth or grass (`stepDirt`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_step_dirt_1.ogg` to `_5.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Footsteps on gravel ("Footsteps on gravel"): seven steps cut at 0.45, 1.04, 1.70, 2.28, 2.91, 3.47 and 3.93 s (about 0.55 s each); each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. A step on the beach (`stepGravel`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_step_gravel_1.ogg` to `_7.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Footsteps on stone ("Footsteps on stone"): six steps cut at 0.57, 1.16, 1.77, 2.35, 2.95 and 3.49 s (about 0.55 s each); each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. A step on the cobbles or the quay (`stepStone`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_step_stone_1.ogg` to `_6.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Footsteps on wooden boards ("Footsteps on wooden boards"): five steps cut at 0.38, 0.98, 1.62, 2.26 and 2.87 s (about 0.6 s each); each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. A step on a pier, a porch or a floor indoors (`stepWood`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_step_wood_1.ogg` to `_5.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Landing ("Landing from a jump"): 0.00 to 0.42 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg (`land`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_land.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Water splash ("Water splash"): 0.00 to 1.00 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. Going into the water (`splash`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_splash.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Swimming ("Swimming"): three strokes cut at 0.14 to 1.02, 1.16 to 1.84 and 1.96 to 2.98 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg (`swim`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_swim_1.ogg` to `_3.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Dog bark ("Dog bark"): two barks, 0.23 to 0.78 and 1.22 to 1.72 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg (`dogBark`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_dog_bark_1.ogg`, `_2.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Dog growl ("Dog growl"): 0.02 to 2.00 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg (`dogGrowl`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_dog_growl.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Dog bite ("Dog biting at you"): 0.50 to 1.85 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. The dog springing (`dogBite`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_dog_bite.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Dog yelp ("Dog yelp"): 0.00 to 0.58 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg (`dogYelp`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_dog_yelp.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Picking up a small object ("Picking up a small object"): 0.29 to 1.10 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg (`pickup`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_pickup.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Picking up coins ("Picking up coins"): 0.27 to 1.65 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg (`coins`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_coins.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Wooden door opening ("Wooden door open"): 0.00 to 1.90 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg (`doorOpen`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_door_open.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Wooden door closing ("Wooden door close"): 0.00 to 0.42 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg (`doorClose`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_door_close.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Small thud from a wooden box ("Small this from a wooden box", taken as "thud"): two knocks, 0.21 to 0.52 and 1.54 to 1.70 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. A crate coming down lightly (`boxThud`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_box_thud_1.ogg`, `_2.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Wooden box knocked over ("Wooden box knocked over"): two blows, 0.01 to 0.62 and 1.27 to 1.62 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. A crate coming down hard (`boxFall`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_box_fall_1.ogg`, `_2.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Wooden sign creaking ("Wooden sign creaking in the wind"): five creaks cut at 0.44, 1.21, 1.97, 2.72 and 3.45 s (about 0.7 s each); each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. A hanging sign swinging (`signCreak`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_sign_creak_1.ogg` to `_5.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Wet splat ("Wet splat"): 0.00 to 0.48 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. A round opening a wound (`splat`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_splat.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Wet splat with a crunch ("Wet splat with a crunch"): 0.18 to 1.05 s; each cut is faded at its ends, raised so its loudest sample is at -1 dB, and saved as Ogg. A head or limb coming off (`splatCrunch`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_splat_crunch.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Distant waves ("Distant waves", 12 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In town, louder nearer the water (`waves`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_waves.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| East coast wind ("East coast wind", 15 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. Outdoors by day and evening (`wind`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_wind.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Wind blowing ("Wind blowing", 12 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. Outdoors at night (`windNight`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_wind_night.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Walking through a fishing village ("Walking through a fishing villiage", 15 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In town in the morning (`villageWalk`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_village_walk.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Low voices in a village ("Low voices in a village", 15 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In town in the afternoon (`villageVoices`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_village_voices.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Evening fishing village ("Evening fishing village sounds", 15 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In town in the evening, away from the water (`eveningVillage`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_evening_village.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Evening harbor town ("Evening harbor town sounds", 15 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In town in the evening, near the water (`eveningHarbor`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_evening_harbor.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Muffled tavern noises ("Muffled tavern noises while approaching from the o...", 15 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In town near the pub door (`pubOutside`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_pub_outside.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Small crowd in a pub, old fishing village ("Small crowd in a pub old fishing village", 15 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In the pub (`pubCrowd1`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_pub_crowd_1.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Small crowd in a pub ("Small crowd in a pub", 12 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In the pub when it is busy (`pubCrowd2`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_pub_crowd_2.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Fire crackling ("Fire crackling", 10 s): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. Near the pub's fire (`fire`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as WAV | `public/assets/sounds/` `ludo_amb_fire.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Pub music ("Low instrumental pub music", 2 min): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In the pub on even hours (`pubMusic1`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_music_pub_1.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| Pub music ("Low instrumental pub music in a post-apocalyptic w...", 2 min): the whole recording, brought to an average level of -23 dB or left as it was where that would have clipped, saved as Ogg; played as a loop whose end is faded into its start over 4 s. In the pub on odd hours (`pubMusic2`) | Made by Matt with Ludo.ai's sound-effects generator, uploaded Dec 18 as MP3 | `public/assets/sounds/` `ludo_music_pub_2.ogg`. The file he uploaded is not committed (he has it in Ludo) | the same |
| (No longer played since D-085, when Matt's own wind and waves took their place; the files remain.) Ambience by day, and at dusk and dawn: two 56 s cuts of "WIND Wind, Soft Wind Howling, Soft Leaves Rustle on Concrete" (file code KSL KS011), from 36 s and from 2 s in, with everything above about 450 Hz rolled off (Matt, Dec 17: it sounded like "wind and a light drizzle of rain") and turned down, as Ogg | Sonniss GameAudioGDC free bundle, uploaded by Matt Dec 17 (his answer to where the files came from) | `public/assets/sounds/amb_day.ogg`, `amb_dusk.ogg` | Sonniss GDC bundle licence: royalty-free, commercial use, no credit needed; the sounds may not be passed on as sound files by themselves, and may not be used to train AI. Only these cuts are in the repository, not the original |
| Ambience at night: 56 s of "AMBForst Nighttime Woodlands, Windy Trees Rustling, Quiet" (SYSO SYSO009), levelled | the same | `public/assets/sounds/amb_night.ogg` | the same |
| Received Dec 17, taken out of the game the same day: "AMBRurl Ambience, Countryside, Quiet Fields, Slow Cicadas" (it was the dusk ambience; so quiet a recording that raising it brought up its hiss) | the same | Not committed | the same |
| Received Dec 17, not in the game: three more Sonniss recordings (a rainy empty side street, a lively suburban main street, rain in a gutter with thunder) | the same | Not committed (the originals are 30 to 150 MB each and may not be passed on) | the same. Rain waits for weather; the two street recordings need Matt's ear for cars and voices before they are used |
| Music in the game since Dec 18 (D-089), seven pieces by Kevin MacLeod: `morning.ogg` (Morning), `southern_gothic.ogg` (Southern Gothic), `evening.ogg` (Evening), `darkling.ogg` (Darkling), `scp_x7x.ogg` (SCP-x7x), `baba_yaga.ogg` (Baba Yaga), `strength_of_the_titans.ogg` (Strength of the Titans). Each is the whole piece as uploaded, brought to one loudness (-18 LUFS) and saved as Ogg Vorbis (about 100 kbit/s; 13 MB together) | incompetech.com, uploaded by Matt Dec 17; originals in `art/music/` | `public/assets/music/` | Creative Commons Attribution 4.0 (Matt: the free licence). **Credited in the game**, in the menu under "Music and credits", in the composer's form: "Title" Kevin MacLeod (incompetech.com), Licensed under Creative Commons: By Attribution 4.0, https://creativecommons.org/licenses/by/4.0/ (`creditLines()` in `src/music.js`; a test fails if a piece the game can play is not credited there) |
| Received Dec 17, not in the game yet: two more pieces by Kevin MacLeod: Leaving Home (8 minutes; no title inside the file) and Ancient Mystery Waltz (the file's own title says Vivace; its name says Presto) | incompetech.com, uploaded by Matt | `art/music/` | Creative Commons Attribution 4.0. To be credited in the game, as the others are, before either is played |
| Received Dec 17, not in the game yet: `deep-drums.mp3` (17 s, no title or artist inside the file) | incompetech.com (Matt, Dec 17: "All music is from one source") | `art/music/deep-drums.mp3` | Creative Commons Attribution 4.0, credited as the other music. **Not played (D-089): it cannot be credited yet.** Matt, Dec 18: it is called "Deep drums"; a search of incompetech.com found no piece of that name by Kevin MacLeod, so its source is not confirmed. Matt to send the page he downloaded it from |

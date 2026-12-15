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
| 3D | three.js 0.187, WebGL renderer | Lambert materials only; no post-processing |
| Physics | Rapier 0.21 (`@dimforge/rapier3d-compat`) | One physics world per loaded place. Player uses Rapier's character controller |
| Navigation | recast-navigation-js 0.44 | Navigation mesh baked in the browser when a place loads; Detour crowd moves people |
| Build | Vite 8 | `base: './'` so the same build runs on GitHub Pages and inside a desktop wrapper |
| Tests | Playwright driving headless Chrome | `tools/smoke-test.mjs`, run by `npm test` against the built site |
| Hosting | GitHub Pages from the `gh-pages` branch | `npm run deploy` builds, tests and force-pushes `dist/` there |

Target machine: Acer Chromebook 315. Target: at least 30 frames per second at default settings.

## Folders

```
index.html            page shell, HUD markup and styles
src/
  main.js             boot, main loop, door transitions, save triggers, menu wiring
  config.js           tunables and default settings
  assets.js           loads models, merges character meshes, shares materials and clips
  area.js             Area: one loaded place (picture + physics world + navigation + people + loose objects)
  areas/town.js       the outdoor test street
  areas/pub.js        the two-storey test interior
  npc.js              a person: animation, claimable-spot routine, crowd agent, collider
  player.js           first-person controller on Rapier's character controller
  save.js             versioned save in localStorage
  hud.js              frame-rate counter, prompts, menu, loading screen
  bench.js            benchmark at 25 / 50 / 75 / 100 characters
  models/kit.js       helpers for models built in code (textured boxes that repeat by real size)
  models/pub.js       the pub's outside, built from its Gemini picture
  models/crate.js     the crate, built from its Gemini picture
  preview.js          the model preview page (preview.html, dev only)
public/assets/        models and textures shipped with the site (see docs/ASSETS.md)
art/                  source files for things made for the game (Gemini pictures, image-to-3D shapes)
tools/
  build-assets.mjs    trims the downloaded KayKit packs into public/assets/
  convert-animations.mjs  converts the Quaternius animation libraries onto our skeleton (animations.json)
  game-shots.mjs      screenshots of people at their seats, beds and work spots in the built game
  shrink.mjs          cuts a model's triangles to a budget
  picture_landmarks.py  measures a character's front/back pictures (joints, outline) and builds the texture atlas
  fit_character.py    paints a shape with those pictures and fits a skeleton with skin weights
  outfit_colors.py    makes colour versions of an outfit's texture
  make-character.sh   runs the three steps above for art/characters/<name>/
  reskin.mjs          fallback: wraps the pictures onto a Quaternius base body instead
  render-preview.mjs  renders preview.html into images headlessly
  smoke-test.mjs      automated browser check
  deploy.mjs          publishes dist/ to gh-pages
docs/                 plan, story, asset register, art guide
```

## How the test scene works

**One place at a time.** An `Area` owns everything for one place: a `THREE.Group`, a Rapier world, a
navigation mesh with its crowd, the people, and the loose objects. Walking through a door calls
`go(id)` in `main.js`, which saves the loose objects of the old area, disposes it completely, shows the
loading screen, loads the next area's models and builds it. Nothing from the town is drawn or simulated
while the player is in the pub. (The real game needs a cheap off-screen simulation here; the test scene
has none.)

**Building a place.** Area builders call `box()` for static geometry and `model()` for kit models. Every
static box is merged into one mesh with vertex colours (one draw call), added to the physics world as a
cuboid, and fed to Recast. `finalize()` bakes the navigation mesh: 0.3 m cells outdoors, 0.1 m cells
indoors (0.15 m was too coarse for stairs to connect the floors).

**People.** Each person is a clone of a character made with the character pipeline (below); the test scene
has one, the fisherman, in four colour tints. Their clips come from the Quaternius Universal Animation Library,
converted onto our skeleton at build time (`tools/convert-animations.mjs`, `animations.json`). At load the sit
and lie poses are measured (the sit pose by posing the mesh, to find the seat of the trousers), so seats (45 cm,
`seatH` on the spot) and beds place people correctly.
All people share one set of clips, so every character must use the same Quaternius bone names. Each character
file holds a skinned body (the outfit) and a separate head mesh on the Head bone; `makeCharacter()` swaps the head
for one from the head library, picks one of the outfit's colour versions, and sets the head's shape-tweak morph
targets, all from a generator seeded by the person's number. People move as
Detour crowd agents; a kinematic Rapier capsule follows each one so the player and loose objects collide
with them. The player has a motionless crowd agent so people path around them.

**Routines in miniature.** Every activity happens at a *spot* that one person claims: a stand point, a
work point, a seat or a bed. A person walks to their spot, plays its animation for a while, releases it
and claims another. This is the plan's "no clustering" rule in its simplest form and the smoke test
checks it.

**Cheap animation.** With "animation LOD" on, a person off screen is not animated at all, beyond 22 m
they animate every second frame, and beyond 45 m every fourth. Blob shadows are one instanced mesh.

**Physics.** Fixed 60 Hz steps, at most three per frame. Loose objects are cuboid bodies that sleep when
still. Thrown crates are capped at 30 per place.

**Saves.** `save.js` keeps one JSON object in `localStorage` with a version number, the visit count, the
player's place, position and view, settings, and the position of every loose object per place. It is
written at doors, every 30 seconds, when the tab is hidden or closed, and on P. `migrate()` is where
old versions get converted.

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

Heads for the head library are fitted by `tools/fit_head.py`: it finds the neck on true cross-sections of the
shape, scales the head so neck-to-crown is 23 cm, puts the middle of the neck 3.8 cm above the Head bone, trims
the shoulders with a cut sloped like the body's, and paints the head from its picture. Every head therefore
shares one frame on the Head bone, and the shape tweaks in `assets.js` use that frame. The Python tools need
`pip install numpy opencv-python-headless scipy`.

## Rules that carry forward

1. **The plan's three standards are engine rules**, each with an automated check: no clustering, every
   routine step is a visible action at a real object, quests only reference things placed in the world.
2. **Content is data.** Quests, items, people, dialogue and places live in data files, not in engine code.
   (The test scene breaks this on purpose: its two places are built in code.)
3. **Saves never break.** Every save carries a version; every format change adds a migration step.
4. **Every third-party file has a row in docs/ASSETS.md** before it is committed.
5. **Every release is built, tested and published** with `npm run deploy`, from a committed state.
6. **The Chromebook is the judge.** Headless-browser frame rates mean nothing.

## What phase 1 should keep, and what it should throw away

Keep: the Area idea (one place, one physics world, one navigation mesh), the door transition, the
character pipeline and animation conversion, animation LOD, the spot-claiming idea, the save
versioning, the HUD frame counter, the benchmark, the tools.

Throw away or redo: places built in code (move to data files), `localStorage` saves (move to IndexedDB
with file export), the random spot-hopping routine (replace with the clock and schedules), kinematic
capsules per person if they prove costly on the Chromebook, the KayKit city buildings (replace with
buildings built in code, like the pub).

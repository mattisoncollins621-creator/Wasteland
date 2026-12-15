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

## Open items

- **Chromebook numbers.** The benchmark has to be run on the Acer Chromebook 315. Until then the
  performance budget in the plan is unconfirmed. Paste the result block here when it exists.
- **The look of the game.** KayKit characters are short, big-headed fantasy adventurers. The alternative
  checked so far is Quaternius Universal Base Characters with the Universal Animation Library (CC0,
  realistic proportions, about 13k triangles per character - roughly three times heavier). To be decided
  in the design brief, after the Chromebook numbers.
- **Packs not yet inspected.** KayKit Character Animations 1.1, KayKit Adventurers 2.0, Quaternius
  Universal Animation Library 1 and 2, Universal Base Characters. They are on itch.io / quaternius.com,
  which the build environment cannot reach. Matt downloads the free versions and uploads the zips to a
  chat; then their clips get inspected and the coverage table is completed.
- **Steam.** All shipped libraries and the KayKit packs are compatible with a commercial Steam release.
  Before a Steam release, check Valve's current rules on disclosing AI-assisted content, since the code
  is written with Claude and voices are planned to be cloned.
- **Not built in the test scene:** controller support, sound, enemies following through doors, people
  carrying on off screen, file export of saves.

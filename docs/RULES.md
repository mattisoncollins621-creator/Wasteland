# Rules

Every rule the game is built to, where it came from, and how it is checked. A rule with no check gets one before
the phase that depends on it. "Build" means `npm test` (run by `npm run deploy`, which refuses to publish on a failure).
Audited on 2026-12-15 (D-036).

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
| At least 30 frames per second | Benchmark v2 on the Chromebook (press B, about 3 minutes) | **Not measured yet. Waiting on Matt** |
| About 50 active people at once | Benchmark: 25 / 50 / 75 / 100 people | Waiting on the same run |
| How big the town can be | Benchmark: 9 / 23 / 37 / 51 buildings in view | Waiting on the same run |
| A fixed limit on loose objects per interior | None yet | **No number chosen.** Thrown crates are capped at 30 a place; the pub holds 27 loose objects. The benchmark measures 27 / 52 / 102 / 202 (D-040) |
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
| One shared water level (with the tide) that everything touching water reads: shore foam, wet stones, boats, later swimming and splashes | Built with the lapping water (D-041) | To build |
| Things that would move in real life move: hanging signs and lanterns swing when bumped, banners and cloth sway, gates open, small things can be knocked over | Phase 1, system 2 | Until then, moving parts are built as separate parts of their model (D-038) |
| Floors, ceilings and furniture never meet flush (they flicker) | By eye | **Check to build** (chosen Dec 15, D-037) |
| Standing places at least 3.1 m apart | Built into `stand()` in the town; the cluster check catches failures | Passing |
| The benchmark always finishes and tidies up | Build: the smoke test runs it in quick mode | Passing since Dec 15 (D-040) |
| Posters and banners never go on a wall of their own colour | By eye | |
| Women are built with a woman's build (narrower shoulders, slimmer arms, a waist) | `BASE_BUILD` in `src/assets.js` applies it to every woman | Since Dec 15 (D-038) |
| People vary in build: half average, a quarter slim, a quarter heavy, picked per person | `BUILD_VARIANTS` in `src/assets.js` | Since Dec 15 (D-039) |
| New women's outfits: trousers, no skirts or long coats; arms clear of the body; nothing hanging from belts | The prompt in docs/ART.md | Since Dec 15 (D-039) |
| One house style: every prompt starts with the style paragraph in docs/ART.md | By hand | |
| Sources for everything made for the game are kept in `art/` | By hand | |
| Sizes: doors, seats, tables, counters, beds, stairs and ceilings follow one chart | Build | **To build** (chosen Dec 15) |
| Cost limits per building, prop, person and view | Build | **To build** (chosen Dec 15); the audit report is the start |
| Colours and wear: a fixed faded palette, nothing looks new | Build where it can be measured, else by eye | **To build** (chosen Dec 15) |
| Same sharpness: textures show the same detail per metre | Build | **To build** (chosen Dec 15) |

## Town, building and world rules

Roads first, buildings on lots that never overlap a road or each other, interiors that load at the door and match
their outsides, everything owned, the player can use what people use: these are in docs/PLAN.md and are built
and given their checks in phase 1 (systems 1, 4 and 6). In phase 0 only "interiors match exteriors" is in work
(D-031); today the pub is 12 x 10 m inside and 8 x 7 m outside.

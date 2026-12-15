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

Build tools only (not shipped): Vite (MIT), glTF-Transform (MIT), Playwright (Apache-2.0).

## Models and animation (used by the phase 0 test scene)

All by Kay Lousberg (KayKit), all **CC0** - "free to use in personal, educational and commercial projects",
no attribution required. The license file inside each pack was read on 2026-12-15.

| Pack | Source | What the test scene uses |
| --- | --- | --- |
| KayKit Adventurers 1.0 | [GitHub](https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0) | 4 rigged characters (4.3k-4.7k triangles each after trimming), 19 of its 76 animation clips |
| KayKit City Builder Bits 1.0 | [GitHub](https://github.com/KayKit-Game-Assets/KayKit-City-Builder-Bits-1.0) | 8 building shells, bench, streetlight, boxes, bush, hydrant, dumpster, water tower |
| KayKit Furniture Bits 1.0 | [GitHub](https://github.com/KayKit-Game-Assets/KayKit-Furniture-Bits-1.0) | Chairs, stool, tables, bed, couch, shelf, cabinet, rug, lamp, book |
| KayKit Restaurant Bits 1.0 | [GitHub](https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0) | Door, counter, stove, plates, bowls, pots |

The full packs are not committed (about 200 MB). `tools/build-assets.mjs` trims them into
`public/assets/` (2.9 MB). To rebuild: clone the four repositories into one folder and run
`node tools/build-assets.mjs <that folder>`.

## Animation coverage against what routines need

Checked by reading the clip names inside the character files, not the store page.

| Routine needs | KayKit Adventurers 1.0 | Verdict |
| --- | --- | --- |
| Walking | Walking_A, Walking_B, Walking_C, Walking_Backwards, Running_A/B, strafes | Covered |
| Sitting | Sit_Chair_Down / Idle / StandUp, Sit_Floor_Down / Idle / StandUp | Covered, with sit-down and stand-up transitions |
| Sleeping | Lie_Down, Lie_Idle, Lie_StandUp | Covered |
| Working | Interact, PickUp, Use_Item, Throw only | **Thin.** No hammering, cooking, carrying, sweeping or digging |
| Eating and drinking | None | **Missing** |
| Fighting | 1-hand and 2-hand melee, dual wield, unarmed punches and kick, block, dodge, hit, death, 1-hand and 2-hand ranged aim / shoot / reload | Covered |
| Talking | None (Idle, Cheer only) | **Missing** |

Where the gaps could be filled:

- **KayKit Character Animations 1.1** (CC0, [itch.io](https://kaylousberg.itch.io/kaykit-character-animations)):
  adds hammering, sawing, chopping, digging, pickaxing, fishing, lockpicking and generic working for the
  newer "Rig_Medium" characters. Its page lists eating and drinking as planned, not included.
  Not yet downloaded or inspected - itch.io cannot be reached from the build environment, so Matt has to
  download it and add it to the repository's `assets-src` hand-off (see DECISIONS.md, open items).
- **Quaternius Universal Animation Library 1 and 2** (CC0, [1](https://quaternius.itch.io/universal-animation-library),
  [2](https://quaternius.itch.io/universal-animation-library-2)): free tiers of 45 and about 40 clips on a
  realistic-proportion rig. Pack 2's free tier lists HARVEST, PLANT_SEED, WALK_CARRY, IDLE_CARRY,
  IDLE_TALKING_PHONE and sword combos. Sitting is listed for pack 1. Neither page mentions eating or drinking.
  Not yet downloaded or inspected for the same reason.
- **Made in code.** Eating, drinking and talking are small upper-body motions on a seated or standing pose.
  They can be authored as short clips on the arm and head bones and layered over Sit_Chair_Idle or Idle.
- **Mixamo** has eating, drinking and talking clips and allows use in commercial games, but, as far as its published terms read, its files are not
  CC0 and may not be redistributed as stand-alone assets, which a public repository effectively does.
  Treated as off limits unless the repository goes private.

## Sound, music, fonts

None yet.

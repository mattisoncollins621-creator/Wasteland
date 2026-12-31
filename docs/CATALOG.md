# Parts catalog

Everything built for the game so far, so a new building, room or street starts from what exists.
Made by `npm run catalog` from `src/models/catalog.js` on 2026-12-31; do not edit by hand.
The grey block is a 1.75 m person for scale. Triangles and draws are before merging (a placed part merges into its
place's draws by material, so a part's own draw count matters little).

Rules for new parts are in [RULES.md](RULES.md); how to build one is in [ART.md](ART.md).

## Buildings

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Pub](catalog/00_pub.jpg) | Pub | `makePub()` | 13.3 x 10.1 x 12.8 | 4,654 | src/models/pub.js. 8 x 7 m, front door at PUB.doorX |
| ![General store](catalog/01_general_store.jpg) | General store | `makeStore()` | 8.5 x 5.8 x 10.4 | 2,343 | src/models/store.js. 6.4 x 7.2 m, awning and shop window |
| ![Company house](catalog/02_company_house.jpg) | Company house | `makeHouse(0)` | 8.5 x 9.0 x 9.1 | 2,879 | src/models/house.js. 7.6 x 6.6 m, two storeys; odd variants mirror the door |
| ![Company house, mirrored](catalog/03_company_house_mirrored.jpg) | Company house, mirrored | `makeHouse(1)` | 8.5 x 9.1 x 9.1 | 2,813 |  |
| ![Visitor center](catalog/04_visitor_center.jpg) | Visitor center | `makeVisitorCenter()` | 11.5 x 6.8 x 14.1 | 1,306 | src/models/visitor.js. 11 x 10 m, brick, columned porch |
| ![Tidal plant](catalog/05_tidal_plant.jpg) | Tidal plant | `makeTidalPlant()` | 15.8 x 9.2 x 12.2 | 4,168 | src/models/tidal.js. 12 x 9 m, turbines on one side |

## Doors and rails

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Plank door](catalog/06_plank_door.jpg) | Plank door | `makeDoor(1.0, 2.2)` | 1.3 x 2.3 x 0.2 | 781 | src/models/door.js. Outside face |
| ![Plank door, inside](catalog/07_plank_door_inside.jpg) | Plank door, inside | `makeDoor(1.0, 2.2, { braced: true })` | 1.3 x 2.3 x 0.2 | 829 | Battens and brace, for inside a room |
| ![Railing](catalog/08_railing.jpg) | Railing | `makeRailing(3)` | 3.0 x 1.1 x 0.1 | 336 | Any length; add an invisible box so people cannot walk through |

## Home

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Cast-iron stove](catalog/09_cast_iron_stove.jpg) | Cast-iron stove | `HM.makeStove(2.4)` | 0.8 x 2.4 x 0.7 | 616 | src/models/home.js. Pipe to the given height at STOVE_PIPE; place it under a chimney |
| ![Kitchen dresser and dry sink](catalog/10_kitchen_dresser_and_dry_sink.jpg) | Kitchen dresser and dry sink | `HM.makeDrySink()` | 1.3 x 1.9 x 0.6 | 696 | 1.2 m wide, against a wall at -z |
| ![Tin bathtub](catalog/11_tin_bathtub.jpg) | Tin bathtub | `HM.makeTinTub()` | 1.7 x 0.5 x 0.8 | 440 | With a bucket |
| ![Privy](catalog/12_privy.jpg) | Privy | `HM.makePrivy()` | 1.5 x 2.4 x 1.7 | 252 | Outhouse, door ajar, front +z |

## Furniture

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Table](catalog/13_table.jpg) | Table | `F.makeTable()` | 0.9 x 0.8 x 0.9 | 180 | src/models/furniture.js. Top at 0.76 m |
| ![Chair](catalog/14_chair.jpg) | Chair | `F.makeChair()` | 0.4 x 1.0 x 0.4 | 156 | Seat 0.45 m, back at -z |
| ![Bar stool](catalog/15_bar_stool.jpg) | Bar stool | `F.makeStool()` | 0.4 x 0.7 x 0.4 | 240 | Seat 0.72 m |
| ![Bench](catalog/16_bench.jpg) | Bench | `F.makeBench()` | 1.3 x 0.9 x 0.3 | 144 | Indoor bench |
| ![Bar](catalog/17_bar.jpg) | Bar | `F.makeBar(3)` | 3.1 x 1.5 x 0.7 | 244 | Any length, top at 1.03 m |
| ![Shelves with bottles](catalog/18_shelves_with_bottles.jpg) | Shelves with bottles | `F.makeShelves(1.6, 2.1)` | 1.6 x 2.3 x 0.3 | 5,296 | Width, height, seed |
| ![Fireplace](catalog/19_fireplace.jpg) | Fireplace | `F.makeFireplace(2, 2.9)` | 2.3 x 2.9 x 1.3 | 264 | Stop its height short of any floor above |
| ![Fire (moves; set at FIRE_SPOT in a fireplace)](catalog/20_fire_moves_set_at_fire_spot_in_a_fireplace.jpg) | Fire (moves; set at FIRE_SPOT in a fireplace) | `F.makeFire()` | 2.3 x 2.9 x 1.3 | 378 | Not merged: flames, embers and light flicker every frame |
| ![Bed](catalog/21_bed.jpg) | Bed | `F.makeBed()` | 1.0 x 1.0 x 2.0 | 156 | Mattress top 0.42 m, head at -z, 1.96 m long |
| ![Ceiling bulb](catalog/22_ceiling_bulb.jpg) | Ceiling bulb | `F.makeCeilingBulb(0.7)` | 0.4 x 0.7 x 0.4 | 364 | Electric bulb under an enamel shade on a cord; the place adds its warm light and glow (interior.js ceilingBulb) |
| ![Double bed](catalog/23_double_bed.jpg) | Double bed | `F.makeDoubleBed()` | 1.5 x 1.0 x 2.0 | 168 | 1.42 m wide, two pillows. A sleep spot each side (x -0.35, +0.35) for a couple, or one for one person |
| ![Chest of drawers](catalog/24_chest_of_drawers.jpg) | Chest of drawers | `F.makeDrawers()` | 0.9 x 0.9 x 0.5 | 120 |  |
| ![Nightstand](catalog/25_nightstand.jpg) | Nightstand | `F.makeNightstand()` | 0.5 x 0.6 x 0.4 | 120 |  |
| ![Chest](catalog/26_chest.jpg) | Chest | `F.makeChest()` | 1.3 x 0.5 x 0.5 | 721 | Its lid opens in the game (src/chests.js): the store, the pub upstairs, the Pruitt house |
| ![Padlock, shut and open](catalog/27_padlock_shut_and_open.jpg) | Padlock, shut and open | `makePadlock({ open })` | 0.2 x 0.1 x 0.1 | 3,542 | src/models/locks.js. 9 cm. Its loop is a piece of its own: `userData.set(0..1)` lets it go |
| ![Lockpicks in their roll](catalog/28_lockpicks_in_their_roll.jpg) | Lockpicks in their roll | `makePickRoll(4), makePick(0..3)` | 0.2 x 0.0 x 0.2 | 764 | src/models/locks.js. Each pick is a piece of its own, 8 cm, and breaks in two |
| ![Lock plate](catalog/29_lock_plate.jpg) | Lock plate | `makeLockPlate()` | 0.1 x 0.1 x 0.0 | 581 | src/models/locks.js. On every door and chest that locks; the round piece turns (src/locks.js) |
| ![What a lock is picked with](catalog/30_what_a_lock_is_picked_with.jpg) | What a lock is picked with | `makeTurner(), makePlug(), makeStaple()` | 0.1 x 0.1 x 0.1 | 525 | src/models/locks.js. The bent bar for the left hand; the round piece that turns; the loop a padlock hangs in |
| ![Folded linen](catalog/31_folded_linen.jpg) | Folded linen | `F.makeLinen()` | 0.4 x 0.0 x 0.3 | 36 | Lies on a chest of drawers, 0.94 up |
| ![Washstand](catalog/32_washstand.jpg) | Washstand | `F.makeWashstand()` | 0.6 x 0.9 x 0.4 | 192 |  |
| ![Barrel](catalog/33_barrel.jpg) | Barrel | `F.makeBarrel()` | 0.6 x 0.8 x 0.6 | 320 |  |
| ![Hanging lantern](catalog/34_hanging_lantern.jpg) | Hanging lantern | `F.makeHangingLantern(1)` | 0.1 x 1.0 x 0.1 | 296 | Hangs from the origin; drop in metres |
| ![Outdoor bench](catalog/35_outdoor_bench.jpg) | Outdoor bench | `F.makeParkBench()` | 2.1 x 1.0 x 0.6 | 360 | Seats at x = +-0.45 |

## Tableware (loose)

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Mug, bowl, plate, bottle, jug, lantern, candle](catalog/36_mug_bowl_plate_bottle_jug_lantern_candle.jpg) | Mug, bowl, plate, bottle, jug, lantern, candle | `F.tableware('mug')` | 1.3 x 0.3 x 0.2 | 1,236 | Each is centred for a physics body and returns its half size |

## Food

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![loaf](catalog/37_loaf.jpg) | loaf | `FOOD.loaf()` | 0.3 x 0.1 x 0.3 | 688 | src/models/food.js: FOOD.loaf(n) has n bites out of it (0 to 3). F.tableware(k) is the loose one, centred |
| ![fresh fish](catalog/38_fresh_fish.jpg) | fresh fish | `FOOD.fresh_fish()` | 0.3 x 0.1 x 0.2 | 340 | src/models/food.js: FOOD.loaf(n) has n bites out of it (0 to 3). F.tableware(k) is the loose one, centred |
| ![salted fish](catalog/39_salted_fish.jpg) | salted fish | `FOOD.salted_fish()` | 0.3 x 0.0 x 0.2 | 316 | src/models/food.js: FOOD.loaf(n) has n bites out of it (0 to 3). F.tableware(k) is the loose one, centred |
| ![smoked fish](catalog/40_smoked_fish.jpg) | smoked fish | `FOOD.smoked_fish()` | 0.2 x 0.0 x 0.1 | 258 | src/models/food.js: FOOD.loaf(n) has n bites out of it (0 to 3). F.tableware(k) is the loose one, centred |
| ![eel pie](catalog/41_eel_pie.jpg) | eel pie | `FOOD.eel_pie()` | 0.2 x 0.1 x 0.2 | 808 | src/models/food.js: FOOD.loaf(n) has n bites out of it (0 to 3). F.tableware(k) is the loose one, centred |
| ![beer](catalog/42_beer.jpg) | beer | `FOOD.beer()` | 0.1 x 0.3 x 0.1 | 476 | src/models/food.js: FOOD.loaf(n) has n bites out of it (0 to 3). F.tableware(k) is the loose one, centred |
| ![Bowl of stew, and a spoon](catalog/43_bowl_of_stew_and_a_spoon.jpg) | Bowl of stew, and a spoon | `FOOD.stew()` | 0.3 x 0.1 x 0.2 | 560 | Set down on the bar, not carried |

## Crates

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Crate](catalog/44_crate.jpg) | Crate | `makeCrate(0.8)` | 0.8 x 0.8 x 0.8 | 336 | src/models/crate.js. Any size |

## Market

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Market stall](catalog/45_market_stall.jpg) | Market stall | `K.makeStall()` | 2.0 x 2.2 x 1.3 | 288 | src/models/market.js. 1.7 m wide, awning 2.15 m |
| ![Handcart](catalog/46_handcart.jpg) | Handcart | `K.makeHandcart()` | 1.0 x 0.8 x 2.2 | 1,092 | Handles to -z |
| ![Body cart](catalog/47_body_cart.jpg) | Body cart | `K.makeBodyCart()` | 0.9 x 0.9 x 2.4 | 1,072 | The Mouton sisters' cart (src/sisters.js): long bed, open at +z, handles to -z at hand height |
| ![Wrapped body](catalog/48_wrapped_body.jpg) | Wrapped body | `K.makeWrapped(1.8)` | 0.6 x 0.3 x 1.8 | 2,288 | Linen and cord, head to +z; userData.show(u, loose) draws it up from the feet |
| ![Net spread for mending](catalog/49_net_spread_for_mending.jpg) | Net spread for mending | `K.makeNetHeap(0.16)` | 1.1 x 0.1 x 1.0 | 720 | 1: with a fold of it raised to the hand (src/work.js) |
| ![Drying rack with nets](catalog/50_drying_rack_with_nets.jpg) | Drying rack with nets | `K.makeDryingRack()` | 2.2 x 2.0 x 1.1 | 608 | Nets see-through; fish on hooks |
| ![Lobster pots](catalog/51_lobster_pots.jpg) | Lobster pots | `K.makeLobsterPots()` | 1.1 x 0.6 x 0.9 | 1,508 | Three, stacked |
| ![Crates and sacks](catalog/52_crates_and_sacks.jpg) | Crates and sacks | `K.makeCargoStack()` | 1.3 x 1.0 x 0.9 | 1,712 | Rope coil on top |
| ![Mooring bollard](catalog/53_mooring_bollard.jpg) | Mooring bollard | `K.makeBollard()` | 0.6 x 0.6 x 0.6 | 584 | On a timber plinth, rope wound round |
| ![Workbench](catalog/54_workbench.jpg) | Workbench | `makeWorkbench()` | 1.6 x 1.1 x 0.8 | 528 | src/models/workbench.js. Top at 0.88 m; you stand on its +z side (D-141) |
| ![Repair kit (loose)](catalog/55_repair_kit_loose.jpg) | Repair kit (loose) | `makeMendingKit()` | 0.2 x 0.1 x 0.1 | 456 | Centred for a physics body, with its half size |

## Guns

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![revolver (loose)](catalog/56_revolver_loose.jpg) | revolver (loose) | `looseGun('revolver')` | 0.1 x 0.0 x 0.2 | 12 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![shotgun (loose)](catalog/57_shotgun_loose.jpg) | shotgun (loose) | `looseGun('shotgun')` | 0.2 x 0.1 x 1.1 | 1,024 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![hunting rifle (loose)](catalog/58_hunting_rifle_loose.jpg) | hunting rifle (loose) | `looseGun('hunting_rifle')` | 0.2 x 0.1 x 1.1 | 944 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![lever rifle (loose)](catalog/59_lever_rifle_loose.jpg) | lever rifle (loose) | `looseGun('lever_rifle')` | 0.2 x 0.0 x 0.9 | 910 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![sawed off (loose)](catalog/60_sawed_off_loose.jpg) | sawed off (loose) | `looseGun('sawed_off')` | 0.2 x 0.1 x 0.5 | 1,006 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![homemade gun (loose)](catalog/61_homemade_gun_loose.jpg) | homemade gun (loose) | `looseGun('homemade_gun')` | 0.2 x 0.1 x 0.3 | 810 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![speargun (loose)](catalog/62_speargun_loose.jpg) | speargun (loose) | `looseGun('speargun')` | 0.2 x 0.0 x 0.9 | 698 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![flare gun (loose)](catalog/63_flare_gun_loose.jpg) | flare gun (loose) | `looseGun('flare_gun')` | 0.1 x 0.0 x 0.2 | 706 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![company pistol (loose)](catalog/64_company_pistol_loose.jpg) | company pistol (loose) | `looseGun('company_pistol')` | 0.1 x 0.1 x 0.2 | 694 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![watch shotgun (loose)](catalog/65_watch_shotgun_loose.jpg) | watch shotgun (loose) | `looseGun('watch_shotgun')` | 0.2 x 0.1 x 1.1 | 394 | src/guns.js: on its side, centred for a physics body (D-142) |
| ![ammo box](catalog/66_ammo_box.jpg) | ammo box | `makeAmmo('ammo_box')` | 0.1 x 0.1 x 0.1 | 292 | src/models/ammo.js: centred for a physics body (D-142) |
| ![shell bundle](catalog/67_shell_bundle.jpg) | shell bundle | `makeAmmo('shell_bundle')` | 0.0 x 0.1 x 0.0 | 928 | src/models/ammo.js: centred for a physics body (D-142) |
| ![rifle strip](catalog/68_rifle_strip.jpg) | rifle strip | `makeAmmo('rifle_strip')` | 0.1 x 0.0 x 0.1 | 1,172 | src/models/ammo.js: centred for a physics body (D-142) |
| ![company tin](catalog/69_company_tin.jpg) | company tin | `makeAmmo('company_tin')` | 0.1 x 0.0 x 0.1 | 550 | src/models/ammo.js: centred for a physics body (D-142) |
| ![flare pair](catalog/70_flare_pair.jpg) | flare pair | `makeAmmo('flare_pair')` | 0.1 x 0.0 x 0.1 | 484 | src/models/ammo.js: centred for a physics body (D-142) |
| ![spear bundle](catalog/71_spear_bundle.jpg) | spear bundle | `makeAmmo('spear_bundle')` | 0.1 x 0.0 x 0.8 | 984 | src/models/ammo.js: centred for a physics body (D-142) |
| ![One rifle round](catalog/72_one_rifle_round.jpg) | One rifle round | `makeRound('rifle_rounds')` | 0.0 x 0.0 x 0.1 | 216 | src/models/ammo.js: along -z, its back at the origin; spent: its empty case |
| ![One spear (loose)](catalog/73_one_spear_loose.jpg) | One spear (loose) | `looseRound('spears')` | 0.0 x 0.0 x 0.8 | 88 | src/models/ammo.js |

## Camp

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Camp fire, and its flames (they move)](catalog/74_camp_fire_and_its_flames_they_move.jpg) | Camp fire, and its flames (they move) | `CP.makeCampfire()` | 1.2 x 0.8 x 1.1 | 634 | src/models/camp.js (D-155). makeCampFlames() has no light of its own |
| ![Plank table with a blanket](catalog/75_plank_table_with_a_blanket.jpg) | Plank table with a blanket | `CP.makeCampTable()` | 1.7 x 0.8 x 0.6 | 460 | CAMP_TABLE: 1.7 by 0.62 m, 0.8 up; its trader stands at -z |
| ![Lean-to and bedroll](catalog/76_lean_to_and_bedroll.jpg) | Lean-to and bedroll | `CP.makeLeanTo()` | 2.9 x 1.6 x 2.3 | 348 | Open at +z |
| ![Stew pot](catalog/77_stew_pot.jpg) | Stew pot | `CP.makeStewPot()` | 0.3 x 0.5 x 0.3 | 712 | Lottie's, on the hearth |
| ![Chalkboard](catalog/78_chalkboard.jpg) | Chalkboard | `CP.makeChalkboard([['Eel pie', 5]])` | 1.1 x 0.8 x 0.1 | 86 | rows of [what, price]; its middle at the origin |

## Street

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Iron lamp post](catalog/79_iron_lamp_post.jpg) | Iron lamp post | `S.makeLampPost()` | 0.6 x 3.6 x 0.6 | 440 | src/models/street.js. 3.2 m |
| ![Lantern post](catalog/80_lantern_post.jpg) | Lantern post | `S.makeLanternPost()` | 1.2 x 3.0 x 0.4 | 504 | 3 m, lantern hangs at +x |
| ![Quay ladder](catalog/81_quay_ladder.jpg) | Quay ladder | `S.makeLadder(2.6)` | 0.5 x 3.1 x 0.2 | 204 | Iron ladder down a quay wall into the water, for climbing out after a swim |
| ![Picket fence](catalog/82_picket_fence.jpg) | Picket fence | `S.makePicketFence(3)` | 3.0 x 1.0 x 0.1 | 408 | Any length |
| ![Plank fence with gate](catalog/83_plank_fence_with_gate.jpg) | Plank fence with gate | `S.makePlankFence(4)` | 4.0 x 1.5 x 0.2 | 420 | Any length; gate: false for none |
| ![Signpost](catalog/84_signpost.jpg) | Signpost | `S.makeSignpost()` | 1.7 x 2.5 x 0.2 | 120 | Blank boards for names painted in code |
| ![Rain barrel](catalog/85_rain_barrel.jpg) | Rain barrel | `S.makeRainBarrel()` | 0.6 x 0.8 x 0.7 | 368 |  |

## Harbor

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Rowboat](catalog/86_rowboat.jpg) | Rowboat | `B.makeRowboat()` | 1.5 x 0.7 x 4.2 | 1,672 | src/models/boats.js. Origin at the waterline |
| ![Work boat](catalog/87_work_boat.jpg) | Work boat | `B.makeWorkBoat()` | 5.4 x 4.6 x 8.1 | 1,532 | Origin at the waterline |
| ![Buoy](catalog/88_buoy.jpg) | Buoy | `B.makeBuoy()` | 0.9 x 1.3 x 0.9 | 252 | Origin at the waterline (shown lifted out of the water here) |

## Signs and posters

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Pub sign](catalog/89_pub_sign.jpg) | Pub sign | `G.makeBeamSign('sign_pub')` | 0.6 x 0.8 x 0.0 | 16 | src/models/signs.js. Hangs under a beam. Any sign name works in either holder |
| ![Store sign (scales)](catalog/90_store_sign_scales.jpg) | Store sign (scales) | `G.makeBracketSign('sign_store')` | 0.1 x 0.8 x 1.0 | 52 | On an iron bracket out of a wall |
| ![Clinic sign (mortar)](catalog/91_clinic_sign_mortar.jpg) | Clinic sign (mortar) | `G.makeBracketSign('sign_clinic')` | 0.1 x 0.8 x 1.0 | 52 | Not placed yet |
| ![Harbor sign (anchor)](catalog/92_harbor_sign_anchor.jpg) | Harbor sign (anchor) | `G.makeBracketSign('sign_harbor')` | 0.1 x 0.8 x 1.0 | 52 |  |
| ![Mechanic sign (gear)](catalog/93_mechanic_sign_gear.jpg) | Mechanic sign (gear) | `G.makeBracketSign('sign_mechanic')` | 0.1 x 0.8 x 1.0 | 52 | Not placed yet |
| ![Betty poster](catalog/94_betty_poster.jpg) | Betty poster | `G.makePoster('betty_poster', 0.8)` | 0.6 x 0.8 x 0.0 | 2 | Pasted on a wall |
| ![Cult banner on a post arm](catalog/95_cult_banner_on_a_post_arm.jpg) | Cult banner on a post arm | `G.makePostBanner('cult_banner')` | 0.1 x 1.3 x 1.3 | 216 | Clamp it to a post; keep it off sage walls |
| ![Banner on a wall pole](catalog/96_banner_on_a_wall_pole.jpg) | Banner on a wall pole | `G.makeBanner('cult_banner')` | 1.3 x 1.4 x 0.1 | 50 | For walls that are not sage green |
| ![Company sun](catalog/97_company_sun.jpg) | Company sun | `G.picture('company_logo', 1)` | 1.0 x 1.0 x 0.0 | 2 | Any flat picture in the atlas |
| ![Rug](catalog/98_rug.jpg) | Rug | `G.makeRug(1.6)` | 1.6 x 0.0 x 1.1 | 2 | Lies on a floor |

## Wear marks

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Grime](catalog/99_grime.jpg) | Grime | `G.wearMark('grime', 1.5)` | 1.5 x 1.1 x 0.0 | 2 | Or G.wallGrime(w, d) along a whole building |
| ![Rust streaks](catalog/100_rust_streaks.jpg) | Rust streaks | `G.wearMark('rust_streaks', 1)` | 1.0 x 1.0 x 0.0 | 2 |  |
| ![Moss](catalog/101_moss.jpg) | Moss | `G.wearMark('moss', 1)` | 1.0 x 1.0 x 0.0 | 2 |  |
| ![Salt crust](catalog/102_salt_crust.jpg) | Salt crust | `G.wearMark('salt', 1.2)` | 1.2 x 1.3 x 0.0 | 2 |  |
| ![Water ring](catalog/103_water_ring.jpg) | Water ring | `G.wearMark('water_ring', 0.6)` | 0.6 x 0.0 x 0.6 | 2 | On tables and floors: rotation.x = -PI / 2 |
| ![Mud](catalog/104_mud.jpg) | Mud | `G.wearMark('mud', 1.2)` | 1.2 x 0.0 x 1.2 | 2 | On the ground |

## Nature (pack, repainted)

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Trees](catalog/105_trees.jpg) | Trees | `prop('CommonTree_1')` | 16.2 x 5.6 x 7.0 | 7,432 | src/props.js. Quaternius Ultimate Nature (CC0). Place with tree: true so the overlap check treats trunk and crown apart |
| ![Bush, rocks, stump, log](catalog/106_bush_rocks_stump_log.jpg) | Bush, rocks, stump, log | `prop('Bush_1')` | 12.7 x 2.5 x 4.6 | 2,063 |  |

## Statues

| Picture | Part | Call | Size (m) | Triangles | Notes |
| --- | --- | --- | --- | --- | --- |
| ![Bountiful Betty](catalog/107_bountiful_betty.jpg) | Bountiful Betty | `prop('betty')` | 1.5 x 3.4 x 1.7 | 8,994 | Meshy shape painted by tools/fit_statue.py |

## Textures and materials

Every surface uses a material from `src/models/materials.js`. Trim, paint, concrete, metal and cloth tile by size on their own.

| Texture | File | Materials that use it |
| --- | --- | --- |
| ![bark_moss.jpg](catalog/tex_bark_moss.jpg) | `bark_moss.jpg` | M.bark() |
| ![beach_shingle.jpg](catalog/tex_beach_shingle.jpg) | `beach_shingle.jpg` | M.beach() |
| ![boards_grey.jpg](catalog/tex_boards_grey.jpg) | `boards_grey.jpg` | M.boards(), M.barrelWood() |
| ![brick_red.jpg](catalog/tex_brick_red.jpg) | `brick_red.jpg` | M.brick() |
| ![cloth.jpg](catalog/tex_cloth.jpg) | `cloth.jpg` | M.linen(), M.blanket(), M.leather() |
| ![clouds.png](catalog/tex_clouds.jpg) | `clouds.png` | used directly in code |
| ![cobbles.jpg](catalog/tex_cobbles.jpg) | `cobbles.jpg` | M.cobbles() |
| ![concrete_panels.jpg](catalog/tex_concrete_panels.jpg) | `concrete_panels.jpg` | M.concrete(), M.stone(), M.slab() |
| ![crate_side.jpg](catalog/tex_crate_side.jpg) | `crate_side.jpg` | used directly in code |
| ![dirt_road.jpg](catalog/tex_dirt_road.jpg) | `dirt_road.jpg` | M.dirt() |
| ![dock_planks.jpg](catalog/tex_dock_planks.jpg) | `dock_planks.jpg` | M.planks(), M.woodTop(), M.floorBoards() |
| ![floor_tiles_concrete.jpg](catalog/tex_floor_tiles_concrete.jpg) | `floor_tiles_concrete.jpg` | M.tileConcrete() |
| ![floor_tiles_hex.jpg](catalog/tex_floor_tiles_hex.jpg) | `floor_tiles_hex.jpg` | M.hexTile() |
| ![floorboards_painted.jpg](catalog/tex_floorboards_painted.jpg) | `floorboards_painted.jpg` | M.floorPainted() |
| ![grass_dry.jpg](catalog/tex_grass_dry.jpg) | `grass_dry.jpg` | M.grassDry() |
| ![grass_wet.jpg](catalog/tex_grass_wet.jpg) | `grass_wet.jpg` | M.grassWet() |
| ![leaves_dusty.jpg](catalog/tex_leaves_dusty.jpg) | `leaves_dusty.jpg` | M.leaves(), M.leavesCore() |
| ![paving_check.jpg](catalog/tex_paving_check.jpg) | `paving_check.jpg` | M.paving() |
| ![plaster_cream.jpg](catalog/tex_plaster_cream.jpg) | `plaster_cream.jpg` | M.plasterCream() |
| ![plaster_green.jpg](catalog/tex_plaster_green.jpg) | `plaster_green.jpg` | M.plaster() |
| ![quay_stone.jpg](catalog/tex_quay_stone.jpg) | `quay_stone.jpg` | M.quay() |
| ![rock_lichen.jpg](catalog/tex_rock_lichen.jpg) | `rock_lichen.jpg` | M.rock(), M.soot() |
| ![shingles.jpg](catalog/tex_shingles.jpg) | `shingles.jpg` | M.shingles() |
| ![siding_cream.jpg](catalog/tex_siding_cream.jpg) | `siding_cream.jpg` | M.siding() |
| ![steel_green_rust.jpg](catalog/tex_steel_green_rust.jpg) | `steel_green_rust.jpg` | M.steel(), M.iron() |
| ![tin_rusted.jpg](catalog/tex_tin_rusted.jpg) | `tin_rusted.jpg` | M.tin(), M.rust() |
| ![trim_sage.jpg](catalog/tex_trim_sage.jpg) | `trim_sage.jpg` | M.sage(), M.sageDark(), M.greenPaint(), M.greenPaintDark() |
| ![trim_wood.jpg](catalog/tex_trim_wood.jpg) | `trim_wood.jpg` | M.drift(), M.driftDark(), M.cream(), M.bleached() |
| ![wallpaper_company.jpg](catalog/tex_wallpaper_company.jpg) | `wallpaper_company.jpg` | M.wallpaper() |
| ![window_4pane.jpg](catalog/tex_window_4pane.jpg) | `window_4pane.jpg` | used directly in code |

Painted in code (no file): shop window, sash window, awning stripes, leaf cards, glass, hull paint.

Signs, posters, the rug and wear marks come from two atlases made by `tools/cutout.py`: `signs.png` and `decals.png`.

## Size chart

Heights a part must have so people fit it (people are 1.80 m, women shown at 1.68 m). Checked every time this
catalog is built; a part outside its range fails the build of the catalog.

| Part | Allowed height | Measured | Why | |
| --- | --- | --- | --- | --- |
| Plank door | 2.1 to 2.4 m | 2.3 m | opening 2.2 m with its frame | ok |
| Plank door, inside | 2.1 to 2.4 m | 2.3 m | as the outside door | ok |
| Table | 0.72 to 0.82 m | 0.8 m | top at 0.76, a little more for the legs and lip | ok |
| Chair | 0.85 to 1.05 m | 1 m | seat 0.45, back to about 1 m | ok |
| Bar stool | 0.6 to 0.8 m | 0.7 m | seat for the bar | ok |
| Bar | 1 to 1.6 m | 1.5 m | counter about 1.05 m, rail and shelf above | ok |
| Bed | 0.8 to 1.1 m | 1 m | mattress 0.42, headboard to 1 m | ok |
| Double bed | 0.8 to 1.1 m | 1 m | as the bed, 1.42 m wide | ok |
| Barrel | 0.7 to 0.95 m | 0.8 m | waist height | ok |
| Crate | 0.75 to 0.85 m | 0.8 m | makeCrate(0.8) | ok |
| Market stall | 2 to 2.3 m | 2.2 m | awning clears a head | ok |
| Handcart | 0.7 to 1 m | 0.8 m | box at hip height | ok |
| Mooring bollard | 0.5 to 0.75 m | 0.6 m | knee height on its plinth | ok |
| Iron lamp post | 3 to 3.8 m | 3.6 m | lantern above head height | ok |
| Lantern post | 2.8 to 3.2 m | 3 m | lantern clears a head | ok |
| Picket fence | 0.9 to 1.2 m | 1 m | waist to chest | ok |
| Signpost | 2.2 to 2.8 m | 2.5 m | signs above head height | ok |
| Rain barrel | 0.7 to 0.95 m | 0.8 m | waist height | ok |

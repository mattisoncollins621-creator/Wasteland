// THE list of every part built for the game, so a new building or room starts from what exists.
// `npm run catalog` renders each one and writes docs/CATALOG.md (pictures, sizes, triangles, how to call it).
// Add a new part here when you add its builder; the catalog check in tools/lint.mjs fails if a builder is missing.
import * as THREE from 'three';
import { FOOD, spoon } from './food.js';
import { makePub } from './pub.js';
import { makeStore } from './store.js';
import { makeHouse } from './house.js';
import { makeVisitorCenter } from './visitor.js';
import { makeTidalPlant } from './tidal.js';
import { makeCrate } from './crate.js';
import { makeDoor, makeRailing } from './door.js';
import { makeBasket, makePump, makeTowel, pumpAt, pumpHandle, tubWater, TUB } from './wash.js';
import { makePadlock, makePick, makePickRoll, makeLockPlate, makePlug, makeStaple, makeTurner, rollPlaces } from './locks.js';
import * as F from './furniture.js';
import * as S from './street.js';
import * as B from './boats.js';
import * as G from './signs.js';
import * as K from './market.js';
import * as HM from './home.js';
import * as CP from './camp.js';
import { makeWorkbench, makeMendingKit } from './workbench.js';
import { FOUND_KINDS, makeAmmo, makeRound, looseRound } from './ammo.js';
import { GUN_KINDS, looseGun } from '../guns.js';
import { loadProps, prop } from '../props.js';

const wall = (obj, h = 1.6) => { const g = new THREE.Group(); obj.position.y = h; g.add(obj); return g; };
const lying = (obj) => { obj.rotation.x = -Math.PI / 2; obj.position.y = 0.02; const g = new THREE.Group(); g.add(obj); return g; };

export const CATALOG = [
  // [group, name, how to call it, make, note]
  ['Buildings', 'Pub', 'makePub()', makePub, 'src/models/pub.js. 8 x 7 m, front door at PUB.doorX'],
  ['Buildings', 'General store', 'makeStore()', makeStore, 'src/models/store.js. 6.4 x 7.2 m, awning and shop window'],
  ['Buildings', 'Company house', 'makeHouse(0)', () => makeHouse(0), 'src/models/house.js. 7.6 x 6.6 m, two storeys; odd variants mirror the door'],
  ['Buildings', 'Company house, mirrored', 'makeHouse(1)', () => makeHouse(1), ''],
  ['Buildings', 'Visitor center', 'makeVisitorCenter()', makeVisitorCenter, 'src/models/visitor.js. 11 x 10 m, brick, columned porch'],
  ['Buildings', 'Tidal plant', 'makeTidalPlant()', makeTidalPlant, 'src/models/tidal.js. 12 x 9 m, turbines on one side'],
  ['Doors and rails', 'Plank door', 'makeDoor(1.0, 2.2)', () => makeDoor(1.0, 2.2), 'src/models/door.js. Outside face'],
  ['Doors and rails', 'Plank door, inside', 'makeDoor(1.0, 2.2, { braced: true })', () => makeDoor(1.0, 2.2, { braced: true }), 'Battens and brace, for inside a room'],
  ['Doors and rails', 'Railing', 'makeRailing(3)', () => makeRailing(3), 'Any length; add an invisible box so people cannot walk through'],
  ['Home', 'Cast-iron stove', 'HM.makeStove(2.4)', () => HM.makeStove(2.4), 'src/models/home.js. Pipe to the given height at STOVE_PIPE; place it under a chimney'],
  ['Home', 'Kitchen dresser and dry sink', 'HM.makeDrySink()', HM.makeDrySink, '1.2 m wide, against a wall at -z'],
  ['Home', 'Tin bathtub', 'HM.makeTinTub()', HM.makeTinTub, 'With a bucket'],
  ['Home', 'Tin bathtub, filled', 'HM.makeTinTub(), tubWater()', () => { const g = new THREE.Group(), w = tubWater(); w.position.y = TUB.high; g.add(HM.makeTinTub(), w); return g; }, 'Soapy water in it (src/washing.js)'],
  ['Home', 'Laundry basket', 'makeBasket()', makeBasket, 'Lottie\'s, by the bath room door'],
  ['Home', 'Towel on a peg', 'makeTowel()', makeTowel, 'In Lottie\'s bath room'],
  ['Street', 'The pump', 'makePump(), pumpHandle()', () => { const g = new THREE.Group(), h = pumpHandle(); pumpAt(h, 0.4); g.add(makePump(), h); return g; }, 'In the square; its handle moves (src/washing.js)'],
  ['Home', 'Privy', 'HM.makePrivy()', HM.makePrivy, 'Outhouse, door ajar, front +z'],
  ['Furniture', 'Table', 'F.makeTable()', F.makeTable, 'src/models/furniture.js. Top at 0.76 m'],
  ['Furniture', 'Chair', 'F.makeChair()', F.makeChair, 'Seat 0.45 m, back at -z'],
  ['Furniture', 'Bar stool', 'F.makeStool()', F.makeStool, 'Seat 0.72 m'],
  ['Furniture', 'Bench', 'F.makeBench()', F.makeBench, 'Indoor bench'],
  ['Furniture', 'Bar', 'F.makeBar(3)', () => F.makeBar(3), 'Any length, top at 1.03 m'],
  ['Furniture', 'Shelves with bottles', 'F.makeShelves(1.6, 2.1)', () => F.makeShelves(1.6, 2.1), 'Width, height, seed'],
  ['Furniture', 'Fireplace', 'F.makeFireplace(2, 2.9)', () => F.makeFireplace(2, 2.9), 'Stop its height short of any floor above'],
  ['Furniture', 'Fire (moves; set at FIRE_SPOT in a fireplace)', 'F.makeFire()', () => { const g = F.makeFireplace(2, 2.9), f = F.makeFire(); f.tick(1); f.object.position.set(...F.FIRE_SPOT); g.add(f.object); return g; }, 'Not merged: flames, embers and light flicker every frame'],
  ['Furniture', 'Bed', 'F.makeBed()', () => F.makeBed(), 'Mattress top 0.42 m, head at -z, 1.96 m long'],
  ['Furniture', 'Ceiling bulb', 'F.makeCeilingBulb(0.7)', () => F.makeCeilingBulb(0.7), 'Electric bulb under an enamel shade on a cord; the place adds its warm light and glow (interior.js ceilingBulb)'],
  ['Furniture', 'Double bed', 'F.makeDoubleBed()', F.makeDoubleBed, '1.42 m wide, two pillows. A sleep spot each side (x -0.35, +0.35) for a couple, or one for one person'],
  ['Furniture', 'Chest of drawers', 'F.makeDrawers()', F.makeDrawers, ''],
  ['Furniture', 'Nightstand', 'F.makeNightstand()', F.makeNightstand, ''],
  ['Furniture', 'Chest', 'F.makeChest()', () => F.makeChest(), 'Its lid opens in the game (src/chests.js): the store, the pub upstairs, the Pruitt house'],
  ['Furniture', 'Padlock, shut and open', 'makePadlock({ open })', () => { const g = new THREE.Group(); [0, 1].forEach((o, i) => { const p = makePadlock({ open: o }); p.position.set(i * 0.1, 0.1, 0); g.add(p); }); return g; }, 'src/models/locks.js. 9 cm. Its loop is a piece of its own: `userData.set(0..1)` lets it go'],
  ['Furniture', 'Lockpicks in their roll', 'makePickRoll(4), makePick(0..3)', () => { const g = new THREE.Group(); g.add(makePickRoll(4)); rollPlaces(4).forEach(([x, y], i) => { const p = makePick(i); p.rotation.x = -Math.PI / 2; p.position.set(x, y, 0.052); g.add(p); }); return g; }, 'src/models/locks.js. Each pick is a piece of its own, 8 cm, and breaks in two'],
  ['Furniture', 'Lock plate', 'makeLockPlate()', () => { const g = new THREE.Group(), p = makeLockPlate(); p.position.y = 0.06; g.add(p); return g; }, 'src/models/locks.js. On every door and chest that locks; the round piece turns (src/locks.js)'],
  ['Furniture', 'What a lock is picked with', 'makeTurner(), makePlug(), makeStaple()', () => { const g = new THREE.Group(); [makeTurner(), makePlug(), makeStaple()].forEach((m, i) => { m.position.set(i * 0.05 - 0.05, i ? 0.05 : 0.02, 0); g.add(m); }); return g; }, 'src/models/locks.js. The bent bar for the left hand; the round piece that turns; the loop a padlock hangs in'],
  ['Furniture', 'Folded linen', 'F.makeLinen()', F.makeLinen, 'Lies on a chest of drawers, 0.94 up'],
  ['Furniture', 'Washstand', 'F.makeWashstand()', F.makeWashstand, ''],
  ['Furniture', 'Barrel', 'F.makeBarrel()', F.makeBarrel, ''],
  ['Furniture', 'Hanging lantern', 'F.makeHangingLantern(1)', () => wall(F.makeHangingLantern(1), 2.2), 'Hangs from the origin; drop in metres'],
  ['Furniture', 'Outdoor bench', 'F.makeParkBench()', F.makeParkBench, 'Seats at x = +-0.45'],
  ['Tableware (loose)', 'Mug, bowl, plate, bottle, jug, lantern, candle', "F.tableware('mug')", () => {
    const g = new THREE.Group();
    ['mug', 'bowl', 'plate', 'bottle', 'jug', 'lantern', 'candle'].forEach((k, i) => { const { mesh, half } = F.tableware(k); mesh.position.set(i * 0.2, half[1], 0); g.add(mesh); });
    return g;
  }, 'Each is centred for a physics body and returns its half size'],
  ...['loaf', 'fresh_fish', 'salted_fish', 'smoked_fish', 'eel_pie', 'beer'].map((k) => ['Food', k.replace(/_/g, ' '), `FOOD.${k}()`, () => FOOD[k](), 'src/models/food.js: FOOD.loaf(n) has n bites out of it (0 to 3). F.tableware(k) is the loose one, centred']),
  ['Food', 'Bowl of stew, and a spoon', 'FOOD.stew()', () => { const g = FOOD.stew(), s = spoon(); s.position.set(0.05, 0.055, 0.02); s.rotation.z = -1.1; g.add(s); return g; }, 'Set down on the bar, not carried'],
  ['Crates', 'Crate', 'makeCrate(0.8)', () => makeCrate(0.8), 'src/models/crate.js. Any size'],
  ['Market', 'Market stall', 'K.makeStall()', K.makeStall, 'src/models/market.js. 1.7 m wide, awning 2.15 m'],
  ['Market', 'Handcart', 'K.makeHandcart()', K.makeHandcart, 'Handles to -z'],
  ['Market', 'Body cart', 'K.makeBodyCart()', K.makeBodyCart, 'The Mouton sisters\' cart (src/sisters.js): long bed, open at +z, handles to -z at hand height'],
  ['Market', 'Wrapped body', 'K.makeWrapped(1.8)', () => K.makeWrapped(1.8), 'Linen and cord, head to +z; userData.show(u, loose) draws it up from the feet'],
  ['Market', 'Net spread for mending', 'K.makeNetHeap(0.16)', () => K.makeNetHeap(0.16), '1: with a fold of it raised to the hand (src/work.js)'],
  ['Market', 'Drying rack with nets', 'K.makeDryingRack()', K.makeDryingRack, 'Nets see-through; fish on hooks'],
  ['Market', 'Lobster pots', 'K.makeLobsterPots()', K.makeLobsterPots, 'Three, stacked'],
  ['Market', 'Crates and sacks', 'K.makeCargoStack()', K.makeCargoStack, 'Rope coil on top'],
  ['Market', 'Mooring bollard', 'K.makeBollard()', K.makeBollard, 'On a timber plinth, rope wound round'],
  ['Market', 'Workbench', 'makeWorkbench()', makeWorkbench, 'src/models/workbench.js. Top at 0.88 m; you stand on its +z side (D-141)'],
  ['Market', 'Repair kit (loose)', 'makeMendingKit()', () => { const { mesh, half } = makeMendingKit(); mesh.position.y = half[1]; return mesh; }, 'Centred for a physics body, with its half size'],
  ...GUN_KINDS.map((k) => ['Guns', `${k.replace(/_/g, ' ')} (loose)`, `looseGun('${k}')`, () => { const { mesh, half } = looseGun(k); mesh.position.y = half[1]; return mesh; }, 'src/guns.js: on its side, centred for a physics body (D-142)']),
  ...FOUND_KINDS.map((k) => ['Guns', `${k.replace(/_/g, ' ')}`, `makeAmmo('${k}')`, () => { const { mesh, half } = makeAmmo(k); mesh.position.y = half[1]; return mesh; }, 'src/models/ammo.js: centred for a physics body (D-142)']),
  ['Guns', 'One rifle round', "makeRound('rifle_rounds')", () => makeRound('rifle_rounds'), 'src/models/ammo.js: along -z, its back at the origin; spent: its empty case'],
  ['Guns', 'One spear (loose)', "looseRound('spears')", () => looseRound('spears').mesh, 'src/models/ammo.js'],
  ['Camp', 'Camp fire, and its flames (they move)', 'CP.makeCampfire()', () => { const g = CP.makeCampfire(), f = CP.makeCampFlames(); f.tick(1); g.add(f.object); return g; }, 'src/models/camp.js (D-155). makeCampFlames() has no light of its own'],
  ['Camp', 'Plank table with a blanket', 'CP.makeCampTable()', CP.makeCampTable, 'CAMP_TABLE: 1.7 by 0.62 m, 0.8 up; its trader stands at -z'],
  ['Camp', 'Lean-to and bedroll', 'CP.makeLeanTo()', CP.makeLeanTo, 'Open at +z'],
  ['Camp', 'Stew pot', 'CP.makeStewPot()', CP.makeStewPot, 'Lottie\'s, on the hearth'],
  ['Camp', 'Chalkboard', "CP.makeChalkboard([['Eel pie', 5]])", () => wall(CP.makeChalkboard([['Bowl of stew', 4], ['Eel pie', 5], ['Saltwheat beer', 2]]), 1.2), 'rows of [what, price]; its middle at the origin'],
  ['Street', 'Iron lamp post', 'S.makeLampPost()', S.makeLampPost, 'src/models/street.js. 3.2 m'],
  ['Street', 'Lantern post', 'S.makeLanternPost()', S.makeLanternPost, '3 m, lantern hangs at +x'],
  ['Street', 'Quay ladder', 'S.makeLadder(2.6)', () => S.makeLadder(2.6), 'Iron ladder down a quay wall into the water, for climbing out after a swim'],
  ['Street', 'Picket fence', 'S.makePicketFence(3)', () => S.makePicketFence(3), 'Any length'],
  ['Street', 'Plank fence with gate', 'S.makePlankFence(4)', () => S.makePlankFence(4), 'Any length; gate: false for none'],
  ['Street', 'Signpost', 'S.makeSignpost()', S.makeSignpost, 'Blank boards for names painted in code'],
  ['Street', 'Rain barrel', 'S.makeRainBarrel()', S.makeRainBarrel, ''],
  ['Harbor', 'Rowboat', 'B.makeRowboat()', () => wall(B.makeRowboat(), 0.35), 'src/models/boats.js. Origin at the waterline'],
  ['Harbor', 'Work boat', 'B.makeWorkBoat()', () => wall(B.makeWorkBoat(), 0.6), 'Origin at the waterline'],
  ['Harbor', 'Buoy', 'B.makeBuoy()', () => wall(B.makeBuoy(), 0.4), 'Origin at the waterline (shown lifted out of the water here)'],
  ['Signs and posters', 'Pub sign', "G.makeBeamSign('sign_pub')", () => wall(G.makeBeamSign('sign_pub'), 2.4), "src/models/signs.js. Hangs under a beam. Any sign name works in either holder"],
  ['Signs and posters', 'Store sign (scales)', "G.makeBracketSign('sign_store')", () => wall(G.makeBracketSign('sign_store'), 2.4), 'On an iron bracket out of a wall'],
  ['Signs and posters', 'Clinic sign (mortar)', "G.makeBracketSign('sign_clinic')", () => wall(G.makeBracketSign('sign_clinic'), 2.4), 'Not placed yet'],
  ['Signs and posters', 'Harbor sign (anchor)', "G.makeBracketSign('sign_harbor')", () => wall(G.makeBracketSign('sign_harbor'), 2.4), ''],
  ['Signs and posters', 'Mechanic sign (gear)', "G.makeBracketSign('sign_mechanic')", () => wall(G.makeBracketSign('sign_mechanic'), 2.4), 'Not placed yet'],
  ['Signs and posters', 'Betty poster', "G.makePoster('betty_poster', 0.8)", () => wall(G.makePoster('betty_poster', 0.8), 1.5), 'Pasted on a wall'],
  ['Signs and posters', 'Cult banner on a post arm', "G.makePostBanner('cult_banner')", () => wall(G.makePostBanner('cult_banner'), 2.7), 'Clamp it to a post; keep it off sage walls'],
  ['Signs and posters', 'Banner on a wall pole', "G.makeBanner('cult_banner')", () => wall(G.makeBanner('cult_banner', 1.35), 3), 'For walls that are not sage green'],
  ['Signs and posters', 'Company sun', "G.picture('company_logo', 1)", () => wall(G.picture('company_logo', 1), 1.5), 'Any flat picture in the atlas'],
  ['Signs and posters', 'Rug', 'G.makeRug(1.6)', () => G.makeRug(1.6), 'Lies on a floor'],
  ['Wear marks', 'Grime', "G.wearMark('grime', 1.5)", () => wall(G.wearMark('grime', 1.5), 0.6), 'Or G.wallGrime(w, d) along a whole building'],
  ['Wear marks', 'Rust streaks', "G.wearMark('rust_streaks', 1)", () => wall(G.wearMark('rust_streaks', 1), 1.0), ''],
  ['Wear marks', 'Moss', "G.wearMark('moss', 1)", () => wall(G.wearMark('moss', 1), 0.6), ''],
  ['Wear marks', 'Salt crust', "G.wearMark('salt', 1.2)", () => wall(G.wearMark('salt', 1.2), 0.6), ''],
  ['Wear marks', 'Water ring', "G.wearMark('water_ring', 0.6)", () => lying(G.wearMark('water_ring', 0.6)), 'On tables and floors: rotation.x = -PI / 2'],
  ['Wear marks', 'Mud', "G.wearMark('mud', 1.2)", () => lying(G.wearMark('mud', 1.2)), 'On the ground'],
  ['Nature (pack, repainted)', 'Trees', "prop('CommonTree_1')", async () => {
    const names = ['CommonTree_1', 'CommonTree_Dead_2', 'Willow_Dead_1', 'BirchTree_Dead_1'];
    await loadProps(names); const g = new THREE.Group();
    names.forEach((n, i) => { const { obj } = prop(n); obj.scale.setScalar(1.9); obj.position.x = i * 4.5; g.add(obj); });
    return g;
  }, 'src/props.js. Quaternius Ultimate Nature (CC0). Place with tree: true so the overlap check treats trunk and crown apart'],
  ['Nature (pack, repainted)', 'Bush, rocks, stump, log', "prop('Bush_1')", async () => {
    const names = ['Bush_1', 'Rock_Moss_1', 'Rock_3', 'TreeStump_Moss', 'WoodLog_Moss'];
    await loadProps(names); const g = new THREE.Group();
    names.forEach((n, i) => { const { obj } = prop(n); obj.scale.setScalar(1.5); obj.position.x = i * 2.6; g.add(obj); });
    return g;
  }, ''],
  ['Statues', 'Bountiful Betty', "prop('betty')", async () => { await loadProps(['betty']); return prop('betty').obj; }, 'Meshy shape painted by tools/fit_statue.py'],
];

/** Builds one catalog part by its index. */
export async function makePart(i) {
  const [, , , make] = CATALOG[i];
  return await make();
}

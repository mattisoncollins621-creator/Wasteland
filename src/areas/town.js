// Goodhaven sample street (phase 0): the square with Bountiful Betty and the visitor center at the top, the main
// street running down past the pub, the store and company houses, to the harbor: quay, pier, boats, a shingle
// beach and the tidal plant out on its concrete apron. Buildings are built in code from Matt's Gemini pictures
// (src/models/), ground is Matt's Gemini textures. +z runs down the street toward the sea.
import * as THREE from 'three';
import { makeCampfire, makeCampFlames, makeCampTable, makeLeanTo, CAMP_TABLE } from '../models/camp.js';
import { PIER_STOCKED } from '../config.js';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters } from '../assets.js';
import { loadProps, prop } from '../props.js';
import { box, bake } from '../models/kit.js';
import { M } from '../models/materials.js';
import { makePub, PUB } from '../models/pub.js';
import { makeStore, STORE, STORE_LOCK } from '../models/store.js';
import { doorLock } from '../models/door.js';
import { makePickRoll, rollPlaces } from '../models/locks.js';
import { makeHouse, HOUSE, houseOpenings } from '../models/house.js';
import { makeVisitorCenter, VISITOR } from '../models/visitor.js';
import { makeTidalPlant, TIDAL } from '../models/tidal.js';
import { FOLDED, loadFolded } from '../models/clothes.js';
import { makeRowboat, makeWorkBoat, makeBuoy, ROWBOAT } from '../models/boats.js';
import { makeParkBench } from '../models/furniture.js';
import { makeWorkbench, WORKBENCH } from '../models/workbench.js';
import * as F from '../models/furniture.js';
import * as HM from '../models/home.js';
import * as K from '../models/market.js';
import { makeCrate } from '../models/crate.js';
import * as S from '../models/street.js';
import { makePostBanner, makePoster, wearMark } from '../models/signs.js';
import { onWall } from '../models/kit.js';
import { GroundPainter, buildGround } from '../ground.js';
import { Splashes } from '../splash.js';
import { makeWater, makeSky, makeFarLand } from '../water.js';
import { loadCreatures } from '../creature.js';
import { makeStreetLights } from '../lamps.js';
import { makeTallGrass } from '../grass.js';
import { looseBoard } from '../models/street.js';
import { Woodpile } from '../firewood.js';
import { toolMesh } from '../work.js';
import { PUMP, makePump, pumpHandle, pumpAt } from '../models/wash.js';

const QUAY = 24, WATER = -1.7, BETTY = [0, -35], BEACH_X = -22.4;
const PUB_AT = [-13, -16], PUB_ROT = Math.PI / 2;     // front on the same line as the houses (x = -8), 3 m from the next house
const TREES = ['CommonTree_Dead_2', 'BirchTree_Dead_1', 'Willow_Dead_1', 'CommonTree_1'];
const PROPS = [...TREES, 'Rock_Moss_1', 'Rock_3', 'Bush_1', 'TreeStump_Moss', 'WoodLog_Moss', 'betty'];

/** A point given in a building's own frame (front = +z), in the world. */
const hash01 = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
const toWorld = ([x, z], [px, pz], rot) => [px + x * Math.cos(rot) + z * Math.sin(rot), pz - x * Math.sin(rot) + z * Math.cos(rot)];
// The pub's door, and where you come out when you leave the pub (facing the street).
const pubDoor = toWorld([PUB.doorX, PUB.d / 2], PUB_AT, PUB_ROT);
// Where the creature at the edge of town lives: the wet ground west of the lane to the beach (D-070).
export const DOG_HOME = [-48, 0, 15];
// The gunman's camp (step 5b, D-080): out past the east end of town, on the far side from the dog.
export const DRIFTER_CAMP = { pos: [46, 0, -8], yaw: -Math.PI / 2 };
/** His table, his fire, the box he sits on by it and the canvas he sleeps under: x, z, and which way each is turned. (D-155) */
export const CAMP = { table: [45.38, -8], fire: [45.1, -5.35], seat: [46.35, -5.0, -1.85], bed: [48.0, -8.6, -Math.PI / 2] };
export const PUB_EXIT = { pos: [pubDoor[0] + 2.2, 0, pubDoor[1]], yaw: -Math.PI / 2 };
// Doors into the store and the houses (phase 1, step 1). Out = in front of the door, facing away from the building.
const STORE_AT = [7.5 + STORE.d / 2, -14.6], STORE_ROT = -Math.PI / 2;     // front on the street line (x = 7.5)
const HOUSES = [[-11.3, -3, Math.PI / 2], [-11.3, 9, Math.PI / 2], [11.3, -3, -Math.PI / 2], [-20.3, -35, Math.PI / 2], [20.3, -35, -Math.PI / 2]];
const exitFrom = (doorX, d, out, at, rot) => { const p = toWorld([doorX, d / 2 + out], at, rot); return { pos: [p[0], 0, p[1]], yaw: rot + Math.PI }; };
export const STORE_EXIT = exitFrom(STORE.doorX, STORE.d, 1.3, STORE_AT, STORE_ROT);
// Out of a house you step onto its porch, which is solid now (0.42 m up: src/models/house.js).
export const houseExit = (i) => { const e = exitFrom(houseOpenings(i).doorX, HOUSE.d, 0.9, [HOUSES[i][0], HOUSES[i][1]], HOUSES[i][2]); e.pos[1] = 0.42; return e; };
/** A roll of `n` lockpicks laid open at `at`, turned by `yaw`, each of them `who`'s to sell (D-158). */
export function layPicks(a, n, at, yaw, who) {
  a.place(makePickRoll(n), at, { rotY: yaw, collider: false }); const s = Math.sin(yaw), k = Math.cos(yaw);
  rollPlaces(n).forEach(([x], i) => { const d = a.thing(`lockpick-${i + 1}`, 'lockpick', at), p = { x: at[0] + x * k + 0.01 * s, y: at[1] + d.half[1] + 0.0005, z: at[2] - x * s + 0.01 * k }; d.body.setTranslation(p, false); d.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false); d.body.sleep(); d.owner = who; a.sell(d, who); });
}
/** Where the keyhole of a front door is, and the way it faces (D-158): `l` where it is on the door, the door's middle at `doorX` and its foot at `y` on the front of a building `d` deep. */
const keyhole = (l, doorX, y, d, at, rot) => { const p = toWorld([doorX + l[0], d / 2 + 0.03 + l[2]], at, rot); return { at: [p[0], y + l[1], p[1]], out: [Math.sin(rot), 0, Math.cos(rot)] }; };
/** The houses that can be entered (phase 1 test settlement: the one by the pub). */
export const HOUSES_WITH_INSIDES = [0];

// --- The places in town the six people's routines use (phase 1 step 4, D-071; the Story tab's "The six people") ---
// Each is a spot one person can claim, at a real thing standing here. type: how a body is there (sit, stand, work).
// pos: where the seat or the feet are; approach: where they walk to first (a seat's is beside it). anim: what they
// do there unless the routine says otherwise. src/routines.js reads this list to know how far apart things are.
const PIER_X = -6, PIER_L = 16, beachAt = (z) => -(z - QUAY) * 3 / 16;
const bettyBench = (() => { const t = 315 * Math.PI / 180; return [BETTY[0] + Math.sin(t) * 7, BETTY[1] + Math.cos(t) * 7, t + Math.PI]; })();
const QUAY_BENCH = [10.6, 20.4, -0.55];
/** The workbench on the quay [x, z, turn], and a place on its top [across, toward you] as [x, y, z]. */
const WORKBENCH_AT = [7.7, 17.7, -0.35], onWorkbench = (u, v) => { const [x, z] = toWorld([u, v], [WORKBENCH_AT[0], WORKBENCH_AT[1]], WORKBENCH_AT[2]); return [x, WORKBENCH.top + 0.05, z]; };
/** Faye's table in the square [x, z]: where she offers her favor (src/favors.js). */
export const FAYE_TABLE = [-2.2, -28.2];
/** The pump, at the corner of the square by the stalls: [x, z], and the way its front faces (D-160). */
export const PUMP_AT = [6.7, -26.4, -Math.PI / 2 - 0.35];
const onBench = ([x, z, rot], side) => { const [sx, sz] = toWorld([side, 0], [x, z], rot), [ax, az] = toWorld([side, 0.9], [x, z], rot); return { type: 'sit', pos: [sx, 0, sz], yaw: rot, approach: [ax, 0, az], seatH: 0.45 }; };
/** Amos's stall in the square (step 6, D-092): where it stands [x, z] and how high its counter is. His goods lie
 *  on it in his hours (src/owners.js). */
export const AMOS_STALL = { pos: [7.6, -20.4], top: 0.93 };
/** Somebody at the back of a handcart: their hands on its side, and room in it for four crates (D-122). */
const inCart = (at, rot) => {
  const p = (x, z) => { const [a, b] = toWorld([x, z], at, rot); return [a, b]; }, [px, pz] = p(0, 1.02), [hx, hz] = p(0, 0.6);
  return { type: 'work', pos: [px, 0, pz], yaw: Math.atan2(at[0] - px, at[1] - pz), work: { do: 'rest', at: [hx, 0.8, hz] },
    slots: [[0, 0.4, 0], [0, 0.04, 0], [0, 0.4, 0.28], [0, 0.04, 0.28]].map(([x, z, up]) => { const [a, b] = p(x, z); return { at: [a, 0.44 + up, b], yaw: rot + Math.PI, rim: 0.8 }; }) };
};
export const TOWN_SPOTS = {
  'pier-boats': { type: 'stand', pos: [PIER_X + 0.9, 0, QUAY + 5], yaw: -Math.PI / 2, anim: 'Idle_Talking_Loop' },          // Odessa and her crews
  'quay-bench': onBench(QUAY_BENCH, -0.45),
  'stall-talk': { type: 'stand', pos: [6.1, 0, -22.3], yaw: 0.9, anim: 'Idle_Talking_Loop' },                               // by the stalls at the square
  'betty-bench-a': onBench(bettyBench, -0.45), 'betty-bench-b': onBench(bettyBench, 0.45),
  'faye-chair': { type: 'sit', pos: [FAYE_TABLE[0], 0, FAYE_TABLE[1] - 0.85], yaw: 0, approach: [FAYE_TABLE[0] - 0.85, 0, FAYE_TABLE[1] - 0.95], seatH: 0.45 },
  'faye-visitor': { type: 'stand', pos: [FAYE_TABLE[0] + 0.15, 0, FAYE_TABLE[1] + 0.85], yaw: Math.PI, anim: 'Idle_Talking_Loop',
    work: { do: 'papers', at: [FAYE_TABLE[0] + 0.22, 0.78, FAYE_TABLE[1] + 0.18] }, slots: [{ x: -0.6, y: 0, z: 0.16 }] },      // (on the ground by it: on the table it hid the table from Lottie)   // across the table from her
  'quay-talk': { type: 'stand', pos: [-11, 0, QUAY - 1.9], yaw: 0.4, anim: 'Idle_Talking_Loop' },                           // Faye among the harbor workers
  'chopping-block': { type: 'work', pos: [-11.2, 0, -22.75], yaw: Math.PI, work: { do: 'chop', at: [-11.2, 0.86, -23.6] }, slots: [{ x: 0, y: 0, z: -0.5 }, { x: 0, y: 0.28, z: -0.5 }] },
  'pub-handcart': inCart([-9.3, -23.9], 0.5),
  'amos-stall': { type: 'work', pos: [7.6, 0, -21.3], yaw: 0, work: { do: 'wipe', at: [7.78, AMOS_STALL.top, -20.69] }, slots: [{ x: 0.38, y: AMOS_STALL.top, z: 0.67 }] },
  'bollard-seat': { type: 'sit', pos: [4, 0, QUAY - 0.45], yaw: Math.PI, approach: [4.2, 0, QUAY - 1.55], seatH: 0.62 },    // Junie eats on a mooring bollard
  'quay-stack': { type: 'work', pos: [2.55, 0, 21.0], yaw: Math.PI / 2, anim: 'Idle_Loop',                                 // the crate stack on the quay
    slots: [[0.62, 0], [0.62, 0.28], [-0.62, 0], [-0.62, 0.28]].map(([x, y]) => ({ x, y, z: 0.16 })) },
  'pier-crates': { type: 'work', pos: [PIER_X + 0.35, 0, QUAY + 6.5], yaw: -Math.PI / 2, anim: 'Idle_Loop',            // the cargo off the boats
    slots: [[0.62, 0], [0.62, 0.28], [-0.62, 0], [-0.62, 0.28]].map(([x, y]) => ({ x, y, z: 0.12 })) },
  'quay-handcart': inCart([7.2, 14.2], -1.2),
  'pier-end': { type: 'sit', pos: [PIER_X - 0.6, -0.02, QUAY + PIER_L - 0.42], yaw: 0, approach: [PIER_X - 0.6, 0, QUAY + PIER_L - 1.3], seatH: 0.02, noGlide: true },   // on the edge, legs over the water
  // The watch on its rounds (phase 4, build A): places to stop and look about, by day and by night.
  'watch-betty': { type: 'stand', pos: [3.6, 0, -28.6], yaw: 2.6, anim: 'Idle_Loop' }, 'watch-hall': { type: 'stand', pos: [2.4, 0, -43.6], yaw: 0, anim: 'Idle_FoldArms_Loop' },
  'watch-stalls': { type: 'stand', pos: [3.0, 0, -17.4], yaw: 1.7, anim: 'Idle_Loop' }, 'watch-street': { type: 'stand', pos: [-2.7, 0, -1.5], yaw: 1.4, anim: 'Idle_Loop' },
  'watch-quay': { type: 'stand', pos: [1.2, 0, QUAY - 2.4], yaw: 0.2, anim: 'Idle_FoldArms_Loop' }, 'watch-pier': { type: 'stand', pos: [PIER_X - 1.1, 0, QUAY + 1.2], yaw: 0, anim: 'Idle_Loop' },
  'watch-lane': { type: 'stand', pos: [-19.5, 0, QUAY - 1.2], yaw: 0.6, anim: 'Idle_Loop' }, 'watch-west': { type: 'stand', pos: [-12.6, 0, -38.2], yaw: 1.2, anim: 'Idle_Loop' },
  'drying-rack': { type: 'work', pos: [-31.1, beachAt(QUAY + 2.75), QUAY + 2.75], yaw: Math.PI, work: { do: 'net', at: [-31.1, beachAt(QUAY + 2.75) + 0.42, QUAY + 2.33] } },  // Eli mends nets
};
/** Where each place's door lets out onto the street: people on their way in walk here and are gone; on their way out
 *  they appear here. */
export const TOWN_DOORS = { pub: PUB_EXIT.pos, store: STORE_EXIT.pos, 'house-0': houseExit(0).pos, hall: [-1.5, 0, -44.6] };
/** What there is to creep about in the street, for the watch (src/watch.js): the stalls, the store, the pub and the houses, and metres from the middle of each. */
export const LAW_PLACES = [{ at: AMOS_STALL.pos, r: 4.2 }, { at: STORE_AT, r: 7 }, { at: PUB_AT, r: 9 }, ...HOUSES.map(([x, z]) => ({ at: [x, z], r: 6.4 }))];
/** Tall grass to hide in (D-151, src/grass.js): ovals [x, z, half across, half along, turned], in the yards, behind the store and the pub, and either side of the visitor center. */
export const TALL_GRASS = [[-9.6, 16.0, 1.9, 1.7, 0.2], [9.3, 6.6, 1.5, 2.4, -0.1], [-19.4, -8.9, 1.5, 2.1, 0.15], [15.8, -21.4, 1.5, 1.8, 0.1], [-9.6, -51.5, 1.9, 3.2, 0.05], [9.4, -51.2, 1.8, 3.4, -0.08], [-17.6, 11.6, 1.6, 2.4, 0.1], [17.2, 0.6, 1.6, 2.4, 0.3], [-17.4, -24.6, 1.6, 2.6, 0.1]];
/** Where a net is spread for whoever works off a fine by mending them, near Eli's (src/amends.js). */
export const MEND_AT = [-28.4, beachAt(QUAY + 2.6), QUAY + 2.6];
/** Outside the visitor center, where the lock-up is (its inside comes in phase 5): where whoever is let out of it stands, and which way they look. */
export const HALL_EXIT = { pos: [-1.1, 0, -42.5], yaw: 0.12 };
/** Doors townsfolk without written routines go home through in the evening: the houses, and a few lodge at the pub. */
/** Where Bountiful Betty stands, [x, z]. */
export const BETTY_AT = BETTY;
export const HOME_DOORS = [...HOUSES.map((_, i) => houseExit(i).pos), PUB_EXIT.pos];

// --- The town's layout as numbers (step 8 build 2, D-097) ---
// The handbook's visitor map is drawn from this, and the game finds places by it: it is made of the same numbers the
// town is built from below, so the map is the town. Rectangles are [x0, z0, x1, z1] on the ground; a building is
// { place, x, z, w, d } as it stands (w along x, d along z).
const VISITOR_Z = -54.5, PLANT_AT = [22, QUAY + 9];
const STALLS = [[-5.2, 14], [5.2, 16.5], [-5.2, 19], [5.2, 12], AMOS_STALL.pos, [-14, 21], [18, 21.5]];
/** The way a stall faces (its front). */
const stallFace = (x, i) => (Math.abs(x) < 6.5 ? (x < 0 ? Math.PI / 2 : -Math.PI / 2) : (i % 4) * 0.4);
const PLANK_FENCES = [[-18, 17.2, 5, true, 0.3], [17, 17.2, 4, false, -0.25]];       // x, z, length, has a gate, turned
const BENCHES = [45, 90, 135, 225, 270, 315].map((deg) => { const t = deg * Math.PI / 180; return [BETTY[0] + Math.sin(t) * 7, BETTY[1] + Math.cos(t) * 7, t + Math.PI]; });
const asBuilt = (place, [x, z], m, rot) => (Math.abs(Math.sin(rot)) > 0.5 ? { place, x, z, w: m.d, d: m.w } : { place, x, z, w: m.w, d: m.d });
export const TOWN_MAP = {
  bounds: [-60, QUAY - 94, 60, QUAY + 34.5], shore: QUAY, beach: [-60, QUAY, BEACH_X, 42], apron: [14, QUAY, 30, QUAY + 18],
  street: [-3.5, -24, 3.5, 24], quayside: [BEACH_X + 0.4, QUAY - 1.6, 14, QUAY + 1], lane: [-40, QUAY - 2.2, BEACH_X + 0.4, QUAY + 0.5],
  square: [[-14, -46, 14, -24], [-4.5, -50.2, 1.5, -45.5]],
  pier: [PIER_X - 2, QUAY, PIER_X + 2, QUAY + PIER_L],
  betty: BETTY, benches: BENCHES, stalls: STALLS, fences: PLANK_FENCES,
  buildings: [asBuilt('pub', PUB_AT, PUB, PUB_ROT), asBuilt('store', STORE_AT, STORE, STORE_ROT),
    ...HOUSES.map(([x, z, rot], i) => asBuilt(i === 0 ? 'house' : null, [x, z], HOUSE, rot)),
    asBuilt('visitor', [0, VISITOR_Z], VISITOR, 0), asBuilt('plant', PLANT_AT, TIDAL, 0)],
  boats: [[PIER_X - 3.2, QUAY + 5, 0.1, 3.9], [PIER_X + 3.4, QUAY + 9, -0.15, 3.9], [PIER_X + 7.5, QUAY + 14, 0.35, 8]],     // x, z, turned, length
};
/** How each building's inside is turned against the town (the building's own turn where it stands): the compass
 *  reads the same indoors as out. */
export const TOWN_TURNS = { pub: PUB_ROT, store: STORE_ROT, 'house-0': HOUSES[0][2] };
/**
 * The places on the map (the Story tab's "The visitor map"; their names are in src/data/handbook.json). at: where
 * the place is marked, [x, z]. You have been there when you stand inside `rect`, or within `r` of `at`, or are
 * inside the building `inside` names.
 */
export const TOWN_PLACES = {
  square: { at: [BETTY[0], BETTY[1] - 6.5], rect: [-14, -46, 14, -24] },
  betty: { at: BETTY, r: 5 },
  visitor: { at: [0, VISITOR_Z], r: 10 },
  pub: { at: PUB_AT, r: 7.5, inside: 'pub' },
  store: { at: STORE_AT, r: 6.5, inside: 'store' },
  stalls: { at: AMOS_STALL.pos, r: 4.5 },
  house: { at: [HOUSES[0][0], HOUSES[0][1]], r: 6, inside: 'house-0' },
  docks: { at: [4, QUAY - 1], rect: [BEACH_X + 0.4, QUAY - 4.5, 14, QUAY + 1] },
  pier: { at: [PIER_X, QUAY + PIER_L / 2], rect: [PIER_X - 2.2, QUAY + 1.5, PIER_X + 2.2, QUAY + PIER_L] },
  beach: { at: [-40, QUAY + 5], rect: [-60, QUAY - 1, BEACH_X - 0.5, QUAY + 18.5] },
  plant: { at: PLANT_AT, rect: [14, QUAY - 1.5, 30, QUAY + 18] },
  walk: { at: [DOG_HOME[0] + 6, DOG_HOME[2] - 3], r: 13 },
  camp: { at: [DRIFTER_CAMP.pos[0], DRIFTER_CAMP.pos[2]], r: 10 },
};

export async function buildTown(settings) {
  await Promise.all([
    loadCharacters(), loadFolded(),
    loadProps(PROPS),
  ]);
  const a = new Area('town', 'Goodhaven');
  a.env = { bg: 0xa9b8b2, fogNear: 45, fogFar: 165, hemi: 1.15, sun: 1.7, daylight: true };     // open sky: light from daylight.js
  const detail = settings.detail || 'high';
  const flat = (w, d, mat, tile, x, y, z, rot = [0, 0, 0]) => a.place(box(w, 0.02, d, mat, { tile, rot }), [x, y, z], { collider: 'none' });
  // The ground is painted as the town is laid out: every footprint keeps small details off and darkens the ground
  // around its base (see src/ground.js).
  const gp = new GroundPainter(-60, -69, 60, 42);
  const lay = gp.rand(2026);     // every random choice in the town's layout comes from here, so the town is the same on every load
  const footprint = (x, z, w, d, rot = 0, shade = 0.6) => {
    gp.box('shade', x, z, w + 1.1, d + 1.1, rot, shade); gp.box('block', x, z, w + 0.4, d + 0.4, rot); gp.box('flat', x, z, w + 3, d + 3, rot);
  };
  const spotShade = (x, z, r, shade = 0.72, block = true) => { gp.circle('shade', x, z, r, shade); if (block) gp.circle('block', x, z, r * 0.6); };

  // --- Ground: solid land down to the quay, the plant's apron, the beach slope (physics and navigation) ---
  // The land and the apron are solid all the way down to the sea bed (they were slabs a metre thick, and a swimmer
  // could pass under the quay's edge: the solid rule, docs/RULES.md).
  const DEEP = 6.5;
  a.box([120, DEEP, 94], [0, -DEEP / 2, QUAY - 47], { visible: false });
  a.box([16, DEEP, 18], [22, -DEEP / 2, QUAY + 9], { visible: false });
  // The beach's solid slope runs as far out as the painted ground does (to z = QUAY + 18.2; it stopped at 16, and a
  // swimmer's feet, 1.5 m down now that the body is 1.8 m tall, passed through the last of the drawn sand: D-066).
  const slope = Math.atan2(3, 16), run = 18.2, bl = Math.hypot(3, 16) * run / 16, bn = [Math.sin(slope), Math.cos(slope)];
  a.box([38, 1, bl], [-41, -1.5 * run / 16 - 0.5 * bn[1], QUAY + run / 2 - 0.5 * bn[0]], { visible: false, rotX: slope });

  // --- Ground: the plant's apron is its own concrete slab; everything else is the painted ground (below) ---
  flat(16, 18, M.concrete(), 4, 22, 0.02, QUAY + 9);
  // A low stone kerb along both sides of the street.
  for (const sx of [-1, 1]) a.place(box(0.22, 0.09, 46.4, M.stone(), {}), [sx * 3.6, 0.045, -0.8], { collider: 'none' });

  // Quay walls: stone, barnacles at the waterline.
  const wall = (w, d, x, z) => a.place(box(w, 2.16, d, M.quay(), { tile: 2.16 }), [x, -1.12, z], { collider: 'none' });   // top just under the ground
  wall(36, 0.6, -4, QUAY - 0.3);
  // The sea wall along the beach's east side steps down with the beach, so it ends low at the water's edge with a
  // few rocks round its end, instead of standing out into the harbor at full height.
  for (let k = 0; k < 6; k++) {
    const z0 = QUAY + k * 1.5, top = Math.min(-0.04, -(z0 - QUAY) * 3 / 16 + 0.35), bottom = WATER - 0.6;
    a.place(box(0.6, top - bottom, 1.5, M.quay(), { tile: 2.16 }), [BEACH_X - 0.1, (top + bottom) / 2, z0 + 0.75], { collider: 'bounds', nav: false, touch: true });
  }
  // Salt crust and green slime along the quay face above the water, rust weeping from the bollard bolts.
  for (let x = -21, k = 0; x < 13.5; x += 2.1 + (k % 3) * 0.4, k++) {
    const m = wearMark(k % 4 === 3 ? 'moss' : 'salt', 2.2 + (k % 2) * 0.6, { flipX: k % 2 === 1 });
    m.scale.y = 0.45; m.position.set(x, -1.15 + (k % 3) * 0.08, QUAY + 0.002); a.place(m, [0, 0, 0], { collider: 'none' });
  }
  for (const x of [-12, -2.5, 8]) { const m = wearMark('rust_streaks', 0.9); m.position.set(x, -0.6, QUAY + 0.004); a.place(m, [0, 0, 0], { collider: 'none' }); }
  wall(0.6, 18, 29.7, QUAY + 9); wall(14.8, 0.6, 22, QUAY + 17.7); wall(0.6, 18, 14.3, QUAY + 9);

  // The pier: planks on posts, out past the boats.
  const PX = -6, PL = 16;
  a.place(box(4, 0.3, PL, M.planks(), { tile: 3 }), [PX, -0.15, QUAY + PL / 2], { collider: 'none' });
  a.box([4, 0.3, PL], [PX, -0.15, QUAY + PL / 2], { visible: false });
  for (let z = QUAY + 1; z <= QUAY + PL; z += 3.75) for (const s of [-1, 1]) {
    a.place(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 8), M.drift()), [PX + s * 1.85, -1.4, z], { collider: 'bounds', nav: false, touch: true });   // solid: you swim round them
  }
  for (let x = -20; x <= 12; x += 6) if (Math.abs(x - PX) > 3) {
    a.place(K.makeBollard(), [x, 0, QUAY - 0.45], { rotY: x * 0.3, collider: [0.62, 0.62, 0.62] });      // mooring bollards
  }
  // Fishing gear: lobster pots and cargo out on the pier, nets drying and pots on the beach, a handcart on the lane.
  a.place(K.makeLobsterPots(), [PX + 1.1, 0, QUAY + 12.5], { rotY: 0.3, collider: [1.2, 0.6, 0.9] });
  a.place(K.makeCargoStack(), [PX - 1.0, 0, QUAY + 6.5], { rotY: -0.4, collider: [1.3, 1.1, 1.0] });
  const beachY = (z) => -(z - QUAY) * 3 / 16;
  a.place(K.makeDryingRack(), [-31, beachY(QUAY + 1.6), QUAY + 1.6], { rotY: 0.15, collider: [2.2, 2, 0.9] });
  { const n = K.makeNetHeap(0.16); n.rotation.x = -Math.atan(3 / 16); a.place(n, [-31.1, beachY(QUAY + 2.75), QUAY + 2.75], { rotY: Math.PI, collider: 'none' }); }      // the net Eli is mending, off the rack
  a.place(K.makeLobsterPots(), [-26.5, beachY(QUAY + 1.2), QUAY + 1.2], { rotY: -0.5, collider: [1.2, 0.6, 0.9] });
  a.place(K.makeHandcart(), [-35, 0, QUAY - 1.4], { rotY: 1.9, collider: [0.9, 0.8, 1.3] });

  // Edges: the end of the world. The quay, the pier and the beach are open to the water now (swimming, D-061); the
  // harbor itself is walled off past the beach, the plant and the boats, from the sea bed up.
  const block = (w, d, x, z) => a.box([w, 3, d], [x, 1.5, z], { visible: false, nav: false });
  block(0.2, 94, -60, QUAY - 47); block(0.2, 94, 60, QUAY - 47); block(120, 0.2, 0, QUAY - 94);
  const seaWall = (w, d, x, z) => a.box([w, 10, d], [x, -2, z], { visible: false, nav: false });
  seaWall(0.2, 36, -59, QUAY + 17); seaWall(0.2, 36, 59, QUAY + 17); seaWall(118, 0.2, 0, QUAY + 34.5);

  // --- Buildings ---
  a.place(makePub(), [PUB_AT[0], 0, PUB_AT[1]], { rotY: PUB_ROT, collider: [PUB.w, 6, PUB.d] });
  footprint(PUB_AT[0] + 1, PUB_AT[1], PUB.d + 2, PUB.w, 0);
  a.place(makeStore(), [STORE_AT[0], 0, STORE_AT[1]], { rotY: STORE_ROT, collider: [STORE.w, 5, STORE.d] });
  footprint(STORE_AT[0], STORE_AT[1], STORE.d, STORE.w, 0);
  const houses = HOUSES;
  houses.forEach(([x, z, rot], i) => {
    a.place(makeHouse(i), [x, 0, z], { rotY: rot, collider: [HOUSE.w, 9, HOUSE.d] });
    footprint(x, z, HOUSE.w, HOUSE.d, rot);
    const door = toWorld([i % 2 ? -HOUSE.doorX : HOUSE.doorX, HOUSE.d / 2 + 2.4], [x, z], rot);
    gp.circle('dirt', door[0], door[1], 1.5, 0.9);                                            // worn ground at the step
  });
  // Where each porch is, for the smoke test's walk up the step: the ground in front of the step and the ground beside
  // the deck, each with the way to face, and the deck's height.
  a.porches = houses.map(([x, z, rot], i) => {
    const dx = i % 2 ? -HOUSE.doorX : HOUSE.doorX;
    return { foot: toWorld([dx + 0.4, HOUSE.d / 2 + 2.7], [x, z], rot), yaw: rot, beside: toWorld([dx + 2.0, HOUSE.d / 2 + 0.8], [x, z], rot), besideYaw: rot + Math.PI / 2, deck: 0.42 };
  });
  // Betty on the side of a house by the street.
  const onHouse = (obj, i, side, u, y) => { const [x, z, rot] = houses[i]; const o = new THREE.Group(); o.add(onWall(obj, side, u, y, HOUSE.w, HOUSE.d, 0)); a.place(o, [x, 0, z], { rotY: rot, collider: 'none' }); };
  onHouse(makePoster('betty_poster', 0.8), 2, 'left', 0, 1.7);
  const vz = VISITOR_Z;
  a.place(makeVisitorCenter(), [0, 0, vz], { collider: [VISITOR.w, 6, VISITOR.d] });
  footprint(0, vz, VISITOR.w, VISITOR.d, 0, 0.55);
  footprint(VISITOR.doorX, vz + VISITOR.d / 2 + 1.9, 4.6, 3.8, 0, 0.7);
  a.box([4.6, 4.5, VISITOR.porch + 1.3], [VISITOR.doorX, 2.25, vz + VISITOR.d / 2 + (VISITOR.porch + 1.3) / 2], { visible: false });
  a.place(makeTidalPlant(), [PLANT_AT[0], 0, PLANT_AT[1]], { rotY: Math.PI, collider: [TIDAL.w, 6, TIDAL.d] });
  gp.circle('dirt', 19.8, QUAY + 3.5, 1.6, 0.7);

  // Bountiful Betty in the middle of the square, smiling down the street at the sea.
  a.place(prop('betty').obj, [BETTY[0], 0, BETTY[1]], { collider: [1.8, 3.4, 1.9] });
  spotShade(BETTY[0], BETTY[1], 1.7, 0.55);

  // --- Trees, bushes, rocks: pack pieces painted with Matt's bark, leaves and rock ---
  const tree = (name, x, z, s = 2, rot = 0) => { const o = prop(name).obj; o.name = name; a.place(o, [x, 0, z], { scale: s, rotY: rot, collider: [0.6, 4, 0.6], tree: true }); spotShade(x, z, 2.0, 0.74); gp.circle('dirt', x, z, 0.9, 0.5); };
  tree('CommonTree_Dead_2', -11.5, -43.5); tree('CommonTree_1', 11.5, -43.5, 1.8, 1); tree('Willow_Dead_1', -9.5, -29.5, 1.8, 2);
  tree('CommonTree_Dead_2', 9.5, -29.5, 1.9, 3); tree('BirchTree_Dead_1', -17, -47, 2.2);
  tree('CommonTree_1', 12.5, 9.5, 2, 0.5); tree('CommonTree_Dead_2', 16, 14, 1.8, 2.2); tree('Willow_Dead_1', -27, 15, 2);
  tree('CommonTree_Dead_2', -21, 5, 2, 1.2); tree('BirchTree_Dead_1', 20, -8, 2); tree('CommonTree_1', 21, 3, 1.9, 4);
  for (const [x, z, r] of [[-7.4, -6.5, 0], [-7.6, 0.6, 1], [7.5, 0.4, 2], [-7.4, 5.8, 3], [-15.6, -30, 0], [15.6, -40, 1]]) {
    // Solid but for the outer 30 cm of leaves, which give way (a bush this size is not something you walk through).
    a.place(prop('Bush_1').obj, [x, 0, z], { scale: 1.4, rotY: r, collider: 'bounds', pad: -0.6, soft: true, touch: true }); (a.bushes ??= []).push({ x, z, r: 1.0 });
    spotShade(x, z, 1.3, 0.7);
  }
  a.place(Object.assign(prop('TreeStump_Moss').obj, { name: 'TreeStump_Moss' }), [15, 0, 7], { scale: 1.6, collider: 'bounds' }); spotShade(15, 7, 0.9);
  a.place(Object.assign(prop('WoodLog_Moss').obj, { name: 'WoodLog_Moss' }), [17.8, 0, 11.4], { scale: 1.6, rotY: 0.6, collider: 'bounds' }); spotShade(17.8, 11.4, 1.2);
  for (const [name, x, z, s, r] of [['Rock_Moss_1', -24, 26, 2.5, 0], ['Rock_3', -30, 28, 2, 1], ['Rock_Moss_1', -38, 25.5, 3, 2],
    ['Rock_3', -46, 29, 2.4, 3], ['Rock_Moss_1', -52, 26.5, 2, 4], ['Rock_3', -20, 22.5, 1.5, 5], ['Rock_Moss_1', 13, 22.8, 1.6, 1],
    ['Rock_3', BEACH_X - 0.4, QUAY + 9.4, 1.3, 2], ['Rock_Moss_1', BEACH_X + 1.4, QUAY + 7.4, 1.1, 0.5]]) {     // round the sea wall's end
    const y = z > QUAY ? -(z - QUAY) * 3 / 16 - 0.15 : 0;
    a.place(Object.assign(prop(name).obj, { name }), [x, y, z], { scale: s, rotY: r, collider: 'bounds' });
    spotShade(x, z, s * 0.6, 0.68);
  }

  // --- Boats on the water ---
  // Boats are not merged with the rest: they bob on the swell. Built from Matt's pictures (src/models/boats.js).
  const float = (obj, x, z, rot, sink = 0) => {
    const y = WATER - sink, ph = x * 0.37 + z * 0.11;
    obj.position.set(x, y, z); obj.rotation.y = rot;
    a.group.add(obj);
    a.tickers.push((dt, t) => { obj.position.y = y + Math.sin(t * 0.9 + ph) * 0.05; obj.rotation.z = Math.sin(t * 0.7 + ph) * 0.035; obj.rotation.x = Math.sin(t * 0.55 + ph * 2) * 0.02; });
  };
  float(bake(makeRowboat()), PX - 3.2, QUAY + 5, 0.1, -ROWBOAT.lift); float(bake(makeRowboat()), PX + 3.4, QUAY + 9, -0.15, -ROWBOAT.lift);   // merged: one draw per material; floating, not swamped (D-108)
  float(bake(makeWorkBoat()), PX + 7.5, QUAY + 14, 0.35);
  // Their hulls are solid to a swimmer (D-061), up to the floor of a rowboat and the work boat's deck, so someone who
  // jumps down into one stands in it; the work boat's cabin too.
  for (const [x, z, rot] of [[PX - 3.2, QUAY + 5, 0.1], [PX + 3.4, QUAY + 9, -0.15]]) a.box([1.3, 0.7, 3.9], [x, WATER + ROWBOAT.floorAt - 0.35, z], { visible: false, rotY: rot, nav: false });
  {
    const x = PX + 7.5, z = QUAY + 14, r = 0.35;
    a.box([5.0, 1.05, 7.8], [x, WATER + 0.03, z], { visible: false, rotY: r, nav: false });
    a.box([2.6, 1.95, 2.2], [x - 1.7 * Math.sin(r), WATER + 0.55 + 0.98, z - 1.7 * Math.cos(r)], { visible: false, rotY: r, nav: false });
  }

  // --- Swimming (phase 1 step 2, D-061) ---
  // The water: its level, where swimmers are kept (the harbor, not out to sea), the ladders to climb out by, and a
  // sea bed for things that sink. Splashes where things go in (src/splash.js).
  const ladders = [];
  const ladder = (x, z, rotY, out) => {
    a.place(S.makeLadder(2.6), [x, 0, z], { rotY, collider: 'none', soft: true });     // you climb it; the wall behind is what is solid
    ladders.push({ x, z, top: 0, out, h: 2.6 });
  };
  ladder(-17, QUAY, 0, [-17, QUAY - 0.9]);
  ladder(5, QUAY, 0, [5, QUAY - 0.9]);
  ladder(PX + 2.0, QUAY + PL - 1.5, Math.PI / 2, [PX + 1.1, QUAY + PL - 1.5]);   // off the side of the pier, near its end
  a.box([140, 1, 64], [0, WATER - 5.5, QUAY + 32], { visible: false, nav: false });   // the sea bed, 5 m down
  // surface(x, z): the water's height there now, waves included (src/water.js heightAt, set once the sea is made).
  // hulls: where a boat's sides stand higher over the water than what is solid of it (rim, metres over the still
  // water; out: metres the drawn side is outside the solid box), for a swimmer hauling out over them (D-110). ladders: every ladder here, climbed by src/player.js.
  const hulls = [[PX - 3.2, QUAY + 5, 0.1], [PX + 3.4, QUAY + 9, -0.15]].map(([x, z, rot]) => ({ x, z, rot, half: [0.8, 2.15], rim: ROWBOAT.rim, out: 0.07 }));
  a.ladders = ladders;
  a.water = { level: WATER, bounds: [-58, QUAY - 1, 58, QUAY + 34], ladders, hulls, surface: (x, z) => (a.seaAt ? a.seaAt(x, z) : WATER) };
  a.splashes = new Splashes(a.group, a.water.surface);
  a.splash = (x, z, s, rings) => a.splashes.burst(x, z, s, rings);
  a.bubbles = (x, z, k = 1) => a.splashes.bubbles(x, z, k);
  a.tickers.push((dt) => a.splashes.update(dt));
  float(bake(makeBuoy()), -16, QUAY + 20, 0);

  // --- Street furniture: benches round Betty, market stalls, the crate stack to knock over ---
  const benches = BENCHES;
  for (const [x, z, rot] of benches) { a.place(makeParkBench(), [x, 0, z], { rotY: rot, collider: [2.0, 0.9, 0.6] }); gp.box('shade', x, z, 2.2, 0.9, rot, 0.72); gp.box('block', x, z, 2.1, 1.0, rot); }

  // --- Phase 1's quest and routines (the Story tab, "Phase 1: the pamphlets quest"; Matt's choices, Dec 16) ---
  // Named places the quest and the six people's routines point at. Each is a real thing standing here: the build
  // refuses a quest that names a place not on this list (phase 1 standard: quests only from real things).
  a.landmarks = {};
  const mark = (name, x, y, z, yaw = 0) => { a.landmarks[name] = { pos: [x, y, z], yaw }; };
  // Faye's table and chair in the square, in sight of Betty and of the street (she faces the street).
  const FT = [-2.2, -28.2];
  a.place(F.makeTable(), [FT[0], 0, FT[1]], { collider: [0.95, 0.8, 0.95] });
  a.place(F.makeChair(), [FT[0], 0, FT[1] - 0.85], { collider: [0.5, 0.9, 0.5] });
  spotShade(FT[0], FT[1], 1.2, 0.8);
  mark('faye_table', FT[0], 0, FT[1]); mark('faye_chair', FT[0], 0, FT[1] - 0.85, 0);
  // The bench by Betty the routines use: the north-west one, facing the statue and Faye's table.
  { const [x, z, rot] = benches[5]; mark('bench_by_betty', x, 0, z, rot); }
  // Beside the pub, at its square end: a handcart for empties and a mossy stump to chop wood on (copies of parts
  // already in the town). From the cart, Lottie can see Faye's table (checked by the smoke test).
  a.place(K.makeHandcart(), [-9.3, 0, -23.9], { rotY: 0.5, collider: [0.9, 0.8, 1.3] });
  a.place(Object.assign(prop('TreeStump_Moss').obj, { name: 'TreeStump_Moss' }), [-11.2, 0, -23.7], { scale: 1.2, collider: 'bounds' }); spotShade(-11.2, -23.7, 0.8);
  mark('pub_handcart', -9.3, 0, -23.9); mark('chopping_block', -11.2, 0, -23.7);
  // A bench by the quay for Odessa's catch tally: on the grass at the quay's east end, looking out over the harbor
  // towards the pier (Matt, Dec 16: moved off the cobbles onto the grass he was looking at).
  const QB = [10.6, 20.4], QBR = -0.55;
  a.place(makeParkBench(), [QB[0], 0, QB[1]], { rotY: QBR, collider: [2.0, 0.9, 0.6] }); gp.box('shade', QB[0], QB[1], 2.2, 0.9, QBR, 0.72); gp.box('block', QB[0], QB[1], 2.1, 1.0, QBR);
  mark('quay_bench', QB[0], 0, QB[1], QBR);
  // Privies behind the homes in the test settlement: the house by the pub, the pub and the store (Matt, Dec 16).
  for (const [x, z, rot, name] of [[-17.6, -4.5, Math.PI / 2, 'privy_house_0'], [-21.6, -13.2, Math.PI / 2, 'privy_pub'], [19.6, -12.2, -Math.PI / 2, 'privy_store']]) {
    a.place(HM.makePrivy(), [x, 0, z], { rotY: rot, collider: [1.3, 2.4, 1.4] });
    footprint(x, z, 1.3, 1.4, rot, 0.7);
    mark(name, x, 0, z, rot);
  }
  // Lamp posts along the kerbs and at the square's corners, lantern posts at the pub, the store and the pier,
  // picket fences between the house yards, plank fences towards the harbor, a signpost, rain barrels.
  // keepClear: standing places are kept away from all of them (see stand() below).
  const keepClear = [];
  const street = (obj, x, z, rotY, collider, r = 1.3, touch = false) => {
    a.place(obj, [x, 0, z], { rotY, collider, touch }); spotShade(x, z, 0.4, 0.4); keepClear.push([x, z, r]);
  };
  // The pump, with the ground dark and wet about its trough. Its handle moves (src/washing.js), so it is not merged with the rest.
  {
    const [x, z, yaw] = PUMP_AT, s = Math.sin(yaw), c = Math.cos(yaw), at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], [tw, td, rim] = PUMP.trough; street(makePump(), x, z, yaw, [tw * 2 + 0.04, rim, td * 2 + 0.06], 1.5); { const [px, pz] = at(0, PUMP.pivot[2]); a.box([0.2, 1.4, 0.2], [px, 0.7, pz], { visible: false, rotY: yaw }); }
    const handle = pumpHandle(), g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = yaw; g.add(handle); g.traverse((o) => { o.castShadow = true; }); pumpAt(handle, 1); a.group.add(g); { const [wx, wz] = at(0, 0.35); spotShade(wx, wz, 1.0, 0.5); gp.circle('dirt', wx, wz, 0.9, 0.55); }
    (a.basins ??= []).push({ kind: 'pump', at: [x, 0, z], yaw, out: td, handle }); mark('pump', x, 0, z, yaw);
  }
  const lampAt = [];      // where each lantern's flame is, for the night's light (src/lamps.js)
  for (const [x, z] of [[4.05, -20], [-4.05, -9], [4.05, 2], [-4.05, 5.5], [-4.05, 22], [-13, -25.2], [13, -25.2]]) { street(S.makeLampPost({ pane: false }), x, z, 0, [0.45, 3.3, 0.45]); lampAt.push({ x, y: 3.16, z, ground: 0, pane: [S.POST_PANE.w, S.POST_PANE.h] }); }
  // The Cult has hung its banners on the lamp posts at the square's corners, out over the paving.
  for (const [x, z, rot] of [[-13, -25.2, -2.5], [13, -25.2, 2.5]]) {   // arm along the square's edge, so the cloth faces the square
    const b = makePostBanner('cult_banner', 1.25); b.position.y = 2.72; const o = new THREE.Group(); b.position.z = 0.03; o.add(b);
    a.place(o, [x, 0, z], { rotY: rot, collider: 'none' });
  }
  // (a lantern post's lantern hangs 0.85 m out along its arm, 2.2 m up)
  for (const [x, z, rot] of [[pubDoor[0] + 2.6, pubDoor[1] - 2.6, -Math.PI / 2], [5.7, -19.4, -Math.PI / 2] /* clear of the store's awning */, [PX - 1.6, QUAY - 0.8, 0]]) {
    // (Low enough to reach: these can be put out by hand, D-151.)
    const post = S.makeLanternPost(); let hang = null; post.traverse((o) => { if (o.name === 'lantern_hang') hang = o; }); street(post, x, z, rot, [0.25, 3, 0.25]);
    lampAt.push({ x: x + Math.cos(rot) * 0.85, y: 2.2, z: z - Math.sin(rot) * 0.85, ground: 0, low: true, hang });
  }
  for (const sx of [-1, 1]) {
    const fx = sx * 11.2, fz = 3.0;
    a.place(S.makePicketFence(8), [fx, 0, fz], { collider: [8, 1.0, 0.15] });
    for (let k = -3; k <= 3; k++) keepClear.push([fx + k * 1.3, fz, 1.0]);
  }
  for (const [x, z, len, gate, rot] of PLANK_FENCES) {
    a.place(S.makePlankFence(len, gate), [x, 0, z], { rotY: rot, collider: [len, 1.5, 0.18] });
    for (let k = -2; k <= 2; k++) keepClear.push([x + Math.cos(rot) * k * len / 4, z - Math.sin(rot) * k * len / 4, 1.2]);
  }
  street(S.makeSignpost(), 4.6, -25.6, 0.5, [0.25, 2.5, 0.25]);
  for (const [x, z] of [[-7.6, 1.3], [7.6, 1.3], [-7.6, -19.6], [7.6, -11.2]]) street(S.makeRainBarrel(), x, z, lay() * 6, 'bounds', 1.0, true);

  for (const [x, z, w, r] of [[-5.4, -12.5, 1.4, 0.4], [5.0, -4.5, 1.1, 2.0], [-4.9, 3.0, 1.3, 4.1], [5.3, 9.4, 1.0, 1.0], [-2.6, 20.5, 1.6, 3.0], [3.2, -27.5, 1.5, 5.2], [-6.5, -31, 1.2, 2.4], [8.5, -40, 1.3, 0.7]]) {
    const m = wearMark('mud', w); m.rotation.set(-Math.PI / 2, 0, r); m.position.set(x, 0.025, z); a.place(m, [0, 0, 0], { collider: 'none' });   // mud splashed on the ground
  }

  const stalls = STALLS;
  // Market stalls from Matt's picture, facing the street; a handcart or a stack of cargo by some of them.
  stalls.forEach(([x, z], i) => {
    const face = stallFace(x, i);
    // Amos's (D-092) is solid as what it is, so his goods can lie on the counter and be reached: the counter, the
    // four posts and the awning, with the space between left open. The others stay one solid block.
    const amos = i === 4;
    a.place(K.makeStall(), [x, 0, z], { rotY: face, collider: amos ? [1.9, AMOS_STALL.top, 1.0] : [1.9, 2.2, 1.0] });
    if (amos) {
      // (The awning stays in the walking map, over the counter's own outline: nobody's path changes, and nobody
      // is found a place to stand on the counter.)
      a.box([1.9, 0.3, 1.0], [x, 2.08, z], { visible: false });
      for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) a.box([0.1, 2.15, 0.1], [x + sx * 0.87, 1.075, z + sz * 0.42], { visible: false, nav: false });
    }
    spotShade(x, z, 1.1, 0.7); gp.circle('dirt', x, z, 1.8, 0.8);
  });
  for (const [x, z, r, make] of [[-5.6, 16.6, 0.4, K.makeCargoStack], [7.2, 14.2, -1.2, K.makeHandcart]]) {
    a.place(make(), [x, 0, z], { rotY: r, collider: make === K.makeHandcart ? [0.9, 0.8, 1.3] : [1.3, 1.1, 1.0] });
  }

  // The drifter's camp (D-080): cargo, a handcart and a length of fence out on the open ground east of town, so
  // that he, and whoever comes for him, has something to get behind.
  { const [cx, , cz] = DRIFTER_CAMP.pos;
    for (const [dx, dz, r, make] of [[1.6, 1.4, 0.5, K.makeCargoStack], [-2.6, -2.2, 2.2, K.makeCargoStack], [0.8, -3.4, -0.6, K.makeHandcart], [-5.5, 2.5, 1.1, K.makeCargoStack], [-8, -1.5, 0.2, K.makeCargoStack]])
      a.place(make(), [cx + dx, 0, cz + dz], { rotY: r, collider: make === K.makeHandcart ? [0.9, 0.8, 1.3] : [1.3, 1.1, 1.0] });
    a.place(S.makePlankFence(3.2, false), [cx + 3.4, 0, cz - 0.6], { rotY: Math.PI / 2, collider: [3.2, 1.6, 0.12] });
    gp.circle('dirt', cx, cz, 3.2, 0.8);
    // What he lives by, since he sells things (D-155): his table, between him and whoever comes out from town; a fire to one side of it, with a box to sit on; his bed.
    const T = CAMP.table, F_ = CAMP.fire, yaw = DRIFTER_CAMP.yaw; a.place(makeCampTable(), [T[0], 0, T[1]], { rotY: yaw, collider: [CAMP_TABLE.wide, CAMP_TABLE.top, CAMP_TABLE.deep], nav: false }); a.box([0.3, 0.8, CAMP_TABLE.wide], [T[0] - 0.16, 0.4, T[1]], { visible: false });      // (as he sees it, it is only its far side: he stands right up to it)
    spotShade(T[0], T[1], 0.6, 0.9);
    a.place(makeCampfire(), [F_[0], 0, F_[1]], { collider: [1.0, 0.95, 1.0] }); gp.circle('dirt', F_[0], F_[1], 1.5, 0.7); a.place(makeCrate(0.45), [CAMP.seat[0], 0, CAMP.seat[1]], { rotY: CAMP.seat[2], collider: [0.45, 0.45, 0.45], nav: false, touch: true });      // (the fire is as tall as it is hot: at its real height people walked over it)
    a.place(makeLeanTo(), [CAMP.bed[0], 0, CAMP.bed[1]], { rotY: CAMP.bed[2], collider: 'none' }); a.box([2.16, 1.5, 1.8], [CAMP.bed[0], 0.75, CAMP.bed[1]], { visible: false, rotY: CAMP.bed[2] }); for (const s of [-1, 1]) a.box([0.4, 1.3, 0.56], [CAMP.bed[0] - 1.12, 0.65, CAMP.bed[1] + s * 1.25], { visible: false, rotY: CAMP.bed[2] });
    const flames = makeCampFlames(), at = new THREE.Group(); at.position.set(F_[0], 0, F_[1]); at.add(flames.object); a.group.add(at); a.tickers.push((dt, t) => flames.tick(t)); lampAt.push({ x: F_[0], y: 0.75, z: F_[1], ground: 0, fire: true, strength: 1.15 }); a.campfire = [F_[0], 0.3, F_[1]]; }

  // --- Painting the ground: where the street, the square, the paths, the wet ground and the beach are ---
  const rnd = gp.rand(99);
  gp.rect('cobbles', -3.5, -24, 3.5, 24); gp.rect('cobbles', BEACH_X + 0.4, QUAY - 1.6, 14, QUAY + 1);
  for (let z = -23.5; z < 23.5; z += 0.8) for (const sx of [-1, 1]) if (rnd() < 0.45) gp.circle('cobbles', sx * (3.0 + rnd() * 0.5), z, 0.18 + rnd() * 0.22, 0);   // grass in the gaps at the edges
  gp.blur('cobbles', 0.3);
  for (const sx of [-1, 1]) gp.rect('dirt', sx < 0 ? -6.2 : 3.5, -24, sx < 0 ? -3.5 : 6.2, QUAY - 1.4);
  gp.rect('dirt', -40, QUAY - 2.2, BEACH_X + 0.4, QUAY + 0.5);                                        // lane along to the beach
  gp.circle('dirt', -6.5, pubDoor[1], 1.8, 0.9);                                              // the pub porch
  gp.circle('dirt', 6.4, -15, 1.6, 0.8);                                                      // the store's step
  for (let i = 0; i < 40; i++) gp.circle('dirt', (rnd() - 0.5) * 100, -60 + rnd() * 78, 0.6 + rnd() * 1.6, 0.35 + rnd() * 0.4);   // bare patches
  gp.blur('dirt', 0.7);
  gp.rect('paving', -14, -46, 14, -24); gp.rect('paving', -4.5, -50.2, 1.5, -45.5);
  for (let i = 0; i < 45; i++) gp.circle('paving', (rnd() - 0.5) * 28, -46 + rnd() * 22, 0.25 + rnd() * 0.45, 0);              // missing slabs
  for (let z = -46; z < -24; z += 0.9) for (const sx of [-1, 1]) if (rnd() < 0.5) gp.circle('paving', sx * (13.4 + rnd() * 0.6), z, 0.3 + rnd() * 0.3, 0);
  gp.blur('paving', 0.25);
  for (const [x, z, r] of [[-34, 18, 6], [-28, 20.5, 4], [-43, 16, 5], [-25, -4, 4.5], [-26, -12, 3.5], [-25, 4, 4], [27, 8, 4], [-10, 21.5, 2.2]]) gp.circle('wet', x, z, r, 0.85);
  for (const [x, z, rx, rz] of TALL_GRASS) gp.circle('wet', x, z, Math.max(rx, rz) * 0.9, 0.7);
  gp.blur('wet', 1.6);
  gp.rect('beach', -60, QUAY, BEACH_X + 0.1, 42); gp.rect('beach', -60, QUAY - 1.4, BEACH_X - 1, QUAY, 0.55);
  gp.blur('beach', 0.8);
  gp.rect('flat', -6.6, -24.5, 6.6, QUAY); gp.rect('flat', -15.5, -47.5, 15.5, -23); gp.rect('flat', -45, QUAY - 3, 30, QUAY + 3); gp.rect('flat', -60, QUAY, BEACH_X, 42);
  gp.blur('flat', 1.2);
  gp.blur('shade', 0.9);
  gp.rect('block', -3.0, -24, 3.0, 24);                                                       // weeds only at the cobbles' edges
  // --- The sea (made first: the ground's beach reads its waves) ---
  const sea = makeWater({
    level: WATER, sky: a.env.bg, detail, shoreRect: [-60, QUAY - 2, 120, 40],
    isLand: (x, z) => z < QUAY || (x < BEACH_X && z < QUAY + 1.7 * 16 / 3) || (x > 14 && x < 30 && z < QUAY + 18),
  });
  const ground = buildGround(gp, {
    height: (x, z) => (z > QUAY ? -(z - QUAY) * 3 / 16 : 0),
    isSea: (x, z) => z > QUAY + 0.01 && x > BEACH_X,
    detail, shore: sea.wet,       // the beach's stones are wet where a wave has just been (D-069)
  });
  a.group.add(ground.mesh, ground.scatter.group);
  a.tall = makeTallGrass(TALL_GRASS.map(([x, z, rx, rz, rot]) => ({ x, z, rx, rz, rot })), () => 0, gp.rand(151), detail === 'low'); a.group.add(a.tall.mesh); a.onDispose.push(() => a.tall.dispose());
  // One of the pier's boards has worked loose: it gives, and it is heard (src/hush.js).
  { const b = looseBoard(1.75, 0.24); b.position.set(PX - 0.75, 0, QUAY + 8.75); a.group.add(b); a.creaks = [{ x: PX - 0.75, z: QUAY + 8.75, y: 0, hx: 0.87, hz: 0.12, mesh: b, tilt: 0.055, up: 0.018 }]; }
  // What is underfoot, for the sound of a step (D-085). It follows the paint above: boards wherever you stand clear of
  // the ground (a pier, a porch, a step), stone on the cobbled street and the quay, shingle on the beach, earth elsewhere.
  a.surfaceAt = (x, z, feetY) => {
    if (feetY > (z > QUAY ? -(z - QUAY) * 3 / 16 : 0) + 0.12) return 'wood';
    if (z > QUAY && x < BEACH_X) return 'gravel';
    if ((Math.abs(x) <= 3.5 && Math.abs(z) <= 24) || (x >= BEACH_X + 0.4 && x <= 14 && z >= QUAY - 1.6 && z <= QUAY + 1)) return 'stone';
    return 'dirt';
  };
  // Where the town's sounds come from (src/sound.js airMix): the water's edge, and the pub's door.
  a.sounds = { shore: QUAY, pubDoor };
  a.tickers.push((dt, t, camera) => ground.scatter.update(camera.position.x, camera.position.z));

  // --- The sky and the far shore ---
  const sky = makeSky(a.env.bg), far = makeFarLand({ townZ1: QUAY });
  a.group.add(sea.mesh, sky.mesh, far.group);
  a.seaLift = () => sea.mesh.position.y;      // the swell's rise and fall
  a.seaAt = sea.heightAt;                      // the water's height at a point, waves included
  a.wetAt = sea.wet.at;                        // how wet the beach's stones are at a point (tests)
  a.tickers.push((dt, t, camera) => { sea.tick(t); sky.follow(camera, t); });
  a.setLight = (L) => { sea.setLight(L); sky.setLight(L); };
  // Benchmark only: the sea and sky drawn in flat colour, to measure what their shaders cost on the Chromebook.
  const plainSea = new THREE.MeshBasicMaterial({ color: 0x4d6e72, fog: true }), plainSky = new THREE.MeshBasicMaterial({ color: 0xaab7b0, side: THREE.BackSide, fog: false, depthWrite: false });
  const fancy = { sea: sea.mesh.material, sky: sky.mesh.material };
  a.benchPlain = (on) => { sea.mesh.material = on ? plainSea : fancy.sea; sky.mesh.material = on ? plainSky : fancy.sky; };
  a.onDispose.push(() => { plainSea.dispose(); plainSky.dispose(); });
  a.onDispose.push(ground.dispose, sea.dispose, sky.dispose, far.dispose);
  a.setDetail = (level) => { ground.setDetail(level); sea.setDetail(level); };

  let c = 0;
  for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) a.crate(`crate-${c++}`, [3.4 + i * 0.64 + row * 0.32, 0.3 + row * 0.6, 21 - 0.0]);
  for (const [x, z] of [[-4.5, 9], [4.4, -8], [-3.9, -19], [9, 21], [-12, 22.5], [17, 25.5], [6.3, -12]]) a.crate(`crate-${c++}`, [x, 0.3, z]);

  // The workbench on the quay (D-141, src/wear.js): between the stalls and Odessa's bench, its front to the street and the water.
  { const [x, z, r] = WORKBENCH_AT; a.place(makeWorkbench(), [x, 0, z], { rotY: r, collider: [WORKBENCH.w, WORKBENCH.top, WORKBENCH.d] }); spotShade(x, z, 0.9, 0.6); gp.circle('dirt', x + Math.sin(r) * 0.8, z + Math.cos(r) * 0.8, 1.0, 0.7); mark('workbench', x, 0, z, r);
    a.workbench = { x, z, yaw: r, top: WORKBENCH.top, at: toWorld([WORKBENCH.work[0], WORKBENCH.work[2]], [x, z], r), stand: toWorld([WORKBENCH.work[0], WORKBENCH.stand], [x, z], r) }; }
  // The pier's things to try out: one of each hand weapon, gun and piece of armor, free to take. Since things are sold (D-155) they are there only with `?pier` on the end of the
  // address (Matt's card, Dec 29: "Gone, plus a test link").
  if (PIER_STOCKED) stockPier(a);
  // What the drifter has laid out on his table (D-155; src/trade.js): x along it, z toward whoever has come to look. There is another of each a few days after one goes.
  for (const [k, x, z, yaw] of [['machete', -0.2, 0.18, 1.62], ['homemade_gun', -0.33, -0.04, 0.22], ['flare_gun', 0.31, 0.15, 0.4], ['flare_pair', 0.49, 0.12, 0.5], ['revolver', 0.16, -0.07, -0.35], ['ammo_box', 0.46, -0.09, 0.3]]) {
    const d = a.thing(`${k}-4`, k, [CAMP.table[0] - z, CAMP_TABLE.top + 0.06, CAMP.table[1] + x]); d.body.setTranslation({ x: CAMP.table[0] - z, y: CAMP_TABLE.top + d.half[1] + 0.006, z: CAMP.table[1] + x }, false); d.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false); d.owner = 'drifter'; a.sell(d, 'drifter');
  }
  // (And five lockpicks in a leather roll: D-158.)
  { const at = [CAMP.table[0] - 0.13, CAMP_TABLE.top, CAMP.table[1] - 0.6]; layPicks(a, 5, at, -Math.PI / 2 + 0.12, 'drifter'); }
  // And a few where people use them, which are somebody's: Odessa's knife on the workbench, the boat hook and the gaff out by the boats, the Pruitts' shovel by their house; and a pipe that is nobody's, by the plant.
  for (const [id, k, x, y, z, owner, yaw] of [['gutting_knife-3', 'gutting_knife', ...onWorkbench(-0.3, -0.04), 'odessa', -0.1], ['boat_hook-3', 'boat_hook', PIER_X + 1.45, 0.12, QUAY + 8.2, 'odessa', Math.PI / 2 - 0.05], ['gaff-3', 'gaff', PIER_X + 1.0, 0.12, QUAY + 11.6, 'junie', 0.5], ['shovel-3', 'shovel', -8.2, 0.12, 2.6, 'eli', 0.4], ['pipe-3', 'pipe', 13.4, 0.12, QUAY - 1.7, null, 1.1]]) {
    const d = a.thing(id, k, [x, y, z]); if (!d) continue; d.owner = owner; d.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false);
  }
  // The pub door: interiors load here.
  a.doors.push({ pos: new THREE.Vector3(pubDoor[0] + 1, 0, pubDoor[1]), radius: 2.2, to: 'pub', label: 'Enter the pub', spawn: { pos: [2, 0, 3.9], yaw: 0 } });
  { const p = toWorld([STORE.doorX, STORE.d / 2 + 0.8], STORE_AT, STORE_ROT);
    a.doors.push({ pos: new THREE.Vector3(p[0], 0, p[1]), radius: 1.5, to: 'store', label: 'Enter the store', lock: keyhole(STORE_LOCK, STORE.doorX, 0, STORE.d, STORE_AT, STORE_ROT), spawn: { pos: [STORE.doorX, 0, STORE.d / 2 - 1.0], yaw: 0 } }); }
  for (const i of HOUSES_WITH_INSIDES) {
    const [hx, hz, hr] = HOUSES[i], dx = houseOpenings(i).doorX, p = toWorld([dx, HOUSE.d / 2 + 0.9], [hx, hz], hr);
    a.doors.push({ pos: new THREE.Vector3(p[0], 0.4, p[1]), radius: 1.5, to: `house-${i}`, label: 'Enter the house', lock: keyhole(doorLock(0.92), dx, 0.4, HOUSE.d, [hx, hz], hr), spawn: { pos: [dx, 0, HOUSE.d / 2 - 1.0], yaw: 0 } });
  }

  a.finalize({ cs: 0.3, ch: 0.15 });

  // The drifter's three places in his camp (D-155): behind his table, at his fire, and sat on his box beside it. Nobody else's (`camp`: a body out here is still a long way out of town).
  { const [tx, tz] = CAMP.table, [fx, fz] = CAMP.fire, [sx, sz, sr] = CAMP.seat, own = { owner: 'drifter', camp: true };
    a.addSpot('work', [tx + 0.66, 0, tz], DRIFTER_CAMP.yaw, { ...own, name: 'camp-table', work: { do: 'rest', at: [tx + 0.25, CAMP_TABLE.top + 0.006, tz] } });
    a.addSpot('work', [fx + 0.55, 0, fz - 1.0], Math.atan2(-0.55, 1.0), { ...own, name: 'camp-fire', work: { do: 'fire', at: [fx, 0.2, fz] } });
    a.addSpot('sit', [sx, 0, sz], sr, { ...own, name: 'camp-seat', seatH: 0.42, approach: [sx + Math.sin(sr) * 0.75, 0, sz + Math.cos(sr) * 0.75] }); }

  // --- Spots ---
  benches.forEach(([x, z, rot], i) => {
    if (i === 5) return;                       // the bench by Betty is the routines' (TOWN_SPOTS)
    for (const side of [-0.45, 0.45]) {
      const [sx, sz] = toWorld([side, 0], [x, z], rot), [ax, az] = toWorld([side, 0.9], [x, z], rot);
      a.addSpot('sit', [sx, 0, sz], rot, { approach: [ax, 0, az], seatH: 0.45 });
    }
  });
  stalls.forEach(([x, z], i) => {
    if (i === 4) return;                       // Amos's stall (TOWN_SPOTS)
    // (Behind the counter, as whoever keeps it stands, D-122: they used to stand out in front of it, or askew.)
    const [ax, az] = toWorld([0.1, -0.94], [x, z], stallFace(x, i)), [wx, wz] = toWorld([0.1, -0.29], [x, z], stallFace(x, i));
    a.addSpot('work', [ax, 0, az], stallFace(x, i), { work: { do: 'wipe', at: [wx, 0.93, wz] } });
  });
  // (Where the firewood is split: its logs, its pile and its axe, D-123. The ground there is 5 cm up.)
  for (const [name, t] of Object.entries(TOWN_SPOTS)) a.addSpot(t.type, t.pos, t.yaw, { approach: t.approach, seatH: t.seatH, anim: t.anim, noGlide: t.noGlide, work: t.work, slots: t.slots, name });
  { const c = a.named['chopping-block']; a.wood = new Woodpile(a, { x: c.approach.x, y: 0.05, z: c.approach.z }, c.yaw, toolMesh('axe')); a.tickers.push((dt) => a.wood.tick(dt)); a.onDispose.push(() => a.wood.dispose()); }
  const plantDoor = toWorld([TIDAL.doorX, TIDAL.d / 2 + 1.2], [22, QUAY + 9], Math.PI);
  a.addSpot('work', [plantDoor[0], 0, plantDoor[1]], Math.PI, { anim: 'Idle_FoldArms_Loop' });                          // at the plant's doors
  for (const [x, z, yaw] of [[PX - 1.6, QUAY + 6, -Math.PI / 2], [PX + 1.6, QUAY + 11, Math.PI / 2], [PX, QUAY + PL - 0.6, 0]]) {
    a.addSpot('work', [x, 0, z], yaw, { anim: yaw ? 'Idle_FoldArms_Loop' : 'Idle_Loop' });             // looking over the water from the pier
  }
  // Places to stand, never closer than 3.1 m to one another, so idle people don't bunch up (the smoke test checks it).
  const standing = [];
  const stand = (x, z, yaw) => {
    if (standing.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 3.1)) return false;
    if (keepClear.some(([kx, kz, r]) => Math.hypot(kx - x, kz - z) < r)) return false;
    standing.push([x, z]); a.addSpot('stand', [x, 0, z], yaw); return true;
  };
  for (let z = -22; z <= 22; z += 3.5) for (const x of [-4.8, 4.8]) {
    if (Math.abs(z - pubDoor[1]) < 2 && x < 0) continue;
    stand(x + (lay() - 0.5) * 0.6, z + (lay() - 0.5) * 0.4, lay() * 6.28);
  }
  for (let x = -20; x <= 12; x += 3.5) stand(x + (lay() - 0.5) * 0.3, QUAY - 1.4, (lay() - 0.5) * 0.8);   // watching the sea
  for (let i = 0, tries = 0; i < 24 && tries < 400; tries++) {
    const x = BETTY[0] + (lay() - 0.5) * 24, z = BETTY[1] + (lay() - 0.5) * 18;
    if (Math.hypot(x - BETTY[0], z - BETTY[1]) < 2.6 || Math.abs(Math.hypot(x - BETTY[0], z - BETTY[1]) - 7) < 1) continue;
    if (stand(x, z, Math.atan2(BETTY[0] - x, BETTY[1] - z))) i++;                          // people in the square face the statue
  }

  // Everyone without a written routine (D-071): out by day, home through a door in the evening, back in the morning.
  // (The two who used to spar in the square for show are gone: there is real fighting now, D-070.)
  a.fillers = {
    // The six named people count towards the number on the menu, and so does whoever of the watch is out by day (D-140); with them away (the benchmark) all are ordinary.
    list: (count, all) => Array.from({ length: Math.max(0, count - (all ? 0 : 7)) }, (_, i) => i + (all ? 0 : 7)),
    hours: (i) => { const u = hash01(i), v = hash01(i * 31 + 7); return [5.75 + u * 1.75, i % 9 === 0 ? 22.5 + v : 18.5 + v * 2.5]; },
    door: (i) => HOME_DOORS[i % HOME_DOORS.length],
  };


  a.spawn = { pos: [0.5, 0, -21], yaw: Math.PI };
  // Where the Mouton sisters come in with their handcart, and wheel the dead away to (D-119: the west end of the
  // lane, the stand-in until the smokehouse and the ice house are built in phase 5).
  a.collect = { from: [-38.5, 0, QUAY - 1.0], cart: true };

  // For the benchmark only: up to 42 more buildings in three side streets on each side of the town, nearest first,
  // merged in blocks of up to three (as a full-size town would be, so blocks out of view are skipped). Not solid,
  // no navigation: they only measure what drawing a bigger town costs. Returns a function that removes them.
  a.benchBuildings = (count) => {
    const kinds = [(i) => makeHouse(i), (i) => makeHouse(i + 1), () => makeStore(), () => makePub(), (i) => makeHouse(i + 2), () => makeVisitorCenter()];
    const rows = [-63, -51, -39, -27, -15, -3, 9], spots = [];
    for (const col of [31, 43, 55]) for (const side of [-1, 1]) rows.forEach((z, r) => spots.push({ x: side * col, z, side, band: `${side * col}:${Math.floor(r / 3)}` }));
    const blocks = new Map();
    spots.slice(0, count).forEach((sp, i) => {
      const b = kinds[i % kinds.length](i);
      b.position.set(sp.x, 0, sp.z); b.rotation.y = sp.side > 0 ? -Math.PI / 2 : Math.PI / 2;   // facing the town
      if (!blocks.has(sp.band)) blocks.set(sp.band, new THREE.Group());
      blocks.get(sp.band).add(b);
    });
    const group = new THREE.Group(); group.name = 'bench-buildings';
    for (const g of blocks.values()) group.add(bake(g));
    a.group.add(group);
    return () => { a.group.remove(group); group.traverse((o) => o.geometry?.dispose()); };
  };

  // --- The night's light from the lamps and lanterns (src/lamps.js) ---
  // (And two that move: a lantern in the hand of whoever is on the watch, src/watch.js. Out of sight until it is carried.)
  const carried = [0, 1, 2].map(() => ({ x: 0, y: -60, z: 0, ground: -60, moves: true })), lights = makeStreetLights([...lampAt, ...carried]); a.carriedLights = carried;
  a.group.add(lights.group); a.streetLights = lights;
  a.tickers.push((dt, t, camera) => lights.update(camera));

  // --- The creature at the edge of town (D-070): one mutated wild dog, the stand-in for phase 1 ---
  await loadCreatures();
  a.addCreature('dog', DOG_HOME, { yaw: 1.2 });
  return a;
}

/** One of everything there is to fight with and wear, on the pier and outside the pub: for trying things out (`?pier`, src/config.js). */
function stockPier(a) {
  // The hand weapons (D-141). One of each in a row at the head of the pier, on its east side, free to take; with two torches and two kits.
  for (const [k, x, z] of [['boat_hook', -5.35, 1.3], ['shovel', -4.95, 1.55], ['torch', -5.85, 1.52], ['gaff', -4.9, 1.82], ['torch', -5.75, 1.75], ['pipe', -4.8, 2.06], ['watch_club', -5.55, 2.03], ['baton', -4.75, 2.28], ['belaying_pin', -5.4, 2.25], ['sickle', -4.68, 2.55], ['gutting_knife', -5.2, 2.48], ['mending_kit', -4.6, 2.85], ['mending_kit', -4.92, 2.83]])
    a.thing(`${k}-${k === 'torch' && x > -5.8 || k === 'mending_kit' && x < -4.7 ? 2 : 1}`, k, [x, 0.12, QUAY + z]);
  // A pry bar on the pier, by the cargo, to test with (D-133): the drifter carries the other one.
  a.thing('pry_bar-1', 'pry_bar', [PIER_X + 0.1, 0.12, QUAY + 4.2]); a.thing('machete-1', 'machete', [PIER_X + 0.45, 0.12, QUAY + 3.6]);
  // (And three molotovs beside them: until lamp oil comes in a can, build 5, they are found and not made. D-138.)
  for (const [i, x, z] of [[1, 0.72, 4.3], [2, 0.86, 4.52], [3, 0.7, 4.7]]) a.thing(`molotov-${i}`, 'molotov', [PIER_X + x, 0.2, QUAY + z]);
  // A revolver and a box of rounds, lying outside the pub door for the test town (D-080): the first gun to find.
  a.thing('lamp_oil-1', 'lamp_oil', [PIER_X - 0.3, 0.23, QUAY + 4.72]);      // (and a can of lamp oil by them, for the lanterns on the boats: anybody's. D-152)
  a.thing('revolver-1', 'revolver', [PUB_EXIT.pos[0] + 1.1, 0.25, PUB_EXIT.pos[2] + 1.3]);
  a.thing('ammo_box-1', 'ammo_box', [PUB_EXIT.pos[0] + 0.8, 0.25, PUB_EXIT.pos[2] + 1.6]);

  // The other guns (build C, D-142): one of each across from the row of weapons, on the west side of the pier, with something to load each of them with. Free to
  // take, as those are, until things are sold (build 6). The old ones people keep at home are in their homes (house.js, pub.js, store.js).
  for (const [k, x, z, yaw] of [['shotgun', -1.25, 2.05, 1.5], ['hunting_rifle', -1.22, 2.4, 1.62], ['lever_rifle', -1.3, 2.74, 1.53], ['speargun', -1.24, 3.1, 1.6], ['sawed_off', -1.55, 3.48, 1.45], ['homemade_gun', -1.0, 3.46, 1.7], ['flare_gun', -1.68, 3.86, 1.5], ['company_pistol', -1.3, 3.88, 1.62],
    ['shell_bundle', -0.5, 2.04, 0.3], ['shell_bundle', -0.62, 3.5, 1.1], ['rifle_strip', -0.44, 2.4, 0.4], ['ammo_box', -0.55, 2.72, 0.5], ['spear_bundle', -0.2, 3.12, 1.5], ['flare_pair', -0.92, 3.84, 0.9], ['company_tin', -0.66, 3.95, 0.6]]) {
    const n = k === 'ammo_box' ? 2 : k === 'shell_bundle' && z > 3 ? 2 : 1, d = a.thing(`${k}-${n}`, k, [PIER_X + x, 0.1, QUAY + z]); d.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false);
  }

  // Armor to try out (build D, D-148), past the hand weapons on the same side. The apron belongs on a hook in the smokehouse and the diver's jacket at the salvage yard (phase 5), and
  // in the finished game the Company's vest and helmet are only in main quest 6: here for now (Matt, Dec 27: "Putting them on the pier to try out is fine for now").
  // (On a table: people walked through them on the planks, and took them along. On the west side it stood where people go into the rowboat.)
  { const [x0, z0] = [PIER_X + 1.48, QUAY + 3.72], top = 0.775; a.place(F.makeTable(), [x0, 0, z0], { collider: [0.95, 0.8, 0.95] });
    for (const [k, x, z, yaw] of [['company_vest', 0.14, -0.2, -Math.PI / 2], ['company_helmet', -0.29, -0.2, -1.3], ['diver_jacket', 0.18, 0.22, Math.PI], ['leather_apron', -0.24, 0.24, 3.0]]) { const d = a.thing(`${k}-1`, k, [x0 + x, top + FOLDED[k][1] + 0.004, z0 + z]); d.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false); } }
}

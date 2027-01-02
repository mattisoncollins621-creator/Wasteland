// The store's inside (phase 1, step 1): the size of the outside, built from catalog parts. The shop at the front with
// the counter across it and shelves of stock on both sides; behind a wall, the back room where the storekeeper Amos
// and his daughter Junie live (two beds, a table, a stove, a dresser with a sink). The windows, door and stove pipe
// come from the outside's list (STORE_OPENINGS).
import * as THREE from 'three';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters } from '../assets.js';
import { makeRug, wearMark } from '../models/signs.js';
import { STORE, STORE_OPENINGS } from '../models/store.js';
import { M } from '../models/materials.js';
import * as F from '../models/furniture.js';
import * as H_ from '../models/home.js';
import { shell, window, frontDoor, ceilingBulb } from './interior.js';
import { box } from '../models/kit.js';
import { FOLDED, loadFolded } from '../models/clothes.js';
import { STORE_EXIT, layPicks } from './town.js';

/** Who shops here, and when. */
export const STORE_CROWD = { list: (count) => Array.from({ length: count ? Math.min(3, Math.max(1, Math.round(count / 20))) : 0 }, (_, i) => i + 20), hours: (i) => [7.5 + (i % 3) * 1.5, 17.6 - (i % 2) * 2] };
export async function buildStore() {
  await Promise.all([loadCharacters(), loadFolded()]);
  const W = STORE.w, D = STORE.d, H = STORE.wall;
  const a = new Area('store', 'the store');
  a.env = { bg: 0x14110e, fogNear: 30, fogFar: 60, hemi: 0.9, sun: 0.35 };   // warm room light, the bulbs on top (D-058)
  const parts = shell(a, { W, D, floors: [H], wall: M.siding() });
  const { look, seat } = parts;
  const s = STORE_OPENINGS.shop;
  window(a, { ...s, w: s.w, h: s.h, glass: 'shop' }, W, D);
  for (const o of STORE_OPENINGS.windows) window(a, { ...o, w: 1.0, h: 1.3 }, W, D);
  frontDoor(a, { x: STORE.doorX, w: 0.92, label: 'Leave the store', spawn: STORE_EXIT, D });

  // The back room (Matt, Dec 16: Amos and his daughter Junie live there): a wall across the store at z = PZ with a
  // doorway behind the counter. Both beds have their heads to the back wall; the table sits clear of them by the
  // dresser and the stove, which stands under the outside's roof pipe.
  const PZ = -1.2, DOOR0 = 0.0, DOOR1 = 1.0;
  const { solid } = parts;
  solid([DOOR0 + W / 2, H, 0.12], [(DOOR0 - W / 2) / 2, H / 2, PZ], M.siding(), { swap: true });
  solid([W / 2 - DOOR1, H, 0.12], [(DOOR1 + W / 2) / 2, H / 2, PZ], M.siding(), { swap: true });
  solid([DOOR1 - DOOR0, H - 2.25, 0.12], [(DOOR0 + DOOR1) / 2, 2.25 + (H - 2.25) / 2, PZ], M.siding(), { swap: true, nav: false });
  for (const side of [-1, 1]) {           // the wainscot and its rail on both faces of the new wall, either side of the doorway
    for (const [x0, x1] of [[-W / 2, DOOR0], [DOOR1, W / 2]]) {
      look(box(x1 - x0, 1.0, 0.03, M.sage(), { tile: 1.6, swap: true }), [(x0 + x1) / 2, 0.5, PZ + side * 0.075]);
      look(box(x1 - x0, 0.06, 0.07, M.drift()), [(x0 + x1) / 2, 1.02, PZ + side * 0.095]);
    }
  }
  look(box(DOOR1 - DOOR0 + 0.2, 0.12, 0.16, M.drift()), [(DOOR0 + DOOR1) / 2, 2.25, PZ]);    // the lintel
  const BED_Z = -D / 2 + 1.0, beds = [[-3.05, BED_Z], [-1.35, BED_Z]];
  for (const [x, z] of beds) a.place(F.makeBed(), [x, 0, z]);
  a.place(F.makeNightstand(), [-2.2, 0, -D / 2 + 0.3]);
  const CHEST_AT = [-0.17, 0, -D / 2 + 0.45]; a.chest('amos', CHEST_AT, { padlock: true });      // (by the back wall, past Junie's bed, where there is room to stand in front of it: D-156)
  const [sx, sz] = STORE_OPENINGS.pipe;                                            // the stove, under the roof pipe
  a.place(H_.makeStove(H), [sx - H_.STOVE_PIPE[0], 0, sz - H_.STOVE_PIPE[1]], { collider: [0.8, 0.9, 0.6] }); a.warm = [[sx, 0, sz]];
  a.place(H_.makeDrySink(), [2.75, 0, PZ - 0.4], { rotY: Math.PI });                // against the new wall (clear of its rail), facing the room
  // Electric bulbs on the plant (D-058): one over the shop floor in front of the counter, one in the back room.
  ceilingBulb(a, look, [0.2, H, 1.7], 0.85);
  ceilingBulb(a, look, [-0.4, H, -2.7], 0.75);
  const seats = [], TX = 1.35, TZ = -3.0;
  a.place(F.makeTable(), [TX, 0, TZ], { pad: -0.1 });
  for (const [dx, rot] of [[-0.85, Math.PI / 2], [0.85, -Math.PI / 2]]) {
    const p = [TX + dx, 0, TZ];
    seat(F.makeChair(), p, rot);
    seats.push([p, rot, [p[0], 0, p[2] + 0.75], 0.45]);       // sat down into from the front, where there's room
  }

  // The shop: the counter across it in front of the back room (the storekeeper behind, by the doorway), shelves of
  // stock on both side walls, barrels by the door, crates by the counter.
  const cz = 0.1;
  a.place(F.makeBar(3.4), [-0.3, 0, cz]);
  seat(F.makeStool(), [-1.6, 0, -0.65]);
  a.place(F.makeShelves(2.0, 2.1, 5), [-W / 2 + 0.2, 0, 1.9], { collider: 'parts', rotY: Math.PI / 2, pad: -0.05 });
  a.place(F.makeShelves(2.0, 2.1, 3), [W / 2 - 0.2, 0, 1.9], { collider: 'parts', rotY: -Math.PI / 2, pad: -0.05 });
  for (const [x, z] of [[3.3, 3.95], [3.3, 3.35]]) a.place(F.makeBarrel(), [x, 0, z]);
  const RACK = [[-2.42, 3.82], [-1.5, 3.82]]; for (const [x, z] of RACK) a.place(F.makeTable(), [x, 0, z], { pad: -0.05 });      // (under the shop window: the clothes he has, D-148)
  const FOOD_AT = [-0.5, 3.82]; a.place(F.makeTable(), [FOOD_AT[0], 0, FOOD_AT[1]], { pad: -0.05 }); { const c = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.006, 0.8), M.linen()); c.position.set(FOOD_AT[0], 0.763, FOOD_AT[1]); c.receiveShadow = true; look(c, [0, 0, 0]); }      // (food: D-155)
  look(makeRug(1.5), [-0.3, 0, 2.3]);
  { const m = wearMark('water_ring', 1.0); m.rotation.x = -Math.PI / 2; m.position.set(0.9, 0.004, 3.0); look(m, [0, 0, 0]); }

  // Goods to knock about: on the counter and the back-room table, and crates of stock on the floor.
  let c = 0;
  const loose = (kind, x, y, z) => { const { mesh, half } = F.tableware(kind); a._addDynamic(`${kind}-${c++}`, mesh, half, [x, y + half[1] + 0.003, z], { density: 0.6 }); };
  const TOP = 1.03;
  loose('jug', -1.55, TOP, cz + 0.05); loose('bottle', -1.2, TOP, cz - 0.03); loose('lantern', 0.95, TOP, cz); loose('bowl', -0.93, TOP, cz + 0.12);      // (clear of where Amos wipes)
  loose('mug', TX - 0.2, 0.76, TZ + 0.1); loose('candle', TX + 0.15, 0.76, TZ - 0.2);
  // (What he has to sell to work with and see by, his until things are sold: D-141.)
  a.thing('sickle-1', 'sickle', [-2.9, 1.06, 0.4]); a.thing('torch-1', 'torch', [0.42, TOP + 0.05, cz + 0.12]); a.thing('torch-2', 'torch', [0.4, TOP + 0.05, cz + 0.03]); a.thing('mending_kit-1', 'mending_kit', [1.22, TOP + 0.06, cz + 0.05]);
  // Clothes (build D, D-148; the Story chat's places for them, part 11): pants along the window, tops in front of them, and a cap and gloves on the crate by the counter. His, until he
  // sells things (build 6).
  const lay = (kind, x, y, z, yaw) => { const d = a.sell(a.thing(`${kind}-1`, kind, [x, y + FOLDED[kind][1] + 0.004, z]), 'amos'); d.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false); };
  ['canvas_pants', 'wool_pants', 'denim_pants', 'patched_pants'].forEach((k, i) => lay(k, RACK[i >> 1][0] + (i % 2 ? 0.21 : -0.21), 0.775, 4.03, Math.PI + [0.05, -0.04, 0.03, -0.06][i]));
  ['navy_sweater', 'rust_coat', 'red_shirt', 'oiled_jacket'].forEach((k, i) => lay(k, RACK[i >> 1][0] + (i % 2 ? 0.21 : -0.21), 0.775, 3.6, Math.PI + [-0.04, 0.05, -0.05, 0.03][i]));
  lay('knit_cap', -2.42, 0.5, 0.47, 2.6); lay('fingerless_gloves', -2.17, 0.5, 0.44, 2.9);
  // Food, on a cloth on a table of its own by the door (D-155): bread, and what comes off the boats. And bandages, a few rounds, and two more tools to work with.
  for (const [k, n, x, z, yaw] of [['loaf', 1, -0.295, 0.25, 0.06], ['loaf', 2, 0.0, 0.26, 1.6], ['loaf', 3, 0.295, 0.25, 3.1], ['salted_fish', 1, -0.24, -0.04, 0.12], ['salted_fish', 2, 0.12, -0.05, 0.2], ['fresh_fish', 1, -0.2, -0.28, -0.05], ['smoked_fish', 1, 0.3, -0.22, 1.35], ['smoked_fish', 2, 0.14, -0.27, 0.1]]) {
    const d = a.sell(a.thing(`${k}-${n}`, k, [FOOD_AT[0] + x, 0.79, FOOD_AT[1] + z]), 'amos'); d.body.setTranslation({ x: FOOD_AT[0] + x, y: 0.768 + d.half[1], z: FOOD_AT[1] + z }, false); d.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false); }
  for (const [k, n, x, y, z, yaw] of [['bandage', 1, 0.14, TOP, cz + 0.2, 0.2], ['bandage', 2, 0.25, TOP, cz + 0.22, -0.3], ['ammo_box', 1, -1.86, TOP, cz + 0.1, 0.2], ['ammo_box', 2, -1.87, TOP, cz - 0.05, -0.15], ['gutting_knife', 1, -2.86, 1.0, 0.55, 1.5], ['pry_bar', 1, -2.36, 0.5, 0.29, 1.52]]) {
    const d = a.sell(a.thing(`${k}-${n}`, k, [x, y + 0.05, z]), 'amos'); d.body.setTranslation({ x, y: y + d.half[1] + 0.004, z }, false); d.body.setRotation({ x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) }, false); }
  for (const id of ['sickle-1', 'torch-1', 'torch-2', 'mending_kit-1']) a.sell(a.dynamics.find((d) => d.id === id), 'amos'); a.sell(a.dynamics.find((d) => /^lantern-/.test(d.id)), 'amos');
  for (const [x, z] of [[-2.9, 0.4], [-2.3, 0.45]]) a.crate(`crate-${c++}`, [x, 0.25, z], 0.5);
  a.crate(`crate-${c++}`, [-2.9, 0.75, 0.4], 0.5);
  // (Amos's own rifle, in his chest in the back room: D-142, D-156.)
  { const d = a.thing('lever_rifle-2', 'lever_rifle', [CHEST_AT[0], 0.115, CHEST_AT[2]]); d.marks = { w: 40 }; d.body.setRotation({ x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 }, false); }
  // (Lamp oil, D-152: a can on the counter and one on the floor at its end. He has it until act one's quests are in: then he runs out, docs/STORY.md.)
  for (const [n, x, y, z] of [[1, 0.68, TOP + 0.115, cz - 0.03], [2, 1.72, 0.115, cz + 0.05]]) a.sell(a.thing(`lamp_oil-${n}`, 'lamp_oil', [x, y, z]), 'amos');
  // (Three lockpicks in a leather roll on the counter, by the lamp oil: D-158.)
  layPicks(a, 3, [0.71, TOP, cz + 0.2], 0.12, 'amos');
  a.clutterCount = c;

  a.finalize({ cs: 0.1, ch: 0.1, agentRadius: 0.25, maxAgents: 16 });

  // Spots: behind the counter, at the shelves, at the stove and the sink, the back-room table and beds, and places to
  // stand and browse.
  // The back room is Amos's and Junie's (src/routines.js): their chairs, their beds, and Amos's place at the counter.
  seats.forEach(([seat, rot, approach, seatH], i) => a.addSpot('sit', seat, rot, { approach, seatH, name: ['back-a', 'back-b'][i], slots: i ? undefined : [{ x: -0.1, y: 0, z: 0.62 }] }));
  a.addSpot('sleep', [beds[0][0], 0.42, BED_Z], Math.PI, { approach: [-2.2, 0, BED_Z + 0.9], name: 'bed-amos', owner: 'amos' });
  a.addSpot('sleep', [beds[1][0], 0.42, BED_Z], Math.PI, { approach: [-0.4, 0, BED_Z + 0.6], name: 'bed-junie', owner: 'junie' });
  a.addSpot('work', [-0.3, 0, -0.62], 0, { name: 'counter', work: { do: 'wipe', at: [-0.4, 1.03, -0.02] }, slots: [{ x: -0.62, y: 1.03, z: 0.6 }] });                           // the storekeeper, facing the shop
  a.addSpot('work', [W / 2 - 0.82, 0, 1.9], Math.PI / 2, { work: { do: 'shelve', at: [W / 2 - 0.2, 1.165, 1.9] } });       // the right shelves
  a.addSpot('work', [-W / 2 + 0.82, 0, 1.9], -Math.PI / 2, { work: { do: 'shelve', at: [-W / 2 + 0.2, 1.165, 1.9] } });        // the left shelves
  a.addSpot('work', [sx - 0.1, 0, sz + 0.93], Math.PI, { work: { do: 'stir', at: [sx + H_.STOVE_POT[0], H_.STOVE_POT[1], sz - H_.STOVE_PIPE[1] + H_.STOVE_POT[2]] } });                   // cooking at the stove
  a.addSpot('work', [2.98, 0, PZ - 1.06], 0, { work: { do: 'dishes', at: [2.75 - H_.SINK_BASIN[0], H_.SINK_BASIN[1], PZ - 0.4 - H_.SINK_BASIN[2]] } });                       // washing up at the sink
  a.addSpot('stand', [-0.1, 0, 0.92], Math.PI, { name: 'shop-front', work: { do: 'rest', at: [-0.1, 1.03, 0.46] }, slots: [{ x: 0.47, y: 1.03, z: 0.58 }] });     // a customer at the counter (Lottie fetching stock)
  a.addSpot('stand', [-1.6, 0, 2.8], 2.4);

  // Whose it is (step 6, D-092; src/owners.js): what is of value is Amos's; the back room is private at all hours,
  // and the shop is open from 7:00 to 18:00 and private outside them.
  a.keeper = 'amos';
  a.private = [
    { id: 'store-back', owners: ['amos', 'junie'], inside: (x, y, z) => z < PZ },
    { id: 'store-front', owners: ['amos', 'junie'], open: [7, 18], door: 'door:store', inside: (x, y, z) => z >= PZ },
  ];

  // Customers in shop hours (D-071); the back room is nobody's but the Teagues'.
  a.fillers = {
    ...STORE_CROWD,
    door: () => [STORE.doorX, 0, D / 2 - 1.1],
  };

  a.spawn = { pos: [STORE.doorX, 0, D / 2 - 1.0], yaw: 0 };
  return a;
}

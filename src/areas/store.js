// The store's inside (phase 1, step 1): the size of the outside, built from catalog parts. The shop at the front with
// the counter across it and shelves of stock on both sides; behind a wall, the back room where the storekeeper Amos
// and his daughter Junie live (two beds, a table). The windows and door come from the outside's list (STORE_OPENINGS).
import * as THREE from 'three';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters } from '../assets.js';
import { makeRug, wearMark } from '../models/signs.js';
import { STORE, STORE_OPENINGS } from '../models/store.js';
import { M } from '../models/materials.js';
import * as F from '../models/furniture.js';
import { shell, window, frontDoor } from './interior.js';
import { box } from '../models/kit.js';
import { STORE_EXIT } from './town.js';

export async function buildStore() {
  await loadCharacters();
  const W = STORE.w, D = STORE.d, H = STORE.wall;
  const a = new Area('store', 'the store');
  a.env = { bg: 0x14110e, fogNear: 30, fogFar: 60, hemi: 1.5, sun: 0.5 };
  const parts = shell(a, { W, D, floors: [H], wall: M.siding() });
  const { look } = parts;
  const s = STORE_OPENINGS.shop;
  window(a, { ...s, w: s.w, h: s.h, glass: 'shop' }, W, D);
  for (const o of STORE_OPENINGS.windows) window(a, { ...o, w: 1.0, h: 1.3 }, W, D);
  frontDoor(a, { x: STORE.doorX, w: 0.92, label: 'Leave the store', spawn: STORE_EXIT, D });

  // The back room (Matt, Dec 16: Amos and his daughter Junie live there): a wall across the store at z = -0.5 with a
  // doorway at its right end, two beds, a table with two chairs, the barrels and the dresser.
  const PZ = -0.5, DOOR0 = 2.0, DOOR1 = 3.05;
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
  const seats = [];
  a.place(F.makeBed(), [-2.2, 0, -1.4], { rotY: Math.PI / 2 });                  // Amos, head to the left wall
  a.place(F.makeBed(), [2.4, 0, -2.6]);                                            // Junie, head to the back wall
  a.place(F.makeTable(), [0.0, 0, -2.3], { pad: -0.1 });
  for (const [dz, rot] of [[0.85, Math.PI], [-0.85, 0]]) {
    const p = [0.0, 0, -2.3 + dz];
    look(F.makeChair(), p, rot);
    seats.push([p, rot, [p[0] + 0.75, 0, p[2]], 0.45]);     // sat down into from the side (the back wall and the new wall are close)
  }
  for (const [x, z] of [[-2.65, -3.05], [-2.0, -3.1]]) a.place(F.makeBarrel(), [x, 0, z]);
  a.place(F.makeDrawers(), [-0.9, 0, -D / 2 + 0.25]);

  // The shop: the counter across the room in front of the back wall, the storekeeper behind it, shelves of stock
  // on both side walls.
  const cz = 0.6;
  a.place(F.makeBar(3.0), [0.4, 0, cz]);
  look(F.makeStool(), [-0.8, 0, -0.1]);
  a.place(F.makeShelves(1.8, 2.1, 5), [-W / 2 + 0.2, 0, 1.4], { rotY: Math.PI / 2, pad: -0.05 });
  a.place(F.makeShelves(1.6, 2.1, 3), [W / 2 - 0.2, 0, 1.7], { rotY: -Math.PI / 2, pad: -0.05 });
  look(makeRug(1.4), [-0.6, 0, 2.2]);
  { const m = wearMark('water_ring', 1.0); m.rotation.x = -Math.PI / 2; m.position.set(0.9, 0.004, 2.6); look(m, [0, 0, 0]); }

  // Goods to knock about: on the counter, and crates of stock on the floor.
  let c = 0;
  const loose = (kind, x, y, z) => { const { mesh, half } = F.tableware(kind); a._addDynamic(`${kind}-${c++}`, mesh, half, [x, y + half[1] + 0.003, z], { density: 0.6 }); };
  const TOP = 1.03;
  loose('jug', -0.6, TOP, cz + 0.05); loose('bottle', 0.6, TOP, cz - 0.05); loose('lantern', 1.3, TOP, cz); loose('bowl', -0.1, TOP, cz + 0.05);
  loose('mug', 0.2, 0.76, -2.15); loose('candle', -0.25, 0.76, -2.45);
  for (const [x, z] of [[-2.6, 0.0], [-1.95, 0.05]]) a.crate(`crate-${c++}`, [x, 0.25, z], 0.5);
  a.crate(`crate-${c++}`, [-2.6, 0.75, 0.0], 0.5);
  a.clutterCount = c;

  a.finalize({ cs: 0.1, ch: 0.1, agentRadius: 0.25, maxAgents: 16 });

  // Spots: behind the counter, at the shelves, the back-room table and beds, and places to stand and browse.
  for (const [seat, rot, approach, seatH] of seats) a.addSpot('sit', seat, rot, { approach, seatH });
  a.addSpot('sleep', [-2.2, 0.42, -1.4], -Math.PI / 2, { approach: [-0.7, 0, -1.4] });
  a.addSpot('sleep', [2.4, 0.42, -2.6], Math.PI, { approach: [1.45, 0, -2.0] });
  a.addSpot('work', [0.4, 0, -0.05], 0, { anim: 'Interact' });                           // the storekeeper, facing the shop
  a.addSpot('work', [W / 2 - 0.75, 0, 1.7], Math.PI / 2, { anim: 'PickUp_Table' });       // the right shelves
  a.addSpot('work', [-W / 2 + 0.75, 0, 1.4], -Math.PI / 2, { anim: 'Interact' });        // the left shelves
  for (const [x, z, yaw] of [[0.3, 1.5, Math.PI], [-1.4, 2.3, 2.4]]) a.addSpot('stand', [x, 0, z], yaw);

  a.populate = (count) => {
    a.removeNpcs();
    const n = Math.min(4, Math.max(2, Math.round(count / 20)));
    for (let i = 0; i < n; i++) a.npcs.push(new NPC(i + 20, a));
  };
  a.populate(50);
  a.spawn = { pos: [STORE.doorX, 0, D / 2 - 1.0], yaw: 0 };
  return a;
}

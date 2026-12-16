// The store's inside (phase 1, step 1): one room the size of the outside, built from catalog parts. The counter runs
// along the right wall with the storekeeper behind it, shelves of stock on the back and left walls, barrels and
// crates of goods in the corners. The windows and door come from the outside's own list (STORE_OPENINGS).
import * as THREE from 'three';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters } from '../assets.js';
import { makeRug, wearMark } from '../models/signs.js';
import { STORE, STORE_OPENINGS } from '../models/store.js';
import { M } from '../models/materials.js';
import * as F from '../models/furniture.js';
import { shell, window, frontDoor } from './interior.js';
import { STORE_EXIT } from './town.js';

export async function buildStore() {
  await loadCharacters();
  const W = STORE.w, D = STORE.d, H = STORE.wall;
  const a = new Area('store', 'the store');
  a.env = { bg: 0x14110e, fogNear: 30, fogFar: 60, hemi: 1.5, sun: 0.5 };
  const { look } = shell(a, { W, D, floors: [H], wall: M.siding() });
  const s = STORE_OPENINGS.shop;
  window(a, { ...s, w: s.w, h: s.h, glass: 'shop' }, W, D);
  for (const o of STORE_OPENINGS.windows) window(a, { ...o, w: 1.0, h: 1.3 }, W, D);
  frontDoor(a, { x: STORE.doorX, w: 0.92, label: 'Leave the store', spawn: STORE_EXIT, D });

  // The counter along the right wall, its customer side facing the room (-x); the storekeeper stands behind it.
  const cx = W / 2 - 0.9;
  a.place(F.makeBar(2.8), [cx, 0, -1.2], { rotY: -Math.PI / 2 });
  look(F.makeStool(), [W / 2 - 0.35, 0, 0.6]);
  // Shelves of stock: the back wall right of its window, and the left wall in front of its window.
  a.place(F.makeShelves(1.5, 2.1, 3), [2.2, 0, -D / 2 + 0.2], { pad: -0.05 });
  a.place(F.makeShelves(1.8, 2.1, 5), [-W / 2 + 0.2, 0, 1.4], { rotY: Math.PI / 2, pad: -0.05 });
  for (const [x, z] of [[-2.65, -3.05], [-2.0, -3.1], [-2.65, -2.4]]) a.place(F.makeBarrel(), [x, 0, z]);
  a.place(F.makeDrawers(), [-0.9, 0, -D / 2 + 0.25]);
  look(makeRug(1.4), [0.2, 0, 0.6]);
  { const m = wearMark('water_ring', 1.0); m.rotation.x = -Math.PI / 2; m.position.set(-0.6, 0.004, 2.4); look(m, [0, 0, 0]); }

  // Goods to knock about: on the counter, and crates of stock on the floor.
  let c = 0;
  const loose = (kind, x, y, z) => { const { mesh, half } = F.tableware(kind); a._addDynamic(`${kind}-${c++}`, mesh, half, [x, y + half[1] + 0.003, z], { density: 0.6 }); };
  const TOP = 1.03;
  loose('jug', cx + 0.05, TOP, -2.1); loose('bottle', cx - 0.05, TOP, -0.6); loose('lantern', cx, TOP, 0.0); loose('bowl', cx + 0.05, TOP, -1.5);
  for (const [x, z] of [[-2.6, 0.0], [-2.0, -0.4], [1.0, 2.8]]) a.crate(`crate-${c++}`, [x, 0.25, z], 0.5);
  a.crate(`crate-${c++}`, [-2.6, 0.75, 0.0], 0.5);
  a.clutterCount = c;

  a.finalize({ cs: 0.1, ch: 0.1, agentRadius: 0.25, maxAgents: 16 });

  // Spots: behind the counter, at the shelves and drawers, and a few places to stand and browse.
  a.addSpot('work', [W / 2 - 0.35, 0, -1.6], -Math.PI / 2, { anim: 'Interact' });     // the storekeeper, facing the room
  a.addSpot('work', [2.2, 0, -D / 2 + 0.75], Math.PI, { anim: 'PickUp_Table' });       // stocking the back shelves
  a.addSpot('work', [-W / 2 + 0.75, 0, 1.4], -Math.PI / 2, { anim: 'Interact' });      // the left shelves
  for (const [x, z, yaw] of [[0.9, -1.2, Math.PI / 2], [-0.6, 0.6, 2.4], [0.2, 2.0, -2.6]]) a.addSpot('stand', [x, 0, z], yaw);

  a.populate = (count) => {
    a.removeNpcs();
    const n = Math.min(4, Math.max(2, Math.round(count / 20)));
    for (let i = 0; i < n; i++) a.npcs.push(new NPC(i + 20, a));
  };
  a.populate(50);
  a.spawn = { pos: [STORE.doorX, 0, D / 2 - 1.0], yaw: 0 };
  return a;
}

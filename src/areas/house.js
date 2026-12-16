// A town house's inside (phase 1, step 1): two storeys the size of the outside, built from catalog parts. Downstairs
// the kitchen (a stove under the chimney, a dresser with a sink, a tin tub), a table and chairs, a dresser and shelves, upstairs a bed, a chest, drawers and a washstand; the stairs climb the
// right wall. The door and every window come from the outside's own list (houseOpenings), so they line up.
import * as THREE from 'three';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters } from '../assets.js';
import { makeRug, wearMark } from '../models/signs.js';
import { HOUSE, houseOpenings } from '../models/house.js';
import { M } from '../models/materials.js';
import * as F from '../models/furniture.js';
import * as HM from '../models/home.js';
import { shell, window, frontDoor, stairs, toWorld } from './interior.js';
import { houseExit } from './town.js';

/** House number `index` of the town (its variant decides the door side and the windows). */
export async function buildHouse(index = 0) {
  await loadCharacters();
  const W = HOUSE.w, D = HOUSE.d, H = HOUSE.storey;
  const { doorX, windows, chimney } = houseOpenings(index);
  const a = new Area(`house-${index}`, 'a house');
  a.env = { bg: 0x14110e, fogNear: 30, fogFar: 60, hemi: 1.5, sun: 0.5 };
  const parts = shell(a, { W, D, floors: [H, H], wall: M.plaster(), upper: M.wallpaper() });
  const { look } = parts;
  // Window heights outside are from the ground; inside, the floor is the footing's top.
  for (const o of windows) window(a, { side: o.side, u: o.u, y: o.y - HOUSE.floorY }, W, D);
  frontDoor(a, { x: doorX, w: 0.92, label: 'Leave the house', spawn: houseExit(index), D });

  // The stairs along the wall away from the door, climbing from near the front to the back.
  const away = doorX < 0 ? 1 : -1, x0 = away > 0 ? W / 2 - 1.05 : -W / 2, x1 = away > 0 ? W / 2 : -W / 2 + 1.05;
  stairs(a, { x0, x1, zFoot: D / 2 - 0.75, H, W, D }, parts);

  // --- Downstairs: the kitchen stove under the chimney, a dresser with a sink, a tin tub, a table with two chairs,
  // a chest of drawers, shelves, a barrel ---
  const seats = [], s = -away;                    // furniture goes on the side away from the stairs
  const [chx, chz] = chimney;
  a.place(HM.makeStove(2 * H), [chx - HM.STOVE_PIPE[0], 0, chz - HM.STOVE_PIPE[1]], { collider: [0.8, 0.9, 0.6] });
  a.box([0.16, H, 0.16], [chx, 1.5 * H, chz], { visible: false, nav: true });          // the pipe through the room upstairs
  a.place(HM.makeDrySink(), [s * (W / 2 - 0.3), 0, 0.0], { rotY: -s * Math.PI / 2 });   // between the two side windows
  a.place(HM.makeTinTub(), [s * (W / 2 - 0.9), 0, 1.45], { rotY: -Math.PI / 2, collider: [0.8, 0.5, 1.4] });   // its bucket on the shelves' side
  const tx = -s * 0.6, tz = 0.9;
  a.place(F.makeTable(), [tx, 0, tz], { pad: -0.1 });
  for (const [dx, dz, rot] of [[0, -0.85, 0], [0, 0.85, Math.PI]]) {
    const p = [tx + dx, 0, tz + dz];
    look(F.makeChair(), p, rot);
    const back = toWorld([0, -0.75], [p[0], p[2]], rot);
    seats.push([p, rot, [back[0], 0, back[1]], 0.45]);
  }
  a.place(F.makeDrawers(), [s * 0.2, 0, -D / 2 + 0.25]);
  a.place(F.makeShelves(1.1, 1.9, 7), [s * (W / 2 - 0.2), 0, 2.55], { rotY: -s * Math.PI / 2, pad: -0.05 });   // between the side window and the front wall
  // Eli sleeps downstairs (the Story tab: his sister Odessa has the upstairs): a bed in the back corner.
  const ex = s * (W / 2 - 0.6), ez = -D / 2 + 1.1;
  a.place(F.makeBed(), [ex, 0, ez]);
  a.place(F.makeBarrel(), [s * 2.2, 0, -D / 2 + 0.4]);
  look(F.makeHangingLantern(0.7), [tx, H - 0.2, tz]);
  look(makeRug(1.3), [tx, 0, tz]);

  // --- Upstairs: a bed against the back wall, a nightstand, a chest at its foot, drawers and a washstand ---
  const bx = s * 2.4, bz = -D / 2 + 1.1;
  a.place(F.makeBed(), [bx, H, bz]);
  a.place(F.makeNightstand(), [bx - s * 0.9, H, -D / 2 + 0.3]);
  a.place(F.makeChest(), [s * (W / 2 - 0.6), H, 0.3]);      // by the side wall, clear of the stove pipe coming up through the floor
  a.place(F.makeDrawers(), [s * (W / 2 - 0.25), H, 2.6], { rotY: -s * Math.PI / 2 });
  a.place(F.makeWashstand(), [-s * 0.2, H, -D / 2 + 0.3]);
  look(F.makeHangingLantern(0.6), [s * 1.2, 2 * H - 0.2, 0]);
  look(makeRug(1.2), [s * 1.6, H, 0.3]);
  { const m = wearMark('water_ring', 0.7); m.rotation.x = -Math.PI / 2; m.position.set(s * 0.4, 0.004, 2.0); look(m, [0, 0, 0]); }

  // Small things to knock about.
  let c = 0;
  const loose = (kind, x, y, z) => { const { mesh, half } = F.tableware(kind); a._addDynamic(`${kind}-${c++}`, mesh, half, [x, y + half[1] + 0.003, z], { density: 0.6 }); };
  const TOP = 0.76;
  loose('bowl', tx - 0.2, TOP, tz); loose('mug', tx + 0.22, TOP, tz + 0.15); loose('candle', tx + 0.05, TOP, tz - 0.25);
  loose('candle', bx - s * 0.9, H + 0.58, -D / 2 + 0.3);
  a.crate(`crate-${c++}`, [s * (W / 2 - 0.5), 0.25, 0.2], 0.5);
  a.clutterCount = c;

  a.finalize({ cs: 0.1, ch: 0.1, agentRadius: 0.25, maxAgents: 12 });

  // Spots: the two chairs, the bed, the dresser and drawers, and a couple of places to stand.
  for (const [seat, rot, approach, seatH] of seats) a.addSpot('sit', seat, rot, { approach, seatH });
  a.addSpot('sleep', [bx, H + 0.42, bz], Math.PI, { approach: [bx - s * 0.95, H, bz + 0.6] });
  a.addSpot('sleep', [ex, 0.42, ez], Math.PI, { approach: [ex - s * 0.95, 0, ez + 0.6] });
  a.addSpot('work', [s * 0.2, 0, -D / 2 + 0.85], Math.PI, { anim: 'PickUp_Table' });
  a.addSpot('work', [chx, 0, chz - HM.STOVE_PIPE[1] + 0.85], Math.PI, { anim: 'Interact' });   // cooking at the stove
  a.addSpot('work', [s * (W / 2 - 1.15), 0, 0.0], s * Math.PI / 2, { anim: 'Interact' });      // washing up at the sink
  a.addSpot('work', [s * (W / 2 - 0.85), H, 2.6], s * Math.PI / 2, { anim: 'Interact' });
  for (const [x, y, z, yaw] of [[s * 0.3, 0, 1.6, 2.2], [s * 0.6, H, 0.8, -1.2]]) a.addSpot('stand', [x, y, z], yaw);

  a.populate = (count) => {
    a.removeNpcs();
    const n = Math.min(2, Math.max(1, Math.round(count / 25)));
    for (let i = 0; i < n; i++) a.npcs.push(new NPC(i + 30 + index * 2, a));
  };
  a.populate(50);
  a.spawn = { pos: [doorX, 0, D / 2 - 1.0], yaw: 0 };
  return a;
}

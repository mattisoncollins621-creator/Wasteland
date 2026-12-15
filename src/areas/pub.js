// Test interior: a two-storey pub. It is built and loaded only when the player walks through the door.
import * as THREE from 'three';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters, loadModels } from '../assets.js';
import { PUB_DOOR } from './town.js';

const W = 12, D = 10, H = 3.2;   // room width, depth, floor-to-floor height

export async function buildPub() {
  await Promise.all([
    loadCharacters(),
    loadModels([
      ['furniture', 'chair_A_wood'], ['furniture', 'chair_stool_wood'], ['furniture', 'table_medium'], ['furniture', 'table_small'],
      ['furniture', 'bed_single_A'], ['furniture', 'shelf_B_large_decorated'], ['furniture', 'cabinet_medium_decorated'],
      ['furniture', 'rug_rectangle_A'], ['furniture', 'lamp_standing'], ['furniture', 'couch'], ['furniture', 'book_single'],
      ['restaurant', 'door_A'], ['restaurant', 'plate'], ['restaurant', 'bowl'], ['restaurant', 'pot_A'], ['restaurant', 'crate'],
      ['restaurant', 'kitchencounter_straight_A'], ['restaurant', 'stove_single'], ['restaurant', 'food_stew'],
    ]),
  ]);
  const a = new Area('pub', 'the pub');
  a.env = { bg: 0x14110e, fogNear: 30, fogFar: 60, hemi: 1.5, sun: 0.5 };
  const wall = 0x8b7a63, wood = 0x6d5238, floor = 0x5b4632;

  // Shell: floor, four walls, ceiling.
  a.box([W, 0.4, D], [0, -0.2, 0], { color: floor });
  a.box([W + 0.4, 2 * H, 0.2], [0, H, -D / 2 - 0.1], { color: wall });
  a.box([W + 0.4, 2 * H, 0.2], [0, H, D / 2 + 0.1], { color: wall });
  a.box([0.2, 2 * H, D], [-W / 2 - 0.1, H, 0], { color: wall });
  a.box([0.2, 2 * H, D], [W / 2 + 0.1, H, 0], { color: wall });
  a.box([W, 0.2, D], [0, 2 * H + 0.1, 0], { color: 0x4a3a2b, nav: false });

  // Upper floor with a stairwell opening along the west wall, and the staircase itself.
  const sx0 = -W / 2, sx1 = -W / 2 + 1.5;                  // staircase runs between these x values
  a.box([W - 1.5, 0.2, D], [(sx1 + W / 2) / 2, H - 0.1, 0], { color: wood });
  a.box([1.5, 0.2, 3.7], [(sx0 + sx1) / 2, H - 0.1, -D / 2 + 1.85], { color: wood });
  const steps = 16, rise = H / steps, run = 0.3;
  for (let i = 0; i < steps; i++) {
    const top = rise * (i + 1);
    a.box([1.5, top, run], [(sx0 + sx1) / 2, top / 2, 3.5 - run / 2 - i * run], { color: i % 2 ? 0x7a5d40 : 0x6d5238 });
  }
  a.box([0.1, 1.0, 6.3], [sx1 + 0.05, H + 0.5, 1.85], { color: wood });       // railing beside the stairwell upstairs
  a.box([1.5, 1.0, 0.1], [(sx0 + sx1) / 2, H + 0.5, 4.95], { color: wood });

  // Way out.
  a.model('restaurant', 'door_A', [2, 0, D / 2 - 0.05], { rotY: Math.PI, collide: false, nav: false });
  a.doors.push({ pos: new THREE.Vector3(2, 0, D / 2 - 0.6), radius: 1.6, to: 'town', label: 'Leave the pub', spawn: { pos: [PUB_DOOR.x, 0, PUB_DOOR.z + 2.2], yaw: Math.PI } });

  // Ground floor: bar along the north wall, stove behind it, stools, two tables with four chairs each.
  const counters = [0.2, 1.65, 3.1];
  for (const x of counters) a.model('restaurant', 'kitchencounter_straight_A', [x, 0, -2.9]);
  a.model('restaurant', 'stove_single', [4.9, 0, -4.4]);
  a.model('furniture', 'shelf_B_large_decorated', [1.6, 0, -4.6]);
  a.model('furniture', 'cabinet_medium_decorated', [5.4, 0, 2.5], { rotY: -Math.PI / 2 });
  a.model('furniture', 'rug_rectangle_A', [0.3, 0.01, 3.4], { collide: false, nav: false });
  a.model('furniture', 'lamp_standing', [-3.9, 0, -4.4], { nav: false });

  const seats = [];
  const SEAT = 1.18;     // the kit's chairs and stools are sized for short characters: this makes the seats 45 cm high
  for (const x of [0.2, 1.65, 3.1]) {
    a.model('furniture', 'chair_stool_wood', [x, 0, -1.95], { nav: false, collide: false, scale: SEAT });
    seats.push([[x, 0, -1.95], Math.PI, [x, 0, -1.2]]);
  }
  const tables = [[-1.9, 0.7], [2.5, 0.7]];
  for (const [tx, tz] of tables) {
    a.model('furniture', 'table_medium', [tx, 0, tz], { pad: -0.2 });
    for (const [dx, dz, rot] of [[0, -1.15, 0], [0, 1.15, Math.PI], [-1.15, 0, Math.PI / 2], [1.15, 0, -Math.PI / 2]]) {
      a.model('furniture', 'chair_A_wood', [tx + dx, 0, tz + dz], { rotY: rot, nav: false, collide: false, scale: SEAT });
      seats.push([[tx + dx, 0, tz + dz], rot, [tx + dx * 1.7 + (dx ? 0 : 0.55), 0, tz + dz * 1.7 + (dz ? 0 : 0.55)]]);
    }
  }

  // Upstairs: three beds, a couch and a small table.
  const beds = [[-0.5, -3.9], [1.8, -3.9], [4.1, -3.9]];
  for (const [x, z] of beds) a.model('furniture', 'bed_single_A', [x, H, z]);
  a.model('furniture', 'couch', [4.9, H, 2.6], { rotY: -Math.PI / 2 });
  a.model('furniture', 'table_small', [1.2, H, 2.6]);
  a.model('furniture', 'chair_A_wood', [1.2, H, 3.6], { rotY: Math.PI, nav: false, collide: false, scale: SEAT });
  seats.push([[1.2, H, 3.6], Math.PI, [2.1, H, 3.6]]);

  // Loose clutter: plates and bowls on the tables, pots on the bar, crates and books on the floor. 24 objects.
  let c = 0;
  for (const [tx, tz] of tables) {
    a.clutter(`plate-${c++}`, 'restaurant', 'plate', [tx - 0.4, 0.78, tz - 0.35]);
    a.clutter(`plate-${c++}`, 'restaurant', 'plate', [tx + 0.4, 0.78, tz + 0.35]);
    a.clutter(`bowl-${c++}`, 'restaurant', 'bowl', [tx + 0.35, 0.78, tz - 0.4]);
    a.clutter(`stew-${c++}`, 'restaurant', 'food_stew', [tx - 0.35, 0.78, tz + 0.4]);
  }
  for (const x of counters) a.clutter(`pot-${c++}`, 'restaurant', 'pot_A', [x, 0.95, -2.9]);
  a.clutter(`plate-${c++}`, 'restaurant', 'plate', [0.9, 0.95, -2.9]);
  a.clutter(`bowl-${c++}`, 'restaurant', 'bowl', [2.4, 0.95, -2.9]);
  for (const [x, z] of [[5.2, -0.6], [5.2, 0.1], [-3.6, 4.3], [4.6, 4.3]]) a.crate(`crate-${c++}`, [x, 0.25, z], 0.5);
  a.crate(`crate-${c++}`, [5.2, 0.75, -0.25], 0.5);
  for (const [x, z] of [[1.0, 2.5], [1.4, 2.7]]) a.clutter(`book-${c++}`, 'furniture', 'book_single', [x, H + 0.6, z]);
  for (const [x, z] of [[-2.5, H + 0.02, 1], [3.5, H + 0.02, 0.5], [0, H + 0.02, -1]].map(([x, , z]) => [x, z])) a.crate(`crate-${c++}`, [x, H + 0.25, z], 0.5);
  a.clutterCount = c;

  a.finalize({ cs: 0.1, ch: 0.1, agentRadius: 0.25, maxAgents: 32 });

  // --- Spots ---
  for (const [seat, rot, approach] of seats) a.addSpot('sit', seat, rot, { approach, seatH: 0.45 });
  a.addSpot('work', [2.75, 0, -4.05], 0, { anim: 'Interact' });              // behind the bar (clear of the shelf), facing the room
  a.addSpot('work', [4.9, 0, -3.6], Math.PI, { anim: 'Interact' });          // at the stove
  a.addSpot('work', [5.0, 0, 2.5], Math.PI / 2, { anim: 'PickUp_Table' });   // at the cabinet
  for (const [x, z] of beds) a.addSpot('sleep', [x, H + 0.42, z], Math.PI, { approach: [x + 0.95, H, z + 0.6] });   // seat = mattress top, yaw = towards the headboard
  for (const [x, y, z] of [[-3, 0, -2], [4.5, 0, 0.8], [-3.2, 0, 3.6], [-1.5, H, 0], [3.4, H, 0.3], [-4, H, -3.5]]) a.addSpot('stand', [x, y, z], Math.random() * 6.28);

  a.populate = (count) => {
    a.removeNpcs();
    const nPub = Math.min(14, Math.max(6, Math.round(count / 4)));
    for (let i = 0; i < nPub; i++) a.npcs.push(new NPC(i + 3, a));
  };
  a.populate(50);
  a.spawn = { pos: [2, 0, 3.9], yaw: 0 };
  return a;
}

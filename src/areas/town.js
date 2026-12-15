// Test town: one street, a cross street, a square with benches, ten building shells and one pub you can enter.
// It is a stand-in to measure performance - not Goodhaven's layout.
import * as THREE from 'three';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters, loadModels } from '../assets.js';

const BUILDINGS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
export const PUB_DOOR = { x: 12, z: -6.3 };

export async function buildTown(settings) {
  await Promise.all([
    loadCharacters(),
    loadModels([
      ...BUILDINGS.map((b) => ['city', `building_${b}`]),
      ['city', 'bench'], ['city', 'box_A'], ['city', 'box_B'], ['city', 'streetlight'], ['city', 'dumpster'],
      ['city', 'trash_A'], ['city', 'watertower'], ['city', 'bush'], ['city', 'firehydrant'], ['restaurant', 'door_A'],
    ]),
  ]);
  const a = new Area('town', 'the town');
  a.env = { bg: 0xa9b8b2, fogNear: 35, fogFar: 120, hemi: 1.15, sun: 1.7 };

  // Ground, roads, pavements. Roads first; buildings sit on lots beside them.
  a.box([150, 1, 150], [0, -0.5, 0], { color: 0x7f8f62 });
  const flat = { collide: false, nav: false };
  a.box([104, 0.04, 8], [0, 0.02, 0], { color: 0x4b4d50, ...flat });
  a.box([8, 0.04, 96], [0, 0.02, 0], { color: 0x4b4d50, ...flat });
  for (const s of [-1, 1]) {
    a.box([104, 0.06, 2], [0, 0.03, s * 5], { color: 0x9c9a90, ...flat });
    a.box([2, 0.06, 96], [s * 5, 0.03, 0], { color: 0x9c9a90, ...flat });
  }
  a.box([26, 0.06, 20], [31, 0.03, 16.5], { color: 0xb3ab97, ...flat });   // the square
  for (const [x, z, w, d] of [[0, -62, 130, 1], [0, 62, 130, 1], [-62, 0, 1, 130], [62, 0, 1, 130]]) {
    a.box([w, 6, d], [x, 3, z], { visible: false });                          // edge of the world
  }

  // Building shells. The front (+z in the model) faces the street.
  let n = 0;
  const lots = [];
  for (const x of [-36, -24, -12, 12, 24, 36]) lots.push([x, -10.6, 0]);
  for (const x of [-36, -24, -12, 12]) lots.push([x, 10.6, Math.PI]);
  for (const [x, z, rot] of lots) {
    const isPub = x === PUB_DOOR.x && z < 0;
    a.model('city', `building_${isPub ? 'E' : BUILDINGS[n++ % BUILDINGS.length]}`, [x, -0.5, z], { rotY: rot });
  }
  // The pub door: a real door model on the front wall. Interiors load here.
  a.model('restaurant', 'door_A', [PUB_DOOR.x, 0, PUB_DOOR.z], { collide: false, nav: false });
  a.box([2.6, 0.25, 1.2], [PUB_DOOR.x, 2.5, PUB_DOOR.z + 0.5], { color: 0x9a3b2e, collide: false, nav: false }); // awning
  a.doors.push({ pos: new THREE.Vector3(PUB_DOOR.x, 0, PUB_DOOR.z + 1), radius: 2.2, to: 'pub', label: 'Enter the pub', spawn: { pos: [2, 0, 3.9], yaw: 0 } });

  // Statue stand-in for Bountiful Betty in the middle of the square.
  a.box([2.4, 1.2, 2.4], [31, 0.6, 16.5], { color: 0x8d8d86 });
  a.box([0.9, 2.2, 0.9], [31, 2.3, 16.5], { color: 0xc9b458, collide: false, nav: false });
  a.box([0.8, 0.8, 0.8], [31, 3.8, 16.5], { color: 0xe2c97a, collide: false, nav: false });

  // Benches around the square: two seats each, every seat a spot one person can claim.
  const benches = [];
  for (let i = 0; i < 4; i++) {
    benches.push([22 + i * 6, 8, 0]);            // north edge, facing south into the square
    benches.push([22 + i * 6, 25, Math.PI]);     // south edge, facing north
  }
  for (const [x, z, rot] of benches) a.model('city', 'bench', [x, 0, z], { rotY: rot, scale: 0.9 });   // seat 45 cm, a real bench

  // Street furniture.
  for (const x of [-42, -30, -18, -6, 6, 18, 30, 42]) a.model('city', 'streetlight', [x, 0, x % 12 === 6 ? 6.3 : -6.3], { nav: false, pad: -0.4, scale: 0.8 });
  a.model('city', 'dumpster', [-30, 0, 5.6], { rotY: Math.PI, scale: 0.7 });
  a.model('city', 'watertower', [-50, 0, -14]);
  a.model('city', 'firehydrant', [5.6, 0, -8], { scale: 0.5 });
  for (const [x, z] of [[19, 6.5], [43.5, 6.5], [19, 26.5], [43.5, 26.5], [-44, 8], [-6.5, 20], [6.5, -22]]) a.model('city', 'bush', [x, 0, z], { scale: 0.7 });
  const stalls = [[-18, 5.7], [-6, -5.7], [24, -5.7], [36, 5.7], [26, 12], [36, 21], [-5.8, 14], [5.8, -16]];
  stalls.forEach(([x, z], i) => a.model('city', i % 2 ? 'box_B' : 'box_A', [x, 0, z], { scale: 0.6 }));

  // Loose crates: a stack to knock over and a few strays.
  let c = 0;
  for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) a.crate(`crate-${c++}`, [15 + i * 0.64 + row * 0.32, 0.3 + row * 0.6, 7.2]);
  for (const [x, z] of [[9, 5.4], [-10, -5.3], [-20, 5.2], [3, -9], [28, -5.2], [-3, 9], [17, 13], [40, 9]]) a.crate(`crate-${c++}`, [x, 0.3, z]);

  a.finalize({ cs: 0.3, ch: 0.15 });

  // --- Spots ---
  benches.forEach(([x, z, rot]) => {
    const fz = Math.cos(rot);                                   // which way the bench faces along z
    for (const side of [-0.36, 0.36]) a.addSpot('sit', [x + side, 0, z], rot, { approach: [x + side, 0, z + fz * 0.9], seatH: 0.45 });
  });
  stalls.forEach(([x, z]) => {
    const toward = Math.abs(z) < 7 ? -Math.sign(z) : 0;         // stand on the street side of the stall
    const ax = toward ? x : x + (x > 0 ? -1 : 1) * 0.9, az = toward ? z + toward * 0.9 : z;
    a.addSpot('work', [ax, 0, az], Math.atan2(x - ax, z - az));
  });
  for (let x = -46; x <= 46; x += 3.5) for (const z of [-5, 5]) {
    if (Math.abs(x) < 6 || (z < 0 && Math.abs(x - PUB_DOOR.x) < 2)) continue;
    a.addSpot('stand', [x + (Math.random() - 0.5), 0, z + (Math.random() - 0.5) * 0.8], Math.random() * 6.28);
  }
  for (let z = -42; z <= 42; z += 4) for (const x of [-5, 5]) {
    if (Math.abs(z) < 7) continue;
    a.addSpot('stand', [x, 0, z + (Math.random() - 0.5)], Math.random() * 6.28);
  }
  for (let i = 0; i < 22; i++) {
    const x = 20 + Math.random() * 22, z = 10 + Math.random() * 13;
    if (Math.hypot(x - 31, z - 16.5) < 2.6) { i--; continue; }
    a.addSpot('stand', [x, 0, z], Math.atan2(31 - x, 16.5 - z));  // people in the square face the statue
  }

  a.populate = (count) => {
    a.removeNpcs();
    // Two people spar in a corner of the square to exercise the fighting clips.
    const spar = [['Punch_Jab'], ['Idle_Loop', 0.5], ['Hit_Head'], ['Punch_Cross'], ['Hit_Chest'], ['Idle_Loop', 0.7]];
    a.npcs.push(new NPC(0, a, { script: spar, pos: [40.2, 0, 23], yaw: Math.PI / 2 }));
    a.npcs.push(new NPC(1, a, { script: [...spar.slice(3), ...spar.slice(0, 3)], pos: [41.5, 0, 23], yaw: -Math.PI / 2 }));
    for (let i = 2; i < count; i++) a.npcs.push(new NPC(i, a));
  };
  a.populate(settings.characters);
  a.spawn = { pos: [2, 0, 9], yaw: -0.5 };
  return a;
}

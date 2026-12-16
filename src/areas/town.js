// Goodhaven sample street (phase 0): the square with Bountiful Betty and the visitor center at the top, the main
// street running down past the pub, the store and company houses, to the harbor: quay, pier, boats, a shingle
// beach and the tidal plant out on its concrete apron. Buildings are built in code from Matt's Gemini pictures
// (src/models/), ground is Matt's Gemini textures. +z runs down the street toward the sea.
import * as THREE from 'three';
import { Area } from '../area.js';
import { NPC } from '../npc.js';
import { loadCharacters, loadModels } from '../assets.js';
import { loadProps, prop } from '../props.js';
import { box } from '../models/kit.js';
import { M } from '../models/materials.js';
import { makePub, PUB } from '../models/pub.js';
import { makeStore, STORE } from '../models/store.js';
import { makeHouse, HOUSE } from '../models/house.js';
import { makeVisitorCenter, VISITOR } from '../models/visitor.js';
import { makeTidalPlant, TIDAL } from '../models/tidal.js';

const QUAY = 24, WATER = -1.7, BETTY = [0, -35];
const PUB_AT = [-11.5, -15], PUB_ROT = Math.PI / 2;
const TREES = ['CommonTree_Dead_2', 'BirchTree_Dead_1', 'Willow_Dead_1', 'CommonTree_1'];
const PROPS = [...TREES, 'Rock_Moss_1', 'Rock_3', 'Bush_1', 'TreeStump_Moss', 'WoodLog_Moss', 'boat-row-small', 'boat-fishing-small', 'buoy', 'betty'];

/** A point given in a building's own frame (front = +z), in the world. */
const toWorld = ([x, z], [px, pz], rot) => [px + x * Math.cos(rot) + z * Math.sin(rot), pz - x * Math.sin(rot) + z * Math.cos(rot)];
// The pub's door, and where you come out when you leave the pub (facing the street).
const pubDoor = toWorld([PUB.doorX, PUB.d / 2], PUB_AT, PUB_ROT);
export const PUB_EXIT = { pos: [pubDoor[0] + 2.2, 0, pubDoor[1]], yaw: -Math.PI / 2 };

export async function buildTown(settings) {
  await Promise.all([
    loadCharacters(),
    loadModels([['city', 'bench'], ['city', 'box_A'], ['city', 'box_B']]),
    loadProps(PROPS),
  ]);
  const a = new Area('town', 'Goodhaven');
  a.env = { bg: 0xa9b8b2, fogNear: 40, fogFar: 140, hemi: 1.15, sun: 1.7 };
  const flat = (w, d, mat, tile, x, y, z, rot = [0, 0, 0]) => a.place(box(w, 0.02, d, mat, { tile, rot }), [x, y, z], { collider: 'none' });

  // --- Ground: solid land down to the quay, the plant's apron, the beach slope (physics and navigation) ---
  a.box([120, 1, 94], [0, -0.5, QUAY - 47], { visible: false });
  a.box([16, 1, 18], [22, -0.5, QUAY + 9], { visible: false });
  const slope = Math.atan2(3, 16), bl = Math.hypot(3, 16), bn = [Math.sin(slope), Math.cos(slope)];
  a.box([38, 1, bl], [-41, -1.5 - 0.5 * bn[1], QUAY + 8 - 0.5 * bn[0]], { visible: false, rotX: slope });

  // --- Ground: what you see ---
  flat(120, 94, M.grassDry(), 5, 0, 0.01, QUAY - 47);                      // dry grass everywhere
  flat(24, 10, M.grassWet(), 6, -34, 0.015, QUAY - 6);                     // wet ground by the beach
  flat(10, 22, M.grassWet(), 6, -24, 0.015, -4);
  flat(7, 48, M.cobbles(), 2.6, 0, 0.03, 0);                               // main street
  for (const s of [-1, 1]) flat(2.6, 48, M.dirt(), 3, s * 4.8, 0.025, 0);  // worn verges
  flat(28, 22, M.paving(), 6, BETTY[0], 0.03, BETTY[1]);                   // the square
  flat(6, 9, M.paving(), 6, -1.5, 0.03, -45);                              // up to the visitor center steps
  flat(36, 3, M.cobbles(), 2.6, -4, 0.03, QUAY - 1.5);                     // along the quay
  flat(16, 18, M.concrete(), 4, 22, 0.02, QUAY + 9);                        // the plant's apron
  a.place(box(38, 0.05, bl, M.beach(), { tile: 4, rot: [slope, 0, 0] }), [-41, -1.5 + 0.03, QUAY + 8], { collider: 'none' });
  a.place(box(120, 0.05, 72, M.water(), {}), [0, WATER, QUAY + 36], { collider: 'none' });

  // Quay walls: stone, barnacles at the waterline.
  const wall = (w, d, x, z) => a.place(box(w, 2.2, d, M.quay(), { tile: 2.2 }), [x, -1.1, z], { collider: 'none' });
  wall(36, 0.6, -4, QUAY - 0.3);
  wall(0.6, 18, 29.7, QUAY + 9); wall(16, 0.6, 22, QUAY + 17.7); wall(0.6, 18, 14.3, QUAY + 9);

  // The pier: planks on posts, out past the boats.
  const PX = -6, PL = 16;
  a.place(box(4, 0.3, PL, M.planks(), { tile: 3 }), [PX, -0.15, QUAY + PL / 2], { collider: 'none' });
  a.box([4, 0.3, PL], [PX, -0.15, QUAY + PL / 2], { visible: false });
  for (let z = QUAY + 1; z <= QUAY + PL; z += 3.75) for (const s of [-1, 1]) {
    a.place(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 3.2, 8), M.drift()), [PX + s * 1.85, -1.4, z], { collider: 'none' });
  }
  for (let x = -20; x <= 12; x += 6) if (Math.abs(x - PX) > 3) {
    a.place(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.55, 8), M.iron()), [x, 0.27, QUAY - 0.45], { collider: [0.4, 0.55, 0.4] });
  }

  // Edges: water and the end of the world. Nobody walks off the quay.
  const block = (w, d, x, z) => a.box([w, 3, d], [x, 1.5, z], { visible: false, nav: false });
  block(14, 0.2, -15, QUAY + 0.1); block(18, 0.2, 5, QUAY + 0.1);
  block(0.2, PL, PX - 2.1, QUAY + PL / 2); block(0.2, PL, PX + 2.1, QUAY + PL / 2); block(4.4, 0.2, PX, QUAY + PL + 0.1);
  block(0.2, 18, 30.1, QUAY + 9); block(16, 0.2, 22, QUAY + 18.1); block(0.2, 18, 13.9, QUAY + 9);
  block(38, 0.2, -41, QUAY + 9); block(0.2, 9, -21.9, QUAY + 4.5);
  block(0.2, 94, -60, QUAY - 47); block(0.2, 94, 60, QUAY - 47); block(120, 0.2, 0, QUAY - 94);

  // --- Buildings ---
  a.place(makePub(), [PUB_AT[0], 0, PUB_AT[1]], { rotY: PUB_ROT, collider: [PUB.w, 6, PUB.d] });
  a.place(makeStore(), [11.1, 0, -15], { rotY: -Math.PI / 2, collider: [STORE.w, 5, STORE.d] });
  const houses = [[-11.3, -3, Math.PI / 2], [-11.3, 9, Math.PI / 2], [11.3, -3, -Math.PI / 2], [-20.3, -35, Math.PI / 2], [20.3, -35, -Math.PI / 2]];
  houses.forEach(([x, z, rot], i) => a.place(makeHouse(i), [x, 0, z], { rotY: rot, collider: [HOUSE.w, 9, HOUSE.d] }));
  const vz = -54.5;
  a.place(makeVisitorCenter(), [0, 0, vz], { collider: [VISITOR.w, 6, VISITOR.d] });
  a.box([4.6, 4.5, VISITOR.porch + 1.3], [VISITOR.doorX, 2.25, vz + VISITOR.d / 2 + (VISITOR.porch + 1.3) / 2], { visible: false });
  a.place(makeTidalPlant(), [22, 0, QUAY + 9], { rotY: Math.PI, collider: [TIDAL.w, 6, TIDAL.d] });

  // Bountiful Betty in the middle of the square, smiling down the street at the sea.
  a.place(prop('betty').obj, [BETTY[0], 0, BETTY[1]], { collider: [1.8, 3.4, 1.9] });

  // --- Trees, bushes, rocks: pack pieces painted with Matt's bark, leaves and rock ---
  const tree = (name, x, z, s = 2, rot = 0) => a.place(prop(name).obj, [x, 0, z], { scale: s, rotY: rot, collider: [0.6, 4, 0.6] });
  tree('CommonTree_Dead_2', -11.5, -43.5); tree('CommonTree_1', 11.5, -43.5, 1.8, 1); tree('Willow_Dead_1', -11.5, -26.5, 1.8, 2);
  tree('CommonTree_Dead_2', 11.5, -26.5, 1.9, 3); tree('BirchTree_Dead_1', -17, -47, 2.2);
  tree('CommonTree_1', 12.5, 9.5, 2, 0.5); tree('CommonTree_Dead_2', 16, 14, 1.8, 2.2); tree('Willow_Dead_1', -27, 15, 2);
  tree('CommonTree_Dead_2', -21, 5, 2, 1.2); tree('BirchTree_Dead_1', 20, -8, 2); tree('CommonTree_1', 21, 3, 1.9, 4);
  for (const [x, z, r] of [[-7.4, -6.5, 0], [-7.6, 0.6, 1], [7.5, 0.4, 2], [-7.4, 5.8, 3], [-15.6, -30, 0], [15.6, -40, 1]]) {
    a.place(prop('Bush_1').obj, [x, 0, z], { scale: 1.4, rotY: r, collider: 'none' });
  }
  a.place(prop('TreeStump_Moss').obj, [15, 0, 7], { scale: 1.6, collider: 'bounds' });
  a.place(prop('WoodLog_Moss').obj, [14, 0, 10.5], { scale: 1.6, rotY: 0.6, collider: 'bounds' });
  for (const [name, x, z, s, r] of [['Rock_Moss_1', -24, 26, 2.5, 0], ['Rock_3', -30, 28, 2, 1], ['Rock_Moss_1', -38, 25.5, 3, 2],
    ['Rock_3', -46, 29, 2.4, 3], ['Rock_Moss_1', -52, 26.5, 2, 4], ['Rock_3', -20, 22.5, 1.5, 5], ['Rock_Moss_1', 13, 22.8, 1.6, 1]]) {
    const y = z > QUAY ? -(z - QUAY) * 3 / 16 - 0.15 : 0;
    a.place(prop(name).obj, [x, y, z], { scale: s, rotY: r, collider: 'bounds' });
  }

  // --- Boats on the water ---
  const boat = (name, s, x, z, rot) => {
    const { obj, box: b } = prop(name);
    a.place(obj, [x, WATER - s * (b.min.y + 0.35 * (b.max.y - b.min.y)), z], { scale: s, rotY: rot, collider: 'none' });
  };
  boat('boat-row-small', 1.3, PX - 3.2, QUAY + 5, 0.1); boat('boat-row-small', 1.3, PX + 3.4, QUAY + 9, -0.15);
  boat('boat-fishing-small', 2, PX + 7, QUAY + 14, 0.35); boat('buoy', 0.8, -16, QUAY + 20, 0);

  // --- Street furniture: benches round Betty, market stalls, the crate stack to knock over ---
  const benches = [45, 90, 135, 225, 270, 315].map((deg) => {
    const t = deg * Math.PI / 180;
    return [BETTY[0] + Math.sin(t) * 7, BETTY[1] + Math.cos(t) * 7, t + Math.PI];
  });
  for (const [x, z, rot] of benches) a.model('city', 'bench', [x, 0, z], { rotY: rot, scale: 0.9 });
  const stalls = [[-5.2, 14], [5.2, 16.5], [-5.2, 19], [5.2, 12], [7.6, -19.4], [-14, 21], [18, 21.5]];
  stalls.forEach(([x, z], i) => a.model('city', i % 2 ? 'box_B' : 'box_A', [x, 0, z], { scale: 0.6 }));

  let c = 0;
  for (let row = 0; row < 4; row++) for (let i = 0; i < 4 - row; i++) a.crate(`crate-${c++}`, [3.4 + i * 0.64 + row * 0.32, 0.3 + row * 0.6, 21 - 0.0]);
  for (const [x, z] of [[-4.5, 9], [4.4, -8], [-3.9, -19], [9, 21], [-12, 22.5], [17, 25.5], [6.3, -12]]) a.crate(`crate-${c++}`, [x, 0.3, z]);

  // The pub door: interiors load here.
  a.doors.push({ pos: new THREE.Vector3(pubDoor[0] + 1, 0, pubDoor[1]), radius: 2.2, to: 'pub', label: 'Enter the pub', spawn: { pos: [2, 0, 3.9], yaw: 0 } });

  a.finalize({ cs: 0.3, ch: 0.15 });

  // --- Spots ---
  benches.forEach(([x, z, rot]) => {
    for (const side of [-0.36, 0.36]) {
      const [sx, sz] = toWorld([side, 0], [x, z], rot), [ax, az] = toWorld([side, 0.9], [x, z], rot);
      a.addSpot('sit', [sx, 0, sz], rot, { approach: [ax, 0, az], seatH: 0.45 });
    }
  });
  stalls.forEach(([x, z]) => {
    const ax = Math.abs(x) < 6 ? x - Math.sign(x) * 0.9 : x, az = Math.abs(x) < 6 ? z : z - 0.9;
    a.addSpot('work', [ax, 0, az], Math.atan2(x - ax, z - az));
  });
  const plantDoor = toWorld([TIDAL.doorX, TIDAL.d / 2 + 1.2], [22, QUAY + 9], Math.PI);
  a.addSpot('work', [plantDoor[0], 0, plantDoor[1]], Math.PI);                          // at the plant's doors
  for (const [x, z, yaw] of [[PX - 1.6, QUAY + 6, -Math.PI / 2], [PX + 1.6, QUAY + 11, Math.PI / 2], [PX, QUAY + PL - 0.6, 0]]) {
    a.addSpot('work', [x, 0, z], yaw);                                                   // looking over the water from the pier
  }
  for (let z = -22; z <= 22; z += 3.5) for (const x of [-4.8, 4.8]) {
    if (Math.abs(z - pubDoor[1]) < 2 && x < 0) continue;
    a.addSpot('stand', [x + (Math.random() - 0.5) * 0.8, 0, z + (Math.random() - 0.5)], Math.random() * 6.28);
  }
  for (let x = -20; x <= 12; x += 3) a.addSpot('stand', [x + Math.random() - 0.5, 0, QUAY - 1.4], (Math.random() - 0.5) * 0.8);   // watching the sea
  for (let i = 0; i < 24; i++) {
    const x = BETTY[0] + (Math.random() - 0.5) * 24, z = BETTY[1] + (Math.random() - 0.5) * 18;
    if (Math.hypot(x - BETTY[0], z - BETTY[1]) < 2.6 || Math.abs(Math.hypot(x - BETTY[0], z - BETTY[1]) - 7) < 1) { i--; continue; }
    a.addSpot('stand', [x, 0, z], Math.atan2(BETTY[0] - x, BETTY[1] - z));                 // people in the square face the statue
  }

  a.populate = (count) => {
    a.removeNpcs();
    // Two people spar in a corner of the square to exercise the fighting clips.
    const spar = [['Punch_Jab'], ['Idle_Loop', 0.5], ['Hit_Head'], ['Punch_Cross'], ['Hit_Chest'], ['Idle_Loop', 0.7]];
    a.npcs.push(new NPC(0, a, { script: spar, pos: [-8.6, 0, -28], yaw: Math.PI / 2 }));
    a.npcs.push(new NPC(1, a, { script: [...spar.slice(3), ...spar.slice(0, 3)], pos: [-7.3, 0, -28], yaw: -Math.PI / 2 }));
    for (let i = 2; i < count; i++) a.npcs.push(new NPC(i, a));
  };
  a.populate(settings.characters);
  a.spawn = { pos: [0.5, 0, -21], yaw: Math.PI };
  return a;
}

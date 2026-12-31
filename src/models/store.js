// The general store, built from Matt's Gemini picture (art/buildings/store.jpg): cream boards, gable to the street,
// a big green-framed shop window, glass-panel door, striped awning on brackets, blank sign, shingled roof with a
// stove pipe, patched side wall. Front faces +z. Origin is the centre of the footprint at ground level.
import * as THREE from 'three';
import { box, gable, onWall, panel } from './kit.js';
import { M } from './materials.js';
import { makeLockPlate, LOCK_FACE } from './locks.js';
import { wallGrime, makePoster, makeBracketSign } from './signs.js';

// 7.6 x 8.8 m since Dec 16 (Matt: the shop felt tight; it was 6.4 x 7.2 before the back room went in).
export const STORE = { w: 7.6, d: 8.8, wall: 3.3, rise: 2.1, doorX: 1.9 };
/** Where the middle of its door's keyhole is, from the middle of the door at the ground (D-158). */
export const STORE_LOCK = [0.34, 0.88, 0.07 + LOCK_FACE];
/** The store's openings and its stove pipe, used for its outside and its inside (src/areas/store.js), so the two
 *  always match. The pipe rises from the back-room stove through the roof. */
export const STORE_OPENINGS = {
  shop: { side: 'front', u: -1.6, y: 1.75, w: 2.5, h: 1.75 },
  windows: [{ side: 'right', u: 2.9, y: 2.0 }, { side: 'left', u: -2.9, y: 1.8 }, { side: 'back', u: 0.8, y: 1.8 }],
  pipe: [2.9, -4.05],
};

export function makeStore() {
  const { w, d, wall, rise } = STORE;
  const g = new THREE.Group();
  g.name = 'store';
  const add = (m) => (g.add(m), m);
  const TILE = 2.4, TILE_U = 5.2;                               // same board size as the pub
  const trim = (bw, bh, bd, mat, o = {}) => box(bw, bh, bd, mat, { tile: 1.6, swap: bh > Math.max(bw, bd), ...o });

  add(box(w, wall, d, M.siding(), { tile: TILE, tileU: TILE_U, pos: [0, wall / 2, 0] }));
  gable(g, { w, d, wall, rise, wallMat: M.siding(), tile: TILE, tileU: TILE_U, roofMat: M.shingles(), over: 0.35, edge: M.drift(), ridgeZ: true, seed: 5 });

  // Corner boards, weathered bare wood.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(trim(0.18, wall, 0.18, M.bleached(), { pos: [sx * w / 2, wall / 2, sz * d / 2] }));

  // Shop window: green frame, a row of five small panes over three big ones.
  const shop = new THREE.Group();
  const SW = 2.5, SH = 1.75;
  shop.add(trim(SW, SH, 0.1, M.sage()));
  shop.add(box(SW - 0.2, SH - 0.2, 0.05, M.shopGlass(), { pos: [0, 0, 0.04] }));
  shop.add(trim(SW - 0.2, 0.07, 0.07, M.sage(), { pos: [0, SH / 2 - 0.5, 0.06] }));
  for (let i = 1; i < 5; i++) shop.add(trim(0.05, 0.38, 0.06, M.sage(), { pos: [-SW / 2 + 0.1 + i * (SW - 0.2) / 5, SH / 2 - 0.29, 0.06] }));
  for (let i = 1; i < 3; i++) shop.add(trim(0.06, SH - 0.6, 0.06, M.sage(), { pos: [-SW / 2 + 0.1 + i * (SW - 0.2) / 3, -0.25, 0.06] }));
  shop.add(trim(SW + 0.25, 0.08, 0.2, M.sage(), { pos: [0, -SH / 2 - 0.02, 0.08] }));   // sill
  add(onWall(shop, 'front', STORE_OPENINGS.shop.u, STORE_OPENINGS.shop.y, w, d));

  // Door with a glass upper panel, cream frame, concrete step.
  const door = new THREE.Group();
  door.add(box(1.15, 2.3, 0.1, M.bleached(), { pos: [0, 1.15, 0] }));
  door.add(box(0.92, 2.15, 0.06, M.cream(), { pos: [0, 1.075, 0.04] }));
  door.add(box(0.62, 0.85, 0.04, M.glass(), { pos: [0, 1.55, 0.075] }));
  door.add(box(0.07, 0.07, 0.07, M.iron(), { pos: [0.34, 1.05, 0.1] }));
  { const l = makeLockPlate(); l.position.set(STORE_LOCK[0], STORE_LOCK[1], 0.07); door.add(l); }
  add(onWall(door, 'front', STORE.doorX, 0, w, d));
  add(box(1.5, 0.14, 0.6, M.slab(), { pos: [STORE.doorX, 0.07, d / 2 + 0.3] }));

  // Striped awning over window and door: sloping canvas, a short front flap, wooden brackets at the ends.
  const aw = 5.7, ax = -0.2, out = 1.15, top = 3.0, drop = 0.5;      // over the shop window and the door
  const ang = Math.atan2(drop, out), alen = Math.hypot(out, drop);
  add(box(aw, 0.05, alen, M.awning(), { pos: [ax, top - drop / 2, d / 2 + out / 2], rot: [ang, 0, 0] }));
  add(box(aw, 0.28, 0.04, M.awning(), { pos: [ax, top - drop - 0.12, d / 2 + out] }));
  for (const e of [-1, 1]) {
    const bx = ax + e * (aw / 2 - 0.15);
    add(box(0.08, 0.08, out * 0.95, M.drift(), { pos: [bx, top - drop - 0.02, d / 2 + out / 2], rot: [ang, 0, 0] }));
    add(box(0.07, 0.07, 1.05, M.drift(), { pos: [bx, top - drop - 0.36, d / 2 + 0.36], rot: [-Math.PI / 4 + 0.1, 0, 0] }));
  }

  // Blank sign board in the gable, a wall lantern between window and door.
  add(onWall(box(2.4, 0.6, 0.07, M.bleached()), 'front', -0.2, wall + 0.45, w, d, 0.05));
  const lamp = new THREE.Group();
  lamp.add(box(0.08, 0.08, 0.22, M.iron(), { pos: [0, 0.2, 0.08] }));
  lamp.add(box(0.2, 0.3, 0.2, M.iron(), { pos: [0, 0, 0.2] }));
  lamp.add(box(0.14, 0.2, 0.21, M.cream(), { pos: [0, 0, 0.2] }));
  add(onWall(lamp, 'front', 0.38, 2.15, w, d));

  // Side and back windows: the four-pane window picture.
  for (const o of STORE_OPENINGS.windows) add(onWall(panel(0.85, 1.15, M.window4()), o.side, o.u, o.y, w, d));

  // Patches: bare boards nailed over the right wall.
  for (const [u, y, bw, bh] of [[-0.6, 1.0, 0.32, 1.5], [-0.25, 0.75, 0.22, 1.1], [1.0, 0.5, 1.3, 0.24], [1.15, 0.78, 1.0, 0.2], [-1.5, 2.2, 0.7, 0.2]]) {
    add(onWall(box(bw, bh, 0.04, M.drift()), 'right', u, y, w, d, 0.02));
  }

  // Rusty stove pipe through the back of the roof.
  const [px, pz] = STORE_OPENINGS.pipe, roofY = wall + rise - (px / (w / 2)) * rise;
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 1.4, 8), M.rust())).position.set(px, roofY + 0.5, pz);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 8), M.rust())).position.set(px, roofY + 1.3, pz);
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.05, 8), M.rust())).position.set(px, roofY + 1.12, pz);
  g.add(wallGrime(w, d, { seed: 11 }));
  add(onWall(makePoster('betty_poster', 0.8), 'left', 1.6, 1.6, w, d, 0));                 // Betty, facing the square
  add(onWall(makeBracketSign('sign_store', 0.75, 1.1), 'front', 3.45, 3.15, w, d, 0));    // the scales, at the corner under the eaves, clear of the awning
  return g;
}

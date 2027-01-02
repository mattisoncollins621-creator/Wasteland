// The pub's outside shell, built from Matt's Gemini reference picture (cream siding, sage trim, shingle roof,
// covered porch). Front faces +z. Origin is the centre of the footprint at ground level.
import * as THREE from 'three';
import { box, shingledSlab, panel } from './kit.js';
import { M } from './materials.js';
import { wallGrime, makeBeamSign } from './signs.js';
import { bathOutside } from './wash.js';

// The same size as the room inside (src/areas/pub.js: 12 x 10 m, two floors of 3.2 m), with its door, windows and
// fireplace chimney where the room has them (Matt, Dec 16, D-051: "We need to do this one"; was 8 x 7 m).
export const PUB = { w: 12, d: 10, wall: 6.6, rise: 3.2, doorX: 2 };

export function makePub() {
  const { w, d, wall, rise } = PUB;
  const g = new THREE.Group();
  g.name = 'pub';
  // The same shared materials as every other building, so the pub merges into the town's draws.
  const siding = M.siding(), sage = M.sage(), sageDark = M.sageDark(), drift = M.drift();
  const roofMat = M.shingles(), tin = M.tin(), under = M.driftDark();
  const TILE = 2.4, TILE_U = 5.2;                      // boards 20 cm tall and long, so the repeat is hard to spot
  const add = (m) => (g.add(m), m);
  // Painted trim: the board texture repeats every 1.6 m and turns upright on posts and shutters.
  const B = (bw, bh, bd, mat, o = {}) => ((mat === sage || mat === sageDark)
    ? box(bw, bh, bd, mat, { tile: 1.6, swap: bh > Math.max(bw, bd), ...o }) : box(bw, bh, bd, mat, o));

  // Walls and the two gable ends.
  add(B(w, wall, d, siding, { tile: TILE, tileU: TILE_U, pos: [0, wall / 2, 0] }));
  for (const s of [-1, 1]) {
    const tri = new THREE.BufferGeometry();
    const x = s * w / 2, v0 = wall / TILE;
    tri.setAttribute('position', new THREE.Float32BufferAttribute([x, wall, s * d / 2, x, wall, -s * d / 2, x, wall + rise, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, d / TILE_U, v0, d / 2 / TILE_U, v0 + rise / TILE], 2));
    tri.computeVertexNormals();
    add(new THREE.Mesh(tri, siding));
  }

  // Roof: two slabs with an overhang, sage boards along the edges, one tin patch.
  const over = 0.45, half = d / 2 + over, slope = Math.atan2(rise, d / 2);
  const len = half / Math.cos(slope);
  for (const s of [-1, 1]) {
    const slab = { position: new THREE.Vector3(0, wall + rise - (len / 2) * Math.sin(slope) + 0.05, s * (len / 2) * Math.cos(slope)) };
    // The two slabs and the eave boards end at slightly different places inside the sloping edge board (10 cm thick),
    // so no two of their end faces share a plane (they flickered against each other: D-051).
    add(shingledSlab(w + 2 * over - (s > 0 ? 0.05 : 0.02), 0.14, len, roofMat, drift, { pos: slab.position.toArray(), slope: s * slope, seed: s > 0 ? 3 : 4 }));   // overlapping rows
    for (const e of [-1, 1]) {                         // boards along the sloping edges
      const b = add(B(0.1, 0.22, len, sage));
      b.position.set(e * (w / 2 + over), slab.position.y + 0.02, slab.position.z); b.rotation.x = s * slope;   // stands clear above the slab's top (they flickered)
    }
    const eave = add(B(w + 2 * over + 0.03, 0.16, 0.1, sage));
    eave.position.set(0, wall + rise - len * Math.sin(slope) + 0.02, s * half);
  }
  const patch = add(B(1.1, 0.05, 1.7, tin, { tile: 1.7 }));
  patch.position.set(2.1, wall + rise - 1.25 * Math.sin(slope) + 0.21, 1.25 * Math.cos(slope)); patch.rotation.x = slope;

  // Sage trim: corner boards and a band under the eaves.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(B(0.2, wall, 0.2, sage, { pos: [sx * w / 2, wall / 2, sz * d / 2] }));
  for (const sz of [-1, 1]) add(B(w + 0.2, 0.18, 0.08, sage, { pos: [0, wall - 0.12, sz * (d / 2 + 0.03)] }));   // top 3 cm under the wall's (they flickered)

  // Windows with shutters. (x along the wall, y of the sill centre, which wall.)
  const windowAt = (u, y, side) => {
    const win = new THREE.Group();
    win.add(B(1.0, 1.45, 0.08, sage));
    win.add(panel(0.82, 1.27, M.window4(), 0.04).translateZ(0.035));       // the same four-pane window picture as the houses
    win.add(B(1.14, 0.07, 0.14, sage, { pos: [0, -0.76, 0.05] }));
    for (const s of [-1, 1]) {
      win.add(B(0.42, 1.45, 0.05, sage, { pos: [s * 0.73, 0, 0.02] }));
      for (const by of [-0.5, 0.5]) win.add(B(0.42, 0.09, 0.03, sageDark, { pos: [s * 0.73, by, 0.055] }));
    }
    if (side === 'front') win.position.set(u, y, d / 2 + 0.03);
    if (side === 'back') { win.position.set(u, y, -d / 2 - 0.03); win.rotation.y = Math.PI; }
    if (side === 'right') { win.position.set(w / 2 + 0.03, y, u); win.rotation.y = Math.PI / 2; }
    if (side === 'left') { win.position.set(-w / 2 - 0.03, y, u); win.rotation.y = -Math.PI / 2; }
    add(win);
  };
  // Where the room's windows are (pub.js win(): south = front, east = right, north = back; the west wall is the
  // stairwell and the bar backs onto the north wall downstairs, so neither has windows there).
  windowAt(-0.5, 1.65, 'front'); windowAt(4.6, 1.65, 'front'); windowAt(-1.2, 4.85, 'front'); windowAt(3.6, 4.85, 'front');
  windowAt(0.3, 1.65, 'right'); windowAt(3.6, 1.65, 'right'); windowAt(-1, 4.85, 'right'); windowAt(2.8, 4.85, 'right');
  windowAt(0.65, 4.95, 'back'); windowAt(2.95, 4.95, 'back');
  // More windows (Matt, Dec 16: the back and the side by the house were bare): the back downstairs either side of the
  // bar, one more upstairs; the stairwell side under the landing and upstairs by the stairs.
  windowAt(-3.6, 1.65, 'back'); windowAt(-3.0, 4.95, 'back');
  windowAt(-3.2, 1.65, 'left'); windowAt(-3.5, 4.85, 'left'); windowAt(2.0, 4.85, 'left');

  // The fireplace's chimney: stone up the right (east) wall behind it, through the eave, capped above the roof.
  const roofAt = (z) => wall + rise * (1 - Math.abs(z) / (d / 2));
  const chZ = -2.6, chTop = roofAt(chZ) + 0.95;
  add(box(0.7, chTop, 1.3, M.rock(), { tile: 1.6, pos: [w / 2 + 0.35, chTop / 2, chZ] }));
  add(box(0.86, 0.12, 1.46, M.slab(), { pos: [w / 2 + 0.35, chTop + 0.06, chZ] }));

  // Lottie's bath room, a lean-to at the back, behind the bar's far end (D-160; it covers where a window was).
  const bathSolids = bathOutside({ add, B, siding, sage, sageDark, roofMat, drift, shingledSlab });

  // Front door (the game's door trigger sits here).
  const door = new THREE.Group();
  door.add(B(1.3, 2.25, 0.1, sage, { pos: [0, 1.125, 0] }));
  door.add(B(1.06, 2.08, 0.06, sageDark, { pos: [0, 1.06, 0.04] }));
  for (const [px, py, ph] of [[-0.26, 1.55, 0.8], [0.26, 1.55, 0.8], [-0.26, 0.6, 0.85], [0.26, 0.6, 0.85]]) door.add(B(0.36, ph, 0.03, sage, { pos: [px, py, 0.075] }));
  door.add(B(0.07, 0.07, 0.07, M.iron(), { pos: [0.42, 1.05, 0.1] }));
  door.position.set(PUB.doorX, 0, d / 2 + 0.03);
  add(door);
  add(B(1.6, 0.14, 0.7, M.slab(), { pos: [PUB.doorX, 0.07, d / 2 + 0.4] }));   // step

  // Covered porch across the front on thick square posts.
  const pd = 2.0, py0 = 3.0, py1 = 2.55, ps = Math.atan2(py0 - py1, pd), plen = Math.hypot(pd, py0 - py1) + 0.25;
  add(shingledSlab(w + 0.5, 0.12, plen, roofMat, drift, { pos: [0, (py0 + py1) / 2 + 0.06, d / 2 + pd / 2 + 0.1], slope: ps, seed: 7 }));
  add(B(w + 0.5, 0.05, plen - 0.1, under, { pos: [0, (py0 + py1) / 2 - 0.02, d / 2 + pd / 2 + 0.1], rot: [ps, 0, 0] }));
  add(B(w + 0.3, 0.16, 0.16, sage, { pos: [0, py1 - 0.12, d / 2 + pd] }));
  g.userData.solids = [[0.7, Math.min(chTop, 6), 1.3, w / 2 + 0.35, Math.min(chTop, 6) / 2, chZ], ...bathSolids];     // the chimney and the bath room; the posts are added below
  for (const x of [-w / 2 + 0.05, -2.3, 0.85, 3.4, w / 2 - 0.05]) {     // the door (x = 2) between two posts
    add(B(0.2, py1 - 0.12, 0.2, sage, { pos: [x, (py1 - 0.12) / 2, d / 2 + pd] }));
    g.userData.solids.push([0.2, py1 - 0.12, 0.2, x, (py1 - 0.12) / 2, d / 2 + pd]);      // solid (Matt, Dec 16: "the posts in front of the pub")
    for (const s of [-1, 1]) {
      if (Math.abs(x + s * 0.5) > w / 2) continue;
      add(B(0.09, 0.75, 0.09, sage, { pos: [x + s * 0.26, py1 - 0.48, d / 2 + pd], rot: [0, 0, -s * Math.PI / 4] }));
    }
  }

  // A few boards replaced with bare driftwood.
  for (const [u, y, side, len2] of [[0.1, 3.55, 'front', 1.5], [-3.6, 0.45, 'front', 1.6], [1.4, 5.85, 'right', 1.3], [1.9, 2.75, 'right', 2.0], [4.4, 0.55, 'right', 1.0],
    [-2.2, 3.1, 'left', 1.7], [2.4, 1.2, 'left', 1.8], [0.2, 5.6, 'left', 1.4]]) {
    const b = B(len2, 0.19, 0.035, drift);
    if (side === 'front') b.position.set(u, y, d / 2 + 0.015);
    if (side === 'right') { b.position.set(w / 2 + 0.015, y, u); b.rotation.y = Math.PI / 2; }
    if (side === 'left') { b.position.set(-w / 2 - 0.015, y, u); b.rotation.y = Math.PI / 2; }
    add(b);
  }
  g.add(wallGrime(w, d, { seed: 5 }));
  const sign = makeBeamSign('sign_pub', 0.8); sign.position.set(PUB.doorX + 0.1, py1 - 0.2, d / 2 + pd); add(sign);   // fish and tankard under the porch beam
  return g;
}

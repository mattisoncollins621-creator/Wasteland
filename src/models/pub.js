// The pub's outside shell, built from Matt's Gemini reference picture (cream siding, sage trim, shingle roof,
// covered porch). Front faces +z. Origin is the centre of the footprint at ground level.
import * as THREE from 'three';
import { texture, lambert, box, shingledSlab } from './kit.js';
import { wallGrime, makeBeamSign } from './signs.js';

export const PUB = { w: 8, d: 7, wall: 5.6, rise: 2.5, doorX: -2.1 };
const DRIFT = 0xa58f70, GLASS = 0x3b4852;

export function makePub() {
  const { w, d, wall, rise } = PUB;
  const g = new THREE.Group();
  g.name = 'pub';
  const siding = lambert({ map: texture('siding_cream.jpg') });
  const sage = lambert({ map: texture('trim_sage.jpg') }), sageDark = lambert({ map: texture('trim_sage.jpg') });
  sage.color.setRGB(1.3, 1.3, 1.3); sageDark.color.setRGB(0.95, 0.95, 0.95);   // the picture's paint is darker than the reference pub
  const drift = lambert({ color: DRIFT }), glass = lambert({ color: GLASS });
  const roofMat = lambert({ map: texture('shingles.jpg') });
  const tin = lambert({ map: texture('tin_rusted.jpg') });
  const under = lambert({ color: 0x6e6a58 });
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
    add(shingledSlab(w + 2 * over, 0.14, len, roofMat, drift, { pos: slab.position.toArray(), slope: s * slope, seed: s > 0 ? 3 : 4 }));   // overlapping rows
    for (const e of [-1, 1]) {                         // boards along the sloping edges
      const b = add(B(0.1, 0.22, len, sage));
      b.position.set(e * (w / 2 + over), slab.position.y - 0.04, slab.position.z); b.rotation.x = s * slope;
    }
    const eave = add(B(w + 2 * over, 0.16, 0.1, sage));
    eave.position.set(0, wall + rise - len * Math.sin(slope) + 0.02, s * half);
  }
  const patch = add(B(1.1, 0.05, 1.7, tin, { tile: 1.7 }));
  patch.position.set(2.1, wall + rise - 1.25 * Math.sin(slope) + 0.21, 1.25 * Math.cos(slope)); patch.rotation.x = slope;

  // Sage trim: corner boards and a band under the eaves.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(B(0.2, wall, 0.2, sage, { pos: [sx * w / 2, wall / 2, sz * d / 2] }));
  for (const sz of [-1, 1]) add(B(w + 0.2, 0.18, 0.08, sage, { pos: [0, wall - 0.09, sz * (d / 2 + 0.03)] }));

  // Windows with shutters. (x along the wall, y of the sill centre, which wall.)
  const windowAt = (u, y, side) => {
    const win = new THREE.Group();
    win.add(B(1.0, 1.45, 0.08, sage));
    win.add(B(0.82, 1.27, 0.04, glass, { pos: [0, 0, 0.035] }));
    win.add(B(0.86, 0.06, 0.05, sage, { pos: [0, 0.02, 0.05] }));
    win.add(B(0.05, 0.62, 0.05, sage, { pos: [0, 0.34, 0.05] }));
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
  const up = 4.25, down = 1.5;
  windowAt(-1.9, up, 'front'); windowAt(1.7, up, 'front'); windowAt(1.7, down, 'front');
  windowAt(-0.9, up, 'right'); windowAt(-0.9, down, 'right');
  windowAt(0.9, up, 'left'); windowAt(0.9, down, 'left');
  windowAt(-2, up, 'back'); windowAt(2, up, 'back'); windowAt(2, down, 'back');

  // Front door (the game's door trigger sits here).
  const door = new THREE.Group();
  door.add(B(1.3, 2.25, 0.1, sage, { pos: [0, 1.125, 0] }));
  door.add(B(1.06, 2.08, 0.06, sageDark, { pos: [0, 1.06, 0.04] }));
  for (const [px, py, ph] of [[-0.26, 1.55, 0.8], [0.26, 1.55, 0.8], [-0.26, 0.6, 0.85], [0.26, 0.6, 0.85]]) door.add(B(0.36, ph, 0.03, sage, { pos: [px, py, 0.075] }));
  door.add(B(0.07, 0.07, 0.07, lambert({ color: 0x4a4038 }), { pos: [0.42, 1.05, 0.1] }));
  door.position.set(PUB.doorX, 0, d / 2 + 0.03);
  add(door);
  add(B(1.6, 0.14, 0.7, lambert({ color: 0x8a8a84 }), { pos: [PUB.doorX, 0.07, d / 2 + 0.4] }));   // step

  // Covered porch across the front on thick square posts.
  const pd = 2.0, py0 = 3.0, py1 = 2.55, ps = Math.atan2(py0 - py1, pd), plen = Math.hypot(pd, py0 - py1) + 0.25;
  add(shingledSlab(w + 0.5, 0.12, plen, roofMat, drift, { pos: [0, (py0 + py1) / 2 + 0.06, d / 2 + pd / 2 + 0.1], slope: ps, seed: 7 }));
  add(B(w + 0.5, 0.05, plen - 0.1, under, { pos: [0, (py0 + py1) / 2 - 0.02, d / 2 + pd / 2 + 0.1], rot: [ps, 0, 0] }));
  add(B(w + 0.3, 0.16, 0.16, sage, { pos: [0, py1 - 0.12, d / 2 + pd] }));
  for (const x of [-w / 2 + 0.05, -0.5, w / 2 - 0.05]) {
    add(B(0.2, py1 - 0.12, 0.2, sage, { pos: [x, (py1 - 0.12) / 2, d / 2 + pd] }));
    for (const s of [-1, 1]) {
      if (Math.abs(x + s * 0.5) > w / 2) continue;
      add(B(0.09, 0.75, 0.09, sage, { pos: [x + s * 0.26, py1 - 0.48, d / 2 + pd], rot: [0, 0, -s * Math.PI / 4] }));
    }
  }

  // A few boards replaced with bare driftwood.
  for (const [u, y, side, len2] of [[0.1, 3.55, 'front', 1.5], [-0.3, 0.45, 'front', 1.6], [2.6, 5.0, 'right', 1.3], [1.8, 2.6, 'right', 2.0], [-2.4, 0.6, 'right', 1.4], [-2.2, 3.1, 'left', 1.7]]) {
    const b = B(len2, 0.19, 0.035, drift);
    if (side === 'front') b.position.set(u, y, d / 2 + 0.015);
    if (side === 'right') { b.position.set(w / 2 + 0.015, y, u); b.rotation.y = Math.PI / 2; }
    if (side === 'left') { b.position.set(-w / 2 - 0.015, y, u); b.rotation.y = Math.PI / 2; }
    add(b);
  }
  g.add(wallGrime(w, d, { seed: 5 }));
  const sign = makeBeamSign('sign_pub', 0.8); sign.position.set(1.7, py1 - 0.2, d / 2 + pd); add(sign);   // fish and tankard under the porch beam
  return g;
}

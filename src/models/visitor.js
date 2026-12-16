// The Greater Good Growers visitor center, from Matt's Gemini picture (art/buildings/visitor_center.jpg): one storey
// of red brick on a stone base, a cream columned porch with a pediment and steps, green double doors, tall green
// sash windows with stone lintels, a green cornice, brick parapet with a blank plaque, a flat roof with an old
// cooling unit. Built to impress visitors, now worn. Front faces +z. Origin: centre of the footprint at ground.
import * as THREE from 'three';
import { box, gable, onWall } from './kit.js';
import { M } from './materials.js';
import { wallGrime, makePoster, picture } from './signs.js';

export const VISITOR = { w: 11, d: 10, wall: 4.6, parapet: 1.1, doorX: -1.5, porch: 2.6 };

export function makeVisitorCenter() {
  const { w, d, wall, parapet, doorX, porch } = VISITOR;
  const g = new THREE.Group();
  g.name = 'visitor_center';
  const add = (m) => (g.add(m), m);
  const BT = 1.4;                                                  // bricks about 12 cm a course

  add(box(w, wall, d, M.brick(), { tile: BT, pos: [0, wall / 2, 0] }));
  add(box(w + 0.16, 0.6, d + 0.16, M.stone(), { pos: [0, 0.3, 0] }));                        // stone base
  add(box(w + 0.5, 0.32, d + 0.5, M.sage(), { tile: 1.6, pos: [0, wall + 0.05, 0] }));     // cornice
  add(box(w - 0.6, 0.06, d - 0.6, M.slab(), { pos: [0, wall + 0.22, 0] }));                // flat roof
  for (const [pw, pd, x, z] of [[w, 0.3, 0, d / 2 - 0.15], [w, 0.3, 0, -d / 2 + 0.15], [0.3, d - 0.6, w / 2 - 0.15, 0], [0.3, d - 0.6, -w / 2 + 0.15, 0]]) {
    add(box(pw, parapet, pd, M.brick(), { tile: BT, pos: [x, wall + 0.2 + parapet / 2, z] }));
    const side = pw < pd;      // the side copings stop at the front and back ones (they overlapped at the corners: D-052)
    add(box(pw + 0.12, 0.14, pd + (side ? -0.12 : 0.12), M.sage(), { tile: 1.6, pos: [x, wall + 0.2 + parapet + 0.07, z] }));   // coping
  }
  // Raised middle of the front parapet carrying the blank plaque, above the porch.
  add(box(3.6, 0.6, 0.34, M.brick(), { tile: BT, pos: [doorX, wall + 0.2 + parapet + 0.3, d / 2 - 0.15] }));
  add(box(3.72, 0.14, 0.46, M.sage(), { tile: 1.6, pos: [doorX, wall + 0.2 + parapet + 0.67, d / 2 - 0.15] }));
  add(box(2.6, 0.75, 0.06, M.sage(), { tile: 1.6, pos: [doorX, wall + 0.2 + parapet * 0.62, d / 2 + 0.03] }));
  add(box(2.36, 0.55, 0.05, M.bleached(), { pos: [doorX, wall + 0.2 + parapet * 0.62, d / 2 + 0.07] }));

  // Tall sash windows: painted glass, stone lintel and sill. Two on the side are boarded up.
  const win = (side, u, boarded = false) => {
    const o = new THREE.Group();
    o.add(box(1.25, 2.3, 0.06, M.sash()));
    o.add(box(1.55, 0.3, 0.18, M.stone(), { pos: [0, 1.3, 0.04] }));
    o.add(box(1.45, 0.12, 0.2, M.stone(), { pos: [0, -1.2, 0.06] }));
    if (boarded) for (const [y, r] of [[0.3, 0.08], [-0.25, -0.05]]) o.add(box(1.2, 0.2, 0.04, M.drift(), { pos: [0, y, 0.06], rot: [0, 0, r] }));
    add(onWall(o, side, u, 2.3, w, d));
  };
  for (const u of [-4.4, 2.0, 4.2]) win('front', u);
  for (const [i, u] of [-3.3, -1.1, 1.1, 3.3].entries()) { win('right', u, i === 2); win('left', u, i === 0); }
  for (const u of [-3.5, 0, 3.5]) win('back', u);

  // Green double doors with glass, a transom and narrow side lights.
  const door = new THREE.Group();
  door.add(box(2.7, 3.3, 0.08, M.sage(), { tile: 1.6, pos: [0, 1.65, 0] }));
  for (const s of [-1, 1]) {
    door.add(box(0.72, 2.45, 0.06, M.greenPaint(), { pos: [s * 0.38, 1.25, 0.05] }));
    door.add(box(0.44, 1.05, 0.04, M.glass(), { pos: [s * 0.38, 1.7, 0.09] }));
    door.add(box(0.06, 0.2, 0.06, M.rust(), { pos: [s * 0.08, 1.2, 0.1] }));
    door.add(box(0.34, 2.3, 0.04, M.sash(), { pos: [s * 1.05, 1.3, 0.05] }));
  }
  door.add(box(2.4, 0.55, 0.04, M.sash(), { pos: [0, 2.85, 0.05] }));
  add(onWall(door, 'front', doorX, 0.6, w, d));

  // Porch: stone floor and three steps, four square columns, a beam, and a pediment roof.
  const pw = 4.0, colH = 3.2, floorY = 0.6, pz = d / 2 + porch / 2;
  add(box(pw + 0.4, floorY, porch - 0.08, M.stone(), { pos: [doorX, floorY / 2, pz + 0.04] }));   // starts where the base ends (D-052)
  for (let i = 1; i <= 3; i++) add(box(pw + 0.4 - i * 0.2, floorY - i * 0.2 + 0.02, 0.4, M.stone(), { pos: [doorX, (floorY - i * 0.2) / 2 + 0.01, d / 2 + porch + i * 0.4 - 0.2] }));
  for (const sx of [-1, 1]) for (const zz of [d / 2 + 0.25, d / 2 + porch - 0.3]) {
    const x = doorX + sx * (pw / 2 - 0.25);
    add(box(0.42, colH, 0.42, M.cream(), { pos: [x, floorY + colH / 2, zz] }));
    add(box(0.58, 0.22, 0.58, M.cream(), { pos: [x, floorY + 0.11, zz] }));
    add(box(0.58, 0.2, 0.58, M.cream(), { pos: [x, floorY + colH - 0.1, zz] }));
  }
  const beamY = floorY + colH + 0.25;
  add(box(pw + 0.3, 0.5, porch + 0.1, M.cream(), { pos: [doorX, beamY, pz] }));
  const ped = new THREE.Group();
  gable(ped, { w: pw + 0.3, d: porch + 0.1, wall: 0, rise: 1.0, wallMat: M.cream(), tile: 2, roofMat: M.slab(), roofTile: 2, over: 0.15, edge: M.stone(), ridgeZ: true, thick: 0.12, flat: true });
  ped.position.set(doorX, beamY + 0.25, pz);
  add(ped);

  // Roof clutter: an old cooling unit, a vent hood and a pipe with a cap.
  add(box(1.6, 0.9, 1.2, M.slab(), { pos: [2.6, wall + 0.7, -1.8] }));
  add(box(1.4, 0.06, 1.0, M.iron(), { pos: [2.6, wall + 1.17, -1.8] }));
  add(box(0.9, 0.5, 0.7, M.slab(), { pos: [-2.4, wall + 0.5, -3.0] }));
  add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 1.4, 8), M.rust())).position.set(4.5, wall + 0.9, -3.8);
  add(new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.18, 8), M.rust())).position.set(4.5, wall + 1.68, -3.8);
  g.add(wallGrime(w, d, { seed: 17, height: 1.1 }));
  add(onWall(makePoster('betty_poster', 0.8), 'front', 3.1, 1.95, w, d, 0));
  const logo = picture('company_logo', 0.7); logo.position.set(doorX, beamY + 0.25 + 0.42, d / 2 + porch + 0.13); add(logo);   // the company sun in the pediment
  return g;
}

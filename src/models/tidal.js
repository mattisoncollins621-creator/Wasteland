// The tidal power plant, from Matt's Gemini picture (art/buildings/tidal_plant.jpg): a squat block of stained
// concrete with buttresses, a flat roof behind a parapet, a stair tower with a caged warning light and a ladder,
// three green steel turbine housings along the water side with elbow pipes dropping into the sea, green pipes on
// the walls, a catwalk, green steel double doors on a ramp, roof vents and a blank company sign.
// Front (doors) faces +z; the turbines are on the -x side, which goes over the water. Origin: footprint centre.
import * as THREE from 'three';
import { box } from './kit.js';
import { M } from './materials.js';
import { onWall } from './kit.js';
import { wallGrime, wearMark, picture, makeBracketSign } from './signs.js';

export const TIDAL = { w: 12, d: 9, wall: 5, doorX: 2.2 };

/** The solid parts outside the main walls, as boxes [w, h, d, x, y, z] in the plant's own frame (D-061: Matt walked
 *  into the turbines and buttresses, which only had the main walls' box round them). */
export function tidalSolids() {
  const { w, d, wall, doorX } = TIDAL, out = [], x0 = -w / 2;
  for (const s of [-1, 1]) out.push([0.7, wall - 0.4, 1.0, doorX + s * 1.9, (wall - 0.4) / 2, d / 2 + 0.45]);     // by the doors
  for (const z of [-2.9, 0, 2.9]) {
    out.push([1.0, 3.2, 0.7, x0 - 0.45, 1.6, z + 1.45]);                                                        // between the turbines
    out.push([1.85, 2.1, 2.15, x0 - 0.9, 1.55, z]);                                                             // turbine housing
    out.push([1.75, 1.3, 1.05, x0 - 2.7, 0.65, z]);                                                             // its elbow pipe
  }
  for (const x of [-3, 3]) out.push([0.7, 3.6, 1.0, x, 1.8, -d / 2 - 0.45]);                                    // back
  return out;
}

const cyl = (r, len, mat, seg = 12) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, seg), mat);

export function makeTidalPlant() {
  const { w, d, wall } = TIDAL;
  const g = new THREE.Group();
  g.name = 'tidal_plant';
  g.userData.solids = tidalSolids();      // made solid wherever the plant is placed (src/area.js place())
  const add = (m) => (g.add(m), m);
  const CT = 4;                                                       // concrete panels about 1.3 m

  add(box(w, wall, d, M.concrete(), { tile: CT, pos: [0, wall / 2, 0] }));
  add(box(w + 0.3, 0.8, d + 0.3, M.slab(), { pos: [0, 0.4, 0] }));                         // footing
  add(box(w - 0.6, 0.06, d - 0.6, M.slab(), { pos: [0, wall + 0.03, 0] }));                // roof
  for (const [pw, pd, x, z] of [[w + 0.4, 0.5, 0, d / 2 - 0.05], [w + 0.4, 0.5, 0, -d / 2 + 0.05], [0.5, d - 1.0, w / 2 - 0.05, 0], [0.5, d - 1.0, -w / 2 + 0.05, 0]]) {
    add(box(pw, 0.7, pd, M.concrete(), { tile: CT, pos: [x, wall + 0.25, z] }));            // heavy parapet (sides between front and back: D-052)
  }
  // Buttresses: two flanking the doors, three between the turbines, two on the back.
  const butt = (x, z, rotY, h = wall - 0.4) => add(box(0.7, h, 1.0, M.concrete(), { tile: CT, pos: [x, h / 2, z], rot: [0, rotY, 0] }));
  for (const s of [-1, 1]) butt(TIDAL.doorX + s * 1.9, d / 2 + 0.45, 0);
  for (const z of [-2.9, 0, 2.9]) butt(-w / 2 - 0.45, z + 1.45, Math.PI / 2, 3.2);
  for (const x of [-3, 3]) butt(x, -d / 2 - 0.45, 0, 3.6);

  // Doors: green riveted steel in a deep frame, with a concrete ramp.
  add(box(3.0, 3.4, 0.2, M.slab(), { pos: [TIDAL.doorX, 1.7, d / 2 + 0.08] }));       // 3 cm proud of the footing (D-052)
  for (const s of [-1, 1]) {
    add(box(1.2, 3.0, 0.1, M.steel(), { tile: 2.2, pos: [TIDAL.doorX + s * 0.62, 1.5, d / 2 + 0.16] }));
    add(box(0.08, 0.35, 0.08, M.rust(), { pos: [TIDAL.doorX + s * 0.15, 1.5, d / 2 + 0.24] }));
    for (const y of [0.6, 2.4]) add(box(0.5, 0.1, 0.05, M.rust(), { pos: [TIDAL.doorX + s * 1.0, y, d / 2 + 0.23] }));
  }
  const ramp = add(box(3.4, 0.2, 2.2, M.slab(), { pos: [TIDAL.doorX, 0.05, d / 2 + 1.1] }));
  ramp.rotation.x = 0.06;

  // Turbines along the water side: housing, grille, flanges, and an elbow pipe dropping into the sea.
  for (const z of [-2.9, 0, 2.9]) {
    const x0 = -w / 2;
    add(box(2.6, 0.5, 2.3, M.slab(), { pos: [x0 - 1.3, 0.25, z] }));
    const housing = add(cyl(1.05, 1.8, M.steel(), 16)); housing.rotation.z = Math.PI / 2; housing.position.set(x0 - 0.9, 1.55, z);
    for (const fx of [x0 - 0.1, x0 - 1.8]) { const f = add(new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.09, 6, 16), M.rust())); f.rotation.y = Math.PI / 2; f.position.set(fx, 1.55, z); }
    const face = add(cyl(1.0, 0.06, M.steel(), 16)); face.rotation.z = Math.PI / 2; face.position.set(x0 - 1.82, 1.55, z);
    const grille = add(cyl(0.62, 0.06, M.iron(), 16)); grille.rotation.z = Math.PI / 2; grille.position.set(x0 - 1.86, 1.55, z);
    for (const dy of [-0.36, -0.12, 0.12, 0.36]) add(box(0.05, 0.07, 1.15 - Math.abs(dy), M.steel(), { pos: [x0 - 1.9, 1.55 + dy, z] }));
    const out = add(cyl(0.5, 1.2, M.steel(), 10)); out.rotation.z = Math.PI / 2; out.position.set(x0 - 2.4, 0.95, z);
    add(new THREE.Mesh(new THREE.SphereGeometry(0.5, 10, 8), M.steel())).position.set(x0 - 3.0, 0.95, z);
    add(cyl(0.5, 1.6, M.steel(), 10)).position.set(x0 - 3.0, 0.15, z);
    add(cyl(0.6, 0.12, M.rust(), 10)).position.set(x0 - 3.0, -0.2, z);
  }

  // Pipes on the walls: a big green main along the water side near the top, small rusty ones on the front.
  const main = add(cyl(0.32, d - 1, M.steel(), 10)); main.rotation.x = Math.PI / 2; main.position.set(-w / 2 - 0.4, 3.9, 0);
  for (const z of [-(d - 1) / 2, (d - 1) / 2]) add(new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), M.steel())).position.set(-w / 2 - 0.4, 3.9, z);
  add(cyl(0.32, 1.6, M.steel(), 10)).position.set(-w / 2 - 0.4, 4.7, (d - 1) / 2);
  for (const z of [-3, 0, 3]) add(box(0.5, 0.12, 0.12, M.rust(), { pos: [-w / 2 - 0.2, 3.5, z] }));
  for (const [x, y0, y1] of [[4.6, 0.8, 4.4], [5.0, 1.6, 4.4]]) add(cyl(0.07, y1 - y0, M.rust(), 6)).position.set(x, (y0 + y1) / 2, d / 2 + 0.12);
  add(cyl(0.07, 2.6, M.rust(), 6)).rotation.z = Math.PI / 2;
  g.children.at(-1).position.set(3.7, 4.4, d / 2 + 0.12);

  // Catwalk on the water side: rusty grating on brackets with a railing.
  const cw = 3.2, cy = 2.9, cx = -w / 2 - 0.7;
  add(box(1.3, 0.08, cw, M.rust(), { pos: [cx, cy, -1.45] }));
  for (const z of [-1.45 - cw / 2 + 0.1, -1.45 + cw / 2 - 0.1]) {
    add(box(0.06, 1.0, 0.06, M.rust(), { pos: [cx - 0.6, cy + 0.5, z] }));
    add(box(1.2, 0.08, 0.08, M.rust(), { pos: [cx + 0.05, cy - 0.45, z], rot: [0, 0, -0.65] }));
  }
  add(box(0.06, 0.06, cw, M.rust(), { pos: [cx - 0.6, cy + 1.0, -1.45] }));
  add(box(0.05, 0.05, cw, M.rust(), { pos: [cx - 0.6, cy + 0.55, -1.45] }));

  // Stair tower at the back corner of the roof with a caged warning light (dead) and a ladder up its side.
  const tx = -3.6, tz = -2.6, th = 2.4;
  add(box(2.6, th, 2.6, M.concrete(), { tile: CT, pos: [tx, wall + th / 2, tz] }));
  add(box(2.9, 0.25, 2.9, M.slab(), { pos: [tx, wall + th + 0.12, tz] }));
  add(cyl(0.38, 0.35, M.rust(), 10)).position.set(tx, wall + th + 0.42, tz);
  add(cyl(0.2, 0.35, M.cream(), 10)).position.set(tx, wall + th + 0.77, tz);
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    add(box(0.035, 0.55, 0.035, M.rust(), { pos: [tx + Math.cos(a) * 0.3, wall + th + 0.85, tz + Math.sin(a) * 0.3] }));
  }
  add(cyl(0.32, 0.05, M.rust(), 10)).position.set(tx, wall + th + 1.12, tz);
  for (const s of [-1, 1]) add(box(0.05, th + 1.0, 0.05, M.rust(), { pos: [tx + 1.32, wall + (th + 1.0) / 2, tz + s * 0.25] }));
  for (let y = 0.3; y < th + 0.9; y += 0.32) add(box(0.04, 0.04, 0.5, M.rust(), { pos: [tx + 1.32, wall + y, tz] }));

  // Roof clutter: vent boxes, two capped vent pipes, a hatch, and the blank company sign on legs.
  add(box(1.4, 0.8, 1.1, M.slab(), { pos: [-0.6, wall + 0.4, -2.2] }));
  add(box(1.0, 0.6, 1.1, M.slab(), { pos: [0.7, wall + 0.3, -2.2] }));
  for (const x of [1.8, 2.6]) {
    add(cyl(0.18, 1.3, M.rust(), 8)).position.set(x, wall + 0.65, -2.6);
    add(new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.22, 8), M.rust())).position.set(x, wall + 1.4, -2.6);
  }
  add(box(1.2, 0.15, 0.9, M.steel(), { tile: 2.2, pos: [2.6, wall + 0.1, 0.8] }));
  add(box(3.6, 1.2, 0.1, M.sage(), { tile: 1.6, pos: [3.2, wall + 1.25, 2.4] }));
  add(box(3.3, 0.95, 0.06, M.bleached(), { pos: [3.2, wall + 1.25, 2.46] }));
  for (const x of [1.8, 4.6]) add(box(0.08, 0.9, 0.08, M.rust(), { pos: [x, wall + 0.45, 2.3] }));
  // Salt crust round the bottom, rust running down from the roof edge, the company sun, and the harbor sign.
  g.add(wallGrime(w, d, { seed: 23, mark: 'salt', height: 1.3, moss: false }));
  for (const u of [-4.2, 0.6, 4.8]) {
    const m = wearMark('rust_streaks', 1.3); const o = new THREE.Group(); o.add(m); m.position.y = -0.55;
    add(onWall(o, 'front', u, TIDAL.wall - 0.05, w, d, 0));
  }
  const logo = new THREE.Group(); const lp = picture('company_logo', 1.2); lp.position.z = 0.015; logo.add(lp);
  add(onWall(logo, 'front', -2.4, 3.4, w, d, 0));
  add(onWall(makeBracketSign('sign_harbor', 0.7, 0.95), 'front', TIDAL.doorX + 2.0, 3.0, w, d, 0));
  return g;
}

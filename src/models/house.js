// A company-built family house, from Matt's Gemini picture (art/buildings/company_house.jpg): two storeys of
// peeling pale green plaster on a concrete footing, bleached cream corner boards, four-pane windows in neat rows,
// a steep shingled roof with tin patches and a brick chimney, a small wooden porch. Front faces +z.
// Greater Good Growers built every house alike; variant tweaks which windows are boarded and where the porch is.
import * as THREE from 'three';
import { box, gable, onWall, panel, shingledSlab } from './kit.js';
import { M } from './materials.js';
import { makeDoor } from './door.js';
import { wallGrime } from './signs.js';

export const HOUSE = { w: 7.6, d: 6.6, wall: 6.0, rise: 2.7, doorX: -1.3, floorY: 0.4, storey: 2.8 };

/** The door and windows of house `variant`, in the house's frame (front = +z): the outside is built from this list
 *  and so is the inside (src/areas/house.js), so the two always match. y is the middle of a window above the ground;
 *  the floor inside is the footing's top, HOUSE.floorY, and there are two storeys of HOUSE.storey. */
export function houseOpenings(variant) {
  const doorX = variant % 2 ? -HOUSE.doorX : HOUSE.doorX, up = 4.3, down = 1.75, b = (i) => (variant * 3 + i) % 7 === 0;
  const windows = [];
  for (const [i, u] of [-2.4, 0.1, 2.5].entries()) windows.push({ side: 'front', u, y: up, boarded: b(i) });
  for (const u of [-2.4, 0.1, 2.5]) if (Math.abs(u - doorX) > 1.2) windows.push({ side: 'front', u, y: down });
  for (const side of ['left', 'right']) for (const [i, u] of [-1.4, 1.4].entries()) { windows.push({ side, u, y: up, boarded: b(i + 3) }); windows.push({ side, u, y: down }); }
  for (const u of [-2.4, 0.1, 2.5]) windows.push({ side: 'back', u, y: up });
  for (const u of [-2.4, 2.5]) windows.push({ side: 'back', u, y: down });
  // The brick chimney at the back wall: inside, the kitchen stove stands against that wall and its pipe rises up the
  // wall to it (src/areas/house.js). Matt, Dec 16: the stove belongs against a wall, not in the middle of the room.
  return { doorX, windows, chimney: [variant % 2 ? 1.0 : -1.0, -HOUSE.d / 2 + 0.35] };
}

export function makeHouse(variant = 0) {
  const { w, d, wall, rise } = HOUSE;
  const g = new THREE.Group();
  g.name = 'house';
  const add = (m) => (g.add(m), m);
  const trim = (bw, bh, bd, mat, o = {}) => box(bw, bh, bd, mat, { tile: 1.6, swap: bh > Math.max(bw, bd), ...o });
  const doorX = variant % 2 ? -HOUSE.doorX : HOUSE.doorX;

  add(box(w, wall, d, M.plaster(), { tile: 3.6, pos: [0, wall / 2, 0] }));
  gable(g, { w, d, wall, rise, wallMat: M.plaster(), tile: 3.6, roofMat: M.shingles(), over: 0.4, edge: M.bleached(), under: M.drift(), seed: variant + 1 });
  add(box(w + 0.1, 0.4, d + 0.1, M.slab(), { pos: [0, 0.2, 0] }));                           // concrete footing
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(trim(0.2, wall, 0.2, M.bleached(), { pos: [sx * w / 2, wall / 2, sz * d / 2] }));
  // Bands under the eaves, their tops 3 cm under the wall's (level with it, the two flickered: D-052).
  for (const sz of [-1, 1]) add(trim(w + 0.2, 0.18, 0.08, M.bleached(), { pos: [0, wall - 0.12, sz * (d / 2 + 0.03)] }));
  for (const sx of [-1, 1]) add(trim(0.08, 0.16, d + 0.2, M.bleached(), { pos: [sx * (w / 2 + 0.03), wall - 0.11, 0] }));

  // Windows: the four-pane picture in a cream surround with a sill.
  const win = (side, u, y, boarded = false) => {
    const o = new THREE.Group();
    o.add(box(1.05, 1.4, 0.06, M.bleached()));
    o.add(panel(0.85, 1.2, M.window4(), 0.05).translateZ(0.03));
    o.add(box(1.2, 0.08, 0.16, M.bleached(), { pos: [0, -0.72, 0.06] }));
    if (boarded) o.add(box(0.95, 0.18, 0.04, M.drift(), { pos: [0, -0.15, 0.08], rot: [0, 0, 0.12] }));
    add(onWall(o, side, u, y, w, d));
  };
  for (const o of houseOpenings(variant).windows) win(o.side, o.u, o.y, o.boarded);

  // Front door under a small porch roof on two posts, with a plank deck and steps.
  add(onWall(makeDoor(0.92, 2.15, { frame: M.bleached() }), 'front', doorX, 0.4, w, d));
  const pw = 2.4, pd = 1.6, deckY = 0.42;
  // The deck and its step stand on the ground and are solid, with the posts (Matt, Dec 16: "the porches are solid and
  // actually connected to the ground and ... the step going up is an actual step"): a 21 cm step, then 21 cm more.
  add(box(pw, deckY, pd, M.boards(), { tile: 1.6, pos: [doorX, deckY / 2, d / 2 + pd / 2] }));
  add(box(1.0, deckY / 2, 0.4, M.boards(), { tile: 1.6, pos: [doorX + 0.4, deckY / 4, d / 2 + pd + 0.2] }));   // step
  g.userData.solids = [[pw, deckY, pd, doorX, deckY / 2, d / 2 + pd / 2], [1.0, deckY / 2, 0.4, doorX + 0.4, deckY / 4, d / 2 + pd + 0.2],
    ...[-1, 1].map((s) => [0.14, 2.6, 0.14, doorX + s * (pw / 2 - 0.1), deckY + 1.3, d / 2 + pd - 0.1])];
  for (const s of [-1, 1]) add(trim(0.14, 2.6, 0.14, M.drift(), { pos: [doorX + s * (pw / 2 - 0.1), deckY + 1.3, d / 2 + pd - 0.1] }));
  const ang = 0.32, plen = (pd + 0.35) / Math.cos(ang);
  add(shingledSlab(pw + 0.3, 0.1, plen, M.shingles(), M.drift(), { pos: [doorX, deckY + 2.6 + 0.3, d / 2 + (pd + 0.35) / 2 - 0.05], slope: ang, seed: variant + 11 }));
  add(box(pw, 0.14, 0.14, M.drift(), { pos: [doorX, deckY + 2.58, d / 2 + pd - 0.1] }));

  // Brick chimney through the back slope of the roof, just inside the back wall, and two rusted tin patches.
  const [cx, cz] = houseOpenings(variant).chimney;
  const roofAt = (z) => wall + rise * (1 - Math.abs(z) / (d / 2)) + 0.26;    // the shingles' top over z
  const cTop = roofAt(cz + 0.3) + 1.0, cBot = wall - 0.1;
  add(box(0.6, cTop - cBot, 0.6, M.brick(), { tile: 1.6, pos: [cx, (cTop + cBot) / 2, cz] }));
  add(box(0.72, 0.12, 0.72, M.slab(), { pos: [cx, cTop + 0.06, cz] }));
  const slope = Math.atan2(rise, d / 2);
  for (const [x, t] of [[2.2, 0.45], [-0.8, 0.75]]) {
    const z = t * d / 2, y = wall + rise - t * rise;
    add(box(1.0, 0.04, 1.3, M.tin(), { tile: 1.7, pos: [variant % 2 ? -x : x, y + 0.26, z], rot: [slope, 0, 0] }));
  }
  g.add(wallGrime(w, d, { seed: variant + 3 }));   // dirt splashed up the bottom of the walls, moss on the back
  return g;
}

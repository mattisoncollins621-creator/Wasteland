// Shared pieces for a building's inside (phase 1, step 1). Every inside is built in the building's own frame, the
// same as its outside (front = +z, door on the front wall), from the same numbers: its width, depth and wall height
// come from the outside's constants and its windows and door from the outside's openings list, so the two can't
// drift apart (the "interiors match exteriors" rule, D-051). The pub was built before this and keeps its own code.
import * as THREE from 'three';
import { box, panel } from '../models/kit.js';
import { M } from '../models/materials.js';
import { makeDoor, makeRailing } from '../models/door.js';

/** A point in an object's own frame (front = +z), in the world. */
export const toWorld = ([x, z], [px, pz], rot) => [px + x * Math.cos(rot) + z * Math.sin(rot), pz - x * Math.sin(rot) + z * Math.cos(rot)];

/** Where something on a wall sits seen from inside: the mirror of kit.onWall (same side names and u), facing in. */
export function inWall(obj, side, u, y, W, D, inset = 0.02) {
  if (side === 'front') { obj.position.set(u, y, D / 2 - inset); obj.rotation.y = Math.PI; }
  if (side === 'back') { obj.position.set(-u, y, -D / 2 + inset); obj.rotation.y = 0; }
  if (side === 'right') { obj.position.set(W / 2 - inset, y, -u); obj.rotation.y = -Math.PI / 2; }
  if (side === 'left') { obj.position.set(-W / 2 + inset, y, u); obj.rotation.y = Math.PI / 2; }
  return obj;
}

/**
 * The room: floor, four walls, a ceiling, sage wainscoting with a rail and corner posts on every floor.
 * floors: the height of each storey (one entry for a single room). Returns helpers bound to this area.
 */
export function shell(a, { W, D, floors, wall = M.siding(), upper = null, ceiling = M.boards(), floor = M.floorBoards() }) {
  const solid = (size, pos, mat, { tile = 2.4, swap = false, nav = true } = {}) => {
    a.box(size, pos, { visible: false, nav });
    a.place(box(...size, mat, { tile, swap }), pos, { collider: 'none' });
  };
  const look = (obj, pos, rotY = 0) => a.place(obj, pos, { rotY, collider: 'none' });
  const total = floors.reduce((s, h) => s + h, 0);
  solid([W, 0.4, D], [0, -0.2, 0], floor);
  solid([W + 0.4, total, 0.2], [0, total / 2, -D / 2 - 0.1], wall, { swap: true });
  solid([W + 0.4, total, 0.2], [0, total / 2, D / 2 + 0.1], wall, { swap: true });
  solid([0.2, total, D], [-W / 2 - 0.1, total / 2, 0], wall, { swap: true });
  solid([0.2, total, D], [W / 2 + 0.1, total / 2, 0], wall, { swap: true });
  solid([W, 0.2, D], [0, total + 0.1, 0], ceiling, { nav: false });
  let y0 = 0;
  for (const [k, h] of floors.entries()) {
    for (const [w, d, x, z] of [[W, 0.03, 0, -D / 2 + 0.015], [W, 0.03, 0, D / 2 - 0.015], [0.03, D, -W / 2 + 0.015, 0], [0.03, D, W / 2 - 0.015, 0]]) {
      look(box(w, 1.0, d, M.sage(), { tile: 1.6, swap: true }), [x, y0 + 0.5, z]);
      look(box(w + (w > d ? 0 : 0.04), 0.06, d + (d > w ? 0 : 0.04), M.drift()), [x, y0 + 1.02, z]);
    }
    // Upstairs can have its own wall covering above the wainscot (a thin layer, so the floor below keeps its walls).
    if (k > 0 && upper) {
      for (const [w, d, x, z] of [[W, 0.01, 0, -D / 2 + 0.006], [W, 0.01, 0, D / 2 - 0.006], [0.01, D, -W / 2 + 0.006, 0], [0.01, D, W / 2 - 0.006, 0]]) {
        look(box(w, h - 1.05, d, upper), [x, y0 + 1.05 + (h - 1.05) / 2, z]);
      }
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) look(box(0.16, h, 0.16, M.drift()), [sx * (W / 2 - 0.08), y0 + h / 2, sz * (D / 2 - 0.08)]);
    y0 += h;
  }
  return { solid, look, total };
}

/** A window seen from inside: frame, the same four-pane picture as outside (or the shop glass), and a sill. */
export function window(a, { side, u, y, w = 1.05, h = 1.4, glass = 'four' }, W, D) {
  const o = new THREE.Group();
  o.add(box(w, h, 0.04, M.sage(), { tile: 1.6 }));
  const pane = glass === 'shop' ? box(w - 0.2, h - 0.2, 0.02, M.shopGlass()) : panel(w - 0.17, h - 0.17, M.window4(), 0.04);
  pane.position.z = 0.025; o.add(pane);
  o.add(box(w + 0.15, 0.06, 0.14, M.drift(), { pos: [0, -h / 2 - 0.03, 0.06] }));
  a.place(inWall(o, side, u, y, W, D, 0.06), [0, 0, 0], { collider: 'none' });   // in front of the wainscot rail (they flickered)
}

/** The front door seen from inside, and the trigger that leads back out to `spawn` in the town. */
export function frontDoor(a, { x, w = 0.95, h = 2.15, label, spawn, D, y = 0 }) {
  a.place(makeDoor(w, h, { braced: true }), [x, y, D / 2 - 0.06], { rotY: Math.PI, collider: 'none' });
  a.doors.push({ pos: new THREE.Vector3(x, y, D / 2 - 0.6), radius: 1.4, to: 'town', label, spawn });
}

/**
 * A straight staircase along a wall, from the floor up to the next storey, the upper floor around its opening, and
 * railings round the opening. x0..x1: the stair's width; zFoot: where the bottom step starts; it climbs towards -z.
 */
export function stairs(a, { x0, x1, zFoot, H, W, D, steps = 16 }, { solid, look }) {
  const rise = H / steps, run = Math.min(0.3, (zFoot + D / 2 - 1.1) / steps);
  for (let i = 0; i < steps; i++) {
    const top = rise * (i + 1);
    solid([x1 - x0, top, run], [(x0 + x1) / 2, top / 2, zFoot - run / 2 - i * run], M.woodTop(), { tile: 1.2 });
  }
  const zTop = zFoot - steps * run;                          // the opening runs from the top step to the foot
  const inner = x0 > 0 ? x0 : x1;                            // the stair's side away from the wall
  // The upper floor: everything but the opening, as three slabs.
  const wallSide = x0 > 0 ? 1 : -1, restW = W - (x1 - x0), restX = -wallSide * (x1 - x0) / 2;
  solid([restW, 0.2, D], [restX, H - 0.1, 0], M.floorBoards());
  solid([x1 - x0, 0.2, zTop + D / 2], [(x0 + x1) / 2, H - 0.1, (-D / 2 + zTop) / 2], M.floorBoards());
  if (D / 2 - zFoot > 0.05) solid([x1 - x0, 0.2, D / 2 - zFoot], [(x0 + x1) / 2, H - 0.1, (zFoot + D / 2) / 2], M.floorBoards());
  // Railings: along the opening's open side and across its foot end.
  const len = zFoot - zTop;
  a.box([0.1, 1.0, len], [inner, H + 0.5, (zFoot + zTop) / 2], { visible: false, nav: true });
  a.box([x1 - x0, 1.0, 0.1], [(x0 + x1) / 2, H + 0.5, zFoot], { visible: false, nav: true });
  look(makeRailing(len), [inner, H, (zFoot + zTop) / 2], Math.PI / 2);
  look(makeRailing(x1 - x0), [(x0 + x1) / 2, H, zFoot]);
  return { zTop };
}

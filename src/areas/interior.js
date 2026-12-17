// Shared pieces for a building's inside (phase 1, step 1). Every inside is built in the building's own frame, the
// same as its outside (front = +z, door on the front wall), from the same numbers: its width, depth and wall height
// come from the outside's constants and its windows and door from the outside's openings list, so the two can't
// drift apart (the "interiors match exteriors" rule, D-051). The pub was built before this and keeps its own code.
import * as THREE from 'three';
import { box, panel } from '../models/kit.js';
import { M } from '../models/materials.js';
import { makeDoor, makeRailing } from '../models/door.js';
import { makeCeilingBulb, BULB_AT } from '../models/furniture.js';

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
  // Chairs, stools and benches: solid to the player, like anything you can't walk through (docs/RULES.md), but left
  // out of the navigation mesh, so the paths people take to their seats are what they were.
  const seat = (obj, pos, rotY = 0) => a.place(obj, pos, { rotY, collider: 'bounds', nav: false, touch: true });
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
  return { solid, look, seat, total };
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
  stairRail(a, look, { x: inner, zFoot, zTop, H, steps, toward: x0 > 0 ? 1 : -1 });
  return { zTop };
}

/** Electric light (D-058): how bright, how far, warm. Each place keeps to MAX_LIGHTS lights in all (the fire counts),
 *  because every light costs drawing time on every surface in the room. */
export const BULB = { color: 0xffc47c, intensity: 6.5, range: 7.5, decay: 1.7 };
export const MAX_LIGHTS = 4;
/** A bulb on a cord from the ceiling hook at [x, hookY, z], with its warm light and soft glow; the light is
 *  registered in a.lamps so it follows the plant's power (src/power.js). */
export function ceilingBulb(a, look, [x, hookY, z], drop, { intensity = BULB.intensity, range = BULB.range } = {}) {
  // The bulb, its glow and its light hang together on the cord and swing if something knocks them (src/swing.js).
  const hang = new THREE.Group(); hang.name = 'bulb_hang';
  hang.userData.swing = { axes: ['x', 'z'], length: drop, damping: 0.7, wind: 0, max: 0.8 };
  hang.add(makeCeilingBulb(drop));
  const y = -drop + BULB_AT;
  const halo = new THREE.Sprite(M.bulbHalo());
  halo.scale.setScalar(0.75); halo.position.set(0, y - 0.03, 0); halo.renderOrder = 3; hang.add(halo);
  const light = new THREE.PointLight(BULB.color, intensity, range, BULB.decay);
  light.position.set(0, y - 0.1, 0); hang.add(light);
  look(hang, [x, hookY, z]);
  a.lamps.push({ light, base: intensity });
  return light;
}

/** A handrail up the open side of a staircase (D-058, Matt: "should we add railings to the stairs?"): a sturdy post
 *  at the foot, posts on the treads, a handrail 0.9 m above the steps and a lower rail, and an invisible wall so
 *  nobody steps off the side. The stairs climb from zFoot (floor) to zTop (the upper floor, H) toward -z; x is the
 *  open edge, and `toward` is +1 or -1, the side of x the steps are on. */
export function stairRail(a, look, { x, zFoot, zTop, H, steps = 16, toward, open = 2 }) {
  const g = new THREE.Group(); g.name = 'stair_rail';
  const run = (zFoot - zTop) / steps, rise = H / steps, slope = Math.atan2(H, zFoot - zTop);
  // The rail starts `open` steps up, so you can step onto the bottom steps from the side as well as from the foot.
  const zStart = zFoot - open * run;
  const line = (z) => H * (zFoot - z) / (zFoot - zTop);                 // the steps' nosings
  const tread = (z) => rise * Math.min(steps, Math.floor((zFoot - z) / run) + 1);
  const px = x + toward * 0.09, RAIL = 0.9, wood = M.drift();
  const z0 = zStart - 0.05, z1 = zTop + 0.05, len = Math.hypot(z0 - z1, line(z1) - line(z0));
  for (const [h, w] of [[RAIL, 0.07], [0.32, 0.05]]) {
    const r = box(w, w, len, wood); r.position.set(px, (line(z0) + line(z1)) / 2 + h, (z0 + z1) / 2); r.rotation.x = slope; g.add(r);
  }
  // The newel post stands on the step where the rail starts, up to just above the rail.
  const nz = zStart - run / 2, ny = tread(nz), nh = line(nz) + RAIL + 0.12 - ny;
  const newel = box(0.13, nh, 0.13, wood); newel.position.set(px, ny + nh / 2, nz); g.add(newel);
  const cap = box(0.17, 0.05, 0.17, wood); cap.position.set(px, ny + nh + 0.025, nz); g.add(cap);
  const n = Math.max(2, Math.round((zStart - zTop) / 1.0));
  for (let i = 1; i < n; i++) {
    const z = zStart - (i / n) * (zStart - zTop) - run / 2, y0 = tread(z), y1 = line(z) + RAIL;
    const p = box(0.07, y1 - y0, 0.07, wood); p.position.set(px, (y0 + y1) / 2, z); g.add(p);
  }
  look(g, [0, 0, 0]);
  // nav: false, so the walking map keeps the full stair width (people already keep clear of the open edge).
  a.box([0.08, 1.0, len], [px, (line(z0) + line(z1)) / 2 + 0.5, (z0 + z1) / 2], { rotX: slope, visible: false, nav: false });
}

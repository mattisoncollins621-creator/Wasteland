// Things that make a home lived in (Matt, Dec 16): a cast-iron stove with its pipe, a kitchen dresser with a dry sink,
// a tin bathtub and an outhouse privy. Built in code from textures the game already has (the art hold, D-053, covers
// new pictures, shapes and textures, not new parts made from existing ones). The stove and the sink are places people
// cook and wash (spots in each home); the tub and the privy are set dressing for now.
import * as THREE from 'three';
import { box } from './kit.js';
import { M } from './materials.js';

const add = (g, m) => (g.add(m), m);
const cyl = (r, h, mat, seg = 10) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat);

/**
 * A cast-iron box stove on short legs, with a firebox door, a kettle on top and a pipe rising from the back to
 * `pipeTop` above the floor (the ceiling, or through it to the roof). Front faces +z. The pipe's centre is at
 * STOVE_PIPE (x, z) in the stove's frame, so a stove can be placed under a building's chimney.
 */
export const STOVE_PIPE = [0, -0.18];
/** The middle of the rim of the pot on it, in the stove's frame. */
export const STOVE_POT = [-0.17, 0.952, 0.05];
/** The middle of the rim of the dry sink's basin, in its frame. */
export const SINK_BASIN = [-0.29, 1.03, 0.02];
export function makeStove(pipeTop = 2.4) {
  const g = new THREE.Group(); g.name = 'stove';
  const iron = M.stoveIron(), w = 0.72, d = 0.52, h = 0.62, lift = 0.16;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, box(0.07, lift, 0.07, iron, { pos: [sx * (w / 2 - 0.06), lift / 2, sz * (d / 2 - 0.06)] }));
  add(g, box(w, h, d, iron, { tile: 0.8, pos: [0, lift + h / 2, 0] }));
  add(g, box(w + 0.08, 0.05, d + 0.08, iron, { tile: 0.8, pos: [0, lift + h + 0.025, 0] }));            // the cooktop
  add(g, box(w + 0.04, 0.04, 0.12, iron, { pos: [0, lift + 0.02, d / 2 + 0.05] }));                    // ash lip
  add(g, box(0.36, 0.3, 0.03, M.rust(), { pos: [0, lift + h * 0.45, d / 2 + 0.015] }));                // firebox door
  add(g, box(0.1, 0.03, 0.05, M.iron(), { pos: [0.12, lift + h * 0.45, d / 2 + 0.045] }));            // its handle
  for (const x of [-0.17, 0.17]) add(g, cyl(0.075, 0.012, M.rust(), 12)).position.set(x, lift + h + 0.056, 0.05);   // stove lids
  // A kettle on the front lid.
  const kettle = add(g, new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.09, 0], [0.1, 0.05], [0.08, 0.11], [0.03, 0.14], [0, 0.14]].map(([r, y]) => new THREE.Vector2(r, y)), 10), M.tinShine()));
  kettle.position.set(0.17, lift + h + 0.062, 0.05);
  add(g, cyl(0.012, 0.1, M.tinShine(), 6)).position.set(0.27, lift + h + 0.14, 0.05);
  // A pot on the other lid, with somebody's dinner in it: stirred from the front, its handle towards them (src/work.js, STOVE_POT).
  const pot = add(g, new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.085, 0], [0.1, 0.02], [0.102, 0.105], [0.108, 0.11], [0.094, 0.11], [0.092, 0.075], [0, 0.075]].map(([r, y]) => new THREE.Vector2(r, y)), 14), iron)); pot.position.set(STOVE_POT[0], lift + h + 0.062, STOVE_POT[2]);
  const grip = add(g, box(0.026, 0.018, 0.17, M.iron(), { pos: [STOVE_POT[0] - 0.105, STOVE_POT[1] - 0.012, STOVE_POT[2] + 0.17] })); grip.rotation.y = -0.45;
  // The pipe: up from the back of the top, a collar where it leaves the stove.
  const y0 = lift + h + 0.05, len = Math.max(0.3, pipeTop - y0);
  add(g, cyl(0.07, len, M.rust(), 10)).position.set(STOVE_PIPE[0], y0 + len / 2, STOVE_PIPE[1]);
  add(g, cyl(0.095, 0.08, iron, 10)).position.set(STOVE_PIPE[0], y0 + 0.04, STOVE_PIPE[1]);
  return g;
}

/** A kitchen dresser with a dry sink: a wooden cabinet with a sunk tin basin, a plate rack and shelf on a back board,
 *  and pots on hooks. 1.2 m wide, against a wall at -z, facing +z. */
export function makeDrySink() {
  const g = new THREE.Group(); g.name = 'dry_sink';
  const W = 1.2, D = 0.52, H = 0.86, wood = M.drift(), top = M.woodTop();
  add(g, box(W, H, D, wood, { tile: 1.2, swap: true, pos: [0, H / 2, 0] }));
  for (const x of [-0.3, 0.3]) add(g, box(0.5, 0.62, 0.025, M.driftDark(), { tile: 1.2, swap: true, pos: [x, 0.38, D / 2 + 0.012] }));   // doors
  for (const x of [-0.08, 0.08]) add(g, box(0.03, 0.08, 0.03, M.iron(), { pos: [x, 0.5, D / 2 + 0.035] }));                             // knobs
  // The worktop, a tin basin on its left half and the spout of a hand pump.
  add(g, box(W + 0.06, 0.04, D + 0.04, top, { tile: 1.2, pos: [0, H + 0.02, 0] }));
  const basin = add(g, new THREE.Mesh(new THREE.LatheGeometry([[0, 0.005], [0.18, 0.005], [0.21, 0.12], [0.23, 0.13], [0.2, 0.125], [0.17, 0.02], [0, 0.02]].map(([r, y]) => new THREE.Vector2(r, y)), 16), M.tinShine()));
  basin.scale.set(1.15, 1, 0.85); basin.position.set(-0.29, H + 0.04, 0.02);
  add(g, box(0.06, 0.25, 0.05, M.tinShine(), { pos: [-0.29, H + 0.17, -D / 2 + 0.06] }));                                  // pump spout
  // Back board with a plate rack and a shelf; pots and a ladle hang below the shelf.
  add(g, box(W, 0.8, 0.03, wood, { tile: 1.2, swap: true, pos: [0, H + 0.45, -D / 2 + 0.015] }));
  add(g, box(W, 0.03, 0.2, top, { pos: [0, H + 0.82, -D / 2 + 0.11] }));
  for (let i = 0; i < 5; i++) {
    const p = add(g, cyl(0.1, 0.015, M.pewter(), 12)); p.rotation.x = Math.PI / 2 - 0.25; p.position.set(-0.42 + i * 0.1, H + 0.94, -D / 2 + 0.12);
  }
  for (const [x, r] of [[0.12, 0.08], [0.3, 0.1], [0.47, 0.07]]) {
    add(g, box(0.01, 0.08, 0.01, M.stoveIron(), { pos: [x, H + 0.76, -D / 2 + 0.08] }));
    add(g, cyl(r, r * 1.1, M.stoveIron(), 10)).position.set(x, H + 0.7 - r * 0.55, -D / 2 + 0.03 + r);
  }
  return g;
}

/** A tin bathtub: an oval tub on the floor with a bucket beside it. About 1.3 x 0.7 m, long side along x. */
export function makeTinTub() {
  const g = new THREE.Group(); g.name = 'tin_tub';
  const pts = [[0, 0.02], [0.3, 0.02], [0.33, 0.06], [0.36, 0.45], [0.39, 0.48], [0.37, 0.49], [0.34, 0.46], [0.31, 0.08], [0, 0.08]];
  const tub = add(g, new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), 20), M.tinShine()));
  tub.scale.set(1.75, 1, 0.95);
  const bucket = add(g, new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.15, 0.3], [0.14, 0.31], [0.11, 0.02], [0, 0.02]].map(([r, y]) => new THREE.Vector2(r, y)), 12), M.tinShine()));
  bucket.position.set(0.85, 0, 0.25);
  return g;
}

/** An outhouse: plank walls on a sill, a sloping tin roof, a door with a crescent moon. 1.2 x 1.3 m, front +z. */
export function makePrivy() {
  const g = new THREE.Group(); g.name = 'privy';
  const W = 1.2, D = 1.3, H = 2.2, wood = M.boards(), front = H + 0.15;
  add(g, box(W + 0.1, 0.12, D + 0.1, M.driftDark(), { pos: [0, 0.06, 0] }));
  // Walls: the back and sides, and the front around its door.
  add(g, box(W, H - 0.12, 0.05, wood, { tile: 1.6, swap: true, pos: [0, 0.12 + (H - 0.12) / 2, -D / 2 + 0.025] }));
  for (const s of [-1, 1]) {
    // The sides slope with the roof (taller at the front), seen from both sides (the door stands ajar).
    const x = s * (W / 2 - 0.025), y0 = 0.12, A = [x, y0, -D / 2], B = [x, y0, D / 2], C = [x, front, D / 2], E = [x, H, -D / 2];
    const tri = (p, q, r) => [...p, ...q, ...r];
    const pos = [...tri(A, B, C), ...tri(A, C, E), ...tri(A, C, B), ...tri(A, E, C)];
    const uv = (p) => [(p[2] + D / 2) / 1.6, (p[1] - y0) / 1.6];
    const side = new THREE.BufferGeometry();
    side.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    side.setAttribute('uv', new THREE.Float32BufferAttribute([A, B, C, A, C, E, A, C, B, A, E, C].flatMap(uv), 2));
    side.computeVertexNormals();
    add(g, new THREE.Mesh(side, wood));
    add(g, box(0.05, front - 0.12, 0.05, M.drift(), { pos: [s * (W / 2 - 0.025), 0.12 + (front - 0.12) / 2, D / 2 - 0.025] }));   // corner posts
  }
  const dw = 0.72;
  for (const s of [-1, 1]) add(g, box((W - dw) / 2 - 0.05, front - 0.12, 0.05, wood, { tile: 1.6, swap: true, pos: [s * (dw / 2 + (W - dw) / 4), 0.12 + (front - 0.12) / 2, D / 2 - 0.025] }));
  add(g, box(dw, front - 2.05, 0.05, wood, { tile: 1.6, pos: [0, 2.05 + (front - 2.05) / 2, D / 2 - 0.025] }));
  // The door, slightly open, its battens and the moon (a dark disc half hidden by a door-coloured one).
  const door = new THREE.Group(); door.position.set(-dw / 2, 0.14, D / 2 + 0.01); door.rotation.y = -0.22; g.add(door);
  add(door, box(dw, 1.88, 0.04, M.drift(), { tile: 1.6, swap: true, pos: [dw / 2, 0.94, 0] }));
  for (const y of [0.35, 1.5]) add(door, box(dw - 0.08, 0.1, 0.03, M.driftDark(), { pos: [dw / 2, y, 0.035] }));
  add(door, cyl(0.09, 0.012, M.soot(), 14)).rotation.x = Math.PI / 2; door.children.at(-1).position.set(dw / 2, 1.68, 0.027);
  add(door, cyl(0.08, 0.012, M.drift(), 14)).rotation.x = Math.PI / 2; door.children.at(-1).position.set(dw / 2 + 0.05, 1.7, 0.033);
  // The roof: one tin sheet sloping to the back, overhanging all round.
  const slope = Math.atan2(front - H, D);
  add(g, box(W + 0.3, 0.04, Math.hypot(D, front - H) + 0.3, M.tin(), { tile: 1.6, pos: [0, (front + H) / 2 + 0.03, 0], rot: [slope, 0, 0] }));
  return g;
}

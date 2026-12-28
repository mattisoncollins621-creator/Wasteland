// Street furniture from Matt's Gemini picture (art/props/street_furniture.jpg), built in code: an iron lamp post, a
// wooden post with a hanging lantern, a picket fence, a plank fence with a gate, a signpost and a rain barrel.
// Origins at the bottom middle; fences run along x and face +z.
import * as THREE from 'three';
import { box, rod } from './kit.js';
import { M } from './materials.js';
import { makeBarrel } from './furniture.js';

const add = (g, m) => { g.add(m); return m; };
const at = (m, x, y, z) => { m.position.set(x, y, z); return m; };
let seed = 7;
const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

/** Pale lantern glass by day; the dusk test swaps in a lit material. */
function lanternHead(w, h, metal, pane = true) {
  const g = new THREE.Group();
  add(g, at(rod(w * 0.42, w * 0.6, 0.06, metal, 4), 0, 0.03, 0)).rotation.y = Math.PI / 4;
  // (Its glass by itself, named, so that this one lamp can go out or be broken: src/lamps.js, D-151.)
  if (pane) { const p = add(g, new THREE.Group()); add(p, box(w, h, w, M.paneGlass(), { pos: [0, 0.06 + h / 2, 0] })); p.children[0].name = 'lamp_pane'; }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(g, box(0.025, h, 0.025, metal, { pos: [sx * w / 2, 0.06 + h / 2, sz * w / 2] }));
  const roof = add(g, at(new THREE.Mesh(new THREE.ConeGeometry(w * 0.85, h * 0.45, 4), metal), 0, 0.06 + h + h * 0.22, 0)); roof.rotation.y = Math.PI / 4;
  add(g, at(new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.12, 6), metal), 0, 0.06 + h + h * 0.45 + 0.05, 0));
  g.userData.glass = true;
  return g;
}

/** The size of an iron lamp post's glass, and its middle's height: the town draws all of theirs together (src/lamps.js). */
export const POST_PANE = { w: 0.26, h: 0.36, y: 2.92 + 0.06 + 0.18 };
/** Cast-iron street lamp, 3.2 m: octagonal foot, fluted column with collars, a four-sided lantern on top. pane: false leaves its glass out. */
export function makeLampPost({ pane = true } = {}) {
  const g = new THREE.Group(); g.name = 'lamp_post';
  const s = M.steel();
  add(g, at(rod(0.2, 0.25, 0.14, s, 8), 0, 0.07, 0));
  add(g, at(rod(0.13, 0.19, 0.34, s, 8), 0, 0.31, 0));
  add(g, at(rod(0.1, 0.12, 0.06, s, 10), 0, 0.51, 0));
  add(g, at(rod(0.065, 0.09, 1.0, s, 10), 0, 1.04, 0));
  add(g, at(rod(0.085, 0.085, 0.07, s, 10), 0, 1.57, 0));
  add(g, at(rod(0.055, 0.065, 1.2, s, 10), 0, 2.2, 0));
  for (const y of [2.0, 2.78]) add(g, at(rod(0.075, 0.075, 0.05, s, 10), 0, y, 0));
  add(g, at(rod(0.1, 0.06, 0.12, s, 10), 0, 2.86, 0));
  add(g, at(lanternHead(POST_PANE.w, POST_PANE.h, s, pane), 0, 2.92, 0));
  return g;
}

/** A square wooden post with an arm and brace, iron bands, and a lantern hanging on a short chain: 3 m. */
export function makeLanternPost() {
  const g = new THREE.Group(); g.name = 'lantern_post';
  const w = M.drift(), r = M.rust();
  add(g, box(0.18, 3.0, 0.18, w, { pos: [0, 1.5, 0] }));
  add(g, box(1.15, 0.15, 0.15, w, { pos: [0.42, 2.72, 0] }));                                           // arm
  add(g, box(0.1, 0.78, 0.1, w, { pos: [0.31, 2.33, 0], rot: [0, 0, -0.66] }));                          // brace, post to arm
  for (const y of [1.1, 2.05]) add(g, box(0.2, 0.06, 0.2, r, { pos: [0, y, 0] }));                      // iron bands
  add(g, box(0.17, 0.17, 0.17, r, { pos: [0.85, 2.72, 0] }));
  // The chain, handle and lantern hang from the arm and swing on it (src/swing.js), hinge at the chain's top.
  const hang = add(g, new THREE.Group()); hang.name = 'lantern_hang'; hang.position.set(0.85, 2.64, 0);
  hang.userData.swing = { axes: ['x', 'z'], length: 0.55, damping: 1.0, wind: 0.35, max: 0.6 };
  for (let i = 0; i < 4; i++) {                                                                         // chain
    const l = add(hang, at(new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 4, 8), r), 0, -0.04 - i * 0.07, 0));
    l.rotation.y = i % 2 ? Math.PI / 2 : 0;
  }
  const lamp = add(hang, lanternHead(0.16, 0.24, r)); lamp.position.set(0, 2.06 - 2.64, 0);
  add(hang, at(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.008, 4, 10, Math.PI), r), 0, 2.44 - 2.64, 0));   // handle
  return g;
}

/** Whitewashed picket fence len long, 0.95 m: pointed pickets on two rails, a post at each end. */
export function makePicketFence(len) {
  const g = new THREE.Group(); g.name = 'picket_fence';
  for (const x of [-len / 2 + 0.05, len / 2 - 0.05]) add(g, box(0.1, 1.0, 0.1, M.drift(), { pos: [x, 0.5, -0.04] }));
  for (const y of [0.28, 0.72]) add(g, box(len, 0.08, 0.04, M.drift(), { pos: [0, y, -0.04] }));
  const n = Math.floor((len - 0.2) / 0.18);
  for (let i = 0; i < n; i++) {
    const x = -len / 2 + 0.17 + i * ((len - 0.34) / Math.max(1, n - 1)), h = 0.82 + rnd() * 0.08, tilt = (rnd() - 0.5) * 0.04;
    const p = new THREE.Group();
    add(p, box(0.11, h, 0.025, M.bleached(), { pos: [0, h / 2, 0] }));
    add(p, box(0.0778, 0.0778, 0.022, M.bleached(), { pos: [0, h, 0], rot: [0, 0, Math.PI / 4] }));    // the point
    p.position.set(x, 0, 0); p.rotation.z = tilt; g.add(p);
  }
  return g;
}

/** Rough plank fence len long, 1.4 m, of mismatched salvaged boards (some still sage), with a gate at +x. */
export function makePlankFence(len, gate = true) {
  const g = new THREE.Group(); g.name = 'plank_fence';
  const gw = gate ? 1.1 : 0, body = len - gw - (gate ? 0.16 : 0);
  const posts = [-len / 2 + 0.08, -len / 2 + body / 2, -len / 2 + body - 0.08];
  if (gate) posts.push(len / 2 - gw - 0.08, len / 2 - 0.08);
  for (const x of posts) add(g, box(0.15, 1.55, 0.15, M.drift(), { pos: [x, 0.775, -0.07] }));   // front face inside the planks (D-052)
  for (const y of [0.35, 1.08]) add(g, box(body, 0.1, 0.05, M.drift(), { pos: [-len / 2 + body / 2, y, -0.06] }));
  const planks = (x0, x1, z) => {
    for (let x = x0; x < x1 - 0.06;) {
      const w = 0.12 + rnd() * 0.05, h = 1.25 + rnd() * 0.15, k = rnd();
      const mat = k < 0.18 ? M.greenPaint() : k < 0.28 ? M.greenPaintDark() : k < 0.55 ? M.bleached() : M.drift();
      add(g, box(Math.min(w, x1 - x), h, 0.03, mat, { pos: [x + Math.min(w, x1 - x) / 2, h / 2 + 0.03, z], rot: [0, 0, (rnd() - 0.5) * 0.04] }));
      x += w + 0.012;
    }
  };
  planks(-len / 2 + 0.02, -len / 2 + body, 0);
  if (gate) {
    const gx0 = len / 2 - gw - 0.01, gx1 = len / 2 - 0.15;
    planks(gx0 + 0.02, gx1, 0.0);
    for (const y of [0.32, 1.02]) add(g, box(gx1 - gx0 - 0.04, 0.12, 0.035, M.drift(), { pos: [(gx0 + gx1) / 2, y, 0.032] }));
    for (const y of [0.32, 1.02]) add(g, box(0.4, 0.045, 0.012, M.rust(), { pos: [gx1 - 0.2, y, 0.056] }));
    add(g, box(0.16, 0.05, 0.03, M.rust(), { pos: [gx0 + 0.1, 0.72, 0.055] }));                         // latch
  }
  return g;
}

/** Wooden signpost, 2.5 m, two blank arrow boards (names get painted on in code), an iron foot. */
export function makeSignpost() {
  const g = new THREE.Group(); g.name = 'signpost';
  add(g, box(0.13, 2.5, 0.13, M.drift(), { pos: [0, 1.25, 0] }));
  add(g, box(0.19, 0.38, 0.19, M.iron(), { pos: [0, 0.19, 0] }));
  // (The boards are over head height: the lower one's bottom edge is at 1.87 m. Solid rule, D-066: the player's body
  // is 1.8 m tall and would have walked through a board at 1.72.)
  for (const [y, dir, yaw] of [[2.27, 1, 0.12], [1.97, -1, -0.2]]) {
    const b = new THREE.Group();
    add(b, box(0.8, 0.2, 0.04, M.bleached(), { pos: [dir * 0.38, 0, 0] }));
    add(b, box(0.1414, 0.1414, 0.036, M.bleached(), { pos: [dir * 0.78, 0, 0], rot: [0, 0, Math.PI / 4] }));
    for (const x of [0.12, 0.55]) add(b, box(0.025, 0.025, 0.01, M.iron(), { pos: [dir * x, 0, 0.025] }));
    b.position.set(0, y, 0.09); b.rotation.y = yaw; g.add(b);
  }
  return g;
}

/** Rain barrel with a tap, 0.84 m. */
export function makeRainBarrel() {
  const g = makeBarrel(); g.name = 'rain_barrel';
  add(g, at(rod(0.02, 0.02, 0.1, M.rust(), 6), 0, 0.2, 0.32)).rotation.x = Math.PI / 2;
  add(g, at(rod(0.015, 0.015, 0.08, M.rust(), 6), 0, 0.16, 0.36));
  return g;
}

/** An iron ladder fixed to a quay wall, `h` metres from its top down into the water: rails and rungs, standing 0.12 m
 *  off the wall. Origin at the top, against the wall; it faces +z. */
export function makeLadder(h = 2.6) {
  const g = new THREE.Group(); g.name = 'ladder';
  const r = M.rust();
  for (const s of [-1, 1]) {
    add(g, box(0.05, h + 0.45, 0.05, r, { pos: [s * 0.24, -h / 2 + 0.22, 0.12] }));                       // rails, up over the edge
    add(g, box(0.05, 0.05, 0.16, r, { pos: [s * 0.24, 0.45, 0.06] }));                                    // handholds bent back to the top
    for (const y of [-0.6, -h + 0.3]) add(g, box(0.05, 0.05, 0.12, r, { pos: [s * 0.24, y, 0.06] }));    // brackets into the wall
  }
  for (let y = -0.15; y > -h; y -= 0.3) add(g, box(0.5, 0.035, 0.035, r, { pos: [0, y, 0.12] }));        // rungs
  return g;
}

/** One loose board among others, `long` by `wide` (m), its top at its own height 0: paler than the rest, a nail gone, with the gap it lies in (D-151). It rocks: src/hush.js. */
export function looseBoard(long, wide) {
  const g = new THREE.Group(); g.name = 'loose_board';
  const gap = add(g, box(long + 0.03, 0.004, wide + 0.05, M.driftDark(), { pos: [0, 0.003, 0] })); gap.castShadow = false;
  add(g, box(long, 0.026, wide, M.drift(), { pos: [0, 0.005, 0] }));
  for (const [x, z] of [[-long / 2 + 0.07, -wide * 0.27], [-long / 2 + 0.07, wide * 0.27], [long / 2 - 0.07, wide * 0.27]]) add(g, box(0.014, 0.004, 0.014, M.iron(), { pos: [x, 0.02, z] }));
  return g;
}

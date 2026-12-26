// The workbench on the quay, where a worn weapon is made good for nothing (phase 4, build B, D-141; Matt, Dec 25: "A kit, a work bench, or a person who
// specializes"), and the mending kit that does part of it anywhere. Built in code from the game's own boards and iron. Whoever works at it stands on its +z side.
import * as THREE from 'three';
import { bake, box } from './kit.js';
import { M } from './materials.js';

/** w, d: its top; top: how high that is; work: where a thing being mended lies [x, y, z]; stand: metres from its middle to where you stand. */
export const WORKBENCH = { w: 1.6, d: 0.62, top: 0.88, work: [0.12, 0.88, 0.08], stand: 0.72 };
const at = (g, m, x, y, z, rx = 0, ry = 0, rz = 0) => { m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; g.add(m); return m; };
const cyl = (r, h, mat, seg = 8, r2 = r) => new THREE.Mesh(new THREE.CylinderGeometry(r, r2, h, seg), mat);

export function makeWorkbench() {
  const g = new THREE.Group(), B = WORKBENCH; g.name = 'workbench';
  // The top: three boards, one a little proud; a rail under it, four legs, a shelf.
  [[-0.205, 0.2], [0, 0.205], [0.206, 0.2]].forEach(([z, d], i) => g.add(box(B.w + (i - 1) * 0.02, 0.055, d - 0.006, M.woodTop(), { tile: 1.1, pos: [(i - 1) * 0.008, B.top - 0.0275 - (i === 0 ? 0.004 : 0), z] })));
  for (const z of [-0.24, 0.24]) g.add(box(B.w - 0.22, 0.09, 0.03, M.drift(), { pos: [0, B.top - 0.1, z] }));
  for (const x of [-1, 1]) for (const z of [-1, 1]) g.add(box(0.085, B.top - 0.055, 0.085, M.drift(), { pos: [x * (B.w / 2 - 0.12), (B.top - 0.055) / 2, z * 0.22] }));
  g.add(box(B.w - 0.2, 0.03, 0.44, M.driftDark(), { pos: [0, 0.24, 0] }));
  // The vise at its left front: a fixed jaw, a loose one, the screw and its bar.
  const v = new THREE.Group(); v.position.set(-0.56, B.top, 0.2); g.add(v);
  v.add(box(0.12, 0.035, 0.16, M.stoveIron(), { pos: [0, 0.0175, 0] }), box(0.13, 0.12, 0.045, M.stoveIron(), { pos: [0, 0.095, 0.01] }), box(0.13, 0.09, 0.035, M.stoveIron(), { pos: [0, 0.11, 0.085] }), box(0.14, 0.02, 0.012, M.pewter(), { pos: [0, 0.148, 0.036] }), box(0.14, 0.02, 0.012, M.pewter(), { pos: [0, 0.148, 0.064] }));
  at(v, cyl(0.014, 0.2, M.pewter()), 0, 0.07, 0.15, Math.PI / 2); at(v, cyl(0.007, 0.19, M.pewter(), 6), 0, 0.07, 0.235, 0, 0, 1.2);
  // Along the back: a hammer, a file, a stone in its box, a tin of oil and a jar of nails.
  const T = B.top;
  at(g, cyl(0.0125, 0.27, M.barrelWood(), 7, 0.0145), -0.2, T + 0.0145, -0.17, 0, 0.25, Math.PI / 2); at(g, box(0.034, 0.034, 0.1, M.stoveIron()), -0.075, T + 0.0175, -0.2, 0, 0.25, 0);
  at(g, box(0.2, 0.007, 0.024, M.pewter()), 0.24, T + 0.0045, -0.2, 0, -0.12, 0); at(g, cyl(0.013, 0.09, M.barrelWood(), 7), 0.375, T + 0.014, -0.216, 0, -0.12, Math.PI / 2);
  at(g, box(0.22, 0.022, 0.08, M.barrelWood()), 0.52, T + 0.011, 0.02, 0, 0.2, 0); at(g, box(0.19, 0.024, 0.055, M.rock()), 0.52, T + 0.031, 0.02, 0, 0.2, 0);
  at(g, cyl(0.045, 0.12, M.greenPaint(), 10), 0.66, T + 0.06, -0.19); at(g, cyl(0.006, 0.09, M.pewter(), 6, 0.02), 0.66, T + 0.16, -0.19, 0, 0, 0.0);
  at(g, cyl(0.04, 0.085, M.glassGreen(), 10), -0.36, T + 0.0425, -0.21); at(g, cyl(0.036, 0.045, M.rust(), 9), -0.36, T + 0.024, -0.21);
  // On the shelf: a rag, two offcuts and a box.
  at(g, box(0.34, 0.2, 0.3, M.barrelWood(), { tile: 0.6 }), -0.42, 0.355, 0, 0, 0.12, 0); at(g, box(0.5, 0.05, 0.07, M.bleached()), 0.3, 0.28, 0.08, 0, 0.1, 0); at(g, box(0.4, 0.04, 0.09, M.bleached()), 0.34, 0.275, -0.1, 0, -0.16, 0); at(g, box(0.2, 0.03, 0.16, M.linen()), 0.32, 0.32, 0.07, 0, 0.4, 0.05);
  return g;
}

/** A mending kit: a canvas roll tied with cord, its stone and a hank of twine under the ties. { mesh, half } as a loose thing. */
export function makeMendingKit() {
  const g = new THREE.Group(); g.name = 'mending_kit'; const r = 0.042;
  at(g, cyl(r, 0.2, M.linen(), 11), 0, 0, 0, 0, 0, Math.PI / 2); for (const x of [-0.055, 0.055]) at(g, new THREE.Mesh(new THREE.TorusGeometry(r + 0.002, 0.0042, 5, 14), M.barrelWood()), x, 0, 0, 0, Math.PI / 2, 0);
  at(g, box(0.15, 0.018, 0.034, M.rock()), 0, r + 0.007, 0.004, 0.08, 0, 0); at(g, new THREE.Mesh(new THREE.TorusGeometry(0.018, 0.007, 6, 10), M.bowlWood()), 0.082, r * 0.75, 0.03, 0.9, 0.5, 0);
  g.userData.hold = { at: [0, 0, 0], palm: [0, 1, 0], fingers: [0, 0, -1], tube: r, pose: 'round', off: 0, along: 0.095, turn: 0.2, lift: 0.02 };
  return { mesh: g, half: [0.1, r, r] };
}

/** What a weapon is mended with: a whetstone, and a folded rag. */
export function mendingTools() {
  const stone = box(0.036, 0.016, 0.105, M.rock()), rag = new THREE.Group(), a = box(0.062, 0.016, 0.085, M.linen()), b = box(0.03, 0.012, 0.06, M.linen()); a.rotation.y = 0.15; b.position.set(0.026, 0.006, 0.02); b.rotation.set(0.12, 0.5, 0.25); rag.add(a, b);
  for (const o of [stone, a, b]) { o.castShadow = true; o.frustumCulled = false; } return { stone, rag };
}

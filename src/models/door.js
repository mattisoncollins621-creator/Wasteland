// Doors and railings shared by every building: textured wood frames, painted plank leaves, iron fittings.
import * as THREE from 'three';
import { box } from './kit.js';
import { M } from './materials.js';
import { makeLockPlate, LOCK_FACE } from './locks.js';

/** Where the middle of a plank door's keyhole is, in the door's own space (D-158): `w` how wide its leaf is. */
export const doorLock = (w = 1.0) => [w / 2 - 0.13, 0.85, 0.025 + LOCK_FACE];

/**
 * A plank door in its frame, origin at the bottom middle, the face the player sees at +z.
 * braced: the inside of a ledged-and-braced door (two cross battens and a diagonal), as seen from inside a room.
 */
export function makeDoor(w = 1.0, h = 2.2, { braced = false, frame = M.drift() } = {}) {
  const g = new THREE.Group(); g.name = 'door';
  const add = (m) => { g.add(m); return m; };
  const jamb = 0.12, depth = 0.1;
  for (const s of [-1, 1]) add(box(jamb, h + jamb, depth, frame, { pos: [s * (w / 2 + jamb / 2), (h + jamb) / 2, 0.02] }));
  add(box(w + jamb * 2 + 0.08, jamb, depth + 0.02, frame, { pos: [0, h + jamb / 2, 0.03] }));          // head
  add(box(w + jamb * 2, 0.03, depth + 0.06, frame, { pos: [0, 0.015, 0.03] }));                         // sill
  add(box(w, h, 0.05, M.greenPaint(), { pos: [0, h / 2, 0.0] }));                                       // planked leaf
  if (braced) {
    for (const y of [0.32, h - 0.38]) add(box(w - 0.08, 0.14, 0.035, M.greenPaintDark(), { pos: [0, y, 0.042] }));
    const dy = h - 0.7, dx = w - 0.2, len = Math.hypot(dx, dy);
    add(box(0.12, len, 0.03, M.greenPaintDark(), { pos: [0, 0.32 + dy / 2, 0.04], rot: [0, 0, Math.atan2(dx, dy)] }));
  }
  // Iron strap hinges on the hinge side (-x), a latch plate and a ring pull on the other.
  for (const y of [0.32, h - 0.38]) {
    add(box(0.42, 0.045, 0.012, M.iron(), { pos: [-w / 2 + 0.21, y, braced ? 0.065 : 0.032] }));
    add(box(0.05, 0.09, 0.03, M.iron(), { pos: [-w / 2 - 0.01, y, 0.03] }));
  }
  const z = braced ? 0.06 : 0.032;
  add(box(0.09, 0.16, 0.01, M.iron(), { pos: [w / 2 - 0.13, 1.05, z] }));
  const ring = add(new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.009, 4, 10), M.iron()));
  ring.position.set(w / 2 - 0.13, 0.99, z + 0.012);
  const lock = add(makeLockPlate()), [lx, ly] = doorLock(w); lock.position.set(lx, ly, braced ? 0.054 : 0.025); if (braced) add(box(0.1, 0.13, 0.03, M.greenPaintDark(), { pos: [lx, ly, 0.04] }));      // (inside, on a block of its own: D-158)
  return g;
}

/**
 * A wooden railing len long along x, origin at the bottom middle: posts, a handrail, a bottom rail and painted
 * balusters. Only looks; the caller adds an invisible box to stop people walking through it.
 */
export function makeRailing(len, h = 1.0) {
  const g = new THREE.Group(); g.name = 'railing';
  const add = (m) => { g.add(m); return m; };
  const posts = Math.max(2, Math.round(len / 1.5) + 1);
  for (let i = 0; i < posts; i++) {
    const x = -len / 2 + 0.05 + (i / (posts - 1)) * (len - 0.1);
    add(box(0.1, h + 0.06, 0.1, M.drift(), { pos: [x, (h + 0.06) / 2, 0] }));
    add(box(0.13, 0.05, 0.13, M.drift(), { pos: [x, h + 0.085, 0] }));                                // post cap
  }
  add(box(len, 0.06, 0.09, M.drift(), { pos: [0, h - 0.01, 0] }));                                      // handrail
  add(box(len, 0.05, 0.06, M.drift(), { pos: [0, 0.1, 0] }));                                           // bottom rail
  const n = Math.floor(len / 0.14);
  for (let i = 1; i < n; i++) add(box(0.035, h - 0.16, 0.035, M.greenPaint(), { pos: [-len / 2 + i * (len / n), h / 2 + 0.05, 0] }));
  return g;
}

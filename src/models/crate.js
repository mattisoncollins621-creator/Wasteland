// Shipping crate built from Matt's Gemini reference picture: plank sides, frame boards, a faded green stripe,
// one rusted corner bracket, pallet runners underneath. Origin is the centre of the base.
import * as THREE from 'three';
import { texture, slice, lambert, box, shared } from './kit.js';

export function makeCrate(size = 0.8) {
  const g = new THREE.Group();
  g.name = 'crate';
  const s = size, foot = 0.07, h = s - foot;
  // Shared by every crate, so a stack of them is a handful of draws.
  const planks = shared('crate:planks', () => lambert({ map: texture('crate_side.jpg') }));                 // one repeat per side, so the stripe crosses the middle
  const bare = shared('crate:bare', () => lambert({ map: slice('crate_side.jpg', 0.33, 0.67) }));           // the unpainted rows, for the lid and frame
  const frame = bare, dark = shared('crate:dark', () => lambert({ map: slice('crate_side.jpg', 0.33, 0.67), color: 0xb0b0b0 }));
  const rust = shared('crate:rust', () => lambert({ map: texture('tin_rusted.jpg'), color: 0xc9a58f }));
  const add = (m) => (g.add(m), m);
  const cy = foot + h / 2;

  add(box(s * 0.94, h * 0.96, s * 0.94, [planks, planks, bare, bare, planks, planks], { pos: [0, cy, 0] }));
  // Frame boards around every side face, and across the lid.
  const t = 0.09 * s / 0.8, p = 0.03;
  for (let i = 0; i < 4; i++) {
    const side = new THREE.Group();
    side.add(box(s, t, p, frame, { pos: [0, h / 2 - t / 2, 0] }));
    side.add(box(s, t, p, frame, { pos: [0, -h / 2 + t / 2, 0] }));
    for (const e of [-1, 1]) side.add(box(t, h - 2 * t, p, frame, { pos: [e * (s / 2 - t / 2), 0, 0] }));
    if (i === 1) side.add(box(t * 0.9, Math.hypot(s - 2 * t, h - 2 * t) * 0.92, p * 0.9, dark, { pos: [0, 0, 0.004], rot: [0, 0, Math.atan2(s - 2 * t, h - 2 * t)] }));
    side.position.set(0, cy, s / 2 - p / 2);
    const pivot = new THREE.Group(); pivot.add(side); pivot.rotation.y = i * Math.PI / 2;
    add(pivot);
  }
  for (const e of [-1, 1]) {
    add(box(s, p, t, frame, { pos: [0, s - p / 2 + 0.004, e * (s / 2 - t / 2)] }));       // the lid's rim stands just proud of the
    add(box(t, p, s - 2 * t, frame, { pos: [e * (s / 2 - t / 2), s - p / 2 + 0.004, 0] }));   // sides' top boards (no flicker)
  }
  // Rusted bracket wrapping one top corner.
  const c = s / 2 + 0.004, b = 0.12 * s / 0.8;
  add(box(b, b, 0.012, rust, { pos: [c - b / 2, s - b / 2, c] }));
  add(box(0.012, b, b, rust, { pos: [c, s - b / 2, c - b / 2] }));
  add(box(b, 0.012, b, rust, { pos: [c - b / 2, s, c - b / 2] }));
  // Pallet runners.
  for (const x of [-0.32, 0, 0.32]) add(box(0.14 * s / 0.8, foot, s * 0.96, dark, { pos: [x * s / 0.8, foot / 2, 0] }));
  return g;
}

// Pub and bedroom furniture and tableware, built from Matt's Gemini pictures (art/interiors/): worn wooden tops,
// frames in flaking sage paint, cream panels, rusty iron fittings. Real sizes: chair seats 45 cm, tables 76 cm,
// bar 1.05 m, stools 72 cm, beds 42 cm to the top of the mattress, mugs 10 cm, bowls 15 cm, plates 22 cm.
// Every piece faces +z, origin on the floor at its centre.
import * as THREE from 'three';
import { box, shared, lambert } from './kit.js';
import { M } from './materials.js';
import { waterPaint } from './wash.js';
import { FOOD, FOOD_KINDS } from './food.js';
import { KEEPSAKES } from './keepsakes.js';
import { makePick, makePadlock, makePlug, makeStaple } from './locks.js';

const add = (g, m) => (g.add(m), m);
const wood = () => M.woodTop(), sage = () => M.sage(), cream = () => M.siding();
const T = 1.2;                                                   // furniture boards repeat every 1.2 m
const leg = (g, w, h, x, z, mat = sage(), y0 = 0) => add(g, box(w, h, w, mat, { tile: T, swap: true, pos: [x, y0 + h / 2, z] }));
const lathe = (pts, mat, seg = 12) => new THREE.Mesh(new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg), mat);

export function makeTable() {
  const g = new THREE.Group(); g.name = 'table';
  add(g, box(0.9, 0.05, 0.9, wood(), { tile: T, pos: [0, 0.735, 0] }));
  for (const s of [-1, 1]) {
    add(g, box(0.76, 0.08, 0.03, sage(), { tile: T, pos: [0, 0.67, s * 0.37] }));
    add(g, box(0.03, 0.08, 0.76, sage(), { tile: T, pos: [s * 0.37, 0.67, 0] }));
  }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    leg(g, 0.07, 0.71, sx * 0.38, sz * 0.38);
    add(g, box(0.1, 0.02, 0.1, M.iron(), { pos: [sx * 0.42, 0.762, sz * 0.42] }));              // iron corner caps
  }
  add(g, box(0.7, 0.05, 0.04, sage(), { tile: T, pos: [0, 0.2, 0] }));                           // stretchers
  add(g, box(0.04, 0.05, 0.7, sage(), { tile: T, pos: [0, 0.2, 0] }));
  return g;
}

/** Chair: seat 45 cm high, slatted back at -z, faces +z. */
export function makeChair() {
  const g = new THREE.Group(); g.name = 'chair';
  add(g, box(0.44, 0.04, 0.42, wood(), { tile: T, pos: [0, 0.43, 0] }));
  for (const sx of [-1, 1]) {
    leg(g, 0.045, 0.41, sx * 0.19, 0.18);
    leg(g, 0.05, 0.98, sx * 0.19, -0.18);
    add(g, box(0.03, 0.04, 0.36, sage(), { tile: T, pos: [sx * 0.19, 0.16, 0] }));
  }
  add(g, box(0.44, 0.08, 0.045, sage(), { tile: T, pos: [0, 0.92, -0.18] }));
  for (const x of [-0.12, -0.04, 0.04, 0.12]) add(g, box(0.035, 0.36, 0.025, sage(), { tile: T, swap: true, pos: [x, 0.69, -0.18] }));
  add(g, box(0.36, 0.035, 0.03, sage(), { tile: T, pos: [0, 0.18, 0.18] }));
  return g;
}

/** Bar stool: round seat 72 cm high, splayed legs, a footrest. */
export function makeStool() {
  const g = new THREE.Group(); g.name = 'stool';
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.05, 12), wood())).position.y = 0.705;
  for (let i = 0; i < 4; i++) {
    const a = Math.PI / 4 + i * Math.PI / 2, top = [Math.cos(a) * 0.12, Math.sin(a) * 0.12], bot = [Math.cos(a) * 0.19, Math.sin(a) * 0.19];
    const l = add(g, box(0.045, 0.7, 0.045, M.bleached(), { pos: [(top[0] + bot[0]) / 2, 0.34, (top[1] + bot[1]) / 2] }));
    l.rotation.set(-(bot[1] - top[1]) / 0.68, 0, (bot[0] - top[0]) / 0.68);
  }
  for (const [w, d] of [[0.34, 0.03], [0.03, 0.34]]) for (const s of [-1, 1]) {
    add(g, box(w, 0.03, d, M.bleached(), { pos: [w > d ? 0 : s * 0.155, 0.27, w > d ? s * 0.155 : 0] }));
  }
  add(g, new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.008, 4, 12), M.rust())).rotation.x = Math.PI / 2;
  g.children.at(-1).position.y = 0.66;
  return g;
}

/** Bench with a back, two seats, faces +z. */
export function makeBench() {
  const g = new THREE.Group(); g.name = 'bench';
  for (const z of [-0.1, 0.0, 0.1]) add(g, box(1.3, 0.035, 0.095, M.bleached(), { pos: [0, 0.43, z] }));
  for (const sx of [-1, 1]) {
    leg(g, 0.06, 0.41, sx * 0.55, 0.12, M.bleached()); leg(g, 0.06, 0.9, sx * 0.55, -0.15, M.bleached());
    add(g, box(0.05, 0.05, 0.3, M.bleached(), { pos: [sx * 0.55, 0.14, 0] }));
  }
  for (const y of [0.62, 0.76]) add(g, box(1.3, 0.1, 0.03, M.bleached(), { pos: [0, y, -0.16] }));
  add(g, box(0.25, 0.12, 0.01, M.rust(), { pos: [0.3, 0.76, -0.14] }));                         // a tin patch
  return g;
}

/** Bar counter `len` long: cream panels in sage frames, worn top overhanging the front, iron foot rail. */
export function makeBar(len) {
  const g = new THREE.Group(); g.name = 'bar';
  add(g, box(len, 0.96, 0.55, cream(), { tile: 2.4, swap: true, pos: [0, 0.48, 0] }));
  const posts = Math.round(len / 1.1);
  for (let i = 0; i <= posts; i++) add(g, box(0.1, 0.96, 0.04, sage(), { tile: T, swap: true, pos: [-len / 2 + i * len / posts, 0.48, 0.29] }));
  add(g, box(len, 0.12, 0.04, sage(), { tile: T, pos: [0, 0.06, 0.29] }));
  add(g, box(len, 0.08, 0.04, sage(), { tile: T, pos: [0, 0.9, 0.29] }));
  add(g, box(len + 0.1, 0.07, 0.72, wood(), { tile: T, pos: [0, 0.995, 0.06] }));
  const rail = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, len - 0.2, 8), M.iron()));
  rail.rotation.z = Math.PI / 2; rail.position.set(0, 0.2, 0.42);
  for (const x of [-len / 2 + 0.3, 0, len / 2 - 0.3]) add(g, box(0.04, 0.04, 0.16, M.iron(), { pos: [x, 0.2, 0.35] }));
  // Beer taps near the middle. (`thin`: left out of the bar's one plain box, which was as tall as they are from end to end:
  // it pushed whatever stood on a bar off behind it, and hid it from your hand. They are solid by themselves. D-123.)
  const t0 = g.children.length;
  add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.32, 8), M.rust())).position.set(0.3, 1.19, -0.05);
  add(g, box(0.3, 0.05, 0.05, M.rust(), { pos: [0.3, 1.32, 0.0] }));
  for (const x of [0.2, 0.3, 0.4]) add(g, box(0.025, 0.14, 0.025, M.drift(), { pos: [x, 1.42, 0.02] }));
  for (const o of g.children.slice(t0)) o.userData.thin = true;
  g.userData.solids = [[0.3, 0.46, 0.1, 0.3, 1.26, 0]];
  return g;
}

/** Wall shelves w wide, h high: bottles and mugs on them. Against a wall at -z, faces +z. */
/**
 * Shelves w wide and h tall against a wall at -z, with bottles and mugs on them. What stands on them is marked
 * `userData.shelfGood` (D-108; Matt, Dec 19: "The bottles on the bar's shelf and in people's houses can't be knocked
 * down or shot"): the place takes each one off the shelf and draws them all together, a draw for each kind, until
 * something reaches one; then that one alone becomes a loose thing that falls and breaks (src/area.js shelfGoods).
 * So the shelves are solid only where they are drawn (userData.solids: back, sides, shelf boards), not as one box.
 */
export function makeShelves(w, h, seed = 1) {
  const g = new THREE.Group(); g.name = 'shelves';
  g.userData.solids = [[w - 0.1, h, 0.03, 0, h / 2, -0.14], [0.05, h, 0.3, -(w / 2 - 0.025), h / 2, 0], [0.05, h, 0.3, w / 2 - 0.025, h / 2, 0]];
  let r = seed * 48271 % 2147483647; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  add(g, box(w - 0.1, h, 0.03, M.boards(), { tile: 1.6, pos: [0, h / 2, -0.14] }));      // between the sides, not through them
  for (const s of [-1, 1]) add(g, box(0.05, h, 0.3, sage(), { tile: T, swap: true, pos: [s * (w / 2 - 0.025), h / 2, 0] }));
  const levels = Math.round(h / 0.45);
  for (let i = 0; i < levels; i++) {
    const y = 0.3 + i * (h - 0.4) / (levels - 1 || 1);
    add(g, box(w - 0.1, 0.03, 0.28, wood(), { tile: T, pos: [0, y, 0] }));
    g.userData.solids.push([w - 0.1, 0.03, 0.28, 0, y, 0]);
    for (let x = -w / 2 + 0.15; x < w / 2 - 0.12; x += 0.12 + rnd() * 0.1) {
      const bottle = rnd() < 0.55, green = bottle && rnd() < 0.5;
      const item = bottle ? bottleMesh(green ? M.glassGreen() : M.glassBrown()) : mugMesh();
      item.position.set(x, y + 0.015, -0.03 + rnd() * 0.06); item.rotation.y = rnd() * 6;
      item.userData.shelfGood = { kind: bottle ? 'bottle' : 'mug', look: bottle ? (green ? 'green' : 'brown') : 'mug' };
      g.add(item);
    }
  }
  return g;
}

/** Stone fireplace w wide and h tall against a wall at -z: chimney breast with a real recessed firebox (sooty back,
 *  sides and roof), stone hearth, iron fire-dogs holding the logs, mantel. The fire itself moves, so it is separate:
 *  makeFire(), set at FIRE_SPOT in the fireplace's own space. Stop h under any floor above: a chimney top level with a
 *  floor flickers through it. */
export const FIRE_SPOT = [0, 0.1, 0.12];
export function makeFireplace(w, h) {
  const g = new THREE.Group(); g.name = 'fireplace';
  const ow = 1.0, oh = 0.9, D = 0.7, back = -0.12;                   // opening width and height; firebox back wall at z
  const side = (w - ow) / 2;
  for (const s of [-1, 1]) add(g, box(side, h, D, M.rock(), { tile: 1.6, pos: [s * (ow / 2 + side / 2), h / 2, 0] }));
  add(g, box(ow, h - oh, D, M.rock(), { tile: 1.6, pos: [0, oh + (h - oh) / 2, 0] }));               // above the opening
  add(g, box(ow, oh, D / 2 + back, M.rock(), { tile: 1.6, pos: [0, oh / 2, (-D / 2 + back) / 2] }));    // behind the firebox
  add(g, box(ow, oh, 0.02, M.soot(), { pos: [0, oh / 2, back + 0.01] }));                              // sooty back
  for (const s of [-1, 1]) add(g, box(0.02, oh, D / 2 - back, M.soot(), { pos: [s * (ow / 2 - 0.01), oh / 2, (back + D / 2) / 2] }));
  add(g, box(ow, 0.02, D / 2 - back, M.soot(), { pos: [0, oh - 0.01, (back + D / 2) / 2] }));          // sooty roof
  add(g, box(w + 0.3, 0.1, 0.8, M.rock(), { tile: 1.6, pos: [0, 0.05, 0.5] }));                     // hearth
  add(g, box(ow - 0.04, 0.02, D / 2 - back, M.soot(), { pos: [0, 0.11, (back + D / 2) / 2] }));        // ash bed
  add(g, box(w + 0.2, 0.12, 0.3, M.drift(), { pos: [0, 1.32, 0.42] }));                             // mantel
  for (const s of [-1, 1]) {                                                                       // fire-dogs
    add(g, box(0.03, 0.14, 0.03, M.iron(), { pos: [s * 0.24, 0.17, 0.24] }));
    add(g, box(0.03, 0.03, 0.34, M.iron(), { pos: [s * 0.24, 0.14, 0.08] }));
  }
  for (const [x, z, rot] of [[0, 0.02, 0.04], [0.02, 0.15, -0.05], [-0.03, 0.09, 0.12]]) {
    const l = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.62, 7), M.bark()));
    l.rotation.set(0, rot, Math.PI / 2); l.position.set(x, z === 0.09 ? 0.3 : 0.2, z);
  }
  return g;
}

/** The fire in the fireplace: flickering flames (three crossed cards drawn by a small shader), glowing embers and
 *  a warm flickering light on the room. Returns { object, tick(t) }. */
export function makeFire() {
  const g = new THREE.Group(); g.name = 'fire';
  const flameMat = new THREE.ShaderMaterial({
    uniforms: { time: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float time; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        vec2 uv = vUv;
        float n = noise(vec2(uv.x * 5.0, uv.y * 3.0 - time * 2.6)) * 0.6 + noise(vec2(uv.x * 11.0, uv.y * 7.0 - time * 4.3)) * 0.4;
        float width = 0.48 * (1.0 - uv.y * 0.8) + 0.04;
        float body = 1.0 - smoothstep(width * 0.55, width, abs(uv.x - 0.5 + (n - 0.5) * 0.18 * uv.y));
        float f = body * (1.0 - smoothstep(0.25, 0.95, uv.y + (n - 0.5) * 0.55)) * smoothstep(0.0, 0.08, uv.y);
        vec3 col = mix(vec3(0.95, 0.28, 0.04), vec3(1.0, 0.82, 0.38), smoothstep(0.2, 0.9, f));
        gl_FragColor = vec4(col * f * 1.3, f);
      }`,
  });
  const card = new THREE.PlaneGeometry(0.62, 0.62);
  for (let k = 0; k < 3; k++) {
    const m = new THREE.Mesh(card, flameMat); m.rotation.y = k * Math.PI / 3; m.position.y = 0.36; m.renderOrder = 2; g.add(m);
  }
  const ember = new THREE.MeshBasicMaterial({ color: 0xe0612a });
  const coals = [];
  for (let k = 0; k < 9; k++) {
    const c = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.05), ember);
    c.position.set((k % 3 - 1) * 0.11 + (k * 0.37 % 0.05), 0.135, (Math.floor(k / 3) - 1) * 0.08); c.rotation.y = k; g.add(c); coals.push(c);
  }
  const light = new THREE.PointLight(0xff9a4a, 3.2, 8, 1.6);
  light.position.set(0, 0.55, 0.35); g.add(light);
  const tick = (t) => {
    flameMat.uniforms.time.value = t;
    const f = 0.82 + 0.1 * Math.sin(t * 7.3) + 0.06 * Math.sin(t * 13.1 + 1.3) + 0.04 * Math.sin(t * 23.7);
    light.intensity = 3.2 * f;
    ember.color.setRGB(0.88 * (0.8 + 0.2 * f), 0.38 * (0.75 + 0.25 * f), 0.16);
  };
  return { object: g, tick, light };
}

/** Single bed, head at -z: painted wooden frame, mattress top 42 cm, olive blanket, pillow. w is the width
 *  across the posts (0.94 single; makeDoubleBed is 1.42 with two pillows). */
export function makeBed(w = 0.94) {
  const g = new THREE.Group(); g.name = w > 1.2 ? 'double_bed' : 'bed';
  const iw = w - 0.08, two = w > 1.2;
  for (const sx of [-1, 1]) {
    leg(g, 0.08, 0.98, sx * w / 2, -0.98, M.bleached());
    leg(g, 0.08, 0.66, sx * w / 2, 0.98, M.bleached());
    add(g, box(0.05, 0.14, 1.9, sage(), { tile: T, pos: [sx * w / 2, 0.25, 0] }));
  }
  add(g, box(iw, 0.42, 0.04, M.boards(), { tile: 1.2, pos: [0, 0.6, -0.98] }));                  // headboard
  add(g, box(iw, 0.1, 0.05, sage(), { tile: T, pos: [0, 0.83, -0.98] }));
  add(g, box(iw, 0.22, 0.04, M.boards(), { tile: 1.2, pos: [0, 0.42, 0.98] }));                  // footboard
  add(g, box(iw, 0.16, 1.88, M.linen(), { pos: [0, 0.34, 0] }));                                  // mattress
  add(g, box(iw + 0.04, 0.05, 1.25, M.blanket(), { pos: [0, 0.44, 0.33] }));                      // blanket
  add(g, box(iw + 0.04, 0.06, 0.16, M.linen(), { pos: [0, 0.455, -0.3] }));                       // turned-down sheet
  for (const px of two ? [-iw / 4, iw / 4] : [0]) {                                               // pillows
    add(g, box(0.52, 0.1, 0.32, M.linen(), { pos: [px, 0.47, -0.72], rot: [0.12, px < 0 ? -0.06 : 0.06, 0] }));
  }
  return g;
}

/** Double bed for two, head at -z: the bed 1.42 m wide with two pillows. Give it a sleep spot on each side
 *  (x -0.35 and +0.35) when two people share it, or one when it is one person's. */
export function makeDoubleBed() { return makeBed(1.42); }

export function makeDrawers() {
  const g = new THREE.Group(); g.name = 'drawers';
  add(g, box(0.8, 0.86, 0.45, cream(), { tile: 2.4, pos: [0, 0.47, 0] }));
  add(g, box(0.86, 0.04, 0.5, wood(), { tile: T, pos: [0, 0.92, 0] }));
  for (const s of [-1, 1]) leg(g, 0.06, 0.92, s * 0.38, 0.21);
  for (let i = 0; i < 3; i++) {
    const y = 0.22 + i * 0.25;
    add(g, box(0.66, 0.21, 0.03, M.bleached(), { pos: [0, y, 0.235] }));
    add(g, box(0.14, 0.025, 0.03, M.iron(), { pos: [0, y, 0.26] }));
  }
  return g;
}

/** Folded linen lying on a chest of drawers (somebody smooths and squares it: src/work.js, `fold`). 0.36 wide, 5 cm deep. */
export function makeLinen() {
  const g = new THREE.Group(); g.name = 'linen'; const c = (hex) => shared(`linen-${hex}`, () => lambert({ color: hex }));
  for (const [w, d, x, y, z, hex] of [[0.36, 0.26, 0, 0.008, 0, 0xb3a78c], [0.35, 0.25, 0.004, 0.0245, -0.003, 0xa2967b], [0.34, 0.245, -0.004, 0.041, 0.002, 0xb8ac91]]) add(g, box(w, 0.016, d, c(hex), { pos: [x, y, z] }));
  return g;
}

export function makeNightstand() {
  const g = new THREE.Group(); g.name = 'nightstand';
  add(g, box(0.48, 0.04, 0.42, wood(), { tile: T, pos: [0, 0.56, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(g, 0.045, 0.54, sx * 0.2, sz * 0.17);
  add(g, box(0.4, 0.12, 0.36, M.bleached(), { pos: [0, 0.47, 0.01] }));
  add(g, new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), M.rust())).position.set(0, 0.47, 0.2);
  add(g, box(0.42, 0.03, 0.36, wood(), { tile: T, pos: [0, 0.12, 0] }));
  return g;
}

/** A chest (D-156: it opens). Long enough for the longest gun there is. wide; high: all of it, and up to the lid; deep; wall. */
export const CHEST_SIZE = { wide: 1.24, high: 0.48, body: 0.35, deep: 0.5, wall: 0.026, floor: 0.08 };
/** Where a chest's keyhole is, and the staple of one that is padlocked instead, through the leaf that comes down from its lid (from the middle of its foot, its front at +z). */
export const CHEST_LOCK = { plug: [0, 0.271, 0.2628], staple: [0, 0.347, 0.2735] };
/** The box of it, with its folded blanket in the bottom; `parts`: also its lid by itself, its hinge at its own origin, for one that opens. */
export function makeChest(parts = false, { padlock = false } = {}) {
  const { wide: W, high: H, body: B, deep: D, wall: w } = CHEST_SIZE, g = new THREE.Group(), lid = new THREE.Group(); g.name = 'chest'; lid.name = 'chest_lid';
  add(g, box(W, w, D, wood(), { tile: T, pos: [0, w / 2, 0] })); for (const s of [-1, 1]) { add(g, box(W, B, w, wood(), { tile: T, pos: [0, B / 2, s * (D - w) / 2] })); add(g, box(w, B, D - 2 * w, wood(), { tile: T, pos: [s * (W - w) / 2, B / 2, 0] })); }
  // (Iron round it in two places, the hinges at the back of them, and the plate of its latch.)
  for (const x of [-W * 0.33, W * 0.33]) { for (const s of [-1, 1]) add(g, box(0.055, B, 0.008, M.iron(), { pos: [x, B / 2, s * (D / 2 + 0.004)] })); add(g, box(0.055, 0.008, D + 0.016, M.iron(), { pos: [x, 0.004, 0] })); const h = add(g, new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 8), M.iron())); h.rotation.z = Math.PI / 2; h.position.set(x, B, -D / 2 - 0.008); }
  add(g, box(0.1, 0.1, 0.012, M.rust(), { pos: [0, B - 0.07, D / 2 + 0.006] }));
  if (padlock) { const s = add(g, makeStaple()); s.position.set(...CHEST_LOCK.staple); } else { const p = add(g, makePlug()); p.position.set(...CHEST_LOCK.plug); }      // (its keyhole, or what a padlock hangs in: D-158)
  for (const [cw, cd, x, y, z] of [[W - 0.09, D - 0.1, 0, 0.04, 0], [W - 0.12, D - 0.12, 0.006, 0.066, 0.004]]) add(g, box(cw, 0.027, cd, M.blanket(), { tile: 0.8, pos: [x, y, z] }));
  // The lid: a shallow box upside down. Its origin is the line of the hinges.
  const L = H - B, y = L / 2, z = D / 2; add(lid, box(W + 0.02, w, D + 0.02, wood(), { tile: T, pos: [0, L - w / 2, z] })); for (const s of [-1, 1]) { add(lid, box(W, L - w, w, wood(), { tile: T, pos: [0, y - w / 2, z + s * (D - w) / 2] })); add(lid, box(w, L - w, D - 2 * w, wood(), { tile: T, pos: [s * (W - w) / 2, y - w / 2, z] })); }
  for (const x of [-W * 0.33, W * 0.33]) { add(lid, box(0.055, 0.008, D + 0.03, M.iron(), { pos: [x, L + 0.004, z] })); for (const s of [-1, 1]) add(lid, box(0.055, L + 0.008, 0.008, M.iron(), { pos: [x, y + 0.004, z + s * (D / 2 + 0.0135)] })); }
  add(lid, box(0.05, 0.085, 0.012, M.rust(), { pos: [0, 0.012, D + 0.018] }));
  if (parts) { g.userData.solids = [[W, CHEST_SIZE.floor, D, 0, CHEST_SIZE.floor / 2, 0], ...[-1, 1].flatMap((s) => [[W, B, w, 0, B / 2, s * (D - w) / 2], [w, B, D, s * (W - w) / 2, B / 2, 0]])]; return { box: g, lid }; }
  lid.position.set(0, B, -D / 2); g.add(lid); return g;
}

export function makeWashstand() {
  const g = new THREE.Group(); g.name = 'washstand';
  add(g, box(0.55, 0.04, 0.45, M.bleached(), { pos: [0, 0.78, 0] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) leg(g, 0.045, 0.76, sx * 0.24, sz * 0.19);
  add(g, box(0.5, 0.03, 0.4, M.bleached(), { pos: [0, 0.2, 0] }));
  const basin = lathe([[0, 0], [0.11, 0], [0.17, 0.09], [0.16, 0.095], [0.1, 0.01], [0, 0.01]], M.pewter());
  basin.position.y = 0.8; g.add(basin);
  const water = new THREE.Mesh(new THREE.CircleGeometry(0.15, 20).rotateX(-Math.PI / 2), waterPaint()); water.position.y = 0.872; g.add(water);      // (to wash in: D-160)
  return g;
}

export function makeBarrel() {
  const g = new THREE.Group(); g.name = 'barrel';
  add(g, lathe([[0, 0], [0.25, 0], [0.3, 0.42], [0.25, 0.84], [0, 0.84]], M.barrelWood(), 12));
  for (const y of [0.12, 0.72]) { const b = add(g, new THREE.Mesh(new THREE.TorusGeometry(0.265, 0.014, 4, 14), M.iron())); b.rotation.x = Math.PI / 2; b.position.y = y; }
  return g;
}

/** Where the bulb of makeCeilingBulb(drop) is: this far above the bottom of the drop. */
export const BULB_AT = 0.06;
/** An electric bulb under an enamel shade, on a cord `drop` below the hook (D-058: Goodhaven's lights run on the
 *  tidal plant). The light it gives and its glow are added by the place (interior.js ceilingBulb). */
export function makeCeilingBulb(drop) {
  const g = new THREE.Group(); g.name = 'ceiling_bulb';
  add(g, box(0.09, 0.025, 0.09, M.driftDark(), { pos: [0, -0.0125, 0] }));                           // ceiling block
  add(g, box(0.012, drop - 0.17, 0.012, M.driftDark(), { pos: [0, -(drop - 0.17) / 2, 0] }));       // the cord
  const top = -drop + 0.17;
  const shade = [[0.03, 0], [0.045, -0.02], [0.17, -0.12], [0.2, -0.15]].map(([r, y]) => [r, top + y]);
  add(g, lathe(shade.slice().reverse(), M.greenPaintDark(), 16));                                     // green outside
  add(g, lathe(shade.map(([r, y]) => [r - 0.008, y - 0.004]), M.enamel(), 16));                       // white enamel inside
  add(g, lathe([[0, -0.05], [0.022, -0.05], [0.022, 0], [0, 0]].map(([r, y]) => [r, top - 0.01 + y]), M.iron(), 8));   // socket
  const b = -drop + BULB_AT;
  add(g, lathe([[0, b - 0.05], [0.03, b - 0.04], [0.045, b - 0.005], [0.04, b + 0.03], [0.018, b + 0.05], [0, b + 0.05]], M.bulbGlass(), 10));
  return g;
}

/** A lantern hanging on a chain from the ceiling at height `drop` below the hook. */
export function makeHangingLantern(drop) {
  const g = new THREE.Group(); g.name = 'lantern';
  add(g, box(0.015, drop - 0.3, 0.015, M.rust(), { pos: [0, -(drop - 0.3) / 2, 0] }));
  const l = lanternMesh(); l.position.y = -drop; g.add(l);
  return g;
}

// --- tableware (each centred on its own middle, for loose physics objects) ---
/** A handle two fingers go through (D-090): a rod from the side of the thing out, down its length and back in.
 *  pts: its middle line as [x, y] in the thing's own upright plane. (The mug's and the jug's were half rings: the
 *  hole of a half ring is too low at its outer end for the fingers that hold it.) */
function earHandle(pts, r, mat) {
  const c = new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(c, 14, r, 5), mat);
}
function mugMesh() {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.042, 0], [0.045, 0.1], [0.04, 0.1], [0.038, 0.012], [0, 0.012]], M.stoneware(), 10));
  g.add(earHandle([[0.042, 0.087], [0.066, 0.088], [0.079, 0.077], [0.079, 0.033], [0.066, 0.022], [0.041, 0.023]], 0.006, M.stoneware()));
  return g;
}
function bottleMesh(mat) {
  return lathe([[0, 0], [0.035, 0], [0.037, 0.17], [0.014, 0.22], [0.013, 0.28], [0, 0.28]], mat, 8);
}
function lanternMesh() {
  const g = new THREE.Group();
  g.add(lathe([[0, 0], [0.07, 0], [0.07, 0.04], [0.045, 0.05], [0.055, 0.17], [0.03, 0.2], [0.03, 0.23], [0, 0.23]], M.greenPaint(), 8));
  // (D-090: `g.add(mesh).position.y = …` moved the whole lantern up and left its glass 10 cm low, out through its
  // base: add() gives back the group. The same slip had the candle standing through its dish.)
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.1, 8), M.lampGlass()); glass.position.y = 0.1; glass.name = 'lampglass'; g.add(glass);
  // Its carrying handle: a wire bail over the top, wide enough for a hand (it was a ring two fingers wide).
  g.add(earHandle([[-0.052, 0.2], [-0.052, 0.268], [-0.036, 0.29], [0.036, 0.29], [0.052, 0.268], [0.052, 0.2]], 0.004, M.rust()));
  return g;
}
let picked = 0;
let oilMat = null; const oilPaint = () => (oilMat ??= new THREE.MeshLambertMaterial({ color: 0x7a4a16 }));
const KINDS = {
  mug: mugMesh,
  bowl: () => lathe([[0, 0], [0.045, 0], [0.075, 0.055], [0.069, 0.06], [0.042, 0.012], [0, 0.012]], M.bowlWood()),
  plate: () => lathe([[0, 0], [0.075, 0], [0.11, 0.018], [0.105, 0.022], [0.072, 0.006], [0, 0.006]], M.earthenware(), 14),
  bottle: () => bottleMesh(M.glassGreen()),
  // (The game's own green bottle, half full of lamp oil, with a rag in its neck: Matt's picture, art/items/items-1-tools.jpg, the rag shorter. D-138.)
  molotov: () => {
    const g = new THREE.Group(); g.add(bottleMesh(M.glassGreen())); g.add(lathe([[0, 0.004], [0.0385, 0.004], [0.0393, 0.088], [0, 0.088]], oilPaint(), 8));
    const cloth = M.linen(), a = new THREE.Mesh(new THREE.CylinderGeometry(0.0125, 0.0115, 0.034, 6), cloth); a.position.y = 0.292; g.add(a);
    const b = new THREE.Mesh(new THREE.ConeGeometry(0.019, 0.044, 5), cloth); b.position.set(0.006, 0.312, 0); b.rotation.z = -0.5; g.add(b); const c = new THREE.Mesh(new THREE.BoxGeometry(0.005, 0.05, 0.024), cloth); c.position.set(0.0225, 0.288, 0.003); c.rotation.set(0.12, 0.2, 0.32); g.add(c); return g;
  },
  // (A rolled bandage, 7 cm, with its pin.)
  bandage: () => {
    const g = new THREE.Group(), cloth = M.linen(), roll = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.027, 0.07, 12), cloth); roll.rotation.z = Math.PI / 2; roll.position.y = 0.027; g.add(roll);
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.069, 0.003, 0.03), cloth); end.position.set(0, 0.0525, 0.011); end.rotation.x = 0.35; g.add(end); const core = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.0712, 7), M.rust()); core.rotation.z = Math.PI / 2; core.position.y = 0.027; g.add(core);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.0035, 0.0025, 0.024), M.pewter()); pin.position.set(0.012, 0.0555, 0.009); pin.rotation.x = 0.35; g.add(pin); return g;
  },
  jug: () => {
    const g = new THREE.Group();
    g.add(lathe([[0, 0], [0.06, 0], [0.085, 0.09], [0.07, 0.17], [0.04, 0.2], [0.045, 0.23], [0, 0.23]], M.clay(), 10));
    g.add(earHandle([[0.046, 0.192], [0.1, 0.198], [0.124, 0.18], [0.124, 0.124], [0.108, 0.104], [0.076, 0.1]], 0.011, M.clay()));
    return g;
  },
  lantern: lanternMesh,
  // (Matt's picture, art/items/items-1-tools.jpg, D-152: the lantern's green, rusty rims, a bent spout, a cap, and a wire to carry it by. 22 cm with the wire up.)
  lamp_oil: () => {
    const g = new THREE.Group(), cyl = (r0, r1, h, n, mat, at, rot = null) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r0, r1, h, n), mat); m.position.set(...at); if (rot) m.rotation.set(...rot); g.add(m); return m; };
    g.add(lathe([[0, 0.002], [0.078, 0.002], [0.078, 0.108], [0, 0.112]], M.greenPaint(), 12)); g.add(lathe([[0.076, 0], [0.083, 0], [0.083, 0.012], [0.077, 0.013]], M.rust(), 12)); g.add(lathe([[0.076, 0.1], [0.083, 0.1], [0.083, 0.113], [0.072, 0.114], [0.071, 0.109]], M.rust(), 12));
    cyl(0.015, 0.019, 0.022, 8, M.pewter(), [-0.043, 0.12, 0]); const spout = new THREE.CatmullRomCurve3([[-0.043, 0.126, 0], [-0.048, 0.152, 0], [-0.058, 0.172, 0], [-0.078, 0.187, 0]].map((p) => new THREE.Vector3(...p))); g.add(new THREE.Mesh(new THREE.TubeGeometry(spout, 7, 0.0075, 6), M.rust()));
    cyl(0.021, 0.021, 0.024, 10, M.pewter(), [0.036, 0.121, 0]); for (const s of [1, -1]) cyl(0.004, 0.004, 0.008, 5, M.rust(), [0.022, 0.082, s * 0.081], [Math.PI / 2, 0, 0]);
    const wire = earHandle([[-0.084, 0.082], [-0.078, 0.14], [-0.04, 0.206], [0.03, 0.213], [0.074, 0.15], [0.084, 0.082]], 0.0035, M.rust()); wire.rotation.y = Math.PI / 2; wire.position.x = 0.022; g.add(wire); return g;
  },
  candle: () => {
    const g = new THREE.Group();
    g.add(lathe([[0, 0], [0.07, 0], [0.072, 0.018], [0.06, 0.02], [0, 0.02]], M.pewter(), 10));
    const wax = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.11, 8), M.linen()); wax.position.y = 0.075; wax.name = 'wax'; g.add(wax);
    return g;
  },
  // (A lockpick, lying flat, one of four; and a padlock somebody has got open. D-158: src/models/locks.js.)
  lockpick: () => { const g = new THREE.Group(), p = makePick(picked++ % 4); p.rotation.x = -Math.PI / 2; g.add(p); return g; },
  padlock: () => makePadlock({ open: 1 }),
  // (What the six backgrounds brought home, D-161: src/models/keepsakes.js.)
  ...KEEPSAKES,
  // (Food and drink, D-155: src/models/food.js.)
  ...Object.fromEntries(FOOD_KINDS.map((k) => [k, () => FOOD[k]()])),
};

/**
 * How the hand holds each (D-090; Matt, Dec 18: "The hand doesn't hold the mug around the loop, and it goes through
 * a little"). Every small thing was held the same way, the hand round its body from the right: right for a bottle,
 * but a mug's handle came out through the hand, and the thumb went through a bowl, a plate and a candle's dish.
 *   bar    a handle, held by it: [x, y] of the middle of its upright rod before the thing is centred; tube: the
 *          rod's radius; turn: how far the thing is turned from the way you face, so its handle comes to the hand
 *   under  carried on the open hand, which is flat under it: the hand pose (flat under a plate, cupped under a bowl)
 *   bail   hung from the fist by the wire over its top: [x, y] of the middle of the wire's top (it is turned so the
 *          forearm comes to it from your right, not from your eye: straight on, the cuff hid the lantern)
 * Anything else is held round its body as before. In `hold` on the mesh these are in the thing's own centred space:
 * at (where the hand's hold is), palm (the way from there to the palm), fingers (the way the fingers point); tube is
 * also how far off a flat thing's underside the palm is (the ball of the thumb stands 1 cm proud of the palm, and
 * came up through a plate); lift: how much higher than other things it is carried, so a lantern hangs in view.
 */
const HOLDS = {
  mug: { bar: [0.079, 0.055], tube: 0.006, turn: -0.55 },
  jug: { bar: [0.124, 0.152], tube: 0.011, turn: -0.55 },
  bowl: { under: 'cup' }, plate: { under: 'tray' }, candle: { under: 'tray' },
  lantern: { bail: [0, 0.29], tube: 0.004 }, lamp_oil: { bail: [0.022, 0.212], tube: 0.0035 },
  loaf: { under: 'cup' }, eel_pie: { under: 'cup' }, fresh_fish: { under: 'tray' }, salted_fish: { under: 'tray' }, smoked_fish: { under: 'tray' },
  lockpick: { under: 'tray' }, padlock: { under: 'cup' },
  ...Object.fromEntries(Object.keys(KEEPSAKES).map((k) => [k, { under: 'tray' }])),
};
/** Things too thin for the least a physics box can be: its half size, and how high over what it lies on the middle of the thing is drawn (D-158). */
const THIN = { lockpick: [[0.0085, 0.006, 0.042], 0.0042] };
/** A loose tableware item, centred on its middle, and its half size (for its physics box). */
export const TABLEWARE = Object.keys(KINDS);
export function tableware(kind) {
  const inner = KINDS[kind]();
  const b = new THREE.Box3().setFromObject(inner), c = b.getCenter(new THREE.Vector3()), s = b.getSize(new THREE.Vector3());
  inner.position.sub(c);
  const g = new THREE.Group(); g.name = kind; g.add(inner); if (THIN[kind]) inner.position.y -= THIN[kind][0][1] - THIN[kind][1];
  const H = HOLDS[kind];
  if (H?.bar) g.userData.hold = { at: [H.bar[0] - c.x, H.bar[1] - c.y, -c.z], palm: [1, 0, 0], fingers: [0, 0, -1], tube: H.tube, pose: 'handle', off: 0.017, along: 0.088, turn: H.turn };
  else if (H?.bail) g.userData.hold = { at: [H.bail[0] - c.x, H.bail[1] - c.y, -c.z], palm: [0, 1, 0], fingers: [0, 0, -1], tube: H.tube, pose: 'hook', off: 0, along: 0.088, turn: 0.64, lift: 0.05 };
  else if (H?.under) g.userData.hold = { at: [0.014, -s.y / 2, 0.004], palm: [0, -1, 0], fingers: [-0.42, 0, -0.91], tube: 0.012, pose: H.under, off: 0, along: 0.075, turn: 0 };
  return { mesh: g, half: THIN[kind] ? [...THIN[kind][0]] : [Math.max(s.x / 2, 0.02), Math.max(s.y / 2, 0.01), Math.max(s.z / 2, 0.02)] };
}

/** Outdoor bench from Matt's picture (art/buildings/bench.jpg): heavy weathered timbers, four seat slats, three
 *  back boards, armrests, three pairs of legs with cross braces, sage-painted iron straps, a couple of patches.
 *  Seat 45 cm high, 1.9 m long (two people), faces +z. */
export function makeParkBench() {
  const g = new THREE.Group(); g.name = 'park_bench';
  const t = M.woodTop(), dark = M.barrelWood();
  for (const [i, z] of [-0.18, -0.06, 0.06, 0.18].entries()) add(g, box(1.9, 0.05, 0.11, i % 2 ? t : dark, { tile: 1.6, pos: [0, 0.425, z] }));
  for (const x of [-0.85, 0, 0.85]) {
    leg(g, 0.1, 0.4, x, 0.16, dark);
    const back = add(g, box(0.1, 0.98, 0.1, dark, { tile: 1.6, swap: true, pos: [x, 0.49, -0.24] }));
    back.rotation.x = -0.08;
    add(g, box(0.09, 0.08, 0.52, t, { tile: 1.6, pos: [x, 0.36, -0.03] }));
    add(g, box(0.12, 0.1, 0.03, M.rust(), { pos: [x, 0.36, 0.23] }));                               // iron strap
  }
  for (const s of [-1, 1]) {
    add(g, box(0.07, 0.07, 0.45, M.sage(), { tile: 1.6, pos: [s * 0.85, 0.12, -0.03] }));           // painted side stretchers
    const brace = add(g, box(0.9, 0.06, 0.06, dark, { pos: [s * 0.43, 0.2, -0.02] }));
    brace.rotation.z = s * 0.22;
    add(g, box(0.1, 0.06, 0.52, t, { tile: 1.6, pos: [s * 0.98, 0.66, 0.0] }));                     // armrest
    add(g, box(0.08, 0.22, 0.08, M.sage(), { tile: 1.6, swap: true, pos: [s * 0.98, 0.54, 0.17] }));
  }
  for (const [y, w] of [[0.6, 1.95], [0.76, 2.0], [0.93, 1.95]]) {
    const b = add(g, box(w, 0.14, 0.05, y === 0.76 ? t : dark, { tile: 1.6, pos: [0, y, -0.29 - (y - 0.6) * 0.08] }));
    b.rotation.x = -0.08;
  }
  for (const [x, y, w, h, r] of [[-0.42, 0.72, 0.22, 0.12, 0.15], [-0.6, 0.7, 0.1, 0.24, -0.1], [0.62, 0.7, 0.12, 0.22, 0.05]]) {
    add(g, box(w, h, 0.02, M.bleached(), { pos: [x, y, -0.25], rot: [-0.08, 0, r] }));                // nailed-on patches
  }
  return g;
}

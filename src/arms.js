// Everything a hand can fight with, and the torch (phase 4, build B, D-141). One table for the lot, yours or anybody's: how it is held, how long it
// is, how it is swung, what it is worn by. What a blow of it does is src/combat.js (WEAPONS); the shapes of the swings are src/blows.js.
//
// The nine that came with build B and the torch are made from Matt's pictures (art/weapons, sheets 1 and 2) by tools/make_arms.py: their paint is one picture,
// public/assets/props/arms.jpg, on one material, and their shapes are src/data/arms.json. +y runs up a weapon from the middle of the right fist, which is at the
// origin; +z is the way it is swung (an edge, the point of a hook, the flat of the shovel).
import * as THREE from 'three';
import MADE from './data/arms.json';

/**
 * r        how thick what the hand is round is (radius, m)
 * reach    metres up it from the fist to where it meets somebody; ahead: how far toward the way it is swung that is; tip: metres to its far end; foot: to the near one
 * from     metres from your eyes to where it lands with the arm out (BARHAND.reach was this, for the pry bar); stand: metres, middle to middle, you and others fight at with it
 * way      which swings it has (SWINGS, src/blows.js): 'swing' (one hand), 'knife', 'two' (both hands), 'pole' (both hands, held like a spear)
 * off      with both hands: metres up it from the right hand to the left one, held ready [the nearest it may come, the furthest]; a minus: below it
 * roll     how far the fist turns over so that its edge, its point or its flat leads in a blow from the side (0: it is the same all round, or was drawn so)
 * show     how far it is turned over held ready, so that its shape is seen and not only its edge
 * wear     how much of it is worn away by a blow that lands, in hundredths of the whole (src/wear.js)
 * sound    what it sounds like landing, stopped, and on the ground
 * half     lying about: half its length, its height and its width; flat: which way it lies ('side': on its flat side; 'round'; 'face': the shovel)
 */
const row = (o) => ({ way: 'swing', ahead: 0, off: null, roll: 0, wear: 0.5, sound: ['barHit', 'barBlock', 'barDrop'], flat: 'side', ...o });
export const ARMS = {
  pry_bar: row({ r: 0.0165, reach: 0.385, ahead: 0.02, tip: 0.4, foot: -0.165, from: 0.7, stand: 1.4, wear: 0.3 }),
  machete: row({ roll: 0.85, r: 0.0165, reach: 0.385, tip: 0.582, foot: -0.068, from: 0.7, stand: 1.4, wear: 0.55 }),
  watch_club: row({ r: 0.0165, reach: 0.385, tip: 0.475, foot: -0.075, from: 0.7, stand: 1.4, wear: 0.45, sound: ['woodHit', 'woodBlock', 'woodDrop'], half: [0.275, 0.034, 0.034], flat: 'round' }),
  gutting_knife: row({ way: 'knife', roll: 0.6, r: 0.0125, reach: 0.15, tip: 0.194, foot: -0.054, from: 0.62, stand: 1.27, wear: 0.6, sound: ['knifeHit', 'barBlock', 'barDrop'], half: [0.124, 0.011, 0.018] }),
  boat_hook: row({ way: 'pole', r: 0.0148, reach: 1.24, tip: 1.294, foot: -0.489, from: 1.42, stand: 2.0, off: [0.16, 0.5], wear: 0.45, half: [0.89, 0.02, 0.05] }),
  gaff: row({ roll: 0.9, show: 0.4, r: 0.015, reach: 0.66, ahead: 0.05, tip: 0.787, foot: -0.095, from: 0.9, stand: 1.56, wear: 0.45, half: [0.44, 0.02, 0.08] }),
  sickle: row({ roll: 0.95, show: 0.55, r: 0.0165, reach: 0.27, ahead: -0.02, tip: 0.353, foot: -0.091, from: 0.64, stand: 1.33, wear: 0.65, half: [0.222, 0.018, 0.085] }),
  shovel: row({ way: 'two', roll: 0.8, r: 0.0152, reach: 0.44, tip: 0.593, foot: -0.439, from: 0.76, stand: 1.5, off: [-0.23, -0.23], wear: 0.35, sound: ['shovelHit', 'barBlock', 'barDrop'], half: [0.516, 0.024, 0.132], flat: 'face' }),
  belaying_pin: row({ r: 0.018, reach: 0.26, tip: 0.335, foot: -0.06, from: 0.62, stand: 1.3, wear: 0.45, sound: ['woodHit', 'woodBlock', 'woodDrop'], half: [0.198, 0.019, 0.019], flat: 'round' }),
  pipe: row({ roll: 0.6, show: 0.4, r: 0.0172, reach: 0.53, ahead: 0.02, tip: 0.605, foot: -0.086, from: 0.82, stand: 1.48, wear: 0.25, sound: ['pipeHit', 'barBlock', 'barDrop'], half: [0.346, 0.024, 0.035] }),
  baton: row({ r: 0.0175, reach: 0.42, tip: 0.514, foot: -0.078, from: 0.72, stand: 1.42, wear: 0.15, sound: ['woodHit', 'barBlock', 'woodDrop'], half: [0.296, 0.018, 0.018], flat: 'round' }),
  limb: row({ r: 0.0165, reach: 0.3, tip: 0.5, foot: -0.05, from: 0.7, stand: 1.4, wear: 0 }),
};
/** The torch: carried in the left hand as a light, and never swung (src/torch.js). flame: metres up it to the middle of its rags. */
export const TORCH = { r: 0.0165, foot: -0.08, tip: 0.414, flame: 0.31, half: [0.247, 0.029, 0.029] };
/** What a pack can hold to fight with, in the order the wheel first puts them (guns are GUNS, src/combat.js). */
export const HAND_WEAPONS = ['pry_bar', 'machete', 'gutting_knife', 'boat_hook', 'gaff', 'sickle', 'shovel', 'belaying_pin', 'watch_club', 'pipe', 'baton'];
/** What a weapon sounds like: landing on somebody, stopped by `other` (wood on wood is wood, anything else is the harder of the two), and coming down on the ground. */
export const landSound = (kind) => (ARMS[kind] || ARMS.pry_bar).sound[0];
export const stopSound = (kind, other = null) => { const a = (ARMS[kind] || ARMS.pry_bar).sound[1], b = other && ARMS[other] ? ARMS[other].sound[1] : a; return a === 'woodBlock' || b === 'woodBlock' ? 'woodBlock' : a; };
export const dropSound = (kind) => (kind === 'torch' ? 'woodDrop' : ARMS[kind]?.sound[2] || null);
export const armOf = (kind) => ARMS[kind] || ARMS.pry_bar;
export const bothHands = (kind) => !!ARMS[kind]?.off;

let mat = null; const shapes = {};
/** The one paint of all of them. */
function paint() {
  if (mat) return mat; const t = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'assets/props/arms.jpg'); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  mat = new THREE.MeshPhongMaterial({ map: t, specular: 0x2e2e2e, shininess: 26 }); mat.name = 'arms'; return mat;
}
/** The shape of `kind`, as tools/make_arms.py made it: every face flat, as the game's other weapons are. */
export function armShape(kind) {
  if (shapes[kind]) return shapes[kind]; const { v, f } = MADE[kind], pos = new Float32Array(f.length * 3), uv = new Float32Array(f.length * 2);
  f.forEach((i, k) => { for (let q = 0; q < 3; q++) pos[k * 3 + q] = v[i * 5 + q] / 1e4; uv[k * 2] = v[i * 5 + 3] / 4096; uv[k * 2 + 1] = v[i * 5 + 4] / 4096; });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return (shapes[kind] = g);
}
export const made = (kind) => !!MADE[kind];
/** One to put in the world, the fist at the origin. */
export function armMesh(kind) { const m = new THREE.Mesh(armShape(kind), paint()); m.castShadow = true; m.name = kind; return m; }

const LIE = { side: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]], round: [[0, 1, 0], [-1, 0, 0], [0, 0, 1]], face: [[0, 0, -1], [-1, 0, 0], [0, 1, 0]] };
/** One to lie about, its middle at the origin, on its side: { mesh, half } as src/area.js wants a loose thing. `shape`: a weapon made elsewhere (the watch's club). */
export function looseArm(kind, shape = null) {
  const A = kind === 'torch' ? { ...TORCH, flat: 'round' } : ARMS[kind], g = new THREE.Group(), m = shape || armMesh(kind), mid = (A.tip + A.foot) / 2; g.name = kind; g.add(m);
  // (Along x, its far end toward -x, as the pry bar and the machete lie.)
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(...LIE[A.flat].map((a) => new THREE.Vector3(...a)))); m.position.set(mid, 0, 0);
  // (Picked up to be thrown, it is held where it is held to fight with.)
  if (kind === 'torch') {
    // (A torch is held up, and in either hand: `left` is the left one's. D-141.)
    const up = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(-1, 0, 0), new THREE.Vector3(0, 0.965, -0.26).normalize()), back = up.clone().invert(), own = (x, y, z) => new THREE.Vector3(x, y, z).applyQuaternion(back).toArray();
    g.userData.hold = { at: [mid, 0, 0], palm: own(0.94, 0.05, 0.34), fingers: own(-0.34, 0.12, -0.94), left: { palm: own(-0.94, 0.05, 0.34), fingers: own(0.34, 0.12, -0.94) }, tube: A.r, pose: 'round', off: 0, along: 0.095, turn: 0, tilt: up, reach: 0.5, lefty: true, aside: [0.24, -0.29], lift: -0.085 };
  } else g.userData.hold = { at: [mid, 0, 0], palm: [0, 1, 0], fingers: [0, 0, -1], tube: A.r, pose: 'round', off: 0, along: 0.095, turn: 0.2, lift: 0.02 };
  return { mesh: g, half: A.half };
}

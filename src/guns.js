// Every gun there is (phase 4, build C, D-142; the plan is D-139): how each is held, how it is loaded, what moves on it, and its shape. What a shot of
// it does is GUNS (src/combat.js); your own hands on one are src/gunhold.js; the revolver's cylinder is src/gun.js, which came first (D-080).
//
// The eight new ones are made from Matt's pictures (art/weapons, sheets 3 and 4, and the Company's pistol) by tools/make_guns.py: their paint is two
// pictures, public/assets/props/guns_long.jpg and guns_short.jpg, each on one material, and their shapes are src/data/guns.json. A gun lies as the
// revolver does: the middle of the right hand at the origin, the barrel along -z, +y up.
import * as THREE from 'three';
import MADE from './data/guns.json';
import { gunMesh, gunInfo, gunPaint } from './gun.js';
import { SHOTGUN, SHOTGUN_PIN, shotgunMesh, shotgunPart } from './gear.js';

/** In the order the wheel first puts them. */
export const GUN_KINDS = ['revolver', 'shotgun', 'hunting_rifle', 'lever_rifle', 'sawed_off', 'homemade_gun', 'speargun', 'flare_gun', 'company_pistol', 'watch_shotgun'];      // (the last: the one the watch have, if it is taken from them. Its shape and its paint are src/gear.js's, so that it is the same gun on Gus's back, lying by him and in your hands: D-152)
export const isGun = (kind) => GUN_KINDS.includes(kind);

/**
 * two     it takes both hands (nothing else fits in the left one); stock: it goes to the shoulder, so the hand is round its wrist and not a grip
 * hip     where the right hand has it, in the view's own right, up and forward (metres from your eyes); near: how far ahead of your eyes it is with the sights up; over: how far over it you look, for one with no sights to speak of
 * hold    where along it the left hand is under it (metres ahead of the right: no further than an arm goes)
 * load    how it is loaded: 'wheel' (the revolver), 'break' (it breaks open), 'bolt', 'lever', 'door' (the homemade gun's), 'spear', 'mag'
 * at      where it is brought to be loaded, and how it is turned: tip (its end up), roll (its top toward your left), turn (its end to your left), radians
 * open    how far its barrels go down (radians), for one that breaks
 * kick    how far a shot throws its end up (radians), and it back (metres); jolt: how hard it knocks your view, and flash: how big it is, beside the revolver's
 * fov     how far your eyes narrow to the sights (degrees; 70 at rest)
 * half    lying about: half its height, thickness and length
 */
const row = (o) => ({ over: 0, fov: 54, jolt: 1, two: false, stock: false, load: 'break', open: 0, kick: [0.3, 0.05], flash: 1, near: 0.34, ...o });
export const HELD = {
  revolver: row({ load: 'wheel', hip: [0.19, -0.2, 0.42], half: [0.07, 0.02, 0.13] }),
  shotgun: row({ hold: -0.25, jolt: 1.7, two: true, stock: true, hip: [0.14, -0.205, 0.21], near: 0.125, over: 0.012, at: [0.12, -0.23, 0.27, -0.05, 0.1, 0.42], open: 0.62, kick: [0.24, 0.075], flash: 2.2, half: [0.121, 0.026, 0.55] }),
  hunting_rifle: row({ hold: -0.26, jolt: 1.6, two: true, stock: true, load: 'bolt', fov: 44, hip: [0.14, -0.205, 0.21], near: 0.125, at: [0.09, -0.23, 0.26, 0.02, 0.35, 0.3], kick: [0.2, 0.07], flash: 1.7, half: [0.104, 0.024, 0.575] }),
  lever_rifle: row({ hold: -0.25, jolt: 1.1, two: true, stock: true, load: 'lever', fov: 50, hip: [0.14, -0.2, 0.22], near: 0.13, at: [0.1, -0.165, 0.3, 0.02, 0.7, 0.3], kick: [0.15, 0.045], flash: 1.2, half: [0.102, 0.019, 0.474] }),
  sawed_off: row({ jolt: 2.0, hip: [0.18, -0.2, 0.4], near: 0.35, over: 0.012, at: [0.1, -0.21, 0.36, -0.1, 0.15, 0.5], open: 0.66, kick: [0.5, 0.09], flash: 2.4, half: [0.087, 0.026, 0.239] }),
  homemade_gun: row({ jolt: 2.1, load: 'door', hip: [0.18, -0.2, 0.41], near: 0.36, over: 0.012, at: [0.08, -0.17, 0.34, 0.0, 0.85, 0.6], kick: [0.55, 0.08], flash: 2.6, half: [0.075, 0.028, 0.172] }),
  speargun: row({ hold: -0.24, jolt: 0.25, two: true, load: 'spear', hip: [0.155, -0.205, 0.25], near: 0.2, over: 0.034, at: [0.11, -0.52, 0.09, 1.17, 0.1, 0.3], kick: [0.05, 0.03], flash: 0, half: [0.083, 0.024, 0.473] }),
  flare_gun: row({ jolt: 0.9, hip: [0.185, -0.2, 0.42], near: 0.38, at: [0.09, -0.18, 0.38, -0.05, 0.25, 0.6], open: 0.75, kick: [0.34, 0.05], flash: 1.8, half: [0.068, 0.0225, 0.11] }),
  watch_shotgun: row({ hold: -0.22, jolt: 1.8, two: true, stock: true, hip: [0.14, -0.205, 0.21], near: 0.125, over: 0.012, at: [0.12, -0.23, 0.27, -0.05, 0.1, 0.42], open: 0.6, kick: [0.25, 0.078], flash: 2.2, half: [0.1, 0.026, 0.55] }),
  company_pistol: row({ jolt: 0.65, load: 'mag', hip: [0.19, -0.2, 0.42], near: 0.36, at: [0.09, -0.15, 0.38, 0.35, 0.3, 0.6], kick: [0.2, 0.035], flash: 0.8, half: [0.069, 0.02, 0.1] }),
};
export const holdOf = (kind) => HELD[kind] || HELD.revolver;
/** Both hands are on it. */
export const longGun = (kind) => !!HELD[kind]?.two;

const V = (a) => new THREE.Vector3(...a);
const own = { watch_shotgun: { muzzle: SHOTGUN.muzzle.clone(), sight: 0.0875, fore: V([0, 0.0055, -0.31]), butt: V([0, -0.06, SHOTGUN.butt - 0.004]), pin: V(SHOTGUN_PIN) } };
/** Places on a gun, in its own space. muzzle: the end of its barrel; sight: how high its sights are; fore: where the left hand goes; butt: the end of its stock. */
export function placesOn(kind) {
  if (own[kind]) return own[kind]; const M = MADE[kind];
  if (kind === 'revolver') return { muzzle: gunInfo.muzzle, sight: 0.098, fore: null, butt: null };
  return (own[kind] = { muzzle: V(M.muzzle), sight: M.sight, fore: M.fore ? V(M.fore) : null, butt: M.butt ? V(M.butt) : null, pin: M.parts.barrels ? V(M.parts.barrels.at) : M.parts.barrel ? V(M.parts.barrel.at) : null });
}
/** The three places a part can be fitted to any gun, one day (phase 7): the end of its barrel, its top, and its stock or grip. */
export const spotsOn = (kind) => { const P = placesOn(kind); return { muzzle: P.muzzle.clone(), top: new THREE.Vector3(0, P.sight - 0.012, P.muzzle.z * 0.3), stock: P.butt ? P.butt.clone() : new THREE.Vector3(0, -0.04, 0.012) }; };

const shapes = {};
const flat = (list) => {
  let n = 0; for (const [p] of list) n += p.f.length; const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2); let k = 0;
  for (const [p, at] of list) for (const i of p.f) { for (let q = 0; q < 3; q++) pos[k * 3 + q] = p.v[i * 5 + q] / 1e4 + at[q]; uv[k * 2] = p.v[i * 5 + 3] / 4096; uv[k * 2 + 1] = p.v[i * 5 + 4] / 4096; k++; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g;
};
const partShape = (kind, name) => (shapes[`${kind}.${name}`] ??= flat([[MADE[kind].parts[name], [0, 0, 0]]]));
/** One in one piece, as it is when nobody is working it: lying about, or in somebody else's hands. */
export function gunWhole(kind) {
  if (kind === 'revolver') return gunMesh(); if (kind === 'watch_shotgun') { const m = shotgunMesh(); m.name = kind; return m; }
  const M = MADE[kind], g = (shapes[kind] ??= flat(Object.entries(M.parts).filter(([k]) => k !== 'slack').map(([, p]) => [p, p.at]))), m = new THREE.Mesh(g, gunPaint(M.sheet)); m.castShadow = true; m.name = kind; return m;
}
/** One whose parts move, for your own hands: a group; what moves is set by `workGun`. */
export function gunParts(kind) {
  if (kind === 'revolver') return gunMesh();
  if (kind === 'watch_shotgun') { const g = new THREE.Group(), body = shotgunPart('body'), barrels = shotgunPart('barrels'); g.name = kind; barrels.position.fromArray(SHOTGUN_PIN); for (const [k, m] of [['body', body], ['barrels', barrels]]) { m.frustumCulled = false; m.name = `${kind}.${k}`; g.add(m); } g.userData.parts = { body, barrels }; g.userData.at = { body: V([0, 0, 0]), barrels: V(SHOTGUN_PIN) }; return g; }
  const M = MADE[kind], g = new THREE.Group(), P = {}; g.name = kind;
  for (const [k, p] of Object.entries(M.parts)) { const m = new THREE.Mesh(partShape(kind, k), gunPaint(M.sheet)); m.position.fromArray(p.at); m.castShadow = true; m.frustumCulled = false; m.name = `${kind}.${k}`; g.add(m); P[k] = m; }
  g.userData.parts = P; g.userData.at = Object.fromEntries(Object.entries(M.parts).map(([k, p]) => [k, V(p.at)])); return g;
}
/** What moves, and how far. bolt: [turned up 0 to 1, back 0 to 1]; spear: [in 0 to 1, or null: there is none]; mag: how far it is off (0 to 1), or null: not there. */
export const REST = { open: 0, bolt: [0, 0], lever: 0, hammer: 0, spear: 1, bands: 1, mag: 0, knob: 0 };
export const BOLT = { up: 1.15, back: 0.088, door: 0.05 };
const GRIP = new THREE.Vector3(0, -0.984, 0.177);          // (the way the pistol's grip runs, and its plate comes off)
export function workGun(g, kind, S = REST) {
  const P = g.userData.parts, A = g.userData.at; if (!P) return;
  const brl = P.barrels || P.barrel; if (brl) brl.rotation.x = -S.open;
  if (P.hammer) P.hammer.rotation.x = (S.hammer || 0) * 0.62;
  if (P.lever) P.lever.rotation.x = (S.lever || 0) * 0.98;
  if (P.bolt) { const door = kind === 'homemade_gun'; P.bolt.rotation.z = S.bolt[0] * (door ? 0.75 : BOLT.up); P.bolt.position.z = A.bolt.z + S.bolt[1] * (door ? BOLT.door : BOLT.back); }
  if (P.knob) P.knob.position.z = A.knob.z + (S.knob || 0) * 0.026;
  if (P.mag) { P.mag.visible = S.mag != null; if (S.mag != null) P.mag.position.copy(A.mag).addScaledVector(GRIP, S.mag * 0.085); }
  if (P.spear) { P.spear.visible = S.spear != null; if (S.spear != null) P.spear.position.z = A.spear.z - (1 - S.spear) * 0.42; P.bands.visible = S.bands > 0.5 && S.spear != null; P.slack.visible = !P.bands.visible; }
}
/** One to lie about, its middle at the origin, on its left side: { mesh, half } as src/area.js wants a loose thing. */
export function looseGun(kind) {
  const H = HELD[kind], g = new THREE.Group(), m = gunWhole(kind); g.name = kind;
  m.geometry.computeBoundingBox(); const c = m.geometry.boundingBox.getCenter(new THREE.Vector3()); m.rotation.z = Math.PI / 2; m.position.set(c.y, 0, -c.z); g.add(m); return { mesh: g, half: H.half };
}

/** Held across you, or on the workbench, to be cleaned (src/body.js fixGoals): as a weapon there is measured. r: its barrel; tip: metres from the hand on it to its end; back: how far that hand is ahead of its grip. */
export const acrossOf = (kind) => { const back = HELD[kind].two ? 0.2 : kind === 'sawed_off' ? 0.12 : 0.02; return { r: 0.017, tip: -placesOn(kind).muzzle.z - back, back, gun: true }; };
/** It, laid out that way: its barrel along +y, its top toward +z. */
export function gunAcross(kind) {
  const g = new THREE.Group(), m = gunWhole(kind), A = acrossOf(kind); m.rotation.x = Math.PI / 2; m.position.set(0, -A.back, -(placesOn(kind).muzzle.y - 0.004)); m.traverse((o) => { o.frustumCulled = false; }); g.add(m); return g;
}

// The pry bar (phase 4, build 3, D-133): the first weapon held in the hand, made in code from Matt's picture
// (art/weapons/pry-bar.jpg): 60 cm of six-sided steel, a chisel at one end, a hook with two claws at the other, and a
// rag wound round it to hold it by. Its paint is the picture's own, laid out straight by tools/make_pry_bar.py.
// One shape for every bar there is: yours, the drifter's, one lying about. +y runs up it to the hook, the hook and its
// claws are toward +z, and the middle of the fist that holds it is at the origin.
import * as THREE from 'three';
import { rodIn } from './hands.js';

/** r: how thick what the hand is round is (radius); head: where a swing meets something (the back of the hook: up, ahead); tip: the chisel's end; reach: metres from the fist to the head. */
export const BAR = { r: 0.0165, head: [0.385, 0.02], tip: -0.165, reach: 0.385, half: [0.03, 0.29, 0.075] };
const FROM = -0.165, TO = 0.548, BEND = 0.345, R = 0.05;
/** The middle line `s` metres along from the fist: [up, ahead, the way it runs (radians from straight up, toward ahead)]. */
function line(s) {
  if (s < -0.09) { const k = (-0.09 - s) / 0.075; return [s, -0.012 * k * k, 0.32 * k]; }
  if (s <= BEND) return [s, 0, 0];
  const a = (s - BEND) / R; if (a <= Math.PI) return [BEND + R * Math.sin(a), R - R * Math.cos(a), a];
  return [BEND - (s - BEND - Math.PI * R), 2 * R, Math.PI];
}
// s, half its width (across, x) and half its depth (toward the hook) there.
const SECTIONS = [[-0.165, 0.0185, 0.0012], [-0.147, 0.0185, 0.0045], [-0.118, 0.0165, 0.0095], [-0.094, 0.0125, 0.0122], [-0.0935, 0.0158, 0.0158], [-0.06, 0.0168, 0.0162], [-0.02, 0.0160, 0.0168], [0.03, 0.0168, 0.0160], [0.071, 0.0158, 0.0158],
  [0.0715, 0.0125, 0.0125], [0.2, 0.0125, 0.0125], [0.345, 0.0125, 0.0125], [0.371, 0.0125, 0.0122], [0.397, 0.0125, 0.0118], [0.424, 0.0125, 0.0115], [0.45, 0.0126, 0.0112], [0.476, 0.013, 0.0105], [0.502, 0.0155, 0.0092], [0.515, 0.0185, 0.008]];
const ACROSS = [0.06, 0.55, 0.95, 0.55, 0.06, 0.55, 0.06];         // (where round the bar each of its six edges is on the strip of paint)
let geo = null, mat = null, tex = null;
function shape() {
  const pos = [], uv = [], u = (s) => (s - FROM) / (TO - FROM);
  const ring = ([s, w, d], x0 = 0, k = 1) => { const [y, z, a] = line(s), c = Math.cos(a), n = Math.sin(a); return Array.from({ length: 7 }, (_, i) => { const t = Math.PI / 6 + (i % 6) * Math.PI / 3, x = Math.cos(t) * w * k * 1.1547 + x0, h = Math.sin(t) * d; return [x, y - n * h, z + c * h]; }); };
  const quad = (a, b, c, d, ua, ub, va, vb) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(ua, va, ua, vb, ub, vb, ua, va, ub, vb, ub, va); };
  const tube = (S, x0 = 0, k = 1, v = (q) => q) => { for (let j = 0; j + 1 < S.length; j++) { const A = ring(S[j], x0, k), B = ring(S[j + 1], x0, k); for (let i = 0; i < 6; i++) quad(A[i], A[i + 1], B[i + 1], B[i], u(S[j][0]), u(S[j + 1][0]), 1 - v(ACROSS[i]), 1 - v(ACROSS[i + 1])); } };
  const cap = (S, end, x0 = 0, k = 1) => { const P = ring(S, x0, k), a = u(S[0]); for (let i = 1; i < 5; i++) { const t = end ? [P[0], P[i], P[i + 1]] : [P[0], P[i + 1], P[i]]; pos.push(...t.flat()); uv.push(a, 0.3, a, 0.5, a, 0.7); } };
  tube(SECTIONS); cap(SECTIONS[0], false); cap(SECTIONS.at(-1), true);
  for (const g of [-1, 1]) { const S = [[0.513, 0.0082, 0.008], [0.53, 0.0072, 0.0058], [0.548, 0.0062, 0.0014]]; tube(S, g * 0.0115, 1, (q) => (g < 0 ? 0.08 + q * 0.3 : 0.62 + q * 0.3)); cap(S[2], true, g * 0.0115); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
  return g;
}
/** A pry bar to put in the world. */
export function barMesh() {
  if (!geo) {
    geo = shape(); tex = new THREE.TextureLoader().load(import.meta.env.BASE_URL + 'assets/props/pry_bar.jpg'); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    mat = new THREE.MeshPhongMaterial({ map: tex, specular: 0x4a4a4a, shininess: 28 }); mat.name = 'pry_bar';
  }
  const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.name = 'pry_bar';
  return m;
}
/** One to lie about, its middle at the origin, on its side: { mesh, half } as src/area.js wants a loose thing. */
export function looseBar() {
  const g = new THREE.Group(), m = barMesh(); g.name = 'pry_bar'; m.rotation.set(0, 0, Math.PI / 2); m.position.set(0.115, 0, -0.03); m.rotation.y = 0; g.add(m);
  // (Carried in the hand like any other small thing: round the rag, the hook up.)
  g.userData.hold = { at: [0.115, 0, -0.03], palm: [0, 1, 0], fingers: [0, 0, -1], tube: BAR.r, pose: 'round', off: 0, along: 0.095, turn: 0.2, lift: 0.02 };
  return { mesh: g, half: [0.285, 0.018, 0.055] };
}

const _x = new THREE.Vector3(), _m = new THREE.Matrix4();
/**
 * A bar in the right fist of somebody the clips move: a child of the hand's own bone, so it goes wherever the hand
 * does. fit: how that outfit's hand is drawn (hands.json: y along the fingers, z out of the palm), or null. hands:
 * the ones that close, in place of the drawn ones (src/hands.js, closingHands): the bar is in the right one.
 */
export function barInHand(hand, fit, scale = 1, hands = null) {
  if (hands) {
    const m = barMesh(), at = rodIn(BAR.r, hands.k); m.quaternion.setFromRotationMatrix(_m.makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0)));
    m.position.set(0, ...at); m.scale.setScalar(1 / (scale * hands.k)); hands.roots.r.add(m); return m;
  }
  const f = fit ? new THREE.Vector3(...fit.y) : new THREE.Vector3(0, -1, 0), n = fit ? new THREE.Vector3(...fit.z) : new THREE.Vector3(1, 0, 0);
  n.addScaledVector(f, -n.dot(f)).normalize();
  const up = new THREE.Vector3().crossVectors(f, n).normalize(), m = barMesh();                     // (the thumb's side of the fist: up the bar)
  // (+y up the bar, +z the way the knuckles lead.)
  m.quaternion.setFromRotationMatrix(_m.makeBasis(_x.crossVectors(up, f), up, f));
  m.position.copy(f).multiplyScalar(0.078).addScaledVector(n, 0.018); m.scale.setScalar(1 / scale);
  hand.add(m);
  return m;
}

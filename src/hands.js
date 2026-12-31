// The jointed hand (D-067): one hand with five fingers that bend, for the player's own body.
//
// The outfits' own hands are part of each outfit's one shape, fingers fused and half closed, with no joints. This
// hand is made by tools/make_hand.py (a palm, four fingers of three joints, a thumb of three; public/assets/
// characters/hand.glb) and coloured here: skin, a glove, or a fingerless glove. src/body.js puts one on each of your
// wrists in place of the outfit's drawn hand, in the size and place tools/hand_fit.py measured for that outfit.
//
// The hand's own space (the right hand; the left is its mirror image): +Y along the fingers, +X the thumb's side,
// +Z the palm's side. Its bones rest unturned; a pose is an angle for every joint about that joint's bending axis.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

let asset = null;       // { scene, info: hands.json, ring: each hand's own wrist (wristRing) }
export async function loadHands(base) {
  const [g, info] = await Promise.all([new GLTFLoader().loadAsync(`${base}characters/hand.glb`), fetch(`${base}characters/hands.json`).then((r) => r.json())]);
  asset = { scene: g.scene, info, ring: Object.fromEntries(['l', 'r'].map((k) => [k, wristRing(g.scene.getObjectByName('handmesh_' + k).geometry)])) };
  preparePoses(info);
  return asset;
}
export const handsInfo = () => asset?.info || null;

const FINGERS = ['index', 'middle', 'ring', 'pinky'];
const SPREAD = [1, 0.15, -0.6, -1];        // how much of the spread each finger takes, and which way (away from the middle finger)
/**
 * Poses, in the right hand's own space. f: for the index, middle, ring and little finger, the bend in degrees at the
 * knuckle, the middle joint and the end joint. spread: fingers apart, degrees. thumb: `to` is the way its first bone
 * points and `pad` the way the thumb's pad faces (the thumb bends that way); then the bend at its other two joints.
 */
export const HAND_POSES = {
  flat:    { f: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], spread: 3, thumb: { mcp: 0, ip: 0 } },
  // A hand with nothing to do: fingers a little curled, more towards the little finger, thumb in beside the palm.
  relaxed: { f: [[20, 28, 14], [24, 32, 16], [28, 36, 18], [32, 40, 20]], spread: 1, thumb: { to: [0.36, 0.85, 0.38], pad: [-0.6, 0.0, 0.8], mcp: 12, ip: 16 } },
  // Round something as wide as the hand can take (a mug held by its body): the thumb goes round the other side.
  // (D-090: the ring and little fingers closed further than the others, and their ends went into a bottle.)
  wide:    { f: [[40, 46, 26], [43, 48, 28], [41, 44, 24], [30, 30, 14]], spread: 2, thumb: { to: [0.32, 0.22, 0.92], pad: [-0.25, 0.95, -0.15], mcp: 10, ip: 18 } },
  // Round something the width of a bottle or a rail.
  grip:    { f: [[56, 70, 40], [58, 74, 42], [60, 76, 44], [64, 78, 46]], spread: 0, thumb: { to: [0.26, 0.38, 0.89], pad: [-0.4, 0.85, -0.25], mcp: 24, ip: 34 } },
  // A mug by its handle (D-090): the first two fingers through it and closed round its rod, the other two lying
  // under it towards the mug, the thumb laid along the top of it.
  handle:  { f: [[58, 104, 40], [58, 104, 40], [34, 40, 30], [40, 44, 32]], spread: 0, thumb: { to: [0.60, 0.76, 0.24], pad: [-0.85, 0.5, 0.15], mcp: 16, ip: 18 } },
  // Round a thin rail or a rung, the thumb under it.
  hook:    { f: [[72, 96, 62], [74, 98, 64], [76, 100, 66], [78, 100, 68]], spread: 0, thumb: { to: [0.16, 0.52, 0.84], pad: [-0.5, 0.75, -0.4], mcp: 34, ip: 46 } },
  // The thumb lies across the front of the closed fingers.
  fist:    { f: [[86, 106, 66], [88, 108, 68], [89, 108, 70], [90, 106, 72]], spread: -2, thumb: { to: [0.36, 0.69, 0.63], pad: [-0.93, 0.23, 0.28], mcp: 64, ip: 32 } },
  // Pressed flat against something: fingers back a little and apart.
  press:   { f: [[-8, 2, 0], [-8, 2, 0], [-8, 2, 0], [-8, 2, 0]], spread: 9, thumb: { to: [0.62, 0.78, 0.1], pad: [-0.5, 0.05, 0.86], mcp: 0, ip: 0 } },
  // Flat under a plate that lies on it (D-090): the thumb out to the side and a little down, so none of it is
  // above the palm to come up through the plate.
  tray:    { f: [[-4, 2, 0], [-4, 2, 0], [-4, 2, 0], [-4, 2, 0]], spread: 6, thumb: { to: [0.78, 0.62, -0.08], pad: [-0.3, 0.1, 0.95], mcp: 0, ip: 0 } },
  // A thin flat thing between the pads of the first finger and the thumb (D-158: tools/dev/pinch.mjs works it out). PINCH says where in the hand the thing then is.
  pinch:   { f: [[43, 60, 34], [53, 70, 40], [63, 82, 48], [71, 90, 54]], spread: 0, thumb: { to: [0.19, 1.13, 0.45], pad: [-0.39, 0.12, 0.87], mcp: 2, ip: 2 } },
  // Cupped, for pulling water or lying against a side.
  cup:     { f: [[14, 18, 10], [16, 20, 10], [18, 22, 12], [20, 24, 12]], spread: -3, thumb: { to: [0.42, 0.84, 0.34], pad: [-0.6, 0.0, 0.8], mcp: 6, ip: 8 } },
};
/** Where a pinched thing is in the right hand's own space, metres at size 1; and the two ways it can lie there: on past the ends of the fingers (`on`), or out at the thumb's side (`side`). */
export const PINCH = { at: [0.028, 0.1008, 0.0497], on: [0.42, 0.68, -0.6], side: [0.93, 0.27, -0.25] };
/** Where the middle of a rod of radius r lies in a hand that is round it, along the fingers from the wrist (metres at size 1). */
export const gripAlong = (r) => 0.085 + (0.04 - Math.min(0.04, r)) * 0.3;

const _x = new THREE.Vector3(), _m0 = new THREE.Matrix4(), _m1 = new THREE.Matrix4();
/** The turn of the thumb's first bone that takes it from the way it was built to a pose's `to` and `pad`. */
function thumbTurn(thumb, built) {
  const q = new THREE.Quaternion();
  if (!thumb.to) return q;
  const frame = (dir, pad, m) => { const d = new THREE.Vector3(...dir).normalize(), p = new THREE.Vector3(...pad); p.addScaledVector(d, -p.dot(d)).normalize(); return m.makeBasis(d, p, _x.crossVectors(d, p).clone()); };
  return q.setFromRotationMatrix(frame(thumb.to, thumb.pad, _m1).multiply(frame(built.dir, built.pad, _m0).invert()));
}
/** A pose made elsewhere (tools/dev/pinch.mjs), ready to be used. */
export const readyPose = (p) => { p.tq = thumbTurn(p.thumb, asset.info.hand.thumb); return p; };
function preparePoses(info) { for (const p of Object.values(HAND_POSES)) p.tq = thumbTurn(p.thumb, info.hand.thumb); }

/** A pose part-way between two (t from 0 to 1), into `out` (which may be `a`). */
export function mixPose(a, b, t, out = { f: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]], spread: 0, thumb: { mcp: 0, ip: 0 }, tq: new THREE.Quaternion() }) {
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) out.f[i][k] = a.f[i][k] + (b.f[i][k] - a.f[i][k]) * t;
  out.thumb.mcp = a.thumb.mcp + (b.thumb.mcp - a.thumb.mcp) * t; out.thumb.ip = a.thumb.ip + (b.thumb.ip - a.thumb.ip) * t;
  out.spread = a.spread + (b.spread - a.spread) * t;
  out.tq.copy(a.tq).slerp(b.tq, t);
  return out;
}

const RAD = Math.PI / 180, _q = new THREE.Quaternion();
const NAIL = new THREE.Color(1.0, 0.86, 0.8);

let stood = null;
/** Your own hands' paint, for `stand` (src/ready.js): plain, and with a tattoo or a scar on it. (A place can have loaded before you have hands.) */
export function handReady(stand) {
  if (!stood) {
    const h = makeHand('l'), g = h.mesh.geometry.clone(), t = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); t.needsUpdate = true; g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    stood = [[h.mesh.material, h.mesh.geometry], [new THREE.MeshLambertMaterial({ vertexColors: true, map: t }), g]];
  }
  for (const [m, g] of stood) stand(m, g, true);
}
/**
 * A glove on the jointed hand (build D, D-148), painted from its flat sheet, which was drawn over this very hand laid flat, both sides of it.
 * px: the sheet's pixels to a metre of hand, and how large it is; wrist: the row the wrist joint is on; back, palm: the columns the middle of
 * the hand is on, seen from each side; out: how far outside the skin the leather is; hem: how dark the edge of it is where the fingers come out.
 */
const GLOVE = { px: 5900, wide: 2496, high: 1664, wrist: 1190, back: 695, palm: 1801, out: 0.0025, hem: 0.3 };
/** `geo` (a hand's own copy of its shape) with a glove on: a point is on the back of the sheet or on the palm of it, or is bare skin. */
function gloved(geo, side, cut, colour) {
  const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, idx = geo.index.array, m = side === 'l' ? -1 : 1;
  const names = Object.keys(geo.attributes), out = Object.fromEntries(names.map((n) => [n, []])), uv = [], index = [], seen = new Map(), col = new THREE.Color();
  const point = (v, how) => {                         // how: 0 skin, 1 the back, 2 the palm, 3 the glove's hem, outside; 4 the same, inside
    const key = v * 5 + how; let j = seen.get(key); if (j !== undefined) return j; j = uv.length / 2; seen.set(key, j);
    const k = how && how < 4 ? GLOVE.out : 0, part = Math.round(C.getX(v) * 8), shade = C.getY(v), x = P.getX(v) * m, front = how === 2 || (how > 2 && N.getZ(v) > 0);
    for (const n of names) { const a = geo.attributes[n]; for (let q = 0; q < a.itemSize; q++) out[n].push(n === 'position' ? P.getComponent(v, q) + N.getComponent(v, q) * k : n === 'color' ? 0 : a.getComponent(v, q)); }
    if (how === 0) colour(col, part, shade); else col.setScalar(shade * (how > 2 ? GLOVE.hem : 1)); out.color.splice(-3, 3, col.r, col.g, col.b);
    if (how) uv.push(((front ? GLOVE.palm : GLOVE.back) + (front ? 1 : -1) * x * GLOVE.px) / GLOVE.wide, (GLOVE.wrist - P.getY(v) * GLOVE.px) / GLOVE.high); else uv.push(0.5, 0.25);      // (the sheet is white there)
    return j;
  };
  const on = (t) => !cut || [0, 1, 2].every((k) => Math.round(C.getX(idx[t + k]) * 8) <= 1), bareEdge = new Set();
  for (let t = 0; t < idx.length; t += 3) if (!on(t)) for (let k = 0; k < 3; k++) bareEdge.add(idx[t + k] + ',' + idx[t + (k + 1) % 3]);
  for (let t = 0; t < idx.length; t += 3) {
    const v = [idx[t], idx[t + 1], idx[t + 2]]; if (!on(t)) { index.push(...v.map((i) => point(i, 0))); continue; }
    const how = v.reduce((z, i) => z + N.getZ(i), 0) > 0 ? 2 : 1; index.push(...v.map((i) => point(i, how)));
    // (Where the fingers come out of it, the leather's thickness.)
    for (let k = 0; k < 3; k++) { const a = v[k], b = v[(k + 1) % 3]; if (!bareEdge.has(b + ',' + a)) continue; const A = point(a, 3), B = point(b, 3), c = point(a, 4), d = point(b, 4); index.push(B, A, c, B, c, d); }
  }
  for (const n of names) { const a = geo.attributes[n]; geo.setAttribute(n, new THREE.BufferAttribute(n === 'color' ? new Float32Array(out[n]) : new a.array.constructor(out[n]), a.itemSize, a.normalized && n !== 'color')); }
  geo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2)); geo.setIndex(index);
}
/**
 * One hand. side: 'l' or 'r'. mode: 'bare' (skin), 'glove', or 'fingerless' (a glove to the middle of the fingers).
 * skin, glove: THREE.Color. sheet: the glove's own picture (src/base.js gloveSheet) in place of a plain colour. Returns { root, anchor, mesh, pose(p), dispose() }: add `root` (the wrist joint) to the
 * bone the hand hangs from, `anchor` to the forearm bone at the wrist, turned and sized as `root` is (the hand's wrist
 * end follows it, so the wrist bends smoothly), and `mesh` anywhere in the same scene.
 */
export function makeHand(side, { mode = 'bare', skin = new THREE.Color(0xc9906c), glove = new THREE.Color(0x5a4a3a), sheet = null } = {}) {
  const copy = SkeletonUtils.clone(asset.scene);
  const root = copy.getObjectByName('jhand_' + side), anchor = copy.getObjectByName('jforearm_' + side), mesh = copy.getObjectByName('handmesh_' + side);
  root.removeFromParent(); anchor.removeFromParent(); mesh.removeFromParent();
  // Colours: each point says which part of the hand it is on and how light it is drawn (tools/make_hand.py).
  const geo = mesh.geometry.clone(), c = geo.attributes.color, col = new THREE.Color();
  const nail = skin.clone().lerp(skin.clone().multiply(NAIL).multiplyScalar(1.22), 0.8);
  const bareOf = (out, part, shade) => out.copy(part === 4 ? nail : skin).multiplyScalar(shade);
  if (sheet && mode !== 'bare') gloved(geo, side, mode === 'fingerless', bareOf);
  else for (let i = 0; i < c.count; i++) {
    const part = Math.round(c.getX(i) * 8), shade = c.getY(i);
    if (mode === 'glove' || (mode === 'fingerless' && part <= 1)) col.copy(glove).multiplyScalar(shade); else bareOf(col, part, shade);
    c.setXYZ(i, col.r, col.g, col.b);
  }
  mesh.geometry = geo;
  mesh.material = new THREE.MeshLambertMaterial({ vertexColors: true, map: mode === 'bare' ? null : sheet });
  mesh.frustumCulled = false; mesh.castShadow = true;
  const bones = {}; root.traverse((o) => { bones[o.name.replace(/_[lr]$/, '')] = o; });
  const ax = Object.fromEntries(Object.entries(asset.info.hand.axes[side]).map(([k, v]) => [k, new THREE.Vector3(...v)]));
  const mirror = side === 'l';
  const pose = (p) => {
    FINGERS.forEach((name, i) => {
      for (let k = 0; k < 3; k++) {
        const b = bones[`${name}_0${k + 1}`];
        b.quaternion.setFromAxisAngle(ax[`${name}_0${k + 1}`], p.f[i][k] * RAD);
        if (k === 0) b.quaternion.premultiply(_q.setFromAxisAngle(ax[`${name}_01_spread`], p.spread * SPREAD[i] * RAD));
      }
    });
    // (The left hand is the right one's mirror image: the same turn seen in a mirror.)
    const t = bones.thumb_01.quaternion.copy(p.tq); if (mirror) t.set(t.x, -t.y, -t.z, t.w);
    bones.thumb_02.quaternion.setFromAxisAngle(ax.thumb_02, p.thumb.mcp * RAD);
    bones.thumb_03.quaternion.setFromAxisAngle(ax.thumb_03, p.thumb.ip * RAD);
  };
  pose(HAND_POSES.relaxed);
  /** A tattoo or a scar on the back of it (src/base.js handMark): laid flat on it, its foot to the wrist. */
  const mark = (tex, w, h) => {
    const P = geo.attributes.position, N = geo.attributes.normal, uv = new Float32Array(P.count * 2);
    for (let i = 0; i < P.count; i++) { const back = N.getZ(i) < -0.15; uv[i * 2] = back ? P.getX(i) / w + 0.5 : 0; uv[i * 2 + 1] = back ? 0.5 - (P.getY(i) - 0.058) / h : 0; }
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); mesh.material.map = tex; mesh.material.color.setScalar(1.992); mesh.material.needsUpdate = true; mesh.userData.mark = tex;
  };
  return { side, root, anchor, mesh, bones, pose, mark, dispose() { mesh.userData.mark?.dispose(); root.removeFromParent(); anchor.removeFromParent(); mesh.removeFromParent(); geo.dispose(); mesh.material.dispose(); mesh.skeleton.dispose(); } };
}

const CUT = 0.010;       // the outfit's drawn hand is taken off this far past the wrist joint; the jointed hand covers the end
/**
 * The outfit's own drawn hands taken off a body (its shape copied first: the shape is shared by everybody in that outfit).
 * The outfits' weights fade from forearm to hand along the arm, so "moves with the hand bone" does not say what is
 * hand: a cuff's end moves with it too. What is hand is said by where it is: past the wrist and no wider than a
 * wrist (WRIST), or further past it than any cuff reaches (PAST). Those points are drawn in to the middle of the
 * wrist, inside the jointed hand, so the cuff's end closes round the new wrist like the inside of a sleeve instead
 * of ending in a torn edge. Everything left that moved with the hand bone now goes with the forearm alone, and keeps
 * its shape when the wrist bends inside it. Returns the new shape.
 * sides: which hands; posed: the clips have moved the body already (a townsperson who takes up a bar): its drawn pose is taken.
 */
const WRIST = 0.045, PAST = 0.03;
const WRISTED = { from: -0.13, near: -0.058, past: -0.034, ring: 0.0012, in: 0.6 };      // (a bare arm: metres from the wrist joint, down the hand; the ring that far past the jointed hand's own end)
/**
 * The jointed hand's own wrist, where it ends inside the forearm (metres at size 1): each point of that ring by its angle, how far out it is, and which way it faces.
 * Its end is closed with a flat lid, which had turned the ring's points back towards the elbow: they are faced straight out, as the arm that meets them is.
 */
function wristRing(geo) {
  const P = geo.attributes.position, N = geo.attributes.normal, out = []; let end = 0; for (let i = 0; i < P.count; i++) end = Math.min(end, P.getY(i));
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), z = P.getZ(i); if (P.getY(i) > end + 1e-4 || Math.hypot(x, z) < 0.01) continue; const n = Math.hypot(N.getX(i), N.getZ(i)) || 1; N.setXYZ(i, N.getX(i) / n, 0, N.getZ(i) / n);
    out.push({ t: Math.atan2(z, x), x, z, nx: N.getX(i), nz: N.getZ(i) });
  }
  out.sort((a, b) => a.t - b.t); out.end = end; return out;
}
/** Where that ring is, and faces, straight out along (x, z). */
function onRing(ring, x, z, out) {
  const t = Math.atan2(z, x); let i = ring.findIndex((q) => q.t > t); if (i < 0) i = 0; const b = ring[i], a = ring[(i + ring.length - 1) % ring.length], ex = b.x - a.x, ez = b.z - a.z, d = x * ez - z * ex;
  out.r = (a.x * ez - a.z * ex) / d; const k = Math.abs(ex) > Math.abs(ez) ? (x * out.r - a.x) / ex : (z * out.r - a.z) / ez; out.nx = a.nx + (b.nx - a.nx) * k; out.nz = a.nz + (b.nz - a.nz) * k; return out;
}
export function withoutHands(body, sides = ['l', 'r'], posed = false, fit = null) {
  const geo = body.geometry.clone(), pos = geo.attributes.position, nor = geo.attributes.normal, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const bones = body.skeleton.bones, gone = new Uint8Array(pos.count), p = new THREE.Vector3(), m = new THREE.Matrix4();
  // (Jonah's and Wren's sleeves are known for what they are: what has sleeves is on a page of the picture past the first, D-130.)
  const uv = geo.attributes.uv, own = !!geo.userData.sleeves, sleeve = (i) => uv.getX(i) > geo.userData.sleeves;
  // Where each bone puts a point of the drawn shape when nothing is turned (the body is in that pose when it is made).
  const S = bones.map((b, i) => posed ? new THREE.Matrix4() : new THREE.Matrix4().multiplyMatrices(b.matrixWorld, body.skeleton.boneInverses[i]));
  const _n = new THREE.Vector3(), was = new THREE.Matrix4(), now = new THREE.Matrix4(), add = (M, A, w) => { for (let e = 0; e < 16; e++) M.elements[e] += A.elements[e] * w; };
  for (const s of sides) {
    const hi = bones.findIndex((b) => b.name === 'hand_' + s), li = bones.findIndex((b) => b.name === 'lowerarm_' + s);
    if (hi < 0 || li < 0) continue;
    // Where the wrist and elbow are in the shape's own (drawn) pose, from the skeleton's bind matrices.
    const H = new THREE.Vector3().setFromMatrixPosition(m.copy(body.skeleton.boneInverses[hi]).invert());
    const E = new THREE.Vector3().setFromMatrixPosition(m.copy(body.skeleton.boneInverses[li]).invert());
    const along = H.clone().sub(E).normalize();
    let long = false;
    if (own) {
      const at = (i) => { p.fromBufferAttribute(pos, i).sub(H); const a = p.dot(along); return p.addScaledVector(along, -a).length() < 0.09 ? a : -1; };
      // Inside a long sleeve the wrist is plain skin, as the jointed hand is: painted, the ball of the thumb's shadow showed as a dark notch at the cuff.
      for (let i = 0; i < pos.count && !long; i++) long = sleeve(i) && at(i) > -0.01;
      if (long) for (let i = 0; i < pos.count; i++) if (!sleeve(i) && at(i) > -0.09) uv.setXY(i, ...geo.userData.plain);
      // The cuff's edge is turned in by half a centimetre: its inner rim goes on in to the wrist, or with the hand bent back one saw past it out through the sleeve.
      if (long) {
        const side = new THREE.Vector3(0, 1, 0).cross(along).normalize(), up = along.clone().cross(side);
        for (const i of geo.userData.rim) if (at(i) > -0.03) {
          const t = Math.atan2(p.dot(up), p.dot(side)); p.copy(side).multiplyScalar(Math.cos(t) * 0.02).addScaledVector(up, Math.sin(t) * 0.016).addScaledVector(along, -0.02).add(H);
          pos.setXYZ(i, p.x, p.y, p.z); si.setXYZW(i, li, 0, 0, 0); sw.setXYZW(i, 1, 0, 0, 0);
        }
      }
    }
    // A bare forearm narrows into the jointed hand's own wrist and ends there in a clean ring, short of the joint: drawn a centimetre wider all round and
    // running on past it, its raw edge stood out in points whenever the hand was bent (Matt, Dec 27).
    const neat = own && !long && fit?.[s] && asset?.ring?.[s];
    if (neat) {
      const G = WRISTED, k = fit.scale || 1, y = new THREE.Vector3(...fit[s].y), z = new THREE.Vector3(...fit[s].z), R = m.copy(body.skeleton.boneInverses[hi]).invert(), X = new THREE.Vector3().crossVectors(y, z).transformDirection(R), Z = z.clone().transformDirection(R), Q = {}, end = neat.end * k + G.ring;
      for (let i = 0; i < pos.count; i++) {
        // (Of the arm alone: at rest it hangs beside the trousers.)
        let arm = 0; for (let q = 0; q < 4; q++) { const b = si.getComponent(i, q); if (b === hi || b === li) arm += sw.getComponent(i, q); } if (arm < 0.5 || sleeve(i)) continue;
        p.fromBufferAttribute(pos, i).sub(H); const a = p.dot(along); if (a < G.from) continue; p.addScaledVector(along, -a); const r = p.length();
        const x = p.dot(X) / (r || 1), q = p.dot(Z) / (r || 1), ring = onRing(neat, x, q, Q).r * k, f = THREE.MathUtils.smoothstep(a, G.from, G.near), tucked = a > G.past;
        _n.fromBufferAttribute(nor, i); if (f > 0) _n.multiplyScalar(1 - f).addScaledVector(X, Q.nx * f).addScaledVector(Z, Q.nz * f).normalize(); nor.setXYZ(i, _n.x, _n.y, _n.z);
        const far = tucked ? ring * G.in : r * (1 - f) + ring * f, on = tucked ? end + 0.008 : a > G.near ? end : a; p.copy(X).multiplyScalar(x * far).addScaledVector(Z, q * far).addScaledVector(along, on).add(H); pos.setXYZ(i, p.x, p.y, p.z);
        if (a > G.near) { si.setXYZW(i, li, 0, 0, 0); sw.setXYZW(i, 1, 0, 0, 0); } if (tucked) gone[i] = 1;
      }
    }
    for (let i = 0; i < pos.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === hi) w += sw.getComponent(i, k);
      if (w === 0) continue;
      p.fromBufferAttribute(pos, i).sub(H);
      const a = p.dot(along), wide = p.addScaledVector(along, -a).length();
      if (own ? a > (long ? -0.055 : CUT) && !sleeve(i) : w > 0.1 && (a > PAST || (a > CUT && wide < WRIST))) {
        gone[i] = 1;
        if (own) {                          // (a bare forearm goes on into the jointed hand, narrowing, so that the two meet in a clean line)
          // (In a long sleeve that is done out of sight: the jointed hand's own wrist reaches four centimetres back into it.)
          p.normalize(); if (long) nor.setXYZ(i, along.x, along.y, along.z); else nor.setXYZ(i, p.x, p.y, p.z);
          p.multiplyScalar(Math.min(wide, long ? 0.014 : 0.02)).addScaledVector(along, long ? -0.044 : 0.034).add(H); pos.setXYZ(i, p.x, p.y, p.z);
        } else { pos.setXYZ(i, H.x, H.y, H.z); nor.setXYZ(i, along.x, along.y, along.z); }
        si.setXYZW(i, li, 0, 0, 0); sw.setXYZW(i, 1, 0, 0, 0);
        continue;
      }
      // (The outfits are drawn with the wrist as the skeleton rests, but if one were not, the point is moved to
      // where the forearm bone puts it in the same place.)
      was.elements.fill(0); now.elements.fill(0);
      for (let k = 0; k < 4; k++) {
        const b = si.getComponent(i, k), x = sw.getComponent(i, k);
        add(was, S[b], x); add(now, S[b === hi ? li : b], x);
        if (b === hi) si.setComponent(i, k, li);
      }
      m.copy(now).invert().multiply(was);
      p.fromBufferAttribute(pos, i).applyMatrix4(m); pos.setXYZ(i, p.x, p.y, p.z);
      p.fromBufferAttribute(nor, i).transformDirection(m); nor.setXYZ(i, p.x, p.y, p.z);
    }
  }
  const idx = geo.index.array, keep = [];
  for (let t = 0; t < idx.length; t += 3) if (!(gone[idx[t]] && gone[idx[t + 1]] && gone[idx[t + 2]])) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  geo.setIndex(keep);
  return geo;
}

/**
 * Jointed hands on somebody the clips move, in place of the outfit's drawn ones: a townsperson's in a fight (D-133: the drawn
 * ones have no fingers, so a fist was an open hand and a bar only lay on it). Both hands are one drawing. body: their skinned
 * shape; B: their bones by name; look, skin: whose hands they are. Returns { mesh, shape (the body without its hands), roots
 * { l, r } (the wrists: what is in a hand goes on them), k (the hands' own size on that body), set(side, pose), tick(dt),
 * dispose() }, or null. The shape is made once for each outfit and build and shared by whoever wears it.
 */
const bare = new WeakMap(); let handMat = null;
/** Which way a hand is covered by the gloves a look has on, and their leather from a little way off. */
export const GLOVED = { work: 'glove', fingerless: 'fingerless' }; const LEATHER = new THREE.Color(0x5b3d28);
export function closingHands(body, B, look, skin) {
  const fit = asset?.info?.outfits?.[look?.outfit], own = body.userData.lods?.[0] || body.geometry; if (!fit?.l || !fit.r || !B.hand_l || !B.hand_r || !B.lowerarm_l || !B.lowerarm_r) return null;
  const glove = look.gloves ? LEATHER : new THREE.Color().setRGB(...(fit.glove[look.colour] || fit.glove[0]), THREE.SRGBColorSpace), mode = GLOVED[look.gloves] || fit.mode, H = {}, roots = {}, now = {};
  for (const s of ['l', 'r']) {
    const y = new THREE.Vector3(...fit[s].y), z = new THREE.Vector3(...fit[s].z), h = H[s] = makeHand(s, { mode, skin, glove }), hand = B['hand_' + s];
    h.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(y, z), y, z)); h.root.scale.setScalar(fit.scale);
    h.anchor.position.copy(hand.position); h.anchor.quaternion.copy(h.root.quaternion); h.anchor.scale.setScalar(fit.scale);
    hand.add(h.root); B['lowerarm_' + s].add(h.anchor); roots[s] = h.root;
    now[s] = { p: mixPose(HAND_POSES.relaxed, HAND_POSES.relaxed, 0), to: HAND_POSES.relaxed, name: 'relaxed', left: 0 };
  }
  const parts = [H.l.mesh, H.r.mesh], n = parts[0].skeleton.bones.length, geos = parts.map((m, i) => { const g = m.geometry.clone(); if (i) { const J = g.attributes.skinIndex; for (let v = 0; v < J.count; v++) J.setXYZW(v, J.getX(v) + n, J.getY(v) + n, J.getZ(v) + n, J.getW(v) + n); } return g; });
  const mesh = new THREE.SkinnedMesh(mergeGeometries(geos, false), handMat ??= new THREE.MeshLambertMaterial({ vertexColors: true })); geos.forEach((g) => g.dispose());
  mesh.bind(new THREE.Skeleton(parts.flatMap((m) => m.skeleton.bones), parts.flatMap((m) => m.skeleton.boneInverses)), parts[0].bindMatrix); mesh.name = 'hands'; mesh.frustumCulled = false; body.parent.add(mesh);
  for (const m of parts) { m.geometry.dispose(); m.material.dispose(); m.skeleton.dispose(); }
  let shape = bare.get(own); if (!shape) { const was = body.geometry; body.geometry = own; shape = withoutHands(body, ['l', 'r'], true, fit); body.geometry = was; bare.set(own, shape); own.addEventListener('dispose', () => shape.dispose()); }
  return {
    mesh, shape, roots, k: fit.scale,
    set(s, name) { const N = now[s]; if (N.name !== name) { N.name = name; N.to = HAND_POSES[name]; N.left = 1; } },
    // (Fingers close in about a seventh of a second.)
    tick(dt) { for (const s of ['l', 'r']) { const N = now[s]; if (N.left <= 0) continue; const k = Math.min(1, dt * 7 / N.left); N.left -= dt * 7; mixPose(N.p, N.to, N.left <= 0 ? 1 : k, N.p); H[s].pose(N.p); } },
    dispose() { for (const s of ['l', 'r']) { H[s].root.removeFromParent(); H[s].anchor.removeFromParent(); } mesh.removeFromParent(); mesh.geometry.dispose(); mesh.skeleton.dispose(); },
  };
}
/** Where the middle of a rod of radius r is in a jointed hand of size k that is round it, from the wrist: [metres up the fingers, out of the palm], in the hand's own size. */
export const rodIn = (r, k) => [gripAlong(r), 0.016 + r / k];

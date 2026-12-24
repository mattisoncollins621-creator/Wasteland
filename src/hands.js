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

let asset = null;       // { scene, info: hands.json }
export async function loadHands(base) {
  const [g, info] = await Promise.all([new GLTFLoader().loadAsync(`${base}characters/hand.glb`), fetch(`${base}characters/hands.json`).then((r) => r.json())]);
  asset = { scene: g.scene, info };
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
  // Cupped, for pulling water or lying against a side.
  cup:     { f: [[14, 18, 10], [16, 20, 10], [18, 22, 12], [20, 24, 12]], spread: -3, thumb: { to: [0.42, 0.84, 0.34], pad: [-0.6, 0.0, 0.8], mcp: 6, ip: 8 } },
};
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

/**
 * One hand. side: 'l' or 'r'. mode: 'bare' (skin), 'glove', or 'fingerless' (a glove to the middle of the fingers).
 * skin, glove: THREE.Color. Returns { root, anchor, mesh, pose(p), dispose() }: add `root` (the wrist joint) to the
 * bone the hand hangs from, `anchor` to the forearm bone at the wrist, turned and sized as `root` is (the hand's wrist
 * end follows it, so the wrist bends smoothly), and `mesh` anywhere in the same scene.
 */
export function makeHand(side, { mode = 'bare', skin = new THREE.Color(0xc9906c), glove = new THREE.Color(0x5a4a3a) } = {}) {
  const copy = SkeletonUtils.clone(asset.scene);
  const root = copy.getObjectByName('jhand_' + side), anchor = copy.getObjectByName('jforearm_' + side), mesh = copy.getObjectByName('handmesh_' + side);
  root.removeFromParent(); anchor.removeFromParent(); mesh.removeFromParent();
  // Colours: each point says which part of the hand it is on and how light it is drawn (tools/make_hand.py).
  const geo = mesh.geometry.clone(), c = geo.attributes.color, col = new THREE.Color();
  const nail = skin.clone().lerp(skin.clone().multiply(NAIL).multiplyScalar(1.22), 0.8);
  for (let i = 0; i < c.count; i++) {
    const part = Math.round(c.getX(i) * 8), shade = c.getY(i);
    const gloved = mode === 'glove' || (mode === 'fingerless' && part <= 1);
    col.copy(gloved ? glove : part === 4 ? nail : skin).multiplyScalar(shade);
    c.setXYZ(i, col.r, col.g, col.b);
  }
  mesh.geometry = geo;
  mesh.material = new THREE.MeshLambertMaterial({ vertexColors: true });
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

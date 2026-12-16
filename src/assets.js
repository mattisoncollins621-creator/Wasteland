// Loads the trimmed CC0 packs and turns them into cheap, shareable templates.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptSimplifier } from 'meshoptimizer';

/** People further than this are drawn with simpler meshes (metres; back to full detail a little closer, so they
 *  don't flicker between the two at the edge). */
export const PEOPLE_LOD = { far: 17, near: 15 };

/** A simpler version of a mesh that shares all its vertex data (skinning, texture coordinates, shape tweaks) and
 *  only has fewer triangles, so it costs no download and almost no memory. */
function lodGeometry(geo, ratio, error) {
  const pos = geo.attributes.position, positions = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) { positions[i * 3] = pos.getX(i); positions[i * 3 + 1] = pos.getY(i); positions[i * 3 + 2] = pos.getZ(i); }
  const idx = geo.index ? Uint32Array.from(geo.index.array) : Uint32Array.from({ length: pos.count }, (_, i) => i);
  const target = Math.floor((idx.length / 3) * ratio) * 3;
  const [out] = MeshoptSimplifier.simplify(idx, positions, 3, target, error);
  const lod = new THREE.BufferGeometry();
  for (const [k, v] of Object.entries(geo.attributes)) lod.setAttribute(k, v);
  lod.morphAttributes = geo.morphAttributes; lod.morphTargetsRelative = geo.morphTargetsRelative;
  lod.setIndex(new THREE.BufferAttribute(out, 1));
  if (geo.boundingSphere) lod.boundingSphere = geo.boundingSphere.clone();
  return lod;
}

const BASE = import.meta.env.BASE_URL + 'assets/';
const loader = new GLTFLoader();

// People are made with the character pipeline (ARCHITECTURE.md, "Making characters"): a shape from an
// image-to-3D tool, painted with the Gemini pictures, with a Quaternius-named skeleton fitted by tools/fit_character.py.
// Outfit bodies. set: 'm' or 'f' (men's and women's bodies take heads from their own set; necks and collars differ).
// colors: how many colour versions tools/outfit_colors.py made (assets/characters/<name>_colors/1.jpg ...).
const OUTFITS = [
  { name: 'fisher', set: 'm', colors: 4 },
  // From the Gemini/Meshy wardrobe lineup, built headless (tools/make-character.sh <name> 1.80 headless <collar top>).
  { name: 'dockhand', set: 'm' }, { name: 'salvager', set: 'm' }, { name: 'council_elder', set: 'm' },
  { name: 'mechanic', set: 'm' }, { name: 'farmer', set: 'm' }, { name: 'trader', set: 'm' },
  // Women's outfits: built on the same skeleton at the men's size, then shown at SET_SCALE.f (1.68 m tall).
  { name: 'net_mender', set: 'f' }, { name: 'clinic_nurse', set: 'f' }, { name: 'council_member', set: 'f' },
  { name: 'crop_grower', set: 'f' }, { name: 'salvage_diver', set: 'f' }, { name: 'pub_cook', set: 'f' },
  // The second women's lineup (art/lineups/women-1-*): drawn and shaped with a woman's build.
  { name: 'recruiter', set: 'f' }, { name: 'barkeep', set: 'f' }, { name: 'scavenger', set: 'f' },
  { name: 'harbor_hand', set: 'f' }, { name: 'watchwoman', set: 'f' }, { name: 'market_seller', set: 'f' },
];
// Everyone shares one skeleton size and one set of animation clips; a set is shown scaled to its height.
const SET_SCALE = { m: 1, f: 1.68 / 1.80 };
/**
 * Body build, applied to each person's own copy of the skeleton (animations only turn bones, so these stay put).
 * BASE: the women's outfits were drawn and shaped with the men's build (square shoulders, thick arms, big hands,
 * no waist), so women get narrower shoulders (shorter collarbones), slimmer and shorter arms, smaller hands, a
 * narrower chest and waist, slimmer legs and the head back a little of its size.
 * VARIANTS on top, for everyone: slim, average or heavy, picked per person, so 13 outfits look like many people.
 * Values are fractions of the drawn size; [x, y, z] is side to side, up, front to back.
 */
// Women (Matt, Dec 15: "remake the women to look more feminine ... in their code"): wider hips, a narrower waist
// and shoulders, smaller hands and feet, and their own lighter walk (womensWalk, below).
const BASE_BUILD = {
  m: {},
  f: { shoulders: 0.66, arms: 0.88, hands: 0.8, chest: [0.88, 1, 0.94], waist: [0.78, 1, 0.86], hips: 1.16, legs: [0.94, 1, 0.94], feet: 0.86, head: 1.06 },
};
export const BUILD_VARIANTS = {
  average: {},
  slim: { shoulders: 0.92, arms: 0.92, hands: 0.96, chest: [0.9, 1, 0.88], waist: [0.85, 1, 0.82], legs: [0.88, 1, 0.88] },
  heavy: { shoulders: 1.05, arms: 1.08, hands: 1.05, chest: [1.1, 1, 1.16], waist: [1.26, 1, 1.4], legs: [1.12, 1, 1.12] },
};
const BUILD_ODDS = [['average', 0.5], ['slim', 0.25], ['heavy', 0.25]];
const ONE = { shoulders: 1, arms: 1, hands: 1, chest: [1, 1, 1], waist: [1, 1, 1], hips: 1, legs: [1, 1, 1], feet: 1, head: 1 };
function combineBuilds(...list) {
  const out = structuredClone(ONE);
  for (const b of list) for (const [k, v] of Object.entries(b)) out[k] = Array.isArray(v) ? out[k].map((x, i) => x * v[i]) : out[k] * v;
  return out;
}
function applyBuild(obj, b) {
  if (!b) return;
  const bone = (n) => obj.getObjectByName(n);
  for (const side of ['l', 'r']) {
    const arm = bone('upperarm_' + side);
    if (arm) { arm.position.multiplyScalar(b.shoulders); arm.scale.multiplyScalar(b.arms); }
    const hand = bone('hand_' + side);
    if (hand) hand.scale.multiplyScalar(b.hands / 1);
  }
  // Waist: the lowest spine bone narrower, the one above it widened back, so only the middle draws in.
  const low = bone('spine_01'), mid = bone('spine_02');
  if (low && mid && b.waist) { low.scale.set(...b.waist); mid.scale.set(1 / b.waist[0], 1 / b.waist[1], 1 / b.waist[2]); }
  // Legs a little slimmer (the boots with them); length unchanged, so feet stay on the ground.
  if (b.legs) for (const side of ['l', 'r']) { const t = bone('thigh_' + side); if (t) t.scale.set(...b.legs); }
  // Hips: the pelvis wider side to side (which also sets the hip joints a little further apart), with the widening
  // undone on the spine and the thighs above and below it, so only the hips themselves fill out.
  const pelvis = bone('pelvis');
  if (pelvis && b.hips && b.hips !== 1) {
    pelvis.scale.x *= b.hips;
    if (low) low.scale.x /= b.hips;
    for (const side of ['l', 'r']) { const t = bone('thigh_' + side); if (t) t.scale.x /= b.hips; }
  }
  // Feet: shorter and narrower, not lower, so the soles stay on the ground (bone axes are the world's at rest).
  if (b.feet && b.feet !== 1) for (const side of ['l', 'r']) { const f = bone('foot_' + side); if (f) f.scale.set(f.scale.x * b.feet, f.scale.y, f.scale.z * b.feet); }
  const chest = bone('spine_03'), neck = bone('neck_01');
  if (chest && b.chest) {
    chest.scale.set(...b.chest);
    // The neck and head (children of the chest) get the chest's narrowing undone, and the head its own size back.
    if (neck) neck.scale.set(b.head / b.chest[0], b.head / b.chest[1], b.head / b.chest[2]);
    // Arms are children of the chest too: undo the chest's narrowing on the collarbones, so only the collarbone
    // shortening narrows the shoulders and the arms keep their shape.
    for (const side of ['l', 'r']) { const c = bone('clavicle_' + side); if (c) c.scale.set(1 / b.chest[0], 1 / b.chest[1], 1 / b.chest[2]); }
  }
}
export const CHARACTER_NAMES = OUTFITS.map((o) => o.name);
// Heads: every body's own head joins the library; more come from assets/characters/heads/<name>.glb.
const HEAD_FILES = [   // made with tools/fit_head.py from art/heads/<name>/
  { name: 'elder', set: 'm' }, { name: 'deckhand', set: 'm' }, { name: 'scarred', set: 'm' },
  { name: 'ponytail', set: 'm' }, { name: 'souwester', set: 'm' }, { name: 'curly', set: 'm' },
  { name: 'silver_bun', set: 'f' }, { name: 'auburn', set: 'f' }, { name: 'braids', set: 'f' },
  { name: 'grey_beanie', set: 'f' }, { name: 'short_dark', set: 'f' },
];
const HEAD_TINTS = [0xffffff, 0xf3e7d9, 0xe6e9e7];

const characters = {};   // name -> { template, materials[] (one per colour version) }
const heads = [];        // { name, set, geometry (with shape-tweak morphs), materials[] }
export let clips = {};   // clip name -> AnimationClip (shared by every character): the Quaternius Universal Animation
                         // Library clips, converted onto our skeleton by tools/convert-animations.mjs

/** Unpacks animations.json: per clip, frames of int16 bone rotations and the hip position (0.1 mm). */
export async function loadAnimations() {
  const data = await (await fetch(`${BASE}characters/animations.json`)).json();
  const unpack = (b64, T) => { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new T(u.buffer); };
  const out = {}, nb = data.bones.length;
  for (const c of data.clips) {
    const times = Float32Array.from({ length: c.frames }, (_, i) => i / data.fps);
    const q = unpack(c.q, Int16Array), p = unpack(c.p, Int16Array);
    const tracks = data.bones.map((bone, i) => {
      const v = new Float32Array(c.frames * 4);
      for (let f = 0; f < c.frames; f++) for (let j = 0; j < 4; j++) v[f * 4 + j] = q[(f * nb + i) * 4 + j] / 32767;
      return new THREE.QuaternionKeyframeTrack(`${bone}.quaternion`, times, v);
    });
    tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', times, Float32Array.from(p, (x) => x / 10000)));
    out[c.name] = new THREE.AnimationClip(c.name, -1, tracks);
  }
  return out;
}
export let sitForward = 0.3;   // how far in front of a seat a person stands so their hips land on it (measured at load)
export let sitBottom = 0.45;   // how high the seat of the trousers is in the sitting pose: the seat height it needs (measured at load)
export let lie = null;         // where the body lies in the lying pose, so people can be laid along a bed (measured at load)

async function loadPeople() {
  const files = CHARACTER_NAMES.map((n) => loader.loadAsync(`${BASE}characters/${n}.glb`));
  const anims = loadAnimations();
  const headFiles = HEAD_FILES.map((h) => loader.loadAsync(`${BASE}characters/heads/${h.name}.glb`));
  const people = await Promise.all(files);
  clips = await anims;
  await MeshoptSimplifier.ready;
  clips.Walk_F_Loop = womensWalk(clips.Walk_Loop);
  const extraHeads = await Promise.all(headFiles);
  const texLoader = new THREE.TextureLoader();
  const colorMaps = await Promise.all(OUTFITS.map((o) => Promise.all(
    Array.from({ length: o.colors || 0 }, (_, k) => texLoader.loadAsync(`${BASE}characters/${o.name}_colors/${k + 1}.jpg`).then((t) => {
      t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; return t;     // match how glTF textures are set up
    })))));
  CHARACTER_NAMES.forEach((name, i) => {
    const root = people[i].scene;
    let mesh = null, head = null;
    root.traverse((o) => { if (o.isSkinnedMesh) mesh = o; else if (o.isMesh && o.name === 'head') head = o; });
    if (head) addHead(name, OUTFITS[i].set, head.geometry, head.material.map);
    const maps = [mesh.material.map, ...colorMaps[i]];
    const materials = maps.map((map) => new THREE.MeshLambertMaterial({ map }));
    mesh.material = materials[0];
    mesh.castShadow = true;
    if (i === 0) {
      // Every person shares one skeleton layout and rest pose, so they share one set of clips.
      ({ forward: sitForward, bottom: sitBottom } = measureSit(root));
      lie = measureLie(root);
    }
    characters[name] = { template: root, materials, set: OUTFITS[i].set, lod: lodGeometry(mesh.geometry, 0.25, 0.04) };
  });
  extraHeads.forEach((g, i) => { let m = null; g.scene.traverse((o) => { if (o.isMesh) m = o; }); addHead(HEAD_FILES[i].name, HEAD_FILES[i].set, m.geometry, m.material.map); });
}

/**
 * The women's walk, made from the ordinary walk (the animation library has no other): the hips sway over the
 * standing leg and tilt up on that side while the upper body stays level, the feet land nearer the middle, and
 * the arms swing less. Bones rest with the world's axes (tools/fit_character.py), so turns are about world axes.
 */
export function womensWalk(src) {
  const clip = src.clone(); clip.name = 'Walk_F_Loop';
  const track = (n) => clip.tracks.find((t) => t.name === n);
  const hip = track('pelvis.position'), n = hip.times.length;
  const xs = Array.from({ length: n }, (_, i) => hip.values[i * 3]);
  const mid = xs.reduce((a, x) => a + x, 0) / n, amp = Math.max(...xs.map((x) => Math.abs(x - mid))) || 1;
  const sway = xs.map((x) => (x - mid) / amp);                      // -1 .. 1: over the right leg .. over the left
  for (let i = 0; i < n; i++) hip.values[i * 3] = mid + (xs[i] - mid) * 1.6;
  const q = new THREE.Quaternion(), r = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const turn = (name, angleAt) => {
    const t = track(name + '.quaternion'); if (!t) return;
    for (let i = 0; i < t.times.length; i++) {
      q.fromArray(t.values, i * 4); r.setFromAxisAngle(Z, angleAt(i)); q.premultiply(r).toArray(t.values, i * 4);
    }
  };
  const ROLL = 0.07, IN = 0.05;                                     // radians: hip tilt, feet towards the middle
  turn('pelvis', (i) => ROLL * sway[i]);                            // the standing leg's side rises
  turn('spine_01', (i) => -0.75 * ROLL * sway[i]);                  // and the body above stays level
  turn('thigh_l', (i) => -ROLL * sway[i] - IN);                     // legs keep their own line, feet a little in
  turn('thigh_r', (i) => -ROLL * sway[i] + IN);
  for (const side of ['l', 'r']) {                                  // less arm swing: each key part way to the average
    const t = track(`upperarm_${side}.quaternion`); if (!t) continue;
    const m = new THREE.Quaternion(0, 0, 0, 0), first = new THREE.Quaternion().fromArray(t.values, 0);
    for (let i = 0; i < t.times.length; i++) { q.fromArray(t.values, i * 4); if (q.dot(first) < 0) q.set(-q.x, -q.y, -q.z, -q.w); m.set(m.x + q.x, m.y + q.y, m.z + q.z, m.w + q.w); }
    m.normalize();
    for (let i = 0; i < t.times.length; i++) { q.fromArray(t.values, i * 4); r.copy(m).slerp(q, 0.65).toArray(t.values, i * 4); }
  }
  return clip;
}

function addHead(name, set, geometry, map) {
  addHeadMorphs(geometry);
  heads.push({ name, set, geometry, lod: lodGeometry(geometry, 0.3, 0.04), materials: HEAD_TINTS.map((t) => new THREE.MeshLambertMaterial({ map, color: t })) });
}

/**
 * Shape tweaks for a head, as morph targets: each person gets a random mix, so one head gives many faces.
 * The bottom of the neck stays put so it always sits inside the collar. Head space: +y up, +z forward.
 */
const MORPHS = ['wide', 'tall', 'jaw', 'chin', 'nose', 'brow'];
// Every head is fitted to the same frame on the Head bone (tools/fit_head.py): neck middle 3.8 cm above the bone,
// crown 26.8 cm above it. The tweaks use that frame rather than each head's own size, so hat brims, beards and
// longer necks don't move them.
const FRAME_BOTTOM = -0.021, FRAME_HEIGHT = 0.289;
function addHeadMorphs(g) {
  if (g.morphAttributes.position) return;
  const P = g.attributes.position, n = P.count;
  const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const hOf = (y) => (y - FRAME_BOTTOM) / FRAME_HEIGHT;
  let noseZ = -Infinity;                                             // the front of the face: tip of the nose
  for (let i = 0; i < n; i++) {
    const h = hOf(P.getY(i));
    if (h > 0.3 && h < 0.55 && Math.abs(P.getX(i)) < 0.03) noseZ = Math.max(noseZ, P.getZ(i));
  }
  const targets = MORPHS.map(() => new Float32Array(n * 3));
  const [wide, tall, jaw, chin, nose, brow] = targets;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const h = hOf(y), front = ss(noseZ - 0.09, noseZ - 0.02, z);
    const keep = ss(0.0, 0.14, h);                                  // 0 at the bottom of the neck
    const lower = keep * (1 - ss(0.3, 0.5, h));                      // jaw and chin
    wide[i * 3] = x * 0.12 * keep;
    tall[i * 3 + 1] = (y - FRAME_BOTTOM) * 0.07 * ss(0.35, 0.6, h);
    jaw[i * 3] = x * 0.22 * lower;
    chin[i * 3 + 2] = 0.018 * lower * front;
    chin[i * 3 + 1] = -0.008 * lower * front;
    const nosey = Math.exp(-((x / 0.03) ** 2) - (((h - 0.42) / 0.09) ** 2)) * front;
    nose[i * 3 + 2] = 0.02 * nosey;
    brow[i * 3 + 2] = 0.012 * Math.exp(-(((h - 0.58) / 0.06) ** 2)) * front * (1 - Math.exp(-((x / 0.02) ** 2)) * 0.5);
  }
  g.morphAttributes.position = targets.map((t) => new THREE.Float32BufferAttribute(t, 3));
  g.morphTargetsRelative = true;
}

/** A small repeatable random generator, so person 7 always gets the same face. */
function seeded(seed) {
  let a = (seed * 2654435761) >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** In the lying pose: the middle of the body, which way the head points, and how low the back reaches. */
function measureLie(template) {
  const probe = SkeletonUtils.clone(template);
  const mixer = new THREE.AnimationMixer(probe);
  mixer.clipAction(clips.Lie_Idle).play();
  mixer.setTime(0.1);
  probe.updateMatrixWorld(true);
  const at = (n) => probe.getObjectByName(n).getWorldPosition(new THREE.Vector3());
  const hips = at('pelvis'), head = at('Head');
  const low = Math.min(...['pelvis', 'spine_01', 'spine_03', 'Head'].map((n) => at(n).y));
  // How far the posed body reaches along the line from the hips to the head: the top of the head one way, the
  // toes the other. Sleepers are placed by the top of the head, so the feet always end up the same body length away.
  const axis = new THREE.Vector3(head.x - hips.x, 0, head.z - hips.z).normalize();
  let body = null; probe.traverse((o) => { if (o.isSkinnedMesh) body = o; });
  let top = -Infinity, toes = Infinity; const v = new THREE.Vector3();
  for (let i = 0; i < body.geometry.attributes.position.count; i++) {
    body.getVertexPosition(i, v); body.localToWorld(v);
    const d = (v.x - hips.x) * axis.x + (v.z - hips.z) * axis.z;
    top = Math.max(top, d); toes = Math.min(toes, d);
  }
  const crown = new THREE.Vector3(hips.x + axis.x * top, 0, hips.z + axis.z * top);
  return { centre: hips.clone().add(head).multiplyScalar(0.5), crown, length: top - toes, angle: Math.atan2(head.x - hips.x, head.z - hips.z), low };
}

/** Where the hips end up in the sitting pose, and how high the seat of the trousers is (the lowest point of the
 *  body around the hips, found by posing the mesh), so people can be placed with their hips resting on a seat. */
function measureSit(template) {
  const probe = SkeletonUtils.clone(template);
  const mixer = new THREE.AnimationMixer(probe);
  mixer.clipAction(clips.Sitting_Idle_Loop).play();
  mixer.setTime(0.1);
  probe.updateMatrixWorld(true);
  const p = probe.getObjectByName('pelvis').getWorldPosition(new THREE.Vector3());
  let body = null; probe.traverse((o) => { if (o.isSkinnedMesh) body = o; });
  let bottom = Infinity; const v = new THREE.Vector3();
  for (let i = 0; i < body.geometry.attributes.position.count; i++) {
    body.getVertexPosition(i, v); body.localToWorld(v);
    if (Math.abs(v.x) < 0.18 && v.z > p.z - 0.15 && v.z < p.z + 0.2 && v.y < p.y) bottom = Math.min(bottom, v.y);
  }
  return { forward: Math.max(0, -p.z), bottom: Number.isFinite(bottom) ? bottom : p.y - 0.1 };
}

/** Names of the heads in the library (for the preview page). */
export const headNames = () => heads.map((h) => h.name);

/** A new person. opts.head forces a head from the library; opts.plain leaves its shape and colour untouched. */
export function makeCharacter(index, opts = {}) {
  const name = CHARACTER_NAMES[index % CHARACTER_NAMES.length];
  const { template, materials, set, lod } = characters[name];
  const obj = SkeletonUtils.clone(template);
  const scale = SET_SCALE[set] ?? 1;
  obj.scale.setScalar(scale);
  // Build: a separate random sequence, so adding builds changed nobody's outfit colour, head or face.
  const pickBuild = seeded(index * 7919 + 13)();
  let variant = 'average', acc = 0;
  for (const [v, p] of BUILD_ODDS) { acc += p; if (pickBuild < acc) { variant = v; break; } }
  if (opts.build) variant = opts.build;
  if (!opts.drawnBuild) applyBuild(obj, combineBuilds(BASE_BUILD[set] || {}, BUILD_VARIANTS[variant] || {}));
  const rand = seeded(index + 1);
  const mat = materials[Math.floor(rand() * materials.length)];
  let body = null, oldHead = null;
  obj.traverse((o) => {
    if (o.isSkinnedMesh) { body = o; o.material = mat; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3); o.userData.lods = [o.geometry, lod]; }   // fixed sphere, so culling never re-measures the skinned mesh
    else if (o.isMesh && o.name === 'head') oldHead = o;
  });
  // Swap in a head from the library, with its own random shape tweaks.
  const fits = heads.filter((h) => h.set === set);
  let pickHead = fits[Math.floor(rand() * fits.length)];
  if (opts.head) pickHead = heads.find((h) => h.name === opts.head) || pickHead;
  const tint = Math.floor(rand() * pickHead.materials.length);
  const head = new THREE.Mesh(pickHead.geometry, pickHead.materials[opts.plain ? 0 : tint]);
  head.name = 'head';
  head.userData.lods = [pickHead.geometry, pickHead.lod];
  head.morphTargetInfluences = MORPHS.map(() => rand() * 2 - 1);
  if (opts.plain) head.morphTargetInfluences.fill(0);
  head.castShadow = true;
  (oldHead ? oldHead.parent : obj.getObjectByName('Head')).add(head);     // headless outfits: straight onto the Head bone
  oldHead?.removeFromParent();
  return { obj, body, head: pickHead.name, headMesh: head, scale, build: variant, set };
}

let peopleLoading = null;
export function loadCharacters() {
  return (peopleLoading ??= loadPeople());
}


// Loads the trimmed CC0 packs and turns them into cheap, shareable templates.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptSimplifier } from 'meshoptimizer';
import { fillHoles, openLoops } from './meshfix.js';
import { HAIR_COLOURS, CLOTH_COLOURS, hairMask, hairMaterial, makeAddon, makeAddonShapes } from './people.js';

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
  // They get no BASE_BUILD reshaping (D-058: reshaping them a second time pulled their arms into their bodies).
  { name: 'recruiter', set: 'f', womanBuilt: true }, { name: 'barkeep', set: 'f', womanBuilt: true }, { name: 'scavenger', set: 'f', womanBuilt: true },
  { name: 'harbor_hand', set: 'f', womanBuilt: true }, { name: 'watchwoman', set: 'f', womanBuilt: true }, { name: 'market_seller', set: 'f', womanBuilt: true },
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
// and shoulders, smaller hands and feet, and their own lighter walk (womensWalk, below). Only for the women's outfits
// drawn on the men's build; the second lineup (womanBuilt) is drawn as women and keeps its own shape.
// Dec 16 (Matt: arms "like dinosaur arms ... squeezed or compressed together", D-058): the shoulders were cut to
// two thirds and the arms shortened, which in the walk pushed the forearms into the body and the hands up to the
// waist. Now the shoulders come in a little, the arms keep their full length (slimmer only through the chest's own
// narrowing being undone less), and the women's walk swings the arms more.
const BASE_BUILD = {
  m: {},
  f: { shoulders: 0.88, arms: 0.97, hands: 0.84, chest: [0.9, 1, 0.94], waist: [0.8, 1, 0.88], hips: 1.14, legs: [0.95, 1, 0.95], feet: 0.88, head: 1.05 },
};
export const BUILD_VARIANTS = {
  average: {},
  slim: { shoulders: 0.97, arms: 0.98, hands: 0.97, chest: [0.92, 1, 0.9], waist: [0.86, 1, 0.84], legs: [0.9, 1, 0.9] },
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
  addonShapes = makeAddonShapes();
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
    // Openings below the collar (hip and waist gaps from the model maker) closed, before the far version is made.
    const holes = fillHoles(mesh.geometry), holeInfo = fillHoles.last;
    const hem = skirtWeights(mesh);
    const maps = [mesh.material.map, ...colorMaps[i]];
    const materials = maps.map((map) => new THREE.MeshLambertMaterial({ map }));
    mesh.material = materials[0];
    mesh.castShadow = true;
    if (i === 0) {
      // Every person shares one skeleton layout and rest pose, so they share one set of clips.
      ({ forward: sitForward, bottom: sitBottom } = measureSit(root));
      lie = measureLie(root);
    }
    characters[name] = { template: root, materials, set: OUTFITS[i].set, womanBuilt: !!OUTFITS[i].womanBuilt, holes, holeInfo, hem, lod: lodGeometry(mesh.geometry, 0.25, 0.04), fit: bodyFit(root, mesh) };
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
  for (const side of ['l', 'r']) {                                  // a little less arm swing: each key part way to the average
    const t = track(`upperarm_${side}.quaternion`); if (!t) continue;
    const m = new THREE.Quaternion(0, 0, 0, 0), first = new THREE.Quaternion().fromArray(t.values, 0);
    for (let i = 0; i < t.times.length; i++) { q.fromArray(t.values, i * 4); if (q.dot(first) < 0) q.set(-q.x, -q.y, -q.z, -q.w); m.set(m.x + q.x, m.y + q.y, m.z + q.z, m.w + q.w); }
    m.normalize();
    for (let i = 0; i < t.times.length; i++) { q.fromArray(t.values, i * 4); r.copy(m).slerp(q, 0.85).toArray(t.values, i * 4); }
  }
  return clip;
}

// Heads that already wear a hat (no cap or headscarf on top).
const HATTED = new Set(['fisher', 'souwester', 'grey_beanie']);
// Heads whose hair can be dyed (not bald, not under a hat): the mask is read from the crown.
const DYEABLE = new Set(['deckhand', 'ponytail', 'curly', 'silver_bun', 'braids', 'short_dark']);     // auburn: red hair reads as skin; she keeps her own
function addHead(name, set, geometry, map) {
  addHeadMorphs(geometry);
  geometry.computeBoundingBox();
  const bb = geometry.boundingBox, P = geometry.attributes.position;
  let noseZ = -Infinity, half = 0;
  const eyeY = FRAME_BOTTOM + 0.5 * FRAME_HEIGHT, top = new THREE.Box3();
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i);
    if (Math.abs(y - (FRAME_BOTTOM + 0.42 * FRAME_HEIGHT)) < 0.04 && Math.abs(P.getX(i)) < 0.03) noseZ = Math.max(noseZ, P.getZ(i));
    if (Math.abs(y - eyeY) < 0.02) half = Math.max(half, Math.abs(P.getX(i)));
    if (y > FRAME_BOTTOM + 0.68 * FRAME_HEIGHT && y < FRAME_BOTTOM + 0.85 * FRAME_HEIGHT) top.expandByPoint(new THREE.Vector3(P.getX(i), y, P.getZ(i)));
  }
  // the skull above the brow (where a cap sits): its middle and half-sizes, buns and ponytails included
  const fit = { headWidth: Math.min(2 * half, 0.22), crown: bb.max.y, noseZ: Number.isFinite(noseZ) ? noseZ : 0.1, eyeY, hat: HATTED.has(name),
    cx: (top.min.x + top.max.x) / 2, cz: (top.min.z + top.max.z) / 2, rx: Math.min((top.max.x - top.min.x) / 2, 0.11), rz: Math.min((top.max.z - top.min.z) / 2, 0.13) };
  heads.push({ name, set, geometry, fit, hair: DYEABLE.has(name) ? hairMask(geometry, map) : null, lod: lodGeometry(geometry, 0.3, 0.04), materials: HEAD_TINTS.map((t) => new THREE.MeshLambertMaterial({ map, color: t })) });
}

/** Where add-ons sit on an outfit: the neck opening's size and the back of the chest, in the chest bone's space. */
function bodyFit(root, mesh) {
  root.updateMatrixWorld(true);
  const chest = root.getObjectByName('spine_03'), head = root.getObjectByName('Head');
  const hp = head.getWorldPosition(new THREE.Vector3()), cp = chest.getWorldPosition(new THREE.Vector3());
  const P = mesh.geometry.attributes.position, rs = [];
  let back = Infinity;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (y > hp.y - 0.07 && y < hp.y - 0.01) rs.push(Math.hypot(x - hp.x, z - hp.z));
    if (y > cp.y - 0.04 && y < cp.y + 0.12 && Math.abs(x) < 0.08) back = Math.min(back, z);
  }
  rs.sort((a, b) => a - b);
  const toChest = (v) => chest.worldToLocal(v.clone());
  const neck = toChest(new THREE.Vector3(hp.x, hp.y - 0.05, hp.z)), backP = toChest(new THREE.Vector3(0, cp.y + 0.04, back));
  return { neckR: Math.min(rs[Math.floor(rs.length * 0.6)] ?? 0.07, 0.11), neck, backZ: backP.z, packY: backP.y - 0.08 };
}

// Which outfits already have something round the neck or a hood (no scarf on top).
const NECKED = new Set(['fisher', 'dockhand', 'trader', 'net_mender', 'crop_grower', 'barkeep', 'scavenger', 'market_seller']);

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

/**
 * A person's look: everything that decides how they appear, as one plain record, so it can be saved (the player's,
 * made in the character creator later) or worked out from a number (everyone in town):
 *   { set: 'm'|'f', outfit, colour (outfit colour version), head, tint (skin), face: six shape tweaks -1..1,
 *     build: 'average'|'slim'|'heavy', hair: a HAIR_COLOURS name or null (the head's own),
 *     extras: [{ kind: 'cap'|'headscarf'|'glasses'|'eyepatch'|'scarf'|'pack', colour }] }
 */
export function lookFor(index, opts = {}) {
  const outfit = CHARACTER_NAMES[index % CHARACTER_NAMES.length];
  const { materials, set } = characters[outfit];
  // Build: a separate random sequence, so adding builds changed nobody's outfit colour, head or face.
  const pickBuild = seeded(index * 7919 + 13)();
  let build = 'average', acc = 0;
  for (const [v, p] of BUILD_ODDS) { acc += p; if (pickBuild < acc) { build = v; break; } }
  if (opts.build) build = opts.build;
  const rand = seeded(index + 1);
  const colour = Math.floor(rand() * materials.length);
  const fits = heads.filter((h) => h.set === set);
  let head = fits[Math.floor(rand() * fits.length)];
  if (opts.head) head = heads.find((h) => h.name === opts.head) || head;
  const tint = Math.floor(rand() * head.materials.length);
  const face = MORPHS.map(() => rand() * 2 - 1);
  const look = { set, outfit, colour, head: head.name, tint, face, build, hair: null, extras: [] };
  if (opts.plain) { look.tint = 0; look.face.fill(0); look.hair = opts.hair ?? null; return look; }
  // Variety (hair colours and add-ons): their own sequence too, so nobody's outfit, head or face changed.
  const vr = seeded(index * 104729 + 7);
  const pickOf = (list) => list[Math.floor(vr() * list.length)];
  const cloths = Object.keys(CLOTH_COLOURS);
  if (vr() < 0.5) look.hair = pickOf(set === 'f' ? ['black', 'darkbrown', 'brown', 'brown', 'auburn', 'blond', 'grey', 'white']
                                             : ['black', 'black', 'darkbrown', 'brown', 'brown', 'auburn', 'blond', 'grey', 'white']);
  if (!head.fit.hat && vr() < 0.3) look.extras.push({ kind: set === 'f' ? 'headscarf' : 'cap', colour: pickOf(cloths) });
  const eyes = vr();
  if (eyes < 0.12) look.extras.push({ kind: 'glasses' }); else if (eyes < 0.16) look.extras.push({ kind: 'eyepatch' });
  if (!NECKED.has(outfit) && vr() < 0.22) look.extras.push({ kind: 'scarf', colour: pickOf(cloths) });
  if (vr() < 0.15) look.extras.push({ kind: 'pack', colour: pickOf(['olive', 'grey', 'navy', 'rust', 'sage']) });
  if (opts.extras) look.extras = opts.extras.map((kind) => ({ kind, colour: 'rust' }));     // previews and tests
  return look;
}

/** The look a new game starts the player with, until the character creator lets them choose. */
export const DEFAULT_PLAYER_LOOK = { set: 'm', outfit: 'fisher', colour: 0, head: 'fisher', tint: 0, face: [0, 0, 0, 0, 0, 0], build: 'average', hair: null, extras: [] };

/** A look from a save or the creator, mended so it always makes a person (unknown names fall back to defaults). */
export function validLook(look) {
  const l = { ...DEFAULT_PLAYER_LOOK, ...(look || {}) };
  if (!characters[l.outfit]) l.outfit = DEFAULT_PLAYER_LOOK.outfit;
  const c = characters[l.outfit];
  l.set = c.set;
  if (!heads.find((h) => h.name === l.head && h.set === l.set)) l.head = heads.find((h) => h.set === l.set).name;
  l.colour = Math.min(Math.max(0, l.colour | 0), c.materials.length - 1);
  l.tint = Math.min(Math.max(0, l.tint | 0), HEAD_TINTS.length - 1);
  l.face = MORPHS.map((_, i) => Math.max(-1, Math.min(1, +(l.face?.[i] ?? 0))));
  if (!BUILD_VARIANTS[l.build]) l.build = 'average';
  if (l.hair != null && !(l.hair in HAIR_COLOURS)) l.hair = null;
  l.extras = (l.extras || []).filter((e) => e && ['cap', 'headscarf', 'glasses', 'eyepatch', 'scarf', 'pack'].includes(e.kind));
  return l;
}

/** A person made from a look. */
export function makePerson(look, opts = {}) {
  const { template, materials, set, lod, fit, womanBuilt } = characters[look.outfit];
  const obj = SkeletonUtils.clone(template);
  const scale = SET_SCALE[set] ?? 1;
  obj.scale.setScalar(scale);
  if (!opts.drawnBuild) applyBuild(obj, combineBuilds((!womanBuilt && BASE_BUILD[set]) || {}, BUILD_VARIANTS[look.build] || {}));
  const mat = materials[look.colour] || materials[0];
  let body = null, oldHead = null;
  obj.traverse((o) => {
    if (o.isSkinnedMesh) { body = o; o.material = mat; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3); o.userData.lods = [o.geometry, lod]; }   // fixed sphere, so culling never re-measures the skinned mesh
    else if (o.isMesh && o.name === 'head') oldHead = o;
  });
  const pickHead = heads.find((h) => h.name === look.head) || heads.find((h) => h.set === set);
  const base = pickHead.materials[look.tint] || pickHead.materials[0];
  const head = new THREE.Mesh(pickHead.geometry, hairMaterial(`${pickHead.name}|${look.tint}`, base, pickHead.hair, look.hair));
  head.name = 'head';
  head.userData.lods = [pickHead.geometry, pickHead.lod];
  head.morphTargetInfluences = look.face.slice();
  head.castShadow = true;
  (oldHead ? oldHead.parent : obj.getObjectByName('Head')).add(head);     // headless outfits: straight onto the Head bone
  oldHead?.removeFromParent();
  for (const e of look.extras) {
    const a = makeAddon(e.kind, e.colour, { ...pickHead.fit, ...fit });
    if (a) obj.getObjectByName(a.bone)?.add(a.object);
  }
  return { obj, body, head: pickHead.name, headMesh: head, scale, build: look.build, set, look };
}

/** Person number `index` in town (always the same look). opts.head forces a head; opts.plain: no tweaks or extras. */
export function makeCharacter(index, opts = {}) {
  return makePerson(lookFor(index, opts), opts);
}

/**
 * Puts every shared person shape on the graphics card once (every outfit, head and add-on, at both detail levels),
 * so they stay there for the whole game instead of going up one by one as people first come near or walk away:
 * the card's count of shapes then only changes with the place (the leak check in tools/smoke-test.mjs counts them).
 */
let warmed = false, addonShapes = [];
export function warmPeople(renderer) {
  if (warmed) return; warmed = true;
  const scene = new THREE.Scene(), mat = new THREE.MeshBasicMaterial(), cam = new THREE.PerspectiveCamera();
  const add = (g) => { const m = new THREE.Mesh(g, mat); m.frustumCulled = false; scene.add(m); };
  for (const c of Object.values(characters)) { c.template.traverse((o) => { if (o.isSkinnedMesh) add(o.geometry); }); add(c.lod); }
  for (const h of heads) { add(h.geometry); add(h.lod); }
  addonShapes.forEach(add);
  const rt = new THREE.WebGLRenderTarget(1, 1);
  renderer.setRenderTarget(rt); renderer.render(scene, cam); renderer.setRenderTarget(null);
  rt.dispose(); mat.dispose();
}

let peopleLoading = null;
export function loadCharacters() {
  return (peopleLoading ??= loadPeople());
}


/**
 * Coat and apron hems (phase 1 step 2, D-061). The model maker tied each bit of cloth below the hips to the nearest
 * leg, so a coat's front and an apron split down the middle as the legs part, and stretch between them. Here, at
 * load, cloth that hangs clear of the legs (more than about 12 cm from the line of either leg) is tied partly to the
 * hips and partly to both thighs, more to the thigh on its own side: it swings with the stride as one piece, like a
 * hem. Trousers and boots, which hug the legs, keep their own ties. Returns how many points were changed.
 */
function skirtWeights(mesh) {
  const sk = mesh.skeleton, find = (n) => sk.bones.findIndex((b) => b.name === n);
  const ids = { pelvis: find('pelvis'), tl: find('thigh_l'), tr: find('thigh_r'), cl: find('calf_l'), cr: find('calf_r'), fl: find('foot_l'), fr: find('foot_r') };
  if (Object.values(ids).some((k) => k < 0)) return 0;
  const at = (k) => new THREE.Vector3().setFromMatrixPosition(new THREE.Matrix4().copy(sk.boneInverses[k]).invert());
  const P = at(ids.pelvis), HL = at(ids.tl), HR = at(ids.tr), KL = at(ids.cl), KR = at(ids.cr), AL = at(ids.fl), AR = at(ids.fr);
  const g = mesh.geometry, pos = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const v = new THREE.Vector3(), q = new THREE.Vector3(), ab = new THREE.Vector3();
  const seg = (p, a, b) => { ab.subVectors(b, a); const t = Math.max(0, Math.min(1, q.subVectors(p, a).dot(ab) / ab.lengthSq())); return q.copy(a).addScaledVector(ab, t).distanceTo(p); };
  const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const crotch = Math.min(HL.y, HR.y) - 0.04, floor = Math.min(AL.y, AR.y) + 0.06;
  const half = Math.abs(HL.x - HR.x) / 2 + 0.08, toLeft = Math.sign(HL.x - HR.x) || 1, HIPS = 0.4;
  // Only cloth already tied to the hips and legs: the hands hang beside the hips in the rest pose and must stay
  // with the arms.
  const lower = new Set(['pelvis', 'spine_01', 'thigh_l', 'thigh_r', 'calf_l', 'calf_r'].map(find).filter((k) => k >= 0));
  const w = new Map();
  let changed = 0;
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.bindMatrix);
    if (v.y > crotch || v.y < floor) continue;
    let onLegs = 0;
    for (let k = 0; k < 4; k++) if (lower.has(si.getComponent(i, k))) onLegs += sw.getComponent(i, k);
    if (onLegs < 0.95) continue;
    const d = Math.min(seg(v, HL, KL), seg(v, KL, AL), seg(v, HR, KR), seg(v, KR, AR));
    const f = smooth(0.12, 0.2, d);
    if (f <= 0) continue;
    const side = Math.max(-1, Math.min(1, (v.x - P.x) / half * toLeft));     // -1 the right leg's side .. +1 the left's
    const wl = (1 - HIPS) * (0.5 + 0.5 * side), wr = (1 - HIPS) - wl;
    w.clear();
    for (let k = 0; k < 4; k++) { const b = si.getComponent(i, k), x = sw.getComponent(i, k); if (x > 0) w.set(b, (w.get(b) || 0) + x * (1 - f)); }
    for (const [b, x] of [[ids.pelvis, HIPS], [ids.tl, wl], [ids.tr, wr]]) w.set(b, (w.get(b) || 0) + x * f);
    const top = [...w].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((n, [, x]) => n + x, 0) || 1;
    for (let k = 0; k < 4; k++) { const [b, x] = top[k] || [0, 0]; si.setComponent(i, k, b); sw.setComponent(i, k, x / sum); }
    changed++;
  }
  si.needsUpdate = true; sw.needsUpdate = true;
  return changed;
}

/** Per outfit: openings closed at load, and openings still left below the collar (tests). */
export function holeReport() {
  const out = {};
  for (const [name, c] of Object.entries(characters)) {
    let mesh = null; c.template.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
    const g = mesh.geometry; g.computeBoundingBox();
    const top = g.boundingBox.max.y, pos = g.attributes.position;
    const left = openLoops(g).filter((l) => l.reduce((s, i) => s + pos.getY(i), 0) / l.length < top - 0.15);
    out[name] = { closed: c.holes, left: left.length, biggestLeft: Math.max(0, ...left.map((l) => l.length)), info: c.holeInfo, hem: c.hem };
  }
  return out;
}

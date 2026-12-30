// Loads the trimmed CC0 packs and turns them into cheap, shareable templates.
import { toolShapes } from './work.js';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { loadHands } from './hands.js';
import { MeshoptSimplifier } from 'meshoptimizer';
import { fillHoles, openLoops } from './meshfix.js';
import { HAIR_COLOURS, CLOTH_COLOURS, hairMask, hairMaterial, makeAddon, makeAddonShapes } from './people.js';
import { loadBases, baseInfo, dressed, headed, bodyMaterial, headPaint, skinColour as baseSkin, BASES, TOPS, BOTTOMS, HAIR, BEARDS, TOWN, TOWN_HAIR, ARMOR, GLOVES, FACE_SCARS, SKINS, MARKS, PLACES, marksFor } from './base.js';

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
  { name: 'fisher', set: 'm', colors: 4, neck: true },      // neck: it keeps its first owner's bare neck up to the jaw (tuckNeck)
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
  f: { shoulders: 0.88, arms: 0.97, hands: 0.84, chest: [0.9, 1, 0.94], waist: [0.8, 1, 0.88], hips: 1.14, legs: [0.95, 1, 0.95], feet: 0.88 },
};
export const BUILD_VARIANTS = {
  average: {},
  slim: { shoulders: 0.97, arms: 0.98, hands: 0.97, chest: [0.92, 1, 0.9], waist: [0.86, 1, 0.84], legs: [0.9, 1, 0.9] },
  heavy: { shoulders: 1.04, arms: 1.07, hands: 1.05, chest: [1.08, 1, 1.12], waist: [1.2, 1, 1.28], legs: [1.1, 1, 1.1] },
};
const BUILD_ODDS = [['average', 0.5], ['slim', 0.25], ['heavy', 0.25]];
const ONE = { shoulders: 1, arms: 1, hands: 1, chest: [1, 1, 1], waist: [1, 1, 1], hips: 1, legs: [1, 1, 1], feet: 1 };
function combineBuilds(...list) {
  const out = structuredClone(ONE);
  for (const b of list) for (const [k, v] of Object.entries(b)) out[k] = Array.isArray(v) ? out[k].map((x, i) => x * v[i]) : out[k] * v;
  return out;
}
/** A build as a size for each bone's own part of the body ([x, y, z]: side to side, up, front to back). */
function buildScales(b) {
  const L = b.legs, F = [L[0] * b.feet, 1, L[2] * b.feet];
  const s = { pelvis: [b.hips, 1, 1], spine_01: b.waist, spine_03: b.chest };
  for (const side of ['l', 'r']) Object.assign(s, { ['thigh_' + side]: L, ['calf_' + side]: L, ['foot_' + side]: F, ['ball_' + side]: F, ['ball_leaf_' + side]: F });
  return s;
}
/**
 * Gives a person their build. Dec 16 (Matt: "no weird or oblong faces or compressed heads", D-064): builds used to
 * be made by scaling bones unevenly and undoing it on the bones below. That only cancels while the lower bone is
 * unturned; as soon as a neck, knee or shoulder turned, everything below it was squashed along the wrong line
 * (heads skewed when looking down, shins stretched when sitting). Now no bone is scaled unevenly. Each bone's own
 * part of the body takes its size through the skeleton's bind matrices (shared by everyone with that outfit and
 * build), and the joints below it are moved to where the resized part ends.
 */
const buildInverses = new Map();
function applyBuild(obj, body, key, b) {
  const S = buildScales(b);
  obj.traverse((o) => {
    const s = o.isBone && o.parent?.isBone ? S[o.parent.name] : null;
    if (s) o.position.set(o.position.x * s[0], o.position.y * s[1], o.position.z * s[2]);
  });
  if (!buildInverses.has(key)) {
    buildInverses.set(key, body.skeleton.bones.map((bone, i) => {
      const s = S[bone.name], m = body.skeleton.boneInverses[i];
      return s ? new THREE.Matrix4().makeScale(s[0], s[1], s[2]).multiply(m) : m;
    }));
  }
  body.skeleton.boneInverses = buildInverses.get(key);
  // Shoulder width, and arms and hands a little bigger or smaller all round (an even size, which never skews).
  for (const side of ['l', 'r']) {
    const arm = obj.getObjectByName('upperarm_' + side), hand = obj.getObjectByName('hand_' + side);
    if (arm) { arm.position.multiplyScalar(b.shoulders); arm.scale.multiplyScalar(b.arms); }
    if (hand) hand.scale.multiplyScalar(b.hands);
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
  const basePeople = loadBases(BASE, loader);     // Jonah and Wren, and all that goes on them (src/base.js, D-130)
  const hands = loadHands(BASE);          // the jointed hand for the player's own body (src/hands.js, D-067)
  const people = await Promise.all(files);
  clips = await anims;
  await hands; await basePeople;
  await MeshoptSimplifier.ready;
  townsfolkClips(people[0].scene);
  clips.Walk_F_Loop = womensWalk(clips.Walk_Loop);
  addonShapes = [...makeAddonShapes(), ...toolShapes()];
  const extraHeads = await Promise.all(headFiles);
  const texLoader = new THREE.TextureLoader();
  // Bare skin on hands and forearms (tools/skin_mask.py, D-065): coloured per person to match the head on top.
  const skinInfo = await fetch(`${BASE}characters/skin.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}));
  const skinMasks = Object.fromEntries(await Promise.all(Object.entries(skinInfo).map(([n, s]) => texLoader.loadAsync(`${BASE}characters/${s.mask}`).then((t) => {
    t.flipY = false; t.colorSpace = THREE.NoColorSpace; return [n, { mask: t, ref: new THREE.Color().setRGB(...s.ref) }];
  }))));
  const colorMaps = await Promise.all(OUTFITS.map((o) => Promise.all(
    Array.from({ length: o.colors || 0 }, (_, k) => texLoader.loadAsync(`${BASE}characters/${o.name}_colors/${k + 1}.jpg`).then((t) => {
      t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; return t;     // match how glTF textures are set up
    })))));
  CHARACTER_NAMES.forEach((name, i) => {
    const root = people[i].scene;
    let mesh = null, head = null;
    root.traverse((o) => { if (o.isSkinnedMesh) mesh = o; else if (o.isMesh && o.name === 'head') head = o; });
    if (head) addHead(name, OUTFITS[i].set, head.geometry, head.material.map);
    // The outfit's own bare neck, tucked in under the head it is given (D-090), before anything is made from the shape.
    const tucked = OUTFITS[i].neck ? tuckNeck(root, mesh) : 0;
    // Openings below the collar (hip and waist gaps from the model maker) closed, before the far version is made.
    const holes = fillHoles(mesh.geometry, 0.15, limbGroups(mesh)), holeInfo = fillHoles.last;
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
    characters[name] = { template: root, materials, set: OUTFITS[i].set, womanBuilt: !!OUTFITS[i].womanBuilt, holes, holeInfo, hem, tucked, lod: lodGeometry(mesh.geometry, 0.25, 0.04), fit: bodyFit(root, mesh), skin: skinMasks[name] || null };
  });
  extraHeads.forEach((g, i) => { let m = null; g.scene.traverse((o) => { if (o.isMesh) m = o; }); addHead(HEAD_FILES[i].name, HEAD_FILES[i].set, m.geometry, m.material.map, m.userData.viewsFrom ?? m.parent?.userData.viewsFrom ?? null); });
}

/**
 * How townsfolk hold themselves (D-064; Matt, Dec 16: "look at their movement, their hands arms legs everything").
 * The animation library is made for an action game's hero: its standing pose is a fighter's ready stance (feet wide
 * and staggered, knees bent, leaning in, arms held out), and its walk leans forward with the head down. On a street
 * of fishermen and shopkeepers that reads as everyone bracing for a fight. So, once, when the clips load:
 *  - Idle_Loop becomes a relaxed stand: upright as the outfits were drawn, feet under the hips, arms hanging by the
 *    sides with a slight bend, keeping the library's breathing and small movements of the back, head and arms.
 *    (The library's own is kept as Idle_Ready_Loop, for the fighting to come.)
 *  - The standing clips that are all upper body (talking, folded arms, shaking the head, nodding, holding a lantern)
 *    get the same legs and upright back, and keep their own arms and head.
 *  - The walks are straightened: the back most of the way up, the head lifted to look ahead.
 */
function townsfolkClips(fisher) {
  fisher.updateMatrixWorld(true);
  const bone = (n) => fisher.getObjectByName(n), at = (n) => bone(n).getWorldPosition(new THREE.Vector3());
  const CHILD = {}; for (const s of 'lr') Object.assign(CHILD, { ['upperarm_' + s]: 'lowerarm_' + s, ['lowerarm_' + s]: 'hand_' + s });
  const REST_DIR = {}; for (const n of Object.keys(CHILD)) REST_DIR[n] = at(CHILD[n]).sub(at(n)).normalize();     // which way each arm bone points at rest
  // The relaxed arms: which way each part points (x out to the person's left, y up, z forward).
  const aim = {};
  for (const [s, sg] of [['l', 1], ['r', -1]]) { aim['upperarm_' + s] = new THREE.Vector3(sg * 0.27, -0.96, -0.02); aim['lowerarm_' + s] = new THREE.Vector3(sg * 0.14, -0.95, 0.27); }
  // Local turns that put those bones along those lines from the rest pose (every other bone unturned).
  const base = {}, world = {};
  fisher.traverse((o) => {
    if (!o.isBone) return;
    const pw = world[o.parent?.name] || new THREE.Quaternion();
    const w = aim[o.name] ? new THREE.Quaternion().setFromUnitVectors(at(CHILD[o.name]).sub(at(o.name)).normalize(), aim[o.name].clone().normalize()) : pw.clone();
    world[o.name] = w; base[o.name] = pw.clone().invert().multiply(w);
  });
  const hipRest = bone('pelvis').position.clone();
  const ID = new THREE.Quaternion(), q = new THREE.Quaternion(), d = new THREE.Quaternion();
  const mean = (t) => {
    const m = new THREE.Quaternion(0, 0, 0, 0), first = new THREE.Quaternion().fromArray(t.values, 0);
    for (let i = 0; i < t.times.length; i++) { q.fromArray(t.values, i * 4); if (q.dot(first) < 0) q.set(-q.x, -q.y, -q.z, -q.w); m.set(m.x + q.x, m.y + q.y, m.z + q.z, m.w + q.w); }
    return m.normalize();
  };
  const LOWER = /^(root|pelvis|thigh|calf|foot|ball)/, ARM = /^(clavicle|upperarm|lowerarm|hand)/;
  /** A standing clip on relaxed legs and an upright back. arms: 'hang' (the relaxed arms, with a share of the clip's
   *  movement) or 'own' (the clip's own arms). */
  const stand = (src, arms) => {
    const clip = src.clone();
    for (const t of clip.tracks) {
      const [name, prop] = t.name.split('.');
      if (prop === 'position') { for (let i = 0; i < t.times.length; i++) hipRest.toArray(t.values, i * 3); continue; }
      if (ARM.test(name) && arms === 'own') continue;
      const still = LOWER.test(name), amount = still ? 0 : ARM.test(name) ? 0.5 : 0.8;
      const m = mean(t).invert(), b = base[name] || ID;
      for (let i = 0; i < t.times.length; i++) {
        q.fromArray(t.values, i * 4);
        d.copy(m).multiply(q); if (d.w < 0) d.set(-d.x, -d.y, -d.z, -d.w);           // this moment's small turn away from the clip's usual pose
        q.copy(b).multiply(ID.clone().slerp(d, amount)).toArray(t.values, i * 4);
      }
    }
    return clip;
  };
  clips.Idle_Ready_Loop = clips.Idle_Loop;
  clips.Idle_Loop = stand(clips.Idle_Ready_Loop, 'hang'); clips.Idle_Loop.name = 'Idle_Loop';
  for (const n of ['Idle_Talking_Loop', 'Idle_FoldArms_Loop', 'Idle_No_Loop', 'Yes', 'Idle_Lantern_Loop', 'Idle_Torch_Loop']) if (clips[n]) clips[n] = stand(clips[n], 'own');
  // Walks: lean back and lift the head (turns about the side-to-side axis, in each bone's parent's frame).
  const X = new THREE.Vector3(1, 0, 0), r = new THREE.Quaternion();
  const lift = (clip, turns) => {
    for (const [name, angle] of Object.entries(turns)) {
      const t = clip.tracks.find((k) => k.name === name + '.quaternion'); if (!t) continue;
      r.setFromAxisAngle(X, angle);
      for (let i = 0; i < t.times.length; i++) { q.fromArray(t.values, i * 4).premultiply(r).toArray(t.values, i * 4); }
    }
  };
  // (The library's carrier staggers, bent right back under a boulder and looking at the sky. Carrying a crate is the
  // ordinary walk in shorter, slower steps with the arms he holds it in, leaning back a little to balance it: D-122.)
  if (clips.Walk_Carry_Loop) {
    const own = clips.Walk_Carry_Loop, c = clips.Walk_Loop.clone(); c.name = 'Walk_Carry_Loop';
    for (const t of c.tracks) { const [name, prop] = t.name.split('.'), from = prop === 'quaternion' && ARM.test(name) ? own.tracks.find((o) => o.name === t.name) : null; if (from) { const m = mean(from); for (let i = 0; i < t.times.length; i++) m.toArray(t.values, i * 4); } }
    clips.Walk_Carry_Loop = c;
  }
  for (const n of ['Walk_Loop', 'Walk_Formal_Loop', 'Walk_Carry_Loop']) if (clips[n]) { clips[n] = clips[n].clone(); lift(clips[n], n === 'Walk_Carry_Loop' ? CARRY_LIFT : WALK_LIFT); }

  // Runs (D-076, D-088). The library's jog and sprint are a hero's bounding leap: he lands in a deep lunge (hips a
  // quarter of a metre down, knee bent near a right angle, chest thrown forward), has a foot on the ground for a
  // third of the time, and sails nearly a metre between steps with his lower foot up to 27 cm off the ground.
  // Townsfolk get a person's run made out of it (`RUN`), by saying where the feet and hips go and bending the legs
  // to suit (not by scaling the leg's angles, which lets a planted foot creep):
  //  - time is moved from the leaps to the steps: a foot is on the ground for `ground` of each step, as a
  //    person's is, and two steps take `seconds`;
  //  - each foot keeps the library's path under the hips, `reach` of it fore and aft, so a foot on the ground goes
  //    straight back at one pace; it is `air` of the library's height off the ground between steps, and lifts
  //    `lift` of what the library lifts it above that as it swings through;
  //  - the hips rise and fall `bob` of what the library's do, and are as high as the legs on the ground allow
  //    without quite straightening (`RUN.straight`); the back is brought up.
  // (Before D-088 the thighs and knees kept half of their swing and the hips were put where the lower foot touched
  // the ground at every moment, at conversion and again here. With no time off the ground and no more time on it, a
  // foot spent most of each step hovering just above the street or skimming forward over it. Matt, Dec 18: people
  // running look like they are "gliding or ice skating a little bit".)
  const bones = {}; fisher.traverse((o) => { if (o.isBone) bones[o.name] = o; });
  const SIDE = Object.fromEntries(['l', 'r'].map((k) => [k, { leg: ['thigh_', 'calf_', 'foot_'].map((n) => bones[n + k]), feet: ['foot_', 'ball_', 'ball_leaf_'].map((n) => bones[n + k]).filter(Boolean) }]));
  const low = (list) => { let y = Infinity; for (const b of list) y = Math.min(y, b.getWorldPosition(_v3).y); return y; };
  const rest = Object.fromEntries(Object.entries(bones).map(([n, b]) => [n, { q: b.quaternion.clone(), p: b.position.clone() }]));
  const ground = Math.min(low(SIDE.l.feet), low(SIDE.r.feet)), up = bone('pelvis').parent.getWorldScale(new THREE.Vector3()).y || 1;
  const poseAt = (clip, i) => {
    for (const t of clip.tracks) {
      const [name, prop] = t.name.split('.'), b = bones[name]; if (!b) continue;
      const k = Math.min(i, t.times.length - 1);
      if (prop === 'quaternion') b.quaternion.fromArray(t.values, k * 4); else if (prop === 'position') b.position.fromArray(t.values, k * 3);
    }
    fisher.updateMatrixWorld(true);
  };
  const V = () => new THREE.Vector3(), Q = () => new THREE.Quaternion();
  // The lowest point of a foot's sole over the ground: the heel (which has no bone of its own: 5 cm behind the ankle and
  // under it), the ball and the toes, each against where it is when the foot is flat.
  const flat = Object.fromEntries(['l', 'r'].map((s) => [s, [[SIDE[s].leg[2], V().set(0, -bones['foot_' + s].getWorldPosition(V()).y / up, -0.05)], ...SIDE[s].feet.slice(1).map((b) => [b, V()])].map(([b, p]) => [b, p, b.localToWorld(p.clone()).y])]));
  const sole = (s) => Math.min(...flat[s].map(([b, p, y]) => b.localToWorld(_v3.copy(p)).y - y));
  const upright = (src, lean, M) => {
    const n = src.tracks[0].times.length, N = n - 1;
    // (How high a foot is off the ground: by its ball and toes for the runs; by its sole, heel and all, for the walks,
    // which come down on the heel with the toes up. D-122.)
    const off = M.sole ? sole : (s) => low(SIDE[s].feet) - ground;
    // 1. The library's run, key by key: how high each foot is off the ground.
    const hL = [], hR = [];
    for (let i = 0; i < n; i++) { poseAt(src, i); hL.push(off('l')); hR.push(off('r')); }
    // 2. Time. Each stretch between two keys is a step (a foot down at both ends), a leap, or half of each; steps
    //    are lengthened and leaps shortened until a foot is down for M.ground of the time, and all takes M.seconds.
    const down = (i) => (Math.min(hL[i], hR[i]) < RUN.down ? 1 : 0);
    const w = Array.from({ length: N }, (_, i) => (down(i) + down(i + 1)) / 2);
    const W = w.reduce((a, v) => a + v, 0), longer = M.ground == null ? 1 : M.ground * (N - W) / ((1 - M.ground) * W);
    const len = w.map((v) => 1 + (longer - 1) * v), total = len.reduce((a, v) => a + v, 0);
    const when = [0]; for (let i = 0; i < N; i++) when.push(when[i] + len[i] / total * M.seconds);   // the new moment of each library key
    // 3. New keys, 60 a second, each read from the library at the moment that now falls there.
    const K = Math.round(M.seconds * 60), times = Float32Array.from({ length: K + 1 }, (_, j) => j / K * M.seconds);
    const from = Array.from(times, (tau, j) => { if (j === K) return N; let i = 0; while (i < N - 1 && when[i + 1] <= tau) i++; return i + (tau - when[i]) / (when[i + 1] - when[i]); });
    const clip = new THREE.AnimationClip(src.name, -1, src.tracks.map((t) => {
      const size = t.getValueSize(), v = new Float32Array((K + 1) * size);
      for (let j = 0; j <= K; j++) {
        const i = Math.min(N - 1, Math.floor(from[j])), u = from[j] - i;
        if (size === 4) { q.fromArray(t.values, i * 4); d.fromArray(t.values, (i + 1) * 4); q.slerp(d, u).toArray(v, j * 4); }
        else for (let c = 0; c < size; c++) v[j * size + c] = t.values[i * size + c] + (t.values[(i + 1) * size + c] - t.values[i * size + c]) * u;
      }
      return new t.constructor(t.name, times, v);
    }));
    // 4. Where the library has the hips and each leg at every new key.
    const pelvis = bones.pelvis, keys = [];
    for (let j = 0; j <= K; j++) {
      poseAt(clip, j);
      const k = { P: pelvis.getWorldPosition(V()), Qp: pelvis.getWorldQuaternion(Q()), h: { l: Math.max(0, off('l')), r: Math.max(0, off('r')) } };
      if (M.sole) k.raw = { l: off('l'), r: off('r') };               // (the library's heel goes under the street as it comes down)
      for (const s of ['l', 'r']) { const [th, ca, fo] = SIDE[s].leg; k[s] = { H: th.getWorldPosition(V()), Kn: ca.getWorldPosition(V()), A: fo.getWorldPosition(V()), Qt: th.getWorldQuaternion(Q()), Qc: ca.getWorldQuaternion(Q()), Qf: fo.getWorldQuaternion(Q()) };
        if (M.sole) { const inv = k[s].Qf.clone().invert(); k[s].pts = flat[s].map(([b, p, y]) => [b.localToWorld(p.clone()).sub(k[s].A).applyQuaternion(inv), y]); } }
      k.f = Math.min(k.h.l, k.h.r);                                   // how far the library has him off the ground
      keys.push(k);
    }
    // 5. Where they go instead. The hips: the library's rise and fall on its legs (its flight taken out), less of
    //    it, plus what is kept of the flight. Each ankle: the library's place under the hips, less far fore and aft,
    //    and as much higher or lower as puts the foot's lowest point where it is wanted.
    const legs = keys.map((k) => k.P.y - k.f), mid = legs.reduce((a, v) => a + v, 0) / legs.length;
    let base = Infinity; const straight = M.straight ?? RUN.straight;
    // (Walking, whatever part of the sole is on the ground, the heel, then all of it, then the ball, goes straight back
    // at one pace, M.pace: each ankle is placed for that, out from the middle of its step, and what it is moved by is
    // eased away while the foot is in the air.)
    const plant = (s) => {
      const g = (j) => keys[((j % K) + K) % K][s], on = (j) => keys[((j % K) + K) % K].raw[s] < 0.012, dt = M.seconds / K;
      const z = (j, c) => _v3.copy(g(j).pts[c][0]).applyQuaternion(g(j).Qf).z, low = (j) => g(j).pts.reduce((b, [q, y], c, all) => (_v3.copy(q).applyQuaternion(g(j).Qf).y - y < _v3.copy(all[b][0]).applyQuaternion(g(j).Qf).y - all[b][1] ? c : b), 0);
      const was = Array.from({ length: K }, (_, j) => g(j).to.z), moved = new Array(K).fill(null);
      let a = 0; while (a < K && !(on(a) && !on(a - 1))) a++;          // (where this foot comes down)
      let b = a; while (on(b + 1) && b - a < K) b++;
      // (The library's heel is already under the street when its toes are still coming up: it is down when they start to
      // come down after it.)
      const toes = (j) => { const [h, , t] = g(j).pts; return Math.asin(Math.max(-1, Math.min(1, _v3.copy(t[0]).sub(h[0]).normalize().applyQuaternion(g(j).Qf).y))); };
      for (let n = 0; n < K / 6 && toes(a + 1) > toes(a) + 1e-4; n++) a++;
      for (let j = a; j <= b; j++) g(j).on = true;
      for (let j = b + 1; j < a + K; j++) { const u = (j - b) / (a + K - b), more = Math.max(g(j).want, M.clear * Math.sin(Math.PI * u) ** 0.8); g(j).to.y += more - g(j).want; g(j).want = more; }
      keys[K][s].on = keys[0][s].on; (LANDS[src.name] ??= []).push((a % K) / K);
      const mid = Math.round((a + b) / 2), at = { [mid]: was[((mid % K) + K) % K] };
      for (let j = mid; j < b; j++) { const c = low(j); at[j + 1] = at[j] - M.pace * dt + z(j, c) - z(j + 1, c); }
      for (let j = mid; j > a; j--) { const c = low(j); at[j - 1] = at[j] + M.pace * dt + z(j, c) - z(j - 1, c); }
      for (let j = a; j <= b; j++) moved[j % K] = at[j] - was[j % K];
      const from = moved[b % K], to = moved[a % K], air = a + K - b;
      for (let j = b + 1; j < a + K; j++) moved[j % K] = from + (to - from) * smooth01((j - b) / air);
      for (let j = 0; j < K; j++) g(j).to.z += moved[j];
      keys[K][s].to.copy(keys[0][s].to); keys[K][s].want = keys[0][s].want;
    };
    for (const k of keys) for (const s of ['l', 'r']) {
      const g = k[s], want = k.f * M.air + (k.h[s] - k.f) * M.lift; g.want = want; g.len = [g.Kn.distanceTo(g.H), g.A.distanceTo(g.Kn)];
      g.to = new THREE.Vector3(g.A.x * (M.apart ?? 1), g.A.y + want - (k.raw?.[s] ?? k.h[s]), k.P.z + (g.A.z - k.P.z) * M.reach + M.set);
    }
    if (M.pace) { plant('l'); plant('r'); }
    for (const [j, k] of keys.entries()) {
      k.most = Infinity;                                              // (walking: as high as the legs that are on the ground let the hips be)
      k.rel = (legs[j] - mid) * M.bob + k.f * M.air;
      for (const s of ['l', 'r']) {
        const g = k[s];
        if (M.pace ? !g.on : k.h[s] >= RUN.down) continue;
        const high = g.to.y + Math.sqrt(Math.max(0, ((g.len[0] + g.len[1]) * straight) ** 2 - (g.to.x - g.H.x) ** 2 - (g.to.z - g.H.z) ** 2)) - (g.H.y - k.P.y);
        base = Math.min(base, high - k.rel); k.most = Math.min(k.most, high);
      }
    }
    // (A walk, D-122: the hips ride over the leg that is standing, nearly straight, and sink a little from one to the
    // other, as a person's do: as high as the legs allow, smoothed over M.ease seconds, `bob` of the rise and fall kept.)
    if (M.ease) {
      // (Between one foot leaving and the other landing: from the one height to the other.)
      for (let j = 0; j < K; j++) if (keys[j].most === Infinity) { let a = 1, b = 1; const at = (i) => keys[((i % K) + K) % K].most; while (at(j - a) === Infinity && a < K) a++; while (at(j + b) === Infinity && b < K) b++; keys[j].gap = (at(j - a) * b + at(j + b) * a) / (a + b); }
      for (const k of keys) if (k.gap != null) k.most = k.gap;
      keys[K].most = keys[0].most;
      const per = Math.round(M.ease / M.seconds * K), at = (j) => keys[((j % K) + K) % K].most;
      const soft = keys.map((_, j) => { let a = 0, b = 0; for (let d = -per * 2; d <= per * 2; d++) { const g = Math.exp(-0.5 * (d / per) ** 2); a += g * at(j + d); b += g; } return a / b; });
      const lo = Math.min(...soft);
      
      base = 0; keys.forEach((k, j) => { k.rel = Math.min(lo + (soft[j] - lo) * M.bob, k.most); });
    }
    // 6. Bend each leg to put its ankle there (the knee keeps pointing the way the library has it), and write it down.
    const track = (name) => clip.tracks.find((t) => t.name === name), hip = track('pelvis.position');
    const a3 = V(), b3 = V(), pole = V(), fwd = new THREE.Vector3(0, 0, 1), turn = Q(), inv = Q();
    for (const [j, k] of keys.entries()) {
      const dy = base + k.rel - k.P.y;
      hip.values[j * 3 + 1] += dy / up;
      for (const s of ['l', 'r']) {
        const g = k[s], H = a3.copy(g.H).setY(g.H.y + dy), [L1, L2] = g.len; let Qt, Qc, Qf = g.Qf;
        // the knee's side of the leg: where the library has it, off the line from hip to ankle (forward if the leg is straight)
        const line = V().copy(g.A).sub(g.H).normalize(), side = V().copy(g.Kn).sub(g.H); side.addScaledVector(line, -side.dot(line)); if (side.length() < 0.02) side.copy(fwd);
        // (Walking, a foot swinging through keeps the turn it has at the ankle, not the one it has over the ground: the
        // shin over it is more upright than the library's. That moves its lowest point, so it is put right and tried again.)
        const swing = M.sole && !g.on ? smooth01((k.raw[s] - 0.01) / 0.07) : 0;
        for (let again = swing > 0 ? 4 : 1; again > 0; again--) {
          const v = b3.copy(g.to).sub(H), D = Math.max(Math.abs(L1 - L2) + 1e-3, Math.min(v.length(), (L1 + L2) * 0.995)); v.normalize();
          pole.copy(side).addScaledVector(v, -side.dot(v)).normalize();
          const along = (L1 * L1 - L2 * L2 + D * D) / (2 * D), out = Math.sqrt(Math.max(0, L1 * L1 - along * along));
          const knee = V().copy(H).addScaledVector(v, along).addScaledVector(pole, out), ankle = V().copy(H).addScaledVector(v, D);
          Qt = turn.setFromUnitVectors(V().copy(g.Kn).sub(g.H).normalize(), V().copy(knee).sub(H).normalize()).multiply(g.Qt).clone();
          Qc = turn.setFromUnitVectors(V().copy(g.A).sub(g.Kn).normalize(), V().copy(ankle).sub(knee).normalize()).multiply(g.Qc).clone();
          if (!swing) break;
          Qf = g.Qf.clone().slerp(Q().copy(Qc).multiply(Q().copy(g.Qc).invert().multiply(g.Qf)), swing);
          g.to.y += g.want - Math.min(...g.pts.map(([q, y]) => _v3.copy(q).applyQuaternion(Qf).y + ankle.y - y));
        }
        inv.copy(k.Qp).invert().multiply(Qt).toArray(track(`thigh_${s}.quaternion`).values, j * 4);
        inv.copy(Qt).invert().multiply(Qc).toArray(track(`calf_${s}.quaternion`).values, j * 4);
        inv.copy(Qc).invert().multiply(Qf).toArray(track(`foot_${s}.quaternion`).values, j * 4);     // the foot stays turned as the library has it: flat while it is down
      }
    }
    lift(clip, lean);
    // 7. The shoulders. The library's runner throws his shoulders round with every step (42 degrees each way
    //    jogging, 27 sprinting; a person's turn 10 to 15, and the walk's turn 10). Over feet that slid, that swing
    //    is what a skater does. The chest keeps M.turn of its turn about the upright; the head stays as it was.
    const sp1 = bones.spine_01, sp3 = bones.spine_03, neck = bones.neck_01, armL = bones.upperarm_l, armR = bones.upperarm_r;
    if (sp1 && sp3 && neck && armL && armR && M.turn < 1) {
      const t1 = track('spine_01.quaternion'), tn = track('neck_01.quaternion'), yaws = [], was = [];
      for (let j = 0; j <= K; j++) {
        poseAt(clip, j);
        armL.getWorldPosition(a3); armR.getWorldPosition(b3); yaws.push(Math.atan2(a3.z - b3.z, a3.x - b3.x));
        was.push({ par: sp1.parent.getWorldQuaternion(Q()), q1: sp1.getWorldQuaternion(Q()), q3: sp3.getWorldQuaternion(Q()), qn: neck.getWorldQuaternion(Q()) });
      }
      const mean = yaws.reduce((a, v) => a + v, 0) / yaws.length, UP = new THREE.Vector3(0, 1, 0);
      for (let j = 0; j <= K; j++) {
        // (the angle above grows as the shoulders turn to the runner's right, which is a turn of minus that about the upright)
        turn.setFromAxisAngle(UP, (1 - M.turn) * (yaws[j] - mean));
        inv.copy(was[j].par).invert().multiply(turn).multiply(was[j].q1).toArray(t1.values, j * 4);
        inv.copy(turn).multiply(was[j].q3).invert().multiply(was[j].qn).toArray(tn.values, j * 4);
      }
    }
    for (const [name, r] of Object.entries(rest)) { bones[name].quaternion.copy(r.q); bones[name].position.copy(r.p); }
    fisher.updateMatrixWorld(true);
    return clip;
  };
  // The walks (D-122; Matt's videos, Dec 22). The library's walker is an action hero stalking: his knees never come
  // nearer straight than 14 degrees with his weight on them and are bent 35 for most of each step, his hips are up to
  // 8 cm under where he stands, and each foot is swung through at the height of the other's shin. A person's leg is all
  // but straight as they pass over it. The legs are made again as the runs' are, and the hips ride on them (`WALK`).
  for (const [n, M] of Object.entries(WALK)) if (clips[n]) { const c = upright(clips[n], {}, { ...M, seconds: M.seconds ?? clips[n].duration }); c.name = n; clips[n] = c; }
  if (clips.Jog_Fwd_Loop) clips.Jog_Fwd_Loop = upright(clips.Jog_Fwd_Loop, { spine_01: -0.1, spine_02: -0.08, neck_01: -0.04, Head: -0.06 }, RUN.jogMake);
  if (clips.Sprint_Loop) clips.Sprint_Loop = upright(clips.Sprint_Loop, { spine_01: -0.06, spine_02: -0.05, Head: -0.05 }, RUN.sprintMake);
  // Falling forward, and getting up from lying face down (D-091: "people should fall in the direction you hit them";
  // a thing thrown at a runner's legs trips them). The library has one fall, backwards, so these two are made here
  // from a few poses each. A pose says how far each named bone is turned from rest, in the world's own axes (bones
  // rest with the world's axes): a number is degrees tipped forward about the side-to-side axis (a leg swung
  // forward is negative), an array is [forward, then degrees rolled about the line the body lies along], a vector
  // is the way an arm bone points. A bone that is not named turns with its parent. hip: the hips' height and how
  // far forward of where they stood, in the body's own units (the hips stand H up).
  const H = hipRest.y, Zax = new THREE.Vector3(0, 0, 1), P3 = (x, y, z) => new THREE.Vector3(x, y, z);
  const made = (name, keys) => {
    const names = [], vals = {}, pos = [], times = keys.map((k) => k.t);
    fisher.traverse((o) => { if (o.isBone) { names.push(o.name); vals[o.name] = []; } });
    for (const k of keys) {
      const W = {};
      fisher.traverse((o) => {
        if (!o.isBone) return;
        const pw = W[o.parent?.name] || ID; let w = k.w[o.name];
        if (w === undefined) w = pw;
        else if (typeof w === 'number') w = new THREE.Quaternion().setFromAxisAngle(X, w * Math.PI / 180);
        else if (Array.isArray(w)) w = new THREE.Quaternion().setFromAxisAngle(Zax, w[1] * Math.PI / 180).multiply(new THREE.Quaternion().setFromAxisAngle(X, w[0] * Math.PI / 180));
        else w = new THREE.Quaternion().setFromUnitVectors(REST_DIR[o.name], w.clone().normalize());
        W[o.name] = w; pw.clone().invert().multiply(w).toArray(vals[o.name], vals[o.name].length);
      });
      pos.push(hipRest.x, k.hip[0], k.hip[1]);
    }
    const tracks = names.map((n) => new THREE.QuaternionKeyframeTrack(`${n}.quaternion`, times, vals[n]));
    tracks.push(new THREE.VectorKeyframeTrack('pelvis.position', times, pos));
    return new THREE.AnimationClip(name, times[times.length - 1], tracks);
  };
  const arms = (ul, ll, ur = P3(-ul.x, ul.y, ul.z), lr = P3(-ll.x, ll.y, ll.z)) => ({ upperarm_l: ul, lowerarm_l: ll, upperarm_r: ur, lowerarm_r: lr });
  const hang = arms(aim.upperarm_l, aim.lowerarm_l);
  const legs = (tl, cl, tr = tl, cr = cl, foot = null) => ({ thigh_l: tl, calf_l: cl, thigh_r: tr, calf_r: cr, ...(foot == null ? {} : { foot_l: foot, foot_r: foot }) });
  const prone = { pelvis: 90, spine_02: 88, neck_01: 80, Head: [78, 62], ...legs(90, 94, 90, 96, 168), ...arms(P3(0.8, 0, 0.6), P3(-0.25, 0.02, 0.97), P3(-0.72, 0, 0.7), P3(0.3, 0.02, 0.95)) };
  clips.Fall_Front = made('Fall_Front', [
    { t: 0, hip: [H, 0], w: { ...hang } },
    { t: 0.16, hip: [H * 0.95, 0.16], w: { pelvis: 16, spine_02: 30, Head: 8, ...legs(2, 26, 12, 20), ...arms(P3(0.3, -0.45, 0.84), P3(0.12, 0.1, 0.99)) } },
    { t: 0.34, hip: [H * 0.62, 0.36], w: { pelvis: 50, spine_02: 60, Head: 38, ...legs(36, 66, 52, 60, 100), ...arms(P3(0.35, -0.62, 0.7), P3(0.02, -0.5, 0.86)) } },
    { t: 0.48, hip: [0.2, 0.46], w: { pelvis: 82, spine_02: 80, neck_01: 66, Head: 56, ...legs(80, 98, 86, 92, 150), ...arms(P3(0.7, -0.2, 0.68), P3(-0.2, -0.12, 0.97)) } },
    { t: 0.56, hip: [0.112, 0.48], w: { ...prone, Head: [70, 30] } },
    { t: 0.66, hip: [0.132, 0.47], w: { ...prone, spine_02: 84, Head: [72, 48], ...legs(88, 86, 90, 90, 160) } },
    { t: 0.85, hip: [0.115, 0.46], w: prone },
  ]);
  clips.Rise_Front = made('Rise_Front', [
    { t: 0, hip: [0.115, 0.46], w: prone },
    // the hands come back under the shoulders and push
    { t: 0.3, hip: [0.125, 0.46], w: { ...prone, Head: [70, 20], ...arms(P3(0.62, -0.1, 0.2), P3(-0.1, -0.35, 0.93)) } },
    { t: 0.55, hip: [0.2, 0.44], w: { pelvis: 84, spine_02: 66, neck_01: 50, Head: 40, ...legs(84, 92, 86, 92, 150), ...arms(P3(0.28, -0.9, 0.3), P3(0.02, -0.98, 0.2)) } },
    // onto hands and knees
    { t: 0.85, hip: [0.47, 0.3], w: { pelvis: 80, spine_02: 74, neck_01: 52, Head: 40, ...legs(8, 92, 12, 92, 150), ...arms(P3(0.14, -0.98, 0.1), P3(0, -1, 0.06)) } },
    // one foot is brought up under them
    { t: 1.15, hip: [0.5, 0.2], w: { pelvis: 42, spine_02: 44, Head: 26, thigh_l: -72, calf_l: 6, foot_l: 0, thigh_r: 8, calf_r: 88, foot_r: 140, ...arms(P3(0.22, -0.9, 0.36), P3(0.02, -0.92, 0.38)) } },
    // and they push up off it
    { t: 1.45, hip: [0.72, 0.1], w: { pelvis: 24, spine_02: 30, Head: 14, thigh_l: -48, calf_l: 22, foot_l: 0, thigh_r: -4, calf_r: 52, foot_r: 40, ...arms(P3(0.26, -0.93, 0.25), P3(0.1, -0.9, 0.42)) } },
    { t: 1.7, hip: [H * 0.97, 0.02], w: { pelvis: 6, spine_02: 10, Head: 4, ...legs(-8, 8, 2, 12), ...hang } },
    { t: 1.9, hip: [H, 0], w: { ...hang } },
  ]);
  // Running alight (D-091; Matt: someone on fire should "run towards the water if they can or try to get it out in
  // other ways"): the sprint's own legs and back, with the arms thrown up and beating at the flames, one at their
  // chest while the other is over their head, turn about, once every two steps.
  if (clips.Sprint_Loop) {
    const D = clips.Sprint_Loop.duration;
    const high = [P3(0.42, 0.86, 0.22), P3(0.12, 0.95, 0.28)], beat = [P3(0.45, -0.15, 0.85), P3(-0.62, 0.38, 0.68)], wide = [P3(0.72, 0.55, 0.38), P3(0.25, 0.86, 0.42)], mir = (v) => P3(-v.x, v.y, v.z);
    const pose = (L, Rt) => ({ upperarm_l: L[0], lowerarm_l: L[1], upperarm_r: mir(Rt[0]), lowerarm_r: mir(Rt[1]) });
    const flail = made('flail', [{ t: 0, hip: [H, 0], w: pose(high, beat) }, { t: D * 0.25, hip: [H, 0], w: pose(wide, wide) }, { t: D * 0.5, hip: [H, 0], w: pose(beat, high) }, { t: D * 0.75, hip: [H, 0], w: pose(wide, high) }, { t: D, hip: [H, 0], w: pose(high, beat) }]);
    const run = clips.Sprint_Loop.clone(), arm = (t) => ARM.test(t.name.split('.')[0]) && t.name.endsWith('.quaternion');
    run.name = 'Panic_Run'; run.tracks = run.tracks.filter((t) => !arm(t)).concat(flail.tracks.filter(arm));
    clips.Panic_Run = run;
  }
  // When each foot comes down in the walks and runs (the share of the clip gone by), for the sound of other
  // people's steps (src/npc.js stepTick, D-088).
  for (const name of ['Walk_Loop', 'Walk_Carry_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop']) {
    const c = clips[name]; if (!c) continue;
    if (LANDS[name]) { STEPS[name] = [...LANDS[name]].sort((x, y) => x - y); continue; }      // (the walks: where their making put the heels down)
    const n = c.tracks[0].times.length - 1, up = { l: [], r: [] }, at = [];
    for (let i = 0; i < n; i++) { poseAt(c, i); for (const k of ['l', 'r']) up[k].push(low(SIDE[k].feet) - ground > RUN.down); }
    for (const k of ['l', 'r']) for (let i = 0; i < n; i++) if (up[k][i] && !up[k][(i + 1) % n]) { at.push(((i + 1) % n) / n); break; }
    STEPS[name] = at.sort((x, y) => x - y);
  }
  STEPS.Walk_F_Loop = STEPS.Walk_Loop;             // (the women's walk is made from the ordinary one: the same moments)
  STEPS.Panic_Run = STEPS.Sprint_Loop;             // (and running alight is the sprint's own legs)
  for (const [name, r] of Object.entries(rest)) { bones[name].quaternion.copy(r.q); bones[name].position.copy(r.p); }
  fisher.updateMatrixWorld(true);
}
const _v3 = new THREE.Vector3(), smooth01 = (u) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
/**
 * The runs (made in townsfolkClips; D-088). jogMake, sprintMake: how each is made from the library's. `ground`: the
 * share of each step a foot is on the ground (the library's: 0.36 jogging, 0.35 sprinting; a person's: about 0.68
 * and 0.5). `seconds`: how long two steps take. `reach`: the share kept of how far the feet go fore and aft of the
 * hips, and `set` (m) how far forward of the library's place they are (negative: back, the body leaning into the
 * run). `air`: the share kept of the height the library has the lower foot off the ground between steps. `lift`:
 * the share kept of how far a foot is lifted above that as it swings through. `bob`: the share kept of the hips'
 * rise and fall. `turn`: the share kept of the shoulders' turn. down (m): a foot this near the ground is on it. straight: how nearly straight (1) a leg on the
 * ground may get. jog, sprint: the pace each clip's feet are then made for, metres a second at scale 1, **measured**
 * (`tools/walk-check.js` measures them again): people running at those speeds play the clips at their own rate.
 */
export const RUN = {
  jogMake: { ground: 0.68, seconds: 0.74, reach: 0.73, set: -0.04, air: 0.3, lift: 0.7, bob: 0.35, turn: 0.4 },
  sprintMake: { ground: 0.47, seconds: 0.65, reach: 0.63, set: -0.04, air: 0.35, lift: 0.8, bob: 0.4, turn: 0.55 },
  down: 0.035, straight: 0.975, jog: 3.0, sprint: 4.6,
};
/**
 * The walks (made in townsfolkClips by the same code; D-122). pace: metres a second a foot on the ground goes back at. clear: metres a foot is lifted over the ground at least as it swings through. sole: a foot's height is its sole's, heel and all.
 * straight: how nearly straight (1) a leg on the ground may get; ease: the hips' path over the legs is smoothed over
 * this many seconds; apart: the share kept of how far apart the feet are set; the rest as for the runs. (The women's walk is made from the ordinary one, after.)
 */
export const WALK = {
  Walk_Loop: { sole: true, pace: 0.9, reach: 0.88, set: 0.03, air: 1, lift: 0.35, clear: 0.03, bob: 0.95, turn: 1, straight: 0.998, ease: 0.05, apart: 0.78 },
  Walk_Formal_Loop: { sole: true, pace: 0.9, reach: 0.88, set: 0.03, air: 1, lift: 0.35, clear: 0.03, bob: 0.95, turn: 1, straight: 0.998, ease: 0.05, apart: 0.78 },
  Walk_Carry_Loop: { sole: true, seconds: 1.4, pace: 0.7, reach: 0.72, set: 0.04, air: 1, lift: 0.35, clear: 0.03, bob: 0.9, turn: 0.6, straight: 0.994, ease: 0.06, apart: 0.8 },
};
/** When each foot comes down in each walk and run: the share of the clip gone by, one number for each foot (filled
 *  in by townsfolkClips; D-088). */
export const STEPS = {}, LANDS = {};
/** The pace each walk's feet are made for, metres a second for a body of scale 1 (measured, D-083: the ball of the
 *  foot on the ground goes back this fast under a body held still; `tools/walk-check.js` measures it again). */
export const PACE = { Walk_Loop: 0.9, Walk_F_Loop: 0.9, Walk_Carry_Loop: 0.7, Crouch_Fwd_Loop: 0.76 };
// How far the walks are straightened (radians; negative leans back): back, then neck and head.
const WALK_LIFT = { spine_01: -0.04, spine_02: -0.03, neck_01: -0.05, Head: -0.07 };
const CARRY_LIFT = { spine_01: -0.09, spine_02: -0.07, neck_01: 0.0, Head: -0.02 };       // (and carrying, a little further back)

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
// Hair colours a head can take, where not all suit it.
const HAIR_FOR = { curly: ['black', 'darkbrown', 'grey'], braids: ['black', 'darkbrown', 'grey'] };
/**
 * Where the face is on each head, as its file has it (metres above the Head bone; x towards the person's left): the
 * eye line, half the distance between the eyes, the tip of the nose, the mouth and the chin (the skin's, not a
 * beard's). Read off gridded pictures of each head (tools/render-preview.mjs, ?model=lineup&heads=1&marks=1 shows
 * them as dots). Everything that has to sit on a face uses these: the size every head is brought to, the face
 * tweaks, and glasses, eyepatches, caps and scarves. A NEW HEAD NEEDS ITS LINE HERE (the lint checks).
 * own: the body's own head, which keeps the size its picture gave it.
 */
export const HEAD_MARKS = {
  fisher: { eye: 0.120, eyeX: 0.0345, nose: 0.080, mouth: 0.055, chin: 0.015, own: true },
  elder: { eye: 0.150, eyeX: 0.0385, nose: 0.110, mouth: 0.083, chin: 0.045 },
  deckhand: { eye: 0.138, eyeX: 0.0350, nose: 0.095, mouth: 0.068, chin: 0.032 },
  scarred: { eye: 0.145, eyeX: 0.0420, nose: 0.102, mouth: 0.070, chin: 0.025 },
  ponytail: { eye: 0.130, eyeX: 0.0440, nose: 0.085, mouth: 0.055, chin: 0.010 },
  souwester: { eye: 0.135, eyeX: 0.0330, nose: 0.095, mouth: 0.065, chin: 0.022 },
  curly: { eye: 0.138, eyeX: 0.0345, nose: 0.097, mouth: 0.070, chin: 0.035 },
  silver_bun: { eye: 0.134, eyeX: 0.0335, nose: 0.095, mouth: 0.070, chin: 0.038 },
  auburn: { eye: 0.140, eyeX: 0.0355, nose: 0.100, mouth: 0.072, chin: 0.040 },
  braids: { eye: 0.150, eyeX: 0.0395, nose: 0.108, mouth: 0.082, chin: 0.048 },
  grey_beanie: { eye: 0.146, eyeX: 0.0315, nose: 0.105, mouth: 0.080, chin: 0.050 },
  short_dark: { eye: 0.146, eyeX: 0.0365, nose: 0.102, mouth: 0.072, chin: 0.037 },
};
// The face every head is brought to: eye line to chin, and half the distance between the eyes (metres, before the
// women's bodies are shown at 1.68 / 1.80, which makes their faces that much smaller than the men's).
const FACE = { eyeToChin: 0.109, eyeX: 0.0375 };

/**
 * Brings a head to the common face size (D-064). Heads were sized by neck-to-top-of-everything, so a bun, a
 * sou'wester or a mop of hair made the face under it smaller (the smallest face was 19% smaller than the biggest).
 * The face is measured instead (eye line to chin, and the eyes' spacing) and the head scaled about the base of its
 * neck, which stays where it is inside the collar. Returns the marks as they are after scaling.
 */
function sizeHead(g, m) {
  const size = 0.5 * ((m.eye - m.chin) / FACE.eyeToChin + m.eyeX / FACE.eyeX);
  const k = m.own ? 1 : Math.min(1.2, Math.max(0.85, 1 / size));
  const y0 = m.chin - 0.06, y1 = m.chin - 0.012, P = g.attributes.position;
  const ss = (v) => { const t = Math.min(1, Math.max(0, (v - y0) / (y1 - y0))); return t * t * (3 - 2 * t); };
  for (let i = 0; i < P.count; i++) {
    const y = P.getY(i), f = 1 + (k - 1) * ss(y);
    P.setXYZ(i, P.getX(i) * f, y0 + (y - y0) * f, P.getZ(i) * f);
  }
  P.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
  const up = (y) => y0 + (y - y0) * k;
  return { eye: up(m.eye), eyeX: m.eyeX * k, nose: up(m.nose), mouth: up(m.mouth), chin: up(m.chin), k };
}

/** Measurements of a head that add-ons are fitted to (people.js makeAddon), in the Head bone's own space. */
function headFit(g, m, name) {
  const P = g.attributes.position, N = g.attributes.normal, n = P.count, E = m.eye - m.chin;
  const frontZ = (x, y, r) => {            // the face's surface near a point: furthest forward within r
    let z = -Infinity;
    for (let i = 0; i < n; i++) if (N.getZ(i) > 0.15 && Math.hypot(P.getX(i) - x, P.getY(i) - y) < r) z = Math.max(z, P.getZ(i));
    return z;
  };
  const eyeZ = Math.max(frontZ(m.eyeX, m.eye, 0.015), frontZ(-m.eyeX, m.eye, 0.015));        // the rim of the eye socket
  const bridgeZ = frontZ(0, m.eye, 0.008), noseZ = frontZ(0, m.nose, 0.012);
  // ears: the widest point at eye height, behind the face
  let earX = 0;
  for (let i = 0; i < n; i++) { const y = P.getY(i), z = P.getZ(i); if (y > m.eye - 0.006 && y < m.eye + 0.016 && z > -0.045 && z < 0.005) earX = Math.max(earX, Math.abs(P.getX(i))); }
  // temples: the side of the head at eye height, in front of the ears (where the arms of glasses lie)
  let templeX = 0;
  for (let i = 0; i < n; i++) { const y = P.getY(i), z = P.getZ(i); if (y > m.eye - 0.006 && y < m.eye + 0.016 && z > 0.005 && z < 0.04) templeX = Math.max(templeX, Math.abs(P.getX(i))); }
  // neck under the chin: its middle and half-width
  const nk = new THREE.Box3();
  for (let i = 0; i < n; i++) { const y = P.getY(i); if (y > m.chin - 0.05 && y < m.chin - 0.03) nk.expandByPoint(new THREE.Vector3(P.getX(i), y, P.getZ(i))); }
  const neckR = Math.min(0.075, Math.max((nk.max.x - nk.min.x) / 2, (nk.max.z - nk.min.z) / 2) || 0.055);
  /** The head above a tilted plane (a hat's rim): the plane meets the forehead `up` above the eye line and drops
   *  towards the back by `tilt` radians. Its middle, half-sizes across and front-to-back, and height above the plane. */
  const above = (up, tilt) => {
    const yF = m.eye + up, zF = frontZ(0, yF, 0.02);
    const en = new THREE.Vector3(0, Math.cos(tilt), -Math.sin(tilt)), ew = new THREE.Vector3(0, Math.sin(tilt), Math.cos(tilt));
    const d = yF * en.y + zF * en.z;
    let u0 = Infinity, u1 = -Infinity, w0 = Infinity, w1 = -Infinity, h = 0;
    for (let i = 0; i < n; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), hh = y * en.y + z * en.z - d;
      if (hh < -0.004) continue;
      const w = y * ew.y + z * ew.z;
      u0 = Math.min(u0, x); u1 = Math.max(u1, x); w0 = Math.min(w0, w); w1 = Math.max(w1, w); h = Math.max(h, hh);
    }
    const uc = (u0 + u1) / 2, wc = (w0 + w1) / 2;
    return { tilt, centre: en.clone().multiplyScalar(d).addScaledVector(ew, wc).setX(uc), ru: (u1 - u0) / 2, rw: (w1 - w0) / 2, h };
  };
  // An eyepatch's strap: round the head in a plane that passes just over the patch and rises towards the other side.
  const roll = 0.21, sy = m.eye + 0.042, sn = new THREE.Vector3(Math.sin(roll), Math.cos(roll), 0), sx = new THREE.Vector3(Math.cos(roll), -Math.sin(roll), 0);
  let a0 = Infinity, a1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    if (Math.abs(x * sn.x + y * sn.y - sy * sn.y) > 0.007) continue;
    const u = x * sx.x + y * sx.y; a0 = Math.min(a0, u); a1 = Math.max(a1, u); z0 = Math.min(z0, z); z1 = Math.max(z1, z);
  }
  const strap = { roll, centre: sn.clone().multiplyScalar(sy * sn.y).addScaledVector(sx, (a0 + a1) / 2).setZ((z0 + z1) / 2), ru: (a1 - a0) / 2, rz: (z1 - z0) / 2 };
  return { name, hat: HATTED.has(name), eyeY: m.eye, eyeX: m.eyeX, noseY: m.nose, mouthY: m.mouth, chinY: m.chin, E, eyeZ, bridgeZ, noseZ, crown: g.boundingBox.max.y,
    earX: earX + 0.002, templeX: Math.min(templeX, earX) + 0.003, earY: m.eye + 0.008, earZ: -0.018, neckR, neckC: new THREE.Vector3((nk.min.x + nk.max.x) / 2, 0, (nk.min.z + nk.max.z) / 2),
    cap: above(0.5 * E, 0.21), scarf: above(0.6 * E, 0.52), strap };
}

/** The colour of a head's skin (linear), off its cheeks: between the nose and the eyes, beside the nose, facing
 *  forward (above any beard). The hands of the body it goes on are coloured to match it (D-065). */
function headSkin(geometry, map, m) {
  const img = map?.image, fallback = new THREE.Color(0.62, 0.42, 0.33);
  if (!img || typeof OffscreenCanvas === 'undefined') return fallback;
  const W = Math.min(img.width, 512), H = Math.round(W * img.height / img.width);
  const cx = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0, W, H);
  const px = cx.getImageData(0, 0, W, H).data, pos = geometry.attributes.position, uv = geometry.attributes.uv, nrm = geometry.attributes.normal;
  const r = [], g = [], b = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i), x = Math.abs(pos.getX(i));
    if (y < m.nose || y > m.eye - 0.008 || x < 0.014 || x > m.eyeX * 1.3 || nrm.getZ(i) < 0.55) continue;
    const k = (Math.min(H - 1, Math.floor(uv.getY(i) * H)) * W + Math.min(W - 1, Math.floor(uv.getX(i) * W))) * 4;
    r.push(px[k]); g.push(px[k + 1]); b.push(px[k + 2]);
  }
  if (r.length < 6) return fallback;
  const med = (a) => a.sort((p, q) => p - q)[a.length >> 1] / 255;
  return new THREE.Color().setRGB(med(r), med(g), med(b), THREE.SRGBColorSpace);      // stored linear, as the shaders mix
}

function addHead(name, set, geometry, map, viewsFrom = null) {
  const marks = HEAD_MARKS[name];
  if (!marks) throw new Error(`head "${name}" has no line in HEAD_MARKS (src/assets.js)`);
  const m = sizeHead(geometry, marks);
  addHeadMorphs(geometry, m);
  const fit = headFit(geometry, m, name);
  heads.push({ name, set, geometry, fit, viewsFrom, marks: m, skin: headSkin(geometry, map, m), hairs: HAIR_FOR[name] || null, hair: DYEABLE.has(name) ? hairMask(geometry, map, m) : null, lod: lodGeometry(geometry, 0.3, 0.04), materials: HEAD_TINTS.map((t) => new THREE.MeshLambertMaterial({ map, color: t })) });
}

/** Every point of a body where it is with all bones unturned (the pose the clips start from), as x, y, z triples. */
/**
 * The fisherman's outfit keeps the bare neck of the man it was drawn on, up to where his head was cut off (his jaw,
 * 8 cm over the Head joint), closed inside with a band in the jumper's colour. A head from the library brings a
 * neck of its own, narrower and set further back, so the outfit's neck stood out round it under the chin, pale and
 * flat (Matt's pictures, Dec 18: a flap hung from the jaw). Here that neck is pressed down to the top of the
 * collar: everything of the outfit higher than `from` over the Head joint, within `reach` of the joint's upright
 * and not behind `behind` (where the hood is), keeps a `keep`th of its height over `from`. What is left is the
 * collar's flat top, round whatever neck stands in it. Only outfits marked `neck` in OUTFITS. Returns how many
 * points were moved, or -1 if the shape is not in the pose it was made in. (D-090)
 */
const TUCK = { from: 0.012, reach: 0.085, behind: -0.062, keep: 0.12, sink: 0.04 };
function tuckNeck(root, mesh) {
  root.updateMatrixWorld(true);
  const g = mesh.geometry, pos = g.attributes.position, v = new THREE.Vector3(), raw = new THREE.Vector3();
  const hp = root.getObjectByName('Head').getWorldPosition(new THREE.Vector3());
  // (Only in the pose the shape was made in, where a point is where its own numbers say: checked, not assumed.)
  for (const i of [0, Math.floor(pos.count / 2), pos.count - 1]) { mesh.getVertexPosition(i, v); raw.fromBufferAttribute(pos, i); if (v.distanceTo(raw) > 1e-4) return -1; }
  // The band that closes the neck inside (tools/fit_character.py) is painted from one point of the picture: every
  // point of it has the same place on the picture, and nothing else near the neck shares one with so many. Its
  // inner ring and middle (the points of it that do not lie on the neck's own edge) are sunk `sink` under the
  // joint, so the band runs down into the collar round the neck that stands in it instead of lying under the chin.
  const uv = g.attributes.uv, near = [], byUv = new Map();
  for (let i = 0; i < pos.count; i++) {
    raw.fromBufferAttribute(pos, i); v.copy(raw); mesh.localToWorld(v);
    if (Math.abs(v.y - hp.y) < 0.14 && Math.hypot(v.x - hp.x, v.z - hp.z) < 0.12) { near.push(i); const k = `${uv.getX(i).toFixed(5)},${uv.getY(i).toFixed(5)}`; byUv.set(k, (byUv.get(k) || 0) + 1); }
  }
  const bandUv = [...byUv].sort((a, b) => b[1] - a[1])[0], band = new Set(bandUv && bandUv[1] >= 12 ? near.filter((i) => `${uv.getX(i).toFixed(5)},${uv.getY(i).toFixed(5)}` === bandUv[0]) : []);
  const at = (i) => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`, edge = new Set(near.filter((i) => !band.has(i)).map(at));
  let n = 0;
  for (const i of band) if (!edge.has(at(i))) {
    raw.fromBufferAttribute(pos, i); v.copy(raw); mesh.localToWorld(v); v.y = hp.y - TUCK.sink; mesh.worldToLocal(v); pos.setXYZ(i, v.x, v.y, v.z); n++;
  }
  // And it is painted from a dark point of the outfit's picture instead of the jumper's lightest: the inside of a
  // collar is in shade. (One of the darker points the outfit itself uses near the neck: a fold of the coat.)
  const img = mesh.material.map?.image;
  if (band.size && img && typeof OffscreenCanvas !== 'undefined') {
    const W = img.width, H = img.height, cv = new OffscreenCanvas(W, H), cx = cv.getContext('2d', { willReadFrequently: true });
    cx.drawImage(img, 0, 0); const px = cx.getImageData(0, 0, W, H).data;
    const lum = (i) => { const k = (Math.min(H - 1, Math.floor(uv.getY(i) * H)) * W + Math.min(W - 1, Math.floor(uv.getX(i) * W))) * 4; return 0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2]; };
    const others = near.filter((i) => !band.has(i)).sort((a, b) => lum(a) - lum(b)), dark = others[Math.floor(others.length * 0.08)];
    if (dark !== undefined) { for (const i of band) uv.setXY(i, uv.getX(dark), uv.getY(dark)); uv.needsUpdate = true; }
  }
  for (let i = 0; i < pos.count; i++) {
    raw.fromBufferAttribute(pos, i); v.copy(raw); mesh.localToWorld(v);
    const x = v.x - hp.x, y = v.y - hp.y, z = v.z - hp.z;
    // (From 4 cm up there is nothing of the coat within 11 cm: whatever is there is neck, the nape too.)
    if (y <= TUCK.from || y > 0.14 || (y > 0.04 ? Math.hypot(x, z) > TUCK.reach + 0.025 : Math.hypot(x, z) > TUCK.reach || z < TUCK.behind)) continue;
    v.y = hp.y + TUCK.from + (y - TUCK.from) * TUCK.keep;
    mesh.worldToLocal(v); pos.setXYZ(i, v.x, v.y, v.z); n++;
  }
  if (n) { pos.needsUpdate = true; g.computeBoundingSphere(); }      // (normals left as drawn)
  return n;
}

function restPositions(root, mesh) {
  root.updateMatrixWorld(true);
  const n = mesh.geometry.attributes.position.count, out = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { mesh.getVertexPosition(i, v); mesh.localToWorld(v); out[i * 3] = v.x; out[i * 3 + 1] = v.y; out[i * 3 + 2] = v.z; }
  return out;
}

/**
 * Where add-ons sit on an outfit (people.js makeAddon), measured on the body in its rest pose:
 *   headAt     the Head bone in the neck bone's space (a neck scarf hangs on the neck bone)
 *   collarTop  the top of the collar round the neck, relative to the Head bone
 *   pack       where a pack and its straps go, in the chest bone's space: the back's surface behind the chest, and
 *              on the line each strap takes over the shoulder, the shoulder's top and its back and front surfaces,
 *              and the front of the chest at armpit height
 */
function bodyFit(root, mesh) {
  const R = restPositions(root, mesh), n = R.length / 3;
  const at = (name) => root.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  const hp = at('Head'), cp = at('spine_03'), np = at('neck_01');
  let collarTop = -Infinity;
  for (let i = 0; i < n; i++) { const x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2]; if (y > hp.y - 0.16 && Math.hypot(x - hp.x, z - hp.z) < 0.085) collarTop = Math.max(collarTop, y); }
  // The strap's line over the shoulder: outside the collar, inside the arm. Its top is measured a little further out
  // than the strap lies, where no stand-up collar or hood is in the way.
  const X = 0.105, top = cp.y + 0.1, bottom = cp.y - 0.18, zs = [];
  const S = { top: -Infinity, back: Infinity, front: -Infinity, chest: -Infinity };
  for (let i = 0; i < n; i++) {
    const x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2], ax = Math.abs(x);
    if (ax < 0.11 && y > bottom + 0.03 && y < top - 0.05 && z < cp.z - 0.03) zs.push(z);
    if (ax > X + 0.01 && ax < X + 0.04 && Math.abs(z - cp.z) < 0.12 && y > cp.y) S.top = Math.max(S.top, y);
  }
  // A hood or a stand-up collar can still reach that far out: the shoulder's top is never more than a hand's width
  // above the shoulder joint.
  const joint = at('upperarm_l').y;
  S.top = Math.min(Math.max(S.top, joint + 0.045), joint + 0.085);
  // The surfaces the strap lies on: the typical one, not the furthest out (a lapel, a pouch or a buckle would hold
  // the strap off the coat).
  const sb = [], sf = [], cf = [];
  for (let i = 0; i < n; i++) {
    const x = R[i * 3], y = R[i * 3 + 1], z = R[i * 3 + 2], ax = Math.abs(x);
    if (ax > X - 0.01 && ax < X + 0.04 && y > S.top - 0.06 && y < S.top - 0.02) (z < cp.z ? sb : sf).push(z);
    if (Math.abs(ax - X) < 0.025 && y > cp.y - 0.03 && y < cp.y + 0.04 && z > cp.z + 0.04) cf.push(z);
  }
  const part = (list, f, fallback) => (list.length ? list.sort((a, b) => a - b)[Math.min(list.length - 1, Math.floor(list.length * f))] : fallback);
  S.back = part(sb, 0.25, cp.z - 0.09); S.front = part(sf, 0.75, cp.z + 0.09); S.chest = part(cf, 0.7, cp.z + 0.12);
  zs.sort((a, b) => a - b);
  const backZ = zs.length ? zs[Math.floor(zs.length * 0.08)] : cp.z - 0.12;
  return { headAt: hp.clone().sub(np), collarTop: collarTop - hp.y,
    pack: { x: X, top: top - cp.y, bottom: bottom - cp.y, backZ: backZ - cp.z, shoulderTop: S.top - cp.y, shoulderBack: S.back - cp.z, shoulderFront: S.front - cp.z, chestFront: S.chest - cp.z } };
}

/**
 * Shape tweaks for a head, as morph targets: each person gets a mix, so one head gives many faces. Small (D-064:
 * the old ones could narrow a jaw by a third and made long, pinched and squashed faces), and placed by the head's
 * own marks (its eye line, nose and chin), not by where they fall on an average head. The base of the neck stays
 * put so it always sits inside the collar. Head space: +y up, +z forward.
 */
const MORPHS = ['wide', 'tall', 'jaw', 'chin', 'nose', 'brow'];
/** The mouth open (step 8, D-096): one more shape on every head, after the six a face is made of. It is the first
 *  of the mouth shapes real lip sync will need (the plan, "Talking mouths"), made the same way from the same marks:
 *  the jaw and lower lip drop from the mouth line down, and nothing above it moves. open: metres the chin drops. */
export const MOUTH = { index: 6, open: 0.012, back: 0.003 };
/** Afraid, and angry (phase 4, build 6, D-156): two more, after the mouth. Afraid: the inner ends of the eyebrows go up, the eyes come open, and the mouth pulls down at its
 *  corners and will not quite shut. Angry: the eyebrows come down and together over the nose, the eyes narrow, the mouth is pressed shut and square. Metres each moves at its most. */
export const MOODS = { fear: 7, anger: 8, up: 0.011, down: 0.0105, wide: 0.0044, narrow: 0.003, corner: 0.0072, part: 0.7 };
function addHeadMorphs(g, m) {
  if (g.morphAttributes.position) return;
  const P = g.attributes.position, n = P.count, E = m.eye - m.chin;
  const ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const vOf = (y) => (y - m.chin) / E;                              // 0 at the chin, 1 at the eye line
  let noseZ = -Infinity;                                            // the front of the face: tip of the nose
  for (let i = 0; i < n; i++) if (Math.abs(P.getY(i) - m.nose) < 0.012 && Math.abs(P.getX(i)) < 0.02) noseZ = Math.max(noseZ, P.getZ(i));
  const vNose = vOf(m.nose);
  const targets = [...MORPHS, 'open', 'fear', 'anger'].map(() => new Float32Array(n * 3));
  const [wide, tall, jaw, chin, nose, brow, open, fear, anger] = targets, vMouth = vOf(m.mouth);
  for (let i = 0; i < n; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const v = vOf(y), front = ss(noseZ - 0.09, noseZ - 0.02, z);
    const keep = ss(m.chin - 0.045, m.chin + 0.005, y);            // 0 at the base of the neck
    wide[i * 3] = x * 0.05 * keep;
    tall[i * 3 + 1] = (y - m.mouth) * 0.035 * ss(0.3, 1.0, v);
    jaw[i * 3] = x * 0.09 * keep * (1 - ss(0.45, 0.9, v));
    const low = keep * (1 - ss(0.2, 0.5, v)) * front;
    chin[i * 3 + 2] = 0.009 * low;
    chin[i * 3 + 1] = -0.004 * low;
    nose[i * 3 + 2] = 0.011 * Math.exp(-((x / 0.025) ** 2) - (((v - vNose) / 0.22) ** 2)) * front;
    brow[i * 3 + 2] = 0.006 * Math.exp(-(((v - 1.28) / 0.16) ** 2)) * front * (1 - Math.exp(-((x / 0.02) ** 2)) * 0.5);
    // (From just under the mouth line down, on the front of the face; fading out to the sides and at the neck.)
    const drop = (1 - ss(vMouth - 0.07, vMouth + 0.005, v)) * front * keep * (1 - ss(0.035, 0.075, Math.abs(x)));
    open[i * 3 + 1] = -MOUTH.open * drop;
    open[i * 3 + 2] = -MOUTH.back * drop;
    // (In a face: ax is how far off the middle, bump(v, at, by) how much of a thing at that height this point is part of.)
    const ax = Math.abs(x), s = Math.sign(x), bump = (q, at, by) => Math.exp(-(((q - at) / by) ** 2)), F = front, D = MOODS;
    const browAt = bump(v, 1.24, 0.17) * F, inner = 1 - ss(0.008, 0.036, ax), outer = ss(0.02, 0.04, ax) * (1 - ss(0.05, 0.07, ax)), lid = bump(v, 1.075, 0.05) * bump(ax, 0.031, 0.014) * F, under = bump(v, 0.93, 0.045) * bump(ax, 0.031, 0.014) * F, corner = bump(v, vMouth, 0.09) * bump(ax, 0.026, 0.011) * F, lips = bump(v, vMouth, 0.1) * (1 - ss(0.012, 0.03, ax)) * F;
    fear[i * 3 + 1] = browAt * (D.up * inner + D.up * 0.3 * outer) + lid * D.wide - under * D.wide * 0.6 - corner * D.corner - MOUTH.open * D.part * drop; fear[i * 3] = corner * s * 0.0025; fear[i * 3 + 2] = -MOUTH.back * D.part * drop;
    anger[i * 3 + 1] = browAt * (-D.down * inner + D.down * 0.25 * outer) - lid * D.narrow + under * D.narrow * 0.7 - corner * D.corner * 0.55 + lips * 0.0012; anger[i * 3] = -browAt * inner * s * 0.0028 * ss(0.004, 0.014, ax) + corner * s * 0.0022; anger[i * 3 + 2] = browAt * inner * 0.0028;
  }
  g.morphAttributes.position = targets.map((t) => new THREE.Float32BufferAttribute(t, 3));
  g.morphTargetsRelative = true;
}

/** Which limb each point of a body moves with: 0 the body and legs, 1 the left arm, 2 the right (by its strongest bone). */
function limbGroups(mesh) {
  const si = mesh.geometry.attributes.skinIndex, sw = mesh.geometry.attributes.skinWeight, out = new Uint8Array(si.count);
  const kind = mesh.skeleton.bones.map((b) => (/^(upperarm|lowerarm|hand)_l$/.test(b.name) ? 1 : /^(upperarm|lowerarm|hand)_r$/.test(b.name) ? 2 : 0));
  for (let i = 0; i < si.count; i++) {
    const w = [0, 0, 0];
    for (let k = 0; k < 4; k++) w[kind[si.getComponent(i, k)]] += sw.getComponent(i, k);
    out[i] = w[1] > w[0] && w[1] >= w[2] ? 1 : w[2] > w[0] ? 2 : 0;
  }
  return out;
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
 * For the tests (D-090): how each head's picture is laid out, and where a dyeable head's mask says hair.
 * inOwnViews: points drawn from the views the sides and the crown have to themselves (the band under the front and
 * back views: the head's file says where it begins). dye: of the points on the scalp (above the brows, not facing forward, or right on top), at the sides
 * (in those views, above the nose) and on the lower face (from the ears forward, below the nose), the share dyed.
 */
export function hairReport() {
  const out = {};
  for (const h of heads) {
    const g = h.geometry, pos = g.attributes.position, uv = g.attributes.uv, nrm = g.attributes.normal, m = h.marks;
    const inOwn = (i) => h.viewsFrom != null && uv.getY(i) > h.viewsFrom;
    let own = 0; for (let i = 0; i < uv.count; i++) if (inOwn(i)) own++;
    const r = { points: uv.count, inOwnViews: own, dye: null };
    if (h.hair) {
      const t = h.hair.map.image, W = t.width, H = t.height, d = t.data, n = { scalp: [0, 0], sides: [0, 0], lowerFace: [0, 0] };
      for (let i = 0; i < uv.count; i++) {
        const v = (pos.getY(i) - m.chin) / (m.eye - m.chin), dyed = d[Math.min(H - 1, Math.floor(uv.getY(i) * H)) * W + Math.min(W - 1, Math.floor(uv.getX(i) * W))] > 128 ? 1 : 0;
        const k = pos.getZ(i) > -0.02 && pos.getY(i) < m.nose && Math.abs(pos.getX(i)) < m.eyeX * 2.6 && v > -0.3 ? 'lowerFace'
          : inOwn(i) && pos.getY(i) > m.nose && nrm.getY(i) < 0.6 ? 'sides' : v > 1.45 && (nrm.getZ(i) < 0.3 || v > 1.9) ? 'scalp' : null;
        if (k) { n[k][0] += dyed; n[k][1]++; }
      }
      r.dye = Object.fromEntries(Object.entries(n).map(([k, [a, b]]) => [k, b ? +(a / b).toFixed(2) : null]));
    }
    out[h.name] = r;
  }
  return out;
}
/** A head's marks and measurements (for the preview page and the checks). */
export const headInfo = (name) => { const b = baseInfo(name); if (b) return { name, set: name === BASES.f ? 'f' : 'm', marks: b.marks, fit: null }; const h = heads.find((x) => x.name === name); return h && { name: h.name, set: h.set, marks: h.marks, fit: h.fit }; };
/** An outfit's measurements for add-ons (for the checks). */
export const outfitInfo = (name) => characters[name] && { set: characters[name].set, fit: characters[name].fit };

/**
 * A person's look: everything that decides how they appear, as one plain record, so it can be saved (the player's,
 * made in the character creator later) or worked out from a number (everyone in town):
 *   { set: 'm'|'f', outfit, colour (outfit colour version), head, tint (skin), face: six shape tweaks -1..1,
 *     build: 'average'|'slim'|'heavy', hair: a HAIR_COLOURS name or null (the head's own),
 *     extras: [{ kind: 'cap'|'headscarf'|'glasses'|'eyepatch'|'scarf'|'pack', colour }] }
 */
const reservedLooks = new Set();
/** One of the six named people's fixed look (step 6, D-092; src/routines.js): nobody whose look is worked out from a
 *  number is given the same outfit with the same head, so the six are told apart at a glance. */
export function reserveLook(look) { if (look.base) keepLook(look); else reservedLooks.add(look.outfit + '|' + look.head); }
/**
 * Somebody with a body, a face and clothes of their own (the six, the Mouton sisters; build D, D-147): their shapes are made and their pictures
 * painted once, while the first place loads, and kept, so the game never stops for one of them coming through a door (warmPeople).
 */
const keptLooks = [], keptPaint = []; export function keepLook(look) { keptLooks.push(look); }
/** How large the townsfolk's own pictures are (a face, across): half as large on the simpler settings. */
export const PICTURES = { town: 1024 };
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
  // (An outfit and head that belong to one of the six: the next head along instead.)
  for (let k = 0; k < fits.length && reservedLooks.has(outfit + '|' + head.name); k++) head = fits[(fits.indexOf(head) + 1) % fits.length];
  if (opts.head) head = heads.find((h) => h.name === opts.head) || head;
  const tint = Math.floor(rand() * head.materials.length);
  // Each tweak is the sum of two rolls: mostly near the middle, seldom at an end (D-064).
  const face = MORPHS.map(() => rand() + rand() - 1);
  const look = { set, outfit, colour, head: head.name, tint, face, build, hair: null, extras: [] };
  if (opts.plain) { look.tint = 0; look.face.fill(0); look.hair = opts.hair ?? null; if (opts.face) look.face = MORPHS.map((_, i) => opts.face[i] ?? 0); if (opts.extras) look.extras = opts.extras.map((kind) => ({ kind, colour: 'rust' })); return look; }
  // Variety (hair colours and add-ons): their own sequence too, so nobody's outfit, head or face changed.
  const vr = seeded(index * 104729 + 7);
  const pickOf = (list) => list[Math.floor(vr() * list.length)];
  const cloths = Object.keys(CLOTH_COLOURS);
  if (vr() < 0.5) look.hair = pickOf(head.hairs || (set === 'f' ? ['black', 'darkbrown', 'brown', 'brown', 'auburn', 'blond', 'grey', 'white']
                                             : ['black', 'black', 'darkbrown', 'brown', 'brown', 'auburn', 'blond', 'grey', 'white']));
  if (!head.fit.hat && vr() < 0.3) look.extras.push({ kind: set === 'f' ? 'headscarf' : 'cap', colour: pickOf(cloths) });
  const eyes = vr();
  // An eyepatch's strap goes round the head itself: not over a head's own hat.
  if (eyes < 0.12) look.extras.push({ kind: 'glasses' }); else if (eyes < 0.16 && !head.fit.hat) look.extras.push({ kind: 'eyepatch' });
  // A scarf only where there is neck to wind it round, between this outfit's collar and this head's chin.
  if (vr() < 0.22 && scarfRoom(head, characters[outfit].fit) >= 1) look.extras.push({ kind: 'scarf', colour: pickOf(cloths) });
  if (vr() < 0.15) look.extras.push({ kind: 'pack', colour: pickOf(['olive', 'grey', 'navy', 'rust', 'sage']) });
  if (opts.extras) look.extras = opts.extras.map((kind) => ({ kind, colour: 'rust' }));     // previews and tests
  if (opts.face) look.face = MORPHS.map((_, i) => opts.face[i] ?? 0);
  if (opts.skin) look.skin = opts.skin;
  if (opts.height) look.height = opts.height;
  return look;
}

/** What makes two people look the same at a glance: the outfit and its colour, the head, the hair, and what they
 *  wear on top (step 6, D-092: each of the six has a combination nobody else is given). */
export const lookKey = (l) => (l.base ? [l.set, l.faceOf || '', l.skin, l.top, l.bottom, l.hairStyle, l.hair || '', l.beard, l.hat || '', l.glasses ? 'glasses' : '', l.armor || '', l.gloves || ''] : [l.outfit, l.colour, l.head, l.hair || '', (l.extras || []).map((e) => e.kind + ':' + (e.colour || '')).sort().join('+')]).join('|');

/** How many turns of a scarf fit between an outfit's collar and a head's chin (0, 1 or 2). */
export function scarfRoom(head, bodyFit) {
  const gap = (head.marks.chin - 0.004) - (bodyFit.collarTop - 0.01);
  return gap >= 0.06 ? 2 : gap >= 0.034 ? 1 : 0;
}

/** The look a new game starts with before the character creator has been used (and for tests that skip it). */
export const DEFAULT_PLAYER_LOOK = { base: true, set: 'm', outfit: 'jonah', head: 'jonah', top: 'sweater', bottom: 'canvas', hairStyle: 'cropped', hair: null, beard: 'none', skin: 1, scars: {}, marks: {}, face: [0, 0, 0, 0, 0, 0], build: 'average', extras: [], height: 0, colour: 0, tint: 0 };
/** Whether a look is one of Jonah's or Wren's (src/base.js), rather than an outfit with a head on it. */
export const onBase = (look) => !!look?.base;
/** A look on the base people, mended so that it always makes somebody. */
function validBase(look) {
  const l = { ...DEFAULT_PLAYER_LOOK, ...look }, has = (o, k, d) => (k in o ? k : d);
  l.set = l.set === 'f' ? 'f' : 'm'; l.outfit = l.head = BASES[l.set]; l.colour = l.tint = 0;
  const own = TOWN[l.set], of = (list, k, or) => (list.includes(k) ? k : or);      // (the townsfolk's own things: build D)
  l.top = l.top === 'none' ? 'none' : of(own.tops, l.top, has(TOPS, l.top, 'sweater')); l.bottom = l.bottom === 'none' ? 'none' : of(own.bottoms, l.bottom, has(BOTTOMS, l.bottom, 'canvas'));
  // (Armor and gloves go over the clothes anybody can wear, not over the townsfolk's own: their files do not say what lies under what.)
  const over = l.top === 'none' || l.top in TOPS; l.armor = over ? of(ARMOR, l.armor, null) : null; l.gloves = over ? of(GLOVES, l.gloves, null) : null;
  l.hairStyle = of(own.hair, l.hairStyle, has(HAIR, l.hairStyle, l.set === 'f' ? 'tail' : 'cropped'));
  l.beard = l.set === 'm' ? of(own.beards, l.beard, has(BEARDS, l.beard, 'none')) : 'none'; for (const k of ['hair', 'brow', 'beardHair']) if (l[k] != null && !(l[k] in HAIR_COLOURS) && !(l[k] in TOWN_HAIR)) l[k] = null;
  l.hat = of(own.hats, l.hat, null); l.faceOf = of(own.faces, l.faceOf, null); l.glasses = !!l.glasses;
  l.skin = Math.max(0, Math.min(SKINS.length - 1, Math.round(+l.skin || 0)));
  l.scars = Object.fromEntries(Object.entries(l.scars || {}).filter(([k, v]) => k in FACE_SCARS && (v === 'l' || v === 'r')));
  l.marks = Object.fromEntries(Object.entries(l.marks || {}).filter(([k, v]) => k in PLACES && marksFor(k).includes(v)));
  l.face = MORPHS.map((_, i) => Math.max(-1, Math.min(1, +(l.face?.[i] ?? 0)))); if (!BUILD_VARIANTS[l.build]) l.build = 'average';
  l.height = Math.max(-CREATOR.height, Math.min(CREATOR.height, Math.round(+l.height || 0))); l.extras = [];
  return l;
}
/**
 * The player's look from before Jonah and Wren (an outfit with a head on it), moved over to them: as tall and as broad, the
 * face's own sliders, the hair nearest to what that head had, in its colour, and clothes near to what was worn. (Saves of version 5 and before.)
 */
export function toBase(look) {
  if (!look || look.base) return look ? validBase(look) : validBase(DEFAULT_PLAYER_LOOK);
  const f = look.set === 'f', head = { deckhand: ['shaggy', 'darkbrown', 1], curly: ['curls', 'black', 6, 'short'], ponytail: ['tail', 'grey', 1, 'big'], scarred: ['shaved', 'grey', 1, 'stubble'], elder: ['bald', 'white', 1, 'mustache'], fisher: ['cropped', 'brown', 1, 'short'],
    short_dark: ['bob', 'darkbrown', 1], braids: ['braids', 'black', 6], auburn: ['cropped', 'auburn', 0], silver_bun: ['bun', 'grey', 1] }[look.head] || [f ? 'tail' : 'cropped', null, 1];
  const worn = { fisher: ['coat', 'wool'], dockhand: ['jacket', 'wool'], salvager: ['jacket', 'patched'], mechanic: ['coat', 'denim'], farmer: ['shirt', 'denim'], trader: ['coat', 'canvas'], net_mender: ['sweater', 'wool'], crop_grower: ['shirt', 'denim'], salvage_diver: ['sweater', 'patched'],
    scavenger: ['coat', 'canvas'], harbor_hand: ['shirt', 'canvas'], watchwoman: ['jacket', 'canvas'], market_seller: ['shirt', 'patched'] }[look.outfit] || ['sweater', 'canvas'];
  return validBase({ base: true, set: look.set, top: worn[0], bottom: worn[1], hairStyle: head[0], hair: look.hair ?? head[1], beard: head[3] || 'none', skin: Math.max(0, Math.min(SKINS.length - 1, head[2] - Math.round((look.skin || 0) * 0.7))), face: look.face, build: look.build, height: look.height });
}

/**
 * What the character creator offers (D-065; since D-130 all of it for Jonah and Wren, src/base.js): clothes as tops and
 * bottoms, haircuts either of them can wear, his beards, face scars, and tattoos and scars for the arms, hands and neck.
 * Height: up to 8 cm either way of the set's height.
 */
export const CREATOR = {
  tops: Object.keys(TOPS), bottoms: Object.keys(BOTTOMS), hair: Object.keys(HAIR), beards: Object.keys(BEARDS), scars: Object.keys(FACE_SCARS), places: Object.keys(PLACES), skins: SKINS.map(([n]) => n),
  morphs: ['wide', 'tall', 'jaw', 'chin', 'nose', 'brow'],
  builds: ['slim', 'average', 'heavy'],
  height: 8,                                // cm either way
  hairColours: Object.keys(HAIR_COLOURS),
};
/** How many shades either way an old look's face could be (validLook, for the townsfolk's looks). */
const OLD_SKIN = 3;
/** Standing height in metres of a look (men 1.80, women 1.68, plus the creator's height). */
export const lookHeight = (look) => (look.set === 'f' ? 1.68 : 1.80) + (look.height || 0) / 100;
/** Colour versions an outfit has, and the hair colours a head can be given (null: its hair can't be dyed). */
export const outfitColours = (name) => characters[name]?.materials.length || 1;
export const headHairs = (name) => { const h = heads.find((x) => x.name === name); return h?.hair ? (h.hairs || Object.keys(HAIR_COLOURS)) : null; };
/** A skin shade from -3 (darker) to +3 (lighter): the face's picture multiplied by it, and the hands matched. */
const skinShade = (k) => (k < 0 ? 1 + 0.085 * k : 1 + 0.06 * k);
const headMats = new Map();
/** A head with its own hair and one with dyed hair, for the paints they bleed on (src/blood.js, `readyBlood`): from far off, as a place loads, nobody has a head of their own yet. */
export function headKinds() { const h = heads.find((x) => x.hair) || heads[0]; return [h.materials[0], headMaterial(h, 0, 0, Object.keys(HAIR_COLOURS)[0])].map((material) => ({ material, geometry: h.geometry })); }
function headMaterial(h, tint, skin, hair) {
  const base = h.materials[tint] || h.materials[0];
  let mat = base;
  if (skin) {
    const key = `${h.name}|${tint}|${skin}`;
    if (!headMats.has(key)) { const m = base.clone(); m.color.multiplyScalar(skinShade(skin)); headMats.set(key, m); }
    mat = headMats.get(key);
  }
  return hairMaterial(`${h.name}|${tint}|${skin}`, mat, h.hair, hair);
}
/** A body material whose bare skin (the outfit's skin mask) is coloured towards `target` (one per person). */
function skinMaterial(base, skin, target) {
  const m = base.clone(), u = { skinMask: { value: skin.mask }, skinRef: { value: skin.ref }, skinTarget: { value: target } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D skinMask; uniform vec3 skinRef; uniform vec3 skinTarget;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          float sm = texture2D(skinMask, vMapUv).r;
          vec3 k = clamp(skinTarget / max(skinRef, vec3(0.01)), vec3(0.15), vec3(2.5));   // the painted skin's light and shade, in the head's colour
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * k, sm);
        }`);
  };
  m.customProgramCacheKey = () => 'skin';
  m.userData.own = true;                    // this person's own: thrown away with them (npc.js dispose)
  return m;
}

const OLD_LOOK = { set: 'm', outfit: 'fisher', colour: 0, head: 'deckhand', tint: 0, face: [0, 0, 0, 0, 0, 0], build: 'average', hair: null, extras: [], height: 0, skin: 0 };
/** A look from a save or the creator, mended so it always makes a person (unknown names fall back to defaults). */
export function validLook(look) {
  if (!look || look.base) return validBase(look || DEFAULT_PLAYER_LOOK);
  const l = { ...OLD_LOOK, ...look };
  if (!characters[l.outfit]) l.outfit = OLD_LOOK.outfit;
  const c = characters[l.outfit];
  l.set = c.set;
  if (!heads.find((h) => h.name === l.head && h.set === l.set)) l.head = heads.find((h) => h.set === l.set).name;
  l.colour = Math.min(Math.max(0, l.colour | 0), c.materials.length - 1);
  l.tint = Math.min(Math.max(0, l.tint | 0), HEAD_TINTS.length - 1);
  l.face = MORPHS.map((_, i) => Math.max(-1, Math.min(1, +(l.face?.[i] ?? 0))));
  if (!BUILD_VARIANTS[l.build]) l.build = 'average';
  if (l.hair != null && !(l.hair in HAIR_COLOURS)) l.hair = null;
  l.extras = (l.extras || []).filter((e) => e && ['cap', 'headscarf', 'glasses', 'eyepatch', 'scarf', 'pack'].includes(e.kind));
  l.height = Math.max(-CREATOR.height, Math.min(CREATOR.height, Math.round(+l.height || 0)));
  l.skin = Math.max(-OLD_SKIN, Math.min(OLD_SKIN, Math.round(+l.skin || 0)));
  return l;
}

/** A person made from a look. */
/** Somebody on Jonah's or Wren's body (src/base.js): two things to draw, whatever they wear. opts.size: how large their pictures are. */
function makeBasePerson(look, opts) {
  const name = BASES[look.set], D = dressed(name, look, lodGeometry), obj = SkeletonUtils.clone(D.template);
  const scale = SET_SCALE[look.set] * (1 + (look.height || 0) / 100 / (look.set === 'f' ? 1.68 : 1.80)); obj.scale.setScalar(scale);
  const build = combineBuilds(BUILD_VARIANTS[look.build] || {}); let body = null; obj.traverse((o) => { if (o.isSkinnedMesh) body = o; });
  body.material = bodyMaterial(look, opts.size); body.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3); body.userData.lods = [body.geometry, D.lod];
  applyBuild(obj, body, `${name}|${look.build}`, build);
  const H = headOf(name, look), head = new THREE.Mesh(H.geometry, headPaint(look, opts.size)); head.name = 'head'; head.castShadow = true;
  head.userData.headName = name; head.userData.lods = [H.geometry, H.lod]; head.morphTargetInfluences = [...look.face, 0, 0, 0]; obj.getObjectByName('Head').add(head);
  return { obj, body, head: name, headMesh: head, scale, build: look.build, set: look.set, look, skinColour: baseSkin(name, look.skin) };
}
/** A base head with its hair, beard, hat and glasses on, with the shapes a face is made of and the mouth's (addHeadMorphs). */
const headOf = (name, look) => headed(name, look, (geometry, marks) => {
  geometry.computeBoundingBox(); geometry.computeBoundingSphere(); addHeadMorphs(geometry, marks);
  return { geometry, marks, lod: lodGeometry(geometry, 0.3, 0.04) };
});

export function makePerson(look, opts = {}) {
  if (look.base) return makeBasePerson(look, opts);
  const { template, materials, set, lod, fit, womanBuilt } = characters[look.outfit];
  const obj = SkeletonUtils.clone(template);
  const scale = (SET_SCALE[set] ?? 1) * (1 + (look.height || 0) / 100 / (set === 'f' ? 1.68 : 1.80));
  obj.scale.setScalar(scale);
  const build = opts.drawnBuild ? structuredClone(ONE) : combineBuilds((!womanBuilt && BASE_BUILD[set]) || {}, BUILD_VARIANTS[look.build] || {});
  let mat = materials[look.colour] || materials[0];
  const pickHead = heads.find((h) => h.name === look.head) || heads.find((h) => h.set === set);
  const headMat = headMaterial(pickHead, look.tint, look.skin || 0, look.hair);
  // Bare hands and forearms take the colour of the face on top (D-065): the head's skin, shaded as its picture is.
  const skin = characters[look.outfit].skin, skinColour = pickHead.skin.clone().multiply(headMat.color);
  if (skin) mat = skinMaterial(mat, skin, skinColour);
  let body = null, oldHead = null;
  obj.traverse((o) => {
    if (o.isSkinnedMesh) { body = o; o.material = mat; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3); o.userData.lods = [o.geometry, lod]; }   // fixed sphere, so culling never re-measures the skinned mesh
    else if (o.isMesh && o.name === 'head') oldHead = o;
  });
  applyBuild(obj, body, `${look.outfit}|${opts.drawnBuild ? 'drawn' : look.build}`, build);
  const head = new THREE.Mesh(pickHead.geometry, headMat);
  head.name = 'head'; head.userData.headName = pickHead.name;
  head.userData.lods = [pickHead.geometry, pickHead.lod];
  head.morphTargetInfluences = [...look.face, 0, 0, 0];        // (the six of the face, the mouth shut, and nothing wrong)
  head.castShadow = true;
  (oldHead ? oldHead.parent : obj.getObjectByName('Head')).add(head);     // headless outfits: straight onto the Head bone
  oldHead?.removeFromParent();
  for (const e of look.extras) {
    const a = makeAddon(e.kind, e.colour, { head: pickHead.fit, body: fit, chest: build.chest, turns: scarfRoom(pickHead, fit), hatted: look.extras.some((x) => x.kind === 'cap' || x.kind === 'headscarf') });
    if (a) obj.getObjectByName(a.bone)?.add(a.object);
  }
  return { obj, body, head: pickHead.name, headMesh: head, scale, build: look.build, set, look, skinColour };
}

let crowdLook = null;
/** The benchmark's (v14, D-130): the town's crowd in Jonah's and Wren's bodies, made from look(index); null: as they are. */
export function dressCrowd(look) { crowdLook = look; }
/** Person number `index` in town (always the same look). opts.head forces a head; opts.plain: no tweaks or extras. */
export function makeCharacter(index, opts = {}) {
  if (crowdLook) return makePerson(crowdLook(index), { size: 512, ...opts });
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
  for (const k of keptLooks) { const look = validLook(k), n = BASES[look.set], D = dressed(n, look, lodGeometry), H = headOf(n, look); [D.geometry, D.lod, H.geometry, H.lod].forEach(add); keptPaint.push(bodyMaterial(look, PICTURES.town), headPaint(look, PICTURES.town)); }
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
    out[name] = { tucked: c.tucked, closed: c.holes, left: left.length, biggestLeft: Math.max(0, ...left.map((l) => l.length)), info: c.holeInfo, hem: c.hem };
  }
  return out;
}

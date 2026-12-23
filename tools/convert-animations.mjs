// Converts the Quaternius Universal Animation Library clips (CC0, art/animations/) onto Wasteland's skeleton, once,
// at build time, and writes public/assets/characters/animations.json for the game to load.
//
// The library's rig has the same bone names as ours but rests in a T-pose; every Wasteland body rests in the
// fisherman's pose (tools/skeleton_reference.json). For every frame, each bone gets the library bone's turn away
// from its T-pose, applied to our rest pose after a fixed correction that maps our bone's rest direction onto the
// library's. Hip movement is scaled by leg length, and in standing clips the lowest foot is kept on the ground.
// Usage: node tools/convert-animations.mjs
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import fs from 'fs';

const FPS = 30;
const SOURCES = { ual1: 'art/animations/UAL1_Standard.glb', ual2: 'art/animations/UAL2_Standard.glb' };
// Which clips the game gets. The first group replaces the KayKit clips the game used; the rest are for routines to come.
const PICK = {
  ual1: ['Idle_Loop', 'Idle_Talking_Loop', 'Walk_Loop', 'Walk_Formal_Loop', 'Jog_Fwd_Loop', 'Sprint_Loop',
    'Sitting_Enter', 'Sitting_Idle_Loop', 'Sitting_Exit', 'Sitting_Talking_Loop', 'Interact', 'PickUp_Table',
    'Fixing_Kneeling', 'Punch_Jab', 'Punch_Cross', 'Hit_Chest', 'Hit_Head', 'Death01', 'Crouch_Idle_Loop', 'Push_Loop',
    'Idle_Torch_Loop', 'Roll',
    // step 5b (D-080): sneaking, and a gun in the hand
    'Crouch_Fwd_Loop', 'Pistol_Idle_Loop', 'Pistol_Aim_Neutral', 'Pistol_Shoot', 'Pistol_Reload',
    // phase 4, build 2 (D-125): townsfolk in the water
    'Swim_Fwd_Loop', 'Swim_Idle_Loop'],
  ual2: ['Idle_FoldArms_Loop', 'Idle_No_Loop', 'Yes', 'Consume', 'Farm_Harvest', 'Farm_PlantSeed', 'Farm_Watering',
    'TreeChopping_Loop', 'Walk_Carry_Loop', 'Chest_Open', 'Idle_Lantern_Loop', 'Idle_Rail_Loop', 'Idle_Rail_Call',
    'LayToIdle', 'OverhandThrow', 'Hit_Knockback',
    // fighting moves (step 5a, D-075): the heavy blow and its recovery, a guard, a guard knocked aside
    'Melee_Hook', 'Melee_Hook_Rec', 'Sword_Block', 'Idle_Shield_Loop', 'Idle_Shield_Break'],
};
// Lying and falling clips keep their own height. (Hit_Knockback was missing from this until Dec 17: with its feet
// in the air as it fell, "the lowest foot on the ground" pushed the whole body 30 cm under the street. Matt's video.)
// (Swimming, nobody's feet are on anything: D-125.)
const NOT_GROUNDED = /^(Death|LayToIdle|Lie_|Hit_Knockback|Swim_)/;
// Runs are put on the ground once for the whole clip, at the lowest point any foot reaches in it, not frame by frame:
// between steps a runner has both feet off the ground, and frame by frame that time was pressed flat, so the foot
// coming forward skimmed the street (D-088; Matt, Dec 18: people running look like they are "gliding or ice skating").
const RUNS = /^(Jog_Fwd_Loop|Sprint_Loop)$/;
const BONES = ['root', 'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head'];
for (const s of 'lr') BONES.push(`clavicle_${s}`, `upperarm_${s}`, `lowerarm_${s}`, `hand_${s}`, `thigh_${s}`, `calf_${s}`, `foot_${s}`, `ball_${s}`, `ball_leaf_${s}`);
const PARENT = { pelvis: 'root', spine_01: 'pelvis', spine_02: 'spine_01', spine_03: 'spine_02', neck_01: 'spine_03', Head: 'neck_01' };
for (const s of 'lr') Object.assign(PARENT, { [`clavicle_${s}`]: 'spine_03', [`upperarm_${s}`]: `clavicle_${s}`, [`lowerarm_${s}`]: `upperarm_${s}`,
  [`hand_${s}`]: `lowerarm_${s}`, [`thigh_${s}`]: 'pelvis', [`calf_${s}`]: `thigh_${s}`, [`foot_${s}`]: `calf_${s}`, [`ball_${s}`]: `foot_${s}`, [`ball_leaf_${s}`]: `ball_${s}` });
// The point each bone aims at, for its direction (the hand aims along the forearm on our side, at the middle finger on theirs).
const AIM = { pelvis: 'spine_01', spine_01: 'spine_02', spine_02: 'spine_03', spine_03: 'neck_01', neck_01: 'Head' };
for (const s of 'lr') Object.assign(AIM, { [`clavicle_${s}`]: `upperarm_${s}`, [`upperarm_${s}`]: `lowerarm_${s}`, [`lowerarm_${s}`]: `hand_${s}`,
  [`thigh_${s}`]: `calf_${s}`, [`calf_${s}`]: `foot_${s}`, [`foot_${s}`]: `ball_${s}`, [`ball_${s}`]: `ball_leaf_${s}` });

const load = (f) => { const b = fs.readFileSync(f); return new Promise((res, rej) => new GLTFLoader().parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength), '', res, rej)); };

// ---- our skeleton: the fisherman's bone positions, all rotations zero ----
function readNodes(f) {
  const d = fs.readFileSync(f); const jl = d.readUInt32LE(12); return JSON.parse(d.subarray(20, 20 + jl).toString()).nodes;
}
const nodes = readNodes('public/assets/characters/fisher.glb');
const ours = {}; nodes.forEach((n) => { if (BONES.includes(n.name)) { const b = new THREE.Bone(); b.name = n.name; b.position.fromArray(n.translation || [0, 0, 0]); ours[n.name] = b; } });
for (const n of BONES) if (PARENT[n]) ours[PARENT[n]].add(ours[n]);
const ourRoot = ours.root; ourRoot.updateMatrixWorld(true);
const ourPos = (n) => ours[n].getWorldPosition(new THREE.Vector3());
const ourRest = Object.fromEntries(BONES.map((n) => [n, ourPos(n)]));
const ourDir = (n) => {
  if (n.startsWith('hand_')) return ourDir('lowerarm_' + n.slice(-1));
  if (AIM[n]) return ourRest[AIM[n]].clone().sub(ourRest[n]).normalize();
  return null;
};
const pelvisRest = ourRest.pelvis.clone();
const legOurs = ourRest.thigh_l.y - ourRest.foot_l.y;
const groundRest = Math.min(ourRest.foot_l.y, ourRest.ball_l.y, ourRest.ball_leaf_l.y);

const out = { fps: FPS, bones: BONES, clips: [] };
const q = new THREE.Quaternion(), qi = new THREE.Quaternion();
for (const [src, names] of Object.entries(PICK)) {
  const g = await load(SOURCES[src]);
  const scene = g.scene; scene.updateMatrixWorld(true);
  const ub = (n) => scene.getObjectByName(n);
  const upos = (n) => ub(n).getWorldPosition(new THREE.Vector3());
  const urot = (n) => ub(n).getWorldQuaternion(new THREE.Quaternion());
  // their rest (T-pose, as loaded)
  const uRestRot = Object.fromEntries(BONES.map((n) => [n, urot(n)]));
  const uRestPos = Object.fromEntries([...BONES, 'middle_01_l', 'middle_01_r'].map((n) => [n, upos(n)]));
  const uDir = (n) => {
    if (n.startsWith('hand_')) return uRestPos['middle_01_' + n.slice(-1)].clone().sub(uRestPos[n]).normalize();
    if (AIM[n]) return uRestPos[AIM[n]].clone().sub(uRestPos[n]).normalize();
    return null;
  };
  // fixed correction per bone: our rest direction onto theirs. Arms and legs only (D-064): the trunk and
  // collarbones turn by exactly what the library figure's turn from its own rest, so a body stands as it was drawn
  // when the library figure stands straight. Matching the line between their joints instead pitched the chest and
  // neck by however far our joints' line differs from theirs (it follows the coat's bulk, not the spine).
  const AS_DRAWN = new Set(['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'clavicle_l', 'clavicle_r']);
  const C = Object.fromEntries(BONES.map((n) => {
    const a = ourDir(n), b = uDir(n);
    return [n, a && b && !AS_DRAWN.has(n) ? new THREE.Quaternion().setFromUnitVectors(a, b) : new THREE.Quaternion()];
  }));
  const hipScale = legOurs / (uRestPos.thigh_l.y - uRestPos.foot_l.y);
  const mixer = new THREE.AnimationMixer(scene);
  for (const name of names) {
    const clip = g.animations.find((a) => a.name === name);
    if (!clip) { console.warn('missing clip', name); continue; }
    mixer.stopAllAction(); const act = mixer.clipAction(clip); act.reset().play();
    const frames = Math.max(2, Math.round(clip.duration * FPS) + 1);
    const Q = new Int16Array(frames * BONES.length * 4), Pp = new Int16Array(frames * 3), lows = [];
    for (let f = 0; f < frames; f++) {
      // (Just short of the end: at exactly its length a clip wraps round to its first frame, which put the standing
      // start of a knockdown on the end of it, and the lying start of getting up on the end of that. Dec 17.)
      mixer.setTime(Math.min(f / FPS, clip.duration - 1e-4)); scene.updateMatrixWorld(true);
      const W = {};
      for (const n of BONES) W[n] = urot(n).multiply(qi.copy(uRestRot[n]).invert()).multiply(C[n]);   // R(t) R(rest)^-1 C
      for (const n of BONES) {
        const local = PARENT[n] ? qi.copy(W[PARENT[n]]).invert().multiply(W[n]) : W[n].clone();
        ours[n].quaternion.copy(local);
      }
      const dp = upos('pelvis').sub(uRestPos.pelvis).multiplyScalar(hipScale);
      ours.pelvis.position.copy(pelvisRest).add(dp);
      if (!NOT_GROUNDED.test(name)) {      // keep the lowest foot point on the ground
        ourRoot.updateMatrixWorld(true);
        const low = Math.min(...['foot_l', 'ball_l', 'ball_leaf_l', 'foot_r', 'ball_r', 'ball_leaf_r'].map((n) => ourPos(n).y));
        if (RUNS.test(name)) lows.push(low); else ours.pelvis.position.y += groundRest - low;
      }
      BONES.forEach((n, i) => { const k = (f * BONES.length + i) * 4; const v = ours[n].quaternion; Q[k] = Math.round(v.x * 32767); Q[k + 1] = Math.round(v.y * 32767); Q[k + 2] = Math.round(v.z * 32767); Q[k + 3] = Math.round(v.w * 32767); });
      Pp.set([0, 1, 2].map((j) => Math.round(ours.pelvis.position.getComponent(j) * 10000)), f * 3);   // 0.1 mm
    }
    if (lows.length) {
      const least = Math.min(...lows), by = Math.round((groundRest - least) * 10000);
      for (let f = 0; f < frames; f++) Pp[f * 3 + 1] += by;
      const up = lows.map((l) => l - least);
      console.log(`${name}: ${frames} frames, both feet off the ground in ${up.filter((h) => h > 0.02).length} of them, the lower foot ${(Math.max(...up) * 100).toFixed(0)} cm up at most; lower foot (cm) ${up.map((h) => (h * 100).toFixed(0)).join(' ')}`);
    }
    out.clips.push({ name, frames, q: Buffer.from(Q.buffer).toString('base64'), p: Buffer.from(Pp.buffer).toString('base64') });
    for (const n of BONES) ours[n].quaternion.identity();
    ours.pelvis.position.copy(pelvisRest);
  }
}
// The sleeping pose: the first frame of LayToIdle (lying on the back), held.
const lay = out.clips.find((c) => c.name === 'LayToIdle');
if (lay) {
  const per = BONES.length * 4;
  const q0 = Buffer.from(lay.q, 'base64').subarray(0, per * 2), p0 = Buffer.from(lay.p, 'base64').subarray(0, 6);
  out.clips.push({ name: 'Lie_Idle', frames: 2, q: Buffer.concat([q0, q0]).toString('base64'), p: Buffer.concat([p0, p0]).toString('base64') });
}
fs.writeFileSync('public/assets/characters/animations.json', JSON.stringify(out));
console.log(`${out.clips.length} clips, ${(fs.statSync('public/assets/characters/animations.json').size / 1024).toFixed(0)} KB`);

// Loads the trimmed CC0 packs and turns them into cheap, shareable templates.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { retarget } from './models/retarget.js';

const BASE = import.meta.env.BASE_URL + 'assets/';
const loader = new GLTFLoader();

// People are made with the character pipeline (ARCHITECTURE.md, "Making characters"): a shape from an
// image-to-3D tool, painted with the Gemini pictures, with a Quaternius-named skeleton fitted by tools/fit_character.py.
export const CHARACTER_NAMES = ['fisher'];
const ANIMATION_SOURCE = 'knight';            // KayKit character whose 19 clips are converted onto every person at load
const TINTS = [0xffffff, 0xeadfcb, 0xd5dcd9, 0xe8d3c2];   // slight colour shifts so a crowd of one model is less uniform
const KIT_SCALE = { city: 5, furniture: 0.75, restaurant: 0.72 };

const characters = {};   // name -> { template, materials[] }
export let clips = {};   // clip name -> AnimationClip (shared by every character)
export let sitForward = 0.3;   // how far in front of a seat a person stands so their hips land on it (measured at load)
export let lie = null;         // where the body lies in the lying pose, so people can be laid along a bed (measured at load)
const kitMaterials = {};
const models = new Map();

function lambertFrom(std, color = 0xffffff) {
  const m = new THREE.MeshLambertMaterial({ map: std.map || null, color });
  if (!std.map && std.color) m.color.copy(std.color);
  return m;
}

async function loadPeople() {
  const files = [ANIMATION_SOURCE, ...CHARACTER_NAMES].map((n) => loader.loadAsync(`${BASE}characters/${n}.glb`));
  const [donor, ...people] = await Promise.all(files);
  CHARACTER_NAMES.forEach((name, i) => {
    const root = people[i].scene;
    let mesh = null;
    root.traverse((o) => { if (o.isSkinnedMesh) mesh = o; });
    const materials = TINTS.map((t) => new THREE.MeshLambertMaterial({ map: mesh.material.map, color: t }));
    mesh.material = materials[0];
    mesh.castShadow = true;
    if (i === 0) {
      // Every person shares one skeleton layout, so the clips are converted once, while the bones are still in their bind pose.
      clips = retarget(root, donor.scene, donor.animations);
      sitForward = measureSit(root);
      lie = measureLie(root);
    }
    characters[name] = { template: root, materials };
  });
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
  return { centre: hips.clone().add(head).multiplyScalar(0.5), angle: Math.atan2(head.x - hips.x, head.z - hips.z), low };
}

/** Where the hips end up in the sitting pose, so people can be placed with their hips over the seat. */
function measureSit(template) {
  const probe = SkeletonUtils.clone(template);
  const mixer = new THREE.AnimationMixer(probe);
  mixer.clipAction(clips.Sit_Chair_Idle).play();
  mixer.setTime(0.1);
  probe.updateMatrixWorld(true);
  const z = probe.getObjectByName('pelvis').getWorldPosition(new THREE.Vector3()).z;
  return Math.max(0, -z);
}

export function makeCharacter(index) {
  const name = CHARACTER_NAMES[index % CHARACTER_NAMES.length];
  const { template, materials } = characters[name];
  const obj = SkeletonUtils.clone(template);
  const mat = materials[Math.floor(index / CHARACTER_NAMES.length) % materials.length];
  let body = null;
  obj.traverse((o) => {
    if (!o.isMesh) return;
    o.material = mat;
    if (o.isSkinnedMesh) { body = o; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.9, 0), 1.3); }   // fixed, so culling never re-measures the skinned mesh
  });
  return { obj, body };
}

async function loadModel(kit, name) {
  const key = `${kit}/${name}`;
  if (models.has(key)) return;
  const gltf = await loader.loadAsync(`${BASE}kits/${kit}/${name}.gltf`);
  const root = gltf.scene;
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!kitMaterials[kit]) kitMaterials[kit] = lambertFrom(o.material);
    o.material = kitMaterials[kit];
    o.castShadow = true; o.receiveShadow = true;
  });
  const holder = new THREE.Group();
  root.scale.setScalar(KIT_SCALE[kit]);
  holder.add(root);
  holder.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(holder);
  models.set(key, { holder, box });
}

/** Returns a fresh copy of a kit model plus its size in metres. */
export function model(kit, name) {
  const m = models.get(`${kit}/${name}`);
  if (!m) throw new Error(`Model not loaded: ${kit}/${name}`);
  return { obj: m.holder.clone(), box: m.box.clone() };
}

let peopleLoading = null;
export function loadCharacters() {
  return (peopleLoading ??= loadPeople());
}

export async function loadModels(list) {
  await Promise.all(list.map(([kit, name]) => loadModel(kit, name)));
}

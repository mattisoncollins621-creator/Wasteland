// Loads the trimmed CC0 packs and turns them into cheap, shareable templates.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BASE = import.meta.env.BASE_URL + 'assets/';
const loader = new GLTFLoader();

export const CHARACTER_NAMES = ['knight', 'barbarian', 'mage', 'rogue'];
const CHARACTER_SCALE = 0.76;                 // pack characters are ~2.3 units tall; this makes them ~1.75 m
const TINTS = [0xffffff, 0xd9c9b0, 0xb9c4cf];  // three tints per model = twelve looks from four textures
const KIT_SCALE = { city: 5, furniture: 0.75, restaurant: 0.72 };

const characters = {};   // name -> { template, materials[] }
export let clips = {};   // clip name -> AnimationClip (shared by every character)
const kitMaterials = {};
const models = new Map();

function lambertFrom(std, color = 0xffffff) {
  const m = new THREE.MeshLambertMaterial({ map: std.map || null, color });
  if (!std.map && std.color) m.color.copy(std.color);
  return m;
}

async function loadCharacter(name) {
  const gltf = await loader.loadAsync(`${BASE}characters/${name}.glb`);
  const root = gltf.scene;
  const skinned = [];
  root.traverse((o) => { if (o.isSkinnedMesh) skinned.push(o); });
  const materials = TINTS.map((t) => lambertFrom(skinned[0].material, t));

  // The pack splits each body into ~6 skinned meshes. Merging them cuts draw calls per character from ~6 to 1.
  const sameSkeleton = skinned.every((s) => s.skeleton === skinned[0].skeleton);
  if (sameSkeleton && skinned.length > 1) {
    const keep = ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'];
    const geos = skinned.map((s) => {
      const g = s.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (!keep.includes(k)) g.deleteAttribute(k);
      return g;
    });
    const merged = mergeGeometries(geos, false);
    if (merged) {
      const mesh = new THREE.SkinnedMesh(merged, materials[0]);
      mesh.name = 'body';
      skinned[0].parent.add(mesh);
      mesh.bind(skinned[0].skeleton, skinned[0].bindMatrix);
      for (const s of skinned) s.parent.remove(s);
    }
  }
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.material = materials[0];
    o.castShadow = true;
    if (o.isSkinnedMesh) {
      // A fixed bounding sphere lets off-screen characters be skipped without re-measuring the skinned mesh.
      o.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 1.9);
      o.boundingSphere = o.geometry.boundingSphere.clone();
      o.frustumCulled = true;
    }
  });
  root.scale.setScalar(CHARACTER_SCALE);
  characters[name] = { template: root, materials };

  if (gltf.animations.length) {
    const bones = new Set(skinned[0].skeleton.bones.map((b) => b.name));
    for (const clip of gltf.animations) {
      // Drop tracks that cannot change the picture (helper bones, scale) so 50 mixers do less work.
      clip.tracks = clip.tracks.filter((t) => {
        const [node, prop] = t.name.split('.');
        return bones.has(node) && prop !== 'scale';
      });
      clips[clip.name] = clip;
    }
  }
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
    if (o.isSkinnedMesh) { body = o; o.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1.1, 0), 1.9); }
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

export async function loadCharacters() {
  await Promise.all(CHARACTER_NAMES.filter((n) => !characters[n]).map(loadCharacter));
}

export async function loadModels(list) {
  await Promise.all(list.map(([kit, name]) => loadModel(kit, name)));
}

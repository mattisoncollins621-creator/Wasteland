// Helpers for buildings and props built in code from Matt's reference pictures.
import * as THREE from 'three';

const BASE = import.meta.env.BASE_URL + 'assets/textures/';
const loader = new THREE.TextureLoader();
const cache = new Map();

export function texture(file) {
  if (!cache.has(file)) {
    const t = loader.load(BASE + file);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    cache.set(file, t);
  }
  return cache.get(file);
}

/** Texture painted in code, for surfaces that have no picture from Gemini yet. */
export function painted(key, size, draw) {
  if (!cache.has(key)) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    draw(c.getContext('2d'), size);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    cache.set(key, t);
  }
  return cache.get(key);
}

export const lambert = (opts) => new THREE.MeshLambertMaterial(opts);

/** Part of a texture as its own repeating texture (for example the unpainted rows of a striped one). */
export function slice(file, repeatY, offsetY) {
  const key = `${file}:${repeatY}:${offsetY}`;
  if (!cache.has(key)) { const t = texture(file).clone(); t.repeat.set(1, repeatY); t.offset.set(0, offsetY); t.needsUpdate = true; cache.set(key, t); }
  return cache.get(key);
}

/** A box whose texture repeats every `tile` metres, so planks stay the same size on every wall. */
export function box(w, h, d, mat, { tile = 0, tileU = tile, swap = false, flipV = false, pos = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  if (tile) {
    const uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];   // +x -x +y -y +z -z
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      let u = uv.getX(k) * dims[f][0], v = (flipV ? 1 - uv.getY(k) : uv.getY(k)) * dims[f][1];
      if (swap) [u, v] = [v, u];                     // turns the texture a quarter turn, for upright boards
      uv.setXY(k, u / tileU, v / tile);
    }
  }
  const m = new THREE.Mesh(g, mat);
  m.position.set(...pos); m.rotation.set(...rot);
  return m;
}

/** Counts triangles and draw calls in a model, for the performance budget. */
export function stats(obj) {
  let tris = 0, meshes = 0;
  const mats = new Set();
  obj.traverse((o) => { if (o.isMesh) { meshes++; mats.add(o.material); const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return { tris, meshes, materials: mats.size };
}

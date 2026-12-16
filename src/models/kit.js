// Helpers for buildings and props built in code from Matt's reference pictures.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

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

/** One material per key, shared by every building, so the town can merge all walls of a kind into one draw. */
export function shared(key, make) {
  const k = 'mat:' + key;
  if (!cache.has(k)) cache.set(k, make());
  return cache.get(k);
}

/** A picture stretched once over a thin panel (a window, a sign), facing +z. */
export const panel = (w, h, mat, depth = 0.06) => box(w, h, depth, mat);

/** Puts a part on one side of a W x D footprint: u runs along the wall (left to right seen from outside), y is height. */
export function onWall(obj, side, u, y, W, D, out = 0.03) {
  if (side === 'front') obj.position.set(u, y, D / 2 + out);
  if (side === 'back') { obj.position.set(-u, y, -D / 2 - out); obj.rotation.y = Math.PI; }
  if (side === 'right') { obj.position.set(W / 2 + out, y, -u); obj.rotation.y = Math.PI / 2; }
  if (side === 'left') { obj.position.set(-W / 2 - out, y, u); obj.rotation.y = -Math.PI / 2; }
  return obj;
}

/** Gable roof and the two triangle ends above the walls. Ridge along x, or along z with ridgeZ (gable to the front).
 *  edge: material for the boards along the roof edges (optional). Returns { slope, peak }. */
export function gable(g, { w, d, wall, rise, wallMat, tile, tileU = tile, roofMat, roofTile = 3.8, over = 0.4, edge = null, ridgeZ = false, thick = 0.14 }) {
  const r = new THREE.Group();
  if (ridgeZ) { [w, d] = [d, w]; r.rotation.y = Math.PI / 2; }
  for (const s of [-1, 1]) {
    const tri = new THREE.BufferGeometry();
    const x = s * w / 2, v0 = wall / tile;
    tri.setAttribute('position', new THREE.Float32BufferAttribute([x, wall, s * d / 2, x, wall, -s * d / 2, x, wall + rise, 0], 3));
    tri.setAttribute('uv', new THREE.Float32BufferAttribute([0, v0, d / tileU, v0, d / 2 / tileU, v0 + rise / tile], 2));
    tri.computeVertexNormals();
    r.add(new THREE.Mesh(tri, wallMat));
  }
  const half = d / 2 + over, slope = Math.atan2(rise, d / 2), len = half / Math.cos(slope);
  for (const s of [-1, 1]) {
    const slab = box(w + 2 * over, thick, len, roofMat, { tile: roofTile, flipV: s < 0 });
    slab.position.set(0, wall + rise - (len / 2) * Math.sin(slope) + thick / 2 - 0.02, s * (len / 2) * Math.cos(slope));
    slab.rotation.x = s * slope;
    r.add(slab);
    if (edge) {
      for (const e of [-1, 1]) {
        const b = box(0.1, 0.22, len, edge, { tile: 1.6 });
        b.position.set(e * (w / 2 + over), slab.position.y - 0.04, slab.position.z); b.rotation.x = s * slope;
        r.add(b);
      }
      r.add(box(w + 2 * over, 0.16, 0.1, edge, { tile: 1.6, pos: [0, wall + rise - len * Math.sin(slope) + 0.02, s * half] }));
    }
  }
  g.add(r);
  return { slope, peak: wall + rise };
}

/** Merges every mesh of a model into one mesh per material (draw calls = materials, not parts). */
export function bake(obj) {
  obj.updateMatrixWorld(true);
  const groups = new Map();
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    geo.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!geo.attributes.uv) geo.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 2), 2));
    if (!groups.has(o.material)) groups.set(o.material, []);
    groups.get(o.material).push(geo);
  });
  const out = new THREE.Group();
  out.name = obj.name;
  for (const [mat, geos] of groups) out.add(new THREE.Mesh(mergeGeometries(geos, false), mat));
  return out;
}

/** Counts triangles and draw calls in a model, for the performance budget. */
export function stats(obj) {
  let tris = 0, meshes = 0;
  const mats = new Set();
  obj.traverse((o) => { if (o.isMesh) { meshes++; mats.add(o.material); const g = o.geometry; tris += (g.index ? g.index.count : g.attributes.position.count) / 3; } });
  return { tris, meshes, materials: mats.size };
}

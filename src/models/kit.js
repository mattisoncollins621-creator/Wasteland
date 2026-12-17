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

/** Shiny surfaces (D-058, Matt: "the bottles to have a glare"): a highlight from each lamp and the sun, and for glass
 *  a faint reflection of a painted room. Phong costs a little more than the matte surfaces, so only glass and a few
 *  metal things use it. */
export const phong = (opts) => new THREE.MeshPhongMaterial(opts);

/** What glass reflects: a painted surroundings picture, warm light above and two bright window shapes on the
 *  horizon, dark floor below (an equirectangular picture, so one texture lookup). */
export function reflection() {
  if (!cache.has('env:room')) {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128;
    const g = c.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 128);
    sky.addColorStop(0, '#fff1d8'); sky.addColorStop(0.42, '#c9b89c'); sky.addColorStop(0.52, '#5c4c3c'); sky.addColorStop(1, '#1e1812');
    g.fillStyle = sky; g.fillRect(0, 0, 256, 128);
    g.fillStyle = 'rgba(255, 246, 226, 0.85)';
    for (const x of [40, 150]) g.fillRect(x, 38, 34, 22);              // two windows
    const t = new THREE.CanvasTexture(c);
    t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
    cache.set('env:room', t);
  }
  return cache.get('env:room');
}

/** Where a window picture is glass: the dark panes white, the light frames black, made from the picture itself once
 *  it loads (black until then), so only the panes take the shine and the reflection. */
export function paneMask(file) {
  const key = 'mask:' + file;
  if (!cache.has(key)) {
    const c = document.createElement('canvas'); c.width = c.height = 4;
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    new THREE.ImageLoader().load(BASE + file, (img) => {
      const w = Math.min(512, img.width), h = Math.round(img.height * w / img.width);
      c.width = w; c.height = h;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, w, h);
      const d = g.getImageData(0, 0, w, h), p = d.data;
      for (let i = 0; i < p.length; i += 4) {
        const l = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255;
        const v = Math.max(0, Math.min(1, (0.5 - l) * 3.2)) * 255;
        p[i] = p[i + 1] = p[i + 2] = v; p[i + 3] = 255;
      }
      g.putImageData(d, 0, 0); t.needsUpdate = true;
    });
    cache.set(key, t);
  }
  return cache.get(key);
}

/** Part of a texture as its own repeating texture (for example the unpainted rows of a striped one). */
export function slice(file, repeatY, offsetY) {
  const key = `${file}:${repeatY}:${offsetY}`;
  if (!cache.has(key)) { const t = texture(file).clone(); t.repeat.set(1, repeatY); t.offset.set(0, offsetY); t.needsUpdate = true; cache.set(key, t); }
  return cache.get(key);
}

/** A box whose texture repeats every `tile` metres, so planks stay the same size on every wall. */
export function box(w, h, d, mat, { tile = 0, tileU = tile, swap = false, flipV = false, pos = [0, 0, 0], rot = [0, 0, 0] } = {}) {
  const g = new THREE.BoxGeometry(w, h, d);
  const grain = mat?.userData?.grain;           // wins over tile, so every trim piece in every building matches
  if (grain) {
    // Materials with a grain (trim wood, painted boards, concrete) tile by size on their own, and the grain (the
    // texture's v direction) runs along the longer side of each face, so beams, posts and rails all read as wood.
    // grain[2] true: the picture's grain runs across it (u), as in the sage boards.
    const [across, along, grainU = false] = grain, uv = g.attributes.uv;
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) {
      const k = f * 4 + i, [a, b] = dims[f];
      let u = uv.getX(k) * a, v = uv.getY(k) * b;
      if (grainU ? b > a : a > b) [u, v] = [v, u];
      if (grainU) uv.setXY(k, u / along + f * 0.37, v / across + f * 0.21);
      else uv.setXY(k, u / across + f * 0.37, v / along + f * 0.21);   // each face starts at a different place in the picture
    }
  } else if (tile) {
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

/** Rescales a geometry's texture coordinates (for cylinders and other shapes box() doesn't size): su, sv repeats. */
export function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  return geo;
}

/** A round rod or column from r0 (top) to r1 (bottom), h tall, textured at m metres per repeat. */
export function rod(r0, r1, h, mat, seg = 8, m = 1) {
  return new THREE.Mesh(scaleUV(new THREE.CylinderGeometry(r0, r1, h, seg), (2 * Math.PI * Math.max(r0, r1)) / m, h / m), mat);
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

/** Overlapping rows of shingles on a roof plane w wide and len long, running downhill towards +z, centred on the
 *  origin, sitting on y = 0. Each row is a strip that lifts at its lower edge, so it casts its own little step; a few
 *  shingles have slipped and a few are missing (the dark underlay shows through). The texture's twelve shingle
 *  rows line up with the strips. About 4 triangles per strip, so 800-1,000 a roof. */
export function shingleRows(w, len, { tile = 3.8, seed = 1 } = {}) {
  let r = seed * 7919 % 2147483647 || 1; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const h = tile / 12, rows = Math.ceil(len / h), pos = [], uv = [], z0 = -len / 2;
  const quad = (a, b, c, d, ua, ub, uc, ud) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); uv.push(...ua, ...ub, ...uc, ...ua, ...uc, ...ud); };
  for (let row = 0; row < rows; row++) {
    const s0 = row * h, s1 = Math.min(len, (row + 1) * h), v0 = -s0 / tile, v1 = -s1 / tile;
    for (let u = -w / 2; u < w / 2 - 0.01;) {
      const u1 = Math.min(w / 2, u + 0.5 + rnd() * 1.3);
      if (row > 0 && row < rows - 1 && rnd() < 0.035) { u = u1; continue; }          // missing
      const lift = 0.035 + rnd() * 0.03, slip = rnd() < 0.08 ? rnd() * 0.06 : 0;
      const a = z0 + s0 + slip, b = Math.min(z0 + len + 0.03, z0 + s1 + slip);
      const U0 = u / tile, U1 = u1 / tile;
      quad([u, 0, a], [u, lift, b], [u1, lift, b], [u1, 0, a], [U0, v0], [U0, v1], [U1, v1], [U1, v0]);          // top, facing up
      quad([u, 0, b], [u1, 0, b], [u1, lift, b], [u, lift, b], [U0, v1 + 0.004], [U1, v1 + 0.004], [U1, v1 + 0.006], [U0, v1 + 0.006]);   // lower edge
      u = u1;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

/** A shingled roof slab: takes the place of box(w, thick, len) placed at pos and tilted by slope about x
 *  (slope > 0: downhill towards +z, slope < 0: towards -z). The slab is the dark underlay, the rows sit on top. */
export function shingledSlab(w, thick, len, roofMat, under, { pos = [0, 0, 0], slope = 0, tile = 3.8, seed = 1 } = {}) {
  const g = new THREE.Group();
  g.position.set(...pos);
  g.rotation.set(Math.abs(slope), slope < 0 ? Math.PI : 0, 0, 'YXZ');
  g.add(box(w, thick, len, under));
  const rows = new THREE.Mesh(shingleRows(w, len, { tile, seed }), roofMat);
  rows.position.y = thick / 2;
  g.add(rows);
  return g;
}

/** Gable roof and the two triangle ends above the walls. Ridge along x, or along z with ridgeZ (gable to the front).
 *  edge: material for the boards along the roof edges (optional). Returns { slope, peak }. */
export function gable(g, { w, d, wall, rise, wallMat, tile, tileU = tile, roofMat, roofTile = 3.8, over = 0.4, edge = null, ridgeZ = false, thick = 0.14, under = null, flat = false, seed = 1 }) {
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
    const pos = [0, wall + rise - (len / 2) * Math.sin(slope) + thick / 2 - 0.02, s * (len / 2) * Math.cos(slope)];
    // flat: a plain textured slab (pediments and other small roofs); otherwise overlapping shingle rows.
    const slab = flat ? box(w + 2 * over, thick, len, roofMat, { tile: roofTile, flipV: s < 0, pos, rot: [s * slope, 0, 0] })
      : shingledSlab(w + 2 * over, thick, len, roofMat, under || edge || roofMat, { pos, slope: s * slope, tile: roofTile, seed: seed + (s > 0 ? 0 : 50) });
    r.add(slab);
    if (edge) {
      for (const e of [-1, 1]) {
        const b = box(0.1, 0.22, len, edge, { tile: 1.6 });
        b.position.set(e * (w / 2 + over), slab.position.y + 0.02, slab.position.z); b.rotation.x = s * slope;   // clear above the slab's top (D-052: they flickered)
        r.add(b);
      }
      r.add(box(w + 2 * over, 0.16, 0.1, edge, { tile: 1.6, pos: [0, wall + rise - len * Math.sin(slope) + 0.02, s * half] }));
    }
  }
  if (!flat && edge) r.add(box(w + 2 * over + 0.04, 0.1, 0.34, edge, { tile: 1.6, pos: [0, wall + rise + thick + 0.02, 0] }));   // ridge cap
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
    const put = (mat, g) => { if (!groups.has(mat)) groups.set(mat, []); groups.get(mat).push(g); };
    if (!Array.isArray(o.material)) return put(o.material, geo);
    // A shape with one material per face (a crate's sides and lid): one piece per material.
    for (const part of geo.groups) {
      const piece = new THREE.BufferGeometry();
      for (const [k, at] of Object.entries(geo.attributes)) {
        piece.setAttribute(k, new THREE.BufferAttribute(at.array.slice(part.start * at.itemSize, (part.start + part.count) * at.itemSize), at.itemSize));
      }
      put(o.material[part.materialIndex], piece);
    }
  });
  const out = new THREE.Group();
  out.name = obj.name;
  if (obj.userData.soft) out.userData.soft = true;      // the solid rule's mark survives baking (src/solidcheck.js)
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

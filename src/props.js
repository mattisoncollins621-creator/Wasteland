// Pack props (Quaternius nature, Kenney watercraft) and Meshy props (Betty), loaded from assets/props/*.glb.
// Nature pieces come as flat colours with no texture coordinates: their wood and rock are painted with Matt's
// bark and rock textures through a box projection, their leaves become leaf cards, other colours are muted.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { M } from './models/materials.js';
import { shared, lambert } from './models/kit.js';

const BASE = import.meta.env.BASE_URL + 'assets/props/';
const loader = new GLTFLoader();
const cache = new Map();
const PAINT = { Wood: [M.bark, 0.6], Rock: [M.rock, 0.9], White: [M.bleached, 0.5], Black: [M.bark, 0.6] };   // White/Black: the dead birch
const LEAVES = new Set(['Green', 'DarkGreen']);

/** Leaf cards spread over a leafy mesh's surface: each a square of the painted leaf cluster, facing out from the
 *  surface with a random twist and tilt, both faces lit as if facing outwards. The pack's smooth layered canopies
 *  read as stacked discs with a texture on them; cards with cut-out leaves read as foliage. */
function leafCards(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const p = g.attributes.position, tris = [];
  let area = 0;
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(b, a).cross(c.clone().sub(a));
    const ar = n.length() / 2; if (ar <= 0) continue;
    area += ar; tris.push([a.clone(), b.clone(), c.clone(), n.clone().normalize(), area]);
  }
  g.computeBoundingBox();
  const size = Math.min(1.0, Math.max(0.4, g.boundingBox.getSize(new THREE.Vector3()).length() * 0.2));
  const count = Math.min(220, Math.max(24, Math.round(area / (size * size) * 2.6)));
  let r = Math.round(area * 1000) % 2147483646 + 1; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  const pos = [], nor = [], uv = [], t1 = new THREE.Vector3(), t2 = new THREE.Vector3(), q = new THREE.Quaternion();
  for (let k = 0; k < count; k++) {
    const pick = rnd() * area; let lo = 0, hi = tris.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m][4] < pick) lo = m + 1; else hi = m; }
    const [A, B, C, N] = tris[lo];
    let u = rnd(), v = rnd(); if (u + v > 1) { u = 1 - u; v = 1 - v; }
    const ctr = A.clone().addScaledVector(B.clone().sub(A), u).addScaledVector(C.clone().sub(A), v).addScaledVector(N, size * 0.15);
    const out = N.clone().add(new THREE.Vector3(rnd() - 0.5, rnd() - 0.5 + 0.3, rnd() - 0.5).multiplyScalar(0.9)).normalize();
    t1.set(1, 0, 0); if (Math.abs(out.x) > 0.9) t1.set(0, 1, 0);
    t1.cross(out).normalize(); t2.copy(out).cross(t1);
    q.setFromAxisAngle(out, rnd() * Math.PI * 2); t1.applyQuaternion(q); t2.applyQuaternion(q);
    const h = size * (0.75 + rnd() * 0.5) / 2;
    const corner = (sx, sy) => ctr.clone().addScaledVector(t1, sx * h).addScaledVector(t2, sy * h);
    const P = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)], UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
    for (const idx of [[0, 1, 2, 0, 2, 3], [0, 2, 1, 0, 3, 2]]) for (const i of idx) { pos.push(...P[i].toArray()); nor.push(...out.toArray()); uv.push(...UV[i]); }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return out;
}

/** Texture coordinates from the side each face looks at most (x, y or z), in metres / tile. */
function boxUV(geo, tile) {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  const p = g.attributes.position, n = g.attributes.normal, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i += 3) {
    let nx = 0, ny = 0, nz = 0;
    for (let k = i; k < i + 3; k++) { nx += Math.abs(n.getX(k)); ny += Math.abs(n.getY(k)); nz += Math.abs(n.getZ(k)); }
    for (let k = i; k < i + 3; k++) {
      const [u, v] = nx >= ny && nx >= nz ? [p.getZ(k), p.getY(k)] : ny >= nz ? [p.getX(k), p.getZ(k)] : [p.getX(k), p.getY(k)];
      uv[k * 2] = u / tile; uv[k * 2 + 1] = v / tile;
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return g;
}

const muted = (c) => {
  const hsl = {}; c.getHSL(hsl);
  const out = new THREE.Color().setHSL(hsl.h, hsl.s * 0.5, hsl.l * 0.85 + 0.03);
  return out.lerp(new THREE.Color(0x6b5a44), 0.18);
};

async function load(name) {
  const gltf = await loader.loadAsync(BASE + name + '.glb');
  const leafy = [];
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.material, key = src.name || '';
    if (PAINT[key]) { const [mat, tile] = PAINT[key]; o.geometry = boxUV(o.geometry, tile); o.material = mat(); }
    else if (LEAVES.has(key)) leafy.push(o);
    else if (src.map) o.material = shared('prop:' + name + ':' + key, () => lambert({ map: src.map }));
    else o.material = shared('prop:' + key + src.color.getHexString(), () => lambert({ color: muted(src.color) }));
  });
  // Leaves: the pack's shape shrunk a little as a shaded core, so you can't see through the bush, and leaf cards
  // over its surface for a ragged, leafy outline.
  for (const o of leafy) {
    const src = o.geometry, core = boxUV(src, 0.9);
    core.computeBoundingBox(); const c = core.boundingBox.getCenter(new THREE.Vector3());
    core.translate(-c.x, -c.y, -c.z).scale(0.86, 0.86, 0.86).translate(c.x, c.y, c.z);
    o.geometry = leafCards(src); o.material = M.leafCards();
    o.add(new THREE.Mesh(core, M.leavesCore()));
  }
  const box = new THREE.Box3().setFromObject(gltf.scene);
  cache.set(name, { obj: gltf.scene, box });
}

export const loadProps = (names) => Promise.all(names.filter((n) => !cache.has(n)).map(load));

/** A fresh copy of a loaded prop and its size in metres (before any scaling). */
export function prop(name) {
  const c = cache.get(name);
  if (!c) throw new Error('Prop not loaded: ' + name);
  return { obj: c.obj.clone(), box: c.box.clone() };
}

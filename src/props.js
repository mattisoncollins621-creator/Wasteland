// Pack props (Quaternius nature, Kenney watercraft) and Meshy props (Betty), loaded from assets/props/*.glb.
// Nature pieces come as flat colours with no texture coordinates: their wood, leaves and rock are painted with
// Matt's bark, leaves and rock textures through a box projection; other colours are muted to the town's palette.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { M } from './models/materials.js';
import { shared, lambert } from './models/kit.js';

const BASE = import.meta.env.BASE_URL + 'assets/props/';
const loader = new GLTFLoader();
const cache = new Map();
const PAINT = { Wood: [M.bark, 0.6], Green: [M.leaves, 0.9], DarkGreen: [M.leaves, 0.9], Rock: [M.rock, 0.9] };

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
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    const src = o.material, key = src.name || '';
    if (PAINT[key]) { const [mat, tile] = PAINT[key]; o.geometry = boxUV(o.geometry, tile); o.material = mat(); }
    else if (src.map) o.material = shared('prop:' + name + ':' + key, () => lambert({ map: src.map }));
    else o.material = shared('prop:' + key + src.color.getHexString(), () => lambert({ color: muted(src.color) }));
  });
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

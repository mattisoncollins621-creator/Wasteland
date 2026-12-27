// Clothes that nobody has on (phase 4, build D, D-148): folded, dropped, or for sale. tools/people/folded.py makes them out of the same pictures as the ones on
// Jonah and Wren: tops, the apron and the diver's jacket folded, pants laid over their own boots, the vest and gloves flat, the hats as they are worn. All of them
// share one picture. They are read the first time a place has any; until then each is a plain bundle, so that nothing waits for them.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { ITEMS } from '../items.js';
import { M } from './materials.js';

const BASE = import.meta.env.BASE_URL + 'assets/props/';
/** Half as wide, high and deep as each is (metres), so that a place can stand on them before they have been read (tools/checks/clothes.mjs measures them). */
export const FOLDED = {
  navy_sweater: [0.173, 0.047, 0.127], rust_coat: [0.173, 0.038, 0.127], red_shirt: [0.173, 0.025, 0.127], oiled_jacket: [0.173, 0.038, 0.127],
  canvas_pants: [0.158, 0.11, 0.133], wool_pants: [0.182, 0.167, 0.142], denim_pants: [0.158, 0.092, 0.138], patched_pants: [0.158, 0.107, 0.13],
  leather_apron: [0.153, 0.027, 0.122], diver_jacket: [0.212, 0.082, 0.161], company_vest: [0.202, 0.043, 0.277], company_helmet: [0.117, 0.09, 0.145],
  work_gloves: [0.119, 0.017, 0.137], fingerless_gloves: [0.114, 0.017, 0.133], knit_cap: [0.105, 0.086, 0.131], flat_cap: [0.112, 0.078, 0.133],
};
export const isClothes = (kind) => kind in FOLDED;
let shapes = null, paint = null, reading = null;
/** Read them, once. */
export function loadFolded() {
  return (reading ??= Promise.all([new GLTFLoader().loadAsync(BASE + 'clothes.glb'), new THREE.TextureLoader().loadAsync(BASE + 'clothes.webp')]).then(([g, t]) => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; paint = new THREE.MeshLambertMaterial({ map: t }); paint.name = 'folded clothes'; shapes = {};
    g.scene.traverse((o) => { if (o.isMesh) shapes[o.name] = o.geometry; });
  }).catch((e) => { console.error('folded clothes', e); reading = null; }));
}
/** One of them, its middle at the middle: { mesh, half }. */
export function foldedClothes(kind) {
  const half = FOLDED[kind], mesh = new THREE.Mesh(), it = ITEMS[kind]; mesh.name = kind; mesh.castShadow = true;
  const dress = () => { mesh.geometry = shapes[kind]; mesh.material = paint; };
  if (shapes) dress(); else { mesh.geometry = plain(half); mesh.material = M.linen(); loadFolded().then(() => { if (shapes) { mesh.geometry.dispose(); dress(); } }); }
  // (How a hand has it: a bundle by its near edge, from underneath. src/hold.js)
  mesh.userData.shared = true; mesh.userData.slot = it?.slot; return { mesh, half };
}
const plain = (h) => new THREE.BoxGeometry(h[0] * 2, h[1] * 2, h[2] * 2);
/** For the loading screen's paints (src/ready.js). */
export const foldedReady = (stand) => { if (shapes) stand(paint, shapes.navy_sweater); };

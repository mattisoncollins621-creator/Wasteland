// The revolver's shape (step 5b, D-080): Quaternius's low-poly revolver (CC0), converted by tools/convert-gun.mjs
// into flat coloured triangles. Loaded once; every revolver in the world (yours, the gunman's, one lying on the
// ground) is a copy that shares the same geometry. The barrel points along -z, the grip is at the origin. Its paint is Matt's picture of it
// (art/weapons/revolver-paint.jpg), laid on both sides by tools/make_guns.py (D-142); before that it was one flat colour to a triangle.
import * as THREE from 'three';
import MADE from './data/guns.json';

let geo = null, mat = null, cylGeo = null, headGeo = null, brass = null, caseGeo = null, lead = null;
// cylinder: where its axis is in the gun's own space, its radius and its length (m); null until the shape has loaded.
export const gunInfo = { muzzle: new THREE.Vector3(0, 0.058, -0.213), loaded: false, cylinder: null, chambers: 6 };
const paints = {};
/** The paint of the guns, one material a picture: 'long' or 'short'. */
export function gunPaint(sheet) {
  if (paints[sheet]) return paints[sheet]; const t = new THREE.TextureLoader().load(`${import.meta.env.BASE_URL}assets/props/guns_${sheet}.jpg`); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const m = (paints[sheet] = new THREE.MeshPhongMaterial({ map: t, specular: 0x4a4a4a, shininess: 32 })); m.name = `guns_${sheet}`; return m;
}
export async function loadGun(base) {
  if (geo) return;
  const d = await (await fetch(`${base}props/revolver.json`)).json();
  const shape = (pos, uv) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv.map((x) => x / 4096), 2)); g.computeVertexNormals(); return g; };
  geo = shape(d.pos, MADE.revolver.uv);
  // (Metal: it catches the light. Matt, Dec 17: "The revolver may need to have a slight glint to it since it's metal.")
  mat = gunPaint('short');
  if (d.cyl) {
    // The cylinder is a piece of its own (tools/convert-gun.mjs), so it can turn and swing out (D-090), with the
    // back of a round showing in each loaded chamber.
    cylGeo = shape(d.cyl.pos, MADE.revolver.cyl);
    gunInfo.cylinder = { at: new THREE.Vector3().fromArray(d.cyl.at), r: d.cyl.r, len: d.cyl.len };
    brass = new THREE.MeshPhongMaterial({ color: 0xc19a45, specular: 0xb9a070, shininess: 70 }); lead = new THREE.MeshPhongMaterial({ color: 0x55565a, specular: 0x666666, shininess: 30 });
    headGeo = new THREE.CylinderGeometry(d.cyl.r * 0.22, d.cyl.r * 0.22, 0.0016, 8).rotateX(Math.PI / 2);
    caseGeo = new THREE.CylinderGeometry(d.cyl.r * 0.2, d.cyl.r * 0.2, 1, 7).rotateX(Math.PI / 2);
  }
  gunInfo.muzzle.fromArray(d.muzzle); gunInfo.loaded = true;
}
/** A revolver to put in the world. (Before the shape has loaded: a small dark block, so nothing waits on it.) */
export function gunMesh() {
  const m = geo ? new THREE.Mesh(geo, mat) : new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.2), new THREE.MeshLambertMaterial({ color: 0x222222 }));
  m.castShadow = true; m.name = 'revolver';
  if (cylGeo) {
    const C = gunInfo.cylinder, crane = new THREE.Group(), cyl = new THREE.Mesh(cylGeo, mat), rounds = [];
    crane.position.copy(C.at); cyl.castShadow = true; crane.add(cyl); m.add(crane);
    // (the back of each round, on the end of the cylinder that faces whoever holds the gun)
    for (let k = 0; k < gunInfo.chambers; k++) { const a = Math.PI / 2 + k * Math.PI * 2 / gunInfo.chambers, h = new THREE.Mesh(headGeo, brass); h.position.set(Math.cos(a) * C.r * 0.62, Math.sin(a) * C.r * 0.62, C.len / 2 + 0.0006); cyl.add(h); rounds.push(h); }
    m.userData.gun = { crane, cyl, rounds, turn: 0, want: 0 };
  }
  return m;
}
let hide = null;
/** What a revolver hangs in at somebody's side (D-155), in the gun's own space: a leather sleeve round the barrel and under the cylinder, and the strap it hangs by, which goes up and in under the coat. */
export function holsterMesh() {
  if (!hide) {
    // (Rings round the barrel, from under the cylinder down to past the muzzle: [along, middle, half as high, half as wide].)
    const R = [[-0.052, 0.045, 0.034, 0.027], [-0.1, 0.05, 0.027, 0.023], [-0.17, 0.054, 0.021, 0.018], [-0.226, 0.057, 0.016, 0.014]], n = 10, P = [], at = ([z, y, h, w], k) => { const a = k / n * Math.PI * 2; return [Math.cos(a) * w, y + Math.sin(a) * h, z]; };
    const quad = (a, b, c, d) => P.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i + 1 < R.length; i++) for (let k = 0; k < n; k++) quad(at(R[i], k), at(R[i + 1], k), at(R[i + 1], k + 1), at(R[i], k + 1));
    const E = R[R.length - 1]; for (let k = 1; k + 1 < n; k++) P.push(...at(E, 0), ...at(E, k + 1), ...at(E, k));
    // (The strap, on the side the body is on.)
    const strap = (z0, x0, z1, x1, w, t) => { const y = 0.044, c = (x, s, z) => [x, y + s * w / 2, z]; for (const [x, f] of [[0, 1], [-t, -1]]) { const q = [c(x0 + x, -1, z0), c(x0 + x, 1, z0), c(x1 + x, 1, z1), c(x1 + x, -1, z1)]; f > 0 ? quad(...q.reverse()) : quad(...q); } for (const s of [-1, 1]) { const q = [c(x0, s, z0), c(x0 - t, s, z0), c(x1 - t, s, z1), c(x1, s, z1)]; s > 0 ? quad(...q.reverse()) : quad(...q); } };
    strap(-0.09, -0.017, 0.03, -0.021, 0.05, 0.004); strap(0.03, -0.021, 0.12, -0.075, 0.05, 0.004);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); hide = [g, new THREE.MeshLambertMaterial({ color: 0x6b4d33, side: THREE.DoubleSide })];
  }
  const m = new THREE.Mesh(...hide); m.castShadow = true; m.name = 'holster'; return m;
}
/** A whole round, nose along -z (the way it goes into a chamber from behind), for a hand to carry to the gun. */
export function roundMesh() {
  const g = new THREE.Group(), C = gunInfo.cylinder; if (!C) return g;
  const c = new THREE.Mesh(caseGeo, brass); c.scale.z = C.len * 0.6; c.position.z = -C.len * 0.3;
  const n = new THREE.Mesh(caseGeo, lead); n.scale.set(0.9, 0.9, C.len * 0.3); n.position.z = -C.len * 0.75;
  g.add(c, n); return g;
}
const part = (m) => m?.userData.gun || null;
/** The cylinder goes round by `n` chambers (one for each shot fired, and one for each round put in). */
export function gunTurn(m, n = 1) { const G = part(m); if (G) G.want -= n * Math.PI * 2 / gunInfo.chambers; }
/** Once a frame for a gun in a hand: the cylinder comes round to where it should be, and swings out by `open` (0 shut, 1 out to the left for loading). */
export function gunTick(m, dt, open = 0) {
  const G = part(m), C = gunInfo.cylinder; if (!G) return;
  G.turn += (G.want - G.turn) * Math.min(1, dt * 24); G.cyl.rotation.z = G.turn;
  G.crane.position.set(C.at.x - open * C.r * 2.05, C.at.y - open * C.r * 0.55, C.at.z);
}
/** How many chambers show the back of a round (counted from the one that is filled first when loading). */
export function gunRounds(m, n) { const G = part(m); if (G) G.rounds.forEach((r, i) => { r.visible = i < n; }); }
/** Where chamber `k` is in the world right now (its back end), into `out`: where a round goes in. */
export function chamberAt(m, k, out) { const G = part(m); if (!G) return null; G.cyl.updateWorldMatrix(true, false); return G.cyl.localToWorld(out.copy(G.rounds[k % G.rounds.length].position)); }

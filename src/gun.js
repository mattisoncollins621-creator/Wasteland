// The revolver's shape (step 5b, D-080): Quaternius's low-poly revolver (CC0), converted by tools/convert-gun.mjs
// into flat coloured triangles. Loaded once; every revolver in the world (yours, the gunman's, one lying on the
// ground) is a copy that shares the same geometry. The barrel points along -z, the grip is at the origin.
import * as THREE from 'three';

let geo = null, mat = null;
export const gunInfo = { muzzle: new THREE.Vector3(0, 0.058, -0.213), loaded: false };
export async function loadGun(base) {
  if (geo) return;
  const d = await (await fetch(`${base}props/revolver.json`)).json();
  geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(d.pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(d.col, 3));
  geo.computeVertexNormals();
  // (Metal: it catches the light. Matt, Dec 17: "The revolver may need to have a slight glint to it since it's metal.")
  mat = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0x8f8f8f, shininess: 55 });
  gunInfo.muzzle.fromArray(d.muzzle); gunInfo.loaded = true;
}
/** A revolver to put in the world. (Before the shape has loaded: a small dark block, so nothing waits on it.) */
export function gunMesh() {
  const m = geo ? new THREE.Mesh(geo, mat) : new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.1, 0.2), new THREE.MeshLambertMaterial({ color: 0x222222 }));
  m.castShadow = true; m.name = 'revolver';
  return m;
}

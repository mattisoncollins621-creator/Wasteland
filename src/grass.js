// Tall grass to go into (phase 4, build 5, D-151): waist-high patches in the yards and beside the big buildings. Crouched in one you are hard to make out
// (src/hush.js `cover`); it rustles, and it bends away from you. Each patch is one draw. It is not solid, and people walk through it.
import * as THREE from 'three';

/** per: clumps to a square metre (and on low detail); high: how tall a clump is, least and most (m); blades: to a clump; bend: metres round you that it gives way; far: metres off a patch is drawn from */
export const GRASS = { per: [11, 6], high: [0.74, 1.14], blades: 12, bend: 0.75, far: 70 };

/** One clump, a metre high: thin blades that bend outward, pale at the tip and dark at the root. */
function clump(rnd) {
  const pos = [], col = [], root = new THREE.Color(0x54532d), mid = new THREE.Color(0x877c45), tip = new THREE.Color(0xbfaa6a), c = new THREE.Color();
  const v = (x, y, z, k) => { pos.push(x, y, z); if (k < 0.5) c.copy(root).lerp(mid, k * 2); else c.copy(mid).lerp(tip, k * 2 - 1); col.push(c.r, c.g, c.b); };
  for (let b = 0; b < GRASS.blades; b++) {
    const a = (b + rnd() * 0.8) / GRASS.blades * Math.PI * 2, r = 0.02 + rnd() * 0.13, out = 0.08 + rnd() * 0.24, h = 0.6 + rnd() * 0.4, w = 0.008 + rnd() * 0.006, ca = Math.cos(a), sa = Math.sin(a), t = a + 0.6 + rnd() * 1.6, wx = Math.cos(t) * w, wz = Math.sin(t) * w;
    const at = (k) => [ca * (r + out * k * k), h * k, sa * (r + out * k * k)], A = at(0), B = at(0.6), D = at(1);
    const quad = (P, Q, wp, wq, kp, kq) => { v(P[0] - wx * wp, P[1], P[2] - wz * wp, kp); v(P[0] + wx * wp, P[1], P[2] + wz * wp, kp); v(Q[0] + wx * wq, Q[1], Q[2] + wz * wq, kq); v(P[0] - wx * wp, P[1], P[2] - wz * wp, kp); v(Q[0] + wx * wq, Q[1], Q[2] + wz * wq, kq); v(Q[0] - wx * wq, Q[1], Q[2] - wz * wq, kq); };
    quad(A, B, 1, 0.75, 0, 0.6); v(B[0] - wx * 0.75, B[1], B[2] - wz * 0.75, 0.6); v(B[0] + wx * 0.75, B[1], B[2] + wz * 0.75, 0.6); v(D[0], D[1], D[2], 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); return g;      // (lit from above, both faces, as the tufts underfoot are)
}

/**
 * patches: [{ x, z, rx, rz, rot }] ovals on the ground; height(x, z): how high the ground is; low: the simpler setting. Returns { mesh, patches, inside(x, z): how deep in one
 * a point is, 0 (not in one) to 1 (its middle), update(t, at), dispose }.
 */
export function makeTallGrass(patches, height, rnd, low = false) {
  const places = patches.map((p) => {
    const n = Math.round(Math.PI * p.rx * p.rz * GRASS.per[low ? 1 : 0]), c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), out = [];
    for (let i = 0; i < n; i++) { const a = rnd() * 6.2832, r = Math.sqrt(rnd()), u = Math.cos(a) * r * p.rx, w = Math.sin(a) * r * p.rz, x = p.x + u * c + w * s, z = p.z - u * s + w * c, h = GRASS.high[0] + rnd() * (GRASS.high[1] - GRASS.high[0]); out.push([x, height(x, z), z, rnd() * 6.2832, h * (1 - 0.32 * r ** 4), 0.8 + rnd() * 0.45, 0.82 + rnd() * 0.3]); }
    return out;
  });
  const U = { uT: { value: 0 }, uMe: { value: new THREE.Vector4(0, -99, 0, GRASS.bend) } };
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT; uniform vec4 uMe;').replace('#include <begin_vertex>', `#include <begin_vertex>
      { vec3 o = instanceMatrix[3].xyz; float k = position.y * position.y; float ph = o.x * 0.9 + o.z * 1.3;
        vec2 lean = vec2(sin(uT * 1.7 + ph), cos(uT * 1.3 + ph * 1.4)) * 0.045 + vec2(0.05, 0.02) * sin(uT * 0.6 + o.x * 0.25);
        vec2 off = o.xz - uMe.xz; float d = length(off); float near = (1.0 - smoothstep(0.1, uMe.w, d)) * step(abs(o.y - uMe.y), 1.5); lean += off / max(d, 0.05) * near * 0.55; transformed.y *= 1.0 - near * 0.34;
        mat2 turn = mat2(normalize(instanceMatrix[0].xz), normalize(instanceMatrix[2].xz)); transformed.xz += (lean * k) * turn; }`)
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize(vNormal); vec3 nonPerturbedNormal = normal;');
  };
  // (Both faces lit as the upper one: a blade is too thin to have a dark side.)
  mat.customProgramCacheKey = () => 'tall-grass'; mat.shadowSide = THREE.FrontSide;
  // (Each patch by itself, so that the ones behind you are not drawn, nor those far off.)
  const geo = clump(rnd), group = new THREE.Group(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color(); group.name = 'tall_grass'; group.userData.soft = true;
  const meshes = places.map((L) => {
    const mesh = new THREE.InstancedMesh(geo, mat, L.length); L.forEach(([x, y, z, r, h, w, k], i) => { m.compose(new THREE.Vector3(x, y - 0.02, z), q.setFromAxisAngle(up, r), new THREE.Vector3(w, h, w)); mesh.setMatrixAt(i, m); mesh.setColorAt(i, c.setRGB(k, k * 0.98, k * 0.9)); });
    mesh.name = 'tall_grass'; mesh.userData.soft = true; mesh.castShadow = false; mesh.receiveShadow = true; mesh.computeBoundingSphere(); group.add(mesh); return mesh;
  });
  return {
    mesh: group, patches, count: places.reduce((n, L) => n + L.length, 0),
    inside(x, z) { let best = 0; for (const p of patches) { const c = Math.cos(p.rot || 0), s = Math.sin(p.rot || 0), dx = x - p.x, dz = z - p.z, u = (dx * c - dz * s) / p.rx, w = (dx * s + dz * c) / p.rz, k = 1 - Math.hypot(u, w); if (k > best) best = k; } return best; },
    update(t, at) { U.uT.value = t; if (at) { U.uMe.value.set(at.x, at.y, at.z, GRASS.bend); meshes.forEach((o, i) => { o.visible = Math.hypot(patches[i].x - at.x, patches[i].z - at.z) < GRASS.far; }); } },
    dispose() { geo.dispose(); mat.dispose(); for (const o of meshes) o.dispose(); },
  };
}

// The sea, the sky and the far shore.
// Water: one shader. Shallow-to-deep colour by distance from the shore, sky colour at low angles, moving ripples,
// a sun glint and a foam line along the quay and the beach (the ripples, glint and moving foam are high detail).
// Sky: a dome that fades from the fog colour at the horizon to a cooler grey-blue overhead, so the edge of the
// world disappears into haze. Far shore: low hills across the bay and inland, and land past the edges of the town.
import * as THREE from 'three';
import { texture } from './models/kit.js';
import { M } from './models/materials.js';

/** Distance from land, 0 at the shore to 1 at `far` metres, on a grid over the near water. */
function shoreTexture(rect, isLand, cell = 0.5, far = 8) {
  const [x0, z0, w, d] = rect, nx = Math.round(w / cell), nz = Math.round(d / cell);
  const dist = new Float32Array(nx * nz).fill(1e9);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (isLand(x0 + (i + 0.5) * cell, z0 + (j + 0.5) * cell)) dist[j * nx + i] = 0;
  const D = cell, DD = cell * Math.SQRT2;     // two-pass chamfer distance
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const k = j * nx + i; let v = dist[k];
    if (i > 0) v = Math.min(v, dist[k - 1] + D);
    if (j > 0) { v = Math.min(v, dist[k - nx] + D); if (i > 0) v = Math.min(v, dist[k - nx - 1] + DD); if (i < nx - 1) v = Math.min(v, dist[k - nx + 1] + DD); }
    dist[k] = v;
  }
  for (let j = nz - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
    const k = j * nx + i; let v = dist[k];
    if (i < nx - 1) v = Math.min(v, dist[k + 1] + D);
    if (j < nz - 1) { v = Math.min(v, dist[k + nx] + D); if (i < nx - 1) v = Math.min(v, dist[k + nx + 1] + DD); if (i > 0) v = Math.min(v, dist[k + nx - 1] + DD); }
    dist[k] = v;
  }
  const data = new Uint8Array(nx * nz * 4);
  for (let k = 0; k < nx * nz; k++) data.fill(Math.round(Math.min(1, dist[k] / far) * 255), k * 4, k * 4 + 4);
  const t = new THREE.DataTexture(data, nx, nz, THREE.RGBAFormat);
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

const WATER_VERT = `
varying vec3 vW;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vW = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const WATER_FRAG = `
uniform float uTime;
uniform vec3 uDeep, uShallow, uSky, uSun, uFoam;
uniform sampler2D tShore;
uniform vec4 uShoreRect;
varying vec3 vW;
#include <common>
#include <fog_pars_fragment>
void main() {
  vec2 p = vW.xz;
  vec2 su = (p - uShoreRect.xy) / uShoreRect.zw;
  float d = texture2D(tShore, clamp(su, 0.0, 1.0)).r;
  if (su.x < 0.0 || su.x > 1.0 || su.y > 1.0) d = 1.0;
  vec3 n = vec3(0.0, 1.0, 0.0);
  #ifdef WATER_HIGH
    n.x = 0.06 * sin(p.x * 0.9 + uTime * 1.1) + 0.04 * sin((p.x + p.y) * 1.7 - uTime * 1.6) + 0.025 * sin(p.y * 3.1 + uTime * 2.3);
    n.z = 0.06 * cos(p.y * 0.8 - uTime * 0.9) + 0.04 * sin((p.x - p.y) * 1.5 + uTime * 1.3) + 0.025 * cos(p.x * 3.3 - uTime * 2.0);
  #else
    n.x = 0.04 * sin(p.x * 0.9 + uTime); n.z = 0.04 * cos(p.y * 0.8 - uTime * 0.8);
  #endif
  n = normalize(n);
  vec3 v = normalize(cameraPosition - vW);
  float fres = pow(1.0 - max(dot(n, v), 0.0), 3.0);
  vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 0.7, d));
  col = mix(col, uSky, clamp(fres * 0.7, 0.0, 0.7));
  #ifdef WATER_HIGH
    vec3 h = normalize(uSun + v);
    col += vec3(1.0, 0.96, 0.88) * pow(max(dot(n, h), 0.0), 140.0) * 0.45;
    float wave = 0.5 + 0.5 * sin(d * 55.0 - uTime * 1.7 + sin(p.x * 0.6 + p.y * 0.4) * 1.8);
    float foam = (1.0 - smoothstep(0.0, 0.13, d)) * (0.45 + 0.55 * wave) + (1.0 - smoothstep(0.0, 0.035, d)) * 0.5;
  #else
    float foam = 1.0 - smoothstep(0.0, 0.06, d);
  #endif
  col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.8);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** The sea: a big flat plane at `level`. shoreRect [x0, z0, w, d] is where the foam map covers. */
export function makeWater({ level, isLand, shoreRect, sky, detail = 'high' }) {
  const shore = shoreTexture(shoreRect, isLand);
  const mat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, tShore: { value: null }, uShoreRect: { value: new THREE.Vector4(...shoreRect) },
      uDeep: { value: new THREE.Color(0x3b5559) }, uShallow: { value: new THREE.Color(0x66807a) }, uSky: { value: new THREE.Color(sky) },
      uFoam: { value: new THREE.Color(0xd9ddd4) }, uSun: { value: new THREE.Vector3(30, 60, 20).normalize() },
    }]),
  });
  mat.uniforms.tShore.value = shore;
  const geo = new THREE.PlaneGeometry(520, 280).rotateX(-Math.PI / 2).translate(0, level, 24 + 140);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'sea';
  const setDetail = (lvl) => { mat.defines = lvl !== 'low' ? { WATER_HIGH: 1 } : {}; mat.needsUpdate = true; };
  setDetail(detail);
  return { mesh, setDetail, tick: (t) => { mat.uniforms.uTime.value = t; }, dispose: () => { geo.dispose(); mat.dispose(); shore.dispose(); } };
}

/** Sky dome: fog colour at the horizon to a cooler grey-blue overhead. Follows the camera. */
export function makeSky(horizon) {
  const geo = new THREE.SphereGeometry(185, 24, 12);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { uHorizon: { value: new THREE.Color(horizon) }, uTop: { value: new THREE.Color(0x8c9ea6) } },
    vertexShader: 'varying float vH; void main() { vH = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 uHorizon, uTop; varying float vH; void main() { gl_FragColor = vec4(mix(uHorizon, uTop, smoothstep(0.02, 0.6, vH)), 1.0);\n#include <colorspace_fragment>\n}',
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -1; mesh.frustumCulled = false; mesh.name = 'sky';
  return { mesh, follow: (camera) => mesh.position.copy(camera.position), dispose: () => { geo.dispose(); mat.dispose(); } };
}

/** Land past the town's edges and low hills on the far shore and inland: fades into the haze. */
export function makeFarLand({ townZ1 }) {
  const g = new THREE.Group();
  g.name = 'far land';
  const grass = new THREE.MeshLambertMaterial({ map: texture('grass_dry.jpg') });
  const plane = new THREE.PlaneGeometry(520, 300, 1, 1).rotateX(-Math.PI / 2);
  const uv = plane.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 104, uv.getY(i) * 60);
  const land = new THREE.Mesh(plane, grass);
  land.position.set(0, -0.16, townZ1 - 150);
  g.add(land);
  const hill = (x, z, sx, sy, sz, mat, rot = 0) => {
    const h = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat);
    h.scale.set(sx, sy, sz); h.position.set(x, -sy * 0.35, z); h.rotation.y = rot; g.add(h);
  };
  const rock = M.rock(), far = new THREE.MeshLambertMaterial({ color: 0x7f8467 });
  far.userData.backdrop = true;      // distant hills in the haze: a silhouette, exempt from the no-flat-surfaces check
  hill(-95, 128, 70, 22, 26, far, 0.3); hill(-20, 150, 45, 15, 18, far, 1.1); hill(70, 122, 60, 26, 24, rock, 0.6);
  hill(135, 70, 30, 18, 60, rock, 0.2); hill(-150, 70, 30, 14, 55, far, 0.9);
  hill(-90, -125, 70, 20, 30, far, 0.4); hill(30, -140, 80, 26, 30, far, 1.4); hill(120, -90, 40, 16, 50, far, 0.8);
  return { group: g, dispose: () => g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }) };
}

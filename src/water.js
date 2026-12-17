// The sea, the sky and the far shore.
// Water: one shader. Shallow-to-deep colour by distance from the shore, sky colour at low angles, moving ripples,
// a sun glint and a foam line along the quay and the beach (the ripples, glint and moving foam are high detail).
// Near the shore the surface itself moves (D-061; Matt, Dec 16: "the water comes up on the shore in one straight
// line"): low waves roll in toward the land, uneven along the shore, so the water's edge runs up the beach and the
// quay walls further in some places than others, with the foam thickest where a wave has just come in.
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
  return { tex: t, sample: (x, z) => {        // the same lookup the shader makes, for swimmers and floating things
    const u = (x - x0) / w, v = (z - z0) / d;
    if (u < 0 || u > 1 || v > 1) return 1;
    return bilinear(data, nx, nz, Math.max(0, u), Math.max(0, v), false);
  } };
}

/** A 4-channel byte picture read like the GPU does with linear filtering (red channel, 0..1). */
function bilinear(data, nx, nz, u, v, wrap) {
  let fx = u * nx - 0.5, fz = v * nz - 0.5;
  const ix = Math.floor(fx), iz = Math.floor(fz); fx -= ix; fz -= iz;
  const at = (i, j) => {
    if (wrap) { i = ((i % nx) + nx) % nx; j = ((j % nz) + nz) % nz; } else { i = Math.max(0, Math.min(nx - 1, i)); j = Math.max(0, Math.min(nz - 1, j)); }
    return data[(j * nx + i) * 4] / 255;
  };
  const a = at(ix, iz), b = at(ix + 1, iz), c = at(ix, iz + 1), e = at(ix + 1, iz + 1);
  return (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + e * fx) * fz;
}

// The waves near the shore: the same sums in the shader and in seaHeight below.
const WAVE = { amp: 0.13, length: 3.6, period: 4.6, along: 0.0028, along2: 0.004, along3: 0.012 };
// The swell: the whole surface rises and falls this far (metres) in two slow overlapping beats.
const LAP = 0.045;
const lapAt = (t) => LAP * (0.7 * Math.sin(t * 2 * Math.PI / 6.5) + 0.3 * Math.sin(t * 2 * Math.PI / 2.9 + 1.3));

// Wet stones (D-069; Matt, Dec 16: "I would also like the water to leave faint wet spots on the beach when it comes
// up"). Nothing is remembered: the waves are a known sum, so the ground's shader works out for each stone how long
// ago the water last covered it, by stepping back through the last few seconds, and darkens it less the longer
// ago that was. Some stones dry faster than others, so the strip breaks into patches as it dries.
// steps x step: how far back it looks (7.2 s). dryFast..drySlow: seconds for a stone to dry. top: the wet strip
// fades out over this much height at the top of a wave's reach. scallop: the reach's unevenness along the shore.
const WET = { steps: 16, step: 0.45, dryFast: 3.0, drySlow: 6.6, top: 0.035, scallop: 0.05, dark: [0.57, 0.63, 0.68] };
const fl = (v) => (Number.isInteger(v) ? v + '.0' : String(v));
/** For the ground's shader (ground.js): `shoreWet(xz, height, patchy)` is 0 (dry) to 1 (the water has just left). */
const SHORE_WET_GLSL = `
uniform sampler2D tShore, tSeaNoise;
uniform vec4 uShoreRect;
uniform vec3 uSea;                       // the sea's level; the waves' phase now; the slow drift of their height
uniform float uLapPast[${WET.steps}];    // the swell's rise now and at each step back in time
const vec3 WET_DARK = vec3(${WET.dark.map(fl).join(', ')});
float shoreWet(vec2 wp, float y, float patchy, float scallop) {
  float hy = y - uSea.x + (patchy - 0.5) * 0.02 + (scallop - 0.5) * ${fl(WET.scallop)};
  if (hy < -0.24 || hy > 0.28) return 0.0;                     // never out of the water, or never reached
  vec2 su = (wp - uShoreRect.xy) / uShoreRect.zw;
  float d = textureLod(tShore, clamp(su, 0.0, 1.0), 0.0).r;
  if (su.x < 0.0 || su.x > 1.0 || su.y > 1.0) d = 1.0;
  float near = 1.0 - smoothstep(0.0, 1.0, d);
  float n1 = textureLod(tSeaNoise, wp * ${WAVE.along} + vec2(uSea.z, 0.0), 0.0).r, n2 = textureLod(tSeaNoise, wp * ${WAVE.along2} + vec2(0.37, 0.71), 0.0).r;
  float n3 = textureLod(tSeaNoise, wp * ${WAVE.along3} + vec2(0.13, 0.29), 0.0).r;
  float amp = ${WAVE.amp} * near * near * (0.45 + 1.1 * n1);
  float ph = d * 8.0 * 6.2832 / ${WAVE.length} + uSea.y + n2 * 7.0 + n3 * 3.0;
  float since = -1.0, prev = 0.0, crest = 0.0;
  for (int k = 0; k < ${WET.steps}; k++) {
    float c = 0.5 + 0.5 * sin(ph - ${fl(+(2 * Math.PI / WAVE.period * WET.step).toFixed(5))} * float(k));
    float over = uLapPast[k] + amp * (c * c * 1.6 - 0.6) - hy;      // above 0: the water covered this stone then
    if (over > 0.0) { since = k == 0 ? 0.0 : float(k) - over / (over - prev); crest = uLapPast[k] + amp - hy; break; }
    prev = over;
  }
  if (since < 0.0) return 0.0;
  float left = max(0.0, 1.0 - since * ${fl(WET.step)} / mix(${fl(WET.dryFast)}, ${fl(WET.drySlow)}, patchy));
  // fully dark for the first part of its drying, then fading; the very top of a wave's reach is barely wetted
  return smoothstep(0.0, 0.55, left) * smoothstep(0.0, ${fl(WET.top)}, crest);
}
`;

/** The sea as a grid: fine (1 m by 0.5 m) over the harbor near the shore, where the waves move it, coarse beyond. */
function seaGeometry(level, rect) {
  const [rx0, rz0, rw, rd] = rect;
  const line = (a, b, fineA, fineB, fine, coarse) => {
    const out = [];
    for (let v = a; v < fineA; v += coarse) out.push(v);
    for (let v = fineA; v < fineB; v += fine) out.push(v);
    for (let v = fineB; v < b; v += coarse) out.push(v);
    out.push(b); return out;
  };
  const xs = line(-260, 260, rx0 - 2, rx0 + rw + 2, 1, 20), zs = line(24, 304, rz0 + 2, Math.min(rz0 + rd, 64), 0.5, 20);
  const pos = new Float32Array(xs.length * zs.length * 3);
  let k = 0;
  for (const z of zs) for (const x of xs) { pos[k++] = x; pos[k++] = level; pos[k++] = z; }
  const idx = [], nx = xs.length;
  for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeBoundingSphere();
  return g;
}

const WATER_VERT = `
uniform float uTime;
uniform sampler2D tShore, tNoise;
uniform vec4 uShoreRect;
varying vec3 vW;
varying float vH;
#include <fog_pars_vertex>
void main() {
  vec4 wp = modelMatrix * vec4(position, 1.0);
  // Waves rolling in to the shore: they rise as the water shallows, their height and timing uneven along the shore.
  vec2 su = (wp.xz - uShoreRect.xy) / uShoreRect.zw;
  float d = texture2D(tShore, clamp(su, 0.0, 1.0)).r;
  if (su.x < 0.0 || su.x > 1.0 || su.y > 1.0) d = 1.0;
  float near = 1.0 - smoothstep(0.0, 1.0, d);
  float n1 = texture2D(tNoise, wp.xz * ${WAVE.along} + vec2(uTime * 0.0004, 0.0)).r, n2 = texture2D(tNoise, wp.xz * ${WAVE.along2} + vec2(0.37, 0.71)).r;
  float n3 = texture2D(tNoise, wp.xz * ${WAVE.along3} + vec2(0.13, 0.29)).r;
  float amp = ${WAVE.amp} * near * near * (0.45 + 1.1 * n1);
  float ph = d * 8.0 * 6.2832 / ${WAVE.length} + uTime * 6.2832 / ${WAVE.period} + n2 * 7.0 + n3 * 3.0;
  float c = 0.5 + 0.5 * sin(ph);
  vH = amp * (c * c * 1.6 - 0.6);              // sharp crests, long flat troughs, level on average
  wp.y += vH;
  vW = wp.xyz;
  vec4 mvPosition = viewMatrix * wp;
  gl_Position = projectionMatrix * mvPosition;
  #include <fog_vertex>
}`;
const WATER_FRAG = `
uniform float uTime, uLap;
uniform vec3 uDeep, uShallow, uSky, uSkyTop, uSun, uSunCol, uFoam;
uniform sampler2D tShore;
uniform vec4 uShoreRect;
varying vec3 vW;
varying float vH;
#include <common>
#include <fog_pars_fragment>
uniform sampler2D tNoise;
// Smooth noise baked into a picture (waterNoise below): r = the noise, g and b = its change across 0.3 units in x and z.
// One lookup replaces four of the old sine-based noise calls.
vec3 nz(vec2 p) { vec3 t = texture2D(tNoise, p / 32.0).rgb; return vec3(t.r, t.g - 0.5, t.b - 0.5); }
void main() {
  vec2 p = vW.xz;
  vec2 su = (p - uShoreRect.xy) / uShoreRect.zw;
  float d = texture2D(tShore, clamp(su, 0.0, 1.0)).r;
  if (su.x < 0.0 || su.x > 1.0 || su.y > 1.0) d = 1.0;
  vec3 n = vec3(0.0, 1.0, 0.0);
  float mottle = nz(p * 0.045 + vec2(uTime * 0.01, 0.0)).r;                  // slow lighter and darker patches
  #ifdef WATER_HIGH
    n.x = 0.05 * sin(p.x * 0.9 + uTime * 1.1) + 0.035 * sin((p.x + p.y) * 1.7 - uTime * 1.6) + 0.02 * sin(p.y * 3.1 + uTime * 2.3);
    n.z = 0.05 * cos(p.y * 0.8 - uTime * 0.9) + 0.035 * sin((p.x - p.y) * 1.5 + uTime * 1.3) + 0.02 * cos(p.x * 3.3 - uTime * 2.0);
    // fine ripples: two layers of noise drifting different ways, their slopes added to the normal
    vec2 q1 = p * 1.3 + vec2(uTime * 0.35, uTime * 0.2), q2 = p * 2.7 - vec2(uTime * 0.25, -uTime * 0.4);
    vec3 r1 = nz(q1), r2 = nz(q2);
    n.x += r1.y * 0.35 + r2.y * 0.18;
    n.z += r1.z * 0.35 + r2.z * 0.18;
  #else
    n.x = 0.04 * sin(p.x * 0.9 + uTime); n.z = 0.04 * cos(p.y * 0.8 - uTime * 0.8);
  #endif
  n = normalize(n);
  vec3 v = normalize(cameraPosition - vW);
  float fres = 0.04 + 0.96 * pow(1.0 - max(dot(n, v), 0.0), 4.0);
  vec3 col = mix(uShallow, uDeep, smoothstep(0.0, 0.7, d));
  col *= 0.93 + 0.14 * mottle;
  vec3 r = reflect(-v, n);
  vec3 sky = mix(uSky, uSkyTop, smoothstep(0.0, 0.45, r.y));                 // the sky it reflects, horizon to overhead
  col = mix(col, sky, clamp(fres, 0.0, 0.75));
  col *= 1.0 + vH * 1.4;                                                       // a wave coming in is lighter along its crest
  float along = 0.6 + 0.8 * nz(p * 0.15).r;                                    // the foam band is wider in some places
  #ifdef WATER_HIGH
    vec3 h = normalize(uSun + v);
    col += uSunCol * pow(max(dot(n, h), 0.0), 160.0) * 0.55;
    // foam: a broken band along the shore that swells as the water laps in, and streaks running out from it
    float broken = 0.55 + 0.45 * nz(p * 2.2 + vec2(uTime * 0.3, -uTime * 0.2)).r;
    float wave = 0.5 + 0.5 * sin(d * 55.0 - uTime * 1.7 + sin(p.x * 0.6 + p.y * 0.4) * 1.8);
    float reach = (0.09 + 0.05 * uLap + max(vH, 0.0) * 1.6) * along;
    float foam = (1.0 - smoothstep(0.0, reach, d)) * (0.4 + 0.6 * wave) * broken + (1.0 - smoothstep(0.0, 0.03 + 0.02 * uLap, d)) * 0.55;
  #else
    float foam = (1.0 - smoothstep(0.0, (0.05 + 0.02 * uLap + max(vH, 0.0)) * along, d));
  #endif
  col = mix(col, uFoam, clamp(foam, 0.0, 1.0) * 0.8);
  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  #include <fog_fragment>
}`;

/** The water's noise picture: smooth value noise repeating every 32 units, 8 pixels a unit. Red is the noise; green
 *  and blue are its rise across 0.3 units (x and z), centred on half, which is what the ripples bend the light by. */
let noiseTex = null;
function waterNoise() {
  if (noiseTex) return noiseTex;
  const P = 32, R = 8, N = P * R, E = 0.15;
  const hash = new Float32Array(P * P);
  let s = 90217;
  for (let i = 0; i < hash.length; i++) { s = (s * 16807) % 2147483647; hash[i] = s / 2147483647; }
  const h = (x, z) => hash[(((z % P) + P) % P) * P + (((x % P) + P) % P)];
  const vn = (x, z) => {
    const ix = Math.floor(x), iz = Math.floor(z); let fx = x - ix, fz = z - iz;
    fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz);
    const a = h(ix, iz), b = h(ix + 1, iz), c = h(ix, iz + 1), d = h(ix + 1, iz + 1);
    return a + (b - a) * fx + (c - a) * fz + (a - b - c + d) * fx * fz;
  };
  const data = new Uint8Array(N * N * 4), q = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = (i + 0.5) / R, z = (j + 0.5) / R, k = (j * N + i) * 4;
    data[k] = q(vn(x, z)); data[k + 1] = q(0.5 + vn(x + E, z) - vn(x - E, z)); data[k + 2] = q(0.5 + vn(x, z + E) - vn(x, z - E)); data[k + 3] = 255;
  }
  noiseTex = new THREE.DataTexture(data, N, N, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true;
  noiseTex.needsUpdate = true;
  return noiseTex;
}

/**
 * The sea: a big flat plane at `level`. shoreRect [x0, z0, w, d] is where the foam map covers.
 * It laps: the whole surface rises and falls a few centimetres in slow overlapping swells, so the water's edge
 * creeps up and down the beach and the quay walls, and the foam swells with it.
 */
export function makeWater({ level, isLand, shoreRect, sky, detail = 'high' }) {
  const { tex: shore, sample: shoreAt } = shoreTexture(shoreRect, isLand);
  const mat = new THREE.ShaderMaterial({
    vertexShader: WATER_VERT, fragmentShader: WATER_FRAG, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      uTime: { value: 0 }, uLap: { value: 0 }, tShore: { value: null }, tNoise: { value: null }, uShoreRect: { value: new THREE.Vector4(...shoreRect) },
      uDeep: { value: new THREE.Color(0x3b5559) }, uShallow: { value: new THREE.Color(0x66807a) }, uSky: { value: new THREE.Color(sky) },
      uSkyTop: { value: new THREE.Color(0x8c9ea6) }, uFoam: { value: new THREE.Color(0xd9ddd4) },
      uSun: { value: new THREE.Vector3(30, 60, 20).normalize() }, uSunCol: { value: new THREE.Color(1, 0.96, 0.88) },
    }]),
  });
  mat.uniforms.tShore.value = shore; mat.uniforms.tNoise.value = waterNoise();
  const geo = seaGeometry(level, shoreRect);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'sea'; mesh.userData.soft = true;      // water: nothing to bump into (src/solidcheck.js)
  mesh.renderOrder = 10;   // after the solid things in front of it, so hidden water isn't shaded (D-048)
  const setDetail = (lvl) => { mat.defines = lvl !== 'low' ? { WATER_HIGH: 1 } : {}; mat.needsUpdate = true; };
  setDetail(detail);
  const U = mat.uniforms;
  // What the ground needs to darken the stones the water has just left (SHORE_WET_GLSL above).
  const wetU = { tShore: { value: shore }, tSeaNoise: { value: waterNoise() }, uShoreRect: { value: new THREE.Vector4(...shoreRect) },
    uSea: { value: new THREE.Vector3(level, 0, 0) }, uLapPast: { value: new Float32Array(WET.steps) } };
  const tick = (t) => {
    U.uTime.value = t;
    const lap = lapAt(t);
    U.uLap.value = lap / LAP; mesh.position.y = lap;            // uLap: -1 .. 1
    wetU.uSea.value.set(level, (t * 6.2832 / WAVE.period) % 6.2832, (t * 0.0004) % 1);     // 6.2832: as the sea's own shader
    for (let k = 0; k < WET.steps; k++) wetU.uLapPast.value[k] = lapAt(t - k * WET.step);
  };
  /** Colours for the time of day (daylight.js). */
  const setLight = (L) => {
    U.uDeep.value.set(L.deep); U.uShallow.value.set(L.shallow); U.uSky.value.set(L.horizon); U.uSkyTop.value.set(L.top);
    U.uFoam.value.set(L.foam); U.uSunCol.value.set(L.sun); U.uSun.value.set(...L.sunDir).normalize();
  };
  /** The height of the water at (x, z) right now: the level, the swell and the waves near the shore. */
  const nd = noiseTex.image.data, nN = noiseTex.image.width;
  const heightAt = (x, z) => {
    const t = U.uTime.value, d = shoreAt(x, z), s = Math.min(1, Math.max(0, d)), near = 1 - s * s * (3 - 2 * s);
    const n1 = bilinear(nd, nN, nN, x * WAVE.along + t * 0.0004, z * WAVE.along, true), n2 = bilinear(nd, nN, nN, x * WAVE.along2 + 0.37, z * WAVE.along2 + 0.71, true);
    const n3 = bilinear(nd, nN, nN, x * WAVE.along3 + 0.13, z * WAVE.along3 + 0.29, true);
    const amp = WAVE.amp * near * near * (0.45 + 1.1 * n1), c = 0.5 + 0.5 * Math.sin(d * 8 * 2 * Math.PI / WAVE.length + t * 2 * Math.PI / WAVE.period + n2 * 7 + n3 * 3);
    return level + mesh.position.y + amp * (c * c * 1.6 - 0.6);
  };
  /** How wet the stone at (x, y, z) is right now, 0 (dry) to 1 (the water has just left): the same sums as the
   *  ground's shader, for tests. `patchy` 0..1 is how slowly this stone dries. */
  const wetAt = (x, y, z, patchy = 0.5, scallop = 0.5) => {
    const t = U.uTime.value, hy = y - level + (patchy - 0.5) * 0.02 + (scallop - 0.5) * WET.scallop;
    if (hy < -0.24 || hy > 0.28) return 0;
    const d = shoreAt(x, z), s = Math.min(1, Math.max(0, d)), near = 1 - s * s * (3 - 2 * s);
    const n1 = bilinear(nd, nN, nN, x * WAVE.along + (t * 0.0004) % 1, z * WAVE.along, true), n2 = bilinear(nd, nN, nN, x * WAVE.along2 + 0.37, z * WAVE.along2 + 0.71, true);
    const n3 = bilinear(nd, nN, nN, x * WAVE.along3 + 0.13, z * WAVE.along3 + 0.29, true);
    const amp = WAVE.amp * near * near * (0.45 + 1.1 * n1), ph = d * 8 * 2 * Math.PI / WAVE.length + t * 2 * Math.PI / WAVE.period + n2 * 7 + n3 * 3;
    let since = -1, prev = 0, crest = 0;
    for (let k = 0; k < WET.steps; k++) {
      const c = 0.5 + 0.5 * Math.sin(ph - 2 * Math.PI / WAVE.period * WET.step * k), over = lapAt(t - k * WET.step) + amp * (c * c * 1.6 - 0.6) - hy;
      if (over > 0) { since = k === 0 ? 0 : k - over / (over - prev); crest = lapAt(t - k * WET.step) + amp - hy; break; }
      prev = over;
    }
    if (since < 0) return 0;
    const left = Math.max(0, 1 - since * WET.step / (WET.dryFast + (WET.drySlow - WET.dryFast) * patchy));
    const top = Math.min(1, Math.max(0, crest / WET.top));
    const l = Math.min(1, left / 0.55);
    return l * l * (3 - 2 * l) * top * top * (3 - 2 * top);
  };
  const wet = { glsl: SHORE_WET_GLSL, uniforms: wetU, at: wetAt };
  return { mesh, setDetail, tick, setLight, heightAt, wet, dispose: () => { geo.dispose(); mat.dispose(); shore.dispose(); } };
}

/**
 * Sky dome: the fog colour at the horizon to the sky colour overhead, with Matt's painted clouds drifting across
 * it as one layer high up, fading into the haze towards the horizon. Follows the camera.
 */
export function makeSky(horizon) {
  const geo = new THREE.SphereGeometry(185, 24, 12);
  const clouds = texture('clouds.png');
  clouds.wrapS = clouds.wrapT = THREE.RepeatWrapping;
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      uHorizon: { value: new THREE.Color(horizon) }, uTop: { value: new THREE.Color(0x8c9ea6) }, tClouds: { value: clouds }, uTime: { value: 0 },
      uCloud: { value: new THREE.Color(0xf1ece2) }, uCloudShade: { value: new THREE.Color(0x9aa2a4) }, uSunDir: { value: new THREE.Vector3(30, 60, 20).normalize() },
      uGlow: { value: new THREE.Color(0x000000) },
    },
    // Drawn at the very back (depth 1) and after everything solid, so only the pixels where sky shows are shaded
    // (it used to be drawn first, under the whole picture, and then mostly covered: Dec 16, D-048).
    vertexShader: 'varying vec3 vD; void main() { vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 uHorizon, uTop, uCloud, uCloudShade, uSunDir, uGlow; uniform sampler2D tClouds; uniform float uTime; varying vec3 vD;
      void main() {
        float h = vD.y;
        vec3 col = mix(uHorizon, uTop, smoothstep(0.02, 0.6, h));
        col += uGlow * pow(max(dot(vD, uSunDir), 0.0), 6.0) * (1.0 - smoothstep(0.0, 0.5, h));     // the glow round a low sun
        if (h > 0.02) {
          vec2 uv = vD.xz / (h + 0.12) * 0.22 + vec2(uTime * 0.0035, uTime * 0.0012);              // a flat layer high up
          vec4 c = texture2D(tClouds, uv);
          float lum = dot(c.rgb, vec3(0.3, 0.55, 0.15));
          vec3 cc = mix(uCloudShade, uCloud, smoothstep(0.45, 0.9, lum));
          float a = pow(c.a, 1.35) * smoothstep(0.03, 0.22, h) * 0.62;            // lighter: Matt, Dec 16 (D-061)
          col = mix(col, cc, a);
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = 20; mesh.frustumCulled = false; mesh.name = 'sky';
  const U = mat.uniforms;
  const setLight = (L) => {
    U.uHorizon.value.set(L.horizon); U.uTop.value.set(L.top); U.uCloud.value.set(L.cloud); U.uCloudShade.value.set(L.cloudShade);
    U.uSunDir.value.set(...L.sunDir).normalize(); U.uGlow.value.set(L.glow);
  };
  return { mesh, follow: (camera, t = 0) => { mesh.position.copy(camera.position); U.uTime.value = t; }, setLight, dispose: () => { geo.dispose(); mat.dispose(); } };
}

/** Land past the town's edges and low hills on the far shore and inland: fades into the haze. */
export function makeFarLand({ townZ1 }) {
  const g = new THREE.Group();
  g.name = 'far land';
  const grass = new THREE.MeshLambertMaterial({ map: texture('grass_dry.jpg') });
  const plane = new THREE.PlaneGeometry(520, 300, 1, 1).rotateX(-Math.PI / 2);
  const uv = plane.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 104, uv.getY(i) * 60);
  const land = new THREE.Mesh(plane, grass);
  land.position.set(0, -0.4, townZ1 - 150);     // below the lowest dips of the town's ground (no flicker where they cross)
  g.add(land);
  const hill = (x, z, sx, sy, sz, mat, rot = 0) => {
    const h = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), mat);
    h.scale.set(sx, sy, sz); h.position.set(x, -sy * 0.35, z); h.rotation.y = rot; g.add(h);
  };
  // Distant hills: Matt's dry grass and lichen rock, tinted towards the haze (the fog does the rest), so the far shore
  // has texture when it's seen clearly on a bright day rather than flat colour.
  const farMap = texture('grass_dry.jpg').clone(); farMap.wrapS = farMap.wrapT = THREE.RepeatWrapping; farMap.repeat.set(14, 7); farMap.needsUpdate = true;
  const rock = M.rock().clone(), far = new THREE.MeshLambertMaterial({ map: farMap });
  rock.userData.backdrop = true;     // the rocky far hills: seen only across the bay, exempt from the sharpness rule
  far.color.setRGB(0.82, 0.86, 0.74);
  far.userData.backdrop = true;      // distant hills in the haze: exempt from the no-flat-surfaces check
  hill(-95, 128, 70, 22, 26, far, 0.3); hill(-20, 150, 45, 15, 18, far, 1.1); hill(70, 122, 60, 26, 24, rock, 0.6);
  hill(135, 70, 30, 18, 60, rock, 0.2); hill(-150, 70, 30, 14, 55, far, 0.9);
  hill(-90, -125, 70, 20, 30, far, 0.4); hill(30, -140, 80, 26, 30, far, 1.4); hill(120, -90, 40, 16, 50, far, 0.8);
  return { group: g, dispose: () => g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }) };
}

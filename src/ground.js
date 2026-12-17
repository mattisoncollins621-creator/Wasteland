// Town ground as one surface: a gently bumpy height grid whose look comes from a blend map painted in code.
// The shader mixes Matt's ground textures (dry grass base; wet grass, dirt, cobbles, paving, beach on top) with
// ragged, noisy edges, darkens the ground where walls, trees and benches meet it (painted-in contact shading),
// and on high detail breaks up the grass repeat with a second, rotated sample. One draw call.
// Small details near the player (grass tufts, weeds in the paving, pebbles) are instanced on high detail only.
import * as THREE from 'three';
import { texture } from './models/kit.js';

const PX = 4;                                                       // blend-map pixels per metre

/** Smooth value noise, 0..1, repeating every `period` cells. */
function hash(x, z, period) { x = ((x % period) + period) % period; z = ((z % period) + period) % period; const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453; return s - Math.floor(s); }
function vnoise(x, z, period = 1e6) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const sx = fx * fx * (3 - 2 * fx), sz = fz * fz * (3 - 2 * fz);
  const a = hash(ix, iz, period), b = hash(ix + 1, iz, period), c = hash(ix, iz + 1, period), d = hash(ix + 1, iz + 1, period);
  return a + (b - a) * sx + (c - a) * sz + (a - b - c + d) * sx * sz;
}
const bumps = (x, z) => vnoise(x * 0.18, z * 0.18) * 0.65 + vnoise(x * 0.55 + 17, z * 0.55 + 3) * 0.35 - 0.5;

let noiseTex = null;
function noiseTexture() {
  if (noiseTex) return noiseTex;
  const n = 128, data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const v = vnoise(x / 8, y / 8, 16) * 0.6 + vnoise(x / 4 + 5, y / 4 + 9, 32) * 0.4;
    data.fill(Math.round(v * 255), (y * n + x) * 4, (y * n + x) * 4 + 4);
  }
  noiseTex = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  noiseTex.wrapS = noiseTex.wrapT = THREE.RepeatWrapping;
  noiseTex.magFilter = THREE.LinearFilter; noiseTex.minFilter = THREE.LinearMipmapLinearFilter; noiseTex.generateMipmaps = true;
  noiseTex.needsUpdate = true;
  return noiseTex;
}

/** Paints the ground's layers in metres. Layers: wet, dirt, cobbles, paving, beach (0..1 each), flat (no bumps),
 *  block (no small details), shade (1 = lit, lower = darker). */
export class GroundPainter {
  constructor(x0, z0, x1, z1) {
    Object.assign(this, { x0, z0, x1, z1, w: Math.round((x1 - x0) * PX), h: Math.round((z1 - z0) * PX) });
    this.layers = {};
    for (const k of ['wet', 'dirt', 'cobbles', 'paving', 'beach', 'flat', 'block', 'shade']) {
      const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.fillStyle = k === 'shade' ? '#fff' : '#000'; g.fillRect(0, 0, this.w, this.h);
      this.layers[k] = { c, g };
    }
  }
  _style(layer, v) { const s = Math.round(v * 255); this.layers[layer].g.fillStyle = `rgb(${s},${s},${s})`; return this.layers[layer].g; }
  rect(layer, x0, z0, x1, z1, v = 1) { this._style(layer, v).fillRect((x0 - this.x0) * PX, (z0 - this.z0) * PX, (x1 - x0) * PX, (z1 - z0) * PX); }
  /** A w x d rectangle centred at x, z and turned like a building with rotation.y = rot. */
  box(layer, x, z, w, d, rot = 0, v = 1) {
    const g = this._style(layer, v);
    g.save(); g.translate((x - this.x0) * PX, (z - this.z0) * PX); g.rotate(-rot); g.fillRect(-w / 2 * PX, -d / 2 * PX, w * PX, d * PX); g.restore();
  }
  circle(layer, x, z, r, v = 1) { const g = this._style(layer, v); g.beginPath(); g.arc((x - this.x0) * PX, (z - this.z0) * PX, r * PX, 0, Math.PI * 2); g.fill(); }
  /** Softens a layer's edges by about `m` metres. */
  blur(layer, m) {
    const { c, g } = this.layers[layer];
    const t = document.createElement('canvas'); t.width = c.width; t.height = c.height;
    t.getContext('2d', { willReadFrequently: true }).drawImage(c, 0, 0);
    g.save(); g.filter = `blur(${m * PX}px)`; g.drawImage(t, 0, 0); g.restore();
  }
  /** Fixed scattered random numbers, so the town looks the same every visit. */
  rand(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
  read() {
    this.data = {};
    for (const [k, { g }] of Object.entries(this.layers)) {
      const img = g.getImageData(0, 0, this.w, this.h).data, out = new Uint8Array(this.w * this.h);
      for (let i = 0; i < out.length; i++) out[i] = img[i * 4];
      this.data[k] = out;
    }
  }
  sample(layer, x, z) {
    const px = Math.min(this.w - 1, Math.max(0, Math.floor((x - this.x0) * PX))), pz = Math.min(this.h - 1, Math.max(0, Math.floor((z - this.z0) * PX)));
    return this.data[layer][pz * this.w + px] / 255;
  }
}

const VERT_DECL = 'varying vec3 vGPos;\n';
const FRAG_DECL = `varying vec3 vGPos;
uniform sampler2D tBlendA, tBlendB, tNoise, tGrass, tWet, tDirt, tCobbles, tPaving, tBeach;
uniform vec2 uOrigin, uSize;
`;
const FRAG_MIX = `
  vec2 wp = vGPos.xz;
  vec2 buv = (wp - uOrigin) / uSize;
  vec4 ma = texture2D(tBlendA, buv);
  vec3 mb = texture2D(tBlendB, buv).rgb;
  float n = texture2D(tNoise, wp * 0.09).r;
  vec4 w = clamp((ma - 0.5 + (n - 0.5) * 0.75) * 2.6 + 0.5, 0.0, 1.0) * step(0.004, ma);
  float wb = clamp((mb.r - 0.5 + (n - 0.5) * 0.5) * 2.6 + 0.5, 0.0, 1.0) * step(0.004, mb.r);
  // A layer only costs a lookup where it shows (Dec 16, D-048): most of the street is one or two layers, and the
  // grass under full cobbles or paving is skipped. Lookups inside the ifs use the slopes measured here, outside them.
  vec2 gx = dFdx(wp), gy = dFdy(wp);
  float cover = max(max(max(w.r, w.g), max(w.b, w.a)), wb);
  vec3 c = vec3(0.0);
  if (cover < 0.999) {
    c = textureGrad(tGrass, wp / 5.0, gx / 5.0, gy / 5.0).rgb;
    #ifdef GROUND_HIGH
      float n2 = texture2D(tNoise, wp * 0.021 + 0.37).r;
      mat2 rot = mat2(0.766, 0.643, -0.643, 0.766);
      vec3 g2 = textureGrad(tGrass, rot * wp / 11.0, rot * gx / 11.0, rot * gy / 11.0).rgb;
      c = mix(c, g2, smoothstep(0.35, 0.65, n2) * 0.65);
      c *= mix(0.9, 1.07, n2);
    #endif
  }
  if (w.r > 0.0) c = mix(c, textureGrad(tWet, wp / 6.0, gx / 6.0, gy / 6.0).rgb, w.r);
  if (w.g > 0.0) c = mix(c, textureGrad(tDirt, wp / 3.2, gx / 3.2, gy / 3.2).rgb, w.g);
  if (w.b > 0.0) c = mix(c, textureGrad(tCobbles, wp / 2.6, gx / 2.6, gy / 2.6).rgb, w.b);
  if (w.a > 0.0) c = mix(c, textureGrad(tPaving, wp / 6.0, gx / 6.0, gy / 6.0).rgb, w.a);
  if (wb > 0.0) {
    c = mix(c, textureGrad(tBeach, wp / 4.0, gx / 4.0, gy / 4.0).rgb, wb);
    #ifdef GROUND_SHORE
      // stones the water has just left are darker, and dry in patches (water.js, D-069)
      float wet = shoreWet(wp, vGPos.y, clamp((textureLod(tNoise, wp * 0.23, 0.0).r - 0.5) * 2.2 + 0.5, 0.0, 1.0), textureLod(tNoise, wp * 0.045 + 0.61, 0.0).r);
      if (wet > 0.0) c *= mix(vec3(1.0), WET_DARK, wet * wb);
    #endif
  }
  c *= mb.g;
  diffuseColor.rgb *= c;
`;

/** Builds the ground surface. height(x, z): the base height (beach slope); isSea(x, z): no ground there. */
/** shore: the sea's `wet` (water.js), for a beach: the stones the waves have just left are darker. */
export function buildGround(p, { height, isSea, step = 1.5, bumpHeight = 0.24, detail = 'high', shore = null }) {
  p.read();
  // --- the bumpy grid ---
  const nx = Math.round((p.x1 - p.x0) / step), nz = Math.round((p.z1 - p.z0) / step);
  const pos = new Float32Array((nx + 1) * (nz + 1) * 3), sea = new Uint8Array((nx + 1) * (nz + 1));
  const heightAt = (x, z) => height(x, z) + bumpHeight * (1 - p.sample('flat', x, z)) * bumps(x, z);
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
    const x = p.x0 + (i / nx) * (p.x1 - p.x0), z = p.z0 + (j / nz) * (p.z1 - p.z0), k = j * (nx + 1) + i;
    pos.set([x, heightAt(x, z), z], k * 3);
    sea[k] = isSea(x, z) ? 1 : 0;
  }
  const idx = [];
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    // A triangle touching the sea is left out, so the land stops at the quay edge on a grid line; so is one whose
    // middle is over the sea (at the beach's corner a triangle reached past the sea wall over the harbor water).
    const mid = (u, v, w) => isSea((pos[u * 3] + pos[v * 3] + pos[w * 3]) / 3, (pos[u * 3 + 2] + pos[v * 3 + 2] + pos[w * 3 + 2]) / 3);
    if (!(sea[a] || sea[b] || sea[c] || mid(a, c, b))) idx.push(a, c, b);
    if (!(sea[b] || sea[c] || sea[d] || mid(b, c, d))) idx.push(b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();

  // --- blend maps ---
  const W = p.w, H = p.h, A = new Uint8Array(W * H * 4), B = new Uint8Array(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    A[i * 4] = p.data.wet[i]; A[i * 4 + 1] = p.data.dirt[i]; A[i * 4 + 2] = p.data.cobbles[i]; A[i * 4 + 3] = p.data.paving[i];
    B[i * 4] = p.data.beach[i]; B[i * 4 + 1] = p.data.shade[i]; B[i * 4 + 3] = 255;
  }
  const dt = (data) => { const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
  const blendA = dt(A), blendB = dt(B);

  const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const uniforms = {
    tBlendA: { value: blendA }, tBlendB: { value: blendB }, tNoise: { value: noiseTexture() },
    tGrass: { value: texture('grass_dry.jpg') }, tWet: { value: texture('grass_wet.jpg') }, tDirt: { value: texture('dirt_road.jpg') },
    tCobbles: { value: texture('cobbles.jpg') }, tPaving: { value: texture('paving_check.jpg') }, tBeach: { value: texture('beach_shingle.jpg') },
    uOrigin: { value: new THREE.Vector2(p.x0, p.z0) }, uSize: { value: new THREE.Vector2(p.x1 - p.x0, p.z1 - p.z0) },
  };
  if (shore) { Object.assign(uniforms, shore.uniforms); mat.userData.shore = shore.uniforms; }
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = VERT_DECL + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGPos = position;');
    sh.fragmentShader = FRAG_DECL + (shore ? shore.glsl : '') + sh.fragmentShader.replace('#include <map_fragment>', FRAG_MIX);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'ground';
  mesh.renderOrder = 10;   // after the buildings, people and props on it, so ground hidden behind them isn't shaded (D-048)
  mesh.receiveShadow = true;

  // --- small details near the player (high detail only) ---
  const scatter = makeScatter(p, heightAt, isSea);
  const setDetail = (level) => {
    const high = level !== 'low';
    mat.defines = { ...(high ? { GROUND_HIGH: 1 } : {}), ...(shore ? { GROUND_SHORE: 1 } : {}) };
    mat.needsUpdate = true;
    scatter.group.visible = high;
  };
  setDetail(detail);
  const dispose = () => { geo.dispose(); mat.dispose(); blendA.dispose(); blendB.dispose(); scatter.dispose(); };
  return { mesh, scatter, setDetail, heightAt, dispose };
}

/** A grass tuft: seven thin blades fanned out, darker at the root, each with both faces lit from above. 14 triangles. */
function tuftGeometry() {
  const pos = [], col = [], root = new THREE.Color(0x6e6640).convertSRGBToLinear(), tip = new THREE.Color(0xcdbd86).convertSRGBToLinear();
  for (let b = 0; b < 7; b++) {
    const a = b / 7 * Math.PI * 2 + 0.3, lean = 0.1 + (b % 3) * 0.06, h = 0.17 + (b % 4) * 0.045, w = 0.03;
    const cx = Math.cos(a), cz = Math.sin(a), px = -cz * w, pz = cx * w;
    pos.push(px, 0, pz, -px, 0, -pz, cx * lean, h, cz * lean, -px, 0, -pz, px, 0, pz, cx * lean, h, cz * lean);   // both faces
    for (let k = 0; k < 2; k++) col.push(...root.toArray(), ...root.toArray(), ...tip.toArray());
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals();
  // Blades lit as if facing up, so both sides look the same and they don't flicker dark.
  const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, 0, 1, 0);
  return g;
}

function makeScatter(p, heightAt, isSea) {
  const group = new THREE.Group();
  group.name = 'ground details'; group.userData.soft = true;     // grass tufts and pebbles: you walk through or over them (src/solidcheck.js)
  const rnd = p.rand(4242);
  // Candidates on a jittered 0.7 m grid, by what the ground is at each point; binned in 8 m cells for quick lookup.
  const tufts = [], pebbles = [];
  for (let z = p.z0 + 0.35; z < p.z1; z += 0.7) for (let x = p.x0 + 0.35; x < p.x1; x += 0.7) {
    const jx = x + (rnd() - 0.5) * 0.6, jz = z + (rnd() - 0.5) * 0.6, r = rnd();
    if (isSea(jx, jz) || p.sample('block', jx, jz) > 0.1) continue;
    const wet = p.sample('wet', jx, jz), dirt = p.sample('dirt', jx, jz), cob = p.sample('cobbles', jx, jz), pav = p.sample('paving', jx, jz), beach = p.sample('beach', jx, jz);
    const grass = Math.max(0, 1 - wet - dirt - cob - pav - beach);
    const y = heightAt(jx, jz), rot = rnd() * 6.28, s = 0.8 + rnd() * 0.7;
    if (grass > 0.55 && r < grass * 0.55) tufts.push([jx, y, jz, rot, s, 0]);
    else if (wet > 0.4 && r < wet * 0.6) tufts.push([jx, y, jz, rot, s * 1.25, 1]);
    else if (r < 0.07 && ((pav > 0.5 && grass < 0.2) || (cob > 0.3 && cob < 0.85))) tufts.push([jx, y, jz, rot, s * 0.6, 2]);   // weeds in the cracks
    if (rnd() < dirt * 0.18 + beach * 0.5 + grass * 0.02) pebbles.push([jx, y, jz, rnd() * 6.28, 0.5 + rnd() * 1.1, rnd()]);
  }
  const TUFTS = 2600, PEBBLES = 900;
  const tuftMesh = new THREE.InstancedMesh(tuftGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true }), TUFTS);
  const pg = new THREE.IcosahedronGeometry(0.09, 0); pg.scale(1, 0.5, 0.8);
  const pebbleMesh = new THREE.InstancedMesh(pg, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true }), PEBBLES);
  for (const m of [tuftMesh, pebbleMesh]) { m.frustumCulled = false; m.count = 0; group.add(m); }
  tuftMesh.setColorAt(0, new THREE.Color()); pebbleMesh.setColorAt(0, new THREE.Color());   // makes the colour buffers
  const tint = [new THREE.Color(1, 1, 1), new THREE.Color(0.72, 0.86, 0.62), new THREE.Color(0.62, 0.9, 0.5)];
  const _c = new THREE.Color(), grey = (v) => _c.setRGB(0.42 + v * 0.3, 0.42 + v * 0.3, 0.44 + v * 0.3);
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);

  // Each 8 m cell keeps its details ready to copy: positions (for the distance test), matrices and colours. Refilling
  // as the player walks is then just copying numbers (it used to build every matrix again: a few ms on the Chromebook).
  const CELL = 8, cellKey = (bx, bz) => (bx + 512) * 1024 + (bz + 512);
  const bin = (list, colorOf) => {
    const lists = new Map();
    for (const c of list) { const k = cellKey(Math.floor(c[0] / CELL), Math.floor(c[2] / CELL)); if (!lists.has(k)) lists.set(k, []); lists.get(k).push(c); }
    const cells = new Map();
    for (const [k, l] of lists) {
      const xz = new Float32Array(l.length * 2), mats = new Float32Array(l.length * 16), cols = new Float32Array(l.length * 3);
      l.forEach((c, i) => {
        xz[i * 2] = c[0]; xz[i * 2 + 1] = c[2];
        _q.setFromAxisAngle(UP, c[3]); _s.setScalar(c[4]);
        _m.compose(_v.set(c[0], c[1], c[2]), _q, _s).toArray(mats, i * 16);
        colorOf(c).toArray(cols, i * 3);
      });
      cells.set(k, { n: l.length, xz, mats, cols });
    }
    return cells;
  };
  const tuftCells = bin(tufts, (c) => tint[c[5]]), pebbleCells = bin(pebbles, (c) => grey(c[5]));

  let lastX = 1e9, lastZ = 1e9;
  const RADIUS = 26;
  const fill = (mesh, cells, max, x, z) => {
    const M = mesh.instanceMatrix.array, C = mesh.instanceColor.array;
    let n = 0;
    for (let bz = Math.floor((z - RADIUS) / CELL); bz <= Math.floor((z + RADIUS) / CELL) && n < max; bz++) {
      for (let bx = Math.floor((x - RADIUS) / CELL); bx <= Math.floor((x + RADIUS) / CELL) && n < max; bx++) {
        const cell = cells.get(cellKey(bx, bz));
        if (!cell) continue;
        for (let i = 0; i < cell.n && n < max; i++) {
          const dx = cell.xz[i * 2] - x, dz = cell.xz[i * 2 + 1] - z;
          if (dx * dx + dz * dz > RADIUS * RADIUS) continue;
          M.set(cell.mats.subarray(i * 16, i * 16 + 16), n * 16);
          C[n * 3] = cell.cols[i * 3]; C[n * 3 + 1] = cell.cols[i * 3 + 1]; C[n * 3 + 2] = cell.cols[i * 3 + 2];
          n++;
        }
      }
    }
    mesh.count = n;
    // upload only the part in use
    for (const [attr, size] of [[mesh.instanceMatrix, 16], [mesh.instanceColor, 3]]) {
      attr.clearUpdateRanges(); attr.addUpdateRange(0, Math.max(1, n) * size); attr.needsUpdate = true;
    }
  };
  /** Refills the details around the player when they have moved a few metres. */
  const update = (x, z) => {
    if (!group.visible || (x - lastX) ** 2 + (z - lastZ) ** 2 < 9) return;
    lastX = x; lastZ = z;
    fill(tuftMesh, tuftCells, TUFTS, x, z);
    fill(pebbleMesh, pebbleCells, PEBBLES, x, z);
  };
  const dispose = () => { for (const m of [tuftMesh, pebbleMesh]) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } };
  return { group, update, dispose, counts: { tufts: tufts.length, pebbles: pebbles.length } };
}

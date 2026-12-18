// Townsfolk variety (Matt, Dec 15: "different hair, beard styles and other customizations ... so it looks like we
// have several unique NPCs but in reality we are reusing what we have"): hair and beard colours, and a kit of
// add-ons built in code that go on any head or outfit. Used by makePerson() in assets.js through a person's look.
import * as THREE from 'three';
import { texture } from './models/kit.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Hair (and beard, and eyebrow) colours. null in a look keeps the head's own. */
export const HAIR_COLOURS = {
  black: 0x2b2420, darkbrown: 0x4a3324, brown: 0x6e4a2e, auburn: 0x7c3a20, blond: 0xb39560, grey: 0x8c8984, white: 0xcfcbc2,
};
/** Colours for cloth add-ons (caps, headscarves, scarves, bags): the town's faded palette. */
export const CLOTH_COLOURS = {
  sage: 0x8fa58a, cream: 0xd8ccb0, rust: 0x9a5a3c, navy: 0x3f4a5c, olive: 0x6d6a45, brick: 0x8a4438, grey: 0x7d7d78, mustard: 0xb8963e,
};
export const ADDONS = ['cap', 'headscarf', 'glasses', 'eyepatch', 'scarf', 'pack'];

// ---- hair: which parts of a head's picture are hair, found once per head when it loads ----
/**
 * Works out a head's hair mask from its own picture: skin is sampled off the cheeks and nose, hair off the crown, and
 * every part of the head above the neck that is nearer the hair than the skin counts as hair (sideburns and eyebrows
 * too, but not a beard). The eyes and the lower face are never dyed. Only for heads whose crown is hair (not bald,
 * not hatted).
 * Returns { map: a one-channel texture, mean: the hair's average brightness } or null (no picture to read).
 */
export function hairMask(geometry, map, m) {
  const img = map?.image; if (!img || typeof OffscreenCanvas === 'undefined') return null;
  const W = Math.min(img.width, 1024), H = Math.round(W * img.height / img.width);
  const cv = new OffscreenCanvas(W, H), cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0, W, H);
  const px = cx.getImageData(0, 0, W, H).data;
  const pos = geometry.attributes.position, uv = geometry.attributes.uv, nrm = geometry.attributes.normal;
  const index = geometry.index ? geometry.index.array : Array.from({ length: pos.count }, (_, i) => i);
  // Heights by the head's own marks (assets.js HEAD_MARKS): v is 0 at the chin and 1 at the eye line.
  geometry.computeBoundingBox();
  const crown = geometry.boundingBox.max.y, v = (i) => (pos.getY(i) - m.chin) / (m.eye - m.chin);
  const at = (i) => { const x = Math.min(W - 1, Math.max(0, Math.floor(uv.getX(i) * W))), y = Math.min(H - 1, Math.max(0, Math.floor(uv.getY(i) * H))); return (y * W + x) * 4; };
  // Two samples from the head itself: skin under the cheeks and nose, hair on the crown (back half, top of the head).
  const sample = (test) => {
    let r = 0, g = 0, b = 0, c = 0;
    for (let i = 0; i < pos.count; i++) if (test(i)) { const k = at(i); r += px[k]; g += px[k + 1]; b += px[k + 2]; c++; }
    return c ? [r / c, g / c, b / c] : null;
  };
  const skin = sample((i) => v(i) > 0.35 && v(i) < 0.9 && Math.abs(pos.getX(i)) < 0.05 && nrm.getZ(i) > 0.5);
  const hair = sample((i) => pos.getY(i) > crown - 0.04 && nrm.getZ(i) < 0.2);
  if (!skin || !hair) return null;
  const feat = (r, g, b) => { const sum = r + g + b + 1; return [r / sum, g / sum, Math.log((0.299 * r + 0.587 * g + 0.114 * b + 4) / 255)]; };
  const fs = feat(...skin), fh = feat(...hair);
  const dist = (f, m) => Math.hypot((f[0] - m[0]) / 0.025, (f[1] - m[1]) / 0.025, (f[2] - m[2]) / 0.45);
  // Where the head is, and what kind of ground each part of its picture is (D-090). Drawn triangle by triangle:
  //   255  hair's own ground (the scalp, the brow, the sides and back): hair unless it is plainly skin
  //   128  the front of the face up to under the brows, and the neck: skin unless it is plainly hair (a beard)
  //     0  never dyed: the eyes, and the lower face with its beard
  // (Until D-090 the whole front of the face up to the top of the forehead was left out, so a fringe and the hair
  // at the temples kept their own colour beside a dyed crown.)
  const region = new OffscreenCanvas(W, H), rc = region.getContext('2d', { willReadFrequently: true });
  const tri = (a, b, c, fill) => { rc.fillStyle = rc.strokeStyle = fill; rc.lineWidth = 1.5; rc.beginPath(); rc.moveTo(uv.getX(a) * W, uv.getY(a) * H); rc.lineTo(uv.getX(b) * W, uv.getY(b) * H); rc.lineTo(uv.getX(c) * W, uv.getY(c) * H); rc.closePath(); rc.fill(); rc.stroke(); };
  const Y = (i) => pos.getY(i), X = (i) => Math.abs(pos.getX(i)), front = (i) => nrm.getZ(i) > 0.25;
  const span = m.eye - m.nose;
  // (and the neck, all the way round, from just above the level of the chin down: the shadow under a jaw is not hair)
  const face = (i) => v(i) < 0.2 || (front(i) && v(i) < 1.15 && X(i) < m.eyeX * 1.9);
  // (The eyes; and the whole of the lower face, from just over the end of the nose down and from the ears forward:
  // the nostrils and the mouth, and a beard. A beard dyed in patches, with the moustache left grey in the middle
  // of it, looked worse than a beard of its own colour under dyed hair.)
  const never = (i) => (front(i) && Y(i) > m.eye - span * 0.42 && Y(i) < m.eye + span * 0.3 && X(i) < m.eyeX * 1.75)
    || (pos.getZ(i) > -0.02 && Y(i) < m.nose + span * 0.1 && X(i) < m.eyeX * 2.6);
  const tris = [];
  for (let t = 0; t < index.length; t += 3) { const a = index[t], b = index[t + 1], c = index[t + 2]; if (Math.min(v(a), v(b), v(c)) > -0.3) tris.push([a, b, c]); }
  for (const [a, b, c] of tris) tri(a, b, c, '#fff');
  for (const [a, b, c] of tris) if (face(a) || face(b) || face(c)) tri(a, b, c, '#808080');
  for (const [a, b, c] of tris) if (never(a) || never(b) || never(c)) tri(a, b, c, '#000');
  const reg = rc.getImageData(0, 0, W, H).data;
  const N = W * H, raw = new Uint8Array(N), cover = new Uint8Array(N);
  for (let p = 0, k = 0; p < N; p++, k += 4) {
    if (reg[k + 3] < 8) continue;                                      // no part of the head is drawn from here
    cover[p] = 1;
    const kind = reg[k]; if (kind < 60) continue;
    const f = feat(px[k], px[k + 1], px[k + 2]);
    if (dist(f, fh) < dist(f, fs) * (kind > 200 ? 1.15 : 0.55)) raw[p] = 1;
  }
  // Sums over a square of 2r+1 round every pixel, in two passes of running sums (the same work whatever r is).
  const box = (src, r) => {
    const tmp = new Uint16Array(N), out = new Uint16Array(N);
    for (let y = 0; y < H; y++) { let s = 0; const o = y * W; for (let x = 0; x <= Math.min(r, W - 1); x++) s += src[o + x];
      for (let x = 0; x < W; x++) { tmp[o + x] = s; if (x + r + 1 < W) s += src[o + x + r + 1]; if (x - r >= 0) s -= src[o + x - r]; } }
    for (let x = 0; x < W; x++) { let s = 0; for (let y = 0; y <= Math.min(r, H - 1); y++) s += tmp[y * W + x];
      for (let y = 0; y < H; y++) { out[y * W + x] = s; if (y + r + 1 < H) s += tmp[(y + r + 1) * W + x]; if (y - r >= 0) s -= tmp[(y - r) * W + x]; } }
    return out;
  };
  // Closed up: a gap in the hair narrower than 2 x r1 is hair too (the shine on a curl, a parting), but never
  // the eyes, nostrils or mouth, and nothing outside the head.
  const r1 = Math.max(2, Math.round(W / 200)), R = Math.max(1, Math.round(W / 400));
  const grown = box(raw, r1), wide = new Uint8Array(N);
  for (let p = 0; p < N; p++) wide[p] = grown[p] > 0 ? 1 : 0;
  const ones = new Uint8Array(N).fill(1), full1 = box(ones, r1), shrunk = box(wide, r1), closed = new Uint8Array(N);
  for (let p = 0; p < N; p++) closed[p] = (raw[p] || (shrunk[p] >= full1[p] && cover[p] && reg[p * 4] >= 60)) ? 1 : 0;
  // Tidy: a pixel stays hair only if most of its neighbourhood is (no freckles of dye on the face), softened edges.
  const sum = box(closed, R), fullR = box(ones, R);
  const mask = new Uint8Array(N);
  let lumSum = 0, n = 0;
  for (let p = 0; p < N; p++) {
    if (!cover[p]) continue;
    const val = 255 * sum[p] / fullR[p];
    mask[p] = val > 170 ? 255 : val > 85 ? Math.round((val - 85) * 3) : 0;
    if (mask[p] > 200) { const k = p * 4; lumSum += 0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2]; n++; }
  }
  // Past the edge of what is drawn: the hair carries on for a few pixels, so the line where two parts of the
  // picture meet on the head (down the side, over the crown) is dyed like the hair on either side of it. (It was
  // a thin line of the hair's own colour: the picture is read between pixels, and outside there was no dye.)
  { const hard = new Uint8Array(N); for (let p = 0; p < N; p++) hard[p] = mask[p] > 128 ? 1 : 0;
    const near = box(hard, 4); for (let p = 0; p < N; p++) if (!cover[p] && near[p] > 0) mask[p] = 255; }
  if (n < 50) return null;
  const tex = new THREE.DataTexture(mask, W, H, THREE.RedFormat);
  tex.flipY = false; tex.magFilter = tex.minFilter = THREE.LinearFilter; tex.needsUpdate = true;
  // brightness in linear terms, to match the shader (the picture is sRGB)
  const mean = Math.pow(lumSum / n / 255, 2.2);
  return { map: tex, mean };
}

const hairMaterials = new Map();
/**
 * A head material with its hair recoloured: the hair's own light and shade kept, its colour replaced.
 * Shared between everyone with the same head, skin tint and hair colour.
 */
export function hairMaterial(key, base, mask, colour) {
  if (!mask || colour == null) return base;
  const k = key + '|' + colour;
  if (hairMaterials.has(k)) return hairMaterials.get(k);
  const m = base.clone();
  const target = new THREE.Color(HAIR_COLOURS[colour] ?? colour);
  m.onBeforeCompile = (sh) => {
    sh.uniforms.hairMask = { value: mask.map };
    sh.uniforms.hairColour = { value: target };
    sh.uniforms.hairMean = { value: Math.max(mask.mean, 0.02) };
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D hairMask; uniform vec3 hairColour; uniform float hairMean;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        {
          float hm = texture2D(hairMask, vMapUv).r;
          float lum = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
          vec3 dyed = hairColour * clamp(pow(max(lum / hairMean, 0.001), 0.55), 0.45, 1.5);     // the hair's own light and shade, softened
          diffuseColor.rgb = mix(diffuseColor.rgb, dyed, hm * 0.9);
        }`);
  };
  m.customProgramCacheKey = () => 'hair';
  hairMaterials.set(k, m);
  return m;
}

// ---- add-ons ----
// Dec 16 (Matt: "no accessories bleeding into one another ... accessories actually fit on the body", D-064): every
// add-on is now built from measurements of the head and body it goes on (assets.js headFit and bodyFit) instead of
// from where things sit on an average head. A cap's rim follows the head's own outline above the brow and its crown
// covers whatever hair is under it; glasses sit on the bridge of the nose at the eye line, their arms running to
// the ears; an eyepatch lies on the eye socket with its strap round the head; a scarf is wound between the collar
// and the chin, and left off where there is no room; a pack rests on the back with straps over the shoulders.
const clothMats = new Map();
function cloth(colour) {
  if (!clothMats.has(colour)) {
    const m = new THREE.MeshLambertMaterial({ map: texture('cloth.jpg') });
    m.color.set(CLOTH_COLOURS[colour] ?? colour);
    clothMats.set(colour, m);
  }
  return clothMats.get(colour);
}
// Shapes are shared by everyone (made once, sized with scale): people come and go with places, and a shape made
// per person would stay on the graphics card after they leave.
const shapes = new Map();
const shape = (key, make) => shapes.get(key) || shapes.set(key, make()).get(key);
// A cap's crown: a soft dome that swells a little over its rim and flattens on top (radius 1 at the rim, 1 high).
const DOME = () => shape('dome', () => new THREE.LatheGeometry([[1, 0], [1.035, 0.14], [1.02, 0.34], [0.93, 0.56], [0.76, 0.76], [0.5, 0.91], [0.24, 0.98], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 20));
// A headscarf: fuller and rounder, hugging the head.
const WRAP = () => shape('wrap', () => new THREE.LatheGeometry([[1, 0], [1.01, 0.2], [0.96, 0.45], [0.82, 0.68], [0.58, 0.86], [0.3, 0.96], [0, 1]].map(([r, y]) => new THREE.Vector2(r, y)), 20));
const BAND = () => shape('band', () => new THREE.CylinderGeometry(1, 1, 1, 20, 1, true));
const PEAK = () => shape('peak', () => new THREE.CylinderGeometry(1, 1, 0.008, 16, 1, false, -Math.PI / 2.4, Math.PI / 1.2));
const BALL = () => shape('ball', () => new THREE.SphereGeometry(1, 8, 6));
const CUBE = () => shape('cube', () => new THREE.BoxGeometry(1, 1, 1));
const ROLL = () => shape('roll', () => new THREE.CylinderGeometry(1, 1, 1, 10));
const RING = () => shape('ring', () => new THREE.TorusGeometry(1, 0.17, 6, 22));
const RIM = () => shape('rim', () => new THREE.TorusGeometry(1, 0.11, 5, 18));
const DISC = () => shape('disc', () => new THREE.CircleGeometry(1, 14));
const STRAP = () => shape('strap', () => new THREE.TorusGeometry(1, 0.028, 5, 28));
// The front half only (temple to temple across the brow), for under a cap or headscarf, which hides the rest.
const STRAPFRONT = () => shape('strapfront', () => new THREE.TorusGeometry(1, 0.028, 5, 14, Math.PI));
/** Makes every shared shape up front, so the count of shapes on the graphics card doesn't creep up as new kinds of
 *  add-on first appear (the leak check in tools/smoke-test.mjs counts them). */
export function makeAddonShapes() { return [DOME, WRAP, BAND, PEAK, BALL, CUBE, ROLL, RING, RIM, DISC, STRAP, STRAPFRONT].map((f) => f()); }
const sized = (geo, mat, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); return m; };
const wire = new THREE.MeshLambertMaterial({ color: 0x2e2b28 });
const lens = new THREE.MeshLambertMaterial({ color: 0x9fb2b0, transparent: true, opacity: 0.32, depthWrite: false });
const strap = new THREE.MeshLambertMaterial({ color: 0x1f1c1a, side: THREE.DoubleSide });
const leather = new THREE.MeshLambertMaterial({ color: 0x4a3626 });
const Zc = new THREE.Vector3(0, 0, 1);
/** A thin bar from a to b (a strap, an arm of a pair of glasses). */
function bar(mat, a, b, w, t) {
  const m = sized(CUBE(), mat, w, t, a.distanceTo(b));
  m.position.copy(a).add(b).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(Zc, b.clone().sub(a).normalize());
  return m;
}
const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const ADDON_SIZES = { capPad: 0.006, scarfPad: 0.007, lens: 0.019 };

/**
 * Builds one add-on for the person it goes on.
 * fit: { head (assets.js headFit, Head bone space), body (assets.js bodyFit), chest ([x, y, z] size of the chest for
 * this build), turns (how many turns of scarf fit between this collar and this chin) }.
 * Returns { object, bone } (the object to add to that bone of the person), or null where it would not fit.
 */
export function makeAddon(kind, colour, fit) {
  const a = buildAddon(kind, colour, fit);
  if (a) a.object = fuse(a.object);
  return a;
}

/** One mesh per material instead of one per part. A pack is twenty parts (body, lid, pockets, bedroll, straps): as
 *  twenty meshes it was twenty draws for every person wearing one, and the town went over its 300 draws. */
function fuse(g) {
  const byMat = new Map();
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), m = new THREE.Matrix4();
  g.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld));
    for (const k of Object.keys(geo.attributes)) if (!['position', 'normal', 'uv'].includes(k)) geo.deleteAttribute(k);
    if (!byMat.has(o.material)) byMat.set(o.material, []);
    byMat.get(o.material).push(geo.index ? geo.toNonIndexed() : geo);
  });
  const out = new THREE.Group(); out.name = g.name;
  out.position.copy(g.position); out.quaternion.copy(g.quaternion); out.scale.copy(g.scale);
  for (const [mat, geos] of byMat) { const mesh = new THREE.Mesh(mergeGeometries(geos, false), mat); mesh.userData.own = true; out.add(mesh); }
  return out;
}

function buildAddon(kind, colour, fit) {
  const g = new THREE.Group(); g.name = 'addon_' + kind;
  const H = fit.head, B = fit.body;
  if (kind === 'cap' || kind === 'headscarf') {
    // Sits on the head's own outline above a rim line: at mid-forehead for a cap, at the hairline and well down the
    // back of the head for a scarf. The group's "up" is the rim's own (tilted back), so parts are placed flat on it.
    const cap = kind === 'cap', f = cap ? H.cap : H.scarf, pad = cap ? ADDON_SIZES.capPad : ADDON_SIZES.scarfPad;
    const rx = f.ru + pad, rz = f.rw + pad, mat = cloth(colour);
    g.position.copy(f.centre); g.rotation.x = -f.tilt;
    g.add(sized(cap ? DOME() : WRAP(), mat, rx, f.h + pad, rz));
    const band = sized(BAND(), mat, rx + 0.0015, cap ? 0.024 : 0.016, rz + 0.0015); band.position.y = cap ? 0.008 : 0.005; g.add(band);
    if (cap) {                                          // a short stiff peak over the brow
      const peak = sized(PEAK(), mat, rx * 0.86, 1, 0.078); peak.position.set(0, -0.001, rz - 0.035); peak.rotation.x = 0.16; g.add(peak);
    } else {                                            // tied at the nape: a knot and two short ends
      const knot = sized(BALL(), mat, 0.026, 0.017, 0.016); knot.position.set(0, 0.004, -rz - 0.006); g.add(knot);
      for (const sd of [-1, 1]) {
        const end = sized(CUBE(), mat, 0.022, 0.05, 0.006); end.position.set(sd * 0.014, -0.022, -rz - 0.004); end.rotation.set(-f.tilt + 0.25, 0, sd * 0.3); g.add(end);
      }
    }
    return { object: g, bone: 'Head' };
  }
  if (kind === 'glasses') {                             // round wire glasses on the bridge of the nose, arms to the ears
    const r = Math.min(ADDON_SIZES.lens, H.eyeX - 0.006), z = Math.max(H.eyeZ + 0.007, H.bridgeZ + 0.003);
    for (const sd of [-1, 1]) {
      const c = V(sd * H.eyeX, H.eyeY, z);
      const rim = sized(RIM(), wire, r, r, r); rim.position.copy(c);
      const glass = sized(DISC(), lens, r, r, 1); glass.position.copy(c);
      g.add(rim, glass, bar(wire, V(sd * (H.eyeX + r), H.eyeY + 0.003, z), V(sd * H.templeX, H.earY, H.earZ), 0.003, 0.003));
    }
    g.add(bar(wire, V(-(H.eyeX - r), H.eyeY + 0.004, z), V(H.eyeX - r, H.eyeY + 0.004, z), 0.003, 0.003));
    return { object: g, bone: 'Head' };
  }
  if (kind === 'eyepatch') {                            // over the left eye, lying on the socket, its strap round the head
    const patch = sized(DISC(), strap, 0.022, 0.025, 1); patch.position.set(H.eyeX, H.eyeY + 0.003, H.eyeZ + 0.002); patch.rotation.y = 0.42;
    const s = H.strap, ring = sized(fit.hatted ? STRAPFRONT() : STRAP(), strap, s.ru + 0.003, s.rz + 0.003, 0.11); ring.rotation.x = Math.PI / 2;
    const tilt = new THREE.Group(); tilt.position.copy(s.centre); tilt.rotation.z = -s.roll; tilt.add(ring);
    g.add(patch, tilt);
    return { object: g, bone: 'Head' };
  }
  if (kind === 'scarf') {                               // a knitted scarf wound round the neck, between collar and chin
    if (!fit.turns) return null;
    const mat = cloth(colour), R = H.neckR + 0.016;
    const top = H.chinY - 0.004 - 0.018, low = fit.turns > 1 ? top - 0.026 : top;          // each turn is 3.6 cm tall
    const at = (y) => V(H.neckC.x, y, H.neckC.z + 0.004).add(B.headAt);                    // Head-bone heights, in the neck bone's space
    for (let k = 0; k < fit.turns; k++) {
      const m = sized(RING(), mat, R * (k ? 0.97 : 1.04), R * (k ? 0.93 : 1), 0.105);
      m.rotation.x = Math.PI / 2 - 0.1; m.position.copy(at(low + k * 0.026)); g.add(m);
    }
    const knot = sized(BALL(), mat, 0.022, 0.018, 0.014); knot.position.copy(at(low)).add(V(0.028, 0, R * 1.02)); g.add(knot);
    return { object: g, bone: 'neck_01' };
  }
  if (kind === 'pack') {                                // a canvas rucksack on the back, straps over the shoulders
    const P = B.pack, c = fit.chest || [1, 1, 1], mat = cloth(colour);
    const w = 0.25, h = P.top - P.bottom, d = 0.115, back = P.backZ * c[2] + 0.004, mid = (P.top + P.bottom) / 2;
    const body = sized(CUBE(), mat, w, h, d); body.position.set(0, mid, back - d / 2);
    const lid = sized(CUBE(), mat, w + 0.012, 0.085, d + 0.012); lid.position.set(0, P.top - 0.035, back - d / 2 - 0.002); lid.rotation.x = -0.06;
    const pocket = sized(CUBE(), mat, w * 0.62, h * 0.36, 0.035); pocket.position.set(0, P.bottom + h * 0.24, back - d - 0.012);
    const roll = sized(ROLL(), cloth('cream'), 0.042, w + 0.04, 0.042); roll.rotation.z = Math.PI / 2; roll.position.set(0, P.top + 0.035, back - d / 2);
    g.add(body, lid, pocket, roll);
    for (const sd of [-1, 1]) {
      g.add(bar(leather, V(sd * 0.07, P.top - 0.02, back - d - 0.008), V(sd * 0.07, P.top - 0.1, back - d - 0.008), 0.016, 0.004));   // the lid's buckle straps
      const sideP = sized(CUBE(), mat, 0.03, h * 0.3, d * 0.6); sideP.position.set(sd * (w / 2 + 0.012), P.bottom + h * 0.22, back - d / 2); g.add(sideP);
      // The shoulder strap: up from the pack, over the shoulder, down the chest to the armpit and back under the arm.
      const x = sd * P.x * c[0], lift = 0.006;
      const line = [
        V(x, P.top - 0.03, back - 0.004),
        V(x, P.shoulderTop - 0.03, Math.min(P.shoulderBack * c[2] - lift, back + 0.02)),
        V(x, P.shoulderTop + lift, (P.shoulderBack + P.shoulderFront) / 2 * c[2]),
        V(x, P.shoulderTop - 0.03, P.shoulderFront * c[2] + lift),
        V(x * 1.06, 0.03, P.chestFront * c[2] + lift),
        V(x * 1.45, -0.06, P.chestFront * c[2] * 0.35),
        V(x * 1.2, P.bottom + 0.05, back + 0.01),
      ];
      for (let i = 0; i + 1 < line.length; i++) g.add(bar(leather, line[i], line[i + 1], 0.034, 0.006));
    }
    return { object: g, bone: 'spine_03' };
  }
  return null;
}

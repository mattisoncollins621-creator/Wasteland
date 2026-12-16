// Townsfolk variety (Matt, Dec 15: "different hair, beard styles and other customizations ... so it looks like we
// have several unique NPCs but in reality we are reusing what we have"): hair and beard colours, and a kit of
// add-ons built in code that go on any head or outfit. Used by makePerson() in assets.js through a person's look.
import * as THREE from 'three';
import { texture } from './models/kit.js';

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
const FRAME_BOTTOM = -0.021, FRAME_HEIGHT = 0.289;          // the head frame every head is fitted to (assets.js)
/**
 * Works out a head's hair mask from its own picture: skin is sampled off the cheeks and nose, hair off the crown, and
 * every part of the head above the neck that is nearer the hair than the skin counts as hair (beards and eyebrows
 * too). The eyes, nose and mouth are never dyed. Only for heads whose crown is hair (not bald, not hatted).
 * Returns { map: a one-channel texture, mean: the hair's average brightness } or null (no picture to read).
 */
export function hairMask(geometry, map) {
  const img = map?.image; if (!img || typeof OffscreenCanvas === 'undefined') return null;
  const W = Math.min(img.width, 1024), H = Math.round(W * img.height / img.width);
  const cv = new OffscreenCanvas(W, H), cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(img, 0, 0, W, H);
  const px = cx.getImageData(0, 0, W, H).data;
  const pos = geometry.attributes.position, uv = geometry.attributes.uv, nrm = geometry.attributes.normal;
  const index = geometry.index ? geometry.index.array : Array.from({ length: pos.count }, (_, i) => i);
  const h = (i) => (pos.getY(i) - FRAME_BOTTOM) / FRAME_HEIGHT;
  const at = (i) => { const x = Math.min(W - 1, Math.max(0, Math.floor(uv.getX(i) * W))), y = Math.min(H - 1, Math.max(0, Math.floor(uv.getY(i) * H))); return (y * W + x) * 4; };
  // Two samples from the head itself: skin under the cheeks and nose, hair on the crown (back half, top of the head).
  const sample = (test) => {
    let r = 0, g = 0, b = 0, c = 0;
    for (let i = 0; i < pos.count; i++) if (test(i)) { const k = at(i); r += px[k]; g += px[k + 1]; b += px[k + 2]; c++; }
    return c ? [r / c, g / c, b / c] : null;
  };
  const skin = sample((i) => h(i) > 0.36 && h(i) < 0.5 && Math.abs(pos.getX(i)) < 0.05 && nrm.getZ(i) > 0.5);
  const hair = sample((i) => h(i) > 0.8 && nrm.getZ(i) < 0.2);
  if (!skin || !hair) return null;
  const feat = (r, g, b) => { const sum = r + g + b + 1; return [r / sum, g / sum, Math.log((0.299 * r + 0.587 * g + 0.114 * b + 4) / 255)]; };
  const fs = feat(...skin), fh = feat(...hair);
  const dist = (f, m) => Math.hypot((f[0] - m[0]) / 0.025, (f[1] - m[1]) / 0.025, (f[2] - m[2]) / 0.45);
  // where the head is: triangles above the neck; the eyes, nose and mouth (front of the face) left out
  const region = new OffscreenCanvas(W, H), rc = region.getContext('2d', { willReadFrequently: true });
  const tri = (a, b, c, fill) => { rc.fillStyle = fill; rc.beginPath(); rc.moveTo(uv.getX(a) * W, uv.getY(a) * H); rc.lineTo(uv.getX(b) * W, uv.getY(b) * H); rc.lineTo(uv.getX(c) * W, uv.getY(c) * H); rc.closePath(); rc.fill(); };
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    if (Math.min(h(a), h(b), h(c)) > 0.1) tri(a, b, c, '#fff');
  }
  for (let t = 0; t < index.length; t += 3) {
    const [a, b, c] = [index[t], index[t + 1], index[t + 2]];
    const face = [a, b, c].some((i) => h(i) > 0.26 && h(i) < 0.74 && Math.abs(pos.getX(i)) < 0.07 && nrm.getZ(i) > 0.25);
    if (face) tri(a, b, c, '#000');
  }
  const reg = rc.getImageData(0, 0, W, H).data;
  const raw = new Uint8Array(W * H);
  for (let p = 0, k = 0; p < W * H; p++, k += 4) {
    if (reg[k] < 128) continue;
    const f = feat(px[k], px[k + 1], px[k + 2]);
    if (dist(f, fh) < dist(f, fs)) raw[p] = 255;                       // nearer the hair than the skin
  }
  // tidy: a pixel stays hair only if most of its neighbourhood is (no freckles of dye on the face), softened edges
  const mask = new Uint8Array(W * H), R = Math.max(1, Math.round(W / 400));
  let lumSum = 0, n = 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let s = 0, c = 0;
    for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) { const yy = y + dy, xx = x + dx; if (yy >= 0 && yy < H && xx >= 0 && xx < W) { s += raw[yy * W + xx]; c++; } }
    const v = s / c; const p = y * W + x;
    mask[p] = v > 170 ? 255 : v > 85 ? Math.round((v - 85) * 3) : 0;
    if (mask[p] > 200) { const k = p * 4; lumSum += 0.299 * px[k] + 0.587 * px[k + 1] + 0.114 * px[k + 2]; n++; }
  }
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
          vec3 dyed = hairColour * clamp(lum / hairMean, 0.25, 1.8);
          diffuseColor.rgb = mix(diffuseColor.rgb, dyed, hm * 0.9);
        }`);
  };
  m.customProgramCacheKey = () => 'hair';
  hairMaterials.set(k, m);
  return m;
}

// ---- add-ons ----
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
const HEMI = () => shape('hemi', () => new THREE.SphereGeometry(1, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2));
const SCARFCAP = () => shape('scarfcap', () => new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.56));
const BAND = () => shape('band', () => new THREE.CylinderGeometry(1, 1, 1, 18, 1, true));
const PEAK = () => shape('peak', () => new THREE.CylinderGeometry(1, 1, 0.008, 16, 1, false, -Math.PI / 2.4, Math.PI / 1.2));
const BALL = () => shape('ball', () => new THREE.SphereGeometry(1, 8, 6));
const CUBE = () => shape('cube', () => new THREE.BoxGeometry(1, 1, 1));
const ROLL = () => shape('roll', () => new THREE.CylinderGeometry(1, 1, 1, 10));
const RING = () => shape('ring', () => new THREE.TorusGeometry(1, 0.17, 6, 22));
const RIM = () => shape('rim', () => new THREE.TorusGeometry(0.019, 0.0022, 6, 18));
const DISC = () => shape('disc', () => new THREE.CircleGeometry(1, 14));
const STRAP = () => shape('strap', () => new THREE.TorusGeometry(1, 0.003, 4, 28));
/** Makes every shared shape up front, so the count of shapes on the graphics card doesn't creep up as new kinds of
 *  add-on first appear (the leak check in tools/smoke-test.mjs counts them). */
export function makeAddonShapes() { return [HEMI, SCARFCAP, BAND, PEAK, BALL, CUBE, ROLL, RING, RIM, DISC, STRAP].map((f) => f()); }
const sized = (geo, mat, sx, sy, sz) => { const m = new THREE.Mesh(geo, mat); m.scale.set(sx, sy, sz); return m; };
const wire = new THREE.MeshLambertMaterial({ color: 0x2e2b28 });
const lens = new THREE.MeshLambertMaterial({ color: 0x9fb2b0, transparent: true, opacity: 0.35, depthWrite: false });
const strap = new THREE.MeshLambertMaterial({ color: 0x1f1c1a });

/**
 * Builds one add-on, sized to the person it goes on.
 * fit: the head's (crown, skull middle cx/cz and half-sizes rx/rz, noseZ, eyeY) and the outfit's (neck, neckR,
 * backZ, packY), in the bone's own space (metres).
 * Returns { object, bone }: the object to add to that bone of the person.
 */
export function makeAddon(kind, colour, fit) {
  const g = new THREE.Group(); g.name = 'addon_' + kind;
  const r = fit.headWidth / 2;
  const brow = fit.crown - 0.085;                         // where a cap's band sits: round the head above the brow
  if (kind === 'cap') {                                   // a flat cloth cap: a band, a soft crown and a short peak
    const R = Math.max(fit.rx, 0.08) + 0.006, D = Math.max(fit.rz, 0.092) + 0.006;
    const crown = sized(HEMI(), cloth(colour), R * 1.05, fit.crown - brow + 0.004, D * 1.05); crown.position.set(fit.cx, brow + 0.01, fit.cz);
    const band = sized(BAND(), cloth(colour), R, 0.026, D); band.position.set(fit.cx, brow, fit.cz);
    const peak = sized(PEAK(), cloth(colour), R * 0.95, 1, D * 0.75); peak.position.set(fit.cx, brow - 0.006, fit.cz + D * 0.42); peak.rotation.x = 0.12;
    g.add(crown, band, peak);
    return { object: g, bone: 'Head' };
  }
  if (kind === 'headscarf') {                             // a scarf over the hair, tied at the nape, the hairline showing
    const R = Math.max(fit.rx, 0.075) + 0.004, D = Math.max(fit.rz, 0.088) + 0.004;
    const cap = sized(SCARFCAP(), cloth(colour), R, fit.crown - brow + 0.004, D); cap.position.set(fit.cx, brow + 0.004, fit.cz - 0.006);
    cap.rotation.x = -0.32;                               // tipped back: off the forehead, down over the back of the head
    const knot = sized(BALL(), cloth(colour), 0.036, 0.019, 0.019); knot.position.set(fit.cx, brow - 0.04, fit.cz - D - 0.004);
    const tails = sized(CUBE(), cloth(colour), 0.05, 0.05, 0.008); tails.position.set(fit.cx, brow - 0.07, fit.cz - D + 0.004); tails.rotation.x = 0.25;
    g.add(cap, knot, tails);
    return { object: g, bone: 'Head' };
  }
  if (kind === 'glasses') {                               // round wire glasses
    for (const sd of [-1, 1]) {
      const f = new THREE.Mesh(RIM(), wire); f.position.set(sd * 0.031, fit.eyeY, fit.noseZ - 0.012);
      const l = sized(DISC(), lens, 0.018, 0.018, 1); l.position.copy(f.position);
      const arm = sized(CUBE(), wire, 0.003, 0.003, r * 0.8);                       // back along the temple to the ear
      arm.position.set(sd * 0.055, fit.eyeY + 0.004, fit.noseZ - 0.016 - r * 0.4); arm.rotation.y = sd * 0.12;
      g.add(f, l, arm);
    }
    const bridge = sized(CUBE(), wire, 0.024, 0.003, 0.003); bridge.position.set(0, fit.eyeY + 0.004, fit.noseZ - 0.01);
    g.add(bridge);
    return { object: g, bone: 'Head' };
  }
  if (kind === 'eyepatch') {                              // over the left eye, the strap round the head
    const patch = sized(DISC(), strap, 0.02, 0.017, 1); patch.position.set(0.03, fit.eyeY, fit.noseZ - 0.008);
    const band = sized(STRAP(), strap, r * 1.02, r * 1.17, r * 1.02); band.rotation.x = Math.PI / 2 - 0.35; band.position.set(0, fit.eyeY + 0.012, -0.004);
    g.add(patch, band);
    return { object: g, bone: 'Head' };
  }
  if (kind === 'scarf') {                                 // a thick knitted scarf wound twice, snug round the neck
    for (const [dy, k] of [[0, 1.04], [0.028, 0.98]]) {
      const m = sized(RING(), cloth(colour), (fit.neckR + 0.004) * k, fit.neckR * k, 0.12);
      m.rotation.x = Math.PI / 2 - 0.12; m.position.set(fit.neck.x, fit.neck.y + 0.025 + dy, fit.neck.z + 0.01);
      g.add(m);
    }
    const knot = sized(BALL(), cloth(colour), 0.024, 0.018, 0.014); knot.position.set(fit.neck.x + 0.03, fit.neck.y + 0.02, fit.neck.z + fit.neckR + 0.01);
    g.add(knot);
    return { object: g, bone: 'spine_03' };
  }
  if (kind === 'pack') {                                  // a canvas pack on the back, tight to it (nothing hangs loose)
    const body = sized(CUBE(), cloth(colour), 0.24, 0.27, 0.11); body.position.set(0, fit.packY, fit.backZ - 0.05);
    const flap = sized(CUBE(), cloth(colour), 0.246, 0.09, 0.115); flap.position.set(0, fit.packY + 0.1, fit.backZ - 0.052); flap.rotation.x = -0.05;
    const roll = sized(ROLL(), cloth('cream'), 0.04, 0.27, 0.04); roll.rotation.z = Math.PI / 2; roll.position.set(0, fit.packY + 0.17, fit.backZ - 0.055);
    for (const sd of [-1, 1]) {
      const st = sized(CUBE(), strap, 0.032, 0.3, 0.008); st.position.set(sd * 0.08, fit.packY + 0.03, fit.backZ + 0.002);
      g.add(st);
    }
    g.add(body, flap, roll);
    return { object: g, bone: 'spine_03' };
  }
  return null;
}

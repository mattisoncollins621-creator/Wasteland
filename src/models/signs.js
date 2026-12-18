// Signs, posters, banners, a rug and wear marks, cut out of Matt's Gemini pictures by tools/cutout.py and packed
// into two pictures (signs.png, decals.png), so every sign in an area is one draw and every mark another.
import * as THREE from 'three';
import { texture, shared, box, rod } from './kit.js';
import { M } from './materials.js';
import ATLAS from './atlas.json';

const SIGNS = ['betty_poster', 'cult_banner', 'company_logo', 'rug', 'sign_pub', 'sign_store', 'sign_clinic', 'sign_harbor', 'sign_mechanic'];

function atlas(file) {
  const t = texture(file);
  t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
// Signs and posters have hard cut edges: alpha test, no sorting. Wear marks are soft: blended over the surface,
// pulled towards the camera a little so they never flicker against the wall under them.
const signMat = () => shared('signs', () => new THREE.MeshLambertMaterial({ map: atlas('signs.png'), alphaTest: 0.5, side: THREE.FrontSide }));
const decalMat = () => shared('decals', () => new THREE.MeshLambertMaterial({
  map: atlas('decals.png'), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
  color: new THREE.Color(0.92, 0.9, 0.88),
}));

// Cloth (D-061, Matt: banners "are cloth and not one solid wood like the signs"): one sheet seen from both sides
// (the print shows through, as it does on real cloth), cut into a grid so it can ripple. The ripple is worked out
// on the graphics chip from each point's distance below the top edge (clothS): nothing at the pole, most at the
// free bottom edge, stronger in gusts. CLOTH's time and wind are set each frame (clothTick, from src/swing.js).
export const CLOTH = { time: { value: 0 }, wind: { value: 0.5 } };
const clothMat = () => shared('cloth', () => {
  const m = new THREE.MeshLambertMaterial({ map: atlas('signs.png'), alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = CLOTH.time; sh.uniforms.uWind = CLOTH.wind;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime;\nuniform float uWind;\nattribute float clothS;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float cs = clothS * clothS;
        float wave = sin(position.x * 4.2 + uTime * 3.1 + clothS * 2.2) * 0.55 + sin(position.x * 7.7 - uTime * 4.9 + clothS * 3.6) * 0.3;
        transformed.z += cs * (0.03 + 0.07 * uWind) * wave;
        transformed.x += cs * 0.02 * sin(uTime * 2.3 + clothS * 4.0) * (0.5 + uWind);
        transformed.y += cs * 0.012 * cos(uTime * 3.7 + position.x * 5.0);`);
  };
  m.customProgramCacheKey = () => 'cloth';
  return m;
});
/** Advance the cloth ripple (t in seconds, wind about 0 to 1.5). */
export function clothTick(t, wind) { CLOTH.time.value = t; CLOTH.wind.value = wind; }

/** A cloth picture h metres tall, facing +z (and from behind), top edge at y = h / 2, gridded so it can ripple. */
export function clothPicture(name, h) {
  const [x, y, w, hh] = ATLAS.rects[name], S = ATLAS.size;
  const g = new THREE.PlaneGeometry(h * (w / hh), h, 8, 12);
  const u0 = x / S, u1 = (x + w) / S, v0 = 1 - (y + hh) / S, v1 = 1 - y / S, uv = g.attributes.uv, pos = g.attributes.position;
  const s = new Float32Array(uv.count);
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, u * (u1 - u0) + u0, v * (v1 - v0) + v0);
    s[i] = (h / 2 - pos.getY(i)) / h;
  }
  g.setAttribute('clothS', new THREE.BufferAttribute(s, 1));
  const m = new THREE.Mesh(g, clothMat());
  m.name = 'picture:' + name;
  return m;
}

/** Width / height of a picture in the atlas. */
export const aspect = (name) => { const [, , w, h] = ATLAS.rects[name]; return w / h; };

/** A flat picture h metres tall, facing +z, its middle at the origin. */
export function picture(name, h, { flipX = false } = {}) {
  const [x, y, w, hh] = ATLAS.rects[name], S = ATLAS.size;
  const g = new THREE.PlaneGeometry(h * (w / hh), h);
  const u0 = x / S, u1 = (x + w) / S, v0 = 1 - (y + hh) / S, v1 = 1 - y / S, uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    uv.setXY(i, (flipX ? 1 - u : u) * (u1 - u0) + u0, v * (v1 - v0) + v0);
  }
  const m = new THREE.Mesh(g, SIGNS.includes(name) ? signMat() : decalMat());
  m.name = 'picture:' + name;
  return m;
}

/** Both faces of a hanging sign (two pictures back to back). */
function twoSided(name, h) {
  const g = new THREE.Group();
  const a = picture(name, h); a.position.z = 0.02; g.add(a);
  const b = picture(name, h); b.rotation.y = Math.PI; b.position.z = -0.02; g.add(b);
  g.add(box(h * aspect(name) * 0.86, h * 0.62, 0.02, M.bleached(), { pos: [0, -h * 0.08, 0] }));   // the board's thickness
  return g;
}

/**
 * A shop sign hanging from an iron bracket that sticks straight out of a wall: origin where the bracket meets the
 * wall, the bracket along +z, the sign hanging under it (readable from both directions along the street).
 */
export function makeBracketSign(name, h = 0.7, reach = 1.0) {
  const g = new THREE.Group(); g.name = 'bracket_sign';
  g.add(box(0.05, 0.05, reach, M.iron(), { pos: [0, 0, reach / 2] }));
  g.add(box(0.035, 0.035, Math.hypot(reach * 0.6, 0.45), M.iron(), { pos: [0, -0.22, reach * 0.3], rot: [Math.atan2(reach * 0.6, 0.45) - Math.PI / 2, 0, 0] }));
  g.add(box(0.12, 0.2, 0.03, M.iron(), { pos: [0, -0.08, 0.015] }));
  // The board hangs on rings from the bar and swings across the street (src/swing.js).
  const hang = new THREE.Group(); hang.name = 'sign_hang'; hang.position.set(0, 0, reach * 0.55);
  hang.userData.swing = { axes: ['z'], length: h / 2 + 0.03, damping: 1.4, wind: 0.5, max: 0.7, creak: true };
  const s = twoSided(name, h); s.rotation.y = Math.PI / 2; s.position.set(0, -h / 2 - 0.03, 0); hang.add(s); g.add(hang);
  return g;
}

/** A sign hanging flat under a beam, facing +z; origin at the beam's underside. */
export function makeBeamSign(name, h = 0.75) {
  const g = new THREE.Group(); g.name = 'beam_sign';
  const hang = new THREE.Group(); hang.name = 'sign_hang';
  hang.userData.swing = { axes: ['x'], length: h / 2, damping: 1.4, wind: 0.4, max: 0.6, creak: true };      // swings in and out from the beam
  const s = twoSided(name, h); s.position.y = -h / 2; hang.add(s); g.add(hang);
  return g;
}

/** A cloth banner hanging from a pole fixed to a wall, facing +z; origin at the top middle, against the wall. */
export function makeBanner(name = 'cult_banner', h = 1.4) {
  const g = new THREE.Group(); g.name = 'banner';
  const w = h * aspect(name);
  g.add(rod(0.02, 0.02, w + 0.2, M.drift(), 6).rotateZ(Math.PI / 2).translateY(0)).position.set(0, 0, 0.06);
  for (const s of [-1, 1]) g.add(box(0.03, 0.03, 0.07, M.iron(), { pos: [s * (w / 2 + 0.05), 0, 0.03] }));
  const p = picture(name, h); p.position.set(0, -h / 2 + 0.02, 0.05); g.add(p);
  return g;
}

/** A cloth banner hanging from an iron arm clamped to a post, seen from both sides; origin at the clamp, arm along +z. */
export function makePostBanner(name = 'cult_banner', h = 1.25) {
  const g = new THREE.Group(); g.name = 'post_banner';
  const w = h * aspect(name);
  g.add(box(0.035, 0.035, w + 0.2, M.iron(), { pos: [0, 0, (w + 0.2) / 2 + 0.06] }));
  g.add(box(0.12, 0.14, 0.12, M.iron(), { pos: [0, 0, 0] }));
  // The cloth hangs from the arm and sways about it in the wind, heavier and slower than a board (src/swing.js).
  const hang = new THREE.Group(); hang.name = 'banner_hang';
  hang.userData.swing = { axes: ['z'], length: h / 2 + 0.02, damping: 2.4, wind: 1.6, max: 0.5 };
  const p = clothPicture(name, h); p.rotation.y = Math.PI / 2; p.position.set(0, -h / 2 - 0.02, w / 2 + 0.16); hang.add(p);
  g.add(hang);
  return g;
}

/** A poster pasted on a wall, facing +z, slightly off the wall. */
export function makePoster(name = 'betty_poster', h = 0.8) {
  const p = picture(name, h); p.position.z = 0.012;
  const g = new THREE.Group(); g.name = 'poster'; g.add(p);
  return g;
}

/** A rug lying on a floor; origin on the floor. */
export function makeRug(len = 1.6) {
  const p = picture('rug', len / aspect('rug')); p.rotation.x = -Math.PI / 2; p.position.y = 0.012;
  const g = new THREE.Group(); g.name = 'rug'; g.add(p);
  return g;
}

/**
 * A wear mark on a surface, facing +z: grime, rust_streaks, moss, salt, water_ring, mud. w metres wide.
 * Lay one on the ground with rotation.x = -PI/2.
 */
export function wearMark(name, w, { flipX = false } = {}) {
  const m = picture(name, w / aspect(name), { flipX });
  m.position.z = 0.015;
  return m;
}

/**
 * Grime along the bottom of a building's walls, plus a little moss on the back, in the building's own space
 * (footprint w x d centred on the origin, front at +z). Returns a group to add to the building.
 */
export function wallGrime(w, d, { seed = 1, skip = [], moss = true, height = 0.9, mark = 'grime' } = {}) {
  const g = new THREE.Group(); g.name = 'grime';
  let s = seed * 9301 + 49297; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const walls = [['front', w, [0, 0, d / 2], 0], ['back', w, [0, 0, -d / 2], Math.PI], ['right', d, [w / 2, 0, 0], Math.PI / 2], ['left', d, [-w / 2, 0, 0], -Math.PI / 2]];
  for (const [side, len, [cx, , cz], rot] of walls) {
    let u = -len / 2 + 0.2;
    while (u < len / 2 - 0.4) {
      const mw = Math.min(1.4 + rnd() * 1.6, len / 2 - u), hh = height * (0.6 + rnd() * 0.6);
      if (!skip.some(([sd, a, b]) => sd === side && u + mw > a && u < b)) {
        const m = wearMark(mark, mw, { flipX: rnd() < 0.5 });
        m.scale.y = hh / (mw / aspect(mark));
        const wrap = new THREE.Group(); wrap.add(m);
        m.position.set(u + mw / 2, hh / 2, 0.015);
        wrap.position.set(cx, 0, cz); wrap.rotation.y = rot;
        g.add(wrap);
      }
      u += mw * (0.75 + rnd() * 0.3);
    }
    if (moss && side === 'back') for (let i = 0; i < 2; i++) {
      const m = wearMark('moss', 0.7 + rnd() * 0.6); const wrap = new THREE.Group(); wrap.add(m);
      m.position.set((rnd() - 0.5) * (len - 1.4), 0.25 + rnd() * 0.2, 0.02);
      wrap.position.set(cx, 0, cz); wrap.rotation.y = rot; g.add(wrap);
    }
  }
  return g;
}

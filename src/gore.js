// Blood and severed limbs (D-081; Matt, Dec 17: "I don't mind if this game is gory"; his card: "Blood and limbs").
// Nothing here is bought or downloaded: blood is small drops and flat marks made in code, and a severed limb is cut
// from the character's own shape. How much blood a wound makes belongs to what made it (`gore` on an attack or a
// gun in src/combat.js: 1 for the revolver, a little for a heavy fist or a bite), so a blade or a shotgun added
// later says for itself how bloody it is (Matt: melee weapons "will need to cause more gore depending on the weapon").
import * as THREE from 'three';
import { RAG } from './ragdoll.js';
import { samePaint } from './base.js';
import { sameMarks, bleedOn, markBody, markThing, cleanPaint, bodyParts, BLOOD } from './blood.js';

/**
 * drops: how many drops a wound of gore 1 throws; speed: how fast, slowest to fastest (m/s); size: their radius (m); long: how much a drop is drawn out for each metre a second; near: they are drawn smaller from the second of these distances (m) from your eye, and not at all inside the first (one flew past as a dark lump the size of a fist: Matt's video, Dec 24).
 * stains: marks kept at once, on the ground and on walls (the oldest go first); stain: a drop's mark, smallest to largest (m).
 * mist: the red puff at the wound: how wide it gets (m, for gore 1) and how long it lasts (s).
 * pools: pools kept at once (the oldest go first).
 * pool: the blood that spreads under a body: its radius (m) and the seconds it takes to spread.
 * sever: the chance that a killing round to that part takes it off (times the weapon's gore, up to 1); `living`: that
 *   a round to an arm or a leg takes it off someone it does not kill.
 * pieces: severed parts left lying in a place at once (the oldest go first).
 * wall: what a wound throws on a wall or a thing behind it: how far behind (m), how many marks (fewest, most, for
 *   gore 1), their size (m), and how long a run of blood down the wall is (m).
 * spurt: a fresh stump pumps: for how long (s), how often (s), how many drops at first, how fast (m/s).
 * drip: a severed part drips as it flies: for how long (s), how often (s).
 * others: marks kept that are not blood: rounds' holes, scorched ground, soot on a wall (the oldest go first).
 * wounds: marks kept on one body (the oldest go first); woundsAll: on all the bodies in a place together (each is a
 *   thing of its own to draw).
 * head: a killing round to the head (D-090: it bursts or caves in, it does not come off whole). burst: the chance it
 *   bursts, from within `near` metres and from further off (otherwise it caves in); bits: how many bits a burst
 *   throws, how fast (m/s) and how big (m); dent: how wide and how deep the round's way in is pressed in, then its way
 *   out (m); pit: how wide the raw flesh in each is (m). bits: bits left lying in a place at once (the oldest go first).
 *   crush: what something blunt presses in: [how wide, how deep], each from and to (m).
 * (D-086, Matt, Dec 18: twice the blood, parts off more often, blood on walls and on bodies, limbs off the living,
 * bodies that come apart, and gore on the parts themselves.)
 */
export const GORE = {
  drops: 36, speed: [1.1, 4.2], size: [0.006, 0.019], long: 0.55, near: [0.3, 1.3], stains: 150, pools: 12, stain: [0.035, 0.09], mist: { size: 0.6, time: 0.35 },
  pool: { radius: [0.5, 0.8], grow: 9 }, sever: { head: 0.8, limb: 0.9, living: 0.4 }, pieces: 12,
  wall: { reach: 3.2, marks: [3, 8], size: [0.07, 0.19], run: [0.18, 0.42] },
  spurt: { time: 4.5, every: 0.42, drops: 9, speed: [1.6, 3.4] }, drip: { time: 1.8, every: 0.07 },
  wounds: 8, others: 56, woundsAll: 48,
  head: { burst: [0.7, 0.3], near: 7, bits: 16, speed: [1.2, 4.2], size: [0.012, 0.034], dent: [0.075, 0.03, 0.115, 0.058], pit: [0.03, 0.062], crush: [[0.085, 0.105], [0.034, 0.048]] }, bits: 64,
};
const CUT = { head: 'Head', leftArm: 'lowerarm_l', rightArm: 'lowerarm_r', leftLeg: 'calf_l', rightLeg: 'calf_r' };
// (A second round into what is left of an arm or a leg takes the rest: at the shoulder, at the hip.)
const CUT_HIGH = { leftArm: 'upperarm_l', rightArm: 'upperarm_r', leftLeg: 'thigh_l', rightLeg: 'thigh_r' };
const THICK = { Head: 0.05, lowerarm: 0.042, upperarm: 0.05, calf: 0.058, thigh: 0.075 };      // how thick each is where it is cut (m)
const THICKEST = { lowerarm: 0.066, upperarm: 0.08, calf: 0.08, thigh: 0.105 };      // and the most of its sleeve or trouser leg, with a coat's tail round it (m)
// How a cut-off forearm or shin is held (D-122): its own y (from the cut to the hand or foot) points down and back
// towards you, so the raw end stands up, ahead and a little to the left, as you would hold a club.
const HELD_LIMB = (() => { const y = new THREE.Vector3(0.34, -0.72, 0.6).normalize(), x = new THREE.Vector3(1, 0, 0).addScaledVector(y, -y.x).normalize(); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))); })();
// The dog's own (D-138): its head, half way up the neck, and its legs, below the shoulder and the hip or at them.
const DOG_CUT = { head: 'neck2', frontLeft: 'frontLwrL', frontRight: 'frontLwrR', rearLeft: 'rearLwrL', rearRight: 'rearLwrR' };
const DOG_CUT_HIGH = { frontLeft: 'frontUprL', frontRight: 'frontUprR', rearLeft: 'rearUprL', rearRight: 'rearUprR' };
Object.assign(THICK, { neck2: 0.06, frontLwr: 0.03, rearLwr: 0.036, frontUpr: 0.04, rearUpr: 0.055 });
const thickOf = (name) => THICK[name.replace(/(_[lr]|(?<=[a-z])[LR])$/, '')] || 0.05;
const RAG_GRIP = (name) => RAG.grip[name.startsWith('lowerarm') ? 'arm' : 'leg'];
/** Smooth shading for a shape whose triangles share no points: points in the same place get the same way out. */
function smooth(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, at = new Map();
  for (let i = 0; i < p.count; i++) { const k = `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`, a = at.get(k); if (a) { a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); a[3].push(i); } else at.set(k, [n.getX(i), n.getY(i), n.getZ(i), [i]]); }
  for (const [x, y, z, list] of at.values()) { const l = Math.hypot(x, y, z) || 1; for (const i of list) n.setXYZ(i, x / l, y / l, z / l); }
}
const MAX = 320, G = 9.8, CELLS = 7;
const _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _v3 = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _s = new THREE.Vector3(), _c = new THREE.Color();
const _flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const rand = (a, b) => a + Math.random() * (b - a), UP = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);

/** The four shapes a mark can have, drawn once side by side: a blot with small drops round it, a streak (thrown
 *  along the way the drop was going), a spray of small drops, and a blot with runs down from it (on a wall). */
function splatTexture() {
  const N = 128, c = document.createElement('canvas'); c.width = N * CELLS; c.height = N;
  const g = c.getContext('2d'); let seed = 20261218; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296), R = (a, b) => a + rnd() * (b - a);
  g.fillStyle = '#fff';
  const dot = (x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 6.2832); g.fill(); };
  const blob = (cx, cy, r, wob = 0.22, n = 22) => { g.beginPath(); for (let i = 0; i <= n; i++) { const a = i / n * 6.2832, k = 1 - wob / 2 + wob * (0.5 + 0.5 * Math.sin(a * 3 + cx) * Math.cos(a * 5 + cy)) + R(-0.05, 0.05); const x = cx + Math.cos(a) * r * k, y = cy + Math.sin(a) * r * k; if (i) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.fill(); };
  // 0: a blot, with small drops thrown out round it
  { const x0 = N * 0.5; blob(x0, 64, 36, 0.3); for (let i = 0; i < 11; i++) { const a = R(0, 6.2832), d = R(40, 58); dot(x0 + Math.cos(a) * d, 64 + Math.sin(a) * d, R(1.5, 5.5)); } }
  // 1: a streak: the drop lands at the bottom and is thrown on up the picture, thinning, with drops ahead of it
  { const x0 = N * 1.5; blob(x0, 96, 17, 0.25); g.beginPath(); g.moveTo(x0 - 14, 96); g.quadraticCurveTo(x0 - 5, 50, x0 - 1.5, 16); g.lineTo(x0 + 1.5, 16); g.quadraticCurveTo(x0 + 5, 50, x0 + 14, 96); g.closePath(); g.fill();
    dot(x0 + R(-3, 3), 9, 2.5); dot(x0 + R(-6, 6), 4, 1.6); for (let i = 0; i < 5; i++) dot(x0 + R(-22, 22), R(60, 118), R(1.2, 3.2)); }
  // 2: a spray of small drops
  { const x0 = N * 2.5; for (let i = 0; i < 22; i++) { const a = R(0, 6.2832), d = Math.sqrt(rnd()) * 54; dot(x0 + Math.cos(a) * d * 0.8, 64 + Math.sin(a) * d, R(1.4, i < 4 ? 8 : 4.5)); } }
  // 3: on a wall: a blot near the top, and the blood runs down from it and gathers in a bead
  { const x0 = N * 3.5; blob(x0, 28, 21, 0.3); for (const [dx, len, w] of [[-8, 62, 5.5], [5, 86, 6.5], [13, 40, 4]]) { g.fillRect(x0 + dx - w / 2, 30, w, len); dot(x0 + dx, 30 + len, w * 0.72); } for (let i = 0; i < 6; i++) dot(x0 + R(-30, 30), R(6, 60), R(1.2, 3.5)); }
  // Three that are not blood (D-138), in their own colors: 4, a round's hole, chipped pale round a dark middle; 5, scorched ground; 6, soot up a wall from a fire at its foot.
  const soft = (x, y, r, col, a) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${col},${a})`); q.addColorStop(0.55, `rgba(${col},${a * 0.6})`); q.addColorStop(1, `rgba(${col},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
  { const x0 = N * 4.5; g.fillStyle = 'rgba(176,162,138,0.82)'; blob(x0, 64, 40, 0.55, 15); g.fillStyle = 'rgba(120,106,86,0.9)'; blob(x0 + 2, 66, 31, 0.5, 13); for (let i = 0; i < 7; i++) { const a = R(0, 6.2832), l = R(38, 58); g.strokeStyle = 'rgba(48,40,32,0.8)'; g.lineWidth = R(1, 2.4); g.beginPath(); g.moveTo(x0 + Math.cos(a) * 20, 64 + Math.sin(a) * 20); g.lineTo(x0 + Math.cos(a + 0.12) * l, 64 + Math.sin(a + 0.12) * l); g.stroke(); }
    g.fillStyle = '#2b231b'; blob(x0, 64, 23, 0.35, 14); g.fillStyle = '#050403'; blob(x0 + 1, 65, 17, 0.25, 14); }
  g.save(); g.beginPath(); g.rect(N * 5, 0, N, N); g.clip(); { const x0 = N * 5.5; soft(x0, 64, 60, '9,7,5', 0.75); for (let i = 0; i < 46; i++) { const a = R(0, 6.2832), d = Math.sqrt(rnd()) * 40; soft(x0 + Math.cos(a) * d, 64 + Math.sin(a) * d, R(7, 20), '9,7,5', R(0.14, 0.4)); } for (let i = 0; i < 26; i++) { const a = R(0, 6.2832), d = R(34, 54); g.fillStyle = `rgba(12,9,7,${R(0.25, 0.6)})`; dot(x0 + Math.cos(a) * d, 64 + Math.sin(a) * d, R(0.8, 2.6)); } } g.restore();
  g.save(); g.beginPath(); g.rect(N * 6, 0, N, N); g.clip(); { const x0 = N * 6.5; for (let i = 0; i < 90; i++) { const u = rnd() ** 1.35, y = 122 - u * 108, w = 40 * (1 - u * 0.62); soft(x0 + R(-w, w) * 0.72 + Math.sin(u * 7) * 5, y, R(8, 20) * (1 - u * 0.25), '10,8,6', R(0.12, 0.34) * (1 - u * 0.62)); } } g.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/**
 * Raw flesh, a unit across, facing +Z (D-090; Matt, Dec 18: a limb shot off "should look fleshy and gross like gross
 * ground beef coming out. Right now it's just a round circle"). A heap of small lumps of meat, no two the same red,
 * with flecks of fat among them, standing proud in the middle. With `end` it is a whole raw end: a ragged collar of
 * torn skin round it, the broken bone standing out of it with its marrow showing, sinews hanging from it, and blood
 * on the skin behind the cut. Without, it is the pit of a wound. (One shape with its colours in it: one thing to draw.)
 */
function fleshGeometry(seed, end = true) {
  let sd = seed >>> 0; const rnd = () => ((sd = (sd * 1664525 + 1013904223) >>> 0) / 4294967296), R = (a, b) => a + rnd() * (b - a);
  // (Colours are given as seen and kept in the shape as lit; each lump is a little uneven in its own colour.)
  const parts = [], paint = (geo, r0, g0, b0, uneven = 0.1) => {
    const g = geo.toNonIndexed(), n = g.attributes.position.count, col = new Float32Array(n * 3);
    for (let i = 0; i < n; i += 3) { const k = 1 + R(-uneven, uneven), { r, g: g2, b } = _c.setRGB(Math.min(1, r0 * k), Math.min(1, g0 * k), Math.min(1, b0 * k), THREE.SRGBColorSpace); for (let j = i; j < i + 3 && j < n; j++) { col[j * 3] = r; col[j * 3 + 1] = g2; col[j * 3 + 2] = b; } }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.computeVertexNormals(); parts.push(g); geo.dispose();
  };
  const MEAT = [[0.6, 0.1, 0.1], [0.5, 0.07, 0.07], [0.68, 0.16, 0.14], [0.4, 0.045, 0.055], [0.62, 0.12, 0.13], [0.55, 0.08, 0.1]], FAT = [[0.86, 0.68, 0.54], [0.86, 0.75, 0.5], [0.8, 0.56, 0.5]];
  // what closes the gaps between the lumps: a low dark mound
  paint(new THREE.SphereGeometry(1, 8, 4).scale(0.96, 0.96, 0.3), 0.3, 0.03, 0.03, 0.05);
  // the mince: lumps side by side and on top of one another, higher towards the middle
  // (two in three are short strands lying every way, as mince comes out of the mincer; the rest are small lumps)
  const lumps = end ? 38 : 30;
  for (let i = 0; i < lumps; i++) {
    const a = rnd() * 6.2832, d = Math.sqrt(rnd()) * 0.84, fat = rnd() < 0.17, c = (fat ? FAT : MEAT)[Math.floor(rnd() * (fat ? FAT.length : MEAT.length))], strand = rnd() < 0.66;
    const g = strand ? new THREE.SphereGeometry(1, 5, 3).scale(R(0.06, 0.095), R(0.06, 0.095), R(0.2, 0.34)).rotateX(Math.PI / 2 + R(-0.45, 0.45)).rotateZ(rnd() * 6.2832)
      : new THREE.SphereGeometry(1, 5, 3).scale(R(0.1, 0.19), R(0.1, 0.19), R(0.08, 0.15)).rotateZ(rnd() * 6.2832).rotateX(R(-0.5, 0.5));
    paint(g.translate(Math.cos(a) * d, Math.sin(a) * d, 0.08 + (1 - d) * R(0.1, 0.3) + (i % 4 === 0 ? 0.1 : 0)), c[0], c[1], c[2], fat ? 0.06 : 0.16);
  }
  if (end) {
    // torn skin: a ragged collar of flaps round the meat, each a different length
    for (let i = 0; i < 11; i++) {
      const a = (i + R(-0.3, 0.3)) / 11 * 6.2832, w = R(0.2, 0.34), l = R(0.18, 0.6), r1 = R(0.98, 1.1), r2 = r1 + R(-0.1, 0.18), ca = Math.cos(a), sa = Math.sin(a), g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute([(ca * r1 - sa * w), (sa * r1 + ca * w), -0.3, (ca * r1 + sa * w), (sa * r1 - ca * w), -0.3, ca * r2, sa * r2, l - 0.25,
        (ca * r1 + sa * w), (sa * r1 - ca * w), -0.3, (ca * r1 - sa * w), (sa * r1 + ca * w), -0.3, ca * r2, sa * r2, l - 0.25], 3));       // (both faces)
      paint(g, 0.3, 0.035, 0.03, 0.2);
    }
    paint(new THREE.SphereGeometry(1, 9, 4).scale(1.16, 1.16, 0.42).translate(0, 0, -0.3), 0.26, 0.025, 0.025, 0.08);
    // the bone: broken off short and jagged, the marrow dark in the middle of it
    { const bx = R(-0.12, 0.12), by = R(-0.12, 0.12), g = new THREE.CylinderGeometry(0.2, 0.26, 0.9, 7, 1, true).rotateX(Math.PI / 2), pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) if (pos.getZ(i) > 0) pos.setZ(i, pos.getZ(i) + R(-0.22, 0.2));
      paint(g.translate(bx, by, 0.42), 0.86, 0.8, 0.66, 0.05);
      paint(new THREE.CircleGeometry(0.17, 7).translate(bx, by, 0.72), 0.3, 0.03, 0.04, 0.1); }
    // sinews: thin, pale, hanging out of it
    for (let i = 0; i < 3; i++) { const a = rnd() * 6.2832, d = R(0.25, 0.7), l = R(0.3, 0.55);
      paint(new THREE.SphereGeometry(1, 4, 3).scale(0.045, 0.045, l).rotateX(R(-0.5, 0.5)).rotateY(R(-0.5, 0.5)).translate(Math.cos(a) * d, Math.sin(a) * d, 0.3 + l * 0.6), 0.74, 0.42, 0.38, 0.1); }
    // (the blood on the skin lies flat to it: thin outward, a hand wide round the limb, longer along it)
    for (let i = 0; i < 5; i++) { const a = rnd() * 6.2832, back = 0.4 + rnd() * 2.0; paint(new THREE.SphereGeometry(1, 6, 4).scale(0.1, 0.3 + rnd() * 0.3, 0.45 + rnd() * 0.6).rotateZ(a).translate(Math.cos(a) * 0.98, Math.sin(a) * 0.98, -back), 0.36, 0.03, 0.03, 0.06); }
  }
  // (merged by hand: the pieces share nothing but their attributes)
  let n = 0; for (const g of parts) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3); let o = 0;
  for (const g of parts) { pos.set(g.attributes.position.array, o); nor.set(g.attributes.normal.array, o); col.set(g.attributes.color.array, o); o += g.attributes.position.count * 3; g.dispose(); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
  return out;
}

export function makeGore(scene) {
  // The drops in the air: one drawn shape, many times, each drawn out along the way it is going.
  const wet = { specular: 0x55302c, shininess: 60 };
  // (A drop: round in front and drawn out to a tail behind it, +y the way it goes. It was a ball of twenty flat sides.)
  const dropGeo = (() => { const g = new THREE.SphereGeometry(1, 7, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = y < 0 ? 1 - 0.75 * (-y) ** 1.4 : 1; p.setXYZ(i, p.getX(i) * k, y < 0 ? y * 1.7 : y, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();
  const drops = new THREE.InstancedMesh(dropGeo, new THREE.MeshPhongMaterial({ color: 0x5e0809, ...wet }), MAX);
  drops.count = 0; drops.frustumCulled = false; drops.castShadow = false; scene.add(drops);
  const D = [];                                                     // { p, v, r, floor }
  // The marks, on the ground and on walls: flat pictures of blood, a hair off the surface, each one of four shapes.
  const splats = splatTexture();
  const stainMat = new THREE.MeshPhongMaterial({ map: splats, transparent: true, alphaTest: 0.04, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false, ...wet });
  stainMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell; varying float vCell;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCell = cell;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = vec2((uv.x + cell) / ${CELLS}.0, uv.y);\n#endif`);
    // (Soot and splintered wood do not shine as blood does.)
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCell;').replace('#include <specularmap_fragment>', '#include <specularmap_fragment>\nif (vCell > 3.5) specularStrength = 0.;');
  };
  // (The first few places in the list are the pools under bodies, kept apart so that later drops do not use them up.)
  const ALL = GORE.pools + GORE.stains + GORE.others, plane = new THREE.PlaneGeometry(2, 2), cells = new THREE.InstancedBufferAttribute(new Float32Array(ALL), 1);
  plane.setAttribute('cell', cells);
  const stains = new THREE.InstancedMesh(plane, stainMat, ALL);
  const none = new THREE.Matrix4().makeScale(0, 0, 0), wipe = () => { for (let i = 0; i < ALL; i++) { stains.setMatrixAt(i, none); stains.setColorAt(i, _c.setRGB(0.3, 0.02, 0.02, THREE.SRGBColorSpace)); } stains.instanceMatrix.needsUpdate = true; stains.instanceColor.needsUpdate = true; };
  wipe(); stains.frustumCulled = false; scene.add(stains);
  stains.renderOrder = 11;                                          // after the ground, which is drawn last of all the solid things (src/ground.js, D-048)
  const S = []; let next = 0, nextPool = 0, nextOther = 0, marks = 0, onWalls = 0, now = 0;   // { x, y, z, r, R, rate, q, sx, sy, cell, wall }
  // The puff at the wound: a few soft red sprites, used in turn.
  const mistTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(120,10,10,0.9)'); r.addColorStop(0.5, 'rgba(110,8,8,0.4)'); r.addColorStop(1, 'rgba(100,5,5,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const mists = Array.from({ length: 6 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.userData = { t: 0, w: 0 }; scene.add(m); return m; });
  let mistN = 0;
  const capGeo = new THREE.SphereGeometry(1, 8, 6), capMat = new THREE.MeshPhongMaterial({ color: 0x5a0808, ...wet });
  // Raw ends and the pits of wounds: three of each, so that no two side by side are the same (and each is turned
  // about its own middle by chance).
  const stumpGeos = [7, 23, 51].map((k) => fleshGeometry(k, true)), pitGeos = [5, 19, 43].map((k) => fleshGeometry(k, false));
  const stumpMat = new THREE.MeshPhongMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, specular: 0x3a1c1a, shininess: 28 });     // (wet, but meat does not shine as blood does)
  // A wound's mark on a body: a flat picture of blood laid on the skin where the round went through, a blot (in) or a
  // blot with runs down from it (out), from the same sheet of shapes as the marks on the ground.
  const cellPlane = (cell) => { const g = new THREE.PlaneGeometry(2, 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + cell) / CELLS); return g; };
  const woundBlot = cellPlane(0), woundRun = cellPlane(3);
  const woundMat = new THREE.MeshPhongMaterial({ map: splats, color: 0x6b0c0c, transparent: true, alphaTest: 0.25, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...wet });
  const caster = new THREE.Raycaster();
  const pieces = [], E = [], everyWound = [];                                        // E: what is pumping or dripping: { obj, until, next, every, n, speed, up }
  // Bits (D-090): what a head throws when it bursts. Small lumps of bone and meat: one drawn shape, many times. Each
  // flies, falls, bounces once and lies where it stops; one that would go through a wall stops at it and drops.
  const bitGeo = (() => { const g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position, f = (x, y, z) => { const h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719) * 43758.5453; return 0.7 + 0.6 * (h - Math.floor(h)); };
    for (let i = 0; i < p.count; i++) { const k = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g; })();
  const bits = new THREE.InstancedMesh(bitGeo, new THREE.MeshPhongMaterial({ flatShading: true, ...wet }), GORE.bits);
  const noBits = () => { for (let i = 0; i < GORE.bits; i++) { bits.setMatrixAt(i, none); bits.setColorAt(i, _c.setRGB(0.4, 0.04, 0.04, THREE.SRGBColorSpace)); } bits.instanceMatrix.needsUpdate = true; bits.instanceColor.needsUpdate = true; };
  noBits(); bits.frustumCulled = false; bits.castShadow = false; scene.add(bits);
  const B = []; let nextBit = 0, moving = 0;                       // { p, v, q, spin, sz, floor, wall, gone, rest, bounced }
  const BIT_COLOURS = [[0.46, 0.05, 0.05], [0.33, 0.03, 0.035], [0.55, 0.09, 0.08], [0.85, 0.79, 0.66], [0.8, 0.72, 0.6], [0.26, 0.02, 0.03], [0.74, 0.45, 0.4]];
  const putBit = (i) => { const b = B[i]; _m.compose(b.p, b.q, b.sz); bits.setMatrixAt(i, _m); };
  /** Throw one bit from `at` with velocity (vx, vy, vz); it falls to `floor`. */
  const bit = (at, vx, vy, vz, floor, size) => {
    const i = nextBit; nextBit = (nextBit + 1) % GORE.bits;
    const c = BIT_COLOURS[Math.floor(Math.random() * BIT_COLOURS.length)], bone = c[0] > 0.7 && c[1] > 0.6, k = rand(0.85, 1.15);
    // (bone is a flat shard; meat a lump)
    const sz = bone ? new THREE.Vector3(size * rand(0.9, 1.5), size * rand(0.25, 0.45), size * rand(0.7, 1.2)) : new THREE.Vector3(size * rand(0.7, 1.2), size * rand(0.6, 1), size * rand(0.7, 1.2));
    const flat = Math.hypot(vx, vz), hit = api.wall && flat > 0.3 ? api.wall(at, _v.set(vx / flat, 0, vz / flat), 4) : null;
    B[i] = { p: new THREE.Vector3(at.x, at.y, at.z), v: new THREE.Vector3(vx, vy, vz), q: new THREE.Quaternion().setFromAxisAngle(_v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), rand(0, 6.28)),
      spin: new THREE.Quaternion().setFromAxisAngle(_v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), rand(0.15, 0.5)), sz, floor, wall: hit && hit.normal.y < 0.7 ? Math.max(0, hit.dist - size * 2) : null, gone: 0, rest: false, bounced: false };
    bits.setColorAt(i, _c.setRGB(c[0] * k, c[1] * k, c[2] * k, THREE.SRGBColorSpace)); bits.instanceColor.needsUpdate = true;
    putBit(i); bits.instanceMatrix.needsUpdate = true; moving++;
  };
  const caved = [];                                                 // the shapes of heads that have been pressed in (theirs alone: freed with the place)
  const putStain = (i) => { const s = S[i]; _m.compose(_v.set(s.x, s.y, s.z), s.q, _s.set(s.r * s.sx, s.r * s.sy, 1)); stains.setMatrixAt(i, _m); stains.instanceMatrix.needsUpdate = true; };
  /** Put a mark in the list (a pool in its own places), of one of the four shapes, lying as `q` says. */
  const mark = (o, pool = false) => {
    let i;
    if (o.color) { i = GORE.pools + GORE.stains + nextOther; nextOther = (nextOther + 1) % GORE.others; }
    else if (pool) { i = nextPool; nextPool = (nextPool + 1) % GORE.pools; } else { i = GORE.pools + next; next = (next + 1) % GORE.stains; }
    if (!o.color) { if (!S[i]) marks++; else if (S[i].wall) onWalls--; }
    if (o.wall) onWalls++;
    S[i] = o; cells.setX(i, o.cell); cells.needsUpdate = true;
    // (Dark, as blood is once it is out: a pool darker still. The numbers are colours as seen, not as lit.)
    const k = pool ? rand(0.62, 0.78) : rand(0.8, 1.2); if (o.color) _c.setRGB(...o.color); else _c.setRGB(0.4 * k, 0.032 * k, 0.03 * k, THREE.SRGBColorSpace); stains.setColorAt(i, _c); stains.instanceColor.needsUpdate = true;
    putStain(i);
    return i;
  };
  // (A flat mark's own "up the picture" is turned to point along (dx, dz) on the ground.)
  const lying = (dx, dz) => new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(-dx, -dz)).multiply(_flat);
  /** Drops from a stump or a severed part, thrown along its own way out. */
  const pump = (e, n, speed) => {
    e.obj.updateWorldMatrix(true, false);
    const at = e.obj.getWorldPosition(_v2), dir = _v3.set(0, 0, 1).transformDirection(e.obj.matrixWorld);
    const floor = api.ground ? api.ground(at.x, at.y, at.z) : at.y - 1;
    n = Math.min(n, MAX - D.length);
    for (let i = 0; i < n; i++) {
      const sp = rand(speed[0], speed[1]);
      D.push({ p: new THREE.Vector3(at.x, at.y, at.z), v: new THREE.Vector3(dir.x * sp + rand(-0.35, 0.35), dir.y * sp + e.up * rand(0.6, 1.3), dir.z * sp + rand(-0.35, 0.35)), r: rand(...GORE.size) * 0.6, floor });
    }
  };
  /** A raw end on `parent` at `pos`, facing `axis` (both in the parent's own space), `r` thick. */
  const rawEnd = (parent, pos, axis, r, pit = false) => {
    const m = new THREE.Mesh((pit ? pitGeos : stumpGeos)[Math.floor(Math.random() * 3)], stumpMat); m.userData.stump = true;
    m.position.copy(pos); m.quaternion.setFromUnitVectors(Z, _v.copy(axis).normalize()).multiply(_q.setFromAxisAngle(Z, rand(0, 6.283))); m.scale.setScalar(r / (parent.getWorldScale(_s).x || 1));     // (the skeleton may have a scale of its own)
    parent.add(m); return m;
  };
  const api = {
    /** What is only there once somebody is hurt, handed to `stand` while a place loads (src/ready.js). */
    ready(stand) { stand(capMat, capGeo); stand(stumpMat, stumpGeos[0]); stand(woundMat, woundBlot); },
    on: true,
    get flying() { return D.length; }, get marks() { return marks; }, get wallMarks() { return onWalls; }, get lying() { return pieces.length; }, get stains() { return S.slice(0, GORE.pools + GORE.stains); }, get others() { return S.slice(GORE.pools + GORE.stains).filter(Boolean); }, get pumping() { return E.length; }, get bits() { return B.filter(Boolean).length; }, get bitsFlying() { return B.filter((b) => b && !b.rest).length; }, get wounds() { return everyWound.filter(([m]) => m.parent).length; },
    /** How to find the ground under a point: (x, y, z) => its height. Set by the game for each place. */
    ground: null,
    /** Where a falling drop comes down: (x, y, z) => { y, wet } (D-108: the water's surface off an edge). */
    land: null,
    /** (tests) How many drops and bits went into the water. */
    sank: 0,
    /** (tests) Where the marks on the ground and walls are: [{ x, y, z, wall }]. */
    markList: () => S.filter((o) => o && !o.color).map((o) => ({ x: o.x, y: o.y, z: o.z, wall: !!o.wall })),
    /** How to find a wall or a still thing along a line: (from, dir, reach) => { point, normal, dist } or null. Set by the game for each place. */
    wall: null,
    /** A sound made by blood: (kind, at, loudness, reach). Set by the game. */
    heard: null,
    /** Drops thrown from a wound at `at`, by something that came along `dir`; they fall to `floor` (its height).
     *  What is behind the wound, within a few steps, is sprayed too. */
    burst(at, dir, n, floor) {
      if (!api.on) return 0;
      const m = mists[mistN++ % mists.length], big = Math.min(1.4, n / GORE.drops);
      m.position.set(at.x, at.y, at.z); m.userData.t = GORE.mist.time; m.userData.w = GORE.mist.size * (0.5 + 0.5 * big); m.visible = true;
      api.spray(at, dir, big);
      n = Math.min(Math.round(n), MAX - D.length);
      for (let i = 0; i < n; i++) {
        // Most go on the way the blow was going, some come back, all spread and go up a little.
        const along = Math.random() < 0.7 ? rand(0.2, 1) : -rand(0.2, 0.7), sp = rand(...GORE.speed);
        D.push({ p: new THREE.Vector3(at.x, at.y, at.z), v: new THREE.Vector3(dir.x * along + rand(-0.6, 0.6), rand(0.1, 0.9), dir.z * along + rand(-0.6, 0.6)).normalize().multiplyScalar(sp), r: rand(...GORE.size), floor });
      }
      return n;
    },
    /** Blood on the wall, the door or the furniture behind a wound: a few marks where lines from the wound meet it,
     *  bigger the nearer it is, some running down. Returns how many. */
    spray(at, dir, big = 1) {
      if (!api.on || !api.wall) return 0;
      const W = GORE.wall, n = Math.round(W.marks[0] + (W.marks[1] - W.marks[0]) * Math.min(1, big) * Math.random()); let made = 0;
      for (let i = 0; i < n; i++) {
        const yaw = rand(-0.42, 0.42), c = Math.cos(yaw), s = Math.sin(yaw), d = _v.set(dir.x * c - dir.z * s, rand(-0.28, 0.32), dir.x * s + dir.z * c).normalize();
        const hit = api.wall(at, d, W.reach); if (!hit || hit.normal.y > 0.7 || hit.dist < 0.12) continue;      // (the ground has its own marks, from the drops)
        const nrm = _v2.set(hit.normal.x, hit.normal.y, hit.normal.z).normalize(), near = 1 - hit.dist / W.reach, runs = Math.random() < 0.4;
        // The picture's own up is the wall's up; it faces out of the wall.
        const up = _v3.copy(UP).addScaledVector(nrm, -nrm.y); if (up.lengthSq() < 1e-4) up.set(1, 0, 0); up.normalize();
        const q = new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(new THREE.Vector3().crossVectors(up, nrm), up, nrm));
        if (!runs) q.multiply(_q.setFromAxisAngle(Z, rand(0, 6.283)));
        const r = rand(...W.size) * (0.55 + 0.75 * near), tall = runs ? rand(...W.run) * (0.6 + 0.6 * near) / 2 : r, lift = 0.012 + (next % 40) * 0.0002;
        mark({ x: hit.point.x + nrm.x * lift, y: hit.point.y + nrm.y * lift - (runs ? tall * 0.55 : 0), z: hit.point.z + nrm.z * lift, r: 1, R: 0, rate: 0, q, sx: runs ? Math.max(r, tall * 0.5) : r, sy: tall, cell: runs ? 3 : Math.random() < 0.5 ? 0 : 2, wall: true });
        made++;
      }
      return made;
    },
    /** A mark on the ground at (x, floor, z), of radius r; grown to R over `grow` seconds if R is given (a pool). */
    stain(x, floor, z, r, R = 0, grow = 0) {
      if (!api.on) return -1;
      const pool = R > 0, i0 = pool ? nextPool : GORE.pools + next;
      return mark({ x, y: floor + 0.012 + i0 * 0.00012, z, r, R, rate: R > r && grow > 0 ? (R - r) / grow : 0, q: lying(rand(-1, 1), rand(-1, 1)), sx: pool ? rand(0.9, 1.15) : rand(0.8, 1.25), sy: 1, cell: pool || Math.random() < 0.7 ? 0 : 2 }, pool);
    },
    /** A flat picture on whatever faces `n` at `p`: turned any way, or with its own up the wall's up. */
    face(n, turn = null) { const nrm = _v2.set(n.x, n.y, n.z).normalize(), up = _v3.copy(UP).addScaledVector(nrm, -nrm.y); if (up.lengthSq() < 1e-4) up.set(1, 0, 0); up.normalize(); const q = new THREE.Quaternion().setFromRotationMatrix(_m.makeBasis(new THREE.Vector3().crossVectors(up, nrm), up.clone(), nrm.clone())); return turn == null ? q : q.multiply(_q.setFromAxisAngle(Z, turn)); },
    /** A round has gone into something that does not move (D-138): its hole, `r` across the chipped edge. */
    hole(p, n, r = 0.036) { const l = Math.hypot(n.x, n.y, n.z) || 1, lift = 0.006 + (nextOther % 40) * 0.0002; api.holes = (api.holes || 0) + 1; return mark({ x: p.x + n.x / l * lift, y: p.y + n.y / l * lift, z: p.z + n.z / l * lift, r, R: 0, rate: 0, q: api.face(n, rand(0, 6.283)), sx: rand(0.85, 1.15), sy: rand(0.85, 1.15), cell: 4, color: [1, 1, 1], wall: false }); },
    /** What a fire leaves: the ground black under it (n: up), or soot up the wall it burned against, from `p` at its foot, `w` wide and `h` high. It comes as the fire burns: over `grow` seconds. */
    soot(p, n, w, h = 0, grow = 0) {
      const lift = 0.008 + (nextOther % 40) * 0.00025, up = h > 0; api.sooty = (api.sooty || 0) + (up ? 1 : 0);
      return mark({ x: p.x + n.x * lift, y: p.y + n.y * lift + (up ? h * 0.42 : 0), z: p.z + n.z * lift, r: grow ? 0.35 : 1, R: 1, rate: grow ? 0.65 / grow : 0, q: api.face(n, up ? rand(-0.06, 0.06) : rand(0, 6.283)), sx: w / 2 * rand(0.9, 1.15), sy: (up ? h : w) / 2, cell: up ? 6 : 5, color: [1, 1, 1], wall: false });
    },
    /** Somebody has dragged themselves over this, bleeding: a long smear the way they go (`yaw`). */
    smear(x, floor, z, yaw, r) { if (!api.on) return -1; return mark({ x, y: floor + 0.012 + (GORE.pools + next) * 0.00012, z, r, R: 0, rate: 0, q: lying(Math.sin(yaw), Math.cos(yaw)), sx: rand(0.7, 1), sy: rand(2, 2.9), cell: Math.random() < 0.75 ? 0 : 2 }); },
    /** The mark of a drop that came down going (vx, vz) along the ground: thrown out along its way if it came in low. */
    streak(x, floor, z, r, vx, vz, low) {
      if (!api.on) return -1;
      if (low < 0.55) return api.stain(x, floor, z, r);
      const l = Math.hypot(vx, vz) || 1;
      return mark({ x, y: floor + 0.012 + (GORE.pools + next) * 0.00012, z, r, R: 0, rate: 0, q: lying(vx / l, vz / l), sx: rand(0.55, 0.8), sy: Math.min(3.2, 1.2 + low * 0.9), cell: 1 });
    },
    /** The blood that spreads under a body lying at (x, floor, z). */
    // (`old`: it spread long ago, under a body that was here before you came back: full size at once. D-119.)
    pool(x, floor, z, old = false) { const R = rand(...GORE.pool.radius); return old ? api.stain(x, floor, z, R * 0.98, R, 1) : api.stain(x, floor, z, 0.1, R, GORE.pool.grow); },
    /**
     * The marks a round leaves on a body: blood where it went in and, bigger and running, where it came out. The
     * places are found on the body's own shape as it is posed this instant (a line through it along the round's way),
     * and each mark is fixed to the nearest bone so that it moves with them. A round that passes beside the shape,
     * inside the space the body takes up, leaves none. `at` is where it landed, `dir` the way it was going.
     * Returns how many marks that body now carries.
     */
    wound(npc, at, dir, part = 'body') {
      if (!api.on || !npc?.obj?.traverse) return 0;
      const K = (npc._gore ??= (() => { const bones = [], skins = [], rigid = []; npc.obj.traverse((o) => { if (o.isBone) bones.push(o); else if (o.isSkinnedMesh) skins.push(o); else if (o.isMesh && !o.userData.stump && !o.userData.wound) rigid.push(o); }); return { bones, skins, rigid }; })());
      if (!K.bones.length) return 0;
      npc.obj.updateWorldMatrix(true, true);
      const d = _v.set(dir.x, 0, dir.z).normalize().clone(), from = new THREE.Vector3(at.x, at.y, at.z).addScaledVector(d, -0.7), hits = [];
      caster.set(from, d); caster.near = 0; caster.far = 1.6;
      // (Both faces of the skin count for this one look, so that the way out is found as well as the way in.)
      for (const m of [...K.skins, ...K.rigid]) {
        if (!m.visible || m.scale.x < 0.01) continue;
        const mats = Array.isArray(m.material) ? m.material : [m.material], was = mats.map((x) => x.side);
        for (const x of mats) x.side = THREE.DoubleSide;
        if (m.isSkinnedMesh) { m.skeleton.update(); m.boundingBox = null; m.computeBoundingSphere(); }      // (as they stand now: with their bones as they were last drawn, they were left out of the picture until they moved)
        caster.intersectObject(m, false, hits);
        mats.forEach((x, i) => { x.side = was[i]; });
      }
      if (!hits.length) return (npc._wounds || []).length;
      hits.sort((a, b) => a.distance - b.distance);
      const list = (npc._wounds ??= []);
      const put = (p, out, geo, w, h, drop) => {
        // The nearest bone to the place (measured to the bone's own length, joint to joint).
        let best = null, bd = 1e9;
        for (const b of K.bones) {
          if (b.scale.x < 0.01) continue;                            // (a part that has been taken off)
          const a = _v2.setFromMatrixPosition(b.matrixWorld), kid = b.children.find((c) => c.isBone), e = kid ? _v3.setFromMatrixPosition(kid.matrixWorld) : a;
          const ab = _s.subVectors(e, a), l2 = ab.lengthSq(), t = l2 > 1e-6 ? Math.max(0, Math.min(1, (p.x - a.x) * ab.x / l2 + (p.y - a.y) * ab.y / l2 + (p.z - a.z) * ab.z / l2)) : 0;
          const dd = Math.hypot(a.x + ab.x * t - p.x, a.y + ab.y * t - p.y, a.z + ab.z * t - p.z);
          if (dd < bd) { bd = dd; best = b; }
        }
        if (!best) return;
        const m = new THREE.Mesh(geo, woundMat), k = 1 / (best.getWorldScale(_s).x || 1);
        const up = _v3.copy(UP).addScaledVector(out, -out.y); if (up.lengthSq() < 1e-4) up.set(1, 0, 0); up.normalize();
        _q.setFromRotationMatrix(_m.makeBasis(new THREE.Vector3().crossVectors(up, out), up, out));
        // (A hair off the skin; a mark with runs hangs down from the hole.)
        const w0 = p.clone().addScaledVector(out, 0.006).addScaledVector(up, -drop);
        m.position.copy(best.worldToLocal(w0)); m.quaternion.copy(best.getWorldQuaternion(_q2).invert().multiply(_q)); m.scale.set(w * k, h * k, k); m.userData.wound = true; m.renderOrder = 3;
        best.add(m); list.push(m); everyWound.push([m, list]);
      };
      const big = npc.kindName ? 0.8 : npc.scale || 1, first = hits[0], last = hits[hits.length - 1];
      put(first.point, d.clone().negate(), woundBlot, rand(0.028, 0.04) * big, rand(0.028, 0.04) * big, 0);                 // where it went in: facing whoever fired
      // (And it soaks into whatever they have on round it, D-137.)
      { const P = npc.kindName ? {} : bodyParts(npc), soak = (h, r, run) => { if (h.object === P.head || h.object === P.body) markBody(npc, h.object === P.head ? 'head' : 'body', h.point, { kind: BLOOD, r: r * big, k: 0.95, run, soak: 1 }); }; soak(first, 0.034, 0.1); if (last.distance - first.distance > 0.04) soak(last, 0.055, 0.18); bleedOn(npc); }
      if (last.distance - first.distance > 0.04) { const h = rand(0.085, 0.12) * big; put(last.point, d, woundRun, rand(0.05, 0.065) * big, h, h * 0.56); }   // where it came out: bigger, and it runs
      while (list.length > GORE.wounds) list.shift().removeFromParent();
      // (and never more in the place than it may have: the oldest anywhere goes)
      for (let i = everyWound.length - 1; i >= 0; i--) if (!everyWound[i][0].parent) everyWound.splice(i, 1);
      while (everyWound.length > GORE.woundsAll) { const [m, of] = everyWound.shift(); m.removeFromParent(); const k = of.indexOf(m); if (k >= 0) of.splice(k, 1); }
      return list.length;
    },
    /**
     * A killing round to the head (D-090; Matt, Dec 18: "it should actually either explode like it might in real life
     * or cave in", and "the face should also look gross as well"). From close to it mostly bursts: the head is gone,
     * bits of bone and meat fly and lie where they fall, and the neck is a raw end that pumps. From further off, or
     * by chance, it caves in: the round's way in and its bigger way out are pressed into the head's own shape, raw
     * flesh shows in both, blood runs down the face and the back of the head, and a few bits go out of the back.
     * A head already caved in bursts when it is hit again. `at` is where the round landed, `dir` the way it was
     * going, `dist` how far it came. Returns 'burst', 'cave' or null (no head to hit).
     */
    // blunt (D-137): something heavy in the hand. It never bursts a head: it presses it in where it landed, and further with each blow after that.
    head(npc, at, dir, dist = 0, floor = null, { blunt = false } = {}) {
      if (!api.on || npc.severed?.head) return null;
      const bones = {}; npc.obj.traverse((o) => { if (o.isBone) bones[o.name] = o; });
      const b = bones.Head; if (!b) return null;
      npc.obj.updateWorldMatrix(true, true);
      const kids = b.children.filter((c) => !c.isBone && c.visible && !c.userData.stump && !c.userData.wound), box = new THREE.Box3();
      for (const k of kids) box.expandByObject(k);
      if (box.isEmpty()) return null;
      const H = GORE.head, mid = box.getCenter(new THREE.Vector3()), size = box.getSize(new THREE.Vector3()), big = npc.scale || 1;
      const d = new THREE.Vector3(dir.x, 0, dir.z).normalize(), fl = floor ?? (api.ground ? api.ground(mid.x, mid.y, mid.z) : mid.y - 1.6);
      const burst = !blunt && (npc.caved || Math.random() < (dist < H.near ? H.burst[0] : H.burst[1]));
      if (blunt && (npc.dents = (npc.dents || 0) + 1) > 4) { api.burst(at, d, GORE.drops * 0.4, fl); return null; }
      const fling = (n, from, cone) => { for (let i = 0; i < n; i++) { const sp = rand(...H.speed), a = rand(-cone, cone), c = Math.cos(a), sn = Math.sin(a), along = rand(0.25, 1);
        bit({ x: from.x + rand(-0.05, 0.05), y: from.y + rand(-0.05, 0.06), z: from.z + rand(-0.05, 0.05) }, (d.x * c - d.z * sn) * sp * along, rand(0.4, 3.2), (d.x * sn + d.z * c) * sp * along, fl, rand(...H.size) * big); } };
      if (burst) {
        // Gone: what was the head (and whatever was on it) is not drawn; the neck is a raw end.
        for (const k of [...b.children]) { if (k.userData.wound || k.userData.stump) k.removeFromParent(); else if (!k.isBone) k.visible = false; }
        const out = b.position.clone().normalize().applyQuaternion(b.quaternion.clone().invert()); if (out.lengthSq() < 0.5) out.set(0, 1, 0);
        const stump = rawEnd(b, new THREE.Vector3(), out, THICK.Head * 1.2 * big);
        (npc.severed ??= {}).head = true; npc.burst = true;
        E.push({ obj: stump, kind: 'spurt', until: now + GORE.spurt.time, span: GORE.spurt.time, next: now + 0.05, every: GORE.spurt.every, up: 1 });
        // (Mostly on the way the round was going, some every way: nothing stays where the head was.)
        fling(Math.round(H.bits * 0.7), mid, 0.9); fling(Math.round(H.bits * 0.3), mid, 3.14);
        api.burst(mid, d, GORE.drops * 1.6, fl); api.spray(mid, d, 1.4);
        return 'burst';
      }
      // Caved in. The head's own shape, a copy that is this person's alone, pressed in where the round went in and
      // (wider and deeper) where it came out.
      const head = kids.find((k) => k.isMesh && k.name === 'head') || kids.find((k) => k.isMesh);
      const inAt = blunt ? new THREE.Vector3(at.x, at.y, at.z).sub(mid).setLength(size.z * 0.42).add(mid) : new THREE.Vector3(mid.x - d.x * size.z * 0.42, Math.max(box.min.y + size.y * 0.45, Math.min(box.max.y - size.y * 0.12, at?.y ?? mid.y)), mid.z - d.z * size.z * 0.42);
      const outAt = blunt ? inAt : new THREE.Vector3(mid.x + d.x * size.z * 0.42, inAt.y + 0.01, mid.z + d.z * size.z * 0.42);
      if (head?.geometry?.attributes?.position) {
        const g = head.geometry.clone(), pos = g.attributes.position, k = 1 / (head.getWorldScale(_s).x || 1), c = head.worldToLocal(mid.clone());
        const dents = blunt ? [[head.worldToLocal(inAt.clone()), rand(...H.crush[0]) * big * k, rand(...H.crush[1]) * big * k]] : [[head.worldToLocal(inAt.clone()), H.dent[0] * big * k, H.dent[1] * big * k], [head.worldToLocal(outAt.clone()), H.dent[2] * big * k, H.dent[3] * big * k]];
        // (A head lying on its side, as a limp body's does, is not the shape the places above were reckoned for: a dent
        // that would touch nothing is moved to the head's nearest point, D-119.)
        for (const dn of dents) { let near = Infinity, at = -1; for (let i = 0; i < pos.count; i++) { const dd = _v.fromBufferAttribute(pos, i).distanceTo(dn[0]); if (dd < near) { near = dd; at = i; } }
          if (near > dn[1] * 0.5 && at >= 0) dn[0].fromBufferAttribute(pos, at); }
        for (let i = 0; i < pos.count; i++) {
          _v.fromBufferAttribute(pos, i);
          for (const [p, R, deep] of dents) { const dd = _v.distanceTo(p); if (dd >= R) continue;
            // (ragged: each point goes in by its own amount)
            const h = Math.sin(_v.x * 931.7 + _v.y * 517.3 + _v.z * 713.9) * 43758.5453, u = 1 - (dd / R) ** 2; _v.addScaledVector(_v2.copy(c).sub(_v).normalize(), deep * u * (0.65 + 0.7 * (h - Math.floor(h)))); }
          pos.setXYZ(i, _v.x, _v.y, _v.z);
        }
        pos.needsUpdate = true; g.computeVertexNormals(); head.geometry = g; head.userData.lods = [g, g]; caved.push(g);
      }
      npc.caved = true;
      if (blunt) {
        const way = inAt.clone().sub(mid).normalize(), q = b.getWorldQuaternion(_q2).invert(), sunk = inAt.clone().addScaledVector(way, -H.crush[1][0] * 1.25 * big);
        E.push({ obj: rawEnd(b, b.worldToLocal(sunk), way.clone().applyQuaternion(q), rand(0.032, 0.04) * big, true), kind: 'drip', until: now + GORE.drip.time, span: GORE.drip.time, next: now + 0.04, every: GORE.drip.every, up: 0.15 });
        for (let i = 0; i < 5; i++) { const sp = rand(...H.speed) * 0.8, a = rand(0, 6.283); bit({ x: inAt.x, y: inAt.y, z: inAt.z }, Math.cos(a) * sp * 0.6 + d.x * sp * 0.5, rand(0.6, 2.4), Math.sin(a) * sp * 0.6 + d.z * sp * 0.5, fl, rand(...H.size) * big * 0.8); }
        api.burst(inAt, d, GORE.drops * 0.7, fl); return 'cave';
      }
      // Raw flesh in both, and a little of it thrown out of the back.
      const local = (p, axis, r) => { const q = b.getWorldQuaternion(_q2).invert(); return rawEnd(b, b.worldToLocal(p.clone()), axis.clone().applyQuaternion(q), r * big, true); };
      local(inAt.clone().addScaledVector(d, H.dent[1] * 0.75 * big), d.clone().negate(), H.pit[0]);
      const back = local(outAt.clone().addScaledVector(d, -H.dent[3] * 0.7 * big), d, H.pit[1]);
      E.push({ obj: back, kind: 'drip', until: now + GORE.drip.time * 1.6, span: GORE.drip.time * 1.6, next: now + 0.04, every: GORE.drip.every, up: 0.15 });
      // Blood down the face and the back of the head: the marks a round leaves, three times over, a little apart.
      for (const [dy, turn] of [[0.0, 0], [0.035, 0.5], [-0.03, -0.45]]) { const c2 = Math.cos(turn), s2 = Math.sin(turn); api.wound(npc, { x: mid.x, y: inAt.y + dy * big, z: mid.z }, { x: d.x * c2 - d.z * s2, z: d.x * s2 + d.z * c2 }, 'head'); }
      fling(Math.round(H.bits * 0.35), outAt, 0.6);
      api.burst(outAt, d, GORE.drops * 1.1, fl);
      return 'cave';
    },
    /**
     * Take a part off a person: 'head', 'leftArm', 'rightArm' (at the elbow), 'leftLeg', 'rightLeg' (at the knee); a
     * second time for the same arm or leg takes what is left of it, at the shoulder or the hip.
     * The part is cut from their own shape as it is posed this instant, and becomes a loose thing in `area` that
     * falls, rolls, and can be carried like any other. Both raw ends show flesh and bone; the one on the body pumps
     * blood for a few seconds and the part drips as it flies. Returns the loose thing, or null (already gone, or no
     * such part).
     */
    sever(npc, part, dir, area) {
      const beast = !!npc.kindName, LOW = beast ? DOG_CUT : CUT, HIGH = beast ? DOG_CUT_HIGH : CUT_HIGH; if (!api.on || !LOW[part]) return null;
      if (part.endsWith('Arm')) { if (part === 'rightArm') npc.letGoOf?.(); npc.fisted?.(false); }       // (what it held falls by itself, and the part has its own hand: D-133)
      const gone = npc.severed?.[part], high = !!gone && !!HIGH[part] && !npc.severed[part + 'High'];
      if (gone && !high) return null;
      const name = high ? HIGH[part] : LOW[part];
      const bones = {}; let body = null;
      npc.obj.traverse((o) => { if (o.isBone) bones[o.name] = o; else if (o.isSkinnedMesh && !body) body = o; });
      const b = bones[name]; if (!b || !body) return null;
      npc.obj.updateWorldMatrix(true, true); body.updateMatrixWorld(true); body.skeleton.update();       // (the skin's own frame too: it is brought up to date only when it is drawn)
      const cut = b.getWorldPosition(new THREE.Vector3()), piece = new THREE.Group(), box = new THREE.Box3(), center = new THREE.Vector3();
      const r = thickOf(name) * (npc.scale || 1), big = npc.scale || 1;
      // The piece's own axes (D-122): y along the limb from the cut to its far end (for a head, up), so that it is a
      // long thin thing that lies and is held as one, whichever way it was turned when it came off.
      const turn = new THREE.Quaternion(), back = new THREE.Quaternion(), along = new THREE.Vector3(0, 1, 0);
      let own = null, hold = null; const paints = [], paint = (m) => { const n = sameMarks(m, samePaint(m)); if (n !== m) paints.push(n); return n; };
      if (part === 'head' && !beast) {
        markBody(npc, 'head', cut, { kind: BLOOD, r: 0.062 * big, k: 1, run: 0.05, soak: 1 });
        // The head (and whatever is on it: a hat, glasses, the blood of an earlier wound) is a rigid thing on the neck's last bone: it is lifted off whole.
        const kids = b.children.filter((c) => !c.isBone && c.visible && !c.userData.stump);
        if (!kids.length) return null;
        const hi = body.skeleton.bones.indexOf(b);
        if (hi >= 0) turn.copy(b.getWorldQuaternion(_q2)).multiply(_q.setFromRotationMatrix(_m.copy(body.skeleton.boneInverses[hi]).invert()).invert()).normalize();
        back.copy(turn).invert(); const flat = new THREE.Matrix4().makeRotationFromQuaternion(back), one = new THREE.Box3();
        for (const k of kids) if (!k.userData.wound && k.geometry) { if (!k.geometry.boundingBox) k.geometry.computeBoundingBox(); box.union(one.copy(k.geometry.boundingBox).applyMatrix4(_m.multiplyMatrices(flat, k.matrixWorld))); }
        if (box.isEmpty()) return null;
        const mid = box.getCenter(new THREE.Vector3()); center.copy(mid).applyQuaternion(turn); box.translate(mid.clone().negate());
        for (const k of kids) { const c = k.clone(); _m.multiplyMatrices(flat, k.matrixWorld); _m.elements[12] -= mid.x; _m.elements[13] -= mid.y; _m.elements[14] -= mid.z; _m.decompose(c.position, c.quaternion, c.scale); if (c.material && !Array.isArray(c.material)) c.material = paint(c.material); piece.add(c); k.visible = false; }
        // (By the hair, from above.)
        hold = { at: [0, box.max.y, 0], palm: [0, 1, 0], fingers: [0, 0, -1], tube: -0.012, pose: 'grip', off: 0, along: 0.095, turn: 0.3 };
      } else {
        // A limb: the body's skin that hangs on the bones below the cut, where it is now, cut off clean across the
        // joint. (D-122: only triangles that hung wholly below it were taken, which left the sleeve in ribbons.)
        const kid = beast ? bones[part === 'head' ? 'head' : name.replace(/Lwr|Upr/, 'Foot')] : b.children.find((c) => c.isBone), far = kid ? kid.getWorldPosition(new THREE.Vector3()) : cut.clone().add(UP); along.copy(far).sub(cut).normalize();
        // (Its front: the way the foot points; for an arm, the back of the hand.)
        const toe = name.startsWith('calf') ? bones[name.replace('calf', 'ball')] || bones[name.replace('calf', 'ball_leaf')] : null, side = new THREE.Vector3();
        if (toe) side.copy(far).sub(toe.getWorldPosition(_v)); else side.set(name.endsWith('_l') ? 1 : -1, 0, 0).applyQuaternion((kid || b).getWorldQuaternion(_q));
        side.addScaledVector(along, -side.dot(along)); if (side.lengthSq() < 1e-6) side.set(along.y, -along.x, 0); side.normalize();
        turn.setFromRotationMatrix(_m.makeBasis(side, along, new THREE.Vector3().crossVectors(side, along))); back.copy(turn).invert();
        const set = new Set(); b.traverse((o) => { const i = body.skeleton.bones.indexOf(o); if (i >= 0) set.add(i); });
        const g = body.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, uv = g.attributes.uv, idx = g.index, nv = g.attributes.position.count;
        const inPart = new Uint8Array(nv);           // (below the cut, by the bone each point hangs on most)
        for (let v = 0; v < nv; v++) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; best = si.getComponent(v, k); } } inPart[v] = set.has(best) ? 1 : 0; }
        const pos = [], uvs = [], nt = idx ? idx.count : nv, grip = kid && !beast && !b.name.startsWith('upperarm') && !b.name.startsWith('thigh') ? RAG_GRIP(name) : null, end = far.distanceTo(cut), thick = beast ? 9 : (THICKEST[name.replace(/_[lr]$/, '')] || 0.09) * big;
        // (A corner in the piece's own axes, from the cut. Near the cut the cloth is drawn in to the raw end, so no one
        // sees into an empty sleeve; where a hand goes round it, it is drawn in to that.)
        const corner = (v) => { body.getVertexPosition(v, _v).applyMatrix4(body.matrixWorld).sub(cut).applyQuaternion(back); return [_v.x, _v.y, _v.z, uv ? uv.getX(v) : 0, uv ? uv.getY(v) : 0]; };
        const draw = (c) => {
          const R = Math.hypot(c[0], c[2]); let to = R;
          // (The tail of a coat hangs on the leg's bones too, and is all there is of the leg behind it: it is wrapped round.)
          if (R > thick) { const u = grip ? Math.min(1, Math.max(0, (end - 0.02 * big - c[1]) / (0.06 * big))) : 1; to += (thick + (R - thick) * 0.08 - R) * u; }
          if (c[1] < 0.06 * big && to > r) { const u = Math.max(0, c[1] / (0.06 * big)); to = r + (to - r) * u * u * (3 - 2 * u); }
          if (grip) { const off = Math.abs(c[1] - end - grip.at * big), u = 1 - Math.min(1, Math.max(0, (off - grip.half) / grip.fade)), rg = grip.r * big; if (u > 0 && to > rg) to += (rg + (to - rg) * 0.1 - to) * u * u * (3 - 2 * u); }
          const k = R > 1e-5 ? to / R : 1; pos.push(c[0] * k, c[1], c[2] * k); box.expandByPoint(_v.set(c[0] * k, c[1], c[2] * k)); if (uv) uvs.push(c[3], c[4]);
        };
        for (let t = 0; t < nt; t += 3) {
          const t3 = [0, 1, 2].map((k) => (idx ? idx.getX(t + k) : t + k));
          if (!t3.some((v) => inPart[v])) continue;
          const poly = t3.map(corner), out = [];
          for (let k = 0; k < 3; k++) {
            const p = poly[k], q = poly[(k + 1) % 3];
            if (p[1] >= 0) out.push(p);
            if ((p[1] >= 0) !== (q[1] >= 0)) { const u = p[1] / (p[1] - q[1]); out.push(p.map((x, n) => x + (q[n] - x) * u)); }
          }
          for (let k = 2; k < out.length; k++) { draw(out[0]); draw(out[k - 1]); draw(out[k]); }
        }
        if (pos.length < 9) return null;
        const mid = box.getCenter(new THREE.Vector3()); center.copy(mid).applyQuaternion(turn).add(cut); box.translate(mid.clone().negate());
        for (let i = 0; i < pos.length; i += 3) { pos[i] -= mid.x; pos[i + 1] -= mid.y; pos[i + 2] -= mid.z; }
        own = new THREE.BufferGeometry(); own.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uvs.length) own.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); smooth(own);
        const m = new THREE.Mesh(own, paint(cleanPaint(body.material))); m.castShadow = true; piece.add(m);
        markThing(m, new THREE.Vector3(-mid.x, -mid.y + 0.01, -mid.z), { r: r * 1.9, run: 0.16, down: new THREE.Vector3(0, 1, 0) }, true);      // (soaked where it was cut)
        // A forearm or a shin is held in one hand, round the wrist or the ankle, the raw end up and away from you. (Whole
        // upper arms and thighs, too thick to go round, lie across both arms.)
        hold = grip ? { at: [-mid.x, end + grip.at * big - mid.y, -mid.z], palm: [1, 0, 0], fingers: [0, 0, 1], tube: grip.r * big, pose: 'round', off: 0, along: null, turn: 0, tilt: HELD_LIMB, reach: 0.44 } : { across: true, r: Math.max(0.04, (box.max.x - box.min.x) / 2) };
        b.scale.setScalar(0.0001);                                   // what is left of it on the body closes to nothing at the joint
      }
      // The two raw ends: on the body where it came off (facing out along the limb), and on the part (facing back).
      const top = part === 'head' && !beast, on = top ? b : b.parent;
      const out = top ? b.position.clone().normalize().applyQuaternion(b.quaternion.clone().invert()) : b.position.clone().normalize();
      if (out.lengthSq() < 0.5) out.set(0, 1, 0);
      const stump = rawEnd(on, top ? new THREE.Vector3() : b.position, out, r);
      markBody(npc, 'body', cut, { kind: BLOOD, r: r * 1.8, k: 1, run: 0.24, soak: 1 }); bleedOn(npc);
      const end = rawEnd(piece, cut.clone().sub(center).applyQuaternion(back), new THREE.Vector3(0, -1, 0), r * 0.95);
      piece.userData.hold = hold;
      (npc.severed ??= {})[high ? part + 'High' : part] = true;
      const size = box.getSize(new THREE.Vector3()), half = [Math.max(0.05, size.x * 0.45), Math.max(0.05, size.y * 0.45), Math.max(0.05, size.z * 0.45)];
      piece.name = beast ? (part === 'head' ? 'doghead' : 'dogleg') : part === 'head' ? 'head' : part.endsWith('Arm') ? 'arm' : 'leg';
      const d = area._addDynamic(`${piece.name}-${Date.now() % 100000}${pieces.length}`, piece, half, [center.x, center.y, center.z], { density: 0.9 });
      d.body.setRotation({ x: turn.x, y: turn.y, z: turn.z, w: turn.w }, true); piece.quaternion.copy(turn);
      d.gore = true; d.onRemove = () => { own?.dispose(); piece.traverse((o) => { if (o.material?.userData.mine) o.material.dispose(); }); paints.forEach((m) => m.dispose()); };
      const mass = d.body.mass();
      // (Up, on the way the round was going, and off to one side: not straight back to where the body will fall.)
      const off = (Math.random() < 0.5 ? -1 : 1) * rand(0.9, 1.7), fwd = rand(0.5, 1.3);
      d.body.applyImpulse({ x: (dir.x * fwd - dir.z * off) * mass, y: rand(1.8, 2.8) * mass, z: (dir.z * fwd + dir.x * off) * mass }, true);
      d.body.applyTorqueImpulse({ x: rand(-1, 1) * mass * 0.05, y: rand(-1, 1) * mass * 0.05, z: rand(-1, 1) * mass * 0.05 }, true);
      pieces.push({ d, area, born: now, pooled: false, still: 0 });
      // The stump pumps, weaker with each beat; the part leaves a trail as it flies.
      E.push({ obj: stump, kind: 'spurt', until: now + GORE.spurt.time, span: GORE.spurt.time, next: now + 0.05, every: GORE.spurt.every, up: 1 });
      E.push({ obj: end, kind: 'drip', until: now + GORE.drip.time, span: GORE.drip.time, next: now + 0.04, every: GORE.drip.every, up: 0.15 });
      while (pieces.length > GORE.pieces) { const old = pieces.shift(); old.area.removeLoose?.(old.d); }
      return d;
    },
    /** Somebody who lost these parts before (a body come back to, src/bodies.js): they are gone, and the ends raw, with no blood flying. */
    lose(npc, parts) {
      const bones = {}; npc.obj.traverse((o) => { if (o.isBone) bones[o.name] = o; }); npc.obj.updateWorldMatrix(true, true);
      const beast = !!npc.kindName, LOW = beast ? DOG_CUT : CUT, HIGH = beast ? DOG_CUT_HIGH : CUT_HIGH;
      for (const part of parts) {
        const high = part.endsWith('High'), p = high ? part.slice(0, -4) : part, name = high ? HIGH[p] : LOW[p], b = bones[name]; if (!b) continue; const big = npc.scale || 1, out = b.position.clone().normalize();
        if (p === 'head' && !beast) { for (const k of [...b.children]) if (!k.isBone) k.visible = false; rawEnd(b, new THREE.Vector3(), out.applyQuaternion(b.quaternion.clone().invert()), THICK.Head * 1.1 * big); }
        else { b.scale.setScalar(0.0001); rawEnd(b.parent, b.position, out, thickOf(name) * big); }
        (npc.severed ??= {})[part] = true; if (npc.sheet.limbs && p in npc.sheet.limbs) npc.sheet.limbs[p] = 0;
      }
    },
    /** A part that was in your hand as a club is a loose thing again (src/player.js, clubDown). */
    adopt(d, area) { pieces.push({ d, area, born: now, pooled: true, still: 0 }); while (pieces.length > GORE.pieces) { const old = pieces.shift(); old.area.removeLoose?.(old.d); } },
    /** Each frame: drops fall and leave their mark where they land; stumps pump; pools spread. */
    tick(dt) {
      now += dt;
      for (let i = E.length - 1; i >= 0; i--) {
        const e = E[i]; let root = e.obj; while (root.parent) root = root.parent;
        if (now > e.until || root !== scene || !api.on) { E.splice(i, 1); continue; }            // (its time is up, or what it was on has left the place)
        if (now < e.next) continue;
        e.next = now + e.every * rand(0.85, 1.2);
        const k = Math.max(0, (e.until - now) / e.span);
        if (e.kind === 'spurt') pump(e, Math.round(GORE.spurt.drops * (0.25 + 0.75 * k)), [GORE.spurt.speed[0] * (0.4 + 0.6 * k), GORE.spurt.speed[1] * (0.4 + 0.6 * k)]);
        else pump(e, 1, [0.1, 0.5]);
      }
      // A part that has come to rest lies in a little blood of its own.
      for (const P of pieces) {
        if (P.pooled || P.d.gone || now - P.born < 1) continue;
        const v = P.d.body.linvel(); P.still = Math.hypot(v.x, v.y, v.z) < 0.15 ? P.still + dt : 0;
        if (P.still > 0.5) { P.pooled = true; const t = P.d.body.translation(), floor = api.ground ? api.ground(t.x, t.y + 0.2, t.z) : t.y; if (api.on && t.y - floor < 0.4) { const R = rand(0.14, 0.26); mark({ x: t.x, y: floor + 0.013, z: t.z, r: 0.04, R, rate: R / 7, q: lying(rand(-1, 1), rand(-1, 1)), sx: rand(0.9, 1.15), sy: 1, cell: 0 }); } }
      }
      if (D.length) {
        for (let i = D.length - 1; i >= 0; i--) {
          const d = D[i]; d.v.y -= G * dt; d.p.addScaledVector(d.v, dt);
          if (d.p.y <= d.floor + 0.02 && d.v.y < 0) {
            // (Where it comes down, the ground may be a little higher or lower than under the one who bled.)
            // (Off an edge it falls on to whatever is below, D-108; into the water it is gone, leaving no mark in mid-air.)
            if (!d.sure && (api.land || api.ground)) { d.sure = true; const L = api.land ? api.land(d.p.x, d.floor + 0.3, d.p.z) : { y: api.ground(d.p.x, d.floor + 0.3, d.p.z) }; d.floor = L.y; d.wet = L.wet; if (d.p.y > d.floor + 0.02) continue; }
            if (d.wet) { api.sank++; D[i] = D[D.length - 1]; D.pop(); continue; }
            api.streak(d.p.x, d.floor, d.p.z, rand(...GORE.stain) * (0.6 + d.r * 39), d.v.x, d.v.z, Math.hypot(d.v.x, d.v.z) / Math.max(0.6, -d.v.y)); D[i] = D[D.length - 1]; D.pop();
          }
        }
        for (let i = 0; i < D.length; i++) {
          // (Each drop is drawn out along the way it is going: the faster, the longer.)
          const d = D[i], sp = d.v.length(); _q.setFromUnitVectors(UP, _v.copy(d.v).multiplyScalar(1 / (sp || 1)));
          const e = api.eye ? Math.max(0, Math.min(1, (d.p.distanceTo(api.eye) - GORE.near[0]) / (GORE.near[1] - GORE.near[0]))) : 1, r = d.r * e;
          _m.compose(d.p, _q, _s.set(r, r * (1 + Math.min(2.6, sp * GORE.long)), r)); drops.setMatrixAt(i, _m);
        }
        drops.count = D.length; drops.instanceMatrix.needsUpdate = true;
      } else if (drops.count) drops.count = 0;
      if (moving > 0) {
        moving = 0;
        for (let i = 0; i < B.length; i++) {
          const b = B[i]; if (!b || b.rest) continue;
          b.v.y -= G * dt; const sx = b.v.x * dt, sz = b.v.z * dt; b.p.x += sx; b.p.y += b.v.y * dt; b.p.z += sz; b.q.premultiply(b.spin);
          if (b.wall != null && (b.gone += Math.hypot(sx, sz)) >= b.wall) { b.v.x = b.v.z = 0; b.wall = null; }       // at a wall: it drops from there
          if (b.p.y <= b.floor + b.sz.y && b.v.y < 0) {
            if (!b.sure && (api.land || api.ground)) { b.sure = true; const L = api.land ? api.land(b.p.x, b.floor + 0.3, b.p.z) : { y: api.ground(b.p.x, b.floor + 0.3, b.p.z) }; b.floor = L.y; b.wet = L.wet; }
            if (b.wet && b.p.y <= b.floor) { api.sank++; b.rest = true; b.sz.setScalar(0); }       // (into the water: gone from sight)
            else if (b.p.y <= b.floor + b.sz.y) {
              b.p.y = b.floor + b.sz.y * 0.8;
              if (!b.bounced && b.v.y < -1.4) { b.bounced = true; b.v.y *= -0.28; b.v.x *= 0.45; b.v.z *= 0.45; api.stain(b.p.x, b.floor, b.p.z, rand(...GORE.stain) * 0.8); }
              else { b.rest = true; api.stain(b.p.x, b.floor, b.p.z, rand(...GORE.stain)); }
            }
          }
          putBit(i); if (!b.rest) moving++;
        }
        bits.instanceMatrix.needsUpdate = true;
      }
      for (let i = 0; i < S.length; i++) { const s = S[i]; if (s && s.rate && s.r < s.R) { s.r = Math.min(s.R, s.r + s.rate * dt); putStain(i); } }
      for (const m of mists) if (m.visible) { const u = m.userData; u.t -= dt; const k = Math.max(0, u.t / GORE.mist.time); m.scale.setScalar(u.w * (1.15 - k * 0.8)); m.material.opacity = 0.75 * k; if (u.t <= 0) m.visible = false; }
    },
    /** A new place: the blood of the last one is not in it. (Its severed parts and its bodies went with it.) */
    clear() { D.length = 0; S.length = 0; E.length = 0; everyWound.length = 0; next = 0; nextPool = 0; nextOther = 0; api.holes = 0; api.sooty = 0; marks = 0; onWalls = 0; drops.count = 0; wipe(); pieces.length = 0; for (const m of mists) m.visible = false;
      B.length = 0; nextBit = 0; moving = 0; noBits(); for (const g of caved) g.dispose(); caved.length = 0; },
  };
  return api;
}

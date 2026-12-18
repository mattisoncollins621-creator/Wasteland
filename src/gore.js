// Blood and severed limbs (D-081; Matt, Dec 17: "I don't mind if this game is gory"; his card: "Blood and limbs").
// Nothing here is bought or downloaded: blood is small drops and flat marks made in code, and a severed limb is cut
// from the character's own shape. How much blood a wound makes belongs to what made it (`gore` on an attack or a
// gun in src/combat.js: 1 for the revolver, a little for a heavy fist or a bite), so a blade or a shotgun added
// later says for itself how bloody it is (Matt: melee weapons "will need to cause more gore depending on the weapon").
import * as THREE from 'three';

/**
 * drops: how many drops a wound of gore 1 throws; speed: how fast, slowest to fastest (m/s); size: their radius (m).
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
 * bleed: how many seconds someone lives with a leg off, and with an arm off (soonest, latest).
 * wounds: marks kept on one body (the oldest go first); woundsAll: on all the bodies in a place together (each is a
 *   thing of its own to draw).
 * (D-086, Matt, Dec 18: twice the blood, parts off more often, blood on walls and on bodies, limbs off the living,
 * bodies that come apart, and gore on the parts themselves.)
 */
export const GORE = {
  drops: 36, speed: [1.1, 4.2], size: [0.012, 0.034], stains: 150, pools: 12, stain: [0.035, 0.09], mist: { size: 0.6, time: 0.35 },
  pool: { radius: [0.5, 0.8], grow: 9 }, sever: { head: 0.8, limb: 0.9, living: 0.4 }, pieces: 12,
  wall: { reach: 3.2, marks: [3, 8], size: [0.07, 0.19], run: [0.18, 0.42] },
  spurt: { time: 4.5, every: 0.42, drops: 9, speed: [1.6, 3.4] }, drip: { time: 1.8, every: 0.07 },
  bleed: { leg: [5, 9], arm: [14, 24] }, wounds: 8, woundsAll: 48,
};
const CUT = { head: 'Head', leftArm: 'lowerarm_l', rightArm: 'lowerarm_r', leftLeg: 'calf_l', rightLeg: 'calf_r' };
// (A second round into what is left of an arm or a leg takes the rest: at the shoulder, at the hip.)
const CUT_HIGH = { leftArm: 'upperarm_l', rightArm: 'upperarm_r', leftLeg: 'thigh_l', rightLeg: 'thigh_r' };
const THICK = { Head: 0.05, lowerarm: 0.042, upperarm: 0.05, calf: 0.058, thigh: 0.075 };      // how thick each is where it is cut (m)
const MAX = 320, G = 9.8, CELLS = 4;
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
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** One raw end, a unit across, facing +Z: the wet flesh, a darker ragged collar round it, the bone standing out of
 *  it, and blood on the skin behind the cut. (One shape with its colours in it: one thing to draw per stump.) */
function stumpGeometry() {
  // (Colours are given as seen and kept in the shape as lit.)
  const parts = [], paint = (geo, r0, g0, b0) => { const { r, g: g2, b } = _c.setRGB(r0, g0, b0, THREE.SRGBColorSpace), n = geo.attributes.position.count, col = new Float32Array(n * 3); for (let i = 0; i < n; i++) { col[i * 3] = r; col[i * 3 + 1] = g2; col[i * 3 + 2] = b; } geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(geo.toNonIndexed()); };
  paint(new THREE.SphereGeometry(1, 10, 7).scale(1, 1, 0.7), 0.45, 0.04, 0.04);
  paint(new THREE.SphereGeometry(1, 9, 5).scale(1.24, 1.24, 0.45).translate(0, 0, -0.28), 0.27, 0.025, 0.025);
  paint(new THREE.CylinderGeometry(0.3, 0.36, 0.95, 7).rotateX(Math.PI / 2).translate(0.05, -0.04, 0.5), 0.86, 0.8, 0.66);
  let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);
  // (the blood on the skin lies flat to it: thin outward, a hand wide round the limb, longer along it)
  for (let i = 0; i < 5; i++) { const a = rnd() * 6.2832, back = 0.4 + rnd() * 2.0; paint(new THREE.SphereGeometry(1, 6, 4).scale(0.1, 0.3 + rnd() * 0.3, 0.45 + rnd() * 0.6).rotateZ(a).translate(Math.cos(a) * 0.98, Math.sin(a) * 0.98, -back), 0.36, 0.03, 0.03); }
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
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshPhongMaterial({ color: 0x5e0809, ...wet }), MAX);
  drops.count = 0; drops.frustumCulled = false; drops.castShadow = false; scene.add(drops);
  const D = [];                                                     // { p, v, r, floor }
  // The marks, on the ground and on walls: flat pictures of blood, a hair off the surface, each one of four shapes.
  const splats = splatTexture();
  const stainMat = new THREE.MeshPhongMaterial({ map: splats, transparent: true, alphaTest: 0.04, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false, ...wet });
  stainMat.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float cell;')
      .replace('#include <uv_vertex>', `#include <uv_vertex>\n#ifdef USE_MAP\n  vMapUv = vec2((uv.x + cell) / ${CELLS}.0, uv.y);\n#endif`);
  };
  // (The first few places in the list are the pools under bodies, kept apart so that later drops do not use them up.)
  const ALL = GORE.pools + GORE.stains, plane = new THREE.PlaneGeometry(2, 2), cells = new THREE.InstancedBufferAttribute(new Float32Array(ALL), 1);
  plane.setAttribute('cell', cells);
  const stains = new THREE.InstancedMesh(plane, stainMat, ALL);
  const none = new THREE.Matrix4().makeScale(0, 0, 0), wipe = () => { for (let i = 0; i < ALL; i++) { stains.setMatrixAt(i, none); stains.setColorAt(i, _c.setRGB(0.3, 0.02, 0.02, THREE.SRGBColorSpace)); } stains.instanceMatrix.needsUpdate = true; stains.instanceColor.needsUpdate = true; };
  wipe(); stains.frustumCulled = false; scene.add(stains);
  stains.renderOrder = 11;                                          // after the ground, which is drawn last of all the solid things (src/ground.js, D-048)
  const S = []; let next = 0, nextPool = 0, marks = 0, onWalls = 0, now = 0;   // { x, y, z, r, R, rate, q, sx, sy, cell, wall }
  // The puff at the wound: a few soft red sprites, used in turn.
  const mistTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(120,10,10,0.9)'); r.addColorStop(0.5, 'rgba(110,8,8,0.4)'); r.addColorStop(1, 'rgba(100,5,5,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const mists = Array.from({ length: 6 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.userData = { t: 0, w: 0 }; scene.add(m); return m; });
  let mistN = 0;
  const capGeo = new THREE.SphereGeometry(1, 8, 6), capMat = new THREE.MeshPhongMaterial({ color: 0x5a0808, ...wet });
  const stumpGeo = stumpGeometry(), stumpMat = new THREE.MeshPhongMaterial({ vertexColors: true, ...wet });
  // A wound's mark on a body: a flat picture of blood laid on the skin where the round went through, a blot (in) or a
  // blot with runs down from it (out), from the same sheet of shapes as the marks on the ground.
  const cellPlane = (cell) => { const g = new THREE.PlaneGeometry(2, 2), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, (uv.getX(i) + cell) / CELLS); return g; };
  const woundBlot = cellPlane(0), woundRun = cellPlane(3);
  const woundMat = new THREE.MeshPhongMaterial({ map: splats, color: 0x6b0c0c, transparent: true, alphaTest: 0.25, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, ...wet });
  const caster = new THREE.Raycaster();
  const pieces = [], E = [], everyWound = [];                                        // E: what is pumping or dripping: { obj, until, next, every, n, speed, up }
  const putStain = (i) => { const s = S[i]; _m.compose(_v.set(s.x, s.y, s.z), s.q, _s.set(s.r * s.sx, s.r * s.sy, 1)); stains.setMatrixAt(i, _m); stains.instanceMatrix.needsUpdate = true; };
  /** Put a mark in the list (a pool in its own places), of one of the four shapes, lying as `q` says. */
  const mark = (o, pool = false) => {
    let i;
    if (pool) { i = nextPool; nextPool = (nextPool + 1) % GORE.pools; } else { i = GORE.pools + next; next = (next + 1) % GORE.stains; }
    if (!S[i]) marks++; else if (S[i].wall) onWalls--;
    if (o.wall) onWalls++;
    S[i] = o; cells.setX(i, o.cell); cells.needsUpdate = true;
    // (Dark, as blood is once it is out: a pool darker still. The numbers are colours as seen, not as lit.)
    const k = pool ? rand(0.62, 0.78) : rand(0.8, 1.2); stains.setColorAt(i, _c.setRGB(0.4 * k, 0.032 * k, 0.03 * k, THREE.SRGBColorSpace)); stains.instanceColor.needsUpdate = true;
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
  const rawEnd = (parent, pos, axis, r) => {
    const m = new THREE.Mesh(stumpGeo, stumpMat); m.userData.stump = true;
    m.position.copy(pos); m.quaternion.setFromUnitVectors(Z, _v.copy(axis).normalize()); m.scale.setScalar(r / (parent.getWorldScale(_s).x || 1));     // (the skeleton may have a scale of its own)
    parent.add(m); return m;
  };
  const api = {
    on: true,
    get flying() { return D.length; }, get marks() { return marks; }, get wallMarks() { return onWalls; }, get lying() { return pieces.length; }, get stains() { return S; }, get pumping() { return E.length; }, get wounds() { return everyWound.filter(([m]) => m.parent).length; },
    /** How to find the ground under a point: (x, y, z) => its height. Set by the game for each place. */
    ground: null,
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
    /** The mark of a drop that came down going (vx, vz) along the ground: thrown out along its way if it came in low. */
    streak(x, floor, z, r, vx, vz, low) {
      if (!api.on) return -1;
      if (low < 0.55) return api.stain(x, floor, z, r);
      const l = Math.hypot(vx, vz) || 1;
      return mark({ x, y: floor + 0.012 + (GORE.pools + next) * 0.00012, z, r, R: 0, rate: 0, q: lying(vx / l, vz / l), sx: rand(0.55, 0.8), sy: Math.min(3.2, 1.2 + low * 0.9), cell: 1 });
    },
    /** The blood that spreads under a body lying at (x, floor, z). */
    pool(x, floor, z) { return api.stain(x, floor, z, 0.1, rand(...GORE.pool.radius), GORE.pool.grow); },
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
        if (m.isSkinnedMesh) { m.boundingBox = null; m.computeBoundingSphere(); }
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
      if (last.distance - first.distance > 0.04) { const h = rand(0.085, 0.12) * big; put(last.point, d, woundRun, rand(0.05, 0.065) * big, h, h * 0.56); }   // where it came out: bigger, and it runs
      while (list.length > GORE.wounds) list.shift().removeFromParent();
      // (and never more in the place than it may have: the oldest anywhere goes)
      for (let i = everyWound.length - 1; i >= 0; i--) if (!everyWound[i][0].parent) everyWound.splice(i, 1);
      while (everyWound.length > GORE.woundsAll) { const [m, of] = everyWound.shift(); m.removeFromParent(); const k = of.indexOf(m); if (k >= 0) of.splice(k, 1); }
      return list.length;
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
      if (!api.on || !CUT[part]) return null;
      const gone = npc.severed?.[part], high = !!gone && !!CUT_HIGH[part] && !npc.severed[part + 'High'];
      if (gone && !high) return null;
      const name = high ? CUT_HIGH[part] : CUT[part];
      const bones = {}; let body = null;
      npc.obj.traverse((o) => { if (o.isBone) bones[o.name] = o; else if (o.isSkinnedMesh && !body) body = o; });
      const b = bones[name]; if (!b || !body) return null;
      npc.obj.updateWorldMatrix(true, true); body.skeleton.update();
      const cut = b.getWorldPosition(new THREE.Vector3()), piece = new THREE.Group(), box = new THREE.Box3(), center = new THREE.Vector3();
      let own = null;
      if (part === 'head') {
        // The head (and whatever is on it: a hat, glasses, the blood of an earlier wound) is a rigid thing on the neck's last bone: it is lifted off whole.
        const kids = b.children.filter((c) => !c.isBone && c.visible && !c.userData.stump);
        if (!kids.length) return null;
        for (const k of kids) if (!k.userData.wound) box.expandByObject(k);
        if (box.isEmpty()) return null;
        box.getCenter(center);
        for (const k of kids) { const c = k.clone(); _m.copy(k.matrixWorld); _m.elements[12] -= center.x; _m.elements[13] -= center.y; _m.elements[14] -= center.z; _m.decompose(c.position, c.quaternion, c.scale); piece.add(c); k.visible = false; }
      } else {
        // A limb: every triangle of the body's skin that hangs wholly on the bones below the cut, where it is now.
        const set = new Set(); b.traverse((o) => { const i = body.skeleton.bones.indexOf(o); if (i >= 0) set.add(i); });
        const g = body.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, uv = g.attributes.uv, idx = g.index, nv = g.attributes.position.count;
        const inPart = new Uint8Array(nv);
        for (let v = 0; v < nv; v++) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; best = si.getComponent(v, k); } } inPart[v] = set.has(best) ? 1 : 0; }
        const pos = [], uvs = [], nt = idx ? idx.count : nv;
        for (let t = 0; t < nt; t += 3) {
          const a = idx ? idx.getX(t) : t, c = idx ? idx.getX(t + 1) : t + 1, d = idx ? idx.getX(t + 2) : t + 2;
          if (!(inPart[a] && inPart[c] && inPart[d])) continue;
          for (const v of [a, c, d]) { body.getVertexPosition(v, _v).applyMatrix4(body.matrixWorld); pos.push(_v.x, _v.y, _v.z); box.expandByPoint(_v); if (uv) uvs.push(uv.getX(v), uv.getY(v)); }
        }
        if (pos.length < 9) return null;
        box.getCenter(center);
        for (let i = 0; i < pos.length; i += 3) { pos[i] -= center.x; pos[i + 1] -= center.y; pos[i + 2] -= center.z; }
        own = new THREE.BufferGeometry(); own.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uvs.length) own.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); own.computeVertexNormals();
        const m = new THREE.Mesh(own, body.material); m.castShadow = true; piece.add(m);
        b.scale.setScalar(0.0001);                                   // what is left of it on the body closes to nothing at the joint
      }
      // The two raw ends: on the body where it came off (facing out along the limb), and on the part (facing back).
      const r = (THICK[name.replace(/_[lr]$/, '')] || 0.05) * (npc.scale || 1), on = part === 'head' ? b : b.parent;
      const out = part === 'head' ? b.position.clone().normalize().applyQuaternion(b.quaternion.clone().invert()) : b.position.clone().normalize();
      if (out.lengthSq() < 0.5) out.set(0, 1, 0);
      const stump = rawEnd(on, part === 'head' ? new THREE.Vector3() : b.position, out, r);
      const back = cut.clone().sub(center), end = rawEnd(piece, back, back.lengthSq() > 1e-6 ? back.clone().normalize() : new THREE.Vector3(0, -1, 0), r * 0.95);
      (npc.severed ??= {})[high ? part + 'High' : part] = true;
      const size = box.getSize(new THREE.Vector3()), half = [Math.max(0.05, size.x * 0.45), Math.max(0.05, size.y * 0.45), Math.max(0.05, size.z * 0.45)];
      piece.name = part === 'head' ? 'head' : part.endsWith('Arm') ? 'arm' : 'leg';
      const d = area._addDynamic(`${piece.name}-${Date.now() % 100000}${pieces.length}`, piece, half, [center.x, center.y, center.z], { density: 0.9 });
      d.gore = true; d.onRemove = () => own?.dispose();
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
            if (!d.sure && api.ground) { d.sure = true; d.floor = api.ground(d.p.x, d.floor + 0.3, d.p.z); if (d.p.y > d.floor + 0.02) continue; }
            api.streak(d.p.x, d.floor, d.p.z, rand(...GORE.stain) * (0.6 + d.r * 22), d.v.x, d.v.z, Math.hypot(d.v.x, d.v.z) / Math.max(0.6, -d.v.y)); D[i] = D[D.length - 1]; D.pop();
          }
        }
        for (let i = 0; i < D.length; i++) {
          // (Each drop is drawn out along the way it is going: the faster, the longer.)
          const d = D[i], sp = d.v.length(); _q.setFromUnitVectors(UP, _v.copy(d.v).multiplyScalar(1 / (sp || 1)));
          _m.compose(d.p, _q, _s.set(d.r, d.r * (1 + Math.min(2.2, sp * 0.3)), d.r)); drops.setMatrixAt(i, _m);
        }
        drops.count = D.length; drops.instanceMatrix.needsUpdate = true;
      } else if (drops.count) drops.count = 0;
      for (let i = 0; i < S.length; i++) { const s = S[i]; if (s && s.rate && s.r < s.R) { s.r = Math.min(s.R, s.r + s.rate * dt); putStain(i); } }
      for (const m of mists) if (m.visible) { const u = m.userData; u.t -= dt; const k = Math.max(0, u.t / GORE.mist.time); m.scale.setScalar(u.w * (1.15 - k * 0.8)); m.material.opacity = 0.75 * k; if (u.t <= 0) m.visible = false; }
    },
    /** A new place: the blood of the last one is not in it. (Its severed parts and its bodies went with it.) */
    clear() { D.length = 0; S.length = 0; E.length = 0; everyWound.length = 0; next = 0; nextPool = 0; marks = 0; onWalls = 0; drops.count = 0; wipe(); pieces.length = 0; for (const m of mists) m.visible = false; },
  };
  return api;
}

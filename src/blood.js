// Blood, bruises, cuts and raw flesh on somebody's own skin, hair and clothes (D-137; Matt, Dec 24: "If I hit someone in the head they should bleed
// and then eventually have some kind of gore show up on there heads and bodies"). Nothing is painted into a picture (people who look the
// same share theirs) and nothing more is drawn: whoever is hurt gets a paint of their own (src/fire.js, ownPaint) that knows of up to `MARKS.n` marks, each a
// place on their body as it was modelled, before any pose, so it stays where it was put however they move, on old bodies and new.
import * as THREE from 'three';
import { ownPaint, ownCopy } from './fire.js';

/** The kinds of mark. */
// (WRAP: a bandage: a band of cloth round an arm, a leg or the middle of them, over whatever is under it. D-138.)
export const BLOOD = 0, BRUISE = 1, CUT = 2, RAW = 3, WRAP = 4;
/** n: marks on a head or a body, at most (the least of them goes first); near: a new one within this share of an old one's size of the same kind adds to it instead; soak: seconds blood goes on spreading. */
export const MARKS = { n: 12, near: 0.75, soak: 7 };

const HEAD_V = '#include <common>\nvarying vec3 vBind;', PUT_V = '#include <begin_vertex>\nvBind = position;';
const HEAD_F = `#include <common>
varying vec3 vBind; uniform int bN; uniform float bS; uniform vec4 bAt[${MARKS.n}]; uniform vec4 bHow[${MARKS.n}]; uniform vec4 bDown[${MARKS.n}]; uniform vec4 bCut[${MARKS.n}]; uniform vec4 bG; uniform float bW;
float bh(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float bn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(bh(i), bh(i + vec3(1,0,0)), f.x), mix(bh(i + vec3(0,1,0)), bh(i + vec3(1,1,0)), f.x), f.y), mix(mix(bh(i + vec3(0,0,1)), bh(i + vec3(1,0,1)), f.x), mix(bh(i + vec3(0,1,1)), bh(i + vec3(1,1,1)), f.x), f.y), f.z); }`;
// (All sizes in metres: vBind is brought to metres by bS. at.w: its size; how: kind, how much, a number of its own, the edge's raggedness; down: which way blood runs from it, and how far; cut: half the line of a cut, and its width.)
// (bG: dirt over bW, metres from the ground, and under it, and blood over it and under it, each from nothing to 1: what you have got on you little by little, D-160. Dirt is
// thickest at the hems and knees and in the folds; old blood is in blotches that grow and run together, brown, and what has just been spilt is laid over both.)
const PUT_F = `#include <map_fragment>
if (bG.x + bG.y + bG.z + bG.w > 0.) {
  vec3 G0 = vBind * bS, G = G0 * (bW > 0. ? 1. : 2.6) + 5.3; float a = bn(G * 7. + 3.), b = bn(G * 23. + 11.), c = bn(G * 90.), d = bn(G * 260. + 5.), up = smoothstep(bW - .02, bW + .02, G0.y + (b - .5) * .03), di = mix(bG.y, bG.x, up), bl = mix(bG.w, bG.z, up);
  float low = bW > 0. ? (1. - up) * (1. - smoothstep(.05, .62, G0.y)) : 0., n = a * .48 + b * .34 + c * .18, e0 = .84 - di * .5 - low * di * .3, g = smoothstep(e0, e0 + .17, n) * smoothstep(0., .25, di) * (.5 + .4 * di);
  diffuseColor.rgb *= 1. - .22 * di; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.125, .086, .05) * (.65 + .7 * c) * (.8 + .4 * d), g);
  float s = bn(G * 11. + 31.) * .55 + bn(G * 34. + 7.) * .3 + c * .15, e = .79 - bl * .45, t = smoothstep(e, e + .035, s) * step(.001, bl), rim = smoothstep(e, e + .03, s) * (1. - smoothstep(e + .03, e + .1, s));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * .2 + vec3(.125, .0105, .008) * (.7 + .5 * b), t * (.82 + .12 * rim));
}
if (bN > 0) {
  vec3 P = vBind * bS; float n1 = bn(P * 70.), n2 = bn(P * 210. + 7.), rag = n1 * .65 + n2 * .35 - .5, wet = 0., bru = 0., raw = 0., deep = 0., cloth = 0., seep = 0., fold = 0.;
  for (int i = 0; i < ${MARKS.n}; i++) {
    if (i >= bN) break; vec4 A = bAt[i], H = bHow[i], D = bDown[i], C = bCut[i]; vec3 d = P - A.xyz;
    if (dot(d, d) > (A.w + D.w + .16) * (A.w + D.w + .16)) continue;
    float e = length(d) / A.w;
    if (H.x == 4.) { float al = dot(d, C.xyz), out1 = length(d - C.xyz * al); if (out1 < A.w && abs(al) < C.w * 1.15) { cloth = max(cloth, 1. - smoothstep(C.w * .93, C.w, abs(al) + rag * .008)); fold = .5 + .5 * sin(al * 400. + dot(d, D.xyz) * 24. + n1 * 1.6); seep = max(seep, 1. - smoothstep(.12, .5, length(vec2(al * 1.3, out1 - A.w * .2)) / A.w + rag * .3 + (dot(d, D.xyz) < 0. ? .0 : .16))); } continue; }
    if (H.x == 1.) { bru = max(bru, (1. - smoothstep(.25, 1.05, e + rag * .5)) * H.y); continue; }
    if (H.x == 2.) { float hl = length(C.xyz), t = clamp(dot(d, C.xyz) / max(hl * hl, 1e-6), -1., 1.), q = length(d - C.xyz * t), w = C.w * (1.05 - .75 * t * t);
      raw = max(raw, 1. - smoothstep(w * 1.5, w * 2.1, q + rag * w)); deep = max(deep, 1. - smoothstep(w * .35, w * .8, q + rag * w * .6)); wet = max(wet, (1. - smoothstep(.6, 1., q / (w * 3.2 + .006) + rag * .8)) * H.y); }
    else { wet = max(wet, (1. - smoothstep(.72, .96, e + rag * .85)) * H.y); if (H.x == 3.) { raw = max(raw, 1. - smoothstep(.5, .68, e + rag * .7)); deep = max(deep, (1. - smoothstep(.2, .5, e + rag)) * H.y); } }
    if (D.w > 0.) { float al = dot(d, D.xyz); vec3 q = d - D.xyz * al; float col = bn(q * 115. + H.z * 31.), len = D.w * (.35 + .95 * bn(q * 60. + H.z * 17. + 40.)), wide = H.x == 2. ? length(C.xyz) + .012 : A.w;
      wet = max(wet, step(0., al) * smoothstep(.5, .58, col - .1 * al / D.w) * (1. - smoothstep(len * .86, len, al)) * (1. - smoothstep(.62, .98, length(q) / wide)) * min(1., H.y * 1.2)); }
  }
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.5, .28, .38), bru);
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.135, .0065, .0075) * (.7 + .6 * n1), clamp(wet, 0., 1.) * .95);
  vec3 meat = mix(vec3(.3, .02, .018), vec3(.5, .1, .075), smoothstep(.35, .75, n2)); meat = mix(meat, vec3(.72, .62, .48), smoothstep(.76, .82, n2 * .6 + n1 * .4) * .8);
  diffuseColor.rgb = mix(diffuseColor.rgb, meat, raw); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.045, .003, .004), deep * .85);
  if (cloth > 0.) { vec3 lin = vec3(.56, .5, .39) * (.72 + .3 * fold) * (.86 + .28 * n2); lin = mix(lin, vec3(.2, .012, .012), seep * .82); diffuseColor.rgb = mix(diffuseColor.rgb, lin, cloth); }
}`;
/** The marks of one mesh, and the paint that shows them. */
class Marks {
  constructor(mesh) {
    const V = () => Array.from({ length: MARKS.n }, () => new THREE.Vector4()); this.mesh = mesh; this.list = [];
    this.u = { bN: { value: 0 }, bS: { value: 1 }, bG: { value: new THREE.Vector4() }, bW: { value: -1e3 }, bAt: { value: V() }, bHow: { value: V() }, bDown: { value: V() }, bCut: { value: V() } };
    for (const m of [].concat(mesh.material)) wearMarks(m, this.u);
  }
  /** at, down, cut: in metres, in the mesh's own space before any pose. */
  put({ at, r, kind, k = 1, down = null, run = 0, cut = null, w = 0, soak = 0 }) {
    let M = null; if (kind !== CUT && kind !== WRAP) for (const o of this.list) if (o.kind === kind && o.at.distanceTo(at) < Math.max(o.r, r) * MARKS.near && (!M || o.at.distanceTo(at) < M.at.distanceTo(at))) M = o;
    if (M) { M.k = Math.min(1, M.k + k * 0.5); M.to = Math.min(M.to * 1.35 + 0.004, M.to + r * 0.6, M.most); M.run = Math.min(0.34, Math.max(M.run, run) + run * 0.35); M.at.lerp(at, 0.3); }
    else {
      if (this.list.length >= MARKS.n) { let i = 0; this.list.forEach((o, j) => { const v = (x) => x.r * x.k * (x.kind + 1); if (v(o) < v(this.list[i])) i = j; }); this.list.splice(i, 1); }
      M = { at: at.clone(), kind, r: soak ? r * 0.55 : r, to: r, most: r * 2.3, k, down: (down || new THREE.Vector3(0, -1, 0)).clone(), run, ran: run ? 0.012 : 0, cut: cut?.clone() || null, w, seed: Math.random() * 50 }; this.list.push(M);
    }
    this.list.sort((a, b) => a.kind - b.kind); this.live = MARKS.soak; this.send(); return M;
  }
  send() {
    const U = this.u; U.bN.value = this.list.length;
    this.list.forEach((o, i) => { U.bAt.value[i].set(o.at.x, o.at.y, o.at.z, o.r); U.bHow.value[i].set(o.kind, o.k, o.seed, 0); U.bDown.value[i].set(o.down.x, o.down.y, o.down.z, o.ran); if (o.cut) U.bCut.value[i].set(o.cut.x, o.cut.y, o.cut.z, o.w); else U.bCut.value[i].set(0, 0, 0, 0); });
  }
  /** Blood spreads and runs for a while after it is spilt. True while it does. */
  tick(dt) {
    if (!(this.live > 0)) return false; this.live -= dt; const a = 1 - Math.exp(-dt * 1.1), b = 1 - Math.exp(-dt * 0.65);
    for (const o of this.list) { o.r += (o.to - o.r) * a; if (o.run) o.ran += (o.run - o.ran) * b; } this.send(); return this.live > 0;
  }
  clear(kinds = null) { this.list = kinds ? this.list.filter((o) => !kinds.includes(o.kind)) : []; this.send(); }
  toJSON() { return this.list.map((o) => [o.kind, ...[...o.at.toArray(), o.to, o.k, ...o.down.toArray(), o.run].map((x) => +x.toFixed(3)), o.cut ? [...o.cut.toArray(), o.w].map((x) => +x.toFixed(4)) : 0]); }
  load(L) { this.list = L.slice(0, MARKS.n).map(([kind, x, y, z, r, k, dx, dy, dz, run, c]) => ({ at: new THREE.Vector3(x, y, z), kind, r, to: r, most: r * 2, k, down: new THREE.Vector3(dx, dy, dz), run, ran: run, cut: c ? new THREE.Vector3(c[0], c[1], c[2]) : null, w: c ? c[3] : 0, seed: (x * 977 + y * 331) % 50 })); this.send(); }
}
/** Let a material show the marks in `u`, on top of whatever else it does. */
export function wearMarks(m, u) {
  if (m.userData.marks) { m.userData.marks.u = u; m.needsUpdate = true; } const was = m.onBeforeCompile, wasKey = m.customProgramCacheKey, key = wasKey?.call(m) ?? '', own = { u, was: Object.hasOwn(m, 'onBeforeCompile') ? was : null, key: wasKey };
  if (!m.userData.marks) {
    Object.defineProperty(m.userData, 'marks', { value: own, configurable: true });
    m.onBeforeCompile = function (sh, r) { was?.call(m, sh, r); Object.assign(sh.uniforms, own.u); sh.vertexShader = sh.vertexShader.replace('#include <common>', HEAD_V).replace('#include <begin_vertex>', PUT_V); sh.fragmentShader = sh.fragmentShader.replace('#include <common>', HEAD_F).replace('#include <map_fragment>', PUT_F); };
    m.customProgramCacheKey = () => key + '|marks'; m.needsUpdate = true;
  }
  return m;
}
/** The same marks on a copy of a paint (a head that came off keeps its blood). */
export function sameMarks(from, to) { const M = from?.userData?.marks; if (M && to !== from) wearMarks(to, M.u); return to; }
/** A copy of somebody's paint without what is on them: for an arm or a leg that came off, whose shape is its own. */
export function cleanPaint(m) { const M = m.userData.marks; if (!M) return m; const c = m.clone(); if (M.was) { c.onBeforeCompile = M.was; c.customProgramCacheKey = M.key; } if (m.userData.canvas) Object.defineProperty(c.userData, 'canvas', { value: m.userData.canvas }); return c; }
/** Marks on any mesh that has a paint of its own already: a weapon, your own hands. */
export const marksOn = (mesh) => (mesh.userData.marks ??= new Marks(mesh));

const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _s = new THREE.Vector3();
/** A place `p` and ways (each a THREE.Vector3, in the world, as they stand now) brought into `mesh` as it was modelled, in metres: { at, dirs, S }. */
export function bindOf(mesh, p, dirs = [], bones = null) {
  let scale = 1;
  if (mesh.isSkinnedMesh) {
    // (By the bone nearest the place.)
    const sk = mesh.skeleton; let best = 0, bd = Infinity;
    sk.bones.forEach((b, i) => { if (b.scale.x < 0.01) return; _a.setFromMatrixPosition(b.matrixWorld); const kid = b.children.find((c) => c.isBone); if (kid) _b.setFromMatrixPosition(kid.matrixWorld); else _b.copy(_a); _b.sub(_a); const l2 = _b.lengthSq(), t = l2 > 1e-8 ? Math.max(0, Math.min(1, _v.subVectors(p, _a).dot(_b) / l2)) : 0, d = _v.copy(_a).addScaledVector(_b, t).distanceTo(p); if (d < bd) { bd = d; best = i; } });
    _m.multiplyMatrices(sk.bones[best].matrixWorld, sk.boneInverses[best]).multiply(mesh.bindMatrix);
  } else _m.copy(mesh.matrixWorld);
  scale = _s.setFromMatrixScale(_m).x || 1; _m.invert();
  return { at: p.clone().applyMatrix4(_m), dirs: dirs.map((d) => d.clone().transformDirection(_m)), S: scale };
}
/** The nearest point of the shape to `at` (its own space). */
function onSkin(mesh, at) {
  const p = mesh.geometry.attributes.position; let best = -1, bd = Infinity; const x = at.x, y = at.y, z = at.z;
  for (let i = 0; i < p.count; i++) { const dx = p.getX(i) - x, dy = p.getY(i) - y, dz = p.getZ(i) - z, d = dx * dx + dy * dy + dz * dz; if (d < bd) { bd = d; best = i; } }
  return best < 0 ? at : at.clone().lerp(_v.fromBufferAttribute(p, best), 0.96);
}
const DOWN = new THREE.Vector3(0, -1, 0);
/** A person's meshes: { head, body }. */
export function bodyParts(npc) { if (npc._parts) return npc._parts; const P = { head: null, body: null }; npc.obj.traverse((o) => { if (!o.isMesh || o.userData.wound || o.userData.stump) return; if (o.isSkinnedMesh) { if (o.name === 'body' || !P.body) P.body = o; } else if (o.name === 'head') P.head = o; }); return (npc._parts = P); }
/**
 * Put a mark on somebody. on: 'head' or 'body'; p: where, in the world; o: as Marks.put, sizes in metres, `line` (a way in the world) for a cut of half-length `long`.
 */
export function markBody(npc, on, p, o) {
  const mesh = bodyParts(npc)[on]; if (!mesh) return null; ownPaint(npc); npc.obj.updateWorldMatrix(true, true);
  const M = marksOn(mesh), dirs = [DOWN]; if (o.line) dirs.push(o.line); const B = bindOf(mesh, p, dirs), S = B.S, at = (o.raw ? B.at.clone() : onSkin(mesh, B.at)).multiplyScalar(S); M.u.bS.value = S;
  (npc._marks ??= new Set()).add(M);
  return M.put({ ...o, at, down: B.dirs[0], cut: o.line ? B.dirs[1].multiplyScalar(o.long) : null });
}
/** Marks on something held or on your own hands: a paint of its own the first time, and a mark at `at` (its own space, metres). */
// (still: there at once and for good, as on an arm that has come off, not something of yours the sea can wash.)
export function markThing(mesh, at, o, still = false) {
  if (!mesh.userData.marks) { if (!mesh.material.userData.mine) { mesh.material = ownCopy(mesh.material); mesh.material.userData.mine = true; } } const M = marksOn(mesh); if (M.list.length >= 9 && Math.random() < 0.6) return null;
  const p = M.put({ kind: BLOOD, k: 0.95, soak: still ? 0 : 1, down: new THREE.Vector3(0, -1, 0), ...o, at }); if (still) { p.ran = p.run; M.send(); } else thing.add(M); return p;
}
/** A band of cloth round something of yours (your own sleeve: src/bindup.js, D-161), as on anybody you have bandaged. p: the middle of it, line: along the arm, both in the world. Returns { set(share), off() }. */
export function wrapThing(mesh, p, { r, w, line }) {
  if (!mesh) return null; if (!mesh.userData.marks && !mesh.material.userData.mine) { mesh.material = ownCopy(mesh.material); mesh.material.userData.mine = true; } const M = marksOn(mesh), B = bindOf(mesh, p, [DOWN, line]); M.u.bS.value = B.S;
  const mark = M.put({ kind: WRAP, r, k: 1, w, at: B.at.multiplyScalar(B.S), down: B.dirs[0], cut: B.dirs[1].normalize() }); return { mark, set(u) { mark.w = w * u; M.send(); }, off() { const i = M.list.indexOf(mark); if (i >= 0) { M.list.splice(i, 1); M.send(); } } };
}
const thing = new Set();
/** What you have got on you little by little (src/clean.js), on your own body, your hands, or you as the page shows you. top, under: { d, g } from 0 to 1, over and under `waist` (metres; none: all of it is `top`). scale: metres to one of the mesh's own. */
export function soil(mesh, top, under = top, { waist = null, scale = null } = {}) {
  if (!mesh?.material) return; const any = top.d + top.g + under.d + under.g > 0.001; if (!any && !mesh.userData.marks) return;
  if (!mesh.userData.marks && !mesh.material.userData.mine) { mesh.material = ownCopy(mesh.material); mesh.material.userData.mine = true; } const u = marksOn(mesh).u;
  u.bG.value.set(top.d, under.d, top.g, under.g); u.bW.value = waist ?? -1e3; if (scale) u.bS.value = scale;
}
/** What is on a thing of yours, before it is made again (you have put something on): taken off it, to be put on the new one with `bloodied`. */
export function takeMarks(mesh) { const M = mesh?.userData.marks; if (!M) return null; thing.delete(M); return M.list.length ? M.toJSON() : null; }
export function bloodied(mesh, list) { if (!mesh || !list?.length) return; if (!mesh.material.userData.mine) { mesh.material = ownCopy(mesh.material); mesh.material.userData.mine = true; } const M = marksOn(mesh); M.load(list); M.send(); thing.add(M); }
/** Everything of yours that has blood on it, clean again (the sea does it). True if there was any. */
// (only: of these things alone, as your hands at a pump.)
export function washed(only = null) { let was = false; for (const M of thing) if (M.list.length && (!only || only.includes(M.mesh))) { was = true; M.clear(); } return was; }
/**
 * Every kind of paint somebody here can come to wear once they bleed, handed to `stand` (src/ready.js) while the place is loading: the first blow of a fight must not stop the game to make it.
 * Each on a body and on a thing by itself (an arm that has come off), and on one cut from somebody who was bloody already.
 */
const ready = new Set();
export function readyBlood(stand, npcs, things = []) {
  const add = (o) => {
    const m = [].concat(o.material)[0]; if (!m || m.userData.marks) return; const key = `${m.type}|${o.isSkinnedMesh ? 1 : 0}|${m.map ? 1 : 0}|${m.vertexColors ? 1 : 0}|${m.side}|${m.customProgramCacheKey?.call(m) || ''}|${Object.values(o.geometry.morphAttributes)[0]?.length || 0}`; if (ready.has(key)) return; ready.add(key);
    const u = new Marks({ material: [] }).u, c = wearMarks(ownCopy(m), u); stand(c, o.geometry, !!o.isSkinnedMesh);
    if (o.isSkinnedMesh) { const g = new THREE.BufferGeometry(); for (const k of ['position', 'uv', 'normal']) if (o.geometry.attributes[k]) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(3 * o.geometry.attributes[k].itemSize), o.geometry.attributes[k].itemSize)); stand(c, g); stand(ownCopy(m), g); }
  };
  for (const n of npcs) { const P = bodyParts(n); if (P.head) add(P.head); if (P.body) add(P.body); } things.forEach((o) => o && add(o));
}
/** Everybody whose blood is still spreading. */
const running = new Set();
export function bleedOn(npc) { if (npc._marks) running.add(npc); }
export function bloodTick(dt) { for (const M of thing) M.tick(dt); for (const n of running) { let on = false; for (const M of n._marks || []) if (M.tick(dt)) on = true; if (!on || n.gone) running.delete(n); } }
/** What is on somebody, to be kept with their body, and put back on it (src/bodies.js). */
export function marksOf(npc) { const P = bodyParts(npc), h = P.head?.userData.marks, b = P.body?.userData.marks; return h?.list.length || b?.list.length ? { h: h?.toJSON() || [], b: b?.toJSON() || [], s: [h?.u.bS.value || 1, b?.u.bS.value || 1] } : null; }
export function putMarks(npc, rec) { if (!rec) return; const P = bodyParts(npc); ownPaint(npc); for (const [m, L, s] of [[P.head, rec.h, rec.s[0]], [P.body, rec.b, rec.s[1]]]) if (m && L?.length) { const M = marksOn(m); M.u.bS.value = s; M.load(L); (npc._marks ??= new Set()).add(M); } }

/**
 * What blows in the hand leave (metres; radians). hard: what each kind of blow adds up to on the part it lands on: [a light fist, a heavy one, a light blow of a weapon, a heavy one].
 * nose: how much a head has taken when the nose bleeds; raw: when a blunt weapon has broken the skin right through, on the head and on the body; chest: when what runs off a head is on their chest.
 */
export const HURT = { hard: [0.4, 0.9, 1.2, 2.3], nose: 1.1, raw: [3, 4.4], chest: 2.4, cut: { long: [0.05, 0.085], wide: [0.0055, 0.0095], run: [0.13, 0.26] } };
const _r = new THREE.Vector3(), _f = new THREE.Vector3();
/** The marks of a blow (`res`, src/combat.js) that landed at `at`, going (dx, dz) over the ground. A corpse takes them too. */
export function struckMarks(npc, res, at, dx, dz) {
  if (res.weapon && !res.blade && !res.soft && res.side !== 'body' && (res.corpse || (res.down && res.lethal)) && !npc.kindName && bodyParts(npc).head) markBody(npc, 'head', new THREE.Vector3(at.x, at.y, at.z), { kind: RAW, r: 0.062 * (npc.scale || 1), k: 0.6, run: 0.12 });
  if (npc.kindName || !npc.obj || !bodyParts(npc).head || res.blocked && !res.weapon) return;
  const K = HURT, k = npc.scale || 1, on = res.side === 'body' ? 'body' : 'head', T = (npc._took ??= { head: 0, body: 0 }), blade = !!res.blade, p = new THREE.Vector3(at.x, at.y, at.z), any = () => 0.88 + Math.random() * 0.24;
  T[on] += K.hard[(res.weapon ? 2 : 0) + (res.heavy ? 1 : 0)] * (res.blocked ? 0.3 : 1); _r.set(-dz, 0, dx);
  p.y += (Math.random() - 0.5) * 0.06 * k; p.addScaledVector(_r, (Math.random() - 0.5) * 0.05 * k);
  if (blade) {
    const h = res.heavy ? 1 : 0, big = on === 'body' ? 1.5 : 1, sg = res.side === 'left' ? 1 : -1, line = new THREE.Vector3(); if (npc.lying) line.copy(_r).addScaledVector(_f.set(dx, 0, dz), 0.3); else if (res.side === 'left' || res.side === 'right') line.copy(_r).setY(0.3 * sg); else line.set(0, 1, 0).addScaledVector(_r, res.side === 'body' ? 0.8 : 0.25);
    // (A point goes in where an edge goes across: a short mark, wide for its length, that runs more. D-141.)
    const In = !!res.stab && res.side !== 'left' && res.side !== 'right';
    markBody(npc, on, p, { kind: CUT, r: 0.05 * k, k: 1, run: K.cut.run[h] * any() * big * (In ? 1.5 : 1), line: line.normalize(), long: K.cut.long[h] * big * any() * k * (In ? 0.3 : 1), w: K.cut.wide[h] * any() * k * (In ? 1.25 : 1) });
    markBody(npc, on, p, { kind: BLOOD, r: (on === 'body' ? 0.075 : 0.042) * (1 + h * 0.4) * any() * k, k: 0.95, run: (on === 'body' ? 0.22 : 0.09) * any(), soak: 1 });
  } else if (res.weapon) {
    const h = res.heavy ? 1.3 : 1;
    if (on === 'head') markBody(npc, on, p, { kind: BRUISE, r: 0.06 * h * k, k: 0.8 });
    markBody(npc, on, p, { kind: BLOOD, r: (on === 'head' ? 0.04 : 0.034) * h * any() * k, k: 1, run: (on === 'head' ? 0.15 : 0.08) * h * any(), soak: 1 });
    if (T[on] >= K.raw[on === 'head' ? 0 : 1]) markBody(npc, on, p, { kind: RAW, r: 0.03 * h * any() * k, k: Math.min(1, 0.3 + (T[on] - K.raw[on === 'head' ? 0 : 1]) * 0.15), run: 0.08 });
  } else if (on === 'head') {
    markBody(npc, on, p, { kind: BRUISE, r: (res.heavy ? 0.05 : 0.04) * any() * k, k: res.heavy ? 0.75 : 0.5 });
    if (res.heavy || T.head > 2.2) markBody(npc, on, p, { kind: BLOOD, r: 0.017 * any() * k, k: 0.9, run: 0.045 * any(), soak: 1 });
    if (T.head > 5) markBody(npc, on, p, { kind: RAW, r: 0.022 * k, k: 0.25 });
  }
  // The nose, and what runs off the chin onto the chest.
  if (on === 'head' && !npc.lying) {
    const H = npc.headAt(new THREE.Vector3()), yaw = npc.yaw || 0; _f.set(Math.sin(yaw), 0, Math.cos(yaw));
    if (T.head >= K.nose && !T.nose) { T.nose = true; markBody(npc, 'head', H.clone().addScaledVector(_f, 0.11 * k).setY(H.y + 0.045 * k), { kind: BLOOD, r: 0.014 * k, k: 1, run: 0.07, soak: 1 }); }
    for (let i = 0; i < 2; i++) if (T.head >= K.chest && !(T.chest >= 6) && Math.random() < 0.8) { T.chest = (T.chest || 0) + 1; markBody(npc, 'body', H.clone().addScaledVector(_f, 0.12 * k).setY(H.y - (0.13 + Math.random() * 0.1) * k).addScaledVector(_r, (Math.random() - 0.5) * 0.17 * k), { kind: BLOOD, r: (0.011 + Math.random() * 0.014) * k, k: 0.95, run: 0.12 * any(), soak: 1 }); }
  }
  bleedOn(npc);
}

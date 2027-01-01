// Being sick (phase 4, build 8, D-159; Matt's card, Jan 1: "Yes, you and the drunks in town"). You, far gone in drink or with something bad in you, and a drunk or two on the way
// home from Lottie's: bent over with both hands on their knees, a heave or two with nothing in it, and then up it comes, falls where they are looking, and lies there. The sound is laid
// out to the same beat (tools/cut_condition_sounds.py). People near you turn their heads.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { clips } from './assets.js';

/**
 * dur, over  seconds of it in all, and from when you are on your way up again; heaves: when your back gives a pull, and how hard; up: [from, for how long] it comes, twice
 * bits       how many pieces at once at most, how many a second, how fast they leave [out, and about], how big [least, most]
 * pool       how big what lies there gets, for each time of it; keeps: how many lie about in a place at most
 * bend       how far somebody else bends at the back, and at the neck; knees: how much of a crouch goes in with the way they stand (1: half and half)
 */
export const SICK = { dur: 3.9, over: 3.3, heaves: [[0.18, 0.5], [0.72, 0.6], [1.3, 1], [2.05, 0.75]], up: [[1.35, 0.62], [2.1, 0.34]], bits: { most: 260, rate: 210, out: [1.05, 0.34], size: [0.0028, 0.0085] }, pool: [0.34, 0.47], keeps: 7, bend: [0.66, 0.42], knees: 0.7 };
const COLORS = [0x85733f, 0x8f7c46, 0x6f6036, 0xa59265, 0x665935, 0x7d7044, 0x8a7a4b];
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _c = new THREE.Color();

/** What lies there, painted: an uneven, wet, yellow-brown splash with bits in it, and drops flung out round it. */
function poolPaint(seed) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647), W = 256, c = document.createElement('canvas'); c.width = c.height = W; const g = c.getContext('2d');
  const blob = (x, y, r, col, rough) => {
    const n = 26, a0 = rnd() * 6.28, P = Array.from({ length: n }, (_, i) => { const a = a0 + i / n * 6.2832, q = r * (1 - rough + rough * 2 * (0.5 + 0.5 * Math.sin(a * 3 + seed) * Math.cos(a * 5 + x)) * (0.7 + 0.3 * rnd())); return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }), mid = (i) => [(P[i % n][0] + P[(i + 1) % n][0]) / 2, (P[i % n][1] + P[(i + 1) % n][1]) / 2];
    g.fillStyle = col; g.beginPath(); g.moveTo(...mid(0)); for (let i = 1; i <= n; i++) g.quadraticCurveTo(...P[i % n], ...mid(i)); g.closePath(); g.fill();
  };
  g.globalAlpha = 0.72; blob(128, 128, 82, '#6a5a34', 0.24); g.globalAlpha = 0.8; blob(126, 130, 68, '#82713f', 0.22);
  for (let i = 0; i < 11; i++) { g.globalAlpha = 0.45; blob(128 + (rnd() - 0.5) * 92, 128 + (rnd() - 0.5) * 92, 8 + rnd() * 18, rnd() < 0.5 ? '#94824f' : '#5d4f2e', 0.3); }
  for (let i = 0; i < 46; i++) { const a = rnd() * 6.28, d = 60 + rnd() * 62; g.globalAlpha = 0.5 + rnd() * 0.3; blob(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 1.2 + rnd() * 4.2, '#74633a', 0.2); }
  for (let i = 0; i < 60; i++) { const a = rnd() * 6.28, d = rnd() ** 0.6 * 64, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, r = 1.5 + rnd() * 3.6; g.globalAlpha = 0.95; g.fillStyle = ['#b9a06a', '#a78f58', '#8f6a3a', '#c2ae7e', '#7d7a3c'][Math.floor(rnd() * 5)]; g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rnd() * 0.5), rnd() * 3, 0, 6.3); g.fill(); g.globalAlpha = 0.35; g.fillStyle = '#3c3016'; g.beginPath(); g.ellipse(x + 0.8, y + 1.4, r, r * 0.5, 0, 0, 6.3); g.fill(); }
  // (Wet: a few dull lights on it.)
  for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = rnd() * 50; g.globalAlpha = 0.16; g.fillStyle = '#f2ead0'; g.beginPath(); g.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 5 + rnd() * 9, 2 + rnd() * 3, rnd() * 3, 0, 6.3); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

/** scene; area(); soundAt(kind, pos, vol, hear); sound(kind, vol): your own; voice(n): 'Man' or 'Woman'; heard(pos, n): whoever is near hears it, and may look. */
export function makeSick({ scene, player, area, sound, soundAt, voice, rumble = () => {}, heard = () => {}, over = () => {} }) {
  const live = [], bits = [], pools = []; let mesh = null, paints = null, geo = null, at_ = null;
  const ready = () => {
    if (mesh) return; mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.86 }), SICK.bits.most); mesh.name = 'sick'; mesh.frustumCulled = false; mesh.castShadow = false; mesh.count = 0;
    for (let i = 0; i < SICK.bits.most; i++) mesh.setColorAt(i, _c.setHex(COLORS[i % COLORS.length])); scene.add(mesh);
    paints = [7, 23].map((s) => new THREE.MeshLambertMaterial({ map: poolPaint(s), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); geo = new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
  };
  /** The ground under a point: [height, whether it is water]. */
  const under = (x, y, z) => { const A = area(), W = A.water, h = A.world.castRay(new RAPIER.Ray({ x, y, z }, { x: 0, y: -1, z: 0 }), 3, true, RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC), g = h ? y - h.timeOfImpact : y - 1.6, w = W ? W.surface(x, z) : -1e9; return w > g ? [w, true] : [g, false]; };
  /** Their mouth, and the way they are facing down: [x, y, z, out x, out y, out z]. */
  const mouthOf = (J) => {
    if (!J.n) { const c = player.camera.position, p = player.pitch, cp = Math.cos(p), F = [-Math.sin(player.yaw) * cp, Math.sin(p), -Math.cos(player.yaw) * cp]; const u = [-Math.sin(player.yaw) * -Math.sin(p), cp, -Math.cos(player.yaw) * -Math.sin(p)]; return [c.x + F[0] * 0.1 - u[0] * 0.12, c.y + F[1] * 0.1 - u[1] * 0.12, c.z + F[2] * 0.1 - u[2] * 0.12, F[0], F[1], F[2]]; }      // (under the view, so that it goes out at the foot of the picture)
    const h = J.n.headPoint(_v), k = J.n.scale, s = Math.sin(J.n.yaw), c = Math.cos(J.n.yaw); return [h.x + s * 0.1 * k, h.y - 0.075 * k, h.z + c * 0.1 * k, s * 0.62, -0.78, c * 0.62];
  };
  const api = {
    SICK, live, get pools() { return pools.length; }, get flying() { return bits.length; },
    of: (n) => live.find((J) => J.n === n) || null,
    /** `n` is sick (null: you). why: 'drink' or 'food'. */
    begin(n = null, why = 'drink') {
      if (api.of(n)) return false; ready(); const J = { n, why, t: 0, heave: 0, k: 0, next: 0, pool: null, side: 1 }; live.push(J);
      if (n) { soundAt(`sick${voice(n)}`, n.obj.position, 0.9, 20); J.hands = { l: { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3() }, r: { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3() } }; } else { player.sick = J; sound(`sick${voice(null)}`, 0.85); }
      return true;
    },
    stop(n = null) { const i = live.findIndex((J) => J.n === n); if (i < 0) return; const J = live[i]; live.splice(i, 1); if (n) { if (J.low && n.current !== J.low) J.low.stop(); if (n.handsFor === 'sick') n.handsOn(null); if (n.reach) n.reach.dip = 0; n.dipNeck = 0; } else player.sick = null; over(n, J); },
    clear() { for (const J of [...live]) api.stop(J.n); bits.length = 0; for (const P of pools) P.m.removeFromParent(); pools.length = 0; if (mesh) { mesh.count = 0; mesh.visible = false; } at_ = area(); },
    tick(dt) {
      if (at_ !== area()) api.clear();
      for (const J of [...live]) {
        J.t += dt; const n = J.n, t = J.t; if (n && (n.gone || n.limpNow || !n.sheet.alive || !['walk', 'stroll', 'act'].includes(n.state))) { api.stop(n); continue; }
        if (!n && (player.down || player.swimming || player.gone)) { api.stop(null); continue; }
        while (J.heave < SICK.heaves.length && t >= SICK.heaves[J.heave][0]) { const p = SICK.heaves[J.heave++][1]; J.k = p; if (!n) { player.kick.vp -= 1.9 * p; player.viewK = p; rumble(p === 1 ? 'hit' : 'counter'); if (p === 1) heard(player.pos, null); } else if (p === 1) heard(n.obj.position, n); }
        J.k *= Math.max(0, 1 - dt * 4.5); J.off = t > SICK.over;
        if (n) pose(J, dt);
        for (const [i, [from, lasts]] of SICK.up.entries()) if (t >= from && t < from + lasts) {
          const M = mouthOf(J), B = SICK.bits; J.next += dt * B.rate * (i ? 0.6 : 1);
          for (; J.next >= 1 && bits.length < B.most; J.next--) { const r = () => (Math.random() - 0.5) * 2, v = B.out[0] * (0.75 + Math.random() * 0.5), w = B.out[1]; bits.push({ p: [M[0] + r() * 0.014, M[1] + r() * 0.01, M[2] + r() * 0.014], v: [M[3] * v + r() * w * 0.35, M[4] * v * 0.55 + r() * w * 0.3, M[5] * v + r() * w * 0.35], s: B.size[0] + Math.random() ** 2 * (B.size[1] - B.size[0]), long: 1.6 + Math.random() * 3.4, J, i }); } J.next = Math.min(J.next, 2);
        }
        if (t >= SICK.dur) api.stop(n);
      }
      // What is in the air, and where it comes down.
      for (let i = bits.length - 1; i >= 0; i--) {
        const b = bits[i]; b.v[1] -= 9.8 * dt; for (let k = 0; k < 3; k++) b.p[k] += b.v[k] * dt; const G = (b.J.ground ??= under(b.p[0], b.p[1] + 0.05, b.p[2]));
        if (b.p[1] > G[0] + 0.004) continue; bits.splice(i, 1); const J = b.J; if (G[1]) { if (!J.wet) { J.wet = true; area().splashes?.ring?.(b.p[0], b.p[2], 0.35); } continue; }
        if (!J.pool) { const m = new THREE.Mesh(geo, paints[pools.length % 2]); m.position.set(b.p[0], G[0] + 0.006 + 0.0008 * (pools.length % 5), b.p[2]); m.rotation.y = Math.random() * 6.28; m.scale.setScalar(0.03); m.renderOrder = 2; m.name = 'sick pool'; area().group.add(m); J.pool = { m, want: 0.05, seen: 0 }; pools.push(J.pool); if (pools.length > SICK.keeps) pools.shift().m.removeFromParent(); }
        J.pool.seen++; J.pool.want = Math.min(SICK.pool[b.i], J.pool.want + 0.0045);
      }
      for (const P of pools) { const s = P.m.scale.x; if (s < P.want) P.m.scale.setScalar(s + (P.want - s) * Math.min(1, dt * 3.5)); }
      if (!mesh) return; mesh.visible = bits.length > 0; if (!mesh.visible) return; mesh.count = bits.length;
      bits.forEach((b, i) => { _v.set(...b.v); const l = _v.length() || 1; _q.setFromUnitVectors(_s.set(0, 1, 0), _v.multiplyScalar(1 / l)); mesh.setMatrixAt(i, _m.compose(_v.set(...b.p), _q, _s.set(b.s, b.s * (b.long + l * 0.9), b.s))); }); mesh.instanceMatrix.needsUpdate = true;
    },
  };
  /** Somebody else: bent at the back, a hand on each knee, and a pull of the whole back with each heave. */
  function pose(J, dt) {
    const n = J.n, R = n.reaching(), up = J.off ? 0 : 1, k = n.scale; n.agent.resetMoveTarget(); n.heldT = 0; if (n.going) n.going.t = 0; n.timer = Math.max(n.timer || 0, 1);
    // (Their knees give and their hips go back: half a crouch, laid in with the way they were standing.)
    if (J.low === undefined) { const c = clips.Crouch_Idle_Loop; J.low = c ? (n.actions.Crouch_Idle_Loop ??= n.mixer.clipAction(c)) : null; if (J.low) { J.w = 0; J.low.reset().setEffectiveWeight(0).play(); } }
    if (J.low) { J.w += ((J.off ? 0 : SICK.knees) - J.w) * Math.min(1, dt * 6); J.low.setEffectiveWeight(J.w); }
    R.dip = up * (SICK.bend[0] + 0.3 * J.k); n.dipNeck = up * (SICK.bend[1] - 0.25 * J.k);
    if (J.off) { if (n.handsFor === 'sick') n.handsOn(null); return; }
    J.legs ??= ['l', 'r'].map((s) => [n.obj.getObjectByName(`thigh_${s}`), n.obj.getObjectByName(`calf_${s}`)]); const s = Math.sin(n.yaw), c = Math.cos(n.yaw);
    for (const [i, g, sg] of [[0, J.hands.l, 1], [1, J.hands.r, -1]]) {
      const [th, ca] = J.legs[i]; if (!th || !ca) return; const a = th.getWorldPosition(_v), ax = a.x, ay = a.y, az = a.z, b = ca.getWorldPosition(_v);
      g.p.set(b.x + (ax - b.x) * 0.2 + s * 0.065 * k, b.y + (ay - b.y) * 0.2 + 0.015, b.z + (az - b.z) * 0.2 + c * 0.065 * k); g.f.set(s * 0.25 - c * sg * 0.5, -0.83, c * 0.25 + s * sg * 0.5).normalize(); g.n.set(-s, -0.12, -c).normalize();
    }
    n.handsOn(J.hands.l, J.hands.r, 0, 'sick');
  }
  return api;
}

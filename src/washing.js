// Washing (phase 4, build 8's second half, D-160): your hands and face at the pump in the square or at a washstand, all of you in a tub, and your clothes by hand in one. What it does for
// you is src/clean.js; this is the doing of it: where you stand, what your hands are at (src/body.js washGoals, from what `hold` says here), the water, and the hour that goes by in a tub.
import * as THREE from 'three';
import { PUMP, TUB, gripAt, pumpAt, tubWater } from './models/wash.js';
import { foldedClothes, isClothes } from './models/clothes.js';
import { kindOfKey } from './items.js';

/**
 * reach    metres from the edge of it you can wash from, and how far to either side; stand: metres from its edge your middle is while you do
 * pump     seconds of it: [your hand to the handle, pumping until, rubbing your hands until, at your face until, done]; stroke: seconds of one; runs: the water, from and to
 * basin    the same at a washstand, with nothing to pump
 * bath     seconds you sit in the tub, and the least before you can be out again; mins: game minutes that go by; wash: seconds of it for each arm
 * clothes  seconds of holding E; mins: game minutes that go by
 * low, lean, pitch  how far your head goes down and forward, and the way you look, at each
 */
export const WASH = {
  reach: [0.85, 0.5], stand: 0.33, pump: { at: [0.45, 2.45, 4.25, 5.75, 6.35], stroke: 0.78, runs: [0.95, 4.5] }, basin: { at: [0.4, 0.4, 2.3, 3.75, 4.3] },
  bath: { secs: [10.5, 1.2], mins: { home: 45, lottie: 30 }, wash: 3.1 }, clothes: { secs: 6.5, mins: 60 },
  low: { pump: 0.24, stand: 0.12, clothes: 0.62 }, lean: { pump: 0.31, stand: 0.1, clothes: 0.16 }, pitch: { pump: -0.72, stand: -0.78, clothes: -0.82 },
};
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); }, _d = new THREE.Vector3(), _v = new THREE.Vector3(), _w = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);

/**
 * scene; player; area(); free(): whether your hands are; clean: src/clean.js; sound(kind, vol); loop(kind, on); hot(): whether Lottie has a bath ready for you; body: src/body.js;
 * undress(on): out of what you have on, and back into it; remake(): your body as you are dressed now; dark(on): the view goes dark, and comes back; pass(mins): that much time goes by; done(how, before): washed, 'basin', 'bath' or 'clothes'; offCloth(key), onCloth: taking a thing off to wash it.
 */
export function makeWashing({ scene, player, area, free = () => true, clean, sound = () => {}, hot = () => false, undress = () => {}, remake = () => {}, dark = async () => {}, pass = () => {}, done = () => {}, changed = () => {} }) {
  let job = null, drops = null, stream = null, puffs = null, water = null, cloth = null, next = 0; const falling = [];
  const world = (b, x, y, z, out = new THREE.Vector3()) => { const s = Math.sin(b.yaw), k = Math.cos(b.yaw); return out.set(b.at[0] + x * k + z * s, b.at[1] + y, b.at[2] - x * s + z * k); };
  const local = (b, p) => { const s = Math.sin(b.yaw), k = Math.cos(b.yaw), dx = p.x - b.at[0], dz = p.z - b.at[2]; return [dx * k - dz * s, p.y - b.at[1], dx * s + dz * k]; };
  const ready = () => {
    if (drops) return; const wet = new THREE.MeshPhongMaterial({ color: 0xb9cacb, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.55, depthWrite: false }); wet.name = 'running water';
    drops = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), wet, 90); drops.count = 0; drops.frustumCulled = false; drops.castShadow = false; drops.name = 'drops';
    stream = new THREE.Mesh(new THREE.CylinderGeometry(1, 0.82, 1, 9, 6, true), wet); stream.visible = false; stream.frustumCulled = false; stream.castShadow = false; stream.name = 'stream';
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,.55)'); r.addColorStop(0.5, 'rgba(255,255,255,.2)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const mat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, opacity: 0, depthWrite: false, color: 0xe6e6de }); mat.name = 'steam'; puffs = Array.from({ length: 9 }, (_, i) => { const p = new THREE.Sprite(mat.clone()); p.visible = false; p.userData = { k: i / 9, x: 0, z: 0 }; scene.add(p); return p; });
    scene.add(drops, stream);
  };
  const splash = (p, n, v = 0.5, size = 0.006) => { for (let i = 0; i < n && falling.length < 90; i++) { const a = Math.random() * 6.28, r = Math.random(); falling.push({ p: [p.x + Math.cos(a) * 0.02 * r, p.y, p.z + Math.sin(a) * 0.02 * r], v: [Math.cos(a) * v * r, 0.25 + Math.random() * v, Math.sin(a) * v * r], s: size * (0.5 + Math.random() * 0.8), low: p.y - 0.5, t: 0 }); } };
  const api = {
    WASH, get job() { return job; }, world, local,
    /** What there is to wash at in front of you, or null. */
    near() {
      const L = area()?.basins; if (!L?.length || job || player.swimming || player.ladder || player.sitting || (player.held && !player.leftHeld) || player.dragging || !player.grounded) return null; player.forward(_d); let best = null, far = 1e9;
      for (const b of L) {
        if (b.kind === 'lottie' && !hot()) continue; const [x, y, z] = local(b, player.pos), wide = b.kind === 'pump' ? PUMP.trough[0] : b.kind === 'stand' ? 0.28 : 0.65; if (Math.abs(y) > 1.6 || z < b.out - 0.05 || z > b.out + WASH.reach[0] || Math.abs(x) > wide + WASH.reach[1]) continue;
        const c = world(b, Math.max(-wide, Math.min(wide, x)) * 0.8, b.kind === 'home' || b.kind === 'lottie' ? 0.35 : 0.85, 0, _v).sub(player.camera.position), d = c.length(); if (c.multiplyScalar(1 / d).dot(_d) < 0.72 || d > far) continue; far = d; best = b;
      }
      return best;
    },
    /** Your hands and face. */
    basin(b) {
      if (!b || job || !free()) return false; ready(); const to = world(b, b.kind === 'pump' ? -0.04 : 0, 0, b.out + WASH.stand); job = { b, kind: b.kind, t: 0, T: (b.kind === 'pump' ? WASH.pump : WASH.basin).at, from: [player.pos.x, player.pos.z], to, before: clean.states(), strokes: 0, wet: false, off: false }; player.washing = job; return true;
    },
    /** A tub: in you get. */
    bath(b) {
      if (!b || job || !free()) return false; ready(); job = { b, kind: 'bath', t: 0, phase: 'in', before: clean.states(), back: [player.pos.x, player.pos.y, player.pos.z, player.yaw] }; player.washing = job; into(job); return true;
    },
    /** E held down at a tub: your clothes, what you have on among them. */
    clothes(b) {
      if (!b || job || !free()) return false; const keys = clean.dirty(); if (!keys.length) return false; ready(); const [x] = local(b, player.pos), at = Math.max(-0.3, Math.min(0.3, x)), to = world(b, at, 0, b.out + WASH.stand - 0.03);
      job = { b, kind: 'clothes', phase: 'in', t: 0, x: at, to, keys, took: [], before: clean.states(), strokes: 0 }; player.washing = job; strip(job); return true;
    },
    /** Let go of, or broken off. */
    stop() {
      if (!job) return; const J = job; if (J.kind === 'wait') return; if (J.kind === 'bath') { if (J.phase === 'wash' && J.t > WASH.bath.secs[1]) J.t = 1e9; return; }
      if (J.kind === 'clothes') { if (J.phase === 'in') J.off = true; else if (J.phase === 'rub') finish(J, false); return; }
      job = null; player.washing = null; if (stream) stream.visible = false; if (J.b.handle) pumpAt(J.b.handle, 1);
    },
    /** How much of what was on your hands is off them, for how they look while you are at it. */
    get rinse() { const J = job; return J?.kind === 'bath' ? (J.phase === 'wash' ? smooth(0.6, WASH.bath.secs[0] - 2, J.t) : J.phase === 'out' ? 1 : 0) : !J?.T ? 0 : smooth(J.T[1] + 0.25, J.T[2], J.t); },
    get share() { return job?.kind === 'clothes' ? Math.min(1, job.t / WASH.clothes.secs) : 0; },
    /** What your hands are at, for src/body.js. */
    hold() {
      const J = job; if (!J || J.kind === 'wait') return null; const b = J.b, t = J.t, T = J.T;
      if (J.kind === 'bath') { const W = WASH.bath.wash, u = t / W; return { kind: 'bath', side: u < 1 ? -1 : u < 2 ? 1 : 0, u: u % 1, t, face: u >= 2 ? smooth(2, 2.25, u) * (1 - smooth(3.1, 3.3, u)) : 0, y: b.at[1] + TUB.high }; }
      if (J.kind === 'clothes') return { kind: 'clothes', at: world(b, J.x, TUB.high, b.out - 0.16), rub: J.rub || 0, w: smooth(0, 0.5, t) };
      const pump = J.kind === 'pump', rub = pump ? world(b, PUMP.tip[0], PUMP.tip[1] - 0.17, PUMP.tip[2] + 0.005) : world(b, 0, b.top + 0.055, 0.01), on = smooth(0, T[0], t) * (1 - smooth(T[3] + 0.1, T[4], t)), face = smooth(T[2] - 0.1, T[2] + 0.32, t) * (1 - smooth(T[3] - 0.15, T[3] + 0.3, t));
      const H = { kind: J.kind, on, rub, t, face, both: pump ? smooth(T[1] - 0.05, T[1] + 0.35, t) : 1, handle: null }; if (pump && t < T[1] + 0.4) { const way = new THREE.Vector3(), p = gripAt(J.u || 0, new THREE.Vector3(), way); H.handle = { p: world(b, p.x, p.y, p.z), way: world(b, way.x, way.y, way.z).sub(world(b, 0, 0, 0, _w)) }; } return H;
    },
    tick(dt) {
      fall(dt); steam(dt); if (!job) return; const J = job, b = J.b, P = player.pos; if (J.kind === 'wait' || J.phase === 'in') return; if (J.kind === 'bath') return bathing(J, dt);
      if (player.gone || player.down || player.swimming || !player.sheet.alive || !area().basins?.includes(b)) { api.stop(); return; } J.t += dt; const t = J.t, K = J.kind;
      { const g = smooth(0, 0.4, t); if (t < 0.5 && J.from) { P.x = J.from[0] + (J.to.x - J.from[0]) * g; P.z = J.from[1] + (J.to.z - J.from[1]) * g; player.body.setTranslation(P, true); } const q = Math.min(1, dt * 6), up = K !== 'clothes' && t > J.T[2] && t < J.T[3] ? 0.35 : K !== 'clothes' && t >= J.T[3] ? 0.55 : 0; if (K !== 'clothes') J.off = t > J.T[3]; player.yaw += Math.atan2(Math.sin(b.yaw - player.yaw), Math.cos(b.yaw - player.yaw)) * q; player.pitch += (WASH.pitch[K] + up - player.pitch) * q; }
      if (K === 'clothes') {
        J.rub = 0.5 - 0.5 * Math.cos(Math.max(0, t - 0.4) * 7.4); if (Math.floor((t - 0.4) / 0.85) >= J.strokes && t > 0.4) { J.strokes++; sound('scrub', 0.8); splash(world(b, J.x, TUB.high + 0.03, b.out - 0.16, _v), 7, 0.45); }
        place(J); if (t >= WASH.clothes.secs) finish(J, true); return;
      }
      if (K === 'pump') {
        // The handle down and up, and the water comes with the second stroke.
        const a = J.T[0], on = t > a && t < J.T[1], ph = (t - a) / WASH.pump.stroke, u = on ? 0.5 + 0.5 * Math.cos(ph * Math.PI * 2) : t <= a ? 1 : Math.min(1, (J.u || 0) + dt * 1.5); J.u = u; pumpAt(b.handle, u); if (on && Math.floor(ph) >= J.strokes) { J.strokes++; if (J.strokes === 1) sound('pump', 0.9); }
        const [r0, r1] = WASH.pump.runs, run = smooth(r0, r0 + 0.25, t) * (1 - smooth(r1, r1 + 0.8, t)), H = J.both_ = smooth(J.T[0] * 0.6, J.T[0], t) * (1 - smooth(J.T[2] - 0.05, J.T[2] + 0.2, t)), top = world(b, PUMP.tip[0], PUMP.tip[1], PUMP.tip[2], _v), low = H > 0.5 ? PUMP.tip[1] - 0.155 : PUMP.trough[3], len = PUMP.tip[1] - low; stream.visible = run > 0.02;
        if (stream.visible) { const w = 0.0135 * (0.45 + 0.55 * run) * (1 + 0.07 * Math.sin(t * 41)); stream.scale.set(w, len, w * (1 + 0.1 * Math.sin(t * 29 + 1))); stream.position.set(top.x + 0.0012 * Math.sin(t * 33), b.at[1] + low + len / 2, top.z); if ((next -= dt) <= 0) { next = 0.03; splash(world(b, PUMP.tip[0], low, PUMP.tip[2], _w), H > 0.5 ? 3 : 2, H > 0.5 ? 0.55 : 0.3, 0.0055); } }
      } else if (!J.wet && t > J.T[0]) { J.wet = true; sound('washHands', 0.85); }
      if (K === 'pump' && !J.wet && t > J.T[1]) J.wet = true;
      if (K === 'stand' && t > J.T[0] && t < J.T[2] && (next -= dt) <= 0) { next = 0.05; splash(world(b, 0, b.top + 0.02, 0.01, _w), 2, 0.3, 0.005); }
      if (t > J.T[2] + 0.25 && t < J.T[3] + 0.5 && (next -= dt) <= 0) { next = 0.07; const c = player.camera.position; splash(_w.set(c.x - Math.sin(player.yaw) * 0.14, c.y - 0.16, c.z - Math.cos(player.yaw) * 0.14), 2, 0.12, 0.0045); }
      if (!J.did && t > J.T[3] - 0.5) { J.did = true; clean.basin(); done('basin', J.before); } if (t >= J.T[4]) { job = null; player.washing = null; stream.visible = false; if (b.handle) pumpAt(b.handle, 1); api.times = (api.times || 0) + 1; }
    },
    clear() { if (job) { const J = job; job = null; player.washing = null; if (J.b.handle) pumpAt(J.b.handle, 1); if (J.kind === 'bath') { J.dead = true; undress(false); player.stand?.(); } else if (J.kind !== 'pump' && J.kind !== 'stand') { J.dead = true; dressed(J); changed(); } } if (drops) { falling.length = 0; drops.count = 0; stream.visible = false; for (const p of puffs) p.visible = false; } empty(); },
    get steaming() { return !!water?.visible; },
    /** For the loading screen's paints (src/ready.js). */
    stand(put) { ready(); put(drops.material, drops.geometry); put(stream.material, stream.geometry); const w = tubWater(); put(w.material, w.geometry); },
  };
  // ---- In the tub ----
  async function into(J) {
    await dark(true); if (J.dead) return; const b = J.b; undress(true); fill(b); b.door?.(0); J.seat = { seat: world(b, -0.19, b.floor - 0.04, 0), yaw: b.yaw + Math.PI / 2, seatH: 0.04, temp: true, approach: { ...world(b, 0.1, 0, b.out + 0.5), y: b.at[1] } }; player.sit(J.seat); player.pitch = -0.3; J.phase = 'wash'; J.t = 0; await dark(false); sound('bath', 0.9);
  }
  function bathing(J, dt) {
    if (J.phase !== 'wash') return; J.t += dt; const secs = WASH.bath.secs[0]; player.pitch = Math.max(-0.86, Math.min(0.5, player.pitch)); { const st = player.sitting; if (st) player.yaw = st.yaw + Math.max(-1.1, Math.min(1.1, Math.atan2(Math.sin(player.yaw - st.yaw), Math.cos(player.yaw - st.yaw)))); }
    // (Water off your arm as you wash it.)
    if (J.t < WASH.bath.wash * 3.2 && (next -= dt) <= 0) { next = 0.09; const H = player.washAt; if (H) splash(H, 2, 0.16, 0.005); }
    if (J.t >= secs || !player.sitting) { J.phase = 'out'; out(J); }
  }
  async function out(J) {
    await dark(true); if (J.dead) return; const b = J.b, [x, y, z, yaw] = J.back; pass(WASH.bath.mins[b.kind] || 30); clean.bath(); if (player.sitting) player.stand(); undress(false); b.door?.(1); if (b.kind === 'home') empty(); else if (water) water.visible = false;
    const to = world(b, 0.1, 0, b.out + 0.5); player.pos.set(to.x, y, to.z); player.body.setTranslation(player.pos, true); player.yaw = b.yaw + Math.PI + 0.6; player.pitch = -0.1; player.syncCamera(); job = null; player.washing = null; api.times = (api.times || 0) + 1; void x; void z; void yaw; await dark(false); done('bath', J.before, b.kind);
  }
  // ---- Your clothes ----
  // (What you have on comes off to be washed, in the dark of a blink, and goes on again wet.)
  async function strip(J) {
    await dark(true); if (J.dead) return; for (const [slot, key] of Object.entries(player.sheet.gear)) if (key && J.keys.includes(key)) { J.took.push({ slot, key }); player.sheet.unequip(slot); } if (J.took.length) remake();
    const P = player.pos; P.x = J.to.x; P.z = J.to.z; player.body.setTranslation(P, true); player.yaw = J.b.yaw; player.pitch = WASH.pitch.clothes; fill(J.b); show(J); J.phase = 'rub'; J.t = 0.3; await dark(false); if (J.off) finish(J, false);
  }
  async function finish(J, all) {
    if (J.phase === 'over') return; J.phase = 'over'; job = { ...J, kind: 'wait' }; player.washing = null; await dark(true); if (J.dead) return; if (all) { pass(WASH.clothes.mins); const map = new Map(J.keys.map((k) => [k, clean.washed(k)])); for (const o of J.took) o.key = map.get(o.key) || o.key; }
    const had = J.took.length; dressed(J); if (had) remake(); empty(); job = null; await dark(false); if (all) done('clothes', J.before);
  }
  const dressed = (J) => { for (const o of J.took || []) if (!player.sheet.gear[o.slot] && player.sheet.stack(o.key)) player.sheet.equip(o.key); J.took = []; };
  function show(J) { const k = J.keys.map(kindOfKey).find(isClothes); if (!k) return; cloth = foldedClothes(k).mesh; cloth.frustumCulled = false; scene.add(cloth); J.size = foldedClothes(k).half; }
  function place(J) { if (!cloth) return; const b = J.b, u = J.rub; world(b, J.x, TUB.high - 0.012 + 0.012 * u, b.out - 0.17, cloth.position); cloth.rotation.set(0.1 * (u - 0.5), b.yaw + 0.25 + 0.1 * Math.sin(J.t * 1.3), 0.22 * (u - 0.5)); cloth.scale.set(0.9 - 0.1 * u, Math.min(1, 0.045 / (J.size?.[1] || 0.05)), 0.95); }
  // ---- Water ----
  function fill(b) { if (!water) { water = tubWater(); water.renderOrder = 1; } water.position.copy(world(b, 0, TUB.high, 0)); water.rotation.y = b.yaw; water.visible = true; area().group.add(water); api.at = b; }
  function empty() { if (water) { water.removeFromParent(); water.visible = false; } if (cloth) { cloth.removeFromParent(); cloth = null; } }
  api.fill = fill; api.empty = empty;
  function steam(dt) {
    if (!puffs) return; const on = water?.visible && water.parent; for (const p of puffs) { const U = p.userData; if (!on) { p.visible = false; continue; } p.visible = true; U.k += dt * 0.22; if (U.k >= 1) { U.k -= 1; U.x = (Math.random() - 0.5) * 0.95; U.z = (Math.random() - 0.5) * 0.45; } const c = water.position, s = Math.sin(water.rotation.y), k = Math.cos(water.rotation.y); p.position.set(c.x + U.x * k + U.z * s + 0.04 * Math.sin(U.k * 7 + U.x * 9), c.y + 0.04 + U.k * 0.62, c.z - U.x * s + U.z * k); p.scale.setScalar(0.16 + 0.34 * U.k); p.material.opacity = 0.34 * Math.sin(Math.PI * Math.min(1, U.k * 1.05)); }
    if (on) water.position.y = world(api.at, 0, TUB.high, 0, _v).y + 0.0035 * Math.sin(performance.now() / 420);
  }
  function fall(dt) {
    if (!drops) return; for (let i = falling.length - 1; i >= 0; i--) { const f = falling[i]; f.t += dt; f.v[1] -= 9.8 * dt; for (let k = 0; k < 3; k++) f.p[k] += f.v[k] * dt; if (f.p[1] < f.low || f.t > 0.9) falling.splice(i, 1); } drops.count = falling.length; drops.visible = falling.length > 0;
    falling.forEach((f, i) => { _v.set(...f.v); const l = _v.length() || 1; _q.setFromUnitVectors(Y, _v.multiplyScalar(1 / l)); drops.setMatrixAt(i, _m.compose(_w.set(...f.p), _q, _s.set(f.s, f.s * (1 + l * 0.55), f.s))); }); if (drops.visible) drops.instanceMatrix.needsUpdate = true;
  }
  return api;
}

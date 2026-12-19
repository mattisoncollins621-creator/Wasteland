// Fire (D-091; Matt, Dec 18: "Oil lanterns can be thrown and possibly cause a fire if they break"; his card: "Small
// fire, if thrown at a person it lights them on fire and they try to put it out. May need gore for being burned
// too"). A small fire: the oil of one lantern burning where it spilled. It burns out by itself, hurts whoever stands
// in it, frightens people near it, and does not spread. A person it is thrown at, or who walks into it, is alight:
// they drop and roll until it is out (src/npc.js `ignite`), burned as they go, and stay scorched.
//
// The rules are FIRE (who is hurt and how much is worked out in src/main.js `fireTick`, by everyone's own sheet).
// What a fire looks like is here: tongues of flame drawn as one shape many times, brightening what is behind them
// and lighting nothing (a real light would cost the Chromebook a pause each time one was lit), and a scorch left on
// the ground.
import * as THREE from 'three';

/**
 * chance   how often a lantern that breaks starts a fire
 * life     seconds the spilled oil burns; radius: how far from its middle it burns (metres)
 * hurt     health a second taken from whoever stands in it; every: seconds between looks at who does
 * burn     health a second taken from a person who is alight; alight: the longest anyone burns (seconds)
 * scare    metres within which people who are awake run from a new fire; calm: for how many seconds
 * spare    seconds after someone has put themselves out in which a fire on the ground does not catch them again
 * most     fires burning in a place at once (a new one puts the oldest out); people: people alight at once
 * tongues  flames drawn for a fire on the ground, and on a person
 */
export const FIRE = { chance: 0.9, life: 9, radius: 0.75, hurt: 7, every: 0.25, burn: 4.5, alight: 4, scare: 7, calm: 9, spare: 8, most: 3, people: 4, tongues: [16, 9] };

const rand = (a, b) => a + Math.random() * (b - a);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3(), _c = new THREE.Color(), _e = new THREE.Euler();
const none = new THREE.Matrix4().makeScale(0, 0, 0);
const ON = ['pelvis', 'spine_02', 'spine_03', 'Head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r', 'thigh_l', 'thigh_r', 'calf_l'];

export function makeFire(scene) {
  const MOST = FIRE.most * FIRE.tongues[0] + FIRE.people * FIRE.tongues[1];
  // A tongue of flame: a bulb that comes to a point, its foot at the origin, pale yellow at the foot through orange
  // to a dull red at the tip. (Drawn as it is, not added to what is behind it: added to a sunlit street it was white.)
  const geo = new THREE.LatheGeometry([[0.02, 0], [0.5, 0.1], [0.46, 0.3], [0.26, 0.62], [0, 1]].map(([x, y]) => new THREE.Vector2(x, y)), 6);
  { const pos = geo.attributes.position, col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), c = y < 0.2 ? [1, 0.93, 0.5] : y < 0.45 ? [1, 0.66, 0.16] : y < 0.8 ? [0.96, 0.4, 0.07] : [0.75, 0.16, 0.04]; col.set(c, i * 3); }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide, fog: false }), MOST);
  mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false;
  for (let i = 0; i < MOST; i++) { mesh.setMatrixAt(i, none); mesh.setColorAt(i, _c.setRGB(1, 1, 1)); }
  scene.add(mesh);
  // What a fire leaves: a dark patch on the ground.
  const scorch = new THREE.InstancedMesh(new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b0907, transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), 8);
  scorch.frustumCulled = false; scorch.visible = false; scorch.count = 0; scene.add(scorch);
  let scorched = 0;
  const fires = [], people = [];
  const tongue = (spread, tall) => ({ a: rand(0, 6.28), r: Math.sqrt(Math.random()) * spread, ph: rand(0, 1), rate: rand(1.5, 2.6), tall: tall * rand(0.6, 1.25), wide: tall * rand(0.34, 0.52), lean: rand(-0.3, 0.3) });
  const api = {
    /** The fires on the ground (each { at, floor, t, life, r, by }), and the people alight (each { npc, t }). */
    fires, people,
    get burning() { return fires.length + people.length; },
    get marks() { return scorched; },
    /** A fire starts at `at` on the ground at height `floor`, set by `by` (who is to blame for what it does). */
    start(at, floor, by = null, life = FIRE.life) {
      if (fires.length >= FIRE.most) fires.shift();
      const F = { at: new THREE.Vector3(at.x, floor, at.z), floor, t: 0, life, r: FIRE.radius, by, look: 0, tongues: Array.from({ length: FIRE.tongues[0] }, () => tongue(FIRE.radius * 0.8, 0.6)) };
      fires.push(F);
      // (The scorch is there from the start, under the flames, and stays.)
      const i = scorched % 8; _m.compose(_p.set(at.x, floor + 0.012, at.z), _q.identity(), _s.set(FIRE.radius * rand(0.95, 1.2), 1, FIRE.radius * rand(0.95, 1.2))); scorch.setMatrixAt(i, _m);
      scorched++; scorch.count = Math.min(8, scorched); scorch.instanceMatrix.needsUpdate = true; scorch.visible = true;
      return F;
    },
    /** Flames on a person, for as long as `npc.burning` says they are alight. */
    ignite(npc) {
      if (people.some((P) => P.npc === npc)) return false;
      if (people.length >= FIRE.people) people.shift();
      const bones = ON.map((n) => npc.obj.getObjectByName(n)).filter(Boolean);
      people.push({ npc, t: 0, bones, tongues: Array.from({ length: FIRE.tongues[1] }, (_, i) => ({ ...tongue(0.1, 0.4), bone: i % Math.max(1, bones.length) })) });
      return true;
    },
    /** Each frame: the flames flicker and climb; a fire dies down over its last second and a half. */
    tick(dt) {
      if (!fires.length && !people.length) { if (mesh.visible) { mesh.visible = false; } return; }
      let i = 0;
      const put = (T, x, y, z, k) => {
        const u = (T.ph = (T.ph + dt * T.rate) % 1), h = T.tall * k * (0.55 + 0.45 * Math.sin(u * Math.PI)), w = T.wide * k * (1 - 0.5 * u);
        _e.set(T.lean * (1 - u), T.a + u * 2, T.lean * u); _q.setFromEuler(_e);
        _m.compose(_p.set(x, y + u * 0.12 * k, z), _q, _s.set(w, Math.max(0.001, h), w)); mesh.setMatrixAt(i, _m);
        // (each dims a little as it climbs and thins)
        mesh.setColorAt(i, _c.setRGB(1, 1 - 0.3 * u, 1 - 0.45 * u)); i++;
      };
      for (let n = fires.length - 1; n >= 0; n--) {
        const F = fires[n]; F.t += dt;
        if (F.t >= F.life) { fires.splice(n, 1); continue; }
        const k = Math.min(1, F.t / 0.35) * Math.min(1, (F.life - F.t) / 1.5);
        for (const T of F.tongues) put(T, F.at.x + Math.cos(T.a) * T.r, F.floor + 0.01, F.at.z + Math.sin(T.a) * T.r, k);
      }
      for (let n = people.length - 1; n >= 0; n--) {
        const P = people[n], B = P.npc.burning; P.t += dt;
        // (Out: the flames sink over half a second and are gone.)
        if (!B || B.out) { P.fade = (P.fade ?? 0.5) - dt; if (P.fade <= 0 || !P.npc.obj.parent) { people.splice(n, 1); continue; } }
        const k = Math.min(1, P.t / 0.25) * (P.fade != null ? Math.max(0, P.fade / 0.5) : 1);
        for (const T of P.tongues) { const b = P.bones[T.bone]; if (!b) continue; b.getWorldPosition(_p); put(T, _p.x + Math.cos(T.a) * T.r, _p.y, _p.z + Math.sin(T.a) * T.r, k); }
      }
      for (let j = i; j < (mesh.userData.used || 0); j++) mesh.setMatrixAt(j, none);
      mesh.userData.used = i; mesh.count = Math.max(i, 1); mesh.visible = i > 0;
      mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
    /** The fire on the ground that a point is in, or null (feet at `y`: a floor above or below is not in it). */
    at(x, y, z) { for (const F of fires) if (F.t > 0.2 && F.t < F.life - 0.8 && Math.hypot(x - F.at.x, z - F.at.z) < F.r && Math.abs(y - F.floor) < 1.2) return F; return null; },
    /** Nothing burning and no scorch (leaving a place). */
    clear() { fires.length = 0; people.length = 0; scorched = 0; scorch.count = 0; scorch.visible = false; mesh.visible = false; mesh.userData.used = 0; },
    dispose() { mesh.removeFromParent(); scorch.removeFromParent(); geo.dispose(); mesh.material.dispose(); scorch.geometry.dispose(); scorch.material.dispose(); },
  };
  return api;
}

/** Scorched: a person's own materials darkened towards char by `k` (0 none .. 1 burned black). Their materials are
 *  made their own the first time, so nobody else who shares them changes. */
export function char(npc, k) {
  const C = (npc._char ??= (() => {
    const list = [];
    npc.obj.traverse((o) => {
      if (!o.isMesh || o.userData.wound || o.userData.stump) return;
      const own = (m) => { const c = m.clone(); list.push({ m: c, base: m.color ? m.color.clone() : null }); return c; };
      o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    });
    return { list, k: 0 };
  })());
  if (k <= C.k) return C.k;
  C.k = Math.min(1, k);
  // (Darker, and a little towards a raw red-brown.)
  for (const { m, base } of C.list) if (base) m.color.setRGB(base.r * (1 - 0.74 * C.k), base.g * (1 - 0.83 * C.k), base.b * (1 - 0.86 * C.k));
  return C.k;
}

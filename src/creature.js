// A creature: an animal that is not a person, on the same character sheet and the same fighting rules as everyone
// else (phase 1 step 3, D-070). The first is the stand-in for phase 1: a mutated wild dog at the edge of town
// (Matt, Dec 17: "Can we make it a mutated wild dog?"). It keeps to its patch: it wanders and sniffs about, watches
// you when you come near, warns you off when you come close, bites if you crowd it or hit it, and runs when it is
// badly hurt. It is replaced when the creatures are designed for phase 5.
// A creature's body is one of two things behind the same few calls (play, update): the animal's own shape and
// moves from a file (public/assets/creatures/, listed in creatures.json), or, where no file is listed, a plain
// stand-in of blocks made here, so the rules can be built and tested before the shape arrives.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { Character } from './character.js';
import { ATTACKS, FIGHT, strike, tire, inReach } from './combat.js';
import { M } from './models/materials.js';
import { Ragdoll, DOG, RAG, PEOPLE_GROUPS } from './ragdoll.js';

/**
 * Each kind of creature. sheet: its attributes and skills (the same sheet as a person's). size: its solid shape
 * (a ball of `radius` with its middle `mid` above the ground) and `length` nose to tail for the stand-in.
 * walk, run: metres a second. patch: how far from home it wanders; leash: how far it will chase.
 * notice, warn, crowd: metres at which it watches you, warns you off, and counts you as crowding it;
 * patience: seconds of crowding before it bites.
 */
export const CREATURES = {
  dog: {
    name: 'Wild dog',
    sheet: { attributes: { strength: 4, agility: 7, endurance: 2, wits: 3, charm: 1 }, skills: { melee: 30, athletics: 40, survival: 40 } },
    size: { radius: 0.42, mid: 0.5, length: 1.15, height: 0.8 },
    attack: 'bite',
    walk: 1.0, run: 5.2, patch: 7, leash: 20, notice: 10, warn: 5, crowd: 2.4, patience: 1.3,
    // Its voice (D-085, Matt's recordings): which sound for what, and how many seconds between two growls and two barks.
    voice: { growl: 'dogGrowl', bark: 'dogBark', bite: 'dogBite', yelp: 'dogYelp', whimper: 'dogWhimper', whimperEvery: [2.6, 5], growlEvery: [3.2, 5.5], barkEvery: [1.1, 2.2] },
  },
};

const files = {};      // kind -> { scene, clips: { idle, walk, ... } } once loaded
// creatures.json: kind -> { file, scale, lift (metres), biteAt (s), clips: { move: clip name in the file },
//   turn: radians that bring the animal's spine onto the line the game calls forward (Meshy made the dog from a
//     three-quarter picture, so its body stands 22 degrees round and its neck bends back the other way, D-075),
//   neck: the neck's bones from the shoulders to the head; neckFix: radians along them that straighten the neck,
//   snout: metres from the animal's middle to the tip of its nose (where a bite lands) }
let info = {};
const BASE = import.meta.env.BASE_URL + 'assets/';
let loading = null;
/** Loads the creatures' shapes listed in creatures.json, once. A kind with no file (or a file that fails) gets the stand-in. */
export function loadCreatures() { return (loading ??= load(BASE)); }
async function load(base) {
  try { info = await fetch(`${base}creatures/creatures.json`).then((r) => (r.ok ? r.json() : {})); } catch { info = {}; }
  const loader = new GLTFLoader();
  await Promise.all(Object.entries(info).map(async ([kind, c]) => {
    if (!c?.file) return;
    try {
      const g = await loader.loadAsync(`${base}creatures/${c.file}`);
      const byName = Object.fromEntries(g.animations.map((a) => [a.name, a]));
      const clips = {};
      for (const [k, n] of Object.entries(c.clips || {})) if (byName[n]) clips[k] = byName[n];
      // (A little of its back hangs on the skeleton's root, which nothing moves: gone limp, that stayed up in the air as a spike. It goes with the hips. D-138.)
      g.scene.traverse((o) => { if (!o.isSkinnedMesh) return; const B = o.skeleton.bones.map((b) => b.name), from = B.indexOf('root'), to = B.indexOf('hips'), at = o.geometry.attributes.skinIndex; if (from < 0 || to < 0) return; for (let i = 0; i < at.count; i++) for (let j = 0; j < 4; j++) if (at.getComponent(i, j) === from) at.setComponent(i, j, to); });
      g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      files[kind] = { scene: g.scene, clips, info: c };
    } catch (e) { console.warn(`The ${kind}'s shape could not be loaded; using the stand-in.`, e); }
  }));
}
export const creatureInfo = (kind) => ({ ...CREATURES[kind], fromFile: !!files[kind], file: info[kind] || null });

const _up = new THREE.Vector3(0, 1, 0), _turn = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _q1 = new THREE.Quaternion();
const rand = (a, b) => a + Math.random() * (b - a);
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const ease = (u) => u * u * (3 - 2 * u);
/**
 * What a blow does to an animal, for the eye (D-090; Matt, Dec 18: punching the dog "doesn't feel like you're making
 * an impact"). It was a tilt of 13 degrees for a quarter of a second, and a slide of 40 cm; a person flinches with
 * their whole body and is held for a beat. push: an animal is lighter than a man: it slides this many times as far.
 * A light blow: for `flinch` seconds it is knocked sideways (`roll`, radians) and round (`twist`) and down (`dip`,
 * metres). A heavy blow, or the last of a combination, bowls it over: onto its side (`over`, radians) for as long
 * as its stagger, at least `down` seconds, then up. stop: the beat it is held for as the blow lands (light, heavy).
 */
/** A crash heard (D-091): far: it does not go to one further than this from its patch (metres); walk: seconds it
 *  gives itself to get there; stay: seconds it noses about there, least and most. */
export const CURIOUS = { far: 45, walk: 25, stay: [9, 16] };
export const KNOCK = { push: 1.6, flinch: 0.36, roll: 0.55, twist: 0.5, dip: 0.1, over: 1.35, down: 0.8, stop: [0.07, 0.12] };
/**
 * A dog with a leg off, or beaten down by a blow that was not to its head (D-138): it lies on its side whimpering, tries to get its head up and
 * its legs under it, weaker and weaker, and bleeds to death. odds: how often a killing blow leaves it so; time: seconds it has, [so, with a leg off]; low: the
 * health it has left; lift: radians its neck comes up; kick: radians its legs go; still: seconds after which it has done falling.
 */
export const LAID = { odds: 0.5, time: [[24, 38], [16, 26]], low: 3, lift: 1.0, kick: 0.4, still: 2.2 };
const turnTo = (yaw, want, by) => { const d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)); return yaw + Math.max(-by, Math.min(by, d)); };

/** The body from the animal's own file: its skinned shape and its clips. */
function fileBody(kind) {
  const F = files[kind], obj = new THREE.Group(), inner = SkeletonUtils.clone(F.scene);
  inner.scale.setScalar(F.info.scale || 1);
  inner.rotation.y = F.info.turn || 0;
  inner.position.y = F.info.lift || 0;              // Meshy's animals stand round their middle: up onto the ground
  obj.add(inner);
  const mixer = new THREE.AnimationMixer(inner), actions = {};
  let current = null, name = '';
  // The neck: straightened (neckFix), then turned towards whatever the animal is looking at (look: radians left or
  // right of where its body points, eased), a share at each bone, about the world's upright after the clip has posed it.
  const neck = []; if (F.info.neck) inner.traverse((o) => { if (o.isBone && F.info.neck.includes(o.name)) neck.push(o); });
  neck.sort((a, b) => F.info.neck.indexOf(a.name) - F.info.neck.indexOf(b.name));
  // (The turn is put on top of what the clip gave the bone, kept in `from`. A clip that holds still, as a dead
  // animal's does, writes nothing new to its bones, and a turn added to last frame's turn would wind the head round
  // and round and then tear the shape apart: Matt's videos of Dec 17, D-076. `put` is what was written last, so a
  // new pose from the clip can be told from our own.)
  const from = neck.map((b) => b.quaternion.clone()), put = neck.map(() => new THREE.Quaternion(9, 9, 9, 9));
  let look = 0, lookNow = 0;
  const bend = (dt) => {
    lookNow += (look - lookNow) * Math.min(1, dt * 8);
    const each = ((F.info.neckFix || 0) + lookNow) / (neck.length || 1);
    _turn.setFromAxisAngle(_up, each);
    for (let i = 0; i < neck.length; i++) {
      const b = neck[i];
      if (!b.quaternion.equals(put[i])) from[i].copy(b.quaternion);       // the clip has posed it afresh
      b.parent.getWorldQuaternion(_pq);
      b.quaternion.copy(from[i]).premultiply(_q1.copy(_pq).invert().multiply(_turn).multiply(_pq)).normalize();
      put[i].copy(b.quaternion);
    }
  };
  return {
    obj, fromFile: true,
    /** Turn the head towards something `a` radians to its left (+) or right (-) of where its body points. */
    lookAt(a) { look = Math.max(-0.95, Math.min(0.95, a)); },
    get playing() { return name; },
    has: (n) => !!F.clips[n],
    duration: (n) => F.clips[n]?.duration || 0.6,
    play(n, { once = false, fade = 0.18, speed = 1 } = {}) {
      if (!F.clips[n]) n = F.clips.idle ? 'idle' : Object.keys(F.clips)[0];
      if (name === n && !once) { current.setEffectiveTimeScale(speed); return; }
      const a = actions[n] ??= mixer.clipAction(F.clips[n]);
      a.reset(); a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity); a.clampWhenFinished = once;
      a.setEffectiveTimeScale(speed); a.setEffectiveWeight(1);
      if (current && current !== a) a.crossFadeFrom(current, fade, false);
      a.play(); current = a; name = n;
    },
    update(dt) { mixer.update(dt); bend(dt); },
    /** Its skeleton, and the clips letting go of it for good (it has gone limp: src/ragdoll.js). */
    get skeleton() { let s = null; inner.traverse((o) => { if (o.isSkinnedMesh) s ||= o.skeleton; }); return s; },
    letGo() { mixer.stopAllAction(); current = null; name = ''; },
    dispose() { mixer.stopAllAction(); mixer.uncacheRoot(inner); inner.traverse((o) => { if (o.isSkinnedMesh) o.skeleton.dispose(); }); },
  };
}

/** The stand-in body: a few blocks with legs that swing, a head that lowers, and a body that tips over. Plain on
 *  purpose; it is there so the game runs and is tested without the animal's file. */
function blockBody(kind) {
  const S = CREATURES[kind].size, obj = new THREE.Group(), tip = new THREE.Group();
  const mat = M.blanket(), dark = M.driftDark();          // textures the game already has (no flat colour: D-034)
  const made = [];
  const box = (w, h, d, m, x, y, z, parent = tip) => { const g = new THREE.BoxGeometry(w, h, d); made.push(g); const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = true; parent.add(o); return o; };
  const L = S.length, H = S.height, legH = H * 0.55;
  const torso = box(0.3, 0.3, L * 0.62, mat, 0, legH + 0.13, 0);
  const neck = new THREE.Group(); neck.position.set(0, legH + 0.22, L * 0.3); tip.add(neck);
  box(0.2, 0.2, 0.3, mat, 0, 0.06, 0.16, neck); box(0.12, 0.1, 0.16, dark, 0, 0.02, 0.36, neck);            // head and muzzle
  box(0.05, 0.1, 0.04, dark, 0.07, 0.2, 0.1, neck); box(0.05, 0.1, 0.04, dark, -0.07, 0.2, 0.1, neck);      // ears
  const tail = new THREE.Group(); tail.position.set(0, legH + 0.22, -L * 0.3); tip.add(tail);
  box(0.06, 0.06, 0.3, dark, 0, 0, -0.15, tail);
  const legs = [[0.11, L * 0.24], [-0.11, L * 0.24], [0.11, -L * 0.26], [-0.11, -L * 0.26]].map(([x, z]) => {
    const hip = new THREE.Group(); hip.position.set(x, legH, z); tip.add(hip);
    box(0.08, legH, 0.09, dark, 0, -legH / 2, 0, hip);
    return hip;
  });
  obj.add(tip);
  const MOVES = {      // swing: the legs' swing in radians; rate: strides a second; head: the neck's tilt (down is +)
    idle: { swing: 0, rate: 0, head: 0 }, walk: { swing: 0.45, rate: 1.5, head: 0.1 }, run: { swing: 0.95, rate: 3.2, head: -0.1 },
    alert: { swing: 0, rate: 0, head: -0.35 }, growl: { swing: 0, rate: 0, head: 0.45, crouch: 0.07 }, sniff: { swing: 0, rate: 0, head: 0.95 },
    howl: { swing: 0, rate: 0, head: -0.9 }, bite: { swing: 0, rate: 0, head: -0.2, lunge: 1, dur: 0.6 }, die: { swing: 0, rate: 0, head: 0.3, fall: 1, dur: 0.7 },
  };
  let name = 'idle', t = 0, phase = 0, head = 0, speed = 1, once = false;
  return {
    obj, fromFile: false,
    get playing() { return name; },
    has: (n) => !!MOVES[n],
    duration: (n) => MOVES[n]?.dur || 2.2,
    lookAt() {},
    play(n, o = {}) { if (!MOVES[n]) n = 'idle'; if (name === n && !o.once) { speed = o.speed ?? 1; return; } name = n; t = 0; speed = o.speed ?? 1; once = !!o.once; },
    update(dt) {
      const M = MOVES[name]; t += dt;
      phase += dt * M.rate * speed * Math.PI * 2;
      const s = Math.sin(phase) * M.swing;
      legs[0].rotation.x = s; legs[3].rotation.x = s; legs[1].rotation.x = -s; legs[2].rotation.x = -s;
      head += (M.head - head) * Math.min(1, dt * 7); neck.rotation.x = head;
      tail.rotation.x = name === 'growl' ? 0.5 : -0.3 + 0.2 * Math.sin(t * 5);
      const u = M.dur ? Math.min(1, t / M.dur) : 0;
      const lunge = M.lunge ? Math.sin(u * Math.PI) : 0;
      tip.position.set(0, -(M.crouch || 0) + 0.06 * lunge, 0.35 * lunge);
      tip.rotation.x = -0.25 * lunge;
      tip.rotation.z = M.fall ? u * u * (3 - 2 * u) * 1.5 : 0;
      if (M.fall) tip.position.y = -0.18 * u;
      torso.rotation.z = 0;
    },
    dispose() { made.forEach((g) => g.dispose()); },
  };
}

const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _r = new THREE.Vector3();

export class Creature {
  /** home: [x, y, z], the middle of its patch. */
  constructor(kind, area, home, { yaw = 0 } = {}) {
    const K = this.kind = CREATURES[kind];
    this.kindName = kind; this.name = K.name; this.area = area;
    this.sheet = new Character({ name: K.name, attributes: K.sheet.attributes, skills: K.sheet.skills });
    this.body = files[kind] ? fileBody(kind) : blockBody(kind);
    this.obj = this.body.obj; this.obj.name = `creature ${kind}`;
    area.group.add(this.obj);
    const p = area.onNav(home[0], home[1], home[2]);
    this.home = new THREE.Vector3(p.x, p.y, p.z);
    this.obj.position.copy(this.home);
    this.yaw = yaw; this.state = 'idle'; this.timer = rand(1, 3); this.foe = null; this.crowded = 0; this.cool = 0; this.blow = null;
    this.warned = false; this.mood = 0; this.reel = null; this.lunge = null; this.slide = new THREE.Vector3();
    this.agent = area.crowd.addAgent(p, { radius: 0.4, height: 1, maxAcceleration: 14, maxSpeed: K.walk, collisionQueryRange: 2.5, pathOptimizationRange: 8, separationWeight: 1.5 });
    this.rigid = area.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + K.size.mid, p.z));
    this.collider = area.world.createCollider(RAPIER.ColliderDesc.ball(K.size.radius).setCollisionGroups(PEOPLE_GROUPS), this.rigid);
    this.fightRadius = K.size.radius; this.fightTall = K.size.height * 0.6;
    this.body.play('idle');
  }

  // --- a fighter (src/combat.js) ---
  fightPos(out) { return out.set(this.obj.position.x, this.obj.position.y + (this.hurt ? 0.16 : this.kind.size.mid), this.obj.position.z); }
  /** A blow landed on it (or missed): it turns on whoever threw it, or runs if it is badly hurt. */
  // Senses (step 5b, D-080, src/senses.js): it notices the player by sight and by sound like anyone else.
  get facing() { return this.yaw; }
  onHeard(pos, by, kind) {
    if (by === this.area?.hero) this.aware = Math.max(this.aware || 0, 0.6);
    // A crash (D-091: a thrown thing as a distraction): at peace, it trots over to see, noses about there for a
    // while (`CURIOUS.stay` seconds), and wanders back to its patch.
    if (kind === 'crash' && this.sheet.alive && !this.foe && !this.reel && (this.state === 'idle' || this.state === 'roam' || this.state === 'return') && this.area && Math.hypot(pos.x - this.home.x, pos.z - this.home.z) < CURIOUS.far) {
      this.target = this.area.onNav(pos.x, pos.y, pos.z); this.agent.requestMoveTarget(this.target); this.returning = false;
      this.setState('roam'); this.timer = CURIOUS.walk; this.curious = { stay: rand(...CURIOUS.stay) };
    }
  }
  onStruck(res, by) {
    if (this.state === 'dead' || this.gone) return;
    if (!this.sheet.alive && this.staysHurt(res)) { this.sheet.health = LAID.low; res.down = false; res.hurt = true; }
    this.area?.onWound?.(this, res, by);                      // blood (src/gore.js)
    if (res.hit) { this.voice('yelp'); this.voiceT = 1.2; }
    // (A leg off, or beaten down: D-138.)
    if (this.sheet.alive && !this.hurt && (res.maimed || res.hurt)) { if (this.layHurt(by, !!res.maimed)) return; if (res.hurt) { this.sheet.health = 0; res.down = true; res.hurt = false; } }
    if (this.hurt && this.sheet.alive) { this.hurt.by = by; return; }
    if (!this.sheet.alive) { this.die(by); return; }
    this.foe = by; this.mood = 14;
    if (res.hit) this.knock(res, by);
    if (this.sheet.health < this.sheet.maxHealth * FIGHT.fleeBelow) this.setState('flee');
    else if (this.state !== 'attack') { this.setState('attack'); this.cool = Math.min(this.cool, 0.35); }
  }

  /** Whether what would have killed it leaves it lying badly hurt instead: not a blow to the head, nor fire, nor a second time. */
  staysHurt(res) { return !this.hurt && !!this.body.skeleton && res.hit && res.part !== 'head' && res.attack !== 'fire' && (res.weapon || res.shot || res.heavy) && (this.hurtDice || Math.random)() < LAID.odds; }
  /** Down it goes, alive (D-138). Returns false if it cannot (no bones to go limp). */
  layHurt(by, lost = false) {
    if (!this.limp(by)) return false;
    this.hurt = { t: 0, left: rand(...LAID.time[lost ? 1 : 0]), by, lost, drop: 0.6, base: null }; this.state = 'hurt'; this.blow = null; this.reel = null; this.lunge = null; this.foe = null; this.slide.set(0, 0, 0);
    this.sheet.health = Math.min(this.sheet.health, LAID.low); this.voiceT = 0.8;
    if (this.agent) { this.area.crowd.removeAgent(this.agent); this.agent = null; } this.collider.setEnabled(false);
    return true;
  }
  /** A frame of lying there: breath, the head coming up and going down again, the legs going; and the blood. */
  hurtTick(dt) {
    const H = this.hurt, R = this.rag; H.t += dt; H.left -= dt; this.voiceNow('whimper', dt);
    if ((H.drop -= dt) <= 0) { H.drop = rand(0.5, 1.4); this.area.onBleed?.(this, false, H.by); }
    if (R.active && R.t > LAID.still && !R.wet) R.freeze();
    if (R.active) H.base = null; else this.stir(H, Math.min(1, H.left / 8), dt);
    if (H.left <= 0) { this.sheet.health = 0; this.area.onBleed?.(this, true, H.by); this.die(H.by); }
  }
  /** Its tail comes down to the ground with the rest of it (it has no solid part of its own: src/ragdoll.js DOG). */
  tailDown(dt) {
    if (this.tailT > 2.5) return; const B = this.rag?.bones, T = B?.tail_01, E = B?.tail_06; if (!T || !E) return; this.tailT = this.rag.active ? 0 : (this.tailT || 0) + dt;
    this.obj.updateWorldMatrix(true, true); const a = T.getWorldPosition(_v), d = E.getWorldPosition(_w).sub(a), l = d.length() || 1, flat = Math.hypot(d.x, d.z), want = Math.asin(Math.max(-1, Math.min(1, (this.obj.position.y + 0.05 - a.y) / l))), off = want - Math.atan2(d.y, flat); if (Math.abs(off) < 0.02) return;
    if (flat < 0.05) d.set(Math.sin(this.yaw + Math.PI), 0, Math.cos(this.yaw + Math.PI)); const ax = _r.crossVectors(d, _up).normalize(); T.parent.getWorldQuaternion(_pq);
    T.quaternion.premultiply(_q1.copy(_pq).invert().multiply(_turn.setFromAxisAngle(ax, Math.max(-dt * 4, Math.min(dt * 4, off)))).multiply(_pq)).normalize();
  }
  /** The pose it came to rest in, and what little it can still do, `k` of it (1 .. 0). */
  stir(H, k, dt) {
    const B = this.rag.bones; if (!H.base) { H.base = {}; for (const n of ['spine_05', 'neck_01', 'neck1', 'frontUprL', 'frontUprR', 'rearUprL', 'rearUprR']) if (B[n]) H.base[n] = B[n].quaternion.clone(); H.s = 0; }
    H.s = Math.min(1, H.s + dt * 1.5); const w = k * H.s, t = H.t;
    for (const n in H.base) B[n].quaternion.copy(H.base[n]); this.obj.updateWorldMatrix(true, true);
    const turn = (n, axis, a) => { const b = B[n]; if (!H.base[n] || Math.abs(a) < 1e-4) return; b.parent.getWorldQuaternion(_pq); b.quaternion.premultiply(_q1.copy(_pq).invert().multiply(_turn.setFromAxisAngle(axis, a)).multiply(_pq)).normalize(); b.updateWorldMatrix(false, true); };
    // (Up comes the head, holds, and sinks back; between times it lies.)
    const lift = Math.max(0, Math.sin(t * 0.9) + 0.35 * Math.sin(t * 2.3 + 1)) / 1.35 * LAID.lift * w, N = B.neck_01.getWorldPosition(_v), far = B.head.getWorldPosition(_w).sub(N), ax = _r.crossVectors(far, _up);
    if (ax.lengthSq() > 1e-6) { ax.normalize(); const a = ax.clone(); turn('neck_01', a, lift * 0.55); turn('neck1', a, lift * 0.45); }
    // (Lying on its side, its legs go to and fro along the ground.)
    ['frontUprL', 'rearUprR', 'frontUprR', 'rearUprL'].forEach((n, i) => turn(n, _up, Math.sin(t * 3.1 + i * 1.9) * LAID.kick * w * (0.35 + 0.65 * Math.max(0, Math.sin(t * 0.7 + i)))));
    B.spine_05.scale.setScalar(1 + 0.022 * Math.sin(t * 5.2) * w);
  }

  /** Knocked back by a blow that landed: it slides back the blow's push, and can do nothing for its stagger. */
  knock(res, by) {
    const b = by.fightPos(_r), p = this.obj.position, d = Math.hypot(p.x - b.x, p.z - b.z) || 1, dx = (p.x - b.x) / d, dz = (p.z - b.z) / d;
    // (Bowled over by a heavy blow or the last of a combination; a bullet has no push to it: the dog flinches hard.)
    const heavy = !!(res.combo || (res.heavy && (res.push || 0) > 0.5)), push = (res.push || 0) * KNOCK.push;
    if (push > 0.02 && this.agent) {
      const to = this.area.onNav(p.x + dx * push, p.y, p.z + dz * push);
      this.slide.set(p.x - to.x, 0, p.z - to.z);                 // drawn where it was, then let go to where it now is
      this.agent.teleport(to);
    }
    this.reel = { t: 0, dur: Math.max(heavy ? KNOCK.down : 0.2, res.stagger || 0.2), side: Math.random() < 0.5 ? -1 : 1, over: heavy };
    this.hitStop = KNOCK.stop[heavy ? 1 : 0];                      // held for a beat as the blow lands
    this.blow = null; this.lunge = null;
  }

  /** Its voice, heard from where it stands: 'growl', 'bark', 'bite' or 'yelp' (the kind says which sound each is). */
  voice(what, vol = 1) { const v = this.kind.voice?.[what]; if (v && this.state !== 'dead') this.area?.onSound?.(v, this.obj.position, vol); }
  /** Growls or barks again once its last has had time to end. */
  voiceNow(what, dt) {
    const V = this.kind.voice; if (!V) return;
    if ((this.voiceT = (this.voiceT || 0) - dt) > 0) return;
    const [lo, hi] = V[what + 'Every'] || [3, 5]; this.voiceT = rand(lo, hi); this.voice(what);
  }

  setState(s) {
    if (this.state === s) return;
    this.state = s; this.blow = null; this.returning = false;
    if (s !== 'roam' && s !== 'idle') this.curious = null;       // (something more pressing than a crash)
    if (s === 'attack') { this.voice('bark'); this.voiceT = 0.9; }          // it comes for you with a bark
    const fast = s === 'attack' || s === 'flee';
    // (Closing with someone to bite them, it does not walk round them as it would round a stranger.)
    if (this.agent) { this.agent.collisionQueryRange = s === 'attack' ? 0.8 : 2.5; this.agent.separationWeight = s === 'attack' ? 0 : 1.5; }
    this.agent.maxSpeed = (fast ? this.kind.run : this.kind.walk) * this.sheet.moveFactor;
    if (s === 'idle') { this.timer = rand(2, 6); this.agent.resetMoveTarget(); }
    if (s === 'flee') { this.fleeT = 0; this.runFrom(); }
  }

  die(by = null) {
    if (this.gone) return;      // (as with people: Npc.die)
    this.state = 'dead'; this.blow = null; this.foe = null;
    // (Dead where it lay: what held it up lets go, and it settles.)
    if (this.hurt) { this.hurt = null; this.untouchable = true; this.rag.bones.spine_05?.scale.setScalar(1); this.rag.start(); return; }
    // (Its own file's body goes limp and falls as the physics has it, D-119; the stand-in of blocks plays its fall.)
    if (!this.limp(by)) this.body.play('die', { once: true, fade: 0.1 });
    this.area.crowd.removeAgent(this.agent); this.agent = null;
    this.collider.setEnabled(false);                         // a body on the ground is stepped over, not walked round
    this.untouchable = true;
  }

  /** Limp (src/ragdoll.js): from the pose it is in, pushed away from whoever killed it. Returns false with no bones. */
  limp(by = null) {
    const sk = this.body.skeleton; if (!sk) return false;
    const R = (this.rag ??= new Ragdoll(this.area, this.obj, sk, DOG, { onRest: () => this.area.onLimpRest?.(this) }));
    if (R.active) return true;
    const p = this.obj.position, b = by?.fightPos?.(_r), d = b ? Math.hypot(p.x - b.x, p.z - b.z) : 0, sp = d > 0.05 ? RAG.push.blow : 0;
    const ux = sp ? (p.x - b.x) / d : 0, uz = sp ? (p.z - b.z) / d : 0, v = this.agent?.velocity?.();
    this.obj.rotation.set(0, this.obj.rotation.y, 0);
    if (!R.start((P) => { const k = P.bone === 'spine2' || P.bone === 'neck_01' ? 1 : 0.5; return { x: (v?.x || 0) + ux * sp * k, y: sp ? RAG.up : 0, z: (v?.z || 0) + uz * sp * k }; })) return false;
    // (The clips put back what they had moved as they let go: a leg that has come off stays off.)
    const off = R.order.filter((b) => b.scale.x < 0.01); this.body.letGo(); for (const b of off) b.scale.setScalar(0.0001);
    for (const bone of R.order) bone.quaternion.copy(R.locals[bone.name]);
    R.sync();
    this.limpNow = true;
    return true;
  }
  /** Lying dead as it was kept (bodies stay, src/bodies.js): where and how it lay. */
  layAs(k) {
    this.state = 'dead'; this.blow = null; this.foe = null; this.untouchable = true;
    if (this.agent) { this.area.crowd.removeAgent(this.agent); this.agent = null; }
    this.collider.setEnabled(false);
    const sk = this.body.skeleton;
    if (!sk || !k.pose || !k.p) { this.body.play('die', { once: true, fade: 0 }); if (k.p) this.obj.position.set(k.p[0], k.p[1], k.p[2]); return; }
    this.obj.position.set(k.p[0], k.p[1], k.p[2]); this.obj.rotation.set(0, k.yaw || 0, 0); this.yaw = k.yaw || 0;
    const R = (this.rag ??= new Ragdoll(this.area, this.obj, sk, DOG, { onRest: () => this.area.onLimpRest?.(this) }));
    this.body.letGo();
    if (R.setPose(k.pose)) this.limpNow = true; else this.body.play('die', { once: true, fade: 0 });
  }
  limpKnock(hit, v) { const R = this.rag; if (!R || !this.limpNow) return false; if (!R.active && !R.start()) return false; R.knock(hit, v); return true; }

  /** A point to run to: away from whoever hurt it, as far as its leash allows. */
  runFrom() {
    const f = this.foe?.fightPos(_r) ?? this.home, p = this.obj.position;
    let best = null, bestD = -1;
    for (let i = 0; i < 8; i++) {
      const a = Math.atan2(p.x - f.x, p.z - f.z) + rand(-1.1, 1.1), d = rand(9, 16);
      const q = this.area.onNav(p.x + Math.sin(a) * d, p.y, p.z + Math.cos(a) * d);
      if (Math.hypot(q.x - this.home.x, q.z - this.home.z) > this.kind.leash) continue;
      const far = Math.hypot(q.x - f.x, q.z - f.z);
      if (far > bestD) { bestD = far; best = q; }
    }
    if (best) this.agent.requestMoveTarget(best);
  }

  /** One frame. hero: the player (a fighter); others: everyone else who can fight (townsfolk). */
  get solid() { return this.rigid; }
  update(dt, area, hero) {
    const K = this.kind, B = this.body, o = this.obj;
    this.sheet.tick(dt); this.sheet.breathe(dt);
    if (this.state === 'dead') {
      if (!this.limpNow) B.update(dt); else this.tailDown(dt);
      return;
    }
    if (this.hurt) { this.tailDown(dt); this.hurtTick(dt); return; }
    const p = this.agent.position(), v = this.agent.velocity(), speed = Math.hypot(v.x, v.z);
    o.position.set(p.x, p.y, p.z);
    this.cool -= dt; this.mood -= dt;
    if (this.foe && (!this.foe.sheet?.alive || this.foe.gone)) this.foe = null;

    // What it makes of the player: how near, and for how long.
    const hp = hero?.sheet?.alive && !hero.gone ? hero.fightPos(_v) : null;
    const dHero = hp ? Math.hypot(hp.x - p.x, hp.z - p.z) : Infinity, sameLevel = hp ? Math.abs(hp.y - K.size.mid - p.y) < 2.2 : false;
    // (It reacts to the player once it has half noticed them, or they are on top of it: creep past unseen and it sleeps on.)
    const near = sameLevel && ((this.aware ?? 1) >= 0.5 || dHero < 1.6) ? dHero : Infinity;
    const fromHome = Math.hypot(p.x - this.home.x, p.z - this.home.z);
    if (near < K.crowd && !hero.safe) this.crowded += dt; else this.crowded = Math.max(0, this.crowded - dt * 0.5);

    let face = null, moving = speed > 0.2, reeling = false;
    if (this.reel) {
      // Hit: for the length of the stagger it only keeps its feet, facing whoever hit it.
      this.reel.t += dt;
      if (this.reel.t >= this.reel.dur) this.reel = null;
      else { reeling = true; const fp = this.foe?.fightPos(_w); if (fp) face = Math.atan2(fp.x - p.x, fp.z - p.z); B.play(B.has('growl') ? 'growl' : 'idle'); }
    }
    if (reeling) { /* nothing else this frame */ } else if (this.state === 'attack') {
      const foe = this.foe, fp = foe?.fightPos(_w);
      if (!foe || fromHome > K.leash || (this.mood <= 0 && Math.hypot(fp.x - p.x, fp.z - p.z) > K.warn * 1.6)) { this.foe = null; this.setState('return'); }
      else if (this.sheet.health < this.sheet.maxHealth * FIGHT.fleeBelow) this.setState('flee');
      else if (foe.safe) { this.agent.resetMoveTarget(); this.blow = null; face = Math.atan2(fp.x - p.x, fp.z - p.z); B.play('growl'); }      // the player is in a menu: it waits
      else {
        // It keeps a spring's length away between bites (so the spring can be seen), and backs off if crowded.
        const reach = ATTACKS[K.attack].reach, close = inReach(this, foe, reach * 0.8), d = Math.hypot(fp.x - p.x, fp.z - p.z), tooNear = !this.blow && inReach(this, foe, reach * 0.3);
        face = Math.atan2(fp.x - p.x, fp.z - p.z);
        // (It closes to a spring's length of where they will be in a moment, so someone walking is caught up with.)
        const closeIn = () => {
          if ((this.repath = (this.repath || 0) - dt) > 0) return;
          const stand = reach * 0.5 + this.fightRadius + (foe.fightRadius ?? 0.35), k = Math.max(0, d - stand) / (d || 1);
          this.agent.requestMoveTarget(area.onNav(p.x + (fp.x - p.x) * k, p.y, p.z + (fp.z - p.z) * k)); this.repath = 0.15;
        };
        if (this.blow) {
          // The lunge is under way: it stays with its target, and the bite lands at its moment if they are in reach.
          if (!close && !this.blow.done) closeIn();
          this.blow.t -= dt;
          if (this.blow.t <= 0 && !this.blow.done) {
            this.blow.done = true;
            if (inReach(this, foe, reach)) { const res = strike(this, foe, ATTACKS[K.attack]); foe.onStruck?.(res, this); this.lastBlow = res; if (res.hit) this.mood = 14; }
          }
          if (this.blow.t <= -this.blow.rest) this.blow = null;
        } else if (close && this.cool <= 0) {
          this.agent.resetMoveTarget();
          // (the blow lands `windup` seconds in by the rules; an animal's own clip may put its bite elsewhere: biteAt)
          const at = (B.fromFile && info[this.kindName]?.biteAt) || ATTACKS[K.attack].windup; if (foe.sure) foe.onAttackComing(this, ATTACKS[K.attack], at, 'head');      // (you: the moment to parry it, D-136)
          this.blow = { t: at, rest: Math.max(0.2, B.duration('bite') - at), done: false };
          // The lunge: it springs far enough that its teeth are on the target's body when the bite lands.
          const snout = (B.fromFile && info[this.kindName]?.snout) || K.size.length * 0.5;
          const far = Math.hypot(fp.x - p.x, fp.z - p.z) - snout - Math.min(0.18, (foe.fightRadius ?? 0.35) * 0.5);
          this.lunge = { t: 0, at, back: 0.32, far: Math.max(-0.2, Math.min(ATTACKS[K.attack].lunge, far)), foe, snout, max: ATTACKS[K.attack].lunge };
          this.cool = ATTACKS[K.attack].cooldown * rand(0.9, 1.25);
          tire(this, ATTACKS[K.attack]);
          B.play('bite', { once: true, fade: 0.08 }); this.voice('bite'); this.voiceT = 1.4;
        } else if (!close) closeIn();
        else if (tooNear) this.agent.requestMoveVelocity({ x: (p.x - fp.x) / (d || 1) * 1.6, y: 0, z: (p.z - fp.z) / (d || 1) * 1.6 });
        else this.agent.resetMoveTarget();
        if (!this.blow) { B.play(moving ? 'run' : 'growl', { speed: moving ? Math.max(0.6, speed / K.run) : 1 }); this.voiceNow(moving ? 'bark' : 'growl', dt); }
      }
    } else if (this.state === 'flee') {
      this.fleeT += dt;
      const fp = this.foe?.fightPos(_w), away = fp ? Math.hypot(fp.x - p.x, fp.z - p.z) : Infinity;
      if (!moving && this.fleeT > 0.6) {
        // Got as far as it can: watch whoever it ran from, and run again if they come on.
        if (fp) face = Math.atan2(fp.x - p.x, fp.z - p.z);
        B.play('growl');
        if (away < K.warn * 1.4 && this.fleeT > 1.2) { this.fleeT = 0; this.runFrom(); }
        else if ((away > K.notice * 1.5 && this.fleeT > 6) || !fp) { this.foe = null; this.setState('return'); }      // left alone: back to its patch
      } else B.play('run', { speed: Math.max(0.6, speed / K.run) });
    } else {
      // At peace: wandering its patch, unless the player is near. Badly hurt, it keeps well away instead.
      const hurt = this.sheet.health < this.sheet.maxHealth * FIGHT.fleeBelow;
      if (hurt && near < K.notice * 0.8 && hero) { this.foe = hero; this.setState('flee'); }
      else if (near < K.crowd && this.crowded > K.patience && hero) { this.foe = hero; this.mood = 10; this.setState('attack'); }
      else if (near < K.warn) {
        if (this.state !== 'warn') { this.setState('warn'); this.agent.resetMoveTarget(); this.onWarn?.(this); this.voiceT = 0; }
        face = Math.atan2(hp.x - p.x, hp.z - p.z); B.play('growl'); this.voiceNow('growl', dt);
      } else if (near < K.notice) {
        if (this.state !== 'watch') { this.setState('watch'); this.agent.resetMoveTarget(); }
        face = Math.atan2(hp.x - p.x, hp.z - p.z); B.play(B.has('alert') ? 'alert' : 'idle');
      } else if (this.state === 'warn' || this.state === 'watch') this.setState('idle');
      else if (this.state === 'return') {
        if (!this.returning) { this.agent.requestMoveTarget(this.home); this.returning = true; }
        B.play(moving ? 'walk' : 'idle', { speed: moving ? Math.max(0.5, speed / K.walk) : 1 });
        if (fromHome < K.patch * 0.6) { this.returning = false; this.setState('idle'); }
      } else if (this.state === 'roam') {
        B.play(moving ? 'walk' : 'idle', { speed: moving ? Math.max(0.5, speed / K.walk) : 1 });
        if ((this.timer -= dt) <= 0 || (this.target && Math.hypot(p.x - this.target.x, p.z - this.target.z) < 0.5)) {
          this.setState('idle');
          // (Come to see what the crash was: nose down over it for a while before going back.)
          if (this.curious) { this.timer = this.curious.stay; this.pose = 'sniff'; this.poseT = this.curious.stay; B.play(B.has('sniff') ? 'sniff' : 'idle'); this.curious = null; this.looked = (this.looked || 0) + 1; }
        }
      } else {
        // idle: stand a while (sometimes nose down, now and then a howl), then pick somewhere else in the patch
        if ((this.timer -= dt) <= 0) {
          const a = rand(0, Math.PI * 2), d = rand(1.5, K.patch);
          this.target = area.onNav(this.home.x + Math.sin(a) * d, this.home.y, this.home.z + Math.cos(a) * d);
          this.agent.requestMoveTarget(this.target);
          this.setState('roam'); this.timer = 14;
        } else if (!this.pose || this.poseT <= 0) { this.pose = Math.random() < 0.5 ? 'sniff' : Math.random() < 0.12 ? 'howl' : 'idle'; this.poseT = rand(2, 4.5); B.play(B.has(this.pose) ? this.pose : 'idle'); }
        else this.poseT -= dt;
      }
    }
    if (this.state !== 'idle') this.pose = null;

    // Turning: towards where it is going, or towards who it is watching.
    if (face == null && speed > 0.2) face = Math.atan2(v.x, v.z);
    if (face != null) this.yaw = turnTo(this.yaw, face, dt * (this.state === 'attack' ? 11 : 5));
    o.rotation.set(0, this.yaw, 0);
    // Its head follows whoever it is watching, warning or fighting (as far as a neck turns).
    const eyeOn = this.state === 'attack' || this.state === 'warn' || this.state === 'watch' ? (this.foe || hero) : null, ep = eyeOn?.sheet?.alive ? eyeOn.fightPos(_w) : null;
    B.lookAt(ep ? wrap(Math.atan2(ep.x - p.x, ep.z - p.z) - this.yaw) : 0);
    // What is drawn away from where it stands: the spring of a bite, out and back, and the slide of a blow taken.
    if (this.lunge) {
      const L = this.lunge; L.t += dt;
      if (L.t < L.at && L.foe?.sheet?.alive) {                     // until the bite, the spring is to where they are now
        const f = L.foe.fightPos(_w), far = Math.hypot(f.x - p.x, f.z - p.z) - L.snout - Math.min(0.18, (L.foe.fightRadius ?? 0.35) * 0.5);
        L.far = Math.max(-0.2, Math.min(L.max, far));
      }
      const u = L.t < L.at ? ease(Math.min(1, L.t / L.at)) : 1 - ease(Math.min(1, (L.t - L.at) / L.back));
      o.position.x += Math.sin(this.yaw) * L.far * u; o.position.z += Math.cos(this.yaw) * L.far * u; o.position.y += 0.1 * Math.max(0, L.far) * Math.sin(Math.PI * Math.min(1, L.t / (L.at + L.back)));
      if (L.t >= L.at + L.back) this.lunge = null;
    }
    if (this.slide.lengthSq() > 1e-6) { this.slide.multiplyScalar(Math.max(0, 1 - dt * 11)); o.position.x += this.slide.x; o.position.z += this.slide.z; }
    if (this.reel) {
      const R = this.reel;
      if (R.over) {
        // Bowled over: onto its side as it slides, lying there, then up onto its feet over the last fifth of a second.
        const up = Math.max(0.2, R.dur - 0.22), k = R.t < 0.14 ? ease(R.t / 0.14) : R.t > up ? 1 - ease(Math.min(1, (R.t - up) / Math.max(0.05, R.dur - up))) : 1;
        o.rotation.z = KNOCK.over * k * R.side; o.rotation.y += KNOCK.twist * 0.6 * k * R.side; o.position.y += 0.03 * k;
      } else if (R.t < KNOCK.flinch) { const k = Math.sin(Math.PI * R.t / KNOCK.flinch); o.rotation.z = KNOCK.roll * k * R.side; this.rolled = Math.max(this.rolled || 0, Math.abs(o.rotation.z)); o.rotation.y += KNOCK.twist * k * R.side; o.position.y -= KNOCK.dip * k; }
    }
    { const c = (this._bodyAt ??= { x: NaN, y: 0, z: 0 }), y = p.y + K.size.mid;      // (only when it has moved, D-101: see Npc.bodyTo)
      if (Math.abs(c.x - p.x) >= 1e-3 || Math.abs(c.y - y) >= 1e-3 || Math.abs(c.z - p.z) >= 1e-3) { c.x = p.x; c.y = y; c.z = p.z; this.rigid.setNextKinematicTranslation(c); area.moving.add(this); } }
    if (this.hitStop > 0) this.hitStop -= dt; else B.update(dt);
  }

  dispose(area) {
    this.gone = true;
    if (this.agent) area.crowd.removeAgent(this.agent);
    area.moving.delete(this); area.world.removeRigidBody(this.rigid);
    this.rag?.dispose();
    this.body.dispose();
    area.group.remove(this.obj);
  }
}

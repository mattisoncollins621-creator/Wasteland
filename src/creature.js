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
import { ATTACKS, FIGHT, strike, inReach } from './combat.js';
import { M } from './models/materials.js';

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
  },
};

const files = {};      // kind -> { scene, clips: { idle, walk, ... } } once loaded
let info = {};         // creatures.json: kind -> { file, scale, turn, lift (metres), biteAt (s), clips: { move: clip name in the file } }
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
      g.scene.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
      files[kind] = { scene: g.scene, clips, info: c };
    } catch (e) { console.warn(`The ${kind}'s shape could not be loaded; using the stand-in.`, e); }
  }));
}
export const creatureInfo = (kind) => ({ ...CREATURES[kind], fromFile: !!files[kind], file: info[kind] || null });

const rand = (a, b) => a + Math.random() * (b - a);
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
  return {
    obj, fromFile: true,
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
    update(dt) { mixer.update(dt); },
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
    this.warned = false; this.mood = 0; this.flinch = 0;
    this.agent = area.crowd.addAgent(p, { radius: 0.4, height: 1, maxAcceleration: 14, maxSpeed: K.walk, collisionQueryRange: 2.5, pathOptimizationRange: 8, separationWeight: 1.5 });
    this.rigid = area.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(p.x, p.y + K.size.mid, p.z));
    this.collider = area.world.createCollider(RAPIER.ColliderDesc.ball(K.size.radius), this.rigid);
    this.fightRadius = K.size.radius; this.fightTall = K.size.height * 0.6;
    this.body.play('idle');
  }

  // --- a fighter (src/combat.js) ---
  fightPos(out) { return out.set(this.obj.position.x, this.obj.position.y + this.kind.size.mid, this.obj.position.z); }
  /** A blow landed on it (or missed): it turns on whoever threw it, or runs if it is badly hurt. */
  onStruck(res, by) {
    if (this.state === 'dead') return;
    if (!this.sheet.alive) { this.die(); return; }
    this.foe = by; this.mood = 14;
    if (res.hit) this.flinch = 0.18;
    if (this.sheet.health < this.sheet.maxHealth * FIGHT.fleeBelow) this.setState('flee');
    else if (this.state !== 'attack') { this.setState('attack'); this.cool = Math.min(this.cool, 0.35); }
  }

  setState(s) {
    if (this.state === s) return;
    this.state = s; this.blow = null; this.returning = false;
    const fast = s === 'attack' || s === 'flee';
    this.agent.maxSpeed = (fast ? this.kind.run : this.kind.walk) * this.sheet.moveFactor;
    if (s === 'idle') { this.timer = rand(2, 6); this.agent.resetMoveTarget(); }
    if (s === 'flee') { this.fleeT = 0; this.runFrom(); }
  }

  die() {
    this.state = 'dead'; this.blow = null; this.foe = null;
    this.body.play('die', { once: true, fade: 0.1 });
    this.area.crowd.removeAgent(this.agent); this.agent = null;
    this.collider.setEnabled(false);                         // a body on the ground is stepped over, not walked round
    this.untouchable = true;
  }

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
  update(dt, area, hero) {
    const K = this.kind, B = this.body, o = this.obj;
    this.sheet.tick(dt);
    if (this.state === 'dead') { B.update(dt); return; }
    const p = this.agent.position(), v = this.agent.velocity(), speed = Math.hypot(v.x, v.z);
    o.position.set(p.x, p.y, p.z);
    this.cool -= dt; this.mood -= dt;
    if (this.foe && (!this.foe.sheet?.alive || this.foe.gone)) this.foe = null;

    // What it makes of the player: how near, and for how long.
    const hp = hero?.sheet?.alive && !hero.gone ? hero.fightPos(_v) : null;
    const dHero = hp ? Math.hypot(hp.x - p.x, hp.z - p.z) : Infinity, sameLevel = hp ? Math.abs(hp.y - K.size.mid - p.y) < 2.2 : false;
    const near = sameLevel ? dHero : Infinity;
    const fromHome = Math.hypot(p.x - this.home.x, p.z - this.home.z);
    if (near < K.crowd && !hero.safe) this.crowded += dt; else this.crowded = Math.max(0, this.crowded - dt * 0.5);

    let face = null, moving = speed > 0.2;
    if (this.state === 'attack') {
      const foe = this.foe, fp = foe?.fightPos(_w);
      if (!foe || fromHome > K.leash || (this.mood <= 0 && Math.hypot(fp.x - p.x, fp.z - p.z) > K.warn * 1.6)) { this.foe = null; this.setState('return'); }
      else if (this.sheet.health < this.sheet.maxHealth * FIGHT.fleeBelow) this.setState('flee');
      else if (foe.safe) { this.agent.resetMoveTarget(); this.blow = null; face = Math.atan2(fp.x - p.x, fp.z - p.z); B.play('growl'); }      // the player is in a menu: it waits
      else {
        const reach = ATTACKS[K.attack].reach, close = inReach(this, foe, reach * 0.8);
        face = Math.atan2(fp.x - p.x, fp.z - p.z);
        if (this.blow) {
          // The lunge is under way: the bite lands at its moment if the target is still in reach.
          this.blow.t -= dt;
          if (this.blow.t <= 0 && !this.blow.done) {
            this.blow.done = true;
            if (inReach(this, foe, reach)) { const res = strike(this, foe, ATTACKS[K.attack]); foe.onStruck?.(res, this); this.lastBlow = res; if (res.hit) this.mood = 14; }
          }
          if (this.blow.t <= -this.blow.rest) this.blow = null;
        } else if (close && this.cool <= 0) {
          this.agent.resetMoveTarget();
          // (the blow lands `windup` seconds in by the rules; an animal's own clip may put its bite elsewhere: biteAt)
          const at = (B.fromFile && info[this.kindName]?.biteAt) || ATTACKS[K.attack].windup;
          this.blow = { t: at, rest: Math.max(0.2, B.duration('bite') - at), done: false };
          this.cool = ATTACKS[K.attack].cooldown * rand(0.9, 1.25);
          B.play('bite', { once: true, fade: 0.08 });
        } else if (!close) {
          if ((this.repath = (this.repath || 0) - dt) <= 0) { this.agent.requestMoveTarget(area.onNav(fp.x, p.y, fp.z)); this.repath = 0.25; }
        } else this.agent.resetMoveTarget();
        if (!this.blow) B.play(moving ? 'run' : 'growl', { speed: moving ? Math.max(0.6, speed / K.run) : 1 });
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
        if (this.state !== 'warn') { this.setState('warn'); this.agent.resetMoveTarget(); this.onWarn?.(this); }
        face = Math.atan2(hp.x - p.x, hp.z - p.z); B.play('growl');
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
        if ((this.timer -= dt) <= 0 || (this.target && Math.hypot(p.x - this.target.x, p.z - this.target.z) < 0.5)) this.setState('idle');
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
    if (face != null) this.yaw = turnTo(this.yaw, face, dt * (this.state === 'attack' ? 9 : 5));
    o.rotation.y = this.yaw;
    if (this.flinch > 0) { this.flinch -= dt; o.position.y += 0.03 * Math.sin(this.flinch * 35); }
    this.rigid.setNextKinematicTranslation({ x: p.x, y: p.y + K.size.mid, z: p.z });
    B.update(dt);
  }

  dispose(area) {
    this.gone = true;
    if (this.agent) area.crowd.removeAgent(this.agent);
    area.world.removeRigidBody(this.rigid);
    this.body.dispose();
    area.group.remove(this.obj);
  }
}

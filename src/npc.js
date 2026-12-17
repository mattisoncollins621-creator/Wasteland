// A person. Every person cycles through claimable spots: walk there, do the spot's visible action, move on.
// This is the phase 0 miniature of the "clock and schedules" system - no real schedules yet.
import * as THREE from 'three';
import { townsperson } from './character.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { makeCharacter, clips, sitForward, sitBottom, lie, PEOPLE_LOD } from './assets.js';
import { NPC as CFG } from './config.js';

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const _sphere = new THREE.Sphere();
const WORK_ANIMS = ['Interact', 'PickUp_Table', 'Chest_Open'];
const STAND_ANIMS = ['Idle_Loop', 'Idle_Loop', 'Idle_Talking_Loop', 'Idle_FoldArms_Loop'];

export class NPC {
  constructor(index, area, { script = null, pos = null, yaw = 0 } = {}) {
    this.index = index;
    const { obj, body, headMesh, scale, set } = makeCharacter(index);
    this.walk = set === 'f' ? 'Walk_F_Loop' : 'Walk_Loop';     // women have their own walk (assets.js womensWalk)
    this.obj = obj; this.mesh = body; this.headMesh = headMesh; this.scale = scale;     // women are shown smaller (assets.js, SET_SCALE)
    this.far = false;
    this.sheet = townsperson(index + 1, ['work_clothes', 'dock_coat'][index % 2]);   // the same sheet as the player's (D-063)
    this.mixer = new THREE.AnimationMixer(obj);
    this.actions = {}; this.current = null; this.currentName = '';
    this.state = 'act'; this.timer = 0; this.spot = null; this.yaw = yaw; this.animAcc = 0; this.stuck = 0;
    this.script = script; this.scriptIndex = 0; this.queued = null;
    area.group.add(obj);

    this.body = area.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    area.world.createCollider(RAPIER.ColliderDesc.capsule(CFG.height / 2 - CFG.radius, CFG.radius), this.body);

    if (script) {
      obj.position.set(pos[0], pos[1], pos[2]);
      this.state = 'script'; this.timer = 0;
    } else {
      // Start already doing something at a spot, so the scene is varied from the first frame. With more people than
      // spots (the benchmark asks for 100), the rest stroll between random places and take a spot when one frees up.
      const spot = area.freeSpot(null);
      const p = spot ? spot.approach : this.randomPlace(area);
      this.agent = area.crowd.addAgent({ x: p.x, y: p.y, z: p.z }, {
        radius: CFG.radius, height: CFG.height, maxAcceleration: 6, maxSpeed: CFG.walkSpeed * rand(0.85, 1.15),
        collisionQueryRange: 2.5, pathOptimizationRange: 9, separationWeight: 2,
      });
      obj.position.copy(p);
      if (spot) { spot.claimedBy = this; this.spot = spot; this.arrive(true); } else this.stroll(area);
    }
    obj.rotation.y = this.yaw;
  }

  /** A random walkable point (or, failing that, any spot's approach point). */
  randomPlace(area) {
    const r = area.query.findRandomPoint();
    if (r.success) return new THREE.Vector3(r.randomPoint.x, r.randomPoint.y, r.randomPoint.z);
    const s = area.spots[Math.floor(Math.random() * area.spots.length)];
    return s.approach.clone();
  }

  /** No spot free: walk to a random place, then look for a spot again. */
  stroll(area) {
    this.spot = null;
    this.target = this.randomPlace(area);
    this.agent.requestMoveTarget({ x: this.target.x, y: this.target.y, z: this.target.z });
    this.state = 'stroll'; this.stuck = 0;
  }

  play(name, { once = false, fade = 0.2 } = {}) {
    if (this.currentName === name && !once) return;
    const a = this.actions[name] ??= this.mixer.clipAction(clips[name]);
    a.reset();
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = once;
    a.setEffectiveTimeScale(1); a.setEffectiveWeight(1);
    if (this.current && this.current !== a) a.crossFadeFrom(this.current, fade, false);
    a.play();
    this.current = a; this.currentName = name;
  }

  /** Where a sitter stands just before sitting (and just after rising): in front of the seat, facing away from it. */
  seatFront(s, out) {
    const f = sitForward * this.scale;
    return out.set(s.seat.x + Math.sin(s.yaw) * f, s.approach.y, s.seat.z + Math.cos(s.yaw) * f);
  }

  /** Getting into or out of a chair smoothly (phase 1 step 2, D-060): instead of jumping from where they arrived to
   *  the seat, people step round the side of the chair to stand in front of it, turning as they go, and back out the
   *  same way after they stand up. A curve from a to b bending round c, over `dur` seconds. */
  glide(a, b, out, dur = 1.15) {
    const s = this.spot, side = this.index % 2 ? 1 : -1;
    const c = new THREE.Vector3(s.seat.x + Math.cos(s.yaw) * 0.7 * side, s.approach.y, s.seat.z - Math.sin(s.yaw) * 0.7 * side);
    this.path = { a: a.clone(), b: b.clone(), c, t: 0, dur, out, yaw0: this.yaw };
    this.state = 'glide';
  }

  arrive(instant = false) {
    const s = this.spot;
    this.agent.resetMoveTarget();
    this.yaw = s.yaw;
    this.queued = null;
    if (s.type === 'sit') {
      // The sit pose moves the hips behind the feet, so stand that far in front of the seat.
      // Rest the seat of the trousers on the seat (s.seatH above the floor); a smaller person sits a little higher.
      const f = sitForward * this.scale, up = (s.seatH ?? sitBottom) - sitBottom * this.scale;
      this.obj.position.set(s.seat.x + Math.sin(s.yaw) * f, s.seat.y + up, s.seat.z + Math.cos(s.yaw) * f);
      this.keepSpace(this.obj.position);
      if (instant) this.play('Sitting_Idle_Loop', { fade: 0 });
      else { this.play('Sitting_Enter', { once: true }); this.queued = { t: clips.Sitting_Enter.duration - 0.05, name: 'Sitting_Idle_Loop' }; }
      this.timer = rand(12, 35);
    } else if (s.type === 'sleep') {
      // The spot's seat is the middle of the mattress top and its yaw points at the headboard: turn the lying body to
      // match, then put the top of the head s.head metres towards the headboard (on the pillow), with the back
      // resting on the mattress. The bed is sized so the feet of the tallest person stay inside the footboard.
      this.yaw = s.yaw - lie.angle;
      const c = lie.crown.clone().multiplyScalar(this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
      const reach = s.head ?? 0.9;
      this.obj.position.set(s.seat.x + Math.sin(s.yaw) * reach - c.x, s.seat.y - lie.low * this.scale + 0.12,
        s.seat.z + Math.cos(s.yaw) * reach - c.z);
      this.play('Lie_Idle', { fade: instant ? 0 : 0.4 });
      this.timer = rand(25, 60);
    } else if (s.type === 'work') {
      this.play(s.anim || pick(WORK_ANIMS));
      this.timer = rand(8, 18);
    } else {
      this.play(pick(STAND_ANIMS));
      this.timer = rand(2.5, 7);
    }
    if (instant) this.timer *= Math.random();
    this.state = 'act';
  }

  leave(area) {
    if (this.spot.type === 'sit') {
      this.play('Sitting_Exit', { once: true });
      this.state = 'rise'; this.timer = clips.Sitting_Exit.duration;
    } else this.next(area);
  }

  /** Personal space (phase 1 step 2, D-060): the crowd steers walkers round each person's place on the walking map,
   *  so while someone steps round a chair or sits in it, that place follows their body (it used to stay where they
   *  arrived, so walkers passed through people sitting at tables). */
  keepSpace(p) {
    const a = this.agent.position();
    if (Math.hypot(a.x - p.x, a.z - p.z) > 0.15) this.agent.teleport({ x: p.x, y: this.spot?.approach.y ?? p.y, z: p.z });
  }

  /** One frame along a glide; at its end, sit down (in) or walk on (out). */
  stepGlide(dt, area) {
    const P = this.path, o = this.obj;
    P.t = Math.min(1, P.t + dt / P.dur);
    const t = P.t, u = 1 - t;
    const x = u * u * P.a.x + 2 * u * t * P.c.x + t * t * P.b.x, z = u * u * P.a.z + 2 * u * t * P.c.z + t * t * P.b.z;
    const dx = x - o.position.x, dz = z - o.position.z;
    o.position.set(x, P.a.y + (P.b.y - P.a.y) * t, z);
    this.keepSpace(o.position);
    // Face the way you step, then turn to sit facing the table (in) or away from the chair (out).
    const travel = Math.hypot(dx, dz) > 1e-4 ? Math.atan2(dx, dz) : this.yaw;
    const end = P.out ? travel : this.spot.yaw, w = t * t * (3 - 2 * t);
    let d = travel - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += d * Math.min(1, dt * 8) * (1 - w);
    d = end - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    this.yaw += d * Math.min(1, dt * 10) * w;
    this.play(this.walk); this.current.setEffectiveTimeScale(0.65);
    if (t >= 1) { this.path = null; if (P.out) this.next(area); else this.arrive(); }
  }

  next(area) {
    const from = this.spot;
    const to = area.freeSpot(from) || from;
    from.claimedBy = null; to.claimedBy = this; this.spot = to;
    // Leaving a chair or bed: step back onto the floor where this person arrived.
    if (from.type === 'sit' || from.type === 'sleep') {
      this.agent.teleport({ x: from.approach.x, y: from.approach.y, z: from.approach.z });
      this.obj.position.copy(from.approach);
    }
    this.agent.requestMoveTarget({ x: to.approach.x, y: to.approach.y, z: to.approach.z });
    this.state = 'walk'; this.stuck = 0;
  }

  update(dt, area) {
    const o = this.obj;
    if (this.queued && (this.queued.t -= dt) <= 0) { this.play(this.queued.name, { fade: 0.15 }); this.queued = null; }

    if (this.state === 'script') {
      if ((this.timer -= dt) <= 0) {
        const [name, dur] = this.script[this.scriptIndex++ % this.script.length];
        this.play(name, { once: true, fade: 0.15 });
        this.timer = dur ?? clips[name].duration;
      }
    } else if (this.state === 'walk') {
      const p = this.agent.position(), v = this.agent.velocity();
      o.position.set(p.x, p.y, p.z);
      const speed = Math.hypot(v.x, v.z);
      if (speed > 0.15) {
        const want = Math.atan2(v.x, v.z);
        let d = want - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.yaw += d * Math.min(1, dt * 8);
        this.play(this.walk);
        this.current.setEffectiveTimeScale(Math.max(0.6, speed / 1.25));
      } else this.play('Idle_Loop');
      this.stuck += dt;
      const a = this.spot.approach;
      const dist = Math.hypot(p.x - a.x, p.z - a.z);
      if (dist < 0.45 && Math.abs(p.y - a.y) < 1 && this.spot.type === 'sit') { this.agent.resetMoveTarget(); this.glide(o.position, this.seatFront(this.spot, new THREE.Vector3()), false); }
      else if ((dist < 0.45 && Math.abs(p.y - a.y) < 1) || this.stuck > 45) this.arrive();
    } else if (this.state === 'stroll') {
      const p = this.agent.position(), v = this.agent.velocity();
      o.position.set(p.x, p.y, p.z);
      const speed = Math.hypot(v.x, v.z);
      if (speed > 0.15) {
        let d = Math.atan2(v.x, v.z) - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.yaw += d * Math.min(1, dt * 8);
        this.play(this.walk);
        this.current.setEffectiveTimeScale(Math.max(0.6, speed / 1.25));
      } else this.play('Idle_Loop');
      this.stuck += dt;
      if (Math.hypot(p.x - this.target.x, p.z - this.target.z) < 0.6 || this.stuck > 30) {
        const to = area.freeSpot(null);
        if (to) {
          to.claimedBy = this; this.spot = to;
          this.agent.requestMoveTarget({ x: to.approach.x, y: to.approach.y, z: to.approach.z });
          this.state = 'walk'; this.stuck = 0;
        } else this.stroll(area);
      }
    } else if (this.state === 'act') {
      if (this.spot.type !== 'sit' && this.spot.type !== 'sleep') {
        const p = this.agent.position();
        o.position.set(p.x, p.y, p.z);
        let d = this.spot.yaw - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.yaw += d * Math.min(1, dt * 6);
      }
      if ((this.timer -= dt) <= 0) this.leave(area);
    } else if (this.state === 'rise') {
      if ((this.timer -= dt) <= 0) {
        // Stood up in front of the seat: step back round the chair to where you came from, then go on.
        const front = this.seatFront(this.spot, new THREE.Vector3());
        o.position.copy(front);
        this.glide(front, this.spot.approach, true);
      }
    } else if (this.state === 'glide') this.stepGlide(dt, area);
    o.rotation.y = this.yaw;
    this.body.setNextKinematicTranslation({ x: o.position.x, y: o.position.y + CFG.height / 2, z: o.position.z });
  }

  /** Advances the skeleton. Returns true if the animation was actually updated this frame. */
  animate(dt, camera, frustum, frame, lod) {
    this.animAcc = Math.min(this.animAcc + dt, 0.5);
    const p = this.obj.position;
    // Far away: the simpler body and head (same skeleton and texture, about a quarter of the triangles).
    const dd = camera.position.distanceToSquared(p);
    const far = this.far ? dd > PEOPLE_LOD.near ** 2 : dd > PEOPLE_LOD.far ** 2;
    if (far !== this.far) {
      this.far = far;
      this.mesh.geometry = this.mesh.userData.lods[far ? 1 : 0];
      if (this.headMesh) this.headMesh.geometry = this.headMesh.userData.lods[far ? 1 : 0];
    }
    if (lod) {
      _sphere.center.set(p.x, p.y + 0.9, p.z); _sphere.radius = 1.3;
      if (!frustum.intersectsSphere(_sphere)) return false;       // off screen: do not animate at all
      const d2 = camera.position.distanceToSquared(p);
      const every = d2 > 45 * 45 ? 4 : d2 > 22 * 22 ? 2 : 1;      // far away: animate at a half or a quarter of the rate
      if ((frame + this.index) % every) return false;
    }
    this.mixer.update(this.animAcc);
    this.animAcc = 0;
    return true;
  }

  dispose(area) {
    if (this.agent) area.crowd.removeAgent(this.agent);
    area.world.removeRigidBody(this.body);
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.obj);
    area.group.remove(this.obj);
    this.mesh?.skeleton.dispose();
    // This person's own add-on shapes (people.js fuse) and skin-matched body material (assets.js skinMaterial).
    this.obj.traverse((o) => { if (o.userData.own) o.geometry.dispose(); if (o.material?.userData?.own) o.material.dispose(); });
  }
}

// Ragdolls (phase 4, build 1, D-119): a body that has gone limp is a handful of solid parts joined at the joints,
// moved by the physics of the place and drawn by turning the person's own bones to them. Someone knocked out or
// killed falls this way (src/npc.js `limp`), so does the dog (src/creature.js), and what they land against is what is
// really there: a wall, a crate, the stairs.
//
// A ragdoll is only solid parts while it moves. Once it has come to rest it is *frozen*: the parts are taken out of
// the physics and the bones keep the pose they ended in, which costs nothing each frame. It is woken (made of parts
// again, from the pose it lies in) when something moves it: a round, a thing thrown onto it, being dragged.
// At most RAG.most move at once in a place; one more freezes the one that has been moving longest.
//
// The parts' own frames are turned so that in the skeleton's rest pose every part has no turn at all. A joint's
// limits are then angles away from the rest pose, about the model's own axes (x to its left, y up, z the way it
// faces), which is what lets a knee be told "0 to 2.3 radians about x".
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';

/**
 * most      ragdolls moving at once in a place (the Chromebook's limit; the benchmark's bodies step measures it)
 * density   of a part (the place's crates are 0.5: a body is far heavier than a crate its size)
 * friction, bounce   of a part on what it lands on
 * linDamp, angDamp   how fast a part loses its speed and its spin: high, so a body falls heavily and lies still
 * still     a ragdoll is at rest when every part is slower than `lin` m/s and `ang` rad/s for `time` seconds
 * longest   seconds a ragdoll may move before it is frozen where it is (never an endless twitch)
 * least     seconds it moves at least (the fall itself)
 * lands     the hips must have been falling this fast (m/s) for their stopping to count as landing (its sound)
 * ripe      a moving ragdoll may be frozen to make room for another once it has moved [this long and is all but
 *           still, or this long whatever it is doing]: before that it is in the middle of its fall and is left to it
 * cone      how hard a joint past its limit is brought back (a rate, 1/s), and the most it is turned back in a second
 * push      a fall's first push (m/s at the chest and head; the hips get `hips` of it, the legs `legs`), by what
 *           did it: a fist, a thrown thing, a round, nothing at all (someone who bled out or burned)
 * up        a little lift with the push, so the feet leave the ground and do not trip the fall (m/s)
 * edge      someone alive is kept on ground people can walk on (until build 2's water): metres off it they may lie,
 *           and how hard they are brought back (1/s)
 * float     a limp body in the sea: how far under the trunk and head ride, and the limbs; how fast the water slows them, and
 *           lays a limb flat on it (lay: per second)
 * tow       held up in the sea by the shoulders (src/player.js, `buoyTo`): up: metres from the middle of the chest to them;
 *           ride: how far under the chest is; tilt: head up (radians); pull, most: how fast it comes to your hands (per
 *           second, m/s); turn, spin: how fast it is turned on its back; far: left this far behind for `slack` seconds, it is lost
 * drag      being dragged (src/player.js): the hold's stiffness is the joint's own; `far` metres from the hand and
 *           the hold lets go; `speed` is the fastest the hand moves a wrist or ankle to where it is held (m/s)
 * grip      where a hand closes on what it holds, by the limb (D-122): `at` metres on from the wrist or ankle (less
 *           than none: back up the limb), `r` how thick it is in the hand. A cuff or a trouser leg wider than that
 *           is drawn in to it for `half` metres either side, easing out over `fade`: cloth, squeezed.
 * droop     a wrist that is held has a limp hand on it: how far it hangs over (radians), the way it bends easily,
 *           and any other way
 */
export const RAG = {
  most: 4, density: 8, friction: 0.9, bounce: 0.02, linDamp: 0.3, angDamp: 2.4,
  still: { lin: 0.14, ang: 0.6, time: 0.6 }, longest: 7, least: 0.7, ripe: [0.9, 1.8], lands: 1.2,
  cone: { rate: 14, most: 9 },
  push: { blow: 2.3, thrown: 2.8, shot: 3.2, none: 0.9, hips: 0.45, legs: 0.1 }, up: 0.5,
  edge: { off: 0.32, back: 9 },
  float: { under: [-0.1, 0.02], slow: 2.2, lay: 2.4 },
  tow: { up: 0.17, ride: 0.06, tilt: 0.04, pull: 7, most: 2.6, turn: 6, spin: 3.2, far: 0.85, slack: 2.2 },
  drag: { far: 1.3, speed: 3.2 },
  grip: { arm: { at: -0.012, r: 0.036, half: 0.05, fade: 0.06 }, leg: { at: -0.05, r: 0.039, half: 0.05, fade: 0.07 }, paw: { at: -0.05, r: 0.02 } },
  droop: [1.05, 0.6],
};
// Who meets whom in the physics (membership << 16 | what it meets). The player is 0x0002 and what you carry 0x0004
// (src/player.js); a person's or a creature's own solid body is 0x0010; a ragdoll's parts are 0x0008 and meet neither
// the player nor anyone's standing body: a body on the ground is stepped over, and nobody is shoved by one or shoves it.
// A line looked along as the player (PAST_BODIES: a round's way, what you reach for) passes through a ragdoll's parts:
// what a round does to a body lying there is worked out from its bones (src/area.js corpseAt), as it always was.
export const PAST_BODIES = (0x0002 << 16) | 0xffff;
export const RAG_GROUPS = (0x0008 << 16) | (0xffff & ~(0x0002 | 0x0010));
export const PEOPLE_GROUPS = (0x0010 << 16) | 0xffff;

const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const _p = new THREE.Vector3(), _s = new THREE.Vector3(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _n = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const rotX = (a) => new THREE.Quaternion().setFromAxisAngle(X, a);

/**
 * What a kind of body is made of. Each part: the bone it turns (`bone`), the part it hangs from (`parent`, a bone's
 * name), its shape, and its joint to the parent.
 *   to       the bone its capsule runs to (from its own bone), `r` its radius, `past` metres it runs on past `to`
 *   shape    instead of `to`: ['ball', r, [x, y, z]] or ['bar', half length along x, r, [x, y, z]] (in the rest pose,
 *            metres from the bone)
 *   also     a second capsule on the same part, between two bones further down (a foot)
 *   cone     radians it may turn from the rest pose (or from `center`, a turn from the rest pose) any way at all
 *   hinge    'elbow' (bends forward about the line across the arm) or 'knee' (bends back), with `bend` [least, most]
 *   hit      what a round or a blow there counts as (src/combat.js), so a push can be put on the part that was hit
 */
export const HUMAN = {
  name: 'human', root: 'pelvis', chest: 'spine_02', head: 'Head', front: Z,
  parts: [
    { bone: 'pelvis', shape: ['bar', 0.075, 0.115, [0, 0.02, 0]], hit: 'body' },
    { bone: 'spine_02', parent: 'pelvis', shape: ['bar', 0.085, 0.13, [0, 0.16, 0]], cone: 0.5, hit: 'body' },
    { bone: 'Head', parent: 'spine_02', shape: ['ball', 0.105, [0, 0.085, 0.015]], cone: 0.6, hit: 'head' },
    { bone: 'upperarm_l', parent: 'spine_02', to: 'lowerarm_l', r: 0.05, cone: 1.45, hit: 'leftArm' },
    { bone: 'lowerarm_l', parent: 'upperarm_l', to: 'hand_l', r: 0.042, past: 0.1, hinge: 'elbow', bend: [0, 2.3], hit: 'leftArm', hold: true },
    { bone: 'upperarm_r', parent: 'spine_02', to: 'lowerarm_r', r: 0.05, cone: 1.45, hit: 'rightArm' },
    { bone: 'lowerarm_r', parent: 'upperarm_r', to: 'hand_r', r: 0.042, past: 0.1, hinge: 'elbow', bend: [0, 2.3], hit: 'rightArm', hold: true },
    { bone: 'thigh_l', parent: 'pelvis', to: 'calf_l', r: 0.078, cone: 1.0, center: rotX(-0.55), hit: 'leftLeg' },
    { bone: 'calf_l', parent: 'thigh_l', to: 'foot_l', r: 0.055, hinge: 'knee', bend: [0, 2.3], also: ['foot_l', 'ball_leaf_l', 0.042], hit: 'leftLeg', hold: true },
    { bone: 'thigh_r', parent: 'pelvis', to: 'calf_r', r: 0.078, cone: 1.0, center: rotX(-0.55), hit: 'rightLeg' },
    { bone: 'calf_r', parent: 'thigh_r', to: 'foot_r', r: 0.055, hinge: 'knee', bend: [0, 2.3], also: ['foot_r', 'ball_leaf_r', 0.042], hit: 'rightLeg', hold: true },
  ],
};
/** The wild dog (its own file's bones): a trunk in two, a head, and each leg in one piece. */
export const DOG = {
  name: 'dog', root: 'hips', chest: 'spine2', head: 'head', front: Z, density: 5,
  parts: [
    { bone: 'hips', to: 'spine2', r: 0.085, hit: 'body' },
    { bone: 'spine2', parent: 'hips', to: 'chest', r: 0.095, cone: 0.4, hit: 'body' },
    { bone: 'neck_01', parent: 'spine2', to: 'head', r: 0.055, past: 0.1, cone: 0.7, hit: 'head' },
    { bone: 'frontUprL', parent: 'spine2', to: 'frontFootL', r: 0.03, cone: 0.9, hit: 'body', hold: true },
    { bone: 'frontUprR', parent: 'spine2', to: 'frontFootR', r: 0.03, cone: 0.9, hit: 'body', hold: true },
    { bone: 'rearUprL', parent: 'hips', to: 'rearFootL', r: 0.032, cone: 0.9, hit: 'body', hold: true },
    { bone: 'rearUprR', parent: 'hips', to: 'rearFootR', r: 0.032, cone: 0.9, hit: 'body', hold: true },
  ],
};

/** How a limb of this part is held (RAG.grip). */
const gripOf = (P) => RAG.grip[/arm/.test(P.bone) ? 'arm' : /calf/.test(P.bone) ? 'leg' : 'paw'];

/** The rest pose of a skeleton, once for each kind: bone name -> { p: where it is, q: how it is turned } in the model's own space. */
function restOf(spec, skeleton) {
  if (spec._rest) return spec._rest;
  const rest = spec._rest = {};
  skeleton.bones.forEach((b, i) => { const p = new THREE.Vector3(), q = new THREE.Quaternion(); _m.copy(skeleton.boneInverses[i]).invert().decompose(p, q, _s); rest[b.name] = { p, q, qi: q.clone().invert() }; });
  return rest;
}

export class Ragdoll {
  /**
   * obj: the person's (or creature's) own group, whose bones are turned; skeleton: its skinned shape's skeleton;
   * area: the place. Nothing is solid until `start()`.
   *   alive    kept on walkable ground while it moves (RAG.edge)
   *   onRest   called when it comes to rest and is frozen
   */
  constructor(area, obj, skeleton, spec = HUMAN, { alive = false, onRest = null } = {}) {
    this.area = area; this.obj = obj; this.skeleton = skeleton; this.spec = spec; this.alive = alive; this.onRest = onRest;
    this.rest = restOf(spec, skeleton);
    this.bones = {}; for (const b of skeleton.bones) this.bones[b.name] = b;
    const depth = (b) => { let d = 0; for (let p = b.parent; p?.isBone; p = p.parent) d++; return d; };
    this.order = skeleton.bones.map((b, i) => [depth(b), i, b]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((e) => e[2]);      // every bone, parents first
    this.parts = []; this.joints = []; this.frozen = true; this.t = 0; this.stillT = 0; this.hold = null;
    this.locals = null;       // every bone's own turn as the ragdoll began (the bones no part turns keep theirs)
  }

  get active() { return !this.frozen; }
  /** Where a part of this body ends now: the bone it runs to, or, with that taken off, the joint it was cut at (the dog's legs, D-138). */
  stub(P) { let cut = P.to; for (let b = this.bones[P.to]; b?.isBone && b.name !== P.bone; b = b.parent) if (b.scale.x < 0.01) cut = b.name; return cut; }
  /** Whether a bone, or anything it hangs from, has been taken off (src/gore.js closes it to nothing). */
  gone(bone) { for (let b = bone; b?.isBone; b = b.parent) if (b.scale.x < 0.01) return true; return false; }

  /**
   * Made of solid parts, from the pose the bones are in this moment. `vel(part)` gives each part's first speed
   * { x, y, z } (null: none). Returns false if it could not be (no bones).
   */
  start(vel = null, force = false) {
    if (!this.frozen) return true;
    const A = this.area, W = A.world, S = this.spec, R = this.rest, o = this.obj;
    if (!this.bones[S.root]) return false;
    // (One more moving than the place may have: one that is nearly at rest is frozen for it. If every one of them
    // is still in the middle of its fall there is no room, unless it must be: `force`.)
    if (A.ragRoom && !A.ragRoom(this, force)) return false;
    o.rotation.set(0, o.rotation.y, 0);                          // (a limp's lean, a burning roll: the pose keeps what they did to the bones)
    o.updateMatrixWorld(true);
    this.locals = {}; for (const b of this.order) this.locals[b.name] = b.quaternion.clone();
    const byBone = {};
    for (const P of S.parts) {
      const bone = this.bones[P.bone]; if (!bone || this.gone(bone) || (P.parent && !byBone[P.parent])) continue;
      bone.matrixWorld.decompose(_p, _q, _s);
      const k = _s.x, qb = _q.clone().multiply(R[P.bone].qi);     // the part's own turn: none at all in the rest pose
      const body = W.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(_p.x, _p.y, _p.z).setRotation(qb).setLinearDamping(RAG.linDamp).setAngularDamping(RAG.angDamp).setCanSleep(true));
      const shape = (desc, at, turn = null) => { desc.setTranslation(at.x * k, at.y * k, at.z * k).setDensity(S.density || RAG.density).setFriction(RAG.friction).setRestitution(RAG.bounce).setCollisionGroups(RAG_GROUPS); if (turn) desc.setRotation(turn); W.createCollider(desc, body); };
      const capsule = (a, b, r, past = 0) => {              // from a to b (in the rest pose, from the bone), on by `past`
        const d = _v.copy(b).sub(a), len = d.length() || 1e-3; d.divideScalar(len);
        const mid = _v2.copy(a).addScaledVector(d, (len + past) / 2);
        shape(RAPIER.ColliderDesc.capsule(Math.max(0.01, (len + past) / 2 - r) * k, r * k), mid, new THREE.Quaternion().setFromUnitVectors(Y, d));
      };
      const here = R[P.bone].p;
      if (P.shape?.[0] === 'ball') shape(RAPIER.ColliderDesc.ball(P.shape[1] * k), new THREE.Vector3(...P.shape[2]));
      else if (P.shape?.[0] === 'bar') shape(RAPIER.ColliderDesc.capsule(P.shape[1] * k, P.shape[2] * k), new THREE.Vector3(...P.shape[3]), new THREE.Quaternion().setFromUnitVectors(Y, X));
      else if (R[P.to]) { const cut = this.stub(P); if (cut !== P.bone) capsule(new THREE.Vector3(), R[cut].p.clone().sub(here), P.r, cut === P.to ? P.past || 0 : 0); else shape(RAPIER.ColliderDesc.ball(P.r), new THREE.Vector3()); }
      if (P.also && R[P.also[0]] && R[P.also[1]] && !this.gone(this.bones[P.also[0]])) capsule(R[P.also[0]].p.clone().sub(here), R[P.also[1]].p.clone().sub(here), P.also[2]);
      const part = byBone[P.bone] = { P, bone, body, k, parent: P.parent ? byBone[P.parent] : null, end: R[P.to] ? R[P.to].p.clone().sub(here).multiplyScalar(k) : new THREE.Vector3() };
      const v = vel?.(P, _p); if (v) body.setLinvel(v, true);
      this.parts.push(part);
      if (!part.parent) continue;
      // The joint: at the bone itself, on the parent where the bone is this moment (the bones between the two parts
      // keep the turn they had, so that is where it stays).
      const pb = part.parent.body, pt = pb.translation(), pq = pb.rotation();
      const at = _v.set(_p.x - pt.x, _p.y - pt.y, _p.z - pt.z).applyQuaternion(_q2.set(pq.x, pq.y, pq.z, pq.w).invert());
      const a1 = { x: at.x, y: at.y, z: at.z }, a2 = { x: 0, y: 0, z: 0 };
      let joint;
      if (P.hinge) {
        // (The line across the limb above it, in the rest pose: an elbow bends forward about it, a knee back.)
        const up = _v2.copy(here).sub(R[P.parent].p).normalize(), axis = P.hinge === 'elbow' ? up.clone().cross(Z) : Z.clone().cross(up);
        axis.normalize();
        joint = W.createImpulseJoint(RAPIER.JointData.revolute(a1, a2, { x: axis.x, y: axis.y, z: axis.z }), pb, body, true);
        joint.setLimits(P.bend[0], P.bend[1]);
      } else {
        joint = W.createImpulseJoint(RAPIER.JointData.spherical(a1, a2), pb, body, true);
        part.cone = P.cone ?? 1; part.center = P.center || null;
      }
      joint.setContactsEnabled(false);
      this.joints.push(joint);
    }
    if (!this.parts.length) return false;
    this.frozen = false; this.t = 0; this.stillT = 0; this.byBone = byBone; this.down = 0; this.landed = false; this.over = null; this.wetT = 0;
    A.rags.add(this);
    this.sync();
    return true;
  }

  /** The part a blow or a round on `hit` ('head', 'body', 'leftArm', ...) landed on (the chest if there is none). */
  partFor(hit) { return this.parts.find((p) => p.P.hit === hit && (hit !== 'body' || p.P.bone === this.spec.chest)) || this.byBone?.[this.spec.chest] || this.parts[0]; }
  /** A knock: `v` m/s more on the part `hit` names (and a share on the rest, so it does not fold round the blow). */
  knock(hit, v, share = 0.25) {
    if (this.frozen) return;
    const on = this.partFor(hit);
    for (const p of this.parts) { const k = p === on ? 1 : share, w = p.body.linvel(); p.body.setLinvel({ x: w.x + v.x * k, y: w.y + v.y * k, z: w.z + v.z * k }, true); }
    this.stillT = 0; this.t = Math.min(this.t, RAG.least);
  }

  /** Before the place's physics steps: joints past their limits are brought back, the living kept on the ground
   *  people walk on, the dead floated in the sea. */
  before(dt) {
    if (this.frozen) return;
    for (const p of this.parts) {
      if (p.cone == null) continue;
      const a = p.parent.body.rotation(), b = p.body.rotation();
      _q.set(a.x, a.y, a.z, a.w); if (p.center) _q.multiply(p.center);
      _q2.copy(_q).invert().multiply(_q3.set(b.x, b.y, b.z, b.w));          // how far the part is turned from the middle of its cone
      if (_q2.w < 0) { _q2.x = -_q2.x; _q2.y = -_q2.y; _q2.z = -_q2.z; _q2.w = -_q2.w; }
      const sn = Math.hypot(_q2.x, _q2.y, _q2.z), angle = 2 * Math.atan2(sn, _q2.w), over = angle - (this.neck && p.P.bone === this.spec.head ? this.neck : p.cone);      // (neck: a broken one, src/takedown.js)
      if (over <= 0 || sn < 1e-6) continue;
      _n.set(_q2.x / sn, _q2.y / sn, _q2.z / sn).applyQuaternion(_q);        // the line it is turned about, in the world
      const wa = p.parent.body.angvel(), wb = p.body.angvel();
      const now = (wb.x - wa.x) * _n.x + (wb.y - wa.y) * _n.y + (wb.z - wa.z) * _n.z, want = -Math.min(RAG.cone.most, over * RAG.cone.rate);
      if (now <= want) continue;
      const d = want - now;
      p.body.setAngvel({ x: wb.x + _n.x * d * 0.85, y: wb.y + _n.y * d * 0.85, z: wb.z + _n.z * d * 0.85 }, true);
      p.parent.body.setAngvel({ x: wa.x - _n.x * d * 0.15, y: wa.y - _n.y * d * 0.15, z: wa.z - _n.z * d * 0.15 }, true);
    }
    const A = this.area, root = this.parts[0].body, t = root.translation();
    if (this.alive && A.query && !this.hold && !this.over && !this.inSea) {
      // (Someone alive stays where people can walk, unless what lies beyond is open water: then they go in, D-125.)
      const q = A.query.findClosestPoint({ x: t.x, y: this.groundY ?? t.y, z: t.z }, { halfExtents: { x: 2, y: 1.5, z: 2 } });
      if (q.success) {
        const dx = t.x - q.point.x, dz = t.z - q.point.z, d = Math.hypot(dx, dz);
        if (d > RAG.edge.off && !this.waterBeyond(t, dx / d, dz / d)) {
          const ux = dx / d, uz = dz / d, back = (d - RAG.edge.off) * RAG.edge.back;
          for (const p of this.parts) { const v = p.body.linvel(), out = v.x * ux + v.z * uz, cut = Math.max(0, out) + back; p.body.setLinvel({ x: v.x - ux * cut, y: v.y, z: v.z - uz * cut }, true); }
        }
      }
    }
    const W = A.water;
    if (W && t.y < W.level + 0.6) {
      let wet = 0;
      for (const p of this.parts) {
        // (Where the middle of it is: a limb's own place is its joint.)
        const q0 = p.body.translation(), r0 = p.body.rotation(), mid = p.P.to && p.end ? _p.copy(p.end).multiplyScalar(0.5).applyQuaternion(_q.set(r0.x, r0.y, r0.z, r0.w)) : _p.set(0, 0, 0), q = { x: q0.x + mid.x, y: q0.y + mid.y, z: q0.z + mid.z }, level = W.bounds && q.x > W.bounds[0] && q.x < W.bounds[2] && q.z > W.bounds[1] && q.z < W.bounds[3] ? W.surface(q.x, q.z) : -Infinity;
        const held = this.hold?.sea;
        // (And a limb comes to lie flat on it, a knee or an elbow opening as it does: held up by its middle alone, a shin floated on end with its boot in the air.)
        if (p.P.to && p.end && this.over !== 'swims' && !held && q.y < level + 0.35) {
          const along = (o, out) => { const r = o.body.rotation(); return out.copy(o.end).applyQuaternion(_q.set(r.x, r.y, r.z, r.w)).normalize(); }, d = along(p, _v), to = p.P.hinge && p.parent?.end ? along(p.parent, _v2) : _v2.copy(d); to.y *= 0.15; to.normalize();
          _n.crossVectors(d, to); const sn = _n.length(), a = Math.atan2(sn, d.dot(to));
          if (a > 0.15 && sn > 1e-4) { const g = p.body.angvel(), w = a * RAG.float.lay / sn, k = Math.min(1, dt * 6); p.body.setAngvel({ x: g.x + (_n.x * w - g.x) * k, y: g.y + (_n.y * w - g.y) * k, z: g.z + (_n.z * w - g.z) * k }, true); }
        }
        if (q.y >= level - 0.02) continue;
        wet++;
        if (held && p === this.byBone[this.spec.chest]) continue;           // (held up: `buoyTo` says how that goes)
        const v = p.body.linvel();
        // (Going in with their wits about them, they go right under before they come up: src/swim.js.)
        if (this.over === 'swims') { const k = Math.min(1, dt * 3); p.body.setLinvel({ x: v.x * (1 - k), y: v.y + (-1.9 - v.y) * k, z: v.z * (1 - k) }, true); continue; }
        const under = Math.max(0, Math.min(1, (level - (p.P.hit === 'body' || p.P.hit === 'head' ? RAG.float.under[0] : RAG.float.under[1]) - q.y) * 4)), slow = Math.max(0, 1 - dt * RAG.float.slow);
        p.body.setLinvel({ x: v.x * slow, y: v.y * Math.max(0, 1 - dt * 4) + (under * 2.1) * 9.81 * dt, z: v.z * slow }, true);
      }
      const was = this.wet; this.wet = wet > (this.over ? 1 : this.parts.length / 2); if (this.wet) this.wetT += dt;
      if (this.wet && !was) { const v = root.linvel(), hard = Math.max(-v.y, -this.down); A.splash?.(t.x, t.z, Math.min(1, 0.6 + hard / 12), hard > 3 || this.over); if (hard > 1.5) A.onIntoWater?.(this, hard); }
    } else this.wet = false;
  }

  /** Open water a step or so beyond `t` going (ux, uz), well below the ground it lies on. */
  waterBeyond(t, ux, uz) {
    const A = this.area; if (!A.water) return false;
    const y = this.groundY ?? t.y;
    return [0.3, 0.7, 1.1].some((s) => { const L = A.landAt(t.x + ux * s, y + 0.1, t.z + uz * s); return L.wet && y - L.y > 0.4; });
  }
  /** After the physics has stepped: the bones are turned to the parts, the group follows the hips over the ground,
   *  and a body that has come to rest is frozen. */
  after(dt) {
    if (this.frozen) return;
    this.t += dt;
    this.sync();
    let fast = false;
    for (const p of this.parts) { const v = p.body.linvel(), w = p.body.angvel(); if (Math.hypot(v.x, v.y, v.z) > RAG.still.lin || Math.hypot(w.x, w.y, w.z) > RAG.still.ang) { fast = true; break; } }
    this.stillT = fast ? 0 : this.stillT + dt;
    const y = this.parts[0].body.translation().y;
    // The moment it lands (for its sound): the hips were falling, and have been stopped. Once for each fall.
    if (!this.landed) { const vy = this.parts[0].body.linvel().y; if (vy < this.down) this.down = vy; else if (this.down < -RAG.lands && vy > this.down * 0.35) { this.landed = true; this.area.onLimpLand?.(this, -this.down); } }
    if (this.hold) return;
    // (In the sea it never quite lies still: it is frozen where it floats once it has stopped going anywhere.)
    if ((this.t > RAG.least && this.stillT > RAG.still.time) || this.t > (this.wet ? RAG.longest * 0.7 : RAG.longest) || y < -15) this.freeze();
  }

  /** The bones, from the parts. */
  sync() {
    const o = this.obj, S = this.spec, R = this.rest, root = this.byBone[S.root];
    const t = root.body.translation();
    // The group stands on the ground under the hips, so everything that asks where this person is (their shadow,
    // their blood, who is near them) is answered rightly while they tumble.
    const land = this.area.landAt ? this.area.landAt(t.x, t.y, t.z) : { y: t.y };
    this.groundY = land.y; this.inSea = !!land.wet;
    o.position.set(t.x, Math.min(land.y, t.y), t.z);
    // Each bone's turn in the world, parents first: a part's from the physics, any other from its parent's and its own.
    const world = (this._world ??= {}), top = this.order[0].parent;
    top.updateWorldMatrix(true, false); top.getWorldQuaternion(_q);
    for (const b of this.order) {
      const pw = b.parent?.isBone ? world[b.parent.name] : _q, part = this.byBone[b.name], w = (world[b.name] ??= new THREE.Quaternion());
      if (part) {
        const r = part.body.rotation();
        w.set(r.x, r.y, r.z, r.w).multiply(R[b.name].q);
        b.quaternion.copy(_q2.copy(pw).invert()).multiply(w);
        if (b.name === S.root) { b.parent.updateWorldMatrix(true, false); b.position.copy(b.parent.worldToLocal(_v.set(t.x, t.y, t.z))); }
      } else {
        if (this.hold && b.parent?.isBone && this.byBone[b.parent.name]?.P.to === b.name) this.droop(b, this.byBone[b.parent.name], pw);
        w.copy(pw).multiply(b.quaternion);
      }
    }
  }

  /** A hand on a wrist that is held hangs limp over whatever holds it (D-122): down, and in towards the other one.
   *  It is only bent, never wrung round, and goes the way a wrist bends easily further than any other. */
  droop(b, part, pw) {
    const H = this.hold, i = H.hands.findIndex((h) => h.part === part); if (i < 0 || !/^hand/.test(b.name)) return;
    const R = this.rest, other = H.hands[1 - i]?.part.body.translation(), t = part.body.translation();
    const u = _v.copy(part.end).normalize().applyQuaternion(_q2.copy(pw).multiply(R[part.P.bone].qi));                          // along the forearm, out of the wrist
    const way = _v2.set(0, -1, 0); if (other) { const dx = other.x - t.x, dz = other.z - t.z, d = Math.hypot(dx, dz) || 1; way.x += dx / d * 0.45; way.z += dz / d * 0.45; }
    way.addScaledVector(u, -way.dot(u)); if (way.lengthSq() < 0.01) return; way.normalize();
    // (Which side of the hand is the palm: at rest it faces the thigh.)
    const palm = _p.set(b.name.endsWith('_l') ? -1 : 1, 0, 0).applyQuaternion(_q2); const easy = Math.max(0, palm.dot(way)), [far, less] = RAG.droop;
    _q3.setFromAxisAngle(_n.crossVectors(u, way).normalize(), less + (far - less) * easy);
    // As it is at rest on this forearm, bent over that much; eased, so it swings to it.
    const want = _q.copy(pw).invert().multiply(_q3.multiply(_q2).multiply(R[b.name].q));
    b.quaternion.slerp(want, 0.18);
  }

  /** At rest: no longer solid parts. The bones keep the pose. */
  freeze(tell = true) {
    if (this.frozen) return;
    const W = this.area.world;
    this.release();
    for (const p of this.parts) W.removeRigidBody(p.body);       // (its joints and shapes go with it)
    this.parts.length = 0; this.joints.length = 0; this.byBone = null; this.frozen = true;
    this.area.rags.delete(this);
    if (tell) this.onRest?.(this);
  }

  // ---- Being dragged (src/player.js) ----
  /** The ends a body can be taken hold of by (wrists and ankles), where they are now: [{ part, x, y, z }]. */
  holds() {
    const out = [];
    for (const p of this.parts) { if (!p.P.hold) continue; const t = p.body.translation(), r = p.body.rotation(); _v.copy(p.end).applyQuaternion(_q.set(r.x, r.y, r.z, r.w)); out.push({ part: p, x: t.x + _v.x, y: t.y + _v.y, z: t.z + _v.z }); }
    return out;
  }
  /**
   * Taken hold of in both hands (D-120; Matt, Dec 22: "dead weight would be heavy, dragging a body by one arm ... is
   * unrealistic"): both wrists or both ankles (a dog's front or back legs), whichever pair is nearer `at`; where only
   * one of a pair is left, both hands have that one. rx, rz: the way to your right, so your right hand has the one on
   * your right. Each hand is a point moved by `dragTo`, joined to that wrist or ankle.
   */
  grab(at, rx = 1, rz = 0) {
    if (this.frozen && !this.start(null, true)) return false;
    const pairs = {};
    for (const h of this.holds()) { if (this.bones[h.part.P.bone].scale.x < 0.01) continue; (pairs[h.part.P.bone.replace(/(_[lr]|[LR])$/, '')] ??= []).push(h); }
    let best = null, bd = Infinity;
    for (const two of Object.values(pairs)) { const d = two.reduce((a, h) => a + Math.hypot(h.x - at.x, h.y - at.y, h.z - at.z), 0) / two.length; if (d < bd) { bd = d; best = two; } }
    if (!best) return false;
    best.sort((a, b) => (a.x - b.x) * rx + (a.z - b.z) * rz);       // (the one further to your left first)
    const W = this.area.world;
    this.hold = { t: 0, hands: best.map((h) => {
      const hand = W.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(h.x, h.y, h.z));
      W.createImpulseJoint(RAPIER.JointData.spherical({ x: 0, y: 0, z: 0 }, { x: h.part.end.x, y: h.part.end.y, z: h.part.end.z }), hand, h.part.body, true);
      return { hand, part: h.part };
    }) };
    this.squeeze(true);
    return true;
  }
  /**
   * What is held is closed on (D-122; Matt's videos, Dec 22: your hands were inside his sleeves): the outfits' cuffs
   * stand 6 to 8 cm out from the wrist, more than a hand goes round, so while a limb is held its cuff (or trouser
   * leg, or boot top) is drawn in under the hand. The shape is this person's own for that long; everything but the
   * places of its points is still shared.
   */
  squeeze(on) {
    const was = this.squeezed;
    if (was) { this.squeezed = null; const m = was.mesh; if (m.geometry === was.geo) m.geometry = was.from; if (m.userData.lods?.[0] === was.geo) m.userData.lods = was.lods; was.geo.dispose(); }
    if (!on || !this.hold) return;
    const parts = this.hold.hands.map((h) => h.part).filter((p) => gripOf(p.P).half), sk = this.skeleton;
    let mesh = null; this.obj.traverse((o) => { if (!mesh && o.isSkinnedMesh && o.skeleton === sk) mesh = o; });
    if (!mesh || !parts.length) return;
    const from = mesh.geometry, src = from.attributes.position, si = from.attributes.skinIndex, sw = from.attributes.skinWeight, pos = src.clone(), size = this.obj.scale.x || 1;
    for (const part of parts) {
      const G = gripOf(part.P), i0 = sk.bones.findIndex((b) => b.name === part.P.bone), i1 = sk.bones.findIndex((b) => b.name === part.P.to), mine = new Set([i0]);
      if (i0 < 0 || i1 < 0) continue;
      sk.bones[i1].traverse((o) => { const i = sk.bones.indexOf(o); if (i >= 0) mine.add(i); });
      // (In the pose the shape was drawn in: from the limb's own joint to the wrist or ankle, and on.)
      const a = new THREE.Vector3().setFromMatrixPosition(_m.copy(sk.boneInverses[i0]).invert()), b = new THREE.Vector3().setFromMatrixPosition(_m.copy(sk.boneInverses[i1]).invert());
      const d = b.clone().sub(a).normalize(), r1 = G.r / size;
      for (let i = 0; i < pos.count; i++) {
        let w = 0; for (let k = 0; k < 4; k++) if (mine.has(si.getComponent(i, k))) w += sw.getComponent(i, k);
        if (w < 0.5) continue;
        _v.fromBufferAttribute(src, i).sub(b);
        const along = _v.dot(d), off = Math.abs(along - G.at), near = 1 - Math.min(1, Math.max(0, (off - G.half) / G.fade));
        if (near <= 0) continue;
        _v.addScaledVector(d, -along); const r = _v.length(); if (r <= r1) continue;
        const k = near * near * (3 - 2 * near), to = r + (r1 + (r - r1) * 0.1 - r) * k;         // (a tenth of the folds is left, so that no two layers of cloth meet)
        _v.multiplyScalar(to / r).addScaledVector(d, along).add(b); pos.setXYZ(i, _v.x, _v.y, _v.z);
      }
    }
    const geo = new THREE.BufferGeometry();
    for (const [k, v] of Object.entries(from.attributes)) geo.setAttribute(k, k === 'position' ? pos : v);
    geo.setIndex(from.index); geo.boundingSphere = from.boundingSphere; geo.boundingBox = from.boundingBox;
    this.squeezed = { mesh, geo, from, lods: mesh.userData.lods };
    mesh.geometry = geo; if (mesh.userData.lods) mesh.userData.lods = [geo, mesh.userData.lods[1]];
  }
  /**
   * Taken hold of in the water (phase 4, build 2, D-125): by both shoulders, from behind their head, and turned on their
   * back so their face is out of it. Nothing is jointed to your hands: their chest is brought to where you hold it.
   */
  buoy() {
    if (this.frozen && !this.start(null, true)) return false;
    if (!this.byBone[this.spec.chest] || !this.bones.upperarm_l) return false;
    this.hold = { t: 0, hands: [], sea: true }; this.over = null; return true;
  }
  /** Where they are to be held up next: `at` is midway between your hands, (hx, hz) the way from you to them. */
  buoyTo(at, hx, hz, level, dt) {
    const H = this.hold, T = RAG.tow; if (!H?.sea) return false;
    H.t += dt; this.stillT = 0;
    const k = this.obj.scale.x || 1, chest = this.byBone[this.spec.chest].body, t = chest.translation();
    // (Their chest is on past where you hold them, their head back toward you.)
    const x = at.x + hx * T.up * k, y = level - T.ride, z = at.z + hz * T.up * k, dx = x - t.x, dy = y - t.y, dz = z - t.z, d = Math.hypot(dx, dz), sp = Math.min(T.most, d * T.pull) / (d || 1);
    // (As fast as your hands go, and what it still lacks on top: it keeps up with you, it does not trail after.)
    const W = (H.was ??= { x, z, vx: 0, vz: 0 }), q = Math.min(1, dt * 12); W.vx += (Math.max(-3, Math.min(3, (x - W.x) / (dt || 1))) - W.vx) * q; W.vz += (Math.max(-3, Math.min(3, (z - W.z) / (dt || 1))) - W.vz) * q; W.x = x; W.z = z;
    H.off = d; H.slack = d > T.far ? (H.slack || 0) + dt : 0;
    if (H.slack > (H.t < 2.5 ? T.slack : 0.35)) { this.release(); return false; }          // (caught on something, and left behind)
    chest.setLinvel({ x: dx * sp + W.vx, y: Math.max(-1.5, Math.min(1.5, dy * 6)), z: dz * sp + W.vz }, true);
    // How it is turned to lie so: round on the water till their head is toward you, level, and over onto their back, all three at
    // once. (The shortest way between the two would throw their legs over their head.)
    const main = this.byBone[this.spec.chest], cv = main.body.linvel(), most = (a) => Math.max(-T.spin, Math.min(T.spin, a * T.turn)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
    let round = 0, rolled = 0;
    const spin = (p) => {
      const r = p.body.rotation(), up = _p.set(0, 1, 0).applyQuaternion(_q3.set(r.x, r.y, r.z, r.w)), front = _s.set(0, 0, 1).applyQuaternion(_q3), flat = Math.hypot(up.x, up.z);
      let y = flat > 0.15 ? wrap(Math.atan2(-hx, -hz) - Math.atan2(up.x, up.z)) : 0; if (Math.abs(y) > 2.6) { H.way ??= Math.sign(y) || 1; y = Math.abs(y) * H.way; }
      const tip = Math.atan2(up.y, flat) - T.tilt, k = flat > 0.05 ? 1 / flat : 0, over = Math.atan2(up.z * front.x - up.x * front.z, front.y - up.y * (front.x * up.x + front.y * up.y + front.z * up.z));      // (off level; and off their back, about the line of the body)
      const w = [most(over), most(tip)];
      if (p === main) { round = y; rolled = Math.abs(over); }
      return { x: up.x * w[0] + up.z * k * w[1], y: up.y * w[0] + most(y), z: up.z * w[0] - up.x * k * w[1] };
    };
    const w = spin(main); main.body.setAngvel(w, true);
    // (All of them goes round together while there is far to turn, or their legs would be left lying where you are; then the rest
    // floats after the chest, and the head and hips are only kept in line with it.)
    const all = Math.min(1, Math.abs(round) / 0.5) * 0.45, turnt = Math.max(all, Math.min(1, rolled / 0.8) * 0.4), wy = most(round);
    for (const p of this.parts) {
      if (p === main) continue;
      if (all > 0.05) { const q = p.body.translation(), v = p.body.linvel(), vx = cv.x + wy * (q.z - t.z), vz = cv.z - wy * (q.x - t.x); p.body.setLinvel({ x: v.x + (vx - v.x) * all, y: v.y, z: v.z + (vz - v.z) * all }, true); }
      if (turnt > 0.05) { const g = p.body.angvel(); p.body.setAngvel({ x: g.x + (w.x - g.x) * turnt, y: g.y + (w.y - g.y) * turnt, z: g.z + (w.z - g.z) * turnt }, true); }
      else if (p.P.bone === this.spec.head || p.P.bone === this.spec.root) p.body.setAngvel(spin(p), true);
    }
    return true;
  }
  /** The two shoulders you hold them up by, now: [your left hand's, your right's]. */
  shoulders() {
    if (!this.hold?.sea) return null; const b = this.bones, q = this.byBone[this.spec.chest].body.rotation(), k = this.obj.scale.x || 1;
    _q.set(q.x, q.y, q.z, q.w);
    return [['upperarm_l', 1], ['upperarm_r', -1]].map(([n, sg]) => b[n].getWorldPosition(new THREE.Vector3()).add(_v.set(sg * 0.035, 0.0, 0.055).multiplyScalar(k).applyQuaternion(_q)));
  }
  /** Where the wrists or ankles being held are now: [left, right], each { x, y, z, ux, uy, uz, at, r } (u: along the
   *  limb, toward its end; at, r: RAG.grip); the same one twice when there is only one to hold. */
  grips() {
    const H = this.hold; if (!H || H.sea) return null;
    const at = H.hands.map(({ part }) => { const t = part.body.translation(), r = part.body.rotation(); _v.copy(part.end).applyQuaternion(_q.set(r.x, r.y, r.z, r.w)); const l = _v.length() || 1; return { x: t.x + _v.x, y: t.y + _v.y, z: t.z + _v.z, ux: _v.x / l, uy: _v.y / l, uz: _v.z / l }; });
    H.hands.forEach(({ part }, i) => Object.assign(at[i], gripOf(part.P)));
    return at.length > 1 ? at : [at[0], at[0]];
  }
  /** Where the hands that drag are to be next, `to` = [left, right] (they let go by themselves when the body is
   *  caught on something and left behind). */
  dragTo(to, dt = 1 / 30) {
    const H = this.hold; if (!H) return false;
    H.t += dt;
    for (let i = 0; i < H.hands.length; i++) {
      const { hand, part } = H.hands[i], g = H.hands.length > 1 ? to[i] : { x: (to[0].x + to[1].x) / 2, y: (to[0].y + to[1].y) / 2, z: (to[0].z + to[1].z) / 2 };
      const c = hand.translation(), dx = g.x - c.x, dy = g.y - c.y, dz = g.z - c.z, d = Math.hypot(dx, dy, dz), k = d > 1e-4 ? Math.min(1, RAG.drag.speed * dt / d) : 0;
      const hx = c.x + dx * k, hy = c.y + dy * k, hz = c.z + dz * k;
      hand.setNextKinematicTranslation({ x: hx, y: hy, z: hz });
      const t = part.body.translation(), r = part.body.rotation(); _v.copy(part.end).applyQuaternion(_q.set(r.x, r.y, r.z, r.w));
      // (Caught on something and left behind, or you have walked off faster than it can follow: the hold is lost.)
      const off = Math.hypot(t.x + _v.x - hx, t.y + _v.y - hy, t.z + _v.z - hz);
      if (off > RAG.drag.far || H.t > 1.2 && d > RAG.drag.far * 1.6) { this.lost = { t: H.t, off, far: d }; this.release(); return false; }
    }
    this.stillT = 0;
    return true;
  }
  release() { const H = this.hold; if (!H) return; this.hold = null; for (const { hand } of H.hands) this.area.world.removeRigidBody(hand); this.squeeze(false);
    // (Its time begins again: what was held up has yet to fall. The time it was dragged for counted before D-122, so
    // one let go of after 7 seconds froze at once, with its arms in the air.)
    this.t = RAG.least; this.stillT = 0; }

  // ---- The pose, to keep (bodies stay, src/bodies.js) ----
  /** The pose the bones are in: every bone's own turn (thousandths), and where the hips are from the group. */
  pose() {
    const r = (n) => Math.round(n * 1000) / 1000, root = this.bones[this.spec.root];
    return { h: [r(root.position.x), r(root.position.y), r(root.position.z)], q: this.order.map((b) => [r(b.quaternion.x), r(b.quaternion.y), r(b.quaternion.z), r(b.quaternion.w)]) };
  }
  /** Put the bones in a kept pose (the body is frozen: it is made of parts again only when something moves it). */
  setPose(pose) {
    if (!pose?.q || pose.q.length !== this.order.length) return false;
    this.order.forEach((b, i) => { const q = pose.q[i]; b.quaternion.set(q[0], q[1], q[2], q[3]).normalize(); });
    this.bones[this.spec.root].position.set(pose.h[0], pose.h[1], pose.h[2]);
    this.obj.updateMatrixWorld(true);
    return true;
  }
  /** Lying on its back (the chest's front is up)? And which way the head lies from the hips, over the ground. */
  lie() {
    const c = this.bones[this.spec.chest], h = this.bones[this.spec.head], r = this.bones[this.spec.root];
    this.obj.updateMatrixWorld(true);
    c.getWorldQuaternion(_q); _v.copy(this.spec.front).applyQuaternion(_q.multiply(this.rest[this.spec.chest].qi));
    const a = h.getWorldPosition(_v2), b = r.getWorldPosition(_p);
    return { back: _v.y > 0, yaw: Math.atan2(a.x - b.x, a.z - b.z), hips: b.clone(), head: a.clone() };
  }

  dispose() { this.freeze(false); }
}

/** The place's side of it: which ragdolls are moving, and room made for one more. */
export function ragKeeper(area) {
  area.rags = new Set();
  area.ragRoom = (but, force = false) => {
    while (area.rags.size >= RAG.most) {
      // (Ripe: it has had its fall, and has all but stopped or been at it a good while. Never one caught upright.)
      let oldest = null;
      for (const r of area.rags) if (r !== but && !r.hold && (force || r.t > RAG.ripe[1] || (r.t > RAG.ripe[0] && r.stillT > 0.12)) && (!oldest || r.t > oldest.t)) oldest = r;
      if (!oldest) return false;
      oldest.freeze();
    }
    return true;
  };
  area.ragBefore = (dt) => { for (const r of area.rags) r.before(dt); };
  area.ragAfter = (dt) => { for (const r of [...area.rags]) r.after(dt); };
}

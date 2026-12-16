// First-person player on Rapier's built-in character controller (walking, stairs, slopes, pushing loose objects).
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { PLAYER } from './config.js';

const _dir = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0);

// Picking up, carrying, putting down and throwing loose things (phase 1 step 2, D-060). Anything loose whose longest
// half-size is under maxHalf can be carried: bottles, mugs, bowls, candles, crates. It floats in front of you, pulled
// there by its velocity (so walls still stop it), upright and turned with you, and drops if it snags behind
// something. The player's body ignores what it carries (collision groups), so it can't push you about.
export const CARRY = { reach: 2.6, maxHalf: 0.36, hold: 0.85, pull: 14, maxSpeed: 12, snag: 1.6, throwSmall: 10, throwBig: 7 };
const PLAYER_GROUPS = (0x0002 << 16) | 0xffff, HELD_GROUPS = (0x0004 << 16) | (0xffff & ~0x0002), ALL_GROUPS = 0xffffffff;
const NAMES = { crate: 'crate', thrown: 'crate', mug: 'mug', bowl: 'bowl', plate: 'plate', bottle: 'bottle', jug: 'jug', candle: 'candle', lantern: 'lantern', bench: 'crate' };
/** What to call a loose thing in prompts, from its id ("mug-3" is a mug). */
export const thingName = (id) => NAMES[String(id).split('-')[0]] || 'thing';

export class Player {
  constructor(camera, dom) {
    this.camera = camera; this.dom = dom;
    camera.rotation.order = 'YXZ';
    this.yaw = 0; this.pitch = 0; this.vy = 0; this.grounded = false;
    this.keys = new Set(); this.enabled = true; this.area = null;
    this.pos = new THREE.Vector3();

    addEventListener('keydown', (e) => { this.keys.add(e.code); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== dom || !this.enabled) return;
      this.yaw -= e.movementX * 0.0022;
      this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * 0.0022));
    });
  }

  get locked() { return document.pointerLockElement === this.dom; }

  enter(area, pos, yaw = 0) {
    this.area = area;
    this.body = area.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos[0], pos[1] + PLAYER.halfHeight + PLAYER.radius + 0.05, pos[2]));
    this.collider = area.world.createCollider(RAPIER.ColliderDesc.capsule(PLAYER.halfHeight, PLAYER.radius).setCollisionGroups(PLAYER_GROUPS), this.body);
    this.held = null;
    const c = this.controller = area.world.createCharacterController(0.02);
    c.enableAutostep(0.32, 0.15, true);        // climbs stairs up to 32 cm per step
    c.enableSnapToGround(0.3);                 // stays glued to the ground walking down stairs
    c.setMaxSlopeClimbAngle(50 * Math.PI / 180);
    c.setMinSlopeSlideAngle(55 * Math.PI / 180);
    c.setApplyImpulsesToDynamicBodies(true);   // walking into crates shoves them
    c.setCharacterMass(75);
    this.yaw = yaw; this.pitch = 0; this.vy = 0;
    const t = this.body.translation();
    this.pos.set(t.x, t.y, t.z);
    this.syncCamera();
  }

  leave() { this.area = null; this.body = null; this.held = null; }   // the physics world is freed with its area

  forward(out) { return out.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }

  /** Feet position, for saves and door checks. */
  feet() { return [this.pos.x, this.pos.y - PLAYER.halfHeight - PLAYER.radius, this.pos.z]; }

  update(dt) {
    if (!this.area) return;
    const k = this.keys;
    if (this.enabled) {
      const turn = 1.9 * dt;                    // arrow keys also look around (handy without mouse capture)
      if (k.has('ArrowLeft')) this.yaw += turn;
      if (k.has('ArrowRight')) this.yaw -= turn;
      if (k.has('ArrowUp')) this.pitch = Math.min(1.5, this.pitch + turn);
      if (k.has('ArrowDown')) this.pitch = Math.max(-1.5, this.pitch - turn);
    }
    let fx = 0, fz = 0;
    if (this.enabled) {
      if (k.has('KeyW')) fz -= 1;
      if (k.has('KeyS')) fz += 1;
      if (k.has('KeyA')) fx -= 1;
      if (k.has('KeyD')) fx += 1;
    }
    const len = Math.hypot(fx, fz) || 1;
    const speed = (k.has('ShiftLeft') || k.has('ShiftRight')) ? PLAYER.run : PLAYER.walk;
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    const mx = (fx * cos + fz * sin) / len * speed * dt;
    const mz = (-fx * sin + fz * cos) / len * speed * dt;

    if (this.grounded) {
      this.vy = -1;
      if (this.enabled && k.has('Space')) { this.vy = PLAYER.jump; this.grounded = false; }
    } else this.vy -= 12 * dt;

    const heldCol = this.held?.body.collider(0);
    this.controller.computeColliderMovement(this.collider, { x: mx, y: this.vy * dt, z: mz }, undefined, undefined, heldCol ? (c) => c.handle !== heldCol.handle : undefined);
    const m = this.controller.computedMovement();
    this.grounded = this.controller.computedGrounded();
    this.pos.x += m.x; this.pos.y += m.y; this.pos.z += m.z;
    if (this.pos.y < -30) { this.pos.set(0, 3, 0); this.vy = 0; }
    this.body.setNextKinematicTranslation(this.pos);
    this.syncCamera();
    if (this.held) this.carry(dt);
  }

  /** The loose thing under the crosshair within reach that can be carried, or null. */
  lookAtLoose() {
    if (!this.area) return null;
    this.forward(_dir);
    const hit = this.area.world.castRay(new RAPIER.Ray(this.camera.position, _dir), CARRY.reach, true, undefined, undefined, this.collider);
    const body = hit?.collider.parent();
    if (!body || !body.isDynamic()) return null;
    const d = this.area.dynamics.find((x) => x.body.handle === body.handle);
    return d && Math.max(...d.half) <= CARRY.maxHalf ? d : null;
  }

  /** Pick up a loose thing (from lookAtLoose). */
  pickUp(d) {
    if (!d || this.held) return false;
    const b = d.body, c = b.collider(0);
    b.setGravityScale(0, true); b.lockRotations(true, true); b.enableCcd(true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    c.setCollisionGroups(HELD_GROUPS);
    this.held = d; this.holdAt = CARRY.hold + Math.max(...d.half) * 1.6; this.stuck = 0;
    return true;
  }

  /** Where a carried thing is held: in front of you, low and a little to the right (clear of the prompt in the middle
   *  of the screen), never below the knees. */
  holdTarget(out) {
    const p = Math.max(-0.95, Math.min(0.9, this.pitch - 0.32)), r = 0.24;
    out.set(-Math.sin(this.yaw) * Math.cos(p), Math.sin(p), -Math.cos(this.yaw) * Math.cos(p)).multiplyScalar(this.holdAt).add(this.camera.position);
    out.x += Math.cos(this.yaw) * r; out.z -= Math.sin(this.yaw) * r;
    out.y = Math.max(out.y, this.pos.y - PLAYER.halfHeight + 0.1);
    return out;
  }

  carry(dt) {
    const b = this.held.body, t = b.translation();
    this.holdTarget(_dir);
    const dx = _dir.x - t.x, dy = _dir.y - t.y, dz = _dir.z - t.z, dist = Math.hypot(dx, dy, dz);
    // Caught behind something (a counter between you and it, a wall as you turn): let go after a moment.
    this.stuck = dist > 0.35 ? (this.stuck || 0) + dt : 0;
    if (dist > CARRY.snag || this.stuck > 0.6) { this.putDown(); this.onSnag?.(); return; }
    const k = Math.min(CARRY.pull, CARRY.maxSpeed / Math.max(dist, 1e-3));
    b.setLinvel({ x: dx * k, y: dy * k, z: dz * k }, true);
    _q.setFromAxisAngle(_up, this.yaw);
    b.setRotation(_q, true);
  }

  /** Let go of what is carried; `v` is its velocity as it leaves the hands. */
  release(v) {
    const d = this.held; if (!d) return null;
    const b = d.body;
    b.setGravityScale(1, true); b.lockRotations(false, true);
    b.collider(0).setCollisionGroups(ALL_GROUPS);
    if (v) b.setLinvel(v, true);
    this.held = null;
    return d;
  }

  /** Put it down gently where it is (it drops the last few centimetres). */
  putDown() { const b = this.held?.body; if (!b) return false; const v = b.linvel(); this.release({ x: v.x * 0.2, y: Math.min(v.y, 0) * 0.2, z: v.z * 0.2 }); return true; }

  /** Throw it where you are looking: small things fly faster than crates. */
  throwHeld() {
    if (!this.held) return false;
    const big = Math.max(...this.held.half) > 0.15, s = big ? CARRY.throwBig : CARRY.throwSmall;
    this.forward(_dir);
    const d = this.release({ x: _dir.x * s, y: _dir.y * s + 1.2, z: _dir.z * s });
    d.body.setAngvel({ x: (Math.random() - 0.5) * 6, y: (Math.random() - 0.5) * 4, z: (Math.random() - 0.5) * 6 }, true);
    return true;
  }

  syncCamera() {
    this.camera.position.set(this.pos.x, this.pos.y + PLAYER.eye, this.pos.z);
    this.camera.rotation.set(this.pitch, this.yaw, 0);
  }

  /** Shove whatever loose object is in front of the crosshair. */
  shove() {
    if (!this.area) return false;
    this.forward(_dir);
    const ray = new RAPIER.Ray(this.camera.position, _dir);
    const hit = this.area.world.castRay(ray, 3.5, true, undefined, undefined, this.collider);
    const body = hit?.collider.parent();
    if (!body || !body.isDynamic()) return false;
    const f = 6 * body.mass();
    body.applyImpulse({ x: _dir.x * f, y: (_dir.y + 0.35) * f, z: _dir.z * f }, true);
    return true;
  }

  throwCrate() {
    if (!this.area) return false;
    this.forward(_dir);
    return this.area.throwCrate(this.camera.position, _dir);
  }
}

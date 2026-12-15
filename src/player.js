// First-person player on Rapier's built-in character controller (walking, stairs, slopes, pushing loose objects).
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { PLAYER } from './config.js';

const _dir = new THREE.Vector3();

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
    this.collider = area.world.createCollider(RAPIER.ColliderDesc.capsule(PLAYER.halfHeight, PLAYER.radius), this.body);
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

  leave() { this.area = null; this.body = null; }   // the physics world is freed with its area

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

    this.controller.computeColliderMovement(this.collider, { x: mx, y: this.vy * dt, z: mz });
    const m = this.controller.computedMovement();
    this.grounded = this.controller.computedGrounded();
    this.pos.x += m.x; this.pos.y += m.y; this.pos.z += m.z;
    if (this.pos.y < -30) { this.pos.set(0, 3, 0); this.vy = 0; }
    this.body.setNextKinematicTranslation(this.pos);
    this.syncCamera();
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

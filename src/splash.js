// Splashes (phase 1 step 2, D-061): drops thrown up and a ring spreading on the water where something goes in (the
// player off the pier, a thrown crate or bottle), and small rings while swimming or wading. One cloud of points and a
// few rings per place, reused, so a splash costs nothing to start and very little to draw.
import * as THREE from 'three';
import { shared } from './models/kit.js';

const N = 240, RINGS = 8;
const dotTex = () => shared('splashDot', () => {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(240,246,244,0.7)'); r.addColorStop(1, 'rgba(240,246,244,0)');
  g.fillStyle = r; g.fillRect(0, 0, 32, 32);
  const t = new THREE.CanvasTexture(c); return t;
});

export class Splashes {
  /** surface(x, z) is the water's height at a point (waves and swell included). */
  constructor(group, surface) {
    this.surface = surface;
    this.pos = new Float32Array(N * 3).fill(-1e4); this.vel = new Float32Array(N * 3); this.life = new Float32Array(N); this.floor = new Float32Array(N); this.next = 0; this.alive = 0;
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.points = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.15, map: dotTex(), color: 0xe6eeea, transparent: true, depthWrite: false }));
    this.points.frustumCulled = false; this.points.renderOrder = 12; group.add(this.points);
    const ringGeo = new THREE.RingGeometry(0.82, 1, 28).rotateX(-Math.PI / 2);
    this.rings = Array.from({ length: RINGS }, () => {
      const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: 0xdfe8e4, transparent: true, opacity: 0, depthWrite: false }));
      m.visible = false; m.renderOrder = 11; group.add(m); return { m, t: 1, size: 1 };
    });
    this.ringNext = 0;
  }

  /** Something hit the water at (x, z): strength 0..1 (a dropped mug is small, the player off the pier is big). */
  burst(x, z, strength = 0.5, rings = true) {
    const n = Math.round(6 + strength * 40), level = this.surface(x, z);
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % N;
      const a = Math.random() * Math.PI * 2, out = (0.4 + Math.random() * 1.2) * (0.5 + strength), up = (1.5 + Math.random() * 3) * (0.5 + strength);
      this.pos.set([x + Math.cos(a) * 0.1, level + 0.05, z + Math.sin(a) * 0.1], i * 3); this.floor[i] = level - 0.03;
      this.vel.set([Math.cos(a) * out, up, Math.sin(a) * out], i * 3);
      this.life[i] = 1.4;
    }
    if (rings) this.ring(x, z, 0.4 + strength * 1.6);
    this.alive = 1.6;
  }

  /** A ring spreading out on the surface (swimming strokes, wading). */
  ring(x, z, size = 0.6) {
    const r = this.rings[this.ringNext]; this.ringNext = (this.ringNext + 1) % RINGS;
    r.m.position.set(x, this.surface(x, z) + 0.03, z); r.t = 0; r.size = size; r.m.visible = true;
    this.alive = Math.max(this.alive, 1.6);
  }

  update(dt) {
    for (const r of this.rings) {
      if (r.t >= 1) continue;
      r.t = Math.min(1, r.t + dt / 1.4);
      const s = 0.2 + r.size * r.t;
      r.m.scale.set(s, 1, s); r.m.position.y = this.surface(r.m.position.x, r.m.position.z) + 0.03; r.m.material.opacity = 0.55 * (1 - r.t);
      if (r.t >= 1) r.m.visible = false;
    }
    if (this.alive <= 0) return;
    this.alive -= dt;
    for (let i = 0; i < N; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const j = i * 3;
      this.vel[j + 1] -= 9.8 * dt;
      this.pos[j] += this.vel[j] * dt; this.pos[j + 1] += this.vel[j + 1] * dt; this.pos[j + 2] += this.vel[j + 2] * dt;
      if (this.pos[j + 1] < this.floor[i] || this.life[i] <= 0) { this.life[i] = 0; this.pos[j + 1] = -1e4; }
    }
    this.points.geometry.attributes.position.needsUpdate = true;
  }
}

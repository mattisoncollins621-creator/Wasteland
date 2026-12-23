// Splashes (phase 1 step 2, D-061): drops thrown up and a ring spreading on the water where something goes in (the
// player off the pier, a thrown crate or bottle), and small rings while swimming or wading. One cloud of points and one
// set of rings per place, reused, so a splash costs nothing to start and at most two draws, however many are swimming
// (every ring was a draw of its own until townsfolk swam too: phase 4, build 2, D-125). Water running off somebody, drop by
// drop, is of the same cloud (`drip`).
import * as THREE from 'three';
import { shared } from './models/kit.js';

const N = 320, RINGS = 24;
const _m = new THREE.Matrix4();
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
    // (Each drop its own size: `aSize`, a share of the biggest there are.)
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.size = new THREE.BufferAttribute(new Float32Array(N).fill(1), 1); g.setAttribute('aSize', this.size);
    const dots = new THREE.PointsMaterial({ size: 0.15, map: dotTex(), color: 0xe6eeea, transparent: true, depthWrite: false });
    dots.onBeforeCompile = (S) => { S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSize;').replace('gl_PointSize = size;', 'gl_PointSize = size * aSize;'); };
    this.points = new THREE.Points(g, dots);
    this.points.frustumCulled = false; this.points.renderOrder = 12; group.add(this.points);
    // (Each ring's own fading is a number of its own beside its place and size, `aFade`.)
    const ringGeo = new THREE.RingGeometry(0.78, 1, 40, 2).rotateX(-Math.PI / 2), across = new Float32Array(ringGeo.attributes.position.count);
    for (let i = 0; i < across.length; i++) { const r = Math.hypot(ringGeo.attributes.position.getX(i), ringGeo.attributes.position.getZ(i)); across[i] = r > 0.8 && r < 0.98 ? 1 : 0; }       // (soft at both its edges)
    ringGeo.setAttribute('aSoft', new THREE.BufferAttribute(across, 1));
    this.fade = new THREE.InstancedBufferAttribute(new Float32Array(RINGS), 1); ringGeo.setAttribute('aFade', this.fade);
    const mat = new THREE.MeshBasicMaterial({ color: 0xdfe8e4, transparent: true, depthWrite: false });
    mat.onBeforeCompile = (S) => {
      S.vertexShader = S.vertexShader.replace('#include <common>', '#include <common>\nattribute float aFade, aSoft; varying float vFade;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFade = aFade * aSoft;');
      S.fragmentShader = S.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vFade;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= vFade;');
    };
    this.ringMesh = new THREE.InstancedMesh(ringGeo, mat, RINGS); this.ringMesh.frustumCulled = false; this.ringMesh.renderOrder = 11; this.ringMesh.visible = false; this.ringMesh.name = 'water rings'; group.add(this.ringMesh);
    this.rings = Array.from({ length: RINGS }, () => ({ x: 0, z: 0, t: 1, size: 1 }));
    this.ringNext = 0;
  }

  /** Something hit the water at (x, z): strength 0..1 (a dropped mug is small, the player off the pier is big). */
  burst(x, z, strength = 0.5, rings = true) {
    const n = Math.round(6 + strength * 40 + (strength >= 1 ? 30 : 0)), level = this.surface(x, z);
    for (let k = 0; k < n; k++) {
      const i = this.next; this.next = (this.next + 1) % N;
      const a = Math.random() * Math.PI * 2, out = (0.4 + Math.random() * 1.2) * (0.5 + strength), up = (1.5 + Math.random() * 3) * (0.5 + strength);
      this.pos.set([x + Math.cos(a) * 0.1, level + 0.05, z + Math.sin(a) * 0.1], i * 3); this.floor[i] = level - 0.03;
      this.vel.set([Math.cos(a) * out, up, Math.sin(a) * out], i * 3);
      this.life[i] = 1.4; this.size.array[i] = 0.25 + Math.random() ** 2 * (0.35 + 0.4 * strength);
    }
    this.size.needsUpdate = true;
    if (rings) this.ring(x, z, 0.4 + strength * 1.6);
    this.alive = 1.6;
  }

  /** A ring spreading out on the surface (swimming strokes, wading). */
  ring(x, z, size = 0.6) {
    const r = this.rings[this.ringNext]; this.ringNext = (this.ringNext + 1) % RINGS;
    r.x = x; r.z = z; r.t = 0; r.size = size;
    this.alive = Math.max(this.alive, 1.6);
  }
  /** Air coming up from somebody under it (src/swim.js). */
  bubbles(x, z, k = 1) { for (let i = 0; i < 3; i++) this.ring(x + (Math.random() - 0.5) * 0.7, z + (Math.random() - 0.5) * 0.7, 0.25 + 0.3 * Math.random() * k); this.burst(x, z, 0.02, false); }
  /** One drop, or `n` of them, falling from (x, y, z) to the ground (or the water) at `floor`. */
  drip(x, y, z, floor, n = 1) { for (let k = 0; k < n; k++) this.drop(x + (Math.random() - 0.5) * 0.05, y, z + (Math.random() - 0.5) * 0.05, (Math.random() - 0.5) * 0.25, -0.2, (Math.random() - 0.5) * 0.25, floor); }
  /** A mouthful: `n` drops from (x, y, z) going (vx, vy, vz). */
  spray(x, y, z, vx, vy, vz, floor, n = 8) { for (let k = 0; k < n; k++) { const m = 0.6 + Math.random() * 0.7; this.drop(x, y, z, vx * m + (Math.random() - 0.5) * 0.35, vy + (Math.random() - 0.5) * 0.5, vz * m + (Math.random() - 0.5) * 0.35, floor); } }
  drop(x, y, z, vx, vy, vz, floor) {
    const i = this.next; this.next = (this.next + 1) % N;
    this.pos[i * 3] = x; this.pos[i * 3 + 1] = y; this.pos[i * 3 + 2] = z; this.vel[i * 3] = vx; this.vel[i * 3 + 1] = vy; this.vel[i * 3 + 2] = vz;
    this.floor[i] = floor; this.life[i] = 1.2; this.size.array[i] = 0.2 + Math.random() * 0.12; this.size.needsUpdate = true; this.alive = Math.max(this.alive, 1.3);
  }

  update(dt) {
    let any = false;
    this.rings.forEach((r, i) => {
      if (r.t >= 1) return;
      r.t = Math.min(1, r.t + dt / 1.4); any = true;
      const s = r.t >= 1 ? 0 : 0.2 + r.size * r.t;
      this.ringMesh.setMatrixAt(i, _m.makeScale(s, 1, s).setPosition(r.x, this.surface(r.x, r.z) + 0.03, r.z)); this.fade.array[i] = 0.6 * (1 - r.t);
    });
    if (any) { this.ringMesh.instanceMatrix.needsUpdate = true; this.fade.needsUpdate = true; }
    this.ringMesh.visible = any; this.points.visible = this.alive > 0;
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

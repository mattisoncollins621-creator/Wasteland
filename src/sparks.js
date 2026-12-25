// Steel on steel (D-136): a handful of short bright streaks thrown off where a bar is parried or stopped by another. One small
// shape, drawn only for the quarter of a second it lasts.
import * as THREE from 'three';

/** n: how many; life: seconds the longest lasts; speed: metres a second [least, most]; long: seconds of its way each streak shows; fall: how fast they drop. */
export const SPARKS = { n: 18, life: 0.3, speed: [1.2, 3.8], long: 0.022, fall: 6 };
export function makeSparks(scene) {
  const S = SPARKS, at = new Float32Array(S.n * 6), of = [], geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(at, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.LineBasicMaterial({ color: 0xffd58a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), mesh = new THREE.LineSegments(geo, mat); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  for (let i = 0; i < S.n; i++) of.push({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 0 });
  return {
    get on() { return mesh.visible; },
    /** At `p` (THREE.Vector3), mostly the way (x, z) goes. */
    burst(p, x = 0, z = 0) {
      for (const s of of) { const a = Math.random() * 6.283, u = Math.random() * 1.6 - 0.4, sp = S.speed[0] + Math.random() * (S.speed[1] - S.speed[0]); s.p.copy(p); s.v.set(Math.cos(a) * 0.8 + x, u, Math.sin(a) * 0.8 + z).normalize().multiplyScalar(sp); s.t = S.life * (0.45 + Math.random() * 0.55); }
      mesh.visible = true; this.tick(0.001);
    },
    tick(dt) {
      if (!mesh.visible) return; let any = false, i = 0;
      for (const s of of) {
        s.t -= dt; if (s.t > 0) { any = true; s.v.y -= S.fall * dt; s.p.addScaledVector(s.v, dt); }
        const k = s.t > 0 ? S.long : 0; at[i++] = s.p.x; at[i++] = s.p.y; at[i++] = s.p.z; at[i++] = s.p.x - s.v.x * k; at[i++] = s.p.y - s.v.y * k; at[i++] = s.p.z - s.v.z * k;
      }
      geo.attributes.position.needsUpdate = true; mesh.visible = any;
    },
  };
}

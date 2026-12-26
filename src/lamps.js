// Street lamps and lanterns at night (phase 1 step 4; Matt, Dec 17: "the lanterns outside need to be brighter and
// cast a more natural light"). Three things per lamp, all following the clock:
//   - a soft warm glow round the lantern itself (one draw for every lamp's glow);
//   - a pool of warm light on the ground under it that fades with distance (one draw for every pool);
//   - real light, which falls on walls, people and things, from the REAL lamps nearest you. The Chromebook can
//     afford only a few real lights (each one costs drawing time on every surface in view), so the rest keep the
//     glow and the pool. A lamp's real light fades up as you come near and down as you leave, so there is no swap
//     to see. By day there are no real lights at all, so the day costs what it did.
import * as THREE from 'three';
import { clock } from './clock.js';
import { SUN } from './daylight.js';

/** real: how many lamps cast real light at once. reach: metres a lamp's real light carries. pool: the ground pool's
 *  width in metres. near..far: a lamp's real light is full within `near` metres of you and gone by `far`. */
export const LAMPS = { real: 3, color: 0xffb968, intensity: 11, reach: 10.5, decay: 1.5, pool: 10, poolStrength: 0.5, glow: 1.5, near: 14, far: 24 };

/** How lit the lamps are at `hour`, 0 .. 1: they come up over 20 minutes at dusk and go down over 20 at dawn. */
export function lampLevel(hour) {
  const up = Math.min(1, Math.max(0, (hour - SUN.lampsOn) / 0.33)), down = Math.min(1, Math.max(0, (SUN.lampsOff - hour) / 0.33));
  return hour >= 12 ? up : down;
}

let soft = null;
/** A round soft spot, bright in the middle: the glow and the pool are both drawn with it. */
function softSpot() {
  if (soft) return soft;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.62)'); r.addColorStop(0.45, 'rgba(255,255,255,0.2)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  soft = new THREE.CanvasTexture(c); soft.colorSpace = THREE.SRGBColorSpace;
  return soft;
}

/**
 * The lights for a place's lamps. points: [{ x, y, z, ground }] where the lantern's flame is and the height of the
 * ground under it. Returns { group, update(camera), level, lit }: add the group to the place and call update each frame.
 */
export function makeStreetLights(points) {
  const group = new THREE.Group(); group.name = 'street_lights';
  const n = points.length;
  // Glows: one point each, drawn bigger when nearer.
  const gp = new Float32Array(n * 3);
  points.forEach((p, i) => gp.set([p.x, p.y, p.z], i * 3));
  const glowGeo = new THREE.BufferGeometry(); glowGeo.setAttribute('position', new THREE.BufferAttribute(gp, 3));
  const glowMat = new THREE.PointsMaterial({ map: softSpot(), color: LAMPS.color, size: LAMPS.glow, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: true });
  const glow = new THREE.Points(glowGeo, glowMat); glow.frustumCulled = false; glow.renderOrder = 4; glow.userData.backdrop = true;
  // Pools: one flat square each, just above the ground, adding warm light to whatever the ground is.
  const pos = [], uv = [], idx = [], h = LAMPS.pool / 2;
  const square = (p) => { const y = p.ground + 0.045; return [p.x - h, y, p.z - h, p.x + h, y, p.z - h, p.x + h, y, p.z + h, p.x - h, y, p.z + h]; };
  points.forEach((p, i) => {
    pos.push(...square(p)); uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    idx.push(i * 4, i * 4 + 2, i * 4 + 1, i * 4, i * 4 + 3, i * 4 + 2);
  });
  const poolGeo = new THREE.BufferGeometry();
  poolGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); poolGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); poolGeo.setIndex(idx);
  const poolMat = new THREE.MeshBasicMaterial({ map: softSpot(), color: LAMPS.color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  const pool = new THREE.Mesh(poolGeo, poolMat); pool.renderOrder = 2; pool.userData.backdrop = true;
  group.add(glow, pool);
  // Real lights: a few, moved to the lamps nearest the camera. Not in the scene at all by day.
  const lights = [];
  for (let i = 0; i < Math.min(LAMPS.real, n); i++) { const l = new THREE.PointLight(LAMPS.color, 0, LAMPS.reach, LAMPS.decay); l.visible = false; l.userData.lamp = -1; group.add(l); lights.push(l); }
  const order = points.map((_, i) => i), dist = new Float32Array(n), movers = points.map((p, i) => i).filter((i) => points[i].moves);
  let tick = 0;
  const out = {
    group, points, lights, level: 0, lit: false,
    /** Follow the clock, and keep the real lights on the lamps nearest the camera. */
    update(camera) {
      const L = out.level = lampLevel(clock.hour), on = L > 0;
      if (on !== out.lit) { out.lit = on; for (const l of lights) l.visible = on; glow.visible = pool.visible = on; }
      if (!on) return;
      glowMat.opacity = 0.95 * L; poolMat.opacity = LAMPS.poolStrength * L;
      // (A lantern somebody is carrying: its glow, its pool and its light go with it. No drawing more: they are part of the same two.)
      for (const i of movers) { const p = points[i]; if (p.was === p.x + p.z * 31 + p.y * 977) continue; p.was = p.x + p.z * 31 + p.y * 977; { const g = p.glow || p; glowGeo.attributes.position.setXYZ(i, g.x, g.y, g.z); }      // (`glow`: where its flame is, when its light is put somewhere else)
        poolGeo.attributes.position.array.set(square(p), i * 12); glowGeo.attributes.position.needsUpdate = poolGeo.attributes.position.needsUpdate = true; const l = lights.find((x) => x.userData.lamp === i); if (l) l.position.set(p.x, p.y - 0.12, p.z); }
      if (tick++ % 6 === 0) {
        const c = camera.position;
        for (let i = 0; i < n; i++) dist[i] = Math.hypot(points[i].x - c.x, points[i].z - c.z);
        order.sort((a, b) => dist[a] - dist[b]);
        // Each real light stays with its lamp while that lamp is still among the nearest; a freed light takes the
        // nearest lamp that has none. A light only moves while it is dark (its lamp was beyond `far`).
        const want = order.slice(0, lights.length);
        for (const l of lights) if (!want.includes(l.userData.lamp)) l.userData.lamp = -1;
        for (const i of want) if (!lights.some((l) => l.userData.lamp === i)) { const l = lights.find((x) => x.userData.lamp < 0); if (l) { l.userData.lamp = i; l.position.set(points[i].x, points[i].y - 0.12, points[i].z); } }
      }
      for (const l of lights) {
        const i = l.userData.lamp, d = i < 0 ? Infinity : dist[i];
        const k = Math.min(1, Math.max(0, (LAMPS.far - d) / (LAMPS.far - LAMPS.near)));
        l.intensity = LAMPS.intensity * L * k * k * (3 - 2 * k) * (i < 0 ? 1 : points[i].strength ?? 1);
      }
    },
    dispose() { glowGeo.dispose(); glowMat.dispose(); poolGeo.dispose(); poolMat.dispose(); },
  };
  return out;
}

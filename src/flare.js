// The flare (phase 4, build C, D-142; Matt's card, Dec 26: "Light, and the watch comes"). Sent up over the town it burns for about twenty seconds, drifting down,
// and lights the street; people stop and look up at it, and whoever is on watch comes over to see who is in trouble (src/watch.js `signal`). One that goes
// into somebody sets them on fire, and one that comes down on the ground, or meets a wall or a ceiling, burns itself out there.
//
// It is no light of its own: it is the light of the sky, turned up and reddened for as long as it burns (src/main.js applyLight), so it costs nothing to
// draw but the flare itself and its smoke.
import * as THREE from 'three';
import WORDS from './data/guns.words.json';

/** burn: seconds; climb: metres over your head it comes to, and seconds it takes; sink: metres a second it comes down after; glow: what it is to look at (m); look: seconds people watch it, metres they see it from; says: seconds until somebody near you speaks, metres; lying: seconds one burns on the ground, and how wide (m) */
export const FLARE = { burn: 20, climb: 46, up: 2.6, sink: 1.1, glow: 5.5, look: [6, 9], from: 90, says: [1.6, 4.6], near: 18, lying: 9, wide: 0.32, trail: 26 };
const RED = new THREE.Color(0xff9468), HOT = new THREE.Color(0xffb48c);

/** scene; player; area(); fire: src/fire.js; soundAt; setAlight(who, part); watch: src/watch.js; barks: { resting, heard }; say(n, text): out loud, near you; dark(): how dark it is out, 0 to 1 */
export function makeFlares({ scene, player, area, fire, soundAt, setAlight, watch, barks, say, dark }) {
  let F = null; const group = new THREE.Group(); group.visible = false; scene.add(group);
  const dot = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.16, 'rgba(255,214,180,0.95)'); r.addColorStop(0.4, 'rgba(255,120,80,0.32)'); r.addColorStop(1, 'rgba(255,80,40,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, transparent: true })); glow.frustumCulled = false; group.add(glow);
  const trail = new THREE.Points(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(FLARE.trail * 3), 3)), new THREE.PointsMaterial({ color: 0xb9a69a, size: 1.5, map: dot, transparent: true, opacity: 0.22, depthWrite: false, fog: false })); trail.frustumCulled = false; group.add(trail);
  const api = {
    FLARE, group,
    get up() { return F; },
    /** How much of its light there is just now: 0 none, 1 all of it. */
    get light() { return F ? F.k : 0; },
    /** One has been fired: `met` is what it met (`sky`: nothing, and it was sent up); `from`: the end of the gun. */
    fired(met, from) {
      if (met.who) { if (!met.corpse && met.who.sheet?.alive && met.who.ignite && !met.who.burning) api.lit = setAlight(met.who, met.part || 'body'); return 'who'; }
      if (met.sky && area().env.daylight) { rise(from || player.camera.position, met.dir); return 'sky'; }
      // (Into the ground, a wall, the sea: it burns where it comes down, if it is on something that is not water.)
      const p = met.point.clone().addScaledVector(new THREE.Vector3(met.dir.x, met.dir.y, met.dir.z), -0.25), land = area().landAt?.(p.x, p.y + 0.1, p.z), floor = area().floorAt(p.x, p.y, p.z); if (land?.wet) { soundAt('splash', p, 0.4, 25); return 'sea'; }
      if (!fire.full) { const L = fire.start({ x: p.x, z: p.z }, floor, player, FLARE.lying, { r: FLARE.wide }); if (L) L.flare = true; } soundAt('ragLit', p, 1, 25); return 'ground';
    },
    tick(dt) {
      if (!F) return; F.t += dt; const u = F.t < FLARE.up ? 1 - (1 - F.t / FLARE.up) ** 2 : 1, s = Math.max(0, F.t - FLARE.up);
      F.at.set(F.from.x + F.way.x * u * 16 + s * 0.5, F.from.y + FLARE.climb * u - s * FLARE.sink, F.from.z + F.way.z * u * 16 + s * 0.25);
      if (F.t > FLARE.burn) { api.out(); return; }
      // (It comes up bright, gutters, and goes out over its last few seconds.)
      const lit = Math.min(1, F.t / FLARE.up) ** 2 * Math.min(1, (FLARE.burn - F.t) / 4); F.k = lit * (0.9 + 0.1 * Math.sin(F.t * 23) * Math.sin(F.t * 7.3));
      glow.position.copy(F.at); glow.scale.setScalar(Math.min(FLARE.glow, 0.12 + (F.at.y - F.from.y) * 0.16) * (0.55 + 0.45 * Math.min(1, (FLARE.burn - F.t) / 3)) * (0.92 + 0.14 * Math.random())); glow.material.opacity = Math.min(1, (FLARE.burn - F.t) / 1.5);
      if ((F.puff -= dt) <= 0 && F.at.y > F.from.y + 7) { F.puff = 0.24; const a = trail.geometry.attributes.position; a.array.copyWithin(3, 0, (FLARE.trail - 1) * 3); a.setXYZ(0, F.at.x, F.at.y + 0.3, F.at.z); a.needsUpdate = true; F.puffs = Math.min(FLARE.trail, (F.puffs || 0) + 1); trail.geometry.setDrawRange(0, F.puffs); } trail.material.opacity = 0.2 * Math.min(1, (FLARE.burn - F.t) / 5);
      // Who sees it: whoever is awake out here stops looking at what they were looking at.
      if ((F.asks = (F.asks || 0) - dt) <= 0) { F.asks = 0.5; if (F.t < F.look) for (const n of area().npcs) { if (!n.sheet.alive || n.gone || n.asleep || n.state === 'flee' || n.state === 'fight' || n.gunman) continue; const p = n.obj.position; if (Math.hypot(p.x - F.from.x, p.z - F.from.z) < FLARE.from) n.crashAt = { x: F.at.x, y: F.at.y, z: F.at.z, t: 0.9, up: true }; } }
      for (let i = F.said; i < FLARE.says.length; i++) if (F.t > FLARE.says[i]) { F.said = i + 1; calls(); }
      if (!F.sent && F.t > 2.2) { F.sent = true; api.went = watch.signal?.({ x: F.from.x, y: player.feet()[1], z: F.from.z }) || null; }
    },
    /** What it does to the light of the sky, once that has been set for the hour. */
    shine({ hemi, sun, fog, back }) {
      if (!F || F.k <= 0) return; const k = F.k * (0.12 + 0.88 * dark()); hemi.color.lerp(RED, 0.72 * k); hemi.groundColor.lerp(RED, 0.3 * k); hemi.intensity += 1.15 * k; sun.color.lerp(HOT, 0.6 * k); sun.intensity += 0.8 * k;
      if (back) back.lerp(RED, 0.1 * k); if (fog) fog.color.lerp(RED, 0.1 * k);
    },
    out() { F = null; group.visible = false; },
  };
  function rise(from, dir) {
    const l = Math.hypot(dir.x, dir.z) || 1, lean = Math.min(1, l); F = { from: new THREE.Vector3().copy(from), way: { x: dir.x / l * lean, z: dir.z / l * lean }, at: new THREE.Vector3().copy(from), t: 0, k: 0, puff: 0, said: 0, words: [], look: FLARE.look[0] + Math.random() * (FLARE.look[1] - FLARE.look[0]) };
    trail.geometry.setDrawRange(0, 0); group.visible = true; glow.position.copy(from); api.sent = (api.sent || 0) + 1; api.said = [];
  }
  /** Somebody near you says so. (Not the watch: they have their own words for it.) */
  function calls() {
    const p = player.pos, near = area().npcs.filter((n) => n.sheet.alive && !n.gone && !n.asleep && !n.gear && !n.gunman && !n.sister && ['act', 'walk', 'stroll'].includes(n.state) && Math.hypot(n.obj.position.x - p.x, n.obj.position.z - p.z) < FLARE.near && !api.said.includes(n.index)).sort((a, b) => a.obj.position.distanceTo(p) - b.obj.position.distanceTo(p));
    // (With all of them heard lately, the plainest does, the last one, once to a flare.)
    const n = near[0], T = WORDS.flare.town.filter((t) => t && !barks.resting(t)), plain = WORDS.flare.town.at(-1), t = n && (T.length ? T[Math.floor(Math.random() * T.length)] : F.words.includes(plain) ? '' : plain); if (!t) return; F.words.push(t); barks.heard({ text: t }); api.said.push(n.index); say(n, t);
  }
  return api;
}

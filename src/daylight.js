// Light for the time of day: sky, fog, sun and moon, the light from the sky and ground, the sea and the clouds. The
// clock (clock.js) gives the hour; lightAt(hour) blends between four looks set by eye: night, dawn, day and dusk.
// Night is moonlit and easy to see (Matt, Dec 17, D-071): blue-grey and dim, windows and lamps lit, and you can
// always find your way without a light.
import * as THREE from 'three';
import { M } from './models/materials.js';

export const TIMES = {
  night: {
    horizon: 0x26324a, top: 0x0d1424, fogNear: 30, fogFar: 135,
    sun: 0x9db4e6, sunI: 0.5, hemiSky: 0x6c7fa8, hemiGround: 0x232630, hemiI: 0.62,
    deep: 0x101a2a, shallow: 0x24344a, foam: 0x8796ab, cloud: 0x46506c, cloudShade: 0x191e2e, glow: 0x000000, lamps: 1,
  },
  dawn: {
    horizon: 0xd8b49c, top: 0x6f86a6, fogNear: 30, fogFar: 140,
    sun: 0xffc693, sunI: 1.0, hemiSky: 0xa9b3c6, hemiGround: 0x443b33, hemiI: 0.8,
    deep: 0x30434e, shallow: 0x5c6f72, foam: 0xd6c8ba, cloud: 0xf4cdb0, cloudShade: 0x7c7689, glow: 0x8a5a36, lamps: 0,
  },
  day: {
    horizon: 0xa9b8b2, top: 0x8c9ea6, fogNear: 45, fogFar: 165,
    sun: 0xfff1d6, sunI: 1.7, hemiSky: 0xdfe8ee, hemiGround: 0x5a5346, hemiI: 1.15,
    deep: 0x3b5559, shallow: 0x66807a, foam: 0xd9ddd4, cloud: 0xf1ece2, cloudShade: 0x9aa2a4, glow: 0x000000, lamps: 0,
  },
  dusk: {
    horizon: 0xc79a80, top: 0x4b5571, fogNear: 30, fogFar: 140,
    sun: 0xffa15c, sunI: 0.95, hemiSky: 0x8e8fae, hemiGround: 0x3b3230, hemiI: 0.7,
    deep: 0x2b3746, shallow: 0x4f5a66, foam: 0xc9b9ae, cloud: 0xf3bf96, cloudShade: 0x6d5d70, glow: 0x9a5a2a, lamps: 1,
  },
};
// The day's look hour by hour: at each hour listed the light is exactly that look, and between two it blends.
const DAY = [[0, 'night'], [4.6, 'night'], [5.9, 'dawn'], [7.6, 'day'], [17.2, 'day'], [18.8, 'dusk'], [20.3, 'night'], [24, 'night']];
/** Sunrise and sunset, and when lamps and windows are lit. */
export const SUN = { rise: 5.4, set: 19.5, lampsOn: 18.2, lampsOff: 6.3 };
const COLOURS = ['horizon', 'top', 'sun', 'hemiSky', 'hemiGround', 'deep', 'shallow', 'foam', 'cloud', 'cloudShade', 'glow'];
const NUMBERS = ['fogNear', 'fogFar', 'sunI', 'hemiI'];

// The sun's path: up over the land (east and a little north), high to the south-east at noon as the day look was
// set, and down low over the sea to the west, where the dusk look had it. The moon stands in one place all night.
const NOON = new THREE.Vector3(30, 60, 20).normalize();
const RISE = new THREE.Vector3(0.5, 0, -0.85); RISE.addScaledVector(NOON, -RISE.dot(NOON)).normalize();
const MOON = new THREE.Vector3(-22, 52, -30).normalize();
const _a = new THREE.Color(), _b = new THREE.Color(), _d = new THREE.Vector3();
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

/** How much of full day it is, 0 (night) to 1: for things that only need "is it light out" (rooms' window light). */
export const dayness = (hour) => smooth(SUN.rise - 0.2, SUN.rise + 1.6, hour) * (1 - smooth(SUN.set - 1.6, SUN.set + 0.4, hour));
/** True when lanterns and windows are lit. */
export const lampsLit = (hour) => hour >= SUN.lampsOn || hour < SUN.lampsOff;

/**
 * The light at `hour` (0 .. 24): the same fields as a TIMES entry, colours as numbers, plus sunDir [x, y, z] (where
 * the sun, or at night the moon, stands: the one light that casts shadows) and night (0 day .. 1 full night).
 */
export function lightAt(hour, out = {}) {
  hour = ((hour % 24) + 24) % 24;
  let i = 0; while (i < DAY.length - 2 && hour >= DAY[i + 1][0]) i++;
  const [h0, n0] = DAY[i], [h1, n1] = DAY[i + 1], A = TIMES[n0], B = TIMES[n1], t = n0 === n1 ? 0 : smooth(h0, h1, hour);
  for (const k of COLOURS) out[k] = _a.setHex(A[k]).lerp(_b.setHex(B[k]), t).getHex();
  for (const k of NUMBERS) out[k] = A[k] + (B[k] - A[k]) * t;
  out.lamps = lampsLit(hour) ? 1 : 0;
  const up = hour > SUN.rise && hour < SUN.set;
  if (up) {
    const u = (hour - SUN.rise) / (SUN.set - SUN.rise);
    _d.copy(RISE).multiplyScalar(Math.cos(u * Math.PI)).addScaledVector(NOON, Math.sin(u * Math.PI));
    out.sunI *= smooth(0, 0.07, _d.y);                         // the sun's light fades out as it touches the horizon
  } else {
    // Moonlight comes up over half an hour once the sun is gone, and goes before it returns.
    const since = hour >= SUN.set ? hour - SUN.set : hour + 24 - SUN.set, before = hour < SUN.rise ? SUN.rise - hour : SUN.rise + 24 - hour;
    _d.copy(MOON);
    out.sun = TIMES.night.sun; out.sunI = TIMES.night.sunI * smooth(0, 0.6, since) * smooth(0, 0.6, before);
  }
  (out.sunDir ||= [0, 0, 0])[0] = _d.x * 70; out.sunDir[1] = Math.max(4, _d.y * 70); out.sunDir[2] = _d.z * 70;
  out.night = 1 - dayness(hour);
  return out;
}

let lit = null;
/** How much of the town still has a light in its windows at an hour: they go out toward midnight, and come on again before it is light. */
export const lateWindows = (hour) => (hour > 12 ? 1 - smooth(22.4, 24.2, hour) : hour < 0.2 ? 1 - smooth(22.4, 24.2, hour + 24) : smooth(4.8, 5.6, hour));
/** Lit lantern panes and windows: warm when lamps are lit, nothing by day (shared materials, so every one of them). */
/** rooms: how much light there is behind the windows, 0 (everybody has gone to bed) to 1: src/dark.js. */
export function lightLamps(on, rooms = 1) {
  const key = on ? 1 + Math.round(rooms * 8) : 0; if (lit === key) return;
  lit = key;
  M.paneGlass().emissive.setHex(on ? 0xffb45e : 0x000000); M.paneGlass().emissiveIntensity = 2.2;     // brighter than a lit wall, so it reads as the light's source
  const w = M.window4(); w.emissive.setHex(on ? 0x8f6229 : 0x000000); if (on && rooms < 1) w.emissive.lerp(_a.setHex(0x141b2a), 1 - rooms); if (!w.emissiveMap) { w.emissiveMap = w.map; w.needsUpdate = true; }      // (the picture always on it, over black by day: to put it on at dusk was to make its program again, D-144)
  M.lampGlass().color.setHex(on ? 0xffd08a : 0xeedcae);
}

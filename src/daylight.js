// Light for the time of day: sky, fog, sun, the light from the sky and ground, the sea and the clouds. Phase 0 has
// two times to check the town by: day (the normal look) and dusk (the dusk test: low warm sun over the sea, lanterns
// and windows lit). A real clock comes later; L switches between them in the test scene.
import { M } from './models/materials.js';

export const TIMES = {
  day: {
    horizon: 0xa9b8b2, top: 0x8c9ea6, fogNear: 45, fogFar: 165,
    sun: 0xfff1d6, sunI: 1.7, sunDir: [30, 60, 20], hemiSky: 0xdfe8ee, hemiGround: 0x5a5346, hemiI: 1.15,
    deep: 0x3b5559, shallow: 0x66807a, foam: 0xd9ddd4, cloud: 0xf1ece2, cloudShade: 0x9aa2a4, glow: 0x000000, lamps: 0,
  },
  dusk: {
    horizon: 0xc79a80, top: 0x4b5571, fogNear: 30, fogFar: 140,
    sun: 0xffa15c, sunI: 0.95, sunDir: [-25, 9, 60], hemiSky: 0x8e8fae, hemiGround: 0x3b3230, hemiI: 0.7,
    deep: 0x2b3746, shallow: 0x4f5a66, foam: 0xc9b9ae, cloud: 0xf3bf96, cloudShade: 0x6d5d70, glow: 0x9a5a2a, lamps: 1,
  },
};

/** Lit lantern panes and windows: warm at dusk, nothing by day (shared materials, so every lantern and window). */
export function lightLamps(on) {
  M.paneGlass().emissive.setHex(on ? 0xffa64d : 0x000000);
  const w = M.window4(); w.emissive.setHex(on ? 0x5a3a18 : 0x000000); w.emissiveMap = on ? w.map : null; w.needsUpdate = true;
  M.lampGlass().color.setHex(on ? 0xffd08a : 0xeedcae);
}

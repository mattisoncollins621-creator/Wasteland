// Tunables for the phase 0 test scene. The defaults are the "Chromebook default settings".
export const SAVE_VERSION = 1;
export const SAVE_KEY = 'wasteland.testscene.save';

export const DEFAULT_SETTINGS = {
  characters: 50,       // animated characters in the town
  resolution: 1,        // render scale (1 = one render pixel per CSS pixel)
  shadows: false,       // real shadow map (off = cheap blob shadows only)
  animLod: true,        // distant and off-screen characters animate less often
  detail: 'high',       // ground and water: high = blended ground with small details, rippling water with foam
  fps: 30,              // frame-rate cap: 30 = a steady 30 (every other 60 Hz refresh, D-048), 0 = as fast as it can
};

export const PLAYER = { radius: 0.3, halfHeight: 0.5, eye: 0.65, walk: 3.2, run: 5.6, jump: 4.6 };
export const NPC = { radius: 0.3, height: 1.75, walkSpeed: 1.25 };
export const LIMITS = { thrownCrates: 30 };

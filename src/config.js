// Tunables for the phase 0 test scene. The defaults are the "Chromebook default settings".
// The version every save carries. Until phase 6 begins a save of an older version is not played (D-132: src/save.js):
// raise this whenever what is saved changes, or an old save would be taken for a new one. 8: phase 4, build B (D-141).
export const SAVE_VERSION = 11;
/** A test link: `?pier` on the end of the address puts one of every weapon, gun and piece of armor back on the pier, free to take, as they were until things were sold (D-155; Matt's card, Dec 29). */
export const PIER_STOCKED = typeof location !== 'undefined' && new URLSearchParams(location.search).has('pier');

export const DEFAULT_SETTINGS = {
  characters: 50,       // animated characters in the town
  resolution: 0.75,     // render scale (1 = one render pixel per CSS pixel); 75% on the Chromebook (Matt, Dec 16, D-050)
  shadows: false,       // real shadow map (off = cheap blob shadows only)
  animLod: true,        // distant and off-screen characters animate less often
  arms: 'busy',         // your own arms: in view only when busy, or 'always' (src/body.js)
  sound: true,          // the sounds of a fight and the ambience (src/sound.js); footsteps, doors, voices and music are still to come
  rumble: true,         // a controller's vibration when blows land (src/gamepad.js)
  gore: true,           // blood, and limbs a killing round can take off (src/gore.js)
  fireTable: false,     // (no longer read: the fire-damage table is on in the code since D-113; kept so old settings load as they are)
  bob: true,            // the view sinks and sways a little with your steps, and dips when you land (src/player.js BOB)
  detail: 'high',       // ground and water: high = blended ground with small details, rippling water with foam
  fps: 30,              // frame-rate cap: 30 = a steady 30 (every other 60 Hz refresh, D-048), 0 = as fast as it can
  full: false,          // full screen (src/fullscreen.js, D-124): wanted or not; the browser grants it at a click or a key
  filter: true,         // the colour filter, Goodhaven grade (src/grade.js, D-058): a look, not a cost, so presets leave it
};

/** One-click graphics choices in the menu (D-050). Each sets the settings it lists; changing one of them by hand
 *  shows "Custom". Matt: "the option to raise the graphics depending on what type of computer I was using". */
export const GRAPHICS_PRESETS = {
  chromebook: { label: 'Chromebook', resolution: 0.75, shadows: false, fps: 30, detail: 'high' },
  stronger: { label: 'Stronger computer', resolution: 1, shadows: true, fps: 0, detail: 'high' },
};

// The player's solid shape is a capsule 1.8 m tall (it was 1.6 m with the eyes at 1.45 m, from phase 0, before the
// player had a body: D-066). eye: the eyes above the capsule's middle for a 1.80 m body (1.665 m above the ground);
// the height chosen in the character creator moves it (player.js setLook).
// jump, gravity: a jump leaves the ground at 5.6 m/s and falls at 18 m/s²: as high as before (0.87 m), but up and
// down in 0.62 s instead of 0.77 (it was 4.6 and 12: floaty. D-083).
export const PLAYER = { radius: 0.3, halfHeight: 0.6, eye: 0.765, eyeShare: 0.925, walk: 3.2, run: 5.6, jump: 5.6, gravity: 18 };
export const NPC = { radius: 0.3, height: 1.75, walkSpeed: 1.25 };
// days: game days after which a broken thing that belonged to a place (a plate, a lantern) has been replaced, as
// if by its owner, the next time you come into the place (Matt's first guess, Dec 19, his to tune: D-095).
export const REPLACED = { days: 3 };
// loose: the most loose things (crates, tableware, things put down) one place may hold: Matt, Dec 17 (D-068).
export const LIMITS = { thrownCrates: 30, loose: 100 };

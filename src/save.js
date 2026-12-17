// Versioned save stored in the browser. The real game moves to IndexedDB plus file export;
// the test scene only has to prove a save survives closing the browser.
import { SAVE_KEY, SAVE_VERSION, DEFAULT_SETTINGS } from './config.js';

function blank() {
  return {
    v: SAVE_VERSION, launches: 0, playSeconds: 0, savedAt: null,
    area: 'town', player: null, bodies: {}, settings: { ...DEFAULT_SETTINGS }, lastBench: null,
    look: null,     // the player's look (assets.js lookFor/validLook); null until the character creator sets one
    character: null, // the player's character sheet (src/character.js); null until the first save
    clock: null,     // the time of day and the day count (src/clock.js); null until the first save
    job: null,       // the crate job: the day it counts, crates done, pay owed, whether it is on (src/job.js)
  };
}

// Each future version adds one step here so old saves are converted, never thrown away.
function migrate(s) {
  if (!s.v) s.v = 1;
  s.settings = { ...DEFAULT_SETTINGS, ...(s.settings || {}) };
  s.bodies = s.bodies || {};
  if (!('look' in s)) s.look = null;
  if (!('character' in s)) s.character = null;
  if (!('clock' in s)) s.clock = null;
  if (!('job' in s)) s.job = null;
  return s;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return { save: blank(), found: false };
    return { save: migrate(JSON.parse(raw)), found: true };
  } catch (e) {
    console.warn('Save could not be read', e);
    return { save: blank(), found: false, error: String(e) };
  }
}

export function writeSave(save) {
  save.savedAt = Date.now();
  try {
    localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    return true;
  } catch (e) {
    console.warn('Save failed', e);
    return false;
  }
}

export function clearSave() { localStorage.removeItem(SAVE_KEY); }

export function ago(ms) {
  if (!ms) return 'never';
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
}

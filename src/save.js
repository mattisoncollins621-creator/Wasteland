// Saves (phase 1 step 7, D-095; the choices are Matt's, Dec 19, in the plan under "Step 7: save and load").
//
// What is kept, in this browser's own storage (localStorage: a save is a few thousand characters):
//  - any number of saves the player makes and names ('manual'),
//  - one quicksave ('quick'), written over each time,
//  - the last three autosaves ('auto'), in rotation: at doors, on sleeping, and when the tab is hidden or closed.
// Each save is one piece of text under its own key, with a line about it in an index (its name, whose game it is,
// where and when in the game, when it was made), so the list can be shown without reading every save.
// Every save carries a version. Until phase 6 begins (Matt's card, Dec 24, D-132) a save of an older version is not
// played and not converted: it stays in the list, marked, until it is deleted, and a new game is started. From phase 6
// on every version has its step in `migrate` again. The device's own things are not in a save, and are always kept.
// Any save can be written out as a file and read back in: that is how one moves to another browser or computer,
// since a browser's storage belongs to that browser on that device alone.
// What belongs to the device and not to a game is kept apart (`device`): the graphics and sound settings, the
// count of visits, and the last benchmark. Loading a save changes none of it.
import { SAVE_VERSION, DEFAULT_SETTINGS } from './config.js';
import { fullName } from './character.js';

/**
 * autos      autosaves kept
 * calm       seconds after anyone has stopped attacking or hunting you before the game can be saved again
 * hideAgain  seconds within which a second autosave made on leaving the tab is written over the first, so that
 *            flicking between tabs does not push the autosaves made at doors out of the rotation
 * dead       seconds the screen says you died before the last save is loaded
 */
export const SAVES = { autos: 3, calm: 5, hideAgain: 120, dead: 2.5 };

const OLD_KEY = 'wasteland.testscene.save';
const INDEX_KEY = 'wasteland.saves', DEVICE_KEY = 'wasteland.device', BOOT_KEY = 'wasteland.boot';
const blobKey = (id) => 'wasteland.save.' + id;
const DEVICE_FIELDS = ['settings', 'launches', 'lastBench'];

/** A game not yet begun. */
export function blank() {
  return {
    v: SAVE_VERSION, playSeconds: 0,
    area: 'town', player: null, bodies: {},
    look: null,      // the player's look (assets.js lookFor/validLook); null until the character creator sets one
    character: null, // the player's character sheet (src/character.js); null until the first save
    clock: null,     // the time of day and the day count (src/clock.js); null until the first save
    job: null,       // the crate job: the day it counts, crates done, pay owed, whether it is on (src/job.js)
    memory: null,    // what people remember, standing, the favors, who is dead, the drifter (src/witness.js)
    gun: null,       // your guns: { kind: which was out last, in: how many rounds are in each } (D-142; before it, { loaded }: the revolver's)
    spears: null,    // where the spears stuck in things in this place are: they lie there when it is loaded (src/spears.js)
    hands: null,     // what you fight with: { wield: what F raises (null, your fists), wheel: what is on the weapon wheel, wear: what each has worn since its last mark } (D-133, D-141)
  };
}

/** Whether a save (or what the list says of one) is from an earlier build, and so is not played in this one (D-132). */
export const tooOld = (m) => (m?.v || 1) < SAVE_VERSION;
/** What the game says of such a save. */
export const OLD_SAVE = 'That save is from an earlier build and can\u2019t be played in this one.';

/** A save of this version, with whatever a new game has that it lacks. (From phase 6: one step here for each version
 *  since, beginning with that build's: D-132.) */
export function migrate(s) {
  const b = blank();
  for (const k of Object.keys(b)) if (!(k in s)) s[k] = b[k];
  s.bodies = s.bodies || {};
  return s;
}

const read = (key) => { try { const raw = localStorage.getItem(key); return raw ? JSON.parse(raw) : null; } catch (e) { console.warn('Could not read ' + key, e); return null; } };
/** Write, and say whether it went in: 'full' when the browser has no room left for it. */
const write = (key, value) => {
  try { localStorage.setItem(key, typeof value === 'string' ? value : JSON.stringify(value)); return null; }
  catch (e) { console.warn('Could not write ' + key, e); return /quota|exceed|full/i.test(String(e?.name) + String(e?.message)) ? 'full' : 'refused'; }
};

// ---- the device's own: settings, visits, the last benchmark ----
/** The device's settings and counts. The first time, they are taken from the old save if there is one. */
export function loadDevice() {
  const d = read(DEVICE_KEY), old = d ? null : read(OLD_KEY);
  return {
    v: 1,
    settings: { ...DEFAULT_SETTINGS, ...(d?.settings || old?.settings || {}) },
    launches: d?.launches ?? old?.launches ?? 0,
    lastBench: d?.lastBench ?? old?.lastBench ?? null,
    last: d?.last ?? null,              // the save last written or loaded here: the game being played (see main.js)
  };
}
export function writeDevice(device) { return !write(DEVICE_KEY, { v: 1, settings: device.settings, launches: device.launches, lastBench: device.lastBench, last: device.last ?? null }); }

// ---- the saves ----
const index = () => { const list = read(INDEX_KEY); return Array.isArray(list) ? list.filter((m) => m && m.id) : []; };
/** What the list says of a save: taken from the save itself, so it cannot disagree with it. */
function metaOf(id, kind, name, data, reason, at = Date.now()) {
  return { id, kind, name, at, v: data.v, reason: reason || null, who: fullName(data.character?.name), place: data.area || 'town',
    day: data.clock?.day ?? 1, minutes: Math.round(data.clock?.minutes ?? 480), played: Math.round(data.playSeconds || 0) };
}
/** Every save there is, newest first. */
export function listSaves() { return index().sort((a, b) => b.at - a.at); }
/** One save: { meta, data }, or null if it is not there, cannot be read, or is from an earlier build (`tooOld`). */
export function readSave(id) {
  const meta = index().find((m) => m.id === id), raw = meta && !tooOld(meta) ? read(blobKey(id)) : null;
  if (!raw || typeof raw !== 'object' || tooOld(raw)) return null;
  try { return { meta, data: migrate(raw) }; } catch (e) { console.warn('Could not read save ' + id, e); return null; }
}
/** How many saves from an earlier build this browser holds: in the list, or the single save of the first builds. */
export function oldSaves() { return index().filter(tooOld).length || (localStorage.getItem(INDEX_KEY) == null && read(OLD_KEY) ? 1 : 0); }
/** The newest save that can be read, or null. */
export function newestSave() { for (const m of listSaves()) { const s = readSave(m.id); if (s) return s; } return null; }

/**
 * Keep `data` (a game, as `blank` lays one out) as a save of `kind`. A 'manual' save is new unless `id` names one
 * to write over; 'quick' is always the one quicksave; 'auto' takes the place of the oldest autosave.
 * Returns { ok, meta } or { ok: false, why: 'full' | 'refused' }.
 */
export function storeSave(kind, data, { name = null, id = null, reason = null } = {}) {
  const list = index(), now = Date.now();
  if (kind === 'quick') id = 'quick';
  else if (kind === 'auto') {
    const autos = list.filter((m) => m.kind === 'auto').sort((a, b) => b.at - a.at);
    if (reason === 'on leaving' && autos[0]?.reason === 'on leaving' && now - autos[0].at < SAVES.hideAgain * 1000) id = autos[0].id;
    else { const free = Array.from({ length: SAVES.autos }, (_, i) => 'auto-' + (i + 1)).find((x) => !autos.some((m) => m.id === x)); id = free || autos[autos.length - 1].id; }
  } else if (!id || !list.some((m) => m.id === id && m.kind === 'manual')) id = 'm' + now.toString(36) + Math.floor(Math.random() * 1296).toString(36);
  const was = list.find((m) => m.id === id);
  name = (name ?? was?.name ?? (kind === 'quick' ? 'Quicksave' : kind === 'auto' ? 'Autosave' : 'Save')).toString().trim().slice(0, 60) || 'Save';
  const meta = metaOf(id, kind, name, data, reason, now);
  const why = write(blobKey(id), data) || write(INDEX_KEY, [...list.filter((m) => m.id !== id), meta]);
  if (why) { if (!was) { try { localStorage.removeItem(blobKey(id)); } catch { /* nothing to undo */ } } return { ok: false, why }; }
  return { ok: true, meta };
}
export function deleteSave(id) {
  const list = index(); if (!list.some((m) => m.id === id)) return false;
  try { localStorage.removeItem(blobKey(id)); } catch { /* it is out of the list all the same */ }
  return !write(INDEX_KEY, list.filter((m) => m.id !== id));
}
export function renameSave(id, name) {
  const list = index(), m = list.find((x) => x.id === id); name = String(name || '').trim().slice(0, 60);
  if (!m || !name) return false;
  m.name = name; return !write(INDEX_KEY, list);
}

// ---- out to a file, and back ----
/** A save as the text of a file: { file, text }, or null. */
export function exportSave(id) {
  const s = readSave(id); if (!s) return null;
  const slug = (s.meta.name || 'save').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'save';
  return { file: `wasteland-${slug}.json`, text: JSON.stringify({ wasteland: 'save', v: s.data.v, name: s.meta.name, kind: s.meta.kind, made: s.meta.at, exported: Date.now(), data: s.data }) };
}
/** The text of a file read back in as a new named save. It takes a file this game wrote out, or the bare text of
 *  one of its saves. Returns { ok, meta } or { ok: false, why }. */
export function importSave(text, fileName = '') {
  let o; try { o = JSON.parse(text); } catch { return { ok: false, why: 'That file is not a Wasteland save: it could not be read.' }; }
  const data = o && o.wasteland === 'save' ? o.data : o;
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.area !== 'string' || !(data.character || data.player || data.look)) return { ok: false, why: 'That file is not a Wasteland save.' };
  if ((data.v || 1) > SAVE_VERSION) return { ok: false, why: 'That save was made by a newer build of the game than this one.' };
  if (tooOld(data)) return { ok: false, why: OLD_SAVE };
  let made; try { made = migrate(JSON.parse(JSON.stringify(data))); } catch { return { ok: false, why: 'That save could not be read.' }; }
  const name = (o.wasteland === 'save' && o.name) || fileName.replace(/\.[a-z]+$/i, '') || 'Imported save';
  const r = storeSave('manual', made, { name: `${name} (imported)`, reason: 'imported' });
  return r.ok ? r : { ok: false, why: r.why === 'full' ? 'The browser has no room left for saves. Delete or export some first.' : 'The browser would not keep it.' };
}

// ---- which save a page starts from ----
/** Before a reload: start from this save ('new': a new game). Kept for this tab only. */
export function setBoot(id) { try { if (id) sessionStorage.setItem(BOOT_KEY, id); else sessionStorage.removeItem(BOOT_KEY); } catch { /* the newest save is used */ } }
/** At the start of a page: what `setBoot` left, once. */
export function takeBoot() { try { const id = sessionStorage.getItem(BOOT_KEY); sessionStorage.removeItem(BOOT_KEY); return id; } catch { return null; } }

// ---- will the browser keep them? ----
/** Ask the browser to keep this site's storage when the disk runs low. true: it will; false: it has not promised
 *  (it may clear the saves, as Chrome can on a full disk); null: this browser cannot be asked. */
export async function keepSaves() {
  try {
    if (!navigator.storage?.persist) return null;
    return (await navigator.storage.persisted?.()) || await navigator.storage.persist();
  } catch { return null; }
}
/** How much of the browser's room the saves take: { used, saves } in thousands of characters. */
export function roomUsed() {
  let used = 0; const list = index();
  for (const m of list) used += (localStorage.getItem(blobKey(m.id)) || '').length;
  return { used: Math.round(used / 100) / 10, saves: list.length };
}

export function ago(ms) {
  if (!ms) return 'never';
  const s = Math.max(0, Math.round((Date.now() - ms) / 1000));
  if (s < 60) return `${s} s ago`;
  if (s < 3600) return `${Math.round(s / 60)} min ago`;
  if (s < 86400) return `${Math.round(s / 3600)} h ago`;
  return `${Math.round(s / 86400)} days ago`;
}

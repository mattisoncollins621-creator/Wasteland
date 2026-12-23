// Saves (phase 1 step 7, D-095; the choices are Matt's, Dec 19, in the plan under "Step 7: save and load").
//
// What is kept, in this browser's own storage (localStorage: a save is a few thousand characters):
//  - any number of saves the player makes and names ('manual'),
//  - one quicksave ('quick'), written over each time,
//  - the last three autosaves ('auto'), in rotation: at doors, on sleeping, and when the tab is hidden or closed.
// Each save is one piece of text under its own key, with a line about it in an index (its name, whose game it is,
// where and when in the game, when it was made), so the list can be shown without reading every save.
// Every save carries a version and is converted when it is read (`migrate`), never thrown away. The one save of the
// builds before step 7 is copied into a named save the first time this build starts, and left where it was.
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
    gun: null,       // rounds in the revolver
  };
}

/** A save of any version, made into one of this version. Each new version adds one step here. */
export function migrate(s) {
  if (!s.v) s.v = 1;
  // 1 -> 2 (step 7): the settings, the count of visits and the last benchmark were in the save. They are the
  // device's now, and are taken out (`loadDevice` has already copied them from the old save, the first time).
  if (s.v < 2) { for (const k of DEVICE_FIELDS) delete s[k]; delete s.savedAt; s.v = 2; }
  // 3 (step 8, D-096): conversations, the handbook's sheets and the pamphlets quest keep their state in the
  // memories (memory.pq, memory.quests, memory.met, memory.likes). An older save has none of it, and none is needed:
  // each part starts from nothing, and a favor or a shift that was under way has its sheet opened when the game runs.
  if (s.v < 3) s.v = 3;
  // 4 (phase 4, build 1, D-119): bodies stay, so the memories say who lies where (memory.lying, memory.creatures),
  // what has been taken from whom (memory.pockets) and who lies knocked out (memory.out). An older save has nobody
  // lying anywhere, as it was then: whoever was dead is still dead, and is not put back as a body.
  // A line of the pack may now carry marks ("bottle|s=goodhaven": stolen); an older pack's lines are kinds with no
  // marks, which is what they still mean, so they are kept as they are.
  if (s.v < 4) { if (s.memory) { s.memory.lying = s.memory.lying || {}; s.memory.creatures = s.memory.creatures || {}; s.memory.pockets = s.memory.pockets || {}; s.memory.out = s.memory.out || []; } s.v = 4; }
  // 5 (phase 4, build 2, D-125): which lines have been heard and when (memory.said), whose own line has been said
  // (memory.own), who has been in the harbor how often (memory.wet); somebody lying in the water has how long they have
  // left; a crate that has counted for Junie says so. An older save has heard nothing and nobody has been in.
  if (s.v < 5) { if (s.memory) { s.memory.said = s.memory.said || {}; s.memory.own = s.memory.own || []; s.memory.wet = s.memory.wet || {}; } s.v = 5; }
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
/** One save, converted to this version: { meta, data }, or null if it is not there or cannot be read. */
export function readSave(id) {
  const meta = index().find((m) => m.id === id), raw = meta ? read(blobKey(id)) : null;
  if (!raw || typeof raw !== 'object') return null;
  try { return { meta, data: migrate(raw) }; } catch (e) { console.warn('Could not convert save ' + id, e); return null; }
}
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
 *  one of its saves (the old single save included). Returns { ok, meta } or { ok: false, why }. */
export function importSave(text, fileName = '') {
  let o; try { o = JSON.parse(text); } catch { return { ok: false, why: 'That file is not a Wasteland save: it could not be read.' }; }
  const data = o && o.wasteland === 'save' ? o.data : o;
  if (!data || typeof data !== 'object' || Array.isArray(data) || typeof data.area !== 'string' || !(data.character || data.player || data.look)) return { ok: false, why: 'That file is not a Wasteland save.' };
  if ((data.v || 1) > SAVE_VERSION) return { ok: false, why: 'That save was made by a newer build of the game than this one.' };
  let made; try { made = migrate(JSON.parse(JSON.stringify(data))); } catch { return { ok: false, why: 'That save could not be converted.' }; }
  const name = (o.wasteland === 'save' && o.name) || fileName.replace(/\.[a-z]+$/i, '') || 'Imported save';
  const r = storeSave('manual', made, { name: `${name} (imported)`, reason: 'imported' });
  return r.ok ? r : { ok: false, why: r.why === 'full' ? 'The browser has no room left for saves. Delete or export some first.' : 'The browser would not keep it.' };
}

/** The first start of a build with named saves: the old single save, if there is one, becomes a named save. The
 *  old one is left where it was. Returns what the list says of the new save, or null if there was nothing to do. */
export function convertOld() {
  if (localStorage.getItem(INDEX_KEY) != null) return null;
  const old = read(OLD_KEY);
  if (!old || typeof old !== 'object') { write(INDEX_KEY, []); return null; }
  const at = old.savedAt || Date.now(), data = migrate(JSON.parse(JSON.stringify(old)));
  const r = storeSave('manual', data, { name: 'Your game before named saves', reason: 'converted' });
  if (r.ok) { const list = index(), m = list.find((x) => x.id === r.meta.id); if (m) { m.at = at; write(INDEX_KEY, list); r.meta.at = at; } }
  return r.ok ? r.meta : null;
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

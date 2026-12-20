// The places of Goodhaven, as the player comes to know them (phase 1 step 8, build 2, D-097).
//
// The handbook's visitor map prints each place with the name the company gave it. What people call it now is
// written under that in the player's own hand, as soon as the player has been there or anyone has named the place to
// them (the Story tab, "The visitor map"). Being there for the first time is a slip: "Found: the place". The compass
// on the play screen shows the places not yet found.
//
// What is kept in the save: memory.places = { id: 1 (named to you) | 2 (you have been there) }.
// Where places are comes from the town's own layout (src/areas/town.js TOWN_PLACES); their names from
// src/data/handbook.json.
import BOOK from './data/handbook.json';

export const PLACES = { near: 45 };      // how far off an unfound place shows on the compass, in metres

/**
 * memory: the saved memories. layout: { id: { at: [x, z], r, rect, inside } }. doors: { area id: [x, y, z] } where
 * each building's door lets out onto the street. onFound(id, localName): a place has just been found.
 */
export function makePlaces({ memory, layout, doors, onFound = null }) {
  const S = () => (memory.places ??= {});
  const names = BOOK.map.places;
  const inRect = (r, x, z) => x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3];
  const api = {
    get state() { return S(); },
    ids: Object.keys(layout),
    company: (id) => names[id]?.company || id,
    local: (id) => names[id]?.local || id,
    /** Someone has named the place to you: its local name goes on the map. */
    name(id) { if (layout[id] && !S()[id]) { S()[id] = 1; return true; } return false; },
    /** You are there for the first time. */
    find(id, quiet = false) {
      if (!layout[id] || S()[id] === 2) return false;
      S()[id] = 2;
      if (!quiet) onFound?.(id, api.local(id));
      return true;
    },
    known: (id) => (S()[id] || 0) >= 1,
    found: (id) => S()[id] === 2,
    /** Which places the point is in (in town), or the place a building's inside belongs to. */
    at(areaId, x, z) {
      const out = [];
      for (const [id, p] of Object.entries(layout)) {
        if (areaId !== 'town') { if (p.inside === areaId) out.push(id); continue; }
        if (p.rect ? inRect(p.rect, x, z) : Math.hypot(x - p.at[0], z - p.at[1]) < (p.r || 5)) out.push(id);
      }
      return out;
    },
    /** A few times a second: has the player just come to a place for the first time? One slip at a time. */
    tick(areaId, x, z) {
      for (const id of api.at(areaId, x, z)) if (api.find(id)) return id;
      return null;
    },
    /** Where a point in the loaded place is on the town's map: itself in town, the building's door from inside. */
    onMap(areaId, x, z) {
      if (areaId === 'town') return [x, z];
      const d = doors[areaId]; return d ? [d[0], d[2]] : null;
    },
    /** Every place, for the map: { id, company, local, at, known, found }. */
    list() { return api.ids.map((id) => ({ id, company: api.company(id), local: api.local(id), at: layout[id].at, known: api.known(id), found: api.found(id) })); },
    /** Places not yet found, for the compass. */
    unfound() { return api.ids.filter((id) => !api.found(id)).map((id) => ({ id, at: layout[id].at })); },
  };
  return api;
}

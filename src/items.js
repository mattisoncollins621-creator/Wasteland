// What things are, for the pack (phase 1 step 3, D-063): a name, a weight in pounds, what kind of thing it is, and
// for gear which slot it goes in and what it gives. Loose things in the world are looked up by the start of their
// id (a "mug-3" is a mug). Crates are too big for a pack: they can only be carried in your hands.
// Weights are rough real ones (a full crate is about 30 lb).

export const ITEMS = {
  mug: { name: 'Tin mug', lb: 0.5, kind: 'junk' },
  bottle: { name: 'Bottle', lb: 1, kind: 'junk' },
  bowl: { name: 'Wooden bowl', lb: 0.5, kind: 'junk' },
  plate: { name: 'Enamel plate', lb: 0.6, kind: 'junk' },
  candle: { name: 'Candle', lb: 0.3, kind: 'junk' },
  jug: { name: 'Jug', lb: 2.5, kind: 'junk' },
  lantern: { name: 'Oil lantern', lb: 3, kind: 'tool' },
  crate: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true },
  thrown: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true },
  pamphlet: { name: 'Greater Good pamphlet', lb: 0.05, kind: 'note' },
  bandage: { name: 'Bandage', lb: 0.1, kind: 'aid', heals: 10, mendsLimbs: true },
  // Gear. Outfits are whole sets of clothes (some are armour); the rest go on top (people.js builds them).
  work_clothes: { name: 'Work clothes', lb: 4, kind: 'gear', slot: 'outfit', armour: 2 },
  dock_coat: { name: 'Dock coat', lb: 6, kind: 'gear', slot: 'outfit', armour: 4 },
  salvage_leathers: { name: 'Salvage leathers', lb: 15, kind: 'gear', slot: 'outfit', armour: 12 },
  flat_cap: { name: 'Flat cap', lb: 0.3, kind: 'gear', slot: 'head', armour: 0 },
  hard_hat: { name: 'Plant hard hat', lb: 1.5, kind: 'gear', slot: 'head', armour: 3 },
  glasses: { name: 'Glasses', lb: 0.1, kind: 'gear', slot: 'face', armour: 0 },
  dust_mask: { name: 'Dust mask', lb: 0.3, kind: 'gear', slot: 'face', armour: 0 },
  satchel: { name: 'Satchel', lb: 1, kind: 'gear', slot: 'pack', carry: 15 },
  rucksack: { name: 'Rucksack', lb: 3, kind: 'gear', slot: 'pack', carry: 40 },
};

export const SLOTS = ['outfit', 'head', 'face', 'pack'];

/** What a loose thing's id names: "mug-3" → mug, "crate-12" → crate, "thrown-2" → thrown. */
export const kindOf = (id) => String(id).replace(/[-_]\d+$/, '').replace(/-.*$/, '');
export const item = (kind) => ITEMS[kind] || { name: kind, lb: 1, kind: 'junk' };

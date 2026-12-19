// What things are, for the pack (phase 1 step 3, D-063): a name, a weight in pounds, what kind of thing it is, and
// for gear which slot it goes in and what it gives. Loose things in the world are looked up by the start of their
// id (a "mug-3" is a mug). Crates are too big for a pack: they can only be carried in your hands.
// Weights are rough real ones (a full crate is about 30 lb).
// hold: it can be taken out of the pack into your hand (and thrown): D-091.

export const ITEMS = {
  mug: { name: 'Stoneware mug', lb: 0.8, kind: 'junk', hold: true },
  bottle: { name: 'Bottle', lb: 1, kind: 'junk', hold: true },
  bowl: { name: 'Wooden bowl', lb: 0.5, kind: 'junk', hold: true },
  plate: { name: 'Plate', lb: 0.9, kind: 'junk', hold: true },
  candle: { name: 'Candle', lb: 0.3, kind: 'junk', hold: true },
  jug: { name: 'Jug', lb: 2.5, kind: 'junk', hold: true },
  lantern: { name: 'Oil lantern', lb: 3, kind: 'tool', hold: true },
  crate: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true },
  thrown: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true },
  // What a killing round can take off someone (src/gore.js): carried in the hands, never packed.
  head: { name: 'Head', lb: 10, kind: 'junk', handsOnly: true },
  arm: { name: 'Arm', lb: 4, kind: 'junk', handsOnly: true },
  leg: { name: 'Leg', lb: 9, kind: 'junk', handsOnly: true },
  pamphlet: { name: 'Greater Good pamphlet', lb: 0.05, kind: 'note', reads: 'pamphlet' },
  // Faye's box of them (step 8, D-096): hers, so taking it is theft; it can be carried, dropped, sunk or burned.
  pamphlet_box: { name: 'Pamphlet box', lb: 6, kind: 'junk', hold: true },
  // The Cult's banner from the square, once you have pulled it down for Odessa (step 6, D-092).
  cult_banner: { name: 'Cult banner', lb: 1.5, kind: 'junk' },
  // A gun and what it fires (step 5b, D-080). Having the revolver in your pack lets you draw it (2).
  revolver: { name: 'Revolver', lb: 2.4, kind: 'weapon' },
  rounds: { name: '.38 round', lb: 0.03, kind: 'ammo' },
  ammo_box: { name: 'Box of .38 rounds', lb: 0.4, kind: 'ammo', gives: ['rounds', 12] },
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

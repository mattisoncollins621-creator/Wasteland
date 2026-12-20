// What things are, for the pack (phase 1 step 3, D-063): a name, a weight in pounds, what kind of thing it is, and
// for gear which slot it goes in and what it gives. Loose things in the world are looked up by the start of their
// id (a "mug-3" is a mug). Crates are too big for a pack: they can only be carried in your hands.
// Weights are rough real ones (a full crate is about 30 lb).
// hold: it can be taken out of the pack into your hand (and thrown): D-091.
// worth: what it is worth in Betties (first guesses: nothing is bought or sold until phase 4); about: what the pack's
// page says of it, in plain words (the build chat's own, for the Story chat to better): step 8 build 2, D-097.

export const ITEMS = {
  mug: { name: 'Stoneware mug', lb: 0.8, kind: 'junk', hold: true, worth: 1, about: 'A heavy stoneware mug. Thrown, it breaks, and the noise turns heads.' },
  bottle: { name: 'Bottle', lb: 1, kind: 'junk', hold: true, worth: 1, about: 'An empty glass bottle. Thrown, it shatters.' },
  bowl: { name: 'Wooden bowl', lb: 0.5, kind: 'junk', hold: true, worth: 1, about: 'A plain wooden bowl. It will not break.' },
  plate: { name: 'Plate', lb: 0.9, kind: 'junk', hold: true, worth: 1, about: 'A pottery plate. It flies flat and breaks where it lands.' },
  candle: { name: 'Candle', lb: 0.3, kind: 'junk', hold: true, worth: 1, about: 'A tallow candle.' },
  jug: { name: 'Jug', lb: 2.5, kind: 'junk', hold: true, worth: 2, about: 'A stoneware jug. Heavy enough to hurt when thrown.' },
  lantern: { name: 'Oil lantern', lb: 3, kind: 'tool', hold: true, worth: 8, about: 'An oil lantern. Thrown, it breaks and can start a fire.' },
  crate: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true, worth: 0, about: 'A full cargo crate. Too big for a pack: it is carried in both hands.' },
  thrown: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true, worth: 0, about: 'A full cargo crate. Too big for a pack: it is carried in both hands.' },
  // What a killing round can take off someone (src/gore.js): carried in the hands, never packed.
  head: { name: 'Head', lb: 10, kind: 'junk', handsOnly: true, worth: 0, about: 'Somebody’s head.' },
  arm: { name: 'Arm', lb: 4, kind: 'junk', handsOnly: true, worth: 0, about: 'Somebody’s arm.' },
  leg: { name: 'Leg', lb: 9, kind: 'junk', handsOnly: true, worth: 0, about: 'Somebody’s leg.' },
  pamphlet: { name: 'Greater Good pamphlet', lb: 0.05, kind: 'note', reads: 'pamphlet', worth: 0, about: 'One of Faye’s pamphlets from the table in the square. Read it to see what the Cult tells people.' },
  // Faye's box of them (step 8, D-096): hers, so taking it is theft; it can be carried, dropped, sunk or burned.
  pamphlet_box: { name: 'Pamphlet box', lb: 6, kind: 'junk', hold: true, worth: 0, about: 'Faye’s box, with her stack of pamphlets in it. It can be carried, given back, burned or sunk.' },
  // The Cult's banner from the square, once you have pulled it down for Odessa (step 6, D-092).
  cult_banner: { name: 'Cult banner', lb: 1.5, kind: 'junk', worth: 0, about: 'The Cult’s banner from the corner of the square.' },
  // A gun and what it fires (step 5b, D-080). Having the revolver in your pack lets you draw it (2).
  revolver: { name: 'Revolver', lb: 2.4, kind: 'weapon', worth: 120, about: 'A six-shot .38 revolver. Draw it with 2. Guns kill for good.' },
  rounds: { name: '.38 round', lb: 0.03, kind: 'ammo', worth: 1, about: 'A round for the revolver.' },
  ammo_box: { name: 'Box of .38 rounds', lb: 0.4, kind: 'ammo', gives: ['rounds', 12], worth: 12, about: 'A box of twelve .38 rounds. Taking it puts the rounds in your pack.' },
  bandage: { name: 'Bandage', lb: 0.1, kind: 'aid', heals: 10, mendsLimbs: true, worth: 4, about: 'A clean bandage. Using one gives back some health and helps a hurt limb. It does more with a higher Medicine skill.' },
  // Gear. Outfits are whole sets of clothes (some are armour); the rest go on top (people.js builds them).
  work_clothes: { name: 'Work clothes', lb: 4, kind: 'gear', slot: 'outfit', armour: 2, worth: 10, about: 'Plain work clothes. A little protection.' },
  dock_coat: { name: 'Dock coat', lb: 6, kind: 'gear', slot: 'outfit', armour: 4, worth: 25, about: 'A long coat the dock hands wear. Some protection.' },
  salvage_leathers: { name: 'Salvage leathers', lb: 15, kind: 'gear', slot: 'outfit', armour: 12, worth: 60, about: 'Thick leathers from the wreck crews. The most protection, and the heaviest.' },
  flat_cap: { name: 'Flat cap', lb: 0.3, kind: 'gear', slot: 'head', armour: 0, worth: 4, about: 'A flat cap. No protection.' },
  hard_hat: { name: 'Plant hard hat', lb: 1.5, kind: 'gear', slot: 'head', armour: 3, worth: 12, about: 'A hard hat from the plant. Some protection for the head.' },
  glasses: { name: 'Glasses', lb: 0.1, kind: 'gear', slot: 'face', armour: 0, worth: 8, about: 'A pair of glasses.' },
  dust_mask: { name: 'Dust mask', lb: 0.3, kind: 'gear', slot: 'face', armour: 0, worth: 5, about: 'A cloth mask against dust.' },
  satchel: { name: 'Satchel', lb: 1, kind: 'gear', slot: 'pack', carry: 15, worth: 15, about: 'A shoulder bag. Worn, it lets you carry 15 lb more.' },
  rucksack: { name: 'Rucksack', lb: 3, kind: 'gear', slot: 'pack', carry: 40, worth: 30, about: 'A big canvas pack. Worn, it lets you carry 40 lb more.' },
};

export const SLOTS = ['outfit', 'head', 'face', 'pack'];

/** What a loose thing's id names: "mug-3" → mug, "crate-12" → crate, "thrown-2" → thrown. */
export const kindOf = (id) => String(id).replace(/[-_]\d+$/, '').replace(/-.*$/, '');
export const item = (kind) => ITEMS[kind] || { name: kind, lb: 1, kind: 'junk', worth: 0, about: '' };

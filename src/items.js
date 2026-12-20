// What things are, for the pack (phase 1 step 3, D-063): a name, a weight in pounds, what kind of thing it is, and
// for gear which slot it goes in and what it gives. Loose things in the world are looked up by the start of their
// id (a "mug-3" is a mug). Crates are too big for a pack: they can only be carried in your hands.
// Weights are rough real ones (a full crate is about 30 lb).
// hold: it can be taken out of the pack into your hand (and thrown): D-091.
// worth: what it is worth in Betties (the build chat's first guesses: nothing is bought or sold until phase 4).
// about: what the pack's page says of it: the Story tab's words ("Step 8 build 2: stand-in words rewritten (final)",
// Dec 19), as written. D-097, D-098.

export const ITEMS = {
  mug: { name: 'Stoneware mug', lb: 0.8, kind: 'junk', hold: true, worth: 1, about: 'A heavy mug. It breaks if you throw it, and people hear it.' },
  bottle: { name: 'Bottle', lb: 1, kind: 'junk', hold: true, worth: 1, about: 'An empty glass bottle. It shatters if you throw it.' },
  bowl: { name: 'Wooden bowl', lb: 0.5, kind: 'junk', hold: true, worth: 1, about: 'A plain wooden bowl. It won’t break.' },
  plate: { name: 'Plate', lb: 0.9, kind: 'junk', hold: true, worth: 1, about: 'A pottery plate. It flies flat and breaks where it lands.' },
  candle: { name: 'Candle', lb: 0.3, kind: 'junk', hold: true, worth: 1, about: 'A tallow candle.' },
  jug: { name: 'Jug', lb: 2.5, kind: 'junk', hold: true, worth: 2, about: 'A stoneware jug. Heavy enough to hurt someone if you throw it.' },
  lantern: { name: 'Oil lantern', lb: 3, kind: 'tool', hold: true, worth: 8, about: 'An oil lantern. If you throw it, it breaks and can start a fire.' },
  crate: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true, worth: 0, about: 'A full cargo crate. Too big for your pack. Carry it in both hands.' },
  thrown: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true, worth: 0, about: 'A full cargo crate. Too big for your pack. Carry it in both hands.' },
  // What a killing round can take off someone (src/gore.js): carried in the hands, never packed.
  head: { name: 'Head', lb: 10, kind: 'junk', handsOnly: true, worth: 0, about: 'Somebody’s head. Carry it in your hands. People will have questions.' },
  arm: { name: 'Arm', lb: 4, kind: 'junk', handsOnly: true, worth: 0, about: 'Somebody’s arm. Carry it in your hands.' },
  leg: { name: 'Leg', lb: 9, kind: 'junk', handsOnly: true, worth: 0, about: 'Somebody’s leg. Carry it in your hands.' },
  pamphlet: { name: 'Greater Good pamphlet', lb: 0.05, kind: 'note', reads: 'pamphlet', worth: 0, about: 'One of Faye’s pamphlets. Read it to see what the Company people tell folks.' },
  // Faye's box of them (step 8, D-096): hers, so taking it is theft; it can be carried, dropped, sunk or burned.
  pamphlet_box: { name: 'Pamphlet box', lb: 6, kind: 'junk', hold: true, worth: 0, about: 'Faye’s box, with her stack of pamphlets inside. You can carry it, give it back, burn it or sink it.' },
  // The Cult's banner from the square, once you have pulled it down for Odessa (step 6, D-092).
  cult_banner: { name: 'Cult banner', lb: 1.5, kind: 'junk', worth: 0, about: 'The banner from the corner of the square. Odessa wants it.' },
  // A gun and what it fires (step 5b, D-080). Having the revolver in your pack lets you draw it (2).
  revolver: { name: 'Revolver', lb: 2.4, kind: 'weapon', worth: 120, about: 'A six-shot .38 revolver. Press 2 to draw it. Anyone you kill with a gun stays dead.' },
  rounds: { name: '.38 round', lb: 0.03, kind: 'ammo', worth: 1, about: 'One round for the revolver.' },
  ammo_box: { name: 'Box of .38 rounds', lb: 0.4, kind: 'ammo', gives: ['rounds', 12], worth: 12, about: 'Twelve rounds for the revolver. Taking the box puts the rounds in your pack.' },
  bandage: { name: 'Bandage', lb: 0.1, kind: 'aid', heals: 10, mendsLimbs: true, worth: 4, about: 'A clean bandage. Use it to get some health back and help a hurt arm or leg. It does more the better your Medicine.' },
  // Gear. Outfits are whole sets of clothes (some are armour); the rest go on top (people.js builds them).
  work_clothes: { name: 'Work clothes', lb: 4, kind: 'gear', slot: 'outfit', armour: 2, worth: 10, about: 'Plain work clothes. A little protection.' },
  dock_coat: { name: 'Dock coat', lb: 6, kind: 'gear', slot: 'outfit', armour: 4, worth: 25, about: 'The long coat the dock hands wear. Some protection.' },
  salvage_leathers: { name: 'Salvage leathers', lb: 15, kind: 'gear', slot: 'outfit', armour: 12, worth: 60, about: 'Thick leathers from the wreck crews. The most protection, and the most weight.' },
  flat_cap: { name: 'Flat cap', lb: 0.3, kind: 'gear', slot: 'head', armour: 0, worth: 4, about: 'A flat cap. No protection.' },
  hard_hat: { name: 'Plant hard hat', lb: 1.5, kind: 'gear', slot: 'head', armour: 3, worth: 12, about: 'A hard hat from the power plant. Some protection for your head.' },
  glasses: { name: 'Glasses', lb: 0.1, kind: 'gear', slot: 'face', armour: 0, worth: 8, about: 'A pair of glasses. No protection.' },
  dust_mask: { name: 'Dust mask', lb: 0.3, kind: 'gear', slot: 'face', armour: 0, worth: 5, about: 'A cloth mask that keeps out dust. No protection.' },
  satchel: { name: 'Satchel', lb: 1, kind: 'gear', slot: 'pack', carry: 15, worth: 15, about: 'A shoulder bag. Wear it to carry 15 lb more.' },
  rucksack: { name: 'Rucksack', lb: 3, kind: 'gear', slot: 'pack', carry: 40, worth: 30, about: 'A big canvas pack. Wear it to carry 40 lb more.' },
};

export const SLOTS = ['outfit', 'head', 'face', 'pack'];

/** What a loose thing's id names: "mug-3" → mug, "crate-12" → crate, "thrown-2" → thrown. */
export const kindOf = (id) => String(id).replace(/[-_]\d+$/, '').replace(/-.*$/, '');
export const item = (kind) => ITEMS[kind] || { name: kind, lb: 1, kind: 'junk', worth: 0, about: '' };

// What things are, for the pack (phase 1 step 3, D-063): a name, a weight in pounds, what kind of thing it is, and
// for gear which slot it goes in and what it gives. Loose things in the world are looked up by the start of their
// id (a "mug-3" is a mug). Crates are too big for a pack: they can only be carried in your hands.
// Weights are rough real ones (a full crate is about 30 lb).
// hold: it can be taken out of the pack into your hand (and thrown): D-091.
// worth: what it is worth in Betties (the build chat's first guesses: nothing is bought or sold until phase 4).
// about: what the pack's page says of it: the Story tab's words ("Step 8 build 2: stand-in words rewritten (final)",
// Dec 19), as written. D-097, D-098.
//
// Marks (phase 4, build 1, D-119): a thing in a pack can carry marks of its own, so the pack is no longer only a
// count of each kind. A pack's key is the kind alone ("bottle"), or the kind and its marks ("bottle|s=goodhaven"):
// things of one kind with the same marks are one line, counted. The marks:
//   s  stolen, and where from (the town's id): hard to sell there (build 6), evidence later (crime and law)
//   f  fresh: the game day it was caught or baked (food spoils in build 8; nothing sets or reads it yet)
//   d  dirty: 1 to 3 (clothes, build 8; nothing sets or reads it yet)
//   b  burnt: hundredths of what a lantern or a candle has in it, or of a can of lamp oil that has been poured, in fives (src/oil.js) (D-152)
//   h  fixed to last (src/wear.js, Built to Last: D-161); nothing is said of it
//   w  worn: hundredths of a weapon, or a piece of armor, worn away, in fives (src/wear.js), or of a torch burnt (src/torch.js) (D-141)
// `item(key)` answers for a key as for a kind.

import WORDS from './data/arms.words.json';
import GUN_WORDS from './data/guns.words.json';
import CLOTHES from './data/clothes.words.json';
import STEALTH_WORDS from './data/stealth.json';
import TRADE_WORDS from './data/trade.json';
import BACKGROUND_WORDS from './data/backgrounds.json';

export const ITEMS = {
  mug: { name: 'Stoneware mug', lb: 0.8, kind: 'junk', hold: true, worth: 1, about: 'A heavy mug. It breaks if you throw it, and people hear it.' },
  bottle: { name: 'Bottle', lb: 1, kind: 'junk', hold: true, worth: 1, about: 'An empty glass bottle. It shatters if you throw it.' },
  bowl: { name: 'Wooden bowl', lb: 0.5, kind: 'junk', hold: true, worth: 1, about: 'A plain wooden bowl. It won’t break.' },
  plate: { name: 'Plate', lb: 0.9, kind: 'junk', hold: true, worth: 1, about: 'A pottery plate. It flies flat and breaks where it lands.' },
  candle: { name: 'Candle', lb: 0.3, kind: 'junk', hold: true, worth: 1, about: 'A tallow candle.' },
  jug: { name: 'Jug', lb: 2.5, kind: 'junk', hold: true, worth: 2, about: 'A stoneware jug. Heavy enough to hurt someone if you throw it.' },
  // (What fills it: phase 4, build 5, D-152, src/oil.js. Its name and what is said of it are the Story chat's.)
  lamp_oil: { lb: 2.2, kind: 'tool', hold: true, worth: 6 },
  lantern: { name: 'Oil lantern', lb: 3, kind: 'tool', hold: true, worth: 8, about: 'An oil lantern. If you throw it, it breaks and can start a fire.' },
  crate: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true, worth: 0, about: 'A full cargo crate. Too big for your pack. Carry it in both hands.' },
  thrown: { name: 'Crate', lb: 30, kind: 'junk', handsOnly: true, worth: 0, about: 'A full cargo crate. Too big for your pack. Carry it in both hands.' },
  // What a killing round can take off someone (src/gore.js): carried in the hands, never packed.
  head: { name: 'Head', lb: 10, kind: 'junk', handsOnly: true, worth: 0, about: 'Somebody’s head. Carry it in your hands. People will have questions.' },
  doghead: { name: 'Dog’s head', lb: 7, kind: 'junk', handsOnly: true, worth: 0, about: '' },
  dogleg: { name: 'Dog’s leg', lb: 3, kind: 'junk', handsOnly: true, worth: 0, about: '' },
  arm: { name: 'Arm', lb: 4, kind: 'junk', handsOnly: true, worth: 0, about: 'Somebody’s arm. Carry it in your hands.' },
  leg: { name: 'Leg', lb: 9, kind: 'junk', handsOnly: true, worth: 0, about: 'Somebody’s leg. Carry it in your hands.' },
  pamphlet: { name: 'Greater Good pamphlet', lb: 0.05, kind: 'note', reads: 'pamphlet', worth: 0, about: 'One of Faye’s pamphlets. Read it to see what the Company people tell folks.' },
  // Faye's box of them (step 8, D-096): hers, so taking it is theft; it can be carried, dropped, sunk or burned.
  pamphlet_box: { name: 'Pamphlet box', lb: 6, kind: 'quest', hold: true, worth: 0, about: 'Faye’s box, with her stack of pamphlets inside. You can carry it, give it back, burn it or sink it.' },
  // The Cult's banner from the square, once you have pulled it down for Odessa (step 6, D-092).
  cult_banner: { name: 'Cult banner', lb: 1.5, kind: 'quest', worth: 0, about: 'The banner from the corner of the square. Odessa wants it.' },
  // The first weapon held in the hand (phase 4, build 3, D-133; src/bar.js). (The pack says nothing of it yet: its line is the Story chat's to write.)
  pry_bar: { name: 'Pry bar', lb: 4.5, kind: 'weapon', hold: true, worth: 18, about: 'A plain steel pry bar, with a rag wrapped around the grip. Big enough to fight with.' },
  machete: { name: 'Machete', lb: 1.5, kind: 'weapon', hold: true, worth: 24, about: 'A broad machete with a nicked edge, for cutting marsh reeds. It’ll cut more than reeds.' },
  // The rest of act one's hand weapons, the torch and what mends them (phase 4, build B, D-141; src/arms.js). What is said of each is the Story chat's.
  // big: it takes both hands, so it cannot be held in one to be thrown.
  gutting_knife: { name: 'Gutting knife', lb: 0.4, kind: 'weapon', hold: true, worth: 8, about: '' },
  boat_hook: { name: 'Boat hook', lb: 5, kind: 'weapon', big: true, worth: 14, about: '' },
  gaff: { name: 'Gaff', lb: 2.6, kind: 'weapon', hold: true, worth: 16, about: '' },
  sickle: { name: 'Saltwheat sickle', lb: 1.6, kind: 'weapon', hold: true, worth: 12, about: '' },
  shovel: { name: 'Shovel', lb: 5, kind: 'weapon', big: true, worth: 12, about: '' },
  belaying_pin: { name: 'Belaying pin', lb: 1.4, kind: 'weapon', hold: true, worth: 6, about: '' },
  watch_club: { name: 'Watch club', lb: 2.2, kind: 'weapon', hold: true, worth: 15, about: '' },
  pipe: { name: 'Length of pipe', lb: 4, kind: 'weapon', hold: true, worth: 5, about: '' },
  baton: { name: 'Company baton', lb: 2, kind: 'weapon', hold: true, worth: 90, about: '' },
  torch: { name: 'Torch', lb: 1.2, kind: 'light', hold: true, worth: 2, about: '' },
  mending_kit: { name: 'Repair kit', lb: 1.5, kind: 'mend', mends: true, worth: 10, about: '' },
  // The guns and what they fire (step 5b, D-080; the rest of them in phase 4's build C, D-142: src/guns.js, GUNS in src/combat.js). Their names and what is said of
  // each are the Story chat's (src/data/guns.words.json). How many rounds each find gives is Matt's card (Dec 23). big: it takes both hands.
  watch_shotgun: { lb: 7, kind: 'weapon', big: true, worth: 110 },      // (the watch's own: D-152)
  revolver: { lb: 2.4, kind: 'weapon', worth: 120 }, shotgun: { lb: 7.2, kind: 'weapon', big: true, worth: 140 }, hunting_rifle: { lb: 8, kind: 'weapon', big: true, worth: 170 }, lever_rifle: { lb: 6.4, kind: 'weapon', big: true, worth: 160 },
  sawed_off: { lb: 4.2, kind: 'weapon', worth: 90 }, homemade_gun: { lb: 3.4, kind: 'weapon', worth: 15 }, speargun: { lb: 4, kind: 'weapon', big: true, worth: 45 }, flare_gun: { lb: 1.8, kind: 'weapon', worth: 35 }, company_pistol: { lb: 2, kind: 'weapon', worth: 260 },
  rounds: { lb: 0.03, kind: 'ammo', worth: 2 }, shells: { lb: 0.1, kind: 'ammo', worth: 3 }, rifle_rounds: { lb: 0.06, kind: 'ammo', worth: 4 }, company_rounds: { lb: 0.03, kind: 'ammo', worth: 5 }, flares: { lb: 0.15, kind: 'ammo', worth: 4 }, spears: { lb: 0.5, kind: 'ammo', big: true, worth: 5 },
  ammo_box: { lb: 0.3, kind: 'ammo', gives: ['rounds', 6], worth: 12 }, shell_bundle: { lb: 0.4, kind: 'ammo', gives: ['shells', 4], worth: 12 }, rifle_strip: { lb: 0.3, kind: 'ammo', gives: ['rifle_rounds', 5], worth: 20 },
  company_tin: { lb: 0.3, kind: 'ammo', gives: ['company_rounds', 8], worth: 40 }, flare_pair: { lb: 0.3, kind: 'ammo', gives: ['flares', 2], worth: 8 }, spear_bundle: { lb: 1.5, kind: 'ammo', big: true, gives: ['spears', 3], worth: 15 },
  // (Thrown, its rag is lit first: src/blaze.js, D-138. Its line for this page is the Story chat's to write.)
  molotov: { name: 'Molotov', lb: 1.6, kind: 'weapon', hold: true, worth: 9, about: 'A green beer bottle, half full of lamp oil, with a rag in the neck. Once it’s lit, don’t hang on to it.' },
  bandage: { name: 'Bandage', lb: 0.1, kind: 'aid', heals: 10, mendsLimbs: true, worth: 4, about: 'A clean bandage. Use it to get some health back and help a hurt arm or leg. It does more the better your Medicine.' },
  // Food and drink (phase 4, build 6, D-155; src/models/food.js, src/eat.js). Their names and what is said of each are the Story chat's (src/data/trade.json). eats: how much
  // health the whole of it gives back, a third with each bite; leaves: what you are left holding. Hunger, and food going off (`f`), come in build 8.
  loaf: { lb: 1.8, kind: 'food', hold: true, eats: 9, worth: 2 }, fresh_fish: { lb: 1.6, kind: 'food', hold: true, eats: 5, worth: 2 }, salted_fish: { lb: 0.9, kind: 'food', hold: true, eats: 7, worth: 3 },
  smoked_fish: { lb: 0.5, kind: 'food', hold: true, eats: 8, worth: 3 }, eel_pie: { lb: 1.4, kind: 'food', hold: true, eats: 12, worth: 4 }, beer: { lb: 1.7, kind: 'food', hold: true, eats: 3, leaves: 'bottle', worth: 2 },
  // Clothes and armor (phase 4, build D, D-148): one thing in each of five places, and what you wear is what is seen on you (`look`: what src/base.js calls it).
  // Their names and what is said of each are the Story chat's (src/data/clothes.words.json). stops: how much of a blow each stops, by where it lands (the sum is in
  // src/character.js `stopped`); front: only from in front; clubs: how much better against something blunt; wear: hundredths it wears for each point of harm that
  // lands on it (src/wear.js: armor only, and it never falls apart). noise, dark: how loud it is to creep in, and how plain to see in the dark: 0 to 2, the words of part 12 (D-152, `wornIs`). warm: nothing uses it yet (food, sleep and weather: build 8).
  navy_sweater: { lb: 2.5, kind: 'gear', noise: 0, dark: 0, slot: 'top', look: 'sweater', stops: { body: 3, arms: 3 }, worth: 12 }, rust_coat: { lb: 4, kind: 'gear', noise: 1, dark: 1, slot: 'top', look: 'coat', stops: { body: 5, arms: 5 }, worth: 20 },
  red_shirt: { lb: 1.2, kind: 'gear', noise: 0, dark: 1, slot: 'top', look: 'shirt', stops: { body: 2 }, worth: 8 }, oiled_jacket: { lb: 4, kind: 'gear', noise: 2, dark: 0, slot: 'top', look: 'jacket', stops: { body: 6, arms: 6 }, worth: 24 },
  canvas_pants: { lb: 5, kind: 'gear', noise: 1, dark: 1, slot: 'bottom', look: 'canvas', stops: { legs: 5 }, worth: 14 }, wool_pants: { lb: 6, kind: 'gear', noise: 0, dark: 0, slot: 'bottom', look: 'wool', stops: { legs: 5 }, worth: 18 },
  denim_pants: { lb: 4.5, kind: 'gear', noise: 1, dark: 0, slot: 'bottom', look: 'denim', stops: { legs: 5 }, worth: 13 }, patched_pants: { lb: 4.5, kind: 'gear', noise: 0, dark: 1, slot: 'bottom', look: 'patched', stops: { legs: 4 }, worth: 10 },
  leather_apron: { lb: 5, kind: 'gear', noise: 1, dark: 1, slot: 'armor', look: 'apron', stops: { body: 16 }, front: true, wear: 0.2, worth: 22 }, diver_jacket: { lb: 12, kind: 'gear', noise: 2, dark: 1, slot: 'armor', look: 'diver', stops: { body: 24, arms: 18 }, clubs: 1.5, wear: 0.14, worth: 60 },
  company_vest: { lb: 11, kind: 'gear', noise: 1, dark: 2, slot: 'armor', look: 'vest', stops: { body: 45 }, wear: 0.08, worth: 220 }, company_helmet: { lb: 3, kind: 'gear', noise: 1, dark: 1, slot: 'hat', look: 'helmet', stops: { head: 40 }, wear: 0.1, worth: 120 },
  knit_cap: { lb: 0.3, kind: 'gear', noise: 0, dark: 0, slot: 'hat', look: 'beanie', worth: 4 }, flat_cap: { name: 'Flat cap', lb: 0.3, kind: 'gear', noise: 0, dark: 1, slot: 'hat', look: 'cap', worth: 4, about: 'A flat cap. No protection.' },
  work_gloves: { name: 'Work gloves', lb: 0.4, kind: 'gear', noise: 0, dark: 1, slot: 'gloves', look: 'work', stops: { arms: 3 }, worth: 3, about: 'Leather work gloves, stiff with salt. They’ve taken the shape of somebody else’s hands.' }, fingerless_gloves: { lb: 0.3, kind: 'gear', noise: 0, dark: 0, slot: 'gloves', look: 'fingerless', stops: { arms: 1 }, worth: 3 },
  satchel: { name: 'Satchel', lb: 1, kind: 'gear', noise: 0, dark: 0, slot: 'pack', carry: 15, worth: 15, about: 'A shoulder bag. Wear it to carry 15 lb more.' },
  rucksack: { name: 'Rucksack', lb: 3, kind: 'gear', noise: 1, dark: 1, slot: 'pack', carry: 40, worth: 30, about: 'A big canvas pack. Wear it to carry 40 lb more.' },
  // What people carry (phase 4, build 1, D-119; the Story lock's "Lore: the dead, and what people carry", Dec 21).
  // The names are the lore's, and what is said of each is the "Phase 4 words" tab's part 1 (final, Matt, Dec 22; D-123).
  // Two of the keys open a door now (build 7, D-158: src/locks.js); Lottie's and Faye's wait for the real Lottie's, in phase 5.
  // (The words of these two are part 16's. A lockpick breaks if it is forced; nothing opens a padlock's keyhole but one of them. D-158.)
  lockpick: { name: 'Lockpick', lb: 0.05, kind: 'tool', worth: 5, about: 'A thin steel pick for opening locks. Force it and it breaks.' },
  padlock: { name: 'Padlock', lb: 1.1, kind: 'tool', hold: true, worth: 2, about: 'A padlock, hanging open. There’s no key to it.' },
  key_seabreeze: { name: 'Key to the Seabreeze', lb: 0.05, kind: 'key', worth: 0, about: 'The key to the Seabreeze, Odessa and Eli’s house.' },
  key_pub: { name: 'Keys to the pub and its cellar', lb: 0.1, kind: 'key', worth: 0, about: 'Two keys tied to a cork, for Lottie’s front door and her cellar.' },
  key_store: { name: 'Key to the store', lb: 0.05, kind: 'key', worth: 0, about: 'The key to Amos’s store, on a loop of string.' },
  key_room: { name: 'Key to a room at Lottie’s', lb: 0.05, kind: 'key', worth: 0, about: 'The key to Faye’s room, upstairs at Lottie’s. Somebody has drawn a smile on the tag.' },
  catch_tally: { name: 'Catch tally', lb: 0.2, kind: 'tool', worth: 1, about: 'Odessa’s catch, boat by boat, in pencil. The numbers get smaller as the pages go on.' },
  folding_knife: { name: 'Folding knife', lb: 0.3, kind: 'tool', worth: 6, about: 'A small folding knife, for rope and bait. Too small to fight with.' },
  gull_feather: { name: 'Gull feather', lb: 0.01, kind: 'keepsake', worth: 0, about: 'A gray gull feather, pressed flat. It was keeping somebody’s place in a book.' },
  net_needle: { name: 'Net needle and twine', lb: 0.2, kind: 'tool', worth: 2, about: 'A wooden needle wound with twine, for mending nets.' },
  flask: { name: 'Flask', lb: 0.6, kind: 'junk', worth: 4, about: 'A dented pocket flask. It’s empty. It hasn’t been empty long.' },
  bottle_opener: { name: 'Bottle opener', lb: 0.1, kind: 'tool', worth: 1, about: 'A bottle opener. GOOD NEIGHBOR REFRESHMENT LODGE is stamped on the handle.' },
  bar_rag: { name: 'Bar rag', lb: 0.1, kind: 'junk', worth: 0, about: 'A bar rag. It was white once.' },
  wooden_die: { name: 'Wooden die', lb: 0.02, kind: 'keepsake', worth: 0, about: 'A wooden die, carved by hand. The corners are worn round, and there’s a G where the one should be.' },
  pencil_stub: { name: 'Pencil stub', lb: 0.01, kind: 'junk', worth: 0, about: 'The last inch of a pencil, sharpened at both ends.' },
  sweets: { name: 'Twist of hard candy', lb: 0.1, kind: 'keepsake', worth: 1, about: 'Hard candy in a twist of paper. You used to buy these on credit.' },
  crate_hook: { name: 'Crate hook', lb: 0.8, kind: 'tool', worth: 4, about: 'An iron hook with a wooden handle, for dragging crates.' },
  chalk: { name: 'Chalk', lb: 0.05, kind: 'junk', worth: 0, about: 'A stub of chalk, for marking crates.' },
  first_betty: { name: 'A kept Betty', lb: 0.02, kind: 'keepsake', worth: 1, about: 'One Betty, folded up in a scrap of flour sack. It says “First pay, Marlowe flats,” in a kid’s handwriting.' },
  pen: { name: 'Pen', lb: 0.03, kind: 'junk', worth: 1, about: 'A Company pen. HAVE A GREATER GOOD DAY! is printed down the side.' },
  associate_badge: { name: 'Associate badge', lb: 0.05, kind: 'keepsake', worth: 0, about: 'A Company badge. It says FAYE, with a number under it. There’s no last name.' },
  tea_tin: { name: 'Tin of tea', lb: 0.3, kind: 'keepsake', worth: 5, about: 'A tin of Company tea. There are pencil marks down the side, with a date next to each one.' },
  trade_goods: { name: 'Bundle of trade goods', lb: 3, kind: 'junk', worth: 12, about: 'Fishhooks, buttons, thread and a cracked mirror, rolled up in a blanket. Somebody will want it.' },
  // What each of the six brought home (phase 4, build 9, D-161): keepsakes, that do nothing. Their names and what is said of each are the Story chat's (src/data/backgrounds.json).
  marlinspike: { lb: 0.5, kind: 'keepsake', hold: true, worth: 4 }, guard_whistle: { lb: 0.1, kind: 'keepsake', hold: true, worth: 2 }, dive_slate: { lb: 0.9, kind: 'keepsake', hold: true, worth: 2 },
  clinic_scissors: { lb: 0.2, kind: 'keepsake', hold: true, worth: 5 }, snare_wire: { lb: 0.3, kind: 'keepsake', hold: true, worth: 2 }, card_deck: { lb: 0.2, kind: 'keepsake', hold: true, worth: 2 },
  photograph: { name: 'Photograph', lb: 0.01, kind: 'keepsake', worth: 0, about: 'A young man with a sea bag over his shoulder, squinting into the sun. The edges have gone soft from handling.' },
};

/** The town everything in the test settlement stands in: where a stolen thing was stolen (the `s` mark). */
export const TOWN_ID = 'goodhaven';
/** What each mark is called on the Pack page (the build chat's plain words). */
export const MARK_WORDS = { s: 'stolen', f: 'fresh' };
/** What is on something you wear: dirt and blood (hundredths), and the hour it will be dry (D-160). */
const ON_CLOTH = new Set(['d', 'g', 'm']);
/** A pack's key for a kind with marks ({ s: 'goodhaven' }); the kind alone when it has none. `kind` may be a key
 *  already: its own marks are kept, and `marks` laid over them (a mark set to null is taken off). */
export const stackKey = (kind, marks = null) => {
  const all = { ...marksOf(kind), ...(marks || {}) }, list = Object.keys(all).filter((k) => all[k] != null && all[k] !== '').sort().map((k) => `${k}=${all[k]}`);
  return list.length ? `${kindOfKey(kind)}|${list.join('|')}` : kindOfKey(kind);
};
/** The kind a pack's key is of. */
export const kindOfKey = (key) => { const s = String(key), i = s.indexOf('|'); return i < 0 ? s : s.slice(0, i); };
/** A key's marks: { s: 'goodhaven' } ({}: none). */
export const marksOf = (key) => { const out = {}, parts = String(key).split('|'); for (let i = 1; i < parts.length; i++) { const j = parts[i].indexOf('='); if (j > 0) out[parts[i].slice(0, j)] = parts[i].slice(j + 1); } return out; };
/** What is said of food by how old it is, after its name (src/main.js sets it: '' for nothing). D-159. */
export const foodWord = { of: () => '', bad: () => false, words: null };
/** What is said of a thing you can wear by what is on it, after its name (src/main.js sets it; src/clean.js knows it): "bloody, damp". D-160. */
export const clothWord = { of: () => '' };
/** The marks, in words, for a line of the Pack page: "stolen", "stolen, dirty" ('' for none). */
export const markWords = (key) => { const M = marksOf(key); return Object.keys(M).map((k) => (k === 'w' ? wearWord(kindOfKey(key), +M.w) : k === 'b' || k === 'h' || ON_CLOTH.has(k) ? '' : k === 'f' ? foodWord.of(key) : MARK_WORDS[k] || k)).concat(M.d || M.g || M.m ? clothWord.of(key) : []).concat(STEALTH_WORDS.left[kindOfKey(key)] ? leftIn(kindOfKey(key), +(M.b || 0)) : []).filter(Boolean).join(', '); };
/** How much is left in a lantern, or of a candle, by the hundredths burnt. */
export const leftIn = (kind, gone) => STEALTH_WORDS.left[kind]?.[gone >= 100 ? 4 : gone >= 90 ? 3 : gone >= 65 ? 2 : gone >= 25 ? 1 : 0] || '';
/** How worn, or how burnt, in words ('': too little to say). From 35 it is worn, from 70 badly: the same as WEAR.states, src/wear.js. */
const wearWord = (kind, w) => (kind === 'torch' ? (w >= 100 ? WORDS.burnt.mark : '') : w >= 70 ? WORDS.worn[1] : w >= 35 ? WORDS.worn[0] : '');

/** Where things are worn: the five places for clothes, in the page's order (Matt's cards, Dec 27; D-148), and a bag. */
export const PLACES = ['top', 'bottom', 'armor', 'hat', 'gloves'];
export const SLOTS = [...PLACES, 'pack'];
/** The thing that is worn to look like this: garment('top', 'coat') is the rust work coat (null: nothing is). */
export const garment = (slot, look) => Object.keys(ITEMS).find((k) => ITEMS[k].slot === slot && ITEMS[k].look === look) || null;
/** What somebody in this gear looks like, for src/base.js: an undershirt and long drawers where there is nothing. */
export const lookOf = (gear) => { const at = (s) => (gear[s] && item(gear[s]).look) || null; return { top: at('top') || 'none', bottom: at('bottom') || 'none', armor: at('armor'), hat: at('hat'), gloves: at('gloves') }; };

/**
 * What you wear, added up (D-152): how much further your steps carry in it, and how much plainer you are in the dark, against what you came home in (the navy sweater
 * and the canvas pants: 1). each: for something that is "some" and "a lot"; small: a hat's and gloves' share of that; bare: an undershirt, or long drawers, in the dark.
 */
export const WORN = { noise: [0, 0.2, 0.45], dark: [0, 0.15, 0.35], base: { noise: 0.8, dark: 0.85 }, small: 0.5, bare: 0.35 };
export const wornIs = (gear, what) => { let n = WORN.base[what]; for (const s of SLOTS) { const k = gear?.[s]; if (k) n += WORN[what][item(k)[what] || 0] * (s === 'hat' || s === 'gloves' ? WORN.small : 1); else if (what === 'dark' && (s === 'top' || s === 'bottom')) n += WORN.bare; } return n; };

/** What a loose thing's id names: "mug-3" → mug, "crate-12" → crate, "thrown-2" → thrown. */
export const kindOf = (id) => String(id).replace(/[-_]\d+$/, '').replace(/-.*$/, '');
/** A thing's name inside a sentence: "pry bar", but "Company baton" (a name keeps its capital; the Story chat, "Phase 4 words", part 9). */
export const inWords = (kind) => item(kind).name.toLowerCase().replace(/^the /, '').replace(/\b(company|cult|greater good)\b/g, (w) => w.replace(/\b\w/g, (c) => c.toUpperCase()));
const gone = {};
/** A kind once it has gone bad: what it is called then, and what the pack says of it (D-159). */
const spoiled = (k) => (gone[k] ??= { ...ITEMS[k], name: foodWord.words?.names[k] || ITEMS[k].name, about: foodWord.words?.says || ITEMS[k].about, worth: 0 });
export const item = (kind) => (ITEMS[kindOfKey(kind)]?.kind === 'food' && foodWord.bad(kind) ? spoiled(kindOfKey(kind)) : ITEMS[kindOfKey(kind)]) || { name: kindOfKey(kind), lb: 1, kind: 'junk', worth: 0, about: '' };
for (const [k, t] of Object.entries(GUN_WORDS.names)) ITEMS[k].name = t; for (const [k, t] of Object.entries(GUN_WORDS.items)) ITEMS[k].about = t;      // (and build C's: the guns and what they fire)
Object.assign(ITEMS.lamp_oil, STEALTH_WORDS.oil); Object.assign(ITEMS.watch_shotgun, { name: STEALTH_WORDS.gun.name, about: STEALTH_WORDS.gun.about });      // (and stealth's: D-152)
for (const [k, [name, about]] of Object.entries(CLOTHES.items)) Object.assign(ITEMS[k], { name, about });      // (and build D's: clothes and armor)
for (const [k, w] of Object.entries(TRADE_WORDS.food)) if (ITEMS[k]) Object.assign(ITEMS[k], w);      // (and build 6's: food and drink; the stew is not a thing you carry)
for (const [k, t] of Object.entries(WORDS.items)) ITEMS[k].about = t;      // (what is said of build B's things is kept with the rest of its words)
for (const b of Object.values(BACKGROUND_WORDS.six)) Object.assign(ITEMS[b.thing], { name: b.item[0], about: b.item[1] });      // (and build 9's: what you brought home)

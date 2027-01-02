// Fighting, the same for everyone (phase 1 step 3, D-070; the melee moves of step 5a, D-075). The player, a
// townsperson and a creature each have a character sheet (src/character.js) and each is a "fighter": something with
//   sheet                 its Character
//   fightPos(out)         the middle of its body in the world
//   fightRadius           how wide it is to hit (metres)
//   onStruck(result, by)  told when a blow lands on it, is stopped by its guard, or misses, and who threw it
//   defence(by, attack)   (optional) what it is doing about a blow arriving now: 'dodge', 'parry', 'block' or null
//   open                  (optional) true while it reels from a parried blow: the next blow lands, and harder
//   onParried(by)         (optional) told when its own blow was turned aside
// A blow is one sum, `strike`, whoever throws it and whoever takes it: a dodge makes it miss and a parry turns it
// aside; otherwise, if it reaches, it lands (D-135). How hard is the attack's own damage, the attacker's Strength,
// Melee and hurt arms, and for everyone but you the target's Agility; a raised guard takes most of it; the
// target's armour takes its share (Character.hurt); and it may land on a limb.
// Stamina (D-077, the same for everyone): starting a blow costs the attack's `tire` (pay it with `tire()` when the
// move starts, whether or not it finds anyone); a tired fighter hits softer; taking a blow on a raised guard costs
// the one guarding, and with nothing left the guard gives way and the blow lands whole.
// Where a blow goes (D-077): a blow may be aimed (`how.side`): straight at the head, a hook from the left or the
// right, or into the body (SIDES). Aimed blows landed in a set order are a combination (COMBOS); the last blow of
// one is thrown with the combination's bonus (`how.power`, `how.floors`, `how.opens`).
// Guns (D-080) are a second sum, `shoot`, by the same sheets: a round does the gun's damage to the part of the
// body it arrives on, armour takes its share, and it kills where fists only knock out.
// What makes a blow LOOK as if it lands is each fighter's own business (the player's arms in src/body.js, a
// townsperson's clips and step-in in src/npc.js, a creature's lunge in src/creature.js), by one rule: the blow is
// thrown facing the target, the fist or teeth are on the target's body at the moment `strike` is called, and the
// target's reaction starts that same moment.
import { PERK } from './perks.js';
import * as THREE from 'three';
import { LIMBS } from './character.js';

/**
 * The ways to hit.
 *   reach    metres from the attacker's surface to the target's surface at which the blow can be thrown: the gap a
 *            fist covers (`touch`) plus the step-in (`lunge`)
 *   damage   lowest to highest before Strength and skill
 *   windup   seconds from starting the move to the blow landing
 *   cooldown seconds from one blow's start to the next
 *   stagger  seconds the one who is hit can do nothing; push: metres they are knocked back
 *   heavy    slower, harder, knocks a guard aside (a blocked heavy blow still hurts and still pushes)
 *   floors   landing clean (not on a guard), it knocks a person off their feet
 *   tire     stamina it costs to throw
 *   gore     how bloody the wound it makes is (src/gore.js): 0 none, 1 a gunshot; a weapon added later sets its own
 */
export const ATTACKS = {
  light: { name: 'punch', reach: 0.9, lunge: 0.75, damage: [5, 9], windup: 0.2, cooldown: 0.44, stagger: 0.42, push: 0.45, tire: 7 },
  heavy: { name: 'heavy punch', heavy: true, reach: 1.05, lunge: 0.9, damage: [12, 19], windup: 0.34, cooldown: 0.9, stagger: 0.75, push: 1.2, floors: true, tire: 17, gore: 0.35 },
  bite: { name: 'bite', reach: 0.9, lunge: 0.75, damage: [8, 13], windup: 0.32, cooldown: 1.7, stagger: 0.3, push: 0.2, tire: 6, gore: 0.5 },
  shove: { name: 'shove', reach: 0.5, lunge: 0.15, damage: [0, 0], windup: 0.12, cooldown: 0.6, stagger: 0.5, push: 0.9, harmless: true, tire: 5 },
  thrown: { name: 'thrown thing', reach: 0, lunge: 0, damage: [1, 3], windup: 0, cooldown: 0, stagger: 0.3, push: 0.25, certain: true },
};
/**
 * What a hand can hold to fight with (phase 4, build 3, D-133). The pry bar is the first: slower and harder than a fist
 * and longer by `long` metres (from the fist to where it meets something). Each has a light blow and a heavy one, with
 * the numbers above, and its own names for where a blow is aimed. finishes: a blow of it on somebody already on the
 * ground kills (Matt's card, Dec 24: "Knocks out, a hit on the ground kills"): `strike` and `finish`.
 */
ATTACKS.barLight = { name: 'pry bar', weapon: 'pry_bar', finishes: true, reach: 1.15, lunge: 0.75, damage: [11, 16], windup: 0.32, cooldown: 0.76, stagger: 0.62, push: 0.65, tire: 11, gore: 0.35 };
ATTACKS.barHeavy = { name: 'heavy blow of the pry bar', weapon: 'pry_bar', finishes: true, heavy: true, reach: 1.32, lunge: 0.9, damage: [21, 30], windup: 0.46, cooldown: 1.2, stagger: 0.95, push: 1.2, floors: true, tire: 22, gore: 0.8 };
// (The machete, D-137: a little lighter and quicker; it cuts, so it knocks nobody down and shoves less, a bare arm stops little of it, and the last of somebody's health
// taken with it is their life. What it takes off, and when: src/main.js, BLADE.)
ATTACKS.bladeLight = { name: 'machete', weapon: 'machete', blade: true, chop: true, finishes: true, reach: 1.18, lunge: 0.75, damage: [11, 17], windup: 0.29, cooldown: 0.68, stagger: 0.5, push: 0.35, tire: 9, gore: 0.6 };
ATTACKS.bladeHeavy = { name: 'heavy blow of the machete', weapon: 'machete', blade: true, chop: true, finishes: true, heavy: true, reach: 1.34, lunge: 0.9, damage: [21, 31], windup: 0.43, cooldown: 1.12, stagger: 0.8, push: 0.7, tire: 20, gore: 1 };
// (Somebody's arm or leg, held by the wrist or the ankle: D-137. It hurts less than a bar; what it does to whoever sees it coming is another matter: NERVE.limb, src/npc.js.)
ATTACKS.limbLight = { name: 'severed limb', weapon: 'limb', soft: true, reach: 1.05, lunge: 0.75, damage: [6, 10], windup: 0.3, cooldown: 0.72, stagger: 0.55, push: 0.6, tire: 9, gore: 0.45 };
ATTACKS.limbHeavy = { name: 'heavy blow of a severed limb', weapon: 'limb', soft: true, heavy: true, reach: 1.2, lunge: 0.9, damage: [12, 19], windup: 0.44, cooldown: 1.15, stagger: 0.85, push: 1.1, floors: true, tire: 20, gore: 0.7 };
// (The watch's club, D-140: wood, with an iron band. They want you down, not dead: in their hands it never finishes anybody, `gentle`.)
ATTACKS.clubLight = { name: 'club', weapon: 'watch_club', finishes: true, reach: 1.15, lunge: 0.75, damage: [10, 14], windup: 0.32, cooldown: 0.8, stagger: 0.6, push: 0.6, tire: 10, gore: 0.2 };
ATTACKS.clubHeavy = { name: 'heavy blow of the club', weapon: 'watch_club', finishes: true, heavy: true, reach: 1.32, lunge: 0.9, damage: [18, 26], windup: 0.47, cooldown: 1.25, stagger: 0.95, push: 1.2, floors: true, tire: 21, gore: 0.45 };
/**
 * The hand weapons of build B (D-141), each with its own way of fighting. blade: it opens skin, and the last of somebody's health taken with it is their life; chop:
 * it can take an arm, a leg or a head off (src/main.js, BLADE); stab: a straight blow and one to the body go in, where the ones from the side cut. round: it comes round
 * a raised guard (a sickle's inside edge). A push under nothing pulls them in (a gaff). `turn`: what a blow from the side is, where that is another thing (a boat hook is thrust, or swept round).
 */
const weapon = (item, name, own, light, heavy) => { const L = { name, weapon: item, finishes: true, lunge: 0.75, ...own, ...light }, H = { name: `heavy blow of the ${name}`, weapon: item, finishes: true, heavy: true, lunge: 0.9, ...own, ...heavy }; ATTACKS[`${item}Light`] = L; ATTACKS[`${item}Heavy`] = H; return { light: L, heavy: H }; };
const SWINGS = { head: 'an overhead swing', left: 'a swing from the left', right: 'a swing from the right', body: 'a jab into the body' }, CUTS = { head: 'a stab at the head', left: 'a cut from the left', right: 'a cut from the right', body: 'a stab into the body' };
const hand = (item, name, long, A, sides = SWINGS, turn = null) => ({ name, item, long, ...A, ...(turn ? { turn } : {}), sides });
const POINTED = { blade: true }, HOOK = weapon('boat_hook', 'boat hook', { ...POINTED, stab: true }, { reach: 1.9, damage: [10, 15], windup: 0.38, cooldown: 0.95, stagger: 0.6, push: 0.7, tire: 12, gore: 0.5 }, { reach: 2.1, damage: [19, 28], windup: 0.52, cooldown: 1.35, stagger: 0.95, push: 1.2, tire: 24, gore: 0.85 });
const GAFF = weapon('gaff', 'gaff', { ...POINTED }, { reach: 1.32, damage: [11, 16], windup: 0.35, cooldown: 0.82, stagger: 0.6, push: 0.3, tire: 11, gore: 0.55 }, { reach: 1.5, damage: [20, 29], windup: 0.5, cooldown: 1.25, stagger: 0.95, push: 0.9, tire: 22, gore: 0.9 });
/** What a blow of `kind` with weapon W, aimed at `side`, is. */
export const blowOf = (W, kind, side) => (side === 'left' || side === 'right' ? W.turn?.[kind] : null) || W[kind] || W.light;
export const WEAPONS = {
  gutting_knife: hand('gutting_knife', 'gutting knife', 0.15, weapon('gutting_knife', 'gutting knife', { ...POINTED, stab: true }, { reach: 1.0, damage: [8, 12], windup: 0.2, cooldown: 0.5, stagger: 0.38, push: 0.15, tire: 6, gore: 0.5 }, { reach: 1.12, damage: [18, 26], windup: 0.36, cooldown: 0.88, stagger: 0.6, push: 0.3, tire: 14, gore: 0.85 }), CUTS),
  boat_hook: hand('boat_hook', 'boat hook', 1.24, HOOK, { head: 'a thrust at the head', left: 'a sweep from the left', right: 'a sweep from the right', body: 'a thrust into the body' },
    { light: { ...HOOK.light, blade: false, stab: false, damage: [8, 12], push: 0.9, gore: 0.2 }, heavy: { ...HOOK.heavy, blade: false, stab: false, damage: [15, 22], floors: true, gore: 0.4 } }),
  gaff: hand('gaff', 'gaff', 0.66, GAFF, { ...SWINGS, left: 'a hook from the left', right: 'a hook from the right' }, { light: GAFF.light, heavy: { ...GAFF.heavy, push: -0.6, opens: true } }),
  sickle: hand('sickle', 'sickle', 0.27, weapon('sickle', 'sickle', { ...POINTED, chop: true, round: true }, { reach: 1.05, damage: [10, 15], windup: 0.28, cooldown: 0.64, stagger: 0.46, push: 0.2, tire: 8, gore: 0.65 }, { reach: 1.2, damage: [20, 29], windup: 0.42, cooldown: 1.05, stagger: 0.75, push: 0.5, tire: 18, gore: 1 }), { ...CUTS, head: 'an overhead cut', body: 'a cut across the body' }),
  shovel: hand('shovel', 'shovel', 0.44, weapon('shovel', 'shovel', {}, { reach: 1.25, damage: [13, 19], windup: 0.4, cooldown: 0.96, stagger: 0.75, push: 0.85, tire: 13, gore: 0.35 }, { reach: 1.42, damage: [25, 36], windup: 0.56, cooldown: 1.45, stagger: 1.1, push: 1.5, floors: true, tire: 26, gore: 0.85 })),
  belaying_pin: hand('belaying_pin', 'belaying pin', 0.26, weapon('belaying_pin', 'belaying pin', {}, { reach: 1.0, damage: [8, 12], windup: 0.24, cooldown: 0.56, stagger: 0.52, push: 0.45, tire: 7, gore: 0.2 }, { reach: 1.15, damage: [16, 22], windup: 0.38, cooldown: 0.95, stagger: 0.8, push: 0.9, floors: true, tire: 17, gore: 0.45 })),
  pipe: hand('pipe', 'pipe', 0.53, weapon('pipe', 'pipe', {}, { reach: 1.28, damage: [12, 18], windup: 0.36, cooldown: 0.84, stagger: 0.68, push: 0.75, tire: 12, gore: 0.35 }, { reach: 1.45, damage: [23, 32], windup: 0.51, cooldown: 1.3, stagger: 1, push: 1.3, floors: true, tire: 24, gore: 0.8 })),
  baton: hand('baton', 'baton', 0.42, weapon('baton', 'baton', {}, { reach: 1.17, damage: [10, 14], windup: 0.26, cooldown: 0.62, stagger: 0.72, push: 0.55, tire: 8, gore: 0.2 }, { reach: 1.34, damage: [18, 25], windup: 0.4, cooldown: 1.02, stagger: 1.1, push: 1, floors: true, tire: 17, gore: 0.45 })),
  watch_club: { name: 'club', item: 'watch_club', long: 0.385, light: ATTACKS.clubLight, heavy: ATTACKS.clubHeavy,
    sides: { head: 'an overhead swing', left: 'a swing from the left', right: 'a swing from the right', body: 'a jab into the body' } },
  limb: { name: 'severed limb', item: null, long: 0.3, light: ATTACKS.limbLight, heavy: ATTACKS.limbHeavy,
    sides: { head: 'an overhead swing', left: 'a swing from the left', right: 'a swing from the right', body: 'a jab into the body' } },
  machete: { name: 'machete', item: 'machete', long: 0.42, light: ATTACKS.bladeLight, heavy: ATTACKS.bladeHeavy,
    sides: { head: 'an overhead swing', left: 'a swing from the left', right: 'a swing from the right', body: 'a cut across the body' } },
  fists: { name: 'fists', long: 0, light: ATTACKS.light, heavy: ATTACKS.heavy },
  pry_bar: { name: 'pry bar', item: 'pry_bar', long: 0.385, light: ATTACKS.barLight, heavy: ATTACKS.barHeavy,
    sides: { head: 'an overhead swing', left: 'a swing from the left', right: 'a swing from the right', body: 'a jab into the body' } },
};
ATTACKS.punch = ATTACKS.light;                      // the plain punch of D-070 is the light attack
/** touch: the gap between two bodies' surfaces (by the rule's widths) when a fist at full stretch is on the other's
 *  chest: two people 0.92 m apart, middle to middle. Everything that makes a blow look right aims for this. */
export const TOUCH = 0.22;
/** fleeBelow: a share of full health under which a fighter gives up and runs. limbChance: how often a blow that
 *  lands is on an arm or a leg. block: the share of a blow a raised guard lets through (light, heavy).
 *  parry: seconds after raising your guard in which a blow that arrives is turned aside (the counter).
 *  cue: seconds before it lands that you are shown the moment to; again: seconds after you raise it before raising it again can turn anything (D-136: so that
 *  it cannot be tapped all day).
 *  open: seconds the one whose blow was turned reels, and how much harder they are hit meanwhile.
 *  bare: the same share for a bare arm against something held in the hand (light, heavy): a forearm stops less of a pry bar.
 *  round: the least a guard lets through of what comes round it (a sickle).
 *  guardArc: a guard only stops what comes from in front (radians each side). dodge: seconds a dodge cannot be hit. */
export const FIGHT = { fleeBelow: 0.35, limbChance: 0.45, hitBase: 0.75, block: [0.2, 0.5], bare: [0.45, 0.7], round: 0.6, parry: 0.24, cue: 0.38, again: 0.5, open: 1.1, openPower: 1.5, guardArc: 1.25, dodge: 0.3 };

/**
 * Where an aimed blow goes (D-077). `head` is the plain straight blow. A hook comes round from the side: a little
 * slower, harder, and it knocks them sideways. A body blow hurts less but takes their wind (stamina), even through a
 * guard. windup: seconds added; damage, stagger: times the attack's own; wind: stamina taken off the one hit;
 * turn: which way they are knocked (radians from straight back; the left hand's hook sends them to your right).
 */
export const SIDES = {
  head: { name: 'straight', label: 'a straight', windup: 0, damage: 1, stagger: 1, wind: 0, turn: 0 },
  left: { name: 'left hook', label: 'a left hook', windup: 0.05, damage: 1.2, stagger: 1.15, wind: 0, turn: -0.9, hand: -1 },
  right: { name: 'right hook', label: 'a right hook', windup: 0.05, damage: 1.2, stagger: 1.15, wind: 0, turn: 0.9, hand: 1 },
  body: { name: 'body blow', label: 'to the body', windup: 0, damage: 0.75, stagger: 1, wind: 14, turn: 0 },
};
/**
 * Combinations (D-077): aimed blows landed clean, one after another with no more than `gap` seconds between and
 * nothing landing on you meanwhile. The last blow of one gets its bonus: `power` times the damage, `stagger` times
 * the reel, `opens` leaves them reeling and open (as after a counter), `floors` knocks them down. `hook` is either
 * hand. First versions: the three are Claude's, for Matt to change. perk: yours only once you have picked it (D-161); townsfolk know them all.
 */
export const COMBOS = [
  { name: 'One-two-hook', blows: ['head', 'head', 'hook'], power: 1.6, stagger: 1.5, perk: 'third' },
  { name: 'Body-body-head', blows: ['body', 'body', 'head'], power: 1.25, opens: true, perk: 'dessert' },
  { name: 'Left-right-straight', blows: ['hook', 'hook', 'head'], power: 1.25, floors: true, perk: 'downfront' },
];
export const COMBO = { gap: 1.7 };
/** blockCost: stamina a blow taken on a raised guard costs the one guarding (light, heavy). weak: how hard a
 *  fighter with no stamina left hits (1 is full strength), rising evenly to full with their stamina. dodge: what a
 *  dodge costs. */
export const STAMINA = { blockCost: [8, 18], weak: 0.6, dodge: 12 };
/** Pay for starting a move (`attack.tire`). Everyone who starts a blow calls this once, when it starts. */
export function tire(fighter, attack) { (fighter.sheet ?? fighter).spend?.((attack.tire || 0) * (fighter.sure ? quick(fighter) : 1)); }
/** The combination that `side` would complete after the blows in `chain` (their sides, oldest first), or null. */
export function comboFor(chain, side, knows = null) {
  const is = (want, got) => want === got || (want === 'hook' && (got === 'left' || got === 'right'));
  for (const c of COMBOS) {
    const n = c.blows.length; if (chain.length < n - 1 || (knows && !knows(c))) continue;
    const past = chain.slice(chain.length - (n - 1));
    if (!is(c.blows[n - 1], side) || !past.every((s, i) => is(c.blows[i], s))) continue;
    // (Two hooks in a row mean one from each hand.)
    if (c.blows[0] === 'hook' && c.blows[1] === 'hook' && past[0] === past[1]) continue;
    return c;
  }
  return null;
}

/**
 * Guns (step 5b, D-080; Matt: "basic, similar to COD or Fallout", "weapons and guns kill, fists knock out").
 *   chamber  rounds it holds; every: seconds between shots; reload: seconds to load it full
 *   damage   lowest to highest, to the body; head, limb: times that
 *   spread   radians a shot may stray, from the hip and aimed; moving adds to it and Guns skill takes from it
 *   range    metres a round carries; push: how hard it knocks a loose thing or a hanging sign
 *   loud     metres the shot is heard at (src/senses.js); gore: how bloody its wounds are (src/gore.js)
 * And since there are nine of them (phase 4, build C, D-142; how each is held and worked is src/guns.js):
 *   pellets  how many go out at once, each its own way and each doing `damage`; close: metres inside which, putting somebody down, it can take off what it hit
 *   each     seconds to put one more round in, for a gun loaded a round at a time (`reload` is then the working of it before and after); pulling the trigger stops it there
 *   work     seconds its bolt or its lever takes after a shot (inside `every`)
 *   dud      how often it only clicks, as good as new; wear: how much of it a shot wears away, in hundredths (src/wear.js)
 *   burns    it sets whoever it hits alight; keeps: what it fires can be had back (a spear); sound: what a shot of it sounds like (src/sound.js; the loading of it is heard piece by piece, src/gunhold.js)
 */
export const GUNS = {
  revolver: { name: 'revolver', item: 'revolver', rounds: 'rounds', chamber: 6, every: 0.42, reload: 2.2, damage: [26, 36], head: 1.8, limb: 0.7,
    spread: [0.05, 0.007], range: 90, push: 4, stagger: 0.55, loud: 70, gore: 1, wear: 0.7, sound: 'shot' },
  shotgun: { name: 'shotgun', item: 'shotgun', rounds: 'shells', chamber: 2, every: 0.5, reload: 2.7, damage: [14, 18], pellets: 7, close: 3, head: 1.5, limb: 0.9, spread: [0.058, 0.042], range: 32, push: 2.2, stagger: 1.0, loud: 90, gore: 1.4, wear: 0.9, sound: 'shotgunShot' },
  hunting_rifle: { name: 'hunting rifle', item: 'hunting_rifle', rounds: 'rifle_rounds', chamber: 5, every: 1.45, work: 1.05, reload: 1.5, each: 0.62, damage: [68, 88], head: 2, limb: 0.7, spread: [0.075, 0.0022], range: 170, push: 7, stagger: 0.9, loud: 95, gore: 1.3, wear: 0.8, sound: 'rifleShot' },
  lever_rifle: { name: 'lever-action rifle', item: 'lever_rifle', rounds: 'rounds', chamber: 8, every: 0.78, work: 0.5, reload: 1.1, each: 0.5, damage: [30, 40], head: 1.9, limb: 0.7, spread: [0.06, 0.0042], range: 120, push: 4.5, stagger: 0.6, loud: 78, gore: 1, wear: 0.6, sound: 'shot' },
  sawed_off: { name: 'sawed-off shotgun', item: 'sawed_off', rounds: 'shells', chamber: 2, every: 0.45, reload: 2.6, damage: [14, 18], pellets: 7, close: 3, head: 1.5, limb: 0.9, spread: [0.105, 0.085], range: 16, push: 2.2, stagger: 1.0, loud: 90, gore: 1.4, wear: 0.9, sound: 'shotgunShot' },
  homemade_gun: { name: 'homemade gun', item: 'homemade_gun', rounds: 'shells', chamber: 1, every: 0.6, reload: 3.5, damage: [11, 15], pellets: 7, close: 2, head: 1.5, limb: 0.9, spread: [0.13, 0.11], range: 14, push: 2, stagger: 0.9, loud: 85, gore: 1.2, dud: 0.25, wear: 2.4, sound: 'homemadeShot' },
  speargun: { name: 'speargun', item: 'speargun', rounds: 'spears', chamber: 1, every: 0.6, reload: 2.9, damage: [50, 64], head: 1.8, limb: 0.7, spread: [0.04, 0.007], range: 26, push: 5, stagger: 0.8, loud: 9, gore: 0.9, keeps: true, wear: 0.8, sound: 'spearShot' },
  flare_gun: { name: 'flare gun', item: 'flare_gun', rounds: 'flares', chamber: 1, every: 0.6, reload: 2.4, damage: [16, 24], head: 1.4, limb: 0.8, spread: [0.05, 0.02], range: 34, push: 3, stagger: 0.7, loud: 45, gore: 0.2, burns: true, wear: 0.8, sound: 'flareShot' },
  company_pistol: { name: 'Company pistol', item: 'company_pistol', rounds: 'company_rounds', chamber: 8, every: 0.24, reload: 2.1, damage: [22, 30], head: 1.9, limb: 0.7, spread: [0.036, 0.0055], range: 80, push: 3.5, stagger: 0.5, loud: 55, gore: 1, wear: 0.3, sound: 'companyShot' },
  // (The watch's old break-action, if you have taken it from them: D-152. An old gun, and it shoots a little wider than the other.)
  watch_shotgun: { name: 'watch’s shotgun', item: 'watch_shotgun', rounds: 'shells', chamber: 2, every: 0.5, reload: 2.7, damage: [13, 17], pellets: 7, close: 3, head: 1.5, limb: 0.9, spread: [0.062, 0.048], range: 28, push: 2.2, stagger: 1.0, loud: 90, gore: 1.4, wear: 0.9, sound: 'shotgunShot' },
};
/** The same gun in the watch's own hands (D-140): two barrels, bird shot. It puts you on the ground; it is not meant to kill. */
export const WATCH_GUN = { name: 'shotgun', chamber: 2, every: 0.9, reload: 3.6, damage: [40, 58], head: 1.15, limb: 0.8, spread: [0.09, 0.03], range: 14, push: 7, stagger: 1.0, loud: 85, gore: 1, floors: true };
/**
 * Which part of a standing body a point is on: `height` above its feet (its whole height: `tall`) and `side`
 * metres to its own right of its middle (negative: its left). The head is the top seventh, the legs under the
 * hips, and what is out to the side between the two is an arm.
 */
export function partAt(height, tall, side = null) {
  const k = height / (tall || 1.75), right = side == null ? Math.random() < 0.5 : side > 0;
  if (k > 0.86) return 'head';
  if (k < 0.47) return right ? 'rightLeg' : 'leftLeg';
  if (side != null && k < 0.84 && Math.abs(side) > 0.17 * (tall || 1.75) / 1.75) return right ? 'rightArm' : 'leftArm';
  return 'body';
}
/**
 * The chance (0..1) that someone who is not the player hits what they aim a gun at: their Guns skill, how far,
 * and whether the target is moving, crouched or in the middle of a dodge. (The player's own shots are not rolled:
 * they go where the barrel points, strayed by the gun's spread.)
 */
export function shotChance(attacker, target, dist) {
  const A = attacker.sheet ?? attacker;
  let c = 0.62 + A.skills.guns / 200 - dist / 55 - 0.08 * A.hurtArms;
  if (target.running) c -= 0.22; else if ((target.speed ?? 0) > 0.6) c -= 0.12;
  if (target.crouched) c -= 0.08;
  if (target.dodge) c -= 0.5;
  return clamp(c, 0.06, 0.9);
}
/**
 * A round that has arrived on `target`, fired by `attacker` from `gun` (one of GUNS), on a part of the body
 * ('head', 'body', or a limb's name). The same sum for everyone. Returns what strike returns, with shot: true and
 * lethal: true (whoever a gun takes the last health from is dead, not knocked out). Using Guns trains it.
 */
export function shoot(attacker, target, gun, part = 'body', rnd = Math.random) {
  const A = attacker.sheet ?? attacker, T = target.sheet ?? target;
  const out = { hit: false, damage: 0, limb: null, down: false, attack: gun.name, heavy: true, dodged: false, parried: false, blocked: false, broke: false, stagger: 0, push: 0, floored: false, side: null, turn: 0, opened: false, shot: true, lethal: !target.spared, part };      // (spared: somebody this cannot happen to is knocked out, src/npc.js PROTECT)
  if (!T.alive) return out;
  A.use?.('guns', 'hit');
  const [lo, hi] = gun.damage, limb = LIMBS.includes(part) ? part : null;
  out.hit = true; out.limb = limb; out.part = part;
  out.damage = T.hurt((lo + (hi - lo) * rnd()) * (part === 'head' ? gun.head : limb ? gun.limb : 1) * (target.caughtOut?.(attacker) || 1), limb, { part, behind: target.behind?.(attacker) });
  // (A round in an arm or a leg puts that limb out of use at once: a limp, or a spoiled aim and slower fists.)
  if (limb) T.cripple?.(limb);
  out.down = !T.alive; out.stagger = gun.stagger; out.push = 0.25; out.gore = gun.gore || 0;
  return out;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * How well `attacker`'s blow comes off against `target` (0..1), by skill and by how nimble the other is. Until D-135 it was
 * the chance that a blow landed at all: now a blow that reaches lands (Matt's card, Dec 24: "If it reaches, it lands"), unless it
 * is blocked or they get out of its way where you can see it, and this is a share of its strength. Yours are always at full
 * strength: your Melee skill makes them harder, quicker and less tiring instead (hitPower, `quick`).
 */
export function hitChance(attacker, target) {
  const A = attacker.sheet ?? attacker, T = target.sheet ?? target;
  const dodge = T.alive ? (T.attributes.agility - 5) * 0.03 * [1, 0.6, 0.2][T.hurtLegs] : 0;
  return clamp(FIGHT.hitBase + (A.skills.melee - 15) / 120 - dodge, 0.3, 0.97);
}

/** How much harder or softer than the attack's own damage this attacker hits (1 is as written). */
export function hitPower(attacker) {
  const A = attacker.sheet ?? attacker;
  return (0.7 + A.attributes.strength * 0.06) * (0.85 + A.skills.melee / 200) * [1, 0.8, 0.6][A.hurtArms] * (STAMINA.weak + (1 - STAMINA.weak) * (A.fresh ?? 1));
}

/** What Melee skill does to the time a blow takes and the stamina it costs (1: as a beginner; a share of it with more). */
export const quick = (attacker) => clamp(1 - ((attacker.sheet ?? attacker).skills.melee - 15) / 340, 0.75, 1.04);
/**
 * One blow. Returns { hit, damage, limb, down, attack, dodged, parried, blocked, ... }: damage is what was taken
 * after the guard and armour; limb is the arm or leg it landed on (or null: the body); down is true when it took the
 * target's last health; broke is true when a guard with no stamina behind it gave way; side is where it was aimed.
 * Using Melee trains it. rnd: a random number source (tests pass their own). how: an aimed blow (side: a key of
 * SIDES) and a combination's bonus (power, stagger, floors, opens).
 */
export function strike(attacker, target, attack, rnd = Math.random, how = null) {
  const A = attacker.sheet ?? attacker, T = target.sheet ?? target;
  const S = how?.side ? SIDES[how.side] : null;
  const out = { hit: false, damage: 0, limb: null, down: false, attack: attack.name, heavy: !!attack.heavy, dodged: false, parried: false, blocked: false, broke: false, stagger: 0, push: 0, floored: false, side: how?.side || null, turn: S?.turn || 0, opened: false, weapon: attack.weapon || null, blade: !!attack.blade, chop: !!attack.chop, stab: !!attack.stab && (how?.side === 'head' || how?.side === 'body'), soft: !!attack.soft, clash: false };
  if (!A.alive || !T.alive) return out;
  let def = target.defence?.(attacker, attack) || null; const open = !!target.open;
  if (!attack.certain) A.use?.('melee', 'blow');
  if (def === 'dodge') { out.dodged = true; return out; }
  if (def === 'parry') { out.parried = true; attacker.onParried?.(target); return out; }
  // (Someone on the ground cannot get out of the way: `helpless`.)
  // A guard is held up with stamina: each blow it takes costs some, and with none left it gives way.
  if (def === 'block' && !attack.harmless && T.spend) {
    if (T.stamina <= 0) { def = null; out.broke = true; } else T.spend(STAMINA.blockCost[attack.heavy ? 1 : 0] * (T.perk?.('solicitors') ? PERK.solicitors : 1));
  }
  const [lo, hi] = attack.damage;
  out.hit = true;
  out.blocked = def === 'block';
  // (A guard is two forearms: what gets through it lands on an arm more often than not. An aimed blow goes where
  // it was aimed: one to the body never lands on a limb, one to the head now and then on an arm thrown up.)
  out.limb = how?.limb !== undefined && !out.blocked ? how.limb
    : out.blocked ? (rnd() < 0.6 ? (rnd() < 0.5 ? 'leftArm' : 'rightArm') : null)
    : S ? (how.side !== 'body' && rnd() < 0.25 ? (rnd() < 0.5 ? 'leftArm' : 'rightArm') : null)
    : rnd() < FIGHT.limbChance ? LIMBS[Math.floor(rnd() * LIMBS.length) % LIMBS.length] : null;
  let power = (lo + (hi - lo) * rnd()) * (attack.certain ? 1 : hitPower(attacker) * (attacker.sure || open || target.helpless ? 1 : hitChance(attacker, target))) * (open ? FIGHT.openPower : 1) * (S?.damage ?? 1) * (how?.power ?? 1) * (attack.harmless ? 1 : target.caughtOut?.(attacker) || 1);
  // (Steel on steel: `clash`. A bare arm stops less of it.)
  out.clash = out.blocked && !!attack.weapon && !!target.wields && !attack.soft && target.wields !== 'limb';
  if (out.blocked) power *= Math.max((attack.weapon && !target.wields ? FIGHT.bare : FIGHT.block)[attack.heavy ? 1 : 0], attack.round ? FIGHT.round : 0);
  if (attack.weapon) power *= attacker.keen ?? 1;                             // (worn: src/wear.js)
  // (What is worn where it lands: a hook goes to the head, as a straight does. D-148.)
  out.damage = attack.harmless ? 0 : T.hurt(power, out.limb, { part: S && how.side !== 'body' ? 'head' : 'body', club: !attack.blade && !attack.chop && !attack.stab && attack.name !== 'bite', behind: target.behind?.(attacker) });
  if (S?.wind && T.spend) T.spend(S.wind * (out.blocked ? 0.5 : 1));           // a blow to the body takes their wind
  out.down = !T.alive;
  // (Beaten down with a weapon they are knocked out. The last of somebody's health taken while they are on the ground is their
  // life: unless they are somebody this cannot happen to, `spared`.)
  if (out.down && attack.finishes && (attack.blade || target.lying) && !target.spared && !attacker.gentle) out.lethal = true;
  const reel = (S?.stagger ?? 1) * (how?.stagger ?? 1);
  out.stagger = (out.blocked ? (attack.heavy ? attack.stagger * 0.5 : 0) : attack.stagger) * reel;
  out.push = out.blocked ? attack.push * (attack.heavy ? 0.6 : 0.25) : attack.push;
  out.floored = (!!attack.floors || !!how?.floors) && !out.blocked && !out.down;
  out.opened = (!!how?.opens || !!attack.opens) && !out.blocked && !out.down;
  // (How bloody: what the attack says, and the last blow of a combination draws blood whatever it was.)
  out.gore = out.blocked || attack.harmless ? 0 : Math.max(attack.gore || 0, how?.power > 1 ? 0.35 : 0);
  return out;
}

/**
 * A weapon brought down on somebody lying knocked out (D-133): it kills. Who cannot be killed (`spared`) stays out that
 * much longer. Returns what `strike` returns, with `finish: true`.
 */
export function finish(attacker, target, attack) {
  const spared = !!target.spared, A = attacker.sheet ?? attacker; A.use?.('melee', 1);
  return { hit: true, damage: spared ? 0 : Math.max(0, (target.sheet ?? target).health), limb: null, down: true, attack: attack.name, heavy: !!attack.heavy, dodged: false, parried: false, blocked: false, broke: false, stagger: 0, push: 0, floored: false,
    side: null, turn: 0, opened: false, weapon: attack.weapon || null, blade: !!attack.blade, chop: !!attack.chop, stab: !!attack.stab, clash: false, gore: Math.max(0.6, attack.gore || 0), lethal: !spared, finish: true };
}

/**
 * Your own blow knocked aside by somebody who can fight (D-136; Matt, Dec 24: "especially the guard and anyone else who is a fighter like the
 * rangers. Normal townsfolk don't need to necessarily unless they're one of the more aggressive ones").
 *   trade, drifter, hot  how often: somebody who fights for a living (`fighter: true` on the person: guards and Rangers, from the day they are in),
 *                        the drifter, and townsfolk whose nerve is over `over` (about one in five). Everybody else never does. Their Melee adds (skill / 400).
 *   heavy, bare, tired   times that against a heavy blow, against a weapon with nothing in their own hands, and out of breath
 *   again                times that when the blow comes from the same side as your last
 *   ready                seconds before it lands from which their arm is out to it; answer: seconds after which their own comes back at you
 *   cool                 seconds before you can throw another; long: seconds the whole movement of an arm that parries takes
 */
export const PARRY = { trade: 0.38, drifter: 0.26, hot: 0.15, over: 0.74, heavy: 0.5, bare: 0.5, tired: 0.3, again: 1.6, ready: 0.12, answer: 0.14, cool: 0.7, long: 0.42 };

/** kill: how much of a beating somebody out cold can take from bare hands before it kills them (about six punches). */
export const BEAT = { kill: 42 };
/**
 * A fist on somebody lying knocked out (D-136; Matt's card, Dec 24: "Enough punches kill"). Until then a fist went through them. It adds up
 * (`target.beaten`, forgotten when they come round); who cannot be killed (`spared`) is only out for longer. Returns what `finish` returns.
 */
export function beat(attacker, target, attack, rnd = Math.random) {
  const A = attacker.sheet ?? attacker, [lo, hi] = attack.damage, hurt = (lo + (hi - lo) * rnd()) * hitPower(attacker); A.use?.('melee', 1);
  target.beaten = (target.beaten || 0) + hurt; const lethal = target.beaten >= BEAT.kill && !target.spared;
  return { hit: true, damage: hurt, limb: null, down: true, attack: attack.name, heavy: !!attack.heavy, dodged: false, parried: false, blocked: false, broke: false, stagger: 0, push: 0, floored: false,
    side: null, turn: 0, opened: false, weapon: null, clash: false, gore: attack.heavy ? 0.45 : 0.25, lethal, finish: true };
}

/**
 * Things thrown (D-091; Matt: "a small amount of damage or a small chance of knocking people down or out. If I throw
 * an object at someone's legs while they're running away they should fall and trip").
 *   base, hard, most   how hard a thing of `lb` pounds lands at `speed` m/s: base + sqrt(lb) x speed x hard, up to
 *                      most. A mug at a throw's 10 m/s is about 4, a jug 6, a crate at 7 m/s 13 (a punch is 5 to 9).
 *   floors             [from, each, most]: the chance it knocks them off their feet is (hard - from) x each, never
 *                      under 0.03 nor over most. out: the share of those, on the head, that knock them out instead.
 *   trip               the chance a thing on the legs of someone running brings them down (running: faster than
 *                      tripSpeed m/s).
 */
export const THROWN = { base: 1.5, hard: 0.3, most: 16, floors: [3, 0.035, 0.5], out: 0.5, trip: 0.85, tripSpeed: 2.2 };
/** How hard a thrown thing lands (the top of its damage). */
export const thrownHard = (lb, speed) => clamp(THROWN.base + Math.sqrt(lb) * speed * THROWN.hard, 2, THROWN.most);
/**
 * A thrown thing of `lb` pounds arrives on `target` at `speed` m/s, on `part` of them ('head', 'body' or a limb),
 * thrown by `attacker`. It always lands (what is counted is what was seen) and never kills: whoever it takes the
 * last health from is knocked out. Returns what strike returns, with thrown: true, part, and: tripped (it took the
 * legs from under someone running: they fall forward), floored (knocked off their feet), out (knocked out).
 */
export function thrownStrike(attacker, target, lb, speed, part = 'body', rnd = Math.random) {
  const hard = thrownHard(lb, speed), T = target.sheet ?? target;
  const res = strike(attacker, target, { ...ATTACKS.thrown, damage: [hard * 0.6, hard], stagger: 0.25 + Math.min(0.5, hard * 0.04), push: Math.min(0.9, 0.1 + hard * 0.05) }, rnd, { limb: LIMBS.includes(part) ? part : null });
  res.thrown = true; res.part = part; res.hard = hard;
  if (!res.hit || res.down || !T.alive) return res;
  const leg = part === 'leftLeg' || part === 'rightLeg', chance = clamp((hard - THROWN.floors[0]) * THROWN.floors[1], 0.03, THROWN.floors[2]);
  if (leg && (target.speed ?? 0) > THROWN.tripSpeed && rnd() < THROWN.trip) res.tripped = res.floored = true;
  else if (rnd() < chance) { if (part === 'head' && rnd() < THROWN.out) res.out = true; else res.floored = true; }
  return res;
}

/** True when a blow from `by` comes at `target` from in front of where it faces (`yaw`, the way three.js turns:
 *  facing +z at 0), so its guard can stop it. */
export function inFront(target, yaw, by) {
  const t = target.fightPos(_a), b = by.fightPos(_d);
  const want = Math.atan2(b.x - t.x, b.z - t.z), d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
  return Math.abs(d) < FIGHT.guardArc;
}

/** The gap between two fighters' surfaces, by the rule's widths (metres, along the ground). */
export function gap(a, b) {
  const pa = a.fightPos(_a), pb = b.fightPos(_d);
  return Math.hypot(pa.x - pb.x, pa.z - pb.z) - (a.fightRadius ?? 0.35) - (b.fightRadius ?? 0.35);
}

const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3();

/** True when `a`'s body is within `reach` of `b`'s surface (flat distance; fights are on the ground). */
export function inReach(a, b, reach) {
  const pa = a.fightPos(_a), pb = b.fightPos(_d);
  return Math.hypot(pa.x - pb.x, pa.z - pb.z) <= reach + (a.fightRadius ?? 0.35) + (b.fightRadius ?? 0.35) && Math.abs(pa.y - pb.y) < 1.6;
}

/**
 * Who a blow that `attacker` aims from `from` along `dir` (a unit vector: the player's line of sight) would land
 * on: the nearest living fighter in `fighters` that is within `reach` (the same test as for everyone, inReach) and
 * that the line passes through.
 */
export function targetAlong(fighters, attacker, from, dir, reach) {
  let best = null, bestAt = Infinity;
  for (const f of fighters) {
    if (f === attacker || !f.sheet?.alive || f.untouchable || !inReach(attacker, f, reach)) continue;
    f.fightPos(_p);
    _d.subVectors(_p, from);
    const along = _d.dot(dir), r = f.fightRadius ?? 0.35;
    if (along < 0) continue;
    // how far the line passes from the body's middle (people are tall: allow more up and down than sideways)
    const ox = _d.x - dir.x * along, oy = _d.y - dir.y * along, oz = _d.z - dir.z * along, tall = f.fightTall ?? r;
    if (Math.hypot(ox, oz) > r + 0.1 || Math.abs(oy) > tall + 0.1) continue;
    if (along < bestAt) { best = f; bestAt = along; }
  }
  return best;
}

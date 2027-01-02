// Skills that grow, and the perks they give (phase 4, build 9, D-161; Matt's cards of Dec 21 and 24, Jan 1 and 2). Every ten points of a skill, from twenty, is one pick
// from that skill's own list: nine lists, 52 perks (Survival's waits for hunting and cooking). A pick is for good. Three more moves are shown to you by people
// (src/lessons.js). What is said of each is the Story chat's (src/data/perks.json); what each one does is the numbers in PERK, and is done where the thing itself is
// done: whoever asks, asks the sheet (`sheet.perk('pool')`), and nobody but you has any.
import WORDS from './data/perks.json';

export { WORDS as PERK_WORDS };
/** A pick at this much of a skill, and every so much after it. */
export const PICKS = { from: 20, every: 10 };
/**
 * What using a skill teaches you (src/character.js `use`): Matt's card, Jan 2: "About an hour" of using one for its first perk, and about seventeen for all six. Each number is how much
 * one use counts for; a beginner needs 170 of it for the first perk.
 * guns      a round that lands on somebody. melee: a blow thrown at somebody
 * sneak     a creeping step with somebody near enough to have half an eye on you, a thing out of a pocket, somebody taken from behind
 * lockpick  a lock opened, by how hard it is; a pick broken. speech: a check tried (once for each thing you say in a talk)
 * barter    a deal you argued for: to begin with, for each Betty of it, for each you got it down by, and the most; and one you did not
 * medicine  somebody else bandaged, and yourself. repair: fixing, to begin with and for each hundredth put right; taking a thing apart
 * survival  a bite, and a night on the ground. athletics: a metre run, swum and climbed; a dodge
 */
export const GROW = {
  guns: { hit: 4 }, melee: { blow: 1.7 }, sneak: { step: 0.2, pocket: 7, taken: 14 }, lockpick: { easy: 20, medium: 36, hard: 64, broke: 4 }, speech: { check: 20 },
  barter: { check: 20, argued: 6, worth: 0.8, down: 2, most: 30, plain: 1, plainWorth: 0.15 }, medicine: { other: 30, self: 16 }, repair: { begin: 6, each: 0.7, apart: 12 },
  survival: { bite: 1, rough: 15 }, athletics: { run: 0.02, swim: 0.06, climb: 0.1, dodge: 0.5 },
};
/** What an hour of leaning on a skill is taken to be (the clean sums are in tools/checks/perks.mjs): how many of each use. */
export const HOUR = {
  guns: { hit: 42 }, melee: { blow: 100 }, sneak: { step: 300, pocket: 8, taken: 4 }, lockpick: { easy: 2, medium: 2, hard: 1, broke: 4 }, speech: { check: 9 }, medicine: { other: 3, self: 5 },
  repair: { begin: 6, each: 190 }, athletics: { run: 6700, swim: 250, climb: 40, dodge: 30 },
};
/**
 * What each perk does, in numbers. (A share is of the time, the breath or the distance it was.)
 * norush    how fast time goes while you aim, the breath a real second of it takes, the share of it you must have back before the next, and how fast it comes on
 * nowaiting how fast you load. seated: what is left of the shake in your aim, and of the spread, crouched. moving: what walking does to it. firstcome, gentlyused: straight
 * extended  the moment to parry. sender: the time of your answer. solicitors: the breath a blow on your guard takes
 * quiet     how far a crouched step carries. finders: how fast your fingers go. outofsight: seconds, and how many places they look into fewer; shuttle: your pace with a body, and its noise
 * reachout  metres further off. grass: metres at which they have walked into you
 * room      how much wider the right spot is, times and degrees more. handle: how often it holds. listen: degrees from the right spot that it ticks within, and degrees between ticks. disturb: how far it is heard
 * again     days. moment. mistake: days, and the most a thing can be worth to be something small. wise: how much easier, and what it does to a secret coming out. happyhour. discount: of a fine
 * warmer    a share of the price either side of the lowest. patience: offers more. pockets: times their money. noquestions: the share of its worth he gives. usual: of the price. vintage: the share of what wear takes off that is still taken off
 * prompt, better, waste, never   how long it takes; how much it heals; how often it is kept; all the way. kitchen: how fast they pass. beauty: how much you heal
 * little, built, buytwo          how much a kit mends; how fast it wears after; how often it is kept
 * norunning, pardon, upnatem, baggage, stairs, pool   breath; breath; how fast; pounds; of the harm; breath
 */
export const PERK = {
  norush: { slow: 0.35, breath: 17, again: 0.3, ease: 9 }, nowaiting: 1.5, seated: [0.15, 0.6], moving: 0.5,
  extended: 1.6, sender: 0.5, solicitors: 0.5,
  quiet: 0.5, finders: 1.5, outofsight: { secs: 0.55, fewer: 2, chase: 0.55 }, shuttle: { pace: 1, noise: 0.25 }, reachout: 0.95, grass: 0.95,
  room: [1.35, 1.5], handle: 0.5, listen: [6, 2.5], disturb: 0.5,
  again: 1, mistake: { days: 7, worth: 6 }, wise: { easier: 15, talks: 0.4, later: 2 }, discount: 2 / 3,
  warmer: 0.07, patience: 2, pockets: 1.5, noquestions: 0.5, usual: 2 / 3, vintage: 0.2,
  prompt: 0.5, better: 1.5, waste: 1 / 3, kitchen: 2, beauty: 2,
  little: 1.5, built: 0.5, buytwo: 1 / 3,
  norunning: 2 / 3, pardon: 0.5, upnatem: 2, baggage: 30, stairs: 0.5, pool: 0,
};
/** The moves people show you, and the skill whose page they stand on. Royce's waits for Royce. */
export const SHOWN = ['nola', 'gus', 'royce'];

/** A skill's own list, by name. */
export const listOf = (skill) => Object.keys(WORDS.skills[skill] || {});
/** Which skill a perk is of. */
export const skillOf = (id) => Object.keys(WORDS.skills).find((s) => id in WORDS.skills[s]) || null;
/** How many picks a skill has earned so far. */
export const earned = (sheet, skill) => Math.max(0, Math.floor((sheet.skills[skill] - PICKS.from) / PICKS.every + 1e-6) + 1);
export const taken = (sheet, skill) => listOf(skill).filter((id) => sheet.perk(id)).length;
/** How many there are to pick just now; `owed`: how many would be, if the list were longer (Survival's, while it is empty). */
export const waiting = (sheet, skill) => Math.max(0, Math.min(earned(sheet, skill), listOf(skill).length) - taken(sheet, skill));
export const owed = (sheet, skill) => Math.max(0, earned(sheet, skill) - taken(sheet, skill));
/** What the skill has to come to for the next pick, or null if the list is done with. */
export const nextAt = (sheet, skill) => { const n = earned(sheet, skill), L = listOf(skill).length; return L && n >= L ? null : PICKS.from + n * PICKS.every; };
/** Take one, for good. Returns whether it could be. */
export function takePerk(sheet, id) { const s = skillOf(id); if (!s || sheet.perk(id) || waiting(sheet, s) < 1) return false; (sheet.perks ??= new Set()).add(id); return true; }

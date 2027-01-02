// What you did in the ten years you were gone (phase 4, build 9, D-161; the six are the Story lock's of Dec 19, and what each gives is Matt's card of Dec 25 and the numbers he
// saw on Jan 2). Two skills far enough along for a first perk in each, money that fits, one thing you brought home, the clothes you came in, replies of your own, and what the
// older people in town remember of you as a kid. Chosen first of all on a new game (src/creator.js); a game begun before there were any is asked once (src/bgpage.js).
// The words are src/data/backgrounds.json. It is kept on your sheet (`sheet.background`).
import WORDS from './data/backgrounds.json';
import { PICKS } from './perks.js';
import { SKILLS } from './character.js';

export { WORDS as BACKGROUND_WORDS };
/** head: points each of the two skills is ahead by, and never less than a first perk's worth. kid: real seconds a line of them rests; older: who in town is old enough to remember you (by name; of the rest, whoever is drawn old). */
export const BACKGROUND = { head: 5, older: ['odessa', 'eli', 'lottie', 'amos', 'hester', 'corwin', 'gus', 'verna', 'marguerite'] };
/** skills: the two; money: Betties; look: what you came home in, and wears: what else of yours you have on. */
export const SIX = {
  deckhand: { skills: ['athletics', 'barter'], money: 35, look: { top: 'sweater', bottom: 'canvas' }, wears: ['knit_cap'] },
  guard: { skills: ['guns', 'melee'], money: 45, look: { top: 'coat', bottom: 'denim' }, wears: ['work_gloves'] },
  salvager: { skills: ['repair', 'lockpick'], money: 25, look: { top: 'jacket', bottom: 'wool' }, wears: ['work_gloves'] },
  medic: { skills: ['medicine', 'speech'], money: 30, look: { top: 'sweater', bottom: 'denim' }, wears: [] },
  trapper: { skills: ['survival', 'sneak'], money: 15, look: { top: 'jacket', bottom: 'patched' }, wears: ['knit_cap'] },
  gambler: { skills: ['speech', 'barter'], money: 60, look: { top: 'shirt', bottom: 'denim' }, wears: ['flat_cap'] },
};
export const nameOfBackground = (id) => WORDS.six[id]?.name || '';
/**
 * You were `id` from here on. whole: a new game, which gives the money and what else you had on too; a game that was begun before there were any keeps its own.
 */
export function begin(sheet, id, whole = false) {
  const B = SIX[id]; if (!B || sheet.background) return false; sheet.background = id;
  for (const s of B.skills) if (SKILLS.includes(s)) sheet.skills[s] = Math.max(PICKS.from, sheet.skills[s] + BACKGROUND.head);
  sheet.add(WORDS.six[id].thing, 1);
  if (whole) { sheet.money = B.money; for (const k of B.wears) { sheet.add(k, 1); sheet.equip(k); } }
  return true;
}
/** What only you can say to somebody: [{ you, say }], by who they are. fits(who, id): whether it makes sense just now. */
export const repliesTo = (sheet, who) => (sheet.background ? WORDS.six[sheet.background].replies.filter((r) => r.to === who) : []);
export const kidLine = (sheet) => (sheet.background ? WORDS.six[sheet.background].kid : null);

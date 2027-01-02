// What your skills and your past give you outside any one thing (phase 4, build 9, D-161): the notice when a pick is earned, a second try at something you said, what people let go of
// once, what only somebody who did what you did can say, and what the older people in town remember of you as a kid. What each perk does to fighting, locks, prices and the rest is where
// those are. Kept in the save under `memory.perks`: told { skill: picks the notice has been for }, again (the day you last said it another way), once (the game minute somebody last let
// something go), kid (the minute your line was last said, and by whom), warm { id: 1 } who has had your own reply.
import { clock } from './clock.js';
import { BACKGROUND, BACKGROUND_WORDS as B, kidLine, nameOfBackground, repliesTo } from './background.js';
import { PERK, PERK_WORDS as W, earned, listOf, waiting } from './perks.js';
import { keyOf } from './witness.js';

/** kid: game days a line of them rests; fond: what having had your own word with somebody is worth in a check with them after */
export const LEARNED = { kid: 3, fond: 0.05 };
/** memory(): save.memory; slip(kind, vars); nameOf(skill); tone(n): how they take you; fits(n, background): whether your own reply to them makes sense where they are; random. */
export function makeLearned({ player, memory, slip, nameOf, fits = () => true, tone = () => 'neutral', random = Math.random }) {
  const M = () => { const m = (memory().perks ??= {}); m.told ??= {}; m.warm ??= {}; m.kids ??= {}; return m; }, S = () => player.sheet, who = (n) => n.person?.id || (n.gunman ? 'drifter' : null);
  const old = (n) => (n.person ? BACKGROUND.older.includes(n.person.id) : !n.gunman && !n.kindName && !n.sister && /grey|white|silver/.test(`${n.look?.hair || ''} ${n.look?.head || ''}`));
  const api = {
    LEARNED, state: M,
    /** A few times a second: a pick earned is told of once (never for a list with nothing on it yet). */
    tick() { const m = M(); for (const k of Object.keys(S().skills)) { if (!listOf(k).length) continue; const n = Math.min(earned(S(), k), listOf(k).length); if (n > (m.told[k] || 0) && waiting(S(), k) > 0) { m.told[k] = n; slip('perk', { Skill: nameOf(k) }); return k; } if (n > (m.told[k] || 0)) m.told[k] = n; } return null; },
    /** Somebody has shown you a move: src/lessons.js. */
    shown(move) { (S().perks ??= new Set()).add(move); slip('move', { move: W.taught[move][0] }); },
    /** Please Try Again: once a day (src/talk.js). */
    again: { ready: () => S().perk('again') && M().again !== clock.day, use: () => { M().again = clock.day; } },
    /** Honest Mistake: what somebody says as they let something small go, once in so many days; or null (src/caught.js, src/watch.js). */
    forgive(n) { const m = M(); if (!S().perk('mistake') || n.gunman || (m.once != null && clock.total - m.once < PERK.mistake.days * 1440)) return null; m.once = Math.round(clock.total); const any = W.mistake.any; return W.mistake[who(n)] || any[Math.floor(random() * any.length)]; },
    /** What only you can say to them, for src/talk.js `extra`. Said, they think a little better of you (`fond`). */
    replies(n) {
      const id = who(n), g = S().background; if (!id || !g || !fits(n, g) || (tone(n) === 'cold' && !S().perk('moment'))) return [];      // (somebody cold with you keeps to the work in hand)
      return repliesTo(S(), id).map((r) => ({ you: r.you, say: r.say, tag: nameOfBackground(g), low: true, topic: true, do: [() => { M().warm[id] = 1; }] }));
    },
    fond: (n) => (M().warm[who(n)] ? LEARNED.fond : 0),
    /** The line somebody older has for you as you come by, or null: each of them says it once, and it rests between. */
    remembers(n) { const t = kidLine(S()), m = M(), k = keyOf(n); if (!t || !old(n) || m.kids[k] || (m.kid != null && clock.total - m.kid < LEARNED.kid * 1440)) return null; m.kid = Math.round(clock.total); m.kids[k] = 1; return t; },
    isOld: old, words: B,
  };
  return api;
}

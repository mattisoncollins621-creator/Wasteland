// Lines said in passing (phase 4, build 2, D-125): the water's and the fire's, and the place for every other short
// line of phase 4 as its build comes. The words are the plan document's Phase 4 words tab, word for word
// (src/data/barks.json, docs/STORY.md). Its rules are kept here:
//   a joke rests: once a line has been heard it is not heard again for three game days; if everything that fits is
//   resting, the plainest one is used; an "Out of the water" line of one of the fifteen is said once in the whole game;
//   some lines are only for the cold months; Odessa says nothing with a swear word in it.
// Only what the player can hear is said: somebody too far off says nothing, and the line is not spent on them. Lines do
// not talk over each other: each waits for the one before, and one that has waited too long is left unsaid.
import { clock, DAY_MINUTES } from './clock.js';
import { mouthFor } from './talk.js';
import WORDS from './data/barks.json';

/** hear: metres a line carries to the player; gap: seconds from one line to the next, `each` more for each letter;
 *  late: seconds a line may wait its turn; show: seconds it stays on the screen [least, each letter]. */
export const BARKS = { hear: 25, gap: 1.1, each: 0.03, late: 4.5, show: [2.2, 0.05] };
export { WORDS as BARK_WORDS };
/** Only what is between quote marks is said aloud: the rest is what they do. */
export const aloud = (text) => (String(text).match(/“[^”]*”/g) || []).join(' ');

/**
 * save; player; show(n, text, ms): puts a line on the screen (n: who says it, or null: you, to yourself); cold():
 * whether it is a cold month (act one is late in the fall); busy(): something else is being told on the screen, to be read first.
 */
/** Those who never swear (part 3 of the words): a line with a swear word in it is not for them. */
const CLEAN = new Set(['odessa', 'amos', 'faye', 'hester', 'price', 'verna']);
export function makeBarks({ save, player, show, busy = null, cold = () => true, random = Math.random }) {
  const mem = () => { const m = (save.memory ??= {}); m.said ??= {}; m.own ??= []; return m; };
  const days = () => clock.total / DAY_MINUTES, resting = (L) => { const t = mem().said[L.text]; return t != null && days() - t < WORDS.rest && days() >= t; };
  let queue = [], free = 0, now = 0;
  const near = (n) => { const p = n?.obj?.position; return !n || (!n.gone && Math.hypot(p.x - player.pos.x, p.z - player.pos.z) < BARKS.hear); };
  const suits = (L, n) => (!L.cold || cold()) && !(L.swears && CLEAN.has(n?.person?.id));
  const put = (n, L, { after = 0, late = BARKS.late, alive = null } = {}) => { queue.push({ n, L, at: now + after, late, alive }); return L; };
  const api = {
    WORDS, busy, put, resting: (text) => resting({ text }) || queue.some((q) => q.L.text === text), get waiting() { return queue.length; }, last: null, log: [],
    /** The line of `group` that `n` would say now, or null. strict: nothing at all while it all rests; not: none with
     *  this word in it (nobody calls for the harbor where there is none); fits(L): only those it says yes to. */
    pick(group, n = null, o = {}) {
      const all = WORDS[group].filter((L) => suits(L, n) && !(o.not && L.text.includes(o.not)) && !(o.fits && !o.fits(L)) && !queue.some((q) => q.L === L)), up = all.filter((L) => !resting(L));
      return up.length ? up[Math.floor(random() * up.length)] : o.strict ? null : all.find((L) => L.plain) || null;
    },
    /** `n` says a line of `group` (after `after` seconds, when it is their turn). Returns it, or null. */
    say(group, n = null, o = {}) { if (!near(n)) return null; const L = api.pick(group, n, o); return L ? put(n, L, o) : null; },
    /** The one line of their own a named person has about the water, the first time (cold ones only in the cold months). */
    own(id, n, o = {}) { const L = WORDS.own[id]; if (!L || mem().own.includes(id) || !suits(L, n) || !near(n)) return null; mem().own.push(id); return put(n, L, { late: 8, ...o }); },
    /** Whether it has been said already today. */
    today(text) { const t = mem().said[text]; return t != null && Math.floor(t) === Math.floor(days()); },
    /** A line that has been read somewhere else (a dark screen) rests as if it had been said. */
    heard(L) { mem().said[L.text] = Math.floor(days() * 1000) / 1000; },
    hasOwn: (id) => !!WORDS.own[id], saidOwn: (id) => mem().own.includes(id),
    /** Nothing more from the place you have just left. */
    clear() { queue = []; free = 0; },
    tick(dt) {
      now += dt; if (!queue.length || now < free || api.busy?.()) return;
      queue = queue.filter((q) => now - q.at < q.late && !(q.at <= now && q.alive && !q.alive()));
      const i = queue.findIndex((q) => q.at <= now); if (i < 0) return;
      const { n, L } = queue.splice(i, 1)[0]; if (n && !near(n)) return;
      api.heard(L);
      for (const k of Object.keys(mem().said)) if (days() - mem().said[k] >= WORDS.rest) delete mem().said[k];
      api.shownAt = performance.now(); show(n, L.text, (BARKS.show[0] + L.text.length * BARKS.show[1]) * 1000); if (n) n.say?.(mouthFor(aloud(L.text)));
      free = now + BARKS.gap + L.text.length * BARKS.each; api.last = { who: n?.person?.id || (n?.gunman ? 'drifter' : n ? 'f' + n.index : 'you'), text: L.text }; api.log.push(api.last); if (api.log.length > 60) api.log.shift();
      if (L.then && api.answer) { const m = api.answer(n); if (m) put(m, { text: L.then }, { after: 0.4 }); }
    },
  };
  return api;
}

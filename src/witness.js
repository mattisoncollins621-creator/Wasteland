// Witnesses, memory, and who is dead (phase 1 step 5b, D-080; Matt's card: "Run, and remember it").
// A crime is the player attacking or killing someone who meant them no harm. Whoever sees it (src/senses.js) is a
// witness: they run, they know, and unless they are stopped within a few seconds they tell (npc.js WITNESS.tell),
// and then the word is out: everyone in Goodhaven knows, for `days`. Someone who knows wants nothing to do with
// you: no talk, no work. With no witness left to tell, nobody knows. Guards, fines and jail come with step 6.
// Kept in the save (save.memory): the word, which of the six know, who is dead for good, and the drifter.
import { clock } from './clock.js';

/** days: how many game days the town remembers each kind of crime. again: seconds before hitting the same person
 *  again counts as a new crime (one beating is one crime). */
export const MEMORY = { days: { assault: 3, killing: 7 }, again: 25 };
const worse = (a, b) => (a === 'killing' || b === 'killing' ? 'killing' : a || b);

export function makeWitness({ save, say, area }) {
  const M = save.memory ??= {};
  M.word ??= null; M.knows ??= {}; M.dead ??= { named: [], fillers: [] }; M.drifter ??= { dead: false, health: null, loaded: 6 };
  const fresh = (m) => !!m && clock.day - m.day < MEMORY.days[m.kind];
  const api = {
    state: M,
    /** The player has attacked ('assault') or killed ('killing') `victim`, who had done them no harm. */
    crime(kind, victim) {
      const A = area(); if (!A) return null;
      const now = performance.now();
      if (kind === 'assault' && victim && now - (victim.wrongedAt || -1e9) < MEMORY.again * 1000) return null;
      if (victim) victim.wrongedAt = now;
      const seen = A.witnesses(victim);
      for (const n of seen) { n.witness(kind); if (n.person) M.knows[n.person.id] = { kind: worse(kind, M.knows[n.person.id]?.kind), day: clock.day }; }
      // Whoever you hit knows it was you (if they lived, and were awake to see it coming).
      if (victim && victim.sheet.alive && !victim.gunman) { victim.knows = worse(kind, victim.knows); victim.saw = { kind, tell: 9 }; if (victim.person) M.knows[victim.person.id] = { kind, day: clock.day }; }
      api.last = { kind, seen: seen.length, victim };
      say(seen.length ? `${seen.length === 1 ? 'Someone' : seen.length + ' people'} saw that.` : fresh(M.word) ? '' : 'Nobody saw that.');
      return api.last;
    },
    /** A witness has reached someone and told them: the word is out. */
    told(n, kind) {
      const had = fresh(M.word);
      M.word = { kind: worse(kind, had ? M.word.kind : null), day: clock.day };
      if (!had) say(kind === 'killing' ? 'Word is going round Goodhaven that you killed someone.' : 'Word is going round Goodhaven that you beat someone.', 6000);
    },
    /** What `n` holds against the player right now: 'assault', 'killing' or null. */
    minds(n) {
      if (!n || n.gunman) return null;
      if (fresh(M.word)) return M.word.kind;
      if (n.knows) return n.knows;
      const k = n.person && M.knows[n.person.id];
      return fresh(k) ? k.kind : null;
    },
    /** Someone has died for good. */
    death(n) {
      if (n.gunman) M.drifter.dead = true;
      else if (n.person) { if (!M.dead.named.includes(n.person.id)) M.dead.named.push(n.person.id); }
      else if (!M.dead.fillers.includes(n.index)) M.dead.fillers.push(n.index);
    },
    /** Now and then: what has been long enough ago is let go. */
    tick() {
      if (M.word && !fresh(M.word)) { M.word = null; say('Goodhaven has let it go.', 5000); }
      for (const [id, k] of Object.entries(M.knows)) if (!fresh(k)) delete M.knows[id];
    },
    /** A place has just been built: it is told who is dead, and where to send what it sees. */
    sync(A) { A.deadFillers = new Set(M.dead.fillers); A.onTold = api.told; A.onDeath = api.death; },
  };
  return api;
}

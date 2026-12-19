// Witnesses, memory, and who is dead (phase 1 step 5b, D-080; Matt's card: "Run, and remember it"), and since
// step 6 (D-092) what the town makes of it.
// A crime is the player attacking or killing someone who meant them no harm. Whoever sees it (src/senses.js) is a
// witness: they run, they know, and unless they are stopped within a few seconds they tell (npc.js WITNESS.tell).
// Until step 6 the word was then out and all Goodhaven shunned you for 3 or 7 days. Now a crime that has been told
// lowers your standing with the victim's group and with the townsfolk (src/standing.js), and the people who saw it
// themselves remember it far longer than the town does. With no witness left to tell, nobody knows.
// Small offences (taking or breaking what is someone's, being where you may not, firing a gun in town) count the
// moment someone sees them: nobody has to run and tell.
// How a person treats you is the worse of the two: their group's standing, or what they remember themselves.
// Kept in the save (save.memory): what each person remembers, standing, who is dead for good, and the drifter.
import { clock } from './clock.js';
import { STANDING, groupOf, groupOfId, worseTone } from './standing.js';

/** days: game days each kind of thing stays with someone who saw it or had it done to them (a killing: for good).
 *  rank: which is worse. again: seconds before hitting the same person again counts as a new crime (one beating is
 *  one crime). */
export const MEMORY = { days: { killing: Infinity, assault: 20, theft: 12, slight: 3 }, rank: { slight: 1, theft: 2, assault: 3, killing: 4 }, again: 25 };
/** What each small offence is remembered as. */
const REMEMBERED = { theft: 'theft', broke: 'slight', trespass: 'slight', gunfire: 'slight', pamphlet: 'slight', banner: 'slight' };
const rank = (k) => MEMORY.rank[k] || 0;
const worse = (a, b) => (rank(a) >= rank(b) ? a || b || null : b);
/** The name a person's memories are kept under: one of the six by who they are, anyone else by their number. */
export const keyOf = (n) => (n.person ? n.person.id : 'f' + n.index);

export function makeWitness({ save, say, area, standing }) {
  const M = save.memory ??= {};
  M.word = null;                       // (until step 6: whether the whole town knew. Standing has taken its place.)
  M.knows ??= {}; M.dead ??= { named: [], fillers: [] }; M.drifter ??= { dead: false, health: null, loaded: 6 };
  const fresh = (m) => !!m && clock.day - m.day < (MEMORY.days[m.kind] ?? 0);
  /** `key` remembers a thing of `kind` (what exactly: `what`), unless they already hold something worse. */
  const remember = (key, kind, what = kind) => {
    const had = M.knows[key];
    if (fresh(had) && rank(had.kind) > rank(kind)) return;
    M.knows[key] = { kind, day: clock.day, what };
  };
  const api = {
    state: M,
    /** The player has attacked ('assault') or killed ('killing') `victim`, who had done them no harm. */
    crime(kind, victim, saw = null) {
      const A = area(); if (!A) return null;
      const now = performance.now();
      if (kind === 'assault' && victim && now - (victim.wrongedAt || -1e9) < MEMORY.again * 1000) return null;
      if (victim) victim.wrongedAt = now;
      // (One crime, however many saw it: the first of them to tell is the one that costs you.)
      // (`saw`: who was looking when a shot was fired, taken before its noise sent them running.)
      const seen = saw ? saw.filter((n) => n !== victim && n.sheet?.alive && !n.gone) : A.witnesses(victim), rec = { kind, group: groupOf(victim) || 'town', told: false };
      for (const n of seen) { n.witness(kind); if (n.saw) n.saw.crime = rec; remember(keyOf(n), kind); }
      // Whoever you hit knows it was you (if they lived, and were awake to see it coming).
      if (victim && victim.sheet.alive && !victim.gunman) { victim.knows = worse(kind, victim.knows); victim.saw = { kind, tell: 9, crime: rec }; remember(keyOf(victim), kind); }
      api.last = { kind, seen: seen.length, victim, rec };
      say(seen.length ? `${seen.length === 1 ? 'Someone' : seen.length + ' people'} saw that.` : 'Nobody saw that.');
      return api.last;
    },
    /** A witness has reached someone and told them: it costs you with the victim's group, and with the townsfolk. */
    told(n, kind, saw = null) {
      const rec = saw?.crime || { kind, group: 'town', told: false };
      if (rec.told) return;
      rec.told = true;
      const [own, town] = STANDING.moves[rec.kind] || STANDING.moves.assault;
      say(rec.kind === 'killing' ? 'Word is going round Goodhaven that you killed someone.' : 'Word is going round Goodhaven that you beat someone.', 6000);
      standing.move(rec.group, own);
      if (rec.group !== 'town') standing.move('town', town);
    },
    /**
     * A small offence: 'theft', 'broke' (something owned), 'trespass', 'gunfire'. It counts only if someone sees it
     * (`seen`: who did, or whoever can see the player now), and then at once: standing drops with `group`, those
     * who saw remember, and so does the `owner` it was done to (they are told). lines: [seen, unseen] to say.
     * Returns { kind, seen, moved }.
     */
    offence(what, { group = 'town', owner = null, seen = null, lines = null } = {}) {
      const A = area(); if (!A) return null;
      const who = seen || A.witnesses(), kind = REMEMBERED[what] || 'slight';
      api.last = { kind: what, seen: who.length, group, moved: 0 };
      if (lines) say(who.length ? lines[0] : lines[1]);
      if (!who.length) return api.last;
      for (const n of who) { n.knows = worse(kind, n.knows); remember(keyOf(n), kind, what); }
      if (owner) remember(owner, kind, what);
      api.last.moved = standing.move(group, STANDING.moves[what] || 0);
      return api.last;
    },
    /** One of the six takes something personally ('pamphlet', 'banner': a slight, forgotten in a few days). */
    note(id, what) { remember(id, REMEMBERED[what] || 'slight', what); },
    /** What `n` remembers of the player themselves, the worst of it: 'killing', 'assault', 'theft', 'slight' or null. */
    minds(n) {
      if (!n || n.gunman || !n.sheet) return null;
      const k = M.knows[keyOf(n)];
      return worse(n.knows || null, fresh(k) ? k.kind : null);
    },
    /** How `n` treats the player: 'warm', 'neutral', 'cold' or 'refuse' (null: the drifter, a creature). The worse of
     *  their group's standing and what they remember: a beating or a killing, and they will not talk at all. */
    attitude(n) {
      const g = groupOf(n); if (!g) return null;
      const m = api.minds(n);
      return worseTone(standing.tone(g), rank(m) >= MEMORY.rank.assault ? 'refuse' : m ? 'cold' : null);
    },
    /** The same for one of the six by name, whether or not they are in the place you are in. */
    attitudeOf(id) {
      const k = M.knows[id], m = fresh(k) ? k.kind : null;
      return worseTone(standing.tone(groupOfId(id)), rank(m) >= MEMORY.rank.assault ? 'refuse' : m ? 'cold' : null);
    },
    /** Someone has died for good. */
    death(n) {
      if (n.gunman) M.drifter.dead = true;
      else if (n.person) { if (!M.dead.named.includes(n.person.id)) M.dead.named.push(n.person.id); }
      else if (!M.dead.fillers.includes(n.index)) M.dead.fillers.push(n.index);
    },
    /** Now and then: what was long enough ago is let go (a killing never), and standing creeps back. */
    tick() {
      for (const [id, k] of Object.entries(M.knows)) if (!fresh(k)) delete M.knows[id];
      standing.tick();
    },
    /** A place has just been built: it is told who is dead, and where to send what it sees. */
    sync(A) { A.deadFillers = new Set(M.dead.fillers); A.onTold = api.told; A.onDeath = api.death; },
  };
  return api;
}

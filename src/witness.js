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
const REMEMBERED = { theft: 'theft', broke: 'slight', trespass: 'slight', gunfire: 'slight', pamphlet: 'slight', banner: 'slight', refused: 'slight', scene: 'slight' };
const rank = (k) => MEMORY.rank[k] || 0;
const worse = (a, b) => (rank(a) >= rank(b) ? a || b || null : b);
/** The name a person's memories are kept under: one of the six by who they are, anyone else by their number. */
export const keyOf = (n) => (n.person ? n.person.id : 'f' + n.index);

export function makeWitness({ save, say, area, standing, seen: seenSlip = null }) {
  const M = save.memory ??= {};
  M.word = null;                       // (until step 6: whether the whole town knew. Standing has taken its place.)
  M.knows ??= {}; M.dead ??= { named: [], fillers: [] }; M.drifter ??= { dead: false, health: null, loaded: 6 };
  // (Step 8, D-096.) likes: which of the six think well of the player themselves, whatever their group does.
  // lastWith: the one of the six the player last changed standing or memory with (Lottie's gossip is about them).
  const more = () => { M.likes ??= {}; M.dead.byPlayer ??= []; return M; };
  const SIX = new Set(['odessa', 'faye', 'lottie', 'amos', 'junie', 'eli']), FACE = { council: 'odessa', cult: 'faye' };
  const touched = (id) => { if (SIX.has(id) && id !== 'lottie') M.lastWith = id; };
  const fresh = (m) => !!m && clock.day - m.day < (MEMORY.days[m.kind] ?? 0);
  /** `key` remembers a thing of `kind` (what exactly: `what`), unless they already hold something worse. */
  const remember = (key, kind, what = kind) => {
    const had = M.knows[key];
    if (fresh(had) && rank(had.kind) > rank(kind)) return;
    M.knows[key] = { kind, day: clock.day, what }; touched(key);
  };
  const api = {
    state: M,
    /** The player has attacked ('assault') or killed ('killing') `victim`, who had done them no harm. */
    // (`cruel`: they had given up and were asking for their life: D-137.)
    crime(kind, victim, saw = null, calm = false, cruel = false) {
      const A = area(); if (!A) return null;
      const now = performance.now();
      if (kind === 'assault' && victim && now - (victim.wrongedAt || -1e9) < MEMORY.again * 1000) return null;
      if (victim) victim.wrongedAt = now;
      if (kind === 'killing' && victim?.person && !more().dead.byPlayer.includes(victim.person.id)) M.dead.byPlayer.push(victim.person.id);
      // (One crime, however many saw it: the first of them to tell is the one that costs you.)
      // (`saw`: who was looking when a shot was fired, taken before its noise sent them running. `calm`: they saw it and
      // will tell of it, but nobody runs for their life from a push into the water: D-125. Or a function that says it of
      // each: some stop to watch a fistfight, D-133.)
      const seen = saw ? saw.filter((n) => n !== victim && n.sheet?.alive && !n.gone) : A.witnesses(victim), rec = { kind, group: groupOf(victim) || 'town', told: false, push: calm === true, cruel: cruel === 'bled' ? false : cruel, bled: cruel === 'bled', by: seen }; if (victim) victim.crimeRec = rec;
      for (const n of seen) { n.witness(kind, typeof calm === 'function' ? calm(n) : calm); if (n.saw) n.saw.crime = rec; remember(keyOf(n), kind); }
      // Whoever you hit knows it was you (if they lived, and were awake to see it coming).
      if (victim && victim.sheet.alive && !victim.gunman) { victim.knows = worse(kind, victim.knows); victim.saw = { kind, tell: 9, crime: rec }; remember(keyOf(victim), kind); }
      api.last = { kind, seen: seen.length, victim, rec };
      // (On the record: src/crimes.js. Whoever saw it, and whoever it was done to if they lived, may tell of it wherever you are by then: D-140.)
      if (victim) rec.law = api.onCrime?.(kind, victim, rec, [...seen, ...(victim.sheet.alive && !victim.gunman ? [victim] : [])]) ?? null;
      // (Seen: the handbook's slip, "Someone saw that." Step 8, D-096; the words are the Story tab's.)
      if (seen.length) { if (seenSlip) seenSlip(); else say(`${seen.length === 1 ? 'Someone' : seen.length + ' people'} saw that.`); } else say('Nobody saw that.');
      return api.last;
    },
    /** You have killed somebody like the drifter as he begged: no crime, but whoever sees it thinks the less of you. */
    outlaw(victim) { const A = area(), seen = A ? A.witnesses(victim) : []; api.last = { kind: 'outlaw', seen: seen.length, victim }; if (seen.length) standing.move('town', STANDING.moves.cruel.outlaw[1]); return api.last; },
    /** You have bandaged somebody you hurt yourself (D-138): part of what it cost you comes back, or is never asked. Returns what came back now. */
    mended(victim) { const rec = victim.crimeRec; if (!rec || rec.mended || rec.kind !== 'assault') return 0; rec.mended = true; if (!rec.told) return 0; const [own, town] = STANDING.mercy.back; standing.move(rec.group, own); if (rec.group !== 'town') standing.move('town', town); return own; },
    /** A witness has reached someone and told them: it costs you with the victim's group, and with the townsfolk. */
    told(n, kind, saw = null) {
      const rec = saw?.crime || { kind, group: 'town', told: false };
      if (rec.law != null && n && api.onTeller?.(rec, keyOf(n))) return;        // (the record has it from here, and asks for what follows the first time somebody tells)
      api.broadcast(rec);
    },
    /** The town has heard of a beating or a killing: what it says, and what it costs you. */
    broadcast(rec) {
      if (rec.told) return;
      rec.told = true;
      const [own, town] = (rec.cruel && STANDING.moves.cruel[rec.kind]) || STANDING.moves[rec.kind] || STANDING.moves.assault;
      say(rec.bled ? 'Word is going around Goodhaven that someone you hurt has bled to death.' : rec.kind === 'killing' && rec.cruel === 'knees' ? 'Word is going around Goodhaven that you killed someone who was on their knees.' : rec.kind === 'killing' ? 'Word is going around Goodhaven that you killed someone.' : rec.push ? 'Word is going around Goodhaven that you pushed someone into the harbor.' : 'Word is going around Goodhaven that you beat someone.', 6000);
      const less = rec.mended && rec.kind === 'assault' ? STANDING.mercy.back : [0, 0]; standing.move(rec.group, own + less[0]);
      if (rec.group !== 'town') standing.move('town', town + less[1]);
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
      if (who.length && seenSlip) seenSlip(); else if (lines) say(who.length ? lines[0] : lines[1]);
      if (!who.length) return api.last;
      if (what === 'broke' || what === 'gunfire') api.onSmall?.(what, who.map(keyOf), owner);
      for (const n of who) { n.knows = worse(kind, n.knows); remember(keyOf(n), kind, what); }
      if (owner) remember(owner, kind, what);
      api.last.moved = standing.move(group, STANDING.moves[what] || 0);
      return api.last;
    },
    /** The slip for having been seen. */
    sawYou() { if (seenSlip) seenSlip(); else say('Someone saw that.'); },
    /** One of the six takes something personally ('pamphlet', 'banner': a slight, forgotten in a few days). */
    note(id, what) { remember(id, REMEMBERED[what] || 'slight', what); },
    /** One of the six thinks well of the player from now on (or no longer does). */
    like(id, on = true) { if (on) more().likes[id] = clock.day; else delete more().likes[id]; touched(id); },
    likes(id) { return !!more().likes[id]; },
    /** Whether the player killed this one of the six themselves. */
    killed(id) { return more().dead.byPlayer.includes(id); },
    /** Standing moved with `group`: its face among the six is who was last changed things with. */
    moved(group) { if (FACE[group]) touched(FACE[group]); },
    get lastWith() { return M.lastWith || null; },
    /** What `n` holds for or against the player themselves, apart from their group: 'minds', 'likes' or null. */
    regard(n) { return api.minds(n) ? 'minds' : n.person && api.likes(n.person.id) ? 'likes' : null; },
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
      const m = api.minds(n), base = worseTone(standing.tone(g), rank(m) >= MEMORY.rank.assault ? 'refuse' : m ? 'cold' : null);
      return base === 'neutral' && n.person && api.likes(n.person.id) ? 'warm' : base;
    },
    /** The same for one of the six by name, whether or not they are in the place you are in. */
    attitudeOf(id) {
      const k = M.knows[id], m = fresh(k) ? k.kind : null, base = worseTone(standing.tone(groupOfId(id)), rank(m) >= MEMORY.rank.assault ? 'refuse' : m ? 'cold' : null);
      return base === 'neutral' && api.likes(id) ? 'warm' : base;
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

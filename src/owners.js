// Owners, theft, private rooms, and a gun in town (phase 1 step 6, D-092).
//
// Things of value have an owner: what lies in someone's place and is more than junk (a lantern, a tool, a weapon),
// the goods on Amos's stall, and anything at all in a private room. Cups, bottles and other junk are free to take
// anywhere. Taking an owned thing is theft: into your pack at once, or carried off in your hands further than
// OWN.carry from where it lay. Breaking one is a smaller offence. Either counts only if someone sees
// (src/witness.js `offence`). What follows a theft, seen or not, is src/caught.js and src/crimes.js (phase 4, build A).
//
// Private rooms (each place lists its own as `area.private`): the two-story house, the store's back room, the
// store's front outside shop hours, and the bedsides of the two owned beds upstairs in the pub (the pub's upstairs
// is one open room, so a "bedroom" there is the space round the bed). An owner who sees you in theirs tells you to
// leave; standing drops if you stay, or if you are caught there again.
//
// The watch, fines and the lock-up are src/watch.js.
import { clock } from './clock.js';
import { sees } from './senses.js';
import { kindOf, item } from './items.js';
import { groupOfId } from './standing.js';
import { AMOS_STALL } from './areas/town.js';

/**
 * carry: metres an owned thing may be carried in the hands from where it lay before it counts as taken.
 * warn: seconds an owner gives you to leave once they have told you to. forget: game days after which a warning is
 * forgotten (and you are warned afresh). crate: metres off the way from Junie's stack to the stall at which a
 * job's crate counts as walked off with. gun: seconds before another shot in town counts as a new offence.
 * drawn: metres within which someone who sees a gun in your hand backs away; calm: for how many seconds; complain:
 * seconds between one of them saying so. beside: metres within which the drifter feels a hand on his table, whichever way he looks.
 */
export const OWN = { carry: 4, warn: 10, forget: 3, crate: 14, gun: 20, drawn: 7, calm: 9, complain: 8, beside: 1.6 };
/** Amos's stall in the square: what is on it and when (he carries his goods up at 6:30 and fetches them at 18:00). */
export const STALL = { owner: 'amos', place: 'town', hours: [7, 18], goods: ['bandage', 'ammo_box', 'lantern'] };

/**
 * player; area(): the loaded place; witness; memory: the saved memories (this keeps `warned` and `stall` with
 * standing); dead(): the set of the six who are dead; say(text); speak(npc, line): a person says a line;
 * worth(d): whether a loose thing is more than junk; crateJob: where a job's crates are carried from and to;
 * hostile(): whether someone is shooting at you (a shot back is no offence).
 */
export function makeLaw({ player, area, witness, memory, dead, drifter = () => ({ dead: true }), kept = () => false, say, speak, worth, crateJob, hostile, caught }) {
  const S = () => { const s = (memory.standing ??= {}); s.warned ??= {}; s.stall ??= { day: 0, gone: [] }; return s; };
  const alive = (id) => (id === 'drifter' ? !drifter().dead : !dead().has(id));
  let visit = null, visitIn = null, shotAt = -1e9, acc = 0;
  const gone = (kind) => { const st = S().stall; if (!st.gone.includes(kind)) st.gone.push(kind); };

  const law = {
    /** Something taken from the stall today is back on it. */
    unstall(kind) { const st = S().stall; st.gone = st.gone.filter((k) => k !== kind); },
    /** A place has just been built (before what the save remembers is put back): whose each loose thing is. */
    claim(A) {
      for (const d of A.dynamics) {
        if (d.job || d.dropped || d.gore || d.thrown || d.owner !== undefined) continue;
        const t = d.body.translation(), zone = A.private?.find((z) => !z.open && z.inside(t.x, t.y, t.z));
        d.owner = zone ? zone.owners[0] : worth(d) ? A.keeper || null : null;
      }
    },
    /** Whose a loose thing is: one of the six, or null (nobody's, yours, or its owner is dead). */
    owned(d) { return d && d.owner && alive(d.owner) ? d.owner : null; },
    /** You have made off with `d`, which was `owner`'s. lines: what to say if it was seen, and if not (null: nothing). */
    steal(d, owner, lines = ['Someone saw you take that.', 'Nobody saw you take that.'], from = null) {
      const it = item(kindOf(d.id)), stall = !!d.stall;
      d.owner = null; d.free = true;
      // (Something somebody had for sale: in time there is another where it was, as with what they sell. D-155.)
      if (d.sale && !d.dropped) (area().brokenAt ??= new Map()).set(d.id, Math.round(clock.total));
      // (The drifter's: he settles it himself, if he saw. src/caught.js.)
      if (owner === 'drifter') { const n = area().npcs.find((m) => m.gunman && m.senses && (m.seesHero > 0 || Math.hypot(m.obj.position.x - player.pos.x, m.obj.position.z - player.pos.z) < OWN.beside)) || null, r = caught.robbed(n && !n.hostile ? n : null, { worth: it.worth || 0, what: [kindOf(d.id)], from: from || { held: d, id: d.id, kind: kindOf(d.id), lay: d.lay, sale: d.sale } }); if (!r.seen && lines) say(lines[1]); return r; }
      if (d.stall) {
        // (Carried off in the hands, it lies wherever you leave it, as a thing put down from a pack does; under a
        // name of its own, since tomorrow's goods take the stall's.)
        const kind = kindOf(d.id), A = area();
        gone(kind); d.stall = false;
        if (A && A.dynamics.includes(d)) { d.id = `${kind}-s${Date.now() % 100000000}`; d.dropped = kind; (A.dropped ??= []).push(d.id); }
      }
      // (Who saw it, whether its owner has you by the sleeve, and what becomes of it: src/caught.js, D-140.)
      const r = caught.theft({ whose: owner, worth: it.worth || 0, what: it.gives ? [kindOf(d.id), it.gives[0]] : [kindOf(d.id)], from: from || { held: d, id: d.id, kind: kindOf(d.id), lay: d.lay, stall } });
      if (r.seen) witness.sawYou(); else if (lines) say(lines[1]);
      return r;
    },
    /** A loose thing has just gone into your pack (`owner`: whose it was a moment before). Returns what came of it
     *  (null: it was nobody's). */
    took(d, owner, from = null) { return owner ? law.steal(d, owner, null, from) : null; },
    /** Something broke (`d`), thrown or shot by `by`: if it was somebody's and it was you, a small offence. */
    broke(d, by) {
      if (!d) return null;
      const owner = law.owned(d);
      if (d.stall) gone(kindOf(d.id));
      if (!owner || by !== player) return null;
      return witness.offence('broke', { group: groupOfId(owner), owner, lines: ['Someone saw you break that.', ''] });
    },
    /** You fired a gun. In Goodhaven that is a small offence if someone sees, unless someone was shooting at you. */
    shot(saw = null) {
      const now = performance.now();
      if (now - shotAt < OWN.gun * 1000 || hostile()) return null;
      const r = witness.offence('gunfire', { group: 'town', seen: saw });
      if (r?.seen) { shotAt = now; say('Someone saw you fire a gun in town.'); }
      return r;
    },

    /** The private room the player is standing in right now, or null. */
    roomAt(A = area()) {
      if (!A?.private || !player.pos) return null;
      const f = player.feet(), hour = clock.hour;
      return A.private.find((z) => z.inside(f[0], f[1], f[2]) && !(z.open && hour >= z.open[0] && hour < z.open[1]) && !(z.door && kept(z.door))) || null;      // (or a quest keeps its door open: src/locks.js, D-158)
    },
    /** A few times a second: an owner who sees you in their room tells you to go; if you stay, or have been told
     *  before and are caught there again, it costs you with their group, once for each time you go in. */
    trespass(dt, A) {
      // (Through a door and back is going in again, however quickly: the place is a new one. Before D-119 a visit
      // was only over once this had run somewhere that is not private, which a quick turn at the door could miss.)
      if (A !== visitIn) { visitIn = A; visit = null; }
      const z = law.roomAt(A);
      if (!z) { visit = null; return null; }
      if (visit?.id !== z.id) visit = { id: z.id, grace: null, done: false };
      if (visit.grace != null) visit.grace -= dt;
      if (visit.done) return null;
      const owner = A.npcs.find((n) => n.person && z.owners.includes(n.person.id) && n.senses && n.state !== 'flee' && n.state !== 'fight' && n.state !== 'attack' && sees(n, player, A) > 0);
      if (!owner) return null;
      const W = S().warned, was = W[z.id], warned = !!was && clock.day - was.day < OWN.forget;
      if (visit.grace == null && !warned) {
        W[z.id] = { day: clock.day }; visit.grace = OWN.warn;
        speak(owner, caught.roomLine(owner, z).replace(/^“|”$/g, ''));
        return (law.lastTrespass = { room: z.id, by: owner.person.id, warned: true });
      }
      if (visit.grace != null && visit.grace > 0) return null;         // (they are giving you time to go)
      visit.done = true; W[z.id] = { day: clock.day };
      // (They say so to your face, and what it costs you is settled between you: D-140.)
      caught.room(owner, z);
      return (law.lastTrespass = { room: z.id, by: owner.person.id, warned: false });
    },

    /** The goods on Amos's stall: out in his hours (what was taken or broken today stays gone till tomorrow),
     *  taken in when they end. `off`: take them in now (the benchmark measures the town without them). */
    stall(A = area(), off = false) {
      if (!A || A.id !== STALL.place) return;
      const st = S().stall;
      if (st.day !== clock.day) { st.day = clock.day; st.gone = []; }
      const have = A.dynamics.filter((d) => d.stall);
      const out = !off && clock.hour >= STALL.hours[0] && clock.hour < STALL.hours[1] && alive(STALL.owner);
      if (!out) { for (const d of have) if (d !== player.held) A.removeLoose(d); return; }
      STALL.goods.forEach((kind, i) => {
        if (st.gone.includes(kind) || have.some((d) => kindOf(d.id) === kind) || A.full) return;
        const [x, z] = AMOS_STALL.pos, d = A.loose(`${kind}-stall`, kind, [x + (i - 1) * 0.5, AMOS_STALL.top + 0.12, z + 0.12]);
        d.body.setTranslation({ x: x + (i - 1) * 0.5, y: AMOS_STALL.top + d.half[1] + 0.004, z: z + 0.12 }, true);      // resting on the counter
        d.stall = true; d.owner = STALL.owner;
      });
    },

    /** A few times a second, while the game is being played. */
    tick(dt) {
      if ((acc += dt) < 0.25) return;
      const step = acc; acc = 0;
      const A = area(); if (!A || player.gone) return;
      const h = player.held;
      if (h && !h.gone) {
        // An owned thing in your hands: yours to look at, until you have carried it off.
        const owner = law.owned(h), t = h.body.translation();
        if (owner) {
          h.lay ??= { x: t.x, y: t.y, z: t.z };
          if (Math.hypot(t.x - h.lay.x, t.y - h.lay.y, t.z - h.lay.z) > OWN.carry) law.steal(h, owner);
        }
        // A crate of the job's, carried well off the way to the stall: walking off with it.
        if (h.job && !h.walked && crateJob && alive(STALL.owner)) {
          const [ax, , az] = crateJob.stack, [bx, , bz] = crateJob.drop, vx = bx - ax, vz = bz - az;
          const u = Math.max(0, Math.min(1, ((t.x - ax) * vx + (t.z - az) * vz) / (vx * vx + vz * vz)));
          if (Math.hypot(t.x - (ax + vx * u), t.z - (az + vz * u)) > OWN.crate) { h.walked = true; const r = caught.theft({ whose: STALL.owner, worth: item('crate').worth || 4, what: ['crate'], from: { held: h, id: h.id, kind: 'crate' } }); if (r.seen) witness.sawYou(); }
        }
      }
      law.trespass(step, A);
      law.stall(A);
    },
  };
  return law;
}

// The record of every crime (phase 4, build A, D-140): what was done, to whom, who saw it, who was seen near it, and what Goodhaven
// makes of it. The rules are the Story lock's ("Goodhaven's law") and Matt's cards (Dec 25, D-139).
//
// Proof is one of three things: caught in the act, the word of two people, or stolen goods found in your pack. Anything less is
// suspicion: the watch asks about it, people talk, and it passes after a week. Somebody who saw you keeps it to themselves for a
// little while before they tell, which is when they can be paid or scared into silence (src/caught.js). A theft nobody saw is
// noticed later, when its owner next looks. What the watch does about any of it is in src/watch.js.
//
// Kept in the save (save.memory.law), and worked by the game's clock alone, so that it goes on whichever place you are in.
import { clock } from './clock.js';
import { STANDING, groupOfId } from './standing.js';
import { item, kindOfKey, marksOf, TOWN_ID } from './items.js';
import { PERK } from './perks.js';
import WORDS from './data/law.json';

export { WORDS as LAW_WORDS };
/**
 * tells     game minutes somebody who saw a theft keeps it to themselves (40 to 75 real seconds), and the same for one who has been threatened to no use
 * notice    game minutes until an owner notices something is gone, if they are awake; awake: the hours they are
 * word      game minutes from noticing it until all Goodhaven has heard
 * week      game days until suspicion passes, a secret stops counting, and the one who talks has done it for good
 * near      metres from a crime, and game minutes to either side of it, at which having been seen counts against you
 * fines     what each thing costs in Betties: over: for each Betty the thing was worth; most: the most for anything but a killing; again: times as much for a small offense done again within the week
 * secrets   the odds that somebody talks when a secret is made, by how many there are then (quest 4's); talks: game minutes until they do
 * keep      crimes kept on the record
 */
export const LAW = {
  tells: [16, 30], pressed: 3, notice: [70, 260], awake: [6.5, 22], word: [25, 70], week: 7, near: [26, 25],
  fines: { steal: 12, over: 1.5, break: 20, hurt: 25, weapon: 20, kill: 150, small: 6, bribe: 15, most: 90, again: 2 },
  secrets: [0, 0, 0.5, 0.9], talks: [1440, 2880], keep: 40, cover: -8,
};
/** Who never tells, whatever they saw (part 2 of the words). The two of the Cult write it down instead, and it counts with the Cult. */
export const KEEPS_QUIET = new Set(['eli', 'beau', 'royce', 'drifter']), WRITES_DOWN = new Set(['faye', 'price']);
/** The watch: they have nobody to go and tell. (Hester neither: she sits over the Council.) */
export const ON_WATCH = new Set(['gus', 'remy', 'nola']), KNOWS_AT_ONCE = new Set(['gus', 'remy', 'nola', 'hester']);
/** Whose things somebody can catch you with besides their own. */
export const FAMILY = { odessa: ['odessa', 'eli'], eli: ['eli', 'odessa'], amos: ['amos', 'junie'], junie: ['junie', 'amos'] };
export const familyOf = (id) => FAMILY[id] || [id];
/** The kinds the watch comes for, the worst first. (Everything else is a small offense: a fine on the spot.) */
export const KINDS = ['kill', 'hurt', 'steal', 'break'];
const rand = (a, b) => a + Math.random() * (b - a), first = (name) => String(name).split(' ')[0];

/**
 * save; slip(kind, vars): a notice slip; say(text, ms): a line of narration; standing, witness; nameOf(key): the first name of whoever is
 * kept under a key, or null for somebody without one; alive(key), awake(key): of one of the named, wherever they are; self(which): something you say to yourself; perk(id): whether you have one (src/perks.js); heard(c, key): somebody has just told of a crime.
 */
export function makeCrimes({ save, slip, say, standing, nameOf, alive = () => true, awake = () => true, self = () => {}, perk = () => false }) {
  const S = () => { const m = (save.memory ??= {}), s = (m.law ??= {}); s.n ??= 0; s.crimes ??= []; s.sus ??= {}; s.fine ??= null; s.marked ??= false; s.thefts ??= 0; s.secrets ??= []; s.tries ??= {}; s.out ??= {}; s.seen ??= {}; s.small ??= []; s.asked ??= {}; s.scared ??= 0; s.bought ??= 0; return s; };
  const now = () => clock.total, days = (t) => (now() - t) / 1440, r1 = (n) => Math.round(n * 10) / 10;
  const open = () => S().crimes.filter((c) => !c.done), byId = (id) => S().crimes.find((c) => c.id === id) || null;
  let hush = false;
  S();
  const tell = (kind, vars) => { if (!hush) slip(kind, vars); };
  /** Word goes round of something done to somebody: by name, or, of somebody without one, that it was done (the words, part 8, section 16). */
  const word = (kind, key) => { const n = key && nameOf(key), t = n ? WORDS.word[kind]?.replace('{Name}', n) : WORDS.wordAny[kind]; if (t) say(t, 6000); };

  const api = {
    LAW, WORDS, get state() { return S(); }, get open() { return open(); }, byId,

    /** Something has been done. `kind`: one of KINDS, or 'small' with `what` it was. whose: the key of whoever it was done to. */
    record(kind, { whose = null, group = null, what = null, worth = 0, place = null, at = null, seen = [], weapon = false } = {}) {
      const s = S(), c = { id: ++s.n, kind, what, whose, group: group || groupOfId(whose || ''), worth, place, at: at && at.map(r1), t: r1(now()), seen: [...new Set(seen)], wait: {}, told: [] };
      if (weapon) c.weapon = true;
      s.crimes.push(c); while (s.crimes.length > LAW.keep) { const i = s.crimes.findIndex((x) => x.done); s.crimes.splice(i < 0 ? 0 : i, 1); }
      return c;
    },
    /** Those who saw it hold it for a while before they tell; the watch has nobody to tell; and some never will. Returns how many will. */
    hold(c) {
      let n = 0;
      for (const k of c.seen) {
        if (KEEPS_QUIET.has(k)) continue;
        if (WRITES_DOWN.has(k)) { if (!c.filed) { c.filed = true; standing.move('cult', STANDING.moves.broke); } continue; }
        n++; if (KNOWS_AT_ONCE.has(k)) { api.told(c, k); if (ON_WATCH.has(k)) api.prove(c); } else c.wait[k] = r1(now() + rand(...LAW.tells));
      }
      return n;
    },
    /** `key` has told somebody. The first to tell is what it costs you with whoever it was done to; two are proof. */
    told(c, key, { quiet = false } = {}) {
      if (!c || c.told.includes(key)) return; delete c.wait[key]; if (c.done) return;
      c.told.push(key); const firstTime = c.told.length === 1; c.known = true; c.noticeAt = null; api.onTold?.(c, key, firstTime);
      if (firstTime) {
        // (A beating and a killing cost what src/witness.js says they do, and it has its own words for them.)
        if (c.kind === 'hurt' || c.kind === 'kill') { api.onViolent?.(c); quiet = true; } else { standing.move(c.group, c.kind === 'break' ? STANDING.moves.trespass : STANDING.moves.theft); if (!quiet) word(c.kind, c.whose); }
      }
      if (c.told.length > 1) api.prove(c); else api.suspect(c, firstTime && !quiet);
    },
    /** A small offense (src/witness.js has already made it cost you): the watch seeing it, or two people, is a fine. */
    small(what, seen, whose = null) { const c = api.record('small', { what, whose, seen }); c.known = true; c.told = c.seen.filter((k) => !KEEPS_QUIET.has(k) && !WRITES_DOWN.has(k)); if (c.told.length > 1 || c.told.some((k) => ON_WATCH.has(k))) api.prove(c); return c; },
    /** They think it was you, and nobody can prove it. */
    suspect(c, aloud = true) {
      const s = S(); if (c.proof || c.done || c.kind === 'small') return; const fresh = s.sus[c.kind] == null; c.sus = true;
      for (const k of Object.keys(s.sus)) s.sus[k] = r1(now()); s.sus[c.kind] = r1(now());        // (more trouble, and the week begins again)
      if (fresh) tell('suspect'); if (aloud) say(WORDS.word.you, 6000);
    },
    /** It is proved: the watch will come for you, or for a small offense there is a fine. `quiet`: one of them is standing in front of you. */
    prove(c, quiet = false) {
      if (!c || c.proof || c.done) return false; c.proof = true; c.known = true;
      if (c.kind === 'small') { c.done = true; api.addFine(api.smallFine(c.what), c.whose, quiet); return true; }
      delete S().sus[c.kind]; if (!quiet) tell('wanted'); api.onWanted?.(c); return true;
    },
    /** What the watch wants you for, the worst first. */
    wanted() { return open().filter((c) => c.proof).sort((a, b) => KINDS.indexOf(a.kind) - KINDS.indexOf(b.kind)); },
    /** The kinds you are suspected of, the worst first. */
    suspected() { const s = S().sus; return KINDS.filter((k) => s[k] != null); },
    /** Settled, whichever way: paid for, talked round, given back, or served. */
    settle(c, how) { if (!c || c.done) return; c.done = true; c.how = how; c.wait = {}; if (!open().some((x) => x.kind === c.kind && x.sus)) delete S().sus[c.kind]; },
    /** They believe you after all, about everything of these kinds that is not proved. */
    clear(kinds) { const s = S(); for (const k of kinds) { delete s.sus[k]; for (const c of open()) if (c.kind === k && !c.proof) api.settle(c, 'believed'); } },

    // ---- Fines ----
    smallFine(what) { const s = S(); s.small = s.small.filter((x) => days(x.t) < LAW.week); const again = s.small.some((x) => x.what === what); s.small.push({ what, t: r1(now()) }); return LAW.fines.small * (again ? LAW.fines.again : 1); },
    /** What these crimes come to together. */
    fineFor(list) {
      const F = LAW.fines; let n = 0, kill = false;
      for (const c of list) { if (c.kind === 'kill') { kill = true; n += F.kill; } else n += (F[c.kind] || F.small) + (c.kind === 'steal' ? Math.ceil((c.worth || 0) * F.over) : 0) + (c.weapon ? F.weapon : 0); }
      return kill ? n : Math.min(F.most, n);
    },
    addFine(n, whose = null, quiet = false) { const s = S(); n = Math.max(1, Math.round(n * (perk('discount') ? PERK.discount : 1))); s.fine = { n: (s.fine?.n || 0) + n, whose: whose || s.fine?.whose || null, t: s.fine?.t ?? r1(now()), asks: s.fine?.asks || 0, last: quiet ? r1(now()) : s.fine?.last ?? null }; tell('fined', { n }); return s.fine; },
    payFine() { const s = S(); if (!s.fine) return 0; const n = s.fine.n; s.fine = null; tell('paid'); return n; },
    dropFine() { const f = S().fine; S().fine = null; return f; },

    // ---- Keeping people quiet (part 2 of the words) ----
    /** `key` has been paid or scared ('money', 'scare') into saying nothing. One crime is one secret, however many keep it. */
    quiet(c, key, how) {
      const s = S(); delete c.wait[key]; const n = nameOf(key); if (n) tell('quiet', { Name: n });
      let q = s.secrets.find((x) => x.c === c.id); const fresh = !q; if (fresh) s.secrets.push(q = { c: c.id, t: r1(now()), who: {}, talk: null }); q.who[key] = how;
      if (how === 'money') { if (!s.bought++) self('bought'); } else { s.scared++; if (s.scared === 1) self('scared'); else if (s.scared === 5) self('scared5'); }
      s.secrets = s.secrets.filter((x) => x.talk || days(x.t) < LAW.week);
      if (!fresh || s.secrets.some((x) => x.talk)) return;
      // (Decided now, so that loading later changes nothing. Anybody still holding one can be the one who talks.)
      // (Scared by somebody who knows how, they keep it longer: A Word to the Wise.)
      const wise = how === 'scare' && perk('wise'); if (Math.random() < LAW.secrets[Math.min(LAW.secrets.length - 1, s.secrets.length)] * (wise ? PERK.wise.talks : 1)) {
        const from = s.secrets[Math.floor(Math.random() * s.secrets.length)], keys = Object.keys(from.who); from.talk = { key: keys[Math.floor(Math.random() * keys.length)], at: r1(now() + rand(...LAW.talks) * (wise ? PERK.wise.later : 1)) };
      }
    },
    /** Somebody has talked: the town hears what you did, and how you kept it quiet. */
    comesOut(q) {
      const s = S(), { key } = q.talk, how = q.who[key], c = byId(q.c); s.secrets = []; s.out[key] = how; const n = nameOf(key); if (n) tell('talked', { Name: n });
      standing.move('town', LAW.cover); if (c) { c.told = c.told.filter((k) => k !== key); if (c.done && c.how !== 'served') c.done = false; api.told(c, key); } self('told');
    },
    /** What they open with the next time you speak to them, once: 'money', 'scare' or null. */
    cameOut(key) { const s = S(), how = s.out[key] || null; delete s.out[key]; return how; },

    // ---- Being seen about ----
    /** Whoever can see you now: that you were there, and when. */
    sighted(keys, place, x, z) { const s = S(), t = r1(now()); for (const k of keys) s.seen[k] = [t, place, Math.round(x), Math.round(z)]; if (Object.keys(s.seen).length > 60) for (const [k, v] of Object.entries(s.seen)) if (t - v[0] > 300) delete s.seen[k]; },
    /** Who saw you near where and when it was done (and is alive to say so). */
    near(c) { const [far, mins] = LAW.near; return Object.entries(S().seen).filter(([k, v]) => k !== c.whose && !KEEPS_QUIET.has(k) && v[1] === c.place && Math.abs(v[0] - c.t) < mins && (!c.at || Math.hypot(v[2] - c.at[0], v[3] - c.at[1]) < far) && alive(k)).map(([k]) => k); },
    /** Whether people think of you at once: a mark on your wrist, a bad name, or you are suspected already. */
    badName() { const s = S(); return s.marked || standing.value('town') <= STANDING.wary || Object.keys(s.sus).length > 0 || s.thefts > 0; },

    /** What a crime nobody saw becomes once it is known of (a body found, a thing missed): suspicion, if you were seen near it or have the name for it. */
    foundOut(c, { beside = false } = {}) {
      if (!c || c.known || c.done) return; c.known = true; const near = api.near(c);
      c.wordAt = r1(now() + rand(...LAW.word)); c.blame = beside || near.length > 1 || (near.length > 0 && api.badName()) || (near.length === 0 && c.kind !== 'break' && api.badName() && Math.random() < 0.35) || !!api.sawCreeping?.(c.whose, c.t) || ((c.kind === 'kill' || c.kind === 'hurt') && !!api.sawBloody?.(c.t));      // (or it was their stall you were creeping round: src/stealth.js; or the watch saw blood on you that day: D-160)
    },

    /** Now and then: those who saw tell, owners notice, word goes round, suspicion passes, secrets come out. */
    tick() {
      const s = S(), t = now(), h = clock.hour;
      for (const c of open()) {
        for (const [k, at] of Object.entries(c.wait)) { if (!alive(k)) { delete c.wait[k]; continue; } if (t >= at && awake(k)) api.told(c, k); }
        if (c.noticeAt != null && !c.known && t >= c.noticeAt && h >= LAW.awake[0] && h < LAW.awake[1]) {
          const id = c.whose; if (!alive(id)) { c.noticeAt = null; continue; } if (!awake(id)) continue;
          c.noticeAt = null; const n = nameOf(id); if (c.kind !== 'break') tell(n ? 'noticed' : 'noticedAny', { Name: n }); api.foundOut(c); if (c.kind !== 'break') api.onNoticed?.(c);      // (a lock found open: nothing need be missing. D-158)
        }
        // (Somebody put to sleep from behind, src/takedown.js: they have come round, and know that it was done.)
        if (c.wakeAt != null && t >= c.wakeAt) { c.wakeAt = null; if (!c.known && alive(c.whose)) api.foundOut(c); }
        if (c.wordAt != null && t >= c.wordAt) { c.wordAt = null; word(c.kind, c.whose); if (c.blame) api.suspect(c); }
      }
      if (Object.keys(s.sus).length) {
        let gone = false; for (const k of Object.keys(s.sus)) if (days(s.sus[k]) >= LAW.week) { gone = true; delete s.sus[k]; for (const c of open()) if (c.kind === k && !c.proof) api.settle(c, 'forgotten'); }
        if (gone && !Object.keys(s.sus).length) tell('faded');
      }
      const q = s.secrets.find((x) => x.talk && t >= x.talk.at); if (q) { if (alive(q.talk.key)) api.comesOut(q); else { const left = Object.keys(q.who).filter(alive); if (left.length) q.talk.key = left[0]; else s.secrets = s.secrets.filter((x) => x !== q); } }
    },
    /** Hours have gone by at once: what fell due in them is told without a slip for each. */
    passed() { api.tick(); },

    /** What the Standing page says of the watch: [{ text, bad }]. */
    lines() {
      const s = S(), P = WORDS.page, out = [], W = [...new Set(api.wanted().map((c) => c.kind))], sus = api.suspected().filter((k) => !W.includes(k));
      for (const k of W) out.push({ text: P.wanted[k], bad: true }); for (const k of sus) out.push({ text: P.suspected[k], bad: true }); if (sus.length) out.push({ text: P.under });
      if (s.fine) out.push({ text: P.fine.replace('{n}', s.fine.n), bad: true }); if (s.marked) out.push({ text: P.marked, bad: true }); if (!out.length) out.push({ text: P.none }); return out;
    },

    // ---- Stolen goods ----
    /** What is in a pack that was stolen in Goodhaven: [{ key, kind, n, worth }]. */
    goods(sheet) { return [...sheet.pack].filter(([k]) => marksOf(k).s === TOWN_ID).map(([key, n]) => ({ key, kind: kindOfKey(key), n, worth: (item(key).worth || 0) * n })); },
    /** Told of the kinds of stolen thing that have been taken off you (main.js: the drifter's jobs, D-156). */
    onTaken: null,
    /** Stolen goods have been found on you: the thefts they came from are proved (or, if none is on the record, one is written down). */
    foundGoods(goods) {
      const kinds = new Set(goods.map((g) => g.kind)); api.onTaken?.([...kinds]); const hit = open().filter((c) => c.kind === 'steal' && c.what?.some((k) => kinds.has(k)));
      if (!hit.length) hit.push(api.record('steal', { what: [...kinds], worth: goods.reduce((n, g) => n + g.worth, 0) }));
      for (const c of hit) api.prove(c, true); return hit;
    },
    /** (tests) No slips while `f` runs. */
    hushed(f) { hush = true; try { return f(); } finally { hush = false; } },
  };
  return api;
}

// What the town makes of you (phase 4, build A, D-140): people who suspect you say so as you pass, or only look; somebody who finds a thing of theirs gone
// says that; the thief's mark on your wrist is seen; and people who will have nothing to do with you keep their door shut. The words are part 8 of the plan
// document's "Phase 4 words", section 14, with its table of who can't use which line. And what you have on (build D, D-148; part 11, sections 4 and 5): out with no pants,
// or in the Company's vest or helmet, which people remark on and think no less of you for (Matt). Every line rests for three days; with none left, they say nothing.
import { clock } from './clock.js';
import { LAW_WORDS as W, KEEPS_QUIET } from './crimes.js';
import CLOTHES from './data/clothes.words.json';

/** near: metres at which somebody says something; hook: at which they see your wrist; every: seconds of play between two of them; again: game days before the same person says such a thing again; most: odds that somebody near does; gone: metres from you within which an owner's words are heard */
export const RUMOUR = { near: 3.6, hook: 2.4, every: [38, 80], again: 1, most: 0.55, gone: 24 };
/** Whose doors they are, and who is behind them. */
export const DOOR_OF = { 'house-0': ['odessa', 'eli'], store: ['amos', 'junie'], pub: ['lottie'] };
const OLD = new Set(['elder', 'scarred', 'ponytail', 'silver_bun', 'grey_beanie', 'souwester']);

/** player; area(); crimes; witness; director; barks: { resting(text), heard({ text }) }; keyOf(n); say(n, text), sayAs(name, text); visited(place): whether you have been in it; ready();
 *  worn(): how you look to them (src/body.js) */
export function makeRumour({ player, area, crimes, witness, director, dead, barks, keyOf, say, sayAs, visited, ready, worn = null }) {
  const F = W.folk, S = () => crimes.state; let wait = 12, look = 0;
  /** The line somebody (`id`, or null for one without a name) can say from a set, as things are, or null. */
  const pick = (set, id, now = {}) => {
    const no = (id && W.cant[set]?.[id]) || [], can = F[set].filter((L, i) => !no.includes(i + 1) && ['inHouse', 'blood', 'outdoors', 'indoors', 'over40', 'counter'].every((k) => !L[k] || now[k]) && !barks.resting(L.text));
    if (!can.length) return null; const others = can.filter((L) => !L.plain); return others.length && Math.random() < 0.7 ? others[Math.floor(Math.random() * others.length)] : can[Math.floor(Math.random() * can.length)];
  };
  /** What there is to say about what you have on: 'bare' (no pants), 'green' (the Company's), or null. */
  const attire = () => { const l = worn?.(); return !l ? null : l.bottom === 'none' ? 'bare' : l.armor === 'vest' || l.hat === 'helmet' ? 'green' : null; };
  const tell = (n, L) => { barks.heard({ text: L.text }); say(n, L.text); api.last = { by: keyOf(n), text: L.text }; return L.text; };
  const old = (n) => !!n.person || OLD.has(n.look?.head) || ['grey', 'white'].includes(n.look?.hair), at = (n) => ({ outdoors: area().id === 'town', indoors: area().id !== 'town', over40: old(n), counter: /counter|stall|^bar$/.test(n.spot?.name || '') });
  const dressed = (n) => { const t = api.dress(n); if (t) { say(n, t); api.last = { by: keyOf(n), text: t }; } return t; };
  const api = {
    RUMOUR, last: null, pick,
    /** `n` is near you: what they have to say about you, if anything. */
    about(n) {
      const id = n.person?.id || null, key = keyOf(n), s = S(), said = (s.asked.said ??= {}); if (n.gear || n.gunman || said[key] != null && clock.day - said[key] < RUMOUR.again) return null;
      const d = Math.hypot(n.obj.position.x - player.pos.x, n.obj.position.z - player.pos.z), sus = [...crimes.suspected(), ...crimes.wanted().map((c) => c.kind)];
      const home = id && Object.entries(DOOR_OF).find(([, who]) => who.includes(id))?.[0];
      let L = s.marked && d < RUMOUR.hook && !player.held ? pick('hook', id, at(n)) : null;
      if (!L && sus.length && !(id && KEEPS_QUIET.has(id))) L = pick('suspects', id, { ...at(n), blood: sus.includes('kill') || sus.includes('hurt'), inHouse: (sus.includes('steal') || sus.includes('break')) && !!home && visited(home) });
      if (!L) return null; said[key] = clock.day; return tell(n, L);
    },
    get attire() { return attire(); },
    /**
     * What `n` has to say about what you have on, or null: the seven who have a line of their own say it first (about your underclothes each day; about the Company's green once), and
     * anyone else a shared one. Nobody says a thing twice in a day, and of the green the town says a shared one only once a day.
     */
    dress(n) {
      const how = attire(); if (!how || n.gunman || n.sister) return null; const id = n.person?.id || null, key = `${how}:${keyOf(n)}`, m = (S().asked.dress ??= {}), D = CLOTHES.said[how], l = worn(), today = clock.day; if (m[key] === today) return null;
      const own = id && D.own[id]; if (own && (how === 'bare' || m[key] == null) && (!own.inStore || area().id === 'store')) { m[key] = today; return own.text; }
      if (n.gear || (how === 'green' && m.green === today)) return null;
      const can = D.shared.filter((L) => (!L.outdoors || area().id === 'town') && (!L.most || l.top === 'none') && (!L.helmet || l.hat === 'helmet') && !barks.resting(L.text)), more = can.filter((L) => !L.plain); if (!can.length) return null;
      const L = more.length && Math.random() < 0.75 ? more[Math.floor(Math.random() * more.length)] : can[0]; m[key] = today; if (how === 'green') m.green = today; barks.heard({ text: L.text }); return L.text;
    },
    /** An owner has just found something of theirs gone (src/crimes.js): they say so, if you are where they are. */
    gone(c) { const n = area()?.npcs.find((m) => m.person?.id === c.whose && m.senses); if (!n || Math.hypot(n.obj.position.x - player.pos.x, n.obj.position.z - player.pos.z) > RUMOUR.gone) return null; const L = pick('gone', c.whose, at(n)); return L ? tell(n, L) : null; },
    /** Whether the door to `place` is kept shut to you: whoever is behind it says so. */
    shut(place) {
      const who = (DOOR_OF[place] || []).filter((k) => !dead(k) && !director.out?.has(k)), in_ = who.filter((k) => director.byId[k].place === place && !director.byId[k].npc); if (!in_.length || !in_.every((k) => witness.attitudeOf(k) === 'refuse')) return false;
      for (const k of in_) { const L = pick('door', k); if (L) { barks.heard({ text: L.text }); sayAs(director.byId[k].name.split(' ')[0], L.text); api.last = { by: k, text: L.text }; return true; } } return true;
    },
    /** Each frame of play. */
    tick(dt) {
      if ((look -= dt) > 0) { wait -= dt; return; } look = 0.4; const s = S(), sus = crimes.suspected().length + crimes.wanted().length, how = attire(); if (!sus && !s.marked && !how) return;
      const P = player.pos, near = area().npcs.filter((n) => n.seesHero > 0 && n.senses && (!n.gear || (how && n.person?.id === 'gus')) && !n.gunman && !n.sister && ['act', 'walk', 'stroll'].includes(n.state) && Math.hypot(n.obj.position.x - P.x, n.obj.position.z - P.z) < RUMOUR.near + 2);
      // (They turn their heads as you go by.)
      if (sus || how === 'bare') for (const n of near) n.eyes = { who: player, t: 1.2 };
      if (wait > 0 || !ready()) { wait -= dt; return; } const close = near.filter((n) => Math.hypot(n.obj.position.x - P.x, n.obj.position.z - P.z) < RUMOUR.near); if (!close.length) return;
      wait = 4; if (Math.random() > RUMOUR.most) return; for (const n of close) if (dressed(n) || api.about(n)) { wait = RUMOUR.every[0] + Math.random() * (RUMOUR.every[1] - RUMOUR.every[0]); return; }
    },
  };
  return api;
}

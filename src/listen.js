// Listening at a door (phase 4, build 5, D-151): E held at a door you could go in by. Your ear goes to it, and after a moment you know as much as could be
// heard: people talking, somebody up and about, or somebody asleep. "You don't hear anything" never says that nobody is there: somebody may be sitting still.
// The words are part 12, section 12, of the plan document's "Phase 4 words".
import { clock } from './clock.js';
import { PUB_CROWD } from './areas/pub.js';
import { STORE_CROWD } from './areas/store.js';
import W from './data/stealth.json';

/** ear: seconds until you have it; most: metres you may shift meanwhile; again: seconds between the sounds you hear */
export const LISTEN = { ear: 1.35, most: 0.45, again: 2.2 };
/** The places in the routines where somebody only sits. */
const SITS = /^(kitchen|back-|table|corner|stool|fire-)/;

/** player; area(); director; playSound; tell(text); places(): { people: the number of people on the menu, dead: the townsfolk who are dead, by number } */
export function makeListen({ player, area, director, playSound, tell, places }) {
  let on = null;
  const api = {
    WORDS: W.listen, LISTEN, get on() { return on; },
    /** Whether a door is one to listen at: from the street, into somewhere. */
    can: (d) => !!d && area()?.id === 'town' && d.to !== 'town',
    /** What is to be heard in there just now: { line, kind }. */
    inside(to) {
      let awake = 0, still = 0, asleep = [], talk = false; const P = places();
      for (const p of director.people) {
        if (p.place !== to || director.dead?.has(p.id) || director.out?.has(p.id)) continue; const s = p.steps[p.step];
        if (p.arrived && /^bed/.test(s.spot || '')) { asleep.push(p); continue; } awake++; if (p.arrived && SITS.test(s.spot || '')) still++; if (/Talk/.test(s.anim || '')) talk = true;
      }
      const C = { pub: PUB_CROWD, store: STORE_CROWD }[to], h = clock.hour; if (C && P.people > 0) for (const i of C.list(P.people)) { const [a, b] = C.hours(i); if (h >= a && h < b && !P.dead?.includes(i)) awake++; }
      if (awake >= 2 && (talk || awake >= 3)) return { line: W.listen.talk, kind: 'talk' };
      if (awake > still) return { line: W.listen.up, kind: 'up' };
      if (asleep.length) return { line: asleep.length > 1 ? W.listen.more : W.listen.asleep, kind: 'asleep', who: asleep };
      return { line: W.listen.none, kind: 'none' };
    },
    start(d) { if (!api.can(d) || on) return false; const p = player.pos; on = { d, t: 0, at: { x: p.x, z: p.z }, told: false, next: 0.35, n: 0, what: api.inside(d.to) }; return true; },
    stop() { on = null; player.earTo = 0; },
    tick(dt) {
      if (!on) return; const L = on; L.t += dt; player.earTo = Math.min(1, L.t / 0.35); const p = player.pos; if (Math.hypot(p.x - L.at.x, p.z - L.at.z) > LISTEN.most || player.down || player.gone || player.fistsUp) { api.stop(); return; }
      if (L.t > L.next) { L.next = L.t + (L.what.kind === 'up' ? 0.62 : L.what.kind === 'talk' ? 3 : LISTEN.again); const w = L.what, who = w.who?.[L.n++ % w.who.length]; if (w.kind === 'talk') playSound('doorTalk', 0.8); else if (w.kind === 'up') playSound('stepWood', 0.16); else if (who) playSound(who.look?.set === 'f' ? 'snoreWoman' : 'snoreMan', 0.45); }
      if (!L.told && L.t > LISTEN.ear) { L.told = true; api.last = L.what; tell(L.what.line); }
    },
  };
  return api;
}

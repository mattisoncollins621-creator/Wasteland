// The two favors and the lines people say in passing (phase 1 step 6, D-092; made conversations in step 8, D-096).
//
// Faye's favor: at her table she gives you three pamphlets to hand to three neighbors by talking to them. Most take
// one; Junie will not, and Odessa will not and remembers it. Tell Faye when three are placed: the Cult thinks
// better of you, and the Council a little less.
// Odessa's favor: she asks you to pull down a Cult banner by the square and bring it to her. The Council thinks
// better of you when she has it. The Cult thinks less of you only if Faye or a townsperson saw it taken, and Faye,
// if it was her, takes it personally and says so the next time you speak to her.
// Each is offered once a day until taken, never by someone who is Wary of you or worse. If the giver dies part-way
// the favor ends and nothing changes. They are asked, done and finished in conversation (src/talk.js; the words are
// in src/data/talk.json); each has its sheet in the handbook (src/quests.js).
//
// Greetings: the first time you look at someone close by, and at most once a game hour each, they say a line that
// fits how they treat you (src/witness.js `attitude`). Someone who will not talk says so.
import * as THREE from 'three';
import { clock } from './clock.js';
import { STANDING, groupOf } from './standing.js';
import { keyOf } from './witness.js';
import { LINES, spoken, mouthFor } from './talk.js';

/**
 * pamphlets: who gives the favor, who gains and who loses, how many to hand out, and how near her table (metres)
 * Faye must be to offer it. banner: the same, and from how far (metres) and how squarely (the cosine of the angle
 * off your line of sight) you can take hold of the cloth. greet: game minutes before the same person greets you again.
 */
export const FAVORS = {
  pamphlets: { giver: 'faye', group: 'cult', against: 'council', count: 3, item: 'pamphlet', table: 3.5, sheet: 'favor-pamphlets' },
  banner: { giver: 'odessa', group: 'council', against: 'cult', item: 'cult_banner', reach: 3.1, facing: 0.82, sheet: 'favor-banner' },
  greet: 60,
};
const first = (n) => (n.person ? n.person.name.split(' ')[0] : null);
const BUSY = new Set(['lesson', 'fight', 'attack', 'flee', 'down', 'dead', 'burn', 'hit', 'rise', 'gun', 'script', 'swim']);
const _d = new THREE.Vector3();

/**
 * memory: the saved memories (the favors are kept with standing); player; area(): the loaded place; witness;
 * standing; dead(): the set of the six who are dead; table: where Faye's table is [x, z]; quests: the handbook's
 * sheets; say(text): a line of narration; speak(npc, line): a person says a line in passing.
 */
export function makeFavors({ memory, player, area, witness, standing, dead, table, quests, say, speak, heard = null }) {
  const F = () => {
    const s = (memory.standing ??= {}); s.favors ??= {};
    s.favors.pamphlets ??= { state: 'none', given: [], asked: [] };
    s.favors.banner ??= { state: 'none', taken: null, seen: false };
    return s.favors;
  };
  const can = (n) => !!n?.sheet?.alive && n.senses && !BUSY.has(n.state) && !(n.gunman && n.hostile);
  const atTable = (n) => Math.hypot(n.obj.position.x - table[0], n.obj.position.z - table[1]) < FAVORS.pamphlets.table;
  const banners = (A) => A.swingers.filter((s) => s.obj.name === 'banner_hang');
  const left = () => FAVORS.pamphlets.count - F().pamphlets.given.length;
  let greeted = new Map();

  const api = {
    get state() { return F(); },
    can, atTable,

    // ---- Faye's favor ----
    /** She brings it up: at her table, not yet taken, and not already today. */
    offersPamphlets(n) { const P = F().pamphlets; return n.person?.id === 'faye' && P.state === 'none' && P.offered !== clock.day && atTable(n); },
    offeredPamphlets() { F().pamphlets.offered = clock.day; },
    startPamphlets() {
      const P = F().pamphlets; if (P.state !== 'none') return false;
      P.state = 'on'; player.sheet.add(FAVORS.pamphlets.item, FAVORS.pamphlets.count); heard?.('pickup');
      quests.start(FAVORS.pamphlets.sheet); quests.fact(FAVORS.pamphlets.sheet, 'left', left(), true); quests.fact(FAVORS.pamphlets.sheet, 'no', null, true); quests.fact(FAVORS.pamphlets.sheet, 'odessa', null, true);
      return true;
    },
    /** Whether a pamphlet can be offered to `n` now. */
    canGive(n) {
      const P = F().pamphlets;
      return P.state === 'on' && can(n) && n.person?.id !== 'faye' && P.given.length < FAVORS.pamphlets.count && !!player.sheet.count(FAVORS.pamphlets.item) && !P.asked.includes(keyOf(n));
    },
    /** A pamphlet is offered to `n`. Returns what they say and whether they took it. */
    give(n) {
      if (!api.canGive(n)) return null;
      const P = F().pamphlets, id = n.person?.id, r = LINES.offer[id] || LINES.offer.townsperson;
      P.asked.push(keyOf(n));
      if (r.takes) { P.given.push(keyOf(n)); player.sheet.remove(FAVORS.pamphlets.item); heard?.('pickup'); }
      if (r.remembers) witness.note(id, 'pamphlet');
      quests.fact(FAVORS.pamphlets.sheet, 'left', left(), true);
      return r;
    },
    /** All three are placed and she has not yet been told. */
    get pamphletsReady() { const P = F().pamphlets; return P.state === 'on' && P.given.length >= FAVORS.pamphlets.count; },
    donePamphlets() {
      const P = F().pamphlets; if (!api.pamphletsReady) return false;
      P.state = 'done';
      standing.move(FAVORS.pamphlets.group, STANDING.moves.favor); standing.move(FAVORS.pamphlets.against, STANDING.moves.against);
      quests.end(FAVORS.pamphlets.sheet, 'done');
      return true;
    },
    /** You have fewer than are left to place (dropped, lost): she has plenty. */
    topUp() {
      const P = F().pamphlets; if (P.state !== 'on') return 0;
      const need = left() - player.sheet.count(FAVORS.pamphlets.item);
      if (need > 0) { player.sheet.add(FAVORS.pamphlets.item, need); heard?.('pickup'); say(`Faye hands you ${need === 1 ? 'another pamphlet' : 'more pamphlets'}.`); }
      return Math.max(0, need);
    },

    // ---- Odessa's favor ----
    offersBanner(n) { const B = F().banner; return n.person?.id === 'odessa' && B.state === 'none' && B.offered !== clock.day; },
    offeredBanner() { F().banner.offered = clock.day; },
    startBanner() {
      const B = F().banner; if (B.state !== 'none') return false;
      B.state = 'on'; quests.start(FAVORS.banner.sheet, ['pay']);
      return true;
    },
    get hasBanner() { return F().banner.state === 'on' && !!player.sheet.count(FAVORS.banner.item); },
    doneBanner() {
      const B = F().banner; if (!api.hasBanner) return false;
      B.state = 'done'; player.sheet.remove(FAVORS.banner.item); heard?.('pickup');
      standing.move(FAVORS.banner.group, STANDING.moves.favor);
      quests.end(FAVORS.banner.sheet, 'done');
      return true;
    },

    /** What talking to this person would come to right now ('' for nothing to do with a favor). Tests read it; the
     *  screen's prompt is only ever "Talk". */
    promptFor(n) {
      if (!can(n)) return '';
      const tone = witness.attitude(n);
      if (!tone || tone === 'refuse') return '';
      const id = n.person?.id, f = F(), P = f.pamphlets, B = f.banner, name = first(n);
      if (id === 'faye' && api.pamphletsReady) return 'Tell Faye the guides are placed';
      if (id === 'odessa' && api.hasBanner) return 'Give Odessa the banner';
      if (id === 'faye' && P.state === 'none' && tone !== 'cold' && atTable(n)) return 'Talk to Faye';
      if (id === 'odessa' && B.state === 'none' && tone !== 'cold') return 'Talk to Odessa';
      if (api.canGive(n)) return `Offer ${name || 'them'} a pamphlet`;
      if (id === 'faye' && P.state === 'on') return 'Talk to Faye';
      if (id === 'odessa' && B.state === 'on') return 'Talk to Odessa';
      return '';
    },
    /** The favor's next step with `n`, done in one go with the line said in passing (tests, and nothing else: in
     *  play it is asked and answered in conversation). Returns whether a favor had anything to do with it. */
    talk(n) {
      const prompt = api.promptFor(n); if (!prompt) return false;
      const id = n.person?.id, f = F(), P = f.pamphlets, B = f.banner, N = LINES.nodes;
      const line = (text) => { speak(n, spoken(text)); n.say?.(mouthFor(text)); };
      if (id === 'faye' && api.pamphletsReady) { api.donePamphlets(); line(N['faye-star'].say); }
      else if (id === 'odessa' && api.hasBanner) { api.doneBanner(); line(N['odessa-banner-done'].say); }
      else if (id === 'faye' && P.state === 'none') { api.startPamphlets(); line(N['faye-favor'].say); }
      else if (id === 'odessa' && B.state === 'none') { api.startBanner(); line(N['odessa-banner'].say); }
      else if (prompt.startsWith('Offer')) { const r = api.give(n); line(r.say); }
      else if (id === 'faye') { if (!api.topUp()) line(N['faye-favor'].say); }
      else line(N['odessa-banner'].say);
      return true;
    },

    /** The Cult banner you could take hold of right now (you have been asked to, it hangs, and you face it close by). */
    bannerNear(A = area()) {
      if (!A || F().banner.state !== 'on' || F().banner.taken != null || player.held || player.sitting) return null;
      const cam = player.camera.position; player.forward(_d);
      let best = null, bd = FAVORS.banner.reach;
      for (const s of banners(A)) {
        const dx = s.center.x - cam.x, dy = s.center.y - cam.y, dz = s.center.z - cam.z, d = Math.hypot(dx, dy, dz);
        if (d < bd && (dx * _d.x + dy * _d.y + dz * _d.z) / (d || 1) > FAVORS.banner.facing) { best = s; bd = d; }
      }
      if (best) quests.fact(FAVORS.banner.sheet, 'theirs');             // (you have looked at it: whose it is)
      return best;
    },
    /** Pull it down: the cloth is yours to carry. Whoever sees it taken decides what the Cult makes of it. */
    pull(A = area()) {
      const s = api.bannerNear(A); if (!s) return false;
      const B = F().banner, all = banners(A);
      if (!player.sheet.add(FAVORS.banner.item)) return false;
      B.taken = all.indexOf(s);
      s.obj.removeFromParent(); A.swingers.splice(A.swingers.indexOf(s), 1);
      heard?.('pickup');
      const seen = A.witnesses(), minds = seen.filter((n) => groupOf(n) !== FAVORS.banner.group), faye = seen.find((n) => n.person?.id === 'faye');
      api.lastPull = { seen: seen.length, minds: minds.length, faye: !!faye };
      say(minds.length ? 'You pull the banner down. Someone saw.' : 'You pull the banner down. Nobody who minds saw.');
      if (minds.length) { B.seen = true; standing.move(FAVORS.banner.against, STANDING.moves.against); }
      // (She says so the next time you speak to her: the Story tab's final script.)
      if (faye) { witness.note('faye', 'banner'); B.fayeSaw = true; }
      return true;
    },
    /** A place has just been built: a banner that was taken is not hanging there. */
    sync(A) {
      const B = F().banner;
      if (A.id !== 'town' || B.taken == null) return;
      const s = banners(A)[B.taken]; if (!s) return;
      s.obj.removeFromParent(); A.swingers.splice(A.swingers.indexOf(s), 1);
    },
    /** Now and then: a favor whose giver has died is over, and nothing changes for it. */
    tick() {
      const f = F(), D = dead();
      for (const key of ['pamphlets', 'banner']) {
        if (f[key].state === 'on' && D.has(FAVORS[key].giver)) { f[key].state = 'ended'; quests.end(FAVORS[key].sheet, 'over'); }
      }
      // (A save from before step 8 with a favor under way: its sheet is opened.)
      if (f.pamphlets.state === 'on' && !quests.get(FAVORS.pamphlets.sheet)) { quests.start(FAVORS.pamphlets.sheet); quests.fact(FAVORS.pamphlets.sheet, 'left', left(), true); for (const k of ['no', 'odessa']) quests.fact(FAVORS.pamphlets.sheet, k, null, true); }
      if (f.banner.state === 'on' && !quests.get(FAVORS.banner.sheet)) quests.start(FAVORS.banner.sheet, ['pay']);
    },

    /** You are looking at `n` close by: they greet you, if they have not within the last game hour. Returns the line. */
    greet(n) {
      if (n.gear) return null;                                    // (the watch have no greetings of their own yet: phase 5)
      const key = keyOf(n), last = greeted.get(key);
      if (last != null && clock.total >= last && clock.total - last < FAVORS.greet) return null;
      if (!can(n) || player.armed) return null;
      const tone = witness.attitude(n); if (!tone) return null;
      const who = n.person || n;
      greeted.set(key, clock.total);
      // (Something about what you have on comes in place of it: src/rumour.js, D-148.)
      const worn = tone !== 'refuse' && api.dress?.(n); if (worn) { api.sayLine(n, worn); return (who.lastGreeting = { tone, line: worn }); }
      const set = LINES.greetings[n.person?.id] || LINES.greetings.townsfolk, own = n.person ? api.own?.(n.person.id, tone) : null;
      // (Somebody older has something to say of you as a kid, once: src/learned.js, D-161.)
      const kid = !own && api.recalls?.(n, tone); if (kid) { api.sayLine(n, kid); return (who.lastGreeting = { tone, line: kid }); }
      const lines = tone === 'refuse' ? [LINES.refusal] : set[tone], line = own ? spoken(own) : lines[(n.index ?? 0) % lines.length];
      speak(n, line); n.say?.(mouthFor(line));
      return (who.lastGreeting = { tone, line });
    },
    /** (tests) Everyone may greet you afresh. */
    forgetGreetings() { greeted = new Map(); },
  };
  return api;
}

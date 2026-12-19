// The two favors and what people say to you (phase 1 step 6, D-092).
//
// Faye's favor: at her table she gives you three pamphlets to hand to three neighbors by talking to them. Most take
// one; Junie will not, and Odessa will not and remembers it. Tell Faye when three are placed: the Cult thinks
// better of you, and the Council a little less.
// Odessa's favor: she asks you to pull down a Cult banner by the square and bring it to her. The Council thinks
// better of you when she has it. The Cult thinks less of you only if Faye or a townsperson saw it taken, and Faye,
// if it was her, takes it personally.
// Each is offered once, never by someone who is Wary of you or worse. If the giver dies part-way the favor ends
// with a note and nothing changes. Until conversations are built (step 8) they are offered and finished with the
// same simple talk prompts as the crate job.
//
// Greetings: the first time you look at someone close by, and at most once a game hour each, they say a line that
// fits how they treat you (src/witness.js `attitude`). Someone who will not talk says so.
import * as THREE from 'three';
import { clock } from './clock.js';
import { STANDING, groupOf } from './standing.js';
import { keyOf } from './witness.js';
import { GREETINGS, REFUSAL, PAMPHLETS, BANNER } from './words.js';

/**
 * pamphlets: who gives the favor, who gains and who loses, how many to hand out, and how near her table (metres)
 * Faye must be to offer it. banner: the same, and from how far (metres) and how squarely (the cosine of the angle
 * off your line of sight) you can take hold of the cloth. greet: game minutes before the same person greets you again.
 */
export const FAVORS = {
  pamphlets: { giver: 'faye', group: 'cult', against: 'council', count: 3, item: 'pamphlet', table: 3.5 },
  banner: { giver: 'odessa', group: 'council', against: 'cult', item: 'cult_banner', reach: 3.1, facing: 0.82 },
  greet: 60,
};
const first = (n) => (n.person ? n.person.name.split(' ')[0] : null);
const BUSY = new Set(['fight', 'attack', 'flee', 'down', 'dead', 'burn', 'hit', 'rise', 'gun', 'script']);
const _d = new THREE.Vector3();

/**
 * memory: the saved memories (the favors are kept with standing); player; area(): the loaded place; witness;
 * standing; dead(): the set of the six who are dead; table: where Faye's table is [x, z];
 * say(text): a line of narration; speak(npc, line): a person says a line; note(text): a short note.
 */
export function makeFavors({ memory, player, area, witness, standing, dead, table, say, speak, note, heard = null }) {
  const F = () => {
    const s = (memory.standing ??= {}); s.favors ??= {};
    s.favors.pamphlets ??= { state: 'none', given: [], asked: [] };
    s.favors.banner ??= { state: 'none', taken: null, seen: false };
    return s.favors;
  };
  const can = (n) => !!n?.sheet?.alive && n.senses && !BUSY.has(n.state) && !n.gunman;
  const atTable = (n) => Math.hypot(n.obj.position.x - table[0], n.obj.position.z - table[1]) < FAVORS.pamphlets.table;
  const banners = (A) => A.swingers.filter((s) => s.obj.name === 'banner_hang');
  let greeted = new Map();

  const api = {
    get state() { return F(); },
    /** What looking at this person offers right now ('' for nothing): the prompt after the E key. */
    promptFor(n) {
      if (!can(n)) return '';
      const tone = witness.attitude(n);
      if (!tone || tone === 'refuse') return '';
      const id = n.person?.id, f = F(), P = f.pamphlets, B = f.banner, name = first(n);
      // What is finished comes first; then a favor not yet asked; then a pamphlet for them; then a reminder.
      if (id === 'faye' && P.state === 'on' && P.given.length >= FAVORS.pamphlets.count) return 'Tell Faye the guides are placed';
      if (id === 'odessa' && B.state === 'on' && player.sheet.count(FAVORS.banner.item)) return 'Give Odessa the banner';
      if (id === 'faye' && P.state === 'none' && tone !== 'cold' && atTable(n)) return 'Talk to Faye';
      if (id === 'odessa' && B.state === 'none' && tone !== 'cold') return 'Talk to Odessa';
      if (P.state === 'on' && id !== 'faye' && P.given.length < FAVORS.pamphlets.count && player.sheet.count(FAVORS.pamphlets.item) && !P.asked.includes(keyOf(n))) return `Offer ${name || 'them'} a pamphlet`;
      if (id === 'faye' && P.state === 'on') return 'Talk to Faye';
      if (id === 'odessa' && B.state === 'on') return 'Talk to Odessa';
      return '';
    },
    /** E on someone. Returns whether a favor had anything to do with it. */
    talk(n) {
      const prompt = api.promptFor(n); if (!prompt) return false;
      const id = n.person?.id, f = F(), P = f.pamphlets, B = f.banner, s = player.sheet;
      if (id === 'faye' && P.state === 'on' && P.given.length >= FAVORS.pamphlets.count) {
        P.state = 'done'; speak(n, PAMPHLETS.done);
        standing.move(FAVORS.pamphlets.group, STANDING.moves.favor); standing.move(FAVORS.pamphlets.against, STANDING.moves.against);
      } else if (id === 'odessa' && B.state === 'on' && s.count(FAVORS.banner.item)) {
        B.state = 'done'; s.remove(FAVORS.banner.item); speak(n, BANNER.done); heard?.('pickup');
        standing.move(FAVORS.banner.group, STANDING.moves.favor);
      } else if (id === 'faye' && P.state === 'none') {
        P.state = 'on'; s.add(FAVORS.pamphlets.item, FAVORS.pamphlets.count); speak(n, PAMPHLETS.ask); heard?.('pickup');
        note('Faye hands you three guides. Offer them to three people.');
      } else if (id === 'odessa' && B.state === 'none') {
        B.state = 'on'; speak(n, BANNER.ask);
        note('Pull down a Cult banner at the corner of the square and bring it to Odessa.');
      } else if (prompt.startsWith('Offer')) {
        const r = PAMPHLETS.replies[id] || PAMPHLETS.replies.townsperson;
        P.asked.push(keyOf(n)); speak(n, r.says);
        if (r.takes) { P.given.push(keyOf(n)); s.remove(FAVORS.pamphlets.item); heard?.('pickup'); }
        if (r.remembers) witness.note(id, 'pamphlet');
        const left = FAVORS.pamphlets.count - P.given.length;
        note(r.takes ? (left ? `${left} more to place.` : 'Three guides placed. Tell Faye.') : `${first(n) || 'They'} will not take one.`);
      } else if (id === 'faye') {
        // (You have dropped or lost them: she has plenty.)
        const left = FAVORS.pamphlets.count - P.given.length, have = s.count(FAVORS.pamphlets.item);
        if (have < left) { s.add(FAVORS.pamphlets.item, left - have); say(`Faye hands you ${left - have === 1 ? 'another guide' : 'more guides'}.`); heard?.('pickup'); } else speak(n, PAMPHLETS.ask);
      } else speak(n, BANNER.ask);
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
      if (faye) { witness.note('faye', 'banner'); speak(faye, BANNER.faye); }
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
      for (const [key, who] of [['pamphlets', 'Faye'], ['banner', 'Odessa']]) {
        if (f[key].state === 'on' && D.has(FAVORS[key].giver)) { f[key].state = 'ended'; note(`${who} is dead. Her favor is over.`); }
      }
    },

    /** You are looking at `n` close by: they greet you, if they have not within the last game hour. Returns the line. */
    greet(n) {
      const key = keyOf(n), last = greeted.get(key);
      if (last != null && clock.total >= last && clock.total - last < FAVORS.greet) return null;
      if (!can(n) || player.armed) return null;
      const tone = witness.attitude(n); if (!tone) return null;
      const who = n.person || n;
      greeted.set(key, clock.total);
      const set = GREETINGS[n.person?.id] || GREETINGS.townsfolk;
      const lines = tone === 'refuse' ? [REFUSAL] : set[tone], line = lines[(n.index ?? 0) % lines.length];
      speak(n, line);
      return (who.lastGreeting = { tone, line });
    },
    /** (tests) Everyone may greet you afresh. */
    forgetGreetings() { greeted = new Map(); },
  };
  return api;
}

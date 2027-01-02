// What the names in src/data/talk.json mean (phase 1 step 8, D-096): the conditions a line can ask about and the
// things a reply can do. A name is a word, or a word and its parts with colons between ("fav:p:start"). The first
// word says whose it is: job (the crate job, src/job.js), fav (the two favors, src/favors.js: p pamphlets, b the
// banner), pq (the pamphlets quest, src/pamphlets.js), and a few that belong to nobody. The lint checks that every
// name the data uses is one of these (tools/lint.mjs).
import { LINES } from './talk.js';
import { cash } from './job.js';
import { firstName } from './character.js';

/** Every condition and action there is, for the lint: a name the data uses must begin with one of these. */
export const TALK_NAMES = {
  cond: ['tone:', 'dead:', 'has:', 'at:table', 'first', 'job:minds', 'job:lastDown', 'job:owed', 'job:on', 'job:open',
    'fav:p:offer', 'fav:p:give', 'fav:p:ready', 'fav:p:handed', 'fav:b:offer', 'fav:b:have', 'fav:b:done', 'fav:b:taken', 'fav:b:fayeSaw', 'pq:', 'trade:here'],
  act: ['met', 'job:start', 'job:pay', 'job:quit', 'fav:p:asked', 'fav:p:start', 'fav:p:offer', 'fav:p:done', 'fav:b:asked', 'fav:b:start', 'fav:b:done', 'fav:b:fayeSaid', 'fav:b:fact:pay', 'pq:', 'trade:open'],
};

/**
 * job, favors, pq: the three pieces of work; witness; director (who is dead); player; quests: the handbook's
 * sheets; memory: the saved memories (who you have met is kept there).
 */
export function makeTalkRules({ job, favors, pq, witness, director, player, quests, memory, trade = null }) {
  const met = () => (memory.met ??= {});
  const key = (c) => c.id || 'f' + (c.npc?.index ?? 0);
  return {
    cond(token, c) {
      const [a, b, d] = token.split(':'), n = c.npc, F = favors.state;
      if (a === 'pq') return pq.cond(token.slice(3), c);
      if (a === 'tone') return c.tone === b;
      if (a === 'trade') return !!trade?.().open(n);                      // (at their counter, or behind their bar: src/trade.js)
      if (a === 'dead') return !!director.dead?.has(b);
      if (a === 'has') return player.sheet.count(b) > 0;
      if (a === 'at') return favors.atTable(n);
      if (a === 'first') return !met()[key(c)];
      if (a === 'job') {
        if (c.id !== 'junie') return false;
        if (b === 'minds') return !!job.minds?.(n);
        if (b === 'lastDown') return job.lastDown;
        if (b === 'owed') return job.state.owed > 0 && !job.state.on;
        if (b === 'on') return !!job.state.on;
        if (b === 'open') return job.open;
      }
      if (a === 'fav' && b === 'p') {
        if (d === 'offer') return favors.offersPamphlets(n);
        if (d === 'give') return favors.canGive(n);
        if (d === 'ready') return c.id === 'faye' && favors.pamphletsReady;
        if (d === 'handed') return F.pamphlets.given.length > 0;          // (you have carried her paper)
      }
      if (a === 'fav' && b === 'b') {
        if (d === 'offer') return favors.offersBanner(n) && pq.state.state !== 'none';      // (her own job comes first)
        if (d === 'have') return c.id === 'odessa' && favors.hasBanner;
        if (d === 'done') return F.banner.state === 'done';
        if (d === 'taken') return F.banner.taken != null;                // (Faye is on her guard)
        if (d === 'fayeSaw') return c.id === 'faye' && !!F.banner.fayeSaw && !F.banner.fayeSaid;
      }
      throw new Error(`Conversations: no condition called "${token}" (src/talkrules.js).`);
    },
    act(token, c) {
      const [a, b, d] = token.split(':'), n = c.npc, F = favors.state;
      if (a === 'pq') return pq.act(token.slice(3), c);
      if (a === 'met') { met()[key(c)] = true; return; }
      if (a === 'trade') { if (c.tone !== 'cold' || player.sheet.perk('moment')) trade().show(n, c.talk.state.text); return; }      // (somebody cold with you sells you nothing)
      if (a === 'job') {
        if (b === 'start') return job.start();
        if (b === 'pay') return job.pay();
        if (b === 'quit') return job.quit();
      }
      if (a === 'fav' && b === 'p') {
        if (d === 'asked') return favors.offeredPamphlets();
        if (d === 'start') return favors.startPamphlets();
        if (d === 'offer') return favors.give(n);
        if (d === 'done') return favors.donePamphlets();
      }
      if (a === 'fav' && b === 'b') {
        if (d === 'asked') return favors.offeredBanner();
        if (d === 'start') return favors.startBanner();
        if (d === 'done') return favors.doneBanner();
        if (d === 'fayeSaid') { F.banner.fayeSaid = true; return; }
        if (d === 'fact') return quests.fact('favor-banner', 'pay');
      }
      throw new Error(`Conversations: no action called "${token}" (src/talkrules.js).`);
    },
    /** A greeting of this person's own that something has changed (shown as written, directions and all), or null. */
    fond: null,
    greeting(n, tone) { return n.person ? pq.greeting(n.person.id, tone) : null; },
    /** The blanks a line can have: {left} crates to go, {gossip} Lottie's line, {after} their line once the quest is over, {warm} their warm greeting. */
    vars(c) {
      const g = witness.lastWith, set = LINES.greetings[c.id] || LINES.greetings.townsfolk;
      return {
        left: job.left,
        owed: cash(job.state.owed),
        gossip: LINES.gossip[g] && !director.dead?.has(g) ? LINES.gossip[g] : LINES.gossip.odessa,
        after: pq.afterLine(c.id) || '',
        warm: set.warm[0],
        name: firstName(player.sheet.name),
      };
    },
  };
}

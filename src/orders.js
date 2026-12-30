// The drifter's jobs (phase 4, build 6's second half, D-156). He never asks anybody to steal anything: he says what somebody would pay for, and he waits. Three of them, one at a
// time, each with so many days: Lottie's bottle opener, out of her pocket; Amos's rifle, out of the chest in the back room; Odessa's catch tally, out of hers. Brought in time it
// is the buyer's price; late, what he would give anybody. Given back, or taken off you, it is over, and he does not mind. No quest needs any of them. The words are part 14,
// section 2, and part 15, section 5, of the plan document's "Phase 4 words" (src/data/trade.json, "drifter.jobs"), and the sheet is a sheet like any other (src/quests.js).
import { clock } from './clock.js';
import { cash } from './job.js';
import { item, kindOfKey, marksOf, TOWN_ID } from './items.js';
import { familyOf } from './crimes.js';
import { QUESTS } from './quests.js';
import WORDS from './data/trade.json';

/** list: what is wanted, whose it is, the buyer's price in Betties and the days there are; rest: days from the end of one to the next. */
export const ORDERS = { list: [{ kind: 'bottle_opener', whose: 'lottie', pay: 30, days: 3 }, { kind: 'lever_rifle', whose: 'amos', pay: 220, days: 5 }, { kind: 'catch_tally', whose: 'odessa', pay: 60, days: 2 }], rest: 1 };
const W = WORDS.drifter.jobs, S = W.sheet, sheetOf = (kind) => `order-${kind}`;
// (His words call you "they" where they say what he does: on the page it is you, as with every line of the kind since D-140.)
const you = (t) => t.replaceAll('where they can see it', 'where you can see it').replaceAll('holds it out to them', 'holds it out to you');
for (const { kind } of ORDERS.list) QUESTS.sheets[sheetOf(kind)] = { title: S.title, tagline: S.tagline, plain: S.plain, goal: '{n}', facts: { days: '{n}' }, ends: S.ends };

/**
 * player; memory: save.memory; quests: the handbook's sheets; heard(kind): a sound; dead(): whether the drifter is; anybody(key): what he gives anybody for a thing;
 * lost(id): whether whoever has it is dead. hub(n, say): what he says and the rest of what you can say to him; paid(n): money has come of it; settled(whose, kind): a theft is made good; back(n, job): the thing is where it was; line(id): what its owner says to that.
 */
export function makeOrders({ player, memory, quests, heard = () => {}, dead = () => false, lost = () => false, anybody = () => 1, hub = (n, say) => ({ say }), paid = () => {}, settled = () => {}, back = () => {}, line = () => '', put = '' }) {
  const O = () => (memory().orders ??= { i: 0, on: null, over: null, told: null, next: 0, no: null }), now = () => clock.total;
  const keyFor = (kind) => [...player.sheet.pack.keys()].find((k) => kindOfKey(k) === kind && player.sheet.stack(k) > 0) || null, jobOf = (kind) => ORDERS.list.find((j) => j.kind === kind);
  const daysLeft = (on) => { const n = Math.max(1, Math.ceil((on.due - now()) / 1440 - 0.002)); return n === 1 ? S.days[1] : S.days[0].replace('{n}', n); };
  const close = (how) => { const o = O(), { kind } = o.on; quests.end(sheetOf(kind), how); o.on = null; o.i++; o.next = Math.round(now() + ORDERS.rest * 1440); return kind; };
  /** It is his (or his buyer's) now, for `price`. */
  const sell = (kind, price) => {
    const o = O(), key = keyFor(kind); if (!key) return false; player.sheet.remove(key, 1); player.sheet.money += price; heard('coins'); paid(price);
    (memory().sold ??= {})[kind] = { to: 'drifter', day: clock.day, from: marksOf(key).s || null }; if (o.on?.kind === kind) close('done'); if (o.over === kind) o.over = null; return true;
  };
  const money = (kind, price) => ({ you: W.catch_tally.money[0], tag: cash(price) });
  const api = {
    ORDERS, get state() { return O(); },
    /** What the page shows for the thing he has asked for: the buyer's price while there is time, and what he gives anybody after. Null: he has not asked for it. */
    price(key) { const o = O(), k = kindOfKey(key); return o.on?.kind === k ? jobOf(k).pay : o.over === k ? anybody(key) : null; },
    /** The next he could tell you of: not one that has been sold already, or that nobody has on them any more. */
    get next() { const o = O(); while (ORDERS.list[o.i] && (memory().sold?.[ORDERS.list[o.i].kind] || (lost(ORDERS.list[o.i].whose) && !keyFor(ORDERS.list[o.i].kind)))) o.i++; return ORDERS.list[o.i] || null; },
    /** The thing itself, set down in front of him. */
    bring(n) {
      const o = O(), kind = o.on?.kind || o.over; if (!kind || !keyFor(kind)) return null; const w = W[kind];
      if (!o.on) { const p = anybody(keyFor(kind)); n.takeHold?.(kind); return { say: W.late, replies: [{ ...money(kind, p), goto: () => { sell(kind, p); n.show?.step('away', 0.5); return hub(n, W.catch_tally.money[1]); } }] }; }
      const p = jobOf(kind).pay, done = (say, how = ['away', 0.5]) => () => { sell(kind, p); n.show?.step(...how); return hub(n, say); }; n.takeHold?.(kind);
      if (kind === 'bottle_opener') return { say: you(w.bring), replies: [{ you: w.you, tag: cash(p), goto: done(w.end, ['away', 1.6]) }] };
      if (kind === 'lever_rifle') return { say: w.bring, replies: [{ ...money(kind, p), goto: done(W.catch_tally.money[1]) }] };
      return { say: w.bring, replies: [{ you: w.tell[0], tag: cash(p), goto: () => { const node = done(w.tell[1], ['still'])(); n.show?.step('away', 1.7); return node; } }, { you: w.mind[0], goto: () => { n.show?.step('out'); return hub(n, you(w.mind[1])); } }, { ...money(kind, p), goto: done(w.money[1]) }] };
    },
    /** "Is anybody looking for something?" */
    ask(n) {
      const o = O(), kind = o.on?.kind || o.over;
      if (kind && keyFor(kind)) return api.bring(n);
      if (o.on) return hub(n, W.waiting);
      if (o.told) { o.told = null; return hub(n, W.gone); }
      const j = api.next; if (!j || now() < o.next || o.no === clock.day) return hub(n, W.none); const w = W[j.kind];
      return { say: w.say, replies: [{ you: w.ask[0], say: w.ask[1] }, ...(w.then ? [{ you: w.then[0], say: w.then[1], if: [(c) => c.talk.state.asked.has(w.ask[0])] }] : []),
        { you: w.yes[0], tag: cash(j.pay), goto: () => { api.take(); return hub(n, w.yes[1]); } }, { you: W.no[0], goto: () => { O().no = clock.day; return hub(n, W.no[1]); } }] };
    },
    /** The way to say it: with the thing in your pack, its name goes in front. */
    reply(n) { const o = O(), kind = o.on?.kind || o.over, have = kind && keyFor(kind); return { you: W.ask, tag: have ? item(have).name : null, goto: () => api.ask(n) }; },
    take() { const o = O(), j = api.next; if (!j || o.on) return false; o.on = { kind: j.kind, t: Math.round(now()), due: Math.round(now() + j.days * 1440) }; o.over = null; quests.start(sheetOf(j.kind)); api.sheet(); return true; },
    sheet() { const on = O().on; if (!on) return; const id = sheetOf(on.kind), goal = keyFor(on.kind) ? S.then : S.goals[on.kind], q = quests.get(id); if (!q) return; if (q.n.goal !== goal) quests.vary(id, { goal }); const d = daysLeft(on); if (q.n.days !== d) quests.fact(id, 'days', d, true); },
    /** It has gone back to whose it was, by your hand or the watch's. kinds: what was. */
    gaveBack(kinds) { const o = O(); if (o.on && kinds.includes(o.on.kind) && !keyFor(o.on.kind)) { close('back'); o.told = true; } if (o.over && kinds.includes(o.over) && !keyFor(o.over)) o.over = null; },
    /** What you can say to somebody whose thing it is, when you have it on you: there it is. */
    giveBack(n) {
      const id = n.person?.id, out = []; if (!id) return out;
      for (const j of ORDERS.list) { const key = keyFor(j.kind); if (!key || !familyOf(j.whose).includes(id) || marksOf(key).s !== TOWN_ID) continue; out.push({ you: put, tag: item(key).name, goto: () => { player.sheet.remove(key, 1); heard('pickup'); settled(j.whose, j.kind); back(j); api.gaveBack([j.kind]); return { say: line(id), last: true }; } }); }
      return out;
    },
    tick() {
      const o = O(); if (!o.on) return; if (dead()) { quests.end(sheetOf(o.on.kind), 'dead'); o.on = null; o.i = ORDERS.list.length; return; }
      if (now() >= o.on.due) { o.over = close('late'); return; } api.sheet();
    },
    /** Where the map points: whose it is, or his camp once you have it. */
    get mark() { const on = O().on; return on ? { whose: jobOf(on.kind).whose, kind: on.kind, have: !!keyFor(on.kind) } : null; },
  };
  return api;
}

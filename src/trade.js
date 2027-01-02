// Buying, selling and haggling (phase 4, build 6, D-155). The words are parts 5, 14 and 15 of the plan document's "Phase 4 words", word for word (src/data/trade.json);
// the page they are said on is src/tradepage.js. This file is the rules: what each trader has, what they pay, and how a price is argued down.
//
// What a trader has for sale is what is really there: the clothes on Amos's rack, the bottles on Lottie's bar, the guns on the drifter's table (Area.sell). Buy one and
// it is gone from its place; steal one and there is one less to buy. In three days there is another where it was, and each trader's money is back to what they keep.
//
// One price rule (so that every later trader is only a line in TRADERS): a thing's worth, times what this trader adds, is the price on the shelf. It is the same for
// everybody. What your Barter, your charm and your standing do is how far below it (or above it, when you sell) they can be brought by arguing, a quarter at most.
import { clock } from './clock.js';
import { isGun } from './guns.js';
import { item, kindOf, kindOfKey, marksOf, stackKey, TOWN_ID } from './items.js';
import { groupOfId } from './standing.js';
import { goneBad } from './condition.js';
import { GROW, PERK } from './perks.js';
import { wears, wornOf } from './wear.js';
import WORDS from './data/trade.json';

const THINGS_TO_PUT_IT_IN = new Set(['mug', 'bottle', 'jug', 'bowl', 'plate']);
/**
 * at        where they trade: the place, and the name of the spot they must be standing at (the drifter: anywhere in his camp)
 * adds      what the price on the shelf is, for each Betty a thing is worth; dear: prices of their own, for what is scarce
 * pays      the share of its worth they give for a thing (the drifter: stolen or not, and no more than that)
 * till      what they have to spend, once they have had a few days
 * haggles   whether they do; always: what never runs out (the bottles on Lottie's bar stay there: what you buy comes from under it. Matt, Jan 1)
 * wants     what they buy
 */
export const TRADERS = {
  amos: { at: ['store', 'counter'], adds: 1.17, dear: { lamp_oil: 10, torch: 3, ammo_box: 18 }, pays: 0.5, till: 120, haggles: true, wants: (k, it) => it.worth > 0 && !isGun(k) && !/^company_|^baton$/.test(k) },
  lottie: { at: ['pub', 'bar'], adds: 1.17, dear: { stew: 4 }, pays: 0.5, till: 60, haggles: true, always: ['stew', 'beer'], wants: (k, it) => it.kind === 'food' || THINGS_TO_PUT_IT_IN.has(k) },
  drifter: { at: ['town', null], adds: 1.26, dear: { homemade_gun: 20, machete: 30, flare_gun: 45, revolver: 150, ammo_box: 18, flare_pair: 12, lockpick: 8 }, pays: 1 / 3, till: 80, haggles: false, wants: (k, it) => it.worth >= 2 && !['food', 'key', 'note', 'quest', 'keepsake'].includes(it.kind) },
};
/**
 * days      game days until what was bought is on the shelf again, and the money back to what it was
 * patience  how many offers they will sit through; eases: game minutes for one of them to come back
 * room      how much of the price arguing can take off (or put on): to begin with, for each point of Barter, for each point of Charm over 5, for a warm welcome or a cold one,
 *           by chance either way (the same all day), and the least and the most
 *           (state: how much of what you are in, tipsy or drunk, counts here too: D-159)
 * rude      an offer worse than this share of the price is an insult; near: within this much of what they would take, you are getting closer
 * gives     how far towards what they would take they come, each time you get closer
 * lot       how many rounds are sold at a time; worn: the share of its price a thing worn right through has lost (D-161: until then a wreck sold for what a new one did)
 */
export const TRADE = { days: 3, patience: 5, eases: 60, room: { from: 0.05, barter: 0.0016, charm: 0.01, warm: 0.04, cold: -0.04, luck: 0.03, least: 0.03, most: 0.25, state: 0.2 }, rude: 0.5, near: 0.12, gives: 0.45, lot: 6, worn: 0.6 };

const hash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return ((h >>> 0) % 1000) / 1000; };
const STEW = { name: WORDS.food.stew.name, about: WORDS.food.stew.about, worth: 3, lb: 0, kind: 'food' };
/** What is left of a thing's price for the wear on it. soft: how much of that loss is still taken off (Vintage: src/perks.js). */
const wornShare = (key, soft = 1) => (wears(key) ? 1 - TRADE.worn * soft * wornOf(key) / 100 : 1);
/** The price on the shelf (or on the board) at `id`'s, for one of a kind. */
export const shelfPrice = (id, key) => { const T = TRADERS[id], k = kindOfKey(key); return Math.max(1, Math.round((T.dear[k] ?? (wareOf(key).worth || 0) * T.adds) * wornShare(key))); };
export const wareOf = (key) => (key === 'stew' ? STEW : item(key));

/**
 * player; area(); memory: save.memory; tone(n): how they are with you; barks: what has been said lately; owned(d): whose a loose thing is;
 * peaceful(n): whether the drifter has nothing against you; asked(key): what the drifter will pay for the thing he told you of (src/orders.js), or null.
 */
export function makeTrade({ player, area, memory, tone, barks, owned, peaceful, asked = () => null }) {
  const now = () => clock.total, knows = (k) => player.sheet.perk(k);
  /** What they keep to spend, and how many offers they will sit through, with somebody they have come to know (src/perks.js). */
  const till = (id) => TRADERS[id].till * (knows('pockets') ? PERK.pockets : 1), most = () => TRADE.patience + (knows('patience') ? PERK.patience : 0);
  /** What is remembered of a trader: { money, t, out, pat, patT, extra, lines, day, met }. */
  const S = (id) => { const all = (memory().trade ??= {}), T = TRADERS[id], s = (all[id] ??= { money: T.till, t: now(), out: null, pat: TRADE.patience, patT: now(), extra: {}, lines: {}, day: clock.day }); return s; };
  /** Days have gone by: their money goes back towards what they keep, what you sold them is sold on, their patience comes back. */
  const settle = (id) => {
    const s = S(id), keep = till(id), t = now(), days = (t - s.t) / 1440;
    if (knows('pockets') && !s.deep) { s.deep = true; s.money = Math.round(s.money + keep - TRADERS[id].till); } if (knows('patience') && !s.calm) { s.calm = true; s.pat = Math.min(most(), s.pat + PERK.patience); }      // (there at once: you have just picked it)
    if (days >= 0.25) { const step = keep * days / TRADE.days; s.money = Math.round(s.money < keep ? Math.min(keep, s.money + step) : Math.max(keep, s.money - step)); s.t = t; }
    for (const [k, e] of Object.entries(s.extra)) if (t - e.t >= TRADE.days * 1440) delete s.extra[k];
    if (s.day !== clock.day) { s.day = clock.day; s.lines = {}; s.out = null; }
    const back = Math.floor((t - s.patT) / TRADE.eases); if (back > 0) { s.pat = Math.min(most(), s.pat + back); s.patT = t; }
    return s;
  };
  const priceOf = shelfPrice;
  /** What you are like to stand next to (D-160): clean, it is a little less; filthy, or with blood on you, it is more, and what they give you is less. (The drifter has no opinion.) */
  const face = (id) => (id === 'drifter' ? 1 : player.sheet.cond?.price ?? 1), forYou = (id, key) => Math.max(1, Math.round(priceOf(id, key) * face(id) * (id === 'lottie' && knows('usual') && wareOf(key).kind === 'food' ? PERK.usual : 1))), toYou = (id, key, n) => { const p = api.paysFor(id, key, n); return p && Math.max(1, Math.round(p / face(id))); };
  /** What they give for `n` of it, before any arguing. */
  const paysFor = (id, key, n = 1) => { const it = item(key), k = kindOfKey(key), M = marksOf(key), burnt = +(M.b || 0), share = id === 'drifter' && M.s && knows('noquestions') ? PERK.noquestions : TRADERS[id].pays; return it.worth > 0 ? Math.max(1, Math.round(it.worth * n * share * wornShare(key, knows('vintage') ? PERK.vintage : 1) * (['lamp_oil', 'lantern', 'candle'].includes(k) ? 1 - burnt / 125 : 1))) : 0; };
  /** How much of a price arguing can move, for this thing today. */
  const roomFor = (id, n, key) => {
    const R = TRADE.room, s = player.sheet, t = tone(n);
    return Math.max(R.least, Math.min(R.most, R.from + s.skills.barter * R.barter + (s.attributes.charm - 5) * R.charm + (t === 'warm' ? R.warm : t === 'cold' ? R.cold : 0) + (s.cond?.speech || 0) * R.state + (hash(`${id}${kindOfKey(key)}${clock.day}`) - 0.5) * 2 * R.luck));
  };
  const lineOf = (side, key) => `${side}:${key}`;

  const api = {
    TRADERS, TRADE, WORDS, S, settle, priceOf, paysFor, roomFor, most, till,
    /** Whether `value` is close to the lowest they will go, for somebody who can tell (Getting Warmer). */
    warm: (D, value, shelf = D.shelf) => knows('warmer') && D.best < shelf && Math.abs(value - D.best) <= Math.max(1, Math.round(shelf * PERK.warmer)),
    who: (n) => (n?.gunman ? 'drifter' : TRADERS[n?.person?.id] ? n.person.id : null),
    /** Whether `n` is where they sell things, and willing. */
    open(n) {
      const id = api.who(n); if (!id || !n.sheet?.alive) return false; const [place, spot] = TRADERS[id].at; if (area()?.id !== place) return false;
      if (id === 'drifter') return peaceful(n) && n.canBeSent();
      return n.state === 'act' && n.spot?.name === spot;
    },
    /** What they have: [{ key, name, n, price, things, gone, extra }]. gone: they had it, and it has been bought, or stolen. */
    stock(id) {
      const A = area(), s = settle(id), out = [], here = A.dynamics.filter((d) => d.sale === id && !d.gone && !d.free && d !== player.held && owned(d));
      for (const k of TRADERS[id].always || []) out.push({ key: k, name: wareOf(k).name, n: Infinity, price: forYou(id, k), things: [] });
      for (const kind of A.forSale?.[id] || []) {
        if (TRADERS[id].always?.includes(kind)) continue;
        const L = here.filter((d) => kindOf(d.id) === kind), byKey = new Map(); for (const d of L) { const key = stackKey(kind, d.marks); byKey.set(key, [...(byKey.get(key) || []), d]); }
        if (!L.length) out.push({ key: kind, name: item(kind).name, n: 0, price: forYou(id, kind), things: [], gone: true }); for (const [key, things] of byKey) out.push({ key, name: item(key).name, n: things.length, price: forYou(id, key), things });
      }
      const order = ['food', 'aid', 'light', 'tool', 'mend', 'weapon', 'ammo', 'gear']; out.sort((a, b) => order.indexOf(wareOf(a.key).kind) - order.indexOf(wareOf(b.key).kind));
      for (const [key, e] of Object.entries(s.extra)) { const had = out.find((x) => x.key === key); if (had) { if (had.n !== Infinity) { had.n += e.n; had.gone = false; had.extra = e.n; } } else out.push({ key, name: item(key).name, n: e.n, price: forYou(id, key), things: [], extra: e.n }); }
      return out;
    },
    /** What you have, as they see it: [{ key, name, n, lot, price, wants, stolen }]. What you are wearing is not offered. */
    yours(id) {
      const s = player.sheet, worn = new Set(Object.values(s.gear).filter(Boolean)), out = [];
      for (const [key, have] of s.pack) {
        const n = have - (worn.has(key) ? 1 : 0), kind = kindOfKey(key), it = item(key); if (n <= 0 || it.handsOnly) continue; const lot = it.kind === 'ammo' && !it.gives ? Math.min(n, TRADE.lot) : 1, his = id === 'drifter' ? asked(key) : null, wants = his != null || !goneBad(key) && kind !== 'watch_shotgun' && !!TRADERS[id].wants(kind, it);
        out.push({ key, name: it.name, n, lot, wants, price: his ?? (wants ? toYou(id, key, lot) : 0), his: his != null, stolen: marksOf(key).s === TOWN_ID });
      }
      return out.sort((a, b) => b.wants - a.wants || a.name.localeCompare(b.name));
    },

    // ---- A price, argued ----
    /** Where a deal stands: { shelf, ask, room, best, argued }. best: what they would take (or give) in the end. */
    deal(id, n, side, key, shelf) {
      const s = S(id), k = lineOf(side, key), L = s.lines[k], room = roomFor(id, n, key), best = side === 'buy' ? Math.max(1, Math.floor(shelf * (1 - room) + 0.35)) : Math.max(shelf, Math.ceil(shelf * (1 + room) - 0.35));
      return { shelf, ask: L && L.shelf === shelf ? L.ask : shelf, room, best, argued: !!L && L.shelf === shelf, last: L?.last ?? null };
    },
    /** Whether they will hear an offer today. */
    hears(id) { return TRADERS[id].haggles && S(id).out == null && S(id).pat > 0; },
    /**
     * You name a price. Returns { how, ask }: 'yes' (they take it), 'hurt' (and it cost them), 'closer', 'low', 'rude', 'going' (their patience is), 'last' (this
     * is their last), 'out' (no more today). What they ask moves toward you only when you are getting closer, or it is their last.
     */
    offer(id, n, side, key, shelf, value) {
      const s = settle(id), D = api.deal(id, n, side, key, shelf), buy = side === 'buy', k = lineOf(side, key); if (!api.hears(id)) return { how: 'out', ask: shelf };
      const good = buy ? value >= D.best : value <= D.best; if (good) return { how: value === D.best && D.best !== shelf && Math.abs(shelf - D.best) >= shelf * 0.12 ? 'hurt' : 'yes', ask: value };
      const rude = buy ? value < shelf * TRADE.rude : value > shelf / TRADE.rude + 1, near = !rude && Math.abs(value - D.best) <= Math.max(1, shelf * TRADE.near) && (D.last == null || (buy ? value > D.last : value < D.last));
      s.pat = Math.max(0, s.pat - (rude ? 2 : 1)); s.patT = now(); let ask = D.ask;
      if (near) ask += Math.round((D.best - ask) * TRADE.gives) || (ask === D.best ? 0 : Math.sign(D.best - ask)); if (s.pat === 1) ask = Math.round((ask + D.best) / 2);
      if (s.pat <= 0) { s.out = clock.day; s.lines = {}; return { how: 'out', ask: shelf }; }
      s.lines[k] = { shelf, ask, last: value }; return { how: s.pat === 1 ? 'last' : rude ? 'rude' : s.pat === 2 ? 'going' : near ? 'closer' : 'low', ask };
    },
    /** It is agreed: the money and the thing change hands. x: a line of `stock` or `yours`. Returns what was handed over. */
    close(id, side, x, price, argued = false) {
      const s = S(id), P = player.sheet, A = area(); delete s.lines[lineOf(side, x.key)]; s.pat = Math.min(most(), s.pat + 1); s.deals = (s.deals || 0) + 1;
      { const G = GROW.barter; P.use('barter', argued ? Math.min(G.most, G.argued + price * G.worth + Math.abs(price - x.price) * G.down) : Math.min(G.argued, G.plain + price * G.plainWorth)); }
      if (side === 'buy') {
        if (P.money < price) return null; P.money -= price; s.money += price; if (x.key === 'stew') return { key: 'stew', n: 1 };
        const d = x.things[0]; if (d) { A.take(d); (A.brokenAt ??= new Map()).set(d.id, Math.round(now())); } else { const e = s.extra[x.key]; if (e && !(e.n -= 1)) delete s.extra[x.key]; }
        // (What is his to sell is yours now: no mark of any theft on it, unless it was stolen when he bought it.)
        const gives = item(x.key).gives; if (gives) P.add(gives[0], gives[1]); else P.add(x.key, 1); return { key: gives ? gives[0] : x.key, n: gives ? gives[1] : 1 };
      }
      if (s.money < price) return null; P.remove(x.key, x.lot); P.money += price; s.money -= price; const as = stackKey(x.key, { d: null, g: null, m: null }), e = (s.extra[as] ??= { n: 0, t: now() }); e.n += x.lot; e.t = now();      // (washed, before it goes on a shelf)
      // (Somebody else's thing, sold on: kept for the quests that ask. Act two's quest 7 wants to know what became of Amos's rifle.)
      const s0 = marksOf(x.key)?.s; if (s0) (memory().sold ??= {})[kindOfKey(x.key)] = { to: id, day: clock.day, from: s0 };
      return { key: x.key, n: x.lot };
    },

    // ---- What they say ----
    /** One of their lines of a kind: one that has not been heard for a while, or the plain one, or nothing. */
    line(id, what, plain = null, again = true) {
      const L = [].concat(WORDS[id][what] || []); if (!L.length) return null; const up = L.filter((t) => !barks.resting(t)); if (!up.length) return plain ? WORDS[id].plain?.[plain] || L[0] : again ? L[0] : null;
      const t = up[Math.floor(Math.random() * up.length)]; barks.heard({ text: t }); return t;
    },
    /** What they say to an offer. */
    answer(id, how) { return api.line(id, { yes: 'deal', hurt: 'hurt', closer: 'closer', low: 'low', rude: 'insult', going: 'going', last: 'last', out: 'out' }[how], { yes: 'deal', hurt: 'deal', closer: 'more', low: 'no', rude: 'no' }[how] || null); },
    /** Whose it was, if it was one of theirs or their family's. */
    group: (id) => groupOfId(id),
  };
  return api;
}

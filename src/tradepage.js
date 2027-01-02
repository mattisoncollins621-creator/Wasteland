// The trading page (phase 4, build 6, D-155): a page of the handbook that is on none of its tabs, as the one for searching a body is. What the trader has is on the left,
// what you have on the right, and the deal lies between you: the thing in hand, its price, your offer, how much more of this they will put up with, and what to do about it.
// The world waits while it is open. The ring (a controller, the arrow keys) goes down the lists and across to the deal; choosing a line goes to the deal, and B or Esc leaves.
// What they say is written under their name as they say it. The words are src/data/trade.json; the rules, src/trade.js.
import { cash } from './job.js';
import { item, markWords, marksOf } from './items.js';
import { wareOf } from './trade.js';
import { PERK_WORDS } from './perks.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => (n > 0 && n < 0.1 ? Math.round(n * 100) / 100 : Math.round(n * 10) / 10);
/** What somebody says as it is shown: whatever is not said out loud slants. */
export const spokenHtml = (t) => esc(t).replace(/\*/g, '').replace(/(^|”)([^“”]+)(“|$)/g, (m, a, b, c) => (b.trim() ? `${a}<i>${b}</i>${c}` : m));

/**
 * $: document.getElementById; player; book; trade (src/trade.js); nameOf(id): what a trader is called; heard(kind): a sound;
 * onStolen(n, line): they have seen that it is stolen; onOwn(n, line): it is their own; onEat(key): it is eaten here and now; onHis(n): you have put down the very thing the drifter asked for (src/orders.js); onClose(n, line): the page is shut, and what they say to that.
 */
export function makeTradePage({ $, player, book, trade, nameOf, heard = () => {}, onStolen = () => {}, onOwn = () => {}, ownOf = () => false, onEat = () => {}, onSale = () => {}, onHis = () => {}, onClose = () => {} }) {
  const body = $('tradebody'), head = $('bookhead'), W = trade.WORDS.page, money = (t, n, who = '') => t.replace('(Name)', who).replace('{n} Betties', cash(n));
  let bye = null;
  const api = {
    who: null, id: null, side: 'buy', sel: null, value: null, said: '', dealt: 0, started: false, last: null,
    get open() { return book.is('trade'); },
    /** Open it on `n`, who has just said `line`. */
    show(n, line = '') {
      const id = trade.who(n); if (!id) return false; Object.assign(api, { who: n, id, side: 'buy', sel: null, value: null, said: line, dealt: 0, started: false, sold: false, short: false, last: null }); bye = null; trade.settle(id);
      const L = trade.stock(id); api.sel = (L.find((x) => !x.gone) || L[0])?.key || null; const shown = book.show('trade'); heard('page'); return shown;
    },
    lines(side = api.side) { return side === 'buy' ? trade.stock(api.id) : trade.yours(api.id); },
    /** The line in hand, and where the deal on it stands. */
    get line() { if (!api.who) return null; return api.lines().find((x) => x.key === api.sel) || null; },
    get deal() { const x = api.line; return x && !(api.side === 'sell' && !x.wants) ? trade.deal(api.id, api.who, api.side, x.key, x.price) : null; },
    render() {
      const n = api.who; if (!body || !n) return; const id = api.id, s = trade.S(id), name = nameOf(id);
      head.innerHTML = `<h2>${esc(name)}</h2><span class="aside"><b>${esc(W.company)}</b><br>${esc(W.aside)}</span>`;
      const stock = api.lines('buy'), yours = api.lines('sell'); let cur = (api.side === 'buy' ? stock : yours); if (!cur.some((x) => x.key === api.sel)) { if (!cur.length) { api.side = 'buy'; cur = stock; } api.sel = cur.find((x) => !x.gone)?.key || cur[0]?.key || null; api.value = null; }
      const row = (side) => (x) => { const on = side === api.side && x.key === api.sel, marks = markWords(x.key), n_ = x.n === Infinity ? '' : side === 'sell' && x.lot > 1 ? ` × ${x.lot}${x.n > x.lot ? ` <small>of ${x.n}</small>` : ''}` : x.n > 1 ? ` × ${x.n}` : ''; return `<div class="it${on ? ' on' : ''}${x.gone || (side === 'sell' && !x.wants) ? ' off' : ''}" data-nav data-side="${side}" data-kind="${esc(x.key)}"${on ? ' data-first' : ''}><span>${esc(x.name)}${n_}${marks ? ` <small class="${marksOf(x.key).s ? 'mark' : 'left'}">(${esc(marks)})</small>` : ''}</span><span>${x.gone ? '0' : side === 'sell' && !x.wants ? '–' : x.price}</span></div>`; };
      const list = (side, title, L) => `<div class="list"><h3>${esc(title)}<small>${esc(W.price)}</small></h3>${L.map(row(side)).join('')}</div>`;
      body.innerHTML = `<p class="said">${spokenHtml(api.said)}</p>
        <div class="top"><span>${esc(money(W.theirs, s.money, name))}</span><span>${esc(money(W.money, player.sheet.money))}</span></div>
        <div class="cols">${list('buy', W.forSale, stock)}<div class="about" id="tradedeal"></div>${list('sell', W.yours, yours)}</div>`;
      api.renderDeal();
    },
    renderDeal() {
      const box = $('tradedeal'); if (!box) return; const x = api.line, id = api.id, T = trade.TRADERS[id], buy = api.side === 'buy', leave = `<button class="quiet" data-act="leave">${esc(W.leave)}</button>`;
      if (!x) { box.innerHTML = `<div class="acts">${leave}</div>`; return; }
      const it = wareOf(x.key), D = api.deal, s = trade.S(id), lot = !buy && x.lot > 1 ? ` × ${x.lot}` : ''; api.value ??= D?.ask ?? 0;
      let deal = '';
      if (D && !x.gone) {
        const can = buy ? player.sheet.money >= D.ask : true, hears = trade.hears(id), ways = T.haggles && hears;
        const lo = buy ? Math.max(1, Math.floor(D.shelf * 0.4)) : D.ask, hi = buy ? D.ask : Math.max(D.ask + 2, Math.ceil(D.shelf * 1.7)), v = (api.value = Math.max(lo, Math.min(hi, api.value)));
        deal = `<p class="price"><span>${esc(W.price)}</span><b>${D.ask !== D.shelf ? `<s>${D.shelf}</s> ` : ''}${esc(cash(D.ask))}</b></p>`;
        if (T.haggles) deal += `<label class="offer${ways ? '' : ' off'}"><span>${esc(W.offer)}</span><b id="offern">${esc(cash(v))}</b><input type="range" id="offer" min="${lo}" max="${hi}" step="1" value="${v}"${ways && hi > lo ? '' : ' disabled'}></label>${buy && ways && player.sheet.perk('warmer') ? `<p class="warm${trade.warm(D, v) ? ' on' : ''}" id="offerwarm">${esc(PERK_WORDS.warmer)}</p>` : ''}
          <p class="patience"><span>${esc(W.patience)}</span><i>${Array.from({ length: trade.most() }, (_, i) => `<u${i < s.pat && s.out == null ? ' class="in"' : ''}></u>`).join('')}</i></p>`;
        deal += `<div class="acts">${T.haggles ? `<button data-act="offer"${ways && hi > lo ? '' : ' disabled'}>${esc(W.make)}</button>` : ''}<button data-act="take"${can ? '' : ' disabled'}>${esc(T.haggles ? (buy ? W.pay : W.take) : buy ? W.buy : W.sell)}</button>${leave}</div>`;
      } else deal = `<div class="acts">${buy ? '' : `<button data-act="take">${esc(W.sell)}</button>`}${leave}</div>`;
      box.innerHTML = `<h4>${esc(it.name)}${lot}</h4><p>${esc(it.about || '')}</p>${x.key === 'stew' ? '' : `<p><small>Weight ${num(it.lb * (x.lot || 1))} lb</small></p>`}${deal}`;
    },
    /** The ring has come onto a line (or it was pointed at): that is the thing in hand. */
    pick(side, key) { if (side === api.side && key === api.sel) return; api.side = side; api.sel = key; api.value = null; for (const el of body.querySelectorAll('.it')) el.classList.toggle('on', el.dataset.side === side && el.dataset.kind === key); api.renderDeal(); },
    /** A line is chosen: on to the deal. (What has gone, they say so.) */
    choose(side, key) {
      api.pick(side, key); const x = api.line; if (!x) return; if (x.gone) { api.tell(trade.line(api.id, 'gone')); return; }
      if (side === 'sell' && !api.sold && x.wants && (!x.stolen || api.id === 'drifter')) { api.sold = true; api.tell(trade.line(api.id, 'sell'), false); }
      // (More than you have, once a visit: part 15, section 6. A little short: what they would take in the end is no more than what is in your pocket.)
      if (side === 'buy' && !api.short && player.sheet.money < api.deal.ask) { api.short = true; const H = trade.TRADERS[api.id].haggles; api.tell(trade.WORDS[api.id][!H || (trade.hears(api.id) && api.deal.best <= player.sheet.money) ? 'short' : 'wayShort'], false); } book.nav?.put($('tradedeal')?.querySelector('input:not([disabled]), button:not([disabled])'));
    },
    tell(line, draw = true) { if (line) { api.said = line; const el = body.querySelector('.said'); if (el) el.innerHTML = spokenHtml(line); if (api.who) api.who.say?.(Math.min(5, 0.6 + line.length * 0.05)); } if (draw) api.render(); },
    /** The slider has been moved. */
    slide(v) {
      api.value = +v; const el = $('offern'); if (el) el.textContent = cash(api.value); const D = api.deal; if (D) $('offerwarm')?.classList.toggle('on', trade.warm(D, api.value)); if (api.started) return; api.started = true;
      const x = api.line, food = wareOf(x.key).kind === 'food' && x.key !== 'beer', t = api.side === 'sell' ? null : api.id === 'lottie' ? (x.key === 'beer' ? trade.line('lottie', 'start', null, false) : food ? trade.line('lottie', 'startFood', null, false) : null) : trade.line(api.id, 'start', null, false); if (t) api.tell(t, false);
    },
    /** What nobody here will take off you, whatever the price; true if it was one of those. */
    refused(x) {
      const id = api.id, key = x.key; if (x.his) { api.last = 'his'; bye = false; onHis(api.who); return api.last; } if (/^watch_shotgun/.test(key)) { api.tell(trade.line(id, 'gun')); return (api.last = 'gun'); }
      if (x.stolen && id !== 'drifter') { const n = api.who, own = ownOf(n, key), t = own ? trade.line(id, 'own') || trade.line(id, 'stolen') : trade.line(id, 'stolen'); api.last = own ? 'own' : 'stolen'; bye = false; (own ? onOwn : onStolen)(n, t, x); return api.last; }
      if (!x.wants) { api.tell(trade.rot?.(id, x.key) || trade.line(id, 'no')); return (api.last = 'no'); }
      return null;
    },
    /** Make the offer that the slider is at. */
    offer(v = api.value) {
      const x = api.line, D = api.deal; if (!x || x.gone) return null; if (api.side === 'sell' && api.refused(x)) return api.last; if (!D) return null; api.value = v; if (v === D.ask) return api.take();
      if (api.side === 'buy' && player.sheet.money < v) return null; if (api.side === 'sell' && trade.S(api.id).money < v) { api.tell(trade.line(api.id, 'poor')); return (api.last = 'poor'); }
      api.touched = true; const r = trade.offer(api.id, api.who, api.side, x.key, x.price, v); if (r.how === 'yes' || r.how === 'hurt') return api.done(x, v, r.how, true);
      heard('page'); api.last = r.how; const say = trade.answer(api.id, r.how); api.value = r.how === 'out' ? null : api.side === 'buy' ? Math.min(v, r.ask) : Math.max(v, r.ask); api.tell(say); api.back(r.how === 'out' ? 'take' : null); return r.how;
    },
    /** Pay what is asked, or take what is given. */
    take() {
      const x = api.line, D = api.deal, id = api.id; if (!x || x.gone) return null; if (api.side === 'sell' && api.refused(x)) return api.last; if (!D) return null;
      if (api.side === 'buy' && player.sheet.money < D.ask) return null; if (api.side === 'sell' && trade.S(id).money < D.ask) { api.tell(trade.line(id, 'poor')); return (api.last = 'poor'); }
      return api.done(x, D.ask, D.argued ? 'yes' : 'first', D.argued);
    },
    done(x, price, how, argued) {
      const id = api.id, side = api.side, got = trade.close(id, side, x, price, argued); if (!got) return null; api.dealt++; heard('coins'); api.last = how; const special = onSale(id, side, got, price);
      if (id === 'drifter') api.said = (side === 'sell' && x.stolen && trade.line(id, 'stolen', null, false)) || trade.line(id, side === 'buy' ? 'bought' : 'sold');
      else api.said = how === 'first' && side === 'buy' ? trade.line(id, 'first', 'deal') : trade.answer(id, how === 'hurt' ? 'hurt' : 'yes');
      if (typeof special === 'string') api.said = special;      // (Amos, the first time you buy a lockpick: D-158)
      api.value = null; if (got.key === 'stew') { bye = api.said; onEat('stew', api.who); return how; }
      const was = side === 'buy' ? null : api.sel; api.render(); if (was && api.sel !== was) api.renderDeal(); api.who.say?.(1.4); api.back(); return how;
    },
    /** After a deal, or an answer: the ring is where it was on the deal, or on the line in hand if that is gone. */
    back(act = null) { const b = $('tradedeal'); book.nav?.put((act && b?.querySelector(`[data-act="${act}"]:not([disabled])`)) || (api.line && b?.querySelector('#offer:not([disabled])')) || (api.line && b?.querySelector('[data-act="take"]:not([disabled])')) || body.querySelector('[data-first]') || b?.querySelector('button')); },
    /** The page is shut (whichever way): what they say to that, unless they have already said it. */
    left() { const n = api.who, id = api.id; if (!n) return; api.who = null; const t = bye != null ? bye : api.dealt && id !== 'drifter' ? null : trade.line(id, 'walk', null, id === 'drifter'); api.touched = false; onClose(n, t || null); },
  };
  body?.addEventListener('click', (e) => {
    const line = e.target.closest('.it'); if (line) { api.choose(line.dataset.side, line.dataset.kind); return; }
    const b = e.target.closest('button[data-act]'); if (!b) return; if (b.dataset.act === 'offer') api.offer(); else if (b.dataset.act === 'take') api.take(); else if (b.dataset.act === 'leave') api.close?.();
  });
  body?.addEventListener('input', (e) => { if (e.target.id === 'offer') api.slide(e.target.value); });
  return api;
}

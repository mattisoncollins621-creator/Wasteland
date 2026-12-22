// Searching a body (phase 4, build 1, D-119; Matt's card, Dec 21: "Paper page, game paused"). A page of the handbook
// that is not on its tabs: opened by E on someone dead or knocked out, it lists what is on them (their Betties, and
// what is in their pockets but for the clothes they wear), and beside the list the thing the ring is on. Choosing
// a line takes it; "Take all" takes the lot. What is taken from a townsperson is stolen (marked so in your pack),
// and theft if anyone can see you, once for each time their pockets are opened; from someone who was trying to kill
// you it is free. The words are the build chat's plain ones (the handbook's voice for this page is the Story chat's
// to write).
import { cash } from './job.js';
import { item, markWords } from './items.js';
import { betty } from './handbook.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => (n > 0 && n < 0.1 ? Math.round(n * 100) / 100 : Math.round(n * 10) / 10);
export const SEARCH_WORDS = { dead: 'dead', out: 'knocked out', empty: 'Nothing on them.', all: 'Take all', close: 'Close', theirs: 'Taking from them is theft if anyone sees you. What you take is marked as stolen.',
  free: 'They tried to kill you. Nobody will call this theft.', seen: 'Someone saw you take that.', unseen: 'Nobody saw you take that.', pick: 'Pick a thing to read about it. Choose it to take it.', money: 'Betties' };

/**
 * $: document.getElementById. player; bodies (src/bodies.js); book: the handbook; name(n): what the body is called;
 * heard(kind): a sound.
 */
export function makeSearch({ $, player, bodies, book, name, heard = null }) {
  const body = $('searchbody'), head = $('bookhead'), W = SEARCH_WORDS;
  const api = {
    who: null, sel: null, told: '', stole: false, last: null,
    get open() { return book.is('search'); },
    /** Open the page on `n`'s pockets. */
    show(n) { if (!n?.sheet || n.kindName) return false; api.who = n; api.sel = null; api.told = ''; api.stole = false; api.last = null; const shown = book.show('search'); heard?.('search'); return shown; },
    /** What is on them, as the page lists it: [{ key, name, n, lb, worth }], their Betties first. */
    lines() {
      const n = api.who; if (!n) return [];
      const L = bodies.loot(n), out = [];
      if (L.money) out.push({ key: 'money', name: W.money, n: L.money, lb: 0, worth: L.money });
      for (const x of L.items.map((x) => { const it = item(x.key); return { key: x.key, name: it.name, n: x.n, lb: it.lb * x.n, worth: (it.worth || 0) * x.n, marks: markWords(x.key) }; }).sort((a, b) => a.name.localeCompare(b.name))) out.push(x);
      return out;
    },
    render() {
      const n = api.who; if (!body || !n) return;
      const free = bodies.free(n), lines = api.lines(), s = player.sheet, over = s.overloaded, verb = free ? 'Take' : '<b class="steal">Steal</b>';
      head.innerHTML = `<h2>${esc(name(n))}</h2><span class="aside">${esc(n.state === 'dead' ? W.dead : W.out)}</span>`;
      if (!lines.some((x) => x.key === api.sel)) api.sel = lines[0]?.key || null;
      const line = (x) => `<div class="it${x.key === api.sel ? ' on' : ''}" data-nav data-kind="${esc(x.key)}"${x.key === api.sel ? ' data-first' : ''}><span>${esc(x.name)}${x.n > 1 ? ` × ${x.n}` : ''}${x.marks ? ` <small>(${esc(x.marks)})</small>` : ''}</span><span>${x.key === 'money' ? '' : `${num(x.lb)} lb`}</span><span>${x.worth || '–'}</span></div>`;
      body.innerHTML = `
        <div class="top"><span class="${over ? 'hurt' : ''}">Carrying ${num(s.weight)} of ${s.carryLimit} lb</span><span>${cash(s.money)}</span></div>
        <p><small>${esc(free ? W.free : W.theirs)}</small>${api.told ? ` <b>${esc(api.told)}</b>` : ''}</p>
        <div class="cols">
          <div class="list">${lines.length ? `<div class="head"><span></span><span>Weight</span><span>Worth</span></div>${lines.map(line).join('')}` : `<div class="bettyline">${betty('wave')}<p>${esc(W.empty)}</p></div>`}</div>
          <div class="about" id="searchabout"></div>
        </div>
        <div class="acts" style="margin-top:10px">${lines.length ? `<button data-act="all"${lines.length ? '' : ' disabled'}>${verb === 'Take' ? W.all : W.all.replace('Take', 'Steal')}</button> ` : ''}<button class="quiet" data-act="close"${lines.length ? '' : ' data-first'}>${W.close}</button></div>`;
      api.renderAbout();
    },
    renderAbout() {
      const box = $('searchabout'); if (!box) return;
      const x = api.lines().find((l) => l.key === api.sel);
      if (!x) { box.innerHTML = `<p><small>${esc(W.pick)}</small></p>`; return; }
      if (x.key === 'money') { box.innerHTML = `<h4>${esc(cash(x.n))}</h4><p>What they have in their purse.</p>`; return; }
      const it = item(x.key);
      box.innerHTML = `<h4>${esc(it.name)}${x.n > 1 ? ` × ${x.n}` : ''}</h4><p>${esc(it.about || '')}</p>
        <p><small>Weight ${num(it.lb)} lb${x.n > 1 ? ` each` : ''} · Worth ${it.worth ? cash(it.worth) : 'nothing'}</small></p>`;
    },
    /** The ring has come onto a line (or it was pointed at). */
    pick(key) { if (key === api.sel) return; api.sel = key; for (const el of body.querySelectorAll('.it')) el.classList.toggle('on', el.dataset.kind === key); api.renderAbout(); },
    /** Take a whole line (or everything: 'all'). The first thing taken from someone who is not an enemy is the theft. */
    take(key) {
      const n = api.who; if (!n) return null;
      const lines = key === 'all' ? api.lines() : api.lines().filter((x) => x.key === key), got = [];
      for (const x of lines) { const r = bodies.take(n, x.key, x.n); if (r) got.push(r); }
      if (!got.length) return null;
      heard?.('pickup');
      if (!api.stole) { api.stole = true; const r = bodies.theft(n); if (r) api.told = r.seen ? W.seen : W.unseen; api.last = r; }
      api.took = (api.took || 0) + got.length;
      api.render();
      book.nav?.put(body.querySelector('[data-first]') || body.querySelector('button, [data-nav]'));
      return got;
    },
    /** The page has been left (the book shut, or another page turned to). */
    left() { api.who = null; },
  };
  body?.addEventListener('click', (e) => {
    const line = e.target.closest('.it');
    if (line) { api.take(line.dataset.kind); return; }
    const b = e.target.closest('button[data-act]'); if (!b) return;
    if (b.dataset.act === 'all') api.take('all'); else if (b.dataset.act === 'close') api.close?.();
  });
  return api;
}

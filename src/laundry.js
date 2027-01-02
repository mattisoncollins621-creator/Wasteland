// Lottie's bath and her laundry (phase 4, build 8's second half, D-160; Matt, Dec 21: she sells both from the start, and her rooms are full in act one). What you can ask her at the bar,
// the page of the clothes she washes, and giving them back in the morning. The words are parts 5 and 17 of the plan document's "Phase 4 words", word for word (src/data/condition.json).
import { cash } from './job.js';
import { clock } from './clock.js';
import { item, markWords } from './items.js';
import { onCloth } from './clean.js';
import WORDS from './data/condition.json';

/**
 * bath     Betties for a hot one; keeps: game hours the water is hot for you once it is paid for
 * outfit   Betties for an outfit (a shirt, something for your legs, and whatever goes with them); blood: more for each that has any on it
 * ready    the hour of the next morning that they are dry by; after: game hours in which she still says something about the bath you have had
 */
export const LAUNDRY = { bath: 4, keeps: 5, outfit: 3, blood: 2, ready: 6.5, after: 3 };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), bare = (s) => s.replace(/^“|”$/g, '');

/**
 * $, player, book; clean: src/clean.js; memory: save.memory; open(n): whether it is Lottie, at her bar; tone(n); barks: { resting, heard }; close(): the talk is shut; play(): back to the game; say(n, text); mine(text): you, out loud;
 * heard(kind): a sound; spoken: a line as the page shows it; leaveWord: the button that goes back; changed(): what you have on is different now.
 */
export function makeLaundry({ $, player, book, clean, memory, open, tone, barks, close, play, say, mine, heard = () => {}, spoken, words, changed = () => {} }) {
  const B = WORDS.bath, L = WORDS.laundry, P = L.page, body = $('laundrybody'), head = $('bookhead');
  const S = () => { const s = (memory().lottie ??= {}); s.said ??= {}; return s; }, filthy = () => clean.states().includes('filthy');
  /** A line said once ever, and after that the other. */
  const once = (k, first, then = null) => { const s = S(); if (s.said[k]) return then; s.said[k] = true; return first; };
  /** What is washed together: as many outfits as there are shirts, or things for the legs, whichever is more; and how many of them have blood on them. */
  const price = (keys) => { const n = (slot) => keys.filter((k) => item(k).slot === slot).length, sets = Math.max(1, n('top'), n('bottom')), red = Math.min(sets, keys.filter((k) => onCloth(k).g > 0).length); return keys.length ? LAUNDRY.outfit * sets + LAUNDRY.blood * red : 0; };
  /** Whether you would have something on your back and something on your legs without these. */
  const decent = (keys) => ['top', 'bottom'].every((slot) => !keys.some((k) => item(k).slot === slot) || [...player.sheet.pack].some(([k, n]) => item(k).slot === slot && n > keys.filter((x) => x === k).length));
  const morning = () => { const m = S().wash?.ready; return m != null && clock.total >= m; };
  const api = {
    LAUNDRY, S, price, decent, who: null, said: '', pick: new Set(),
    get hot() { const b = S().bath; return b != null && clock.total < b; },
    /** What you can ask her, for her list of replies. */
    replies(n) {
      if (!open(n)) return []; const cold = tone(n) === 'cold', end = (t) => ({ say: t, last: true }), back = (t) => ({ say: t, then: 'hub' });
      const bath = () => { if (cold) return end(B.cold); if (api.hot) return end(B.again); return { say: once('bath', B.first, B.again), replies: [
        ...(player.sheet.money >= LAUNDRY.bath ? [{ you: bare(B.yes), tag: cash(LAUNDRY.bath), goto: () => { player.sheet.money -= LAUNDRY.bath; heard('coins'); S().bath = Math.round(clock.total + LAUNDRY.keeps * 60); const t = once('boots', B.boots); return end(t || B.again); } }] : []),
        { you: bare(B.no), goto: () => back(filthy() ? once('neighbors', B.neighbors, B.suit) : B.suit) }] }; };
      const wash = () => {
        if (cold) return end(L.cold); const W = S().wash;
        if (W) { if (!morning()) { const t = barks.resting(L.early) ? L.dry : L.early; barks.heard({ text: t }); return back(t); } for (const k of W.keys) player.sheet.add(k, 1); S().wash = null; heard('pickup'); return back(once('crab', L.crab, L.done)); }
        const keys = clean.dirty(); if (!keys.length) return back(L.clean); const first = once('wash', L.first, L.again); close(); api.show(n, keys.some((k) => onCloth(k).g > 0) ? once('blood', L.blood, first) : first); return null;
      };
      return [{ you: bare(B.ask), low: true, goto: bath }, { you: bare(L.ask), low: true, goto: wash }, { you: bare(WORDS.room.ask), low: true, goto: () => (cold ? end(L.cold) : back(WORDS.room.says)) }];
    },
    // ---- The page ----
    show(n, line) { api.who = n; api.said = line; const on = new Set(Object.values(player.sheet.gear)), all = clean.dirty(); api.pick = new Set(decent(all) ? all : all.filter((k) => !on.has(k))); if (!api.pick.size) api.pick = new Set(all); const r = book.show('laundry'); heard('page'); return r; },
    lines: () => clean.dirty().filter((k) => player.sheet.stack(k)),
    render() {
      if (!body || !api.who) return; const all = api.lines(), keys = all.filter((k) => api.pick.has(k)), p = price(keys), can = keys.length && player.sheet.money >= p;
      head.innerHTML = `<h2>${esc(P.plain)}</h2><span class="aside"><b>${esc(P.company)}</b><br>${esc(bare(P.aside))}</span>`;
      body.innerHTML = `<p class="said">${spoken(api.said)}</p><div class="top"><span></span><span>${esc(words.money.replace('{n} Betties', cash(player.sheet.money)))}</span></div>
        <div class="cols"><div class="list">${all.map((k, i) => `<div class="it${api.pick.has(k) ? ' on' : ''}" data-nav data-cloth="${esc(k)}"${i ? '' : ' data-first'} role="checkbox" aria-checked="${api.pick.has(k)}"><span>${api.pick.has(k) ? '☑' : '☐'} ${esc(item(k).name)}${Object.values(player.sheet.gear).includes(k) ? ` <small>(${esc(words.on)})</small>` : ''}${markWords(k) ? ` <small class="mark">(${esc(markWords(k))})</small>` : ''}</span><span></span></div>`).join('')}</div>
        <div class="about"><p class="price"><span>${esc(words.price)}</span><b>${esc(cash(p))}</b></p><div class="acts"><button data-act="wash"${can ? '' : ' disabled'}>${esc(P.button)}</button><button class="quiet" data-act="leave">${esc(words.leave)}</button></div></div></div>`;
    },
    toggle(k) { if (api.pick.has(k)) api.pick.delete(k); else api.pick.add(k); api.render(); book.nav?.put([...body.querySelectorAll('.it')].find((e) => e.dataset.cloth === k)); },
    /** Into the basket with them. What you had on comes off, and the next thing of yours goes on. */
    wash() {
      const keys = api.lines().filter((k) => api.pick.has(k)), s = player.sheet, p = price(keys), n = api.who; if (!keys.length || s.money < p) return null; if (!decent(keys)) { api.said = L.only; api.render(); n.say?.(2); return 'only'; }
      s.money -= p; heard('coins'); const day = clock.hour < LAUNDRY.ready ? clock.day : clock.day + 1, W = { keys: [], ready: (day - 1) * 1440 + LAUNDRY.ready * 60 };
      const bare_ = ['top', 'bottom', 'hat', 'gloves', 'armor'].filter((slot) => s.gear[slot] && keys.includes(s.gear[slot])); for (const k of keys) { s.remove(k, 1); W.keys.push(clean.plain(k)); } for (const slot of bare_) { if (s.gear[slot] && s.stack(s.gear[slot])) continue; const next = slot === 'top' || slot === 'bottom' ? [...s.pack.keys()].filter((k) => item(k).slot === slot).sort((a, b) => dirt(a) - dirt(b))[0] : null; s.gear[slot] = null; if (next) s.equip(next); }
      S().wash = W; api.who = null; changed(); play(); mine(L.here); const t = once('basket', L.basket); if (t) say(n, t); api.done = (api.done || 0) + 1; return 'done';
    },
    /** What she has of yours, for the pages that list your clothes: [name, "at Lottie's"]. */
    away: () => (S().wash?.keys || []).map((k) => ({ key: k, name: item(k).name, at: P.at })),
    left() { api.who = null; },
    /** You have had it. before: how you were when you got in. */
    bathed(before) { const s = S(); s.bath = null; s.after = { k: before.includes('bloody') ? 'bloody' : before.includes('filthy') ? 'filthy' : 'any', t: Math.round(clock.total) }; },
    /** What she says when she sees you again, or null. */
    after() { const s = S(), A = s.after; if (!A) return null; s.after = null; if (clock.total - A.t > LAUNDRY.after * 60) return null; return A.k === 'any' ? B.after.any : once(`after-${A.k}`, B.after[A.k], B.after.any); },
  };
  const dirt = (k) => { const c = onCloth(k); return c.d + c.g; };
  body?.addEventListener('click', (e) => { const line = e.target.closest('.it'); if (line) { api.toggle(line.dataset.cloth); return; } const b = e.target.closest('button[data-act]'); if (!b) return; if (b.dataset.act === 'wash') api.wash(); else play(); });
  return api;
}

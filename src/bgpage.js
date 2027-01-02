// Who you were, asked of a game that was begun before there were any backgrounds (phase 4, build 9, D-161): a page of the book on none of its tabs, opened once, when such a
// game is gone on with. Shut without an answer, it asks again the next time. What is chosen counts from here on: two skills, one thing you brought home, your own replies.
import { BACKGROUND_WORDS as WORDS, begin } from './background.js';
import { backgroundCards } from './creator.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** $, player, book; play(): back to the game; chosen(id): it is done. */
export function makeBackgroundPage({ $, player, book, play, chosen = () => {}, heard = () => {} }) {
  const body = $('backgroundbody'), head = $('bookhead');
  const api = {
    asked: false, get wanted() { return !player.sheet.background; },
    show() { api.asked = true; if (!api.wanted) return false; heard('page'); return book.show('background'); },
    render() { if (!body) return; head.innerHTML = `<h2>${esc(WORDS.old.company)}</h2><span class="aside">${esc(WORDS.page.aside)}</span>`; body.innerHTML = `<p>${esc(WORDS.old.plain)}</p><div class="bgs">${backgroundCards(null, false)}</div>`; },
    choose(id) { if (!begin(player.sheet, id)) return false; play(); chosen(id); return true; },
  };
  body?.addEventListener('click', (e) => { const b = e.target.closest('[data-bg]'); if (b) api.choose(b.dataset.bg); });
  return api;
}

// One skill's page (phase 4, build 9, D-161): its list, what you have, what you can pick, and the question before it is final. The You page opens it (src/pack.js), and the
// moves people have shown you stand on Melee's. The words are the Story chat's (part 18, sections 1 to 6: src/data/perks.json); what each perk does is src/perks.js.
import { seal } from './handbook.js';
import { PERK_WORDS as WORDS, SHOWN, listOf, nextAt, owed, takePerk, waiting } from './perks.js';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/**
 * One skill's page, which the You page opens: a page of the book on none of its tabs, and back from it is the You page again. $, player, book; nameOf(skill); heard(kind): a sound;
 * onTake(id): one has just been taken.
 */
export function makePerkPage({ $, player, book, nameOf, heard = () => {}, onTake = () => {} }) {
  const body = $('perksbody'), head = $('bookhead'), P = WORDS.page, E = WORDS.empty;
  const api = {
    skill: null, asking: null, get open() { return book.is('perks'); },
    show(skill) { if (!(skill in player.sheet.skills)) return false; api.skill = skill; api.asking = null; const r = book.show('perks'); heard('page'); return r; },
    /** Back to the You page (or, asked whether you are sure, back to the list). */
    back() { if (api.asking) { const was = api.asking; api.asking = null; api.render(); book.nav?.put(body.querySelector(`[data-take="${was}"]`)); return true; } const was = api.skill; book.show('you'); book.nav?.put($('youbody')?.querySelector(`[data-skill="${was}"]`)); heard('page'); return true; },
    /** What the page has on it, for the checks: [{ id, name, line, mine, can }]. */
    list() { const s = player.sheet, n = waiting(s, api.skill); return listOf(api.skill).map((id) => ({ id, name: WORDS.skills[api.skill][id][0], line: WORDS.skills[api.skill][id][1], mine: s.perk(id), can: !s.perk(id) && n > 0 })); },
    shown: () => (api.skill === 'melee' ? SHOWN.filter((k) => player.sheet.perk(k)) : []),
    render() {
      if (!body || !api.skill) return; const s = player.sheet, k = api.skill, L = api.list(), empty = !L.length, n = empty ? owed(s, k) : waiting(s, k), next = nextAt(s, k), name = nameOf(k), ask = api.asking;
      head.innerHTML = `<h2>${esc(empty ? E.company : P.company)}</h2><span class="aside">${esc(P.aside)}</span>`;
      const row = (x) => `<div class="perk${x.mine ? ' mine' : x.can ? ' can' : ''}"><div><b>${esc(x.name)}</b><p>${esc(x.line)}</p></div>${x.mine ? `<span class="yours">${seal('tick')}${esc(P.yours)}</span>` : x.can ? `<button data-take="${x.id}">${esc(P.take)}</button>` : ''}</div>`;
      const moves = api.shown().map((m) => row({ name: WORDS.taught[m][0], line: WORDS.taught[m][1], mine: true })).join('');
      const sure = ask ? (() => { const x = L.find((q) => q.id === ask); return `<div class="sure"><h3>${esc(WORDS.sure.company)}</h3><p>${esc(WORDS.sure.plain.replace('{Perk}', x.name))}</p><p class="what">${esc(x.line)}</p><div class="acts"><button data-sure="yes">${esc(WORDS.sure.yes)}</button><button class="quiet" data-sure="no" data-first>${esc(WORDS.sure.no)}</button></div></div>`; })() : '';
      body.innerHTML = `<h3>${esc(P.plain.replace('{Skill}', name))}<small>${Math.floor(s.skills[k])}</small></h3>
        <p class="picks"><b class="${n ? 'some' : ''}">${esc(n > 1 ? P.picks[2].replace('{n}', n) : P.picks[n])}</b>${next ? ` ${esc(P.next.replace('{n}', next))}` : ''}</p>
        ${sure || `${empty ? `<p>${esc(E.plain)}</p>` : `<div class="perklist">${L.map(row).join('')}</div>`}${moves ? `<h3>${esc(WORDS.shown.heading)}</h3><div class="perklist">${moves}</div>` : ''}`}
        ${ask ? '' : `<div class="acts foot"><button class="quiet" data-back${L.some((x) => x.can) ? '' : ' data-first'}>${esc(api.backWord)}</button></div>`}`;
    },
    backWord: 'Back',
    ask(id) { if (!api.list().find((x) => x.id === id)?.can) return false; api.asking = id; heard('page'); api.render(); book.nav?.put(body.querySelector('[data-sure="no"]')); return true; },
    take() { const id = api.asking; api.asking = null; const ok = id && takePerk(player.sheet, id); api.render(); if (ok) { heard('pickup'); onTake(id); } book.nav?.put(body.querySelector('[data-take]') || body.querySelector('[data-back]')); return !!ok; },
  };
  body?.addEventListener('click', (e) => {
    const t = e.target.closest('[data-take]'), q = e.target.closest('[data-sure]'); if (t) api.ask(t.dataset.take); else if (q) { if (q.dataset.sure === 'yes') api.take(); else api.back(); } else if (e.target.closest('[data-back]')) { api.asking = null; api.back(); }
  });
  return api;
}

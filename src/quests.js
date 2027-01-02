// The handbook's assignment sheets and notice slips (phase 1 step 8, D-096).
//
// A sheet is one piece of work you have taken on: the company's title and tagline, a plain name, the goal in plain
// words, and what you know so far. Facts are added as you find them out; a sheet states what you have seen and
// never says what to do with it (the Story tab, "Step 8: the handbook's words (final)"). Every word is in
// src/data/quests.json. What is kept in the save: memory.quests[id] = { state: 'open' | 'closed', facts: [ids in the
// order learned], n: { factId: number }, end: ending id, endN, at: the game minute it was opened }.
//
// A slip is the small notice that slides in at the corner: a new assignment, a fact added, a finish, standing going
// up or down, a crime seen, a skill rising, the game saving. The plain line is large; the company's line is small
// print under it. Slips that fire often carry no company line.
import DATA from './data/quests.json';
import LAW from './data/law.json';
import PERKS from './data/perks.json';
import { seal, betty } from './handbook.js';

// (The law's slips, and the two sheets for working off a fine, are the Story chat's part 8: src/data/law.json, D-140.)
Object.assign(DATA.slips, LAW.slips);
// (A pick earned, and a move somebody has shown you: part 18, D-161.)
DATA.slips.perk = { plain: PERKS.notice.plain, small: PERKS.notice.company }; DATA.slips.move = { plain: PERKS.shown.notice, small: '' };
{ const end = (t) => { const m = /^“(.+?)” (.+)$/.exec(t); return { company: m[1], plain: m[2] }; };
  for (const [k, places] of [['crates', ['docks', 'stalls']], ['nets', []]]) { const w = LAW.work[k]; DATA.sheets['amends-' + k] = { title: w.title, tagline: w.tagline, plain: w.plain, places, goal: w.goalNow || w.goal, facts: { who: w.who, whoAny: LAW.work.whoAny, whoNone: LAW.work.whoNone, left: w.left }, ends: { done: end(w.done), quit: end(w.quit) } }; } }
export const QUESTS = DATA;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fill = (text, vars = {}) => String(text).replace(/\{(\w+)\}/g, (m, k) => (k in vars ? vars[k] : m));
/** The part of a company line after its headline: "ASSIGNMENT COMPLETE! Inventory has been adjusted." gives the second sentence. */
export const secondHalf = (company) => { const m = /^[^a-z]*?[.!]\s+(.+)$/.exec(company || ''); return m ? m[1] : ''; };
/** How long a slip stays, in seconds, and how many wait in line before the oldest is let go unseen. */
export const SLIPS = { stay: 4.2, most: 6 };
/** The seal a slip carries (D-106): a star for new work, a tick for work closed, the company's wheat sheaf for the rest. */
const SLIP_SEAL = { start: 'star', end: 'tick', perk: 'star', move: 'star' };

/**
 * memory: the saved memories (sheets are kept beside standing); now(): the game minute; name(): the player's name;
 * heard(kind): a sound; $: document.getElementById.
 */
export function makeQuests({ memory, now, name, heard = null, $ }) {
  const Q = () => (memory.quests ??= {});
  const box = $('slips'), body = $('questsbody');
  const queue = [];
  let showing = null, until = 0;

  const api = {
    data: DATA,
    /** Told when a sheet is taken on, when a fact is learned (main.js: the places they name go on the map) and when
     *  the work is over (the quest timer, D-108). */
    onStart: null, onFact: null, onEnd: null,
    get state() { return Q(); },
    /** The last slips shown, newest last, and how many there have ever been (tests: `since(count before)`). */
    slips: [], count: 0,
    since(n) { return api.slips.slice(Math.max(0, api.slips.length - (api.count - n))); },
    get(id) { return Q()[id] || null; },
    isOpen(id) { return Q()[id]?.state === 'open'; },
    knows(id, fact) { return !!Q()[id]?.facts.includes(fact); },

    /** A slip of `kind` (src/data/quests.json "slips") with its blanks filled in. */
    slip(kind, vars = {}) {
      const s = DATA.slips[kind]; if (!s) return;
      const one = { kind, plain: fill(s.plain, vars), small: fill(s.small, vars) };
      api.slips.push(one); api.count++; if (api.slips.length > 80) api.slips.shift();
      queue.push(one); while (queue.length > SLIPS.most) queue.shift();
    },
    /** Standing moved with `group`: the slip for it (the same slip as an assignment's, D-096). */
    standing(group, up) {
      api.slip(up ? 'up' : 'down', { group: DATA.groups[group] || group, thinks: group === 'town' ? 'think' : 'thinks' });
    },
    /** Each frame: the slip at the corner, one after another. */
    tick() {
      if (!box) return;
      const t = performance.now();
      if (showing && t > until) { showing = null; box.classList.remove('on'); until = t + 350; return; }
      if (!showing && queue.length && t > until) {
        showing = queue.shift(); until = t + SLIPS.stay * 1000;
        box.innerHTML = `${seal(SLIP_SEAL[showing.kind] || 'wheat')}<b>${esc(showing.plain)}</b>${showing.small ? `<small>${esc(showing.small)}</small>` : ''}`;
        box.classList.add('on');
      }
    },

    /** Take on the work of sheet `id` (again, for work that comes round each day). */
    start(id, facts = [], quiet = false) {
      const sheet = DATA.sheets[id]; if (!sheet) throw new Error(`There is no assignment sheet called "${id}".`);
      const q = Q();
      if (q[id]?.state === 'open') return false;
      q[id] = { state: 'open', facts: [], n: {}, end: null, endN: null, at: now() };
      for (const f of facts) api.fact(id, f, null, true);
      api.onStart?.(id);
      if (!quiet) { api.slip('start', { name: sheet.plain }); heard?.('page'); }
      if (api.open) api.render();
      return true;
    },
    /** You have learned `fact` (with its number `n`, if it has one). A new fact is a slip; a number changing is not. */
    fact(id, fact, n = null, quiet = false) {
      const sheet = DATA.sheets[id], q = Q()[id];
      if (!sheet || !q || q.state !== 'open' || !(fact in sheet.facts)) return false;
      if (n != null) q.n[fact] = n;
      if (q.facts.includes(fact)) { if (api.open) api.render(); return false; }
      q.facts.push(fact); api.onFact?.(id, fact);
      if (!quiet) api.slip('fact', { name: sheet.plain });
      if (api.open) api.render();
      return true;
    },
    /** A number in a sheet's own goal: { goal: n }. */
    vary(id, n) { const q = Q()[id]; if (q) { Object.assign(q.n, n); if (api.open) api.render(); } },
    /** The work is over, in the way `end` names. */
    end(id, end, n = null) {
      const sheet = DATA.sheets[id], q = Q()[id];
      if (!sheet || !q || q.state !== 'open') return false;
      const e = sheet.ends[end]; if (!e) throw new Error(`Assignment "${id}" has no ending called "${end}".`);
      q.state = 'closed'; q.end = end; q.endN = n; api.onEnd?.(id, end);
      const half = secondHalf(e.company);
      api.slip('end', { name: sheet.plain, small: half ? `“${half}”` : '' }); heard?.('page');
      if (api.open) api.render();
      return true;
    },

    // ---- the Assignments page (a page of the handbook since build 2, D-097: src/handbook.js) ----
    book: null,
    get open() { return !!api.book?.is('assignments'); },
    toggle(on = !api.open) { if (on) api.book?.show('assignments'); else api.book?.hide(); return on; },
    /** The page as words (tests, and the page itself): [{ id, title, tagline, plain, goal, facts: [text], closed, company, end }]. */
    sheets() {
      return Object.entries(Q()).map(([id, q]) => {
        const s = DATA.sheets[id]; if (!s) return null;
        const e = q.end ? s.ends[q.end] : null;
        return { id, at: q.at, title: s.title, tagline: s.tagline, plain: s.plain, goal: fill(s.goal, { n: q.n.goal ?? '' }), closed: q.state === 'closed',
          facts: q.facts.map((f) => fill(s.facts[f], { n: q.n[f] ?? '', Name: q.n[f] ?? '' })), company: e ? e.company : '', end: e ? fill(e.plain, { n: q.endN ?? '' }) : '' };
      }).filter(Boolean).sort((a, b) => (a.closed - b.closed) || (b.at - a.at));
    },
    render() {
      if (!body) return;
      const P = DATA.page, all = api.sheets();
      const one = (s) => `<section class="sheet${s.closed ? ' closed' : ''}">
        ${seal(s.closed ? 'tick' : 'star')}<div class="stamp">${s.closed ? esc(P.closed) : esc(P.open)}</div>
        <h3>${esc(s.plain)}</h3>
        <p class="company">${esc(s.title)} <i>${esc(s.tagline)}</i></p>
        <p class="goal">${esc(s.goal)}</p>
        ${s.facts.length ? `<h4>${esc(P.know)}</h4><ul>${s.facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}
        ${s.closed ? `<p class="ended">${s.company ? `<span class="company">${esc(s.company)}</span><br>` : ''}${esc(s.end)}</p>` : ''}
      </section>`;
      body.innerHTML = all.length ? all.map(one).join('') : `<div class="bettyline">${betty('point')}<p class="goal">${esc(P.none)}</p></div>`;
    },
  };
  return api;
}

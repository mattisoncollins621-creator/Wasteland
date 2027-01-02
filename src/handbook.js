// The handbook (phase 1 step 8, build 2, D-097): the one book every menu is a page of.
//
// "GREATER GOOD GROWERS: ASSOCIATE HANDBOOK". Tab opens it, with page tabs down its edge: Pack, You, Assignments,
// Standing and Map, then Saves, and Settings and pause last (Matt's choices of Dec 19). The tab carries the plain
// name; the company's heading and its aside sit at the top of the page (the Story tab, "Step 8: the handbook's
// words (final)"; the words are src/data/handbook.json). When the game starts, the book lies shut: its cover.
// While the book is open the game is paused, as it is in a conversation.
//
// A page is drawn by whoever owns it: makeHandbook is given { id: { render(), enter?(), leave?() } }. The book
// itself owns the tabs, the heading, the foot of the page and where the ring is (src/menunav.js).
import BOOK from './data/handbook.json';
import QUESTS from './data/quests.json';

export const TABS = BOOK.tabs;
// Matt's menu art (phase 2, D-106: art/menu/, cut and shrunk into public/assets/ui/ by the build chat). The page's
// styles name them as --art-*, set here so the address works wherever the game is served from.
const ART = import.meta.env.BASE_URL + 'assets/ui/';
export const ART_FILES = { cover: 'cover.jpg', plain: 'page-plain.jpg', fancy: 'page-fancy.jpg', tabs: 'tabs.webp', you: 'you.webp', stamps: 'stamps.webp', betty: 'betty-poses.webp' };
/** The stamps sheet's order, and Betty's poses. `seal(name)` and `betty(name)` give the markup for one. */
export const SEALS = ['star', 'frame', 'tick', 'cross', 'fish', 'wheat'];
export const POSES = ['wave', 'thumbs', 'hush', 'point'];
export const seal = (name, title = '') => `<i class="seal" style="--i:${Math.max(0, SEALS.indexOf(name))}"${title ? ` title="${title}"` : ''}></i>`;
export const betty = (name) => `<i class="betty" style="--i:${Math.max(0, POSES.indexOf(name))}"></i>`;
if (typeof document !== 'undefined') for (const [k, f] of Object.entries(ART_FILES)) document.documentElement.style.setProperty(`--art-${k}`, `url("${ART}${f}")`);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** Pages with somebody waiting for your answer, or that lead back to the one that opened them: there is no turning to another from there (src/tradepage.js, src/laundry.js, src/perkpage.js, src/bgpage.js). */
const LONE = new Set(['trade', 'laundry', 'perks', 'background']);
/**
 * $: document.getElementById. nav: the ring (src/menunav.js). pages: { id: { render, enter, leave } }.
 * name(): the player's name, for the cover. onOpen(tab), onClose(): the book has been opened or shut.
 * pad(): true when a controller is in use (the foot of the page then names its buttons, not the keys).
 */
export function makeHandbook({ $, nav, pages, name, onOpen = null, onClose = null, pad = () => false }) {
  const root = $('menu'), book = $('book'), tabs = $('booktabs'), head = $('bookhead'), foot = $('bookfoot'), holder = $('bookpages');
  tabs.innerHTML = TABS.map((t, i) => `<button data-tab="${t.id}"><i class="ti" style="--i:${i}"></i><span class="n">${i + 1}</span>${esc(t.name)}</button>`).join('');
  const sections = Object.fromEntries([...holder.querySelectorAll('[data-page]')].map((el) => [el.dataset.page, el]));
  const [coverA, coverB] = QUESTS.cover.title.split(': ');
  $('coverA').textContent = coverA; $('coverB').textContent = coverB || '';

  const api = {
    open: false, tab: null,
    is(tab) { return api.open && api.tab === tab; },
    /** Open the book at `tab` (or turn to it): 'cover', or one of the tabs. */
    show(tab = api.tab && api.tab !== 'cover' ? api.tab : 'settings') {
      if (!sections[tab]) tab = 'settings';
      const was = api.open, from = api.tab;
      if (was && from !== tab) pages[from]?.leave?.();
      api.open = true; api.tab = tab;
      root.classList.remove('hidden'); document.body.classList.add('reading');
      for (const [id, el] of Object.entries(sections)) el.classList.toggle('hidden', id !== tab);
      for (const b of tabs.children) b.classList.toggle('on', b.dataset.tab === tab);
      book.classList.toggle('oncover', tab === 'cover'); book.dataset.tab = tab;
      const t = TABS.find((x) => x.id === tab);
      head.innerHTML = t ? `<h2>${esc(t.heading)}</h2><span class="aside">${esc(t.aside)}</span>` : '';
      if (tab === 'cover') $('coverowner').textContent = QUESTS.cover.owner.replace('{name}', name() || 'a new associate');
      holder.scrollTop = 0;
      api.foot();
      if (!was || from !== tab) pages[tab]?.enter?.();
      api.render();
      // The ring starts on the page: its first thing, or the cover's button.
      nav.enter(root, tab === 'cover' ? $('btnOpen') : null);
      if (tab !== 'cover') nav.put(sections[tab].querySelector('[data-first]') || sections[tab].querySelector('button, select, [data-nav]') || tabs.querySelector('.on'));
      if (!was) { document.exitPointerLock?.(); onOpen?.(tab); }
      return true;
    },
    hide() {
      if (!api.open) return false;
      pages[api.tab]?.leave?.();
      api.open = false;
      root.classList.add('hidden'); document.body.classList.remove('reading');
      nav.leave();
      onClose?.();
      return true;
    },
    /** Open at `tab`, or shut the book if it is open there already. */
    toggle(tab) { return api.is(tab) ? (api.hide(), false) : api.show(tab); },
    /** Turn one page on (1) or back (-1), round the tabs. */
    turn(by) {
      if (LONE.has(api.tab)) return false;                    // (somebody is waiting for your answer: src/tradepage.js)
      const i = TABS.findIndex((t) => t.id === api.tab), n = TABS.length;
      return api.show(TABS[((i < 0 ? (by > 0 ? -1 : 0) : i) + by + n) % n].id);
    },
    /** Draw the page that is open again (something on it has changed). */
    render() { if (api.open) pages[api.tab]?.render?.(); },
    foot() {
      const lone = LONE.has(api.tab);      // (no other pages from there)
      foot.innerHTML = `<span>${esc(QUESTS.cover.title)}</span><span>${lone ? (pad() ? 'stick or D-pad move · right stick scrolls · A choose · B close' : 'arrows move · Enter chooses · Esc closes') : pad() ? 'LB RB pages · stick or D-pad move · right stick scrolls · A choose · B close' : '1 to 7 pages · arrows move · Enter chooses · Tab closes'}</span>`;
    },
    /** A key while the book is open. Returns true if the book dealt with it. */
    key(e) {
      if (nav.key(e)) return true;
      if (document.activeElement?.tagName === 'INPUT' && document.activeElement.type === 'text') return false;       // (a name being typed)
      const d = /^(Digit|Numpad)([1-7])$/.exec(e.code);
      if (d) { if (!LONE.has(api.tab)) api.show(TABS[+d[2] - 1].id); return true; }
      if (api.tab === 'pack' && (e.code === 'KeyQ' || e.code === 'KeyE')) { pages.pack?.turn?.(e.code === 'KeyQ' ? -1 : 1); return true; }      // (the Pack's own sections: D-141)
      if (e.code === 'PageDown' || e.code === 'BracketRight') { api.turn(1); return true; }
      if (e.code === 'PageUp' || e.code === 'BracketLeft') { api.turn(-1); return true; }
      return false;
    },
  };
  // A tab chosen where the ring is (a controller's A, Enter) keeps the ring on the tabs, so the next press of up or
  // down goes to the next tab, not into the page (D-106). The ring goes into the page with right.
  tabs.dataset.navhome = '';
  tabs.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tab]'); if (!b) return;
    const onTabs = nav.current === b;
    api.show(b.dataset.tab);
    if (onTabs) nav.put(tabs.querySelector('.on'));
  });
  // Wherever the mouse presses, the ring follows, so the two never disagree.
  root.addEventListener('pointerdown', (e) => nav.put(e.target));
  return api;
}

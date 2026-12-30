// Moving round a menu without a mouse (phase 1 step 8, build 2, D-097; Matt, Dec 17: "I have no ability to
// navigate menus while using a controller").
//
// One way of doing it for every menu: the handbook, waiting and sleeping, the character creator, anything read.
// A red ring marks the thing in hand. The arrow keys (a controller's D-pad and left stick send them) move the ring
// to the nearest thing in that direction on the page; Enter (A) presses it. On a list of choices or a slider, left
// and right change it. The mouse works as it always did, and wherever the mouse clicks, the ring follows.
// (Written without a controller: Claude cannot hold one. The stick's repeat speed is Matt's to judge.)
//
// Phase 2 (D-106; Matt, Dec 20: "scrolling down the menu or trying to click a tab and the controller just won't go to
// that one and goes to the one below it"): moving across into a group that keeps one of its things picked (the
// handbook's tabs: `data-navhome`) lands on the picked one, not on whichever is nearest; past the last thing in a
// direction, a page that scrolls scrolls on, so the words below the last button can be read; the right stick scrolls
// the page; and `audit` walks a menu the way a controller does, for the checks: everything reachable, nothing jumped.

/** repeat: seconds a stick is held before it moves again, first and after. push: how far a stick counts as pushed.
 *  row: things within this many pixels of the nearest count as being in the same row or column. */
export const NAV = { repeat: [0.42, 0.16], push: 0.55, row: 14, scroll: 900 };     // scroll: pixels a second, the right stick pushed all the way
/** The parts of a menu: the ring keeps to one when moving up and down. */
const ZONES = 'nav, section.page, .cpanel, .card, #packabout, #tradedeal, #readerbody';

const CAN = 'button, select, input:not([type=file]), summary, [data-nav]';
const shows = (el) => !el.disabled && el.getClientRects().length > 0;
const isText = (el) => el?.tagName === 'INPUT' && (el.type === 'text' || !el.type);
/** Whether `el` is in a bar pinned in place while its page scrolls (the creator's Cancel and Done). */
const pinned = (el, stop) => {
  for (let e = el; e && e !== stop && e !== document.body; e = e.parentElement) { const p = getComputedStyle(e).position; if (p === 'sticky' || p === 'fixed') return true; }
  return false;
};
/** The nearest thing at or above `el` that scrolls. */
const scroller = (el) => {
  for (let e = el; e && e !== document.body; e = e.parentElement) {
    const o = getComputedStyle(e).overflowY;
    if ((o === 'auto' || o === 'scroll') && e.scrollHeight > e.clientHeight + 2) return e;
  }
  return null;
};
const isChoice = (el) => el?.tagName === 'SELECT' || (el?.tagName === 'INPUT' && el.type === 'range');

export function makeNav() {
  let cur = null, at = -1, root = null;
  const items = (r = root) => (r ? [...r.querySelectorAll(CAN)].filter(shows) : []);
  let quiet = false;
  const mark = (el) => {
    if (quiet) { cur = el || null; return; }
    if (cur && cur !== el) cur.classList.remove('navon');
    cur = el || null;
    if (cur) { cur.classList.add('navon'); at = items().indexOf(cur); cur.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); api.onMove?.(cur); }
  };
  /** The thing in hand, found again if the page was drawn afresh under it (the same place in the page's order). */
  const here = () => {
    if (cur && cur.isConnected && root?.contains(cur) && shows(cur)) return cur;
    const all = items(); if (!all.length) { cur = null; return null; }
    mark(all[Math.max(0, Math.min(at, all.length - 1))]);
    return cur;
  };
  const api = {
    /** Called with the thing the ring has just come onto. */
    onMove: null,
    /** Called when a name box is pressed; returns true if it dealt with it (a controller's on-screen keyboard). */
    onText: null,
    get root() { return root; },
    get current() { return here(); },
    /** Work in `r` (a menu's element) from now on; `first`: where the ring starts, if it is there to be had. */
    enter(r, first = null) {
      if (cur) cur.classList.remove('navon');
      root = r; cur = null; at = -1;
      const start = first && r?.contains(first) && shows(first) ? first : null;
      if (start) mark(start);
    },
    leave() { if (cur) cur.classList.remove('navon'); cur = null; root = null; at = -1; document.activeElement?.blur?.(); },
    /** The ring goes to `el` (a click landed there, or the page says where to start). */
    put(el) { const t = el?.closest?.(CAN); if (t && root?.contains(t) && shows(t)) mark(t); },
    /**
     * Move the ring: dir is 'up', 'down', 'left' or 'right'. On a choice or a slider, left and right change it; pushed
     * on past its end, the ring moves on (D-106: the sound room's buttons beyond its sliders were out of reach).
     * `through`: move even from a choice (the audit's way of asking where pushing past the end leads).
     */
    move(dir, through = false) {
      const from = here(), all = items(); if (!all.length) return false;
      if (!from) { mark(all[0]); return true; }
      if (!through && (dir === 'left' || dir === 'right') && isChoice(from) && api.change(from, dir === 'right' ? 1 : -1)) return true;
      // The nearest row (or column) that way, and in it the thing most nearly in line with where you are. Up and
      // down keep to the part of the menu you are in (a page, the tabs) while it has anything that way; left and
      // right cross between them.
      const a = from.getBoundingClientRect(), ax = (a.left + a.right) / 2, ay = (a.top + a.bottom) / 2, vert = dir === 'up' || dir === 'down';
      const zone = (el) => el.closest(ZONES), mine = zone(from);
      const found = [];
      for (const el of all) {
        if (el === from) continue;
        const b = el.getBoundingClientRect(), bx = (b.left + b.right) / 2, by = (b.top + b.bottom) / 2;
        const along = dir === 'up' ? a.top - b.bottom : dir === 'down' ? b.top - a.bottom : dir === 'left' ? a.left - b.right : b.left - a.right;
        if (along < -1) continue;
        const lap = vert ? Math.min(a.right, b.right) - Math.max(a.left, b.left) : Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        found.push({ el, along, off: lap > 0 ? 0 : vert ? Math.abs(bx - ax) : Math.abs(by - ay), same: zone(el) === mine, pin: pinned(el, root) });
      }
      // (A row of its own, `data-navrow`: the Pack's sections. Left and right come onto it only from within it: it is above you, not beside you. D-141.)
      if (!vert) for (let i = found.length - 1; i >= 0; i--) { const row = found[i].el.closest('[data-navrow]'); if (row && !row.contains(from)) found.splice(i, 1); }
      // A bar pinned over a scrolling page (D-106) stands over whatever has scrolled under it: it is gone to only when
      // nothing else lies that way, or from within it. (Seen in the creator: scrolled part way, the hair colours lay
      // behind its Cancel and Done, and the ring went to the bar and never to them.)
      if (!pinned(from, root) && found.some((c) => !c.pin)) for (let i = found.length - 1; i >= 0; i--) if (found[i].pin) found.splice(i, 1);
      // Up and down keep to the part of the menu you are in; left and right keep to the row you are on while it has
      // anything that way (D-106: a ▶ was passed over for a button in the row above, which was nearer across).
      const pool = vert ? (found.some((c) => c.same) ? found.filter((c) => c.same) : found)
        : found.some((c) => c.off === 0) ? found.filter((c) => c.off === 0) : found;
      let best = null;
      if (pool.length) {
        const near = Math.min(...pool.map((c) => c.along));
        best = pool.filter((c) => c.along <= near + NAV.row).sort((p, q) => p.off - q.off || p.along - q.along)[0].el;
      }
      // (Coming into the tabs from the page: the open tab, not the one that happens to be level with you.)
      const home = best?.closest?.('[data-navhome]');
      if (home && !home.contains(from)) best = home.querySelector('.on') || best;
      if (best) { if (isText(from)) from.blur(); mark(best); return true; }
      // Nothing more that way: the page scrolls on, if it can.
      if (vert && !quiet) return api.scroll(dir === 'down' ? 1 : -1, 0.4);
      return false;
    },
    /** Scroll the page the ring is on by `by` (1 down, -1 up) times `share` of its height. True if it moved. */
    scroll(by, share = 0.4) {
      const box = scroller(here() || root); if (!box) return false;
      const was = box.scrollTop; box.scrollTop += by * Math.max(24, box.clientHeight * share);
      return box.scrollTop !== was;
    },
    /** A controller's right stick, each frame a menu is up: it scrolls the page (y: -1 up to 1 down). */
    scrollStick(y, dt) {
      if (Math.abs(y) < NAV.push * 0.5) return;
      const box = scroller(here() || root); if (box) box.scrollTop += y * NAV.scroll * dt;
    },
    /**
     * Walk the menu in `r` the way a controller does (for the checks): from where the ring starts, every way from
     * everything it reaches. Returns { n, unreachable: [names], skipped: ['A, down to C, over B'] }. A thing is
     * jumped when the ring, going up or down, lands past another thing in the same part of the menu that lies wholly
     * between the two and in line with where it came from.
     */
    audit(r, first = null) {
      const keep = { root, cur, at };
      // (Where each page stands now, put back at the end: the walk scrolls each thing into view before moving from
      // it, as the ring itself does when it comes onto something.)
      const tops = [...r.querySelectorAll('*'), r].filter((e) => e.scrollHeight > e.clientHeight + 2).map((e) => [e, e.scrollTop]);
      root = r; cur = null; at = -1;
      const all = items(r), name = (el) => (el.textContent || el.value || el.id || el.className || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 40) || el.tagName;
      const seen = new Set(), skipped = [], todo = [];
      const start = first && all.includes(first) ? first : all[0];
      if (start) { seen.add(start); todo.push(start); }
      while (todo.length) {
        const el = todo.shift();
        for (const dir of ['up', 'down', 'left', 'right']) {
          cur = el; at = all.indexOf(el);
          el.scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
          let moved = api.moveQuiet(dir, true);
          // (Nothing that way: the page scrolls on, as a press does, and the next press is tried.)
          if (!moved && (dir === 'up' || dir === 'down') && api.scroll(dir === 'down' ? 1 : -1, 0.4)) moved = api.moveQuiet(dir, true);
          const to = cur;
          if (!moved || to === el || !to) continue;
          if (dir === 'up' || dir === 'down') {
            const a = el.getBoundingClientRect(), b = to.getBoundingClientRect(), z = el.closest(ZONES);
            for (const c of all) {
              if (c === el || c === to || c.closest(ZONES) !== z || pinned(c, r)) continue;
              const k = c.getBoundingClientRect(), lap = Math.min(a.right, k.right) - Math.max(a.left, k.left);
              const between = dir === 'down' ? k.top >= a.bottom - 1 && k.bottom <= b.top + 1 : k.bottom <= a.top + 1 && k.top >= b.bottom - 1;
              if (lap > 4 && between) skipped.push(`${name(el)}, ${dir} to ${name(to)}, over ${name(c)}`);
            }
          }
          if (!seen.has(to)) { seen.add(to); todo.push(to); }
        }
      }
      root = keep.root; cur = keep.cur; at = keep.at;
      for (const [e, t] of tops) e.scrollTop = t;
      return { n: all.length, unreachable: all.filter((el) => !seen.has(el)).map(name), skipped };
    },
    moveQuiet(dir, through = false) { quiet = true; try { return api.move(dir, through); } finally { quiet = false; } },
    /** Change a list of choices or a slider by one step, and tell the page. */
    change(el, by) {
      if (el.tagName === 'SELECT') {
        const opts = [...el.options]; let i = el.selectedIndex;
        do { i += by; } while (opts[i]?.disabled);
        if (!opts[i]) return false;
        el.selectedIndex = i;
      } else {
        const step = +el.step || 1, v = Math.min(+el.max, Math.max(+el.min, +el.value + by * step));
        if (v === +el.value) return false;
        el.value = String(Math.round(v / step) * step);
      }
      el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
    /** Press the thing in hand: a button is clicked, a list of choices steps on (round to the start), a name box is typed in. */
    press() {
      const el = here(); if (!el) return false;
      if (el.tagName === 'SELECT') { if (!api.change(el, 1)) { el.selectedIndex = [...el.options].findIndex((o) => !o.disabled); el.dispatchEvent(new Event('change', { bubbles: true })); } return true; }
      if (isText(el)) { if (api.onText?.(el)) return true; el.focus(); el.select?.(); return true; }
      if (el.tagName === 'INPUT' && el.type === 'range') return true;
      el.click();
      return true;
    },
    /**
     * A key, while a menu is up. Returns true if it was the ring's to deal with. A name box being typed in keeps
     * its keys: only up, down and Esc leave it.
     */
    key(e) {
      const typing = isText(document.activeElement) ? document.activeElement : null;
      if (typing) {
        if (e.code === 'ArrowUp' || e.code === 'ArrowDown') { typing.blur(); api.move(e.code === 'ArrowUp' ? 'up' : 'down'); return true; }
        if (e.code === 'Escape') { typing.blur(); return true; }
        return false;
      }
      const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.code];
      if (dir) { api.move(dir); return true; }
      if (e.code === 'Enter' || e.code === 'NumpadEnter' || e.code === 'Space') { return api.press(); }
      return false;
    },
    /** A controller's left stick, each frame a menu is up: held over, it moves the ring and keeps moving it. */
    stick(x, y, dt) { const dir = api.stickDir(x, y, dt); if (dir) api.move(dir); },
    /** The way a held stick moves this frame, with the repeat above (a conversation's list uses it too), or null. */
    stickDir(x, y, dt) {
      const dir = Math.abs(x) > Math.abs(y) ? (x > NAV.push ? 'right' : x < -NAV.push ? 'left' : null) : (y > NAV.push ? 'down' : y < -NAV.push ? 'up' : null);
      if (!dir) { api._held = null; return null; }
      if (api._held?.dir !== dir) { api._held = { dir, t: NAV.repeat[0] }; return dir; }
      if ((api._held.t -= dt) <= 0) { api._held.t = NAV.repeat[1]; return dir; }
      return null;
    },
  };
  return api;
}

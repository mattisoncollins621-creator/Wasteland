// Moving round a menu without a mouse (phase 1 step 8, build 2, D-097; Matt, Dec 17: "I have no ability to
// navigate menus while using a controller").
//
// One way of doing it for every menu: the handbook, waiting and sleeping, the character creator, anything read.
// A red ring marks the thing in hand. The arrow keys (a controller's D-pad and left stick send them) move the ring
// to the nearest thing in that direction on the page; Enter (A) presses it. On a list of choices or a slider, left
// and right change it. The mouse works as it always did, and wherever the mouse clicks, the ring follows.
// (Written without a controller: Claude cannot hold one. The stick's repeat speed is Matt's to judge.)

/** repeat: seconds a stick is held before it moves again, first and after. push: how far a stick counts as pushed.
 *  row: things within this many pixels of the nearest count as being in the same row or column. */
export const NAV = { repeat: [0.42, 0.16], push: 0.55, row: 14 };
/** The parts of a menu: the ring keeps to one when moving up and down. */
const ZONES = 'nav, section.page, .cpanel, .card, #packabout, #readerbody';

const CAN = 'button, select, input:not([type=file]), summary, [data-nav]';
const shows = (el) => !el.disabled && el.getClientRects().length > 0;
const isText = (el) => el?.tagName === 'INPUT' && (el.type === 'text' || !el.type);
const isChoice = (el) => el?.tagName === 'SELECT' || (el?.tagName === 'INPUT' && el.type === 'range');

export function makeNav() {
  let cur = null, at = -1, root = null;
  const items = (r = root) => (r ? [...r.querySelectorAll(CAN)].filter(shows) : []);
  const mark = (el) => {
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
    /** Move the ring: dir is 'up', 'down', 'left' or 'right'. On a choice or a slider, left and right change it. */
    move(dir) {
      const from = here(), all = items(); if (!all.length) return false;
      if (!from) { mark(all[0]); return true; }
      if ((dir === 'left' || dir === 'right') && isChoice(from)) return api.change(from, dir === 'right' ? 1 : -1);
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
        found.push({ el, along, off: lap > 0 ? 0 : vert ? Math.abs(bx - ax) : Math.abs(by - ay), same: zone(el) === mine });
      }
      const pool = vert && found.some((c) => c.same) ? found.filter((c) => c.same) : found;
      let best = null;
      if (pool.length) {
        const near = Math.min(...pool.map((c) => c.along));
        best = pool.filter((c) => c.along <= near + NAV.row).sort((p, q) => p.off - q.off || p.along - q.along)[0].el;
      }
      if (best) { if (isText(from)) from.blur(); mark(best); return true; }
      return false;
    },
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
      if (isText(el)) { el.focus(); el.select?.(); return true; }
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
    stick(x, y, dt) {
      const dir = Math.abs(x) > Math.abs(y) ? (x > NAV.push ? 'right' : x < -NAV.push ? 'left' : null) : (y > NAV.push ? 'down' : y < -NAV.push ? 'up' : null);
      if (!dir) { api._held = null; return; }
      if (api._held?.dir !== dir) { api._held = { dir, t: NAV.repeat[0] }; api.move(dir); return; }
      if ((api._held.t -= dt) <= 0) { api._held.t = NAV.repeat[1]; api.move(dir); }
    },
  };
  return api;
}

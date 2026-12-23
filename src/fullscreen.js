// Full screen (D-124; Matt, Dec 23: "Could we add a full screen mode to the game?"): the whole page without the
// browser's bars, chosen under Settings and pause, and kept with the device's other settings.
//
// - A browser goes full screen only at a click or a key. So "On" is what is wanted, and it happens at the first click
//   or key there is: at once when it is chosen in the menu, and after a reload when you press Back to the game.
// - Esc belongs to the browser in full screen: one press would leave it. Where the browser lets a page hold the key
//   (Chrome and Edge, the Keyboard Lock API), Esc comes to the game instead and opens the handbook, as ever; holding it
//   down leaves full screen.
// - Left that way, or by the full screen key, the setting goes to Off: it says what you see. Losing it for another
//   reason (another tab, the box that picks a file) leaves the setting On, and the next click brings it back. So does a
//   browser that will not lend Esc: there every Esc leaves full screen, which is not somebody turning it off.

/** settings.full: wanted or not. changed(): the setting was turned off by leaving. busy(): not now (the benchmark). */
export function makeFullScreen({ settings, changed, busy = () => false }) {
  const root = document.documentElement, keys = navigator.keyboard;
  let asking = false, held = false, gone = false;
  const F = {
    /** Whether this browser can do it at all (the setting is left out of the menu where it cannot). */
    able: !!(document.fullscreenEnabled && root.requestFullscreen),
    get on() { return document.fullscreenElement === root; },
    /** Whether Esc has been lent to the game. */
    get esc() { return held; },
    async enter() {
      if (!F.able || F.on || asking || busy()) return F.on;
      asking = true;
      try { await root.requestFullscreen({ navigationUI: 'hide' }); } catch { /* not at this moment: the next click or key asks again */ }
      asking = false;
      if (F.on && !settings.full) F.leave();                       // (turned off again while it was being asked for)
      return F.on;
    },
    leave() { if (F.on) document.exitFullscreen?.()?.catch?.(() => {}); },
    set(want) { settings.full = !!want; if (want) return F.enter(); F.leave(); return false; },
  };
  document.addEventListener('fullscreenchange', () => {
    if (F.on) { keys?.lock?.(['Escape'])?.then?.(() => { held = F.on; }, () => { held = false; }); return; }
    const lent = held; held = false; keys?.unlock?.();
    // (A moment later it is known whether the page is still the one in front.)
    if (lent && settings.full) setTimeout(() => { if (!gone && !F.on && settings.full && document.visibilityState === 'visible' && document.hasFocus()) { settings.full = false; changed?.(); } }, 400);
  });
  addEventListener('pagehide', () => { gone = true; }); addEventListener('pageshow', () => { gone = false; });
  const wanted = () => F.able && settings.full && !F.on;
  // (A click on a list or a box is left alone: the page changing its size would shut the list again.)
  addEventListener('click', (e) => { if (wanted() && !e.target?.closest?.('select, option, input, textarea')) F.enter(); });
  addEventListener('keydown', (e) => { if (wanted() && e.isTrusted && !e.repeat && !e.ctrlKey && !e.altKey && !e.metaKey && e.code !== 'Escape' && !/^F\d/.test(e.code)) F.enter(); });
  return F;
}

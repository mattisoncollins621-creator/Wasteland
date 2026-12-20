// The view does not jump when the game takes the mouse back (D-099; Matt, Dec 19, on shutting the handbook: "the
// game will either spin around or my player will look down or up"). Run in the page by tools/smoke-test.mjs.
// The browser's first reports of movement after it takes the mouse are the jump from where the cursor was, not
// the hand; here they are sent as a browser would send them. Returns what it found, for the test to judge.
(async () => {
  const out = { stage: 'start' };
  const P = __wl.player, hud = __wl.hud, book = __wl.book, G = __wl.LOOK_GUARD;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const until = async (f, ms = 12000) => { const t = performance.now(); while (performance.now() - t < ms) { if (f()) return true; await wait(30); } return false; };
  const move = (x, y) => document.dispatchEvent(new MouseEvent('mousemove', { movementX: x, movementY: y }));
  const turned = () => [+(P.yaw - 1).toFixed(4), +P.pitch.toFixed(4)], level = () => { P.yaw = 1; P.pitch = 0; };
  const menuWas = hud.menuOpen(), yawWas = P.yaw, pitchWas = P.pitch, lockWas = P.lock;
  const settled = G.settle * 1000 + 150;
  // (D-101: the test browser gives the mouse only now and then: in some full runs it refused it from the start of this
  // check to its end, and the check read nothing at all. So the browser's part is played here too, as the reports are:
  // the mouse is given at once when asked for and taken when let go, and the browser's word of it comes 40 ms later.
  // What is checked is the game's guard, as before. All of it is put back at the end.)
  const doc = document, dom = P.dom, realExit = doc.exitPointerLock; let held = null;
  try { realExit.call(doc); } catch { /* not held */ }
  await wait(400);      // (the browser's own word of letting go, if it held the mouse, comes and goes before the check begins)
  const say = () => setTimeout(() => doc.dispatchEvent(new Event('pointerlockchange')), 40);
  Object.defineProperty(doc, 'pointerLockElement', { configurable: true, get: () => held });
  dom.requestPointerLock = function () { if (held !== dom) { held = dom; say(); } return Promise.resolve(); };
  doc.exitPointerLock = function () { const was = held; held = null; try { realExit.call(doc); } catch { /* the game's own wrapper notes the time */ } if (was) say(); };
  const takeBack = async () => { hud.$('btnPlay').click(); for (let i = 0; i < 6 && !(await until(() => P.locked, 1500)); i++) { try { await P.dom.requestPointerLock(); } catch { /* asked again */ } } out.tries = (out.tries || 0) + 1; return P.locked; };
  try {
    P.lock = null;
    hud.$('btnPlay').click();
    out.playing = await until(() => P.locked && P.enabled);
    // (Whatever this first taking was owed is used up, and its settling moment waited out, however late it began.)
    await wait(settled); for (let i = 0; i < G.first; i++) move(0, 0); await wait(settled);
    level(); move(50, -20); out.ordinary = turned();
    // The handbook opens (the game lets the mouse go) and is shut (the game takes it back).
    book.show('pack'); out.freed = await until(() => !P.locked);
    await wait(900);                                                         // (well past the moment in which the game would take it straight back)
    await takeBack(); out.taken = await until(() => P.locked && P.enabled);
    // The jump comes with the first movement, however long after: here well after the settling time.
    // (The browser tells the page that the mouse is taken some time after it is; until it does, the first report
    // itself is what says so.)
    await wait(settled); level();
    out.armed = P.mouseHeld.free || P.mouseHeld.skip === G.first;
    move(430, -260); out.first = turned();
    move(310, 240); out.second = turned();
    // (D-101: when the browser's word comes late, the first report is what says the mouse is taken, and the settling
    // moment runs from it; a hand's movement inside that moment is let go by too. The check waits it out, so it holds
    // whichever way the word comes. Run at once, it failed whenever the word was late.)
    await wait(settled);
    move(50, -20); out.third = turned();                                     // the hand's own
    level(); move(2400, 1300); out.spike = turned();                         // a movement no hand makes
    move(-40, 10); out.afterSpike = turned();
    // And at once on taking it: nothing in that moment is believed either.
    book.show('pack'); await until(() => !P.locked); await wait(900);
    await takeBack(); P.enabled = true;      // (the game's next frame would say so itself: on this slow machine that is past the moment being tested)
    level(); for (let i = 0; i < 6; i++) move(200, 100); out.atOnce = turned();
    await wait(settled); level(); move(-40, 10); out.later = turned();
    out.dropped = P.mouseHeld.dropped; out.shut = !book.open;
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 600); }
  try { P.yaw = yawWas; P.pitch = pitchWas; P.lock = lockWas; P.syncCamera(); hud.menu(menuWas); } catch (e) { out.cleanup = String(e).slice(0, 300); }
  try { doc.exitPointerLock(); delete doc.pointerLockElement; delete dom.requestPointerLock; doc.exitPointerLock = realExit; doc.dispatchEvent(new Event('pointerlockchange')); } catch (e) { out.cleanup = (out.cleanup || '') + String(e).slice(0, 300); }
  return out;
})()

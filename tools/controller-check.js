// A controller (phase 2, build 1, D-106; Matt's notes of Dec 20), played out in the page and judged in
// tools/smoke-test.mjs. Every menu is walked the way a controller walks it (src/menunav.js `audit`): nothing that
// can be chosen is out of reach, and going up or down never jumps over anything. Then: coming across into the
// handbook's tabs lands on the open one, and a tab chosen keeps the ring on the tabs; the game knows a controller is
// in use and its prompts name the buttons; the on-screen keyboard types a name; and the A press that shuts a
// conversation does not jump. Claude cannot hold a controller: the presses here are the game's own button handler,
// called as the controller would call it.
(async () => {
  const raf = () => new Promise((r) => requestAnimationFrame(r)), frames = async (n) => { for (let i = 0; i < n; i++) await raf(); };
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms)));
  const P = __wl.player, B = __wl.book, nav = __wl.nav, pad = __wl.padButtons, T = __wl.talk, D = __wl.director, hud = __wl.hud, Q = __wl.quests, W = __wl.witness, $ = (id) => document.getElementById(id);
  const press = (b) => { pad.down(b); pad.up(b); };
  const out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(W.state), settingsWas = JSON.stringify(__wl.settings), saveNameWas = $('saveName').value, pqWas = Q.state.pamphlets ? JSON.stringify(Q.state.pamphlets) : null;
  const audit = (root, first = null) => { const a = nav.audit(root, first); return { n: a.n, unreachable: a.unreachable, skipped: a.skipped.slice(0, 5) }; };
  try {
    // ---- 1. Every menu, walked ----
    out.stage = 'walk';
    __wl.drifter.dead = true; __wl.saves.calmNow();
    if (__wl.area.id !== 'town') await __wl.go('town');
    Q.start('pamphlets', [], true);
    out.walk = {};
    for (const t of ['cover', 'pack', 'you', 'assignments', 'standing', 'map', 'saves', 'settings']) {
      B.show(t); await raf();
      out.walk[t] = audit($('menu'), nav.current);
    }
    $('keysbox').open = true; $('musicbox').open = true; await raf();
    out.walk.settingsOpened = audit($('menu'), nav.current);
    $('keysbox').open = false; $('musicbox').open = false;
    B.hide(); await frames(2);
    __wl.wait.show('wait'); await raf(); out.walk.wait = audit($('wait')); __wl.wait.hide(); await frames(2);
    hud.menu(true); await raf(); $('btnCreator').click(); await frames(4);
    // (At the top, part way and at the foot: its Cancel and Done stay put while the panel scrolls under them.)
    const cp = $('cpanel'), most = cp.scrollHeight - cp.clientHeight;
    for (const [k, at] of [['creator', 0], ['creatorPartway', 0.45], ['creatorFoot', 1]]) { cp.scrollTop = Math.round(most * at); await raf(); out.walk[k] = audit(cp); }
    cp.scrollTop = 0;
    document.querySelector('#cpanel [data-act="cancel"]')?.click(); await frames(3); hud.menu(false); await frames(2);
    __wl.soundRoom.show?.(); await frames(2);
    if (__wl.soundRoom.open) { out.walk.soundroom = audit($('soundroom')); __wl.soundRoom.hide(); await frames(2); }

    // ---- 2. The tabs: across from the page lands on the open tab; a tab chosen keeps the ring on the tabs ----
    out.stage = 'tabs';
    B.show('settings'); await raf();
    nav.put($('btnPlay')); press('LEFT'); await raf();
    const across = nav.current?.dataset?.tab || null;
    press('UP'); await raf(); const up = nav.current?.dataset?.tab || null;
    press('A'); await raf(); const chose = { tab: B.tab, ring: nav.current?.dataset?.tab || null };
    press('UP'); await raf(); const next = nav.current?.dataset?.tab || null;
    press('RIGHT'); await raf(); const into = !!nav.current?.closest('#bookpages');
    // Past the last thing, a long page scrolls on.
    B.show('settings'); await raf();
    const box = $('bookpages'); box.scrollTop = 0; const all = [...$('menu').querySelectorAll('#bookpages button, #bookpages select, #bookpages summary')].filter((e) => e.getClientRects().length);
    nav.put(all.at(-1)); box.scrollTop = 0; await raf(); const top0 = box.scrollTop;
    const lastDown = nav.move('down'); const scrolled = box.scrollTop - top0;
    out.tabs = { across, up, chose, next, into, lastDown, scrolled, room: box.scrollHeight - box.clientHeight };

    // ---- 3. The game notices a controller: the prompts and the book's foot name its buttons, and back ----
    out.stage = 'mode';
    __wl.useController(true); await raf();
    const foot = $('bookfoot').textContent;
    B.hide(); await frames(2);
    hud.prompt('Faye: <kbd>E</kbd> talk'); const padPrompt = $('prompt').textContent, padButton = $('prompt').querySelector('kbd')?.className;
    const help = getComputedStyle($('help').querySelector('.padonly')).display !== 'none' && getComputedStyle($('help').querySelector('.keysonly')).display === 'none';
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyZ', bubbles: true }));        // (not a real key: stays)
    const stays = __wl.input.pad;
    __wl.useController(false); hud.prompt('Faye: <kbd>E</kbd> talk'); const keyPrompt = $('prompt').textContent;
    hud.prompt('');
    out.mode = { foot, padPrompt, padButton, help, stays, keyPrompt, body: document.body.classList.contains('pad') };

    // ---- 4. The on-screen keyboard: a save's name, and the creator's ----
    out.stage = 'keyboard';
    __wl.useController(true);
    B.show('saves'); await raf();
    $('saveName').value = ''; nav.put($('saveName')); press('A'); await raf();
    const kb = { open: __wl.padKeys.isOpen, start: nav.current?.dataset?.k, walk: audit(__wl.padKeys.el, nav.current) };
    press('DOWN'); press('A'); press('UP'); press('RIGHT'); press('RIGHT'); press('A'); press('A'); press('B'); await raf();      // A, then E twice, one rubbed out
    kb.typed = $('saveName').value;
    press('START'); await raf(); kb.shut = !__wl.padKeys.isOpen; kb.ringBack = nav.current?.id || null; kb.bookStill = B.open;
    B.hide(); await frames(2);
    // (The creator has no name box now, D-108: the name follows the body. Nothing there to type.)
    hud.menu(true); await raf(); $('btnCreator').click(); await frames(4);
    const ckb = { box: !!$('cName'), whole: $('cFull')?.textContent || '' };
    document.querySelector('#cpanel [data-act="cancel"]')?.click(); await frames(3); hud.menu(false); await frames(2);
    __wl.useController(false);
    out.keyboard = { kb, creator: ckb };

    // ---- 5. A shuts a conversation without a jump; A let go and pressed again jumps ----
    out.stage = 'jump'; P.sheet.mendLimbs(1);          // (nobody jumps on a hurt leg)
    await wait(600);
    const faye = D.byId.faye?.npc, p = faye.obj.position;
    // (Beside Faye, wherever she is just now, on the side with clear ground, nothing overhead and nothing in front to climb.)
    { const a = __wl.area, R = __wl.NPC.RAPIER, solid = (c) => !c.isSensor() && (!c.parent() || c.parent().isFixed()), clear = (x, y, z, dx, dy, dz, l) => !a.world.castRay(new R.Ray({ x, y, z }, { x: dx, y: dy, z: dz }), l, true, undefined, undefined, undefined, undefined, solid);
      let at = [p.x + 1.5, p.y, p.z];
      for (let k = 0; k < 24; k++) { const an = k * Math.PI / 4, d = 1.3 + Math.floor(k / 8) * 0.4, x = p.x + Math.sin(an) * d, z = p.z + Math.cos(an) * d, q = a.onNav(x, p.y, z), hx = (p.x - x) / d, hz = (p.z - z) / d;
        if (Math.hypot(q.x - x, q.z - z) < 0.08 && Math.abs(q.y - p.y) < 0.4 && clear(x, q.y + 0.4, z, 0, 1, 0, 3.4) && clear(x, q.y + 0.6, z, hx, 0, hz, 1.6)) { at = [x, q.y, z]; break; } }
      P.pos.set(at[0], at[1] + 0.95, at[2]); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = Math.atan2(at[0] - p.x, at[2] - p.z); P.syncCamera(); await frames(12); }
    const rise = async (n) => { let most = 0; const y0 = P.pos.y; for (let i = 0; i < n; i++) { await raf(); most = Math.max(most, P.pos.y - y0); } return Math.round(most * 100) / 100; };
    const jump = { started: T.start(faye) }; await frames(3);
    T.state.sel = T.state.items.length - 1; P.stick.jump = true;               // (A held: the stick's jump is A)
    press('A'); await raf(); jump.shut = !T.open;
    jump.held = await rise(25);
    P.stick.jump = false; for (let i = 0; i < 80 && !P.grounded; i++) await raf(); await frames(4); P.stick.jump = true; jump.again = await rise(20); jump.why = { can: P.sheet.canJump, over: P.sheet.overloaded, legs: P.sheet.hurtLegs, on: P.enabled, down: !!P.down, ground: P.grounded, vault: !!P.vaulting, swim: !!P.swimming, open: T.open, at: [P.pos.x, P.pos.y, P.pos.z].map((v) => Math.round(v * 10) / 10), pace: __wl.pace }; P.stick.jump = false; await frames(30);
    // The same with Space on the keyboard: it picks "walk away", is still held, and does not jump.
    T.start(faye); await frames(3); T.state.sel = T.state.items.length - 1;
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', bubbles: true })); await raf();
    jump.spaceShut = !T.open; jump.spaceHeld = await rise(25);
    window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', bubbles: true })); await frames(3);
    // Shutting the handbook with A on "Back to the game" while A is held.
    B.show('settings'); await raf(); nav.put($('btnPlay')); P.stick.jump = true; press('A'); await raf();
    jump.bookShut = !B.open; jump.bookHeld = await rise(25); P.stick.jump = false; await frames(3);
    out.jump = jump;
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- everything put back ----
  try {
    P.stick.jump = false; if (__wl.padKeys.isOpen) __wl.padKeys.close(); __wl.useController(false);
    if (T.open) T.close?.();
    if (__wl.wait.open) __wl.wait.hide(); if (__wl.creator.isOpen) document.querySelector('#cpanel [data-act="cancel"]')?.click();
    if (__wl.soundRoom.open) __wl.soundRoom.hide();
    $('saveName').value = saveNameWas;
    if (pqWas) Q.state.pamphlets = JSON.parse(pqWas); else delete Q.state.pamphlets;
    Object.assign(__wl.settings, JSON.parse(settingsWas));
    for (const k of Object.keys(W.state)) delete W.state[k]; Object.assign(W.state, JSON.parse(memoryWas));
    hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

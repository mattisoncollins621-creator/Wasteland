// Step 8's second build (D-097): the older screens on the handbook, and the play screen. Played out in the page and
// judged in tools/smoke-test.mjs: one handbook with tabs that pauses the game, the pack in groups with weight, worth
// and a description, a controller in the menus, text sizes, the visitor map, places found, the compass, bars that
// fade, and the pointing line with Steal in red. (Nothing here can say how any of it looks or reads.)
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const P = __wl.player, W = __wl.witness, C = __wl.clock, D = __wl.director, hud = __wl.hud, Q = __wl.quests, SV = __wl.saves, book = __wl.book, nav = __wl.nav, PL = __wl.mapPlaces, pad = __wl.padButtons;
  const $ = (id) => document.getElementById(id), r2 = (v) => Math.round(v * 100) / 100, out = { stage: 'start' };
  for (let t0 = performance.now(); P.gone && performance.now() - t0 < 20000;) await new Promise((r) => setTimeout(r, 200));
  const menuWas = hud.menuOpen(), memoryWas = JSON.stringify(W.state), packWas = JSON.stringify(P.sheet.toJSON()), clockWas = { minutes: C.minutes, day: C.day, held: C.held }, jobWas = JSON.stringify(__wl.job.state);
  const settingsWas = JSON.stringify(__wl.settings);
  let gt = 0; const update = P.update; P.update = function (dt, ...rest) { gt += dt; return update.call(this, dt, ...rest); };
  const until = async (ok, ms = 6000) => { const g0 = gt, t0 = performance.now(); while (gt - g0 < ms / 1000 && performance.now() - t0 < ms * 10) { if (ok()) return true; await raf(); } return !!ok(); };
  const pass = async (ms) => { await until(() => false, ms); };
  const frames = async (n) => { for (let i = 0; i < n; i++) await raf(); };
  const key = (code) => { dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })); dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); };
  const press = (b) => { pad.down(b); pad.up(b); };
  const prompt = () => { const el = $('prompt'); return !el || el.style.display === 'none' ? '' : el.textContent.trim(); };
  const me = (x, z, yaw = 0, y = 0.95, pitch = 0) => { P.pos.set(x, y, z); P.body.setTranslation(P.pos, true); P.vy = 0; P.yaw = yaw; P.pitch = pitch; P.knockV?.set(0, 0, 0); if (P.crouched) P.crouch(false); P.syncCamera(); };
  const aim = (o) => { const c = __wl.camera.position, dx = o.x - c.x, dy = o.y - c.y, dz = o.z - c.z; P.yaw = Math.atan2(-dx, -dz); P.pitch = Math.atan2(dy, Math.hypot(dx, dz)); P.syncCamera(); };
  const head = () => $('bookhead').textContent.replace(/\s+/g, ' ').trim();
  const shown = (id) => !!$(id) && $(id).getClientRects().length > 0;
  let a = __wl.area;
  try {
    hud.menu(false); __wl.view(null); __wl.drifter.dead = true; SV.calmNow(); D.setEnabled(false);
    await __wl.go('town'); a = __wl.area; __wl.timeTo(10, 3); a.setFillers(3, true); await wait(400);
    for (const k of [...P.sheet.pack.keys()]) P.sheet.remove(k, P.sheet.count(k));
    P.sheet.money = 14; P.sheet.health = P.sheet.maxHealth;
    for (const [k, n] of [['revolver', 1], ['rounds', 9], ['rust_coat', 1], ['bandage', 3], ['mug', 2], ['bottle', 1], ['pamphlet', 1]]) P.sheet.add(k, n);

    // ---- 1. One handbook: Tab opens it at Pack, the tabs turn its pages, it pauses the game, Tab shuts it ----
    out.stage = 'book';
    { me(0.5, -8, 0); await pass(400);
      const walkers = a.npcs.filter((n) => n.agent && !n.dead).slice(0, 3), spot = () => walkers.map((n) => [n.obj.position.x, n.obj.position.z]);
      D.setEnabled(true); await pass(600);
      const t0 = C.total; await pass(700); const ran = C.total - t0;
      key('Tab'); await frames(3);
      const opened = { open: book.open, tab: book.tab, menu: !$('menu').classList.contains('hidden'), packOpen: __wl.pack.open, heading: head(), hud: getComputedStyle($('compass')).display };
      const t1 = C.total, s1 = spot(); await frames(14); const stood = C.total - t1, s2 = spot(), moved = Math.max(...s1.map((p, i) => Math.hypot(p[0] - s2[i][0], p[1] - s2[i][1])));
      const tabs = [...$('booktabs').children].map((b) => b.textContent.replace(/^\d/, '').trim());
      const pages = [];
      for (let i = 1; i <= 7; i++) { key('Digit' + i); await raf(); pages.push({ tab: book.tab, head: head(), on: $('booktabs').querySelector('.on')?.dataset.tab, shows: [...document.querySelectorAll('#bookpages [data-page]')].filter((el) => el.getClientRects().length).map((el) => el.dataset.page).join() }); }
      key('PageUp'); await raf(); const back = book.tab; key('PageDown'); await raf(); const on = book.tab;
      key('Tab'); await frames(3); const shut = { open: book.open, menu: $('menu').classList.contains('hidden'), hud: getComputedStyle($('compass')).display };
      const t2 = C.total; await pass(600); const again = C.total - t2;
      key('KeyJ'); await frames(2); const j = book.tab; key('KeyJ'); await frames(2); const jShut = !book.open;
      key('KeyM'); await frames(2); const m = book.tab; key('Escape'); await frames(2); const escShut = !book.open;
      book.show('cover'); await raf(); const cover = { tab: book.tab, title: $('coverA').textContent + ': ' + $('coverB').textContent, owner: $('coverowner').textContent, ring: nav.current?.id, build: $('coverbuild').textContent }; key('Enter'); await frames(2); const coverPlays = !book.open;
      D.setEnabled(false);
      out.book = { ran: r2(ran), opened, stood: r2(stood), moved: r2(moved), tabs, pages, back, on, shut, again: r2(again), j, jShut, m, escShut, cover, coverPlays }; }

    // ---- 2. The pack: groups in order, weight and worth on each line, the thing picked described beside the list ----
    out.stage = 'pack';
    { __wl.pack.toggle(true); await raf();
      const body = $('packbody'), text = () => body.textContent.replace(/\s+/g, ' ');
      // (In five sections since phase 4, build B: D-141.)
      const sect = async (id) => { body.querySelector(`button[data-sect="${id}"]`).click(); await raf(); }, groups = [], lines = [];
      for (const id of ['weapons', 'clothes', 'food', 'quest', 'rest']) { await sect(id); groups.push(...[...body.querySelectorAll('h3')].map((h) => h.textContent.replace(/\s+/g, ' ').trim())); lines.push(...[...body.querySelectorAll('.it')].map((el) => [...el.children].map((c) => c.textContent.trim()).join(' | '))); }
      await sect('weapons'); __wl.pack.toggle(false); __wl.pack.toggle(true); await raf();
      const first = { sel: __wl.pack.sel, about: $('packabout').textContent.replace(/\s+/g, ' ').trim(), ring: nav.current?.dataset?.kind };
      await sect('food'); body.querySelector('.it[data-kind="bandage"]').click(); await raf();
      const band = { sel: __wl.pack.sel, about: $('packabout').textContent.replace(/\s+/g, ' ').trim(), acts: [...$('packabout').querySelectorAll('button')].map((b) => b.textContent).join('|') };
      P.sheet.health = P.sheet.maxHealth - 12; $('packabout').querySelector('[data-act="use"]').click(); await raf();
      // (The book shuts for it, and it takes your own hands a few seconds: tools/checks/perks.mjs has that. Here it is done at once. D-161.)
      const begun = !book.open && !!__wl.binder.job; __wl.binder.clear(); __wl.binder.finish('bandage'); __wl.pack.toggle(true); await raf(); await sect('food');
      const used = { begun, left: P.sheet.count('bandage'), healed: P.sheet.health > P.sheet.maxHealth - 12, line: lines.length && [...body.querySelectorAll('.it')].find((el) => el.dataset.kind === 'bandage')?.textContent.replace(/\s+/g, ' ').trim() };
      await sect('clothes'); body.querySelector('.it[data-kind="rust_coat"]').click(); await raf(); $('packabout').querySelector('[data-act="wear"]').click(); await raf();
      const worn = { gear: P.sheet.gear.top, line: [...body.querySelectorAll('.it')].find((el) => el.dataset.kind === 'rust_coat')?.textContent.replace(/\s+/g, ' ').trim(), acts: [...$('packabout').querySelectorAll('button')].map((b) => b.textContent).join('|') };
      await sect('rest'); body.querySelector('.it[data-kind="pamphlet"]').click(); await raf(); $('packabout').querySelector('[data-act="read"]').click(); await raf();
      const read = { reader: __wl.reader.open, over: shown('readerbody'), bookStill: book.open }; key('KeyE'); await raf(); read.closed = !__wl.reader.open && book.open;
      const top = body.querySelector('.top').textContent.replace(/\s+/g, ' ').trim(), coin = body.querySelector('img.coin');
      P.sheet.add('diver_jacket', 30); __wl.pack.renderPack(); await raf();
      const heavy = { over: P.sheet.overloaded, text: /Please lift only what you were issued\./.test(text()) && /Too heavy to run or jump\./.test(text()) };
      P.sheet.remove('diver_jacket', 30); await sect('weapons');
      // The other two pages that were the old sheet.
      book.show('you'); await raf(); const you = $('youbody').textContent.replace(/\s+/g, ' ');
      // (a clean record for this page: what the watch have on you is judged in tools/law-check.js, and the checks before this one leave crimes behind)
      const lawWas = __wl.save.memory.law; __wl.save.memory.law = undefined;
      book.show('standing'); await raf(); const stand = $('standingbody').textContent.replace(/\s+/g, ' ').trim(); __wl.save.memory.law = lawWas;
      hud.menu(false);
      out.pack = { groups, lines, first, band, used, worn, read, top, coin: !!coin, heavy, you: /Health \d+ of \d+/.test(you) && /Strength/.test(you) && /Speech/.test(you) && /What You’re Wearing/.test(you) && /TopRust work coat/.test(you) && /Hatnothing/.test(you), stand }; }

    // ---- 3. A controller in the menus: the D-pad moves the ring, A presses, LB and RB turn pages, B goes back ----
    out.stage = 'controller';
    { press('DOWN'); await frames(3);                                   // (D-pad down, playing: the handbook, at the pack)
      const opened = { open: book.open, tab: book.tab, ring: nav.current?.dataset?.kind || null, sel: __wl.pack.sel };
      press('DOWN'); await raf(); const down = { ring: nav.current?.dataset?.kind || null, sel: __wl.pack.sel };
      press('RIGHT'); await raf(); const right = { ring: nav.current?.textContent || null, inAbout: !!nav.current?.closest('#packabout') };
      press('LEFT'); await raf(); const left = nav.current?.dataset?.kind || null;
      press('RB'); await raf(); const rb = book.tab; press('LB'); await raf(); press('LB'); await raf(); const lb = book.tab;
      book.show('settings'); await raf();
      const ringAt = () => nav.current?.id || nav.current?.textContent?.trim().slice(0, 24) || null, start = ringAt();
      let hops = 0; while (nav.current?.id !== 'setText' && hops++ < 12) { press('DOWN'); await raf(); }
      const onText = nav.current?.id === 'setText', sizeWas = $('setText').value, classWas = document.body.className;
      const px = () => parseFloat(getComputedStyle($('book')).fontSize);
      const big = px(); press('LEFT'); await raf(); const medium = { value: $('setText').value, cls: document.body.className, px: px(), kept: __wl.settings.text };
      press('LEFT'); await raf(); const small = { value: $('setText').value, px: px() };
      press('A'); await raf(); const stepped = $('setText').value;       // (A steps a list on: small to medium)
      $('setText').value = 'large'; $('setText').dispatchEvent(new Event('change', { bubbles: true })); await raf();
      press('B'); await frames(2); const closed = !book.open;
      // Waiting: the same ring on its buttons.
      const w = __wl.wait.show('wait'); await raf(); press('RIGHT'); await raf(); const w1 = nav.current?.textContent || null; press('RIGHT'); await raf(); const w2 = nav.current?.textContent || null;
      press('B'); await raf(); const waitShut = !__wl.wait.open;
      // The creator: a name without a keyboard.
      hud.menu(true); await raf(); $('btnCreator').click(); await frames(3);
      const cOpen = __wl.creator.isOpen; let seen = [];
      // (The name follows the body, D-108: the ring goes to the other body and A picks it; the whole name changes.)
      const setWas = __wl.creator.state.look.set, other = setWas === 'f' ? 'm' : 'f', wholeWas = $('cFull')?.textContent || '';
      // (From the top of the page the D-pad goes down to the body's buttons, then across to the other.)
      press('DOWN'); await raf(); nav.put(document.querySelector('#cpanel [data-choose="set"]')); seen.push(nav.current?.textContent?.trim() || '?');
      for (let i = 0; i < 2 && nav.current?.dataset?.v !== other; i++) { press(other === 'f' ? 'RIGHT' : 'LEFT'); await raf(); seen.push(nav.current?.textContent?.trim() || '?'); }
      const onName = nav.current?.dataset?.choose === 'set' && nav.current.dataset.v === other; press('A'); await frames(4);
      const named = __wl.creator.state.look.set, whole = $('cFull')?.textContent || '', before = wholeWas;
      document.querySelector('#cpanel [data-act="cancel"]')?.click(); await frames(3);
      const cShut = !__wl.creator.isOpen; hud.menu(false); await raf();
      out.controller = { opened, down, right, left, rb, lb, start, onText, big, medium, small, stepped, sizeNow: $('setText').value, pxNow: px(), closed, wait: { opened: w, w1, w2, shut: waitShut }, creator: { open: cOpen, onName, named, whole, before, seen, shut: cShut }, sizeWas, classWas }; }

    // ---- 4. The visitor map: every place by its company name, what people call it once you know, and you ----
    out.stage = 'map';
    { const placesWas = JSON.stringify(PL.state); for (const k of Object.keys(PL.state)) delete PL.state[k];
      me(0.5, -8, 0); await pass(200);
      book.show('map'); await raf();
      const m0 = __wl.mapShown, c = $('mapcanvas');
      const names0 = Object.values(m0.names), ink = (() => { const g = c.getContext('2d'), d = g.getImageData(0, 0, c.width, c.height).data; let n = 0; const seenC = new Set(); for (let i = 0; i < d.length; i += 4 * 97) { seenC.add((d[i] >> 4) + ',' + (d[i + 1] >> 4) + ',' + (d[i + 2] >> 4)); n++; } return seenC.size; })();
      const first = { places: names0.length, company: names0.every((n) => n.company), local: names0.filter((n) => n.local).length, here: m0.here && m0.here[0] > 0 && m0.here[0] < m0.size[0] && m0.here[1] > 0 && m0.here[1] < m0.size[1], colours: ink, sharp: c.width >= Math.round(m0.size[0]) };
      // where the star is: the player stands on the street at z = -8, a third of the way down from the square to the water
      const hereM = [m0.here[0] / m0.scale + __wl.TOWN_MAP.bounds[0], m0.here[1] / m0.scale + __wl.TOWN_MAP.bounds[1]];
      PL.name('pub'); PL.find('square', true); book.render(); await raf();
      const m1 = __wl.mapShown, after = { pub: m1.names.pub.local, square: m1.names.square.local, store: m1.names.store.local, knownPub: PL.known('pub'), foundPub: PL.found('pub') };
      Q.start('crates', ['rate'], true); book.render(); await raf(); const named = { docks: __wl.mapShown.names.docks.local, stalls: __wl.mapShown.names.stalls.local, marks: __wl.mapShown.marks };
      __wl.job.state.on = true; book.render(); await raf(); const marked = __wl.mapShown.marks; __wl.job.state.on = false;
      delete Q.state.crates;
      hud.menu(false);
      for (const k of Object.keys(PL.state)) delete PL.state[k]; Object.assign(PL.state, JSON.parse(placesWas));
      out.map = { first, hereM: hereM.map(r2), after, named, marked }; }

    // ---- 5. Places are found by going to them (a slip), and the compass shows what is not yet found and where work points ----
    out.stage = 'places';
    { const placesWas = JSON.stringify(PL.state); for (const k of Object.keys(PL.state)) delete PL.state[k];
      me(0.5, 6, 0); await pass(900);                                   // on the street, by the houses: no place of its own
      const n0 = Q.count, none = Q.since(n0).length;
      // (what the compass shows is worked out afresh a couple of times a second: wait for it to have seen that nothing is found now)
      await until(() => hud.compassShows.places.length >= 5, 10000); const rings0 = hud.compassShows.places.length;
      // Facing up the street (towards the square, -z) is east; towards the sea (+z) is west; -x is north.
      const heads = {}; for (const [name, yaw] of [['upStreet', 0], ['toSea', Math.PI], ['minusX', Math.PI / 2], ['plusX', -Math.PI / 2]]) { me(0.5, 6, yaw); await pass(250); heads[name] = Math.round(hud.compassShows.heading); }
      const winds = [...$('compass').querySelectorAll('.wind')].map((el) => el.textContent).join('');
      me(0.5, -30, 0); const found = await until(() => PL.found('square'), 4000); await frames(3);
      const slips = Q.since(n0).map((s) => s.plain + ' / ' + s.small);
      await pass(900); const again = Q.since(n0).length;
      const ringsAfter = hud.compassShows.places.length;
      // An assignment's pennant: the crate job points at Junie's stack; facing it, the pennant is in the middle.
      me(0.5, 6, 0); __wl.job.state.on = true; await pass(900);
      const marks = __wl.questMarks(), stack = __wl.CRATE_JOB.stack;
      await until(() => hud.compassShows.quests.length === 1, 8000); aim({ x: stack[0], y: 1.6, z: stack[2] }); await pass(400);
      const q = hud.compassShows.quests[0] || null, pennantEl = $('compass').querySelector('i.quest'), pennant = !!pennantEl && pennantEl.style.display !== 'none', rings = [...$('compass').querySelectorAll('i.place')].filter((c) => c.style.display !== 'none').length;
      me(0.5, 6, 0); await pass(300); const qAway = hud.compassShows.quests[0] || null;      // (the stack is behind you now)
      __wl.job.state.on = false; await until(() => hud.compassShows.quests.length === 0, 8000); const noneNow = hud.compassShows.quests.length;
      // Indoors: the pub is found by going in, and a mark outside points at the door.
      await __wl.go('pub'); a = __wl.area; await until(() => PL.found('pub'), 8000); const pubFound = PL.found('pub'), pubSlip = Q.since(n0).map((s) => s.plain).includes('Found: Lottie’s');
      __wl.job.state.on = true; await until(() => hud.compassShows.quests.length === 1, 8000); const inMark = hud.compassShows.quests.length, door = a.doors.find((d) => d.to === 'town') || a.doors[0];
      const inside = __wl.questMarks().length; __wl.job.state.on = false;
      // (the pub's front faces the street, which from where it stands is south: facing its door from inside reads south too)
      P.yaw = Math.PI; P.pitch = 0; P.syncCamera(); await pass(300); const inHead = Math.round(hud.compassShows.heading);
      await __wl.go('town'); a = __wl.area;
      for (const k of Object.keys(PL.state)) delete PL.state[k]; Object.assign(PL.state, JSON.parse(placesWas));
      out.places = { none, rings0, heads, winds, found, slips, again, ringsAfter, marks: marks.length, q, pennant, rings, qAway, noneNow, pubFound, pubSlip, inMark, inside, inHead, door: !!door, saved: 'places' in __wl.save.memory }; }

    // ---- 6. The play screen: bars that fade when full, the clock, the pointing line, Steal in red ----
    out.stage = 'screen';
    { __wl.timeTo(10, 3); C.held = C.minutes; a.setFillers(0, true); await wait(300);
      me(0.5, 6, 0); P.sheet.health = P.sheet.maxHealth; P.sheet.fresh = 1; await pass(400);
      const v = $('vitals'); const faded = await until(() => v.classList.contains('idle'), 6000), op0 = v.classList.contains('idle');
      P.sheet.health = P.sheet.maxHealth - 20; const back = await until(() => !v.classList.contains('idle'), 2000), bars = v.querySelectorAll('.bar').length, width = v.querySelector('.bar i')?.style.width;
      P.sheet.health = P.sheet.maxHealth; await pass(300);
      const clock = $('clock').textContent;
      // A loose thing of nobody's, then one of Amos's on his stall.
      const d = a.thing('mug-check', 'mug', [0.5, 0.3, 4.2]); await pass(700); aim(d.body.translation()); await pass(500);
      const free = { text: prompt(), steal: !!$('prompt').querySelector('.steal') };
      a.take(d);
      __wl.timeTo(9, 3); C.held = C.minutes; await wait(300); a.setFillers(0, true); __wl.law.stall(a); await pass(400);
      const good = a.dynamics.find((x) => x.stall && x.id.startsWith('bandage'));
      let theirs = null;
      if (good) { const t = good.body.translation(); me(t.x, t.z + 1.25, 0); await raf(); const cam = P.camera.position; P.pitch = Math.atan2(t.y - cam.y, Math.hypot(t.x - cam.x, t.z - cam.z)); P.syncCamera(); await pass(500); const el = $('prompt').querySelector('.steal'); theirs = { text: prompt(), steal: !!el, colour: el ? getComputedStyle(el).color : '' }; }
      const helpText = $('help').textContent.replace(/\s+/g, ' ').trim(), stats = $('stats').textContent.trim();
      out.screen = { faded, op0, back, bars, width, clock, free, theirs, help: helpText, stats, statsMode: hud.stats }; }
    out.stage = 'done';
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- everything put back ----
  try {
    if (__wl.reader.open) __wl.reader.hide(); if (__wl.wait.open) __wl.wait.hide(); if (__wl.creator.isOpen) document.querySelector('#cpanel [data-act="cancel"]')?.click();
    hud.menu(false); __wl.job.state.on = false; Object.assign(__wl.job.state, JSON.parse(jobWas)); delete Q.state.crates;
    Object.assign(__wl.settings, JSON.parse(settingsWas)); document.body.className = document.body.className.replace(/ui-\w+/, 'ui-' + (__wl.settings.text || 'large'));
    for (const k of Object.keys(W.state)) delete W.state[k]; Object.assign(W.state, JSON.parse(memoryWas));
    P.sheet = __wl.Character.fromJSON(JSON.parse(packWas));
    if (__wl.area.id !== 'town') await __wl.go('town');
    C.held = null; C.set(clockWas.minutes / 60, clockWas.day); C.held = clockWas.held; D.setEnabled(true); D.resync(); __wl.area.setFillers?.(null);
    P.update = update === Object.getPrototypeOf(P).update ? (delete P.update, P.update) : update;
    hud.menu(menuWas);
  } catch (e) { out.cleanup = String(e?.stack || e).slice(0, 500); }
  return out;
})()

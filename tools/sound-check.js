// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): D-082.
// The sound test room: every sound the game can play is in it; each take plays; takes can be switched, turned up
// and down, and marked right or not; the choices are kept in the browser and written out for Claude; ambience can
// be heard at any hour. And the two new sounds of rounds: what yours hits, and theirs passing you.
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms))), raf = () => new Promise((r) => requestAnimationFrame(r));
  const until = async (fn, ms) => { const t0 = performance.now(); while (performance.now() - t0 < ms * (window.__slack || 1)) { if (fn()) return true; await wait(60); } return !!fn(); };
  const s = __wl.sound, R = __wl.soundRoom, P = __wl.player, V = __wl.THREE.Vector3, KEY = 'wasteland-sound-choices-v1', $ = (q) => document.querySelector(q);
  const out = {}, soundWas = s.on, menuWas = __wl.hud.menuOpen(), choicesWas = localStorage.getItem(KEY), packWas = JSON.stringify(P.sheet.toJSON()), gunWas = P.gun.loaded;
  const row = (key) => `.srow[data-key="${key}"]`, click = (q) => { const el = $(q); if (el) el.click(); return !!el; };
  const set = (q, v) => { const el = $(q); if (!el) return false; if (el.type === 'checkbox') el.checked = v; else el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); return true; };
  try {
    s.on = true; __wl.view(null); __wl.hud.menu(true); for (const k of Object.keys(s.choices)) delete s.choices[k];
    // ---- 1. The list: everything the game can play is in the room, and nothing else ----
    const listed = __wl.SOUND_LIST.map((x) => x.kind).sort(), playable = s.playable().sort();
    out.list = { listed: listed.join(' '), same: listed.join(' ') === playable.join(' '), ambience: __wl.AMBIENCE_LIST.map((x) => x.kind).join(' '), loops: s.ambience().kinds.sort().join(' ') };
    // ---- 2. The room opens from the menu, and every recording in it is ready to play ----
    out.opened = { button: click('#btnSounds'), open: R.open, menuHidden: !__wl.hud.menuOpen(), rows: document.querySelectorAll('#soundrows .srow').length };
    out.ready = await until(() => s.ready(), 8000);
    R.render();
    const takes = Object.fromEntries(listed.map((k) => [k, s.takes(k)]));
    out.takes = { yours: listed.filter((k) => takes[k].some((t) => /^ludo_/.test(t.file) && t.used)).join(' '), kenney: listed.filter((k) => takes[k].some((t) => /^impact/.test(t.file) && t.used)).join(' '), none: listed.filter((k) => !takes[k].length).join(' '),
      spare: Object.values(takes).flat().filter((t) => t.spare).length, notReady: Object.values(takes).flat().filter((t) => !t.ready).map((t) => t.file).join(' '), buttons: document.querySelectorAll('#soundrows [data-play]').length,
      reload: takes.reload?.[0]?.seconds, reloadTime: __wl.GUNS.revolver.reload, longest: Math.max(...Object.entries(takes).filter(([k]) => !['bodyDrag', 'cartRoll', 'thrash'].includes(k)).flatMap(([, v]) => v).map((t) => t.seconds)),
      // (The three that are kept going, D-119 and D-125: a few seconds each, made to go round.)
      held: ['bodyDrag', 'cartRoll', 'thrash'].map((k) => takes[k]?.[0]?.seconds || 0) };
    // ---- 3. Every row's buttons play what they say ----
    const played = {};
    for (const k of listed) { click(`${row(k)} [data-play="game"]`); played[k] = s.last === k ? s.lastWas : 'nothing'; }
    out.asInGame = { recorded: listed.filter((k) => played[k] === 'recorded').join(' '), made: listed.filter((k) => played[k] === 'made').join(' '), nothing: listed.filter((k) => played[k] === 'nothing').join(' ') };
    click(`${row('hit')} [data-play="0"]`); out.take = { said: R.lastPlayed, file: s.lastFile, gain: s.lastGain, was: s.lastWas };
    click(`${row('hit')} [data-play="made"]`); out.madeUp = { said: R.lastPlayed, was: s.lastWas, file: s.lastFile };
    click(`${row('hit')} [data-play="3"]`); out.spare = { file: s.lastFile, gain: s.lastGain, used: takes.hit[3]?.used };
    // ---- 4. Which takes the game uses ----
    const yours = takes.hit[0].file, theirs = takes.hit[1].file;
    set(`${row('hit')} [data-use="${yours}"]`, false); set(`${row('hit')} [data-use="${theirs}"]`, true);
    { const got = new Set(); for (let i = 0; i < 12; i++) { click(`${row('hit')} [data-play="game"]`); got.add(s.lastFile); } out.swapped = { plays: [...got].join(' '), want: theirs, kept: JSON.stringify(s.choices.hit?.use) }; }
    set(`${row('hit')} [data-use="${theirs}"]`, false); click(`${row('hit')} [data-play="game"]`); out.allOff = { was: s.lastWas, file: s.lastFile };
    set(`${row('hit')} [data-use="${yours}"]`, true); click(`${row('hit')} [data-play="game"]`); out.back = { file: s.lastFile, forgotten: !s.choices.hit };
    // ---- 5. How loud; right or not; a note; kept in the browser; written out ----
    set(`${row('heavy')} [data-vol]`, 50); click(`${row('heavy')} [data-play="0"]`); out.volume = { gain: s.lastGain, own: s.gainOf('heavy'), shown: $(`${row('heavy')} [data-volnow]`)?.textContent };
    click(`${row('heavy')} [data-play="made"]`); out.volume.made = s.lastGain;
    click(`${row('shot')} [data-verdict="right"]`); click(`${row('reload')} [data-verdict="wrong"]`); set(`${row('reload')} [data-note]`, 'too quiet');
    out.verdicts = { shot: s.choices.shot?.verdict, reload: s.choices.reload?.verdict, note: s.choices.reload?.note, lit: !!$(`${row('shot')} [data-verdict="right"].yes`) && !!$(`${row('reload')} [data-verdict="wrong"].no`) };
    const stored = JSON.parse(localStorage.getItem(KEY) || '{}'); out.stored = { heavy: stored.heavy?.vol, shot: stored.shot?.verdict, keys: Object.keys(stored).sort().join(' ') };
    const text = R.summary(), last = JSON.parse(text.split('\n').pop());
    out.summary = { right: /Right: .*Revolver shot/.test(text), wrong: /Not right: .*[Rr]eload \("too quiet"\)/.test(text), changed: /Heavy punch landing: volume 50%/.test(text), unjudged: /No opinion yet: .*Dodge/.test(text), readsBack: JSON.stringify(last.choices) === JSON.stringify(s.choices), lines: text.split('\n').length };
    click(`${row('shot')} [data-verdict="right"]`); out.unmarked = !s.choices.shot;
    // ---- 6. The air of the place, at any hour ----
    __wl.setTime(12);
    const A = () => s.ambience();
    out.quiet = await until(() => Object.values(A().loops).every((L) => L.gain < 0.01), 8000);          // the room is silent until something is played
    click(`${row('amb:windNight')} [data-amb="windNight"]`); out.night = await until(() => A().loops.windNight.gain > 0.1 && A().loops.windNight.playing && A().loops.wind.gain < 0.01, 12000);
    const g0 = A().loops.windNight.gain; set(`${row('amb:windNight')} [data-vol]`, 50); await wait(1500); out.nightQuieter = A().loops.windNight.gain < g0 * 0.7; set(`${row('amb:windNight')} [data-vol]`, 100);
    click(`${row('amb:windNight')} [data-amb="windNight"]`); out.stopped = await until(() => A().loops.windNight.gain < 0.01, 8000);
    // ---- 7. Closing: Escape, back to the menu, the hour's own air again; and back to the game's own choices ----
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape' }));
    out.closed = { open: R.open, menu: __wl.hud.menuOpen(), audition: A().audition, dayBack: await until(() => A().loops.wind.gain > 0.03, 12000) };
    R.show(); R.reset(); out.reset = { choices: Object.keys(s.choices).length, stored: localStorage.getItem(KEY), vol: $(`${row('heavy')} [data-vol]`)?.value }; R.hide(); __wl.hud.menu(false);
    // ---- 8. The sounds of rounds: what yours hits, and theirs going past you ----
    await __wl.go('town'); __wl.director.setEnabled(false); __wl.area.setFillers(0, true);
    P.pos.set(0.5, 0.95, 10); P.body.setTranslation(P.pos, true); P.yaw = 0; P.sheet.health = P.sheet.maxHealth; if (!P.sheet.count('revolver')) P.sheet.add('revolver'); await wait(300); P.draw(true); P.gun.loaded = 6; P.gun.reloading = 0;
    // (What the world says by itself in the meantime, a sign creaking in the wind, is left out of what was heard.)
    const logFrom = () => s.count || 0, sinceAll = (n) => { const k = (s.count || 0) - n; return k > 0 ? s.log.slice(-k) : []; }, since = (n) => sinceAll(n).filter((x) => x !== 'signCreak').join(' '), GUN = ['shot', 'shotFar', 'impact', 'whiz', 'click'], sinceGun = (n) => sinceAll(n).filter((x) => GUN.includes(x)).join(' ');
    // (Only a gun's own sounds are counted here: a sign creaking or a crate settling somewhere in the street at the same
    // moment was the "shot-sound line" that failed by chance, D-119. And the round's loudness is read when it is heard.)
    const gainOf = async (kind, ms) => { let g = null; for (let t = 0; t < ms; t += 15) { await new Promise((r) => setTimeout(r, 15)); if (g == null && s.last === kind) g = s.lastGain; } return g; };
    let n = logFrom(); P.gun.cool = 0; P.pitch = -0.5; P.syncCamera(); const m1 = P.fire(); const g1 = await gainOf('impact', 450); out.ground = { dist: Math.round(m1.dist * 10) / 10, heard: sinceGun(n), gain: g1 ?? s.lastGain, near: __wl.heardAt(m1.dist) };
    n = logFrom(); P.gun.cool = 0; P.pitch = 1.2; P.syncCamera(); const m2 = P.fire(); await wait(450); out.sky = { dist: Math.round(m2.dist), heard: sinceGun(n) }; P.pitch = 0; P.holster();
    const from = (d) => ({ obj: { position: new V(P.pos.x, 0, P.pos.z - d) } });
    n = logFrom(); __wl.area.onShot(from(10), P, { hit: false }); await wait(200); out.missed = sinceGun(n);
    n = logFrom(); __wl.area.onShot(from(10), P, { hit: true }); await wait(200); out.struck = sinceGun(n);
    n = logFrom(); __wl.area.onShot(from(60), P, { hit: false }); await wait(200); out.farMiss = sinceGun(n);
    n = logFrom(); __wl.area.onShot(from(10), {}, { hit: false }); await wait(200); out.atAnother = sinceGun(n);
    // ---- 9. Matt's sounds of Dec 18 (D-085): steps by what is underfoot, a landing, the water, the dog, crates, signs, doors ----
    {
      P.holster(); const A2 = __wl.area; A2.onStep = null;      // (other people's steps are for part 10: here only what you do is listened for)
      const put = (x, z, yaw = 0) => { P.pos.set(x, 0.95, z); P.body.setTranslation(P.pos, true); P.yaw = yaw; P.pitch = 0; P.vy = 0; };
      const kinds = (n0) => [...new Set(sinceAll(n0))].sort().join(' ');
      const walk = async (x, z, yaw, ms = 2600) => { put(x, z, yaw); await wait(1200); await until(() => P.grounded, 3000); await wait(300); const n0 = logFrom(); P.keys.add('KeyW'); await wait(ms); P.keys.delete('KeyW'); await wait(250); return kinds(n0).replace(/ ?signCreak/, '').trim(); };
      out.under = { street: A2.surfaceAt(0, 0, 0), quay: A2.surfaceAt(5, 23.5, 0), beach: A2.surfaceAt(-28, 28, -0.75), earth: A2.surfaceAt(-30, 23, 0), boards: A2.surfaceAt(0, 0, 0.5) };
      out.steps = { street: await walk(0, 12, 0), earth: await walk(-26, 23.2, Math.PI / 2) };
      // Onto the beach from above: the landing is heard, then the shingle.
      { put(-27, 28, Math.PI / 2); const n0 = logFrom(); await until(() => P.grounded && sinceAll(n0).includes('land'), 6000); out.landed = sinceAll(n0).includes('land'); P.keys.add('KeyW'); await wait(2600); P.keys.delete('KeyW'); await wait(250); out.steps.beach = kinds(n0).replace(/ ?signCreak/, '').trim(); }
      n = logFrom(); P.onAct('splash', 1); P.onAct('stroke', 1); P.onAct('pick', {}); out.water = since(n);
      // The dog's voice, from near it and from too far to hear.
      const dog = A2.creatures[0];
      if (dog) { const dp = dog.obj.position; put(dp.x + 4, dp.z); n = logFrom(); for (const v of ['growl', 'bark', 'bite', 'yelp']) dog.voice(v); out.dog = since(n); out.dogGain = s.lastGain;
        put(dp.x + 70, dp.z); n = logFrom(); dog.voice('bark'); out.dogFar = since(n); }
      // A crate let fall from head height, and a wooden sign given a push.
      { put(0.5, 10); const c = A2.crate('crate-soundtest', [2.5, 2.6, 10], 0.45); n = logFrom(); out.crate = await until(() => /box(Fall|Thud)/.test(since(n)), 9000) ? since(n).split(' ').find((x) => /^box/.test(x)) : since(n); A2.removeLoose(c); }
      { const sg = A2.swingers.find((x) => x.creaks); out.signs = A2.swingers.filter((x) => x.creaks).length;
        if (sg) { put(sg.center.x + 1.5, sg.center.z + 1.5); await wait(300); n = logFrom(); sg.creakT = 0; sg.kick(4, 4); out.creak = await until(() => sinceAll(n).includes('signCreak'), 9000); } }
      // Through the pub's door with E: it is heard opening, and shutting behind you; indoors the floor is boards.
      { const d = A2.doors.find((x) => x.to === 'pub'); put(d.pos.x + 0.6, d.pos.z + 0.6); await wait(600); n = logFrom();
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' }));
        out.door = { through: await until(() => __wl.area.id === 'pub' && sinceAll(n).includes('doorClose'), 15000), heard: since(n).split(' ').filter((x) => /^door/.test(x)).join(' ') };
        n = logFrom(); P.onAct('step', 0.7); out.door.floor = since(n); await __wl.go('town'); }
    }

    // ---- 10. Other people's steps (D-088): each foot coming down near you is heard, by what is under it; not from far off ----
    {
      const A3 = __wl.area; A3.setFillers(1, true); await wait(500);
      const m = A3.npcs.find((x) => !x.person && !x.gunman), put = (x, z) => { P.pos.set(x, 0.95, z); P.body.setTranslation(P.pos, true); };
      const send = (x, z0, z1) => { m.agent.teleport({ x, y: 0, z: z0 }); m.obj.position.set(x, 0, z0); m.state = 'stroll'; m.target = { x, y: 0, z: z1 }; m.agent.maxSpeed = 1.2; m.agent.requestMoveTarget({ x, y: 0, z: z1 }); };
      let theirs = 0; const tell = A3.onStep; A3.onStep = (who) => { if (who === m) theirs++; tell(who); };
      put(2.5, 4); send(0.5, 0, 14); await wait(1200); theirs = 0; n = logFrom(); await wait(4500);
      const near = { feet: theirs, heard: [...new Set(sinceAll(n).filter((k) => /^step/.test(k)))].join(' '), clip: m.currentName };
      put(2.5, -60); send(0.5, 0, 14); await wait(800); theirs = 0; await wait(2500);
      out.others = { near, farFeet: theirs, loud: __wl.OTHERS_STEPS, feetDown: __wl.STEPS }; A3.onStep = tell; A3.setFillers(0, true);
    }
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- put everything back as it was ----
  if (R.open) R.hide();
  for (const k of Object.keys(s.choices)) delete s.choices[k];
  if (choicesWas == null) localStorage.removeItem(KEY); else { localStorage.setItem(KEY, choicesWas); Object.assign(s.choices, JSON.parse(choicesWas)); }
  P.holster(); P.sheet.health = P.sheet.maxHealth; { const k = JSON.parse(packWas); P.sheet.pack = new Map(Object.entries(k.pack)); P.gun.loaded = gunWas; }
  s.on = soundWas; __wl.setTime(9); __wl.director.setEnabled(true); await __wl.go('town'); __wl.hud.menu(menuWas);
  return out;
})()

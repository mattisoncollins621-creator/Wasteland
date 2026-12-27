// Run inside the game's page by the smoke test (and by tools/view-shots.mjs with "evalFile"): D-089, the music.
// Which piece for which hour, a fight's own piece, none in the pub; a piece, then a gap, then another; the setting
// (on, quiet, off); the menu's list with a button for each piece; and the credit the licence asks for, for every
// piece the game can play. (Nothing here can say how any of it sounds, or whether a piece suits its hour.)
(async () => {
  const wait = (ms) => (window.__wait ? window.__wait(ms) : new Promise((r) => setTimeout(r, ms)));
  const { PIECES, MUSIC, music, musicFor, musicTick, auditionMusic, creditLines, musicLevels, pickMusic } = __wl;
  const out = {}, was = { ...music }, soundWas = __wl.sound.on, menuWas = __wl.hud.menuOpen();
  try {
    // ---- 1. The rule ----
    const from = (S) => { const f = musicFor(S); return `${f.mood}:${f.from.join(',')}`; };
    out.rule = { morning: from({ hour: 8, place: 'town' }), day: from({ hour: 13, place: 'town' }), evening: from({ hour: 19, place: 'town' }), night: from({ hour: 23, place: 'town' }), small: from({ hour: 3, place: 'house1' }),
      fight: from({ hour: 13, place: 'town', fight: true }), pub: from({ hour: 13, place: 'pub' }), pubFight: from({ hour: 13, place: 'pub', fight: true }) };
    out.pick = [pickMusic(['a', 'b'], null), pickMusic(['a', 'b'], 'a'), pickMusic(['a'], 'a'), pickMusic([], 'a')];

    // ---- 2. Every piece: its file is there, and its credit is on the menu in the composer's form ----
    const credit = document.getElementById('musiccredit').textContent, lines = creditLines();     // (textContent: the list is folded shut, and what is not drawn has no innerText)
    out.pieces = Object.keys(PIECES).length; out.files = 0; out.credited = 0; out.rows = 0; out.playable = 0;
    for (const [k, p] of Object.entries(PIECES)) {
      const res = await fetch(new URL(`assets/music/${p.file}`, document.baseURI), { method: 'HEAD' }).catch(() => null); if (res?.ok) out.files++;
      { const line = `"${p.title}" ${p.by === 'ludo' ? 'made for this game by Matt with Ludo.ai' : 'Kevin MacLeod (incompetech.com)'}`; if (lines.includes(line) && credit.includes(line)) out.credited++; if (p.by !== 'ludo') out.macleod = (out.macleod || 0) + 1; }
      if (document.getElementById('mus_' + k)) out.rows++;
      // and it plays in this browser: its time moves (silently here)
      { const a = new Audio(new URL(`assets/music/${p.file}`, document.baseURI)); a.muted = true; const ok = await a.play().then(() => true, () => false); if (ok) { for (let i = 0; i < 80 && !(a.currentTime > 0.1); i++) await new Promise((r) => (window.__T?.real.st || setTimeout)(r, 100)); if (a.currentTime > 0.1 && a.duration > 30) out.playable++; a.pause(); } a.removeAttribute('src'); }
    }
    out.licence = credit.includes('Licensed under Creative Commons: By Attribution 4.0') && credit.includes('https://creativecommons.org/licenses/by/4.0/');
    out.setting = [...document.getElementById('setMusic').options].map((o) => o.value).join(' ');

    // ---- 3. How it plays: the clock is turned by hand (the game's own turns are held off with the sound switched off) ----
    __wl.sound.on = false; await wait(120);
    const S = (o = {}) => ({ on: true, level: 1, fight: false, hour: 8, place: 'town', indoors: false, menu: false, ...o }), turn = (secs, o) => { for (let t = 0; t < secs; t += 0.1) musicTick(0.1, S(o)); };
    Object.assign(music, { now: null, last: null, fighting: false, calm: 0, audition: null, wait: 5 });
    turn(4); const before = music.now; turn(2); const first = music.now, vol1 = musicLevels()[first]?.vol; turn(MUSIC.fade + 1); const vol2 = musicLevels()[first]?.vol;
    out.plays = { before, first, comingIn: vol1 > 0 && vol1 < vol2, full: vol2, level: MUSIC.level, src: /assets\/music\/morning\.ogg$/.test(musicLevels()[first]?.src || '') };
    turn(2, { level: MUSIC.quiet }); out.quiet = musicLevels()[first]?.vol; turn(2, { indoors: true, place: 'house1' }); out.indoors = musicLevels()[first]?.vol; turn(2, { menu: true }); out.paused = musicLevels()[first]?.vol; turn(2);
    // the hour moves on: the piece is left to finish
    turn(3, { hour: 23 }); out.keeps = music.now === first;
    // a fight: its own piece at once, the other going; and after it, quiet for a while
    music.lastFight = null; turn(MUSIC.fightIn + 0.5, { fight: true }); const fp = music.now; out.fight = { now: fp, loud: musicLevels()[fp]?.vol, other: musicLevels()[first]?.vol };
    turn(MUSIC.calm - 1); out.fight.stillAfter = music.now; turn(2.5); out.fight.then = music.now; out.fight.wait = Math.round(music.wait);
    turn(MUSIC.fightOut + 1); out.fight.gone = musicLevels()[fp]?.vol;
    // the next fight has the other piece
    turn(1, { fight: true }); out.fight.next = music.now; turn(MUSIC.calm + MUSIC.fightOut + 2);
    // then the next piece is not the one before, and in the pub there is none
    music.wait = 0.5; turn(1, { hour: 8 }); out.next = music.now; turn(1, { place: 'pub', indoors: true }); out.pub = music.now; out.gap = [Math.round(music.wait) >= MUSIC.gap[0] - 1, Math.round(music.wait) <= MUSIC.gap[1]];
    // off: nothing wanted, everything let go
    music.wait = 0.2; turn(1); const on = music.now; turn(1.5, { on: false }); out.off = { was: on, now: music.now, vols: Object.values(musicLevels()).every((v) => v.vol === 0) };
    // the menu's buttons: one piece by itself, and the same button stops it
    Object.assign(music, { now: null, wait: 99 }); document.getElementById('mus_evening').click(); const a1 = music.audition, sign1 = document.getElementById('mus_evening').textContent; turn(1.5, { menu: true }); const av = musicLevels().evening?.vol;
    document.getElementById('mus_evening').click(); out.audition = { on: a1, sign: sign1 === '\u25A0', vol: av, off: music.audition, signOff: document.getElementById('mus_evening').textContent === '\u25B6' };
  } catch (e) { out.error = String(e?.stack || e).slice(0, 900); }
  // ---- put everything back as it was ----
  auditionMusic(null); for (let t = 0; t < 12; t++) musicTick(0.1, { on: false, hour: 8, place: 'town' });
  Object.assign(music, { now: null, last: was.last, lastFight: was.lastFight, fighting: false, calm: 0, audition: null, wait: was.wait, played: was.played });
  __wl.sound.on = soundWas; __wl.hud.menu(menuWas);
  return out;
})()

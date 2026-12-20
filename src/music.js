// Music (D-089). Seven pieces by Kevin MacLeod (incompetech.com), licensed under Creative Commons: By Attribution 4.0,
// and one of Matt's own for the fights, made with Ludo.ai (D-090).
// That licence asks for a credit wherever the music is used, so every piece the game can play is in PIECES, and the
// menu's "Music and credits" shows the credit for each (creditLines; docs/ASSETS.md has the same rows).
//
// Which piece when is Claude's guess from the titles (Matt's choice, Dec 17: "Your guess from the titles", to be
// corrected by him once he has heard it): it is all in musicFor and PIECES, so a correction is a change there.
//
// How it plays, like the games this one is modelled on: a piece that suits the hour, then some minutes of only
// the air of the place, then another. A piece that has begun is left to finish when the hour moves on. A fight
// takes over at once with its own piece, and gives way a few seconds after the fight is over. In the pub nothing
// plays (the pub has its own music from 11:00 to 1:00, src/sound.js).
//
// Each piece is streamed by the browser (an <audio> element), never opened whole in memory: three minutes of music
// decoded into the game's own sound memory would be 60 MB, on a machine with 4 GB.

/** The pieces: title as the composer gives it, the file under assets/music/, and when it plays (for the list). */
export const PIECES = {
  morning: { title: 'Morning', file: 'morning.ogg', when: 'By day, first choice from 6:00 to 11:00' },
  southern: { title: 'Southern Gothic', file: 'southern_gothic.ogg', when: 'By day, first choice from 11:00 to 17:00' },
  evening: { title: 'Evening', file: 'evening.ogg', when: 'From 17:00 to 21:00' },
  darkling: { title: 'Darkling', file: 'darkling.ogg', when: 'At night, 21:00 to 6:00' },
  scp: { title: 'SCP-x7x', file: 'scp_x7x.ogg', when: 'At night, 21:00 to 6:00' },
  baba: { title: 'Baba Yaga', file: 'baba_yaga.ogg', when: 'At night, 21:00 to 6:00' },
  titans: { title: 'Strength of the Titans', file: 'strength_of_the_titans.ogg', when: 'While someone is fighting you (every other fight)', fight: true },
  // Matt's own, made with Ludo.ai for the fights (Dec 18): no credit is owed for it; it is listed as his.
  drums: { title: 'Deep drums: time to fight', file: 'deep_drums_time_to_fight.ogg', when: 'While someone is fighting you (first)', fight: true, by: 'ludo' },
};
export const COMPOSER = 'Kevin MacLeod (incompetech.com)';
export const LICENCE = ['Licensed under Creative Commons: By Attribution 4.0', 'https://creativecommons.org/licenses/by/4.0/'];
/** The credit for every piece: Kevin MacLeod's in the form he asks for, one line each, then the licence; then Matt's own. */
export const OWN = 'made for this game by Matt with Ludo.ai';
export const creditOf = (p) => `"${p.title}" ${p.by === 'ludo' ? OWN : COMPOSER}`;
export const creditLines = () => { const all = Object.values(PIECES); return [...all.filter((p) => p.by !== 'ludo').map(creditOf), ...LICENCE, ...all.filter((p) => p.by === 'ludo').map(creditOf)]; };

/**
 * How it plays. level: how loud a piece is beside the game's other sound at full (0 to 1); quiet: the share of that
 * with the setting on "Quiet"; indoors, paused: the share of it inside a building, and with the menu open.
 * first: seconds from the start of play to the first piece (lowest, highest); gap: seconds of no music between two
 * pieces; fade: seconds a piece takes to come in or go. In a fight: fightIn, fightOut (seconds the fight's piece
 * takes to come in and to go), calm (seconds after the last blow before it goes), after (seconds of no music then).
 */
export const MUSIC = { level: 0.3, quiet: 0.5, indoors: 0.7, paused: 0.5, first: [10, 25], gap: [70, 160], fade: 3, fightIn: 1, fightOut: 5, calm: 7, after: [30, 60], fightLevel: 1.25 };

/**
 * Which pieces suit the moment (a rule only: nothing is played here). S: { fight, hour, place }.
 * Returns { mood, from }: the pieces to choose among, the first choice first; none in the pub.
 */
export function musicFor(S) {
  if (S.fight) return { mood: 'fight', from: ['drums', 'titans'] };
  if (S.place === 'pub') return { mood: 'pub', from: [] };
  const h = ((S.hour % 24) + 24) % 24;
  if (h >= 6 && h < 11) return { mood: 'morning', from: ['morning', 'southern'] };
  if (h >= 11 && h < 17) return { mood: 'day', from: ['southern', 'morning'] };
  if (h >= 17 && h < 21) return { mood: 'evening', from: ['evening', 'southern'] };
  return { mood: 'night', from: ['darkling', 'scp', 'baba'] };
}

const rand = (a, b) => a + Math.random() * (b - a);
const BASE = import.meta.env.BASE_URL + 'assets/music/';

/** What is playing and what is wanted. now: the piece that should be heard (a key of PIECES); wait: seconds to the next. */
export const music = { now: null, mood: '', wait: rand(...MUSIC.first), last: null, lastFight: null, fighting: false, calm: 0, audition: null, played: [], blocked: false };
const els = {};            // piece -> { el, vol } once it has been wanted
function el(key) {
  if (els[key]) return els[key];
  const a = new Audio(); a.preload = 'none'; a.src = BASE + PIECES[key].file; a.volume = 0;
  return els[key] = { el: a, vol: 0, tried: 0 };
}
function begin(key, loop) {
  const e = el(key); e.el.loop = !!loop;
  try { e.el.currentTime = 0; } catch { /* not loaded yet: it starts at the beginning anyway */ }
  music.now = key; if (!loop) music.last = key;            // (the fight's piece does not count as the last one heard)
  music.played.push(key); if (music.played.length > 12) music.played.shift();
}
/** The next piece for this mood: its first choice, unless that was the last one played and there is another. */
export function pick(from, last) { return from.find((k) => k !== last) ?? from[0] ?? null; }

/**
 * Once a frame. dt: seconds by the clock. S: { on (sound on, music on, not in the benchmark), level (1, or the
 * quiet share), fight, hour, place, indoors, menu }.
 */
export function musicTick(dt, S) {
  const F = musicFor(S);
  music.mood = F.mood;
  if (!S.on) { music.now = null; music.audition = null; music.fighting = false; }
  else if (music.audition) { /* a piece being listened to from the menu plays alone until it is stopped or ends */
    const e = els[music.audition]; if (e && e.el.ended) music.audition = null;
  } else {
    if (F.mood === 'fight') music.calm = MUSIC.calm; else if (music.calm > 0) music.calm -= dt;
    const fighting = F.mood === 'fight' || (music.fighting && music.calm > 0);
    // (A fight has two pieces, Matt's drums and Strength of the Titans: one fight has one, the next the other.)
    if (fighting && !PIECES[music.now]?.fight) { const k = pick(musicFor({ fight: true }).from, music.lastFight); music.lastFight = k; begin(k, true); }
    if (!fighting && music.fighting) { music.now = null; music.wait = rand(...MUSIC.after); }
    music.fighting = fighting;
    if (!fighting) {
      if (music.now && (els[music.now]?.el.ended || !F.from.length)) { music.now = null; music.wait = rand(...MUSIC.gap); }   // it ended, or you went into the pub
      else if (!music.now && F.from.length && (music.wait -= dt) <= 0) begin(pick(F.from, music.last), false);
    }
  }
  // Each piece comes up to what is wanted of it, or goes; one that has gone is stopped.
  const heard = S.on ? (music.audition || music.now) : null;
  for (const [key, e] of Object.entries(els)) {
    const fight = !!PIECES[key].fight && !music.audition;
    const want = key === heard ? Math.min(1, MUSIC.level * (S.level ?? 1) * (fight ? MUSIC.fightLevel : 1) * (music.audition ? 1 : (S.indoors ? MUSIC.indoors : 1) * (S.menu ? MUSIC.paused : 1))) : 0;
    const secs = !S.on ? 0.4 : fight ? (want ? MUSIC.fightIn : MUSIC.fightOut) : MUSIC.fade, step = dt / Math.max(0.05, secs) * MUSIC.level * MUSIC.fightLevel;
    e.vol = want > e.vol ? Math.min(want, e.vol + step) : Math.max(want, e.vol - step);
    { const v = Math.round(Math.max(0, Math.min(1, e.vol)) * 1000) / 1000; if (e.el.volume !== v) e.el.volume = v; }      // (only when it changes, D-101)
    if (key === heard && e.el.paused && !e.el.ended) {
      // (A browser will not start sound before the first click or key: asked again once a second until it does.)
      if ((e.tried -= dt) <= 0) { e.tried = 1; const p = e.el.play(); if (p?.catch) p.then(() => { music.blocked = false; }, () => { music.blocked = true; }); }
    } else if (key !== heard && e.vol <= 0 && !e.el.paused) e.el.pause();
  }
}

/** How loud each piece that has been wanted is at this moment (0 to 1), and whether it is playing (for tests). */
export const musicLevels = () => Object.fromEntries(Object.entries(els).map(([k, e]) => [k, { vol: +e.vol.toFixed(3), playing: !e.el.paused, at: +e.el.currentTime.toFixed(2), src: e.el.src }]));

/** From the menu's list: hear one piece by itself, from its start (or stop it: the same piece again, or null). */
export function auditionMusic(key) {
  if (music.audition && els[music.audition]) els[music.audition].el.pause();
  if (!key || key === music.audition || !PIECES[key]) { music.audition = null; return null; }
  const e = el(key); e.el.loop = false; try { e.el.currentTime = 0; } catch { /* not loaded yet */ } e.tried = 0;
  if (music.now && els[music.now]) els[music.now].el.pause();
  music.now = null; music.wait = rand(...MUSIC.gap); music.audition = key;
  return key;
}

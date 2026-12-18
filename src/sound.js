// Sound, first pass (step 5a, D-075): the sounds of a fight, made in the browser with no sound files. A blow that
// lands is a short thud, a heavy one a deeper thud, a guard taking one a knock, a miss a whisper of air, a blow you
// take a duller thud, a counter a sharp knock and a thud. The plan's basic sound for every other system is still to
// come; this exists because a blow that makes no sound never feels as if it landed.
// (Written without ears: Claude cannot hear these. The levels and the character of each are Matt's to judge.)
// Recorded sounds (D-077; Matt, Dec 17: "the punch sound isn't very good"): a kind of sound that has recordings
// listed in public/assets/sounds/sounds.json plays one of them (a different one each time, at a slightly different
// pitch); a kind with none still plays the made-up sound below. The file is
// { "kind": { "gain": 1, "rate": 1, "vary": 0.07, "takes": [{ "file": "...", "spare": true, "gain": 1, "rate": 1 }] }, ...,
//   "ambience": { "day": "file", "dusk": "file", "night": "file" } }
// gain: how loud the kind is. rate: how fast it is played (so one recording can be a deeper or a lighter sound).
// vary: how far the pitch wanders each time (0.07: seven parts in a hundred either way), so one take does not sound
// like a machine. takes: the recordings; the game plays one of those that are not `spare`, a different one each
// time. A spare take is loaded too, and can be listened to and switched in from the sound test room.
// The sound test room (D-082, src/soundroom.js): every kind the game can play is in SOUND_LIST below, and Matt's
// own choices (which takes, how loud, right or not) are kept in this browser and used at once (`sound.choices`).
// Ambience (D-078): the air of the place, by the hour: one long recording at a time, looping, crossfading into the
// next as the day turns, and quieter indoors. These are streamed (two <audio> players a loop, the end of one faded
// into the start of the other), not loaded into memory like the short sounds.
let ctx = null, master = null, noise = null, out = null;       // out: where a made-up sound goes (its own volume each time)
export const sound = { on: true, volume: 0.5, recorded: [], choices: {}, log: [] };     // log: the last few sounds played (for tests)
const kinds = {}, lastPick = {};                                // kind → { gain, rate, vary, takes: [{ file, raw, data, spare, gain, rate }] }

/** Every sound the game can play, for the sound test room: what it is called there and when it is heard. */
export const SOUND_LIST = [
  { kind: 'hit', group: 'Fighting', name: 'Light punch landing', when: 'Your jab lands on someone' },
  { kind: 'heavy', group: 'Fighting', name: 'Heavy punch landing', when: 'A heavy blow, or the last blow of a combination, lands' },
  { kind: 'block', group: 'Fighting', name: 'Punch on a guard', when: 'A blow lands on a raised guard: theirs or yours' },
  { kind: 'miss', group: 'Fighting', name: 'Swing and miss', when: 'A punch meets nothing' },
  { kind: 'hurt', group: 'Fighting', name: 'A blow you take', when: 'You are hit or bitten' },
  { kind: 'counter', group: 'Fighting', name: 'Counter', when: 'You turn a blow aside at the last moment' },
  { kind: 'dodge', group: 'Fighting', name: 'Dodge', when: 'You step out of the way (Q)' },
  { kind: 'fall', group: 'Fighting', name: 'Body hitting the ground', when: 'Someone is knocked off their feet' },
  { kind: 'knock', group: 'Fighting', name: 'Fist on wood', when: 'You punch a sign, a crate or a wall' },
  { kind: 'shot', group: 'Guns', name: 'Revolver shot', when: 'You fire, or someone within 30 m of you does' },
  { kind: 'shotFar', group: 'Guns', name: 'Gunshot far off', when: 'Someone fires more than 30 m away' },
  { kind: 'whiz', group: 'Guns', name: 'A round passing you', when: 'A shot at you misses' },
  { kind: 'impact', group: 'Guns', name: 'A round hitting something', when: 'Your shot hits the ground, a wall, a sign or a loose thing' },
  { kind: 'click', group: 'Guns', name: 'Empty click', when: 'You pull the trigger on an empty gun' },
  { kind: 'reload', group: 'Guns', name: 'Reload', when: 'You load the revolver (R): it takes 2.2 seconds' },
];
export const AMBIENCE_LIST = [
  { kind: 'day', name: 'The air by day', when: '7:00 to 18:00' },
  { kind: 'dusk', name: 'Dusk and dawn', when: '5:00 to 7:00 and 18:00 to 21:00' },
  { kind: 'night', name: 'Night', when: '21:00 to 5:00' },
];

// ---- Matt's own choices, kept in this browser (not in the save: deleting a save leaves them) ----
// sound.choices = { kind: { vol: 1.2, use: { "file.ogg": false }, verdict: 'right' | 'wrong', note: '...' }, 'amb:day': { vol, verdict, note } }
const CHOICES_KEY = 'wasteland-sound-choices-v1';
function loadChoices() { try { const c = JSON.parse(localStorage.getItem(CHOICES_KEY) || '{}'); sound.choices = c && typeof c === 'object' ? c : {}; } catch { sound.choices = {}; } }
export function saveChoices() { try { localStorage.setItem(CHOICES_KEY, JSON.stringify(sound.choices)); } catch { /* a browser that keeps nothing: the choices last until the page is closed */ } }
const used = (kind, t) => sound.choices[kind]?.use?.[t.file] ?? !t.spare;
const level = (key) => { const v = sound.choices[key]?.vol; return typeof v === 'number' && v >= 0 ? v : 1; };
/** Fetch the recordings (called once, at load; a missing list or file just leaves the made-up sounds). */
export async function loadSounds(base) {
  loadChoices();
  try {
    const list = await (await fetch(`${base}sounds/sounds.json`)).json();
    for (const [kind, f] of Object.entries(list.ambience || {})) amb.loops[kind] = new Loop(`${base}sounds/${f}`);
    delete list.ambience;
    const got = {}, file = (f) => (got[f] ??= fetch(`${base}sounds/${f}`).then((r) => { if (!r.ok) throw new Error(f); return r.arrayBuffer(); }));   // one download a file, however many kinds use it
    await Promise.all(Object.entries(list).map(async ([kind, o]) => {
      const takes = (await Promise.all((o.takes || []).map(async (t) => {
        try { return { file: t.file, raw: (await file(t.file)).slice(0), data: null, spare: !!t.spare, gain: t.gain ?? 1, rate: t.rate ?? 1 }; } catch { return null; }   // a missing file is a missing take, no more
      }))).filter(Boolean);
      if (!takes.length) return;
      kinds[kind] = { gain: o.gain ?? 1, rate: o.rate ?? 1, vary: o.vary ?? 0.07, takes };
      if (takes.some((t) => !t.spare)) sound.recorded.push(kind);
    }));
  } catch { /* no recordings: the made-up sounds stay */ }
}
// ---- Ambience ----
/** level: how loud the ambience is beside the fight's sounds (which play at 1). indoors: how much of it comes
 *  through the walls. fade: seconds one pass of a loop is faded into the next. change: seconds to go from one
 *  ambience to another, or from outdoors to indoors. (Written without ears: all four are Matt's to judge.) */
export const AMBIENCE = { level: 0.6, indoors: 0.3, fade: 4, change: 5 };
const amb = { loops: {}, kind: null, indoors: false, audition: null, quick: 0 };
class Loop {
  constructor(url) {
    this.url = url; this.els = null; this.i = 0; this.gain = 0; this.retry = 0;
  }
  /** One step: `target` is how loud this loop should be now (0: silent and stopped). */
  tick(dt, target, change = AMBIENCE.change) {
    this.gain += Math.max(-dt / change, Math.min(dt / change, target - this.gain));
    if (this.gain <= 0.001 && target <= 0) { if (this.els) for (const e of this.els) if (!e.paused) e.pause(); return; }
    // (The players are made when the loop is first wanted, so a place nobody visits costs no download.)
    this.els ??= [0, 1].map(() => { const e = new Audio(this.url); e.preload = 'auto'; e.volume = 0; return e; });
    const cur = this.els[this.i], next = this.els[1 - this.i], start = (e) => { e.currentTime = 0; e.play()?.catch?.(() => {}); };
    // (Browsers refuse sound until a click or a key: it is asked for again now and then until it starts.)
    if (cur.paused && (this.retry -= dt) <= 0) { start(cur); this.retry = 0.5; }
    const d = cur.duration || 0, left = d ? d - cur.currentTime : 99;
    let k = 1;
    if (left < AMBIENCE.fade) { if (next.paused) start(next); k = Math.max(0, left / AMBIENCE.fade); }
    cur.volume = Math.min(1, this.gain * Math.sqrt(k)); next.volume = k < 1 ? Math.min(1, this.gain * Math.sqrt(1 - k)) : 0;
    if (cur.ended || left <= 0.03) { cur.pause(); this.i = 1 - this.i; }
  }
  get playing() { return !!this.els?.some((e) => !e.paused && e.currentTime > 0); }
}
/** Which ambience belongs to an hour of the day (0..24): 'day', 'dusk' (dawn too) or 'night'. (Day and dusk are
 *  two cuts of one wind recording for now, D-079: the place for distant waves when Matt has found some.) */
export function ambienceFor(hour) { return hour >= 7 && hour < 18 ? 'day' : hour >= 21 || hour < 5 ? 'night' : 'dusk'; }
/** Say what the air is like now (a kind listed in sounds.json, or null for none) and whether you are indoors. */
export function ambience(kind, indoors = false) { amb.kind = kind; amb.indoors = !!indoors; }
/** Each frame: every loop eases toward how loud it should be. */
export function ambienceTick(dt) {
  // (In the sound test room one ambience is heard as it is outdoors, whatever the hour, and changes are quick.)
  const want = amb.audition === 'none' ? null : amb.audition || amb.kind, inside = amb.audition ? false : amb.indoors;
  const loud = sound.on ? sound.volume * AMBIENCE.level * (inside ? AMBIENCE.indoors : 1) : 0;
  if (amb.quick > 0) amb.quick -= dt;
  for (const [kind, L] of Object.entries(amb.loops)) L.tick(dt, kind === want ? Math.min(1, loud * level('amb:' + kind)) : 0, amb.quick > 0 ? 0.5 : AMBIENCE.change);
}
/** The sound test room: hear one ambience now ('day', 'dusk', 'night'), none of them ('none'), or go back to the hour's own (null). */
export function auditionAmbience(kind) { amb.audition = kind === 'none' || amb.loops[kind] ? kind : null; amb.quick = 3; }
/** Tests: jump a loop's player to `t` seconds (to watch the end of a pass run into the start of the next). */
sound.ambienceSeek = (kind, t) => { const L = amb.loops[kind]; if (L?.els) L.els[L.i].currentTime = t; };
/** For tests and the curious: what is playing. */
sound.ambience = () => ({ kind: amb.kind, indoors: amb.indoors, audition: amb.audition, kinds: Object.keys(amb.loops), loops: Object.fromEntries(Object.entries(amb.loops).map(([k, L]) => [k, { gain: Math.round(L.gain * 1000) / 1000, playing: L.playing, t: L.els ? Math.round(L.els[L.i].currentTime * 10) / 10 : 0, length: L.els ? Math.round((L.els[L.i].duration || 0) * 10) / 10 : 0 }])) });

/** Recordings can only be opened once the browser has let sound start: on the first sound after a click or a key. */
function decode() {
  for (const K of Object.values(kinds)) for (const t of K.takes) if (t.raw) { const b = t.raw; t.raw = null; ctx.decodeAudioData(b).then((d) => { t.data = d; }).catch(() => {}); }
}
/** Play a recording of `kind`: one of the takes in use (never the same twice running, at a slightly different
 *  pitch each time), or exactly the take `only` as it was recorded. False if there is none to play. */
function sample(kind, vol = 1, only = null) {
  const K = kinds[kind]; if (!K) return false;
  const pool = only ? [only] : K.takes.filter((t) => t.data && used(kind, t)); if (!pool.length || !pool[0].data) return false;
  let i = Math.floor(Math.random() * pool.length); if (pool.length > 1 && pool[i].file === lastPick[kind]) i = (i + 1) % pool.length;
  const t = pool[i]; lastPick[kind] = t.file;
  const src = ctx.createBufferSource(), g = ctx.createGain(), wander = only ? 1 : 1 - K.vary + Math.random() * 2 * K.vary;
  src.buffer = t.data; src.playbackRate.value = wander * K.rate * t.rate; g.gain.value = K.gain * t.gain * level(kind) * vol;
  src.connect(g); g.connect(master); src.start();
  sound.lastFile = t.file; sound.lastGain = Math.round(g.gain.value * 1000) / 1000;
  return true;
}
/** Play the made-up sound of `kind`, at its own volume. */
function made(kind, vol = 1) {
  out = ctx.createGain(); out.gain.value = level(kind) * vol; out.connect(master);
  sound.lastFile = null; sound.lastGain = Math.round(out.gain.value * 1000) / 1000;
  KINDS[kind]();
}

function ready() {
  if (!sound.on) return false;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    decode();
    if (ctx.state === 'suspended') ctx.resume();            // browsers start it only after a click or a key
    master.gain.value = sound.volume;
    return true;
  } catch { return false; }
}
/** A falling tone: from `f0` to `f1` Hz over `dur` seconds, as loud as `gain`. */
function tone(f0, f1, dur, gain, type = 'sine', at = 0) {
  const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
}
/** A burst of noise through a filter at `freq` Hz (low: a thump; high: air). */
function burst(freq, q, dur, gain, kind = 'lowpass', at = 0) {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = kind; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random() * 0.3, dur + 0.02);
}

const KINDS = {
  hit() { tone(150, 55, 0.12, 0.7); burst(900, 0.7, 0.07, 0.5); },
  heavy() { tone(110, 38, 0.22, 0.95); burst(600, 0.7, 0.12, 0.7); burst(2400, 0.5, 0.04, 0.25, 'highpass'); },
  block() { tone(320, 160, 0.06, 0.4, 'triangle'); burst(1600, 1.2, 0.05, 0.35, 'bandpass'); },
  miss() { burst(1800, 0.8, 0.13, 0.16, 'bandpass'); },
  hurt() { tone(95, 45, 0.18, 0.85); burst(500, 0.7, 0.1, 0.5); },
  counter() { tone(520, 260, 0.05, 0.4, 'triangle'); burst(2200, 1.5, 0.04, 0.3, 'bandpass'); tone(140, 60, 0.12, 0.5, 'sine', 0.05); },
  dodge() { burst(1100, 0.6, 0.18, 0.14, 'bandpass'); },
  // The revolver (D-080), made up until Matt has picked recordings: a crack and a thump; the same from far off;
  // the hammer on an empty chamber; rounds going in.
  shot() { burst(3200, 0.4, 0.09, 1.0, 'highpass'); burst(700, 0.5, 0.2, 0.9); tone(120, 40, 0.25, 0.9); },
  shotFar() { burst(500, 0.5, 0.3, 0.35); tone(90, 40, 0.3, 0.3); },
  click() { burst(3000, 2, 0.025, 0.3, 'bandpass'); },
  reload() { for (let i = 0; i < 6; i++) burst(2400, 2, 0.03, 0.22, 'bandpass', 0.35 + i * 0.26); burst(1500, 1.5, 0.05, 0.3, 'bandpass', 2.05); },
  fall() { tone(80, 40, 0.2, 0.6); burst(400, 0.6, 0.16, 0.5); },                                // a body hitting the ground
  knock() { tone(220, 120, 0.07, 0.35, 'triangle'); burst(1300, 1, 0.06, 0.3, 'bandpass'); },      // wood: a sign, a crate
  // A round meeting the world, and one going past your head (D-082: recordings of Matt's; these are what is left
  // if they are switched off).
  impact() { burst(1800, 1.2, 0.05, 0.5, 'bandpass'); tone(200, 90, 0.08, 0.4); },
  whiz() { burst(2600, 3, 0.22, 0.35, 'bandpass'); },
};
/** Get sound ready on the first click or key, so the first blow already has its recording. */
export function warm() { ready(); }
/** Play one of the game's sounds by name, `vol` times as loud as it is close by (nothing happens if sound is off or
 *  the browser has none). A kind with recordings in use plays one; otherwise its made-up sound. */
export function play(kind, vol = 1) {
  if (!KINDS[kind] || !ready()) return;
  try { sound.last = kind; sound.lastWas = sample(kind, vol) ? 'recorded' : 'made'; if (sound.lastWas === 'made') made(kind, vol); sound.log.push(kind); sound.count = (sound.count || 0) + 1; if (sound.log.length > 24) sound.log.shift(); } catch { /* a sound is never worth an error */ }
}
/** The sound test room: play take number `which` of a kind exactly as it was recorded, the made-up sound ('made'),
 *  or whatever the game would play now ('game'). False if there was nothing to play. */
export function audition(kind, which = 'game') {
  if (!KINDS[kind] || !ready()) return false;
  try {
    sound.last = kind;
    if (which === 'game') { play(kind); return true; }
    if (which === 'made') { sound.lastWas = 'made'; made(kind); return true; }
    const t = kinds[kind]?.takes[which]; if (!t?.data) return false;
    sound.lastWas = 'recorded'; return sample(kind, 1, t);
  } catch { return false; }
}
/** For the sound test room and tests: a kind's takes, where each came from, and whether the game uses it now. */
sound.takes = (kind) => (kinds[kind]?.takes || []).map((t, i) => ({ i, file: t.file, spare: t.spare, used: used(kind, t), ready: !!t.data, seconds: t.data ? Math.round(t.data.duration * 1000) / 1000 : 0,
  from: /^ludo_/.test(t.file) ? 'Yours (Ludo)' : /^impact/.test(t.file) ? 'Kenney' : 'Recording' }));
sound.made = (kind) => !!KINDS[kind];
sound.playable = () => Object.keys(KINDS);
sound.gainOf = (kind) => kinds[kind]?.gain ?? 1;
sound.ready = () => Object.values(kinds).every((K) => K.takes.every((t) => t.data));

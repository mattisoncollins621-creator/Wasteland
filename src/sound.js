// Sound, first pass (step 5a, D-075): the sounds of a fight, made in the browser with no sound files. A blow that
// lands is a short thud, a heavy one a deeper thud, a guard taking one a knock, a miss a whisper of air, a blow you
// take a duller thud, a counter a sharp knock and a thud. The plan's basic sound for every other system is still to
// come; this exists because a blow that makes no sound never feels as if it landed.
// (Written without ears: Claude cannot hear these. The levels and the character of each are Matt's to judge.)
// Recorded sounds (D-077; Matt, Dec 17: "the punch sound isn't very good"): a kind of sound that has recordings
// listed in public/assets/sounds/sounds.json plays one of them (a different one each time, at a slightly different
// pitch); a kind with none still plays the made-up sound below. The file is
// { "kind": { "files": [...], "gain": 1, "rate": 1 }, ..., "ambience": { "day": "file", "dusk": "file", "night": "file" } }
// (rate: how fast it is played, so one recording can be a deeper or a lighter sound).
// Ambience (D-078): the air of the place, by the hour: one long recording at a time, looping, crossfading into the
// next as the day turns, and quieter indoors. These are streamed (two <audio> players a loop, the end of one faded
// into the start of the other), not loaded into memory like the short sounds.
let ctx = null, master = null, noise = null;
export const sound = { on: true, volume: 0.5, recorded: [] };
const raw = {}, samples = {}, lastPick = {};
/** Fetch the recordings (called once, at load; a missing list or file just leaves the made-up sounds). */
export async function loadSounds(base) {
  try {
    const list = await (await fetch(`${base}sounds/sounds.json`)).json();
    for (const [kind, f] of Object.entries(list.ambience || {})) amb.loops[kind] = new Loop(`${base}sounds/${f}`);
    delete list.ambience;
    const got = {}, file = (f) => (got[f] ??= fetch(`${base}sounds/${f}`).then((r) => r.arrayBuffer()));   // one download a file, however many kinds use it
    await Promise.all(Object.entries(list).map(async ([kind, o]) => {
      const bufs = await Promise.all((o.files || []).map(async (f) => (await file(f)).slice(0)));
      if (bufs.length) { raw[kind] = { bufs, gain: o.gain ?? 1, rate: o.rate ?? 1 }; sound.recorded.push(kind); }
    }));
  } catch { /* no recordings: the made-up sounds stay */ }
}
// ---- Ambience ----
/** level: how loud the ambience is beside the fight's sounds (which play at 1). indoors: how much of it comes
 *  through the walls. fade: seconds one pass of a loop is faded into the next. change: seconds to go from one
 *  ambience to another, or from outdoors to indoors. (Written without ears: all four are Matt's to judge.) */
export const AMBIENCE = { level: 0.6, indoors: 0.3, fade: 4, change: 5 };
const amb = { loops: {}, kind: null, indoors: false };
class Loop {
  constructor(url) {
    this.url = url; this.els = null; this.i = 0; this.gain = 0; this.retry = 0;
  }
  /** One step: `target` is how loud this loop should be now (0: silent and stopped). */
  tick(dt, target) {
    this.gain += Math.max(-dt / AMBIENCE.change, Math.min(dt / AMBIENCE.change, target - this.gain));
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
  const loud = sound.on ? sound.volume * AMBIENCE.level * (amb.indoors ? AMBIENCE.indoors : 1) : 0;
  for (const [kind, L] of Object.entries(amb.loops)) L.tick(dt, kind === amb.kind ? loud : 0);
}
/** Tests: jump a loop's player to `t` seconds (to watch the end of a pass run into the start of the next). */
sound.ambienceSeek = (kind, t) => { const L = amb.loops[kind]; if (L?.els) L.els[L.i].currentTime = t; };
/** For tests and the curious: what is playing. */
sound.ambience = () => ({ kind: amb.kind, indoors: amb.indoors, kinds: Object.keys(amb.loops), loops: Object.fromEntries(Object.entries(amb.loops).map(([k, L]) => [k, { gain: Math.round(L.gain * 1000) / 1000, playing: L.playing, t: L.els ? Math.round(L.els[L.i].currentTime * 10) / 10 : 0, length: L.els ? Math.round((L.els[L.i].duration || 0) * 10) / 10 : 0 }])) });

/** Recordings can only be opened once the browser has let sound start: on the first sound after a click or a key. */
function decode() {
  for (const [kind, r] of Object.entries(raw)) {
    delete raw[kind]; const S = samples[kind] = { bufs: [], gain: r.gain, rate: r.rate };
    for (const b of r.bufs) ctx.decodeAudioData(b).then((d) => S.bufs.push(d)).catch(() => {});
  }
}
function sample(kind) {
  const S = samples[kind]; if (!S?.bufs.length) return false;
  let i = Math.floor(Math.random() * S.bufs.length); if (S.bufs.length > 1 && i === lastPick[kind]) i = (i + 1) % S.bufs.length;
  lastPick[kind] = i;
  const src = ctx.createBufferSource(), g = ctx.createGain();
  src.buffer = S.bufs[i]; src.playbackRate.value = (0.93 + Math.random() * 0.14) * S.rate; g.gain.value = S.gain;
  src.connect(g); g.connect(master); src.start();
  return true;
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
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
/** A burst of noise through a filter at `freq` Hz (low: a thump; high: air). */
function burst(freq, q, dur, gain, kind = 'lowpass', at = 0) {
  const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noise; f.type = kind; f.frequency.value = freq; f.Q.value = q;
  g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random() * 0.3, dur + 0.02);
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
};
/** Get sound ready on the first click or key, so the first blow already has its recording. */
export function warm() { ready(); }
/** Play one of the fight's sounds by name (nothing happens if sound is off or the browser has none). */
export function play(kind) { if (KINDS[kind] && ready()) { try { sound.last = kind; sound.lastWas = sample(kind) ? 'recorded' : 'made'; if (sound.lastWas === 'made') KINDS[kind](); } catch { /* a sound is never worth an error */ } } }

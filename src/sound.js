// Sound, first pass (step 5a, D-075): the sounds of a fight, made in the browser with no sound files. A blow that
// lands is a short thud, a heavy one a deeper thud, a guard taking one a knock, a miss a whisper of air, a blow you
// take a duller thud, a counter a sharp knock and a thud. The plan's basic sound for every other system is still to
// come; this exists because a blow that makes no sound never feels as if it landed.
// (Written without ears: Claude cannot hear these. The levels and the character of each are Matt's to judge.)
let ctx = null, master = null, noise = null;
export const sound = { on: true, volume: 0.5 };

function ready() {
  if (!sound.on) return false;
  try {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false;
      ctx = new AC(); master = ctx.createGain(); master.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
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
  knock() { tone(220, 120, 0.07, 0.35, 'triangle'); burst(1300, 1, 0.06, 0.3, 'bandpass'); },      // wood: a sign, a crate
};
/** Play one of the fight's sounds by name (nothing happens if sound is off or the browser has none). */
export function play(kind) { if (KINDS[kind] && ready()) { try { KINDS[kind](); } catch { /* a sound is never worth an error */ } } }

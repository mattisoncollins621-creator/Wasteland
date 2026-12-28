// The tidal plant's power, for every electric light (D-058). The Story tab: "A tidal generator from the old world runs
// the lights, the workshops and everything else that still works, and nobody in town knows how to fix it." So now and
// then the lights dip and flicker for a moment, and setPlant(false) is the story's blackout ("The lights go out").
// level is 0..1; places scale their bulbs' light by it (applyPower), and the bulbs' shared glass and glow with it.
import { M } from './models/materials.js';

export const power = { level: 1, dips: true };
/** Whether the lights of the place you are in are on (1) or everybody in it has gone to bed (0): src/dark.js, D-151. */
let room = 1;
export function roomLight(on) { room = on ? 1 : 0; last = -1; }
let plantOn = true, t = 0, nextDip = 40 + Math.random() * 50, dipEnd = -1, dipStart = -1, last = -1;

/** The plant on or off (the story's blackout; off fades the lights over about a second). */
export function setPlant(on) { plantOn = on; }

/** Advance the power by dt seconds. Dips (when allowed) last half a second to a second and a half. */
export function powerTick(dt) {
  t += dt;
  let target = plantOn ? 1 : 0;
  if (plantOn && power.dips && t >= nextDip && dipEnd < 0) { dipStart = t; dipEnd = t + 0.5 + Math.random(); }
  if (dipEnd > 0) {
    if (t >= dipEnd) { dipEnd = -1; nextDip = t + 40 + Math.random() * 70; }
    else {
      const k = (t - dipStart) / (dipEnd - dipStart);
      target = 0.55 + 0.2 * Math.sin(k * 37) * Math.sin(k * 11) + 0.15 * k;   // a sag with a flicker in it, coming back
    }
  }
  const rate = plantOn ? 18 : 3;                    // flickers are quick; a blackout fades
  power.level += (target - power.level) * Math.min(1, dt * rate);
  if (Math.abs(power.level - target) < 0.002) power.level = target;
}

/** Set a place's bulbs (area.lamps: { light, base }) and the shared bulb glass and glow to the power level. */
export function applyPower(area) {
  const L = power.level * (area?.env.daylight ? 1 : room);
  if (L === last && area?._powerApplied === L) return;
  last = L;
  for (const l of area?.lamps || []) if (!l.lent) l.light.intensity = l.broken ? 0 : l.base * L;      // (lent: it is the light in your hand just now, src/dark.js)
  if (area) area._powerApplied = L;
  M.bulbGlass().color.setRGB(1 * (0.18 + 0.82 * L), 0.945 * (0.16 + 0.84 * L), 0.82 * (0.14 + 0.86 * L));
  M.bulbHalo().opacity = 0.6 * L;
}

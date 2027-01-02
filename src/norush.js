// "No Rush!" (phase 4, build 9, D-161): while you aim, everything slows down, for as long as you can hold your breath. Your own eyes are not slowed with it (`player.lookRate`), so you
// can put the sights where you want them. The breath goes by the clock on the wall, not by the slowed one; when it is gone time runs on, and you need some of it back before the next.
import { PERK } from './perks.js';

/** player; free(): whether anything of it can go on just now; sound(kind, vol); shade(k): the edges of the screen, 0 to 1. */
export function makeNoRush({ player, free = () => true, sound = () => {}, shade = () => {} }) {
  let k = 0, spent = false, on = false, shown = -1;
  const api = {
    /** How fast time goes: 1, or less. */
    get slow() { return 1 - (1 - PERK.norush.slow) * k; }, get on() { return on; },
    /** secs: real ones. */
    tick(secs) {
      const S = player.sheet, P = PERK.norush, most = S.maxStamina; if (spent && S.stamina > most * P.again) spent = false;
      const want = free() && S.perk('norush') && player.armed && player.gun.aiming && !(player.gun.reloading > 0) && !spent && S.stamina > 0;
      if (want && !on) sound('timeSlow', 0.8); on = want;
      if (on) { S.spend(P.breath * secs); if (S.stamina <= 0) { spent = true; on = false; } }
      k += ((on ? 1 : 0) - k) * Math.min(1, secs * P.ease); if (k < 0.004) k = 0; player.lookRate = 1 / api.slow; const s = Math.round(k * 20) / 20; if (s !== shown) shade(shown = s);
    },
    clear() { k = 0; on = spent = false; player.lookRate = 1; if (shown) shade(shown = 0); },
  };
  return api;
}

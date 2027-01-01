// What being tired or drunk does to your eyes (phase 4, build 8, D-159): your eyelids, the dark that comes in from the edges when you have been up too long, and a soft blur that comes and
// goes with the drink. The lids and the dark are two or three plain pieces of the page laid over the picture, and the blur is the browser's own, on the canvas: the game draws nothing more for them.

/**
 * dark    how dark the edges get, just tired and about to drop; lids: how far your lids hang, drunk and worn out
 * blink   seconds between heavy blinks [worn out, about to nod off], each give or take a third; slow: seconds of one
 * blur    points of blur at the most of it (only with the sway at its full), and how fast it comes and goes
 * shut    seconds your eyes take to close as your legs go, and to open again as you come round
 */
export const EYES = { dark: [0.25, 0.85], lids: [0.1, 0.07], blink: [11, 4.5], slow: 1.15, blur: [2.4, 0.55], shut: [2.3, 2.8] };
const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };

/** canvas; player; condition; sway(): 0, 0.5 or 1, from Settings */
export function makeEyes({ canvas, player, condition, sway = () => 1 }) {
  const box = document.createElement('div'); box.id = 'eyelids'; box.setAttribute('aria-hidden', 'true'); box.innerHTML = '<i class="tired"></i><i class="lid top"></i><i class="lid low"></i>'; document.getElementById('vignette').after(box);
  const [dark, top, low] = box.children; let blink = 6, b = -1, shut = 0, wake = -1, t = 0, was = '', darkWas = -1, lidWas = -1;
  const api = {
    EYES, get shut() { return shut; }, get blur() { return was; },
    /** Your eyes are shut now, and open slowly, in two goes. */
    wake() { wake = 0; shut = 1; }, close() { shut = 1; wake = -1; },
    clear() { shut = 0; wake = -1; b = -1; },
    tick(dt) {
      t += dt; const T = player.tipsy, far = T?.k || 0, tired = condition.tired || 0, S = condition.S(), C = condition.COND.up, worn = S.up >= C.worn;
      // Heavy blinks, oftener the longer you have been up; the last of them take your head down with them.
      if (worn && !player.slump && b < 0 && wake < 0 && (blink -= dt) <= 0) { b = 0; const soon = S.up >= C.soon; blink = EYES.blink[soon ? 1 : 0] * (0.7 + Math.random() * 0.6); if (soon) player.kick.vp -= 1.1; }
      if (b >= 0 && (b += dt / (EYES.slow * (S.up >= C.soon ? 1.5 : 1))) >= 1) b = -1;
      if (player.slump) shut = ease(player.slump.t / EYES.shut[0]); else if (wake >= 0) { wake += dt / EYES.shut[1]; const u = wake; shut = u < 0.3 ? 1 - 0.45 * ease(u / 0.3) : u < 0.48 ? 0.55 + 0.35 * ease((u - 0.3) / 0.18) : 0.9 * (1 - ease((u - 0.48) / 0.52)); if (wake >= 1) { wake = -1; shut = 0; } } else if (!player.gone) shut = 0;
      const lid = Math.max(shut, b >= 0 ? 0.92 * Math.sin(Math.PI * b) ** 0.8 : 0, condition.yawning > 0 ? 0.3 * Math.sin(Math.PI * Math.min(1, condition.yawning / 2.4)) : 0, far * EYES.lids[0] * sway() + (worn ? EYES.lids[1] * (0.6 + 0.4 * Math.sin(t * 0.9)) : 0));
      if (Math.abs(lid - lidWas) > 0.002 || (lid === 0 && lidWas !== 0)) { lidWas = lid; top.style.transform = `translateY(${(-118 + 118 * lid).toFixed(2)}%)`; low.style.transform = `translateY(${(118 - 118 * lid).toFixed(2)}%)`; top.style.visibility = low.style.visibility = lid > 0.001 ? 'visible' : 'hidden'; }
      const d = tired <= 0 ? 0 : EYES.dark[0] + (EYES.dark[1] - EYES.dark[0]) * tired; if (Math.abs(d - darkWas) > 0.01) { darkWas = d; dark.style.opacity = d.toFixed(2); }
      const k = sway() >= 1 && far > 0.3 ? (far - 0.3) / 0.7 : 0, px = k > 0 ? EYES.blur[0] * k * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * EYES.blur[1] * 2) * Math.sin(t * 0.7 + 1))) : 0, f = px > 0.15 ? `blur(${px.toFixed(1)}px)` : ''; if (f !== was) { was = f; canvas.style.filter = f; }
    },
  };
  api.tick(0); return api;
}

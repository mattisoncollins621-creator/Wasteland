// How much noise you make, and what hides you (phase 4, build 5, D-151). What is underfoot, how fast you go and what else there is to hear decide how far your
// steps carry: boards and stones tell on you, earth and grass do not; a full pub or the waves cover you. One board on the pier is loose, and one upstairs in the
// Pruitt house. Tall grass (src/grass.js) and the bushes hide you, crouched.
import { clock } from './clock.js';
import { PLAYER } from './config.js';
import { SNEAK } from './player.js';
import { wornIs } from './items.js';
import { PERK } from './perks.js';

/**
 * under: how far a step carries on each kind of ground, against stone; grass: in tall grass; slow: creeping as slowly as you can, a step carries this share of what it does at your full creep
 * pub: share left of any noise of yours in a full pub, and how many awake make it full; door: outside its door while it is, and metres; shore: at the water's edge, and metres back from it that the waves cover you
 * board: metres a loose board is heard, and seconds before the same one can again; hides: how much nearer you must be to be seen (a share) crouched in tall grass, and against a bush (within `by` metres of its leaves)
 */
export const HUSH = { under: { stone: 1, wood: 1.25, gravel: 1.5, dirt: 0.7 }, grass: 0.6, slow: 0.4, pub: [0.45, 4], door: [0.6, 9], shore: [0.55, 13], board: [8, 0.8], hides: { grass: 0.38, bush: 0.6, by: 0.75 }, open: [11, 22.6] };

/** player; area(); underfoot(): what you stand on; playSound; soundAt */
export function makeHush({ player, area, underfoot, playSound, soundAt }) {
  let on = null, rested = 0, rustle = 0;
  const blend = (least, far, d) => (d >= far ? 1 : least + (1 - least) * Math.max(0, d) / far);
  /** Whether a foot at (x, z) is on a loose board (half its size, hx by hz), or within `by` metres of its edge. */
  const over = (b, x, z, by) => Math.abs(x - b.x) < b.hx + by && Math.abs(z - b.z) < b.hz + by;
  const api = {
    HUSH,
    /** The share of a noise at `p` that is left to be heard over everything else there is. */
    covered(p = player.pos) {
      const A = area(); if (!A) return 1; let k = 1;
      if (A.id === 'pub') k = Math.min(k, 1 - (1 - HUSH.pub[0]) * Math.min(1, A.npcs.filter((n) => n.senses && !n.asleep).length / HUSH.pub[1]));
      const S = A.sounds; if (A.id === 'town' && S) {
        if (S.pubDoor && clock.hour >= HUSH.open[0] && clock.hour < HUSH.open[1]) k = Math.min(k, blend(HUSH.door[0], HUSH.door[1], Math.hypot(p.x - S.pubDoor[0], p.z - S.pubDoor[1])));
        if (S.shore != null) k = Math.min(k, blend(HUSH.shore[0], HUSH.shore[1], S.shore - p.z));
      }
      return k;
    },
    /** How deep you are in tall grass: 0 not at all. */
    grass: () => area()?.tall?.inside(player.pos.x, player.pos.z) || 0,
    /** What a step of yours carries now, against one on stone with nothing else to hear. */
    tread() {
      const g = api.grass() > 0.08, full = PLAYER.walk * SNEAK.pace, k = player.crouched ? HUSH.slow + (1 - HUSH.slow) * Math.min(1, (player.speed || 0) / full) : 1;
      if (g && rustle <= 0 && player.speed > 0.25) { rustle = player.crouched ? 1.05 : 0.6; playSound('grass', player.crouched ? 0.4 : player.running ? 1 : 0.7); }
      // (Quiet Hours, and the Courtesy Shuttle: src/perks.js.)
      const S = player.sheet, soft = (player.crouched && S?.perk('quiet') ? PERK.quiet : 1) * (player.dragging && S?.perk('shuttle') ? PERK.shuttle.noise : 1);
      return soft * (HUSH.under[underfoot()] || 1) * (g ? HUSH.grass : 1) * k * api.covered() * wornIs(player.sheet?.gear, 'noise');      // (and what you have on: D-152)
    },
    /** What there is to hide in or behind, as places to look into: [{ x, z }]. */
    hides: () => [...(area()?.tall?.patches || []), ...(area()?.bushes || [])],
    tick(dt) {
      rustle -= dt; rested -= dt; const A = area(), f = player.feet(), C = A.creaks || [];
      const at = player.gone || player.swimming || player.ladder ? null : C.find((b) => over(b, f[0], f[2], on === b ? 0.26 : 0.12) && Math.abs(b.y - f[1]) < 0.35);
      if (at && at !== on && rested <= 0) { rested = HUSH.board[1]; api.creaked = (api.creaked || 0) + 1; playSound('board', player.crouched ? 0.8 : 1); at.dip = 1; A.noise(player.pos, HUSH.board[0] * api.covered(), player, 'creak'); } on = at || null;
      for (const b of C) if (b.mesh) { const want = b === on ? 1 : 0; b.dip = (b.dip || 0) + (want - (b.dip || 0)) * Math.min(1, dt * 14); b.mesh.rotation[b.hx > b.hz ? 'x' : 'z'] = b.tilt * (1 - b.dip); b.mesh.position.y = b.y + b.up * (1 - b.dip); }
      // (Somebody else's foot on it is heard too, and nobody minds that.)
      for (const b of C) for (const n of A.npcs) if (n.state === 'walk') { const q = n.obj.position, near = over(b, q.x, q.z, 0.05) && Math.abs(b.y - q.y) < 0.35; if (near && b.by !== n) { b.by = n; soundAt('board', q, 0.6, 14); } else if (!near && b.by === n) b.by = null; }
      A.tall?.update((performance.now() / 1000) % 3600, { x: player.pos.x, y: f[1], z: player.pos.z });
    },
  };
  Object.defineProperty(player, 'cover', { configurable: true, get() { if (!player.crouched) return 1; const A = area(), H = HUSH.hides; if (api.grass() > 0.12) return player.sheet?.perk('grass') ? 0 : H.grass; const p = player.pos; return (A?.bushes || []).some((b) => Math.hypot(b.x - p.x, b.z - p.z) < b.r + H.by) ? H.bush : 1; } });
  player.tread = () => api.tread(); player.trodOn = PERK.grass;
  return api;
}

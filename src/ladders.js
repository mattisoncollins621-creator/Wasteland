// What a ladder is (phase 2, build 3, D-110; on its own here since phase 4's build 2, D-125, when townsfolk began to
// climb them too): { x, z, top, out: [x, z], h } is where it meets the edge, the height of that edge, where you stand
// at the top, and its length. `ladderInfo` works out the rest once. You climb one with src/player.js, anybody else
// with src/swim.js: the rungs are the same for both.

/** How your own climb goes: every number is said in src/player.js, above `SWIM`. rung, first: metres between rungs, and
 *  from the top to the first; rail, out: metres the rails are to each side of the middle, and the rungs out from the wall. */
export const CLIMB = { off: 0.38, stand: 1.0, speed: 0.9, fast: 1.3, near: 1.15, grab: 0.9, on: 0.5, down: 1.15, over: 1.05, look: 1.25, pulse: 0.5, cool: 0.7, rung: 0.3, first: 0.15, rail: 0.24, out: 0.12 };

/** What is worked out once for a ladder: the way out from its wall (nx, nz), the way you face on it, its lowest rung. */
export function ladderInfo(L) {
  if (L.info) return L.info;
  const dx = L.x - L.out[0], dz = L.z - L.out[1], d = Math.hypot(dx, dz) || 1, h = L.h || 2.6;
  const nx = dx / d, nz = dz / d, n = Math.floor((h - CLIMB.first - 0.001) / CLIMB.rung);
  return L.info = { nx, nz, face: Math.atan2(nx, nz), low: L.top - CLIMB.first - n * CLIMB.rung, rungs: n + 1 };
}
/** Whoever of the townsfolk is on this ladder now, from taking hold of it to standing at the top: one at a time, whoever is on it first (Matt, Dec 27: "people can climb right through me"). */
export const onLadder = (area, L) => area?.npcs.find((n) => !n.gone && n.swim?.exit?.L === L && (n.swim.phase === 'mount' || n.swim.phase === 'climb' || n.swim.phase === 'over')) || null;

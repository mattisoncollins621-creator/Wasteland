// Seeing and hearing, the same for everyone (phase 1 step 5b, D-080): a townsperson, a creature and the gunman at
// the edge of town notice the player by these rules, and the player's eye mark (src/hud.js) reads them back.
//   watcher: anything with fightPos(out), facing (radians, the way three.js turns: facing +z at 0), and sheet
//   target:  anything with fightPos(out); the player also has crouched, speed and lit
// Seeing: inside the watcher's view (or right beside them), near enough for the light and for how the target
// moves, and with nothing solid in between (area.lineOfSight). Hearing: a noise carries a set distance, half as
// far through a wall. Noticing takes time: each watcher's `aware` of the player rises while they see them, faster
// the nearer and plainer they are, and falls away when they don't.
import * as THREE from 'three';
import { PERK } from './perks.js';

/**
 * view: half the angle a person sees, each side of where they face. beside: metres within which they notice you
 * whichever way they face; back: creeping that near, how far round from the way they face you go unseen. far: metres at which someone standing in the open is seen, by day; night and indoors
 * are shares of it. crouch, still, run: how much nearer or further you are seen sneaking, standing still, running.
 * notice: seconds to be fully noticed at point-blank in plain view (longer further off). sneakSlow: how much longer
 * that takes someone creeping with a Sneak of 100 (1.5: two and a half times as long; step 8, D-096). forget: seconds for a
 * watcher who has lost you to forget you. sneakSkill: how much a Sneak of 100 shortens the distance you are seen at.
 * noise: metres each sound carries. heard: how aware a noise alone makes someone (they look, they are not sure).
 */
export const SENSES = {
  view: 1.05, beside: 1.5, back: 1.75, far: 32, night: 0.4, dusk: 0.7, indoors: 0.8,
  crouch: 0.45, still: 0.85, run: 1.2, notice: 0.7, sneakSlow: 1.5, forget: 5, sneakSkill: 0.35,
  noise: { sneak: 1.2, step: 4, run: 9, blow: 11, shot: 70, shout: 18, bump: 7 }, heard: 0.5,
};
/** How much of the day's seeing distance there is now (set by the game a few times a second). */
export const light = { now: 1 };
/** The share of full seeing distance at an hour of the day, outdoors (0..24). */
export function lightAtHour(hour) { return hour >= 7 && hour < 18 ? 1 : hour >= 21 || hour < 5 ? SENSES.night : SENSES.dusk; }

const _a = new THREE.Vector3(), _b = new THREE.Vector3();
/** How far off `target` can be seen right now, in metres (by the light, how it moves, and its Sneak). */
export function seenFrom(target) {
  // (By the light on them, where that is known, which it is for you: src/dark.js. `cover`: how much grass or a bush hides of them, crouched in it.)
  let r = SENSES.far * (target.lit ?? light.now) * (target.crouched ? target.cover ?? 1 : 1);
  if (target.crouched) r *= SENSES.crouch * (1 - SENSES.sneakSkill * (target.sheet?.skills.sneak ?? 0) / 100);
  if (target.running) r *= SENSES.run; else if ((target.speed ?? 1) < 0.2) r *= SENSES.still;
  return r;
}
/**
 * How plainly `watcher` sees `target` now: 0 (not at all) up to 1 (right in front of them). `area` gives the
 * line of sight.
 */
export function sees(watcher, target, area) {
  if (watcher.blind) return 0;                 // (hears, and does not see: whoever has no eyes for you is made with `blind`, D-151)
  const w = watcher.fightPos(_a), t = target.fightPos(_b);
  const dx = t.x - w.x, dz = t.z - w.z, d = Math.hypot(dx, dz);
  if (Math.abs(t.y - w.y) > 4) return 0;
  // (Somebody who has the way of tall grass is not seen in it at all, until they are walked into: `cover` 0, D-161.)
  if (target.crouched && target.cover === 0) return d < target.trodOn ? 1 : 0;
  const range = seenFrom(target);
  if (d > range) return 0;
  if (d > SENSES.beside) {
    const want = Math.atan2(dx, dz), off = Math.abs(Math.atan2(Math.sin(want - watcher.facing), Math.cos(want - watcher.facing)));
    if (off > SENSES.view) return 0;
  } else if (target.crouched) {
    // (Right beside them you are noticed whichever way they face, unless you are creeping, and at their back: then it is only what they hear. D-152.)
    const want = Math.atan2(dx, dz); if (Math.abs(Math.atan2(Math.sin(want - watcher.facing), Math.cos(want - watcher.facing))) > SENSES.back) return 0;
  }
  const up = (watcher.fightTall ?? 0.5) * 0.7, eye = [w.x, w.y + up, w.z], y = t.y + (target.crouched ? 0 : 0.55);
  if (area.lineOfSight(eye, [t.x, y, t.z])) return Math.max(0.12, 1 - d / range);
  // (Leaning out round a corner: your head and a shoulder are there to be seen, and not much else of you.)
  const L = target.leanAt; if (L && d < range * 0.7 && area.lineOfSight(eye, [t.x + L.x, y, t.z + L.z])) return Math.max(0.08, (1 - d / range) * 0.5);
  return 0;
}
/** One step of a watcher's noticing: `seen` from sees(), over `dt` seconds. Returns the new awareness (0..1). */
export function notice(aware, seen, dt, target = null) {
  // (The higher their Sneak, the longer someone creeping takes to go from being noticed to being seen: Matt, Dec 19.)
  const slow = target?.crouched ? 1 + SENSES.sneakSlow * (target.sheet?.skills.sneak ?? 0) / 100 : 1;
  return seen > 0 ? Math.min(1, aware + dt * seen / (SENSES.notice * slow)) : Math.max(0, aware - dt / (SENSES.forget * (target?.sheet?.perk?.('outofsight') ? PERK.outofsight.secs : 1)));
}
/** Whether a noise of `loud` metres made at `from` reaches `listener` (half as far with a wall between). */
export function hears(listener, from, loud, area) {
  const w = listener.fightPos(_a), d = Math.hypot(from.x - w.x, from.z - w.z);
  if (d > loud || Math.abs(from.y - w.y) > 5) return false;
  return d <= loud * 0.5 || area.lineOfSight([w.x, w.y + 0.4, w.z], [from.x, from.y, from.z]);
}

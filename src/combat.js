// Fighting, the same for everyone (phase 1 step 3, D-070). The player, a townsperson and a creature each have a
// character sheet (src/character.js) and each is a "fighter": something with
//   sheet                 its Character
//   fightPos(out)         the middle of its body in the world
//   fightRadius           how wide it is to hit (metres)
//   onStruck(result, by)  told when a blow lands on it or misses it, and who threw it
// A blow is one sum, `strike`, whoever throws it and whoever takes it: the chance it lands is the attacker's Melee
// against the target's Agility; how hard is the attack's own damage, the attacker's Strength and Melee, and their
// hurt arms; the target's armour takes its share (Character.hurt); and it may land on a limb. This is the first
// pass ("simple fighting", Matt, Dec 17). Swings with weapons, aiming and blocking are step 5.
import * as THREE from 'three';
import { LIMBS } from './character.js';

/** The ways to hit. reach: metres from the attacker's own surface to the target's surface. damage: lowest to highest
 *  before Strength and skill. windup: seconds from starting the move to the blow landing. cooldown: seconds from
 *  one blow's start to the next. */
export const ATTACKS = {
  punch: { name: 'punch', reach: 0.8, damage: [5, 9], windup: 0.15, cooldown: 0.55 },
  bite: { name: 'bite', reach: 0.75, damage: [8, 13], windup: 0.32, cooldown: 1.7 },
};
/** fleeBelow: a share of full health under which a fighter gives up and runs. limbChance: how often a blow that
 *  lands is on an arm or a leg. */
export const FIGHT = { fleeBelow: 0.35, limbChance: 0.45, hitBase: 0.75 };

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

/** The chance (0..1) that `attacker`'s blow lands on `target`. */
export function hitChance(attacker, target) {
  const A = attacker.sheet ?? attacker, T = target.sheet ?? target;
  const dodge = T.alive ? (T.attributes.agility - 5) * 0.03 * [1, 0.6, 0.2][T.hurtLegs] : 0;
  return clamp(FIGHT.hitBase + (A.skills.melee - 15) / 120 - dodge, 0.3, 0.97);
}

/** How much harder or softer than the attack's own damage this attacker hits (1 is as written). */
export function hitPower(attacker) {
  const A = attacker.sheet ?? attacker;
  return (0.7 + A.attributes.strength * 0.06) * (0.85 + A.skills.melee / 200) * [1, 0.8, 0.6][A.hurtArms];
}

/**
 * One blow. Returns { hit, damage, limb, down, attack }: damage is what was taken after armour; limb is the arm or
 * leg it landed on (or null: the body); down is true when it took the target's last health. Using Melee trains it.
 * rnd: a random number source (tests pass their own).
 */
export function strike(attacker, target, attack, rnd = Math.random) {
  const A = attacker.sheet ?? attacker, T = target.sheet ?? target;
  const out = { hit: false, damage: 0, limb: null, down: false, attack: attack.name };
  if (!A.alive || !T.alive) return out;
  const chance = hitChance(attacker, target);
  A.use('melee', 1);
  if (rnd() > chance) return out;
  const [lo, hi] = attack.damage;
  out.hit = true;
  out.limb = rnd() < FIGHT.limbChance ? LIMBS[Math.floor(rnd() * LIMBS.length) % LIMBS.length] : null;
  out.damage = T.hurt((lo + (hi - lo) * rnd()) * hitPower(attacker), out.limb);
  out.down = !T.alive;
  return out;
}

const _p = new THREE.Vector3(), _d = new THREE.Vector3(), _a = new THREE.Vector3();

/** True when `a`'s body is within `reach` of `b`'s surface (flat distance; fights are on the ground). */
export function inReach(a, b, reach) {
  const pa = a.fightPos(_a), pb = b.fightPos(_d);
  return Math.hypot(pa.x - pb.x, pa.z - pb.z) <= reach + (a.fightRadius ?? 0.35) + (b.fightRadius ?? 0.35) && Math.abs(pa.y - pb.y) < 1.6;
}

/**
 * Who a blow that `attacker` aims from `from` along `dir` (a unit vector: the player's line of sight) would land
 * on: the nearest living fighter in `fighters` that is within `reach` (the same test as for everyone, inReach) and
 * that the line passes through.
 */
export function targetAlong(fighters, attacker, from, dir, reach) {
  let best = null, bestAt = Infinity;
  for (const f of fighters) {
    if (f === attacker || !f.sheet?.alive || f.untouchable || !inReach(attacker, f, reach)) continue;
    f.fightPos(_p);
    _d.subVectors(_p, from);
    const along = _d.dot(dir), r = f.fightRadius ?? 0.35;
    if (along < 0) continue;
    // how far the line passes from the body's middle (people are tall: allow more up and down than sideways)
    const ox = _d.x - dir.x * along, oy = _d.y - dir.y * along, oz = _d.z - dir.z * along, tall = f.fightTall ?? r;
    if (Math.hypot(ox, oz) > r + 0.1 || Math.abs(oy) > tall + 0.1) continue;
    if (along < bestAt) { best = f; bestAt = along; }
  }
  return best;
}

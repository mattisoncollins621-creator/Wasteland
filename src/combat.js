// Fighting, the same for everyone (phase 1 step 3, D-070; the melee moves of step 5a, D-075). The player, a
// townsperson and a creature each have a character sheet (src/character.js) and each is a "fighter": something with
//   sheet                 its Character
//   fightPos(out)         the middle of its body in the world
//   fightRadius           how wide it is to hit (metres)
//   onStruck(result, by)  told when a blow lands on it, is stopped by its guard, or misses, and who threw it
//   defence(by, attack)   (optional) what it is doing about a blow arriving now: 'dodge', 'parry', 'block' or null
//   open                  (optional) true while it reels from a parried blow: the next blow lands, and harder
//   onParried(by)         (optional) told when its own blow was turned aside
// A blow is one sum, `strike`, whoever throws it and whoever takes it: a dodge makes it miss and a parry turns it
// aside; otherwise the chance it lands is the attacker's Melee against the target's Agility; how hard is the
// attack's own damage, the attacker's Strength and Melee, and their hurt arms; a raised guard takes most of it; the
// target's armour takes its share (Character.hurt); and it may land on a limb.
// What makes a blow LOOK as if it lands is each fighter's own business (the player's arms in src/body.js, a
// townsperson's clips and step-in in src/npc.js, a creature's lunge in src/creature.js), by one rule: the blow is
// thrown facing the target, the fist or teeth are on the target's body at the moment `strike` is called, and the
// target's reaction starts that same moment.
import * as THREE from 'three';
import { LIMBS } from './character.js';

/**
 * The ways to hit.
 *   reach    metres from the attacker's surface to the target's surface at which the blow can be thrown: the gap a
 *            fist covers (`touch`) plus the step-in (`lunge`)
 *   damage   lowest to highest before Strength and skill
 *   windup   seconds from starting the move to the blow landing
 *   cooldown seconds from one blow's start to the next
 *   stagger  seconds the one who is hit can do nothing; push: metres they are knocked back
 *   heavy    slower, harder, knocks a guard aside (a blocked heavy blow still hurts and still pushes)
 *   floors   landing clean (not on a guard), it knocks a person off their feet
 */
export const ATTACKS = {
  light: { name: 'punch', reach: 0.55, lunge: 0.33, damage: [5, 9], windup: 0.13, cooldown: 0.36, stagger: 0.34, push: 0.4 },
  heavy: { name: 'heavy punch', heavy: true, reach: 0.82, lunge: 0.6, damage: [12, 19], windup: 0.25, cooldown: 0.85, stagger: 0.75, push: 1.2, floors: true },
  bite: { name: 'bite', reach: 0.9, lunge: 0.75, damage: [8, 13], windup: 0.32, cooldown: 1.7, stagger: 0.3, push: 0.2 },
  shove: { name: 'shove', reach: 0.5, lunge: 0.15, damage: [0, 0], windup: 0.12, cooldown: 0.6, stagger: 0.5, push: 0.9, harmless: true },
  thrown: { name: 'thrown thing', reach: 0, lunge: 0, damage: [1, 3], windup: 0, cooldown: 0, stagger: 0.3, push: 0.25, certain: true },
};
ATTACKS.punch = ATTACKS.light;                      // the plain punch of D-070 is the light attack
/** touch: the gap between two bodies' surfaces (by the rule's widths) when a fist at full stretch is on the other's
 *  chest: two people 0.92 m apart, middle to middle. Everything that makes a blow look right aims for this. */
export const TOUCH = 0.22;
/** fleeBelow: a share of full health under which a fighter gives up and runs. limbChance: how often a blow that
 *  lands is on an arm or a leg. block: the share of a blow a raised guard lets through (light, heavy).
 *  parry: seconds after raising your guard in which a blow that arrives is turned aside (the counter).
 *  open: seconds the one whose blow was turned reels, and how much harder they are hit meanwhile.
 *  guardArc: a guard only stops what comes from in front (radians each side). dodge: seconds a dodge cannot be hit. */
export const FIGHT = { fleeBelow: 0.35, limbChance: 0.45, hitBase: 0.75, block: [0.2, 0.5], parry: 0.24, open: 1.1, openPower: 1.5, guardArc: 1.25, dodge: 0.3 };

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
 * One blow. Returns { hit, damage, limb, down, attack, dodged, parried, blocked }: damage is what was taken after
 * the guard and armour; limb is the arm or leg it landed on (or null: the body); down is true when it took the
 * target's last health. Using Melee trains it. rnd: a random number source (tests pass their own).
 */
export function strike(attacker, target, attack, rnd = Math.random) {
  const A = attacker.sheet ?? attacker, T = target.sheet ?? target;
  const out = { hit: false, damage: 0, limb: null, down: false, attack: attack.name, heavy: !!attack.heavy, dodged: false, parried: false, blocked: false, stagger: 0, push: 0, floored: false };
  if (!A.alive || !T.alive) return out;
  const how = target.defence?.(attacker, attack) || null, open = !!target.open;
  if (!attack.certain) A.use('melee', 1);
  if (how === 'dodge') { out.dodged = true; return out; }
  if (how === 'parry') { out.parried = true; attacker.onParried?.(target); return out; }
  if (!attack.certain && !open && rnd() > hitChance(attacker, target)) return out;
  const [lo, hi] = attack.damage;
  out.hit = true;
  out.blocked = how === 'block';
  // (A guard is two forearms: what gets through it lands on an arm more often than not.)
  out.limb = out.blocked ? (rnd() < 0.6 ? (rnd() < 0.5 ? 'leftArm' : 'rightArm') : null) : rnd() < FIGHT.limbChance ? LIMBS[Math.floor(rnd() * LIMBS.length) % LIMBS.length] : null;
  let power = (lo + (hi - lo) * rnd()) * (attack.certain ? 1 : hitPower(attacker)) * (open ? FIGHT.openPower : 1);
  if (out.blocked) power *= FIGHT.block[attack.heavy ? 1 : 0];
  out.damage = attack.harmless ? 0 : T.hurt(power, out.limb);
  out.down = !T.alive;
  out.stagger = out.blocked ? (attack.heavy ? attack.stagger * 0.5 : 0) : attack.stagger;
  out.push = out.blocked ? attack.push * (attack.heavy ? 0.6 : 0.25) : attack.push;
  out.floored = !!attack.floors && !out.blocked && !out.down;
  return out;
}

/** True when a blow from `by` comes at `target` from in front of where it faces (`yaw`, the way three.js turns:
 *  facing +z at 0), so its guard can stop it. */
export function inFront(target, yaw, by) {
  const t = target.fightPos(_a), b = by.fightPos(_d);
  const want = Math.atan2(b.x - t.x, b.z - t.z), d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw));
  return Math.abs(d) < FIGHT.guardArc;
}

/** The gap between two fighters' surfaces, by the rule's widths (metres, along the ground). */
export function gap(a, b) {
  const pa = a.fightPos(_a), pb = b.fightPos(_d);
  return Math.hypot(pa.x - pb.x, pa.z - pb.z) - (a.fightRadius ?? 0.35) - (b.fightRadius ?? 0.35);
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

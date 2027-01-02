// First-person player on Rapier's built-in character controller (walking, stairs, slopes, pushing loose objects).
import * as THREE from 'three';
import { kindOf, item, inWords, kindOfKey, marksOf } from './items.js';
import { PAST_BODIES } from './ragdoll.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { PLAYER } from './config.js';
import { sitForward, sitBottom } from './assets.js';
import { HAND_WEAPONS, armOf, bothHands } from './arms.js';
import { usedKey, keenOf, stateOf } from './wear.js';
import { GUN_KINDS, HELD, isGun } from './guns.js';
import { LOOSE_WEAPONS } from './bar.js';
import { blowOf, beat, quick, ATTACKS, FIGHT, PARRY, SIDES, COMBO, STAMINA, GUNS, WEAPONS, finish, strike, shoot, tire, comboFor, targetAlong, inReach, inFront } from './combat.js';
import { SENSES } from './senses.js';
import { CLIMB, ladderInfo, onLadder } from './ladders.js';
import { CHEST } from './chests.js';
import { WASH } from './washing.js';
import { PICK } from './locks.js';
import { PERK } from './perks.js';
import { BIND } from './bindup.js';

/** Standing still (D-101): the solid world is asked one frame in `ask`; settled means the last answer moved you by
 *  less than `moved` metres each way. */
export const STILL = { ask: 6, moved: 1e-4, none: Object.freeze({ x: 0, y: 0, z: 0 }) };
const _dir = new THREE.Vector3(), _q = new THREE.Quaternion(), _up = new THREE.Vector3(0, 1, 0), _c = new THREE.Vector3();
const _hp = new THREE.Vector3(), _hq = new THREE.Vector3();          // (where a small thing is held this frame, D-108; and from its middle to the hand)
const ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
/** How much of a step has been taken: into a blow, from `wait` (a share of its time) on, faster and faster; out of one, the other way about. */
const stepped = (S) => { const q = S.t / S.dur, r = Math.max(0, (q - S.wait) / (1 - S.wait)); return S.out ? 1 - (1 - r) ** 2 : r ** 1.3; };
const VIEW_STEP = 1 / 120;     // the longest step the view's springs are worked in
// Your own blows (step 5a, D-075). arm: how far from your eyes your fist reaches at full stretch, with the shoulder
// turned into it (your head leaning into the blow adds to it). chest: how far in front of someone's middle their chest is. dodge: metres a dodge carries you.
// reach: how far in front of your eyes your knuckles really get with the arm straight (measured, D-083: 0.47 m to
// the wrist and the hand beyond it; `arm` had been taken for this, so a jab from a step away stopped some 25 cm short
// of the face). What the arm lacks is made up by the step in. (`arm` is still how far a poke at a sign or a wall reaches.)
// lean: how far your head and shoulders go in with a light blow and a heavy one, and come back (they were 0.08 and
// 0.16): with the true reach this is what lets the fist arrive while you still end an arm's length apart (0.8 m).
export const MELEE = { arm: 0.72, reach: 0.55, lean: [0.2, 0.27], chest: 0.13, dodge: 2.1, armLong: 0.47, leanMore: 0.08, far: 0.15 };
/** How fast a controller's right stick turns and tilts your view at full push (radians a second; they were 2.6 and 2.0). */
export const PAD_LOOK = { turn: 3.8, tilt: 2.7 };
// Lock-on (D-077; Matt, Dec 17: Kingdom Come 2's fist fighting). With fists up your view holds on the one you are
// fighting and the mouse (or the right stick) picks where your next blow goes instead of turning you.
//   far: metres at which the lock lets go. reach: metres within which a press of the lock key takes hold of whoever
//   you look at. turn: how fast the view comes round to them. aim: how far the mouse moves the blow's aim per pixel;
//   pick: how far from the middle the aim must be to mean a side (inside it: a straight blow). hold: seconds after
//   you let go by hand in which being hit does not take hold again. run: seconds of running that break it.
//   cheek: metres to the side of the middle of their face a hook lands. rest: seconds without moving the mouse after
//   which the mark goes back to the middle; the side you chose stays (D-135), until you flick to another.
// Sneaking (step 5b, D-080): crouched you are lower (drop: metres your eyes come down), slower (pace: a share of a
// walk), quieter and harder to see (src/senses.js). step: seconds between the noises your feet make.
// Leaning (phase 4, build 5, D-151): hold V and a side to put your head round a corner. out: metres your head goes; roll: radians your view lies over; low: how
// far your eyes come down with it; room: metres kept from a wall on that side; ease: how quickly.
export const LEAN = { out: 0.42, roll: 0.17, low: 0.05, room: 0.2, ease: 9 };
export const SNEAK = { drop: 0.55, pace: 0.5, step: 0.45 };
// Your gun hand (D-080). aimPace: how much slower you walk while aiming; kick: how hard a shot knocks your view
// (it springs back: your aim is not moved); moving: how much each metre a second of your own speed widens the spread.
// worn: how a gun's spread grows with wear (times, and radians on top): as new, beat up, badly beat up; dud: how often a badly beat-up one only clicks (D-142).
export const GUNHAND = { aimPace: 0.55, kick: 5.5, moving: 0.3, worn: [[1, 0], [1.7, 0.012], [2.4, 0.02]], dud: 0.125 };
// How you move (D-083; Matt, Dec 17: "look over the movement of my character... if we can make it more natural").
// Your pace is gathered and lost over a moment instead of at once, as a body with weight does.
//   accel: m/s gained each second on the ground (a walk is reached in about a sixth of a second); stop: m/s lost each
//   second with no key down; turn: how much harder the ground pushes when you reverse; air: m/s each second you
//   can change in the air (you mostly keep the way you jumped). back, side: your pace backing up and stepping
//   sideways against going forward; running is only forward.
//   drift: m/s lost each second in the air with no key down (next to none: nothing is slowing you).
//   wall: seconds you must be stopped by something before your pace is taken from you (D-090: one short frame is
//   not a wall).
export const MOVE = { accel: 20, stop: 26, turn: 1.6, air: 5, drift: 1.2, back: 0.8, side: 0.92, wall: 0.07 };
// What your view does as you walk (it never moves your aim): it sinks a little at each footfall and sways from
// foot to foot, and dips when you land. up, side: metres at a full run (a walk is a little over half of it); roll: how far it
// tips over the foot that is down, and lean: into a step to the side (radians). (D-137, more than twice what it was: Matt, Dec 24, "not too much just enough to immerse the player more".)
// aiming: the share of it left while aiming a gun. step: metres to a step, at rest and added per m/s.
// land: how far the view dips (m per m/s of the fall, and the most), the fall speed under which it does not, and
// the seconds it takes to reach its lowest (it is back in about five times that).
export const BOB = { up: 0.056, side: 0.03, roll: 0.0125, lean: 0.011, aiming: 0.25, step: [0.75, 0.15], land: [0.008, 0.07], from: 2.5, landIn: 0.07 };
/**
 * Breath (phase 4, build 3, D-133; Matt's card, Dec 24: "About 20 seconds, jumping and dragging bodies should cost
 * endurance"). It is the same stamina a fight is paid from (100 with 5 Endurance). run: a second of running flat out costs
 * this much (20 seconds of it); jump: each jump; drag: a second of hauling somebody along. Walking is free. again: run
 * right out, you only walk until you have this share of it back (a few seconds; swim: a second of swimming fast, D-161: slowly is free, and run right out you swim slowly); jump too tired: you do not leave the
 * ground with less than `jump`. dragTired: the share of your dragging pace you go at with nothing left.
 */
export const BREATH = { run: 5, jump: 8, drag: 4, again: 0.25, dragTired: 0.55, swim: 5 };
/**
 * A long way down (phase 4, build 9, D-161; Matt's cards, Jan 2: "Make long falls hurt", "Yes, from about 30 feet"). In metres fallen, worked out from how fast you come down:
 * free: what does nothing (10 feet); kill: what takes all the health you could have; leg: from where one of your legs takes it; flat: from where you end up on the ground;
 * wet: water this deep takes all of it off you, and less of it less.
 */
/** Nola's Trick (D-161): metres from middle to middle, how near you step in, how far your eyes go down with it, breath, seconds before the next, seconds it takes and when it gets there; gus: how often a parry of yours takes what is in their hand, once Gus has shown you. */
export const TRIP = { reach: 1.5, close: 0.74, low: 0.13, breath: 20, cool: 2.5, secs: 0.62, at: 0.27, gus: 0.5 };
export const DROP = { free: 3.05, kill: 9.15, leg: 4.4, flat: 5.2, wet: 1.3 };
/** The bar in your hands (D-133): reach: metres from your eyes to where it lands with the arm out; lean: how far you go into it. */
export const BARHAND = { reach: 0.7, lean: [0.18, 0.26], cold: 1.0 };
//   (D-135, after Matt's videos of Dec 24.) flick: how far the stick must be pushed to choose a side, which then stays until
//   another is chosen (Matt's card: "Flick once and it stays"). close: how much further off somebody you are locked on to can
//   be for a blow to be thrown at them, made up by a longer step in. near: metres, middle to middle, inside which walking at
//   them brings you no nearer, with fists and with a bar: each blow steps in the rest of the way (D-136). under: somebody on the ground nearer
//   than this no longer turns your view (stepping over them, it spun right round).
export const LOCK = { far: 8, reach: 6, turn: 11, aim: 0.011, pick: 0.42, hold: 2, run: 0.35, height: 0.72, cheek: 0.06, rest: 0.16, flick: 0.45, close: 0.55, near: [1.22, 1.4], under: [0.5, 1.1], next: 5 };
/**
 * What your view does with a blow of your own (D-136; Matt's clips of Kingdom Come 2, and his card: "Strong, like KCD2"). It never moves
 * your aim. Each: [yaw, pitch, roll] in radians as it is drawn back, and as it lands: with a swing from the right it looks to the right first
 * and comes round to the left. For the right hand; the left's are the other way about. heavy: times that. hold: seconds it stays there; back: seconds it takes
 * to come back [light, heavy]; draw: metres your head goes back as the blow is drawn. jar: how hard it is knocked as the blow lands.
 * All of it is `player.sway` strong (0..1, the setting "Your view in a fight").
 */
export const SWAY = {
  head: [[-0.02, 0.012, -0.012], [0.045, -0.03, 0.03]], hook: [[-0.055, 0.005, -0.035], [0.12, -0.02, 0.075]], body: [[-0.03, -0.03, -0.02], [0.05, -0.1, 0.045]],
  barHead: [[-0.02, 0.065, -0.025], [0.03, -0.12, 0.03]], barRight: [[-0.075, 0.025, -0.045], [0.15, -0.035, 0.08]], barLeft: [[0.09, 0.02, 0.05], [-0.15, -0.035, -0.08]], barBody: [[-0.035, -0.015, -0.02], [0.045, -0.06, 0.03]],
  heavy: 1.35, hold: 0.1, back: [0.36, 0.5], draw: 0.045, jar: 1.5,
};
/** How far off your line of sight somebody can be for a blow to be for them (radians): `wide` at `from` metres, middle to middle, and at `to`; others: times that for somebody you are not fighting. */
export const NEAR = { wide: [0.85, 0.45], from: 0.9, to: 1.8, others: 0.55 };
/** Your blow at somebody whose own you have just turned aside is this much of its time on the way (D-136); it hits harder too (FIGHT.openPower). */
export const ANSWER = 0.65;
/** Out again after a blow (D-136): the share of the step in, the most (m), and seconds: how long you stay in first (the next blow of a run comes before it), and the way out. */
export const OUT = { share: 0.75, most: 0.55, stay: 0.3, time: 0.42 };

// Picking up, carrying, putting down and throwing loose things (phase 1 step 2, D-060). Anything loose whose longest
// half-size is under maxHalf can be carried: bottles, mugs, bowls, candles, crates. It floats in front of you, pulled
// there by its velocity (so walls still stop it), upright and turned with you, and drops if it snags behind
// something. The player's body ignores what it carries (collision groups), so it can't push you about.
// Since the player has arms (D-066) things are held within their reach: a mug in the right hand, low and to the
// right; a crate in both arms at the chest (it was 0.9 to 1.5 m out, floating).
/** Whether a carried thing takes both hands: anything over 30 cm, unless it is made to be held in one (a lantern by
 *  its handle, D-090). */
/**
 * Knocked down (D-091; Matt, Dec 18: "a small chance I get knocked to the ground too with a timer to get up. The more
 * exhausted you are the harder it is to get up. Maybe a button would need to be pressed over and over").
 *   light, heavy, bite, shot   the chance a blow of that kind that lands clean puts you on the ground, fresh;
 *   tired     how much more likely with no stamina left (1.6: more than two and a half times), rising evenly
 *   least     seconds you are down at the very least
 *   own       how much of getting up happens by itself each second, fresh (about seven seconds without a tap)
 *   tap       how much each press of Space (or A) adds, fresh (six presses); weak: the share of `own` and `tap` you
 *             have with no stamina left (fifteen presses, or eighteen seconds)
 *   rise      seconds getting to your feet once you can; spare: seconds after that in which nothing floors you again
 *   drop      metres your eyes go down; roll: how far your view lies over (radians)
 */
/**
 * What you have had to drink, in your legs and your eyes (phase 4, build 8, D-159). All of it is for somebody about to drop: less of it the less you have had (`player.tipsy.k`, 0 to 1).
 * yaw, pitch, roll  how far the view wanders, in radians, and back; the first two really turn you, so that what you aim at goes with them
 * weave     how far off your own line your feet take you, in radians; stumble: seconds between one misstep and the next [least, and up to so many more], and how hard it throws you
 * slump     your legs going, when you pass out or nod off: how far down your eyes come, how far your view lies over, and seconds of it
 * sick      bent over, being sick: how far down your eyes come and how far your view goes down
 */
export const REEL = { yaw: 0.085, pitch: 0.05, roll: 0.085, weave: 0.6, stumble: [5, 9, 3.4], from: 0.3, slump: { drop: 1.28, roll: 0.75, secs: 2.1 }, sick: { drop: 0.34, pitch: -1.02 } };
export const FALL = { light: 0.03, heavy: 0.16, bite: 0.07, shot: 0.2, tired: 1.6, least: 0.6, own: 0.14, tap: 0.17, weak: 0.4, rise: 0.75, spare: 3, drop: 1.25, roll: 0.5 };
/**
 * Hitting somebody who is on the ground (D-136; Matt, Dec 24: "the view of hitting people on the ground needs to be adjusted", "the punches miss
 * every once in a while"; his cards: "Kneel over them", "Enough punches kill"). A blow at them takes you down on a knee beside their chest, looking down
 * at them, and comes straight down; it lands wherever on them you were looking.
 *   reach    metres (flat) from which you get to them; see: how near the way you look must pass to them (m), and low: how far down you must be looking (the upright part of it), so that nobody
 *            lying about is hit by a swing at the air
 *   beside   metres from the line they lie along; by: how far from their head toward their hips (so that you look up along them at their face); down: seconds before a first blow can land; pace: metres a second you get there at; drop: how far your eyes come down
 *   up       seconds without a blow after which you get up again (or a move key, or their getting up); lean: metres your head goes in at most
 *   look     how far from their face toward their chest you look; back: metres you step back from somebody who is getting up
 */
export const GROUND = { reach: 2.1, see: 0.75, low: -0.32, beside: 0.48, by: 0.55, down: 0.3, drop: 0.7, up: 1.5, pace: 3.4, lean: 0.7, look: 0.25, back: 0.6, feet: 2 };
export const twoHanded = (d) => { const hold = d.mesh?.userData.hold; return hold ? !!hold.across : Math.max(...d.half) > 0.15 && !/^molotov/.test(d.id); };
// (How a thing you hold is turned: with you, and by its own `turn`, then its `tilt`; what lies across both arms, its long side from left to right.)
const ACROSS = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), Math.PI / 2);
const heldTurn = (q, yaw, hold, left = false) => { q.setFromAxisAngle(_up, yaw + (hold?.turn || 0) * (left ? -1 : 1)); if (hold?.tilt) q.multiply(hold.tilt); else if (hold?.across) q.multiply(ACROSS); return q; };
/**
 * How things are thrown (D-091; Matt, Dec 18: "If I throw a plate it can be like a frisbee toss. If I throw a mug
 * it's overhand, a bottle is overhand too"). A throw is drawn back, brought forward and let go: `wind` seconds from
 * the click to letting go. back: where the hand takes the thing first, from where it is carried (metres to your
 * right, up, forward); fore: where it is when it leaves the hand. The last `whip` share of the wind is the hand
 * coming forward. up: the lift it leaves with (m/s, on top of where you look). spin: how fast it turns in the air
 * (radians a second): an overhand throw tumbles end over end, a flicked plate spins flat, a crate barely turns.
 */
export const THROW = {
  overhand: { wind: 0.3, back: [0.13, 0.4, -0.16], fore: [0.03, 0.3, 0.16], whip: 0.4, up: 1.3, spin: 11 },
  flick: { wind: 0.26, back: [-0.36, 0.08, -0.04], fore: [0.1, 0.1, 0.14], whip: 0.42, up: 0.7, spin: 26 },
  // (Something whose rag is lit first, held up in front of you while the left hand brings the match: src/blaze.js, D-138.)
  bomb: { wind: 0.86, back: [0.08, 0.2, -0.02], fore: [0.03, 0.3, 0.16], whip: 0.2, up: 2.1, spin: 8 },
  heave: { wind: 0.18, back: [0, -0.06, -0.14], fore: [0, 0.06, 0.1], whip: 0.45, up: 1.2, spin: 3 },
};
/** Which way a thing is thrown: a plate or a bowl is flicked from across the body, anything else small goes overhand, and what takes both hands is heaved. */
export const throwStyle = (d) => (twoHanded(d) ? 'heave' : /^(plate|bowl)/.test(kindOf(d.id)) ? 'flick' : /^molotov/.test(kindOf(d.id)) ? 'bomb' : 'overhand');
/**
 * Dragging a body (phase 4, build 1, D-119; Matt's card: "Yes, drag them", by holding E, at a slow walk). In both hands
 * and with some weight to it since D-120 (Matt, Dec 22: "dead weight would be heavy"; "they need to be able to look
 * behind them for obstacles while dragging it"): you hold both wrists or both ankles and it comes after you like
 * something on a rope, whichever way you look, so you can turn your head and watch where you are going.
 *   pace      the share of your walk you go at with a person, `dog` with a dog; strong: how much each point of Strength
 *             over or under 5 is worth
 *   near, far metres from your middle the hands are, over the ground: nearer than `near` they are pushed ahead of
 *             you, further than `far` they come along; between, they stay where they are (you pull, you never push)
 *   apart, up metres between each hand and the middle, and over the ground
 *   gather    the share of your usual quickening: it is slow to start; loose: seconds to break it out of where it lies
 *   heave     you go in pulls: seconds for each, how far your pace swings with it, and metres your view dips
 *   drop      metres your eyes come down as you bend to it
 */
export const DRAG = { pace: 0.33, dog: 0.6, strong: 0.05, near: 0.26, far: 0.35, apart: 0.12, up: 0.8, gather: 0.4, loose: 0.55, heave: { every: 0.78, swing: 0.42, dip: 0.024 }, drop: 0.36 };
/**
 * Swimming somebody in (phase 4, build 2, D-125; Matt's card, Dec 23: "Yes, swim them to the beach"): you have them by both
 * shoulders, on their back, their head toward you. pace: the share of your own swimming you make with them; near, far:
 * metres from your middle to your hands (as in DRAG); apart: metres from the middle to each hand; ground: with less water
 * than this under you, you drag them on by the wrists as anywhere; eyes: metres higher you ride, on your back and kicking.
 */
export const TOW = { pace: 0.55, eyes: 0.08, near: 0.62, far: 0.68, apart: 0.19, ground: 0.75 };
export const CARRY = { reach: 2.6, maxHalf: 0.36, hold: 0.4, pull: 14, maxSpeed: 12, snag: 1.6, throwSmall: 10, throwBig: 7 };
// Swimming (phase 1 step 2, D-061; Matt, Dec 15: "wade in, swim, tread water"): water over the knees slows you down;
// deeper than SWIM.float you swim, the body held up so your eyes are just above the surface, bobbing as you tread
// water. You walk out where the ground comes back up (the beach), or climb a ladder (swim into it, or Space beside
// it). A swimmer is kept inside the harbor. Going in fast throws up a splash (src/splash.js).
export const SWIM = { float: 1.52, stand: 1.3, eyes: 0.16, speed: 1.6, fast: 2.5, ladder: 0.9, stroke: 1.5 };     // depths for a 1.8 m body; stroke: seconds per stroke

// Vaulting (phase 1 step 2, D-060): Space in front of something waist-high (a fence, a low wall, a table, a crate
// stack) climbs over it in half a second instead of jumping, if there is room on the other side.
export const VAULT = { reach: 0.75, minH: 0.42, maxH: 1.25, time: 0.5, over: 0.14, maxDrop: 1.6 };
/**
 * Ladders (phase 2, build 3, D-110; Matt's card, Dec 20: "You control it"). One way of climbing for every ladder: E
 * beside one takes hold of it, from below or from the top (where you turn round and step down onto it); forward
 * climbs, back goes down, neither hangs where you are; Space lets go. Going on up past the top you climb over onto
 * what the ladder leads to; going on down past the last rung you let go into the water (or step off on the ground).
 * A ladder is { x, z, top, out: [x, z], h } (where it meets the edge, the height of that edge, where you stand at the
 * top, its length); `ladderInfo` adds the rest. off: metres your middle is from the wall as you climb. stand: metres
 * your feet are under the top when your hands reach the tops of the rails (as high as you climb before going over).
 * speed, fast: metres a second (fast: with the run key). near, grab: metres from which E takes hold, at the top and
 * from below. on, down, over: seconds to take hold from below, to turn round and step down from the top, and to
 * climb over the top. look: radians you can look round to either side of the ladder. pulse: how much of each
 * rung's rise comes as one pull (0: a steady rise). cool: seconds after letting go before a ladder is taken again.
 */
export { CLIMB, ladderInfo };          // (in src/ladders.js since townsfolk climb them too: D-125)
/**
 * Hauling yourself out of the water (phase 2, build 3, D-110; Matt, Dec 19: "I would also like the ability to pull
 * myself up onto objects like that if they're low enough to the water"; his card, Dec 20: "Boats only"). Space while
 * swimming at an edge no higher than `maxH` over the water pulls you up and over onto it: hands flat on the edge,
 * up until your waist is level with it, then in and onto your feet. reach: metres ahead an edge is looked for.
 * time: seconds. eyes: metres your eyes are over the edge when your arms are straight on it, before you come in
 * over it. close: metres your middle is from the edge as you go up. (The pier and the quay stand 1.7 m
 * over the water: too high, and they keep their ladders.)
 */
export const HAUL = { reach: 0.85, maxH: 0.8, time: 1.35, eyes: 0.62, close: 0.26 };
export const STROKE_REACH = 0.3;     // the point in a stroke (0..1) where the hands reach full stretch and enter the water
const PLAYER_GROUPS = (0x0002 << 16) | 0xffff, HELD_GROUPS = (0x0004 << 16) | (0xffff & ~0x0002), ALL_GROUPS = 0xffffffff;
const NAMES = { crate: 'crate', thrown: 'crate', mug: 'mug', bowl: 'bowl', plate: 'plate', bottle: 'bottle', molotov: 'molotov', jug: 'jug', candle: 'candle', lantern: 'lantern', bench: 'crate', revolver: 'revolver', pry_bar: 'pry bar', ammo_box: 'box of rounds', head: 'head', arm: 'arm', leg: 'leg', doghead: 'dog’s head', dogleg: 'dog’s leg' };
/**
 * The mouse just taken back (see the mousemove handler). first: reports of movement let go by after the mouse is
 * taken; settle: seconds after taking it in which every report is let go by; spike: pixels in one report that no
 * hand makes (a fast flick is a hundred or two; the jump itself is at most half the screen, which is why the
 * first reports are let go by whatever their size).
 */
export const LOOK_GUARD = { first: 2, settle: 0.15, spike: 900 };
/** What to call a loose thing in prompts, from its id ("mug-3" is a mug). */
// (Anything else that has a name in src/items.js goes by it: a bandage on a stall is not a "thing", D-092.)
export const thingName = (id) => NAMES[String(id).split('-')[0]] || inWords(kindOf(id)) || 'thing';

export class Player {
  constructor(camera, dom) {
    this.camera = camera; this.dom = dom;
    camera.rotation.order = 'YXZ';
    this.yaw = 0; this.pitch = 0; this.vy = 0; this.grounded = false;
    this.keys = new Set(); this.enabled = true; this.area = null;
    this.pos = new THREE.Vector3();
    this.fightRadius = PLAYER.radius; this.punchCool = 0; this.blow = null; this.punchSide = 1;
    // Melee (step 5a, D-075): the guard and when it went up, a dodge under way, the step into a blow, the shove of
    // a blow taken, and what the view does with all of it (kick: springs on the camera, see syncCamera).
    this.guarding = false; this.guardT = 0; this.dodge = null; this.dodgeCool = 0; this.step = null; this.charging = false;
    this.knockV = new THREE.Vector3(); this.punchView = null; this.sway = 1; this.swayAt = [0, 0, 0];
    this.kick = { pitch: 0, yaw: 0, roll: 0, vp: 0, vy: 0, vr: 0, fwd: 0, down: 0 };
    this.stick = { x: 0, z: 0, lookX: 0, lookY: 0, run: false, jump: false };     // a controller's sticks (src/gamepad.js)
    // Lock-on, where the next blow is aimed, and the blows landed in a row (D-077).
    this.lock = null; this.lockHold = 0; this.ranFor = 0; this.aim = { x: 0, y: 0 }; this.pick = 'head'; this.sure = true; this.fistsUp = false;
    this.down = null; this.downSpare = 0; this.lieRoll = 0; this.stoop = false; this.kneel = null; this.coming = null; this.cue = false; this.guardRest = 0; this.answer = null; this.throwing = null;
    this.chain = []; this.chainT = 0;
    // Sneaking and the gun (D-080): crouched or not, how fast you are moving (for whoever is watching), the gun in
    // your hand (armed: drawn; loaded: rounds in it; cool: until the next shot; reloading: seconds left; aiming).
    this.crouched = false; this.speed = 0; this.stepT = 0; this.viewDrop = 0; this.leaning = 0; this.leanAt = null; this.earTo = 0; this.ear = 0;
    // Momentum and the walking view (D-083).
    this.vel = new THREE.Vector2(); this.posWas = new THREE.Vector3(); this.bob = { on: true, k: 1, lean: 0, amp: 0, t: 0, land: 0, landD: 0, landT: 0 };
    // What F raises (D-133): your fists (null) or 'pry_bar'; and whether what you carry is in your left hand, the right free.
    this.wield = null; this.club = null; this.leftHeld = false; this.puffed = false; this.lookRate = 1;      // (lookRate: while time is slowed for you, your own eyes are not: src/norush.js)
    // (kind: which of your guns is out, or was last; in: what is loaded in each of them; load: one being loaded a round at a time. D-142)
    this.armed = false; this.gun = { kind: 'revolver', in: {}, get loaded() { return this.in[this.kind] || 0; }, set loaded(n) { this.in[this.kind] = n; }, cool: 0, reloading: 0, load: null, aiming: false };

    addEventListener('keydown', (e) => { this.keys.add(e.code); if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault(); });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    // Taking the mouse back (after the handbook, a conversation, a page): the browser's first report of movement
    // then is not the hand's. It is the jump from where the cursor was to where the browser now holds it, and on
    // some machines it comes only with the first real movement, however long after. Matt, Dec 19, on shutting the
    // handbook: "the game will either spin around or my player will look down or up". So the first movement
    // after the mouse is taken is let go by, with anything in the moment after it; and one report of a movement
    // no hand makes (LOOK_GUARD.spike pixels at once) is never believed. D-099.
    this.mouseSpeed = 1;                                // (Settings, "Mouse speed": D-153)
    this.mouseHeld = { at: -1e9, skip: 0, dropped: 0, free: true };
    // (The browser says that it has taken the mouse a little after it has: up to a frame later, and movement is
    // reported in between. So the taking is also known by the first report that comes with the mouse held after
    // one without.)
    const H = this.mouseHeld, taken = () => { H.free = false; H.at = performance.now(); H.skip = LOOK_GUARD.first; };
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement !== dom) H.free = true; else if (H.free) taken(); });      // (once for each taking)
    document.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement !== dom) { H.free = true; return; }
      if (H.free) taken();
      if (H.skip > 0 || performance.now() - H.at < LOOK_GUARD.settle * 1000) { if (H.skip > 0) H.skip--; H.dropped++; return; }
      if (Math.abs(e.movementX) > LOOK_GUARD.spike || Math.abs(e.movementY) > LOOK_GUARD.spike) { H.dropped++; return; }
      if (!this.enabled) return;
      if (this.atLock) { this.onLockMouse?.(e.movementX, e.movementY); return; }        // (it moves the pick: src/locks.js)
      if (this.wheelUp) { this.onWheelMouse?.(e.movementX, e.movementY); return; }        // (it moves about the weapon wheel: src/wheel.js)
      if (this.lock) { this.aimBy(e.movementX * LOCK.aim * this.mouseSpeed, e.movementY * LOCK.aim * this.mouseSpeed); return; }   // locked on: the mouse aims the blow
      this.yaw -= e.movementX * 0.0022 * this.mouseSpeed;
      this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - e.movementY * 0.0022 * this.mouseSpeed));
    });
  }

  get locked() { return document.pointerLockElement === this.dom; }

  enter(area, pos, yaw = 0) {
    this.area = area; this.swing = null; this.leaning = 0; this.leanAt = null; this.swimming = false; this.lastFeet = undefined; this.ladder = null; this.ladderCool = 0; this.haulAt = null;
    area.hero = this; this.blow = null;                     // creatures and townsfolk know who the player is (src/combat.js)
    this.guarding = false; this.guardT = 0; this.dodge = null; this.dodgeCool = 0; this.step = null; this.knockV.set(0, 0, 0); this.punchView = null; this.charging = false;
    this.body = area.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(pos[0], pos[1] + PLAYER.halfHeight + PLAYER.radius + 0.05, pos[2]));
    this.collider = area.world.createCollider(RAPIER.ColliderDesc.capsule(PLAYER.halfHeight, PLAYER.radius).setCollisionGroups(PLAYER_GROUPS), this.body);
    this.held = null;
    const c = this.controller = area.world.createCharacterController(0.02);
    c.enableAutostep(0.32, 0.15, true);        // climbs stairs up to 32 cm per step
    c.enableSnapToGround(0.3);                 // stays glued to the ground walking down stairs
    c.setMaxSlopeClimbAngle(50 * Math.PI / 180);
    c.setMinSlopeSlideAngle(55 * Math.PI / 180);
    c.setApplyImpulsesToDynamicBodies(true);   // walking into crates shoves them
    c.setCharacterMass(75);
    this.yaw = yaw; this.pitch = 0; this.vy = 0;
    const t = this.body.translation();
    this.pos.set(t.x, t.y, t.z);
    this.syncCamera();
  }

  leave() { this.lock = null; this.throwing = null; this.down = null; this.lieRoll = 0; this.chain.length = 0; this.area = null; this.body = null; this.held = null; this.leftHeld = false; this.dragging = null; this.tow = null; this.swimming = false; this.vaulting = null; this.ladder = null; this.haulAt = null; this.sitting = null; }   // the physics world is freed with its area

  forward(out) { return out.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch)); }

  /** Feet position, for saves and door checks. */
  feet() { return [this.pos.x, this.pos.y - PLAYER.halfHeight - PLAYER.radius, this.pos.z]; }

  /** Whether everything the last movement touched was floor (something to stand on), and it touched something. */
  onlyFloor() {
    const C = this.controller, n = C.numComputedCollisions();
    for (let i = 0; i < n; i++) if (C.computedCollision(i).normal1.y < 0.7) return false;
    return n > 0;
  }

  update(dt) {
    if (!this.area) return;
    // A punch thrown a moment ago lands now (D-070): on whoever is in front of you, or on a loose thing.
    if (this.punchCool > 0) this.punchCool -= dt;
    if (this.blow) {
      const b = this.blow; b.t -= dt;
      if (b.who && !b.who.gone) { const at = b.low ? this.groundMark(b.who, b.dir) : this.markOn(b.who, b.dir || 'head', !!b.attack.weapon); if (b.low) this.leanTo(at, !!b.attack.weapon); this.onAct?.('mark', at); }
      if (b.t <= 0) {
        this.blow = null; this.landPunch(b);
        // (In for the blow, and out of reach again after it, unless another follows: D-136.)
        if (b.stepIn > 0.12 && b.way && !this.stoop) this.step = { x: -b.way.x, z: -b.way.z, len: Math.min(OUT.most, b.stepIn * OUT.share), t: 0, dur: OUT.stay + OUT.time, wait: OUT.stay / (OUT.stay + OUT.time), out: true };
      }
    }
    if (this.guarding) this.guardT += dt; if (this.guardRest > 0) this.guardRest -= dt; if (this.answer && (this.answer.t -= dt) <= 0) this.answer = null;
    // (A blow on its way to you, and whether now is the moment to raise your guard to it: the mark the screen shows. D-136.)
    { const C = this.coming; if (C) { C.t -= dt; const by = C.by; if (C.t <= -0.05 || !by.sheet?.alive || by.gone || (by.agent && !by.blow)) this.coming = null; } this.cue = !!this.coming && this.coming.t <= FIGHT.cue * this.parryFor && this.canFight && !this.armed && !this.down && !this.guarding && !(this.guardRest > 0) && inFront(this, this.yaw + Math.PI, this.coming.by); }
    if (this.dodgeCool > 0) this.dodgeCool -= dt;
    this.sheet?.breathe(dt, this.guarding);
    const G = this.gun;
    if (G.cool > 0) { const was = G.cool, W = GUNS[G.kind].work || 0; G.cool -= dt; if (W && this.armed && was >= W && G.cool < W) this.onGun?.('work'); }      // (its bolt, or its lever)
    { const L = dt * (this.sheet?.perk('nowaiting') ? PERK.nowaiting : 1); if (G.load) this.loadTick(L); else if (G.reloading > 0 && (G.reloading -= L) <= 0) this.finishReload(); }
    if (this.armed && (!this.canFight || !this.sheet.count(GUNS[G.kind].item))) this.holster();
    // (What is in front of a long barrel, so that it is not put through a wall: src/gunhold.js.)
    if (this.armed && this.area && (this.wallT = (this.wallT || 0) - dt) <= 0) { this.wallT = 0.07; this.wallAhead = this.area.wallAt(this.camera.position, this.forward(_dir), 1.6)?.dist ?? 9; }
    // (A gun you no longer have: you took out what was in it as you let it go.)
    for (const k in G.in) if (G.in[k] > 0 && this.sheet && !this.sheet.count(GUNS[k].item)) { this.sheet.add(GUNS[k].rounds, G.in[k]); G.in[k] = 0; }
    if (this.chain.length && (this.chainT += dt) > COMBO.gap) this.chain.length = 0;      // too slow: the run of blows is over
    this.viewTick(dt);
    const k = this.keys, pad = this.stick;
    this.kneelTick(dt); this.lockTick(dt);
    if (this.wheelUp) this.onWheelStick?.(pad.lookX, pad.lookY);
    else if (this.lock || this.kneel) {
      // Locked on: a flick of the right stick (or the mouse) chooses where your blows go, and it stays so.
      if (this.enabled && Math.hypot(pad.lookX, pad.lookY) > LOCK.flick) { this.aim.x = pad.lookX; this.aim.y = pad.lookY; this.aimPad = true; }
      else if (this.aimPad) { this.aim.x = this.aim.y = 0; this.aimPad = false; }
      else if ((this.aimT = (this.aimT || 0) + dt) > LOCK.rest) { const k = Math.max(0, 1 - dt * 14); this.aim.x *= k; this.aim.y *= k; }
      this.pick = this.side;
    } else if (this.enabled && (pad.lookX || pad.lookY)) {
      this.yaw -= pad.lookX * PAD_LOOK.turn * dt * this.lookRate; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch - pad.lookY * PAD_LOOK.tilt * dt * this.lookRate));
    }
    if (this.enabled && !this.wheelUp) {
      const turn = 1.9 * dt * this.lookRate;                    // arrow keys also look around (handy without mouse capture)
      if (k.has('ArrowLeft')) this.yaw += turn;
      if (k.has('ArrowRight')) this.yaw -= turn;
      if (k.has('ArrowUp')) this.pitch = Math.min(1.5, this.pitch + turn);
      if (k.has('ArrowDown')) this.pitch = Math.max(-1.5, this.pitch - turn);
    }
    let fx = 0, fz = 0;
    if (this.enabled) {
      if (k.has('KeyW')) fz -= 1;
      if (k.has('KeyS')) fz += 1;
      if (k.has('KeyA')) fx -= 1;
      if (k.has('KeyD')) fx += 1;
      if (!fx && !fz && (pad.x || pad.z)) { fx = pad.x; fz = pad.z; }        // a controller's left stick, as far as it is pushed
    }
    if (this.down || this.rooted || this.opening || this.atLock || this.sick || this.slump || (this.washing && !this.sitting)) fx = fz = 0;                                  // on the ground you go nowhere
    // (V held, or LB: a side is not a step that way but your head round the corner. D-151.)
    { const on = this.enabled && (k.has('KeyV') || pad.lean) && !this.sitting && !this.swimming && !this.ladder && !this.kneel && !this.lock && !this.dragging; const side = on ? Math.max(-1, Math.min(1, fx)) : 0; if (on) fx = 0; this.lean(side, dt); }
    // (Down on a knee over somebody: a step gets you up. Until a blow on its way has landed you stay.)
    if (this.kneel && (fx || fz)) { if (this.blow) fx = fz = 0; else this.getUp(); }
    // (Somebody held from behind, src/takedown.js: you are where they are, and go nowhere.)
    if (this.takedown) { this.vel.set(0, 0); this.running = false; this.takedownHold?.(dt); this.speed = 0; this.body.setNextKinematicTranslation(this.pos); this.posWas.copy(this.pos); this.syncCamera(); this.tellSwingers(dt); return; }
    // Sitting (D-066): nothing moves but your head; any move key or Space stands you up where people step in.
    if (this.sitting) {
      const jumpKey = this.unspent(k.has('Space') || pad.jump);
      if (this.enabled && (fx || fz || jumpKey) && this.washing) this.onWashed?.();      // (out of the tub: src/washing.js)
      else if (this.enabled && (fx || fz || jumpKey)) { this.stand(); this.spaceWas = true; }
      else {
        // You can look round as far as a seated neck and shoulders turn, not out through your own back.
        const st = this.sitting, turn = Math.atan2(Math.sin(this.yaw - st.yaw), Math.cos(this.yaw - st.yaw));
        this.yaw = st.yaw + Math.max(-1.9, Math.min(1.9, turn));
        this.syncCamera(); this.tellSwingers(dt);
      }
      return;
    }
    const len = Math.max(1, Math.hypot(fx, fz));               // (a stick pushed part of the way walks slower)
    // The character sheet (src/character.js, D-063): Agility, hurt legs and carrying too much change your pace;
    // overloaded or with both legs hurt you can't run, and you can't jump unless your legs are sound and you aren't.
    const sheet = this.sheet, wantRun = k.has('ShiftLeft') || k.has('ShiftRight') || pad.run;
    // (You run forward, not backward or straight sideways; backing up and side-stepping are a little slower than going ahead.)
    const l0 = Math.hypot(fx, fz) || 1, backing = Math.max(0, fz) / l0, sideways = Math.abs(fx) / l0;
    // (Run right out of breath, you walk until some of it is back: BREATH.)
    if (this.puffed && (sheet?.fresh ?? 1) >= BREATH.again) this.puffed = false;
    const running = wantRun && !this.binding && (!sheet || sheet.canRun) && !this.puffed && !this.crouched && !this.dragging && fz < -0.1 * l0;
    // (Behind your guard, winding up a heavy blow, aiming, or crouched, you only shuffle.)
    const slowed = this.guarding || this.charging || this.crouched || (this.armed && this.gun.aiming);
    const speed = (running && !slowed ? PLAYER.run : PLAYER.walk) * (sheet ? sheet.moveFactor : 1) * (this.guarding ? 0.5 : this.charging ? 0.65 : 1) * (this.crouched ? SNEAK.pace : 1) * (this.armed && this.gun.aiming ? GUNHAND.aimPace : 1)
      * (this.dragging ? this.dragPace(dt, !!(fx || fz)) : 1 - (1 - MOVE.back) * backing - (1 - MOVE.side) * sideways * (1 - backing));
    this.running = running && !slowed && !!(fx || fz);
    if (this.running && sheet && this.grounded && !this.swimming) { sheet.spend(BREATH.run * (sheet.perk('norunning') ? PERK.norunning : 1) * dt); if (sheet.stamina <= 0) { this.puffed = true; this.onTired?.('run'); } }
    // (Running breaks a lock: it is how you turn your back on a fight.)
    // (Held on someone you face them, so the way out is backward or sideways: trying to run counts, though you only
    // run once you have turned.)
    this.ranFor = this.running || (this.lock && wantRun && (fx || fz) && (!sheet || sheet.canRun) && !slowed) ? this.ranFor + dt : 0;
    if (this.lock && this.ranFor > LOCK.run) this.unlock(true);
    const sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
    // Momentum: the pace you want (wx, wz) is gathered and lost over a moment. (Moved from outside, by a door or a
    // test, you arrive standing still.)
    let wx = (fx * cos + fz * sin) / len * speed, wz = (-fx * sin + fz * cos) / len * speed; const vel = this.vel;
    if (this.tipsy || this.reel) this.reelTick(dt, wx || wz); if (this.reel?.off && (wx || wz)) { const a = this.reel.off, c = Math.cos(a), s = Math.sin(a), x = wx; wx = x * c - wz * s; wz = x * s + wz * c; }
    if (this.pos.distanceToSquared(this.posWas) > 1e-6) { vel.set(0, 0); this.settled = false; this.stillN = 0; } else if (!this.enabled) vel.set(0, 0);      // (moved from outside: the ground is asked about afresh, D-101)
    {
      const dvx = wx - vel.x, dvz = wz - vel.y, dl = Math.hypot(dvx, dvz), going = wx || wz;
      const against = going && vel.x * wx + vel.y * wz < 0 ? MOVE.turn : 1;
      const most = (!this.grounded ? (going ? MOVE.air : MOVE.drift) : going ? MOVE.accel * against * (this.dragging ? DRAG.gather : 1) : MOVE.stop) * dt;
      if (dl <= most) vel.set(wx, wz); else vel.set(vel.x + dvx / dl * most, vel.y + dvz / dl * most);
    }
    let mx = vel.x * dt, mz = vel.y * dt;
    // A dodge carries you its own way; the step into a blow and the shove of a blow taken are added to your own.
    if (this.dodge) {
      const D = this.dodge; D.t += dt;
      const v = D.speed * (1 - 0.6 * Math.min(1, D.t / D.dur));
      mx = D.dx * v * dt; mz = D.dz * v * dt; vel.set(0, 0);
      if (D.t >= D.dur) this.dodge = null;
    }
    // (Exactly as far as was meant, however long the frame: a step used to overshoot by a quarter on a slow one.)
    // (In, it gathers and is quickest as the blow lands; out again, quick and then easing: D-136. A move key of yours ends the way out.)
    if (this.step?.out && (fx || fz)) this.step = null;
    if (this.step) { const S = this.step, was = stepped(S); S.t = Math.min(S.dur, S.t + dt); const go = (stepped(S) - was) * S.len; mx += S.x * go; mz += S.z * go; if (S.t >= S.dur) this.step = null; }
    if (this.lock && !(this.step && !this.step.out) && !this.dodge) {
      // (Locked on, you come no nearer than arm's length by walking: LOCK.near.)
      const c = this.lock.fightPos(_c), dx = c.x - this.pos.x, dz = c.z - this.pos.z, d = Math.hypot(dx, dz) || 1, on = (mx * dx + mz * dz) / d, room = Math.max(0, d - (this.wields ? armOf(this.wields).stand : LOCK.near[0]));
      if (on > room) { mx -= dx / d * (on - room); mz -= dz / d * (on - room); }
    }
    // (To your place beside them: gathering pace, and slowing as you get there.)
    if (this.kneel?.to) { const K = this.kneel, dx = K.to.x - this.pos.x, dz = K.to.z - this.pos.z, d = Math.hypot(dx, dz), go = Math.min(d, GROUND.pace * dt, d * 14 * dt + 0.004); if (d > 0.004) { mx += dx / d * go; mz += dz / d * go; } }
    if (this.knockV.lengthSq() > 1e-4) { mx += this.knockV.x * dt; mz += this.knockV.z * dt; this.knockV.multiplyScalar(Math.max(0, 1 - dt * 9)); }

    const space = this.enabled && this.unspent(k.has('Space') || pad.jump), pressed = space && !this.spaceWas;
    this.spaceWas = space;
    this.downTick(dt, pressed);
    if (this.ladderCool > 0) this.ladderCool -= dt;
    if (this.ladder && this.ladderStep(dt, this.enabled ? -fz / Math.max(1, Math.abs(fz)) : 0, wantRun, pressed)) return;
    if (this.vaulting) { this.vaultStep(dt); return; }
    const W = this.area.water;
    if (W) {
      const level = W.surface(this.pos.x, this.pos.z), feet = this.pos.y - PLAYER.halfHeight - PLAYER.radius, depth = level - feet;
      // Going in: a splash as the feet cross the surface on the way down (bigger the faster you fall).
      if (this.lastFeet > level && feet <= level && this.vy < -1.5) { this.area.splash?.(this.pos.x, this.pos.z, Math.min(1, -this.vy / 8)); this.onAct?.('splash', Math.min(1, -this.vy / 8)); }
      this.lastFeet = feet;
      if (this.swimming || depth > SWIM.float) { this.swim(dt, wx / (speed || 1), wz / (speed || 1), wantRun, pressed, level); return; }
      if (depth > 0.25) {                                  // wading: slower the deeper it gets, rings round the legs
        const slow = Math.max(0.4, 1 - (depth - 0.25) * 0.6); mx *= slow; mz *= slow;
        if ((this.ringT = (this.ringT || 0) - dt) <= 0 && Math.hypot(mx, mz) > 0.01) { this.area.splashes?.ring(this.pos.x, this.pos.z, 0.5); this.ringT = 0.5; }
      }
    }
    if (this.grounded) {
      this.vy = -1;
      if (pressed && !this.down && this.tryVault()) { this.vaultStep(0); return; }
      if (space && !this.down && (!sheet || sheet.canJump)) {
        if (!sheet || sheet.stamina >= BREATH.jump) { sheet?.spend(BREATH.jump); this.vy = PLAYER.jump; this.grounded = false; } else if (pressed) this.onTired?.('jump');
      }
    } else this.vy -= PLAYER.gravity * dt;

    const heldCol = this.held?.body.collider(0), notHeld = heldCol ? (c) => c.handle !== heldCol.handle : undefined, C = this.controller;
    // Standing still on firm ground (D-101): once you have settled (the last answer moved you by nothing), the solid
    // world is asked only one frame in STILL.ask. It was asked every frame, which was half of all the time spent
    // moving you; nothing is wanted of it while you stand. (Asked now and then still, so a floor taken from under you,
    // a crate knocked away, is noticed within a moment.)
    const still = this.grounded && mx === 0 && mz === 0 && !space && !this.held && this.settled;
    this.stillN = still ? (this.stillN || 0) + 1 : 0;
    let m, onGround; const fell = this.vy, wasUp = !this.grounded, meant = Math.hypot(mx, mz);
    if (still && this.stillN % STILL.ask !== 0) { m = STILL.none; onGround = true; }
    else {
    C.computeColliderMovement(this.collider, { x: mx, y: this.vy * dt, z: mz }, undefined, PLAYER_GROUPS, notHeld);
    m = C.computedMovement(); onGround = C.computedGrounded();
    // On open, flat ground the solid world now and then answers "no movement" for one frame (about one frame in
    // forty at a run): the capsule is already touching the floor, the step also pushes it down into the floor, and
    // the question stops there instead of sliding along it. Asked again with no push down, it goes. So when you were
    // stopped short and everything you touched was floor, the question is put again level, and the better answer
    // kept. (Matt, Dec 18: running, "it feels like you hit a wall for a split second and then goes back to
    // normal", with no drop in the frame rate. D-090.)
    if (meant > 1e-5 && this.vy <= 0 && Math.hypot(m.x, m.z) < meant * 0.9 && this.onlyFloor()) {
      const first = { x: m.x, y: m.y, z: m.z };
      C.computeColliderMovement(this.collider, { x: mx, y: 0, z: mz }, undefined, PLAYER_GROUPS, notHeld);
      const again = C.computedMovement();
      if (Math.hypot(again.x, again.z) > Math.hypot(first.x, first.z)) { m = { x: again.x, y: again.y, z: again.z }; onGround = true; this.askedAgain = (this.askedAgain || 0) + 1; } else m = first;
    }
    this.settled = onGround && Math.abs(m.x) < STILL.moved && Math.abs(m.y) < STILL.moved && Math.abs(m.z) < STILL.moved;
    }
    this.grounded = onGround;
    this.pos.x += m.x; this.pos.y += m.y; this.pos.z += m.z;
    // Stopped by a wall, you have not kept the pace you were walking into it with. (Stopped for MOVE.wall seconds
    // running, that is: one short frame costs that frame's ground and no more. Until D-090 a single stopped frame
    // took four fifths of your pace, which is what made the stops above felt.)
    { const got = Math.hypot(m.x, m.z); this.stoppedT = meant > 1e-5 && got < meant * 0.5 ? (this.stoppedT || 0) + dt : 0;
      if (this.stoppedT > MOVE.wall) vel.multiplyScalar(Math.max(0.2, got / meant)); }
    // Landing: the view dips with the fall and comes back.
    if (wasUp && this.grounded && fell < -BOB.from) { this.bob.landD = Math.min(BOB.land[1], -fell * BOB.land[0]); this.bob.landT = 0; this.onAct?.('land', -fell); this.fell(-fell); }
    if (this.running && sheet) sheet.use('athletics', 'run', Math.hypot(m.x, m.z));    // running trains Athletics
    // How fast you are going, and the noise of your feet (src/senses.js): running is heard a long way, a crouch barely.
    const went = Math.hypot(m.x, m.z); this.speed = dt > 0 ? went / dt : 0;
    // The walking view: how strongly it bobs (with your pace, on the ground), and how many steps along you are.
    { const B = this.bob, stepping = this.grounded && this.speed > 0.5 && !this.dodge;
      B.amp += ((stepping ? Math.min(1, this.speed / PLAYER.run) : 0) - B.amp) * Math.min(1, dt * 8);
      { const across = stepping && dt > 0 ? (m.x * Math.cos(this.yaw) - m.z * Math.sin(this.yaw)) / dt / PLAYER.run : 0; B.lean += (-BOB.lean * Math.max(-1, Math.min(1, across)) - B.lean) * Math.min(1, dt * 6); }
      // (A foot comes down at the bottom of each dip: that is when its step is heard, whatever is underfoot.)
      if (stepping) { const was = Math.floor(B.t + 0.5); B.t += went / (BOB.step[0] + BOB.step[1] * this.speed); if (Math.floor(B.t + 0.5) > was) this.onAct?.('step', this.crouched ? 0.35 : this.running ? 1 : 0.7); } }
    if (this.speed > 0.4 && this.grounded && (this.stepT -= dt) <= 0) {
      this.stepT = SNEAK.step;
      this.area.noise?.(this.pos, SENSES.noise[this.crouched ? 'sneak' : this.running ? 'run' : 'step'] * (this.tread?.() ?? 1), this, 'step');      // (tread: what is underfoot, and what else there is to hear: src/hush.js)
      if (this.crouched && sheet && this.area.watched?.().most > 0.05) sheet.use('sneak', 'step');      // creeping past someone trains Sneak
    }
    if (this.pos.y < -30) { this.pos.set(0, 3, 0); this.vy = 0; }
    // (Only when you have moved, D-101: set every frame, your solid body was kept awake in the physics world.)
    if (!this.pos.equals(this.posWas) || !this._kinOnce) { this._kinOnce = true; this.body.setNextKinematicTranslation(this.pos); }
    this.posWas.copy(this.pos);
    this.syncCamera();
    if (this.held) this.carry(dt);
    if (this.dragging) this.dragTick(dt);
    this.tellSwingers(dt);
  }

  /** You have come down on your feet at `v` metres a second: a long way is felt (DROP). Told to `onFell` ({ harm, from, leg, flat }); whatever wears the most of it, nothing you have on helps. */
  fell(v) {
    const from = v * v / (2 * PLAYER.gravity), S = this.sheet, D = DROP; this.lastFall = from; if (!S?.alive || from <= D.free || this.gone) return null;
    const W = this.area?.water, deep = W ? Math.max(0, W.surface(this.pos.x, this.pos.z) - this.feet()[1]) : 0, soft = Math.max(0, 1 - deep / D.wet), share = (from - D.free) / (D.kill - D.free) * soft * (S.perk('stairs') ? PERK.stairs : 1); if (share <= 0.01) return null;
    const harm = share * S.maxHealth, leg = from * soft > D.leg ? (Math.random() < 0.5 ? 'leftLeg' : 'rightLeg') : null, flat = share < 1 && from * soft > D.flat;
    S.hurt(harm, null, { fire: true }); if (leg) S.limbs[leg] = Math.max(0, S.limbs[leg] - share * 1.3); this.kick.vp -= 2.5 + share * 4; this.kick.vr += (Math.random() - 0.5) * 3;
    const res = { harm, from, leg, flat: S.alive && flat && this.knockDown(null), share }; this.onFell?.(res); return res;
  }

  // ---- Dragging a body (D-119, D-120) ----
  /** Take hold of someone lying limp (src/ragdoll.js) in both hands: the wrists or the ankles, whichever are nearer. */
  drag(who) {
    if (!who?.rag || this.held || this.dragging || this.ladder || this.vaulting || this.down || this.sitting) return false;
    if (this.swimming && (who.kindName || !who.rag.inSea)) return false;
    if (this.armed) this.holster();
    const f = this.feet(), sin = -Math.sin(this.yaw), cos = -Math.cos(this.yaw);
    if (!(this.swimming ? who.rag.buoy() : who.rag.grab(_hp.set(f[0] + sin * DRAG.far, f[1] + 0.2, f[2] + cos * DRAG.far), -cos, sin))) return false;
    this.dragging = who; this.unlock();
    this.tow = { x: sin, z: cos, t: 0, going: 0, dip: 0, to: [new THREE.Vector3(), new THREE.Vector3()], sea: this.swimming };
    this.onAct?.('drag', who);
    return true;
  }
  /** Let go of whoever you are dragging. */
  letGo() { const who = this.dragging; if (!who) return false; this.dragging = null; this.tow = null; who.rag?.release(); this.onAct?.('letgo', who); return true; }
  /** The share of your walk you go at with a body in your hands: in pulls, and slow to get it moving. */
  dragPace(dt, going) {
    const H = this.tow, D = DRAG, who = this.dragging; if (!H) return D.pace;
    H.going = going ? Math.min(1, H.going + dt / D.loose) : Math.max(0, H.going - dt * 3);
    H.t = going ? H.t + dt / D.heave.every : 0;
    const w = Math.sin(H.t * Math.PI * 2 - Math.PI / 2);            // (-1: between two pulls; 1: in the middle of one)
    H.dip = going ? D.heave.dip * (w + 1) * H.going : 0;
    const strong = 1 + D.strong * ((this.sheet?.attributes?.strength ?? 5) - 5), s = this.sheet;
    if (going && s) s.spend(BREATH.drag * dt);                    // (dead weight takes your breath: BREATH)
    // (Somebody who has the way of it goes as fast as they walk: D-161.)
    if (s?.perk('shuttle') && !who.kindName) return (s.stamina <= 0 ? BREATH.dragTired : 1) * PERK.shuttle.pace * (0.25 + 0.75 * H.going) * (1 + D.heave.swing * 0.2 * w);
    return (s && s.stamina <= 0 ? BREATH.dragTired : 1) * (who.kindName ? D.dog : D.pace / Math.max(0.8, who.scale || 1)) * strong * (0.25 + 0.75 * H.going) * (1 + D.heave.swing * w);
  }
  /** The way your body faces while you drag: at what you have hold of, whichever way you look. As a yaw, or null. */
  get towYaw() { const H = this.dragging ? this.tow : null; return H ? Math.atan2(-H.x, -H.z) : null; }
  dragTick(dt) {
    const who = this.dragging, R = who.rag, D = DRAG, H = this.tow;
    if (!R || who.gone || !R.hold || this.ladder || this.down) { this.letGo(); return; }
    const f = this.feet();
    // Out of your depth with them, or your feet on the ground again: the hold changes with it (D-125).
    if (this.swimming && !H.sea) {
      if (who.kindName || !(R.release(), R.buoy())) { this.letGo(); return; }
      H.sea = true; H.at = null; H.reach = null; if (who.sheet?.alive) who.downBy = this;
    } else if (H.sea && !this.swimming && this.area.water.surface(this.pos.x, this.pos.z) - f[1] < TOW.ground) {
      R.release(); if (!R.grab(_hp.set(f[0] + H.x * D.far, f[1] + 0.3, f[2] + H.z * D.far), -H.z, H.x)) { this.letGo(); return; }
      H.sea = false;
    }
    if (H.sea) {
      // (Something on a short rope: where you hold them stays where it is as you move, until it is at the end of your arms. It is
      // kept as a point of its own, so that the swell and their dead weight do not swing the two of you round.)
      const T = TOW, k = Math.min(1, (this.armLen || 0.47) / 0.47), P0 = (H.at ??= (([a, b]) => ({ x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 }))(R.shoulders())), mx = P0.x - f[0], mz = P0.z - f[2], d = Math.hypot(mx, mz);
      if (d > 0.1) { H.x = mx / d; H.z = mz / d; }
      H.reach = Math.max(T.near, Math.min(H.reach ?? d, d)); if (H.reach > T.far * k) H.reach = Math.max(T.far * k, H.reach - dt * 1.3); H.dip = 0;
      P0.x = f[0] + H.x * H.reach; P0.z = f[2] + H.z * H.reach; _hp.set(P0.x, 0, P0.z);
      if (!R.buoyTo(_hp, H.x, H.z, this.area.water.surface(_hp.x, _hp.z), dt)) { this.dragging = null; this.tow = null; this.onAct?.('letgo', who); this.onSnag?.(who); }
      return;
    }
    const G = R.grips(), mx = (G[0].x + G[1].x) / 2 - f[0], mz = (G[0].z + G[1].z) / 2 - f[2], d = Math.hypot(mx, mz);
    // (Which way it is from you: eased, and left as it was while it is right under you.)
    if (d > 0.12) { const k = Math.min(1, dt * 7), x = H.x + (mx / d - H.x) * k, z = H.z + (mz / d - H.z) * k, l = Math.hypot(x, z); if (l > 0.05) { H.x = x / l; H.z = z / l; } }
    // (As high and as far out as you are tall and your arms are long: a small woman's hands fell short of it, D-122.)
    const reach = Math.max(D.near, Math.min(D.far * Math.min(1, (this.armLen || 0.47) / 0.47), d)), up = D.up * Math.min(1, this.bodyScale || 1);
    H.to[0].set(f[0] + H.x * reach + H.z * D.apart, f[1] + up, f[2] + H.z * reach - H.x * D.apart);         // (your left)
    H.to[1].set(f[0] + H.x * reach - H.z * D.apart, f[1] + up, f[2] + H.z * reach + H.x * D.apart);
    if (!R.dragTo(H.to, dt)) { this.dragging = null; this.tow = null; this.onAct?.('letgo', who); this.onSnag?.(who); }
  }

  /** A free seat you are standing by and facing (a chair, a stool, a bench), or null. The player can use what the
   *  townsfolk use: these are their sitting spots, and a seat one of them has claimed is taken. */
  seatNear() {
    if (!this.area || this.held || this.swimming || this.sitting || this.vaulting || this.ladder || !this.grounded) return null;
    const f = this.feet(), fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    let best = null, bd = 1.5;
    for (const s of this.area.spots) {
      if (s.type !== 'sit' || s.claimedBy) continue;
      const dx = s.seat.x - f[0], dz = s.seat.z - f[2], d = Math.hypot(dx, dz);
      if (d < bd && Math.abs(s.seat.y - f[1]) < 0.8 && (dx * fx + dz * fz) / (d || 1) > 0.3) { best = s; bd = d; }
    }
    return best;
  }
  /** A free bed within reach that you are facing, or null (src/wait.js: E sleeps in it). */
  bedNear() {
    if (!this.area || this.held || this.swimming || this.sitting || this.vaulting || this.ladder || !this.grounded) return null;
    const f = this.feet(), fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    let best = null, bd = 1.9;
    for (const s of this.area.spots) {
      if (s.type !== 'sleep' || s.claimedBy) continue;            // (somebody's own bed too, with nobody in it: if they find you there it is trespass. D-159)
      const dx = s.seat.x - f[0], dz = s.seat.z - f[2], d = Math.hypot(dx, dz);
      if (d < bd && Math.abs(s.seat.y - 0.42 - f[1]) < 0.8 && (dx * fx + dz * fz) / (d || 1) > 0.2) { best = s; bd = d; }
    }
    return best;
  }
  /** Sit on a seat (from seatNear). The solid body waits where you will stand up; the eyes go with the sitting body
   *  (src/body.js), which is seated the way the townsfolk are: hips on the seat, feet in front. */
  sit(spot) {
    if (!spot || spot.claimedBy) return false;
    const s = this.bodyScale || 1, a = spot.approach;
    spot.claimedBy = this;
    this.sitting = { spot, yaw: spot.yaw + Math.PI, forward: sitForward * s, up: (spot.seatH ?? sitBottom) - sitBottom * s };
    this.pos.set(a.x, a.y + PLAYER.halfHeight + PLAYER.radius + 0.05, a.z); this.vy = 0;
    this.body.setNextKinematicTranslation(this.pos);
    this.yaw = spot.yaw + Math.PI; this.pitch = -0.1;            // facing the way the seat faces
    return true;
  }
  /**
   * A screen has just shut (D-106): the jump button (Space, or A) that may still be held from shutting it is used up,
   * and does nothing in the world until it has been let go.
   */
  spend() { this.spent = true; }
  /** `held` (the jump button is down), unless it is still the press that shut a screen. */
  unspent(held) {
    if (this.spent) { if (held) return false; this.spent = false; }
    return held;
  }
  stand() {
    const st = this.sitting; if (!st) return false;
    st.spot.claimedBy = null; this.sitting = null;
    this.syncCamera();
    return true;
  }

  /** Put the loose thing `d` in your pack (a tap of E, D-063). Things too big for a pack (crates) are picked up in
   *  your hands instead. Returns what happened: 'took', 'hands' or ''. */
  takeIntoPack(d) {
    if (!d || d.gone || this.held || !this.sheet) return '';
    const kind = kindOf(d.id);
    if (item(kind).handsOnly) return this.pickUp(d) ? 'hands' : '';
    // (A box of rounds goes into the pack as its rounds.)
    const gives = item(kind).gives;
    if (!(gives ? this.sheet.add(gives[0], gives[1], d.marks || null) : this.sheet.add(kind, 1, d.marks || null))) return '';      // (its marks go into the pack with it: stolen, D-119)
    const at = d.body.translation(); this.onAct?.('reach', { x: at.x, y: at.y, z: at.z });
    this.area.take(d);
    this.lastTaken = kind;
    return 'took';
  }

  /** Take one of `kind` out of the pack into your hand (D-091: so a bottle or a mug you picked up can be thrown).
   *  Returns true, or why not: 'hands' (they are full), 'full' (the place holds all the loose things it may), false. */
  holdFromPack(kind) {
    if (!this.sheet?.count(kind) || !this.area || this.down || this.sitting || this.swimming || this.vaulting || this.ladder) return false;
    if (this.held) return 'hands';
    this.forward(_dir);
    const p = this.camera.position, d = this.area.drop(kindOfKey(kind), [p.x + _dir.x * 0.45, p.y - 0.3, p.z + _dir.z * 0.45]);
    if (!d) return 'full';
    this.markLoose(d, kind);
    this.sheet.remove(kind);
    this.pickUp(d);
    return true;
  }

  /** Drop one of `kind` from the pack in front of you. */
  dropFromPack(kind) {
    if (!this.sheet?.count(kind) || !this.area) return false;
    if (this.area.full) return 'full';          // the place holds all the loose things it may (D-068): keep it
    this.forward(_dir);
    const p = this.camera.position;
    this.sheet.remove(kind);
    this.markLoose(this.area.drop(kindOfKey(kind), [p.x + _dir.x * 0.7, p.y - 0.4, p.z + _dir.z * 0.7]), kind);
    return true;
  }
  /** Whether somebody is at your back (an apron is only down your front: D-148). */
  behind(by) { const p = by?.pos || by?.obj?.position; if (!p) return false; const x = p.x - this.pos.x, z = p.z - this.pos.z; return x * -Math.sin(this.yaw) + z * -Math.cos(this.yaw) < -0.2 * Math.hypot(x, z); }
  /** A thing put down out of the pack keeps the marks its line had (stolen stays stolen, D-119). */
  markLoose(d, key) { const m = marksOf(key); if (d && Object.keys(m).length) d.marks = m; return d; }

  /** One frame in deep water: held up at the surface, slower, bobbing; out by the beach or a ladder. */
  swim(dt, fx, fz, fast, pressed, level) {
    if (!this.swimming) {
      this.swimming = true;
      if (this.held) this.putDown();                      // what you carry, you let go of
    }
    const sheet = this.sheet, ath = sheet ? sheet.skills.athletics : 15;
    // (Fast takes your breath, and with none left you swim slowly until some of it is back; slowly takes none. D-161.)
    fast = fast && (!sheet || sheet.canRun) && !this.puffed; if (fast && sheet && Math.hypot(fx, fz) > 0.01) { sheet.spend(BREATH.swim * (sheet.perk('pool') ? PERK.pool : 1) * dt); if (sheet.stamina <= 0) { this.puffed = true; this.onTired?.('swim'); } }
    const sp = (fast ? SWIM.fast : SWIM.speed) * (0.85 + ath / 200) * (sheet ? Math.min(1, sheet.moveFactor) : 1) * (this.dragging ? TOW.pace : 1) * dt;
    if (sheet && Math.hypot(fx, fz) > 0.01) sheet.use('athletics', 'swim', sp);       // swimming trains Athletics too
    const target = level + SWIM.eyes + (this.dragging ? TOW.eyes : 0) - this.eye;          // body height that puts the eyes just above the water
    // A damped spring toward the surface: you dip in after a fall and bob back up.
    this.vy += ((target - this.pos.y) * 16 - this.vy * 5) * dt;
    this.controller.computeColliderMovement(this.collider, { x: fx * sp, y: this.vy * dt, z: fz * sp }, undefined, PLAYER_GROUPS);
    const m = this.controller.computedMovement();
    this.pos.x += m.x; this.pos.y += m.y; this.pos.z += m.z;
    // Kept inside the harbor.
    const [x0, z0, x1, z1] = this.area.water.bounds;
    this.pos.x = Math.max(x0, Math.min(x1, this.pos.x)); this.pos.z = Math.max(z0, Math.min(z1, this.pos.z));
    this.body.setNextKinematicTranslation(this.pos);
    // Treading water: a slow bob of the head; strokes leave rings.
    this.swimT = (this.swimT || 0) + dt;
    this.syncCamera();
    this.camera.position.y = Math.max(this.camera.position.y + Math.sin(this.swimT * 2.2) * 0.035, level + 0.04);
    const moving = Math.hypot(fx, fz) > 0.01;
    // Strokes (D-066; Matt, Dec 16: "ripples spreading ahead of you from each stroke as you swim forward, timed to the
    // arms"). One clock runs the stroke: the body's arms follow it (src/body.js), and as the hands reach out and
    // enter the water ahead of you a ring spreads from each. Treading water, the hands scull and leave small rings.
    const before = this.stroke || 0, rate = (moving ? (fast ? 1.35 : 1) : 0.55) / SWIM.stroke;
    this.stroke = this.strokeHold ?? (before + dt * rate) % 1; this.stroking = moving && !this.dragging;      // (strokeHold: pictures and tests; with both hands full it is your legs that take you)
    if (before < STROKE_REACH && this.stroke >= STROKE_REACH || (before > this.stroke && STROKE_REACH === 0)) {
      const fwdX = -Math.sin(this.yaw), fwdZ = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
      for (const s of [-1, 1]) {
        const out = moving ? 0.62 : 0.34, side = moving ? 0.2 : 0.42;
        this.area.splashes?.ring(this.pos.x + fwdX * out + rx * side * s, this.pos.z + fwdZ * out + rz * side * s, moving ? 0.55 : 0.3);
      }
      this.onAct?.('stroke', moving ? 1 : 0.45);            // the sound of the stroke (treading water is quieter)
    }
    // Out: the ground has come back up under your feet (the beach), or you're at a ladder pushing toward it.
    const feet = this.pos.y - PLAYER.halfHeight - PLAYER.radius;
    if (this.controller.computedGrounded() && level - feet < SWIM.stand) { this.swimming = false; this.vy = 0; }
    // (Swum into, or Space or E beside it, a ladder is taken hold of: from there you climb it yourself, D-110.)
    let took = false;
    if (!(this.ladderCool > 0) && !this.dragging) for (const L of this.area.water.ladders) {
      const d = Math.hypot(L.x - this.pos.x, L.z - this.pos.z);
      if (d > SWIM.ladder || onLadder(this.area, L)) continue;
      const toward = (L.x - this.pos.x) * fx + (L.z - this.pos.z) * fz > 0;
      if (pressed || toward) { this.grabLadder(L, 'up'); took = true; break; }
    }
    // An edge low enough to haul out onto (a boat's side): looked for a few times a second for the prompt, and Space does it.
    if (!took && this.swimming && !this.dragging) {
      if ((this.haulN = (this.haulN || 0) + 1) % 5 === 0 || pressed) this.haulAt = this.haulSpot(level);
      if (pressed && this.haulAt) this.haul(this.haulAt);
    } else this.haulAt = null;
    if (!this.swimming) this.haulAt = null;
    if (this.dragging) this.dragTick(dt);
    this.tellSwingers(dt);
  }

  /** The ladder you could take hold of from where you are, and which way you would go: { L, way: 'up' | 'down' }. */
  ladderNear() {
    const list = this.area?.ladders;
    if (!list || this.ladder || this.vaulting || this.sitting || this.down || this.gone || this.ladderCool > 0 || !this.sheet?.alive) return null;
    const feet = this.pos.y - PLAYER.halfHeight - PLAYER.radius;
    for (const L of list) {
      if (Math.abs(this.pos.x - L.x) > 2 || Math.abs(this.pos.z - L.z) > 2 || onLadder(this.area, L)) continue;        // (somebody is on it: yours when they are off)
      const I = ladderInfo(L), dx = this.pos.x - L.x, dz = this.pos.z - L.z, d = Math.hypot(dx, dz), along = dx * I.nx + dz * I.nz;
      if (this.grounded && !this.swimming && Math.abs(feet - L.top) < 0.4 && d < CLIMB.near && along < 0.2) return { L, way: 'down' };
      if ((this.swimming || this.grounded) && feet < L.top - CLIMB.stand - 0.15 && feet > I.low - 1.6 && d < CLIMB.grab && along > -0.15) return { L, way: 'up' };
    }
    return null;
  }

  /** Take hold of a ladder: from below (`up`: on to the rung your feet are level with) or from its top (`down`: you
   *  turn your back to the drop and step down onto it). What you carry is put down, a gun put away. */
  grabLadder(L, way = 'up') {
    if (onLadder(this.area, L)) return false;
    const I = ladderInfo(L), feet = this.pos.y - PLAYER.halfHeight - PLAYER.radius, hi = L.top - CLIMB.stand;
    if (this.held) this.putDown();
    if (this.armed) this.holster();
    if (this.lock) this.unlock();
    this.crouched = false; this.swimming = false; this.haulAt = null; this.vy = 0; this.vel.set(0, 0); this.dodge = null; this.step = null; this.knockV.set(0, 0, 0); this.bob.amp = 0;
    this.ladder = { L, I, mode: way === 'down' ? 'down' : 'mount', t: 0, feet: way === 'down' ? hi : Math.max(I.low, Math.min(hi, feet)), from: { x: this.pos.x, y: feet, z: this.pos.z, yaw: this.yaw }, going: 0, climbed: 0 };
    return true;
  }

  /** Let go of the ladder where you are (Space, the last rung on the way down, or knocked off it). */
  dropLadder(push = 0.12) {
    const A = this.ladder; if (!A) return;
    this.ladder = null; this.ladderCool = CLIMB.cool; this.vy = 0; this.grounded = false;
    this.pos.x += A.I.nx * push; this.pos.z += A.I.nz * push;
    this.body.setNextKinematicTranslation(this.pos); this.syncCamera();
  }

  /** One frame on a ladder. `go`: 1 climbing, -1 going down, 0 hanging. Returns false once you are off it and the
   *  frame is to go on as any other. */
  ladderStep(dt, go, fast, pressed) {
    const A = this.ladder, L = A.L, I = A.I, base = PLAYER.halfHeight + PLAYER.radius, ease = (u) => u * u * (3 - 2 * u), cl = (u) => Math.max(0, Math.min(1, u));
    if (this.down || this.gone || !this.sheet?.alive) { this.dropLadder(0.2); return false; }
    const lx = L.x + I.nx * CLIMB.off, lz = L.z + I.nz * CLIMB.off, F = A.from, hi = L.top - CLIMB.stand;
    const turned = (u) => F.yaw + Math.atan2(Math.sin(I.face - F.yaw), Math.cos(I.face - F.yaw)) * u;
    A.going = 0; A.bodyYaw = I.face;
    if (A.mode === 'mount') {
      // On to it from below: in to the rails, up until your feet find a rung.
      A.t = Math.min(1, A.t + dt / CLIMB.on); const u = ease(A.t);
      this.pos.set(F.x + (lx - F.x) * u, F.y + (A.feet - F.y) * u + base, F.z + (lz - F.z) * u); this.yaw = turned(cl(A.t * 1.4)); A.bodyYaw = this.yaw; A.going = A.feet > F.y + 0.05 ? CLIMB.speed : 0;
      if (A.t >= 1) A.mode = 'on';
    } else if (A.mode === 'down') {
      // From the top: you turn your back to the drop, step back over the edge and down until your hands are on the rails.
      A.t = Math.min(1, A.t + dt / CLIMB.down); const h = ease(cl(A.t / 0.62)), d = ease(cl((A.t - 0.45) / 0.55));
      this.pos.set(F.x + (lx - F.x) * h, L.top + 0.03 + (A.feet - L.top - 0.03) * d + base, F.z + (lz - F.z) * h); this.yaw = turned(ease(cl(A.t / 0.5))); A.bodyYaw = this.yaw; A.going = A.t > 0.45 ? -CLIMB.speed : 0;
      if (A.t >= 1) { A.mode = 'on'; F.yaw = I.face; }
    } else if (A.mode === 'over') {
      // Over the top: up the last rungs with your hands on the edge, then in over it and onto your feet.
      A.t = Math.min(1, A.t + dt / CLIMB.over); const up = ease(cl(A.t / 0.58)), in_ = ease(cl((A.t - 0.5) / 0.5));
      this.pos.set(lx + (L.out[0] - lx) * in_, hi + (L.top + 0.03 - hi) * up + base, lz + (L.out[1] - lz) * in_); A.going = A.t < 0.58 ? CLIMB.speed : 0;
      A.bodyYaw = I.face + Math.atan2(Math.sin(this.yaw - I.face), Math.cos(this.yaw - I.face)) * in_;
      if (A.t >= 1) { this.ladder = null; this.ladderCool = CLIMB.cool; this.vy = 0; this.grounded = true; this.lastLadder = A; }
    } else {
      if (pressed) { this.dropLadder(0.25); return true; }
      const sp = (fast ? CLIMB.fast : CLIMB.speed) * (this.sheet ? Math.min(1, this.sheet.moveFactor) : 1);
      A.feet += go * sp * dt; A.going = go * sp;
      if (go) { A.climbed += Math.abs(go) * sp * dt; this.sheet?.use('athletics', 'climb', sp * dt); }
      if (A.feet >= hi) { A.feet = hi; A.going = 0; if (go > 0.3) { A.mode = 'over'; A.t = 0; } }
      else if (A.feet <= I.low) { A.feet = I.low; A.going = 0; if (go < -0.3) { this.dropLadder(0.2); return true; } }
      // (Each rung comes as a pull: the view rises faster as a hand draws you up and slower as the next one reaches.)
      const q = (A.feet - I.low) / CLIMB.rung, fr = q - Math.floor(q);
      if (Math.floor(q + 0.5) !== A.rungAt) { if (A.rungAt != null) this.onAct?.('rung', 0.45); A.rungAt = Math.floor(q + 0.5); }
      this.pos.set(lx, A.feet - CLIMB.pulse * CLIMB.rung * Math.sin(fr * Math.PI * 2) / (Math.PI * 2) + base, lz);
      // You can look round as far as your neck turns with both hands on the rungs.
      const turn = Math.atan2(Math.sin(this.yaw - I.face), Math.cos(this.yaw - I.face));
      this.yaw = I.face + Math.max(-CLIMB.look, Math.min(CLIMB.look, turn));
    }
    this.body.setNextKinematicTranslation(this.pos);
    this.syncCamera(); this.tellSwingers(dt);
    return true;
  }

  /** Is there an edge just ahead of a swimmer, low enough over the water to haul out onto, with room to stand on it?
   *  Returns how (for `haul`), or null. Only fixed things count. */
  haulSpot(level) {
    const W = this.area.world, R = PLAYER.radius, base = PLAYER.halfHeight + R, p = this.pos;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const fixed = (c) => { const b = c.parent(); return !c.isSensor() && (!b || b.isFixed()); };
    const ray = (x, y, z, dx, dy, dz, len) => { const h = W.castRay(new RAPIER.Ray({ x, y, z }, { x: dx, y: dy, z: dz }), len, true, undefined, undefined, this.collider, undefined, fixed); return h ? h.timeOfImpact : null; };
    let ahead = null;
    for (const y of [level + 0.06, level - 0.25, level + 0.4]) { const d = ray(p.x, y, p.z, fx, 0, fz, R + HAUL.reach); if (d != null && (ahead == null || d < ahead)) ahead = d; }
    if (ahead == null) return null;
    const hx = p.x + fx * ahead, hz = p.z + fz * ahead, from = level + HAUL.maxH + 0.7;
    let top = -Infinity;
    for (const o of [0.08, 0.22]) { const d = ray(hx + fx * o, from, hz + fz * o, 0, -1, 0, HAUL.maxH + 1.0); if (d != null) top = Math.max(top, from - d); }
    if (!(top > level - 0.2)) return null;
    // (A boat's sides stand higher than what is solid of it: the hands go on the side, and the view clears it.)
    let rim = top, ex = hx, ez = hz;
    for (const h of this.area.water.hulls || []) {
      const dx = hx + fx * 0.15 - h.x, dz = hz + fz * 0.15 - h.z, c = Math.cos(h.rot), sn = Math.sin(h.rot);
      if (Math.abs(dx * c - dz * sn) < h.half[0] && Math.abs(dx * sn + dz * c) < h.half[1] && this.area.water.level + h.rim > rim) { rim = this.area.water.level + h.rim; ex = hx - fx * h.out; ez = hz - fz * h.out; }
    }
    if (rim - level > HAUL.maxH) return null;
    let land = null;
    for (const o of [0.45, 0.6, 0.8]) {
      const x = hx + fx * o, z = hz + fz * o, d = ray(x, rim + 0.5, z, 0, -1, 0, 1.3);
      if (d == null) continue;
      const y = rim + 0.5 - d;
      if (y > rim + 0.05 || y < top - 0.35) continue;
      if (W.intersectionWithShape({ x, y: y + base + 0.15, z }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Capsule(PLAYER.halfHeight * 0.85, R * 0.85), undefined, undefined, this.collider, undefined, fixed)) continue;
      land = [x, y, z]; break;
    }
    if (!land) return null;
    if (ray(p.x, rim + 1.0, p.z, fx, 0, fz, Math.hypot(land[0] - p.x, land[2] - p.z)) != null) return null;      // (no headroom: under the pier, a cabin's wall)
    const near = Math.max(0, ahead - HAUL.close), y1 = land[1] + base + 0.03;
    return { edge: { x: ex, y: rim, z: ez }, fx, fz, cx: p.x + fx * near, cz: p.z + fz * near, x1: land[0], z1: land[2], y1, yA: Math.min(y1, rim + Math.min(HAUL.eyes, this.armLen ? 0.2 * (this.bodyScale || 1) + this.armLen * 0.9 : HAUL.eyes) - this.eye), height: rim - level };      // (as high as this body's arms are long)
  }

  /** Haul out of the water onto the edge `haulSpot` found: one movement, like a vault. */
  haul(h) {
    this.swimming = false; this.vy = 0; this.haulAt = null;
    this.area.splashes?.ring(this.pos.x, this.pos.z, 0.7); this.onAct?.('stroke', 1);
    this.vaulting = { ...h, haul: true, t: 0, dur: HAUL.time, x0: this.pos.x, z0: this.pos.z, y0: this.pos.y };
    this.vaultStep(0);
    return true;
  }

  /** Where the body is and how fast it moves, for things that swing when you walk into them (src/swing.js). */
  tellSwingers(dt) {
    const s = this.swing ||= { x: this.pos.x, z: this.pos.z, feet: 0, head: 0, vx: 0, vz: 0, r: PLAYER.radius };
    s.vx = dt > 0 ? (this.pos.x - s.x) / dt : 0; s.vz = dt > 0 ? (this.pos.z - s.z) / dt : 0;
    s.x = this.pos.x; s.z = this.pos.z; s.feet = this.pos.y - PLAYER.halfHeight - PLAYER.radius; s.head = this.pos.y + PLAYER.halfHeight + PLAYER.radius;
    this.area.swingPlayer = s;
  }

  /** Is there something waist-high just ahead, with room above it and ground to land on behind it? If so, start
   *  climbing over it. Only fixed things count (not people, not loose crates, which would move under you). */
  tryVault() {
    const W = this.area.world, R = PLAYER.radius, feet = this.pos.y - PLAYER.halfHeight - R;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    const fixed = (c) => { const b = c.parent(); return !b || b.isFixed(); };
    const ray = (x, y, z, dx, dy, dz, len) => {
      const h = W.castRay(new RAPIER.Ray({ x, y, z }, { x: dx, y: dy, z: dz }), len, true, undefined, undefined, this.collider, undefined, fixed);
      return h ? h.timeOfImpact : null;
    };
    const ahead = ray(this.pos.x, feet + 0.35, this.pos.z, fx, 0, fz, R + VAULT.reach);
    if (ahead == null) return this.noVault('nothing ahead');
    const hx = this.pos.x + fx * ahead, hz = this.pos.z + fz * ahead;
    if (ray(this.pos.x, feet + VAULT.maxH + 0.12, this.pos.z, fx, 0, fz, ahead + 0.4) != null) return this.noVault('too tall');
    let top = -Infinity;
    for (const o of [0.06, 0.18]) {
      const d = ray(hx + fx * o, feet + VAULT.maxH + 0.1, hz + fz * o, 0, -1, 0, VAULT.maxH + 0.1);
      if (d != null) top = Math.max(top, feet + VAULT.maxH + 0.1 - d);
    }
    if (!(top - feet >= VAULT.minH && top - feet <= VAULT.maxH)) return this.noVault(`height ${(top - feet).toFixed(2)}`);
    // The far side: the first spot where the ground is clearly below the top, within a small drop.
    let land = null, landY = 0;
    for (const o of [0.4, 0.6, 0.85, 1.1, 1.4]) {
      const x = hx + fx * o, z = hz + fz * o, d = ray(x, top + 0.3, z, 0, -1, 0, top + 0.3 - (feet - VAULT.maxDrop));
      if (d == null) continue;
      const y = top + 0.3 - d;
      if (y < top - 0.25) { land = [x + fx * R * 0.6, z + fz * R * 0.6]; landY = y; break; }
    }
    if (!land) return this.noVault('no ground behind it');
    // Room for the body: clear over the top at head height, and where you land.
    if (ray(this.pos.x, top + 1.0, this.pos.z, fx, 0, fz, Math.hypot(land[0] - this.pos.x, land[1] - this.pos.z)) != null) return this.noVault('no headroom');
    const c = landY + PLAYER.halfHeight + R + 0.03;
    // The landing spot: a slightly smaller body, lifted clear of bumps in the ground.
    if (W.intersectionWithShape({ x: land[0], y: c + 0.12, z: land[1] }, { x: 0, y: 0, z: 0, w: 1 }, new RAPIER.Capsule(PLAYER.halfHeight * 0.85, R * 0.85), undefined, undefined, this.collider, undefined, fixed)) return this.noVault('no room to land');
    const total = Math.hypot(land[0] - this.pos.x, land[1] - this.pos.z), over = ahead + 0.12;
    this.vaulting = { t: 0, x0: this.pos.x, z0: this.pos.z, y0: this.pos.y, x1: land[0], z1: land[1], y1: c,
      apex: top + VAULT.over + PLAYER.halfHeight + R, frac: Math.min(0.8, over / total), height: top - feet };
    return true;
  }

  noVault(why) { this.vaultWhy = why; return false; }

  /** Move along the vault: up and onto the top, then over and down, then back to walking. */
  vaultStep(dt) {
    const v = this.vaulting;
    v.t = Math.min(1, v.t + dt / (v.dur || VAULT.time));
    const ease = (u) => u * u * (3 - 2 * u), up = 0.45;
    if (v.haul) {
      // Out of the water: in to the edge, up on your hands until your waist is level with it, then in over it.
      const cl = (u) => Math.max(0, Math.min(1, u)), a = ease(cl(v.t / 0.22)), rise = ease(cl((v.t - 0.08) / 0.5)), over = ease(cl((v.t - 0.52) / 0.48));
      this.pos.set(v.x0 + (v.cx - v.x0) * a + (v.x1 - v.cx) * over, v.y0 + (v.yA - v.y0) * rise + (v.y1 - v.yA) * over, v.z0 + (v.cz - v.z0) * a + (v.z1 - v.cz) * over);
      this.body.setNextKinematicTranslation(this.pos);
      this.syncCamera();
      this.camera.rotation.x -= Math.sin(over * Math.PI) * 0.22;             // the head goes down as you swing in over the edge
      this.tellSwingers(dt);
      if (v.t >= 1) { this.vaulting = null; this.vy = 0; this.grounded = true; this.lastVault = v; }
      return;
    }
    const h = v.t < up ? v.frac * ease(v.t / up) : v.frac + (1 - v.frac) * ease((v.t - up) / (1 - up));
    const y = v.t < up ? v.y0 + (v.apex - v.y0) * ease(v.t / up) : v.apex + (v.y1 - v.apex) * ease((v.t - up) / (1 - up));
    this.pos.set(v.x0 + (v.x1 - v.x0) * h, y, v.z0 + (v.z1 - v.z0) * h);
    this.body.setNextKinematicTranslation(this.pos);
    this.syncCamera();
    this.camera.rotation.z = Math.sin(v.t * Math.PI) * 0.06;               // a little lean as you go over
    if (this.held) this.carry(dt);
    this.tellSwingers(dt);
    if (v.t >= 1) { this.vaulting = null; this.vy = 0; this.grounded = true; this.lastVault = v; }
  }

  /** The loose thing under the crosshair within reach that can be carried, or null. */
  lookAtLoose() {
    if (!this.area || this.swimming || this.ladder) return null;      // nothing picked up while swimming, or on a ladder
    this.forward(_dir);
    const hit = this.area.world.castRay(new RAPIER.Ray(this.camera.position, _dir), CARRY.reach, true, undefined, PAST_BODIES, this.collider);      // (through a limp body's parts: what lies under an arm can be reached)
    // (A crate that stands at an errand's end is held still, not loose: until D-123 it was not seen here, and could not be taken.)
    const d = this.area.inCart(new RAPIER.Ray(this.camera.position, _dir), CARRY.reach, hit) || this.area.looseOf(hit?.collider.parent());
    return d && (Math.max(...d.half) <= CARRY.maxHalf || LOOSE_WEAPONS.has(kindOf(d.id)) || isGun(kindOf(d.id)) || /^spear/.test(d.id)) ? d : null;
  }

  /** Pick up a loose thing (from lookAtLoose). */
  pickUp(d) {
    if (d && item(kindOf(d.id)).big) return false;         // (a boat hook is not held out in one hand: it is taken, D-141)
    if (!d || d.gone || this.held) return false;       // (gone: it left the world between the key going down and now)
    const b = d.body, c = b.collider(0);
    if (d.placed) {                                    // (a crate of somebody's errand, D-122: loose from here on)
      if (d.placed.within) {
        // (Out of a cart: lifted clear of its side and of the crates beside it.)
        const t = b.translation(), over = this.area.dynamics.reduce((y, o) => { const p = o.placed?.within && o !== d ? o.body.translation() : null; return p && Math.hypot(p.x - t.x, p.z - t.z) < 0.8 ? Math.max(y, p.y + o.half[1]) : y; }, d.placed.rim);
        b.setTranslation({ x: t.x, y: Math.max(t.y, over + d.half[1] + 0.03), z: t.z }, true);
      }
      d.placed = null; d.spill = 0; b.setBodyType(b.bodyType() === 1 ? 0 : b.bodyType(), true);
    }
    b.setGravityScale(0, true); b.lockRotations(true, true); b.enableCcd(true); b.setAngvel({ x: 0, y: 0, z: 0 }, true);
    c.setCollisionGroups(HELD_GROUPS);
    this.held = d; this.leftHeld = false; this.holdAt = d.mesh?.userData.hold?.reach ?? CARRY.hold + Math.max(...d.half) * 0.62; this.stuck = 0;
    this.onAct?.('pick', d);
    return true;
  }

  /** Where a carried thing is held: in front of you, low and a little to the right (clear of the prompt in the middle
   *  of the screen), never below the knees. */
  holdTarget(out) {
    // Big things (crates) lower, further out and more to the side, so they don't fill the view.
    const big = this.held && twoHanded(this.held);
    const p = Math.max(-1.15, Math.min(0.7, this.pitch - (big ? 0.78 : 0.5))), side = this.held?.mesh?.userData.hold?.aside, r = big ? 0.03 : this.leftHeld ? side?.[1] ?? -0.2 : side?.[0] ?? 0.17;
    out.set(-Math.sin(this.yaw) * Math.cos(p), Math.sin(p), -Math.cos(this.yaw) * Math.cos(p)).multiplyScalar(this.holdAt).add(this.camera.position);
    out.x += Math.cos(this.yaw) * r; out.z -= Math.sin(this.yaw) * r;
    out.y += (this.held?.mesh?.userData.hold?.lift || 0) - (this.leftHeld ? 0.05 : 0);          // (a lantern, hung from the hand, is carried higher)
    // A throw under way (THROW): drawn back, then brought forward to where it leaves the hand.
    const T = this.throwing;
    if (T) {
      const W = T.W, w = Math.min(1, T.t / W.wind), a = ease(Math.min(1, w / (1 - W.whip))), b = w > 1 - W.whip ? ((w - (1 - W.whip)) / W.whip) ** 2 : 0;
      const o = [0, 1, 2].map((i) => W.back[i] * a * (1 - b) + W.fore[i] * b), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw);
      out.x += cos * o[0] - sin * o[2]; out.y += o[1]; out.z += -sin * o[0] - cos * o[2];
    }
    out.y = Math.max(out.y, this.pos.y - PLAYER.halfHeight + 0.1);
    return out;
  }

  carry(dt) {
    // (A throw under way: when its wind is up, the thing leaves the hand.)
    if (this.throwing && (this.throwing.t += dt) >= this.throwing.W.wind) { this.letFly(); return; }
    const b = this.held.body, t = b.translation();
    this.holdTarget(_dir);
    // A small thing is in your hand (D-108; Matt, Dec 19, the lantern): it is where the hand holds it this very frame,
    // stopped short of a wall, not pulled along after it. Pulled, it was a step behind the view as you turned, and
    // the hand, which reaches for where it is, was drawn apart from it on a quick turn.
    if (!twoHanded(this.held)) {
      const cam = this.camera.position, ox = _dir.x - cam.x, oy = _dir.y - cam.y, oz = _dir.z - cam.z, len = Math.hypot(ox, oy, oz) || 1;
      const ray = new RAPIER.Ray(cam, { x: ox / len, y: oy / len, z: oz / len });
      const wall = this.area.world.castRay(ray, len, true, RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC);
      const r = Math.max(...this.held.half), go = wall ? Math.max(0.12, wall.timeOfImpact - r - 0.02) / len : 1;
      _hp.set(cam.x + ox * go, cam.y + oy * go, cam.z + oz * go);
      const hold = this.held.mesh?.userData.hold; heldTurn(_q, this.yaw, hold, this.leftHeld);
      // (A long thing held by one end: that end is where the hand is, not its middle. D-122.)
      if (hold?.reach) _hp.sub(_hq.fromArray(hold.at).applyQuaternion(_q));
      b.setTranslation(_hp, true); b.setLinvel({ x: 0, y: 0, z: 0 }, true); this.stuck = 0;
      b.setRotation(_q, true);
      this.held.mesh.position.copy(_hp); this.held.mesh.quaternion.copy(_q);
      return;
    }
    const dx = _dir.x - t.x, dy = _dir.y - t.y, dz = _dir.z - t.z, dist = Math.hypot(dx, dy, dz);
    // Caught behind something (a counter between you and it, a wall as you turn): let go after a moment.
    this.stuck = dist > 0.35 ? (this.stuck || 0) + dt : 0;
    if (dist > CARRY.snag || this.stuck > 0.6) { this.throwing = null; this.putDown(); this.onSnag?.(); return; }
    const k = Math.min(CARRY.pull, CARRY.maxSpeed / Math.max(dist, 1e-3));
    b.setLinvel({ x: dx * k, y: dy * k, z: dz * k }, true);
    // (A thing with a handle is turned so the handle comes to your hand: `turn` on its hold, src/models/furniture.js.)
    b.setRotation(heldTurn(_q, this.yaw, this.held.mesh?.userData.hold), true);
  }

  /** Let go of what is carried; `v` is its velocity as it leaves the hands. */
  release(v) {
    const d = this.held; if (!d) return null;
    const b = d.body;
    b.setGravityScale(1, true); b.lockRotations(false, true);
    b.collider(0).setCollisionGroups(ALL_GROUPS);
    // (Sent off at `v`: told to the thing too, so the place does not take being thrown for being stopped: src/area.js.)
    if (v) { b.setLinvel(v, true); d.vx = v.x; d.vy = v.y; d.vz = v.z; }
    this.held = null; this.leftHeld = false;
    return d;
  }
  /** Whether what you carry would go into your left hand. */
  get canLeft() { const d = this.held, H = d?.mesh?.userData.hold; return !!d && !this.throwing && !twoHanded(d) && (H?.pose === 'hook' || !!H?.lefty); }
  /** What you carry into your left hand, if it is carried in one (a lantern by its handle), so that the right is free to
   *  fight or shoot (D-133); or back. False if it will not go there. */
  toLeft(on = true) {
    if (!on) { this.leftHeld = false; return true; }
    if (!this.canLeft) return false;
    this.leftHeld = true; return true;
  }

  /** What you carry goes into your pack, if it is a thing for a pack (the wheel, D-141): with whatever marks it has. */
  stow() {
    const d = this.held; if (!d || d.gore || !this.sheet || item(kindOf(d.id)).handsOnly) return false; const kind = kindOf(d.id);
    this.throwing = null; this.release(); if (!this.sheet.add(kind, 1, d.marks || null)) return false; this.area.take(d); return true;
  }
  /** Put it down gently where it is (it drops the last few centimetres). */
  putDown() { this.throwing = null; const b = this.held?.body; if (!b) return false; const v = b.linvel(); this.release({ x: v.x * 0.2, y: Math.min(v.y, 0) * 0.2, z: v.z * 0.2 }); return true; }

  /** Throw what you hold where you are looking (a click): it is drawn back and brought forward first (THROW, by
   *  the kind of thing: throwStyle), and leaves the hand `wind` seconds later (letFly). Returns true if a throw began. */
  throwHeld() {
    if (!this.held || this.throwing) return false;
    const style = throwStyle(this.held), W = THROW[style];
    this.throwing = { t: 0, style, W };
    this.onAct?.('throw', { style, wind: W.wind });
    return true;
  }
  /** The thing leaves the hand: small things fly faster than crates; each turns in the air as its throw turns it. */
  letFly() {
    const T = this.throwing; this.throwing = null;
    if (!this.held) return false;
    const W = T?.W || THROW.overhand, big = twoHanded(this.held), s = big ? CARRY.throwBig : CARRY.throwSmall;
    this.forward(_dir);
    const d = this.release({ x: _dir.x * s, y: _dir.y * s + W.up, z: _dir.z * s });
    d.flying = { by: this, t: 0 };                           // whoever it hits on the way takes it as a blow (Area.update)
    const cos = Math.cos(this.yaw), sin = Math.sin(this.yaw), j = () => (Math.random() - 0.5) * 2;
    // (Overhand: end over end, about the line across you. A flick: flat, about its own upright. A heave: hardly.)
    d.body.setAngvel(T?.style === 'flick' ? { x: j(), y: W.spin, z: j() } : { x: -cos * W.spin + j(), y: j(), z: sin * W.spin + j() }, true);
    if (T?.style === 'overhand' || T?.style === 'bomb') this.kick.vp -= 0.9; else if (T?.style === 'flick') { this.kick.vy -= 0.8; this.kick.vr += 0.5; }
    this.onAct?.('threw', { style: T?.style || 'overhand' });
    return true;
  }

  /** Eye height above the body's middle: PLAYER.eye for a 1.80 m man, and lower or higher with the height chosen in
   *  the character creator (a woman of 1.68 m sees from 11 cm lower; D-065). */
  get eye() { return PLAYER.eye + (this.eyeOffset || 0); }
  setLook(height) { this.eyeOffset = (height - 1.80) * PLAYER.eyeShare; if (this.area) this.syncCamera(); }
  /** The eyes at a measured height above the feet (the made body's own: src/body.js). */
  setEyeHeight(h, scale = 1, armLen = null) { this.eyeOffset = h - PLAYER.halfHeight - PLAYER.radius - PLAYER.eye; this.bodyScale = scale; this.armLen = armLen; if (this.area) this.syncCamera(); }
  /** Lean toward a side: -1 all the way left, 1 all the way right, 0 upright; as far as there is room for your head. */
  lean(side, dt) {
    let want = side; if (want && this.area) {
      const sg = Math.sign(want), rx = Math.cos(this.yaw) * sg, rz = -Math.sin(this.yaw) * sg, hit = this.area.wallAt({ x: this.pos.x, y: this.pos.y + this.eye - this.viewDrop, z: this.pos.z }, { x: rx, y: 0, z: rz }, LEAN.out + LEAN.room);
      if (hit) want = sg * Math.min(Math.abs(want), Math.max(0, hit.dist - LEAN.room) / LEAN.out);
    }
    this.leaning += (want - this.leaning) * Math.min(1, dt * LEAN.ease); if (Math.abs(this.leaning) < 0.004 && !want) this.leaning = 0;
    if (Math.abs(this.leaning) > 0.2) { const o = this.leaning * LEAN.out; (this.leanAt ??= { x: 0, z: 0 }).x = Math.cos(this.yaw) * o; this.leanAt.z = -Math.sin(this.yaw) * o; } else this.leanAt = null;
  }
  syncCamera() {
    const K = this.kick, B = this.bob;
    // (The walking view: down a little at each footfall, across from foot to foot; and the dip of a landing.)
    const less = B.k * (this.armed && this.gun.aiming ? BOB.aiming : 1), a = B.on && !this.sitting && !this.swimming ? B.amp * less : 0;
    const swing = Math.sin(B.t * Math.PI), down = a * BOB.up * 0.5 * (1 - Math.cos(B.t * Math.PI * 2)) + (B.on ? B.land : 0), across = a * BOB.side * swing + this.leaning * LEAN.out, over = -a * BOB.roll * swing + (B.on ? B.lean * less : 0) - this.leaning * LEAN.roll + (this.ear || 0) * 0.24;
    const fwd = K.fwd + (this.ear || 0) * 0.16; this.camera.position.set(this.pos.x - Math.sin(this.yaw) * fwd + Math.cos(this.yaw) * across, this.pos.y + this.eye - K.down - this.viewDrop - down - Math.abs(this.leaning) * LEAN.low, this.pos.z - Math.cos(this.yaw) * fwd - Math.sin(this.yaw) * across);
    const S = this.swayAt; this.camera.rotation.set(this.pitch + K.pitch + S[1], this.yaw + K.yaw + S[0], K.roll + this.lieRoll + S[2] + over + (this.reel?.roll || 0));
  }

  /** Drink in your legs and your eyes (REEL): called as you move, whether you go anywhere or not. */
  reelTick(dt, going) {
    const T = this.tipsy, R = (this.reel ??= { t: Math.random() * 40, k: 0, yaw: 0, pitch: 0, roll: 0, off: 0, next: 4 }), S = Math.sin; R.k += ((T?.k || 0) - R.k) * Math.min(1, dt * 0.8); R.t += dt * (0.75 + 0.35 * R.k);
    if (!T && R.k < 0.01) { this.reel = null; return; }
    const t = R.t, see = R.k ** 1.3 * (this.swayK ?? 1), legs = R.k * (R.k < 0.04 ? 2 : 0.96) + (R.k < 0.04 ? 0 : 0.04);      // (two beers already show in your feet)
    // (Slow circles, never the same twice: two waves that do not keep time with each other.)
    const y = (S(t * 0.83) * 0.62 + S(t * 0.37 + 2) * 0.38) * REEL.yaw * see, p = (S(t * 0.61 + 1) * 0.6 + S(t * 1.13) * 0.4) * REEL.pitch * see, free = this.enabled && !this.sitting && !this.lock && !this.atLock && !this.washing;
    if (free) { this.yaw += y - R.yaw; this.pitch = Math.max(-1.5, Math.min(1.5, this.pitch + p - R.pitch)); } R.yaw = y; R.pitch = p;
    R.roll = (S(t * 0.71 + 0.5) * 0.65 + S(t * 0.29) * 0.35) * REEL.roll * see;
    R.off = (S(t * 1.27) * 0.55 + S(t * 0.53 + 3) * 0.45) * REEL.weave * legs;
    // (And now and then a foot is not where you thought it was.)
    if (going && this.grounded && R.k > REEL.from && !this.dodge && (R.next -= dt) <= 0) {
      R.next = REEL.stumble[0] + Math.random() * REEL.stumble[1] * (1.6 - R.k); const side = Math.random() < 0.5 ? -1 : 1, v = REEL.stumble[2] * R.k * (this.crouched ? 0.5 : 1), c = Math.cos(this.yaw), s = Math.sin(this.yaw);
      this.knockV.x += c * side * v; this.knockV.z += -s * side * v; if (this.swayK ?? 1) { this.kick.vr -= side * 1.1 * R.k; this.kick.vp -= 0.7 * R.k; } this.stumbles = (this.stumbles || 0) + 1; this.onAct?.('stumble');
    }
  }
  /** A hiccup: your head gives a little jump. */
  hiccup() { this.kick.vp += 0.55; this.kick.vr += (Math.random() - 0.5) * 0.3; }

  /** What the view does in a fight (it never moves your aim): it leans into your own blows and dips to a low
   *  target, and is knocked about by blows you take, on springs that bring it back. */
  viewTick(dt) {
    const K = this.kick;
    // (The springs are worked in steps of a 120th of a second at most. Taken a whole slow frame at a time they do not
    // settle but grow: below about twelve frames a second the view was thrown about more and more after one blow.)
    for (let left = dt; left > 1e-6; left -= VIEW_STEP) {
      const h = Math.min(left, VIEW_STEP);
      for (const [x, v] of [['pitch', 'vp'], ['yaw', 'vy'], ['roll', 'vr']]) { K[v] += (-170 * K[x] - 16 * K[v]) * h; K[x] += K[v] * h; }
    }
    let fwd = 0, down = this.dodge ? 0.1 * Math.sin(Math.PI * Math.min(1, this.dodge.t / this.dodge.dur)) : 0;
    const P = this.punchView;
    if (P) {
      P.t += dt;
      const q = P.t / P.at, c = 0.42, v = Math.max(0, (q - c) / (1 - c)), late = Math.max(0, P.t - P.at - SWAY.hold), u = q < 1 ? v ** 1.4 : 1 - ease(late / P.back);
      fwd = P.lean * u - (q < 1 ? SWAY.draw * this.sway * Math.sin(Math.PI * Math.min(1, q / 0.75)) : 0); down += P.dip * u;
      // (Your eyes go with it: the way it is drawn back first, then round with it as it comes, and back.)
      const [w, h] = P.go, S = this.swayAt;
      for (let i = 0; i < 3; i++) { const sg = i === 1 ? 1 : P.sg, a = w[i] * sg * P.k * this.sway, b = h[i] * sg * P.k * this.sway; S[i] = q < c ? P.from[i] + (a - P.from[i]) * (1 - (1 - q / c) ** 2) : q < 1 ? a + (b - a) * v ** 1.4 : b * u; }
      if (late >= P.back) this.punchView = null;
    } else for (let i = 0; i < 3; i++) this.swayAt[i] *= Math.max(0, 1 - dt * 12);
    K.fwd = P ? fwd : this.picking ? K.fwd + ((this.picking.leaving ? 0 : 0.19) - K.fwd) * Math.min(1, dt * 7) : this.atLock ? K.fwd + ((this.atLock.phase === 'out' ? 0 : PICK[this.atLock.kind].lean) - K.fwd) * Math.min(1, dt * 7) : this.opening ? K.fwd + (CHEST.lean[this.opening.open ? 0 : 1] * this.opening.w - K.fwd) * Math.min(1, dt * 9) : this.washing && !this.sitting ? K.fwd + ((this.washing.off ? 0 : WASH.lean[this.washing.kind] || 0) - K.fwd) * Math.min(1, dt * 6) : K.fwd * Math.max(0, 1 - dt * 16);      // (picking: leaning in, for an arm to go down past somebody's hip)
    K.down += (down - K.down) * Math.min(1, dt * 22);
    // (The dip of a landing: down quickly and back more slowly, the same at any frame rate.)
    { const B = this.bob; if (B.landD) { B.landT += dt; const u = B.landT / BOB.landIn; B.land = B.landD * u * Math.exp(1 - u); if (u > 9) { B.landD = 0; B.land = 0; } } }
    // (Down on the ground your eyes are near it and your view lies over; hitting somebody who is lying there, you are on a knee beside them.)
    const D = this.down, lying = D && !D.rising, L = this.lock;
    this.stoop = !!this.kneel && !D;
    // (Your legs go: down, and over on your side. Being sick: bent over, looking at the ground.)
    const Z = this.slump; if (Z) Z.t += dt; const sink = Z ? ease(Math.min(1, Z.t / REEL.slump.secs)) : 0;
    // (Your head goes down, and comes up again to where you were looking.)
    if (this.sick) { const J = this.sick; J.looked ??= Math.max(-0.45, Math.min(0.3, this.pitch)); this.pitch += ((J.off ? J.looked : REEL.sick.pitch) - this.pitch) * Math.min(1, dt * (J.off ? 4 : 5)); }
    const drop = Z ? REEL.slump.drop * sink : this.sick && !this.sick.off ? REEL.sick.drop : this.takedown?.eyeY != null && this.takedown.phase === 'hold' ? this.pos.y + this.eye - this.takedown.eyeY : lying ? FALL.drop : this.tripping && this.tripping.t < TRIP.secs * 0.7 ? TRIP.low : this.binding?.leg ? BIND.low : this.stoop ? GROUND.drop : this.atLock && this.atLock.phase !== 'out' ? PICK[this.atLock.kind].low : this.opening ? CHEST.low[this.opening.open ? 0 : 1] : this.washing && !this.sitting ? (this.washing.off ? 0 : WASH.low[this.washing.kind] || 0) : this.crouched && !this.sitting && !this.swimming ? SNEAK.drop : this.dragging && !this.tow?.sea ? DRAG.drop + (this.tow?.dip || 0) : 0;
    if (this.rousing > 0) this.rousing -= dt;      // (coming round: up off the ground slowly)
    this.viewDrop += (drop - this.viewDrop) * Math.min(1, dt * (lying ? 7 : D ? 4.5 : this.rousing > 0 ? 1.7 : 9));
    // (Your ear to a door: src/listen.js.)
    this.ear = (this.ear || 0) + ((this.earTo || 0) - (this.ear || 0)) * Math.min(1, dt * 7);
    this.lieRoll += ((lying ? D.side * FALL.roll : Z ? Z.side * REEL.slump.roll * sink : 0) - this.lieRoll) * Math.min(1, dt * (lying ? 7 : this.rousing > 0 ? 1.5 : 5));
  }
  /** Your view goes with what your arms have just done to somebody's neck (src/takedown.js): round to the right a little, and over. */
  wrench(power = 1) { const K = this.kick; K.vy -= 1.1 * power; K.vr -= 1.5 * power; K.vp -= 0.7 * power; }
  /** Knock the view: from the direction of whoever hit you (the world's x and z), as hard as `power` (0..1). */
  jolt(fromX, fromZ, power) {
    const K = this.kick, fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const d = Math.hypot(fromX, fromZ) || 1, ahead = (fromX * fx + fromZ * fz) / d, side = (fromX * rx + fromZ * rz) / d;
    K.vp += (2.2 * ahead + 0.6) * power; K.vr += -3.2 * side * power; K.vy += 1.4 * side * power;
  }

  /** Shove whatever loose object is in front of the crosshair. */
  shove() {
    if (!this.area) return false;
    this.forward(_dir);
    this.onAct?.('shove');                                   // the arms push whether or not anything is there
    tire(this, ATTACKS.shove);
    // Someone in front of you is pushed back a step (no harm done, by the shared rules); a hanging thing swings.
    const who = targetAlong(this.area.fighters(), this, this.camera.position, _dir, ATTACKS.shove.reach);
    if (who) { const res = strike(this, who, ATTACKS.shove); who.onStruck?.(res, this); this.lastShove = { who, res }; this.onImpact?.(res, who, 'shove'); return true; }
    if (this.area.pokeSwinger?.(this.camera.position, _dir, 1.5, 2.6)) return true;
    if (this.area.pokeGood?.(this.camera.position, _dir, 1.5, 2.2)) return true;          // (a bottle off a shelf, D-108)
    const ray = new RAPIER.Ray(this.camera.position, _dir);
    const hit = this.area.world.castRay(ray, 3.5, true, undefined, undefined, this.collider);
    const body = hit?.collider.parent();
    this.area.looseOf(body, true);
    if (!body || !body.isDynamic()) return false;
    const f = 6 * body.mass();
    body.applyImpulse({ x: _dir.x * f, y: (_dir.y + 0.35) * f, z: _dir.z * f }, true);
    return true;
  }

  // --- a fighter (src/combat.js): the same sheet and the same sum as a townsperson or a creature ---
  fightPos(out) { out.copy(this.pos); if (this.down && !this.down.rising) out.y -= 0.6; return out; }
  /** Down on the ground you are low (others swing down at you, as at an animal) and cannot get out of the way. */
  get fightTall() { return this.down && !this.down.rising ? 0.3 : 0.85; }
  get helpless() { return !!this.down; }
  /**
   * Knocked off your feet (FALL): your eyes go to the ground and you can do nothing but look about until you are
   * up. Getting up comes by itself, slowly, and faster with each press of Space (or A); both are slower the less
   * stamina you have. Whatever was in your hands is dropped. by: whoever did it (your view lies over away from them).
   */
  knockDown(by = null) {
    if (this.down || !this.area || this.gone || this.sitting || this.swimming || this.vaulting || this.ladder || !this.sheet?.alive) return false;
    this.kneel = null;
    const b = by?.fightPos?.(_c);
    // (Which way you go over: away from the side the blow came from.)
    const side = b ? ((b.x - this.pos.x) * Math.cos(this.yaw) - (b.z - this.pos.z) * Math.sin(this.yaw) > 0 ? 1 : -1) : (Math.random() < 0.5 ? 1 : -1);
    this.down = { t: 0, up: 0, taps: 0, rising: 0, side };
    this.blow = null; this.step = null; this.charging = false; this.guarding = false; this.dodge = null; this.chain.length = 0; this.vel.set(0, 0);
    if (this.held) this.putDown();
    this.onDown?.(true, by);
    return true;
  }
  /**
   * Nola's Trick (D-161): somebody you are fighting, or have locked on to, and near enough to get a foot behind. who: that one and nobody else (src/lessons.js, before you have it).
   */
  tripAt(who = null) {
    if (!(who || this.sheet?.perk('nola')) || !this.canFight || !this.grounded || this.swimming || this.sitting || this.held || this.dragging || this.tripping || this.tripCool > 0 || this.crouched) return null;
    const ok = (n) => n?.agent && !n.kindName && !n.gone && !n.untouchable && !n.lying && !n.swim && n.sheet.alive && this.facing(n, TRIP.reach, 0.75); if (who) return ok(who) ? who : null; if (!this.fistsUp) return null;
    if (this.lock) return ok(this.lock) ? this.lock : null; return this.area.npcs.filter((n) => n.foe === this && (n.state === 'fight' || n.state === 'hit') && ok(n)).sort((a, b) => a.obj.position.distanceToSquared(this.pos) - b.obj.position.distanceToSquared(this.pos))[0] || null;
  }
  trip(who = null) {
    const n = this.tripAt(who); if (!n) return false; if (this.sheet.stamina <= 0) { this.onTired?.('punch'); return false; }
    this.sheet.spend(TRIP.breath); this.tripping = { t: 0, who: n, done: false }; this.tripCool = TRIP.cool; this.blow = null; const o = n.obj.position, dx = o.x - this.pos.x, dz = o.z - this.pos.z, d = Math.hypot(dx, dz) || 1; if (d > TRIP.close + 0.02) this.step = { x: dx / d, z: dz / d, len: d - TRIP.close, t: 0, dur: TRIP.at * 0.92, wait: 0 };
    this.charging = false; this.guarding = false; this.kick.vp -= 1.6; this.onAct?.('trip', n); return true;
  }
  tripTick(dt) {
    if (this.tripCool > 0) this.tripCool -= dt; const T = this.tripping; if (!T) return; if (this.down || this.gone) { this.tripping = null; return; } T.t += dt; if (T.t > TRIP.secs) { this.tripping = null; return; }
    if (T.done || T.t < TRIP.at) return; T.done = true; const n = T.who; if (n.gone || n.lying || !this.facing(n, TRIP.reach + 0.35, 1.1)) { T.missed = true; return; }
    const res = { hit: true, damage: 0, limb: null, down: false, attack: 'trip', heavy: false, dodged: false, parried: false, blocked: false, broke: false, stagger: 1, push: 0.15, floored: true, side: null, turn: 0, opened: false, weapon: null, blade: false, gore: 0, lethal: false };
    n.onStruck?.(res, this); this.sheet.use('melee', 'blow'); this.chain.length = 0; if (!n.lesson) this.onBlow?.(res, n); this.onTrip?.(res, n); this.lastPunch = { who: n, res, kind: 'trip' };
  }
  /** Each frame while you are down: getting up, by itself and by `pressed` (Space or A went down this frame). */
  downTick(dt, pressed) {
    if (this.downSpare > 0) this.downSpare -= dt; this.tripTick(dt);
    const D = this.down; if (!D) return;
    D.t += dt;
    if (D.rising) { if ((D.rising -= dt) <= 0) { this.down = null; this.downSpare = FALL.spare; this.onDown?.(false, null); } return; }
    const k = (FALL.weak + (1 - FALL.weak) * (this.sheet?.fresh ?? 1)) * (this.sheet?.perk('upnatem') ? PERK.upnatem : 1), q = this.sheet?.perk('upnatem') ? PERK.upnatem : 1;
    if (pressed) { D.taps++; D.up += FALL.tap * k; this.onAct?.('struggle'); }
    D.up = Math.min(1, D.up + FALL.own * k * dt);
    if (D.up >= 1 && D.t >= FALL.least / q) { D.rising = FALL.rise / q; this.onAct?.('getUp'); }
  }
  /** A blow was thrown at you (it has already been taken off your health if it landed). */
  onStruck(res, by) {
    if (res.hit) this.getUp();                                    // (hit while you kneel over somebody: you are up again)
    if (res.shot && res.hit) { this.kick.vp -= 3; this.blow = null; this.charging = false; }      // a round knocks the breath out of whatever you were doing
    // What landed shoves you back and knocks your view; what your guard took only jars it.
    const b = by?.fightPos?.(_c);
    if (b && res.hit) {
      const dx = this.pos.x - b.x, dz = this.pos.z - b.z, d = Math.hypot(dx, dz) || 1, push = res.push || 0;
      this.knockV.x += dx / d * push * 9; this.knockV.z += dz / d * push * 9;
      this.jolt(b.x - this.pos.x, b.z - this.pos.z, res.blocked ? 0.25 : res.heavy ? 1 : 0.55);
      // Something low has hold of you: your head goes down to it for a moment, so you see what bit you.
      if (!res.blocked && (by.fightTall ?? 1) < 0.6) this.kick.vp -= 2.4;
      if (res.stagger > 0.4) { this.blow = null; this.step = null; this.charging = false; }
      if (!res.blocked) this.chain.length = 0;                   // a blow that lands on you ends your run of blows
    }
    // Now and then a blow that lands clean puts you on the ground (FALL): more often a heavy one, and more often
    // the less breath you have left.
    if (b && res.hit && !res.blocked && !this.down && this.downSpare <= 0 && this.grounded && this.sheet?.alive) {
      const base = res.shot ? FALL.shot : res.attack === 'bite' ? FALL.bite : res.heavy ? FALL.heavy : FALL.light;
      if ((this.fallRnd || Math.random)() < base * (1 + FALL.tired * (1 - this.sheet.fresh)) && this.knockDown(by)) res.flooredYou = true;
    }
    if (res.parried) this.parried(res, by);
    // (Gus's Way: now and then what they came at you with goes flying out of their hand. D-161.)
    if (res.parried && res.weapon && by?.wields && by.letGoOf && this.sheet?.perk('gus') && (this.gusRnd || Math.random)() < TRIP.gus) { const kind = by.wields, d = by.letGoOf(); this.onAct?.('disarm', { by, kind, d }); }
    // Someone has come at you while your fists are up: your eyes go to them.
    if (b && by.sheet && !this.lock && this.fistsUp && this.lockHold <= 0) this.lockOn(by);
    this.onHurt?.(res, by);
  }

  // --- Senses (src/senses.js): which way you face, as everyone's facing is told ---
  get facing() { return this.yaw + Math.PI; }
  /** Crouch or stand (C). Crouched you sneak: slower, lower, quieter, harder to see. */
  crouch(on = !this.crouched) { this.crouched = !!on && !this.sitting && !this.swimming; return this.crouched; }

  // --- The guns (step 5b, D-080; nine of them since D-142: the sums are GUNS and shoot in src/combat.js, how each is held and worked is src/guns.js) ---
  /** The guns you have, in the order the wheel first puts them. */
  get guns() { return GUN_KINDS.filter((k) => this.sheet?.count(GUNS[k].item)); }
  /** Draw one (`kind`: the last you had out, or else the first you have; it takes your hands: no fists, nothing carried), or put it away. */
  draw(on = !this.armed, kind = null) {
    if (!on) return this.holster();
    if (!this.canFight) return false; const G = this.gun, k = [kind, G.kind, this.guns[0]].find((x) => x && this.sheet.count(GUNS[x].item)); if (!k || (kind && k !== kind)) return false;
    if (this.armed && k === G.kind) return true; G.aiming = false; G.reloading = 0; G.load = null; if (k !== G.kind) { G.kind = k; G.cool = 0; }
    this.armed = true; this.guarding = false; this.charging = false; this.blow = null; this.unlock(); G.first = true;
    this.onGun?.('draw');
    return true;
  }
  holster() { if (!this.armed) return false; this.armed = false; this.gun.aiming = false; this.gun.reloading = 0; this.gun.load = null; this.onGun?.('holster'); return false; }
  aimGun(on) { this.gun.aiming = !!on && this.armed && this.gun.reloading <= 0; return this.gun.aiming; }
  /** How worn the gun you have out is (src/wear.js): 0 as good as new, 1 beat up, 2 badly. (Matt's card, Dec 26: "Misses more, then clicks".) */
  get gunState() { const key = usedKey(this.sheet, this.gun.kind); return key ? stateOf(key) : 0; }
  /** Fire: the round goes where the barrel points, strayed by the gun's spread (less aimed, more on the move, less with Guns skill, more from a worn
   *  gun), and stops in the first thing it meets; a shotgun's pellets each go their own way. Returns what it met, or false if it did not fire. */
  fire() {
    const G = this.gun, R = GUNS[G.kind];
    if (!this.armed || !this.canFight || G.cool > 0) return false;
    // (Loading a round at a time: the trigger stops it there, and it goes off as soon as the gun is shut.)
    if (G.reloading > 0) { const L = G.load; if (L && G.loaded > 0 && !L.fire) { L.fire = true; L.n = L.done; const e = L.before + L.n * L.each; if (L.t > e) L.t = e; L.total = e + L.after; } return false; }
    if (G.loaded <= 0) { G.cool = 0.25; this.onGun?.('empty'); return false; }
    const worn = this.gunState, D = GUNHAND.dud;
    if (Math.random() < (R.dud || 0) + (worn > 1 ? D : 0)) { G.cool = 0.4; this.onGun?.('dud'); return false; }      // (it only clicks: the round is still in it)
    G.loaded--; G.cool = R.every;
    // (What you have picked up about shooting: src/perks.js. A charge of shot still spreads as wide as its own barrel sends it.)
    const S = this.sheet, has = (k) => S.perk(k), low = has('seated') && this.crouched, W = has('gentlyused') ? GUNHAND.worn[0] : GUNHAND.worn[worn], sure = has('firstcome') && G.first; G.first = false;
    const stray = sure ? (R.pellets ? R.spread[1] : 0) : (G.aiming ? R.spread[1] : R.spread[0]) * W[0] * (1 + this.speed * GUNHAND.moving * (has('moving') ? PERK.moving : 1)) * (1.5 - S.skills.guns / 100) * (low && !R.pellets ? PERK.seated[1] : 1) + W[1] + S.aimShake * (low ? PERK.seated[0] : 1); this.lastStray = stray;
    // (Who sees it fired is asked now, before the round lands and the noise goes out: a shot sends whoever hears
    // it running, and someone already up off their bench and turning is no longer looking at you. D-093.)
    const saw = this.area.witnesses ? this.area.witnesses() : null, cam = this.camera.position, all = [];
    for (let i = 0; i < (R.pellets || 1); i++) {
      this.forward(_dir); const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * stray, cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
      _dir.x += (cy * Math.cos(a) * r); _dir.z += (-sy * Math.cos(a) * r); _dir.y += Math.sin(a) * r; _dir.normalize();
      const m = this.area.shoot(cam, _dir, R, this); m.dir = { x: _dir.x, y: _dir.y, z: _dir.z }; all.push(m);
    }
    const met = R.pellets ? this.pellets(all, R) : all[0]; met.saw = saw; met.kind = G.kind; met.range = R.range; met.all = all;
    for (const m of [met, ...(met.also || [])]) this.hitBy(m, R);
    this.kick.vp += GUNHAND.kick * (HELD[G.kind].jolt ?? 1); this.kick.vy += (Math.random() - 0.5) * 2;
    // (A flare sent up over the town is something to look at, not to run from: src/flare.js.)
    met.sky = !!R.burns && !met.who && met.dist >= R.range - 0.5 && met.dir.y > 0.3;
    this.area.noise(this.pos, R.loud, this, met.sky ? 'flare' : 'shot');
    this.lastShot = met;
    this.onGun?.('fire', met);
    return met;
  }
  /** A shotgun's pellets, put together: what each person took of them. The one with the most in them, or what the first of them met; `also`: anybody else. */
  pellets(all, R) {
    const by = new Map(); for (const m of all) if (m.who) (by.get(m.who) || by.set(m.who, []).get(m.who)).push(m);
    const list = [...by.values()].map((L) => {
      const parts = {}; let sum = 0; for (const m of L) { parts[m.part] = (parts[m.part] || 0) + 1; const [lo, hi] = R.damage; sum += (lo + (hi - lo) * Math.random()) * (m.part === 'head' ? R.head : m.part === 'body' ? 1 : R.limb) * (1 - 0.45 * m.dist / R.range); }
      // (Where it is said to have hit them: where the most of it went, the head and a limb counting for a little more.)
      const part = Object.keys(parts).sort((a, b) => parts[b] * (b === 'body' ? 1 : 1.3) - parts[a] * (a === 'body' ? 1 : 1.3))[0], m = L.find((x) => x.part === part);
      return Object.assign(m, { sum, parts, hits: L.length, points: L.map((x) => ({ x: x.point.x, y: x.point.y, z: x.point.z, part: x.part })) });
    }).sort((a, b) => b.hits - a.hits);
    const met = list[0] || all[0]; met.also = list.slice(1); return met;
  }
  /** What a round (or a charge of shot) did to whoever it met. */
  hitBy(met, R) {
    if (!met.who) return; const near = R.pellets ? met.dist <= R.close : null, more = R.pellets ? { pellets: met.hits, near, parts: met.parts, points: met.points } : {};
    // (A dead body takes no more harm, but it bleeds and can come apart: src/gore.js through the area's onWound.)
    // (Somebody lying badly hurt, awake: it is a killing like any other. D-138.)
    if (met.corpse && met.who.hurt) { met.corpse = false; met.res = { hit: true, shot: true, damage: met.who.sheet.health, down: true, lethal: true, onHurt: true, gore: R.gore || 0, part: met.part, at: met.point, push: 0, ...more }; this.area.onWound?.(met.who, met.res, this); met.who.lastHurtBy = this; met.who.die(this); }
    else if (met.corpse) { met.res = { hit: true, shot: true, corpse: true, damage: 0, gore: R.gore || 0, part: met.part, at: met.point, ...more }; this.area.onWound?.(met.who, met.res, this); if (met.who.sheet?.alive) met.who.sheet.health = 0; }   // (lying alive with a leg off: this finishes them)
    else { met.res = Object.assign(shoot(this, met.who, met.sum != null ? { ...R, damage: [met.sum, met.sum], head: 1, limb: 1 } : R, met.part), more); met.res.at = met.point; if (met.leg) met.res.leg = met.leg; met.who.onStruck?.(met.res, this); }
  }
  /** Start loading the gun from the rounds in your pack: all of it in one go, or a round at a time (`each`), which the trigger stops. */
  reload() {
    const G = this.gun, R = GUNS[G.kind];
    if (!this.armed || G.reloading > 0 || G.loaded >= R.chamber || (R.work && G.cool > 0)) return false;
    const have = this.sheet.count(R.rounds); if (!have) { this.onGun?.('norounds'); return false; }
    if (this.leftHeld) this.putDown();                           // (it takes both hands: the lantern is set down, D-133)
    const n = Math.min(R.chamber - G.loaded, have); G.aiming = false;
    if (R.each) { const before = R.reload * 0.5, after = R.reload * 0.5; G.load = { t: 0, n, done: 0, each: R.each, before, after, total: before + n * R.each + after }; G.reloading = G.load.total; } else G.reloading = R.reload;
    this.onGun?.('reload', n);
    return true;
  }
  /** Loading a round at a time: each is in the gun as your fingers put it there. */
  loadTick(dt) {
    const G = this.gun, L = G.load, R = GUNS[G.kind]; L.t += dt; G.reloading = Math.max(1e-3, L.total - L.t);
    while (L.done < L.n && L.t >= L.before + (L.done + 0.8) * L.each) { L.done++; if (!this.sheet.remove(R.rounds, 1)) { L.n = L.done; L.total = Math.min(L.total, L.t + L.after); break; } G.loaded++; this.onGun?.('fed'); }
    if (L.t < L.total) return; const go = L.fire; G.load = null; G.reloading = 0; G.cool = 0; this.onGun?.('loaded'); if (go) this.fire();
  }
  finishReload() {
    const G = this.gun, R = GUNS[G.kind], n = Math.min(R.chamber - G.loaded, this.sheet.count(R.rounds));
    G.reloading = 0; if (n > 0) { this.sheet.remove(R.rounds, n); G.loaded += n; }
    this.onGun?.('loaded');
  }
  /** Someone has their gun on you and will fire in `time` seconds (the warning you get). */
  onAimedAt(by, time) { this.onGun?.('aimedAt', { by, time }); }

  /** True when your hands and feet are free to fight. */
  get canFight() { return !!this.area && !this.gone && !this.takedown && !this.sitting && !this.swimming && !this.vaulting && !this.ladder && (!this.held || this.leftHeld) && !this.dragging && !this.down && !!this.sheet?.alive; }
  /** Whether you have a pry bar with you. */
  /** What there is in your pack to fight with, by its name in WEAPONS. */
  get arms() { return HAND_WEAPONS.filter((k) => this.sheet?.count(WEAPONS[k].item)); }
  get hasBar() { return this.arms.length > 0; }
  /** What is in your hand does this share of its harm, for how worn it is (src/wear.js, D-141). */
  get keen() { const k = this.wields, key = k && k !== 'limb' ? usedKey(this.sheet, k) : null; return key ? keenOf(key) : 1; }
  /** What is in your right hand to fight with, raised: 'pry_bar', or null (your fists, or nothing raised). */
  get wields() { return !this.fistsUp || this.armed ? null : this.club ? 'limb' : this.wield && this.sheet?.count(WEAPONS[this.wield]?.item) ? this.wield : null; }
  /**
   * The arm or the leg you are carrying, up as a club (D-137), held by the wrist or the ankle; and down again: back in your hand as a thing carried, or on
   * the ground if it cannot be. While it is up it is no loose thing of the place, so it can hit nobody by itself.
   */
  clubUp() {
    const d = this.held, H = d?.mesh.userData.hold; if (!d?.gore || !H?.tilt || this.club || this.armed) return false; const keep = d.onRemove; d.onRemove = null; this.held = null; this.leftHeld = false; this.throwing = null; this.area.removeLoose(d);
    this.club = { mesh: d.mesh, keep, half: d.half, name: d.mesh.name, at: H.at, long: H.at[1] + d.half[1] }; return true;
  }
  clubDown(hold = true) {
    const C = this.club; if (!C) return false; this.club = null; const A = this.area, f = this.forward(new THREE.Vector3()); C.mesh.removeFromParent(); C.mesh.visible = true; C.mesh.quaternion.identity(); C.mesh.scale.setScalar(1);
    const d = A._addDynamic(`${C.name}-${Date.now() % 100000}c`, C.mesh, C.half, [this.pos.x + f.x * 0.45, this.camera.position.y - 0.35, this.pos.z + f.z * 0.45], { density: 0.9 }); d.gore = true; d.onRemove = C.keep; A.onLimbBack?.(d); if (hold) this.pickUp(d); return d;
  }

  /** Throw a punch (fists up, a click): the arm goes out now and the blow lands a moment later. */
  punch() { return this.attack('light'); }

  // --- Lock-on and where a blow is aimed (D-077) ---
  /** Move the aim of your next blow (dx right, dy down: mouse movement, scaled), kept inside a circle. */
  aimBy(dx, dy) {
    const a = this.aim; a.x += dx; a.y += dy; this.aimT = 0;
    const l = Math.hypot(a.x, a.y); if (l > 1) { a.x /= l; a.y /= l; }
  }
  /** Where your next blow goes: 'head' (straight, or down on them with something in your hand), 'left', 'right' or 'body': the
   *  way you last flicked (`pick`), locked on or not, near enough to reach anybody or not. */
  get side() {
    const a = this.aim; if (Math.hypot(a.x, a.y) < LOCK.pick) return this.pick;
    return Math.abs(a.x) >= Math.abs(a.y) ? (a.x < 0 ? 'left' : 'right') : a.y > 0 ? 'body' : 'head';
  }
  /** Hold your view on `who` (a fighter). */
  lockOn(who) {
    if (!who?.sheet?.alive || who === this || this.lock === who) return !!who && this.lock === who;
    this.lock = who; this.aim.x = this.aim.y = 0; this.ranFor = 0;
    this.onLock?.(who);
    return true;
  }
  /** Let go of the lock (byHand: for a moment after, being hit does not take hold again). */
  unlock(byHand = false) {
    if (!this.lock) return;
    this.lock = null; this.aim.x = this.aim.y = 0; this.chain.length = 0; if (byHand) this.lockHold = LOCK.hold;
    this.onLock?.(null);
  }
  /** The lock key: let go if you are locked on; otherwise take hold of whoever you are looking at (or, with nobody
   *  in the middle of your view, the nearest person or animal in front of you). */
  toggleLock() {
    if (this.lock) { this.unlock(true); return false; }
    if (!this.canFight) return false;
    this.forward(_dir);
    let who = targetAlong(this.area.fighters(), this, this.camera.position, _dir, LOCK.reach), best = 0.8;
    if (!who) for (const f of this.area.fighters()) {
      if (f === this || !f.sheet?.alive || !inReach(this, f, LOCK.reach)) continue;
      const c = f.fightPos(_c), dx = c.x - this.pos.x, dz = c.z - this.pos.z, d = Math.hypot(dx, dz) || 1;
      const ahead = (dx * -Math.sin(this.yaw) + dz * -Math.cos(this.yaw)) / d;
      if (ahead > best) { best = ahead; who = f; }
    }
    return who ? this.lockOn(who) : false;
  }
  /** Whoever you were fighting is out of it: hold on the next one who is fighting you, if they are near and before you. */
  lockNext() {
    this.unlock(); if (!this.fistsUp || !this.canFight) return;
    let best = null, near = LOCK.next;
    for (const n of this.area.npcs) {
      if (n.state !== 'fight' || n.foe !== this || !n.sheet?.alive) continue;
      const c = n.fightPos(_c), dx = c.x - this.pos.x, dz = c.z - this.pos.z, d = Math.hypot(dx, dz);
      if (d < near && (dx * -Math.sin(this.yaw) + dz * -Math.cos(this.yaw)) / (d || 1) > 0.2) { near = d; best = n; }
    }
    if (best) this.lockOn(best);
  }
  /** Each frame: the lock lets go when there is nobody left to hold, and otherwise brings your view round to them. */
  lockTick(dt) {
    if (this.lockHold > 0) this.lockHold -= dt;
    const who = this.lock; if (!who || this.kneel) return;
    const c = who.fightPos(_c), dx = c.x - this.pos.x, dz = c.z - this.pos.z, flat = Math.hypot(dx, dz);
    if (who.state === 'down' || who.limpNow || (who.state === 'flee' && flat > 3)) { this.lockNext(); return; }       // (out of it: on to whoever else is coming at you, or your view is your own again)
    if (!who.sheet?.alive || who.gone || flat > LOCK.far || !(this.fistsUp || this.down) || !(this.canFight || this.down) || !(this.area.npcs.includes(who) || this.area.creatures.includes(who))) { this.unlock(); return; }
    if (flat < 0.05) return;
    const lies = (who.fightTall ?? 1) < 0.6 && !who.kindName, over = lies ? Math.max(0, Math.min(1, (flat - LOCK.under[0]) / (LOCK.under[1] - LOCK.under[0]))) : 1;
    const k = Math.min(1, dt * LOCK.turn) * over, wantYaw = Math.atan2(-dx, -dz);
    this.yaw += Math.atan2(Math.sin(wantYaw - this.yaw), Math.cos(wantYaw - this.yaw)) * k;
    // (Eyes on their collar: just under their face, so a person's head and shoulders fill the middle of the view
    // and a dog's back does. `height` is a share of half their height, above their middle.)
    const wantPitch = Math.atan2((who.begs ? who.headAt(_c).y + 0.05 : c.y + (who.fightTall ?? 0.5) * LOCK.height) - (this.pos.y + this.eye), flat);
    this.pitch += (Math.max(-1.2, Math.min(1.2, wantPitch)) - this.pitch) * k;
  }

  /**
   * Start a blow: 'light' (a jab, left then right) or 'heavy' (the right, with your weight behind it). The fist is
   * sent to the body of whoever is in front of you within the blow's reach, you step in by what the arm lacks, and
   * the blow lands `windup` seconds later (landPunch). With nobody there it goes straight out, or at a hanging
   * sign or a loose thing in front of you. Locked on, it goes where you aim it (side: a key of SIDES): straight at
   * the head, round from the left or the right, or into the body. Throwing it costs stamina, landed or not.
   */
  attack(kind = 'light', side = this.side) {
    if (!this.canFight || this.punchCool > 0 || this.dodge || this.armed) return false;
    const W = WEAPONS[this.wields] || WEAPONS.fists, bar = this.wields, A = blowOf(W, kind, side), heavy = !!A.heavy, far = bar ? armOf(bar).from : 0;
    // (With nothing left you can still throw a light one, weakly; a heavy blow needs something behind it.)
    if (heavy && this.sheet.stamina <= 0) { this.onTired?.('heavy'); return false; }
    const S = SIDES[side] || SIDES.head, q = quick(this); let windup = (A.windup + S.windup) * q; this.pick = side; this.step = null;
    this.guarding = false; this.charging = false; const back = this.answer ? ANSWER * (this.sheet.perk('sender') ? PERK.sender : 1) : 1; windup *= back;
    this.punchCool = (A.cooldown + S.windup) * q * [1, 1.25, 1.6][this.sheet.hurtArms] * (back < ANSWER ? PERK.sender : 1);       // hurt arms are slower
    // Left, right, left; a heavy blow is the right; a hook is the hand of its own side.
    // (With one hand on a lantern, every blow is the right's; a bar always is.)
    this.punchSide = bar || this.leftHeld ? 1 : S.hand || (heavy ? 1 : -this.punchSide);
    tire(this, A);
    const cam = this.camera.position; this.forward(_dir);
    { const low = this.lyingAt(_dir, A.reach); if (low) return this.groundBlow(low, { A, S, kind, side, bar, heavy, windup }); if (this.kneel) this.getUp(); }
    let who = targetAlong(this.area.fighters(), this, cam, _dir, A.reach) || this.nearBlow(_dir, A.reach + LOCK.close);
    // (Locked on, the blow is for the one you are locked to even while your view is still coming round to them.)
    // (And from a little further off: you step in to reach them.)
    const held = !!this.lock && !this.lock.untouchable; if (!who && held && inReach(this, this.lock, A.reach + LOCK.close)) who = this.lock;
    let at = null, dip = 0, stepIn = 0, lean = (bar ? BARHAND.lean : MELEE.lean)[heavy ? 1 : 0] * this.sway;      // how far your head goes down and forward with the blow
    // (A body with shorter arms than the tallest leans that much further in, so its fist gets as near from the same step.)
    const short = Math.max(0, Math.min(MELEE.leanMore, MELEE.armLong - (this.armLen ?? MELEE.armLong)));
    lean += short; if (this.club && bar) lean += Math.max(0, 0.385 - this.club.long) * 0.8;
    if (who) {
      if (this.fistsUp) this.lockOn(who);
      at = this.markOn(who, side, !!bar);
      // The step in, for what the arm lacks; and the dip of the shoulders to something low (a dog).
      // (To something low you stoop: your head and shoulders go down and forward with the fist.)
      const flat = Math.hypot(at.x - cam.x, at.z - cam.z), drop = cam.y - at.y;
      dip = Math.max(0, Math.min(0.6, drop - 0.5)); lean += 0.45 * dip;
      const lack = Math.hypot(Math.max(0, flat - lean), Math.max(0, drop - dip - 0.2)) - ((bar ? far : MELEE.reach) - short);
      const stepBy = Math.max(0, Math.min(A.lunge + (this.lock === who ? LOCK.close : 0), lack));
      // (From further off it takes that much longer to get there.)
      windup += Math.max(0, stepBy - 0.35) * MELEE.far; stepIn = stepBy;
      if (stepBy > 0.02) this.step = { x: (at.x - cam.x) / (flat || 1), z: (at.z - cam.z) / (flat || 1), len: stepBy, t: 0, dur: windup * 0.94, wait: 0.26 };
      who.onAttackComing?.(this, A, windup, side);
    } else at = this.area.pokePoint?.(cam, _dir, MELEE.arm + 0.35) || null;
    // The last blow of a combination (the blows before it landed clean, in order, and this one is the right one).
    const combo = who && this.lock === who ? comboFor(this.chain, side, (c) => this.sheet.perk(c.perk)) : null;
    this.blow = { t: windup, attack: A, who, kind, side: this.punchSide, dir: (this.lock === who && who) || bar || side !== 'head' ? side : null, combo, stepIn, way: this.step && { x: this.step.x, z: this.step.z } };
    this.punchView = { t: 0, at: windup, back: SWAY.back[heavy ? 1 : 0], lean, dip, go: SWAY[bar ? 'bar' + ({ left: 'Left', right: 'Right', body: 'Body' }[side] || 'Head') : S.hand ? 'hook' : side === 'body' ? 'body' : 'head'], sg: bar ? 1 : this.punchSide, k: heavy ? SWAY.heavy : 1, from: [...this.swayAt] };
    this.onAct?.('punch', { side: this.punchSide, at, heavy, windup, swing: this.blow.dir, bar: !!bar });
    this.aim.x = this.aim.y = 0;
    return true;
  }

  /** Whether somebody within `far` metres is in front of you, give or take `off` radians. */
  facing(n, far, off) { const c = n.obj.position, dx = c.x - this.pos.x, dz = c.z - this.pos.z, d = Math.hypot(dx, dz) || 0.01; return d < far && Math.abs(c.y - this.pos.y) < 2 && (dx * -Math.sin(this.yaw) + dz * -Math.cos(this.yaw)) / d > Math.cos(off); }
  /**
   * Whoever a blow is plainly for though your line of sight does not cross them (D-137; Matt, Dec 24: "I'll be right on top of them and
   * every once in a while it just swings through air"): within `reach`, and in front of you, the wider the nearer they are (NEAR). Somebody
   * you are fighting, more so than a bystander. Somebody just getting up off the ground can be hit as well: that was where most of the air came from.
   */
  nearBlow(dir, reach, meant = null) {
    const fl = Math.hypot(dir.x, dir.z); if (fl < 0.2) return null; let best = null, bo = Infinity;
    for (const f of this.area.fighters()) {
      const up = !!f.gettingUp; if (f === this || !f.sheet?.alive || (f.untouchable && !up) || (f.lying && !up) || !inReach(this, f, reach)) continue;
      const c = f.fightPos(_c), dx = c.x - this.pos.x, dz = c.z - this.pos.z, d = Math.hypot(dx, dz) || 0.01, off = Math.acos(Math.max(-1, Math.min(1, (dx * dir.x + dz * dir.z) / (d * fl))));
      const u = Math.max(0, Math.min(1, (d - NEAR.from) / (NEAR.to - NEAR.from))), mine = f === meant || f === this.lock || f.foe === this || this.lastPunch?.who === f, most = (NEAR.wide[0] + (NEAR.wide[1] - NEAR.wide[0]) * u) * (mine ? 1 : NEAR.others);
      if (off < most && off < bo) { bo = off; best = f; }
    }
    return best;
  }
  /**
   * Where on them a blow goes: where your line of sight meets their body, kept inside it, then out to its near surface; aimed at
   * somebody standing, the face for a straight one or one from the side (on the cheek of its own side), the ribs for a body blow.
   * Asked again each frame until it lands (D-135): they move, and so do you, and a hook thrown at where a face had been went past it.
   */
  markOn(who, side = 'head', bar = false) {
    if (who.gettingUp || who.begs) return who.headAt(new THREE.Vector3()).setY(who._head.getWorldPosition(_c).y + 0.09);      // (their head, wherever it has got to)
    const cam = this.camera.position, S = SIDES[side] || SIDES.head, c = who.fightPos(_c), r = who.fightRadius ?? 0.35, tall = who.fightTall ?? 0.85; this.forward(_dir);
    const along = Math.max(0.1, (c.x - cam.x) * _dir.x + (c.y - cam.y) * _dir.y + (c.z - cam.z) * _dir.z);
    const at = new THREE.Vector3(cam.x + _dir.x * along, cam.y + _dir.y * along, cam.z + _dir.z * along);
    at.y = Math.max(c.y - tall * 0.7, Math.min(c.y + tall * 0.75, at.y));
    const aimed = this.lock === who && tall > 0.6;
    if (aimed) {
      at.y = c.y + tall * (side === 'body' ? 0.32 : bar ? 0.7 : 0.78);
      at.x = c.x; at.z = c.z;
      if (S.hand) { at.x += Math.cos(this.yaw) * S.hand * LOCK.cheek; at.z += -Math.sin(this.yaw) * S.hand * LOCK.cheek; }
    }
    const ox = at.x - c.x, oz = at.z - c.z, off = Math.hypot(ox, oz), keep = r * (aimed && S.hand ? 0.6 : 0.5);
    if (off > keep) { at.x = c.x + ox / off * keep; at.z = c.z + oz / off * keep; }
    const tx = cam.x - at.x, tz = cam.z - at.z, td = Math.hypot(tx, tz) || 1, skin = Math.min(MELEE.chest, r * 0.45);
    at.x += tx / td * skin; at.z += tz / td * skin;
    return at;
  }
  /** Raise or lower your guard (the right mouse button). A blow that arrives just after it goes up is turned aside. */
  guard(on) {
    on = !!on && this.canFight && !this.blow && !this.armed;
    if (on && !this.guarding) { this.guardT = this.guardRest > 0 ? 9 : 0; this.guardRest = FIGHT.again; }
    this.guarding = on;
    return on;
  }
  /** Somebody has started a blow at you that lands in `time` seconds, from their `side` (src/bout.js, src/creature.js). */
  onAttackComing(by, attack, time, side = 'head') { if (!this.coming || this.coming.t > time || this.coming.t <= 0) this.coming = { by, t: time, side, bar: !!attack?.weapon }; }
  /** You have turned a blow aside: the arm goes out to it, your view with it, and your next blow at them is quicker (`answer`). */
  parried(res, by) {
    // (Their left hand's side is your right.)
    const side = this.coming?.by === by ? this.coming.side : res.side, way = side === 'left' ? 1 : side === 'right' ? -1 : 0, w = way || (this.parrySide = -(this.parrySide || 1)), k = this.sway;
    this.coming = null; this.guardRest = 0; this.punchCool = 0; this.answer = { who: by, t: FIGHT.open }; this.kick.vy += -w * 1.5 * k; this.kick.vr += w * 1.8 * k; this.kick.vp += (way ? 0.4 : 1.5) * k;
    this.onAct?.('parry', { side: this.wields ? way : w, by, steel: !!res.weapon && !!this.wields });
  }
  /** They have knocked your blow aside: your arm goes wide and your view with it, and it is a moment before you can throw another (you can raise your guard). */
  turnedAside(b) {
    const w = b.dir === 'left' || (b.side < 0 && b.dir !== 'right') ? -1 : 1, k = this.sway;
    this.punchCool = Math.max(this.punchCool, PARRY.cool); this.answer = null; this.guardRest = 0; this.kick.vy += -w * 2 * k; this.kick.vr += w * 2.2 * k; this.kick.vp += 0.8 * k; this.onAct?.('turned', { side: b.side || 1, way: w });
  }
  /** How much longer than anybody's your moment to parry is. */
  get parryFor() { return this.sheet?.perk('extended') ? PERK.extended : 1; }
  /** What you are doing about a blow arriving now (src/combat.js). */
  defence(by) {
    if (this.down) return null;                                 // on the ground there is no guard and no getting out of the way
    if (this.dodge && this.dodge.t < FIGHT.dodge) return 'dodge';
    if (this.guarding && inFront(this, this.yaw + Math.PI, by)) return this.guardT <= FIGHT.parry * this.parryFor ? 'parry' : 'block';
    return null;
  }
  /** A quick step out of the way (Q): the way you are moving, or back if you are standing. For a moment nothing can
   *  hit you. dx, dz: your own left-right and forward-back (as the move keys), or nothing to use the keys. */
  dodgeNow(dx = null, dz = null) {
    if (!this.canFight || !this.grounded || this.dodge || this.dodgeCool > 0) return false;
    if (this.sheet.stamina <= 0) { this.onTired?.('dodge'); return false; }       // nothing left to jump with
    this.sheet.spend(STAMINA.dodge * (this.sheet.perk('pardon') ? PERK.pardon : 1)); this.sheet.use('athletics', 'dodge');
    if (dx == null) { const k = this.keys; dx = (k.has('KeyD') ? 1 : 0) - (k.has('KeyA') ? 1 : 0) || this.stick.x; dz = (k.has('KeyS') ? 1 : 0) - (k.has('KeyW') ? 1 : 0) || this.stick.z; }
    if (Math.hypot(dx, dz) < 0.3) { dx = 0; dz = 1; }
    const l = Math.hypot(dx, dz), sin = Math.sin(this.yaw), cos = Math.cos(this.yaw), slow = [1, 0.8, 0.6][this.sheet.hurtLegs];
    this.dodge = { t: 0, dur: 0.3, speed: MELEE.dodge / 0.21 * slow, dx: (dx * cos + dz * sin) / l, dz: (-dx * sin + dz * cos) / l };
    this.dodgeCool = 0.8; this.guarding = false; this.charging = false; this.blow = null; this.step = null;
    this.onAct?.('dodge');
    return true;
  }

  /** The person you are looking at, close enough to speak to (null if nobody). */
  personNear(reach = 2.6) {
    if (!this.area || this.swimming || this.ladder || this.gone) return null;
    this.forward(_dir);
    // (D-101: asked every frame, so only those standing near enough are looked at closely, from a list kept for it:
    // before, a new list of everyone in the place was made each time.)
    const A = this.area, near = (this._near ??= []), far = (reach + 2) ** 2, px = this.pos.x, pz = this.pos.z;
    near.length = 0;
    const add = (list) => { for (const f of list) { const q = f.obj?.position; if (!q || (q.x - px) ** 2 + (q.z - pz) ** 2 < far) near.push(f); } };
    add(A.npcs); add(A.creatures);
    const who = near.length ? targetAlong(near, this, this.camera.position, _dir, reach) : null;
    near.length = 0;
    return who?.agent && who.sheet ? who : null;
  }

  /** The blow arrives: on whoever it was thrown at if they are still in front of you and in reach (or on whoever
   *  now is), by the shared rules; with nobody there, a hanging thing swings or a loose thing is knocked. Returns
   *  what happened (tests). */
  landPunch(b = { attack: ATTACKS.light, who: null, kind: 'light' }) {
    const A = b.attack, cam = this.camera.position;
    this.forward(_dir); if (b.low) return this.landLow(b);
    let sure = b.sure ? b.who : null;
    // (Whoever walks into it is hit too, but only within the blow's own reach: what is counted is what was seen.)
    let who = sure || targetAlong(this.area.fighters(), this, cam, _dir, A.reach);
    if (!who && b.who?.sheet?.alive && !b.who.untouchable && inReach(this, b.who, A.reach + 0.2)) {
      // (They were in front of you when it was thrown: a small move of theirs or yours does not make it miss.)
      const c = b.who.fightPos(_c), dx = c.x - cam.x, dz = c.z - cam.z, d = Math.hypot(dx, dz) || 1;
      if ((dx * -Math.sin(this.yaw) + dz * -Math.cos(this.yaw)) / d > 0.6) who = b.who;
    }
    if (!who && this.lock && b.who === this.lock && !this.lock.untouchable && inReach(this, this.lock, A.reach + 0.32)) who = this.lock;
    who ||= this.nearBlow(_dir, A.reach + 0.2, b.who);
    if (who) {
      const C = b.combo && who === b.who ? b.combo : null;
      // (Somebody on their knees with their hands up: a weapon in your hand is the end of them. D-137.)
      const mercy = !!who.begs, res = mercy && A.weapon && !who.spared ? finish(this, who, A) : strike(this, who, A, Math.random, b.dir ? { side: b.dir, power: C?.power, stagger: C?.stagger, floors: C?.floors, opens: C?.opens } : null);
      if (mercy) { res.begging = true; if (res.finish) { who.sheet.health = 0; res.side = b.dir; } }
      // The run of aimed blows: one that lands clean adds to it, anything else ends it; the last blow of a
      // combination ends it too, with its bonus.
      const clean = res.hit && !res.blocked;
      if (!clean || !b.dir) this.chain.length = 0;
      else if (C) { this.chain.length = 0; res.combo = C.name; }
      else { this.chain.push(b.dir); if (this.chain.length > 3) this.chain.shift(); this.chainT = 0; }
      if (res.parried) this.turnedAside(b);
      who.onStruck?.(res, this);
      if (res.opened) who.onOpened?.(this);
      // The jar of it up your own arm: the view is knocked a little as it lands (more by a heavy blow, less by a guard).
      if (res.hit) { const k = (A.heavy ? 1 : 0.5) * (res.blocked ? 0.5 : 1) * SWAY.jar * this.sway, sg = b.side || 1; this.kick.vp += 1.3 * k; this.kick.vr += -1.6 * sg * k; this.kick.vy += 0.5 * sg * k; }
      this.lastPunch = { who, res, kind: b.kind };
      this.onBlow?.(res, who);
      this.onImpact?.(res, who, b.kind);
      return this.lastPunch;
    }
    const force = A.heavy ? 2 : 1;
    this.lastPunch = { who: null, res: null, kind: b.kind, swung: !!this.area.pokeSwinger?.(cam, _dir, MELEE.arm + 0.45, 2.2 * force) };
    if (!this.lastPunch.swung && this.area.pokeGood?.(cam, _dir, MELEE.arm + 0.45, 1.6 * force)) this.lastPunch.knocked = true;      // (off a shelf, D-108)
    if (!this.lastPunch.swung && !this.lastPunch.knocked) {
      const ray = new RAPIER.Ray(cam, _dir);
      const hit = this.area.world.castRay(ray, 1.6, true, undefined, undefined, this.collider);
      const body = hit?.collider.parent();
      this.area.looseOf(body, true);
      if (body?.isDynamic()) { const f = 3.5 * force * body.mass(); body.applyImpulse({ x: _dir.x * f, y: (_dir.y + 0.2) * f, z: _dir.z * f }, true); this.lastPunch.knocked = true; }
    }
    if (this.lastPunch.swung || this.lastPunch.knocked) this.onImpact?.(null, null, b.kind);
    return this.lastPunch;
  }

  /**
   * Whoever is on the ground that your next blow is for (D-136), or null: the one you are kneeling over; the one you are locked on to; or one you
   * are looking down at, near by. Somebody on their feet in front of you comes first, unless you are already down there.
   */
  lyingAt(dir, reach) {
    const K = this.kneel, cam = this.camera.position, lies = (n) => n.agent && !n.kindName && !n.gone && !n.swim && !n.rag?.inSea && n.lying && !n.gettingUp && Math.abs(n.obj.position.y - (this.pos.y - PLAYER.halfHeight - PLAYER.radius)) < 0.7;
    if (this.swimming || this.sitting || !this.grounded) return null;
    if (K && lies(K.who)) return K.who;
    const L = this.lock; if (L && lies(L) && this.toLine(L) < GROUND.reach + 0.3) return L;
    if (L || targetAlong(this.area.fighters().filter((f) => !f.lying), this, cam, dir, reach) || this.nearBlow(dir, reach + LOCK.close)) return null;
    let best = null, bd = GROUND.see;
    // (Looking straight ahead over somebody you have just knocked down, at your feet: it is for them.)
    if (dir.y > GROUND.low) { for (const n of this.area.npcs) { if (n.state === 'dead' || !lies(n) || (n.foe !== this && this.lastPunch?.who !== n) || this.toLine(n) > GROUND.feet) continue; const c = n.fightPos(_c), dx = c.x - this.pos.x, dz = c.z - this.pos.z, d = Math.hypot(dx, dz) || 0.01; if ((dx * dir.x + dz * dir.z) / (d * Math.hypot(dir.x, dir.z) || 1) > (d < 0.7 ? 0 : 0.6)) return n; } return null; }
    for (const n of this.area.npcs) {
      if ((n.state === 'dead' && !this.wields) || !lies(n) || this.toLine(n) > GROUND.reach) continue;
      const [H, P] = n.lieLine();
      for (let i = 0; i <= 4; i++) { _c.copy(H).lerp(P, i / 4 * 1.7).sub(cam); const along = _c.dot(dir); if (along < 0.2) continue; const off = _c.addScaledVector(dir, -along).length(); if (off < bd) { bd = off; best = n; } }
    }
    return best;
  }
  /** Metres over the ground from you to the nearest of the line somebody lies along, from their head to their hips. */
  toLine(n) {
    const [H, P] = n.lieLine(), ex = P.x - H.x, ez = P.z - H.z, t = Math.max(0, Math.min(1, ((this.pos.x - H.x) * ex + (this.pos.z - H.z) * ez) / (ex * ex + ez * ez || 1)));
    return Math.hypot(H.x + ex * t - this.pos.x, H.z + ez * t - this.pos.z);
  }
  /** Where on somebody lying there a blow comes down: their face, a little to the side it comes from, or their chest. */
  groundMark(n, side) {
    const [H, P, up] = n.lieLine(), at = new THREE.Vector3(); if (side === 'body') at.copy(H).lerp(P, 0.62); else at.copy(H);
    at.y += side === 'body' ? 0.1 : 0.085; const h = SIDES[side]?.hand || 0; if (h && side !== 'body') { at.x += Math.cos(this.yaw) * h * 0.05; at.z -= Math.sin(this.yaw) * h * 0.05; } return at;
  }
  /** Down on a knee beside `n`. */
  kneelBy(n) { if (this.kneel?.who !== n) { this.step = null; this.kneel = { who: n, idle: 0, to: null, side: 0 }; this.kneelSpot(); } return this.kneel; }
  /** Where beside them that is: on the side of them you came from (asked again while they fall, and whenever they are no longer where they were). */
  kneelSpot() {
    const K = this.kneel, [H, P] = K.who.lieLine(), cx = H.x + (P.x - H.x) * GROUND.by, cz = H.z + (P.z - H.z) * GROUND.by, ax = P.x - H.x, az = P.z - H.z, l = Math.hypot(ax, az), here = this.pos, feet = here.y - PLAYER.halfHeight - PLAYER.radius;
    if (l < 0.25) return;                                      // (still on their way down)
    const nx = -az / l, nz = ax / l; K.side ||= (here.x - cx) * nx + (here.z - cz) * nz < 0 ? -1 : 1;
    for (const sg of [K.side, -K.side]) { const x = cx + nx * sg * GROUND.beside, z = cz + nz * sg * GROUND.beside, q = this.area.onNav?.(x, feet, z); if (q && Math.hypot(q.x - x, q.z - z) < 0.3 && Math.abs(q.y - feet) < 0.4) { K.to = { x, z }; K.side = sg; return; } }
    // (No room beside them, against a wall or a rail: from where you are, as near as you can get.)
    const d = Math.hypot(here.x - cx, here.z - cz) || 1, go = Math.max(0, d - GROUND.beside); K.to = { x: here.x + (cx - here.x) / d * go, z: here.z + (cz - here.z) / d * go };
  }
  /** How far your head goes down and in with a blow at `at`, so that the arm reaches it from where you kneel. */
  leanTo(at, bar) {
    const V = this.punchView; if (!V) return; const flat = Math.hypot(at.x - this.pos.x, at.z - this.pos.z), fall = this.pos.y + this.eye - GROUND.drop - at.y, far = Math.hypot(flat, fall) || 1, need = Math.max(0.1, Math.min(GROUND.lean, far - (bar ? armOf(this.wields).from : MELEE.reach) + 0.06));
    V.lean = need * flat / far; V.dip = need * fall / far;
  }
  /** Up off your knee again. from: somebody who is getting up themselves: you are out of their way. */
  getUp(from = null) {
    if (!this.kneel) return; this.kneel = null; if (!from) return;
    const p = from.fightPos(_c), dx = this.pos.x - p.x, dz = this.pos.z - p.z, d = Math.hypot(dx, dz) || 1; this.step = { x: dx / d, z: dz / d, len: GROUND.back, t: 0, dur: 0.4, wait: 0, out: true };
  }
  /** Each frame on a knee: your view is on their face and chest, and you get up when there is no more to do. */
  kneelTick(dt) {
    const K = this.kneel; if (!K) return; const n = K.who; K.idle += dt;
    if (n.gone || this.down || !this.canFight || !n.lying || n.floored?.rise || n.rising || this.toLine(n) > GROUND.reach + 0.4) { this.getUp(n.gone || this.down ? null : n); return; }
    if (!this.blow && K.idle > GROUND.up) { this.getUp(); return; }
    if (this.blow) this.kneelSpot();
    const [H, P] = n.lieLine(), cam = this.camera.position; if (this.tending?.who === n) _c.copy(this.tending.at()).lerp(H, 0.12); else _c.copy(H).lerp(P, GROUND.look);
    const dx = _c.x - this.pos.x, dz = _c.z - this.pos.z, k = Math.min(1, dt * 12), yaw = Math.atan2(-dx, -dz);
    this.yaw += Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)) * k;
    this.pitch += (Math.max(-1.25, Math.atan2(_c.y - (this.pos.y + this.eye - GROUND.drop), Math.max(0.12, Math.hypot(dx, dz)))) - this.pitch) * k;
  }
  /** A blow at somebody on the ground: down beside them first, if you are not, and then straight down on them. */
  groundBlow(n, { A, S, kind, side, bar, heavy, windup }) {
    const fresh = this.kneel?.who !== n, K = this.kneelBy(n); K.idle = 0; if (n.sheet.alive && this.fistsUp) this.lockOn(n);
    // (Not before you are down there, nor before they have hit the ground.)
    if (fresh) windup = Math.max(windup, GROUND.down + 0.1); if (n.floored && !n.floored.rise) windup = Math.max(windup, n.floored.fall - n.floored.t + 0.1);
    this.punchCool = Math.max(this.punchCool, windup + 0.24);
    const at = this.groundMark(n, side);
    this.blow = { t: windup, attack: A, who: n, kind, side: this.punchSide, dir: side, combo: null, low: true, stepIn: 0 };
    this.punchView = { t: 0, at: windup, back: SWAY.back[heavy ? 1 : 0], lean: 0, dip: 0, go: SWAY[bar ? 'bar' + ({ left: 'Left', right: 'Right', body: 'Body' }[side] || 'Head') : S.hand ? 'hook' : side === 'body' ? 'body' : 'head'], sg: bar ? 1 : this.punchSide, k: (heavy ? SWAY.heavy : 1) * 0.6, from: [...this.swayAt] }; this.leanTo(at, !!bar);
    this.onAct?.('punch', { side: this.punchSide, at, heavy, windup, swing: side, bar: !!bar }); this.aim.x = this.aim.y = 0;
    return true;
  }
  /** It comes down. On somebody with their wits it is a blow like any other; on somebody out cold a bar kills, and so do enough punches. */
  landLow(b) {
    const A = b.attack, n = b.who, K = this.kneel;
    // (They were on their way up, or up, before it came down: it meets them there, as long as they are still by you. D-137.)
    if (!n.gone && n.sheet?.alive && (n.gettingUp || (!n.lying && !n.untouchable)) && inReach(this, n, A.reach + 0.45)) { this.kneel = null; return this.landPunch({ ...b, low: false, sure: true }); }
    if (n.gone || K?.who !== n || n.rising || !n.lying) { this.lastPunch = { who: null, res: null, kind: b.kind }; return this.lastPunch; }
    K.idle = 0; let res;
    // (The dead take no more harm, but what is in your hand marks them, and a blade takes them apart: D-137.)
    if (n.state === 'dead') {
      const kd = { hit: true, corpse: true, damage: 0, down: false, lethal: false, heavy: !!A.heavy, side: b.dir, weapon: A.weapon || null, blade: !!A.blade, chop: !!A.chop, stab: !!A.stab, soft: !!A.soft, attack: A.name, gore: (A.gore || 0) * 0.7, stagger: 0, push: 0 };
      this.area.onWound?.(n, kd, this); n.limpKnock?.(b.dir === 'body' ? 'body' : 'head', { x: (Math.random() - 0.5) * 0.4, y: -0.3, z: (Math.random() - 0.5) * 0.4 }); this.onImpact?.(A.weapon ? kd : null, A.weapon ? n : null, b.kind); return this.lastPunch = { who: n, res: null, kind: b.kind };
    }
    // (Out cold is out cold, whatever is left of their health; `flat`: only knocked over, with their wits about them.)
    if (n.state === 'down' && !n.flat) { res = A.weapon ? finish(this, n, A) : beat(this, n, A); res.onHurt = !!n.hurt; n.finished?.(res, this, b.dir); }
    else { n.untouchable = false; res = strike(this, n, A, Math.random, { side: b.dir }); if (n.state === 'down') n.flatHit(res, this); else n.onStruck?.(res, this); }
    this.chain.length = 0; const k = (A.heavy ? 1 : 0.6) * SWAY.jar * this.sway; this.kick.vp += 1.2 * k; this.kick.vr += (Math.random() - 0.5) * 1.6 * k;
    this.lastPunch = { who: n, res, kind: b.kind }; this.onBlow?.(res, n); this.onImpact?.(res, n, b.kind);
    return this.lastPunch;
  }

  throwCrate() {
    if (!this.area) return false;
    this.forward(_dir);
    return this.area.throwCrate(this.camera.position, _dir);
  }
}

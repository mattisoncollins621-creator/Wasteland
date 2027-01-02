// A person. On their own, a person cycles through claimable spots: walk there, do the spot's visible action, move on;
// that is everyone without a written routine, who also go home through a door in the evening (area.js tickFillers).
// One of the six with a routine (`person`, src/routines.js) is directed instead: they go where their day sends them
// (sendTo), stay there until sent on, and leave a place through its door.
import * as THREE from 'three';
import { townsperson } from './character.js';
import RAPIER from '@dimforge/rapier3d-compat';
import { makeCharacter, makePerson, validLook, PICTURES, clips, sitForward, sitBottom, lie, PEOPLE_LOD, RUN, PACE, STEPS, MOUTH, MOODS } from './assets.js';
import { NPC as CFG } from './config.js';
import { FIGHT, PARRY, BEAT, GUNS, shoot, shotChance, inFront } from './combat.js';
import { SENSES, sees } from './senses.js';
import { gunMesh, holsterMesh, gunTurn, gunTick } from './gun.js';
import { WatchGear } from './gear.js';
import { texture } from './models/kit.js';
import { GORE } from './gore.js';
import { FIRE, FIRE_BONES, burnMap, burnLevels, soak } from './fire.js';
import { BURN, spreadRate, rollChance, caughtAt, fullKills } from './burn.js';
import { Ragdoll, HUMAN, RAG, PEOPLE_GROUPS } from './ragdoll.js';
import { Reach } from './reach.js';
import { Stance } from './stance.js';
import { Work, TASKS, TASK, LOAD } from './work.js';
import { handsInfo, closingHands } from './hands.js';
import { Swim, SWIMMER, ASHORE, NEVER_FIGHT, afloat, stranded } from './swim.js';
import { Bout, BOUT, plead, pleadEnd } from './bout.js';
import { barInHand } from './bar.js';
import { bothHands } from './arms.js';
import { kindOf } from './items.js';
import { Kneel } from './kneel.js';
import { TAKE, unaware } from './takedown.js';
import { brinkAlong } from './watermap.js';
import { soreHand } from './duck.js';
import { Jar } from './jar.js';
import { Hurt, WOUNDED } from './hurt.js';
import { InHand } from './inhand.js';

const CARRY_GEO = new THREE.BoxGeometry(0.4, 0.28, 0.32);
/**
 * A crate in someone's arms (D-120). at: where its middle is from their feet (up, ahead: metres for someone of
 * ordinary height); grip: where the palms are on its sides (up from its middle, and back towards them). Anything that
 * takes them out of an ordinary day (a blow, a fright, a fight, a fire, going down) and they drop it: it falls as a
 * real crate, with `toss` metres a second of the way they were going. most: dropped crates lying in a place at once.
 * stay: seconds one lies there at least; it is cleared after that once you are `far` metres off or cannot see it.
 */
export const CARRIED = { at: [1.02, 0.31], grip: [-0.05, 0.03], half: [0.2, 0.14, 0.16], toss: 0.7, pushed: 1.6, most: 5, stay: 90, far: 14 };
const CALM = new Set(['walk', 'stroll', 'act', 'glide', 'rise', 'script', 'load']);
let carryMat = null;      // the crate's picture, shared by everyone carrying one
/** A crate of the size people carry (the same shape and picture in their arms and out of them). */
export function crateMesh() { const m = new THREE.Mesh(CARRY_GEO, (carryMat ??= new THREE.MeshLambertMaterial({ color: 0xe6dccb, map: texture('crate_side.jpg') }))); m.castShadow = true; m.receiveShadow = true; return m; }

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const _sphere = new THREE.Sphere(), _fv = new THREE.Vector3();
// Fighting (D-070): jog: metres a second running at or from someone; down: seconds knocked out; upWith: the share
// of full health they come round with; calm: seconds without a blow before a fight is forgotten.
export const BRAWL = { jog: 3.0, down: [105, 135], upWith: 0.35, calm: 14 };
/**
 * Limp bodies (phase 4, build 1, D-119): what a ragdoll's fall is given, and getting up from wherever it ended.
 *   flatAt    a thrown thing that lands this hard (src/combat.js thrownHard: a crate is about 13, a jug 6) knocks
 *             whoever it lands on flat, every time (Matt, Dec 18: "A thrown crate that knocks someone flat is the goal")
 *   flat      seconds someone knocked flat lies before they start to get up
 *   blend     seconds the pose they lie in is eased into the first of getting up
 *   slide     the share of getting up over which they are eased back onto ground they can walk on, if they lay off it
 *   noRoom    the share of the push a fall is given where nowhere near has room to lie (they crumple where they stand)
 */
export const LIMP_FALL = { flatAt: 10, flat: [2.2, 3.4], blend: 0.45, slide: 0.6, noRoom: 0.3 };
// How a townsperson takes a blow (step 5a, D-075); how they throw one is src/bout.js since D-133. chest: how far in front of
// someone's middle their chest is. guard: the chance they get their arms up in time against a light and a heavy blow
// (plus Melee / 250; Matt, Dec 17: "townsfolk fight harder"). shoves: this many shoves within `shoveMemory` seconds and
// they take it as an attack.
// fall: metres of level ground a person needs behind them to be knocked flat (less, and they only reel).
// onGround: seconds a person knocked down lies there before getting up. sprint: metres a second running flat out; near: within this
// many metres of whoever they fear they sprint, further off they jog.
/**
 * Falling the way the blow goes (D-091; Matt: "people should fall in the direction you hit them if they're knocked
 * down or shot"), and being hit on the ground (Matt: "I want to be able to punch the person while they are on the
 * ground"). front: a blow going within this many radians of the way they face (it came from behind) throws them
 * forward onto their face; any other throws them onto their back, turned as they fall so their back is to the way
 * it goes. turn: how fast they are turned (per second, as the yaw eases). ground: seconds a blow taken on the
 * ground adds before they start to get up. again: the share of the fall they are thrown back into by it.
 * trip: metres someone tripped while running goes on forward as they fall.
 */
// Alight (D-091): the numbers, BURN, and the sums of a burn are in src/burn.js, with the fire-damage table's rules (D-093).
export { BURN };
/**
 * A crash heard (D-091; Matt: "if I throw a bottle or other object it could distract someone for a minute").
 * glance: seconds a townsperson looks towards it. time: seconds the drifter is away from his camp to look (the walk
 * there and standing over it), before he goes back. far: he does not go further than this from his camp (metres).
 */
export const DISTRACT = { glance: 4, time: 45, far: 40 };
export const FALLS = { front: 1.3, turn: 12, ground: 0.7, again: 0.68, trip: 0.9 };
/**
 * Room to lie (phase 2, build 3, D-110; Matt, Dec 19: "People's bodies go through walls when knocked out or shot
 * close by one. Same with other objects"). The floor a fallen body covers, in metres from where they stood, for a
 * body of scale 1: [behind, ahead, half its width], on their back (`back`: the library's death fall) or on their
 * face (`front`). lift, tall: the slab of air over the floor that must be empty of walls, posts, furniture, crates
 * and barrels. turns: how far round from the way the blow goes the fall may be turned, nearest first. rings: metres
 * the body may be eased over the floor as it lands, when there is no room where they stood. loose: a loose thing
 * with a half-size under this (a bottle, a mug) is no obstacle. ease: no longer used.
 * Since phase 4's ragdolls (D-119) nobody is turned or eased as they fall: `fallRoom` (which way is clear) gives the
 * ragdoll the way of its first push, and what is solid does the rest.
 */
export const LIE = { back: [-1.42, 0.5, 0.58], front: [-0.62, 1.34, 0.5], lift: 0.14, tall: 0.4, turns: [0, 0.45, -0.45, 0.9, -0.9, 1.35, -1.35, 1.8, -1.8, 2.25, -2.25, 2.7, -2.7, Math.PI], rings: [0.3, 0.6, 0.9, 1.2, 1.6], loose: 0.18, ease: 0.55 };
const MELEE = { chest: 0.13, guard: [0.22, 0.45], shoves: 3, shoveMemory: 20, onGround: 0.9, fall: 1.0, sprint: 4.6, near: 9 };
const ease = (u) => u * u * (3 - 2 * u);
// Running away (D-083). away: how many metres further off a place must be to be worth running at the one they fear
// to reach it, against one straight away from them; least: metres: a place nearer than this is no escape.
// first: metres along the way there at which its direction is judged; look: metres of the way looked along for
// passing near the one they fear; pass: metres that count as passing near.
const FLEE = { away: 14, least: 6, first: 3, look: 12, pass: 2.5 };
// How people carry themselves (D-083; Matt, Dec 17: "look over the movement... of the NPCs around me").
//   turn: the fastest anyone turns on their feet, radians a second (a half turn takes over half a second; it was
//   as fast as the frame allowed). start, stop: the pace above which they are walking and under which they have
//   stopped (two lines, so a pace wavering about one does not flick between walking and standing).
//   rate: the slowest and fastest a walk is played (its feet stay planted between these).
//   blocked: seconds without getting anywhere (under `moved` metres) before someone stopped by a person standing
//   in their way steps round them; round: how far to the side and how far on that step goes (m), and how long they
//   keep to it (s); tries: after this many steps round without getting on, someone with no errand goes elsewhere.
//   lost: seconds of covering no ground at all after which a walker is counted as having arrived (the last resort).
//   seat: stepping round a chair to sit: the seconds it takes (it was 1.15) and the fastest they turn doing it
//   (they span as fast as the frame allowed: a half turn in a fifth of a second).
//   Running (runAt, D-088). jogAt, sprintAt: someone running takes up the jog, and the sprint, once they are at this
//   share of the pace that clip's feet are made for (the second number), and drops back to the slower gait under
//   the first; runRate: the slowest and fastest a run is played; runNear: someone running within this many metres
//   of you is animated every frame. heard: within this many metres of you, each of their steps is told to the
//   place as the foot comes down (stepTick), to be heard.
export const GAIT = { turn: 6, start: 0.2, stop: 0.08, rate: [0.35, 1.9], blocked: 1.6, moved: 0.4, round: [1.3, 0.6, 1.7], tries: 3, near: 1.2, lost: 30, seat: [1.3, 9], jogAt: [0.45, 0.55], sprintAt: [0.7, 0.8], runRate: [0.6, 1.5], runNear: 45, heard: 16 };
// Looking at you. Within `near` metres and in front of them, people glance at you: for `hold` seconds, then away
// for `away` seconds; all the time while you are within `close` metres, have a gun out, or they have noticed you
// sneaking. yaw, pitch: how far a head turns and tilts (radians); neck: the share of it the neck takes (the head
// the rest); ease: how quickly the head comes round.
/** Pointing the way (`pointAt`): up, down: seconds between which the arm goes out, and comes back; look: seconds they look
 *  that way before they look back at you; arm: radians the arm goes out to the side; out, high: metres from the shoulder,
 *  and over the ground [at the start, raised]. */
export const POINT = { up: [0.25, 0.8], down: [3.4, 4.1], look: 1.9, arm: 0.85, out: 0.62, high: [1.15, 1.52] };
const smoothly = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
export const LOOK = { near: 4.5, close: 1.7, yaw: 1.05, pitch: 0.4, hold: [1.2, 3.2], away: [2.5, 7], ease: 5, neck: 0.4, front: 1.75, down: 0.8, up: 0.72 };
/**
 * Giving way (D-122; Matt's video of Dec 22: two men walking on the spot against one another at the corner of the pub).
 * Two people who meet where there is room for one stop dead, each with somewhere to be, and tread on the spot. Now
 * one of them stands aside until the other is by. slow: the share of the pace they want under which they are held up;
 * after: seconds of that before anything is done; meet: metres to whoever is in the way; back, side: how far back and
 * to the side of the other's way the places to stand are, nearest first; clear: metres that place is off the other's way;
 * past: metres beyond where they met the other has gone when the way is free; most: the longest anyone waits (s);
 * ask: seconds behind somebody standing about before they are made to move on.
 */
export const YIELD = { slow: 0.4, after: 0.25, meet: 1.25, back: [0.5, 0.9, 1.4, 2, 2.7], side: [0.8, 1.15, 1.5], clear: 0.78, past: 0.7, most: 5, ask: 1.1 };
const _pq = new THREE.Quaternion(), _wq = new THREE.Quaternion(), _rq = new THREE.Quaternion(), _ax = new THREE.Vector3(), _UP = new THREE.Vector3(0, 1, 0);
const turnBy = (yaw, want, dt, quick = 8, cap = GAIT.turn) => { const d = Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)), most = cap * dt; return yaw + Math.max(-most, Math.min(most, d * Math.min(1, dt * quick))); };
/** How far (radians) someone with a hurt leg leans onto it at each step. */
export const LIMP = 0.11;
// Witnesses (step 5b, D-080). tell: seconds after seeing a crime before a witness who is still on their feet has
// told someone, and the word is out. scare: seconds someone who only heard a shot keeps away.
export const WITNESS = { tell: 6, scare: 9 };
/** awake: seconds someone woken by a noise lies awake before they sleep again (step 8, D-096). */
export const WOKEN = { awake: 25 };
// The gunman at the edge of town (D-080; Matt's card: "a hostile drifter with a gun"). range: metres he shoots
// from. aim: seconds he holds his aim on you before each shot (the warning you get). between: seconds between
// the shots of one burst; burst: shots before he goes for cover; cover: seconds he stays behind it. giveUp:
// seconds without seeing you before he goes back to his camp. guns: his Guns skill. duck: how high his head is,
// in metres, when he gets down behind something (cargo is 1.1 m high: he cannot hide behind it standing).
/**
 * The drifter's pry bar (phase 4, build 3, D-133: Matt's card, "The drifter gets it too"). near: within this many metres of him he
 * lets go of his gun and goes at you with the bar; empty: with nothing left in the gun he does it from this far, and
 * reloads only further off; away: with you further off than this for `lost` seconds he goes back to his gun.
 */
export const DRIFTER_BAR = { near: 2.7, empty: 9, away: 5.5, lost: 1.1 };
/**
 * Who cannot be killed (D-133; the plan's "protection switch"): the six, while their stories need them. Shot, beaten,
 * burned or gone under, they are knocked out, and come round. over(id): whether that has ended for one of them
 * (a quest says so: src/main.js keeps it in the save).
 */
export const PROTECT = { ids: new Set(['odessa', 'faye', 'lottie', 'amos', 'junie', 'eli', 'gus', 'remy']), over: () => false };
/**
 * People who never hit back (the Story side's words: "They take it, talk, or get away, and it should feel bad"), and how each
 * takes it. hands: what their hands do (src/bout.js, plead): on the first blow, and on any after; back: metres a second they back
 * away; stay: seconds after the last blow until it is over for them; then: 'run', or back to their day.
 */
export const TAKES = {
  eli: { hands: [null, 'cover'], stay: 4.5 }, faye: { hands: ['face', 'open'], back: 0.8, stay: 5 }, amos: { hands: ['up', 'up'], back: 0.8, stay: 1.5, then: 'run' },
  hester: { hands: [null, null], stay: 5 }, price: { hands: [null, null], stay: 4.5 }, verna: { hands: ['face', null], stay: 4.5 }, corwin: { hands: [null, null], stay: 4.5 },
};
/**
 * How much somebody takes before they have had enough (D-135; Matt, Dec 24: "some people should be harder while others are easier
 * and run away quicker"): their own from 0 to 1, the same every time you meet them. spread: how far from the middle it goes (most
 * are near it). at: the share of their health at which they stop, for none and for all of it. bolts: under this one blow is enough.
 * stands: over this they never stop, and are knocked out. runs: how often having had enough means running, not hands up, for
 * none and for all of it. bar: how much sooner, bare-handed against something swung at them; limb: against somebody's arm or leg (D-137). own: people the story knows.
 */
export const NERVE = { spread: 1.35, at: [0.62, 0.08], bolts: 0.17, stands: 0.86, runs: [0.45, 0.08], bar: 0.22, limb: 0.4, own: { odessa: 0.8, lottie: 0.55, junie: 0.9, gus: 0.92, remy: 0.9, nola: 0.9 }, drifter: 0.45 };
export const nerveOf = (i) => { const h = (k) => { let t = Math.imul((i + 1) * 7919 + k * 104729, 0x9e3779b1) >>> 0; t = Math.imul(t ^ (t >>> 15), 0x85ebca6b) >>> 0; return ((t ^ (t >>> 13)) >>> 0) / 4294967296; }; return Math.max(0, Math.min(1, 0.5 + ((h(1) + h(2)) / 2 - 0.5) * NERVE.spread)); };
/**
 * Getting out of a blow's way (D-135): with nothing left to chance unseen, whoever is missed is seen to duck or step back. chance: at
 * most; each point of Agility over 5 and their Melee skill add to it, being out of breath takes from it, and a heavy blow is easier to
 * see coming. back: metres they step back; low: how far they fold under it, at the waist and the neck (radians); knees: metres their hips go down. from: seconds before it arrives that they are out of its way.
 */
export const SLIP = { least: 0.05, each: 0.035, skill: 700, most: 0.32, heavy: 1.4, back: 0.5, low: [0.75, 0.35], knees: 0.21, from: 0.14, after: 0.2 };
export const FISTS = { on: 9, off: 11 };      // metres from the eye within which a fighter's hands are drawn closed (one drawing more each)
/** Somebody who fights and has had enough (D-133): seconds they stand with their hands up; metres a second they back off, from whoever is nearer than `near`. */
// (D-137; Matt, Dec 24: "I don't want fighters to just run away, some can but it would be cool to do what they do in KCD 2 where the person begs for mercy and
// you can let them live or kill them".) kneels: how many of those who give up go down on their knees and beg; the rest stand with their hands up. beg: seconds they
// stay down unless you let them go; leave: metres off, or your hands lowered for `calm` seconds, at which they take it that you have; again: how many of those hit while they beg go on begging, sooner than run.
export const YIELDS = { stay: [5, 8], back: 0.9, near: 3.2, kneels: 0.85, beg: [16, 24], leave: 6, calm: 2.2, again: 0.6 };
/** States in which their feet and arms are the fight's own (src/bout.js). */
const BOUTS = new Set(['fight', 'lesson', 'hit', 'yield', 'take']);
// peace (D-155; the Story chat, Dec 29: he sells things, so he no longer shoots at whoever he sees): he has nothing against you until you give him a reason, which is a weapon
// in your hand in his camp, taking what is his, or hitting him; off, he is what he was before that (tools/checks/page.mjs: what the older checks were written for).
export const GUNMAN = { peace: true, range: 24, aim: [0.8, 1.2], between: [0.6, 0.95], burst: [2, 3], cover: [2, 3.4], giveUp: 14, loses: 4, guns: 38, look: 1007, duck: 0.85 };
const STAND_ANIMS = ['Idle_Loop', 'Idle_Loop', 'Idle_Talking_Loop', 'Idle_FoldArms_Loop'];

const _ha = new THREE.Vector3(), _hb = new THREE.Vector3(), _lv = new THREE.Vector3(), _lq = new THREE.Quaternion();
export class NPC {
  /** at: where to appear ([x, y, z], a door) instead of at a free spot. person: one of the six (src/routines.js);
   *  startSpot: the spot they are already at. */
  constructor(index, area, { script = null, pos = null, yaw = 0, at = null, person = null, startSpot = null, gunman = null, look = null } = {}) {
    this.index = index; this.area = area; this.person = person; this.aware = 0; this.nerve = person ? NERVE.own[person.id] ?? 0.5 : gunman ? NERVE.drifter : nerveOf(index); this.slip = null; this.turns = null; this.fighter = !!(person?.fighter || script?.fighter);
    // (One of the six wears their own fixed look, D-092; anyone else's is worked out from their number.)
    // (`look`: someone who is not one of the six but has a look of their own: the Mouton sisters, src/bodies.js.)
    const { obj, body, headMesh, scale, set, skinColour, look: worn } = person?.look ? makePerson(validLook(person.look), { size: PICTURES.town }) : look ? makePerson(validLook(look), { size: PICTURES.town }) : makeCharacter(index);
    this.walk = set === 'f' ? 'Walk_F_Loop' : 'Walk_Loop';     // women have their own walk (assets.js womensWalk)
    this.obj = obj; this.mesh = body; this.headMesh = headMesh; this.scale = scale;     // women are shown smaller (assets.js, SET_SCALE)
    this.far = false; this.skinColour = skinColour; this.look = worn || null;                  // (what they wear: which way its hands are drawn, src/reach.js)
    this.sheet = townsperson(index + 1, [2, 4][index % 2]);   // the same sheet as the player's (D-063)
    if (person) { this.sheet.name = person.name; this.name = person.name; }
    this.mixer = new THREE.AnimationMixer(obj);
    this.actions = {}; this.current = null; this.currentName = '';
    this.state = 'act'; this.timer = 0; this.spot = null; this.yaw = yaw; this.animAcc = 0; this.stuck = 0;
    this.script = script; this.scriptIndex = 0; this.queued = null;
    // Who stands and fights when hit, and who runs: from their own sheet (about half do each).
    this.brave = person?.watch || this.sheet.attributes.strength + this.sheet.attributes.endurance >= 10;
    this.foe = null; this.calm = 0; this.cool = 0; this.blow = null; this.bout = null; this.wields = null; this.gaveUp = false;
    this.lunge = null; this.slide = new THREE.Vector3(); this.guardUp = 0; this.openT = 0; this.shoves = []; this.onlyShoved = false;
    area.group.add(obj);

    this.body = area.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased());
    area.world.createCollider(RAPIER.ColliderDesc.capsule(CFG.height / 2 - CFG.radius, CFG.radius).setCollisionGroups(PEOPLE_GROUPS), this.body);

    if (script) {
      this.untouchable = true;                   // the two who spar for show are not part of any real fight
      obj.position.set(pos[0], pos[1], pos[2]);
      this.state = 'script'; this.timer = 0;
    } else {
      // Start already doing something at a spot, so the scene is varied from the first frame. With more people than
      // spots (the benchmark asks for 100), the rest stroll between random places and take a spot when one frees up.
      const spot = person ? startSpot : at ? null : area.freeSpot(null);
      const p = at ? (({ x, y, z }) => new THREE.Vector3(x, y, z))(area.onNav(at[0] ?? at.x, at[1] ?? at.y, at[2] ?? at.z)) : spot ? spot.approach : this.randomPlace(area);
      this.agent = area.crowd.addAgent({ x: p.x, y: p.y, z: p.z }, {
        radius: CFG.radius, height: CFG.height, maxAcceleration: 6, maxSpeed: (this.pace = CFG.walkSpeed * rand(0.85, 1.15)),
        collisionQueryRange: 2.5, pathOptimizationRange: 9, separationWeight: 0.3,
      });
      obj.position.copy(p);
      if (spot) { spot.claimedBy = this; this.spot = spot; this.arrive(true); }
      else if (person) { this.spot = NPC.point(p); this.state = 'act'; this.play('Idle_Loop', { fade: 0 }); }     // about to be sent on
      else this.stroll(area);
    }
    obj.rotation.y = this.yaw;
    if (gunman) this.makeGunman(gunman);
    if (person?.watch) this.gear = new WatchGear(this);           // (made now, while the body still stands as it was drawn)
    NPC.onMade?.(this);                                          // (what they carry goes onto their sheet: src/bodies.js)
  }

  // ---- Senses, witnesses, death (step 5b, D-080) ----
  /** The way they face, as src/senses.js wants it. */
  get facing() { return this.yaw; }
  /** Whether they can notice anything right now: alive, on their feet, awake, and not one of the two who spar for show. */
  get senses() { return this.sheet.alive && !this.gone && !this.swim?.under && this.state !== 'down' && this.state !== 'dead' && this.state !== 'held' && this.state !== 'script' && !(this.asleep && !(this.woken > 0)); }
  /** How much harder something of the player's hits them for never having seen it coming (src/takedown.js, TAKE.seen): 1, if they have. */
  caughtOut(by) { return by && by === this.area?.hero && unaware(this) && CALM.has(this.state) ? TAKE.seen : 1; }
  /** In bed and asleep (someone woken by a noise lies awake a while: WOKEN). */
  get asleep() { return this.state === 'act' && this.spot?.type === 'sleep'; }
  /** A noise woke them: for a while they are awake where they lie, and see and hear as anyone does. */
  wake(pos) { if (!this.asleep || !this.sheet.alive) return false; const was = this.woken > 0; this.woken = WOKEN.awake; this.crashAt = { x: pos.x, y: pos.y, z: pos.z, t: 3 }; return !was; }
  /** Their mouth moves for `secs` seconds (a line is being said; step 8, D-096: a loose rhythm until there are voices). */
  say(secs) { this.speaking = Math.max(this.speaking || 0, secs); this.speakT = this.speakT || Math.random() * 9; }
  mouthTick(dt) {
    const h = this.headMesh, inf = h?.morphTargetInfluences; if (!inf || inf.length <= MOUTH.index) return;
    if (!(this.speaking > 0)) { if (inf[MOUTH.index]) inf[MOUTH.index] = Math.max(0, inf[MOUTH.index] - dt * 8); return; }
    this.speaking -= dt; const t = (this.speakT += dt);
    // (Syllables at about five a second, with short breaths between phrases.)
    const beat = 0.5 + 0.5 * Math.sin(t * 31), phrase = Math.sin(t * 2.7) > -0.55 ? 1 : 0, want = beat * beat * phrase * (0.55 + 0.45 * Math.sin(t * 7.3) ** 2);
    inf[MOUTH.index] += (want - inf[MOUTH.index]) * Math.min(1, dt * 22);
  }
  /** What shows in their face (D-156): afraid while they run or give up, angry while they fight or hold a gun on you, and for a while after you have yelled at them (`mood`: { kind, t }). */
  get feels() {
    if (!this.sheet.alive || this.limpNow || this.asleep) return null; const S = this.state;
    if (S === 'flee' || S === 'yield' || S === 'take' || S === 'burn' || S === 'held' || this.swim?.low) return 'fear'; if (S === 'fight' || S === 'gun') return 'anger'; return this.mood?.t > 0 ? this.mood.kind : null;
  }
  moodTick(dt) {
    const inf = this.headMesh?.morphTargetInfluences; if (!inf || inf.length <= MOODS.anger) return; if (this.mood && (this.mood.t -= dt) <= 0) this.mood = null; const is = this.feels, most = this.holdsUp ? 0.7 : 1, k = Math.min(1, dt * (is ? 7 : 2.5));
    for (const m of ['fear', 'anger']) { const i = MOODS[m], want = is === m ? most : 0; if (inf[i] !== want) inf[i] = Math.abs(inf[i] - want) < 0.01 ? want : inf[i] + (want - inf[i]) * k; }
  }
  /**
   * While the player is talking with them and the world stands still (src/talk.js): they stop where they are, turn
   * to the player unless they are seated, look at them, and go on breathing and moving their mouth.
   */
  talkTick(dt, hero) {
    const o = this.obj, seated = this.state === 'act' && (this.spot?.type === 'sit' || this.spot?.type === 'sleep');
    if (!this.talkWas) { this.talkWas = { name: this.currentName, moving: this.state === 'walk' || this.state === 'stroll' }; if (this.talkWas.moving) this.play('Idle_Loop'); }
    const live = this.work?.live; if (live) live.wait = true;
    if (live && !live.canTurn) { this.yaw = turnBy(this.yaw, live.yaw, dt, 6, 2.7); o.rotation.y = this.yaw; }
    else if (!seated) { const e = hero.camera.position; this.yaw = turnBy(this.yaw, Math.atan2(e.x - o.position.x, e.z - o.position.z), dt, 6); o.rotation.y = this.yaw; }
    this.looking = true; this.lookT = 2; const point = !live && !seated && this.pointTick(dt, hero); if (!point) this.lookTick(dt);
    this.mouthTick(dt); this.moodTick(dt);
    // (In the middle of a piece of work with a thing in their hands, they bring it to where it can wait: src/firewood.js.)
    if (live) { this.playOn(dt); live.W.tick(dt); return; }
    if (point || this.show || (this.reach && !this.reach.idle)) this.playOn(dt); else { this.mixer.update(dt); this.applyLook(); }
    if (this.gun && this.show?.what !== 'gun') this.gunHeld(dt);      // (it goes on being where it is on him: D-156)
  }
  /** Show whoever they are talking to where something is (D-125; Matt, Dec 23: "She doesn't point out where you need to go
   *  very well"): they turn part of the way to it with an arm out and up along the way, look there, and come back. */
  pointAt(x, z) { this.pointing = { x, z, t: 0, H: { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(), firm: true } }; }
  /** One frame of it. True while their arm is out. */
  pointTick(dt, hero) {
    const P = this.pointing; if (!P) return false;
    const T = POINT, o = this.obj.position, e = hero.camera.position, k = this.scale, on = smoothly(T.up[0], T.up[1], P.t) * (1 - smoothly(T.down[0], T.down[1], P.t));
    if ((P.t += dt) > T.down[1] + 0.2) { this.pointing = null; this.handsOn(null); return false; }
    const way = Math.atan2(P.x - o.x, P.z - o.z), you = Math.atan2(e.x - o.x, e.z - o.z), off = Math.atan2(Math.sin(way - you), Math.cos(way - you)), sg = off >= 0 ? 1 : -1;
    // (Their body goes far enough round for the arm to be out to its own side, never their back to you unless it must be.)
    const body = you + sg * Math.max(0, Math.abs(off) - T.arm) * on;
    this.yaw = turnBy(this.yaw, body, dt, 7); this.obj.rotation.y = this.yaw;
    const fx = Math.sin(way), fz = Math.cos(way), bx = Math.sin(this.yaw), bz = Math.cos(this.yaw), lx = bz, lz = -bx, H = P.H;
    H.p.set(o.x + lx * sg * 0.17 * k + fx * T.out * k, o.y + (T.high[0] + (T.high[1] - T.high[0]) * on) * k, o.z + lz * sg * 0.17 * k + fz * T.out * k);
    H.f.set(fx, 0.5, fz).normalize(); H.n.set(lx * -sg, -0.45, lz * -sg).normalize();              // (thumb up, the hand held up a little: its fingers are half closed)
    const out = on > 0.15; this.handsOn(out && sg > 0 ? H : null, out && sg < 0 ? H : null, 0, 'point');
    // (They look that way first, then back at you.)
    const at = P.t < T.look ? way : you, rel = Math.atan2(Math.sin(at - this.yaw), Math.cos(at - this.yaw)), q = Math.min(1, dt * LOOK.ease);
    this.lookYaw = (this.lookYaw || 0) + (Math.max(-LOOK.yaw, Math.min(LOOK.yaw, rel)) - (this.lookYaw || 0)) * q; this.lookPitch = (this.lookPitch || 0) + ((P.t < T.look ? 0.08 : 0) - (this.lookPitch || 0)) * q;
    return true;
  }
  talkEnd() { if (this.show && this.show.what !== 'gun') this.show.over(); if (this.pointing) { this.pointing = null; this.handsOn(null); } const w = this.talkWas; this.talkWas = null; if (this.work?.live) this.work.live.wait = false; if (w?.moving && w.name && (this.state === 'walk' || this.state === 'stroll')) this.play(w.name); }
  /** Whether he has his gun on you and has not used it yet (src/holdup.js). */
  get holdsUp() { return this.state === 'gun' && this.gunman?.phase === 'hold'; }
  /** Whether they mean the player harm without being given a reason (the gunman). */
  get hostile() { return !!this.gunman && this.sheet.alive && (!GUNMAN.peace || !!this.gunman.angry); }
  /** A noise reached them. The gunman turns to it and is on his guard; a shot sends anyone else running. */
  onHeard(pos, by, kind) {
    if (by === this.area.hero) this.aware = Math.max(this.aware, SENSES.heard);
    if (kind === 'crash' || kind === 'bump') { this.heardCrash(pos); return; }
    if (this.gunman) { if (this.gunman.phase === 'hold' && this.state === 'gun' && kind === 'shot' && by === this.area.hero) { this.gunman.phase = 'close'; this.gunman.hands = false; } if (this.state !== 'gun') { this.heardAt = { x: pos.x, z: pos.z, t: 4 }; if (kind === 'shot' && by === this.area.hero && this.hostile) this.aware = 1; } }
    else if (kind === 'shot') this.scare(by, WITNESS.scare);
  }
  /** Something broke within hearing (DISTRACT): a townsperson looks that way for a moment; the drifter, if he is at
   *  his camp with nothing else on his mind, walks over to see, stands there, and goes back. */
  heardCrash(pos) {
    const G = this.gunman;
    if (!G) { this.crashAt = { x: pos.x, y: pos.y, z: pos.z, t: DISTRACT.glance }; return; }
    if (this.state !== 'act' || this.aware >= 1 || G.disarmed || this.curious || Math.hypot(pos.x - G.home.x, pos.z - G.home.z) > DISTRACT.far) { if (this.state !== 'gun') this.heardAt = { x: pos.x, z: pos.z, t: 4 }; return; }
    const to = this.area.onNav(pos.x, pos.y, pos.z), p = this.obj.position;
    this.curious = { t: DISTRACT.time, x: to.x, z: to.z };
    this.sendTo(NPC.point(to, 'stand', Math.atan2(to.x - p.x, to.z - p.z)), { anim: this.atEase });
  }
  /** How he stands with nothing going on: his gun in his hand while he is on his guard (null: as anyone does, D-155). */
  get atEase() { return this.hostile ? 'Pistol_Idle_Loop' : null; }
  /** Run from `by` for a while (they heard a shot, or saw something they want no part of). */
  scare(by, calm) {
    if (this.gear) return false;                                // (the watch do not run from it: they come and see. src/watch.js)
    if (this.burning && !this.burning.out) return false;        // (they have troubles of their own)
    if (!this.senses || !by?.fightPos || this.gunman || this.swim || this.state === 'hit' || this.state === 'fight' || this.state === 'rise' || this.state === 'glide') { if (this.state === 'flee') this.calm = Math.max(this.calm, calm); return false; }
    if (this.state === 'flee') { this.calm = Math.max(this.calm, calm); return true; }
    this.offSpot(); this.foe = by; this.calm = calm; this.onlyShoved = false;
    this.runFrom(this.area);
    return true;
  }
  /** They saw the player attack or kill someone: they run, they know, and unless stopped they tell (area.onTold). */
  witness(kind, calm = false) {
    if (this.knows !== 'killing') this.knows = kind;
    this.saw = { kind, tell: WITNESS.tell };
    if (!calm) this.scare(this.area.hero, 16);
  }
  /** Whether nothing can kill them just now (PROTECT). */
  get spared() { return !!this.person && PROTECT.ids.has(this.person.id) && !PROTECT.over(this.person.id); }
  /** A bar, or a fist, was brought down on them as they lay out cold (src/combat.js `finish`, `beat`). */
  finished(res, by, side = 'head') {
    if (this.state !== 'down' || this.flat) return;
    this.hurt?.jolt(); this.area.onWound?.(this, res, by); const k = res.weapon ? 1 : res.heavy ? 0.8 : 0.5; this.limpKnock(side === 'body' ? 'body' : 'head', { x: (Math.random() - 0.5) * 0.9 * k, y: -0.5 * k, z: (Math.random() - 0.5) * 0.9 * k });
    if (res.lethal || (this.hurt && this.spared && res.weapon)) this.die(by); else { this.timer = Math.max(this.timer, rand(...BRAWL.down)); this.downBy = by; }
  }
  /** Something to fight with in their right hand ('pry_bar'), or nothing. */
  takeUp(kind) {
    this.wields = kind;
    if (kind && this.bar && this.bar.name !== kind) { this.bar.removeFromParent(); this.bar = null; }
    if (kind && !this.bar) { const B = this.boneMap(); if (B.hand_r) { this.fists(); this.bar = barInHand(B.hand_r, handsInfo()?.outfits?.[this.look?.outfit]?.r || null, this.scale, this.fist, kind); } }
    if (this.bar) this.bar.visible = !!kind;
    if (kind || this.state !== 'fight') this.fisted(!!kind);
  }
  boneMap() { const B = {}; this.obj.traverse((o) => { if (o.isBone && !B[o.name]) B[o.name] = o; }); return B; }
  /** Hands that close (src/hands.js): made the first time they are wanted. */
  fists() { if (this.fist === undefined) this.fist = (this.look && closingHands(this.mesh, this.boneMap(), this.look, this.skinColour)) || null; return this.fist; }
  /** Those on, or their own drawn ones again (far away it is the drawn ones always: too small to tell). */
  fisted(on) {
    const F = on ? this.fists() : this.fist, M = this.mesh; if (!F) return;
    if (on !== !!F.was) {
      if (on) { F.was = M.userData.lods || [M.geometry, M.geometry]; M.userData.lods = [F.shape, F.was[1]]; } else { if (M.userData.lods[0] === F.shape) M.userData.lods = F.was; F.was = null; }
      if (!this.far || M.geometry === F.shape) M.geometry = M.userData.lods[this.far ? 1 : 0];
    }
    F.mesh.visible = on && !this.far;
  }
  /** In a fight, and near enough to be seen, their hands are fists; round a bar one is, and the other open behind it as a guard. */
  fistTick(dt, d2) {
    const F = this.fist, on = !!F?.was, fights = this.state === 'fight' || (on && this.state === 'hit') || (this.state === 'lesson' && !!this.bout);
    const has = this.gear?.grip() || this.show?.grip() || null, want = !!this.wields || ((fights || has) && d2 < (on ? FISTS.off : FISTS.on) ** 2); if (want !== on) this.fisted(want);
    if (!want || !this.fist) return;
    if (has && !this.wields && !fights) { this.fist.set('r', has.r || 'relaxed'); this.fist.set('l', has.l || 'relaxed'); this.fist.tick(dt); return; }
    this.fist.set('r', this.wields ? 'grip' : 'fist'); this.fist.set('l', this.wields ? (bothHands(this.wields) ? 'grip' : this.guardUp > 0 && !this.blow ? 'press' : 'relaxed') : 'fist'); this.fist.tick(dt);
  }
  /** What is in their hand falls from it, a real one from there on. */
  letGoOf() {
    if (!this.wields) return null; const A = this.area; let d = null;
    if (this.bar && this.sheet.count(this.wields) && !A.full) {
      const p = this.bar.getWorldPosition(new THREE.Vector3()); d = A.drop(this.wields, [p.x, Math.max(p.y, this.obj.position.y + 0.15), p.z]);
      if (d) { d.body.setRotation({ x: 0, y: Math.sin(this.yaw / 2), z: 0, w: Math.cos(this.yaw / 2) }, true); d.body.setAngvel({ x: rand(-3, 3), y: rand(-4, 4), z: rand(-3, 3) }, true); this.sheet.remove(this.wields); this.lostBar = d; if (this.person?.watch) d.owner = this.person.id; A.onParted?.(this, this.wields, true); }
    }
    this.takeUp(null); return d;
  }
  /** Come round, or up again: it is taken back if it still lies within reach. */
  pickBackUp() {
    const d = this.lostBar; this.lostBar = null; if (!d || d.gone || !this.area.dynamics.includes(d)) return false;
    const t = d.body.translation(), p = this.obj.position; if (Math.hypot(t.x - p.x, t.z - p.z) > 2.6 || this.area.hero?.held === d) return false;
    const kind = kindOf(d.id); this.area.take(d); this.sheet.add(kind, 1); this.area.onParted?.(this, kind, false); return true;
  }
  /** Dead, for good: a gun took their last health. They lie where they fell; nobody takes their place. */
  die(by = null) {
    if (this.state === 'dead' || this.gone) return;      // (Taken out of the place, their body with them: the physics engine stops for good at a body that is not there any more, D-141.)
    // (Lying badly hurt, they pass out instead of bleeding to death: the story still needs them. D-138.)
    if (this.spared) { this.sheet.health = 0; if (this.hurt) { this.hurt = null; this.bleed = null; this.goDown(by); return; } if (this.burning && !this.burning.out) this.burnOut('rolled'); if (this.state !== 'down') this.goDown(by); else this.timer = Math.max(this.timer, rand(...BRAWL.down)); return; }
    // (Someone who dies as they are getting up goes down again: they were left standing dead, D-091.)
    const wasLying = this.lying, rising = !!this.floored?.rise || this.rising > 0;
    this.swim?.end();
    // (Dying does not put a fire out: the body burns on. One that was rolling comes to rest flat.)
    if (this.burning) { this.burning.dead = true; this.burning.phase = 'dead'; }
    this.rolledOver = false;                                     // (one that was rolling goes limp as it lies)
    this.state = 'dead'; this.dead = true; this.untouchable = true; this.foe = null; this.blow = null; this.lunge = null; this.saw = null; this.flat = false; this.hurt = null; this.bleed = null;
    this.fightMode(false);
    const s = this.spot; if (s) { s.claimedBy = null; this.spot = null; }
    this.agent?.resetMoveTarget();
    // (They fall limp, the way the blow or the round goes; someone already on the ground goes limp where they lie.)
    this.limp(by, { still: wasLying && !rising });
    this.floored = null; this.rising = 0; this.blend = null; this.riseSlide = null;
    this.body.setEnabled(false);
    this.area.onDeath?.(this);
  }

  // ---- The gunman (D-080) ----
  makeGunman({ loaded = GUNS.revolver.chamber, health = null, armed = true, angry = false, hands = true } = {}) {
    const p = this.obj.position;
    this.gunman = { loaded, phase: 'close', t: 0, shots: 0, burst: 2, sees: false, los: 0, lost: 0, last: new THREE.Vector3(), at: null, repath: 0, home: p.clone(), homeYaw: this.yaw, angry, hands };      // (hands: he would still say something before he shot, D-156)
    this.name = this.sheet.name = 'Drifter'; this.brave = true;
    this.sheet.skills.guns = GUNMAN.guns;
    if (health != null) this.sheet.health = Math.min(this.sheet.maxHealth, health);
    this.gunTaken = !armed;
    this.gun = gunMesh(); this.sheath = holsterMesh(); this.area.group.add(this.gun, this.sheath);
    this.hand = null; this.obj.traverse((o) => { if (o.isBone && o.name === 'hand_r' && !this.hand) this.hand = o; });
    if (this.spot && !this.spot.temp) this.spot.claimedBy = null;
    // (He was made as someone arriving at a point, who is sent strolling: that order is taken back. It was not, until
    // D-083, and he slid off across the town in his standing pose to wherever the stroll was going.)
    this.agent.resetMoveTarget(); this.target = null; this.going = null;
    this.spot = NPC.point(p, 'stand', this.yaw); this.state = 'act'; this.timer = 1e9; this.actAnim = this.atEase; this.play(this.atEase || 'Idle_Loop', { fade: 0 });
  }
  /** He has seen the player (or been hit): the gun comes up. */
  /** Whether he has his gun still, and a hand to fire it with; and a bar. */
  get hasGun() { return !!this.gunman && !this.gunTaken && !this.gunman.disarmed; }
  get hasBar() { return this.sheet.limbs.rightArm > 0 && this.sheet.count('pry_bar') > 0; }
  /** The bar comes up, and he comes at you with it (DRIFTER_BAR). */
  toBar(foe) {
    const first = this.state !== 'gun' && this.state !== 'fight' && this.state !== 'hit'; if (this.wields !== 'pry_bar') this.area.onAlarm?.(this, true); this.offSpot(); this.takeUp('pry_bar'); this.foe = foe; this.calm = 30; this.onlyShoved = false; this.farT = 0;
    this.state = 'fight'; this.fightMode(true); this.agent.maxSpeed = BRAWL.jog * this.sheet.moveFactor; this.cool = rand(0.15, 0.4); this.area.onBarOut?.(this, first);
  }
  alarm(foe, phase = 'close') {
    const G = this.gunman; if (!G || !this.sheet.alive || this.state === 'down' || this.state === 'dead') return;
    // (He has given up, and you let him live: he does not come at you again until he is whole. D-137.)
    if (this.gaveUp) { if (this.sheet.health > this.sheet.maxHealth * 0.8) this.gaveUp = false; else { if (this.state !== 'yield' && this.state !== 'flee' && this.state !== 'hit') { this.foe = foe; this.calm = Math.max(this.calm, 10); this.runFrom(this.area); } return; } }
    if (this.gunTaken && !G.disarmed) { if (this.hasBar) this.toBar(foe); else { this.foe = foe; this.calm = Math.max(this.calm, 12); this.runFrom(this.area); } return; }      // (no gun: his bar, or his legs)
    if (G.disarmed) { this.foe = foe; this.runFrom(this.area); return; }        // his gun arm is gone (D-086): he can only run
    if (foe && foe === this.area.hero && !G.angry) G.angry = true;
    // (Given a reason, but not hurt: his gun comes up, and you have until he has said his piece. Once in a quarrel; after that he shoots. D-156, src/holdup.js.)
    if (phase === 'hold' && !(G.hands && GUNMAN.peace && foe === this.area.hero)) phase = 'close'; if (phase !== 'hold' && foe === this.area.hero) G.hands = false;
    if (this.state !== 'gun') this.area.onAlarm?.(this);
    this.takeUp(null); this.foe = foe; this.state = 'gun'; this.spot = null; this.fightMode(true); this.agent.maxSpeed = BRAWL.jog * this.sheet.moveFactor;
    G.phase = phase; G.held = 0; G.t = phase === 'close' || phase === 'hold' ? 0 : rand(...GUNMAN.cover); G.at = null; G.lost = 0; G.shots = 0; G.burst = Math.round(rand(...GUNMAN.burst));
    foe.fightPos(G.last);
  }
  /** Back to his camp: he has lost the player, or there is nobody left to shoot at. */
  standDown() {
    const G = this.gunman; this.foe = null; this.blow = null; this.fightMode(false); this.takeUp(null); this.agent.maxSpeed = this.pace * this.sheet.moveFactor; this.aware = 0;
    this.state = 'act'; this.spot = NPC.point(this.obj.position); this.timer = 1e9;
    // (Indoors he came in after you: with you lost, he goes back out the way he came, and to his camp.)
    if (G.exit) this.leaving = true;
    this.sendTo(NPC.point(G.home, G.exit ? 'exit' : 'stand', G.homeYaw), { anim: this.atEase });
  }
  /** Somewhere near him to stand where the one he is fighting cannot see him: the nearest of a ring of places. */
  findCover(area, fp) {
    const p = this.obj.position; let best = null, bestD = Infinity;
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * Math.PI * 2 + (this.index % 7), r = 3 + (i % 3) * 2.5, x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      const q = area.query.findClosestPoint({ x, y: p.y, z }, { halfExtents: { x: 0.4, y: 0.8, z: 0.4 } });
      if (!q.success || Math.hypot(q.point.x - x, q.point.z - z) > 0.4 || Math.hypot(q.point.x - fp.x, q.point.z - fp.z) < 4) continue;
      if (area.lineOfSight([q.point.x, q.point.y + GUNMAN.duck, q.point.z], [fp.x, fp.y + 0.5, fp.z])) continue;      // (he gets down behind it)
      const d = Math.hypot(q.point.x - p.x, q.point.z - p.z);
      if (d < bestD) { bestD = d; best = q.point; }
    }
    return best;
  }
  /** One frame of a gunfight: get a clear line, hold his aim (so it can be seen coming), fire, go to cover, reload. */
  gunfight(dt, area) {
    const G = this.gunman, o = this.obj, p = this.agent.position(), v = this.agent.velocity(), speed = Math.hypot(v.x, v.z), R = GUNS.revolver;
    o.position.set(p.x, p.y, p.z);
    const foe = this.foe;
    if (!foe || !foe.sheet?.alive || foe.gone) { this.standDown(); return; }
    const fp = foe.fightPos(_fv), dist = Math.hypot(fp.x - p.x, fp.z - p.z);
    if ((G.los -= dt) <= 0) { G.los = 0.2; G.sees = dist < GUNMAN.range * 1.7 && area.lineOfSight([p.x, p.y + 1.5, p.z], [fp.x, fp.y + (foe.crouched ? 0.1 : 0.45), fp.z]); }
    if (G.sees) { G.last.copy(fp); G.lost = 0; } else G.lost += dt;
    if (G.lost > (G.phase === 'hold' ? GUNMAN.loses : GUNMAN.giveUp)) { this.standDown(); return; }
    // (You are on top of him, or his gun is empty and you are not far: the bar. A shot he is just about to fire, he fires.)
    if (this.hasBar && G.phase !== 'hold' && G.sees && !foe.safe && !(foe.swimming || foe.ladder) && (dist < DRIFTER_BAR.near && !(G.phase === 'aim' && (G.t < 0.3 || G.sure)) || (G.loaded <= 0 && dist < DRIFTER_BAR.empty))) { this.toBar(foe); return; }
    G.t -= dt;
    let face = G.sees || G.phase === 'aim' || G.phase === 'hold' ? Math.atan2(fp.x - p.x, fp.z - p.z) : null;
    const go = (to, pace) => { if ((G.repath -= dt) > 0) return; G.repath = 0.3; this.agent.maxSpeed = pace * this.sheet.moveFactor; this.agent.requestMoveTarget(area.onNav(to.x, p.y, to.z)); };
    const run = () => { if (!this.runAt(speed)) this.play('Pistol_Idle_Loop'); };
    if (foe.safe) { this.agent.resetMoveTarget(); this.play('Pistol_Idle_Loop'); G.t += dt; }                 // the player is in a menu: he waits
    else if (G.phase === 'hold') { this.agent.resetMoveTarget(); this.play('Pistol_Aim_Neutral'); G.held += dt; if (this.show?.what !== 'gun') this.takeHold('gun'); }      // (his gun on you, and he waits for you to answer)
    else if (G.phase === 'reload') {
      this.agent.resetMoveTarget();
      if (G.t <= 0) { G.loaded = R.chamber; G.phase = 'close'; G.t = 0; }
    } else if (G.phase === 'cover') {
      if (G.at) { go(G.at, BRAWL.jog * 1.25); run(); if (Math.hypot(G.at.x - p.x, G.at.z - p.z) < 0.7) { G.at = null; G.ducked = true; this.agent.resetMoveTarget(); } }
      else { this.agent.resetMoveTarget(); this.play(G.ducked ? 'Crouch_Idle_Loop' : 'Pistol_Idle_Loop'); }
      if (G.t <= 0) {
        if (G.loaded <= 2) { G.phase = 'reload'; G.ducked = false; G.t = clips.Pistol_Reload.duration; this.agent.resetMoveTarget(); this.play('Pistol_Reload', { once: true, fade: 0.1 }); area.onReload?.(this); }
        else { G.phase = 'close'; G.t = 0; G.ducked = false; }
      }
    } else if (G.phase === 'aim') {
      this.agent.resetMoveTarget();
      if (!G.fired) this.play('Pistol_Aim_Neutral');
      if (!G.sees && G.lost > 0.5) { G.phase = 'close'; G.fired = false; }
      else if (G.t <= 0) {
        // The shot: heard by everyone in earshot, and it lands or not by the shared sum (combat.js shotChance).
        this.play('Pistol_Shoot', { once: true, fade: 0.04 }); G.fired = true; G.sure = false; G.loaded--; G.shots++; gunTurn(this.gun);
        area.noise(o.position, R.loud, this, 'shot');
        const hit = G.sees && Math.random() < shotChance(this, foe, dist), roll = Math.random();
        const res = hit ? shoot(this, foe, R, roll < 0.12 ? 'head' : roll < 0.3 ? (roll < 0.21 ? 'leftLeg' : 'rightLeg') : roll < 0.42 ? (roll < 0.36 ? 'leftArm' : 'rightArm') : 'body') : { hit: false, shot: true, damage: 0, attack: R.name };
        area.onShot?.(this, foe, res); foe.onStruck?.(res, this); this.lastShot = res;
        if (G.loaded <= 0 || G.shots >= G.burst) { G.phase = 'cover'; G.t = rand(...GUNMAN.cover); G.shots = 0; G.burst = Math.round(rand(...GUNMAN.burst)); G.at = this.findCover(area, fp); G.ducked = false; G.fired = false; G.repath = 0; }
        else G.t = rand(...GUNMAN.between);
      }
    } else {                                                        // 'close': get a clear line within range
      if (G.sees && dist <= GUNMAN.range) { G.phase = 'aim'; G.t = rand(...GUNMAN.aim); G.fired = false; this.agent.resetMoveTarget(); foe.onAimedAt?.(this, G.t); }
      else { go(G.last, BRAWL.jog); run(); }
    }
    if (face == null && speed > 0.3) face = Math.atan2(v.x, v.z);
    if (face != null) { let d = face - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 10); }
    o.rotation.y = this.yaw;
    this.bodyTo(p.x, p.y + CFG.height / 2, p.z);
  }

  /** A place to be that is not one of the area's spots: somewhere to stand and wait, or ('exit') a door to leave by. */
  static point(p, type = 'stand', yaw = 0) {
    const v = new THREE.Vector3(p.x ?? p[0], p.y ?? p[1], p.z ?? p[2]);
    return { type, seat: v, approach: v.clone(), yaw, claimedBy: null, temp: true };
  }

  /** Go to `spot` now, whatever you were doing (a routine's next step, or home for the night). anim: what to do
   *  there; carry: walk with a crate in your arms. A sitter stands up and steps out from the chair first. */
  sendTo(spot, { anim = null, carry = false, now = false, sure = false, run = false } = {}) {
    // (carry: they take up the crate that stands where they are, and go without if there is none, D-122. now: they come
    // in at a door with it in their arms. What they still carry when they are sent on without it is set down first.)
    this.setHurry(run);
    this.dest = spot; this.actAnim = anim; this.fetch = carry && !this.carried && !now; this.sure = sure; this.shed = !carry && !!this.carried;
    if (carry && now) this.setCarry(true);
    if (this.state === 'load' || this.state === 'rise' || this.state === 'glide' || this.state === 'hit' || this.state === 'fight' || this.state === 'yield' || this.state === 'take' || this.state === 'flee' || this.state === 'down' || this.state === 'burn' || this.state === 'swim' || this.state === 'dead') return;   // goes on from there when that is over
    if (this.state === 'act' && this.spot?.type === 'sit' && !this.spot.noGlide && this.spot !== spot) this.leave(this.area);
    else this.next(this.area);
  }
  /** At a jog, until they get there (coming to see who is in the water: D-125), or at their own walk again. */
  /** Run somebody down (src/watch.js): make for `to` at `pace` metres a second. Called a few times a second; `chaseEnd` when it is over. */
  chase(to, pace) {
    if (!this.canBeSent()) return false; this.chasing = true; this.sprints = pace > 4.4;
    if (this.state !== 'walk' || !this.spot?.chase) { const s = NPC.point(to); s.chase = true; this.sendTo(s, { run: true }); }
    if (this.spot?.chase) { this.spot.approach.set(to.x, to.y, to.z); this.spot.seat.copy(this.spot.approach); this.agent.requestMoveTarget(to); this.stuck = 0; this.going = null; }
    this.agent.maxSpeed = pace * this.sheet.moveFactor; this.agent.maxAcceleration = 13; return true;
  }
  chaseEnd() { if (!this.chasing) return; this.chasing = false; this.sprints = false; if (this.agent) this.agent.maxAcceleration = 6; this.hurry = true; this.setHurry(false); if (this.state === 'walk' && this.spot?.chase) { this.spot.approach.copy(this.obj.position); this.agent.requestMoveTarget(this.agent.position()); } }
  setHurry(on) { if (!!on === !!this.hurry || !this.agent) return; this.hurry = !!on; this.agent.maxSpeed = (on ? BRAWL.jog : this.pace) * this.sheet.moveFactor; if (!on) this.gait = null; }
  /** Leave this place by the door at `door` (then the area takes this person out). */
  goHome(door) { this.leaving = true; this.sendTo(NPC.point(door, 'exit')); }
  /** True when this person can be sent somewhere (not in the middle of a fight or of sitting down). */
  canBeSent() { return this.state === 'act' || this.state === 'walk' || this.state === 'stroll'; }

  /** A crate carried in the arms (and the walk that goes with it), or nothing. */
  setCarry(on) {
    if (!!on === !!this.carried) return;
    if (on) {
      this.carried = new THREE.Mesh(CARRY_GEO, (carryMat ??= new THREE.MeshLambertMaterial({ color: 0xe6dccb, map: texture('crate_side.jpg') })));
      // (As big as any other crate, whoever has it: a woman is drawn smaller, what she carries is not.)
      this.carried.position.set(0, ...CARRIED.at); this.carried.scale.setScalar(1 / this.scale); this.carried.castShadow = true;
      this.obj.add(this.carried);
    } else { this.obj.remove(this.carried); this.carried = null; if (this.handsFor === 'crate') this.handsOn(null); }
  }
  /** What they had in their arms falls to the ground, a real crate from there on (D-120; Matt, Dec 22: "if I hit
   *  someone carrying a crate they fall down and the crate just floats in the air"). */
  dropCarried() {
    const c = this.carried; if (!c) return null;
    const A = this.area, p = c.getWorldPosition(new THREE.Vector3()), v = this.agent?.velocity?.() || { x: 0, z: 0 };
    this.setCarry(false);
    if (!A?._addDynamic || A.full) return null;
    // (A hand's breadth clear of their chest: begun inside their solid shape, it was thrown off it.)
    const d = A._addDynamic(`crate-n${this.index}-${(A.spillN = (A.spillN || 0) + 1)}`, crateMesh(), CARRIED.half, [p.x + Math.sin(this.yaw) * 0.14, p.y, p.z + Math.cos(this.yaw) * 0.14], { density: 0.5 });
    A.fell.push(d); d.spill = 0;                                  // (not kept with the place: A.spillTick clears it away)
    const s = Math.sin(this.yaw), k = Math.cos(this.yaw);
    d.body.setRotation({ x: 0, y: Math.sin(this.yaw / 2), z: 0, w: Math.cos(this.yaw / 2) }, true);
    d.body.setLinvel({ x: v.x * 0.6 + s * CARRIED.toss, y: 0.2, z: v.z * 0.6 + k * CARRIED.toss }, true);
    d.body.setAngvel({ x: k * 1.6, y: rand(-0.8, 0.8), z: -s * 1.6 }, true);
    return d;
  }

  // ---- Hands on what they are doing (D-120, src/reach.js) ----
  /** Put their hands to something: l, r: { p, f, n } in the world (or null: that arm goes with the clip), and how far
   *  they bend over it. Called each frame by whoever gives them the work; `handsOn(null)` lets go. */
  handsOn(l, r = null, lean = 0, what = null, twist = 0) {
    this.handsFor = l || r || lean ? what : null;
    if (!l && !r && !lean && !this.reach) return;
    this.reaching().to(l, r, lean, twist);
  }
  /** What puts their hands to things and bends their back (src/reach.js), made the first time it is wanted. */
  reaching() { return (this.reach ??= new Reach(this.obj, handsInfo()?.outfits?.[this.look?.outfit] || null, this.scale)); }
  /** Their feet stood where the work wants them, and the hips over them (src/stance.js); off, they are the clip's again. */
  stand(on) { if (on || this.stance) (this.stance ??= new Stance(this.obj, this.scale)).on = on; return this.stance; }
  /** Something in their hands to be looked at while they talk (src/inhand.js): returns it, or null if they are sitting. */
  takeHold(what) { if (this.state === 'act' && this.spot?.type === 'sit') return null; return (this.show ??= new InHand(this)).set(what); }
  /** Both palms on the sides of a crate: the one in their arms, wherever it is on its way, or the one they reach for
   *  (`at` x, y, z and the way it is turned). lean: how far they bend to it. */
  carryHands(at = null, lean = 0) {
    const G = CARRIED, m = this.scale, H = (this._crateHands ??= [-1, 1].map((sg) => ({ sg, p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(), firm: true })));
    let y = this.yaw, cx, cy, cz;
    if (at) { y = at.yaw; cx = at.x; cy = at.y; cz = at.z; } else {
      const c = this.carried.position, s = Math.sin(this.yaw), k = Math.cos(this.yaw), q = this.obj.position;
      y += this.carried.rotation.y; cx = q.x + (k * c.x + s * c.z) * m; cy = q.y + c.y * m; cz = q.z + (k * c.z - s * c.x) * m;
    }
    const s = Math.sin(y), k = Math.cos(y);
    for (const h of H) {
      // (Their left is +x of the body: the right hand's palm faces their left, and the other way about.)
      const x = h.sg * G.half[0], z = -G.grip[1];
      h.p.set(cx + k * x + s * z, cy + G.grip[0], cz - s * x + k * z);
      h.f.set(s, 0.35 - lean * 1.1, k).normalize(); h.n.set(-h.sg * k, 0, h.sg * s);
    }
    this.handsOn(H[1], H[0], lean, 'crate');
  }

  // ---- Taking a crate up and setting it down (D-122; the crates that stand at errands' ends: src/work.js Errands) ----
  /** Begin to take up the crate that stands where they are, or (up false) to set down the one they carry: at its place
   *  here, or with none free, on the ground before them. Returns false if there is nothing to take. then: 'next',
   *  'arrive' or 'walk' (what they do after it). */
  startLoad(up, then) {
    const E = this.area.errands, o = this.obj.position; let slot = up ? E.top(this.spot) : this.shed ? null : E.free(this.spot);
    const far = slot ? Math.hypot(slot.x - o.x, slot.z - o.z) : 9;
    if (far > 1.5) slot = null;
    if (up && !slot) return false;
    if (!slot) { const y = this.yaw; slot = { x: o.x + Math.sin(y) * 0.55, y: o.y, z: o.z + Math.cos(y) * 0.55, yaw: y, up: 0, d: null, loose: true }; }
    this.agent.resetMoveTarget(); this.aside = null; this.going = null;
    this.load = { up, slot, then, t: 0, more: Math.max(0, 1 - this.scale) * 2, low: slot.up < LOAD.low, at: { x: slot.x, y: slot.y + CARRIED.half[1], z: slot.z, yaw: slot.yaw } };
    this.state = 'load'; this.play('Idle_Loop', { fade: 0.25 });
    return true;
  }
  stepLoad(dt, area) {
    const L = this.load, o = this.obj.position, p = this.agent.position(), D = (L.up ? LOAD.up : LOAD.down) * (L.low ? 1.25 : 1);
    o.set(p.x, p.y, p.z);
    const want = Math.atan2(L.at.x - o.x, L.at.z - o.z), off = Math.abs(Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)));
    this.yaw = turnBy(this.yaw, want, dt, 6);
    if (off < 0.35 || L.t > 0) L.t += dt;
    const u = L.t / D;
    // (Somebody has taken it from under their hands: they straighten up and go without.)
    if (L.up && !this.carried && !area.errands.has(L.slot)) { this.endLoad(); this.next(area); return; }
    if (L.low) this.play(u > 0.02 && u < (L.up ? 0.55 : 0.68) ? 'Crouch_Idle_Loop' : 'Idle_Loop', { fade: 0.35 });
    if (L.up && !this.carried && u >= 0.42) { area.errands.take(L.slot); this.setCarry(true); }
    if (!L.up && this.carried && u >= 0.62) { this.setCarry(false); if (L.slot.loose) this.leaveCrate(L.at); else area.errands.put(L.slot); }
    this.loadHands();
    if (u >= 1) { const then = L.then; this.endLoad(); if (then === 'arrive') this.arrive(); else if (then === 'next') this.next(area); else { this.state = 'walk'; this.agent.requestMoveTarget({ ...this.spot.approach }); } }
  }
  /** The crate between where it stands and their arms, and the hands on it all the way. */
  loadHands() {
    const R = this.reach?.arm, L = this.load, D = (L.up ? LOAD.up : LOAD.down) * (L.low ? 1.25 : 1), u = L.t / D;
    if (R && R.l.w > 0.8 && Math.max(R.l.short || 0, R.r.short || 0) > 0.005) L.more = Math.min(LOAD.more, (L.more || 0) + 0.02);
    const bend = (L.more || 0) + (L.low ? LOAD.deep : L.slot.up < 0.7 ? LOAD.over : LOAD.bend);
    const k = L.up ? ease(Math.min(1, Math.max(0, (u - 0.42) / 0.46))) : 1 - ease(Math.min(1, u / (L.low ? 0.44 : 0.62)));          // 0 where it stands, 1 in their arms
    if (this.carried) {
      const m = this.scale, s = Math.sin(this.yaw), c = Math.cos(this.yaw), o = this.obj.position, dx = (L.at.x - o.x) / m, dz = (L.at.z - o.z) / m, C = this.carried.position;
      const lift = 0.06 * Math.sin(Math.PI * Math.min(1, k * 1.6));                       // (up off what it stands on before it comes in to them)
      C.set((c * dx - s * dz) * (1 - k), ((L.at.y - o.y) / m) * (1 - k) + CARRIED.at[0] * k + lift, (s * dx + c * dz) * (1 - k) + CARRIED.at[1] * k + (L.low ? 0.12 * Math.sin(Math.PI * k) : 0));      // (and out past their knees and their face)
      this.carried.rotation.y = Math.atan2(Math.sin(L.at.yaw - this.yaw), Math.cos(L.at.yaw - this.yaw)) * (1 - k);
      this.carryHands(null, bend * (1 - k));
    } else if (L.up ? u > 0.06 : u < 0.72) this.carryHands(L.at, bend); else this.handsOn(null);
  }
  endLoad() { this.load = null; this.fetch = false; this.shed = false; if (this.carried) { this.carried.position.set(0, ...CARRIED.at); this.carried.rotation.y = 0; } else if (this.handsFor === 'crate') this.handsOn(null); }
  /** A crate set down where there is no place of its own: it lies about like one that was dropped. */
  leaveCrate(at) {
    const A = this.area; if (!A?._addDynamic || A.full) return null;
    const d = A._addDynamic(`crate-n${this.index}-${(A.spillN = (A.spillN || 0) + 1)}`, crateMesh(), CARRIED.half, [at.x, at.y + 0.004, at.z], { density: 0.5 });
    d.body.setRotation({ x: 0, y: Math.sin(at.yaw / 2), z: 0, w: Math.cos(at.yaw / 2) }, true); d.spill = 0; return d;
  }

  // ---- At work (D-122, src/work.js) ----
  /** Whether what they do at `spot` is its work, with their hands on it: not while they talk, or are there for something else. */
  works(spot) { const a = this.actAnim ?? spot?.anim; return !!spot?.work && !spot.temp && (!a || a === 'Interact'); }
  /** In the middle of something that wants finishing (a log half split): they see it through before they go. Only while it
   *  is there to be seen. */
  finishing(area) {
    const w = this.work?.live; if (!w || this.state !== 'act') return false;
    if (w.done || !w.busy || area.time - (w.seen ?? -9) > 0.5) return false;
    w.leaving = true; this.quit = true; return true;
  }
  workTick(dt, near) {
    const s = this.spot, on = near && this.state === 'act' && (!this.talkWas || this.work?.live) && !this.limpNow && this.works(s) && (this.work?.live || Math.abs(Math.atan2(Math.sin(s.yaw - this.yaw), Math.cos(s.yaw - this.yaw))) < 0.3);
    if (!on) { if (this.work) { this.work.end(); this.work = null; } return; }
    if (this.work?.spot !== s) { this.work?.end(); this.work = new Work(this, s); }
    this.work.tick(dt);
  }

  /** A random place they can walk to (or, failing that, any spot's approach point). (The walking map also has floor
   *  inside the buildings and on some roofs, which nobody can get to: until D-122 somebody out for a stroll could be
   *  sent there, and went to and fro in front of the wall it was behind for up to a minute and a half.) */
  randomPlace(area) {
    const from = this.agent ? this.agent.position() : area.spots[0]?.approach;
    const r = from ? area.query.findRandomPointAroundCircle({ x: from.x, y: from.y, z: from.z }, 45) : area.query.findRandomPoint();
    if (r.success) return new THREE.Vector3(r.randomPoint.x, r.randomPoint.y, r.randomPoint.z);
    const s = area.spots[Math.floor(Math.random() * area.spots.length)];
    return s.approach.clone();
  }

  /** No spot free: walk to a random place, then look for a spot again. */
  stroll(area) {
    this.spot = null;
    this.target = this.randomPlace(area);
    this.agent.requestMoveTarget({ x: this.target.x, y: this.target.y, z: this.target.z });
    this.state = 'stroll'; this.stuck = 0; this.going = null; this.aside = null;
  }

  play(name, { once = false, fade = 0.2 } = {}) {
    if (this.limpNow) return;                                   // (limp: the bones are the ragdoll's, no clip moves them)
    if (this.currentName === name && !once) return;
    const a = this.actions[name] ??= this.mixer.clipAction(clips[name]);
    a.reset();
    a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
    a.clampWhenFinished = once;
    a.setEffectiveTimeScale(1); a.setEffectiveWeight(1);
    if (this.current && this.current !== a) a.crossFadeFrom(this.current, fade, false);
    a.play();
    this.current = a; this.currentName = name;
  }

  /** Where a sitter stands just before sitting (and just after rising): in front of the seat, facing away from it. */
  seatFront(s, out) {
    const f = sitForward * this.scale;
    return out.set(s.seat.x + Math.sin(s.yaw) * f, s.approach.y, s.seat.z + Math.cos(s.yaw) * f);
  }

  /** Getting into or out of a chair smoothly (phase 1 step 2, D-060): instead of jumping from where they arrived to
   *  the seat, people step round the side of the chair to stand in front of it, turning as they go, and back out the
   *  same way after they stand up. A curve from a to b bending round c, over `dur` seconds. */
  glide(a, b, out, dur = GAIT.seat[0]) {
    const s = this.spot, side = this.index % 2 ? 1 : -1;
    const c = new THREE.Vector3(s.seat.x + Math.cos(s.yaw) * 0.7 * side, s.approach.y, s.seat.z - Math.sin(s.yaw) * 0.7 * side);
    this.path = { a: a.clone(), b: b.clone(), c, t: 0, dur, out, yaw0: this.yaw };
    this.state = 'glide';
  }

  arrive(instant = false) {
    const s = this.spot; this.setHurry(false); this.stoodAt = this.obj.position.y;
    this.agent.resetMoveTarget();
    this.queued = null;
    if (s.type === 'exit') { this.left = true; this.state = 'act'; this.timer = 1e9; this.onArrive?.(s); return; }     // through the door: gone
    // (Into a seat or a bed the body is placed, facing as it must. At a place to stand or work they turn to face
    // it over the next moment, in `update`: they used to be turned there in one frame.)
    if (instant || s.type === 'sit' || s.type === 'sleep') this.yaw = s.yaw;
    // Whatever was carried is set down in its place here, before anything else (D-122).
    if (this.carried) { if (!instant && this.startLoad(false, 'arrive')) return; this.setCarry(false); }
    if (s.type === 'sit') {
      // The sit pose moves the hips behind the feet, so stand that far in front of the seat.
      // Rest the seat of the trousers on the seat (s.seatH above the floor); a smaller person sits a little higher.
      const f = sitForward * this.scale, up = (s.seatH ?? sitBottom) - sitBottom * this.scale;
      this.obj.position.set(s.seat.x + Math.sin(s.yaw) * f, s.seat.y + up, s.seat.z + Math.cos(s.yaw) * f);
      this.keepSpace(this.obj.position); this.perch = null;
      // (Onto a stool they go up as they sit: they were put at its height in one frame, 32 cm, before they had begun to. D-145.)
      if (!instant && Math.abs(s.seat.y + up - this.stoodAt) > 0.02) { this.perch = { from: this.stoodAt, to: s.seat.y + up, t: 0, dur: clips.Sitting_Enter.duration }; this.obj.position.y = this.stoodAt; }
      const sat = this.actAnim || 'Sitting_Idle_Loop';
      if (instant) this.play(sat, { fade: 0 });
      else { this.play('Sitting_Enter', { once: true }); this.queued = { t: clips.Sitting_Enter.duration - 0.05, name: sat }; }
      this.timer = rand(12, 35);
    } else if (s.type === 'sleep') {
      // The spot's seat is the middle of the mattress top and its yaw points at the headboard: turn the lying body to
      // match, then put the top of the head s.head metres towards the headboard (on the pillow), with the back
      // resting on the mattress. The bed is sized so the feet of the tallest person stay inside the footboard.
      this.yaw = s.yaw - lie.angle;
      const c = lie.crown.clone().multiplyScalar(this.scale).applyAxisAngle(new THREE.Vector3(0, 1, 0), this.yaw);
      const reach = s.head ?? 0.9;
      this.obj.position.set(s.seat.x + Math.sin(s.yaw) * reach - c.x, s.seat.y - lie.low * this.scale + 0.12,
        s.seat.z + Math.cos(s.yaw) * reach - c.z);
      this.play('Lie_Idle', { fade: instant ? 0 : 0.4 });
      this.timer = rand(25, 60);
    } else if (s.type === 'work') {
      // (Hands on the work itself, D-122: `workTick`. Somewhere with nothing to do to it, they stand.)
      this.play(this.works(s) ? TASKS[s.work.do].clip : this.actAnim || s.anim || pick(STAND_ANIMS));
      this.timer = rand(8, 18);
    } else {
      this.play(this.works(s) ? TASKS[s.work.do].clip : this.actAnim || s.anim || (this.person ? 'Idle_Loop' : pick(STAND_ANIMS)));
      this.timer = rand(2.5, 7);
    }
    if (instant) this.timer *= Math.random();
    this.state = 'act';
    this.onArrive?.(s);
  }

  /**
   * Getting on (D-083): a walker the crowd's steering has stopped dead behind someone standing in the way steps
   * round them, to their own right first (two people meeting both do, and pass), then the other side; and someone
   * with nowhere they must be gives the place up after a few tries and goes somewhere else. Measured before this:
   * with 50 people in town, a walker stood stuck like that about once every ten seconds, some for over 20 s (and
   * after 45 s was put at their place wherever they stood). `to`: where they are going. Returns 'elsewhere' if they
   * have given up, 'near' if they are stopped within a step or two of it (someone is standing where they meant to),
   * or nothing.
   */
  getOn(dt, area, p, to) {
    const G = (this.going ??= { x: p.x, z: p.z, t: 0, tries: 0, side: 1, round: 0, far: 0, since: 0 });
    if (this.wayFor(dt, area, p, to)) { G.t = 0; G.round = 0; return null; }
    // (since: seconds since they last covered three metres of ground: the measure of getting nowhere at all.)
    G.since += dt;
    if (Math.hypot(p.x - G.x, p.z - G.z) > GAIT.moved) { G.far += Math.hypot(p.x - G.x, p.z - G.z); G.x = p.x; G.z = p.z; G.t = 0; if (G.far > 3) { G.far = 0; G.since = 0; } } else G.t += dt;
    // (Tried and failed is forgotten once they are well away from where it was: not for steps taken to one side and back, D-122.)
    if (G.tries && Math.hypot(p.x - G.sx, p.z - G.sz) > 3) G.tries = 0;
    if (G.round > 0 && (G.round -= dt) <= 0) this.agent.requestMoveTarget({ x: to.x, y: to.y, z: to.z });     // round them: on to where they were going
    const left = Math.hypot(to.x - p.x, to.z - p.z);
    if (G.t < GAIT.blocked || G.round > 0) return null;
    if (left < GAIT.near) return left > 0.5 && G.t > GAIT.blocked * 1.5 ? 'near' : null;
    // (Measured: most walkers the crowd's steering stops have nobody within a step of them: they are held by people
    // a little further off, or at a corner of the walking map. A short way to one side and on gets them all going,
    // so nobody is looked for: stopped is stopped.)
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);              // ahead is the way they were walking when they were stopped
    G.t = 0;
    if (!G.tries) { G.sx = p.x; G.sz = p.z; }
    if (++G.tries > GAIT.tries && !this.person) { this.going = null; return 'elsewhere'; }
    // (Their own right, seen from above, is (-fz, fx). A side with no floor a step that way is no way round.)
    const [side, on, hold] = GAIT.round;
    for (const k of [G.side, -G.side]) {
      const wx = p.x - fz * k * side + fx * on, wz = p.z + fx * k * side + fz * on, q = area.onNav(wx, p.y, wz);
      if (Math.hypot(q.x - wx, q.z - wz) > 0.5 || Math.abs(q.y - p.y) > 0.6) continue;
      this.agent.requestMoveTarget({ x: q.x, y: q.y, z: q.z }); G.round = hold; G.side = -k; this.sidesteps = (this.sidesteps || 0) + 1;
      break;
    }
    return null;
  }

  /** Whoever has the way keeps it: someone others already stand aside for, then those with work in hand (the sisters, a
   *  crate), then the six, then by number. */
  get right() { return (this.state === 'flee' ? 2000 : 0) + (this.passT > this.area.time ? 1000 : 0) + (this.sister || this.carried ? 500 : 0) + (this.person ? 300 : 0) + (this.index % 251) / 251; }
  /** Held up by somebody (YIELD): true while they stand aside for them. */
  wayFor(dt, area, p, to) {
    const Y = this.aside;
    if (Y) {
      const o = Y.to.obj.position; Y.t += dt; Y.to.passT = area.time + 0.6;
      const by = (o.x - Y.x) * Y.wx + (o.z - Y.z) * Y.wz > YIELD.past && Math.hypot(o.x - p.x, o.z - p.z) > 0.75, off = Math.hypot(o.x - p.x, o.z - p.z) > 3.2;
      if (by || off || Y.t > YIELD.most || Y.to.gone || (Y.t > 1.5 && Y.to.state !== 'walk' && Y.to.state !== 'stroll' && Y.to.state !== 'flee')) { this.aside = null; this.heldT = 0; this.agent.requestMoveTarget({ x: to.x, y: to.y, z: to.z }); return false; }
      if (!Y.there && Math.hypot(Y.at.x - p.x, Y.at.z - p.z) < 0.22) { Y.there = true; this.agent.resetMoveTarget(); }
      // (Once they have come to a stop: until D-123 they turned the way they went as well, in the same frame, and so faster than anyone can.)
      const go = this.agent.velocity(); if (Y.there && Math.hypot(go.x, go.z) <= 0.15) this.yaw = turnBy(this.yaw, Math.atan2(o.x - p.x, o.z - p.z), dt, 5);
      return true;
    }
    const w = this.agent.desiredVelocity(), v = this.agent.velocity(), ws = Math.hypot(w.x, w.z);
    if (ws < 0.4 || (v.x * w.x + v.z * w.z) / ws > ws * YIELD.slow) { this.heldT = 0; return false; }
    if ((this.heldT = (this.heldT || 0) + dt) < YIELD.after) return false;
    let who = null, bd = YIELD.meet, still = null;
    for (const m of area.npcs) {
      if (m === this || !m.agent) continue;
      const q = m.obj.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d > bd || Math.abs(q.y - p.y) > 0.8 || (dx * w.x + dz * w.z) < 0.2 * d * ws) continue;
      if (m.state === 'walk' || m.state === 'stroll' || m.state === 'flee') { if (m.aside) continue; const u = m.agent.desiredVelocity(); if (u.x * w.x + u.z * w.z < 0.1 * ws * Math.hypot(u.x, u.z)) { who = m; bd = d; } }
      else if (m.state === 'act' && m.spot?.type === 'stand' && !m.person && !m.gunman) still = m;
    }
    // (You, coming the other way: they always give way to you. You take no part in the giving, so you are seen as a walker is.)
    const H = area.hero;
    if (H && !H.gone && H.pos && !H.swimming) {
      const dx = H.pos.x - p.x, dz = H.pos.z - p.z, d = Math.hypot(dx, dz), fx = -Math.sin(H.yaw), fz = -Math.cos(H.yaw);
      if (d < bd && Math.abs(H.pos.y - 0.9 - p.y) < 0.9 && dx * w.x + dz * w.z > 0.2 * d * ws && fx * -dx + fz * -dz > 0.3 * d) {
        const as = (area.heroAsWalker ??= { hero: H, get gone() { return this.hero.gone; }, get state() { return this.hero.speed > 0.3 ? 'walk' : 'act'; }, obj: { get position() { return H.pos; } }, agent: { desiredVelocity: () => ({ x: -Math.sin(H.yaw), z: -Math.cos(H.yaw) }), corners: () => [] }, passT: 0 });
        this.heldT = 0; return this.standAside(as);
      }
    }
    if (who) { if (this.right < who.right) { if (this.standAside(who) || who.standAside(this)) this.heldT = 0; } else if (who.standAside(this) || this.standAside(who)) this.heldT = 0; return !!this.aside; }
    // (Somebody with nothing to do standing in the way moves on when someone has stood behind them for a moment.)
    if (still && this.heldT > YIELD.ask) { still.timer = Math.min(still.timer, 0.05); this.heldT = 0; }
    return false;
  }
  /** Step to a place out of `who`'s way, and wait there until they are past. False if there is none in reach. */
  standAside(who) {
    if (this.aside || !this.going || !this.agent || (this.state !== 'walk' && this.state !== 'stroll')) return false;
    const A = this.area, p = this.obj.position, o = who.obj.position, u = who.agent.desiredVelocity(), us = Math.hypot(u.x, u.z) || 1, wx = u.x / us, wz = u.z / us;
    // (The way they will take: from where they stand by the next corners of their path.)
    const way = [o, ...who.agent.corners().slice(0, 3)]; if (way.length < 2) way.push({ x: o.x + wx * 3, z: o.z + wz * 3 });
    const off = (x, z) => { let d = Infinity; for (let i = 1; i < way.length; i++) { const a = way[i - 1], b = way[i], ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1e-6, t = Math.max(0, Math.min(1, ((x - a.x) * ex + (z - a.z) * ez) / l2)); d = Math.min(d, Math.hypot(a.x + ex * t - x, a.z + ez * t - z)); } return d; };
    const found = [];
    for (const back of YIELD.back) for (const s of YIELD.side) for (const k of [1, -1]) {
      const x = p.x + wx * back - wz * s * k, z = p.z + wz * back + wx * s * k, q = A.onNav(x, p.y, z), d = Math.hypot(q.x - p.x, q.z - p.z);
      if (Math.hypot(q.x - x, q.z - z) > 0.3 || Math.abs(q.y - p.y) > 0.5 || off(q.x, q.z) < YIELD.clear) continue;
      if (A.npcs.some((m) => m !== this && m !== who && Math.hypot(m.obj.position.x - q.x, m.obj.position.z - q.z) < 0.55)) continue;
      found.push([d, q]);
    }
    // (The nearest they can really walk to: not one the other side of a wall.)
    let best = null;
    for (const [d, q] of found.sort((a, b) => a[0] - b[0]).slice(0, 5)) {
      const w = A.query.computePath({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z }), P = w?.success ? w.path : null; if (!P?.length) continue;
      let len = 0; for (let i = 1; i < P.length; i++) len += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
      const e = P[P.length - 1]; if (Math.hypot(e.x - q.x, e.z - q.z) < 0.25 && len < d * 1.6 + 0.3) { best = q; break; }
    }
    if (!best) return false;
    this.aside = { to: who, at: best, x: (p.x + o.x) / 2, z: (p.z + o.z) / 2, wx, wz, t: 0, there: false }; who.passT = A.time + 0.6; this.stoodAside = (this.stoodAside || 0) + 1;
    this.agent.requestMoveTarget({ x: best.x, y: best.y, z: best.z });
    return true;
  }

  /** The legs for going at `speed`: the walk (or the carrying walk) played at the rate that keeps the foot on the
   *  ground where it is (the pace each walk's feet are made for is measured: assets.js PACE), or standing. */
  stepAt(speed) {
    if (this.sore?.back > 0) { this.play(this.walk, { fade: 0.1 }); this.current.setEffectiveTimeScale(-0.8); this.stepping = false; return; }       // (starting back from what they hit: src/duck.js)
    this.stepping = speed > (this.stepping ? GAIT.stop : GAIT.start);
    if (!this.stepping) { this.play('Idle_Loop'); return; }
    const clip = this.carried ? 'Walk_Carry_Loop' : this.walk;
    this.play(clip); this.current.setEffectiveTimeScale(Math.max(GAIT.rate[0], Math.min(GAIT.rate[1], speed / (PACE[clip] * this.scale))));
  }

  /** The legs for running at `speed` (D-088): the jog, or the sprint when they are going flat out and near the
   *  sprint's own pace, each played at the rate that keeps the foot on the ground where it is; and the walk while
   *  they are slower than a trot (a run played slowly hangs in the air, and looked like gliding). Which of the three
   *  is by their speed against the pace each clip is made for (GAIT.jogAt, sprintAt: the share of that pace at which
   *  they drop back to the slower one, and at which they take the faster one up). False if they are hardly moving:
   *  whoever asked stands them as suits. */
  runAt(speed, flatOut = false) {
    if (speed <= 0.3) { this.gait = null; return false; }
    const s = this.scale, was = this.gait;
    const gait = flatOut && speed > RUN.sprint * s * GAIT.sprintAt[was === 'sprint' ? 0 : 1] ? 'sprint'
      : speed > RUN.jog * s * GAIT.jogAt[was === 'jog' || was === 'sprint' ? 0 : 1] ? 'jog' : 'walk';
    this.gait = gait;
    if (gait === 'walk') { this.play(this.walk); this.current.setEffectiveTimeScale(Math.max(GAIT.rate[0], Math.min(GAIT.rate[1], speed / (PACE[this.walk] * s)))); return true; }
    this.play(gait === 'sprint' ? 'Sprint_Loop' : 'Jog_Fwd_Loop');
    this.current.setEffectiveTimeScale(Math.max(GAIT.runRate[0], Math.min(GAIT.runRate[1], speed / (RUN[gait] * s))));
    return true;
  }

  /** Whether they are looking at you just now, and where their head should be turned (LOOK). */
  lookTick(dt) {
    if (this.state === 'held') return;                            // (their head is where the arm round it has it)
    const hero = this.area?.hero, p = this.obj.position; let yaw = 0, pitch = 0;
    const can = hero && !hero.gone && this.agent && !this.left && (this.state === 'act' || this.state === 'walk' || this.state === 'stroll' || this.swim?.phase === 'ashore') && this.spot?.type !== 'sleep';
    if (can) {
      const e = hero.camera.position, dx = e.x - p.x, dz = e.z - p.z, d = Math.hypot(dx, dz), headY = p.y + 1.62 * this.scale - (this.spot?.type === 'sit' && this.state === 'act' ? 0.45 : 0);
      const rel = Math.atan2(Math.sin(Math.atan2(dx, dz) - this.yaw), Math.cos(Math.atan2(dx, dz) - this.yaw));
      if (d < LOOK.near && Math.abs(e.y - headY) < 2 && Math.abs(rel) < LOOK.front && !(hero.crouched && unaware(this))) {      // (nobody looks round at somebody they have no idea of: D-152)
        if ((this.lookT = (this.lookT ?? rand(0.2, 1.2)) - dt) <= 0) { this.looking = !this.looking; this.lookT = rand(...(this.looking ? LOOK.hold : LOOK.away)); }
        if (this.looking || d < LOOK.close || hero.armed || hero.wields || (hero.crouched && this.aware >= 1)) {
          yaw = Math.max(-LOOK.yaw, Math.min(LOOK.yaw, rel)); pitch = Math.max(-LOOK.pitch, Math.min(LOOK.pitch, Math.atan2(e.y - headY, Math.max(0.4, d))));
        }
      } else { this.looking = false; this.lookT = undefined; }
    }
    // (Somebody in the water, or alight: they watch them, and turn on their feet to if a neck does not reach. D-125.)
    const E = this.eyes;
    if (E && ((E.t -= dt) <= 0 || E.who.gone)) this.eyes = null;
    else if (E && this.agent && !this.left && this.spot?.type !== 'sleep' && (this.state === 'act' || this.state === 'walk' || this.state === 'stroll')) {
      const you = !E.who.obj, q = you ? E.who.pos : E.who.obj.position, sea = E.who.swim?.low || E.who.rag?.inSea, dx = q.x - p.x, dz = q.z - p.z, want = Math.atan2(dx, dz), rel = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw)), y = q.y + (you ? 0.6 : sea ? 0.1 : 1.5);
      if (this.state === 'act' && this.spot?.temp && this.spot.type === 'stand') this.spot.yaw = want;
      if (Math.abs(rel) < 2) { yaw = Math.max(-LOOK.yaw, Math.min(LOOK.yaw, rel)); pitch = Math.max(-LOOK.down, Math.min(LOOK.pitch, Math.atan2(y - p.y - 1.62 * this.scale, Math.max(0.8, Math.hypot(dx, dz))))); }
    }
    // (A crash a moment ago: their head goes that way, as far as a neck turns, unless they are already looking at you.)
    const H = this.crashAt;
    if (H && (H.t -= dt) <= 0) this.crashAt = null;
    else if (H && !yaw && !pitch && this.agent && !this.left && (this.state === 'act' || this.state === 'walk' || this.state === 'stroll') && this.spot?.type !== 'sleep') {
      const want = Math.atan2(H.x - p.x, H.z - p.z), rel = Math.atan2(Math.sin(want - this.yaw), Math.cos(want - this.yaw));
      yaw = Math.max(-LOOK.yaw, Math.min(LOOK.yaw, rel)); if (H.low) pitch = -0.62;      // (something on the ground)
      // (Up in the sky, a flare: they tip their heads back, and turn on their feet if they are only standing there. D-142.)
      if (H.up) { if (Math.abs(rel) < 2.2) pitch = Math.min(LOOK.up, Math.atan2(H.y - p.y - 1.62 * this.scale, Math.max(1, Math.hypot(H.x - p.x, H.z - p.z)))); else yaw = 0; if (this.state === 'act' && this.spot?.type === 'stand' && this.spot.temp) this.spot.yaw = want; }
    }
    if (this.show?.eyes) [yaw, pitch] = this.show.eyes;            // (at what is in their hands)
    const k = Math.min(1, dt * LOOK.ease);
    this.lookYaw = (this.lookYaw || 0) + (yaw - (this.lookYaw || 0)) * k; this.lookPitch = (this.lookPitch || 0) + (pitch - (this.lookPitch || 0)) * k;
  }
  /** Turn the neck and head by the look, on top of whatever the animation has just set them to. */
  applyLook(dt = 0) {
    const y = this.lookYaw || 0; this.neckDip = (this.neckDip || 0) + ((this.dipNeck || 0) - (this.neckDip || 0)) * Math.min(1, dt * 9);       // (dipNeck: going under something, src/duck.js)
    const x = (this.lookPitch || 0) - this.neckDip; if (Math.abs(y) < 0.01 && Math.abs(x) < 0.01) return;
    if (this.neckBone === undefined) { this.neckBone = null; this.headBone = null; this.obj.traverse((o) => { if (o.isBone && o.name === 'neck_01') this.neckBone = o; else if (o.isBone && o.name === 'Head') this.headBone = o; }); }
    for (const [b, share] of [[this.neckBone, LOOK.neck], [this.headBone, 1 - LOOK.neck]]) {
      if (!b) continue;
      b.parent.getWorldQuaternion(_pq); _wq.copy(_pq).multiply(b.quaternion);
      // (Round the upright, then up or down about the line through their shoulders.)
      _wq.premultiply(_rq.setFromAxisAngle(_ax.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)), -x * share)).premultiply(_rq.setFromAxisAngle(_UP, y * share));
      b.quaternion.copy(_pq.invert()).multiply(_wq);
    }
  }

  leave(area) {
    if (this.spot.type === 'sit') {
      this.play('Sitting_Exit', { once: true });
      this.state = 'rise'; this.timer = clips.Sitting_Exit.duration; const y = this.obj.position.y; this.perch = Math.abs(y - this.spot.approach.y) > 0.02 ? { from: y, to: this.spot.approach.y, t: 0, dur: this.timer } : null;      // (and down off it as they stand)
    } else this.next(area);
  }

  /** Personal space (phase 1 step 2, D-060): the crowd steers walkers round each person's place on the walking map,
   *  so while someone steps round a chair or sits in it, that place follows their body (it used to stay where they
   *  arrived, so walkers passed through people sitting at tables). */
  keepSpace(p) {
    const a = this.agent.position();
    if (Math.hypot(a.x - p.x, a.z - p.z) > 0.15) this.agent.teleport({ x: p.x, y: this.spot?.approach.y ?? p.y, z: p.z });
  }

  /** One frame along a glide; at its end, sit down (in) or walk on (out). */
  stepGlide(dt, area) {
    const P = this.path, o = this.obj;
    P.t = Math.min(1, P.t + dt / P.dur);
    const t = P.t, u = 1 - t;
    const x = u * u * P.a.x + 2 * u * t * P.c.x + t * t * P.b.x, z = u * u * P.a.z + 2 * u * t * P.c.z + t * t * P.b.z;
    const dx = x - o.position.x, dz = z - o.position.z;
    o.position.set(x, P.a.y + (P.b.y - P.a.y) * t, z);
    this.keepSpace(o.position);
    // Face the way you step, then turn to sit facing the table (in) or away from the chair (out).
    const travel = Math.hypot(dx, dz) > 1e-4 ? Math.atan2(dx, dz) : this.yaw;
    // (For the first part of it they face the way they step; then they come round to how they will sit, no
    // faster than a person turns.)
    const end = P.out ? travel : this.spot.yaw;
    this.yaw = turnBy(this.yaw, t < 0.42 ? travel : end, dt, 10, GAIT.seat[1]);
    // (The steps round a chair are played at the pace they are taken, like any other walking.)
    this.play(this.walk); this.current.setEffectiveTimeScale(Math.max(0.5, Math.min(1.5, (dt > 0 ? Math.hypot(dx, dz) / dt : 0.7) / (PACE[this.walk] * this.scale))));
    if (t >= 1) { this.path = null; if (P.out) this.next(area); else this.arrive(); }
  }

  next(area) {
    if (this.finishing(area)) return; this.quit = false;
    // (First the crate they are to take from here, or the one they no longer carry, D-122.)
    if ((this.shed && this.carried && this.startLoad(false, 'next')) || (this.fetch && !this.carried && this.startLoad(true, 'next'))) return;
    if (this.fetch && this.sure && !this.carried) this.setCarry(true);         // (what the story has them carry, they carry)
    this.fetch = this.shed = false;
    const from = this.spot;
    // (The drifter has a camp, and does not wander the town: with nowhere to be, he is where he lives. D-155.)
    const to = this.dest || (this.gunman ? NPC.point(this.gunman.home, 'stand', this.gunman.homeYaw) : area.freeSpot(from)) || from || NPC.point(this.randomPlace(area));
    this.dest = null;
    if (from?.claimedBy === this) from.claimedBy = null;
    if (!to.temp) to.claimedBy = this;
    this.spot = to;
    // Leaving a chair or bed: step back onto the floor where this person arrived. (Only someone who got there: one
    // still walking to a seat when they are sent elsewhere was put at the seat's side at once, a jump of up to
    // 2.5 m in one frame, seen by the walking check on this build's first two runs: D-091.)
    if (from && from !== to && (from.type === 'sit' || from.type === 'sleep') && this.state !== 'glide' && this.state !== 'walk') {
      this.agent.teleport({ x: from.approach.x, y: from.approach.y, z: from.approach.z });
      this.obj.position.copy(from.approach);
    }
    this.agent.requestMoveTarget({ x: to.approach.x, y: to.approach.y, z: to.approach.z });
    this.state = 'walk'; this.stuck = 0; this.going = null; this.aside = null;
  }

  // --- a fighter (src/combat.js): hit by the same sum as everyone, and hitting back with it ---
  /** The middle of their body: their chest while they stand; where their hips really are while they lie (knocked
   *  down, knocked out or dead), so that whoever looks at them, aims at them or hits them finds them on the ground. */
  fightPos(out) {
    const p = this.obj.position;
    if (this.lying) {
      const h = (this.hips ??= this.obj.getObjectByName('pelvis'));
      if (h) { h.getWorldPosition(out); this.low = out.y - p.y < 0.6 * this.scale; out.y = Math.max(out.y, p.y + 0.12); return out; }
    }
    this.low = false;
    if (this.swim?.low) return out.set(p.x, p.y + 0.1, p.z);       // (in the water: what shows of them)
    return out.set(p.x, p.y + 0.95 * this.scale, p.z);
  }
  /** True from the moment they are knocked off their feet until they are up again (and for good once they are dead). */
  /** On their way up off the ground, and able to be hit (D-137). */
  get gettingUp() { return this.state !== 'dead' && (!!this.floored?.rise || (this.state === 'down' && this.rising > 0)); }
  get lying() { return !!this.floored || this.state === 'down' || this.state === 'dead'; }
  get fightRadius() { return this.lying && this.low ? 0.5 : CFG.radius; }
  get fightTall() { return this.swim?.low || (this.lying && this.low) ? 0.3 : 0.85; }
  /** The line they lie along, in the world: the middle of their head, and of their hips. */
  lieLine() { const L = (this._line ??= [new THREE.Vector3(), new THREE.Vector3()]); this.hips ??= this.obj.getObjectByName('pelvis'); this.headAt(L[0]); this.hips.getWorldPosition(L[1]); L[0].add(_lv.set(0, 0.085 * this.scale, 0).applyQuaternion(this._head.getWorldQuaternion(_lq))); return L; }
  /** Hit again as they lie there knocked flat, with their wits about them (`tumble`): it goes through them, and they are that much longer getting up. */
  flatHit(res, by) {
    if (!res.hit) return; this.lastHurtBy = by; this.foe = by; this.area.onHit?.(this, res, by); this.area.onWound?.(this, res, by);
    this.limpKnock('head', { x: (Math.random() - 0.5) * 0.6, y: -0.4, z: (Math.random() - 0.5) * 0.6 });
    if (!this.sheet.alive) { this.flat = false; this.downBy = by; if (res.lethal) this.die(by); else this.timer = rand(...BRAWL.down); } else this.timer = Math.max(this.timer, FALLS.ground);
  }
  /** Hit as they were getting up from where they lay limp (D-137): down they go again. */
  riseHit(res, by) {
    if (!res.hit) return; this.lastHurtBy = by; this.area.onHit?.(this, res, by); this.area.onWound?.(this, res, by);
    if (!this.sheet.alive) { if (res.lethal) this.die(by); else this.goDown(by); return; }
    this.goDown(by); this.flat = true; this.foe = by; this.calm = BRAWL.calm; this.timer = rand(...LIMP_FALL.flat); this.area.onFall?.(this, res, by);
  }
  /** On the ground they cannot get out of the way of a blow (src/combat.js: it lands). */
  get helpless() { return this.lying; }
  /** How fast they are going over the ground (m/s). */
  get speed() { if (!this.agent || this.lying) return 0; const v = this.agent.velocity(); return Math.hypot(v.x, v.z); }

  /** A blow was thrown at this person: they give up what they were doing, reel if it landed, then fight or run.
   *  A shove is not a blow: they stagger, look at whoever did it, and go back to their day, unless it keeps happening. */
  onStruck(res, by) {
    if (this.gone) return; if (this.lesson?.struck(res, by)) return;      // (they are showing you something: src/lessons.js, D-161)
    if (this.state === 'down' && this.rising > 0) { this.riseHit(res, by); return; }
    if (!this.agent || this.state === 'down' || this.state === 'dead') return;
    if (by && this.foe === by) res.knew = true;                     // (they were already at it: they know who this is, src/hurt.js)
    if (res.parried) {
      // Knocked aside, and theirs comes straight back, off the arm that did not do it (a bar, from where it is).
      const T = this.turns, B = this.bout, way = T?.way || 1; this.foe = by; this.calm = BRAWL.calm; this.guardUp = Math.min(this.guardUp, 0.2); this.cool = PARRY.answer; this.hitStop = 0.05;
      if (B) { B.phase = 'round'; B.t = 0; B.plan = [{ side: (way > 0) === !!this.wields ? 'right' : 'left', kind: 'light' }]; } return;
    }
    if (res.hit && !res.blocked) this.lastHurtBy = by;
    this.area.onHit?.(this, res, by);                         // (what is said and heard of it: src/brawl.js, D-133)
    this.area.onWound?.(this, res, by);                       // blood, and what a killing round takes off (src/gore.js)
    const now = performance.now() / 1000;
    if (this.swim && this.swim.struck(res, by)) return;
    if (this.floored) { this.groundHit(res, by); return; }
    // (Past the edge of the pier or the quay, and over it into the water: D-125.)
    if (this.sheet.alive && !res.out && !res.maimed) { const E = this.pushedOver(res, by); if (E) { this.goOver(by, res, E); return; } }
    if (res.attack === 'shove') {
      this.shoves = this.shoves.filter((t) => now - t < MELEE.shoveMemory); this.shoves.push(now);
      const fed = this.shoves.length >= MELEE.shoves, fighting = this.state === 'fight' || this.state === 'flee' || this.state === 'yield' || this.state === 'take' || (this.state === 'hit' && !this.onlyShoved);
      this.offSpot();
      if (!fighting) { this.foe = by; this.onlyShoved = !fed; this.calm = fed ? BRAWL.calm : 3; }
      this.knock(res, by, 'Hit_Chest', fed ? 0 : 0.9);
      return;
    }
    this.foe = by; this.calm = BRAWL.calm; this.onlyShoved = false;
    this.offSpot();
    if (!this.sheet.alive) { this.lunge = null; if ((res.lethal || (this.spared && (res.shot || res.blade))) && this.staysHurt(res)) { res.down = false; res.lethal = false; res.hurt = true; this.sheet.health = this.sheet.maxHealth * WOUNDED.left; this.fallHurt(res, by); } else if (res.lethal) this.die(by); else this.goDown(by); return; }
    if (res.out) { this.lunge = null; this.goDown(by); return; }          // (a thrown thing on the head: knocked out cold)
    // (The round took an arm or a leg off and left them alive: src/gore.js said so on the way in.)
    if (res.maimed) { this.maim(res.maimed, by, res); if (this.state === 'down' || this.state === 'dead') return; }
    // (Shot, and with next to nothing left: they drop. D-138.)
    if (res.shot && !this.bleed && this.sheet.health < this.sheet.maxHealth * WOUNDED.low && Math.random() < WOUNDED.drops && this.canLieHurt(res)) { res.hurt = true; this.fallHurt(res, by); return; }
    if (res.blocked && !res.stagger) {
      // Taken on the arms: they give a little ground and stay in the fight.
      this.jarred(res, by); this.slideBack(by, res.push);
      if (this.state !== 'fight' && this.state !== 'flee') { this.state = 'hit'; this.timer = 0.2; this.agent.resetMoveTarget(); }
      return;
    }
    // (Something as heavy as a crate, thrown and landed: flat on the ground, limp, whatever is behind them. D-119.)
    if (res.thrown && res.hit && !res.blocked && (res.hard || 0) >= LIMP_FALL.flatAt) { res.floored = true; this.tumble(res, by); return; }
    // (Knocked down only where there is room to fall: against a wall or a drop they are thrown back onto it and stay up.)
    if (res.tripped && this.roomAlong(Math.sin(this.yaw), Math.cos(this.yaw), FALLS.trip + MELEE.fall)) this.floor(res, by);
    else if (res.floored && !res.tripped && this.roomBehind(by, (res.push || 0) + MELEE.fall)) this.floor(res, by);
    else if (res.hit) { res.floored = false; this.knock(res, by, res.side ? (res.side === 'body' ? 'Hit_Chest' : 'Hit_Head') : res.heavy || Math.random() < 0.5 ? 'Hit_Head' : 'Hit_Chest'); }
    else if (this.state !== 'fight' && this.state !== 'flee') { this.state = 'hit'; this.timer = 0.25; this.blow = null; this.agent.resetMoveTarget(); }
  }

  /** Knocked about by a blow from `by`, on top of whatever else their body is doing (src/jar.js, D-136). */
  jarred(res, by) {
    if (!res.hit || res.shot || res.attack === 'shove' || !this.agent) return; const b = by?.fightPos?.(_fv), p = this.obj.position; if (!b) return;
    const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz) || 1; (this.jar ??= new Jar(this.obj)).take(res, dx / d, dz / d, this.yaw);
  }
  /** Reeling from something that landed: knocked back its push, the flinch played from the moment of the blow, and
   *  nothing else done for its stagger (plus `after` seconds of looking at whoever did it). */
  knock(res, by, clip, after = 0) {
    this.jarred(res, by); this.slideBack(by, res.push, res.turn || 0);
    this.play(clip, { once: true, fade: 0.05 });
    this.hitStop = res.heavy ? 0.11 : 0.07;                       // the flinch holds for a beat as the blow lands: weight
    this.state = 'hit'; this.timer = Math.max(0.25, res.stagger || 0) + after; this.blow = null; this.lunge = null; this.guardUp = 0;
    if (this.bout) { this.bout.struck(); this.bout.moving = false; }
  }
  /** Which way a blow from `by` takes them down: forward onto their face (`front`) when it came from behind them,
   *  otherwise onto their back; and the way they are turned to as they fall, so the fall goes the way the blow does. */
  fallWay(by) {
    const b = by?.fightPos?.(_fv), p = this.obj.position;
    if (!b || Math.hypot(p.x - b.x, p.z - b.z) < 0.05) return { front: false, yaw: this.yaw };
    const go = Math.atan2(p.x - b.x, p.z - b.z);              // the way the blow is going
    const front = Math.abs(Math.atan2(Math.sin(go - this.yaw), Math.cos(go - this.yaw))) < FALLS.front;
    return { front, yaw: front ? go : go + Math.PI };
  }
  /** Start falling: the clip for that way (the library's backward fall `back`, or the made forward one), and the turn. */
  fallClip(way, back) {
    const name = way.front ? 'Fall_Front' : back;
    this.prone = way.front; this.lieClip = name; this.spin = { to: way.yaw, t: 0.35 };
    this.play(name, { once: true, fade: way.front ? 0.08 : 0.05 });
    return name;
  }
  /** Is the floor a body would cover clear, lying from (x, y, z) turned to `yaw`, on its face (`front`) or its back?
   *  Clear: floor under all of it at their own level, and no wall, post, furniture, door, crate or barrel in the slab
   *  of air just over it. People and small loose things do not count. */
  lieClear(x, y, z, yaw, front) {
    const A = this.area, k = this.scale || 1, [a, b, w] = front ? LIE.front : LIE.back, sn = Math.sin(yaw), cs = Math.cos(yaw);
    for (const u of [a, (a + b) / 2, b]) { const f = A.floorAt(x + sn * u * k, y + 0.3, z + cs * u * k); if (Math.abs(f - y) > 0.22) return false; }
    const c = (a + b) / 2 * k;
    let hit = false;
    A.world.intersectionsWithShape({ x: x + sn * c, y: y + LIE.lift + LIE.tall / 2, z: z + cs * c }, { x: 0, y: Math.sin(yaw / 2), z: 0, w: Math.cos(yaw / 2) },
      new RAPIER.Cuboid(w * k, LIE.tall / 2, (b - a) / 2 * k), (col) => {
        if (col.isSensor()) return true;
        const body = col.parent();
        if (!body || body.isFixed()) { hit = true; return false; }
        const h = body.handle;
        if (A.hero?.body?.handle === h || A.npcs.some((n) => n.body?.handle === h) || A.creatures.some((n) => n.rigid?.handle === h || n.body?.handle === h)) return true;
        if (body.isDynamic()) { const d = A.dynamics.find((q) => q.body.handle === h); if (!d || d === A.hero?.held || Math.max(...d.half) < LIE.loose) return true; }
        hit = true; return false;
      });
    return !hit;
  }
  /** Where and which way a fall that would go `way` ({ front, yaw }) has room: { front, yaw, turned, at, clear }.
   *  turned: radians it was turned from the way the blow goes; at: where they are eased to, if not where they stand;
   *  clear: false when nowhere near had room (the fall is then as it was asked for). The ragdoll's first push goes
   *  the way this finds (`limp`); the turn and the place to be eased to were build 3's stopgap and are not used. */
  fallRoom(way) {
    const p = this.obj.position, lay = way.front ? way.yaw : way.yaw + Math.PI;
    const turn = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
    const tryAt = (x, y, z) => {
      for (const t of LIE.turns) {
        const L = lay + t;
        // (Turned only a little they fall as the blow had them fall; turned far, whichever of on their back or on
        // their face asks the lesser turn of them.)
        let front = way.front;
        if (Math.abs(t) > 1) front = turn(L, this.yaw) < turn(L + Math.PI, this.yaw);
        for (const f of [front, !front]) { const yaw = f ? L : L + Math.PI; if (this.lieClear(x, y, z, yaw, f)) return { front: f, yaw, turned: t, clear: true }; if (Math.abs(t) <= 1) break; }
      }
      return null;
    };
    const here = tryAt(p.x, p.y, p.z);
    if (here) return here;
    const A = this.area, fixed = RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;
    for (const r of LIE.rings) for (let i = 0; i < 12; i++) {
      const an = lay + Math.PI + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * Math.PI / 6, ux = Math.sin(an), uz = Math.cos(an);   // (away from the wall they would have fallen into, first)
      const q = A.onNav(p.x + ux * r, p.y, p.z + uz * r);
      if (Math.hypot(q.x - p.x - ux * r, q.z - p.z - uz * r) > 0.2 || Math.abs(q.y - p.y) > 0.25) continue;
      // (Never through a wall to the room on its other side.)
      if (A.world.castRay(new RAPIER.Ray({ x: p.x, y: p.y + 0.5, z: p.z }, { x: ux, y: 0, z: uz }), r + 0.1, true, fixed)) continue;
      const there = tryAt(q.x, q.y, q.z);
      if (there) { there.at = { x: q.x, y: q.y, z: q.z }; return there; }
    }
    return { front: way.front, yaw: way.yaw, turned: 0, clear: false };
  }
  // ---- Over an edge and into the water (phase 4, build 2, D-125; src/swim.js) ----
  /** The edge over open water that `push` metres from `by` takes them past: { d, ux, uz }, or null. turn: as `slideBack`. */
  brinkFrom(by, push, turn = 0, along = null) {
    if (!this.area.water || !(push > 0.02) || !by?.fightPos) return null;
    // (Somebody sitting on the edge itself goes from the seat, their legs already over it.)
    const s = this.spot, seat = s && s.type === 'sit' && this.state === 'act', p = seat ? { x: s.seat.x, y: s.approach.y, z: s.seat.z } : this.obj.position, b = by.fightPos(_fv), d = Math.hypot(p.x - b.x, p.z - b.z) || 1;
    let ux = (p.x - b.x) / d, uz = (p.z - b.z) / d;
    if (along != null) { ux = Math.sin(along); uz = Math.cos(along); } else if (turn) { const c = Math.cos(turn), sn = Math.sin(turn), x = ux * c + uz * sn; uz = -ux * sn + uz * c; ux = x; }
    const E = brinkAlong(this.area, p, ux, uz, push + SWIMMER.past);
    return E ? { ...E, ux, uz } : null;
  }
  /** Whether a blow, a shove, a thrown thing or a round that has just reached them carries them past an edge. */
  pushedOver(res, by) {
    if (!(res.hit || res.push > 0.02) || res.dodged || res.parried) return null;
    if (res.tripped) return this.brinkFrom(by, FALLS.trip, 0, this.yaw);
    const flat = res.thrown && (res.hard || 0) >= LIMP_FALL.flatAt;
    return this.brinkFrom(by, Math.max(res.push || 0, flat ? SWIMMER.push.thrown : 0) + (res.floored && !res.blocked ? 0.3 : 0), res.turn || 0);
  }
  /** Over they go, with their wits about them: limp as they fall, and swimming once the water has had them. */
  goOver(by, res, E) {
    const s = this.spot; if (s) { if (s.claimedBy === this) s.claimedBy = null; this.spot = null; }
    this.path = null; this.queued = null; this.aside = null; this.blow = null; this.lunge = null; this.guardUp = 0; this.floored = null; this.curious = null; this.onlyShoved = false; this.slide.set(0, 0, 0);
    if (this.work) { this.work.end(); this.work = null; }
    this.fightMode(false); this.agent.resetMoveTarget(); this.foe = by?.sheet ? by : null; this.calm = BRAWL.calm;
    this.state = 'swim'; this.untouchable = true; this.swim?.end(); this.swim = new Swim(this, { by: by?.sheet ? by : null }); this.overs = (this.overs || 0) + 1;
    this.body.setEnabled(false);
    this.limp(by, { over: E });
    this.area.onOver?.(this, by, res);
  }
  /** The bones are the clips' again (src/swim.js: in the water, out of sight). */
  unlimp() {
    this.rag.freeze(false); this.limpNow = false; this.rag.over = null; this.prone = false; this.blend = null; this.riseSlide = null;
    this.mixer.stopAllAction(); this.current = null; this.currentName = ''; this.obj.rotation.set(0, this.yaw, 0);
    this.mesh.boundingSphere?.set(_sphere.center.set(0, 0.2, 0), 2);
  }
  /** On their feet and after `by`. */
  startFight(by) {
    if (this.person && NEVER_FIGHT.has(this.person.id)) return;
    this.offSpot(); this.foe = by; this.calm = BRAWL.calm; this.onlyShoved = false;
    this.state = 'fight'; this.fightMode(true); this.agent.maxSpeed = BRAWL.jog * this.sheet.moveFactor; this.cool = rand(0.2, 0.6);
  }
  /** Wet through (k: 1), or drying. */
  soak(k) { this.dryT = 0; soak(this, k); }
  /** Water running off them: drops from anywhere on them, `rate` of a downpour. */
  drip(dt, rate = 1) {
    if (!this.near || !this.area.splashes || (this.dripT = (this.dripT || 0) - dt) > 0) return;
    this.dripT = 0.07 / rate; const o = this.obj.position, a = Math.random() * 6.283, r = 0.1 + Math.random() * 0.12;
    this.area.splashes.drip(o.x + Math.sin(a) * r, o.y + (0.25 + Math.random() * 1.05) * this.scale, o.z + Math.cos(a) * r, this.area.landAt(o.x, o.y + 0.2, o.z).y, 1);
  }
  /** Where their head is. */
  headAt(out) { this._head ??= this.obj.getObjectByName('Head'); return this._head.getWorldPosition(out); }
  /** Gone under (Matt's card, Dec 23: "Gone under for good"): dead, and there is no body. */
  drown() {
    const A = this.area; this.sheet.health = 0; this.state = 'dead'; this.dead = true; this.drowned = true; this.untouchable = true; this.foe = null; this.saw = null;
    A.onDrowned?.(this, this.downBy || null); A.onDeath?.(this); A.removeNpc(this);
  }

  // ---- Limp (phase 4, build 1, D-119): the ragdoll (src/ragdoll.js) ----
  /**
   * They go limp: from the pose they are in this moment their body is the physics', and falls against what is really
   * there. Knocked out, killed, or knocked flat by something heavy thrown at them.
   *   by      whoever did it (the push goes away from them), or null: they drop where they are
   *   push    what kind of push: 'blow', 'thrown', 'shot' or 'none' (RAG.push)
   *   hit     the part a round or a thrown thing landed on: it gets a knock of its own
   *   still   already lying (knocked down, and dying there): no push at all
   *   over    the edge they are going over with their wits about them (`goOver`): { ux, uz, d }
   * The way of the push is the way `fallRoom` finds clear (build 3's room test, kept): toward room to lie, not into
   * the wall. Returns the ragdoll.
   */
  limp(by = null, { push = by ? 'blow' : 'none', hit = null, still = false, over = null } = {}) {
    const R = (this.rag ??= new Ragdoll(this.area, this.obj, this.mesh.skeleton, HUMAN, { onRest: () => this.limpRest() }));
    const sinks = !!this.sinks; this.sinks = false;              // (let go of by somebody at their back: they go down forward, src/takedown.js)
    R.neck = this.neckGone ? 1.4 : null; this.neckGone = false;      // (a broken neck: the head goes where it falls, src/takedown.js)
    R.alive = this.state !== 'dead';                             // (knocked out or knocked flat: kept on ground people walk on)
    const p = this.obj.position;
    let ux = 0, uz = 0, sp = 0; const E = over || (by && !still && !this.limpNow ? this.brinkFrom(by, SWIMMER.push[push] ?? 0) : null);
    // (An edge over water within the push: they go over it, whichever way there would be room to lie. D-125.)
    if (E) { ux = E.ux; uz = E.uz; sp = Math.max(SWIMMER.throw, (E.d + 0.55) / SWIMMER.clear); this.fellTo = { turned: 0, clear: true, lay: Math.atan2(ux, uz), over: true }; }
    else if (!still && !this.limpNow) {
      const to = this.fallRoom(by ? this.fallWay(by) : { front: sinks, yaw: this.yaw }), lay = to.front ? to.yaw : to.yaw + Math.PI;
      ux = Math.sin(lay); uz = Math.cos(lay); sp = RAG.push[push] * (to.clear ? 1 : LIMP_FALL.noRoom);
      this.fellTo = { turned: to.turned || 0, clear: to.clear, lay };
    }
    // (The knock on the part that was hit goes the way the blow went, whichever way the fall is turned.)
    const b = by?.fightPos?.(_fv), bl = b ? Math.hypot(p.x - b.x, p.z - b.z) : 0, bx = bl > 0.05 ? (p.x - b.x) / bl : 0, bz = bl > 0.05 ? (p.z - b.z) / bl : 0;
    this.laying = null;
    if (R.active) { if (hit && bl) R.knock(hit, { x: bx * RAG.push[push] * 0.5, y: 0.3, z: bz * RAG.push[push] * 0.5 }); return R; }
    const vel = this.agent?.velocity?.();
    const vx = vel && !this.lying ? vel.x : 0, vz = vel && !this.lying ? vel.z : 0;
    const high = new Set(['spine_02', 'Head', 'upperarm_l', 'upperarm_r', 'lowerarm_l', 'lowerarm_r']);
    const began = R.start((P) => {
      if (E) { const k = high.has(P.bone) ? 1 : P.bone === 'pelvis' ? 0.94 : P.bone.startsWith('thigh') ? 0.8 : 0.62; return { x: ux * sp * k, y: SWIMMER.up * k, z: uz * sp * k }; }
      const k = high.has(P.bone) ? 1 : P.bone === 'pelvis' ? RAG.push.hips : RAG.push.legs, own = hit && P.hit === hit ? 0.5 * RAG.push[push] : 0;
      return { x: vx + ux * sp * k + bx * own, y: sp ? RAG.up * k : 0, z: vz + uz * sp * k + bz * own };
    }, !!E);
    if (E && began) R.over = over ? 'swims' : 'falls';
    if (!began) {
      // As many ragdolls are in the middle of their falls as the place may have (RAG.most: several people down in
      // the same moment). This one falls by the library's clip, turned the way that is clear, and is limp from
      // where the clip leaves them. Someone already lying stays as they lie.
      if (still || this.lying && this.floored) { this.limpAfter = 0.01; return R; }
      const lay = this.fellTo?.lay ?? this.yaw + Math.PI, front = Math.abs(Math.atan2(Math.sin(lay - this.yaw), Math.cos(lay - this.yaw))) < FALLS.front;
      const name = this.fallClip({ front, yaw: front ? lay : lay + Math.PI }, 'Death01');
      this.limpAfter = clips[name].duration + 0.05;
      return R;
    }
    // (The clips let go of the bones, which keep the pose they were in: the ragdoll turns them from here on.)
    this.mixer.stopAllAction(); this.current = null; this.currentName = ''; this.queued = null; this.spin = null; this.blend = null; this.riseSlide = null;
    for (const bone of R.order) bone.quaternion.copy(R.locals[bone.name]);
    R.sync();
    this.limpNow = true; this.obj.rotation.set(0, this.yaw, 0);
    this.mesh.boundingSphere?.set(_sphere.center.set(0, 0.35, 0), 1.7);       // (lying, they reach further from where they are than standing)
    this.show?.end(); this.dropCarried(); this.handsOn(null); this.letGoOf(); this.fisted(false); this.bout?.end(); if (this.reach) this.reach.dip = 0; this.dipNeck = 0;
    this.area.onLimp?.(this);
    return R;
  }
  /** The ragdoll has come to rest: their place in the crowd is where they lie (or the nearest ground to it). */
  limpRest() {
    const p = this.obj.position;
    if (this.agent) { const q = this.area.onNav(p.x, p.y, p.z); if (Math.hypot(q.x - p.x, q.z - p.z) < 2.5 && Math.abs(q.y - p.y) < 1.5) this.agent.teleport(q); }
    this.area.onLimpRest?.(this);
  }
  /**
   * Lying as a kept body says (bodies stay, src/bodies.js): dead, or knocked out with `upIn` seconds to go, where it
   * lay and in the pose it lay in, with whatever had been taken off it still off. Frozen: it is solid parts again
   * only when something moves it.
   */
  layAs(rec, upIn = 0) {
    const o = this.obj, s = this.spot; if (s) { if (s.claimedBy === this) s.claimedBy = null; this.spot = null; }
    this.sheet.health = rec.dead ? 0 : Math.max(1, this.sheet.maxHealth * 0.1);
    this.state = rec.dead ? 'dead' : 'down'; this.dead = !!rec.dead; this.timer = upIn; this.untouchable = true; this.foe = null; this.blow = null; this.lunge = null; this.rising = 0; this.flat = false; this.floored = null;
    this.fightMode(false); this.setCarry(false);
    if (this.agent) { const q = this.area.onNav(rec.p[0], rec.p[1], rec.p[2]); this.agent.teleport(q); this.agent.resetMoveTarget(); }
    this.body.setEnabled(false);
    this.yaw = rec.yaw || 0; o.position.set(rec.p[0], rec.p[1], rec.p[2]); o.rotation.set(0, this.yaw, 0);
    const R = (this.rag ??= new Ragdoll(this.area, o, this.mesh.skeleton, HUMAN, { onRest: () => this.limpRest() }));
    R.alive = !rec.dead; R.inSea = !!rec.sea; this.air = rec.air ?? null; this.downBy = rec.mine ? this.area.hero : null;
    this.mixer.stopAllAction(); this.current = null; this.currentName = ''; this.queued = null;
    for (const name of rec.cut || []) R.bones[name]?.scale.setScalar(0.0001);
    this.limpNow = true;
    this.mesh.boundingSphere?.set(_sphere.center.set(0, 0.35, 0), 1.7);
    // (No pose kept, as for someone who was still falling when the place was left: they fall where they are.)
    if (!R.setPose(rec.pose)) { this.limpNow = false; this.play('Idle_Loop', { fade: 0 }); this.mixer.update(0); this.limp(null, { push: 'none' }); }
    return this;
  }
  /**
   * Laid out (the sisters' work, src/sisters.js, D-120): from however they lie to straight on their back, `u` of the way
   * (0 to 1). `to`: {yaw, x, z}, the way their head is to point and where their hips are to lie (else as they lay).
   * True once it is done.
   */
  layOut(u, to = null) {
    const R = this.rag, o = this.obj; if (!R || !this.limpNow) return true;
    if (!this.laying) {
      R.freeze(false);
      const L = R.lie(), way = to || { yaw: L.yaw, x: L.hips.x, z: L.hips.z }, hips = R.bones[HUMAN.root], hq = hips.getWorldQuaternion(new THREE.Quaternion()), from = {}, k = o.scale.x;
      for (const b of R.order) from[b.name] = b.quaternion.clone();
      this.limpNow = false; this.play('Lie_Idle', { fade: 0 }); this.mixer.update(0);
      const clip = {}; for (const b of R.order) clip[b.name] = b.quaternion.clone();
      const clipP = hips.position.clone();
      // (Stopped, the mixer puts back the pose they had before it: the clip's is set again by hand.)
      this.mixer.stopAllAction(); this.current = null; this.currentName = ''; this.limpNow = true;
      for (const b of R.order) b.quaternion.copy(clip[b.name]); hips.position.copy(clipP);
      this.yaw = way.yaw - lie.angle; o.rotation.set(0, this.yaw, 0);
      const off = _fv.copy(clipP).multiplyScalar(k).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.yaw), x = way.x - off.x, z = way.z - off.z;
      const y = this.area.floorAt(way.x, L.hips.y, way.z) + 0.11 - lie.low * k;
      o.position.set(x, y, z); o.updateMatrixWorld(true);
      this.straighten();
      for (const b of R.order) clip[b.name].copy(b.quaternion);
      from[HUMAN.root] = hips.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hq);
      this.blend = { t: 0, dur: 1, from, clip, last: {}, fromP: hips.parent.worldToLocal(L.hips.clone()), clipP, lastP: null, bones: R.order, hips };
      this.laying = { y, over: !L.back, done: false };
    }
    const G = this.laying; if (G.done) return true;
    // (Turned over, somebody is lifted a little as they come round.)
    o.position.y = G.y + (G.over ? 0.12 * Math.sin(Math.PI * Math.min(1, u)) : 0);
    this.blendPose(u); o.updateMatrixWorld(true);
    if (u >= 1) { G.done = true; this.blend = null; }
    return G.done;
  }
  /** Laid straight, on top of the clip: the legs together and the hands folded on the belly. */
  straighten() {
    const B = this.rag.bones, k = this.obj.scale.x, { h, yaw } = this.midline(), u = [Math.sin(yaw), Math.cos(yaw)];
    const p = new THREE.Vector3(), q = new THREE.Vector3(), e = new THREE.Vector3(), W = new THREE.Quaternion(), D = new THREE.Quaternion();
    // (Turn a bone so that the one named after it lies toward a place `side` metres off the middle line, `along` it toward the head, `up` from the ground.)
    const aim = (bone, child, side, along, up) => {
      const b = B[bone], c = B[child]; if (!b || !c) return; b.getWorldPosition(p); c.getWorldPosition(q);
      e.set(h.x + u[0] * along - u[1] * side, h.y + up, h.z + u[1] * along + u[0] * side).sub(p); q.sub(p); if (q.lengthSq() < 1e-6 || e.lengthSq() < 1e-6) return;
      D.setFromUnitVectors(q.normalize(), e.normalize()); b.getWorldQuaternion(W).premultiply(D); b.parent.getWorldQuaternion(D).invert(); b.quaternion.copy(D.multiply(W)); b.updateMatrixWorld(true);
    };
    for (const [s, l] of [[-1, 'l'], [1, 'r']]) {
      const at = B['thigh_' + l]; if (!at) continue; at.getWorldPosition(p); const side = Math.sign((p.x - h.x) * -u[1] + (p.z - h.z) * u[0]) || s;
      aim('thigh_' + l, 'calf_' + l, side * 0.1 * k, -0.45 * k, 0.03 * k); aim('calf_' + l, 'foot_' + l, side * 0.085 * k, -0.9 * k, 0);
      aim('upperarm_' + l, 'lowerarm_' + l, side * 0.27 * k, 0.2 * k, 0.0);
      aim('lowerarm_' + l, 'hand_' + l, side * 0.05 * k, 0.12 * k + (s > 0 ? 0.05 : 0), 0.17 * k);
    }
  }
  /** The line somebody laid out lies along: from the hips toward the head (or the chest, where that is gone). */
  midline() {
    const B = this.rag.bones, h = B.pelvis.getWorldPosition(new THREE.Vector3()), t = (B.spine_03 || B.spine_02).getWorldPosition(new THREE.Vector3());
    if (B.Head && B.Head.scale.x > 0.01) B.Head.getWorldPosition(t);
    return { h, yaw: Math.atan2(t.x - h.x, t.z - h.z) };
  }
  /** Where a body that has been laid out lies: its middle on the ground, the way its head points, its length. */
  laidAt() {
    const k = this.obj.scale.x, c = _fv.copy(lie.crown).multiplyScalar(k).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.yaw).add(this.obj.position), long = lie.length * k, { h, yaw } = this.midline(), sn = Math.sin(yaw), cs = Math.cos(yaw);
    const up = (c.x - h.x) * sn + (c.z - h.z) * cs - long / 2, x = h.x + sn * up, z = h.z + cs * up;                     // (from the crown, along that line)
    return { x, y: this.laying.y - 0.11 + lie.low * k, z, yaw, long };
  }

  /** They have just seen a body lying there: they stop and look at it for a moment. */
  lookAtBody(n) { if (this.senses && (this.state === 'walk' || this.state === 'stroll' || this.state === 'act')) this.heardCrash?.(n.obj.position); }
  /** A knock on someone lying limp (a round into a body, a thing thrown onto one): the body moves with it. */
  limpKnock(hit, v) {
    const R = this.rag; if (!R || !this.limpNow) return false;
    this.laying = null; this.blend = null;
    if (!R.active && !R.start()) return false;
    R.knock(hit, v);
    return true;
  }
  /**
   * Knocked flat by something heavy (a thrown crate): limp like a knockout, but they have their wits, and get up
   * after a moment and go on with the fight, or run.
   */
  tumble(res, by) {
    this.state = 'down'; this.flat = true; this.timer = rand(...LIMP_FALL.flat); this.blow = null; this.lunge = null; this.guardUp = 0; this.untouchable = true; this.rising = 0;
    this.fightMode(false); this.agent.resetMoveTarget();
    this.limp(by, { push: 'thrown', hit: res.part || 'body' });
    this.floored = null;
    this.body.setEnabled(false);
    this.area.onFall?.(this, res, by);
  }
  /**
   * Getting up from wherever the ragdoll left them: on their back or their face as they lie, turned the way they
   * lie, the pose they lie in eased into the first of getting up (LIMP_FALL.blend), and eased back onto ground they
   * can walk on if they ended off it. Returns the seconds it takes. stay: where they lie, off the walking map (a boat).
   */
  riseFromLimp(stay = false) {
    const R = this.rag, o = this.obj, A = this.area;
    R.freeze(false);
    const L = R.lie(), up = L.back ? 'LayToIdle' : 'Rise_Front', hips = R.bones[HUMAN.root];
    const hq = hips.getWorldQuaternion(new THREE.Quaternion()), from = {};
    for (const b of R.order) from[b.name] = b.quaternion.clone();
    this.limpNow = false; this.prone = !L.back;
    this.yaw = L.back ? L.yaw + Math.PI : L.yaw; o.rotation.set(0, this.yaw, 0);
    this.mesh.boundingSphere?.set(_sphere.center.set(0, 0.9, 0), 1.3);
    this.mixer.stopAllAction(); this.current = null; this.currentName = '';
    this.play(up, { once: true, fade: 0 }); this.mixer.update(0);
    // (Where they must stand for the clip's first moment to have their hips where the hips lie.)
    const k = o.scale.x, off = _fv.copy(hips.position).multiplyScalar(k).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.yaw);
    const x = L.hips.x - off.x, z = L.hips.z - off.z, y = A.floorAt(x, L.hips.y, z);
    o.position.set(x, y, z); o.updateMatrixWorld(true);
    const clip = {}; for (const b of R.order) clip[b.name] = b.quaternion.clone();
    from[HUMAN.root] = hips.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hq);
    this.blend = { t: 0, dur: LIMP_FALL.blend, from, clip, last: {}, fromP: hips.parent.worldToLocal(L.hips.clone()), clipP: hips.position.clone(), lastP: null, bones: R.order, hips };
    this.blendPose(0);
    if (stay) { this.riseSlide = null; return clips[up].duration; }
    const q = A.onNav(x, y, z);
    this.agent.teleport(q);
    this.riseSlide = Math.hypot(q.x - x, q.z - z) > 0.02 || Math.abs(q.y - y) > 0.02 ? { x0: x, y0: y, z0: z, x: q.x, y: q.y, z: q.z, t: 0, dur: clips[up].duration * LIMP_FALL.slide } : null;
    return clips[up].duration;
  }
  /** The pose between lying limp and the clip, `u` of the way (0: as they lay; 1: the clip's own). Called after the
   *  clips have moved the bones: a bone the clip has just turned afresh is taken as the clip's, and eased to. */
  blendPose(u) {
    const B = this.blend; if (!B) return;
    for (const b of B.bones) {
      const n = b.name, last = B.last[n];
      if (last && !b.quaternion.equals(last)) B.clip[n].copy(b.quaternion);
      if (u >= 1) b.quaternion.copy(B.clip[n]); else b.quaternion.copy(B.from[n]).slerp(B.clip[n], u);
      (B.last[n] ??= new THREE.Quaternion()).copy(b.quaternion);
    }
    const h = B.hips;
    if (B.lastP && !h.position.equals(B.lastP)) B.clipP.copy(h.position);
    if (u >= 1) h.position.copy(B.clipP); else h.position.copy(B.fromP).lerp(B.clipP, u);
    (B.lastP ??= new THREE.Vector3()).copy(h.position);
    if (u >= 1) this.blend = null;
  }

  /** Flat on the ground again in the pose their fall ended in (from `from`, a share of the fall: a little bounce). */
  lieDown(fade = 0.12, from = 1) {
    const name = this.lieClip || (this.prone ? 'Fall_Front' : 'Hit_Knockback');
    this.play(name, { once: true, fade }); this.current.time = clips[name].duration * from;
  }
  /** Knocked off their feet by a heavy blow that landed clean, or tripped as they ran by a thing thrown at their
   *  legs: down the way the blow goes (a trip: forward, the way they were running), on the ground for a moment, then
   *  up again and on with the fight (or away). While they fall nothing more lands on them; once they are down, and
   *  as they get up, they can be hit (groundHit). */
  floor(res, by) {
    if (this.gone) return;
    const way = res.tripped || res.alight ? { front: true, yaw: this.yaw } : this.fallWay(by);
    if (res.alight) { /* they drop where they stand */ } else if (res.tripped) this.slideAlong(Math.sin(this.yaw), Math.cos(this.yaw), FALLS.trip); else this.slideBack(by, res.push);
    const fall = this.fallClip(way, 'Hit_Knockback'), up = way.front ? 'Rise_Front' : 'LayToIdle';
    this.floored = { rise: false, t: 0, fall: clips[fall].duration, up, tripped: !!res.tripped };
    this.hitStop = res.tripped || res.alight ? 0 : 0.11;          // (the held beat is added on, so getting up is not cut short by it)
    this.state = 'hit'; this.timer = this.hitStop + clips[fall].duration + MELEE.onGround + clips[up].duration;
    this.blow = null; this.lunge = null; this.guardUp = 0; this.untouchable = true;
    if (!this.lesson) this.area.onFall?.(this, res, by);
  }
  /**
   * Set alight (BURN). The fire catches on `part` of them ('head', 'body', an arm or a leg, or 'feet' for someone who
   * walked into a fire) and spreads from there. Someone on their feet runs for water or about in panic; someone
   * already on the ground rolls where they lie; someone knocked out burns where they lie. Whoever did it (`by`) has
   * them to answer to afterwards. Returns true if they caught (not the dead, and not someone already alight).
   * how: with the fire-damage table on (D-093), { rules: the table's rules for what set them alight (src/burn.js
   * burnRules), engulfed: whether they burn the worse way, tossed once by whoever set them alight }. Without it
   * the burn goes by FIRE and BURN alone, as before the table.
   */
  ignite(by = null, part = 'body', how = null) { const lit = this.catchFire(by, part, how); if (lit) { this.area.onAlight?.(this, by); if (this.state !== 'down') this.area.onScream?.(this); } return lit; }
  catchFire(by, part, how) {
    if (!this.agent || this.state === 'dead' || this.burning || this.left || this.gone || (this.swim && this.swim.phase !== 'ashore') || (this.limpNow && this.rag?.inSea)) return false;
    this.swim?.end();
    const rules = how?.rules || null, engulfed = !!rules && !!how.engulfed;
    const B = this.burning = { t: 0, spread: caughtAt(rules, engulfed), map: burnMap(part), level: new Float32Array(FIRE_BONES.length), mean: 0, out: false, by, phase: 'lie', rolls: 0, roll: 0, rolled: 0, side: 1, rules, engulfed };
    B.mean = burnLevels(B.map, B.spread, B.level);
    this.burnedAt = 0;
    if (this.state === 'down') return true;                     // (out cold: they burn where they lie)
    if (by?.sheet) { this.foe = by; this.calm = BRAWL.calm; this.onlyShoved = false; }
    this.offSpot(); this.curious = null; this.blow = null; this.lunge = null; this.guardUp = 0;
    if (this.floored) { this.lieDown(0.15); this.floored.rise = false; this.floored.t = this.floored.fall; this.burnRoll(); }
    else this.burnGo(this.area);
    return true;
  }
  /** On their feet and alight: for the water if there is any near enough, otherwise anywhere, fast. */
  burnGo(area) {
    const B = this.burning, p = this.obj.position;
    this.state = 'burn'; this.fightMode(false); this.gait = null; this.floored = null; this.prone = false; this.untouchable = false;
    this.agent.maxSpeed = BURN.pace * this.scale * Math.max(0.6, this.sheet.moveFactor);
    B.phase = 'run'; B.runT = 0; B.veerT = 0; B.still = 0; B.panic = rand(...BURN.panic);
    // (The table's two death rates, D-093, are for these two cases: water to run to, or none and so rolling.)
    B.goal = area.waterNear?.(p, BURN.water) || null;
    if (B.goal) this.agent.requestMoveTarget(B.goal); else this.agent.resetMoveTarget();
  }
  /** One frame of running alight. In water deep enough they are out; with none to run to they throw themselves down. */
  burnRun(dt, area) {
    const B = this.burning, o = this.obj, p = this.agent.position(), v = this.agent.velocity(), speed = Math.hypot(v.x, v.z);
    o.position.set(p.x, p.y, p.z);
    if (!B || B.out) { this.state = 'hit'; this.timer = 0.4; return; }
    if (speed > 0.3) { const d = Math.atan2(Math.sin(Math.atan2(v.x, v.z) - this.yaw), Math.cos(Math.atan2(v.x, v.z) - this.yaw)); this.yaw += d * Math.min(1, dt * 11); }
    this.play('Panic_Run', { fade: 0.12 }); this.current.setEffectiveTimeScale(Math.max(0.7, Math.min(1.25, speed / (RUN.sprint * this.scale))));
    B.runT += dt;
    const W = area.water;
    if (W && W.surface(p.x, p.z) - p.y >= BURN.douse) { this.douse(area); return; }
    // (An edge with water under it: they go off it as they come to it, still running. D-125.)
    if (B.goal?.ux != null && Math.hypot(B.goal.x - p.x, B.goal.z - p.z) < 0.55) { this.leapIn(B.goal); return; }
    if (B.goal) {
      // (Not getting there, or too long about it: down they go where they are.)
      B.still = speed < 0.5 ? B.still + dt : 0;
      if (B.still > 0.8 || B.runT > BURN.water / BURN.pace + 3) this.burnDrop();
    } else {
      if ((B.veerT -= dt) <= 0) {
        B.veerT = BURN.veer * rand(0.7, 1.5);
        const a = this.yaw + rand(-1.4, 1.4), d = rand(4, 7), to = area.onNav(p.x + Math.sin(a) * d, p.y, p.z + Math.cos(a) * d);
        if (Math.abs(to.y - p.y) < 1) this.agent.requestMoveTarget(to);
      }
      if (B.runT >= B.panic) this.burnDrop();
    }
    if (this.slide.lengthSq() > 1e-6) { this.slide.multiplyScalar(Math.max(0, 1 - dt * 7.5)); o.position.x += this.slide.x; o.position.z += this.slide.z; }
  }
  /** Off the edge and into the water, of their own accord. */
  leapIn(E) {
    const by = this.burning?.by?.sheet ? this.burning.by : null;
    this.agent.resetMoveTarget(); this.gait = null; this.slide.set(0, 0, 0); this.yaw = Math.atan2(E.ux, E.uz); this.untouchable = true;
    this.state = 'swim'; this.swim = new Swim(this, { by, how: 'leapt', v: { x: E.ux * 3.3, y: 2.1, z: E.uz * 3.3 } });
    this.area.onLeap?.(this);
  }
  /** They throw themselves down the way they are running, and roll. */
  burnDrop() {
    this.agent.resetMoveTarget();
    if (this.roomAlong(Math.sin(this.yaw), Math.cos(this.yaw), 0.6 + MELEE.fall)) this.slideAlong(Math.sin(this.yaw), Math.cos(this.yaw), 0.6);
    this.floor({ hit: true, push: 0, alight: true }, this.burning.by);
    this.burnRoll();
  }
  /** Rolling begins (they are down, or on their way down). */
  burnRoll() {
    const B = this.burning, F = this.floored;
    B.phase = 'roll'; B.roll = rand(...BURN.roll); B.rolled = 0; B.rolls++; B.side = Math.random() < 0.5 ? -1 : 1;
    this.state = 'hit'; this.timer = Math.max(0, F.fall - F.t) + B.roll + 0.3 + clips[F.up].duration; this.untouchable = true;
  }
  /** In the water: out. They stand a moment, then it is whoever did it they think of. */
  douse(area) {
    this.agent.resetMoveTarget(); this.gait = null;
    // (Water always puts it out. With the table on, D-093, who dies on the way is who ran out of health getting here.)
    this.burnOut('water');
    this.play('Hit_Chest', { once: true, fade: 0.1 });
    this.state = 'hit'; this.timer = 1.6;
  }
  /** The fire on them is out (`how`: 'rolled' or 'water'). */
  burnOut(how) {
    const B = this.burning; if (!B || B.out) return;
    B.out = true; B.how = how; this.untouchable = false; this.burnedAt = performance.now();
    this.area.onBurnedOut?.(this, how);
  }
  /**
   * Every frame while they are alight, on their feet, on the ground or dead: the fire spreads; a roll that has run
   * its time puts it out or does not; the fire all over someone alive kills them; and a body it is all over burns
   * for FIRE.corpse seconds more. Returns how far over a rolling body is (radians), for the frame to draw.
   */
  burnStep(dt) {
    const B = this.burning; if (!B) return 0;
    B.t += dt;
    if (B.out) { if ((B.outT = (B.outT || 0) + dt) > 1.2) this.burning = null; return 0; }
    const F = this.floored, rolling = B.phase === 'roll' && !!F && F.t >= F.fall && this.state !== 'dead';
    if (!B.hold) B.spread = Math.min(1, B.spread + dt * spreadRate(B.rules, B.engulfed, rolling));
    B.mean = burnLevels(B.map, B.spread, B.level);
    if (this.state === 'dead') { if (B.spread >= 1 && !B.hold && (B.corpse = (B.corpse ?? FIRE.corpse) - dt) <= 0) B.out = true; return 0; }
    // (Before the table, and for any fire not in it: the fire all over someone kills them. By the table, D-093,
    // it is then burning at its worst and their health decides, src/main.js fireTick.)
    if (B.spread >= 1 && fullKills(B.rules)) { this.sheet.health = 0; if (!this.spared) this.area.onBurnDeath?.(this, B.by); this.die(B.by); return 0; }
    if (!rolling) return 0;
    B.rolled = Math.min(B.roll, B.rolled + dt);
    const u = B.rolled / B.roll;
    if (u >= 1) {
      // The roll is done: it has put the fire out, or it has not and they will be up and running again.
      B.phase = 'up';
      if ((this.burnDice || Math.random)() < rollChance(B.spread, B.rules, B.engulfed)) this.burnOut('rolled'); else { B.failed = (B.failed || 0) + 1; this.untouchable = false; }
      return 0;
    }
    return Math.PI * 2 * BURN.turns * (u * u * (3 - 2 * u)) * B.side;
  }
  /** A blow that lands on them while they are on the ground or getting up: flat again, and that much longer before
   *  they start to get up. One that takes the last of their health leaves them where they lie, out or dead. */
  groundHit(res, by) {
    if (!res.hit || this.state === 'dead') return;
    const F = this.floored;
    this.foe = by; this.calm = BRAWL.calm;
    if (!this.sheet.alive) {
      this.lieDown(0.15);
      if (res.lethal) this.die(by); else this.goDown(by);        // (both leave someone already lying where they lie)
      return;
    }
    this.lieDown(0.1, FALLS.again); F.rise = false; F.t = F.fall; F.hits = (F.hits || 0) + 1;
    this.hitStop = res.heavy ? 0.11 : 0.07;
    this.timer = this.hitStop + FALLS.ground + clips[F.up].duration;
  }
  /** True when the ground carries on level for `far` metres behind them, away from `by`: room to be laid out flat
   *  without their head and shoulders going into a wall, off a pier or through a porch. */
  roomBehind(by, far) {
    const b = by.fightPos(_fv), p = this.obj.position, d = Math.hypot(p.x - b.x, p.z - b.z) || 1;
    return this.roomAlong((p.x - b.x) / d, (p.z - b.z) / d, far);
  }
  /** The same along any line over the ground (ux, uz: a unit vector). */
  roomAlong(ux, uz, far) {
    const p = this.obj.position;
    for (const k of [0.5, 1]) {                                   // half way and all the way: nothing thin in between
      const x = p.x + ux * far * k, z = p.z + uz * far * k;
      const r = this.area.query.findClosestPoint({ x, y: p.y, z }, { halfExtents: { x: 0.3, y: 0.6, z: 0.3 } });
      if (!r.success || Math.hypot(r.point.x - x, r.point.z - z) > 0.25 || Math.abs(r.point.y - p.y) > 0.2) return false;
    }
    return true;
  }
  /** Moved back from `by` at once, and drawn sliding there over a moment. */
  slideBack(by, push, turn = 0) {
    if (!(Math.abs(push || 0) > 0.02)) return;
    const b = by.fightPos(_fv), p = this.obj.position, d = Math.hypot(p.x - b.x, p.z - b.z) || 1;
    // (A push under nothing: hooked, and hauled in, as near as two people can stand.)
    if (push < 0) { const in_ = Math.min(-push, d - 0.95); if (in_ > 0.02) this.slideAlong((b.x - p.x) / d, (b.z - p.z) / d, in_); return; }
    // (turn: a hook knocks them to the side it was going, not straight back.)
    let ux = (p.x - b.x) / d, uz = (p.z - b.z) / d;
    if (turn) { const c = Math.cos(turn), sn = Math.sin(turn), x = ux * c + uz * sn; uz = -ux * sn + uz * c; ux = x; }
    this.slideAlong(ux, uz, push);
  }
  /** Moved `push` metres along a line over the ground at once, and drawn sliding there over a moment. */
  slideAlong(ux, uz, push) {
    const p = this.obj.position;
    const to = this.area.onNav(p.x + ux * push, p.y, p.z + uz * push);
    if (Math.abs(to.y - p.y) > 0.6) return;                        // never off a pier or up a floor
    this.slide.set(p.x - to.x, 0, p.z - to.z);
    this.agent.teleport(to); this.agent.resetMoveTarget();
  }

  // What they are doing about a blow arriving now (src/combat.js): their arms are up, and it comes from in front.
  defence(by) { const own = this.lesson?.defence(by); if (own) return own; const T = this.turns; if (T && T.by === by && T.t >= T.at - PARRY.ready && inFront(this, this.yaw, by)) return 'parry'; const S = this.slip; if (S && S.by === by && S.t >= S.at - SLIP.from) return 'dodge'; return this.guardUp > 0 && inFront(this, this.yaw, by) ? 'block' : null; }
  /** True while they reel from a blow of their own that was turned aside. */
  get open() { return this.openT > 0; }
  /** Someone in front of them has started a blow that lands in `time` seconds: sometimes they get their guard up, or out of its way. */
  onAttackComing(by, attack, time, side = 'head') {
    if (this.lesson) { this.lesson.coming(by, time, side); return; }
    const again = this.sawSide === side; this.sawSide = side;
    if (this.state !== 'fight' || this.blow || this.openT > 0 || this.slip || !inFront(this, this.yaw, by)) return;
    // (Somebody who can fight knocks it aside, and comes back at you: D-136.)
    const T = this.parries; if (T && Math.random() < T * (attack.heavy ? PARRY.heavy : 1) * (attack.weapon && !this.wields ? PARRY.bare : 1) * (this.winded ? PARRY.tired : 1) * (again ? PARRY.again : 1)) {
      this.turns = { t: 0, at: time, by, way: side === 'left' ? 1 : side === 'right' ? -1 : 0 }; this.guardUp = time + 0.3; this.guard(); return;
    }
    if (Math.random() < MELEE.guard[attack.heavy ? 1 : 0] + this.sheet.skills.melee / 250) { this.guardUp = time + 0.45; this.guard(); return; }
    const S = this.sheet; if (S.hurtLegs > 1 || Math.random() >= Math.max(SLIP.least, Math.min(SLIP.most, SLIP.least + (S.attributes.agility - 5) * SLIP.each + S.skills.melee / SLIP.skill)) * (attack.heavy ? SLIP.heavy : 1) * (this.winded ? 0.3 : 1)) return;
    // (Under one that comes round at the head; back from one that comes down on them or at the body.)
    this.slip = { t: 0, at: time, by, how: side === 'left' || side === 'right' ? 'duck' : 'back' };
    if (this.slip.how === 'back') this.lunge = { t: 0, at: time * 0.95, back: 0.4, far: -SLIP.back * this.scale, foe: null, reach: 0, max: 0 };
  }
  /** How often they knock a blow aside (src/combat.js, PARRY): most people never do. */
  get parries() { const p = this.fighter ? PARRY.trade : this.gunman ? PARRY.drifter : this.nerve >= PARRY.over && !TAKES[this.person?.id] ? PARRY.hot : 0; return p && p + this.sheet.skills.melee / 400; }
  slipTick(dt) {
    const S = this.slip; S.t += dt; const off = S.t > S.at + SLIP.after || this.state !== 'fight';
    if (S.how === 'duck') { const on = !off && S.t > S.at - 0.32; this.reaching().dip = on ? SLIP.low[0] : 0; this.dipNeck = on ? SLIP.low[1] : 0; S.down = (S.down || 0) + ((on ? SLIP.knees : 0) - (S.down || 0)) * Math.min(1, dt * 10); }
    if (off) this.slip = null;
  }
  /** Their blow was turned aside (the counter): they reel, open to whatever comes next. */
  onParried(by = null) {
    const side = this.bout?.swing?.side; this.blow = null; this.guardUp = 0; this.openT = FIGHT.open; if (this.bout) { this.bout.struck(); this.bout.moving = false; }
    // (Their arm and shoulders are thrown the way they were not going, and they are half a step back on their heels: D-136.)
    if (by) { this.jarred({ hit: true, side: side === 'right' ? 'left' : 'right', heavy: false }, by); this.slideBack(by, 0.35); }
    this.play('Idle_Shield_Break', { once: true, fade: 0.06 });
    this.state = 'hit'; this.timer = FIGHT.open; this.agent.resetMoveTarget();
  }

  /** Left reeling and open by the last blow of a combination (src/combat.js): the same as a blow of theirs turned. */
  onOpened(by) { if (this.sheet.alive && this.state !== 'down' && !this.floored) this.onParried(); }

  /** Leave a spot at once (struck while sitting, sleeping or working): back on the floor, the spot free for others. */
  offSpot() { this.aside = null;
    const s = this.spot; if (!s) return;
    if ((s.type === 'sit' || s.type === 'sleep') && this.state !== 'walk') { this.agent.teleport({ x: s.approach.x, y: s.approach.y, z: s.approach.z }); this.obj.position.copy(s.approach); }
    s.claimedBy = null; this.spot = null; this.path = null; this.queued = null;
  }

  /**
   * A round or a blade has taken an arm or a leg off and they are alive (D-086). They bleed, and unless somebody bandages
   * them they die of it in about a minute (WOUNDED.time, D-138; it was seconds). Without a leg they go down where they
   * are; without an arm they have no fight left in them and run (the drifter, his gun arm gone, cannot shoot), until they drop.
   */
  maim(part, by, res = null) {
    if (this.state === 'dead') return;
    const leg = part.endsWith('Leg'); if (part in this.sheet.limbs) this.sheet.limbs[part] = 0; this.area.onScream?.(this);
    this.brave = false; if (this.gunman && part === 'rightArm') this.gunman.disarmed = true;
    if (leg) { this.fallHurt({ part, at: res?.at, lost: true }, by); return; }
    this.sheet.health = Math.max(this.sheet.health, this.sheet.maxHealth * WOUNDED.left); this.bleeds(by, true); this.bleed.part = part;
  }
  /** They begin to bleed to death: `lost` if it is from a limb that is gone. */
  bleeds(by, lost = false) { const from = Math.max(this.sheet.health, 1); this.bleed = { rate: from / rand(...WOUNDED.time[lost ? 1 : 0]), from, drip: 0, by, lost }; }
  /** Whether what has just taken the last of their health leaves them lying there with it instead (D-138): a round or a blade, not to the head, and never more of them at once than the place may have. */
  staysHurt(res) { return this.canLieHurt(res) && res.part !== 'head' && res.side !== 'head' && Math.random() < (res.shot ? WOUNDED.odds.shot : res.blade ? WOUNDED.odds.blade : 0); }
  canLieHurt(res) { return !this.kindName && !this.sister && !this.script && !!this.agent && !this.swim && !this.burning && !res.corpse && !res.finish && !this.severed?.head && !this.hurt && this.area.npcs.reduce((c, n) => c + (n.hurt ? 1 : 0), 0) < WOUNDED.most; }
  /** Down, badly hurt and awake (src/hurt.js). what: { part, at, lost }. */
  fallHurt(what, by) {
    if (this.gone) return;
    const lost = what.lost ? what.part : ['leftArm', 'rightArm', 'leftLeg', 'rightLeg'].find((p) => this.severed?.[p]) || null; this.lunge = null; this.saw = null; this.hurt = new Hurt(this, { part: lost || what.part || 'body', at: what.at || null, by, lost: !!lost, fit: handsInfo()?.outfits?.[this.look?.outfit] || null });
    // (Who they think did it: whoever they were already fighting, or saw; and whether they had come for that one themselves.)
    this.hurt.knows = !!by && (!!what.knew || sees(this, by, this.area) > 0); this.hurt.began = !!this.gunman || !!this.helps;
    this.goDown(by); this.timer = 1e9; this.foe = null;
    this.beaten = Math.max(this.beaten || 0, BEAT.kill - 9); if (!this.bleed) this.bleeds(by, !!lost); this.area.onHurtDown?.(this, by); return this.hurt;
  }
  /** Lying hurt as a kept record says (src/bodies.js). */
  hurtAs(w, hero) {
    const by = w.mine ? hero : null; this.sheet.health = Math.max(1, w.health); this.timer = 1e9; const H = (this.hurt = new Hurt(this, { part: w.part, by, lost: !!w.lost, fit: handsInfo()?.outfits?.[this.look?.outfit] || null })); const b = w.at && H.b[w.at[0]]; if (b) H.wound = { bone: b, at: new THREE.Vector3(w.at[1], w.at[2], w.at[3]) };
    H.knows = !!w.knows; H.began = !!w.began; this.beaten = BEAT.kill - 9; if (w.dressed) H.dress(null); else this.bleed = { rate: w.rate, from: w.from, drip: 0, by, lost: !!w.lost };
  }
  /** Bandaged: the bleeding is stopped, and they will be up again if they have two legs to stand on. */
  dress(by = null) { if (!this.hurt?.dress(by)) return false; this.dressed = true; return true; }
  /** Bandaged, and rested a while: up, and home, on what legs they have. Without one of them they lie where they are until somebody fetches them. */
  mend() {
    if (this.severed?.leftLeg || this.severed?.rightLeg) { if (!this.hurt.waits) { this.hurt.waits = true; this.area.onLaidUp?.(this); } return false; }
    const H = this.hurt; this.hurt = null; H.was = null; for (const s of ['l', 'r']) H.arm[s].upper.position.copy(H.arm[s].home); this.sheet.health = Math.max(H.lost ? 0 : this.sheet.health, this.sheet.maxHealth * WOUNDED.up); this.beaten = 0; this.flat = false; this.body.setEnabled(false);
    if (H.part.endsWith('Leg')) this.sheet.limbs[H.part] = Math.min(this.sheet.limbs[H.part], 0.2); this.fightMode(false); this.rising = this.riseFromLimp(); this.area.onMended?.(this); return true;
  }
  /**
   * From however they lie, limp or posed, into the first moment of clip `name`, held there, over `dur` seconds, their hips where they were (D-138).
   * front: that clip begins on their face. Returns where the clip has the hips, from where they stand (metres, turned with them).
   */
  lieInto(name, front, dur) {
    const R = this.rag, o = this.obj, A = this.area; R.freeze(false); const L = R.lie(), hips = R.bones[HUMAN.root], hq = hips.getWorldQuaternion(new THREE.Quaternion()), from = {}; for (const b of R.order) from[b.name] = b.quaternion.clone();
    this.limpNow = false; this.prone = front; this.blend = null; this.yaw = front ? L.yaw : L.yaw + Math.PI; o.rotation.set(0, this.yaw, 0); this.mesh.boundingSphere?.set(_sphere.center.set(0, 0.35, 0), 1.7);
    this.mixer.stopAllAction(); this.current = null; this.currentName = ''; this.play(name, { once: true, fade: 0 }); this.current.time = 0; this.current.paused = true; this.mixer.update(0);
    const k = o.scale.x, at = { x: hips.position.x * k, z: hips.position.z * k }, c = Math.cos(this.yaw), s = Math.sin(this.yaw), x = L.hips.x - (at.x * c + at.z * s), z = L.hips.z - (at.z * c - at.x * s); o.position.set(x, A.floorAt(L.hips.x, L.hips.y + 0.2, L.hips.z), z); o.updateMatrixWorld(true);
    const clip = {}; for (const b of R.order) clip[b.name] = b.quaternion.clone(); from[HUMAN.root] = hips.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(hq);
    this.blend = { t: 0, dur, from, clip, last: {}, fromP: hips.parent.worldToLocal(L.hips.clone()), clipP: hips.position.clone(), lastP: null, bones: R.order, hips }; this.blendPose(0); return at;
  }
  /** Each frame while they bleed: weaker, a trail of blood where they go, and at the end they die of it. */
  bleedTick(dt) {
    const B = this.bleed; if (!B || this.state === 'dead') return;
    this.sheet.health = Math.max(0, this.sheet.health - B.rate * dt);
    if ((B.drip -= dt) <= 0) { B.drip = rand(0.22, 0.5); this.area.onBleed?.(this, false); }
    // (An arm gone: they keep their feet for a while, and then they do not. D-138.)
    if (B.part && !this.hurt && this.state !== 'down' && !this.swim && !this.floored && !this.burning && this.sheet.health < B.from * (1 - WOUNDED.arm)) { this.offSpot(); this.fallHurt({ part: B.part, lost: true }, B.by); return; }
    if (this.sheet.health > 0) return;
    this.bleed = null; this.area.onBleed?.(this, !this.spared, B.by);
    if (this.hurt) { this.die(B.by); return; }                    // (they go limp where they lie)
    if (this.state === 'down') {
      // Already on the ground: they die where they lie, without getting up to fall again.
      this.state = 'dead'; this.dead = true; this.untouchable = true; this.foe = null; this.blow = null;
      const s = this.spot; if (s) { s.claimedBy = null; this.spot = null; }
      this.area.onDeath?.(this);
    } else this.die();
  }

  // ---- Taken hold of from behind (src/takedown.js, D-152) ----
  /** The middle of their head, in the world. */
  headPoint(out) { this.headAt(out); return out.add(_lv.set(0, 0.085 * this.scale, 0).applyQuaternion(this._head.getWorldQuaternion(_pq))); }
  /** How their head is really turned in the world, whatever has turned it (the clip, the look, a hand at the jaw): from looking straight ahead along z. */
  headTurn(out) {
    this.headAt(_lv); const S = this.mesh.skeleton, i = S.bones.indexOf(this._head);
    if (!this._headRest) { const q = new THREE.Quaternion(); if (i >= 0) S.boneInverses[i].decompose(new THREE.Vector3(), q, new THREE.Vector3()); this._headRest = q; }
    return this._head.getWorldQuaternion(out).multiply(this._headRest);
  }
  /** `by` has an arm round their neck: they are held where they stand, or where they sit. */
  seize(by, sit = false) {
    if (this.load) this.endLoad(); if (this.carried) this.dropCarried(); this.handsOn(null); this.agent.resetMoveTarget(); this.saw = null; this.eyes = null; this.crashAt = null; this.talkWas = null; this.chasing = false; this.sprints = false; this.lampUp = false; this.aimAt = null;
    const o = this.obj.position; this.held = { by, t: 0, u: 0, sit, kill: false, snap: false, x: o.x, y: o.y, z: o.z, back: 0 }; this.state = 'held'; this.untouchable = true; this.body.setEnabled(false);
    if (!sit) { const s = this.spot; if (s) { s.claimedBy = null; this.spot = null; this.path = null; this.queued = null; } this.play('Idle_Loop', { fade: 0.18 }); }
  }
  /** Let go of. by: whoever had hold of them, if they got loose: they know who it was. */
  letGo(by = null) {
    const H = this.held; if (!H) return; this.held = null; this.handsOn(null); if (this.knees) { this.knees.slow = 1; this.knees.kick = null; }
    if (!by) return; this.untouchable = false; this.body.setEnabled(true); if (H.sit) this.offSpot(); else { const o = this.obj.position; this.agent.teleport(this.area.onNav(o.x, o.y, o.z)); }
    this.foe = by; this.calm = BRAWL.calm; this.aware = 1; this.onlyShoved = false; this.state = 'hit'; this.timer = 0.5;
  }
  /** Each frame of it: they are drawn back a step, pull at the arm with both hands, throw themselves about in bursts, and their knees go as it takes. */
  heldTick(dt) {
    const H = this.held, o = this.obj.position, k = this.scale; if (!H) { this.state = 'act'; this.settle(this.area); return; } const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), rx = -fz, rz = fx, t = H.t, S = Math.sin, on = Math.min(1, Math.max(0, t - H.g * 0.7) * 5);
    // (burst: they fight it in heaves, not evenly, and less each time.)
    const wild = (H.snap ? 0 : H.kill ? 0.9 : Math.max(0, 1 - H.u * 1.2)) * on, burst = H.kill ? 1 : 0.3 + 0.7 * Math.max(0, S(t * 4.6 + 0.6)) ** 0.7, W = wild * burst, N = (this.knees ??= new Kneel(this.obj, k));
    if (!H.sit) {
      H.back += ((H.kill ? 0.1 : 0.2) + 0.05 * W * S(t * 8.3) - H.back) * Math.min(1, dt * (H.kill ? 5 : 4)); const a = 0.1 * W * S(t * 8.1), b = 0.05 * W * S(t * 5.7 + 1);
      o.set(H.x - fx * (H.back + b) * k + rx * a * k, H.y, H.z - fz * (H.back + b) * k + rz * a * k);
      // (Their feet look for the ground, first one and then the other.)
      N.kick = W > 0.05 ? [Math.max(0, S(t * 8.7)) * W, Math.max(0, -S(t * 8.7)) * W] : null;
      // (Their knees go: slowly, held up by the arm that is round their neck; all at once, if you have killed them, and you let them down.)
      if (H.kill ? H.snap && t - H.snapT > 0.12 : H.u > H.sagAt) { N.want = 1; N.slow = H.kill ? 0.72 : 0.32; }
    }
    const A = H.arm, turn = H.snap && !H.blade ? -0.42 * Math.max(0, 1 - (t - H.snapT) * 1.6) : 0.32 * W * S(t * 6.4); if (A && t > H.g * 0.45) {
      // Their own hands on the arm: the left near its wrist, the right near its elbow, pulling down on it.
      const w = A.hand.getWorldPosition(_ha), e = A.lower.getWorldPosition(_hb), G = (this._held ??= { l: { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(), firm: true }, r: { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(), firm: true } }), limp = Math.max(0, (H.u - 0.62) / 0.3), pull = 0.022 * W * S(t * 11);
      for (const [g, share, sg] of [[G.l, 0.2, -1], [G.r, 0.72, 1]]) {
        g.p.copy(w).lerp(e, share); g.p.x += fx * 0.045 * k; g.p.z += fz * 0.045 * k; g.p.y += 0.012 + pull * sg;
        g.f.set(rx * -sg * 0.35 - fx * 0.2, 0.85, rz * -sg * 0.35 - fz * 0.2).normalize(); g.n.set(-fx, -0.25, -fz).normalize();
      }
      if (limp < 1 && !H.snap) this.handsOn(G.l, G.r, -0.1 * (1 - H.u) + 0.16 * W * S(t * 6.9), 'held', turn); else this.handsOn(null, null, H.snap ? 0.14 : 0.06, 'held', turn);
    }
    // (Their head: back against your shoulder, shaken from side to side, and sinking as they go; turned a little one way and then wrenched round to the other, or cut, if you mean to
    // kill them, and hanging after it.)
    const since = H.snap ? t - H.snapT : 0, y = H.snap ? (H.blade ? 0.1 : since < 0.16 ? -1.4 : -1.1) : H.kill && !H.blade ? 0.3 * Math.min(1, Math.max(0, t - H.g) * 4) + 0.1 * W * S(t * 13) : 0.3 * W * S(t * 7.7);
    const x = H.snap ? (since < 0.16 && !H.blade ? 0.12 : H.blade ? -0.35 : -0.4) : 0.26 * Math.min(1, t * 3) * (1 - H.u) - 0.5 * Math.max(0, H.u - 0.7) * (H.kill ? 0 : 1), q = Math.min(1, dt * (H.snap && since < 0.16 ? 28 : 9));
    this.lookYaw = (this.lookYaw || 0) + (y - (this.lookYaw || 0)) * q; this.lookPitch = (this.lookPitch || 0) + (x - (this.lookPitch || 0)) * q;
  }

  /** Knocked out: down on the ground for half a minute, then up again with a third of their health. */
  goDown(by = null) {
    if (this.gone) return;
    const wasLying = this.lying, rising = !!this.floored?.rise || this.rising > 0;
    this.swim?.end(); this.downBy = by; this.air = null; this.dunked = false;
    this.state = 'down'; this.timer = rand(...BRAWL.down); this.blow = null; this.foe = null; this.untouchable = true; this.rising = 0; this.flat = false;
    this.fightMode(false);
    this.agent.resetMoveTarget(); this.agent.maxSpeed = this.pace * this.sheet.moveFactor;
    this.limp(by, { still: wasLying && !rising });               // (limp where they stood, or where they already lay)
    this.floored = null; this.blend = null; this.riseSlide = null;
    this.body.setEnabled(false);                             // stepped over, not walked round
  }

  /** Closing with someone to fight them: walking round people as a crowd does would keep them a step and a half
   *  apart, too far for a fist, so while they fight they only keep from standing inside each other. */
  fightMode(on) {
    const a = this.agent; if (!a || !!this.fighting === on) return;
    this.fighting = on;
    if (on) { this.crowdWas = { range: a.collisionQueryRange, sep: a.separationWeight, flags: a.updateFlags }; a.collisionQueryRange = 0.8; a.separationWeight = 0; a.updateFlags = a.updateFlags & ~(2 | 16); }
    else if (this.crowdWas) { a.collisionQueryRange = this.crowdWas.range; a.separationWeight = this.crowdWas.sep; a.updateFlags = this.crowdWas.flags; }
  }

  /** Standing ready in a fight: the animation library's own stance, kept for this (assets.js, D-064). */
  guard() { this.play(this.guardUp > 0 && !this.wields ? 'Idle_Shield_Loop' : 'Idle_Ready_Loop'); }

  /** The fight is over for this person: back to an ordinary day. */
  // (Nobody dead or lying limp settles: no clip moves them, so nothing may send them walking.)
  settle(area) { if (this.state === 'dead' || this.limpNow) return; if (this.gunman) { if (this.floored) { this.floored = null; this.untouchable = false; } this.standDown(); return; } this.bout?.end(); this.helps = null; this.foe = null; this.blow = null; this.lunge = null; this.winded = false; if (this.floored) { this.floored = null; this.untouchable = false; } this.guardUp = 0; this.onlyShoved = false; this.fightMode(false); this.agent.maxSpeed = this.pace; this.stroll(area); this.onFree?.(); }

  /** On their knees with their hands up, asking you not to (D-137). Letting them go: `spare`. */
  get begs() { return this.state === 'yield' && !!this.stand_?.beg; }
  get canBeg() { return !this.kindName && !this.swim && !this.floored && this.sheet.limbs.leftLeg > 0 && this.sheet.limbs.rightLeg > 0; }
  beg() {
    this.letGoOf(); if (this.wields) this.takeUp(null);
    this.fightMode(true); this.agent.resetMoveTarget(); this.state = 'yield'; this.stand_ = { t: 0, stay: rand(...YIELDS.beg), back: 0, hands: 'beg', beg: true, calm: 0 }; this.calm = Math.max(this.calm, YIELDS.beg[1] + 2);
  }
  /** You have let them go: up, and away home. */
  spare() { if (!this.begs) return false; this.mercy = true; this.stand_.beg = false; this.stand_.hands = 'up'; this.stand_.t = 0; this.stand_.stay = 1.1; this.stand_.back = 0.5; return true; }
  /** They have lost, or will: on their knees, hands up, or away (YIELDS). */
  lose(area, away = null) {
    this.blow = null; this.lunge = null; this.guardUp = 0; const run = away ?? Math.random() < NERVE.runs[0] + (NERVE.runs[1] - NERVE.runs[0]) * this.nerve; this.gaveUp = true; this.calm = Math.max(this.calm, 8);
    if (!run && this.canBeg && Math.random() < YIELDS.kneels) { this.beg(); area.onLose?.(this, run); return; }
    if (run) this.runFrom(area); else { this.fightMode(true); this.agent.resetMoveTarget(); this.state = 'yield'; this.stand_ = { t: 0, stay: rand(...YIELDS.stay), back: YIELDS.back, hands: 'up' }; }
    area.onLose?.(this, run);
  }
  /** A gun is held on them (D-133): whatever they were doing, their hands go up, and after a moment they run for it. */
  handsUp(by) {
    if (!this.agent || !this.senses) return; this.offSpot(); this.foe = by; this.calm = 10; this.onlyShoved = false; this.blow = null; this.lunge = null; this.guardUp = 0;
    this.fightMode(true); this.agent.resetMoveTarget(); this.state = 'yield'; this.stand_ = { t: 0, stay: rand(2.4, 3.6), back: 0.6, hands: 'up', then: 'run' };
  }
  /** Somebody who never hits back has been hit (TAKES). */
  takeIt() {
    const T = TAKES[this.person.id] || { hands: [null, null], stay: 4 }, again = (this.taken = (this.taken || 0) + 1) > 1;
    this.fightMode(true); this.state = 'take'; this.stand_ = { t: 0, stay: T.stay, back: T.back || 0, hands: T.hands[again ? 1 : 0], then: T.then };
  }
  /** Run somewhere well away from whoever they are afraid of. */
  runFrom(area) {
    if (this.bout) this.bout.end();
    const f = this.foe.fightPos(_fv), p = this.obj.position;
    let best = null, bestD = -Infinity;
    // (Somewhere far from whoever they fear, by a way that does not start by running at them or pass close by them:
    // of a dozen places, the one furthest off counts for most; the first few metres of the way there, as it will
    // really be walked, count for or against it by how far they lead away; and a way that passes within `pass`
    // metres of the one they fear is as good as no way.)
    const ax = p.x - f.x, az = p.z - f.z, al = Math.hypot(ax, az) || 1;
    for (let i = 0; i < 12; i++) {
      const q = this.randomPlace(area); if (Math.abs(q.y - p.y) >= 1.5) continue;
      let wx = q.x - p.x, wz = q.z - p.z, near = Infinity; const ql = Math.hypot(wx, wz) || 1;
      const way = area.query.computePath({ x: p.x, y: p.y, z: p.z }, { x: q.x, y: q.y, z: q.z });
      if (way?.success && way.path?.length > 1) {
        let gone = 0, set = false;
        for (let k = 1; k < way.path.length && gone < FLEE.look; k++) {
          const a = way.path[k - 1], b = way.path[k], seg = Math.hypot(b.x - a.x, b.z - a.z) || 1e-6;
          for (let u = 0; u <= 1; u += Math.min(1, 0.5 / seg)) { const x = a.x + (b.x - a.x) * u, z = a.z + (b.z - a.z) * u; near = Math.min(near, Math.hypot(x - f.x, z - f.z)); }
          gone += seg;
          if (!set && gone >= FLEE.first) { wx = b.x - p.x; wz = b.z - p.z; set = true; }
        }
        if (!set) { const b = way.path[way.path.length - 1]; wx = b.x - p.x; wz = b.z - p.z; }
      }
      const wl = Math.hypot(wx, wz) || 1, away = (wx * ax + wz * az) / (wl * al);                // 1: the way starts straight away from them; -1: straight at them
      const d = Math.hypot(q.x - f.x, q.z - f.z) + FLEE.away * away - (ql < FLEE.least ? 20 : 0) - (near < Math.min(FLEE.pass, al - 0.3) ? 40 : 0);
      if (d > bestD) { bestD = d; best = q; }
    }
    this.target = best || this.randomPlace(area);
    this.fightMode(false);
    this.agent.maxSpeed = BRAWL.jog * this.sheet.moveFactor;
    this.agent.requestMoveTarget({ x: this.target.x, y: this.target.y, z: this.target.z });
    this.state = 'flee'; this.stuck = 0;
  }

  /** One frame of fighting, running away or lying knocked out. */
  brawl(dt, area) {
    const o = this.obj;
    if (this.state === 'down') {
      if (this.hurt) { this.hurt.tick(dt, area); return; }
      if ((this.timer -= dt) <= 0 && !this.rising) {
        // Coming round: up off the ground from where they lie, with a third of their health back. (Whoever has
        // hold of them loses it: nobody is dragged about awake.)
        this.rag?.release(); this.beaten = 0; this.area.onComeRound?.(this);
        if (!this.flat) { this.sheet.health = Math.max(this.sheet.health, this.sheet.maxHealth * BRAWL.upWith); this.sheet.mendLimbs(0.2); }
        // (Come round in a boat, or somewhere else with no way home on foot: up, and over the side of it.)
        if (this.limpNow && stranded(this)) { this.state = 'swim'; this.swim = new Swim(this, { by: this.flat ? this.foe : null }); this.flat = false; this.swim.dry(); return; }
        this.rising = this.riseFromLimp();
      } else if (this.rising) {
        const S = this.riseSlide;
        if (S) { S.t = Math.min(1, S.t + dt / S.dur); const u = ease(S.t); o.position.set(S.x0 + (S.x - S.x0) * u, S.y0 + (S.y - S.y0) * u, S.z0 + (S.z - S.z0) * u); if (S.t >= 1) this.riseSlide = null; }
        if ((this.rising -= dt) <= 0) {
          this.rising = 0; this.untouchable = false; this.prone = false; this.blend = null; this.riseSlide = null; this.body.setEnabled(true);
          const flat = this.flat; this.flat = false;
          if (this.burning && !this.burning.out) this.burnGo(area);
          else if (flat && this.foe) { this.pickBackUp(); this.state = 'hit'; this.timer = 0.05; }      // (knocked flat: on with the fight, or away)
          else { if (this.gunman) this.pickBackUp(); this.gaveUp = false; this.settle(area); }
        }
      }
      return;
    }
    const p = this.agent.position(), v = this.agent.velocity(), speed = Math.hypot(v.x, v.z);
    o.position.set(p.x, p.y, p.z);
    const foe = this.foe, fp = foe && foe.sheet?.alive && !foe.gone ? foe.fightPos(_fv) : null;
    const dist = fp ? Math.hypot(fp.x - p.x, fp.z - p.z) : Infinity;
    this.calm -= dt; this.cool -= dt; this.guardUp -= dt; this.openT -= dt;
    const hurt = this.nerve < NERVE.stands && this.sheet.health < this.sheet.maxHealth * (NERVE.at[0] + (NERVE.at[1] - NERVE.at[0]) * this.nerve); if (this.slip) this.slipTick(dt); if (this.turns && ((this.turns.t += dt) > this.turns.at + 0.34 || this.state !== 'fight')) this.turns = null;
    let face = null;
    if (this.state === 'hit') {
      if (fp && !this.floored) face = Math.atan2(fp.x - p.x, fp.z - p.z);
      // Knocked down: when the time on the ground is up they get to their feet, and can be hit again once they are up.
      // (While they fall nothing more lands on them; from the moment they are down they can be hit again.)
      if (this.floored) { const F = this.floored; F.t += dt; if (this.untouchable && F.t >= F.fall && !(this.burning && !this.burning.out)) this.untouchable = false; if (!F.rise && this.timer <= clips[F.up].duration) { F.rise = true; this.play(F.up, { once: true, fade: 0.25 }); } }
      if ((this.timer -= dt) <= 0) {
        if (this.floored) { this.floored = null; this.untouchable = false; this.prone = false; }
        if (this.burning && !this.burning.out && this.sheet.alive) this.burnGo(area);      // (still alight: up and running again)
        else if (this.gunman && fp && !this.onlyShoved) { if (hurt) { if (this.gaveUp && !(this.canBeg && Math.random() < YIELDS.again)) this.runFrom(area); else if (this.gaveUp) this.beg(); else this.lose(area); } else if (this.wields || (this.hasBar && dist < DRIFTER_BAR.near)) this.toBar(foe); else this.alarm(foe, 'cover'); }
        else if (!fp || this.onlyShoved) this.settle(area);
        else if (this.person && NEVER_FIGHT.has(this.person.id)) this.takeIt();
        // (Somebody who has put their hands up has no more fight in them.)
        else if (this.gaveUp && this.canBeg && Math.random() < YIELDS.again) this.beg();
        else if (this.brave && hurt && !this.gaveUp && this.nerve >= NERVE.bolts) this.lose(area);
        else if (this.brave && !hurt && !this.gaveUp && this.nerve >= NERVE.bolts) { this.state = 'fight'; this.fightMode(true); this.agent.maxSpeed = BRAWL.jog * this.sheet.moveFactor; this.cool = rand(0.2, 0.6); }
        else if (this.bleed && this.canBeg && Math.random() < YIELDS.again) this.beg();
        else this.runFrom(area);
      }
    } else if (this.state === 'fight') {
      this.farT = this.gunman && dist > DRIFTER_BAR.away ? (this.farT || 0) + dt : 0;
      if (!fp || this.calm <= 0 || dist > 18) this.settle(area);
      else if (hurt || (foe.wields && (!this.wields || foe.wields === 'limb') && this.nerve < NERVE.stands && this.sheet.health < this.sheet.maxHealth * (NERVE.at[0] + (NERVE.at[1] - NERVE.at[0]) * this.nerve + (foe.wields === 'limb' ? NERVE.limb : NERVE.bar)))) this.lose(area);
      else if (this.farT > DRIFTER_BAR.lost && this.hasGun && this.gunman.loaded > 0) this.alarm(foe);
      else if (foe.safe) { this.agent.resetMoveTarget(); this.blow = null; this.calm += dt; face = Math.atan2(fp.x - p.x, fp.z - p.z); this.guard(); }   // the player is in a menu: they wait
      else {
        face = Math.atan2(fp.x - p.x, fp.z - p.z);
        const off = Math.abs(Math.atan2(Math.sin(face - this.yaw), Math.cos(face - this.yaw)));
        // (Going round, coming in, a run of blows, and out again: src/bout.js.)
        (this.bout ??= new Bout(this)).tick(dt, area, p, speed, foe, fp, dist, off);
      }
    } else if (this.state === 'yield' || this.state === 'take') {
      // Not fighting, or no more: hands up and backing off, or whatever it is that this one does (TAKES).
      const Y = this.stand_, B = (this.bout ??= new Bout(this)); Y.t += dt;
      if (Y.beg) {
        // (Down on a knee, shaking; and up and away once you have gone from them, or put your hands down for a while.)
        this.play('Idle_Loop', { fade: 0.2 }); (this.knees ??= new Kneel(this.obj, this.scale)).want = 1;
        Y.calm = fp && (dist > YIELDS.leave || (foe.sure && !foe.fistsUp && !foe.armed)) ? Y.calm + dt : 0; if (Y.calm > YIELDS.calm || Y.t > Y.stay) this.spare();
      } else this.play('Idle_Loop', { fade: 0.2 });
      if (fp) face = Math.atan2(fp.x - p.x, fp.z - p.z);
      if (foe?.safe) { B.still(); Y.t -= dt; }
      else if (Y.back && fp && dist < YIELDS.near) { const k = Y.back / (dist || 1); B.drift((p.x - fp.x) * k, (p.z - fp.z) * k); } else B.still();
      if (!fp || Y.t > Y.stay) { if (Y.then === 'run' && fp && dist < 12) { this.calm = Math.max(this.calm, 8); this.runFrom(area); } else this.settle(area); }
    } else if (this.state === 'flee') {
      this.stuck += dt;
      // Flat out while whoever they fear is near, easing to a jog once they have some distance.
      const flatOut = dist < MELEE.near, pace = (flatOut ? MELEE.sprint : BRAWL.jog) * this.sheet.moveFactor;
      if (this.agent.maxSpeed !== pace) this.agent.maxSpeed = pace;
      if (!this.runAt(speed, flatOut)) this.play('Idle_Loop');
      // (Hemmed in, with whoever they fear close by and no way past: they look for another way out.)
      this.still = speed < 0.3 ? (this.still || 0) + dt : 0;
      if (this.still > 1 && fp && dist < 4) { this.still = 0; this.runFrom(area); }
      const there = Math.hypot(p.x - this.target.x, p.z - this.target.z) < 0.8 || this.stuck > 14;
      if (!fp || (this.calm <= 0 && dist > 10)) this.settle(area);
      else if (there && dist < 8) this.runFrom(area);
      else if (there) { face = Math.atan2(fp.x - p.x, fp.z - p.z); }
    }
    if (face == null && speed > 0.3) face = Math.atan2(v.x, v.z);
    if (face != null) { let d = face - this.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); this.yaw += d * Math.min(1, dt * 11); }
    // What is drawn away from where they stand: the step into a blow, out and back, and the slide of a blow taken.
    if (this.lunge) {
      const L = this.lunge; L.t += dt;
      if (L.t < L.at && L.foe?.sheet?.alive) {                     // until it lands, the step is to where they are now
        const f = L.foe.fightPos(_fv), far = Math.hypot(f.x - p.x, f.z - p.z) - L.reach - Math.min(MELEE.chest, (L.foe.fightRadius ?? 0.35) * 0.45);
        L.far = Math.max(-0.3, Math.min(L.max, far));
      }
      const u = L.t < L.at ? ease(Math.min(1, L.t / L.at)) : 1 - ease(Math.min(1, (L.t - L.at) / L.back));
      o.position.x += Math.sin(this.yaw) * L.far * u; o.position.z += Math.cos(this.yaw) * L.far * u;
      if (L.t >= L.at + L.back) this.lunge = null;
    }
    if (this.slide.lengthSq() > 1e-6) { this.slide.multiplyScalar(Math.max(0, 1 - dt * 7.5)); o.position.x += this.slide.x; o.position.z += this.slide.z; }
  }

  update(dt, area) {
    if (this.bleed) this.bleedTick(dt);
    const o = this.obj;
    // (Their arms full when something happened to them: it falls. D-120.)
    if (this.load && this.state !== 'load') this.endLoad();
    if (this.carried && !CALM.has(this.state)) this.dropCarried();
    if (!this.bleed) this.sheet.tick(dt);                    // (nobody mends while they bleed: D-138)
    this.sheet.breathe(dt, this.guardUp > 0);
    if (this.bout && (!BOUTS.has(this.state) || this.floored)) this.bout.end();
    if (this._plead?.w > 0 && this.state !== 'yield' && this.state !== 'take') pleadEnd(this);
    if (this.queued && (this.queued.t -= dt) <= 0) { this.play(this.queued.name, { fade: 0.15 }); this.queued = null; }

    // (Turned as they fall, so the fall goes the way the blow did: FALLS.)
    if (this.spin) { const S = this.spin, d = Math.atan2(Math.sin(S.to - this.yaw), Math.cos(S.to - this.yaw)); this.yaw += d * Math.min(1, dt * FALLS.turn); o.rotation.y = this.yaw; if ((S.t -= dt) <= 0) this.spin = null; }
    // (Alight: the fire spreads, alive or dead.)
    const rolled = this.burning ? this.burnStep(dt) : 0, rollNow = this.limpNow ? 0 : rolled;
    // (Fallen by a clip because no ragdoll could be had, `limp`: at the clip's end they are limp where it left them.)
    if (this.limpAfter > 0 && (this.limpAfter -= dt) <= 0) {
      this.limpAfter = 0;
      if ((this.state === 'dead' || this.state === 'down') && !this.limpNow && !this.rising) {
        const R = this.rag, keep = R.order.map((b) => b.quaternion.clone()), hp = R.bones[HUMAN.root].position.clone();
        this.mixer.stopAllAction(); this.current = null; this.currentName = ''; this.queued = null; this.spin = null;
        R.order.forEach((b, i) => b.quaternion.copy(keep[i])); R.bones[HUMAN.root].position.copy(hp);
        this.limpNow = true; this.obj.rotation.set(0, this.yaw, 0);
        this.mesh.boundingSphere?.set(_sphere.center.set(0, 0.35, 0), 1.7);
        this.setCarry(false); this.area.onLimp?.(this); this.limpRest();
      }
    }
    // (Wet through, and drying; lying in the water; or in it with their wits about them: src/swim.js, D-125.)
    if (this.dryT > 0 && !this.swim) { this.dryT -= dt; soak(this, Math.min(1, Math.max(0, this.dryT / (ASHORE.dry * 0.7)))); if (this.dryT > ASHORE.dry * 0.8) this.drip(dt, 0.35); }
    if (this.limpNow && this.rag?.inSea && this.obj.visible && afloat(this, dt, area)) return;
    if (this.limpNow && this.dunked && this.state === 'down' && !this.rag.inSea && !this.rag.hold) { this.dunked = false; this.air = null; this.dryT = ASHORE.dry; this.timer = Math.min(this.timer, rand(...SWIMMER.round)); this.area.onSaved?.(this); }
    if (this.state === 'dead') return;
    // The drifter away from his camp to look at a crash (DISTRACT): when his time is up, or the moment he has
    // something worse to think about, that is over; left in peace he walks back.
    if (this.curious) {
      const C = this.curious; C.t -= dt;
      if (this.state === 'gun' || this.state === 'hit' || this.state === 'down' || this.state === 'flee' || this.state === 'fight' || this.state === 'burn') this.curious = null;
      else if (C.t <= 0) { this.curious = null; const G = this.gunman; this.sendTo(NPC.point(G.home, 'stand', G.homeYaw), { anim: this.atEase }); }
    }
    // A witness who is still on their feet tells someone before long; the gunman, at his camp, watches and listens.
    if (this.saw && this.senses && !this.swim && (this.saw.tell -= dt) <= 0) { const s = this.saw; this.saw = null; area.onTold?.(this, s.kind, s); }
    if (this.gunman && this.state !== 'gun' && this.state !== 'hit' && this.state !== 'down' && this.state !== 'burn' && this.state !== 'fight' && !(this.state === 'flee' && this.calm > 0)) {
      const hero = area.hero;
      if (this.hostile && this.aware >= 1 && hero?.sheet?.alive && !hero.gone && !hero.safe) this.alarm(hero, 'hold');
      else if (this.heardAt && this.state === 'act' && this.spot?.temp) { this.spot.yaw = Math.atan2(this.heardAt.x - o.position.x, this.heardAt.z - o.position.z); if ((this.heardAt.t -= dt) <= 0) { this.heardAt = null; this.spot.yaw = this.gunman.homeYaw; } }
    }
    if (this.state === 'gun') { this.gunfight(dt, area); return; }
    if (this.state === 'swim') {
      this.swim.update(dt); if (this.gone) return;
      if (!this.limpNow) o.rotation.y = this.yaw;
      this.bodyTo(o.position.x, o.position.y + (this.swim?.low ? -0.5 : CFG.height / 2), o.position.z); return;
    }
    if (this.state === 'burn') this.burnRun(dt, area);
    else if (this.state === 'hit' || this.state === 'fight' || this.state === 'yield' || this.state === 'take' || this.state === 'flee' || this.state === 'down') this.brawl(dt, area);
    else if (this.state === 'lesson') { if (this.lesson) this.lesson.tick(dt, area); else this.settle(area); }
    else if (this.state === 'script') {
      if ((this.timer -= dt) <= 0) {
        const [name, dur] = this.script[this.scriptIndex++ % this.script.length];
        this.play(name, { once: true, fade: 0.15 });
        this.timer = dur ?? clips[name].duration;
      }
    } else if (this.state === 'walk') {
      const p = this.agent.position(), v = this.agent.velocity();
      o.position.set(p.x, p.y, p.z);
      const speed = Math.hypot(v.x, v.z);
      if (speed > 0.15) this.yaw = turnBy(this.yaw, Math.atan2(v.x, v.z), dt);
      if (!this.hurry || !this.runAt(speed, !!this.sprints)) this.stepAt(speed);        // (sprints: somebody running you down, src/watch.js)
      this.stuck += dt;
      const a = this.spot.approach;
      const on = this.getOn(dt, area, p, a);
      if (on === 'elsewhere') { this.next(area); return; }                       // no getting there: somewhere else
      // (Stopped a step or two short because someone is standing there: at a place to stand or work that is near
      // enough, and they stop where they are. A seat they cannot get to, someone with no errand gives up.)
      // (A door they are at, they go through.)
      if (on === 'near') { if (this.spot.type !== 'sit' && this.spot.type !== 'sleep') { this.arrive(); return; } if (!this.person) { this.going = null; this.next(area); return; } }
      const dist = Math.hypot(p.x - a.x, p.z - a.z);
      // (To work at a thing, or to set something down in its place, they go right up to it: hands reach only so far.)
      const close = this.carried || this.works(this.spot) ? 0.1 : 0.45, there = dist < close || (dist < 0.45 && speed < 0.12 && (this.slow = (this.slow || 0) + dt) > 0.35); if (speed > 0.12) this.slow = 0;
      if (there && this.carried && this.spot.type === 'sit' && this.startLoad(false, 'walk')) return;
      if (there && Math.abs(p.y - a.y) < 1 && this.spot.type === 'sit' && !this.spot.noGlide) { this.agent.resetMoveTarget(); this.glide(o.position, this.seatFront(this.spot, new THREE.Vector3()), false); }
      // (The last resort: half a minute of getting nowhere, and they are counted as there. It used to be 45 s of
      // walking at all, which ended every walk of more than 55 m short of where it was going: D-083.)
      else if ((there && Math.abs(p.y - a.y) < 1) || (this.going?.since ?? 0) > GAIT.lost) this.arrive();
    } else if (this.state === 'stroll') {
      const p = this.agent.position(), v = this.agent.velocity();
      o.position.set(p.x, p.y, p.z);
      const speed = Math.hypot(v.x, v.z);
      if (speed > 0.15) this.yaw = turnBy(this.yaw, Math.atan2(v.x, v.z), dt);
      this.stepAt(speed);
      this.stuck += dt;
      if (this.getOn(dt, area, p, this.target)) this.stuck = 99;                 // no getting there, or near enough: somewhere else (below)
      if (Math.hypot(p.x - this.target.x, p.z - this.target.z) < 0.6 || this.stuck > 90 || (this.going?.since ?? 0) > GAIT.lost) {
        const to = area.freeSpot(null);
        if (to) {
          to.claimedBy = this; this.spot = to;
          this.agent.requestMoveTarget({ x: to.approach.x, y: to.approach.y, z: to.approach.z });
          this.state = 'walk'; this.stuck = 0;
        } else this.stroll(area);
      }
    } else if (this.state === 'load') this.stepLoad(dt, area);
    else if (this.state === 'act') {
      if (this.spot.type !== 'sit' && this.spot.type !== 'sleep') {
        const p = this.agent.position();
        o.position.set(p.x, p.y, p.z);
        const live = this.work?.live; this.yaw = live ? turnBy(this.yaw, live.yaw, dt, 6, 2.7) : turnBy(this.yaw, this.gear ? this.spot.yaw + this.gear.about(dt) : this.spot.yaw, dt, this.gear ? 2.2 : 6);
      }
      if (this.quit && !this.finishing(area)) { this.next(area); return; }
      // One of the six stays until their day sends them on; anyone else moves on after a while.
      if (!this.person && !this.gunman && !this.left && (this.timer -= dt) <= 0) this.leave(area);
    } else if (this.state === 'rise') {
      if ((this.timer -= dt) <= 0) {
        // Stood up in front of the seat: step back round the chair to where you came from, then go on.
        const front = this.seatFront(this.spot, new THREE.Vector3());
        o.position.copy(front);
        this.glide(front, this.spot.approach, true);
      }
    } else if (this.state === 'glide') this.stepGlide(dt, area);
    else if (this.state === 'held') this.heldTick(dt);
    if (this.perch) { const P = this.perch; if (this.state !== 'act' && this.state !== 'rise') this.perch = null; else { P.t += dt / P.dur; o.position.y = P.from + (P.to - P.from) * THREE.MathUtils.smoothstep(P.t, 0.12, 0.8); if (P.t >= 1) this.perch = null; } }
    o.rotation.y = this.yaw;
    // (Alight and rolling: turned about the line the body lies along, kept at its own height above the ground.)
    // (The limp in animate() leans a body too, and eases any lean away: it leaves a burning body alone. The first
    // version let the two fight: at six frames a second the roll was undone every frame, and the fire check saw it.)
    if (rollNow) {
      const h = BURN.thick * this.scale;
      o.rotation.set(0, this.yaw, rollNow); this.rolledOver = true;
      o.position.x += Math.cos(this.yaw) * h * Math.sin(rollNow); o.position.z -= Math.sin(this.yaw) * h * Math.sin(rollNow); o.position.y += h * (1 - Math.cos(rollNow));
    } else if (this.rolledOver) { this.rolledOver = false; o.rotation.set(0, this.yaw, 0); }
    this.drunk?.step(dt);      // (weaving: src/drunks.js, D-159)
    this.bodyTo(o.position.x, o.position.y + CFG.height / 2, o.position.z);
  }

  /** Their solid shape (Area.easeBodies moves it). */
  get solid() { return this.body; }
  /** The solid body follows the person (D-101): set only when they have moved a millimetre since it was last set.
   *  Set every frame whether they had moved or not, all fifty bodies were kept awake in the physics world, which
   *  made a step thirty times what it is with them still. */
  bodyTo(x, y, z) {
    const c = (this._bodyAt ??= { x: NaN, y: 0, z: 0 });
    if (Math.abs(c.x - x) < 1e-3 && Math.abs(c.y - y) < 1e-3 && Math.abs(c.z - z) < 1e-3) return;
    c.x = x; c.y = y; c.z = z;
    this.body.setNextKinematicTranslation(c); this.area.moving.add(this);
  }

  /** His own gun, where it is this frame. */
  gunHeld(dt) {
    // The gunman's revolver is in his right hand, pointing where he faces while he aims and at the ground otherwise.
    if (this.gun && this.hand) {
      this.hand.getWorldPosition(this.gun.position);
      const up = this.state === 'gun' && (this.gunman.phase === 'aim' || this.gunman.phase === 'hold') ? 0 : this.state === 'dead' || this.state === 'down' ? -1.5 : -0.9;
      this.gunPitch = (this.gunPitch ?? up) + (up - (this.gunPitch ?? up)) * Math.min(1, dt * 10); let turn = 0;
      // (With nothing against anybody it is in his belt, on his right side, its barrel down: D-155. It comes up from there.)
      const drawn = this.hostile || this.state === 'gun' || this.state === 'dead' || this.state === 'down' ? 1 : 0, w = (this.drawn = this.drawn == null ? drawn : this.drawn + Math.max(-dt * 2.5, Math.min(dt * 4.5, drawn - this.drawn)));
      // (The holster is there whether the gun is in it or not; lying down, it is under him.)
      this.hips ??= this.obj.getObjectByName('pelvis'); const h = this.hips.getWorldPosition(_hb), s = Math.sin(this.yaw), c = Math.cos(this.yaw), low = this.state === 'dead' || this.state === 'down'; h.x += (-c * 0.243 + s * 0.02) * this.scale; h.z += (s * 0.243 + c * 0.02) * this.scale; h.y += 0.02 * this.scale;
      if (this.sheath) { this.sheath.visible = !low; this.sheath.position.copy(h); this.sheath.rotation.set(-1.36, this.yaw + Math.PI, 0.1, 'YXZ'); }
      if (w < 1) { this.gun.position.lerp(h, 1 - w); this.gunPitch += (-1.36 - this.gunPitch) * (1 - w); turn = 0.1 * (1 - w); }
      this.gun.rotation.set(this.gunPitch, this.yaw + Math.PI, turn, 'YXZ');
      gunTick(this.gun, dt);                                      // (its cylinder comes round after each shot)
      this.gun.visible = !this.gunTaken && !this.wields && !(this.swim && this.swim.phase !== 'ashore');      // (put away in the water)
    }
  }

  /** Advances the skeleton. Returns true if the animation was actually updated this frame. */
  animate(dt, camera, frustum, frame, lod) {
    if (this.hitStop > 0) this.hitStop -= dt;                    // held for a beat as a blow lands (src/combat.js)
    else this.animAcc = Math.min(this.animAcc + dt, this.swim || this.dryT > 0 ? 2 : 0.5);      // (out of the water, longer fades: seen again, they are over)
    const p = this.obj.position;
    this.lookTick(dt);
    // A hurt leg: they dip onto it with every step (and go slower: the sheet's moveFactor on their pace).
    const lame = this.sheet.hurtLegs > 0 && this.agent && this.state !== 'down' && this.state !== 'dead';
    if ((lame || this.obj.rotation.z) && !this.burning && !this.limpNow && !this.drunk) {
      const v = lame ? this.agent.velocity() : null, sp = v ? Math.hypot(v.x, v.z) : 0;
      this.limpT = (this.limpT || 0) + dt * (4 + sp * 2.4);
      const want = sp > 0.25 ? Math.max(0, Math.sin(this.limpT)) * LIMP * (this.sheet.isHurt('rightLeg') ? -1 : 1) : 0;
      this.obj.rotation.z += (want - this.obj.rotation.z) * Math.min(1, dt * 12); if (Math.abs(this.obj.rotation.z) < 1e-4) this.obj.rotation.z = 0;
    }
    this.gunHeld(dt);
    // Far away: the simpler body and head (same skeleton and texture, about a quarter of the triangles).
    const dd = camera.position.distanceToSquared(p);
    const far = this.far ? dd > PEOPLE_LOD.near ** 2 : dd > PEOPLE_LOD.far ** 2;
    if (far !== this.far) {
      this.far = far;
      this.mesh.geometry = this.mesh.userData.lods[far ? 1 : 0]; if (this.fist) this.fist.mesh.visible = !!this.fist.was && !far;
      if (this.headMesh) this.headMesh.geometry = this.headMesh.userData.lods[far ? 1 : 0];
    }
    let shown = true, seen = true; this.near = dd < TASK.near ** 2; this.eyeD2 = dd;
    if (lod) {
      _sphere.center.set(p.x, p.y + 0.9, p.z); _sphere.radius = this.hurt ? 2 : 1.3;
      const d2 = camera.position.distanceToSquared(p);
      // Far away: animate at a half or a quarter of the rate. Not someone running: their body moves every frame,
      // and legs that move every other frame under it look like sliding (D-088), so they keep the full rate out to
      // GAIT.runNear metres and half beyond.
      const runs = this.currentName === 'Jog_Fwd_Loop' || this.currentName === 'Sprint_Loop';
      const every = runs ? (d2 > GAIT.runNear ** 2 ? 2 : 1) : d2 > 45 * 45 ? 4 : d2 > 22 * 22 ? 2 : 1;
      seen = frustum.intersectsSphere(_sphere); shown = seen && !((frame + this.index) % every);       // off screen: not animated at all
    }
    if (this.woken > 0) this.woken -= dt;
    // (Limp, the bones are the ragdoll's: no clip moves them and the head does not turn to look. Getting up from
    // limp, the pose they lay in is eased into the clip's.)
    if (this.blend) this.blend.t += dt;
    if (this.gear && (this.limpNow || !seen)) { if (this.limpNow) this.gear.hold(dt); else this.gear.unseen(); }
    if (this.limpNow) { this.animAcc = 0; shown = false; this.workTick(0, false); }
    else if (shown) { if (this.speaking > 0 || this.headMesh?.morphTargetInfluences?.[MOUTH.index]) this.mouthTick(this.animAcc); this.moodTick(this.animAcc); this.playOn(this.animAcc); this.animAcc = 0; }
    this.stepTick(dt, dd, shown);
    return shown;
  }

  /** The clips played on by `dt`, and what goes on top of them: getting up, a look, hands put to something. */
  playOn(dt) {
    if (this.load) this.loadHands(); else if (this.carried && this.carried.visible) this.carryHands();
    this.bout?.hands(dt, (this.state === 'fight' || this.state === 'lesson') && this.bout.feet); if (this.bout || this.fist || this.gear || this.show) this.fistTick(dt, this.eyeD2 ?? 0);
    if (this.state === 'yield' || this.state === 'take') { const Y = this.stand_; if (Y.hands) plead(this, Y.hands, Y.t); }
    if (this.sore) soreHand(this);                               // (a hand to the head they have just hit: D-133)
    this.workTick(dt, this.near); this.gear?.hands(dt); this.show?.hands(dt);
    const R = this.reach && !this.reach.idle ? this.reach : null;
    const N = this.knees && !this.knees.idle ? this.knees : null; if (N && !this.begs && this.state !== 'held') N.want = 0;
    const S = this.stance && !this.stance.idle && !N ? this.stance : null;
    const J = this.jar && !this.jar.idle ? this.jar : null; this.jarWas?.before(); this.jarWas = J; this.kneesWas?.before(); this.kneesWas = N;
    this.reachWas?.before(); this.reachWas = R; this.stanceWas?.before(); this.stanceWas = S; this.swim?.before(); const U = this.hurt; U?.before();
    this.mixer.update(dt);
    S?.after(dt, this.yaw); this.swim?.after(); N?.after(dt, this.yaw); U?.after(dt, this.yaw);
    if (this.blend) this.blendPose(ease(Math.min(1, this.blend.t / this.blend.dur))); else this.applyLook(dt);
    if (R) { this.holding?.(); R.after(dt, this.yaw); this.work?.hold(); }
    this.gear?.hold(dt);
    J?.after(dt); if (this.gun && (this.drawn < 1 || this.show?.what === 'gun')) this.gunHeld(0);      // (at his belt it goes with his hips, as they are now)
    if (this.show) { if (this.show.what === 'gun' && (this.state !== 'gun' || (this.gunman.phase !== 'hold' && this.gunman.phase !== 'eased'))) this.show.end(); else this.show.hold(); }      // (what is in their hands: src/inhand.js)
  }

  /**
   * Their steps, to be heard (D-088). Where they are in their stride is kept every frame while they are within
   * GAIT.heard metres, seen or not: read from the clip when it has just been played on, and carried on by the clock
   * when it has not (behind you, or animated every other frame). Each time a foot comes down (assets.js STEPS)
   * `stepped` is set, and the place tells whoever listens (Area.onStep).
   */
  stepTick(dt, dd, shown) {
    const S = this.current && dd < GAIT.heard ** 2 ? STEPS[this.currentName] : null;
    if (!S) { this.stepClip = null; return; }
    const dur = this.current.getClip().duration, was = this.stepClip === this.currentName ? this.stepPh : null;
    const ph = (shown || was === null ? this.current.time / dur : was + dt * this.current.getEffectiveTimeScale() / dur) % 1;
    this.stepClip = this.currentName; this.stepPh = ph;
    if (was === null || ph === was) return;
    for (const at of S) if (was < ph ? at > was && at <= ph : at > was || at <= ph) { this.stepped = true; return; }
  }

  dispose(area) {
    this.gone = true;                            // anyone still fighting this person stops (src/combat.js)
    if (this.burning) this.burning.out = true;   // (what burned on them goes with them, D-141)
    this.swim?.free();
    if (this.agent) area.crowd.removeAgent(this.agent);
    area.moving.delete(this); area.world.removeRigidBody(this.body);
    this.rag?.dispose();
    this.mixer.stopAllAction();
    this.mixer.uncacheRoot(this.obj);
    area.group.remove(this.obj); if (this.gun) area.group.remove(this.gun, ...(this.sheath ? [this.sheath] : []));
    this.work?.end(); this.work = null; this.gear?.end(); this.show?.clear();
    this.mesh?.skeleton.dispose(); this.fist?.dispose();
    // This person's own add-on shapes (people.js fuse) and skin-matched body material (assets.js skinMaterial).
    this.obj.traverse((o) => { if (o.userData.own) o.geometry.dispose(); if (o.material?.userData?.own) o.material.dispose(); });
  }
}
// (For src/bodies.js, which makes a cart's solid shape and may not import the physics twice over.)
NPC.RAPIER = RAPIER; NPC.PEOPLE_GROUPS = PEOPLE_GROUPS;

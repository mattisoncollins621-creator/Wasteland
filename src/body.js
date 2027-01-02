// The player's own body (phase 1 step 3, D-066; Matt's choices of Dec 16).
//
// One whole person, made from the look chosen in the character creator by the same code as every townsperson
// (assets.js makePerson), standing where the player stands with the camera at its eyes. So the sleeves and hands you
// see are your outfit's, hands matched to your face; looking down you see your own chest, legs and feet walking or
// sitting; and with Real shadows on your whole shadow falls on the ground and does what you do.
//
// - The head is not drawn (you are looking out of it) but still casts its shadow.
// - Legs and trunk play the townsfolk's clips by how fast you move: standing, walking, jogging, sprinting, sitting.
// - Arms hang with those clips unless they are busy; then each is placed by reaching (two-bone inverse kinematics):
//   the hand is put where the job needs it and the elbow follows. Busy means carrying, throwing, shoving, reaching
//   to take something, a door, a ladder, a vault, swimming strokes, or fists up (F). The menu's "Your arms: always"
//   keeps them in view the rest of the time too, swaying as you walk.
// - Looking level, the body stands so the camera is at its eyes; looking down it steps back a hand's width, so you
//   look down the front of your chest instead of out through it.
//
// The hands have no finger bones (the outfits were not drawn with any): a fist is a raised hand, and a carried mug
// sits against an open palm. Fingers that close are for the art pass.
import * as THREE from 'three';
import { makePerson, clips, headInfo, RUN, PACE } from './assets.js';
import { gloveSheet, handMark } from './base.js';
import { toolMesh } from './work.js';
import { GLOVED, makeHand, handsInfo, withoutHands, HAND_POSES, PINCH, mixPose, gripAlong } from './hands.js';
import { PLAYER } from './config.js';
import { STROKE_REACH, twoHanded, CLIMB, LEAN, TRIP } from './player.js';
import { placeArm, SHRUG } from './reach.js';
import { weaponMesh } from './bar.js';
import { FOLDED, foldedClothes, isClothes } from './models/clothes.js';
import { tableware } from './models/furniture.js';
import { FOOD, spoon as foodSpoon } from './models/food.js';
import { EAT } from './eat.js';
import { markThing, bindOf, takeMarks, bloodied, soil, wrapThing } from './blood.js';
import { swingPose, readyPose, guardPose, parryPose, parryArm, turnedPose, turnedArm, gripOn, arc, ownFist, leftOn, FIST } from './blows.js';
import { bothHands, armOf } from './arms.js';
import { WEAR } from './wear.js';
import { mendingTools } from './models/workbench.js';
import { gunInfo, gunTurn, gunTick, gunRounds, chamberAt, roundMesh } from './gun.js';
import { acrossOf, gunAcross, holdOf, isGun, placesOn } from './guns.js';
import { gunGoals, gunStow, gunWorks, shapeFor } from './gunhold.js';

// The gun in your hand (step 5b, D-080), in the view's own right, up and forward (metres from your eyes): at the
// hip, and brought up to your eye when you aim. kick: how far a shot throws the muzzle up (radians); reload: how
// far it is lowered and tipped while you load it.
const _hq = new THREE.Quaternion();
const GUN_VIEW = { hip: [0.19, -0.2, 0.42], aim: [0, -0.098, 0.34], kick: 0.32, back: 0.05, reload: [0.14, 0.75], load: { at: [0.09, -0.17, 0.38], tip: 0.38, roll: 0.3, turn: 0.65, feeds: 6, hand: [-0.05, -0.055, 0.03], fetch: [-0.09, -0.07, -0.05], open: [0.05, 0.16, 0.84, 0.93], feed: [0.18, 0.82] } };
const _gm = new THREE.Matrix4();
/** The flash of a shot, painted once: seen from behind it (a ragged star), and from the side (a tongue of it). */
let flashes = null;
/** The muzzle flash's paint, and the same for `stand` (src/ready.js) while a place loads: the first shot must not stop the game. */
const fm = (map) => new THREE.MeshBasicMaterial({ map, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false });
let flashStood = null;
export const flashReady = (stand) => { flashStood ??= [fm(flashPaint()[0]), new THREE.PlaneGeometry(1, 1)]; stand(...flashStood, false, false); };
const flashPaint = () => (flashes ??= [(g) => {
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 62); r.addColorStop(0, 'rgba(255,250,232,1)'); r.addColorStop(0.18, 'rgba(255,226,160,.9)'); r.addColorStop(0.45, 'rgba(255,150,60,.3)'); r.addColorStop(1, 'rgba(255,110,30,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 9; i++) { const a = i * 0.698 + Math.sin(i * 7) * 0.2, l = 34 + 24 * Math.abs(Math.sin(i * 3.1)), w = 0.13; g.fillStyle = 'rgba(255,214,140,.55)'; g.beginPath(); g.moveTo(64 + Math.cos(a - w) * 14, 64 + Math.sin(a - w) * 14); g.lineTo(64 + Math.cos(a) * l, 64 + Math.sin(a) * l); g.lineTo(64 + Math.cos(a + w) * 14, 64 + Math.sin(a + w) * 14); g.fill(); }
}, (g) => { g.translate(64, 104); g.scale(0.4, 1); const r = g.createRadialGradient(0, 0, 0, 0, -30, 72); r.addColorStop(0, 'rgba(255,246,220,1)'); r.addColorStop(0.4, 'rgba(255,190,100,.6)'); r.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = r; g.fillRect(-160, -104, 320, 128); }]
  .map((paint) => { const c = document.createElement('canvas'); c.width = c.height = 128; paint(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }));
// The gun's own weight in the hand (D-083): it trails the view a little as you turn and tilts, and rides your
// steps. turn: metres of lag per radian a second; most: the most it lags (m); ease: how fast it catches up;
// step: metres it rides up and across with each step at a full run; aiming: the share of all of it left when the
// gun is at your eye (the sights stay on the mark: the round goes where you look, not where the gun is drawn).
export const SWAY = { turn: 0.008, most: 0.022, ease: 10, step: [0.006, 0.005], aiming: 0.2 };
const NAT = { walk: PACE.Walk_Loop, jog: RUN.jog, sprint: RUN.sprint, creep: PACE.Crouch_Fwd_Loop };  // the pace each clip's feet are made for, m/s at scale 1 (measured: assets.js RUN and PACE, D-083)
// How far the camera is ahead of the neck. Level, it is at the eyes. Looking down it moves out as far as bowing your
// head would take your eyes, so you look down the front of your coat at your feet instead of out through your chest.
// With your hands full it stays nearer, so the shoulders are close enough for the hands to reach what they hold.
const BACK = { knee: 0.17, level: 0.075, down: 0.3, busy: 0.22, drag: [0.2, 0.25] };      // drag: hauling a body: looking at it, and looking away over your shoulder (D-122)
// Your hands round a wrist or an ankle you drag by (D-122). over, fore: how far the palm comes from above and from in
// front instead of straight in from the side; square: how far your wrist bends (radians) before the fingers slant
// across the limb instead; slant: the most they do; open: how far past `wide` the fingers open for a thick limb.
const GRIP = { over: -0.45, fore: 0.1, square: 0.45, slant: 0.9, open: 1.15 };

const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _hv = new THREE.Vector3(), _hv2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = (u) => u * u * (3 - 2 * u);
// A hand on a ladder (D-110). high: metres over its shoulder a rung can be and still be held, at most (less for a
// shorter arm); under it, what is left of two rungs' height (a hand has every other one). move: seconds from one rung to the next but one. lift: metres the
// hand comes off the ladder on the way.
export const CLIMB_HANDS = { high: 0.48, move: 0.2, lift: 0.07 };

/**
 * How far your shoulders are turned through a blow (radians, the right one coming forward): away as it is drawn back, round with it as it
 * lands, and back (D-136). For the right hand; the left's are the other way about. A swing of the bar from the left is the right arm across you, so it is
 * the right shoulder that is drawn forward.
 */
const TURN = { head: [-0.12, 0.42], hook: [-0.32, 0.6], body: [-0.2, 0.42], barHead: [-0.22, 0.4], barRight: [-0.42, 0.55], barLeft: [0.6, -0.3], barBody: [-0.3, 0.45] };
function turnOf(A) {
  const T = TURN[A.bar ? 'bar' + ({ left: 'Left', right: 'Right', body: 'Body' }[A.swing] || 'Head') : A.swing === 'left' || A.swing === 'right' ? 'hook' : A.swing === 'body' ? 'body' : 'head'];
  const sg = A.bar ? 1 : A.side, k = A.heavy ? 1.2 : 1, w = T[0] * sg * k, h = T[1] * sg * k, c = 0.45, q = A.t / A.peak;
  if (q < 1) return q < c ? A.twist + (w - A.twist) * (1 - (1 - q / c) ** 2) : w + (h - w) * ((q - c) / (1 - c)) ** 1.4;
  return h * (1 - ease((A.t - A.peak) / (1 - A.peak)));
}

/** Bandaging somebody: how many times the roll goes over, how far to each side (m), and how high over the wound. */
const rollMesh = (scene) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.066, 12), new THREE.MeshLambertMaterial({ color: 0xc4b592 })); m.name = 'bandage'; scene.add(m); return m; };
/** Seconds of the kneeling clip between which it is down on its knee. */
const KNEELS = [0.95, 3.95];
const TEND = { turns: 4.5, wide: 0.13, high: 0.075 };
/** How far each bone of the back is brought up out of the kneel, in radians, for the lock of a door (D-158); the head comes down to it a little. */
const UPRIGHT = [['spine_01', 0.34], ['spine_02', 0.3], ['spine_03', 0.24], ['neck_01', -0.16], ['Head', -0.3]], _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion();
/** How high the belt is on a body of size 1, metres from the ground, as it is modelled. */
export const WAIST = 1.0;
/** In a tub (D-160): how your legs lie, each from the hip and from the knee: forward, up and out to the side; and your feet. */
const TUBBED = { thigh: [0.7, 0.7, 0.1], calf: [0.66, -0.75, -0.02], foot: [0.55, 0.8, 0.05] };
export class PlayerBody {
  constructor(scene) {
    this.scene = scene; this.person = null; this.fists = false; this.always = false;
    this.guard = false; this.charge = 0; this.twist = 0; this.freeze = 0;      // melee (D-075): guard up, a heavy blow drawn back, the shoulders' turn, a held beat on impact
    this.act = null;                 // a short action in progress: { kind, t, dur, at? }
    this.speed = 0; this.last = new THREE.Vector3(); this.phase = 0; this.lean = 0; this.back = BACK.level; this.backing = 1;
    this.arm = { l: this.newArm(), r: this.newArm() };
    this.eyeAt = new THREE.Vector3();
  }
  newArm() { return { w: 0, p: new THREE.Vector3(), f: new THREE.Vector3(0, 0, -1), n: new THREE.Vector3(0, -1, 0), set: false }; }

  /** Make (or remake) the body from a look. */
  make(look) {
    // (Made again because you have put something on: the blood on your hands is on them yet, unless there are gloves on them now, or were; and what is on your sleeves, if they are the same ones. D-148.)
    const was = this.look, hands = !!was && was.gloves === look.gloves && was.set === look.set, same = hands && was.top === look.top && was.armor === look.armor, red = { l: takeMarks(this.arm.l.jointed?.mesh), r: takeMarks(this.arm.r.jointed?.mesh), body: takeMarks(this.person?.body) };
    this.dispose();
    const p = this.person = makePerson(look), obj = p.obj;
    obj.rotation.order = 'YXZ';
    obj.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    this.scene.add(obj);
    const B = this.bones = {};
    obj.traverse((o) => { if (o.isBone) B[o.name] = o; });
    this.scale = p.scale;
    const fit = handsInfo()?.outfits?.[look.outfit] || null;
    if (fit) { obj.updateMatrixWorld(true); this.ownShape = withoutHands(p.body, ['l', 'r'], false, fit); p.body.geometry = this.ownShape; }
    // The head, and anything worn on it (a cap, glasses): drawn for a camera outside the body (tests, later a mirror);
    // for your own eyes a material that draws nothing but still casts its shadow.
    this.headParts = [];
    B.Head.traverse((o) => {
      if (!o.isMesh) return;
      const ghost = o.material.clone(); ghost.colorWrite = false; ghost.depthWrite = false;
      this.headParts.push({ mesh: o, shown: o.material, ghost });
    });
    const info = headInfo(p.head);
    this.eyeUp = (info?.marks.eye ?? 0.14) * this.scale;
    obj.updateMatrixWorld(true);
    this.headRest = B.Head.getWorldPosition(new THREE.Vector3()).sub(obj.position);      // root to neck, standing at rest
    this.eyeHeight = this.headRest.y + this.eyeUp;
    // Clips: one action each, all running; weights choose between them.
    this.mixer = new THREE.AnimationMixer(obj);
    const walk = p.set === 'f' && clips.Walk_F_Loop ? clips.Walk_F_Loop : clips.Walk_Loop;
    this.actions = {};
    for (const [k, clip] of Object.entries({ idle: clips.Idle_Loop, walk, jog: clips.Jog_Fwd_Loop, sprint: clips.Sprint_Loop, sit: clips.Sitting_Idle_Loop, crouch: clips.Crouch_Idle_Loop, creep: clips.Crouch_Fwd_Loop, kneel: clips.Fixing_Kneeling })) {
      if (!clip) continue;
      const a = this.mixer.clipAction(clip); a.play(); a.setEffectiveWeight(k === 'idle' ? 1 : 0); this.actions[k] = a;
    }
    this.weights = { idle: 1, walk: 0, jog: 0, sprint: 0, sit: 0, crouch: 0, creep: 0, kneel: 0 };
    // Each arm's bones, lengths and the hand's own directions at rest (bones rest with the world's axes).
    for (const [s, sg] of [['l', 1], ['r', -1]]) {
      const A = this.arm[s];
      A.clav = B['clavicle_' + s]; A.upper = B['upperarm_' + s]; A.lower = B['lowerarm_' + s]; A.hand = B['hand_' + s];
      A.c1 = A.lower.position.clone().normalize(); A.c2 = A.hand.position.clone().normalize();
      // Lengths as they are in the world (a build makes arms a little longer or shorter).
      const wu = A.upper.getWorldPosition(new THREE.Vector3()), wl = A.lower.getWorldPosition(new THREE.Vector3()), wh = A.hand.getWorldPosition(new THREE.Vector3());
      A.l1 = wl.distanceTo(wu); A.l2 = wh.distanceTo(wl);
      // The jointed hand (src/hands.js, D-067) in place of the outfit's drawn one: set on the wrist the way
      // tools/hand_fit.py measured for this outfit (fingers along the forearm, palm to the thigh), in the face's
      // skin colour or the outfit's glove colour.
      let fingers = A.c2, palm = new THREE.Vector3(-sg, 0, 0);
      if (fit) {
        fingers = new THREE.Vector3(...fit[s].y); palm = new THREE.Vector3(...fit[s].z);
        const h = A.jointed = makeHand(s, { mode: GLOVED[look.gloves] || fit.mode, sheet: gloveSheet(look.gloves), skin: p.skinColour, glove: new THREE.Color().setRGB(...(fit.glove[look.colour] || fit.glove[0]), THREE.SRGBColorSpace) });
        h.root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(fingers, palm), fingers, palm));
        h.root.scale.setScalar(fit.scale);
        // Its wrist end stays with the forearm: the anchor sits on the forearm bone where the wrist is at rest.
        h.anchor.position.copy(A.hand.position); h.anchor.quaternion.copy(h.root.quaternion); h.anchor.scale.setScalar(fit.scale * A.hand.scale.x);
        A.hand.add(h.root); A.lower.add(h.anchor); obj.add(h.mesh);
        const ink = look.base ? handMark(look, s) : null; if (ink) ink.load().then((t) => { if (A.jointed === h) h.mark(t, ink.width, ink.height); else t.dispose(); }).catch((e) => console.error('hand mark', e));
        A.pose = mixPose(HAND_POSES.relaxed, HAND_POSES.relaxed, 0);
        obj.updateMatrixWorld(true); A.size = h.root.getWorldScale(new THREE.Vector3()).x;       // the hand's size in the world
      }
      // What turns the hand bone so the fingers point one way and the palm faces another (solveArm).
      palm.addScaledVector(fingers, -palm.dot(fingers)).normalize();
      A.restInv = new THREE.Matrix4().makeBasis(fingers, palm, new THREE.Vector3().crossVectors(fingers, palm)).invert();
      A.side = -sg;                  // +1: on the camera's right (the body's right arm)
      A.rest = A.upper.position.clone();
      A.w = 0; A.set = false;
    }
    this.look = look; if (hands) for (const s of ['l', 'r']) bloodied(this.arm[s].jointed?.mesh, red[s]); if (same && red.body) { bloodied(p.body, red.body); p.body.userData.marks.u.bS.value = this.scale; } if (this.dirt) this.soil(this.dirt);
  }
  /** What you have got on you, as src/clean.js sees it: on what you have on, over and under your belt, and on your hands. (Your head is not drawn for your own eyes.) D-160. */
  soil(seen) { this.dirt = seen; const p = this.person; if (!p) return; soil(p.body, seen.top, seen.bottom, { waist: WAIST * this.scale, scale: this.scale }); for (const s of ['l', 'r']) { const m = this.arm[s].jointed?.mesh; if (m) soil(m, seen.hands); } }
  dispose() {
    if (this.gunObj) { this.scene.remove(this.gunObj); this.gunObj = null; this.gunKind = null; for (const c of this.empties?.list || []) c.obj.removeFromParent(); for (const m of Object.values(this.handRounds || {})) m.removeFromParent(); this.empties = this.handRounds = null; }
    for (const m of Object.values(this.barObjs || {})) this.scene.remove(m); this.barObjs = null; this.barObj = null;
    const p = this.person; if (!p) return;
    this.mixer?.stopAllAction();
    p.obj.removeFromParent();
    p.obj.traverse((o) => { if (o.userData.own) o.geometry.dispose(); if (o.material?.userData?.own) o.material.dispose(); });
    p.body?.skeleton.dispose(); for (const h of this.headParts || []) { h.ghost.dispose(); if (h.shown.userData.own) h.shown.dispose(); }
    for (const s of ['l', 'r']) { this.arm[s].jointed?.dispose(); this.arm[s].jointed = null; }
    this.ownShape?.dispose(); this.ownShape = null;
    this.person = null;
  }

  /** Start a short action of the arms: 'reach' (at: a point in the world), 'throw', 'shove', 'door', and
   *  'punch' (side: 1 the right fist, -1 the left; at: the point on the other's body the fist goes to, or null for
   *  straight out; heavy: the big one; windup: seconds until it lands, which is when the fist is furthest out). */
  play(kind, at = null, side = 1, { heavy = false, windup = 0.18, swing = null, bar = false } = {}) {
    let dur = { reach: 0.42, lamp: 1.15, throw: 0.4, shove: 0.42, door: 0.5, punch: 0.4, parry: 0.42, turned: 0.6 }[kind]; if (!dur) return;
    if (kind === 'punch') dur = windup + (bar ? (heavy ? 0.66 : 0.54) : heavy ? 0.54 : 0.44);
    // (A throw: the wind of it, when the hand is on the thing, then the follow-through. swing: how it is thrown.)
    if (kind === 'throw') dur = windup + 0.34;
    // (swing: where an aimed blow goes: 'left' or 'right' comes round in a hook, 'body' comes up from below.)
    // (bar: it is the pry bar that is swung. drawn: how far back a heavy one was held as it was let go.)
    this.act = { kind, t: 0, dur, start: null, twist: this.twist, side: bar && swing === 'left' ? -1 : side, heavy, swing, bar, drawn: this.charge || 0, landed: false, peak: windup / dur, at: at ? new THREE.Vector3(at.x, at.y, at.z) : null };
    if (kind === 'punch' || kind === 'turned') { if (bar && this.barHad) this.act.start = this.barWas; this.charge = 0; }
  }
  /** A shot: the muzzle is thrown up and flashes. reloadFor: how long a reload takes, so the hands can follow it. */
  shot() { this.gunKick = 1; this.flashT = 0.06; if (this.gunShape) gunTurn(this.gunShape); this.spent = Math.min(gunInfo.chambers, (this.spent || 0) + 1); }
  /** Loading has begun: the empty cases are tipped out, and `rounds` rounds will go in one by one (how many the hand goes to the gun for). */
  loading(rounds, seconds) { this.reloadFor = seconds; this.loadN = Math.max(1, rounds); this.tipOut = this.spent || 0; this.spent = 0; this.fed = 0; this.tipT = 0; this.loadNo = (this.loadNo || 0) + 1; }
  /**
   * The revolver's cylinder (D-090; Matt, Dec 18: "make it so the cylinder rolls as you fire", and "so it looks like
   * bullets are going into the revolver cylinders as it's being loaded"). It turns a chamber with each shot (gunTurn
   * in shot()). Loading: it swings out to the left, the empty cases drop out of it, and each time the left hand comes
   * back to the gun it has a round in its fingers, which goes into the next chamber as the cylinder turns to take it;
   * then it swings shut. The backs of the rounds show in the chambers that have one. u: how far through the loading.
   */
  cylinderTick(player, dt, left) {
    const G = player.gun, L = GUN_VIEW.load, u = G.reloading > 0 ? Math.min(1, 1 - G.reloading / (this.reloadFor || 2.2)) : 0, n = this.loadN || 1;
    const open = G.reloading > 0 ? smooth(L.open[0], L.open[1], u) * (1 - smooth(L.open[2], L.open[3], u)) : 0;
    gunTick(this.gunShape, dt, open);
    this.gunObj.updateMatrixWorld(true);
    // The empty cases: all out together as the cylinder comes open, falling away.
    if (this.tipOut && open > 0.6) {
      for (let i = 0; i < this.tipOut; i++) { const c = this.cases[i]; chamberAt(this.gunShape, i, c.obj.position); c.obj.quaternion.setFromRotationMatrix(this.gunObj.matrixWorld); c.v.set((Math.random() - 0.5) * 0.5, -0.3 - Math.random() * 0.5, (Math.random() - 0.5) * 0.5).addScaledVector(_a.set(0, 0, 1).transformDirection(this.gunObj.matrixWorld), 0.9); c.t = 0.6; c.obj.visible = true; }
      this.tipOut = 0;
    }
    for (const c of this.cases) if (c.t > 0) { c.t -= dt; c.v.y -= 9.8 * dt; c.obj.position.addScaledVector(c.v, dt); c.obj.rotateX(dt * 9); if (c.t <= 0) c.obj.visible = false; }
    // The rounds going in: one for each time the hand comes back (the same count the hand's own movement uses).
    let shown = Math.min(gunInfo.chambers, G.loaded + (this.spent || 0)), carried = false;
    if (G.reloading > 0) {
      const ph = Math.max(0, Math.min(1, (u - L.feed[0]) / (L.feed[1] - L.feed[0]))) * n, done = Math.min(n, Math.floor(ph + 1e-4)), part = ph - Math.floor(ph);
      while ((this.fed || 0) < done) { this.fed = (this.fed || 0) + 1; gunTurn(this.gunShape); }          // (the cylinder turns on to the next empty chamber)
      shown = Math.min(gunInfo.chambers, G.loaded + done);
      if (left?.p && done < n && part > 0.5 && open > 0.5) {
        // In the fingers on the way back, and into the chamber over the last of the way.
        const k = smooth(0.78, 1, part), to = chamberAt(this.gunShape, G.loaded + done, _b), tips = _a.copy(left.p).addScaledVector(left.f, 0.085).addScaledVector(left.n, 0.02);
        this.roundObj.position.copy(tips).lerp(to, k); this.roundObj.quaternion.setFromRotationMatrix(this.gunObj.matrixWorld); carried = true;
      }
    }
    this.roundObj.visible = carried;
    gunRounds(this.gunShape, shown);
  }
  /** Where the muzzle is in the world right now (for the line of a shot), or null with no gun out. */
  muzzle(out) { if (!this.gunObj?.visible) return null; return out.copy(placesOn(this.gunKind || 'revolver').muzzle).applyMatrix4(this.gunObj.matrix); }
  /** The blow landed on something: the arm holds there for a beat (it reads as weight, not air). (Right on it: held a frame short, a fast one stopped beside their face. D-136.) */
  /** Blood on you: on what you hit them with, on your knuckles, and now and then on your sleeve (D-137). It washes off in the sea. */
  stain(res, side = 1) {
    const r = Math.random, A = this.arm[side > 0 ? 'r' : 'l'], hand = A.jointed?.mesh, V = (x, y, z) => new THREE.Vector3(x, y, z), B = this.barObj, big = res.heavy ? 1.3 : 1;
    if (res.weapon) {
      if (B?.isMesh) { const W = armOf(B.name), up = Math.max(0.05, W.reach - 0.02 + (r() - 0.5) * (W.tip - W.reach) * 1.2); if (B.name === 'machete') markThing(B, V(0, 0.24 + r() * 0.3, 0.005 + r() * 0.03), { r: (0.022 + r() * 0.022) * big, run: 0.05 + r() * 0.06 }); else if (B.name === 'gutting_knife' || B.name === 'sickle') markThing(B, V(0, up, W.ahead + (r() - 0.4) * 0.02), { r: (0.014 + r() * 0.014) * big, run: 0.03 + r() * 0.04 }); else markThing(B, V(0, up, W.ahead * (0.4 + r())), { r: (0.018 + r() * 0.014) * big, run: 0.03 + r() * 0.05 }); }
      if (hand && r() < (res.blade ? 0.45 : 0.25) * big) markThing(hand, V((r() - 0.5) * 0.05, 0.03 + r() * 0.06, -0.014), { r: 0.006 + r() * 0.01 });
    } else if (hand) markThing(hand, V((r() - 0.5) * 0.06, 0.068 + r() * 0.03, -0.016), { r: 0.009 + r() * 0.01 });
    if (this.person?.body && r() < (res.finish || res.maimed ? 0.8 : res.blade ? 0.35 : res.weapon ? 0.2 : 0.06)) {
      const w = this.bones[side > 0 ? 'lowerarm_r' : 'lowerarm_l'], h = this.bones[side > 0 ? 'hand_r' : 'hand_l']; if (!w || !h) return; const p = w.getWorldPosition(V(0, 0, 0)).lerp(h.getWorldPosition(V(0, 0, 0)), 0.45 + r() * 0.4).add(V((r() - 0.5) * 0.05, 0.045, (r() - 0.5) * 0.05)), b = bindOf(this.person.body, p);
      markThing(this.person.body, b.at.multiplyScalar(b.S), { r: 0.012 + r() * 0.022, run: 0 }); this.person.body.userData.marks.u.bS.value = b.S;
    }
  }
  /** What is in your right hand to fight with, as it is drawn: one shape for each kind, and somebody's arm or leg by its far end. */
  showArm(player) {
    const kind = player.wields || this.barObj?.name || 'pry_bar', L = (this.barObjs ??= {}); if (this.barObj) this.barObj.visible = false;
    if (kind === 'limb' || this.clubOn) {
      const G = (this.clubObj ??= (() => { const g = new THREE.Group(); g.name = 'limb'; g.matrixAutoUpdate = false; this.scene.add(g); return g; })()), C = player.club;
      if (this.clubOn !== (C?.mesh || null)) { G.clear(); this.clubOn = C?.mesh || null; if (C) { C.mesh.position.set(-C.at[0], C.at[1], C.at[2]); C.mesh.quaternion.set(1, 0, 0, 0); C.mesh.scale.setScalar(1); C.mesh.visible = true; C.mesh.traverse((o) => { o.frustumCulled = false; }); G.add(C.mesh); } }
      G.visible = false; if (C) return (this.barObj = G);
    }
    return (this.barObj = L[kind] ??= (() => { const m = weaponMesh(kind); m.matrixAutoUpdate = false; m.frustumCulled = false; this.scene.add(m); return m; })());
  }
  impact(heavy = false) { const A = this.act; if (A?.kind === 'punch') { A.landed = true; A.t = Math.max(A.t, A.peak + 1e-4); this.freeze = (heavy ? 0.15 : 0.095) + (A.bar ? 0.035 : 0); } }

  /**
   * One frame, after the player has moved. view: 'own' (the camera is the body's eyes) or 'outside' (tests).
   * Returns nothing; sets this.eyeAt (where the eyes are, for the camera while sitting).
   */
  update(dt, player, camera, { view = 'own', shadows = false, visible = true } = {}) {
    const p = this.person; if (!p) return;
    const obj = p.obj;
    obj.visible = visible && !!player.area;
    if (!obj.visible) return;
    const own = view === 'own';
    for (const h of this.headParts) { h.mesh.visible = !own || shadows; h.mesh.material = own ? h.ghost : h.shown; }

    // ---- how fast, and which clips ----
    // (On a ladder the body faces the ladder, whichever way you look: D-110.)
    // (Dragging a body, it faces what you have hold of, and turns as far as a waist does after your eyes: D-120.)
    const hy = player.towYaw, off = hy == null ? 0 : Math.atan2(Math.sin(player.yaw - hy), Math.cos(player.yaw - hy));
    const yaw = player.ladder?.bodyYaw ?? (hy == null ? player.yaw : hy + Math.max(-0.7, Math.min(0.7, off * 0.4))), pitch = player.pitch;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const mx = player.pos.x - this.last.x, mz = player.pos.z - this.last.z, moved = Math.hypot(mx, mz);
    const v = dt > 0 && moved < 2 ? moved / dt : 0;                 // (a jump of metres is a door or a load, not a sprint)
    // Backing up, the legs step backwards (the walk played the other way) instead of walking forwards on the spot.
    if (moved > 1e-4) this.backing += ((mx * fx + mz * fz < -0.6 * moved ? -1 : 1) - this.backing) * Math.min(1, dt * 8);
    const way = this.backing < 0 ? -1 : 1;
    this.last.copy(player.pos);
    this.speed += (v - this.speed) * Math.min(1, dt * 10);
    const sp = this.speed, W = this.weights, sit = !!player.sitting, swim = !!player.swimming, onLadder = player.ladder || null, climb = !!player.vaulting || !!onLadder;
    const want = { idle: 0, walk: 0, jog: 0, sprint: 0, sit: 0, crouch: 0, creep: 0, kneel: 0 };
    if (sit) want.sit = 1;
    else if (player.washing?.kind === 'clothes') want.kneel = 1;      // down by the tub, to wash your clothes (D-160)
    else if (player.washing && !player.washing.off) { want.crouch = player.washing.kind === 'pump' ? 0.3 : 0.16; want.idle = 1 - want.crouch; }      // bent over a trough or a basin
    else if (player.atLock && player.atLock.phase !== 'out') want.kneel = 1;      // down on a knee to a lock (D-158)
    else if (player.opening?.open) want.kneel = 1;      // down to a chest, on a knee, to get your fingers under its lid (D-156)
    else if (player.sick && !player.sick.off) { want.crouch = 0.55; want.idle = 0.45; }      // bent over with your hands on your knees (D-159)
    else if (player.binding?.leg) want.kneel = 1;                 // down on a knee, to get at your own leg (D-161)
    else if (player.tripping) { want.crouch = 0.42; want.idle = 0.58; }      // (Nola's Trick: D-161)
    else if (player.stoop) want.kneel = 1;                        // on a knee over somebody lying there (D-136)
    else if (player.crouched && !swim && !climb) { const wk = smooth(0.1, 0.4, sp); want.creep = wk; want.crouch = 1 - wk; }      // sneaking (D-080), or down over someone on the ground (D-091)
    else if (player.dragging && !player.tow?.sea) { const wk = smooth(0.1, 0.4, sp); want.walk = 0.5 * wk; want.idle = 0.5 * (1 - wk); want.creep = 0.5 * wk; want.crouch = 0.5 * (1 - wk); }      // bent to the weight of a body (D-120)
    else if (swim) { want.walk = 1; }                                // legs paddle under the water
    else if (climb) { want.walk = onLadder && Math.abs(onLadder.going) > 0.05 ? 1 : 0; want.idle = 1 - want.walk; }      // the legs step from rung to rung, and are still when you hang
    else if (sp < 0.15) want.idle = 1;
    else {
      const jog = smooth(1.7, 2.6, sp), spr = smooth(4.0, 5.0, sp), wk = smooth(0.15, 0.5, sp);
      want.idle = 1 - wk; want.sprint = spr; want.jog = jog * (1 - spr); want.walk = wk * (1 - jog);
    }
    const k = Math.min(1, dt * (sit ? 6 : 9));
    for (const n of Object.keys(W)) { W[n] += (want[n] - W[n]) * k; this.actions[n]?.setEffectiveWeight(W[n]); }
    const rate = swim ? (player.stroking ? 1.1 : 0.55) : onLadder ? 1.3 * onLadder.going / CLIMB.speed : climb ? 1.2 : 1;
    // (Each gait is played at the rate that keeps the foot on the ground where it is, for a body this size.)
    const big = this.scale || 1;
    this.actions.walk?.setEffectiveTimeScale(swim || climb ? rate : way * Math.max(0.5, Math.min(1.9, sp / (NAT.walk * big))));
    this.actions.jog?.setEffectiveTimeScale(way * Math.max(0.6, Math.min(1.5, sp / (NAT.jog * big))));
    this.actions.sprint?.setEffectiveTimeScale(Math.max(0.7, Math.min(1.4, sp / (NAT.sprint * big))));
    this.actions.creep?.setEffectiveTimeScale(way * Math.max(0.5, Math.min(2.2, sp / (NAT.creep * big))));
    // (What was done to the back by hand last frame is undone first: a clip only sets a bone when its own turn of it has changed.)
    if (this.raised) { for (const [b, q] of this.raised) b.quaternion.copy(q); this.raised = null; }
    // (The clip goes down on a knee, works there and gets up again; you are down for as long as you are: only the middle of it is played. D-161.)
    { const K = this.actions.kneel; if (K && (K.time < KNEELS[0] || K.time > KNEELS[1])) K.time = KNEELS[0] + (K.time > KNEELS[1] && K.time < KNEELS[1] + 0.3 ? K.time - KNEELS[1] : 0); }
    this.mixer.update(dt);
    this.phase += dt * (2.2 + Math.min(sp, 6) * 1.5);

    // ---- where the body stands ----
    const s = this.scale, feetY = player.pos.y - PLAYER.halfHeight - PLAYER.radius;
    // Looking down, the body stands back so the camera is in front of the chest; swimming forward it lies out behind.
    const handsBusy = player.held || player.dragging || this.act || this.fists || this.always || this.guard || swim || climb || player.armed || player.fixing || player.filling || player.eating || player.picking || player.atLock || player.takedown || player.washing || player.binding || player.tripping;
    // (Swimming, the camera is at the brow: the shoulders are as near as they can be, so the reaching hands show.)
    // (Dragging a body and looking away from it, you look down over your own shoulder or back: the camera is out past the
    // open collar that way too, not over it, looking into the coat. D-122.)
    const away = player.dragging ? smooth(0.5, 1.3, Math.abs(off)) : 0;
    const wantBack = !own || swim ? 0 : player.binding?.leg ? BACK.knee : BACK.level + ((player.dragging ? BACK.drag[0] + (BACK.drag[1] - BACK.drag[0]) * away : handsBusy ? BACK.busy : BACK.down) - BACK.level) * smooth(-0.4 + 0.4 * away, -1.2 + 0.65 * away, pitch);
    this.back += (wantBack - this.back) * Math.min(1, dt * 10);
    const wantLean = swim ? (player.stroking ? 0.8 : 0.25) : 0;
    this.lean += (wantLean - this.lean) * Math.min(1, dt * 4);
    if (sit) {
      const sp0 = player.sitting.spot, f = player.sitting.forward, up = player.sitting.up;
      obj.rotation.set(0, sp0.yaw, 0);
      obj.position.set(sp0.seat.x + Math.sin(sp0.yaw) * f, sp0.seat.y + up, sp0.seat.z + Math.cos(sp0.yaw) * f);
      if (player.washing?.kind === 'bath') this.tubbed(sp0);
    } else {
      // Placed by the neck as it is this frame, so the clips' leaning and swaying (a walk leans the chest forward, a
      // sprint more) moves the hips and legs under you and never brings the collar up under the camera. Standing, the
      // feet are on the ground; swimming, the body lies out behind the shoulders.
      // The shoulders turn into a blow (the hip turn: the side that punches comes forward), and wind back for a heavy one.
      const A = this.act?.kind === 'punch' ? this.act : null, wantTwist = A ? turnOf(A) : this.charge ? -0.3 * this.charge : 0;
      this.twist += (wantTwist - this.twist) * (A ? 1 : Math.min(1, dt * 14));
      obj.rotation.set(this.lean, yaw + Math.PI + this.twist, (player.leaning || 0) * 0.22);      // (over to the side you lean to, from the feet: D-151)
      obj.position.set(player.pos.x, feetY, player.pos.z);
      obj.updateMatrixWorld(true);
      // (On a knee at the lock of a door your back is up straight, with the keyhole before your chest: the clip's kneel is bent down over something on the ground. D-158.)
      this.straight = (this.straight || 0) + ((player.atLock?.kind === 'door' && player.atLock.phase !== 'out' ? 1 : player.binding?.leg ? 1.45 : player.washing?.kind === 'clothes' ? 0.55 : 0) - (this.straight || 0)) * Math.min(1, dt * 7);
      // (Being sick, it is bent the other way, over your knees: D-159.)
      this.doubled = (this.doubled || 0) + ((player.sick && !player.sick.off ? 1 : player.washing && !sit && !player.washing.off && player.washing.kind !== 'clothes' ? (player.washing.kind === 'pump' ? 0.5 : 0.36) : 0) - (this.doubled || 0)) * Math.min(1, dt * 5);
      if (this.straight > 0.01 || this.doubled > 0.01) { this.raised = []; _c.set(rx, 0, rz); for (const [k, a] of UPRIGHT) { const b = this.bones[k], p = b?.parent; if (!p) continue; this.raised.push([b, b.quaternion.clone()]); p.getWorldQuaternion(_q1); _q2.setFromAxisAngle(_c, a * (this.straight * W.kneel - 1.02 * this.doubled)); b.quaternion.premultiply(_q1.clone().invert().multiply(_q2).multiply(_q1)); b.updateMatrixWorld(true); } }
      const n = this.bones.Head.getWorldPosition(_a);
      const lx = hy == null ? fx : -Math.sin(player.yaw), lz = hy == null ? fz : -Math.cos(player.yaw);      // (behind your eyes, the way you look)
      obj.position.x += player.pos.x - lx * this.back - n.x; obj.position.z += player.pos.z - lz * this.back - n.z;
      // (Your shoulders go in with your head, as you lean into a blow: D-136. Left behind it, the arm came out from behind your eyes and fell short.)
      if (own && player.kick.fwd) { obj.position.x += fx * player.kick.fwd; obj.position.z += fz * player.kick.fwd; }
      if (player.leaning) { const o = player.leaning * LEAN.out * 0.92; obj.position.x += rx * o; obj.position.z += rz * o; }
      if (this.lean > 0.01) obj.position.y += (feetY + this.headRest.y - n.y) * Math.min(1, this.lean * 4);
      // Crouched, the body is set so its own neck is under your eyes (the clip's crouch is not exactly as deep as
      // the view's): from your eyes you see your knees in front of you, not the inside of your chest.
      const low = player.takedown?.phase === 'hold' ? 1 : W.crouch + W.creep + W.kneel;
      if (own && low > 0.01) obj.position.y += (camera.position.y - this.eyeUp - n.y) * Math.min(1, low * (player.dragging ? 2 : 1));
    }
    obj.updateMatrixWorld(true);
    if (player.binding?.leg && player.binding.side > 0) this.otherKnee({ rx, rz, k: W.kneel });
    if (player.tripping && !sit) this.legOut(player.tripping, { fx, fz, rx, rz, feetY });
    // Where the eyes are (the camera's place while sitting): above the neck, a little forward.
    this.bones.Head.getWorldPosition(this.eyeAt);
    this.eyeAt.y += this.eyeUp;
    // (Seated, the eyes are ahead of the neck the way you are looking, and further as you bow your head to look down
    // at your knees: clear of your own collar.)
    if (sit) { const f = 0.09 + 0.2 * smooth(-0.3, -1.2, pitch); this.eyeAt.x += fx * f; this.eyeAt.z += fz * f; }

    // ---- the arms ----
    if (this.freeze > 0) this.freeze -= dt;
    else if (this.act) { if (!this.act.frozen) this.act.t += dt / this.act.dur; if (this.act.t >= 1) this.act = null; }
    // The gun's own easing: up to the eye as you aim, the kick of a shot dying away, the flash gone in a moment.
    this.aimed = (this.aimed || 0) + ((player.armed && player.gun.aiming ? 1 : 0) - (this.aimed || 0)) * Math.min(1, dt * 14);
    this.gunKick = Math.max(0, (this.gunKick || 0) - dt * 7); if (this.flashT > 0) this.flashT -= dt;
    if (this.gunOf !== player.gun.kind) { this.gunOf = player.gun.kind; this.gunHeld = 0; } this.gunHeld = player.armed ? (this.gunHeld || 0) + dt : 0;
    { // how fast the view is turning, for the gun's lag behind it
      const S = (this.sway ??= { x: 0, y: 0, yaw, pitch }), cl = (v) => Math.max(-SWAY.most, Math.min(SWAY.most, v));
      const ry = dt > 0 ? Math.atan2(Math.sin(yaw - S.yaw), Math.cos(yaw - S.yaw)) / dt : 0, rp = dt > 0 ? (pitch - S.pitch) / dt : 0; S.yaw = yaw; S.pitch = pitch;
      const k = Math.min(1, dt * SWAY.ease); S.x += (cl(ry * SWAY.turn) - S.x) * k; S.y += (cl(-rp * SWAY.turn) - S.y) * k;
    }
    if (!player.wields) this.barHad = false;
    const goals = this.armGoals(player, camera, { fx, fz, rx, rz, pitch, sit, swim, own, dt }); player.washAt = this.washAt || null;
    this.goals = goals;                                              // (kept for the checks: where each hand was asked to be)
    if (this.gunAt) {
      if (!this.gunObj) {
        this.gunObj = new THREE.Group(); this.gunShape = null; this.gunObj.matrixAutoUpdate = false; this.scene.add(this.gunObj);
        // The round the left hand brings to the gun as you load, and the empty cases tipped out before it (D-090).
        this.roundObj = roundMesh(); this.roundObj.visible = false; this.scene.add(this.roundObj);
        this.cases = Array.from({ length: gunInfo.chambers }, () => { const c = roundMesh(); c.children[1] && (c.children[1].visible = false); c.visible = false; this.scene.add(c); return { obj: c, v: new THREE.Vector3(), t: 0 }; });
        // The flash: a small bright disc at the muzzle with a fainter, wider one round it, seen for a twentieth of a second.
        // (Soft-edged since D-142: as big as a shotgun's, the plain discs it was made of were plain discs.)
        const [star, tongue] = flashPaint();
        this.flash = new THREE.Group(); this.flash.add(new THREE.Mesh(new THREE.PlaneGeometry(0.15, 0.15), fm(star)));
        for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.06, 0.15).rotateX(-Math.PI / 2).rotateZ(r), fm(tongue)); m.position.z = -0.07; this.flash.add(m); }
        this.gunObj.add(this.flash);
      }
      // (Another of them out than the last time: its own shape, and the flash at the end of its own barrel. D-142.)
      if (this.gunKind !== player.gun.kind) { this.gunKind = player.gun.kind; this.gunShape?.removeFromParent(); this.gunShape = shapeFor(this, this.gunKind); this.gunObj.add(this.gunShape); gunStow(this); this.spent = 0; this.roundObj.visible = false; for (const c of this.cases) c.obj.visible = false; this.flash.position.copy(placesOn(this.gunKind).muzzle).add(new THREE.Vector3(0, 0, -0.02)); }
    } else if (this.gunObj) { if (this.gunObj.visible) gunStow(this); this.gunObj.visible = false; this.roundObj.visible = false; for (const c of this.cases) c.obj.visible = false; }
    for (const side of ['l', 'r']) {
      const A = this.arm[side], g = goals[side];
      this.solveArm(A, g, dt, { fx, fz, rx, rz });
      // The fingers: closed round what the hand holds, a fist, flat to push, or hanging half open.
      if (A.jointed) {
        const want = g && g.w !== 0 && g.hand ? (typeof g.hand === 'string' ? HAND_POSES[g.hand] : g.hand) : HAND_POSES.relaxed;
        mixPose(A.pose, want, Math.min(1, dt * 14), A.pose); A.jointed.pose(A.pose);
      }
    }
    // The pry bar, in the hand that holds it, wherever the arm really got it to (as the gun is, below).
    if (this.barAt) {
      const g = this.barAt, wrist = goals.r?.p; this.showArm(player);
      if (wrist) g.p.add(this.arm.r.hand.getWorldPosition(_a).sub(wrist));
      this.barObj.matrix.copy(_gm.makeBasis(g.n, g.d, g.out).setPosition(g.p)); this.barObj.matrixWorldNeedsUpdate = true; this.barObj.visible = true;
    } else if (this.barObj) { this.barObj.visible = false; if (!player.club && this.clubOn) this.showArm(player); }
    this.fixShown(player, goals); this.fillShown(player, goals); this.eatShown(player, goals); this.lockShown(player, goals);
    // (The roll of bandage in your fingers.)
    if (player.mending && this.needleAt) { const N = (this.needle ??= toolMesh('needle')); if (N.parent !== this.scene) this.scene.add(N); N.visible = true; N.position.copy(this.needleAt.p); N.lookAt(this.needleAt.p.clone().add(this.needleAt.z)); } else if (this.needle) this.needle.visible = false;
    if (player.binding && this.rollAt) { const R = (this.rollObj ??= rollMesh(this.scene)), T = this.rollAt; R.visible = true; R.position.copy(T.p); R.quaternion.setFromUnitVectors(UP, T.along); R.rotateY(T.spin); R.scale.setScalar(1.15 - 0.5 * player.binding.u); this.ribbon(T); } else if (this.strip) this.strip.visible = false;
    if (player.binding) { /* (shown already) */ } else if (player.tending && this.rollAt) { const R = (this.rollObj ??= rollMesh(this.scene)); R.visible = true; R.position.copy(this.rollAt); R.rotation.set(0, Math.atan2(rx, rz), Math.PI / 2 + player.tending.u * 30); R.scale.setScalar(1.15 - 0.45 * player.tending.u); } else if (this.rollObj?.visible) this.rollObj.visible = false;
    // The gun is drawn in the hand that holds it: where the wrist really is once the arm has been solved, not where
    // it was asked to be. (Matt, Dec 17: at the hip "the handgun will look like it's floating every once in a while
    // when walking". The hand trailed its goal as you moved, and fell short of it looking up; the gun did neither.)
    if (this.gunAt) {
      const g = this.gunAt, wrist = goals.r?.p;
      if (wrist && g.byHand !== false) g.p.add(this.arm.r.hand.getWorldPosition(_a).sub(wrist));      // (byHand: that hand is off it, working the bolt: the left has it)
      _gm.makeBasis(g.R, g.U, _a.copy(g.F).negate()).setPosition(g.p);
      this.gunObj.matrix.copy(_gm); this.gunObj.matrixWorldNeedsUpdate = true; this.gunObj.visible = true;
      const big = holdOf(this.gunKind).flash; if (this.flashT > 0 && big > 0 && !this.flash.visible) this.flash.rotation.z = Math.random() * 6.28; this.flash.visible = this.flashT > 0 && big > 0; if (this.flash.visible) this.flash.scale.setScalar((0.8 + Math.random() * 0.5) * big);
      if (this.gunKind === 'revolver') this.cylinderTick(player, dt, goals.l); else gunWorks(this, player, dt, goals);
    }
  }

  /** What each arm should be doing this frame: null (hang with the clip) or { p, f, n, pole? } in the world. */
  /** Shoulder to wrist, in metres, as this body is built (0.47 for the tallest man, 0.42 for a small woman). */
  get armLength() { const A = this.arm?.r; return A?.l1 ? A.l1 + A.l2 : null; }

  armGoals(player, camera, { fx, fz, rx, rz, pitch, sit, swim, dt = 0 }) {
    const out = { l: null, r: null }; this.barAt = null; this.washAt = null;
    if (sit && player.washing?.kind !== 'bath') return out;
    const cam = sit ? this.eyeAt : camera.position, act = this.act;      // (sitting, your eyes are where your body has them; the camera comes to them after this)
    // The view's own directions, following the pitch by `follow` (1: glued to the view; 0: level with the ground).
    const frame = (follow) => {
      const pp = pitch * follow, c = Math.cos(pp), sn = Math.sin(pp);
      return { F: new THREE.Vector3(fx * c, sn, fz * c), U: new THREE.Vector3(-fx * sn, c, -fz * sn), R: new THREE.Vector3(rx, 0, rz) };
    };
    const at = (V, x, y, z) => new THREE.Vector3().copy(cam).addScaledVector(V.R, x).addScaledVector(V.U, y).addScaledVector(V.F, z);
    const dirn = (V, x, y, z) => new THREE.Vector3().addScaledVector(V.R, x).addScaledVector(V.U, y).addScaledVector(V.F, z).normalize();
    const both = (fn) => { out.l = fn(-1); out.r = fn(1); };
    // A goal that puts the middle of the palm on a point (c), fingers along f, palm facing n: the wrist is back along
    // the fingers and off the palm's surface by the hand's own measurements (tools/make_hand.py), at its size.
    // (along: how far up the hand from the wrist the point is; a thing the hand is round sits nearer the fingers.)
    const palmOn = (sg, c, f, n, hand, w, along = 0.075) => {
      const k = this.arm[sg < 0 ? 'l' : 'r'].size || this.scale;
      n = n.clone().addScaledVector(f, -n.dot(f)).normalize();
      return { p: c.clone().addScaledVector(f, -along * k).addScaledVector(n, -0.016 * k), f, n, hand, w };
    };

    const lad = player.ladder;
    if (lad) {
      // On a ladder (D-110; Matt, Dec 19: "The hands never touch the ladder"): each hand is on a rung of the ladder
      // itself and stays on it as you rise past, then lets go and takes the next but one above (the other hand has
      // the one between). Above the top rung the hands are on the rails; going over the top they are flat on what
      // you climb onto. Going down is the same the other way.
      const L = lad.L, I = lad.I, Fw = new THREE.Vector3(-I.nx, 0, -I.nz), Rt = new THREE.Vector3(Math.cos(I.face), 0, -Math.sin(I.face)), Up = new THREE.Vector3(0, 1, 0);
      const V = { F: Fw, U: Up, R: Rt }, wallX = L.x + I.nx * CLIMB.out, wallZ = L.z + I.nz * CLIMB.out;
      const H = (this.climbHands ||= { l: {}, r: {} });
      if (H.on !== lad) { H.on = lad; H.l = {}; H.r = {}; }
      if (lad.mode === 'over') {
        both((sg) => palmOn(sg, new THREE.Vector3(L.x - I.nx * 0.14 + Rt.x * sg * 0.37, L.top + 0.012, L.z - I.nz * 0.14 + Rt.z * sg * 0.37), dirn(V, -sg * 0.2, 0, 1), dirn(V, 0, -1, 0), 'press', lad.t < 0.66 ? 1 : 0));
        return out;
      }
      if (lad.mode === 'down' && lad.t < 0.42) return out;            // (turning round: the arms are your own until you step back)
      both((sg) => {
        const side = sg < 0 ? 'l' : 'r', h = H[side], A = this.arm[side], S = A.upper.getWorldPosition(_a), Sy = S.y, par = sg > 0 ? 0 : 1;
        // The rung of this hand's own (every other one) that is in reach of its shoulder: no higher over it than this
        // arm is long enough for (a small woman's is 5 cm shorter than a tall man's), so a held hand is on its rung.
        const yOf = (k) => L.top - CLIMB.first - k * CLIMB.rung;
        const far = (A.l1 + A.l2) * 0.985 + SHRUG * 0.5, ahead = (wallX - S.x) * Fw.x + (wallZ - S.z) * Fw.z - 0.08, across = (wallX + Rt.x * sg * 0.17 - S.x) * Rt.x + (wallZ + Rt.z * sg * 0.17 - S.z) * Rt.z;
        const high = Math.max(0.3, Math.min(CLIMB_HANDS.high, Math.sqrt(Math.max(0, far * far - ahead * ahead - across * across)) - 0.03)), low = 2 * CLIMB.rung - high;
        // (One hand at a time: a hand stays on its rung while the other is on its way to the next, unless the rung is
        // by then well out of its reach.)
        const other = H[sg < 0 ? 'r' : 'l'], waits = h.k != null && other.t != null && other.t < 1 && yOf(h.k) >= Sy - low - 0.15 && yOf(h.k) < Sy + high + 0.15;
        if (h.k == null || (!waits && (yOf(h.k) < Sy - low - 0.02 || yOf(h.k) >= Sy + high + 0.02))) {
          let k = Math.ceil((L.top - CLIMB.first - (Sy + high)) / CLIMB.rung - 1e-6);
          if (((k % 2) + 2) % 2 !== par) k++;
          k = Math.min(k, I.rungs - 1 - ((I.rungs - 1 - par) % 2 + 2) % 2);
          const rail = k < 0, y = rail ? Math.min(yOf(k), L.top + 0.38) : yOf(k) + 0.02;
          const to = new THREE.Vector3(wallX + Rt.x * sg * (rail ? CLIMB.rail + 0.028 : 0.17), y, wallZ + Rt.z * sg * (rail ? CLIMB.rail + 0.028 : 0.17));
          h.from = h.to ? h.to.clone() : this.arm[side].set ? this.arm[side].p.clone() : to.clone(); h.to = to; h.k = k; h.rail = rail; h.t = h.from.distanceTo(to) < 0.02 ? 1 : 0;
        }
        h.t = Math.min(1, (h.t ?? 1) + dt / CLIMB_HANDS.move);
        const u = ease(h.t), c = h.from.clone().lerp(h.to, u);
        c.addScaledVector(Fw, -CLIMB_HANDS.lift * Math.sin(u * Math.PI));               // off the ladder and round to the next hold
        const g = h.rail ? palmOn(sg, c, dirn(V, 0, 0.3, 1), dirn(V, -sg, 0, 0.15), h.t < 0.8 ? 'cup' : 'hook', 1, gripAlong(0.02))
          : palmOn(sg, c, dirn(V, 0, 0.3, 1), dirn(V, 0, -1, 0.25), h.t < 0.8 ? 'cup' : 'hook', 1, gripAlong(0.014));
        g.rung = h.rail ? null : h.k; g.held = h.t >= 1;
        return g;
      });
      return out;
    }
    const v = player.vaulting;
    if (v && v.haul) {
      // Out of the water (D-110): both hands flat on the edge itself, pressed on as you rise over them, let go as you come in.
      const V = { F: new THREE.Vector3(v.fx, 0, v.fz), U: new THREE.Vector3(0, 1, 0), R: new THREE.Vector3(-v.fz, 0, v.fx) };
      both((sg) => palmOn(sg, new THREE.Vector3(v.edge.x + v.fx * 0.03 + V.R.x * sg * 0.25, v.edge.y + 0.012, v.edge.z + v.fz * 0.03 + V.R.z * sg * 0.25), dirn(V, -sg * 0.25, 0, 1), dirn(V, 0, -1, 0), 'press', v.t < 0.7 ? 1 : 0));
      return out;
    }
    if (v) {
      // Over a wall: both hands come up flat in front of you, as on its top, and press down and away as you rise over
      // them. (With the body upright the wall's own top is out of the arms' reach; this is how it reads from the eyes.)
      const V = frame(0.3), u = v.t, press = smooth(0.12, 0.6, u);
      both((sg) => ({ p: at(V, sg * 0.23, -0.2 - 0.3 * press, 0.32 - 0.1 * press), f: dirn(V, -sg * 0.35, 0.05, 1), n: dirn(V, 0, -1, 0), w: u < 0.62 ? 1 : 0, hand: 'press' }));
      return out;
    }
    if (player.takedown) return this.holdGoals(player, out, { frame, at, palmOn });
    // Your hand in somebody's pocket (D-152, src/pocket.js): down past their hip and in at the top of it, feeling about; out again with whatever it is.
    if (player.picking) {
      const K = player.picking, C = K.at(), V = frame(0), up = K.out * 0.05, f = new THREE.Vector3(K.fx * 0.85, -0.5, K.fz * 0.85).normalize(), n = new THREE.Vector3(-K.sx, 0, -K.sz).multiplyScalar(0.3).addScaledVector(UP, -1).normalize();      // (palm down: turned flat to their side, the sleeve was wrung at the elbow)
     
      C.addScaledVector(UP, 0.01 + up + 0.005 * Math.sin(K.t * 7)).addScaledVector(f, -0.15 * K.out + 0.009 * Math.sin(K.t * 4.3)); out.r = palmOn(1, C, f, n, K.out > 0.45 ? 'grip' : 'flat', K.w > 0.02 ? 1 : 0, 0.06); out.r.bent = 1; out.r.elbow = dirn(V, 0.4, -1, 0); if (out.r && player.leftHeld) { /* (the lantern stays in the other) */ } else { if (this.always) out.l = this.restHand(-1, frame, at, dirn); return out; }
    }
    // Bandaging somebody (D-138): the left hand flat on the wound, holding the end of it down; the right takes the roll over and round, from side to side.
    if (player.tending) {
      const T = player.tending, C = T.at().clone(), V = frame(0), th = T.u * TEND.turns * Math.PI * 2, x = Math.cos(th), y = Math.abs(Math.sin(th)), press = 0.006 * Math.sin(th * 2);
      out.l = { ...palmOn(-1, C.clone().addScaledVector(V.R, -0.035).addScaledVector(UP, 0.03 - press), dirn(V, 0.55, 0, 0.8), new THREE.Vector3(0, -1, 0), 'flat', 1), firm: false };
      const p = C.clone().addScaledVector(V.R, 0.02 + TEND.wide * x).addScaledVector(UP, 0.02 + TEND.high * y).addScaledVector(V.F, 0.015), n = V.R.clone().multiplyScalar(-x * 0.8).addScaledVector(UP, -0.35 - 0.5 * y).normalize(), f = V.F.clone().addScaledVector(UP, -0.5 + 0.35 * y).normalize();
      out.r = palmOn(1, p, f, n, 'grip', 1, 0.07); this.rollAt = p.addScaledVector(n, 0.018); return out;
    }
    if (player.atLock) return this.lockGoals(player, out, { frame, at });      // (at a lock, with a pick: D-158)
    if (player.opening) return this.lidGoals(player, out, { frame, at, palmOn, dirn });      // (a chest's lid: D-156)
    if (player.filling) return this.fillGoals(player, out, { frame, at, palmOn });      // (a lantern being filled: D-152)
    if (player.washing) return this.washGoals(player, out, { frame, at, palmOn, dirn });      // (at a pump, in a tub: D-160)
    if (player.sick) return player.sick.off ? out : this.sickGoals(player, out, { fx, fz, rx, rz, palmOn });      // (being sick: a hand on each knee, D-159)
    if (player.tripping && !player.wields) return this.tripGoals(player, out, { frame, at, palmOn, dirn });      // (Nola's Trick: D-161)
    if (player.binding) return this.bindGoals(player, out, { frame, at, palmOn, dirn });      // (a bandage on yourself: D-161)
    if (player.eating) return this.eatGoals(player, out, { frame, at, palmOn, dirn });      // (eating, or drinking: D-155)
    if (player.fixing) return this.fixGoals(player, out, { frame, at, palmOn });      // (a weapon being mended: D-141)
    // Mending a net (D-140, src/amends.js): a fold of it held up in the left hand, the needle through it and drawn tight with the right, as Eli does it.
    if (player.mending) {
      const M = player.mending, C = M.at.clone(), V = frame(0), u = (M.u % 2.6) / 2.6, thru = smooth(0, 0.25, u) * (1 - smooth(0.25, 0.4, u)), draw = smooth(0.4, 0.62, u) * (1 - smooth(0.78, 1, u));
      out.l = palmOn(-1, C.clone().addScaledVector(V.R, -0.08).addScaledVector(UP, 0.05), dirn(V, 0.6, 0.05, 0.75), dirn(V, 0.6, -0.55, -0.1), 'grip', 1, 0.07);
      const p = C.clone().addScaledVector(V.R, 0.1 - 0.05 * thru + 0.13 * draw).addScaledVector(UP, 0.055 + 0.17 * draw).addScaledVector(V.F, -0.03 + 0.03 * thru - 0.07 * draw);
      out.r = palmOn(1, p, dirn(V, -0.8, 0.1 + 0.3 * draw, 0.5), dirn(V, -0.35, -0.8, -0.2), 'grip', 1, 0.07); this.needleAt = { p, z: dirn(V, -0.9, -0.1, 0.35) }; return out;
    }
    // Swimming somebody in (D-125): a hand over each of their shoulders, from behind their head.
    if (player.tow?.sea && player.dragging) {
      const S = player.dragging.rag?.shoulders(), H = player.tow; if (!S) return out;
      const F = new THREE.Vector3(H.x, 0, H.z), Rt = new THREE.Vector3(-F.z, 0, F.x);
      both((sg) => { const n = Rt.clone().multiplyScalar(-sg * 0.8).addScaledVector(UP, -0.55).normalize(), f = F.clone().addScaledVector(UP, -0.45).normalize(); return { ...palmOn(sg, S[sg < 0 ? 0 : 1], f, n, 'grip', 1, 0.07), firm: true }; });
      return out;
    }
    if (swim) {
      const V = frame(0), st = player.stroke || 0;
      if (player.stroking) {
        // Breaststroke: hands together reach out ahead, sweep out and back, and come in under the chest.
        both((sg) => {
          // (The reach is at the surface, so the hands show ahead of you before they sweep out and under.)
          const A = [0.1, -0.27, 0.2], Bp = [0.08, -0.105, 0.62], C = [0.55, -0.2, 0.2];
          let q, pl;
          if (st < STROKE_REACH) { const u = ease(st / STROKE_REACH); q = A.map((a, i) => a + (Bp[i] - a) * u); pl = dirn(V, 0, -1, 0); }
          else if (st < 0.7) { const u = ease((st - STROKE_REACH) / (0.7 - STROKE_REACH)); q = Bp.map((a, i) => a + (C[i] - a) * u); pl = dirn(V, sg * 0.6 * u, -1 + 0.5 * u, -0.7 * u); }
          else { const u = ease((st - 0.7) / 0.3); q = C.map((a, i) => a + (A[i] - a) * u); pl = dirn(V, 0, -1, 0); }
          return { p: at(V, sg * q[0], q[1], q[2]), f: dirn(V, sg * (st > STROKE_REACH && st < 0.7 ? 0.9 : 0.05), st < STROKE_REACH ? 0.08 : 0, 1), n: pl, hand: st < STROKE_REACH ? 'flat' : 'cup' };
        });
      } else {
        // Treading water: the hands scull out and in just under the surface.
        both((sg) => { const o = Math.sin(st * Math.PI * 2); return { p: at(V, sg * (0.3 + 0.1 * o), -0.2, 0.4), f: dirn(V, sg * 0.4, 0, 1), n: dirn(V, sg * 0.35 * o, -1, 0), hand: 'cup' }; });
      }
      return out;
    }
    if (player.dragging) {
      // Dragging a body: each hand is closed round the wrist or ankle it has hold of (both hands on the one, one
      // behind the other, where there is only one: D-120). The palm comes to it from the outside and a little over
      // it, thumb towards the end of the limb, and the fingers go on round it (D-122; Matt's videos: your hands were
      // inside his sleeves). The limb hangs nearly in line with your own arm when you pull, which no hand can hold
      // squarely: past GRIP.square your fingers lie slanting across it, as in a climber's grip, so the wrist is not bent back.
      const G = player.dragging.rag?.grips(), H = player.tow; if (!G || !H) return out;
      const F = new THREE.Vector3(H.x, 0, H.z), Rt = new THREE.Vector3(-F.z, 0, F.x), one = G[0] === G[1];
      both((sg) => {
        const g = G[sg < 0 ? 0 : 1], A = this.arm[sg < 0 ? 'l' : 'r'], u = new THREE.Vector3(g.ux, g.uy, g.uz), c = new THREE.Vector3(g.x, g.y, g.z).addScaledVector(u, g.at + (one ? (sg < 0 ? 0.02 : -0.08) : 0));
        const n = Rt.clone().multiplyScalar(-sg).addScaledVector(UP, GRIP.over).addScaledVector(F, GRIP.fore); n.addScaledVector(u, -n.dot(u)).normalize();
        const f = sg > 0 ? new THREE.Vector3().crossVectors(n, u) : new THREE.Vector3().crossVectors(u, n);
        // (Your arm's own line, seen flat against the palm; the fingers turn towards it by what the wrist will not bend.)
        const arm = c.clone().sub(A.upper.getWorldPosition(_a)); arm.addScaledVector(n, -arm.dot(n)).normalize();
        const bend = Math.acos(Math.max(-1, Math.min(1, f.dot(arm)))), more = Math.min(GRIP.slant, bend - GRIP.square);
        if (more > 0) f.multiplyScalar(Math.sin(bend - more)).addScaledVector(arm, Math.sin(more)).normalize();
        this.dragPose = mixPose(HAND_POSES.grip, HAND_POSES.wide, Math.min(GRIP.open, (g.r - 0.016) / 0.016), this.dragPose);
        return { ...palmOn(sg, c.addScaledVector(n, -g.r), f, n, this.dragPose, 1, gripAlong(g.r)), firm: true };
      });
      return out;
    }
    const held = player.held;
    if (held) {
      // Carrying: a small thing sits in the right hand; a crate is held between both, a hand on each side.
      const V = frame(1), o = held.body.translation(), O = new THREE.Vector3(o.x, o.y, o.z), h = held.half, big = twoHanded(held), lh = player.leftHeld;
      // (The palms are flat on the crate's sides near the top, thumbs along its top edge: where they show from above.)
      const hold = lh && held.mesh?.userData.hold?.left ? { ...held.mesh.userData.hold, ...held.mesh.userData.hold.left } : held.mesh?.userData.hold;
      if (hold?.across) both((sg) => palmOn(sg, O.clone().addScaledVector(V.R, sg * h[1] * 0.55).addScaledVector(V.U, -hold.r), dirn(V, -sg * 0.45, 0.1, 1), dirn(V, 0, 1, -0.1), 'cup'));      // (lying across both hands: a thigh)
      else if (big) both((sg) => palmOn(sg, O.clone().addScaledVector(V.R, sg * h[0]).addScaledVector(V.U, h[1] - 0.05).addScaledVector(V.F, -0.01), dirn(V, 0, 0.22, 1), V.R.clone().multiplyScalar(-sg), 'cup'));
      else if (hold) {
        // Held the way it is made to be (D-090; src/models/furniture.js HOLDS): a mug or a jug by its handle, two
        // fingers through it; a bowl, a plate or a candle in its dish on the open hand. The hand is set by the
        // thing's own axes (it stays upright as you look up and down), so the fingers stay where its handle is.
        const q = held.body.rotation(), Q = _hq.set(q.x, q.y, q.z, q.w), k = this.arm.r.size || this.scale;
        const vec = (a) => new THREE.Vector3(a[0], a[1], a[2]).applyQuaternion(Q);
        const a = vec(hold.palm).normalize(), f = vec(hold.fingers).normalize(), n = a.clone().negate(), thumb = new THREE.Vector3().crossVectors(f, n).multiplyScalar(lh ? -1 : 1);
        // (`round`: a wrist or an ankle, closed on as in a drag. D-122.)
        const pose = hold.pose === 'round' ? (this.gripPose = mixPose(HAND_POSES.grip, HAND_POSES.wide, Math.min(GRIP.open, (hold.tube - 0.016) / 0.016), this.gripPose)) : hold.pose;
        // (In the left hand, the right free to fight: D-133.)
        const to = palmOn(lh ? -1 : 1, O.clone().add(vec(hold.at)).addScaledVector(a, hold.tube - 0.001).addScaledVector(thumb, -hold.off * k), f, n, pose, 1, hold.along ?? gripAlong(hold.tube)); if (hold.reach) to.firm = true; out[lh ? 'l' : 'r'] = to;
      } else {
        // A small thing: the right hand is round it from the right and a little behind, thumb up, the fingers
        // closing round its far side; open as wide as the thing is (a mug wide, a candle tight).
        // (Its width is its narrower side: a mug's handle is not part of what the hand goes round.)
        const r = Math.min(h[0], h[2]), a = dirn(V, 1, 0, -0.35), n = a.clone().negate(), f = new THREE.Vector3().crossVectors(n, V.U).normalize();
        // (D-090: a little further open than it was, and past `wide` for the widest: the ends of the last two
        // fingers went into a bottle. tools/hold-check.js tries it with the smallest and the largest hands.)
        this.gripPose = mixPose(HAND_POSES.grip, HAND_POSES.wide, Math.max(0, Math.min(1.4, (r - 0.016) / 0.016)), this.gripPose);
        out.r = palmOn(1, O.clone().addScaledVector(a, Math.min(r, 0.05)).addScaledVector(V.U, -0.012), f, n, r > 0.062 ? 'cup' : this.gripPose, 1, gripAlong(r));
      }
      this.lastBig = big;
      // (Lighting the rag of it: the left hand comes up with the match, and goes. D-138.)
      const lights = player.throwing?.style === 'bomb' ? player.throwing.t : null;
      if (lights != null && lights < 0.6) { const rag = new THREE.Vector3(0, h[1] - 0.02, 0).applyQuaternion(held.mesh.quaternion).add(O), w = lights < 0.5 ? 1 : 0; out.l = { ...palmOn(-1, rag.addScaledVector(V.R, -0.055 - 0.05 * Math.max(0, 1 - lights / 0.2)).addScaledVector(V.F, -0.03).addScaledVector(V.U, -0.035), dirn(V, 0.75, 0.35, 0.5), dirn(V, 0.35, -0.3, 0.85), 'grip', w) }; return out; }
      if (!lh) { if (!big && (this.always || this.fists)) out.l = this.restHand(-1, frame, at, dirn); return out; }
    }
    const kept = out.l;                                            // (the hand with the lantern in it goes on holding it, whatever the other does)
    if (player.armed && !swim && player.gun.kind !== 'revolver') return gunGoals(this, player, out, kept, { frame, at, dirn, palmOn, sway: SWAY, dt });
    if (player.armed && !swim) {
      // The revolver: held out at the hip, or brought up to the eye to aim; the left hand comes under it to steady
      // an aimed shot. A shot throws the muzzle up; loading lowers and tips it. (this.gunAt: where the gun is drawn.)
      // Loading (D-083): the gun is brought up in front of you, tipped and turned so its open side faces you, and the
      // left hand goes to it once for each round; then it is turned back down into the hand. (It used to sink out of
      // the bottom of the view for the whole 2.2 seconds.) u: how far through the loading you are.
      const V = frame(1), G = player.gun, a = this.aimed, k = this.gunKick, L = GUN_VIEW.load, u = G.reloading > 0 ? Math.min(1, 1 - G.reloading / (this.reloadFor || 2.2)) : 0;
      const rl = G.reloading > 0 ? smooth(0, 0.14, u) * (1 - smooth(0.86, 1, u)) : 0;
      const q = GUN_VIEW.hip.map((h, i) => h + (GUN_VIEW.aim[i] - h) * a);
      { // (its lag behind a turning view, and its ride on your steps: nearly none when it is at your eye)
        const S = this.sway, B = player.bob, w = 1 - (1 - SWAY.aiming) * a, st = B?.on ? B.amp : 0;
        q[0] += (S.x + st * SWAY.step[1] * Math.cos(B.t * Math.PI)) * w; q[1] += (S.y + st * SWAY.step[0] * Math.sin(B.t * Math.PI * 2)) * w;
      }
      const tip = k * GUN_VIEW.kick + rl * L.tip, roll = rl * L.roll;
      const F2 = V.F.clone().multiplyScalar(Math.cos(tip)).addScaledVector(V.U, Math.sin(tip)).normalize(), U1 = new THREE.Vector3().crossVectors(V.R, F2).normalize();
      // (turned about its own barrel, the top towards your left)
      const R2 = V.R.clone().multiplyScalar(Math.cos(roll)).addScaledVector(U1, Math.sin(roll)), U2 = U1.clone().multiplyScalar(Math.cos(roll)).addScaledVector(V.R, -Math.sin(roll));
      const P = at(V, q[0] + (L.at[0] - q[0]) * rl, q[1] + (L.at[1] - q[1]) * rl, q[2] + (L.at[2] - q[2]) * rl - k * GUN_VIEW.back);
      // (and, loading, turned about its own upright so the muzzle goes to your left and its side is towards you: seen
      // from straight behind a revolver is a thin bar. The hand on the grip turns with it.)
      const turn = rl * (L.turn || 0), about = (v) => v.clone().multiplyScalar(Math.cos(turn)).addScaledVector(new THREE.Vector3().crossVectors(U2, v), Math.sin(turn)).addScaledVector(U2, U2.dot(v) * (1 - Math.cos(turn)));
      const R3 = turn ? about(R2) : R2, F3 = turn ? about(F2) : F2;
      this.gunAt = { p: P, R: R3, U: U2, F: F3 };
      // (The right hand is round the grip from the right and behind, fingers forward round it: as a small thing is held.)
      const side0 = dirn(V, 1, 0, -0.35), side = turn ? about(side0).normalize() : side0, n = side.clone().negate(), f = new THREE.Vector3().crossVectors(n, U2).normalize();
      out.r = palmOn(1, P.clone().addScaledVector(side, 0.016).addScaledVector(U2, -0.02), f, n, HAND_POSES.grip, 1, gripAlong(0.02)); out.r.firm = this.gunHeld > 0.3;
      if (kept && rl <= 0.05) return out;
      if (a > 0.4 && rl < 0.05) { const ls = dirn(V, -1, -0.2, -0.3), ln = ls.clone().negate(); out.l = palmOn(-1, P.clone().addScaledVector(ls, 0.03).addScaledVector(U2, -0.045), new THREE.Vector3().crossVectors(U2, ln).normalize(), ln, 'cup', a); }
      else if (rl > 0.05) {
        // The left hand at the open cylinder, away for a round and back, once for each.
        const ph = Math.max(0, Math.min(1, (u - L.feed[0]) / (L.feed[1] - L.feed[0]))) * (this.loadN || L.feeds), away = 0.5 - 0.5 * Math.cos(ph * Math.PI * 2);      // (once for each round that is going in)
        // (It comes up under the gun, palm up, so the sleeve is below the gun in the view and not across it.)
        out.l = { p: P.clone().addScaledVector(V.R, L.hand[0] + L.fetch[0] * away).addScaledVector(V.U, L.hand[1] + L.fetch[1] * away).addScaledVector(V.F, L.hand[2] + L.fetch[2] * away), f: dirn(V, 0.5, 0.1, 0.85), n: dirn(V, 0.45, 0.9, 0), hand: away > 0.5 ? 'grip' : 'cup', w: rl };
      }
      return out;
    }
    this.gunAt = null;
    const bar = player.wields && !swim;
    // (With something in your right hand it is your left that goes to their chest.)
    if (bar && player.tripping) { const had = {}; this.tripGoals(player, had, { frame, at, palmOn, dirn }, -1); this.barGoals(player, out, kept, { frame, at, dirn, palmOn, dt }); if (!bothHands(player.wields)) out.l = had.l; return out; }
    if (bar && (!act || act.kind === 'punch' || act.kind === 'parry' || act.kind === 'turned')) return this.barGoals(player, out, kept, { frame, at, dirn, palmOn, dt });
    if (act) {
      const u = act.t;
      if (act.kind === 'throw') {
        // The follow-through after letting go (until then the hand is on the thing, which the throw moves: THROW in
        // src/player.js). Overhand: the hand goes on forward and down. A flicked plate: out across to the right,
        // palm down. A heave: both hands out along the throw and up.
        const V = frame(1), v = Math.max(0, Math.min(1, (u - act.peak) / (1 - act.peak))), reach = Math.sin(Math.min(1, v * 1.9) * Math.PI * 0.5), w = v < 0.7 ? 1 : 0;
        if (this.lastBig) both((sg) => ({ p: at(V, sg * 0.24, -0.2 + 0.1 * reach, 0.32 + 0.3 * reach), f: dirn(V, 0, 0.25, 1), n: dirn(V, -sg * 0.4, -0.5, 1), w, hand: 'flat' }));
        else if (act.swing === 'flick') out.r = { p: at(V, 0.12 + 0.3 * reach, -0.2 + 0.03 * reach, 0.42 + 0.1 * reach), f: dirn(V, 0.7 + 0.5 * reach, 0.05, 0.7), n: dirn(V, 0, -1, 0.1), w, hand: 'flat' };
        else out.r = { p: at(V, 0.2 - 0.05 * reach, -0.02 - 0.3 * reach, 0.46 + 0.16 * reach), f: dirn(V, -0.1, -0.25 - 0.5 * reach, 1), n: dirn(V, -0.2, -1, -0.3 * reach), w, hand: v < 0.2 ? 'grip' : 'flat' };
      } else if (act.kind === 'shove') {
        const V = frame(1), reach = u < 0.3 ? ease(u / 0.3) : 1 - ease((u - 0.3) / 0.7) * 0.6, w = u < 0.8 ? 1 : 0;
        both((sg) => ({ p: at(V, sg * 0.15, -0.2, 0.28 + 0.3 * reach), f: dirn(V, -sg * 0.1, 1, 0.25), n: dirn(V, 0, 0, 1), w, hand: 'press' }));
      } else if (act.kind === 'reach') {
        // Out towards the thing and back to the pack. The hand goes along the line from your eyes to the thing, as far
        // as the arm reaches, so it is always in view and always on the thing you are taking.
        const V = frame(1), reach = u < 0.35 ? ease(u / 0.35) : 1 - ease((u - 0.35) / 0.65), home = at(V, 0.22, -0.34, 0.3);
        let to = at(V, 0.06, -0.12, 0.44), fd = V.F;
        if (act.at) { fd = act.at.clone().sub(cam); const far = fd.length(); fd.normalize(); to = cam.clone().addScaledVector(fd, Math.min(far, 0.46)).addScaledVector(V.R, 0.05).addScaledVector(V.U, -0.06); }
        out.r = { p: home.lerp(to, reach), f: fd.clone().addScaledVector(V.U, 0.25).addScaledVector(V.R, -0.1).normalize(), n: dirn(V, -0.35, -1, 0.1), w: u < 0.9 ? 1 : 0, hand: u < 0.3 ? 'cup' : 'grip' };
      } else if (act.kind === 'lamp') {
        // Up to a hanging lantern (D-151): one hand steadies it by its foot, the other goes to its little door; there until the flame is seen to, and down again.
        const V = frame(1), reach = u < 0.32 ? ease(u / 0.32) : u < 0.72 ? 1 : 1 - ease((u - 0.72) / 0.28), up = new THREE.Vector3(0, 1, 0), way = act.at.clone().sub(cam); way.y = 0; const d = way.length() || 1; way.multiplyScalar(1 / d); const side = new THREE.Vector3(-way.z, 0, way.x);
        const to = (r, y) => { const p = act.at.clone().addScaledVector(side, r).addScaledVector(up, y).addScaledVector(way, -0.1), v = p.clone().sub(cam), l = v.length(); return l > 0.72 ? cam.clone().addScaledVector(v, 0.72 / l) : p; };
        const fiddle = u > 0.34 && u < 0.7 ? 0.012 * Math.sin(u * 60) : 0, w = u < 0.93 ? 1 : 0;
        out.r = { p: at(V, 0.24, -0.4, 0.26).lerp(to(0.1, -0.03 + fiddle), reach), f: up.clone().addScaledVector(way, 0.55).addScaledVector(side, -0.35).normalize(), n: side.clone().multiplyScalar(-1).addScaledVector(way, 0.4).normalize(), w, hand: u > 0.28 && u < 0.72 ? 'grip' : 'cup' };
        out.l = { p: at(V, -0.24, -0.4, 0.26).lerp(to(-0.07, -0.2), reach), f: up.clone().addScaledVector(way, 0.7).addScaledVector(side, 0.3).normalize(), n: up.clone().addScaledVector(side, 0.8).normalize(), w, hand: 'cup' };
      } else if (act.kind === 'punch') {
        // One fist to the point on the other's body it was thrown at (or straight out along your line of sight), on through, and
        // round below your view to where it waits (src/blows.js, `ownFist`); the other stays up. It is furthest out at the moment the blow lands.
        const V = frame(1), sg = act.side, loc = (w) => { const v = w.clone().sub(cam); return [v.dot(V.R), v.dot(V.U), v.dot(V.F)]; }, dl = (v) => [v.dot(V.R), v.dot(V.U), v.dot(V.F)], hand = this.arm[sg > 0 ? 'r' : 'l'];
        act.start ??= hand.set && hand.w > 0.5 ? { p: loc(hand.p), f: dl(hand.f), n: dl(hand.n) } : undefined;
        const P = ownFist(act.swing || 'head', sg, u, act.peak, act.at ? loc(act.at) : [sg * 0.03, -0.1, act.heavy ? 0.66 : 0.6], { landed: act.landed, heavy: act.heavy, start: act.start });
        const fist = { p: at(V, ...P.p), f: dirn(V, ...P.f), n: dirn(V, ...P.n), hand: 'fist', firm: true, bent: P.elbow ? P.bent : 0, elbow: P.elbow && dirn(V, ...P.elbow) };
        const guard = this.restHand(-sg, frame, at, dirn);
        if (sg > 0) { out.r = fist; out.l = guard; } else { out.l = fist; out.r = guard; }
      } else if (act.kind === 'turned') {
        // (Yours, knocked aside by theirs: flung wide, and home.)
        const V = frame(1), sg = act.side, loc = (w) => { const v = w.clone().sub(cam); return [v.dot(V.R), v.dot(V.U), v.dot(V.F)]; }, dl = (v) => [v.dot(V.R), v.dot(V.U), v.dot(V.F)], hand = this.arm[sg > 0 ? 'r' : 'l'];
        act.start ??= hand.set && hand.w > 0.5 ? { p: loc(hand.p), f: dl(hand.f), n: dl(hand.n) } : undefined;
        const P = turnedArm(u, sg, act.swing || sg, act.start), arm = { p: at(V, ...P.p), f: dirn(V, ...P.f), n: dirn(V, ...P.n), hand: 'fist', firm: true }, other = this.restHand(-sg, frame, at, dirn);
        if (sg > 0) { out.r = arm; out.l = other; } else { out.l = arm; out.r = other; }
      } else if (act.kind === 'parry') {
        // (The forearm on the side it comes from goes out to meet it and knocks it wide; the other stays up.)
        const V = frame(0.9), sg = act.side || 1, P = parryArm(u, sg), arm = { p: at(V, ...P.p), f: dirn(V, ...P.f), n: dirn(V, ...P.n), hand: 'fist', firm: true }, was = this.guard; this.guard = true; const other = this.restHand(-sg, frame, at, dirn); this.guard = was;
        if (sg > 0) { out.r = arm; out.l = other; } else { out.l = arm; out.r = other; }
      } else if (act.kind === 'door') {
        const V = frame(0.5), reach = u < 0.4 ? ease(u / 0.4) : 1;
        out.r = { p: at(V, 0.14, -0.22, 0.3 + 0.3 * reach), f: dirn(V, -0.1, 1, 0.3), n: dirn(V, 0, 0, 1), hand: 'press' };
      }
      // (With the bar in the right hand it is the left that reaches, or opens the door: the same, the other way about.)
      if (bar && out.r && act.kind !== 'shove') {
        const V = frame(1), over = (v) => v.addScaledVector(V.R, -2 * v.dot(V.R)), r = out.r; this.barGoals(player, out, null, { frame, at, dirn, palmOn, dt });
        out.l = kept || { ...r, p: over(r.p.clone().sub(cam)).add(cam), f: over(r.f.clone()), n: over(r.n.clone()) };
      } else if (bar) { const l = out.l; this.barGoals(player, out, null, { frame, at, dirn, palmOn, dt }); out.l = kept || l; }
      if (kept) out.l = kept;
      if (out.r && !out.l && (this.always || this.fists)) out.l = this.restHand(-1, frame, at, dirn);
      return out;
    }
    if (this.fists || this.always || this.guard) both((sg) => this.restHand(sg, frame, at, dirn));
    if (kept) out.l = kept;
    return out;
  }
  /**
   * Both arms with the pry bar raised (D-133): held up ready on the side the next blow is aimed at, drawn back for a heavy
   * one, through a swing (src/blows.js has the shapes; its head is on the mark at the moment the blow lands), or across in
   * front of your face with the left hand behind it. this.barAt: where the bar is drawn.
   */
  barGoals(player, out, kept, { frame, at, dirn, palmOn, dt }) {
    const V = frame(0.9), W = armOf(player.wields || 'pry_bar'), A = this.act?.kind === 'punch' && this.act.bar ? this.act : null, aim = player.side, cam = at(V, 0, 0, 0);
    const local = (w) => { const v = w.clone().sub(cam); return [v.dot(V.R), v.dot(V.U), v.dot(V.F)]; }, bob = 0.007 * Math.sin(this.phase) * Math.min(1, this.speed / 3.2);
    let P; const Q = this.act?.kind === 'parry' ? this.act : null, Z = this.act?.kind === 'turned' ? this.act : null;
    if (Q) P = this.barWas = parryPose(Q.t, Q.side, W);
    else if (Z) P = this.barWas = turnedPose(Z.t, Z.swing || 1, Z.start, readyPose(aim, 0, true, W));
    else if (A) {
      const mark = A.at ? local(A.at) : [0.02, -0.12, W.from + 0.12];
      P = swingPose(A.swing || 'head', A.t, A.peak, mark, { landed: A.landed, heavy: A.heavy, aim, charge: A.drawn, start: A.start, own: true, arm: W });
      this.barWas = P;
    } else {
      // (From one way of holding it to another it is carried over, not jumped.)
      const want = this.guard ? guardPose(W) : readyPose(aim, this.charge, true, W), k = Math.min(1, dt * (this.guard ? 24 : 13)), w = this.barWas;
      P = this.barWas = w && this.barHad ? { g: w.g.map((v, i) => v + (want.g[i] - v) * k), d: arc(w.d, want.d, k), roll: (w.roll || 0) + ((want.roll || 0) - (w.roll || 0)) * k } : { g: [want.g[0], want.g[1] - 0.3, want.g[2]], d: want.d, roll: want.roll };
    }
    this.barHad = true;
    const G = at(V, P.g[0], P.g[1] + bob, P.g[2]), d = new THREE.Vector3().addScaledVector(V.R, P.d[0]).addScaledVector(V.U, P.d[1]).addScaledVector(V.F, P.d[2]).normalize();
    const lead = P.roll && W.roll ? V.R.clone().multiplyScalar(-Math.sign(P.roll)) : null, H = gripOn(G, d, this.arm.r.upper.getWorldPosition(_a).clone(), 0.6, 0.35, lead, Math.abs(P.roll || 0) * (W.roll || 0));
    out.r = palmOn(1, G.clone().addScaledVector(H.n, -W.r), H.f, H.n, HAND_POSES.grip, 1, gripAlong(W.r)); out.r.firm = true;
    if (P.elbow && P.bent > 0.01) { out.r.bent = P.bent; out.r.elbow = dirn(V, ...P.elbow); }
    this.barAt = { p: G, n: new THREE.Vector3().crossVectors(d, H.out), d, out: H.out };
    const off = leftOn(W, P, this.guard || !!Q);
    if (kept) out.l = kept;
    else if (off != null) {
      // Both hands on it: the left closed round it too, its palm the other way. (It is carried along it from one hold to the next, not jumped.)
      const was = this.offWas ?? off, o = this.offWas = was + (off - was) * Math.min(1, dt * (A ? 30 : 12)), g = G.clone().addScaledVector(d, o), L = gripOn(g, d, this.arm.l.upper.getWorldPosition(_a).clone()), n = L.n.negate();
      out.l = palmOn(-1, g.clone().addScaledVector(n, -W.r), L.f, n, HAND_POSES.grip, 1, gripAlong(W.r)); out.l.firm = true;
    } else if ((this.guard || Q) && W.way === 'knife') { const was = this.guard; this.guard = true; out.l = this.restHand(-1, frame, at, dirn); this.guard = was; }          // (a forearm up beside it: there is nothing of it to put a hand behind)
    else if (this.guard || Q) {
      // The left hand open behind it, further along.
      const c = G.clone().addScaledVector(d, Math.min(0.27, W.tip * 0.62)).addScaledVector(V.F, -W.r - 0.004), n = dirn(V, 0, 0.05, 1), f = new THREE.Vector3().crossVectors(d, n).normalize(); if (f.y < 0) f.negate();
      out.l = palmOn(-1, c, f.addScaledVector(V.R, 0.25).normalize(), n, 'press', 1, 0.06);
    } else out.l = this.restHand(-1, frame, at, dirn);
    return out;
  }
  /**
   * Mending a weapon (D-141, src/wear.js): it lies across in front of you, or on the workbench, held down by the left hand, and the right goes along it with a
   * stone (an edge or a point) or an oily rag (the rest), pressing out toward its end and coming back lifted. A long one is held near its working end.
   */
  fixGoals(player, out, { frame, at, palmOn }) {
    if (isClothes(player.fixing.kind)) return this.fixCloth(player, out, { frame, at, palmOn });
    const X = player.fixing, W = isGun(X.kind) ? acrossOf(X.kind) : armOf(X.kind), S = this.scale; let R, U, F, C;
    if (X.bench) { const s = Math.sin(X.bench.yaw), c = Math.cos(X.bench.yaw); R = new THREE.Vector3(c, 0, -s); U = UP.clone(); F = new THREE.Vector3(-s, 0, -c); C = X.bench.at.clone().addScaledVector(U, W.r + 0.004); }
    else { const V = frame(0.6); ({ R, U, F } = V); C = at(V, 0.03, -0.27 * S, 0.37 * S); }
    const up = W.tip > 0.59 ? W.tip - 0.45 : 0, d = R.clone().addScaledVector(U, X.bench ? 0 : 0.12).addScaledVector(F, X.bench ? 0 : 0.1).normalize(), G = C.clone().addScaledVector(d, -0.2 * S);
    // (Its edge up and a little toward you: that is what the stone is on.)
    const lead = U.clone().addScaledVector(F, X.bench ? -0.2 : -0.3); lead.addScaledVector(d, -lead.dot(d)).normalize();
    out.l = palmOn(-1, G.clone().addScaledVector(U, W.r), F.clone().addScaledVector(R, 0.3).addScaledVector(U, -0.25).normalize(), U.clone().negate(), HAND_POSES.grip, 1, gripAlong(W.r));
    if (X.apart) return this.apartGoals(player, out, { R, U, F, G, W, d, lead, up, palmOn });
    const u = (X.t / WEAR.stroke) % 1, there = u < 0.62 ? smooth(0, 0.62, u) : 1 - smooth(0.62, 1, u), lift = u < 0.62 ? 0 : Math.sin((u - 0.62) / 0.38 * Math.PI), near = W.gun ? 0.07 : 0.115, far = Math.max(near + (W.gun ? 0.06 : 0.12), Math.min(W.tip - up - 0.03, 0.4));
    const c = G.clone().addScaledVector(d, near + (far - near) * there).addScaledVector(lead, W.r + 0.006 + 0.022 * lift), n = lead.clone().negate(), f = F.clone().addScaledVector(R, -0.35); f.addScaledVector(lead, -f.dot(lead)).normalize();      // (the hand lies along the face of the stone, whichever way that is)
    out.r = palmOn(1, c.clone().addScaledVector(lead, 0.012), f, n, (this.rubPose ??= mixPose(HAND_POSES.flat, HAND_POSES.relaxed, 0.3)), 1, 0.1);      // (flat on it: bent, the fingers went through the stone)
    this.fixAt = { p: G.clone().addScaledVector(d, -up), d, out: lead, n: new THREE.Vector3().crossVectors(d, lead), c, f, lead }; return out;
  }
  /** Taking one to pieces (D-161): the right hand goes to one place on it after another, works a piece loose with a twist or two, and has it away and down; at the end what is left goes after them. */
  apartGoals(player, out, { R, U, F, G, W, d, lead, up, palmOn }) {
    const X = player.fixing, n = 4, all = WEAR.apart.secs, each = all * 0.9 / n, i = Math.min(n - 1, Math.floor(X.t / each)), u = Math.min(1, (X.t - i * each) / each), long = Math.min(W.tip - up, 0.36), place = [0.34, 0.72, 0.5, 0.18][i] * long + 0.05, to = smooth(0, 0.24, u), away = smooth(0.66, 1, u), twist = 0.55 * Math.sin(Math.max(0, Math.min(1, (u - 0.24) / 0.4)) * Math.PI * 4), last = smooth(all * 0.92, all, X.t);
    const c = G.clone().addScaledVector(d, place).addScaledVector(lead, W.r + 0.012), low = c.clone().addScaledVector(R, 0.16).addScaledVector(U, -0.24).addScaledVector(F, -0.1), p = low.clone().lerp(c, to * (1 - away)).addScaledVector(lead, 0.05 * Math.sin(away * Math.PI));
    const nn = lead.clone().negate().addScaledVector(R, -0.5).addScaledVector(d, twist).normalize(), f = F.clone().multiplyScalar(0.55).addScaledVector(R, -0.5).addScaledVector(U, -0.45); f.addScaledVector(nn, -f.dot(nn)).normalize(); out.r = palmOn(1, p, f, nn, 'grip', 1, 0.105);
    for (const g of [out.l]) g.p.addScaledVector(U, -0.3 * last); this.partAt = { p: p.clone().addScaledVector(f, 0.02), i, shown: u > 0.6, q: twist + i, f, n: nn };
    this.fixAt = { p: G.clone().addScaledVector(d, -up).addScaledVector(U, -0.3 * last), d, out: lead, n: new THREE.Vector3().crossVectors(d, lead), c, f, lead }; return out;
  }
  /** The little things that come off it: a screw, a spring, a plate and a pin, one in your fingers at a time. */
  partShown(X) {
    const P = X?.apart && this.partAt?.shown ? this.partAt : null; if (!P) { if (this.parts) for (const m of this.parts) m.visible = false; if (!X) this.partAt = null; return; }
    this.parts ??= (() => { const steel = new THREE.MeshLambertMaterial({ color: 0x6f6a60 }), brass = new THREE.MeshLambertMaterial({ color: 0x8d7440 }), L = [new THREE.CylinderGeometry(0.0055, 0.004, 0.034, 8), new THREE.TorusGeometry(0.01, 0.0028, 6, 14), new THREE.BoxGeometry(0.03, 0.05, 0.004), new THREE.CylinderGeometry(0.004, 0.004, 0.055, 7)].map((g, i) => { const m = new THREE.Mesh(g, i === 1 || i === 3 ? brass : steel); m.name = 'weapon part'; m.frustumCulled = false; this.scene.add(m); return m; }); return L; })();
    this.parts.forEach((m, i) => { m.visible = i === P.i; if (m.visible) { m.position.copy(P.p); m.quaternion.setFromUnitVectors(UP, P.f); } });
  }
  /**
   * Somebody held from behind (D-152, src/takedown.js): your right arm goes round their neck from its side, the crook of it under their chin, and your left hand is over their
   * mouth. To kill them your right hand goes round to their jaw and your left to the back of their head, from the first, and they stay there while it turns (D-153); or the blade
   * comes round to their neck.
   */
  holdGoals(player, out, { frame, at, palmOn }) {
    const T = player.takedown, n = T.n, H = n.headPoint?.(new THREE.Vector3()); if (!H) return out; const k = n.scale || 1, F = new THREE.Vector3(Math.sin(n.yaw), 0, Math.cos(n.yaw)), R = new THREE.Vector3(-F.z, 0, F.x), V = frame(0.6);
    const to = (r, u, f) => H.clone().addScaledVector(R, r * k).addScaledVector(UP, u * k).addScaledVector(F, f * k), dir = (r, u, f) => new THREE.Vector3().addScaledVector(R, r).addScaledVector(UP, u).addScaledVector(F, f).normalize();
    // (They come up from below your view, and go back down there as you let go, turned over as arms are that hang: held as they were, the palms opened out in front of you.)
    const homeR = at(V, 0.3, -0.4, 0.3), homeL = at(V, -0.3, -0.42, 0.28);
    if (T.phase === 'drop') {
      const L = T.last, u = T.w, q = u ** 3, w = smooth(0, 0.5, u); if (!L) return out; const down = V.F.clone().addScaledVector(UP, -0.9).normalize(), g = (sg, home, p, f, m) => palmOn(sg, home.addScaledVector(UP, -0.12).lerp(p, q), down.clone().lerp(f, q).normalize(), V.R.clone().multiplyScalar(-sg).addScaledVector(UP, -0.5).addScaledVector(V.F, -0.3).lerp(m, q).normalize(), HAND_POSES.relaxed, w);
      out.r = g(1, homeR, L.r, L.rf, L.rn); out.l = g(-1, homeL, L.l, L.lf, L.ln); return out;
    }
    const u = ease(Math.min(1, T.t / T.g)), kill = T.kill, blade = kill && T.blade, G = {}, Q = n.headTurn(new THREE.Quaternion()), hd = (r, uu, f) => new THREE.Vector3(-r, uu, f).applyQuaternion(Q), spin = (r, uu, f) => H.clone().addScaledVector(hd(r, uu, f), k), sd = (r, uu, f) => hd(r, uu, f).normalize();      // (spin: a place on their head, however it is turned or hangs)
    let bent = 1, elbow = dir(0.55, -0.55, 0.75), hand = 'cup', left = 'cup';
    // Your left hand over their mouth; round their neck with the other: the palm at the far side of it, the elbow out in front of their throat.
    const reachF = V.F.clone().addScaledVector(UP, 0.12).normalize(), turned = (sg, f, m) => [reachF.clone().lerp(f, u * u).normalize(), V.R.clone().multiplyScalar(-sg).addScaledVector(UP, -0.5).lerp(m, u * u).normalize()];      // (they go out edge on, half closed, and turn as they get there)
    G.l = spin(-0.012, -0.045, 0.115); G.lf = sd(0.92, 0.18, 0.1); G.ln = sd(0.05, 0, -1);
    G.r = to(-0.105, -0.125, 0.045); G.rf = dir(-1, 0.05, -0.25); G.rn = dir(-0.2, -0.35, -1);
    if (kill && !blade) {
      // The jaw in one hand and the back of the head in the other.
      G.r = spin(0.004, -0.072, 0.1); G.rf = sd(-0.93, 0.3, 0.06); G.rn = sd(-0.05, 0.3, -1); G.l = spin(-0.062, 0.0, -0.1); G.lf = sd(0.42, 0.88, 0.1); G.ln = sd(0.55, -0.05, 0.85);
      bent = 0.8; elbow = dir(1, -0.35, 0.1); hand = left = this.holdPose ??= mixPose(HAND_POSES.cup, HAND_POSES.wide, 0.35);
    }
    if (blade) {
      // Their head drawn back by the mouth; the blade in at the side of the neck, and across.
      const W = armOf(blade), v = ease(Math.min(1, T.t / (T.g + 0.15))), cut = T.t < T.snapAt ? 0 : ease(Math.min(1, (T.t - T.snapAt) / 0.26)), away = 1 - v, C = to(0.045 - 0.05 * cut, -0.13, 0.055), d = dir(-1, 0.12, -0.12 + 0.3 * cut), grip = C.clone().addScaledVector(d, -(Math.min(W.tip * 0.8, 0.2) + 0.03 + 0.12 * away + 0.1 * cut));
      const h = gripOn(grip, d, this.arm.r.upper.getWorldPosition(_a).clone()); out.r = palmOn(1, grip.clone().addScaledVector(h.n, -W.r), h.f, h.n, HAND_POSES.grip, 1, gripAlong(W.r)); out.r.firm = T.t > T.g; this.barAt = { p: grip, n: new THREE.Vector3().crossVectors(d, h.out), d, out: h.out };
    } else { const [f, m] = turned(1, G.rf, G.rn); out.r = palmOn(1, homeR.lerp(G.r, u), f, m, hand, 1, 0.075); out.r.bent = bent * u; out.r.elbow = elbow; out.r.firm = u >= 1; }
    const [lf, ln] = turned(-1, G.lf, G.ln); out.l = palmOn(-1, homeL.lerp(G.l, u), lf, ln, left, 1, 0.085); out.l.firm = u >= 1; out.l.bent = 0.6 * u; out.l.elbow = dir(-1, -0.4, 0.15);
    T.last = { r: G.r, l: G.l, rf: G.rf, rn: G.rn, lf: G.lf, ln: G.ln }; return out;
  }
  /** A chest's lid (D-156, src/chests.js). Up: the fingers of both hands under its front edge, and with it until it goes over by itself. Down: both hands on top of the edge, and off it before it drops. */
  lidGoals(player, out, { frame, at, palmOn, dirn }) {
    const G = player.chests.hold(), V = frame(0), s = Math.sin(G.yaw), k = Math.cos(G.yaw), Rt = new THREE.Vector3(k, 0, -s), back = new THREE.Vector3(-s, 0, -k), a = G.a, along = back.clone().multiplyScalar(-Math.cos(a)).addScaledVector(UP, Math.sin(a)), top = back.clone().multiplyScalar(Math.sin(a)).addScaledVector(UP, Math.cos(a));      // (along: from its hinge to its front edge; top: out of the top of it)
    for (const sg of [-1, 1]) {
      const p = (sg < 0 ? G.l : G.r).clone(), rest = at(V, sg * 0.24, -0.62, 0.22);
      // (Under the edge the palm is turned up and to the chest; on it, down and to the chest.)
      const f = G.open ? along.clone().multiplyScalar(-1).addScaledVector(top, 0.12).normalize() : along.clone().multiplyScalar(-0.75).addScaledVector(back, 0.65).normalize(), n = G.open ? top.clone().addScaledVector(along, -0.2).normalize() : top.clone().multiplyScalar(-0.5).addScaledVector(along, -0.75).normalize();
      if (G.open) p.addScaledVector(along, -0.005).addScaledVector(top, -0.024); else p.addScaledVector(along, 0.014).addScaledVector(top, 0.09);
      p.addScaledVector(Rt, 0); out[sg < 0 ? 'l' : 'r'] = palmOn(sg, rest.lerp(p, G.w), f, n, 'cup', 1, G.open ? 0.1 : 0.085);
    }
    return out;
  }
  /**
   * At a lock (D-158, src/locks.js): the pick between the finger and thumb of your right hand, out past the ends of them; the bent bar in your left, held by its end. Each hand comes to
   * the thing it holds from its own side (`way`: how its fingers point, across, up and ahead). The right goes down out of sight for another pick when one has broken.
   */
  lockGoals(player, out, { frame, at }) {
    const H = this.lockAt = player.locks.hold(), V = frame(0.5), up = smooth(0, 1, H.w), hold = (sg, point, D, lie, way) => {
      const A = this.arm[sg < 0 ? 'l' : 'r'], k = A.size || this.scale, m = (v) => new THREE.Vector3(v[0] * sg, v[1], v[2]), t = m(lie).normalize(), y = new THREE.Vector3(0, 1, 0), yp = y.clone().addScaledVector(t, -t.y).normalize(), y1 = way.clone().addScaledVector(D, -way.dot(D)).normalize();
      const L = new THREE.Matrix4().makeBasis(t, yp, new THREE.Vector3().crossVectors(t, yp)).transpose(), W = new THREE.Matrix4().makeBasis(D, y1, new THREE.Vector3().crossVectors(D, y1)).multiply(L), turn = (v) => v.applyMatrix4(W);
      return { p: point.clone().sub(turn(m(PINCH.at)).multiplyScalar(k)), f: turn(new THREE.Vector3(0, 1, 0)), n: turn(new THREE.Vector3(0, 0, 1)), hand: 'pinch', w: 1, firm: true };
    };
    const R = at(V, 0.2, -0.44, 0.2).lerp(H.keep, up * (1 - H.away)), L = at(V, -0.2, -0.44, 0.2).lerp(H.bar, up);
    const W0 = frame(0), way = (x, y, z) => new THREE.Vector3().addScaledVector(W0.R, x).addScaledVector(UP, y).addScaledVector(W0.F, z);
    out.r = hold(1, R, H.A.clone().negate(), PINCH.on, way(-0.12, -0.12, 1)); out.l = hold(-1, L, H.Bo.clone().negate(), PINCH.side, way(0.25, 0.1, 1)); H.goR = R.clone().sub(H.keep); H.goL = L.clone().sub(H.bar); return out;
  }
  /** The tools, where the hands really have them. */
  lockShown(player, goals) {
    const H = player.atLock && this.lockAt; if (!H) { this.lockAt = null; return; } if (!goals.l || !goals.r) return;
    player.locks.place(H, H.goL.add(this.arm.l.hand.getWorldPosition(_b).sub(goals.l.p)), H.goR.add(this.arm.r.hand.getWorldPosition(_a).sub(goals.r.p)));
  }
  /** Filling a lantern (D-152, src/oil.js): it hangs from your left hand by its wire, and the can in your right is tipped over it, its spout at the top of the lamp. */
  fillGoals(player, out, { frame, at, palmOn }) {
    const X = player.filling, V = frame(0.55), S = this.scale, t = X.t, go = smooth(0, 0.5, t), tip = smooth(0.55, 1.05, t) * (1 - smooth(0.88, 1, X.u)), leave = smooth(0.94, 1, X.u), sway = 0.004 * Math.sin(t * 3.1);
    // The lantern's own middle of the wire, under the fist.
    const L = at(V, -0.1 + sway, -0.13 - 0.3 * (1 - go) - 0.25 * leave, 0.4 * S), U = UP.clone(), lamp = L.clone().addScaledVector(U, -0.29), mouth = lamp.clone().addScaledVector(U, 0.238).addScaledVector(V.R, 0.022);
    out.l = palmOn(-1, L.clone().addScaledVector(U, 0.004), V.F.clone().addScaledVector(V.R, 0.45).normalize(), U.clone().negate(), 'hook', 1, 0.088);
    // The can: turned over about the line ahead of you, so that the end of its spout stays at the mouth of the lamp.
    const a = 1.18 * tip, c = Math.cos(a), s = Math.sin(a), X1 = V.R.clone().multiplyScalar(c).addScaledVector(U, s), Y1 = V.R.clone().multiplyScalar(-s).addScaledVector(U, c), Z1 = new THREE.Vector3().crossVectors(X1, Y1), spout = [-0.08, 0.19];
    const far = at(V, 0.2, -0.16 - 0.3 * (1 - go) - 0.25 * leave, 0.42 * S), near = mouth.clone().addScaledVector(U, 0.012).addScaledVector(X1, -spout[0]).addScaledVector(Y1, -spout[1]), P = far.clone().addScaledVector(U, -0.1).lerp(near, smooth(0.3, 0.75, t) * (1 - leave));
    // (Your right hand is under its far side and round it.)
    const n = X1.clone().negate(), f = Z1.clone().negate().addScaledVector(Y1, -0.25).normalize(), G = P.clone().addScaledVector(X1, 0.08).addScaledVector(Y1, 0.045).addScaledVector(Z1, 0.02);
    out.r = palmOn(1, G, f, n, 'cup', 1, 0.09); this.fillAt = { lamp, L, V, P, X1, Y1, Z1 }; return out;
  }
  /** The lantern and the can, where the hands really have them. */
  fillShown(player, goals) {
    const g = player.filling && this.fillAt; if (!g) { if (this.fillObj) for (const o of this.fillObj) o.visible = false; if (!player.filling) this.fillAt = null; return; }
    if (!this.fillObj) { this.fillObj = ['lantern', 'lamp_oil'].map((k) => { const m = tableware(k).mesh, w = new THREE.Group(); m.children[0].position.set(0, 0, 0); w.add(m); w.matrixAutoUpdate = false; w.traverse((o) => { o.frustumCulled = false; }); this.scene.add(w); return w; }); }
    const l = this.arm.l.hand.getWorldPosition(_b).sub(goals.l.p), r = this.arm.r.hand.getWorldPosition(_a).sub(goals.r.p), [A, B] = this.fillObj;
    A.matrix.makeBasis(g.V.R, UP, new THREE.Vector3().crossVectors(g.V.R, UP)).setPosition(g.lamp.clone().add(l)); B.matrix.makeBasis(g.X1, g.Y1, g.Z1).setPosition(g.P.clone().add(r)); for (const o of [A, B]) { o.matrixWorldNeedsUpdate = true; o.visible = true; }
  }
  /**
   * Eating and drinking (D-155, src/eat.js). A loaf or a fish in both hands, brought up to your mouth and bitten; a pie or a bowl with a spoon in the right, from the food to
   * your mouth and back; a bottle by its body, tipped up over you. Your mouth is just under the view, so what goes to it goes out at the foot of the picture.
   */
  eatGoals(player, out, { frame, at, palmOn, dirn }) {
    const X = player.eating, V = frame(0.8), S = this.scale, H = X.how, u = X.u, low = -0.34 * (1 - smooth(0, 1, X.on)), chew = 0.004 * Math.sin(X.t * 13) * smooth(0.55, 0.7, u) * (1 - smooth(0.9, 1, u));
    if (H === 'bite') {
      // Up to the mouth, a tug at it, and down again while you chew.
      const long = { loaf: 0.118, fresh_fish: 0.12, salted_fish: 0.105, smoked_fish: 0.07 }[X.kind], loaf = X.kind === 'loaf', up = smooth(0, 0.34, u) * (1 - smooth(0.5, 0.8, u)), tug = smooth(0.4, 0.46, u) * (1 - smooth(0.46, 0.62, u));
      const C = at(V, 0.005, (loaf ? -0.27 + 0.085 * up : -0.215 + 0.085 * up) - 0.02 * tug + low + chew, (0.43 - 0.215 * up + 0.03 * tug) * S), tilt = loaf ? 0.25 + 0.75 * up : 0.95 - 0.15 * up, c = Math.cos(tilt), s = Math.sin(tilt);
      // (A loaf with its top turned to you, bitten on the near side; a fish across you, its flank to your eyes and its back to your mouth, its head to the left.)
      const X1 = loaf ? V.R.clone().negate() : V.R.clone(), Z1 = V.F.clone().multiplyScalar(c).addScaledVector(V.U, s), Y1 = new THREE.Vector3().crossVectors(Z1, X1);
      const mid = loaf ? 0.035 : 0;
      for (const sg of [-1, 1]) {
        const side = V.R.clone().multiplyScalar(sg), g = C.clone().addScaledVector(side, long).addScaledVector(Y1, mid).addScaledVector(Z1, loaf ? 0.012 : 0.004), n = loaf ? side.clone().multiplyScalar(-0.86).addScaledVector(Y1, 0.5).normalize() : side.clone().multiplyScalar(-0.3).addScaledVector(Y1, -0.95).normalize(), f = loaf ? Z1.clone().addScaledVector(side, -0.12).normalize() : Z1.clone().multiplyScalar(0.6).addScaledVector(side, -0.72).normalize();
        out[sg < 0 ? 'l' : 'r'] = palmOn(sg, loaf ? g : g.addScaledVector(Y1, 0.016), f, n, loaf ? 'cup' : 'grip', 1, loaf ? 0.09 : 0.08);
      }
      this.eatAt = { C, X1, Y1, Z1, base: loaf ? 0.05 : X.kind === 'fresh_fish' ? 0.03 : 0.012 }; return out;
    }
    if (H === 'spoon') {
      // The tin in your left hand, or the bowl on the bar with your left hand to the side of it.
      const bar = !!X.at, F0 = frame(0), B = bar ? new THREE.Vector3(X.at.x, X.at.y + (0.06 * (X.on < 1 && X.t < 1 ? 1 - smooth(0, 0.8, X.on) : 0)), X.at.z)  : at(V, -0.075, -0.255 + low, 0.4 * S), up = bar ? UP.clone() : V.U.clone(), fr = bar ? F0.F.clone() : new THREE.Vector3().crossVectors(up, V.R).normalize(), deep = bar ? 0.046 : 0.04;
      out.l = bar ? palmOn(-1, B.clone().addScaledVector(F0.R, -0.074).addScaledVector(UP, 0.034), F0.F.clone().addScaledVector(F0.R, 0.25).normalize(), F0.R.clone().addScaledVector(UP, 0.25).normalize(), 'cup', 1, 0.09)
        : palmOn(-1, B.clone().addScaledVector(up, 0.002).addScaledVector(V.R, -0.012), V.F.clone().addScaledVector(V.R, 0.35).normalize(), up.clone(), 'cup', 1, 0.095);
      // The spoon: down into it, up to the mouth, a moment there, and back.
      const lift = smooth(0.26, 0.5, u) * (1 - smooth(0.68, 0.95, u)), dig = smooth(0.02, 0.14, u) * (1 - smooth(0.18, 0.3, u)), D = B.clone().addScaledVector(up, deep + 0.03 - 0.034 * dig).addScaledVector(fr, 0.018 - 0.03 * dig).addScaledVector(bar ? F0.R : V.R, 0.012), M = at(V, 0.01, -0.105, 0.155 * S), P = D.lerp(M, lift).addScaledVector(V.U, 0.035 * Math.sin(lift * Math.PI) + (bar ? 0 : 0) + low * 0.4);
      const h0 = dirn(V, 0.62, 0.7, -0.35), h1 = dirn(V, 0.72, -0.32, 0.62), Hd = h0.lerp(h1, smooth(0.15, 0.85, lift)).normalize(), G = P.clone().addScaledVector(Hd, 0.125);
      // (Its bowl is level when there is something in it.)
      const Zs = UP.clone().addScaledVector(Hd, -Hd.y).normalize(), Xs = new THREE.Vector3().crossVectors(Hd, Zs).normalize();
      const fd = new THREE.Vector3().crossVectors(Hd, V.R).normalize(); if (fd.dot(V.F) < 0) fd.negate(); fd.addScaledVector(V.R, -0.55).normalize(); const nn = V.R.clone().multiplyScalar(-0.8).addScaledVector(UP, -0.4).normalize();
      out.r = palmOn(1, G, fd, nn, 'grip', 1, 0.08); out.r.bent = 0.4; out.r.elbow = dirn(V, 0.8, -1, 0.1);
      this.eatAt = { C: B, X1: bar ? F0.R.clone().negate() : V.R.clone().negate(), Y1: up, Z1: bar ? F0.F.clone() : fr, base: 0, bar, spoon: { P, Xs, Hd, Zs } }; return out;
    }
    // Drinking: the cork out first, with your left hand; then its neck to your mouth, and the bottle tipped up over it.
    const up = smooth(0, 0.3, u) * (1 - smooth(0.68, 0.95, u)), gulp = up > 0.9 ? 0.006 * Math.sin(X.t * 11) : 0, far = at(V, 0.1, -0.36 + low, 0.42 * S), axis0 = UP.clone().addScaledVector(V.R, -0.12).normalize(), axis1 = dirn(V, -0.1, -0.42 + gulp * 6, -0.9), Yb = axis0.clone().lerp(axis1, up).normalize(), neck = at(V, 0.012, -0.085, 0.115 * S);
    const foot = far.lerp(neck.clone().addScaledVector(Yb, -0.284), smooth(0, 1, up)).addScaledVector(V.F, 0.06 * Math.sin(up * Math.PI)), Rb = V.R.clone().addScaledVector(Yb, -V.R.dot(Yb)).normalize(), Fb = new THREE.Vector3().crossVectors(Rb, Yb);       // (Fb is toward you with the bottle upright)
    const G = foot.clone().addScaledVector(Yb, 0.095); out.r = palmOn(1, G.clone().addScaledVector(Rb, 0.036), Fb.clone().negate().addScaledVector(Yb, 0.12).normalize(), Rb.clone().negate(), 'grip', 1, gripAlong(0.036));
    const k = X.cork, cork = foot.clone().addScaledVector(Yb, 0.3 + 0.12 * smooth(0.86, 1, k)).addScaledVector(V.R, -0.1 * smooth(0.9, 1, k)); if (X.t < 1.25) { const w = smooth(0, 0.35, k), away = smooth(0.95, 1.25, X.t), p = at(V, -0.28, -0.4, 0.3).lerp(cork, w * (1 - away)); out.l = palmOn(-1, p.addScaledVector(UP, 0.012), dirn(V, 0.75, -0.05, 0.5), new THREE.Vector3(0, -1, 0).addScaledVector(V.R, 0.35).normalize(), 'grip', 1, 0.085); }
    this.eatAt = { C: foot, X1: Rb, Y1: Yb, Z1: Fb, base: 0 }; return out;
  }
  /**
   * Sitting in the tub (D-160): the sitting pose is for a chair, so your back is laid against its end and your legs along it, your knees up out of the water and a little apart.
   * (Each bone is turned from where the clip has it to where it should point; undone before the clips are played on, as your back is.)
   */
  tubbed(spot) {
    const B = this.bones, sy = Math.sin(spot.yaw), cy = Math.cos(spot.yaw), dir = (v, sg) => new THREE.Vector3(sy * v[0] + cy * sg * v[2], v[1], cy * v[0] - sy * sg * v[2]).normalize(); this.raised ??= []; this.person.obj.updateMatrixWorld(true);
    const aim = (name, kid, to) => { const b = B[name], k = B[kid]; if (!b || !k) return; const a = b.getWorldPosition(new THREE.Vector3()), from = k.getWorldPosition(new THREE.Vector3()).sub(a).normalize(); this.raised.push([b, b.quaternion.clone()]); b.parent.getWorldQuaternion(_q1); _q2.setFromUnitVectors(from, to); b.quaternion.premultiply(_q1.clone().invert().multiply(_q2).multiply(_q1)); b.updateMatrixWorld(true); };
    const lay = B.spine_01; if (lay) { this.raised.push([lay, lay.quaternion.clone()]); lay.parent.getWorldQuaternion(_q1); _q2.setFromAxisAngle(new THREE.Vector3(cy, 0, -sy), -0.16); lay.quaternion.premultiply(_q1.clone().invert().multiply(_q2).multiply(_q1)); lay.updateMatrixWorld(true); }
    for (const [s, sg] of [['l', 1], ['r', -1]]) { aim(`thigh_${s}`, `calf_${s}`, dir(TUBBED.thigh, sg)); aim(`calf_${s}`, `foot_${s}`, dir(TUBBED.calf, sg)); aim(`foot_${s}`, `ball_${s}`, dir(TUBBED.foot, sg)); }
  }
  /**
   * Washing (D-160, src/washing.js `hold`). At a pump: your right hand on its handle, your left cupped under the spout, then both rubbed together in the water, and up over your face.
   * At a basin the same without the handle. In a tub: one hand along the other arm, held out over the water, then the other way about, then your face. Clothes: both hands on them, one
   * holding them and the other rubbing it against them on the tub's near side.
   */
  washGoals(player, out, { frame, at, palmOn, dirn }) {
    const H = player.washer?.hold(); if (!H) return out; const V = frame(0), L = frame(1), up = (x, y, z) => at(L, x, y, z);
    // (Over your face: both palms to it, fingers up, rubbed up and down; what there is to see is the heels of your hands and your wrists.)
    const face = (sg, t) => palmOn(sg, up(sg * 0.056, -0.1 + 0.028 * Math.sin(t * 9 + (sg > 0 ? 0.5 : 0)), 0.165), dirn(L, -sg * 0.24, 1, 0.1), dirn(L, -sg * 0.28, 0.1, -1), 'cup', 1, 0.1);
    const mix = (a, b, k) => { if (k <= 0) return a; if (k >= 1) return b; return { p: a.p.clone().lerp(b.p, k), f: a.f.clone().lerp(b.f, k).normalize(), n: a.n.clone().lerp(b.n, k).normalize(), hand: k > 0.5 ? b.hand : a.hand, w: a.w + (b.w - a.w) * k }; };
    if (H.kind === 'bath') {
      const s = H.side || 1, arm = (sg) => { const out0 = sg === -H.side; return out0; }, C = (x, y, z) => { const q = at(V, x, 0, z); q.y = H.y + y; return q; };
      const held = (sg) => palmOn(sg, C(sg * 0.1 - sg * 0.02, 0.13, 0.5), dirn(V, -sg * 0.42, 0.06, 1), dirn(V, 0, -1, 0.05), 'relaxed', 1, 0.075);      // (the arm being washed: out ahead over the water)
      const rub = 0.5 - 0.5 * Math.cos(H.t * 4.6), other = -s; void arm;
      if (H.side) {
        // (The other hand lies over it and goes up and down it, from the wrist toward the elbow, which hangs a little under the line to the shoulder.)
        const A = this.arm[other < 0 ? 'l' : 'r'], g = held(other), w = g.p.clone(), ax = A.upper.getWorldPosition(new THREE.Vector3()).sub(w).normalize().addScaledVector(UP, -0.42).normalize(), p = w.addScaledVector(ax, 0.01 + 0.13 * rub), n = new THREE.Vector3(0, -1, 0).addScaledVector(V.R, -s * 0.35); n.addScaledVector(ax, -n.dot(ax)).normalize();
        const f = V.R.clone().multiplyScalar(-s).addScaledVector(V.F, 0.5); f.addScaledVector(n, -f.dot(n)).normalize(); out[other < 0 ? 'l' : 'r'] = g; const k = Math.min(1, H.t / 0.5); out[s < 0 ? 'l' : 'r'] = { ...palmOn(s, p.addScaledVector(n, -0.047), f, n, 'cup', k, 0.085) }; this.washAt = p.clone(); return out;
      }
      for (const sg of [-1, 1]) out[sg < 0 ? 'l' : 'r'] = mix(palmOn(sg, C(sg * 0.13, 0.015, 0.36), dirn(V, -sg * 0.35, -0.05, 1), dirn(V, -sg * 0.3, 1, 0), 'cup', 1, 0.075), face(sg, H.t), H.face); return out;
    }
    if (H.kind === 'clothes') {
      const C = H.at, r = H.rub - 0.5; out.l = palmOn(-1, C.clone().addScaledVector(V.R, -0.1).addScaledVector(UP, 0.035), dirn(V, 0.45, -0.1, 0.9), dirn(V, 0.15, -1, 0), 'cup', H.w, 0.085);
      out.r = palmOn(1, C.clone().addScaledVector(V.R, 0.07 - 0.1 * r).addScaledVector(V.F, 0.085 * r).addScaledVector(UP, 0.045), dirn(V, -0.55, -0.1, 0.85), dirn(V, -0.15, -1, 0), 'cup', H.w, 0.085); return out;
    }
    const t = H.t, slide = 0.03 * Math.sin(t * 12), turn = 0.35 * Math.sin(t * 5.3);
    // (Palm to palm in the water, each across the other, slid along and turned about.)
    const rub = (sg) => { const f = dirn(V, -sg * 0.62, -0.1 + sg * 0.05, 0.78), n = dirn(V, -sg * 0.85, sg * (0.25 + 0.3 * turn), -0.4); return palmOn(sg, H.rub.clone().addScaledVector(f, sg * slide).addScaledVector(UP, sg * 0.004), f, n, 'cup', H.on, 0.1); };
    out.l = rub(-1); out.r = rub(1);
    if (H.handle && H.both < 1) {
      // (Over the end of the handle, its line across your palm, and with it down and up.)
      const D = H.handle.way.clone().normalize(), n = UP.clone().negate().addScaledVector(D, D.y).normalize(), f = new THREE.Vector3().crossVectors(D, n).normalize(); if (f.dot(V.F) < 0) f.negate(); const g = palmOn(1, H.handle.p.clone().addScaledVector(n, -0.016), f, n, 'grip', H.on, 0.09); out.r = mix(g, out.r, H.both);
      const c = palmOn(-1, H.rub.clone().addScaledVector(V.R, -0.012).addScaledVector(UP, -0.05), dirn(V, 0.5, 0.05, 0.85), dirn(V, 0.1, 1, -0.1), 'cup', H.on, 0.085); out.l = mix(c, out.l, H.both);
    }
    if (H.face > 0) { out.l = mix(out.l, face(-1, t), H.face); out.r = mix(out.r, face(1, t), H.face); } return out;
  }
  /** Down on the other knee (D-161): the clip kneels on the right one; each leg is laid as the other was, seen in a mirror, so that it is the right one that is up in front of you. */
  otherKnee({ rx, rz, k }) {
    const B = this.bones, X = new THREE.Vector3(rx, 0, rz), g = (b) => b.getWorldPosition(new THREE.Vector3()), pairs = [['thigh', 'calf'], ['calf', 'foot'], ['foot', 'ball']], was = {}; this.raised ??= []; if (!B.ball_l || !B.ball_r) return;
    for (const s of ['l', 'r']) was[s] = pairs.map(([a, b]) => { const d = g(B[`${b}_${s}`]).sub(g(B[`${a}_${s}`])).normalize(); return d.addScaledVector(X, -2 * d.dot(X)); });
    for (const s of ['l', 'r']) pairs.forEach(([a, b], i) => { const bone = B[`${a}_${s}`], from = g(B[`${b}_${s}`]).sub(g(bone)).normalize(), to = from.clone().lerp(was[s === 'l' ? 'r' : 'l'][i], k).normalize(); this.raised.push([bone, bone.quaternion.clone()]); bone.parent.getWorldQuaternion(_q1); _q2.setFromUnitVectors(from, to); bone.quaternion.premultiply(_q1.clone().invert().multiply(_q2).multiply(_q1)); bone.updateMatrixWorld(true); });
  }
  /** Nola's Trick (D-161): your right foot goes round behind theirs and hooks it back to you, as your hand goes to their chest. (Each bone turned from where the clip has it; undone before the clips are played on.) */
  legOut(T, { fx, fz, rx, rz, feetY }) {
    const B = this.bones, th = B.thigh_r, ca = B.calf_r, ft = B.foot_r; if (!th || !ca || !ft) return; this.raised ??= []; const u = T.t / TRIP.secs, w = smooth(0, 0.3, u) * (1 - smooth(0.72, 1, u)), hook = smooth(0.3, 0.6, u), o = T.who.obj.position, H = th.getWorldPosition(new THREE.Vector3()), K = ca.getWorldPosition(new THREE.Vector3()), F = ft.getWorldPosition(new THREE.Vector3());
    const d = Math.min(1.2, Math.hypot(o.x - H.x, o.z - H.z)), ahead = d + 0.06 - 0.34 * hook, side = 0.2 * (1 - hook) - 0.02, P = new THREE.Vector3(H.x + fx * ahead + rx * (side - 0.1), feetY + 0.11 + 0.1 * Math.sin(Math.PI * Math.min(1, u / 0.45)), H.z + fz * ahead + rz * (side - 0.1)).lerp(F, 1 - w);
    // (It stays by the ground: too far off to reach, it falls short, and does not go up.)
    const l1 = K.distanceTo(H), l2 = F.distanceTo(K), to = P.sub(H), far = Math.sqrt(Math.max(0.01, ((l1 + l2) * 0.995) ** 2 - to.y * to.y)), flat = Math.hypot(to.x, to.z); if (flat > far) { to.x *= far / flat; to.z *= far / flat; } const D = Math.min(to.length(), (l1 + l2) * 0.998); to.normalize(); const along = (l1 * l1 - l2 * l2 + D * D) / (2 * D), out = Math.sqrt(Math.max(0, l1 * l1 - along * along)), pole = new THREE.Vector3(fx, 0.25, fz); pole.addScaledVector(to, -pole.dot(to)).normalize();
    const knee = H.clone().addScaledVector(to, along).addScaledVector(pole, out), end = H.clone().addScaledVector(to, D), swing = (b, from, want) => { this.raised.push([b, b.quaternion.clone()]); b.parent.getWorldQuaternion(_q1); _q2.setFromUnitVectors(from.normalize(), want.normalize()); b.quaternion.premultiply(_q1.clone().invert().multiply(_q2).multiply(_q1)); b.updateMatrixWorld(true); };
    swing(th, K.clone().sub(H), knee.clone().sub(H)); const K2 = ca.getWorldPosition(new THREE.Vector3()), F2 = ft.getWorldPosition(new THREE.Vector3()); swing(ca, F2.sub(K2), end.sub(K2));
  }
  tripGoals(player, out, { frame, at, palmOn, dirn }, push = 1) {
    const T = player.tripping, V = frame(0), u = T.t / TRIP.secs, w = smooth(0, 0.28, u) * (1 - smooth(0.7, 1, u)), n = T.who, o = n.obj.position, c = new THREE.Vector3(o.x, o.y + 1.24 * (n.scale || 1), o.z).addScaledVector(V.F, -0.16), home = at(V, 0.2 * push, -0.3, 0.32), to = home.lerp(c.addScaledVector(V.R, 0.1 * push), w);
    out[push > 0 ? 'r' : 'l'] = palmOn(push, to, dirn(V, -0.15 * push, 0.75, 0.6), dirn(V, -0.05 * push, -0.1, 1), 'press', 1); if (push > 0) out.l = palmOn(-1, at(V, -0.2, -0.3, 0.32).lerp(at(V, -0.17, -0.24, 0.4), w), dirn(V, 0.2, 0.6, 0.75), dirn(V, 0.5, -0.4, 0.6), 'fist', 1); return out;
  }
  /**
   * Bandaging yourself (D-161, src/bindup.js). An arm: it is held across in front of you, and the other hand takes the roll over it, round under it and over again, going up it from the wrist. A leg:
   * one hand flat on your thigh, holding the end down, and the other over it from side to side.
   */
  bindGoals(player, out, { frame, at, palmOn, dirn }) {
    const X = player.binding, S = this.scale, sb = X.side, so = -sb, key = (sg) => (sg < 0 ? 'l' : 'r'), on = smooth(0, 0.45, X.t) * (1 - smooth(X.dur - 0.3, X.dur, X.t)), th = Math.max(0, X.t - 0.5) * 5.4;
    if (X.leg) {
      const V = frame(0), a = this.bones[`thigh_${key(sb)}`].getWorldPosition(new THREE.Vector3()), b = this.bones[`calf_${key(sb)}`].getWorldPosition(new THREE.Vector3()), ax = b.clone().sub(a).normalize(), C = a.clone().lerp(b, 0.7 - 0.08 * X.u), top = UP.clone().addScaledVector(ax, -ax.y).normalize(), side = new THREE.Vector3().crossVectors(ax, top).normalize(); if (side.dot(V.R) < 0) side.negate();
      const R = 0.098 * S, x = Math.cos(th), y = Math.abs(Math.sin(th)), hold = C.clone().addScaledVector(top, R + 0.012).addScaledVector(ax, -0.07).addScaledVector(side, -so * 0.02);
      out[key(sb)] = palmOn(sb, hold, ax.clone().addScaledVector(side, so * 0.55).normalize(), top.clone().negate(), 'flat', on > 0.02 ? 1 : 0, 0.08);
      const p = C.clone().addScaledVector(side, x * (R + 0.05)).addScaledVector(top, 0.02 + y * (R + 0.045)), n = side.clone().multiplyScalar(-x * 0.85).addScaledVector(top, -0.3 - 0.6 * y).normalize(); out[key(so)] = palmOn(so, p, ax.clone().addScaledVector(side, -so * 0.35).normalize(), n, 'grip', on > 0.02 ? 1 : 0, 0.07);
      this.rollAt = { p: p.clone().addScaledVector(n, 0.02), along: ax, spin: th * 3, from: C.clone().addScaledVector(side, x * R).addScaledVector(top, y * R * 0.9) }; return out;
    }
    const V = frame(0.75), low = -0.3 * (1 - on), c = at(V, so * 0.13, -0.15 + low, 0.43 * S), f = dirn(V, so * 0.9, 0.16, 0.42), g = palmOn(sb, c, f, dirn(V, 0, -0.62, -0.78), 'fist', 1, 0.07); out[key(sb)] = g;
    // (Round it: a little past the wrist to begin with, and toward the elbow. The palm is always to the sleeve; under it and behind it the roll is passed along by the fingers.)
    const ax = f.clone().negate(), C = g.p.clone().addScaledVector(ax, (0.055 + 0.085 * X.u) * S), u1 = UP.clone().addScaledVector(ax, -ax.y).normalize(), u2 = new THREE.Vector3().crossVectors(ax, u1).normalize(); if (u2.dot(V.F) < 0) u2.negate();
    const cs = Math.cos(th), sn = Math.sin(th), R = (0.088 - 0.012 * cs) * S, p = C.clone().addScaledVector(u1, cs * R * (cs < 0 ? 0.92 : 1)).addScaledVector(u2, -sn * R * 0.95), inn = C.clone().sub(p).normalize(), n = inn.clone().multiplyScalar(0.8).addScaledVector(u1, -0.35).normalize();
    const fd = V.F.clone().multiplyScalar(0.8).addScaledVector(V.R, -so * 0.5).addScaledVector(UP, 0.25).normalize(); out[key(so)] = palmOn(so, p, fd, n, 'grip', on > 0.02 ? 1 : 0, 0.075); out[key(so)].bent = 0.5; out[key(so)].elbow = dirn(V, so * 0.8, -0.9, -0.1);
    this.rollAt = { p: p.clone().addScaledVector(n, 0.018), along: ax, spin: th * 3, from: C.clone().addScaledVector(u1, cs * 0.046 * S).addScaledVector(u2, -sn * 0.046 * S) }; return out;
  }
  /** The length of cloth between the roll and what it is going round. */
  ribbon(T) {
    const M = (this.strip ??= (() => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0xc9ba99 })); m.name = 'bandage strip'; m.frustumCulled = false; this.scene.add(m); return m; })()), d = _a.copy(T.p).sub(T.from), l = d.length(); if (l < 0.01) { M.visible = false; return; }
    M.visible = true; const y = d.normalize(), x = T.along.clone().addScaledVector(y, -T.along.dot(y)).normalize(), z = new THREE.Vector3().crossVectors(x, y); M.quaternion.setFromRotationMatrix(_gm.makeBasis(x, y, z)); M.position.copy(T.from).addScaledVector(y, l / 2); M.scale.set(0.05, l, 0.002);
  }
  /** A bandage on one of your own limbs, in the paint of what you have on (src/blood.js `wrapThing`). */
  bandage(limb) {
    const s = limb.startsWith('left') ? 'l' : 'r', arm = limb.endsWith('Arm'), a = this.bones?.[arm ? `lowerarm_${s}` : `thigh_${s}`], b = this.bones?.[arm ? `hand_${s}` : `calf_${s}`], mesh = this.person?.body; if (!a || !b || !mesh) return null; this.person.obj.updateMatrixWorld(true);
    const A = a.getWorldPosition(new THREE.Vector3()), B = b.getWorldPosition(new THREE.Vector3()); return wrapThing(mesh, A.clone().lerp(B, arm ? 0.62 : 0.66), { r: (arm ? 0.11 : 0.16) * this.scale, w: (arm ? 0.056 : 0.07) * this.scale, line: B.sub(A).normalize() });
  }
  /** Being sick (D-159, src/sick.js): a hand on each leg just over the knee, its fingers down and in, your weight on them. */
  sickGoals(player, out, { fx, fz, rx, rz, palmOn }) {
    for (const [s, sg] of [['l', -1], ['r', 1]]) {
      const th = this.bones[`thigh_${s}`], ca = this.bones[`calf_${s}`]; if (!th || !ca) return out; const a = th.getWorldPosition(new THREE.Vector3()), b = ca.getWorldPosition(new THREE.Vector3()), along = b.clone().sub(a).normalize();
      const n = new THREE.Vector3(-fx, -0.55, -fz); n.addScaledVector(along, -n.dot(along)).normalize(); const f = along.clone().addScaledVector(new THREE.Vector3(rx, 0, rz), -sg * 0.4).addScaledVector(n, 0.3).normalize();
      out[s] = palmOn(sg, b.lerp(a, 0.1).addScaledVector(n, -0.098 * this.scale), f, n, 'cup', 1, 0.07); out[s].bent = 0.5; out[s].elbow = new THREE.Vector3(rx * sg, 0.1, rz * sg).addScaledVector(new THREE.Vector3(fx, 0, fz), -0.3).normalize();
    }
    return out;
  }
  /** What you are eating, where your hands really have it, with the bites that are gone out of it. */
  eatShown(player, goals) {
    const X = player.eating, g = X && this.eatAt; if (!g) { if (this.eatObj) for (const o of Object.values(this.eatObj)) o.visible = false; if (!X) this.eatAt = null; return; }
    this.eatObj ??= {}; const n = X.kind === 'beer' ? (X.open ? 1 : 0) : X.bites, key = `${X.kind}${n}`, wrap = (m) => { m.matrixAutoUpdate = false; m.traverse((o) => { o.frustumCulled = false; o.castShadow = false; }); this.scene.add(m); return m; };
    for (const [k, o] of Object.entries(this.eatObj)) o.visible = k === key; const m = (this.eatObj[key] ??= wrap(FOOD[X.kind](n))); m.visible = true;
    // (Held: moved by as much as the hands fell short of where they were wanted.)
    const l = goals.l && this.arm.l.set !== false ? this.arm.l.hand.getWorldPosition(_b).sub(goals.l.p) : _b.set(0, 0, 0), r = goals.r ? this.arm.r.hand.getWorldPosition(_a).sub(goals.r.p) : _a.set(0, 0, 0), off = g.bar ? new THREE.Vector3() : X.how === 'bite' ? l.clone().add(r).multiplyScalar(0.5) : X.how === 'spoon' ? l.clone() : r.clone();
    m.matrix.makeBasis(g.X1, g.Y1, g.Z1).setPosition(g.C.clone().addScaledVector(g.Y1, -g.base).add(off)); m.matrixWorldNeedsUpdate = true;
    if (g.spoon) { const s = (this.eatObj.spoon ??= wrap(foodSpoon())); s.visible = true; for (const c of s.children) if (c.name.startsWith('load_')) c.visible = c.name === `load_${X.kind}` && X.u > 0.16 && X.u < EAT.at.spoon; s.matrix.makeBasis(g.spoon.Xs, g.spoon.Hd, g.spoon.Zs).setPosition(g.spoon.P.clone().add(r)); s.matrixWorldNeedsUpdate = true; }
  }
  /** Armor being fixed (D-148): off you and folded, on the flat of your left hand or on the workbench under it, and the right goes over it with the rag. */
  fixCloth(player, out, { frame, at, palmOn }) {
    const X = player.fixing, h = FOLDED[X.kind], S = this.scale; let R, U, F, C;
    if (X.bench) { const s = Math.sin(X.bench.yaw), c = Math.cos(X.bench.yaw); R = new THREE.Vector3(c, 0, -s); U = UP.clone(); F = new THREE.Vector3(-s, 0, -c); C = X.bench.at.clone().addScaledVector(U, h[1] + 0.003).addScaledVector(F, -0.02); }
    else { const V = frame(0.6), k = 0.36; R = V.R.clone(); U = V.U.clone().multiplyScalar(Math.cos(k)).addScaledVector(V.F, -Math.sin(k)).normalize(); F = new THREE.Vector3().crossVectors(U, R).normalize(); C = at(V, 0.0, -0.25 * S, (0.33 + h[2] * 0.45) * S); }
    out.l = X.bench ? palmOn(-1, C.clone().addScaledVector(U, h[1]).addScaledVector(R, -h[0] * 0.55), F.clone().addScaledVector(R, 0.3).normalize(), U.clone().negate(), HAND_POSES.relaxed, 1, 0.09)
      : palmOn(-1, C.clone().addScaledVector(U, -h[1]).addScaledVector(R, -h[0] * 0.2).addScaledVector(F, -h[2] * 0.25), F.clone().addScaledVector(R, 0.25).normalize(), U.clone(), HAND_POSES.tray, 1, 0.1);
    const u = (X.t / WEAR.stroke) % 1, there = u < 0.62 ? smooth(0, 0.62, u) : 1 - smooth(0.62, 1, u), lift = u < 0.62 ? 0 : Math.sin((u - 0.62) / 0.38 * Math.PI);
    const c = C.clone().addScaledVector(U, h[1] + 0.008 + 0.03 * lift).addScaledVector(R, h[0] * (-0.12 + 0.72 * there)).addScaledVector(F, h[2] * (0.15 - 0.35 * there)), n = U.clone().negate(), f = F.clone().addScaledVector(R, -0.35).normalize();
    out.r = palmOn(1, c.clone().addScaledVector(U, 0.012), f, n, (this.rubPose ??= mixPose(HAND_POSES.flat, HAND_POSES.relaxed, 0.3)), 1, 0.1);
    this.fixAt = { p: C, n: R, d: U, out: F.clone().negate(), c, f, lead: U }; return out;
  }
  /** The weapon in the left hand and what the right works it with, where the hands really are once the arms are solved. */
  fixShown(player, goals) {
    const X = player.fixing, g = X && this.fixAt; this.partShown(X); if (!g) { if (this.fixObj) { this.fixObj.visible = false; this.stone.visible = this.rag.visible = false; } return; }
    if (this.fixObj?.name !== X.kind) { this.fixObj?.removeFromParent(); this.fixObj = isGun(X.kind) ? gunAcross(X.kind) : isClothes(X.kind) ? foldedClothes(X.kind).mesh : weaponMesh(X.kind); this.fixObj.name = X.kind; this.fixObj.matrixAutoUpdate = false; this.fixObj.frustumCulled = false; this.scene.add(this.fixObj); }
    if (!this.stone) { const T = mendingTools(); this.stone = T.stone; this.rag = T.rag; this.scene.add(this.stone, this.rag); }
    const l = X.bench ? _b.set(0, 0, 0) : this.arm.l.hand.getWorldPosition(_b).sub(goals.l.p), r = this.arm.r.hand.getWorldPosition(_a).sub(goals.r.p), tool = X.rag ? this.rag : this.stone;
    this.fixObj.matrix.makeBasis(g.n, g.d, g.out).setPosition(g.p.clone().add(l)); this.fixObj.matrixWorldNeedsUpdate = true; this.fixObj.visible = true;
    this.stone.visible = !X.rag && !X.apart; this.rag.visible = X.rag; const z = g.f.clone().addScaledVector(g.lead, -g.f.dot(g.lead)).normalize(); _gm.makeBasis(new THREE.Vector3().crossVectors(g.lead, z), g.lead, z); tool.quaternion.setFromRotationMatrix(_gm); tool.position.copy(g.c).add(r);
  }
  /** A hand held in view with nothing to do: fists up (F), or low and swaying (the menu's "always"). */
  restHand(sg, frame, at, dirn) {
    const bob = Math.sin(this.phase + (sg > 0 ? 0 : Math.PI)), stride = Math.min(1, this.speed / 3.2);
    if (this.guard) {
      // Guard up: both forearms raised in front of your face, fists at your brow, elbows in.
      const V = frame(0.9);
      return { p: at(V, sg * 0.105, -0.045 + 0.004 * bob, 0.25), f: dirn(V, -sg * 0.1, 1, 0.12), n: dirn(V, -sg * 0.75, -0.2, -0.35), hand: 'fist' };
    }
    if (this.fists && this.charge > 0.02 && sg > 0) {
      // A heavy blow drawn back: the right fist cocked by the jaw, further the longer you hold.
      const V = frame(0.75), c = this.charge;
      return { p: at(V, 0.16 + 0.1 * c, -0.2 - 0.02 * c, 0.33 - 0.15 * c), f: dirn(V, -0.2, 0.62, 0.75), n: dirn(V, -0.55, -0.75, 0.1), hand: 'fist' };
    }
    if (this.fists && this.barHad && sg < 0) {
      // (The other hand while the right has the bar: low and out of its way, where it balances the swing. It was up in the bar's path, D-135.)
      const V = frame(0.75), A = this.act?.kind === 'punch' ? this.act : null, k = A ? Math.sin(Math.PI * Math.min(1, A.t)) : 0;
      return { p: at(V, -0.25 - 0.05 * k, -0.33 - 0.03 * k + 0.012 * bob, 0.34 - 0.08 * k), f: dirn(V, 0.25, 0.35, 0.9), n: dirn(V, 0.7, -0.6, 0.1), hand: 'fist' };
    }
    if (this.fists) {
      // (Knuckles up and forward, palms turned in and down: from your eyes you see the backs of your fists.)
      const V = frame(0.75), h = FIST.home[sg > 0 ? 'r' : 'l'], step = stride * 0.014;
      return { p: at(V, h[0], h[1] + 0.006 * bob + step * bob, h[2] - step * bob), f: dirn(V, -sg * 0.2, 0.62, 0.75), n: dirn(V, -sg * 0.55, -0.75, 0.1), hand: 'fist' };
    }
    const V = frame(0.6);
    return { p: at(V, sg * 0.22, -0.31 + 0.018 * bob * stride + 0.004 * bob, 0.38 + 0.03 * bob * stride), f: dirn(V, -sg * 0.1, 0.22, 1), n: dirn(V, -sg, -0.15, 0) };
  }

  /** Put one arm's hand at a goal (or let it go back to the clip), easing in and out. */
  solveArm(A, goal, dt, { fx, fz, rx, rz }) {
    const on = goal && goal.w !== 0;
    A.w += ((on ? 1 : 0) - A.w) * Math.min(1, dt * (on ? 14 : 9));
    A.upper.position.copy(A.rest);
    if (on) {
      const k = A.set && !goal.firm ? Math.min(1, dt * 22) : 1;    // follow the goal quickly, but never snap between jobs (a hand on a gun is firm: it does not trail)
      A.p.lerp(goal.p, k); A.f.lerp(goal.f, k).normalize(); A.n.lerp(goal.n, k).normalize(); A.set = true;
    }
    A.bent = goal?.bent || 0; if (A.bent) (A.elbow ??= new THREE.Vector3()).copy(goal.elbow);
    if (A.w < 0.004) { A.set = false; return; }
    placeArm(A, { fx, fz, rx, rz });                                // (shoulder, elbow, wrist: src/reach.js)
  }

  /** For tests and pictures: hold the action in progress at one moment (0..1 through it). */
  freeze(t) { if (this.act) { this.act.t = t; this.act.frozen = true; } }
  /** For tests: where each hand is on the screen (-1..1 each way; z < 1 in front of the camera) and how busy its arm is. */
  hands(camera) {
    const out = {};
    this.person?.obj.updateMatrixWorld(true);
    for (const s of ['l', 'r']) {
      const A = this.arm[s]; if (!A.hand) continue;
      const v = A.hand.getWorldPosition(new THREE.Vector3()), w = v.clone();
      v.project(camera);
      out[s] = { x: +v.x.toFixed(3), y: +v.y.toFixed(3), z: +v.z.toFixed(4), busy: +A.w.toFixed(2), at: w.toArray().map((n) => +n.toFixed(3)) };
    }
    return out;
  }
}

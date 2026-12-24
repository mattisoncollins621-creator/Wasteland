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
import { handMark } from './base.js';
import { makeHand, handsInfo, HAND_POSES, mixPose, gripAlong } from './hands.js';
import { PLAYER } from './config.js';
import { STROKE_REACH, twoHanded, CLIMB } from './player.js';
import { placeArm, SHRUG } from './reach.js';
import { BAR, barMesh } from './bar.js';
import { swingPose, readyPose, guardPose, gripOn, arc } from './blows.js';
import { gunMesh, gunInfo, gunTurn, gunTick, gunRounds, chamberAt, roundMesh } from './gun.js';

// The gun in your hand (step 5b, D-080), in the view's own right, up and forward (metres from your eyes): at the
// hip, and brought up to your eye when you aim. kick: how far a shot throws the muzzle up (radians); reload: how
// far it is lowered and tipped while you load it.
const _hq = new THREE.Quaternion();
const GUN_VIEW = { hip: [0.19, -0.2, 0.42], aim: [0, -0.098, 0.34], kick: 0.32, back: 0.05, reload: [0.14, 0.75], load: { at: [0.09, -0.17, 0.38], tip: 0.38, roll: 0.3, turn: 0.65, feeds: 6, hand: [-0.05, -0.055, 0.03], fetch: [-0.09, -0.07, -0.05], open: [0.05, 0.16, 0.84, 0.93], feed: [0.18, 0.82] } };
const _gm = new THREE.Matrix4();
// The gun's own weight in the hand (D-083): it trails the view a little as you turn and tilts, and rides your
// steps. turn: metres of lag per radian a second; most: the most it lags (m); ease: how fast it catches up;
// step: metres it rides up and across with each step at a full run; aiming: the share of all of it left when the
// gun is at your eye (the sights stay on the mark: the round goes where you look, not where the gun is drawn).
export const SWAY = { turn: 0.008, most: 0.022, ease: 10, step: [0.006, 0.005], aiming: 0.2 };
const NAT = { walk: PACE.Walk_Loop, jog: RUN.jog, sprint: RUN.sprint, creep: PACE.Crouch_Fwd_Loop };  // the pace each clip's feet are made for, m/s at scale 1 (measured: assets.js RUN and PACE, D-083)
// How far the camera is ahead of the neck. Level, it is at the eyes. Looking down it moves out as far as bowing your
// head would take your eyes, so you look down the front of your coat at your feet instead of out through your chest.
// With your hands full it stays nearer, so the shoulders are close enough for the hands to reach what they hold.
const BACK = { level: 0.075, down: 0.3, busy: 0.22, drag: [0.2, 0.25] };      // drag: hauling a body: looking at it, and looking away over your shoulder (D-122)
// Your hands round a wrist or an ankle you drag by (D-122). over, fore: how far the palm comes from above and from in
// front instead of straight in from the side; square: how far your wrist bends (radians) before the fingers slant
// across the limb instead; slant: the most they do; open: how far past `wide` the fingers open for a thick limb.
const GRIP = { over: -0.45, fore: 0.1, square: 0.45, slant: 0.9, open: 1.15 };
const CUT = 0.010;       // the outfit's drawn hand is taken off this far past the wrist joint; the jointed hand covers the end

/**
 * The outfit's own drawn hands taken off a body (its shape copied first: the shape is shared with the townsfolk).
 * The outfits' weights fade from forearm to hand along the arm, so "moves with the hand bone" does not say what is
 * hand: a cuff's end moves with it too. What is hand is said by where it is: past the wrist and no wider than a
 * wrist (WRIST), or further past it than any cuff reaches (PAST). Those points are drawn in to the middle of the
 * wrist, inside the jointed hand, so the cuff's end closes round the new wrist like the inside of a sleeve instead
 * of ending in a torn edge. Everything left that moved with the hand bone now goes with the forearm alone, and keeps
 * its shape when the wrist bends inside it. Returns the new shape.
 */
const WRIST = 0.045, PAST = 0.03;
function withoutHands(body) {
  const geo = body.geometry.clone(), pos = geo.attributes.position, nor = geo.attributes.normal, si = geo.attributes.skinIndex, sw = geo.attributes.skinWeight;
  const bones = body.skeleton.bones, gone = new Uint8Array(pos.count), p = new THREE.Vector3(), m = new THREE.Matrix4();
  // (Jonah's and Wren's sleeves are known for what they are: the top has the right half of the picture to itself, D-130.)
  const uv = geo.attributes.uv, own = !!geo.userData.topPage, sleeve = (i) => uv.getX(i) > 0.5;
  // Where each bone puts a point of the drawn shape when nothing is turned (the body is in that pose when it is made).
  const S = bones.map((b, i) => new THREE.Matrix4().multiplyMatrices(b.matrixWorld, body.skeleton.boneInverses[i]));
  const was = new THREE.Matrix4(), now = new THREE.Matrix4(), add = (M, A, w) => { for (let e = 0; e < 16; e++) M.elements[e] += A.elements[e] * w; };
  for (const s of ['l', 'r']) {
    const hi = bones.findIndex((b) => b.name === 'hand_' + s), li = bones.findIndex((b) => b.name === 'lowerarm_' + s);
    if (hi < 0 || li < 0) continue;
    // Where the wrist and elbow are in the shape's own (drawn) pose, from the skeleton's bind matrices.
    const H = new THREE.Vector3().setFromMatrixPosition(m.copy(body.skeleton.boneInverses[hi]).invert());
    const E = new THREE.Vector3().setFromMatrixPosition(m.copy(body.skeleton.boneInverses[li]).invert());
    const along = H.clone().sub(E).normalize();
    let long = false;
    if (own) {
      // Inside a long sleeve the wrist is plain skin, as the jointed hand is: painted, the ball of the thumb's shadow showed as a dark notch at the cuff.
      const at = (i) => { p.fromBufferAttribute(pos, i).sub(H); const a = p.dot(along); return p.addScaledVector(along, -a).length() < 0.09 ? a : -1; };
      for (let i = 0; i < pos.count && !long; i++) long = sleeve(i) && at(i) > -0.01;
      if (long) for (let i = 0; i < pos.count; i++) if (!sleeve(i) && at(i) > -0.09) uv.setXY(i, ...geo.userData.plain);
      // The cuff's edge is turned in by half a centimetre: its inner rim goes on in to the wrist, or with the hand bent back one saw past it out through the sleeve.
      if (long) {
        const side = new THREE.Vector3(0, 1, 0).cross(along).normalize(), up = along.clone().cross(side);
        for (const i of geo.userData.rim) if (at(i) > -0.03) {
          const t = Math.atan2(p.dot(up), p.dot(side)); p.copy(side).multiplyScalar(Math.cos(t) * 0.02).addScaledVector(up, Math.sin(t) * 0.016).addScaledVector(along, -0.02).add(H);
          pos.setXYZ(i, p.x, p.y, p.z); si.setXYZW(i, li, 0, 0, 0); sw.setXYZW(i, 1, 0, 0, 0);
        }
      }
    }
    for (let i = 0; i < pos.count; i++) {
      let w = 0;
      for (let k = 0; k < 4; k++) if (si.getComponent(i, k) === hi) w += sw.getComponent(i, k);
      if (w === 0) continue;
      p.fromBufferAttribute(pos, i).sub(H);
      const a = p.dot(along), wide = p.addScaledVector(along, -a).length();
      if (own ? a > (long ? -0.055 : CUT) && !sleeve(i) : w > 0.1 && (a > PAST || (a > CUT && wide < WRIST))) {
        gone[i] = 1;
        if (own) {                          // (a bare forearm goes on into the jointed hand, narrowing, so that the two meet in a clean line)
          // (In a long sleeve that is done out of sight: the jointed hand's own wrist reaches four centimetres back into it.)
          p.normalize(); if (long) nor.setXYZ(i, along.x, along.y, along.z); else nor.setXYZ(i, p.x, p.y, p.z);
          p.multiplyScalar(Math.min(wide, long ? 0.014 : 0.02)).addScaledVector(along, long ? -0.044 : 0.034).add(H); pos.setXYZ(i, p.x, p.y, p.z);
        } else { pos.setXYZ(i, H.x, H.y, H.z); nor.setXYZ(i, along.x, along.y, along.z); }
        si.setXYZW(i, li, 0, 0, 0); sw.setXYZW(i, 1, 0, 0, 0);
        continue;
      }
      // (The outfits are drawn with the wrist as the skeleton rests, but if one were not, the point is moved to
      // where the forearm bone puts it in the same place.)
      was.elements.fill(0); now.elements.fill(0);
      for (let k = 0; k < 4; k++) {
        const b = si.getComponent(i, k), x = sw.getComponent(i, k);
        add(was, S[b], x); add(now, S[b === hi ? li : b], x);
        if (b === hi) si.setComponent(i, k, li);
      }
      m.copy(now).invert().multiply(was);
      p.fromBufferAttribute(pos, i).applyMatrix4(m); pos.setXYZ(i, p.x, p.y, p.z);
      p.fromBufferAttribute(nor, i).transformDirection(m); nor.setXYZ(i, p.x, p.y, p.z);
    }
  }
  const idx = geo.index.array, keep = [];
  for (let t = 0; t < idx.length; t += 3) if (!(gone[idx[t]] && gone[idx[t + 1]] && gone[idx[t + 2]])) keep.push(idx[t], idx[t + 1], idx[t + 2]);
  geo.setIndex(keep);
  return geo;
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _hv = new THREE.Vector3(), _hv2 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = (u) => u * u * (3 - 2 * u);
// A hand on a ladder (D-110). high: metres over its shoulder a rung can be and still be held, at most (less for a
// shorter arm); under it, what is left of two rungs' height (a hand has every other one). move: seconds from one rung to the next but one. lift: metres the
// hand comes off the ladder on the way.
export const CLIMB_HANDS = { high: 0.48, move: 0.2, lift: 0.07 };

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
    this.dispose();
    const p = this.person = makePerson(look), obj = p.obj;
    obj.rotation.order = 'YXZ';
    obj.traverse((o) => { if (o.isMesh) o.frustumCulled = false; });
    this.scene.add(obj);
    const B = this.bones = {};
    obj.traverse((o) => { if (o.isBone) B[o.name] = o; });
    this.scale = p.scale;
    const fit = handsInfo()?.outfits?.[look.outfit] || null;
    if (fit) { obj.updateMatrixWorld(true); this.ownShape = withoutHands(p.body); p.body.geometry = this.ownShape; }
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
    for (const [k, clip] of Object.entries({ idle: clips.Idle_Loop, walk, jog: clips.Jog_Fwd_Loop, sprint: clips.Sprint_Loop, sit: clips.Sitting_Idle_Loop, crouch: clips.Crouch_Idle_Loop, creep: clips.Crouch_Fwd_Loop })) {
      if (!clip) continue;
      const a = this.mixer.clipAction(clip); a.play(); a.setEffectiveWeight(k === 'idle' ? 1 : 0); this.actions[k] = a;
    }
    this.weights = { idle: 1, walk: 0, jog: 0, sprint: 0, sit: 0, crouch: 0, creep: 0 };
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
        const h = A.jointed = makeHand(s, { mode: fit.mode, skin: p.skinColour, glove: new THREE.Color().setRGB(...(fit.glove[look.colour] || fit.glove[0]), THREE.SRGBColorSpace) });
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
    this.look = look;
  }
  dispose() {
    if (this.gunObj) { this.scene.remove(this.gunObj); this.gunObj = null; }
    if (this.barObj) { this.scene.remove(this.barObj); this.barObj = null; }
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
    let dur = { reach: 0.42, throw: 0.4, shove: 0.42, door: 0.5, punch: 0.4 }[kind]; if (!dur) return;
    if (kind === 'punch') dur = windup + (bar ? (heavy ? 0.62 : 0.4) : heavy ? 0.4 : 0.2);
    // (A throw: the wind of it, when the hand is on the thing, then the follow-through. swing: how it is thrown.)
    if (kind === 'throw') dur = windup + 0.34;
    // (swing: where an aimed blow goes: 'left' or 'right' comes round in a hook, 'body' comes up from below.)
    // (bar: it is the pry bar that is swung. drawn: how far back a heavy one was held as it was let go.)
    this.act = { kind, t: 0, dur, side: bar && swing === 'left' ? -1 : side, heavy, swing, bar, drawn: this.charge || 0, landed: false, peak: windup / dur, at: at ? new THREE.Vector3(at.x, at.y, at.z) : null };
    if (kind === 'punch') this.charge = 0;
  }
  /** A shot: the muzzle is thrown up and flashes. reloadFor: how long a reload takes, so the hands can follow it. */
  shot() { this.gunKick = 1; this.flashT = 0.06; gunTurn(this.gunShape); this.spent = Math.min(gunInfo.chambers, (this.spent || 0) + 1); }
  /** Loading has begun: the empty cases are tipped out, and `rounds` rounds will go in one by one (how many the hand goes to the gun for). */
  loading(rounds, seconds) { this.reloadFor = seconds; this.loadN = Math.max(1, rounds); this.tipOut = this.spent || 0; this.spent = 0; this.fed = 0; this.tipT = 0; }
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
  muzzle(out) { if (!this.gunObj?.visible) return null; return out.copy(gunInfo.muzzle).applyMatrix4(this.gunObj.matrix); }
  /** The blow landed on something: the arm holds there for a beat (it reads as weight, not air). */
  impact(heavy = false) { const A = this.act; if (A?.kind === 'punch') { A.landed = true; this.freeze = (heavy ? 0.14 : 0.085) + (A.bar ? 0.03 : 0); } }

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
    const want = { idle: 0, walk: 0, jog: 0, sprint: 0, sit: 0, crouch: 0, creep: 0 };
    if (sit) want.sit = 1;
    else if ((player.crouched || player.stoop) && !swim && !climb) { const wk = smooth(0.1, 0.4, sp); want.creep = wk; want.crouch = 1 - wk; }      // sneaking (D-080), or down over someone on the ground (D-091)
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
    this.mixer.update(dt);
    this.phase += dt * (2.2 + Math.min(sp, 6) * 1.5);

    // ---- where the body stands ----
    const s = this.scale, feetY = player.pos.y - PLAYER.halfHeight - PLAYER.radius;
    // Looking down, the body stands back so the camera is in front of the chest; swimming forward it lies out behind.
    const handsBusy = player.held || player.dragging || this.act || this.fists || this.always || this.guard || swim || climb || player.armed;
    // (Swimming, the camera is at the brow: the shoulders are as near as they can be, so the reaching hands show.)
    // (Dragging a body and looking away from it, you look down over your own shoulder or back: the camera is out past the
    // open collar that way too, not over it, looking into the coat. D-122.)
    const away = player.dragging ? smooth(0.5, 1.3, Math.abs(off)) : 0;
    const wantBack = !own || swim ? 0 : BACK.level + ((player.dragging ? BACK.drag[0] + (BACK.drag[1] - BACK.drag[0]) * away : handsBusy ? BACK.busy : BACK.down) - BACK.level) * smooth(-0.4 + 0.4 * away, -1.2 + 0.65 * away, pitch);
    this.back += (wantBack - this.back) * Math.min(1, dt * 10);
    const wantLean = swim ? (player.stroking ? 0.8 : 0.25) : 0;
    this.lean += (wantLean - this.lean) * Math.min(1, dt * 4);
    if (sit) {
      const sp0 = player.sitting.spot, f = player.sitting.forward, up = player.sitting.up;
      obj.rotation.set(0, sp0.yaw, 0);
      obj.position.set(sp0.seat.x + Math.sin(sp0.yaw) * f, sp0.seat.y + up, sp0.seat.z + Math.cos(sp0.yaw) * f);
    } else {
      // Placed by the neck as it is this frame, so the clips' leaning and swaying (a walk leans the chest forward, a
      // sprint more) moves the hips and legs under you and never brings the collar up under the camera. Standing, the
      // feet are on the ground; swimming, the body lies out behind the shoulders.
      // The shoulders turn into a blow (the hip turn: the side that punches comes forward), and wind back for a heavy one.
      const A = this.act?.kind === 'punch' ? this.act : null, out = A ? (A.t < A.peak ? ease(A.t / A.peak) : 1 - ease((A.t - A.peak) / (1 - A.peak))) : 0;
      const wantTwist = A ? A.side * ((A.heavy ? 0.62 : 0.4) + (A.swing === 'left' || A.swing === 'right' ? 0.16 : 0)) * out : this.charge ? -0.3 * this.charge : 0;
      this.twist += (wantTwist - this.twist) * Math.min(1, dt * 26);
      obj.rotation.set(this.lean, yaw + Math.PI + this.twist, 0);
      obj.position.set(player.pos.x, feetY, player.pos.z);
      obj.updateMatrixWorld(true);
      const n = this.bones.Head.getWorldPosition(_a);
      const lx = hy == null ? fx : -Math.sin(player.yaw), lz = hy == null ? fz : -Math.cos(player.yaw);      // (behind your eyes, the way you look)
      obj.position.x += player.pos.x - lx * this.back - n.x; obj.position.z += player.pos.z - lz * this.back - n.z;
      if (this.lean > 0.01) obj.position.y += (feetY + this.headRest.y - n.y) * Math.min(1, this.lean * 4);
      // Crouched, the body is set so its own neck is under your eyes (the clip's crouch is not exactly as deep as
      // the view's): from your eyes you see your knees in front of you, not the inside of your chest.
      const low = W.crouch + W.creep;
      if (own && low > 0.01) obj.position.y += (camera.position.y - this.eyeUp - n.y) * Math.min(1, low * (player.dragging ? 2 : 1));
    }
    obj.updateMatrixWorld(true);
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
    this.gunHeld = player.armed ? (this.gunHeld || 0) + dt : 0;
    { // how fast the view is turning, for the gun's lag behind it
      const S = (this.sway ??= { x: 0, y: 0, yaw, pitch }), cl = (v) => Math.max(-SWAY.most, Math.min(SWAY.most, v));
      const ry = dt > 0 ? Math.atan2(Math.sin(yaw - S.yaw), Math.cos(yaw - S.yaw)) / dt : 0, rp = dt > 0 ? (pitch - S.pitch) / dt : 0; S.yaw = yaw; S.pitch = pitch;
      const k = Math.min(1, dt * SWAY.ease); S.x += (cl(ry * SWAY.turn) - S.x) * k; S.y += (cl(-rp * SWAY.turn) - S.y) * k;
    }
    if (!player.wields) this.barHad = false;
    const goals = this.armGoals(player, camera, { fx, fz, rx, rz, pitch, sit, swim, own, dt });
    this.goals = goals;                                              // (kept for the checks: where each hand was asked to be)
    if (this.gunAt) {
      if (!this.gunObj) {
        this.gunObj = new THREE.Group(); this.gunShape = gunMesh(); this.gunObj.add(this.gunShape); this.gunObj.matrixAutoUpdate = false; this.scene.add(this.gunObj);
        // The round the left hand brings to the gun as you load, and the empty cases tipped out before it (D-090).
        this.roundObj = roundMesh(); this.roundObj.visible = false; this.scene.add(this.roundObj);
        this.cases = Array.from({ length: gunInfo.chambers }, () => { const c = roundMesh(); c.children[1] && (c.children[1].visible = false); c.visible = false; this.scene.add(c); return { obj: c, v: new THREE.Vector3(), t: 0 }; });
        // The flash: a small bright disc at the muzzle with a fainter, wider one round it, seen for a twentieth of a second.
        const fm = (o) => new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
        this.flash = new THREE.Group();
        this.flash.add(new THREE.Mesh(new THREE.CircleGeometry(0.022, 10), fm(0.95)), new THREE.Mesh(new THREE.CircleGeometry(0.05, 12), fm(0.35)));
        for (const r of [0, Math.PI / 2]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(0.02, 0.09), fm(0.5)); m.rotation.set(Math.PI / 2, r, 0); m.position.z = -0.03; this.flash.add(m); }
        this.flash.position.copy(gunInfo.muzzle).add(new THREE.Vector3(0, 0, -0.02)); this.gunObj.add(this.flash);
      }
    } else if (this.gunObj) { this.gunObj.visible = false; this.roundObj.visible = false; for (const c of this.cases) c.obj.visible = false; }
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
      const g = this.barAt, wrist = goals.r?.p; this.barObj ??= (() => { const m = barMesh(); m.matrixAutoUpdate = false; m.frustumCulled = false; this.scene.add(m); return m; })();
      if (wrist) g.p.add(this.arm.r.hand.getWorldPosition(_a).sub(wrist));
      this.barObj.matrix.copy(_gm.makeBasis(g.n, g.d, g.out).setPosition(g.p)); this.barObj.matrixWorldNeedsUpdate = true; this.barObj.visible = true;
    } else if (this.barObj) this.barObj.visible = false;
    // The gun is drawn in the hand that holds it: where the wrist really is once the arm has been solved, not where
    // it was asked to be. (Matt, Dec 17: at the hip "the handgun will look like it's floating every once in a while
    // when walking". The hand trailed its goal as you moved, and fell short of it looking up; the gun did neither.)
    if (this.gunAt) {
      const g = this.gunAt, wrist = goals.r?.p;
      if (wrist) g.p.add(this.arm.r.hand.getWorldPosition(_a).sub(wrist));
      _gm.makeBasis(g.R, g.U, _a.copy(g.F).negate()).setPosition(g.p);
      this.gunObj.matrix.copy(_gm); this.gunObj.matrixWorldNeedsUpdate = true; this.gunObj.visible = true;
      this.flash.visible = this.flashT > 0; if (this.flash.visible) this.flash.scale.setScalar(0.8 + Math.random() * 0.5);
      this.cylinderTick(player, dt, goals.l);
    }
  }

  /** What each arm should be doing this frame: null (hang with the clip) or { p, f, n, pole? } in the world. */
  /** Shoulder to wrist, in metres, as this body is built (0.47 for the tallest man, 0.42 for a small woman). */
  get armLength() { const A = this.arm?.r; return A?.l1 ? A.l1 + A.l2 : null; }

  armGoals(player, camera, { fx, fz, rx, rz, pitch, sit, swim, dt = 0 }) {
    const out = { l: null, r: null }; this.barAt = null;
    if (sit) return out;
    const cam = camera.position, act = this.act;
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
      const hold = held.mesh?.userData.hold;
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
      if (!lh) { if (!big && (this.always || this.fists)) out.l = this.restHand(-1, frame, at, dirn); return out; }
    }
    const kept = out.l;                                            // (the hand with the lantern in it goes on holding it, whatever the other does)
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
    if (bar && (!act || act.kind === 'punch')) return this.barGoals(player, out, kept, { frame, at, dirn, palmOn, dt });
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
      } else if (act.kind === 'punch') {
        // One fist to the point on the other's body it was thrown at (or straight out along your line of sight) and
        // back to the guard; the other stays up. It is furthest out at the moment the blow lands (src/combat.js).
        const V = frame(1), sg = act.side, pk = act.peak, out01 = u < pk ? ease(u / pk) : 1 - ease((u - pk) / (1 - pk));
        const home = at(V, sg * 0.16, -0.2, 0.33), far = act.at ? act.at.clone() : at(V, sg * 0.05, -0.12, act.heavy ? 0.7 : 0.64);
        const way = far.clone().sub(home), len = way.length() || 1; way.multiplyScalar(1 / len);
        // (Knuckles first: the fist is turned along its way, flat as it lands; a heavy blow comes round a little.)
        const p = home.clone().addScaledVector(way, len * out01);
        const arc = u < pk ? Math.sin(Math.PI * Math.min(1, u / pk)) : 0, hook = act.swing === 'left' || act.swing === 'right';
        if (hook) p.addScaledVector(V.R, sg * 0.26 * arc).addScaledVector(V.U, 0.03 * arc);       // out wide, and in from the side
        else if (act.swing === 'body') p.addScaledVector(V.U, -0.13 * arc).addScaledVector(V.R, sg * 0.05 * arc);   // down, and up into the ribs
        else if (act.heavy) p.addScaledVector(V.R, sg * 0.1 * arc);
        // (A hook's knuckles come round across your view; a body blow's turn up.)
        const f = dirn(V, -sg * 0.2, 0.62, 0.75).multiplyScalar(1 - out01).addScaledVector(way, 0.4 + out01);
        if (hook) f.addScaledVector(V.R, -sg * 0.9 * out01); else if (act.swing === 'body') f.addScaledVector(V.U, 0.35 * out01);
        const fist = { p, f: f.normalize(), n: dirn(V, -sg * 0.55, hook ? -0.35 : -0.75, 0.1), hand: 'fist' };
        const guard = this.restHand(-sg, frame, at, dirn);
        if (sg > 0) { out.r = fist; out.l = guard; } else { out.l = fist; out.r = guard; }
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
    const V = frame(0.9), A = this.act?.kind === 'punch' && this.act.bar ? this.act : null, aim = player.side, cam = at(V, 0, 0, 0);
    const local = (w) => { const v = w.clone().sub(cam); return [v.dot(V.R), v.dot(V.U), v.dot(V.F)]; }, bob = 0.007 * Math.sin(this.phase) * Math.min(1, this.speed / 3.2);
    let P;
    if (A) {
      const mark = A.at ? local(A.at) : [0.02, -0.12, 0.82];
      P = swingPose(A.swing || 'head', A.t, A.peak, mark, { landed: A.landed, heavy: A.heavy, aim, charge: A.drawn });
      this.barWas = P;
    } else {
      // (From one way of holding it to another it is carried over, not jumped.)
      const want = this.guard ? guardPose() : readyPose(aim, this.charge), k = Math.min(1, dt * (this.guard ? 24 : 15)), w = this.barWas;
      P = this.barWas = w && this.barHad ? { g: w.g.map((v, i) => v + (want.g[i] - v) * k), d: arc(w.d, want.d, k) } : { g: [want.g[0], want.g[1] - 0.3, want.g[2]], d: want.d };
    }
    this.barHad = true;
    const G = at(V, P.g[0], P.g[1] + bob, P.g[2]), d = new THREE.Vector3().addScaledVector(V.R, P.d[0]).addScaledVector(V.U, P.d[1]).addScaledVector(V.F, P.d[2]).normalize();
    const H = gripOn(G, d, this.arm.r.upper.getWorldPosition(_a).clone());
    out.r = palmOn(1, G.clone().addScaledVector(H.n, -BAR.r), H.f, H.n, HAND_POSES.grip, 1, gripAlong(BAR.r)); out.r.firm = true;
    this.barAt = { p: G, n: H.n, d, out: H.out };
    if (kept) out.l = kept;
    else if (this.guard) {
      // The left hand open behind it, further along.
      const c = G.clone().addScaledVector(d, 0.27).addScaledVector(V.F, -BAR.r - 0.004), n = dirn(V, 0, 0.05, 1), f = new THREE.Vector3().crossVectors(d, n).normalize(); if (f.y < 0) f.negate();
      out.l = palmOn(-1, c, f.addScaledVector(V.R, 0.25).normalize(), n, 'press', 1, 0.06);
    } else out.l = this.restHand(-1, frame, at, dirn);
    return out;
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
    if (this.fists) {
      const V = frame(0.75), lead = sg < 0 ? 0.07 : 0;            // the left a little ahead, as a right-hander stands
      // (Knuckles up and forward, palms turned in and down: from your eyes you see the backs of your fists.)
      return { p: at(V, sg * 0.16, -0.2 + 0.008 * bob, 0.33 + lead), f: dirn(V, -sg * 0.2, 0.62, 0.75), n: dirn(V, -sg * 0.55, -0.75, 0.1), hand: 'fist' };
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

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
import { makePerson, clips, headInfo } from './assets.js';
import { PLAYER } from './config.js';
import { STROKE_REACH } from './player.js';

const NAT = { walk: 1.25, jog: 3.2, sprint: 4.8 };            // the speed each clip's feet are made for, m/s (measured)
// How far the camera is ahead of the neck. Level, it is at the eyes. Looking down it moves out as far as bowing your
// head would take your eyes, so you look down the front of your coat at your feet instead of out through your chest.
// With your hands full it stays nearer, so the shoulders are close enough for the hands to reach what they hold.
const BACK = { level: 0.075, down: 0.3, busy: 0.22 };
const SHRUG = 0.16;      // how far a shoulder comes forward for a hand to reach what is just out of the arm's length
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3(), _e = new THREE.Vector3();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m = new THREE.Matrix4();
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = (u) => u * u * (3 - 2 * u);
/** A rotation that takes direction a to direction b, applied on top of q (so q's roll is kept). */
const swing = (q, from, to, out) => out.setFromUnitVectors(from, to).multiply(q);

export class PlayerBody {
  constructor(scene) {
    this.scene = scene; this.person = null; this.fists = false; this.always = false;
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
    for (const [k, clip] of Object.entries({ idle: clips.Idle_Loop, walk, jog: clips.Jog_Fwd_Loop, sprint: clips.Sprint_Loop, sit: clips.Sitting_Idle_Loop })) {
      if (!clip) continue;
      const a = this.mixer.clipAction(clip); a.play(); a.setEffectiveWeight(k === 'idle' ? 1 : 0); this.actions[k] = a;
    }
    this.weights = { idle: 1, walk: 0, jog: 0, sprint: 0, sit: 0 };
    // Each arm's bones, lengths and the hand's own directions at rest (bones rest with the world's axes).
    for (const [s, sg] of [['l', 1], ['r', -1]]) {
      const A = this.arm[s];
      A.clav = B['clavicle_' + s]; A.upper = B['upperarm_' + s]; A.lower = B['lowerarm_' + s]; A.hand = B['hand_' + s];
      A.c1 = A.lower.position.clone().normalize(); A.c2 = A.hand.position.clone().normalize();
      A.l1 = A.lower.position.length() * this.scale; A.l2 = A.hand.position.length() * this.scale;
      // At rest the arm hangs down and out and the palm faces the thigh: across the forearm, towards the body.
      const n0 = new THREE.Vector3(-sg, 0, 0); n0.addScaledVector(A.c2, -n0.dot(A.c2)).normalize();
      A.restInv = new THREE.Matrix4().makeBasis(A.c2, n0, new THREE.Vector3().crossVectors(A.c2, n0)).invert();
      A.side = -sg;                  // +1: on the camera's right (the body's right arm)
      A.rest = A.upper.position.clone();
      A.w = 0; A.set = false;
    }
    this.look = look;
  }
  dispose() {
    const p = this.person; if (!p) return;
    this.mixer?.stopAllAction();
    p.obj.removeFromParent();
    p.obj.traverse((o) => { if (o.userData.own) o.geometry.dispose(); if (o.material?.userData?.own) o.material.dispose(); });
    p.body?.skeleton.dispose(); for (const h of this.headParts || []) h.ghost.dispose();
    this.person = null;
  }

  /** Start a short action of the arms: 'reach' (at: a point in the world), 'throw', 'shove', 'door'. */
  play(kind, at = null) {
    const dur = { reach: 0.42, throw: 0.4, shove: 0.42, door: 0.5 }[kind]; if (!dur) return;
    this.act = { kind, t: 0, dur, at: at ? new THREE.Vector3(at.x, at.y, at.z) : null };
  }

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
    const yaw = player.yaw, pitch = player.pitch;
    const fx = -Math.sin(yaw), fz = -Math.cos(yaw), rx = Math.cos(yaw), rz = -Math.sin(yaw);
    const mx = player.pos.x - this.last.x, mz = player.pos.z - this.last.z, moved = Math.hypot(mx, mz);
    const v = dt > 0 && moved < 2 ? moved / dt : 0;                 // (a jump of metres is a door or a load, not a sprint)
    // Backing up, the legs step backwards (the walk played the other way) instead of walking forwards on the spot.
    if (moved > 1e-4) this.backing += ((mx * fx + mz * fz < -0.6 * moved ? -1 : 1) - this.backing) * Math.min(1, dt * 8);
    const way = this.backing < 0 ? -1 : 1;
    this.last.copy(player.pos);
    this.speed += (v - this.speed) * Math.min(1, dt * 10);
    const sp = this.speed, W = this.weights, sit = !!player.sitting, swim = !!player.swimming, climb = !!player.vaulting;
    const want = { idle: 0, walk: 0, jog: 0, sprint: 0, sit: 0 };
    if (sit) want.sit = 1;
    else if (swim) { want.walk = 1; }                                // legs paddle under the water
    else if (climb) { want.walk = player.vaulting.ladder ? 1 : 0; want.idle = 1 - want.walk; }
    else if (sp < 0.15) want.idle = 1;
    else {
      const jog = smooth(1.7, 2.6, sp), spr = smooth(4.0, 5.0, sp), wk = smooth(0.15, 0.5, sp);
      want.idle = 1 - wk; want.sprint = spr; want.jog = jog * (1 - spr); want.walk = wk * (1 - jog);
    }
    const k = Math.min(1, dt * (sit ? 6 : 9));
    for (const n of Object.keys(W)) { W[n] += (want[n] - W[n]) * k; this.actions[n]?.setEffectiveWeight(W[n]); }
    const rate = swim ? (player.stroking ? 1.1 : 0.55) : climb ? 1.2 : 1;
    this.actions.walk?.setEffectiveTimeScale(swim || climb ? rate : way * Math.max(0.5, Math.min(1.8, sp / NAT.walk)));
    this.actions.jog?.setEffectiveTimeScale(way * Math.max(0.6, Math.min(1.5, sp / NAT.jog)));
    this.actions.sprint?.setEffectiveTimeScale(Math.max(0.7, Math.min(1.4, sp / NAT.sprint)));
    this.mixer.update(dt);
    this.phase += dt * (2.2 + Math.min(sp, 6) * 1.5);

    // ---- where the body stands ----
    const s = this.scale, feetY = player.pos.y - PLAYER.halfHeight - PLAYER.radius;
    // Looking down, the body stands back so the camera is in front of the chest; swimming forward it lies out behind.
    const handsBusy = player.held || this.act || this.fists || this.always || swim || climb;
    // (Swimming, the camera is at the brow: the shoulders are as near as they can be, so the reaching hands show.)
    const wantBack = !own || swim ? 0 : BACK.level + ((handsBusy ? BACK.busy : BACK.down) - BACK.level) * smooth(-0.4, -1.2, pitch);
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
      obj.rotation.set(this.lean, yaw + Math.PI, 0);
      obj.position.set(player.pos.x, feetY, player.pos.z);
      obj.updateMatrixWorld(true);
      const n = this.bones.Head.getWorldPosition(_a);
      obj.position.x += player.pos.x - fx * this.back - n.x; obj.position.z += player.pos.z - fz * this.back - n.z;
      if (this.lean > 0.01) obj.position.y += (feetY + this.headRest.y - n.y) * Math.min(1, this.lean * 4);
    }
    obj.updateMatrixWorld(true);
    // Where the eyes are (the camera's place while sitting): above the neck, a little forward.
    this.bones.Head.getWorldPosition(this.eyeAt);
    this.eyeAt.y += this.eyeUp;
    // (Seated, the eyes are ahead of the neck the way you are looking, and further as you bow your head to look down
    // at your knees: clear of your own collar.)
    if (sit) { const f = 0.09 + 0.2 * smooth(-0.3, -1.2, pitch); this.eyeAt.x += fx * f; this.eyeAt.z += fz * f; }

    // ---- the arms ----
    if (this.act) { if (!this.act.frozen) this.act.t += dt / this.act.dur; if (this.act.t >= 1) this.act = null; }
    const goals = this.armGoals(player, camera, { fx, fz, rx, rz, pitch, sit, swim, own });
    for (const side of ['l', 'r']) this.solveArm(this.arm[side], goals[side], dt, { fx, fz, rx, rz });
  }

  /** What each arm should be doing this frame: null (hang with the clip) or { p, f, n, pole? } in the world. */
  armGoals(player, camera, { fx, fz, rx, rz, pitch, sit, swim }) {
    const out = { l: null, r: null };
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

    const v = player.vaulting;
    if (v && v.ladder) {
      // Up the ladder: hand over hand on the rails, three pulls on the way up, then onto the top.
      const V = frame(0.3), up = Math.min(1, v.t / 0.5);
      both((sg) => {
        const ph = (up * 3 + (sg > 0 ? 0.5 : 0)) % 1, y = -0.34 + 0.42 * (ph < 0.3 ? ease(ph / 0.3) : 1 - (ph - 0.3) / 0.7);
        return { p: at(V, sg * 0.2, y, 0.4), f: dirn(V, 0, 1, 0.15), n: dirn(V, -sg * 0.3, 0, 1), w: v.t < 0.62 ? 1 : 0 };
      });
      return out;
    }
    if (v) {
      // Over a wall: both hands come up flat in front of you, as on its top, and press down and away as you rise over
      // them. (With the body upright the wall's own top is out of the arms' reach; this is how it reads from the eyes.)
      const V = frame(0.3), u = v.t, press = smooth(0.12, 0.6, u);
      both((sg) => ({ p: at(V, sg * 0.23, -0.2 - 0.3 * press, 0.32 - 0.1 * press), f: dirn(V, -sg * 0.35, 0.05, 1), n: dirn(V, 0, -1, 0), w: u < 0.62 ? 1 : 0 }));
      return out;
    }
    if (swim) {
      const V = frame(0), st = player.stroke || 0;
      if (player.stroking) {
        // Breaststroke: hands together reach out ahead, sweep out and back, and come in under the chest.
        both((sg) => {
          const A = [0.1, -0.28, 0.2], Bp = [0.08, -0.2, 0.62], C = [0.55, -0.22, 0.2];
          let q, pl;
          if (st < STROKE_REACH) { const u = ease(st / STROKE_REACH); q = A.map((a, i) => a + (Bp[i] - a) * u); pl = dirn(V, 0, -1, 0); }
          else if (st < 0.7) { const u = ease((st - STROKE_REACH) / (0.7 - STROKE_REACH)); q = Bp.map((a, i) => a + (C[i] - a) * u); pl = dirn(V, sg * 0.6 * u, -1 + 0.5 * u, -0.7 * u); }
          else { const u = ease((st - 0.7) / 0.3); q = C.map((a, i) => a + (A[i] - a) * u); pl = dirn(V, 0, -1, 0); }
          return { p: at(V, sg * q[0], q[1], q[2]), f: dirn(V, sg * (st > STROKE_REACH && st < 0.7 ? 0.9 : 0.05), 0, 1), n: pl };
        });
      } else {
        // Treading water: the hands scull out and in just under the surface.
        both((sg) => { const o = Math.sin(st * Math.PI * 2); return { p: at(V, sg * (0.3 + 0.1 * o), -0.2, 0.4), f: dirn(V, sg * 0.4, 0, 1), n: dirn(V, sg * 0.35 * o, -1, 0) }; });
      }
      return out;
    }
    const held = player.held;
    if (held) {
      // Carrying: a small thing sits in the right hand; a crate is held between both, a hand on each side.
      const V = frame(1), o = held.body.translation(), O = new THREE.Vector3(o.x, o.y, o.z), h = held.half, big = Math.max(...h) > 0.15;
      // (The hands grip the sides at the top edge, about the middle: where they show beside the crate from above.)
      if (big) both((sg) => ({ p: O.clone().addScaledVector(V.R, sg * (h[0] + 0.035)).addScaledVector(V.U, h[1] - 0.015).addScaledVector(V.F, -0.03), f: dirn(V, -sg * 0.1, 0.3, 1), n: dirn(V, -sg, 0, 0) }));
      else out.r = { p: O.clone().addScaledVector(V.R, h[0] + 0.045).addScaledVector(V.U, -0.01).addScaledVector(V.F, -0.07), f: dirn(V, -0.15, 0.15, 1), n: dirn(V, -1, 0.1, 0) };
      this.lastBig = big;
      if (!big && (this.always || this.fists)) out.l = this.restHand(-1, frame, at, dirn);
      return out;
    }
    if (act) {
      const u = act.t;
      if (act.kind === 'throw') {
        // The follow-through after letting go: out along the throw and up, then away.
        const V = frame(1), reach = Math.sin(Math.min(1, u * 2.2) * Math.PI * 0.5), w = u < 0.55 ? 1 : 0;
        if (this.lastBig) both((sg) => ({ p: at(V, sg * 0.24, -0.2 + 0.1 * reach, 0.32 + 0.3 * reach), f: dirn(V, 0, 0.25, 1), n: dirn(V, -sg * 0.4, -0.5, 1), w }));
        else out.r = { p: at(V, 0.2, -0.2 + 0.16 * reach, 0.3 + 0.34 * reach), f: dirn(V, -0.1, 0.1, 1), n: dirn(V, -0.4, -1, 0.2), w };
      } else if (act.kind === 'shove') {
        const V = frame(1), reach = u < 0.3 ? ease(u / 0.3) : 1 - ease((u - 0.3) / 0.7) * 0.6, w = u < 0.8 ? 1 : 0;
        both((sg) => ({ p: at(V, sg * 0.15, -0.2, 0.28 + 0.3 * reach), f: dirn(V, -sg * 0.1, 1, 0.25), n: dirn(V, 0, 0, 1), w }));
      } else if (act.kind === 'reach') {
        // Out towards the thing and back to the pack. The hand goes along the line from your eyes to the thing, as far
        // as the arm reaches, so it is always in view and always on the thing you are taking.
        const V = frame(1), reach = u < 0.35 ? ease(u / 0.35) : 1 - ease((u - 0.35) / 0.65), home = at(V, 0.22, -0.34, 0.3);
        let to = at(V, 0.06, -0.12, 0.44), fd = V.F;
        if (act.at) { fd = act.at.clone().sub(cam); const far = fd.length(); fd.normalize(); to = cam.clone().addScaledVector(fd, Math.min(far, 0.46)).addScaledVector(V.R, 0.05).addScaledVector(V.U, -0.06); }
        out.r = { p: home.lerp(to, reach), f: fd.clone().addScaledVector(V.U, 0.25).addScaledVector(V.R, -0.1).normalize(), n: dirn(V, -0.35, -1, 0.1), w: u < 0.9 ? 1 : 0 };
      } else if (act.kind === 'door') {
        const V = frame(0.5), reach = u < 0.4 ? ease(u / 0.4) : 1;
        out.r = { p: at(V, 0.14, -0.22, 0.3 + 0.3 * reach), f: dirn(V, -0.1, 1, 0.3), n: dirn(V, 0, 0, 1) };
      }
      if (out.r && !out.l && (this.always || this.fists)) out.l = this.restHand(-1, frame, at, dirn);
      return out;
    }
    if (this.fists || this.always) both((sg) => this.restHand(sg, frame, at, dirn));
    return out;
  }
  /** A hand held in view with nothing to do: fists up (F), or low and swaying (the menu's "always"). */
  restHand(sg, frame, at, dirn) {
    const bob = Math.sin(this.phase + (sg > 0 ? 0 : Math.PI)), stride = Math.min(1, this.speed / 3.2);
    if (this.fists) {
      const V = frame(0.75), lead = sg < 0 ? 0.07 : 0;            // the left a little ahead, as a right-hander stands
      return { p: at(V, sg * 0.15, -0.2 + 0.008 * bob, 0.33 + lead), f: dirn(V, -sg * 0.12, 1, 0.2), n: dirn(V, -sg, 0, 0.25) };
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
      const k = A.set ? Math.min(1, dt * 22) : 1;                  // follow the goal quickly, but never snap between jobs
      A.p.lerp(goal.p, k); A.f.lerp(goal.f, k).normalize(); A.n.lerp(goal.n, k).normalize(); A.set = true;
    }
    if (A.w < 0.004) { A.set = false; return; }
    // Shoulder, reach and elbow. The elbow hangs down and out to its own side, a little behind.
    // What is just past the arm's length the shoulder goes forward for, as yours does (the outfits' arms are short).
    const S = A.upper.getWorldPosition(_a), parentQ = A.clav.getWorldQuaternion(_q);
    const to = _b.subVectors(A.p, S); let d = to.length();
    const max = (A.l1 + A.l2) * 0.985, min = Math.abs(A.l1 - A.l2) + 0.02;
    to.normalize();
    if (d > max) {
      const more = Math.min(d - max, SHRUG) * A.w;
      S.addScaledVector(to, more); d -= more;
      A.upper.position.copy(A.clav.worldToLocal(_c.copy(S)));
    }
    d = Math.max(min, Math.min(max, d));
    const pole = _c.set(rx * A.side * 0.55 - fx * 0.3, -1, rz * A.side * 0.55 - fz * 0.3);
    pole.addScaledVector(to, -pole.dot(to)).normalize();
    const along = (A.l1 * A.l1 - A.l2 * A.l2 + d * d) / (2 * d), off = Math.sqrt(Math.max(0, A.l1 * A.l1 - along * along));
    const E = _d.copy(S).addScaledVector(to, along).addScaledVector(pole, off);
    const T = _e.copy(S).addScaledVector(to, d);
    // Upper arm: from how the shoulder girdle sits now, swung to point at the elbow. Forearm: on from there to the wrist.
    const e1 = E.clone().sub(S).normalize(), e2 = T.clone().sub(E).normalize();
    const Qu = swing(parentQ, A.c1.clone().applyQuaternion(parentQ), e1, new THREE.Quaternion());
    const Ql = swing(Qu, A.c2.clone().applyQuaternion(Qu), e2, new THREE.Quaternion());
    // The hand: fingers along f, palm facing n. Its twist about the forearm is given to the forearm (as a real
    // forearm turns), so the wrist bends but does not wring.
    const f = A.f, n = _c.copy(A.n).addScaledVector(f, -A.n.dot(f)).normalize();
    _m.makeBasis(f, n, _b.crossVectors(f, n)).multiply(A.restInv);
    const Qh = _q2.setFromRotationMatrix(_m);
    const rel = _q3.copy(Ql).invert().multiply(Qh);                 // forearm to hand
    const ax = A.c2, dot = rel.x * ax.x + rel.y * ax.y + rel.z * ax.z;
    const tw = new THREE.Quaternion(ax.x * dot, ax.y * dot, ax.z * dot, rel.w);
    if (tw.lengthSq() < 1e-8) tw.identity(); else tw.normalize();
    Ql.multiply(tw);
    const qu = parentQ.clone().invert().multiply(Qu), ql = Qu.clone().invert().multiply(Ql), qh = Ql.clone().invert().multiply(Qh);
    A.upper.quaternion.slerp(qu, A.w); A.lower.quaternion.slerp(ql, A.w); A.hand.quaternion.slerp(qh, A.w);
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

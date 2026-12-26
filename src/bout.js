// A townsperson in a fight (phase 4, build 3, D-133; Matt, Dec 17: Kingdom Come 2's fist fighting; Dec 24: "Fuller
// combat"). Until now they walked up, stood still and threw one blow after another. Now each fight is a bout: they stand
// ready with their weight on both feet and move about you (planted feet that step: src/stance.js), come in for one blow, two,
// or a combination of three aimed as yours are, and go back out to get their breath. Straight punches are the library's
// clips; hooks, blows to the body and every swing of a pry bar are put there by the arms themselves (src/blows.js through
// src/reach.js), with the shoulders turning into them. What a blow does is src/combat.js's one sum, as before.
import * as THREE from 'three';
import { WEAPONS, COMBOS, COMBO, SIDES, blowOf, strike, tire, inReach, comboFor, PARRY } from './combat.js';
import { clips } from './assets.js';
import { swingPose, readyPose, guardPose, parryPose, parryArm, fistPose, gripOn, arc, leftOn } from './blows.js';
import { armOf } from './arms.js';
import { REACH } from './reach.js';
import { rodIn } from './hands.js';

/**
 * stand     metres from middle to middle they fight at: with their fists, with a pry bar
 * circle    metres a second they go round you; turn: how long they go one way before they may change (s)
 * out, back seconds they go back out for after a run of blows, and metres a second they do it at
 * rest      seconds between one run of blows and the next [least, most]; bar: times that with a pry bar
 * between   seconds between two blows of a run (after the first has landed)
 * plan      how often a run is one blow and two; the rest are combinations: likelier the better their Melee (skill / 160 more)
 * press     how often a run follows at once on one that landed
 * heavy     how often a single blow is a heavy one
 * far       metres in front of their middle that the fist of a hook or a body blow, and the head of a bar, gets to
 * arms      how fast their own arms take over from the clip, and give back (a second)
 * winded, breath  shares of their stamina under which they stand off, and with which they come on again
 * feet      apart, lead: metres; quick: seconds a step takes; crouch: metres their hips are down
 */
export const BOUT = { stand: [1.4, 1.62], circle: 0.72, turn: [0.9, 2.4], out: [0.45, 0.8], back: 1.15, rest: [0.75, 1.7], bar: 1.25, between: 0.1, plan: [0.42, 0.33], press: 0.3, heavy: 0.36, far: [0.7, 0.86], arms: [16, 9], winded: 0.18, breath: 0.5,
  feet: { apart: 0.38, lead: 0.38, quick: 0.18, crouch: 0.03 } };
const rand = (a, b) => a + Math.random() * (b - a), ease = (u) => u * u * (3 - 2 * u), turned = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const _hq = new THREE.Quaternion(), _hv = new THREE.Vector3();
/** How much further right, lower and nearer a townsperson holds a bar ready than you do (metres). */
const HOLD = [0.03, -0.08, -0.08];
const EYES = 1.62, STRAIGHT = { light: { clip: 'Punch_Jab', at: 0.2, far: 0.79 }, heavy: { clip: 'Punch_Cross', at: 0.3, far: 0.73, slow: 0.55 }, low: { clip: 'Melee_Hook', at: 0.27, far: 1.3 } };
const goal = () => ({ p: new THREE.Vector3(), f: new THREE.Vector3(0, 0, 1), n: new THREE.Vector3(0, -1, 0), drive: 0, firm: true });

export class Bout {
  constructor(n) {
    this.n = n; this.phase = 'in'; this.t = 0; this.way = Math.random() < 0.5 ? 1 : -1; this.wayT = rand(...BOUT.turn); this.plan = []; this.chain = []; this.chainT = 0; this.hand = 1; this.aim = 'head'; this.w = { l: 0, r: 0 };
    this.H = { l: goal(), r: goal() }; this.swing = null; this.pose = null; this.feet = false; this.landed = 0; this.thrown = 0;
  }
  get bar() { return !!this.n.wields; }
  get arm() { return armOf(this.n.wields || 'pry_bar'); }
  /** How far from the one they are fighting they mean to stand. */
  get want() { const n = this.n, foe = n.foe; return (this.bar ? BOUT.stand[1] + this.arm.stand - 1.4 : foe?.wields ? BOUT.stand[0] + 0.06 : BOUT.stand[0]) * (0.5 + 0.5 * n.scale); }
  /** The feet are their own while they stand and move about; running up to somebody, the clip's. */
  stance(on, vx = 0, vz = 0) {
    const n = this.n, S = on || this.feet ? n.stand(on) : null; this.feet = on; if (!S || !on) return;
    const G = S.goal, F = BOUT.feet; G.apart = F.apart; G.lead = F.lead; G.quick = F.quick; G.down = F.crouch + (n.slip?.down || 0); G.vx = vx; G.vz = vz; G.go = G.ahead = G.tip = G.twist = 0;
  }
  /** Moving at a set pace over the ground, whichever way they face. */
  drift(vx, vz) { const n = this.n, sp = Math.hypot(vx, vz); if (n.agent.maxSpeed < sp + 0.1) n.agent.maxSpeed = sp + 0.1; n.agent.requestMoveVelocity({ x: vx, y: 0, z: vz }); this.moving = true; this.stance(true, vx, vz); }
  still() { if (this.moving) { this.n.agent.resetMoveTarget(); this.moving = false; } this.stance(true); }
  /** What they will throw next, and how. low: at something near the ground. */
  think(foe, low) {
    const n = this.n, r = Math.random(), skill = n.sheet.skills.melee / 160, one = Math.max(0.12, BOUT.plan[0] - skill), two = BOUT.plan[1], guarded = !!foe.guarding || foe.guardUp > 0;
    const any = () => ['head', 'head', 'left', 'right', 'body'][Math.floor(Math.random() * 5)];
    if (low) return [{ side: 'head', kind: this.bar && Math.random() < BOUT.heavy ? 'heavy' : 'light', low: true }];
    // (Somebody behind their guard is hit under it, or hard.)
    if (guarded && Math.random() < 0.6) return Math.random() < 0.5 ? [{ side: 'body', kind: 'light' }, { side: 'body', kind: 'light' }] : [{ side: 'head', kind: 'heavy' }];
    if (r < one) return [{ side: any(), kind: Math.random() < BOUT.heavy ? 'heavy' : 'light' }];
    if (r < one + two) return [{ side: 'head', kind: 'light' }, { side: any(), kind: Math.random() < 0.3 ? 'heavy' : 'light' }];
    const C = COMBOS[Math.floor(Math.random() * COMBOS.length)]; let h = Math.random() < 0.5 ? 'left' : 'right';
    return C.blows.map((b) => { if (b === 'hook') { h = h === 'left' ? 'right' : 'left'; return { side: h, kind: 'light' }; } return { side: b, kind: 'light' }; });
  }
  /** One frame of the fight. p: where they stand; v: how they are going; fp: where the other is. Returns nothing: they face the other. */
  tick(dt, area, p, speed, foe, fp, dist, off) {
    const n = this.n, want = this.want, low = (foe.fightTall ?? 1) < 0.6; this.t += dt;
    if (this.chain.length && (this.chainT += dt) > COMBO.gap) this.chain.length = 0;
    const ux = (fp.x - p.x) / (dist || 1), uz = (fp.z - p.z) / (dist || 1);
    const closeIn = () => {
      if ((n.repath = (n.repath || 0) - dt) > 0) return;
      const k = Math.max(0, dist - want * 0.92) / (dist || 1); n.agent.maxSpeed = this.jog; n.agent.requestMoveTarget(area.onNav(p.x + (fp.x - p.x) * k, p.y, p.z + (fp.z - p.z) * k)); n.repath = 0.2; this.moving = false;
    };
    if (n.blow) {
      // A blow is on its way: it lands at its moment if the other is still there to be hit. (They stay with somebody walking off.)
      const B = n.blow; B.t -= dt; this.stance(true);
      if (!B.done && dist > want + 0.05) { n.agent.maxSpeed = this.jog; closeIn(); } else if (B.done || dist <= want) this.still();
      if (B.slow && B.t <= 0.02) { n.current.setEffectiveTimeScale(1); B.slow = 0; }
      if (B.t <= 0 && !B.done) this.land(B, foe, off);
      if (B.t <= -B.rest) { n.blow = null; this.after(); }
      return;
    }
    if (n.guardUp > 0) { this.still(); n.guard(); return; }
    if (n.slip) { this.still(); n.guard(); return; }                        // (getting out of the way of one: their feet stop where they are, src/npc.js)
    // (Out of breath: they stop swinging and stand off with their hands up until some of it is back.)
    if (n.winded ? n.sheet.fresh >= BOUT.breath : n.sheet.fresh < BOUT.winded) { n.winded = !n.winded; if (n.winded) { this.plan.length = 0; area.onWinded?.(n); } }
    if (dist > want + (this.phase === 'in' ? 0.14 : 0.8)) {
      this.phase = 'in';
      if (dist > want + 0.55) { this.stance(false); closeIn(); if (!n.runAt(speed)) n.guard(); } else { n.guard(); this.drift(ux * 1.5, uz * 1.5); }       // (the last half metre on their feet, squared up)
      return;
    }
    n.guard();
    if (this.phase === 'in') { this.phase = 'round'; this.t = 0; }
    // Going round: to one side, at the distance they fight at; then in for a run of blows; then back out for a moment.
    if (this.phase === 'out') {
      if (this.aim === 'body' && this.t > 0.35) this.aim = Math.random() < 0.5 ? 'head' : this.hand > 0 ? 'right' : 'left';      // (back up to the shoulder: a bar is not held out like a spear)
      if (this.t > this.outT) { this.phase = 'round'; this.t = 0; } else { const w = 0.35 * this.way; this.drift(-ux * BOUT.back - uz * w, -uz * BOUT.back + ux * w); return; }
    }
    if ((this.wayT -= dt) <= 0) { this.wayT = rand(...BOUT.turn); if (Math.random() < 0.55) this.way = -this.way; }
    const ready = n.cool <= 0 && !n.winded && off < 0.35, far = n.winded ? 0.55 : ready ? 0 : 0.28;
    if (ready && dist <= want + 0.14) { if (!this.plan.length) { this.plan = this.think(foe, low); this.first = true; } this.throw(this.plan.shift(), foe, dist); return; }
    // (Toward where they mean to stand, and round. Somebody on the ground is not circled.)
    const gap = dist - (want + far), r = Math.max(-1, Math.min(1, gap * 3)), c = low ? 0 : n.winded ? 0.3 : BOUT.circle * n.sheet.moveFactor;
    if (Math.abs(gap) < 0.04 && c < 0.05) this.still(); else this.drift(ux * r - uz * c * this.way, uz * r + ux * c * this.way);
  }
  get jog() { return 3.0 * this.n.sheet.moveFactor; }
  /** A blow begins. */
  throw(X, foe, dist) {
    const n = this.n, W = WEAPONS[n.wields] || WEAPONS.fists, A = blowOf(W, X.kind, X.side), S = SIDES[X.side] || SIDES.head, heavy = X.kind === 'heavy', low = !!X.low, k = n.scale;
    let hand = S.hand || (heavy ? 1 : (this.hand = -this.hand)), L = null, at, far; const L_ = n.sheet.limbs; if (this.bar) hand = 1; else if ((hand > 0 ? L_.rightArm : L_.leftArm) <= 0) hand = -hand;
    this.aim = this.bar ? X.side : 'head';
    const clip = !this.bar && (low || X.side === 'head');
    if (clip) {
      L = STRAIGHT[low ? 'low' : X.kind]; at = L.slow ? L.at / L.slow : L.at; far = L.far * k; n.play(L.clip, { once: true, fade: 0.06 }); if (L.slow) n.current.setEffectiveTimeScale(L.slow); this.swing = null;
    } else {
      at = (A.windup + S.windup) * (this.bar ? 1.35 : 1.5); far = (BOUT.far[this.bar ? 1 : 0] + (this.bar ? this.arm.from - 0.7 : 0)) * k;             // (townsfolk are no boxers: slower to throw it than you, and it can be seen coming)
      this.swing = { side: X.side, hand, t: 0, at, dur: at + (this.bar ? (heavy ? 0.6 : 0.42) : 0.26), bar: this.bar, heavy, low, mark: null, landed: false, foe };
      if (this.bar) n.area.onBarSwing?.(n, heavy);
    }
    // (The step in: far enough that the fist, or the bar's head, is on the other when it lands.)
    const chest = Math.min(0.13, (foe.fightRadius ?? 0.35) * 0.45);
    n.lunge = { t: 0, at, back: 0.3, far: Math.max(-0.3, Math.min(A.lunge, dist - far - chest)), foe, reach: far, max: A.lunge };
    const combo = low ? null : comboFor(this.chain, X.side);
    n.blow = { t: at, rest: L ? Math.max(0.15, clips[L.clip].duration - L.at) : this.swing.dur - at, done: false, attack: A, side: low ? null : X.side, slow: L?.slow || 0, combo };
    // (The next of a run comes on the heels of this one.)
    if (this.plan.length) n.blow.rest = Math.min(n.blow.rest, BOUT.between + (this.bar ? 0.2 : 0));
    foe.onAttackComing?.(n, A, at, X.side); tire(n, A); this.thrown++;
  }
  /** It arrives. */
  land(B, foe, off) {
    const n = this.n, C = B.combo; B.done = true;
    if (!inReach(n, foe, B.attack.reach) || off > 0.7) { this.chain.length = 0; n.area.onSwung?.(n, foe, null); return; }
    const res = strike(n, foe, B.attack, Math.random, B.side ? { side: B.side, power: C?.power, stagger: C?.stagger, floors: C?.floors, opens: C?.opens } : null);
    if (res.hit && this.swing) this.swing.landed = true;
    foe.onStruck?.(res, n); n.lastBlow = res;
    if (res.opened) foe.onOpened?.(n);
    const clean = res.hit && !res.blocked;
    if (clean && B.side && !C) { this.chain.push(B.side); if (this.chain.length > 3) this.chain.shift(); this.chainT = 0; } else this.chain.length = 0;
    if (C && clean) res.combo = C.name;
    if (res.hit) { n.calm = Math.max(n.calm, 14); if (clean) this.landed++; if (this.swing) n.hitStop = B.attack.heavy ? 0.09 : 0.06; }
    n.area.onSwung?.(n, foe, res);
  }
  /** One blow over: the next of the run, or a rest, out of reach or on their feet round you. */
  after() {
    const n = this.n; this.swing = null;
    if (this.plan.length && !n.winded && n.foe?.sheet?.alive) { n.cool = 0; return; }
    this.plan.length = 0;
    if (Math.random() < BOUT.press * (n.lastBlow?.hit ? 1 : 0.3)) { n.cool = 0.12; return; }
    n.cool = rand(...BOUT.rest) * (this.bar ? BOUT.bar : 1);
    if (Math.random() < 0.55) { this.phase = 'out'; this.t = 0; this.outT = rand(...BOUT.out); }
  }
  /** Something has landed on them: whatever they were in the middle of is over. */
  struck() { this.plan.length = 0; this.swing = null; this.chain.length = 0; if (Math.random() < 0.4) { this.phase = 'out'; this.t = 0; this.outT = rand(...BOUT.out); } }
  /** Over: their arms and feet are the clips' again. */
  end() { const n = this.n; this.stance(false); if (n.handsFor === 'fight') n.handsOn(null); this.w.l = this.w.r = 0; if (n.bout === this) n.bout = null; }

  // ---- Where their arms are ----
  /**
   * Called as the clips are played on (npc.playOn). A place [right, up, ahead] from their eyes, in the world; the bar held
   * ready, through a swing or across as a guard; a fist through a hook. hold: they are on their feet and squared up (not running,
   * nor reeling): otherwise the clip has their arms and the bar goes along in the hand.
   */
  hands(dt, hold) {
    const n = this.n, k = n.scale, o = n.obj.position, sn = Math.sin(n.yaw), cs = Math.cos(n.yaw), S = this.swing, H = this.H;
    // (Their eyes are lower than standing: knees bent, weight on both feet.)
    if (!S && hold) { const low = Math.max(0, Math.min(0.24, (o.y + EYES * k - n.headAt(_a).y) / k - 0.09)); this.sunk = (this.sunk || 0) + (low - (this.sunk || 0)) * Math.min(1, dt * 5); }
    const rx = -cs, rz = sn, ey = o.y + (EYES - (this.sunk || 0)) * k, at = (q, out) => out.set(o.x + (rx * q[0] + sn * q[2]) * k, ey + q[1] * k, o.z + (rz * q[0] + cs * q[2]) * k), dir = (q, out) => out.set(rx * q[0] + sn * q[2], q[1], rz * q[0] + cs * q[2]);
    if (S) {
      S.t += dt;
      if (S.t <= S.at || !S.mark) {
        // (Until it lands the mark is where the other is now: their face, the side of it, or under their ribs.)
        const f = S.foe.fightPos(_a), tall = S.foe.fightTall ?? 0.85, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz) || 1, skin = Math.min(0.13, (S.foe.fightRadius ?? 0.35) * 0.45);
        const x = f.x + dx / d * skin + rx * (S.side === 'right' ? 0.08 : S.side === 'left' ? -0.08 : 0), y = f.y + tall * (S.low ? 0.1 : S.side === 'body' ? 0.16 : 0.66), z = f.z + dz / d * skin + rz * (S.side === 'right' ? 0.08 : S.side === 'left' ? -0.08 : 0);
        const vx = x - o.x, vz = z - o.z; S.mark = [(vx * rx + vz * rz) / k, (y - ey) / k, (vx * sn + vz * cs) / k];
      }
      if (S.t >= S.dur) { if (!S.over) { S.over = true; } }
    }
    let wr = 0, wl = 0, twist = 0, lean = 0;
    // (A blow of yours knocked aside: their arm, or the bar, is out to it as it arrives. D-136.)
    const Y = !S && n.turns ? n.turns : null, tu = Y ? Math.max(0, Math.min(1, (Y.t - Y.at + 0.1) / PARRY.long)) : 0, tk = Y ? Math.sin(Math.PI * Math.min(1, tu * 1.6)) : 0;
    const u = S ? Math.min(1, S.t / S.dur) : 0, pk = S ? S.at / S.dur : 1, on = S ? (u < pk ? ease(u / pk) : 1 - ease((u - pk) / (1 - pk))) : 0;
    if (this.bar) {
      const guard = n.guardUp > 0 && !S, W = this.arm;
      let P;
      if (S) { P = swingPose(S.side, u, pk, S.mark, { landed: S.landed, heavy: S.heavy, arm: W }); this.pose = P; twist = (S.side === 'left' ? -1 : 1) * (S.heavy ? 0.5 : 0.36) * (u < pk ? (u / pk < 0.45 ? -0.7 * ease(u / pk / 0.45) : -0.7 + 1.7 * ease((u / pk - 0.45) / 0.55)) : on); lean = 0.12 * on + (S.low ? 0.55 * on : 0); }
      else if (Y) { P = this.pose = parryPose(tu, Y.way, W); twist = Y.way * 0.35 * tk; }
      else { const want = guard ? guardPose(W) : readyPose(this.aim, 0, false, W), q = Math.min(1, dt * (guard ? 20 : 10)), w = this.pose; P = this.pose = w ? { g: w.g.map((v, i) => v + (want.g[i] - v) * q), d: arc(w.d, want.d, q), roll: want.roll } : want; }
      wr = hold || S ? 1 : 0;
      // (Held ready it is nearer the chest than yours, which has to be in your view.)
      if (!guard) P = { g: P.g.map((v, i) => v + HOLD[i] * (1 - on)), d: P.d, roll: P.roll };
      // (The grip, and the hand that is on it: the same as yours.)
      const G = at(P.g, _b).clone(), d = dir(P.d, new THREE.Vector3()).normalize(), sh = at([0.18, -0.2, -0.04], _c), T = gripOn(G, d, sh, 0, 0.35, P.roll && W.roll ? new THREE.Vector3(rx, 0, rz).multiplyScalar(-Math.sign(P.roll)) : null, Math.abs(P.roll || 0) * (W.roll || 0));
      if (n.bar) { const q0 = (n.bar.userData.q0 ??= n.bar.quaternion.clone()); n.bar.quaternion.copy(q0); if (T.more) n.bar.rotateY(T.more); }
      H.r.p.copy(G); H.r.f.copy(T.f); H.r.n.copy(T.n); if (n.fist) H.r.p.addScaledVector(T.f, REACH.palm * k - rodIn(W.r, n.fist.k)[0] * n.fist.k * k).addScaledVector(T.n, REACH.thick * k - rodIn(W.r, n.fist.k)[1] * n.fist.k * k); else H.r.p.addScaledVector(T.n, -0.0165);
      H.r.bent = S && P.elbow ? P.bent : 0; if (H.r.bent) H.r.elbow = dir(P.elbow, H.r.elbow || new THREE.Vector3());
      const off = leftOn(W, P, guard || !!Y); if (off == null) this.off = null;
      if (off != null && n.sheet.limbs.leftArm > 0) {
        // (Both hands on it, as yours are.)
        const o = this.off = (this.off ?? off) + (off - (this.off ?? off)) * Math.min(1, dt * (S ? 30 : 12)), g = G.clone().addScaledVector(d, o * k), L = gripOn(g, d, at([-0.18, -0.2, -0.04], _c), 0), nn = L.n.negate(); H.l.f.copy(L.f); H.l.n.copy(nn); H.l.p.copy(g);
        if (n.fist) H.l.p.addScaledVector(L.f, REACH.palm * k - rodIn(W.r, n.fist.k)[0] * n.fist.k * k).addScaledVector(nn, REACH.thick * k - rodIn(W.r, n.fist.k)[1] * n.fist.k * k); else H.l.p.addScaledVector(nn, -0.0165); wl = 1;
      } else if (guard) { const c = G.clone().addScaledVector(d, Math.min(0.27, W.tip * 0.62) * k), nn = dir([0, 0, 1], new THREE.Vector3()), f = new THREE.Vector3().crossVectors(d, nn).normalize(); if (f.y < 0) f.negate(); H.l.p.copy(c).addScaledVector(nn, -0.02); H.l.f.copy(f); H.l.n.copy(nn); wl = 1; }
    } else if (Y) {
      const sg = Y.way || 1, F = parryArm(tu, sg), h = sg > 0 ? H.r : H.l; H.r.bent = 0; at(F.p, h.p); dir(F.f, h.f); dir(F.n, h.n); if (sg > 0) wr = 1; else wl = 1; twist = -sg * 0.3 * tk;
    } else if (S) {
      H.r.bent = 0; const sg = S.hand, F = fistPose(S.side, sg, u, pk, S.mark, [sg * 0.17, -0.24, 0.3]), h = sg > 0 ? H.r : H.l;
      at(F.p, h.p); dir(F.f, h.f); dir(F.n, h.n); if (sg > 0) wr = 1; else wl = 1;
      // (The side that throws it comes round with it, wound back first.)
      twist = sg * (S.side === 'body' ? 0.34 : 0.55) * (u < pk ? (u / pk < 0.4 ? -0.6 * ease(u / pk / 0.4) : -0.6 + 1.6 * ease((u / pk - 0.4) / 0.6)) : on); lean = (S.side === 'body' ? 0.26 : 0.08) * on;
    }
    // (Squared up with nothing in their hands, their fists are up, the left ahead, and come back there after each blow; while a
    // straight punch of the library's is thrown its clip has both arms, as it has them behind a raised guard.)
    if (!this.bar && hold && !(n.guardUp > 0) && !(n.blow && !S)) {
      const beat = Math.sin(this.t * 3.1) * 0.008, tired = n.winded ? 0.13 : 0, L = n.sheet.limbs;
      if (!wl && L.leftArm > 0) { at([-0.12, -0.2 - tired + beat, 0.34], H.l.p); dir([0.12, 0.72, 0.68], H.l.f).normalize(); dir([0.62, -0.5, 0.3], H.l.n).normalize(); wl = 1; }
      if (!wr && L.rightArm > 0) { at([0.13, -0.21 - tired - beat, 0.25], H.r.p); dir([-0.16, 0.8, 0.56], H.r.f).normalize(); dir([-0.62, -0.45, 0.3], H.r.n).normalize(); wr = 1; }
    }
    for (const [s, w] of [['l', wl], ['r', wr]]) { const c = this.w[s]; this.w[s] = c + (w - c) * Math.min(1, dt * BOUT.arms[w > c ? 0 : 1] * (S || Y ? 1.6 : 1)); H[s].drive = this.w[s]; }
    const l = this.w.l > 0.01 ? H.l : null, r = this.w.r > 0.01 ? H.r : null;
    if (l || r || twist || lean) { n.handsFor = 'fight'; n.reaching().to(l, r, lean, twist); } else if (n.handsFor === 'fight') n.handsOn(null);
    if (S?.over && this.swing === S && !n.blow) this.swing = null;
  }
}

/**
 * Hands that are not fighting (D-133): held up, palms out, by somebody who has had enough; over their head (Eli); one to the
 * face; low and open, backing away (Faye). `what`, for `t` seconds so far. Called as the clips are played on.
 */
export function plead(n, what, t) {
  const P = (n._plead ??= { l: goal(), r: goal(), w: 0 }), k = n.scale, o = n.obj.position, sn = Math.sin(n.yaw), cs = Math.cos(n.yaw), rx = -cs, rz = sn, ey = o.y + EYES * k;
  const put = (h, p, f, q) => { h.p.set(o.x + (rx * p[0] + sn * p[2]) * k, ey + p[1] * k, o.z + (rz * p[0] + cs * p[2]) * k); h.f.set(rx * f[0] + sn * f[2], f[1], rz * f[0] + cs * f[2]).normalize(); h.n.set(rx * q[0] + sn * q[2], q[1], rz * q[0] + cs * q[2]).normalize(); };
  // (On their own head, wherever it has got to: its bone's own frame, x to their right, y up out of the crown, z out of the face.)
  const own = (h, p, f, q) => { n.headAt(h.p); n._head.getWorldQuaternion(_hq); h.p.add(_hv.set(-p[0], p[1], p[2]).multiplyScalar(k).applyQuaternion(_hq)); h.f.set(-f[0], f[1], f[2]).applyQuaternion(_hq).normalize(); h.n.set(-q[0], q[1], q[2]).applyQuaternion(_hq).normalize(); };
  const bob = Math.sin(t * 5.2) * 0.012, L = n.sheet.limbs, able = [L.leftArm > 0, L.rightArm > 0]; let lean = 0, one = null;
  if (what === 'cover') {
    // Arms up over the head and the head down between them.
    for (const [h, sg] of [[P.l, -1], [P.r, 1]]) own(h, [sg * 0.055, 0.2 + bob * 0.4, sg > 0 ? 0.015 : -0.045], [-sg * 0.8, 0.12, -0.55], [-sg * 0.35, -1, 0]); lean = 0.42; n.dipNeck = 0.42;
  } else if (what === 'face') { own(P.r, [0.078, 0.055 + bob * 0.3, 0.07], [-0.12, 0.95, 0.12], [-0.85, 0, -0.5]); one = 'r'; n.dipNeck = 0.14; }
  else if (what === 'open') for (const [h, sg] of [[P.l, -1], [P.r, 1]]) put(h, [sg * 0.22, -0.46 + bob, 0.36], [sg * 0.15, 0.35, 0.9], [0, 0.85, 0.35]);
  else if (what === 'beg') {
    // On their knees: both hands up and open before their face, shaking, the head ducked between them (their eyes on you).
    const sh = Math.sin(t * 29) * 0.004, y = n.headAt(_hv).y - ey + 0.05; for (const [h, sg] of [[P.l, -1], [P.r, 1]]) put(h, [sg * (0.2 + 0.02 * Math.sin(t * 1.3)), y - 0.06 + bob + sh * sg, 0.4], [-sg * 0.1, 1, 0.22], [-sg * 0.12, -0.05, 1]); lean = 0.1; n.dipNeck = -0.12;
  }
  else for (const [h, sg] of [[P.l, -1], [P.r, 1]]) put(h, [sg * 0.27, -0.09 + bob + (sg > 0 ? 0.02 : 0), 0.31], [-sg * 0.06, 1, 0.12], [0, -0.1, 1]);              // up, palms out
  P.w = Math.min(1, P.w + 0.12);
  P.l.drive = P.r.drive = ease(P.w); n.handsFor = 'plead'; n.reaching().to(able[0] && one !== 'r' ? P.l : null, able[1] ? P.r : null, lean);
}
export function pleadEnd(n) { if (n._plead) n._plead.w = 0; if (n.handsFor === 'plead') n.handsOn(null); n.dipNeck = 0; }

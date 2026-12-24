// The Mouton sisters at their work (phase 4, build 1; done over in D-120). Matt, Dec 22: "The woman pushing the hand
// cart needs to actually have her hands on the handles while she's pushing it", and "They need to actually look like
// they are doing something to the body before putting it into the cart."
//
// The Story lock's "Lore: the dead": they come with their handcart, wash and wrap the body and take it away, quietly
// and at any hour. So: one pushes the cart, her hands on its handles and its wheels turning, the other walks with her;
// the cart is left a little way off, its open end to the body; they kneel one each side; they turn the body on its back
// and lay it straight; they wash it, a cloth in the hand; they draw linen up over it from the feet and tie it; they
// lift it between them, carry it to the cart and slide it on; and she takes the handles again and they go.
// Inside a building there is no cart: they carry the body out between them.
//
// Their legs and backs are the clips'; their hands are put to the work itself (src/reach.js). src/bodies.js decides
// when they are sent for and what becomes of the body's record; this is only the doing of it.
import * as THREE from 'three';
import { NPC } from './npc.js';
import { makeBodyCart, makeWrapped } from './models/market.js';
import { M as MAT } from './models/materials.js';
import { mergedByMaterial } from './area.js';

/**
 * kneel     metres from the line the body lies along that each of them kneels
 * along     where along the body (metres from its middle toward the head) each of them kneels
 * settle, lay, wash, wrap, tie   seconds getting down to it, laying the body straight, washing it, drawing the linen up
 *           over it, and tying that
 * lift      seconds taking hold, standing up with it, and letting it down onto the cart; carryUp: how high it is carried
 * pace, turn   metres and radians a second they carry it at; swing: radians a second the cart is turned about at
 * park      metres from the middle of the body to the middle of the cart where it is left
 * ahead     metres in front of her that the handles are as she pushes; bend: how far she leans to it
 * wait      seconds after which one who cannot get to the body at all starts from where she is; near: the same for the
 *           last few steps to where she kneels
 */
export const WORK = {
  kneel: 0.47, along: [0.3, -0.34], settle: 0.9, lay: 2.4, wash: 6.5, wrap: 3, tie: 2.2,
  lift: [0.9, 1.3, 1.1], carryUp: 0.8, stand: 0.47, pace: 0.55, turn: 0.75, swing: 0.6, park: 2.35, ahead: 0.36, bend: 0.12, wait: 40, near: 8,
};
const UP = new THREE.Vector3(0, 1, 0), DOWN = new THREE.Vector3(0, -1, 0), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3();
const ease = (u) => { const t = Math.max(0, Math.min(1, u)); return t * t * (3 - 2 * t); };
const turned = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
const goal = () => ({ p: new THREE.Vector3(), f: new THREE.Vector3(0, 0, 1), n: new THREE.Vector3(0, -1, 0), firm: false });

/** One body to be collected: `n` lying in the place `A`, the two who have come for it, from where, with a cart or not. */
export class Collection {
  constructor({ A, n, rec, two, from, cart, player, onLoaded }) {
    this.A = A; this.n = n; this.rec = rec; this.two = two; this.from = from; this.player = player; this.onLoaded = onLoaded;
    // (The door of the building they are in: where they go out. In the street, where they came from.)
    const at = cart ? null : (A.doors || []).find((d) => d.to === 'town')?.pos; this.door = at ? at.clone() : new THREE.Vector3(...from);
    this.phase = 'come'; this.step = 'walk'; this.t = 0; this.st = 0; this.load = null; this.cart = null; this.trouble = false;
    this.hands = two.map(() => [goal(), goal()]); this.routes = [null, null]; this.cloths = [];
    if (cart) this.cart = this.makeCart();
    // (Her hands go to the handles where the cart has come to with this very step of hers, not where it was a moment ago.)
    two[0].holding = () => { if (this.cart && this.pushing) this.pushed(0); };
    this.sendTo();
  }

  // ---- The cart ----
  makeCart() {
    const model = makeBodyCart(), g = new THREE.Group(); g.name = 'sisters-handcart'; g.userData = { ...model.userData };
    const frame = mergedByMaterial(model.getObjectByName('frame'), 'cart-frame'), wheels = model.getObjectByName('axle'), at = wheels.position.clone(); wheels.position.set(0, 0, 0);
    const axle = mergedByMaterial(wheels, 'cart-axle'); axle.position.copy(at);
    g.add(frame, axle); this.A.group.add(g);
    const R = NPC.RAPIER, body = this.A.world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased());
    this.A.world.createCollider(R.ColliderDesc.cuboid(0.42, 0.3, 0.86).setTranslation(0, 0.42, 0).setCollisionGroups(NPC.PEOPLE_GROUPS), body);
    const C = { g, body, axle, yaw: 0, roll: 0 }, o = this.two[0].obj.position;
    C.yaw = Math.atan2(this.n.obj.position.x - o.x, this.n.obj.position.z - o.z); this.two[0].yaw = C.yaw;
    this.cart = C; this.pushed(0);
    return C;
  }
  /** Put the cart's middle at x, z, turned by `yaw`; its wheels roll as far as it went. */
  cartTo(x, y, z, yaw) {
    const C = this.cart, p = C.g.position, went = (x - p.x) * Math.sin(yaw) + (z - p.z) * Math.cos(yaw);
    if (Math.abs(went) < 1) { C.roll += went / C.g.userData.wheel; C.axle.rotation.x = C.roll; }
    p.set(x, y, z); C.yaw = yaw; C.g.rotation.y = yaw;
    C.body.setNextKinematicTranslation(p); C.body.setNextKinematicRotation(C.g.quaternion);
  }
  /** Pushed: the cart goes ahead of her, and comes round after her a little slower than she turns. */
  pushed(dt) {
    const C = this.cart, a = this.two[0], o = a.obj.position, off = turned(C.yaw, a.yaw), D = WORK.ahead + C.g.userData.handAt;
    let yaw = C.yaw + Math.sign(off) * Math.min(Math.abs(off), dt * 2.2); const left = turned(yaw, a.yaw); if (Math.abs(left) > 0.45) yaw = a.yaw - Math.sign(left) * 0.45;
    const hx = o.x + Math.sin(a.yaw) * WORK.ahead, hz = o.z + Math.cos(a.yaw) * WORK.ahead, H = C.g.userData.handAt;
    this.cartTo(hx + Math.sin(yaw) * H, o.y, hz + Math.cos(yaw) * H, yaw);
    this.onHandles();
    return D;
  }
  /** Her hands on its handles, wherever it is. */
  onHandles() {
    const C = this.cart, G = this.hands[0], s = Math.sin(C.yaw), c = Math.cos(C.yaw), p = C.g.position;
    C.g.userData.grips.forEach(([x, y, z], i) => { G[i].p.set(p.x + c * x + s * z, p.y + y, p.z - s * x + c * z); G[i].f.set(s, -0.12, c).normalize(); G[i].n.copy(DOWN); G[i].firm = true; });
    this.two[0].handsOn(G[0], G[1], WORK.bend, 'cart');
  }

  // ---- Where they go ----
  /** On ground people walk on, near enough to where it was asked for, and at that height. */
  clear(x, y, z, slack = 0.3) { const q = this.A.onNav(x, y, z); return Math.hypot(q.x - x, q.z - z) < slack && Math.abs(q.y - y) < 0.7 ? q : null; }
  /** Send somebody by way of these points in turn; `yaw`: which way they face at the last. */
  route(i, points, yaw) { const m = this.two[i]; this.routes[i] = { points: points.slice(1), yaw, t: 0, to: points[0] }; this.leg(m, points[0], points.length === 1 ? yaw : null); }
  leg(m, p, yaw) { const o = m.obj.position; m.timer = 1e9; m.sendTo(NPC.point(p, 'stand', yaw ?? Math.atan2(p.x - o.x, p.z - o.z))); }
  /** Whether somebody is where they were sent (or has had long enough: they start from where they are). */
  there(i, dt) {
    const m = this.two[i], r = this.routes[i]; m.timer = 1e9; if (!r) return true;
    r.t += dt;
    // (Two of them making for places beside one another can stand a step short of them for good: near enough, and no longer
    //  getting anywhere, is there. The last step is taken by hand: `ease`.)
    const o = m.obj.position, was = r.was || (r.was = { x: o.x, z: o.z, t: 0 }); if (Math.hypot(o.x - was.x, o.z - was.z) > 0.15) { was.x = o.x; was.z = o.z; was.t = 0; } else was.t += dt;
    const near = was.t > 0.8 && Math.hypot(r.to.x - o.x, r.to.z - o.z) < (this.step === 'walk' ? 1.5 : r.points.length ? 0.9 : 0.75);
    // (Nor is she to go to and fro before a gap somebody is in the way of: a few seconds no nearer, and close by, will do.)
    const d = Math.hypot(r.to.x - o.x, r.to.z - o.z); if (d < (r.best ?? 1e9) - 0.2) { r.best = d; r.bt = r.t; }
    if (!near && !(d < 2.5 && r.t - (r.bt || 0) > 4) && !(m.state === 'act' && m.spot?.temp)) { if (r.t < (this.step === 'kneel' && !r.points.length ? WORK.near : WORK.wait)) return false; }
    if (r.points.length) { const p = r.points.shift(); r.t = 0; r.to = p; r.was = null; r.best = null; r.bt = 0; this.leg(m, p, r.points.length ? null : r.yaw); return false; }
    this.routes[i] = null; return true;
  }
  /** Move somebody to a place by small steps (kneeling down to it, carrying): at most `speed` metres a second, facing
   *  `yaw`. The legs step if they go far enough to need it. Returns the metres left. */
  ease(i, x, y, z, yaw, dt, speed = WORK.pace, stand = 'Idle_Loop') {
    const m = this.two[i], o = m.obj.position, dx = x - o.x, dz = z - o.z, d = Math.hypot(dx, dz), k = d > 1e-4 ? Math.min(1, speed * dt / d) : 0;
    const nx = o.x + dx * k, nz = o.z + dz * k, q = this.A.onNav(nx, y, nz), ny = Math.hypot(q.x - nx, q.z - nz) < 0.4 ? q.y : y;
    m.agent.teleport({ x: nx, y: ny, z: nz }); m.agent.resetMoveTarget(); o.set(nx, ny, nz);
    m.yaw += turned(m.yaw, yaw) * Math.min(1, dt * 5); if (m.spot) m.spot.yaw = m.yaw;
    const v = dt > 0 ? d * k / dt : 0;
    if (stand) { if (v > 0.12) { m.play(m.walk, { fade: 0.25 }); m.current.setEffectiveTimeScale(Math.max(0.55, Math.min(1.4, v / 0.95))); } else m.play(stand, { fade: this.step === 'up' ? WORK.lift[1] * 0.9 : 0.35 }); }        // (up off their knees as it comes up)
    return d * (1 - k);
  }
  /** Down on one knee over the work: the kneeling clip, held about where it is right down, and breathing. */
  kneel(i) {
    const m = this.two[i]; m.play('Fixing_Kneeling', { fade: 0.55 });
    m.current.setEffectiveTimeScale(0); m.current.time = 1.5 + 0.25 * Math.sin(this.t * 1.1 + i * 2);
  }

  /** They set out for the body, or for where it is now: the cart to a little way off, its open end to the body, and
   *  the other straight to her side of it. */
  sendTo() {
    const { A, n, two: [a, b] } = this, c = n.fightPos(_a).clone(), y = A.floorAt(c.x, c.y, c.z); c.y = y;
    this.phase = 'come'; this.step = 'walk'; this.t = 0; this.st = 0; this.at = c.clone(); n.laying = null; n.blend = null;
    if (this.load) { this.load.removeFromParent(); this.load.userData.dispose(); this.load = null; n.obj.visible = true; }
    const o = a.obj.position;
    if (this.cart) {
      let best = null, bs = Infinity; const H = this.cart.g.userData.handAt + WORK.ahead, way = Math.atan2(c.x - o.x, c.z - o.z);
      for (let k = 0; k < 16; k++) {
        const yaw = way + k * Math.PI / 8, s = Math.sin(yaw), z = Math.cos(yaw);                 // (the way the cart will point: at the body)
        const K = this.clear(c.x - s * WORK.park, y, c.z - z * WORK.park), B = this.clear(c.x - s * (WORK.park + H), y, c.z - z * (WORK.park + H)), F = this.clear(c.x - s * 1.2, y, c.z - z * 1.2, 0.4);
        if (!K || !B || !F) continue;
        const score = Math.abs(turned(way, yaw)) * 2.2 + Math.hypot(B.x - o.x, B.z - o.z) * 0.25;
        if (score < bs) { bs = score; best = { yaw, K, B }; }
      }
      // (No room for it anywhere near: it is left where she can get to, and they carry the body that far.)
      if (!best) { const q = A.onNav(c.x - Math.sin(way) * 3.4, y, c.z - Math.cos(way) * 3.4), yaw = Math.atan2(c.x - q.x, c.z - q.z); best = { yaw, B: q, K: { x: q.x + Math.sin(yaw) * H, y: q.y, z: q.z + Math.cos(yaw) * H } }; }
      this.parkAt = best;
      this.route(0, [best.B], best.yaw);
    } else { this.places(); for (const i of [0, 1]) this.route(i, [this.K[i]], this.K[i].yaw); return; }
    const q = A.onNav(c.x + (o.x - c.x) * 0.02, y, c.z), away = this.cart ? this.parkAt.yaw + 2.2 : 0, p = this.clear(c.x + Math.sin(away) * 1.1, y, c.z + Math.cos(away) * 1.1, 0.5) || q;
    this.route(1, [p], Math.atan2(c.x - p.x, c.z - p.z));
  }

  // ---- The work ----
  tick(dt) {
    this.t += dt; this.st += dt;
    const { n, two: [a, b], player } = this;
    if (this.phase === 'come' || this.phase === 'wash') if (player.dragging === n && this.step !== 'walk') { this.unhand(); this.dropCloths(); this.sendTo(); }
    this[this.phase](dt);
  }
  next(step) { this.step = step; this.st = 0; }
  unhand() { this.pushing = false; for (const m of this.two) if (!m.gone) m.handsOn(null); }

  come(dt) {
    const { n, two: [a, b], cart } = this, c = n.fightPos(_a);
    if (this.step === 'walk') {
      this.pushing = !!cart; if (cart) this.pushed(dt);
      // (The body has been moved since they set out: they follow it.)
      if ((this.re = (this.re || 0) + dt) > 3) { this.re = 0; if (Math.hypot(c.x - this.at.x, c.z - this.at.z) > 1) { this.sendTo(); return; } }
      const here = this.there(0, dt); this.bThere = this.there(1, dt) || this.bThere;
      if (here) { if (player0(this) || n.rag?.active) { this.st = 0; return; } this.next(cart ? 'park' : 'kneel'); }
    } else if (this.step === 'park') {
      // The last of it: the cart brought round to point at the body, she walking round behind it.
      this.pushing = false; const P = this.parkAt, C = cart.g.position, off = turned(cart.yaw, P.yaw), dx = P.K.x - C.x, dz = P.K.z - C.z, d = Math.hypot(dx, dz);
      const k = d > 1e-3 ? Math.min(1, 0.7 * dt / d) : 1, yaw = cart.yaw + Math.sign(off) * Math.min(Math.abs(off), WORK.swing * dt);
      this.cartTo(C.x + dx * k, P.K.y, C.z + dz * k, yaw); this.behind(dt);
      if ((d < 0.03 && Math.abs(off) < 0.03) || this.st > 8) {
        a.handsOn(null); this.places(); this.next('kneel');
        // (Round the side of the cart, not through it.)
        const s = Math.sin(yaw), z = Math.cos(yaw), side = this.sideOf[0], o = C, w = (f, r) => this.A.onNav(o.x + s * f + z * r * side, o.y, o.z + z * f - s * r * side);
        this.route(0, [w(-1.2, 0.95), w(0.9, 0.95), this.K[0]], this.K[0].yaw);
        this.route(1, [this.K[1]], this.K[1].yaw);
      }
    } else if (this.step === 'kneel') {
      const x = this.there(0, dt), y = this.there(1, dt);
      if (x && y) { this.phase = 'wash'; this.t = 0; this.next('settle'); }
    }
  }
  /** Behind the cart, her hands on it, stepping as it turns (she is where its handles are). */
  behind(dt) {
    const C = this.cart, D = C.g.userData.handAt + WORK.ahead, p = C.g.position;
    this.ease(0, p.x - Math.sin(C.yaw) * D, p.y, p.z - Math.cos(C.yaw) * D, C.yaw, dt, 1.5);
    this.onHandles();
  }
  /**
   * Where the body can be laid straight with room to kneel on both sides of it: as it lies, if that is clear; else turned
   * round, or its hips drawn out a little way (somebody slumped against a wall or a bar, or half under a table).
   */
  room(lie) {
    const { A } = this, { x: hx, y, z: hz } = lie.hips, tries = [];
    const fits = (x, z, yaw) => {
      const s = Math.sin(yaw), c = Math.cos(yaw), p = (f, r, slack) => this.clear(x + s * f + c * r, y, z + c * f - s * r, slack);
      return p(0, 0, 0.1) && p(-0.88, 0, 0.12) && p(0.75, 0, 0.12) && [-1, 1].every((d) => p(0.56, d * WORK.kneel, 0.15) && p(-0.08, d * WORK.kneel, 0.15) && p(0.24, d * (WORK.kneel + 0.2), 0.2));
    };
    for (let k = 0; k < 16; k++) for (const out of [0, 0.35, 0.7, 1.05]) for (let j = 0; j < (out ? 8 : 1); j++) {
      const turn = turned(0, k * Math.PI / 8), a = j * Math.PI / 4; tries.push({ yaw: lie.yaw + turn, x: hx + Math.sin(a) * out, z: hz + Math.cos(a) * out, y, cost: Math.abs(turn) * 0.45 + out });
    }
    tries.sort((a, b) => a.cost - b.cost);
    return tries.find((t) => fits(t.x, t.z, t.yaw)) || tries[0];
  }
  /** Which side of the body each of them kneels, and where: she who pushed on the side the cart's handles are nearer. */
  places() {
    const { A, n, two } = this, L = this.lay = this.room(n.rag.lie()), u = { x: Math.sin(L.yaw), z: Math.cos(L.yaw) }, y = A.floorAt(L.x, L.y, L.z);
    const mid = { x: L.x + u.x * 0.26, z: L.z + u.z * 0.26 };
    const spot = (side, along) => { const x = mid.x + u.x * along + u.z * side * WORK.kneel, z = mid.z + u.z * along - u.x * side * WORK.kneel; return { x, y, z, side, yaw: Math.atan2(-u.z * side, u.x * side) }; };
    // (Whichever way round is less of a walk for the two of them.)
    const walk = (i, k) => { const p = two[i].obj.position, w = A.query.computePath(p, A.onNav(k.x, k.y, k.z)); let q = p, d = 0; for (const v of w?.path || []) { d += Math.hypot(v.x - q.x, v.z - q.z); q = v; } return d + Math.hypot(k.x - q.x, k.z - q.z); };
    const ways = [1, -1].map((sa) => { const K = [spot(sa, WORK.along[0]), spot(-sa, WORK.along[1])], d = K.map((k, i) => walk(i, k)); return { K, cost: Math.max(...d) + 0.3 * Math.min(...d) }; });
    this.K = ways[ways[0].cost <= ways[1].cost ? 0 : 1].K;
    this.sideOf = [this.cart ? (Math.sign((this.K[0].x - this.cart.g.position.x) * Math.cos(this.cart.yaw) - (this.K[0].z - this.cart.g.position.z) * Math.sin(this.cart.yaw)) || 1) : 1];
  }
  /** Where a bone of the body is (the top of it, `up` metres over the bone), or null where that part is gone. */
  boneAt(name, up, out) { const b = this.n.rag?.bones[name]; if (!b || b.scale.x < 0.01) return null; b.getWorldPosition(out); out.y += up; return out; }
  /** Put one hand of theirs on a point: fingers away from her, palm down onto it. */
  put(i, h, x, y, z, { flat = 0.25, firm = false } = {}) {
    const G = this.hands[i][h], yaw = this.two[i].yaw; G.p.set(x, y, z); G.f.set(Math.sin(yaw), -flat, Math.cos(yaw)).normalize(); G.n.copy(DOWN); G.firm = firm; return G;
  }
  /** Which of two points is for her left hand (0) and which for her right (1). */
  sort(i, p, q) { const yaw = this.two[i].yaw, l = (v) => v.x * Math.cos(yaw) - v.z * Math.sin(yaw); return l(p) >= l(q) ? [p, q] : [q, p]; }

  wash(dt) {
    const { n, two: [a, b] } = this, W = WORK, S = this.step;
    for (const i of [0, 1]) { this.two[i].timer = 1e9; if (S !== 'settle' || this.st > 0.1) this.ease(i, this.K[i].x, this.K[i].y, this.K[i].z, this.K[i].yaw, dt, 0.8, null); this.kneel(i); }
    const at = (name, up, d) => this.boneAt(name, up, new THREE.Vector3()) || d;
    const chest = at('spine_02', 0.12) || this.at, hips = at('pelvis', 0.12) || this.at;
    // Hands on the body as it is turned and laid straight: hers at the shoulders, her sister's at the hip and the knee.
    const lay = () => {
      const [p, q] = this.sort(0, at('upperarm_l', 0.07, chest), at('upperarm_r', 0.07, chest)), near = (x, y) => { const o = b.obj.position; return Math.hypot(x.x - o.x, x.z - o.z) < Math.hypot(y.x - o.x, y.z - o.z) ? x : y; };
      const knee = near(at('calf_l', 0.08, hips), at('calf_r', 0.08, hips)), [r, s] = this.sort(1, hips, knee);
      a.handsOn(this.put(0, 0, p.x, p.y, p.z), this.put(0, 1, q.x, q.y, q.z), 0.3, 'body'); b.handsOn(this.put(1, 0, r.x, r.y, r.z), this.put(1, 1, s.x, s.y, s.z), 0.3, 'body');
    };
    if (S === 'settle') { lay(); if (this.st > W.settle) this.next('lay'); }
    else if (S === 'lay') {
      n.layOut(ease(this.st / W.lay), this.lay); lay();
      if (this.st >= W.lay) { n.layOut(1, this.lay); this.laid = n.laidAt(); this.next('wash'); this.cloths = [0, 1].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.025, 0.1), MAT.linen()); m.name = 'cloth'; this.A.group.add(m); return m; }); }
    } else if (S === 'wash') {
      // A cloth in the right hand, wiped over the brow and the chest in short strokes; her sister does the arms and the legs.
      const t = this.st, L = this.laid, u = { x: Math.sin(L.yaw), z: Math.cos(L.yaw) }, w = Math.sin(t * 4.2), v = Math.cos(t * 2.1);
      const face = at('Head', 0.13, chest), high = t % 3.2 < 1.7 && n.rag.bones.Head.scale.x > 0.01;
      const P = high ? { x: face.x + u.x * (0.09 + 0.035 * v), y: face.y, z: face.z + u.z * (0.09 + 0.035 * v) } : { x: chest.x + u.x * 0.1 * v, y: chest.y + 0.01, z: chest.z + u.z * 0.1 * v };
      P.x += u.z * 0.075 * w; P.z -= u.x * 0.075 * w;
      const sh = this.sort(0, at('upperarm_l', 0.07, chest), at('upperarm_r', 0.07, chest))[0];
      a.handsOn(this.put(0, 0, sh.x, sh.y, sh.z), this.put(0, 1, P.x, P.y, P.z, { flat: 0.1 }), 0.36, 'body');
      const o = b.obj.position, side = ['l', 'r'].sort((x, y) => { const p = at('hand_' + x, 0, hips), q = at('hand_' + y, 0, hips); return Math.hypot(p.x - o.x, p.z - o.z) - Math.hypot(q.x - o.x, q.z - o.z); })[0];
      const legs = t % 4.6 > 2.3, k0 = legs ? at('thigh_' + side, 0.1, hips) : at('lowerarm_' + side, 0.06, chest), k1 = legs ? at('calf_' + side, 0.09, hips) : at('hand_' + side, 0.05, hips), f = 0.5 + 0.42 * Math.sin(t * 2.7);
      const Q = { x: k0.x + (k1.x - k0.x) * f, y: k0.y + (k1.y - k0.y) * f, z: k0.z + (k1.z - k0.z) * f }, rest = legs ? hips : at('hand_' + side, 0.06, hips);
      b.handsOn(this.put(1, 0, rest.x, rest.y, rest.z), this.put(1, 1, Q.x, Q.y, Q.z, { flat: 0.1 }), 0.36, 'body');
      this.cloths.forEach((m, i) => { const g = this.hands[i][1], h = this.two[i].reach?.arm.r; m.visible = !!h && h.w > 0.5; m.position.copy(g.p); if (h) { h.hand.getWorldPosition(m.position).addScaledVector(h.f, 0.08); m.position.y -= 0.035; } m.rotation.y = this.two[i].yaw + 0.3 * w; });
      if (this.st > W.wash) { this.dropCloths(); this.next('wrap'); this.load = makeWrapped(L.long + 0.06); this.load.userData.show(0); this.load.position.set(L.x, L.y, L.z); this.load.rotation.y = L.yaw; this.A.group.add(this.load); }
    } else if (S === 'wrap') {
      // The linen drawn up over them from the feet, a hand at each edge of it: her sister as far as the waist, then she.
      const L = this.laid, k = ease(this.st / W.wrap), u = { x: Math.sin(L.yaw), z: Math.cos(L.yaw) }, edge = (k - 0.5) * L.long;
      this.load.userData.show(k, 1);
      const hand = (i, s) => {
        const lo = i ? -0.78 : -0.2, hi = i ? 0.12 : 0.86, m = Math.max(lo, Math.min(hi, edge)), side = this.K[i].side, far = s ? 0.2 : -0.06;
        // (One hand on the near edge, the other reached over to the far one.)
        return { x: L.x + u.x * (m + (s ? 0.06 : -0.04)) + u.z * side * (0.17 - far - 0.05), y: L.y + 0.24, z: L.z + u.z * (m + (s ? 0.06 : -0.04)) - u.x * side * (0.17 - far - 0.05) };
      };
      for (const i of [0, 1]) { const [p, q] = this.sort(i, hand(i, 0), hand(i, 1)); this.two[i].handsOn(this.put(i, 0, p.x, p.y, p.z), this.put(i, 1, q.x, q.y, q.z), 0.36, 'body'); }
      if (this.st >= W.wrap) { n.obj.visible = false; this.next('tie'); }
    } else if (S === 'tie') {
      // Drawn in and tied with cord in four places, from the feet up: her sister the lower two, she the upper two.
      const L = this.laid, k = Math.min(1, this.st / W.tie), u = { x: Math.sin(L.yaw), z: Math.cos(L.yaw) }, second = k > 0.5 ? 1 : 0, tug = 0.05 * Math.abs(Math.sin(k * Math.PI * 4));
      this.load.userData.show(1, 1 - k);
      for (const i of [0, 1]) {
        const al = ((i ? [0.13, 0.36] : [0.62, 0.83])[second] - 0.5) * L.long, m = Math.max(i ? -0.72 : 0, Math.min(i ? 0 : 0.6, al)), side = this.K[i].side;
        const h = (d) => ({ x: L.x + u.x * (m + d) + u.z * side * 0.1, y: L.y + 0.25 + tug, z: L.z + u.z * (m + d) - u.x * side * 0.1 }), [p, q] = this.sort(i, h(-0.05 - tug), h(0.05 + tug));
        this.two[i].handsOn(this.put(i, 0, p.x, p.y, p.z), this.put(i, 1, q.x, q.y, q.z), 0.34, 'body');
      }
      if (this.st >= W.tie) { this.load.userData.show(1); this.phase = 'lift'; this.t = 0; this.next('hold'); this.B = { x: L.x, y: L.y, z: L.z, yaw: L.yaw, up: 0 }; this.plan(); }
    }
  }
  dropCloths() { for (const m of this.cloths) { m.removeFromParent(); m.geometry.dispose(); } this.cloths = []; }

  /** The way the wrapped body goes to the cart: turned in line with it in front of its open end, then slid on. */
  plan() {
    const B = this.B;
    if (!this.cart) return;
    const C = this.cart, yaw = Math.abs(turned(B.yaw, C.yaw)) <= Math.PI / 2 ? C.yaw : C.yaw + Math.PI, p = C.g.position;
    this.go1 = { x: p.x + Math.sin(C.yaw) * 1.85, z: p.z + Math.cos(C.yaw) * 1.85, yaw }; this.go2 = { x: p.x, z: p.z, yaw };
  }
  /** The two of them at its sides, their hands under it; `turnTo`: the way they are going, which they half turn to. */
  carried(dt, speed, go = null) {
    const B = this.B, u = { x: Math.sin(B.yaw), z: Math.cos(B.yaw) }, y = B.y + B.up;
    this.load.position.set(B.x, y, B.z); this.load.rotation.set(0, B.yaw, 0);
    for (const i of [0, 1]) {
      const s = this.K[i].side, al = WORK.along[i] * 1.05, x = B.x + u.x * al + u.z * s * WORK.stand, z = B.z + u.z * al - u.x * s * WORK.stand, face = Math.atan2(-u.z * s, u.x * s);
      const yaw = go == null ? face : face + Math.max(-0.75, Math.min(0.75, turned(face, go)));
      if (this.step !== 'hold') this.ease(i, x, B.y, z, yaw, dt, speed);
      const h = (d) => ({ x: B.x + u.x * (al + d) + u.z * s * 0.15, y: y + 0.02, z: B.z + u.z * (al + d) - u.x * s * 0.15 }), [p, q] = this.sort(i, h(-0.19), h(0.19));
      // (Under it, palms up.)
      const G = [p, q].map((v, k) => { const g = this.hands[i][k]; g.p.set(v.x, v.y, v.z); g.f.set(-u.z * s, -0.1, u.x * s).normalize(); g.n.copy(UP); g.firm = this.step !== 'hold'; return g; });
      this.two[i].handsOn(G[0], G[1], this.step === 'hold' ? 0.42 : 0.42 - 0.3 * Math.min(1, B.up / WORK.carryUp), 'body');
    }
  }
  /** Move what they carry toward `to`, at the pace they carry it. True when it is there. */
  bear(to, dt) {
    const B = this.B, dx = to.x - B.x, dz = to.z - B.z, d = Math.hypot(dx, dz), off = turned(B.yaw, to.yaw), k = d > 1e-4 ? Math.min(1, WORK.pace * dt / d) : 1;
    B.x += dx * k; B.z += dz * k; B.yaw += Math.sign(off) * Math.min(Math.abs(off), WORK.turn * dt);
    this.carried(dt, 1.4, d > 0.05 ? Math.atan2(dx, dz) : null);
    return d * (1 - k) < 0.02 && Math.abs(off) < 0.02;
  }
  lift(dt) {
    const [hold, up, down] = WORK.lift, B = this.B; for (const m of this.two) m.timer = 1e9;
    if (this.step === 'hold') { this.kneel(0); this.kneel(1); this.carried(dt, 0.5); if (this.st > hold) this.next('up'); }
    else if (this.step === 'up') { B.up = WORK.carryUp * ease(this.st / up); this.carried(dt, 0.7); if (this.st >= up) this.next(this.cart ? 'across' : 'ends'); }
    else if (this.step === 'across') { if (this.bear(this.go1, dt) || this.st > 14) this.next('on'); }
    else if (this.step === 'on') { if (this.bear(this.go2, dt) || this.st > 8) this.next('down'); }
    else if (this.step === 'down') {
      const k = ease(this.st / down), bed = this.cart.g.userData.bed; B.up = WORK.carryUp + (bed - WORK.carryUp) * k; this.carried(dt, 0.5);
      if (this.st >= down) {
        // On the cart: it goes where the cart goes. The body itself is gone from the place now, and its record with it.
        this.cart.g.attach(this.load); this.unhand(); this.onLoaded(); this.n = null;
        this.phase = 'go'; this.t = 0; this.next('round');
        const C = this.cart, s = Math.sin(C.yaw), z = Math.cos(C.yaw), o = C.g.position, H = C.g.userData.handAt + WORK.ahead, a = this.two[0].obj.position, side = Math.sign((a.x - o.x) * z - (a.z - o.z) * s) || 1, w = (f, r) => this.A.onNav(o.x + s * f + z * r * side, o.y, o.z + z * f - s * r * side);
        this.route(0, [w(-1.3, 0.85), w(-H, 0)], C.yaw);
      }
    } else if (this.step === 'ends') {
      // No cart (indoors): they shift to its ends, one before and one behind, to take it through a door.
      const k = ease(this.st / 1.6); this.ends(dt, k, 0.9);
      if (this.st > 1.7) { this.onLoaded(); this.n = null; this.phase = 'go'; this.t = 0; this.next('out'); this.trail = []; this.leg(this.two[1], this.A.onNav(...this.from), null); }
    }
  }
  /** Carried by the ends: she who goes first (the second of them) has the end behind her, her sister the other in front
   *  of her. k: how far they have shifted from its sides to its ends. */
  ends(dt, k = 1, speed = 2.5) {
    const B = this.B, u = { x: Math.sin(B.yaw), z: Math.cos(B.yaw) }, long = this.load.children[0].geometry.boundingBox?.max.z ?? (this.load.children[0].geometry.computeBoundingBox(), this.load.children[0].geometry.boundingBox.max.z);
    if (k < 1) for (const i of [0, 1]) {
      const e = i ? 1 : -1, s = this.K[i].side, al = WORK.along[i] + (e * (long + 0.24) - WORK.along[i]) * k, off = WORK.stand * (1 - k);
      this.ease(i, B.x + u.x * al + u.z * s * off, B.y, B.z + u.z * al - u.x * s * off, B.yaw, dt, speed);
    }
    this.load.position.set(B.x, B.y + B.up - 0.1 * k, B.z); this.load.rotation.set(B.pitch || 0, B.yaw, 0, 'YXZ');
    for (const i of [0, 1]) {
      const e = i ? 1 : -1, G = this.hands[i];
      [0.15, -0.15].forEach((x, h) => { G[h].p.set(x, 0.04, e * (long - 0.1)).applyEuler(this.load.rotation).add(this.load.position); G[h].f.set(u.x * -e, -0.35, u.z * -e).normalize(); G[h].n.set(-u.z * Math.sign(x), 0, u.x * Math.sign(x)); G[h].firm = k >= 1; });
      if (i) { G[0].f.set(-u.x * 0.3, -1, -u.z * 0.3).normalize(); G[1].f.copy(G[0].f); }
      this.two[i].handsOn(G[0], G[1], i ? 0 : 0.1, 'body');
    }
    return long;
  }

  go(dt) {
    const { two: [a, b], cart, A } = this;
    if (this.step === 'round') {
      // Back to the handles; her sister waits by the wheel.
      b.timer = 1e9; if (b.state === 'act') b.play('Idle_Loop', { fade: 0.3 });
      if (this.there(0, dt)) {
        // The way they are going from here, which the cart is turned to first: about its own wheels, whichever way is clear.
        const o = cart.g.position, way = A.query.computePath({ x: o.x, y: o.y, z: o.z }, A.onNav(...this.from)); let to = Math.atan2(this.from[0] - o.x, this.from[2] - o.z);
        if (way?.success && way.path?.length > 1) for (const p of way.path) if (Math.hypot(p.x - o.x, p.z - o.z) > 1.5) { to = Math.atan2(p.x - o.x, p.z - o.z); break; }
        const D = cart.g.userData.handAt + WORK.ahead, off = turned(cart.yaw, to), room = (sg) => { const n = 6, span = sg * (Math.abs(off) + (Math.sign(off) === sg ? 0 : 2 * Math.PI - 2 * Math.abs(off))); for (let k = 1; k <= n; k++) { const y = cart.yaw + span * k / n; if (!this.clear(o.x - Math.sin(y) * D, o.y, o.z - Math.cos(y) * D, 0.45)) return false; } return true; };
        const sg = Math.sign(off) || 1; this.turnBy = room(sg) || !room(-sg) ? off : off - sg * 2 * Math.PI; this.next('about');
      }
    } else if (this.step === 'about') {
      const d = Math.sign(this.turnBy) * Math.min(Math.abs(this.turnBy), WORK.swing * dt * Math.min(1, 0.25 + this.st)); this.turnBy -= d;
      const p = cart.g.position; this.cartTo(p.x, p.y, p.z, cart.yaw + d); cart.axle.rotation.x = cart.roll; this.behind(dt);
      if (Math.abs(this.turnBy) < 0.01) {
        const [x, y, z] = this.from; a.leaving = b.leaving = true;
        a.sendTo(NPC.point(A.onNav(x, y, z), 'exit')); b.sendTo(NPC.point(A.onNav(x + 0.9, y, z), 'exit')); this.next('out');
      }
    } else if (cart || this.over) {      // (over: the cart has gone with the first of them, and her sister is a step behind. Without it the next frame took them for two coming out of a building, and the game stopped: D-130.)
      this.pushing = !this.over && !a.left && !a.gone; if (this.pushing) this.pushed(dt);
      else if (!this.over) { this.over = true; this.endCart(); }
      if (this.over && (b.left || b.gone)) this.done = true;
    } else {
      // Out of a building: the first of them finds the way, her sister comes after her by the length of the body.
      const T = this.trail, last = T[T.length - 1], B = this.B, D = this.door; let o = b.obj.position;
      // To the spot before the door as anybody walks; then straight at the door and through it, by hand (the crowd's own
      // walking stops a step short of a wall): she is gone as she comes to it, and what they carry goes on after her.
      if (!this.beyond && (b.left || b.gone || Math.hypot(o.x - this.from[0], o.z - this.from[2]) < 0.5 || this.t > 30)) {
        const out = _a.set(D.x - this.from[0], 0, D.z - this.from[2]); if (out.lengthSq() < 0.01) out.set(Math.sin(b.yaw), 0, Math.cos(b.yaw)); out.normalize();
        const p = b.left || b.gone ? last.clone() : o.clone(), way = new THREE.Vector3(D.x + out.x * 0.45 - p.x, 0, D.z + out.z * 0.45 - p.z), wall = way.length(); this.beyond = { p, way: way.normalize(), went: 0, wall };
      }
      if (this.beyond) {
        const X = this.beyond, v = 1.15 * dt; X.p.addScaledVector(X.way, v); X.went += v; o = X.p; b.timer = 1e9;
        if (!b.left && !b.gone) { if (X.went < X.wall) this.ease(1, o.x, o.y, o.z, Math.atan2(X.way.x, X.way.z), dt, 2.2); else b.leaving = b.left = true; }
      }
      if ((!last || Math.hypot(o.x - last.x, o.z - last.z) > 0.05)) T.push(o.clone());
      const long = this.load.children[0].geometry.boundingBox.max.z, span = 2 * (long + 0.24); let left = span, i = T.length - 1, at = T[0] || o;
      for (; i > 0 && left > 0; i--) { const d = T[i].distanceTo(T[i - 1]); if (d >= left) { at = _b.copy(T[i]).lerp(T[i - 1], left / d); left = 0; break; } left -= d; at = T[i - 1]; }
      // (Until she has gone that far, her sister stays at her own end.)
      const head = o, tail = left > 0 && T.length ? _c.set(head.x - Math.sin(B.yaw) * span, head.y, head.z - Math.cos(B.yaw) * span) : at;
      if (left > 0) B.yaw += turned(B.yaw, b.yaw) * Math.min(1, dt * 1.5); else B.yaw = Math.atan2(head.x - tail.x, head.z - tail.z);
      B.x = (head.x + tail.x) / 2; B.z = (head.z + tail.z) / 2; B.y = (head.y + tail.y) / 2; B.pitch = -Math.atan2(head.y - tail.y, span);
      this.ease(0, tail.x, tail.y, tail.z, B.yaw, dt, 2.2); this.ends(dt);
      if (this.beyond ? this.beyond.went > this.beyond.wall + span - 0.1 : this.t > 60) { this.done = true; if (!a.gone) a.leaving = a.left = true; }
    }
  }

  // ---- When it goes wrong, and when it is over ----
  endCart() { const C = this.cart; if (!C) return; C.g.removeFromParent(); C.g.traverse((o) => { if (o.isMesh) o.geometry.dispose(); }); this.A.world.removeRigidBody(C.body); this.cart = null; }
  /**
   * They stop where they are (one of them was struck, or frightened off). What they were carrying is put down there: the
   * body is itself again, lying where it was dropped. The cart is left standing: it is handed to whoever clears it away.
   */
  breakOff() {
    this.unhand(); this.dropCloths();
    const n = this.n;
    if (this.load && n) {
      const B = this.B, L = this.laid;
      this.load.removeFromParent(); this.load.userData.dispose(); this.load = null; n.obj.visible = true;
      if (B && (Math.hypot(B.x - L.x, B.z - L.z) > 0.05 || B.up > 0.05)) {
        const y = this.A.floorAt(B.x, B.y + 0.2, B.z), turn = turned(L.yaw, B.yaw), o = n.obj.position, dx = o.x - L.x, dz = o.z - L.z, s = Math.sin(turn), c = Math.cos(turn);
        n.yaw += turn; o.set(B.x + dx * c + dz * s, o.y - L.y + y, B.z - dx * s + dz * c); n.obj.rotation.set(0, n.yaw, 0); n.laying.y += y - L.y; n.limpRest();
      }
    } else if (this.load && !this.cart) { this.load.removeFromParent(); this.load.userData.dispose(); this.load = null; }
    // (Half turned over: they fall back limp.)
    if (n?.laying && !n.laying.done && !n.gone) { n.laying = null; n.blend = null; n.rag.start(); }
    const left = this.cart; this.cart = null; return left;
  }
  /** The place is being left: everything of theirs goes. */
  clearAway() {
    this.unhand(); this.dropCloths(); if (this.n) this.n.obj.visible = true;
    if (this.load) { this.load.removeFromParent(); this.load.userData.dispose(); this.load = null; }
    this.endCart();
  }
}
/** Whether the player has hold of the body just now. */
const player0 = (C) => C.player.dragging === C.n;

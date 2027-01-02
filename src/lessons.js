// What people show you (phase 4, build 9, D-161; the words are part 18 of the plan's "Phase 4 words", their place the Story chat's of Jan 2): Nola's Trick and Gus's Way, acted out.
// Nola gets close and takes your legs out from under you, and then you do it to her. Gus holds out his club, takes your swing on his arm and hits you on the wrist, and the club is on the
// ground; then he comes at you with it, slowly, until you have turned it aside. Nobody is hurt, nobody is frightened of it, and it is nothing to the law. Each is once.
//
// The Watch hall has no inside yet: Gus gives his lesson where he stands, out on his round. Royce's waits for Royce.
// While it goes on they are in a state of their own ('lesson', src/npc.js), and this has their feet, their arms and what a blow does to them.
import * as THREE from 'three';
import { FIGHT, inFront } from './combat.js';
import { Bout } from './bout.js';
import { PERK_WORDS as W } from './perks.js';

/**
 * melee     what your own has to be before they have anything to show you
 * near      metres from you they come to (Nola to trip you; after it, to be tripped; Gus). come, most: seconds they have to get there, and you to do your part; far: metres off at which it is over
 * trip      seconds her leg takes, and the share of it at which yours go; brush: when she says so, and how long she sees to her coat
 * offer     seconds: the club out of his belt, held out to you, in your hand
 * whack     seconds after your swing is turned that he has your wrist, that he says what it was, and that he goes for the club; stoop: seconds to pick it up
 * swing     seconds his own swing takes to come, and between them; parry: how many times longer your moment to turn it is
 */
export const LESSON = { melee: 30, near: [0.8, 1.12, 1.34], come: 7, most: 75, far: 7, trip: [0.86, 0.5], brush: [0.3, 2.5], offer: [0.45, 1.35, 1.9], whack: [0.42, 1.15, 3.4], stoop: [0.55, 1.15], swing: [1.05, 1.5], parry: 3.2 };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); }, turn = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
const goal = () => ({ p: V(), f: V(0, 0, 1), n: V(0, -1, 0), drive: 1, firm: true });

/**
 * player; area(); director; body: your own; clear(): the law has nothing on you, and nobody is after you; say(n, text); sound(kind, vol); rumble(kind); learn(id): it is yours;
 * arm(kind): that weapon up in your hand, or your hands down (null); how(kind): you are told what to do with your hands.
 */
export function makeLessons({ player, area, director, body, clear = () => true, say, sound = () => {}, rumble = () => {}, learn, arm, how = () => {} }) {
  let on = null; const words = (id) => W.lessons[id], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), A = { l: goal(), r: goal() };
  const api = {
    LESSON, get on() { return on; },
    /** Whether `n` has something to show you just now. */
    ready(n) { const id = n?.person?.id; return !on && (id === 'nola' || id === 'gus') && !player.sheet.perk(id) && player.sheet.skills.melee >= LESSON.melee && clear() && (n.state === 'act' || n.state === 'walk') && area().id === 'town'; },
    /** What you can ask them, for src/talk.js. talk: the conversation, which is over when you say yes. */
    reply(n, talk) {
      if (!api.ready(n)) return null; const id = n.person.id, L = words(id);
      return { you: L.ask, goto: () => ({ say: L.offer, replies: [{ you: L.yes, goto: () => { talk.close(); api.begin(n); return null; } }, { you: L.no, say: L.later, end: true }] }) };
    },
    begin(n) {
      if (!api.ready(n)) return false; const id = n.person.id; director.hold(id); n.offSpot(); n.fightMode(true); n.agent.resetMoveTarget(); n.curious = null; n.state = 'lesson'; n.play('Idle_Loop');
      on = n.lesson = { id, n, phase: 'come', t: 0, all: 0, tick, struck, coming, defence: () => (on?.phase === 'yours' && id === 'gus' ? 'parry' : null) }; arm(null); player.rooted = true; return true;
    },
    /** What the play screen says, and what E does, while you are having one: { key: 'E', does: 'Trip' } or null. */
    hint() { return on?.phase === 'yours' && on.id === 'nola' && player.tripAt(on.n) ? W.keys.nola : null; },
    stop() { end(false); }, tick(dt) { if (on) watch(dt); },
  };
  const go = (phase) => { on.phase = phase; on.t = 0; on.did = false; };
  /** Over: they go back to their day from where they stand. */
  function end(done) {
    const L = on; if (!L) return; on = null; const { n } = L; n.lesson = null; player.rooted = false; if (n.stance) n.stance.goal.sweep = null;
    if (L.mine) { player.sheet.remove('watch_club', 1); n.sheet.add('watch_club', 1); arm(null); L.mine = false; } if (L.club && !L.club.gone) { area().removeLoose(L.club); n.sheet.add('watch_club', 1); L.club = null; }
    if (n.gone || !n.sheet.alive) return; n.turns = null; n.bout?.end(); if (n.wields) n.takeUp(null); n.stand(false); if (n.handsFor === 'lesson' || n.handsFor === 'fight') n.handsOn(null); if (n.state === 'lesson') n.settle(area()); director.release(L.id); api.last = { id: L.id, done };
  }
  /** Each frame, wherever they are: what would stop it. */
  function watch(dt) {
    const L = on, { n } = L, p = n.obj.position; L.all += dt; L.t += n.state === 'lesson' ? 0 : dt;
    if (n.gone || !n.sheet.alive || player.gone || player.swimming || player.ladder || player.armed || flat(p, player.pos) > LESSON.far || !clear() || !['lesson', 'hit'].includes(n.state) || (L.phase === 'yours' && L.t > LESSON.most)) return end(false);
    // (Knocked down by you, she is up again in her own time; then it goes on.)
    if (L.phase === 'floored' && n.state === 'hit' && !n.floored?.rise) n.onlyShoved = true;
  }
  /** They come up to you, or keep about as far off as they mean to be, facing you. Returns whether they are there. */
  function keep(n, dt, want, still = false) {
    const p = n.agent.position(), o = n.obj.position, q = player.pos, d = Math.hypot(q.x - p.x, q.z - p.z) || 0.01, v = n.agent.velocity(), sp = Math.hypot(v.x, v.z); o.set(p.x, p.y, p.z);
    const off = d - want; if (still || Math.abs(off) < (on.near || on.phase === 'his' || (on.phase === 'yours' && on.id === 'gus') ? 0.32 : 0.08)) { if (sp > 0.01) n.agent.resetMoveTarget(); on.near = true; } else { on.near = false; if ((on.path = (on.path || 0) - dt) <= 0) { on.path = 0.2; const k = off / d; n.agent.maxSpeed = Math.min(n.pace, 1.3); n.agent.requestMoveTarget(area().onNav(p.x + (q.x - p.x) * k, p.y, p.z + (q.z - p.z) * k)); } }
    n.yaw += Math.max(-dt * 5, Math.min(dt * 5, turn(Math.atan2(q.x - p.x, q.z - p.z), n.yaw))); if (!n.bout) { if (on.near || sp < 0.12) n.play('Idle_Loop'); else n.stepAt(sp); } return on.near;
  }
  /** Places about them: [to their right, up, ahead of them], metres for somebody of their size. */
  const at = (n, q, out = V()) => { const o = n.obj.position, k = n.scale, s = Math.sin(n.yaw), c = Math.cos(n.yaw); return out.set(o.x + (-c * q[0] + s * q[2]) * k, o.y + q[1] * k, o.z + (s * q[0] + c * q[2]) * k); };
  const way = (n, q, out = V()) => { const s = Math.sin(n.yaw), c = Math.cos(n.yaw); return out.set(-c * q[0] + s * q[2], q[1], s * q[0] + c * q[2]).normalize(); };
  const hands = (n, l, r, lean = 0, twist = 0) => { n.handsFor = 'lesson'; n.reaching().to(l, r, lean, twist); };
  const put = (n, h, p, f, q, drive = 1) => { at(n, p, h.p); way(n, f, h.f); way(n, q, h.n); h.drive = drive; return h; };

  /** Their frame (src/npc.js, state 'lesson'). */
  function tick(dt) { const L = on; if (!L) return; L.t += dt; (L.id === 'nola' ? nola : gus)(L, L.n, dt); }
  function nola(L, n, dt) {
    const T = words('nola').then;
    if (L.phase === 'come') { const there = keep(n, dt, LESSON.near[0]); if (there && L.t > 0.35) { n.stand(true); Object.assign(n.stance.goal, { apart: 0.3, lead: 0, down: 0, ahead: 0, tip: 0, twist: 0, go: 0, vx: 0, vz: 0, quick: 0 }); go('trip'); } else if (L.t > LESSON.come) end(false); return; }
    if (L.phase === 'trip') {
      // (A hand to your shoulder, which is what you watch, and her foot round behind yours and back.)
      keep(n, dt, LESSON.near[0], true); const u = L.t / LESSON.trip[0], [, down] = LESSON.trip, reach = ease(u / 0.3) * (1 - ease((u - 0.72) / 0.28)), push = ease((u - down + 0.14) / 0.16), f = body.bones?.Head ? player.feet() : [player.pos.x, 0, player.pos.z], q = at(n, [0, 0, 0]);
      const ahead = Math.hypot(f[0] - q.x, f[2] - q.z) / n.scale; n.stance.goal.sweep = sweepOf(n, u, down, Math.min(0.66, ahead)); n.stance.goal.down = 0.06 * reach; n.stance.goal.ahead = 0.12 * reach;
      hands(n, put(n, A.l, [-0.15, 1.24 + 0.06 * reach, 0.28 + (ahead - 0.42) * reach], [0.12, 0.55, 0.85], [0.1, -0.15, 1], reach), put(n, A.r, [0.15, 1.3, 0.3 + (ahead - 0.44) * reach + 0.1 * push], [-0.1, 0.62, 0.78], [-0.05, -0.1, 1], reach), 0.14 * reach + 0.06 * push, 0);
      if (!L.did && u >= down) { L.did = true; sound('hit', 0.5); player.rooted = false; if (!player.knockDown(n)) return end(false); setTimeout(() => { sound('fall', 0.8); rumble('hit'); }, 260); }
      if (u >= 1) { n.stance.goal.sweep = null; n.stand(false); n.handsOn(null); go('said'); } return;
    }
    if (L.phase === 'said') { keep(n, dt, LESSON.near[1]); if (!L.did && L.t > 0.35) { L.did = true; say(n, T[0]); } if (L.t > 1.2 && !player.down) go('yours'); return; }
    if (L.phase === 'yours') { keep(n, dt, LESSON.near[1]); return; }
    if (L.phase === 'brush') {
      // (Up again, and the dust off her coat: both hands down the front of it, twice.)
      keep(n, dt, LESSON.near[1], true); const [when, long] = LESSON.brush, w = ease(L.t / 0.3) * (1 - ease((L.t - long + 0.35) / 0.35)), c = (L.t * 1.5) % 1, d = c < 0.62 ? ease(c / 0.62) : 1 - ease((c - 0.62) / 0.38), out = c < 0.62 ? 0 : 0.05;
      hands(n, put(n, A.l, [-0.13 - 0.02 * d, 1.2 - 0.34 * d, 0.17 + out], [0.25, -0.95, 0.2], [0.1, 0, -1], w), put(n, A.r, [0.13 + 0.02 * d, 1.16 - 0.34 * (1 - d), 0.17 + 0.05 - out], [-0.25, -0.95, 0.2], [-0.1, 0, -1], w), 0.1 * w); n.dipNeck = 0.22 * w * (L.t < 1.3 ? 1 : 0);
      if (!L.did && L.t > when) { L.did = true; say(n, T[1]); learn('nola'); } if (L.t > long) { n.dipNeck = 0; n.handsOn(null); end(true); }
    }
  }
  function gus(L, n, dt) {
    const T = words('gus').then, near = LESSON.near[2];
    if (L.phase === 'come') { const there = keep(n, dt, 1.1); if (there && L.t > 0.35) { if (!n.sheet.count('watch_club')) return end(false); go('offer'); n.takeUp('watch_club'); } else if (L.t > LESSON.come) end(false); return; }
    if (L.phase === 'offer') {
      // (Off his belt, turned across, and out to you.)
      keep(n, dt, 1.1, true); const [a, b, c] = LESSON.offer, u = ease(L.t / a), v = ease((L.t - a) / (b - a)); if (!L.mine) hands(n, null, put(n, A.r, [0.24 - 0.2 * v, 0.95 + 0.2 * v, 0.1 + 0.16 * u + 0.28 * v], [-0.5 * v, 0.15, 0.9], [-0.35 * (1 - v), v - 0.45 * (1 - v), 0], u), 0.08 * v);
      if (!L.did && L.t > b - 0.15) { L.did = true; body.play('reach', at(n, [0.02, 1.16, 0.58])); }
      if (!L.mine && L.t > c) { n.takeUp(null); n.handsOn(null); n.sheet.remove('watch_club', 1); player.sheet.add('watch_club', 1); L.mine = true; player.rooted = false; sound('pickup', 0.7); arm('watch_club'); ready(n); go('yours'); } return;
    }
    if (L.phase === 'yours') { keep(n, dt, near); feet(n); return; }
    if (L.phase === 'whack') {
      // (Your arm is held out wide on his left; his right comes down on the wrist of it.)
      keep(n, dt, near, true); n.play('Idle_Ready_Loop'); const [hit, told, next] = LESSON.whack, u = L.t / hit, k = u < 1 ? ease(u * 2) : 1 - ease((L.t - hit - 0.14) / 0.35), w = body.arm.r.hand ? body.arm.r.hand.getWorldPosition(V()) : at(n, [0, 1.2, 0.6]);
      if (L.t < hit) (L.wrist ??= V()).copy(w); if (L.t < hit + 0.5) { const R = A.r, v = u < 1 ? ease((u - 0.45) / 0.55) : 1, up = at(n, [0.24, 1.62, 0.34]); R.p.copy(up).lerp(L.wrist || w, v).addScaledVector(V(0, 1, 0), 0.06); R.f.copy(way(n, [-0.55, 0.55 - 0.7 * v, 0.8])); R.n.copy(way(n, [-0.15, -0.9, 0.25 - 0.25 * v])); R.drive = k; hands(n, put(n, A.l, [-0.27, 1.36, 0.46], [0.05, 0.92, 0.3], [0.5, 0, 0.85], k), R, 0.05 * k + 0.12 * k * v, 0.1 * k - 0.28 * k * (v - 0.4)); } else if (n.handsFor === 'lesson') n.handsOn(null);
      if (!L.did && L.t > hit) { L.did = true; drop(L, w); sound('hit', 0.7); rumble('hit'); player.kick.vp -= 1.6; player.kick.vr -= 1.4; player.sheet.remove('watch_club', 1); L.mine = false; arm(null); }
      if (!L.told && L.t > told) { L.told = true; say(n, T[0]); } if (L.t > next) { rest(n); go('fetch'); L.then = 'his'; } return;
    }
    if (L.phase === 'fetch') {
      const d = L.club; if (L.up == null && (!d || d.gone || !area().dynamics.includes(d))) { L.club = null; n.sheet.add('watch_club', 1); L.up = L.t - 1; }      // (somebody has it: he has another)
      if (L.up == null) {
        // (Over to it, down for it, and up again with it in his hand.)
        const q = d.body.translation(), p = n.agent.position(), o = n.obj.position, far = Math.hypot(q.x - p.x, q.z - p.z); o.set(p.x, p.y, p.z); n.yaw += Math.max(-dt * 6, Math.min(dt * 6, turn(Math.atan2(q.x - p.x, q.z - p.z), n.yaw)));
        if (!L.at && far > 0.62 && L.t < 5) { if ((L.path = (L.path || 0) - dt) <= 0) { L.path = 0.2; n.agent.maxSpeed = 1.3; n.agent.requestMoveTarget(area().onNav(p.x + (q.x - p.x) * (1 - 0.48 / far), p.y, p.z + (q.z - p.z) * (1 - 0.48 / far))); } const v = n.agent.velocity(), sp = Math.hypot(v.x, v.z); if (sp > 0.12) n.stepAt(sp); else n.play('Idle_Loop'); return; }
        if (!L.at) { L.at = L.t; n.agent.resetMoveTarget(); n.stand(true); Object.assign(n.stance.goal, { apart: 0.34, lead: 0.3, ahead: 0, tip: 0, twist: 0, go: 0, vx: 0, vz: 0, quick: 0 }); } n.play('Idle_Loop');
        const t = L.t - L.at, [down, up] = LESSON.stoop, k = t < down ? ease(t / down) : 1 - ease((t - down) / (up - down)), R = A.r; R.p.set(q.x, q.y + 0.03, q.z).lerp(at(n, [0.2, 0.9, 0.25]), 1 - k); R.f.copy(way(n, [-0.15, -0.75, 0.65])); R.n.copy(way(n, [-0.5, -0.8, 0.1])); R.drive = Math.min(1, t * 5); n.stance.goal.down = 0.42 * k; n.stance.goal.ahead = -0.1 * k; hands(n, null, R, 0.85 * k);
        if (t >= down) { area().removeLoose(d); L.club = null; n.sheet.add('watch_club', 1); n.takeUp('watch_club'); sound('pickup', 0.5); L.up = L.t; } return;
      }
      const t = L.t - L.up, k = 1 - ease(t / 0.6); if (n.stance) { n.stance.goal.down = 0.42 * k; } if (k > 0) { hands(n, null, put(n, A.r, [0.2, 0.55 + 0.4 * (1 - k), 0.35 - 0.1 * (1 - k)], [-0.15, -0.6, 0.7], [-0.5, -0.8, 0.1]), 0.85 * k); return; }
      n.stand(false); n.handsOn(null); L.at = L.up = null; if (L.then === 'end') { n.takeUp(null); end(true); return; } n.takeUp('watch_club'); ready(n); how('guard'); go('his'); return;
    }
    if (L.phase === 'his') {
      // (He comes at you with it, slowly, for as long as it takes you.)
      const B = n.bout; keep(n, dt, near, !!B.swing); feet(n); const [secs, rests] = LESSON.swing; if (!B.swing) { if (L.t > rests && L.near && !player.down && inFront(n, n.yaw, player)) { L.t = 0; L.side = L.side === 'head' ? 'right' : 'head'; B.aim = 'head'; B.swing = { side: L.side, hand: 1, t: 0, at: secs, dur: secs + 0.55, bar: true, heavy: false, low: false, mark: null, landed: false, foe: player }; L.did = false; player.onAttackComing(n, { weapon: 'watch_club' }, secs, L.side); setTimeout(() => sound('barSwing', 0.5), secs * 620); } return; }
      if (!L.did && L.t >= secs) {
        L.did = true; const at_ = player.guarding && inFront(player, player.yaw + Math.PI, n), good = at_ && player.guardT <= FIGHT.parry * player.parryFor * LESSON.parry, res = { hit: !good, parried: good, blocked: at_ && !good, damage: 0, weapon: 'watch_club', side: L.side, attack: 'club', push: 0, stagger: 0 };
        if (good) { player.parried(res, n); sound('counter', 1); sound('woodBlock', 0.9); rumble('counter'); B.swing = null; n.jarred({ hit: true, side: 'left', heavy: false }, player); drop(L, at(n, [0.1, 1.25, 0.55])); n.sheet.remove('watch_club', 1); n.takeUp(null); rest(n); go('well'); } else { player.coming = null; sound(at_ ? 'woodBlock' : 'block', at_ ? 0.8 : 0.5); player.jolt(n.obj.position.x - player.pos.x, n.obj.position.z - player.pos.z, 0.18); rumble('guard'); }
      }
      return;
    }
    if (L.phase === 'well') { keep(n, dt, near, true); if (!L.did && L.t > 0.7) { L.did = true; say(n, T[1]); learn('gus'); } if (L.t > 2.6) { go('fetch'); L.then = 'end'; } }
  }
  /** Squared up with you, hands ready (and what is in them): src/bout.js has them from here. */
  const ready = (n) => { n.bout ??= new Bout(n); n.foe = player; }, rest = (n) => { n.bout?.end(); n.turns = null; n.play('Idle_Loop'); };
  const feet = (n) => { const B = n.bout; if (!B) return; n.play('Idle_Ready_Loop'); B.stance(true); if (n.turns && (n.turns.t += 1 / 60) > n.turns.at + 0.34) n.turns = null; };
  /** The club, out of a hand and onto the ground between you, a little to the side. */
  const drop = (L, p) => { const d = area().drop('watch_club', [p.x, p.y, p.z]); if (!d) return; const s = Math.sin(L.n.yaw), c = Math.cos(L.n.yaw); d.owner = 'gus'; d.body.setLinvel({ x: c * 1.1 - s * 0.2, y: 0.6, z: -s * 1.1 - c * 0.2 }, true); d.body.setAngvel({ x: 3, y: 5, z: -4 }, true); L.club = d; setTimeout(() => sound('woodDrop', 0.8), 420); };
  /** A blow of yours at them is on its way (src/npc.js). */
  function coming(by, time, side) { const L = on; if (L?.id === 'gus' && L.phase === 'yours' && L.n.bout) L.n.turns = { t: 0, at: time, by, way: -1 }; void side; }
  /** And it has come. Returns whether it was part of the lesson; if it was not, they take it as anybody would. */
  function struck(res, by) {
    const L = on; if (!L || by !== player) { end(false); return false; }
    if (L.id === 'nola' && res.attack === 'trip' && L.phase === 'yours') { const { n } = L; L.phase = 'floored'; L.t = 0; n.foe = player; n.onlyShoved = true; n.calm = 3; n.floor({ floored: true, push: 0.12 }, player); n.onFree = () => { if (on !== L || n.state === 'dead') return; n.onFree = null; n.offSpot(); n.agent.resetMoveTarget(); n.state = 'lesson'; n.play('Idle_Loop'); go('brush'); }; return true; }
    if (L.id === 'gus' && L.phase === 'yours' && res.parried) { rest(L.n); go('whack'); return true; }
    if (!res.hit) return true; end(false); return false;
  }
  return api;
}
/** Where her foot is through it, for src/stance.js: round the outside of yours, behind it, and back. `ahead`: how far off you are, for her size. */
export function sweepOf(n, u, down, ahead) {
  const o = n.obj.position, k = n.scale, s = Math.sin(n.yaw), c = Math.cos(n.yaw), a = ease(u / (down - 0.1)), b = ease((u - down + 0.1) / 0.2), e = ease((u - down - 0.14) / (1 - down - 0.14));
  // (Her right foot, which is at your left: out past it, in behind it, and hooked back to her own side.)
  const x = 0.13 + 0.2 * a * (1 - b) - 0.1 * b * (1 - e), z = (ahead + 0.08) * a * (1 - b) + (ahead - 0.34) * b * (1 - e), up = (0.16 * Math.sin(Math.PI * Math.min(1, a)) + 0.07 * a) * (1 - b * 0.4) * (1 - e);
  return { s: 'r', x: o.x + (-c * x + s * z) * k, z: o.z + (s * x + c * z) * k, yaw: n.yaw + 0.35 * a * (1 - e), up: Math.max(0, up) * k };
}

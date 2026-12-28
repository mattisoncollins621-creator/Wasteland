// Your own hands on a gun (phase 4, build C, D-142): every one of them but the revolver, whose cylinder came first and has its own way (src/body.js).
// How each is held and what moves on it is src/guns.js; the hands' own sums are src/body.js and src/reach.js.
//
// `gunGoals` says where the gun is this frame and where each hand is on it: at your hip, brought to your eye, knocked back by a shot, brought up in front of
// you to be loaded, or lowered with a wall in front of its barrel. `gunWorks` comes after the arms have been put there: it moves what moves (barrels, a bolt,
// a lever, a plate, the bands), carries the round your fingers have, and throws out the empties. Both go by the player's own clock for the loading, so that a
// round is in the gun as your fingers put it there.
import * as THREE from 'three';
import { GUNS } from './combat.js';
import { BOLT, REST, gunParts, holdOf, placesOn, workGun } from './guns.js';
import { makeRound, roundLong } from './models/ammo.js';
import { HAND_POSES, gripAlong } from './hands.js';

const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const clamp = (x) => Math.max(0, Math.min(1, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); }, mix = (a, b, k) => a + (b - a) * k;
/** The knob of the rifle's bolt, beside the bolt itself; the homemade gun's door bolt; the bottom of the lever's loop, and where it turns. */
const KNOB = [0.037, -0.052, 0.0084], DOOR = [0.012, -0.029, 0], LEVER = [0, 0.0018, -0.1053], GATE = [0.022, 0.02, -0.135], TOP = [0, 0.078, -0.14];
/** wall: metres from your eyes at which a long barrel starts to come up out of the way of one; up: how far it does (radians); back: and how far it comes back first */
const NONE = [0, 0, 0, 0], LOW = { up: 0.95, back: 0.1 };
/**
 * Looking down with a long gun at your hip (Matt, Dec 27: "the stock appears to bend upwards towards me"): it is held where your view points, and straight down that is in at your own
 * stomach, with the stock up behind your shoulder. past: how far down (radians) it goes with your view; then: how much of the rest it follows. At your eye it goes all the way.
 */
export const DROOP = { past: 0.85, then: 0.22 };
/** Your right elbow with a long gun at your hip: which way it points (right, up, forward), and how far it does; eye: with the gun at your eye, by the view's own directions. */
const ELBOW = { way: [0.3, 0.6, -1], eye: [0.75, -0.35, -1], bent: 0.95 }, _f = new THREE.Vector3();
/** How much further up than your view it points, looking `down` radians below level. */
export const droop = (down, aimed = 0) => (down > DROOP.past ? (down - DROOP.past) * (1 - DROOP.then) * (1 - aimed) : 0);

/** Where the back ends of its barrels are, beside the pin it turns on. */
const endsOf = (kind) => (kind === 'flare_gun' ? [[0, 0.0303, 0.046]] : kind === 'watch_shotgun' ? [[-0.0132, 0.045, 0.063], [0.0132, 0.045, 0.063]] : [[-0.0131, 0.0417, kind === 'shotgun' ? 0.078 : 0.055], [0.0131, 0.0417, kind === 'shotgun' ? 0.078 : 0.055]]);
const END = new THREE.CircleGeometry(0.0095, 12), HOLE = new THREE.MeshBasicMaterial({ color: 0x0c0a08 }), BRASS = new THREE.MeshPhongMaterial({ color: 0xa8823f, specular: 0x8a7440, shininess: 50 });

/** Turned about x by `a`, about the point `o`: as the barrels, the lever are. */
const about = (p, o, a) => { const y = p[1] - o[1], z = p[2] - o[2], c = Math.cos(a), s = Math.sin(a); return [p[0], o[1] + y * c - z * s, o[2] + y * s + z * c]; };

/**
 * What is going on with it this frame: { S: what moves (REST, src/guns.js), l, r: where each hand is, or null for where it holds it, round: one in the fingers
 * of `hand` on its way to `to`, out: true at the moment the empties come out, pose: how far it has been brought up to be loaded }. A hand: { at: a point
 * on the gun, way: how it comes to it, k: how far it has gone there from its hold }. cues: what is heard, and when: [its own name, seconds, a sound], by `clock`.
 */
export function gunState(kind, G, forSecs, count = 1) {
  const H = holdOf(kind), R = GUNS[kind], P = placesOn(kind), S = { ...REST, bolt: [0, 0] }, o = { S, l: null, r: null, round: null, out: false, pose: 0, cues: [], clock: 0 };
  S.hammer = kind === 'speargun' ? 0 : G.cool > 0 && !R.work ? smooth(R.every * 0.35, 0, G.cool) : 1; if (kind === 'lever_rifle') S.hammer = 1;
  if (kind === 'speargun') { const on = G.loaded > 0; S.spear = on ? 1 : null; S.bands = on ? 1 : 0; }
  const W = R.work && G.cool > 0 && G.cool <= R.work && !(G.reloading > 0) ? 1 - G.cool / R.work : null;
  if (W != null && H.load === 'bolt') { boltTo(o, smooth(0.16, 0.28, W) * (1 - smooth(0.66, 0.78, W)), smooth(0.3, 0.44, W) * (1 - smooth(0.5, 0.64, W)), smooth(0, 0.16, W) * (1 - smooth(0.8, 1, W))); o.out = W > 0.43; o.clock = W; o.cues = [['w0', 0.15, 'boltOpen'], ['w1', 0.47, 'boltShut']]; o.work = [0.02, 0.02, 0.06, 0.16].map((v) => v * smooth(0, 0.25, W) * (1 - smooth(0.7, 1, W))); }
  if (W != null && H.load === 'lever') { leverTo(o, smooth(0.06, 0.42, W) * (1 - smooth(0.5, 0.9, W))); o.out = W > 0.4; o.clock = W; o.cues = [['w0', 0.1, 'leverWork'], ['w1', 0.62, 'leverWork']]; o.work = [0.055, 0.05, 0.2, 0.34].map((v) => v * smooth(0, 0.35, W) * (1 - smooth(0.6, 1, W))); }
  if (!(G.reloading > 0)) return o;
  const L = G.load, T = L ? L.total : forSecs || R.reload, t = L ? L.t : T - G.reloading, n = L ? L.n : Math.max(1, Math.min(R.chamber, count));
  o.pose = smooth(0, 0.32, t) * (1 - smooth(T - 0.34, T, t)); o.clock = t;
  if (H.load === 'break') {
    // It breaks open, the empties come out, a round goes in for each barrel that wants one, and it is snapped shut.
    const open = H.open * smooth(0.3, 0.52, t) * (1 - smooth(T - 0.62, T - 0.46, t)), a = 0.66, b = T - 0.74; S.open = open; S.hammer = 1; o.out = t > 0.5;
    const ends = endsOf(kind), pin = [P.pin.x, P.pin.y, P.pin.z];
    const end = (i) => { const e = ends[(R.chamber - n + i) % ends.length]; return about([e[0], pin[1] + e[1], pin[2] + e[2]], pin, -open); };
    const ph = clamp((t - a) / (b - a)) * n, i = Math.min(n - 1, Math.floor(ph)), q = ph - i;
    if (t < a) o.l = { at: about([0, pin[1] + 0.005, pin[2] - 0.11], pin, -open), way: 'under', k: smooth(0.12, 0.3, t) };                      // (bearing down on the barrels)
    else if (t < b) feeds(o, 'l', 'feed', end(i), q, [0, -Math.sin(-open), -Math.cos(open)], kind);
    else o.l = { at: about([0, pin[1] + 0.005, pin[2] - 0.11], pin, -open), way: 'under', k: 1 - smooth(T - 0.4, T - 0.1, t) };                            // (and up again)
    o.fed = t < a ? 0 : t >= b ? n : i + (q > 0.86 ? 1 : 0); o.cues = [['open', 0.34, 'gunOpen'], ...Array.from({ length: n }, (_, j) => [`in${j}`, a + (j + 0.76) * (b - a) / n, 'shellIn']), ['shut', T - 0.53, 'gunShut']];
  } else if (H.load === 'door') {
    // The door bolt turned up and drawn back, the empty tipped out, one shell, and the bolt run home.
    const up = smooth(0.4, 0.58, t) * (1 - smooth(T - 0.75, T - 0.6, t)), back = smooth(0.62, 0.84, t) * (1 - smooth(T - 1.0, T - 0.78, t)); S.bolt = [up, back]; S.hammer = smooth(T - 0.5, T - 0.4, t) || (t < 0.4 ? 0 : 0); o.out = t > 0.8;
    const P0 = [0.0262, 0.0412, -0.1033], knob = [P0[0] + DOOR[0] * Math.cos(up * 0.75) - DOOR[1] * Math.sin(up * 0.75), P0[1] + DOOR[0] * Math.sin(up * 0.75) + DOOR[1] * Math.cos(up * 0.75), P0[2] + back * BOLT.door], a = 1.02, b = T - 1.12;
    if (t < a) o.l = { at: knob, way: 'pinch', k: smooth(0.1, 0.36, t) }; else if (t < b) feeds(o, 'l', 'feed', [0, 0.0665, -0.035], (t - a) / (b - a), [0, 0, -1], kind); else o.l = { at: knob, way: 'pinch', k: 1 - smooth(T - 0.56, T - 0.2, t) };
    o.fed = t > a + (b - a) * 0.86 ? 1 : 0; o.cues = [['open', 0.46, 'doorBolt'], ['in', a + 0.76 * (b - a), 'shellIn'], ['shut', T - 1.0, 'doorShut']];
  } else if (H.load === 'bolt' && L) {
    // The bolt up and back, each round pressed in from above with the thumb, and the bolt run home.
    o.cues = [['open', 0.26, 'boltOpen'], ...Array.from({ length: L.n }, (_, j) => [`in${j}`, L.before + (j + 0.76) * L.each, 'loadRound']), ['shut', L.before + L.n * L.each + 0.12, 'boltShut']];
    const c = L.before, e = L.before + L.n * L.each, up = smooth(0.24, 0.4, t) * (1 - smooth(e + 0.3, e + 0.42, t)), back = smooth(0.42, 0.6, t) * (1 - smooth(e + 0.12, e + 0.3, t));
    if (t < c || t >= e) boltTo(o, up, back, t < c ? smooth(0, 0.22, t) : smooth(e, e + 0.1, t) * (1 - smooth(e + 0.44, e + 0.72, t))); else { S.bolt = [1, 1]; const q = (t - c) / L.each; feeds(o, 'r', 'press', TOP, q - Math.floor(q), [0, -0.9, -0.44], kind); }
  } else if (H.load === 'lever' && L) {
    // Each one through the gate in its right side.
    o.cues = Array.from({ length: L.n }, (_, j) => [`in${j}`, L.before + (j + 0.76) * L.each, 'loadRound']);
    const c = L.before, e = L.before + L.n * L.each; if (t < c) o.r = { at: GATE, way: 'side', k: smooth(0.1, c, t) }; else if (t < e) { const q = (t - c) / L.each; feeds(o, 'r', 'side', GATE, q - Math.floor(q), [-0.35, 0, -0.94], kind); } else o.r = { at: GATE, way: 'side', k: 1 - smooth(e, T - 0.1, t) };
  } else if (H.load === 'mag') {
    // The plate at the foot of its grip off, another on, and the knob at the back drawn once.
    o.cues = [['out', 0.44, 'plateOut'], ['in', 1.24, 'plateIn'], ['knob', 1.62, 'knobPull']]; const gone = t > 0.72 && t < 0.98; S.mag = t < 0.98 ? (gone ? null : smooth(0.42, 0.7, t)) : 1 - smooth(1.0, 1.32, t); S.knob = smooth(1.62, 1.74, t) * (1 - smooth(1.76, 1.84, t));
    const foot = [0, -0.0309 - 0.012 - (S.mag ?? 1) * 0.0837, 0.0066 + (S.mag ?? 1) * 0.015];
    if (t < 1.42) o.l = { at: foot, way: 'palm', k: smooth(0.12, 0.4, t), away: smooth(0.7, 0.84, t) * (1 - smooth(0.86, 1.02, t)) }; else o.l = { at: [-0.022, 0.0631, 0.004 + S.knob * 0.026], way: 'pinch', k: 1 - smooth(1.84, T, t), from: smooth(1.42, 1.62, t) };
  } else if (H.load === 'spear') {
    // Its butt on your hip and its end up: a spear laid along the top of it and run back to the catch, then the bands drawn back after it.
    const a = 0.72, b = 1.5, c = 1.66, d = 2.24; o.cues = [['in', 0.86, 'spearIn'], ['bands', 1.74, 'bandsPull']]; S.spear = t < a ? null : 0.6 + 0.4 * smooth(a + 0.08, b, t); S.bands = t > d ? 1 : 0; if (t > 0.4 && t < a) o.round = { side: 'l', to: [0, 0.0773, -0.2438], along: [0, 0, -1], kind: 'spears' };
    if (t < c) o.l = { at: [0, 0.0773, mix(-0.62 - 0.42 * (1 - (S.spear ?? 0.6)), -0.66, smooth(b, c, t))], way: 'rod', k: smooth(0.1, 0.4, t), away: 1 - smooth(0.42, a, t) };
    else o.l = { at: [0, 0.068, mix(-0.69, -0.1, smooth(c, d, t))], way: 'rod', k: 1 - smooth(d + 0.06, T - 0.12, t) };
    S.pull = smooth(c, d, t);
  }
  return o;
}
/** The right hand at the rifle's bolt: turned up, drawn back, and how far the hand has gone to it. */
function boltTo(o, up, back, k) {
  o.S.bolt = [up, back]; const a = up * BOLT.up; o.r = { at: [KNOB[0] * Math.cos(a) - KNOB[1] * Math.sin(a), 0.0661 + KNOB[0] * Math.sin(a) + KNOB[1] * Math.cos(a), -0.0919 + KNOB[2] + back * BOLT.back], way: 'bolt', k };
}
/** The right hand down and forward with the lever, and back: it never leaves it. */
function leverTo(o, w) { o.S.lever = w; if (w > 0.002) o.r = { at: about([0, -0.018, 0.012], LEVER, w * 0.98), way: 'lever', k: 1, turn: w * 0.98 }; }
/** A hand away for a round and back with it to `to`, going in along `along`: q, how far through. */
function feeds(o, side, way, to, q, along, kind) {
  const what = GUNS[kind].rounds, away = q < 0.45 ? smooth(0, 0.3, q) : 1 - smooth(0.45, 0.74, q), go = smooth(0.74, 0.88, q), l = Math.hypot(...along), long = roundLong(what), back = q > 0.4 && q < 0.9 ? to.map((v, i) => v - along[i] / l * long * (1 - go)) : to;
  // (The round is by its back end in the fingers, so they go in with it as far as it goes.)
  o[side] = { at: back, way, k: 1, away }; if (q > 0.4 && q < 0.9) o.round = { side, to: back, along, kind: what };
}

/** How a hand comes to a place on a gun, in the gun's own right, up and back: f: the fingers; n: the palm; pose; off: how far the palm is from the place (back along the fingers, and out of the palm) */
const WAYS = {
  feed: { f: [0.6, 0.12, -0.79], n: [0.62, -0.76, 0.18], pose: 'grip', off: [0.1, 0.04] },
  under: { f: [0.72, 0.12, -0.68], n: [0.12, 1, 0], pose: 'cup', off: [0.075, 0.03] },
  over: { f: [0.72, -0.42, -0.55], n: [0.35, -0.8, -0.3], pose: 'grip', off: [0.125, 0.012] },
  pinch: { f: [0.68, -0.1, -0.7], n: [0.6, -0.62, 0.45], pose: 'grip', off: [0.105, 0.035] },
  palm: { f: [0.75, 0.1, -0.6], n: [0.1, 0.98, 0.15], pose: 'cup', off: [0.075, 0.016] },
  bolt: { f: [-0.35, 0.1, -0.93], n: [-0.8, -0.5, 0.2], pose: 'grip', off: [0.105, 0.02] },
  press: { f: [-0.62, 0.02, -0.78], n: [-0.45, -0.86, 0.12], pose: 'grip', off: [0.1, 0.04] },
  rod: { f: [0.25, -0.97, 0], n: [0.97, 0.25, 0], pose: 'grip', off: [0.088, 0.008] },
  side: { f: [-0.3, 0.3, -0.9], n: [-0.9, -0.2, 0.25], pose: 'grip', off: [0.1, 0.035] },
};

const H0 = (kind) => !!holdOf(kind).two;
/** The view's directions as a long gun goes by them. */
function lifted(V, long, aimed) {
  const e = long ? droop(Math.asin(Math.max(-1, Math.min(1, -V.F.y))), aimed) : 0; if (!e) return V;
  const F = V.F.clone().multiplyScalar(Math.cos(e)).addScaledVector(V.U, Math.sin(e)).normalize(); return { ...V, F, U: new THREE.Vector3().crossVectors(V.R, F).normalize() };
}
/**
 * Where the gun and both hands are. B: the body (src/body.js); kept: the left hand's own business, if it has a lantern in it. Sets B.gunAt, and puts the hands
 * in `out`. frame, at, dirn, palmOn: the body's own, for the view's directions and for a palm on a place.
 */
export function gunGoals(B, player, out, kept, { frame, at, dirn, palmOn, sway, dt }) {
  const V = lifted(frame(1), H0(player.gun.kind), B.aimed), G = player.gun, kind = G.kind, H = holdOf(kind), P = placesOn(kind), a = B.aimed, k = B.gunKick, o = (B.gunDoes = gunState(kind, G, B.reloadFor, B.loadN)), rl = o.pose, stock = H.stock;
  // (A wall in front of it: a long barrel comes back, and then up out of its way. A shot brings it straight down again.)
  const reach = -P.muzzle.z + H.hip[2], tight = H.two || kind === 'sawed_off' ? clamp((reach + 0.12 - (player.wallAhead ?? 9)) / 0.5) * (1 - 0.6 * rl) : 0; B.low = (B.low || 0) + ((B.flashT > 0 || G.cool > 0.05 ? tight * 0.3 : tight) - (B.low || 0)) * Math.min(1, dt * 9);
  const eye = [0, -P.sight - 0.0005 - H.over, H.near], q = H.hip.map((h, i) => h + (eye[i] - h) * a), w = 1 - (1 - sway.aiming) * a, S = B.sway, bob = player.bob, st = bob?.on ? bob.amp : 0;
  q[0] += (S.x + st * sway.step[1] * Math.cos(bob.t * Math.PI)) * w; q[1] += (S.y + st * sway.step[0] * Math.sin(bob.t * Math.PI * 2)) * w;
  // (At the hip a long one points a little in toward what you look at, and rides a little nose up.)
  const L = H.at || [0.1, -0.2, 0.36, 0, 0, 0], hipTurn = (H.two ? 0.055 : 0.03) * (1 - a) * (1 - rl); let tip = k * H.kick[0] * (1 - 0.35 * a) + rl * L[3] + (H.two ? 0.03 : 0) * (1 - a) * (1 - rl) + B.low * LOW.up, roll = rl * L[4]; const turn = rl * L[5] + hipTurn + B.low * 0.25;
  const wk = o.work || NONE; tip += wk[2] * (1 - 0.5 * a); roll += wk[3];
  const F = V.F.clone().multiplyScalar(Math.cos(tip)).addScaledVector(V.U, Math.sin(tip)).normalize(), U1 = new THREE.Vector3().crossVectors(V.R, F).normalize();
  const R2 = V.R.clone().multiplyScalar(Math.cos(roll)).addScaledVector(U1, Math.sin(roll)), U = U1.clone().multiplyScalar(Math.cos(roll)).addScaledVector(V.R, -Math.sin(roll));
  const spin = (v) => v.clone().multiplyScalar(Math.cos(turn)).addScaledVector(new THREE.Vector3().crossVectors(U, v), Math.sin(turn)).addScaledVector(U, U.dot(v) * (1 - Math.cos(turn)));
  const R3 = spin(R2), F3 = spin(F), p = at(V, mix(q[0], L[0], rl), mix(q[1], L[1], rl) + wk[0] * (1 - 0.7 * a), mix(q[2], L[2], rl) + wk[1] - k * H.kick[1] - B.low * LOW.back);
  B.gunAt = { p, R: R3, U, F: F3 };
  const on = (c) => p.clone().addScaledVector(R3, c[0]).addScaledVector(U, c[1]).addScaledVector(F3, -c[2]), way = (d) => new THREE.Vector3().addScaledVector(R3, d[0]).addScaledVector(U, d[1]).addScaledVector(F3, -d[2]).normalize();
  // The right hand round the grip: a pistol's from the right and behind, as anything small is held; a stock's wrist slanting down and forward over it, the thumb across the top.
  const grips = (turnBy = 0) => {
    if (!stock) { const side = way([1, 0, 0.35]), n = side.clone().negate(), f = new THREE.Vector3().crossVectors(n, U).normalize(); return palmOn(1, p.clone().addScaledVector(side, 0.016).addScaledVector(U, -0.02), f, n, HAND_POSES.grip, 1, gripAlong(0.02)); }
    const c = about([0.013, -0.004, 0.03], LEVER, turnBy), s = 0.98 - turnBy, f = way([-0.1, -Math.cos(s), -Math.sin(s)]), n = way([-0.96, -0.12, -0.2]); return palmOn(1, on(c), f, n, HAND_POSES.grip, 1, gripAlong(0.022));
  };
  // (A long one at your hip: that elbow is back behind it. Left to hang out to the side it had the wrist folded past a right angle, just below what you see.)
  const back = H.two ? (1 - a) * (1 - rl) : 0;
  // (At your eye, aimed down at the ground: the same elbow, by the view. Left to hang, that arm came up across the picture, so near your eye that it was cut to dark shards.)
  const low = a * (1 - rl) * smooth(0.3, 0.75, Math.asin(Math.max(-1, Math.min(1, -V.F.y))));
  out.r = grips(o.r?.way === 'lever' ? o.r.turn : 0); out.r.firm = B.gunHeld > 0.3; if (back > 0.01) { out.r.bent = back * ELBOW.bent; out.r.elbow = V.R.clone().multiplyScalar(ELBOW.way[0]).addScaledVector(_f.set(V.F.x, 0, V.F.z).normalize(), ELBOW.way[2]); out.r.elbow.y += ELBOW.way[1]; } if (low > 0.01) { const e = V.R.clone().multiplyScalar(ELBOW.eye[0]).addScaledVector(V.U, ELBOW.eye[1]).addScaledVector(V.F, ELBOW.eye[2]); if (out.r.bent) out.r.elbow.lerp(e, low); else out.r.elbow = e; out.r.bent = Math.max(out.r.bent || 0, low * ELBOW.bent); } B.gunAt.byHand = !o.r || o.r.way === 'lever';
  const goes = (sg, h, from) => {
    const W = WAYS[h.way], f = way(W.f), n = way(W.n), c = on(h.at).addScaledVector(f, 0), to = palmOn(sg, c.addScaledVector(n, -W.off[1]), f, n, W.pose, 1, W.off[0]);
    // (Away for a round: down toward your pack, and back.)
    h.moved = h.away ? V.R.clone().multiplyScalar(sg * 0.1 * h.away).addScaledVector(V.U, -0.17 * h.away).addScaledVector(V.F, -0.09 * h.away) : null; if (h.moved) to.p.add(h.moved);
    if (h.from != null && h.from < 1) { const z = goes(sg, { ...h, way: 'palm', at: [0, -0.043, 0.0066], from: null, k: 1 }, null); to.p.lerpVectors(z.p, to.p, h.from); to.f.lerpVectors(z.f, to.f, h.from).normalize(); to.n.lerpVectors(z.n, to.n, h.from).normalize(); }
    if (from && h.k < 1) { to.p.lerpVectors(from.p, to.p, h.k); to.f.lerpVectors(from.f, to.f, h.k).normalize(); to.n.lerpVectors(from.n, to.n, h.k).normalize(); if (h.k < 0.5) to.hand = from.hand; }
    to.firm = B.gunHeld > 0.3; return to;
  };
  if (o.r && o.r.way !== 'lever') out.r = goes(1, o.r, out.r);
  // The left: under the fore-end of a long one, always; under the right to steady the aim of a short one; or wherever the loading has it.
  let rest = null; if (P.fore && H.two) { rest = palmOn(-1, on([0, P.fore.y - 0.004, H.hold ?? P.fore.z]), way([0.78, 0.1, -0.62]), way([0.1, 1, 0.08]), 'wide', 1, 0.085); rest.firm = B.gunHeld > 0.3; }
  else if (a > 0.4 && rl < 0.05 && !kept) { const ls = dirn(V, -1, -0.2, -0.3), ln = ls.clone().negate(); rest = palmOn(-1, p.clone().addScaledVector(ls, 0.03).addScaledVector(U, -0.045), new THREE.Vector3().crossVectors(U, ln).normalize(), ln, 'cup', a); }
  if (o.l) { const from = rest || { p: at(V, -0.2, -0.36, 0.3), f: dirn(V, 0.3, 0.3, 0.9), n: dirn(V, 0.6, 0.6, 0), hand: 'cup' }; out.l = goes(-1, o.l, from); out.l.w = rest ? 1 : clamp(o.l.k * 4); } else if (rest) out.l = rest; else if (kept) out.l = kept;
  if (kept && !rest && !o.l) out.l = kept;
  return out;
}

const _m = new THREE.Matrix4(), _d = V3(0, 0, 0);
/** What moves on it, the round in your fingers and the empties, once the arms are where they are. left, right: the hands' goals. */
export function gunWorks(B, player, dt, goals) {
  const G = player.gun, kind = G.kind, o = B.gunDoes; if (!o || !B.gunShape) return; workGun(B.gunShape, kind, o.S); B.gunObj.updateMatrixWorld(true);
  const E = (B.empties ??= { list: [], at: 0 }), R = GUNS[kind];
  // (Broken open, its chambers are seen: dark, or with the brass of a round in them.)
  const brl = B.gunShape.userData.parts?.barrels || B.gunShape.userData.parts?.barrel; if (brl) {
    const L = (B.gunShape.userData.ends ??= endsOf(kind).map((e) => { const m = new THREE.Mesh(END, HOLE); m.position.set(e[0], e[1], e[2] + 0.0006); m.scale.setScalar(kind === 'flare_gun' ? 1.55 : 1); m.frustumCulled = false; brl.add(m); return m; })), loading = G.reloading > 0;
    const full = loading ? (o.out ? G.loaded + (o.fed || 0) : R.chamber) : G.loaded; L.forEach((m, i) => { m.visible = o.S.open > 0.03; m.material = i < full ? BRASS : HOLE; });
  }
  // What is heard of it, each as it happens.
  const on = G.load || (G.reloading > 0 ? B.loadNo : o.cues.length ? 'work' : null); if (on !== B.cuesOf) { B.cuesOf = on; B.cued = new Set(); } for (const [id, at, what] of o.cues) if (o.clock >= at && !B.cued.has(id)) { B.cued.add(id); B.onCue?.(what); }
  // The empties: out as it opens, or as the bolt or the lever comes back. (A spear leaves none.)
  if (o.out && !B.gunOut) { B.gunOut = true; const n = G.reloading > 0 && !R.each ? Math.min(R.chamber, B.spent || 0) : R.work && !(G.reloading > 0) ? 1 : 0; for (let i = 0; i < n; i++) throwOut(B, E, kind, i); B.spent = 0; } else if (!o.out) B.gunOut = false;
  for (const c of E.list) if (c.t > 0) { c.t -= dt; c.v.y -= 9.8 * dt; c.obj.position.addScaledVector(c.v, dt); c.obj.rotateX(dt * c.spin); c.obj.rotateZ(dt * c.spin * 0.4); if (c.t <= 0) c.obj.visible = false; }
  // The round in your fingers, and into the gun over the last of the way.
  const r = o.round, h = r && o[r.side]; for (const k in (B.handRounds ??= {})) B.handRounds[k].visible = false;
  if (!h) return; const m = (B.handRounds[r.kind] ??= (() => { const x = makeRound(r.kind); x.castShadow = false; x.frustumCulled = false; B.scene.add(x); return x; })());
  B.gunObj.localToWorld(m.position.set(...r.to)); if (h.moved) m.position.add(h.moved); m.quaternion.setFromUnitVectors(V3(0, 0, -1), _d.set(...r.along).normalize().transformDirection(B.gunObj.matrixWorld)); m.visible = true;
}
function throwOut(B, E, kind, i) {
  const what = GUNS[kind].rounds; if (what === 'spears' || what === 'company_rounds') return; let c = E.list.find((x) => x.what === what && x.t <= 0);
  if (!c) { if (E.list.length > 7) return; const obj = makeRound(what, true); obj.castShadow = false; obj.frustumCulled = false; B.scene.add(obj); c = { obj, what, v: V3(0, 0, 0), t: 0, spin: 9 }; E.list.push(c); }
  const P = placesOn(kind), side = GUNS[kind].work, M = B.gunObj.matrixWorld, at = side ? [0.01, 0.07, -0.13] : P.pin ? [i ? 0.012 : -0.012, P.pin.y + 0.05, P.pin.z + 0.1] : [0, 0.07, -0.03];
  c.obj.position.set(...at).applyMatrix4(M); c.obj.quaternion.setFromRotationMatrix(_m.extractRotation(M)); const r = () => Math.random() - 0.5;
  c.v.set(side ? 1.5 + r() * 0.5 : r() * 0.4, side ? 1.3 + r() * 0.5 : 0.7, side ? 0.25 : 1.1 + r() * 0.4).applyQuaternion(c.obj.quaternion); c.t = 0.8; c.spin = 8 + Math.random() * 9; c.obj.visible = true;
}
/** All of it put away: another gun is out, or none. */
export function gunStow(B) { for (const c of B.empties?.list || []) { c.t = 0; c.obj.visible = false; } for (const m of Object.values(B.handRounds || {})) m.visible = false; B.gunDoes = null; }
/** The shape for `kind`, made once and kept. */
export const shapeFor = (B, kind) => ((B.gunShapes ??= {})[kind] ??= gunParts(kind));

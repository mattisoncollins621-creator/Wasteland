// The shapes of a blow (phase 4, build 3, D-133): where a hand is, and what is in it, through a swing. One table for you
// and for everybody else: your arms (src/body.js) and a townsperson's (src/bout.js) are put where these say, as far
// out as they get at the very moment the blow lands (src/combat.js).
// The library's own sword clips are low, long acrobatic lunges, not a man with a pry bar; so these are made in code.
//
// A place is [right, up, ahead] in metres from the eyes of whoever swings, level with the ground or with the view. The
// bar is said by its grip `g` (the middle of the fist) and the way it runs from the fist to its head, `d`.
import * as THREE from 'three';
import { BAR } from './bar.js';

const norm = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** From one direction to another, turning evenly. */
export function arc(a, b, k) {
  const c = Math.max(-1, Math.min(1, dot(a, b))), t = Math.acos(c); if (t < 0.02) return norm(mix(a, b, k));
  const s = Math.sin(t) || 1e-3; return norm(a.map((v, i) => (v * Math.sin((1 - k) * t) + b[i] * Math.sin(k * t)) / s));
}
const cl = (u) => Math.max(0, Math.min(1, u)), ease = (u) => { u = cl(u); return u * u * (3 - 2 * u); };

/**
 * ready    the bar held up, waiting, cocked on the side the next blow is aimed at: head (overhead), left, right, body
 * wind     drawn back for it; hit: which way the bar runs as it lands, beside the way to the mark; from: how far out to
 *          the side the fist swings on its way; through: carried on past, when it met nothing
 * guard    held across in front of the face, the other hand behind it (`off`: how far along it that hand is)
 * on       how far of that way it goes on after it has met somebody, from the side or into the body: through them, not back off them (D-135)
 * cock     the share of the time before a blow lands that is the drawing back [light, heavy]
 */
export const SWING = {
  ready: { head: { g: [0.2, -0.25, 0.36], d: [0.1, 0.97, -0.16] }, right: { g: [0.23, -0.22, 0.38], d: [0.5, 0.85, -0.08] }, left: { g: [0.03, -0.25, 0.4], d: [-0.56, 0.82, -0.06] }, body: { g: [0.23, -0.23, 0.32], d: [-0.3, 0.42, 0.86] } },
  wind: { head: { g: [0.2, 0.0, 0.2], d: [0.2, 0.72, -0.66] }, right: { g: [0.37, -0.13, 0.35], d: [0.8, 0.56, -0.2] }, left: { g: [-0.17, -0.2, 0.38], d: [-0.84, 0.48, -0.26] }, body: { g: [0.27, -0.18, 0.24], d: [-0.24, 0.02, 0.97] } },
  hit: { head: [0.02, 0.62, 0], right: [0.85, 0.3, 0], left: [-0.85, 0.3, 0], body: [0.26, 0.04, 0] },
  from: { head: [0, 0.16, 0], right: [0.09, 0.04, 0], left: [-0.07, 0.04, 0], body: [0.02, 0.02, 0] },
  through: { head: { g: [0.05, -0.5, 0.4], d: [-0.2, -0.3, 0.93] }, right: { g: [-0.17, -0.25, 0.43], d: [-0.93, 0.02, 0.36] }, left: { g: [0.4, -0.24, 0.4], d: [0.92, 0.04, 0.38] }, body: { g: [0.1, -0.24, 0.6], d: [-0.08, -0.06, 0.99] } },
  guard: { g: [0.2, -0.1, 0.33], d: [-0.96, 0.24, 0.1], off: 0.29 },
  cock: [0.45, 0.4], on: 0.6,
};
/** The bar held up ready, for a blow aimed at `side`. charge: how far a heavy one is drawn back (0..1). */
export function readyPose(side, charge = 0) {
  const R = SWING.ready[side] || SWING.ready.head, W = SWING.wind[side] || SWING.wind.head, k = ease(charge) * 0.9;
  return { g: mix(R.g, W.g, k), d: arc(norm(R.d), norm(W.d), k) };
}
/** Where the head of the bar must be held from for it to be on `at`: the grip and the way it runs, as it lands. */
export function hitPose(side, at) {
  // (Brought more across than the way to the mark, by its side: an overhead swing comes down on it, a side one round.)
  const way = norm(at), T = SWING.hit[side] || SWING.hit.head, d = norm([way[0] - T[0], way[1] + T[1], way[2] - T[2]]);
  return { g: add(at, d, -BAR.reach), d };
}
/**
 * The bar `u` of the way (0..1) through a swing that lands at `peak`: { g, d }. at: the mark, from the eyes. landed: it met
 * something, and comes back from there; otherwise it goes on past. aim: the side it is held ready for afterwards.
 */
export function swingPose(side, u, peak, at, { landed = false, heavy = false, aim = 'head', charge = 0 } = {}) {
  const S = SWING, W = S.wind[side] || S.wind.head, wd = norm(W.d), R = readyPose(side, charge), H = hitPose(side, at), F = S.from[side] || S.from.head;
  if (u < peak) {
    const q = u / peak, c = S.cock[heavy ? 1 : 0];
    if (q < c) { const k = ease(q / c); return { g: mix(R.g, W.g, k), d: arc(R.d, wd, k) }; }
    // (Slow to start and quickest as it lands; the fist leads and the bar comes round after it.)
    const v = (q - c) / (1 - c), round = side === 'left' || side === 'right', k = v ** (round ? 1.3 : 1.5), kd = v ** (round ? 1.45 : 2.1), out = Math.sin(Math.PI * v);
    return { g: add(mix(W.g, H.g, k), F, out), d: arc(wd, H.d, kd) };
  }
  const v = (u - peak) / (1 - peak), B = readyPose(aim, 0);
  const T = S.through[side] || S.through.head, td = norm(T.d);
  if (landed && side !== 'head') {
    const far = S.on * (side === 'body' ? 0.4 : 1), g = mix(H.g, T.g, far), d = arc(H.d, td, far);
    if (v < 0.36) { const k = 1 - (1 - v / 0.36) ** 2; return { g: mix(H.g, g, k), d: arc(H.d, d, k) }; }
    const k = ease((v - 0.36) / 0.64), via = norm(add(add(d, B.d), [0, 0.5, 0.3]));
    return { g: mix(g, B.g, k), d: k < 0.5 ? arc(d, via, k * 2) : arc(via, B.d, k * 2 - 1) };
  }
  if (landed) { const k = ease(v); return { g: mix(H.g, B.g, k), d: arc(H.d, B.d, k) }; }
  if (v < 0.34) { const k = 1 - (1 - v / 0.34) ** 2; return { g: mix(H.g, T.g, k), d: arc(H.d, td, k) }; }
  const k = ease((v - 0.34) / 0.66), via = norm(add(add(td, B.d), [0, 0.5, 0.3]));
  return { g: mix(T.g, B.g, k), d: k < 0.5 ? arc(td, via, k * 2) : arc(via, B.d, k * 2 - 1) };
}
export const guardPose = () => ({ g: [...SWING.guard.g], d: norm(SWING.guard.d) });

const _u = new THREE.Vector3(0, 1, 0);
/**
 * The hand that holds a bar whose grip is at G and which runs along d (in the world, THREE.Vector3), on an arm from the
 * shoulder S: { f, n, out }. The knuckles go the way the arm does, as near as the bar lets them: a fist is square to what it
 * is closed on. Past `square` radians of bend the fingers lie slanting along the bar instead, by `slant` at most, as they
 * do in life, and the wrist is not bent back. out: the way the knuckles lead with the bar as it is (what the bar is turned by).
 */
export function gripOn(G, d, S, slant = 0.6, square = 0.35) {
  const a = G.clone().sub(S).normalize(), along = a.dot(d), out = a.clone().addScaledVector(d, -along);
  if (out.lengthSq() < 0.02) out.copy(_u).multiplyScalar(-1).addScaledVector(d, d.y);
  out.normalize();
  const n = new THREE.Vector3().crossVectors(d, out), bend = Math.acos(Math.max(-1, Math.min(1, a.dot(out)))), more = Math.min(slant, bend - square), f = out.clone();
  if (more > 0) f.multiplyScalar(Math.cos(more)).addScaledVector(d, Math.sin(more) * Math.sign(along)).normalize();
  return { f, n, out };
}

/**
 * A fist `u` of the way through a hook ('left', 'right') or a body blow with hand `sg` (1 right, -1 left): { p: the middle of
 * the fist, f: the way its knuckles go, n: the way its palm is turned }. home: where it starts from and comes back to.
 */
export function fistPose(side, sg, u, peak, at, home) {
  const out = u < peak ? cl(u / peak) ** 1.7 : 1 - ease((u - peak) / (1 - peak)), bow = u < peak ? Math.sin(Math.PI * cl(u / peak)) : 0, way = norm(add(at, home, -1)), hook = side === 'left' || side === 'right';
  const back = u < peak ? Math.sin(Math.PI * cl(u / peak / 0.5)) * (u / peak < 0.5 ? 1 : 0) : 0;          // (drawn back a little first, to be seen coming)
  let p = add(mix(home, at, out), way, -0.1 * back);
  p = hook ? add(p, [sg * 0.3 * bow, -0.02 * bow, 0]) : add(p, [sg * 0.1 * bow, -0.17 * bow, 0]);
  const f = norm(hook ? add([way[0], way[1], way[2]], [-sg, 0.05, -0.35], out) : add(way, [0, 0.45, 0], out));
  const n = norm(hook ? [-sg * 0.35, -0.75, 0.35] : [-sg * 0.55, 0.6 * out - 0.2, 0.2]);
  return { p, f, n };
}

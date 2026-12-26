// The shapes of a blow (phase 4, build 3, D-133): where a hand is, and what is in it, through a swing. One table for you
// and for everybody else: your arms (src/body.js) and a townsperson's (src/bout.js) are put where these say, as far
// out as they get at the very moment the blow lands (src/combat.js).
// The library's own sword clips are low, long acrobatic lunges, not a man with a pry bar; so these are made in code.
//
// A place is [right, up, ahead] in metres from the eyes of whoever swings, level with the ground or with the view. The
// bar is said by its grip `g` (the middle of the fist) and the way it runs from the fist to its head, `d`.
import * as THREE from 'three';
import { armOf } from './arms.js';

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
 * Drawn again for D-136, from Matt's clips of Kingdom Come 2. A swing used to turn the bar in the plane of your view, hand
 * low, like a windscreen wiper, and come back the way it went. Now it is drawn back over a shoulder, the arm comes round (or
 * down) ahead of it and the bar whips out after the hand, level with their head, to point at them as it lands.
 *
 * ready    held up where it can be seen by whoever is about to be hit with it: how a townsperson stands; rest: how you do, low
 *          at the edge of your view, on the side the next blow is aimed at
 * wind     drawn back for it, the head of the bar behind the shoulder; via: the way the bar runs half way round
 * hit      which way it runs as it lands, beside the way to the mark; bow: how far the hand swings out on its way
 * past     where it goes on to; low: where your own hand drops to after that, out of your view, on its way back
 * elbow    where the elbow is while it is drawn back [right, up, ahead]
 * on       how far of the way past it goes when it has met somebody; cock: the share of the time before it lands that is the drawing back [light, heavy]
 * guard    held across in front of the face, the other hand behind it (`off`: how far along it that hand is)
 */
export const SWING = {
  ready: { head: { g: [0.2, -0.25, 0.36], d: [0.1, 0.97, -0.16] }, right: { g: [0.23, -0.22, 0.38], d: [0.5, 0.85, -0.08] }, left: { g: [0.03, -0.25, 0.4], d: [-0.56, 0.82, -0.06] }, body: { g: [0.23, -0.23, 0.32], d: [-0.3, 0.42, 0.86] } },
  rest: { head: { g: [0.29, -0.31, 0.34], d: [0.2, 0.62, 0.76] }, right: { g: [0.35, -0.3, 0.32], d: [0.5, 0.52, 0.69] }, left: { g: [-0.13, -0.31, 0.37], d: [-0.5, 0.56, 0.66] }, body: { g: [0.28, -0.32, 0.27], d: [-0.12, 0.2, 0.97] } },
  wind: { head: { g: [0.21, 0.13, 0.24], d: [0.12, 0.5, -0.86] }, right: { g: [0.36, -0.02, 0.13], d: [0.42, 0.34, -0.84] }, left: { g: [-0.2, -0.05, 0.22], d: [-0.42, 0.34, -0.84] }, body: { g: [0.27, -0.2, 0.1], d: [-0.2, 0.04, 0.98] } },
  via: { head: [0.04, 0.99, 0.1], right: [0.96, 0.26, 0.12], left: [-0.97, 0.22, 0.12], body: [-0.12, 0.08, 0.99] },
  hit: { head: [0.02, 0.62, 0], right: [0.42, 0.24, 0], left: [-0.3, 0.24, 0], body: [0.2, 0.06, 0] },
  bow: { head: [0, 0.07, 0.1], right: [0.12, 0.02, 0.12], left: [-0.1, 0.02, 0.13], body: [0, 0.01, 0] },
  past: { head: { g: [0.02, -0.44, 0.4], d: [-0.12, -0.2, 0.97] }, right: { g: [-0.24, -0.2, 0.4], d: [-0.94, -0.06, 0.32] }, left: { g: [0.44, -0.19, 0.32], d: [0.92, -0.04, 0.38] }, body: { g: [0.1, -0.22, 0.6], d: [-0.08, -0.02, 0.99] } },
  low: { head: [0.1, -0.56, 0.3], right: [-0.12, -0.54, 0.3], left: [0.34, -0.54, 0.26], body: [0.26, -0.5, 0.16] },
  elbow: { head: [0.75, 0.15, 0.6], right: [1, 0.1, -0.15], left: [0.5, 0.2, 0.9], body: null },
  guard: { g: [0.2, -0.1, 0.33], d: [-0.96, 0.24, 0.1], off: 0.29 },
  cock: [0.5, 0.48], on: 0.75,
};
/**
 * The same for what is not swung like a bar (phase 4, build B, D-141): the way each is held and goes. knife: short, held point up and ahead; a straight blow
 * and one to the body are stabs, the two from the side are cuts. two: a shovel, the left hand at its foot; it comes round like an oar. pole: the boat hook,
 * held like a spear, the right hand at your hip and the shaft sliding through the left: it is thrust, or swept round at them.
 */
// (flat: how far the fist is turned over with it held ready and through a stab, so that its flat is seen and not only its edge.)
export const SWINGS = {
  swing: SWING,
  knife: { ...SWING,
    ready: { head: { g: [0.2, -0.27, 0.36], d: [-0.12, 0.5, 0.86] }, right: { g: [0.26, -0.24, 0.34], d: [0.2, 0.55, 0.8] }, left: { g: [0.02, -0.26, 0.4], d: [-0.5, 0.45, 0.74] }, body: { g: [0.22, -0.36, 0.3], d: [-0.1, 0.2, 0.97] } },
    rest: { head: { g: [0.23, -0.21, 0.4], d: [-0.34, 0.78, 0.52] }, right: { g: [0.3, -0.2, 0.37], d: [0.1, 0.84, 0.53] }, left: { g: [-0.02, -0.23, 0.43], d: [-0.62, 0.62, 0.48] }, body: { g: [0.24, -0.27, 0.34], d: [-0.36, 0.5, 0.79] } }, flat: 0.75,
    wind: { head: { g: [0.32, -0.16, 0.14], d: [-0.3, 0.42, 0.86] }, right: { g: [0.42, -0.02, 0.22], d: [0.5, 0.72, 0.48] }, left: { g: [-0.2, -0.04, 0.28], d: [-0.62, 0.64, 0.44] }, body: { g: [0.32, -0.36, 0.1], d: [-0.34, 0.36, 0.87] } },
    via: { head: [-0.3, 0.4, 0.86], right: [0.45, 0.6, 0.66], left: [-0.55, 0.55, 0.63], body: [-0.34, 0.36, 0.87] },
    hit: { head: [0.38, 0.4, 0], right: [0.62, 0.42, 0], left: [-0.5, 0.42, 0], body: [0.42, 0.42, 0] },
    bow: { head: [0.05, -0.02, 0], right: [0.14, 0.02, 0.06], left: [-0.1, 0.02, 0.08], body: [0.05, -0.02, 0] },
    past: { head: { g: [0.05, -0.14, 0.6], d: [-0.3, 0.3, 0.9] }, right: { g: [-0.26, -0.24, 0.36], d: [-0.9, -0.05, 0.42] }, left: { g: [0.42, -0.24, 0.3], d: [0.86, 0, 0.5] }, body: { g: [0.08, -0.26, 0.6], d: [-0.3, 0.3, 0.9] } },
    elbow: { ...SWING.elbow, head: [1, -0.1, -0.5] }, guard: { g: [0.15, -0.1, 0.36], d: [-0.6, 0.78, 0.18], off: 0 }, cock: [0.42, 0.46] },
  two: { ...SWING,
    ready: { head: { g: [0.15, -0.28, 0.34], d: [0.22, 0.95, -0.08] }, right: { g: [0.2, -0.26, 0.34], d: [0.5, 0.84, -0.06] }, left: { g: [0.0, -0.28, 0.38], d: [-0.5, 0.84, -0.02] }, body: { g: [0.2, -0.32, 0.28], d: [-0.3, 0.36, 0.88] } },
    rest: { head: { g: [0.21, -0.3, 0.38], d: [0.2, 0.72, 0.66] }, right: { g: [0.27, -0.28, 0.35], d: [0.46, 0.64, 0.62] }, left: { g: [-0.01, -0.3, 0.42], d: [-0.44, 0.66, 0.6] }, body: { g: [0.23, -0.33, 0.27], d: [-0.22, 0.24, 0.95] } },
    wind: { head: { g: [0.15, 0.1, 0.26], d: [0.1, 0.5, -0.86] }, right: { g: [0.31, -0.06, 0.2], d: [0.5, 0.42, -0.76] }, left: { g: [-0.13, -0.06, 0.3], d: [-0.56, 0.4, -0.72] }, body: { g: [0.25, -0.24, 0.1], d: [-0.2, 0.04, 0.98] } },
    guard: { g: [0.17, -0.1, 0.34], d: [-0.95, 0.28, 0.1], off: 0.19 }, cock: [0.54, 0.54] },
  pole: { ...SWING,
    ready: { head: { g: [0.25, -0.42, 0.04], d: [-0.3, 0.46, 0.84] }, right: { g: [0.28, -0.4, 0.06], d: [0.02, 0.56, 0.83] }, left: { g: [0.2, -0.4, 0.08], d: [-0.58, 0.48, 0.66] }, body: { g: [0.26, -0.42, 0.02], d: [-0.3, 0.24, 0.92] } },
    rest: { head: { g: [0.27, -0.4, 0.03], d: [-0.33, 0.44, 0.84] }, right: { g: [0.3, -0.38, 0.05], d: [-0.04, 0.52, 0.85] }, left: { g: [0.21, -0.38, 0.07], d: [-0.6, 0.44, 0.67] }, body: { g: [0.28, -0.42, 0.01], d: [-0.31, 0.24, 0.92] } },
    wind: { head: { g: [0.3, -0.3, -0.16], d: [-0.22, 0.12, 0.97] }, right: { g: [0.31, -0.3, 0.08], d: [0.6, 0.42, 0.68] }, left: { g: [0.1, -0.32, 0.12], d: [-0.88, 0.34, 0.34] }, body: { g: [0.3, -0.38, -0.14], d: [-0.22, 0.12, 0.97] } },
    via: { head: [-0.16, 0.08, 0.98], right: [0.42, 0.22, 0.88], left: [-0.58, 0.22, 0.79], body: [-0.17, 0.06, 0.98] },
    hit: { head: [0.16, 0.23, 0], right: [0.1, 0.21, 0], left: [0.17, 0.21, 0], body: [0.18, 0.27, 0] },
    bow: { head: [0, 0, 0], right: [0.04, 0.02, 0.02], left: [-0.04, 0.02, 0.02], body: [0, 0, 0] },
    past: { head: { g: [0.2, -0.31, 0.3], d: [-0.15, 0.13, 0.98] }, right: { g: [0.12, -0.32, 0.26], d: [-0.7, 0.1, 0.7] }, left: { g: [0.28, -0.34, 0.14], d: [0.46, 0.14, 0.88] }, body: { g: [0.21, -0.37, 0.3], d: [-0.17, 0, 0.98] } },
    low: { head: [0.28, -0.46, 0.0], right: [0.2, -0.46, 0.06], left: [0.3, -0.46, 0.04], body: [0.28, -0.48, -0.02] }, elbow: { head: [0.9, -0.2, -0.6], right: [0.9, 0, -0.5], left: [0.8, 0, -0.5], body: [0.9, -0.3, -0.5] },
    guard: { g: [0.24, -0.2, 0.24], d: [-0.88, 0.4, 0.24], off: 0.42 }, cock: [0.46, 0.5] },
};
const styleOf = (arm) => SWINGS[arm?.way] || SWING, BARE = armOf('pry_bar');
/**
 * With both hands on it: metres up it from the right hand to the left. A pole slides through the left hand, which stays about as far ahead of the
 * eyes (`HOLDS`) as an arm likes to; anything else is held where it is held.
 */
const HOLDS = 0.36;
export function leftOn(arm, P, guard = false) { if (!arm?.off) return null; if (guard) return styleOf(arm).guard.off; const [a, b] = arm.off; return a === b ? a : Math.max(a, Math.min(b, (HOLDS - P.g[2]) / Math.max(0.3, P.d[2]))); }
/** The bar held waiting, for a blow aimed at `side`. charge: how far a heavy one is drawn back (0..1). own: from your own eyes. arm: what it is (src/arms.js). */
export function readyPose(side, charge = 0, own = false, arm = BARE) {
  const Y = styleOf(arm), T = own ? Y.rest : Y.ready, R = T[side] || T.head, W = Y.wind[side] || Y.wind.head, k = ease(charge) * 0.9;
  return { g: mix(R.g, W.g, k), d: around(norm(R.d), norm(W.d), k, Y.via[side]), roll: arm.show ?? Y.flat ?? 0 };
}
/** Between two directions a long way apart, by the way of a third. */
function around(a, b, k, via) { const v = via && dot(a, b) < 0.2 ? norm(via) : null; return !v ? arc(a, b, k) : k < 0.5 ? arc(a, v, k * 2) : arc(v, b, k * 2 - 1); }
/** Where the head of the bar must be held from for it to be on `at`: the grip and the way it runs, as it lands. */
export function hitPose(side, at, arm = BARE) {
  const way = norm(at), Y = styleOf(arm), T = Y.hit[side] || Y.hit.head, d = norm([way[0] - T[0], way[1] + T[1], way[2] - T[2]]);
  return { g: add(at, d, -arm.reach), d };
}
/**
 * The bar `u` of the way (0..1) through a swing that lands at `peak`: { g, d, elbow, bent: how far the elbow goes there }. at: the
 * mark, from the eyes. landed: it met something: it holds there (whoever swings it stops its clock) and goes on through. aim: the side it is
 * held for afterwards. start: how it was held as the swing began. own: your own, seen from your eyes: it drops out of your view and comes back up.
 * roll: how far the fist has turned over to bring the edge round into a blow from the side: palm up from the right (1), palm down from the left (-1).
 */
export function swingPose(side, u, peak, at, { landed = false, heavy = false, aim = 'head', charge = 0, start = null, own = false, arm = BARE } = {}) {
  const S = styleOf(arm); if (!S.wind[side]) side = 'head';
  const base = arm.show ?? S.flat ?? 0, turn = side === 'right' ? 1 : side === 'left' ? -1 : base, roll = base + (turn - base) * (u < peak ? ease(u / peak / 0.55) : 1 - ease((u - peak) / (1 - peak) / 0.5));
  const W = S.wind[side], wd = norm(W.d), R = start || readyPose(side, charge, own, arm), H = hitPose(side, at, arm), via = norm(S.via[side]), elbow = S.elbow[side];
  if (u < peak) {
    const q = u / peak, c = S.cock[heavy ? 1 : 0];
    if (q < c) { const k = 1 - (1 - q / c) ** 2; return { g: mix(R.g, W.g, k), d: around(norm(R.d), wd, k, S.ready[side].d), elbow, bent: k, roll }; }
    // (Slow to start and quickest as it lands; the hand goes first and the bar comes round after it.)
    const v = (q - c) / (1 - c), k = v ** 1.35, kd = v ** 1.75, out = Math.sin(Math.PI * k);
    return { g: add(mix(W.g, H.g, k), S.bow[side], out), d: kd < 0.5 ? arc(wd, via, kd * 2) : arc(via, H.d, kd * 2 - 1), elbow, bent: 1 - k, roll };
  }
  const v = (u - peak) / (1 - peak), B = readyPose(aim, 0, own, arm), T = S.past[side], td = norm(T.d);
  // Through them: one from the side goes on past, one from above bites and drags down.
  const far = landed ? (side === 'head' ? 0.35 : side === 'body' ? 0.25 : S.on) : 1, pg = mix(H.g, T.g, far), pd = arc(H.d, td, far), a = 0.22;
  if (v < a) { const k = 1 - (1 - v / a) ** 2; return { g: mix(H.g, pg, k), d: arc(H.d, pd, k), elbow, bent: 0, roll }; }
  if (own) {
    const L = S.low[side], b = 0.52;
    if (v < b) { const k = ((v - a) / (b - a)) ** 1.2; return { g: mix(pg, L, k), d: arc(pd, norm([pd[0], pd[1] - 0.3, pd[2] + 0.4]), k), elbow, bent: 0, roll }; }
    const k = ease((v - b) / (1 - b)), from = [B.g[0] * 0.7 + L[0] * 0.3, L[1], B.g[2]]; return { g: mix(from, B.g, k), d: arm === BARE ? B.d : arc(norm([pd[0], pd[1] - 0.3, pd[2] + 0.4]), B.d, Math.min(1, k * 1.6)), elbow, bent: 0, roll };
  }
  const k = ease((v - a) / (1 - a)), up = norm(add(add(pd, norm(B.d)), [0, 0.5, 0.3]));
  return { g: mix(pg, B.g, k), d: k < 0.5 ? arc(pd, up, k * 2) : arc(up, norm(B.d), k * 2 - 1), elbow, bent: 0, roll };
}
export const guardPose = (arm = BARE) => { const G = styleOf(arm).guard; return { g: [...G.g], d: norm(G.d), roll: arm.show ?? styleOf(arm).flat ?? 0 }; };

/**
 * A blow knocked aside (D-136), `u` of the way through: from the guard out to meet it on the side it comes from (`way`: -1 your left, 1 your right, 0 from
 * above or straight), and back. The bar: { g, d }; an open arm: { p: the wrist, f, n } of the hand on that side (sg).
 */
const swat = (u) => (u < 0.22 ? ease(u / 0.22) : u < 0.4 ? 1 : 1 - ease((u - 0.4) / 0.6));
export function parryPose(u, way, arm = BARE) { const G = guardPose(arm), k = swat(u); return { g: add(G.g, [way * 0.15, way ? 0.03 : 0.1, 0.17], k), d: arc(G.d, norm(way ? [way * 0.35 - 0.25, 0.9, 0.42] : [-0.9, 0.12, 0.42]), k) }; }
export function parryArm(u, sg) { const k = swat(u); return { p: mix([sg * 0.105, -0.045, 0.25], [sg * 0.27, 0.01, 0.4], k), f: norm(mix([-sg * 0.1, 1, 0.12], [sg * 0.38, 0.86, 0.34], k)), n: norm(mix([-sg * 0.75, -0.2, -0.35], [-sg * 0.35, 0.1, -0.9], k)) }; }

/** Your own arm when they knock your blow aside, `u` of the way through: thrown wide to the side it came from (w: -1 your left, 1 your right), then home. */
const thrown = (u) => (u < 0.24 ? [ease(u / 0.24), 0] : u < 0.42 ? [1, 0] : [1, ease((u - 0.42) / 0.58)]);
export function turnedPose(u, w, from, home) { const [a, b] = thrown(u), W = { g: [w * 0.4, -0.02, 0.36], d: norm([w * 0.72, 0.68, 0.12]) }, S = from || W; return { g: mix(mix(S.g, W.g, a), home.g, b), d: arc(arc(S.d, W.d, a), home.d, b) }; }
export function turnedArm(u, sg, w, from) { const [a, b] = thrown(u), h = FIST.home[sg > 0 ? 'r' : 'l'], W = { p: [w * 0.4, 0.0, 0.36], f: norm([w * 0.55, 0.75, 0.3]), n: norm([-sg * 0.7, -0.5, 0.3]) }, S = from || W, H = { p: h, f: norm([-sg * 0.2, 0.62, 0.75]), n: norm([-sg * 0.55, -0.75, 0.1]) }; return { p: mix(mix(S.p, W.p, a), H.p, b), f: norm(mix(mix(S.f, W.f, a), H.f, b)), n: norm(mix(mix(S.n, W.n, a), H.n, b)) }; }

/**
 * Your own fists (D-136). home: where each waits, low at the edges of your view, the left ahead. For each kind of blow: wind: drawn
 * back; f: the way the knuckles go as it lands; bow: how far it swings out on its way; past: how far on it goes, missing; elbow as above. All for the right hand:
 * the left's are the same, the other way about. wrist: from the wrist to the knuckles.
 */
export const FIST = {
  home: { r: [0.215, -0.235, 0.33], l: [-0.175, -0.2, 0.44] }, wrist: 0.088,
  head: { wind: [0.2, -0.2, 0.22], f: null, n: [-0.35, -0.94, 0], bow: [0.05, 0.03, 0], past: [-0.03, -0.02, 0.05], elbow: null },
  hook: { wind: [0.4, -0.1, 0.2], f: [-0.84, 0.04, 0.54], n: [-0.2, -0.8, -0.55], bow: [0.24, 0.06, 0.06], past: [-0.4, -0.05, -0.06], elbow: [1, 0.3, -0.1] },
  body: { wind: [0.25, -0.36, 0.18], f: [-0.12, 0.34, 0.93], n: [-0.6, 0.45, -0.3], bow: [0.04, -0.12, 0], past: [-0.02, 0.05, 0.04], elbow: null },
  low: [0.13, -0.5, 0.24], cock: [0.36, 0.42],
};
/** One of them `u` of the way through a blow: { p: the wrist, f: the way the knuckles go, n: the palm, elbow, bent }, from your eyes. sg: 1 right, -1 left. */
export function ownFist(side, sg, u, peak, at, { landed = false, heavy = false, start = null } = {}) {
  const M = (v) => [v[0] * sg, v[1], v[2]], K = side === 'left' || side === 'right' ? FIST.hook : side === 'body' ? FIST.body : FIST.head, home = FIST.home[sg > 0 ? 'r' : 'l'];
  const f0 = norm(M([-0.2, 0.62, 0.75])), n0 = M([-0.55, -0.75, 0.1]), way = norm(add(at, M([0.17, -0.2, 0.02]), -1)), f1 = K.f ? norm(M(K.f)) : way, n1 = M(K.n), hit = add(at, f1, -FIST.wrist);
  const S = start || { p: home, f: f0, n: n0 }, wind = heavy && !K.f ? add(M(K.wind), M([0.05, 0.05, -0.08])) : M(K.wind), elbow = K.elbow && M(K.elbow);
  if (u < peak) {
    const q = u / peak, c = FIST.cock[heavy ? 1 : 0];
    if (q < c) { const k = 1 - (1 - q / c) ** 2; return { p: mix(S.p, wind, k), f: arc(S.f, f0, k), n: mix(S.n, n0, k), elbow, bent: k }; }
    const v = (q - c) / (1 - c), k = v ** 1.4, out = Math.sin(Math.PI * k); return { p: add(mix(wind, hit, k), M(K.bow), out), f: arc(f0, f1, k), n: mix(n0, n1, k), elbow, bent: 1 - 0.35 * k };
  }
  const v = (u - peak) / (1 - peak), past = add(hit, M(K.past), landed ? (K === FIST.hook ? 0.55 : 0.4) : 1), L = M(FIST.low), a = 0.24, b = 0.58;
  if (v < a) { const k = 1 - (1 - v / a) ** 2; return { p: mix(hit, past, k), f: f1, n: n1, elbow, bent: 0.65 * (1 - k) }; }
  if (v < b) { const k = ((v - a) / (b - a)) ** 1.15; return { p: mix(past, L, k), f: arc(f1, f0, k), n: mix(n1, n0, k), elbow, bent: 0 }; }
  const k = ease((v - b) / (1 - b)); return { p: mix([L[0] * 0.4 + home[0] * 0.6, L[1], home[2]], home, k), f: f0, n: n0, elbow, bent: 0 };
}

const _u = new THREE.Vector3(0, 1, 0);
/** How far a fist turns over about what it holds (radians) before the thing turns in it. */
const WRIST = 0.75;
/**
 * The hand that holds a bar whose grip is at G and which runs along d (in the world, THREE.Vector3), on an arm from the
 * shoulder S: { f, n, out }. The knuckles go the way the arm does, as near as the bar lets them: a fist is square to what it
 * is closed on. Past `square` radians of bend the fingers lie slanting along the bar instead, by `slant` at most, as they
 * do in life, and the wrist is not bent back. out: the way the knuckles lead with the bar as it is (what the bar is turned by).
 */
export function gripOn(G, d, S, slant = 0.6, square = 0.35, lead = null, turn = 0) {
  const a = G.clone().sub(S).normalize(), along = a.dot(d), out = a.clone().addScaledVector(d, -along);
  if (out.lengthSq() < 0.02) out.copy(_u).multiplyScalar(-1).addScaledVector(d, d.y);
  out.normalize();
  // (An edge led into a blow from the side: it is turned about its own length toward `lead`, by `turn` of the way, and the fist with it as far as a wrist goes: `left`, what is left between them, is given back as `more`.)
  const led = out.clone(); let left = 0;
  if (lead && turn > 0) { const t = lead.clone().addScaledVector(d, -lead.dot(d)); if (t.lengthSq() > 0.04) { t.normalize(); const w = Math.atan2(new THREE.Vector3().crossVectors(out, t).dot(d), out.dot(t)) * turn, h = Math.max(-WRIST, Math.min(WRIST, w)); led.applyAxisAngle(d, w); out.applyAxisAngle(d, h); left = w - h; } }
  const n = new THREE.Vector3().crossVectors(d, out), bend = Math.acos(Math.max(-1, Math.min(1, a.dot(out)))), more = Math.min(slant, bend - square), f = out.clone();
  if (more > 0) f.multiplyScalar(Math.cos(more)).addScaledVector(d, Math.sin(more) * Math.sign(along)).normalize();
  return { f, n, out: led, more: left };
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

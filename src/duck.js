// People and what hangs over their heads (phase 4, build 3, D-133; Matt, Dec 23): "make it so that when people run into a
// sign or something like that they also make it swing or the banner wave", and "in real life people would duck or go
// around it but they don't always have to in the game. People don't always pay attention."
// Once for each hanging thing somebody comes up to: they go round it if there is room beside it, or else dip the head and
// shoulders under it in their stride, or else they have not noticed and walk into it. Then it swings, as it does for you,
// harder at a run; and if it was wood or a lantern, they have hit their head: a groan, and a hand up to rub it.
import * as THREE from 'three';

/**
 * see      metres before it that somebody walking, and running, comes to it (when they notice it, or do not)
 * miss     how often they don't notice: walking calmly, and running, hurrying or talking as they go (first guesses: Matt's to overrule)
 * wide     metres to either side of the way they are going that it can be and still be in their way
 * clear    metres of air they leave between it and their head
 * round    metres beside its edge that they pass it, and how far on past it
 * bend     radians the back and the neck bend at most to go under it (in stride: never the crouch)
 * from     metres before it that they start to bend [walking, and more for each metre a second], to: metres past it that they are up again
 * rub      seconds somebody calm stands and rubs their head [least, most]; hold: with their hands full, how long they only stop
 * back     metres they start back from it, at a step's pace
 * apart    seconds from one groan of this kind to the next, whoever it is
 */
export const DUCK = { see: [1.7, 2.9], miss: [1 / 6, 1 / 2], wide: 0.24, clear: 0.06, round: [0.42, 0.5], bend: [0.95, 0.75], from: [0.75, 0.34], to: 0.35, rub: [1.2, 2.1], hold: 0.7, back: 0.34, apart: 0.35 };
const WALKS = new Set(['walk', 'stroll']), RUNS = new Set(['flee', 'fight', 'gun', 'burn']);
const _b = new THREE.Box3(), _v = new THREE.Vector3(), UP = 1.79;

/** What of it could be met by a head: how low it hangs over the ground, and how far it goes each way. Asked once. */
function sizeOf(s, A) {
  if (s.duck) return s.duck;
  _b.setFromObject(s.obj); const c = _b.getCenter(_v);
  return (s.duck = { low: _b.min.y, top: _b.max.y, hx: (_b.max.x - _b.min.x) / 2, hz: (_b.max.z - _b.min.z) / 2, cloth: /banner/.test(s.obj.name), x: c.x, z: c.z });
}
/** How high the top of somebody's head is, standing. */
export const headTop = (n) => n.obj.position.y + UP * n.scale;
/** How far the top of the head comes down with the back bent `a` and the neck `b` more (metres, for a body of scale 1). */
const drop = (a, b) => 0.5 * (1 - Math.cos(a)) + 0.3 * (1 - Math.cos(a + b));

/** Somewhere to go beside it, or null: open floor a step out from its edge, with nothing solid on the way there or on from there. */
function wayRound(n, s, D, dx, dz, ext) {
  const A = n.area, p = n.obj.position, off = (D.x - p.x) * -dz + (D.z - p.z) * dx;          // (which side of their way it is on)
  for (const k of off > 0 ? [-1, 1] : [1, -1]) {
    const w = ext + DUCK.round[0], x = D.x - dz * k * w, z = D.z + dx * k * w, q = A.onNav(x, p.y, z);
    if (Math.hypot(q.x - x, q.z - z) > 0.16 || Math.abs(q.y - p.y) > 0.4) continue;
    const ex = x + dx * DUCK.round[1], ez = z + dz * DUCK.round[1], e = A.onNav(ex, p.y, ez);
    if (Math.hypot(e.x - ex, e.z - ez) > 0.2) continue;
    const from = [p.x, p.y + 0.6, p.z]; if (!A.lineOfSight(from, [q.x, q.y + 0.6, q.z]) || !A.lineOfSight([q.x, q.y + 0.6, q.z], [e.x, e.y + 0.6, e.z])) continue;
    return { x: e.x, y: e.y, z: e.z, first: q };
  }
  return null;
}

/** Each frame, before the hanging things are swung: everybody near one. bumped(n, s, wood): somebody has just walked into it. */
export function duckTick(A, dt, random = Math.random) {
  if (!A.swingers.length) return;
  for (const n of A.npcs) {
    const p = n.obj.position, was = (n._hung ??= { x: p.x, z: p.z, vx: 0, vz: 0 });
    // (How fast they are really going: the step into a blow and the slide of one taken count too.)
    if (dt > 0) { const vx = (p.x - was.x) / dt, vz = (p.z - was.z) / dt, k = Math.min(1, dt * 14); if (Math.hypot(vx, vz) < 12) { was.vx += (vx - was.vx) * k; was.vz += (vz - was.vz) * k; } was.x = p.x; was.z = p.z; }
    let near = false;
    if (!n.limpNow && n.agent && !n.swim && !n.left) for (const s of A.swingers) {
      const D = sizeOf(s, A); if (Math.abs(D.x - p.x) > 3.6 || Math.abs(D.z - p.z) > 3.6 || D.low - p.y > 2.4 || D.top < p.y) continue;
      near = true; meet(n, s, D, was, random);
    }
    if (!near && n.hang) { n.hang = null; bend(n, 0); }
    if (n.sore) soreTick(n, dt);
  }
}
function meet(n, s, D, v, random) {
  const p = n.obj.position, sp = Math.hypot(v.vx, v.vz), H = n.hang?.s === s ? n.hang : null, head = headTop(n);
  if (H?.how === 'dip') {
    // Under it, in their stride: down as they come to it, and up again past it.
    const along = (D.x - p.x) * H.dx + (D.z - p.z) * H.dz, ext = Math.abs(D.hx * H.dx) + Math.abs(D.hz * H.dz), on = along - ext < DUCK.from[0] + DUCK.from[1] * sp && along + ext > -DUCK.to;
    bend(n, on ? H.need : 0);
    if (along + ext < -DUCK.to - 0.5 || Math.hypot(D.x - p.x, D.z - p.z) > 3.4) { bend(n, 0); H.over = true; }
  }
  if (H) { if (H.over && Math.hypot(D.x - p.x, D.z - p.z) > 2.2) n.hang = null; else if (Math.hypot(D.x - p.x, D.z - p.z) > 3) n.hang = null; return; }
  const walks = WALKS.has(n.state), runs = RUNS.has(n.state) || (walks && n.hurry); if (sp < 0.35 || !(walks || runs)) return;
  if (head < D.low - 0.02) return;                               // (well over their head: a lantern on its post)
  const dx = v.vx / sp, dz = v.vz / sp, rx = D.x - p.x, rz = D.z - p.z, along = rx * dx + rz * dz, off = Math.abs(rx * dz - rz * dx), ext = Math.abs(D.hx * dz) + Math.abs(D.hz * dx);
  if (along < 0.1 || along > DUCK.see[runs ? 1 : 0] || off > ext + DUCK.wide) return;
  const need = head - D.low + DUCK.clear, one = { s, dx, dz, need, how: 'miss', over: false };
  // (A test may say what they do: n.minds.)
  const how = n.minds || (random() < DUCK.miss[runs || n.speaking > 0 || n.drunk ? 1 : 0] ? 'miss' : null);
  if (how !== 'miss') {
    const way = walks && !n.carried && !n.aside && how !== 'dip' ? wayRound(n, s, D, dx, dz, ext) : null;
    if (way) {
      const to = n.state === 'stroll' ? n.target : n.spot?.approach;
      if (to) { one.how = 'round'; const G = (n.going ??= { x: p.x, z: p.z, t: 0, tries: 0, side: 1, round: 0, far: 0, since: 0 }), far = Math.hypot(way.first.x - p.x, way.first.z - p.z) + Math.hypot(way.x - way.first.x, way.z - way.first.z); G.round = far / Math.max(0.5, n.agent.maxSpeed) + 0.25; n.agent.requestMoveTarget({ x: way.x, y: way.y, z: way.z }); }
    }
    if (one.how === 'miss') one.how = 'dip';
  }
  n.hang = one; (n.area.ducks ??= { round: 0, dip: 0, miss: 0 })[one.how]++;
}
/** Bent so that the top of their head comes down by `need` metres (0: straight again): the back, and the neck a little more. */
export function bend(n, need) {
  if (!(need > 0)) { if (n.reach) n.reach.dip = 0; n.dipNeck = 0; return; }
  let k = 0; const m = need / n.scale; while (k < 1 && drop(DUCK.bend[0] * k, DUCK.bend[1] * k) < m) k += 0.05;
  n.reaching().dip = DUCK.bend[0] * k; n.dipNeck = DUCK.bend[1] * k;
}
/** Whether somebody who is by `s` leaves it hanging: they have seen it, and are on their way round it or under it. */
export const minds = (n, s) => n.hang?.s === s && n.hang.how !== 'miss';

/** Whether they are against it: their head and shoulders where it hangs, and high enough to meet it. */
export function touches(n, s) {
  const D = sizeOf(s, n.area), p = n.obj.position; if (headTop(n) < D.low || p.y > D.top) return false;
  return Math.hypot(Math.max(0, Math.abs(p.x - D.x) - D.hx), Math.max(0, Math.abs(p.z - D.z) - D.hz)) < DUCK.wide;
}
/** They have just walked into it. Cloth hurts nobody; wood or a lantern at the height of their head does. */
export function bumped(n, s) {
  const D = sizeOf(s, n.area), A = n.area, v = n._hung, sp = Math.hypot(v.vx, v.vz) || 1;
  // (They know it is there now: they go on under it.)
  n.hang = { s, dx: v.vx / sp, dz: v.vz / sp, need: Math.max(0, headTop(n) - D.low + DUCK.clear), how: D.cloth ? 'miss' : 'dip', over: false };
  if (D.cloth || headTop(n) < D.low + 0.02 || n.limpNow) return null;
  // (Coming at you they are too angry to notice.)
  const foe = n.foe === A.hero && (n.state === 'gun' || (n.state === 'fight' && Math.hypot(n._hung.vx, n._hung.vz) > 1.4)); if (foe) return null;
  A.bumps = (A.bumps || 0) + 1;
  if (A.time - (A.groanAt ?? -9) > DUCK.apart) { A.groanAt = A.time; A.onGroan?.(n); }
  if (!WALKS.has(n.state) || n.hurry || n.sore) return 'groan';
  // Calm: they stop, and a hand goes up to it (not with their arms full, or with one arm gone).
  const L = n.sheet.limbs, able = !n.carried && L.rightArm > 0 && L.leftArm > 0, front = n.area.time;
  n.sore = { t: 0, back: DUCK.back, x: n.hang.dx, z: n.hang.dz, dur: able ? DUCK.rub[0] + Math.random() * (DUCK.rub[1] - DUCK.rub[0]) : DUCK.hold, able, front, H: { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(), firm: true } };
  n.agent.resetMoveTarget(); n.aside = null; if (n.going) n.going.round = 0;
  return able ? 'rub' : 'stop';
}
function soreTick(n, dt) {
  const S = n.sore, o = n.obj.position; S.t += dt;
  const calm = WALKS.has(n.state);
  if (!calm || S.t >= S.dur) {
    n.sore = null; if (n.handsFor === 'sore') n.handsOn(null);
    if (calm) { const to = n.state === 'stroll' ? n.target : n.spot?.approach; if (to) n.agent.requestMoveTarget({ x: to.x, y: to.y, z: to.z }); if (n.going) { n.going.t = 0; n.going.round = 0; } }
    return;
  }
  if (n.going) n.going.t = 0; n.heldT = 0; bend(n, 0);
  if (S.back > 0) {
    const m = Math.min(S.back, dt * 0.95), p = n.agent.position(), q = n.area.onNav(p.x - S.x * m, p.y, p.z - S.z * m);
    S.back = Math.hypot(q.x - p.x, q.z - p.z) < m * 0.4 ? 0 : S.back - m; if (S.back > 0) { n.agent.teleport(q); o.set(q.x, q.y, q.z); n._hung.x = q.x; n._hung.z = q.z; }
  }
}
/** The hand on the sore place, moving about a little: called as the clips are played on (npc.playOn), where the head really is. */
export function soreHand(n) {
  const S = n.sore; if (!S?.able) return;
  if (S.t > S.dur - 0.3) { if (n.handsFor === 'sore') n.handsOn(null); return; }
  const h = n.headAt(_v), k = n.scale, sn = Math.sin(n.yaw), cs = Math.cos(n.yaw), a = S.t * 8.5, rx = -cs, rz = sn;       // (rx, rz: to their right)
  const x = 0.035 + 0.02 * Math.cos(a), z = 0.085 + 0.012 * Math.sin(a), y = 0.165 + 0.014 * Math.sin(a);
  S.H.p.set(h.x + (rx * x + sn * z) * k, h.y + y * k, h.z + (rz * x + cs * z) * k);
  S.H.f.set(-rx * 0.85 - sn * 0.25, 0.42, -rz * 0.85 - cs * 0.25).normalize(); S.H.n.set(-sn * 0.8, -0.6, -cs * 0.8).normalize();
  n.handsOn(null, S.H, 0.12, 'sore');
}

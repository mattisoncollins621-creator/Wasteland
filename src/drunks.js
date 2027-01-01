// Going home drunk (phase 4, build 8, D-159; Matt, Dec 23: "When they are drunk they groan, maybe swear, then rub their head and stumble off"). Late at night two or three of the town's
// ordinary people come out of Lottie's far gone, and weave home: off their line to one side and then the other, slower and quicker, stopping to find their feet, their heads hanging. They
// miss a sign over the street half the time. Each of them mumbles one thing to nobody, and now and then one has to stop and be sick. None of them is anybody with a name.
// The words are part 4 of "Phase 4 words", "Going home drunk" (src/data/condition.json).
import * as THREE from 'three';
import { NPC } from './npc.js';
import { clock } from './clock.js';
import WORDS from './data/condition.json';

/**
 * nights   how many of them there are on a night [least, and up to so many more]; leave: between which hours, and how many hours late you can still see one come out
 * pace     share of their ordinary walk they go at [slowest, quickest]; side: metres they wander off their line to either side; period: metres of road from one side to the other and back
 * stop     seconds between stops to find their feet [least, most], and how long one is [least, most]
 * hang     how far their back and neck are bent, how far their shoulders roll from side to side, and how far all of them leans over, from the feet (radians)
 * miss     how often they do not see a sign; sick: how often one is sick on the way, and seconds into it; says: seconds until they mumble
 * home     metres at least between Lottie's and the door they go in at; index: the numbers they are made from (nobody else's)
 * inside   from what hour some of Lottie's own customers walk like it too, and how many of them
 */
export const DRUNKS = { nights: [2, 2], leave: [21.4, 23.5, 0.14], pace: [0.5, 0.92], side: 0.4, period: 3.7, stop: [6, 13, 1.3, 2.8], hang: [0.17, 0.32, 0.34, 0.11], miss: 0.5, sick: [0.34, 9, 20], says: [3, 8], home: 17, index: 410, inside: [20.4, 0.4] };
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }, rand = (a, b) => a + Math.random() * (b - a), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const WALKS = new Set(['walk', 'stroll']);

/** Somebody's legs with a night's drinking in them. `n.drunk`: src/npc.js calls `step` as they are moved. */
export class Reeling {
  constructor(n, seed = 0) {
    this.n = n; this.t = seed * 7.3; this.way = seed * 2.1; this.k = 0; this.next = rand(DRUNKS.stop[0], DRUNKS.stop[1]); this.still = 0; this.was = 0; this.room = 1; this.look = 0; this.out = 0; this.roll = 0;
    const g = () => ({ p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(0, -1, 0) }); this.arms = { l: g(), r: g() };
  }
  /** After they are where their feet took them: off to the side of it, turned the way they are really going, and hanging. */
  step(dt) {
    const n = this.n, o = n.obj, walks = WALKS.has(n.state), D = DRUNKS, S = Math.sin; this.t += dt; const t = this.t, v = n.agent?.velocity?.(), sp = v ? Math.hypot(v.x, v.z) : 0, calm = walks || n.state === 'act', free = !n.sick && !n.sore;
    this.k += ((calm && free ? 1 : 0) - this.k) * Math.min(1, dt * 2); const R = n.reaching();
    if (!calm || n.limpNow) { if (this.hung) { this.hung = false; R.loll = 0; R.dip = 0; n.dipNeck = 0; if (n.handsFor === 'drunk') n.handsOn(null); } return; }
    // (The wander goes with the ground they cover, not with the clock: standing still, their feet stay where they are.)
    const s = S(n.yaw), c = Math.cos(n.yaw), w = 6.2832 / D.period; if (walks) this.way += Math.min(sp, 1.6) * dt; const u = this.way * w, side = (S(u) * 0.74 + S(u * 0.43 + 1.3) * 0.26) * D.side * this.k * this.room * (walks && !n.hurry ? 1 : 0), go = dt > 0 ? (side - this.was) / dt : 0; this.was = side;
    if (walks) {
      // (Not through a wall: where there is no room beside them they keep to the middle of it.)
      if ((this.look -= dt) <= 0) { this.look = 0.2; const x = o.position.x + c * Math.sign(side || 1) * D.side, z = o.position.z - s * Math.sign(side || 1) * D.side, q = n.area.onNav(x, o.position.y, z); this.fits = Math.hypot(q.x - x, q.z - z) < 0.12 ? 1 : 0.15; } this.room += ((this.fits ?? 1) - this.room) * Math.min(1, dt * 2.5);
      o.position.x += c * side; o.position.z -= s * side;
      const turn = sp > 0.12 ? Math.max(-0.7, Math.min(0.7, Math.atan2(go, Math.max(0.35, sp)))) : 0; this.turn = (this.turn || 0) + (turn - (this.turn || 0)) * Math.min(1, dt * 6); o.rotation.y = n.yaw + this.turn;
      // (Quick for a few steps, and slow for a few.)
      if (!n.hurry) n.agent.maxSpeed = n.pace * (this.still > 0 || n.sick ? 0.01 : D.pace[0] + (D.pace[1] - D.pace[0]) * (0.5 + 0.5 * S(t * 0.9 + 2)));
      if (this.still > 0) { n.heldT = 0; if (n.going) n.going.t = 0; n.stuck = 0; if ((this.still -= dt) <= 0) this.next = rand(D.stop[0], D.stop[1]); } else if (free && (this.next -= dt) <= 0) this.still = rand(D.stop[2], D.stop[3]);
    }
    // They lean into each swing of it from the feet up; standing, they go round in a slow circle, their arms out to keep them up.
    const stood = this.still > 0 || !walks || sp < 0.12, over = (stood ? 0.075 * S(t * 1.9) + 0.03 * S(t * 3.1) : D.hang[3] * S(u + 0.35)) * this.k; this.roll += (over - this.roll) * Math.min(1, dt * 5); o.rotation.z = this.roll;
    this.hung = true; if (free) { R.dip = (D.hang[0] + (stood ? 0.13 * S(t * 1.45 + 1) : 0.06 * S(t * 1.3))) * this.k; n.dipNeck = (D.hang[1] + 0.12 * S(t * 0.8 + 1)) * this.k; } R.loll = -D.hang[2] * (stood ? 0.8 * S(t * 1.9 - 0.7) : S(u - 0.5)) * this.k;
    const want = free && !n.carried && (this.still > 0.35 || (walks && Math.abs(S(u)) > 0.86 && Math.floor(u / 3.14159) % 3 === 0)) ? 1 : 0; this.out = want;
    if (want) {
      const k = n.scale; for (const [g, sg] of [[this.arms.l, 1], [this.arms.r, -1]]) { const a = S(t * 2.3 + sg) * 0.06, lx = c * sg, lz = -s * sg; g.p.set(o.position.x + (lx * (0.5 + a) + s * 0.17) * k, o.position.y + (0.98 + 0.1 * S(t * 1.9 + sg * 1.2)) * k, o.position.z + (lz * (0.5 + a) + c * 0.17) * k); g.f.set(lx * 0.75 + s * 0.5, -0.12, lz * 0.75 + c * 0.5).normalize(); g.n.set(0, -1, 0); } n.handsOn(this.arms.l, this.arms.r, 0, 'drunk');
    } else if (n.handsFor === 'drunk') n.handsOn(null);
  }
}

/** area(); town: { door: outside Lottie's [x, y, z], homes: doors, betty: [x, z] }; barks; sick; stood(): whether the place has its people in it; dead(i) */
export function makeDrunks({ area, barks, sick, door, homes, betty, ready = () => true }) {
  const out = new Map(); let day = -1, list = [], slow = 0;
  /** Who comes out tonight, and when. */
  const tonight = () => { if (day === clock.day) return list; day = clock.day; const D = DRUNKS, n = D.nights[0] + Math.floor(hash(day * 3.1) * (D.nights[1] + 0.999)); list = Array.from({ length: n }, (_, j) => ({ j, at: D.leave[0] + (D.leave[1] - D.leave[0]) * ((j + 0.15 + 0.7 * hash(day * 7 + j)) / n), who: D.index + j * 11 + Math.floor(hash(day * 13 + j * 5) * 11), gone: false })); return list; };
  const far = () => homes.filter((h) => Math.hypot(h[0] - door[0], h[2] - door[2]) > DRUNKS.home);
  const api = {
    DRUNKS, out, tonight,
    /** One of them comes out of Lottie's now (or at `at`), and goes home to `to`. */
    send(who, { at = door, to = null, sickly = null } = {}) {
      const A = area(), H = far(), n = new NPC(who, A, { at }); A.npcs.push(n); n.drunk = new Reeling(n, who); const home = to || H[Math.floor(hash(who * 1.7 + clock.day) * H.length)] || homes[0];
      out.set(n, { t: 0, say: rand(...DRUNKS.says), sick: (sickly ?? Math.random() < DRUNKS.sick[0]) ? rand(DRUNKS.sick[1], DRUNKS.sick[2]) : null }); n.goHome(home); return n;
    },
    /** One of Lottie's own, late: up from their table with too much in them. */
    customer(n) { if (n.person || n.gunman || n.drunk || !n.agent || clock.hour < DRUNKS.inside[0] || hash(n.index * 3.7 + clock.day) > DRUNKS.inside[1]) return; n.drunk = new Reeling(n, n.index); },
    /** They have walked into something hanging over the street, and groaned: what they say to it. */
    bumped(n) {
      if (!out.has(n)) return; const S = n.hang?.s, lamp = !!S && /lantern|lamp/i.test(S.obj.name), up = WORDS.bump.filter((L) => (!L.only || L.only === (lamp ? 'lamp' : 'sign')) && !barks.resting(L.text)); if (!up.length) return;
      barks.put(n, { text: up[Math.floor(Math.random() * up.length)].text }, { after: 0.7, late: 6, alive: () => !!n.drunk && !n.gone });
    },
    clear() { out.clear(); day = -1; },
    tick(dt) {
      const A = area(); for (const [n, J] of out) {
        if (!A.npcs.includes(n)) { out.delete(n); continue; } n.sick = !!sick.of(n); if (!WALKS.has(n.state)) continue; J.t += dt;
        // (One thing each, mumbled; and then they only walk.)
        if (J.say != null && J.t >= J.say && !n.sore && !n.sick) { const p = n.obj.position, by = Math.hypot(p.x - betty[0], p.z - betty[1]) < 7, L = WORDS.weave.filter((x) => !!x.betty === by || (by && !x.betty)).filter((x) => !barks.resting(x.text)); const pick = (by && L.find((x) => x.betty)) || L[Math.floor(Math.random() * L.length)]; J.say = null; if (pick) barks.put(n, { text: pick.text }, { late: 5, alive: () => !!n.drunk && !n.gone }); }
        if (J.sick != null && J.t >= J.sick && !n.sore && !n.aside) { J.sick = null; J.was = true; sick.begin(n, 'drink'); n.sick = true; }
      }
      if ((slow -= dt) > 0) return; slow = 0.5; if (clock.held != null || !ready()) return;
      if (A.id === 'pub') { for (const n of A.npcs) if (n.state === 'walk') api.customer(n); return; }
      if (A.id !== 'town') return; for (const P of tonight()) if (!P.gone && clock.hour >= P.at) { P.gone = true; if (clock.hour < P.at + DRUNKS.leave[2] && !A.npcs.some((n) => n.index === P.who)) api.send(P.who); }
    },
    /** When somebody has been sick and is on their way up again: they go on home. */
    onward(n) { n.sick = false; const to = n.state === 'stroll' ? n.target : n.spot?.approach; if (to && n.agent && WALKS.has(n.state)) n.agent.requestMoveTarget({ x: to.x, y: to.y, z: to.z }); },
  };
  return api;
}

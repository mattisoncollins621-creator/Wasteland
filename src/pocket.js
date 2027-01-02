// A hand in somebody's pocket (phase 4, build 5's second half, D-152; Matt's card, Dec 27: "Hold E, longer finds more"). Crouched behind somebody who has not seen you, with
// E held down, your hand is in their pocket and feels about in it: the money and the small things first, the heavy ones last. The game goes on around you, and every moment
// of it they are nearer to feeling it: their mark at the edge of the eye fills as it goes. Let go in time and it is all yours, and nobody the wiser until they miss it. Felt, or
// seen by somebody, it is theft by the law's own rule (src/caught.js), and they have something to say about the hand. What each of them carries is src/bodies.js's.
import * as THREE from 'three';
import { item, kindOfKey } from './items.js';
import WORDS from './data/stealth.json';
import LAW_WORDS from './data/law.json';
import { PERK } from './perks.js';

/**
 * first, each   seconds until your fingers close on the first thing, and on each after it; heavy: seconds more for each pound of it, to `most`
 * rate          how fast they come to feel it, a second, as a beginner; sneak: how much of that a Sneak of 100 takes away; watch: times that, for somebody on the watch; busy: for somebody with their hands full; moved: with you or them on the move
 * find          what taking a thing adds to it, and for each pound of it
 * nerve         from here on they may turn round any moment: this much a second, for all of it that is over
 * reach         metres from them at which your hand comes out by itself; in: how near you go; out: seconds it takes the hand to come out
 */
export const POCKET = { first: 0.95, each: 1.15, heavy: 0.45, most: 1.3, rate: 0.115, sneak: 0.6, watch: 1.2, busy: 0.8, moved: 1.7, find: [0.045, 0.05], nerve: [0.3, 0.75], reach: 1.3, in: 0.56, out: 0.45 };

/** player; area(); take: src/takedown.js (who is near enough, and has not seen you); bodies; soundAt; found(text); over(P, how): it is done: 'let go', 'felt' or 'lost'; whole(n) */
export function makePocket({ player, area, take, bodies, soundAt, found = () => {}, over = () => {} }) {
  const W = WORDS.pocket; let P = null; const _a = new THREE.Vector3();
  const skill = () => Math.max(0, Math.min(100, player.sheet.skills.sneak));
  /** The pocket: at the hip of theirs that is nearer your hand, a little to the back. */
  function where(n, sd, out) { (n.hips ??= n.obj.getObjectByName('pelvis')).getWorldPosition(out); const y = n.yaw, fx = Math.sin(y), fz = Math.cos(y), k = n.scale, wide = (n.look?.build === 'heavy' ? 0.185 : 0.15) * k; out.x += (-fz * sd * wide - fx * 0.03 * k); out.z += (fx * sd * wide - fz * 0.03 * k); out.y += 0.03 * k; return out; }
  /** What there is, in the order your fingers come to it. */
  function inside(n) { const L = bodies.loot(n), out = L.items.flatMap((x) => Array.from({ length: x.n }, () => ({ key: x.key, lb: item(x.key).lb || 0 }))).sort((a, b) => a.lb - b.lb); if (L.money > 0) out.splice(Math.min(out.length, Math.random() < 0.6 ? 0 : 1), 0, { key: 'money', lb: 0 }); return out; }
  const quick = () => (player.sheet.perk('finders') ? 1 / PERK.finders : 1);      // (Finders Keepers: src/perks.js)
  const wait = (x) => (POCKET.each + Math.min(POCKET.most, (x?.lb || 0) * POCKET.heavy)) * quick();
  function end(how) { const Q = P; P = null; player.picking = Q.hand; Q.hand.leaving = 0; if (!Q.n.gone) Q.n.felt = 0; over(Q, how); }
  const api = {
    POCKET, WORDS: W, get on() { return P; }, near: () => (P || player.armed || player.fistsUp || player.takedown || (player.held && !player.leftHeld && !player.canLeft) ? null : take.near(true)),
    begin(n) {
      if (P || !n) return false; const o = n.obj.position, dx = player.pos.x - o.x, dz = player.pos.z - o.z, d = Math.hypot(dx, dz) || 1, rx = -Math.cos(n.yaw), rz = Math.sin(n.yaw), sd = dx * rx + dz * rz + 0.12 >= 0 ? 1 : -1;
      // (In close: near enough for an arm to go down past their hip.)
      if (d > POCKET.in + 0.05) player.step = { x: -dx / d, z: -dz / d, len: d - POCKET.in, t: 0, dur: 0.3 + 0.24 * (d - POCKET.in), wait: 0 };
      const late = d > POCKET.in + 0.05 ? Math.max(0, player.step.dur - 0.34) : 0;      // (from a couple of steps off your hand goes out as you get there: D-153)
      const y = n.yaw, hand = { n, t: 0, out: 1, w: 1, fx: Math.sin(y), fz: Math.cos(y), sx: rx * sd, sz: rz * sd, at: () => where(n, sd, new THREE.Vector3()) };
      P = { n, t: 0, late, felt: 0, left: inside(n), got: [], money: 0, saw: new Set(), next: POCKET.first * quick() + late, hand }; player.picking = hand; soundAt('search', o, 0.4, 5); return true;
    },
    /** E is up. */
    stop() { if (!P) return; const Q = P; end('let go'); if (Q.got.length || Q.money) found(W.got.replace('{name}', Q.name || 'them'), 3600); else found(Q.empty ? W.empty : W.soon, 2200); },
    /** Named in the line at the end. */
    called(name) { if (P) P.name = name; },
    tick(dt) {
      // (The hand on its way out, whether or not there is anything in it.)
      const H = player.picking; if (H && !P) { H.leaving += dt; H.out = Math.min(1, H.leaving / POCKET.out * 1.4); if (H.leaving > POCKET.out || H.n.gone) { player.picking = null; if (player.leftHeld && !player.fistsUp && !player.armed) player.toLeft(false); } else if (H.leaving > POCKET.out * 0.8) H.w = 0; }
      if (!P) return; const { n } = P, o = n.obj.position; P.t += dt; P.hand.t += dt; P.hand.out = Math.max(0, Math.min(1, 1 - (P.t - P.late) / 0.45)); const y = n.yaw; P.hand.fx = Math.sin(y); P.hand.fz = Math.cos(y);
      if (n.gone || !n.sheet.alive || player.gone || player.down || !['act', 'walk', 'stroll', 'glide', 'rise'].includes(n.state) || player.fistsUp || player.armed) return end('lost');
      // (They see you: that is the end of it.)
      if (n.seesHero > 0 && (n.aware || 0) >= 1) return felt(); const d = Math.hypot(player.pos.x - o.x, player.pos.z - o.z); if (d > POCKET.reach && P.t > P.late + 0.5) return api.stop();
      const s = skill(), work = n.state === 'act' && n.spot?.type === 'work', moving = n.state !== 'act' || player.speed > 0.35;
      P.felt += dt * POCKET.rate * (1 - POCKET.sneak * s / 100) * (n.person?.watch ? POCKET.watch : 1) * (work ? POCKET.busy : 1) * (moving ? POCKET.moved : 1);
      if (P.felt >= 1 || (P.felt > POCKET.nerve[0] && Math.random() < (P.felt - POCKET.nerve[0]) * POCKET.nerve[1] * (1.2 - s / 140) * dt)) return felt(); n.felt = Math.min(1, P.felt);
      if (Math.floor(P.t * 4) !== Math.floor((P.t - dt) * 4)) for (const m of area().witnesses(n)) if (m !== n && !P.saw.has(m)) { P.saw.add(m); if (P.got.length || P.money) found(W.seen, 2600); }
      if (P.t < P.next) return;
      const x = P.left.shift(); if (!x) { if (!P.got.length && !P.money) { P.empty = true; return api.stop(); } return api.stop(); }
      const got = bodies.take(n, x.key, 1); soundAt('search', o, 0.55, 5); if (got) { if (x.key === 'money') { P.money += got.n; found(got.n === 1 ? W.one : W.money.replace('{number}', got.n), 1700); } else { P.got.push({ key: got.mine || x.key, kind: kindOfKey(x.key), n: 1 }); found(W.found.replace('{thing}', item(x.key).name), 1700); } }
      if (P.saw.size && P.got.length + (P.money ? 1 : 0) === 1) found(W.seen, 2600);
      P.felt += POCKET.find[0] + x.lb * POCKET.find[1]; player.sheet.use('sneak', 'pocket'); P.next = P.t + wait(P.left[0]);
    },
    clear() { P = null; player.picking = null; },
  };
  function felt() { const n = P.n; n.aware = 1; end('felt'); }
  /** What they say with your hand in their pocket. */
  api.line = (n) => { const id = n.person?.id || (n.gunman ? 'drifter' : null); return (id && LAW_WORDS.caught[id]?.pocket) || LAW_WORDS.caught.folk.pocket; };
  return api;
}

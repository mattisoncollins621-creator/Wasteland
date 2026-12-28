// From behind (phase 4, build 5's second half, D-152; Matt's cards, Dec 27: "You pick each time"). Crouched at the back of somebody who has not seen you, the attack
// button takes hold of them: an arm round their neck and a hand over their mouth. A click puts them to sleep, which takes a few seconds and leaves somebody who will come
// round; held, it kills them, at once and as quietly. Whoever the story still needs is only ever put to sleep. What is in your hands makes no difference, but for a gun, which has
// to be put away first, and a blade, which is what kills them if you have one up. Whoever sees it done has seen a beating or a killing (src/witness.js).
//
// Your arms are placed on their neck and face by src/body.js (`holdGoals`), from the points worked out here; theirs, pulling at your arm, by src/npc.js (`held`).
import * as THREE from 'three';
import { WEAPONS } from './combat.js';
import { bothHands } from './arms.js';
import WORDS from './data/stealth.json';

/**
 * reach    metres from them at which you can, and pick: at which you can get a hand into a pocket; back: radians from the way they face that is behind them (their pockets: a little more to the side of them will do)
 * grab     seconds until you have hold of them; choose: seconds the button is held that means to kill
 * sleep    seconds it takes to put them out [weak and small, strong]; yours, by your strength, take off up to `strong`
 * kill     seconds in all; snap: when the neck goes, or the blade goes in
 * drop     seconds until your arms are your own again, once they have gone limp
 * eyes     where your eyes are while you hold them, from the middle of their head [to their right, up, behind them]; turn: radians you look across at them, and down
 * sag      the share of it after which their knees go
 * seen     how much more a blow, a throw or a round does to somebody who has not seen you
 */
export const TAKE = { reach: 1.2, pick: 1.25, back: [1.85, 1.35], grab: 0.36, choose: 0.36, sleep: [2.5, 3.9], strong: 0.8, kill: 1.25, snap: 0.72, drop: 0.5, eyes: [0.2, 0.1, 0.27], turn: [0.3, -0.3], sag: 0.52, seen: 1.6, noise: 3 };
const BUSY = new Set(['act', 'walk', 'stroll', 'glide', 'rise']), _h = new THREE.Vector3(), _n = new THREE.Vector3();
const turnOf = (a) => Math.atan2(Math.sin(a), Math.cos(a)), ease = (u) => u * u * (3 - 2 * u);

/** Whether `n` is somebody this can be done to at all: on their feet or in a chair, with their wits about them, and nobody's child. */
export const whole = (n) => !!n?.agent && !n.kindName && !n.sister && !n.script && !n.gone && n.sheet.alive && !n.limpNow && !n.lying && !n.swim && !n.burning && !n.hurt && !n.asleep && !n.child && BUSY.has(n.state);
/** Whether they have no idea of you: they do not see you now, and have not just had you in full view. */
export const unaware = (n) => !(n.seesHero > 0) && (n.aware || 0) < 1 && !(n.calm > 0 && n.foe);

/**
 * player; area(); body: your own (src/body.js); witness; sound(kind, at, vol, far, pitch); gore: src/gore.js or null; done(n, { kill, seen, blade }): it is over; cut(n, blade, at): the blade has gone in
 */
export function makeTakedown({ player, area, body, witness, soundAt, gore, tired = () => {}, done = () => {}, cut = () => {}, ready = () => true }) {
  let T = null;
  /** The nearest person in front of you, near enough, with their back to you and no idea you are there. pocket: for a hand in their pocket, which can be done from their side too. */
  function near(pocket = false) {
    const A = area(); if (T || !A || !ready() || !player.crouched || player.down || player.gone || player.swimming || player.ladder || player.sitting || player.vaulting || player.dragging || player.kneel || player.dodge) return null;
    let best = null, d0 = pocket ? TAKE.pick : TAKE.reach; const p = player.pos, lx = -Math.sin(player.yaw), lz = -Math.cos(player.yaw), feet = player.feet()[1];
    for (const n of A.npcs) {
      const o = n.obj.position, x = o.x - p.x, z = o.z - p.z, d = Math.hypot(x, z); if (d > d0 || !whole(n) || !unaware(n) || Math.abs(o.y - feet) > 0.75) continue;
      if ((x * lx + z * lz) / (d || 1) < 0.55) continue;                                                    // (you are looking at them)
      if (Math.abs(turnOf(Math.atan2(-x, -z) - n.yaw)) < TAKE.back[pocket ? 1 : 0]) continue;               // (their back is to you)
      if (!A.lineOfSight([p.x, p.y + 0.3, p.z], [o.x, o.y + 1.1, o.z])) continue; best = n; d0 = d;
    }
    return best;
  }
  /** The blade you have up, if it is one that can be used this close. */
  const blade = () => { const k = player.fistsUp && player.wields; if (!k || k === 'limb' || bothHands(k)) return null; const L = WEAPONS[k]?.light; return L && (L.blade || L.stab) ? k : null; };
  const seers = (n) => (area().witnesses(n) || []).filter((m) => m !== n);
  function begin(n, kill = null) {
    if (T || !n) return false; if (player.held && !player.stow()) player.putDown(); player.unlock?.(); player.blow = null; player.step = null; player.vel.set(0, 0);
    const S = player.sheet, W = n.sheet, k = Math.max(0, Math.min(1, ((W.attributes?.strength ?? 5) + (W.attributes?.endurance ?? 5) - 4) / 14)), sit = n.spot?.type === 'sit' && n.state === 'act';
    T = { n, t: 0, kill: n.spared ? false : kill, blade: blade(), sit, phase: 'hold', saw: new Set(seers(n)), low: player.crouched, for: Math.max(1.8, TAKE.sleep[0] + (TAKE.sleep[1] - TAKE.sleep[0]) * k - TAKE.strong * (S.attributes.strength - 5) / 5), from: player.pos.clone(), u: 0, w: 0, snapped: false, button: true };
    n.seize(player, sit); Object.assign(n.held, { arm: body.arm?.r, sagAt: TAKE.sag, blade: T.blade }); player.takedown = T; player.crouched = false; player.guarding = false; soundAt('grab', n.obj.position, 0.9, 12, n.walk === 'Walk_F_Loop' ? 1.16 : 1); area().noise(player.pos, TAKE.noise, player, 'grab'); return true;
  }
  /** Over, one way or another. */
  function end() { const L = T; T = null; player.takedown = null; player.crouched = L.low; }
  function finish() {
    const { n } = T, kill = !!T.kill; for (const m of seers(n)) T.saw.add(m); T.phase = 'drop'; T.t = 0; const seen = [...T.saw].filter((m) => !m.gone && m.sheet.alive);
    n.lastHurtBy = player; n.choked = !seen.includes(n); n.sheet.health = 0; n.letGo?.(); n.sinks = true;      // (forward, away from you, as your arm comes off them)
     if (kill) n.die(null); else n.goDown(null); n.downBy = player; player.sheet.use('sneak', 3); player.sheet.use('melee', 1); done(n, { kill, seen, blade: T.blade });
  }
  const api = {
    TAKE, WORDS: WORDS.behind, near, begin, get on() { return T; }, blade,
    prompt: (n) => (player.armed ? WORDS.behind.gun : n.spared ? WORDS.behind.spared : WORDS.behind.any),
    /** The attack button is up again. */
    up() { if (T) T.button = false; },
    /** You have been hit, or something has happened to them: they are loose, and know who had hold of them. */
    stop() { if (!T || T.phase === 'drop') return; const { n } = T; end(); if (!n.gone && n.state === 'held') { n.letGo(player); done(n, { loose: true, seen: [] }); } },
    /** Each frame, before you are drawn: where you stand, and where your eyes are. */
    hold(dt) {
      if (!T) return; const { n } = T; T.t += dt;
      if (T.phase === 'drop') { T.w = Math.max(0, 1 - T.t / (TAKE.drop * 0.7)); T.rise = ease(Math.min(1, T.t / TAKE.drop)); if (T.t > TAKE.drop) { const y = n.yaw, [x, , z] = player.feet(); end(); if (!area().wallAt({ x, y: player.pos.y, z }, { x: -Math.sin(y), y: 0, z: -Math.cos(y) }, 0.8)) player.step = { x: -Math.sin(y), z: -Math.cos(y), len: 0.34, t: 0, dur: 0.4, wait: 0, out: true }; } return; }
      if (n.gone || n.state !== 'held' || player.down || player.gone) { api.stop(); return; }
      if (T.kill == null && (!T.button || T.t >= TAKE.choose)) T.kill = T.button;
      const kill = !!T.kill; T.w = ease(Math.min(1, T.t / TAKE.grab)); T.u = Math.min(1, T.t / (kill ? TAKE.kill : T.for)); if (Math.floor(T.t * 4) !== Math.floor((T.t - dt) * 4)) for (const m of seers(n)) T.saw.add(m);
      n.held.u = T.u; n.held.kill = kill; n.held.t = T.t;
      // Where you are: close behind them, your head beside theirs.
      const H = n.headPoint(_h), y = n.yaw, fx = Math.sin(y), fz = Math.cos(y), rx = -fz, rz = fx, [er, eu, eb] = TAKE.eyes, k = n.scale, q = T.w, x = H.x + rx * er * k - fx * eb * k, z = H.z + rz * er * k - fz * eb * k;
      player.pos.x = T.from.x + (x - T.from.x) * q; player.pos.z = T.from.z + (z - T.from.z) * q; T.eyeY = H.y + eu * k; player.crouched = player.pos.y + player.eye - T.eyeY > 0.14;      // (down with them, as their knees go)
      const s = Math.min(1, dt * (T.t < TAKE.grab ? 12 : 7)), yaw = y + Math.PI + TAKE.turn[0]; player.yaw += turnOf(yaw - player.yaw) * s; player.pitch += (TAKE.turn[1] - player.pitch) * s;
      if (!kill && (T.puff = (T.puff ?? 0.9) - dt) <= 0) { T.puff = 0.85 + Math.random() * 0.3; if (T.u < 0.75) soundAt('grab', n.obj.position, 0.35 * (1 - T.u), 8, (n.walk === 'Walk_F_Loop' ? 1.2 : 1.04)); }
      if (kill && !T.snapped && T.t >= TAKE.snap) { T.snapped = true; n.held.snap = true; T.at = n.headPoint(new THREE.Vector3()); if (T.blade) { const c = neck(n, _n); soundAt('knifeHit', c, 0.8, 9); if (gore?.on) { gore.burst({ x: c.x + fx * 0.06, y: c.y, z: c.z + fz * 0.06 }, { x: fx, z: fz }, 16, area().floorAt(c.x, n.obj.position.y + 0.3, c.z)); n.poolOwed = true; } cut(n, T.blade, c); } else soundAt('neck', T.at, 0.8, 7); }
      if (T.t >= (kill ? TAKE.kill : T.for)) finish();
    },
  };
  const neck = (n, out) => n.headPoint(out).setY(out.y - 0.135 * n.scale);
  api.neck = neck;
  return api;
}

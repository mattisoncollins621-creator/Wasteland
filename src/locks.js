// Locks, and picking them (phase 4, build 7, D-158; Matt's cards, Dec 30: "Fair", "Yes, they find it unlocked", Amos's padlock "Hard"). You bend down to the lock with a pick in your
// right hand and a thin bent bar in your left. You move the pick round the keyhole, and turn the lock: in the right place it goes all the way over; anywhere else it stops, the
// sooner the further off you are, and a pick that is forced shakes, and then breaks. The game goes on round you, and whoever sees you at it has something to say (src/caught.js).
// A door is locked by the hours of whoever lives behind it; a chest always. What you have picked stays open until its owner comes to it, finds it open, and locks it again.
import * as THREE from 'three';
import { clock, DAY_MINUTES } from './clock.js';
import { PICK_SIZE, PLUG, PADLOCK, TURNER, makePick, makePlug, makePadlock, makeTurner } from './models/locks.js';
import { kindOfKey } from './items.js';
import WORDS from './data/locks.json';
import { PERK } from './perks.js';

/**
 * Every lock there is. place: whose door it is, or where the chest stands; owner: who has it, and who: whoever else can come to it; hard: 0 easy, 1 medium, 2 hard; key: what opens
 * it with no picking; hours: locked from, to; home: locked while nobody is up and about in there; padlock: a padlock, that comes off. (A door that is not here has no lock:
 * Lottie's stays open all night, because the free bed is upstairs.)
 */
export const LOCKS = {
  'door:store': { place: 'store', owner: 'amos', who: ['amos', 'junie'], hard: 1, key: 'key_store', hours: [18, 7] },
  'door:house-0': { place: 'house-0', owner: 'odessa', who: ['odessa', 'eli'], hard: 0, key: 'key_seabreeze', home: true },
  'chest:amos': { place: 'store', owner: 'amos', who: ['amos', 'junie'], hard: 2, padlock: true },
  'chest:lottie': { place: 'pub', owner: 'lottie', who: ['lottie'], hard: 1 },
  'chest:odessa': { place: 'house-0', owner: 'odessa', who: ['odessa', 'eli'], hard: 0 },
};
/**
 * half, sure  how far to either side of the right place the lock still goes over, in degrees, by how hard it is: as a beginner, and what a Lockpick of 100 adds
 * slack       how much further off the pick can be and the lock still give a little
 * arc         the way round the pick can go, in degrees from straight up, as a clock goes (to the right of the lock and under it, so that your hands are never in front of it); tilt: how far over from straight out of the lock it is held
 * turn, back  how fast the lock turns, and springs back, in whole turns of it a second; most: how far round it goes, in degrees
 * holds       seconds a pick stands being forced; tough: what a Lockpick of 100 adds to that; worn: how much of a strain stays in it; eases: how fast the rest of it goes
 * mouse, key, stick  degrees for each pixel, and each second
 * secs        down to it, a pick breaking and the next one brought, the lock giving, and away again; shut: turning it back, to lock it again
 * loud        metres it is heard: the pick at work, a pick breaking, the lock going over, a locked door tried
 * near        how close to a door the owner has to have been, in game minutes up and about, before they find it open; late: and minutes after they have come in, or got up
 */
export const PICK = {
  half: [7.5, 4.2, 2.2], sure: [10, 7, 4.5], slack: [34, 21, 12.5], arc: [92, 198], tilt: 60, turn: 2, back: 4, most: 52, holds: [0.9, 0.55, 0.44], tough: 0.9, worn: 0.4, eases: 1.6,
  mouse: 0.1, key: 62, stick: 80, secs: { in: 0.6, snap: 0.95, open: 0.6, out: 0.35, shut: 1.1 }, loud: { work: 1.6, snap: 4.5, open: 3, tried: 5 }, near: 40, late: 3,
  door: { stand: 0.55, low: 0.55, lean: 0.05, fov: 34 }, chest: { stand: 0.46, low: 0.8, lean: 0.2, fov: 34 }, lift: 0.62,
};
const RAD = Math.PI / 180, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

/**
 * player; area(); memory: the saved memories; director (src/routines.js); free(): whether your hands are; sound(kind, vol); noise(at, metres); say(text, ms); rumble(kind); self(text): you, to yourself;
 * spare(take): whether there is a padlock to put back (and take it up); shutAgain(J): it is locked again
 * seen(n, J): somebody sees you at the lock J; opened(J): it is open; found(id, L, who, rec): its owner has found it so; drop(at, vel): the padlock comes off, and falls
 */
export function makeLocks({ player, area, memory, director, free = () => true, sound = () => {}, noise: noise_ = () => {}, say = () => {}, rumble = () => {}, self = () => {}, seen = () => {}, opened = () => {}, found = () => {}, drop = () => {}, shutAgain = () => {}, spare = () => false, random = Math.random, scene }) {
  const S = () => (memory().locks ??= { open: {}, held: {}, bought: false }), dead = (k) => director.dead.has(k), alive = (L) => L.who.filter((k) => !dead(k));
  let J = null, spots = new Map(), checked = 0, shapes = null; const _m = new THREE.Matrix4();
  const skill = () => clamp(player.sheet.skills.lockpick, 0, 100), knows = (k) => player.sheet.perk(k), noise = (at, far) => noise_(at, far * (knows('disturb') ? PERK.disturb : 1));      // (what you have picked up about locks: src/perks.js)

  // ---- When a lock is locked ----
  /** Where the day has `k` at a minute since the game began: { in, bed }. */
  const at = (k, total, place) => { const p = director.byId[k], s = p.steps[p.stepAt(((total % DAY_MINUTES) + DAY_MINUTES) % DAY_MINUTES)]; return { in: s.place === place, bed: /^bed/.test(s.spot || '') }; };
  const shutBy = (L, total) => {
    if (!L.hours && !L.home) return true; const A = alive(L); if (!A.length) return true;                    // (nobody left to open it in the morning)
    if (L.hours) { const h = (total % DAY_MINUTES) / 60, [a, b] = L.hours; return a > b ? h >= a || h < b : h >= a && h < b; }
    return !A.some((k) => { const w = at(k, total, L.place); return w.in && !w.bed; });
  };
  /**
   * When whoever has the lock `id`, open since `from`, will find it so: { t, who }, or null if there is nobody left. A door is found by somebody coming home, getting up, going out by
   * it, or being about in there for a while; a chest by whoever it belongs to, as they go to bed beside it or get up.
   */
  function finding(id, from) {
    const L = LOCKS[id], A = alive(L), chest = id.startsWith('chest:'), list = chest ? A.slice(0, 1) : A; if (!list.length) return null; from = Math.ceil(from);
    const was = new Map(list.map((k) => [k, at(k, from, L.place)])), up = new Map();
    for (let t = from + 1; t < from + DAY_MINUTES * 2; t++) for (const k of list) {
      const a = was.get(k), b = at(k, t, L.place); was.set(k, b);
      if (chest) { if ((a.in && a.bed) !== (b.in && b.bed)) return { t: t + PICK.late, who: k }; continue; }
      if (!a.in && b.in) return { t: t + PICK.late, who: k }; if (a.in && a.bed && b.in && !b.bed) return { t: t + PICK.late, who: k }; if (a.in && !b.in) return { t, who: k };
      if (b.in && !b.bed) { const n = (up.get(k) || 0) + 1; up.set(k, n); if (n >= PICK.near) return { t, who: k }; } else up.set(k, 0);
    }
    return null;
  }
  const count = () => { let n = 0; for (const [k, c] of player.sheet.pack) if (kindOfKey(k) === 'lockpick') n += c; return n; };
  /** One of your picks is gone. (One that was stolen goes last: it is the good one that is in your hand.) */
  const spend = () => { const k = [...player.sheet.pack.keys()].filter((x) => kindOfKey(x) === 'lockpick').sort((a, b) => a.length - b.length)[0]; if (k) player.sheet.remove(k, 1); };

  const api = {
    LOCKS, PICK, WORDS, get on() { return J; }, state: () => S(), count, finding,
    /** The lock's name here: a door's, or a chest's. */
    door: (d) => (d && area()?.id === 'town' && LOCKS[`door:${d.to}`] ? `door:${d.to}` : null), chest: (c) => (c && LOCKS[`chest:${c.id}`] ? `chest:${c.id}` : null),
    /** Whether it is locked now. */
    locked(id, total = clock.total) { const L = LOCKS[id]; return !!L && !api.kept(id) && !S().open[id] && shutBy(L, total); },
    /** Whether you have what opens it with no picking. */
    keyed(id) { const k = LOCKS[id]?.key; return !!k && [...player.sheet.pack.keys()].some((x) => kindOfKey(x) === k); },
    /**
     * A quest keeps a door unlocked, whatever the hour, until it lets it go again (for act one: Amos keeps the store open for you, and sits in it with a candle on the night of the
     * dark). `why` is the quest's own name for it: two can hold one door, and each lets go of its own. Saved with the game.
     */
    keep(id, why) { if (!LOCKS[id]) return false; const H = S().held; if (!H[id]?.includes(why)) (H[id] ??= []).push(why); return true; },
    letGo(id, why = null) { const H = S().held; if (!H[id]) return; H[id] = why ? H[id].filter((w) => w !== why) : []; if (!H[id].length) delete H[id]; },
    kept: (id) => !!S().held[id]?.length,
    /** What the play screen says at it: `door`: what it says when it is not locked. */
    prompt(id) { const L = LOCKS[id], W = L.padlock ? WORDS.padlock : id.startsWith('door:') ? WORDS.door : WORDS.chest; return W.key && api.keyed(id) ? W.key : count() ? W.pick : W.none; },
    /** And while you are at it: how hard it is and how many are left, and what does what. */
    hint() { return J && J.phase !== 'out' && !J.shut ? [`${WORDS.hard[J.L.hard]} · ${WORDS.left.replace('{n}', J.left)}`, [['Mouse', WORDS.move], ['Click', WORDS.turn], ['E', WORDS.stop]]] : null; },

    // ---- At the lock ----
    /** Down to the lock `id`, where `lock` { at, out } is. c: the chest it is on. */
    begin(id, lock, c = null, shut = false) {
      const L = LOCKS[id]; if (!L || J || !lock || !free() || (!count() && !(shut && L.padlock))) return false; const kind = id.startsWith('door:') ? 'door' : 'chest', F = PICK[kind], N = V(...lock.out), C = V(...lock.at), [lo, hi] = PICK.arc;
      if (!spots.has(id)) spots.set(id, lo + 7 + Math.random() * (hi - lo - 14));
      J = { id, L, c, kind, lock, N, C, phase: 'in', t: 0, w: 0, a: (lo + hi) / 2, u: 0, turning: false, strain: 0, worn: 0, spot: spots.get(id), left: count(), fresh: 1, saw: new Set(), look: 0.3, tick: 0, crime: null, warned: null, from: [player.pos.x, player.pos.z],
        to: V(C.x + N.x * F.stand, 0, C.z + N.z * F.stand), shake: 0, lift: 0, health: player.sheet.health, tip: Math.floor(Math.random() * 4) };
      if (shut) { J.shut = true; J.u = 1; } if (shut || (L.hard === 0 && knows('comein'))) J.a = J.spot;
      if (L.padlock && c?.padlock) { J.pad = c.padlock; J.C = V(...lock.at); } player.atLock = J; build(); return true;
    },
    /** Whether this one can be locked again with a pick of yours: you opened it, and know how (Leave It the Way You Found It). A padlock only shuts. */
    canShut(id) { return !!LOCKS[id] && knows('found') && !!S().open[id] && (LOCKS[id].padlock ? !!spare(false) : count() > 0); },
    /** From the inside of a door it is only the latch. */
    latch(id) { if (!LOCKS[id] || !knows('found') || !S().open[id]) return false; delete S().open[id]; spots.delete(id); sound('lockOpen', 0.7); noise(player.pos.toArray(), PICK.loud.work); shutAgain({ id }); return true; },
    /** Down to it again, to turn it back. */
    shutIt(id, lock, c = null) { if (!api.canShut(id) || J || !lock || !free()) return false; const pad = LOCKS[id].padlock; if (pad) spare(true); const ok = api.begin(id, lock, c, true); return ok; },
    /** The lock is to be turned, or let go of. */
    turn(on) { if (J?.shut) return; if (J) J.turning = !!on && J.phase === 'pick'; if (J && on && J.phase === 'in') J.wants = true; if (J && !on) J.wants = false; },
    /** The pick is moved round: `d` degrees. (Not while the lock is being turned: it is held where it is.) */
    move(d) { if (J?.phase === 'pick' && J.u < 0.04) { const was = J.a; J.a = clamp(J.a + d, ...PICK.arc); J.tick += Math.abs(J.a - was); if (J.tick > 9) { J.tick = 0; sound('pickTurn', player.crouched ? 0.5 : 0.7); } listen(was); } },
    /** The mouse, in pixels, or a stick: your hand goes the way it is pushed, round under the lock from its right side to the foot of it. */
    push(dx, dy, k) { if (!J) return; const s = Math.sin(J.a * RAD), c = Math.cos(J.a * RAD); api.move((dx * Math.min(-0.55, c) + dy * Math.max(0.4, s)) * k); },
    /** Up and away from it. */
    stop() { if (J && J.phase !== 'out') { J.phase = 'out'; J.t = 0; J.turning = false; } },
    /** At once (a door, a fall, somebody's hands on you). */
    clear() { if (J?.pad) { J.pad.mesh.visible = !S().open[J.id]; } J = null; player.atLock = null; hide(); },
    /** How far to either side of the right place still does, for a lock this hard. */
    half(h) { const n = PICK.half[h] + PICK.sure[h] * skill() / 100; return knows('room') ? n * PERK.room[0] + PERK.room[1] : n; },
    /** How far the lock will go with the pick where it is. */
    limit() { const h = J.L.hard, half = api.half(h), off = Math.abs(J.a - J.spot); return off <= half ? 1 : Math.max(0.03, (1 - (off - half) / PICK.slack[h]) * 0.9); },
    /** A locked door tried by the handle, with nothing to open it. */
    tried(d) { sound('doorLocked'); noise(d.lock?.at || [d.pos.x, d.pos.y + 1, d.pos.z], PICK.loud.tried); },
    /** Open with nobody the wiser (tests, and a quest that wants it so), or locked again. */
    setOpen(id, on = true) { if (on) { const f = finding(id, clock.total); S().open[id] = { t: Math.round(clock.total), at: f ? Math.round(f.t) : null, who: f?.who || null }; } else delete S().open[id]; api.show(); },

    tick(dt, stick = null) {
      if (Math.floor(clock.total) !== checked) { checked = Math.floor(clock.total); api.round(); } if (!J) return; const T = J, F = PICK[T.kind], P = player.pos, Q = PICK.secs; T.t += dt;
      if (player.gone || player.down || player.takedown || player.swimming || player.armed || player.fistsUp || player.held || player.wields || player.sheet.health < T.health - 0.5) { api.clear(); return; } T.health = player.sheet.health; T.left = count(); if (!T.left && !T.shut && (T.phase === 'pick' || T.phase === 'in')) api.stop();      // (hurt, or with something else in your hands: you are off it)
      // (Down to it, and your eyes on it.)
      if (T.phase !== 'out') { const g = smooth(0, Q.in, T.phase === 'in' ? T.t : 9); if (g < 1 || T.phase === 'in') { P.x = T.from[0] + (T.to.x - T.from[0]) * g; P.z = T.from[1] + (T.to.z - T.from[1]) * g; player.body.setTranslation(P, true); }
        const e = player.camera.position, dx = e.x - T.C.x, dz = e.z - T.C.z, yaw = Math.atan2(dx, dz), pitch = Math.atan2(T.C.y + (T.pad ? 0.012 : 0) - e.y, Math.hypot(dx, dz)), q = Math.min(1, dt * 8); player.yaw += Math.atan2(Math.sin(yaw - player.yaw), Math.cos(yaw - player.yaw)) * q; player.pitch += (pitch - player.pitch) * q; }
      T.w += ((T.phase === 'out' ? 0 : 1) - T.w) * Math.min(1, dt * (T.phase === 'out' ? 9 : 7)); T.lift += ((T.pad && !T.off && T.phase !== 'out' ? 1 : 0) - T.lift) * Math.min(1, dt * 6);
      if (T.phase === 'in') { if (T.t > Q.in) { if (T.shut) { T.phase = 'shut'; T.t = 0; T.u = 1; T.a = T.spot; return; } T.phase = 'pick'; T.t = 0; T.turning = !!T.wants; if (T.L.hard === 0 && knows('comein')) { T.a = T.spot; T.turning = T.easy = true; } } }      // (an easy one gives as soon as you are at it: Come Right In!)
      else if (T.phase === 'shut') { const k = clamp(T.t / Q.shut, 0, 1), was = T.u; T.u = 1 - smooth(0.15, 0.85, k); if (was > 0.5 && T.u <= 0.5) { sound(T.pad ? 'padlockOpen' : 'lockOpen', 0.8); rumble('knock'); noise(T.lock.at, PICK.loud.work); } if (k >= 1) { delete S().open[T.id]; api.show(); spots.delete(T.id); shutAgain(T); api.stop(); } }
      else if (T.phase === 'pick') {
        if (stick && (stick.x || stick.z)) api.push(stick.x, stick.z, PICK.stick * dt);
        const most = api.limit(), h = T.L.hard;
        if (T.turning) {
          const was = T.u; T.u = Math.min(most, T.u + PICK.turn * dt); if (was === 0) sound('pickTurn', 0.55);
          if (T.u >= 1) { give(); return; }
          if (T.u >= most - 1e-6) {
            if (!T.shake) rumble('blocked'); T.shake = 1; T.strain += dt / (PICK.holds[h] * (1 + PICK.tough * skill() / 100)); T.worn = Math.max(T.worn, T.strain * PICK.worn); T.rattle = (T.rattle || 0) - dt; if (T.rattle <= 0) { T.rattle = 0.11; sound('pickTurn', 0.35 + 0.4 * T.strain); rumble('knock'); noise(T.lock.at, PICK.loud.work); }
            if (T.strain >= 1) { if (knows('handle') && random() < PERK.handle) { T.turning = false; T.easy = false; T.strain = T.worn = 0; T.shake = 0; T.held = (T.held || 0) + 1; sound('pickTurn', 1); rumble('knock'); } else snap(); return; }
          }
        } else { T.u = Math.max(0, T.u - PICK.back * dt); T.strain = Math.max(T.worn, T.strain - PICK.eases * dt); }
        if (!T.turning || T.u < most - 1e-6) T.shake = 0;
      } else if (T.phase === 'snap') { T.u = Math.max(0, T.u - PICK.back * dt); if (T.piece) { T.piece.v.y -= 9.8 * dt; T.piece.p.addScaledVector(T.piece.v, dt); T.piece.r += dt * 14; } if (T.t > Q.snap) { T.piece = null; if (!T.left) { api.stop(); return; } T.phase = 'pick'; T.t = 0; T.fresh = 1; } }
      else if (T.phase === 'open') { if (T.pad && !T.off && T.t > 0.34) { T.off = true; const w = T.shown.pad.position; drop(w, T.N, T.id); } if (T.t > Q.open) api.stop(); }
      else if (T.phase === 'out' && T.t > Q.out) { api.clear(); return; }
      // (Whoever can see you now, a few times a second.)
      if (T.phase !== 'out' && (T.look -= dt) <= 0) { T.look = 0.25; for (const n of area().witnesses()) { if (n.gunman || !n.sheet?.alive) continue; const first = !T.saw.has(n); T.saw.add(n); seen(n, T, first); if (J !== T || T.phase === 'out') break; } }
    },

    /** Once a game minute: whatever has been found open is locked again. (Not a chest that stands open in front of you.) */
    round() {
      for (const [id, o] of Object.entries(S().open)) {
        const L = LOCKS[id]; if (!L) { delete S().open[id]; continue; } if (o.at == null || clock.total < o.at) { if (o.at == null && alive(L).length) { const f = finding(id, clock.total); if (f) { o.at = Math.round(f.t); o.who = f.who; } } continue; }
        if (dead(o.who) || director.out?.has(o.who)) { const f = finding(id, clock.total); o.at = f ? Math.round(f.t) : null; o.who = f?.who || null; continue; }
        const c = id.startsWith('chest:') && area()?.chests?.find((x) => api.chest(x) === id); if (c && c.u > 0.02) continue;
        delete S().open[id]; found(id, L, o.who, o);
      }
      for (const c of area()?.chests || []) if (c.padlock && !(J?.pad === c.padlock)) c.padlock.mesh.visible = !S().open[api.chest(c)];
    },
    /** The padlocks here as they are. */
    show() { for (const c of area()?.chests || []) if (c.padlock) c.padlock.mesh.visible = !S().open[api.chest(c)]; },
    /** A new place. */
    enter() { api.clear(); api.round(); api.show(); },

    // ---- Where your hands are, and what is in them (src/body.js) ----
    /**
     * C: the middle of the round piece that turns; N: out of the lock; U: up it; R: to your right across it; keep: where your right hand holds the pick, and A the way from the lock to there;
     * bar: where your left hand holds the bent bar, and B the way from the keyhole to there; w: how far you are down to it; away: how far the right hand is off getting another pick.
     */
    hold() {
      const T = J, N0 = T.N.clone(), U0 = V(0, 1, 0), R = V().crossVectors(N0.clone().negate(), U0).normalize(), tilt = T.pad ? T.lift * PICK.lift : 0; let N = N0, U = U0, C = T.C.clone();
      if (T.pad) { N = N0.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(U0, Math.sin(tilt)); U = U0.clone().multiplyScalar(Math.cos(tilt)).addScaledVector(N0, -Math.sin(tilt)); C = V(...T.pad.hang).addScaledVector(U, PADLOCK.plug[1]).addScaledVector(N, PADLOCK.plug[2]); }
      const dir = (deg) => U.clone().multiplyScalar(Math.cos(deg * RAD)).addScaledVector(R, Math.sin(deg * RAD)), tw = T.u * PICK.most, jig = T.shake ? (0.5 + 1.6 * T.strain) * Math.sin(T.t * 95) : 0, ph = (PICK.tilt + (T.shake ? 0.6 * Math.sin(T.t * 121) : 0)) * RAD, A = dir(T.a + jig).multiplyScalar(Math.sin(ph)).addScaledVector(N, Math.cos(ph)).normalize();
      const eye = C.clone().addScaledVector(dir(tw), PLUG.eye).addScaledVector(N, 0.002), away = T.phase === 'snap' ? smooth(0.12, 0.42, T.t) * (1 - smooth(PICK.secs.snap - 0.3, PICK.secs.snap, T.t)) : T.phase === 'open' ? smooth(0.05, 0.4, T.t) * 0.55 : 0, B = dir(226 + tw), Bo = B.clone().multiplyScalar(Math.cos(TURNER.out)).addScaledVector(N, Math.sin(TURNER.out)), slip = T.phase === 'snap' ? smooth(0, 0.08, T.t) : 0;
      return { C, N, U, R, A, B, Bo, eye, tw, away, slip, w: T.w, keep: eye.clone().addScaledVector(A, PICK_SIZE.long - 0.022 + 0.018 * slip), bar: C.clone().addScaledVector(dir(tw), -0.0055).addScaledVector(Bo, TURNER.long - 0.007).addScaledVector(N, TURNER.knee) };
    },
    get shapes() { return shapes; },
  };

  /** A faint tick, close to the right place: the nearer you come the more of them (Please Listen Carefully). */
  function listen(was) { if (!knows('listen') || !J) return; const [near, each] = PERK.listen, off = (a) => Math.abs(a - J.spot), lim = api.half(J.L.hard) + near; if (off(J.a) > lim) { J.near = 0; return; } J.near = (off(was) > lim ? each : J.near || 0) + Math.abs(J.a - was); if (J.near >= each) { J.near = 0; J.ticks = (J.ticks || 0) + 1; sound('pickNear', off(J.a) <= api.half(J.L.hard) ? 1 : 0.6); } }
  /** The pieces that are only there while you are at a lock: the round piece that turns, the padlock with its loop free to open, the two tools, and the end of a broken pick. */
  function build() {
    if (!shapes) { const plug = makePlug(), pad = makePadlock({ bare: true }), turner = makeTurner(), picks = [0, 1, 2, 3].map((i) => makePick(i)); const all = new THREE.Group(); all.name = 'at a lock'; all.add(plug, pad, turner, ...picks); all.traverse((o) => { o.frustumCulled = false; }); shapes = { all, plug, pad, turner, picks }; }
    J.shown = shapes; scene.add(shapes.all); shapes.all.visible = true; shapes.pad.visible = !!J.pad; if (J.pad) { J.pad.mesh.visible = false; shapes.pad.userData.set(J.shut ? 1 : 0); shapes.pad.position.set(...J.pad.hang); } for (const p of shapes.picks) p.visible = false;
  }
  function hide() { if (shapes) { shapes.all.visible = false; shapes.all.removeFromParent(); } }
  /** The pick breaks: its thin end drops out of the lock, and what is left of it is in your hand. */
  function snap() {
    const H = api.hold(); J.phase = 'snap'; J.t = 0; J.turning = false; J.shake = 0; J.strain = J.worn = 0; J.piece = { p: H.eye.clone().addScaledVector(H.A, 0.012), v: H.N.clone().multiplyScalar(0.35).addScaledVector(H.R, 0.12 - Math.random() * 0.24).add(V(0, 0.5, 0)), r: 0 }; J.broke = (J.broke || 0) + 1; J.was = J.tip; J.tip = (J.tip + 1) % 4;
    spend(); J.left = count(); sound('pickSnap'); rumble('counter'); noise(J.lock.at, PICK.loud.snap); player.sheet.use('lockpick', 'broke'); say(J.left ? WORDS.broke : WORDS.last, 2200); if (J.broke === 1) self(WORDS.aside);      // (said once at a lock, however many go)
  }
  /** It gives. */
  function give() {
    J.u = 1; J.phase = 'open'; J.t = 0; J.turning = false; J.shake = 0; spots.delete(J.id); sound(J.pad ? 'padlockOpen' : 'lockOpen'); rumble('hit'); noise(J.lock.at, PICK.loud.open); player.sheet.use('lockpick', ['easy', 'medium', 'hard'][J.L.hard]);
    const f = finding(J.id, clock.total); S().open[J.id] = { t: Math.round(clock.total), at: f ? Math.round(f.t) : null, who: f?.who || null }; opened(J, S().open[J.id]);
  }
  /** Every frame the hands are at it, once they are where they really are: `l`, `r`: how far each fell short of where it was wanted. */
  api.place = (H, l, r) => {
    const T = J, G = shapes, set = (o, x, y, z, p) => { o.matrixAutoUpdate = false; o.matrix.copy(_m.makeBasis(x, y, z).setPosition(p)); o.matrixWorldNeedsUpdate = true; }; if (!T || !G) return;
    const c = Math.cos(H.tw * RAD), s = Math.sin(H.tw * RAD), up = H.U.clone().multiplyScalar(c).addScaledVector(H.R, s), right = H.R.clone().multiplyScalar(c).addScaledVector(H.U, -s); set(G.plug, right, up, H.N, H.C.clone().addScaledVector(H.N, 0.0004));
    if (T.pad) { G.pad.visible = !T.off; set(G.pad, H.R, H.U, H.N, V(...T.pad.hang)); G.pad.position.set(...T.pad.hang); G.pad.userData.set(T.phase === 'open' ? smooth(0, 0.16, T.t) : T.shut ? (T.phase === 'shut' ? 1 - smooth(0.35, 0.6, T.t / PICK.secs.shut) : T.phase === 'in' ? 1 : 0) : 0); G.plug.visible = !T.off; } else G.plug.visible = true;
    // (The bent bar goes with the lock as it turns, and comes away with your left hand.)
    const off = T.phase === 'open' ? smooth(0.12, 0.4, T.t) : 0, gone = 1 - T.w; G.turner.visible = T.w > 0.25; const bx = V().crossVectors(H.B, H.N).normalize(); set(G.turner, bx, H.B, H.N, H.bar.clone().addScaledVector(H.Bo, 0.007 - TURNER.long).addScaledVector(H.N, -TURNER.knee + 0.05 * off).addScaledVector(l, Math.min(1, gone * 6 + off)));
    // (The pick is in your fingers: where they really are.)
    const y = H.A.clone().negate(), z = V().crossVectors(H.R, y).normalize(), x = V().crossVectors(y, z).normalize(), held = T.phase === 'snap' && T.t < 0.42 ? T.was : T.tip, half = T.phase === 'snap' && T.t < 0.42;
    G.picks.forEach((p, i) => { p.visible = i === held && T.w > 0.25; if (!p.visible) return; p.userData.end.visible = !half; const o = H.eye.clone().addScaledVector(H.A, PICK_SIZE.long - 0.012 + 0.018 * H.slip); o.addScaledVector(r, Math.min(1, gone * 6 + H.away * 8)); set(p, x, y, z, o); });
    if (T.piece) { const b = (G.piece ??= (() => { const m = makePick(0).userData.end, g = new THREE.Group(); m.position.y = -PICK_SIZE.snap - 0.012; g.add(m); g.traverse((o) => { o.frustumCulled = false; }); G.all.add(g); return g; })()); b.visible = true; b.matrixAutoUpdate = true; b.position.copy(T.piece.p); b.rotation.set(T.piece.r, 0.4, 0.8); } else if (G.piece) G.piece.visible = false;
  };
  return api;
}

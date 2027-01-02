// People who think that somebody is there (phase 4, build 5, D-151; Matt, Dec 27: "I want the stealth system to be really fun"). It is one ladder for
// everybody: they wonder, they come and look, they search, they are sure. Each step up wants something new to go on, so nobody goes from the bottom to the top at
// once, and at each step there is a way out: keep still, get away from the place, or give them something else to look at. What one of them knows stays with
// them until they tell somebody. Seeing and hearing are src/senses.js, the light on you src/dark.js, your noise src/hush.js, the lamps src/snuff.js; whoever
// wants you for something you have done is src/watch.js, and this leaves them alone. The words are part 12 of the plan document's "Phase 4 words", word for word.
import * as THREE from 'three';
import { clock } from './clock.js';
import { hears } from './senses.js';
import { keyOf } from './witness.js';
import W from './data/stealth.json';
import CONDITION from './data/condition.json';
import { PERK } from './perks.js';

/** Somebody filthy is smelled before they are seen (D-160): metres, how long it takes somebody right beside you to notice, and seconds until the same one does again. */
export const SMELL = { from: 3.4, secs: 1.5, again: 40 };

/**
 * night    hours in which somebody about in the dark is something to look into; on the watch or not
 * wonder   seconds they stop and listen [least, most]; more: seconds into it before something new counts as something new
 * walk     how fast the watch and anybody else come over (m/s); near: metres from the place that is there; look: seconds they look about once there; give: seconds a way there may take
 * search   how many places they look into [the watch, anybody else], metres round about [least, most], and seconds at each
 * glimpse  how aware of you, short of sure, is having half seen you; who: metres at which they can tell who it is in the dark; hold: seconds they stand and look at you once they have found you
 * say      metres you hear what they say from; far: metres off that somebody who is not on the watch comes over at all; most: how many of those come at once
 * half     seconds a sleeper lies half awake after a noise: another in that time gets them up; sleep: how much less far a noise carries to somebody asleep, and steps
 * whistle  metres one is heard, seconds between them; after: seconds the lamp's own lines keep the crash's away
 * pair     metres the second of them keeps to the first, seconds between looking into the place again, and between words; late: the hour until which Gus stays out
 */
export const STEALTH = {
  night: [20.9, 5.4], wonder: [2.4, 3.6], more: 0.9, walk: [1.75, 1.2], near: 1.5, look: 3.4, give: 26, search: [3, 2], round: [2.5, 10], each: 2.7,
  glimpse: 0.5, who: 7, hold: 3.4, say: 17, far: 19, most: 2, half: 20, sleep: [0.65, 0.35], whistle: [24, 1.3], after: 0.5, light: 0.22,
  pair: { keep: 1.7, spot: [150, 240], talk: [34, 60], late: 5.4 }, lampSeen: 24, relit: [40, 70], thud: 10,
};
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), rand = (a, b) => a + Math.random() * (b - a), P3 = (p) => ({ x: p.x, y: p.y, z: p.z });
/** What is only something to turn a head by day, and what is always worth coming over for at night. */
const LOUD = new Set(['whistle', 'crash', 'thud', 'lamp', 'broken', 'bump', 'yell']);

/**
 * player; area(); director; watch: src/watch.js; crimes, witness; law: src/owners.js; snuff, hush, dark; barks: { resting(text), heard(line) };
 * say(n, text, { late, alive }): a line said out loud near you when it is their turn (src/barks.js: nobody talks over anybody), or not at all if that comes `late` seconds too late; soundAt; playSound; ready(): whether somebody may speak just now; household(id, other): whether two of the named live together and both are alive;
 */
export function makeStealth({ player, area, director, watch, crimes, witness, law, snuff, hush, dark, barks, say, carries = () => false, soundAt, playSound, ready = () => true, household = () => true }) {
  const S = () => crimes.state, wary = new Map(); let place = null, heardAt = -1e9, whistled = -1e9, lampAt = -1e9, thinks = 0, edgeT = 0, pair = null, relight = null, snores = 2, drifter = null, queue = [], now = 0;
  const id = (n) => n.person?.id || null, isWatch = (n) => !!n.person?.watch, dark_ = () => { const h = clock.hour; return h >= STEALTH.night[0] || h < STEALTH.night[1]; };
  const nightNo = () => (clock.hour < 12 ? clock.day - 1 : clock.day);
  /** Whether you are somewhere of theirs that you have no business in. */
  const mine = (n) => { const z = law.roomAt(area()); return !!z && !!n.person && z.owners.includes(n.person.id); };
  const heldBack = (n) => isWatch(n) && watch.occupied(n);
  /** They give up on you sooner, for somebody who knows how to be forgotten (src/perks.js): how long they stand and look, and how many places into. */
  const short = () => (player.sheet?.perk('outofsight') ? PERK.outofsight : null);
  const free = (n) => n.agent && n.senses && !n.gone && !n.kindName && !n.gunman && !n.sister && !n.hostile && !n.burning && !n.swim && !n.limpNow && n.canBeSent() && !n.script && !heldBack(n) && !(n.calm > 0);

  // ---- What they say ----
  const speak = (n, text, o = {}) => { if (!text || !n || n.gone || flat(n.obj.position, player.pos) > STEALTH.say || !ready()) return false; barks.heard({ text }); say(n, text, { late: 5, ...o }); api.said.push([id(n) || 'f' + n.index, text]); if (api.said.length > 80) api.said.shift(); return true; };
  /** One of these that has not been heard for three days, or the plainest, which is the first. */
  const one = (list) => { const up = list.filter((t) => !barks.resting(t)); return up.length ? up[Math.floor(Math.random() * up.length)] : list[0]; };
  /** The watch's own line for it, or the plain one while that rests. */
  const own = (T, n) => { const t = T[id(n)]; return t && !barks.resting(t) ? t : T.any; };

  // ---- The ladder ----
  const hold = (n) => { if (n.person) director.hold(n.person.id); };
  /** Back to what they were at. */
  function leave(n) { const w = wary.get(n); wary.delete(n); if (relight?.n === n) relight = null; if (n.gone) return; n.lampUp = false; n.chaseEnd?.(); n.handsOn?.(null); if (heldBack(n) || !n.canBeSent()) { if (n.person && !heldBack(n)) director.release(n.person.id); return; } if (n.person) director.release(n.person.id); else if (w?.stage > 0) n.next(area()); }
  /** Stop where they are, and turn to it. */
  function turnTo(n, at) { const p = n.obj.position, yaw = Math.atan2(at.x - p.x, at.z - p.z); if (n.state === 'walk' || n.state === 'stroll' || !n.spot?.temp || n.spot.type !== 'stand') { if (n.spot && (n.spot.type === 'sit' || n.spot.type === 'work') && n.state === 'act') { n.crashAt = { x: at.x, y: at.y ?? p.y, z: at.z, t: 3 }; return; } n.sendTo(n.constructor.point(P3(p), 'stand', yaw), { anim: 'Idle_Loop' }); } else n.spot.yaw = yaw; n.crashAt = { x: at.x, y: at.y ?? p.y + 1, z: at.z, t: 3 }; }
  /** Over there, on their feet. */
  function go(n, w, to) { const q = area().onNav(to.x, to.y ?? n.obj.position.y, to.z); w.to = q; w.goT = 0; w.there = null; const p = n.obj.position; n.lampUp = false; if (isWatch(n)) n.chase(q, STEALTH.walk[0]); else n.sendTo(n.constructor.point(q, 'stand', Math.atan2(q.x - p.x, q.z - p.z)), { anim: 'Idle_Loop' }); }
  /** Places to look into round about: first what somebody could be hiding in, then anywhere. */
  function places(at, n) {
    const o = n.obj.position, H = hush.hides().filter((h) => flat(h, at) < STEALTH.round[1]).sort((a, b) => flat(a, at) - flat(b, at)).slice(0, 2).map((h) => { const d = flat(h, o) || 1, r = (h.rx || h.r || 1) + 0.7; return { x: h.x + (o.x - h.x) / d * r, y: at.y, z: h.z + (o.z - h.z) / d * r, in: h }; });
    const want = Math.max(1, STEALTH.search[isWatch(n) ? 0 : 1] - (short()?.fewer || 0)); while (H.length < want) { const a = Math.random() * 6.2832, r = rand(...STEALTH.round); H.push({ x: at.x + Math.sin(a) * r, y: at.y, z: at.z + Math.cos(a) * r }); } return H.slice(0, want);
  }
  /**
   * Something for `n` to go on: `kind` is what it was ('step', 'creak', 'crash', 'thud', 'whistle', 'glimpse', 'lamp', 'broken', 'bump', 'blow', 'woke', 'smell'), `at` where. Returns the step of the ladder they are on, or 0.
   */
  function clue(n, at, kind) {
    if (!api.on || !free(n) || player.down) return 0; const night = dark_(), room = mine(n), home = area().id !== 'town';
    // (By day a noise in the street is a noise in the street.)
    if (!night && !room && kind !== 'smell') { if (LOUD.has(kind) && kind !== 'bump' && !wary.has(n)) { n.crashAt = { x: at.x, y: at.y ?? 1, z: at.z, t: 3 }; if (!api.dayT || now - api.dayT > 6) { const t = kind === 'whistle' ? one(W.folk.whistle) : kind === 'thud' ? one(W.folk.thrown) : null; if (t && !isWatch(n) && speak(n, t)) api.dayT = now; } } return 0; }
    if (kind === 'step' && (n.seesHero > 0 || (home && !room))) return 0;            // (whom they can see is no mystery, and people walk about in a pub)
    // (Somebody walking along upright with a light, or home of an evening, is only somebody walking along.)
    if (kind === 'step' && !room && (carries() || (!isWatch(n) && !player.crouched && clock.hour > 12 && clock.hour < 22.5))) return 0;
    const w = wary.get(n); at = { x: at.x, y: at.y ?? n.obj.position.y, z: at.z };
    if (w) { w.at = at; w.last = now; if (kind === 'glimpse') w.half = true; if (w.stage === 1 && w.t > STEALTH.more) w.come = true; else if (w.stage === 2) { w.more = true; if (w.there == null && kind !== 'step') go(n, w, at); } else if (w.stage === 3) { w.left = [...places(at, n).slice(0, 1), ...w.left].slice(0, 4); } return w.stage; }
    const v = { n, stage: 1, t: 0, for: rand(...STEALTH.wonder), at, kind, half: kind === 'glimpse', come: kind === 'smell' || (LOUD.has(kind) && (isWatch(n) || room || kind !== 'bump')), more: false, said: null, last: now, night: nightNo(), home }; wary.set(n, v); hold(n); turnTo(n, at);
    v.said = kind === 'smell' ? (isWatch(n) ? own({ ...CONDITION.smell, any: one(CONDITION.smell.any) }, n) : one(CONDITION.smell.any)) : kind === 'lamp' ? (isWatch(n) ? own(W.watch.lampOut, n) : one(W.folk.lampOut)) : kind === 'broken' ? (isWatch(n) ? own(W.watch.broken, n) : one(W.folk.lampShot)) : isWatch(n) ? one(W.watch.hear) : kind === 'whistle' ? one(W.folk.whistle) : (kind === 'crash' || kind === 'thud') ? one(W.folk.thrown) : one(W.folk.hear);
    v.sayAt = rand(0.35, 0.9) + (wary.size - 1) * 0.5; return 1;
  }
  /** Somebody who is not on the watch only comes over if it is near, and no more than two of them at a time. */
  const comes = (n, w) => isWatch(n) || w.home || (flat(n.obj.position, w.at) < STEALTH.far && [...wary.values()].filter((x) => x !== w && x.stage >= 2 && !isWatch(x.n)).length < STEALTH.most);
  /** They have looked, and there is nobody. */
  function giveUp(n, w) { const t = isWatch(n) ? own(W.watch.giveUp, n) : one(W.folk.giveUp); if (w.stage >= 3 || Math.random() < 0.6) speak(n, t); if (w.stage >= 3) { S().crept = w.night; if (w.half && area().id === 'town') edge(w.at); } leave(n); }
  /** Somebody was seen, and got away: until morning the two on duty stay together. */
  function edge(at) { const s = S(); if (!s.edge || s.edge.night !== nightNo()) { s.edge = { night: nightNo(), at: [Math.round(at.x * 10) / 10, Math.round(at.z * 10) / 10] }; api.edges = (api.edges || 0) + 1; } else s.edge.at = [Math.round(at.x * 10) / 10, Math.round(at.z * 10) / 10]; s.crept = nightNo(); }
  const edgy = () => S().edge?.night === nightNo() && dark_();
  /** They have you in view. */
  function sure(n, w) {
    const d = flat(n.obj.position, player.pos), hid = player.crouched || player.cover < 1, dim = player.lit < 0.5;
    if (area().id !== 'town' && law.roomAt(area())) { w.stage = 4; w.t = 0; w.found = true; turnTo(n, player.pos); return; }      // (in a room of theirs, or somebody's: that is said by src/owners.js)
    if (dim && d > STEALTH.who) { if (!w.half) { w.half = true; if (!isWatch(n)) speak(n, one(W.folk.half)); } w.at = P3(player.pos); w.last = now; if (w.stage < 2) { w.stage = 2; w.t = 0; go(n, w, w.at); } else if ((w.re = (w.re || 0) - 0.25) <= 0) { w.re = 0.8; go(n, w, w.at); } return; }      // (somebody, and they can't tell who: over there)
    if (!hid) { if (isWatch(n) || w.stage === 1) return leave(n); }                                                          // (only you, walking about: the watch may have something to ask, src/watch.js)
    w.stage = 4; w.t = 0; w.found = true; api.found = { n, at: now }; n.chaseEnd?.(); turnTo(n, player.pos); speak(n, isWatch(n) ? own(W.watch.found, n) : one(W.folk.found)); if (isWatch(n)) watch.met(); else (S().creeping ??= {})[keyOf(n)] = Math.round(clock.total);
  }
  function step(n, w, dt) {
    w.t += dt; const o = n.obj.position; if (!n.sheet.alive || n.gone) { wary.delete(n); if (n.person && !heldBack(n)) director.release(n.person.id); return; }
    if (['fight', 'hit', 'flee', 'down', 'dead', 'burn', 'swim', 'yield'].includes(n.state) || heldBack(n) || n.limpNow) { wary.delete(n); n.lampUp = false; if (n.person && !heldBack(n)) director.release(n.person.id); return; }       // (back to their day from here: they go on with it when this is over)
    if (w.sayAt != null && w.t > w.sayAt) { w.sayAt = null; speak(n, w.said, { alive: () => !mine(n) || !(n.seesHero > 0) }); }
    // (Their own room, and you in it: that is said by src/owners.js the moment they set eyes on you, and nothing over it.)
    if (w.stage < 4 && !player.gone && n.seesHero > 0 && ((n.aware >= 1 && w.t > 0.3) || mine(n))) return sure(n, w);
    if (w.stage === 1) { if (w.t < w.for) return; if (!w.come || !comes(n, w)) { if (w.kind === 'glimpse' && isWatch(n)) w.come = true; else return leave(n); } w.stage = 2; w.t = 0; if (!isWatch(n)) speak(n, w.half ? one(W.folk.half) : one(W.folk.come)); go(n, w, w.at); return; }
    if (w.stage === 4) { if (w.t > STEALTH.hold && !(mine(n) && !player.gone && n.seesHero > 0)) leave(n); else if (n.spot?.temp) n.spot.yaw = Math.atan2(player.pos.x - o.x, player.pos.z - o.z); return; }
    // On the way there, and looking about.
    if (w.there == null) {
      w.goT += dt; const d = flat(o, w.to); if (d > STEALTH.near && w.goT < STEALTH.give) { if (isWatch(n) && (w.next = (w.next || 0) - dt) <= 0) { w.next = 0.5; n.chase(w.to, STEALTH.walk[0]); } return; }
      n.chaseEnd?.(); w.there = 0; w.yaw = Math.atan2(w.at.x - o.x, w.at.z - o.z); if (flat(o, w.at) < 0.6) w.yaw = n.yaw; if (w.stage === 3 && w.spot?.in) w.yaw = Math.atan2(w.spot.in.x - o.x, w.spot.in.z - o.z); if (n.state === 'walk') turnTo(n, { x: o.x + Math.sin(w.yaw), z: o.z + Math.cos(w.yaw) });
    }
    w.there += dt; if (isWatch(n)) n.lampUp = dark_() && area().id === 'town'; if (n.spot?.temp) n.spot.yaw = w.yaw + Math.sin(w.there * 1.9) * 1.15;
    const soon = short()?.secs || 1; if (w.stage === 2) { if (w.there < STEALTH.look * soon) return; if (!w.more && !w.half) return giveUp(n, w); w.stage = 3; w.t = 0; w.left = places(w.at, n); w.count = 0; const t = isWatch(n) ? (id(n) === 'gus' && !barks.resting(W.watch.gusSearch[0]) ? W.watch.gusSearch[0] : one(W.watch.search)) : one(W.folk.search); if (speak(n, t) && W.folkThen[t]) queue.push({ t: now + 3.2, n, text: W.folkThen[t], w }); }
    else if (w.there < STEALTH.each * soon) return;
    if (w.stage === 3 && player.crouched && w.spot?.in && w.there >= STEALTH.each * soon && flat(w.spot.in, player.pos) < (w.spot.in.rx || w.spot.in.r || 1) + 0.5 && flat(o, player.pos) < (player.cover === 0 ? PERK.grass : 2.6)) return sure(n, w);        // (they are looking right into it)
    w.spot = w.left.shift(); if (!w.spot) return giveUp(n, w); n.lampUp = false; go(n, w, w.spot);
  }

  // ---- Those on duty stay together (a night on edge) ----
  function together(dt) {
    if ((edgeT -= dt) > 0) return; edgeT = 0.4; const a = area(); if (!a || a.id !== 'town' || !edgy() || watch.after_you) return part();
    const M = watch.members().filter((n) => n.canBeSent() && !heldBack(n) && !wary.has(n)); if (pair && (!M.includes(pair.a) || !M.includes(pair.b))) { part(); return; }
    // (Gus stays out past the hour he goes in.)
    if (clock.hour >= 2.95 && clock.hour < STEALTH.pair.late && !M.some((n) => id(n) === 'gus')) { const p = director.byId.gus, r = M[0]; if (r && p && !p.npc && !director.dead?.has('gus') && !director.out?.has('gus')) { const at = r.obj.position, y = r.yaw; if (flat(at, player.pos) > 18 || !(r.obj.visible && a.lineOfSight([player.pos.x, player.pos.y + 0.7, player.pos.z], [at.x, at.y + 1.4, at.z]))) { const q = a.onNav(at.x - Math.sin(y) * 1.6, at.y, at.z - Math.cos(y) * 1.6); director.hold('gus', [q.x, q.y, q.z]); } } }
    if (!pair) { if (M.length < 2) return; const [x, y] = [...M].sort((p, q) => (id(p) === 'gus') - (id(q) === 'gus')); pair = { a: x, b: y, talk: 6, spot: 0, going: null }; hold(y); }
    const { a: A, b: B } = pair, o = A.obj.position, q = B.obj.position, d = flat(o, q), K = STEALTH.pair;
    // The first of them looks into the place where somebody was seen, now and then, and goes on with their round.
    pair.spot -= 0.4; if (pair.spot <= 0 && !pair.going) { const [x, z] = S().edge.at, to = a.onNav(x, o.y, z); hold(A); A.chase(to, STEALTH.walk[0]); pair.going = { to, t: 0, at: null }; }
    if (pair.going) { const G = pair.going; G.t += 0.4; if (G.at == null && flat(o, G.to) > 1.8 && G.t < 60) A.chase(G.to, STEALTH.walk[0]); else { if (G.at == null) { G.at = 0; A.chaseEnd(); G.yaw = A.yaw; } G.at += 0.4; A.lampUp = B.lampUp = true; if (A.spot) A.spot.yaw = G.yaw + Math.sin(G.at * 1.4) * 1.2; if (G.at > 6) { A.lampUp = B.lampUp = false; pair.going = null; pair.spot = rand(...K.spot); director.release(id(A)); } } }
    // The second keeps to them: a step to their left and a little behind.
    if (d > K.keep + 0.7 || A.state === 'walk') { const y = A.yaw, to = a.onNav(o.x + Math.cos(y) * 0.95 - Math.sin(y) * 0.55, o.y, o.z - Math.sin(y) * 0.95 - Math.cos(y) * 0.55); B.chase(to, d > 5 ? 3 : d > K.keep + 0.4 ? 1.9 : 1.35); } else { B.chaseEnd(); if (B.spot?.temp) B.spot.yaw = A.yaw + 0.5; }
    pair.talk -= 0.4; if (pair.talk <= 0 && d < 4 && flat(o, player.pos) < STEALTH.say * 0.85) { pair.talk = rand(...K.talk); words(A, B); }
  }
  /** What they say to each other: the pair's own, or while that rests what any two of them would. */
  function words(A, B) {
    const by = { [id(A)]: A, [id(B)]: B }, key = Object.keys(W.pair).find((k) => k.includes('+') && k.split('+').every((x) => by[x])), T = key && !barks.resting(W.pair[key][0][1]) ? W.pair[key] : [[id(A), W.pair.any[0]], [id(B), W.pair.any[1]]];
    T.forEach(([who, text], i) => { speak(by[who], text, { late: 16 }); });
  }
  function part() { if (!pair) return; const P = pair; pair = null; for (const n of [P.a, P.b]) if (!n.gone && !wary.has(n) && !heldBack(n)) { n.lampUp = false; n.chaseEnd?.(); director.release(id(n)); } }

  // ---- A lamp that has gone out (src/snuff.js) ----
  /** Who sees it go: the nearest on the watch and the nearest who is not, in view of it. */
  function lamp(how, at, by, L, kind) {
    if (by !== player || how === 'on') return; lampAt = now; const a = area(), up = (n) => n.senses && !n.asleep && !n.gunman && !n.sister && flat(n.obj.position, at) < STEALTH.lampSeen && (how === 'broken' || L.bulb ? flat(n.obj.position, at) < 16 : dark_()) && a.lineOfSight([n.obj.position.x, n.obj.position.y + 1.55, n.obj.position.z], [at.x, at.y - 0.45, at.z]);
    const near = a.npcs.filter(up).sort((p, q) => flat(p.obj.position, at) - flat(q.obj.position, at)); api.lampSeen = near.length;
    if (how === 'broken') witness.offence('broke', { group: 'town' });
    for (const n of [near.find(isWatch), near.find((x) => !isWatch(x))]) if (n) { const c = clue(n, { x: at.x, y: a.floorAt(at.x, at.y - 0.8, at.z), z: at.z }, how === 'broken' ? 'broken' : 'lamp'); if (c === 1) { const w = wary.get(n); w.come = true; if (how === 'broken' && kind !== 'shot' && !isWatch(n)) w.said = one(W.folk.thrown); } else if (!c && how === 'broken' && !dark_()) { const t = isWatch(n) ? own(W.watch.broken, n) : kind === 'shot' ? one(W.folk.lampShot) : one(W.folk.thrown); if (n.senses) speak(n, t); } }
  }
  /** A lamp put out burns again once one of the watch gets to it: whoever came to see, or whoever is on their round and has nothing better to do. */
  function lamps(dt) {
    const a = area(); if (a?.id !== 'town' || !dark_()) return; if (relight) return light(dt); if ((api.lampT = (api.lampT ?? 3) - dt) > 0) return; api.lampT = 1;
    const out = snuff.list.filter((L) => L.low && L.how === 'off'); if (!out.length) return;
    for (const L of out) { L.outT = (L.outT || 0) + 1; const n = watch.members().filter((m) => m.canBeSent() && !heldBack(m) && !m.asleep && ((wary.get(m)?.stage === 2 && wary.get(m).there != null && flat(wary.get(m).at, L.at) < 3) || (!wary.has(m) && L.outT > (L.for ??= rand(...STEALTH.relit)) && flat(m.obj.position, L.at) < 45))).sort((p, q) => flat(p.obj.position, L.at) - flat(q.obj.position, L.at))[0]; if (!n) continue; L.outT = 0; L.for = null; hold(n); relight = { n, L, t: 0, at: null }; const w = wary.get(n); if (w) w.wait = true; return; }
  }
  const H = { p: new THREE.Vector3(), f: new THREE.Vector3(0, 1, 0), n: new THREE.Vector3(), firm: false };
  function light(dt) {
    const R = relight, { n, L } = R, o = n.obj.position; R.t += dt; if (n.gone || !n.canBeSent() || heldBack(n) || L.how !== 'off' || R.t > 40) { relight = null; n.handsOn?.(null); if (!wary.has(n) && !n.gone && !heldBack(n)) leave(n); return; }
    // (Under it, a little to one side, facing it.)
    if (R.at == null) { const d = flat(o, L.at) || 1; R.to ??= area().onNav(L.at.x + (o.x - L.at.x) / d * 0.36, 0, L.at.z + (o.z - L.at.z) / d * 0.36); if (flat(o, R.to) > 0.16 && R.t < 30 && (R.near = flat(o, R.to) < 0.6 ? (R.near || 0) + dt : 0) < 1.6) { if ((R.next = (R.next || 0) - dt) <= 0) { R.next = 0.5; n.chase(R.to, STEALTH.walk[0]); } return; } n.chaseEnd(); R.at = 0; turnTo(n, L.at); }
    R.at += dt; const yaw = Math.atan2(L.at.x - o.x, L.at.z - o.z); if (n.spot) n.spot.yaw = yaw;
    H.p.set(L.at.x - Math.sin(yaw) * 0.1, Math.min(L.at.y - 0.06, o.y + 2.14 * n.scale), L.at.z - Math.cos(yaw) * 0.1); H.f.set(Math.sin(yaw) * 0.35, 1, Math.cos(yaw) * 0.35).normalize(); H.n.set(Math.sin(yaw), -0.2, Math.cos(yaw)).normalize();
    if (R.at > 0.35 && R.at < 1.9) n.handsOn(null, H, -0.04, 'lamp'); else if (R.at >= 1.9) n.handsOn(null);
    if (R.at > 1.35 && !R.lit) { R.lit = true; snuff.hand(L, n); L.how = 'on'; } if (R.at > 2.6) { relight = null; const w = wary.get(n); if (w) { w.there = STEALTH.look * 0.4; w.wait = false; } else leave(n); }
  }
  /** The new lamp on the third day (src/snuff.js): whoever of the town is passing under it, as you come by, has just put it up. */
  function fresh() {
    if (dark_() || clock.hour < 7) return; for (const L of snuff.list) { if (!L.fresh) continue; if (clock.total - L.fresh > 600) { L.fresh = null; continue; } if (flat(L.at, player.pos) > 11) continue; const n = area().npcs.filter((m) => free(m) && !m.person && flat(m.obj.position, L.at) < 9 && ['walk', 'stroll', 'act'].includes(m.state) && m.spot?.type !== 'sit').sort((p, q) => flat(p.obj.position, L.at) - flat(q.obj.position, L.at))[0]; if (!n) continue; L.fresh = null; n.crashAt = { x: L.at.x, y: L.at.y, z: L.at.z, t: 3, up: true }; const near = flat(n.obj.position, player.pos) < 8, T = W.newLamp.filter((x) => !x.near || near), t = T.filter((x) => !barks.resting(x.text)); speak(n, (t.length ? t[Math.floor(Math.random() * t.length)] : T.find((x) => x.plain) || T[0]).text); }
  }

  // ---- Asleep ----
  /** A noise reaches somebody asleep: half awake, they say something and settle; another before they have, and they are up. */
  function stir(n, pos, kind) {
    if (n.woken > 0) return; const all = kind === 'shot' || kind === 'crash' || kind === 'broken';
    if (!all && !(n.halfT > now)) { n.halfT = now + STEALTH.half; const w = id(n), t = W.mumble[w], kin = { odessa: 'eli', amos: 'junie', junie: 'amos' }[w]; n.stirred = (n.stirred || 0) + 1; speak(n, t && !barks.resting(t) && (!kin || household(w, kin)) ? t : W.mumble.any); return; }
    n.halfT = 0; if (n.wake(pos)) { api.onWoke?.(n, player); n.riseAt = now + rand(0.9, 1.7); n.riseTo = P3(pos); }
  }
  function sleepers(dt) {
    let near = null, best = 1e9; for (const n of area().npcs) { if (!n.asleep || !n.sheet.alive) { if (n.riseAt && !n.asleep) n.riseAt = null; continue; } const d = n.obj.position.distanceTo(player.pos); if (d < best && !(n.woken > 0) && !(n.halfT > now)) { best = d; near = n; }
      // (Woken: they get up to see, and the light goes on.)
      if (n.riseAt && now > n.riseAt) { n.riseAt = null; const at = n.riseTo; n.woken = 0; if (!n.canBeSent()) continue; hold(n); const v = { n, stage: 1, t: 0, for: 1.4, at, kind: 'woke', half: false, come: true, more: false, said: one(isWatch(n) ? W.watch.hear : W.folk.hear), sayAt: 0.6, last: now, night: nightNo(), home: true }; wary.set(n, v); const p = n.spot.approach; n.sendTo(n.constructor.point(P3(p), 'stand', Math.atan2(at.x - p.x, at.z - p.z)), { anim: 'Idle_Loop' }); } }
    if ((snores -= dt) <= 0 && near) { snores = rand(3.4, 4.8); if (best < 7) soundAt(near.walk === 'Walk_F_Loop' ? 'snoreWoman' : 'snoreMan', near.obj.position, 0.8, 8, 0.95 + ((near.index * 7) % 10) / 100); }
  }

  const api = {
    STEALTH, W, on: true, said: [], get wary() { return wary; }, get pair() { return pair; }, get relight() { return relight; }, clue, edge, edgy, stir, dayLine: null,
    of: (n) => wary.get(n)?.stage || 0,
    /** Every noise in the place (src/area.js): who heard one of yours without seeing you, and who is asleep near it. */
    heard(pos, loud, by, kind) {
      const a = area(); if (!a || !api.on) return; const you = by === player, by0 = by && by !== player;
      if (kind === 'shot' && !you) return; const feet = kind === 'step';
      if (!by0 || kind === 'shot') for (const n of a.npcs) if (n.asleep && n.sheet.alive && !(n.woken > 0)) { const far = loud * (kind === 'shot' || kind === 'crash' || kind === 'bump' ? 1 : feet ? STEALTH.sleep[1] : STEALTH.sleep[0]); if (feet && loud < 3.2) continue; if (hears(n, pos, far, a)) stir(n, pos, kind); }
      if (by0 || kind === 'shot') return; if (now - lampAt < STEALTH.after && kind === 'crash') return;
      let any = false; for (const n of a.npcs) { if (n.kindName || !n.senses || n.asleep || n.gunman || !hears(n, pos, loud, a)) continue; if (you && !(n.seesHero > 0)) any = true; if (kind === 'blow' || kind === 'flare' || kind === 'talk' || (kind === 'yell' && n.seesHero > 0)) continue; clue(n, pos, kind); }
      // (Told to you when it matters: you are keeping low, or it is dark and you carry no light, or you are where you should not be.)
      if (you && any && (player.crouched || (dark_() && !carries()) || law.roomAt(a))) heardAt = now;
    },
    /** Whether somebody has heard you a moment ago and has not seen you. */
    get justHeard() { return now - heardAt < 1.5; },
    lamp,
    /** You whistle: whoever hears it looks round, and in the dark they come to see. */
    whistle() { if (now - whistled < STEALTH.whistle[1] || player.gone || player.down || player.swimming) return false; whistled = now; playSound('whistle', 0.9); area().noise(player.pos, STEALTH.whistle[0] * hush.covered(), player, 'whistle'); return true; },
    /** Who is noticing you, for the marks round the middle of the screen. */
    marks() {
      const out = [], p = player.pos; for (const n of [...area().npcs, ...(area().creatures || [])]) { const s = wary.get(n)?.stage || 0, k = Math.max(n.sheet?.alive && n.senses !== false ? n.aware || 0 : 0, s === 1 ? 0.35 : s >= 2 ? 0.6 : 0, n.felt || 0); if (k < 0.12 || n.asleep || n.gone) continue; const o = n.obj.position, a = Math.atan2(o.x - p.x, o.z - p.z) - (player.yaw + Math.PI); out.push({ n, a: -Math.atan2(Math.sin(a), Math.cos(a)), k: Math.min(1, k), bad: !!n.hostile || n.foe === player, d: flat(o, p) }); }
      return out.sort((x, y) => y.k - x.k || x.d - y.d).slice(0, 3);
    },
    /** What somebody says to you the day after somebody was creeping about and nobody knows who (part 12, section 15): once each, until the next morning. */
    day(n) {
      const s = S(), c = s.crept; if (c == null || clock.total < (c * 1440) + 360 || clock.total >= (c + 1) * 1440 + 360 || !n) return null; const T = (s.dayTold ??= { night: c, who: [] }); if (T.night !== c) { T.night = c; T.who = []; } const k = keyOf(n); if (T.who.includes(k)) return null;
      const from = (c - 1) * 1440 + 1200, to = c * 1440 + 420; if (s.crimes.some((x) => (x.kind === 'kill' || x.kind === 'hurt') && x.t >= from && x.t <= to)) return null; if (s.crimes.some((x) => x.whose === k && x.t >= from && x.t <= to) || (Object.keys(s.sus || {}).length && s.crimes.some((x) => x.whose === k && x.sus))) return null;
      const w = id(n), L = w && typeof W.day[w] === 'string' ? W.day[w] : null, t = L || (() => { const A = W.day.any.filter((x) => !x.watch || s.edge?.night === c), up = A.filter((x) => !barks.resting(x.text)); return (up.length ? up[Math.floor(Math.random() * up.length)] : A.find((x) => x.plain)).text; })();
      T.who.push(k); barks.heard({ text: t }); return t;
    },
    /** Whether whoever this is of saw you creeping about their place not long before: then it is you they think of. */
    sawCreeping: (key, t) => { const at = S().creeping?.[key]; return at != null && t - at < 1440 && t - at > -60; },
    /** A new place: nobody in it has heard a thing. */
    enter() { place = area(); wary.clear(); pair = null; relight = null; queue = []; edgeT = 1; drifter = null; heardAt = -1e9; },
    /** Before the place goes: everybody back to their day. */
    leaving() { for (const n of [...wary.keys()]) if (n.person) director.release(n.person.id); if (pair) for (const n of [pair.a, pair.b]) director.release(id(n)); if (relight?.n.person) director.release(id(relight.n)); wary.clear(); pair = null; relight = null; },
    tick(dt) {
      const a = area(); now += dt; if (!a || a !== place || player.gone) return;
      if (!api.on) { if (wary.size) for (const n of [...wary.keys()]) leave(n); part(); return; }
      for (const [n, w] of [...wary]) if (!(relight?.n === n)) step(n, w, dt);
      queue = queue.filter((q) => { if (now < q.t) return true; if (!q.w || wary.has(q.n)) speak(q.n, q.text); return false; });
      together(dt); lamps(dt); sleepers(dt);
      if ((thinks -= dt) > 0) return; thinks = 0.25; fresh();
      // Half seen: more than a glance at somebody low in the dark, and then no more of them.
      const low = player.crouched || player.cover < 1 || !!law.roomAt(a); if (low && api.reeks?.()) smelled(a);
      for (const n of a.npcs) {
        if (n.gunman) { gunman(n); continue; } const A = n.aware || 0, was = n.glimpsed || 0; if (n.seesHero > 0 && A > was) n.glimpsed = A; else if (A < 0.05) n.glimpsed = 0; else if (A < was - 0.12) { n.glimpsed = 0; if (was >= STEALTH.glimpse && was < 1 && low && !(n.seesHero > 0) && n.sawAt) clue(n, n.sawAt, 'glimpse'); }
        if (n.seesHero > 0) { (n.sawAt ??= {}).x = player.pos.x; n.sawAt.y = player.pos.y - 0.9; n.sawAt.z = player.pos.z; }
        // (An owner who sees you bent low about their stall or their counter remembers it when something is gone.)
        if (n.person && player.crouched && n.seesHero > 0 && A >= 1 && about(n)) (S().creeping ??= {})[keyOf(n)] = Math.round(clock.total);
      }
    },
  };
  /** You are hiding, and they can smell you (D-160): the nearer the sooner, and not through a wall. */
  function smelled(a) {
    for (const n of a.npcs) {
      const d = flat(n.obj.position, player.pos), near = d < SMELL.from && Math.abs(n.obj.position.y + 0.9 - player.pos.y) < 1.6 && free(n) && !n.asleep && !(n.seesHero > 0) && !n.drunk; if (!near) { if (n.nosed) n.nosed = Math.max(0, n.nosed - 0.1); continue; }
      if (now < (n.smeltAt || -1e9) + SMELL.again) continue; const p = player.pos, q = n.obj.position; if (!a.lineOfSight([q.x, q.y + 1.5, q.z], [p.x, p.y, p.z])) continue;
      if ((n.nosed = (n.nosed || 0) + 0.25 * (1.25 - d / SMELL.from) / SMELL.secs) < 1) continue; n.nosed = 0; n.smeltAt = now; api.smelt = (api.smelt || 0) + 1; if (clue(n, player.pos, 'smell')) api.onSmell?.(n);
    }
  }
  /** Whether you are by something that is theirs. */
  const about = (n) => { const a = area(), w = id(n); if (a.keeper === w || a.private?.some((z) => z.owners.includes(w))) return true; return a.id === 'town' && w === 'amos' && api.stall && Math.hypot(player.pos.x - api.stall[0], player.pos.z - api.stall[1]) < 4.2; };
  /** The drifter, who wants you dead, and has his own way of looking (src/npc.js): what he says as he does. */
  function gunman(n) { const D = (drifter ??= {}), st = n.curious ? 'looks' : n.state === 'gun' ? 'gun' : 'quiet'; if (n.sheet.alive && D.st && st !== D.st && !player.down) { if (st === 'looks') speak(n, one([W.foe.search[1]])); else if (D.st === 'gun' && st === 'quiet' && n.canBeSent?.()) speak(n, W.foe.lost[0]); } D.st = st; }
  return api;
}

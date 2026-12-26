// The town watch (phase 4, build A, D-140): Gus Thibodeaux, Remy Fontaine and Nola Breaux. What they stop you for, what they ask, the fine, the
// search, the chase and the way to the lock-up. The rules are Matt's cards of Dec 25 (D-139) and the Story lock's "Goodhaven's law"; every line is
// part 8 of the plan document's "Phase 4 words" (src/data/law.json). What is known of you is src/crimes.js; what they carry is src/gear.js.
//
// One of them at a time has something to do with you (`job`): they come over, and speak when they are near. With proof they take you in: go with
// them and there is a fine to pay, or work, or the lock-up; run or raise a hand and it is the clubs, and you wake up there. A gun or a blade in
// your hand is answered with the old shotgun, which is Gus's to carry, on duty or off.
import * as THREE from 'three';
import { clock } from './clock.js';
import { cash } from './job.js';
import { GUNS, WEAPONS, shoot, shotChance } from './combat.js';
import { STANDING } from './standing.js';
import { LAW_WORDS as W, ON_WATCH } from './crimes.js';
import { keyOf } from './witness.js';
import GUN_WORDS from './data/guns.words.json';

/**
 * near    metres at which they speak; sees: how far off they start over; hail: seconds they will follow you for a question; come: how fast they walk over
 * night   the hours you need a light; creep: seconds of creeping, and metres from a stall or a building; again: game minutes before asking about it again
 * talk    how hard each thing is to talk your way out of; kill: more, if somebody is dead
 * asks    how often a fine is asked for before there is no more asking; every: game days between
 * run     how fast each of them runs (you sprint at 5.6 m/s, for as long as your wind lasts); lost: seconds without sight of you, and metres, until they give up; engage: metres at which the club comes up
 * grace   seconds after "Put it down" until the shotgun is used, and between lining you up and firing; hang: metres the ones with clubs keep from a gun
 * body    seconds until word of a body somebody found gets to them, metres they come from, and metres within which they ask you
 * give    seconds of standing still with empty hands that is giving up
 * flare   how fast each of them comes to one (Nola runs), metres off they stop, seconds they look about before they say anything and in all, metres within which something is wrong
 */
export const WATCH = {
  near: 2.3, sees: 15, hail: 16, come: 2.5, night: [21, 5], creep: [2.2, 4.5], again: 90,
  talk: { light: 8, creep: 14, suspect: 24, pack: 18, kill: 12 }, asks: 3, every: 0.8,
  run: { gus: 4.2, remy: 4.9, nola: 5.75 }, lost: [14, 11], engage: 3.1, grace: [3, 1.15], hang: 7.5, give: 0.9, second: 7, body: { word: 9, from: 70, you: 6.5 }, flare: { come: { gus: 2.4, remy: 2.8, nola: 4.6 }, near: 2.6, looks: [2.2, 7], wrong: 11, most: 75 },
};
/** Bird shot has spread by here: it hurts less. */
const FAR = { ...GUNS.watch_shotgun, damage: [22, 36] };
const _v = new THREE.Vector3();
const IDS = ['gus', 'remy', 'nola'], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), NOTHING = { then: null };

/**
 * player; area(); director (src/routines.js); crimes, caught, standing, talk, barks; dead(id): whether one of the named is dead;
 * ready(): whether a conversation can open now; light(): whether you carry one that is lit; dark(): whether it is dark enough to carry one;
 * places(): [{ at: [x, z], r }] what there is to creep about; say(n, text): a line said out loud near you; lockUp(n, how): off to it;
 * workOff(kind, n): a sheet to work it off by; working(): whether one is open; heard(kind); shot(n, foe, res): a gun has gone off.
 */
export function makeWatch({ player, area, director, crimes, standing, talk, barks, dead, ready, light, dark, places, say, lockUp, workOff, burns = () => false, working = () => false, heard = () => {}, shot = () => {} }) {
  const S = () => crimes.state, A = () => S().asked, L = W.watch, Y = W.you, now = () => clock.total, id = (n) => n.person.id;
  let body = null, job = null, chase = null, follow = null, crept = 0, glance = 0, turn = 0, stillFor = 0, hush = 0;
  const members = () => (area()?.npcs || []).filter((n) => n.person?.watch && !n.gone && n.sheet.alive);
  const up = (n) => n.sheet.alive && !n.gone && !['down', 'dead', 'swim', 'burn'].includes(n.state) && !n.limpNow;
  const night = () => clock.hour >= WATCH.night[0] || clock.hour < WATCH.night[1], drawn = () => player.armed || (player.fistsUp && !!WEAPONS[player.wields]?.light.blade);      // (a gun, or anything with an edge or a point)

  // ---- What they say ----
  /** Their own line, unless it has been heard in the last three days or names somebody who is dead: then the plain one. */
  const line = (key, n) => {
    const T = L[key], who = n && id(n), own = T[who] || [], plain = T.any?.[0] || '';
    if ((who === 'remy' && key === 'pack') || (who === 'nola' && key === 'drawn')) { if (dead('gus')) return plain; } if (who === 'remy' && key === 'cant' && dead('marguerite')) return plain;
    const t = own.find((x) => !barks.resting(x)); if (!t) return plain || own[0]; barks.heard({ text: t }); return t;
  };
  const last = (text, o = {}) => (text ? { say: text, last: true, ...o } : null);
  /** What they say when you have talked your way past them. (Nola has a joke in hers: not with somebody hurt or dead.) */
  const through = (n) => { const blood = [...crimes.suspected(), ...crimes.wanted().map((c) => c.kind)].some((k) => k === 'hurt' || k === 'kill'); return id(n) === 'nola' && blood ? L.through.any[0] : line('through', n); };

  // ---- The talk ----
  const lightNode = (n) => ({ say: line('light', n), do: [() => { A().light = nightOf(); }], replies: [
    { you: Y.light.forgot, goto: () => last(line('lightGo', n)) },
    { you: Y.light.talk, check: { skill: 'speech', hard: WATCH.talk.light }, passGo: () => last(line('lightGo', n)), failGo: () => packNode(n) },
    { you: Y.light.mine, goto: () => packNode(n) }] });
  const creepNode = (n) => ({ say: line('creep', n), do: [() => { A().creep = now(); }], replies: [
    { you: Y.creep.talk, check: { skill: 'speech', hard: WATCH.talk.creep }, passGo: () => last(through(n)), failGo: () => packNode(n) }], leave: { you: Y.creep.leave } });
  const suspectNode = (n) => {
    const kinds = crimes.suspected(), blood = kinds.includes('kill') || kinds.includes('hurt');
    return { say: line(blood ? 'suspectHurt' : 'suspectSteal', n), do: [() => { A().suspect = now(); }], replies: [
      { you: Y.suspect.talk, check: { skill: 'speech', hard: WATCH.talk.suspect + (kinds.includes('kill') ? WATCH.talk.kill : 0) }, passGo: () => { const t = through(n); crimes.clear(kinds); return last(t); }, failGo: () => packNode(n) },
      { you: Y.suspect.nothing, goto: () => packNode(n) }, { you: Y.suspect.silent, goto: () => packNode(n) }], left: [() => badly(n)] };
  };
  /** They want to see the pack. must: there is proof, so it is not a question. asked: talking has not worked. */
  const packNode = (n, { must = false, asked = false, after = null } = {}) => {
    const replies = [{ you: Y.pack.yes, goto: () => looks(n, after) }];
    if (!must) { replies.push({ you: Y.pack.no, goto: () => { badly(n); return last(line('refused', n)); } });
      if (!asked) replies.push({ you: Y.pack.talk, check: { skill: 'speech', hard: WATCH.talk.pack }, passGo: () => last(through(n)), failGo: () => packNode(n, { asked: true }) }); }
    return { say: must ? L.packMust.any[0] : asked ? L.pack.any[0] : line('pack', n), replies, left: [() => (must ? run(n) : badly(n))] };
  };
  /** You said no, or walked off: they can't make you, and they keep an eye on you. */
  const badly = () => { standing.move('town', STANDING.moves.jobFail); for (const k of Object.keys(S().sus)) S().sus[k] = now(); A().refused = now(); };
  /** What they find in it. Everything stolen goes back; it is proof of what it came from. */
  const looks = (n, after) => {
    const goods = crimes.goods(player.sheet); if (!goods.length) { A().clean = now(); return after ? after() : last(line('clean', n)); }
    for (const g of goods) player.sheet.remove(g.key, g.n); if (player.held?.marks?.s) { const h = player.held; player.putDown?.(); area().removeLoose(h); } heard('pickup'); crimes.foundGoods(goods); S().took = true;
    return { say: line('found', n), replies: [{ you: Y.come, goto: () => (after ? after() : judge(n)) }], leave: null, left: [() => run(n)] };
  };
  const stolen = () => crimes.goods(player.sheet).length > 0;
  /** With proof: you are coming with them. */
  const arrestNode = (n) => {
    const kill = crimes.wanted().some((c) => c.kind === 'kill');
    return { say: line(kill ? 'caughtKill' : 'caught', n), replies: [{ you: Y.come, goto: () => (kill ? off(n, { three: true }) : stolen() ? packNode(n, { must: true, after: () => judge(n) }) : judge(n)) }], left: [() => run(n)] };
  };
  /** What it comes to: three days for a killing, the mark for a second theft, and for anything else a fine. */
  const judge = (n) => {
    const list = crimes.wanted(); if (list.some((c) => c.kind === 'kill')) return off(n, { three: true });
    if (list.some((c) => c.kind === 'steal') && S().thefts > 0) return off(n, { marked: true });
    const whose = list.find((c) => c.whose)?.whose || null; if (list.length) { crimes.addFine(crimes.fineFor(list), whose, true); served(list, 'fined'); }
    return S().fine ? fineNode(n) : last(line('clean', n));
  };
  /** Punished for: it is behind you, and a theft is remembered as your first (or your second). */
  const served = (list, how) => { if (list.some((c) => c.kind === 'steal')) S().thefts++; for (const c of list) crimes.settle(c, how); };
  const fineNode = (n, again = false) => {
    const f = S().fine; f.last = now(); f.asks = (f.asks || 0) + 1; const replies = [];
    if (player.sheet.money >= f.n) replies.push({ you: Y.fine.pay, tag: cash(f.n), goto: () => { player.sheet.money -= crimes.payFine(); heard('coins'); return last(line('paid', n)); } });
    replies.push({ you: Y.fine.cant, goto: () => orNode(n, 'cant') }, { you: Y.fine.wont, goto: () => orNode(n, 'wont') });
    return { say: line(again ? 'owe' : 'fine', n), replies, left: [() => standing.move('town', STANDING.moves.jobFail)] };
  };
  const orNode = (n, how) => ({ say: line(how, n), replies: [
    ...['crates', 'nets'].map((k) => ({ you: Y.work.work, tag: k === 'crates' ? 'Crates' : 'Nets', goto: () => { workOff(k); return last(line('work', n)); } })),
    { you: Y.work.lock, goto: () => off(n) }], left: [() => { const f = S().fine; if (f) f.last = now(); }] });
  /** Off to the lock-up, by your own feet. */
  const off = (n, how = {}) => last(line('off', n), { left: [], do: [() => { api.going = { n, how }; }] });

  // ---- Coming over ----
  const nightOf = () => (clock.hour < 12 ? clock.day - 1 : clock.day);
  /** What they would have with you just now: the most pressing first. */
  function reason(n) {
    const s = S(), a = A(), t = now(); if (crimes.wanted().length) return 'arrest';
    if (player.fistsUp || (area().fighters?.() || []).some((f) => f.foe === player && ['fight', 'attack', 'gun'].includes(f.state))) return null;        // (somebody has you busy)
    if (s.fine && !working() && (s.fine.last == null || t - s.fine.last > WATCH.every * 1440)) return 'owe';
    if (Object.keys(s.sus).length && (a.suspect == null || t - a.suspect > WATCH.every * 1440) && (a.clean == null || t - a.clean > 480)) return 'suspect';
    if (crept > WATCH.creep[0] && (a.creep == null || t - a.creep > WATCH.again)) return 'creep';
    if (area().id === 'town' && night() && !light() && a.light !== nightOf() && t - (a.creep ?? -1e9) > 20) return 'light';
    return null;
  }
  const NODE = { arrest: arrestNode, owe: (n) => (S().fine.asks >= WATCH.asks ? orNode(n, 'wont') : fineNode(n, true)), suspect: suspectNode, creep: creepNode, light: lightNode };
  /** Where to stand to speak to you: a step or two off, on the side they come from. */
  const beside = (n, k = 1.35) => { const o = n.obj.position, d = flat(o, player.pos) || 1, f = player.feet(); return area().onNav(player.pos.x + (o.x - player.pos.x) * k / d, f[1], player.pos.z + (o.z - player.pos.z) * k / d); };
  /** Their club out, if they still have one (it can be taken off them: src/bodies.js). */
  const club = (n) => { if (n.sheet.count('watch_club')) n.takeUp('watch_club'); };
  const let_ = (n) => { n.chaseEnd?.(); n.lampUp = false; n.aimAt = null; n.gear?.draw(false); if (n.wields === 'watch_club' && n.state !== 'fight') n.takeUp(null); if (!n.gone) director.release(id(n)); };
  function drop() { const J = job; job = null; if (J && !J.n.gone) let_(J.n); }

  function comeOver(dt) {
    const J = job, n = J.n; J.t += dt; const d = flat(n.obj.position, player.pos), arrest = J.why === 'arrest';
    if (!up(n) || !director.byId[id(n)]) { job = null; return; }
    if (n.state === 'fight' || n.state === 'hit') { job = null; begin([n]); return; }
    if (arrest && !crimes.wanted().length) return drop();
    // (You go, and they were coming for you with proof: that is running.)
    J.far = d > (J.d ?? d) + 0.02 * dt * 60 && player.speed > 3 ? (J.far || 0) + dt : Math.max(0, (J.far || 0) - dt); J.d = d;
    // (Fists up at somebody as they get there, or at them: there is no talking to you.)
    J.up = player.fistsUp && d < 6 ? (J.up || 0) + dt : 0;
    if (arrest && (J.far > 0.7 || J.up > 1.2 || drawn())) { job = null; begin([n]); return; }
    if (J.t > WATCH.hail && !arrest) { if (J.why === 'suspect') A().suspect = now(); if (J.why === 'light') A().light = nightOf(); if (J.why === 'creep') A().creep = now(); if (J.why === 'owe') S().fine.last = now(); return drop(); }
    if (arrest && J.t > WATCH.hail * 2.5) return drop();
    n.lampUp = d < 4.5;
    if (d > WATCH.near) { if ((J.next = (J.next || 0) - dt) <= 0) { J.next = 0.35; n.chase(beside(n), arrest ? WATCH.come * 1.25 : WATCH.come); } return; }
    if (Math.abs(n.obj.position.y - player.feet()[1]) > 1.2 || !ready()) return;
    n.chaseEnd(); if (talk.start(n, NODE[J.why](n))) { J.talking = true; }
    else if (J.t > WATCH.hail) drop();
  }

  // ---- Somebody dead ----
  /** One of them goes to a body that has been found, or that they have come on themselves; looks; and says whether anybody did it. */
  function toBody(n, b) {
    director.hold(id(n)); const o = b.fightPos(new THREE.Vector3()), p = n.obj.position, d = flat(o, p) || 1, to = area().onNav(o.x + (p.x - o.x) * 0.95 / d, b.obj.position.y, o.z + (p.z - o.z) * 0.95 / d);
    n.sendTo(n.constructor.point(to, 'stand', Math.atan2(o.x - to.x, o.z - to.z)), { anim: 'Fixing_Kneeling', run: flat(o, p) > 6 }); body = { n, b, t: body?.b === b ? body.t : 0, at: null, o, again: 0 };
  }
  function atBody(dt) {
    const B = body, { n, b } = B; B.t += dt; if (!up(n) || n.state === 'fight' || b.gone || B.t > 45) { body = null; if (!n.gone) let_(n); return; }
    const lives = b.state !== 'dead'; if (B.at == null) { if (n.state === 'act' && flat(n.obj.position, b.fightPos(_v)) < 2.2) { B.at = 0; say(n, L.body.any[0]); } else if (lives && (B.again += dt) > 1.5 && flat(B.o, b.fightPos(_v)) > 1.2) toBody(n, b); return; }      // (somebody only hurt drags themselves along: after them)
    B.at += dt; const near = !player.gone && flat(player.pos, n.obj.position) < WATCH.body.you && n.seesHero !== 0;
    if (B.at > 3.4 && !B.asked) { B.asked = true; if (near) { say(n, L.body.toYou[0]); B.you = true; } else B.at = Math.max(B.at, 5); }
    if (B.at > 7.6 && !B.done && lives) { body = null; let_(n); return; }      // (nobody has died: whose doing it is, is not said)
    if (B.at > 7.6 && !B.done) { B.done = true; const key = keyOf(b), c = crimes.state.crimes.find((x) => x.kind === 'kill' && x.whose === key), did = !!c || !!b.shotDead || (!!(b.lastHurtBy || b.downBy) && !(b.lastHurtBy || b.downBy).kindName && !b.drowned); looked(b); say(n, line(did ? 'bodyDone' : 'bodyNone', n)); if (c && !c.known) crimes.foundOut(c, { beside: B.you }); }
    if (B.at > 12) { body = null; let_(n); }
  }
  const looked = (b) => { b.watched = true; const s = S(); (s.looked ??= []).push(keyOf(b)); if (s.looked.length > 40) s.looked.shift(); };
  function bodies() {
    for (const b of area().npcs) {
      if (b.state !== 'dead' || b.watched || b.gunman || b.sister || b.rag?.active || player.dragging === b) continue; if (S().looked?.includes(keyOf(b))) { b.watched = true; continue; }
      const told = b.foundAt != null && performance.now() - b.foundAt > WATCH.body.word * 1000, o = b.fightPos(_v);
      const n = members().filter((m) => up(m) && m.canBeSent() && (told ? flat(m.obj.position, o) < WATCH.body.from : flat(m.obj.position, o) < WATCH.sees && area().lineOfSight([m.obj.position.x, m.obj.position.y + 1.5, m.obj.position.z], [o.x, o.y + 0.25, o.z]))).sort((x, y) => flat(x.obj.position, o) - flat(y.obj.position, o))[0];
      if (n) { toBody(n, b); return; }
    }
  }

  // ---- A flare over the town (src/flare.js, D-142; Matt's card, Dec 26: "Light, and the watch comes") ----
  let signal = null;
  const FL = GUN_WORDS.flare;
  /** Their own line for it, unless it has been heard lately: then the plain one. */
  const flareLine = (T, n) => { const own = T[id(n)], t = own && !barks.resting(own) ? own : T.anybody || own || ''; if (t) barks.heard({ text: t }); return t; };
  /** Somebody hurt or dead by where they are, or something on fire: then it was for that, and there is nothing to ask. */
  const inNeed = (p) => area().npcs.filter((b) => (b.hurt || b.state === 'down' || (b.state === 'dead' && !b.watched)) && !b.gone && !b.gunman && !b.sister && !b.rag?.active && player.dragging !== b && flat(b.obj.position, p) < WATCH.flare.wrong).sort((x, y) => flat(x.obj.position, p) - flat(y.obj.position, p))[0];
  const wrong = (p) => area().npcs.some((b) => (b.hurt || b.burning || b.state === 'dead' || b.state === 'down') && flat(b.obj.position, p) < WATCH.flare.wrong) || burns(p) || crimes.wanted().length > 0;
  function toSignal(dt) {
    const G = signal, { n } = G; G.t += dt; if (!up(n) || !director.byId[id(n)]?.errand || n.state === 'fight' || n.state === 'hit' || G.t > WATCH.flare.most || (job && job.n === n) || (body && body.n === n)) { signal = null; if (!n.gone && up(n) && job?.n !== n && body?.n !== n && n.state !== 'fight') let_(n); return; }
    // (To whoever sent it up, if they are still about there; or else to where it went up from.)
    const to = !player.gone && flat(player.pos, G.at) < 16 ? player.pos : G.at, d = flat(n.obj.position, to);
    if (G.there == null) {
      if (d > WATCH.flare.near) { if ((G.next = (G.next || 0) - dt) <= 0) { G.next = 0.4; const o = n.obj.position, k = 1.7 / (d || 1), y = to === player.pos ? player.feet()[1] : G.at.y; n.chase(area().onNav(to.x + (o.x - to.x) * k, y, to.z + (o.z - to.z) * k), WATCH.flare.come[id(n)] || 2.4); } return; }
      n.chaseEnd(); G.there = 0; if (n.spot) n.spot.yaw = Math.atan2(to.x - n.obj.position.x, to.z - n.obj.position.z);
    }
    G.there += dt; if (G.there > WATCH.flare.looks[0] && !G.said) { G.said = true; G.wrong = wrong(n.obj.position); if (!G.wrong && !talk.open) { const t = flareLine(FL.there, n); if (t && flat(n.obj.position, player.pos) < 14) say(n, t); G.asked = t; if (t && night()) A().light = nightOf(); } }      // (they have had their look at you: nobody stops you over a light again that night)
    if (G.there > WATCH.flare.looks[1] || (G.said && G.wrong)) {
      // (Somebody hurt or dead there, Matt's note, Dec 26: they go to them, with what they say at a body, part 8's, and never "Nobody's hurt".)
      const b = G.wrong && !body && !crimes.wanted().length ? inNeed(n.obj.position) : null; signal = null; if (b) toBody(n, b); else let_(n);
    }
  }

  // ---- The chase ----
  /** You ran, or raised a hand: whoever of them is about comes after you. */
  function begin(from = []) {
    signal = null;
    if (chase) { for (const n of from) chase.who.add(n); return; }
    chase = { who: new Set(from), t: 0, unseen: 0, called: false, guns: 0, shots: GUNS.watch_shotgun.chamber, kill: crimes.wanted().some((c) => c.kind === 'kill') };
    for (const n of members()) if (up(n) && (from.includes(n) || flat(n.obj.position, player.pos) < 45)) chase.who.add(n);
    for (const n of chase.who) director.hold(id(n)); const n = near(); if (n && !drawn()) shout(n);
  }
  const near = () => [...(chase?.who || [])].filter((n) => up(n) && !n.gone).sort((a, b) => flat(a.obj.position, player.pos) - flat(b.obj.position, player.pos))[0] || null;
  const shout = (n) => { const t = id(n) === 'nola' && chase.kill ? L.stop.nolaKill[0] : id(n) === 'nola' && chase.second ? L.stop.nola[1] : line('stop', n); say(n, t); chase.said = chase.t; };
  function run(n) { api.after = () => begin([n]); }                              // (told in a conversation: it begins when that has closed)
  function finish() { const C = chase; chase = null; for (const n of C?.who || []) if (!n.gone) { if (n.state === 'fight') { n.settle(area()); } let_(n); } hush = 6; }

  function run_(dt) {
    const C = chase, P = player.pos; C.t += dt;
    for (const n of C.who) if (n.gone || !n.sheet.alive) C.who.delete(n);
    const able = [...C.who].filter(up); if (!able.length) { chase = null; return; }
    // (Nothing on you but having swung at one of them: with nobody after you for it, it is over when it is over.)
    const seen = able.some((n) => n.seesHero > 0 || flat(n.obj.position, P) < 2.5); C.unseen = seen ? 0 : C.unseen + dt; const close = near(), d = flat(close.obj.position, P);
    if (C.unseen > WATCH.lost[0] && d > WATCH.lost[1]) return finish(); if (player.swimming && d < 14 && C.t > 25) return finish();
    if (!C.second && C.t - (C.said || 0) > WATCH.second && player.speed > 3 && close.seesHero > 0 && !drawn()) { C.second = true; if (id(close) === 'nola' && !C.kill) shout(close); }
    // A gun or a blade in your hand: they say it once, and then it is the shotgun.
    const out = drawn(); if (out && !C.warned && (close.seesHero > 0 || d < 4)) { C.warned = C.t; say(close, line('drawn', close)); callGun(); }
    C.away = out ? 0 : (C.away || 0) + dt; const armed = C.warned != null && C.away < 1.6 && C.t - C.warned > WATCH.grace[0];
    // Giving up: standing still with nothing in your hands.
    const quiet = player.speed < 0.35 && !player.fistsUp && !player.armed && !player.gone && !player.swimming; stillFor = quiet ? stillFor + dt : 0;
    if (stillFor > WATCH.give && d < 3.4 && !player.down && ready() && crimes.wanted().length) {
      for (const n of able) if (n.state === 'fight') n.settle(area()); const n = close; if (!n.canBeSent()) return; n.chaseEnd(); chase = null; stillFor = 0; for (const m of able) if (m !== n) let_(m);
      job = { n, why: 'arrest', t: 0, talking: true }; director.hold(id(n)); if (!talk.start(n, arrestNode(n))) job.talking = false; return;
    }
    for (const n of able) {
      const e = flat(n.obj.position, P), g = n.gear;
      if (g?.slung && C.warned != null) {                                          // whoever has the gun
        if (n.state === 'fight') { n.settle(area()); continue; } n.takeUp(null); g.draw(true); const los = area().lineOfSight([n.obj.position.x, n.obj.position.y + 1.5, n.obj.position.z], [P.x, P.y + 0.4, P.z]);
        if (!los || e > GUNS.watch_shotgun.range) { n.aimAt = null; C.lined = 0; step(n, dt, beside(n, 6), WATCH.run[id(n)]); continue; }
        if (n.chasing) n.chaseEnd(); n.aimAt = (n._aim ??= new THREE.Vector3()).set(P.x, P.y + 0.12, P.z); n.spot.yaw = Math.atan2(P.x - n.obj.position.x, P.z - n.obj.position.z); if (n.state === 'walk') n.spot.approach.copy(n.obj.position);
        if (C.reload > 0) { C.reload -= dt; if (C.reload < GUNS.watch_shotgun.reload - 0.5) n.aimAt = null; if (C.reload <= 0) C.shots = GUNS.watch_shotgun.chamber; continue; }
        C.lined = armed ? (C.lined || 0) + dt : 0; if (C.lined > WATCH.grace[1]) { C.lined = WATCH.grace[1] - GUNS.watch_shotgun.every; fire(n, e); if (--C.shots <= 0) C.reload = GUNS.watch_shotgun.reload; }
        if (!out && C.away > 1.6) { C.warned = null; g.draw(false); n.aimAt = null; }
        continue;
      }
      if (n.state === 'fight' || n.state === 'hit') { if (n.state === 'fight') { if (n.wields !== 'watch_club') club(n); n.calm = 40; if (e > 6.5 || (e > 2.4 && player.speed > 3.2 && !player.fistsUp && !n.blow) || (C.warned != null && armed)) n.settle(area()); } continue; }
      if (n.wields !== 'watch_club' && e < 12) club(n);
      if (C.warned != null && out) { if (e < WATCH.hang) step(n, dt, away(n), 2.2); else step(n, dt, beside(n, WATCH.hang + 1), WATCH.run[id(n)]); continue; }
      if (e < (player.speed > 3.2 && !player.fistsUp ? WATCH.engage * 0.55 : WATCH.engage) && n.canBeSent() && Math.abs(n.obj.position.y - player.feet()[1]) < 1.3 && !player.down && !player.gone && !(quiet && stillFor > 0.12)) { n.chaseEnd(); n.startFight(player); n.calm = 40; continue; }
      step(n, dt, beside(n, 0.9), WATCH.run[id(n)]);
    }
  }
  const away = (n) => { const o = n.obj.position, d = flat(o, player.pos) || 1; return area().onNav(o.x + (o.x - player.pos.x) * 3 / d, o.y, o.z + (o.z - player.pos.z) * 3 / d); };
  function step(n, dt, to, pace) { n.nextStep = (n.nextStep || 0) - dt; if (n.nextStep > 0) return; n.nextStep = 0.22; n.chase(to, pace); }
  /** The gun is Gus's while he is alive, then Remy's, then Nola's: whoever has it, and is not here, comes with it from the visitor center. */
  const keeper = () => IDS.find((k) => !dead(k) && !director.out?.has(k)) || null;
  function callGun() { const k = keeper(), a = area(); if (!k || members().some((n) => id(n) === k && up(n))) return; chase.call = { k, t: a.id === 'town' ? 3.5 : 8 }; }
  function comes(dt) { const c = chase?.call; if (!c || (c.t -= dt) > 0) return; chase.call = null; const a = area(), at = a.id === 'town' ? director.doorOf('hall') : a.arrivedAt?.pos || a.spawn.pos, n = director.hold(c.k, at); if (n) { chase.who.add(n); arm(n); } }
  const arm = (n) => { n.gentle = true; n.gear?.haveGun(id(n) === keeper()); };      // (they want you down, not dead: src/combat.js)
  function fire(n, d) {
    const G = GUNS.watch_shotgun; n.gear.kick = 1; area().noise(n.obj.position, G.loud, n, 'shot');
    const hit = Math.random() < Math.min(0.92, shotChance(n, player, d) + (d < 9 ? 0.3 : 0.08)), r = Math.random(), res = hit ? shoot(n, player, d < 8 ? G : FAR, r < 0.62 ? 'body' : r < 0.72 ? 'leftLeg' : r < 0.82 ? 'rightLeg' : r < 0.91 ? 'leftArm' : 'rightArm') : { hit: false, shot: true, damage: 0, attack: G.name };
    if (res.hit) { res.lethal = false; if (d < 9) res.floored = true; } api.shots = (api.shots || 0) + 1; shot(n, player, res); player.onStruck?.(res, n);
  }

  const api = {
    /** (tests) Off, they keep to their rounds and have nothing to do with you. */
    on: true,
    WATCH, line, members, get job() { return job; }, get chase() { return chase; }, get follow() { return follow; }, nodes: { lightNode, creepNode, suspectNode, packNode, arrestNode, fineNode, orNode }, served, begin, finish, reason, going: null, after: null,
    /** Somebody on the watch opens with this when you speak to them first (src/talk.js `first`). */
    first(n) { if (!n.person?.watch) return null; const why = crimes.wanted().length ? 'arrest' : S().fine && !working() ? 'owe' : null; if (!why) return null; if (job && job.n !== n) drop(); job = { n, why, t: 0, talking: true }; director.hold(id(n)); return NODE[why](n); },
    /** Whether they have anything to say to you. (Their everyday talk comes with their faces and their own words, phase 5.) */
    business: () => crimes.wanted().length > 0 || (!!S().fine && !working()), busyWith: (k) => job?.n.person.id === k || !!chase,
    /** A conversation with one of them has closed. */
    closed(n) { if (job?.talking) { const J = job; job = null; if (!api.after && !api.going && !J.n.gone) let_(J.n); } const f = api.after, g = api.going; api.after = api.going = null; if (f) f(); if (g) lockUp(g.n, g.how); },
    /** Whether they are after you (no resting, no saving your way out of it). */
    get after_you() { return !!chase || !!follow || job?.why === 'arrest'; },
    /** You are going through a door: whoever is close behind comes through it too. */
    leaving(to) {
      const d = near() ? flat(near().obj.position, player.pos) : 0, C = chase; if (job) { const J = job; job = null; if (J.why === 'arrest') follow = { to, eta: 2.5 + flat(J.n.obj.position, player.pos) / 2.5, ids: [id(J.n)], kill: false, walk: true }; }
      if (C) follow = { to, eta: 1.2 + d / 4.4, ids: [...C.who].filter(up).sort((a, b) => flat(a.obj.position, player.pos) - flat(b.obj.position, player.pos)).slice(0, 2).map(id), kill: C.kill, warned: C.warned != null };
      else if (follow && follow.to !== to) follow = { ...follow, to, eta: follow.eta + 2 };
      chase = null; body = null; signal = null; for (const k of IDS) { const p = director.byId[k]; if (p?.errand) director.release(k); }
    },
    /** Somebody has come on a body (src/aid.js): word gets to the watch, and the town knows of the crime, if it was one. */
    found(b, who = []) { b.foundAt ??= performance.now(); const c = crimes.state.crimes.find((x) => x.kind === 'kill' && x.whose === keyOf(b)); if (c && !c.known) crimes.foundOut(c, { beside: !player.gone && flat(player.pos, b.obj.position) < WATCH.body.you && who.some((n) => n.seesHero > 0) }); },
    get atBody() { return body; },
    /** A flare has gone up from `at`: whoever of them is nearest, and has nothing better to do, comes to see. Returns who, or null. */
    signal(at) {
      if (!api.on || chase || job || signal || !area()) return null; const n = members().filter((m) => up(m) && m.canBeSent() && body?.n !== m).sort((a, b) => flat(a.obj.position, at) - flat(b.obj.position, at))[0]; if (!n) return null;
      director.hold(id(n)); signal = { n, at: { ...at }, t: 0, there: null, next: 0 }; const t = flareLine(FL.going, n); if (t && flat(n.obj.position, player.pos) < 30) say(n, t); signal.went = t; return n;
    },
    get signalled() { return signal; },
    /** In a new place, or a loaded save: nothing of the last one. */
    reset(all = false) { body = null; job = null; signal = null; chase = null; stillFor = crept = 0; api.after = api.going = null; if (all) follow = null; },
    /** What they carry: a lantern in the dark, the club, and for one of them the gun. Every frame. */
    gear() {
      const a = area(), slots = (a.carriedLights || []).slice(0, 2), lit = dark(); let i = 0;
      for (const n of members()) { const g = n.gear; if (!g) continue; g.lit = lit && up(n); if (n.armedFor !== area()) { n.armedFor = area(); arm(n); } const at = i < slots.length && g.shine(_v); if (at) { const s = slots[i++]; s.x = at.x; s.y = at.y; s.z = at.z; s.ground = n.obj.position.y; } if (n.state === 'fight' && n.wields !== 'watch_club' && !g.out) n.takeUp('watch_club'); }
      for (; i < slots.length; i++) slots[i].y = -60;
    },
    /** Each frame of play. */
    tick(dt) {
      if (player.gone || !area() || !api.on) return;
      if (follow && area().id === follow.to && (follow.eta -= dt) <= 0) {
        // (With you in the doorway they wait for you to move, a few seconds, and then come in beside you.)
        const F = follow; let at = (area().arrivedAt || area().spawn).pos; const yaw = (area().arrivedAt?.yaw || 0); if (Math.hypot(at[0] - player.pos.x, at[2] - player.pos.z) < 1.4) { if ((F.waited = (F.waited || 0) + 1) < 8) { F.eta = 0.5; return; } const q = area().onNav(at[0] + Math.cos(yaw) * 1.5, at[1], at[2] - Math.sin(yaw) * 1.5); at = [q.x, q.y, q.z]; }
        follow = null; const got = F.ids.map((k) => director.hold(k, at)).filter(Boolean); for (const n of got) arm(n);
        if (got.length && crimes.wanted().length) { if (F.walk) job = { n: got[0], why: 'arrest', t: 0 }; else { begin(got); if (F.warned) callGun(); } } else for (const n of got) let_(n);
      }
      if (chase) { comes(dt); if (chase) run_(dt); return; }
      if (hush > 0) hush -= dt;
      // (Near a stall or a building that is not yours, bent low, with one of them looking on.)
      const p = player.pos, sly = player.crouched && area().id === 'town' && places().some((q) => Math.hypot(q.at[0] - p.x, q.at[1] - p.z) < q.r); crept = sly ? crept + dt : Math.max(0, crept - dt * 2);
      if (body) atBody(dt); if (signal) toSignal(dt);
      if (job) { if (!job.talking) comeOver(dt); return; }
      if ((glance -= dt) > 0 || hush > 0) return; glance = 0.25; if (!body && !crimes.wanted().length && (turn = (turn + 1) % 4) === 0) bodies(); if (player.down || talk.open) return;
      for (const n of members()) {
        if (!up(n) || ((body?.n === n || signal?.n === n) && !crimes.wanted().length)) continue; const d = flat(n.obj.position, p);
        if ((n.state === 'fight' && n.foe === player) || (n.state === 'hit' && n.foe === player)) { begin([n]); return; }        // (somebody has swung at them)
        if (d > WATCH.sees || !(n.seesHero > 0) || !n.canBeSent()) continue; const why = reason(n); if (!why) continue;
        director.hold(id(n)); job = { n, why, t: 0 }; if (why === 'arrest' && drawn()) { job = null; begin([n]); } return;
      }
    },
    /** One of them, or whoever is alive, to open the lock-up in the morning. */
    letsOut(n) { const L_ = IDS.filter((k) => !dead(k)); return n && !dead(id(n)) && Math.random() < 0.5 ? id(n) : L_[Math.floor(Math.random() * L_.length)] || null; },
    keeper, ON_WATCH,
  };
  return api;
}

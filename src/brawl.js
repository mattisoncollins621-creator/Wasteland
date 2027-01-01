// A fight, and everybody else (phase 4, build 3, D-133). How people fight is src/bout.js and what a blow does is
// src/combat.js; this is what is said and heard of it (the Phase 4 words: src/data/barks.json), who stops to watch, the
// neighbor who joins in, and people being walked into. The lines wait their turn with the water's and the fire's
// (src/overboard.js has the same barks). Its rules: the seven who never hit back use none of the shared fight lines, and
// after you have hurt one of them you say nothing to yourself.
import STEALTH_WORDS from './data/stealth.json';
import { NEVER_FIGHT } from './swim.js';
import { clock } from './clock.js';
import { targetAlong } from './combat.js';

/**
 * joins     how often somebody comes to the help of whoever you hit (Matt's card, Dec 24: "About 1 fight in 4"); most: how many can be
 *           against you at once, them counted; from: metres they come from; after: seconds until they do
 * watch     who stops to look at a fistfight: from how far, how many, how far off they stand, how long they stay after it,
 *           and how often somebody who sees you hit a person stays to watch instead of running
 * bump      metres between middles that is walking into somebody; apart: how far you must have come away before it can happen
 *           again; pace, run: how fast you must be going; again: seconds in which a second and a third count as in a row; push:
 *           metres somebody run into is knocked
 * talk      how often a line comes: they land one, you land one, they miss, they are out of breath
 * pain      how often a light blow that hurts is heard from them, and seconds between
 * cry       the same for a hard one: a heavy blow, a pry bar, a round, or whatever puts them on the ground (D-135)
 * arms      something to swing in your hand and nobody to swing it at (D-137): metres from which somebody says so; after: seconds before they do; still: seconds
 *           until they say it again; limb: metres within which an arm or a leg in your hand is seen for what it is; bolt: how much nerve it takes not to run from it
 * hurt      shares of your health under which you say so to yourself; quiet: seconds you say nothing after hurting one of the seven
 */
export const BRAWLS = { joins: 0.25, most: 2, from: 16, after: [1.6, 3.2], watch: { near: 17, most: 4, off: [3.9, 5], stay: [1.8, 4], often: 0.65, long: 60 },
  bump: { near: 0.78, apart: 1.15, pace: 1.6, run: 4, again: 14, push: 0.45 }, talk: { land: 0.28, take: 0.35, miss: 0.2, winded: 0.5 }, pain: [0.6, 1.1], cry: [0.92, 0.7], hurt: [0.6, 0.3], quiet: 25, arms: { near: 7, after: 0.7, still: 28, limb: 10, bolt: 0.6 } };
const rand = (a, b) => a + Math.random() * (b - a);

export function makeBrawl({ save, player, area, barks, soundAt, voiceOf, pitchOf = () => 1, book = () => false, on = () => true, random = Math.random }) {
  const W = barks.WORDS, idOf = (n) => n.person?.id || (n.gunman ? 'drifter' : null), sheet = (n) => W.sheets[idOf(n)] || null, meek = (n) => !!n.person && NEVER_FIGHT.has(n.person.id);
  const mem = () => { const m = (save.memory ??= {}); m.bumped ??= {}; return m; };
  const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), at = (n) => n.obj.position;
  let lookers = [], joiners = [], quiet = 0, fights = new Map(), touching = new Map(), hurtSaid = 0, puffed = false, aimT = 0, dark = null;
  const say = (group, n, o = {}) => barks.say(group, n, { not: null, ...o });
  /** A line of their own sheet. While it rests, one of the shared ones for the same moment (`or`), but never for the seven. */
  const own = (n, key, o = {}, or = null) => { const S = sheet(n), t = S?.[key]; if (!t) return null; if (!barks.resting(t)) return barks.put(n, { text: t }, { late: 4, ...o }); return or && !meek(n) && !n.gunman ? say(or, n, o) : null; };
  const self = (group, o = {}) => (quiet > 0 ? null : barks.say(group, null, { strict: true, late: 5, ...o }));
  /** Somebody awake with nothing better to do, the nearest first. */
  const about = (p, far, not = []) => area().npcs.filter((n) => n.senses && !n.hostile && !n.sister && !n.script && !n.burning && !n.swim && !n.asleep && !['fight', 'hit', 'flee', 'yield', 'take', 'down'].includes(n.state) && !not.includes(n))
    .map((n) => [n, flat(at(n), p)]).filter(([, d]) => d < far).sort((a, b) => a[1] - b[1]).map(([n]) => n);
  const against = () => area().npcs.filter((n) => n.foe === player && n.sheet.alive && ['fight', 'hit', 'gun'].includes(n.state) && !n.onlyShoved);

  /** A few of the townsfolk who are free stand round and look: at arm's length twice over, facing it. */
  const gather = (n) => {
    const A = area(), c = { x: (at(n).x + player.pos.x) / 2, z: (at(n).z + player.pos.z) / 2 }, V = BRAWLS.watch, places = [];
    for (const m of about(c, V.near, [n])) if (m.state !== 'flee') m.eyes = { who: n, t: 20 };
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * 6.283 + 0.3, r = rand(...V.off), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r, q = A.onNav(x, at(n).y, z);
      if (Math.hypot(q.x - x, q.z - z) < 0.3 && Math.abs(q.y - at(n).y) < 0.5 && A.lineOfSight([q.x, q.y + 1.4, q.z], [at(n).x, at(n).y + 1.2, at(n).z])) places.push({ x: q.x, y: q.y, z: q.z });
    }
    for (const m of about(c, V.near, [n])) {
      if (lookers.length >= V.most || !places.length) break;
      if (m.person || m.gunman || !m.agent || m.leaving || !m.canBeSent() || lookers.some((l) => l.n === m)) continue;
      const to = places.reduce((b, q) => (flat(q, at(m)) < flat(b, at(m)) ? q : b)), P = A.query.computePath(at(m), to), W_ = P.success ? P.path : null;
      if (!W_?.length || flat(W_.at(-1), to) > 0.6) continue;
      for (let i = places.length - 1; i >= 0; i--) if (flat(places[i], to) < 0.9) places.splice(i, 1);
      m.sendTo(m.constructor.point(to, 'stand', Math.atan2(c.x - to.x, c.z - to.z)), { anim: random() < 0.4 ? 'Idle_FoldArms_Loop' : 'Idle_Loop', run: true });
      lookers.push({ n: m, who: n, t: 0, over: 0, stay: rand(...V.stay) });
    }
  };
  const isOver = (n) => n.gone || !['fight', 'hit', 'yield'].includes(n.state);
  const lookTick = (dt) => {
    lookers = lookers.filter((l) => {
      l.t += dt; if (isOver(l.who)) l.over += dt;
      const m = l.n, done = m.gone || !m.canBeSent() || l.over > l.stay || l.t > BRAWLS.watch.long;
      if (!done) { if (m.state === 'act') m.timer = Math.max(m.timer, 0.5); m.eyes ??= { who: l.who, t: 3 }; return true; }
      if (m.eyes?.who === l.who) m.eyes = null; if (m.state === 'act') m.timer = Math.min(m.timer, 0.4); return false;
    });
  };
  const one = (n, not = []) => lookers.find((l) => !not.includes(l.n) && l.n.senses)?.n || about(at(n), 15, [n, ...not])[0] || null;

  /** Somebody comes to the help of whoever you have hit: one fight in four, and never a third against you. */
  const maybeJoin = (n) => {
    if (n.gunman || n.helps || meek(n) || random() >= BRAWLS.joins || against().length >= BRAWLS.most) return;
    const m = about(at(n), BRAWLS.from, [n]).find((x) => !x.person && x.brave && x.canBeSent() && !x.leaving); if (!m) return;
    joiners.push({ m, for: n, t: rand(...BRAWLS.after) });
  };
  const joinTick = (dt) => {
    joiners = joiners.filter((J) => {
      if ((J.t -= dt) > 0) return true;
      const { m } = J; if (m.gone || !m.senses || !m.canBeSent() || player.gone || against().length >= BRAWLS.most || flat(at(m), player.pos) > BRAWLS.from + 4) return false;
      m.helps = J.for; m.startFight(player); say('friend', m, { after: 0.2 }); return false;
    });
  };

  // ---- What you have in your hand (D-137; the words' part 4, "A weapon out in town") ----
  let arm = null;
  const seesYou = (n) => area().lineOfSight([at(n).x, at(n).y + 1.5, at(n).z], [player.pos.x, player.pos.y + 0.6, player.pos.z]);
  const armTick = (dt) => {
    const A = BRAWLS.arms, limb = player.club || (player.held?.gore && /^(arm|leg)$/.test(player.held.mesh.name)), busy = against().length > 0, what = limb ? 'limb' : player.wields ? 'arm' : null;
    if (busy || player.gone) { if (arm) arm.busy = true; return; }
    if (!what) { if (arm?.by && !arm.busy && !arm.by.gone && flat(at(arm.by), player.pos) < A.near + 2 && about(player.pos, A.near + 3).includes(arm.by)) say('armAway', arm.by, { after: 0.4, late: 3 }); arm = null; return; }
    if (arm?.what !== what) arm = { what, t: 0, n: 0, by: null, saw: new Set(), busy: false }; if (arm.busy) return; arm.t += dt; if ((arm.next = (arm.next || 0) - dt) > 0) return; arm.next = 0.4;
    if (what === 'limb') {
      // (Most people do not stay to ask whose it is.)
      for (const n of about(player.pos, A.limb)) { if (arm.saw.has(n) || !seesYou(n)) continue; arm.saw.add(n); n.eyes = { who: player, t: 8 }; if (arm.saw.size <= 2 && !barks.waiting) say('carryLimb', n, { strict: true, after: 0.3, late: 3 }); if ((n.nerve ?? 0.5) < A.bolt && !(n.person && !meek(n))) n.scare?.(player, 12); }
      return;
    }
    if (arm.t < A.after || (arm.n && arm.t < A.still * arm.n)) return; const n = about(player.pos, A.near).find((m) => !m.gunman && seesYou(m)); if (!n) return;
    n.eyes = { who: player, t: 5 }; const id = n.person?.id, M = mem(), S = (M.arms ??= {}), mine = W.arms[id], inside = area().id !== 'town'; let L = null;
    if (!arm.n && mine && S[id] !== clock.day) { S[id] = clock.day; L = barks.put(n, { text: Array.isArray(mine) ? mine[area().id === 'pub' ? 0 : 1] : mine }, { late: 4 }); }
    else L = say(arm.n ? 'armStill' : inside && /^(pub|store)$/.test(area().id) ? 'armIn' : 'armOut', n, { late: 4 });
    if (L) { arm.n++; arm.by = n; } else arm.t = Math.max(0, arm.t - 3);
  };

  // ---- Walking into people ----
  /** Dark, out of doors, and nothing alight in your hand. */
  const unlit = () => (clock.hour >= 21 || clock.hour < 5) && area().id === 'town' && !(player.held && /^lantern/.test(player.held.id));
  const bumped = (n, ran) => {
    api.onBumped?.(n); const id = idOf(n), T = touching.get(n), again = T.last != null && T.now - T.last < BRAWLS.bump.again; T.n = again ? T.n + 1 : 1; T.last = T.now;
    n.eyes = null; n.lookT = 0; n.looking = false;                // (they look at you: LOOK, close to)
    const had = !!n.carried;
    if (ran && n.state !== 'fight') {
      // (Run into, they are knocked back a step, and whatever they were carrying is on the ground.)
      n.offSpot(); n.foe = player; n.onlyShoved = true; n.calm = 3; n.knock({ push: BRAWLS.bump.push, stagger: 0.35 }, player, 'Hit_Chest', 0.9); soundAt('fall', at(n), 0.25, 14);
    }
    if (n.gunman || T.n >= 3) { if (n.gunman && T.n === 1) own(n, 'bump', { after: 0.2 }); return; }              // (a third gets a look, and no words)
    const o = { after: 0.25, late: 2.5, alive: () => !n.gone && n.sheet.alive && n.state !== 'fight' };
    if (had && ran) { say('drops', n, { ...o, after: 0.8 }); return; }
    if (id && W.sheets[id]) { const m = mem(); if (m.bumped[id] !== clock.day) { m.bumped[id] = clock.day; own(n, 'bump', o); } else say('bumpShort', n, o); return; }
    say(T.n > 1 ? 'bumpAgain' : had ? 'carrying' : ran ? 'runInto' : unlit() ? 'night' : 'bump', n, o);
  };
  const bumpTick = (dt) => {
    const p = player.pos, B = BRAWLS.bump, sp = player.meantSpeed ?? player.speed; if (player.gone || player.down || player.sitting || player.swimming || player.ladder || player.dragging || player.dodge) return;
    const hx = player.vel.x, hz = player.vel.y, h = Math.hypot(hx, hz);
    for (const [n, T] of touching) { T.now += dt; if (n.gone || (T.now - (T.last ?? -99) > B.again && flat(at(n), p) > 3)) touching.delete(n); else if (T.on && flat(at(n), p) > B.apart) T.on = false; }
    for (const n of area().npcs) {
      const o = at(n), dx = o.x - p.x, dz = o.z - p.z, d = Math.hypot(dx, dz); if (d > B.near || Math.abs(o.y + 0.95 - p.y) > 0.8 || !n.agent || n.limpNow || n.swim || n.lying || n.sister || n.script) continue;
      if (['fight', 'flee', 'gun', 'yield', 'take', 'burn', 'hit'].includes(n.state)) continue;
      const T = touching.get(n) || { on: false, n: 0, last: null, now: 0 }; if (!touching.has(n)) touching.set(n, T); if (T.on) continue;
      const v = n.agent.velocity(), theirs = -(v.x * dx + v.z * dz) / (d || 1), mine = h > 0.1 ? (hx * dx + hz * dz) / (d || 1) : 0;
      if (mine > B.pace * 0.7 && h > B.pace && !player.crouched) { T.on = true; bumped(n, sp > B.run || player.running); }
      else if (theirs > 0.45 && mine < 0.4 && !n.gunman) { T.on = true; say('theyBump', n, { after: 0.2, late: 2, strict: true }); }
    }
  };

  const api = {
    gun: null, BRAWLS, get lookers() { return lookers; }, get joiners() { return joiners; }, against,
    /** Whether somebody who has just seen you hit `victim` stops to watch it, instead of running (src/witness.js). */
    stays(n, victim, res) { return !res?.weapon && !res?.down && !meek(victim) && (victim.brave || victim.state === 'fight') && !player.armed && random() < BRAWLS.watch.often; },
    attach(A) {
      lookers = []; joiners = []; fights = new Map(); touching = new Map();
      if (!on()) return;
      /** Anything thrown at somebody, landed or not (src/npc.js onStruck). */
      A.onHit = (n, res, by) => {
        if (n.kindName) return;
        const live = n.sheet.alive, hurts = res.hit && !res.blocked && res.damage > 1.5 && res.attack !== 'shove', t = A.time;
        // (What is heard of it goes by how hard it was: a huff, a cry, or the breath going out of them as they drop.)
        const hard = res.shot || res.weapon || res.floored || res.combo || res.heavy, P = hard ? BRAWLS.cry : BRAWLS.pain;
        if (hurts && !live) { if (res.limb !== 'head' || !res.shot) soundAt(voiceOf(n, 'down'), at(n), 1, 30, pitchOf(n)); }
        else if (hurts && random() < P[0] && t - (n.criedAt ?? -9) > P[1]) { n.criedAt = t; soundAt(voiceOf(n, hard ? 'hurt' : 'pain'), at(n), 1, hard ? 34 : 24, pitchOf(n)); }
        if (by !== player) return;
        if (res.attack === 'shove') { if (n.shoves.length < 2 && n.state !== 'fight') say('shoved', n, { after: 0.45, late: 2.5, strict: true }); return; }
        if (res.shot || !res.hit) return;
        if (meek(n) && hurts) { quiet = BRAWLS.quiet; }
        const F = fights.get(n) || { hits: 0, t: 0, own: false, keep: false }, fresh = !fights.has(n); F.t = 0; if (hurts) F.hits++; fights.set(n, F);
        if (!live) {
          const m = one(n); if (m && !res.lethal) say('outCold', m, { after: 1.7, late: 5, strict: true });
          if (!res.lethal && !n.gunman && !meek(n) && !against().filter((x) => x !== n).length) self('selfWon', { after: m ? 4.2 : 2 });
          return;
        }
        const S = sheet(n), alive = () => n.sheet.alive && !n.gone && n.state !== 'down';
        if (S) { if (!F.own) { F.own = true; own(n, 'hit', { after: 0.55, alive }, 'startIt'); } else if (F.hits >= 3 && !F.keep) { F.keep = true; own(n, 'keep', { after: 0.6, alive }, 'takeOne'); } }
        else if (fresh) say(n.brave ? 'startIt' : 'startRun', n, { after: 0.6, alive });
        if ((!S || !meek(n)) && !fresh && F.hits > 1 && random() < BRAWLS.talk.take) say('takeOne', n, { after: 0.4, late: 1.5, alive, strict: true });
        if (fresh) {
          if (!res.weapon && !player.armed && !n.gunman) {
            if (!meek(n) && n.brave) { gather(n); const m = one(n); if (m) say('watching', m, { after: 2.4, late: 5, strict: true, alive: () => !isOver(n) }); }
            else if (meek(n)) { const m = one(n); if (m && random() < 0.5) say('noFight', m, { after: 2.2, late: 4, strict: true }); }      // (as often, nobody says anything)
          }
          maybeJoin(n);
        }
      };
      const swung = A.onSwung;
      A.onSwung = (n, foe, res) => {
        swung?.(n, foe, res); if (foe !== player || n.kindName || meek(n)) return; const alive = () => n.sheet.alive && n.state !== 'down';
        if (idOf(n) && n.gunman) return;
        if (res?.hit && !res.blocked && player.sheet.alive) { if (random() < BRAWLS.talk.land) say('landOne', n, { after: 0.35, late: 1.5, strict: true, alive }); }
        else if (!res?.hit && random() < BRAWLS.talk.miss) say('misses', n, { after: 0.3, late: 1.5, strict: true, alive });
      };
      A.onWinded = (n) => { if (n.foe === player && !n.gunman && !meek(n) && random() < BRAWLS.talk.winded) say('winded', n, { after: 0.3, late: 2, strict: true }); };
      A.onLose = (n, run) => { if (n.foe !== player || meek(n)) return; say(n.gunman ? (run ? 'theirNerve' : 'begs') : run ? 'runs' : 'giveUp', n, { after: 0.35, late: 3 }); if (!run) soundAt(voiceOf(n, 'groan'), at(n), 0.8, 18, pitchOf(n)); };
      A.onBarOut = (n, first) => { if (first && n.gunman) say('theyStart', n, { after: 0.1, strict: true }); };
      A.onReload = (n) => { if (n.gunman) say('theyReload', n, { after: 0.2, late: 2, strict: true }); };
      const died = A.onDeath;
      A.onDeath = (n) => {
        died?.(n); if (n.kindName || n.drowned) return;
        const mine = n.lastHurtBy === player || n.downBy === player; if (!mine) return;
        if (!n.gunman) { const m = about(at(n), 18, [n])[0] || A.npcs.find((x) => x !== n && x.senses && !x.gunman && !x.sister && flat(at(x), at(n)) < 18); if (m) say('dying', m, { after: 1.4, late: 5, strict: true }); }
        if (!(mem().own ??= []).includes('selfKill') && quiet <= 0 && self('selfKill', { after: 3.6, late: 9 })) mem().own.push('selfKill');
      };
      const round = A.onComeRound;
      A.onComeRound = (n) => {
        round?.(n); if (n.kindName || n.flat || !n.agent) return;
        soundAt(voiceOf(n, 'groan'), at(n), 0.7, 18, pitchOf(n)); const alive = () => n.sheet.alive && !n.gone && n.state !== 'down';
        if (n.swim) return;                                        // (come round in the water: they have other things to say)
        const o = { after: 2.6, late: 8, alive }; if (n.gunman && n.gunTaken) { if (!barks.resting(W.sheets.drifter.wakeAlt.text)) barks.put(n, { text: W.sheets.drifter.wakeAlt.text }, o); } else if (n.choked) { const w = STEALTH_WORDS.wake[idOf(n)], t = w && !barks.resting(w) ? w : sheet(n) && !w ? null : STEALTH_WORDS.wake.any; if (t) barks.put(n, { text: t }, o); else own(n, 'wake', o, 'wakeUp'); }      // (never saw who: part 12, section 11, D-152)
        else if (sheet(n)) own(n, 'wake', o, 'wakeUp'); else say('wakeUp', n, o);
        n.choked = false; if (n.person?.watch) api.gun?.wakes(n, 5.6);
      };
    },
    /** You have drawn the gun: in the middle of a fistfight they say so, and have had enough. */
    drew() {
      const L = against().filter((n) => !n.gunman && !meek(n)); if (!L.length) return false;
      L.sort((a, b) => flat(at(a), player.pos) - flat(at(b), player.pos)); L.forEach((n, i) => { if (i === 0) say('gunInFist', n, { after: 0.2 }); n.lose(area(), i === 0 ? false : null); });
      return true;
    },
    /** A shot of yours in town: whoever is near and awake shouts about it. */
    fired() { const m = area().npcs.find((n) => n.senses && !n.gunman && !n.sister && flat(at(n), player.pos) < 22 && n.sheet.alive && n.state !== 'down'); if (m && area().id === 'town') say('fired', m, { after: 0.9, late: 3, strict: true }); },
    /** Out of rounds; the pockets of the dead; somebody you have hold of. */
    empty() { self('selfRounds', { after: 0.4 }); },
    searched(n) { if (n?.state === 'dead' && !n.gunman) self('selfPockets', { after: 0.5 }); },
    dragged(n) { if (n && !n.kindName) self('selfDrag', { after: 1.4 }); },
    /** What whoever has just beaten you down says, for the dark screen: its text, or ''. */
    beat(by) { if (!by || by.kindName || by.gunman || by.person) return ''; const L = barks.pick('beatYou', by); if (L) barks.heard(L); return L?.text || ''; },
    tick(dt) {
      if (quiet > 0) quiet -= dt;
      for (const [n, F] of fights) if ((F.t += dt) > 20 && !['fight', 'hit'].includes(n.state)) fights.delete(n);
      lookTick(dt); joinTick(dt); armTick(dt); if (!book()) bumpTick(dt);
      // Yourself: hurt, and out of breath.
      const s = player.sheet, k = s.health / s.maxHealth, stage = k < BRAWLS.hurt[1] ? 2 : k < BRAWLS.hurt[0] ? 1 : 0;
      if (stage > hurtSaid && against().length) self(stage === 2 ? 'selfBad' : 'selfHurt', { after: 0.9 }); hurtSaid = stage;
      if (player.puffed && !puffed) self('selfBreath', { after: 0.2, late: 2 }); puffed = player.puffed;
      // A gun held on somebody: their hands go up, and then they run for it.
      if (player.armed && player.gun.aiming && !player.gone) {
        player.forward(dark ??= player.pos.clone()); const n = targetAlong(area().npcs, player, player.camera.position, dark, 9);
        aimT = n && !n.gunman && !n.sister && !n.gear && n.senses && !['down', 'flee', 'yield', 'swim', 'burn'].includes(n.state) && n.agent ? aimT + dt : 0;
        if (aimT > 0.45) { aimT = 0; n.handsUp(player); say('pointed', n, { after: 0.2, late: 2.5 }); }
      } else aimT = 0;
    },
  };
  return api;
}

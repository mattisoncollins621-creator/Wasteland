// Seeing to the hurt (phase 4, build 4's second half, D-138): a bandage put on somebody lying badly hurt (src/hurt.js), by you or by a neighbor who has seen
// them fall; you, bleeding; and what is done and said when somebody comes on a body. Matt's cards (Dec 25): they last "about 2 minutes" unless they are
// bandaged; your own bleeding "stops by itself", or at once with a bandage; bandaging somebody you hurt yourself "makes up for part" of it. The words are
// the plan doc's Phase 4 words, part 4, "Finding a body" (src/data/barks.json). Where a line is not written yet, nothing is said.
import * as THREE from 'three';
import { clock } from './clock.js';
import { markBody, bleedOn, WRAP } from './blood.js';
import { NEVER_FIGHT } from './swim.js';
import { STANDING } from './standing.js';
import { PERK } from './perks.js';

/**
 * dress   seconds to bandage somebody; skill: how many of them go with all of Medicine; reach: how near you must be to where it hurts, and how squarely you must look at it; heals: health they have back
 * help    a neighbor who comes to do it: from how far, how often, after how many seconds, how long it takes them; clear: metres they want between you and them
 * bleed   you: hits of at least this much start it ([a bite, a weapon, a round]); share of the hit you lose by it, never more than `most` nor under `floor` health; secs: over how long
 * found   metres from which somebody who finds a body comes up to it, how near they stop, how long they stay; you: how near it you must be for it to look like your doing
 * call    somebody lying hurt calls out again after so many seconds; near: metres within which there is somebody to ask to stay; seen: seconds until a neighbor within `from` metres shouts something
 * alone   metres with nobody else in them, for what you say to yourself at a body; at: how near you are to it
 */
export const AID = { dress: { time: 3.6, skill: 1.6, reach: 2.1, off: 0.62, heals: 12 }, help: { near: 15, often: 0.6, after: [5, 11], time: 7, clear: 3.2 }, bleed: { at: { bite: 7, weapon: 9, shot: 1 }, share: 0.45, most: 15, floor: 5, secs: 60, drip: [0.7, 1.5] },
  found: { near: 11, off: 1.15, stay: [6, 10], you: 4.5, again: 40 }, alone: 13, at: 3.4, call: { again: [13, 24], near: 4.5, seen: [2.5, 5], from: 15 } };
const rand = (a, b) => a + Math.random() * (b - a), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _d = new THREE.Vector3();

/** The bandage itself, on them for good: a band of cloth round whatever it was, in the paint (src/blood.js). */
export function wrap(n) {
  const H = n.hurt, B = {}; n.obj.traverse((o) => { if (o.isBone) B[o.name] ??= o; }); n.obj.updateWorldMatrix(true, true); const k = n.scale || 1, s = H.part.startsWith('left') ? 'l' : 'r', at = (b) => B[b].getWorldPosition(new THREE.Vector3());
  let a, b, u, r, w; const where = H.where(new THREE.Vector3());
  if (H.part.endsWith('Arm')) { a = at('upperarm_' + s); b = at('lowerarm_' + s); if (!H.lost && where.distanceTo(b) < 0.14 * k) { a = b; b = at('hand_' + s); } u = H.lost ? 0.82 : 0.5; r = 0.1; w = H.lost ? 0.062 : 0.05; }
  else if (H.part.endsWith('Leg')) { a = at('thigh_' + s); b = at('calf_' + s); if (!H.lost && where.distanceTo(b) < 0.2 * k && where.distanceTo(a) > 0.3 * k) { a = b; b = at('foot_' + s); } u = H.lost ? 0.84 : 0.5; r = 0.15; w = H.lost ? 0.075 : 0.065; }
  else { a = at('pelvis'); b = at('spine_03'); u = 0.5; r = 0.235; w = 0.07; }
  const ax = b.clone().sub(a); if (!H.lost && ax.lengthSq() > 1e-6) u = Math.max(H.part === 'body' ? 0.2 : 0.3, Math.min(H.part === 'body' ? 0.95 : 0.75, where.clone().sub(a).dot(ax) / ax.lengthSq()));
  const mark = markBody(n, 'body', a.clone().addScaledVector(ax, u), { kind: WRAP, r: r * k, k: 1, line: ax.normalize(), long: 1, w: w * k, raw: true }); bleedOn(n); const M = n._parts?.body?.userData.marks; return mark && M ? { mark, M, full: w * k, set(u) { mark.w = this.full * u; M.send(); }, off() { const i = M.list.indexOf(mark); if (i >= 0) M.list.splice(i, 1); M.send(); } } : null;
}

export function makeAid({ save, player, area, bodies, barks, witness, standing, soundAt, playSound, voiceOf, pitchOf = () => 1, gore, tell = () => {}, dead = () => false, on = () => true }) {
  const W = barks.WORDS, at = (n) => n.hurt?.at || n.obj.position, mem = () => (save.memory ??= {}), meek = (n) => !!n.person && NEVER_FIGHT.has(n.person.id);
  let tend = null, helpers = [], saidAt = {}, B = null, dripT = 0, mourners = [], knownAt = new WeakSet(), checkT = 0, selfT = 0; const outSeen = new WeakMap();
  const say = (g, n, o = {}) => (W[g] ? barks.say(g, n, o) : null), self = (g, o = {}) => (W[g] ? barks.say(g, null, { strict: true, late: 5, ...o }) : null), rests = (k, s) => { const t = clock.total * clock.secondsPerMinute, was = saidAt[k]; if (was != null && t - was < s && t >= was) return true; saidAt[k] = t; return false; };
  /** Awake, on their feet, and with nothing better to do. */
  const free = (p, far, not = []) => area().npcs.filter((m) => m.senses && !m.hostile && !m.sister && !m.script && !m.burning && !m.swim && !m.asleep && m.agent && m.canBeSent?.() && !m.leaving && !not.includes(m) && !helpers.some((h) => h.m === m) && !mourners.some((h) => h.m === m)).map((m) => [m, flat(at(m), p)]).filter(([, d]) => d < far).sort((a, b) => a[1] - b[1]).map(([m]) => m);
  const beside = (n, m, off) => { const A = area(), p = at(n), a0 = Math.atan2(m.obj.position.x - p.x, m.obj.position.z - p.z); for (const d of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const a = a0 + d, q = A.onNav(p.x + Math.sin(a) * off, p.y, p.z + Math.cos(a) * off); if (flat(q, { x: p.x + Math.sin(a) * off, z: p.z + Math.cos(a) * off }) < 0.35 && Math.abs(q.y - p.y) < 0.6) return { x: q.x, y: q.y, z: q.z, yaw: Math.atan2(p.x - q.x, p.z - q.z) }; } return null; };
  const go = (m, to, anim) => m.sendTo(m.constructor.point(to, 'stand', to.yaw), { anim, run: true });
  /** What somebody being bandaged says: one of the seven who never fight back, the one line of their own; anybody else by who hurt them, as far as they know. `tied`: once it is done. */
  const thanks = (n, tied) => {
    const id = n.person?.id, own = meek(n) ? W.sheets?.[id]?.bandaged : null, o = { after: tied ? 0.5 : 0.9, late: 4, alive: () => !n.gone && n.sheet.alive };
    if (meek(n)) { if (own && (id === 'amos') === !tied && !barks.resting(own)) barks.put(n, { text: own.replaceAll('(mother)', mem().parent || 'mother') }, o); return; }
    if (n.hurt?.began && mine(n)) { if (!tied) say('dressedFoe', n, { ...o, strict: true }); return; }
    say((mine(n) && n.hurt?.knows ? 'dressedBy' : 'dressed') + (tied ? 'Tied' : ''), n, { ...o, strict: true });
  };
  /** Calling for help from the ground: not the seven, who lie there; those who want you dead have two of their own. */
  const calls = (n, after) => { if (meek(n)) return; const o = { after, late: 6, alive: () => !!n.hurt && !n.hurt.dressed && !n.hurt.tended }; if (n.gunman) { say('hurtDown', n, o); return; }
    const by = area().npcs.some((m) => m !== n && m.senses && flat(at(m), at(n)) < AID.call.near) || (!mine(n) && !player.gone && flat(player.pos, at(n)) < AID.call.near); say('hurtCall', n, { ...o, fits: (L) => !L.near || by }); };
  const mine = (n) => n.hurt?.by === player || n.bleed?.by === player;

  const api = {
    AID, wrap, get tending() { return tend; }, get helpers() { return helpers; }, get finders() { return mourners; }, get bleeding() { return B; },
    /** Whoever lies badly hurt in front of you, near enough to see to. */
    near() {
      if (player.gone || player.down || player.swimming || player.ladder || player.sitting) return null; const cam = player.camera.position; player.forward(_d); let best = null, bd = Infinity;
      for (const n of area().npcs) {
        const H = n.hurt; if (!H || H.dressed || H.phase === 'fall' || !n.obj.visible) continue; const pts = [H.where(_p.clone()), n.fightPos(new THREE.Vector3()), n.headAt(new THREE.Vector3())];
        for (const p of pts) { const dx = p.x - cam.x, dy = p.y - cam.y, dz = p.z - cam.z, along = dx * _d.x + dy * _d.y + dz * _d.z; if (along < 0.1 || Math.hypot(dx, dz) > AID.dress.reach) continue; const off = Math.hypot(dx - _d.x * along, dy - _d.y * along, dz - _d.z * along); if (off < AID.dress.off && off < bd) { bd = off; best = n; } }
      }
      return best;
    },
    get stocked() { return player.sheet.count('bandage') > 0; },
    seconds() { return (AID.dress.time - AID.dress.skill * Math.min(1, player.sheet.skills.medicine / 100)) * (player.sheet.perk('prompt') ? PERK.prompt : 1); },
    /** Down beside them, and at it. */
    start(n) {
      if (tend || !n?.hurt || n.hurt.dressed || !api.stocked) return false; if (player.held) player.putDown?.(); if (player.armed) player.holster(); player.unlock(true);
      tend = { n, t: 0, dur: api.seconds(), cloth: null }; n.hurt.tended = true; player.tending = { who: n, u: 0, at: () => n.hurt?.where(_q) || n.fightPos(_q) }; player.kneelBy(n); soundAt('bandage', at(n), 0.9, 12); thanks(n, false); return true;
    },
    stop() { if (!tend) return; const { n, cloth, ok } = tend; if (!ok) { cloth?.off(); if (n.hurt) n.hurt.tended = false; } tend = null; player.tending = null; player.getUp(); },
    /** How far through it you are, 0 to 1, or null. */
    get share() { return tend ? Math.min(1, tend.t / tend.dur) : null; },
    done(n) {
      const s = player.sheet, kept = s.perk('waste') && Math.random() < PERK.waste; api.onDressed?.(n); if (!kept) s.remove('bandage'); s.use('medicine', 'other'); const by = mine(n), named = n.person?.id; tend.ok = true; (tend.cloth ??= wrap(n))?.set(1); n.dress(player); n.sheet.heal(AID.dress.heals * (1 + s.skills.medicine / 100) * (s.perk('better') ? PERK.better : 1)); if (s.perk('never')) n.sheet.mendLimbs(1); n.mercy = true; if (n.gunman) n.gaveUp = true;
      api.last = { who: n, by, moved: null };
      const rec = n.crimeRec; if (by && !n.gunman && rec && !rec.mended && rec.kind === 'assault') tell('You bandaged someone you hurt. Goodhaven counts that for part of what you did.', 5200); thanks(n, true);
      if (by) api.last.moved = witness.mended(n); else if (!n.gunman) { api.last.moved = standing.move('town', STANDING.mercy.other); if (named) witness.like(named); }
      (mem().aided ??= []).push(clock.day); if (mem().aided.length > 40) mem().aided.shift();
    },
    /** A neighbor sees to them instead: one who saw it, and is not afraid to with you standing there. */
    call(n) { if (n.gunman || Math.random() > AID.help.often) return; helpers.push({ n, m: null, t: rand(...AID.help.after), at: 0, k: 0 }); },
    helpTick(dt) {
      const H = AID.help;
      helpers = helpers.filter((h) => {
        const { n } = h, over = n.gone || !n.hurt || n.hurt.dressed, near = () => flat(at(n), player.pos) < H.clear && !player.gone && (mine(n) || player.wields || player.armed);
        if (over) { if (h.m && !h.m.gone && h.m.state === 'act') h.m.timer = Math.min(h.m.timer, 2.5); return false; }
        if (h.at && n.hurt.tended && tend?.n !== n && (!h.m || h.m.gone || h.m.state !== 'act')) { n.hurt.tended = false; h.at = 0; }      // (called away)
        if (!h.m) { if ((h.t -= dt) > 0) return true; h.t = 3; if (near() || n.hurt.crawling || n.hurt.phase === 'fall' || (h.k = (h.k || 0) + 1) > 12) return h.k <= 12; const m = free(at(n), H.near, [n]).find((x) => !x.person || !meek(x) || x.person.id !== 'price'), to = m && beside(n, m, 0.62); if (!to) return true; h.m = m; go(m, to, 'Fixing_Kneeling'); h.at = 0; return true; }
        const m = h.m; if (m.gone || !m.senses || !['walk', 'act', 'stroll', 'glide'].includes(m.state) || tend?.n === n) { h.m = null; h.t = 4; return true; }
        if (m.state !== 'act' || flat(at(m), at(n)) > 1.5) { if ((h.w = (h.w || 0) + dt) > 14 || flat(at(m), at(n)) > H.near + 6) { h.m = null; h.w = 0; h.t = 3; } return true; }
        m.timer = Math.max(m.timer, 1.5); m.eyes = { who: n, t: 1 }; if (!h.at) soundAt('bandage', at(n), 0.6, 12); n.hurt.tended = true; if ((h.at += dt) < H.time) return true; wrap(n); n.dress(m); n.sheet.heal(AID.dress.heals); return false;
      });
    },

    // ---- You, bleeding ----
    /** What has just hit you, and for how much. */
    hit(res, by) { if (!res?.hit || res.blocked || player.gone || !player.sheet.alive) return; const L = AID.bleed, k = by?.kindName ? 'bite' : res.shot ? 'shot' : res.weapon ? 'weapon' : null; if (!k || res.damage < L.at[k]) return; const lose = Math.min(L.most, Math.max(B?.lose || 0, 3 + res.damage * L.share)); if (!B) tell('You’re bleeding. A bandage stops it, or it stops by itself in about a minute.', 5200); B = { lose, t: 0, rate: lose / L.secs }; },
    toYourself() { self('selfBandage', { after: 0.4, late: 20 }); },
    /** Stopped: by itself, or by a bandage. */
    staunch(quiet = false) { const was = !!B; B = null; if (was && !quiet) tell('The bleeding has stopped.'); return was; },
    bleedTick(dt) {
      if (!B) return; if (player.gone || !player.sheet.alive) { B = null; return; } const s = player.sheet; B.t += dt; B.lose -= B.rate * dt; if (B.lose <= 0 || B.t > AID.bleed.secs) { api.staunch(); return; } if (s.health > AID.bleed.floor) s.health = Math.max(AID.bleed.floor, s.health - B.rate * dt);
      if ((dripT -= dt) <= 0 && gore.on && !player.swimming && player.grounded) { dripT = rand(...AID.bleed.drip); const f = player.feet(), x = f[0] + (Math.random() - 0.5) * 0.3, z = f[2] + (Math.random() - 0.5) * 0.3; gore.stain(x, area().floorAt(x, f[1] + 0.3, z), z, 0.018 + Math.random() * 0.03); }
    },

    // ---- Coming on a body ----
    /** `who` have just seen it lying there (src/bodies.js), dead: the nearest comes up to it, and says so. */
    found(n, who) {
      const m = free(at(n), AID.found.near, [n]).find((x) => who.includes(x)) || who[0]; if (!m) return; const F = AID.found, yours = !player.gone && flat(at(n), player.pos) < F.you && !player.crouched, name = n.person ? n.person.name.split(' ')[0] : null, o = { after: 0.5, late: 6, alive: () => m.senses && !m.gone };
      if (yours && !meek(m)) say('foundYou', m, o); else if (name && W.foundKnown) { const L = W.foundKnown[0], t = L.text.replaceAll('(name)', name); if (!barks.resting(t)) barks.put(m, { text: t }, o); } else say('foundDead', m, o);
      if (m.canBeSent?.() && !yours) { const to = beside(n, m, F.off); if (to) { go(m, to, 'Idle_Loop'); mourners.push({ m, n, t: 0, stay: rand(...F.stay) }); } }
    },
    /** Somebody out cold, come upon: they kneel to them, and call them round. */
    wake(n, m) {
      const to = beside(n, m, 0.62); if (!to || !m.canBeSent?.()) return; go(m, to, 'Fixing_Kneeling'); mourners.push({ m, n, t: 0, stay: rand(...AID.found.stay), wake: true });
    },
    lookTick(dt) {
      mourners = mourners.filter((L) => { const { m, n } = L; if (m.gone || !m.senses || !['walk', 'act', 'stroll', 'glide'].includes(m.state) || n.gone || (L.t += dt) > 30) return false; if (m.state !== 'act' || flat(at(m), at(n)) > 1.8) return true; if (!L.there) { L.there = 0; if (L.wake) say('foundOut', m, { after: 0.3, late: 4 }); } L.there += dt; m.eyes = { who: n, t: 1 }; if (L.there > L.stay) { m.timer = Math.min(m.timer, 0.4); if (L.wake && n.state === 'down' && !n.hurt && !n.rising) n.timer = Math.min(n.timer, 1.5); return false; } m.timer = Math.max(m.timer, 0.6); return true; });
      if ((checkT += dt) < 0.8) return; checkT = 0; const A = area(); if (player.gone) return;
      // Somebody out cold whom nobody is fighting over any more.
      for (const n of A.npcs) { if (n.state !== 'down' || n.flat || n.hurt || n.rising || !n.limpNow || n.gunman || n.sister || n.rag?.active || n.rag?.inSea || player.dragging === n) continue; const t = (outSeen.get(n) || 0) + 0.8; outSeen.set(n, t); if (t < 7 || t > 900 || mourners.some((L) => L.n === n)) continue; const m = bodies.seers(n).find((x) => x.canBeSent?.() && !x.leaving && flat(at(x), at(n)) < AID.found.near && free(at(n), AID.found.near, [n]).includes(x)); if (m && flat(at(n), player.pos) > 2.5) { outSeen.set(n, 901); api.wake(n, m); } }
      // You, with somebody by the wrists, and who sees it.
      const D = player.dragging; if (D && !D.kindName && !rests('drag', AID.found.again)) { const m = A.witnesses(D)[0]; if (m) say('dragSeen', m, { after: 0.3, late: 3 }); else delete saidAt.drag; }
      // And you, coming on one yourself with nobody about.
      if (selfT > 0) { selfT -= 0.8; return; } for (const n of A.npcs) { if (n.state !== 'dead' || knownAt.has(n) || n.gunman || n.lastHurtBy === player || n.downBy === player || flat(at(n), player.pos) > AID.at || !player.facing?.(n, AID.at + 0.5, 0.3)) continue; knownAt.add(n); if (A.npcs.some((m) => m.senses && !m.sister && flat(at(m), player.pos) < AID.alone)) continue; selfT = 20; self(n.person ? 'selfFoundKnown' : 'selfFound', { after: 0.6 }); }
    },
    /** Somebody sees you at the pockets of the dead. */
    pockets(n) { if (n?.state !== 'dead' || n.gunman) return; const m = area().witnesses(n)[0]; if (!m || rests('pockets', AID.found.again)) return; const rec = bodies.recOf(n), warm = !!rec && clock.total - rec.at < 60, all = W.pocketSeen || [], L = all.find((x) => x.firstHour && warm && !barks.resting(x.text)) || all.find((x) => !x.firstHour); if (L) barks.put(m, L, { after: 0.4, late: 4 }); },

    attach(A) {
      helpers = []; mourners = []; tend = null; player.tending = null; if (!on()) return;
      A.onMoan = (n, k) => soundAt(voiceOf(n, 'moan'), at(n), k, 20, pitchOf(n)); A.onScream = (n) => soundAt(voiceOf(n, 'scream'), at(n), 1, 45, pitchOf(n));
      A.onSmear = (n, p, yaw) => { if (gore.on) gore.smear(p.x, A.floorAt(p.x, p.y + 0.3, p.z), p.z, yaw, 0.075 + Math.random() * 0.04); };
      A.onLieHurt = (n) => { if (!gore.on) return; const q = n.fightPos(_p); gore.pool(q.x, A.floorAt(q.x, q.y + 0.3, q.z), q.z); };
      A.onHurtDown = (n) => {
        calls(n, 2.4); api.call(n); if (n.gunman) return; n.hurt.callT = rand(...AID.call.again) + 2.4;
        // (And somebody who sees it shouts what they would do about it.)
        const m = free(at(n), AID.call.from, [n]).find((x) => !meek(x)); if (m) say('hurtSeen', m, { strict: true, after: rand(...AID.call.seen), late: 5, alive: () => !!n.hurt && !n.hurt.dressed && m.senses, fits: (L) => !L.needs || !dead(L.needs) });
      };
      A.onMended = (n) => { bodies.kept(n); bodies.cameRound(n); };
      A.onLaidUp = (n) => { bodies.laidUp(n); };
      A.onFound = (n, who) => api.found(n, who);
    },
    tick(dt) {
      if (!on()) return; api.bleedTick(dt); api.helpTick(dt); api.lookTick(dt);
      for (const n of area().npcs) { const H = n.hurt; if (H?.callT != null && !H.dressed && !H.tended && H.left > 0.15 && (H.callT -= dt) <= 0) { H.callT = rand(...AID.call.again); calls(n, 0); } }
      if (tend) {
        const { n } = tend; if (n.gone || !n.hurt || n.hurt.dressed || player.gone || player.down || !player.sheet.alive || player.blow || !player.kneel) { api.stop(); return; }
        tend.t += dt; player.tending.u = api.share; if (tend.t > 0.5) (tend.cloth ??= wrap(n))?.set(0.12 + 0.88 * Math.min(1, (tend.t - 0.5) / (tend.dur - 0.7))); if (player.kneel) player.kneel.idle = 0; if (tend.t >= tend.dur) { api.done(n); api.stop(); }
      }
    },
  };
  return api;
}

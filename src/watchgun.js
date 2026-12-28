// The watch's shotgun, once it is not on Gus's back any more (phase 4, build 5's second half, D-152; Matt's card, Dec 27: "Yes, in stealth"). It can be taken from whoever has it when they are
// down. It is theft, and the watch go without it until they get it back. Who of them knows that it is gone is kept with the law's own record: whoever had it, from when they come
// round; and whoever comes on them. Seen in your hands it is proof, whether or not they had missed it. They get it back out of your pack, or off the ground, and it is said each time.
// The words are part 13 of the plan document's "Phase 4 words", word for word. What the watch do about you is src/watch.js; the gun itself is src/gear.js and src/guns.js.
import * as THREE from 'three';
import { clock } from './clock.js';
import { kindOf } from './items.js';
import WORDS from './data/stealth.json';

/** find: metres from whoever had it at which another of them sees that it is not there; lies: metres they will go for it where it lies, and take: at which they have it; seen: metres off that one of them knows it in your hands; hears: metres from Nola that Gus answers her; call: seconds after hers that she calls the others; every: seconds between looks */
export const WATCHGUN = { find: 3.2, lies: 15, take: 1.15, seen: 24, hears: 26, call: 2.8, every: 0.4, kind: 'watch_shotgun' };
const G = WORDS.gun, IDS = ['gus', 'remy', 'nola'], flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), H = { p: new THREE.Vector3(), f: new THREE.Vector3(), n: new THREE.Vector3(), firm: false };

/** player; area(); crimes; watch(): src/watch.js; director; barks: { resting(text), heard(line) }; say(n, text, { after }): when it is their turn; now(n, text): at once; tell(text): a line of narration */
export function makeWatchGun({ player, area, crimes, watch, director, barks, say, now, tell }) {
  const S = () => crimes.state, id = (n) => n.person.id, up = (n) => n.sheet.alive && !n.gone && !n.limpNow && !['down', 'dead', 'swim', 'burn', 'held'].includes(n.state), about = (k) => !director.dead.has(k) && !director.out?.has(k);
  let T = 0, going = null, act = null, called = null; const c_ = () => (S().gun?.crime ? crimes.byId(S().gun.crime) : null);
  /** Their own line of these, or the plain one: always that, if whoever had it was killed. */
  const line = (L, n) => { const t = L[id(n)]; const own = t && !S().gun?.killed && !barks.resting(t) ? t : L.any; barks.heard({ text: own }); return own; };
  const inHands = () => player.armed && player.gun.kind === WATCHGUN.kind;
  /** Whoever of them in this place has it on them, up or down. */
  const bearer = () => area()?.npcs.find((n) => n.person?.watch && n.gear?.gun && !n.gone) || null;
  const api = {
    WATCHGUN, get gone() { return !!S().gun; }, inHands, get yours() { return player.sheet.count(WATCHGUN.kind) > 0; }, knows: (k) => !!S().gun?.known.includes(k),
    /** Who of them has it now, by name, or null: it is gone, or it lies with somebody who is down. */
    holder() { if (S().gun) return null; const b = bearer(); if (b) return up(b) ? id(b) : null; return IDS.find(about) || null; },
    /** It is there to be taken from `n`, who is down. */
    on: (n) => !!n?.person?.watch && !!n.gear?.gun && !S().gun && (n.state === 'down' || n.state === 'dead'),
    /** You have taken it from `n`. */
    taken(n) {
      n.gear.haveGun(false); S().gun = { from: id(n), killed: n.state === 'dead', known: [], crime: null, at: Math.round(clock.total) }; player.gun.in[WATCHGUN.kind] = 2;
      const c = [...S().crimes].reverse().find((x) => x.kind === 'steal' && x.whose === id(n) && !x.done && clock.total - x.t < 8); if (c) api.theft(c);
    },
    /** The theft it is, on the record (src/caught.js): it is known of when one of the watch knows, and not when things usually are missed. */
    theft(c) { const s = S().gun; if (!s || s.crime || !c) return; s.crime = c.id; c.what = [...new Set([...(c.what || []), WATCHGUN.kind])]; c.worth = Math.max(c.worth || 0, 110); if (!c.told.length && !c.known) c.noticeAt = null; },
    /** `n` knows that it is gone. */
    learn(n) {
      const s = S().gun; if (!s || s.known.includes(id(n))) return false; s.known.push(id(n)); if (!s.crime) { const c = crimes.record('steal', { whose: s.from, what: [WATCHGUN.kind], worth: 110, place: area().id }); s.crime = c.id; }
      if (s.known.length === 1) { const c = c_(); if (c && !c.known) { crimes.foundOut(c); c.wordAt = null; } s.wordAt = Math.round(clock.total + 25 + Math.random() * 50); } return true;
    },
    /** They have it again: `n` has it, or nobody in particular. quiet: nothing is said of it. */
    back(n = null, quiet = false) {
      const s = S().gun; if (!s) return null; const t = n && !quiet ? line(G.back, n) : null; S().gun = null; going = null; for (const m of watch().members()) m.gear?.haveGun(n ? m === n : id(m) === api.holder()); return t;
    },
    /** What one of them says as you stand there with something in your hand to kill with, in place of the watch's usual line; null: the usual one. */
    drawn(n) {
      const s = S().gun, nola = id(n) === 'nola', can = (k) => about(k);
      if (inHands()) { const t = line(G.proof, n); prove(n); called = { t: WATCHGUN.call, yours: true }; return t; }
      if (!s || !nola) return null; if (s.known.includes('nola')) return can('gus') ? G.calls.gone : can('remy') ? G.calls.goneNoGus : null;
      // (She does not know yet. Gus does, if he is near enough to hear her; and then so does she.)
      const gus = watch().members().find((m) => id(m) === 'gus' && up(m)); if (gus && s.known.includes('gus') && flat(gus.obj.position, n.obj.position) < WATCHGUN.hears) { say(gus, G.calls.gusHasnt, { after: 2.2 }); api.learn(n); } return null;
    },
    /** They have come round (src/brawl.js: after what they say of that). */
    wakes(n, after) { const s = S().gun; if (!s || s.from !== id(n) || s.known.includes(id(n))) return; say(n, line(G.own, n), { after, late: 12 }); act = { n, t: -after - 0.3, own: true }; api.learn(n); },
    enter() { going = null; act = null; called = null; T = 0; },
    tick(dt) {
      gestures(dt); if (called && (called.t -= dt) <= 0) { called = null; const n = watch().members().find((m) => id(m) === 'nola' && up(m)); if (n && inHands() && flat(n.obj.position, player.pos) < 22) { const y = G.calls.yours; if (about('gus')) now(n, y); else if (about('remy')) now(n, G.calls.yoursRemy.slice(0, -1) + y.slice(y.indexOf(' Marlowe'))); } }
      if (going) fetch(dt); if ((T += dt) < WATCHGUN.every) return; T = 0; const A = area(), s = S().gun, M = watch().members().filter(up); if (!A) return;
      if (!s) {
        // (It lies with whoever of them had it: the first of the others to get there has it from then on.)
        const b = bearer(); if (b && !up(b) && player.dragging !== b) { const m = M.find((x) => x !== b && flat(x.obj.position, b.obj.position) < 1.7 && x.canBeSent()); if (m) { b.gear.haveGun(false); m.gear.haveGun(true); } } return;
      }
      if (s.wordAt != null && clock.total >= s.wordAt) { s.wordAt = null; tell(G.word); const c = c_(); if (c?.blame) crimes.suspect(c); }
      if (player.gone) return;
      // In your hands, and one of them looking: that is proof, whatever they knew.
      if (inHands() && !watch().chase) { const n = M.find((m) => m.seesHero > 0 && (m.aware || 0) >= 0.8 && flat(m.obj.position, player.pos) < WATCHGUN.seen && m.senses); if (n && watch().on) { prove(n); watch().begin([n]); return; } }
      // Whoever comes on whoever had it.
      const v = A.npcs.find((m) => m.person?.id === s.from && !up(m) && !m.gone); if (v) for (const n of M) if (!s.known.includes(id(n)) && !watch().chase && n.canBeSent() && flat(n.obj.position, v.obj.position) < WATCHGUN.find && A.lineOfSight([n.obj.position.x, n.obj.position.y + 1.4, n.obj.position.z], [v.obj.position.x, v.obj.position.y + 0.3, v.obj.position.z])) { say(n, line(G.other, n), { after: 2.4, late: 12 }); act = { n, t: -2.7, own: false }; api.learn(n); break; }
      // Where you have put it down.
      if (!going && !watch().chase) { const d = A.dynamics.find((x) => kindOf(x.id) === WATCHGUN.kind && !x.gone && x !== player.held); if (d) { const p = d.mesh.position, n = M.filter((m) => m.canBeSent() && !watch().occupied(m) && flat(m.obj.position, p) < WATCHGUN.lies && Math.abs(m.obj.position.y - p.y) < 1.5 && A.lineOfSight([m.obj.position.x, m.obj.position.y + 1.4, m.obj.position.z], [p.x, p.y + 0.15, p.z])).sort((a, b) => flat(a.obj.position, p) - flat(b.obj.position, p))[0]; if (n) { director.hold(id(n)); going = { n, d, t: 0, at: null }; } } }
    },
    get going() { return going; },
  };
  const prove = (n) => { api.learn(n); const c = c_(); if (c && !c.proof) crimes.prove(c, true); };
  /** Over to it, down for it, and it is theirs again. */
  function fetch(dt) {
    const { n, d } = going, p = d.mesh.position, o = n.obj.position; going.t += dt; if (!up(n) || !area().dynamics.includes(d) || d === player.held || going.t > 25 || watch().chase || !(n.canBeSent())) { const L = going; going = null; if (!L.n.gone && up(L.n) && !watch().chase) { L.n.chaseEnd(); L.n.handsOn(null); director.release(id(L.n)); } return; }
    if (going.at == null) { if (flat(o, p) > WATCHGUN.take * 0.75) { if ((going.next = (going.next || 0) - dt) <= 0) { going.next = 0.4; n.chase(area().onNav(p.x + (o.x - p.x) * 0.45 / (flat(o, p) || 1), o.y, p.z + (o.z - p.z) * 0.45 / (flat(o, p) || 1)), 2.2); } if (flat(o, p) > WATCHGUN.take || going.t < 0.5) return; } n.chaseEnd(); going.at = 0; n.sendTo(n.constructor.point({ x: o.x, y: o.y, z: o.z }, 'stand', Math.atan2(p.x - o.x, p.z - o.z)), { anim: 'Fixing_Kneeling' }); }
    going.at += dt; if (n.spot) n.spot.yaw = Math.atan2(p.x - o.x, p.z - o.z); H.p.copy(p).setY(p.y + 0.05); H.f.set(p.x - o.x, -0.9, p.z - o.z).normalize(); H.n.set(0, -1, 0); n.handsOn(null, H, Math.min(1, going.at / 0.7) * 0.35, 'watchgun');
    if (going.at < 1.25) return; n.handsOn(null); area().take(d); director.release(id(n)); const t = api.back(n); if (t) say(n, t, { after: 0.7, late: 8 });
  }
  /** What they do as they find that it is not there: Gus reaches over his shoulder for it, Remy looks round on the ground, Nola turns all the way round. */
  function gestures(dt) {
    if (!act) return; const { n } = act, k = id(n); act.t += dt; if (act.t < 0) return; if (!up(n) || act.t > 3 || (act.t > 0.1 && !n.canBeSent())) { if (!n.gone && n.handsFor === 'watchgun') n.handsOn(null); act = null; return; } const y = n.yaw, fx = Math.sin(y), fz = Math.cos(y), o = n.obj.position, s = n.scale;
    if (k === 'gus' && act.own) { const u = Math.min(1, act.t / 0.4) * (act.t < 1.7 ? 1 : 0), w = 0.03 * Math.sin(act.t * 8); H.p.set(o.x - fz * 0.14 * s - fx * 0.13 * s, o.y + (1.42 + w) * s, o.z + fx * 0.14 * s - fz * 0.13 * s); H.f.set(-fx * 0.5, -0.8, -fz * 0.5).normalize(); H.n.set(fx, 0.1, fz).normalize(); n.handsOn(null, u ? H : null, 0, 'watchgun', u * 0.12); }
    else if (k === 'nola' && act.own) { if (n.spot?.temp || n.state === 'act') { act.y0 ??= y; if (n.spot) n.spot.yaw = act.y0 + Math.min(1, act.t / 2) * Math.PI * 2; } }
    else { const a = act.t * 2.2; n.crashAt = { x: o.x + Math.sin(y + Math.sin(a) * 1.2) * 1.1, y: o.y, z: o.z + Math.cos(y + Math.sin(a) * 1.2) * 1.1, t: 0.3, low: !(k === 'gus') }; }
  }
  return api;
}

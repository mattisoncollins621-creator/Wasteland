// Somebody in the water, and everybody else (phase 4, build 2, D-125). The swimming itself is src/swim.js; this is what is
// said and heard of it, who comes to look, and what it costs you: a push seen counts as a blow does (Matt's plan, "being
// seen pushing someone in counts like hitting them"), and somebody who goes under because of you has been killed.
import { makeBarks } from './barks.js';
import { ASHORE } from './swim.js';
import { keyOf } from './witness.js';

/**
 * Who comes to look. near: metres from the water they went into; most: how many; way: metres they will walk for it at the
 * most; apart: metres between them (and from you); ladder: metres they keep off a ladder's head, where somebody is about
 * to come up; stay: seconds they stand on once it is over [least, most]; long: seconds they look at the most.
 * saw: metres from which somebody who saw the push knows the one who goes under for yours.
 */
export const ONLOOK = { near: 18, most: 3, way: 26, apart: 0.9, ladder: 1.5, stay: [1.2, 3.5], long: 34, saw: 45 };
/** How loud each of the water's sounds is beside you, and from how far off it is heard at all (metres). */
export const WATER_SOUNDS = { bodyIn: [1, 60], thrash: [0.8, 40], rung: [0.55, 22], waterOff: [0.7, 20], goUnder: [0.8, 32], stroke: [0.32, 16] };

export function makeOverboard({ save, player, area, witness, bodies, soundAt, hold, show, busy = null, on = () => true }) {
  const barks = makeBarks({ save, player, show, busy: () => !!busy?.(barks.shownAt || -1) });
  const wet = () => { const m = (save.memory ??= {}); return (m.wet ??= {}); };
  const heard = (kind, at, k = 1) => soundAt(kind === 'stroke' ? 'swim' : kind, at, WATER_SOUNDS[kind][0] * k, WATER_SOUNDS[kind][1]);
  const rand = (a, b) => a + Math.random() * (b - a);
  let lookers = [], thrash = null, swimming = false;
  /** Somebody awake with nothing better to do who could say something about it, the nearest first. */
  const about = (p, far, not = []) => area().npcs.filter((n) => n.senses && !n.hostile && !n.sister && !n.script && !n.burning && !n.swim && !n.asleep && n.state !== 'fight' && n.state !== 'hit' && !not.includes(n))
    .map((n) => [n, Math.hypot(n.obj.position.x - p.x, n.obj.position.z - p.z)]).filter(([, d]) => d < far).sort((a, b) => a[1] - b[1]).map(([n]) => n);

  /** The nearest few of the townsfolk who are free come to the edge and look (the named have their own days to see to: they turn their heads). */
  const gather = (n) => {
    const A = area(), p = n.obj.position, M = A.waterMap, h = player.pos;
    for (const m of about(p, ONLOOK.near)) if (m.state !== 'flee') m.eyes = { who: n, t: ONLOOK.long };
    const free = M.brinks.map((b) => ({ ...b, d: Math.hypot(b.x + b.ux - p.x, b.z + b.uz - p.z) })).filter((b) => b.d < 9 && Math.hypot(b.x - h.x, b.z - h.z) > ONLOOK.apart + 0.5
      && !A.water.ladders.some((L) => Math.hypot(b.x - L.x, b.z - L.z) < ONLOOK.ladder)).sort((a, b) => a.d - b.d);
    for (const m of about(p, ONLOOK.near)) {
      if (lookers.filter((l) => l.who === n).length >= ONLOOK.most || !free.length) break;
      if (m.person || m.gunman || !m.agent || m.leaving || !m.canBeSent() || lookers.some((l) => l.n === m)) continue;
      const o = m.obj.position, to = free.reduce((b, c) => (Math.hypot(c.x - o.x, c.z - o.z) + c.d < Math.hypot(b.x - o.x, b.z - o.z) + b.d ? c : b));
      const r = A.query.computePath(o, to), P = r.success ? r.path : null; let len = 0; if (P) for (let i = 1; i < P.length; i++) len += Math.hypot(P[i].x - P[i - 1].x, P[i].z - P[i - 1].z);
      if (!P?.length || len > ONLOOK.way || Math.hypot(P.at(-1).x - to.x, P.at(-1).z - to.z) > 0.6) continue;
      free.splice(free.indexOf(to), 1);
      m.sendTo(m.constructor.point(to, 'stand', Math.atan2(to.ux, to.uz)), { anim: 'Idle_Loop', run: true });
      lookers.push({ n: m, who: n, t: 0, over: 0 });
    }
  };
  const isOver = (w) => w.gone || (!w.swim && !(w.limpNow && w.rag?.inSea)) || w.swim?.phase === 'ashore';
  const lookTick = (dt) => {
    lookers = lookers.filter((l) => {
      l.t += dt; if (isOver(l.who)) l.over += dt;
      const m = l.n, done = m.gone || !m.canBeSent() || l.over > l.stay || l.t > ONLOOK.long; l.stay ??= rand(...ONLOOK.stay);
      if (!done) { if (m.state === 'act') m.timer = Math.max(m.timer, 0.5); return true; }
      if (m.eyes?.who === l.who) m.eyes = null; if (m.state === 'act') m.timer = Math.min(m.timer, 0.4); return false;
    });
  };
  /** One of those looking (or somebody near), to say something. */
  const one = (n, not = []) => lookers.find((l) => l.who === n && !not.includes(l.n) && l.n.senses)?.n || about(n.obj.position, ONLOOK.near, not)[0] || null;

  const api = {
    barks, ONLOOK, get lookers() { return lookers; },
    /** The place's own events about the water and fire: called once it is built (src/main.js, goNow). */
    attach(A) {
      lookers = []; thrash = null; barks.clear(); swimming = !!player.swimming;
      if (!on()) return;
      const pos = (w) => (w.parts ? w.parts[0]?.body.translation() || w.obj.position : w.obj.position);
      A.onOver = (n, by, res) => {
        const mine = by === player; if (player.lock === n) player.unlock();
        const k = keyOf(n); wet()[k] = (wet()[k] || 0) + 1;
        let saw = [];
        if (mine && !n.gunman && !res?.rolled) {
          saw = A.witnesses(n); n.sawIn = saw;
          // (A shove is no crime on dry land. A blow or a shot that sends them in has been counted as what it is: src/main.js, `wronged`.)
          if (res?.attack === 'shove') witness.crime('assault', n, saw, true);
        }
        barks.say('over', n, { late: 1, alive: () => n.swim?.phase === 'fall' });
        const s = saw.filter((m) => m.senses && !m.asleep)[0];
        if (s) barks.say('push', s, { after: 1.3 });
        gather(n);
        const p1 = one(n, [s]); if (p1) barks.say('pier', p1, { after: s ? 4.4 : 1.5, late: 3 });
        if (!s) { const p2 = one(n, [p1]); if (p2) barks.say('pier', p2, { after: 5, late: 3, strict: true }); }
        if (mine && !n.gunman && !(save.memory.own ??= []).includes('selfPush') && barks.say('selfPush', null, { after: 3, late: 8, strict: true })) save.memory.own.push('selfPush');
      };
      A.onIntoWater = (w, hard) => { const p = pos(w); heard('bodyIn', p, Math.min(1, 0.45 + hard / 9)); };
      A.onSurfaced = (n) => { if (n.burnedAt && n.dousedAt && performance.now() - n.dousedAt < 9000) return; barks.say('in', n, { after: 0.7, alive: () => !!n.swim?.afloat }); };
      A.onStroke = (n, vol = 1) => heard('stroke', n.obj.position, vol);
      A.onThrash = (n, k) => { const p = n.obj.position, d = Math.hypot(p.x - player.pos.x, p.z - player.pos.z), v = WATER_SOUNDS.thrash[0] * k * Math.max(0, 1 - d / WATER_SOUNDS.thrash[1]); thrash = Math.max(thrash || 0, v); };
      A.onRung = (n) => heard('rung', n.obj.position);
      A.onOutOfWater = (n) => heard('waterOff', n.obj.position);
      A.onLeap = () => {};
      /** What they do and say, standing there dripping: { do, stay } for src/swim.js. */
      A.onAshore = (n, S) => {
        const id = n.person?.id || (n.gunman ? 'drifter' : null), o = { after: 0.45 }, mine = S.by === player;
        let L = null;
        if (mine && id && barks.hasOwn(id) && !barks.saidOwn(id)) L = barks.own(id, n, o);
        else if (mine && ((id && barks.saidOwn(id)) || (!id && wet()[keyOf(n)] > 1))) L = barks.say('again', n, { ...o, strict: true });
        else if (!n.burnedAt || !n.dousedAt) L = S.fights ? barks.say('fight', n, o) : barks.say('home', n, o);
        return L ? { do: L.do, stay: L.stay || Math.max(ASHORE.stand[0], 1.2 + L.text.length * 0.045) } : null;
      };
      A.onGoingUnder = (n) => { heard('goUnder', n.obj.position); const m = one(n); if (m) barks.say('under', m, { after: 1.6 }); };
      A.onDrowned = (n, by) => {
        // (Whoever saw you put them in, if they are still about, and whoever can see you now.)
        if (by === player && !n.gunman) { const p = n.obj.position, now = A.witnesses(n); witness.crime('killing', n, [...new Set([...now, ...(n.sawIn || []).filter((m) => m.senses && Math.hypot(m.obj.position.x - p.x, m.obj.position.z - p.z) < ONLOOK.saw)])]); }
      };
      A.onSaved = () => {};
      A.onAlight = (n) => {
        if (n.gunman && !n.agent) return; const awake = () => !!n.burning && !n.burning.out && n.sheet.alive && n.state !== 'down';
        if (awake()) barks.say('burning', n, { after: 0.5, late: 3, alive: awake });
        const m = about(n.obj.position, 20, [n])[0]; if (m) barks.say('alight', m, { after: 2.4, late: 3.5, alive: () => !!n.burning && !n.burning.out && n.sheet.alive, not: A.waterNear?.(n.obj.position, 40) ? null : 'harbor' });
      };
    },
    /** Their fire is out and they are alive to say so. */
    doused(n, how) { n.dousedAt = performance.now(); barks.say('out', n, { after: how === 'water' ? 1.6 : 0.8, late: 7, alive: () => n.sheet.alive && !n.gone && n.state !== 'down' && !n.swim?.under }); },
    tick(dt) {
      lookTick(dt); barks.tick(dt);
      hold('thrash', thrash || 0); thrash = null;
      // You have gone in yourself.
      if (!!player.swimming !== swimming) {
        swimming = !!player.swimming;
        if (swimming && on()) {
          barks.say('selfIn', null, { after: 0.6, strict: true });
          const m = about(player.pos, 20).find((x) => x.state !== 'flee'); if (m) barks.say('marlowe', m, { after: 2.2, strict: true });
        }
      }
    },
    /** Hours have gone by at once (you waited, or slept): whoever was afloat out cold has not been saved. */
    passed(mins) { if (mins >= 1) for (const n of [...area().npcs]) if (n.state === 'down' && n.limpNow && n.rag?.inSea && !n.rag.hold) n.drown(); },
  };
  barks.answer = (n) => about(n.obj.position, 12, [n]).find((m) => m.state !== 'flee') || null;
  return api;
}

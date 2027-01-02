// Warning somebody off, and yelling at them (phase 4, build 6's second half, D-156). G at whoever you are looking at, or the D-pad's left held: tapped, you warn them; held, you
// yell. Everybody in town has one way of taking it, and always the same: some are scared of you, some get angry, some could not care less, and four of them only look at
// you. Do it again and the scared ones run, the angry ones tell you to say it one more time, and if you do it is a fight. Yelling is a noise, and it is heard.
// The words are part 14, section 4, of the plan document's "Phase 4 words" (src/data/yell.json).
import { clock } from './clock.js';
import { NEVER_FIGHT } from './swim.js';
import WORDS from './data/yell.json';

/**
 * far     metres at which somebody can be warned, and yelled at; wide: how far off the middle of the screen they may be, as a cosine; close: within these metres, this far off
 * loud    metres it is heard; again: game minutes in which it is still the same quarrel; rest: seconds between one and the next
 * tempers of the townsfolk with no name, by how steady they are: under the first they are scared, over the second angry, and between them they do not care
 * off     metres a scared one goes; back: seconds until they go back to what they were doing; runs: seconds they run for; face: seconds it shows in their face
 * near    how often somebody else has something to say about it, from how far, and seconds until anybody does again
 */
export const YELL = { far: [7, 14], wide: 0.965, close: [3.2, 0.7], loud: [7, 24], again: 180, rest: 0.9, tempers: [0.44, 0.62], off: [6, 9], back: 9, runs: 12, face: 7, near: [0.55, 12, 25] };
const OVER_40 = new Set(['odessa', 'marguerite', 'verna']), BUSY = new Set(['down', 'dead', 'burn', 'swim', 'held', 'script', 'yield', 'take']);
const rand = (a, b) => a + Math.random() * (b - a);

/** player; area(); barks: { resting(t), heard(L), put(n, L, o) }; say(n, line, ms): said out loud now, instead of whatever is on the screen (n null: you); parent(): what you call the one you lost; free(): whether you can. */
export function makeYell({ player, area, barks, say, parent = () => 'mother', free = () => true }) {
  const known = new Map(), later = []; let now = 0, last = -9, nearT = -99;
  const keyOf = (n) => n.person?.id || (n.gunman ? 'drifter' : 'f' + n.index), at = (n) => n.obj.position;
  /** One that has not been said for a while, or the plainest (the first). */
  const pick = (L, ok = () => true) => { const all = [].concat(L).filter(ok), up = all.filter((t) => !barks.resting(t)); return up.length ? up[Math.floor(Math.random() * up.length)] : all[0]; };
  const old = (n) => (n.person ? OVER_40.has(n.person.id) : /gray|grey|white|silver/i.test(`${n.look?.hair || ''}${n.look?.beardHair || ''}`) || (n.look?.head && /elder|old|gray/.test(n.look.head)));
  const temper = (n) => WORDS.temper[keyOf(n)] || ((n.nerve ?? 0.5) < YELL.tempers[0] + (player.sheet.perk('wise') ? 0.12 : 0) ? 'scared' : (n.nerve ?? 0.5) > YELL.tempers[1] ? 'angry' : 'calm');
  const quarrel = (n) => { const k = keyOf(n), q = known.get(k); if (q && clock.total - q.at < YELL.again && clock.total >= q.at) return q; const fresh = { n: 0, at: clock.total }; known.set(k, fresh); return fresh; };
  /** Whoever it was said to answers at once, over the top of whatever else is being said; somebody else waits their turn. */
  const answer = (n, text) => { if (text) later.push({ n, t: rand(0.75, 1), go: () => { if (BUSY.has(n.state)) return; barks.heard({ text }); say(n, text); } }); return text; };
  const other = (n, text) => { barks.put(n, { text }, { after: 3, late: 6, alive: () => !n.gone && n.sheet.alive && !BUSY.has(n.state) }); return text; };
  /** They turn to you where they stand, if they are only standing or walking. */
  const face = (n, secs = 5) => { n.eyes = { who: player, t: secs }; if (n.gunman || n.gear || !n.canBeSent?.() || n.leaving || (n.state === 'act' && (n.spot?.type === 'sit' || n.spot?.type === 'sleep' || n.work))) return; const o = at(n); n.sendTo(n.constructor.point(o, 'stand', Math.atan2(player.pos.x - o.x, player.pos.z - o.z))); n.timer = secs + 1; done(n, secs); };
  const done = (n, secs) => { for (let i = later.length - 1; i >= 0; i--) if (later[i].n === n && !later[i].go) later.splice(i, 1); later.push({ n, t: secs }); };
  /** Away from you, and quickly, but not running for their life. */
  const backOff = (n) => {
    if (!n.canBeSent?.() || n.leaving) return false; const A = area(), o = at(n), way = Math.atan2(o.x - player.pos.x, o.z - player.pos.z); let best = null, far = 0;
    for (const a of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) { const r = rand(...YELL.off), q = A.onNav(o.x + Math.sin(way + a) * r, o.y, o.z + Math.cos(way + a) * r), d = Math.hypot(q.x - player.pos.x, q.z - player.pos.z) - Math.abs(a) * 0.8; if (Math.abs(q.y - o.y) < 1 && d > far) { far = d; best = q; } }
    // (Their back to a wall, or something in the way of all of those: anywhere further off that they can walk to.)
    const was = Math.hypot(o.x - player.pos.x, o.z - player.pos.z); if (!best || far < was + 1.5) { best = null; far = Infinity; for (let i = 0; i < 14; i++) { const q = n.randomPlace(A), d = Math.hypot(q.x - player.pos.x, q.z - player.pos.z); if (Math.abs(q.y - o.y) < 1.5 && d > was + 3 && d < far) { far = d; best = q; } } }
    if (!best) return false; n.sendTo(n.constructor.point(best, 'stand', Math.atan2(player.pos.x - best.x, player.pos.z - best.z)), { run: true }); n.timer = YELL.back; done(n, YELL.back); return true;
  };
  const api = {
    YELL, WORDS, temper, last: null,
    /** Whoever you are looking at, near enough to be told: kind 0 to warn them, 1 to yell. */
    target(kind = 1) {
      const A = area(); if (!A || !free()) return null; const c = player.camera.position, f = player.camera.getWorldDirection(api._f ??= c.clone()), h = Math.hypot(f.x, f.z) || 1; let best = null, top = -1;
      for (const n of A.npcs) {
        if (!n.senses || n.gone || n.asleep || n.limpNow || BUSY.has(n.state) || n.sister || n.script) continue; const o = at(n), dx = o.x - c.x, dz = o.z - c.z, d = Math.hypot(dx, dz); if (d > YELL.far[kind] || Math.abs(o.y + 1.6 - c.y) > 3) continue;
        const cos = (dx * f.x + dz * f.z) / (h * (d || 1)); if (cos < (d < YELL.close[0] ? YELL.close[1] : YELL.wide)) continue; const v = cos * 4 - d * 0.03; if (v > top && A.lineOfSight([c.x, c.y, c.z], [o.x, o.y + 1.5, o.z])) { top = v; best = n; }
      }
      return best;
    },
    /** kind: 'warn' or 'yell'. Returns { n, you, temper, times, says }, or null if there is nobody there to hear it. */
    go(kind, n = api.target(kind === 'yell' ? 1 : 0)) {
      if (!n || now - last < YELL.rest || !free()) return null; last = now; const loud = kind === 'yell', q = quarrel(n); q.n++; q.at = clock.total; const armed = player.armed || !!player.wields;
      const you = pick(armed ? WORDS.armed : q.n > 1 ? WORDS.again : WORDS[kind]); barks.heard({ text: you }); say(null, you, 2400); area().noise(player.pos, YELL.loud[loud ? 1 : 0], player, loud ? 'yell' : 'talk');
      let T = temper(n), says = null; if (T === 'angry' && player.armed && !n.gear) T = 'scared';      // (with a gun out, nobody without one says it twice)
      const R = { n, you, temper: T, times: q.n, says: null }; api.last = R; if (['fight', 'hit', 'gun', 'flee'].includes(n.state)) return R;
      const W = WORDS[T], out = area().id === 'town';
      if (T === 'look') face(n, 4);
      else if (T === 'calm') { n.eyes = { who: player, t: 3 }; const h = clock.hour, day = (t) => (/morning/.test(t) ? h < 12 : true) && !(n.gunman && /\?/.test(t)) && !(/keep going/.test(t) && n.state === 'act' && Math.random() < 0.5); says = q.n > 1 ? W.again : pick(h >= 17 ? [...W.say.filter((t) => !/morning/.test(t)), W.evening] : W.say, day); }
      else if (T === 'scared') { n.mood = { kind: 'fear', t: YELL.face }; if (q.n > 1 && n.scare?.(player, YELL.runs)) says = pick(W.again); else { says = pick(W.say); later.push({ n, t: 1.05, go: () => backOff(n) || face(n, 4) }); n.eyes = { who: player, t: 1.2 }; } }
      else {
        n.mood = { kind: 'anger', t: YELL.face }; const fights = !(n.person && NEVER_FIGHT.has(n.person.id)) && n.canBeSent?.() && !n.leaving;
        if (q.n > 2 && fights) { says = pick(W.fight, (t) => !(n.person?.id === 'odessa' && /hell/.test(t))); later.push({ n, t: 1.7, go: () => { if (player.gone || player.down || !n.canBeSent()) return; n.helps = n; n.startFight(player); } }); face(n, 6); q.n = 1; }
        else { says = q.n > 1 ? W.again : pick(W.say, (t) => (!/street/.test(t) || out) && (!/mother/.test(t) || old(n)) && !(n.person?.id === 'odessa' && /hell/.test(t))); face(n, 6); }
      }
      if (says) { says = says.replaceAll('(mother)', parent()); if (n.state === 'act') says = says.replace(' *They keep going.*', ''); R.says = answer(n, says); }
      if (loud && now - nearT > YELL.near[2] && Math.random() < YELL.near[0]) { const m = area().npcs.filter((x) => x !== n && x.senses && !x.asleep && !x.gunman && !x.sister && x.canBeSent?.() && Math.hypot(at(x).x - player.pos.x, at(x).z - player.pos.z) < YELL.near[1]).sort((a, b) => Math.hypot(at(a).x - player.pos.x, at(a).z - player.pos.z) - Math.hypot(at(b).x - player.pos.x, at(b).z - player.pos.z))[0]; if (m) { nearT = now; m.eyes = { who: player, t: 5 }; R.near = other(m, pick(WORDS.near)); } }
      return R;
    },
    tick(dt) {
      now += dt; for (let i = later.length - 1; i >= 0; i--) { const L = later[i]; if ((L.t -= dt) > 0) continue; later.splice(i, 1); if (L.n.gone || !L.n.sheet.alive) continue; if (L.go) L.go(); else if (L.n.canBeSent?.() && !L.n.leaving) { if (L.n.onFree) L.n.onFree(); else L.n.timer = Math.min(L.n.timer ?? 0, 0.5); } }
    },
    /** Another place: nobody here has been yelled at. */
    enter() { later.length = 0; },
  };
  return api;
}

// Getting caught, and keeping people quiet (phase 4, build A, D-140). The rules are part 2 of the plan document's "Phase 4 words", and every
// line is there or in parts 3 and 4 (src/data/law.json).
//
// An owner who sees you take something of theirs, or still in their room after being told, says so to your face, and you can talk your way
// out of it, pay, put it back, or go. Anybody else who saw keeps it to themselves for a little while before they tell (src/crimes.js): speak to
// them in that time and they can be paid or frightened into silence, some of them. It can come out later all the same.
import { clock } from './clock.js';
import { cash } from './job.js';
import { item, kindOf, kindOfKey } from './items.js';
import { keyOf } from './witness.js';
import { groupOfId, STANDING } from './standing.js';
import { PERK } from './perks.js';
import { LAW_WORDS as W, KEEPS_QUIET, WRITES_DOWN, ON_WATCH, familyOf } from './crimes.js';

/**
 * talk     how hard it is to talk an owner round, more for what is worth more, to a most; room: about a room. again: game days before the same person can be talked round again
 * pay      Betties an owner takes: so much for each Betty the thing is worth, and so much more; room: for walking about their room
 * hush     Betties a witness wants, by what they saw; folk: how many in ten of the townsfolk take it
 * scare    how hard they are to frighten with words, and with a fist; nerve: harder for one with a cool head
 * lock     and with a pick in their lock: how hard to talk round, and what it takes to pay them (D-158)
 * near     metres from which an owner speaks to you where they stand; come: seconds they will spend coming up to you first; wait: seconds after your hand has closed on it
 */
export const CAUGHT = { talk: [12, 0.6, 45], room: 10, again: 3, pay: [2, 4], payRoom: 8, hush: { steal: 8, small: 6, break: 12, hurt: 20, kill: 60 }, folk: 6, scare: [24, 34], nerve: 12, near: 5, come: 9, wait: 0.55, lock: [24, 10] };
/** Who can be bought (part 2): yes; no; bad: and holding it out is a second offense; none: they were not going to tell. */
const BUY = { amos: 'yes', corwin: 'yes', lottie: 'yes', marguerite: 'yes', odessa: 'bad', hester: 'bad', gus: 'bad', junie: 'no', verna: 'no', remy: 'bad', nola: 'bad', eli: 'none', beau: 'none', royce: 'none', drifter: 'none', faye: 'file', price: 'file' };
const FEARS = new Set(['amos', 'corwin']);
const hash = (n) => { let t = Math.imul((n + 3) * 7919, 0x9e3779b1) >>> 0; t = Math.imul(t ^ (t >>> 15), 0x85ebca6b) >>> 0; return (t ^ (t >>> 13)) >>> 0; };

/**
 * player; area(); crimes; witness; standing; talk (src/talk.js); barks (what has been said lately); ready(): whether a conversation can open now;
 * free(n): whether they can speak; unstall(kind): a thing taken from the stall is back on it; parent(): what you call the parent you lost; heard(kind): a sound; self(which). forgive(n): what they say as they let it go, once a week (src/perks.js, Honest Mistake), or null.
 */
export function makeCaught({ player, area, crimes, witness, standing, talk, barks, ready, free, returned = () => {}, unstall = () => {}, went = () => {}, parent = () => 'mother', heard = () => {}, self = () => {}, crossed = () => {}, forgive = () => null }) {
  const S = () => crimes.state, C = W.caught, F = C.folk, Y = W.you, now = () => clock.total;
  const sheetOf = (n) => (n.gunman ? C.drifter : (n.person && C[n.person.id]) || null), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let pending = null, refs = new Map(), shoes = new Set(), his = 0;
  /** One of the shared lines: one that has not been heard for three days, or the plain one. */
  const shared = (list) => { const up = list.filter((t) => !barks.resting(t)), t = up.length ? up[Math.floor(Math.random() * up.length)] : list[0]; barks.heard({ text: t }); return t; };
  const line = (n, own, folk = own) => { const s = sheetOf(n)?.[own]; return s ? s.replaceAll('the player’s', 'your').replaceAll('(mother)', parent()).replaceAll('(Name)', player.sheet.name.split(' ')[0]) : shared(F[folk]); };
  const own = (n) => n.person?.id || (n.gunman ? 'drifter' : null), last = (say, o = {}) => ({ say, last: true, ...o });
  const speechFor = (c) => (c.room ? CAUGHT.room : c.kind === 'break' ? CAUGHT.lock[0] : Math.min(CAUGHT.talk[2], CAUGHT.talk[0] + (c.worth || 0) * CAUGHT.talk[1]));
  const priceOf = (c) => (c.room ? CAUGHT.payRoom : c.kind === 'break' ? CAUGHT.lock[1] : Math.ceil((c.worth || 0) * CAUGHT.pay[0]) + CAUGHT.pay[1]);

  /** What was taken is yours now, and no longer stolen. */
  const keep = (c) => { const r = refs.get(c.id); if (!r) return; if (r.pocket) { for (const x of r.pocket.got) if (player.sheet.stack(x.key) >= x.n) { player.sheet.remove(x.key, x.n); player.sheet.add(x.kind, x.n); } return; } if (r.held) { r.held.marks = r.held.marks ? Object.fromEntries(Object.entries(r.held.marks).filter(([k]) => k !== 's')) : null; return; } for (const x of r.items) if (player.sheet.stack(x.key) >= x.n) { player.sheet.remove(x.key, x.n); player.sheet.add(x.kind, x.n); } };
  /** It goes back where it lay. */
  const giveBack = (c) => {
    const r = refs.get(c.id), A = area(); if (!r) return false; if (r.pocket) { if (!r.pocket.n.gone) returned(r.pocket.n, r.pocket.got, r.pocket.money); heard('pickup'); return true; }
    if (r.held) { if (A.dynamics.includes(r.held)) { if (player.held === r.held) player.putDown?.(); A.removeLoose(r.held); } } else for (const x of r.items) player.sheet.remove(x.key, x.n);
    if (r.stall) unstall(r.kind); else if (r.lay && A.id === c.place) { A.taken?.delete(r.id); A.brokenAt?.delete(r.id); const d = A.loose(r.id, r.kind, [r.lay.x, r.lay.y + 0.01, r.lay.z]); if (d) { d.owner = c.whose; if (r.sale) d.sale = r.sale; if (r.turn) d.body.setRotation(r.turn, true); } }
    heard('pickup'); return true;
  };

  /** An owner (or one of their family) has you: what they say, and what you can. `after`: talking has not worked. */
  const caughtNode = (n, c, say = null, after = false) => {
    const key = keyOf(n), s = sheetOf(n), price = priceOf(c), tried = S().tries[key], can = !after && !(tried != null && clock.day - tried < CAUGHT.again), r = refs.get(c.id);
    say ??= c.room ? line(n, 'still') : s?.stealElse && r?.kind !== 'mug' ? s.stealElse : line(n, 'steal');
    const end = (how, text) => { if (c.his) c.done = true; else crimes.settle(c, how); refs.delete(c.id); return last(text); };
    const replies = [];
    if (can) replies.push({ you: Y.caught.talk, check: { skill: 'speech', hard: speechFor(c) }, do: [() => { S().tries[key] = clock.day; }], passGo: () => { keep(c); return end('talked', line(n, 'round')); }, failGo: () => caughtNode(n, c, line(n, 'not'), true) });
    if (player.sheet.money >= price) replies.push({ you: Y.caught.pay, tag: cash(price), goto: () => { player.sheet.money -= price; heard('coins'); keep(c); return end('paid', line(n, 'paid')); } });
    // (Once talking has failed, putting it back is a small thing they remember, and not nothing.)
    if (!c.room && r) replies.push({ you: Y.caught.back, goto: () => { giveBack(c); went(c.what || []); if (after && !c.his) { witness.note(key, 'refused'); standing.move(c.group, STANDING.moves.jobFail); } return end('back', line(n, 'back')); } });
    return { say, replies, leave: { you: Y.caught.go }, left: [() => leftIt(n, c)] };
  };
  /** Something small: in their room after being told, or a thing worth next to nothing. */
  const small = (c) => c.room || (c.kind === 'steal' && (c.worth || 0) <= PERK.mistake.worth);
  /** They let it go, and what you took is yours. */
  const letGo = (n, c) => { const t = small(c) ? forgive(n) : null; if (!t) return null; return { say: t, last: true, do: [() => { keep(c); refs.delete(c.id); if (c.his) c.done = true; else crimes.settle(c, 'let go'); api.forgave = c; }] }; };
  /** You went, and said nothing: it counts, and they caught you at it, which is proof. */
  const leftIt = (n, c) => {
    refs.delete(c.id); if (c.his) { if (!c.done) { c.done = true; crossed(n, c); } return; }      // (the drifter: he settles it himself)
    const key = keyOf(n); witness.note(key, c.room || c.kind === 'break' ? 'trespass' : 'theft');
    if (c.room) { crimes.settle(c, 'room'); witness.offence('trespass', { group: groupOfId(key), owner: key, seen: [n] }); crimes.prove(crimes.small('trespass', [key], key)); return; }
    if (KEEPS_QUIET.has(key)) { crimes.settle(c, 'let go'); return; }                 // (Eli does nothing about it)
    if (WRITES_DOWN.has(key)) { standing.move('cult', c.kind === 'break' ? STANDING.moves.trespass : STANDING.moves.theft); crimes.settle(c, 'filed'); return; }
    crimes.told(c, key); crimes.prove(c);
  };

  // ---- Somebody who saw you, before they have told ----
  /** What `n` is keeping to themselves just now. */
  const holds = (n) => { const k = keyOf(n); return crimes.open.filter((c) => c.wait[k] != null || (!c.done && c.seen.includes(k) && !c.told.includes(k) && (KEEPS_QUIET.has(k) || WRITES_DOWN.has(k)) && !c.spoke?.includes(k) && now() - c.t < 120)); };
  const nerveOf = (n) => (n.nerve ?? 0.5);
  const sawNode = (n, say = null, noMoney = false) => {
    const L = holds(n); if (!L.length) return null; const key = keyOf(n), id = own(n), buy = id ? BUY[id] || 'no' : hash(n.index) % 10 < CAUGHT.folk ? 'yes' : 'no', worst = Math.max(...L.map((c) => CAUGHT.hush[c.kind] || 8)), price = Math.round(worst + Math.max(0, ...L.map((c) => (c.kind === 'steal' ? c.worth * 0.5 : 0))));
    const spoke = () => { for (const c of L) (c.spoke ??= []).push(key); }, hush = (how) => { spoke(); for (const c of L) crimes.quiet(c, key, how); };
    const s = sheetOf(n), away = id === 'lottie' && !(area().id === 'pub' && n.state === 'act' && n.spot?.name === 'bar'); say ??= away && s.sawAway ? s.sawAway : line(n, 'saw');
    const replies = [];
    if (!noMoney && player.sheet.money >= price) replies.push({ you: Y.saw.pay, tag: cash(price), goto: () => {
      const text = id ? line(n, 'money') : shared(buy === 'yes' ? F.moneyYes : F.moneyNo);
      if (buy === 'yes') { player.sheet.money -= price; heard('coins'); hush('money'); return last(text); }
      if (buy === 'none') { if (id === 'drifter') { player.sheet.money -= price; heard('coins'); } spoke(); return last(text); }
      if (buy === 'file') { standing.move('cult', STANDING.moves.jobFail); spoke(); return last(text); }
      if (buy === 'bad') { standing.move(groupOfId(id), STANDING.moves.trespass); crimes.addFine(crimes.LAW.fines.bribe, null, true); }
      return sawNode(n, text, true);
    } });
    const lean = (skill) => {
      const passes = id ? FEARS.has(id) : null, hard = CAUGHT.scare[skill === 'strength' ? 1 : 0] + (id ? 0 : (nerveOf(n) - 0.5) * 2 * CAUGHT.nerve) - (player.sheet.perk('wise') ? PERK.wise.easier : 0);
      const after = (ok) => {
        spoke();
        if (buy === 'none' || buy === 'file') { witness.like(id, false); standing.move(groupOfId(id), STANDING.moves.jobFail); return last(line(n, 'scare')); }
        if (ok && passes !== false) { hush('scare'); return last(id ? line(n, 'scareYes') : shared(F.scareYes)); }
        for (const c of L) if (c.wait[key] != null) c.wait[key] = Math.min(c.wait[key], now() + crimes.LAW.pressed);         // (one try; and they go and tell of that, too)
        standing.move(groupOfId(id || ''), STANDING.moves.jobFail); return last(s?.scareNo || s?.scare || shared(F.scareNo));
      };
      return { you: skill === 'strength' ? Y.saw.strength : Y.saw.talk, check: { skill, hard }, passGo: () => after(true), failGo: () => after(false) };
    };
    replies.push(lean('speech'), lean('strength'));
    return { say, replies, leave: { you: Y.saw.leave }, left: [spoke] };
  };

  const api = {
    CAUGHT, get pending() { return pending; }, holds, sawNode, caughtNode, buys: (n) => { const id = own(n); return id ? BUY[id] || 'no' : hash(n.index) % 10 < CAUGHT.folk ? 'yes' : 'no'; },
    /** Whose room it is, in their own words (their own bed or house; anywhere else of theirs, the shared one). */
    roomLine(n, zone) { const s = sheetOf(n), bed = /^(pub-|house)|back$/.test(zone.id); if (s?.room && bed) return s.room; const t = shared(F.room); if (/shoes/.test(t)) shoes.add(keyOf(n)); return t; },
    /** You are still in their room, or back in it: they come and say so. */
    room(n, zone) { const c = crimes.record('small', { what: 'trespass', whose: n.person.id, place: area().id, at: [player.pos.x, player.pos.z], seen: [keyOf(n)] }); c.room = true; const s = sheetOf(n); let say = null; if (!s) { const k = keyOf(n); say = shoes.has(k) ? F.still[1] : F.still[0]; } api.confront(n, c, say); return c; },
    /**
     * Something of `whose` is in your hands or your pack. from: { d, kind, items: [{ key, kind, n }], held } what it was and where it lay; seen: who saw (or whoever can see you now).
     * Returns { kind, seen, group, moved, crime }.
     */
    theft({ whose = null, group = null, worth = 0, what = null, from = null, seen = null, owner = true, pocket = null } = {}) {
      const A = area(), who = seen || A.witnesses(), keys = who.map(keyOf), p = player.pos;
      const c = crimes.record('steal', { whose, group: group || groupOfId(whose || ''), what, worth, place: A.id, at: [p.x, p.z], seen: keys });
      if (from) refs.set(c.id, from); while (refs.size > 12) refs.delete(refs.keys().next().value);
      // (Your hand in their pocket, D-152: `pocket` { n, got, money, felt, say }. Felt, they have you by it, and say so to your face; the watch have no need to ask.)
      if (pocket) {
        if (pocket.got.length || pocket.money) refs.set(c.id, { pocket, items: [] });
        if (pocket.felt) { const { n } = pocket, key = keyOf(n), say = pocket.say || shared(pocket.got.length || pocket.money ? F.pocket.filter((x) => !/nothing in it/.test(x)) : F.pocket); if (ON_WATCH.has(key)) { c.seen.push(key); crimes.hold(c); return (witness.last = { kind: 'theft', seen: keys.length + 1, group: c.group, moved: 0, crime: c, caught: true, said: say }); } if (keys.length) crimes.hold(c); api.confront(n, c, say); return (witness.last = { kind: 'theft', seen: keys.length + 1, group: c.group, moved: 0, crime: c, caught: true }); }
      }
      const at = owner && whose ? who.find((n) => n.person && familyOf(whose).includes(n.person.id) && n.state !== 'flee' && !n.asleep) : null;
      if (at) api.confront(at, c);
      else if (who.length) { crimes.hold(c); for (const n of who) n.eyes = { who: player, t: 6 }; }
      else if (whose && from) c.noticeAt = Math.round(now() + crimes.LAW.notice[0] + Math.random() * (crimes.LAW.notice[1] - crimes.LAW.notice[0]));
      return (witness.last = { kind: 'theft', seen: who.length, group: c.group, moved: 0, crime: c, caught: !!at });
    },
    /**
     * You have taken something of the drifter's, and he saw (D-155). It is nobody's business but his: nothing goes on the record, and he has you the way an owner does
     * (part 3's words). Go without an answer, and he goes for his gun (`crossed`). n: him, or null if he did not see.
     */
    robbed(n, { worth = 0, what = null, from = null } = {}) { if (!n) return { kind: 'theft', seen: 0, his: true }; const c = { id: `his${(his += 1)}`, his: true, kind: 'steal', whose: 'drifter', worth, what, place: area().id, seen: ['drifter'], told: [], wait: {} }; if (from) refs.set(c.id, from); api.confront(n, c); return { kind: 'theft', seen: 1, his: true, caught: true }; },
    /** Whether a stolen thing (a line of your pack) was taken from `n`, or from their family. */
    theirs(n, key) { const kind = kindOfKey(key), id = n.person?.id; return !!id && crimes.open.some((c) => c.kind === 'steal' && c.whose && familyOf(c.whose).includes(id) && c.what?.includes(kind)); },
    /**
     * You have held something stolen out to somebody who buys things (D-155; Matt, Dec 29). Their own: they have you, as an owner does. Somebody else's: they know what
     * they have seen, and will tell of it unless they are paid or talked out of it. One of them telling is suspicion, not proof. x: { key, kind, n } what it was; say: their line.
     */
    offered(n, x, say) {
      const key = keyOf(n), kind = kindOfKey(x.key), own = api.theirs(n, x.key), L = crimes.open.filter((c) => c.kind === 'steal' && c.what?.includes(kind)), p = player.pos, worth = (item(x.key).worth || 0) * x.n;
      if (own) { const c = L.find((k) => k.whose && familyOf(k.whose).includes(n.person.id)); if (!refs.get(c.id)) refs.set(c.id, { kind, items: [{ key: x.key, kind, n: x.n }] }); if (!c.seen.includes(key)) c.seen.push(key); c.noticeAt = null; api.confront(n, c, say); return c; }
      const c = L.find((k) => !k.told.includes(key)) || crimes.record('steal', { what: [kind], worth, place: area().id, at: [p.x, p.z] }), seen = c.seen; c.seen = [key]; crimes.hold(c); c.seen = [...new Set([...seen, key])]; if (c.spoke) c.spoke = c.spoke.filter((k) => k !== key);
      if (pending) { if (pending.c !== c && !pending.node) leftIt(pending.n, pending.c); } pending = { n, c, say, node: () => sawNode(n, say) || last(say), t: 0, sent: false }; return c;
    },
    /**
     * `n` has seen you with a pick in a lock of `whose` (D-158). crime: the record of it, if somebody has seen it already. say: they have the lock themselves, and this is what they say to your
     * face; anybody else keeps it for a while, and then tells. Returns the record.
     */
    atLock(n, { whose, crime = null, say = null }) {
      const key = keyOf(n), p = player.pos, c = crime && !crime.done ? crime : crimes.record('break', { whose, place: area().id, at: [p.x, p.z] }); c.noticeAt = null;
      if (say) { if (!c.seen.includes(key)) c.seen.push(key); api.confront(n, c, say); return c; }
      if (!c.seen.includes(key)) { const was = c.seen; c.seen = [key]; crimes.hold(c); c.seen = [...was, key]; n.eyes = { who: player, t: 6 }; } return c;
    },
    /** You have got into a lock of `whose` and nobody has seen it: the record of it, or the one of a few hours ago, if that was theirs too. It is known once they find it (src/locks.js). */
    brokeIn(whose) { const p = player.pos; return crimes.open.find((c) => c.kind === 'break' && !c.known && !c.seen.length && c.whose && familyOf(c.whose).includes(whose) && now() - c.t < 720) || crimes.record('break', { whose, place: area().id, at: [p.x, p.z] }); },
    confront(n, c, say = null) { if (pending) { if (pending.c !== c && !pending.node) leftIt(pending.n, pending.c); } pending = { n, c, say, t: 0, sent: false }; },
    /** What somebody opens with when you speak to them (src/talk.js, `first`). */
    first(n) {
      const key = keyOf(n), how = crimes.cameOut(key);
      if (how) { const s = sheetOf(n), t = s ? s.out || s[how === 'money' ? 'outMoney' : 'outScare'] : shared(how === 'money' ? F.outMoney : F.outScare); if (t) return { say: t, then: 'hub' }; }
      return ON_WATCH.has(key) ? null : sawNode(n);
    },
    /** Whether `n` saw something and has not told yet (the prompt says so). */
    knows(n) { return !!n && !ON_WATCH.has(keyOf(n)) && crimes.open.some((c) => c.wait[keyOf(n)] != null); },
    /** Each frame of play. */
    tick(dt) {
      if (!pending) return; const P = pending, { n, c } = P, gone = P.node ? () => {} : leftIt; P.t += dt;
      if (n.gone || !n.sheet.alive || ['down', 'dead', 'fight', 'hit', 'flee', 'swim', 'burn'].includes(n.state) || area().npcs.indexOf(n) < 0) { pending = null; gone(n, c); return; }
      if (P.t < CAUGHT.wait) return; const d = flat(n.obj.position, player.pos);
      if (d > CAUGHT.near * 2.6) { pending = null; gone(n, c); if (P.sent) n.onFree?.(); return; }          // (well away already)
      if (d > CAUGHT.near && P.t < CAUGHT.come) { if (n.canBeSent?.() && (P.next = (P.next || 0) - dt) <= 0) { P.next = 0.6; P.sent = true; const o = n.obj.position, k = 1.5 / (d || 1), to = area().onNav(player.pos.x + (o.x - player.pos.x) * k, player.feet()[1], player.pos.z + (o.z - player.pos.z) * k); n.timer = 30; n.sendTo(n.constructor.point(to, 'stand', Math.atan2(player.pos.x - to.x, player.pos.z - to.z)), { run: true }); } return; }
      // (You have got away from them, out of the door or down the street: that is going, and saying nothing.)
      if (d > CAUGHT.near * 2) { pending = null; gone(n, c); if (P.sent) n.onFree?.(); return; }
      if (!ready() || !free(n)) { if (P.t > CAUGHT.come + 12) { pending = null; gone(n, c); } return; }
      pending = null; const after = P.sent ? () => n.onFree?.() : null; if (talk.start(n, P.node ? P.node() : letGo(n, c) || caughtNode(n, c, P.say))) { api.done = after; if (!S().ever) { S().ever = true; self('caught'); } } else { gone(n, c); after?.(); }
    },
    /** The place is about to be left: whoever was coming to speak to you has seen you go. */
    left() { if (pending) { const { n, c, node } = pending; pending = null; if (!node) leftIt(n, c); } refs = new Map(); },
    /** A conversation has ended: somebody who came over to have it goes back to what they were doing. */
    closed() { const f = api.done; api.done = null; f?.(); },
    item, kindOf,
  };
  return api;
}

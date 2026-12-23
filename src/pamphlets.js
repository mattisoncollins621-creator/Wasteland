// The pamphlets quest (phase 1 step 8, D-096; the Story tab, "Phase 1: the pamphlets quest", read as the plan's
// "The pamphlets quest, matched to what is built" says).
//
// Odessa wants the Cult's pamphlets gone from the square, with Faye unhurt and no scene. Three ways through: ask
// Faye (a Speech check, easier having read a pamphlet), take the box when nobody who would tell can see, or refuse
// (and perhaps talk Odessa round, or warn Faye). Its conversations are in src/data/talk.json, its sheet in
// src/data/quests.json; this file is the rules between them: where the stack and the box are, who saw what, when
// the town comes to know, what each ending pays and changes.
//
// What is kept in the save, memory.pq:
//   state 'none' | 'thinking' | 'on' | 'done'; end (which ending); asked 'no' | 'pass' | 'fail' (asking Faye);
//   box 'table' | 'pack' | 'loose' | 'room' | 'odessa' | 'burned' | 'sunk' | 'eli'; boxPlace (where it lies loose);
//   takenAt (game minute it left the table); tellers (who saw and will tell) and tellAt (when); known (the town
//   knows it was you); fayeKnows, fayeSettled; eliSaw (the day he saw), eliSaid; refusedAt, odessaTook, eliWatched;
//   warned; read; guide; after (who has said their line since it ended); toldBack; cardFrom (the minute Faye's
//   "Guides coming soon!" card goes out); warnedDay, tookDay (the days you warned Faye, and Odessa took the box);
//   argued (the day you last overheard Odessa and Amos), overheard; thanked, forgave, lottieSaid (scenes played).
//
// Scenes (build 2, D-097; the Story tab, "Step 8: lines the build found missing (final)"): four short exchanges
// people have between themselves, heard from nearby and shown line by line. Odessa and Amos argue at the corner
// table at 18:30 (one of the two ways into the job); Faye thanks Odessa in the square the day after you warn her,
// or forgives her the day after Odessa takes the box herself; Lottie tells the pub what is coming, the first
// evening after you kill Faye. Their words are src/data/talk.json "scenes".
import * as THREE from 'three';
import { clock, DAY_MINUTES } from './clock.js';
import { QUESTS } from './quests.js';
import { LINES, spoken, mouthFor } from './talk.js';
import { pamphletBox, mergedByMaterial } from './area.js';
import { kindOf } from './items.js';
import { seenFrom } from './senses.js';
import { firstName } from './character.js';

const SHEET = 'pamphlets', BOX = 'pamphlet_box', GUIDE = 'pamphlet';
/**
 * reach, facing: from how far and how squarely (the cosine off your line of sight) the stack or the box is taken.
 * out: the hours the stack is on the table (Faye sets it out at 7:30 and packs up at 19:00). noon, amos: when
 * someone who saw tells (Lottie and townsfolk have told the pub by noon; Amos tells Faye when she comes out).
 * odessa: evenings after a refusal, and the hour, at which she takes the box herself. see: metres within which
 * you count as having seen a thing for the sheet. fire: metres from a hearth or a ground fire at which the box burns.
 */
export const PAMPHLETS = { reach: 2.3, facing: 0.985, out: [7.5, 19], noon: 12, amos: 7.5, odessa: { after: 2, hour: 19.25 }, see: 14, fire: 0.9, sink: 1.5 };
/**
 * hear: metres within which you overhear the corner table, the square, and Lottie at her bar. argue: the hours
 * Odessa and Amos have it out. passes: metres from Faye's table at which Odessa counts as passing it. gap: seconds
 * between one line and the next, on top of the time the line takes to say. gone: seconds after Odessa has passed
 * before a townsperson speaks. evening: from this hour Lottie says her piece.
 */
export const SCENES = { hear: { argument: 9, square: 24, lottie: 12 }, argue: [18.5, 19.5], passes: 7.5, gap: 0.9, gone: 5, evening: 17 };
const SILENT = new Set(['odessa', 'junie']);          // they see and say nothing (one asked for it; one would have done it)
const _d = new THREE.Vector3();

/**
 * memory; player; area(): the loaded place; director; quests; standing; witness; table: [x, z] of Faye's table;
 * say(text): narration; speak(npc, line); heard(kind): a sound; fx(kind, pos): something to show ('burn', 'sink');
 * vary(): the six's days are to be worked out again. line(npc or null, text): a line of a scene, said near you
 * (directions and all).
 */
export function makePamphlets({ memory, player, area, director, quests, standing, witness, table, say, speak, heard = null, fx = null, vary = null, line = null }) {
  const D = QUESTS.sheets[SHEET], SIZE = QUESTS.sizes;
  const S = () => (memory.pq ??= { state: 'none', end: null, asked: 'no', box: 'table', boxPlace: null, takenAt: null, tellers: [], tellAt: null, known: false,
    fayeKnows: false, fayeSettled: false, eliSaw: null, eliSaid: false, refusedAt: null, odessaTook: false, eliWatched: false, warned: false, read: false, guide: false, after: [], toldBack: false, cardFrom: null, met: {} });
  const dead = (id) => director.dead?.has(id);
  const npcOf = (id) => { const p = director.byId[id]; return p?.npc && !p.npc.gone ? p.npc : null; };
  const fact = (f) => quests.fact(SHEET, f);
  const has = () => player.sheet.count(BOX) > 0;
  const hour = () => clock.hour;
  const night = () => hour() < PAMPHLETS.out[0] || hour() >= PAMPHLETS.out[1];
  /** The box is at the table for the taking: there, and not up in Faye's room for the night (once she is warned). */
  const boxOut = () => S().box === 'table' && (dead('faye') || !(S().warned && night()));
  /** The stack is on the table: by day, with Faye alive, the box still hers, and her not having put it all away. */
  const stackOut = () => S().box === 'table' && !night() && !dead('faye') && S().asked !== 'pass';
  /** The pamphlets are gone from the square by someone's taking (not by Faye's own choice). */
  const taken = () => ['pack', 'loose', 'odessa', 'burned', 'sunk', 'eli'].includes(S().box);
  const cardOut = () => { const s = S(); return taken() && !dead('faye') && s.cardFrom != null && clock.total >= s.cardFrom; };
  const move = (group, size) => { const by = SIZE[size]; if (by) standing.move(group, by); };

  let stack = null, box = null, card = null, top = 0.78, acc = 0, lastDay = -1;
  const paper = new THREE.MeshLambertMaterial({ color: 0xe9e0c6 }), green = new THREE.MeshLambertMaterial({ color: 0x4f7a55 });
  const makeStack = () => {
    const g = new THREE.Group(); g.name = 'pamphlet stack';
    for (let i = 0; i < 7; i++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.17), paper); m.position.set((i % 3 - 1) * 0.004, 0.006 + i * 0.012, ((i * 7) % 5 - 2) * 0.003); m.rotation.y = ((i * 13) % 7 - 3) * 0.03; g.add(m); }
    const band = new THREE.Mesh(new THREE.BoxGeometry(0.112, 0.004, 0.035), green); band.position.set(0, 0.092, 0.045); g.add(band);
    return mergedByMaterial(g, 'pamphlet stack');       // (two draws: the paper, the band)
  };
  const makeCard = () => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#efe6cc'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#4f7a55'; x.lineWidth = 6; x.strokeRect(6, 6, 244, 116);
    x.fillStyle = '#2f3a2c'; x.font = 'italic 30px Georgia, serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const words = LINES.card.split(' '), half = Math.ceil(words.length / 2);
    x.fillText(words.slice(0, half).join(' '), 128, 46); x.fillText(words.slice(half).join(' '), 128, 86);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), new THREE.MeshLambertMaterial({ map: new THREE.CanvasTexture(c), side: THREE.DoubleSide }));
    m.name = 'faye card'; m.rotation.x = -0.25;
    return m;
  };
  /** Whether you are looking squarely at a point close by. */
  const aimedAt = (x, y, z) => {
    const cam = player.camera.position; player.forward(_d);
    const dx = x - cam.x, dy = y - cam.y, dz = z - cam.z, d = Math.hypot(dx, dy, dz);
    return d < PAMPHLETS.reach && (dx * _d.x + dy * _d.y + dz * _d.z) / (d || 1) > PAMPHLETS.facing;
  };
  const sayLine = (n, text) => { speak(n, spoken(text)); n.say?.(mouthFor(text)); };

  /** The quest is over in the way `end` names: its pay, its standing, its sheet, and everyone's day worked out again. */
  function finish(end) {
    const s = S(); if (s.state === 'done') return false;
    const e = D.ends[end]; if (!e) throw new Error(`The pamphlets quest has no ending "${end}".`);
    s.state = 'done'; s.end = end;
    const pay = end === 'asked' || end === 'unseen' ? D.pay.full : end === 'seen' ? D.pay.half : 0;
    if (pay) { player.sheet.money += pay; heard?.('coins'); }
    for (const [g, size] of Object.entries(e.stand || {})) move(g, size);
    // What each of them makes of it themselves (the Story tab, "What each ending changes").
    if (end === 'asked') { witness.like('odessa'); witness.like('faye'); }
    if (end === 'unseen') witness.like('junie');
    if (end === 'seen') witness.note('odessa', 'scene');
    if (end === 'refused') { witness.note('odessa', 'refused'); witness.like('amos'); s.refusedAt = clock.total; }
    if (end === 'warned') { witness.note('odessa', 'refused'); witness.like('amos'); s.warned = true; s.warnedDay = clock.day; }
    if (end === 'round') { witness.like('odessa'); witness.like('amos'); }
    quests.end(SHEET, end);
    api.sync(area()); vary?.();
    return true;
  }
  /** The town has come to know it was you: the Cult and the townsfolk think less of you, Faye knows, Amos counts his stock. */
  function known() {
    const s = S(); if (s.known) return;
    s.known = true; s.fayeKnows = true; s.tellers = []; s.tellAt = null;
    for (const [g, size] of Object.entries(D.known || {})) move(g, size);
    if (!dead('amos')) witness.note('amos', 'theft');
  }
  /** The box has just left the table in your hands. Who is looking? */
  function taking() {
    const s = S(), A = area(), seen = A ? A.witnesses() : [];
    // (Whoever sits on the bench by Betty is watching the square, as the Story tab has Eli do of an evening: they
    // see the table whichever way the bench happens to face, if they are near enough and nothing is in the way.)
    for (const id of ['eli', 'odessa']) {
      const n = npcOf(id); if (!A || !n || seen.includes(n) || !n.senses || n.state !== 'act' || !/^betty-bench/.test(n.spot?.name || '')) continue;
      const q = n.obj.position, c = player.camera.position;
      if (Math.hypot(q.x - c.x, q.z - c.z) < seenFrom(player) && A.lineOfSight([q.x, q.y + 1.1, q.z], [c.x, c.y, c.z])) seen.push(n);
    }
    s.box = 'pack'; s.takenAt = clock.total;
    // (Faye looks under the table when she next sets out, at 7:30, and puts her card up.)
    s.cardFrom = clock.total + ((PAMPHLETS.out[0] * 60 - clock.minutes + DAY_MINUTES) % DAY_MINUTES || DAY_MINUTES);
    let faye = false, eli = false; const tell = [];
    for (const n of seen) {
      const id = n.person?.id;
      if (id === 'faye') faye = true; else if (id === 'eli') eli = true; else if (SILENT.has(id)) continue;
      else tell.push(id || 'f' + n.index);
    }
    api.lastTaking = { seen: seen.length, faye, eli, tell: tell.slice() };
    if (eli) s.eliSaw = clock.day;
    if (dead('faye')) return;                                   // (nobody's box now: nothing to tell)
    if (faye || tell.length) quests.slip('crime');
    if (faye) {
      // She asks for it back, kindly, on the spot: her own line, and talking to her now is that conversation.
      known();
      const n = npcOf('faye'); if (n) sayLine(n, LINES.nodes['faye-knows'].say);
    } else if (tell.length) {
      s.tellers = tell;
      // Amos tells Faye when she comes out at 7:30; Lottie and the rest have it round the pub by noon.
      const at = (h) => clock.total + ((h * 60 - clock.minutes + DAY_MINUTES) % DAY_MINUTES || DAY_MINUTES);
      s.tellAt = tell.every((t) => t === 'amos') ? at(PAMPHLETS.amos) : at(PAMPHLETS.noon);
    }
    vary?.();
  }

  // ---- scenes: a few lines people say between themselves, one after another, while you are near enough to hear ----
  let scene = null;
  const fillerNear = (x, z, r) => {
    let best = null, bd = r;
    for (const n of area()?.npcs || []) {
      if (n.person || n.gunman || n.kindName || n.dead || n.gone || n.state === 'down' || n.state === 'dead') continue;
      const d = Math.hypot(n.obj.position.x - x, n.obj.position.z - z); if (d < bd) { best = n; bd = d; }
    }
    return best;
  };
  /** Start scene `id` (its lines are LINES.scenes[id]); `where` is [x, z, how far it carries]. */
  const play = (id, where) => { scene = { id, lines: LINES.scenes[id], i: 0, wait: 0, where, place: area()?.id }; api.lastScene = { id, said: [] }; };
  function sceneTick(dt) {
    const sc = scene, A = area(); if (!sc) return;
    if (!A || A.id !== sc.place) { scene = null; return; }                     // (you left: the rest goes unheard)
    if ((sc.wait -= dt) > 0) return;
    const [who, text] = sc.lines[sc.i++];
    // (A townsperson speaks only once Odessa has gone, and only if one is near.)
    const n = who === 'townsperson' ? fillerNear(sc.where[0], sc.where[1], 14) : who ? npcOf(who) : null;
    const p = player.pos, hears = Math.hypot(p.x - sc.where[0], p.z - sc.where[1]) < sc.where[2] * 1.5;
    if ((!who || n) && hears) { line?.(n, text); api.lastScene.said.push(who); }
    if (sc.i >= sc.lines.length) { scene = null; return; }
    sc.wait = mouthFor(text) + SCENES.gap + (sc.lines[sc.i][0] === 'townsperson' ? SCENES.gone : 0);
  }
  /** Is there a scene to start? Looked at a few times a second, while nothing else is being said. */
  function sceneWatch(A) {
    const s = S(), p = player.pos, near = (x, z, r) => Math.hypot(p.x - x, p.z - z) < r, h = hour();
    const seated = (id, name) => { const n = npcOf(id); return n && n.state === 'act' && name.test(n.spot?.name || '') ? n : null; };
    if (A.id === 'pub') {
      // Odessa and Amos at the corner table: once an evening, until you have taken the job or turned it down.
      const od = seated('odessa', /^corner/), am = seated('amos', /^corner/);
      if (od && am && (s.state === 'none' || s.state === 'thinking') && s.argued !== clock.day && h >= SCENES.argue[0] && h < SCENES.argue[1]
        && !dead('eli') && !dead('faye') && near(od.obj.position.x, od.obj.position.z, SCENES.hear.argument)) {
        s.argued = clock.day; s.overheard = true;
        return play('argument', [od.obj.position.x, od.obj.position.z, SCENES.hear.argument]);
      }
      // Lottie, from behind her bar, the first evening after you killed Faye.
      const lo = seated('lottie', /^bar$/);
      if (lo && !s.lottieSaid && witness.killed('faye') && (h >= SCENES.evening || h < 1) && near(lo.obj.position.x, lo.obj.position.z, SCENES.hear.lottie)) {
        s.lottieSaid = true;
        return play('lottie', [lo.obj.position.x, lo.obj.position.z, SCENES.hear.lottie]);
      }
    } else if (A.id === 'town') {
      // Faye, the first time Odessa passes her table the day after: thanking her (you warned Faye), or forgiving
      // her (Odessa took the box herself). A day late, the moment has gone.
      const which = s.warned && !s.thanked && s.warnedDay != null ? ['thanks', 'thanked', s.warnedDay] : s.odessaTook && !s.forgave && s.tookDay != null ? ['forgiven', 'forgave', s.tookDay] : null;
      if (!which) return null;
      if (clock.day > which[2] + 1) { s[which[1]] = 'missed'; return null; }
      if (clock.day !== which[2] + 1 || dead('faye') || dead('odessa')) return null;
      const fa = seated('faye', /^faye-chair$/), od = npcOf('odessa');
      if (fa && od && Math.hypot(od.obj.position.x - table[0], od.obj.position.z - table[1]) < SCENES.passes && near(table[0], table[1], SCENES.hear.square)) {
        s[which[1]] = true;
        return play(which[0], [table[0], table[1], SCENES.hear.square]);
      }
    }
    return null;
  }

  const api = {
    get state() { return S(); },
    get scene() { return scene; },
    /** Each frame the world is moving: the scene in hand says its next line when its time comes. */
    sceneTick,
    /**
     * A greeting of `id`'s own that the quest has changed, for how they treat you (`tone`), or null. Odessa greets
     * you by name once you have got Faye to put the pamphlets away, as long as she is not cold with you.
     */
    greeting(id, tone, rnd = Math.random) {
      const s = S(), name = firstName(player.sheet.name);
      if (id !== 'odessa' || s.end !== 'asked' || tone === 'cold' || tone === 'refuse' || !name) return null;
      const lines = (LINES.greetings.odessa.byName || []).filter((l) => !(dead('eli') && /Eli/.test(l)));
      return lines.length ? lines[Math.floor(rnd() * lines.length) % lines.length].replace(/\{name\}/g, name) : null;
    },
    PAMPHLETS, finish, taken, stackOut, boxOut, cardOut,
    get stack() { return stack; }, get box() { return box; }, get card() { return card; },

    // ---- what the conversations ask and do (src/talkrules.js hands these on) ----
    cond(name, c) {
      const s = S(), id = c.id;
      switch (name) {
        case 'offer': return id === 'odessa' && s.state === 'none' && !dead('odessa') && c.tone !== 'cold' && !(dead('faye') && witness.killed('faye'));
        case 'thinking': return s.state === 'thinking' && c.tone !== 'cold';
        case 'on': return s.state === 'on';
        case 'canRefuse': return s.state === 'thinking' || (s.state === 'on' && !api.cond('report:any', c));
        case 'canAsk': return s.state === 'on' && s.asked === 'no' && s.box === 'table' && !s.warned && id === 'faye';
        case 'canWarn': return s.state === 'on' && s.box === 'table' && s.asked !== 'pass' && id === 'faye';
        case 'read': return !!s.read;
        case 'hasPaper': return s.box === 'table' && s.asked !== 'pass' && !dead('faye');      // (she has pamphlets to hand out)
        case 'report:asked': return s.state === 'on' && s.asked === 'pass' && s.box === 'room';
        case 'report:handed': return s.state === 'on' && has() && !s.known;
        case 'report:gone': return s.state === 'on' && (s.box === 'burned' || s.box === 'sunk') && !s.known;
        case 'report:seen': return s.state === 'on' && s.known && (has() || s.box === 'burned' || s.box === 'sunk');
        case 'report:back': return s.state === 'done' && s.end === 'back' && !s.toldBack;
        case 'report:any': return ['asked', 'handed', 'gone', 'seen'].some((k) => api.cond('report:' + k, c));
        case 'fayeKnows': return id === 'faye' && s.fayeKnows && !s.fayeSettled && taken() && s.end !== 'back';
        case 'eliSaw': return id === 'eli' && s.eliSaw != null && !s.eliSaid && clock.day > s.eliSaw;
        case 'eliTakes': return id === 'eli' && s.state === 'on' && dead('odessa') && has();
        case 'blood': return id === 'odessa' && s.state === 'on' && dead('faye') && witness.killed('faye');
        case 'fayeGone': return id === 'odessa' && s.state === 'on' && dead('faye') && !witness.killed('faye');
        case 'after': return s.state === 'done' && !!api.afterLine(id);
        default: return false;
      }
    },
    act(name, c) {
      const s = S();
      switch (name) {
        case 'heard': break;                                    // (she has brought it up; walking off is thinking it over)
        case 'think': if (s.state === 'none') s.state = 'thinking'; break;
        case 'start':
          if (s.state === 'none' || s.state === 'thinking') { s.state = 'on'; quests.start(SHEET, ['pay']); if (s.read) fact('read'); if (taken()) fact('box'); vary?.(); }
          break;
        case 'fact:pay': fact('pay'); break;
        case 'fact:eliOwns': fact('eliOwns'); break;
        case 'guide': if (!s.guide && !player.sheet.count(GUIDE)) { s.guide = true; player.sheet.add(GUIDE, 1); heard?.('pickup'); } break;
        case 'askPass': s.asked = 'pass'; s.box = 'room'; api.sync(area()); api.errand(); break;
        case 'askFail': s.asked = 'fail'; player.sheet.add(GUIDE, 2); heard?.('pickup'); break;
        case 'warn': finish('warned'); break;
        // (Refused before it was ever taken on: its sheet is opened without a slip, so that the log says how it ended.)
        case 'refuse': if (s.state === 'none' || s.state === 'thinking') quests.start(SHEET, [], true); finish('refused'); break;
        case 'round': if (s.state === 'none' || s.state === 'thinking') quests.start(SHEET, [], true); finish('round'); break;
        case 'end:asked': finish('asked'); break;
        case 'end:unseen': if (has()) { player.sheet.remove(BOX); s.box = 'odessa'; heard?.('pickup'); } finish('unseen'); break;
        case 'end:seen': if (has()) { player.sheet.remove(BOX); s.box = 'odessa'; heard?.('pickup'); } finish('seen'); break;
        case 'end:blood': finish('blood'); break;
        case 'end:fayeGone': if (s.box === 'table') s.box = 'odessa'; finish('fayeGone'); break;
        case 'end:eli': if (has()) { player.sheet.remove(BOX); s.box = 'eli'; heard?.('pickup'); } finish('eli'); break;
        case 'fayeSettled': s.fayeSettled = true; break;
        case 'giveBack':
          if (has()) { player.sheet.remove(BOX); heard?.('pickup'); }
          s.box = 'table'; s.fayeSettled = true; s.cardFrom = null; s.takenAt = null; s.tellers = []; s.tellAt = null;
          if (s.state === 'on') finish('back'); else { api.sync(area()); vary?.(); }
          break;
        case 'toldBack': s.toldBack = true; break;
        case 'eliSaid': s.eliSaid = true; break;
        case 'afterSaid': if (c.id && !s.after.includes(c.id)) s.after.push(c.id); break;
        default: throw new Error(`The pamphlets quest has no action "${name}".`);
      }
    },
    /** The line `id` has for you once it is over, if they have not said it yet. */
    afterLine(id) {
      const s = S(); if (s.state !== 'done' || !id || s.after.includes(id)) return null;
      const kind = s.end === 'asked' ? 'asked' : s.end === 'unseen' ? 'unseen' : s.end === 'seen' ? 'seen' : ['refused', 'round', 'warned'].includes(s.end) ? 'refused' : null;
      if (!kind) return null;
      if (id === 'eli' && kind === 'unseen' && s.eliSaw != null) return null;        // (he saw: he has his own conversation)
      return LINES.after[kind]?.[id] || null;
    },

    /** Faye carries the box up to her room (she agreed to): there and back, by her own day's clock. */
    errand() { api.errandAt = clock.total; vary?.(); },

    // ---- the things themselves ----
    /** The stack you could take a pamphlet from right now, or null. */
    stackNear() { return stack && stack.visible && !player.held && aimedAt(stack.position.x, stack.position.y + 0.05, stack.position.z) ? stack : null; },
    /** The box under the table, if you are looking at it close by. Looking at it is learning whose it is. */
    boxNear() {
      if (!box || !box.visible || player.held) return null;
      if (!aimedAt(box.position.x, box.position.y, box.position.z)) return null;
      if (S().state === 'on') fact('box');
      return box;
    },
    /** Whose the box is, for the prompt: Faye's while she lives. */
    get boxOwned() { return !dead('faye'); },
    takeGuide() { if (!api.stackNear()) return false; player.sheet.add(GUIDE, 1); heard?.('pickup'); return true; },
    takeBox() {
      if (!api.boxNear()) return false;
      if (!player.sheet.add(BOX, 1)) return false;
      heard?.('pickup'); taking(); api.sync(area());
      return true;
    },
    /** You have read a pamphlet. */
    read() { const s = S(); if (!s.read) { s.read = true; if (s.state === 'on') fact('read'); } },
    /** The pamphlet's words (src/data/talk.json). */
    get pamphlet() { return LINES.pamphlet; },

    /** A place has just been built, or something changed: the stack, the box and the card are where they should be. */
    sync(A) {
      for (const m of [stack, box, card]) m?.removeFromParent();
      stack = box = card = null;
      if (!A || A.id !== 'town') return;
      const t = A.floorAt(table[0], 1.4, table[1]); top = t > 0.5 && t < 1.1 ? t : 0.78;
      stack = makeStack(); stack.position.set(table[0] + 0.22, top, table[1] + 0.18); stack.rotation.y = 0.2; A.group.add(stack); A.papers = stack;
      box = pamphletBox().mesh; box.position.set(table[0] - 0.12, 0.12, table[1] - 0.02); box.rotation.y = -0.15; A.group.add(box);
      card = makeCard(); card.position.set(table[0] - 0.2, top + 0.075, table[1] + 0.26); A.group.add(card);
      api.show();
    },
    show() { if (stack) stack.visible = stackOut(); if (box) box.visible = boxOut(); if (card) card.visible = cardOut(); },

    /** The six's days as the quest has changed them (src/routines.js vary; the Story tab, "What each ending changes"). */
    variants() {
      const s = S(), v = [], TALK = 'Idle_Talking_Loop', SIT = 'Sitting_Talking_Loop';
      if (s.state === 'done') {
        // Asked, and she agreed: Eli still stops at her table, talks longer and reads less.
        if (s.end === 'asked') v.push({ who: 'eli', at: '11:30', time: '12:15' });
        // Taken, unseen: Odessa stops watching the table; Amos fetches his crate home half an hour early.
        if (s.end === 'unseen') v.push({ who: 'odessa', at: '15:00', to: 'town:stall-talk', anim: TALK }, { who: 'amos', at: '18:00', time: '17:30' }, { who: 'amos', at: '18:12', time: '17:42' });
        // Talked round: supper with her brother at the kitchen table, not the argument at Lottie's.
        if (s.end === 'round') v.push({ who: 'odessa', at: '18:30', to: 'house-0:kitchen-a', anim: SIT });
      }
      // The evening Odessa takes the box herself: she walks up to the table at 19:15.
      if (api.odessaDue() === 'today') v.push({ who: 'odessa', add: ['19:15', 'town:faye-visitor', { anim: 'Interact' }] }, { who: 'odessa', add: ['19:40', 'pub:corner-a', { anim: SIT }] });
      // Eli watched his sister do it: he eats his breakfast at the bar now.
      if (s.eliWatched) v.push({ who: 'eli', at: '5:30', to: 'pub:stool-far' });
      // Faye carrying the box up to her room, now: there, and back to her chair.
      if (api.errandAt != null && clock.total - api.errandAt < 30 && clock.total >= api.errandAt) {
        const t = (m) => { const x = ((clock.minutes + m) % DAY_MINUTES + DAY_MINUTES) % DAY_MINUTES; return `${Math.floor(x / 60)}:${String(Math.floor(x % 60)).padStart(2, '0')}`; };
        v.push({ who: 'faye', add: [t(0), 'pub:bed-faye', { carry: true, sure: true, anim: 'Interact' }] }, { who: 'faye', add: [t(16), 'town:faye-chair', { anim: SIT }] });
      }
      return v;
    },
    /** Whether Odessa is to take the box herself: 'today' on the evening it falls due, 'due' once the hour has come. */
    odessaDue() {
      const s = S();
      if (s.end !== 'refused' || s.refusedAt == null || s.odessaTook || s.box !== 'table' || dead('odessa') || dead('faye')) return null;
      const day0 = Math.floor(s.refusedAt / DAY_MINUTES) + 1, due = day0 + PAMPHLETS.odessa.after;
      if (clock.day < due) return null;
      return clock.day > due || hour() >= PAMPHLETS.odessa.hour ? 'due' : 'today';
    },

    /** A few times a second. */
    tick(dt) {
      if ((acc += dt) < 0.4) return; acc = 0;
      const s = S(), A = area(); if (!A) return;
      if (clock.day !== lastDay) { lastDay = clock.day; vary?.(); }
      if (api.errandAt != null && clock.total - api.errandAt >= 30) { api.errandAt = null; vary?.(); }
      api.show();

      // Where the box is: in your pack, lying somewhere, burned or sunk.
      if (s.box === 'pack' && !has()) {
        const d = A.dynamics.find((x) => kindOf(x.id) === BOX);
        if (d) { s.box = 'loose'; s.boxPlace = A.id; }
      } else if (s.box === 'loose' && has()) { s.box = 'pack'; s.boxPlace = null; }
      if (s.box === 'loose' && s.boxPlace === A.id) {
        const d = A.dynamics.find((x) => kindOf(x.id) === BOX);
        if (d && d !== player.held) {
          const t = d.body.translation(), hearth = A.sounds?.fire;
          const inFire = (hearth && Math.hypot(t.x - hearth[0], t.z - hearth[2]) < PAMPHLETS.fire && Math.abs(t.y - hearth[1]) < 1.3) || (api.fireNear?.(t) ?? 1e9) < PAMPHLETS.fire;
          if (inFire) { A.take(d); s.box = 'burned'; s.boxPlace = null; fx?.('burn', t); say('The box and every pamphlet in it burn.'); }
          else if (d.wet && A.water && t.y < A.water.level - 0.15) { if ((d.sinkT = (d.sinkT || 0) + 0.4) > PAMPHLETS.sink) { A.take(d); s.box = 'sunk'; s.boxPlace = null; fx?.('sink', t); say('The box fills and goes under.'); } }
        }
      }

      // Who saw tells, when the hour comes, if they are alive to.
      if (s.tellAt != null && clock.total >= s.tellAt) {
        const alive = s.tellers.filter((t) => !(/^f\d+$/.test(t) ? A.deadFillers?.has(+t.slice(1)) : dead(t)));
        s.tellers = []; s.tellAt = null;
        if (alive.length && taken() && s.end !== 'back') known();
      }
      // Odessa takes the box herself, two evenings after you told her no, whether or not you are there to see.
      if (api.odessaDue() === 'due') {
        s.odessaTook = true; s.box = 'odessa'; s.tookDay = clock.day;
        s.cardFrom = clock.total + ((PAMPHLETS.out[0] * 60 - clock.minutes + DAY_MINUTES) % DAY_MINUTES || DAY_MINUTES);
        if (!dead('eli')) s.eliWatched = true;                  // (he is on the bench by Betty, and watches his sister do it)
        api.show(); vary?.();
      }
      if (!scene) sceneWatch(A);
      // Deaths: the quest carries on or ends in a way that makes sense (the Story tab, "If someone dies").
      if (s.state === 'on' && dead('odessa')) fact('odessaGone');

      // What you have seen for yourself goes on the sheet.
      if (s.state !== 'on') return;
      const p = player.pos, near = (x, z, r = PAMPHLETS.see) => Math.hypot(p.x - x, p.z - z) < r, h = hour();
      if (A.id === 'town') {
        if (stackOut() && near(table[0], table[1], 9)) fact('table');
        const faye = npcOf('faye'), eli = npcOf('eli'), lottie = npcOf('lottie');
        if (faye && h >= 19 && h < 19.5 && near(table[0], table[1]) && faye.spot?.name === 'faye-visitor' && faye.state === 'act') fact('packs');
        if (eli && h >= 19 && h < 22 && eli.state === 'act' && eli.spot?.name === 'betty-bench-b' && near(eli.obj.position.x, eli.obj.position.z)) fact('eli');
        if (lottie && (h >= 23.5 || h < 0.2) && near(lottie.obj.position.x, lottie.obj.position.z, 22)) fact('lottie');
      } else if (A.id === 'pub') {
        if (npcOf('faye') && h >= 19.5 && h < 21.5) fact('evenings');
      }
    },
  };
  return api;
}

// Conversations (phase 1 step 8, D-096; the choices are Matt's, Dec 19: the plan's "Step 8: quests and dialogue").
//
// Time stops while one is open: the clock and everyone else stand still, and the person you are talking to turns to
// you (src/npc.js talkTick). The view turns to face them and narrows a little, and stays first person. They say a
// line; you pick a reply from a numbered list; a reply to walk away is always there. A reply marked with a skill
// shows the skill and the odds as a word, and the roll it is tried against is made once, when the conversation opens.
//
// Every word is in src/data/talk.json. A person has entries (the first whose conditions hold decides what they open
// with) and a hub (their greeting, what they have to say about the work in hand, and their everyday subjects).
// Conditions and actions are plain names the data uses ("pq:start", "!tone:cold"); what each means is in
// src/talkrules.js, so this file knows nothing about any one quest.
import DATA from './data/talk.json';
import { firstName } from './character.js';
import { PERK_WORDS } from './perks.js';

export const LINES = DATA;
/**
 * fov: the narrowed view, in degrees (70 in play). turn: how fast the view comes round to the person. below: how far
 * under their face the view is aimed, in radians, so that the face is clear of the panel of replies. words: the
 * odds a check shows, from the chance of passing. step: what "one word easier" is worth. charm: the chance each
 * point of Charm over 5 adds. warm, cold: what their group's standing adds; minds, likes: what they remember of you
 * themselves. mouth: seconds their mouth moves for each
 * character of a line, and the most for one line.
 */
export const TALK = {
  fov: 60, turn: 6, below: 0.2,
  words: [[0.65, 'Likely'], [0.45, 'Even'], [0.25, 'Unlikely'], [0, 'Slim']],
  step: 0.2, charm: 0.03, warm: 0.1, cold: -0.15, minds: -0.1, likes: 0.1,
  mouth: [0.055, 7],
};
export const oddsWord = (p) => TALK.words.find(([min]) => p >= min)[1];
const SKILL_NAMES = { speech: 'Speech', barter: 'Barter', strength: 'Strength' };

const bareWords = (s) => String(s).replace(/^“|”$/g, '');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** A line as it is shown: directions between asterisks in italics, two speeches in a row as two paragraphs. */
export const shown = (text) => esc(text).replace(/\*([^*]+)\*/g, '<i>$1</i>').replace(/” “/g, '”</p><p>“');
/** A line as it is spoken aloud in passing (a toast): the words alone, without the directions or the quote marks. */
export const spoken = (text) => String(text).replace(/\*[^*]+\*/g, ' ').replace(/[“”]/g, '').replace(/\s+/g, ' ').trim();
/** How long a mouth moves for a line. */
export const mouthFor = (text) => Math.min(TALK.mouth[1], 0.6 + spoken(text).length * TALK.mouth[0]);

/**
 * $: document.getElementById; player; rules: { cond(token, ctx), act(token, ctx), vars(ctx) } (src/talkrules.js);
 * tone(npc): 'warm' | 'neutral' | 'cold' | 'refuse' | null; regard(npc): what they remember of you themselves
 * ('minds', 'likes' or null); canTalk(npc); onOpen(npc), onClose(npc); speak(npc, line): a line said in passing;
 * heard(kind): a sound. onSay(npc, text): each thing they say in the conversation, as they begin it. first(npc): a node this person opens with before
 * anything in the data (being caught, a fine, what they saw: src/caught.js, src/watch.js), or null. again: { ready(), use() }: whether a failed Speech check can be tried once more today (src/perks.js, D-161).
 * extra(npc): more you can say to them, before their everyday subjects.
 */
export function makeTalk({ $, player, rules, tone, regard, canTalk, onOpen, onClose, speak, heard = null, onSay = null, first = null, extra = null, again = null }) {
  const box = $('talk'), elWho = $('talkwho'), elText = $('talktext'), elList = $('talkreplies');
  // (A node made on the spot, phase 4 build A: { say, replies, leave, left, last } as in the data, but what it does may be functions,
  // `goto`, `passGo` and `failGo` may be nodes or functions that give one, and `tag` is shown before a reply as a check is.)
  let S = null;                     // the open conversation
  const ctx = () => ({ npc: S.npc, id: S.id, tone: S.tone, talk: api });
  const holds = (list, c = ctx()) => !list || list.every((t) => (typeof t === 'function' ? !!t(c) : t[0] === '!' ? !rules.cond(t.slice(1), c) : !!rules.cond(t, c)));
  const run = (list) => { for (const t of list || []) if (typeof t === 'function') t(S && ctx()); else rules.act(t, ctx()); };
  const nodeOf = (to) => (typeof to === 'function' ? to() : typeof to === 'string' ? DATA.nodes[to] : to);
  const fill = (text) => String(text).replace(/\{(\w+)\}/g, (m, k) => { const v = DATA.vars?.[k] ?? rules.vars(ctx())[k]; return v == null ? '' : fill(v); }).replace(/\s+$/, '');
  const nameOf = (n) => (n.person ? n.person.name.split(' ')[0] : n.gunman ? 'The drifter' : 'Townsperson');
  const mine = () => firstName(player.sheet.name) || 'You';
  const greeting = (n, t) => {
    const own = rules.greeting?.(n, t); if (own) return own;          // (a greeting something has changed: Odessa's by name, D-097)
    const set = DATA.greetings[n.person?.id] || DATA.greetings.townsfolk, lines = set[t] || set.neutral; return `“${lines[(n.index ?? 0) % lines.length]}”`;
  };

  /** The chance a check passes with this person, and the word shown for it. */
  const odds = (check) => {
    const s = player.sheet, c = ctx();
    // (Strength is not a skill: five of it is as good as a skill of 35, and each point as good as ten.)
    let p = check.skill === 'strength' ? Math.max(0.05, Math.min(0.95, 0.5 + (35 + (s.attributes.strength - 5) * 10 - check.hard) / 60)) : s.chance(check.skill, check.hard) + (s.attributes.charm - 5) * TALK.charm;
    p += S.tone === 'warm' ? TALK.warm : S.tone === 'cold' ? TALK.cold : 0;
    const r = regard(S.npc); p += r === 'minds' ? TALK.minds : r === 'likes' ? TALK.likes : 0;
    p += rules.fond?.(S.npc) || 0;      // (they have had a word of yours that nobody else could have said: src/learned.js)
    for (const t of check.easier || []) if (rules.cond(t, c)) p += TALK.step;
    for (const t of check.harder || []) if (rules.cond(t, c)) p -= TALK.step;
    p = Math.max(0.05, Math.min(0.95, p));
    return { p, word: oddsWord(p) };
  };

  /** What this person has to say in general: their greeting, what bears on the work in hand, their subjects. */
  const hub = () => {
    const n = S.npc, P = DATA.people[S.id] || {}, cold = S.tone === 'cold' && !player.sheet.perk?.('moment');      // (A Moment of Your Time: wary of you, they still hear you out)
    const open = (P.open || []).find((o) => holds(o.if));
    const more = extra?.(n) || [], replies = more.filter((r) => !r.low), low = more.filter((r) => r.low);      // (low: what comes after the first of their everyday subjects, as Lottie's baths do)
    if (holds(['fav:p:give'])) replies.push({ you: DATA.offer.you, offer: true });
    // (Someone cold keeps to the work in hand: nothing said only to be friendly.)
    for (const r of P.replies || []) if (holds(r.if) && (!cold || r.goto || r.do || r.check)) replies.push(r);
    let topics = (S.id ? P.topics || [] : cold ? [] : [DATA.townsfolk[(n.index ?? 0) % DATA.townsfolk.length]]).filter((r) => holds(r.if));
    // (Someone who is cold answers only their first subject, shortly, and that ends the talk.)
    if (cold && topics.length) topics = [{ ...topics[0], say: topics[0].cold || topics[0].say, end: true }];
    topics = topics.map((t) => ({ ...t, topic: true }));
    return { say: open ? open.say : greeting(n, S.tone), replies: [...replies, ...topics.slice(0, 1), ...low, ...topics.slice(1)], leave: P.leave || null };
  };
  /** What the node in hand opens with: the hub's greeting, or the node's own line (the first of several that fits). */
  const opening = () => {
    if (S.isHub) return fill(hub().say);
    const say = Array.isArray(S.node.say) ? (S.node.say.find((o) => holds(o.if)) || {}).say : S.node.say;
    return fill(say || '');
  };
  const enter = (node, isHub = false) => {
    S.node = node; S.isHub = isHub; S.view = 'list'; S.sel = 0;
    // (What they open with is worked out before what the node does is done: Odessa's ask reads the favor as it stood.)
    S.text = opening();
    run(node.do);
    if (!S) return;
    render(); talkFor(S.text);
  };
  const replies = () => {
    const own = S.isHub ? [] : (S.node.replies || []).filter((r) => holds(r.if));
    // (What you have of theirs can be handed back whatever it is that they open with.)
    const more = S.isHub || S.node.then === 'hub' ? hub().replies : S.node === S.opened ? extra?.(S.npc) || [] : [];
    return [...own, ...more];
  };
  const leaveOf = () => S.node.leave || (S.isHub || S.node.then === 'hub' ? hub().leave : null) || { you: DATA.walkAway };
  const talkFor = (text) => { if (!text) return; if (spoken(text)) S.npc.say?.(mouthFor(text)); onSay?.(S.npc, text); };
  const slurred = (r) => (r.check.skill === 'speech' ? rules.slur?.(r, S.npc) || null : null);

  function render() {
    elWho.textContent = nameOf(S.npc);
    elText.innerHTML = (S.slur ? `<p class="slur"><b>${esc(mine())}</b>${shown(S.slur)}</p>` : '') + (S.text ? `<p>${shown(S.text)}</p>` : '');      // (the drifter says nothing until he is asked something)
    let items;
    if (S.view === 'again') items = [{ label: bareWords(PERK_WORDS.again), tag: `[${SKILL_NAMES.speech}: ${odds(S.failed.check).word}]`, act: 'again' }, { label: DATA.back, act: 'accept' }];
    else if (S.view === 'answer') items = [{ label: S.over ? leaveOf().you : DATA.back, act: S.over ? 'leave' : 'back' }];
    else {
      S.list = replies();
      items = S.list.map((r, i) => {
        const o = r.check ? odds(r.check) : null;
        return { label: r.you, tag: o ? `[${SKILL_NAMES[r.check.skill] || r.check.skill}: ${o.word}]` : r.tag ? `[${r.tag}]` : '', asked: S.asked.has(r.you), act: i };
      });
      items.push({ label: leaveOf().you, act: 'leave' });
    }
    S.items = items; S.sel = Math.min(S.sel, items.length - 1);
    elList.innerHTML = items.map((it, i) => `<li data-i="${i}" class="${i === S.sel ? 'sel' : ''}${it.asked ? ' asked' : ''}"><kbd>${i + 1}</kbd>${it.tag ? `<b>${esc(it.tag)}</b> ` : ''}${esc(it.label)}</li>`).join('');
    elList.querySelector('.sel')?.scrollIntoView?.({ block: 'nearest' });
  }

  /** A check has gone one way or the other: what they say to it, and what it does. */
  const settle = (r, pass) => {
    S.failed = null;
    if (r.passGo || r.failGo) { run([...(r.do || []), ...((pass ? r.passDo : r.failDo) || [])]); if (!S) return true; const to = nodeOf(pass ? r.passGo : r.failGo); if (to) enter(to); else if (S) api.close(); return true; }
    return says(pass ? r.pass : r.fail, [...(r.do || []), ...((pass ? r.passDo : r.failDo) || [])], r);
  };
  /** Their answer to what you have said. (It is worked out before what it does is done: "{left} to go" is the number as it stood.) */
  const says = (text, did, r) => { S.text = fill(text || ''); S.view = 'answer'; S.over = !!r.end; S.sel = 0; run(did); if (!S) return true; render(); talkFor(S.text); return true; };

  const api = {
    get open() { return !!S; },
    get state() { return S; },
    /** (tests) The roll every check of the next conversation is tried against, 0..1 (null: by chance). */
    fixRoll: null, fixAgain: null,
    last: null,
    /** What is on the panel now, as words: { who, text, replies: [labels], view }. */
    read() { return S ? { who: nameOf(S.npc), id: S.id, text: S.text, view: S.view, over: !!S.over, replies: S.items.map((it) => (it.tag ? it.tag + ' ' : '') + it.label), asked: S.items.filter((it) => it.asked).map((it) => it.label) } : null; },

    /** Start talking to `n` (at `node`, if one is given: they have something to say to you). Returns whether a conversation opened. */
    start(n, node = null) {
      if (S || !canTalk(n)) return false;
      const own = node || first?.(n) || null; let t = tone(n); if (!own && (!t || t === 'refuse')) return false; t ||= 'neutral';
      S = { npc: n, id: n.person?.id || null, tone: t, roll: api.fixRoll ?? Math.random(), asked: new Set(), view: 'list', over: false, node: null, text: '', sel: 0, items: [], list: [] };
      box.classList.remove('hidden'); document.body.classList.add('talking'); document.exitPointerLock?.();
      onOpen?.(n);
      if (own) { enter(own); return true; }
      const P = DATA.people[S.id] || {};
      const e = [...(DATA.everyone?.entries || []), ...(P.entries || [])].find((x) => holds(x.if));
      if (e) { S.opened = DATA.nodes[e.node]; enter(S.opened); } else enter({}, true);
      return true;
    },
    /** Pick what is on line `i` of the list (0 is the first). */
    pick(i) {
      if (!S) return false;
      const it = S.items[i]; if (!it) return false;
      heard?.('page');
      if (it.act === 'leave') return api.leave();
      if (it.act === 'back') {
        // (A node that only had something to say before their everyday talk, such as being paid, is behind you now.)
        if (!S.isHub && S.node.then === 'hub' && !(S.node.replies || []).length) { S.node = {}; S.isHub = true; }
        S.view = 'list'; S.text = opening(); S.sel = 0; render(); return true;
      }
      // (Said another way, once a day: a new roll, and what comes of it is what comes of it.)
      if (it.act === 'again') { const f = S.failed, o = odds(f.check), roll = api.fixAgain ?? Math.random(), pass = roll < o.p; again.use(); S.slur = null; api.last = { skill: f.check.skill, p: o.p, word: o.word, roll, pass, again: true }; return settle(f, pass); }
      if (it.act === 'accept') return settle(S.failed, false);
      const r = S.list[it.act]; if (!r) return false; const fresh = !S.asked.has(r.you);
      S.asked.add(r.you); S.slur = null;
      if (r.goto) { if (typeof r.goto === 'string') { enter(DATA.nodes[r.goto]); return true; } run(r.do); if (!S) return true; const to = nodeOf(r.goto); if (to) enter(to); else if (S) api.close(); return true; }
      let text, did;
      if (r.offer) {                                           // Faye's pamphlet, offered to this person
        const o = DATA.offer[S.id] || DATA.offer.townsperson; text = o.say; did = ['fav:p:offer'];
      } else if (r.check) {
        const o = odds(r.check), pass = S.roll < o.p;
        if (fresh) player.sheet.use?.(r.check.skill, 'check'); if (!pass) S.slur = slurred(r);      // (too drunk to say it: what came out, over what they say to it. D-159)
        api.last = { skill: r.check.skill, p: o.p, word: o.word, roll: S.roll, pass };
        // (It has not worked, and you may have another try at it: nothing comes of the first until you have let it be.)
        if (!pass && r.check.skill === 'speech' && again?.ready()) { S.failed = r; S.view = 'again'; S.sel = 0; S.slur ||= `“${r.you}”`; if (r.fail && !r.failGo) S.text = fill(r.fail); render(); talkFor(r.fail && !r.failGo ? S.text : ''); return true; }
        return settle(r, pass);
      } else { text = r.say; did = r.do; }
      return says(text, did, r);
    },
    /** Pick the reply whose words begin with `words` (tests, and nothing else). Returns the answer shown, or null. */
    choose(words) {
      if (!S) return null;
      const i = S.items.findIndex((it) => it.label.startsWith(words)); if (i < 0) return null;
      api.pick(i);
      return S ? S.text : '';
    },
    back() { if (S && S.view === 'again') api.pick(1); else if (S && S.view === 'answer' && !S.over) api.pick(0); },
    /** Walk away: the moments that note it do (a node's `left`), and whoever has a parting line says it. */
    leave() {
      if (!S) return false; if (S.view === 'again') return api.pick(1);
      const n = S.npc, L = S.view === 'answer' && S.over ? null : leaveOf(), left = S.view === 'answer' && S.over ? null : S.node.left;
      run(left);
      const bye = L?.say ? fill(L.say) : '';
      api.close();
      if (bye) { speak(n, spoken(bye)); n.say?.(mouthFor(bye)); }
      return true;
    },
    close() {
      if (!S) return;
      const n = S.npc; S = null;
      box.classList.add('hidden'); document.body.classList.remove('talking');
      n.talkEnd?.();
      onClose?.(n);
    },
    /** A key while a conversation is open. Returns whether it was used. */
    key(code) {
      if (!S) return false;
      const d = /^(Digit|Numpad)([1-9])$/.exec(code);
      if (d) { api.pick(+d[2] - 1); return true; }
      if (code === 'ArrowUp' || code === 'KeyW' || code === 'KeyT') { S.sel = (S.sel + S.items.length - 1) % S.items.length; render(); return true; }
      if (code === 'ArrowDown' || code === 'KeyS' || code === 'Tab') { S.sel = (S.sel + 1) % S.items.length; render(); return true; }
      if (code === 'Enter' || code === 'KeyE' || code === 'Space' || code === 'NumpadEnter') { api.pick(S.sel); return true; }
      if (code === 'Escape' || code === 'KeyQ') { if (S.view === 'again' || (S.view === 'answer' && !S.over)) api.back(); else api.leave(); return true; }
      return true;                                             // (nothing else reaches the game while you talk)
    },
    /** Each frame while open: the view comes round to their face; they turn to you and their mouth moves. */
    frame(dt) {
      if (!S) return;
      const n = S.npc;
      if (!n.sheet?.alive || n.gone || n.dead) { api.close(); return; }
      n.talkTick?.(dt, player);
      const c = player.camera.position, p = n.obj.position, sit = n.state === 'act' && n.spot?.type === 'sit';
      const hx = p.x, hy = p.y + (sit ? 1.17 : 1.6) * (n.scale || 1), hz = p.z;
      const yaw = Math.atan2(-(hx - c.x), -(hz - c.z)), pitch = Math.atan2(hy - c.y, Math.hypot(hx - c.x, hz - c.z)) - TALK.below;
      const k = Math.min(1, dt * TALK.turn), dy = Math.atan2(Math.sin(yaw - player.yaw), Math.cos(yaw - player.yaw));
      player.yaw += dy * k; player.pitch += (pitch - player.pitch) * k;
      player.syncCamera();
    },
  };
  elList?.addEventListener('click', (e) => { const li = e.target.closest('li[data-i]'); if (li) api.pick(+li.dataset.i); });
  elList?.addEventListener('mousemove', (e) => { const li = e.target.closest('li[data-i]'); if (li && S && +li.dataset.i !== S.sel) { S.sel = +li.dataset.i; for (const el of elList.children) el.classList.toggle('sel', el === li); } });
  return api;
}

// Three pages of the handbook (phase 1 step 8, build 2, D-097; they were one plain screen since D-063):
//   Pack: what you carry, as a sorted list in groups (Weapons, Clothing, Food and medicine, Junk, Notes), each line
//     with its weight and what it is worth, and beside the list the thing picked: what it is, and what you can do
//     with it (wear, take off, use, read, hold, drop). Matt's choice of Dec 19.
//   You: health and limbs, the five attributes, the ten skills, what you wear.
//   Standing: the Council, the Cult and the townsfolk, a plain word each and never a number (step 6, D-092).
// The words are src/data/handbook.json; what things are worth and what is said of them is src/items.js.
import { cash } from './job.js';
import BOOK from './data/handbook.json';
// The Betty's own face beside the count (cut from Matt's Gemini picture, art/money/betty-front.jpg).
const COIN = import.meta.env.BASE_URL + 'assets/ui/betty.png';
import { ATTRS, SKILLS, LIMBS, fullName } from './character.js';
import { ITEMS, SLOTS, item, markWords } from './items.js';
import { seal, betty } from './handbook.js';
/** The seal beside each line of the Standing page (D-106): the harbor's fish scales, the company's wheat, the town's star. */
const STAND_SEAL = { council: 'fish', cult: 'wheat', town: 'star' };

const NAMES = {
  strength: 'Strength', agility: 'Agility', endurance: 'Endurance', wits: 'Wits', charm: 'Charm',
  guns: 'Guns', melee: 'Melee', sneak: 'Sneak', lockpick: 'Lockpick', speech: 'Speech', barter: 'Barter',
  medicine: 'Medicine', repair: 'Repair', survival: 'Survival', athletics: 'Athletics',
  leftArm: 'Left arm', rightArm: 'Right arm', leftLeg: 'Left leg', rightLeg: 'Right leg',
  outfit: 'Outfit', head: 'Head', face: 'Face', pack: 'Pack',
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => (n > 0 && n < 0.1 ? Math.round(n * 100) / 100 : Math.round(n * 10) / 10);
const lb = (n) => `${num(n)} lb`;
const GROUP_OF = Object.fromEntries(BOOK.groups.flatMap((g) => g.kinds.map((k) => [k, g.id])));

export function makePack({ player, hud }) {
  const body = hud.$('packbody'), you = hud.$('youbody'), stand = hud.$('standingbody');
  const P = BOOK.plain;
  const pack = {
    book: null,                 // the handbook, once there is one (main.js)
    sel: null,                  // the kind of thing picked
    get open() { return !!pack.book?.is('pack'); },
    toggle(on = !pack.open) { if (on) pack.book.show('pack'); else pack.book.hide(); },
    /** Use one of a kind: bandages heal and mend limbs, more with Medicine (which they train). */
    use(kind) {
      const s = player.sheet, it = item(kind);
      if (!it?.heals || !s.count(kind)) return false;
      s.remove(kind);
      s.heal(it.heals * (1 + s.skills.medicine / 100));
      if (it.mendsLimbs) s.mendLimbs(0.5 + s.skills.medicine / 200);
      s.use('medicine', 2); pack.onUse?.(kind);
      return true;
    },
    /** What you carry, in the page's order: [{ group, label, small, items: [{ kind, name, n, lb, worth, worn }] }], empty groups left out. */
    groups() {
      const s = player.sheet, worn = new Set(Object.values(s.gear).filter(Boolean));
      const all = [...s.pack].map(([k, n]) => { const it = item(k); return { kind: k, name: it.name, marks: markWords(k), n, lb: it.lb * n, worth: (it.worth || 0) * n, worn: worn.has(k), group: GROUP_OF[it.kind] || 'junk' }; });
      return BOOK.groups.map((g) => ({ group: g.id, label: g.label, small: g.small, items: all.filter((x) => x.group === g.id).sort((a, b) => a.name.localeCompare(b.name)) })).filter((g) => g.items.length);
    },
    /** What can be done with a kind of thing: [[act, label]]. */
    acts(kind) {
      const s = player.sheet, it = item(kind), worn = Object.values(s.gear).includes(kind);
      return [it.slot && (worn ? ['off', 'Take off'] : ['wear', 'Wear']), it.heals && ['use', 'Use'], it.reads && ['read', 'Read'], it.hold && ['hold', 'Hold'], ['drop', 'Drop']].filter(Boolean);
    },
    /** All three pages (a test may read any of them; the book draws only the one that is open). */
    render() { pack.renderPack(); pack.renderYou(); pack.renderStanding(); },
    renderPack() {
      if (!body) return;
      const s = player.sheet, over = s.overloaded, groups = pack.groups(), kinds = groups.flatMap((g) => g.items.map((x) => x.kind));
      if (!kinds.includes(pack.sel)) pack.sel = kinds[0] || null;
      const line = (x) => `<div class="it${x.kind === pack.sel ? ' on' : ''}" data-nav data-kind="${x.kind}"${x.kind === pack.sel ? ' data-first' : ''}><span>${esc(x.name)}${x.n > 1 ? ` × ${x.n}` : ''}${x.worn ? ' <small>(worn)</small>' : ''}${x.marks ? ` <small class="mark">(${esc(x.marks)})</small>` : ''}</span><span>${lb(x.lb)}</span><span>${x.worth || '–'}</span></div>`;
      body.innerHTML = `
        <div class="top"><span class="${over ? 'hurt' : ''}">${esc(P.carrying.replace('{lb}', num(s.weight)).replace('{limit}', s.carryLimit))}</span>
          <span><img class="coin" src="${COIN}" alt="">${cash(s.money)}</span></div>
        ${over ? `<p><span class="aside">${esc(BOOK.heavy.company)}</span> <b style="color:var(--red)">${esc(BOOK.heavy.plain)}</b></p>` : ''}
        <div class="cols">
          <div class="list">${groups.length ? `<div class="head"><span></span><span>${esc(P.weight)}</span><span>${esc(P.worth)}</span></div>` : `<div class="bettyline">${betty('wave')}<p>${esc(P.empty)}</p></div>`}
            ${groups.map((g) => `<h3>${esc(g.label)} <small>${esc(g.small)}</small></h3>${g.items.map(line).join('')}`).join('')}</div>
          <div class="about" id="packabout"></div>
        </div>`;
      pack.renderAbout();
    },
    /** The thing picked, beside the list: what it is and what you can do with it. */
    renderAbout() {
      const box = hud.$('packabout'); if (!box) return;
      const k = pack.sel, s = player.sheet;
      if (!k || !s.stack(k)) { box.innerHTML = `<p><small>${esc(P.pick)}</small></p>`; return; }
      const it = item(k), n = s.stack(k), marks = markWords(k);
      box.innerHTML = `<h4>${esc(it.name)}${n > 1 ? ` × ${n}` : ''}</h4>
        <p>${esc(it.about || '')}${marks ? ` <b class="mark">${esc(marks[0].toUpperCase() + marks.slice(1))}.</b>` : ''}</p>
        <p><small>${esc(P.weight)} ${lb(it.lb)}${n > 1 ? ` each, ${lb(it.lb * n)} in all` : ''} · ${esc(P.worth)} ${it.worth ? cash(it.worth) + (n > 1 ? ' each' : '') : 'nothing'}${it.armour ? ` · Armour ${it.armour}` : ''}${it.carry ? ` · Carries ${it.carry} lb more` : ''}</small></p>
        <div class="acts">${pack.acts(k).map(([act, label]) => `<button class="${act === 'drop' ? 'quiet' : ''}" data-act="${act}" data-kind="${k}">${label}</button>`).join('')}</div>`;
    },
    /** Pick a kind of thing (the ring has come onto its line, or it was clicked). */
    pick(kind) {
      if (kind === pack.sel) return;
      pack.sel = kind;
      for (const el of body.querySelectorAll('.it')) el.classList.toggle('on', el.dataset.kind === kind);
      pack.renderAbout();
    },
    renderYou() {
      if (!you) return;
      const s = player.sheet, row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
      const hp = Math.round(s.health), max = s.maxHealth;
      const limbs = LIMBS.map((l) => `${NAMES[l]}: ${s.isHurt(l) ? '<b style="color:var(--red)">hurt</b>' : 'fine'}`).join(' · ');
      you.innerHTML = `
        <i class="youpic" style="--i:${pack.lookSet?.() === 'f' ? 1 : 0}"></i>
        <h3 style="margin-top:0">${esc(fullName(s.name) || 'You')}</h3>
        <div class="bar${hp < max * 0.35 ? ' low' : ''}" style="height:8px;max-width:420px;background:#bba67c"><i style="width:${Math.round(100 * hp / max)}%;background:var(--green)"></i></div>
        <p>Health ${hp} of ${max} · Armour ${s.armour}<br><small>${limbs}</small></p>
        <div class="cols">
          <div><table><tr><th>Attribute</th><th></th></tr>${ATTRS.map((a) => row(NAMES[a], s.attributes[a])).join('')}</table>
            <h3>Wearing</h3>
            <table>${SLOTS.map((slot) => row(NAMES[slot], s.gear[slot] ? esc(item(s.gear[slot]).name) : '<small>nothing</small>')).join('')}</table></div>
          <div><table><tr><th>Skill</th><th></th></tr>${SKILLS.map((k) => row(NAMES[k], Math.floor(s.skills[k]))).join('')}</table></div>
        </div>`;
    },
    renderStanding() {
      if (!stand) return;
      const law = pack.lawLines?.() || null, W = pack.lawName || '';
      stand.innerHTML = `<table class="standing">${(pack.standing?.() || []).map((r) => `<tr><td>${seal(STAND_SEAL[r.group] || 'star')}${esc(r.name)}</td><td><b class="${r.word === 'Hated' || r.word === 'Wary' ? 'hurt' : ''}">${r.word}</b></td></tr>`).join('')}</table>${law ? `<div class="watchpage"><h3>${esc(W)}</h3>${law.map((l) => `<p${l.bad ? ' class="hurt"' : ''}>${esc(l.text)}</p>`).join('')}</div>` : ''}`;
    },
  };
  body.addEventListener('click', (e) => {
    const line = e.target.closest('.it');
    if (line) { pack.pick(line.dataset.kind); return; }
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const s = player.sheet, k = b.dataset.kind;
    if (b.dataset.act === 'wear') s.equip(k);
    if (b.dataset.act === 'off') for (const slot of SLOTS) if (s.gear[slot] === k) s.unequip(slot);
    if (b.dataset.act === 'use') pack.use(k);
    if (b.dataset.act === 'read' && pack.read?.(item(k).reads)) return;
    if (b.dataset.act === 'hold') {
      // Into your hand, ready to throw (D-091): the book shuts so you can.
      const r = player.holdFromPack(k);
      if (r === 'full') hud.toast('Too many loose things here already.');
      else if (r === 'hands') hud.toast('Your hands are full.');
      else if (r) { pack.toggle(false); return; }
    }
    if (b.dataset.act === 'drop') {
      const r = player.dropFromPack(k);
      if (r === 'full') hud.toast('Too many loose things here already. Put it down somewhere else.');
      else if (r) hud.toast(`Dropped the ${item(k).name.toLowerCase()}.`);
    }
    pack.renderPack();
  });
  return pack;
}

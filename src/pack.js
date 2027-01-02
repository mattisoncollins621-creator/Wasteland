// Three pages of the handbook (phase 1 step 8, build 2, D-097; they were one plain screen since D-063):
//   Pack: what you carry, as a sorted list in groups (Weapons, Clothing, Food and medicine, Junk, Notes), each line
//     with its weight and what it is worth, and beside the list the thing picked: what it is, and what you can do
//     with it (wear, take off, use, read, hold, drop). Matt's choice of Dec 19.
//     Clothes have a page of their own (build D, D-148; Matt approved a picture of it, Dec 27): by the place they are worn in, beside you as you are dressed.
//   You: health and limbs, the five attributes, the ten skills, what you wear, and you (src/figure.js).
//   Standing: the Council, the Cult and the townsfolk, a plain word each and never a number (step 6, D-092).
// The words are src/data/handbook.json; what things are worth and what is said of them is src/items.js.
import { cash } from './job.js';
import BOOK from './data/handbook.json';
// The Betty's own face beside the count (cut from Matt's Gemini picture, art/money/betty-front.jpg).
const COIN = import.meta.env.BASE_URL + 'assets/ui/betty.png';
import { ATTRS, SKILLS, LIMBS, fullName } from './character.js';
import { ITEMS, PLACES, SLOTS, item, inWords, kindOfKey, markWords, marksOf, foodWord } from './items.js';
import { armorOf } from './character.js';
import CLOTHES from './data/clothes.words.json';
import STEALTH_WORDS from './data/stealth.json';
const OIL_WORDS = STEALTH_WORDS.fill, WORN = STEALTH_WORDS.worn;
/** How much is left in a light, with nothing the matter: no red ink for that. */
const plainMark = (key) => { const M = marksOf(key); if (M.f != null && !foodWord.bad(key) && Object.keys(M).length === 1) return true; return !!STEALTH_WORDS.left[kindOfKey(key)] && !(M.b >= 65) && !Object.keys(M).some((x) => x !== 'b'); };
import { seal, betty } from './handbook.js';
/** The seal beside each line of the Standing page (D-106): the harbor's fish scales, the company's wheat, the town's star. */
const STAND_SEAL = { council: 'fish', cult: 'wheat', town: 'star' };

const NAMES = {
  strength: 'Strength', agility: 'Agility', endurance: 'Endurance', wits: 'Wits', charm: 'Charm',
  guns: 'Guns', melee: 'Melee', sneak: 'Sneak', lockpick: 'Lockpick', speech: 'Speech', barter: 'Barter',
  medicine: 'Medicine', repair: 'Repair', survival: 'Survival', athletics: 'Athletics',
  leftArm: 'Left arm', rightArm: 'Right arm', leftLeg: 'Left leg', rightLeg: 'Right leg',
};
const WEAR_WORDS = CLOTHES.page, PLACE_NAMES = { ...WEAR_WORDS.places, pack: BOOK.plain.bag };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const num = (n) => (n > 0 && n < 0.1 ? Math.round(n * 100) / 100 : Math.round(n * 10) / 10);
const lb = (n) => `${num(n)} lb`;
import { iconAt, WHEELED } from './wheel.js';
import { wears, wornOf, stateOf } from './wear.js';
import { PERK_WORDS, listOf, waiting } from './perks.js';
import { nameOfBackground } from './background.js';
const GROUP_OF = Object.fromEntries(BOOK.groups.flatMap((g) => g.kinds.map((k) => [k, g.id])));

export function makePack({ player, hud, figure = null }) {
  const body = hud.$('packbody'), you = hud.$('youbody'), stand = hud.$('standingbody');
  const P = BOOK.plain;
  /** How high the figure can be with `under` pixels left below it on the page, for what is written there. */
  const tall = (slot, under, most) => { const page = hud.$('bookpages'), at = slot.getBoundingClientRect().top - page.getBoundingClientRect().top + page.scrollTop; return Math.max(200, Math.min(most, Math.round(page.clientHeight - at - under))); };
  const pack = {
    book: null,                 // the handbook, once there is one (main.js)
    sel: null,                  // the kind of thing picked
    section: 'weapons',         // which of the five is showing (Matt, Dec 25, D-139: "Sections across the top")
    wheel: null, wear: null,    // the weapon wheel (src/wheel.js), and who mends (src/wear.js), once there are
    get open() { return !!pack.book?.is('pack'); },
    toggle(on = !pack.open) { if (on) pack.book.show('pack'); else pack.book.hide(); },
    /** Use one of a kind: food is eaten and a bandage put on with your own hands (src/eat.js, src/bindup.js), which is begun here. Returns whether it has been. */
    use(kind) {
      const s = player.sheet, it = item(kind);
      if (it?.eats) return !!pack.eat?.(kind);      // (with your own hands: src/eat.js, D-155)
      if (!it?.heals || !s.count(kind)) return false;
      return !!pack.bind?.(kind);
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
      const W = pack.wheel, M = pack.wear, wheels = W && WHEELED.includes(kindOfKey(kind)), mends = M && wears(kind) && wornOf(kind) > 0 && M.kits > 0;
      return [it.slot && (worn ? ['off', WEAR_WORDS.off] : ['wear', WEAR_WORDS.wear]), mends && ['mend', `Fix it (${M.kits} kit${M.kits > 1 ? 's' : ''})`], M?.canApart(kind) && ['apart', PERK_WORDS.apart], it.mends && M?.worn().length && ['usekit', `Fix your ${inWords(M.worn()[0])}`],
        wheels && (W.on(kind) ? ['unwheel', 'Take off the wheel'] : W.full ? ['', 'The wheel is full'] : ['wheel', 'Put on the wheel']), (it.heals || it.eats) && ['use', 'Use'], it.reads && ['read', 'Read'], kindOfKey(kind) === 'lantern' && ['oil', OIL_WORDS.lantern], kindOfKey(kind) === 'lamp_oil' && ['oil', OIL_WORDS.can], it.hold && ['hold', 'Hold'], ['drop', 'Drop']].filter(Boolean);
    },
    /** All three pages (a test may read any of them; the book draws only the one that is open). */
    render() { pack.renderPack(); pack.renderYou(); pack.renderStanding(); },
    /** The next section, or the one before (LT and RT, Q and E). */
    turn(by) { const L = BOOK.sections, i = L.findIndex((x) => x.id === pack.section); pack.open_(L[(i + by + L.length) % L.length].id); },
    open_(id) { pack.section = id; pack.renderPack(); pack.book?.nav?.put(body.querySelector('[data-first]') || body.querySelector('.sects .on')); },
    renderPack() {
      if (!body) return;
      const all = pack.groups(), S = BOOK.sections.find((x) => x.id === pack.section) || BOOK.sections[0], s = player.sheet, over = s.overloaded, groups = all.filter((g) => S.groups.includes(g.group)), kinds = groups.flatMap((g) => g.items.map((x) => x.kind));
      if (!kinds.includes(pack.sel)) pack.sel = kinds[0] || null;
      const pic = (k) => { const at = iconAt(k); return S.id === 'weapons' ? `<i class="armpic"${at ? ` style="background-position:${at}"` : ' style="background:none"'}></i>` : ''; }, onWheel = (k) => (pack.wheel?.on(k) ? '<i class="onwheel" title="On the wheel"></i>' : '');
      const dressing = S.id === 'clothes', dot = (x) => (dressing ? `<i class="dot${x.worn ? ' in' : ''}"></i>` : ''); if (!dressing) figure?.hide();
      const line = (x) => `<div class="it${x.kind === pack.sel ? ' on' : ''}" data-nav data-kind="${x.kind}"${x.kind === pack.sel ? ' data-first' : ''}><span>${dot(x)}${pic(x.kind)}${esc(x.name)}${x.n > 1 ? ` × ${x.n}` : ''}${x.worn ? ` <small>(${esc(WEAR_WORDS.on)})</small>` : ''}${x.marks ? ` <small class="${plainMark(x.kind) ? 'left' : 'mark'}">(${esc(x.marks)})</small>` : ''}${onWheel(x.kind)}</span><span>${lb(x.lb)}</span><span>${x.worth || '–'}</span></div>`;
      body.innerHTML = `
        <div class="top"><span class="${over ? 'hurt' : ''}">${esc(P.carrying.replace('{lb}', num(s.weight)).replace('{limit}', s.carryLimit))}</span>
          <span><img class="coin" src="${COIN}" alt="">${cash(s.money)}</span></div>
        ${over ? `<p><span class="aside">${esc(BOOK.heavy.company)}</span> <b style="color:var(--red)">${esc(BOOK.heavy.plain)}</b></p>` : ''}
        <div class="sects" data-navrow><kbd class="pad padonly">LT</kbd><kbd class="keysonly">Q</kbd>${BOOK.sections.map((x) => { const n = all.filter((g) => x.groups.includes(g.group)).reduce((m, g) => m + g.items.length, 0); return `<button data-sect="${x.id}" class="${x === S ? 'on' : ''}">${esc(x.label)}${n ? ` <small>${n}</small>` : ''}</button>`; }).join('')}<kbd class="pad padonly">RT</kbd><kbd class="keysonly">E</kbd></div>
        <div class="cols${dressing && kinds.length ? ' dressing' : ''}">
          <div class="list">${dressing && kinds.length ? SLOTS.map((slot) => { const L = groups[0].items.filter((x) => item(x.kind).slot === slot), gone = (pack.away?.() || []).filter((x) => item(x.key).slot === slot); return L.length || gone.length ? `<h3>${esc(PLACE_NAMES[slot])}</h3>${L.map(line).join('')}${gone.map((x) => `<div class="it away"><span><i class="dot"></i>${esc(x.name)} <small>(${esc(x.at)})</small></span><span></span><span></span></div>`).join('')}` : ''; }).join('') : `${groups.length ? `<div class="head"><span></span><span>${esc(P.weight)}</span><span>${esc(P.worth)}</span></div>` : `<div class="bettyline">${betty('wave')}<p>${esc(all.length ? P.none : P.empty)}</p></div>`}
            ${groups.map((g) => `${S.groups.length > 1 || g.small ? `<h3>${esc(S.groups.length > 1 ? g.label : g.small)}${S.groups.length > 1 ? ` <small>${esc(g.small)}</small>` : ''}</h3>` : ''}${g.items.map(line).join('')}`).join('')}`}</div>
          ${dressing && kinds.length ? '<div class="side"><div class="figure"></div><div class="about" id="packabout"></div></div>' : '<div class="about" id="packabout"></div>'}
        </div>`;
      if (dressing) { if (kinds.length) figure?.show(body.querySelector('.figure'), tall(body.querySelector('.figure'), 262, 440), { title: WEAR_WORDS.over, hint: P.turn }); else figure?.hide(); }
      pack.renderAbout();
    },
    /** The thing picked, beside the list: what it is and what you can do with it. */
    renderAbout() {
      const box = hud.$('packabout'); if (!box) return;
      const k = pack.sel, s = player.sheet;
      if (!k || !s.stack(k)) { box.innerHTML = `<p><small>${esc(P.pick)}</small></p>`; return; }
      const it = item(k), n = s.stack(k), marks = markWords(k);
      const at = iconAt(k), cond = wears(k) || kindOfKey(k) === 'torch', w = wornOf(k);
      box.innerHTML = `${at ? `<i class="armpic big" style="background-position:${at}"></i>` : ''}<h4>${esc(it.name)}${n > 1 ? ` × ${n}` : ''}</h4>
        <p>${esc(it.about || '')}${marks ? ` <b class="${plainMark(k) ? 'left' : 'mark'}">${esc(marks[0].toUpperCase() + marks.slice(1))}.</b>` : ''}</p>
        ${cond ? `<p class="cond"><small>${esc(P.worn)}</small><u><s class="st${stateOf(k)}" style="width:${100 - w}%"></s></u></p>` : ''}<p><small>${esc(P.weight)} ${lb(it.lb)}${n > 1 ? ` each, ${lb(it.lb * n)} in all` : ''} · ${esc(P.worth)} ${it.worth ? cash(it.worth) + (n > 1 ? ' each' : '') : 'nothing'}${it.stops ? ` · Armor ${Math.round(armorOf(k))}${pack.beside(k)}` : ''}${it.carry ? ` · Carries ${it.carry} lb more` : ''}</small></p>
        ${it.slot ? `<p><small>${['noise', 'dark'].map((w) => `${esc(WORN[w][0])}: ${esc(WORN[w][1 + (it[w] || 0)])}`).join(' · ')}</small></p>` : ''}
        <div class="acts">${pack.acts(k).map(([act, label]) => `<button class="${act === 'drop' || /wheel/.test(act) ? 'quiet' : ''}"${act ? '' : ' disabled'} data-act="${act}" data-kind="${k}">${label}</button>`).join('')}</div>`;
    },
    /** How much more or less a piece of clothing stops than what is worn where it goes. */
    beside(k) {
      const on = player.sheet.gear[item(k).slot]; if (!on || on === k) return ''; const d = Math.round(armorOf(k)) - Math.round(armorOf(on)); if (!d) return '';
      return ` <b class="${d > 0 ? 'more' : 'less'}">${d > 0 ? '▲' : '▼'} ${Math.abs(d)} ${d > 0 ? 'more' : 'less'} than your ${esc(inWords(on))}</b>`;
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
      const bars = (rows) => `<table>${rows.join('')}</table>`;
      // (Each skill is a way to its own page, src/perkpage.js, and says so when there is something there to pick.)
      const first = SKILLS.find((k) => waiting(s, k)) || null, skill = (k) => { const n = waiting(s, k), has = listOf(k).filter((id) => s.perk(id)).length; return `<tr class="skill${n ? ' waits' : ''}" data-nav data-skill="${k}"${k === first ? ' data-first' : ''}><td>${NAMES[k]}${has ? ` <i class="pips">${'<u></u>'.repeat(has)}</i>` : ''}${n ? `<small>${esc(n > 1 ? PERK_WORDS.beside[1].replace('{n}', n) : PERK_WORDS.beside[0])}</small>` : ''}</td><td>${Math.floor(s.skills[k])}</td></tr>`; };
      you.innerHTML = `
        <div class="about-you"><div>
          <h3 style="margin-top:0">${esc(fullName(s.name) || 'You')}${s.background ? `<small>${esc(nameOfBackground(s.background))}</small>` : ''}</h3>
          <div class="bar${hp < max * 0.35 ? ' low' : ''}" style="height:8px;background:#bba67c"><i style="width:${Math.round(100 * hp / max)}%;background:var(--green)"></i></div>
          <p>Health ${hp} of ${max} · Armor ${s.armor}<br><small>${limbs}</small></p>${(pack.condition?.() || []).length ? `<p class="states">${pack.condition().map(([name, plain]) => `<b>${esc(name)}.</b> ${esc(plain)}`).join('<br>')}</p>` : ''}
          <div class="cols"><div>${bars(['<tr><th>Attribute</th><th></th></tr>', ...ATTRS.map((a) => row(NAMES[a], s.attributes[a]))])}</div><div class="skills">${bars(['<tr><th>Skill</th><th></th></tr>', ...SKILLS.map(skill)])}</div></div></div>
          <div class="me"><div class="figure"></div><table class="slots">${['hat', 'top', 'armor', 'gloves', 'bottom', 'pack'].map((slot) => row(esc(PLACE_NAMES[slot]), s.gear[slot] ? esc(item(s.gear[slot]).name) : `<small>${esc(WEAR_WORDS.none)}</small>`)).join('')}</table></div>
        </div>`;
      figure?.show(you.querySelector('.figure'), tall(you.querySelector('.figure'), 212, 560), { title: WEAR_WORDS.over, hint: P.turn });
    },
    renderStanding() {
      if (!stand) return;
      const law = pack.lawLines?.() || null, W = pack.lawName || '';
      stand.innerHTML = `<table class="standing">${(pack.standing?.() || []).map((r) => `<tr><td>${seal(STAND_SEAL[r.group] || 'star')}${esc(r.name)}</td><td><b class="${r.word === 'Hated' || r.word === 'Wary' ? 'hurt' : ''}">${r.word}</b></td></tr>`).join('')}</table>${law ? `<div class="watchpage"><h3>${esc(W)}</h3>${law.map((l) => `<p${l.bad ? ' class="hurt"' : ''}>${esc(l.text)}</p>`).join('')}</div>` : ''}`;
    },
  };
  you?.addEventListener('click', (e) => { const r = e.target.closest('[data-skill]'); if (r) pack.perks?.(r.dataset.skill); });
  body.addEventListener('click', (e) => {
    const sect = e.target.closest('button[data-sect]'); if (sect) { pack.section = sect.dataset.sect; pack.renderPack(); pack.book?.nav?.put(body.querySelector('.sects .on')); return; }
    const line = e.target.closest('.it');
    if (line) { pack.pick(line.dataset.kind); return; }
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const s = player.sheet, k = b.dataset.kind;
    if (b.dataset.act === 'wear' && s.equip(k)) pack.onWear?.(k, true);
    if (b.dataset.act === 'off') { for (const slot of SLOTS) if (s.gear[slot] === k) s.unequip(slot); pack.onWear?.(k, false); }
    if (b.dataset.act === 'use') { const begun = pack.use(k); if (begun) { pack.toggle(false); return; } }
    if (b.dataset.act === 'wheel') pack.wheel.put(k);
    if (b.dataset.act === 'unwheel') pack.wheel.drop(k);
    // (Your own hands do it, so the book shuts to let you see: src/wear.js.)
    if (b.dataset.act === 'mend' || b.dataset.act === 'usekit') { if (pack.mend?.(b.dataset.act === 'mend' ? k : pack.wear.worn()[0])) { pack.toggle(false); return; } }
    if (b.dataset.act === 'apart') { if (pack.apart?.(k)) { pack.toggle(false); return; } }      // (Some Disassembly Required: D-161)
    // (Filling a lantern is done by your own hands too: src/oil.js.)
    if (b.dataset.act === 'oil') { if (pack.oil?.(kindOfKey(k) === 'lantern' ? k : null)) { pack.toggle(false); return; } }
    if (b.dataset.act === 'read' && pack.read?.(item(k).reads)) return;
    if (b.dataset.act === 'hold') {
      // Into your hand, ready to throw (D-091): the book shuts so you can.
      const r = player.holdFromPack(k);
      if (r === 'full') hud.toast('Too many loose things here already.');
      else if (r === 'hands') hud.toast('Your hands are full.');
      else if (r) { pack.toggle(false); return; }
    }
    if (b.dataset.act === 'drop') {
      const on = PLACES.some((slot) => s.gear[slot] === k), r = player.dropFromPack(k); if (r === true && on) pack.onWear?.(k, false);
      if (r === 'full') hud.toast('Too many loose things here already. Put it down somewhere else.');
      else if (r) hud.toast(`Dropped the ${inWords(k)}.`);
    }
    pack.renderPack();
  });
  return pack;
}

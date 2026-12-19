// The pack and character sheet screen (Tab, D-063): health and limbs, the five attributes, the ten skills, what you
// wear and what you carry, with buttons to wear, take off, use and drop. Plain for now: the employee-handbook look
// comes with the interface later in phase 1. Since step 6 (D-092) it also shows your standing with the Council,
// the Cult and Goodhaven, as a word each and never a number (`pack.standing`, set by main.js).
import { cash } from './job.js';
// The Betty's own face beside the count (cut from Matt's Gemini picture, art/money/betty-front.jpg).
const COIN = import.meta.env.BASE_URL + 'assets/ui/betty.png';
import { ATTRS, SKILLS, LIMBS } from './character.js';
import { ITEMS, SLOTS, item } from './items.js';

const NAMES = {
  strength: 'Strength', agility: 'Agility', endurance: 'Endurance', wits: 'Wits', charm: 'Charm',
  guns: 'Guns', melee: 'Melee', sneak: 'Sneak', lockpick: 'Lockpick', speech: 'Speech', barter: 'Barter',
  medicine: 'Medicine', repair: 'Repair', survival: 'Survival', athletics: 'Athletics',
  leftArm: 'Left arm', rightArm: 'Right arm', leftLeg: 'Left leg', rightLeg: 'Right leg',
  outfit: 'Outfit', head: 'Head', face: 'Face', pack: 'Pack',
};
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function makePack({ player, hud, canvas }) {
  const box = hud.$('pack'), body = hud.$('packbody');
  const pack = {
    open: false,
    toggle(on = !pack.open) {
      pack.open = on;
      box.classList.toggle('hidden', !on);
      if (on) { pack.render(); document.exitPointerLock?.(); } else canvas.requestPointerLock?.();
    },
    /** Use one of a kind: bandages heal and mend limbs, more with Medicine (which they train). */
    use(kind) {
      const s = player.sheet, it = ITEMS[kind];
      if (!it?.heals || !s.count(kind)) return false;
      s.remove(kind);
      s.heal(it.heals * (1 + s.skills.medicine / 100));
      if (it.mendsLimbs) s.mendLimbs(0.5 + s.skills.medicine / 200);
      s.use('medicine', 2);
      return true;
    },
    render() {
      const s = player.sheet, row = (a, b) => `<tr><td>${a}</td><td>${b}</td></tr>`;
      const hp = Math.round(s.health), max = s.maxHealth, over = s.overloaded;
      const limbs = LIMBS.map((l) => `${NAMES[l]}: ${s.isHurt(l) ? '<b class="hurt">hurt</b>' : 'fine'}`).join(' · ');
      const worn = new Set(Object.values(s.gear).filter(Boolean));
      const items = [...s.pack].sort((a, b) => item(a[0]).name.localeCompare(item(b[0]).name)).map(([k, n]) => {
        const it = item(k), btn = (act, label) => `<button class="quiet small" data-act="${act}" data-kind="${k}">${label}</button>`;
        const acts = (it.slot ? (worn.has(k) ? btn('off', 'Take off') : btn('wear', 'Wear')) : '') + (it.heals ? btn('use', 'Use') : '') + (it.reads ? btn('read', 'Read') : '') + (it.hold ? btn('hold', 'Hold') : '') + btn('drop', 'Drop');
        return `<tr><td>${esc(it.name)}${n > 1 ? ` × ${n}` : ''}${worn.has(k) ? ' <small>(worn)</small>' : ''}</td><td>${Math.round(it.lb * n * 10) / 10} lb</td><td class="acts">${acts}</td></tr>`;
      }).join('');
      body.innerHTML = `
        <h2>${esc(s.name || 'You')}</h2>
        <div class="bar"><i style="width:${Math.round(100 * hp / max)}%"></i></div>
        <p>Health ${hp} of ${max} · Armour ${s.armour}<br><small>${limbs}</small></p>
        <p class="${over ? 'hurt' : ''}">Carrying ${s.weight} of ${s.carryLimit} lb${over ? ' (too much: you can\'t run or jump)' : ''} · <img src="${COIN}" alt="" style="width:1.7em;height:1.7em;vertical-align:-0.5em;margin-right:0.15em">${cash(s.money)}</p>
        <div class="cols">
          <table><tr><th>Attribute</th><th></th></tr>${ATTRS.map((a) => row(NAMES[a], s.attributes[a])).join('')}</table>
          <table><tr><th>Skill</th><th></th></tr>${SKILLS.map((k) => row(NAMES[k], Math.floor(s.skills[k]))).join('')}</table>
        </div>
        <h3>Standing</h3>
        <table class="standing">${(pack.standing?.() || []).map((r) => row(esc(r.name), `<b class="${r.word === 'Hated' || r.word === 'Wary' ? 'hurt' : ''}">${r.word}</b>`)).join('')}</table>
        <h3>Wearing</h3>
        <table>${SLOTS.map((slot) => row(NAMES[slot], s.gear[slot] ? esc(item(s.gear[slot]).name) : '<small>nothing</small>')).join('')}</table>
        <h3>Pack</h3>
        <table class="items">${items || '<tr><td><small>Empty</small></td></tr>'}</table>
        <p><small><kbd>Tab</kbd> or <kbd>Esc</kbd> to close</small></p>`;
    },
  };
  body.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-act]');
    if (!b) return;
    const s = player.sheet, k = b.dataset.kind;
    if (b.dataset.act === 'wear') s.equip(k);
    if (b.dataset.act === 'off') for (const slot of SLOTS) if (s.gear[slot] === k) s.unequip(slot);
    if (b.dataset.act === 'use') pack.use(k);
    if (b.dataset.act === 'read' && pack.read?.(item(k).reads)) { pack.toggle(false); document.exitPointerLock?.(); return; }
    if (b.dataset.act === 'hold') {
      // Into your hand, ready to throw (D-091): the pack shuts so you can.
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
    pack.render();
  });
  return pack;
}

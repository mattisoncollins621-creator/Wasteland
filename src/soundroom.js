// The sound test room (D-082). The plan: "One screen plays every sound in the game on demand, so each can be
// approved, swapped or turned down by ear." Claude cannot hear, so this is where sound is judged: Matt plays each
// take, picks which ones the game uses, sets how loud, and marks each sound right or not right. His choices are
// used in his own game at once (they are kept in the browser: src/sound.js `sound.choices`), and "Copy my choices"
// gives him a note to paste to Claude, who then makes them the game's own for everybody (sounds.json).
import { sound, SOUND_LIST, AMBIENCE_LIST, audition, auditionAmbience, saveChoices } from './sound.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
/** What a take is called on its button: "ludo_punch_light.ogg" → "punch light"; Kenney's are numbered. */
const takeName = (t, n) => (/^ludo_/.test(t.file) ? t.file.replace(/^ludo_|\.ogg$/g, '').replace(/_/g, ' ') : String(n));

export function makeSoundRoom({ $, onClose }) {
  const root = $('soundroom'), rows = $('soundrows'), text = $('soundtext'), warn = $('soundwarn');
  let playingAmb = null;
  /** A sound's choices, made on first need and thrown away again when they say nothing. */
  const choice = (key) => (sound.choices[key] ??= {});
  const keep = (key) => {
    const c = sound.choices[key];
    if (c) {
      if (c.vol === 1) delete c.vol; if (!c.verdict) delete c.verdict; if (!c.note) delete c.note; if (c.use && !Object.keys(c.use).length) delete c.use;
      if (!Object.keys(c).length) delete sound.choices[key];
    }
    saveChoices();
  };
  const controls = (key) => {
    const c = sound.choices[key] || {}, vol = Math.round((c.vol ?? 1) * 100);
    return `<div class="sctl"><label>Volume <input type="range" min="0" max="200" step="5" value="${vol}" data-vol> <span data-volnow>${vol}%</span></label>
      <button class="quiet${c.verdict === 'right' ? ' yes' : ''}" data-verdict="right">Right</button><button class="quiet${c.verdict === 'wrong' ? ' no' : ''}" data-verdict="wrong">Not right</button>
      <input type="text" data-note placeholder="What is wrong with it?" maxlength="120" value="${esc(c.note || '')}"></div>`;
  };
  function render() {
    let html = '', group = '';
    for (const S of SOUND_LIST) {
      if (S.group !== group) { group = S.group; html += `<h3>${esc(group)}</h3>`; }
      const takes = sound.takes(S.kind); let from = '', line = '', n = 0;
      for (const t of takes) {
        if (t.from !== from) { from = t.from; n = 0; line += `<span class="sfrom">${esc(from)}</span>`; }
        n++;
        line += `<span class="stake"><button data-play="${t.i}" title="${esc(t.file)}">&#9654; ${esc(takeName(t, n))}</button><label title="The game plays this take"><input type="checkbox" data-use="${esc(t.file)}"${t.used ? ' checked' : ''}> in game</label></span>`;
      }
      if (!takes.length) line += '<span class="sfrom">No recording yet</span>';
      html += `<div class="srow" data-key="${S.kind}"><div><b>${esc(S.name)}</b> <small>${esc(S.when)}</small></div>
        <div class="stakes">${line}${sound.made(S.kind) ? '<button class="quiet" data-play="made" title="The sound made up in code, played when no take is in use">&#9654; made-up</button>' : ''}<button class="quiet" data-play="game" title="What the game plays now: one of the takes in use, at a slightly different pitch each time">&#9654; as in the game</button></div>
        ${controls(S.kind)}</div>`;
    }
    html += '<h3>The air of the place</h3>';
    for (const A of AMBIENCE_LIST) {
      html += `<div class="srow" data-key="amb:${A.kind}"><div><b>${esc(A.name)}</b> <small>${esc(A.when)}</small></div>
        <div class="stakes"><button data-amb="${A.kind}">${playingAmb === A.kind ? '&#9632; Stop' : '&#9654; Play'}</button><span class="sfrom">Loops until stopped. Heard as it is outdoors.</span></div>
        ${controls('amb:' + A.kind)}</div>`;
    }
    rows.innerHTML = html;
    warn.textContent = sound.on ? '' : 'Sound is switched off in the menu: turn it on to hear anything here.';
  }
  /** What Matt has decided, in words for him and (the last line) in a form Claude can read back exactly. */
  function summary() {
    const name = Object.fromEntries([...SOUND_LIST.map((S) => [S.kind, S.name]), ...AMBIENCE_LIST.map((A) => ['amb:' + A.kind, A.name])]);
    const right = [], wrong = [], changed = [], none = [];
    for (const key of Object.keys(name)) {
      const c = sound.choices[key] || {};
      if (c.verdict === 'right') right.push(name[key]); else if (c.verdict === 'wrong') wrong.push(name[key] + (c.note ? ` ("${c.note}")` : '')); else none.push(name[key]);
      const bits = [];
      if (typeof c.vol === 'number' && c.vol !== 1) bits.push(`volume ${Math.round(c.vol * 100)}%`);
      if (c.use) { const on = sound.takes(key).filter((t) => t.used).map((t) => t.file.replace(/\.ogg$/, '')); bits.push(on.length ? `plays ${on.join(', ')}` : 'no take in use (the made-up sound plays)'); }
      if (c.note && c.verdict !== 'wrong') bits.push(`note: "${c.note}"`);
      if (bits.length) changed.push(`${name[key]}: ${bits.join('; ')}`);
    }
    return ['Wasteland sound choices', `Right: ${right.join('; ') || 'none yet'}`, `Not right: ${wrong.join('; ') || 'none'}`, `Changed: ${changed.join(' | ') || 'nothing'}`,
      `No opinion yet: ${none.join('; ') || 'none'}`, JSON.stringify({ v: 1, choices: sound.choices })].join('\n');
  }
  const rowOf = (el) => el.closest('.srow'), keyOf = (el) => rowOf(el)?.dataset.key;
  rows.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; const key = keyOf(b); if (!key) return;
    if (b.dataset.play != null) { const w = b.dataset.play; api.lastPlayed = audition(key, w === 'made' || w === 'game' ? w : +w) ? `${key}:${w}` : null; return; }
    if (b.dataset.amb) { playingAmb = playingAmb === b.dataset.amb ? null : b.dataset.amb; auditionAmbience(playingAmb || 'none'); render(); return; }
    if (b.dataset.verdict) { const c = choice(key); c.verdict = c.verdict === b.dataset.verdict ? null : b.dataset.verdict; keep(key); render(); }
  });
  rows.addEventListener('input', (e) => {
    const el = e.target, key = keyOf(el); if (!key) return;
    if (el.dataset.vol != null) { choice(key).vol = +el.value / 100; rowOf(el).querySelector('[data-volnow]').textContent = `${el.value}%`; keep(key); }
    else if (el.dataset.note != null) { choice(key).note = el.value.trim(); keep(key); }
    else if (el.dataset.use != null) {
      // (Only what differs from the game's own is kept: ticking a take back to how it was forgets the choice.)
      const c = choice(key), t = sound.takes(key).find((x) => x.file === el.dataset.use); c.use ??= {};
      if (t && el.checked === !t.spare) delete c.use[t.file]; else c.use[el.dataset.use] = el.checked;
      keep(key);
    }
  });
  const api = {
    open: false, lastPlayed: null, summary, render,
    show() { api.open = true; playingAmb = null; auditionAmbience('none'); text.classList.add('hidden'); render(); root.classList.remove('hidden'); },
    hide() { if (!api.open) return; api.open = false; playingAmb = null; auditionAmbience(null); root.classList.add('hidden'); onClose?.(); },
    /** Every choice back to the game's own. */
    reset() { for (const k of Object.keys(sound.choices)) delete sound.choices[k]; saveChoices(); render(); text.classList.add('hidden'); },
    async copy() {
      const t = summary(); text.textContent = t; text.classList.remove('hidden');
      try { await navigator.clipboard.writeText(t); return true; } catch { return false; }       // (the box can be selected and copied by hand)
    },
  };
  $('btnSoundClose').onclick = () => api.hide();
  $('btnSoundReset').onclick = () => api.reset();
  $('btnSoundCopy').onclick = async () => { const ok = await api.copy(); $('btnSoundCopy').textContent = ok ? 'Copied: paste it to Claude' : 'Select the box and copy it'; setTimeout(() => { $('btnSoundCopy').textContent = 'Copy my choices'; }, 2600); };
  return api;
}

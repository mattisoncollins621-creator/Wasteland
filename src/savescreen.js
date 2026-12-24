// The Saves page of the handbook (phase 1 step 7, D-095; a page of the one handbook since step 8 build 2, D-097:
// "Your Permanent Record"). Every save with its name, whose game it is, where and
// when in the game, and when it was made; a box to name a new one; and for each: load it, save over it (one you
// named), write it out to a file, delete it. A file can be read back in. Anything that loses something (loading,
// saving over, deleting) is asked twice: the button says what will happen and wants a second click.
// The page's company heading and aside are the handbook's (src/data/handbook.json); the ring (src/menunav.js) works
// its buttons with a controller or the arrow keys.
import { ago, tooOld, OLD_SAVE } from './save.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const clockText = (minutes) => `${Math.floor(minutes / 60) % 24}:${String(Math.floor(minutes % 60)).padStart(2, '0')}`;       // as the game's own clock writes it
const KIND = { quick: 'quicksave', auto: 'autosave' };

/**
 * $(id): an element. list(): the saves, newest first. blocked(): why the game cannot be saved now, or ''.
 * suggest(): a name for a new save. placeName(id): a place as people call it.
 * save(name, id): keep the game (id: the save to write over, or null for a new one); returns '' or why it failed.
 * load(id), remove(id), out(id): { file, text } or null, read(text, fileName): { ok, why }.
 * keeps(): whether the browser has promised to keep the saves (true, false, or null if it cannot be asked);
 * room(): { used, saves }. onClose(): "Back to the game" was pressed. `S.book` is the handbook (set by main.js).
 */
export function makeSaveScreen({ $, list, blocked, suggest, placeName, save, load, remove, out, read, keeps, room, onClose }) {
  const rows = $('saverows');
  let asked = null;      // the button waiting for its second click, and what it said before
  const unask = () => { if (asked) { asked.b.textContent = asked.was; asked.b.classList.add('quiet'); asked = null; } };
  /** True on the second click of the same button; on the first, the button asks. */
  const twice = (b, question) => {
    if (asked?.b === b) { asked = null; return true; }
    unask(); asked = { b, was: b.textContent }; b.textContent = question; b.classList.remove('quiet');
    return false;
  };
  const note = (text) => { $('savesnote').textContent = text || ''; };
  const S = {
    book: null,
    get open() { return !!S.book?.is('saves'); },
    show() { S.book.show('saves'); },
    /** Turn away from the page (to Settings and pause). */
    hide() { if (S.open) S.book.show('settings'); },
    /** The page has just been turned to. */
    enter() { asked = null; note(''); $('saveName').value = suggest(); },
    render() {
      const saves = list(), why = blocked(), old = saves.filter(tooOld).length;
      $('savesnow').textContent = (old ? `${old === 1 ? 'One save is' : old + ' saves are'} from an earlier build and can’t be played in this one. ` : '') + (saves.length === old && old ? 'Name a save below, or press P while you play for a quicksave.' : saves.length ? `${saves.length - old} save${saves.length - old === 1 ? '' : 's'} kept in this browser. Loading one puts the game back exactly as it was then.` : 'No saves yet. Name one below, or press P while you play for a quicksave.');
      $('btnSaveNew').disabled = !!why; $('saveWhy').textContent = why;
      rows.innerHTML = saves.map((m) => `<div class="saverow" data-id="${esc(m.id)}"><div><b>${esc(m.name)}</b>${KIND[m.kind] ? ` <small>${KIND[m.kind]}${m.kind === 'auto' && m.reason ? ' ' + esc(m.reason) : ''}</small>` : ''}<br>`
        + `<small>${esc(m.who || 'No name yet')} · ${esc(placeName(m.place))} · day ${m.day}, ${clockText(m.minutes)} · made ${ago(m.at)}</small></div>`
        + (tooOld(m) ? '<div class="acts"><small>from an earlier build</small><button class="small quiet" data-act="remove">Delete</button></div></div>'      // (D-132: listed, never played, his to delete)
          : `<div class="acts"><button class="small" data-act="load">Load</button>${m.kind === 'manual' ? '<button class="small quiet" data-act="over">Save over</button>' : ''}`
        + `<button class="small quiet" data-act="out">Export</button><button class="small quiet" data-act="remove">Delete</button></div></div>`)).join('');
      const k = keeps(), r = room();
      $('saveskeep').textContent = (k === true ? 'This browser has promised to keep your saves.'
        : k === false ? 'This browser has not promised to keep these saves: it may clear them if the disk runs low. Export the ones that matter.'
          : 'This browser cannot be asked to keep saves safe. Export the ones that matter.')
        + ` Saves belong to this browser on this device: Export and Import are how one moves to another. They take about ${r.used} thousand characters of the 5 million a browser allows.`;
    },
  };
  $('btnSaveNew').onclick = () => {
    unask();
    const name = $('saveName').value.trim() || suggest(), why = save(name, null);
    note(why || `Saved as “${name}”.`); if (!why) $('saveName').value = suggest();
    S.render();
  };
  $('saveName').addEventListener('keydown', (e) => { if (e.code === 'Enter') $('btnSaveNew').click(); });
  rows.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    const id = b.closest('.saverow')?.dataset.id, act = b.dataset.act, m = list().find((x) => x.id === id); if (!m) return;
    if (act !== 'remove' && tooOld(m)) { note(OLD_SAVE); return; }
    if (act === 'load') { if (twice(b, 'Load it? Play since your last save is lost')) load(id); return; }
    if (act === 'over') {
      const why = blocked(); if (why) { note(why); return; }
      if (twice(b, 'Save over it?')) { const bad = save(m.name, id); note(bad || `Saved over “${m.name}”.`); S.render(); }
      return;
    }
    if (act === 'remove') { if (twice(b, 'Delete it for good?')) { remove(id); note(`Deleted “${m.name}”.`); S.render(); } return; }
    if (act === 'out') {
      unask();
      const f = out(id); if (!f) { note('That save could not be read.'); return; }
      const a = document.createElement('a'), url = URL.createObjectURL(new Blob([f.text], { type: 'application/json' }));
      a.href = url; a.download = f.file; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
      note(`Written out as ${f.file}, wherever this browser puts downloads.`);
    }
  });
  $('btnImport').onclick = () => { unask(); $('importFile').value = ''; $('importFile').click(); };
  $('importFile').addEventListener('change', async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    let text = ''; try { text = await file.text(); } catch { note('That file could not be read.'); return; }
    const r = read(text, file.name);
    note(r.ok ? `Imported as “${r.meta.name}”. It is in the list: Load it to play it.` : r.why);
    S.render();
  });
  $('btnSavesClose').onclick = () => onClose?.();
  return S;
}

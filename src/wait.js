// Waiting and sleeping (phase 1 step 4): let hours go by at once. The wait panel opens anywhere with T; a free bed
// offers sleep with E. Time is skipped on the clock, the world catches up (people go where their day puts them),
// and you rest: a little health back for waiting, three times as much and mended limbs for sleeping.
// On the ground outdoors you can lie down where you are (D-159): half the rest of a bed.
// You can't wait or sleep while someone is fighting you, in the water, or carrying something in your hands.
import { clock } from './clock.js';

export const REST = { sleepHeals: 3 };       // times the ordinary healing while asleep
const el = (id) => document.getElementById(id);
const fmt = (mins) => { const h = Math.floor(mins / 60), m = Math.round(mins % 60); return h ? (m ? `${h} h ${m} min` : `${h} hour${h === 1 ? '' : 's'}`) : `${m} min`; };

/** onPass(minutes, asleep): do the skipping (main.js). canRest(): null when it is allowed, or a line saying why not. */
/** lie(): what the button for lying down where you are says, or '' where there is none of that. */
export function makeWait({ onPass, canRest, lie = () => '' }) {
  const W = {
    open: false, asleep: false,
    /** Open the panel: 'wait' or 'sleep'. Returns false (with the reason in W.why) when resting is not allowed now. */
    show(mode = 'wait') {
      W.why = canRest();
      if (W.why) return false;
      W.asleep = mode === 'sleep' || mode === 'rough'; W.rough = mode === 'rough'; W.open = true;
      el('waitTitle').textContent = W.asleep ? 'Sleep' : 'Wait';
      el('waitNow').textContent = `It is ${clock.time()} on day ${clock.day}.`;
      const to = (hour, name) => ({ mins: clock.until(hour), label: `Until ${name} (${fmt(clock.until(hour))})` });
      const choices = W.asleep
        ? [to(6, '6:00, morning'), { mins: 480, label: '8 hours' }, { mins: 180, label: '3 hours' }, { mins: 60, label: '1 hour' }]
        : [{ mins: 60, label: '1 hour' }, { mins: 180, label: '3 hours' }, to(7.5, '7:30'), to(12, 'noon'), to(19, '19:00')];
      el('waitBtns').innerHTML = choices.map((c, i) => `<button data-mins="${c.mins}"${i ? ' class="quiet"' : ''}>${c.label}</button>`).join(' ') + (!W.asleep && lie() ? ` <button class="quiet" data-lie="1">${lie()}</button>` : '') + ' <button class="quiet" data-mins="0">Cancel</button>';
      el('wait').classList.remove('hidden');
      document.exitPointerLock?.();
      return true;
    },
    hide() { W.open = false; el('wait').classList.add('hidden'); },
  };
  el('waitBtns').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lie) { W.hide(); W.show('rough'); return; }
    const mins = +b.dataset.mins, asleep = W.rough ? 'rough' : W.asleep;
    W.hide();
    if (mins > 0) onPass(mins, asleep);
  });
  return W;
}

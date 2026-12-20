// The on-screen keyboard (phase 2, D-106; Matt, Dec 20: "When using the controller on the character creator screen I
// can't type in my name using it. We will need a keyboard to pop up so people can use the controller to type").
//
// It opens when a name box is chosen with a controller (the ring's A on it: src/menunav.js `onText`), under the box,
// and works like every other menu: the stick or D-pad moves the ring across the keys, A types the key in hand, B
// deletes the last letter, Menu (Start) finishes, and so does the Done key. Anything later that asks for typing (a
// save's name) uses the same keyboard. The real keyboard still types straight into the box: a key pressed on it shuts
// this one. (Written without a controller: Claude cannot hold one.)

const ROWS = ['1234567890', 'QWERTYUIOP', "ASDFGHJKL'", 'ZXCVBNM-,.'];

/** nav: the ring (src/menunav.js). Returns { open, isOpen, el, button(name), close(), type(ch), erase() }. */
export function makePadKeys({ nav }) {
  const el = document.createElement('div');
  el.id = 'padkeys'; el.className = 'card hidden';
  el.innerHTML = `<div class="pkshow"><span id="pkvalue"></span><i class="pkcaret"></i></div>
    ${ROWS.map((r) => `<div class="pkrow">${[...r].map((c) => `<button data-k="${c === "'" ? '&#39;' : c}">${c}</button>`).join('')}</div>`).join('')}
    <div class="pkrow"><button data-k="shift" class="quiet wide">Shift</button><button data-k=" " class="wide space">Space</button><button data-k="back" class="quiet wide">Delete</button><button data-k="done" class="wide">Done</button></div>
    <div class="pkhint"><kbd class="pad pA">A</kbd> type · <kbd class="pad pB">B</kbd> delete · <kbd class="pad">Menu</kbd> done</div>`;
  document.body.appendChild(el);
  const shown = el.querySelector('#pkvalue');
  let box = null, was = null, upper = true;

  const show = () => { shown.textContent = box?.value || ''; for (const b of el.querySelectorAll('button[data-k]')) if (b.dataset.k.length === 1 && /[a-z]/i.test(b.dataset.k)) b.textContent = upper ? b.dataset.k.toUpperCase() : b.dataset.k.toLowerCase(); };
  const changed = () => { box.dispatchEvent(new Event('input', { bubbles: true })); show(); };

  const api = {
    el,
    get isOpen() { return !!box; },
    get value() { return box?.value ?? null; },
    /** Open for the name box `input`. */
    open(input) {
      if (!input) return false;
      box = input; was = { root: nav.root };
      // The first letter is a capital, the rest small, as a name is written.
      upper = !input.value;
      el.classList.remove('hidden');
      const r = input.getBoundingClientRect(), h = el.offsetHeight, w = el.offsetWidth;
      const below = r.bottom + 8 + h < innerHeight;
      el.style.left = `${Math.max(8, Math.min(innerWidth - w - 8, r.left))}px`;
      el.style.top = `${below ? r.bottom + 8 : Math.max(8, r.top - h - 8)}px`;
      show();
      nav.enter(el, el.querySelector('button[data-k="Q"]'));
      return true;
    },
    /** Shut it; the ring goes back to the name box. */
    close() {
      if (!box) return false;
      const b = box; box = null;
      el.classList.add('hidden');
      nav.enter(was?.root || null, b);
      if (nav.root) nav.put(b);
      b.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
    type(ch) {
      if (!box) return false;
      const max = box.maxLength > 0 ? box.maxLength : 60;
      if (box.value.length >= max) return false;
      box.value += upper && /[a-z]/i.test(ch) ? ch.toUpperCase() : /[a-z]/i.test(ch) ? ch.toLowerCase() : ch;
      if (/[a-z]/i.test(ch)) upper = false;
      if (ch === ' ' || ch === '-') upper = true;            // (Mary Ann, Jo-Beth)
      changed(); return true;
    },
    erase() { if (!box || !box.value) return false; box.value = box.value.slice(0, -1); upper = !box.value || /[ -]$/.test(box.value); changed(); return true; },
    /** A controller button while it is open. Returns true (it takes every button). */
    button(b) {
      if (b === 'B') api.erase();
      else if (b === 'START') api.close();
      else if (b === 'A') nav.press();
      else if (b === 'Y') { upper = !upper; show(); }
      else if (b === 'X') api.type(' ');
      else { const dir = { UP: 'up', DOWN: 'down', LEFT: 'left', RIGHT: 'right' }[b]; if (dir) nav.move(dir); }
      return true;
    },
  };
  el.addEventListener('click', (e) => {
    const k = e.target.closest('button[data-k]')?.dataset.k; if (k == null) return;
    if (k === 'back') api.erase();
    else if (k === 'done') api.close();
    else if (k === 'shift') { upper = !upper; show(); }
    else api.type(k);
  });
  el.addEventListener('pointerdown', (e) => { nav.put(e.target); e.preventDefault(); });
  return api;
}

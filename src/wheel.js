// The weapon wheel (phase 4, build B, D-141; the plan is D-139, from Matt's cards of Dec 25: up to eight weapons, chosen in the Pack; "it should stay up until
// you click right on the d pad or select a weapon").
//
// A tap of the D-pad's right side (2 on a keyboard) draws the gun or puts it away, as it always has. Held, it opens the wheel, which stays up when it is let go:
//   controller   the right stick points, and what it points at stays lit when the stick is let go; RT or A takes it; the D-pad's right side closes it. You can still walk.
//   mouse        move toward it and click, or turn the wheel; 2 closes it
// Time all but stops while it is up. It opens on what you had before this, so that going back to it is one press more. Holding F opens it too.
//
// There are eight places round it, and your fists at the bottom. Something new takes the first empty one by itself; what is on it is chosen in the Pack
// (src/pack.js), and a place is kept for what you have put down, so nothing moves about under your thumb.
import { HAND_WEAPONS } from './arms.js';
import { GUN_KINDS, isGun } from './guns.js';
import { item, kindOfKey } from './items.js';
import { stateOf, usedKey, wears, wornOf } from './wear.js';

/** places: round the ring besides your fists; hold: seconds the button is held before it opens; slow: how fast time runs meanwhile; stick: how far the stick is pushed before it points; mouse: pixels from the middle to its edge */
export const WHEEL = { places: 8, hold: 0.28, slow: 0.07, stick: 0.45, mouse: 110 };
/** What may go on it. */
export const WHEELED = [...HAND_WEAPONS, ...GUN_KINDS, 'molotov', 'lantern', 'torch'];
/** Where each place is, degrees clockwise from the top, and the order they are filled in: the top ones first. */
const AT = (i) => 180 + 40 * (i + 1), FILL = [3, 4, 2, 5, 1, 6, 0, 7];
/** Each one's picture, by its number in public/assets/ui/arms.webp (tools/make_arm_icons.mjs), five to a row. */
export const ICONS = [...WHEELED.filter((k) => k !== 'watch_shotgun'), 'fists', 'mending_kit'], ROWS = Math.ceil(ICONS.length / 5);
export const iconAt = (kind) => { const i = ICONS.indexOf(kindOfKey(kind) === 'watch_shotgun' ? 'shotgun' : kindOfKey(kind));      // (the watch's has the other's picture: they are the same kind of gun)
  return i < 0 ? null : `${(i % 5) * 25}% ${Math.floor(i / 5) * 100 / (ROWS - 1)}%`; };

/** player; hud; take(kind): have it in hand ('fists' too); held(): what is in hand now; gun(kind): what is in that gun, and to spare, in words; words: what worn things are called */
export function makeWheel({ player, hud, take, held, gun = () => '', words = ['', ''], onOpen = () => {}, onStep = () => {} }) {
  const el = document.createElement('div'); el.id = 'wheel'; el.className = 'hidden hudtext'; document.body.appendChild(el);
  const places = Array(WHEEL.places).fill(null), off = new Set(); let up = false, lit = 'fists', seen = new Set(), before = 'fists', now = 'fists', px = 0, py = 0, was = {};
  const has = (k) => k === 'fists' || !!player.sheet?.count(k), ring = () => [...places.map((k, i) => [k, AT(i) % 360]).filter(([k]) => k && has(k)), ['fists', 180]].sort((a, b) => a[1] - b[1]);
  const api = {
    WHEEL, el, places, off, get open() { return up; }, get slow() { return up ? WHEEL.slow : 1; }, get lit() { return lit; }, get before() { return before; }, has,
    /** Whether `kind` has a place, and giving it one or taking it off. put: false when all eight are taken. */
    on: (kind) => places.includes(kindOfKey(kind)),
    get full() { return places.every((k) => k && has(k)); },
    put(kind) { kind = kindOfKey(kind); if (!WHEELED.includes(kind) || places.includes(kind)) return places.includes(kind); const i = FILL.find((j) => !places[j]) ?? FILL.find((j) => !has(places[j])); if (i == null) return false; places[i] = kind; off.delete(kind); return true; },
    drop(kind) { kind = kindOfKey(kind); const i = places.indexOf(kind); if (i >= 0) places[i] = null; off.add(kind); },
    /** Something in the pack that was not there a moment ago goes on by itself, if it was never taken off and there is room. (Only then: one there was no room for waits to be put on from the Pack, and does not take the place of whatever you put down.) */
    tick() {
      const list = WHEELED.filter(has); if (!seen) seen = new Set(list); if (list.length !== seen.size || list.some((k) => !seen.has(k))) { for (const k of list) if (!seen.has(k) && !places.includes(k) && !off.has(k)) api.put(k); seen = new Set(list); }
      const h = held(); if (h && h !== now) { before = now; now = h; } if (up && (player.down || player.gone || player.swimming || player.ladder || !player.enabled)) api.close();
    },
    show() {
      if (up) return false; api.tick(); up = true; player.wheelUp = true; onOpen(true); px = py = 0; was = {};
      const back = held() ? before : now; lit = ring().some(([k]) => k === back) ? back : ring()[0][0]; el.classList.remove('hidden'); document.body.classList.add('wheeling'); draw(); return true;
    },
    close() { if (!up) return false; up = false; player.wheelUp = false; player.spend(); el.classList.add('hidden'); document.body.classList.remove('wheeling'); onOpen(false); return true; },
    /** What is lit is taken in hand. */
    pick(kind = lit) { if (!up) return false; api.close(); take(kind); return true; },
    /** The next one round. */
    step(n) { if (!up) return; const L = ring(), i = L.findIndex(([k]) => k === lit); light(L[(i + n + L.length) % L.length][0]); px = py = 0; },
    /** A direction pointed in: x to the right, y down, from 0 to 1. */
    point(x, y) { if (!up || Math.hypot(x, y) < WHEEL.stick) return; const a = (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, far = (b) => Math.abs(((a - b + 540) % 360) - 180); light(ring().reduce((m, e) => (far(e[1]) < far(m[1]) ? e : m))[0]); },
    /** The mouse, moved. */
    mouse(dx, dy) { if (!up) return; px += dx / WHEEL.mouse; py += dy / WHEEL.mouse; const l = Math.hypot(px, py); if (l > 1) { px /= l; py /= l; } api.point(px, py); },
    /** A controller's button while it is up. Every one is the wheel's until it closes. */
    button(b) { if (b === 'RT' || b === 'A') api.pick(); else if (b === 'RIGHT') api.close(); else if (b === 'LEFT') api.step(-1); return true; },
    toJSON: () => ({ places: [...places], off: [...off], before, now }),
    load(o) { places.fill(null); (o?.places || []).slice(0, WHEEL.places).forEach((k, i) => { places[i] = WHEELED.includes(k) ? k : null; }); off.clear(); for (const k of o?.off || []) off.add(k); before = o?.before || 'fists'; now = o?.now || 'fists'; seen = o ? null : new Set(); api.close(); },
  };
  function light(kind) { if (kind === lit) return; lit = kind; onStep(); draw(); }
  const nameOf = (k) => (k === 'fists' ? 'Fists' : item(k).name);
  /** What is said under its name: how worn it is, how many there are, what is in the gun. */
  const says = (k) => { if (k === 'fists') return ''; if (isGun(k)) { const w = words[stateOf(usedKey(player.sheet, k)) - 1]; return [gun(k), w].filter(Boolean).join(' · '); } const n = player.sheet.count(k), w = wears(k) ? words[stateOf(usedKey(player.sheet, k)) - 1] : ''; return [n > 1 ? `× ${n}` : '', w].filter(Boolean).join(' · '); };
  function draw() {
    const h = held(), R = 39, esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const place = (k, deg, i) => { const a = deg * Math.PI / 180, x = 50 + R * Math.sin(a), y = 50 - R * Math.cos(a), there = k && has(k), key = there && k !== 'fists' && wears(k) ? usedKey(player.sheet, k) : null;
      return `<i class="${there ? 'there' : 'none'}${k === lit ? ' lit' : ''}${k === h ? ' now' : ''}" data-at="${i}" data-kind="${there ? k : ''}" style="left:${x.toFixed(1)}%;top:${y.toFixed(1)}%">${there ? `<b style="background-position:${iconAt(k)}"></b>${key && wornOf(key) ? `<u><s style="width:${100 - wornOf(key)}%" class="st${stateOf(key)}"></s></u>` : ''}` : ''}</i>`; };
    el.innerHTML = places.map((k, i) => place(k, AT(i), i)).join('') + place('fists', 180, 'f') + `<div class="mid"><strong>${esc(nameOf(lit))}</strong><span>${esc(says(lit))}</span></div>
      <div class="how"><span class="keysonly"><kbd>Click</kbd> take · <kbd>2</kbd> close</span><span class="padonly"><kbd class="pad">RT</kbd> take · <kbd class="pad">D-pad →</kbd> close</span></div>`;
  }
  return api;
}

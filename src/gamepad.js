// A controller (step 5a, D-075; Matt: "I also like using an Xbox controller"). The standard layout every browser
// gives an Xbox pad: sticks move and look, and each button is one of the game's own actions, so the controller does
// exactly what the keys and the mouse do. Menus (D-097) are worked with the ring (src/menunav.js); typing a name with
// the on-screen keyboard (src/padkeys.js, D-106).
//   left stick: move (click it: run)     right stick: look
//   RB: light attack    RT: heavy attack    LT: block (just as a blow lands: a counter)    B: dodge
//   A: jump, and Play on the menu      X: use, take, talk (E)     Y: fists up or down
//   LB held: lean, with the left stick (D-151)     D-pad up held: whistle
//   D-pad up: wait     D-pad down: pack     Start: the menu     right stick click: lock on or let go
// Locked on to someone (src/player.js), the right stick aims your blow instead of turning you.
// (Written without a controller: Claude cannot hold one. Stick speed and dead zone are Matt's to judge.)
// dead: how far a stick moves before it counts. trigger: how far a trigger is pulled before it counts (they were 0.18
// and 0.4: Matt, Dec 17, "less reactive on the controller"). full: the stick is at full speed this far out, not only
// at its very edge. curve: 1 is straight; higher makes small looks finer.
export const PAD = { dead: 0.1, trigger: 0.12, full: 0.82, curve: 1.35 };
const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const was = {};
let pad = null;
/**
 * Vibration (D-077; Matt, Dec 17: "a vibration when your fist connects with the other person and vice versa").
 * Each is [the heavy motor 0..1, the light motor 0..1, milliseconds]. (Written without a controller: the strengths
 * and lengths are Matt's to judge. Chrome and Edge do this; a browser or a pad that cannot simply does nothing.)
 */
export const RUMBLE = {
  hit: [0.3, 0.65, 70], heavy: [0.85, 0.7, 150], blocked: [0.12, 0.4, 50], combo: [1, 0.9, 220],
  hurt: [0.75, 0.5, 150], hurtHeavy: [1, 0.8, 240], guard: [0.3, 0.5, 80], counter: [0.15, 0.9, 110], knock: [0.15, 0.35, 50],
};
export const rumbling = { on: true, last: null };
export function rumble(kind) {
  const r = RUMBLE[kind]; if (!r || !rumbling.on) return false;
  rumbling.last = kind;
  const a = pad?.vibrationActuator; if (!a?.playEffect) return false;
  try { a.playEffect('dual-rumble', { startDelay: 0, duration: r[2], strongMagnitude: r[0], weakMagnitude: r[1] })?.catch?.(() => {}); } catch { return false; }
  return true;
}
/**
 * Which the player is using (phase 2, D-106; Matt, Dec 20: "We may also want the game to recognize that there is a
 * controller connected and the game adjusts to that"). `pad` turns true when a controller is connected or one of its
 * buttons or sticks is used, and false again when the keyboard or the mouse is (a real key or click, or the mouse
 * moved more than `mouse` pixels at once: a nudged desk does not count). The page's body has the class `pad` while
 * it is true, so the play screen and menus show the Xbox buttons; `onChange(pad)` is told each time it turns.
 */
export const input = { pad: false, mouse: 6, onChange: null };
export function useController(on) {
  on = !!on; if (on === input.pad) return;
  input.pad = on;
  if (typeof document !== 'undefined') document.body.classList.toggle('pad', on);
  input.onChange?.(on);
}
if (typeof addEventListener !== 'undefined') {
  addEventListener('gamepadconnected', (e) => { if (e.gamepad?.mapping === 'standard') useController(true); });
  addEventListener('keydown', (e) => { if (e.isTrusted) useController(false); }, true);
  addEventListener('mousedown', (e) => { if (e.isTrusted) useController(false); }, true);
  addEventListener('mousemove', (e) => { if (e.isTrusted && input.pad && Math.abs(e.movementX) + Math.abs(e.movementY) > input.mouse) useController(false); }, true);
}
/** The Xbox names for the keys and clicks the game's prompts name (`<kbd>E</kbd>` and the like). */
export const PAD_NAMES = { Mouse: 'LS', E: 'X', Space: 'A', Enter: 'A', Click: 'RB', click: 'RB', 'right click': 'RT', 'Right click': 'LT', Tab: 'D-pad ↓', J: 'D-pad ↓', M: 'Menu', Esc: 'B', Q: 'B', T: 'D-pad ↑', P: 'View', C: 'D-pad ←', 2: 'D-pad →', F: 'Y', X: 'RS', R: 'RB', L: 'View', V: 'LB', H: 'D-pad ↑', G: 'D-pad ←' };
/** Markup with its `<kbd>` keys given as controller buttons (A, B, X and Y in their own colours). */
export const padMarkup = (html) => String(html).replace(/<kbd>([^<]+)<\/kbd>/g, (m, k) => {
  const b = PAD_NAMES[k]; if (!b) return m;
  return `<kbd class="pad${/^[ABXY]$/.test(b) ? ' p' + b : ''}">${b}</kbd>`;
});
const axis = (v) => { const a = Math.abs(v); return a < PAD.dead ? 0 : Math.sign(v) * Math.min(1, (a - PAD.dead) / (PAD.full - PAD.dead)); };

/**
 * Read the controller for this frame. Fills `stick` (the player's: x, z, lookX, lookY, run, jump) and calls
 * on.down(name) / on.up(name) once as each button goes down or comes up (names: the keys of the list above).
 * Returns true when a controller is connected.
 */
export function pollPad(stick, on) {
  const pads = navigator.getGamepads?.() || []; let p = null;
  for (const g of pads) if (g && g.connected && g.mapping === 'standard') { p = g; break; }
  pad = p;
  if (!p) { if (was.any) { stick.x = stick.z = stick.lookX = stick.lookY = 0; stick.run = stick.jump = stick.lean = false; was.any = false; useController(false); } return false; }   // (unplugged: back to the keys)
  if (!was.any) useController(true);        // (a controller already plugged in when the page loads: no event says so)
  was.any = true;
  stick.x = axis(p.axes[0] || 0); stick.z = axis(p.axes[1] || 0);
  const lx = axis(p.axes[2] || 0), ly = axis(p.axes[3] || 0);
  stick.lookX = Math.sign(lx) * Math.abs(lx) ** PAD.curve; stick.lookY = Math.sign(ly) * Math.abs(ly) ** PAD.curve;   // finer near the middle, quick at the edge
  const held = (i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > PAD.trigger); };
  if (held(B.LS)) was.run = true; if (!stick.x && !stick.z) was.run = false;   // click the stick to run until you stop
  stick.run = !!was.run; stick.jump = held(B.A); stick.lean = held(B.LB);
  if (!input.pad && Math.max(Math.abs(stick.x), Math.abs(stick.z), Math.abs(lx), Math.abs(ly)) > 0.5) useController(true);
  for (const [name, i] of Object.entries(B)) {
    const h = held(i);
    if (h && !was[name]) { useController(true); on.down?.(name); } else if (!h && was[name]) on.up?.(name);
    was[name] = h;
  }
  return true;
}

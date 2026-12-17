// A controller (step 5a, D-075; Matt: "I also like using an Xbox controller"). The standard layout every browser
// gives an Xbox pad: sticks move and look, and each button is one of the game's own actions, so the controller does
// exactly what the keys and the mouse do. Menus, the pack and the character creator still need the mouse.
//   left stick: move (click it: run)     right stick: look
//   RB: light attack    RT: heavy attack    LT: block (just as a blow lands: a counter)    B: dodge
//   A: jump, and Play on the menu      X: use, take, talk (E)     Y: fists up or down
//   D-pad up: wait     D-pad down: pack     Start: the menu
// (Written without a controller: Claude cannot hold one. Stick speed and dead zone are Matt's to judge.)
// dead: how far a stick moves before it counts. trigger: how far a trigger is pulled before it counts (they were 0.18
// and 0.4: Matt, Dec 17, "less reactive on the controller"). full: the stick is at full speed this far out, not only
// at its very edge. curve: 1 is straight; higher makes small looks finer.
export const PAD = { dead: 0.1, trigger: 0.12, full: 0.82, curve: 1.35 };
const B = { A: 0, B: 1, X: 2, Y: 3, LB: 4, RB: 5, LT: 6, RT: 7, BACK: 8, START: 9, LS: 10, RS: 11, UP: 12, DOWN: 13, LEFT: 14, RIGHT: 15 };
const was = {};
const axis = (v) => { const a = Math.abs(v); return a < PAD.dead ? 0 : Math.sign(v) * Math.min(1, (a - PAD.dead) / (PAD.full - PAD.dead)); };

/**
 * Read the controller for this frame. Fills `stick` (the player's: x, z, lookX, lookY, run, jump) and calls
 * on.down(name) / on.up(name) once as each button goes down or comes up (names: the keys of the list above).
 * Returns true when a controller is connected.
 */
export function pollPad(stick, on) {
  const pads = navigator.getGamepads?.() || []; let p = null;
  for (const g of pads) if (g && g.connected && g.mapping === 'standard') { p = g; break; }
  if (!p) { if (was.any) { stick.x = stick.z = stick.lookX = stick.lookY = 0; stick.run = stick.jump = false; was.any = false; } return false; }
  was.any = true;
  stick.x = axis(p.axes[0] || 0); stick.z = axis(p.axes[1] || 0);
  const lx = axis(p.axes[2] || 0), ly = axis(p.axes[3] || 0);
  stick.lookX = Math.sign(lx) * Math.abs(lx) ** PAD.curve; stick.lookY = Math.sign(ly) * Math.abs(ly) ** PAD.curve;   // finer near the middle, quick at the edge
  const held = (i) => { const b = p.buttons[i]; return !!b && (b.pressed || b.value > PAD.trigger); };
  if (held(B.LS)) was.run = true; if (!stick.x && !stick.z) was.run = false;   // click the stick to run until you stop
  stick.run = !!was.run; stick.jump = held(B.A);
  for (const [name, i] of Object.entries(B)) {
    const h = held(i);
    if (h && !was[name]) on.down?.(name); else if (!h && was[name]) on.up?.(name);
    was[name] = h;
  }
  return true;
}

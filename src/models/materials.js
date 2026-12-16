// Materials shared by every building built in code. One material per surface across the whole town, so the town
// can merge all walls of one kind into a single draw. Textures are Matt's Gemini pictures (docs/ASSETS.md).
import * as THREE from 'three';
import { texture, painted, shared, lambert } from './kit.js';

const tex = (key, file, tint) => shared(key, () => {
  const m = lambert({ map: texture(file) });
  if (tint) m.color.setRGB(...tint);
  return m;
});
const flat = (key, color) => shared(key, () => lambert({ color }));

export const M = {
  siding: () => tex('siding', 'siding_cream.jpg'),
  sage: () => tex('sage', 'trim_sage.jpg', [1.3, 1.3, 1.3]),
  sageDark: () => tex('sageDark', 'trim_sage.jpg', [0.95, 0.95, 0.95]),
  shingles: () => tex('shingles', 'shingles.jpg'),
  tin: () => tex('tin', 'tin_rusted.jpg'),
  brick: () => tex('brick', 'brick_red.jpg'),
  plaster: () => tex('plaster', 'plaster_green.jpg', [1.12, 1.16, 1.1]),
  boards: () => tex('boards', 'boards_grey.jpg'),
  concrete: () => tex('concrete', 'concrete_panels.jpg'),
  steel: () => tex('steel', 'steel_green_rust.jpg'),
  quay: () => tex('quay', 'quay_stone.jpg'),
  window4: () => tex('window4', 'window_4pane.jpg'),
  bark: () => tex('bark', 'bark_moss.jpg'),
  leaves: () => tex('leaves', 'leaves_dusty.jpg'),
  rock: () => tex('rock', 'rock_lichen.jpg'),
  // Ground
  grassDry: () => tex('grassDry', 'grass_dry.jpg'),
  grassWet: () => tex('grassWet', 'grass_wet.jpg'),
  cobbles: () => tex('cobbles', 'cobbles.jpg'),
  dirt: () => tex('dirt', 'dirt_road.jpg'),
  paving: () => tex('paving', 'paving_check.jpg'),
  beach: () => tex('beach', 'beach_shingle.jpg'),
  planks: () => tex('planks', 'dock_planks.jpg'),
  water: () => shared('water', () => lambert({ color: 0x4d6668 })),
  // Plain colours for small parts, picked from the reference pictures.
  drift: () => flat('drift', 0xa58f70),
  glass: () => flat('glass', 0x3b4852),
  cream: () => flat('cream', 0xd9cfb4),
  stone: () => flat('stone', 0xb9b3a3),
  rust: () => flat('rust', 0x7a4a30),
  iron: () => flat('iron', 0x4a4038),
  greenPaint: () => flat('greenPaint', 0x8fae98),
  slab: () => flat('slab', 0x9c998f),
  bleached: () => flat('bleached', 0xcbbf9f),
  // Tall sash window, six panes over six, green frame, a couple of cracked panes; painted in code.
  sash: () => shared('sash', () => lambert({ map: painted('sash', 256, (c, s) => {
    c.fillStyle = '#7f9e86'; c.fillRect(0, 0, s, s);
    const cols = 3, rows = 4, fw = s * 0.07, gx = (s - fw * (cols + 1)) / cols, gy = (s - fw * (rows + 1) - fw) / rows;
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) {
      const x = fw + k * (gx + fw), y = fw + r * (gy + fw) + (r >= 2 ? fw : 0);
      const gr = c.createLinearGradient(x, y, x + gx, y + gy); gr.addColorStop(0, '#55646b'); gr.addColorStop(1, '#2e373d');
      c.fillStyle = gr; c.fillRect(x, y, gx, gy);
      if ((r * 3 + k) % 5 === 2) { c.strokeStyle = '#9fb0b6'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + gx * 0.2, y); c.lineTo(x + gx * 0.6, y + gy * 0.5); c.lineTo(x + gx * 0.3, y + gy); c.stroke(); }
    }
    c.fillStyle = '#6d8a75'; c.fillRect(0, s / 2 - fw, s, fw * 2);                      // meeting rail between the sashes
  }) })),
  // Shop window glass with dim boxes and shelves behind it, painted in code.
  shopGlass: () => shared('shopGlass', () => lambert({ map: painted('shopGlass', 256, (c, s) => {
    const g = c.createLinearGradient(0, 0, 0, s); g.addColorStop(0, '#46535c'); g.addColorStop(1, '#2f383f');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    c.fillStyle = '#5b5246'; c.fillRect(0, s * 0.72, s, s * 0.05);                       // shelf
    for (const [x, y, bw, bh, col] of [[0.12, 0.52, 0.2, 0.2, '#8a7656'], [0.36, 0.58, 0.16, 0.14, '#9a8460'], [0.62, 0.48, 0.24, 0.24, '#7d6b50'], [0.2, 0.36, 0.14, 0.16, '#6f6048']]) {
      c.fillStyle = col; c.fillRect(x * s, y * s, bw * s, bh * s);
    }
    c.globalAlpha = 0.25; c.fillStyle = '#c9d6dc';
    c.beginPath(); c.moveTo(s * 0.55, 0); c.lineTo(s * 0.7, 0); c.lineTo(s * 0.25, s); c.lineTo(s * 0.1, s); c.fill();   // reflection
  }) })),
  // Faded green-and-white awning stripes, painted in code.
  awning: () => shared('awning', () => lambert({ map: painted('awning', 256, (c, s) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#b9cdb8' : '#8fae98'; c.fillRect(i * s / 8, 0, s / 8, s); }
    c.globalAlpha = 0.18; c.fillStyle = '#7a5a3a';
    let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);   // fixed stains, same every load
    for (let i = 0; i < 40; i++) c.fillRect(rnd() * s, rnd() * s, 2 + rnd() * 10, 2 + rnd() * 30);
  }) })),
};

export { THREE };

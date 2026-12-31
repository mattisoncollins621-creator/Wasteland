// Materials shared by every building built in code. One material per surface across the whole town, so the town
// can merge all walls of one kind into a single draw. Textures are Matt's Gemini pictures (docs/ASSETS.md).
import * as THREE from 'three';
import { texture, painted, shared, lambert, phong, reflection, paneMask } from './kit.js';

const tex = (key, file, tint, grain) => shared(key, () => {
  const m = lambert({ map: texture(file) });
  if (tint) m.color.setRGB(...tint);
  if (grain) m.userData.grain = grain;      // [metres across, metres along the grain] per repeat: box() tiles by size
  return m;
});
// Wood, paint and concrete for trim, frames, beams, posts and rails: textured, tinted to the plain colours they
// replace (worked out from each picture's average colour), so nothing in a building is a flat untextured surface.
const TRIM = [0.26, 1.2], PAINTED = [1.6, 1.6, true], CONCRETE = [1.6, 1.6], METAL = [0.8, 0.8], CLOTH = [0.5, 0.5], STONE = [1.6, 1.6];
const flat = (key, color) => shared(key, () => lambert({ color }));
// Shiny (D-058): glass catches each lamp and a faint reflection; metal a broad, dull sheen.
const GLASS = { specular: 0xf4efe4, shininess: 90, combine: THREE.MixOperation, reflectivity: 0.22 };
const glassy = (key, opts) => shared(key, () => phong({ ...GLASS, envMap: reflection(), ...opts }));
const shinyTex = (key, file, tint, grain, opts) => shared(key, () => {
  const m = phong({ map: texture(file), ...opts });
  if (tint) m.color.setRGB(...tint);
  if (grain) m.userData.grain = grain;
  return m;
});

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
  window4: () => shared('window4', () => phong({ map: texture('window_4pane.jpg'), ...GLASS, envMap: reflection(), reflectivity: 0.3, specularMap: paneMask('window_4pane.jpg') })),   // only the panes shine (paneMask)
  bark: () => tex('bark', 'bark_moss.jpg'),
  leaves: () => tex('leaves', 'leaves_dusty.jpg'),
  leavesCore: () => tex('leavesCore', 'leaves_dusty.jpg', [0.62, 0.66, 0.55]),     // the shaded inside of a bush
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
  // Furniture
  woodTop: () => tex('woodTop', 'dock_planks.jpg', [1.0, 0.84, 0.64]),        // worn brown boards
  barrelWood: () => tex('barrelWood', 'boards_grey.jpg', [0.95, 0.78, 0.6]),
  floorBoards: () => tex('floorBoards', 'dock_planks.jpg', [0.92, 0.82, 0.7]),
  // Inside walls and floors (Matt's Gemini pictures, Dec 15): for rooms people live and work in.
  plasterCream: () => tex('plasterCream', 'plaster_cream.jpg', null, [1.8, 1.8]),             // cracked cream plaster, brick showing
  wallpaper: () => tex('wallpaper', 'wallpaper_company.jpg', null, [2.4, 2.4]),                 // the company's sun-and-sheaf paper
  floorPainted: () => tex('floorPainted', 'floorboards_painted.jpg', null, [1.4, 1.4]),          // sage paint worn off the boards
  hexTile: () => tex('hexTile', 'floor_tiles_hex.jpg', null, [1.0, 1.0]),                       // small hexagon tiles: clinic, washrooms
  tileConcrete: () => tex('tileConcrete', 'floor_tiles_concrete.jpg', null, [1.6, 1.6]),         // cracked concrete tiles: council hall
  // Plain colours for small parts, picked from the reference pictures.
  soot: () => tex('soot', 'rock_lichen.jpg', [0.16, 0.14, 0.13], STONE),          // the blackened back of a firebox
  linen: () => tex('linen', 'cloth.jpg', [1.17, 1.13, 1.02], CLOTH),              // woven cloth cut from Matt's banner picture
  blanket: () => tex('blanket', 'cloth.jpg', [0.6, 0.6, 0.38], CLOTH),
  glassGreen: () => glassy('glassGreen', { color: 0x6f9a83 }),
  glassBrown: () => glassy('glassBrown', { color: 0x6a4428 }),
  pewter: () => shared('pewter', () => phong({ color: 0x9c9b93, specular: 0x6a6862, shininess: 30 })),   // mugs, basins, candle holders (small; rusted sheet tin is M.tin)
  tinShine: () => shinyTex('tinShine', 'tin_rusted.jpg', null, [0.8, 0.8], { specular: 0x4a4640, shininess: 22 }),   // the tub, bucket, basin, kettle and pots (roofs keep M.tin)
  bowlWood: () => flat('bowlWood', 0x8d6a44),
  leather: () => tex('leather', 'cloth.jpg', [0.46, 0.27, 0.17], CLOTH),          // the roll the lockpicks come in (D-158)
  brass: () => shared('brass', () => phong({ color: 0xa88743, specular: 0x6a5a30, shininess: 28 })), keyhole: () => flat('keyhole', 0x0d0b0a),      // the leaf over a padlock's keyhole, and the dark in any keyhole
  enamel: () => flat('enamel', 0xd8d3c1),
  clay: () => flat('clay', 0xa65f3c),
  // Pottery (D-091: mugs and plates are pottery so that they break; they were tin and enamelled metal)
  stoneware: () => shared('stoneware', () => phong({ color: 0x8b7a62, specular: 0x4a4238, shininess: 26 })),   // salt-glazed mugs
  earthenware: () => shared('earthenware', () => phong({ color: 0xd6cbb0, specular: 0x5a554a, shininess: 34 })),   // cream-glazed plates
  ember: () => shared('ember', () => new THREE.MeshBasicMaterial({ color: 0xd8662a })),
  lampGlass: () => shared('lampGlass', () => new THREE.MeshBasicMaterial({ color: 0xeedcae })),
  // Electric bulbs on the tidal plant's power (D-058): their glass and glow follow the power level (src/power.js).
  bulbGlass: () => shared('bulbGlass', () => new THREE.MeshBasicMaterial({ color: 0xfff1d2 })),
  bulbHalo: () => shared('bulbHalo', () => new THREE.SpriteMaterial({
    map: painted('bulbHalo', 128, (c, s) => {
      const g = c.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.12, 'rgba(255,240,210,0.85)'); g.addColorStop(0.4, 'rgba(255,214,150,0.22)'); g.addColorStop(1, 'rgba(255,200,130,0)');
      c.fillStyle = g; c.fillRect(0, 0, s, s);
    }),
    color: 0xffd9a0, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending,
  })),
  drift: () => tex('drift', 'trim_wood.jpg', [1.02, 0.91, 0.76], TRIM),
  driftDark: () => tex('driftDark', 'trim_wood.jpg', [0.68, 0.65, 0.55], TRIM),      // undersides and shadowed boards
  // Dark, dirty glass for door panes and cabin windows: painted in code, with streaks and a faint reflection.
  glass: () => shared('glass', () => phong({ ...GLASS, envMap: reflection(), map: painted('glass', 256, (c, s) => {
    const g = c.createLinearGradient(0, 0, s, s); g.addColorStop(0, '#4b5a63'); g.addColorStop(0.5, '#333e46'); g.addColorStop(1, '#3b4852');
    c.fillStyle = g; c.fillRect(0, 0, s, s);
    c.globalAlpha = 0.16; c.fillStyle = '#aab4b6'; c.beginPath(); c.moveTo(s * 0.1, 0); c.lineTo(s * 0.38, 0); c.lineTo(s * 0.05, s); c.lineTo(0, s); c.lineTo(0, s * 0.3); c.fill();
    c.globalAlpha = 0.22; c.fillStyle = '#6b6252';
    for (let i = 0; i < 9; i++) c.fillRect(((i * 53) % 120) / 128 * s, 0, s * 0.03, s * (0.3 + ((i * 37) % 60) / 100));   // dirt runs
    c.globalAlpha = 0.3; c.fillRect(0, s * 0.9, s, s * 0.1); c.globalAlpha = 1;
  }) })),
  cream: () => tex('cream', 'trim_wood.jpg', [1.34, 1.32, 1.22], TRIM),
  stone: () => tex('stone', 'concrete_panels.jpg', [1.29, 1.29, 1.29], CONCRETE),
  rust: () => tex('rust', 'tin_rusted.jpg', [0.88, 0.67, 0.58], METAL),
  iron: () => tex('iron', 'steel_green_rust.jpg', [0.64, 0.54, 0.6], METAL),
  stoveIron: () => shinyTex('stoveIron', 'steel_green_rust.jpg', [0.36, 0.33, 0.32], METAL, { specular: 0x2c2a28, shininess: 16 }),   // blackened cast iron (stoves), a dull sheen
  paneGlass: () => flat('paneGlass', 0xcfd2c4),     // lantern panes by day (the dusk test lights them)
  paneCold: () => flat('paneCold', 0x6f756c),       // and of a lamp that is out (D-151)
  greenPaint: () => tex('greenPaint', 'trim_sage.jpg', [1.07, 1.2, 1.25], PAINTED),
  greenPaintDark: () => tex('greenPaintDark', 'trim_sage.jpg', [0.78, 0.9, 0.92], PAINTED),   // battens, shadowed parts
  slab: () => tex('slab', 'concrete_panels.jpg', [1.09, 1.1, 1.13], CONCRETE),
  bleached: () => tex('bleached', 'trim_wood.jpg', [1.25, 1.21, 1.08], TRIM),
  // Tall sash window, six panes over six, green frame, a couple of cracked panes; painted in code.
  sash: () => shared('sash', () => lambert({ map: painted('sash', 512, (c, s) => {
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
  // A cluster of leaves on a clear background, painted in code, for leaf cards on bushes and trees (cut out with
  // alphaTest, so no sorting). Dusty olive, sage and dry brown, like Matt's leaves texture.
  leafCards: () => shared('leafCards', () => {
    const map = painted('leafCards', 256, (c, s) => {
      c.clearRect(0, 0, s, s);
      let r = 11; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
      const cols = ['#6f7444', '#7f7b49', '#8b6c40', '#5f6a45', '#9b8b56', '#737a52', '#a07a46'];
      for (let i = 0; i < 360; i++) {
        const a = rnd() * Math.PI * 2, d = Math.pow(rnd(), 0.65) * s * 0.42, x = s / 2 + Math.cos(a) * d, y = s / 2 + Math.sin(a) * d * 0.9;
        const len = 18 + rnd() * 22, wid = len * (0.32 + rnd() * 0.12), rot = rnd() * Math.PI * 2;
        c.save(); c.translate(x, y); c.rotate(rot);
        const col = cols[Math.floor(rnd() * cols.length)], shade = 0.72 + (d / (s * 0.4)) * 0.0 + rnd() * 0.28;
        c.fillStyle = col; c.globalAlpha = 1;
        c.beginPath(); c.moveTo(-len / 2, 0); c.quadraticCurveTo(0, -wid, len / 2, 0); c.quadraticCurveTo(0, wid, -len / 2, 0); c.fill();
        c.fillStyle = `rgba(0,0,0,${(1 - shade).toFixed(2)})`;                                 // darker lower half
        c.beginPath(); c.moveTo(-len / 2, 0); c.quadraticCurveTo(0, wid, len / 2, 0); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(40,35,20,0.45)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-len / 2, 0); c.lineTo(len / 2, 0); c.stroke();   // midrib
        c.restore();
      }
    });
    map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    return lambert({ map, alphaTest: 0.5 });
  }),
  // Shop window glass with dim boxes and shelves behind it, painted in code.
  shopGlass: () => shared('shopGlass', () => phong({ ...GLASS, envMap: reflection(), reflectivity: 0.18, map: painted('shopGlass', 512, (c, s) => {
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
  awning: () => shared('awning', () => lambert({ map: painted('awning', 512, (c, s) => {
    for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#b9cdb8' : '#8fae98'; c.fillRect(i * s / 8, 0, s / 8, s); }
    c.globalAlpha = 0.18; c.fillStyle = '#7a5a3a';
    let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);   // fixed stains, same every load
    for (let i = 0; i < 40; i++) c.fillRect(rnd() * s, rnd() * s, (2 + rnd() * 10) * s / 256, (2 + rnd() * 30) * s / 256);
  }) })),
};

export { THREE };

// The handbook's Map page: the company's visitor map of Goodhaven (phase 1 step 8, build 2, D-097).
//
// A cheerful tourist map, drawn in code from the town's real layout (src/areas/town.js TOWN_MAP), so it is the town
// as built: the square and Betty, the street, the buildings where they stand, the docks, the pier, the beach and
// the plant. Each place is printed with the name the company gave it; what people call it now is written under that
// in the player's own hand once the player knows it (src/places.js). A red star is "You are here", with a tick for
// the way you face; a red pennant marks where an open assignment points.
//
// The sea is at the bottom of the page, as the town is walked: in at the visitor center, down the street to the
// water. North is where the compass on the play screen says (src/hud.js COMPASS): to the left of the page.
// The map has its own canvas, drawn at the screen's full sharpness whatever the 3D view's resolution is.

const C0 = { paper: '#efe6cc', land: '#dfe2bd', landEdge: '#b9bf93', sea: '#9fc7bf', seaDeep: '#8ab8b0', wave: '#e8f2ec', sand: '#ead9a6', sandDot: '#c9b782',
  paving: '#eee4c6', cobble: '#d8cdae', dirt: '#d3c39a', ink: '#2b2a24', green: '#3f6b47', red: '#a8402f', brass: '#b08d4a', roof: '#a8402f', roof2: '#3f6b47',
  home: '#c9b891', wood: '#9a7a52', concrete: '#c9c8bd', hand: '#27365c' };
// Printed on the handbook's old paper (D-107, tone C): every colour of the map aged as the paper is.
const AGE = [0.86, 0.86 * (1 - 0.13 * 0.5), 0.86 * (1 - 0.13 * 1.3)];
const C = Object.fromEntries(Object.entries(C0).map(([k, h]) => [k, '#' + [1, 3, 5].map((i, j) => Math.min(255, Math.round(parseInt(h.slice(i, i + 2), 16) * AGE[j])).toString(16).padStart(2, '0')).join('')]));
const PRINT = "Rockwell, 'Rockwell Nova', 'Roboto Slab', Georgia, serif";
const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Neue', 'Comic Sans MS', cursive";

/** Where each place's name is printed: metres from its mark [dx, dz], which way the words run from there, and
 *  whether a thin line joins them to the mark. */
const LABELS = {
  square: { d: [0, 0.8], align: 'center' },
  betty: { d: [0, 4.6], align: 'center' },
  visitor: { d: [7.5, -1], align: 'left' },
  pub: { d: [-6.5, -1.5], align: 'right' },
  store: { d: [6, 1], align: 'left' },
  stalls: { d: [10, -6], align: 'left', line: true },
  house: { d: [-5, -0.5], align: 'right' },
  docks: { d: [5.5, -2.6], align: 'left' },
  pier: { d: [0, 13], align: 'center' },
  beach: { d: [-1, 3], align: 'center' },
  plant: { d: [1, 13.5], align: 'center' },
  walk: { d: [2, -3], align: 'center' },
  camp: { d: [0, 6], align: 'center' },
};

/** A small five-pointed star. */
function star(g, x, y, r, fill) {
  g.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  g.closePath(); g.fillStyle = fill; g.fill();
}

/**
 * Draw the map. canvas: where; map: the town's layout; places: [{ id, company, local, at, known, found }];
 * here: the player's place on it [x, z] or null; facing: the way they look [x, z] or null; marks: [{ at: [x, z] }]
 * for open assignments; words: { legend, here }; px: the side of the drawing in CSS pixels.
 * Returns what was drawn, for tests: { names: { id: { company, local (or '') } }, here: [px, py] | null, marks, scale }.
 */
export function drawVisitorMap(canvas, { map, places, here = null, facing = null, marks = [], words, px = 520 }) {
  const [x0, z0, x1, z1] = map.bounds, W = x1 - x0, H = z1 - z0;
  const dpr = Math.min(3, globalThis.devicePixelRatio || 1), k = px / W, hpx = Math.round(H * k);
  canvas.width = Math.round(px * dpr); canvas.height = Math.round(hpx * dpr);
  canvas.style.width = px + 'px'; canvas.style.height = hpx + 'px';
  const g = canvas.getContext('2d');
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const X = (x) => (x - x0) * k, Y = (z) => (z - z0) * k, f = px / 520;     // (f: everything keeps its size against the map)
  const rect = (r, fill, stroke = null) => { g.fillStyle = fill; g.fillRect(X(r[0]), Y(r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k); if (stroke) { g.strokeStyle = stroke; g.lineWidth = f; g.strokeRect(X(r[0]), Y(r[1]), (r[2] - r[0]) * k, (r[3] - r[1]) * k); } };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // The sea, with little waves; the land down to the quay; the beach; the plant's apron.
  rect(map.bounds, C.sea);
  g.strokeStyle = C.wave; g.lineWidth = 1.2 * f; g.lineCap = 'round';
  for (let i = 0; i < 70; i++) {
    const wx = x0 + rnd() * W, wz = map.shore + 1.5 + rnd() * (z1 - map.shore - 2), s = (2 + rnd() * 1.6) * f;
    g.beginPath(); g.moveTo(X(wx) - s, Y(wz)); g.quadraticCurveTo(X(wx) - s / 2, Y(wz) - s * 0.7, X(wx), Y(wz)); g.quadraticCurveTo(X(wx) + s / 2, Y(wz) - s * 0.7, X(wx) + s, Y(wz)); g.stroke();
  }
  rect([x0, z0, x1, map.shore], C.land);
  rect(map.beach, C.sand);
  g.fillStyle = C.sandDot; for (let i = 0; i < 90; i++) { const bx = map.beach[0] + rnd() * (map.beach[2] - map.beach[0]), bz = map.beach[1] + rnd() * (map.beach[3] - map.beach[1]); g.fillRect(X(bx), Y(bz), 1.2 * f, 1.2 * f); }
  rect(map.apron, C.concrete, '#9a998e');
  // The shore line: quay stone along the town, a soft edge along the beach.
  g.strokeStyle = '#7d7767'; g.lineWidth = 2 * f; g.beginPath(); g.moveTo(X(map.beach[2]), Y(map.shore)); g.lineTo(X(map.apron[0]), Y(map.shore)); g.stroke();
  // Grass tufts, so the open ground is not bare paper (decoration only: they stand for no real thing).
  g.strokeStyle = C.landEdge; g.lineWidth = f;
  for (let i = 0; i < 110; i++) {
    const tx = x0 + 2 + rnd() * (W - 4), tz = z0 + 2 + rnd() * (map.shore - z0 - 5);
    g.beginPath(); g.moveTo(X(tx) - 2 * f, Y(tz)); g.lineTo(X(tx) - 1 * f, Y(tz) - 2.5 * f); g.moveTo(X(tx), Y(tz)); g.lineTo(X(tx), Y(tz) - 3.2 * f); g.moveTo(X(tx) + 2 * f, Y(tz)); g.lineTo(X(tx) + 1 * f, Y(tz) - 2.5 * f); g.stroke();
  }
  // The lane to the beach, the quayside, the street, the square.
  rect(map.lane, C.dirt); rect(map.quayside, C.cobble);
  rect(map.street, C.cobble, '#b5aa8a');
  for (const s of map.square) rect(s, C.paving); g.strokeStyle = '#b5aa8a'; g.lineWidth = f; { const s = map.square[0]; g.strokeRect(X(s[0]), Y(s[1]), (s[2] - s[0]) * k, (s[3] - s[1]) * k); }
  rect([map.street[0] + 0.15, map.square[0][3] - 0.5, map.street[2] - 0.15, map.square[0][3] + 0.5], C.cobble);       // (the street runs out of the square)
  // The pier and the boats.
  rect(map.pier, C.wood, '#6d5536');
  g.strokeStyle = '#6d5536'; g.lineWidth = 0.6 * f; for (let z = map.pier[1] + 1.2; z < map.pier[3]; z += 1.2) { g.beginPath(); g.moveTo(X(map.pier[0]), Y(z)); g.lineTo(X(map.pier[2]), Y(z)); g.stroke(); }
  for (const [bx, bz, rot, len] of map.boats) {
    g.save(); g.translate(X(bx), Y(bz)); g.rotate(-rot); const L = len * k / 2, B = Math.max(2.2 * f, len * k * 0.19);
    g.beginPath(); g.moveTo(0, -L); g.quadraticCurveTo(B, -L * 0.3, B * 0.8, L); g.lineTo(-B * 0.8, L); g.quadraticCurveTo(-B, -L * 0.3, 0, -L); g.closePath();
    g.fillStyle = '#f3ead2'; g.fill(); g.strokeStyle = C.red; g.lineWidth = f; g.stroke(); g.restore();
  }
  // Fences towards the harbor.
  g.strokeStyle = C.wood; g.lineWidth = 1.4 * f; g.setLineDash([3 * f, 2 * f]);
  for (const [fx, fz, len, , rot] of map.fences) { g.beginPath(); g.moveTo(X(fx - Math.cos(rot) * len / 2), Y(fz + Math.sin(rot) * len / 2)); g.lineTo(X(fx + Math.cos(rot) * len / 2), Y(fz - Math.sin(rot) * len / 2)); g.stroke(); }
  g.setLineDash([]);
  // Buildings: a roof with a ridge. The places with names in company red; the other company houses plain.
  for (const b of map.buildings) {
    const bx = X(b.x - b.w / 2), by = Y(b.z - b.d / 2), bw = b.w * k, bd = b.d * k;
    g.fillStyle = 'rgba(60, 50, 30, .25)'; g.fillRect(bx + 1.5 * f, by + 1.5 * f, bw, bd);
    g.fillStyle = !b.place ? C.home : b.place === 'plant' || b.place === 'visitor' ? C.roof2 : C.roof; g.fillRect(bx, by, bw, bd);
    g.strokeStyle = C.ink; g.lineWidth = f; g.strokeRect(bx, by, bw, bd);
    g.strokeStyle = 'rgba(255, 250, 235, .7)'; g.lineWidth = f; g.beginPath();
    if (b.w >= b.d) { g.moveTo(bx + bd * 0.25, by + bd / 2); g.lineTo(bx + bw - bd * 0.25, by + bd / 2); } else { g.moveTo(bx + bw / 2, by + bw * 0.25); g.lineTo(bx + bw / 2, by + bd - bw * 0.25); }
    g.stroke();
  }
  // Market stalls: little striped awnings. Benches round Betty. Betty herself: a brass sun.
  for (const [sx, sz] of map.stalls) { const w = 2.4 * k, d = 1.4 * k; for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#f6efdc' : C.red; g.fillRect(X(sx) - w / 2 + i * w / 4, Y(sz) - d / 2, w / 4, d); } g.strokeStyle = C.ink; g.lineWidth = 0.6 * f; g.strokeRect(X(sx) - w / 2, Y(sz) - d / 2, w, d); }
  g.fillStyle = C.wood; for (const [bx, bz] of map.benches) { g.beginPath(); g.arc(X(bx), Y(bz), 1.3 * f, 0, 7); g.fill(); }
  { const bx = X(map.betty[0]), by = Y(map.betty[1]);
    g.strokeStyle = C.brass; g.lineWidth = 1.2 * f; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6; g.beginPath(); g.moveTo(bx + Math.cos(a) * 5 * f, by + Math.sin(a) * 5 * f); g.lineTo(bx + Math.cos(a) * 8.5 * f, by + Math.sin(a) * 8.5 * f); g.stroke(); }
    g.beginPath(); g.arc(bx, by, 4.2 * f, 0, 7); g.fillStyle = C.brass; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 0.8 * f; g.stroke(); }

  // The two places with nothing built at them: trees along the nature walk, a picnic table at the picnic grounds.
  for (const p of places) {
    const ax = X(p.at[0]), ay = Y(p.at[1]);
    if (p.id === 'walk') for (const [dx, dz, r] of [[-5, 1, 3.4], [-1, -2.5, 4], [4, 1.5, 3.2], [-9, -3, 3]]) { g.beginPath(); g.arc(ax + dx * k, ay + dz * k, r * f, 0, 7); g.fillStyle = '#8fae7c'; g.fill(); g.strokeStyle = C.green; g.lineWidth = 0.7 * f; g.stroke(); }
    if (p.id === 'camp') { g.fillStyle = C.wood; g.fillRect(ax - 5 * f, ay - 9 * f, 10 * f, 4 * f); g.fillRect(ax - 6.5 * f, ay - 12 * f, 13 * f, 1.6 * f); g.fillRect(ax - 6.5 * f, ay - 3.6 * f, 13 * f, 1.6 * f); g.strokeStyle = C.ink; g.lineWidth = 0.6 * f; g.strokeRect(ax - 5 * f, ay - 9 * f, 10 * f, 4 * f); }
  }
  // The names: the company's in print; under it, in your own hand, what people call the place (once you know).
  const drawn = {};
  const size = 10.2 * f, hand = 11.4 * f;
  for (const p of places) {
    const L = LABELS[p.id] || { d: [0, 3], align: 'center' };
    const ax = X(p.at[0]), ay = Y(p.at[1]), lx = X(p.at[0] + L.d[0]), ly = Y(p.at[1] + L.d[1]);
    if (L.line) { g.strokeStyle = C.ink; g.lineWidth = 0.7 * f; g.beginPath(); g.moveTo(ax, ay); g.lineTo(lx + (L.align === 'right' ? 2 * f : L.align === 'left' ? -2 * f : 0), ly - size * 0.3); g.stroke(); }
    g.textAlign = L.align; g.textBaseline = 'alphabetic';
    g.font = `700 ${size}px ${PRINT}`; g.lineJoin = 'round';
    g.strokeStyle = 'rgba(239, 230, 204, .9)'; g.lineWidth = 3 * f; g.strokeText(p.company, lx, ly);        // (paper behind the letters, so they read over anything)
    g.fillStyle = C.green; g.fillText(p.company, lx, ly);
    if (p.known) {
      g.save(); g.translate(lx, ly + hand * 1.02); g.rotate(-0.035);
      g.font = `italic ${hand}px ${HAND}`; g.strokeStyle = 'rgba(239, 230, 204, .85)'; g.lineWidth = 2.6 * f; g.strokeText(p.local, 0, 0);
      g.fillStyle = C.hand; g.fillText(p.local, 0, 0); g.restore();
    }
    drawn[p.id] = { company: p.company, local: p.known ? p.local : '' };
  }

  // Open assignments: a red pennant on a pin.
  for (const m of marks) {
    const mx = X(m.at[0]), my = Y(m.at[1]);
    g.strokeStyle = C.ink; g.lineWidth = f; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx, my - 11 * f); g.stroke();
    g.beginPath(); g.moveTo(mx, my - 11 * f); g.lineTo(mx + 7.5 * f, my - 8.5 * f); g.lineTo(mx, my - 6 * f); g.closePath(); g.fillStyle = C.red; g.fill(); g.strokeStyle = C.ink; g.lineWidth = 0.6 * f; g.stroke();
  }
  // You are here: a red star, and a tick for the way you face.
  let at = null;
  if (here) {
    const hx = X(here[0]), hy = Y(here[1]); at = [hx, hy];
    if (facing) { const n = Math.hypot(facing[0], facing[1]) || 1; g.strokeStyle = C.red; g.lineWidth = 1.6 * f; g.beginPath(); g.moveTo(hx + facing[0] / n * 7 * f, hy + facing[1] / n * 7 * f); g.lineTo(hx + facing[0] / n * 12 * f, hy + facing[1] / n * 12 * f); g.stroke(); }
    g.beginPath(); g.arc(hx, hy, 7.2 * f, 0, 7); g.fillStyle = 'rgba(239, 230, 204, .9)'; g.fill();
    star(g, hx, hy, 6.4 * f, C.red);
  }

  // The legend, bottom left: the company's line, the star, the pennant. The rose, top right: north is to the left.
  { const lw = 205 * f, lh = 44 * f, lx = 8 * f, ly = hpx - lh - 8 * f;
    g.fillStyle = C.paper; g.fillRect(lx, ly, lw, lh); g.strokeStyle = C.green; g.lineWidth = 1.2 * f; g.strokeRect(lx, ly, lw, lh); g.strokeStyle = C.brass; g.lineWidth = 0.6 * f; g.strokeRect(lx + 2.5 * f, ly + 2.5 * f, lw - 5 * f, lh - 5 * f);
    g.textAlign = 'left'; g.fillStyle = C.green; g.font = `italic 700 ${10 * f}px ${PRINT}`; g.fillText(words.legend, lx + 9 * f, ly + 16 * f);
    star(g, lx + 14 * f, ly + 30.5 * f, 5 * f, C.red); g.fillStyle = C.ink; g.font = `${9.4 * f}px ${PRINT}`; g.fillText(words.here, lx + 23 * f, ly + 34 * f); }
  { const rx = px - 30 * f, ry = 30 * f, r = 15 * f;
    g.beginPath(); g.arc(rx, ry, r + 5 * f, 0, 7); g.fillStyle = C.paper; g.fill(); g.strokeStyle = C.brass; g.lineWidth = f; g.stroke();
    g.fillStyle = C.red; g.beginPath(); g.moveTo(rx - r, ry); g.lineTo(rx, ry - 3.5 * f); g.lineTo(rx, ry + 3.5 * f); g.closePath(); g.fill();                    // north: left
    g.fillStyle = C.ink; g.beginPath(); g.moveTo(rx + r, ry); g.lineTo(rx, ry - 3.5 * f); g.lineTo(rx, ry + 3.5 * f); g.closePath(); g.fill();
    g.fillStyle = '#8d8877'; g.beginPath(); g.moveTo(rx, ry - r * 0.7); g.lineTo(rx - 3 * f, ry); g.lineTo(rx + 3 * f, ry); g.closePath(); g.fill(); g.beginPath(); g.moveTo(rx, ry + r * 0.7); g.lineTo(rx - 3 * f, ry); g.lineTo(rx + 3 * f, ry); g.closePath(); g.fill();
    g.fillStyle = C.red; g.font = `700 ${9 * f}px ${PRINT}`; g.textAlign = 'center'; g.fillText('N', rx - r - 0.5 * f, ry - 5 * f); }
  // The page's edge.
  g.strokeStyle = C.green; g.lineWidth = 2 * f; g.strokeRect(f, f, px - 2 * f, hpx - 2 * f);
  return { names: drawn, here: at, marks: marks.length, scale: k, size: [px, hpx] };
}

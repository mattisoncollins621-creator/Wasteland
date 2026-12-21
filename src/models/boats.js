// Harbor boats built from Matt's Gemini pictures (art/buildings/rowboat.jpg, work_boat.jpg).
// Rowboat: a lofted plank hull in flaking sage and cream paint over bare wood, two thwarts and a stern seat, oars,
// a bucket, a coil of rope, rusty oarlocks and a tin patch. Work boat: a catamaran of two riveted, rusting green
// steel pontoons, a plank deck, a cream board cabin with sage trim, a timber A-frame with ropes, a winch, rails,
// old tyres for fenders, an outboard motor and a couple of crates.
// The bow points to +z. Origin at the waterline, in the middle of the boat.
import * as THREE from 'three';
import { box, painted, shared, lambert, texture, rod } from './kit.js';
import { M } from './materials.js';

/** Hull planks: bare grey-brown wood with sage paint over most of it, cream patches, dark seams between planks. */
const hullPaint = () => shared('hullPaint', () => lambert({ map: painted('hullPaint', 512, (c, s) => {
  let r = 31; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647);
  c.fillStyle = '#857660'; c.fillRect(0, 0, s, s);
  c.strokeStyle = 'rgba(60,50,40,0.25)'; c.lineWidth = 1;
  for (let i = 0; i < 60; i++) { const y = rnd() * s; c.beginPath(); c.moveTo(0, y); c.lineTo(s, y + (rnd() - 0.5) * 6); c.stroke(); }   // grain
  for (const [col, n, size] of [['#8fae98', 70, 46], ['#86a690', 40, 30], ['#d6ccb0', 18, 26]]) {
    c.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const x = rnd() * s, y = rnd() * s, w = size * (0.6 + rnd()), h = size * (0.25 + rnd() * 0.35);
      c.beginPath(); c.ellipse(x, y, w, h, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.ellipse((x + s / 2) % s, y, w * 0.8, h, 0, 0, Math.PI * 2); c.fill();
    }
  }
  c.fillStyle = '#857660';                                                   // flaked spots back to the wood
  for (let i = 0; i < 90; i++) { c.beginPath(); c.ellipse(rnd() * s, rnd() * s, 2 + rnd() * 6, 1 + rnd() * 3, 0, 0, Math.PI * 2); c.fill(); }
  c.fillStyle = 'rgba(45,38,30,0.85)';
  for (let k = 1; k <= 6; k++) c.fillRect(0, k * s / 6 - 2, s, 3);           // plank seams
}) }));
const rope = () => shared('rope', () => lambert({ color: 0xa48a5c }));
const rubber = () => shared('rubber', () => lambert({ color: 0x262422 }));
const motorGrey = () => shared('motorGrey', () => { const m = lambert({ map: texture('steel_green_rust.jpg') }); m.color.setRGB(1.05, 1.0, 1.1); m.userData.grain = [0.8, 0.8]; return m; });

/** Rowboat, 4.2 m long, 1.45 m across. */
/** floor: the floorboards' height over the keel. lift: how far above its middle the rowboat floats (its keel 7 cm in
 *  the water), so the floorboards stay clear of the swell and the boat's own bob. floorAt: their height above the
 *  water at the middle, for the box a swimmer stands on in it. rim: the top of its sides over the water amidships
 *  (0.35 over its middle, and the lift), where a swimmer's hands go to haul in over them (D-110). */
export const ROWBOAT = { floor: 0.24, lift: 0.13, floorAt: 0.186, rim: 0.5 };
export function makeRowboat() {
  const g = new THREE.Group(); g.name = 'rowboat';
  const L = 4.2, B = 1.45, N = 16, S = 6;
  const halfW = (u) => (B / 2) * (u < 0.55 ? 0.78 + 0.22 * Math.sin((u / 0.55) * Math.PI / 2) : Math.pow(Math.cos(((u - 0.55) / 0.45) * Math.PI / 2), 0.8));
  const top = (u) => 0.35 + 0.14 * u * u + 0.04 * (1 - u) ** 3;
  const bottom = (u) => -0.2 + 0.26 * u ** 4;
  // A surface over the hull's stations: shrink pulls it in (the inside), lift raises its floor.
  const surface = (mat, shrink, lift, inward) => {
    const pos = [], uv = [], idx = [];
    for (const side of [-1, 1]) {
      const base = pos.length / 3;
      for (let i = 0; i <= N; i++) {
        const u = i / N, z = -L / 2 + u * L, w = Math.max(0, halfW(u) - shrink), b = bottom(u) + lift, t0 = top(u);
        for (let j = 0; j <= S; j++) {
          const t = j / S, x = side * w * Math.sin((t * Math.PI) / 2), y = b + (t0 - b) * t * t;
          pos.push(x, y, z); uv.push(z / 2.2, (y + 0.25) / 0.65);
        }
      }
      for (let i = 0; i < N; i++) for (let j = 0; j < S; j++) {
        const a = base + i * (S + 1) + j, b = a + S + 1;
        const flip = (side > 0) !== inward;
        if (flip) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(idx); geo.computeVertexNormals();
    return g.add(new THREE.Mesh(geo, mat)), geo;
  };
  surface(hullPaint(), 0, 0, false);
  // (The floorboards sit 24 cm above the keel, D-108: at 7 cm the boat had to sit low to float, and the sea showed
  // inside it between the seats, so it looked swamped. Matt, Dec 19.)
  surface(M.woodTop(), 0.045, ROWBOAT.floor, true);
  // Gunwale: a sage rail along the top edge on both sides; the transom across the stern.
  for (const side of [-1, 1]) for (let i = 0; i < N; i++) {
    const u0 = i / N, u1 = (i + 1) / N, z0 = -L / 2 + u0 * L, z1 = -L / 2 + u1 * L;
    const x0 = side * (halfW(u0) - 0.02), x1 = side * (halfW(u1) - 0.02), y0 = top(u0), y1 = top(u1);
    const len = Math.hypot(x1 - x0, y1 - y0, z1 - z0);
    const rail = box(0.07, 0.05, len + 0.02, M.sage(), { tile: 1.6 });
    rail.position.set((x0 + x1) / 2, (y0 + y1) / 2 + 0.02, (z0 + z1) / 2);
    rail.lookAt(new THREE.Vector3(x1, y1 + 0.02, z1).add(g.position));
    g.add(rail);
  }
  const tw = halfW(0) * 2, tz = -L / 2;
  g.add(box(tw, top(0) - bottom(0) - 0.04, 0.05, hullPaint(), { pos: [0, (top(0) + bottom(0)) / 2 + 0.01, tz + 0.02] }));
  // Thwarts and the stern seat, at the inside width of the hull where they sit.
  for (const [u, d] of [[0.3, 0.26], [0.58, 0.26], [0.1, 0.42]]) {
    const z = -L / 2 + u * L, y = top(u) - 0.17, w = 2 * (halfW(u) - 0.07) * 0.93;
    g.add(box(w, 0.04, d, M.woodTop(), { tile: 1.2, pos: [0, y, z] }));
  }
  // Oars lying across the thwarts, a bucket, a coil of rope at the bow, oarlocks, a bow ring, a tin patch.
  for (const [x, rot, up] of [[-0.12, 0.05, 0], [0.1, -0.04, 0.03]]) {     // the second oar lies across the first
    const oar = new THREE.Group();
    oar.add(box(0.045, 0.045, 2.2, M.bleached(), { pos: [0, 0, 0] }));
    oar.add(box(0.15, 0.02, 0.5, M.bleached(), { pos: [0, 0, 1.25] }));
    oar.position.set(x, top(0.45) - 0.1 + up, -0.15); oar.rotation.set(0.04, rot, 0);
    g.add(oar);
  }
  const bucket = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [0.11, 0], [0.13, 0.22], [0.12, 0.22], [0.1, 0.01], [0, 0.01]].map(([a, b]) => new THREE.Vector2(a, b)), 10), M.tin());
  bucket.position.set(0.25, bottom(0.42) + ROWBOAT.floor + 0.01, -L / 2 + 0.42 * L); g.add(bucket);
  const coil = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.03, 5, 12), rope());
  coil.rotation.x = Math.PI / 2; coil.position.set(0, top(0.86) - 0.12, -L / 2 + 0.86 * L); g.add(coil);
  for (const side of [-1, 1]) {
    const lock = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 4, 8, Math.PI), M.rust());
    lock.position.set(side * (halfW(0.45) - 0.02), top(0.45) + 0.08, -L / 2 + 0.45 * L); lock.rotation.y = Math.PI / 2; g.add(lock);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 4, 8), M.rust());
  ring.position.set(0, top(1) - 0.05, L / 2 + 0.02); g.add(ring);
  const patch = box(0.3, 0.2, 0.01, M.tin(), { pos: [halfW(0.35) + 0.005, 0.12, -L / 2 + 0.35 * L] });
  patch.rotation.y = Math.PI / 2; g.add(patch);
  return g;
}

/** Catamaran work boat, about 8 m long and 5 m across. */
export function makeWorkBoat() {
  const g = new THREE.Group(); g.name = 'work_boat';
  const add = (m) => (g.add(m), m);
  // Pontoons: riveted steel, flat bottoms, the bow raked up.
  const shape = new THREE.Shape([[-4.0, 0.55], [3.6, 0.55], [4.05, 0.3], [2.6, -0.45], [-3.7, -0.45], [-4.0, -0.2]].map(([z, y]) => new THREE.Vector2(z, y)));
  for (const side of [-1, 1]) {
    const pg = new THREE.ExtrudeGeometry(shape, { depth: 1.1, bevelEnabled: false });
    const uv = pg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.2, uv.getY(i) / 2.2);
    pg.rotateY(-Math.PI / 2).translate(side * 2.0 + 0.55, 0, 0);
    add(new THREE.Mesh(pg, M.steel()));
    add(box(1.14, 0.06, 7.7, M.steel(), { tile: 2.2, pos: [side * 2.0, 0.56, -0.2] }));            // steel walkway on top
    for (const z of [-1.6, 1.1]) {                                                                // tyre fenders
      const t = add(new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.09, 6, 12), rubber()));
      t.rotation.y = Math.PI / 2; t.position.set(side * 2.6, 0.18, z);
    }
  }
  // Deck between the pontoons.
  add(box(2.88, 0.1, 6.8, M.planks(), { tile: 2.2, pos: [0, 0.5, 0.0] }));     // short of the pontoons' tops (no flicker)
  add(box(2.9, 0.3, 0.12, M.steel(), { tile: 2.2, pos: [0, 0.35, 3.35] }));
  add(box(2.9, 0.3, 0.12, M.steel(), { tile: 2.2, pos: [0, 0.35, -3.35] }));
  // Cabin aft: cream boards, sage trim, windows, a door at the front, planked roof with a sage edge.
  const cz = -1.7, cw = 2.6, cd = 2.2, ch = 1.95, base = 0.55;
  add(box(cw, ch, cd, M.siding(), { tile: 2.4, swap: true, pos: [0, base + ch / 2, cz] }));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(box(0.1, ch, 0.1, M.sage(), { tile: 1.6, swap: true, pos: [sx * cw / 2, base + ch / 2, cz + sz * cd / 2] }));
  add(box(cw + 0.5, 0.1, cd + 0.5, M.planks(), { tile: 2.2, pos: [0, base + ch + 0.09, cz] }));
  add(box(cw + 0.55, 0.16, cd + 0.55, M.sage(), { tile: 1.6, pos: [0, base + ch, cz] }));
  const window = (x, y, z, rotY) => {
    const w = new THREE.Group();
    w.add(box(0.62, 0.5, 0.05, M.sage(), { tile: 1.6 }));
    w.add(box(0.5, 0.38, 0.04, M.glass(), { pos: [0, 0, 0.02] }));
    w.position.set(x, y, z); w.rotation.y = rotY; add(w);
  };
  for (const z of [cz - 0.5, cz + 0.45]) { window(cw / 2 + 0.02, base + 1.35, z, Math.PI / 2); window(-cw / 2 - 0.02, base + 1.35, z, -Math.PI / 2); }
  window(0.55, base + 1.35, cz + cd / 2 + 0.02, 0);
  add(box(0.8, 1.75, 0.05, M.drift(), { pos: [-0.6, base + 0.875, cz + cd / 2 + 0.02] }));            // door
  add(box(0.66, 1.62, 0.04, M.cream(), { pos: [-0.6, base + 0.83, cz + cd / 2 + 0.05] }));
  add(box(0.28, 0.3, 0.03, M.glass(), { pos: [-0.6, base + 1.3, cz + cd / 2 + 0.075] }));
  add(box(0.7, 0.9, 0.02, M.tin(), { tile: 1.7, pos: [cw / 2 + 0.03, base + 0.5, cz + 0.1], rot: [0, Math.PI / 2, 0] }));   // tin patch
  const pipe = add(new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.6, 8), M.rust())); pipe.position.set(0.9, base + ch + 0.42, cz - 0.6);
  const lamp = add(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.16, 8), M.iron())); lamp.rotation.x = Math.PI / 2; lamp.position.set(0.1, base + ch + 0.3, cz + 0.6);
  // A-frame of timber with iron bands, ropes down to the deck.
  const fz = 0.0, fh = 3.6;
  for (const sx of [-1, 1]) {
    add(box(0.18, fh, 0.18, M.woodTop(), { tile: 1.2, swap: true, pos: [sx * 1.15, base + fh / 2, fz] }));
    for (const y of [1.0, 2.4, fh - 0.2]) add(box(0.21, 0.08, 0.21, M.iron(), { pos: [sx * 1.15, base + y, fz] }));
    add(box(0.3, 0.05, 0.3, M.rust(), { pos: [sx * 1.15, base + 0.025, fz] }));
  }
  add(box(2.6, 0.16, 0.16, M.woodTop(), { tile: 1.2, pos: [0, base + fh - 0.1, fz] }));
  const line = (a, b) => {
    const A = new THREE.Vector3(...a), Bv = new THREE.Vector3(...b), l = A.distanceTo(Bv);
    const m = box(0.02, 0.02, l, rope()); m.position.copy(A).add(Bv).multiplyScalar(0.5); m.lookAt(Bv); add(m);
  };
  line([-0.9, base + fh - 0.1, fz], [-1.3, base + 0.05, 2.2]); line([0.9, base + fh - 0.1, fz], [1.3, base + 0.05, 2.2]);
  line([-0.4, base + fh - 0.2, fz], [-0.2, base + 1.2, fz + 0.1]); line([0.5, base + fh - 0.2, fz], [0.3, base + 1.6, fz]);
  line([1.15, base + fh - 0.3, fz], [0.9, base + ch + 0.1, cz + 0.4]);
  // Winch at the bow, rails, crates, a rope coil, an outboard motor on the stern.
  add(box(0.6, 0.3, 0.45, M.rust(), { pos: [0, base + 0.15, 2.5] }));
  for (const sx of [-1, 1]) add(box(0.05, 0.45, 0.4, M.rust(), { pos: [sx * 0.25, base + 0.4, 2.5] }));
  const drum = add(new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.44, 10), rope())); drum.rotation.z = Math.PI / 2; drum.position.set(0, base + 0.45, 2.5);
  for (const sx of [-1, 1]) {
    for (const z of [2.0, 3.2]) add(box(0.05, 0.6, 0.05, M.rust(), { pos: [sx * 1.4, base + 0.3, z] }));
    add(box(0.05, 0.05, 1.25, M.rust(), { pos: [sx * 1.4, base + 0.6, 2.6] }));
  }
  for (const [x, z, s] of [[0.9, 1.0, 0.5], [0.85, 1.55, 0.45], [-0.95, -0.35, 0.5]]) add(box(s, s, s, shared('crateBoat', () => lambert({ map: texture('crate_side.jpg') })), { pos: [x, base + s / 2, z] }));
  const coil = add(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.05, 5, 14), rope())); coil.rotation.x = Math.PI / 2; coil.position.set(-0.8, base + 0.06, 2.0);
  add(box(0.45, 0.5, 0.55, motorGrey(), { pos: [0, base + 0.55, -3.55] }));
  add(box(0.12, 1.0, 0.12, motorGrey(), { pos: [0, base - 0.2, -3.65] }));
  return g;
}

/** A steel mooring buoy, origin at the waterline: rusted can, a band of old green paint, a cone top, a lifting eye. */
export function makeBuoy() {
  const g = new THREE.Group(); g.name = 'buoy'; g.userData.soft = true;     // it floats: a swimmer pushes it aside (src/solidcheck.js)
  const put = (m, y) => { m.position.y = y; g.add(m); return m; };
  put(rod(0.42, 0.34, 0.5, M.rust(), 12, 0.8), -0.05);
  put(rod(0.43, 0.43, 0.18, M.steel(), 12, 0.8), 0.29);
  put(new THREE.Mesh(new THREE.ConeGeometry(0.43, 0.42, 12), M.rust()), 0.59);
  put(rod(0.06, 0.08, 0.06, M.iron(), 8), 0.81);
  const eye = put(new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.016, 5, 10), M.iron()), 0.9);
  eye.rotation.y = Math.PI / 2;
  return g;
}

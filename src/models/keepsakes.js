// What each of the six backgrounds brought home (phase 4, build 9, D-161): a marlinspike, a guard's whistle on its cord, a dive slate, a pair of blunt clinic scissors, a coil of
// snare wire and a deck of cards. Small things, made by the build chat from what is said of each (src/data/backgrounds.json); they lie flat, and are held on the open hand.
import * as THREE from 'three';
import { box, lambert } from './kit.js';
import { M } from './materials.js';

const own = {}, paint = (k, color) => (own[k] ??= Object.assign(lambert({ color }), { name: k }));
const put = (g, geo, mat, at = [0, 0, 0], rot = null) => { const m = new THREE.Mesh(geo, mat); m.position.set(...at); if (rot) m.rotation.set(...rot); g.add(m); return m; };
const curve = (pts, closed = false) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), closed, 'centripetal');
const tube = (g, pts, r, mat, n = 20, closed = false, sides = 5) => put(g, new THREE.TubeGeometry(curve(pts, closed), n, r, sides, closed), mat);
const turned = (pts, n = 12) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), n);
/** A page with something drawn on it. */
const drawn = (k, w, h, draw) => { if (own[k]) return own[k]; const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return (own[k] = Object.assign(new THREE.MeshLambertMaterial({ map: t }), { name: k })); };

export const KEEPSAKES = {
  // (17 cm of steel drawn to a point, a wooden head worn smooth on one side, a loop of cord through it.)
  marlinspike: () => {
    const g = new THREE.Group(), steel = M.pewter(), wood = M.bowlWood();
    put(g, turned([[0, 0], [0.0016, 0.002], [0.0052, 0.05], [0.0074, 0.1], [0.0078, 0.112], [0, 0.112]], 10), steel, [-0.02, 0.014, 0], [0, 0, -Math.PI / 2]).position.x = -0.086;
    put(g, turned([[0, 0], [0.0088, 0.001], [0.0115, 0.008], [0.0108, 0.03], [0.0136, 0.046], [0.0128, 0.056], [0, 0.06]], 12), wood, [0.022, 0.014, 0], [0, 0, -Math.PI / 2]).scale.z = 0.86;
    put(g, new THREE.CylinderGeometry(0.0092, 0.0092, 0.007, 12), M.rust(), [0.022, 0.014, 0], [0, 0, Math.PI / 2]);
    tube(g, [[0.072, 0.014, 0.011], [0.088, 0.006, 0.02], [0.108, 0.0025, 0.014], [0.114, 0.0025, -0.004], [0.1, 0.0025, -0.018], [0.082, 0.006, -0.017], [0.072, 0.014, -0.011]], 0.0019, paint('keepsake cord', 0xa48a5c), 24); return g;
  },
  // (A flat tin whistle, its mouthpiece and the slot over the round of it, with the pea showing; its cord in a loose ring beside it.)
  guard_whistle: () => {
    const g = new THREE.Group(), tin = paint('whistle tin', 0xa7a596), dark = M.iron();
    put(g, new THREE.CylinderGeometry(0.0125, 0.0125, 0.017, 18), tin, [0, 0.0125, 0], [Math.PI / 2, 0, 0]); put(g, new THREE.BoxGeometry(0.031, 0.0085, 0.0165), tin, [0.019, 0.0205, 0]); put(g, new THREE.BoxGeometry(0.0012, 0.0045, 0.0125), dark, [0.0351, 0.0205, 0]);
    put(g, new THREE.BoxGeometry(0.0062, 0.0014, 0.0135), dark, [0.006, 0.0251, 0], [0, 0, 0.1]); put(g, new THREE.SphereGeometry(0.0042, 8, 6), M.bowlWood(), [0.004, 0.0222, 0.001]);
    put(g, new THREE.TorusGeometry(0.0042, 0.0011, 5, 12), tin, [-0.0158, 0.0135, 0]);
    tube(g, [[-0.016, 0.0095, 0.001], [-0.03, 0.0022, 0.012], [-0.03, 0.0022, 0.04], [0, 0.0022, 0.056], [0.032, 0.0022, 0.042], [0.034, 0.0022, 0.022], [0.01, 0.0022, 0.021], [-0.014, 0.0022, 0.03], [-0.026, 0.0022, 0.014], [-0.0165, 0.0095, -0.001]], 0.0014, paint('whistle cord', 0x6a4a34), 44); return g;
  },
  // (A framed slate, 17 by 12 cm, a stub of grease pencil tied to it; on it, rubbed out words and one arrow.)
  dive_slate: () => {
    const g = new THREE.Group(), wood = M.driftDark();
    const face = drawn('dive slate', 256, 180, (c, w, h) => {
      c.fillStyle = '#39403f'; c.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(${200 + i % 30},${205},${196},${0.015 + 0.02 * ((i * 7) % 5) / 5})`; c.beginPath(); c.ellipse((i * 53) % w, (i * 31) % h, 30 + (i * 13) % 40, 5 + (i * 5) % 9, -0.15, 0, 7); c.fill(); }
      c.strokeStyle = 'rgba(214,212,196,.16)'; c.lineWidth = 3; for (const [x, y, n] of [[26, 34, 5], [30, 62, 7], [150, 150, 4]]) { c.beginPath(); for (let i = 0; i < n * 8; i++) c.lineTo(x + i * 2.6, y + Math.sin(i * 1.3) * 6); c.stroke(); }
      c.strokeStyle = 'rgba(232,229,212,.92)'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(66, 122); c.quadraticCurveTo(116, 104, 184, 92); c.stroke(); c.beginPath(); c.moveTo(156, 70); c.lineTo(186, 91); c.lineTo(163, 117); c.stroke();
    });
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.005, 0.105), [M.iron(), M.iron(), face, M.iron(), M.iron(), M.iron()]); slab.position.y = 0.0065; g.add(slab);
    for (const s of [1, -1]) { const a = box(0.172, 0.011, 0.012, wood, { pos: [0, 0.0055, s * 0.0575] }), b = box(0.012, 0.011, 0.104, wood, { pos: [s * 0.08, 0.0055, 0] }); g.add(a, b); }
    put(g, new THREE.CylinderGeometry(0.0042, 0.0042, 0.05, 8), paint('grease pencil', 0x8a3f34), [0.02, 0.0042, 0.078], [0, 0.25, Math.PI / 2]); put(g, new THREE.ConeGeometry(0.004, 0.009, 8), paint('grease lead', 0xdcd8c4), [-0.0085, 0.0042, 0.0852], [0, 0.25, Math.PI / 2]);
    tube(g, [[0.044, 0.004, 0.072], [0.064, 0.002, 0.08], [0.084, 0.002, 0.074], [0.082, 0.006, 0.062], [0.08, 0.011, 0.056]], 0.0012, paint('keepsake cord', 0xa48a5c), 18); return g;
  },
  // (Bandage scissors, 14 cm: bent below the screw, one blade longer with its end rounded flat to go under a bandage.)
  clinic_scissors: () => {
    const g = new THREE.Group(), steel = paint('scissor steel', 0xb4b6b0);
    const half = (sg) => {
      const h = new THREE.Group(), L = sg > 0 ? 0.062 : 0.05, blade = new THREE.Shape(); blade.moveTo(0, -0.0045); blade.lineTo(L, -0.0015); blade.quadraticCurveTo(L + 0.004, 0.001, L, 0.0032); blade.lineTo(0, 0.0048); blade.closePath();
      const b = new THREE.Mesh(new THREE.ExtrudeGeometry(blade, { depth: 0.0016, bevelEnabled: false }), steel); b.rotation.set(-Math.PI / 2, 0, 0); b.position.y = sg > 0 ? 0.0036 : 0.0018; h.add(b);
      if (sg > 0) put(h, new THREE.SphereGeometry(0.0044, 10, 7), steel, [L, 0.0045, 0]).scale.set(1.25, 0.5, 1);
      const pts = [[0.002, 0.0035, 0], [-0.022, 0.0035, -sg * 0.006], [-0.036, 0.0035, -sg * 0.011]]; h.add(new THREE.Mesh(new THREE.TubeGeometry(curve(pts), 8, 0.0026, 6), steel));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.0128, 0.0026, 7, 20), steel); ring.rotation.x = Math.PI / 2; ring.scale.set(1.25, 1, 1); ring.position.set(-0.051, 0.0035, -sg * 0.0155); h.add(ring); h.rotation.y = sg * 0.17; return h;
    };
    g.add(half(1), half(-1)); put(g, new THREE.CylinderGeometry(0.0036, 0.0036, 0.0066, 10), M.iron(), [0, 0.0042, 0]); return g;
  },
  // (Thin wire in a coil as wide as a palm, wound round itself twice to hold it, one end left out with a loop in it.)
  snare_wire: () => {
    const g = new THREE.Group(), wire = paint('snare wire', 0x8d7a5e), pts = [];
    for (let i = 0; i <= 150; i++) { const a = i / 150 * Math.PI * 2 * 6, k = Math.floor(i / 25), r = 0.04 + 0.0022 * Math.sin(k * 2.4) + 0.0012 * Math.sin(a * 0.37); pts.push([Math.cos(a) * r, 0.0035 + 0.0011 * ((i / 25) % 6) + 0.0009 * Math.sin(a * 1.7), Math.sin(a) * r]); }
    tube(g, pts, 0.00085, wire, 420, false, 4);
    for (const a of [0.9, 3.9]) { const c = [Math.cos(a) * 0.04, 0.0066, Math.sin(a) * 0.04], t = [-Math.sin(a), 0, Math.cos(a)], w = []; for (let i = 0; i <= 40; i++) { const b = i / 40 * Math.PI * 2 * 5, u = (i / 40 - 0.5) * 0.011; w.push([c[0] + t[0] * u + Math.cos(a) * 0.0052 * Math.cos(b), c[1] + 0.0055 * Math.sin(b), c[2] + t[2] * u + Math.sin(a) * 0.0052 * Math.cos(b)]); } tube(g, w, 0.00085, wire, 120, false, 4); }
    tube(g, [[0.04, 0.005, 0.002], [0.052, 0.004, -0.014], [0.062, 0.0025, -0.03], [0.071, 0.0025, -0.037], [0.0755, 0.0025, -0.031], [0.07, 0.0028, -0.0265], [0.0625, 0.003, -0.03]], 0.00085, wire, 40, false, 4); return g;
  },
  // (The deck, a little out of square, the top few slid over; their backs a worn red with a cream edge, one face up on top of nothing: you do not see what is missing.)
  card_deck: () => {
    const g = new THREE.Group(), edge = paint('card edges', 0xd9ceb2), back = drawn('card back', 126, 176, (c, w, h) => {
      c.fillStyle = '#d9ceb2'; c.fillRect(0, 0, w, h); c.fillStyle = '#8c3a32'; c.fillRect(9, 9, w - 18, h - 18); c.strokeStyle = 'rgba(226,212,184,.55)'; c.lineWidth = 2; for (let i = -h; i < w; i += 12) { c.beginPath(); c.moveTo(Math.max(9, i), i < 9 ? 9 + (9 - i) : 9); c.lineTo(Math.min(w - 9, i + h), i + h > w - 9 ? 9 + (w - 9 - i) - 9 : h - 9); c.stroke(); }
      c.strokeStyle = '#d9ceb2'; c.strokeRect(15, 15, w - 30, h - 30); c.fillStyle = 'rgba(90,70,48,.18)'; c.fillRect(0, h - 14, w, 14); c.fillRect(w - 10, 0, 10, h);
    });
    const slab = (t, y, x, z, r) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.058, t, 0.083), [edge, edge, back, edge, edge, edge]); m.position.set(x, y + t / 2, z); m.rotation.y = r; g.add(m); };
    slab(0.009, 0, 0, 0, 0); slab(0.0034, 0.009, 0.0012, 0.001, 0.02); slab(0.0016, 0.0124, -0.002, -0.0015, -0.035); slab(0.0007, 0.014, 0.011, 0.006, 0.16); return g;
  },
};

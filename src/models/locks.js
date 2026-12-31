// Locks (phase 4, build 7, D-158), from Matt's picture (art/items/items-1-tools.jpg): the lockpicks, each its own piece, in their leather roll; the padlock, whose loop
// opens; and the iron plate with a keyhole that every locked door and chest has. The round piece in the middle of the plate turns when the lock does (src/locks.js).
import * as THREE from 'three';
import { box } from './kit.js';
import { M } from './materials.js';

/** A pick: `long` from the end of its handle (the origin, up +y) to its tip; `bar` its flat handle [long, wide, thick]; `snap` how far up it breaks. */
export const PICK_SIZE = { long: 0.102, bar: [0.052, 0.0064, 0.0018], snap: 0.07 };
/** The piece of a lock that turns: how wide it is, and how far the keyhole's round end is above its middle. */
export const PLUG = { r: 0.0155, deep: 0.004, eye: 0.0038 };
/** The padlock hangs by its loop: the origin is the middle of the rod at the top of it. body: [wide, high, thick] of the case under it; top: how far down that begins. */
export const PADLOCK = { body: [0.066, 0.06, 0.021], top: 0.031, loop: 0.021, rod: 0.0046, plug: [0, -0.0625, 0.0117], lift: 0.013 };

const cyl = (r, h, mat, n = 8) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, n), mat), disc = (r, h, mat, n = 16) => { const m = cyl(r, h, mat, n); m.rotation.x = Math.PI / 2; return m; };
/** A flat shape as thick as `t`, its picture laid on by size. */
function plate(shape, t, mat, bevel = 0.0008) {
  const g = new THREE.ExtrudeGeometry(shape, { depth: t - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 3 }); g.translate(0, 0, -t / 2 + bevel);
  g.setIndex([...Array(g.attributes.position.count).keys()]); const uv = g.attributes.uv, [a, b] = mat.userData.grain || [0.5, 0.5]; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / a + 0.31, uv.getY(i) / b + 0.17); return new THREE.Mesh(g, mat);
}
/** One pick, whole. tip: 0 the hook, 1 the rake, 2 the diamond, 3 the ball. Its two halves are `handle` and `end`, so that it can break. */
export function makePick(tip = 0) {
  const g = new THREE.Group(), handle = new THREE.Group(), end = new THREE.Group(), steel = M.pewter(), { long, bar: [L, W, T], snap } = PICK_SIZE; g.name = 'lockpick'; g.add(handle, end);
  const flat = (w, h, x, y, into, rz = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, T), steel); m.position.set(x, y, 0); m.rotation.z = rz; into.add(m); return m; };
  flat(W, L - 0.003, 0, (L + 0.003) / 2, handle); const round = disc(W / 2, T, steel, 10); round.position.y = 0.003; handle.add(round); const hole = disc(0.0011, T * 1.15, M.keyhole(), 8); hole.position.y = 0.0045; handle.add(hole);
  flat(W * 0.72, 0.004, 0, L + 0.0015, handle); flat(0.0025, snap - L - 0.001, 0, (snap + L + 0.002) / 2, handle);
  // (The thin half, tapering, and what is at the end of it.)
  flat(0.0023, long - snap - 0.005, 0, (snap + long - 0.005) / 2, end);
  if (tip === 0) { flat(0.0019, 0.005, -0.0007, long - 0.0035, end, 0.32); flat(0.0015, 0.0035, -0.0025, long - 0.0006, end, 0.95); }
  else if (tip === 1) for (let i = 0; i < 4; i++) flat(0.0036, 0.0013, 0.0009, long - 0.0008 - i * 0.0027, end, 0.25); else if (tip === 2) flat(0.0036, 0.0036, 0, long - 0.0025, end, Math.PI / 4); else { const b = new THREE.Mesh(new THREE.SphereGeometry(0.0021, 8, 6), steel); b.position.y = long - 0.0021; end.add(b); }
  g.userData.end = end; return g;
}
/** The thin bent bar the other hand turns the lock with: `knee` how far out of the keyhole it bends, `long` on from there to its end, and `out` how far from flat against the lock, in radians. */
export const TURNER = { knee: 0.0135, long: 0.09, out: 0.62 };
/** The origin is in the keyhole, z out of the lock; out of it, and then along +y and a little further out. */
export function makeTurner() {
  const g = new THREE.Group(), steel = M.pewter(), { knee, long, out } = TURNER; g.name = 'turner'; const a = new THREE.Mesh(new THREE.BoxGeometry(0.0034, 0.0013, 0.021), steel); a.position.z = knee - 0.01; g.add(a);
  const arm = new THREE.Group(); arm.position.z = knee; arm.rotation.x = out; g.add(arm); const b = new THREE.Mesh(new THREE.BoxGeometry(0.0034, long, 0.0013), steel); b.position.y = long / 2 - 0.0007; arm.add(b); const c = new THREE.Mesh(new THREE.BoxGeometry(0.0055, 0.012, 0.0014), steel); c.position.y = long - 0.006; arm.add(c); return g;
}
/** The round piece in the middle of a lock, facing +z, with the keyhole in it. */
export function makePlug() {
  const g = new THREE.Group(), { r, deep, eye } = PLUG; g.name = 'plug'; const d = disc(r, deep, M.pewter(), 22); g.add(d); const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.0011, 5, 24), M.rust()); rim.position.z = deep / 2 - 0.0004; g.add(rim);
  const s = new THREE.Shape(); s.absarc(0, eye, 0.0036, -0.28 * Math.PI, 1.28 * Math.PI, false); s.lineTo(-0.0034, -0.0092); s.lineTo(0.0034, -0.0092); s.closePath();
  const hole = new THREE.Mesh(new THREE.ShapeGeometry(s, 8), M.keyhole()); hole.position.z = deep / 2 + 0.0003; g.add(hole); return g;
}
/** The plate of a lock on a door or a chest: an iron plate with four rivets and the plug in the middle of it, facing +z, its back at z = 0. */
export function makeLockPlate(w = 0.078, h = 0.104) {
  const g = new THREE.Group(); g.name = 'lock plate'; g.add(box(w, h, 0.007, M.iron(), { pos: [0, 0, 0.0035] }));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.0042, 7, 5), M.rust()); r.scale.z = 0.6; r.position.set(sx * (w / 2 - 0.011), sy * (h / 2 - 0.011), 0.0072); g.add(r); }
  const p = makePlug(); p.position.z = LOCK_FACE; g.add(p); return g;
}
/** How far the middle of a plate's plug is out from the door it is on. */
export const LOCK_FACE = 0.0075;

function caseShape(k = 1) {
  const [w, h] = PADLOCK.body, x = (v) => v * w * k, y = (v) => v * h * k, s = new THREE.Shape();
  // (Its two ears, the dip between them the loop goes into, and a round belly.)
  s.moveTo(x(-0.16), y(0.27)); s.quadraticCurveTo(x(-0.2), y(0.27), x(-0.205), y(0.38)); s.quadraticCurveTo(x(-0.24), y(0.5), x(-0.35), y(0.5)); s.quadraticCurveTo(x(-0.5), y(0.48), x(-0.5), y(0.34)); s.quadraticCurveTo(x(-0.49), y(0.22), x(-0.465), y(0.16));
  s.bezierCurveTo(x(-0.54), y(-0.12), x(-0.36), y(-0.5), 0, y(-0.5)); s.bezierCurveTo(x(0.36), y(-0.5), x(0.54), y(-0.12), x(0.465), y(0.16)); s.quadraticCurveTo(x(0.49), y(0.22), x(0.5), y(0.34)); s.quadraticCurveTo(x(0.5), y(0.48), x(0.35), y(0.5)); s.quadraticCurveTo(x(0.24), y(0.5), x(0.205), y(0.38)); s.quadraticCurveTo(x(0.2), y(0.27), x(0.16), y(0.27)); s.closePath(); return s;
}
/** The padlock. open: 0 shut, 1 with its loop up and swung out on its long leg; `userData.set(v)` moves it. `plug` is the piece that turns (left out: `bare`). */
export function makePadlock({ open = 0, bare = false } = {}) {
  const g = new THREE.Group(), { body: [w, h, t], top, loop: R, rod } = PADLOCK, cy = -top - h / 2 + 0.008; g.name = 'padlock';
  const sheets = [[1, t * 0.27, t * 0.365], [0.95, t * 0.5, 0], [1, t * 0.27, -t * 0.365]]; for (const [k, d, z] of sheets) { const p = plate(caseShape(k), d, k === 1 ? M.iron() : M.rust()); p.position.set(0, cy, z); g.add(p); }
  for (const [x, y] of [[-0.35, 0.33], [0.35, 0.33], [-0.4, 0.02], [0.4, 0.02], [-0.22, -0.34], [0.22, -0.34]]) { const r = new THREE.Mesh(new THREE.SphereGeometry(0.0027, 7, 5), M.rust()); r.scale.z = 0.6; r.position.set(x * w, cy + y * h, t / 2); g.add(r); }
  // (The brass leaf that covers the keyhole, pushed aside.)
  const leaf = new THREE.Shape(); leaf.absarc(0, 0, 0.0042, 0.1 * Math.PI, 0.9 * Math.PI, false); leaf.lineTo(-0.0075, -0.0185); leaf.absarc(0, -0.0185, 0.0075, Math.PI, 2 * Math.PI, false); leaf.closePath(); const lf = plate(leaf, 0.0016, M.brass(), 0.0004); lf.position.set(-0.004, PADLOCK.plug[1] + 0.0215, t / 2 + 0.0024); lf.rotation.z = -1.28; g.add(lf);
  const pin = disc(0.0024, 0.0042, M.brass(), 8); pin.position.set(-0.004, PADLOCK.plug[1] + 0.0215, t / 2 + 0.0022); g.add(pin);
  if (!bare) { const p = makePlug(); p.position.set(...PADLOCK.plug); g.add(p); }
  const bow = new THREE.Group(), arch = new THREE.Mesh(new THREE.TorusGeometry(R, rod, 7, 11, Math.PI), M.iron()), leg = (x, l) => { const m = cyl(rod, l, M.iron()); m.position.set(x, -R - l / 2, 0); return m; }; arch.position.y = -R; bow.add(arch, leg(-R, 0.03), leg(R, 0.017));
  const hinge = new THREE.Group(); hinge.position.x = -R; bow.position.x = R; hinge.add(bow); g.add(hinge); g.userData.set = (v) => { hinge.position.y = PADLOCK.lift * Math.min(1, v * 2.5); hinge.rotation.y = -1.15 * Math.max(0, (v - 0.3) / 0.7); }; g.userData.set(open); return g;
}
/** The staple the padlock hangs in: an iron loop standing out from the chest, its back at z = 0. hang: where the middle of the padlock's rod is in it. */
export const STAPLE = { r: 0.0125, rod: 0.0036, hang: [0, -0.0043, 0.0075] };
export function makeStaple() { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.TorusGeometry(STAPLE.r, STAPLE.rod, 6, 12, Math.PI), M.iron()); a.geometry.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); g.name = 'staple'; g.add(a); return g; }

/** Matt's leather roll, opened flat, with loops for `n` picks (they are things of their own: src/areas/store.js, town.js). Origin on what it lies on; the picks lie along z. */
export function makePickRoll(n = 4) {
  const g = new THREE.Group(), w = 0.05 + n * 0.019, hide = M.leather(); g.name = 'pick roll';
  g.add(box(w, 0.003, 0.15, hide, { pos: [0, 0.0015, 0] })); for (const s of [-1, 1]) { const f = box(0.045, 0.003, 0.146, hide, { pos: [s * (w / 2 + 0.0205), 0.008, 0], rot: [0, 0, s * 0.3] }); g.add(f); }
  g.add(box(n * 0.019 + 0.006, 0.0035, 0.022, hide, { pos: [0, 0.0072, 0.012] })); for (let i = 0; i <= n; i++) g.add(box(0.0028, 0.0075, 0.022, hide, { pos: [(i - n / 2) * 0.019, 0.004, 0.012] }));
  g.add(box(0.03, 0.003, 0.012, hide, { pos: [-(w / 2 + 0.054), 0.0155, 0.02], rot: [0, 0.1, -0.12] })); return g;
}
/** Where the picks lie in a roll of `n`: x across it, and how far up their middles are. */
export const rollPlaces = (n = 4) => Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * 0.019, 0.0042]);

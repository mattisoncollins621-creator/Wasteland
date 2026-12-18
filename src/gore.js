// Blood and severed limbs (D-081; Matt, Dec 17: "I don't mind if this game is gory"; his card: "Blood and limbs").
// Nothing here is bought or downloaded: blood is small drops and flat marks made in code, and a severed limb is cut
// from the character's own shape. How much blood a wound makes belongs to what made it (`gore` on an attack or a
// gun in src/combat.js: 1 for the revolver, a little for a heavy fist or a bite), so a blade or a shotgun added
// later says for itself how bloody it is (Matt: melee weapons "will need to cause more gore depending on the weapon").
import * as THREE from 'three';

/**
 * drops: how many drops a wound of gore 1 throws; speed: how fast, slowest to fastest (m/s); size: their radius (m).
 * stains: marks kept on the ground at once (the oldest go first); stain: a drop's mark, smallest to largest (m).
 * mist: the red puff at the wound: how wide it gets (m, for gore 1) and how long it lasts (s).
 * pools: pools kept at once (the oldest go first).
 * pool: the blood that spreads under a body: its radius (m) and the seconds it takes to spread.
 * sever: the chance that a killing round to that part takes it off (times the weapon's gore, up to 1).
 * pieces: severed parts left lying in a place at once (the oldest go first).
 */
export const GORE = {
  drops: 18, speed: [1.1, 3.8], size: [0.014, 0.034], stains: 64, pools: 8, stain: [0.03, 0.08], mist: { size: 0.5, time: 0.3 },
  pool: { radius: [0.36, 0.58], grow: 8 }, sever: { head: 0.55, limb: 0.7 }, pieces: 6,
};
const CUT = { head: 'Head', leftArm: 'lowerarm_l', rightArm: 'lowerarm_r', leftLeg: 'calf_l', rightLeg: 'calf_r' };
const MAX = 160, G = 9.8;
const _v = new THREE.Vector3(), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
const rand = (a, b) => a + Math.random() * (b - a), UP = new THREE.Vector3(0, 1, 0);
const bloodMat = () => new THREE.MeshLambertMaterial({ color: 0x6a0a0a });

export function makeGore(scene) {
  // The drops in the air: one drawn shape, many times.
  const drops = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), bloodMat(), MAX);
  drops.count = 0; drops.frustumCulled = false; drops.castShadow = false; scene.add(drops);
  const D = [];                                                     // { p, v, r, floor }
  // The marks on the ground: flat discs, a hair above it.
  const stainMat = new THREE.MeshLambertMaterial({ color: 0x4a0707, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, depthWrite: false });
  // (A mark is a ragged round, not a neat disc: one shape, turned and stretched differently each time.)
  const blot = new THREE.CircleGeometry(1, 14);
  { const p = blot.attributes.position, wob = [1, 0.85, 1.1, 0.92, 0.8, 1.05, 0.9, 1.12, 0.82, 0.98, 1.08, 0.86, 0.95, 0.8, 1]; for (let i = 1; i < p.count; i++) { const k = wob[(i - 1) % 14]; p.setXY(i, p.getX(i) * k, p.getY(i) * k); } }
  // (The first few places in the list are the pools under bodies, kept apart so that later drops do not use them up.)
  const ALL = GORE.pools + GORE.stains, stains = new THREE.InstancedMesh(blot, stainMat, ALL);
  const none = new THREE.Matrix4().makeScale(0, 0, 0), wipe = () => { for (let i = 0; i < ALL; i++) stains.setMatrixAt(i, none); stains.instanceMatrix.needsUpdate = true; };
  wipe(); stains.frustumCulled = false; scene.add(stains);
  stains.renderOrder = 11;                                          // after the ground, which is drawn last of all the solid things (src/ground.js, D-048)
  const S = []; let next = 0, nextPool = 0, marks = 0;              // { x, y, z, r, R, rate, spin, wide }
  // The puff at the wound: a few soft red sprites, used in turn.
  const mistTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    r.addColorStop(0, 'rgba(120,10,10,0.9)'); r.addColorStop(0.5, 'rgba(110,8,8,0.4)'); r.addColorStop(1, 'rgba(100,5,5,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const mists = Array.from({ length: 4 }, () => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, depthWrite: false, opacity: 0 })); m.visible = false; m.userData = { t: 0, w: 0 }; scene.add(m); return m; });
  let mistN = 0;
  const capGeo = new THREE.SphereGeometry(1, 8, 6), capMat = new THREE.MeshLambertMaterial({ color: 0x5a0808 });
  const pieces = [];
  const putStain = (i) => { const s = S[i]; _m.compose(_v.set(s.x, s.y, s.z), _q.setFromAxisAngle(UP, s.spin).multiply(_flat), _s.set(s.r * s.wide, s.r, 1)); stains.setMatrixAt(i, _m); stains.instanceMatrix.needsUpdate = true; };
  const api = {
    on: true,
    get flying() { return D.length; }, get marks() { return marks; }, get lying() { return pieces.length; }, get stains() { return S; },
    /** How to find the ground under a point: (x, y, z) => its height. Set by the game for each place. */
    ground: null,
    /** Drops thrown from a wound at `at`, by something that came along `dir`; they fall to `floor` (its height). */
    burst(at, dir, n, floor) {
      if (!api.on) return 0;
      const m = mists[mistN++ % mists.length], big = Math.min(1.4, n / GORE.drops);
      m.position.set(at.x, at.y, at.z); m.userData.t = GORE.mist.time; m.userData.w = GORE.mist.size * (0.5 + 0.5 * big); m.visible = true;
      n = Math.min(Math.round(n), MAX - D.length);
      for (let i = 0; i < n; i++) {
        // Most go on the way the blow was going, some come back, all spread and go up a little.
        const along = Math.random() < 0.7 ? rand(0.2, 1) : -rand(0.2, 0.7), sp = rand(...GORE.speed);
        D.push({ p: new THREE.Vector3(at.x, at.y, at.z), v: new THREE.Vector3(dir.x * along + rand(-0.6, 0.6), rand(0.1, 0.9), dir.z * along + rand(-0.6, 0.6)).normalize().multiplyScalar(sp), r: rand(...GORE.size), floor });
      }
      return n;
    },
    /** A mark on the ground at (x, floor, z), of radius r; grown to R over `grow` seconds if R is given (a pool). */
    stain(x, floor, z, r, R = 0, grow = 0) {
      if (!api.on) return -1;
      let i;
      if (R) { i = nextPool; nextPool = (nextPool + 1) % GORE.pools; } else { i = GORE.pools + next; next = (next + 1) % GORE.stains; }
      if (!S[i]) marks++;
      S[i] = { x, y: floor + 0.012 + i * 0.00015, z, r, R, rate: R > r && grow > 0 ? (R - r) / grow : 0, spin: Math.random() * 6.283, wide: R ? rand(0.9, 1.15) : rand(0.75, 1.3) };
      putStain(i);
      return i;
    },
    /** The blood that spreads under a body lying at (x, floor, z). */
    pool(x, floor, z) { return api.stain(x, floor, z, 0.08, rand(...GORE.pool.radius), GORE.pool.grow); },
    /**
     * Take a part off a person: 'head', 'leftArm', 'rightArm' (at the elbow), 'leftLeg', 'rightLeg' (at the knee).
     * The part is cut from their own shape as it is posed this instant, and becomes a loose thing in `area` that
     * falls, rolls, and can be carried like any other; where it was, their body ends in a stump. Returns the loose
     * thing, or null (already gone, or no such part).
     */
    sever(npc, part, dir, area) {
      const name = CUT[part]; if (!api.on || !name || npc.severed?.[part]) return null;
      const bones = {}; let body = null;
      npc.obj.traverse((o) => { if (o.isBone) bones[o.name] = o; else if (o.isSkinnedMesh && !body) body = o; });
      const b = bones[name]; if (!b || !body) return null;
      npc.obj.updateWorldMatrix(true, true); body.skeleton.update();
      const cut = b.getWorldPosition(new THREE.Vector3()), piece = new THREE.Group(), box = new THREE.Box3(), center = new THREE.Vector3();
      let own = null;
      if (part === 'head') {
        // The head (and whatever is on it: a hat, glasses) is a rigid thing on the neck's last bone: it is lifted off whole.
        const kids = b.children.filter((c) => !c.isBone && c.visible && !c.userData.stump);
        if (!kids.length) return null;
        for (const k of kids) box.expandByObject(k);
        box.getCenter(center);
        for (const k of kids) { const c = k.clone(); _m.copy(k.matrixWorld); _m.elements[12] -= center.x; _m.elements[13] -= center.y; _m.elements[14] -= center.z; _m.decompose(c.position, c.quaternion, c.scale); piece.add(c); k.visible = false; }
      } else {
        // A limb: every triangle of the body's skin that hangs wholly on the bones below the cut, where it is now.
        const set = new Set(); b.traverse((o) => { const i = body.skeleton.bones.indexOf(o); if (i >= 0) set.add(i); });
        const g = body.geometry, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, uv = g.attributes.uv, idx = g.index, nv = g.attributes.position.count;
        const inPart = new Uint8Array(nv);
        for (let v = 0; v < nv; v++) { let best = 0, bw = -1; for (let k = 0; k < 4; k++) { const w = sw.getComponent(v, k); if (w > bw) { bw = w; best = si.getComponent(v, k); } } inPart[v] = set.has(best) ? 1 : 0; }
        const pos = [], uvs = [], nt = idx ? idx.count : nv;
        for (let t = 0; t < nt; t += 3) {
          const a = idx ? idx.getX(t) : t, c = idx ? idx.getX(t + 1) : t + 1, d = idx ? idx.getX(t + 2) : t + 2;
          if (!(inPart[a] && inPart[c] && inPart[d])) continue;
          for (const v of [a, c, d]) { body.getVertexPosition(v, _v).applyMatrix4(body.matrixWorld); pos.push(_v.x, _v.y, _v.z); box.expandByPoint(_v); if (uv) uvs.push(uv.getX(v), uv.getY(v)); }
        }
        if (pos.length < 9) return null;
        box.getCenter(center);
        for (let i = 0; i < pos.length; i += 3) { pos[i] -= center.x; pos[i + 1] -= center.y; pos[i + 2] -= center.z; }
        own = new THREE.BufferGeometry(); own.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); if (uvs.length) own.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2)); own.computeVertexNormals();
        const m = new THREE.Mesh(own, body.material); m.castShadow = true; piece.add(m);
        b.scale.setScalar(0.0001);                                   // what is left of it on the body closes to nothing at the joint
      }
      // The two raw ends: on the body where it came off, and on the part.
      const r = part === 'head' ? 0.05 : part.endsWith('Arm') ? 0.042 : 0.058;
      const stump = new THREE.Mesh(capGeo, capMat), on = part === 'head' ? b : b.parent; stump.userData.stump = true;
      stump.scale.setScalar(r / (on.getWorldScale(_s).x || 1));              // (the skeleton may have a scale of its own)
      on.add(stump); if (part === 'head') stump.position.set(0, 0, 0); else stump.position.copy(b.position);
      const end = new THREE.Mesh(capGeo, capMat); end.scale.setScalar(r * 0.95); end.position.copy(cut).sub(center); piece.add(end);
      (npc.severed ??= {})[part] = true;
      const size = box.getSize(new THREE.Vector3()), half = [Math.max(0.05, size.x * 0.45), Math.max(0.05, size.y * 0.45), Math.max(0.05, size.z * 0.45)];
      piece.name = part === 'head' ? 'head' : part.endsWith('Arm') ? 'arm' : 'leg';
      const d = area._addDynamic(`${piece.name}-${Date.now() % 100000}${pieces.length}`, piece, half, [center.x, center.y, center.z], { density: 0.9 });
      d.gore = true; d.onRemove = () => own?.dispose();
      const mass = d.body.mass();
      // (Up, on the way the round was going, and off to one side: not straight back to where the body will fall.)
      const off = (Math.random() < 0.5 ? -1 : 1) * rand(0.9, 1.7), fwd = rand(0.5, 1.3);
      d.body.applyImpulse({ x: (dir.x * fwd - dir.z * off) * mass, y: rand(1.8, 2.8) * mass, z: (dir.z * fwd + dir.x * off) * mass }, true);
      d.body.applyTorqueImpulse({ x: rand(-1, 1) * mass * 0.05, y: rand(-1, 1) * mass * 0.05, z: rand(-1, 1) * mass * 0.05 }, true);
      pieces.push({ d, area });
      while (pieces.length > GORE.pieces) { const old = pieces.shift(); old.area.removeLoose?.(old.d); }
      return d;
    },
    /** Each frame: drops fall and leave their mark where they land; pools spread. */
    tick(dt) {
      if (D.length) {
        for (let i = D.length - 1; i >= 0; i--) {
          const d = D[i]; d.v.y -= G * dt; d.p.addScaledVector(d.v, dt);
          if (d.p.y <= d.floor + 0.02 && d.v.y < 0) {
            // (Where it comes down, the ground may be a little higher or lower than under the one who bled.)
            if (!d.sure && api.ground) { d.sure = true; d.floor = api.ground(d.p.x, d.floor + 0.3, d.p.z); if (d.p.y > d.floor + 0.02) continue; }
            api.stain(d.p.x, d.floor, d.p.z, rand(...GORE.stain) * (0.6 + d.r * 22)); D[i] = D[D.length - 1]; D.pop();
          }
        }
        for (let i = 0; i < D.length; i++) { const d = D[i]; _m.compose(d.p, _q.identity(), _s.setScalar(d.r)); drops.setMatrixAt(i, _m); }
        drops.count = D.length; drops.instanceMatrix.needsUpdate = true;
      } else if (drops.count) drops.count = 0;
      for (let i = 0; i < S.length; i++) { const s = S[i]; if (s && s.rate && s.r < s.R) { s.r = Math.min(s.R, s.r + s.rate * dt); putStain(i); } }
      for (const m of mists) if (m.visible) { const u = m.userData; u.t -= dt; const k = Math.max(0, u.t / GORE.mist.time); m.scale.setScalar(u.w * (1.15 - k * 0.8)); m.material.opacity = 0.75 * k; if (u.t <= 0) m.visible = false; }
    },
    /** A new place: the blood of the last one is not in it. (Its severed parts went with it.) */
    clear() { D.length = 0; S.length = 0; next = 0; nextPool = 0; marks = 0; drops.count = 0; wipe(); pieces.length = 0; for (const m of mists) m.visible = false; },
  };
  return api;
}

// What somebody has in their hands while they talk to you (phase 4, build 6's second half, D-156): the drifter's gun held on you in both hands, and the thing you brought him,
// looked over the way he says he looks it over: the bottle opener turned to its writing and held out, the rifle's lever worked twice and an eye put to its barrel, the
// catch tally gone through a page at a time. As with a crate or a cart (src/reach.js), the thing is put where it should be, and the hands on it; the fingers close round it.
import * as THREE from 'three';
import { gunWhole, workGun, REST } from './guns.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), cl = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, t) => a + (b - a) * t, ease = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/**
 * In the body's own space [to their left, up, ahead], metres at size 1.
 * gun    where his gun is on you, and brought down when he lets you go
 * port   where the rifle is as he works the lever, and the way its barrel points; eye: as he looks down it
 * out    where the opener is as he turns it over, and held out; book: where the tally is, and held out to you
 * secs   opener: [up, turned over, held out]; rifle: [up, each time he works the lever, to the eye, down again]; page: seconds to a page
 * away   seconds for a thing to go into his coat
 */
export const INHAND = {
  gun: [[-0.05, 1.4, 0.47], [-0.17, 0.98, 0.3]], port: [[-0.15, 1.1, 0.25], [0.86, 0.3, 0.42]], eye: [[0.03, 1.5, 0.25], [0.6, -0.03, 0.8]],
  out: [[-0.1, 1.24, 0.3], [-0.06, 1.3, 0.47]], book: [[0.03, 1.17, 0.31], [0.0, 1.22, 0.46]], coat: [-0.2, 1.0, 0.12], secs: { opener: [0.5, 1.15, 1.7], rifle: [0.5, 0.62, 0.55, 1.5], page: 1.05 }, away: 0.7,
};
let made = null;
/** A bottle opener: a flat steel handle with writing stamped in it, and the bow that takes the cap off. Across it is x, its writing up. */
function openerMesh() {
  made ??= {}; if (!made.opener) {
    const c = document.createElement('canvas'); c.width = 512; c.height = 72; const g = c.getContext('2d'); g.fillStyle = '#8d8a82'; g.fillRect(0, 0, 512, 72); for (let i = 0; i < 240; i++) { g.fillStyle = `rgba(${i % 3 ? '70,62,52' : '190,188,180'},${0.05 + (i % 7) * 0.02})`; g.fillRect((i * 97) % 512, (i * 53) % 72, 6 + (i % 5) * 9, 1 + (i % 2)); }
    g.fillStyle = '#2c2a27'; g.font = 'bold 25px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('GOOD NEIGHBOR', 256, 32); g.fillText('REFRESHMENT LODGE', 256, 60); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    made.opener = [new THREE.MeshPhongMaterial({ color: 0x8d8a82, specular: 0x555555, shininess: 40 }), new THREE.MeshPhongMaterial({ map: t, specular: 0x555555, shininess: 40 })];
  }
  const [steel, face] = made.opener, g = new THREE.Group(), bar = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.0035, 0.019), [steel, steel, face, steel, steel, steel]), bow = new THREE.Mesh(new THREE.TorusGeometry(0.0165, 0.0032, 6, 14).rotateX(Math.PI / 2), steel), lip = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.0035, 0.018), steel);
  bow.position.x = 0.068; lip.position.x = 0.058; g.add(bar, bow, lip); g.name = 'bottle opener'; return g;
}
/** A small ledger, open: two halves with a page between them that turns. Its spine is along z, the way it is read is from -z. */
function tallyMesh() {
  made ??= {}; if (!made.book) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 192; const g = c.getContext('2d'); g.fillStyle = '#d9cfb4'; g.fillRect(0, 0, 128, 192); g.strokeStyle = 'rgba(70,64,54,0.85)'; g.lineWidth = 2;
    for (let i = 0; i < 13; i++) { const y = 18 + i * 13.2; g.beginPath(); for (let x = 10; x < 60 + ((i * 37) % 22); x += 4) g.lineTo(x, y + Math.sin(x * 1.9 + i) * 2.2); g.stroke(); g.beginPath(); for (let x = 92; x < 104 + ((i * 29) % 14); x += 3) g.lineTo(x, y + Math.cos(x * 2.3 + i) * 2.4); g.stroke(); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; made.book = [new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide }), new THREE.MeshLambertMaterial({ color: 0x4a3a2c })];
  }
  const [paper, cover] = made.book, g = new THREE.Group(), W = 0.105, D = 0.15, leaf = () => new THREE.PlaneGeometry(W - 0.006, D - 0.008).rotateX(-Math.PI / 2).translate((W - 0.006) / 2, 0, 0);
  for (const s of [-1, 1]) { const half = new THREE.Group(), c = new THREE.Mesh(new THREE.BoxGeometry(W, 0.004, D).translate(s * W / 2, -0.007, 0), cover), p = new THREE.Mesh(new THREE.BoxGeometry(W - 0.005, 0.009, D - 0.007).translate(s * (W - 0.005) / 2, 0, 0), paper); half.add(c, p); half.rotation.z = s * 0.2; g.add(half); }
  const page = new THREE.Group(); page.add(new THREE.Mesh(leaf(), paper)); page.position.y = 0.006; g.add(page); g.userData.page = page; g.name = 'catch tally'; return g;
}
const goal = () => ({ p: V(), f: V(0, 0, 1), n: V(0, -1, 0), firm: true });
const _m = new THREE.Matrix4(), _x = V(), _y = V(), _z = V(), _q = new THREE.Quaternion();

/** One person's. `what`: 'gun' (their own, `n.gun`), or a kind of thing. `set(what)`, `step(name)`, `end()`; src/npc.js asks for the hands before the clips are played, and has the thing placed after. */
export class InHand {
  constructor(n) { this.n = n; this.what = null; this.t = 0; this.w = 0; this.L = goal(); this.R = goal(); this.eyes = null; this.at = V(); this.d = V(0, 0, 1); this.u = V(0, 1, 0); this.mesh = null; this.how = null; this.howT = 0; this.k = 0; }
  set(what) {
    if (what === this.what) return this; this.clear(); this.what = what; this.t = 0; this.gone = false; this.then = null; this.how = null; this.howT = 0; this.k = 0;
    this.mesh = what === 'bottle_opener' ? openerMesh() : what === 'catch_tally' ? tallyMesh() : what === 'lever_rifle' ? gunWhole(what) : null; if (this.mesh) { this.mesh.visible = false; this.mesh.traverse((o) => { o.frustumCulled = false; o.castShadow = true; }); this.n.area.group.add(this.mesh); } return this;
  }
  /** 'down' (his gun is let sink), 'still' (he stops turning the pages), 'out' (held out to you), 'away' (into his coat). */
  step(how, wait = 0) { if (wait) { this.then = [how, wait]; return this; } this.then = null; this.how = how; this.howT = 0; return this; }
  /** The talk is over: whatever is still in their hands is put away. */
  over() { const then = this.then?.[0]; if (this.how !== 'away') { if (then === 'away') this.step('away'); else this.end(); } }
  clear() { if (this.mesh) { this.mesh.removeFromParent(); this.mesh.traverse((o) => { if (o.isMesh && !/^guns_/.test(o.material?.name || '') && this.what !== 'lever_rifle') o.geometry.dispose(); }); } this.mesh = null; }
  end() { this.clear(); this.what = null; this.eyes = null; this.n.dipNeck = 0; if (this.n.handsFor === 'show') this.n.handsOn(null); if (this.n.show === this) this.n.show = null; }
  /** What their fingers do (src/npc.js fistTick). */
  grip() { const g = this.what; if (!g || this.how === 'away' && this.howT > INHAND.away * 0.8) return null; return g === 'gun' ? { r: 'grip', l: this.k > 0.4 ? 'cup' : 'relaxed' } : g === 'lever_rifle' ? { r: 'grip', l: 'wide' } : g === 'bottle_opener' ? { r: 'cup', l: 'relaxed' } : { l: 'cup', r: this.pinch ? 'cup' : 'relaxed' }; }
  hands(dt) {
    const n = this.n, o = n.obj.position, yaw = n.yaw, s = n.scale, fx = Math.sin(yaw), fz = Math.cos(yaw), lx = fz, lz = -fx, L = this.L, R = this.R, I = INHAND; if (!this.what) return; this.t += dt; this.howT += dt; if (this.then && (this.then[1] -= dt) <= 0) this.step(this.then[0]); const t = this.t, S = I.secs;
    const at = (out, [l, u, f]) => out.set(o.x + (lx * l + fx * f) * s, o.y + u * s, o.z + (lz * l + fz * f) * s), way = (out, l, u, f) => out.set(lx * l + fx * f, u, lz * l + fz * f).normalize(), P = this.at, D = this.d, U = this.u, a = _x, away = this.how === 'away' ? ease(0, I.away, this.howT) : 0; this.eyes = null; let lean = 0, twist = 0, l = null, r = null;
    if (this.what === 'gun') {
      // His gun in both hands, up at your face; let go of, it sinks to his side and the left hand leaves it.
      const up = this.how === 'down' ? 1 - ease(0, 0.6, this.howT) : 1, e = n.area.hero?.camera?.position || a.set(o.x + fx * 3, o.y + 1.5, o.z + fz * 3); this.k = up;
      const p0 = at(V(), I.gun[1]), p1 = at(P, I.gun[0]), aim = _y.copy(e).setY(e.y - 0.16).sub(p1).normalize(), low = way(V(), 0.1, -0.86, 0.5); P.lerpVectors(p0, p1, up); D.lerpVectors(low, aim, up).normalize(); this.square(D, U);
      const side = _x.crossVectors(D, U).normalize(), hold = _z.copy(side).addScaledVector(D, -0.35).normalize();
      R.p.copy(P).addScaledVector(hold, 0.016 * s).addScaledVector(U, -0.02 * s); R.n.copy(hold).negate(); R.f.crossVectors(R.n, U).normalize(); r = R;
      if (up > 0.35) { const ls = _z.copy(side).negate().addScaledVector(U, -0.25).addScaledVector(D, -0.3).normalize(); L.p.copy(P).addScaledVector(ls, 0.034 * s).addScaledVector(U, -0.04 * s).addScaledVector(D, 0.008 * s); L.n.copy(ls).negate(); L.f.crossVectors(U, L.n).normalize(); l = L; } twist = 0.12 * up;
    } else if (this.what === 'lever_rifle') {
      // Up across him, the lever worked twice, and then his eye to the back of the barrel; and it comes down again.
      const up = ease(0, S.rifle[0], t), work = cl((t - S.rifle[0]) / (S.rifle[1] * 2)) * 2, turn = work < 2 && work > 0 ? Math.sin(Math.PI * cl((work % 1) * 1.15)) : 0, t1 = S.rifle[0] + S.rifle[1] * 2, look = ease(t1, t1 + S.rifle[2], t) * (1 - ease(t1 + S.rifle[2] + S.rifle[3], t1 + S.rifle[2] * 2 + S.rifle[3], t)); this.turn = turn;
      at(P, I.port[0]).lerp(at(a, I.eye[0]), look); way(D, ...I.port[1]).lerp(way(_y, ...I.eye[1]), look).normalize(); P.y -= (1 - up) * 0.18; if (away) { P.lerp(at(a, [-0.14, 0.72, 0.3]), away); lean = 0.35 * away; }
      // (Across him it is laid over a little, its lever toward you; at his eye it is upright.)
      way(U, 0, 1, mix(-0.35, 0, look)); this.square(D, U); const side = _x.crossVectors(D, U).normalize(), th = turn * 0.98;
      // (His hand is through the lever and goes down and forward with it, and back.)
      const lever = V(0, 0.0018, -0.1053), c = V(0.013, -0.004, 0.03).sub(lever).applyAxisAngle(_z.set(1, 0, 0), th).add(lever), g = 0.98 - th, put = (out, x, y, z) => out.set(0, 0, 0).addScaledVector(side, x).addScaledVector(U, y).addScaledVector(D, -z);
      R.p.copy(P).add(put(_y, c.x, c.y, c.z).multiplyScalar(s)); R.f.copy(put(_y, -0.1, -Math.cos(g), -Math.sin(g))).normalize(); R.n.copy(put(_y, -0.96, -0.12, -0.2)).normalize(); r = R;
      L.p.copy(P).add(put(_y, 0, 0.008, -0.27).multiplyScalar(s)); L.f.copy(put(_y, 0.78, 0.1, -0.62)).normalize(); L.n.copy(put(_y, 0.1, 1, 0.08)).normalize(); l = L;
      twist = 0.12 + 0.3 * look; this.eyes = look > 0.3 ? [0.62, -0.12] : t < t1 + 0.1 ? [0.18, -0.5] : null; n.dipNeck = 0.18 * look;
    } else if (this.what === 'bottle_opener') {
      // Up, turned over in his fingers to the side with the writing, and held out flat for you to read.
      const up = ease(0, S.opener[0], t), over = ease(S.opener[0], S.opener[1], t), out = ease(S.opener[1], S.opener[2], t) * (1 - away); this.turned = over;
      at(P, I.out[0]).lerp(at(a, I.out[1]), out); P.y -= (1 - up) * 0.22; if (away) P.lerp(at(a, I.coat), away);
      R.f.copy(way(_y, 0.5, 0.05, 0.86)); R.n.copy(way(_y, 0, 1, 0.1 + 0.62 * out)); R.p.copy(P); r = R; this.eyes = t < S.opener[1] + 0.25 ? [-0.1, -0.52] : null; if (away) this.eyes = [-0.2, -0.45];
      // (Its writing reads from where you stand: up it is toward him.)
      U.copy(R.n).addScaledVector(R.f, 0).normalize(); way(D, 0, 0.1, 1); D.addScaledVector(U, -D.dot(U)).normalize();
    } else if (this.what === 'catch_tally') {
      // Open on his left hand; his right takes each page by its edge and lays it over.
      const up = ease(0, 0.5, t), out = this.how === 'out' ? ease(0, 0.6, this.howT) : 0, still = this.how != null; at(P, I.book[0]).lerp(at(a, I.book[1]), out); P.y -= (1 - up) * 0.2; if (away) P.lerp(at(a, I.coat), away);
      way(U, 0, 1, mix(-0.62, 0.15, out)); way(D, 0, 0, 1); this.square(D, U, true); const side = _x.crossVectors(D, U).normalize(); if (!still) this.k += dt / S.page; const v = this.k % 1, go = still ? 0 : ease(0.3, 0.8, v); this.go = go; this.pinch = !still;
      L.p.copy(P).addScaledVector(U, -0.014 * s); L.n.copy(U); L.f.copy(way(_y, -0.55, 0.1, 0.83)).addScaledVector(U, -_y.dot(U)).normalize(); l = L;
      if (!still && t > 0.4) { const an = Math.PI * go, W = 0.095; R.p.copy(P).addScaledVector(side, Math.cos(an) * W * s).addScaledVector(U, (0.02 + Math.sin(an) * W) * s).addScaledVector(D, -0.045 * s); if (v > 0.8 || v < 0.3) { const b = v > 0.8 ? (v - 0.8) / 0.5 : (v + 0.2) / 0.5; R.p.copy(P).addScaledVector(side, mix(-W, W, ease(0, 1, b)) * s).addScaledVector(U, (0.02 + 0.05 * Math.sin(Math.PI * b)) * s).addScaledVector(D, -0.045 * s); } R.f.copy(way(_y, 0.72, -0.3, 0.62)); R.n.copy(way(_y, 0.25, -0.9, 0.1)); r = R; }
      this.eyes = still && !away ? null : [0.04, -0.6]; lean = 0.03;
    }
    if (away > 0.85 && !this.gone) { this.gone = true; if (this.mesh) this.mesh.visible = false; } if (this.how === 'away' && this.howT > I.away) { l = r = null; if (this.howT > I.away + 0.7) { this.end(); return; } }
    n.handsOn(l, r, lean, 'show', twist);
  }
  /** `u` made square to `d` (or the other way about). */
  square(d, u, other = false) { if (other) d.addScaledVector(u, -d.dot(u)).normalize(); else { if (Math.abs(d.y) > 0.98) u.set(Math.sin(this.n.yaw), 0.2, Math.cos(this.n.yaw)); u.addScaledVector(d, -u.dot(d)).normalize(); } }
  /** After the arms are where they are: the thing goes where the hand that has it is, so that it is never in the air by itself. */
  hold() {
    const n = this.n, A = n.reach?.arm; if (!this.what || !A) return; const s = n.scale, two = this.what === 'catch_tally' ? 'l' : 'r', w = A[two].w, G = two === 'l' ? this.L : this.R, m = this.what === 'gun' ? n.gun : this.mesh; if (!m) return; if (this.mesh) m.visible = w > 0.35 && !this.gone;
    // (Where that palm is, against where it was asked to be.)
    const off = n.reach.palm(two, _y).sub(G.p), P = _z.copy(this.at).add(off), side = _x.crossVectors(this.d, this.u).normalize();
    if (this.what === 'gun' || this.what === 'lever_rifle') { _m.makeBasis(side, this.u, _y.copy(this.d).negate()); _q.setFromRotationMatrix(_m); if (this.what === 'gun' && w < 0.98) m.quaternion.slerp(_q, w * w); else m.quaternion.copy(_q); m.position.copy(P); if (this.what === 'lever_rifle') workGun(m, 'lever_rifle', { ...REST, lever: this.turn || 0 }); }
    else if (this.what === 'bottle_opener') { _m.makeBasis(side.negate(), this.u, this.d); m.quaternion.setFromRotationMatrix(_m).multiply(_q.setFromAxisAngle(_y.set(1, 0, 0), Math.PI * (1 - this.turned))); m.position.copy(P).addScaledVector(this.u, (0.022 + 0.035 * Math.sin(Math.PI * this.turned)) * s).addScaledVector(this.R.f, 0.035 * s); }
    else { _m.makeBasis(side, this.u, _y.copy(this.d).negate()); m.quaternion.setFromRotationMatrix(_m); m.position.copy(P); m.userData.page.rotation.z = Math.PI * (this.go || 0); }
    m.scale.setScalar(1); m.updateMatrixWorld(true);
  }
}

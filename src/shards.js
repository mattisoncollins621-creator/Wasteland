// Things that break (D-091; Matt, Dec 18: "Glass objects shatter when thrown at someone or something, same goes for
// plates and mugs"). A bottle, a mug, a plate, a jug or a lantern that loses enough speed in one moment (it met a
// wall, the ground or a person) is gone, and its pieces fly on from where it was: small flat shards in its own
// colours, drawn as one shape many times. Each flies, falls, bounces once and lies where it stops; one that would
// go through a wall stops at it and drops. The oldest go first when there are too many.
//
// Which things break, and what each is made of, is BREAKS (the game's rule: src/area.js asks `breaks(kind)`). What
// a break looks like is here. What it sounds like is src/main.js (the sounds are Matt's own, made with Ludo.ai).
import * as THREE from 'three';

/**
 * lose: how much a thrown thing's movement must change between two frames (m/s) for it to break. A throw is
 *   10 m/s, and one that lands flat on the ground is stopped falling at 5 or so. A thing that was not thrown needs
 *   SHARDS.unthrown times as much: dropped from your pack (5 m/s) or knocked off a table (4) it does not break;
 *   off a roof it does. pieces: how many shards. size: a shard's length (m), smallest and largest.
 * colours: what the shards are (each is one of these, a little lighter or darker). sound: the kind of sound
 *   (public/assets/sounds/sounds.json), and onBody: the kind when it breaks on a person, if that is different.
 * loud: how far the crash carries for those who listen (src/senses.js: a blow is 11, a shout 18).
 * fire: it holds oil, and may start a fire where it breaks (src/fire.js); fireSound: the kind of sound when it does.
 */
export const BREAKS = {
  bottle: { lose: 3.4, pieces: 16, size: [0.026, 0.085], colours: [[0.32, 0.55, 0.4], [0.22, 0.42, 0.3], [0.45, 0.68, 0.52]], sound: 'breakGlass', onBody: 'breakGlassBody', loud: 16 },
  mug: { lose: 3.6, pieces: 10, size: [0.026, 0.08], colours: [[0.5, 0.43, 0.33], [0.42, 0.36, 0.28], [0.66, 0.6, 0.5]], sound: 'breakMug', loud: 13 },
  plate: { lose: 3.2, pieces: 12, size: [0.03, 0.1], colours: [[0.82, 0.78, 0.66], [0.74, 0.7, 0.58], [0.6, 0.55, 0.45]], sound: 'breakPlate', loud: 14 },
  jug: { lose: 3.8, pieces: 16, size: [0.03, 0.11], colours: [[0.62, 0.34, 0.2], [0.52, 0.28, 0.17], [0.72, 0.45, 0.3]], sound: 'breakMug', loud: 14 },
  lantern: { lose: 3.0, pieces: 14, size: [0.026, 0.08], colours: [[0.75, 0.8, 0.74], [0.6, 0.68, 0.62], [0.33, 0.45, 0.38], [0.3, 0.2, 0.14]], sound: 'breakLantern', fire: true, fireSound: 'breakLanternFire', loud: 15 },
  // (A street lamp's panes, or an electric bulb: src/snuff.js. Never a loose thing.)
  lamp: { lose: 99, pieces: 18, size: [0.03, 0.12], colours: [[0.8, 0.82, 0.74], [0.66, 0.7, 0.62], [0.88, 0.86, 0.76]], sound: 'breakGlass', loud: 17 },
  molotov: { lose: 2.6, pieces: 16, size: [0.026, 0.085], colours: [[0.32, 0.55, 0.4], [0.22, 0.42, 0.3], [0.45, 0.68, 0.52]], sound: 'breakGlass', onBody: 'breakGlassBody', fire: true, fireSound: 'fireBomb', loud: 18 },
};
// (What is left of a thing that has burned: charcoal, or ash. Nothing breaks into these: src/blaze.js.)
const BURNT = { charred: { pieces: 16, size: [0.05, 0.17], colours: [[0.055, 0.048, 0.043], [0.09, 0.075, 0.062], [0.032, 0.029, 0.027]] }, ash: { pieces: 6, size: [0.014, 0.036], colours: [[0.12, 0.11, 0.1], [0.05, 0.045, 0.04]] } };
/** What breaking does to a kind of thing, or null: it does not break (a wooden bowl, a candle, a crate). */
export const breaks = (kind) => BREAKS[kind] || null;
/** most: shards lying or flying in a place at once. keep: how much of the thing's own speed its pieces keep.
 *  scatter: the speed each piece is thrown out with besides (m/s, least and most). up: the most of that upwards.
 *  unthrown: how many times harder a thing that was not thrown must be jolted to break (BREAKS.lose). */
export const SHARDS = { most: 150, keep: 0.3, scatter: [0.6, 3.2], up: 2.4, unthrown: 2.2 };

const G = 9.8, rand = (a, b) => a + Math.random() * (b - a);
const _m = new THREE.Matrix4(), _c = new THREE.Color(), _v = new THREE.Vector3(), none = new THREE.Matrix4().makeScale(0, 0, 0);

/**
 * The shards of one place. `api.ground(x, y, z)` gives the floor's height under a point and `api.wall(from, dir,
 * reach)` the first wall along a line ({ dist, normal }): both are set by whoever owns the place (src/main.js).
 */
export function makeShards(scene) {
  // A shard: a thin three-sided slab, stretched differently each time.
  const geo = new THREE.CylinderGeometry(1, 1, 0.16, 3);
  const mesh = new THREE.InstancedMesh(geo, new THREE.MeshPhongMaterial({ flatShading: true, specular: 0x555555, shininess: 40 }), SHARDS.most);
  mesh.frustumCulled = false; mesh.castShadow = false;
  const S = []; let next = 0, moving = 0, broken = 0;
  const wipe = () => { for (let i = 0; i < SHARDS.most; i++) { mesh.setMatrixAt(i, none); mesh.setColorAt(i, _c.setRGB(0.5, 0.5, 0.5)); } mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; S.length = 0; next = 0; mesh.visible = false; moving = 0; };
  wipe(); scene.add(mesh);
  const put = (i) => { const s = S[i]; _m.compose(s.p, s.q, s.sz); mesh.setMatrixAt(i, _m); };
  const api = {
    ground: null, wall: null, land: null, sank: 0,
    /** How many shards are lying or flying, how many are still moving, and how many things have broken here. */
    get count() { return S.filter(Boolean).length; }, get flying() { return moving; }, get broken() { return broken; },
    /**
     * A thing of this kind breaks at `at`, going at `vel` when it met what broke it; its pieces fall to `floor`.
     * Returns how many pieces were thrown (0 when the kind does not break).
     */
    burst(kind, at, vel, floor) {
      const K = BREAKS[kind] || BURNT[kind]; if (!K) return 0;
      broken++;
      mesh.visible = true;                                      // (not drawn at all until something has broken here)
      for (let n = 0; n < K.pieces; n++) {
        const i = next; next = (next + 1) % SHARDS.most;
        const size = rand(...K.size), c = K.colours[Math.floor(Math.random() * K.colours.length)], k = rand(0.82, 1.15);
        const a = rand(0, Math.PI * 2), sp = rand(...SHARDS.scatter);
        const vx = vel.x * SHARDS.keep + Math.cos(a) * sp, vz = vel.z * SHARDS.keep + Math.sin(a) * sp, vy = Math.abs(vel.y) * 0.2 + rand(0.3, SHARDS.up);
        const flat = Math.hypot(vx, vz), hit = api.wall && flat > 0.3 ? api.wall(at, _v.set(vx / flat, 0, vz / flat), 4) : null;
        S[i] = { p: new THREE.Vector3(at.x + rand(-0.03, 0.03), at.y + rand(-0.02, 0.04), at.z + rand(-0.03, 0.03)), v: new THREE.Vector3(vx, vy, vz),
          q: new THREE.Quaternion().setFromAxisAngle(_v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), rand(0, 6.28)),
          spin: new THREE.Quaternion().setFromAxisAngle(_v.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize(), rand(0.2, 0.6)),
          sz: new THREE.Vector3(size * rand(0.5, 1), size * rand(0.5, 1.1), size * rand(0.45, 1)), floor, wall: hit && hit.normal.y < 0.7 ? Math.max(0, hit.dist - size) : null, gone: 0, rest: false, bounced: false };
        mesh.setColorAt(i, _c.setRGB(c[0] * k, c[1] * k, c[2] * k, THREE.SRGBColorSpace));
        put(i); moving++;
      }
      mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
      return K.pieces;
    },
    tick(dt) {
      if (moving <= 0) return;
      moving = 0;
      for (let i = 0; i < S.length; i++) {
        const s = S[i]; if (!s || s.rest) continue;
        s.v.y -= G * dt; const sx = s.v.x * dt, sz = s.v.z * dt; s.p.x += sx; s.p.y += s.v.y * dt; s.p.z += sz; s.q.premultiply(s.spin);
        if (s.wall != null && (s.gone += Math.hypot(sx, sz)) >= s.wall) { s.v.x = s.v.z = 0; s.wall = null; }          // at a wall: it drops from there
        if (s.p.y <= s.floor + 0.012 && s.v.y < 0) {
          // (Off an edge it falls on to what is below; into the water it sinks out of sight, D-108.)
          if (!s.sure && (api.land || api.ground)) { s.sure = true; const L = api.land ? api.land(s.p.x, s.floor + 0.3, s.p.z) : { y: api.ground(s.p.x, s.floor + 0.3, s.p.z) }; s.floor = L.y; s.wet = L.wet; }
          if (s.wet && s.p.y <= s.floor) { api.sank++; s.rest = true; s.sz.setScalar(0); }
          else if (s.p.y <= s.floor + 0.012) {
            s.p.y = s.floor + 0.012;
            if (!s.bounced && s.v.y < -1.2) { s.bounced = true; s.v.y *= -0.3; s.v.x *= 0.5; s.v.z *= 0.5; }
            else {                                                    // it lies flat where it stopped
              s.rest = true; s.q.setFromAxisAngle(_v.set(0, 1, 0), rand(0, 6.28)); s.p.y = s.floor + s.sz.y * 0.09;
            }
          }
        }
        put(i); if (!s.rest) moving++;
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    clear() { wipe(); },
    dispose() { mesh.removeFromParent(); geo.dispose(); mesh.material.dispose(); },
  };
  return api;
}

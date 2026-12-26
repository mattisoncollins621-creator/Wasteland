// Spears that have been fired (phase 4, build C, D-142): one stays where it went in, in a wall, a post, the ground or somebody, and can be pulled out and
// used again (Matt's card, Dec 23). In somebody it goes where they go; it comes out once they are down. One that went into nothing solid is lying about, as
// anything dropped is, and so is every one you leave behind you: nothing of it is lost but what goes into the sea.
import * as THREE from 'three';
import { makeRound, roundLong } from './models/ammo.js';

/** wall, body: metres of it in what it hit; fly: metres a second it is seen to go; reach: metres from which it can be pulled out, and how near your eyes' line has to pass it; most: stuck at once */
export const SPEARS = { wall: 0.11, body: 0.24, fly: 75, reach: 2.1, off: 0.24, most: 8 };
const LONG = roundLong('spears'), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), AHEAD = new THREE.Vector3(0, 0, -1);

/** player; area(); scene; soundAt(kind, at, vol, far); lies(who): whether somebody is down, so that it can be had back. */
export function makeSpears({ player, area, scene, soundAt, lies }) {
  const list = [];
  const api = {
    list, SPEARS,
    /** One has been fired: `met` is what it met (src/area.js `shoot`, with the way it went as `dir`), `from` where it left the gun. */
    fired(met, from) {
      const A = area(), dir = new THREE.Vector3(met.dir.x, met.dir.y, met.dir.z), end = met.point.clone();
      // (Nothing there to go into, or something that gave way: it drops. Into the water: gone.)
      if (!met.who && (met.knocked || met.broke || met.swung || met.dist >= met.range - 0.5)) { const p = end.addScaledVector(dir, -0.35), land = A.landAt?.(p.x, p.y, p.z); if (!met.knocked && !met.broke && land?.wet) { api.lost = (api.lost || 0) + 1; return null; } return lie(p); }
      const obj = makeRound('spears'), at = end.addScaledVector(dir, (met.who ? SPEARS.body : SPEARS.wall) - LONG); obj.castShadow = true; obj.quaternion.setFromUnitVectors(AHEAD, dir); obj.position.copy(at); obj.frustumCulled = false; A.group.add(obj);
      const S = { obj, area: A, who: null, bone: null, in: null, t: 0, way: dir.clone(), at: at.clone(), late: from ? Math.min(0.14, from.distanceTo(end) / SPEARS.fly) : 0, from: from ? from.clone() : null };
      if (met.who) rides(S, met.who); else soundAt('spearStick', met.point, 1, 30);
      list.push(S); if (list.length > SPEARS.most) drop(list[0]); return S;
    },
    /** The one you are looking at and could pull out, or null. */
    near() {
      if (player.held || player.swimming || !area()) return null; const eye = player.camera.position, f = player.forward(new THREE.Vector3()); let best = null, bestD = SPEARS.off;
      for (const S of list) {
        if (S.t < S.late || (S.who && !lies(S.who))) continue; S.obj.updateWorldMatrix(true, false); _a.set(0, 0, 0).applyMatrix4(S.obj.matrixWorld); _b.set(0, 0, -LONG + 0.2).applyMatrix4(S.obj.matrixWorld);
        for (let i = 0; i <= 4; i++) { const p = _a.clone().lerp(_b, i / 4).sub(eye), along = p.dot(f); if (along < 0.1 || along > SPEARS.reach) continue; const off = p.addScaledVector(f, -along).length(); if (off < bestD) { bestD = off; best = S; } }
      }
      return best;
    },
    /** Out it comes, into your pack. */
    pull(S = api.near()) {
      if (!S || !list.includes(S)) return false; const at = S.obj.getWorldPosition(new THREE.Vector3()); gone(S); player.sheet.add('spears', 1); soundAt(S.who ? 'splat' : 'spearPull', at, S.who ? 0.6 : 0.9, 14); api.last = { pulled: true, body: !!S.who }; return at;
    },
    tick(dt) {
      for (const S of [...list]) {
        S.t += dt; if (S.who && (S.who.gone || !S.who.obj.parent)) { drop(S); continue; }
        if (S.bone) {
          S.bone.updateWorldMatrix(true, false); S.bone.matrixWorld.decompose(_a, _q, _s); S.obj.position.copy(S.in.p).applyQuaternion(_q).add(_a); S.obj.quaternion.copy(_q).multiply(S.in.q);
          // (They have come down on it: it is driven on through them, and stands out on the other side.)
          const w = _b.copy(AHEAD).applyQuaternion(S.obj.quaternion); let want = 0; if (lies(S.who) && w.y > 0.08) { const o = S.obj.position; if ((S.asks = (S.asks || 0) - dt) <= 0) { S.asks = 0.3; S.floor = area().floorAt(o.x, S.who.obj.position.y + 0.3, o.z); } want = Math.max(0, Math.min(LONG - 0.1, (S.floor + 0.04 - o.y) / w.y)); }
          S.slid = (S.slid || 0) + (want - (S.slid || 0)) * Math.min(1, dt * 8); if (S.slid > 0.001) S.obj.position.addScaledVector(w, S.slid);
        }
        // (On its way there for the first few frames.)
        if (S.t < S.late && S.from) { const k = S.t / S.late; S.obj.position.lerpVectors(S.from, S.bone ? S.obj.position : S.at, k); } else if (!S.bone) S.obj.position.copy(S.at);
      }
    },
    /** You are leaving here: they come down where they are, and lie there as anything you dropped would. */
    leave() { for (const S of [...list]) drop(S); },
    /** Where each is, for a save: they are lying about when it is loaded. */
    toJSON: () => list.map((S) => S.obj.getWorldPosition(new THREE.Vector3()).toArray().map((x) => Math.round(x * 100) / 100)),
    load(L) { for (const S of [...list]) gone(S); for (const p of L || []) lie(new THREE.Vector3(...p)); },
  };
  /** In somebody: held by whichever of their bones is nearest to where it went in. */
  function rides(S, who) {
    S.who = who; const tip = S.at.clone().addScaledVector(S.way, LONG - SPEARS.body); let near = Infinity; who.obj.updateWorldMatrix(true, true);
    who.obj.traverse((b) => { if (!b.isBone || b.scale.x < 0.01 || /finger|thumb|index|middle|ring|pinky|leaf|end/i.test(b.name)) return; const d = b.getWorldPosition(_a).distanceTo(tip); if (d < near) { near = d; S.bone = b; } });
    if (!S.bone) return; S.bone.matrixWorld.decompose(_a, _q, _s); const inv = _q.clone().invert(); S.in = { p: S.at.clone().sub(_a).applyQuaternion(inv), q: inv.multiply(S.obj.quaternion) };
  }
  function gone(S) { const i = list.indexOf(S); if (i >= 0) list.splice(i, 1); S.obj.removeFromParent(); }
  function drop(S) { const p = S.obj.getWorldPosition(new THREE.Vector3()); gone(S); if (S.area === area()) lie(p); }
  /** One lying about at, or under, `p`. */
  function lie(p) { const A = area(), y = A.floorAt(p.x, p.y, p.z); const d = A.drop('spears', [p.x, Math.max(y, Math.min(p.y, y + 1.2)) + 0.03, p.z]); if (d) api.lying = d; return d; }
  return api;
}

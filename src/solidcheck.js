// The solid rule's check (docs/RULES.md; Matt, Dec 16: "anything that you couldn't just walk through in real life
// is unable to be walked through in the game (such as the posts in front of the pub ... or the porches)").
//
// What is drawn and what is solid are made separately in this game: a building is a picture plus a box the size of
// its walls, so a porch, a post or a step outside that box was a picture with nothing behind it. This compares the
// two for a whole place. It takes points all over everything that is drawn and stands still, and for each one that
// is at body height above a floor you can get to (between a step you'd take without noticing and the top of your
// head), or in the way of a swimmer where the water is deep, asks the physics whether the player's own body could
// be right there. If it could, the thing can be walked (or swum) through. A floor you can get to is one that
// people's paths reach from where the player stands: the ground, a porch, stairs, an upstairs room. The top of a
// roof is not (the navigation mesh covers flat roofs too, but no path leads up to them).
//
// Not checked, because in real life you do pass through or over them:
//   - anything lower than LOW above the floor under it (a kerb, a rug, a doorsill, a coil of rope: you step over it)
//   - anything placed with soft: true (cloth, leaves, hanging nets, reeds), and see-through things that write no depth
//   - people, creatures, loose things you can pick up, and things that swing: they are solid or soft by their
//     own rules (a person or a creature is a solid shape that moves; one lying knocked out or dead is stepped over)
// Used by the smoke test (window.__wl.solid()); it is not loaded in normal play.
import * as THREE from 'three';
import RAPIER from '@dimforge/rapier3d-compat';
import { PLAYER } from './config.js';
import { SWIM } from './player.js';

export const SOLID = { low: 0.25, high: 1.75, step: 0.12, near: 0.07 };

/** Things drawn in `area` that the player can stand inside. Returns [{ name, where, size, at, points, from, to, parts }],
 *  biggest first: `points` is how many sample points of that thing are walk-through, `at` is one of them, `from` and
 *  `to` are how high above the floor they are, and `parts` says where on the thing they are, a square metre at a time.
 *  from: [x, y, z] where the player stands (a place people can walk to). */
export function walkThroughs(area, from) {
  const W = area.world, STILL = RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC;
  const ID = { x: 0, y: 0, z: 0, w: 1 }, DOWN = { x: 0, y: -1, z: 0 };
  const ball = new RAPIER.Ball(SOLID.near), body = new RAPIER.Capsule(PLAYER.halfHeight, PLAYER.radius);
  const skip = new Set([area.blobs, ...area.dynamics.map((d) => d.mesh), ...area.npcs.map((n) => n.obj), ...(area.creatures || []).map((c) => c.obj), ...area.swingers.map((s) => s.obj)]);
  const soft = area.softZones || [], water = area.water;

  // 1. Points on everything drawn that stands still: every corner, and a grid across the bigger triangles.
  const seen = new Map();                                 // rounded place -> [x, y, z, label]
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), p = new THREE.Vector3(), m = new THREE.Matrix4();
  const put = (label) => {
    const k = `${Math.round(p.x * 10)},${Math.round(p.y * 10)},${Math.round(p.z * 10)}`;
    if (!seen.has(k)) seen.set(k, [p.x, p.y, p.z, label]);
  };
  const walk = (o, label) => {
    if (!o.visible || skip.has(o) || o.userData.soft || o.isSkinnedMesh || o.isPoints || o.isLine || o.isSprite) return;
    if (o.name) label = o.name;
    if (o.isMesh) {
      const mat = Array.isArray(o.material) ? o.material[0] : o.material;
      if (mat && mat.depthWrite !== false && mat.visible !== false) {
        const pos = o.geometry.attributes.position, idx = o.geometry.index, n = idx ? idx.count : pos.count;
        const copies = o.isInstancedMesh ? o.count : 1;
        for (let inst = 0; inst < copies; inst++) {
          m.copy(o.matrixWorld);
          if (o.isInstancedMesh) { o.getMatrixAt(inst, _im); m.multiply(_im); }
          for (let i = 0; i < n; i += 3) {
            a.fromBufferAttribute(pos, idx ? idx.getX(i) : i).applyMatrix4(m);
            b.fromBufferAttribute(pos, idx ? idx.getX(i + 1) : i + 1).applyMatrix4(m);
            c.fromBufferAttribute(pos, idx ? idx.getX(i + 2) : i + 2).applyMatrix4(m);
            const div = Math.min(24, Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / SOLID.step)));
            for (let u = 0; u <= div; u++) for (let v = 0; v <= div - u; v++) {
              p.copy(a).multiplyScalar(1 - (u + v) / div).addScaledVector(b, u / div).addScaledVector(c, v / div);
              put(label);
            }
          }
        }
      }
    }
    for (const ch of o.children) walk(ch, label);
  };
  area.group.updateMatrixWorld(true);
  walk(area.group, '');

  // A floor counts if a path leads to it from where the player is (asked once per square metre of floor).
  const start = area.onNav(from[0], from[1], from[2]), paths = new Map();
  const reachable = (q) => {
    const k = `${Math.round(q.x)},${Math.round(q.y * 2)},${Math.round(q.z)}`;
    if (!paths.has(k)) {
      const r = area.query.computePath(start, q), end = r.success && r.path.length ? r.path[r.path.length - 1] : null;
      paths.set(k, !!end && Math.hypot(end.x - q.x, end.y - q.y, end.z - q.z) < 0.5);
    }
    return paths.get(k);
  };

  // 2. Each point: is it part of something solid already, is there a floor under it at body height, and if so can
  //    the player's body stand on that floor right where the point is?
  const placed = area.placed || [];
  const found = new Map();
  for (const [x, y, z, label] of seen.values()) {
    if (soft.some((s) => x > s.min.x - 0.02 && x < s.max.x + 0.02 && y > s.min.y - 0.02 && y < s.max.y + 0.02 && z > s.min.z - 0.02 && z < s.max.z + 0.02)) continue;
    if (W.intersectionWithShape({ x, y, z }, ID, ball, STILL)) continue;
    const hit = W.castRay(new RAPIER.Ray({ x, y, z }, DOWN), 8, true, STILL);
    if (!hit) continue;
    const floor = y - hit.timeOfImpact, reach = PLAYER.halfHeight + PLAYER.radius;
    let stand = null;
    if (water && water.level - floor >= SWIM.float) {
      const swim = water.level + SWIM.eyes - PLAYER.eye;            // deep water: where a swimmer's body is
      if (Math.abs(y - swim) < reach) stand = swim;
    } else if (hit.timeOfImpact >= SOLID.low && hit.timeOfImpact <= SOLID.high) {
      const n = area.query.findClosestPoint({ x, y: floor, z }, { halfExtents: { x: 0.9, y: 0.4, z: 0.9 } });
      if (n.success && Math.hypot(n.point.x - x, n.point.z - z) < 0.9 && Math.abs(n.point.y - floor) < 0.4 && reachable(n.point)) stand = floor + reach + 0.06;
    }
    if (stand === null) continue;
    // The player's body with its middle exactly on the point. (So a sill or a door handle that sticks out of a solid
    // wall by less than the body's radius, 0.3 m, passes: you can't get your middle into it.)
    if (W.intersectionWithShape({ x, y: stand, z }, ID, body, STILL)) continue;
    // Whose point is it: the smallest placed thing it lies inside, or the drawn object's own name.
    let own = null;
    for (const r of placed) if (x >= r.box.min.x - 0.02 && x <= r.box.max.x + 0.02 && y >= r.box.min.y - 0.02 && y <= r.box.max.y + 0.02 && z >= r.box.min.z - 0.02 && z <= r.box.max.z + 0.02 && (!own || r.size < own.size)) own = r;
    const key = own || label || 'unnamed';
    let f = found.get(key);
    if (!f) found.set(key, f = { name: own ? own.name : key, at: [x, y, z], points: 0, from: Infinity, to: -Infinity, where: own ? [own.x, own.z] : [x, z], parts: new Map(), size: own ? own.box.getSize(new THREE.Vector3()).toArray() : [0, 0, 0] });
    f.points++; f.from = Math.min(f.from, hit.timeOfImpact); f.to = Math.max(f.to, hit.timeOfImpact);
    const cell = `${Math.round(x)},${Math.round(z)}`, part = f.parts.get(cell) || [x, x, y, y, z, z, 0];
    part[0] = Math.min(part[0], x); part[1] = Math.max(part[1], x); part[2] = Math.min(part[2], y); part[3] = Math.max(part[3], y);
    part[4] = Math.min(part[4], z); part[5] = Math.max(part[5], z); part[6]++; f.parts.set(cell, part);
    if (hit.timeOfImpact > 0.8 && hit.timeOfImpact < 1.2) f.at = [x, y, z];
  }
  const r2 = (v) => +v.toFixed(2);
  return [...found.values()].sort((u, v) => v.points - u.points)
    .map((f) => ({ name: f.name, where: f.where.map(r2), size: f.size.map(r2), at: f.at.map(r2), points: f.points, from: r2(f.from), to: r2(f.to),
      parts: [...f.parts.values()].sort((u, v) => v[6] - u[6]).map((q) => q.map(r2)) }));     // per square metre: [x0, x1, y0, y1, z0, z1, points]
}
const _im = new THREE.Matrix4();

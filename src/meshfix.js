// Closing holes in the outfits (D-061, Matt: "You can also see through this guy's side"). Some outfits came out of
// the model maker with openings at the hip and waist, where a belt or pouch met the body, so you could see the
// street through a person. At load, each opening below the collar is found (edges with a face on one side only, with
// the copies of a point along texture seams counted as one point) and closed with triangles over it. The triangles
// use copies of the opening's own points, with their skin weights, so they bend with the body like the cloth around
// them. The patch gets its own copies of those points, coloured with the one spot of cloth at the edge of the
// opening (its texture coordinate) and facing out, so it doesn't drag a smear of the texture across the gap. The
// collar's opening (where the head goes) is left alone.
// Since D-064 sleeves that were drawn against a coat are parted from it when the outfit is built, which leaves
// openings of a new kind: long ones down the side of a coat, and half a sleeve's end. Those are closed per limb,
// as a fan when they aren't flat, and a big patch is painted with the picture between its edges, not one spot.
import * as THREE from 'three';

/** The open loops of an indexed geometry: arrays of vertex indices, in order round each opening. */
export function openLoops(geo) {
  const pos = geo.attributes.position, idx = geo.index.array, key = new Map(), weld = new Int32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    const k = `${Math.round(pos.getX(i) * 1e4)},${Math.round(pos.getY(i) * 1e4)},${Math.round(pos.getZ(i) * 1e4)}`;
    if (!key.has(k)) key.set(k, i);
    weld[i] = key.get(k);
  }
  // Directed edges of every face, in welded points; an edge whose reverse is missing is on an opening.
  const dir = new Map();
  for (let f = 0; f < idx.length; f += 3) for (let e = 0; e < 3; e++) {
    const a = weld[idx[f + e]], b = weld[idx[f + (e + 1) % 3]];
    dir.set(a + ',' + b, (dir.get(a + ',' + b) || 0) + 1);
  }
  const next = new Map();                               // a -> [b...] along openings (the face is on the left)
  for (const k of dir.keys()) {
    const [a, b] = k.split(',').map(Number);
    if (!dir.has(b + ',' + a)) { if (!next.has(a)) next.set(a, []); next.get(a).push(b); }
  }
  // Walk the edges, using each once. Where openings touch at one point, the walk comes back to a point already on
  // its path: that closes one loop, which is cut off, and the walk goes on, so every opening comes out as its own loop.
  const loops = [];
  for (const start of next.keys()) {
    while (next.get(start).length) {
      const path = [start], at = new Map([[start, 0]]);
      let cur = start;
      for (let guard = 0; guard < 100000; guard++) {
        const outs = next.get(cur);
        if (!outs || !outs.length) break;                 // an edge with no way on (a fold in the model): give up here
        const nxt = outs.pop();
        if (at.has(nxt)) {
          const i = at.get(nxt), cycle = path.slice(i);
          if (cycle.length >= 3) loops.push(cycle);
          for (const u of path.slice(i + 1)) at.delete(u);
          path.length = i + 1; cur = nxt;
          if (path.length === 1 && !next.get(start).length) break;
        } else { at.set(nxt, path.length); path.push(nxt); cur = nxt; }
      }
    }
  }
  return loops;
}

/** How many edges are still open (a face on one side only) below `belowTop` metres under the top. */
export function openEdgesBelow(geo, belowTop = 0.15) {
  geo.computeBoundingBox();
  const top = geo.boundingBox.max.y, pos = geo.attributes.position;
  return openLoops(geo).reduce((n, l) => n + (l.reduce((s, i) => s + pos.getY(i), 0) / l.length < top - belowTop ? l.length : 0), 0);
}

const CLOSES = 0.7;      // a stretch of edge is closed if its ends are nearer than this share of its length (a half circle: 0.64)
const BIG_PATCH = 0.07;  // metres from middle to edge: a patch bigger than this is painted from the picture, not one spot

/** Close every opening whose middle is more than `belowTop` metres under the top of the geometry. Returns how many.
 *  group (optional): a number per point saying which limb it moves with (0 the body, 1 and 2 the arms). An opening
 *  whose edge runs over both an arm and the body (a sleeve that was parted from the coat it touched) is closed as
 *  separate pieces, one per stretch of edge on the same limb, so no web of cloth is strung between arm and body. */
export function fillHoles(geo, belowTop = 0.15, group = null) {
  geo.computeBoundingBox();
  const top = geo.boundingBox.max.y, pos = geo.attributes.position, add = [], copies = [];   // copies: [source vertex, uv from, normal, own position, own uv]
  let filled = 0; const info = [];
  const loops = [];
  for (const loop of openLoops(geo)) {
    const g0 = group ? group[loop[0]] : 0;
    if (!group || loop.every((i) => group[i] === g0)) { loops.push(loop); continue; }
    // Start at a change of limb, then cut the loop into its stretches.
    let s = 0; while (group[loop[s]] === group[loop[(s + loop.length - 1) % loop.length]]) s++;
    const turned = loop.slice(s).concat(loop.slice(0, s));
    for (let a = 0; a < turned.length;) {
      let b = a; while (b < turned.length && group[turned[b]] === group[turned[a]]) b++;
      // A stretch is closed only if it comes most of the way round (a ring cut once, or the half of a sleeve's end that
      // stood clear of the coat): a long, nearly straight stretch would get a fin across it.
      if (b - a >= 3) {
        const run = turned.slice(a, b), p = (i) => new THREE.Vector3().fromBufferAttribute(pos, i);
        let len = 0; for (let k = 1; k < run.length; k++) len += p(run[k]).distanceTo(p(run[k - 1]));
        if (p(run[0]).distanceTo(p(run[run.length - 1])) < CLOSES * len) loops.push(run);
      }
      a = b;
    }
  }
  for (const loop of loops) {
    const pts = loop.map((i) => new THREE.Vector3().fromBufferAttribute(pos, i));
    const c = pts.reduce((s, p) => s.add(p), new THREE.Vector3()).multiplyScalar(1 / pts.length);
    if (c.y > top - belowTop) continue;                   // the collar: the head covers it
    // Lay the opening flat on its own best plane (Newell's normal) and cut it into triangles there.
    const n = new THREE.Vector3();
    for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; n.x += (p.y - q.y) * (p.z + q.z); n.y += (p.z - q.z) * (p.x + q.x); n.z += (p.x - q.x) * (p.y + q.y); }
    n.normalize();
    const u = new THREE.Vector3(1, 0, 0); if (Math.abs(u.dot(n)) > 0.9) u.set(0, 1, 0);
    u.sub(n.clone().multiplyScalar(u.dot(n))).normalize();
    const w = new THREE.Vector3().crossVectors(n, u);
    const flat = pts.map((p) => new THREE.Vector2(p.clone().sub(c).dot(u), p.clone().sub(c).dot(w)));
    // An opening that doesn't lie flat (a tear along the side of a coat) is closed as a fan round its own middle,
    // which follows its shape; cut flat, it would stick out of the body as a fin.
    let off = 0, size = 0;
    for (const p of pts) { off = Math.max(off, Math.abs(p.clone().sub(c).dot(n))); size = Math.max(size, p.distanceTo(c)); }
    const fan = off > 0.15 * size;
    const tris = fan ? pts.map((_, i) => [i, (i + 1) % pts.length, pts.length]) : THREE.ShapeUtils.triangulateShape(flat, []);
    info.push({ points: loop.length, tris: tris.length, at: [c.x, c.y, c.z].map((v) => +v.toFixed(2)) });
    // The edges run with the body's faces on their left, so the patch must run the other way round to face out.
    const ccw = !THREE.ShapeUtils.isClockWise(flat);
    const out = ccw ? n.clone().negate() : n.clone();          // the patch's outward face (opposite way round to the edges)
    const base = pos.count + copies.length;
    // Paint. A small patch (a cuff, a trouser hem) takes one spot of the picture. A big one (the side of a coat where
    // a forearm drawn against it was taken away) would be a flat slab of whatever that one spot was, often the dark
    // outline at the picture's edge: it is painted instead with the picture that lies between its own edges. The
    // front and back pictures sit side by side in the texture (u under and over 0.5, same x in both), so the edge
    // points on the other picture are moved across to the one most of the edge lies on.
    const uvAttr = geo.attributes.uv; let own = null;
    if (uvAttr && size > BIG_PATCH) {
      const us = loop.map((i) => uvAttr.getX(i)), back = us.filter((x) => x >= 0.5).length > us.length / 2;
      own = loop.map((i, j) => [us[j] + (back === (us[j] >= 0.5) ? 0 : back ? 0.5 : -0.5), uvAttr.getY(i)]);
    }
    loop.forEach((v, j) => copies.push([v, loop[0], out, null, own && own[j]]));
    if (fan) {            // the middle point: tied to the bones of the edge point nearest it
      let near = 0; pts.forEach((p, i) => { if (p.distanceTo(c) < pts[near].distanceTo(c)) near = i; });
      const mid = own && own.reduce((s, q) => [s[0] + q[0] / own.length, s[1] + q[1] / own.length], [0, 0]);
      copies.push([loop[near], loop[0], out, c, mid]); pts.push(c);
    }
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    if (fan) {
      // A fan follows a bent edge (the rim of half a sleeve), so no one direction is "out" for all of it. Each of its
      // triangles runs the opposite way to the edge it closes, which is what makes a surface face the same way as
      // its neighbour, and each point is lit by the triangles that meet at it.
      const nrm = pts.map(() => new THREE.Vector3());
      for (const [a, b, d] of tris) {
        add.push(base + b, base + a, base + d);
        e1.subVectors(pts[a], pts[b]); e2.subVectors(pts[d], pts[b]); e1.cross(e2);
        nrm[a].add(e1); nrm[b].add(e1); nrm[d].add(e1);
      }
      nrm.forEach((v, j) => { if (v.lengthSq() > 0) copies[base - pos.count + j][2] = v.normalize(); });
    } else {
      // Each triangle is turned to face outward (checked against `out`: the cutter's own winding can't be relied on).
      for (const [a, b, d] of tris) {
        e1.subVectors(pts[b], pts[a]); e2.subVectors(pts[d], pts[a]);
        if (e1.cross(e2).dot(out) >= 0) add.push(base + a, base + b, base + d); else add.push(base + a, base + d, base + b);
      }
    }
    filled++;
  }
  if (add.length) {
    // The patch's own points: every attribute copied from the opening's points, then one texture spot and its normal.
    const total = pos.count + copies.length;
    for (const [name, attr] of Object.entries(geo.attributes)) {
      const k = attr.itemSize, arr = new attr.array.constructor(total * k);
      arr.set(attr.array.subarray(0, pos.count * k));
      copies.forEach(([src, uvFrom, nrm, at, ownUv], j) => {
        const from = name === 'uv' ? uvFrom : src;
        for (let c = 0; c < k; c++) arr[(pos.count + j) * k + c] = attr.array[from * k + c];

        if (name === 'position' && at) { arr[(pos.count + j) * 3] = at.x; arr[(pos.count + j) * 3 + 1] = at.y; arr[(pos.count + j) * 3 + 2] = at.z; }
        if (name === 'normal') { arr[(pos.count + j) * 3] = nrm.x; arr[(pos.count + j) * 3 + 1] = nrm.y; arr[(pos.count + j) * 3 + 2] = nrm.z; }
      });
      geo.setAttribute(name, new THREE.BufferAttribute(arr, k, attr.normalized));
      if (name === 'uv') copies.forEach((cp, j) => { if (cp[4]) geo.attributes.uv.setXY(pos.count + j, cp[4][0], cp[4][1]); });
    }
    const old = geo.index.array, arr = new (total < 65536 ? Uint16Array : Uint32Array)(old.length + add.length);
    arr.set(old); arr.set(add, old.length);
    geo.setIndex(new THREE.BufferAttribute(arr, 1));
  }
  fillHoles.last = info;
  return filled;
}

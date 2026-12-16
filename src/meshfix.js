// Closing holes in the outfits (D-061, Matt: "You can also see through this guy's side"). Some outfits came out of
// the model maker with openings at the hip and waist, where a belt or pouch met the body, so you could see the
// street through a person. At load, each opening below the collar is found (edges with a face on one side only, with
// the copies of a point along texture seams counted as one point) and closed with triangles over it. The triangles
// use copies of the opening's own points, with their skin weights, so they bend with the body like the cloth around
// them. The patch gets its own copies of those points, coloured with the one spot of cloth at the edge of the
// opening (its texture coordinate) and facing out, so it doesn't drag a smear of the texture across the gap. The
// collar's opening (where the head goes) is left alone.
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

/** Close every opening whose middle is more than `belowTop` metres under the top of the geometry. Returns how many. */
export function fillHoles(geo, belowTop = 0.15) {
  geo.computeBoundingBox();
  const top = geo.boundingBox.max.y, pos = geo.attributes.position, add = [], copies = [];   // copies: [source vertex, uv from, normal]
  let filled = 0; const info = [];
  for (const loop of openLoops(geo)) {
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
    const tris = THREE.ShapeUtils.triangulateShape(flat, []);
    info.push({ points: loop.length, tris: tris.length, at: [c.x, c.y, c.z].map((v) => +v.toFixed(2)) });
    // The edges run with the body's faces on their left, so the patch must run the other way round to face out.
    const ccw = !THREE.ShapeUtils.isClockWise(flat);
    const out = ccw ? n.clone().negate() : n.clone();          // the patch's outward face (opposite way round to the edges)
    const base = pos.count + copies.length;
    for (const v of loop) copies.push([v, loop[0], out]);
    // Each triangle is turned to face outward (checked against `out`: the cutter's own winding can't be relied on).
    const e1 = new THREE.Vector3(), e2 = new THREE.Vector3();
    for (const [a, b, d] of tris) {
      e1.subVectors(pts[b], pts[a]); e2.subVectors(pts[d], pts[a]);
      if (e1.cross(e2).dot(out) >= 0) add.push(base + a, base + b, base + d); else add.push(base + a, base + d, base + b);
    }
    filled++;
  }
  if (add.length) {
    // The patch's own points: every attribute copied from the opening's points, then one texture spot and its normal.
    const total = pos.count + copies.length;
    for (const [name, attr] of Object.entries(geo.attributes)) {
      const k = attr.itemSize, arr = new attr.array.constructor(total * k);
      arr.set(attr.array.subarray(0, pos.count * k));
      copies.forEach(([src, uvFrom, nrm], j) => {
        const from = name === 'uv' ? uvFrom : src;
        for (let c = 0; c < k; c++) arr[(pos.count + j) * k + c] = attr.array[from * k + c];
        if (name === 'normal') { arr[(pos.count + j) * 3] = nrm.x; arr[(pos.count + j) * 3 + 1] = nrm.y; arr[(pos.count + j) * 3 + 2] = nrm.z; }
      });
      geo.setAttribute(name, new THREE.BufferAttribute(arr, k, attr.normalized));
    }
    const old = geo.index.array, arr = new (total < 65536 ? Uint16Array : Uint32Array)(old.length + add.length);
    arr.set(old); arr.set(add, old.length);
    geo.setIndex(new THREE.BufferAttribute(arr, 1));
  }
  fillHoles.last = info;
  return filled;
}

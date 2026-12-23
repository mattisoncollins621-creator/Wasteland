// The water of a place, for people in it (phase 4, build 2, D-125): where there is room to swim, the way from any of
// it to the nearest way out (a ladder, or where the beach is shallow enough to stand up), and the brinks: the places
// at an edge people walk on with water under it, that somebody alight can jump from.
//
// Nothing here knows this pier or this beach: it is worked out once from what is solid in the place, its ladders and
// the walking map, so a new place (phase 5's real town) needs nothing of its own. It is worked out for the still
// water's level: when the tides come, a level that has moved far enough is a new map (`new WaterMap(area)`).
import RAPIER from '@dimforge/rapier3d-compat';
import { ladderInfo } from './ladders.js';

/**
 * cell     metres between the points of the map
 * room     a swimmer needs a round space of this radius, from `deep` to `high` metres under the surface
 * stand    how far under the surface the ground is where somebody swimming in gets their feet on it [least, most]
 * off      metres out from a ladder's wall that somebody swims to before they take hold of it
 * climb    what a ladder costs beside swimming on (metres of swimming): the beach is the easier way out
 * brink    an edge to jump from: metres from the walking map to the water [least, most], and how far up it is [least, most]
 * apart    metres between one brink and the next
 */
export const WATERMAP = { cell: 0.6, room: 0.3, deep: 0.85, high: 0.12, stand: [1.15, 1.5], off: 0.95, climb: 2.5, brink: [0.3, 1.5], up: [0.5, 3.2], apart: 1.6 };

const FIXED = () => RAPIER.QueryFilterFlags.EXCLUDE_KINEMATIC | RAPIER.QueryFilterFlags.EXCLUDE_DYNAMIC | RAPIER.QueryFilterFlags.EXCLUDE_SENSORS;

export class WaterMap {
  constructor(area) {
    const t0 = performance.now(), W = area.water, G = WATERMAP, [x0, z0, x1, z1] = W.bounds;
    this.area = area; this.level = W.level; this.x0 = x0; this.z0 = z0;
    this.nx = Math.floor((x1 - x0) / G.cell) + 1; this.nz = Math.floor((z1 - z0) / G.cell) + 1;
    const N = this.nx * this.nz, half = (G.deep - G.high) / 2, shape = new RAPIER.Cylinder(half, G.room), turn = { x: 0, y: 0, z: 0, w: 1 }, only = FIXED();
    this.free = new Uint8Array(N); this.next = new Int32Array(N).fill(-1); this.exit = new Int16Array(N).fill(-1); this.far = new Float64Array(N).fill(Infinity);
    for (let i = 0; i < N; i++) { const p = this.at(i); if (!area.world.intersectionWithShape({ x: p.x, y: this.level - G.high - half, z: p.z }, turn, shape, only)) this.free[i] = 1; }
    this.exits = []; this.route(); this.findBrinks();
    this.ms = performance.now() - t0;
  }
  at(i) { return { x: this.x0 + (i % this.nx) * WATERMAP.cell, z: this.z0 + Math.floor(i / this.nx) * WATERMAP.cell }; }
  /** The point of the map at (x, z), or -1 outside it. */
  index(x, z) { const i = Math.round((x - this.x0) / WATERMAP.cell), j = Math.round((z - this.z0) / WATERMAP.cell); return i < 0 || j < 0 || i >= this.nx || j >= this.nz ? -1 : j * this.nx + i; }
  /** The nearest point with room to swim and a way out from it, no more than `most` metres off; -1 if there is none. */
  near(x, z, most = 3) {
    const c = this.index(x, z); if (c >= 0 && this.next[c] !== -1) return c;
    let best = -1, bd = most; const r = Math.ceil(most / WATERMAP.cell), ci = Math.round((x - this.x0) / WATERMAP.cell), cj = Math.round((z - this.z0) / WATERMAP.cell);
    for (let j = Math.max(0, cj - r); j <= Math.min(this.nz - 1, cj + r); j++) for (let i = Math.max(0, ci - r); i <= Math.min(this.nx - 1, ci + r); i++) {
      const k = j * this.nx + i; if (this.next[k] === -1) continue;
      const p = this.at(k), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = k; }
    }
    return best;
  }
  /** Every point's way out: the shortest swim to a ladder or to where the ground comes up, spread out from the ways out. */
  route() {
    const G = WATERMAP, A = this.area, heap = [];
    const push = (d, i) => { let k = heap.length; heap.push([d, i]); while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let k = 0; for (;;) { let s = k; for (const c of [2 * k + 1, 2 * k + 2]) if (c < heap.length && heap[c][0] < heap[s][0]) s = c; if (s === k) break; [heap[s], heap[k]] = [heap[k], heap[s]]; k = s; } } return top; };
    const start = (i, cost, E) => { if (cost >= this.far[i]) return; this.far[i] = cost; this.next[i] = i; this.exit[i] = E; push(cost, i); };
    for (const L of A.water.ladders || []) {
      const I = ladderInfo(L); if (I.low > this.level - 0.25 || L.top < this.level + 0.3) continue;            // (it does not reach the water, or is under it)
      const x = L.x + I.nx * G.off, z = L.z + I.nz * G.off; let best = -1, bd = 1.0;
      for (let i = 0; i < this.free.length; i++) if (this.free[i]) { const p = this.at(i), d = Math.hypot(p.x - x, p.z - z); if (d < bd) { bd = d; best = i; } }
      if (best < 0) continue;
      this.exits.push({ kind: 'ladder', L, I, x, z, by: null }); start(best, G.climb, this.exits.length - 1);
    }
    // (Where the walking map lies under water no deeper than somebody can stand up in.)
    if (A.query) {
      const mid = (G.stand[0] + G.stand[1]) / 2, tall = (G.stand[1] - G.stand[0]) / 2; let E = -1;
      for (let i = 0; i < this.free.length; i++) {
        if (!this.free[i]) continue;
        const p = this.at(i), r = A.query.findClosestPoint({ x: p.x, y: this.level - mid, z: p.z }, { halfExtents: { x: 0.25, y: tall, z: 0.25 } });
        if (!r.success || Math.hypot(r.point.x - p.x, r.point.z - p.z) > 0.3) continue;
        const deep = this.level - r.point.y; if (deep < G.stand[0] || deep > G.stand[1]) continue;
        if (E < 0) { this.exits.push({ kind: 'beach' }); E = this.exits.length - 1; }
        start(i, 0, E);
      }
    }
    const C = G.cell, D = C * Math.SQRT2, nx = this.nx, nz = this.nz;
    while (heap.length) {
      const [d, i] = pop(); if (d > this.far[i]) continue;
      const a = i % nx, b = Math.floor(i / nx);
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const x = a + di, z = b + dj; if (x < 0 || z < 0 || x >= nx || z >= nz) continue;
        const k = z * nx + x; if (!this.free[k]) continue;
        if (di && dj && (!this.free[b * nx + x] || !this.free[z * nx + a])) continue;        // (not round a corner through the corner)
        const c = d + (di && dj ? D : C); if (c >= this.far[k] - 1e-6) continue;
        this.far[k] = c; this.next[k] = i; this.exit[k] = this.exit[i]; push(c, k);
      }
    }
  }
  /** Whether a straight swim from one point to another has room all the way. */
  clear(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(d / (WATERMAP.cell * 0.5)));
    for (let k = 0; k <= n; k++) { const i = this.index(ax + (bx - ax) * k / n, az + (bz - az) * k / n); if (i < 0 || !this.free[i]) return false; }
    return true;
  }
  /** From (x, z): the point to swim at next (as far along the way out as can be swum straight to), the way out it leads
   *  to, and how many metres off that is. Null where there is no way out at all. */
  way(x, z, look = 7) {
    let i = this.near(x, z); if (i < 0) return null;
    const E = this.exits[this.exit[i]], far = this.far[i]; let to = i;
    for (let k = 0; k < look && this.next[i] !== i; k++) { i = this.next[i]; const p = this.at(i); if (k > 0 && !this.clear(x, z, p.x, p.z)) break; to = i; }
    return { ...this.at(to), exit: E, far, last: this.next[to] === to };
  }
  /** The edges of the walking map with open water just beyond and below them. */
  findBrinks() {
    const G = WATERMAP, A = this.area, out = this.brinks = []; if (!A.query) return;
    const mid = (G.up[0] + G.up[1]) / 2, tall = (G.up[1] - G.up[0]) / 2;
    for (let i = 0; i < this.free.length; i++) {
      if (!this.free[i] || this.next[i] === -1) continue;
      const p = this.at(i), r = A.query.findClosestPoint({ x: p.x, y: this.level + mid, z: p.z }, { halfExtents: { x: G.brink[1], y: tall, z: G.brink[1] } });
      if (!r.success) continue;
      const q = r.point, dx = p.x - q.x, dz = p.z - q.z, d = Math.hypot(dx, dz); if (d < G.brink[0] || d > G.brink[1] || q.y - this.level < G.up[0]) continue;
      if (out.some((b) => Math.hypot(b.x - q.x, b.z - q.z) < G.apart)) continue;
      const ux = dx / d, uz = dz / d, far = A.landAt(q.x + ux * 1.7, q.y, q.z + uz * 1.7), k = this.index(q.x + ux * 1.9, q.z + uz * 1.9);
      if (!far.wet || q.y - far.y < G.up[0] || k < 0 || !this.free[k]) continue;
      if (A.world.castRay(new RAPIER.Ray({ x: q.x, y: q.y + 0.5, z: q.z }, { x: ux, y: 0, z: uz }), 1.8, true, FIXED())) continue;      // (a bollard, a stack of cargo in the way)
      out.push({ x: q.x, y: q.y, z: q.z, ux, uz });
    }
  }
}

/**
 * The edge of the ground with open water under it that somebody at `p` (their feet) meets within `far` metres going
 * (ux, uz), with nothing solid in between: { d: metres to it, x, z: a little way out beyond it, drop }, or null.
 */
export function brinkAlong(area, p, ux, uz, far) {
  const W = area.water; if (!W) return null;
  const cast = (x, y, z, dx, dy, dz, len) => area.world.castRay(new RAPIER.Ray({ x, y, z }, { x: dx, y: dy, z: dz }), len, true, FIXED());
  for (let d = 0.1; d <= far + 1e-6; d += 0.1) {
    const x = p.x + ux * d, z = p.z + uz * d;
    if (cast(x, p.y + 0.4, z, 0, -1, 0, 0.9)) continue;                      // (floor under them still)
    const ox = x + ux * 0.45, oz = z + uz * 0.45, L = area.landAt(ox, p.y, oz);
    if (!L.wet || p.y - L.y < 0.4) return null;
    for (const h of [0.3, 0.95]) if (cast(p.x, p.y + h, p.z, ux, 0, uz, d + 0.45)) return null;
    return { d, x: ox, z: oz, drop: p.y - L.y };
  }
  return null;
}

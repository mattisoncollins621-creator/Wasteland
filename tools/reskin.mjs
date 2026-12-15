// Wraps a front + back character picture onto a rigged base body (Quaternius Universal Base Characters).
// Each body part takes its colours from the matching part of the picture: arms from the picture's arms
// (whatever angle they are held at), trunk and legs row by row. The body keeps its own skeleton.
// Usage: node tools/reskin.mjs <base.gltf> <dir with atlas.jpg + landmarks.json> <out.glb> [keep ratio, e.g. 0.4]
import { NodeIO } from '@gltf-transform/core';
import { prune, weld, simplify } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'node:fs';

const [base, picDir, out, ratioArg] = process.argv.slice(2);
const ratio = ratioArg ? +ratioArg : 1;
const L = JSON.parse(fs.readFileSync(`${picDir}/landmarks.json`, 'utf8'));
const io = new NodeIO();
const doc = await io.read(base);
const root = doc.getRoot();

for (const node of root.listNodes()) if (node.getName() === 'Eyebrows') { node.getMesh()?.dispose(); node.dispose(); }
for (const prim of root.listMeshes().flatMap((m) => m.listPrimitives())) {
  for (const sem of prim.listSemantics()) if (!['POSITION', 'NORMAL', 'JOINTS_0', 'WEIGHTS_0'].includes(sem)) prim.setAttribute(sem, null);
}
await doc.transform(weld());
if (ratio < 1) { await MeshoptSimplifier.ready; await doc.transform(simplify({ simplifier: MeshoptSimplifier, ratio, error: 0.004, lockBorder: false })); }

// ---- the body: joints and which part each bone belongs to ----
const skin = root.listSkins()[0];
const joints = skin.listJoints();
const J = Object.fromEntries(joints.map((n) => [n.getName(), n.getWorldTranslation()]));
const part = (name) => {
  if (/^(upperarm)_([lr])$/.test(name)) return 'upper_' + name.at(-1);
  if (/^lowerarm_([lr])$/.test(name)) return 'lower_' + name.at(-1);
  if (/^(hand|index|middle|pinky|ring|thumb)/.test(name)) return 'hand_' + name.at(-1);
  if (/^(thigh|calf|foot|ball)/.test(name)) return 'leg_' + name.at(-1);
  return 'trunk';
};
const jointPart = joints.map((n) => part(n.getName()));
const bodyPrims = root.listMeshes().flatMap((m) => m.listPrimitives());
const all = [];                                    // every vertex: position, weights by part
for (const prim of bodyPrims) {
  const P = prim.getAttribute('POSITION'), JN = prim.getAttribute('JOINTS_0'), WT = prim.getAttribute('WEIGHTS_0');
  for (let i = 0; i < P.getCount(); i++) {
    const p = P.getElement(i, []), jn = JN.getElement(i, []), wt = WT.getElement(i, []);
    const w = {};
    for (let k = 0; k < 4; k++) if (wt[k] > 0) w[jointPart[jn[k]]] = (w[jointPart[jn[k]]] || 0) + wt[k];
    const main = Object.entries(w).sort((a, b) => b[1] - a[1])[0][0];
    all.push({ p, w, main });
  }
}
const Hb = Math.max(...all.map((v) => v.p[1]));

// ---- row profiles of the body (centre and half-width per 1 cm, front view) ----
function profile(filter) {
  const n = Math.ceil(Hb * 100) + 1, lo = new Array(n).fill(Infinity), hi = new Array(n).fill(-Infinity);
  for (const v of all) if (filter(v)) { const r = Math.round(v.p[1] * 100); lo[r] = Math.min(lo[r], v.p[0]); hi[r] = Math.max(hi[r], v.p[0]); }
  const rows = lo.map((l, r) => (isFinite(l) ? [(l + hi[r]) / 2, Math.max((hi[r] - l) / 2, 0.01)] : null));
  for (let r = 0; r < n; r++) if (!rows[r]) {                 // fill gaps from the nearest measured rows
    let a = r, b = r; while (a >= 0 && !rows[a]) a--; while (b < n && !rows[b]) b++;
    rows[r] = rows[a] || rows[b] ? (a < 0 ? rows[b] : b >= n ? rows[a] : rows[a].map((x, i) => x + (rows[b][i] - x) * (r - a) / (b - a))) : [0, 0.1];
  }
  return (y) => rows[Math.max(0, Math.min(n - 1, Math.round(y * 100)))];
}
const bodyTrunk = profile((v) => v.main === 'trunk' || v.main.startsWith('leg'));   // below the hips, the coat spans both legs
const bodyLeg = { l: profile((v) => v.main === 'leg_l'), r: profile((v) => v.main === 'leg_r') };

// ---- the picture, converted to metres at the body's height ----
const s = Hb / L.H;
const toM = ([px, py]) => [(px - L.W / 2) * s, (L.H - py) * s];
const picRow = (rows, y) => {
  let r = Math.max(0, Math.min(L.H - 1, Math.round(L.H - y / s)));
  for (let k = 0; k < L.H && !rows[r]; k++) r += r < L.H / 2 ? 1 : -1;
  return [(rows[r][0] - L.W / 2) * s, rows[r][1] * s];
};
// Heights that line up: floor, hips, shoulders, chin, crown.
const shoulderP = (toM(L.arms.l.S)[1] + toM(L.arms.r.S)[1]) / 2;
const knotsB = [0, J.thigh_l[1], J.upperarm_l[1], J.Head[1], Hb];
const knotsP = [0, J.thigh_l[1], shoulderP, toM([0, L.collar])[1], Hb];
const ymap = (y) => {
  for (let i = 1; i < knotsB.length; i++) if (y <= knotsB[i] || i === knotsB.length - 1) {
    const t = (y - knotsB[i - 1]) / (knotsB[i] - knotsB[i - 1]);
    return knotsP[i - 1] + t * (knotsP[i] - knotsP[i - 1]);
  }
};
const rowMap = (bodyProf, picRows) => ([x, y]) => {
  const y2 = ymap(y), [cb, hb] = bodyProf(y), [cp, hp] = picRow(picRows, y2);
  const f = Math.max(-0.95, Math.min(0.95, (x - cb) / hb));     // stay inside the picture's outline
  return [cp + f * hp, y2];
};
// Arms: each segment of the body's arm maps onto the same segment of the picture's arm.
function segMap(A, B, A2, B2, k, halfWidth) {
  const ux = B[0] - A[0], uy = B[1] - A[1], len = Math.hypot(ux, uy), u = [ux / len, uy / len], n = [-u[1], u[0]];
  const vx = B2[0] - A2[0], vy = B2[1] - A2[1], len2 = Math.hypot(vx, vy), n2 = [-vy / len2, vx / len2];
  return ([x, y]) => {
    const t = ((x - A[0]) * u[0] + (y - A[1]) * u[1]) / len;
    const d = Math.max(-0.95 * halfWidth, Math.min(0.95 * halfWidth, ((x - A[0]) * n[0] + (y - A[1]) * n[1]) * k));
    return [A2[0] + t * vx + d * n2[0], A2[1] + t * vy + d * n2[1]];
  };
}
const width = (partName, A, B) => {
  const ux = B[0] - A[0], uy = B[1] - A[1], len = Math.hypot(ux, uy);
  const d = all.filter((v) => v.main === partName).map((v) => Math.abs(((v.p[0] - A[0]) * -uy + (v.p[1] - A[1]) * ux) / len)).sort((a, b) => a - b);
  return 2 * d[Math.floor(d.length / 2)];
};
const maps = { trunk: rowMap(bodyTrunk, L.trunk) };
for (const side of ['l', 'r']) {
  const a = L.arms[side], S = toM(a.S), E = toM(a.E), Wr = toM(a.W), T = toM(a.T);
  const bS = J['upperarm_' + side], bE = J['lowerarm_' + side], bW = J['hand_' + side], bT = J['middle_04_leaf_' + side];
  maps['upper_' + side] = segMap(bS, bE, S, E, a.w_upper * s / width('upper_' + side, bS, bE), a.w_upper * s / 2);
  maps['lower_' + side] = segMap(bE, bW, E, Wr, a.w_lower * s / width('lower_' + side, bE, bW), a.w_lower * s / 2);
  maps['hand_' + side] = segMap(bW, bT, Wr, T, a.w_hand * s / width('hand_' + side, bW, bT), a.w_hand * s / 2);
  maps['leg_' + side] = rowMap(bodyLeg[side], L['leg_' + side]);
}
const mapVertex = (v) => {
  let x = 0, y = 0;
  for (const [pn, w] of Object.entries(v.w)) { const [mx, my] = maps[pn]([v.p[0], v.p[1]]); x += w * mx; y += w * my; }
  return [x, y];
};
const uvOf = ([x, y], side) => [((x / (L.W * s)) + 0.5) * 0.5 + 0.5 * side, 1 - y / Hb];

// ---- rebuild each primitive: every triangle picks the front or back picture by which way it faces ----
let offset = 0, triCount = 0;
for (const prim of bodyPrims) {
  const P = prim.getAttribute('POSITION'), idx = prim.getIndices(), n = P.getCount();
  const mapped = Array.from({ length: n }, (_, i) => mapVertex(all[offset + i]));
  offset += n;
  const ia = idx.getArray(), key = new Map(), src = [], uv = [], outIdx = [];
  const a = [], b = [], c = [];
  for (let t = 0; t < ia.length; t += 3) {
    P.getElement(ia[t], a); P.getElement(ia[t + 1], b); P.getElement(ia[t + 2], c);
    const nz = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    const side = nz >= 0 ? 0 : 1;
    for (let k = 0; k < 3; k++) {
      const v = ia[t + k], kk = v * 2 + side;
      if (!key.has(kk)) { key.set(kk, src.length); src.push(v); uv.push(...uvOf(mapped[v], side)); }
      outIdx.push(key.get(kk));
    }
  }
  triCount += ia.length / 3;
  for (const sem of prim.listSemantics()) {
    const acc = prim.getAttribute(sem), size = acc.getElementSize(), arr = acc.getArray();
    const outArr = new arr.constructor(src.length * size);
    src.forEach((v, i) => { for (let k = 0; k < size; k++) outArr[i * size + k] = arr[v * size + k]; });
    acc.setArray(outArr);
  }
  prim.setAttribute('TEXCOORD_0', doc.createAccessor().setType('VEC2').setArray(new Float32Array(uv)).setBuffer(root.listBuffers()[0]));
  idx.setArray(src.length > 65535 ? new Uint32Array(outIdx) : new Uint16Array(outIdx));
}

const tex = doc.createTexture('picture').setImage(fs.readFileSync(`${picDir}/atlas.jpg`)).setMimeType('image/jpeg');
const mat = doc.createMaterial('picture').setBaseColorTexture(tex).setRoughnessFactor(1).setMetallicFactor(0);
for (const prim of bodyPrims) prim.setMaterial(mat);
await doc.transform(prune());
for (const b of root.listBuffers().slice(1)) b.dispose();
await io.write(out, doc);
console.log(`${out}: ${triCount} triangles, ${(fs.statSync(out).size / 1024).toFixed(0)} KB, height ${Hb.toFixed(2)} m`);

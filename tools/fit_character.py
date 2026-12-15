"""Turns an unrigged, untextured character shape (e.g. from Meshy) into a game character:
 - paints it with the front and back pictures it was made from (atlas.jpg + landmarks.json from picture_landmarks.py)
 - fits a skeleton with the Quaternius bone names, so the converted KayKit animations play on it
 - computes skin weights from the distance to each bone
The head (everything above a slanted cut under the chin and above the hood) is written as its own mesh,
attached to the Head bone, so the game can swap it for another head from the head library. The hole it leaves
in the body becomes a collar that closes in to a neck-sized ring, so any head fits without a gap.
Usage: python3 -I fit_character.py shape.glb picture_dir out.glb [height_m]"""
import sys, json, struct
import numpy as np, cv2

shape_path, pic_dir, out_path = sys.argv[1:4]
HEIGHT = float(sys.argv[4]) if len(sys.argv) > 4 else 1.80

# ---- read the shape ----
d = open(shape_path, 'rb').read()
jl = struct.unpack('<I', d[12:16])[0]; G = json.loads(d[20:20 + jl]); BIN = d[20 + jl + 8:]
def acc(i):
    a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0)
    if stride and stride != n * np.dtype(dt).itemsize:
        size = n * np.dtype(dt).itemsize                 # interleaved: gather each element's bytes
        idx = off + np.arange(a['count'])[:, None] * stride + np.arange(size)[None, :]
        return np.frombuffer(BIN, np.uint8)[idx].copy().view(dt).reshape(-1, n)
    return np.frombuffer(BIN, dt, count=a['count'] * n, offset=off).reshape(-1, n).copy()
prim = G['meshes'][0]['primitives'][0]
P = acc(prim['attributes']['POSITION']).astype(np.float64)
NRM = acc(prim['attributes']['NORMAL']).astype(np.float64)
T = acc(prim['indices']).reshape(-1, 3).astype(np.int64)
lo, hi = P.min(0), P.max(0)
s = HEIGHT / (hi[1] - lo[1])
P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s
lo, hi = P.min(0), P.max(0)

# ---- the picture, lined up with the shape by their outlines ----
L = json.load(open(f'{pic_dir}/landmarks.json')); W, H = L['W'], L['H']
def to_mesh(px, py):          # picture pixel -> shape metres (front view)
    return lo[0] + px / W * (hi[0] - lo[0]), hi[1] - py / H * (hi[1] - lo[1])
def to_uv(x, y, side):        # shape metres -> atlas UV
    return ((x - lo[0]) / (hi[0] - lo[0])) * 0.5 + 0.5 * side, (hi[1] - y) / (hi[1] - lo[1])
def row(rows, y):
    r = int(np.clip(round((hi[1] - y) / (hi[1] - lo[1]) * H), 0, H - 1))
    while rows[r] is None: r += 1 if r < H / 2 else -1
    cx, hw = rows[r]; return to_mesh(cx, 0)[0], hw / W * (hi[0] - lo[0])

# ---- skeleton: Quaternius bone names, positions from the picture and the shape ----
k = HEIGHT / 1.81                                       # Quaternius body proportions, scaled
def centre_z(x, y, rx=0.06, ry=0.03):
    m = (np.abs(P[:, 0] - x) < rx) & (np.abs(P[:, 1] - y) < ry)
    return float((P[m, 2].min() + P[m, 2].max()) / 2) if m.sum() > 3 else 0.0   # middle of the front and back surfaces
J = {'root': (0, 0, 0)}
arm = {}
for side in 'lr':
    a = L['arms'][side]
    arm[side] = {n: to_mesh(*a[n]) for n in 'SEWT'}
sh_y = (arm['l']['S'][1] + arm['r']['S'][1]) / 2
chin = to_mesh(0, L['collar'])[1]
cx = lambda y: row(L['trunk'], y)[0]
def put(name, x, y, z=None, rx=0.08):
    J[name] = (x, y, centre_z(x, y, rx) if z is None else z)
put('pelvis', cx(0.949 * k), 0.949 * k, rx=0.12)
put('spine_03', cx(sh_y - 0.144 * k), sh_y - 0.144 * k, rx=0.12)
y1, y3 = J['pelvis'][1], J['spine_03'][1]
put('spine_01', cx(y1 + (y3 - y1) * 0.34), y1 + (y3 - y1) * 0.34, rx=0.12)
put('spine_02', cx(y1 + (y3 - y1) * 0.67), y1 + (y3 - y1) * 0.67, rx=0.12)
put('neck_01', cx(sh_y + (chin - sh_y) * 0.45), sh_y + (chin - sh_y) * 0.45, rx=0.06)
put('Head', cx(chin), chin, rx=0.06)
head_top = (cx(chin), hi[1], J['Head'][2])
for side, sg in (('l', 1), ('r', -1)):
    S, E, Wr, Tp = (arm[side][n] for n in 'SEWT')
    put('clavicle_' + side, J['neck_01'][0] + sg * 0.03 * k, J['neck_01'][1] - 0.02 * k, rx=0.05)
    put('upperarm_' + side, *S, rx=0.05); put('lowerarm_' + side, *E, rx=0.05); put('hand_' + side, *Wr, rx=0.05)
    J['tip_' + side] = (Tp[0], Tp[1], J['hand_' + side][2])
    hip_y = 0.971 * k; knee_y = 0.542 * k; ankle_y = 0.086 * k
    lx = lambda y: row(L['leg_' + side], y)[0]
    put('thigh_' + side, J['pelvis'][0] + sg * 0.11 * k, hip_y, rx=0.08)
    put('calf_' + side, lx(knee_y), knee_y, rx=0.07)
    put('foot_' + side, lx(ankle_y), ankle_y, rx=0.07)
    ax, _, az = J['foot_' + side]
    near = (np.abs(P[:, 0] - ax) < 0.07) & (P[:, 1] < 0.05)
    toe = float(P[near, 2].max())
    J['ball_' + side] = (ax, 0.015 * k, az + (toe - az) * 0.62)
    J['ball_leaf_' + side] = (ax, 0.015 * k, toe)
PARENT = {'pelvis': 'root', 'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02', 'neck_01': 'spine_03', 'Head': 'neck_01'}
for sd in 'lr':
    PARENT.update({f'clavicle_{sd}': 'spine_03', f'upperarm_{sd}': f'clavicle_{sd}', f'lowerarm_{sd}': f'upperarm_{sd}', f'hand_{sd}': f'lowerarm_{sd}',
                   f'thigh_{sd}': 'pelvis', f'calf_{sd}': f'thigh_{sd}', f'foot_{sd}': f'calf_{sd}', f'ball_{sd}': f'foot_{sd}', f'ball_leaf_{sd}': f'ball_{sd}'})
ORDER = ['root'] + [n for n in PARENT]                  # parents always listed before children
# Bone segments used for skin weights: (bone, start, end).
SEG = [('pelvis', J['pelvis'], J['spine_01']), ('spine_01', J['spine_01'], J['spine_02']), ('spine_02', J['spine_02'], J['spine_03']),
       ('spine_03', J['spine_03'], J['neck_01']), ('neck_01', J['neck_01'], J['Head']), ('Head', J['Head'], head_top)]
for sd in 'lr':
    SEG += [(f'clavicle_{sd}', J[f'clavicle_{sd}'], J[f'upperarm_{sd}']), (f'upperarm_{sd}', J[f'upperarm_{sd}'], J[f'lowerarm_{sd}']),
            (f'lowerarm_{sd}', J[f'lowerarm_{sd}'], J[f'hand_{sd}']), (f'hand_{sd}', J[f'hand_{sd}'], J[f'tip_{sd}']),
            (f'thigh_{sd}', J[f'thigh_{sd}'], J[f'calf_{sd}']), (f'calf_{sd}', J[f'calf_{sd}'], J[f'foot_{sd}']),
            (f'foot_{sd}', J[f'foot_{sd}'], J[f'ball_{sd}']), (f'ball_{sd}', J[f'ball_{sd}'], J[f'ball_leaf_{sd}'])]

# ---- skin weights: nearest bones win, blended over a few centimetres ----
D = np.zeros((len(P), len(SEG)))
for i, (_, A, B) in enumerate(SEG):
    A, B = np.array(A), np.array(B); ab = B - A
    t = np.clip(((P - A) @ ab) / max(ab @ ab, 1e-9), 0, 1)
    D[:, i] = np.linalg.norm(P - (A + t[:, None] * ab), axis=1)
Wt = np.exp(-(D - D.min(1, keepdims=True)) / 0.022)
top = np.argsort(-Wt, 1)[:, :4]
w4 = np.take_along_axis(Wt, top, 1); w4[w4 < 0.02] = 0; w4 /= w4.sum(1, keepdims=True)
bone_index = {n: i for i, n in enumerate(ORDER)}
j4 = np.vectorize(lambda i: bone_index[SEG[i][0]])(top).astype(np.uint8)
j4[w4 == 0] = 0

# ---- paint: each triangle takes the front or back picture by which way it faces ----
fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
side = (fn[:, 2] < 0).astype(np.int64)
keys = (T * 2 + side[:, None]).ravel()
uniq, inv = np.unique(keys, return_inverse=True)
src, sd = uniq // 2, uniq % 2
uv = np.array([to_uv(P[v, 0], P[v, 1], s_) for v, s_ in zip(src, sd)], np.float32)
P2, N2, J2, W2 = P[src].astype(np.float32), NRM[src].astype(np.float32), j4[src], w4[src].astype(np.float32)
T2 = inv.reshape(-1, 3).astype(np.uint16 if len(src) < 65535 else np.uint32)

# ---- split off the head: above a cut that runs under the beard at the front and above the hood at the back ----
hx, hy = J['Head'][0], J['Head'][1]
def is_head(v):
    return (v[:, 1] > hy + 0.015 - 0.5 * v[:, 2]) & (np.abs(v[:, 0] - hx) < 0.14 * k)
head_tri = is_head(P2[T2.reshape(-1)]).reshape(-1, 3).all(1)
def compact(tris):
    used, inv2 = np.unique(tris.reshape(-1), return_inverse=True)
    return used, inv2.reshape(-1, 3)
body_v, body_t = compact(T2[~head_tri])
head_v, head_t = compact(T2[head_tri])
idx_type = lambda n: np.uint16 if n < 65535 else np.uint32
body_t = body_t.astype(idx_type(len(body_v))); head_t = head_t.astype(idx_type(len(head_v)))
HP = (P2[head_v] - np.array(J['Head'], np.float32)).astype(np.float32)     # head mesh lives in the Head bone's space
BP, BN, BUV, BJ, BW = P2[body_v], N2[body_v], uv[body_v], J2[body_v], W2[body_v]

# ---- close the hole the head leaves in the body, so a swapped-in head never shows a gap into it ----
# The opening becomes a collar: a band from the edge of the hole down and in to a neck-sized ring (10 x 9 cm),
# where every head's neck goes in. It is painted with what is just under the opening at the front (the top of
# the jumper or shirt), and the ring is closed off inside the neck.
bt = body_t.astype(np.int64)
_, weld = np.unique(np.round(BP / 1e-5).astype(np.int64), axis=0, return_inverse=True)
weld = weld.ravel(); wt = weld[bt]
directed = np.concatenate([wt[:, [0, 1]], wt[:, [1, 2]], wt[:, [2, 0]]])
und, cnt = np.unique(np.sort(directed, 1), axis=0, return_counts=True)
open_edges = set(map(tuple, und[cnt == 1]))
rep = np.zeros(weld.max() + 1, np.int64); rep[weld] = np.arange(len(weld))     # one body vertex for each welded position
rim = [tuple(e) for e in directed if tuple(sorted(e)) in open_edges and BP[rep[e[0]], 1] > hy - 0.12 and BP[rep[e[1]], 1] > hy - 0.12]
nxt = dict(rim); loops = []
while nxt:
    start = next(iter(nxt)); loop = [start]
    while nxt.get(loop[-1]) is not None and nxt[loop[-1]] != start and len(loop) < 10000: loop.append(nxt.pop(loop[-1]))
    nxt.pop(loop[-1], None); loops.append(loop)
if loops:
    loop = max(loops, key=len); L = len(loop)
    rimP = BP[rep[loop]]
    neck = np.array([hx, hy + 0.012, J['Head'][2]])                     # the ring: just under the middle of every head's neck
    ang = np.arctan2(rimP[:, 2] - neck[2], rimP[:, 0] - neck[0])
    rz = neck[2] + 0.045 * np.sin(ang)
    ringP = np.stack([neck[0] + 0.05 * np.cos(ang), neck[1] - 0.5 * (rz - neck[2]), rz], 1)   # sloped like the head cuts
    # paint it with what is just under the opening at the front (the top of the jumper or shirt), stretched round the collar
    front_v = (BN[:, 2] > 0.5) & (np.abs(BP[:, 0] - hx) < 0.06)
    low = rimP[:, 1].min()
    band = front_v & (BP[:, 1] < low - 0.02) & (BP[:, 1] > low - 0.08)
    (u0, v0), (u1, v1) = BUV[band].min(0), BUV[band].max(0)
    t = (ang - ang.min()) / max(1e-6, np.ptp(ang))
    rimUV = np.stack([u0 + (u1 - u0) * t, np.full(L, v0)], 1); ringUV = np.stack([u0 + (u1 - u0) * t, np.full(L, v1)], 1)
    o = len(BP)
    near_w = lambda q: np.argmin(np.linalg.norm(BP - q, axis=1))
    rimW = rep[loop]; ringW = np.array([near_w(q) for q in ringP])
    allP = np.concatenate([rimP, ringP, neck[None]]).astype(np.float32)
    src_w = np.concatenate([rimW, ringW, [near_w(neck)]])
    allUV = np.concatenate([rimUV, ringUV, [[(u0 + u1) / 2, v1]]]).astype(np.float32)
    cap = []
    for i in range(L):
        j = (i + 1) % L; ri, rj, gi, gj = o + i, o + j, o + L + i, o + L + j
        cap += [[rj, ri, gi], [rj, gi, gj], [gj, gi, o + 2 * L]]     # band, band, and the disc closing the ring
    cap = np.array(cap)
    tri_n = np.cross(allP[cap[:, 1] - o] - allP[cap[:, 0] - o], allP[cap[:, 2] - o] - allP[cap[:, 0] - o])
    if tri_n[:, 1].sum() < 0: cap, tri_n = cap[:, ::-1], -tri_n        # face up, into the opening
    # shaded like the front of the jumper it continues, so it reads as one piece rather than a bright ledge
    nrm = np.tile(BN[band].mean(0) / np.linalg.norm(BN[band].mean(0)), (len(allP), 1))
    BP = np.concatenate([BP, allP]); BN = np.concatenate([BN, nrm.astype(np.float32)]); BUV = np.concatenate([BUV, allUV])
    BJ = np.concatenate([BJ, BJ[src_w]]); BW = np.concatenate([BW, BW[src_w]])
    body_t = np.concatenate([bt, cap]).astype(idx_type(len(BP)))
    print(f'closed the neck opening with a collar: {L} edges around')

atlas = cv2.imread(f'{pic_dir}/atlas.jpg')
atlas = cv2.resize(atlas, (1536, int(1536 * atlas.shape[0] / atlas.shape[1])), interpolation=cv2.INTER_AREA)
jpg = cv2.imencode('.jpg', atlas, [cv2.IMWRITE_JPEG_QUALITY, 86])[1].tobytes()

# ---- write the .glb: skinned body + head mesh on the Head bone (bind rotations are identity, so only positions matter) ----
pos = {n: np.array(J[n], float) for n in ORDER}
ibm = np.concatenate([np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [-pos[n][0], -pos[n][1], -pos[n][2], 1]], np.float32).ravel() for n in ORDER])
chunks = [BP.tobytes(), BN.tobytes(), BUV.tobytes(), BJ.tobytes(), BW.tobytes(), body_t.tobytes(), ibm.tobytes(), jpg,
          HP.tobytes(), N2[head_v].tobytes(), uv[head_v].tobytes(), head_t.tobytes()]
views, blob, off = [], b'', 0
for ch in chunks:
    pad = (-len(ch)) % 4; views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(ch)}); blob += ch + b'\0' * pad; off += len(ch) + pad
nodes = [{'name': 'body', 'mesh': 0, 'skin': 0}]
for n in ORDER:
    p = pos[n] - (pos[PARENT[n]] if n in PARENT else 0)
    nodes.append({'name': n, 'translation': [float(v) for v in p], 'children': []})
for n in ORDER:
    if n in PARENT: nodes[1 + ORDER.index(PARENT[n])]['children'].append(1 + ORDER.index(n))
nodes.append({'name': 'head', 'mesh': 1})
nodes[1 + ORDER.index('Head')]['children'].append(len(nodes) - 1)
for nd in nodes:
    if nd.get('children') == []: nd.pop('children')
nb, nh = len(BP), len(head_v)
f32 = lambda bv, n, t, **kw: {'bufferView': bv, 'componentType': 5126, 'count': n, 'type': t, **kw}
gltf = {
    'asset': {'version': '2.0', 'generator': 'wasteland fit_character'}, 'scene': 0, 'scenes': [{'nodes': [1, 0]}], 'nodes': nodes,
    'meshes': [{'name': 'body', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'JOINTS_0': 3, 'WEIGHTS_0': 4}, 'indices': 5, 'material': 0}]},
               {'name': 'head', 'primitives': [{'attributes': {'POSITION': 7, 'NORMAL': 8, 'TEXCOORD_0': 9}, 'indices': 10, 'material': 0}]}],
    'skins': [{'joints': [1 + i for i in range(len(ORDER))], 'inverseBindMatrices': 6, 'skeleton': 1}],
    'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
    'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
    'images': [{'bufferView': 7, 'mimeType': 'image/jpeg'}], 'buffers': [{'byteLength': len(blob)}], 'bufferViews': views,
    'accessors': [
        f32(0, nb, 'VEC3', min=BP.min(0).tolist(), max=BP.max(0).tolist()), f32(1, nb, 'VEC3'), f32(2, nb, 'VEC2'),
        {'bufferView': 3, 'componentType': 5121, 'count': nb, 'type': 'VEC4'}, f32(4, nb, 'VEC4'),
        {'bufferView': 5, 'componentType': 5123 if body_t.dtype == np.uint16 else 5125, 'count': body_t.size, 'type': 'SCALAR'},
        f32(6, len(ORDER), 'MAT4'),
        f32(8, nh, 'VEC3', min=HP.min(0).tolist(), max=HP.max(0).tolist()), f32(9, nh, 'VEC3'), f32(10, nh, 'VEC2'),
        {'bufferView': 11, 'componentType': 5123 if head_t.dtype == np.uint16 else 5125, 'count': head_t.size, 'type': 'SCALAR'},
    ],
}
js = json.dumps(gltf).encode(); js += b' ' * ((-len(js)) % 4)
with open(out_path, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js); f.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
print(f'{out_path}: {len(body_t)} body + {len(head_t)} head triangles, {len(ORDER)} bones, {(28 + len(js) + len(blob)) / 1024:.0f} KB, {hi[1]:.2f} m tall')
print({n: [round(v, 2) for v in J[n]] for n in ('pelvis', 'Head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'calf_l', 'foot_l', 'ball_l')})

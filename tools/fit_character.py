"""Turns an unrigged, untextured character shape (e.g. from Meshy) into a game character:
 - paints it with the front and back pictures it was made from (atlas.jpg + landmarks.json from picture_landmarks.py)
 - fits a skeleton with the Quaternius bone names, so the converted KayKit animations play on it
 - computes skin weights from the distance to each bone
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

atlas = cv2.imread(f'{pic_dir}/atlas.jpg')
atlas = cv2.resize(atlas, (1536, int(1536 * atlas.shape[0] / atlas.shape[1])), interpolation=cv2.INTER_AREA)
jpg = cv2.imencode('.jpg', atlas, [cv2.IMWRITE_JPEG_QUALITY, 86])[1].tobytes()

# ---- write the .glb: skinned mesh + bones (bind rotations are identity, so only positions matter) ----
pos = {n: np.array(J[n], float) for n in ORDER}
ibm = np.concatenate([np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [-pos[n][0], -pos[n][1], -pos[n][2], 1]], np.float32).ravel() for n in ORDER])
chunks = [P2.tobytes(), N2.tobytes(), uv.tobytes(), J2.tobytes(), W2.tobytes(), T2.tobytes(), ibm.tobytes(), jpg]
views, blob, off = [], b'', 0
for ch in chunks:
    pad = (-len(ch)) % 4; views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(ch)}); blob += ch + b'\0' * pad; off += len(ch) + pad
nodes = [{'name': 'body', 'mesh': 0, 'skin': 0}]
for n in ORDER:
    p = pos[n] - (pos[PARENT[n]] if n in PARENT else 0)
    nodes.append({'name': n, 'translation': [float(v) for v in p], 'children': []})
for n in ORDER:
    if n in PARENT: nodes[1 + ORDER.index(PARENT[n])]['children'].append(1 + ORDER.index(n))
for nd in nodes:
    if nd.get('children') == []: nd.pop('children')
gltf = {
    'asset': {'version': '2.0', 'generator': 'wasteland fit_character'}, 'scene': 0, 'scenes': [{'nodes': [1, 0]}], 'nodes': nodes,
    'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'JOINTS_0': 3, 'WEIGHTS_0': 4}, 'indices': 5, 'material': 0}]}],
    'skins': [{'joints': [1 + i for i in range(len(ORDER))], 'inverseBindMatrices': 6, 'skeleton': 1}],
    'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
    'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
    'images': [{'bufferView': 7, 'mimeType': 'image/jpeg'}], 'buffers': [{'byteLength': len(blob)}], 'bufferViews': views,
    'accessors': [
        {'bufferView': 0, 'componentType': 5126, 'count': len(P2), 'type': 'VEC3', 'min': P2.min(0).tolist(), 'max': P2.max(0).tolist()},
        {'bufferView': 1, 'componentType': 5126, 'count': len(P2), 'type': 'VEC3'},
        {'bufferView': 2, 'componentType': 5126, 'count': len(P2), 'type': 'VEC2'},
        {'bufferView': 3, 'componentType': 5121, 'count': len(P2), 'type': 'VEC4'},
        {'bufferView': 4, 'componentType': 5126, 'count': len(P2), 'type': 'VEC4'},
        {'bufferView': 5, 'componentType': 5123 if T2.dtype == np.uint16 else 5125, 'count': T2.size, 'type': 'SCALAR'},
        {'bufferView': 6, 'componentType': 5126, 'count': len(ORDER), 'type': 'MAT4'},
    ],
}
js = json.dumps(gltf).encode(); js += b' ' * ((-len(js)) % 4)
with open(out_path, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js); f.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
print(f'{out_path}: {len(T2)} triangles, {len(ORDER)} bones, {(28 + len(js) + len(blob)) / 1024:.0f} KB, {hi[1]:.2f} m tall')
print({n: [round(v, 2) for v in J[n]] for n in ('pelvis', 'Head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'calf_l', 'foot_l', 'ball_l')})

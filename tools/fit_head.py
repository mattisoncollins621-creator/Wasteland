"""Fits a head shape (e.g. a Meshy bust) onto an outfit body's Head bone, for the head library.
 - finds the neck (the narrow band between the jaw and the shoulders, measured on true cross-sections)
 - sizes the head so neck-to-crown matches the outfit body's own head, and puts the neck on the Head bone
 - trims off the bust's chest with a slanted cut a little below the body's own head cut, so the top of the
   shirt fills the collar opening at the front
 - paints it from the front picture; the back comes from a back picture if there is one, otherwise the
   face is filled in with the hair and skin around it (a stand-in until a back picture is made)
Usage: python3 -I fit_head.py <head dir with shape.glb, front.jpg [, back.jpg]> <body.glb> <out.glb>"""
import sys, os, json, struct
import numpy as np, cv2

head_dir, body_path, out_path = sys.argv[1:4]
NECK_TO_CROWN = 0.23        # metres: the fisherman's head, from the middle of his neck to the top of his head
NECK_ABOVE_JOINT = 0.038    # the middle of the neck sits this far above the Head bone

def read_glb(path):
    d = open(path, 'rb').read()
    jl = struct.unpack('<I', d[12:16])[0]; G = json.loads(d[20:20 + jl]); BIN = d[20 + jl + 8:]
    def acc(i):
        a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', 0); size = n * np.dtype(dt).itemsize
        if stride and stride != size:
            idx = off + np.arange(a['count'])[:, None] * stride + np.arange(size)[None, :]
            return np.frombuffer(BIN, np.uint8)[idx].copy().view(dt).reshape(-1, n)
        return np.frombuffer(BIN, dt, count=a['count'] * n, offset=off).reshape(-1, n).copy()
    return G, acc

# ---- the body: where the Head bone is ----
G, acc = read_glb(body_path)
names = [n['name'] for n in G['nodes']]
parent = {c: i for i, n in enumerate(G['nodes']) for c in n.get('children', [])}
def world(i):
    p = np.zeros(3)
    while True:
        p += np.array(G['nodes'][i].get('translation', [0, 0, 0]))
        if i not in parent: return p
        i = parent[i]
head_joint = world(names.index('Head'))

# ---- the head shape ----
G2, acc2 = read_glb(f'{head_dir}/shape.glb')
pr = G2['meshes'][0]['primitives'][0]
P = acc2(pr['attributes']['POSITION']).astype(float); N = acc2(pr['attributes']['NORMAL']).astype(np.float32)
T = acc2(pr['indices']).reshape(-1, 3).astype(np.int64)
lo, hi = P.min(0), P.max(0); Hs = hi[1] - lo[1]

def section(y):
    """Points where the surface crosses the level y (a true cross-section, not just nearby vertices)."""
    E = np.concatenate([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]); a = P[E[:, 0]]; b = P[E[:, 1]]
    m = (a[:, 1] - y) * (b[:, 1] - y) < 0; a, b = a[m], b[m]
    return a + (b - a) * ((y - a[:, 1]) / (b[:, 1] - a[:, 1]))[:, None]

# ---- neck: the narrow band in the lower half, between the shoulders and the jaw ----
levels = np.linspace(lo[1] + 0.15 * Hs, lo[1] + 0.55 * Hs, 41)
width = np.array([np.ptp(section(y)[:, 0]) for y in levels])
k = int(np.argmin(width)); a = b = k
while a > 0 and width[a - 1] <= 1.05 * width[k]: a -= 1
while b < len(levels) - 1 and width[b + 1] <= 1.05 * width[k]: b += 1
yn = levels[a:b + 1].mean(); sl = section(yn)
nc = np.array([(sl[:, 0].min() + sl[:, 0].max()) / 2, yn, (sl[:, 2].min() + sl[:, 2].max()) / 2])
scale = NECK_TO_CROWN / (hi[1] - yn)

# ---- picture: cropped to the figure, lined up with the shape's outline ----
def load(path, mirror=False):
    img = cv2.imread(path)
    if mirror: img = img[:, ::-1].copy()
    white = (img.min(2) > 228).astype(np.uint8)
    n, lab = cv2.connectedComponents(white, connectivity=4)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    mask = (~(np.isin(lab, border[border != 0]) & (white == 1))).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    mask = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    ys, xs = np.where(mask)
    return img[ys.min():ys.max() + 1, xs.min():xs.max() + 1], mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
front, fmask = load(f'{head_dir}/front.jpg')
TW = 512; TH = int(round(TW * front.shape[0] / front.shape[1]))
front = cv2.resize(front, (TW, TH), interpolation=cv2.INTER_AREA); fmask = cv2.resize(fmask, (TW, TH), interpolation=cv2.INTER_NEAREST)

# ---- paint ----
uvf = np.stack([(P[:, 0] - lo[0]) / (hi[0] - lo[0]), (hi[1] - P[:, 1]) / Hs], 1)
if os.path.exists(f'{head_dir}/back.jpg'):
    back, bmask = load(f'{head_dir}/back.jpg', mirror=True); back = cv2.resize(back, (TW, TH), interpolation=cv2.INTER_AREA)
    bmask = cv2.resize(bmask, (TW, TH), interpolation=cv2.INTER_NEAREST)
    made_back = False
else:
    # Stand-in back of the head: fill the face with the hair, hat and skin around it.
    neck_row = int((hi[1] - yn) / Hs * TH)
    rows = np.where(fmask.any(1))[0]; top = rows.min()
    hh = neck_row - top
    face = np.zeros_like(fmask)
    yc = int(top + 0.58 * hh); xs = np.where(fmask[yc])[0]; xc = int(xs.mean()); half = int((xs.max() - xs.min()) * 0.33)
    cv2.ellipse(face, (xc, yc), (half, int(0.36 * hh)), 0, 0, 360, 1, -1)
    back = cv2.inpaint(front, face, 25, cv2.INPAINT_TELEA)
    back = cv2.GaussianBlur(back, (0, 0), 2)
    bmask = fmask
    made_back = True
def pad(img, mask):
    from scipy import ndimage
    inner = cv2.erode(mask, np.ones((5, 5), np.uint8))
    idx = ndimage.distance_transform_edt(inner == 0, return_distances=False, return_indices=True)
    return img[idx[0], idx[1]]
atlas = np.concatenate([pad(front, fmask), pad(back, bmask)], 1)     # each side filled out from its own picture's outline
jpg = cv2.imencode('.jpg', atlas, [cv2.IMWRITE_JPEG_QUALITY, 88])[1].tobytes()

# ---- place on the Head bone and trim: a slanted cut 3.5 cm under the body's own head cut (lower at the front) ----
Pw = (P - nc) * scale + head_joint + [0, NECK_ABOVE_JOINT, 0]          # body space
keep_v = (Pw[:, 1] > head_joint[1] - 0.02 - 0.5 * Pw[:, 2]) & (np.abs(Pw[:, 0] - head_joint[0]) < 0.11)
fn = np.cross(Pw[T[:, 1]] - Pw[T[:, 0]], Pw[T[:, 2]] - Pw[T[:, 0]])
tri = keep_v[T].all(1)
T, fn = T[tri], fn[tri]
side = (fn[:, 2] < 0).astype(np.int64)
keys = (T * 2 + side[:, None]).ravel()
uniq, inv = np.unique(keys, return_inverse=True)
src, sd = uniq // 2, uniq % 2
HP = (Pw[src] - head_joint).astype(np.float32); HN = N[src]
UV = np.stack([uvf[src, 0] * 0.5 + 0.5 * sd, uvf[src, 1]], 1).astype(np.float32)
HT = inv.reshape(-1, 3).astype(np.int64)

# ---- a longer neck: the cut edge carried 9 cm further down, narrowing a little, so the neck fills the
#      opening of any collar (an open shirt or jacket showed a gap under the chin) ----
from collections import defaultdict
edges = defaultdict(int)
for a, b, c in T:
    for u, v in ((a, b), (b, c), (c, a)): edges[(min(u, v), max(u, v))] += 1
nxt = {}
for a, b, c in T:
    for u, v in ((a, b), (b, c), (c, a)):
        if edges[(min(u, v), max(u, v))] == 1: nxt[u] = v          # boundary edge, in the triangle's own direction
loops, seen = [], set()
for start in nxt:
    if start in seen: continue
    loop, u = [], start
    while u not in seen and u in nxt: seen.add(u); loop.append(u); u = nxt[u]
    loops.append(loop)
ring = max(loops, key=len)
RP = Pw[ring]; cen = RP.mean(0)
radial = RP - cen; radial[:, 1] = 0; radial /= np.linalg.norm(radial, axis=1, keepdims=True) + 1e-9
rside = (radial[:, 2] < 0).astype(np.int64)
ruv = np.stack([uvf[ring, 0] * 0.5 + 0.5 * rside, uvf[ring, 1]], 1)
NEW_P, NEW_N, NEW_UV = [], [], []
def picture_uv(q, side):
    # where a point on the carried-down neck falls on the picture (the bust picture runs on below the cut), so the
    # neck shows the neck, hair or collar actually painted there instead of the cut edge's colours streaked downwards
    Ps = (q - head_joint - [0, NECK_ABOVE_JOINT, 0]) / scale + nc
    u = np.clip((Ps[:, 0] - lo[0]) / (hi[0] - lo[0]), 0.01, 0.99); v = np.clip((hi[1] - Ps[:, 1]) / Hs, 0, 0.995)
    return np.stack([u * 0.5 + 0.5 * side, v], 1)
for drop, shrink in ((0.0, 1.0), (0.045, 0.96), (0.09, 0.88)):
    q = cen + (RP - cen) * [shrink, 1, shrink]; q[:, 1] = RP[:, 1] - drop
    NEW_P.append(q); NEW_N.append(radial); NEW_UV.append(ruv if drop == 0 else picture_uv(q, rside))
base = len(HP); L = len(ring)
HP = np.concatenate([HP] + [(q - head_joint).astype(np.float32) for q in NEW_P])
HN = np.concatenate([HN] + [n.astype(np.float32) for n in NEW_N])
UV = np.concatenate([UV] + [u.astype(np.float32) for u in NEW_UV])
quads = []
for k in range(2):
    for i in range(L):
        a, b = base + k * L + i, base + k * L + (i + 1) % L
        a2, b2 = a + L, b + L
        quads += [(b, a, a2), (b, a2, b2)]                          # opposite to the edge's direction above
quads = np.array(quads, dtype=np.int64)
qn = np.cross(HP[quads[:, 1]] - HP[quads[:, 0]], HP[quads[:, 2]] - HP[quads[:, 0]])
if (qn * HN[quads[:, 0]]).sum() < 0: quads = quads[:, [0, 2, 1]]     # face outwards
HT = np.concatenate([HT, quads]).astype(np.uint16 if len(HP) < 65535 else np.uint32)
neck_note = f', neck carried 9 cm down from a {L}-point cut'

# ---- write ----
chunks = [HP.tobytes(), HN.tobytes(), UV.tobytes(), HT.tobytes(), jpg]
views, blob, off = [], b'', 0
for ch in chunks:
    p = (-len(ch)) % 4; views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(ch)}); blob += ch + b'\0' * p; off += len(ch) + p
gltf = {'asset': {'version': '2.0', 'generator': 'wasteland fit_head'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
        'nodes': [{'name': 'head', 'mesh': 0}],
        'meshes': [{'name': 'head', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
        'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
        'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
        'images': [{'bufferView': 4, 'mimeType': 'image/jpeg'}], 'buffers': [{'byteLength': len(blob)}], 'bufferViews': views,
        'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(HP), 'type': 'VEC3', 'min': HP.min(0).tolist(), 'max': HP.max(0).tolist()},
                      {'bufferView': 1, 'componentType': 5126, 'count': len(HP), 'type': 'VEC3'},
                      {'bufferView': 2, 'componentType': 5126, 'count': len(HP), 'type': 'VEC2'},
                      {'bufferView': 3, 'componentType': 5123 if HT.dtype == np.uint16 else 5125, 'count': HT.size, 'type': 'SCALAR'}]}
js = json.dumps(gltf).encode(); js += b' ' * ((-len(js)) % 4)
os.makedirs(os.path.dirname(out_path), exist_ok=True)
with open(out_path, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js); f.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
cv2.imwrite(f'{head_dir}/atlas.jpg', atlas)
print(f'{out_path}: {len(HT)} triangles, {(28 + len(js) + len(blob)) / 1024:.0f} KB, neck {width[k] * scale * 100:.1f} cm wide, head {np.ptp(HP[:, 0]) * 100:.0f} cm wide x {(HP[:, 1].max() + head_joint[1]) :.2f} m to the crown'
      + neck_note + (', back of head filled in from the front (no back.jpg)' if made_back else ''))

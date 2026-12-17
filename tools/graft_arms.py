"""Gives an outfit the hands or forearms its shape lacks, from another outfit (or from its own other arm).

Some outfits were drawn as empty clothes (the second women's lineup): sleeves that end in nothing, or sleeves rolled
to the elbow with no forearm. Others have one hand fused to a tool on the belt. This takes a good hand or forearm
from a donor outfit, mirrors it if it comes from the other side, sizes it, sets it on the arm's joint, and makes it
part of the outfit's own shape: its picture is copied into a free corner of the outfit's texture, so the result is
still one shape with one texture (nothing extra to draw).

Run by tools/make-character.sh after fit_character.py when art/characters/<name>/fit.json has a "graft" list:
  {"graft": [{"to": "r", "from": "self", "side": "l", "part": "forearm"},
             {"to": "l", "from": "clinic_nurse", "side": "l", "part": "hand", "scale": 0.86}]}
    to     the arm that gets the part ("l" or "r")
    from   the donor outfit ("self": this outfit's own other arm, as it stands after the earlier steps in the list)
    side   the donor's arm to take it from (mirrored when it differs from "to")
    part   "hand" (from the wrist), "forearm" (from the elbow, hand included; replaces what the arm had there), or
           "sleeve" (all of the arm that moves with the arm alone: from where the sleeve parts from the body down,
           hand included. For an arm drawn against the coat for its whole length, where what is left of the
           sleeve above the elbow is a thin outer skin in pieces: the trader's left)
    scale  size of the part (1 by default)
Usage: python3 -I graft_arms.py <outfit.glb> <work dir with fit.json and atlas.jpg>"""
import sys, os, json, struct
import numpy as np, cv2

glb_path, work = sys.argv[1:3]
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
FIT = json.load(open(f'{work}/fit.json'))
OPS = FIT.get('graft', [])
if not OPS: sys.exit(0)
NAME = os.path.splitext(os.path.basename(glb_path))[0]


def read(path):
    d = open(path, 'rb').read()
    jl = struct.unpack('<I', d[12:16])[0]; G = json.loads(d[20:20 + jl]); BIN = d[20 + jl + 8:]
    def acc(i):
        a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(BIN, dt, count=a['count'] * n, offset=off).reshape(-1, n).copy()
    names = [n.get('name') for n in G['nodes']]
    parent = {c: i for i, n in enumerate(G['nodes']) for c in n.get('children', [])}
    joints = [names[j] for j in G['skins'][0]['joints']]
    pr = G['meshes'][0]['primitives'][0]; at = pr['attributes']
    W = acc(at['WEIGHTS_0']).astype(np.float64)
    M = {'G': G, 'names': names, 'parent': parent, 'joints': joints,
         'P': acc(at['POSITION']).astype(np.float64), 'N': acc(at['NORMAL']).astype(np.float64), 'UV': acc(at['TEXCOORD_0']).astype(np.float64),
         'J': acc(at['JOINTS_0']).astype(np.int64), 'W': W / W.sum(1, keepdims=True), 'T': acc(pr['indices']).reshape(-1, 3).astype(np.int64),
         'IBM': acc(G['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(np.float64)}   # row-major
    return M


def rest(M, name):
    """Where a joint is with every bone unturned (the pose the game's clips start from)."""
    i = M['names'].index(name); p = np.zeros(3)
    while True:
        p += np.array(M['G']['nodes'][i].get('translation', [0, 0, 0]), float)
        if i not in M['parent']: return p
        i = M['parent'][i]


def skin_matrices(M):
    """Per joint: bind space -> rest pose (the joint's rest position times its inverse bind matrix)."""
    out = []
    for k, n in enumerate(M['joints']):
        R = np.eye(4); R[:3, 3] = rest(M, n)
        out.append(R @ M['IBM'][k])
    return np.array(out)


def blended(S, J, W):
    return np.einsum('vk,vkij->vij', W, S[J])                      # one 4x4 per vertex


def part_weight(M, side, part):
    names = ['hand_' + side] + (['lowerarm_' + side] if part != 'hand' else []) + (['upperarm_' + side] if part == 'sleeve' else [])
    idx = [M['joints'].index(n) for n in names]
    return sum((M['W'] * (M['J'] == i)).sum(1) for i in idx)


def free_spot(used, w, h):
    """A w x h place in the texture no triangle uses, searched from the bottom corners inwards."""
    H, W = used.shape
    ii = cv2.integral(used.astype(np.uint8))
    best = None
    for y in range(H - h - 2, 2, -6):
        for x in range(2, W - w - 2, 6):
            if ii[y + h, x + w] - ii[y, x + w] - ii[y + h, x] + ii[y, x] == 0: return x, y
    return None


R = read(glb_path)
atlas = cv2.imread(f'{work}/atlas.jpg'); AH, AW = atlas.shape[:2]
swap = lambda n, a, b: n[:-1] + b if n.endswith('_' + a) else (n[:-1] + a if n.endswith('_' + b) else n)
PASTED = {}       # (donor, side, part, half) -> where that picture already went, so two hands from one donor share it
KEEP = []         # places in the texture the colour versions must leave alone (tools/outfit_colors.py)

for op in OPS:
    to, side, part, s = op['to'], op['side'], op['part'], float(op.get('scale', 1))
    own = op['from'] == 'self'
    D = R if own else read(f'{ROOT}/public/assets/characters/{op["from"]}.glb')
    D = {k: (v.copy() if isinstance(v, np.ndarray) else v) for k, v in D.items()}        # a snapshot: R changes below
    mirror = side != to
    anchor = ('hand_' if part == 'hand' else 'lowerarm_')
    FROM = {'hand': 0.35, 'forearm': 0.4, 'sleeve': 0.99}[part]       # how much of a point must follow the part's bones

    # ---- the donor's part, in the rest pose ----
    rw = part_weight(D, side, part)
    tri = D['T'][(rw[D['T']] >= FROM).all(1)]
    used, inv = np.unique(tri.reshape(-1), return_inverse=True); tri = inv.reshape(-1, 3)
    SD = skin_matrices(D); Mv = blended(SD, D['J'][used], D['W'][used])
    q = np.einsum('vij,vj->vi', Mv, np.c_[D['P'][used], np.ones(len(used))])[:, :3]
    n = np.einsum('vij,vj->vi', Mv[:, :3, :3], D['N'][used])
    A_d = rest(D, anchor + side); H_d = rest(D, 'hand_' + side)
    if mirror:
        q[:, 0] *= -1; n[:, 0] *= -1; A_d = A_d * [-1, 1, 1]; H_d = H_d * [-1, 1, 1]; tri = tri[:, ::-1]
    names_d = [swap(x, 'l', 'r') if mirror else x for x in D['joints']]

    # ---- what the arm had there goes (a forearm is replaced; a hand is added to an empty cuff) ----
    if part != 'hand':
        gone = (part_weight(R, to, part)[R['T']] >= max(FROM, 0.5)).sum(1) >= 2
        R['T'] = R['T'][~gone]
        # the wrist joint follows the new forearm
        hi = R['names'].index('hand_' + to)
        R['G']['nodes'][hi]['translation'] = [float(v) for v in (H_d - A_d) * s]
    A_r = rest(R, anchor + to)
    q = A_r + (q - A_d) * s
    if part != 'hand':
        # How the new forearm meets the sleeve the outfit keeps, measured along the arm in the rest pose.
        S_r = rest(R, 'upperarm_' + to); up = (A_r - S_r) / np.linalg.norm(A_r - S_r)
        fo = (H_d - A_d) / np.linalg.norm(H_d - A_d)
        ui = R['joints'].index('upperarm_' + to); li = R['joints'].index('lowerarm_' + to)
        aw = (R['W'] * ((R['J'] == ui) | (R['J'] == li))).sum(1)
        keepv = np.unique(R['T'].reshape(-1)); keepv = keepv[aw[keepv] >= 0.5]
        Pk = np.einsum('vij,vj->vi', blended(skin_matrices(R), R['J'][keepv], R['W'][keepv]), np.c_[R['P'][keepv], np.ones(len(keepv))])[:, :3]
        print(f'arm {to}: its own sleeve ends {-((Pk - A_r) @ up).max() * 100:.1f} cm above the elbow; the new forearm begins {((q - A_r) @ fo).min() * 100:.1f} cm below it')

    # ---- into the outfit's own bind space, tied to its own bones ----
    J = np.vectorize(lambda j: R['joints'].index(names_d[j]))(D['J'][used]); Wt = D['W'][used]
    Mr = blended(skin_matrices(R), J, Wt)
    Minv = np.linalg.inv(Mr)
    p = np.einsum('vij,vj->vi', Minv, np.c_[q, np.ones(len(q))])[:, :3]
    nb = np.einsum('vij,vj->vi', Minv[:, :3, :3], n); nb /= np.linalg.norm(nb, axis=1, keepdims=True) + 1e-12

    # ---- its picture: the same texture for its own other arm, otherwise copied into a free corner ----
    uv = D['UV'][used].copy()
    if not own:
        datlas = cv2.imread(f'{ROOT}/art/characters/{op["from"]}/atlas.jpg'); DH, DW = datlas.shape[:2]
        def in_use():
            m = np.zeros((AH, AW), np.uint8)
            px = (R['UV'][R['T']] * [AW, AH]).astype(np.int32)
            for t3 in px: cv2.fillConvexPoly(m, t3, 1)
            m = cv2.dilate(m, np.ones((9, 9), np.uint8))
            for x, y, w_, h_ in KEEP: m[max(y - 4, 0):y + h_ + 4, max(x - 4, 0):x + w_ + 4] = 1
            return m
        mask = in_use()
        # front picture (left half of the texture), back picture (right half); a point exactly on the middle line
        # belongs with whichever half's points it lies nearest
        fr, bk = uv[:, 0] < 0.5, uv[:, 0] > 0.5
        mid = ~fr & ~bk
        if mid.any():
            near_front = np.abs(0.5 - (np.median(uv[fr, 0]) if fr.any() else -9)) < np.abs((np.median(uv[bk, 0]) if bk.any() else 9) - 0.5)
            (fr if near_front else bk)[mid] = True
        for half, sel in ((0, fr), (1, bk)):
            if not sel.any(): continue
            x0, y0 = np.floor(uv[sel].min(0) * [DW, DH]).astype(int) - 4; x1, y1 = np.ceil(uv[sel].max(0) * [DW, DH]).astype(int) + 4
            x0, y0 = max(x0, 0), max(y0, 0); x1, y1 = min(x1, DW), min(y1, DH)
            w, h = x1 - x0, y1 - y0
            key = (op['from'], side, part, half)
            if key not in PASTED:
                patch = datlas[y0:y1, x0:x1]
                spot, turned = free_spot(mask, w, h), False
                if spot is None: spot, turned = free_spot(mask, h, w), True          # lying on its side
                if spot is None:
                    # No room (the figure fills its picture): a strip is added along the bottom of the texture, and
                    # every point's place in it is restated for the taller picture.
                    strip = min(w, h) + 12; turned = w < h
                    atlas = np.vstack([atlas, np.repeat(atlas[-1:], strip, 0) // 3])
                    for arr in (R['UV'], uv): arr[:, 1] *= AH / (AH + strip)
                    AH += strip
                    mask = in_use()
                    spot = free_spot(mask, h, w) if turned else free_spot(mask, w, h)
                fx, fy = spot
                pw, ph = (h, w) if turned else (w, h)
                atlas[fy:fy + ph, fx:fx + pw] = cv2.rotate(patch, cv2.ROTATE_90_CLOCKWISE) if turned else patch
                mask[max(fy - 4, 0):fy + ph + 4, max(fx - 4, 0):fx + pw + 4] = 1
                PASTED[key] = (fx, fy, turned); KEEP.append([int(fx), int(fy), int(pw), int(ph)])
            fx, fy, turned = PASTED[key]
            sp = uv[sel] * [DW, DH] - [x0, y0]                                       # the point within the donor's patch
            uv[sel] = (np.c_[fx + (h - sp[:, 1]), fy + sp[:, 0]] if turned else sp + [fx, fy]) / [AW, AH]

    base = len(R['P'])
    R['P'] = np.r_[R['P'], p]; R['N'] = np.r_[R['N'], nb]; R['UV'] = np.r_[R['UV'], uv]
    R['J'] = np.r_[R['J'], J]; R['W'] = np.r_[R['W'], Wt]; R['T'] = np.r_[R['T'], tri + base]
    print(f'arm {to}: {part} from {"its own" if own else op["from"] + chr(39) + "s"} {"other " if own else ""}arm ({side}), {len(tri)} triangles' + (f', size {s:g}' if s != 1 else ''))

# ---- write the outfit back: one shape, one texture ----
used, inv = np.unique(R['T'].reshape(-1), return_inverse=True)
P, N, UV, J, W = (R[k][used] for k in ('P', 'N', 'UV', 'J', 'W'))
T = inv.reshape(-1, 3)
cv2.imwrite(f'{work}/atlas.jpg', atlas, [cv2.IMWRITE_JPEG_QUALITY, 95])
json.dump(KEEP, open(f'{work}/keep.json', 'w'))
small = cv2.resize(atlas, (1024, int(1024 * AH / AW)), interpolation=cv2.INTER_AREA)
jpg = cv2.imencode('.jpg', small, [cv2.IMWRITE_JPEG_QUALITY, 86])[1].tobytes()
G = R['G']
ibm = (R['IBM'].transpose(0, 2, 1) + 0.0).astype(np.float32)
Tt = T.astype(np.uint16 if len(P) < 65535 else np.uint32)
chunks = [P.astype(np.float32).tobytes(), N.astype(np.float32).tobytes(), UV.astype(np.float32).tobytes(), J.astype(np.uint8).tobytes(),
          W.astype(np.float32).tobytes(), Tt.tobytes(), ibm.tobytes(), jpg]
views, blob, off = [], b'', 0
for ch in chunks:
    pad = (-len(ch)) % 4; views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(ch)}); blob += ch + b'\0' * pad; off += len(ch) + pad
nb_ = len(P)
f32 = lambda bv, n_, t, **kw: {'bufferView': bv, 'componentType': 5126, 'count': n_, 'type': t, **kw}
assert len(G['meshes']) == 1, 'grafting is for headless outfits (one shape)'
G['meshes'][0]['primitives'] = [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'JOINTS_0': 3, 'WEIGHTS_0': 4}, 'indices': 5, 'material': 0}]
G['skins'][0]['inverseBindMatrices'] = 6
G['images'] = [{'bufferView': 7, 'mimeType': 'image/jpeg'}]
G['buffers'] = [{'byteLength': len(blob)}]; G['bufferViews'] = views
G['accessors'] = [
    f32(0, nb_, 'VEC3', min=P.min(0).astype(np.float32).tolist(), max=P.max(0).astype(np.float32).tolist()), f32(1, nb_, 'VEC3'), f32(2, nb_, 'VEC2'),
    {'bufferView': 3, 'componentType': 5121, 'count': nb_, 'type': 'VEC4'}, f32(4, nb_, 'VEC4'),
    {'bufferView': 5, 'componentType': 5123 if Tt.dtype == np.uint16 else 5125, 'count': Tt.size, 'type': 'SCALAR'},
    f32(6, len(ibm), 'MAT4'),
]
js = json.dumps(G).encode(); js += b' ' * ((-len(js)) % 4)
with open(glb_path, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js); f.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
print(f'{glb_path}: {len(T)} triangles after grafting, {(28 + len(js) + len(blob)) / 1024:.0f} KB')

"""Fits a head shape (e.g. a Meshy bust) onto an outfit body's Head bone, for the head library.
 - finds the neck (the narrow band between the jaw and the shoulders, measured on true cross-sections)
 - sizes the head so neck-to-crown matches the outfit body's own head, and puts the neck on the Head bone
 - trims off the bust's chest with a slanted cut a little below the body's own head cut, so the top of the
   shirt fills the collar opening at the front
 - paints it from the front picture; the back comes from a back picture if there is one, otherwise the
   face is filled in with the hair and skin around it (a stand-in until a back picture is made)
 - the sides and the crown, which both pictures see edge-on, get pictures of their own (D-090): each point takes
   what the front and back pictures show of it, and where that is hair it is given the colour and grain the
   hair has on the back of the head, where it is seen square on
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
    # (D-090: paper seen through gaps in the hair, or between an ear and the neck, is not part of the figure either:
    # it showed as white specks in curly hair. Kept out of the middle of the face, where the whites of eyes are.)
    ys, xs = np.where(mask); y0, y1, x0, x1 = ys.min(), ys.max() + 1, xs.min(), xs.max() + 1
    paper = ((img.min(2) > 246) & (mask == 1)).astype(np.uint8)
    fy, fx = np.mgrid[0:img.shape[0], 0:img.shape[1]]
    paper[(np.abs(fx - (x0 + x1) / 2) < 0.2 * (x1 - x0)) & (fy > y0 + 0.12 * (y1 - y0)) & (fy < y0 + 0.5 * (y1 - y0))] = 0
    paper = cv2.dilate(paper, np.ones((5, 5), np.uint8))
    load.holes = int(paper.sum())
    mask = (mask & (1 - paper)).astype(np.uint8)
    return img[y0:y1, x0:x1], mask[y0:y1, x0:x1]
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
INSET = 6      # px of the 512: how far inside its outline a picture is trusted. (It was 2: the outline's own soft
               # edge, hair against white paper, is grey, and that grey was drawn out over the sides of the head.)
def pad(img, mask):
    from scipy import ndimage
    inner = cv2.erode(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * INSET + 1, 2 * INSET + 1)))
    idx = ndimage.distance_transform_edt(inner == 0, return_distances=False, return_indices=True)
    return img[idx[0], idx[1]]
Fp, Bp = pad(front, fmask), pad(back, bmask)                         # each side filled out from its own picture's outline

# ---- place on the Head bone and trim: a slanted cut 3.5 cm under the body's own head cut (lower at the front) ----
Pw = (P - nc) * scale + head_joint + [0, NECK_ABOVE_JOINT, 0]          # body space
keep_v = (Pw[:, 1] > head_joint[1] - 0.02 - 0.5 * Pw[:, 2]) & (np.abs(Pw[:, 0] - head_joint[0]) < 0.11)
fn = np.cross(Pw[T[:, 1]] - Pw[T[:, 0]], Pw[T[:, 2]] - Pw[T[:, 0]])
tri = keep_v[T].all(1)
T, fn = T[tri], fn[tri]

# ---- which picture each triangle is painted from (D-090) ----
# 0 the front view, 1 the back view (as before, by which way it faces). A triangle both of those see edge-on has
# only a sliver of either picture, drawn out across it: the side of a head was one column of the outline's pixels
# smeared from the temple to behind the ear. Those get a view of their own: 2 the side at +x, 3 the side at -x,
# 4 the crown from above. (Edge-on parts of the face itself, the sides of the nose, stay with the front view.)
kept = np.unique(T)
ybins = np.linspace(yn, hi[1], 25); ymid = (ybins[:-1] + ybins[1:]) / 2
def per_level(axis):
    lo_, hi_ = [], []
    for a, b in zip(ybins[:-1], ybins[1:]):
        v = P[kept][(P[kept, 1] >= a - 0.01 * Hs) & (P[kept, 1] <= b + 0.01 * Hs), axis]
        lo_.append(v.min() if len(v) else np.nan); hi_.append(v.max() if len(v) else np.nan)
    lo_, hi_ = np.array(lo_), np.array(hi_); ok = ~np.isnan(lo_)
    return np.interp(ymid, ymid[ok], lo_[ok]), np.interp(ymid, ymid[ok], hi_[ok])
xl, xr = per_level(0); zl, zr = per_level(2)
x_mid = lambda y: np.interp(y, ymid, (xl + xr) / 2); x_half = lambda y: np.interp(y, ymid, (xr - xl) / 2)
z_mid = lambda y: np.interp(y, ymid, (zl + zr) / 2); z_half = lambda y: np.interp(y, ymid, (zr - zl) / 2)
nh = fn / (np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12)
cen3 = P[T].mean(1)
chart = (nh[:, 2] < 0).astype(np.int64)
edge_on = np.abs(nh[:, 2]) < 0.55
sideways = np.abs(nh[:, 0]) >= np.abs(nh[:, 1])
outer = np.abs(cen3[:, 0] - x_mid(cen3[:, 1])) > 0.5 * x_half(cen3[:, 1])
crown = cen3[:, 1] > hi[1] - 0.3 * (hi[1] - yn)
chart[edge_on & sideways & outer & (nh[:, 0] > 0)] = 2
chart[edge_on & sideways & outer & (nh[:, 0] <= 0)] = 3
chart[edge_on & ~sideways & crown & (nh[:, 1] > 0)] = 4
# (No lone triangles: each takes the view most of its neighbours have, so a view's edge is a line, not a scatter.)
owner = {}
for t, (a, b, c) in enumerate(T):
    for u, v in ((a, b), (b, c), (c, a)): owner.setdefault((min(u, v), max(u, v)), []).append(t)
nbr = [[] for _ in T]
for ts in owner.values():
    if len(ts) == 2: nbr[ts[0]].append(ts[1]); nbr[ts[1]].append(ts[0])
for _ in range(2):
    was = chart.copy()
    for t in range(len(T)):
        votes = np.bincount(was[nbr[t]], minlength=5) if nbr[t] else None
        if votes is not None and votes[was[t]] == 0 and votes.max() >= 2: chart[t] = int(votes.argmax())

# The three new views, at half the pictures' own scale, in a band under the two pictures: side by side, starting
# just below the lowest row the head itself is drawn from (the shoulders of the bust, below the neck's cut, are not
# drawn from at all). The picture stays 1024 wide, the widest the game's cost limits allow, and grows downwards.
PX = TW / (hi[0] - lo[0])                                              # px a unit of the shape, in the pictures
def view_of(c):
    pts = P[np.unique(T[chart == c])] if (chart == c).any() else np.zeros((0, 3))
    return pts
spans = {}
for c, (ax_u, ax_v) in ((2, (2, 1)), (3, (2, 1)), (4, (0, 2))):
    pts = view_of(c)
    if len(pts): spans[c] = (ax_u, ax_v, pts[:, ax_u].min(), pts[:, ax_u].max(), pts[:, ax_v].min(), pts[:, ax_v].max())
GAP = 8; AW = 2 * TW
need_w = sum((sp[3] - sp[2]) * PX for sp in spans.values()); need_h = max([(sp[5] - sp[4]) * PX for sp in spans.values()] + [1])
SC = min(0.5, (AW - GAP * (len(spans) + 1)) / max(need_w, 1))
band_top = int(np.ceil((hi[1] - P[kept, 1].min()) / Hs * TH)) + GAP
AH = max(TH, band_top + int(np.ceil(need_h * SC)) + GAP)
place, at_x = {}, GAP
for c, sp in spans.items():
    place[c] = (at_x, band_top); at_x += int(np.ceil((sp[3] - sp[2]) * PX * SC)) + GAP
def chart_px(c, pts):
    """Where points of the shape fall in view c of the whole picture, in px."""
    if c < 2: return np.stack([(pts[:, 0] - lo[0]) * PX + TW * c, (hi[1] - pts[:, 1]) / Hs * TH], 1)
    ax_u, ax_v, u0, u1, v0, v1 = spans[c]; x0, y0 = place[c]
    return np.stack([x0 + (pts[:, ax_u] - u0) * PX * SC, y0 + (v1 - pts[:, ax_v]) * PX * SC], 1)

keys = (T * 5 + chart[:, None]).ravel()
uniq, inv = np.unique(keys, return_inverse=True)
src, sd = uniq // 5, uniq % 5
HP = (Pw[src] - head_joint).astype(np.float32); HN = N[src]
UVpx = np.zeros((len(src), 2))
for c in range(5):
    m = sd == c
    if m.any(): UVpx[m] = chart_px(c, P[src[m]])
UV = (UVpx / [AW, AH]).astype(np.float32)
HT = inv.reshape(-1, 3).astype(np.int64)

# ---- paint the new views ----
# What a point is painted with: what the front picture shows of it and what the back picture shows of it, mixed by
# how far forward it is. Both show it edge-on, so that is a blur of the outline's own colours, and the outline of
# a painted head is lit from behind (grey on dark hair). So where it is hair, most of it is replaced with the hair
# as the back of the head shows it, square on: its colour, and its grain laid over.
smooth = lambda a, b, x: (lambda t: t * t * (3 - 2 * t))(np.clip((x - a) / (b - a), 0, 1))
def feat(c):
    b_, g_, r_ = c[..., 0].astype(np.float64), c[..., 1].astype(np.float64), c[..., 2].astype(np.float64)
    return np.stack([r_ / (r_ + g_ + b_ + 1), g_ / (r_ + g_ + b_ + 1), np.log((0.299 * r_ + 0.587 * g_ + 0.114 * b_ + 4) / 255)], -1)
far = lambda f, m: np.sqrt((((f - m) / [0.025, 0.025, 0.45]) ** 2).sum(-1))
top_row = int(np.where(fmask.any(1))[0].min()); neck_row = int((hi[1] - yn) / Hs * TH); head_rows = neck_row - top_row
mid_col = int(round((x_mid(hi[1] - 0.4 * (hi[1] - yn)) - lo[0]) * PX)); head_cols = int(round(2 * x_half(hi[1] - 0.4 * (hi[1] - yn)) * PX))
# the nose: the point furthest forward in the middle heights of the head
band = kept[(P[kept, 1] > yn + 0.25 * (hi[1] - yn)) & (P[kept, 1] < yn + 0.62 * (hi[1] - yn))]
nose = P[band[np.argmax(P[band, 2])]]; nose_row = int((hi[1] - nose[1]) / Hs * TH)
r0, r1 = top_row + int(0.1 * head_rows), top_row + int(0.45 * head_rows); c0, c1 = mid_col - int(0.2 * head_cols), mid_col + int(0.2 * head_cols)
hair_patch = Bp[r0:r1, c0:c1].astype(np.float32)
hair_ref = np.median(hair_patch.reshape(-1, 3), 0)
skin_patch = Fp[nose_row - int(0.07 * head_rows):nose_row + int(0.01 * head_rows), mid_col - int(0.13 * head_cols):mid_col + int(0.13 * head_cols)]
skin_ref = np.median(skin_patch.reshape(-1, 3), 0)
lum = lambda c: 0.114 * c[..., 0] + 0.587 * c[..., 1] + 0.299 * c[..., 2]
grain = lum(hair_patch); grain = np.clip(grain / np.maximum(cv2.GaussianBlur(grain, (0, 0), 9), 1), 0.7, 1.4)
grain = np.block([[grain, grain[:, ::-1]], [grain[::-1], grain[::-1, ::-1]]])            # mirrored, so it repeats without a seam
f_hair, f_skin = feat(hair_ref), feat(skin_ref)

def raster(tris, px, w, h, margin=0.6):
    """For every pixel of a w x h picture that the triangles `tris` cover (their corners at `px`): the point of the
    shape drawn there, the way its surface faces, and whether anything is. (`margin`: how far past a triangle's
    edge it is carried, in parts of the triangle, so that a view has no gaps at its edges.)"""
    pos = np.zeros((h, w, 3)); nrm = np.zeros((h, w, 3)); cov = np.zeros((h, w), bool); own = np.zeros((h, w), bool)
    for (ia, ib, ic), tri2 in zip(tris, px):
        mn = np.floor(tri2.min(0) - 1.5).astype(int); mx = np.ceil(tri2.max(0) + 1.5).astype(int)
        x0, y0 = max(mn[0], 0), max(mn[1], 0); x1, y1 = min(mx[0], w - 1), min(mx[1], h - 1)
        if x1 < x0 or y1 < y0: continue
        gy, gx = np.mgrid[y0:y1 + 1, x0:x1 + 1]; q = np.stack([gx + 0.5, gy + 0.5], -1)
        (ax, ay), (bx, by), (cx_, cy_) = tri2
        den = (by - cy_) * (ax - cx_) + (cx_ - bx) * (ay - cy_)
        if abs(den) < 1e-9: continue
        w0 = ((by - cy_) * (q[..., 0] - cx_) + (cx_ - bx) * (q[..., 1] - cy_)) / den
        w1 = ((cy_ - ay) * (q[..., 0] - cx_) + (ax - cx_) * (q[..., 1] - cy_)) / den
        w2 = 1 - w0 - w1
        inside = (w0 >= -margin) & (w1 >= -margin) & (w2 >= -margin)
        true_in = (w0 >= 0) & (w1 >= 0) & (w2 >= 0)
        sel = inside & (true_in | ~cov[y0:y1 + 1, x0:x1 + 1])
        W3 = np.stack([w0, w1, w2], -1)[sel]
        pos[y0:y1 + 1, x0:x1 + 1][sel] = W3 @ P[[ia, ib, ic]]
        nrm[y0:y1 + 1, x0:x1 + 1][sel] = W3 @ N[[ia, ib, ic]].astype(np.float64)
        cov[y0:y1 + 1, x0:x1 + 1][sel] = True; own[y0:y1 + 1, x0:x1 + 1][true_in] = True
    nrm /= np.linalg.norm(nrm, axis=2, keepdims=True) + 1e-9
    return pos, nrm, cov, own
lateral = lambda X, Y: np.abs(X - x_mid(Y)) / np.maximum(x_half(Y), 1e-6)

# The neck is under a chin and inside a collar: it is painted darker the further below the chin it is. (The pictures
# paint the chin's own shadow and then a chest in full light; in an open collar the light part read as a pale bib
# hung from the chin. Matt, Dec 18: "a flat flap under the chin".)
chin_y = nose[1] - 0.075 / scale
rows_y = hi[1] - (np.arange(TH) + 0.5) / TH * Hs
neck_shade = (1 - 0.42 * smooth(chin_y, chin_y - 0.05 / scale, rows_y))[:, None, None]
Fp = np.clip(Fp.astype(np.float32) * neck_shade, 0, 255).astype(np.uint8)
Bp = np.clip(Bp.astype(np.float32) * (1 - (1 - neck_shade) * 0.6), 0, 255).astype(np.uint8)

# The front and back views' own edge-on band, at the temples and the sides of the jaw: a few of the picture's
# pixels drawn out sideways across the surface, so the tail of an eyebrow became a stripe to the ear. Softened
# up and down there, in proportion to how edge-on the surface is. (The middle of the face is not touched.)
for c, pic in ((0, Fp), (1, Bp)):
    tris = T[chart == c]
    pos, nrm, cov, own = raster(tris, chart_px(c, P[tris.reshape(-1)]).reshape(-1, 3, 2) - [TW * c, 0], TW, TH, 0.0)
    amount = smooth(0.85, 0.6, np.abs(nrm[..., 2])) * smooth(0.55, 0.8, lateral(pos[..., 0], pos[..., 1])) * own
    amount = cv2.GaussianBlur(amount.astype(np.float32), (0, 0), 2)[..., None]
    soft = cv2.GaussianBlur(pic, (0, 0), sigmaX=1.5, sigmaY=7).astype(np.float32)
    pic[:] = np.clip(pic * (1 - amount) + soft * amount, 0, 255).astype(np.uint8)

atlas = np.zeros((AH, AW, 3), np.uint8); atlas[:TH, :TW] = Fp; atlas[:TH, TW:] = Bp
if AH > TH: atlas[TH:] = atlas[TH - 1]
col = np.zeros((AH, AW, 3), np.float32); col_cover = np.zeros((AH, AW), np.uint8)
note, painted = [], []
for c in spans:
    tris = T[chart == c]
    pos, nrm, cov, own = raster(tris, chart_px(c, P[tris.reshape(-1)]).reshape(-1, 3, 2), AW, AH)
    cov[:band_top - GAP // 2] = False                                          # (never up into the two pictures)
    if not cov.any(): continue
    X, Y, Z = pos[..., 0], pos[..., 1], pos[..., 2]
    mu = ((X - lo[0]) * PX).astype(np.float32); mv = ((hi[1] - Y) / Hs * TH).astype(np.float32)
    F_ = cv2.remap(Fp, mu, mv, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    B_ = cv2.remap(Bp, mu, mv, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE).astype(np.float32)
    wf = smooth(-0.3, 0.3, (Z - z_mid(Y)) / np.maximum(z_half(Y), 1e-6))[..., None]
    base = F_ * wf + B_ * (1 - wf)
    from scipy import ndimage
    near = ndimage.distance_transform_edt(~cov, return_distances=False, return_indices=True)
    base = base[near[0], near[1]]                                             # (so a blur takes nothing from outside the view)
    edge = smooth(0.55, 0.3, np.abs(nrm[..., 2]))                             # none where the view meets the front and back views
    if c != 4:
        # (Drawn out sideways as it is, a line in the pictures is a stripe here: softened up and down.)
        soft = cv2.GaussianBlur(base, (0, 0), sigmaX=1.5, sigmaY=5); k_ = (edge * smooth(0.6, 0.85, lateral(X, Y)))[..., None]
        base = base * (1 - k_) + soft * k_
    # how much of it is hair, and how much of that is to be the hair of the back of the head
    f = feat(base); hair = 1 / (1 + np.exp(-(far(f, f_skin) - far(f, f_hair)) * 1.5))
    if c == 4: where = edge
    else: where = edge * smooth(0.6, 0.85, lateral(X, Y)) * smooth(nose[1] - 0.05 / scale, nose[1] - 0.01 / scale, Y)    # not the jaw or the neck: a beard is not the hair of the head
    gu, gv = (((Z - lo[2]) * PX) if c != 4 else ((X - lo[0]) * PX)), (((hi[1] - Y) * PX) if c != 4 else ((hi[2] - Z) * PX))
    g = grain[np.mod(gv.astype(int), grain.shape[0]), np.mod(gu.astype(int), grain.shape[1])]
    low = cv2.GaussianBlur(lum(base), (0, 0), 6)
    shade = np.clip(low / max(lum(hair_ref), 1), 0.8, 1.25)
    as_hair = hair_ref[None, None] * (shade * g)[..., None]
    k = (where * hair * 0.85)[..., None]
    out = base * (1 - k) + as_hair * k
    painted.append((out, cov, own))
    col[own] = out[own]; col_cover[own] = 1                                   # what a view covers itself, first;
    note.append(f'{["", "", "+x side", "-x side", "crown"][c]} {int((chart == c).sum())} triangles, {int(cov.sum())} px, {100 * float((where * hair)[cov].mean()):.0f}% as hair')
for out, cov, own in painted:                                                 # then its margin, where nothing else is
    new = cov & (col_cover == 0); col[new] = out[new]; col_cover[new] = 1
if col_cover.any():
    from scipy import ndimage
    idx = ndimage.distance_transform_edt(col_cover == 0, return_distances=False, return_indices=True)
    col = col[idx[0], idx[1]]                                                # each view filled out past its own edge
    col[:, :] = np.where(col_cover[..., None] == 1, col, cv2.GaussianBlur(col, (0, 0), 1.5))
    atlas[band_top - GAP // 2:] = np.clip(col[band_top - GAP // 2:], 0, 255).astype(np.uint8)
jpg = cv2.imencode('.jpg', atlas, [cv2.IMWRITE_JPEG_QUALITY, 88])[1].tobytes()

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
ruv = np.stack([(uvf[ring, 0] + rside) * TW / AW, uvf[ring, 1] * TH / AH], 1)
NEW_P, NEW_N, NEW_UV = [], [], []
def picture_uv(q, side, drop):
    # What the carried-down neck is painted with (D-090): the neck just above the cut, turned over, for its first
    # 2.5 cm and that same line from there down. It was the picture as it runs on below the cut: the chest, in full
    # light, under a neck painted in the chin's shadow. In an open collar that read as a pale flap hung from the chin.
    # (Before that it was the cut edge's own colours streaked downwards. This keeps the neck's shade and its grain.)
    Ps = (RP - head_joint - [0, NECK_ABOVE_JOINT, 0]) / scale + nc
    Ps[:, 1] += min(drop, 0.025) / scale
    u = np.clip((Ps[:, 0] - lo[0]) / (hi[0] - lo[0]), 0.01, 0.99); v = np.clip((hi[1] - Ps[:, 1]) / Hs, 0, 0.995)
    return np.stack([(u + side) * TW / AW, v * TH / AH], 1)
for drop, shrink in ((0.0, 1.0), (0.045, 0.96), (0.09, 0.88)):
    q = cen + (RP - cen) * [shrink, 1, shrink]; q[:, 1] = RP[:, 1] - drop
    NEW_P.append(q); NEW_N.append(radial); NEW_UV.append(ruv if drop == 0 else picture_uv(q, rside, drop))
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
        'nodes': [{'name': 'head', 'mesh': 0, 'extras': {'viewsFrom': round((band_top - GAP / 2) / AH, 5)}}],     # where the sides' and crown's own views begin, down the picture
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
      + neck_note + (', back of head filled in from the front (no back.jpg)' if made_back else '')
      + f'; picture {AW}x{AH} (the two pictures {TH} high, the new views from row {band_top}), views of their own at {SC:.2f} of scale: ' + '; '.join(note) + f'; hair {hair_ref.round().astype(int).tolist()}, skin {skin_ref.round().astype(int).tolist()} (BGR)')

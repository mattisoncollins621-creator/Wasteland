#!/usr/bin/env python3
"""The guns of phase 4's build C (D-142), made from Matt's pictures (art/weapons/weapons-3-guns.jpg, weapons-4-more-guns.jpg, company-pistol.jpg and
revolver-paint.jpg): two pictures with all their paint, public/assets/props/guns_long.jpg and guns_short.jpg, and their shapes, src/data/guns.json,
which src/guns.js puts in the world. The revolver keeps its shape (public/assets/props/revolver.json) and only gets its paint.

Everything on a sheet is drawn the same length, so the sizes are the Art tab's (stage 4); barrels are drawn too thick, so they are made as thin as its
notes say. A gun lies as the revolver does: the middle of the right hand at the origin, the barrel along -z, +y up, +x its right side, which is the side
the pictures show (its left side has the same paint). What moves on it is a part of its own, with the place it turns about or slides from.
Usage: python3 tools/make_guns.py [folder for a look at the paint]"""
import json, math, os, sys, cv2, numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
S3, S4, CP, RV = 'weapons-3-guns.jpg', 'weapons-4-more-guns.jpg', 'company-pistol.jpg', 'revolver-paint.jpg'
# picture, the box it is in there, metres a picture's pixel, and the picture's place for the middle of the right hand
GUNS = {
    'shotgun': (S3, (150, 104, 1908, 430), 1.10 / 1900, (733, 292)),
    'hunting_rifle': (S3, (150, 508, 2200, 408), 1.15 / 2191, (722, 692)),
    'speargun': (S3, (322, 928, 2026, 370), 0.95 / 2016, (484, 1135)),
    'lever_rifle': (S4, (162, 306, 2174, 478), 0.95 / 2165, (760, 506)),
    'sawed_off': (S4, (144, 1012, 1072, 408), 0.50 / 1062, (268, 1246)),
    'flare_gun': (S3, (600, 1198, 612, 388), 0.22 / 603, (700, 1428)),
    'homemade_gun': (S4, (1322, 998, 1022, 456), 0.35 / 1010, (1462, 1292)),
    'company_pistol': (CP, (500, 326, 1596, 1118), 0.20 / 1578, (742, 1086)),
}
SHEETS = {'long': (0.455, [['shotgun'], ['hunting_rifle'], ['speargun'], ['lever_rifle']]), 'short': (1, [['sawed_off', 'flare_gun'], ['homemade_gun', 'company_pistol'], ['revolver', 'disc', 'dark']])}
SCALE = {'sawed_off': 0.575, 'flare_gun': 0.575, 'homemade_gun': 0.49, 'company_pistol': 0.30, 'revolver': 0.33}
PAD, INK, D = 7, 9, 96

imgs = {f: cv2.imread(os.path.join(ROOT, 'art/weapons', f)) for f in (S3, S4, CP, RV)}
def cell(pic, box, k, ink=INK):
    x, y, w, h = box; crop = imgs[pic][y:y + h, x:x + w].copy(); mask = (crop.min(axis=2) < 235).astype(np.uint8); mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5)))
    # (Only the thing itself: another one's edge may be in the box.)
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask); mask = (lab == 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA]))).astype(np.uint8)
    fill = cv2.erode(mask, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (ink, ink)))
    # (The dark ink inside the outline stays: it is the drawing. Outside it the paint runs on, so that no white shows at an edge.)
    size = (round(w * k), round(h * k)); tex = cv2.resize(crop, size, interpolation=cv2.INTER_AREA); hole = cv2.resize(1 - fill, size, interpolation=cv2.INTER_NEAREST); q = 4
    tex, hole = cv2.copyMakeBorder(tex, q, q, q, q, cv2.BORDER_REPLICATE), cv2.copyMakeBorder(hole, q, q, q, q, cv2.BORDER_CONSTANT, value=1); return cv2.inpaint(tex, cv2.dilate(hole, np.ones((3, 3))), 4, cv2.INPAINT_TELEA)[q:-q, q:-q]
place, atlas = {}, {}
for sheet, (k0, rows) in SHEETS.items():
    cells, y = [], PAD
    for row in rows:
        x, tall = PAD, 0
        for name in row:
            k = SCALE.get(name, k0)
            if name == 'disc':
                c = cv2.resize(imgs[CP][668:752, 888:972], (D, D), interpolation=cv2.INTER_CUBIC); m = cv2.resize(cv2.imread(os.path.join(ROOT, 'art/weapons/company-mark-new.png'), cv2.IMREAD_UNCHANGED), (int(D * 0.84),) * 2, interpolation=cv2.INTER_AREA)
                o = (D - m.shape[0]) // 2; a = m[:, :, 3:4].astype(float) / 255 * 0.82; q = c[o:o + m.shape[0], o:o + m.shape[1]]; q[:] = (q * (1 - a) + np.array([30, 58, 74]) * a).astype(np.uint8); box = (0, 0)
            elif name == 'dark': c = np.full((40, 40, 3), (20, 22, 26), np.uint8); box = (0, 0)
            elif name == 'revolver': box = (240, 366, 2020, 926); c = cell(RV, box, k)
            else: box = GUNS[name][1]; c = cell(GUNS[name][0], box, k)
            cells.append((c, x, y)); place[name] = (sheet, x, y, k, box[0], box[1]); x += c.shape[1] + PAD; tall = max(tall, c.shape[0])
        assert x <= 1024, (row, x); y += tall + PAD
    H = y + (-y % 4); A = np.full((H, 1024, 3), (70, 78, 86), np.uint8)
    for c, x, y in cells: A[y:y + c.shape[0], x:x + c.shape[1]] = c
    if sheet == 'long': A[H - 6:, 1000:] = (20, 22, 26)
    atlas[sheet] = A; cv2.imwrite(os.path.join(ROOT, f'public/assets/props/guns_{sheet}.jpg'), A, [cv2.IMWRITE_JPEG_QUALITY, 91])
# What moves leaves none of its paint behind it: its own paint is copied to an empty corner of the sheet, and the wood or the plate is painted on under where
# it lay. (gun, part): the picture's box that is copied (none: the part has its paint from elsewhere), where to on the sheet, and the outlines painted over.
SPARE = {
    ('hunting_rifle', 'bolt'): ((800, 536, 122, 160), (886, 14), [[(862, 590), (912, 590), (914, 640), (912, 690), (856, 692), (854, 640)]]),
    ('homemade_gun', 'bolt'): ((1580, 1145, 372, 150), (12, 486), [[(1586, 1156), (1940, 1156), (1940, 1188), (1776, 1190), (1784, 1236), (1782, 1292), (1730, 1292), (1732, 1236), (1742, 1190), (1586, 1190)]]),
    ('company_pistol', 'knob'): ((640, 498, 180, 180), (214, 486), [[(730 + 82 * math.cos(a * math.pi / 8), 588 + 82 * math.sin(a * math.pi / 8)) for a in range(16)]]),
    ('speargun', 'bands'): (None, None, [[(1040, 970), (1400, 982), (1700, 1003), (1964, 1016), (1980, 1040), (1964, 1054), (1700, 1034), (1400, 1014), (1040, 990)]]),
}
for (name, part), (box, to, over) in SPARE.items():
    sheet, x, y, k, ox, oy = place[name]; A = atlas[sheet]; on = lambda q: [round(x + (q[0] - ox) * k), round(y + (q[1] - oy) * k)]
    if box:
        (x0, y0), (x1, y1) = on(box[:2]), on((box[0] + box[2], box[1] + box[3])); c = A[y0:y1, x0:x1].copy(); assert (A[to[1]:to[1] + c.shape[0], to[0]:to[0] + c.shape[1]] == A[to[1], to[0]]).all(), name; A[to[1]:to[1] + c.shape[0], to[0]:to[0] + c.shape[1]] = c
    m = np.zeros(A.shape[:2], np.uint8)
    for P in over: cv2.fillPoly(m, [np.array([on(q) for q in P], np.int32)], 1)
    A[:] = cv2.inpaint(A, m, 5, cv2.INPAINT_TELEA)
for sheet, A in atlas.items(): cv2.imwrite(os.path.join(ROOT, f'public/assets/props/guns_{sheet}.jpg'), A, [cv2.IMWRITE_JPEG_QUALITY, 91])
def spare(name, part, px, py):
    S = SPARE.get((name, part)); b = S and S[0]
    if not b or not (b[0] <= px <= b[0] + b[2] and b[1] <= py <= b[1] + b[3]): return uv(name, px, py)
    sheet, x, y, k, ox, oy = place[name]; h, w = atlas[sheet].shape[:2]; x0, y0 = round(x + (b[0] - ox) * k), round(y + (b[1] - oy) * k); return ((x + (px - ox) * k - x0 + S[1][0]) / w, 1 - (y + (py - oy) * k - y0 + S[1][1]) / h)
def uv(name, px, py): sheet, x, y, k, ox, oy = place[name]; h, w = atlas[sheet].shape[:2]; return ((x + (px - ox) * k) / w, 1 - (y + (py - oy) * k) / h)
def dark(name): sheet = place[name][0]; h, w = atlas[sheet].shape[:2]; return (1012 / w, 3 / h) if sheet == 'long' else ((place['dark'][1] + 20) / w, 1 - (place['dark'][2] + 20) / h)

def ears(P):
    """Triangles of a simple outline (its points in order), as three places in it each."""
    area = sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P))); I = list(range(len(P))) if area > 0 else list(range(len(P)))[::-1]; T = []
    cr = lambda a, b, c: (P[b][0] - P[a][0]) * (P[c][1] - P[a][1]) - (P[b][1] - P[a][1]) * (P[c][0] - P[a][0])
    while len(I) > 3:
        best = None
        for q in range(len(I)):
            a, b, c = I[q - 1], I[q], I[(q + 1) % len(I)]
            if cr(a, b, c) <= 1e-9 or any(cr(a, b, d) >= 0 and cr(b, c, d) >= 0 and cr(c, a, d) >= 0 for d in I if d not in (a, b, c)): continue
            long = max(math.dist(P[a], P[b]), math.dist(P[b], P[c]), math.dist(P[c], P[a])); w = cr(a, b, c) / (long * long)       # (the roundest ear first: no slivers)
            if best is None or w > best[0]: best = (w, q, (a, b, c))
        if best is None: raise SystemExit('an outline that crosses itself')
        T.append(best[2]); I.pop(best[1])
    return T + [tuple(I)]

class Gun:
    def __init__(s, name): s.name = name; _, _, s.u, (s.gx, s.gy) = GUNS[name]; s.parts = {}; s.on('body')
    def on(s, part, at=None):
        """What follows belongs to `part`; at: the picture's place (and metres to the right) it turns about."""
        s.part = part; s.p = s.parts.setdefault(part, {'v': [], 'f': [], 'at': s.m(*at) if at else [0, 0, 0]}); return s
    def m(s, px, py, side=0): return [side, (s.gy - py) * s.u, -(px - s.gx) * s.u]
    def put(s, p, px, py, t=None): s.p['v'].append((*p, *(t or spare(s.name, s.part, px, py)))); return len(s.p['v']) - 1
    def tri(s, a, b, c, out):
        """One face, turned to face `out`."""
        A, B, C = (np.array(s.p['v'][i][:3]) for i in (a, b, c)); s.p['f'].append((a, b, c) if np.dot(np.cross(B - A, C - A), out) >= 0 else (a, c, b))
    def flat(s, P, w, bevel=5, soft=0.55, side=0):
        """A thing cut out of a board: its outline P in the picture, half its thickness w (metres, or a list of [picture x, metres]), its edges taken off by `bevel` pixels."""
        wide = (lambda x: float(np.interp(x, [q[0] for q in w], [q[1] for q in w]))) if isinstance(w, (list, tuple)) else (lambda x: w); n = len(P)
        area = sum(P[i][0] * P[(i + 1) % n][1] - P[(i + 1) % n][0] * P[i][1] for i in range(n)); sg = 1 if area > 0 else -1; inner, outw = [], []
        for i in range(n):
            a, p, c = (np.array(P[j % n], float) for j in (i - 1, i, i + 1)); d1, d2 = (p - a) / (np.linalg.norm(p - a) or 1), (c - p) / (np.linalg.norm(c - p) or 1); nn = np.array([-(d1[1] + d2[1]), d1[0] + d2[0]]) * sg; nn /= np.linalg.norm(nn) or 1
            inner.append(p + nn * bevel); outw.append(-nn)
        T = ears([tuple(q) for q in inner])
        for g in (1, -1):
            I = [s.put(s.m(*q, side + g * wide(q[0])), *q) for q in inner]; E = [s.put(s.m(*p, side + g * soft * wide(p[0])), *q) for p, q in zip(P, inner)]
            for a, b, c in T: s.tri(I[a], I[b], I[c], (g, 0, 0))
            for i in range(n): j = (i + 1) % n; o = outw[i] + outw[j]; o = (g * 0.4, -o[1], -o[0]); s.tri(E[i], E[j], I[j], o); s.tri(E[i], I[j], I[i], o)
            if g > 0: R = E
            else:
                for i in range(n): j = (i + 1) % n; o = outw[i] + outw[j]; o = (0, -o[1], -o[0]); s.tri(R[i], R[j], E[j], o); s.tri(R[i], E[j], E[i], o)
    def tube(s, P, n=8, cap=(True, True), hole=0):
        """A round thing: P: [picture x, y, its radius (metres, or [up, across]), its radius in the picture, metres to the right, where its paint is from (x, y) if not there]."""
        rings, mid = [], []
        for i, p in enumerate(P):
            px, py, r, rp = p[:4]; side = p[4] if len(p) > 4 else 0; q = p[5] if len(p) > 5 and p[5] else (px, py); a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]
            A, B = np.array(s.m(a[0], a[1], a[4] if len(a) > 4 else 0)), np.array(s.m(b[0], b[1], b[4] if len(b) > 4 else 0)); t = B - A; t /= np.linalg.norm(t) or 1
            up = np.array([0, 1.0, 0]) if abs(t[1]) < 0.85 else np.array([0, 0, -1.0]); X = np.cross(t, up); X /= np.linalg.norm(X); Y = np.cross(X, t); c = np.array(s.m(px, py, side)); ru, ra = r if isinstance(r, (list, tuple)) else (r, r); mid.append(c); ring = []
            for k in range(n):
                w = (k + 0.5) / n * 2 * math.pi; e = Y * math.sin(w) * ru + X * math.cos(w) * ra; d2 = Y * math.sin(w); ring.append(s.put(c + e, q[0] + (-d2[2]) * rp * 0.9, q[1] - d2[1] * rp * 0.9))
            rings.append(ring)
        for i, (A, B) in enumerate(zip(rings, rings[1:])):
            for k in range(n):
                j = (k + 1) % n; o = (np.array(s.p['v'][A[k]][:3]) + np.array(s.p['v'][A[j]][:3])) / 2 - mid[i] + (np.array(s.p['v'][B[k]][:3]) + np.array(s.p['v'][B[j]][:3])) / 2 - mid[i + 1]
                if np.linalg.norm(o) < 1e-6: o = np.array(s.p['v'][A[k]][:3]) - mid[i]
                if np.linalg.norm(mid[i] - mid[i + 1]) < 1e-6: o = mid[min(len(mid) - 1, i + 2)] - mid[max(0, i - 1)] if i else mid[0] - mid[-1]
                s.tri(A[k], A[j], B[j], o); s.tri(A[k], B[j], B[k], o)
        for e, R in ((0, rings[0]), (1, rings[-1])):
            if not cap[e]: continue
            o = mid[0] - mid[1] if e == 0 else mid[-1] - mid[-2]; o = o / (np.linalg.norm(o) or 1)
            if e == 1 and hole:
                # (The hole down a barrel: its rim, and dark a little way in.)
                c = mid[-1]; k0 = hole / np.linalg.norm(np.array(s.p['v'][R[0]][:3]) - c); In = [s.put(c + (np.array(s.p['v'][i][:3]) - c) * k0, 0, 0, s.p['v'][i][3:]) for i in R]; Dk = [s.put(np.array(s.p['v'][i][:3]) - o * 0.004, 0, 0, dark(s.name)) for i in In]; Dr = [s.put(s.p['v'][i][:3], 0, 0, dark(s.name)) for i in In]
                for k in range(n): j = (k + 1) % n; s.tri(R[k], R[j], In[j], o); s.tri(R[k], In[j], In[k], o); w = c - (np.array(s.p['v'][In[k]][:3]) + np.array(s.p['v'][In[j]][:3])) / 2; s.tri(Dr[k], Dr[j], Dk[j], w); s.tri(Dr[k], Dk[j], Dk[k], w)
                for k in range(1, n - 1): s.tri(Dk[0], Dk[k], Dk[k + 1], o)
            else:
                for k in range(1, n - 1): s.tri(R[0], R[k], R[k + 1], o)
    def post(s, px, py, a, b, r, rp, n=10, disc=False):
        """A round thing that stands out of the side: from `a` to `b` metres to the right (a minus: the left)."""
        g = 1 if b > a else -1; c = [s.m(px, py, x) for x in (a, b)]; t = [(math.cos((k + 0.5) / n * 2 * math.pi), math.sin((k + 0.5) / n * 2 * math.pi)) for k in range(n)]; sh, dx, dy, *_ = place['disc'] if disc else (0, 0, 0); h, w = atlas[place[s.name][0]].shape[:2]
        tx = (lambda x, y: ((dx + D / 2 + x * D * 0.47 * (-g)) / w, 1 - (dy + D / 2 - y * D * 0.47) / h)) if disc else (lambda x, y: spare(s.name, s.part, px - x * rp * 0.93, py - y * rp * 0.93))
        lo, hi = ([s.put((q[0], q[1] + y * r, q[2] + x * r), 0, 0, tx(x, y)) for x, y in t] for q in c)
        for k in range(n): j = (k + 1) % n; o = (0, t[k][1] + t[j][1], t[k][0] + t[j][0]); s.tri(lo[k], lo[j], hi[j], o); s.tri(lo[k], hi[j], hi[k], o)
        for k in range(1, n - 1): s.tri(hi[0], hi[k], hi[k + 1], (g, 0, 0))
    def loop(s, path, r, paint=None, n=5, rp=6): s.tube([(x, y, r, rp, 0, paint) for x, y in path], n)
    def out(s, muzzle, sight, **more):
        P = {}
        for k, p in s.parts.items():
            at = np.array(p['at']); P[k] = {'v': [int(round(q)) for v in p['v'] for q in ((v[0] - at[0]) * 1e4, (v[1] - at[1]) * 1e4, (v[2] - at[2]) * 1e4, v[3] * 4096, v[4] * 4096)], 'f': [i for f in p['f'] for i in f], 'at': [round(float(x), 4) for x in at]}
        r4 = lambda a: [round(float(x), 4) for x in a]; return {'sheet': place[s.name][0], 'parts': P, 'muzzle': r4(muzzle), 'sight': round(float(sight), 4), **{k: r4(v) for k, v in more.items()}}
OUT = {}

# --- The double-barreled shotgun: 1.1 m. It breaks open at the pin under the breech ---
g = Gun('shotgun'); R, S = 0.0125, 0.0131; steel = (1060, 262)
g.flat([(157, 306), (163, 274), (190, 264), (594, 232), (650, 262), (690, 256), (780, 222), (850, 197), (950, 172), (1008, 166), (1020, 172), (1022, 214), (1050, 226), (1196, 226), (1212, 246), (1204, 282), (1010, 291), (900, 300), (800, 325), (762, 344), (730, 360), (702, 384), (680, 424), (660, 429), (600, 405), (572, 398), (212, 521), (190, 526), (179, 510)],
       [(157, 0.0215), (560, 0.0175), (690, 0.0165), (820, 0.0175), (960, 0.0235), (1210, 0.0235)], 9)
for q in (1, -1): g.tube([(1004, 178, 0.0075, 20, q * S * 0.8), (1022, 178, 0.0138, 36, q * S), (1050, 178, 0.0147, 38, q * S), (1068, 178, 0.0147, 38, q * S)], 9, (True, True))
for q in (1, -1): g.flat([(938, 109), (948, 108), (962, 119), (974, 141), (986, 149), (1008, 150), (1006, 166), (984, 180), (958, 168), (954, 146), (944, 124)], 0.0036, 3, side=q * 0.0165)
g.flat([(858, 182), (862, 166), (874, 160), (900, 171), (950, 165), (962, 176), (900, 198), (866, 202)], 0.0052, 3)
g.loop([(796, 322), (828, 328), (850, 350), (872, 368), (912, 376), (960, 371), (990, 354), (1003, 324), (996, 300), (984, 288)], 0.0032, steel)
for x in (884, 936): g.loop([(x, 300), (x - 9, 326), (x + 4, 351)], 0.0028, steel)
g.on('barrels', (1203, 250))
for q in (1, -1): g.tube([(1069, 180, R * 1.12, 33, q * S), (1300, 182, R * 1.06, 31, q * S), (2050, 183, R * 0.94, 30, q * S)], 10, hole=0.0092)
g.tube([(1072, 158, 0.0036, 5, 0, (1300, 146)), (2042, 160, 0.0034, 5, 0, (2000, 146))], 5); g.tube([(2016, 157, 0.002, 4), (2016, 141, 0.0023, 4)], 5)
g.flat([(1214, 206), (1250, 206), (1652, 206), (1669, 222), (1652, 245), (1626, 258), (1246, 284), (1216, 283)], [(1214, 0.0225), (1300, 0.0228), (1669, 0.019)], 8)
OUT['shotgun'] = g.out(g.m(2052, 178), (292 - 147) * g.u, fore=g.m(1290, 281), butt=g.m(158, 400))

# --- The hunting rifle: 1.15 m. Its bolt turns up and comes back ---
g = Gun('hunting_rifle'); steel = (1190, 566)
g.flat([(155, 690), (165, 656), (190, 650), (583, 626), (628, 650), (650, 650), (790, 606), (850, 588), (985, 588), (1000, 597), (1140, 597), (1165, 580), (1758, 580), (1773, 600), (1768, 630), (1748, 648), (1150, 688), (950, 698), (790, 706), (715, 750), (690, 775), (668, 811), (650, 811), (600, 796), (566, 786), (215, 904), (190, 909), (178, 890)],
       [(155, 0.0215), (560, 0.0175), (700, 0.0165), (850, 0.019), (1000, 0.0212), (1250, 0.0205), (1773, 0.0145)], 9)
g.tube([(1146, 566, 0.0142, 24), (1236, 566, 0.0142, 24), (1240, 568, 0.0128, 21), (1290, 569, 0.0118, 20), (1352, 572, 0.0098, 18), (1900, 573, 0.0088, 18), (2344, 574, 0.0082, 18)], 9, hole=0.0042)
g.tube([(916, 566, 0.0142, 24), (986, 566, 0.0142, 24)], 9); g.flat([(984, 574), (1148, 574), (1148, 594), (984, 594)], 0.0128, 3)
g.tube([(1626, 604, [0.0268, 0.0172], 50), (1650, 604, [0.0268, 0.0170], 50)], 12)
g.flat([(1356, 540), (1378, 528), (1392, 536), (1480, 530), (1504, 546), (1504, 562), (1356, 562)], 0.0045, 3); g.flat([(2214, 560), (2262, 536), (2267, 513), (2299, 517), (2310, 560)], 0.0017, 3)
g.flat([(960, 692), (1142, 684), (1136, 694), (962, 706)], 0.0115, 3)
g.loop([(812, 704), (834, 730), (850, 756), (876, 767), (906, 764), (932, 746), (946, 720), (954, 698)], 0.0032, steel); g.loop([(886, 696), (868, 722), (876, 750)], 0.0028, steel)
g.on('bolt', (897, 566))
g.tube([(816, 572, 0.0072, 15), (828, 572, 0.0076, 15), (829, 568, 0.0092, 17), (862, 568, 0.0092, 17), (863, 566, 0.0106, 20), (880, 566, 0.0106, 20), (881, 566, 0.0078, 12, 0, (1060, 566)), (1150, 566, 0.0078, 12, 0, (1060, 566))], 8)
g.tube([(897, 566, 0.0055, 9, 0.004, (897, 600)), (896, 572, 0.0052, 9, 0.017, (897, 600)), (890, 610, 0.0044, 8, 0.028, (892, 610)), (884, 634, 0.0042, 8, 0.0335, (888, 625))], 6)
g.tube([(885, 632, 0.0045, 9, 0.033, (880, 640)), (883, 642, 0.0086, 18, 0.0345, (880, 650)), (881, 656, 0.0106, 20, 0.0365, (880, 662)), (879, 670, 0.0086, 18, 0.0385, (880, 676)), (878, 678, 0.003, 9, 0.0395, (880, 684))], 8)
OUT['hunting_rifle'] = g.out(g.m(2346, 574), (692 - 514) * g.u, fore=g.m(1330, 676), butt=g.m(156, 780))

# --- The speargun: 95 cm with its spear, which is 80 of it. Two rubbers a side, stretched to the spear or slack ---
g = Gun('speargun'); steel = (560, 966); rub = (1000, 958)
g.flat([(360, 976), (500, 977), (1935, 985), (2034, 986), (2050, 1000), (2040, 1030), (1986, 1054), (1935, 1060), (730, 1068), (470, 1064), (440, 1049), (360, 1045)], [(360, 0.0165), (1000, 0.017), (2050, 0.0125)], 6)
g.flat([(328, 972), (345, 961), (374, 962), (381, 974), (380, 1045), (366, 1058), (330, 1058)], 0.0195, 6)
g.flat([(462, 1058), (562, 1058), (556, 1114), (541, 1130), (533, 1150), (533, 1174), (511, 1200), (498, 1240), (498, 1262), (503, 1280), (478, 1291), (386, 1262), (379, 1250), (405, 1182), (460, 1100)], [(379, 0.0135), (480, 0.0155), (562, 0.0125)], 8)
g.loop([(550, 1122), (590, 1138), (668, 1138), (698, 1116), (712, 1082), (722, 1064)], 0.0046, (640, 1136), 6, 7); g.loop([(602, 1060), (603, 1088), (618, 1114)], 0.0028, (608, 1085))
g.flat([(497, 980), (520, 957), (600, 953), (690, 946), (704, 956), (640, 980)], [(497, 0.0085), (704, 0.0055)], 3)
g.tube([(1934, 1010, [0.0272, 0.0165], 50), (1976, 1010, [0.0272, 0.0158], 50)], 12)
g.on('bands')
for q in (1, -1): g.tube([(1956, 1030, 0.0042, 8, q * 0.0205, rub), (1300, 990, 0.0042, 8, q * 0.0185, rub), (850, 962, 0.0042, 8, q * 0.0075, rub)], 6); g.tube([(848, 962, 0.0068, 13, q * 0.0072, (838, 948)), (802, 960, 0.0068, 13, q * 0.0066, (815, 952))], 6); g.tube([(802, 960, 0.0016, 3, q * 0.0062, steel), (662, 954, 0.0016, 3, q * 0.003, steel)], 4)
g.on('slack')
for q in (1, -1): g.tube([(1956, 1030, 0.0052, 8, q * 0.0205, rub), (1760, 1060, 0.0052, 8, q * 0.024, rub), (1560, 1064, 0.0052, 8, q * 0.0215, rub), (1430, 1030, 0.0052, 8, q * 0.019, rub)], 6); g.tube([(1430, 1030, 0.0072, 13, q * 0.019, (838, 948)), (1384, 1018, 0.0072, 13, q * 0.0185, (815, 952))], 6)
g.on('spear', (1500, 971))
g.tube([(645, 971, 0.0034, 8, 0, (1700, 971)), (2160, 971, 0.0034, 8, 0, (1700, 971))], 6); g.tube([(2160, 971, 0.0052, 12), (2200, 971, 0.0054, 13)], 6)
g.tube([(2198, 972, [0.0075, 0.0045], 16), (2268, 972, [0.0085, 0.0045], 18), (2336, 972, 0.0004, 1)], 6)
for q in (0, 1): g.flat([(2206, 941), (2262, 958), (2270, 966), (2228, 970)] if q else [(2187, 1014), (2228, 974), (2270, 978), (2256, 988)], 0.0016, 2)
OUT['speargun'] = g.out(g.m(2336, 971), (1135 - 940) * g.u, fore=g.m(1140, 1067), butt=g.m(328, 1010))

# --- The lever-action rifle: 95 cm. The lever swings down and forward, and the hammer goes back ---
g = Gun('lever_rifle'); steel = (1230, 420)
g.flat([(168, 531), (180, 503), (260, 491), (576, 454), (632, 482), (660, 479), (800, 431), (828, 532), (806, 542), (206, 777), (192, 771), (187, 750)], [(168, 0.0205), (560, 0.0168), (700, 0.0158), (828, 0.0158)], 8)
g.flat([(794, 434), (870, 402), (904, 372), (926, 351), (946, 344), (1214, 343), (1220, 336), (1266, 336), (1275, 346), (1275, 477), (1226, 484), (1060, 486), (1030, 504), (1012, 522), (986, 522), (940, 505), (900, 506), (828, 531)], 0.0168, 6)
g.flat([(1272, 374), (1794, 374), (1815, 400), (1815, 448), (1794, 467), (1272, 474)], [(1272, 0.0178), (1815, 0.0165)], 8)
g.tube([(1274, 374, 0.0106, 24, 0, (1500, 364)), (1800, 375, 0.0098, 25, 0, (1900, 376)), (2328, 376, 0.0092, 25)], 9, hole=0.0048)
g.tube([(1800, 430, 0.0074, 17), (2310, 430, 0.0074, 17)], 8); g.tube([(1674, 404, [0.0282, 0.0186], 56), (1708, 404, [0.0282, 0.0184], 56)], 12); g.flat([(2206, 392), (2246, 392), (2241, 454), (2212, 454)], 0.0104, 4)
g.flat([(1356, 356), (1358, 338), (1364, 312), (1378, 313), (1386, 331), (1490, 337), (1518, 342), (1518, 356)], 0.0042, 3); g.flat([(2246, 356), (2250, 319), (2276, 326), (2285, 356)], 0.0017, 3)
g.loop([(906, 514), (895, 546), (910, 578)], 0.0028, steel)
g.on('hammer', (872, 398)); g.flat([(853, 338), (862, 331), (874, 336), (892, 361), (914, 364), (906, 378), (884, 404), (846, 414), (838, 412), (852, 392), (878, 380), (877, 360), (868, 344)], 0.0040, 3)
g.on('lever', (1000, 502)); g.loop([(1004, 510), (1006, 556), (986, 586), (942, 605), (898, 602), (868, 592)], 0.0040, steel, 6)
g.loop([(866, 590), (858, 620), (800, 645), (746, 667), (718, 655), (706, 628), (716, 598), (736, 580), (800, 557), (848, 541), (862, 553), (868, 594)], 0.0037, steel, 6); g.loop([(708, 612), (692, 600), (668, 607)], 0.0030, steel)
OUT['lever_rifle'] = g.out(g.m(2330, 376), (506 - 320) * g.u, fore=g.m(1400, 474), butt=g.m(170, 640))

# --- The sawed-off shotgun: 50 cm. The long one cut short ---
g = Gun('sawed_off'); steel = (590, 1205)
g.flat([(154, 1342), (168, 1306), (176, 1280), (226, 1214), (286, 1180), (336, 1158), (400, 1133), (470, 1108), (532, 1096), (546, 1102), (548, 1152), (576, 1170), (706, 1174), (726, 1196), (722, 1226), (660, 1228), (520, 1229), (450, 1240), (376, 1262), (332, 1298), (302, 1345), (276, 1402), (254, 1411), (206, 1402), (160, 1374)], [(154, 0.0165), (300, 0.0168), (420, 0.0185), (520, 0.0232), (726, 0.0232)], 9)
B = lambda x: float(np.interp(x, [590, 1165], [1113, 1138]))                 # (drawn a little turned: its paint runs down to the right)
for q in (1, -1): g.tube([(524, 1116, 0.0075, 18, q * S * 0.8, (556, 1112)), (542, 1116, 0.0138, 36, q * S, (562, 1112)), (566, 1116, 0.0146, 38, q * S, (572, 1112)), (588, 1116, 0.0146, 38, q * S, (582, 1112))], 9)
for q in (1, -1): g.flat([(440, 1041), (456, 1043), (468, 1056), (482, 1076), (520, 1071), (522, 1094), (492, 1101), (474, 1094), (460, 1064), (442, 1052)], 0.0036, 3, side=q * 0.0165)
g.flat([(392, 1110), (394, 1090), (406, 1085), (426, 1098), (466, 1094), (470, 1106), (420, 1124), (400, 1126)], 0.0052, 3)
g.loop([(384, 1260), (406, 1290), (430, 1315), (472, 1326), (530, 1318), (558, 1292), (563, 1262), (551, 1238), (530, 1226)], 0.0032, steel)
for x in (442, 494): g.loop([(x, 1236), (x - 10, 1272), (x + 2, 1297)], 0.0028, steel)
g.on('barrels', (705, 1198))
for q in (1, -1): g.tube([(589, 1117, R * 1.12, 36, q * S, (610, 1114)), (760, 1118, R * 1.06, 36, q * S, (760, 1121)), (1150, 1119, R * 1.0, 36, q * S, (1130, 1136)), (1168, 1119, R * 1.0, 36, q * S, (1160, 1110))], 10, hole=0.0096)
g.tube([(592, 1090, 0.0036, 5, 0, (700, 1070)), (1164, 1092, 0.0036, 5, 0, (1100, 1088))], 5); g.tube([(1150, 1090, 0.002, 4, 0, steel), (1150, 1074, 0.0023, 4, 0, steel)], 5)
g.flat([(728, 1146), (756, 1146), (1086, 1148), (1122, 1178), (1114, 1200), (1086, 1214), (756, 1230), (730, 1228)], [(728, 0.0222), (780, 0.0226), (1122, 0.019)], 8)
OUT['sawed_off'] = g.out(g.m(1170, 1116), (1246 - 1080) * g.u, fore=g.m(900, 1225))

# --- The flare gun: 22 cm. Its barrel tips down to load ---
g = Gun('flare_gun'); steel = (805, 1262); red = (860, 1360)
g.flat([(712, 1313), (780, 1300), (818, 1272), (836, 1236), (844, 1217), (860, 1203), (880, 1203), (884, 1332), (1006, 1334), (1030, 1346), (1033, 1366), (1016, 1380), (900, 1382), (850, 1386), (830, 1400), (824, 1420), (806, 1412), (790, 1410), (765, 1424), (750, 1460), (742, 1510), (738, 1558), (715, 1579), (670, 1577), (616, 1547), (606, 1524), (613, 1480), (632, 1430), (662, 1388), (696, 1350)], [(606, 0.0145), (700, 0.0155), (830, 0.0150), (1033, 0.0145)], 9)
g.tube([(858, 1269, 0.0195, 54, 0, (868, 1269)), (882, 1269, 0.0218, 60, 0, (872, 1269))], 12)
g.loop([(832, 1396), (828, 1430), (848, 1456), (880, 1465), (922, 1460), (946, 1436), (951, 1405), (942, 1378)], 0.0034, red, 6); g.loop([(870, 1384), (866, 1418), (884, 1442)], 0.0028, (866, 1410))
g.on('hammer', (806, 1288)); g.flat([(748, 1229), (766, 1218), (800, 1233), (826, 1227), (836, 1230), (822, 1268), (796, 1292), (756, 1307), (790, 1276), (791, 1260), (768, 1241)], 0.0040, 3)
g.on('barrel', (1010, 1352))
g.tube([(884, 1269, 0.0214, 56), (1044, 1269, 0.0214, 56), (1047, 1269, 0.0202, 52), (1184, 1269, 0.0202, 52), (1188, 1269, 0.0232, 60), (1206, 1269, 0.0232, 60)], 12, hole=0.0158)
g.flat([(990, 1318), (1046, 1318), (1042, 1356), (1030, 1360), (1000, 1356)], 0.0085, 4)
OUT['flare_gun'] = g.out(g.m(1207, 1269), (1428 - 1200) * g.u)

# --- The homemade gun: 35 cm. The door bolt on its side slides back to load it ---
g = Gun('homemade_gun'); rust = (1760, 1136); wood = (2110, 1190)
g.flat([(1329, 1370), (1350, 1312), (1390, 1275), (1455, 1200), (1478, 1132), (1502, 1122), (1592, 1052), (1626, 1040), (1688, 1038), (1696, 1122), (2162, 1128), (2212, 1162), (2196, 1190), (2166, 1225), (1980, 1228), (1916, 1249), (1640, 1248), (1600, 1255), (1566, 1270), (1512, 1350), (1506, 1420), (1492, 1439), (1456, 1447), (1426, 1442), (1346, 1400)], [(1329, 0.0145), (1500, 0.0165), (1700, 0.0185), (2212, 0.0165)], 9)
g.tube([(1684, 1096, 0.0182, 50), (1738, 1096, 0.0182, 50), (1742, 1096, 0.0164, 46), (1872, 1096, 0.0164, 46), (1876, 1096, 0.0188, 52), (1922, 1096, 0.0188, 52), (1926, 1098, 0.0166, 48), (2276, 1100, 0.0166, 48), (2282, 1100, 0.0205, 58), (2322, 1100, 0.0205, 58)], 11, hole=0.0105)
g.flat([(1592, 1124), (1892, 1124), (1892, 1226), (1592, 1226)], 0.0205, 4); g.flat([(1662, 1046), (1664, 1016), (1698, 1012), (1700, 1046)], 0.0055, 3)
for x in (2010, 2042, 2080): g.tube([(x - 8, 1140, [0.0335, 0.0195], 40, 0, (x, 1160)), (x + 8, 1140, [0.0335, 0.0195], 40, 0, (x, 1160))], 10)
g.loop([(1612, 1246), (1618, 1290), (1648, 1336)], 0.0030, (1620, 1280))
g.on('hammer', (1566, 1094)); g.loop([(1566, 1094), (1524, 1044)], 0.0030, (1545, 1070)); g.tube([(1527, 1048, 0.0088, 12, 0, (1525, 1048)), (1519, 1038, 0.0088, 12, 0, (1525, 1048))], 8)
g.on('bolt', (1760, 1173, 0.0262)); g.tube([(1590, 1173, 0.0062, 14, 0.0262), (1932, 1173, 0.0062, 14, 0.0262)], 7); g.tube([(1768, 1176, 0.0042, 9, 0.0275, (1766, 1205)), (1760, 1236, 0.0042, 9, 0.0335, (1762, 1215))], 6)
g.tube([(1760, 1232, 0.0045, 9, 0.0332, (1757, 1238)), (1759, 1243, 0.0092, 20, 0.0343, (1757, 1246)), (1757, 1258, 0.0108, 22, 0.0355, (1757, 1256)), (1755, 1273, 0.0082, 18, 0.0368, (1757, 1264)), (1754, 1281, 0.0028, 8, 0.0374, (1757, 1268))], 8)
OUT['homemade_gun'] = g.out(g.m(2324, 1100), (1292 - 1010) * g.u, fore=g.m(2060, 1226))

# --- The Company's pistol: 20 cm. The steel plate under the grip comes off with its rounds; the knob on its side is pulled back ---
g = Gun('company_pistol'); green = (1100, 560); steel = (2000, 660)
g.flat([(536, 700), (546, 560), (590, 452), (680, 378), (800, 347), (1500, 337), (1570, 352), (1618, 400), (1638, 470), (1642, 720), (1624, 790), (1560, 848), (1500, 866), (1280, 864), (700, 848), (622, 828), (562, 778), (539, 730)], 0.0172, 74, 0.45)
g.flat([(652, 842), (912, 846), (906, 1000), (890, 1080), (842, 1352), (538, 1292), (570, 1150), (640, 960)], [(538, 0.0128), (900, 0.0132)], 34, 0.6)
g.tube([(1560, 570, 0.0168, 130, 0, (1570, 570)), (1650, 570, 0.0168, 130, 0, (1570, 570)), (1652, 570, 0.0128, 100, 0, (1700, 570)), (1936, 570, 0.0128, 100, 0, (1800, 570)), (1938, 570, 0.0140, 106, 0, (1960, 570)), (2084, 570, 0.0140, 106, 0, (1985, 570))], 11, hole=0.0062)
g.flat([(1836, 484), (1880, 412), (1934, 410), (1956, 484)], 0.0026, 10)
g.loop([(962, 850), (946, 950), (990, 1036), (1060, 1058), (1150, 1044), (1214, 980), (1226, 900), (1244, 850)], 0.0034, green, 6, 20); g.loop([(1030, 850), (1036, 940), (1070, 998)], 0.0030, (1040, 920), 5, 18)
for q in (1, -1): g.post(930, 712, q * 0.0165, q * 0.0184, 0.0078, 60, 12, True)
g.on('knob', (730, 588)); g.post(730, 588, 0.0160, 0.0262, 0.0080, 62); g.post(730, 588, -0.0160, -0.0262, 0.0080, 62)
g.on('mag', (690, 1330)); g.flat([(530, 1284), (872, 1344), (880, 1366), (864, 1420), (800, 1436), (516, 1356), (520, 1300)], 0.0146, 16)
OUT['company_pistol'] = g.out(g.m(2086, 570), (1086 - 408) * g.u)

# --- The revolver's paint: laid on both sides of the shape it has. Its cylinder has one groove and the steel beside it, six times round ---
d = json.load(open(os.path.join(ROOT, 'public/assets/props/revolver.json'))); p = np.array(d['pos']).reshape(-1, 3); lo, hi = p.min(0), p.max(0); cy = np.array(d['cyl']['pos']).reshape(-1, 3); at = np.array(d['cyl']['at'])
def rv(q): return uv('revolver', 247 + (hi[2] - q[2]) / (hi[2] - lo[2]) * (2250 - 247), 1282 - (q[1] - lo[1]) / (hi[1] - lo[1]) * (1282 - 381))
tex = [x for q in p for x in rv(q)]
r = np.hypot(cy[:, 0], cy[:, 1]); ang = np.degrees(np.arctan2(cy[:, 1], cy[:, 0])); edge = r > r.max() * 0.97; rim = sorted(set(np.round(ang[edge] % 60, 0))); z0, z1 = cy[:, 2].min(), cy[:, 2].max()
print('cylinder: its rim at', rim[:12], 'least radius at the front', round(float(r[(cy[:, 2] < z0 + (z1 - z0) * 0.2)].min() / r.max()), 2))
ctex = []
for t in range(0, len(cy), 3):
    T = cy[t:t + 3]; c = T.mean(0); base = round(math.degrees(math.atan2(c[1], c[0])) / 60) * 60
    for q in T:
        a = (math.degrees(math.atan2(q[1], q[0])) - base + 180) % 360 - 180; k = math.hypot(q[0], q[1]) / r.max(); ctex += uv('revolver', 866 + (z1 - q[2]) / (z1 - z0) * (1190 - 866), 652 - max(-80, min(80, a / 30 * 77)) * (1 if k > 0.6 else k))
_, dx, dy, *_ = place['disc']; h, w = atlas['short'].shape[:2]; OUT['disc'] = [round(q, 4) for q in ((dx + D / 2) / w, 1 - (dy + D / 2) / h, D * 0.47 / w, D * 0.47 / h)]                 # (the Company's mark on brass: its middle there, and how far it goes)
OUT['revolver'] = {'sheet': 'short', 'uv': [int(round(x * 4096)) for x in tex], 'cyl': [int(round(x * 4096)) for x in ctex]}

json.dump(OUT, open(os.path.join(ROOT, 'src/data/guns.json'), 'w'), separators=(',', ':'))
print({k: a.shape for k, a in atlas.items()}, [os.path.getsize(os.path.join(ROOT, f'public/assets/props/guns_{k}.jpg')) for k in atlas], os.path.getsize(os.path.join(ROOT, 'src/data/guns.json')))
for k, o in OUT.items():
    if isinstance(o, dict) and 'parts' in o:
        v = np.concatenate([np.array(p['v']).reshape(-1, 5)[:, :3] / 1e4 + p['at'] for p in o['parts'].values()]); print(k, 'faces', sum(len(p['f']) // 3 for p in o['parts'].values()), 'long', round(np.ptp(v[:, 2]), 3), 'behind the hand', round(v[:, 2].max(), 3), 'tall', round(np.ptp(v[:, 1]), 3), 'wide', round(np.ptp(v[:, 0]), 3), 'muzzle', o['muzzle'], 'sight', o['sight'], list(o['parts']))
if len(sys.argv) > 1:
    for k, a in atlas.items(): cv2.imwrite(os.path.join(sys.argv[1], f'guns_{k}.jpg'), a)

#!/usr/bin/env python3
"""The hand weapons and the torch of phase 4's build B (D-141), made from Matt's pictures (art/weapons/weapons-1-work-tools.jpg and
weapons-2-clubs-and-torch.jpg): one picture with all their paint, public/assets/props/arms.jpg, and their shapes, src/data/arms.json, which
src/arms.js puts in the world. (The pry bar, the machete and the watch's club were made before: make_pry_bar.py, make_machete.py, make_watch_gear.py.)

Everything on a sheet is drawn the same height, so the sizes are the Art tab's (stage 4), and shafts and grips are drawn too thick, so they are made
as thin as its notes say. A weapon stands along +y from the middle of the right fist, which is at the origin; +z is the way it is swung: the edge, the
point of a hook, the flat of the shovel.
Usage: python3 tools/make_arms.py [folder for a look at it]"""
import json, math, os, sys, cv2, numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
SHEETS = {1: 'weapons-1-work-tools.jpg', 2: 'weapons-2-clubs-and-torch.jpg'}
K, PAD, INK = 0.54, 7, 11                                    # the paint's size beside the picture's; room round each piece; how much of the outline is taken off
# sheet, the box each piece is in on it, and what is painted over before it is cut (the torch's scrap of rag, the baton's blank disc)
CUT = {'gutting_knife': (1, (225, 211, 173, 1259), []), 'boat_hook': (1, (665, 191, 214, 1277), []), 'gaff': (1, (1031, 196, 347, 1274), []), 'sickle': (1, (1475, 333, 444, 1135), []),
       'shovel': (1, (2025, 195, 325, 1272), []), 'belaying_pin': (2, (209, 201, 152, 1302), []), 'pipe': (2, (962, 207, 256, 1291), []), 'baton': (2, (1755, 199, 135, 1311), [('disc', 1822, 1058, 44)]),
       'torch': (2, (2095, 206, 199, 1299), [('box', 2095, 628, 2154, 730)])}

imgs = {k: cv2.imread(os.path.join(ROOT, 'art/weapons', f)) for k, f in SHEETS.items()}
cells, at = {}, PAD
for name, (sh, (x, y, w, h), over) in CUT.items():
    p = 16; crop = imgs[sh][y - p:y + h + p, x - p:x + w + p].copy(); mask = (crop.min(axis=2) < 235).astype(np.uint8); mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5)))
    cs, hi = cv2.findContours(mask, cv2.RETR_CCOMP, cv2.CHAIN_APPROX_NONE); i = max(range(len(cs)), key=lambda j: cv2.contourArea(cs[j]) if hi[0][j][3] < 0 else 0)
    full = np.zeros_like(mask); cv2.drawContours(full, cs, i, 1, -1)
    for j in range(len(cs)):
        if hi[0][j][3] == i and cv2.contourArea(cs[j]) > 4000: cv2.drawContours(full, cs, j, 0, -1)      # (the hole in the shovel's grip)
    for o in over:
        if o[0] == 'box': full[o[2] - y + p:o[4] - y + p, max(0, o[1] - x + p - 20):o[3] - x + p] = 0
    fill = cv2.erode(full, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (INK, INK)))
    paint = fill.copy()
    for o in over:
        if o[0] == 'disc': cv2.circle(paint, (o[1] - x + p, o[2] - y + p), o[3], 0, -1)
    size = (round(crop.shape[1] * K), round(crop.shape[0] * K)); tex = cv2.resize(crop, size, interpolation=cv2.INTER_AREA); hole = cv2.resize(1 - paint, size, interpolation=cv2.INTER_NEAREST)
    tex = cv2.inpaint(tex, cv2.dilate(hole, np.ones((3, 3))), 4, cv2.INPAINT_TELEA); cells[name] = {'tex': tex, 'at': (at, PAD), 'o': (x - p, y - p), 'mask': fill}; at += size[0] + PAD
W, H = at, max(c['tex'].shape[0] for c in cells.values()) + 2 * PAD
# (The Company's mark on its brass disc: Matt's picture of it, the Art chat, Dec 25. A place of its own at the end of the sheet.)
D = 96; W += D + PAD; W += -W % 4; H += -H % 4; atlas = np.full((H, W, 3), (70, 84, 96), np.uint8)
for c in cells.values(): X, Y = c['at']; h, w = c['tex'].shape[:2]; atlas[Y:Y + h, X:X + w] = c['tex']
sh, (bx, by, bw, bh), _ = CUT['baton']; r = 30; brass = cv2.resize(imgs[2][1058 - r:1058 + r, 1822 - r:1822 + r], (D, D), interpolation=cv2.INTER_CUBIC); DX, DY = W - D - PAD, PAD
mk = os.path.join(ROOT, 'art/weapons/company-mark-new.png')
if os.path.exists(mk):
    m = cv2.resize(cv2.imread(mk, cv2.IMREAD_UNCHANGED), (int(D * 0.84),) * 2, interpolation=cv2.INTER_AREA); o = (D - m.shape[0]) // 2; a = m[:, :, 3:4].astype(float) / 255 * 0.82; q = brass[o:o + m.shape[0], o:o + m.shape[1]]
    q[:] = (q * (1 - a) + np.array([30, 58, 74]) * a).astype(np.uint8)                                   # (cut into the brass: darker than it)
atlas[DY:DY + D, DX:DX + D] = brass
# (The game's pictures are at most 1024 wide. Where the paint is on the sheet is kept as a share of it, so the shapes are the same at any size.)
cv2.imwrite(os.path.join(ROOT, 'public/assets/props/arms.jpg'), cv2.resize(atlas, (1024, round(H * 1024 / W / 4) * 4), interpolation=cv2.INTER_AREA), [cv2.IMWRITE_JPEG_QUALITY, 92])

class Shape:
    """Points in metres [thickness, up, ahead], each with the place on the sheet its paint is from."""
    def __init__(s, name): s.name, s.v, s.f, s.c = name, [], [], cells[name]; s.mask = s.c['mask']
    def uv(s, px, py): X, Y = s.c['at']; ox, oy = s.c['o']; return ((X + (px - ox) * K) / W, 1 - (Y + (py - oy) * K) / H)
    def put(s, p, px, py): s.v.append((*p, *s.uv(px, py))); return len(s.v) - 1
    def row(s, py):
        """The middle and half the width of what is drawn at that height."""
        ox, oy = s.c['o']; xs = np.nonzero(s.mask[int(round(py - oy))])[0]; return ox + (xs[0] + xs[-1]) / 2, (xs[-1] - xs[0]) / 2
    def tube(s, P, n=8, cap=(True, True)):
        """P: [ahead, up, radius in the picture's plane, radius across it, picture x, y, its radius there]."""
        rings = []
        for i, p in enumerate(P):
            a, b = P[max(0, i - 1)], P[min(len(P) - 1, i + 1)]; t = np.array([b[0] - a[0], b[1] - a[1]]); t /= np.linalg.norm(t) or 1; tp = np.array([b[4] - a[4], b[5] - a[5]], float); tp /= np.linalg.norm(tp) or 1
            nz, ny = t[1], -t[0]; qx, qy = -tp[1], tp[0]                                                   # (square to the way it runs, in metres and in the picture)
            if qx * nz * s.lead < 0: qx, qy = -qx, -qy
            ring = []
            for k in range(n):
                w = (k + 0.5) / n * 2 * math.pi; c, d = math.cos(w), math.sin(w); ring.append(s.put((d * p[3], p[1] + ny * c * p[2], p[0] + nz * c * p[2]), p[4] + qx * c * p[6] * 0.93, p[5] + qy * c * p[6] * 0.93))
            rings.append(ring)
        for A, B in zip(rings, rings[1:]):
            for k in range(n): j = (k + 1) % n; s.f += [(A[k], B[j], A[j]), (A[k], B[k], B[j])]
        for end, R in ((0, rings[0]), (1, rings[-1])):
            if cap[end]:
                for k in range(1, n - 1): s.f.append((R[0], R[k], R[k + 1]) if end == 0 else (R[0], R[k + 1], R[k]))
    def plate(s, S):
        """A blade: S, one row after another along it, each a list from the back to the edge of [ahead, up, half as thick, picture x, y, bent (metres off flat)]."""
        F = [[s.put((q[2] + (q[5] if len(q) > 5 else 0), q[1], q[0]), q[3], q[4]) for q in r] for r in S]; B = [[s.put((-q[2] + (q[5] if len(q) > 5 else 0), q[1], q[0]), q[3], q[4]) for q in r] for r in S]; m = len(S[0])
        quad = lambda a, b, c, d: s.f.extend([(a, b, c), (a, c, d)])
        for i in range(len(S) - 1):
            for k in range(m - 1): quad(F[i][k], F[i][k + 1], F[i + 1][k + 1], F[i + 1][k]); quad(B[i][k + 1], B[i][k], B[i + 1][k], B[i + 1][k + 1])
            quad(B[i][0], F[i][0], F[i + 1][0], B[i + 1][0]); quad(F[i][-1], B[i][-1], B[i + 1][-1], F[i + 1][-1])
        for k in range(m - 1): quad(F[0][k], B[0][k], B[0][k + 1], F[0][k + 1]); quad(F[-1][k + 1], B[-1][k + 1], B[-1][k], F[-1][k])
    def out(s):
        v = np.array(s.v); f = np.array(s.f)
        # (every face turned outward is made sure of by hand: here the sum over the whole shape says whether it is inside out)
        vol = sum(np.dot(v[a, :3], np.cross(v[b, :3], v[c, :3])) for a, b, c in f); f = f if vol > 0 else f[:, ::-1]
        return {'v': [int(round(q * (1e4 if i < 3 else 4096))) for p in v for i, q in enumerate(p)], 'f': f.flatten().tolist()}
def shape(name, lead=1): s = Shape(name); s.lead = lead; return s
G = {}

# --- The gutting knife: 25 cm. Its edge is on the right of the picture ---
s = shape('gutting_knife'); u = 0.25 / 1259; cx, fist = 312, 1190; m = lambda px, py: ((px - cx) * u, (fist - py) * u)
rows = []
for py in (874, 800, 700, 600, 552, 540, 470, 390, 320, 270, 235):
    c, r = s.row(py); a, b, e = c - r, c + r * 0.42, c + r; t = 0.0013 if py > 300 else 0.0010; rows.append([(*m(a, py), t, a, py), (*m(b, py), t * 0.9, b, py), (*m(e, py), 0.0001, e, py)])
rows.append([(*m(248, 214), 0.0004, 250, 222), (*m(249, 214), 0.0004, 251, 222), (*m(250, 214), 0.0001, 252, 222)]); s.plate(rows)
P = []
for py in (1464, 1440, 1400, 1340, 1250, 1160, 1060, 960, 905, 886): c, r = s.row(py); q = m(c, py); P.append((*q, r * u * (0.8 if py in (1464, 886) else 1), 0.0062 if py in (1464, 886) else 0.0092, c, py, r))
s.tube(P); G['gutting_knife'] = s.out()

# --- The boat hook: 1.8 m, 30 cm of it iron. The hook is on the right ---
s = shape('boat_hook'); u = 0.30 / 441; cx, slim, foot = 708, 0.62, -0.5; up = lambda py: foot + 1.5 + (632 - py) * u if py < 632 else foot + 1.5 * (1468 - py) / (1468 - 632)
P = []
for py in (628, 560, 480, 400, 330, 270, 225, 200): r = min(s.row(py)[1], 34 * (py - 185) / 215 + 1) if py < 480 else s.row(py)[1]; r = r if py > 500 else {480: 34, 400: 30, 330: 25, 270: 17, 225: 9, 200: 3}[py]; P.append((0, up(py), r * u * slim, r * u * slim, cx, py, r))
s.tube(P)
P = [(728, 412, 24), (752, 386, 22), (792, 378, 20), (830, 392, 17), (856, 424, 13), (868, 455, 8), (872, 477, 2)]
s.tube([((px - cx) * u * 0.86, up(py), r * u * 0.5, r * u * 0.5, px, py, r) for px, py, r in P], 6, (False, True))
s.tube([(0, up(py) + (0.03 if py == 640 else 0), 0.0148, 0.0148, *(lambda c: (c[0], py, c[1]))(s.row(py))) for py in (1462, 1300, 1100, 980, 960, 800, 758, 640)]); G['boat_hook'] = s.out()

# --- The gaff: 90 cm. The point of its hook is on the left, and leads ---
s = shape('gaff', -1); u = 0.9 / 1274; hk = 0.72; cx, foot, wood = 1235, -0.10, 0.66; up = lambda py: foot + wood * (1468 - py) / (1468 - 662) if py >= 662 else foot + wood + (662 - py) * u * hk
C = [(1235, 690, 28), (1233, 620, 29), (1236, 572, 30), (1262, 520, 31), (1302, 462, 33), (1334, 400, 34), (1332, 350, 33), (1312, 296, 34), (1276, 252, 33), (1228, 232, 32), (1168, 246, 32), (1118, 278, 32), (1088, 324, 26), (1074, 372, 24), (1064, 418, 20), (1048, 458, 10), (1034, 490, 1.5)]
s.tube([(-(px - cx) * u * hk, up(py), r * u * hk * 0.5, r * u * hk * 0.46, px, py, r) for px, py, r in C], 7, (False, True))
b = lambda px, py, t: (-(px - cx) * u * hk, up(py), t, px, py); s.plate([[b(1076, 404, 0.003), b(1086, 424, 0.003)], [b(1104, 396, 0.0018), b(1100, 408, 0.0018)], [b(1127, 380, 0.0004), b(1126, 383, 0.0004)]])
P = []
for py in (1462, 1300, 1100, 940, 892, 884, 850, 800, 760, 728, 722, 690, 668): c, r = s.row(py); wrap = 726 < py < 890; P.append((0, up(py), 0.0182 if wrap else 0.015, 0.0182 if wrap else 0.015, c, py, r))
s.tube(P); G['gaff'] = s.out()

# --- The sickle: 45 cm. The inside of its curve is the edge, and leads (the left) ---
s = shape('sickle', -1); u = 0.45 / 1135; cx, fist = 1685, 1232; m = lambda px, py: (-(px - cx) * u, (fist - py) * u)
IN = [(1658, 975), (1658, 872), (1712, 838), (1768, 780), (1806, 715), (1820, 650), (1822, 600), (1806, 536), (1775, 480), (1738, 452), (1690, 418), (1630, 392), (1560, 376), (1505, 371), (1484, 370)]
OUT = [(1716, 975), (1722, 938), (1760, 908), (1822, 866), (1874, 800), (1902, 720), (1909, 636), (1896, 556), (1864, 486), (1816, 428), (1760, 386), (1692, 354), (1604, 342), (1530, 354), (1486, 368)]
S = []
for (ix, iy), (ox, oy), i in zip(IN, OUT, range(99)): t = 0.0016 if i < 13 else 0.0007; mx, my = ox + (ix - ox) * 0.62, oy + (iy - oy) * 0.62; S.append([(*m(ox, oy), t, ox, oy), (*m(mx, my), t * 0.9, mx, my), (*m(ix, iy), 0.0001 if i > 1 else t * 0.6, ix, iy)])
s.plate(S); P = []
for py in (1462, 1448, 1410, 1380, 1300, 1200, 1100, 1040, 1004, 990): c, r = s.row(py); k = 0.72; P.append((-(c - cx) * u * 0.4, (fist - py) * u, r * u * k, r * u * k * 0.94, c, py, r))
s.tube(P); G['sickle'] = s.out()

# --- The shovel: 1.1 m. Its picture is the flat of it: across is +x here, and the flat is what lands ---
s = shape('shovel'); u = 1.1 / 1272; cx, fist = 2187, 889; m = lambda px, py: ((px - cx) * u, (fist - py) * u)
rows = []
for py in (594, 570, 480, 400, 330, 290, 262, 236, 214, 203):
    c, r = s.row(py); r = max(2, r); L = [c - r, c - r * 0.5, cx + 0.0, c + r * 0.5, c + r]; b = min(1, r / 150) ** 2; ridge = 0.010 * max(0, (py - 420) / 180); rows.append([(*m(x, py), 0.0011, x, py, h) for x, h in zip(L, (0.019 * b, 0.006 * b, -ridge, 0.006 * b, 0.019 * b))])
s.plate(rows)
s.tube([(0, m(cx, py)[1], a, a * f, cx, py, r) for py, a, f, r in ((768, 0.0195, 1, 36), (700, 0.0185, 1, 34), (620, 0.0175, 1, 32), (560, 0.0135, 0.95, 24), (500, 0.009, 0.9, 16), (446, 0.002, 1, 4))])
s.tube([(0, m(cx, py)[1], 0.0152, 0.0152, *(lambda c: (c[0], py, c[1]))(s.row(py))) for py in (1186, 1100, 1000, 900, 762)])
d = 0.72; q = lambda px, py: ((px - cx) * u * d, m(cx, 1180)[1] + (1180 - py) * u * 0.8)
s.tube([(*q(2187, py), a, b, 2187, py, r) for py, a, b, r in ((1282, 0.021, 0.013, 30), (1240, 0.0215, 0.0155, 40), (1184, 0.0195, 0.0175, 36))])
for sg in (-1, 1): s.tube([(*q(2187 + sg * x, y), 0.0105, 0.0115, 2187 + sg * x, y, 18) for x, y in ((24, 1252), (62, 1290), (97, 1338), (104, 1400), (103, 1450))], 6)
s.tube([(*q(x, 1425), 0.0128, 0.0128, x, 1425, 22) for x in (2098, 2130, 2187, 2244, 2272)])
o = s.out(); v = np.array(o['v']).reshape(-1, 5); v[:, [0, 2]] = np.stack([v[:, 2], -v[:, 0]], 1); o['v'] = v.flatten().tolist(); G['shovel'] = o        # (turned a quarter round, so that the flat leads)

# --- The round ones: the belaying pin (40 cm), the Company's baton (60 cm), the torch (50 cm) ---
def round_one(name, long, rows, fist, slim, n=9, cx=None):
    s = shape(name); (_, (x, y, w, h), _) = CUT[name]; u = long / h; P = []
    for py in rows:
        c, r = s.row(py); k = slim(py) if callable(slim) else slim; P.append((((c - cx) * u * 0.7) if cx else 0, (fist - py) * u, r * u * k, r * u * k, c, py, r))
    s.tube(P, n); return s, u
s, u = round_one('belaying_pin', 0.40, (1494, 1476, 1430, 1360, 1290, 1200, 1130, 1082, 1066, 1040, 1010, 980, 900, 700, 584, 574, 554, 536, 528, 400, 300, 240, 218, 209), 1300, 0.9); G['belaying_pin'] = s.out()
s, u = round_one('baton', 0.60, (1500, 1478, 1450, 1444, 1160, 1150, 1130, 1124, 900, 600, 310, 304, 230, 212, 208), 1330, 0.6)
# (Its disc, a little proud of the front of it.)
r, h, y = 0.0118, 0.0176, (1330 - 1058) * u; n = 12; o = [s.put((h + 0.0012, y, 0), 0, 0)]; s.v[-1] = (h + 0.0012, y, 0, (DX + D / 2) / W, 1 - (DY + D / 2) / H)
for lay, hh in ((0.94, h + 0.0012), (1.0, h - 0.004)):
    for k in range(n): a = k / n * 2 * math.pi; s.v.append((hh, y + r * lay * math.sin(a), -r * lay * math.cos(a), (DX + D / 2 + D * 0.48 * lay * math.cos(a)) / W, 1 - (DY + D / 2 - D * 0.48 * lay * math.sin(a)) / H))
i = o[0] + 1
for k in range(n): j = (k + 1) % n; s.f += [(o[0], i + j, i + k), (i + k, i + j, i + n + j), (i + k, i + n + j, i + n + k)]
G['baton'] = s.out(); G['baton']['disc'] = n * 3
s, u = round_one('torch', 0.50, (1496, 1470, 1340, 1240, 1150, 1040, 940, 860, 760, 660, 632, 622, 590, 540, 460, 380, 300, 250, 226, 214), 1290, lambda py: 0.86 if py > 640 else 0.92, 8, 2190); G['torch'] = s.out()

# --- The pipe: 70 cm, its elbow turned the way it is swung (the right) ---
s = shape('pipe'); u = 0.7 / 1291; cx, foot, shaft, e = 1040, -0.09, 0.61, 0.62; up = lambda py: foot + shaft * (1498 - py) / (1498 - 470) if py >= 470 else foot + shaft + (470 - py) * u * e
P = []
for py in (1492, 1440, 1410, 1404, 1200, 1000, 800, 600, 506, 500, 472): c, r = s.row(py); r2 = 0.0192 if py > 1408 or py < 503 else 0.0172; P.append((0, up(py), r2, r2, c, py, r))
s.tube(P)
s.tube([(0, up(py), r * u * e * 0.86, r * u * e * 0.86, cx, py, r) for py, r in ((452, 62), (444, 74), (410, 74), (402, 60))])
s.tube([((px - cx) * u * e, up(py), r * u * e * 0.86, r * u * e * 0.86, px, py, r) for px, py, r in ((1040, 412, 58), (1040, 370, 62), (1050, 330, 64), (1076, 300, 66), (1112, 286, 66), (1140, 284, 64))])
s.tube([((px - cx) * u * e, up(284), a, a, px, 292, r) for px, a, r in ((1122, 0.0215, 70), (1130, 0.0245, 74), (1176, 0.0245, 60), (1186, 0.0215, 50))], 8, (True, False))
s.tube([((px - cx) * u * e, up(284), a, a, 1175, 292, 16) for px, a in ((1186, 0.0215), (1187, 0.0165), (1150, 0.0155))], 8, (False, True))
G['pipe'] = s.out()

json.dump(G, open(os.path.join(ROOT, 'src/data/arms.json'), 'w'), separators=(',', ':'))
print(W, H, os.path.getsize(os.path.join(ROOT, 'public/assets/props/arms.jpg')), os.path.getsize(os.path.join(ROOT, 'src/data/arms.json')), {k: (len(g['v']) // 5, len(g['f']) // 3) for k, g in G.items()})
for k, g in G.items(): v = np.array(g['v']).reshape(-1, 5)[:, :3] / 1e4; print(k, 'long', round(np.ptp(v[:, 1]), 3), 'ahead', np.round([v[:, 2].min(), v[:, 2].max()], 3), 'thick', np.round([v[:, 0].min(), v[:, 0].max()], 3), 'up', np.round([v[:, 1].min(), v[:, 1].max()], 3))
if len(sys.argv) > 1: cv2.imwrite(os.path.join(sys.argv[1], 'arms_paint.jpg'), atlas)

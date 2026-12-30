#!/usr/bin/env python3
"""The food's paint and outlines (phase 4, build 6, D-155): cut from Matt's picture (art/items/items-2-food-and-drink.jpg) inside its ink lines.
Writes public/assets/props/food.jpg, one sheet with the loaf as it is drawn, the pie's top laid out round, and the three fish laid out straight; and
src/data/food.json: where each is on the sheet, and the three fish as flat nets of points (metres along, up, and how far out each side bulges).
The beer bottle and the pie's tin are made in code (src/models/food.js). Usage: python3 tools/make_food.py"""
import json, os, cv2, numpy as np
from scipy.spatial import Delaunay
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); W = 1024
img = cv2.imread(os.path.join(ROOT, 'art/items/items-2-food-and-drink.jpg')); K = img.shape[1] / 2352
sheet = np.full((W, W, 3), 128, np.uint8); out = {'about': 'Made by tools/make_food.py from art/items/items-2-food-and-drink.jpg.', 'size': W}
def cell(x0, y0, x1, y1):
    c = img[int(y0 * K):int(y1 * K), int(x0 * K):int(x1 * K)].copy(); m = (c.min(axis=2) < 232).astype(np.uint8); m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9)))
    cs, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); f = np.zeros_like(m); cv2.drawContours(f, [max(cs, key=cv2.contourArea)], -1, 1, -1); return c, f
def spread(c, f, grow=0):
    """The paint inside the ink, run out over the ink and the white, so that no edge shows them."""
    inner = cv2.erode(f, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (grow, grow))) if grow else f; hole = (1 - inner).astype(np.uint8); return cv2.inpaint(c, hole, 4, cv2.INPAINT_TELEA)
def put(c, x, y): h, w = c.shape[:2]; sheet[y:y + h, x:x + w] = c; return [round(x / W, 4), round(y / W, 4), round(w / W, 4), round(h / W, 4)]
# --- the loaf, as it is drawn: from in front and a little over it ---
c, f = cell(80, 150, 710, 640); x, y, w, h = cv2.boundingRect(f); c, f = c[y:y + h, x:x + w], f[y:y + h, x:x + w]; k = 420 / w; s = (420, int(h * k))
out['loaf'] = {'at': put(spread(cv2.resize(c, s, interpolation=cv2.INTER_AREA), cv2.resize(f, s, interpolation=cv2.INTER_NEAREST), 9), 0, 0)}
# --- the pie's top: an ellipse in the picture, laid out as the circle it is ---
cx, cy, rx, ry = 1176 * K, 1119 * K, 298 * K, 172 * K; n = 330; src = np.float32([[cx - rx, cy - ry], [cx + rx, cy - ry], [cx - rx, cy + ry]]); dst = np.float32([[0, 0], [n, 0], [0, n]])
top = cv2.warpAffine(img, cv2.getAffineTransform(src, dst), (n, n), flags=cv2.INTER_AREA); disc = np.zeros((n, n), np.uint8); cv2.circle(disc, (n // 2, n // 2), int(n * 0.475), 1, -1); disc &= (top.min(axis=2) < 225).astype(np.uint8); out['pie'] = {'at': put(spread(top, disc), 430, 0)}
# --- the fish: each turned to lie straight, its head to the left ---
def fish(name, box, long, width, at, thick, flat=0.0, step=74, turn=None):
    c, f = cell(*box); ys, xs = np.nonzero(f); p = np.column_stack([xs, ys]).astype(np.float64); mean = p.mean(0); a = turn if turn is not None else np.degrees(np.arctan2(*np.linalg.eigh(np.cov((p - mean).T))[1][:, 1][::-1]))
    if a > 90: a -= 180
    if a < -90: a += 180
    H, Wd = f.shape; pad = 400; M = cv2.getRotationMatrix2D((float(mean[0]), float(mean[1])), a, 1); M[:, 2] += pad; size = (Wd + 2 * pad, H + 2 * pad)
    c = cv2.warpAffine(c, M, size, flags=cv2.INTER_AREA, borderValue=(255, 255, 255)); f = cv2.warpAffine(f, M, size, flags=cv2.INTER_NEAREST); x, y, w, h = cv2.boundingRect(f); c, f = c[y:y + h, x:x + w], f[y:y + h, x:x + w]
    k = width / w; s = (width, int(h * k)); c, f = cv2.resize(c, s, interpolation=cv2.INTER_AREA), cv2.resize(f, s, interpolation=cv2.INTER_NEAREST); rect = put(spread(c, f, 5), *at)
    g = cv2.erode(cv2.copyMakeBorder(f, 2, 2, 2, 2, cv2.BORDER_CONSTANT), np.ones((3, 3)))[2:-2, 2:-2]; cs, _ = cv2.findContours(g, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); C = max(cs, key=cv2.contourArea); P = cv2.approxPolyDP(C, 3.2, True)[:, 0, :].astype(float)
    D = cv2.distanceTransform(g, cv2.DIST_L2, 5); most = D.max(); q = step * width / 1000; pts = [list(v) for v in P]
    for j, yy in enumerate(np.arange(q / 2, s[1], q * 0.8)):
        for xx in np.arange(q / 2 + (j % 2) * q / 2, s[0], q):
            if D[int(yy), int(xx)] > q * 0.3: pts.append([xx, yy])
    # (and down the middle of it, where it is thickest)
    for xx in np.arange(q, s[0] - q, q * 0.9):
        yy = int(np.argmax(D[:, int(xx)])); 
        if D[yy, int(xx)] > q * 0.35 and min(np.hypot(px - xx, py - yy) for px, py in pts) > q * 0.4: pts.append([xx, yy])
    pts = np.array(pts); tri = [t for t in Delaunay(pts).simplices if g[int(min(s[1] - 1, pts[t][:, 1].mean())), int(min(s[0] - 1, pts[t][:, 0].mean()))]]
    m = long / s[0]; bulge = lambda px, py: (lambda d: thick * (flat + (1 - flat) * np.sqrt(max(0, 1 - (1 - min(1, d / (most * 0.92))) ** 2))) if d > 2 else thick * flat * 0.8)(D[int(min(s[1] - 1, py)), int(min(s[0] - 1, px))])
    tri = sorted(tri, key=lambda t: pts[t][:, 0].mean()); T = []
    for t in tri: a_, b_, c_ = pts[t]; T += [int(i) for i in (t if (b_ - a_)[0] * (c_ - a_)[1] - (b_ - a_)[1] * (c_ - a_)[0] < 0 else t[::-1])]
    out[name] = {'at': rect, 'long': long, 'edge': len(P), 'p': [[round((px - s[0] / 2) * m, 4), round((s[1] / 2 - py) * m, 4), round(float(bulge(px, py)), 4), round(px / s[0], 3), round(py / s[1], 3)] for px, py in pts], 't': T}
    print(name, round(a, 1), s, len(pts), len(T) // 3)
fish('fresh_fish', (850, 125, 1535, 645), 0.35, 820, (0, 340), 0.030)
fish('salted_fish', (1625, 110, 2300, 685), 0.30, 455, (0, 756), 0.0085, 0.75, step=92)
fish('smoked_fish', (70, 910, 735, 1445), 0.20, 500, (480, 756), 0.0145, step=84)
cv2.imwrite(os.path.join(ROOT, 'public/assets/props/food.jpg'), sheet, [cv2.IMWRITE_JPEG_QUALITY, 88]); json.dump(out, open(os.path.join(ROOT, 'src/data/food.json'), 'w'), separators=(',', ':'))
print(os.path.getsize(os.path.join(ROOT, 'public/assets/props/food.jpg')), os.path.getsize(os.path.join(ROOT, 'src/data/food.json')))

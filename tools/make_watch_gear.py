#!/usr/bin/env python3
"""The watch's club and its old shotgun (phase 4, build A, D-140), cut from Matt's pictures (art/weapons/weapons-2-clubs-and-torch.jpg and
weapons-3-guns.jpg): their paint, public/assets/props/watch_club.jpg and shotgun.jpg, and their outlines for src/gear.js (src/data/gear.json).
Club: rings up its length, [metres up from the middle of the fist, half its width]. Gun: its side, [metres ahead of the butt, metres above the
barrels' line], laid out for the picture. Usage: python3 tools/make_watch_gear.py"""
import json, os, cv2, numpy as np
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
def cut(name, box, ink):
    img = cv2.imread(os.path.join(ROOT, 'art/weapons', name)); h, w = img.shape[:2]; x0, y0, x1, y1 = [int(a * b) for a, b in zip(box, (w, h, w, h))]; crop = img[y0:y1, x0:x1]
    mask = (crop.min(axis=2) < 235).astype(np.uint8); mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5)))
    cs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea); fill = np.zeros_like(mask); cv2.drawContours(fill, [c], -1, 1, -1)
    fill = cv2.erode(fill, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (ink, ink))); cs, _ = cv2.findContours(fill, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea)
    f = np.zeros_like(mask); cv2.drawContours(f, [c], -1, 1, -1); return crop, f, c, cv2.boundingRect(c)
def paint(crop, f, r, size, out):
    X, Y, W, H = r; tex = cv2.resize(crop[Y:Y + H, X:X + W], size, interpolation=cv2.INTER_AREA); hole = cv2.resize((1 - f[Y:Y + H, X:X + W]).astype(np.uint8), size, interpolation=cv2.INTER_NEAREST)
    tex = cv2.inpaint(tex, cv2.dilate(hole, np.ones((3, 3))), 5, cv2.INPAINT_TELEA); p = os.path.join(ROOT, 'public/assets/props', out); cv2.imwrite(p, tex, [cv2.IMWRITE_JPEG_QUALITY, 90]); print(out, size, os.path.getsize(p))
G = {}
crop, f, c, r = cut('weapons-2-clubs-and-torch.jpg', (0.205, 0, 0.33, 1), 11); X, Y, W, H = r; LONG, GRIP, SLIM = 0.55, 0.075, 0.8; s = LONG / H
rows = [0.004, 0.02, 0.06, 0.12, 0.3, 0.318, 0.45, 0.6, 0.75, 0.8, 0.806, 0.86, 0.884, 0.89, 0.95, 0.985, 0.998]; prof = []
for t in rows:
    y = int(round(Y + H - 1 - t * (H - 1))); xs = np.nonzero(f[y, X:X + W])[0]; prof.append([round(t * LONG - GRIP, 4), round((xs[-1] - xs[0]) / 2 * s * SLIM, 4), round((xs[-1] + xs[0]) / 2 / W, 3), round((xs[-1] - xs[0]) / W, 3), round(t, 3)])
G['club'] = {'long': LONG, 'grip': GRIP, 'rings': prof}; paint(crop, f, r, (128, 768), 'watch_club.jpg')
crop, f, c, r = cut('weapons-3-guns.jpg', (0.05, 0.0, 0.84, 0.31), 9); X, Y, W, H = r; LONG = 1.10; s = LONG / W
poly = cv2.approxPolyDP(c, 5.0, True)[:, 0, :].astype(float)
# (The barrels' middle line: half way down what is there near the muzzle.)
ys = np.nonzero(f[Y:Y + H, X + int(W * 0.9)])[0]; mid = Y + (ys[0] + ys[-1]) / 2
G['gun'] = {'long': LONG, 'side': [[round((x - X) * s, 4), round((mid - y) * s, 4)] for x, y in poly], 'box': [0, round((mid - Y - H) * s, 4), LONG, round((mid - Y) * s, 4)], 'barrel': round((ys[-1] - ys[0]) / 2 * s, 4)}
paint(crop, f, r, (1024, 256), 'shotgun.jpg')
json.dump(G, open(os.path.join(ROOT, 'src/data/gear.json'), 'w'), separators=(',', ':')); print(len(poly), G['gun']['box'], G['gun']['barrel'], G['club']['rings'])
v = cv2.imread(os.path.join(ROOT, 'public/assets/props/shotgun.jpg')); v2 = cv2.rotate(cv2.imread(os.path.join(ROOT, 'public/assets/props/watch_club.jpg')), cv2.ROTATE_90_CLOCKWISE); cv2.imwrite('/tmp/w/a/gear.jpg', np.vstack([v, cv2.resize(v2, (1024, 170))]))

#!/usr/bin/env python3
"""The machete's paint and outline (phase 4, build 4, D-137): cut from Matt's picture (art/weapons/weapons-2-clubs-and-torch.jpg),
public/assets/props/machete.jpg, and its outline printed for src/bar.js (metres up from the fist, and toward the edge).
Usage: python3 tools/make_machete.py"""
import json, os, cv2, numpy as np
ROOT = os.path.join(os.path.dirname(__file__), '..')
img = cv2.imread(os.path.join(ROOT, 'art/weapons/weapons-2-clubs-and-torch.jpg')); h, w = img.shape[:2]
x0, x1 = int(w * 0.535), int(w * 0.625); crop = img[:, x0:x1]
mask = (crop.min(axis=2) < 235).astype(np.uint8); mask = cv2.morphologyEx(mask, cv2.MORPH_CLOSE, np.ones((5, 5)))
cs, _ = cv2.findContours(mask, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea)
# (inside the ink line, so that no outline is painted on the steel)
fill = np.zeros_like(mask); cv2.drawContours(fill, [c], -1, 1, -1); fill = cv2.erode(fill, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (13, 13)))
cs, _ = cv2.findContours(fill, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE); c = max(cs, key=cv2.contourArea)
X, Y, W, H = cv2.boundingRect(c)
LONG, SLIM, GRIP = 0.65, 0.78, 0.068               # real length; drawn wider than it is made; from the butt to the middle of the fist
s = LONG / H
poly = cv2.approxPolyDP(c, 5.0, True)[:, 0, :].astype(float)
mid = X + W * 0.62                                 # the line the fist is round: the middle of the handle
out = [[round((Y + H - y) * s - GRIP, 4), round((mid - x) * s * SLIM, 4), round((x - X) / W, 3), round(1 - (y - Y) / H, 3)] for x, y in poly]
# (Spread the steel's own colours out over the ink and the white, so the sides show none of them.)
tex = crop[Y:Y + H, X:X + W].copy(); hole = (1 - fill[Y:Y + H, X:X + W]).astype(np.uint8); small = cv2.resize(tex, (128, 1024), interpolation=cv2.INTER_AREA); hs = cv2.resize(hole, (128, 1024), interpolation=cv2.INTER_NEAREST)
tex = cv2.inpaint(small, cv2.dilate(hs, np.ones((3, 3))), 5, cv2.INPAINT_TELEA)
p = os.path.join(ROOT, 'public/assets/props/machete.jpg'); cv2.imwrite(p, tex, [cv2.IMWRITE_JPEG_QUALITY, 90])
print(len(out), json.dumps(out)); print(X, Y, W, H, os.path.getsize(p))
v = cv2.resize(crop[Y - 20:Y + H + 20, X - 20:X + W + 20], None, fx=0.5, fy=0.5); cv2.imwrite('/tmp/w/mach.jpg', np.hstack([v, cv2.resize(tex, (v.shape[1], v.shape[0]))]))

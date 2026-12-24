#!/usr/bin/env python3
"""The pry bar's paint (phase 4, build 3, D-133): Matt's picture (art/weapons/pry-bar.jpg) taken off along the bar's own
middle line, from the tip of the chisel to the ends of the claws, and laid out straight as one strip:
public/assets/props/pry_bar.jpg. The shape is made in code (src/bar.js), which reads the strip by the same marks.
Usage: python3 tools/make_pry_bar.py"""
import json, os, cv2, numpy as np
ROOT = os.path.join(os.path.dirname(__file__), '..')
K = 2496 / 2352                       # (the marks below were read off a smaller copy of the picture)
# x, y of the middle line, half the bar's width there (pixels, inside the ink line), and how far along the real bar (metres from the grip).
MARKS = [(228, 1300, 58, -0.165), (330, 1262, 74, -0.147), (465, 1210, 78, -0.118), (595, 1160, 66, -0.092), (612, 1150, 76, -0.088), (1055, 862, 76, 0.070), (1075, 848, 62, 0.074),
         (1450, 585, 62, 0.215), (1820, 325, 60, 0.345), (1900, 285, 54, 0.372), (1985, 278, 52, 0.400), (2065, 315, 52, 0.428), (2108, 390, 52, 0.456), (2112, 480, 50, 0.484), (2104, 560, 62, 0.508), (2086, 640, 74, 0.532), (2076, 692, 74, 0.548)]
W, H = 1024, 96
img = cv2.imread(os.path.join(ROOT, 'art/weapons/pry-bar.jpg'))
m = np.array(MARKS, float); m[:, :3] *= K
at = m[:, 3]; s = np.linspace(at[0], at[-1], W)
x, y, half = (np.interp(s, at, m[:, i]) for i in range(3))
k = np.ones(9) / 9; sm = lambda v: np.convolve(np.pad(v, 4, 'edge'), k, 'valid')
x, y = sm(x), sm(y)
dx, dy = np.gradient(x), np.gradient(y); l = np.hypot(dx, dy); nx, ny = -dy / l, dx / l            # (across the bar, from its upper edge to its lower)
for _ in range(6): nx, ny = sm(nx), sm(ny)
v = np.linspace(-1, 1, H)[:, None]
strip = cv2.remap(img, (x + v * half * nx).astype(np.float32), (y + v * half * ny).astype(np.float32), cv2.INTER_AREA)
cv2.imwrite(os.path.join(ROOT, 'public/assets/props/pry_bar.jpg'), strip, [cv2.IMWRITE_JPEG_QUALITY, 90])
print('pry_bar.jpg', strip.shape, os.path.getsize(os.path.join(ROOT, 'public/assets/props/pry_bar.jpg')))

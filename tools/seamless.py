"""Makes a Gemini texture repeat without a visible seam and shrinks it to game size.
Usage: python3 -I tools/seamless.py <in.jpg> <out.jpg> <size> [band] [axes]
band: width of the edge cross-fade as a fraction of the image (default 0.06); axes: xy (default), x, y or none.
Each axis: blend the picture with itself shifted by half, only near the edges, so the wrap matches."""
import sys, cv2, numpy as np
src, out, size = sys.argv[1], sys.argv[2], int(sys.argv[3])
band = float(sys.argv[4]) if len(sys.argv) > 4 else 0.06
axes = sys.argv[5] if len(sys.argv) > 5 else 'xy'
im = cv2.imread(src).astype(np.float32)
for ax, name in ((1, 'x'), (0, 'y')):
    if name not in axes: continue
    n = im.shape[ax]; b = max(2, int(n * band))
    shifted = np.roll(im, n // 2, axis=ax)
    t = np.arange(n, dtype=np.float32)
    d = np.minimum(t, n - 1 - t)                         # distance to the nearest edge
    w = np.clip(1 - d / b, 0, 1); w = w * w * (3 - 2 * w) # smooth fade: 1 at the edge, 0 inside the band
    w = w.reshape((1, n, 1) if ax == 1 else (n, 1, 1))
    im = im * (1 - w) + shifted * w
im = cv2.resize(np.clip(im, 0, 255).astype(np.uint8), (size, size), interpolation=cv2.INTER_AREA)
cv2.imwrite(out, im, [cv2.IMWRITE_JPEG_QUALITY, 86])
a = im.astype(np.float32)
print(out, 'seam L/R %.1f vs %.1f, T/B %.1f vs %.1f' % (np.abs(a[:, 0] - a[:, -1]).mean(), np.abs(a[:, 1:] - a[:, :-1]).mean(), np.abs(a[0] - a[-1]).mean(), np.abs(a[1:] - a[:-1]).mean()))

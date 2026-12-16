"""Cuts a Gemini lineup picture (several figures side by side on white) into one picture per figure, by the white
gaps between them, left to right: art/characters/<name>/<front|back>.jpg. A back picture of a lineup is drawn in
the same order as the front (each figure seen from behind), so the same names go in the same order.
An existing picture is kept as <front|back>_standin.jpg the first time it is replaced.
Usage: python3 -I tools/cut_lineup_picture.py <picture> <front|back> <name1> <name2> ..."""
import sys, os, shutil
import numpy as np, cv2

src, side, names = sys.argv[1], sys.argv[2], sys.argv[3:]
img = cv2.imread(src)
ink = (img.min(2) < 228)
cols = np.convolve(ink.sum(0), np.ones(9) / 9, 'same') > 2          # columns with some of a figure in them
runs, i = [], 0
while i < len(cols):
    if cols[i]:
        j = i
        while j < len(cols) and cols[j]: j += 1
        runs.append([i, j]); i = j
    else: i += 1
runs = [r for r in runs if r[1] - r[0] > img.shape[1] * 0.03]       # drop specks
while len(runs) > len(names):                                       # a figure split by a gap between arm and body
    k = int(np.argmin([runs[n + 1][0] - runs[n][1] for n in range(len(runs) - 1)]))
    runs[k:k + 2] = [[runs[k][0], runs[k + 1][1]]]
if len(runs) != len(names):
    sys.exit(f'found {len(runs)} figures, expected {len(names)}: {runs}')
rows = np.where(ink.any(1))[0]
for (a, b), name in zip(runs, names):
    pad = 24
    crop = img[max(rows.min() - pad, 0):rows.max() + pad, max(a - pad, 0):b + pad]
    out = f'art/characters/{name}/{side}.jpg'
    os.makedirs(os.path.dirname(out), exist_ok=True)
    keep = f'art/characters/{name}/{side}_standin.jpg'
    if os.path.exists(out) and not os.path.exists(keep): shutil.move(out, keep)
    cv2.imwrite(out, crop, [cv2.IMWRITE_JPEG_QUALITY, 92])
    print(f'{out}: {crop.shape[1]} x {crop.shape[0]}')

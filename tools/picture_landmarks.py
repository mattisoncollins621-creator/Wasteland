"""Measures a front + back character picture so it can be wrapped onto a 3D body.
Writes an atlas (front | mirrored back) and a JSON of outline measurements, all in atlas-half pixels.
Usage: python3 -I picture_landmarks.py front.jpg back.jpg out_dir [headless]
"headless": the picture is an outfit with no head (it starts at the top of the collar)."""
import sys, json
import numpy as np, cv2
from scipy import ndimage

front_path, back_path, out_dir = sys.argv[1:4]
HEADLESS = len(sys.argv) > 4 and sys.argv[4] == 'headless'
H = 1536

def load(path, mirror=False):
    img = cv2.imread(path, cv2.IMREAD_COLOR)
    if mirror: img = img[:, ::-1].copy()
    white = (img.min(axis=2) > 228).astype(np.uint8)
    n, labels = cv2.connectedComponents(white, connectivity=4)
    border = np.unique(np.concatenate([labels[0], labels[-1], labels[:, 0], labels[:, -1]]))
    bg = np.isin(labels, border[border != 0]) & (white == 1)
    mask = (~bg).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, labels, stats, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    mask = (labels == 1 + np.argmax(stats[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    ys, xs = np.where(mask)
    return img[ys.min():ys.max() + 1, xs.min():xs.max() + 1], mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]

f_img, f_mask = load(front_path)
b_img, b_mask = load(back_path, mirror=True)
W = int(round(H * f_mask.shape[1] / f_mask.shape[0]))
f_img = cv2.resize(f_img, (W, H), interpolation=cv2.INTER_AREA)
b_img = cv2.resize(b_img, (W, H), interpolation=cv2.INTER_AREA)
f_mask = cv2.resize(f_mask, (W, H), interpolation=cv2.INTER_NEAREST)
b_mask = cv2.resize(b_mask, (W, H), interpolation=cv2.INTER_NEAREST)

def paint_mask(img, mask):
    # For painting only: pockets of the white background closed in by the figure (between an arm and the body where
    # a hand touches the hip) count as background too, so the surface there takes the colours around it, not white.
    # Plain white or cream cloth is never this bright and grey-free across a whole pocket.
    wh = ((img.min(2) > 236) & (img.max(2).astype(int) - img.min(2) < 14) & (mask == 1)).astype(np.uint8)
    n, lab, st, _ = cv2.connectedComponentsWithStats(wh, connectivity=4)
    holes = np.isin(lab, 1 + np.where(st[1:, cv2.CC_STAT_AREA] > mask.size * 0.0004)[0])
    return (mask & ~holes).astype(np.uint8)
def pad_edges(img, mask):
    mask = paint_mask(img, mask)
    inner = cv2.erode(mask, np.ones((7, 7), np.uint8))
    idx = ndimage.distance_transform_edt(inner == 0, return_distances=False, return_indices=True)
    return img[idx[0], idx[1]]
atlas = np.concatenate([pad_edges(f_img, f_mask), pad_edges(b_img, b_mask)], axis=1)
cv2.imwrite(f'{out_dir}/atlas.jpg', atlas, [cv2.IMWRITE_JPEG_QUALITY, 88])

shape = f_mask
def runs(line):
    d = np.diff(np.concatenate([[0], line.astype(np.int8), [0]]))
    return [(int(a), int(b)) for a, b in zip(np.where(d == 1)[0], np.where(d == -1)[0]) if b - a > 3]

# Armpits: first row (below the head) where the outline splits into body + two arms.
arm_row = next(y for y in range(int(H * (0.08 if HEADLESS else 0.15)), H) if len(runs(shape[y])) >= 3)
r = runs(shape[arm_row + 6])
gaps = [int((r[0][1] + r[1][0]) / 2), int((r[-2][1] + r[-1][0]) / 2)]
cut, tops = shape.copy(), []
for gx in gaps:
    yy = arm_row - 1
    while yy >= 0 and not shape[yy, gx]: yy -= 1          # the gap can reach higher on one side: climb to the armpit
    while yy >= 0 and shape[yy, gx]: cut[yy, gx - 2:gx + 3] = 0; yy -= 1
    tops.append(yy)
_, lab = cv2.connectedComponents(cut, connectivity=4)
arm_lab = {'r': int(lab[arm_row + 6, (r[0][0] + r[0][1]) // 2]), 'l': int(lab[arm_row + 6, (r[-1][0] + r[-1][1]) // 2])}
body = int(lab[int(H * 0.4), W // 2])

# Collar: first row below the head that is much wider than the head.
if HEADLESS:
    collar = 0                                          # the picture starts at the top of the collar
else:
    head_w = np.median([b - a for y in range(int(H * 0.02), int(H * 0.06)) for a, b in runs(lab[y] == body)[:1]])
    collar = next(y for y in range(int(H * 0.06), arm_row) if sum(b - a for a, b in runs(lab[y] == body)) > 1.7 * head_w)

# Arms: shoulder, elbow, wrist, fingertip along the arm's main axis, plus widths.
arms = {}
for side, gx, top in (('r', gaps[0], tops[0]), ('l', gaps[1], tops[1])):
    S = np.array([gx, (arm_row + top) / 2], float)
    ys, xs = np.where(lab == arm_lab[side]); pts = np.stack([xs, ys], 1).astype(float)
    c = pts.mean(0); _, _, vt = np.linalg.svd(pts - c, full_matrices=False); v = vt[0]
    if np.dot(v, c - S) < 0: v = -v
    tip = c + v * ((pts - c) @ v).max()
    d = (tip - S) / np.linalg.norm(tip - S); L = np.linalg.norm(tip - S)
    hand = (0.128 if HEADLESS else 0.11) * H              # a hand is roughly 11% of a person's height (a headless picture is ~86% of one)
    Wr = tip - d * hand; E = S + (Wr - S) * 0.5
    t = (pts - S) @ d; perp = np.abs((pts - S) @ np.array([-d[1], d[0]]))
    wid = lambda a, b: float(2 * np.median(perp[(t > a) & (t < b)]))
    arms[side] = dict(S=S.tolist(), E=E.tolist(), W=Wr.tolist(), T=tip.tolist(),
                      w_upper=wid(0.1 * L, np.linalg.norm(E - S)), w_lower=wid(np.linalg.norm(E - S), np.linalg.norm(Wr - S)), w_hand=wid(np.linalg.norm(Wr - S), L))

# Row profiles: trunk (body without arms) and each leg. Above the hem, the coat is split down the middle for the legs.
trunk, leg_r, leg_l = [None] * H, [None] * H, [None] * H
mid_x = None
for y in range(H):
    rr = runs(lab[y] == body)
    if not rr: continue
    a, b = rr[0][0], rr[-1][1]
    trunk[y] = [(a + b) / 2, (b - a) / 2]
    if y > arm_row:
        if len(rr) >= 2 and y > H * 0.45:
            (a1, b1), (a2, b2) = rr[0], rr[-1]
            leg_r[y], leg_l[y] = [(a1 + b1) / 2, (b1 - a1) / 2], [(a2 + b2) / 2, (b2 - a2) / 2]
        else:
            c = (a + b) / 2
            leg_r[y], leg_l[y] = [(a + c) / 2, (c - a) / 2], [(c + b) / 2, (b - c) / 2]
hem = next(y for y in range(int(H * 0.45), H) if len(runs(lab[y] == body)) >= 2)
out = dict(W=W, H=H, headless=HEADLESS, collar=collar, armpit=arm_row, hem=hem, arms=arms, trunk=trunk, leg_r=leg_r, leg_l=leg_l)
json.dump(out, open(f'{out_dir}/landmarks.json', 'w'))
dbg = cv2.cvtColor(shape * 120, cv2.COLOR_GRAY2BGR)
for s in arms.values():
    for k in 'SEWT': cv2.circle(dbg, tuple(int(v) for v in s[k]), 8, (0, 0, 255), -1)
for y in (collar, arm_row, hem): cv2.line(dbg, (0, y), (W, y), (0, 255, 0), 2)
cv2.imwrite(f'{out_dir}/landmarks.jpg', cv2.resize(dbg, (W // 3, H // 3)))
print(f'atlas {atlas.shape[1]}x{atlas.shape[0]}, collar {collar}, armpit {arm_row}, hem {hem}, arm widths', {k: [round(v[x]) for x in ("w_upper", "w_lower", "w_hand")] for k, v in arms.items()})

"""Turns an unrigged, untextured character shape (e.g. from Meshy) into a game character:
 - paints it with the front and back pictures it was made from (atlas.jpg + landmarks.json from picture_landmarks.py)
 - fits a skeleton with the Quaternius bone names, so the converted KayKit animations play on it
 - computes skin weights from the distance to each bone
The head (everything above a slanted cut under the chin and above the hood) is written as its own mesh,
attached to the Head bone, so the game can swap it for another head from the head library. The hole it leaves
in the body becomes a collar that closes in to a neck-sized ring, so any head fits without a gap.
An outfit made without a head (picture_landmarks.py ... headless) is scaled to the collar height given, its arms
are found on the 3D shape (sleeves hide them in the picture), and it gets no head of its own: every person
wearing it takes one from the head library.
Usage: python3 -I fit_character.py shape.glb picture_dir out.glb [height_m] [collar_top_m, headless outfits only]"""
import os, sys, json, struct
import numpy as np, cv2

shape_path, pic_dir, out_path = sys.argv[1:4]
HEIGHT = float(sys.argv[4]) if len(sys.argv) > 4 else 1.80

# ---- read the shape ----
d = open(shape_path, 'rb').read()
jl = struct.unpack('<I', d[12:16])[0]; G = json.loads(d[20:20 + jl]); BIN = d[20 + jl + 8:]
def acc(i):
    a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]
    n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
    dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
    stride = bv.get('byteStride', 0)
    if stride and stride != n * np.dtype(dt).itemsize:
        size = n * np.dtype(dt).itemsize                 # interleaved: gather each element's bytes
        idx = off + np.arange(a['count'])[:, None] * stride + np.arange(size)[None, :]
        return np.frombuffer(BIN, np.uint8)[idx].copy().view(dt).reshape(-1, n)
    return np.frombuffer(BIN, dt, count=a['count'] * n, offset=off).reshape(-1, n).copy()
prim = G['meshes'][0]['primitives'][0]
P = acc(prim['attributes']['POSITION']).astype(np.float64)
NRM = acc(prim['attributes']['NORMAL']).astype(np.float64)
T = acc(prim['indices']).reshape(-1, 3).astype(np.int64)
lo, hi = P.min(0), P.max(0)
L = json.load(open(f'{pic_dir}/landmarks.json')); W, H = L['W'], L['H']
HEADLESS = L.get('headless', False)
# Optional notes for this outfit (art/characters/<name>/fit.json, copied in by make-character.sh):
#   {"arms": {"l": "cuff", "r": "cuff"}}   what the shape's arm ends in, per side:
#      "hand"   (default) a hand: the wrist is a hand's length above the lowest point
#      "cuff"   an empty sleeve end at the wrist (clothes drawn with no hands): the wrist is at the sleeve end
#      "elbow"  a sleeve rolled to the elbow with no forearm: the elbow is just inside the sleeve end
#      "mirror" this arm's hand is fused to something: take the elbow and wrist heights from the other arm
#   tools/graft_arms.py then adds the missing hands or forearms from another outfit.
#   {"part_sleeves": true}   the forearms are drawn against the coat: part the sleeves from it up to the elbow
#   {"graft": [...]}         hands, forearms or sleeves to add from another outfit: see tools/graft_arms.py
FIT = json.load(open(f'{pic_dir}/fit.json')) if os.path.exists(f'{pic_dir}/fit.json') else {}
if HEADLESS:
    # No head to measure by: the shape is scaled so the top of its collar is at the height given (all the outfits
    # from one Meshy lineup share one scale, so give each its height in that scale).
    s = float(sys.argv[5]) / (hi[1] - lo[1])
else:
    s = HEIGHT / (hi[1] - lo[1])
P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s
lo, hi = P.min(0), P.max(0)

# ---- the picture, lined up with the shape by their outlines ----
def to_mesh(px, py):          # picture pixel -> shape metres (front view)
    return lo[0] + px / W * (hi[0] - lo[0]), hi[1] - py / H * (hi[1] - lo[1])
def to_uv(x, y, side):        # shape metres -> atlas UV
    return ((x - lo[0]) / (hi[0] - lo[0])) * 0.5 + 0.5 * side, (hi[1] - y) / (hi[1] - lo[1])
def row(rows, y):
    r = int(np.clip(round((hi[1] - y) / (hi[1] - lo[1]) * H), 0, H - 1))
    while rows[r] is None: r += 1 if r < H / 2 else -1
    cx, hw = rows[r]; return to_mesh(cx, 0)[0], hw / W * (hi[0] - lo[0])

# ---- headless outfits: arms from the 3D shape ----
HEAD_Y = 1.532 * HEIGHT / 1.80          # the Head bone, as on the fisherman: every library head is fitted to it
SHOULDER_Y = 1.36 * HEIGHT / 1.80       # shoulder joints
def section_loops(y):
    """Closed outlines where the surface crosses height y, as arrays of points."""
    global WELDED
    if 'WELDED' not in globals():                        # join vertices split at seams, so outlines close
        _, w = np.unique(np.round(P / 1e-6).astype(np.int64), axis=0, return_inverse=True)
        WELDED = w.ravel()[T]
    TW = WELDED
    rep = np.zeros(TW.max() + 1, np.int64); rep[TW.ravel()] = T.ravel(); PW = P[rep]
    above = PW[:, 1] > y
    cnt = above[TW].sum(1); tri = TW[(cnt == 1) | (cnt == 2)]
    parent = {}
    def find(a):
        while parent[a] != a: parent[a] = parent[parent[a]]; a = parent[a]
        return a
    for t in tri:
        es = [(min(t[i], t[j]), max(t[i], t[j])) for i, j in ((0, 1), (1, 2), (2, 0)) if above[t[i]] != above[t[j]]]
        for e in es: parent.setdefault(e, e)
        if len(es) == 2:
            ra, rb = find(es[0]), find(es[1])
            if ra != rb: parent[ra] = rb
    groups = {}
    for e in parent:
        a, b = PW[e[0]], PW[e[1]]; groups.setdefault(find(e), []).append(a + (b - a) * ((y - a[1]) / (b[1] - a[1])))
    return [np.array(g) for g in groups.values() if len(g) >= 6]
ARM_TOP = {}                            # per side: the highest level where the arm is still apart from the body
ARM_END = {}                            # per side: the middle of the shape's arm at its lowest level (a hand, a cuff or a rolled sleeve)
ARM_R = {}                              # per side: the sleeve's half-width where the arm hangs clear of the body
def arms_from_shape():
    """Forearms and hands hang clear of the body in 3D even where the picture shows them against the coat:
    follow each one's outline up from the hand, fit a line, and put the shoulder on the body's outline."""
    arms, zs = {}, {}
    torso = max(section_loops(SHOULDER_Y), key=len)
    for side, sg in (('l', 1), ('r', -1)):
        pts = []
        for y in np.arange(0.65 * k, 1.30 * k, 0.01):
            # an arm: a small outline whose inner edge is outside the legs
            cands = [g for g in section_loops(y) if sg * g[:, 0].mean() > 0.2 and (g[:, 0].min() if sg > 0 else -g[:, 0].max()) > 0.16
                     and 0.02 < np.ptp(g[:, 0]) < 0.2]
            if cands:
                g = max(cands, key=lambda g: sg * g[:, 0].mean())
                pts.append((y, (g[:, 0].min() + g[:, 0].max()) / 2, (g[:, 2].min() + g[:, 2].max()) / 2, max(np.ptp(g[:, 0]), np.ptp(g[:, 2])) / 2))
        pts = np.array(pts)
        # the longest unbroken run of levels is the arm (skip stray bits such as a hanging tool)
        breaks = np.where(np.diff(pts[:, 0]) > 0.025)[0]
        run = max(np.split(pts, breaks + 1), key=len)
        y_lo, y_hi = run[0, 0], run[-1, 0]
        ARM_TOP[side] = y_hi
        ARM_END[side] = np.array([run[0, 1], y_lo, run[0, 2]])
        ARM_R[side] = float(min(np.percentile(run[:, 3], 90), 0.09))
        # fingertip: the lowest point of the hand
        near = (np.abs(P[:, 0] - run[0, 1]) < 0.07) & (np.abs(P[:, 2] - run[0, 2]) < 0.08) & (P[:, 1] < y_lo + 0.05) & (P[:, 1] > y_lo - 0.03)
        tip = P[near][np.argmin(P[near, 1])] if near.any() else np.array([run[0, 1], y_lo, run[0, 2]])
        fore = run[run[:, 0] > y_lo + 0.08] if (run[:, 0] > y_lo + 0.08).sum() >= 3 else run
        ax_ = np.polyfit(fore[:, 0], fore[:, 1], 1); az_ = np.polyfit(fore[:, 0], fore[:, 2], 1)
        line = lambda y: (np.polyval(ax_, y), np.polyval(az_, y))
        # shoulder: just inside the body's outline at shoulder height, on this side
        tx = torso[:, 0]; edge = tx.max() if sg > 0 else tx.min()
        Sx = edge - sg * 0.065
        band = torso[np.abs(tx - Sx) < 0.04]
        Sz = (band[:, 2].min() + band[:, 2].max()) / 2 if len(band) else 0.0
        Wy = tip[1] + 0.19 * k * 0.95                     # wrist: a hand's length above the fingertip
        Ey = SHOULDER_Y - 0.54 * (SHOULDER_Y - Wy)       # elbow: upper arm a little longer than the forearm
        mode = FIT.get('arms', {}).get(side, 'hand')
        per_y = float(np.hypot(np.hypot(ax_[0], az_[0]), 1.0))   # metres along the arm for each metre of height
        if mode == 'cuff':                                # an empty sleeve end: the wrist is just inside it
            Wy = tip[1] + 0.015
            Ey = SHOULDER_Y - 0.54 * (SHOULDER_Y - Wy)
            ty = Wy - 0.19 * k * 0.95 / per_y; tip = np.array([line(ty)[0], ty, line(ty)[1]])
        elif mode == 'elbow':                             # a sleeve rolled to the elbow: forearm and hand lie beyond the shape
            Ey = tip[1] + 0.045
            Wy = Ey - 0.225 * k / per_y
            ty = Wy - 0.19 * k * 0.95 / per_y; tip = np.array([line(ty)[0], ty, line(ty)[1]])
        Wx, Wz = line(Wy); Ex, Ez = line(Ey if mode == 'elbow' else min(Ey, y_hi))
        arms[side] = {'S': (Sx, SHOULDER_Y), 'E': (Ex, Ey), 'W': (Wx, Wy), 'T': (tip[0], tip[1]), 'line': (ax_, az_)}
        zs[side] = {'S': Sz, 'E': Ez, 'W': Wz, 'T': tip[2]}
        print(f'arm {side} ends in a {mode}: shoulder {SHOULDER_Y:.2f}, elbow {Ey:.2f}, wrist {Wy:.2f}, tip {tip[1]:.2f}')
    for side, other in (('l', 'r'), ('r', 'l')):         # a hand fused to something: joint heights from the other arm
        if FIT.get('arms', {}).get(side) == 'mirror':
            ax_, az_ = arms[side]['line']
            for key in 'EW':
                y = arms[other][key][1]
                arms[side][key] = (float(np.polyval(ax_, y)), y); zs[side][key] = float(np.polyval(az_, y))
            print(f'arm {side}: elbow and wrist heights taken from arm {other}')
    for side in 'lr': arms[side].pop('line')
    return arms, zs

# ---- skeleton: Quaternius bone names, positions from the picture and the shape ----
k = HEIGHT / 1.81                                       # Quaternius body proportions, scaled
def centre_z(x, y, rx=0.06, ry=0.03):
    m = (np.abs(P[:, 0] - x) < rx) & (np.abs(P[:, 1] - y) < ry)
    return float((P[m, 2].min() + P[m, 2].max()) / 2) if m.sum() > 3 else 0.0   # middle of the front and back surfaces
J = {'root': (0, 0, 0)}
arm, arm_z = {}, {}
if HEADLESS:
    arm, arm_z = arms_from_shape()
else:
    for side in 'lr':
        a = L['arms'][side]
        arm[side] = {n: to_mesh(*a[n]) for n in 'SEWT'}
sh_y = (arm['l']['S'][1] + arm['r']['S'][1]) / 2
chin = HEAD_Y if HEADLESS else to_mesh(0, L['collar'])[1]
cx = lambda y: row(L['trunk'], y)[0]
if HEADLESS:       # the shape is centred on its outline, arms included; hands and pouches pull the picture's outline sideways
    cx = lambda y: 0.0
def put(name, x, y, z=None, rx=0.08):
    J[name] = (x, y, centre_z(x, y, rx) if z is None else z)
put('pelvis', cx(0.949 * k), 0.949 * k, rx=0.12)
put('spine_03', cx(sh_y - 0.144 * k), sh_y - 0.144 * k, rx=0.12)
y1, y3 = J['pelvis'][1], J['spine_03'][1]
put('spine_01', cx(y1 + (y3 - y1) * 0.34), y1 + (y3 - y1) * 0.34, rx=0.12)
put('spine_02', cx(y1 + (y3 - y1) * 0.67), y1 + (y3 - y1) * 0.67, rx=0.12)
put('neck_01', cx(sh_y + (chin - sh_y) * 0.45), sh_y + (chin - sh_y) * 0.45, rx=0.06)
put('Head', cx(chin), chin, rx=0.06)
if HEADLESS:
    # Where the head goes, front to back (Matt, Dec 16: "the head goes way back on some of the outfits"). It was the
    # middle of the shape at the Head bone's height, but that height is the top of the collar, and on an open collar
    # (the farmhand's jacket, the salvager's) only the back of the collar is that high: the head sat on the back of
    # the collar with its neck hanging out behind. Now: over the shoulders as on the fisherman (his head joint is
    # 1.2 cm in front of the line between his shoulder joints), and kept inside the collar: clear of its back near
    # the top, and of the front of the neck opening at the first level, going down, where the shape is a full ring.
    strip = np.abs(P[:, 0]) < 0.06
    near_top = strip & (P[:, 1] > hi[1] - 0.035)
    z_back = float(P[near_top, 2].min()) if near_top.sum() > 3 else None
    z_front = None
    for dy in np.arange(0.02, 0.16, 0.01):
        m = strip & (np.abs(P[:, 1] - (hi[1] - dy)) < 0.012)
        if m.sum() > 3 and P[m, 2].max() - P[m, 2].min() >= 0.15: z_front = float(P[m, 2].max()); break
    z_head = (arm_z['l']['S'] + arm_z['r']['S']) / 2 + 0.012
    if z_back is not None and z_front is not None:
        lo_z, hi_z = z_back + 0.065, z_front - 0.05          # room for a neck 5 to 6 cm in radius, and the collar's cloth
        z_head = (lo_z + hi_z) / 2 if lo_z > hi_z else min(max(z_head, lo_z), hi_z)
    print(f'head: {J["Head"][2]:+.3f} by the old rule (the middle of the collar top), now {z_head:+.3f} (shoulders {(arm_z["l"]["S"] + arm_z["r"]["S"]) / 2:+.3f}, collar back {z_back if z_back is None else round(z_back, 3)}, neck front {z_front if z_front is None else round(z_front, 3)})')
    J['Head'] = (J['Head'][0], J['Head'][1], float(z_head))
head_top = (cx(chin), chin + 0.25 * k if HEADLESS else hi[1], J['Head'][2])
for side, sg in (('l', 1), ('r', -1)):
    S, E, Wr, Tp = (arm[side][n] for n in 'SEWT')
    put('clavicle_' + side, J['neck_01'][0] + sg * 0.03 * k, J['neck_01'][1] - 0.02 * k, rx=0.05)
    if HEADLESS:
        z = arm_z[side]
        put('upperarm_' + side, *S, z['S']); put('lowerarm_' + side, *E, z['E']); put('hand_' + side, *Wr, z['W'])
        J['tip_' + side] = (Tp[0], Tp[1], z['T'])
    else:
        put('upperarm_' + side, *S, rx=0.05); put('lowerarm_' + side, *E, rx=0.05); put('hand_' + side, *Wr, rx=0.05)
        J['tip_' + side] = (Tp[0], Tp[1], J['hand_' + side][2])
    hip_y = 0.971 * k; knee_y = 0.542 * k; ankle_y = 0.086 * k
    lx = lambda y: row(L['leg_' + side], y)[0]
    put('thigh_' + side, J['pelvis'][0] + sg * 0.11 * k, hip_y, rx=0.08)
    put('calf_' + side, lx(knee_y), knee_y, rx=0.07)
    put('foot_' + side, lx(ankle_y), ankle_y, rx=0.07)
    ax, _, az = J['foot_' + side]
    near = (np.abs(P[:, 0] - ax) < 0.07) & (P[:, 1] < 0.05)
    toe = float(P[near, 2].max())
    J['ball_' + side] = (ax, 0.015 * k, az + (toe - az) * 0.62)
    J['ball_leaf_' + side] = (ax, 0.015 * k, toe)
PARENT = {'pelvis': 'root', 'spine_01': 'pelvis', 'spine_02': 'spine_01', 'spine_03': 'spine_02', 'neck_01': 'spine_03', 'Head': 'neck_01'}
for sd in 'lr':
    PARENT.update({f'clavicle_{sd}': 'spine_03', f'upperarm_{sd}': f'clavicle_{sd}', f'lowerarm_{sd}': f'upperarm_{sd}', f'hand_{sd}': f'lowerarm_{sd}',
                   f'thigh_{sd}': 'pelvis', f'calf_{sd}': f'thigh_{sd}', f'foot_{sd}': f'calf_{sd}', f'ball_{sd}': f'foot_{sd}', f'ball_leaf_{sd}': f'ball_{sd}'})
ORDER = ['root'] + [n for n in PARENT]                  # parents always listed before children
# Bone segments used for skin weights: (bone, start, end).
SEG = [('pelvis', J['pelvis'], J['spine_01']), ('spine_01', J['spine_01'], J['spine_02']), ('spine_02', J['spine_02'], J['spine_03']),
       ('spine_03', J['spine_03'], J['neck_01']), ('neck_01', J['neck_01'], J['Head']), ('Head', J['Head'], head_top)]
for sd in 'lr':
    SEG += [(f'clavicle_{sd}', J[f'clavicle_{sd}'], J[f'upperarm_{sd}']), (f'upperarm_{sd}', J[f'upperarm_{sd}'], J[f'lowerarm_{sd}']),
            (f'lowerarm_{sd}', J[f'lowerarm_{sd}'], J[f'hand_{sd}']), (f'hand_{sd}', J[f'hand_{sd}'], J[f'tip_{sd}']),
            (f'thigh_{sd}', J[f'thigh_{sd}'], J[f'calf_{sd}']), (f'calf_{sd}', J[f'calf_{sd}'], J[f'foot_{sd}']),
            (f'foot_{sd}', J[f'foot_{sd}'], J[f'ball_{sd}']), (f'ball_{sd}', J[f'ball_{sd}'], J[f'ball_leaf_{sd}'])]

# ---- skin weights: nearest bones win, blended over a few centimetres ----
D = np.zeros((len(P), len(SEG)))
for i, (_, A, B) in enumerate(SEG):
    A, B = np.array(A), np.array(B); ab = B - A
    t = np.clip(((P - A) @ ab) / max(ab @ ab, 1e-9), 0, 1)
    D[:, i] = np.linalg.norm(P - (A + t[:, None] * ab), axis=1)
if HEADLESS:
    # Below where each arm leaves the body, only the arm itself follows the arm bones, and the arm follows only them:
    # the hands hang close beside the coat, and by distance alone the coat would swing out with them.
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    _, wv = np.unique(np.round(P / 1e-6).astype(np.int64), axis=0, return_inverse=True); wv = wv.ravel()
    TWv = wv[T]; nw = wv.max() + 1
    yw = np.zeros(nw); yw[wv] = P[:, 1]
    bridge = np.zeros(len(T), bool)
    gone = np.zeros(len(P), bool)                           # points removed outright (a fused forearm and hand)
    for side in 'lr':
        arm_segs = [i for i, sg_ in enumerate(SEG) if sg_[0] in (f'clavicle_{side}', f'upperarm_{side}', f'lowerarm_{side}', f'hand_{side}')]
        other = [i for i in range(len(SEG)) if i not in arm_segs]
        # Where the arm leaves the body in the shape. An outfit drawn with its forearms against the coat (the trader's
        # left rests on his satchel down to the wrist) says so in fit.json ("part_sleeves": true): its sleeves are
        # parted from the coat up to just above the elbow, or the coat beside a forearm would lift with it.
        cut = max(ARM_TOP[side] - 0.01, J['lowerarm_' + side][1] + 0.06) if FIT.get('part_sleeves') else ARM_TOP[side] - 0.01
        tri = TWv[(yw[TWv] < cut).all(1)]
        e = np.concatenate([tri[:, [0, 1]], tri[:, [1, 2]], tri[:, [2, 0]]])
        _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(nw, nw)), directed=False)
        low = P[:, 1] < cut
        mode = FIT.get('arms', {}).get(side, 'hand')
        # the arm's own piece is the one at the end of the shape's arm (with no hand, the wrist bone lies beyond it)
        wrist = np.array(J['hand_' + side]) if mode == 'hand' else ARM_END[side]
        cand = np.where(low)[0]
        arm_lab = lab[wv[cand[np.argmin(np.linalg.norm(P[cand] - wrist, axis=1))]]]
        # The arm's own piece. When it hangs clear of the body it is the whole piece; when a hand rests on a hanging
        # tool the piece joins a leg, and only what lies close to the arm counts.
        piece = low & (lab[wv] == arm_lab)
        sg = 1 if side == 'l' else -1
        if piece.sum() < 0.3 * low.sum() and (sg * P[piece, 0]).min() > 0.1:
            is_arm = piece
        else:
            # The sleeve's own measured half-width plus a little (it was a flat 8 cm, which took the side of the coat
            # beside the arm for part of the arm: reaching forward then drew a web of coat out from the hip, D-064).
            reach = ARM_R[side] + 0.006
            limb = [i for i in arm_segs if not SEG[i][0].startswith('clavicle')]
            near_arm = D[:, limb].min(1) < reach
            is_arm = piece & near_arm
            if True:
                # A sleeve's surface faces away from the arm's own line; the side of a coat beside it faces towards
                # the arm. Coat that faces the arm stays with the coat, so parting them leaves no strip on the sleeve.
                facing = np.full(len(P), 1.0)
                for i in limb:
                    A_, B_ = np.array(SEG[i][1]), np.array(SEG[i][2]); ab_ = B_ - A_
                    t_ = np.clip(((P - A_) @ ab_) / max(ab_ @ ab_, 1e-9), 0, 1)
                    rad = P - (A_ + t_[:, None] * ab_); dist_ = np.linalg.norm(rad, axis=1)
                    nearest = np.abs(dist_ - D[:, limb].min(1)) < 1e-9
                    facing[nearest] = ((NRM * rad).sum(1) / (dist_ + 1e-9))[nearest]
                # ... and a little further out, cloth that plainly faces away from the arm is still sleeve (a fold at the elbow)
                is_arm = piece & (((D[:, limb].min(1) < reach) & (facing > -0.2)) | ((D[:, limb].min(1) < reach + 0.022) & (facing > 0.35)))
        print(f'arm {side}: {"clear of the body" if is_arm is piece else f"touches the body, kept to {reach * 100:.1f} cm of the arm"}, {int(is_arm.sum())} points, apart from the body below {ARM_TOP[side]:.2f} (parted below {cut:.2f})')
        D0 = D.copy()
        D[np.ix_(low & ~is_arm, arm_segs)] = np.inf
        D[np.ix_(is_arm, other)] = np.inf
        lost = ~np.isfinite(D.min(1)); D[lost] = D0[lost]       # never leave a point without a bone
        if mode == 'mirror':
            # This arm's forearm and hand are fused to something on the body, and graft_arms.py puts a copy of the
            # other arm's in their place: everything along the arm's line below the elbow goes, with the bit of the
            # body it is fused to (the game closes the opening that leaves).
            A = np.array(J['lowerarm_' + side]); B = np.array(J['tip_' + side]); ab = B - A
            tt = np.clip(((P - A) @ ab) / (ab @ ab), 0, 1.08)
            gone |= low & (np.linalg.norm(P - (A + tt[:, None] * ab), axis=1) < ARM_R[side] + 0.03) & (P[:, 1] < A[1] - 0.025)
        if is_arm is not piece:     # only at the hand and below it: higher up, the sleeve itself would be cut open
            below_hand = P[:, 1] < J['hand_' + side][1] + 0.05
            below_hand = low                             # measured sleeve width: safe to part the sleeve from the coat all the way up
            bridge |= (low & below_hand)[T].all(1) & is_arm[T].any(1) & ~is_arm[T].all(1)
    # Where a hand rests on a hanging rope, tool or coat edge, the strip of surface joining the arm's own piece to
    # the body would stretch as the arm swings (a rope or wrench pulled long). It is cut away: the part in the hand
    # goes with the hand, the part on the belt stays on the belt.
    if gone.any():
        bridge |= gone[T].any(1)
        print(f'removed a fused forearm and hand ({int(gone.sum())} points)')
    if bridge.any():
        T = T[~bridge]
        print(f'cut {int(bridge.sum())} triangles joining a hand to the body (hanging items would stretch)')
    # Crumbs: small pieces left loose by the cut (or loose in the shape to begin with) would float beside the hand.
    TWv = wv[T]
    e = np.concatenate([TWv[:, [0, 1]], TWv[:, [1, 2]], TWv[:, [2, 0]]])
    _, lab = connected_components(coo_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(nw, nw)), directed=False)
    tl = lab[TWv[:, 0]]; sizes = np.bincount(tl, minlength=lab.max() + 1)
    crumbs = sizes[tl] < 0.01 * len(T)
    if crumbs.any():
        T = T[~crumbs]
        print(f'dropped {int(crumbs.sum())} triangles in {len(np.unique(tl[crumbs]))} loose crumbs')
Wt = np.exp(-(D - D.min(1, keepdims=True)) / 0.022)
top = np.argsort(-Wt, 1)[:, :4]
w4 = np.take_along_axis(Wt, top, 1); w4[w4 < 0.02] = 0; w4 /= w4.sum(1, keepdims=True)
bone_index = {n: i for i, n in enumerate(ORDER)}
j4 = np.vectorize(lambda i: bone_index[SEG[i][0]])(top).astype(np.uint8)
j4[w4 == 0] = 0

# ---- paint: each triangle takes the front or back picture by which way it faces ----
fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
side = (fn[:, 2] < 0).astype(np.int64)
keys = (T * 2 + side[:, None]).ravel()
uniq, inv = np.unique(keys, return_inverse=True)
src, sd = uniq // 2, uniq % 2
uv = np.array([to_uv(P[v, 0], P[v, 1], s_) for v, s_ in zip(src, sd)], np.float32)
P2, N2, J2, W2 = P[src].astype(np.float32), NRM[src].astype(np.float32), j4[src], w4[src].astype(np.float32)
T2 = inv.reshape(-1, 3).astype(np.uint16 if len(src) < 65535 else np.uint32)

# ---- split off the head: above a cut that runs under the beard at the front and above the hood at the back ----
hx, hy = J['Head'][0], J['Head'][1]
def is_head(v):
    return (v[:, 1] > hy + 0.015 - 0.5 * v[:, 2]) & (np.abs(v[:, 0] - hx) < 0.14 * k)
head_tri = is_head(P2[T2.reshape(-1)]).reshape(-1, 3).all(1)
def compact(tris):
    used, inv2 = np.unique(tris.reshape(-1), return_inverse=True)
    return used, inv2.reshape(-1, 3)
body_v, body_t = compact(T2[~head_tri])
head_v, head_t = compact(T2[head_tri])
idx_type = lambda n: np.uint16 if n < 65535 else np.uint32
body_t = body_t.astype(idx_type(len(body_v))); head_t = head_t.astype(idx_type(len(head_v)))
HP = (P2[head_v] - np.array(J['Head'], np.float32)).astype(np.float32)     # head mesh lives in the Head bone's space
HN, HUV = N2[head_v], uv[head_v]
if not HEADLESS:
    # Carry the neck 9 cm down from the cut, narrowing a little, as tools/fit_head.py does for library heads: the
    # cut is high at the back (above the hood), so on another body the back of the neck showed a see-through gap.
    from collections import defaultdict
    OT = src[T2[head_tri].astype(np.int64)]                   # the head's triangles in the shape's own vertices
    edges = defaultdict(int)
    for tri_ in OT:
        for u_, v_ in ((tri_[0], tri_[1]), (tri_[1], tri_[2]), (tri_[2], tri_[0])): edges[(min(u_, v_), max(u_, v_))] += 1
    nxt = {}
    for tri_ in OT:
        for u_, v_ in ((tri_[0], tri_[1]), (tri_[1], tri_[2]), (tri_[2], tri_[0])):
            if edges[(min(u_, v_), max(u_, v_))] == 1: nxt[u_] = v_
    loops, seen = [], set()
    for st_ in nxt:
        if st_ in seen: continue
        lp, u_ = [], st_
        while u_ not in seen and u_ in nxt: seen.add(u_); lp.append(u_); u_ = nxt[u_]
        loops.append(lp)
    ring = np.array(max(loops, key=len))
    RP = P[ring].astype(float); cen = RP.mean(0)
    radial = RP - cen; radial[:, 1] = 0; radial /= np.linalg.norm(radial, axis=1, keepdims=True) + 1e-9
    rside = (radial[:, 2] < 0).astype(np.int64)
    rings = []
    for drop, shrink in ((0.0, 1.0), (0.045, 0.96), (0.09, 0.88)):
        q = cen + (RP - cen) * [shrink, 1, shrink]; q[:, 1] = RP[:, 1] - drop; rings.append(q)
    base, L = len(HP), len(ring)
    NP = np.concatenate(rings)
    NUV = np.array([to_uv(x_, y_, sd_) for (x_, y_, _), sd_ in zip(NP, np.tile(rside, 3))], np.float32)
    HP = np.concatenate([HP, (NP - np.array(J['Head'])).astype(np.float32)])
    HN = np.concatenate([HN, np.tile(radial, (3, 1)).astype(np.float32)])
    HUV = np.concatenate([HUV, NUV])
    quads = []
    for kk in range(2):
        for i_ in range(L):
            a_, b_ = base + kk * L + i_, base + kk * L + (i_ + 1) % L
            quads += [(b_, a_, a_ + L), (b_, a_ + L, b_ + L)]
    quads = np.array(quads, np.int64)
    qn = np.cross(HP[quads[:, 1]] - HP[quads[:, 0]], HP[quads[:, 2]] - HP[quads[:, 0]])
    if (qn * HN[quads[:, 0]]).sum() < 0: quads = quads[:, [0, 2, 1]]
    head_t = np.concatenate([head_t.astype(np.int64), quads]).astype(idx_type(len(HP)))
    print(f'carried its own neck 9 cm down from a {L}-point cut')
BP, BN, BUV, BJ, BW = P2[body_v], N2[body_v], uv[body_v], J2[body_v], W2[body_v]

# ---- close the hole the head leaves in the body, so a swapped-in head never shows a gap into it ----
# The opening becomes a collar: a band from the edge of the hole down and in to a neck-sized ring (10 x 9 cm),
# where every head's neck goes in. It is painted with what is just under the opening at the front (the top of
# the jumper or shirt), and the ring is closed off inside the neck.
bt = body_t.astype(np.int64)
_, weld = np.unique(np.round(BP / 1e-5).astype(np.int64), axis=0, return_inverse=True)
weld = weld.ravel(); wt = weld[bt]
directed = np.concatenate([wt[:, [0, 1]], wt[:, [1, 2]], wt[:, [2, 0]]])
und, cnt = np.unique(np.sort(directed, 1), axis=0, return_counts=True)
open_edges = set(map(tuple, und[cnt == 1]))
rep = np.zeros(weld.max() + 1, np.int64); rep[weld] = np.arange(len(weld))     # one body vertex for each welded position
rim = [tuple(e) for e in directed if tuple(sorted(e)) in open_edges and BP[rep[e[0]], 1] > hy - 0.12 and BP[rep[e[1]], 1] > hy - 0.12]
nxt = dict(rim); loops = []
while nxt:
    start = next(iter(nxt)); loop = [start]
    while nxt.get(loop[-1]) is not None and nxt[loop[-1]] != start and len(loop) < 10000: loop.append(nxt.pop(loop[-1]))
    nxt.pop(loop[-1], None); loops.append(loop)
if loops:
    loop = max(loops, key=len); L = len(loop)
    rimP = BP[rep[loop]]
    neck = np.array([hx, hy + 0.012, J['Head'][2]])                     # the ring: just under the middle of every head's neck
    ang = np.arctan2(rimP[:, 2] - neck[2], rimP[:, 0] - neck[0])
    rz = neck[2] + 0.045 * np.sin(ang)
    ringP = np.stack([neck[0] + 0.05 * np.cos(ang), neck[1] - 0.5 * (rz - neck[2]), rz], 1)   # sloped like the head cuts
    # paint it with what is just under the opening at the front (the top of the jumper or shirt), stretched round the collar
    front_v = (BN[:, 2] > 0.5) & (np.abs(BP[:, 0] - hx) < 0.06)
    low = rimP[:, 1].min()
    band = front_v & (BP[:, 1] < low - 0.02) & (BP[:, 1] > low - 0.08)
    # One colour all round: the jumper or shirt's own, taken from the middle of the front (the council elder's band
    # had taken the dark inside of his open coat collar and showed as a black ring under the chin).
    mid_band = band & (np.abs(BP[:, 0] - hx) < 0.035)
    if mid_band.sum() < 3: mid_band = band
    pic = cv2.imread(f'{pic_dir}/atlas.jpg'); ph, pw = pic.shape[:2]
    cols = np.array([pic[min(ph - 1, int(v * ph)), min(pw - 1, int(u * pw))] for u, v in BUV[mid_band]], np.float32)
    lum = cols @ np.array([0.114, 0.587, 0.299], np.float32)
    pick = np.where(mid_band)[0][np.argsort(lum)[int(len(lum) * 0.6)]]      # a little lighter than the middle: cloth, not shadow
    rimUV = np.tile(BUV[pick], (L, 1)); ringUV = rimUV.copy()
    o = len(BP)
    near_w = lambda q: np.argmin(np.linalg.norm(BP - q, axis=1))
    rimW = rep[loop]; ringW = np.array([near_w(q) for q in ringP])
    allP = np.concatenate([rimP, ringP, neck[None]]).astype(np.float32)
    src_w = np.concatenate([rimW, ringW, [near_w(neck)]])
    allUV = np.concatenate([rimUV, ringUV, [BUV[pick]]]).astype(np.float32)
    cap = []
    for i in range(L):
        j = (i + 1) % L; ri, rj, gi, gj = o + i, o + j, o + L + i, o + L + j
        cap += [[rj, ri, gi], [rj, gi, gj], [gj, gi, o + 2 * L]]     # band, band, and the disc closing the ring
    cap = np.array(cap)
    tri_n = np.cross(allP[cap[:, 1] - o] - allP[cap[:, 0] - o], allP[cap[:, 2] - o] - allP[cap[:, 0] - o])
    if tri_n[:, 1].sum() < 0: cap, tri_n = cap[:, ::-1], -tri_n        # face up, into the opening
    # shaded like the front of the jumper it continues, so it reads as one piece rather than a bright ledge
    nrm = np.tile(BN[band].mean(0) / np.linalg.norm(BN[band].mean(0)), (len(allP), 1))
    BP = np.concatenate([BP, allP]); BN = np.concatenate([BN, nrm.astype(np.float32)]); BUV = np.concatenate([BUV, allUV])
    BJ = np.concatenate([BJ, BJ[src_w]]); BW = np.concatenate([BW, BW[src_w]])
    body_t = np.concatenate([bt, cap]).astype(idx_type(len(BP)))
    print(f'closed the neck opening with a collar: {L} edges around')

atlas = cv2.imread(f'{pic_dir}/atlas.jpg')
atlas = cv2.resize(atlas, (1024, int(1024 * atlas.shape[0] / atlas.shape[1])), interpolation=cv2.INTER_AREA)   # 1024 wide: no visible loss at 1080p from 1.5 m, 2.25 times less graphics memory (D-036)
jpg = cv2.imencode('.jpg', atlas, [cv2.IMWRITE_JPEG_QUALITY, 86])[1].tobytes()

# ---- write the .glb: skinned body + (unless headless) head mesh on the Head bone (bind rotations are identity, so only positions matter) ----
pos = {n: np.array(J[n], float) for n in ORDER}

# ---- rest pose: every character's bones rest pointing the way the fisherman's do ----
# The animation clips are converted once, on the fisherman's skeleton. A body whose arms hang at another angle would
# get the same rotations from a different start (hands swinging into the body). So the skin is bound to each bone
# with a rotation that turns the fisherman's bone direction into this body's (tools/skeleton_reference.json): at
# rest, with every bone unrotated, the body takes the fisherman's pose, which is where the clips expect it.
REF = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'skeleton_reference.json')))['directions']
CHILD = {'pelvis': 'spine_01', 'spine_01': 'spine_02', 'spine_02': 'spine_03', 'spine_03': 'neck_01', 'neck_01': 'Head'}
for sd in 'lr':
    CHILD.update({f'clavicle_{sd}': f'upperarm_{sd}', f'upperarm_{sd}': f'lowerarm_{sd}', f'lowerarm_{sd}': f'hand_{sd}',
                  f'thigh_{sd}': f'calf_{sd}', f'calf_{sd}': f'foot_{sd}', f'foot_{sd}': f'ball_{sd}', f'ball_{sd}': f'ball_leaf_{sd}'})
def arc(a, b):
    """Rotation (3x3) taking direction a to direction b by the shortest way."""
    a = np.asarray(a, float) / np.linalg.norm(a); b = np.asarray(b, float) / np.linalg.norm(b)
    v, c = np.cross(a, b), float(np.dot(a, b))
    if np.linalg.norm(v) < 1e-3 and c > 0: return np.eye(3)
    vx = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]])
    return np.eye(3) + vx + vx @ vx / (1 + c)
# Dec 16 (D-064): only the arms and legs are bound this way. The back, neck and collarbones used to be too, which
# pitched each body's chest, hips and neck off how they were drawn by the difference between its joints' line and
# the fisherman's (20 degrees and more on some: bent backs, craned necks, heads off their collars). The trunk now
# rests exactly as drawn, and the clips turn it by the same amounts as the library figure's (convert-animations.mjs).
AS_DRAWN = {'pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'clavicle_l', 'clavicle_r'}
Wb = {'root': np.eye(3)}
for n in ORDER[1:]:
    if n in AS_DRAWN: Wb[n] = np.eye(3)
    elif n in CHILD and n in REF: Wb[n] = arc(REF[n], pos[CHILD[n]] - pos[n])
    elif n.startswith('hand_'): Wb[n] = Wb['lowerarm_' + n[-1]]
    elif n == 'Head': Wb[n] = np.eye(3)
    else: Wb[n] = Wb[PARENT[n]]
def inv_bind(n):
    M = np.eye(4); M[:3, :3] = Wb[n].T; M[:3, 3] = -Wb[n].T @ pos[n]
    return (M.T + 0.0).astype(np.float32).ravel()           # glTF matrices are column-major (+ 0.0: no negative zeros)
ibm = np.concatenate([inv_bind(n) for n in ORDER])
chunks = [BP.tobytes(), BN.tobytes(), BUV.tobytes(), BJ.tobytes(), BW.tobytes(), body_t.tobytes(), ibm.tobytes(), jpg]
if not HEADLESS:     # a headless outfit's cut-off collar top is dropped: it has no head of its own
    chunks += [HP.tobytes(), HN.tobytes(), HUV.tobytes(), head_t.tobytes()]
views, blob, off = [], b'', 0
for ch in chunks:
    pad = (-len(ch)) % 4; views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(ch)}); blob += ch + b'\0' * pad; off += len(ch) + pad
nodes = [{'name': 'body', 'mesh': 0, 'skin': 0}]
for n in ORDER:
    p = Wb[PARENT[n]].T @ (pos[n] - pos[PARENT[n]]) if n in PARENT else pos[n]
    nodes.append({'name': n, 'translation': [float(v) for v in p], 'children': []})
for n in ORDER:
    if n in PARENT: nodes[1 + ORDER.index(PARENT[n])]['children'].append(1 + ORDER.index(n))
if not HEADLESS:
    nodes.append({'name': 'head', 'mesh': 1})
    nodes[1 + ORDER.index('Head')]['children'].append(len(nodes) - 1)
for nd in nodes:
    if nd.get('children') == []: nd.pop('children')
nb, nh = len(BP), (0 if HEADLESS else len(HP))
f32 = lambda bv, n, t, **kw: {'bufferView': bv, 'componentType': 5126, 'count': n, 'type': t, **kw}
gltf = {
    'asset': {'version': '2.0', 'generator': 'wasteland fit_character'}, 'scene': 0, 'scenes': [{'nodes': [1, 0]}], 'nodes': nodes,
    'meshes': [{'name': 'body', 'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2, 'JOINTS_0': 3, 'WEIGHTS_0': 4}, 'indices': 5, 'material': 0}]},
               {'name': 'head', 'primitives': [{'attributes': {'POSITION': 7, 'NORMAL': 8, 'TEXCOORD_0': 9}, 'indices': 10, 'material': 0}]}][:1 if HEADLESS else 2],
    'skins': [{'joints': [1 + i for i in range(len(ORDER))], 'inverseBindMatrices': 6, 'skeleton': 1}],
    'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
    'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
    'images': [{'bufferView': 7, 'mimeType': 'image/jpeg'}], 'buffers': [{'byteLength': len(blob)}], 'bufferViews': views,
    'accessors': [
        f32(0, nb, 'VEC3', min=BP.min(0).tolist(), max=BP.max(0).tolist()), f32(1, nb, 'VEC3'), f32(2, nb, 'VEC2'),
        {'bufferView': 3, 'componentType': 5121, 'count': nb, 'type': 'VEC4'}, f32(4, nb, 'VEC4'),
        {'bufferView': 5, 'componentType': 5123 if body_t.dtype == np.uint16 else 5125, 'count': body_t.size, 'type': 'SCALAR'},
        f32(6, len(ORDER), 'MAT4'),
    ],
}
if not HEADLESS:
    gltf['accessors'] += [f32(8, nh, 'VEC3', min=HP.min(0).tolist(), max=HP.max(0).tolist()), f32(9, nh, 'VEC3'), f32(10, nh, 'VEC2'),
                          {'bufferView': 11, 'componentType': 5123 if head_t.dtype == np.uint16 else 5125, 'count': head_t.size, 'type': 'SCALAR'}]
js = json.dumps(gltf).encode(); js += b' ' * ((-len(js)) % 4)
with open(out_path, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js); f.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
print(f'{out_path}: {len(body_t)} body + {nh and len(head_t)} head triangles, {len(ORDER)} bones, {(28 + len(js) + len(blob)) / 1024:.0f} KB, {hi[1]:.2f} m tall')
print({n: [round(v, 2) for v in J[n]] for n in ('pelvis', 'Head', 'upperarm_l', 'lowerarm_l', 'hand_l', 'calf_l', 'foot_l', 'ball_l')})

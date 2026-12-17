"""Builds the jointed hand (D-067): public/assets/characters/hand.glb and the joint list in hands.json.

The outfits' own hands are part of each outfit's one shape: about 250 points with the fingers fused, half closed, and
no finger joints (the shapes come from an image-to-3D tool). They cannot close into a fist or open flat. This makes
one hand that can: a palm, four fingers of three joints and a thumb of three, built from measurements, with every
point weighted to its joint as it is made. The game puts it on the player's wrists in place of the outfit's hands
(src/hands.js), in the skin's or the glove's colour.

The hand's own space (the right hand; the left is its mirror image, written as a second shape):
  origin  the wrist joint
  +Y      along the fingers
  +X      the thumb's side
  +Z      the palm's side (the back of the hand faces -Z)
It is built flat and open, fingers straight and a little fanned, thumb out at 40 degrees: the pose that skins
cleanest. Bones rest unturned, like the rest of the skeleton; each joint's bending axis is written to hands.json so
the game can turn it (a fist is every joint turned about its axis).

Colours are not in the file. Each point carries what part of the hand it is on and how light or dark it is drawn
(COLOR_0: red = part / 8, green = shade), and the game colours it: skin, a glove, or a fingerless glove.
  parts: 0 palm, back and wrist  1 first finger bone  2 second finger bone  3 fingertip  4 nail

Usage: python3 -I tools/make_hand.py     (no arguments; run by tools/make-all-characters.sh)"""
import os, json, struct
import numpy as np

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = f'{ROOT}/public/assets/characters'
N = 8                                   # points round a finger
Z = np.array([0.0, 0.0, 1.0])
unit = lambda v: np.asarray(v, float) / np.linalg.norm(v)
rad = np.radians

# ---- the measurements (metres; an adult hand 19 cm from wrist to the tip of the middle finger) ----
# Fingers: knuckle (x, y, z), fan angle (degrees towards the thumb), bone lengths, half-width at the knuckle and tip.
FINGERS = {
    'index':  dict(at=(0.0275, 0.0940, -0.0035), fan=4.5,   bones=(0.039, 0.023, 0.021), r=(0.0102, 0.0087)),
    'middle': dict(at=(0.0064, 0.0990, -0.0045), fan=0.5,   bones=(0.043, 0.027, 0.022), r=(0.0105, 0.0089)),
    'ring':   dict(at=(-0.0142, 0.0945, -0.0040), fan=-3.5, bones=(0.040, 0.025, 0.021), r=(0.0098, 0.0083)),
    'pinky':  dict(at=(-0.0325, 0.0840, -0.0025), fan=-9.0, bones=(0.031, 0.018, 0.019), r=(0.0087, 0.0074)),
}
FLAT = 0.86                             # a finger is this much thinner than it is wide
# Thumb: where it joins the wrist bones, which way it points open, which way it closes, bone lengths, half-widths.
# (Its first bone lies in the flesh at the base of the thumb, so it is drawn thick enough to join the palm.)
THUMB = dict(at=(0.0190, 0.0190, 0.0065), dir=unit((np.sin(rad(31)), np.cos(rad(31)), 0.24)), close=unit((-0.62, 0.0, 0.78)),
             bones=(0.042, 0.031, 0.027), r=(0.0200, 0.0150, 0.0118, 0.0100))
# Palm: cross-sections from inside the sleeve to the knuckles: y, half-width, middle x, palm-side and back-side depth.
PALM = [(-0.040, 0.0255, 0.000, 0.0170, 0.0165), (0.000, 0.0275, 0.000, 0.0175, 0.0165), (0.020, 0.0335, 0.0015, 0.0200, 0.0160),
        (0.045, 0.0395, 0.0010, 0.0185, 0.0150), (0.070, 0.0420, -0.0010, 0.0160, 0.0140), (0.090, 0.0420, -0.0020, 0.0140, 0.0130),
        (0.100, 0.0400, -0.0020, 0.0110, 0.0115), (0.106, 0.0330, -0.0020, 0.0060, 0.0070)]
PALM_N = 16

# 'forearm' is not part of the hand: it is a joint of its own at the wrist that the game hangs on the forearm bone, so
# the wrist end of the hand (inside the sleeve) stays with the forearm and the wrist bends smoothly between the two.
JOINTS = ['hand'] + [f'thumb_0{k}' for k in (1, 2, 3)] + [f'{f}_0{k}' for f in FINGERS for k in (1, 2, 3)] + ['forearm']


def build(mirror):
    """One hand's shape, joints and bending axes. mirror: the left hand."""
    P, C, W, T = [], [], [], []          # points, (part, shade), {joint: weight}, triangles
    pos = {'hand': np.zeros(3), 'forearm': np.zeros(3)}; parent = {}; axes = {}

    def shell(rings, cap0=True, cap1=True, push1=0.0):
        """A closed tube through rings of the same count; each ring a list of (point, part, shade, weights).
        push1: the far end's middle point is pushed out this far (a rounded tip instead of a flat one)."""
        base = len(P); n = len(rings[0]); tris = []
        for ring in rings:
            for p, part, shade, w in ring: P.append(np.asarray(p, float)); C.append((part, shade)); W.append(w)
        for i in range(len(rings) - 1):
            for k in range(n):
                a, b = base + i * n + k, base + i * n + (k + 1) % n; c, d = a + n, b + n
                tris += [(a, c, b), (b, c, d)]
        for end, on in ((0, cap0), (len(rings) - 1, cap1)):
            if not on: continue
            ring = rings[end]; mid = np.mean([r[0] for r in ring], 0)
            if end and np.any(push1): mid = mid + push1
            ws = {}
            for r in ring:
                for j, x in r[3].items(): ws[j] = ws.get(j, 0) + x / n
            P.append(mid); C.append((ring[0][1], np.mean([r[2] for r in ring]))); W.append(ws); m = len(P) - 1
            for k in range(n):
                a, b = base + end * n + k, base + end * n + (k + 1) % n
                tris.append((a, b, m) if end == 0 else (b, a, m))
        # Facing outwards: a closed shape's volume is positive when its triangles are wound anticlockwise seen from outside.
        pts = np.array(P); vol = sum(np.dot(pts[a], np.cross(pts[b], pts[c])) for a, b, c in tris)
        T.extend(tris if vol > 0 else [(a, c, b) for a, b, c in tris])

    # ---- palm ----
    rings = []
    for y, wx, cx, zp, zd in PALM:
        ring = []
        for k in range(PALM_N):
            a = 2 * np.pi * (k + 0.5) / PALM_N; c, s = np.cos(a), np.sin(a); e = 2 / 2.7       # a rounded box
            x = cx + wx * np.sign(c) * abs(c) ** e
            z = (zp if s > 0 else zd) * np.sign(s) * abs(s) ** e
            # The pads at the heel of the hand: the thumb's (bigger) and the little finger's.
            if s > 0: z += 0.0055 * np.exp(-((y - 0.030) / 0.022) ** 2) * (np.clip(x / 0.03, 0, 1) + 0.45 * np.clip(-x / 0.03, 0, 1))
            # The knuckle line slopes down to the little finger, and a little down to the index.
            g = np.clip((y - 0.060) / 0.040, 0, 1); g = g * g * (3 - 2 * g)
            yy = y - g * (0.017 * np.clip((-x - 0.006) / 0.034, 0, 1) ** 1.3 + 0.005 * np.clip((x - 0.014) / 0.026, 0, 1))
            shade = 1.05 if s > 0.3 else (0.97 if s < -0.3 else 0.93)
            if y < 0: shade *= 0.94
            wrist = float(np.clip((y + 0.030) / 0.050, 0, 1))                 # the forearm's below the wrist, the hand's from 2 cm above it
            ring.append(((x, yy, z), 0, shade, {'hand': wrist, 'forearm': 1 - wrist} if wrist < 1 else {'hand': 1.0}))
        rings.append(ring)
    shell(rings)

    # ---- a finger or the thumb: a tube bending at its joints ----
    def digit(name, origin, d, pad, lengths, radius, flat, first_part, sink):
        """origin: the first joint; d: direction; pad: the side the fingertip's pad faces (it closes that way);
        lengths: bone lengths; radius(s): half-width s metres along; first_part: part number of the first bone;
        sink: how far the tube starts inside the palm."""
        u = unit(np.cross(d, pad)); v = unit(np.cross(u, d))          # across the digit, and pad-wards
        axis = unit(np.cross(d, v))                                    # turning about it closes the digit towards its pad
        bones = [f'{name}_0{k}' for k in (1, 2, 3)]
        at = [0.0, lengths[0], lengths[0] + lengths[1]]; tip = sum(lengths)
        for k, b in enumerate(bones):
            pos[b] = origin + d * at[k]; parent[b] = 'hand' if k == 0 else bones[k - 1]; axes[b] = axis
        owner = lambda s: 'hand' if s < 0 else bones[max(i for i in range(3) if s >= at[i])]
        stations = [(-sink, None)]
        for k in range(3):
            r = radius(at[k]); lo = 'hand' if k == 0 else bones[k - 1]
            # Three rings at a joint, shared between the two bones, and one in the middle of the bone.
            stations += [(at[k] - 0.62 * r, {lo: 0.85, bones[k]: 0.15}), (at[k], {lo: 0.5, bones[k]: 0.5}), (at[k] + 0.62 * r, {lo: 0.15, bones[k]: 0.85})]
            end = at[k + 1] if k < 2 else tip
            if k < 2: stations.append(((at[k] + end) / 2, None))
        rt = radius(tip)
        stations += [(tip - 1.9 * rt, None), (tip - 1.0 * rt, None), (tip - 0.45 * rt, None), (tip - 0.12 * rt, None)]
        rings = []
        for s, w in stations:
            r = radius(max(s, 0.0)); bulge = 1.0
            for k in range(3): bulge += 0.055 * np.exp(-((s - at[k]) / (0.9 * r)) ** 2)      # knuckles a little thicker
            round_ = 1.0 if s <= tip - 1.0 * rt else float(np.sqrt(max(0.0, 1 - ((s - (tip - 1.0 * rt)) / (1.0 * rt)) ** 2)))
            b = owner(s); part = first_part + bones.index(b) if b != 'hand' else 0
            if name == 'thumb': part = (0, 1, 3)[bones.index(b)] if b != 'hand' else 0
            ring = []
            for k in range(N):
                a = 2 * np.pi * k / N; c, sn = np.cos(a), np.sin(a)
                # The pad side is a little fuller than the back, and the tip rounds off.
                p = origin + d * s + u * (r * bulge * round_ * c) + v * (r * flat * bulge * round_ * sn * (1.06 if sn > 0 else 0.94))
                near_joint = max(np.exp(-((s - at[j]) / (0.5 * r)) ** 2) for j in range(3))
                shade = 1.0 - 0.10 * near_joint * (1.0 if sn < -0.3 else 0.55 if sn > 0.3 else 0.3) - 0.05 * abs(c) ** 3
                pp = part
                if b == bones[2] and sn < -0.6 and tip - 1.95 * rt < s < tip - 0.3 * rt: pp, shade = 4, 1.0         # the nail
                ring.append((p, pp, shade, w or {b: 1.0}))
            rings.append(ring)
        shell(rings, push1=d * (0.12 * rt))

    sgn = -1.0 if mirror else 1.0
    for name, f in FINGERS.items():
        a = rad(f['fan']); d = np.array([np.sin(a), np.cos(a), 0.0]); r0, r1 = f['r']; total = sum(f['bones'])
        digit(name, np.array(f['at']), d, Z, f['bones'], lambda s, r0=r0, r1=r1, total=total: r0 + (r1 - r0) * min(1.0, s / total) ** 1.2, FLAT, 1, 0.014)
    t = THUMB; ts = np.cumsum((0,) + t['bones'])
    digit('thumb', np.array(t['at']), t['dir'], t['close'], t['bones'], lambda s: float(np.interp(s, ts, t['r'])), 0.9, 1, 0.012)
    # The thumb's first joint also swings it round in front of the palm (opposition): about the hand's own length.
    axes['thumb_01_swing'] = np.array([0.0, -1.0, 0.0])
    for b in ('index_01', 'middle_01', 'ring_01', 'pinky_01'): axes[b + '_spread'] = -Z      # fingers apart: away from the middle finger

    P = np.array(P); C = np.array(C, float); T = np.array(T, int)
    if mirror:
        P[:, 0] *= -1; T = T[:, [0, 2, 1]]
        for k in pos: pos[k] = pos[k] * np.array([-1, 1, 1])
        # A mirrored turn: the axis is mirrored and its sense reversed.
        for k in axes: axes[k] = -axes[k] * np.array([-1, 1, 1])
    # Smooth normals, one per point.
    Nn = np.zeros_like(P); fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
    for k in range(3): np.add.at(Nn, T[:, k], fn)
    Nn /= np.maximum(np.linalg.norm(Nn, axis=1, keepdims=True), 1e-12)
    J = np.zeros((len(P), 4), np.uint8); Wt = np.zeros((len(P), 4), np.float32)
    for i, w in enumerate(W):
        top = sorted(w.items(), key=lambda kv: -kv[1])[:4]; tot = sum(x for _, x in top)
        for k, (j, x) in enumerate(top): J[i, k] = JOINTS.index(j); Wt[i, k] = x / tot
    return dict(P=P.astype(np.float32), N=Nn.astype(np.float32), C=np.column_stack([C[:, 0] / 8, C[:, 1], np.zeros(len(C))]).astype(np.float32),
                J=J, W=Wt, T=T.astype(np.uint16), pos=pos, parent=parent, axes=axes)


def write(path, hands):
    chunks, views, accessors, nodes, meshes, skins = [], [], [], [], [], []
    def add(arr, comp, typ, **kw):
        b = arr.tobytes(); views.append(len(chunks)); chunks.append(b)
        accessors.append({'bufferView': len(chunks) - 1, 'componentType': comp, 'count': len(arr) if typ != 'SCALAR' else arr.size, 'type': typ, **kw})
        return len(accessors) - 1
    scene = []
    for side, H in hands.items():
        first = len(nodes)
        for j in JOINTS:
            p = H['pos'][j] - (H['pos'][H['parent'][j]] if j in H['parent'] else 0)
            nodes.append({'name': {'hand': f'jhand_{side}', 'forearm': f'jforearm_{side}'}.get(j, f'{j}_{side}'), 'translation': [float(x) for x in p]})
        for j in JOINTS:
            if j in H['parent']: nodes[first + JOINTS.index(H['parent'][j])].setdefault('children', []).append(first + JOINTS.index(j))
        ibm = np.concatenate([np.array([[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0], [*(-H['pos'][j]), 1]], np.float32).ravel() for j in JOINTS])
        a = dict(POSITION=add(H['P'], 5126, 'VEC3', min=H['P'].min(0).tolist(), max=H['P'].max(0).tolist()), NORMAL=add(H['N'], 5126, 'VEC3'),
                 COLOR_0=add(H['C'], 5126, 'VEC3'), JOINTS_0=add(H['J'], 5121, 'VEC4'), WEIGHTS_0=add(H['W'], 5126, 'VEC4'))
        meshes.append({'name': f'hand_{side}', 'primitives': [{'attributes': a, 'indices': add(H['T'], 5123, 'SCALAR')}]})
        skins.append({'joints': list(range(first, first + len(JOINTS))), 'inverseBindMatrices': add(ibm.reshape(-1, 16), 5126, 'MAT4'), 'skeleton': first})
        nodes.append({'name': f'handmesh_{side}', 'mesh': len(meshes) - 1, 'skin': len(skins) - 1})
        scene += [first, first + JOINTS.index('forearm'), len(nodes) - 1]
    blob, bv, off = b'', [], 0
    for ch in chunks:
        pad = (-len(ch)) % 4; bv.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(ch)}); blob += ch + b'\0' * pad; off += len(ch) + pad
    gltf = {'asset': {'version': '2.0', 'generator': 'wasteland make_hand'}, 'scene': 0, 'scenes': [{'nodes': scene}], 'nodes': nodes, 'meshes': meshes,
            'skins': skins, 'buffers': [{'byteLength': len(blob)}], 'bufferViews': bv, 'accessors': accessors}
    js = json.dumps(gltf).encode(); js += b' ' * ((-len(js)) % 4)
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js); f.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
    return 28 + len(js) + len(blob)


if __name__ == '__main__':
    hands = {'r': build(False), 'l': build(True)}
    size = write(f'{OUT}/hand.glb', hands)
    info_path = f'{OUT}/hands.json'
    info = json.load(open(info_path)) if os.path.exists(info_path) else {}
    R = hands['r']
    info['hand'] = {
        'length': round(float(R['P'][:, 1].max()), 4), 'width': round(float(np.ptp(R['P'][:, 0])), 4),
        'joints': JOINTS,
        # The thumb as built (right hand): the way it points, and the way its pad faces, square to that. A pose says
        # where both should go (src/hands.js).
        'thumb': {'dir': [round(float(x), 5) for x in THUMB['dir']],
                  'pad': [round(float(x), 5) for x in unit(THUMB['close'] - (THUMB['close'] @ THUMB['dir']) * THUMB['dir'])]},
        # Where a held rod's middle lies on the hand, for a rod of radius r: [0, grip_y(r), palm + r].
        'palm': 0.016, 'palm_y': 0.075,
        # Bending axes in the hand's own space, per side (a turn about the axis closes the joint).
        'axes': {s: {k: [round(float(x), 5) for x in v] for k, v in hands[s]['axes'].items()} for s in hands},
    }
    json.dump(info, open(info_path, 'w'), indent=1, sort_keys=True)
    print(f'hand.glb: {len(R["T"])} triangles and {len(R["P"])} points a hand, {len(JOINTS)} joints, {size / 1024:.0f} KB; '
          f'{info["hand"]["length"] * 100:.1f} cm long, {info["hand"]["width"] * 100:.1f} cm across with the thumb out')

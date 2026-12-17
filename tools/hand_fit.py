"""Measures where the jointed hand goes on every outfit (D-067): the "outfits" part of public/assets/characters/hands.json.

The jointed hand (tools/make_hand.py) takes the place of an outfit's own drawn hand on the player's wrists. For that
the game needs, per outfit and per side:
  y, z    the hand's own axes in the outfit's rest pose, relative to the wrist joint: y along the fingers (the line
          of the forearm), z the way the palm faces (towards the body and 25 degrees back, as a hanging hand does)
  scale   its size, from the size of the drawn hand it replaces (both hands of an outfit the same)
and per outfit:
  mode    "bare" (skin: the face's colour), "glove", or "fingerless" (a glove with the fingers' ends bare)
  glove   the glove's colour for each of the outfit's colour versions, taken from the drawn hands' own picture
Which outfits have bare hands is the table in tools/skin_mask.py; where only the fingers are bare it is a
fingerless glove.

Usage: python3 -I tools/hand_fit.py        (all outfits; run by tools/make-all-characters.sh and make-character.sh)"""
import os, json, struct, glob
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
DIR = f'{ROOT}/public/assets/characters'
MODES = {'fisher': 'bare', 'farmer': 'bare', 'barkeep': 'bare', 'council_elder': 'fingerless', 'salvager': 'fingerless'}     # the rest: gloves
PRONATE = np.radians(25)            # a hanging hand's palm faces the thigh and a little back
CURLED = 0.165                      # how far a 19 cm hand reaches from the wrist when it hangs half closed, as the drawn ones do
unit = lambda v: v / np.linalg.norm(v)


def read(path):
    d = open(path, 'rb').read()
    jl = struct.unpack('<I', d[12:16])[0]; G = json.loads(d[20:20 + jl]); BIN = d[20 + jl + 8:]
    def view(i):
        bv = G['bufferViews'][i]; return BIN[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
    def acc(i):
        a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0)
        return np.frombuffer(BIN, dt, count=a['count'] * n, offset=off).reshape(-1, n).copy()
    names = [n.get('name') for n in G['nodes']]
    parent = {c: i for i, n in enumerate(G['nodes']) for c in n.get('children', [])}
    joints = [names[j] for j in G['skins'][0]['joints']]
    pr = G['meshes'][0]['primitives'][0]; at = pr['attributes']
    W = acc(at['WEIGHTS_0']).astype(np.float64)
    img = cv2.imdecode(np.frombuffer(view(G['images'][0]['bufferView']), np.uint8), cv2.IMREAD_COLOR)
    return {'G': G, 'names': names, 'parent': parent, 'joints': joints, 'P': acc(at['POSITION']).astype(np.float64), 'UV': acc(at['TEXCOORD_0']).astype(np.float64),
            'J': acc(at['JOINTS_0']).astype(np.int64), 'W': W / W.sum(1, keepdims=True), 'T': acc(pr['indices']).reshape(-1, 3).astype(np.int64),
            'IBM': acc(G['skins'][0]['inverseBindMatrices']).reshape(-1, 4, 4).transpose(0, 2, 1).astype(np.float64), 'img': img}


def rest(M, name):
    i = M['names'].index(name); p = np.zeros(3)
    while True:
        p += np.array(M['G']['nodes'][i].get('translation', [0, 0, 0]), float)
        if i not in M['parent']: return p
        i = M['parent'][i]


def rest_positions(M):
    """Every point with all bones unturned (the pose the game's clips start from)."""
    S = []
    for k, n in enumerate(M['joints']):
        R = np.eye(4); R[:3, 3] = rest(M, n); S.append(R @ M['IBM'][k])
    B = np.einsum('vk,vkij->vij', M['W'], np.array(S)[M['J']])
    return np.einsum('vij,vj->vi', B[:, :3, :3], M['P']) + B[:, :3, 3]


def fit(name):
    M = read(f'{DIR}/{name}.glb'); R = rest_positions(M); out = {'mode': MODES.get(name, 'glove')}
    reach = []
    for s in 'lr':
        hi = M['joints'].index('hand_' + s); wh = (M['W'] * (M['J'] == hi)).sum(1); sel = wh > 0.5
        H = rest(M, 'hand_' + s); E = rest(M, 'lowerarm_' + s)
        y = unit(H - E)
        inward = np.array([-np.sign(H[0]), 0.0, 0.0]); n0 = unit(inward - (inward @ y) * y)        # towards the body, square to the forearm
        back = np.array([0.0, 0.0, -1.0]); b0 = unit(back - (back @ y) * y)
        z = unit(n0 * np.cos(PRONATE) + (b0 - (b0 @ n0) * n0) * np.sin(PRONATE))
        z = unit(z - (z @ y) * y)
        reach.append(float(((R[sel] - H) @ y).max()))
        out[s] = {'y': [round(float(v), 4) for v in y], 'z': [round(float(v), 4) for v in z]}
    scale = float(np.clip(np.mean(reach) / CURLED, 0.95, 1.18))
    out['scale'] = round(scale, 3)
    # The glove's colour: the middle colour of the drawn hands in each colour version's picture (bare skin left out).
    hi = [M['joints'].index('hand_' + s) for s in 'lr']
    wh = sum((M['W'] * (M['J'] == i)).sum(1) for i in hi); tris = M['T'][(wh[M['T']] > 0.5).all(1)]
    h, w = M['img'].shape[:2]; mask = np.zeros((h, w), np.uint8)
    for t in tris: cv2.fillConvexPoly(mask, np.round(M['UV'][t] * [w, h]).astype(np.int32), 255)
    skin_path = f'{DIR}/skin/{name}.png'
    if os.path.exists(skin_path):
        sm = cv2.resize(cv2.imread(skin_path, cv2.IMREAD_GRAYSCALE), (w, h)); mask[sm > 100] = 0
    pics = [M['img']] + [cv2.imread(p) for p in sorted(glob.glob(f'{DIR}/{name}_colors/*.jpg'), key=lambda p: int(os.path.splitext(os.path.basename(p))[0]))]
    out['glove'] = []
    for im in pics:
        px = cv2.resize(im, (w, h))[mask > 0] if im.shape[:2] != (h, w) else im[mask > 0]
        c = np.median(px, 0)[::-1] / 255 if len(px) > 20 else np.array([0.3, 0.26, 0.22])
        out['glove'].append([round(float(v), 3) for v in c])
    return out


if __name__ == '__main__':
    path = f'{DIR}/hands.json'
    info = json.load(open(path)) if os.path.exists(path) else {}
    names = sorted(os.path.splitext(os.path.basename(p))[0] for p in glob.glob(f'{DIR}/*.glb') if os.path.basename(p) != 'hand.glb')
    info['outfits'] = {n: fit(n) for n in names}
    json.dump(info, open(path, 'w'), indent=1, sort_keys=True)
    for n in names:
        o = info['outfits'][n]
        print(f"{n:15s} {o['mode']:10s} size {o['scale']:.2f}  glove {' '.join('#%02x%02x%02x' % tuple(int(round(v * 255)) for v in c) for c in o['glove'])}")

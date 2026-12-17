"""Finds the bare skin on each outfit's hands and forearms, so the game can colour it to match the head on top
(Matt, Dec 16: bare hands were one skin colour whatever the face; D-065).

For every outfit with bare skin on its arms (SKIN below): the part of its texture used by the hands and forearms
(the triangles that move with the lowerarm and hand bones) is searched for paint of that outfit's skin colour.
Colour alone can't tell skin from leather (a mechanic's tan gloves are the colour of a salvager's tanned arms), so
which outfits have bare skin, and the skin's colour, were picked by looking (Dec 16): each is the middle of a group
of the arms' colours. Gloves, cuffs and tools are left out by colour: what is far from the skin's colour is not
skin. Shading on the skin is kept, so lightness counts for less than hue. Writes
  public/assets/characters/skin/<outfit>.png   the mask (white = skin), a quarter of the texture's size
  public/assets/characters/skin.json           per outfit: the skin's own colour (linear 0..1), and its mask's name
An outfit with (almost) no bare skin on its arms gets no mask and is left alone in the game.
Run after building outfits: python3 -I tools/skin_mask.py [--debug <dir>]
Needs: pip install numpy opencv-python-headless"""
import sys, os, json, struct, glob
import numpy as np, cv2

HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = f'{ROOT}/public/assets/characters'
DEBUG = sys.argv[sys.argv.index('--debug') + 1] if '--debug' in sys.argv else None
SCALE = 4                       # the mask is a quarter of the texture's width and height
# Bare skin on the arms, by outfit: its colour in OpenCV's Lab (L, a, b, each 0..255), picked by looking. The
# barkeep's forearms and hands are the farmer's (tools/graft_arms.py). Other outfits wear gloves.
# Each with how far from that colour paint still counts as skin (lightness, a, b): wide where nothing near the skin
# is close in colour (the fisherman's yellow cuffs, the farmer's dark gloves), narrow where something is (the
# salvager's bandages). The scavenger's bare fingertips are left out: her leather sleeves are the same colour.
# 'hands': only the hands are looked at (the fisherman's coat has pinkish shading on its sleeves).
SKIN = {
    'fisher': ((172, 143, 150), (60, 11, 13), 'hands'), 'farmer': ((178, 140, 147), (55, 8, 9)), 'barkeep': ((178, 140, 147), (55, 8, 9)),
    'council_elder': ((178, 140, 144), (50, 7, 7)), 'salvager': ((129, 137, 145), (45, 5, 7)),
}


def read(path):
    d = open(path, 'rb').read()
    jl = struct.unpack('<I', d[12:16])[0]; G = json.loads(d[20:20 + jl]); BIN = d[20 + jl + 8:]
    def view(i):
        bv = G['bufferViews'][i]; return BIN[bv.get('byteOffset', 0):bv.get('byteOffset', 0) + bv['byteLength']]
    def acc(i):
        a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}[a['type']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        return np.frombuffer(BIN, dt, count=a['count'] * n, offset=bv.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, n).copy()
    joints = [G['nodes'][j].get('name') for j in G['skins'][0]['joints']]
    for mesh in G['meshes']:
        pr = mesh['primitives'][0]; at = pr['attributes']
        if 'JOINTS_0' not in at: continue
        img = G['images'][G['textures'][G['materials'][pr['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
        tex = cv2.imdecode(np.frombuffer(view(img['bufferView']), np.uint8), cv2.IMREAD_COLOR)
        W = acc(at['WEIGHTS_0']).astype(np.float64)
        return {'joints': joints, 'UV': acc(at['TEXCOORD_0']).astype(np.float64), 'J': acc(at['JOINTS_0']).astype(np.int64),
                'W': W / W.sum(1, keepdims=True), 'T': acc(pr['indices']).reshape(-1, 3).astype(np.int64), 'tex': tex}
    raise ValueError(f'{path}: no skinned shape')


def arm_region(M, hands_only=False):
    """The texture the hands and forearms use: their triangles drawn into a mask the texture's size."""
    H, Wd = M['tex'].shape[:2]
    bones = ('hand_l', 'hand_r') if hands_only else ('lowerarm_l', 'lowerarm_r', 'hand_l', 'hand_r')
    idx = [M['joints'].index(n) for n in bones if n in M['joints']]
    w = sum((M['W'] * (M['J'] == i)).sum(1) for i in idx)
    tri = M['T'][(w[M['T']] >= 0.5).all(1)]
    region = np.zeros((H, Wd), np.uint8)
    px = (M['UV'][tri] * [Wd, H]).astype(np.int32)
    for t in px: cv2.fillConvexPoly(region, t, 1)
    return region.astype(bool)


def to_linear(c):            # sRGB 0..255 -> linear 0..1 (the game mixes colours in linear light)
    c = np.asarray(c, float) / 255
    return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)


os.makedirs(f'{OUT}/skin', exist_ok=True)
info, sheets = {}, []
for path in sorted(glob.glob(f'{OUT}/*.glb')):
    name = os.path.splitext(os.path.basename(path))[0]
    M = read(path); tex = M['tex']; H, Wd = tex.shape[:2]
    region = arm_region(M)
    old = f'{OUT}/skin/{name}.png'
    if name not in SKIN:
        if os.path.exists(old): os.remove(old)
        print(f'{name}: gloves, no bare skin on the arms')
        if DEBUG: sheets.append((name, tex, region, np.zeros(region.shape, np.float32)))
        continue
    # Everything on the arms within reach of the skin's colour, softened at the edge.
    lab = cv2.cvtColor(tex, cv2.COLOR_BGR2LAB).astype(np.float32)
    ref, reach, *opt = SKIN[name]
    if 'hands' in opt: region = arm_region(M, hands_only=True)
    d = np.max(np.abs(lab - np.array(ref, np.float32)) / np.array(reach, np.float32), axis=2)
    m = np.clip((1.25 - d) / 0.5, 0, 1) * region
    m = cv2.morphologyEx(m.astype(np.float32), cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))     # no lone specks
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((7, 7), np.uint8)) * region              # no small holes in painted skin
    m = cv2.GaussianBlur(m, (0, 0), 1.2)
    cand = (m > 0.5)
    share = cand.sum() / max(region.sum(), 1)
    ref_bgr = np.median(tex[cand], 0)
    small = cv2.resize(m, (Wd // SCALE, H // SCALE), interpolation=cv2.INTER_AREA)
    cv2.imwrite(old, (np.clip(small, 0, 1) * 255).astype(np.uint8))
    info[name] = {'ref': [round(float(v), 4) for v in to_linear(ref_bgr[::-1])], 'mask': f'skin/{name}.png'}
    print(f'{name}: bare skin on the arms ({share * 100:.0f}% of their texture), colour {[int(v) for v in ref_bgr[::-1]]}')
    if DEBUG: sheets.append((name, tex, region, m))
json.dump(info, open(f'{OUT}/skin.json', 'w'), indent=1)
print(f'{OUT}/skin.json: {len(info)} outfits with bare skin on the arms')

if DEBUG:
    os.makedirs(DEBUG, exist_ok=True)
    for name, tex, region, m in sheets:
        ys, xs = np.where(region)
        if not len(ys): continue
        y0, y1, x0, x1 = max(ys.min() - 8, 0), ys.max() + 8, max(xs.min() - 8, 0), xs.max() + 8
        crop = tex[y0:y1, x0:x1].copy()
        over = crop.copy(); over[m[y0:y1, x0:x1] > 0.5] = (255, 0, 255)
        dim = crop.copy(); dim[~region[y0:y1, x0:x1]] //= 4
        cv2.imwrite(f'{DEBUG}/{name}.jpg', np.hstack([dim, over]))

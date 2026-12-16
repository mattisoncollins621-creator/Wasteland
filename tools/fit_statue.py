"""Paints a Meshy statue (shape only, no colours) from its Gemini picture and sizes it, for props like Betty.
 - stands it on the ground (lowest point at y = 0), centred, at the given total height
 - paints the front from the picture (projected straight on), the back from back.jpg if there is one (the statue
   from behind), otherwise from a blurred copy of the front, so the back carries the paint colours without a second face
Usage: python3 -I fit_statue.py <dir with shape.glb (shrunk), front.jpg [, back.jpg]> <shape.glb> <height m> <out.glb>"""
import sys, os, json, struct
import numpy as np, cv2
d, shape_path, height, out_path = sys.argv[1], sys.argv[2], float(sys.argv[3]), sys.argv[4]
PLINTH_TOP = (0.78, 0.86)   # rows of the picture (fraction of the figure's height) where the plinth's top shows, far to near

def read_glb(path):
    b = open(path, 'rb').read()
    jl = struct.unpack('<I', b[12:16])[0]; G = json.loads(b[20:20 + jl]); BIN = b[20 + jl + 8:]
    def acc(i):
        a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]
        n = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16, 5121: np.uint8}[a['componentType']]
        off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); stride = bv.get('byteStride', 0); size = n * np.dtype(dt).itemsize
        if stride and stride != size:                             # interleaved position + normal
            idx = off + np.arange(a['count'])[:, None] * stride + np.arange(size)[None, :]
            return np.frombuffer(BIN, np.uint8)[idx].copy().view(dt).reshape(-1, n)
        return np.frombuffer(BIN, dt, count=a['count'] * n, offset=off).reshape(-1, n).copy()
    return G, acc
G, acc = read_glb(shape_path)
prim = G['meshes'][0]['primitives'][0]
P = acc(prim['attributes']['POSITION']).astype(np.float64); T = acc(prim['indices']).reshape(-1, 3).astype(np.int64)
node = next(n for n in G['nodes'] if 'mesh' in n)            # Meshy may scale or rotate the node
if 'scale' in node: P *= node['scale']
lo, hi = P.min(0), P.max(0)
s = height / (hi[1] - lo[1])
P = (P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * s
lo, hi = P.min(0), P.max(0)

def load(path):
    img = cv2.imread(path)
    white = (img.min(2) > 228).astype(np.uint8)
    n, lab = cv2.connectedComponents(white, connectivity=4)
    border = np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))
    mask = (~(np.isin(lab, border[border != 0]) & (white == 1))).astype(np.uint8)
    mask = cv2.morphologyEx(mask, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(mask, connectivity=8)
    mask = (lab == 1 + np.argmax(st[1:, cv2.CC_STAT_AREA])).astype(np.uint8)
    ys, xs = np.where(mask)
    return img[ys.min():ys.max() + 1, xs.min():xs.max() + 1], mask[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
front, fmask = load(f'{d}/front.jpg')
TH = 1024; TW = int(round(TH * front.shape[1] / front.shape[0]))
front = cv2.resize(front, (TW, TH), interpolation=cv2.INTER_AREA); fmask = cv2.resize(fmask, (TW, TH), interpolation=cv2.INTER_NEAREST)
from scipy import ndimage
idx = ndimage.distance_transform_edt(cv2.erode(fmask, np.ones((5, 5), np.uint8)) == 0, return_distances=False, return_indices=True)
front = front[idx[0], idx[1]]
if os.path.exists(f'{d}/back.jpg'):     # the statue seen from behind: mirrored so it lines up with the front's outline
    back, bmask = load(f'{d}/back.jpg'); back, bmask = back[:, ::-1], bmask[:, ::-1]
    back = cv2.resize(back, (TW, TH), interpolation=cv2.INTER_AREA); bmask = cv2.resize(bmask, (TW, TH), interpolation=cv2.INTER_NEAREST)
    idx = ndimage.distance_transform_edt(cv2.erode(bmask, np.ones((5, 5), np.uint8)) == 0, return_distances=False, return_indices=True)
    back = back[idx[0], idx[1]]
else:
    back = cv2.GaussianBlur(cv2.medianBlur(front, 31), (0, 0), 6)
atlas = np.concatenate([front, back], 1)
if atlas.shape[1] > 1024: atlas = cv2.resize(atlas, (1024, round(atlas.shape[0] * 1024 / atlas.shape[1])), interpolation=cv2.INTER_AREA)   # cost limit: 1024 wide

uvf = np.stack([(P[:, 0] - lo[0]) / (hi[0] - lo[0]), (hi[1] - P[:, 1]) / (hi[1] - lo[1])], 1)
fn = np.cross(P[T[:, 1]] - P[T[:, 0]], P[T[:, 2]] - P[T[:, 0]])
fu = fn / (np.linalg.norm(fn, axis=1, keepdims=True) + 1e-12)
side = (fn[:, 2] < 0).astype(np.int64)
# Upward faces low down (the top of the plinth) can't take a straight-on projection (it smears into stripes):
# they take the plinth top as the picture shows it, seen from a little above, near edge lower in the picture.
low = P[T].mean(1)[:, 1] < 0.3 * (hi[1] - lo[1])
side[(fu[:, 1] > 0.6) & low] = 2
keys = (T * 3 + side[:, None]).ravel()
uniq, inv = np.unique(keys, return_inverse=True)
src, sd = uniq // 3, uniq % 3
VP = P[src].astype(np.float32)
VN = np.zeros_like(P); np.add.at(VN, T.ravel(), np.repeat(fn, 3, 0)); VN /= np.linalg.norm(VN, axis=1, keepdims=True) + 1e-12
VN = VN[src].astype(np.float32)
top_v = PLINTH_TOP[0] + (PLINTH_TOP[1] - PLINTH_TOP[0]) * (P[src, 2] - lo[2]) / (hi[2] - lo[2])
UV = np.stack([uvf[src, 0] * 0.5 + 0.5 * (sd == 1), np.where(sd == 2, top_v, uvf[src, 1])], 1).astype(np.float32)
VT = inv.reshape(-1, 3).astype(np.uint16 if len(src) < 65535 else np.uint32)
jpg = cv2.imencode('.jpg', atlas, [cv2.IMWRITE_JPEG_QUALITY, 86])[1].tobytes()

chunks = [VP.tobytes(), VN.tobytes(), UV.tobytes(), VT.tobytes(), jpg]
views, blob, off = [], b'', 0
for ch in chunks:
    p = (-len(ch)) % 4; views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(ch)}); blob += ch + b'\0' * p; off += len(ch) + p
gltf = {'asset': {'version': '2.0', 'generator': 'wasteland fit_statue'}, 'scene': 0, 'scenes': [{'nodes': [0]}],
        'nodes': [{'name': os.path.basename(d), 'mesh': 0}],
        'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1, 'TEXCOORD_0': 2}, 'indices': 3, 'material': 0}]}],
        'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}],
        'textures': [{'source': 0, 'sampler': 0}], 'samplers': [{'magFilter': 9729, 'minFilter': 9987, 'wrapS': 33071, 'wrapT': 33071}],
        'images': [{'bufferView': 4, 'mimeType': 'image/jpeg'}], 'buffers': [{'byteLength': len(blob)}], 'bufferViews': views,
        'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(VP), 'type': 'VEC3', 'min': VP.min(0).tolist(), 'max': VP.max(0).tolist()},
                      {'bufferView': 1, 'componentType': 5126, 'count': len(VP), 'type': 'VEC3'},
                      {'bufferView': 2, 'componentType': 5126, 'count': len(VP), 'type': 'VEC2'},
                      {'bufferView': 3, 'componentType': 5123 if VT.dtype == np.uint16 else 5125, 'count': VT.size, 'type': 'SCALAR'}]}
js = json.dumps(gltf).encode(); js += b' ' * ((-len(js)) % 4)
os.makedirs(os.path.dirname(out_path), exist_ok=True)
with open(out_path, 'wb') as f:
    f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
    f.write(struct.pack('<II', len(js), 0x4E4F534A) + js); f.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
cv2.imwrite(f'{d}/atlas.jpg', atlas)
print(f'{out_path}: {len(VT)} triangles, {(28 + len(js) + len(blob)) / 1024:.0f} KB, {np.ptp(VP[:, 0]):.2f} x {np.ptp(VP[:, 1]):.2f} x {np.ptp(VP[:, 2]):.2f} m')

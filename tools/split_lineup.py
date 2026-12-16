"""Splits a Meshy lineup (several figures side by side in one mesh) into one GLB per figure, by the gaps in x,
each centred on its own outline. Figures from one lineup share one scale (see tools/make-character.sh, headless).
Usage: python3 -I tools/split_lineup.py <lineup.glb> <out prefix>   (writes <prefix>1.glb, <prefix>2.glb, ...)"""
import sys, json, struct, numpy as np
src, prefix = sys.argv[1:3]
d = open(src, 'rb').read(); jl = struct.unpack('<I', d[12:16])[0]; G = json.loads(d[20:20 + jl]); B = d[20 + jl + 8:]
def acc(i):
    a = G['accessors'][i]; bv = G['bufferViews'][a['bufferView']]
    n = {'SCALAR': 1, 'VEC3': 3}[a['type']]; dt = {5126: np.float32, 5125: np.uint32, 5123: np.uint16}[a['componentType']]
    off = bv.get('byteOffset', 0) + a.get('byteOffset', 0); st = bv.get('byteStride', 0); sz = n * np.dtype(dt).itemsize
    if st and st != sz:
        idx = off + np.arange(a['count'])[:, None] * st + np.arange(sz)[None, :]
        return np.frombuffer(B, np.uint8)[idx].copy().view(dt).reshape(-1, n)
    return np.frombuffer(B, dt, count=a['count'] * n, offset=off).reshape(-1, n).copy()
pr = G['meshes'][0]['primitives'][0]
P = acc(pr['attributes']['POSITION']); N = acc(pr['attributes']['NORMAL']); T = acc(pr['indices']).reshape(-1, 3).astype(np.int64)
bins = np.linspace(P[:, 0].min(), P[:, 0].max(), 2001)
h, _ = np.histogram(P[:, 0], bins)
empty = h == 0
# runs of occupied bins = figures
parts, i = [], 0
while i < len(h):
    if not empty[i]:
        j = i
        while j < len(h) and not empty[j]: j += 1
        parts.append((bins[i], bins[j])); i = j
    else: i += 1
print('figures found:', len(parts), [(round(a, 3), round(b, 3)) for a, b in parts])
cx = P[T].mean(1)[:, 0]
for k, (a, b) in enumerate(parts):
    m = (cx >= a) & (cx <= b); tri = T[m]
    used, inv = np.unique(tri.ravel(), return_inverse=True)
    # (the list holds int 0 next to float32s, so it becomes float64 and would turn p into float64 bytes)
    p = P[used].astype(np.float32); c = (p.min(0) + p.max(0)) / 2; p = (p - np.array([c[0], 0, c[2]], np.float32)).astype(np.float32)
    n = N[used].astype(np.float32); t = inv.reshape(-1, 3).astype(np.uint32)
    chunks = [p.tobytes(), n.tobytes(), t.tobytes()]
    views, blob, off = [], b'', 0
    for ch in chunks:
        views.append({'buffer': 0, 'byteOffset': off, 'byteLength': len(ch)}); blob += ch; off += len(ch)
    g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
         'meshes': [{'primitives': [{'attributes': {'POSITION': 0, 'NORMAL': 1}, 'indices': 2}]}],
         'buffers': [{'byteLength': len(blob)}], 'bufferViews': views,
         'accessors': [{'bufferView': 0, 'componentType': 5126, 'count': len(p), 'type': 'VEC3', 'min': p.min(0).tolist(), 'max': p.max(0).tolist()},
                       {'bufferView': 1, 'componentType': 5126, 'count': len(p), 'type': 'VEC3'},
                       {'bufferView': 2, 'componentType': 5125, 'count': t.size, 'type': 'SCALAR'}]}
    js = json.dumps(g).encode(); js += b' ' * ((-len(js)) % 4)
    with open(f'{prefix}{k + 1}.glb', 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(blob)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A) + js); f.write(struct.pack('<II', len(blob), 0x004E4942) + blob)
    print(f'figure {k + 1}: {len(t)} triangles, x {a:+.3f}..{b:+.3f}, height {np.ptp(p[:, 1]):.3f}, width {np.ptp(p[:, 0]):.3f}, depth {np.ptp(p[:, 2]):.3f}')

"""Makes colour versions of an outfit: shifts the colour of the main garment in the painted texture,
leaving skin (hands), neutral fabrics (sweater, trousers, boots) and dark details alone.
Writes public/assets/characters/<name>_colors/1.jpg, 2.jpg, ... (the built character's own texture is colour 0).
Usage: python3 -I outfit_colors.py <picture work dir> <name> [colors.json]
colors.json: {"garment_hue": [12, 40], "region": "coat", "colors": [{"hue": -22, "sat": 0.8, "val": 1.0}, ...]}
  garment_hue is the OpenCV hue range (0-180) of the garment to recolour; hue shifts it, sat and val scale it.
  region "coat" recolours only above the coat's hem (leaves trousers alone); "all" (default) recolours everywhere."""
import sys, json, os
import numpy as np, cv2

work, name = sys.argv[1:3]
spec = json.load(open(sys.argv[3])) if len(sys.argv) > 3 and os.path.exists(sys.argv[3]) else {
    'garment_hue': [12, 40],
    'colors': [
        {'hue': -24, 'sat': 0.85, 'val': 0.95},    # faded red
        {'hue': 14, 'sat': 0.65, 'val': 0.9},      # olive
        {'hue': 82, 'sat': 0.45, 'val': 0.95},     # slate blue
        {'hue': -9, 'sat': 0.5, 'val': 0.75},      # weathered brown
    ]}
L = json.load(open(f'{work}/landmarks.json'))
atlas = cv2.imread(f'{work}/atlas.jpg')
W, H = L['W'], L['H']
hsv = cv2.cvtColor(atlas, cv2.COLOR_BGR2HSV).astype(np.float32)
h, s, v = hsv[..., 0], hsv[..., 1], hsv[..., 2]
lo, hi = spec['garment_hue']
garment = (h >= lo) & (h <= hi) & (s > 45) & (v > 50)
# Keep the hands as they are: a band around each wrist-to-fingertip line, front and back.
keep = np.zeros(garment.shape, np.uint8)
for arm in L['arms'].values():
    for dx in (0, W):
        a = (int(arm['W'][0] + dx), int(arm['W'][1])); b = (int(arm['T'][0] + dx), int(arm['T'][1]))
        cv2.line(keep, a, b, 1, int(arm['w_hand'] * 1.6))
garment &= keep == 0
if os.path.exists(f'{work}/keep.json'):               # pictures of grafted hands and forearms (tools/graft_arms.py)
    for x, y, w_, h_ in json.load(open(f'{work}/keep.json')): garment[y:y + h_, x:x + w_] = False
if spec.get('region') == 'coat':
    garment[L['hem'] + 6:, :] = False                 # below the hem: trousers and boots keep their colour
# Soft edge so the recoloured area blends into its surroundings.
weight = cv2.GaussianBlur(garment.astype(np.float32), (0, 0), 1.5)[..., None]
out_dir = f'public/assets/characters/{name}_colors'
os.makedirs(out_dir, exist_ok=True)
width = 1024
for i, c in enumerate(spec['colors'], 1):
    t = hsv.copy()
    t[..., 0] = (h + c['hue']) % 180
    t[..., 1] = np.clip(s * c['sat'], 0, 255)
    t[..., 2] = np.clip(v * c['val'], 0, 255)
    rec = cv2.cvtColor(t.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
    img = (atlas * (1 - weight) + rec * weight).astype(np.uint8)
    img = cv2.resize(img, (width, int(width * img.shape[0] / img.shape[1])), interpolation=cv2.INTER_AREA)
    cv2.imwrite(f'{out_dir}/{i}.jpg', img, [cv2.IMWRITE_JPEG_QUALITY, 86])
print(f'{len(spec["colors"])} colour versions in {out_dir} ({garment.mean() * 100:.0f}% of the texture recoloured)')

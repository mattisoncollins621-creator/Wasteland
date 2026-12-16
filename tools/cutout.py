"""Cuts Matt's Gemini pictures out of their plain backgrounds and packs them into texture atlases.

Usage: python3 -I tools/cutout.py
Reads art/signs/*.jpg, art/interiors/rug.jpg and art/decals/wear_marks.jpg; writes
public/assets/textures/signs.png, public/assets/textures/decals.png and src/models/atlas.json (pixel rectangles).
White backgrounds are found by flooding in from the edges (so cream paint inside a sign is kept); the magenta
background of the wear marks is unmixed, so soft edges keep their own colour without a pink fringe.
"""
import json, cv2, numpy as np
from PIL import Image, ImageDraw, ImageFont

def white_cutout(img, tol=26):
    h, w = img.shape[:2]
    near = (img.min(axis=2) > 255 - tol) & ((img.max(axis=2).astype(int) - img.min(axis=2)) < 22)
    mask = np.zeros((h + 2, w + 2), np.uint8)
    bg = np.zeros((h, w), np.uint8)
    seeds = [(x, 0) for x in range(0, w, 7)] + [(x, h - 1) for x in range(0, w, 7)] + [(0, y) for y in range(0, h, 7)] + [(w - 1, y) for y in range(0, h, 7)]
    near8 = near.astype(np.uint8)
    for (x, y) in seeds:
        if near8[y, x] and not bg[y, x]:
            m = np.zeros((h + 2, w + 2), np.uint8)
            cv2.floodFill(near8.copy(), m, (x, y), 2, 0, 0, 4 | (255 << 8) | cv2.FLOODFILL_MASK_ONLY)
            bg |= m[1:-1, 1:-1]
    a = 255 - bg
    a = cv2.erode(a, np.ones((3, 3), np.uint8))            # trims the light halo
    a = cv2.GaussianBlur(a, (3, 3), 0)
    return np.dstack([img, a])

def magenta_cutout(img):
    f = img.astype(np.float32)[..., ::-1]                   # RGB
    r, g, b = f[..., 0], f[..., 1], f[..., 2]
    k = np.clip((np.minimum(r, b) - g) / 150.0, 0, 1)       # how much of the pixel is the magenta behind
    a = np.clip(1 - k, 0, 1) ** 1.3                          # Gemini paints soft edges pinkish: thin them out
    M = np.array([255, 0, 255], np.float32)
    fg = (f - (1 - a[..., None]) * M) / np.maximum(a[..., None], 1e-3)
    fg = np.clip(fg, 0, 255)
    # Soft edges carry little trustworthy colour, so they take the colour of the solid paint next to them:
    # spread the solid colours outward with ever wider blurs and fill every pixel that isn't solid.
    core = (a > 0.75).astype(np.float32)
    filled = fg * core[..., None]
    have = core.copy()
    for k in (9, 31, 101, 301):
        num = cv2.blur(fg * core[..., None], (k, k)); den = cv2.blur(core, (k, k))[..., None]
        est = num / np.maximum(den, 1e-4)
        take = (have < 0.5) & (den[..., 0] > 1e-3)
        filled[take] = est[take]; have[take] = 1
    fg = filled
    a = np.where(a < 0.06, 0, a)
    out = np.dstack([fg[..., ::-1], a * 255]).astype(np.uint8)
    return out

def pieces(rgba, min_area=4000, join=25):
    a = (rgba[..., 3] > 30).astype(np.uint8)
    j = cv2.dilate(a, np.ones((join, join), np.uint8))
    n, lab, stats, _ = cv2.connectedComponentsWithStats(j)
    boxes = [tuple(stats[i][:4]) for i in range(1, n) if stats[i][4] > min_area]
    return boxes

def crop(rgba, box, pad=6):
    x, y, w, h = box
    H, W = rgba.shape[:2]
    return rgba[max(0, y - pad):min(H, y + h + pad), max(0, x - pad):min(W, x + w + pad)]

def fit(rgba, cw, ch):
    h, w = rgba.shape[:2]
    s = min(cw / w, ch / h)
    return cv2.resize(rgba, (max(1, int(w * s)), max(1, int(h * s))), interpolation=cv2.INTER_AREA)

def paste(atlas, rects, name, rgba, x, y):
    h, w = rgba.shape[:2]
    atlas[y:y + h, x:x + w] = rgba
    rects[name] = [int(x), int(y), int(w), int(h)]

def poster_text(img):
    # The slogan on Betty's ribbon, in faded red, slightly uneven like old print.
    pil = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    d = ImageDraw.Draw(pil)
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSerifCondensed-Bold.ttf', 78)
    text = 'GROW THE GREATER GOOD!'
    W = d.textlength(text, font=font)
    cx, cy = 885, 1866
    d.text((cx - W / 2, cy - 50), text, font=font, fill=(176, 72, 58))
    out = cv2.cvtColor(np.array(pil), cv2.COLOR_RGB2BGR)
    return out

def main():
    rects = {}
    S = np.zeros((1024, 1024, 4), np.uint8)
    poster = poster_text(cv2.imread('art/signs/betty_poster.jpg'))
    cv2.imwrite('/tmp/poster_text.jpg', cv2.resize(poster, (876, 1168)))
    p = white_cutout(poster); p = crop(p, max(pieces(p), key=lambda b: b[2] * b[3]))
    paste(S, rects, 'betty_poster', fit(p, 330, 440), 0, 0)
    c = white_cutout(cv2.imread('art/signs/cult_banner.jpg')); c = crop(c, max(pieces(c), key=lambda b: b[2] * b[3]))
    paste(S, rects, 'cult_banner', fit(c, 350, 440), 334, 0)
    l = white_cutout(cv2.imread('art/signs/company_logo.jpg')); l = crop(l, max(pieces(l), key=lambda b: b[2] * b[3]))
    paste(S, rects, 'company_logo', fit(l, 336, 336), 688, 0)
    r = white_cutout(cv2.imread('art/interiors/rug.jpg')); r = crop(r, max(pieces(r), key=lambda b: b[2] * b[3]))
    paste(S, rects, 'rug', fit(r, 420, 290), 0, 712)
    s = white_cutout(cv2.imread('art/signs/shop_signs.jpg'))
    boxes = sorted(pieces(s, join=41), key=lambda b: b[0])
    names = ['sign_pub', 'sign_store', 'sign_clinic', 'sign_harbor', 'sign_mechanic']
    assert len(boxes) == 5, boxes
    for i, (n, b) in enumerate(zip(names, boxes)):
        paste(S, rects, n, fit(crop(s, b), 200, 290), i * 204, 444)
    Image.fromarray(cv2.cvtColor(S, cv2.COLOR_BGRA2RGBA)).save('public/assets/textures/signs.png')

    D = np.zeros((1024, 1024, 4), np.uint8)
    m = magenta_cutout(cv2.imread('art/decals/wear_marks.jpg'))
    boxes = pieces(m, min_area=20000, join=31)
    boxes = sorted(boxes, key=lambda b: (b[1] // 400, b[0]))
    names = ['grime', 'rust_streaks', 'moss', 'salt', 'water_ring', 'mud']
    assert len(boxes) == 6, boxes
    for i, (n, b) in enumerate(zip(names, boxes)):
        paste(D, rects, n, fit(crop(m, b, 2), 336, 336), (i % 3) * 341, (i // 3) * 341)
    Image.fromarray(cv2.cvtColor(D, cv2.COLOR_BGRA2RGBA)).save('public/assets/textures/decals.png')
    json.dump({'size': 1024, 'rects': rects}, open('src/models/atlas.json', 'w'), indent=1)
    print(json.dumps(rects))

main()

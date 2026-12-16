"""Cuts Matt's Gemini pictures out of their plain backgrounds and packs them into texture atlases.

Usage: python3 -I tools/cutout.py
Reads art/signs/*.jpg, art/interiors/rug.jpg, art/decals/wear_marks.jpg and art/textures/clouds.jpg; writes
public/assets/textures/signs.png, decals.png, clouds.png and src/models/atlas.json (pixel rectangles).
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
    """The slogan on Betty's ribbon, as old print: each letter set along the ribbon's curve and kept to its flat middle,
    in faded red ink that the paper shows through, slightly off-register, worn away along the creases and in spots."""
    H, W = img.shape[:2]
    text = 'GROW THE GREATER GOOD!'
    # the ribbon's middle line, read off the picture: left end, middle, right end (x, y); the text runs between
    pts = np.array([[345, 1914], [890, 1868], [1425, 1810]], float)
    A = np.vstack([pts[:, 0] ** 2, pts[:, 0], np.ones(3)]).T; curve = np.linalg.solve(A, pts[:, 1])
    y_at = lambda x: curve[0] * x * x + curve[1] * x + curve[2]
    slope_at = lambda x: 2 * curve[0] * x + curve[1]
    font = ImageFont.truetype('/usr/share/fonts/truetype/google-fonts/ofl/bitter/Bitter[wght].ttf', 84)
    try: font.set_variation_by_axes([800])
    except Exception: pass
    widths = [font.getlength(ch) for ch in text]
    track = 3
    total = sum(widths) + track * (len(text) - 1)
    x0, x1 = 400, 1390                                               # inside the ribbon's folds, with a margin
    scale = min(1.0, (x1 - x0) / total)
    ink = Image.new('L', (W, H), 0)
    x = (x0 + x1) / 2 - total * scale / 2
    for ch, w in zip(text, widths):
        cx = x + w * scale / 2
        g = Image.new('L', (int(w * 1.6) + 20, 140), 0)
        ImageDraw.Draw(g).text((g.width / 2, 70), ch, font=font, fill=255, anchor='mm')
        if scale < 1: g = g.resize((max(1, int(g.width * scale)), int(g.height * scale)), Image.LANCZOS)
        g = g.rotate(-np.degrees(np.arctan(slope_at(cx))), resample=Image.BICUBIC, expand=True)
        ink.paste(g, (int(cx - g.width / 2), int(y_at(cx) - g.height / 2)), g)
        x += (w + track) * scale
    ink = np.array(ink).astype(np.float32) / 255
    rng = np.random.default_rng(1957)
    # wear: blotchy loss of ink (large and small spots), heavier where the paper itself is creased or stained
    def noise(scale_px):
        n = rng.random((H // scale_px + 2, W // scale_px + 2)).astype(np.float32)
        return cv2.resize(n, (W, H), interpolation=cv2.INTER_CUBIC)[:H, :W]
    paper = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
    crease = np.clip((cv2.GaussianBlur(paper, (0, 0), 9) - paper) * 6, 0, 1)        # dark lines in the paper
    keep = 0.55 * noise(40) + 0.3 * noise(9) + 0.15 * noise(3)
    keep = np.clip((keep - 0.2) * 3.4, 0, 1) * (1 - 0.8 * crease)
    worn = ink * keep
    # faded red ink, printed slightly twice (off-register), soaked into the paper (multiplied, so its grain shows)
    red = np.array([62, 74, 168], np.float32) / 255                              # BGR
    shadow = np.roll(np.roll(worn, 3, 0), -4, 1) * 0.28
    out = img.astype(np.float32) / 255
    for amount, colour in ((shadow, np.array([80, 90, 150], np.float32) / 255), (worn * 0.85, red)):
        a = amount[..., None]
        out = out * (1 - a) + out * colour * a * 1.15
    return np.clip(out * 255, 0, 255).astype(np.uint8)

def age_poster(p):
    """A poster that has hung outside for years: yellowed, sun-faded, water-stained and foxed, darker at the edges,
    one corner torn away and the edges ragged. p is BGRA."""
    h, w = p.shape[:2]; rng = np.random.default_rng(1961)
    bgr = p[..., :3].astype(np.float32) / 255; a = p[..., 3].astype(np.float32) / 255
    lum = bgr.mean(2, keepdims=True)
    bgr = bgr * 0.7 + lum * 0.3                                                   # sun-faded
    bgr *= np.array([0.80, 0.93, 1.02], np.float32)                               # yellowed (BGR)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    edge = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)) / (0.12 * min(h, w))
    bgr *= (0.78 + 0.22 * np.clip(edge, 0, 1))[..., None]                          # grubby edges
    stain = np.zeros((h, w), np.float32)
    for _ in range(4):                                                           # tide-marked water stains
        cx, cy, r = rng.uniform(0.1, 0.9) * w, rng.uniform(0.05, 0.95) * h, rng.uniform(0.08, 0.2) * w
        d = np.hypot(xx - cx, (yy - cy) * 0.8) / r
        blot = cv2.resize(rng.random((12, 12)).astype(np.float32), (w, h), interpolation=cv2.INTER_CUBIC)
        stain += (np.clip(1 - d, 0, 1) * 0.12 + np.exp(-((d - 1) / 0.07) ** 2) * 0.09) * np.clip(blot * 1.6 - 0.2, 0, 1)
    spots = (rng.random((h, w)) > 0.9975).astype(np.float32)
    stain += cv2.GaussianBlur(spots, (0, 0), 1.6) * 6                               # foxing
    bgr *= (1 - np.clip(stain, 0, 0.45))[..., None] * np.array([1, 0.97, 0.94], np.float32)   # browner where stained
    # ragged edges and a torn corner (bottom left)
    rag = cv2.resize(rng.random((h // 4 + 2, w // 4 + 2)).astype(np.float32), (w, h))[:h, :w]
    a *= (edge * 6 + rag * 0.8 > 0.55).astype(np.float32)
    tear = np.array([[0, h * 0.8], [w * 0.05, h * 0.84], [w * 0.09, h * 0.9], [w * 0.15, h * 0.93], [w * 0.2, h], [0, h]], np.int32)
    m = np.ones((h, w), np.uint8); cv2.fillPoly(m, [tear], 0); a *= m
    out = np.dstack([np.clip(bgr * 255, 0, 255), a * 255]).astype(np.uint8)
    return out

def main():
    rects = {}
    S = np.zeros((1024, 1024, 4), np.uint8)
    poster = poster_text(cv2.imread('art/signs/betty_poster.jpg'))
    cv2.imwrite('/tmp/poster_text.jpg', cv2.resize(poster, (876, 1168)))
    p = white_cutout(poster); p = crop(p, max(pieces(p), key=lambda b: b[2] * b[3])); p = age_poster(p)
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
    # The sky's clouds: Matt's cloud picture off its magenta, as one repeating layer (water.js makeSky).
    cl = magenta_cutout(cv2.imread('art/textures/clouds.jpg'))
    cl = cv2.resize(cl, (1024, 1024), interpolation=cv2.INTER_AREA)
    Image.fromarray(cv2.cvtColor(cl, cv2.COLOR_BGRA2RGBA)).save('public/assets/textures/clouds.png')
    print(json.dumps(rects))

main()

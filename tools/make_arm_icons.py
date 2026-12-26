#!/usr/bin/env python3
"""The pictures on the weapon wheel and in the Pack (D-141): public/assets/ui/arms.webp, five to a row, in the order of ICONS (src/wheel.js).

Drawn from the game's own models by tools/make_arm_icons.js on the built game, so build first (npx vite build), then: python3 tools/make_arm_icons.py
"""
import os, re, subprocess, sys, tempfile
from PIL import Image, ImageFilter
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); OUT = tempfile.mkdtemp(); S = 128
r = subprocess.run(['node', 'tools/dev/step.mjs', 'tools/make_arm_icons.js', OUT, '640', '400'], cwd=ROOT, capture_output=True, text=True); print(r.stdout[-900:])
names = re.findall(r'"(\w+)"', r.stdout); sheet = Image.new('RGBA', (S * 5, S * -(-len(names) // 5)))
for i, k in enumerate(names):
    m = Image.open(f'{OUT}/{k}.jpg').convert('RGBA').resize((S, S), Image.LANCZOS)
    if k == 'fists':      # (nobody's skin in particular)
        g = m.convert('L'); m = Image.merge('RGBA', [g.point(lambda v, q=q: min(255, int(v * q))) for q in (1.12, .98, .78)] + [m.getchannel('A')])
    # (A dark line round it, so that dark iron shows on a dark plate.)
    a = m.getchannel('A'); edge = a.filter(ImageFilter.MaxFilter(3)); line = Image.new('RGBA', (S, S), (12, 9, 6, 0)); line.putalpha(edge.point(lambda v: int(v * .75))); line.alpha_composite(m)
    sheet.paste(line, ((i % 5) * S, (i // 5) * S))
to = f'{ROOT}/public/assets/ui/arms.webp'; sheet.save(to, quality=86, method=6); print(len(names), 'pictures,', os.path.getsize(to), 'bytes')

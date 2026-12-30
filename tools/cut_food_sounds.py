#!/usr/bin/env python3
"""Eating and drinking (phase 4, build 6, D-155): the two clips Ludo made (docs/ASSETS.md) cut up into what the game plays, one bite or one drink at a time.
Usage: python3 tools/cut_food_sounds.py <eat.wav> <drink.wav>   (one channel, 44100; ffmpeg turns the mp3s into them). Writes public/assets/sounds/ludo_eat_*.ogg, ludo_drink_*.ogg, ludo_cork.ogg."""
import os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, resample, sosfilt
R = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/assets/sounds')
def load(p): w = wave.open(p); return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
def cut(a, s, e, pitch=1.0, gain=1.0, fade=(0.006, 0.05)):
    x = a[int(s * R):int(e * R)].copy()
    if pitch != 1: x = resample(x, int(len(x) / pitch))
    i, o = int(fade[0] * R), int(fade[1] * R); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.5; return x * gain
def lay(parts): n = max(int(t * R) + len(x) for t, x in parts); y = np.zeros(n); [y.__setitem__(slice(int(t * R), int(t * R) + len(x)), y[int(t * R):int(t * R) + len(x)] + x) for t, x in parts]; return y
def save(name, y, peak=0.89, low=70):
    y = sosfilt(butter(2, low, 'high', fs=R, output='sos'), y); y = np.tanh(1.3 * y / abs(y).max()) ; y *= peak / abs(y).max(); w = wave.open('/tmp/_c.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((y * 32767).astype(np.int16).tobytes()); w.close()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_c.wav', '-c:a', 'libvorbis', '-q:a', '4', os.path.join(OUT, name)], check=True); print(name, round(len(y) / R, 2), 's')
eat, drink = load(sys.argv[1]), load(sys.argv[2])
# A bite, and then the chewing of it, which in the clip is a good deal quieter.
save('ludo_eat_1.ogg', lay([(0, cut(eat, 0.34, 1.12)), (0.86, cut(eat, 1.58, 2.02, gain=2.6, fade=(0.03, 0.08)))]))
save('ludo_eat_2.ogg', lay([(0, cut(eat, 0.34, 1.12, pitch=0.92, gain=0.95)), (0.92, cut(eat, 2.5, 2.88, pitch=0.97, gain=2.8, fade=(0.03, 0.08)))]))
save('ludo_eat_3.ogg', lay([(0, cut(eat, 0.55, 1.12, pitch=1.06)), (0.62, cut(eat, 1.58, 2.02, pitch=0.9, gain=2.4, fade=(0.03, 0.08))), (1.12, cut(eat, 3.28, 3.6, gain=2.6, fade=(0.03, 0.08)))]))
# And only the chewing, for what is eaten with a spoon.
save('ludo_chew_1.ogg', lay([(0, cut(eat, 1.58, 2.02, fade=(0.03, 0.08))), (0.5, cut(eat, 2.5, 2.88, gain=0.9, fade=(0.03, 0.08)))]), 0.7)
save('ludo_chew_2.ogg', lay([(0, cut(eat, 2.5, 2.88, pitch=0.93, fade=(0.03, 0.08))), (0.46, cut(eat, 3.28, 3.6, gain=1.1, fade=(0.03, 0.08)))]), 0.7)
# Swallows, with the bottle's own low note under them.
note = sosfilt(butter(4, 420, 'low', fs=R, output='sos'), cut(drink, 2.5, 2.95, fade=(0.02, 0.2)))
glug = lambda p, g: cut(drink, 3.62, 4.08, pitch=p, gain=g, fade=(0.02, 0.1))
bend = lambda p, g: resample(note, int(len(note) / p)) * g
save('ludo_drink_1.ogg', lay([(0, glug(1.0, 11)), (0.2, bend(0.82, 0.35)), (0.42, glug(1.07, 12)), (0.6, bend(0.9, 0.3)), (0.82, glug(0.95, 9))]))
save('ludo_drink_2.ogg', lay([(0, glug(0.94, 11)), (0.18, bend(0.88, 0.35)), (0.46, glug(1.02, 12)), (0.66, bend(0.78, 0.3))]))
save('ludo_cork.ogg', lay([(0, cut(drink, 1.12, 1.3, gain=1.6, fade=(0.03, 0.03))), (0.2, cut(drink, 2.46, 2.95))]))

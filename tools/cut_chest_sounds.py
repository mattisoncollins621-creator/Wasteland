#!/usr/bin/env python3
"""A chest's lid (phase 4, build 6, D-156): the one clip Ludo made (docs/ASSETS.md) cut up into the lid going up and the lid coming down.
Usage: python3 tools/cut_chest_sounds.py <chest.wav>   (one channel, 44100; ffmpeg turns the mp3 into it). Writes public/assets/sounds/ludo_chest_open.ogg and ludo_chest_shut.ogg.
The hinges in the clip are far quieter than the knocks, so they are brought up; the times fit the lid's own (src/chests.js, CHEST.secs)."""
import os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, resample, sosfilt
R = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/assets/sounds')
w = wave.open(sys.argv[1]); a = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
def cut(s, e, pitch=1.0, gain=1.0, fade=(0.006, 0.05)):
    x = a[int(s * R):int(e * R)].copy()
    if pitch != 1: x = resample(x, int(len(x) / pitch))
    i, o = int(fade[0] * R), int(fade[1] * R); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.5; return x * gain
def lay(parts): n = max(int(t * R) + len(x) for t, x in parts); y = np.zeros(n); [y.__setitem__(slice(int(t * R), int(t * R) + len(x)), y[int(t * R):int(t * R) + len(x)] + x) for t, x in parts]; return y
def save(name, y, peak=0.89, low=60):
    y = sosfilt(butter(2, low, 'high', fs=R, output='sos'), y); y = np.tanh(1.2 * y / abs(y).max()); y *= peak / abs(y).max(); f = wave.open('/tmp/_c.wav', 'wb'); f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes((y * 32767).astype(np.int16).tobytes()); f.close()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_c.wav', '-c:a', 'libvorbis', '-q:a', '4', os.path.join(OUT, name)], check=True); print(name, round(len(y) / R, 2), 's')
# The latch, the hinges going up, and the lid against its stop.
save('ludo_chest_open.ogg', lay([(0, cut(0.52, 0.7, gain=3.2)), (0.16, cut(0.7, 1.12, gain=9, fade=(0.04, 0.08))), (0.5, cut(1.36, 1.56, pitch=0.94, gain=12, fade=(0.03, 0.08))), (0.66, cut(2.08, 2.3, gain=9, fade=(0.04, 0.08))), (0.93, cut(1.78, 2.08, gain=4.2, fade=(0.004, 0.09)))]))
# The hinges coming down, and the lid shut.
save('ludo_chest_shut.ogg', lay([(0, cut(0.7, 1.08, pitch=1.08, gain=9, fade=(0.05, 0.08))), (0.3, cut(2.08, 2.34, pitch=0.9, gain=9, fade=(0.04, 0.06))), (0.58, cut(3.2, 3.76, gain=0.95, fade=(0.02, 0.12)))]))

#!/usr/bin/env python3
"""Washing, and the cold (phase 4, build 8's second half, D-160): the five clips Ludo made (docs/ASSETS.md) cut into the pump (one), hands and face in a basin (one), a bath (two),
clothes being scrubbed (three rubs) and teeth chattering (two).
Usage: python3 tools/cut_wash_sounds.py <folder with w1.wav .. w5.wav>   (one channel, 44100; ffmpeg turns the mp3s into them)."""
import os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, sosfilt
R = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/assets/sounds')
def load(n): w = wave.open(os.path.join(sys.argv[1], f'w{n}.wav')); return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
S = {n: load(n) for n in range(1, 6)}
def cut(n, s, e, fade=(0.01, 0.08)):
    x = S[n][int(s * R):int(e * R)].copy(); i, o = int(fade[0] * R), int(fade[1] * R); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.5; return x
def save(name, y, peak=0.89, low=70):
    y = sosfilt(butter(2, low, 'high', fs=R, output='sos'), y); y = np.tanh(1.1 * y / abs(y).max()); y *= peak / abs(y).max(); f = wave.open('/tmp/_c.wav', 'wb'); f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes((y * 32767).astype(np.int16).tobytes()); f.close()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_c.wav', '-c:a', 'libvorbis', '-q:a', '4', os.path.join(OUT, name)], check=True); print(name, round(len(y) / R, 2), 's')
save('ludo_pump.ogg', cut(1, 0.12, 4.9, (0.01, 0.7)))
save('ludo_wash_hands.ogg', cut(2, 0.18, 4.25, (0.02, 0.35)))
for i, (s, e) in enumerate([(0.72, 3.3), (1.72, 3.3)]): save(f'ludo_bath_{i + 1}.ogg', cut(3, s, e, (0.05, 0.3)))
for i, (s, e) in enumerate([(1.45, 2.35), (2.45, 3.05), (3.33, 3.98)]): save(f'ludo_scrub_{i + 1}.ogg', cut(4, s, e, (0.02, 0.1)))
for i, (s, e) in enumerate([(0.62, 1.95), (2.75, 4.7)]): save(f'ludo_teeth_{i + 1}.ogg', cut(5, s, e, (0.01, 0.12)), low=180)

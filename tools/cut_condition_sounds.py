#!/usr/bin/env python3
"""How you are (phase 4, build 8, D-159): the seven clips Ludo made (docs/ASSETS.md) cut up into hiccups (three takes each for a man and a woman), a yawn and being sick
(one each), and a hungry stomach (two). Being sick is laid out so that it comes up 1.35 seconds in, for both of them: SICK.up in src/sick.js.
Usage: python3 tools/cut_condition_sounds.py <folder with s1.wav .. s7.wav>   (one channel, 44100; ffmpeg turns the mp3s into them)."""
import os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, resample, sosfilt
R = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/assets/sounds')
def load(n): w = wave.open(os.path.join(sys.argv[1], f's{n}.wav')); return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
S = {n: load(n) for n in range(1, 8)}
def cut(n, s, e, pitch=1.0, gain=1.0, fade=(0.006, 0.05)):
    x = S[n][int(s * R):int(e * R)].copy()
    if pitch != 1: x = resample(x, int(len(x) / pitch))
    i, o = int(fade[0] * R), int(fade[1] * R); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.5; return x * gain
def lay(parts): n = max(int(t * R) + len(x) for t, x in parts); y = np.zeros(n); [y.__setitem__(slice(int(t * R), int(t * R) + len(x)), y[int(t * R):int(t * R) + len(x)] + x) for t, x in parts]; return y
def save(name, y, peak=0.89, low=90):
    y = sosfilt(butter(2, low, 'high', fs=R, output='sos'), y); y = np.tanh(1.1 * y / abs(y).max()); y *= peak / abs(y).max(); f = wave.open('/tmp/_c.wav', 'wb'); f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes((y * 32767).astype(np.int16).tobytes()); f.close()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_c.wav', '-c:a', 'libvorbis', '-q:a', '4', os.path.join(OUT, name)], check=True); print(name, round(len(y) / R, 2), 's')
for i, (s, e) in enumerate([(0.56, 0.88), (2.55, 2.82), (4.03, 4.3)]): save(f'ludo_hic_man_{i + 1}.ogg', cut(1, s, e))
for i, (s, e) in enumerate([(1.57, 1.84), (2.33, 2.54), (3.85, 4.12)]): save(f'ludo_hic_woman_{i + 1}.ogg', cut(2, s, e))
# Being sick: a heave or two with nothing, then it comes (1.35 s), and a spit after.
save('ludo_sick_man.ogg', cut(3, 0.7, 3.85, fade=(0.02, 0.2)))
save('ludo_sick_woman.ogg', lay([(0.05, cut(4, 4.34, 4.6, gain=2.2, fade=(0.02, 0.06))), (0.72, cut(4, 4.34, 4.6, pitch=0.93, gain=3, fade=(0.02, 0.06))), (1.3, cut(4, 0.5, 3.6, fade=(0.01, 0.2)))]))
# A yawn: the breath in, and out again.
save('ludo_yawn_man.ogg', lay([(0, cut(5, 1.5, 2.75, gain=1.5, fade=(0.1, 0.1))), (1.2, cut(5, 3.34, 4.66, gain=0.8, fade=(0.02, 0.25)))]))
save('ludo_yawn_woman.ogg', lay([(0, cut(6, 0.2, 1.45, gain=3, fade=(0.1, 0.1))), (1.15, cut(6, 2.1, 4.3, gain=0.8, fade=(0.02, 0.4)))]))
for i, (s, e) in enumerate([(0.78, 1.9), (2.02, 2.85)]): save(f'ludo_stomach_{i + 1}.ogg', cut(7, s, e, fade=(0.01, 0.15)), low=50)

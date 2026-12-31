#!/usr/bin/env python3
"""Locks (phase 4, build 7, D-158): the four clips Ludo made (docs/ASSETS.md) cut up into the pick turning (four takes), the pick breaking (two), a lock
giving, a padlock springing open, a locked door tried, and a key turned in a lock.
Usage: python3 tools/cut_lock_sounds.py <folder with s1.wav .. s4.wav>   (one channel, 44100; ffmpeg turns the mp3s into them)."""
import os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, resample, sosfilt
R = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/assets/sounds')
def load(n): w = wave.open(os.path.join(sys.argv[1], f's{n}.wav')); return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
S = {n: load(n) for n in (1, 2, 3, 4)}
def cut(n, s, e, pitch=1.0, gain=1.0, fade=(0.004, 0.04)):
    x = S[n][int(s * R):int(e * R)].copy()
    if pitch != 1: x = resample(x, int(len(x) / pitch))
    i, o = int(fade[0] * R), int(fade[1] * R); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.5; return x * gain
def lay(parts): n = max(int(t * R) + len(x) for t, x in parts); y = np.zeros(n); [y.__setitem__(slice(int(t * R), int(t * R) + len(x)), y[int(t * R):int(t * R) + len(x)] + x) for t, x in parts]; return y
def save(name, y, peak=0.89, low=90):
    y = sosfilt(butter(2, low, 'high', fs=R, output='sos'), y); y = np.tanh(1.1 * y / abs(y).max()); y *= peak / abs(y).max(); f = wave.open('/tmp/_c.wav', 'wb'); f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes((y * 32767).astype(np.int16).tobytes()); f.close()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_c.wav', '-c:a', 'libvorbis', '-q:a', '4', os.path.join(OUT, name)], check=True); print(name, round(len(y) / R, 2), 's')
for i, (s, e) in enumerate([(0.38, 0.56), (1.53, 1.72), (2.62, 2.95), (3.72, 3.95)]): save(f'ludo_pick_turn_{i + 1}.ogg', cut(1, s, e))
# The snap, and the piece of it that falls.
save('ludo_pick_snap_1.ogg', lay([(0, cut(2, 0.09, 0.34)), (0.2, cut(2, 2.32, 2.52, gain=1.6)), (0.36, cut(2, 2.68, 2.84, gain=1.1))]))
save('ludo_pick_snap_2.ogg', lay([(0, cut(2, 0.09, 0.32, pitch=1.12)), (0.16, cut(2, 2.68, 2.84, gain=1.2)), (0.3, cut(2, 1.68, 1.86, gain=2.2))]))
# The lock turning over and its bolt going back; the padlock's loop let go.
save('ludo_lock_open.ogg', lay([(0, cut(3, 0.72, 1.12, gain=0.8, fade=(0.03, 0.06))), (0.36, cut(3, 1.38, 1.78, gain=1.6, fade=(0.003, 0.12)))]))
save('ludo_padlock_open.ogg', cut(3, 2.5, 3.1, fade=(0.02, 0.12)))
# The latch of a door that will not open; a key going in, and round.
save('ludo_door_locked.ogg', cut(4, 0.08, 1.3, fade=(0.01, 0.15)))
save('ludo_key_turn.ogg', cut(4, 2.0, 3.0, fade=(0.02, 0.15)))

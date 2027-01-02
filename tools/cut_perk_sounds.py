#!/usr/bin/env python3
"""Perks (phase 4, build 9, D-161): the three clips Ludo made (docs/ASSETS.md) cut up into the faint tick by the right place in a lock (four takes), a weapon taken to pieces, and time
slowing down as you aim (its heartbeat, brought up to where a laptop can play it, under a breath of air that sinks away, which is made here).
Usage: python3 tools/cut_perk_sounds.py <folder with s1.wav .. s3.wav>   (one channel, 44100; ffmpeg turns the mp3s into them)."""
import os, subprocess, sys, wave
import numpy as np
from scipy.signal import butter, resample, sosfilt
R = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../public/assets/sounds')
def load(n): w = wave.open(os.path.join(sys.argv[1], f's{n}.wav')); return np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
S = {n: load(n) for n in (1, 2, 3)}
def cut(n, s, e, pitch=1.0, gain=1.0, fade=(0.002, 0.03)):
    x = S[n][int(s * R):int(e * R)].copy()
    if pitch != 1: x = resample(x, int(len(x) / pitch))
    i, o = int(fade[0] * R), int(fade[1] * R); x[:i] *= np.linspace(0, 1, i); x[-o:] *= np.linspace(1, 0, o) ** 1.5; return x * gain
def lay(parts): n = max(int(t * R) + len(x) for t, x in parts); y = np.zeros(n); [y.__setitem__(slice(int(t * R), int(t * R) + len(x)), y[int(t * R):int(t * R) + len(x)] + x) for t, x in parts]; return y
def save(name, y, peak=0.89, low=90):
    y = sosfilt(butter(2, low, 'high', fs=R, output='sos'), y); y = np.tanh(1.1 * y / abs(y).max()); y *= peak / abs(y).max(); f = wave.open('/tmp/_c.wav', 'wb'); f.setnchannels(1); f.setsampwidth(2); f.setframerate(R); f.writeframes((y * 32767).astype(np.int16).tobytes()); f.close()
    subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', '/tmp/_c.wav', '-c:a', 'libvorbis', '-q:a', '4', os.path.join(OUT, name)], check=True); print(name, round(len(y) / R, 2), 's')
# The ticks: where each begins, found by the sharpest rise about it.
for i, about in enumerate([0.46, 1.84, 2.16, 2.82]):
    a = int((about - 0.14) * R); x = abs(S[1][a:int((about + 0.14) * R)]); p = a + int(x.argmax()); save(f'ludo_pick_near_{i + 1}.ogg', cut(1, p / R - 0.006, p / R + 0.07), low=400)
# A screw, a part slid off, small metal put down, a last click.
save('ludo_take_apart.ogg', lay([(0, cut(2, 1.62, 1.84, gain=0.6)), (0.5, cut(2, 2.14, 2.42, gain=1.5)), (1.0, cut(2, 2.42, 2.72, gain=1.6)), (1.5, cut(2, 1.62, 1.82, pitch=1.2, gain=0.5)), (2.15, cut(2, 3.28, 3.61, fade=(0.004, 0.1)))]))
# Time slowing.
n = int(1.5 * R); rng = np.random.default_rng(9); z = rng.normal(size=n); air = np.zeros(n); t = np.arange(n) / R; lp = bp = 0.0
fc = 1500 * np.exp(-t * 2.6) + 160
for i in range(n): f = 2 * np.sin(np.pi * fc[i] / R); hp = z[i] - lp - 0.7 * bp; bp += f * hp; lp += f * bp; air[i] = bp
air *= np.minimum(1, t / 0.06) * np.exp(-t * 2.2); air /= abs(air).max()
save('ludo_time_slow.ogg', lay([(0, air * 0.42), (0.12, cut(3, 0.1, 0.9, pitch=1.9, gain=1.0, fade=(0.01, 0.2))), (0.86, cut(3, 1.44, 2.1, pitch=1.9, gain=0.6, fade=(0.01, 0.2)))]), low=60)

#!/usr/bin/env python3
"""mix.py <project> : narration.wav + sfx.json (written by render.mjs) -> mix.wav
Voice on top. One synthesized sound per visual event (pop/tick/whoosh/thud/ding/pen/key), each placed on the event's word.
A quiet generated music bed (-27 dB) is ducked under speech. All sounds are generated here: no samples, no licences.
"""
import json, sys, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, lfilter

SR = 48000
rs = np.random.RandomState(4)
env = lambda n, a, d: np.minimum(1, np.arange(n) / max(1, a * SR)) * np.exp(-np.arange(n) / (d * SR))
def lp(x, f): b, a = butter(2, f / (SR / 2)); return lfilter(b, a, x)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], btype="band"); return lfilter(b, a, x)

def snd(kind):
    if kind == "pop":
        n = int(0.14 * SR); t = np.arange(n) / SR; f = 520 * np.exp(-t * 18) + 300; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.04) * 0.9
    if kind == "tick":
        n = int(0.05 * SR); return bp(rs.randn(n), 2500, 7000) * env(n, 0.0005, 0.008) * 0.8
    if kind == "key":
        n = int(0.06 * SR); return (bp(rs.randn(n), 1200, 5000) * 0.7 + np.sin(2 * np.pi * 180 * np.arange(n) / SR) * 0.3) * env(n, 0.0005, 0.012)
    if kind == "whoosh":
        n = int(0.55 * SR); x = bp(rs.randn(n), 400, 5000) * np.sin(np.linspace(0, np.pi, n)) ** 2; return x * 0.7
    if kind == "thud":
        n = int(0.4 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * (55 + 90 * np.exp(-t * 30)) * t) * env(n, 0.002, 0.11) + lp(rs.randn(n), 600) * env(n, 0.001, 0.03) * 0.5) * 1.1
    if kind == "ding":
        n = int(0.5 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * 988 * t) + 0.5 * np.sin(2 * np.pi * 1480 * t)) * env(n, 0.002, 0.12) * 0.55
    if kind == "pen":
        n = int(0.4 * SR); return bp(rs.randn(n), 1800, 6500) * np.sin(np.linspace(0, np.pi, n)) * (0.5 + 0.5 * np.sin(np.arange(n) / SR * 90)) * 0.4
    return np.zeros(10)

def music(dur, voice_env):
    # Am - F - C - G pad with a soft pluck, 84 bpm. Triangle-ish tones through a low-pass.
    n = int(dur * SR); t = np.arange(n) / SR; beat = 60 / 84; chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    x = np.zeros(n)
    for bar in range(int(dur / (beat * 4)) + 1):
        c = chords[bar % 4]; s, e = int(bar * beat * 4 * SR), min(n, int((bar + 1) * beat * 4 * SR)); tt = t[s:e] - t[s]
        pad = sum(np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * tt) + 0.3 * np.sin(4 * np.pi * 440 * 2 ** ((m - 69) / 12) * tt) for m in c) / 3
        x[s:e] += pad * np.minimum(1, tt / 0.4) * np.minimum(1, (tt[-1] - tt) / 0.4) * 0.5
        for k in range(8):
            ps = int(k * beat * 0.5 * SR)
            if ps + 4000 < e - s: m = c[(k * 2) % 3] + 12; seg = np.arange(int(0.35 * SR)); pl = np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * seg / SR) * env(len(seg), 0.003, 0.09); L = min(len(seg), e - s - ps); x[s + ps:s + ps + L] += pl[:L] * 0.25
    x = lp(x, 2600); x /= np.abs(x).max() + 1e-9
    duck = 1 - 0.55 * np.convolve(voice_env, np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")  # lower the bed while someone talks
    return x * duck * 10 ** (-27 / 20)

def main(proj):
    proj = pathlib.Path(proj); v, sr = sf.read(proj / "narration.wav"); v = v if v.ndim == 1 else v.mean(1)
    if sr != SR: v = np.interp(np.arange(int(len(v) * SR / sr)) / SR, np.arange(len(v)) / sr, v)
    tail = 1.2; n = len(v) + int(tail * SR); out = np.zeros(n); out[:len(v)] += v * 0.9
    ve = np.zeros(n); ve[:len(v)] = (np.abs(v) > 0.02).astype(float)
    last = {}
    for e in json.load(open(proj / "sfx.json")):
        if e["t"] - last.get(e["kind"], -9) < 0.09: continue  # no machine-gun duplicates
        last[e["kind"]] = e["t"]; s = snd(e["kind"]); i = max(0, int(e["t"] * SR)); L = min(len(s), n - i)
        if L > 0: out[i:i + L] += s[:L] * e.get("gain", 0.5) * 10 ** (-13 / 20)
    out += music(n / SR, ve)[:n]
    out = np.tanh(out * 1.1) * 0.95; sf.write(proj / "mix.wav", out, SR); print("mix.wav", round(n / SR, 1), "s")

main(sys.argv[1])

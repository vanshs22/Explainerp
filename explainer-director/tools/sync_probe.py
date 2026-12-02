#!/usr/bin/env python3
"""sync_probe.py <project> : (1) audio offset of final.mp4 vs narration.wav, (2) word-time error of timing.json against real pauses in the voice."""
import json, os, subprocess, sys, pathlib
import numpy as np, soundfile as sf
proj = pathlib.Path(sys.argv[1]); FF = os.environ.get("FFMPEG", "ffmpeg")
subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(proj / "final.mp4"), "-vn", "-ac", "1", "-ar", "24000", str(proj / "_dec.wav")], check=True)
a, sr = sf.read(proj / "narration.wav"); b, _ = sf.read(proj / "_dec.wav"); os.remove(proj / "_dec.wav")
hop = sr // 200  # 5 ms
env = lambda x: np.array([np.sqrt((x[i:i + hop] ** 2).mean()) for i in range(0, len(x) - hop, hop)])
ea, eb = env(a), env(b); n = min(len(ea), len(eb)); ea, eb = ea[:n], eb[:n]
# music/sfx sit under the voice, so correlate loud parts only
la = np.correlate(eb - eb.mean(), ea - ea.mean(), "full"); lag = (np.argmax(la) - (n - 1)) * 5
print(f"audio in final.mp4 is {lag:+d} ms vs narration.wav (positive = late)")
tm = json.load(open(proj / "timing.json")); e = ea; thr = max(e) * 0.03
segs = []; on = None
for i, v in enumerate(e):
    if v > thr and on is None: on = i
    if v <= thr and on is not None:
        if segs and (on - segs[-1][1]) * 5 < 60: segs[-1][1] = i
        else: segs.append([on, i])
        on = None
starts = np.array([s[0] * 0.005 for s in segs]); ends = np.array([s[1] * 0.005 for s in segs])
W = [w for s in tm["scenes"] for w in s["words"]]
ws = np.array([w["t0"] for w in W]); we = np.array([w["t1"] for w in W])
ds = [ws[np.argmin(abs(ws - t))] - t for t in starts if min(abs(ws - t)) < 0.35]
de = [we[np.argmin(abs(we - t))] - t for t in ends if min(abs(we - t)) < 0.35]
print(f"word START vs real speech onset after a pause: median {np.median(ds)*1000:+.0f} ms, p90 |err| {np.percentile(abs(np.array(ds)),90)*1000:.0f} ms (n={len(ds)})")
print(f"word END   vs real speech end before a pause : median {np.median(de)*1000:+.0f} ms, p90 |err| {np.percentile(abs(np.array(de)),90)*1000:.0f} ms (n={len(de)})")

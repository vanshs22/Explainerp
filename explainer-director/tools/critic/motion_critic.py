#!/usr/bin/env python3
"""Motion critic: looks at the rendered video. Rhythm, dead stretches, unplanned flashes, spikes (thrust), and whether every anchored event
becomes visible in its own rectangle within a tolerance of its spoken word."""
import json, os, sys, statistics as st
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import numpy as np, cv2

LEAD = 0.08

def run(proj, video=None):
    d = load(proj); P = d["p"]; M = d["model"]; T = M["duration"]; dims = []; video = video or str(P / "final.mp4")
    c = cv2.VideoCapture(video); fps = c.get(5) or 30; fr = []
    while True:
        ok, f = c.read()
        if not ok: break
        fr.append(cv2.cvtColor(cv2.resize(f, (180, 320)), cv2.COLOR_BGR2GRAY).astype(np.float32))
    n = len(fr); D = np.array([0] + [float(np.abs(fr[i] - fr[i - 1]).mean()) for i in range(1, n)]); L = np.array([f.mean() for f in fr])
    hot = D > 2.0; ev = [i for i in range(1, n) if hot[i] and not hot[i - 1]]; ev = [e for k, e in enumerate(ev) if k == 0 or e - ev[k - 1] > 8]
    per10 = len(ev) / (n / fps) * 10; gaps = np.diff(ev) / fps if len(ev) > 1 else np.array([T]); lo = cur = 0
    for x in D[: max(1, n - int(1.6 * fps))]: cur = cur + 1 if x < 0.35 else 0; lo = max(lo, cur)
    board = M["style"] != "host"  # board-only references run 3.4-4.4 changes/10 s, median gap 1.1-2.4 s (docs/REFERENCE-ANALYSIS.md); host references 8.8-15.7
    dims.append(Dim("rhythm", (band(per10, 3.5, 12, 1.5, 22) if board else band(per10, 6, 14, 2, 24)) * 0.3 + atmost(float(np.median(gaps)), 1.8 if board else 1.2, 3.0 if board else 2.5) * 0.25 + atmost(float(gaps.max()), 4.5 if board else 3.2, 7 if board else 6) * 0.25 + atmost(lo / fps, 1.6 if board else 1.2, 3.0 if board else 2.5) * 0.2, 16, f"{per10:.1f} visible changes/10 s, median gap {np.median(gaps):.2f} s, max gap {gaps.max():.1f} s, longest still {lo/fps:.2f} s", "something changes every ~1 s, never a dead second", "give the quiet stretch a card event, or shorten the sentence: " + ", ".join(f"{ev[i]/fps:.0f}-{ev[i+1]/fps:.0f}s" for i in range(len(ev) - 1) if gaps[i] > 3.2)))
    # unplanned flashes: the BACKGROUND (top strip + side margins, where no card lives) jumping in brightness outside a planned transition
    Lb = np.array([float(np.concatenate([f[:10].ravel(), f[:, :3].ravel(), f[:, -3:].ravel()]).mean()) for f in fr]); planned = [(s["t0"] - 0.45, s["t0"] + 0.45) for i, s in enumerate(M["scenes"]) if s["in"] or s.get("color") or (i and M["scenes"][i - 1].get("color"))]  # transitions and colour-block changes are deliberate
    dl = np.abs(np.diff(Lb)); steps = [i for i in range(len(dl)) if dl[i] > 9 and not any(a <= i / fps <= b for a, b in planned)]
    pun = len(M["punches"]); dims.append(Dim("calm (no thrusts)", atmost(len(steps), 0, 3) * 0.6 + atmost(pun, 3, 8) * 0.4, 16, f"{len(steps)} unplanned background flashes, {pun} camera punches", "no flashes or jolts except on a planned transition", "background flash at " + ", ".join(f"{i/fps:.1f}s" for i in steps[:5]) + ": remove the event that causes it; delete `punch` entries."))
    # event visibility + sync: the first visible change in the block's own rectangle
    tested = ok_n = hidden = 0; lags = []; bad = []
    for b in M["blocks"]:
        evs_ = [{"op": "enter", "t": b["t0"] + LEAD}] if b["t0"] > 0.3 and b["type"] != "stamp" and not any(abs(b["t0"] - s["t0"]) < 0.03 or (s["in"] and -0.1 < b["t0"] - s["t0"] < 0.6) for s in M["scenes"]) else []  # a block that opens a transition is timed by the transition
        for e in evs_ + b["ev"]:
            if e["op"] not in ("enter", "pop", "slam", "line", "check", "node", "free", "rate", "left", "right") or e["t"] < 0.3 or e["t"] > T - 1: continue
            if any(0 <= e["t"] - s["t0"] < 0.9 for s in M["scenes"][1:]): continue  # the scene swap itself changes this rectangle
            if any(o is not e and o["op"] in ("zoom", "cursor", "ring", "pop", "node", "line", "left", "right") and e["t"] - 0.8 < o["t"] < e["t"] + 0.15 for o in b["ev"] + [{"op": "pop", "t": b["t0"] + LEAD}] if o is not e) and e["op"] != "enter": continue  # neighbours change the same rectangle
            r = b["rect"]; x0, x1, y0, y1 = int(r["x"] / 6), int((r["x"] + r["w"]) / 6), int(r["y"] / 6), int((r["y"] + r["h"]) / 6); i0 = int((e["t"] - 0.25) * fps); i1 = min(n - 1, int((e["t"] + 0.6) * fps)); tested += 1; found = None
            base = np.mean([np.abs(fr[i][y0:y1, x0:x1] - fr[i - 1][y0:y1, x0:x1]).mean() for i in range(max(1, i0 - 6), max(2, i0))] or [0.0])
            for i in range(max(1, i0), i1):
                if np.abs(fr[i][y0:y1, x0:x1] - fr[i - 1][y0:y1, x0:x1]).mean() > max(0.9, base * 3): found = i; break
            if found is None: hidden += 1; bad.append(f"{b['id']}:{e['op']}@{e['t']:.1f}s"); continue
            lag = found / fps - (e["t"] + LEAD); lags.append(lag)
            if -0.14 <= lag <= 0.08: ok_n += 1
            else: bad.append(f"{b['id']}:{e['op']} lag {lag*1000:+.0f}ms")
    frac = ok_n / max(1, tested); med_lag = float(np.median(lags)) if lags else 0
    dims.append(Dim("event sync", atleast(frac, 0.85, 0.5) * 0.7 + atmost(hidden, 1, 6) * 0.3, 22, f"{ok_n}/{tested} events land within -140..+80 ms of their word (median {med_lag*1000:+.0f} ms), {hidden} produce no visible change", "every event is visible and lands on its word", "check these events: " + ", ".join(bad[:6]) + "."))
    # export: the stream must say which colour matrix and range it uses, or players guess and the grade shifts
    import subprocess; info = subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-hide_banner", "-i", video], capture_output=True, text=True).stderr; tagged = "bt709" in info and "tv" in info
    dims.append(Dim("export colour tags", 100 if tagged else 0, 4, "bt709 / tv range tagged" if tagged else "no BT.709 tags", "H.264 stream tagged BT.709, limited range", "re-render with tools/render.mjs (it writes the tags and the grade)"))
    return stage("motion", dims)

if __name__ == "__main__":
    print(json.dumps(run(sys.argv[1]), indent=1))

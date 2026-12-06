#!/usr/bin/env python3
"""qa.py <project> [video]  -> measured report + contact sheets, compared with the numbers measured on the 15 reference videos.

Checks (FAIL = fix before showing the user):
  motion      host style: events/10 s >= 6, median gap <= 1.2 s, max gap <= 3.2 s, longest still <= 1.2 s
              board style (no host): >= 5, <= 1.5 s, <= 3.5 s, <= 1.4 s. Calm on purpose: thrusts and pops are a lint warning (tools/lint.mjs), not a goal.
  sync        >= 80 % of sound-effect cues have a visual change within 0.25 s (visuals land on their words)
  pace        speech 2.9-3.9 words/s
  loudness    integrated -16..-12 LUFS, true peak <= -1 dB
  stage       stage area never empty for > 0.6 s
  first frame frame 0 is not blank (hook visible at once)
Then LOOK at qa_sheet_*.jpg: numbers cannot see a crooked layout.
"""
import json, os, re, subprocess, sys, pathlib
import cv2, numpy as np

FF = os.environ.get("FFMPEG", "ffmpeg")


def main(proj, video=None):
    proj = pathlib.Path(proj); video = video or str(proj / "final.mp4")
    style = json.load(open(proj / "storyboard.json")).get("style", "host"); B = {"host": (6, 1.2, 3.2, 1.2), "board": (5, 1.5, 3.5, 1.4)}[style]  # calm by design: the old limits (8 events / 0.8 s still) could only be met with camera thrusts
    sfx = json.load(open(proj / "sfx.json")); tm = json.load(open(proj / "timing.json"))
    c = cv2.VideoCapture(video); fps = c.get(5); n = int(c.get(7)); prev = None; diff = []; stage = []; first = None; thumbs = []
    while True:
        ok, f = c.read()
        if not ok: break
        s = cv2.resize(f, (108, 192)); g = cv2.cvtColor(s, cv2.COLOR_BGR2GRAY).astype(np.float32)
        diff.append(0 if prev is None else float(np.abs(g - prev).mean())); prev = g
        reg = g[44:140, 6:102]; stage.append(float(reg.std()))  # stage band, compared with its own background
        if first is None: first = float(g.std())
        if len(diff) % int(fps) == 1: thumbs.append(cv2.resize(f, (216, 384)))
    d = np.array(diff); T = len(d) / fps
    hot = d > 2.0; ev = [i for i in range(1, len(d)) if hot[i] and not hot[i - 1]]; ev = [e for k, e in enumerate(ev) if k == 0 or e - ev[k - 1] > 8]
    gaps = np.diff(ev) / fps if len(ev) > 1 else np.array([T]); lo = 0; cur = 0
    for x in d[: max(1, len(d) - int(1.6 * fps))]:  # the last 1.6 s is the end card hold
        cur = cur + 1 if x < 0.35 else 0; lo = max(lo, cur)
    near = sum(any(abs(e - round(x["t"] * fps)) <= 8 for e in range(max(0, round(x["t"] * fps) - 8), min(len(d), round(x["t"] * fps) + 9)) if d[e] > 1.0) for x in sfx if x["t"] * fps < len(d))
    synced = near / max(1, len(sfx)); words = sum(len(s["words"]) for s in tm["scenes"]); wps = words / tm["scenes"][-1]["speech_t1"]
    r = subprocess.run([FF, "-i", video, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    lufs = float(re.findall(r"I:\s+(-?[\d.]+) LUFS", r)[-1]); tp = float(re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)[-1])
    emp = np.array(stage) < 0.8; run = best = 0
    for e in emp: run = run + 1 if e else 0; best = max(best, run)
    rows = [("events / 10 s", f"{len(ev) / T * 10:.1f}", len(ev) / T * 10 >= B[0]), ("median gap s", f"{np.median(gaps):.2f}", np.median(gaps) <= B[1]), ("max gap s", f"{gaps.max():.1f}", gaps.max() <= B[2]),
            ("longest still s", f"{lo / fps:.2f}", lo / fps <= B[3]), ("sfx synced to a visual change", f"{synced * 100:.0f}%", synced >= 0.8), ("words / s", f"{wps:.2f}", 2.9 <= wps <= 3.9),
            ("loudness LUFS", f"{lufs}", -16 <= lufs <= -12), ("true peak dB", f"{tp}", tp <= -1), ("longest empty stage s", f"{best / fps:.2f}", best / fps <= 0.6), ("frame 0 has content", f"{first:.1f}", first > 12)]
    for k, v, ok in rows: print(f"{'ok  ' if ok else 'FAIL'} {k:34} {v}")
    print(f"duration {T:.1f}s")
    bad = [f"{ev[i] / fps:.1f}-{ev[i + 1] / fps:.1f}s" for i in range(len(ev) - 1) if gaps[i] > 2.0]
    if bad: print("quiet stretches (no visual change > 2 s):", ", ".join(bad))
    runs = []; cur = s0 = 0
    for i, x in enumerate(d):
        if x < 0.35:
            if cur == 0: s0 = i
            cur += 1
        else:
            if cur / fps > 0.7: runs.append(f"{s0 / fps:.1f}-{i / fps:.1f}s")
            cur = 0
    if runs: print("frozen frames (> 0.7 s):", ", ".join(runs))
    # contact sheets: 1 fps, 8 columns x 4 rows
    for si in range(0, len(thumbs), 32):
        ch = thumbs[si:si + 32]; ch += [np.zeros_like(thumbs[0])] * (32 - len(ch))
        for i, t in enumerate(ch[:len(thumbs[si:si + 32])]): cv2.putText(t, f"{si + i}s", (4, 18), cv2.FONT_HERSHEY_SIMPLEX, 0.55, (0, 200, 255), 2)
        cv2.imwrite(str(proj / f"qa_sheet_{si // 32}.jpg"), np.vstack([np.hstack(ch[r * 8:(r + 1) * 8]) for r in range(4)]), [cv2.IMWRITE_JPEG_QUALITY, 80])
    json.dump({r[0]: {"value": r[1], "pass": bool(r[2])} for r in rows}, open(proj / "qa.json", "w"), indent=1)
    sys.exit(0 if all(r[2] for r in rows) else 1)


main(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None)

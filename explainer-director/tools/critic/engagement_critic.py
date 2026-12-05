#!/usr/bin/env python3
"""Engagement critic (V7): would a viewer keep watching? Judged from the rendered video: does the opening move and say something, does the picture keep changing from
scene to scene (layout variety by image hash), are there still stretches, are the important words backed by a visual event, does the ending land (a hold, a closing
scene). Findings carry timestamp, scene, evidence, severity, root cause and module (review/engagement_findings.json)."""
import json, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import lib as _lib
import numpy as np, cv2
from render_critic import load_frames, STEP

def dhash(g): s = cv2.resize(g, (9, 8), interpolation=cv2.INTER_AREA); return (s[:, 1:] > s[:, :-1]).flatten()

def run(proj, video=None):
    d = load(proj); P = d["p"]; M = d["model"]; T = M["duration"]; V = M.get("v5", {}); video = video or str(P / "final.mp4"); fr, fps = load_frames(video); G = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32) for f in fr]; n = len(G); F = []; dims = []
    sc_of = lambda t: next((s["id"] for s in M["scenes"] if s["t0"] <= t < s["t1"]), M["scenes"][-1]["id"])
    def add(t, problem, ev, sev, cause, fix, mod): F.append({"t": round(float(t), 2), "scene": sc_of(t), "problem": problem, "evidence": ev, "severity": sev, "root_cause": cause, "fix": fix, "module": mod})
    D = np.array([0.0] + [float(np.abs(G[i] - G[i - 1]).mean()) for i in range(1, n)])
    # 1. opening: it moves, it speaks, something happens in the first 3 s
    mv = float(D[1:int(2 * fps)].mean()); first_word = min([c["t0"] for s in M["scenes"][:1] for c in [{"t0": s["t0"]}]] + [0]); ev3 = sum(1 for b in M["blocks"] for e in [{"t": b["t0"]}] + b["ev"] if e["t"] < 3.0)
    if mv < 0.5: add(0.5, "the opening is almost still", f"mean change {mv:.2f} in the first 2 s", "high", "first block enters without motion", "give the first scene an entrance and a camera move", "engine/direct.mjs planScenes / frame.mjs")
    dims.append(Dim("opening", atleast(mv, 1.0, 0.3) * 0.5 + atleast(ev3, 4, 1) * 0.5, 22, f"mean change {mv:.2f} over the first 2 s, {ev3} visual events in the first 3 s", "", "more events in the first scene"))
    # 2. visual progression: adjacent settled frames must differ; near-duplicates in a row are repetition
    H = []; ids = []
    for s in M["scenes"]: i = min(n - 1, int((s["t0"] + 0.85 * (s["t1"] - s["t0"])) * fps)); H.append(dhash(G[i])); ids.append(s["id"])
    dist = [int((H[k] != H[k + 1]).sum()) for k in range(len(H) - 1)]; run_ = best = 0
    for v in dist: run_ = run_ + 1 if v < 10 else 0; best = max(best, run_)
    for k, v in enumerate(dist):
        if v < 8: add(M["scenes"][k + 1]["t0"] + 0.5, "two scenes in a row look alike", f"hash distance {v}/64 between {ids[k]} and {ids[k + 1]}", "low", "same layout and device", "choose a different pattern or composition for one of them", "engine/concepts.mjs")
    dims.append(Dim("visual progression", atleast(float(np.mean(dist)), 20, 10) * 0.6 + atmost(best, 0, 2) * 0.4, 20, f"mean scene-to-scene difference {np.mean(dist):.1f}/64, longest run of look-alikes {best}", "", "vary composition and device between neighbours"))
    # 3. still stretches (excluding the opening fade): 1-second windows of change below a floor for 3 s in a row
    w = int(fps); sec = [float(D[i:i + w].mean()) for i in range(0, n - w, w)]; floor = 0.35; stills = []; c = 0
    for k, v in enumerate(sec):
        c = c + 1 if v < floor else 0
        if c == 3: stills.append(k - 2)
    for k in stills: add(k + 1.5, "static stretch", f"{floor:.2f} mean frame change or less for 3 s from {k} s", "medium", "nothing moves while the narration goes on", "enrich the scene (camera path, a state change on a word)", "tools/autofix.mjs animation.enrich")
    dims.append(Dim("quiet or static sections", atmost(len(stills), 0, 4), 18, f"{len(stills)} stretches of 3 s with almost no change" + (": " + ", ".join(f"{k}s" for k in stills[:5]) if stills else ""), "", "give the scene a visual progression"))
    # 4. important moments are emphasised: a key word has a visual event near it
    keys = V.get("keyTimes", []); evt = sorted([e["t"] for b in M["blocks"] for e in b["ev"]] + [b["t0"] for b in M["blocks"]]); hit = sum(1 for t in keys if any(abs(t - e) < 0.45 for e in evt)); frac = hit / len(keys) if keys else 1.0
    dims.append(Dim("key moments emphasised", atleast(frac * 100, 70, 35), 14, f"{hit}/{len(keys)} key words have a visual event within 0.45 s", "", "attach an event to the key word"))
    # 5. memorable concept moments: big typographic or number events per 10 s
    big = sum(1 for b in M["blocks"] if b["type"] in ("kinetic", "stat", "hero")) / max(1, T) * 10
    dims.append(Dim("memorable moments", band(big, 1.4, 6, 0.4, 10), 10, f"{big:.1f} headline / number scenes per 10 s", "", "state the idea of the scene in one large line"))
    # 6. the ending: the last scene holds and closes
    end = D[-int(0.5 * fps):].mean(); close = M["scenes"][-1]["id"] and (V.get("types") or [""])[-1]; final_hold = float(end) < 0.6
    if not final_hold: add(T - 0.5, "the film ends while things are still moving", f"mean change {end:.2f} in the last 0.5 s", "low", "no closing hold", "hold the last frame for 0.4 s", "tools/render.mjs tail")
    dims.append(Dim("ending feels complete", 100 if final_hold else 55, 16, f"last 0.5 s mean change {end:.2f}; last scene: {close or 'n/a'}", "", "hold the last frame; close with an ask or a summary line"))
    F.sort(key=lambda x: ({"high": 0, "medium": 1, "low": 2}[x["severity"]], x["t"])); json.dump(F, open(P / "review" / "engagement_findings.json", "w"), indent=1)
    return _lib.stage("engagement", dims)

if __name__ == "__main__":
    r = run(sys.argv[1]); print(json.dumps({"score": r["score"], "dims": [(x["name"], x["score"], x["value"]) for x in r["dims"]]}, indent=1))

#!/usr/bin/env python3
"""Render critic (V6): judges the RENDERED VIDEO (pixels over time), not the plan. Host films: is the character alive on screen, do expression changes show,
does the hand jitter. All films: is the first frame empty, is the composition hanging from the top, are there blank frames outside a planned transition.
Every finding has: scene, time, problem, evidence, severity, root cause, the module or storyboard field to change. Findings go to review/render_findings.json."""
import json, os, sys, statistics as st
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import lib as _lib
import numpy as np, cv2

STEP = 3  # analyse every 3rd frame (10 fps)

def load_frames(video):
    c = cv2.VideoCapture(video); fps = c.get(5) or 30; fr = []; i = 0
    while True:
        ok, f = c.read()
        if not ok: break
        if i % STEP == 0: fr.append(cv2.resize(f, (540, 960), interpolation=cv2.INTER_AREA))
        i += 1
    return fr, fps / STEP

def region(at, k=0.5):  # host bust in 540x960 pixels (the video is 1080x1920; Ravi space: head ~ +-176, shoulders +-430, y -330 .. +490 visible)
    s = at["scale"] * k; return int(max(0, at["x"] * k - 430 * s)), int(max(0, at["y"] * k - 330 * s)), int(min(540, at["x"] * k + 430 * s)), int(min(960, at["y"] * k + 480 * s))

def run(proj, video=None):
    d = load(proj); P = d["p"]; M = d["model"]; T = M["duration"]; host = M["style"] == "host"; video = video or str(P / "final.mp4")
    fr, fps = load_frames(video); G = [cv2.cvtColor(f, cv2.COLOR_BGR2GRAY).astype(np.float32) for f in fr]; n = len(G); F = []; dims = []
    def add(scene, t, problem, evidence, sev, cause, fix): F.append({"scene": scene, "t": round(t, 2), "problem": problem, "evidence": evidence, "severity": sev, "root_cause": cause, "fix": fix})
    # 1. opening frame: content in the stage, not just paper
    bgv = np.median(G[0]); stage0 = G[0][int(960 * 0.2):int(960 * 0.7)]; occ0 = float((np.abs(stage0 - bgv) > 14).mean())
    if occ0 < 0.04: add(M["scenes"][0]["id"], 0, "opening frame is nearly empty", f"{occ0:.1%} of the stage differs from the paper", "high", "first block enters after frame 0", "give the first block e0 (already on screen at frame 0) or an earlier 'at'")
    dims.append(Dim("opening frame", atleast(occ0, 0.08, 0.02), 10, f"{occ0:.1%} of the stage band has content at t=0", "", "put the promise on screen at frame 0"))
    # 2. vertical balance of each scene, measured from pixels at the settled moment
    top, bad = [], []
    for s in M["scenes"]:
        i = min(n - 1, int((s["t0"] + 0.85 * (s["t1"] - s["t0"])) * fps)); g = G[i]; stage = g[int(960 * 0.2):int(960 * (0.69 if host else 0.78))]; bg = np.median(stage[:, :20]); m = (np.abs(stage - bg) > (9 if bg < 70 else 18))
        m[:, :14] = False; m[:, -14:] = False; rows = m.mean(axis=1); ys = np.nonzero(rows > 0.02)[0]
        if len(ys) < 5: continue
        cen = (ys.min() + ys.max()) / 2 / stage.shape[0]; span = (ys.max() - ys.min()) / stage.shape[0]; top.append((s["id"], cen, span))
        if cen < 0.3 or cen > 0.72 or span < 0.25: bad.append(s["id"]); add(s["id"], s["t0"] + 0.85 * (s["t1"] - s["t0"]), "composition hangs from one edge or is thin", f"content centre {cen:.2f} of the stage height, span {span:.2f}", "medium", "blocks not centred / too small for the stage", "engine/concepts.mjs centre() or the pattern's slot heights")
    dims.append(Dim("vertical balance", atmost(len(bad), 1, 5), 12, f"{len(bad)} scenes unbalanced: {', '.join(bad) or 'none'}", "", "centre or enlarge the content of: " + ", ".join(bad)))
    # 3. blank frames outside planned transitions (a transition may cover the frame for ~0.35 s; nothing else may)
    flat = [float(g.std()) < 6 for g in G]; runs = []; a = None
    for i, f in enumerate(flat + [False]):
        if f and a is None: a = i
        if not f and a is not None: runs.append((a / fps, (i - a) / fps)); a = None
    planned = lambda t: any(abs(t - s["t0"]) < 0.6 and (s["in"] or s.get("color")) for s in M["scenes"]); badr = [(t, dur) for t, dur in runs if (dur > 0.35 or not planned(t)) and dur > 0.15]
    for t, dur in badr: add("-", t, "blank frames", f"{dur:.2f} s of a flat frame at {t:.1f} s", "high", "a block exits before the next enters", "motion.mjs exit/enter durations or compile pairs")
    dims.append(Dim("blank frames", atmost(len(badr), 0, 2), 8, f"{len(badr)} unplanned or over-long flat frames", "", "overlap exit and enter"))
    # 4. the character, from pixels
    if host:
        en, jit, vis = [], 0, []
        for s in M["scenes"]:
            at = s.get("hostAt"); 
            if not at or at["y"] - 330 * at["scale"] > 1750: continue
            x0, y0, x1, y1 = region(at); i0, i1 = int((s["t0"] + 0.5) * fps), int((s["t1"] - 0.3) * fps)
            e = [float(np.abs(G[i][y0:y1, x0:x1] - G[i - 1][y0:y1, x0:x1]).mean()) for i in range(max(1, i0), min(n, i1))]
            if e: en.append((s["id"], s["t0"], np.array(e)))
        allE = np.concatenate([e for _, _, e in en]) if en else np.array([0.0]); win = int(2.5 * fps); frozen = 0.0; where = None
        for sid, t0, e in en:
            if len(e) < win: continue
            cs = np.convolve(e, np.ones(win) / win, mode="valid"); k = int(np.argmin(cs))
            if cs[k] < 0.12: add(sid, t0 + 0.5 + k / fps, "the character is nearly still for 2.5 s of narration", f"mean motion {cs[k]:.3f} (the film's median is {np.median(allE):.3f})", "medium", "no gesture, expression change or glance planned in this stretch", "engine/direct.mjs (GAP, beat kinds) or add a beat")
            frozen = max(frozen, float(np.sum(cs < 0.12)) / fps)
        dims.append(Dim("character alive on screen", atleast(float(np.median(allE)) / 0.25, 1.0, 0.2) * 0.5 + atmost(frozen, 1.0, 5.0) * 0.5, 14, f"median motion in the bust {np.median(allE):.3f}, still stretches {frozen:.1f} s in total", "", "more gestures, glances or expression changes"))
        # expression visibility: does the face region change when the director changes the expression?
        v5 = M.get("v5"); seen = tot = 0
        if v5:
            for e in v5["expr"]:
                s = next((q for q in M["scenes"] if q["t0"] <= e["t"] < q["t1"]), None); at = s and s.get("hostAt")
                if not at or at["y"] - 330 * at["scale"] > 1700: continue
                cx, cy, r = int(at["x"] * 0.5), int((at["y"] - 40 * at["scale"]) * 0.5), int(150 * at["scale"] * 0.5); i0, i1 = int((e["t"] - 0.15) * fps), int((e["t"] + 0.55) * fps)
                if i0 < 0 or i1 >= n: continue
                tot += 1; face0 = G[i0][max(0, cy - r):cy + r, max(0, cx - r):cx + r]; face1 = G[i1][max(0, cy - r):cy + r, max(0, cx - r):cx + r]
                if float(np.abs(face1 - face0).mean()) > 1.0: seen += 1
        frac = seen / tot if tot else 1.0; dims.append(Dim("expression changes visible", atleast(frac, 0.6, 0.2), 10, f"{seen}/{tot} expression changes change the face pixels by > 1 grey level within 0.55 s", "", "expressions too close to each other (rig.mjs EXPR) or masked by speech; widen the difference"))
        # hand jitter: track the skin-coloured pixels below the chin (the hands) and count back-and-forth reversals of their centroid
        rev = vis_t = 0.0
        for s in M["scenes"]:
            at = s.get("hostAt")
            if not at or at["y"] - 330 * at["scale"] > 1750: continue
            x0, y0, x1, y1 = region(at); ym = max(y0, int((at["y"] + 235 * at["scale"]) * 0.5))
            if y1 - ym < 40: continue
            pts = []
            for i in range(max(0, int((s["t0"] + 0.4) * fps)), min(n, int((s["t1"] - 0.2) * fps))):
                hsv = cv2.cvtColor(fr[i][ym:y1, x0:x1], cv2.COLOR_BGR2HSV); m = cv2.inRange(hsv, (5, 70, 120), (22, 210, 255)); c = cv2.countNonZero(m)
                if c > 250: yy, xx = np.nonzero(m); pts.append((xx.mean(), yy.mean()))
            if len(pts) > 6:
                P_ = np.array(pts); P_ = np.stack([np.convolve(P_[:, 0], np.ones(3) / 3, mode='valid'), np.convolve(P_[:, 1], np.ones(3) / 3, mode='valid')], 1); v = np.diff(P_, axis=0); vis_t += len(pts) / fps
                for ax in (0, 1):
                    sg = np.sign(v[:, ax][np.abs(v[:, ax]) > 5.0]); rev += float(np.sum(sg[1:] != sg[:-1])) if len(sg) > 1 else 0
        rate = rev / max(1.0, vis_t) * 10; dims.append(Dim("hand jitter", atmost(rate, 12, 30) if vis_t > 2 else 100, 8, f"{rate:.1f} back-and-forth reversals of the hands per 10 s of hand-on-screen time ({vis_t:.0f} s)", "", "smooth the gesture blend (ravi.mjs weights and springs)"))
    # 5. a visual review that matches this storyboard
    sj = P / "review" / "visual.json"
    if sj.exists():
        import hashlib; v = json.load(open(sj)); h = hashlib.sha1(open(P / "storyboard.json", "rb").read()).hexdigest()
        ok = v.get("storyboard_sha1") == h; dims.append(Dim("visual review is current", 100 if ok else 0, 10, "review matches the storyboard" if ok else "visual.json was written for a different storyboard (or has no storyboard_sha1)", "", "look at the frames again and rewrite review/visual.json with storyboard_sha1", blocker=False))
    order = {"high": 0, "medium": 1, "low": 2}; F.sort(key=lambda x: (order[x["severity"]], x["t"])); json.dump(F, open(P / "review" / "render_findings.json", "w"), indent=1)
    return _lib.stage("render", dims)

if __name__ == "__main__":
    r = run(sys.argv[1]); print(json.dumps({"score": r["score"], "dims": [(x["name"], x["score"], x["value"]) for x in r["dims"]]}, indent=1))

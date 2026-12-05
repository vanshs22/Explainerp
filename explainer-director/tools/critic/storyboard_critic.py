#!/usr/bin/env python3
"""Storyboard critic: scores the DIRECTION (what is shown, when, how much, where) from review/model.json, before any frame is rendered."""
import re, sys, unicodedata, statistics as st, collections
sys.path.insert(0, __import__("os").path.dirname(__file__))
from lib import *

def lum(hex_):
    n = int(hex_.lstrip("#")[:6], 16); c = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; c = [x / 255 for x in c]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]; return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
def contrast(a, b): la, lb = lum(a), lum(b); return (max(la, lb) + 0.05) / (min(la, lb) + 0.05)
def mix(hex_, k): n = int(hex_.lstrip("#")[:6], 16); return "#%02x%02x%02x" % tuple(int(((n >> s) & 255) * (1 - k) + 255 * k) for s in (16, 8, 0))
STOP = set("the a an and or of to in on for with it its is are was be this that these those you your we our they them he she his her as at by from but not no so if then than into out up".split())
def fold(t): return "".join(ch for ch in unicodedata.normalize("NFKD", t) if not unicodedata.combining(ch))
def content(t): t = fold(t); return {w for w in re.findall(r"[a-z]{3,}", t.lower()) if w not in STOP}

def run(proj):
    d = load(proj); M = d["model"]; sc = M["scenes"]; B = M["blocks"]; T = M["duration"]; dims = []; sb = d["sb"]
    # 1 coverage: every sentence has a picture; every number and name spoken is on a card
    cov = []; miss_n = []; miss_c = []
    for s in sc:
        bl = [b for b in B if b["t0"] <= s["t0"] + 0.01 and b["t1"] > s["t0"] + 0.1]; cov.append(bool(bl))
        visible = fold(" ".join(b["text"] for b in bl)).lower() + " " + " ".join(str(n) for b in bl for n in b["numbers"])
        for v, ph in spoken_numbers(s["say"]):
            if v <= 5: continue
            digits = {f"{int(v):,}".lower(), str(int(v)), (f"{v/1000:g}k"), f"{v:g}"}
            if not any(x in visible.replace(",", "") or x.replace(",", "") in visible.replace(",", "") for x in digits) and not any(abs(n - v) <= max(1, 0.06 * v) or abs(n * 1000 - v) < 0.06 * v for b in bl for n in b["numbers"]): miss_n.append(f"{s['id']}:{ph}")
        for w in re.findall(r"(?<![.!?] )(?<!^)\b[A-Z][a-zA-Z]{3,}\b", s["say"]):
            if w.lower() not in visible: miss_c.append(f"{s['id']}:{w}")
    cv = 100 * sum(cov) / len(cov) * 0.5 + atmost(len(miss_n), 0, 4) * 0.3 + atmost(len(miss_c), 1, 6) * 0.2
    dims.append(Dim("coverage", cv, 14, f"scenes without a picture {len(cov)-sum(cov)}; spoken numbers not on screen: {', '.join(miss_n) or 'none'}; names not on screen: {', '.join(miss_c[:5]) or 'none'}", "every sentence has a picture; every number and name spoken is also on a card", "put the number/name on a card in that scene (stat, chip, label) or cut it from the sentence: " + ", ".join(miss_n + miss_c[:4]) + "."))
    # 2 mute test (proxy): the screen text supports the sentence; the LLM visual review judges the rest
    sup = []
    for s in sc:
        bl = [b for b in B if b["t0"] <= s["t0"] + 0.5 and b["t1"] > s["t0"] + 0.3]; vis = content(" ".join(b["text"] for b in bl) + " " + s.get("label", "")); say = content(s["say"]); sup.append(len(say & vis) / max(1, len(say)))
    low = [sc[i]["id"] for i, v in enumerate(sup) if v < 0.12]; ms = st.mean(sup)
    dims.append(Dim("mute test (text proxy)", atleast(ms, 0.25, 0.08) * 0.6 + atmost(len(low), 3, 9) * 0.4, 8, f"avg {ms*100:.0f}% of spoken content words visible; weak scenes: {', '.join(low) or 'none'}", "with the sound off a viewer should still get the point", "add a label or chip carrying the key words in: " + ", ".join(low) + "."))
    # 3 overlay budget
    APP = {"pop", "slam", "ring", "line", "node", "check", "free", "rate", "left", "right"}; ap = []
    for b in B:
        if b["type"] != "stamp": ap.append((b["t0"], 2))
        for e in b["ev"]:
            if e["op"] in APP and abs(e["t"] - b["t0"]) > 0.2: ap.append((e["t"], 2 if e["op"] == "slam" else 0.75 if e["op"] in ("pop", "node", "line") else 1))
        if b["type"] == "stamp" and not b["ev"]: ap.append((b["t0"], 2))
    ap.sort(); per10 = sum(w for _, w in ap) / T * 10; burst = 0; i = 0; btimes = []
    while i < len(ap):
        w = 0; j = i
        while j < len(ap) and ap[j][0] - ap[i][0] < 1.2: w += ap[j][1]; j += 1
        if w >= 6: burst += 1; btimes.append(f"{ap[i][0]:.1f}s"); i += 3
        else: i += 1
    stamps = sum(1 for b in B if b["type"] == "stamp"); pun = len(M["punches"])
    dims.append(Dim("overlay budget", band(per10, 6, 12, 2, 20) * 0.4 + atmost(burst, 0, 4) * 0.3 + atmost(stamps, 3, 6) * 0.15 + atmost(pun, 3, 8) * 0.15, 14, f"{per10:.1f} weighted appearances/10 s, {burst} bursts ({', '.join(btimes) or 'none'}), {stamps} stamps, {pun} camera punches", "calm: 6-12 appearances per 10 s, no bursts, few stamps and thrusts", "remove or delay one overlay inside each burst; turn a stamp into a state change; delete `punch` entries."))
    # 4 variety
    types = [b["type"] for b in B]; cnt = collections.Counter(types); share = max(cnt.values()) / len(types); run_ = 1; mrun = 1
    for a, b in zip(types, types[1:]): run_ = run_ + 1 if a == b else 1; mrun = max(mrun, run_)
    dims.append(Dim("device variety", atleast(len(cnt), 6, 3) * 0.5 + atmost(share, 0.3, 0.55) * 0.3 + atmost(mrun, 2, 4) * 0.2, 8, f"{len(cnt)} device types, top share {share*100:.0f}%, longest repeat x{mrun}", "6+ different devices, none above 30%", "swap one repeated device for another (versus, chart, tiles, flow, code, clip)."))
    # 5 evidence
    ev_sc = sum(1 for s in sc if any(b["real"] and b["t0"] <= s["t0"] + 0.01 < b["t1"] for b in B)); frac = ev_sc / len(sc)
    if d["kind"] == "explainer":  # no real artefacts exist: judge the share of scenes that carry a picture, a diagram, a number or a flow
        PIC = {"bigicon", "flow", "tiles", "chart", "versus", "hub", "morph", "stat", "timeline", "progress", "steps", "table", "collage", "slider", "magnify", "phone", "code", "chat", "clip", "shot"}
        pic = sum(1 for s in sc if any(b["type"] in PIC and b["t0"] <= s["t0"] + 0.01 < b["t1"] for b in B)); frac = pic / len(sc)
        dims.append(Dim("visual content", atleast(frac, 0.7, 0.35), 10, f"{pic}/{len(sc)} scenes carry a picture, diagram or number", "most scenes show the idea, not only its words", "give the plainest text-only scenes an icon card, a flow or a chart."))
    else: dims.append(Dim("real evidence", atleast(frac, 0.45, 0.15), 10, f"{ev_sc}/{len(sc)} scenes show real pictures, clips or data", "screenshots, clips, avatars, real numbers beat drawings", "add a README screenshot, GIF clip or API chart to the plainest scenes."))
    # 6 layout and contrast
    def ensure(fg, bg, mn):  # same rule as engine/theme.mjs: large display text is drawn in the accent, darkened (or lightened on black) until it reaches mn:1
        tgt = (10, 10, 10) if lum(bg) > 0.4 else (255, 255, 255); c0 = [int(fg[i:i + 2], 16) for i in (1, 3, 5)]; k = 0.0
        while k < 1:
            c = [round(v + (t - v) * k) for v, t in zip(c0, tgt)]; h = "#%02x%02x%02x" % tuple(c)
            if contrast(h, bg) >= mn: return h
            k += 0.02
        return fg
    col = {"white": ("#FAF7F2", "#141413"), "cream": ("#E8E4D9", "#141413"), "black": ("#0B0B0F", "#F4F2EC")}[M["theme"]]; acc = M["accent"]; acc_eff = ensure(mix(acc, 0.28) if M["theme"] == "black" else acc, col[0], 3.6)
    c_ink = contrast(*col); c_acc = contrast(acc_eff, col[0]); ov = []
    for i, a in enumerate(B):
        for b in B[i + 1:]:
            if min(a["t1"], b["t1"]) - max(a["t0"], b["t0"]) < 0.3 or "callout" in (a["type"], b["type"]): continue  # a callout is an annotation drawn on top of its block
            ra, rb = a["rect"], b["rect"]; ix = max(0, min(ra["x"] + ra["w"], rb["x"] + rb["w"]) - max(ra["x"], rb["x"])); iy = max(0, min(ra["y"] + ra["h"], rb["y"] + rb["h"]) - max(ra["y"], rb["y"])); small = min(ra["w"] * ra["h"], rb["w"] * rb["h"])
            if small and ix * iy / small > 0.1: ov.append(f"{a['id']}/{b['id']}")
    out = [b["id"] for b in B if b["rect"]["x"] < 0 or b["rect"]["x"] + b["rect"]["w"] > 1080 or b["rect"]["y"] + b["rect"]["h"] > ((max((s.get("stageBottom") or 1315) for s in M["scenes"] if s["t0"] - 0.05 <= b["t0"] < s["t1"]) if M["scenes"] and M["scenes"][0].get("stageBottom") else 1315) if M["style"] == "host" else 1500)]
    dims.append(Dim("layout + contrast", atleast(c_acc, 3.0, 1.8) * 0.3 + atleast(c_ink, 7, 4) * 0.1 + atmost(len(ov), 0, 3) * 0.4 + atmost(len(out), 0, 3) * 0.2, 10, f"ink {c_ink:.1f}:1, accent-on-board {c_acc:.1f}:1, overlapping blocks {', '.join(ov) or 'none'}, outside the stage {', '.join(out) or 'none'}", "accent text >= 3:1 on the board, blocks never overlap, nothing under the host", "pick a darker accent (`palette`) or use it only for large text; move overlapping blocks to different slots."))
    # 7 scene length
    ln = [s["t1"] - s["t0"] for s in sc]; longs = [s["id"] for s, x in zip(sc, ln) if x > 6.2]; shorts = [s["id"] for s, x in zip(sc, ln) if x < 1.6]
    dims.append(Dim("scene length", band(st.mean(ln), 2.8, 4.6, 1.8, 7) * 0.5 + atmost(len(longs), 0, 3) * 0.3 + atmost(len(shorts), 1, 4) * 0.2, 8, f"mean {st.mean(ln):.1f} s; over 6 s: {', '.join(longs) or 'none'}; under 1.6 s: {', '.join(shorts) or 'none'}", "2-5 s per scene", "split long scenes at a comma; merge the very short ones: " + ", ".join(longs + shorts) + "."))
    # 8 transitions
    tr = [(s["id"], s["in"] or "swap", s["t0"], s["sec"]) for s in sc]; kinds = [k for _, k, _, _ in tr if k != "swap"]; rep = sum(1 for a, b in zip(kinds, kinds[1:]) if a == b); secchg = sum(1 for a, b in zip(sc, sc[1:]) if a["sec"] != b["sec"])
    close = sum(1 for (_, ka, ta, _), (_, kb, tb, _) in zip([t for t in tr if t[1] != "swap"], [t for t in tr if t[1] != "swap"][1:]) if tb - ta < 4)
    dims.append(Dim("transitions", atleast(len(set(kinds)), 3, 1) * 0.4 + atmost(rep, 0, 3) * 0.25 + atmost(close, 0, 3) * 0.15 + band(len(kinds), max(1, secchg - 1), secchg + 2, 0, secchg + 6) * 0.2, 7, f"{len(kinds)} transitions ({', '.join(sorted(set(kinds))) or 'none'}), {secchg} section changes, repeated back-to-back {rep}, closer than 4 s {close}", "one transition per section change, 3 different kinds, never the same twice in a row", "use dots, push, wipe and a tone flip across sections; remove transitions inside a section."))
    # 9 host plan
    if M["style"] == "host":
        h = M["host"]; v = (band(h["gestures_per_min"], 6, 24 if M.get("v5") else 13, 2, 32 if M.get("v5") else 20) * 0.2 + atleast(h["rest_frac"], 0.33 if M.get("v5") else 0.45, 0.2) * 0.2 + atmost(h["zigzag_per10s"], 1, 4) * 0.2 + atmost(h["vmax"], 2300, 3600) * 0.1 + atmost(abs(h["lip_lag"]), 1, 3) * 0.1 + atmost(h["mouth_open_in_silence"], 0.1 if M.get("v5") else 0.05, 0.25) * 0.1 + atleast(h["mouth_shapes"], 8, 3) * 0.1)
        dims.append(Dim("host", v, 10, f"{h['gestures_per_min']:.1f} gestures/min, rest {h['rest_frac']*100:.0f}%, zig-zag {h['zigzag_per10s']:.1f}/10 s, peak {h['vmax']:.0f} px/s, lip lag {h['lip_lag']} frames, {h['mouth_shapes']} mouth shapes", "few, purposeful gestures; hands at rest; no zig-zag; lips in sync", "remove gestures without a reason; give the hands longer to rise (PREP in host.mjs) or fewer manual cues."))
    # 10 anchoring + dead air
    ts = sorted([0] + [b["t0"] for b in B] + [e["t"] for b in B for e in b["ev"]] + [t for b in B if b["type"] == "clip" for t in [b["t0"] + k for k in range(1, int(b["t1"] - b["t0"]))]] + [T]); gap = max(b - a for a, b in zip(ts, ts[1:])); gat = [a for a, b in zip(ts, ts[1:]) if b - a == gap][0]; first = min([b["t0"] for b in B] + [9])
    dims.append(Dim("anchoring + dead air", atmost(gap, 3.2, 5) * 0.6 + atmost(first, 0.3, 1.2) * 0.4, 8, f"longest stretch with no card event {gap:.1f} s (from {gat:.1f}s); first visual at {first:.2f} s", "a card event every <= 3 s; the hook is on screen at frame 0", "give the card in the quiet stretch an event on a spoken word (zoom, cursor, check, count)."))
    dims.append(Dim("unknown devices", 0 if M["unknownBlocks"] else 100, 5, ", ".join(M["unknownBlocks"]) or "none", "", "use a device from the library", blocker=bool(M["unknownBlocks"])))
    return stage("storyboard", dims)

if __name__ == "__main__":
    import json; print(json.dumps(run(sys.argv[1]), indent=1))

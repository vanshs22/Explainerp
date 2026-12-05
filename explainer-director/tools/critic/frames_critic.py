#!/usr/bin/env python3
"""Frames critic: renders one still per scene (full size), reads every still with OCR, measures legibility, clipping, hierarchy, balance and
contrast, writes contact sheets for the human/LLM look, and merges review/visual.json (the visual rubric filled by whoever looked)."""
import json, os, re, subprocess, sys, pathlib, statistics as st
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import numpy as np, cv2
from PIL import Image, ImageDraw

def luminance(rgb):
    c = np.asarray(rgb, float) / 255; c = np.where(c <= 0.03928, c / 12.92, ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * c[..., 0] + 0.7152 * c[..., 1] + 0.0722 * c[..., 2]

def run(proj, render=True):
    d = load(proj); P = d["p"]; M = d["model"]; sb_depth = bool((d["sb"] or {}).get("depth")); sc = M["scenes"]; style = M["style"]; times = []
    for s in sc: times.append(round(s["t0"] + 0.88 * (s["t1"] - s["t0"]), 2))  # the settled state of the scene
    st_dir = P / "stills"
    if render:
        env = dict(os.environ); subprocess.run(["node", str(pathlib.Path(__file__).parent.parent / "render.mjs"), str(P), "--blur", "1", "--still", ",".join(map(str, times))], check=True, env=env, stdout=subprocess.DEVNULL)
    from rapidocr_onnxruntime import RapidOCR
    ocr = RapidOCR(); rows = []; shots = []
    host_zone = (380, 1330, 1080, 1920) if style == "host" else None; cap_y = (150, 400) if style == "host" else (1440, 1760)
    for s, t in zip(sc, times):
        f = st_dir / f"t{t:.2f}.png"; im = cv2.cvtColor(cv2.imread(str(f)), cv2.COLOR_BGR2RGB); H, W = im.shape[:2]; res, _ = ocr(im); res = res or []
        boxes = []
        for b, txt, conf in res:
            xs = [p[0] for p in b]; ys = [p[1] for p in b]; x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys); boxes.append({"t": txt, "c": float(conf), "x0": x0, "x1": x1, "y0": y0, "y1": y1, "h": y1 - y0})
        shots_ = [bk for bk in M['blocks'] if bk['type'] in ('shot', 'clip', 'code', 'slider', 'collage', 'magnify', 'phone') and bk['t0'] <= t < bk['t1']]
        TOL = 70 if (M.get('v5') and sb_depth) else 10; inshot = lambda b: any(bk['rect']['x'] - TOL <= (b['x0'] + b['x1']) / 2 <= bk['rect']['x'] + bk['rect']['w'] + TOL and bk['rect']['y'] - TOL <= (b['y0'] + b['y1']) / 2 <= bk['rect']['y'] + bk['rect']['h'] + TOL for bk in shots_)  # depth zoom moves a block a few dozen px from its slot  # text inside a real screenshot is the screenshot's, not ours
        body = [b for b in boxes if not inshot(b) and not (cap_y[0] <= b["y0"] <= cap_y[1]) and b["y0"] > 130 and len(b["t"]) >= 2 and re.search(r"[A-Za-z0-9]{2}", b["t"])]
        small = [b for b in body if b["h"] < 30]; clip = [b for b in boxes if b["x0"] < 10 or b["x1"] > W - 10 or (b["y0"] < 4) or b["y1"] > H - 4]
        hs = [b["h"] for b in body] or [0]; hier = (max(hs) / max(1, st.median(hs))) if hs else 0
        # content coverage in the stage band (edge density per 48 px cell) and its centre of mass
        sband = im[int(H * 0.2):int(H * (0.69 if style == "host" else 0.77))]; g = cv2.cvtColor(sband, cv2.COLOR_RGB2GRAY); e = np.maximum(cv2.Canny(g, 40, 120), (np.abs(g.astype(np.float32) - cv2.GaussianBlur(g, (0, 0), 30)) > 9).astype(np.uint8) * 255); cell = 48
        occ = np.array([[e[y:y + cell, x:x + cell].mean() > 6 for x in range(0, e.shape[1] - cell, cell)] for y in range(0, e.shape[0] - cell, cell)]); cov = float(occ.mean()); ys, xs = np.nonzero(occ)
        off = abs(xs.mean() / max(1, occ.shape[1] - 1) - 0.5) if len(xs) else 0.5
        # contrast per text box: luminance percentiles inside the box
        lo = []
        for b in body:
            r = im[int(b["y0"]):int(b["y1"]) + 1, int(b["x0"]):int(b["x1"]) + 1]
            if r.size == 0: continue
            L = luminance(r); lo.append((np.percentile(L, 92) + 0.05) / (np.percentile(L, 8) + 0.05))
        low_c = sum(1 for c in lo if c < 3.0)
        said = set(re.findall(r"[a-z]{4,}", s["say"].lower())); seen = set(re.findall(r"[a-z]{4,}", " ".join(b["t"].lower() for b in boxes))); capok = len(said & seen) >= 1
        # text boxes that sit on top of each other (a caption growing into a title, a sticker over a word); text inside a screenshot is not ours
        loose = [b for b in boxes if not inshot(b) and len(b["t"]) >= 2]; ov = []
        for i_ in range(len(loose)):
            for j_ in range(i_ + 1, len(loose)):
                p_, q_ = loose[i_], loose[j_]; ix = min(p_["x1"], q_["x1"]) - max(p_["x0"], q_["x0"]); iy = min(p_["y1"], q_["y1"]) - max(p_["y0"], q_["y0"])
                if ix > 0 and iy > 0 and iy > 0.8 * min(p_['y1'] - p_['y0'], q_['y1'] - q_['y0']) and ix < 0.4 * min(p_['x1'] - p_['x0'], q_['x1'] - q_['x0']): continue  # two words side by side on one line
                if ix > 0 and iy > 0 and ix * iy > 0.25 * min((p_["x1"] - p_["x0"]) * (p_["y1"] - p_["y0"]), (q_["x1"] - q_["x0"]) * (q_["y1"] - q_["y0"])): ov.append(f"{p_['t'][:14]} / {q_['t'][:14]}")
        hat = s.get("hostAt"); zone = host_zone
        if style == "host" and hat:  # V5: the host moves with the composition; his zone is his own bust, not a fixed corner
            k = hat["scale"]; zone = None if hat["y"] - 330 * k > 1900 else (hat["x"] - 430 * k, hat["y"] - 330 * k, hat["x"] + 430 * k, 1920)
        hz = [b for b in body if zone and b["x1"] > zone[0] and b["x0"] < zone[2] and b["y1"] > zone[1]]
        rows.append({"scene": s["id"], "t": t, "texts": len(boxes), "small": [b["t"][:24] for b in small], "clipped": [b["t"][:24] for b in clip], "hier": round(hier, 2), "cov": round(cov, 2), "off": round(off, 2), "conf": round(float(np.mean([b["c"] for b in boxes])) if boxes else 0, 2), "low_contrast": low_c, "caption_seen": capok, "host_overlap": [b["t"][:24] for b in hz], "overlap": ov})
        pil = Image.fromarray(im).resize((360, 640)); dr = ImageDraw.Draw(pil)
        for b in boxes: col = (255, 0, 0) if (b in small or b in clip) else (0, 170, 0); dr.rectangle([b["x0"] / 3, b["y0"] / 3, b["x1"] / 3, b["y1"] / 3], outline=col, width=1)
        dr.rectangle([0, 0, 64, 14], fill=(0, 0, 0)); dr.text((3, 2), s["id"], fill=(255, 255, 0)); shots.append(pil)
    for k in range(0, len(shots), 5):
        ch = shots[k:k + 5]; sheet = Image.new("RGB", (360 * len(ch), 640), "white")
        for i, im in enumerate(ch): sheet.paste(im, (i * 360, 0))
        (P / "review").mkdir(exist_ok=True); sheet.save(P / "review" / f"frames_sheet_{k // 5}.jpg", quality=82)
    n = len(rows); dims = []
    sm = sum(len(r["small"]) for r in rows); cl = sum(len(r["clipped"]) for r in rows); lc = sum(r["low_contrast"] for r in rows); tot = sum(r["texts"] for r in rows) or 1
    dims.append(Dim("legibility", atmost(sm, 0, 6) * 0.5 + atmost(lc, 1, 8) * 0.3 + atleast(float(np.mean([r["conf"] for r in rows])), 0.9, 0.7) * 0.2, 14, f"{sm} text boxes under 30 px, {lc} low-contrast boxes, OCR confidence {np.mean([r['conf'] for r in rows]):.2f}", "every text readable on a phone: >= 30 px, contrast >= 3:1", "enlarge the small text: " + "; ".join(f"{r['scene']}:{x}" for r in rows for x in r["small"][:2]) + "; fix contrast in: " + ", ".join(r["scene"] for r in rows if r["low_contrast"])))
    dims.append(Dim("clipping", atmost(cl, 0, 4), 10, f"{cl} text boxes touching the frame edge: " + ", ".join(f"{r['scene']}:{x}" for r in rows for x in r["clipped"][:1]), "no text near or over the edge", "shrink or wrap the text, or move the block inward in: " + ", ".join(r["scene"] for r in rows if r["clipped"]), blocker=cl > 6))
    hv = [r["hier"] for r in rows if r["hier"] and r["texts"] >= 5]; dims.append(Dim("hierarchy", atleast(float(np.median(hv)) if hv else 0, 1.5, 1.0), 10, f"largest/median text height {np.median(hv):.2f}", "one clearly dominant element per frame", "make the key number/word 1.6x larger than its labels in the flat scenes: " + ", ".join(r["scene"] for r in rows if r["hier"] < 1.2)))
    cv_ = [r["cov"] for r in rows]; offs = [r["off"] for r in rows]; empt = [r["scene"] for r in rows if r["cov"] < 0.1]; heavy = [r["scene"] for r in rows if r["cov"] > 0.75]
    dims.append(Dim("balance + space", atmost(len(empt), 1, 5) * 0.4 + atmost(len(heavy), 1, 5) * 0.2 + atmost(float(np.mean(offs)), 0.12, 0.3) * 0.4, 10, f"coverage {np.mean(cv_):.2f}, centre offset {np.mean(offs):.2f}; empty: {', '.join(empt) or 'none'}; crowded: {', '.join(heavy) or 'none'}", "content fills 15-70% of the stage and sits near the centre", "fill or enlarge the content in " + ", ".join(empt) + "; trim " + ", ".join(heavy) + "."))
    ho = sum(len(r["host_overlap"]) for r in rows); dims.append(Dim("host vs content", atmost(ho, 0, 3) if style == "host" else 100, 8, f"{ho} text boxes inside the host zone", "nothing but the host in the host zone", "move the block up or shrink it in: " + ", ".join(r["scene"] for r in rows if r["host_overlap"])))
    ovn = sum(len(r["overlap"]) for r in rows); dims.append(Dim("text overlap", atmost(ovn, 0, 3), 8, f"{ovn} pairs of text boxes overlap" + (": " + "; ".join(f"{r['scene']}: {r['overlap'][0]}" for r in rows if r["overlap"][:1])[:200] if ovn else ""), "no text over other text", "separate the colliding text in: " + ", ".join(r["scene"] for r in rows if r["overlap"]) + " (shorter caption chunk, smaller title, or move the sticker)"))
    capm = sum(1 for r in rows if not r["caption_seen"]); dims.append(Dim("captions visible", atmost(capm, 1, 5), 6, f"{capm} scenes where OCR finds none of the spoken words", "captions on screen in every scene", "check caption position/size in " + ", ".join(r["scene"] for r in rows if not r["caption_seen"])))
    vf = P / "review" / "visual.json"
    if vf.exists():
        V = json.load(open(vf)); sc_ = V.get("scenes", {}); vals = [np.mean([x.get(k, 0) for k in ("composition", "hierarchy", "polish")]) * 10 for x in sc_.values() if x]; v = float(np.mean(vals)) if vals else 0
        weak = [k for k, x in sc_.items() if x and np.mean([x.get(k2, 0) for k2 in ("composition", "hierarchy", "polish")]) < 7.5]
        mute = V.get("mute_test", {}).get("followable", None)
        dims.append(Dim("visual review (LLM eyes)", v * (1 if mute is not False else 0.8), 30, f"{len(sc_)} scenes judged, mean {v:.0f}; weak: {', '.join(weak) or 'none'}; mute test: {mute}", "composition, hierarchy, polish judged 0-10 per scene by looking at the frames", "fix what the notes say in: " + ", ".join(weak) + ". " + " ".join(f"[{k}] {x.get('notes','')}" for k, x in sc_.items() if k in weak)))
    else:
        dims.append(Dim("visual review (LLM eyes)", 0, 30, "missing: review/visual.json", "someone must LOOK at review/frames_sheet_*.jpg and score every scene", "open review/frames_sheet_*.jpg, judge each scene 0-10 for composition, hierarchy, polish and write review/visual.json (see docs/CRITICS.md).", blocker=True))
    json.dump(rows, open(P / "review" / "frames_detail.json", "w"), indent=1)
    return stage("frames", dims)

if __name__ == "__main__":
    print(json.dumps(run(sys.argv[1], render="--no-render" not in sys.argv), indent=1))

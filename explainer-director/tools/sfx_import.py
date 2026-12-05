#!/usr/bin/env python3
"""sfx_import.py: bring licensed sound effects into assets/sfx3 and record where each one came from (assets/sfx3/catalog.json).
  python tools/sfx_import.py kit <path to a clone of github.com/wyzowl/sfx-kit>     the curated picks below (CC0-1.0, 320 sounds in the repo)
  python tools/sfx_import.py openverse <kind> "<query>" [n]                          real recordings from Openverse, CC0 only (no credit needed, but it is stored anyway)
Every file becomes mono 48 kHz Ogg, at most 2 s, so tools/mix.py can load it like the older packs. A file is only taken if its measured shape fits its kind
(length, attack, brightness, tonality). Nothing here is listened to; the audio critic measures the mix and the clips are credited in LICENSES.md."""
import sys, os, json, subprocess, pathlib, tempfile, urllib.request, urllib.parse
import numpy as np, soundfile as sf
SR = 48000; ROOT = pathlib.Path(__file__).resolve().parent.parent; OUT = ROOT / "assets" / "sfx3"; CAT = OUT / "catalog.json"; FF = os.environ.get("FFMPEG", "ffmpeg")
KIT = {  # kind -> ids in wyzowl/sfx-kit (sounds/<category>/<id>.wav)
    "click": ["click-button-soft", "click-button-medium", "click-clip-soft"], "key": ["keyboard-letter-soft", "keyboard-letter-medium", "keyboard-letter-firm"],
    "pop": ["pop-medium-in", "pop-small-in", "pop-medium-out", "pop-large-in"], "tick": ["data-tick", "click-hover-medium", "click-latch-soft"],
    "thud": ["impact-medium-soft", "impact-heavy-soft", "impact-light-firm"], "ding": ["tone-ding-mid", "tone-ding-high", "notification-attention-soft"],
    "pen": ["writing-marker-tick", "writing-pen-tick", "writing-pencil-tick"], "whoosh": ["whoosh-medium-soft", "swipe-medium-soft", "swish-medium"],
}
SHAPE = {  # kind -> (min s, max s, max attack s, centroid Hz range, max flatness or None, min flatness or None)
    "click": (0.01, 0.35, 0.012, (1500, 9000), None, None), "key": (0.01, 0.4, 0.015, (1200, 9000), None, None), "tick": (0.005, 0.3, 0.012, (1500, 10000), None, None),
    "pop": (0.04, 0.6, 0.03, (400, 6000), None, None), "thud": (0.15, 1.6, 0.04, (60, 1800), None, None), "ding": (0.35, 2.0, 0.04, (500, 6000), 0.12, None),
    "pen": (0.08, 1.6, 0.2, (800, 9000), None, None), "whoosh": (0.35, 1.8, 2.0, (400, 8000), None, 0.03),
}

def catalog(): return json.load(open(CAT)) if CAT.exists() else {"about": "sound effects added by tools/sfx_import.py; every entry names its source and licence", "files": {}}
def save(c): OUT.mkdir(parents=True, exist_ok=True); json.dump(c, open(CAT, "w"), indent=1, sort_keys=True)

def to_ogg(src, dst):
    """decode, mono, 48 kHz, trim leading silence and anything past 2 s, short fade-out, write Ogg Vorbis; return the samples."""
    with tempfile.TemporaryDirectory() as td:
        w = pathlib.Path(td) / "a.wav"; subprocess.run([FF, "-y", "-loglevel", "error", "-i", str(src), "-ac", "1", "-ar", str(SR), str(w)], check=True); x, _ = sf.read(w)
    if x.ndim > 1: x = x.mean(1)
    if len(x) == 0 or np.abs(x).max() < 1e-4: raise ValueError("silent")
    on = int(np.argmax(np.abs(x) > 0.02 * np.abs(x).max())); x = x[max(0, on - int(0.004 * SR)):][: int(2.0 * SR)]
    fo = min(len(x) // 3, int(0.06 * SR)); x = x * np.concatenate([np.ones(len(x) - fo), np.linspace(1, 0, fo)]); x = x / np.abs(x).max() * 0.9
    sf.write(dst, x, SR, format="OGG", subtype="VORBIS"); return x

def shape_of(x):
    e = np.convolve(np.abs(x), np.ones(int(0.004 * SR)) / int(0.004 * SR), "same"); pk = e.max(); att = float(np.argmax(e > 0.5 * pk) / SR); n = 1 << int(np.ceil(np.log2(min(len(x), SR))))
    seg = x[:n]; S = np.abs(np.fft.rfft(np.pad(seg * np.hanning(len(seg)), (0, n - len(seg))))) + 1e-12; F = np.fft.rfftfreq(n, 1 / SR)
    cen = float((S * F).sum() / S.sum()); flat = float(np.exp(np.log(S[1:]).mean()) / S[1:].mean()); return dict(duration=round(len(x) / SR, 3), attack=round(att, 4), centroid=round(cen), flatness=round(flat, 3))

def fits(kind, sh):
    lo, hi, att, (c0, c1), fmax, fmin = SHAPE[kind]
    return lo <= sh["duration"] <= hi and sh["attack"] <= att and c0 <= sh["centroid"] <= c1 and (fmax is None or sh["flatness"] <= fmax) and (fmin is None or sh["flatness"] >= fmin)

def cmd_kit(repo):
    repo = pathlib.Path(repo); meta = {s["id"]: s for s in json.load(open(repo / "sounds.json"))["sounds"]}; c = catalog(); OUT.mkdir(parents=True, exist_ok=True)
    for kind, ids in KIT.items():
        for i in ids:
            m = meta[i]; x = to_ogg(repo / m["file"], OUT / f"kit-{i}.ogg")
            c["files"][f"kit-{i}"] = dict(kind=kind, source="github.com/wyzowl/sfx-kit", license="CC0-1.0", creator="Wyzowl", title=m["name"], url="https://github.com/wyzowl/sfx-kit/blob/main/" + m["file"], **shape_of(x))
    save(c); print(f"kit: {sum(1 for v in c['files'].values() if v['source'].endswith('sfx-kit'))} files in {OUT}")

def cmd_openverse(kind, query, n=2):
    q = urllib.parse.urlencode(dict(q=query, license="cc0", duration="short", page_size=20)); req = urllib.request.Request("https://api.openverse.org/v1/audio/?" + q, headers={"User-Agent": "explainer-director/7"})
    res = json.load(urllib.request.urlopen(req, timeout=40))["results"]; c = catalog(); got = []; seen = 0
    for r in res:
        if r["license"] != "cc0" or not r.get("url") or (r.get("duration") or 0) > 6000: continue
        seen += 1; fid = f"ov-{r['id'][:8]}"
        if fid in c["files"]: continue
        try:
            with tempfile.TemporaryDirectory() as td:
                raw = pathlib.Path(td) / "raw"; rq = urllib.request.Request(r["url"], headers={"User-Agent": "explainer-director/7"}); raw.write_bytes(urllib.request.urlopen(rq, timeout=60).read()); OUT.mkdir(parents=True, exist_ok=True); x = to_ogg(raw, OUT / f"{fid}.ogg")
        except Exception as e: print("  skip", r["title"][:40], str(e)[:60]); continue
        sh = shape_of(x)
        if not fits(kind, sh): (OUT / f"{fid}.ogg").unlink(); print(f"  reject {r['title'][:36]!r}: {sh}"); continue
        c["files"][fid] = dict(kind=kind, source="openverse/" + str(r.get("source")), license="CC0-1.0", creator=r.get("creator") or "unknown", title=r["title"], url=r.get("foreign_landing_url"), query=query, **sh); got.append(fid); print(f"  take   {r['title'][:36]!r}: {sh}")
        if len(got) >= n: break
    save(c); print(f"openverse {kind!r}: {len(got)} taken of {seen} checked")

if __name__ == "__main__":
    a = sys.argv[1:]
    if a[:1] == ["kit"]: cmd_kit(a[1])
    elif a[:1] == ["openverse"]: cmd_openverse(a[1], a[2], int(a[3]) if len(a) > 3 else 2)
    else: print(__doc__)

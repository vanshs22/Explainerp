#!/usr/bin/env python3
"""music_index.py : measures every track in assets/music/*.mp3 and writes assets/music/library.json (gitignored with the tracks).
Per track: duration, tempo (rough), level range, brightness, onset density, a per-4-second energy curve, and soft mood scores (0..1) derived from those numbers.
The audio director (tools/audio_plan.mjs) picks from this by the film's wanted mood, energy and brightness, so no track is chosen by name."""
import json, os, pathlib, subprocess, sys
import numpy as np, soundfile as sf
D = pathlib.Path(__file__).resolve().parent.parent / "assets" / "music"; SR = 22050

def feats(f):
    w = f.with_suffix(".idx.wav"); subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-y", "-loglevel", "error", "-i", str(f), "-ar", str(SR), "-ac", "1", str(w)], check=True)
    x, _ = sf.read(w); w.unlink(); dur = len(x) / SR; hop = int(0.05 * SR)
    e = np.array([np.sqrt((x[k:k + hop] ** 2).mean()) + 1e-9 for k in range(0, len(x) - hop, hop)]); db = 20 * np.log10(e); lra = float(np.percentile(db, 95) - np.percentile(db, 10))
    on = np.maximum(np.diff(e), 0); on -= on.mean(); ac = np.correlate(on, on, "full")[len(on) - 1:]; lag = int(np.argmax(ac[6:48])) + 6; bpm = float(60 / (lag * 0.05))
    while bpm < 70: bpm *= 2
    while bpm > 160: bpm /= 2
    n = SR * 30; seg = x[SR * 5: SR * 5 + n] if len(x) > SR * 36 else x[:n]; sp = np.abs(np.fft.rfft(seg)); fr = np.fft.rfftfreq(len(seg), 1 / SR); cen = float((sp * fr).sum() / sp.sum())
    thr = np.mean(on[on > 0]) * 1.5 if (on > 0).any() else 1; dens = float(np.sum(on > thr) / dur)
    curve = [round(float(np.mean(db[i:i + 80])), 1) for i in range(0, len(db) - 80, 80)]
    return dict(duration=round(dur, 1), bpm=round(bpm), lra=round(lra, 1), centroid=round(cen), onset_density=round(dens, 2), mean_db=round(float(db.mean()), 1), curve=curve[:40])

def sig(x, lo, hi): return float(np.clip((x - lo) / (hi - lo), 0, 1))
def moods(m):
    b, c, d, l = m["bpm"], m["centroid"], m["onset_density"], m["lra"]
    return {"energetic": round(0.5 * sig(b, 95, 125) + 0.5 * sig(d, 1.2, 3.2), 2), "playful": round(min(sig(b, 85, 105), 1 - sig(b, 125, 150)) * 0.6 + sig(c, 1500, 2600) * 0.4, 2),
            "calm": round(0.4 * (1 - sig(b, 80, 105)) + 0.35 * (1 - sig(d, 1.0, 2.4)) + 0.25 * (1 - sig(l, 6, 14)), 2), "cinematic": round(0.5 * sig(l, 8, 16) + 0.3 * (1 - sig(c, 1400, 2600)) + 0.2 * (1 - sig(b, 90, 130)), 2),
            "suspenseful": round(0.5 * (1 - sig(c, 1100, 2200)) + 0.3 * (1 - sig(d, 1.0, 2.6)) + 0.2 * sig(l, 4, 10), 2), "minimal": round(0.5 * (1 - sig(d, 0.8, 2.2)) + 0.5 * (1 - sig(abs(c - 1900), 0, 1200)), 2)}

if __name__ == "__main__":
    lib = {}
    for f in sorted(D.glob("mixkit-*.mp3")):
        try: m = feats(f); m["moods"] = moods(m); m["brightness"] = "bright" if m["centroid"] > 2100 else "dark" if m["centroid"] < 1500 else "mid"; lib[f.name] = m; print(f.name, m["duration"], "s", m["bpm"], "bpm", m["brightness"], max(m["moods"], key=m["moods"].get))
        except Exception as e: print("skip", f.name, e)
    json.dump(lib, open(D / "library.json", "w"), indent=1); print("wrote", D / "library.json", len(lib), "tracks")

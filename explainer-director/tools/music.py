#!/usr/bin/env python3
"""music.py fetch <mixkit_id> | scan <mixkit_id>...
fetch: downloads https://assets.mixkit.co/music/<id>/<id>.mp3 into assets/music/ (gitignored). Mixkit's Stock Music licence allows use in videos and social posts, no credit
       needed, but forbids redistributing the track itself, so it is never committed. Check the track's page before you publish: https://mixkit.co/free-stock-music/
scan:  prints length, tempo, loudness range and brightness of tracks, to pick a bed that sits still under a voice (steady level, not too bright)."""
import os, subprocess, sys, pathlib, re
import numpy as np, soundfile as sf
D = pathlib.Path(__file__).resolve().parent.parent / "assets" / "music"
def fetch(i):
    D.mkdir(parents=True, exist_ok=True); f = D / f"mixkit-{i}.mp3"
    if f.exists(): return f
    r = subprocess.run(["curl", "-sSL", "-m", "60", "-A", "Mozilla/5.0", "-o", str(f), "-w", "%{http_code}", f"https://assets.mixkit.co/music/{i}/{i}.mp3"], capture_output=True, text=True)
    if r.stdout.strip() != "200" or f.stat().st_size < 50000: f.unlink(missing_ok=True); sys.exit(f"could not fetch Mixkit #{i} ({r.stdout.strip()}): {r.stderr.strip()}")
    print("fetched", f.name, f.stat().st_size // 1024, "KB"); return f
def scan(i):
    f = fetch(i); w = f.with_suffix(".mono.wav"); ff = os.environ.get("FFMPEG", "ffmpeg")
    subprocess.run([ff, "-y", "-loglevel", "error", "-i", str(f), "-ar", "22050", "-ac", "1", str(w)], check=True); x, sr = sf.read(w); w.unlink()
    dur = len(x) / sr; hop = int(0.05 * sr); e = np.array([np.sqrt((x[k:k + hop] ** 2).mean()) + 1e-9 for k in range(0, len(x) - hop, hop)]); db = 20 * np.log10(e)
    lra = np.percentile(db, 95) - np.percentile(db, 10); on = np.maximum(np.diff(e), 0); on -= on.mean(); ac = np.correlate(on, on, "full")[len(on) - 1:]
    lag = np.argmax(ac[int(0.3 / 0.05) if False else 6:48]) + 6; bpm = 60 / (lag * 0.05)
    sp = np.abs(np.fft.rfft(x[: sr * 30])); fr = np.fft.rfftfreq(len(x[: sr * 30]), 1 / sr); cen = (sp * fr).sum() / sp.sum()
    print(f"#{i}: {dur:.0f}s, ~{bpm:.0f} bpm (rough), level range {lra:.1f} dB (lower = steadier), centroid {cen:.0f} Hz (lower = darker)")
if __name__ == "__main__":
    cmd, *a = sys.argv[1:]; [fetch(i) if cmd == "fetch" else scan(i) for i in a]

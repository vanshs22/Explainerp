#!/usr/bin/env python3
"""storyboard.json -> narration.wav + timing.json  (Kokoro-82M TTS, local, free; faster-whisper for word times)

  voice.py <project_dir>        reads <project>/storyboard.json: {"voice":{"name":"am_michael","speed":1.1}, "scenes":[{"id","say","gap"?}]}

One TTS call per scene, so every scene start/end is exact. Word times come from whisper run on that scene's clip and are aligned to
the script's own words (the script is the truth; whisper only supplies times). Also writes the per-frame mouth envelope for the host.
Models: set KOKORO_DIR (default ~/.cache/kokoro) containing kokoro.onnx + voices.bin  (see SKILL.md, one-time download).
"""
import difflib, json, os, re, sys, pathlib
import numpy as np, soundfile as sf

FPS = 30
KDIR = pathlib.Path(os.environ.get("KOKORO_DIR", pathlib.Path.home() / ".cache" / "kokoro"))
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())


def trim(x, sr, thr=0.006, keep=0.03):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx): return x
    return x[max(0, idx[0] - int(keep * sr)): idx[-1] + int(keep * sr)]


def align(script_tokens, wwords, dur):
    """script tokens (display strings) + whisper words [(w,t0,t1)] -> [{w,t0,t1}] using script's tokens."""
    a = [norm(t) for t in script_tokens]; b = [norm(w[0]) for w in wwords]
    m = difflib.SequenceMatcher(None, a, b, autojunk=False); t0 = [None] * len(a); t1 = [None] * len(a)
    for blk in m.get_matching_blocks():
        for k in range(blk.size): t0[blk.a + k], t1[blk.a + k] = wwords[blk.b + k][1], wwords[blk.b + k][2]
    i = 0
    while i < len(a):
        if t0[i] is None:
            j = i
            while j < len(a) and t0[j] is None: j += 1
            lo = t1[i - 1] if i > 0 else 0.0; hi = t0[j] if j < len(a) else dur; n = j - i
            for k in range(n): t0[i + k] = lo + (hi - lo) * k / n; t1[i + k] = lo + (hi - lo) * (k + 1) / n
            i = j
        else: i += 1
    return [{"w": script_tokens[k], "t0": float(t0[k]), "t1": float(t1[k])} for k in range(len(a))]


def main(proj):
    from kokoro_onnx import Kokoro
    from faster_whisper import WhisperModel
    proj = pathlib.Path(proj); sb = json.load(open(proj / "storyboard.json"))
    v = sb.get("voice", {}); name = v.get("name", "am_michael"); speed = v.get("speed", 1.1)
    k = Kokoro(str(KDIR / "kokoro.onnx"), str(KDIR / "voices.bin")); wh = WhisperModel("base.en", compute_type="int8")
    sr = 24000; out = []; scenes = []; t = 0.0
    for s in sb["scenes"]:
        text = s["say"].replace("-", " ")
        x, sr = k.create(text, voice=s.get("voice", name), speed=s.get("speed", speed), lang="en-us"); x = trim(x.astype(np.float32), sr)
        dur = len(x) / sr; segs, _ = wh.transcribe(x, language="en", word_timestamps=True, beam_size=1, vad_filter=False)
        ww = [(w.word.strip(), w.start, w.end) for sg in segs for w in sg.words]
        words = align(text.split(), ww, dur)
        gap = s.get("gap", 0.16 if not s.get("in") else 0.34)
        for w in words: w["t0"] += t; w["t1"] += t
        scenes.append({"id": s["id"], "t0": round(t, 3), "t1": round(t + dur + gap, 3), "speech_t1": round(t + dur, 3), "words": words})
        out += [x, np.zeros(int(gap * sr), np.float32)]; t += dur + gap
    y = np.concatenate(out); y = y / max(1e-6, np.abs(y).max()) * 0.89
    sf.write(proj / "narration.wav", y, sr)
    # mouth envelope per video frame: loudness -> open, spectral centroid -> wide (ee) vs round (oo)
    hop = sr // FPS; n = len(y) // hop; o = np.zeros(n); wd = np.zeros(n)
    for i in range(n):
        seg = y[i * hop:(i + 1) * hop]; o[i] = np.sqrt((seg ** 2).mean())
        sp = np.abs(np.fft.rfft(seg * np.hanning(len(seg)))); fr = np.fft.rfftfreq(len(seg), 1 / sr); wd[i] = (sp * fr).sum() / (sp.sum() + 1e-9)
    o = np.clip(o / (np.percentile(o, 95) + 1e-9), 0, 1); wd = np.clip((wd - 600) / 2400, 0, 1)
    json.dump({"fps": FPS, "duration": round(t, 3), "voice": name, "scenes": scenes, "env": {"open": [round(float(a), 3) for a in o], "wide": [round(float(a), 3) for a in wd]}}, open(proj / "timing.json", "w"))
    print(f"narration {t:.1f}s, {sum(len(s['words']) for s in scenes)} words, {sum(len(s['words']) for s in scenes)/t:.2f} words/s")


if __name__ == "__main__":
    main(sys.argv[1])

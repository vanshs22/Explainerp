#!/usr/bin/env python3
"""storyboard.json -> narration.wav + timing.json  (Kokoro-82M with duration output, local, free)

  voice.py <project_dir>

The v1.1 Kokoro model reports how long it holds every phoneme, so word times and mouth shapes come from the SAME computation that
made the audio: no speech recogniser, no drift. timing.json holds per scene: words [{w,t0,t1}], phonemes [{p,t0,t1}], and the
loudness envelope per video frame (mouth gain). Needs KOKORO_DIR with kokoro.onnx (the v1.1-release file) and voices.bin.
"""
import json, os, pathlib, re, sys
import numpy as np, soundfile as sf

FPS = 30
KDIR = pathlib.Path(os.environ.get("KOKORO_DIR", pathlib.Path.home() / ".cache" / "kokoro"))
BIAS = 0.03  # measured: the model reports a word about 30 ms after its acoustic onset (tools/sync_probe.py)
PUNCT = set(".,!?;:—…-\"'()")


def words_from_timings(tokens, tm, k=None):
    """Group phoneme timings into the script's words. ' ' and punctuation marks close a word; spelled-out letters (FreeBSD) are merged back."""
    groups, cur = [], []
    for t in tm:
        if t.phoneme == " " or t.phoneme in PUNCT:
            if cur: groups.append(cur); cur = []
        else: cur.append(t)
    if cur: groups.append(cur)
    if k is not None and len(groups) < len(tokens):  # cross-word reduction ("with the" -> one group): split by expected phoneme counts
        cnt = lambda g: sum(1 for t in g if t.phoneme not in "ˈˌː")
        exp = [max(1, sum(1 for c in k.tokenizer.phonemize(re.sub(r"[^\w']", "", w) or w, "en-us") if c not in "ˈˌː ")) for w in tokens]
        out, gi, ti = [], 0, 0
        while ti < len(tokens) and gi < len(groups):
            g = groups[gi]
            if ti + 1 < len(tokens) and len(groups) - gi < len(tokens) - ti and abs(cnt(g) - (exp[ti] + exp[ti + 1])) <= 2:
                real = [t for t in g if t.phoneme not in "ˈˌː"]; cut = max(1, min(len(real) - 1, round(len(real) * exp[ti] / (exp[ti] + exp[ti + 1])))); at = g.index(real[cut]); out += [g[:at], g[at:]]; ti += 2
            else: out.append(g); ti += 1
            gi += 1
        if len(out) == len(tokens): groups = out
    while len(groups) > len(tokens) > 0:  # merge the shortest group into its left neighbour
        i = min(range(len(groups)), key=lambda j: len(groups[j])); j = i - 1 if i > 0 else 1; lo, hi = sorted((i, j)); groups[lo:hi + 1] = [groups[lo] + groups[hi]]
    if len(groups) != len(tokens):  # numerals, abbreviations: spread the tokens over the whole span by letter count
        t0, t1 = tm[0].start, tm[-1].end; n = np.array([max(1, len(re.sub(r"\W", "", w))) for w in tokens], float); c = np.concatenate([[0], np.cumsum(n)]) / n.sum()
        print(f"  note: {len(groups)} spoken groups for {len(tokens)} words, spread by length: {' '.join(tokens)[:60]}")
        return [(t0 + (t1 - t0) * c[i], t0 + (t1 - t0) * c[i + 1]) for i in range(len(tokens))]
    return [(g[0].start, g[-1].end) for g in groups]


def main(proj):
    from kokoro_onnx import Kokoro
    proj = pathlib.Path(proj); sb = json.load(open(proj / "storyboard.json"))
    v = sb.get("voice", {}); name = v.get("name", "am_michael"); speed = v.get("speed", 1.2)
    k = Kokoro(str(KDIR / "kokoro.onnx"), str(KDIR / "voices.bin"))
    if not k.has_timings: sys.exit("kokoro.onnx has no duration output: download kokoro-v1.0.onnx from the model-files-v1.1 release (tools/setup.sh does)")
    out, scenes, t = [], [], 0.0; sr = 24000
    for s in sb["scenes"]:
        text = s["say"].replace("-", " "); spoken = text
        for kw, rep in (sb.get("pronounce") or {}).items(): spoken = re.sub(rf"\b{re.escape(kw)}\b", rep, spoken)  # respell for the voice only; captions keep the written form
        x, sr, tm = k.create_timed(spoken, voice=s.get("voice", name), speed=s.get("speed", speed), lang="en-us", sentence_pause=0.16, clause_pause=0.05)
        x = x.astype(np.float32); lead = max(0.0, tm[0].start - 0.02); end = min(len(x) / sr, tm[-1].end + 0.06)  # first sound at 0.02 s: the hook starts at once
        x = x[int(lead * sr): int(end * sr)]; dur = len(x) / sr; gap = s.get("gap", 0.14 if not s.get("in") else 0.3)
        toks = text.split(); spans = words_from_timings(toks, tm, k)
        words = [{"w": w, "t0": round(a - lead + t - BIAS, 4), "t1": round(b - lead + t - BIAS, 4)} for w, (a, b) in zip(toks, spans)]
        ph = [{"p": p.phoneme, "t0": round(p.start - lead + t - BIAS, 4), "t1": round(p.end - lead + t - BIAS, 4)} for p in tm if p.end > lead and p.start - lead < dur]
        scenes.append({"id": s["id"], "t0": round(t, 3), "t1": round(t + dur + gap, 3), "speech_t1": round(t + dur, 3), "words": words, "ph": ph})
        out += [x, np.zeros(int(gap * sr), np.float32)]; t += dur + gap
    y = np.concatenate(out); y = y / max(1e-6, np.abs(y).max()) * 0.89; sf.write(proj / "narration.wav", y, sr)
    hop = sr // FPS; n = len(y) // hop; o = np.array([np.sqrt((y[i * hop:(i + 1) * hop] ** 2).mean()) for i in range(n)])  # loudness per video frame: mouth gain only
    o = np.clip(o / (np.percentile(o, 95) + 1e-9), 0, 1)
    json.dump({"fps": FPS, "duration": round(t, 3), "voice": name, "scenes": scenes, "env": {"open": [round(float(a), 3) for a in o]}}, open(proj / "timing.json", "w"))
    nw = sum(len(s["words"]) for s in scenes); print(f"narration {t:.1f}s, {nw} words, {nw / t:.2f} words/s, {sum(len(s['ph']) for s in scenes)} phonemes")


if __name__ == "__main__":
    main(sys.argv[1])

#!/usr/bin/env python3
"""Voice + audio critic. Whisper (small.en) listens to the narration independently of the TTS model and checks it says the script.
Then loudness (BS.1770), pitch variety, pauses, pace, music-under-voice level and effect density of the finished mix."""
import json, os, re, subprocess, sys, statistics as st
from num2words import num2words
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import numpy as np, soundfile as sf

FF = os.environ.get("FFMPEG", "ffmpeg")
def norm(s):
    s = re.sub(r"(\d[\d,]*)", lambda m: " " + num2words(int(m.group(1).replace(",", ""))).replace("-", " ").replace(",", "").replace(" and ", " ") + " ", s.lower().replace("-", " "))
    return re.sub(r"[^a-z0-9 ]", "", s)

def run(proj):
    d = load(proj); P = d["p"]; tm = d["tm"]; sb = d["sb"]; dims = []; sc = tm["scenes"]
    y, sr = sf.read(P / "narration.wav"); y = y if y.ndim == 1 else y.mean(1)
    # --- whisper: does the voice say the script? (independent of the TTS model)
    from faster_whisper import WhisperModel
    import jiwer, scipy.signal as ss
    m = WhisperModel("small.en", compute_type="int8"); y16 = ss.resample_poly(y, 2, 3).astype(np.float32)
    segs, _ = m.transcribe(y16, language="en", word_timestamps=True, beam_size=5, condition_on_previous_text=False)
    ww = [(norm(w.word).strip(), w.start, w.end) for s in segs for w in s.words if norm(w.word).strip()]
    ref_words = [(norm(w["w"]).strip(), w["t0"], sc_["id"]) for sc_ in sc for w in sc_["words"] if norm(w["w"]).strip()]
    hyp = " ".join(w[0] for w in ww); ref = " ".join(w[0] for w in ref_words)
    wer = jiwer.wer(ref, hyp); out = jiwer.process_words(ref, hyp)
    bad = []
    for chunk in out.alignments[0]:
        if chunk.type == "substitute":
            for k in range(chunk.ref_end_idx - chunk.ref_start_idx):
                bad.append(f"{ref_words[chunk.ref_start_idx + k][2]}:'{ref_words[chunk.ref_start_idx + k][0]}'->'{ww[chunk.hyp_start_idx + k][0] if chunk.hyp_start_idx + k < len(ww) else '?'}'")
    dims.append(Dim("intelligibility (whisper)", atmost(wer * 100, 3, 12), 22, f"word error rate {wer*100:.1f}% ({out.substitutions} wrong, {out.deletions} missing, {out.insertions} extra); {', '.join(bad[:5]) or 'no mismatches'}", "an independent listener should hear exactly the script", "change the voice, the spelling or the sentence for: " + ", ".join(bad[:6]) + " (write the word the way it is said, or add a comma for a pause).", blocker=wer > 0.15))
    # --- timing agreement between whisper and the model's own word times (whisper runs early; compare after removing the median offset)
    import difflib
    sm = difflib.SequenceMatcher(None, [r[0] for r in ref_words], [w[0] for w in ww], autojunk=False); diffs = []
    for b in sm.get_matching_blocks():
        for k in range(b.size): diffs.append(ww[b.b + k][1] - ref_words[b.a + k][1])
    if diffs: med = st.median(diffs); dev = [abs(x - med) for x in diffs]; p90 = float(np.percentile(dev, 90)); mv = med
    else: p90, mv = 1, 0
    dims.append(Dim("word-time agreement", atmost(p90, 0.22, 0.5), 10, f"whisper vs model: spread p90 {p90*1000:.0f} ms (offset {mv*1000:+.0f} ms, whisper runs early)", "two independent clocks (whisper itself jitters ~100 ms) agree within 220 ms", "re-run tools/voice.py; if only some words disagree, check their spelling in the script."))
    # --- loudness of the finished audio (final.mp4 if it exists, else the mix)
    mixf = P / "mix_norm.wav" if (P / "mix_norm.wav").exists() else P / "mix.wav"
    if mixf.exists():
        import pyloudnorm as pl
        z, zs = sf.read(mixf); z2 = z; z = z if z.ndim == 1 else z.mean(1); meter = pl.Meter(zs); lufs = meter.integrated_loudness(z2);  # BS.1770 sums the channels' power; a mono mean of a wide mix reads about 3 LU low
        peak = 20 * np.log10(np.abs(z).max() + 1e-9)
        sil = np.zeros(len(z), bool); pad = int(0.12 * zs)
        for s in sc:
            for w in s["words"]: sil[max(0, int(w["t0"] * zs) - pad): int(w["t1"] * zs) + pad] = True
        rms = lambda a: float(np.sqrt((a ** 2).mean()) + 1e-9); sp = rms(z[sil]); free = ~sil; free[:int(zs * 0.8)] = False; free[-int(zs * 3):] = False  # the opening and the fade-out are arrangement, not gaps between words
        gp = rms(z[free]) if free.sum() > zs * 0.5 else sp * 0.1; ratio = 20 * np.log10(gp / sp)
        dims.append(Dim("loudness", band(lufs, -15.5, -13, -20, -9) * 0.6 + atmost(peak, -1.0, 0.0) * 0.4, 14, f"{lufs:.1f} LUFS integrated, sample peak {peak:.1f} dBFS", "-16..-13 LUFS, peak below -1 dB", "re-run tools/loud.py (build does) or lower the music/sfx gain in mix.py."))
        dims.append(Dim("music under voice", band(ratio, -22, -12, -36, -4), 8, f"gaps are {ratio:.1f} dB vs speech", "bed 12-22 dB below the voice (bed + sfx in gaps)", "lower `music()` gain in mix.py or the sfx gain."))
    # --- pitch variety: monotone voices lose people
    import librosa
    f0, vf, _ = librosa.pyin(y[: int(sr * 60)], fmin=65, fmax=400, sr=sr, frame_length=2048); f = f0[~np.isnan(f0)]
    semis = float(np.std(12 * np.log2(f / np.median(f)))) if len(f) > 50 else 0
    dims.append(Dim("pitch variety", band(semis, 2.2, 6, 1.0, 9), 10, f"pitch spread {semis:.1f} semitones", "2-6 semitones: alive, not shouting, not monotone", "try another voice (voice.name), vary punctuation (question marks, commas), shorten long flat sentences."))
    # --- pace and pauses
    rates = [len(s["words"]) / max(0.3, s["speech_t1"] - s["t0"]) for s in sc]; cv = st.pstdev(rates) / st.mean(rates); fast = [s["id"] for s, r in zip(sc, rates) if r > 4.4]; slow = [s["id"] for s, r in zip(sc, rates) if r < 2.1 and len(s["words"]) > 5]
    gaps = [s["t1"] - s["speech_t1"] for s in sc]; first = sc[0]["words"][0]["t0"]
    dims.append(Dim("pace + pauses", atmost(cv, 0.2, 0.45) * 0.4 + atmost(len(fast) + len(slow), 1, 5) * 0.3 + band(st.mean(gaps), 0.1, 0.4, 0.0, 0.9) * 0.15 + atmost(first, 0.1, 0.5) * 0.15, 10, f"rate CV {cv:.2f}, too fast {', '.join(fast) or 'none'}, too slow {', '.join(slow) or 'none'}, first sound at {first:.2f} s", "even pace, 0.1-0.4 s between scenes, sound at frame 0", "set `speed` on the fast/slow scenes (scene.speed) or rewrite them: " + ", ".join(fast + slow)))
    # --- sound design density
    sfx = json.load(open(P / "sfx.json")) if (P / "sfx.json").exists() else []; dens = len(sfx) / sc[-1]["speech_t1"] * 10
    dims.append(Dim("effects density", band(dens, 3, 11, 0.5, 20), 6, f"{dens:.1f} sound effects per 10 s", "a soft effect on each visual event, not on everything", "remove effects on repeated events (mix.py de-duplicates within 90 ms)."))
    return stage("voice", dims)

if __name__ == "__main__":
    print(json.dumps(run(sys.argv[1]), indent=1))

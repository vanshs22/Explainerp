#!/usr/bin/env python3
"""Audio critic (V7): measures the real mix and its stems (voice, music, sfx kept by mix.py): loudness and true peak, clipping, narration clarity (voice over everything
else, overall and in the 1-4 kHz band), music and effects balance, whether every planned effect really sounds at its time, the ending, and unintended silence.
Findings (timestamp, scene, evidence, severity, root cause, module) go to review/audio_findings.json."""
import json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from lib import *
import lib as _lib
import numpy as np, soundfile as sf

SR = 48000
def db(x): return 20 * np.log10(np.maximum(x, 1e-9))
def rms_win(x, w): k = np.ones(w) / w; return np.sqrt(np.convolve(x ** 2, k, "same"))

def run(proj):
    import pyloudnorm as pyln
    d = load(proj); P = d["p"]; M = d["model"]; F = []; dims = []
    def add(t, problem, ev, sev, cause, fix, mod):
        sc = next((s["id"] for s in M["scenes"] if s["t0"] <= t < s["t1"]), M["scenes"][-1]["id"]); F.append({"t": round(float(t), 2), "scene": sc, "problem": problem, "evidence": ev, "severity": sev, "root_cause": cause, "fix": fix, "module": mod})
    wav = P / "review" / "_final_audio.wav"; src = P / "final.mp4" if (P / "final.mp4").exists() else None
    if src: subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-y", "-loglevel", "error", "-i", str(src), "-vn", "-ar", str(SR), "-ac", "2", str(wav)], check=True); y, _ = sf.read(wav); wav.unlink()
    else: y, _ = sf.read(P / "mix_norm.wav")
    y = y if y.ndim == 2 else np.stack([y, y], 1); mono = y.mean(1); n = len(mono)
    # 1. loudness, true peak, clipping
    lufs = pyln.Meter(SR).integrated_loudness(y); up = __import__("scipy.signal", fromlist=["resample_poly"]).resample_poly(y, 4, 1, axis=0); tp = float(db(np.abs(up).max())); clip = int((np.abs(y) >= 0.999).sum())
    dims.append(Dim("loudness + true peak", band(lufs, -15.5, -12.5, -20, -9) * 0.6 + atmost(tp, -1.0, 0.5) * 0.4, 16, f"{lufs:.1f} LUFS integrated, true peak {tp:.1f} dBTP", "", "tools/loud.py (two-pass loudnorm, limiter) or the music / sfx gains"))
    dims.append(Dim("clipping", 100 if clip == 0 else max(0, 100 - clip * 2), 10, f"{clip} samples at full scale", "", "lower the mix gain before the limiter"))
    # 2. clarity and balance from the stems (pauses exclude the opening and the fade-out: those are arrangement, not ducking)
    stems = {k: P / f"stem_{k}.wav" for k in ("voice", "music", "sfx")}
    if all(p.exists() for p in stems.values()):
        S = {k: sf.read(p)[0].mean(1) for k, p in stems.items()}; m = min(len(v) for v in S.values()); S = {k: v[:m] for k, v in S.items()}; w = int(0.4 * SR); hop = w // 2
        vr, mr, sr_ = (db(rms_win(S[k], w)) for k in ("voice", "music", "sfx")); speech = vr > -45
        other = db(np.sqrt(rms_win(S["music"], w) ** 2 + rms_win(S["sfx"], w) ** 2)); gap = np.where(speech, vr - other, np.nan); med = float(np.nanmedian(gap)); p5 = float(np.nanpercentile(gap, 5))
        idx = np.where(speech & (gap < 8))[0]
        if len(idx):
            for g in np.split(idx, np.where(np.diff(idx) > w)[0] + 1)[:4]: add(g[0] / SR, "narration is masked by music or effects", f"voice only {float(np.nanmin(gap[g])):.1f} dB above everything else (needs >= 8 dB)", "high", "bed or effect too loud under speech", "raise the duck depth for this scene or lower its section gain", "tools/audio_plan.mjs / tools/mix.py")
        spec = lambda x: np.abs(np.fft.rfft(x[: (len(x) // SR) * SR].reshape(-1, SR), axis=1)); fr = np.fft.rfftfreq(SR, 1 / SR); band4 = (fr > 1000) & (fr < 4000)
        bv, bo = spec(S["voice"])[:, band4].sum(1), spec(S["music"] + S["sfx"])[:, band4].sum(1); mask = float(np.median(db(bv[bv > 0]) - db(bo[bv > 0] + 1e-9))) if (bv > 0).any() else 99
        dims.append(Dim("narration clarity", atleast(med, 14, 6) * 0.45 + atleast(p5, 9, 3) * 0.3 + atleast(mask, 12, 4) * 0.25, 22, f"voice is {med:.1f} dB above music+effects (worst 5%: {p5:.1f} dB); 1-4 kHz band {mask:.1f} dB", "", "deeper duck, EQ pocket, or a different bed"))
        pm = ~speech; pm[: int(0.8 * SR)] = False; pm[-int(3 * SR):] = False; gp = np.where(pm)[0]; bed_speech = float(np.nanmedian(np.where(speech, mr, np.nan))); bed_gap = float(np.nanmedian(mr[gp])) if len(gp) else bed_speech
        dims.append(Dim("music balance", (band(bed_gap - bed_speech, 3, 14, 0, 24) if len(gp) >= SR else 100) * 0.5 + band(float(np.nanmedian(vr[speech])) - bed_speech, 14, 26, 8, 36) * 0.5, 12, f"bed {bed_speech:.1f} dB under speech, {bed_gap:.1f} dB in pauses (ducking {bed_gap - bed_speech:.1f} dB{'' if len(gp) >= SR else ', not measurable: under 1 s of pause'}), voice {float(np.nanmedian(vr[speech])) - bed_speech:.1f} dB above the bed", "", "section gains in audio.json, ducking depth"))
        vpk, spk = float(db(np.abs(S["voice"]).max())), float(db(np.abs(S["sfx"]).max())); plan = json.load(open(P / "audio.json")) if (P / "audio.json").exists() else None; rate = (len(plan["sfx"]) / M["duration"] * 10) if plan else 0
        loud_sfx = np.where(speech & (sr_ > vr - 8))[0]
        for g in np.split(loud_sfx, np.where(np.diff(loud_sfx) > w)[0] + 1)[:3] if len(loud_sfx) else []: add(g[0] / SR, "an effect is nearly as loud as the voice", f"effect {float(np.max(sr_[g] - vr[g])):.1f} dB vs voice", "medium", "effect gain too high for its importance", "lower the gain of that event", "tools/audio_plan.mjs")
        dims.append(Dim("effects balance", atmost(spk - vpk, -6, 0) * 0.5 + atmost(rate, 7, 12) * 0.5, 10, f"effects peak {spk - vpk:.1f} dB vs voice peak, {rate:.1f} effects per 10 s", "", "fewer or softer effects"))
        # 3. does every planned effect sound at its time
        if plan:
            e = np.abs(S["sfx"]); env = np.convolve(e, np.ones(int(0.01 * SR)) / int(0.01 * SR), "same"); hit = tot = 0; lag = []
            for ev in plan["sfx"]:
                if ev["kind"].startswith("whoosh"): continue
                a, b = max(0, int((ev["t"] - 0.05) * SR)), int((ev["t"] + 0.15) * SR)
                if b >= m: continue
                tot += 1; seg = env[a:b]; base = np.median(env[max(0, a - int(0.3 * SR)):a]) + 1e-6
                if seg.max() > 4 * base and seg.max() > 0.0015: hit += 1; lag.append(a / SR + float(np.argmax(seg > 0.5 * seg.max())) / SR - ev["t"])
            ml = float(np.median(lag)) * 1000 if lag else 0
            dims.append(Dim("effects in sync", atleast(hit / max(1, tot) * 100, 90, 60) * 0.7 + atmost(abs(ml), 45, 120) * 0.3, 10, f"{hit}/{tot} planned effects sound within -50..+150 ms of their cue (median {ml:.0f} ms)", "", "mix.py placement (align by attack)"))
    # 4. ending and gaps
    seg = db(rms_win(mono, int(0.25 * SR))); end_drop = float(seg[-int(0.4 * SR)] - np.max(seg[-int(4 * SR):-int(2 * SR)])); jump = float(np.abs(np.diff(mono[-SR:])).max()); tail = np.where(seg > -50)[0]; tail_sil = (n - tail[-1]) / SR if len(tail) else 9
    if end_drop > -8: add(n / SR - 0.5, "the ending does not fade", f"level at the end is {end_drop:.1f} dB vs 2-4 s before (needs <= -8 dB)", "medium", "fade-out too short or music loops past the end", "increase music.fadeOut", "tools/audio_plan.mjs")
    dims.append(Dim("ending", atmost(end_drop, -8, -2) * 0.6 + atmost(jump, 0.2, 0.5) * 0.2 + atmost(tail_sil, 1.5, 3.0) * 0.2, 8, f"final level {end_drop:.1f} dB vs before, largest jump {jump:.2f}, silent tail {tail_sil:.1f} s", "", "music fade-out and tail"))
    quiet = np.where(seg[: -int(0.5 * SR)] < -60)[0]; runs = [g for g in np.split(quiet, np.where(np.diff(quiet) > 1)[0] + 1) if len(g) > int(0.5 * SR / (SR * 0.0 + 1)) // 1] if False else []
    gaps = 0; cur = 0
    for i, v in enumerate(seg[: -int(0.5 * SR)]):
        cur = cur + 1 if v < -60 else 0
        if cur == int(0.5 * SR): gaps += 1; add((i - cur) / SR, "unintended silence", "half a second below -60 dBFS inside the film", "medium", "music bed missing or track ended", "check the music track length / loop", "tools/mix.py load_music")
    dims.append(Dim("no unintended gaps", atmost(gaps, 0, 2), 8, f"{gaps} half-second silences inside the film", "", "music bed"))
    F.sort(key=lambda x: ({"high": 0, "medium": 1, "low": 2}[x["severity"]], x["t"])); (P / "review").mkdir(exist_ok=True); json.dump(F, open(P / "review" / "audio_findings.json", "w"), indent=1)
    return _lib.stage("audio", dims)

if __name__ == "__main__":
    r = run(sys.argv[1]); print(json.dumps({"score": r["score"], "dims": [(x["name"], x["score"], x["value"]) for x in r["dims"]]}, indent=1))

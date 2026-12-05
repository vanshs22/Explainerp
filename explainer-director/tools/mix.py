#!/usr/bin/env python3
"""mix.py <project> : narration.wav + sfx.json (written by render.mjs) -> mix.wav
Voice on top. One synthesized sound per visual event (pop/tick/whoosh/thud/ding/pen/key), each placed on the event's word.
Voice: ffmpeg mastering chain (high-pass, low-mid dip, presence, air, de-ess, compressor, limiter) + a small stereo room.
Effects: CC0 recordings (Kenney, Freesound via the Barty-Bart kit), placed by their attack or peak, never by the start of the file; a synthesized fallback per kind.
Music: a Mixkit track fetched by tools/music.py when storyboard "music" is set (EQ pocket + sidechain duck under the voice), else a generated pad.
"""
import json, os, subprocess, sys, pathlib
import numpy as np, soundfile as sf
from scipy.signal import butter, lfilter

SR = 48000
rs = np.random.RandomState(4)
SFXDIR = pathlib.Path(__file__).resolve().parent.parent / "assets" / "sfx"   # Kenney "Interface Sounds", CC0
SFX2 = SFXDIR.parent / "sfx2"   # Freesound/Kenney CC0 files from the Barty-Bart motion-graphics kit (see LICENSES.md)
WHOOSH = ["fs-786514-swoosh-v2", "fs-816262-broomstick-whoosh-3-quiet-okm1", "fs-683096-woosh", "fs-702773-swipe-wav"]
MAP = {"click": ["click_001", "click_002", "click_003", "click_004", "click_005"], "pop": ["open_001", "open_002", "open_003", "select_001", "select_002"], "tick": ["tick_001", "tick_002", "tick_003"], "key": ["click_001", "click_002", "click_003", "click_004"],
       "thud": ["kenney-impact-impactsoft-heavy-000"], "ding": ["fs-571513-soft-notifications-bell-ding-d"], "whoosh": WHOOSH, "pen": ["scratch_001", "scratch_002", "scratch_003"]}
SFX3 = SFXDIR.parent / "sfx3"   # CC0 clips from wyzowl/sfx-kit and Openverse, listed with source and licence in sfx3/catalog.json (tools/sfx_import.py)
if (SFX3 / "catalog.json").exists():   # appended after the older variants, so whoosh:0..3 (one sound per transition type) keep their recordings
    for _id, _m in sorted(json.load(open(SFX3 / "catalog.json"))["files"].items()): MAP.setdefault(_m["kind"], []).append(_id)
_cache = {}
def _load(name):
    for d, ext in ((SFXDIR, "wav"), (SFX2, "ogg"), (SFX3, "ogg")):
        f = d / f"{name}.{ext}"
        if f.exists():
            x, sr = sf.read(f); x = x if x.ndim == 1 else x.mean(1); x = np.interp(np.arange(int(len(x) * SR / sr)) / SR, np.arange(len(x)) / sr, x)[: int(2.0 * SR)]
            x = x * np.minimum(1, np.arange(len(x))[::-1] / (0.08 * SR)); return x / (np.abs(x).max() + 1e-9) * 0.8
    return None
def sample(kind, n):
    """A real recorded sound, rotated through variants (and nudged in pitch and level) so repeats do not sound mechanical. None -> use the synth.
    Returns (audio, align): align = seconds from the file start to the moment that must land on the cue (attack, or the peak of a whoosh)."""
    base, _, idx = kind.partition(':'); fs = MAP.get(base)   # 'whoosh:2' = that recording only: each transition type keeps its own sound
    if not fs: return None
    name = fs[int(idx) % len(fs)] if idx else fs[n % len(fs)]; kind = base
    if name not in _cache:
        x = _load(name)
        if x is None: return None
        _cache[name] = x
    x = _cache[name]; r = np.random.RandomState(n * 7 + len(kind)); f = 1 + (r.rand() - 0.5) * 0.08                      # +-4 % pitch, +-1.2 dB
    x = np.interp(np.arange(int(len(x) / f)) * f, np.arange(len(x)), x) * 10 ** ((r.rand() - 0.5) * 2.4 / 20)
    e = np.convolve(np.abs(x), np.ones(int(0.012 * SR)) / int(0.012 * SR), "same")
    al = float(np.argmax(e) / SR) if kind == "whoosh" else float(np.argmax(e > 0.18 * e.max()) / SR)
    return x, al
env = lambda n, a, d: np.minimum(1, np.arange(n) / max(1, a * SR)) * np.exp(-np.arange(n) / (d * SR))
def lp(x, f): b, a = butter(2, f / (SR / 2)); return lfilter(b, a, x)
def bp(x, lo, hi): b, a = butter(2, [lo / (SR / 2), hi / (SR / 2)], btype="band"); return lfilter(b, a, x)

def snd(kind):
    if kind == "pop":
        n = int(0.14 * SR); t = np.arange(n) / SR; f = 520 * np.exp(-t * 18) + 300; return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.04) * 0.9
    if kind == "tick":
        n = int(0.05 * SR); return bp(rs.randn(n), 2500, 7000) * env(n, 0.0005, 0.008) * 0.8
    if kind == "key":
        n = int(0.06 * SR); return (bp(rs.randn(n), 1200, 5000) * 0.7 + np.sin(2 * np.pi * 180 * np.arange(n) / SR) * 0.3) * env(n, 0.0005, 0.012)
    if kind == "whoosh":
        n = int(0.55 * SR); x = bp(rs.randn(n), 400, 5000) * np.sin(np.linspace(0, np.pi, n)) ** 2; return x * 0.7
    if kind == "thud":
        n = int(0.4 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * (55 + 90 * np.exp(-t * 30)) * t) * env(n, 0.002, 0.11) + lp(rs.randn(n), 600) * env(n, 0.001, 0.03) * 0.5) * 1.1
    if kind == "ding":
        n = int(0.5 * SR); t = np.arange(n) / SR; return (np.sin(2 * np.pi * 988 * t) + 0.5 * np.sin(2 * np.pi * 1480 * t)) * env(n, 0.002, 0.12) * 0.55
    if kind == "pen":
        n = int(0.4 * SR); return bp(rs.randn(n), 1800, 6500) * np.sin(np.linspace(0, np.pi, n)) * (0.5 + 0.5 * np.sin(np.arange(n) / SR * 90)) * 0.4
    return np.zeros(10)

def music(dur, voice_env):
    # Am - F - C - G pad with a soft pluck, 96 bpm. Triangle-ish tones through a low-pass.
    n = int(dur * SR); t = np.arange(n) / SR; beat = 60 / 96; chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
    x = np.zeros(n)
    for bar in range(int(dur / (beat * 4)) + 1):
        c = chords[bar % 4]; s, e = int(bar * beat * 4 * SR), min(n, int((bar + 1) * beat * 4 * SR)); tt = t[s:e] - t[s]
        pad = sum(np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * tt) + 0.3 * np.sin(4 * np.pi * 440 * 2 ** ((m - 69) / 12) * tt) for m in c) / 3
        x[s:e] += pad * np.minimum(1, tt / 0.4) * np.minimum(1, (tt[-1] - tt) / 0.4) * 0.5
        for k in range(8):
            ps = int(k * beat * 0.5 * SR)
            if ps + 4000 < e - s: m = c[(k * 2) % 3] + 12; seg = np.arange(int(0.35 * SR)); pl = np.sin(2 * np.pi * 440 * 2 ** ((m - 69) / 12) * seg / SR) * env(len(seg), 0.003, 0.09); L = min(len(seg), e - s - ps); x[s + ps:s + ps + L] += pl[:L] * 0.25
    # a soft beat under the pad: kick on 1 and 3, hat on the off-beats, bass on the chord root
    for bar in range(int(dur / (beat * 4)) + 1):
        root = [45, 41, 36, 43][bar % 4]
        for k in range(8):
            ts = int((bar * beat * 4 + k * beat * 0.5) * SR)
            if ts + int(0.4 * SR) >= n: break
            if k in (0, 4): tt = np.arange(int(0.18 * SR)) / SR; x[ts:ts + len(tt)] += np.sin(2 * np.pi * (48 + 60 * np.exp(-tt * 40)) * tt) * np.exp(-tt * 18) * 0.9
            if k % 2 == 1: h = bp(rs.randn(int(0.03 * SR)), 6000, 12000) * np.exp(-np.arange(int(0.03 * SR)) / (0.008 * SR)) * 0.18; x[ts:ts + len(h)] += h
            if k in (0, 3, 6): tt = np.arange(int(0.35 * SR)) / SR; x[ts:ts + len(tt)] += np.sin(2 * np.pi * 440 * 2 ** ((root - 69) / 12) * tt) * np.exp(-tt * 5) * 0.45
    x = lp(x, 3200); x /= np.abs(x).max() + 1e-9
    duck = 1 - 0.55 * np.convolve(voice_env, np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")  # lower the bed while someone talks
    return x * duck * 10 ** (-27 / 20)

def master_voice(src, dst):
    """EQ and dynamics in ffmpeg; the room is added in main()."""
    af = ("highpass=f=75,equalizer=f=230:t=q:w=1.0:g=-2.2,equalizer=f=3300:t=q:w=1.1:g=2.4,treble=g=1.6:f=9000,"
          "deesser=i=0.45:m=0.5:f=0.5,acompressor=threshold=0.09:ratio=3:attack=6:release=130:makeup=2.2,alimiter=limit=0.92:latency=1")
    subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-y", "-loglevel", "error", "-i", str(src), "-af", af, "-ar", str(SR), "-ac", "1", str(dst)], check=True)

def room(v):
    """Two short decorrelated impulse responses (one per ear): a small treated room, 6 % wet. Stereo width without a pan trick."""
    from scipy.signal import fftconvolve
    r = np.random.RandomState(11); n = int(0.30 * SR); t = np.arange(n) / SR; chans = []
    for _ in range(2):
        ir = lp(r.randn(n), 5200) * np.exp(-t / 0.065); ir[: int(0.011 * SR)] = 0; ir /= np.abs(ir).sum() + 1e-9; chans.append(fftconvolve(v, ir)[: len(v)])
    w = np.stack(chans, 1); return np.stack([v, v], 1) * 0.94 + w * 0.06 * 5.5

def load_music(path, n, start=0.0, fin=0.8, fout=2.5):
    tmp = path.with_suffix(".48k.wav")
    if not tmp.exists() or tmp.stat().st_mtime < path.stat().st_mtime:
        subprocess.run([os.environ.get("FFMPEG", "ffmpeg"), "-y", "-loglevel", "error", "-i", str(path), "-ar", str(SR), "-ac", "2", str(tmp)], check=True)
    m, _ = sf.read(tmp); m = m[int(start * SR):]
    m0, xf = m, int(1.5 * SR)
    while len(m) < n and len(m0) > 4 * xf:   # loop with a crossfade
        m = np.concatenate([m[:-xf], m[-xf:] * np.linspace(1, 0, xf)[:, None] + m0[:xf] * np.linspace(0, 1, xf)[:, None], m0[xf:]])
    m = m[:n].copy(); m *= np.minimum(1, np.arange(n) / (fin * SR))[:, None] * np.minimum(1, (np.arange(n)[::-1]) / (fout * SR))[:, None]; return m

def pocket(m):
    """Carve the voice's range out of the bed: a wide dip at 1.2 kHz and a gentle shelf off the top."""
    from scipy.signal import lfilter as lf
    # peaking EQ (RBJ) -3.5 dB at 1.2 kHz, Q 0.8
    f0, Q, g = 1200.0, 0.8, -3.5; A = 10 ** (g / 40); w0 = 2 * np.pi * f0 / SR; al = np.sin(w0) / (2 * Q)
    bb = np.array([1 + al * A, -2 * np.cos(w0), 1 - al * A]); aa = np.array([1 + al / A, -2 * np.cos(w0), 1 - al / A]); y = lf(bb / aa[0], aa / aa[0], m, axis=0)
    b2, a2 = butter(2, 9500 / (SR / 2)); return lf(b2, a2, y, axis=0)

def duck(voice_on, depth_db=7.0):
    """Sidechain: follow the voice with a fast attack and a slow release."""
    from scipy.signal import lfilter as lf
    a_att, a_rel = np.exp(-1 / (0.04 * SR)), np.exp(-1 / (0.45 * SR)); x = voice_on.astype(float); env = np.zeros_like(x)
    # one-pole smoothing with different time constants: run the release filter, then take the max with an attack-smoothed copy
    rel = lf([1 - a_rel], [1, -a_rel], x); att = lf([1 - a_att], [1, -a_att], x); env = np.maximum(att * 0.9, rel)
    return 10 ** (-depth_db * np.clip(env, 0, 1) / 20)

def main(proj):
    import pyloudnorm as pyln
    proj = pathlib.Path(proj); sb = json.load(open(proj / "storyboard.json")); v, sr = sf.read(proj / "narration.wav"); v = v if v.ndim == 1 else v.mean(1)
    if sr != SR: v = np.interp(np.arange(int(len(v) * SR / sr)) / SR, np.arange(len(v)) / sr, v)
    tmpv = proj / "voice_raw48.wav"; sf.write(tmpv, v, SR); master_voice(tmpv, proj / "voice_m.wav"); v, _ = sf.read(proj / "voice_m.wav"); tmpv.unlink()
    tail = 1.2; n = len(v) + int(tail * SR); out = np.zeros((n, 2)); sfxb = np.zeros((n, 2)); musb = np.zeros((n, 2)); vs = room(v); out[:len(v)] += vs * 0.9
    plan = json.load(open(proj / 'audio.json')) if (proj / 'audio.json').exists() else None  # V7: the audio director's plan (music choice, gain automation, effects)
    ve = np.zeros(n); ve[:len(v)] = (np.convolve(np.abs(v), np.ones(int(0.05 * SR)) / int(0.05 * SR), "same") > 0.02).astype(float)
    last = {}; cnt = {}
    for k, e in enumerate(plan['sfx'] if plan else json.load(open(proj / "sfx.json"))):
        if e["t"] - last.get(e["kind"], -9) < 0.09: continue  # no machine-gun duplicates
        kb = e["kind"].split(':')[0]; last[e["kind"]] = e["t"]; cnt[e["kind"]] = cnt.get(e["kind"], -1) + 1; sm = sample(e["kind"], cnt[e["kind"]])
        s, al = sm if sm is not None else (snd(kb), 0.0)
        due = e["t"] + (0.30 if kb == "whoosh" else -0.012)          # the cue is the whoosh's start; its peak lands on the scene boundary
        i = int(max(0, due - al) * SR); L = min(len(s), n - i)
        pan = 0.22 * np.sin(k * 2.399); g = e.get("gain", 0.5) * 10 ** (-13 / 20)
        if L > 0: sfxb[i:i + L, 0] += s[:L] * g * (1 - pan); sfxb[i:i + L, 1] += s[:L] * g * (1 + pan)
    mus = sb.get("music"); mpath = None
    if plan and plan['music'].get('track'): mus = {'start': plan['music'].get('start', 0.0), 'gain': 10 ** (plan['music'].get('baseGainDb', 0) / 20), 'file': plan['music']['track']}
    if mus and mus.get('file'): mpath = pathlib.Path(__file__).resolve().parent.parent / 'assets' / 'music' / mus['file']
    elif mus and mus.get("mixkit"):
        mpath = pathlib.Path(__file__).resolve().parent.parent / "assets" / "music" / f"mixkit-{mus['mixkit']}.mp3"
        if not mpath.exists(): subprocess.run([sys.executable, str(pathlib.Path(__file__).parent / "music.py"), "fetch", str(mus["mixkit"])], check=False)
    comp = plan and plan['music'].get('source') == 'composed'
    if comp: mpath = pathlib.Path('composed'); mus = {'gain': 10 ** (plan['music'].get('baseGainDb', 0) / 20)}
    if comp or (mpath and mpath.exists()):
        if comp:
            from compose import compose; w = plan['music']['want']; m = compose(n / SR, w['mood'], w['energy'], w['brightness'], plan['music']['sections'], plan['music'].get('seed', 1)); fo = plan['music'].get('fadeOut', 2.6); m = m * np.minimum(1, np.arange(n)[::-1] / (fo * SR))[:, None]
            m = pocket(m)
        else: m = pocket(load_music(mpath, n, mus.get("start", 0.0), (plan or {}).get('music', {}).get('fadeIn', 0.8), (plan or {}).get('music', {}).get('fadeOut', 2.5)))
        # level: integrated loudness 17 LU under the voice, then ducked while someone speaks; V7: a gain curve per scene (section energy) and a deeper duck in dense scenes
        meter = pyln.Meter(SR); lv = meter.integrated_loudness(v); lm = meter.integrated_loudness(m); gcurve = np.zeros(n); xdb = np.zeros(n)
        if plan:
            for sec in plan['music']['sections']: a, b = int(sec['t0'] * SR), min(n, int(sec['t1'] * SR)); gcurve[a:b] = sec['gainDb']; xdb[a:b] = sec.get('duckExtraDb', 0)
            gcurve[int(plan['music']['sections'][-1]['t1'] * SR):] = plan['music']['sections'][-1]['gainDb']; k = int(1.2 * SR); ker = np.ones(k) / k; gcurve = np.convolve(np.pad(gcurve, (k, k), mode='edge'), ker, 'same')[k:-k]; xdb = np.convolve(np.pad(xdb, (k, k), mode='edge'), ker, 'same')[k:-k]
        dd = (plan['ducking']['depthDb'] if plan else 7.0)
        m *= 10 ** ((lv - (plan['music'].get('bedLU', 17) if plan else 17) - lm) / 20) * duck(ve, dd + xdb)[:, None] * (10 ** (gcurve / 20))[:, None]; musb += m * mus.get("gain", 1.0); print(f"music {mpath.name}: voice {lv:.1f} LUFS, bed {lv - (plan['music'].get('bedLU', 17) if plan else 17):.1f} LUFS")
    else:
        mono = music(n / SR, ve)[:n]; musb += np.stack([mono, np.concatenate([np.zeros(int(0.011 * SR)), mono])[:n]], 1)
    vstem = out.copy(); out = out + sfxb + musb
    for nm, arr in (('voice', vstem), ('music', musb), ('sfx', sfxb)): sf.write(proj / f'stem_{nm}.wav', arr, SR)  # kept for the audio critic
    out = np.tanh(out * 1.1) * 0.95; sf.write(proj / "mix.wav", out, SR); print("mix.wav", round(n / SR, 1), "s")

if __name__ == "__main__": main(sys.argv[1])

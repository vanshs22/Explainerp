#!/usr/bin/env python3
"""compose.py: an original music bed, generated, no samples and no licence. compose(dur, mood, energy, brightness, sections, seed) -> stereo float array at 48 kHz.
A key, a tempo and a chord progression come from the mood. Layers (pad, bass, plucked arpeggio, hats, kick, snare) switch on and off with the scene-by-scene energy the audio
director planned, so the arrangement thins under quiet scenes and fills up under strong ones. The last bar resolves to the tonic and rings out.
  python tools/compose.py out.wav [mood] [energy] [seconds]      (a quick listen-free check: prints loudness and layer use)"""
import sys, numpy as np
from scipy.signal import butter, lfilter, fftconvolve
SR = 48000
MOODS = {  # bpm, minor?, root midi, progression (semitone root offset, minor chord?), bars per chord, arp pattern (chord-tone index per 8th), bass pattern
    "calm":        dict(bpm=78,  minor=False, root=48, prog=[(0, 0), (9, 1), (5, 0), (7, 0)], bars=2, arp=[0, 1, 2, 1, 0, 1, 2, 3], bass="half", drums="none"),
    "minimal":     dict(bpm=100, minor=True,  root=45, prog=[(0, 1), (0, 1), (8, 0), (7, 0)], bars=2, arp=[0, 2, 1, 2, 0, 2, 1, 2], bass="eighth", drums="soft"),
    "playful":     dict(bpm=108, minor=False, root=48, prog=[(0, 0), (7, 0), (9, 1), (5, 0)], bars=1, arp=[0, 2, 1, 2, 3, 2, 1, 2], bass="bounce", drums="light"),
    "energetic":   dict(bpm=124, minor=True,  root=45, prog=[(0, 1), (8, 0), (3, 0), (10, 0)], bars=1, arp=[0, 1, 2, 3, 2, 1, 2, 3], bass="eighth", drums="four"),
    "cinematic":   dict(bpm=84,  minor=True,  root=50, prog=[(0, 1), (8, 0), (5, 1), (7, 0)], bars=2, arp=[0, 2, 3, 2, 1, 2, 3, 4], bass="drone", drums="swell"),
    "suspenseful": dict(bpm=92,  minor=True,  root=43, prog=[(0, 1), (1, 0), (0, 1), (6, 0)], bars=2, arp=[0, 0, 1, 0, 0, 0, 2, 0], bass="drone", drums="pulse"),
}
mid = lambda m: 440.0 * 2 ** ((m - 69) / 12)
def lp(x, f, o=2): b, a = butter(o, min(0.99, f / (SR / 2))); return lfilter(b, a, x, axis=0)
def hp(x, f): b, a = butter(2, f / (SR / 2), btype="high"); return lfilter(b, a, x)
def put(buf, s0, x):
    x = x[:max(0, len(buf) - s0)]; buf[s0:s0 + len(x)] += x
def sstep(x): x = np.clip(x, 0, 1); return x * x * (3 - 2 * x)

def compose(dur, mood="calm", energy=0.5, brightness="mid", sections=None, seed=1):
    M = MOODS.get(mood, MOODS["calm"]); rs = np.random.RandomState(seed); n = int(dur * SR); bpm = M["bpm"] * (0.94 + 0.12 * energy); beat = 60 / bpm; bar = beat * 4; t = np.arange(n) / SR
    # energy over time (one value per section, smoothed over 1.5 s) -> the arrangement
    e = np.full(n, energy)
    if sections:
        e = np.zeros(n)
        for s in sections: e[int(s["t0"] * SR):min(n, int(s["t1"] * SR))] = s["energy"]
        e[int(sections[-1]["t1"] * SR):] = sections[-1]["energy"]; k = int(1.5 * SR); e = np.convolve(np.pad(e, (k, k), mode="edge"), np.ones(k) / k, "same")[k:-k]
    lay = lambda th: sstep((e - th) / 0.14)
    prog = M["prog"]; chord_len = bar * M["bars"]; nchords = int(dur / chord_len) + 2
    chords = []  # (start, root midi, third interval)
    for i in range(nchords): off, mn = prog[i % len(prog)]; chords.append((i * chord_len, M["root"] + off, 3 if mn else 4))
    end_start = max(0.0, dur - 3.6)  # the last chord is the tonic and rings out
    pad = np.zeros(n); bass = np.zeros(n); arp = np.zeros(n); kick = np.zeros(n); snare = np.zeros(n); hat = np.zeros(n)
    for ci, (st, root, third) in enumerate(chords):
        if st >= dur: break
        en = min(dur, st + chord_len)
        if st >= end_start - 1e-6 or en > end_start and st < end_start: pass
        r = root; th = third
        if st < end_start <= en: en = end_start
        if st >= end_start: continue
        notes = [r + 12, r + 12 + th, r + 12 + 7, r + 24]; i0, i1 = int(st * SR), int(en * SR); tt = np.arange(i1 - i0) / SR; L = len(tt)
        env = np.minimum(1, tt / 0.45) * np.minimum(1, (L / SR - tt) / 0.5 + 0.0001)
        for m_ in notes[:3]:
            for det in (-0.0035, 0.0035): ph = (tt * mid(m_) * (1 + det)) % 1.0; pad[i0:i1] += (2 * ph - 1) * env * 0.11
        # bass
        bnote = mid(r - 12)
        if M["bass"] in ("half", "drone"): hits = [0] if M["bass"] == "drone" else [0, 2]
        elif M["bass"] == "bounce": hits = [0, 1.5, 2, 3.5]
        else: hits = [0, 0.5, 1.5, 2, 2.5, 3.5]
        for bb in range(M["bars"]):
            for h_ in hits:
                s0 = int((st + bb * bar + h_ * beat) * SR)
                if s0 >= n: continue
                ln = int((beat * (3.6 if M["bass"] == "drone" else 0.9)) * SR); ln = min(ln, n - s0); q = np.arange(ln) / SR; bass[s0:s0 + ln] += (np.sin(2 * np.pi * bnote * q) + 0.25 * np.sin(4 * np.pi * bnote * q)) * np.exp(-q * (1.2 if M["bass"] == "drone" else 5.5)) * np.minimum(1, q / 0.01) * 0.5
        # arpeggio: plucked 8ths over the chord tones
        tones = [r + 24, r + 24 + th, r + 24 + 7, r + 36, r + 36 + th]
        for k_ in range(int(chord_len / (beat / 2))):
            s0 = int((st + k_ * beat / 2) * SR)
            if s0 >= int(en * SR): break
            m_ = tones[M["arp"][k_ % 8] % len(tones)]; ln = min(int(0.42 * SR), n - s0)
            if ln <= 0: break
            q = np.arange(ln) / SR; f = mid(m_); arp[s0:s0 + ln] += (np.sin(2 * np.pi * f * q) + 0.35 * np.sin(4 * np.pi * f * q) + 0.12 * np.sin(6 * np.pi * f * q)) * np.exp(-q * 9) * np.minimum(1, q / 0.004) * (0.8 if k_ % 2 == 0 else 0.5) * 0.3
    # drums on a bar grid
    for b_ in range(int(dur / beat) + 1):
        s0 = int(b_ * beat * SR)
        if s0 >= n - 4000: break
        d = M["drums"]; on_kick = (d == "four") or (d in ("light", "soft", "pulse") and b_ % 4 in (0, 2)) or (d == "swell" and b_ % 8 == 0)
        if on_kick: q = np.arange(int(0.22 * SR)) / SR; put(kick, s0, np.sin(2 * np.pi * (45 + 70 * np.exp(-q * 38)) * q) * np.exp(-q * 14) * 0.9)
        if b_ % 2 == 1 and d in ("four", "light", "pulse") and s0 + int(0.2 * SR) < n: q = np.arange(int(0.18 * SR)) / SR; put(snare, s0, hp(rs.randn(len(q)), 1500) * np.exp(-q * 22) * 0.5 + np.sin(2 * np.pi * 190 * q) * np.exp(-q * 30) * 0.3)
        for h_ in (0, 0.5):
            s1 = s0 + int(h_ * beat * SR)
            if s1 + 3000 < n and d != "none": q = np.arange(int(0.05 * SR)) / SR; put(hat, s1, hp(rs.randn(len(q)), 7000) * np.exp(-q * 70) * (0.5 if h_ else 0.8) * 0.3)
    # the ending: tonic chord, a rising arpeggio, a long ring
    if end_start < dur:
        r = prog[0][0] + M["root"]; th = 3 if prog[0][1] else 4; i0 = int(end_start * SR); tt = np.arange(n - i0) / SR; env = np.minimum(1, tt / 0.3) * np.exp(-tt * 0.45)
        for m_ in (r + 12, r + 12 + th, r + 12 + 7, r + 24): pad[i0:] += np.sin(2 * np.pi * mid(m_) * tt) * env * 0.16
        for j, m_ in enumerate((r + 24, r + 24 + th, r + 24 + 7, r + 36)):
            s0 = i0 + int(j * 0.18 * SR); q = np.arange(min(int(1.6 * SR), n - s0)) / SR; arp[s0:s0 + len(q)] += np.sin(2 * np.pi * mid(m_) * q) * np.exp(-q * 3.2) * 0.3
        bass[i0:i0 + int(2.5 * SR)] += np.sin(2 * np.pi * mid(r - 12) * np.arange(min(int(2.5 * SR), n - i0)) / SR) * np.exp(-np.arange(min(int(2.5 * SR), n - i0)) / SR * 1.1) * 0.45
    cut = {"bright": 5200, "mid": 3600, "dark": 2300}.get(brightness, 3600)
    pad = lp(pad, cut * 0.7); arp = lp(arp, cut); bass = lp(bass, 600); kick = lp(kick, 160); hat = hat; snare = lp(snare, 6000)
    tail = n - int(2.0 * SR)
    L = [(pad, 1.0, 0.0), (bass, 1.0, 0.28), (arp, 1.0, 0.38), (hat, 1.0, 0.5), (kick, 1.0, 0.56), (snare, 1.0, 0.7)]
    mono = np.zeros(n)
    for x, g, th in L:
        gain = lay(th) if th > 0 else np.ones(n); gain[tail:] = np.maximum(gain[tail:], 0.0) if th == 0 else gain[tail:]; mono += x * gain * g
    # width and a little room
    ir = lp(rs.randn(int(0.7 * SR)), 4000) * np.exp(-np.arange(int(0.7 * SR)) / SR / 0.22); ir /= np.abs(ir).sum() + 1e-9; wet = fftconvolve(pad + arp, ir)[:n]
    left = mono + wet * 3.0; right = np.concatenate([np.zeros(int(0.012 * SR)), mono])[:n] + np.roll(wet, int(0.007 * SR)) * 3.0
    out = np.stack([left, right], 1); out /= np.abs(out).max() + 1e-9
    return out * 0.85

if __name__ == "__main__":
    import soundfile as sf, pyloudnorm as pyln
    out, mood, en, dur = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else "energetic"), float(sys.argv[3]) if len(sys.argv) > 3 else 0.6, float(sys.argv[4]) if len(sys.argv) > 4 else 30
    x = compose(dur, mood, en, "mid", [{"t0": 0, "t1": dur / 2, "energy": en * 0.7}, {"t0": dur / 2, "t1": dur, "energy": min(1, en * 1.2)}]); sf.write(out, x, SR)
    m = pyln.Meter(SR); print(f"{mood}: {dur:.0f} s, {m.integrated_loudness(x):.1f} LUFS, peak {20 * np.log10(np.abs(x).max()):.1f} dB")

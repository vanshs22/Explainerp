"""Shared scoring helpers for the critics. A critic returns dimensions; each has a 0-100 score, a weight, the measured value, a note and a fix."""
import json, math, pathlib, re

def band(v, ok_lo, ok_hi, hard_lo, hard_hi):
    """100 inside [ok_lo, ok_hi], falling linearly to 0 at hard_lo / hard_hi."""
    if ok_lo <= v <= ok_hi: return 100.0
    if v < ok_lo: return max(0.0, 100.0 * (v - hard_lo) / max(1e-9, ok_lo - hard_lo))
    return max(0.0, 100.0 * (hard_hi - v) / max(1e-9, hard_hi - ok_hi))

def atmost(v, ok, hard): return band(v, -1e9, ok, -1e9, hard)
def atleast(v, ok, hard): return band(v, ok, 1e9, hard, 1e9)

class Dim:
    def __init__(self, name, score, weight, value="", note="", fix="", blocker=False):
        self.name, self.score, self.weight, self.value, self.note, self.fix, self.blocker = name, max(0.0, min(100.0, float(score))), weight, value, note, fix, blocker
    def as_dict(self): return {"name": self.name, "score": round(self.score, 1), "weight": self.weight, "value": str(self.value), "note": self.note, "fix": self.fix, "blocker": self.blocker}

def stage(name, dims):
    tw = sum(d.weight for d in dims) or 1.0; score = sum(d.score * d.weight for d in dims) / tw
    fixes = sorted([d for d in dims if d.score < 85 and d.fix], key=lambda d: -(d.weight * (100 - d.score)))
    return {"stage": name, "score": round(score, 1), "dims": [d.as_dict() for d in dims], "fixes": [{"dim": d.name, "score": round(d.score), "fix": d.fix} for d in fixes], "blockers": [d.name for d in dims if d.blocker and d.score < 60]}

def load(proj):
    p = pathlib.Path(proj); L = lambda f: json.load(open(p / f)) if (p / f).exists() else None
    r = L("research.json")
    # promo: a film about a real repository or product (research.json names one): proof, a catch and a call to action belong in it.
    # explainer: a film that teaches an idea (no repository): it needs a clear chain of ideas and pictures, not a pitch.
    kind = "promo" if r and (r.get("repo") or r.get("url")) else "explainer"
    return {"p": p, "sb": L("storyboard.json"), "tm": L("timing.json"), "model": L("review/model.json"), "research": r, "kind": kind}

NUMW = {w: i for i, w in enumerate("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen".split())}
NUMW.update({"twenty": 20, "thirty": 30, "forty": 40, "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90})
SCALE = {"hundred": 100, "thousand": 1000, "million": 1000000, "billion": 1000000000}

def spoken_numbers(text):
    """Find numbers written as words ("forty seven thousand", "two hundred forty four") -> [(int, 'phrase')]. Digits are read too."""
    toks = re.findall(r"[A-Za-z']+|\d[\d,\.]*", text.replace("-", " ")); out = []; i = 0
    while i < len(toks):
        t = toks[i].lower().strip(".,")
        if re.match(r"^\d", t): 
            try: out.append((float(t.replace(",", "")), t))
            except ValueError: pass
            i += 1; continue
        if t in NUMW or t in SCALE:
            j, cur, tot, ph = i, 0, 0, []
            while j < len(toks) and (toks[j].lower().strip(".,") in NUMW or toks[j].lower().strip(".,") in SCALE or (toks[j].lower() == "and" and j + 1 < len(toks) and toks[j + 1].lower() in NUMW)):
                w = toks[j].lower().strip(".,"); ph.append(w)
                if w in NUMW: cur += NUMW[w]
                elif w in SCALE:
                    if w == "hundred": cur = max(1, cur) * 100
                    else: tot += max(1, cur) * SCALE[w]; cur = 0
                j += 1
            out.append((tot + cur, " ".join(ph))); i = j
        else: i += 1
    return out

def write_report(proj, results, title="Critic report"):
    p = pathlib.Path(proj) / "review"; p.mkdir(exist_ok=True)
    return p

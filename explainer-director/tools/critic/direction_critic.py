#!/usr/bin/env python3
"""Direction critic (V5). Scores what the director planned and what the rig actually did, from review/model.json (no pixels needed):
static character sections, gesture variety and repetition, whether gestures land on emphasised words and point at something, expression range,
composition and entrance variety, transition budget, clutter, typographic hierarchy, style consistency. Rendered-pixel checks stay in frames/motion critics."""
import os, sys, collections
sys.path.insert(0, os.path.dirname(__file__))
from lib import *

def runs(seq):
    best = cur = 1
    for a, b in zip(seq, seq[1:]): cur = cur + 1 if a == b else 1; best = max(best, cur)
    return best if seq else 0

def run(proj):
    d = load(proj); M = d["model"]; V = M.get("v5"); T = M["duration"]; dims = []
    if not V: return stage("direction", [Dim("direction data", 100, 1, "storyboard has no sb.direct: nothing to judge", "", "")])
    G = V["gestures"]; names = [g["g"] for g in G]; n = max(1, len(names)); per_min = T / 60
    # 1. character is never frozen: longest stretch with no gesture, expression change, glance or move
    gap = V["longestEventGap"]; quiet = sum(1 for e in V["energyPerSec"] if e < 6)
    dims.append(Dim("static character", atmost(gap, 3.5, 8) * 0.7 + atmost(quiet / max(1, len(V["energyPerSec"])), 0.2, 0.6) * 0.3, 16, f"longest stretch with no gesture / expression / glance / move {gap:.1f} s (from {V['longestEventGapAt']} s), {quiet} nearly still seconds of {len(V['energyPerSec'])}", "", "add a beat-level gesture or expression change in the stretch that starts at that time"))
    # 2. gesture variety: distinct names, no repeats back to back, no single gesture over a quarter of them
    c = collections.Counter(names); top = max(c.values()) / n if c else 0; rep = sum(1 for a, b in zip(names, names[1:]) if a == b)
    dims.append(Dim("gesture variety", atleast(len(c) / per_min, 9, 4) * 0.45 + atmost(top, 0.25, 0.5) * 0.35 + atmost(rep, 0, 3) * 0.2, 14, f"{len(c)} distinct of {n} gestures, top share {top:.0%}, {rep} back-to-back repeats, hands: {sum(1 for g in names if g in ('explainBoth','bothUp','wow','spread','together','shrug','frustrated','present','surprised','excited'))} two-handed", "", "widen the gesture lists in direct.mjs GES for the beat kinds that repeat"))
    # 3. gestures are motivated: they land on an emphasised word or a card event, pointing gestures aim at an anchor
    marks = V["keyTimes"] + V["eventTimes"]; near = sum(1 for g in G if any(abs(g["t"] - t) <= 0.45 for t in marks)); pts = [g for g in G if g["g"] in ("point", "pointR", "magnify")]; anch = sum(1 for g in pts if g["anchored"])
    dims.append(Dim("gesture purpose", (near / n * 100) * 0.7 + ((anch / len(pts) * 100) if pts else 100) * 0.3, 10, f"{near}/{n} gestures land within 0.45 s of a keyword or card event; {anch}/{len(pts)} pointing gestures aim at an element", "", "move the gesture to the stressed word, or give the scene key words / events"))
    # 4. facial acting
    ex = V["expr"]; kinds = {e["e"] for e in ex}; fast = sum(1 for a, b in zip(ex, ex[1:]) if b["t"] - a["t"] < 0.5 and b["e"] != "surprised" and a["e"] != "surprised")
    dims.append(Dim("expression range", atleast(len(kinds) / per_min, 8, 3) * 0.55 + atleast(len(ex) / per_min, 14, 6) * 0.3 + atmost(fast, 0, 4) * 0.15, 12, f"{len(kinds)} distinct expressions ({', '.join(sorted(kinds))}), {len(ex)} changes, {fast} too-fast flips", "", "more beat kinds in the script produce more expressions; check EMO in direct.mjs"))
    # 5. composition variety
    comps = V["comps"]; types = V["types"]; devs = {t for s in types for t in s.split("+") if t}; srep = sum(1 for a, b in zip(types, types[1:]) if a == b)
    dims.append(Dim("composition variety", atleast(len(set(comps)), 4, 2) * 0.35 + atmost(runs(comps), 2, 4) * 0.25 + atleast(len(devs), 9, 5) * 0.3 + atmost(srep, 0, 3) * 0.1, 12, f"{len(set(comps))} compositions {dict(collections.Counter(comps))}, longest repeat x{runs(comps)}, {len(devs)} device types, {srep} identical scene layouts in a row", "", "give neighbouring scenes different comp values or different devices"))
    # 6. entrances
    en = [e["enter"] for e in V["enters"] if e["enter"]]; ec = collections.Counter(en)
    dims.append(Dim("entrance variety", atleast(len(ec), 5, 2) * 0.6 + atmost(runs(en), 2, 4) * 0.4, 8, f"{len(ec)} entrance styles {dict(ec)}, longest repeat x{runs(en)}", "", "set enter on blocks, or extend ALT in direct.mjs"))
    # 7. transitions: purposeful, spaced, not constant
    tr = [(i, t) for i, t in enumerate(V["transitions"]) if t]; kinds_t = {t for _, t in tr}; ts = [M["scenes"][i]["t0"] for i, _ in tr]; close = sum(1 for a, b in zip(ts, ts[1:]) if b - a < 2.5)
    dims.append(Dim("transitions", atleast(len(kinds_t), 3, 1) * 0.35 + band(len(tr) / (T / 10), 1.0, 2.2, 0.0, 4.0) * 0.4 + atmost(close, 0, 2) * 0.25, 8, f"{len(tr)} transitions {sorted(kinds_t)}, {len(M['scenes']) - 1 - len(tr)} plain swaps, {close} closer than 2.5 s", "", "drop transitions that do not mark a change of section or idea"))
    # 8. clutter and hierarchy
    roles = V["kineticRoles"]; kin = sum(1 for s in types if "kinetic" in s or "hero" in s)
    dims.append(Dim("clutter", atmost(V["maxBlocks"], 3, 6), 6, f"at most {V['maxBlocks']} blocks on screen at once", "", "merge or stagger blocks so no scene shows more than three at once"))
    dims.append(Dim("type hierarchy", atleast(len(roles), 3, 1) * 0.5 + atleast(kin / len(types), 0.5, 0.2) * 0.5, 6, f"kinetic roles used: {roles or 'none'}; {kin}/{len(types)} scenes have a designed headline", "", "use kinetic with headline / support / keyword / note roles in more scenes"))
    # 9. one coherent style
    dims.append(Dim("style consistency", (100 if len(V["tones"]) == 1 else 40) * 0.6 + atmost(V["colorScenes"], 2, 4) * 0.4, 8, f"themes {V['tones']}, colour-block scenes {V['colorScenes']}", "", "keep one theme; use at most two colour-block scenes"))
    return stage("direction", dims)

if __name__ == "__main__":
    import json; r = run(sys.argv[1]); print(json.dumps({"score": r["score"], "dims": [(x["name"], x["score"], x["value"]) for x in r["dims"]]}, indent=1))

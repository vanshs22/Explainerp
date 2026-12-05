#!/usr/bin/env python3
"""make_lut.py [outdir] : writes one 17-point .cube 3D LUT per theme (cream, white, black). render.mjs applies it with ffmpeg lut3d.
The grade is deliberately small (strength 0.75, as OpenMontage's colour-grading notes advise for graphic work): a soft S-curve, warm highlights,
cool shadows, a touch of saturation. Paper stays paper: the cream grade keeps the highlight tint low so the background does not turn yellow."""
import sys, pathlib, numpy as np
N = 17
GRADES = {  # contrast, warm (highlight r+/b-), cool (shadow b+), saturation, black lift, strength
    "cream": dict(c=0.20, warm=0.010, cool=0.010, sat=1.06, lift=0.000, k=0.75),
    "white": dict(c=0.16, warm=0.008, cool=0.008, sat=1.05, lift=0.000, k=0.75),
    "black": dict(c=0.12, warm=0.006, cool=0.016, sat=1.10, lift=0.012, k=0.75),
}
def grade(rgb, g):
    v = rgb.copy(); y = (v * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True)
    v = v + g["c"] * (v - 0.5) * (1 - (2 * v - 1) ** 2)                    # S-curve: mids open up, ends stay put
    hi = np.clip((y - 0.55) / 0.45, 0, 1); lo = np.clip((0.45 - y) / 0.45, 0, 1)
    v = v + hi * np.array([g["warm"], g["warm"] * 0.35, -g["warm"]]) + lo * np.array([-g["cool"] * 0.4, g["cool"] * 0.2, g["cool"]])
    y2 = (v * [0.2126, 0.7152, 0.0722]).sum(-1, keepdims=True); v = y2 + (v - y2) * g["sat"]
    v = g["lift"] + v * (1 - g["lift"])
    return np.clip(rgb + (np.clip(v, 0, 1) - rgb) * g["k"], 0, 1)
def write(out, name, g):
    ax = np.linspace(0, 1, N); b, gg, r = np.meshgrid(ax, ax, ax, indexing="ij"); rgb = np.stack([r.ravel(), gg.ravel(), b.ravel()], -1); o = grade(rgb, g)
    with open(pathlib.Path(out) / f"{name}.cube", "w") as f:
        f.write(f'TITLE "explainer {name}"\nLUT_3D_SIZE {N}\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n'); f.writelines(f"{a:.5f} {b_:.5f} {c:.5f}\n" for a, b_, c in o)
def main(out):
    out = pathlib.Path(out); out.mkdir(parents=True, exist_ok=True)
    ax = np.linspace(0, 1, N)
    for name, g in GRADES.items():
        b, gg, r = np.meshgrid(ax, ax, ax, indexing="ij")                   # r varies fastest, as .cube expects
        rgb = np.stack([r.ravel(), gg.ravel(), b.ravel()], -1); o = grade(rgb, g)
        with open(out / f"{name}.cube", "w") as f:
            f.write(f'TITLE "explainer {name}"\nLUT_3D_SIZE {N}\nDOMAIN_MIN 0 0 0\nDOMAIN_MAX 1 1 1\n'); f.writelines(f"{a:.5f} {b_:.5f} {c:.5f}\n" for a, b_, c in o)
    print("wrote", ", ".join(GRADES), "to", out)
if __name__ == "__main__":
    import json
    out = sys.argv[1] if len(sys.argv) > 1 else pathlib.Path(__file__).resolve().parent.parent / "grades"
    if len(sys.argv) > 2: pathlib.Path(out).mkdir(parents=True, exist_ok=True); P = json.loads(sys.argv[2]); write(out, P.pop("name"), {**GRADES["white"], **P}); print("wrote custom grade")   # V7: a per-film grade from the visual identity
    else: main(out)

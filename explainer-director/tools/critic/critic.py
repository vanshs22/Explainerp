#!/usr/bin/env python3
"""critic.py <project> [--pre | --post | --all | stage ...] [--no-render]

  --pre   script + storyboard  (before voice and render)     gate: every stage >= 75, mean >= 85, no blocker
  --post  frames + voice + motion (after a render)           gate: same
  stages: script storyboard frames voice motion direction (direction only for storyboards with sb.direct)
Writes <project>/review/report.md (scores, ranked fixes, history) and review/scores.json. Exit code 0 = gate passed, 1 = failed.
"""
import datetime, json, os, pathlib, subprocess, sys, time
HERE = pathlib.Path(__file__).parent; sys.path.insert(0, str(HERE))
W = {"script": 20, "storyboard": 25, "frames": 20, "voice": 15, "motion": 20, "direction": 18, "render": 16, "audio": 14, "engagement": 14}; MIN_STAGE, MIN_ALL = 75, 85

def grade(x): return "A+" if x >= 95 else "A" if x >= 90 else "B+" if x >= 85 else "B" if x >= 80 else "C" if x >= 70 else "D" if x >= 60 else "F"

def run_stage(name, proj, render):
    if name == "script": import script_critic as m; return m.run(proj)
    if name == "storyboard": import storyboard_critic as m; return m.run(proj)
    if name == "frames": import frames_critic as m; return m.run(proj, render)
    if name == "voice": import voice_critic as m; return m.run(proj)
    if name == "motion": import motion_critic as m; return m.run(proj)
    if name == "direction": import direction_critic as m; return m.run(proj)
    if name == "render": import render_critic as m; return m.run(proj)
    if name == "audio": import audio_critic as m; return m.run(proj)
    if name == "engagement": import engagement_critic as m; return m.run(proj)

def main():
    a = sys.argv[1:]; proj = pathlib.Path(a[0]); flags = a[1:]; render = "--no-render" not in flags
    stages = [f for f in flags if f in W]
    if "--pre" in flags: stages += ["script", "storyboard"]
    if "--post" in flags: stages += ["frames", "voice", "motion", "render", "audio", "engagement"]
    if "--pre" in flags and json.load(open(proj / "storyboard.json")).get("direct"): stages += ["direction"]
    if "--all" in flags or not stages: stages = list(W)
    if not json.load(open(proj / "storyboard.json")).get("direct"): stages = [s for s in stages if s not in ("direction", "render", "audio", "engagement")]
    if not json.load(open(proj / "storyboard.json")).get("depth"): stages = [s for s in stages if s not in ("audio", "engagement")]  # V7 films only
    if "--pre" in flags and "--post" not in flags and "--all" not in flags: stages = [s for s in stages if s not in ("render", "audio", "engagement")]
    stages = [s for s in W if s in stages]; rev = proj / "review"; rev.mkdir(exist_ok=True)
    env = dict(os.environ); subprocess.run(["node", str(HERE / "export.mjs"), str(proj)], check=True, stdout=subprocess.DEVNULL, env=env)
    sf = rev / "scores.json"; allres = json.load(open(sf)) if sf.exists() else {}
    for s in stages:
        t = time.time(); r = run_stage(s, str(proj), render); r["at"] = datetime.datetime.now().isoformat(timespec="seconds"); allres[s] = r; print(f"  {s:11} {r['score']:5.1f}  ({time.time()-t:.0f}s)")
    json.dump(allres, open(sf, "w"), indent=1)
    cur = {s: allres[s] for s in W if s in allres and (s in stages)}
    tw = sum(W[s] for s in cur); overall = sum(cur[s]["score"] * W[s] for s in cur) / tw; blockers = [f"{s}:{b}" for s in cur for b in cur[s]["blockers"]]
    ok = overall >= MIN_ALL and all(cur[s]["score"] >= MIN_STAGE for s in cur) and not blockers
    hist = json.load(open(rev / "history.json")) if (rev / "history.json").exists() else []; hist.append({"at": datetime.datetime.now().isoformat(timespec="seconds"), "stages": stages, "overall": round(overall, 1), "scores": {s: cur[s]["score"] for s in cur}}); json.dump(hist, open(rev / "history.json", "w"), indent=1)
    L = [f"# Critic report: {proj.name}", "", f"**{'PASS' if ok else 'FAIL'}**  overall {overall:.1f} ({grade(overall)})  stages run: {', '.join(stages)}  (gate: every stage >= {MIN_STAGE}, overall >= {MIN_ALL}, no blockers)", ""]
    if blockers: L += ["Blockers: " + ", ".join(blockers), ""]
    L += ["| stage | score | grade | weakest dimension |", "|---|---|---|---|"]
    for s in cur: w = min(cur[s]["dims"], key=lambda d: d["score"]); L.append(f"| {s} | {cur[s]['score']:.1f} | {grade(cur[s]['score'])} | {w['name']} ({w['score']:.0f}) |")
    for s in cur:
        L += ["", f"## {s}  {cur[s]['score']:.1f}", "", "| dimension | score | weight | measured |", "|---|---|---|---|"]
        for d in cur[s]["dims"]: L.append(f"| {d['name']} | {d['score']:.0f} | {d['weight']} | {d['value'][:170]} |")
    fx = sorted([(s, dm) for s in cur for dm in cur[s]["dims"] if dm["score"] < 85 and dm["fix"]], key=lambda x: -(x[1]["weight"] * (100 - x[1]["score"]) * W[x[0]]))
    L += ["", "## Fix list (biggest gain first)", ""]
    for i, (s, dm) in enumerate(fx, 1): L.append(f"{i}. **[{s}/{dm['name']}] {dm['score']:.0f}**: {dm['fix']}")
    if not fx: L.append("Nothing below 85.")
    if len(hist) > 1: L += ["", "## History", ""] + [f"- {h['at']}  {h['overall']}  {h['scores']}" for h in hist[-8:]]
    import hashlib; ap = rev / "approved.json"; fin = proj / "final.mp4"; apv = json.load(open(ap)) if ap.exists() else None
    status = "NOT HUMAN-APPROVED: a person must look at final.mp4 and write review/approved.json {approved_by, final_sha1}" if not apv else ("HUMAN-APPROVED" if fin.exists() and apv.get("final_sha1") == hashlib.sha1(open(fin, "rb").read()).hexdigest() else "APPROVAL IS STALE (final.mp4 changed since it was approved)")
    L.insert(2, f"Production status: **{status}**. A passing score is not an approval."); L.insert(3, "")
    (rev / "report.md").write_text("\n".join(L) + "\n")
    print(f"\nstatus: {status}")
    print(f"\n{'PASS' if ok else 'FAIL'}  overall {overall:.1f} ({grade(overall)})   report: {rev/'report.md'}")
    for i, (s, dm) in enumerate(fx[:6], 1): print(f"  {i}. [{s}/{dm['name']} {dm['score']:.0f}] {dm['fix'][:170]}")
    sys.exit(0 if ok else 1)

main()

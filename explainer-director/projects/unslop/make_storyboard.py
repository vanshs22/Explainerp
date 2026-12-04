#!/usr/bin/env python3
"""Generates storyboard.json for the unslop reel (kept as code so the scenes stay readable and diffable)."""
import json, pathlib
r = json.load(open(pathlib.Path(__file__).parent / "research.json"))
S = []
def scene(id, sec, label, say, blocks, **kw): S.append({"id": id, "sec": sec, "label": label, "say": say, "blocks": blocks, **kw})
scene("s1", "hook", "// 00 · the tell", "A free skill with twenty five thousand stars fixes the purple gradient that exposes vibe coded apps.", [
  {"type": "slider", "slot": [0, 0, 960, 880], "props": {"before": "before", "after": "after", "labelA": "vibecoded", "labelB": "designed", "fx": 0.2, "fy": 0.3}, "ev": [{"at": "purple", "op": "ring", "x": 0.74, "y": 0.2, "rx": 0.27, "ry": 0.055}, {"at": "exposes", "op": "ring", "x": 0.27, "y": 0.365, "rx": 0.2, "ry": 0.05}]}], key=["stars", "purple"])
scene("s2", "hook", "// 01 · the repo", "It's called unslop, and it got there in just thirty five days.", [
  {"type": "repo", "slot": "main", "props": {"avatar": "avatar", "owner": r["owner"], "name": "unslop", "desc": "A Claude skill that turns vibecoded, AI-looking UI into a designed interface.", "stars": r["stars"], "forks": r["forks"], "lang": r["language"], "license": "CC BY", "age": f'{r["age_days"]} days old', "rate": r["stars_per_day"]},
   "ev": [{"at": "called", "op": "stars", "dur": 3.0}, {"at": "there", "op": "ring"}, {"at": "thirty", "op": "rate"}]}], key=["unslop"])
scene("s3", "audit", "// 02 · the audit", "First it audits, listing the signs of slop: purple gradients, glows, emoji icons, shouty copy, and uneven spacing.", [
  {"type": "shot", "slot": [0, 0, 960, 880], "props": {"src": "before", "badge": "The *audit*", "tag": "the repo's own example"},
   "ev": [{"at": "purple", "op": "zoom", "z": 1.9, "fx": 0.8, "fy": 0.9}, {"at": "glows,", "op": "zoom", "z": 2.3, "fx": 0.6, "fy": 0.38}, {"at": "emoji", "op": "zoom", "z": 2.4, "fx": 0.12, "fy": 0.6}, {"at": "shouty", "op": "zoom", "z": 2.3, "fx": 0.78, "fy": 0.2}, {"at": "uneven", "op": "zoom", "z": 1.0, "fx": 0.5, "fy": 0.5}]}], key=["purple", "glows", "emoji", "shouty", "spacing"], **{"in": "dots"})
scene("s4", "audit", "// 03 · direction", "Then it picks a direction from your product.", [
  {"type": "hero", "slot": [0, 0, 960, 600], "props": {"lines": ["A *direction*", "from your *product*"], "size": 110, "badge": 2}, "ev": [{"at": "picks", "op": "line", "i": 0}, {"at": "product.", "op": "line", "i": 1}]}], key=["direction", "product"], **{"in": "wipe"})
scene("s4b", "audit", "// 04 · nine passes", "Next come nine passes: spacing, color, icons, copy, type, layout, details, visuals, motion.", [
  {"type": "hero", "slot": [0, 0, 960, 190], "props": {"lines": ["*Nine* passes"], "size": 112}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  {"type": "tiles", "slot": [0, 230, 960, 650], "props": {"cols": 3, "ghost": True, "items": [{"t": "Spacing", "icon": "ruler"}, {"t": "Color", "icon": "palette"}, {"t": "Icons", "icon": "shapes"}, {"t": "Copy", "icon": "message-square"}, {"t": "Type", "icon": "type"}, {"t": "Layout", "icon": "layout-dashboard"}, {"t": "Details", "icon": "zoom-in"}, {"t": "Visuals", "icon": "image"}, {"t": "Motion", "icon": "play"}]},
   "ev": [{"at": "spacing,", "op": "pop", "i": 0}, {"at": "color,", "op": "pop", "i": 1}, {"at": "icons,", "op": "pop", "i": 2}, {"at": "copy,", "op": "pop", "i": 3}, {"at": "type,", "op": "pop", "i": 4}, {"at": "layout,", "op": "pop", "i": 5}, {"at": "details,", "op": "pop", "i": 6}, {"at": "visuals,", "op": "pop", "i": 7}, {"at": "motion.", "op": "pop", "i": 8}]}])
scene("s5", "fix", "// 05 · before / after", "Same dashboard, same data. Watch the purple, the glow, and the exclamation marks disappear.", [
  {"type": "slider", "slot": [0, 0, 960, 880], "props": {"before": "before", "after": "after", "labelA": "vibecoded", "labelB": "unslopped", "fx": 0.2, "fy": 0.3, "tag": "the repo's own example"}, "ev": [{"at": "dashboard,", "op": "ring", "x": 0.3, "y": 0.2, "rx": 0.2, "ry": 0.05}, {"at": "data.", "op": "ring", "x": 0.58, "y": 0.36, "rx": 0.16, "ry": 0.06}, {"at": "Watch", "op": "ring", "x": 0.74, "y": 0.2, "rx": 0.27, "ry": 0.055}, {"at": "glow,", "op": "reveal"}]}], key=["purple", "glow"], **{"in": "push"})
scene("s6", "fix", "// 06 · install", "Install it with one line in Claude Code,", [
  {"type": "hero", "slot": [0, 0, 960, 200], "props": {"lines": ["*One* line"], "size": 130, "badge": 3}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  {"type": "code", "slot": [0, 250, 960, 420], "props": {"title": "terminal", "size": 31, "lines": ["claude plugin install unslop", "  --marketplace heydamir/unslop"]},
   "ev": [{"at": "Install", "op": "line", "i": 0}, {"at": "line", "op": "line", "i": 1}]}], key=["install"], **{"in": "wipe"})
scene("s6b", "fix", "// 07 · run it", "then type slash unslop and point it at your screen.", [
  {"type": "hero", "slot": [0, 0, 960, 200], "props": {"lines": ["Then */unslop*"], "size": 120}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  {"type": "code", "slot": [0, 250, 960, 420], "props": {"title": "claude code", "size": 36, "lines": ["/unslop this dashboard", "", "audit > direction > nine passes"]},
   "ev": [{"at": "slash", "op": "line", "i": 0}, {"at": "screen.", "op": "line", "i": 2}]}], key=["slash", "screen"])
scene("s7", "fix", "// 08 · where it runs", "It also works in Codex and Antigravity, and even on a live site when all you have is a link.", [
  {"type": "hero", "slot": [0, 0, 960, 190], "props": {"lines": ["Works *anywhere*"], "size": 100}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  {"type": "tiles", "slot": [0, 230, 960, 650], "props": {"cols": 2, "ghost": True, "items": [{"t": "Claude Code", "logo": "claude"}, {"t": "Codex", "icon": "terminal"}, {"t": "Antigravity", "logo": "google"}, {"t": "Any live link", "icon": "link"}]},
   "ev": [{"at": "works", "op": "pop", "i": 0}, {"at": "Codex", "op": "pop", "i": 1}, {"at": "Antigravity,", "op": "pop", "i": 2}, {"at": "live", "op": "pop", "i": 3}]}])
scene("s8", "fix", "// 09 · story video", "It can even make a short story video of your screen cleaning itself up, ready to post.", [
  {"type": "shot", "slot": [0, 0, 960, 560], "props": {"src": "frames", "badge": "A *story video*", "tag": "frames from the repo's own story video"}, "ev": [{"at": "cleaning", "op": "zoom", "z": 1.25, "fx": 0.1, "fy": 0.5}]},
  {"type": "chips", "slot": [0, 600, 960, 280], "props": {"size": 54, "items": [{"t": "under 10 seconds", "icon": "clock"}, {"t": "ready to post", "icon": "send"}]}, "ev": [{"at": "short", "op": "pop", "i": 0}, {"at": "ready", "op": "pop", "i": 1}]}], key=["video"])
scene("s9", "catch", "// 10 · the catch", "The catch: it fixes how your product looks, not what it does, and it asks before it edits anything.", [
  {"type": "hero", "slot": [0, 0, 960, 280], "props": {"lines": ["The *catch*"], "size": 130}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  {"type": "chips", "slot": [0, 320, 960, 560], "props": {"size": 54, "items": [{"t": "fixes looks, not features", "icon": "palette"}, {"t": "asks before it edits", "icon": "user"}]},
   "ev": [{"at": "fixes", "op": "pop", "i": 0}, {"at": "asks", "op": "pop", "i": 1}]}], **{"in": "wipe"})
scene("s10", "catch", "// 11 · license", "And the license is CC BY, so credit Damir if you remix it.", [
  {"type": "hero", "slot": [0, 0, 960, 330], "props": {"lines": ["*CC BY* 4.0"], "size": 170}, "ev": [{"at": "license", "op": "line", "i": 0}]},
  {"type": "chips", "slot": [0, 380, 960, 500], "props": {"size": 60, "items": [{"t": "credit @heydamir", "icon": "user"}, {"t": "remix it, even for money", "icon": "badge-check"}]},
   "ev": [{"at": "credit", "op": "pop", "i": 0}, {"at": "remix", "op": "pop", "i": 1}]}], key=["license", "credit"], **{"in": "push"})
scene("s11", "catch", "// 12 · your turn", "Star it, run it on your ugliest purple dashboard, and tell me which slop sign you hate most.", [
  {"type": "chips", "slot": [0, 0, 960, 190], "props": {"size": 70, "items": [{"t": "Star it", "icon": "star"}]}, "ev": [{"at": "Star", "op": "pop", "i": 0}]},
  {"type": "cta", "slot": [0, 230, 960, 650], "at": "tell", "props": {"kicker": "// your turn", "text": "Which slop sign do you hate most?", "type": "purple gradients"}, "ev": [{"at": "me", "op": "type"}]}], gap=1.1)
sb = {"style": "host", "theme": "cream", "palette": "ember", "hostLook": "ravi", "voice": {"name": "am_michael", "speed": 1.3}, "music": {"mixkit": 732, "start": 0}, "sections": ["hook", "audit", "fix", "catch"], "pronounce": {"unslop": "un slop", "vibecoded": "vibe coded", "CC": "C C", "Antigravity": "anti gravity", "Sokolovsky": "Sokolovski"},
      "assets": {"avatar": "assets/avatar.png", "before": "assets/before.png", "after": "assets/after.png", "frames": "assets/frames.png"},
      "claims": [r["stars"], r["age_days"], 9, 25000], "scenes": S}
json.dump(sb, open(pathlib.Path(__file__).parent / "storyboard.json", "w"), indent=1)
print(len(S), "scenes written")

#!/usr/bin/env python3
"""unslop reel, V5 direction. The SCRIPT is the unslop reel's script, word for word (read from ../unslop/storyboard.json), so the voice and the timings are reused.
What changes is the film: scene compositions (comp), the devices, the camera and the acting (sb.direct = true: engine/direct.mjs plans transitions, entrances, gestures, expressions)."""
import json, pathlib
here = pathlib.Path(__file__).parent
old = {s["id"]: s for s in json.load(open(here.parent / "unslop" / "storyboard.json"))["scenes"]}
r = json.load(open(here / "research.json"))
S = []
def scene(id, sec, label, comp, blocks, **kw): S.append({"id": id, "sec": sec, "label": label, "say": old[id]["say"], "comp": comp, "blocks": blocks, **kw})
K = lambda slot, parts, ev, **p: {"type": "kinetic", "slot": slot, "props": {"parts": parts, **p}, "ev": ev}
PART = lambda at, i: {"at": at, "op": "part", "i": i}

scene("s1", "hook", "// 00 · the tell", "stack", [
  {"type": "collage", "slot": [0, 0, 960, 650], "props": {"items": [
    {"src": "before", "x": 0.0, "y": 0.03, "w": 0.78, "h": 0.94, "rot": -3, "z": 1, "label": "vibecoded", "bg": "#D8432F", "enter": "swing", "delay": 0.05, "focus": [0.2, 0.3]},
    {"src": "after", "x": 0.22, "y": 0.0, "w": 0.78, "h": 0.94, "rot": 4, "z": 0, "label": "unslopped", "bg": "#2F9E5B", "enter": "drop", "focus": [0.2, 0.3]}]},
   "ev": [{"at": "fixes", "op": "item", "i": 1}, {"at": "purple", "op": "ring", "item": 0, "x": 0.74, "y": 0.22, "rx": 0.27, "ry": 0.06}, {"at": "exposes", "op": "ring", "item": 0, "x": 0.27, "y": 0.38, "rx": 0.2, "ry": 0.055}]},
  K([0, 665, 960, 150], [{"t": "25000", "role": "number", "size": 130, "dur": 1.5}], [PART("twenty", 0)])], key=["stars", "purple"])

scene("s2", "hook", "// 01 · the repo", "hero", [
  {"type": "repo", "slot": [0, 0, 960, 720], "props": {"avatar": "avatar", "owner": r["owner"], "name": "unslop", "desc": "A Claude skill that turns vibecoded, AI-looking UI into a designed interface.", "stars": r["stars"], "forks": r["forks"], "lang": r["language"], "license": "CC BY", "age": f'{r["age_days"]} days old', "rate": r["stars_per_day"]},
   "ev": [{"at": "called", "op": "stars", "dur": 3.0}, {"at": "there", "op": "ring"}, {"at": "thirty", "op": "rate"}]},
  {"type": "timeline", "at": "It's", "slot": [0, 760, 960, 290], "props": {"dur": 2.2, "nodes": [{"k": 0.06, "t": "day 0", "sub": "repo created"}, {"k": 0.94, "t": "day 35", "sub": "today"}], "counter": {"from": 0, "to": 35, "suffix": " days"}}, "ev": [{"at": "there", "op": "run"}, {"at": "It's", "op": "node", "i": 0}, {"at": "days.", "op": "node", "i": 1}]}], key=["unslop"])

scene("s3", "audit", "// 02 · the audit", "stack", [
  {"type": "magnify", "slot": [0, 0, 960, 690], "props": {"src": "before", "r": 150, "zoom": 2.3, "labels": ["purple gradients", "glows", "emoji icons", "shouty copy", "uneven spacing"]},
   "ev": [{"at": "purple", "op": "look", "fx": 0.74, "fy": 0.2}, {"at": "glows,", "op": "look", "fx": 0.62, "fy": 0.36}, {"at": "emoji", "op": "look", "fx": 0.12, "fy": 0.6}, {"at": "shouty", "op": "look", "fx": 0.78, "fy": 0.12}, {"at": "uneven", "op": "look", "fx": 0.4, "fy": 0.5}]},
  K([0, 720, 960, 160], [{"t": "The audit", "role": "keyword", "size": 100}], [PART("First", 0)])], key=["purple", "glows", "emoji", "shouty", "spacing"])

scene("s4", "audit", "// 03 · direction", "statement", [
  K([0, 0, 960, 430], [{"t": "A direction", "role": "headline", "size": 150}, {"t": "from your product", "role": "support", "size": 76}], [PART("picks", 0), PART("from", 1)]),
  {"type": "collage", "slot": [0, 450, 960, 520], "props": {"items": [{"src": "after", "x": 0.24, "y": 0.04, "w": 0.52, "h": 0.92, "rot": 3, "enter": "float", "focus": [0.2, 0.3], "label": "your product", "bg": "#141413"}]}, "ev": [{"at": "product.", "op": "item", "i": 0}]}], key=["direction", "product"])

scene("s4b", "audit", "// 04 · nine passes", "hero", [
  {"type": "tiles", "slot": [0, 0, 960, 760], "props": {"cols": 3, "ghost": True, "items": [{"t": "Spacing", "icon": "ruler"}, {"t": "Color", "icon": "palette"}, {"t": "Icons", "icon": "shapes"}, {"t": "Copy", "icon": "message-square"}, {"t": "Type", "icon": "type"}, {"t": "Layout", "icon": "layout-dashboard"}, {"t": "Details", "icon": "zoom-in"}, {"t": "Visuals", "icon": "image"}, {"t": "Motion", "icon": "play"}]},
   "ev": [{"at": w, "op": "pop", "i": i} for i, w in enumerate(["spacing,", "color,", "icons,", "copy,", "type,", "layout,", "details,", "visuals,", "motion."])]},
  {"type": "progress", "slot": [0, 800, 960, 240], "props": {"n": 9, "unit": "passes"}, "ev": [{"at": w, "op": "tick", "i": i} for i, w in enumerate(["spacing,", "color,", "icons,", "copy,", "type,", "layout,", "details,", "visuals,", "motion."])]}], key=["nine"])

scene("s5", "fix", "// 05 · before / after", "full", [
  {"type": "slider", "slot": [0, 0, 960, 1100], "props": {"before": "before", "after": "after", "labelA": "vibecoded", "labelB": "unslopped", "fx": 0.2, "fy": 0.3, "tag": "the repo's own example"},
   "ev": [{"at": "data.", "op": "ring", "x": 0.58, "y": 0.36, "rx": 0.16, "ry": 0.06}, {"at": "Watch", "op": "ring", "x": 0.74, "y": 0.2, "rx": 0.27, "ry": 0.055}, {"at": "glow,", "op": "reveal"}]},
  {"type": "callout", "slot": [0, 0, 960, 1100], "props": {"text": "same data", "from": [0.72, 0.9], "to": [0.55, 0.62], "bend": 70, "rot": 0.05}, "ev": [{"at": "same#2", "op": "show"}]}])

scene("s6", "fix", "// 06 · install", "stack", [
  K([0, 0, 960, 270], [{"t": "ONE LINE", "role": "keyword", "size": 130}, {"t": "step 3 of 4", "role": "note"}], [PART("one", 0), PART("Claude", 1)]),
  {"type": "code", "at": "Install", "slot": [0, 290, 960, 470], "props": {"title": "terminal", "size": 38, "lines": ["claude plugin install unslop", "  --marketplace heydamir/unslop"]}, "ev": [{"at": "Install", "op": "line", "i": 0}, {"at": "line", "op": "line", "i": 1}]}], key=["install", "one"])

scene("s6b", "fix", "// 07 · run it", "left", [
  {"type": "chat", "slot": [0, 0, 960, 700], "props": {"title": "claude code", "h": 580, "messages": [{"from": "user", "text": "/unslop this dashboard"}, {"from": "ai", "text": "Audit, then a direction, then nine passes. Ready to edit?"}]}, "ev": [{"at": "slash", "op": "msg", "i": 0}, {"at": "point", "op": "msg", "i": 1}]}], key=["slash", "screen"])

scene("s7", "fix", "// 08 · where it runs", "hero", [
  K([0, 0, 960, 300], [{"t": "Works", "role": "support", "size": 70}, {"t": "anywhere", "role": "keyword", "size": 112}], [PART("works", 0), PART("also", 1)]),
  {"type": "tiles", "slot": [0, 340, 960, 680], "props": {"cols": 2, "ghost": True, "items": [{"t": "Claude Code", "logo": "claude"}, {"t": "Codex", "icon": "terminal"}, {"t": "Antigravity", "logo": "google"}, {"t": "Any live link", "icon": "link"}]},
   "ev": [{"at": "works", "op": "pop", "i": 0}, {"at": "Codex", "op": "pop", "i": 1}, {"at": "Antigravity,", "op": "pop", "i": 2}, {"at": "live", "op": "pop", "i": 3}]}])

scene("s8", "fix", "// 09 · story video", "stack", [
  {"type": "phone", "slot": [20, 0, 420, 880], "rot": -3, "props": {"src": "frames", "caption": "story video"}, "ev": []},
  {"type": "notify", "at": "short", "slot": [450, 150, 510, 420], "props": {"items": [{"icon": "clock", "title": "10 seconds", "text": "your screen, cleaning itself up"}, {"icon": "send", "title": "Ready to post", "text": "tap to share", "actions": ["Post", "Later"], "tap": 0}]},
   "ev": [{"at": "ready", "op": "pop", "i": 1}, {"at": "post.", "op": "tap", "i": 1}]}], key=["video"])

scene("s9", "catch", "// 10 · the catch", "hero", [
  K([0, 0, 960, 200], [{"t": "The catch", "role": "headline", "size": 120}], [PART("catch:", 0)]),
  {"type": "table", "slot": [0, 220, 960, 560], "props": {"head": ["", "unslop"], "rows": [{"k": "How it looks", "v": "fixed", "ok": True}, {"k": "What it does", "v": "untouched", "ok": False}, {"k": "Your files", "v": "asks first", "ok": True}]},
   "ev": [{"at": "fixes", "op": "row", "i": 0}, {"at": "not", "op": "row", "i": 1}, {"at": "asks", "op": "row", "i": 2}]},
  {"type": "notify", "slot": [0, 800, 960, 250], "props": {"items": [{"icon": "pencil", "title": "Edit 3 files?", "text": "unslop wants to change your UI", "actions": ["Allow", "Not yet"], "tap": 0}]}, "ev": [{"at": "before", "op": "pop", "i": 0}, {"at": "anything.", "op": "tap", "i": 0}]}], key=["catch", "fixes", "asks"])

scene("s10", "catch", "// 11 · license", "stack", [
  K([0, 0, 960, 400], [{"t": "CC BY 4.0", "role": "headline", "size": 150}, {"t": "free to remix, with credit", "role": "note"}], [PART("license", 0), PART("remix", 1)]),
  {"type": "profile", "slot": [0, 450, 960, 300], "props": {"avatar": "avatar", "name": "Damir Sokolovsky", "handle": "@heydamir"}, "ev": [{"at": "credit", "op": "credit"}]}], key=["license", "credit"])

scene("s11", "catch", "// 12 · your turn", "close", [
  K([0, 0, 960, 690], [{"t": "Star it.", "role": "keyword", "size": 104}, {"t": "Run it.", "role": "headline", "size": 104}, {"t": "Tell me.", "role": "keyword", "size": 104, "style": "box"}, {"t": "which slop sign do you hate most?", "role": "note", "size": 34, "accent": True}], [PART("Star", 0), PART("run", 1), PART("tell", 2), PART("which", 3)], gap=18)], key=["tell"], gap=1.1)

sb = {"style": "host", "theme": "cream", "palette": "ember", "hostLook": "ravi", "direct": True, "voice": {"name": "am_michael", "speed": 1.3}, "music": {"mixkit": 732, "start": 0}, "sections": ["hook", "audit", "fix", "catch"],
      "pronounce": {"unslop": "un slop", "vibecoded": "vibe coded", "CC": "C C", "Antigravity": "anti gravity", "Sokolovsky": "Sokolovski"},
      "assets": {"avatar": "assets/avatar.png", "before": "assets/before.png", "after": "assets/after.png", "frames": "assets/frames.png"},
      "claims": [r["stars"], r["age_days"], 9, 25000], "scenes": S}
json.dump(sb, open(here / "storyboard.json", "w"), indent=1)
print(len(S), "scenes written")

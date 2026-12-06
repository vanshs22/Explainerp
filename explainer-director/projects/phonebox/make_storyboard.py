#!/usr/bin/env python3
"""storyboard.json for the PhoneBox reel (test film for the V4 system: white theme, ocean accent, Ravi, real README screenshots)."""
import json, pathlib
r = json.load(open(pathlib.Path(__file__).parent / "research.json"))
S = []
def scene(id, sec, label, say, blocks, **kw): S.append({"id": id, "sec": sec, "label": label, "say": say, "blocks": blocks, **kw})
SH = lambda src, ev, slot=(0, 0, 960, 560), **p: {"type": "shot", "slot": list(slot), "props": {"src": src, **p}, "ev": ev}
CH = lambda items, ev, slot, size=54: {"type": "chips", "slot": list(slot), "props": {"size": size, "items": items}, "ev": ev}
scene("s1", "hook", "// 00 · the idea", "An old Android phone becomes a free desk panel, and nearly twelve thousand people starred it.", [
  SH("hero", [{"at": "desk", "op": "zoom", "z": 1.35, "fx": 0.5, "fy": 0.45}], tag="example layouts with demo data", badge="Old phone, *new* panel", slot=(0, 0, 960, 660)),
  CH([{"t": "free", "icon": "badge-check"}, {"t": "11.9k stars", "icon": "star"}], [{"at": "free", "op": "pop", "i": 0}, {"at": "twelve", "op": "pop", "i": 1}], (0, 700, 960, 180))], key=["old", "free"])
scene("s2", "hook", "// 01 · the repo", "What is it? PhoneBox, MIT licensed, and only twenty seven days old.", [
  {"type": "repo", "slot": "main", "props": {"avatar": "avatar", "owner": r["owner"], "name": "phonebox", "desc": "Turn an old Android phone into a desk panel for your computer.", "stars": r["stars"], "forks": r["forks"], "lang": r["language"], "license": "MIT", "age": f'{r["age_days"]} days old', "rate": r["stars_per_day"]},
   "ev": [{"at": "PhoneBox,", "op": "stars", "dur": 3.0}, {"at": "licensed,", "op": "ring"}, {"at": "twenty", "op": "rate"}]}], key=["PhoneBox", "MIT"])
scene("s3", "show", "// 02 · live stats", "A small desktop agent feeds it live PC stats, music, weather, and a big clock.", [
  SH("home", [{"at": "stats,", "op": "zoom", "z": 1.7, "fx": 0.2, "fy": 0.85}, {"at": "music,", "op": "zoom", "z": 1.6, "fx": 0.85, "fy": 0.25}, {"at": "clock.", "op": "zoom", "z": 1.5, "fx": 0.0, "fy": 0.2}], tag="demo data", badge="*Live* stats", slot=(0, 0, 960, 660)),
  CH([{"t": "PC stats", "icon": "cpu"}, {"t": "music", "icon": "music"}, {"t": "weather", "icon": "cloud-sun"}], [{"at": "stats,", "op": "pop", "i": 0}, {"at": "music,", "op": "pop", "i": 1}, {"at": "weather,", "op": "pop", "i": 2}], (0, 700, 960, 180), 48)], key=["stats", "music"], **{"in": "dots"})
scene("s4", "show", "// 03 · AI quotas", "It also tracks your Claude and Codex quotas, with reset times and burn rate forecasts.", [
  SH("ai", [{"at": "Claude", "op": "zoom", "z": 1.6, "fx": 0.22, "fy": 0.45}, {"at": "Codex", "op": "zoom", "z": 1.6, "fx": 0.78, "fy": 0.45}, {"at": "reset", "op": "zoom", "z": 1.9, "fx": 0.5, "fy": 0.8}], badge="Your *AI* quotas", tag="demo data", slot=(0, 0, 960, 660)),
  CH([{"t": "reset times", "icon": "clock"}, {"t": "burn rate forecast", "icon": "flame"}], [{"at": "reset", "op": "pop", "i": 0}, {"at": "burn", "op": "pop", "i": 1}], (0, 700, 960, 180), 52)], key=["Claude", "Codex"])
scene("s5", "show", "// 04 · touch deck", "Touch controls turn it into a deck: app shortcuts, macros, media keys, and OBS.", [
  SH("deck", [{"at": "controls", "op": "zoom", "z": 1.15, "fx": 0.5, "fy": 0.5}, {"at": "deck:", "op": "zoom", "z": 1.3, "fx": 0.7, "fy": 0.5}, {"at": "shortcuts,", "op": "zoom", "z": 1.5, "fx": 0.3, "fy": 0.3}, {"at": "media", "op": "zoom", "z": 1.5, "fx": 0.3, "fy": 0.75}], tag="demo data", badge="A *touch* deck", slot=(0, 0, 960, 660)),
  CH([{"t": "shortcuts", "icon": "keyboard"}, {"t": "macros", "icon": "zap"}, {"t": "OBS", "icon": "video"}], [{"at": "shortcuts,", "op": "pop", "i": 0}, {"at": "macros,", "op": "pop", "i": 1}, {"at": "OBS.", "op": "pop", "i": 2}], (0, 700, 960, 180), 48)], key=["deck", "OBS"], **{"in": "push"})
scene("s6", "show", "// 05 · the editor", "You build each page in a browser editor, with one hundred fifty widgets and thirty one templates.", [
  SH("editor", [{"at": "hundred", "op": "zoom", "z": 1.5, "fx": 0.3, "fy": 0.6}, {"at": "templates.", "op": "zoom", "z": 1.35, "fx": 0.6, "fy": 0.3}], slot=(0, 0, 960, 640), badge="*150* widgets", tag="the layout editor"),
  CH([{"t": "browser editor", "icon": "layout-dashboard"}, {"t": "31 templates", "icon": "layout-template"}], [{"at": "browser", "op": "pop", "i": 0}, {"at": "thirty", "op": "pop", "i": 1}], (0, 700, 960, 180), 50)], key=["hundred", "thirty"], **{"in": "wipe"})
scene("s7", "setup", "// 06 · setup", "Setup is one line. Paste it, plug in the phone, and it can install the app for you.", [
  {"type": "hero", "slot": [0, 0, 960, 200], "props": {"lines": ["*One* line"], "size": 130, "badge": 1}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  {"type": "code", "slot": [0, 250, 960, 420], "props": {"title": "terminal", "size": 30, "lines": ["curl -fsSL .../phonebox/main/setup.sh | bash", "# or on Windows:", "irm .../phonebox/main/setup.ps1 | iex"]},
   "ev": [{"at": "Setup", "op": "line", "i": 0}, {"at": "Paste", "op": "line", "i": 1}, {"at": "install", "op": "line", "i": 2}]}], key=["line", "install"], **{"in": "dots"})
scene("s8", "setup", "// 07 · where it runs", "It runs on Windows, Linux and macOS, and the phone only needs Android five or newer.", [
  {"type": "hero", "slot": [0, 0, 960, 190], "props": {"lines": ["Runs *everywhere*"], "size": 104}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  {"type": "tiles", "slot": [0, 230, 960, 650], "props": {"cols": 2, "ghost": True, "items": [{"t": "Windows", "icon": "app-window"}, {"t": "Linux", "logo": "linux"}, {"t": "macOS", "logo": "apple"}, {"t": "Android 5+", "logo": "android"}]},
   "ev": [{"at": "Windows,", "op": "pop", "i": 0}, {"at": "Linux", "op": "pop", "i": 1}, {"at": "macOS,", "op": "pop", "i": 2}, {"at": "Android", "op": "pop", "i": 3}]}], key=["Windows", "Android"])
scene("s9", "catch", "// 08 · the catch", "The catch: Windows builds are unsigned, so SmartScreen may warn you.", [
  {"type": "hero", "slot": [0, 0, 960, 260], "props": {"lines": ["The *catch*"], "size": 130}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  CH([{"t": "Windows builds unsigned", "icon": "shield"}, {"t": "SmartScreen may warn", "icon": "triangle-alert"}], [{"at": "unsigned,", "op": "pop", "i": 0}, {"at": "warn", "op": "pop", "i": 1}], (0, 300, 960, 330), 52)], key=["unsigned", "SmartScreen"], **{"in": "wipe"})
scene("s9b", "catch", "// 09 · and ios", "And the iOS app is experimental, with no releases yet.", [
  {"type": "hero", "slot": [0, 0, 960, 260], "props": {"lines": ["And *iOS*"], "size": 130}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  CH([{"t": "iOS app: experimental", "icon": "smartphone"}, {"t": "no releases yet", "icon": "clock"}], [{"at": "iOS", "op": "pop", "i": 0}, {"at": "releases", "op": "pop", "i": 1}], (0, 300, 960, 330), 58)], key=["experimental", "releases"])
scene("s10", "catch", "// 10 · free for real", "No root, no account, no cloud. It's MIT, so you can fork it.", [
  {"type": "hero", "slot": [0, 0, 960, 300], "props": {"lines": ["*No* root", "*No* cloud"], "size": 120}, "ev": [{"at": "root,", "op": "line", "i": 0}, {"at": "cloud.", "op": "line", "i": 1}]},
  CH([{"t": "no account needed", "icon": "user"}, {"t": "MIT: fork it", "icon": "git-branch"}], [{"at": "account,", "op": "pop", "i": 0}, {"at": "fork", "op": "pop", "i": 1}], (0, 380, 960, 330), 58)], key=["root", "fork"])
scene("s11", "catch", "// 11 · your turn", "Dig out that old phone, give it a star, and tell me what you would put on it.", [
  CH([{"t": "Star it", "icon": "star"}], [{"at": "star,", "op": "pop", "i": 0}], (0, 0, 960, 190), 70),
  {"type": "cta", "slot": [0, 230, 960, 650], "at": "tell", "props": {"kicker": "// your turn", "text": "What would you put on your old phone?", "type": "my build status"}, "ev": [{"at": "me", "op": "type"}]}], gap=1.1, key=["old", "star"])
sb = {"style": "host", "theme": "white", "palette": "ocean", "hostLook": "ravi", "voice": {"name": "am_michael", "speed": 1.22}, "music": {"mixkit": 732, "start": 6},
      "sections": ["hook", "show", "setup", "catch"], "pronounce": {"MIT": "M I T", "PhoneBox": "Phone Box", "OBS": "O B S", "macOS": "mac O S", "SmartScreen": "Smart Screen"},
      "assets": {"avatar": "assets/avatar.png", "hero": "assets/hero.png", "home": "assets/readme0.png", "ai": "assets/s_ai.png", "deck": "assets/s_deck.png", "editor": "assets/s_settings-editor.png"},
      "claims": [r["stars"], r["age_days"], 150, 31], "scenes": S}
json.dump(sb, open(pathlib.Path(__file__).parent / "storyboard.json", "w"), indent=1); print(len(S), "scenes written")

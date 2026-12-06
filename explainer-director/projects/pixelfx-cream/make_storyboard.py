#!/usr/bin/env python3
"""Generates storyboard.json for the pixelfx film (kept as code so the scenes stay readable and diffable)."""
import json, pathlib
r = json.load(open(pathlib.Path(__file__).parent / "research.json"))
S = []
def scene(id, sec, label, say, blocks, **kw): S.append({"id": id, "sec": sec, "label": label, "say": say, "blocks": blocks, **kw})
scene("s1", "hook", "// 00 · the hook", "Two hundred forty four pixel effects for your games, all drawn by code, and all free.", [
  {"type": "stat", "slot": [0, 0, 960, 300], "props": {"label": "// pixel effects", "value": 244, "dur": 1.5}, "ev": [{"at": "start", "op": "count"}]},
  {"type": "clip", "slot": [0, 330, 960, 550], "props": {"src": "montage", "tag": "real effects from the repo"}}], key=["free", "code"])
scene("s2", "hook", "// 01 · the repo", "It's called pixelfx, and it hit ten thousand stars in just thirty three days.", [
  {"type": "repo", "slot": "main", "props": {"avatar": "avatar", "owner": r["owner"], "name": "pixelfx", "desc": "244 pixel art effects, every one a small piece of code.", "stars": r["stars"], "forks": r["forks"], "lang": r["language"], "license": r["license"], "rate": r["stars_per_day"], "age": f"{r['age_days']} days old"},
   "ev": [{"at": "called", "op": "stars", "dur": 3.0}, {"at": "stars", "op": "ring"}, {"at": "thirty", "op": "rate"}]}], key=["pixelfx"])
scene("s3", "what", "// 02 · what is in it", "Fire, ice, lightning, explosions, magic, even weather: twenty one categories.", [
  {"type": "tiles", "slot": [0, 0, 960, 640], "props": {"cols": 3, "items": [{"t": "Fire", "icon": "flame", "n": 12}, {"t": "Ice", "icon": "snowflake", "n": 10}, {"t": "Lightning", "icon": "zap", "n": 11}, {"t": "Explosions", "icon": "bomb", "n": 12}, {"t": "Magic", "icon": "sparkles", "n": 12}, {"t": "Weather", "icon": "cloud-rain", "n": 12}]},
   "ev": [{"at": "Fire,", "op": "pop", "i": 0}, {"at": "ice,", "op": "pop", "i": 1}, {"at": "lightning,", "op": "pop", "i": 2}, {"at": "explosions,", "op": "pop", "i": 3}, {"at": "magic,", "op": "pop", "i": 4}, {"at": "weather:", "op": "pop", "i": 5}]},
  {"type": "hero", "slot": [0, 670, 960, 210], "at": "twenty", "props": {"lines": ["*21* categories"], "size": 96}, "ev": [{"at": "twenty", "op": "line", "i": 0}]}], **{"in": "dots"})
scene("s4", "what", "// 03 · real code", "Normally you draw a fire like this frame by frame. Here, it is a few lines of code.", [
  {"type": "clip", "slot": "main", "props": {"src": "torch", "scale": 1.2, "tag": "fire/torch · the repo's own code"}}], key=["code", "frame"])
scene("s5", "what", "// 04 · recolor", "Want it blue? Hand it a new palette, and the same fire burns blue.", [
  {"type": "clip", "slot": [0, 0, 470, 540], "props": {"src": "torch", "scale": 0.8, "tag": "default"}},
  {"type": "clip", "slot": [490, 0, 470, 540], "at": "blue", "props": {"src": "torch_blue", "scale": 0.8, "tag": "new palette"}},
  {"type": "code", "slot": [0, 570, 960, 310], "at": "palette,", "props": {"title": "palette", "size": 34, "lines": ["{ palette: [\"#102\", \"#215\", \"#43a\",", "            \"#8cf\", \"#cff\", \"#fff\"] }"]}, "ev": [{"at": "palette,", "op": "line", "i": 0}, {"at": "palette,", "op": "line", "i": 1}]}], key=["blue", "palette"])
scene("s6", "how", "// 05 · use one", "Dropping one into a browser game takes a handful of lines.", [
  {"type": "code", "slot": [0, 0, 960, 480], "props": {"title": "my-game.js", "size": 29, "lines": ["import { createFx } from \"pixelfx\";", "import * as nova from", "  \"pixelfx/fx/ice/frost-nova\";", "const fx = createFx(nova,", "  { x: 160, y: 140 });", "fx.update(dt);   // every frame", "fx.draw(frame, \"front\");"]},
   "ev": [{"at": "Dropping", "op": "line", "i": 0}, {"at": "one", "op": "line", "i": 1}, {"at": "one", "op": "line", "i": 2}, {"at": "browser", "op": "line", "i": 3}, {"at": "browser", "op": "line", "i": 4}, {"at": "handful", "op": "line", "i": 5}, {"at": "lines.", "op": "line", "i": 6}, {"at": "handful", "op": "hl", "i": 5}, {"at": "lines.", "op": "hl", "i": 6}]},
  {"type": "clip", "slot": [0, 500, 960, 380], "at": "handful", "props": {"src": "frost", "crop": [0, 90, 864, 330], "tag": "ice/frost-nova"}}], **{"in": "push"})
scene("s7", "how", "// 06 · other engines", "Another engine? Export a sprite sheet for Godot, Unity, GameMaker, or Bevy.", [
  {"type": "hero", "slot": [0, 0, 960, 190], "props": {"lines": ["Export a *sprite sheet*"], "size": 84}, "ev": [{"at": "Export", "op": "line", "i": 0}]},
  {"type": "tiles", "slot": [0, 230, 960, 650], "props": {"cols": 2, "ghost": True, "items": [{"t": "Godot", "logo": "godot"}, {"t": "Unity", "logo": "unity"}, {"t": "GameMaker", "logo": "gamemaker"}, {"t": "Bevy", "logo": "bevy"}]},
   "ev": [{"at": "Godot,", "op": "pop", "i": 0}, {"at": "Unity,", "op": "pop", "i": 1}, {"at": "GameMaker,", "op": "pop", "i": 2}, {"at": "Bevy.", "op": "pop", "i": 3}]}])
scene("s8", "how", "// 07 · acting", "My favorite part is the acting: the hero winds up, the hit freezes, the target reels.", [
  {"type": "clip", "slot": [0, 0, 960, 480], "props": {"src": "fireball", "crop": [30, 150, 520, 290], "offset": -1.5, "tag": "moves/fireball-throw"}},
  {"type": "chips", "slot": [0, 520, 960, 360], "props": {"size": 46, "items": [{"t": "wind-up", "icon": "timer"}, {"t": "freeze", "icon": "pause"}, {"t": "recover", "icon": "undo-2"}]},
   "ev": [{"at": "winds", "op": "pop", "i": 0}, {"at": "freezes,", "op": "pop", "i": 1}, {"at": "reels.", "op": "pop", "i": 2}]}], key=["acting"])
scene("s9", "how", "// 08 · moves", "Sixty one effects come with a character, and twelve moves chain them into combos.", [
  {"type": "stat", "slot": [0, 0, 960, 360], "props": {"label": "// effects with a character", "value": 61, "dur": 1.2, "sub": "+ 12 full moves"}, "ev": [{"at": "Sixty", "op": "count"}]},
  {"type": "clip", "slot": [0, 390, 960, 490], "props": {"src": "sword", "crop": [60, 110, 540, 300], "tag": "moves/sword-combo"}}])
scene("s10", "how", "// 09 · the skill", "There's even a Claude Code skill that makes new ones: draft, render, look, refine.", [
  {"type": "flow", "slot": "main", "props": {"title": "// the Claude Code skill", "ghost": True, "loop": "repeat", "nodes": [{"t": "Draft", "icon": "pencil-ruler"}, {"t": "Render", "icon": "image"}, {"t": "Look", "icon": "eye"}, {"t": "Refine", "icon": "wand-sparkles"}]},
   "ev": [{"at": "draft,", "op": "node", "i": 0}, {"at": "render,", "op": "node", "i": 1}, {"at": "look,", "op": "node", "i": 2}, {"at": "refine.", "op": "node", "i": 3}, {"at": "refine.", "op": "loop"}]}])
scene("s11", "catch", "// 10 · the catch", "The catch: the acted-out hero is a stock dummy, so bring your own character.", [
  {"type": "hero", "slot": [0, 0, 960, 330], "props": {"lines": ["The *catch*"], "size": 120}, "ev": [{"at": "start", "op": "line", "i": 0}]},
  {"type": "chips", "slot": [0, 380, 960, 400], "props": {"size": 60, "items": [{"t": "stock dummy hero", "icon": "user"}, {"t": "swap in your own", "icon": "swords"}]}, "ev": [{"at": "stock", "op": "pop", "i": 0}, {"at": "bring", "op": "pop", "i": 1}]}], tone="white", **{"in": "wipe"})
scene("s12", "catch", "// 11 · your turn", "Star it, try the blue fire, and tell me which pixel effect you'd add first.", [
  {"type": "chips", "slot": [0, 0, 960, 190], "props": {"size": 70, "items": [{"t": "Star it", "icon": "star"}]}, "ev": [{"at": "Star", "op": "pop", "i": 0}]},
  {"type": "cta", "slot": [0, 230, 960, 650], "at": "tell", "props": {"kicker": "// your turn", "text": "Which pixel effect would you add first?", "type": "a poison cloud"}, "ev": [{"at": "me", "op": "type"}]}], gap=1.1, tone="white")
sb = {"style": "host", "theme": "black", "palette": "violet", "hostLook": "leo", "voice": {"name": "am_michael", "speed": 1.3}, "sections": ["hook", "what", "how", "catch"], "pronounce": {"pixelfx": "pixel F X"},
      "assets": {"avatar": "assets/avatar.png", "montage": "assets/montage.mp4", "torch": "assets/torch.mp4", "torch_blue": "assets/torch_blue.mp4", "fireball": "assets/fireball.mp4", "sword": "assets/sword.mp4", "frost": "assets/frost.mp4", "explosion": "assets/explosion.mp4", "lightning": "assets/lightning.mp4"},
      "claims": [244, 21, 61, 12, 10, 11, 160, 140, 1314, r["stars"], r["age_days"], r["stars_per_day"]], "scenes": S}
json.dump(sb, open(pathlib.Path(__file__).parent / "storyboard.json", "w"), indent=1)
print(len(S), "scenes written")

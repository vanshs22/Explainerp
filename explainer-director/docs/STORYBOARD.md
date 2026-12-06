# storyboard.json

```json
{ "style":"host|board", "theme":"white|black", "accent":"#2F6BFF", "hostLook":"kai|mira",
  "voice":{"name":"am_michael","speed":1.25}, "sections":["hook","what"],
  "assets":{"avatar":"assets/avatar.png"},
  "scenes":[ { "id":"s1", "sec":"hook", "label":"// 00 · the hook", "say":"spoken text, also the caption",
      "in":"dots|flash", "tone":"white|black", "key":["word"], "punch":["word"], "host":[["start","think"],["Four","count4"]],
      "gap":0.3, "blocks":[ { "type":"repo", "slot":"main", "props":{}, "ev":[{"at":"forty","op":"stars","dur":3.3}] } ] } ] }
```
Voice: one TTS call per scene; `speed` 1.2-1.25 gives ~3.1 words/s. `say` is spoken AND shown, so write it as it is spoken.

**Word references** (`at`, `until`, `punch`): `"word"` first occurrence, `"word#2"` second, `"s4:word"` in another scene, `"start"`, `"end"`, `"+0.5"` seconds after scene start, or a number. Punctuation and case are ignored. An unknown word stops the build and prints the scene's words.

Icons: any lucide icon name (2,487) and any simple-icons brand (3,476) via `icon`/`logo` (`engine/icons.mjs`). Top level: `palette` (ember ocean forest violet amber rose teal), `pronounce` {"pixelfx": "pixel F X"} (voice only), `claims` [numbers the script may quote]. Scene `in`: `dots | push | wipe | flash`; scene `tone`: `white|black` flips the board. Block `at`/`until` take word refs; `"start"` in scene 1 means before frame 0.
`punch` (camera thrust) exists but is OFF by default and the linter allows 4 per film; prefer a card state change.

**Block**: `slot` is `main | upper | lower | top | bottom` or `[x,y,w,h]` inside the stage (960 x 880). `span:N` keeps the block for N scenes (events can then point into later scenes with `s5:word`). `at`/`until` override its life. Persisting blocks do not re-enter: they change state.

| block | props | ops (`ev.op`) |
|---|---|---|
| hero | lines[] (`*accent*` = serif italic + pen underline), size, sub | `line` i |
| repo | avatar, owner, name, desc, stars, forks, lang, license, rate | `stars` (dur), `free`, `ring`, `rate` |
| stat | label, value, from, dur, prefix, suffix, dec, compact, sub | `count`, `ring` |
| steps | items[{title,sub,icon}] | `step` i |
| shot | src (asset key), tag, badge (`*1* · Study` title above the window) | `zoom` {fx,fy,z}, `ring` {x,y,rx,ry}, `cursor` {x,y} (image-relative 0..1) |
| terminal | lines[{t,k:cmd/out/ok/dim/bar,dur}] | `line` i |
| checklist | title, items[{t,bad}], meter{label,pct} | `check` i, `meter` |
| versus | left/right {title,col:accent/good/bad/muted,items[]} | `left`, `right`, `li` i, `ri` i |
| chips | items[] (strings or {t,icon}), size | `pop` i |
| chart | title, bars[{l,v}], total (unit word), dur | `grow` |
| clip | src (asset key of an .mp4/.gif), scale, crop [sx,sy,sw,sh], tag, offset | none (plays from the block start, loops) |
| code | title, size, lines[] | `line` i (types in), `hl` i (lights a line) |
| tiles | items[{t, icon or logo, n}], cols | `pop` i |
| flow | title, nodes[{t,icon,sub}], loop | `node` i, `loop` |
| stamp | text, color good/bad/accent, tilt, size | `slam` |
| avatars | files[] (asset keys), label | none (staggered) |
| hub | center, img, nodes[] | `node` i |
| cta | kicker, text, type | none (types by itself) |

Every op also plays its sound (`compile.mjs` SFX map). `tools/render.mjs` refuses unknown block types, `compile.mjs` refuses unknown words.

# V5 direction layer: how a film is directed

Turn it on with `"direct": true` in `storyboard.json`. Without it, the V4 behaviour is unchanged (the new arms and expressions still render, the old gesture planner still decides).

## What decides what
| decision | who | where |
|---|---|---|
| what each scene shows (devices, props, the words events fire on) | the author (`make_storyboard.py`) | `projects/<n>/make_storyboard.py` |
| composition of each scene: `comp` = stack, hero, left, close, full, statement | the author | `engine/theme.mjs` `COMPS` |
| transition between scenes (zoom through, whip pan, iris, dots, wipe; none when one object continues) | the director, unless `in` is set | `direct.mjs planScenes` |
| entrance style per block (pop, rise, drop, swing, zoom, wipe, float), never the same one three times in a row | the director, unless `enter` is set | `motion.mjs`, `direct.mjs` |
| camera move per scene (push, pull, drift) toward the scene's focus | the director, unless `cam` is set | `frame.mjs` |
| beats of each sentence, what each means, the emotion, the gesture, what he points at, where he looks | the director | `direct.mjs direct()` |
| the body: IK arms, 11 hand shapes, props, lean, shrug, head turn, 14 expressions | the rig | `rig.mjs`, `ravi.mjs` |

`direction.json` (written by the critic export) lists every beat with its kind, expression and gesture, plus the anchors it aimed at.

## Beat kinds and what they trigger (`direct.mjs`)
question (curious, think), fun (laughing), big number (surprised, wow, point at the number), frustration, negation (serious, skeptical, stop, together), look (curious, magnify), instruction (point at the code), cta (present, thumbs), positive (happy, thumbs, spread), intro (excited, both hands), explain (rotating open-palm variants). A comma list of 3 to 5 short items is counted on the fingers; longer lists get three pointing beats. Gesture starts are at least 2.3 s apart outside a counting run, and a gesture name is not reused within the last four.

## Authoring blocks
- `comp` (scene): sets the stage rectangle and where Ravi stands. `left` mirrors him. `full` sends him out of frame. `statement` turns the paper into the accent colour and uses white type.
- `rot` (deg), `over` (draw above the host), `float`, `enter`, `exit`, `move: [{at, slot|rect, rot, dur}]` (the same block tweens to a new slot: a shared-element transition).
- New devices (`engine/devices2.mjs`): `collage`, `timeline`, `progress`, `magnify`, `kinetic`, `chat`, `phone`, `notify`, `table`, `callout`, `profile`. Ops and props are the first lines of each device.
- `kinetic` parts have roles: headline (slam), support (mask rise), keyword (accent box wipe), note (typed mono), number (counter). A part fires on `{"op":"part","i":n}` events.

## Rules the code keeps
Hands rest at least a third of the time; counting runs excepted, two gestures never start closer than 1.8 s; the body, head, face and gaze move continuously (idle sway, breathing, blinks, weight shift), so a still hand is not a frozen character.

## V6: from a script to a film (both styles)
`projects/<n>/script.json` holds the spoken lines and the choices: `style` ("host" or "board"), `preset` ("auto" or a name in `engine/style.mjs`), assets, `commands`, `chat`, research. Then:
```
node tools/autoboard.mjs projects/<n>     # -> storyboard.json + direction.v1.json (what each scene is, which concept won, the alternatives)
python tools/voice.py projects/<n>        # -> narration + timing.json (or reuse a timing.json for the same lines)
node tools/lint.mjs projects/<n>
tools/build.sh projects/<n> --skip-voice --force --no-critic   # render, mix, mux
python tools/critic/critic.py projects/<n> --all               # includes the direction and render stages for sb.direct films
```
A plain (board) film uses the same planner, devices and motion; only the stage rectangles (`COMPS_BOARD`), the caption zone (bottom) and the missing host differ. Style presets: cream_editorial, dark_editorial, colourful_host, minimal_product; `auditStyle` checks every text/fill pair the engine draws. To force a concept for a scene, set `"pattern": "<id>"` on it in `script.json` (ids are the keys of `PATTERNS` in `engine/concepts.mjs`).
Approval: a passing score is not an approval. A person watches `final.mp4`, then writes `review/approved.json` with `approved_by` and the sha1 of `final.mp4`; the report says NOT HUMAN-APPROVED until then, and goes stale if the video changes.

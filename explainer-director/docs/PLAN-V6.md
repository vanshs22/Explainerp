# PLAN V6: audit of V5, architecture, and what this branch builds

Branch `feature/explainer-director-v6`, from `7db330d` (V5). Baseline = `projects/unslop5` (V5 cream host film, 60 s, critics 95.6). I looked at its contact sheets, dense strips (transitions, counting gesture) and stills of every scene. I cannot listen to audio in this environment: voice, music and sfx are unverified by ear.

## 1. Audit of V5
| area | implemented and visibly working | partial | built but not visibly effective | missing |
|---|---|---|---|---|
| Character | two arms, 11 hand shapes, 14 expressions, lean/shrug/turn, gaze at arriving cards, count 1-5, mirrored and peeking placements | pointing aims the hand, not the fingertip; no contact; props (magnifier, card) written but never rendered in a film | `shrug`, `surprised`, `frustrated` read as "hands up"; head turn is a small skew | finger articulation, object holding, grabbing, pushing, facepalm, anticipation / follow-through as phases, blending of two expressions |
| Direction | beats, emotion, gesture rotation, transitions with a budget, entrance variety, camera per scene | `direct.mjs` reads words, not meaning; visual concept per scene is hand-authored | | script to storyboard; concept alternatives; a schema independent of the renderer; continuity of objects across scenes |
| Composition | six host comps, colour block, mirrored host | comps exist only for the host style; a plain (board) film still uses the V4 stack and the V5 clock card collides with its captions | | layers with depth, parallax, split screen, product showcase |
| Motion graphics | spring entrances by role, 11 devices, kinetic roles | UI devices are mostly static inside their frame | | draw-on, assemble, morph, path text |
| Camera | push, pull, drift toward a focus | all moves are scale changes | | pan, tilt, depth, rack focus |
| Style | cream, white, black themes; WCAG-derived text colours | no style presets, no automatic choice of theme or accent for a topic | | dark / colourful / product presets as data |
| Critics | script, storyboard, frames (OCR), voice, motion (pixel diffs), direction (plan and rig data) | the direction critic never looks at pixels, so it scored 96.8 while two scenes were half empty; visual review is self-written and can go stale | | rendered-output character and narrative critics, human approval gate |

What should be extended: `rig.mjs` G (data), `direct.mjs`, `compile.mjs` comps, `devices2.mjs`, the critics. What needs architecture change: a concept layer between the script and the storyboard (new), comps per style (new), a critic that reads the video (new).

## 2. Architecture added in this branch
```
script.json (say lines, style, assets, research)
  -> engine/style.mjs     style preset + palette chosen for the topic, every text/fill pair checked against WCAG
  -> engine/concepts.mjs  narrative analysis -> 15 visual patterns scored per scene (clarity, relevance, evidence, continuity, cost) -> scene direction (schema scene-direction/1)
  -> tools/autoboard.mjs  scene direction -> storyboard.json (blocks laid out from the comp's stage size, so it works for host and plain films)
  -> V5 pipeline          voice, compile (direct.mjs: transitions, entrances, camera, acting), render, mix
  -> critics              + render_critic.py (reads the rendered video) + human approval gate
```
The scene direction (`direction.v1.json`) lists what happens (beat, concept, objects, comp, camera, text hierarchy, transition, assets, alternatives with scores). The engine decides how. No model API is needed at runtime; the coding agent can overwrite any scene in `script.json` (`"pattern": "..."`).

## 3. Scope of this branch (and what is not done)
Built: plain-style compositions and caption zone parity, style presets and contrast audit, the concept planner and autoboard, a rendered-output critic, a human approval gate, regression tests, two new films (host cream, plain dark) from the same script.
Not built (listed in the roadmap, deliberately): voice presets and a listening pass, finger-level hand articulation and grabbing, a depth renderer for true orbit / tilt, physical demonstrations and metaphors (funnel, domino), environments with moving particles, narrative critic beyond text coverage. Each is documented in `docs/ROADMAP-V6.md` with the smallest upgrade that would deliver it.

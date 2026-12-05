---
name: explainer-director
description: Make a short vertical explainer video (30-60 s, 1080x1920) from a topic or a script, on a CPU-only machine with no browser and no paid API. A director chooses the look, a visual idea for every scene, motion, camera, captions, music and sound effects; an animated presenter (Ravi) or a plain film are both available, light or dark. Two human gates (storyboard, final), natural-language edits that re-render only what changed, and critics that measure the rendered video and audio. Use for "explain X as a short video", "make a reel about this GitHub repo", "turn this script into a video", "change the font / colour / music of the video".
---

# Explainer director

One engine, two kinds of film, two settings that never depend on each other.

| setting | values | meaning |
|---|---|---|
| presentation | `host` / `plain` | Ravi, a rigged presenter who gestures on the right words, or a board-only film |
| background | `light` / `dark` / `auto` | cream paper or a dark board. `auto` decides from the subject, never from host/plain |

Everything else is decided by the director: palette, font pair, grade, lighting, the visual idea per scene, composition, camera, entrances, transitions, captions, music, sound effects.

## Setup (once, about 1 minute)
```
tools/setup.sh && source tools/env.sh       # python venv, node deps, Kokoro voice model (0.4 GB download)
node tests/run.mjs                           # 60+ checks, no GPU, about 20 s
```
Needs python3 (3.10+), node 18+, curl. `tools/env.sh` exports `$PY`, `$FFMPEG`, `$KOKORO_DIR`. Source it in every shell.

## The workflow
```
node tools/produce.mjs init <name> --presentation host|plain --background light|dark|auto --topic "..." --script lines.txt
node tools/produce.mjs plan <name>                  voice, audio plan, storyboard, contact sheet      => GATE 1
node tools/produce.mjs approve-storyboard <name>    only after the user has looked at preview/contact.jpg
node tools/produce.mjs render <name>                scene-level parallel render, mix, critics, automatic fixes, a new version   => GATE 2
node tools/produce.mjs edit <name> "<what to change>"       or:  edit <name> --ops ops.json
node tools/produce.mjs versions|compare|revert <name> ...
node tools/produce.mjs approve-final <name> --by "<person>"   only a person. A critic pass is never an approval.
```
Projects live in `projects/<name>/`. `lines.txt` is one sentence per line; `script.json` (see `projects/v7-host-light/script.json`) adds assets, commands, a chat, pronunciations, a voice.

### What the agent must do at each step
1. **Write the script** (below). Do not invent facts. For a repository, run `python3 tools/research.py repo owner/name projects/<name>` first: it writes `research.json` and real pictures to `assets/`.
2. **After `plan`**: open `preview/contact.jpg` and `preview/storyboard.md`; tell the user what each scene shows and why. Wait for approval. Never run `approve-storyboard` for the user.
3. **After `render`**: open `review/frames_sheet_*.jpg`, write `review/visual.json` (0-10 per scene for composition, hierarchy, polish, one honest note each, plus the current `storyboard_sha1`), then run `render` again so the critics see it. The render critic scores 0 on a stale review.
4. **Report**: scores per stage, what you looked at, what is weak. Say the film is not approved.
5. **Edits**: `edit` takes plain language ("At 00:12 make the title bigger", "Change the font throughout the video", "Use original composed music", "The transition at 00:42 is too abrupt", "Remove the overlay at 00:15", "Make Ravi look more surprised at 00:08"). If the parser cannot map it, it says so; write structured ops yourself (`engine/schemas.mjs`, `edit-op/1`) and pass `--ops`. Check the frames after every edit.

## Script rules (these are what the director and the critics read)
- 6-15 scenes, one sentence each, 8-16 words, about 3.0-3.5 words per second, 30-60 s. No greeting; the first sentence is the promise.
- Write numbers as digits when the number should appear on screen ("26 degrees"). Spoken form is handled by the voice.
- Structure that turns into pictures: a **cause and its effect** ("A, so B" / "A because B" / "A, which B") becomes a two-step flow; **three or more things in a row** become tiles; **a number of 10 or more** becomes a big counter; **named things** (yeast, fridge, money, brain) become icon cards from the 355-word lexicon (`engine/lexicon.mjs`); **A instead of / versus / while B** becomes two panels; **steps** ("first, then, finally") become a flow; a repository's real stars, age and licence become real cards.
- A sentence with no picturable word and no number falls back to large typography. If most scenes do, rewrite the script with concrete things.
- Two kinds of film, detected from `research.json`: a **promo** (a real repository or product: needs proof, an honest catch, a call to action, real screenshots) and an **explainer** (teaches an idea: needs a hook, a chain of cause and effect, pictures). The critics judge each by its own rubric.

## What is rendered
19+ visual patterns scored per scene (`engine/concepts.mjs`): repo card, counters, tiles, flows, charts, hub, versus, lens over a screenshot, before/after slider, terminal, chat, phone (a lit 3D slab the host picks up), table, profile, statement with a morphing shape, icon cards, cause and effect. Depth planes with a parallax camera and soft shadows (`engine/depth.mjs`), 3D slab on a CPU rasteriser (`engine/solid.mjs`), shape morphing (`engine/shapes.mjs`).
Ravi (`engine/ravi.mjs`, `engine/rig.mjs`): phoneme lip-sync from the voice model, gesture phases (anticipation, stroke, overshoot, hold, recovery), three-joint fingers, expression blends, gaze, holding an object.
Audio (`tools/audio_plan.mjs`, `tools/mix.py`): music from the measured library or composed (`tools/compose.py`), per-scene energy, ducking under the voice, one effect per visual event from CC0 packs (`assets/sfx*`, catalogue in `assets/sfx3/catalog.json`; add more with `tools/sfx_import.py kit|openverse`).

## Critics (`tools/critic/critic.py <proj> --all`)
Stages: script, storyboard, frames (OCR), voice (Whisper), motion, direction, render (pixels), audio (stems), engagement. Pass: every stage >= 75, overall >= 85, no blocker. Findings carry a time, scene, evidence, root cause and the module to change (`review/*_findings.json`); `tools/autofix.mjs` applies the safe fixes (audio masking, effect gain). Read `docs/CRITICS.md`. Never loosen a threshold to pass; fix the film or say why a measure is wrong.

## Honest limits (tell the user)
- The voice is Kokoro TTS: clear, synthetic. Nobody listened to the composed music or the imported effects in the authoring sandbox; they are measured, not heard. A person should listen before publishing.
- No Three.js: headless GL is not available, so 3D is a CPU rasteriser for slabs, not a mesh renderer. Depth elsewhere is 2.5D.
- Ravi is a vector character: no 3D head turns, no jaw or tongue. His hand closes over a held object but fingers do not wrap individually.
- The icon lexicon covers common nouns; an uncommon subject falls back to typography. Add words to `engine/lexicon.mjs` (a test checks every icon exists).
- The edit parser is rule based. Edits that touch the host's acting re-render a few scenes; style edits (font, colour, background) re-render all of them.
- Automatic fixes beyond audio are unit-tested, not exercised on real findings. The motion critic's event-sync check can read a line that is already drawing as a late event.
- Visual reviews are written by the coding agent, not a person. Scores of 8 mean good, not perfect.
- Music: the plan composes its own bed (`tools/compose.py`) unless stock tracks are present. Stock tracks (Mixkit) are not redistributable: fetch with `python3 tools/music.py fetch <id>`, then `python3 tools/music_index.py` to measure them; the plan then prefers a track that scores 0.42 or better.
- A script with few concrete things and no numbers or sequences uses few device types (a demo about sourdough used three); the critics report it as low variety. Write more concrete things and steps.

## Files
`engine/` draw and direction code, `tools/` pipeline, critics and importers, `fonts/`, `assets/` (CC0 effects), `docs/` (V7.md is the workflow reference, CRITICS.md, STORYBOARD.md, DIRECTOR.md, HOST.md), `examples/` (a script with no repository: `sourdough.txt`), `projects/` (two benchmark films with their reviews), `LICENSES.md`.

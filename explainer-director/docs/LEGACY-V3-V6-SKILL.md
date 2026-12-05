---
name: explainer-director
description: Direct and render short vertical explainer videos in two styles, BOARD (white or black board, no host, infographic cards) and HOST (the same board plus a rigged animated presenter who gestures on the right words). Use for "explain this GitHub repo / tool / topic" shorts. Researches real facts and pictures, writes the script, voices it locally, anchors every visual to a spoken word, renders, then measures its own output against numbers taken from 15 reference videos. No paid API, no browser.
---

# Explainer director

Two styles, one engine. Pick one per film; both come in a white or a black board.

| style | stage | captions | host | when |
|---|---|---|---|---|
| `board` | big, 1130 px tall | bottom, serif-italic keyword | none | repos, tool lists, money, "how it works" where the cards carry the story |
| `host` | 880 px tall | top, keyword in an accent pill | rigged presenter, bottom right | tutorials, "here is why this matters", anything that needs a human reaction |

`theme`: `white` (paper + dots) or `black`. One accent colour per film (`accent`); a scene may flip `tone` to the other board as a section change. Look and numbers behind every choice: `docs/REFERENCE-ANALYSIS.md`. Read it once.

## Setup (once)
```
tools/setup.sh && source tools/env.sh      # venv, node deps, Kokoro voice model (about 3 min)
```
Needs python3, node 18+. The voice model must be the v1.1-release file (duration output); setup downloads it. `FFMPEG`, `PY`, `KOKORO_DIR` come from `tools/env.sh`.

## The loop (the critics gate it; do not skip the looking)
```
1 research   python3 tools/research.py trending --days 30            # pick a viral repo, or the user names one
             python3 tools/research.py repo owner/name projects/<name>   # research.json + assets/ (avatar, OG card, README images, weekly commits)
             run the repo's own demo/tools when it has them (pixelfx: node tools/render.mjs fire/torch --mp4) -> real clips as assets
2 script     write 12-15 scenes of one sentence each (see "Script"); `pronounce` respells brand words for the voice only
3 storyboard projects/<name>/storyboard.json (docs/STORYBOARD.md); a generator script keeps it readable (projects/pixelfx/make_storyboard.py)
4 PRE gate   python tools/critic/critic.py projects/<name> --pre      # script + storyboard scores, ranked fixes, BEFORE any render
5 build      tools/build.sh projects/<name> --scale 0.5               # voice -> PRE gate -> render -> mix -> mux -> POST critics
6 LOOK       open projects/<name>/review/frames_sheet_*.jpg, write review/visual.json (docs/CRITICS.md), pull full-size frames of the scenes you doubt
7 POST gate  python tools/critic/critic.py projects/<name> --post     # frames (OCR) + voice (whisper) + motion; read review/report.md
8 fix        edit storyboard/engine for the top item of the fix list, go to 4. Repeat until the gate passes AND the frames look right.
9 final      tools/build.sh projects/<name> --skip-voice              # full 1080x1920, 3-sample motion blur, about 5 min; critics run again
```
Pass = every stage >= 75, overall >= 85, no blocker (`docs/CRITICS.md`). Never hand over a film whose last report is a FAIL or whose `visual.json` is older than the last visual change.

## Script (what the references do)
- First word at 0.00 s, no greeting. The promise is on screen in frame 0: a number, a rule-break, "9 repos", "10x faster".
- Formula that repeats in the 15 references: `[big promise] -> [what it is, with one hard number] -> [N steps / items, 5-9 s each: name, problem, proof, FREE tag] -> [the catch, honestly] -> [one-line CTA that echoes the hook]`.
- 3.0-3.9 words/s (TTS speed 1.2-1.25 gives 3.1), one idea per sentence, sentences 8-16 words. Numbers are written as they are spoken in `say` ("forty seven thousand"); the digits live on the card.
- Every claim has a source in `research.json` (API field or README line). The catch is never skipped (early alpha, needs your own agent, licence limits). If it cannot be shown real, label the card "illustrated".

## Directing rules (lint.mjs or qa.py measures each one)
1. **Calm.** One new thing at a time. No camera thrusts, no bouncing pop-ups: entrances are a 0.24 s fade and 16 px rise. Weighted overlay appearances <= 14 per 10 s (calm films sit at 7-11), no burst of 3+ inside 1.2 s, <= 3 stamps, <= 4 punches (default 0).
2. **One sentence = one scene = one persistent card that changes state** on spoken words (`ev` with `at`). Counters count up and land on the spoken number (`dur`), a pen ring marks it once.
3. **Real evidence beats drawings.** README screenshots in `shot` blocks with `zoom`, `cursor`, one `ring`; zoom until text is >= 30 px on a phone. Real numbers carry their source in `research.json`.
4. **Sync.** Word and phoneme times come from the TTS model itself (v1.1 Kokoro), so they are exact. Visuals fire 80 ms before their word (`LEAD`), captions 70 ms before. Run `sync_probe.py`: median word-start error must be within +-35 ms.
5. **Host**: `"hostLook": "leo"` (default; hand-drawn body, our face, see docs/HOST.md). Hands rest unless there is a reason. Gesture planner: count N on "One, Two...", point when the card rings/clicks something, thumbs on "free", stop on a warning, think on a question, wow on "thousand/million", present to the viewer at the end. At most one per 2.4 s; rise 0.5-0.6 s, hold on the word, return 0.6 s. Override with `"host":[["word","gesture"]]`. Never invent a gesture to fill silence.
6. **Mouth**: visemes from the model's phonemes, scaled by loudness. Lint checks lag <= 1 frame and mouth shut in silence.
7. **Captions**: 2-4 words per chunk, break on punctuation, fade in (no pop), keyword in the pill / serif accent.
8. **Section changes**: halftone dot wipe (`"in":"dots"`) or a `tone` flip; `flash` is loud, use rarely.
9. **Sound**: voice -14 LUFS, pad -27 dB ducked under speech, one soft SFX per visual event.
10. Check both boards and read `docs/IMPROVEMENT-PLAN.md` before promising features.

## Device library (`engine/devices.mjs`; ops and props in `docs/STORYBOARD.md`)
`clip` real animated pictures (mp4/gif frames, pixel art stays crisp, `crop`) · `code` window with typed lines and a lit line · `tiles` icon/logo tiles with counts · `flow` vertical steps with a return loop · `chart` bars of real numbers · `hero` kinetic title with pen underline on accent words · `repo` real avatar, counting stars/forks, FREE chip, rate pill, pen ring · `stat` counter · `steps` N cards, active one lights · `shot` real screenshot window with zoom, cursor, rings · `terminal` typed commands, progress bar · `checklist` ticks + similarity meter · `versus` two columns, items reveal on words · `chips` pop one by one · `stamp` slam · `avatars` contributor photos · `hub` hub-and-spoke · `cta` comment box typing then Posted.
Icons: all 2,487 lucide icons by name (`flame`, `shield-check`...), brand logos from simple-icons by name (`rust`, `godot`, `github`). Need a new picture? Add one function to `devices.mjs` (draw with `S.lt`, `S.ev`, `S.p`), nothing else changes.

## The measured gates
`tools/lint.mjs` (before rendering) and `tools/qa.py` (after). qa: host events/10 s >= 6, median gap <= 1.2 s, max gap <= 3.2 s, longest still <= 1.2 s; board >= 5, <= 1.5, <= 3.5, <= 1.4 (calm on purpose: the first version's tighter limits could only be met with camera thrusts). Both: >= 80 % of sound cues land within 0.25 s of a visual change, 2.9-3.9 words/s, loudness -16..-12 LUFS, true peak <= -1 dB, stage never empty > 0.6 s, frame 0 has content. The thresholds come from the reference measurements, not taste.

## What this does not do (say so to the user)
- The voice is Kokoro TTS: clear but synthetic; nobody has listened to it in the authoring sandbox, only measured it. Swap `voice.name` (am_michael, am_puck, af_heart, bm_george...) after a listen. The file must be the v1.1-release `kokoro-v1.0.onnx` (duration output); the older one has no timings and `voice.py` refuses it.
- Hands are simplified vector hands (5 independent fingers, no wrist roll in 3D). Faces do not turn more than a few degrees. Lip-sync is phoneme driven (9 mouth shapes), but there is no tongue and no jaw rotation.
- No live browser: evidence = API data, README images, GitHub's OG card. A faithful page capture needs Chrome on glibc >= 2.35 (this sandbox has 2.34).
- Music is generated (pad, soft kick/hat, bass), not a produced track; UI sounds are real CC0 recordings (Kenney). Replace `music()` in `mix.py` with a licensed file if wanted.
- The visual review is done by the agent looking at frames; a human may disagree. Scores of 8 mean good, not perfect.
- `shot` coordinates for rings are image-relative guesses; open the frame and move them until the ring sits on the thing.

Watch a finished film: `tools/watch/` (/watch skill, local engine) then `docs/WATCH-REVIEW-pixelfx.md` shows how to turn it into fixes.
Files: `docs/PLAN-V3.md` (gap analysis + tools adopted), `docs/CRITICS.md`, `engine/` draw code · `tools/` pipeline · `docs/` references · `projects/craft-anything` (host, white) and `projects/craft-board` (board, black), same script (first generation, no critics); `projects/pixelfx` (host, black board, violet palette) is the reference: it passed the critic gates, see its `review/`.

## V5 direction layer
`"direct": true` in the storyboard turns on `engine/direct.mjs` (transitions, entrances, camera, acting) and the `comp` presets; see `docs/DIRECTOR.md`. The `direction` critic stage (`tools/critic/direction_critic.py`) gates it.

## V6: two film styles from one script
`script.json` + `tools/autoboard.mjs` (see docs/DIRECTOR.md). `"style": "host"` gives Ravi and the host compositions; `"style": "board"` gives a plain explainer with the same overlays, motion and director. `"preset": "auto"` picks cream, dark, colourful or product colours for the topic and checks contrast. Run `node tests/run.mjs` before and after engine changes. A score is not an approval: a human watches the film and writes `review/approved.json`.

## V7 workflow (two gates)
`tools/produce.mjs init / plan / approve-storyboard / render / edit / approve-final` (docs/V7.md). Presentation (host or plain) and background (light, dark, auto) are independent settings in `project.json`; the director picks everything else. Gate 1 is the storyboard contact sheet, gate 2 the finished film. After a render, change anything in plain language with `edit`; only the affected scenes render again, and every render is a version that can be compared or reverted. Only `approve-final --by "<name>"` marks a film approved.

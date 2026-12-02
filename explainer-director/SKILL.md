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
Needs python3, node 18+. `FFMPEG`, `PY`, `KOKORO_DIR` come from `tools/env.sh`.

## The loop (do not skip steps, do not skip the looking)
```
1 research   python3 tools/research.py trending --days 30          # pick a viral repo, or the user names one
             python3 tools/research.py repo owner/name projects/<name>   # research.json + assets/ (avatar, OG card, README images, contributors)
2 script     write 10-14 scenes of one sentence each (see "Script")
3 storyboard projects/<name>/storyboard.json   (schema: docs/STORYBOARD.md; working example: projects/craft-anything)
4 build      tools/build.sh projects/<name> --scale 0.5     # voice -> render -> mix -> final.mp4, about 25 s
5 measure    $PY tools/qa.py projects/<name>                # FAIL lines are bugs, fix them
6 look       open qa_sheet_*.jpg, then pull full-size frames (ffmpeg -ss T -frames:v 1) of every scene and read them
7 fix        edit storyboard / engine, go to 4. Stop only when qa passes AND the frames look right.
8 final      tools/build.sh projects/<name>   (full 1080x1920, about 90 s)
```
Never show the user a film you have not looked at frame by frame. Files written by a command are visible to the next tool call, not to a parallel one.

## Script (what the references do)
- First word at 0.00 s, no greeting. The promise is on screen in frame 0: a number, a rule-break, "9 repos", "10x faster".
- Formula that repeats in the 15 references: `[big promise] -> [what it is, with one hard number] -> [N steps / items, 5-9 s each: name, problem, proof, FREE tag] -> [the catch, honestly] -> [one-line CTA that echoes the hook]`.
- 3.0-3.9 words/s (TTS speed 1.2-1.25 gives 3.1), one idea per sentence, sentences 8-16 words. Numbers are written as they are spoken in `say` ("forty seven thousand"); the digits live on the card.
- Every claim has a source in `research.json` (API field or README line). The catch is never skipped (early alpha, needs your own agent, licence limits). If it cannot be shown real, label the card "illustrated".

## Directing rules (each one is measured by `qa.py` or visible in the frames)
1. **One sentence = one scene = one persistent card that changes state.** Cards enter, then change on spoken words (`ev` with an `at` word), they do not cut away. 3-6 events per card.
2. **Every number counts up** and ends on the spoken word (`dur` on the event). Circle it with a pen ring after.
3. **Real evidence beats drawings.** README screenshots go in `shot` blocks with `zoom`, `cursor`, `ring` events at the words that name the thing. Zoom until the text is readable on a phone (>= 30 px at 1080 wide).
4. **A visual change every 0.6-0.8 s (host) or 1.0 s (board).** The compiler fills any gap > 0.95 s with a camera punch on the nearest word, but a punch is the fallback, not the design: add a real event instead.
5. **Section changes** use a halftone dot wipe (`"in":"dots"`), a flash (`"in":"flash"`), or a `tone` flip. Within a section, cards swap with the built-in 7-frame blur-scale-overshoot.
6. **Captions**: 2-4 words per chunk, break on punctuation, keyword in the pill/serif accent. Keywords are the words your events anchor to plus `key`.
7. **Host** (style `host`): gestures come from the words (`docs/HOST.md`): count1..5 on "one, two...", `point` toward the card on "this/repo", `thumbs` on "free/open source", `stop` on "but/alpha", `think` on a question, `wow` on big numbers. Override per scene with `"host":[["word","gesture"]]`. The host never covers the card or the caption.
8. **Sound**: voice -14 LUFS, music bed -27 dB ducked under speech, one generated SFX per visual event on its word (`tools/mix.py`).
9. Check both board colours and, if the film will be re-cut for landscape, the 16:9 crop of the stage (the stage is centred, so it survives).

## Device library (`engine/devices.mjs`; ops and props in `docs/STORYBOARD.md`)
`hero` kinetic title with pen underline on accent words · `repo` real avatar, counting stars/forks, FREE chip, rate pill, pen ring · `stat` counter · `steps` N cards, active one lights · `shot` real screenshot window with zoom, cursor, rings · `terminal` typed commands, progress bar · `checklist` ticks + similarity meter · `versus` two columns, items reveal on words · `chips` pop one by one · `stamp` slam · `avatars` contributor photos · `hub` hub-and-spoke · `cta` comment box typing then Posted.
Need a new picture? Add one function to `devices.mjs` (draw with `S.lt`, `S.ev`, `S.p`), nothing else changes.

## The measured gate (`tools/qa.py`)
host: events/10 s >= 8, median gap <= 0.9 s, max gap <= 2.6 s, longest still <= 0.8 s. board: >= 6, <= 1.2, <= 3.0, <= 1.2. Both: >= 80 % of sound cues land within 0.25 s of a visual change, 2.9-3.9 words/s, loudness -16..-12 LUFS, true peak <= -1 dB, stage never empty > 0.6 s, frame 0 has content. The thresholds come from the reference measurements, not taste.

## What this does not do (say so to the user)
- The voice is Kokoro TTS: clear but synthetic; nobody has listened to it in the authoring sandbox, only measured it. Swap `voice.name` (am_michael, am_puck, af_heart, bm_george...) after a listen.
- Hands are simplified vector hands (5 independent fingers, no wrist roll in 3D). Faces do not turn more than a few degrees. Lip-sync is loudness + brightness driven, not phoneme driven.
- No live browser: evidence = API data, README images, GitHub's OG card. A faithful page capture needs Chrome on glibc >= 2.35 (this sandbox has 2.34).
- Music is a generated pad, not a produced track. Replace `music()` in `mix.py` with a licensed file if wanted.
- `shot` coordinates for rings are image-relative guesses; open the frame and move them until the ring sits on the thing.

Files: `engine/` draw code · `tools/` pipeline · `docs/` references · `projects/craft-anything` (host, white) and `projects/craft-board` (board, black), same script, both with `final.mp4` and QA sheets.

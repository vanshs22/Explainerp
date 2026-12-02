# How to make these videos better: plan

Where the quality comes from, in the order it pays off. **Now** = shipped in this version. S/M/L = effort.

## 1. Timing and sync (viewers feel this first)
- **Now**: word and phoneme times come from the TTS model's own duration output (no speech recogniser). Measured: word starts land within 2 ms median of the real acoustic onset (`tools/sync_probe.py`); audio in the mp4 is +5 ms vs the source; visuals lead their word by 80 ms (viewers notice video late by > 45 ms, not early by up to 125 ms); mouth looks up the phoneme 35 ms ahead.
- Next (S): automated check on the finished mp4: detect the audio onset of every anchored word and the first changed frame of its visual, report the lag per event.

## 2. Motion discipline (the "too many pop-ups" problem)
- **Now**: no auto camera punches, no overshoot bounce, entrances 0.24 s with a 16 px rise, captions fade only, stamps are capped, `tools/lint.mjs` counts overlay appearances (weighted), bursts, stamps, punches and dead stretches before rendering.
- Next (M): a per-scene "one new thing at a time" rule in the linter (two overlays may not enter inside 0.8 s unless the narrator is enumerating); shared-element transitions (the hero title shrinks into the next card instead of a swap).

## 3. Host / character
- **Now**: gestures are planned events (rise -> hold on the word -> return), one per >= 2.4 s, each with a reason (count, pointer to what the card circles, "free", warning, question, big number, viewer address). Hands rest 57 %+ of the time. Arms use IK with a fixed elbow side (no flips). No speed-of-voice jitter. Lint measures zig-zag reversals, wrist speed, hands-at-rest, lip-sync lag and mouth-open-in-silence.
- **Now**: lip-sync from phonemes: closed (m b p), teeth-on-lip (f v), round (o u w), spread (i e), open (a), teeth (s z sh), scaled by loudness; the beard is cut away around the mouth so it reads.
- Next (M): eye saccades and a head turn toward the card on `point`; a pinch and an OK hand; torso lean on emphasis; second look (`mira`) QA pass; reaction shots (host shrinks to a corner while a full-screen proof plays).
- Later (L): replace the vector rig by a licensed 2D skeleton character (Rive/Spine) for richer hands and turns; the planner and the viseme timeline already output generic cues.

## 4. Research and evidence (what makes a viewer trust it)
- **Now**: GitHub API facts with the fetch date, README screenshots (zoom + cursor + ring on the exact thing), real avatars, weekly commit chart from `stats/commit_activity`, licence from the API.
- Next (S): README feature extraction -> a draft storyboard (headings -> scenes, install block -> terminal block); star-history chart when a `GITHUB_TOKEN` can read stargazers (code is in `research.py`, needs the token); issue/PR counts and last release.
- Next (M): real browser captures of the repo page and the live demo (needs Chrome on glibc >= 2.35; Playwright adapter); a licence check of every image before use; a "claims table" (claim, value, source, date) printed beside the storyboard.
- Later: Hacker News / Reddit / X mentions as social proof; competitor comparison with real numbers.

## 5. Script
- Next (S): hook library from the references (promise + number in the first 8 words); write 3 hooks, keep the one with a number and a rule-break; a lint for reading level and words per sentence; numbers spelled as spoken are already enforced by `say`.
- Next (S): the catch is mandatory (early alpha, needs an agent, licence limits): lint warns if the last third has no caveat.

## 6. Voice and sound
- Next (S): `tools/voice_preview.py` renders one sentence in 6 voices so a human picks by ear (nobody has listened to the authoring output yet).
- Next (M): emphasis through punctuation and capitalisation rules; a pause budget (0.3 s at section changes only); optional adapter for a cloud voice that returns word timestamps.
- Next (M): replace the generated pad by a licensed track, ducked 10 dB under speech; a short riser into each dots transition; 3 variants per SFX so repeats do not sound mechanical.

## 7. Props and devices
- **Now**: 16 line icons (laptop, window, terminal, server, globe, code, search, check, shield, bolt, play...), bar chart, steps with icons, chips with icons, shot badge.
- Next (M): `code` window with syntax colouring for the README snippet; terminal replay of the install commands; before/after slider; flow diagram with animated arrows; tilted card stack for "N repos".

## 8. QA that sees
- **Now**: `lint.mjs` (direction), `qa.py` (measured video + audio), `sync_probe.py` (sync), `host_preview.mjs` (every gesture on one sheet).
- Next (S): OCR every frame (tesseract) to prove each text is readable at phone size and nothing is clipped; platform safe zones (top 12 %, bottom 20 % for reel UI) as a lint.
- Next (M): a rubric pass by a second model looking at the contact sheet, with the rubric from `docs/REFERENCE-ANALYSIS.md`.

## 9. Packaging
- Next (S): thumbnail from the best frame, title + description + hashtags from `research.json`, `.srt` from `timing.json`, a 16:9 re-cut using the same storyboard.

## Process (every video)
research -> script (user approves) -> storyboard stills (user approves) -> `lint` -> build -> `qa` + `sync_probe` -> look at frames -> final. Stop and ask when a claim has no source.

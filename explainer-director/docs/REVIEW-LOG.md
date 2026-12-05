# Review log: the test film (storytold/craft-anything, 47,096 stars, 32 days old on 2026-12-02)

Each round = build, `qa.py`, read the 1 fps contact sheets, pull full-size frames, fix the cause in the engine (not the symptom in the storyboard).

| round | found (measured or seen) | fixed |
|---|---|---|
| 1 | Host "present" pose crossed its arms; same pose for 20 s; glyphs ★ ⑂ ✓ ✕ drew as black boxes (fonts lack them); host cropped at the frame edge and covering the card tag | IK elbow now prefers outward; cue director with priorities (number/manual > word rule > cycle) and 1.3 s refresh; drawn star/tick/cross marks; host scale 0.8 |
| 2 | qa: 7.8 events/10 s (need 8), max gap 5.0 s, longest still 1.4 s; stars card sat at 0 for 3 s before counting; frame 0 empty | more word-anchored events (cursor, zoom, ring, per-item reveals); `dur` on the star count so it lands on "thousand"; first scene is on screen at t=0 |
| 3 | idle stretches where nothing moved | `compile.mjs` self-heal: any gap > 0.95 s gets a camera punch on the nearest word |
| 4 | dark scene: host nearly invisible, stamp low contrast; tail frames after the last word showed scene 1 captions; versus text overflowed its card; repo card text overlapped its chips; two-line captions touched the top bar | black board lifts accent and host outfit; scene index clamp; wrapped text; card geometry; caption offset |
| 5 | loudness -16.8 then peak -0.0 dB (single-pass loudnorm + AAC overshoot) | two-pass loudnorm to -14 LUFS, TP -2, safety limiter: -15.5 LUFS, -1.8 dB |
| 6 | board style (no host) failed motion gates because the host had been supplying most of the motion | board thresholds taken from the board-only references; stronger punch (7 %) |

Final (host, white): events/10 s 14.9, median gap 0.63 s, max gap 1.6 s, longest still 0.57 s, sfx synced 100 %, 3.16 words/s, -15.5 LUFS, -1.8 dB TP, all `ok`.
Final (board, black): 13.8, all gates `ok`; two quiet stretches (1.3-3.9 s, 37.1-39.2 s) remain under the board limit and are the next thing to enrich.

Open issues seen but not fixed: README screenshots are dark and small, so rings need hand placement; the `repo` card is the only block with real counting data; the host's 'explain' pose reads slightly like a shrug at thumbnail size; nobody listened to the audio.


## Round 7 (user review of the first film): five complaints, five root causes
| complaint | measured cause | fix |
|---|---|---|
| "a little delay in captions and pop-ups" | word times came from a speech recogniser (base.en): p90 error 250 ms; visuals also eased in over 0.16-0.3 s; the mp4 audio was fine (+5 ms) | word/phoneme times from the TTS model's own duration output (median error +2 ms after a 30 ms bias fix); visuals lead the word by 80 ms (ITU-R BT.1359: late video is noticed above 45 ms, early video up to 125 ms); entrance 0.24 s, alpha full in 0.1 s |
| "constant pop-up like a thrust, distracting" | 11 camera punches (auto-filled every gap > 0.95 s), 4 bursts of 3+ overlays inside 1.2 s, 2.4x slam stamps, bouncy entrances, per-word caption pops, and a QA gate that rewarded it | auto-punch removed (0 by default), overshoot 5 % -> 1.5 %, stamp 2.4x -> 1.3x, captions fade only, hook chips removed, step headers merged into the screenshot block, weighted overlay budget in `lint.mjs`, QA gates re-based |
| "irrelevant hand movements, zig-zag hands" | a cue cycle changed pose every 1.3 s regardless of meaning; hands lifted with loudness (+-26 px jitter); spring overshoot; elbow candidate flipped as wrists moved; peak wrist speed 3,485 px/s | planned gestures only (10 in 59 s, each with a reason), min-jerk arm curves, fixed-handed IK, no beat jitter; lint: 0 zig-zag reversals, peak 2,200 px/s, hands at rest 57 % |
| "not proper lip sync" | mouth opening = loudness only (flapping), correlation 0.35, 2 frames late | phoneme visemes from the model, 35 ms look-ahead, loudness as gain only; lint: lag 1 frame, mouth open in silence 2 %; beard cut-out so lips are visible |
| "make a plan, improve all" | - | `docs/IMPROVEMENT-PLAN.md`; shipped now: commit chart (real weekly commits), 16 icons, shot badge, `lint.mjs`, `sync_probe.py` |
Honest limits after round 7: lip-sync correlation with loudness is 0.39 (visemes are not loudness, so this is expected, but I have not compared against a human-animated reference); gestures have not been judged by a human eye beyond stills; nobody listened to the voice.

## Round 8: critics, second topic (patch-gg/pixelfx)
| found by | what | fix |
|---|---|---|
| motion critic (event sync) | every event in scene 1 fired 0.45 s early: a frame-0 helper shifted the local clock of the first scene's blocks | the offset now only advances the entrance animation; `"start"` in scene 1 resolves to -0.35 s |
| script critic | "every one" is heard as "everyone", "pixel art effects" as "pixel artifacts" | reworded the hook; `pronounce` respells "pixelfx" for the voice |
| whisper | heard "pixelfx" as "pixels" | respelled "pixel F X" for the voice only |
| storyboard critic | 3 bursts of overlays at scene starts, dead air in the CTA, 3 identical transitions, numbers spoken but not on a card, tone flip back to black with no transition | blocks delayed to their words, CTA typing on "me", varied transitions (dots, push, wipe), age on the repo card, tone kept white to the end |
| frames critic (OCR) | clipped code line, tag text cut, labels under 30 px, loop label at the frame edge | wrapped code, centred tags, larger labels, flow narrowed |
| my eyes | muzzle-like beard patch on a closed mouth; code scene half empty; fireball clip mostly black | patch only when the mouth is open; real effect clip below the code; crop |
| my eyes (final frames) | counters ghosted into smeared digits under motion blur; chips grew from a point | counters use the frame time, not sub-frame time; chips fade and rise |
Final scores: see `projects/pixelfx/review/report.md`.

## Round 9: watch review + new host (Leo)
Watched with `/watch` (local engine): fixed empty stages before logos and skill steps (ghost slots), scene text overlapping at boundaries (exits end before the boundary), the dot transition over the host (host now drawn last), one-word captions, the acting clip crop, and two script lines (who it is for; "frame by frame vs a few lines of code").
Host: user chose Leo (Open Peeps) with a face we draw. Bugs found on the way: tongue outline stroked instead of the lip (path state), the chin column notching the jawline (now: mouth over the tuft), a dissolve between poses showing two ghost bodies (now: a cut + settle), an enumeration rule firing on "Two hundred", crossed arms on a friendly question, and three times an inline `//` comment swallowing the code after it (now comments go on their own line).
Final gates: see `projects/pixelfx/review/report.md`.

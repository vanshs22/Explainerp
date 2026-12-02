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

# The critic system

One command per gate. Every critic returns 0-100 per dimension, a weight, what was measured, and a **fix that names the scene and the field**. The report ranks fixes by (weight x points lost).

```
python tools/critic/critic.py projects/<name> --pre     # script + storyboard   (before voice and render)
python tools/critic/critic.py projects/<name> --post    # frames + voice + motion (after a render)
python tools/critic/critic.py projects/<name> frames --no-render      # one stage; --no-render reuses the stills
```
`tools/build.sh` runs `--pre` before it renders (a failed gate stops the build; `--force` overrides) and `--post` after. Output: `review/report.md` (scores, ranked fixes, history), `review/scores.json`, `review/model.json` (what the critics read), `review/frames_sheet_*.jpg`.
**Pass** = every stage >= 75, overall >= 85, no blocker.

| stage | what it checks | how |
|---|---|---|
| `script` | hook (8-16 words, a number or strong word, no greeting), specificity, clarity (sentence length, reading grade, long words), structure (hook, proof, steps, catch, CTA), pacing, honesty (a caveat is a blocker; every spoken number traced to `research.json`/cards; unprovable superlatives), repetition and filler, CTA + echo of the hook, voice-ability (symbols, digits, ALLCAPS), open loops | text rules on `storyboard.json` |
| `storyboard` | coverage (every sentence a picture; every spoken number and name also on a card), mute-test proxy, overlay budget (weighted appearances/10 s, bursts, stamps, punches), device variety, real-evidence share, layout overlaps + contrast ratio, scene length, transition plan, host plan (gestures/min, hands at rest, zig-zag, lip lag), dead air, unknown devices | `compile` of the storyboard + timing (`export.mjs`) |
| `frames` | one still per scene at its settled state, full size, read with OCR (RapidOCR): text height >= 30 px, contrast >= 3:1, nothing clipped, a dominant element per frame, content balance, nothing under the host, captions visible; **plus the visual review** | OCR + image statistics; **`review/visual.json` is written by whoever LOOKS at `frames_sheet_*.jpg`** (composition, hierarchy, polish 0-10 per scene, mute test). Without it the stage has a blocker |
| `voice` | whisper (small.en) listens to the narration: word error rate vs the script and the exact mispronounced words; two-clock timing agreement; loudness (BS.1770) and peak; music-under-voice level; pitch variety (pyin); pace and pauses; effect density | faster-whisper, jiwer, pyloudnorm, librosa |
| `motion` | rhythm (visible changes/10 s, gaps, longest still), calm (background flashes outside planned transitions, punches), **event sync**: for every anchored event the first visible change inside its own rectangle vs its spoken word | frame differencing on the rendered mp4 |

## The visual review (what "LLM eyes" means)
Open `review/frames_sheet_*.jpg` (5 scenes per sheet, green boxes = OCR text, red = too small or clipped). For each scene write what you SEE: composition, hierarchy, polish (0-10). Score honestly; 8 means good, 10 means nothing to improve. Then the mute test: could a viewer follow with the sound off? Format:
```json
{"scenes": {"s1": {"composition": 8, "hierarchy": 9, "polish": 8, "notes": "..."}}, "mute_test": {"followable": true}}
```
Scenes whose mean is under 7.5 are listed with their notes as fixes. Re-render and re-look after every fix; the old `visual.json` is stale after a visual change.

## Why whisper is here
The TTS model reports its own word and phoneme times (exact, and used for sync and lips). Whisper is the **independent listener**: it catches words the voice mispronounces ("pixelfx" heard as "pixels", "every one" heard as "everyone"), checks that the two clocks agree, and can produce subtitles. It never times the film.

## Tuning the critics
Thresholds live next to each dimension (`band(value, ok_lo, ok_hi, hard_lo, hard_hi)`: 100 inside the ok band, 0 at the hard limit). They came from the 15 reference videos (`REFERENCE-ANALYSIS.md`) and from false alarms found while building (a card swap is not a flash; a screenshot's own text is not ours; whisper jitters 100 ms).

## V4 additions
- `frames` > **text overlap** (weight 8): OCR boxes that overlap by more than a sliver count as a failure.
- `motion` > **export colour tags** (weight 4): `final.mp4` must carry bt709 and tv range.
- `storyboard` contrast uses `ensure()` colours from `engine/theme.mjs` (WCAG: 4.5:1 small text, 3.6:1 large display text).

## V5: the `direction` stage (weight 18, only when `sb.direct`)
Reads `review/model.json > v5`, which the exporter builds from the rig frames and the director's plan (no pixels). Dimensions: static character (longest stretch with no gesture, expression change, glance or move; nearly still seconds), gesture variety, gesture purpose (lands on a keyword or card event; pointing gestures have an anchor), expression range, composition variety, entrance variety, transitions (kinds, spacing), clutter (blocks at once), type hierarchy (kinetic roles), style consistency.

## V6: the `render` stage (weight 16, only when `sb.direct`)
Reads the rendered `final.mp4` at 10 fps. Dimensions: opening frame has content, vertical balance of each scene (measured at the settled moment), blank frames outside planned transitions, character alive on screen (motion in the bust; still stretches), expression changes visible (the face pixels change when the director changes the expression), hand jitter (skin-colour tracking; calibrated against the rig, which has 0.2 reversals per 10 s), review currency (`visual.json` must carry the sha1 of the current `storyboard.json`). Findings with scene, time, evidence, severity, root cause and the module to change go to `review/render_findings.json`. Board films use the board references' rhythm bands in the motion stage (3.5 to 12 changes per 10 s).

## V7: `audio` and `engagement` stages (films with `sb.depth`)
`audio`: loudness and true peak, clipping, narration clarity from the stems, music and effects balance, effects in sync with their cues, ending fade, unintended silence. `engagement`: the opening moves and has events, scene-to-scene variety (image hashes), still stretches, key words backed by an event, memorable moments per 10 s, the ending holds. Findings go to `review/audio_findings.json` and `review/engagement_findings.json`; `tools/autofix.mjs` turns the safe ones into edit ops.

# Critic report: unslop6

Production status: **NOT HUMAN-APPROVED: a person must look at final.mp4 and write review/approved.json {approved_by, final_sha1}**. A passing score is not an approval.

**PASS**  overall 95.8 (A+)  stages run: script, storyboard, frames, voice, motion, direction, render  (gate: every stage >= 75, overall >= 85, no blockers)

| stage | score | grade | weakest dimension |
|---|---|---|---|
| script | 100.0 | A+ | hook (100) |
| storyboard | 93.8 | A | device variety (79) |
| frames | 90.5 | A | visual review (LLM eyes) (76) |
| voice | 96.4 | A+ | loudness (80) |
| motion | 95.1 | A+ | event sync (90) |
| direction | 96.1 | A+ | gesture purpose (84) |
| render | 100.0 | A+ | opening frame (100) |

## script  100.0

| dimension | score | weight | measured |
|---|---|---|---|
| hook | 100 | 14 | 17 words, number=yes, greeting=no |
| specificity | 100 | 10 | 4 numbers, 5 proper names, 7.0 per 100 words |
| clarity | 100 | 12 | avg 14.4 words/sentence, longest 20, reading grade 6.0, long words 1% |
| structure | 100 | 14 | missing: nothing |
| pacing | 100 | 10 | 3.12 words/s, 60 s, scene words 8-20 |
| honesty | 100 | 14 | caveat=yes, unsourced numbers: none, superlatives: none |
| repetition | 100 | 6 | 0 repeated phrases, most common opener x2, 1 filler words |
| cta + callback | 100 | 6 | cta=yes, echoes the hook=yes |
| voice-ability | 100 | 6 | risky tokens: none |
| open loops | 100 | 8 | 0 questions, 12 bridges |

## storyboard  93.8

| dimension | score | weight | measured |
|---|---|---|---|
| coverage | 100 | 14 | scenes without a picture 0; spoken numbers not on screen: none; names not on screen: s6:Code |
| mute test (text proxy) | 100 | 8 | avg 51% of spoken content words visible; weak scenes: s1, s5, s8 |
| overlay budget | 92 | 14 | 9.9 weighted appearances/10 s, 1 bursts (19.0s), 0 stamps, 0 camera punches |
| device variety | 79 | 8 | 14 device types, top share 39%, longest repeat x3 |
| real evidence | 100 | 10 | 6/13 scenes show real pictures, clips or data |
| layout + contrast | 93 | 10 | ink 14.5:1, accent-on-board 3.6:1, overlapping blocks none, outside the stage s2_1 |
| scene length | 88 | 8 | mean 4.7 s; over 6 s: s3; under 1.6 s: none |
| transitions | 90 | 7 | 7 transitions (iris, whip, wipe, zoom), 3 section changes, repeated back-to-back 0, closer than 4 s 0 |
| host | 95 | 10 | 22.0 gestures/min, rest 42%, zig-zag 0.2/10 s, peak 2912 px/s, lip lag 0 frames, 23 mouth shapes |
| anchoring + dead air | 90 | 8 | longest stretch with no card event 3.5 s (from 26.8s); first visual at 0.00 s |
| unknown devices | 100 | 5 | none |

## frames  90.5

| dimension | score | weight | measured |
|---|---|---|---|
| legibility | 100 | 14 | 0 text boxes under 30 px, 0 low-contrast boxes, OCR confidence 0.97 |
| clipping | 100 | 10 | 0 text boxes touching the frame edge:  |
| hierarchy | 100 | 10 | largest/median text height 1.54 |
| balance + space | 80 | 10 | coverage 0.66, centre offset 0.02; empty: none; crowded: s1, s2, s3, s4b, s5 |
| host vs content | 100 | 8 | 0 text boxes inside the host zone |
| text overlap | 100 | 8 | 0 pairs of text boxes overlap |
| captions visible | 100 | 6 | 0 scenes where OCR finds none of the spoken words |
| visual review (LLM eyes) | 76 | 30 | 13 scenes judged, mean 76; weak: s4, s5, s6b, s7, s8; mute test: True |

## voice  96.4

| dimension | score | weight | measured |
|---|---|---|---|
| intelligibility (whisper) | 100 | 22 | word error rate 2.7% (4 wrong, 0 missing, 1 extra); s1:'thousand'->'stars', s7:'codex'->'anti', s7:'antigravity'->'even', s10:'damir'->'you' |
| word-time agreement | 100 | 10 | whisper vs model: spread p90 168 ms (offset -53 ms, whisper runs early) |
| loudness | 80 | 14 | -17.0 LUFS integrated, sample peak -2.0 dBFS |
| music under voice | 100 | 8 | gaps are -19.2 dB vs speech |
| pitch variety | 100 | 10 | pitch spread 3.5 semitones |
| pace + pauses | 100 | 10 | rate CV 0.16, too fast none, too slow none, first sound at -0.01 s |
| effects density | 100 | 6 | 6.8 sound effects per 10 s |

## motion  95.1

| dimension | score | weight | measured |
|---|---|---|---|
| rhythm | 96 | 16 | 7.3 visible changes/10 s, median gap 1.12 s, max gap 3.6 s, longest still 0.90 s |
| calm (no thrusts) | 100 | 16 | 0 unplanned background flashes, 0 camera punches |
| event sync | 90 | 22 | 4/5 events land within -140..+80 ms of their word (median -60 ms), 0 produce no visible change |
| export colour tags | 100 | 4 | bt709 / tv range tagged |

## direction  96.1

| dimension | score | weight | measured |
|---|---|---|---|
| static character | 86 | 16 | longest stretch with no gesture / expression / glance / move 4.4 s (from 1.5 s), 10 nearly still seconds of 60 |
| gesture variety | 100 | 14 | 16 distinct of 22 gestures, top share 9%, 0 back-to-back repeats, hands: 8 two-handed |
| gesture purpose | 84 | 10 | 17/22 gestures land within 0.45 s of a keyword or card event; 2/2 pointing gestures aim at an element |
| expression range | 100 | 12 | 10 distinct expressions (curious, excited, frustrated, happy, neutral, serious, skeptical, smiling, surprised, thinking), 28 changes, 0 too-fast flips |
| composition variety | 100 | 12 | 6 compositions {'stack': 5, 'hero': 4, 'statement': 1, 'full': 1, 'left': 1, 'close': 1}, longest repeat x1, 14 device types, 0 identical scene layouts in a row |
| entrance variety | 100 | 8 | 9 entrance styles {'swing': 2, 'rise': 4, 'whipIn': 2, 'wipe': 4, 'float': 5, 'zoom': 1, 'pop': 2, 'zoomIn': 2, 'drop': 1}, longest repeat x1 |
| transitions | 100 | 8 | 7 transitions ['iris', 'whip', 'wipe', 'zoom'], 5 plain swaps, 0 closer than 2.5 s |
| clutter | 100 | 6 | at most 3 blocks on screen at once |
| type hierarchy | 100 | 6 | kinetic roles used: ['number', 'keyword', 'headline', 'support', 'note']; 9/13 scenes have a designed headline |
| style consistency | 100 | 8 | themes ['cream'], colour-block scenes 1 |

## render  100.0

| dimension | score | weight | measured |
|---|---|---|---|
| opening frame | 100 | 10 | 49.7% of the stage band has content at t=0 |
| vertical balance | 100 | 12 | 0 scenes unbalanced: none |
| blank frames | 100 | 8 | 0 unplanned or over-long flat frames |
| character alive on screen | 100 | 14 | median motion in the bust 1.623, still stretches 0.0 s in total |
| expression changes visible | 100 | 10 | 24/24 expression changes change the face pixels by > 1 grey level within 0.55 s |
| hand jitter | 100 | 8 | 9.1 back-and-forth reversals of the hands per 10 s of hand-on-screen time (46 s) |
| visual review is current | 100 | 10 | review matches the storyboard |

## Fix list (biggest gain first)

1. **[frames/visual review (LLM eyes)] 76**: fix what the notes say in: s4, s5, s6b, s7, s8. [s4] colour-block statement: headline and support line fill the width, host tiny in the corner, upper third bare [s5] full-bleed after image, host only peeks; after state shown at the settled moment [s6b] chat window is half empty and the reply has not arrived at the settled moment [s7] 'Works with' and three tiles, two with a generic sparkle icon; thin [s8] phone with one notification; right column sparse
2. **[voice/loudness] 80**: re-run tools/loud.py (build does) or lower the music/sfx gain in mix.py.
3. **[storyboard/device variety] 79**: swap one repeated device for another (versus, chart, tiles, flow, code, clip).
4. **[frames/balance + space] 80**: fill or enlarge the content in ; trim s1, s2, s3, s4b, s5.
5. **[direction/gesture purpose] 84**: move the gesture to the stressed word, or give the scene key words / events

## History

- 2026-12-05T08:03:55  91.8  {'script': 100.0, 'storyboard': 93.8, 'frames': 63.9, 'voice': 96.4, 'motion': 95.1, 'direction': 96.1, 'render': 100.0}
- 2026-12-05T08:05:24  63.9  {'frames': 63.9}
- 2026-12-05T08:16:02  95.4  {'script': 100.0, 'storyboard': 93.8, 'frames': 87.8, 'voice': 96.4, 'motion': 95.1, 'direction': 96.1, 'render': 100.0}
- 2026-12-05T08:24:29  95.8  {'script': 100.0, 'storyboard': 93.8, 'frames': 90.5, 'voice': 96.4, 'motion': 95.1, 'direction': 96.1, 'render': 100.0}
- 2026-12-05T08:33:22  95.8  {'script': 100.0, 'storyboard': 93.8, 'frames': 90.5, 'voice': 96.4, 'motion': 95.1, 'direction': 96.1, 'render': 100.0}

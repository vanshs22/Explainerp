# Critic report: v7-plain-dark

Production status: **NOT HUMAN-APPROVED: a person must look at final.mp4 and write review/approved.json {approved_by, final_sha1}**. A passing score is not an approval.

**PASS**  overall 92.5 (A)  stages run: script, storyboard, frames, voice, motion, direction, render, audio, engagement  (gate: every stage >= 75, overall >= 85, no blockers)

| stage | score | grade | weakest dimension |
|---|---|---|---|
| script | 100.0 | A+ | hook (100) |
| storyboard | 96.1 | A+ | scene length (88) |
| frames | 78.5 | C | hierarchy (42) |
| voice | 96.4 | A+ | loudness (80) |
| motion | 76.3 | C | event sync (50) |
| direction | 100.0 | A+ | direction data (100) |
| render | 100.0 | A+ | opening frame (100) |
| audio | 94.8 | A | music balance (79) |
| engagement | 94.1 | A | visual progression (74) |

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

## storyboard  96.1

| dimension | score | weight | measured |
|---|---|---|---|
| coverage | 100 | 14 | scenes without a picture 0; spoken numbers not on screen: none; names not on screen: s6:Code |
| mute test (text proxy) | 100 | 8 | avg 50% of spoken content words visible; weak scenes: s1, s5, s8 |
| overlay budget | 92 | 14 | 10.2 weighted appearances/10 s, 1 bursts (19.0s), 0 stamps, 0 camera punches |
| device variety | 94 | 8 | 16 device types, top share 35%, longest repeat x2 |
| real evidence | 100 | 10 | 6/13 scenes show real pictures, clips or data |
| layout + contrast | 100 | 10 | ink 17.5:1, accent-on-board 6.3:1, overlapping blocks none, outside the stage none |
| scene length | 88 | 8 | mean 4.7 s; over 6 s: s3; under 1.6 s: none |
| transitions | 95 | 7 | 6 transitions (dots, iris, whip, wipe, zoom), 3 section changes, repeated back-to-back 0, closer than 4 s 0 |
| anchoring + dead air | 90 | 8 | longest stretch with no card event 3.5 s (from 26.8s); first visual at 0.00 s |
| unknown devices | 100 | 5 | none |

## frames  78.5

| dimension | score | weight | measured |
|---|---|---|---|
| legibility | 50 | 14 | 9 text boxes under 30 px, 1 low-contrast boxes, OCR confidence 0.97 |
| clipping | 100 | 10 | 0 text boxes touching the frame edge:  |
| hierarchy | 42 | 10 | largest/median text height 1.21 |
| balance + space | 85 | 10 | coverage 0.58, centre offset 0.02; empty: none; crowded: s1, s2, s3, s4b |
| host vs content | 100 | 8 | 0 text boxes inside the host zone |
| text overlap | 100 | 8 | 0 pairs of text boxes overlap |
| captions visible | 100 | 6 | 0 scenes where OCR finds none of the spoken words |
| visual review (LLM eyes) | 79 | 30 | 13 scenes judged, mean 79; weak: s5, s6b, s7; mute test: True |

## voice  96.4

| dimension | score | weight | measured |
|---|---|---|---|
| intelligibility (whisper) | 100 | 22 | word error rate 2.7% (4 wrong, 0 missing, 1 extra); s1:'thousand'->'stars', s7:'codex'->'anti', s7:'antigravity'->'even', s10:'damir'->'you' |
| word-time agreement | 100 | 10 | whisper vs model: spread p90 168 ms (offset -53 ms, whisper runs early) |
| loudness | 80 | 14 | -17.0 LUFS integrated, sample peak -2.0 dBFS |
| music under voice | 100 | 8 | gaps are -16.4 dB vs speech |
| pitch variety | 100 | 10 | pitch spread 3.5 semitones |
| pace + pauses | 100 | 10 | rate CV 0.16, too fast none, too slow none, first sound at -0.01 s |
| effects density | 100 | 6 | 7.2 sound effects per 10 s |

## motion  76.3

| dimension | score | weight | measured |
|---|---|---|---|
| rhythm | 83 | 16 | 6.5 visible changes/10 s, median gap 1.00 s, max gap 5.2 s, longest still 2.33 s |
| calm (no thrusts) | 100 | 16 | 0 unplanned background flashes, 0 camera punches |
| event sync | 50 | 22 | 3/5 events land within -140..+80 ms of their word (median -76 ms), 1 produce no visible change |
| export colour tags | 100 | 4 | bt709 / tv range tagged |

## direction  100.0

| dimension | score | weight | measured |
|---|---|---|---|
| direction data | 100 | 1 | storyboard has no sb.direct: nothing to judge |

## render  100.0

| dimension | score | weight | measured |
|---|---|---|---|
| opening frame | 100 | 10 | 29.0% of the stage band has content at t=0 |
| vertical balance | 100 | 12 | 0 scenes unbalanced: none |
| blank frames | 100 | 8 | 0 unplanned or over-long flat frames |
| visual review is current | 100 | 10 | review matches the storyboard |

## audio  94.8

| dimension | score | weight | measured |
|---|---|---|---|
| loudness + true peak | 100 | 16 | -14.1 LUFS integrated, true peak -1.9 dBTP |
| clipping | 100 | 10 | 0 samples at full scale |
| narration clarity | 94 | 22 | voice is 25.2 dB above music+effects (worst 5%: 7.7 dB); 1-4 kHz band 30.1 dB |
| music balance | 79 | 12 | bed -47.0 dB under speech, -45.1 dB in pauses (ducking 1.9 dB), voice 26.4 dB above the bed |
| effects balance | 100 | 10 | effects peak -12.8 dB vs voice peak, 5.8 effects per 10 s |
| effects in sync | 89 | 10 | 23/27 planned effects sound within -50..+150 ms of their cue (median -10 ms) |
| ending | 100 | 8 | final level -27.5 dB vs before, largest jump 0.01, silent tail 0.2 s |
| no unintended gaps | 100 | 8 | 0 half-second silences inside the film |

## engagement  94.1

| dimension | score | weight | measured |
|---|---|---|---|
| opening | 100 | 22 | mean change 2.29 over the first 2 s, 4 visual events in the first 3 s |
| visual progression | 74 | 20 | mean scene-to-scene difference 19.0/64, longest run of look-alikes 1 |
| quiet or static sections | 100 | 18 | 0 stretches of 3 s with almost no change |
| key moments emphasised | 100 | 14 | 0/0 key words have a visual event within 0.45 s |
| memorable moments | 93 | 10 | 1.3 headline / number scenes per 10 s |
| ending feels complete | 100 | 16 | last 0.5 s mean change 0.01; last scene: n/a |

## Fix list (biggest gain first)

1. **[motion/event sync] 50**: check these events: s2_1:node lag -284ms, s7_0:node@39.2s.
2. **[frames/legibility] 50**: enlarge the small text: s3:MON; s3:TUE; fix contrast in: s2
3. **[frames/visual review (LLM eyes)] 79**: fix what the notes say in: s5, s6b, s7. [s5] full-bleed after image; change rings not visible in the sampled frame [s6b] chat window grows with the conversation [s7] hub with three linked nodes; airy but not thin
4. **[frames/hierarchy] 42**: make the key number/word 1.6x larger than its labels in the flat scenes: s1, s5, s6, s6b, s8
5. **[engagement/visual progression] 74**: vary composition and device between neighbours
6. **[motion/rhythm] 83**: give the quiet stretch a card event, or shorten the sentence: 6-10s, 21-25s, 38-41s, 46-51s, 52-55s
7. **[voice/loudness] 80**: re-run tools/loud.py (build does) or lower the music/sfx gain in mix.py.
8. **[audio/music balance] 79**: section gains in audio.json, ducking depth

## History

- 2026-12-05T16:30:39  90.0  {'script': 100.0, 'storyboard': 96.1, 'frames': 78.1, 'voice': 96.4, 'motion': 76.3, 'direction': 100.0, 'render': 75.0, 'audio': 94.5, 'engagement': 94.1}
- 2026-12-05T16:33:10  92.5  {'script': 100.0, 'storyboard': 96.1, 'frames': 78.5, 'voice': 96.4, 'motion': 76.3, 'direction': 100.0, 'render': 100.0, 'audio': 94.5, 'engagement': 94.1}
- 2026-12-05T16:39:02  92.5  {'script': 100.0, 'storyboard': 96.1, 'frames': 78.5, 'voice': 96.4, 'motion': 76.3, 'direction': 100.0, 'render': 100.0, 'audio': 94.5, 'engagement': 94.1}
- 2026-12-05T16:49:49  89.9  {'script': 100.0, 'storyboard': 96.1, 'frames': 78.5, 'voice': 96.4, 'motion': 75.4, 'direction': 100.0, 'render': 75.0, 'audio': 94.5, 'engagement': 93.9}
- 2026-12-05T16:53:08  92.5  {'script': 100.0, 'storyboard': 96.1, 'frames': 78.5, 'voice': 96.4, 'motion': 76.3, 'direction': 100.0, 'render': 100.0, 'audio': 94.5, 'engagement': 94.1}
- 2026-12-05T16:58:16  89.8  {'script': 100.0, 'storyboard': 96.1, 'frames': 76.6, 'voice': 96.4, 'motion': 76.2, 'direction': 100.0, 'render': 75.0, 'audio': 94.5, 'engagement': 93.8}
- 2026-12-05T17:00:44  92.5  {'script': 100.0, 'storyboard': 96.1, 'frames': 78.5, 'voice': 96.4, 'motion': 76.3, 'direction': 100.0, 'render': 100.0, 'audio': 94.5, 'engagement': 94.1}
- 2026-12-05T17:48:39  92.5  {'script': 100.0, 'storyboard': 96.1, 'frames': 78.5, 'voice': 96.4, 'motion': 76.3, 'direction': 100.0, 'render': 100.0, 'audio': 94.8, 'engagement': 94.1}

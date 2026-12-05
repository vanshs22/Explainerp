# Critic report: v7-host-light

Production status: **NOT HUMAN-APPROVED: a person must look at final.mp4 and write review/approved.json {approved_by, final_sha1}**. A passing score is not an approval.

**PASS**  overall 96.5 (A+)  stages run: script, storyboard, frames, voice, motion, direction, render, audio, engagement  (gate: every stage >= 75, overall >= 85, no blockers)

| stage | score | grade | weakest dimension |
|---|---|---|---|
| script | 100.0 | A+ | hook (100) |
| storyboard | 95.9 | A+ | scene length (88) |
| frames | 88.3 | B+ | host vs content (67) |
| voice | 96.4 | A+ | loudness (80) |
| motion | 99.3 | A+ | rhythm (98) |
| direction | 96.4 | A+ | static character (86) |
| render | 100.0 | A+ | opening frame (100) |
| audio | 93.6 | A | narration clarity (82) |
| engagement | 99.3 | A+ | memorable moments (93) |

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

## storyboard  95.9

| dimension | score | weight | measured |
|---|---|---|---|
| coverage | 100 | 14 | scenes without a picture 0; spoken numbers not on screen: none; names not on screen: s6:Code |
| mute test (text proxy) | 100 | 8 | avg 50% of spoken content words visible; weak scenes: s1, s5, s8 |
| overlay budget | 92 | 14 | 9.7 weighted appearances/10 s, 1 bursts (19.0s), 0 stamps, 0 camera punches |
| device variety | 92 | 8 | 15 device types, top share 36%, longest repeat x2 |
| real evidence | 100 | 10 | 6/13 scenes show real pictures, clips or data |
| layout + contrast | 100 | 10 | ink 14.5:1, accent-on-board 3.6:1, overlapping blocks none, outside the stage none |
| scene length | 88 | 8 | mean 4.7 s; over 6 s: s3; under 1.6 s: none |
| transitions | 95 | 7 | 6 transitions (dots, iris, whip, wipe, zoom), 3 section changes, repeated back-to-back 0, closer than 4 s 0 |
| host | 95 | 10 | 22.0 gestures/min, rest 40%, zig-zag 0.2/10 s, peak 2920 px/s, lip lag 0 frames, 21 mouth shapes |
| anchoring + dead air | 90 | 8 | longest stretch with no card event 3.5 s (from 26.8s); first visual at 0.00 s |
| unknown devices | 100 | 5 | none |

## frames  88.3

| dimension | score | weight | measured |
|---|---|---|---|
| legibility | 92 | 14 | 1 text boxes under 30 px, 0 low-contrast boxes, OCR confidence 0.97 |
| clipping | 100 | 10 | 0 text boxes touching the frame edge:  |
| hierarchy | 100 | 10 | largest/median text height 1.50 |
| balance + space | 90 | 10 | coverage 0.63, centre offset 0.02; empty: none; crowded: s1, s4b, s5 |
| host vs content | 67 | 8 | 1 text boxes inside the host zone |
| text overlap | 100 | 8 | 0 pairs of text boxes overlap |
| captions visible | 100 | 6 | 0 scenes where OCR finds none of the spoken words |
| visual review (LLM eyes) | 79 | 30 | 13 scenes judged, mean 79; weak: s5, s6b, s7; mute test: True |

## voice  96.4

| dimension | score | weight | measured |
|---|---|---|---|
| intelligibility (whisper) | 100 | 22 | word error rate 2.7% (4 wrong, 0 missing, 1 extra); s1:'thousand'->'stars', s7:'codex'->'anti', s7:'antigravity'->'even', s10:'damir'->'you' |
| word-time agreement | 100 | 10 | whisper vs model: spread p90 168 ms (offset -53 ms, whisper runs early) |
| loudness | 80 | 14 | -17.0 LUFS integrated, sample peak -2.0 dBFS |
| music under voice | 100 | 8 | gaps are -14.5 dB vs speech |
| pitch variety | 100 | 10 | pitch spread 3.5 semitones |
| pace + pauses | 100 | 10 | rate CV 0.16, too fast none, too slow none, first sound at -0.01 s |
| effects density | 100 | 6 | 6.8 sound effects per 10 s |

## motion  99.3

| dimension | score | weight | measured |
|---|---|---|---|
| rhythm | 98 | 16 | 8.3 visible changes/10 s, median gap 1.07 s, max gap 3.5 s, longest still 1.03 s |
| calm (no thrusts) | 100 | 16 | 0 unplanned background flashes, 0 camera punches |
| event sync | 100 | 22 | 4/4 events land within -140..+80 ms of their word (median -42 ms), 0 produce no visible change |
| export colour tags | 100 | 4 | bt709 / tv range tagged |

## direction  96.4

| dimension | score | weight | measured |
|---|---|---|---|
| static character | 86 | 16 | longest stretch with no gesture / expression / glance / move 4.4 s (from 1.5 s), 9 nearly still seconds of 60 |
| gesture variety | 100 | 14 | 16 distinct of 22 gestures, top share 9%, 0 back-to-back repeats, hands: 8 two-handed |
| gesture purpose | 87 | 10 | 18/22 gestures land within 0.45 s of a keyword or card event; 2/2 pointing gestures aim at an element |
| expression range | 100 | 12 | 10 distinct expressions (curious, excited, frustrated, happy, neutral, serious, skeptical, smiling, surprised, thinking), 28 changes, 0 too-fast flips |
| composition variety | 100 | 12 | 6 compositions {'stack': 5, 'hero': 4, 'statement': 1, 'full': 1, 'left': 1, 'close': 1}, longest repeat x1, 15 device types, 0 identical scene layouts in a row |
| entrance variety | 100 | 8 | 9 entrance styles {'swing': 2, 'rise': 5, 'drop': 2, 'float': 6, 'zoom': 1, 'pop': 2, 'zoomIn': 1, 'wipe': 2, 'whipIn': 1}, longest repeat x1 |
| transitions | 100 | 8 | 6 transitions ['dots', 'iris', 'whip', 'wipe', 'zoom'], 6 plain swaps, 0 closer than 2.5 s |
| clutter | 100 | 6 | at most 3 blocks on screen at once |
| type hierarchy | 100 | 6 | kinetic roles used: ['number', 'keyword', 'headline', 'support', 'note']; 8/13 scenes have a designed headline |
| style consistency | 100 | 8 | themes ['cream'], colour-block scenes 1 |

## render  100.0

| dimension | score | weight | measured |
|---|---|---|---|
| opening frame | 100 | 10 | 44.9% of the stage band has content at t=0 |
| vertical balance | 100 | 12 | 0 scenes unbalanced: none |
| blank frames | 100 | 8 | 0 unplanned or over-long flat frames |
| character alive on screen | 100 | 14 | median motion in the bust 1.952, still stretches 0.0 s in total |
| expression changes visible | 100 | 10 | 24/24 expression changes change the face pixels by > 1 grey level within 0.55 s |
| hand jitter | 100 | 8 | 8.3 back-and-forth reversals of the hands per 10 s of hand-on-screen time (46 s) |
| visual review is current | 100 | 10 | review matches the storyboard |

## audio  93.6

| dimension | score | weight | measured |
|---|---|---|---|
| loudness + true peak | 100 | 16 | -14.1 LUFS integrated, true peak -2.0 dBTP |
| clipping | 100 | 10 | 0 samples at full scale |
| narration clarity | 82 | 22 | voice is 21.0 dB above music+effects (worst 5%: 5.3 dB); 1-4 kHz band 17.3 dB |
| music balance | 91 | 12 | bed -42.6 dB under speech, -40.1 dB in pauses (ducking 2.5 dB), voice 22.0 dB above the bed |
| effects balance | 100 | 10 | effects peak -12.8 dB vs voice peak, 5.8 effects per 10 s |
| effects in sync | 90 | 10 | 24/28 planned effects sound within -50..+150 ms of their cue (median -10 ms) |
| ending | 100 | 8 | final level -21.6 dB vs before, largest jump 0.03, silent tail 0.0 s |
| no unintended gaps | 100 | 8 | 0 half-second silences inside the film |

## engagement  99.3

| dimension | score | weight | measured |
|---|---|---|---|
| opening | 100 | 22 | mean change 3.20 over the first 2 s, 4 visual events in the first 3 s |
| visual progression | 100 | 20 | mean scene-to-scene difference 27.4/64, longest run of look-alikes 0 |
| quiet or static sections | 100 | 18 | 0 stretches of 3 s with almost no change |
| key moments emphasised | 100 | 14 | 57/59 key words have a visual event within 0.45 s |
| memorable moments | 93 | 10 | 1.3 headline / number scenes per 10 s |
| ending feels complete | 100 | 16 | last 0.5 s mean change 0.00; last scene: kinetic |

## Fix list (biggest gain first)

1. **[frames/visual review (LLM eyes)] 79**: fix what the notes say in: s5, s6b, s7. [s5] full-bleed after image; the sampled frame does not show the change rings, so this is not confirmed here [s6b] chat grows with the conversation; the reply now arrives mid-scene [s7] hub: unslop in the centre with three linked nodes; better than three tiles, still airy below the hub
2. **[audio/narration clarity] 82**: deeper duck, EQ pocket, or a different bed
3. **[frames/host vs content] 67**: move the block up or shrink it in: s8
4. **[voice/loudness] 80**: re-run tools/loud.py (build does) or lower the music/sfx gain in mix.py.

## History

- 2026-12-05T14:33:06  95.4  {'script': 100.0, 'storyboard': 94.3, 'frames': 92.1, 'voice': 96.4, 'motion': 98.9, 'direction': 96.4, 'render': 86.1, 'audio': 93.9, 'engagement': 100.0}
- 2026-12-05T14:35:10  96.8  {'script': 100.0, 'storyboard': 94.3, 'frames': 92.1, 'voice': 96.4, 'motion': 98.9, 'direction': 96.4, 'render': 100.0, 'audio': 94.1, 'engagement': 100.0}
- 2026-12-05T16:25:50  94.2  {'script': 100.0, 'storyboard': 95.9, 'frames': 88.1, 'voice': 96.4, 'motion': 91.8, 'direction': 96.4, 'render': 86.1, 'audio': 93.5, 'engagement': 99.3}
- 2026-12-05T16:28:15  95.6  {'script': 100.0, 'storyboard': 95.9, 'frames': 88.3, 'voice': 96.4, 'motion': 91.8, 'direction': 96.4, 'render': 100.0, 'audio': 93.5, 'engagement': 99.3}
- 2026-12-05T16:44:52  96.5  {'script': 100.0, 'storyboard': 95.9, 'frames': 88.3, 'voice': 96.4, 'motion': 99.3, 'direction': 96.4, 'render': 100.0, 'audio': 93.5, 'engagement': 99.3}
- 2026-12-05T17:06:49  93.5  {'script': 100.0, 'storyboard': 90.3, 'frames': 88.7, 'voice': 96.4, 'motion': 94.3, 'direction': 94.3, 'render': 86.1, 'audio': 93.5, 'engagement': 100.0}
- 2026-12-05T17:41:12  96.5  {'script': 100.0, 'storyboard': 95.9, 'frames': 88.3, 'voice': 96.4, 'motion': 99.3, 'direction': 96.4, 'render': 100.0, 'audio': 93.5, 'engagement': 99.3}
- 2026-12-05T17:46:21  96.5  {'script': 100.0, 'storyboard': 95.9, 'frames': 88.3, 'voice': 96.4, 'motion': 99.3, 'direction': 96.4, 'render': 100.0, 'audio': 93.6, 'engagement': 99.3}

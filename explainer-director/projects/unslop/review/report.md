# Critic report: unslop

**PASS**  overall 90.5 (A)  stages run: script, storyboard, frames, voice, motion  (gate: every stage >= 75, overall >= 85, no blockers)

| stage | score | grade | weakest dimension |
|---|---|---|---|
| script | 100.0 | A+ | hook (100) |
| storyboard | 88.1 | B+ | real evidence (27) |
| frames | 85.8 | B+ | hierarchy (74) |
| voice | 99.4 | A+ | intelligibility (whisper) (98) |
| motion | 81.8 | B | rhythm (47) |

## script  100.0

| dimension | score | weight | measured |
|---|---|---|---|
| hook | 100 | 14 | 17 words, number=yes, greeting=no |
| specificity | 100 | 10 | 4 numbers, 5 proper names, 7.0 per 100 words |
| clarity | 100 | 12 | avg 14.4 words/sentence, longest 20, reading grade 6.0, long words 1% |
| structure | 100 | 14 | missing: nothing |
| pacing | 100 | 10 | 3.14 words/s, 60 s, scene words 8-20 |
| honesty | 100 | 14 | caveat=yes, unsourced numbers: none, superlatives: none |
| repetition | 100 | 6 | 0 repeated phrases, most common opener x2, 1 filler words |
| cta + callback | 100 | 6 | cta=yes, echoes the hook=yes |
| voice-ability | 100 | 6 | risky tokens: none |
| open loops | 100 | 8 | 0 questions, 12 bridges |

## storyboard  88.1

| dimension | score | weight | measured |
|---|---|---|---|
| coverage | 85 | 14 | scenes without a picture 0; spoken numbers not on screen: s1:twenty five thousand, s4b:nine; names not on screen: s6:Code |
| mute test (text proxy) | 93 | 8 | avg 38% of spoken content words visible; weak scenes: s1, s3, s5, s11 |
| overlay budget | 100 | 14 | 11.3 weighted appearances/10 s, 0 bursts (none), 0 stamps, 0 camera punches |
| device variety | 96 | 8 | 8 device types, top share 33%, longest repeat x2 |
| real evidence | 27 | 10 | 3/13 scenes show real pictures, clips or data |
| layout + contrast | 100 | 10 | ink 14.5:1, accent-on-board 3.1:1, overlapping blocks none, outside the stage none |
| scene length | 89 | 8 | mean 4.7 s; over 6 s: s3; under 1.6 s: none |
| transitions | 87 | 7 | 6 transitions (dots, push, wipe), 3 section changes, repeated back-to-back 1, closer than 4 s 0 |
| host | 100 | 10 | 10.1 gestures/min, rest 76%, zig-zag 0.0/10 s, peak 0 px/s, lip lag 0 frames, 19 mouth shapes |
| anchoring + dead air | 100 | 8 | longest stretch with no card event 3.0 s (from 0.0s); first visual at 0.00 s |
| unknown devices | 100 | 5 | none |

## frames  85.8

| dimension | score | weight | measured |
|---|---|---|---|
| legibility | 92 | 14 | 1 text boxes under 30 px, 0 low-contrast boxes, OCR confidence 0.97 |
| clipping | 100 | 10 | 0 text boxes touching the frame edge:  |
| hierarchy | 74 | 10 | largest/median text height 1.37 |
| balance + space | 80 | 10 | coverage 0.72, centre offset 0.02; empty: none; crowded: s1, s2, s3, s4b, s5, s7, s8 |
| host vs content | 100 | 8 | 0 text boxes inside the host zone |
| captions visible | 100 | 6 | 0 scenes where OCR finds none of the spoken words |
| visual review (LLM eyes) | 78 | 30 | 13 scenes judged, mean 78; weak: s4, s8, s9; mute test: True |

## voice  99.4

| dimension | score | weight | measured |
|---|---|---|---|
| intelligibility (whisper) | 98 | 22 | word error rate 3.2% (4 wrong, 1 missing, 1 extra); s1:'thousand'->'stars', s7:'codex'->'anti', s7:'antigravity'->'even', s10:'damir'->'you' |
| word-time agreement | 100 | 10 | whisper vs model: spread p90 178 ms (offset -53 ms, whisper runs early) |
| loudness | 100 | 14 | -15.0 LUFS integrated, sample peak -2.0 dBFS |
| music under voice | 100 | 8 | gaps are -19.1 dB vs speech |
| pitch variety | 100 | 10 | pitch spread 3.5 semitones |
| pace + pauses | 100 | 10 | rate CV 0.15, too fast none, too slow none, first sound at -0.01 s |
| effects density | 100 | 6 | 10.2 sound effects per 10 s |

## motion  81.8

| dimension | score | weight | measured |
|---|---|---|---|
| rhythm | 47 | 16 | 4.4 visible changes/10 s, median gap 2.18 s, max gap 5.7 s, longest still 0.87 s |
| calm (no thrusts) | 100 | 16 | 0 unplanned background flashes, 0 camera punches |
| event sync | 94 | 22 | 9/11 events land within -140..+80 ms of their word (median -56 ms), 0 produce no visible change |

## Fix list (biggest gain first)

1. **[storyboard/real evidence] 27**: add a README screenshot, GIF clip or API chart to the plainest scenes.
2. **[motion/rhythm] 47**: give the quiet stretch a card event, or shorten the sentence: 0-4s, 6-9s, 21-25s, 25-28s, 45-51s
3. **[frames/visual review (LLM eyes)] 78**: fix what the notes say in: s4, s8, s9. [s4] two big lines, bottom half of the stage is empty [s8] screenshot strip is small; chips under it fill the space [s9] headline and two chips, a little plain
4. **[frames/hierarchy] 74**: make the key number/word 1.6x larger than its labels in the flat scenes: s1, s3, s5, s6, s6b, s8
5. **[frames/balance + space] 80**: fill or enlarge the content in ; trim s1, s2, s3, s4b, s5, s7, s8.

## History

- 2026-12-03T14:57:54  78.7  {'script': 91.8, 'storyboard': 84.5, 'frames': 50.9, 'voice': 91.2, 'motion': 76.7}
- 2026-12-03T15:07:15  83.2  {'script': 99.8, 'storyboard': 84.2, 'frames': 63.6, 'voice': 97.5, 'motion': 74.1}
- 2026-12-03T15:15:59  81.4  {'script': 99.8, 'storyboard': 86.6, 'frames': 59.7, 'voice': 97.5, 'motion': 66.1}
- 2026-12-03T15:24:26  79.6  {'script': 99.8, 'storyboard': 87.1, 'frames': 59.7, 'voice': 97.5, 'motion': 56.7}
- 2026-12-03T15:33:09  85.3  {'script': 100.0, 'storyboard': 87.5, 'frames': 58.7, 'voice': 99.4, 'motion': 83.7}
- 2026-12-03T15:42:00  88.9  {'script': 100.0, 'storyboard': 88.1, 'frames': 77.8, 'voice': 99.4, 'motion': 81.8}
- 2026-12-03T15:42:52  90.5  {'script': 100.0, 'storyboard': 88.1, 'frames': 85.8, 'voice': 99.4, 'motion': 81.8}

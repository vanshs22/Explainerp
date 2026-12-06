# Critic report: unslop5

**PASS**  overall 95.6 (A+)  stages run: script, storyboard, frames, voice, motion, direction  (gate: every stage >= 75, overall >= 85, no blockers)

| stage | score | grade | weakest dimension |
|---|---|---|---|
| script | 100.0 | A+ | hook (100) |
| storyboard | 96.5 | A+ | scene length (88) |
| frames | 89.5 | B+ | visual review (LLM eyes) (79) |
| voice | 96.4 | A+ | loudness (80) |
| motion | 94.7 | A | event sync (90) |
| direction | 96.8 | A+ | static character (86) |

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

## storyboard  96.5

| dimension | score | weight | measured |
|---|---|---|---|
| coverage | 100 | 14 | scenes without a picture 0; spoken numbers not on screen: none; names not on screen: s6:Code |
| mute test (text proxy) | 100 | 8 | avg 50% of spoken content words visible; weak scenes: s1 |
| overlay budget | 92 | 14 | 11.5 weighted appearances/10 s, 1 bursts (44.4s), 0 stamps, 0 camera punches |
| device variety | 98 | 8 | 15 device types, top share 32%, longest repeat x2 |
| real evidence | 100 | 10 | 7/13 scenes show real pictures, clips or data |
| layout + contrast | 93 | 10 | ink 14.5:1, accent-on-board 3.6:1, overlapping blocks none, outside the stage s2_1 |
| scene length | 88 | 8 | mean 4.7 s; over 6 s: s3; under 1.6 s: none |
| transitions | 90 | 7 | 7 transitions (iris, whip, wipe, zoom), 3 section changes, repeated back-to-back 0, closer than 4 s 0 |
| host | 100 | 10 | 22.0 gestures/min, rest 42%, zig-zag 0.0/10 s, peak 0 px/s, lip lag 0 frames, 23 mouth shapes |
| anchoring + dead air | 100 | 8 | longest stretch with no card event 2.7 s (from 41.7s); first visual at 0.00 s |
| unknown devices | 100 | 5 | none |

## frames  89.5

| dimension | score | weight | measured |
|---|---|---|---|
| legibility | 100 | 14 | 0 text boxes under 30 px, 0 low-contrast boxes, OCR confidence 0.97 |
| clipping | 100 | 10 | 0 text boxes touching the frame edge:  |
| hierarchy | 82 | 10 | largest/median text height 1.41 |
| balance + space | 80 | 10 | coverage 0.71, centre offset 0.02; empty: none; crowded: s1, s2, s4b, s5, s8 |
| host vs content | 100 | 8 | 0 text boxes inside the host zone |
| text overlap | 100 | 8 | 0 pairs of text boxes overlap |
| captions visible | 100 | 6 | 0 scenes where OCR finds none of the spoken words |
| visual review (LLM eyes) | 79 | 30 | 13 scenes judged, mean 79; weak: s5, s6b; mute test: True |

## voice  96.4

| dimension | score | weight | measured |
|---|---|---|---|
| intelligibility (whisper) | 100 | 22 | word error rate 2.7% (4 wrong, 0 missing, 1 extra); s1:'thousand'->'stars', s7:'codex'->'anti', s7:'antigravity'->'even', s10:'damir'->'you' |
| word-time agreement | 100 | 10 | whisper vs model: spread p90 168 ms (offset -53 ms, whisper runs early) |
| loudness | 80 | 14 | -17.0 LUFS integrated, sample peak -2.0 dBFS |
| music under voice | 100 | 8 | gaps are -19.2 dB vs speech |
| pitch variety | 100 | 10 | pitch spread 3.5 semitones |
| pace + pauses | 100 | 10 | rate CV 0.16, too fast none, too slow none, first sound at -0.01 s |
| effects density | 100 | 6 | 7.7 sound effects per 10 s |

## motion  94.7

| dimension | score | weight | measured |
|---|---|---|---|
| rhythm | 95 | 16 | 8.0 visible changes/10 s, median gap 0.92 s, max gap 3.8 s, longest still 0.73 s |
| calm (no thrusts) | 100 | 16 | 0 unplanned background flashes, 0 camera punches |
| event sync | 90 | 22 | 4/5 events land within -140..+80 ms of their word (median -65 ms), 0 produce no visible change |
| export colour tags | 100 | 4 | bt709 / tv range tagged |

## direction  96.8

| dimension | score | weight | measured |
|---|---|---|---|
| static character | 86 | 16 | longest stretch with no gesture / expression / glance / move 4.4 s (from 1.5 s), 10 nearly still seconds of 60 |
| gesture variety | 100 | 14 | 16 distinct of 22 gestures, top share 9%, 0 back-to-back repeats, hands: 8 two-handed |
| gesture purpose | 90 | 10 | 19/22 gestures land within 0.45 s of a keyword or card event; 2/2 pointing gestures aim at an element |
| expression range | 100 | 12 | 10 distinct expressions (curious, excited, frustrated, happy, neutral, serious, skeptical, smiling, surprised, thinking), 28 changes, 0 too-fast flips |
| composition variety | 100 | 12 | 6 compositions {'stack': 5, 'hero': 4, 'statement': 1, 'full': 1, 'left': 1, 'close': 1}, longest repeat x1, 15 device types, 0 identical scene layouts in a row |
| entrance variety | 100 | 8 | 9 entrance styles {'swing': 3, 'rise': 4, 'whipIn': 2, 'wipe': 3, 'float': 5, 'zoom': 1, 'pop': 4, 'zoomIn': 2, 'drop': 1}, longest repeat x1 |
| transitions | 100 | 8 | 7 transitions ['iris', 'whip', 'wipe', 'zoom'], 5 plain swaps, 0 closer than 2.5 s |
| clutter | 100 | 6 | at most 3 blocks on screen at once |
| type hierarchy | 100 | 6 | kinetic roles used: ['number', 'keyword', 'headline', 'support', 'note']; 8/13 scenes have a designed headline |
| style consistency | 100 | 8 | themes ['cream'], colour-block scenes 1 |

## Fix list (biggest gain first)

1. **[frames/visual review (LLM eyes)] 79**: fix what the notes say in: s5, s6b. [s5] full-bleed slider with rings and a hand-lettered note; host only peeks at the bottom edge, lower fifth is bare [s6b] chat window with typed command and reply; half the window is empty
2. **[voice/loudness] 80**: re-run tools/loud.py (build does) or lower the music/sfx gain in mix.py.
3. **[frames/balance + space] 80**: fill or enlarge the content in ; trim s1, s2, s4b, s5, s8.
4. **[frames/hierarchy] 82**: make the key number/word 1.6x larger than its labels in the flat scenes: s5, s6b, s8, s11

## History

- 2026-12-04T20:19:39  79.0  {'script': 100.0, 'storyboard': 81.1, 'frames': 44.4, 'voice': 96.4, 'motion': 60.8, 'direction': 96.8}
- 2026-12-04T20:30:25  86.0  {'script': 100.0, 'storyboard': 90.8, 'frames': 57.8, 'voice': 96.4, 'motion': 77.4, 'direction': 95.8}
- 2026-12-04T20:31:54  64.8  {'frames': 64.8}
- 2026-12-04T20:42:32  95.6  {'script': 100.0, 'storyboard': 96.5, 'frames': 89.5, 'voice': 96.4, 'motion': 94.7, 'direction': 96.8}

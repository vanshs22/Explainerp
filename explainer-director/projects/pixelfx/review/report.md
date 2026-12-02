# Critic report: pixelfx

**PASS**  overall 96.8 (A+)  stages run: script, storyboard, frames, voice, motion  (gate: every stage >= 75, overall >= 85, no blockers)

| stage | score | grade | weakest dimension |
|---|---|---|---|
| script | 100.0 | A+ | hook (100) |
| storyboard | 97.9 | A+ | device variety (88) |
| frames | 93.2 | A | visual review (LLM eyes) (80) |
| voice | 98.1 | A+ | intelligibility (whisper) (93) |
| motion | 94.8 | A | rhythm (90) |

## script  100.0

| dimension | score | weight | measured |
|---|---|---|---|
| hook | 100 | 14 | 16 words, number=yes, greeting=no |
| specificity | 100 | 10 | 7 numbers, 6 proper names, 12.1 per 100 words |
| clarity | 100 | 12 | avg 11.0 words/sentence, longest 16, reading grade 5.1, long words 1% |
| structure | 100 | 14 | missing: nothing |
| pacing | 100 | 10 | 3.10 words/s, 53 s, scene words 10-16 |
| honesty | 100 | 14 | caveat=yes, unsourced numbers: none, superlatives: none |
| repetition | 100 | 6 | 0 repeated phrases, most common opener x1, 1 filler words |
| cta + callback | 100 | 6 | cta=yes, echoes the hook=yes |
| voice-ability | 100 | 6 | risky tokens: none |
| open loops | 100 | 8 | 2 questions, 6 bridges |

## storyboard  97.9

| dimension | score | weight | measured |
|---|---|---|---|
| coverage | 92 | 14 | scenes without a picture 0; spoken numbers not on screen: s3:twenty one; names not on screen: none |
| mute test (text proxy) | 100 | 8 | avg 41% of spoken content words visible; weak scenes: s8, s12 |
| overlay budget | 99 | 14 | 12.2 weighted appearances/10 s, 0 bursts (none), 0 stamps, 0 camera punches |
| device variety | 88 | 8 | 9 device types, top share 32%, longest repeat x3 |
| real evidence | 100 | 10 | 6/12 scenes show real pictures, clips or data |
| layout + contrast | 100 | 10 | ink 17.5:1, accent-on-board 6.3:1, overlapping blocks none, outside the stage none |
| scene length | 100 | 8 | mean 4.5 s; over 6 s: none; under 1.6 s: none |
| transitions | 100 | 7 | 3 transitions (dots, push, wipe), 3 section changes, repeated back-to-back 0, closer than 4 s 0 |
| host | 100 | 10 | 10.1 gestures/min, rest 67%, zig-zag 0.0/10 s, peak 2324 px/s, lip lag 1 frames, 17 mouth shapes |
| anchoring + dead air | 100 | 8 | longest stretch with no card event 2.3 s (from 40.3s); first visual at 0.00 s |
| unknown devices | 100 | 5 | none |

## frames  93.2

| dimension | score | weight | measured |
|---|---|---|---|
| legibility | 100 | 14 | 0 text boxes under 30 px, 1 low-contrast boxes, OCR confidence 0.97 |
| clipping | 100 | 10 | 0 text boxes touching the frame edge:  |
| hierarchy | 100 | 10 | largest/median text height 1.78 |
| balance + space | 100 | 10 | coverage 0.49, centre offset 0.03; empty: none; crowded: none |
| host vs content | 100 | 8 | 0 text boxes inside the host zone |
| captions visible | 100 | 6 | 0 scenes where OCR finds none of the spoken words |
| visual review (LLM eyes) | 80 | 30 | 12 scenes judged, mean 80; weak: none; mute test: True |

## voice  98.1

| dimension | score | weight | measured |
|---|---|---|---|
| intelligibility (whisper) | 93 | 22 | word error rate 3.6% (4 wrong, 0 missing, 2 extra); s2:'pixelfx'->'hit', s2:'thousand'->'just', s4:'theyre'->'this', s7:'gamemaker'->'part' |
| word-time agreement | 100 | 10 | whisper vs model: spread p90 194 ms (offset -50 ms, whisper runs early) |
| loudness | 100 | 14 | -15.0 LUFS integrated, sample peak -2.0 dBFS |
| music under voice | 100 | 8 | gaps are -20.3 dB vs speech |
| pitch variety | 100 | 10 | pitch spread 3.7 semitones |
| pace + pauses | 100 | 10 | rate CV 0.14, too fast none, too slow none, first sound at -0.01 s |
| effects density | 100 | 6 | 10.3 sound effects per 10 s |

## motion  94.8

| dimension | score | weight | measured |
|---|---|---|---|
| rhythm | 90 | 16 | 6.4 visible changes/10 s, median gap 1.18 s, max gap 4.4 s, longest still 1.07 s |
| calm (no thrusts) | 100 | 16 | 0 unplanned background flashes, 0 camera punches |
| event sync | 95 | 22 | 14/17 events land within -140..+80 ms of their word (median -63 ms), 0 produce no visible change |

## Fix list (biggest gain first)

1. **[frames/visual review (LLM eyes)] 80**: fix what the notes say in: . 

## History

- 2026-12-02T11:13:06  98.8  {'script': 100.0, 'storyboard': 97.9}
- 2026-12-02T11:16:59  98.8  {'script': 100.0, 'storyboard': 97.9}
- 2026-12-02T11:21:31  92.0  {'frames': 93.0, 'voice': 98.1, 'motion': 86.5}
- 2026-12-02T11:22:16  93.3  {'frames': 93.0, 'voice': 98.1, 'motion': 90.0}
- 2026-12-02T11:22:55  98.8  {'script': 100.0, 'storyboard': 97.9}
- 2026-12-02T11:27:32  95.0  {'frames': 93.0, 'voice': 98.1, 'motion': 94.8}
- 2026-12-02T11:28:45  95.1  {'frames': 93.2, 'voice': 98.1, 'motion': 94.8}
- 2026-12-02T11:29:20  96.8  {'script': 100.0, 'storyboard': 97.9, 'frames': 93.2, 'voice': 98.1, 'motion': 94.8}

# Critic report: phonebox

**PASS**  overall 90.3 (A)  stages run: script, storyboard, frames, voice, motion  (gate: every stage >= 75, overall >= 85, no blockers)

| stage | score | grade | weakest dimension |
|---|---|---|---|
| script | 100.0 | A+ | hook (100) |
| storyboard | 94.4 | A | layout + contrast (80) |
| frames | 85.0 | B+ | hierarchy (35) |
| voice | 86.8 | B+ | word-time agreement (62) |
| motion | 83.6 | B | rhythm (60) |

## script  100.0

| dimension | score | weight | measured |
|---|---|---|---|
| hook | 100 | 14 | 16 words, number=yes, greeting=no |
| specificity | 100 | 10 | 6 numbers, 8 proper names, 11.4 per 100 words |
| clarity | 100 | 12 | avg 11.7 words/sentence, longest 18, reading grade 4.7, long words 1% |
| structure | 100 | 14 | missing: nothing |
| pacing | 100 | 10 | 2.97 words/s, 59 s, scene words 10-18 |
| honesty | 100 | 14 | caveat=yes, unsourced numbers: none, superlatives: none |
| repetition | 100 | 6 | 0 repeated phrases, most common opener x2, 0 filler words |
| cta + callback | 100 | 6 | cta=yes, echoes the hook=yes |
| voice-ability | 100 | 6 | risky tokens: none |
| open loops | 100 | 8 | 1 questions, 14 bridges |

## storyboard  94.4

| dimension | score | weight | measured |
|---|---|---|---|
| coverage | 84 | 14 | scenes without a picture 0; spoken numbers not on screen: s1:twelve thousand; names not on screen: s1:Android, s4:Claude, s4:Codex |
| mute test (text proxy) | 100 | 8 | avg 53% of spoken content words visible; weak scenes: s11 |
| overlay budget | 100 | 14 | 11.4 weighted appearances/10 s, 0 bursts (none), 0 stamps, 0 camera punches |
| device variety | 89 | 8 | 7 device types, top share 39%, longest repeat x2 |
| real evidence | 100 | 10 | 6/12 scenes show real pictures, clips or data |
| layout + contrast | 80 | 10 | ink 17.2:1, accent-on-board 4.2:1, overlapping blocks none, outside the stage s1_1, s2_0, s3_1, s4_1, s5_1, s6_1, s8_1, s11_1 |
| scene length | 92 | 8 | mean 5.0 s; over 6 s: none; under 1.6 s: none |
| transitions | 100 | 7 | 5 transitions (dots, push, wipe), 3 section changes, repeated back-to-back 0, closer than 4 s 0 |
| host | 100 | 10 | 6.1 gestures/min, rest 88%, zig-zag 0.0/10 s, peak 0 px/s, lip lag 1 frames, 18 mouth shapes |
| anchoring + dead air | 100 | 8 | longest stretch with no card event 2.6 s (from 32.4s); first visual at 0.00 s |
| unknown devices | 100 | 5 | none |

## frames  85.0

| dimension | score | weight | measured |
|---|---|---|---|
| legibility | 100 | 14 | 0 text boxes under 30 px, 0 low-contrast boxes, OCR confidence 0.96 |
| clipping | 100 | 10 | 0 text boxes touching the frame edge:  |
| hierarchy | 35 | 10 | largest/median text height 1.17 |
| balance + space | 85 | 10 | coverage 0.65, centre offset 0.01; empty: none; crowded: s1, s4, s5, s6 |
| host vs content | 100 | 8 | 0 text boxes inside the host zone |
| text overlap | 100 | 8 | 0 pairs of text boxes overlap |
| captions visible | 100 | 6 | 0 scenes where OCR finds none of the spoken words |
| visual review (LLM eyes) | 79 | 30 | 12 scenes judged, mean 79; weak: none; mute test: True |

## voice  86.8

| dimension | score | weight | measured |
|---|---|---|---|
| intelligibility (whisper) | 82 | 22 | word error rate 4.6% (5 wrong, 0 missing, 3 extra); s1:'thousand'->'zero', s1:'starred'->'start', s2:'phonebox'->'box', s8:'macos'->'only', s9:'smartscreen'->'and' |
| word-time agreement | 62 | 10 | whisper vs model: spread p90 326 ms (offset -87 ms, whisper runs early) |
| loudness | 79 | 14 | -17.1 LUFS integrated, sample peak -2.0 dBFS |
| music under voice | 100 | 8 | gaps are -18.8 dB vs speech |
| pitch variety | 100 | 10 | pitch spread 3.7 semitones |
| pace + pauses | 100 | 10 | rate CV 0.15, too fast none, too slow none, first sound at -0.01 s |
| effects density | 100 | 6 | 10.7 sound effects per 10 s |

## motion  83.6

| dimension | score | weight | measured |
|---|---|---|---|
| rhythm | 60 | 16 | 5.0 visible changes/10 s, median gap 1.63 s, max gap 5.5 s, longest still 1.43 s |
| calm (no thrusts) | 100 | 16 | 0 unplanned background flashes, 0 camera punches |
| event sync | 86 | 22 | 17/21 events land within -140..+80 ms of their word (median -51 ms), 2 produce no visible change |
| export colour tags | 100 | 4 | bt709 / tv range tagged |

## Fix list (biggest gain first)

1. **[frames/hierarchy] 35**: make the key number/word 1.6x larger than its labels in the flat scenes: s1, s3, s4, s5, s6, s7
2. **[motion/rhythm] 60**: give the quiet stretch a card event, or shorten the sentence: 5-9s, 21-24s, 26-31s, 32-37s, 37-42s, 47-51s, 51-55s
3. **[frames/visual review (LLM eyes)] 79**: fix what the notes say in: . 
4. **[voice/intelligibility (whisper)] 82**: change the voice, the spelling or the sentence for: s1:'thousand'->'zero', s1:'starred'->'start', s2:'phonebox'->'box', s8:'macos'->'only', s9:'smartscreen'->'and' (write the word the way it is said, or add a comma for a pause).
5. **[voice/word-time agreement] 62**: re-run tools/voice.py; if only some words disagree, check their spelling in the script.
6. **[storyboard/coverage] 84**: put the number/name on a card in that scene (stat, chip, label) or cut it from the sentence: s1:twelve thousand, s1:Android, s4:Claude, s4:Codex.
7. **[storyboard/layout + contrast] 80**: pick a darker accent (`palette`) or use it only for large text; move overlapping blocks to different slots.
8. **[voice/loudness] 79**: re-run tools/loud.py (build does) or lower the music/sfx gain in mix.py.

## History

- 2026-12-04T18:38:18  86.0  {'script': 95.2, 'storyboard': 93.0, 'frames': 61.2, 'voice': 86.8, 'motion': 92.0}
- 2026-12-04T18:49:30  85.4  {'script': 100.0, 'storyboard': 94.4, 'frames': 61.1, 'voice': 86.9, 'motion': 82.8}
- 2026-12-04T19:01:15  90.3  {'script': 100.0, 'storyboard': 94.4, 'frames': 85.0, 'voice': 86.8, 'motion': 83.6}

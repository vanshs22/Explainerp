# Critic report: craft-anything

**FAIL**  overall 74.4 (C)  stages run: frames, voice, motion  (gate: every stage >= 75, overall >= 85, no blockers)

Blockers: frames:visual review (LLM eyes)

| stage | score | grade | weakest dimension |
|---|---|---|---|
| frames | 63.5 | D | visual review (LLM eyes) (0) |
| voice | 96.0 | A+ | word-time agreement (88) |
| motion | 69.0 | D | event sync (24) |

## frames  63.5

| dimension | score | weight | measured |
|---|---|---|---|
| legibility | 100 | 14 | 0 text boxes under 30 px, 1 low-contrast boxes, OCR confidence 0.97 |
| clipping | 100 | 10 | 0 text boxes touching the frame edge:  |
| hierarchy | 79 | 10 | largest/median text height 1.40 |
| balance + space | 100 | 10 | coverage 0.25, centre offset 0.07; empty: none; crowded: none |
| host vs content | 100 | 8 | 0 text boxes inside the host zone |
| captions visible | 100 | 6 | 0 scenes where OCR finds none of the spoken words |
| visual review (LLM eyes) | 0 | 30 | missing: review/visual.json |

## voice  96.0

| dimension | score | weight | measured |
|---|---|---|---|
| intelligibility (whisper) | 91 | 22 | word error rate 3.8% (5 wrong, 2 missing, 0 extra); s2:'forty'->'47', s2:'seven'->'000', s2:'thirty'->'32', s9b:'two'->'2', s9b:'thousand'->'000' |
| word-time agreement | 88 | 10 | whisper vs model: spread p90 147 ms (offset -56 ms, whisper runs early) |
| loudness | 100 | 14 | -15.1 LUFS integrated, sample peak -2.0 dBFS |
| music under voice | 100 | 8 | gaps are -15.7 dB vs speech |
| pitch variety | 100 | 10 | pitch spread 3.8 semitones |
| pace + pauses | 100 | 10 | rate CV 0.10, too fast none, too slow none, first sound at -0.01 s |
| effects density | 100 | 6 | 9.0 sound effects per 10 s |

## motion  69.0

| dimension | score | weight | measured |
|---|---|---|---|
| rhythm | 100 | 16 | 9.5 visible changes/10 s, median gap 0.97 s, max gap 2.7 s, longest still 0.80 s |
| calm (no thrusts) | 100 | 16 | 0 unplanned background flashes, 0 camera punches |
| event sync | 24 | 22 | 15/33 events land within -140..+80 ms of their word (median -142 ms), 2 produce no visible change |

## Fix list (biggest gain first)

1. **[frames/visual review (LLM eyes)] 0**: open review/frames_sheet_*.jpg, judge each scene 0-10 for composition, hierarchy, polish and write review/visual.json (see docs/CRITICS.md).
2. **[motion/event sync] 24**: check these events: s3_0:enter lag -345ms, s4_0:enter lag -148ms, s6_0:enter lag -142ms, s8_0:enter lag -331ms, s9_0:enter lag -143ms, s9_1:enter lag -143ms.
3. **[frames/hierarchy] 79**: make the key number/word 1.6x larger than its labels in the flat scenes: s4, s5, s6, s7, s12

## History

- 2026-12-02T10:47:05  91.0  {'script': 95.3, 'storyboard': 87.5}
- 2026-12-02T10:48:26  55.6  {'frames': 58.0, 'voice': 87.2, 'motion': 29.6}
- 2026-12-02T10:50:29  74.4  {'frames': 63.5, 'voice': 96.0, 'motion': 69.0}

# PLAN V4: typography, grade, sound, character, QA

Goal: captions never collide with anything, type and colour read as designed (not default), sound and motion feel produced, and the critics catch the failures I found by eye.

## What I found by looking at the unslop frames (problems, not opinions)
1. Captions are free to wrap to 2-3 lines at 76-84 px and grow into the stage (s7: "Codex and / Antigravity," touched the hero). No fit step.
2. The step badge is pinned to the slot corner, so a wide title runs into it ("Nine passes" + "2").
3. Accent text is the fill colour: ember on cream is 3.1:1, muted text 3.6:1. Both fail 4.5:1.
4. Halftone card shadows run through small tags ("the repo's own example").
5. Ravi's head sits 30 px under the stage, so cards and Ravi crowd each other.
6. No grade: frames go from canvas to H.264 untouched, and the video carries no BT.709 tags, so players guess the colour matrix.
7. Entrances use plain cubic ease-out; hands and cards arrive with the same feel as counters.
8. Voice goes straight from Kokoro to the mix (peak normalised only). The music bed is a synthesized pad.

## Sources I read and what I take from them
| Source | Take |
|---|---|
| [Tarquished/motioner](https://github.com/Tarquished/motioner) `references/typography.md`, `motion-craft.md`, `sound-design.md` | caption 2-6 words, 70-110 px, tracking -1..-3 %, safe areas, hold 0.8 s + 0.25 s/word, layout locked while words reveal; easing curves chosen by role; velocity continuity; effects placed on the frame of contact |
| [iart-ai/motion-design-skills](https://github.com/iart-ai/motion-design-skills) `color-motion` | restrained palette (1 primary, 1 accent, tinted neutrals), contrast from lightness, grain against banding, correct colour tags on export |
| [OpenMontage color-grading](https://github.com/OpenMontageInc/OpenMontage/blob/main/skills/core/color-grading.md) | grade through a `.cube` 3D LUT with ffmpeg `lut3d`, strength 0.6-0.85 |
| [Barty-Bart/motion-graphics sound-effects](https://github.com/Barty-Bart/motion-graphics) | CC0 kit of recorded whoosh / riser / impact / pop sounds, one per role |
| [Mixkit free music](https://mixkit.co/free-stock-music/) | real music beds, downloaded at run time, never committed (licence forbids redistribution) |
| 2026 TTS comparisons (localaimaster, bitdoze, assemblyai) | Kokoro stays the best local narrator; Chatterbox was retired, Piper is GPL. So the gain is in pacing and mastering, not a new model |
| Spotify `pedalboard` | evaluated and dropped: GPL-3.0 and it needs `libatomic`. ffmpeg's `acompressor`, `equalizer`, `deesser`, `afir`, `alimiter` do the job |

## Work (in order)
1. **Layout + type.** Caption fit engine (max 2 lines, 58-78 px, balanced break, never leaves its zone), caption zone and stage moved apart, `accentText` / `muted` derived to 4.5:1, badge placed from measured text width, tracking on display type, halftone shadow kept clear of tags.
2. **Motion.** Cubic-bezier curves by role (`expo`, `snap`, `whip`), blocks enter on `expo`, captions rise on `expo`.
3. **Ravi.** Scale 0.8 to 0.72, accent rim light and a floor shade so he sits in the grade, a little more life (breathing, brow lift on keywords).
4. **Grade.** `tools/make_lut.py` writes one `.cube` per theme (S-curve, warm highlights, cool shadows, 0.75 strength); render pipes through `lut3d`, tags BT.709 limited range.
5. **Sound.** Voice mastering chain (high-pass, low-mid cut, presence, de-ess, compress, light room, limiter), CC0 whoosh/riser/impact on transitions, `tools/music.py` fetches a Mixkit bed (fallback: the synthesized one), bed carved with an EQ pocket under speech and ducked by the voice envelope.
6. **Critics.** New frames checks: text-box overlap, caption zone intrusion, accent-on-background contrast; new export check: colour tags present.
7. **Verify.** Re-render unslop, then a new topic end to end with a different accent, and read every gate.

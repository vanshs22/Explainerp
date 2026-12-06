# Watch review: projects/pixelfx/final.mp4

Watched with the vendored `/watch` skill (bradautomates/claude-video, MIT, `tools/watch/`), local engine: 38 frames (balanced detail, 1 per ~1.4 s), plus an independent whisper (small.en) transcript. Sheets with the words spoken under each frame: `docs/watch/watch_sheet_0..3.jpg`.
Run it again: `PATH=<dir with ffmpeg, ffprobe, yt-dlp>:$PATH python3 tools/watch/scripts/watch.py projects/<name>/final.mp4 --engine local --detail balanced --no-whisper --out-dir <dir>`.

## What works
- The hook lands: the counter reaches 244 as the word is said, over a montage of the repo's real effects.
- Real evidence carries the middle: the torch rendered by the repo's own code, the default vs blue palette side by side, the code next to the effect it makes, real engine logos.
- Whisper heard the script almost exactly (only "They're" heard as "A").

## What to fix (timestamp: what a viewer sees -> fix)
| t | problem | fix |
|---|---|---|
| 10 s | the dots transition covers the host's face for half a second | transitions run behind the host layer, or skip the host area |
| 29 s | "Export a sprite sheet" sits over an empty stage for ~1.5 s until the logos arrive | show the 4 tiles dimmed from the start, light each one on its name |
| 32 s | "My favorite part is the acting": the clip is a tiny figure on black for 1.5 s, the idea is not visible | crop and zoom the clip onto the character (2x), freeze-frame + label "wind-up / freeze / reel" ON the clip at each word |
| 37-40 s | the sword combo figure is small in a wide box | same crop/zoom |
| 41-42 s | "There's even a Claude Code skill": the flow card is empty (only its title) for ~2 s | show the 4 nodes dimmed at once, light them on "draft, render, look, refine" |
| 47 s | the first catch chip fades in slowly while the voice is already past it | enter on the word, 0.24 s like the others |
| 49 s | "Star it" (next scene) draws over "The catch" (old scene): two scenes' text overlap for a few frames | old blocks finish exiting before new ones enter |
| several | caption chunks of one word ("Code", "first.") | merge a lone word into the previous chunk |
| all | **the host** barely moves (hands at rest 67 %), reads as a generic doll; the body/arm join looks like tubes attached | new character, chosen by the user (see `docs/cast/`) |

## The explanation itself
It says WHAT pixelfx is clearly. It is weaker on WHY you'd care and WHO it is for:
1. Add a one-line "before": hand-drawing one fire animation frame by frame takes hours; here it is one import.
2. The acting scene should SHOW the three beats on the clip in sync with "winds up / freezes / reels", not just name them in chips.
3. Say who it is for in the first 10 s ("if you make browser or indie games").
4. End: the CTA is fine; the hook echo ("all of them are free") could return in the last line.

# Reference analysis (15 videos, 720x1280, 30 fps, 18-67 s)

Method: every frame of every video was diffed (motion per frame, brightness, saturation), audio was transcribed with word timestamps (faster-whisper), loudness measured in speech vs gaps, and a 1-fps contact sheet of each video was read by eye, plus dense (every 2-3 frame) strips of card entrances and transitions. Numbers below are measured, not guessed. Content, wording, brands and layouts of the references are NOT reused; only the grammar.

## The 4 looks that appear
| look | videos | bg | captions | host |
|---|---|---|---|---|
| board, white | v01 v08 v12 v15 | paper #FAF7F2 + faint dot grid | 1 line, 2-4 words, reveal word by word, accent word in serif italic, small (top 15% or bottom 70%) | v01 cartoon, v12 tiny icon, v08/v15 none |
| board, black | v04 v07 v13 v14 | near black + warm radial glow + grid | bottom, keyword inside accent pill/box, bold sans | v07 cartoon bust, others none |
| host, light | v02 v03 v05 | beige / flat colour block / dark section | top, grey text that darkens as spoken, keyword white pill | curly hoodie avatar, bottom-right, half cropped |
| host, colour | v06 v09 v10 v11 | gradient / royal blue / light-dark alternation | top small or bottom pill | cap + glasses avatar bottom-centre (v10) |

## Numbers that matter
- Hook: first word at 0.00 s in 15/15 videos (audio is trimmed). Frame 0 already shows the promise (number, "9 repos", "10x faster", a counter running).
- Speech rate 2.5-3.9 words/s (median 3.3). Pauses > 0.4 s: 1-21 per video, only at section changes.
- Visual change events (frame diff spike > 2.0, merged within 0.27 s): host styles 8.8-15.7 per 10 s, median gap 0.53-0.83 s. Board-only listicles 3.4-4.4 per 10 s (median gap 1.1-2.4 s) but those use a counter/avatars ticking constantly. Longest fully still stretch: 0.1-0.7 s (host styles), up to 3 s only when a screen recording plays.
- Hard cuts: 0-5.3 per 10 s. Most "cuts" are card swaps inside one persistent frame, not cuts.
- Scene = one sentence/clause = 2-4 s. Items in a list: 6-9 s each (name, problem, one proof, "free" tag).
- Voice: -17 dB RMS median in speech, peaks -9 to -12 dB. Gap level -20 to -41 dB (music bed -20/-27 dB in v01 v08 v10 v11 v12, nearly none in v02 v04). So music, when present, sits 6-10 dB under speech.

## Animation grammar (frame counts at 30 fps)
- Card enter: from 0.90-0.94 scale, 24-30 px lower, 40 % opacity + soft blur, settles in 6-8 frames with a 4-6 % overshoot; soft shadow; 1-3 degree tilt that straightens. Exit: 4-5 frames fade + scale 0.96 + blur.
- Price/number swap: old value gets a strike-through draw (3 frames), new value ($0) arrives blurred and large, resolves in 6-8 frames, a green/accent chip ("6 months free", "Free") pops 4 frames later.
- Counters count up to the spoken number over 20-40 frames with ease-out (stars 83.2K, 1,000,000, 2.4M).
- Host: sprite/pose swap about every 1-1.5 s, always on a stressed word; arms rise to point/open palms; head tilts on questions; half-cropped at the bottom edge, right third or centre. Swap = no tween (cartoon sprites), which reads as cheap when it repeats. We tween instead.
- Transitions seen: (1) card swap in a persistent frame (90 % of changes); (2) halftone dot wipe, diagonal, about 20 frames, black for 2-3 frames (v15 at section changes); (3) black flash/dissolve at section change (v03, v05); (4) spotlight cone + zoom reveal (v07); (5) full-bleed colour block change per section (v02, v10, v11); (6) camera push-in on a UI screenshot with a red pen circle that draws (v09, v11).
- Progress furniture: top dashes `#1 ... #5`, "12/30 collected" counters, step numbers in a box (`1`, `2`), mono kicker `// zero + your first reel`. It tells the viewer where they are and makes the list feel finite.
- Captions: 2-4 words per chunk, break on commas/clauses, chunk replaced when the next clause starts, keyword (verb or number or tool name) emphasised by pill / colour / serif italic. Never more than 1 line pair. Located away from the host.

## Sourcing and evidence (what the stronger videos show)
Real UI screenshots (Claude app, GitHub repo page, terminal), real avatars and logos (v08 uses every author's avatar), real numbers with a visible source (stars, license, dates), UI mockups drawn to match the real thing (chat bubble, settings dialog, terminal), and the pen circle on the number that matters. Weak spots seen: claims shown with generic icons only, text too small to read on a phone (< 28 px at 1080 wide), card text that is unreadable noise.

## What we do better (design targets)
1. Real captured evidence + real avatars/README images instead of lookalike mockups; every number comes from the API with its source named.
2. Host is a rigged, continuously animated character (lip-sync from the audio, blinks, brows, head nods on stressed words, arms that move to a gesture chosen from the sentence), not 7 swapped sprites.
3. Every beat is anchored to a spoken word by timestamp (word timings measured on the real voice), so visuals land on the word, not near it.
4. Text never smaller than 30 px (1080 wide); captions kept clear of the host; QA tool fails the build otherwise.
5. Sound: voice + soft music bed (-24 dB, ducked under speech) + one SFX per visual event, all generated locally and anchored to the same timestamps.

## Ravi reference (reel "03 step 1 desktop app", 65.6 s, 720x1280)
Measured from frame strips at 30 fps and 0.2 s steps.
- **Page:** greige paper with fine grain, mono eyebrow top-left (`// 03 - step 1 - desktop app`), `STEP 1/6` top-right with the number in orange, a huge heavy title with one orange highlighted word, cards with a halftone shadow, a small "time card" widget bottom-left, the avatar bottom-right.
- **Avatar:** stylised, shaded, front-facing; curly hair, trimmed beard, black hoodie with an orange pixel mark; chest-cropped behind a laptop edge.
- **Motion:** the body stays; a hand layer pops in from the side (point toward the card, finger up, open palm, thumbs up with a wink, magnifier, chin-hand) and drops away between beats; the face keeps eye contact, head sways slightly, mouth follows the voice.
- **Built:** cream theme, STEP counter, Ravi (hand pop-in with overshoot, planned gestures). **Not built yet:** halftone card shadows, the time-card widget, magnifier/chin-hand poses, wink.

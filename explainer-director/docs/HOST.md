# The host

## Ravi (`"hostLook": "ravi"`, best match for the cream-paper reels)
Built from the reference reel "03 step 1 desktop app" (see REFERENCE-ANALYSIS.md, section "Ravi reference"). Everything is drawn in `engine/ravi.mjs`, no picture files.
- **Look:** shaded semi-realistic cartoon. Dense curly hair (cached curl layers), almond eyes with iris and catch-light, trimmed beard with moustache and chin tuft, black hoodie with hood, drawstrings and a small pixel mark in the film's accent colour. Bottom-right, cropped at the chest, a laptop edge in front.
- **Movement rules taken from the reference:** the body never swaps drawings; the hand is a separate layer that slides in from the lower left with a small overshoot, holds for the sentence, then leaves without bouncing; the face stays on the camera (eyes go to the card only on `point`/`think`); head sways and nods on keywords; blinks, tiny saccades, phoneme mouth shapes with teeth and tongue.
- **Hands:** point (toward the card), finger up (counting, "first"), open palm (explain, present, shrug, wow), stop palm, thumbs up. Gestures come from the same planner as the other hosts, so lint and the critics work unchanged.
- **Themes:** `white`, `cream` (greige paper, near-black ink, "STEP n/N" counter top-right) and `black` (soft light behind him, lighter hoodie so it does not vanish).
- Preview: `node tools/ravi_sheet.mjs <dir>` writes `ravi_poses.png` and `ravi_faces.png`.


## Leo (default for new films: `"hostLook": "leo"`), chosen by the user
- **Body:** Open Peeps drawings by Pablo Stanley (CC0), vector data from `@opeepsfun/open-peeps` (MIT) in `assets/peeps.json`. Arms and hands are an artist's drawings, so they are correct by construction.
- **Head: ours, front view** (`head()` in `leo.mjs`): symmetric skull, two ears, afro curls, bangs and a front goatee, so he looks at the viewer. The Open Peeps head is a side view and cannot face the camera. Each body is shifted so its neck sits under the head (`NECK` table), and the V-neck of `Whatever` is overpainted with the `Tee` round collar, so the shirt neckline is the same in every pose.
- **One outfit:** the shirt colour is set to ink, which turns four different bust drawings into the same plain black tee: `Tee` (rest), `Explaining` (hand on chest, open palm), `Whatever` (both palms up), `TeeArmsCrossed` (arms crossed).
- **Face: ours** (`engine/leo.mjs`), drawn in the same ink style so it can move: ink-oval eyes with a catch-light, blinks (and the odd double blink), small saccades, eyes to the card on `point`; thick brows (raise, worry lifts the inner ends, frown drops them plus a crease, think lifts one); the Open Peeps "3" nose; a mouth with 8 visemes driven by the phonemes the voice model reported (closed M/B/P, teeth on lip F/V, teeth S/Z, T/D/N/L, wide EE, open AH, round OO, schwa), scaled by loudness, read 35 ms ahead; happy squint, surprised white eyes. Beard order: full goatee, then the open mouth over its tuft, then the mustache on the top lip.
- **Gestures to poses:** the shared planner (`planGestures` in `host.mjs`) decides WHEN and WHY; `MAP` in `leo.mjs` turns a gesture into a body pose and a face: explain/count/point -> Explaining; free/present/wow/question -> Whatever with the matching face; warning/"but" -> TeeArmsCrossed with a frown. Rest = Tee. A pose arrives 0.12 s before its word and holds 1-1.6 s.
- **Pose changes are cuts**, like drawn animation, with a ~2 % stretch that settles in 8 frames. A dissolve was tried and rejected: two half-transparent bodies read as a ghost.
- **On black boards** a soft paper-coloured light sits behind Leo so the black ink reads.
- Sheets: `node tools/leo_sheet.mjs <dir>` writes `leo_poses.png` and `leo_faces.png` (expressions + mouth shapes). Current ones: `docs/cast/leo_*.png`.
- Limits: four arm poses (no finger counting, no pointing up in the same outfit); the head turns only a few degrees; the mouth sits partly under the mustache, so lip-sync is smaller than on a clean-shaven face.

## Rig hosts (`kai`, `mira`; `engine/host.mjs`, `engine/cast.mjs`)
Continuous IK arms and fingers, same face logic. Kept for films that need counting or pointing gestures. Options shown to the user: `docs/cast/overview.png`.

- **Gestures are events, not a cycle.** `planGestures` (host.mjs) turns the script into [{t, gesture, why}]: the stroke lands on the word `t`; the arm starts rising 0.46-0.62 s before (min-jerk curve), holds 0.8-1.5 s, returns in 0.6 s. Triggers: "One/Two/..." at the start of a scene -> countN; the card ringing or clicking something -> point; free/open/Apache -> thumbs (max 3); but/warning/alpha -> stop (max 2); a question -> think; thousand/million -> wow (max 2); you/your/try in the last scene -> present; a gap > 8 s with no gesture -> open palms on the first word after a comma. At least 2.4 s between gestures; the stronger one wins a clash. `"host":[["word","gesture"]]` in a scene overrides (priority 10).
- **Arms**: two-bone IK (upper 215, forearm 205 px) with a FIXED elbow side per arm, so the elbow never flips. Arms hang at rest with hands below the frame. No springs, no loudness beat, no idle hand drift.
- **Face**: blink every 2-5 s, brows and smile follow the gesture, gaze toward the camera by default and toward the card on `point`, one small nod on each gesture.
- **Mouth**: the TTS model reports every phoneme with its duration (`timing.json -> scenes[].ph`). Each phoneme maps to a viseme: closed (m b p), teeth on lip (f v), round (o u w), spread (i e), open (a), teeth (s z sh ch), neutral (t d n l r k g). The shape is read 35 ms ahead, smoothed over 30 ms, and the opening is scaled by loudness (0.35 + 0.65 x level). On a bearded look the beard is cut away around the mouth.
- **Looks**: `kai` (curly hair, beard, hoodie) and `mira` (bun, glasses, coral top). New look = one entry in `LOOKS`. On black boards the outfit is lightened automatically.

Check the rig without rendering a film: `node tools/host_preview.mjs kai out.png` (every gesture on one sheet; `NAMES=point,wow,count3` for a subset). Rig metrics for a real film: `node tools/lint.mjs projects/<name>`. Always look at it after changing a pose: IK elbows flip when a wrist target is too close to its shoulder (keep wrist-shoulder distance above about 120 px and x beyond the shoulder x).

## Ravi face update (unslop reel)
Narrower jaw, taller curls, a beard with a hard cheek line-up, softer cheek highlight, hands pulled beside the face instead of the chest. Captions: spoken words in `Body`, keywords in `Display` at 1.1x with an accent colour, a halftone-dot shadow (`dotShadow` in `engine/core.mjs`) and a dotted underline. On the cream theme cards get a halftone shadow (`shadowBox` in `engine/devices.mjs`, cached per card size: uncached it made frames 7x slower).
`slider` block: before/after wipe on a `reveal` event, `ring` events (x, y, rx, ry as fractions of the image).

## V4 (Ravi smaller, lit)
Ravi scale is 0.72 (was 0.8). He is painted into a layer with a warm key light, a floor shade and an accent rim light (alpha 0.3 on cream/white, 0.4 on black), and the brows lift on key words. Captions sit in their own zone (`{x:60,y:150,w:960,h:250}`), at most 2 balanced lines, so they cannot touch the stage (`y:430`).

## V5 rig (Ravi)
Both arms are drawn: the upper arm hangs from the shoulder toward the wrist (no folding when a hand is near the shoulder), the wrist rotates independently of the forearm, and there are 11 hand shapes (`point open palm stop thumbs fist claw chin c1..c5`) plus props (magnifier, card). The bust leans from the hips, shrugs, turns the head and shifts weight on its own (`ctl` springs in `buildRavi`). Expressions are spring-blended presets (`rig.mjs EXPR`: neutral happy smiling excited surprised shocked confused thinking serious frustrated sad laughing skeptical curious) with a lowered upper lid and one brow lifted by itself for the skeptical and thinking looks. Gestures live in `rig.mjs G` as data (wrist target, hand shape, aim at an anchor, motion during the hold). Where he stands comes from the scene's `comp` (`COMPS`); a flip mirrors him and he drops out of frame, turns and rises on the other side. Not built: finger-level articulation beyond the 11 shapes, a wink, a full-body (standing) view.

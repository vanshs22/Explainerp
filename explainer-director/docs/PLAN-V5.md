# PLAN V5: from "cards plus a host" to a directed film

Benchmark: the cream "reel kit" reference (`Reference vids/…AQNKN1gBp…`, 65 s) against our `projects/unslop` (V4, 90.2 overall). Both were read frame by frame (1 frame per 4 s sheet, plus the V3 dense strips in REFERENCE-ANALYSIS.md).

## Gap analysis (what the reference does, what we do, why)

| area | reference | ours (V4) | root cause in the code |
|---|---|---|---|
| Composition | every scene is a designed object: tilted overlapping windows, phones, a keyboard, a waveform, a receipt, a laptop. The hero object overlaps the host's shoulder | one vertical stack (caption, headline, one flat card, chips), 6 of 13 scenes are mostly empty paper | `layout()` has one stage rect; `slotRect` only knows `main/top/bottom`; blocks have no rotation or layering |
| Host body | head sways, shoulders move, a hand layer swaps between 8+ props and poses (point, finger up, magnifier, chin hand, thumbs up, wink) | bust never leans, 5 hand shapes, one arm (viewer left) on a straight line from a fixed point, no elbow | `ravi.mjs` `arm()` is a rigid bar to a fixed wrist table `HANDS`; `buildRavi` has only `hand/handK` |
| Host acting | face changes with the sentence (squint on a joke, raised brow on a question, o-mouth on a number) | one expression family (smile + brow lift), no asymmetry, no eyelid, no laugh or sad | no emotion layer, only per-gesture face tweaks |
| Host in the scene | hand points at the card, looks at it, holds a magnifier over it | points at nothing; looks "up left" for every point | gestures carry no anchor; the host knows nothing about block rects |
| Host position | always bottom-right, but cards overlap him and the last scene goes full-bleed red | fixed position, never overlaps, never changes size | `at` is one constant |
| Overlays | 3 or 4 layers per scene, each arrives differently (slide, pop, type, stamp), small details (cursor, checkmarks, a stamped "5") | one entrance for every block (expo rise + 3 % scale) | `frame.mjs` has one `inK` curve for every block type |
| Typography | headline in heavy caps with a numbered orange box, one keyword boxed, mono kicker; small notes drawn by hand | good headline and caption fit (V4), but no keyword boxes, slams or letter reveals, hierarchy is flat | `hero` is the only title device |
| Transitions | card swaps in a persistent frame, a few push-ins, a colour-block finale | dots, push, wipe, flash only, all cut-based, no shared element, no iris or zoom through | transitions are overlays on a hard cut; blocks fade out at the boundary |
| Furniture | step counter, mono eyebrow, a stopwatch widget that keeps ticking | eyebrow and step counter only | nothing persistent besides text |
| Direction | each scene has a purpose (promise, step, proof, payoff) and the host reacts to it | a one-to-one map from sentence to card | the storyboard is hand-written and nothing reasons about beats |

## What is built (all in `engine/`, nothing hardcoded per video)

P0 Character: `ravi.mjs` rig v2 (two IK arms with elbows, wrist angle, 11 hand shapes, props, body lean, shoulder shrug, head turn, weight shift, idle noise), 14 expressions blended by spring, gestures aim at an anchor. P1 Composition: `comp` presets per scene (stack, hero, close, left, full, statement), block `rot`, `over`, `move` (shared-element tween), host placement tween. P2 Motion graphics: `motion.mjs` (spring, six entrance and exit styles by role), `devices2.mjs` (collage, phone, window, notify, chat, timeline, table, callout, spotlight, receipt, kinetic). P3 Transitions: zoom-through, whip pan with parallax, iris, morph (via `move`), plus the existing dots, wipe, flash. P4 Direction: `direct.mjs` reads sentence, blocks and words and writes `direction.json` (beats, emotion, gesture, anchor, placement, transition, entrance). P5 QC: `tools/critic/direction_critic.py` scores the rig and the plan, not just the render.

## Honest limits
- The director is rule based (lexical cues), not a language model. The visual concept per scene (which devices to use) is still authored in `make_storyboard.py`; the director chooses everything about acting, placement, camera, entrance and transition.
- The voice, music and mix are unchanged from V4.

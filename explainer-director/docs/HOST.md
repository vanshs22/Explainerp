# The host (engine/host.mjs)

Not swapped sprites. One rig, all continuous:
- **Arms**: two-bone IK (upper 215, forearm 205 px) from each shoulder to a wrist target; each wrist target, each finger (5 independent extensions 0..1), hand roll, head tilt/turn/nod, brows, smile, gaze and lean is a damped spring. A new gesture changes the targets, the springs make the motion (0.3-0.5 s, slight overshoot).
- **Face**: blink every 2-5 s (6 frames), brows raise/furrow with the sentence, gaze looks at the camera in the first 1.2 s and the last 3.5 s, at the card otherwise; mouth opening = loudness, mouth width = spectral brightness of the real narration (`timing.json -> env`).
- **Emphasis**: every key word (caption keyword, number, anything an event anchors to) kicks the head with a nod; held gestures beat with the voice (hands lift with loudness) so the host never freezes.
- **Gestures** (`G` in host.mjs): rest, explain, explainL, explainR, present, point, pointL, count1..count5, shrug, think, wow, thumbs, stop, balance. Rest = arms hang, hands below the frame.
- **Director** (`autoCues`): scene opens with `countN` on "One/Two/..", else `think` on a question, else cycles explain/explainR/present/explainL/balance. Word rules: free/open/star -> thumbs, but/alpha/never -> stop, how/why/what -> think, insane/thousand/million/viral -> wow, this/repo/check -> point, you/your/try -> present, or/versus -> balance, maybe/if -> shrug. Manual cues (priority 3) beat rules (2) beat the cycle (1). A gesture lasts at least 0.6 s and is refreshed every 1.3 s.
- **Looks**: `kai` (curly hair, beard, hoodie) and `mira` (bun, glasses, coral top). New look = one entry in `LOOKS` (skin, hair, hairStyle curly|bun, beard, glasses, top colours). On black boards the outfit is lightened automatically.

Check the rig without rendering a film: `node tools/host_preview.mjs kai out.png` (every gesture on one sheet; `NAMES=point,wow,count3` for a subset). Always look at it after changing a pose: IK elbows flip when a wrist target is too close to its shoulder (keep wrist-shoulder distance above about 120 px and x beyond the shoulder x).

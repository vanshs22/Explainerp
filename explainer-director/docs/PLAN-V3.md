# Plan v3: what we lack, what we add, how we know it worked

Method: the 15 references (`REFERENCE-ANALYSIS.md`), our own films frame by frame, and nine community skills read on GitHub (links at the bottom). "Gap" = a difference a viewer can feel.

## 1. Gap analysis

| area | what top videos do | what we did (v2) | gap | fix in v3 |
|---|---|---|---|---|
| **Story / script** | one promise, one hard number in the first 8 words; an open loop; proof; a caveat; a payoff that echoes the hook | written by hand, checked only for words/s | no measure of hook strength, specificity, structure, honesty | script critic (10 dimensions), story format library, hook patterns, "mute test" in the storyboard critic |
| **Visual depth** | gradient mesh, soft glow, grain, vignette, a colour that changes per section | flat paper/black with dot grid | looks flat next to the references | 5-layer background (mesh, grid, content, grade, grain+vignette), 6 palettes, section colour moods |
| **Motion quality** | entrances animate 2-3 properties, stagger 3-6 frames, exits faster than entrances, nothing static > 2 s, motion blur | one ease, no motion blur, some blocks static | fast moves look stepped | 3-sample temporal motion blur, spring presets, stagger helper, idle breathing on held cards |
| **Cuts and transitions** | one transition per boundary, varied, on a semantic change | dots wipe, flash, tone flip | repetitive, not planned | 6 transitions (dots, push, wipe, zoom-through, card morph, dissolve), planner rule: never the same twice in a row, only at section edges |
| **Overlays / devices** | the picture is the proof: real UI, logos, numbers, code | 13 devices, hand icons | no code window, flow, timeline, logo grid, photo | lucide (2,487 icons) + simple-icons (3,476 brand logos); new devices `code`, `flow`, `logos`, `timeline`, `photo` |
| **Character** | pose changes on the right word, face reacts | rigged host, planned gestures, visemes | stiff torso, eyes never leave the camera, one outfit | torso lean, eye saccades, head turn to the card, hair/cloth lag, outfit follows the board |
| **Design system** | consistent type scale, spacing grid, one hero colour | ad-hoc sizes | no tokens, text sizes vary by block | `theme.mjs` tokens (type scale 34/44/56/72/112, 8 px grid), contrast check |
| **Sound** | clean voice, soft music bed 6-10 dB under, small real UI sounds | synthetic blips and a pad | blips sound toy-like; music is a drone | Kenney CC0 UI sounds (100 files) mapped per event with variants; a generated beat + bass + arp bed ducked under speech; riser into transitions |
| **Whisper** | used to time words | removed in v2 (the TTS model gives exact times) | no independent check of what the voice actually says | whisper (small.en) is now the **voice critic**: word error rate vs the script, mispronounced words, timing disagreement, subtitle export |
| **Critics** | a second pair of eyes before the render | `lint.mjs` + `qa.py` | nothing scores script, frames, voice or character; no pass/fail gate | `critic.py` with scores per dimension, a ranked fix list, and gates before and after the render |
| **Evidence** | real screenshots, avatars, counters | README images, API numbers | pictures are chosen by hand | image picker ranks README images by size/aspect/contrast; claims table (claim, value, source, date) must cover every number |

## 2. What we adopted (and why)
| tool | use | licence |
|---|---|---|
| lucide | 2,487 line icons as vector data -> one `icon` call | ISC |
| simple-icons | 3,476 brand logos (single path + brand colour) for tools, languages, platforms | CC0 |
| Kenney Interface Sounds | 100 UI sounds, replace the synthetic blips | CC0 |
| faster-whisper | independent speech recogniser: WER, pronunciation, caption export | MIT |
| RapidOCR (onnxruntime) | reads every rendered frame: legibility, clipping, text size | Apache-2.0 |
| pyloudnorm, jiwer, textstat, librosa | loudness (BS.1770), word error rate, readability, pitch variety | MIT / MIT / MIT / ISC |
| ideas from community skills | see the list below | their repos |

Ideas taken, not code: motion rules (no linear easing, 2-3 properties per entrance, stagger, exits faster, layered backgrounds, idle micro-motion, render-look-fix loop); QA probes (caption contrast, sync drift, phone-speaker mix); measurable gates (music 4-6 dB under speech, -14 LUFS, true peak <= -1 dB); the **mute test** (can a viewer follow with the sound off?); the **surprising-picture test** (does the picture explain the mechanism faster than the literal one?); independent judges; fact-check table.

## 3. The critic system (what scores what)
`tools/critic/critic.py <project> <stage>`; every stage returns 0-100, per-dimension scores, and a fix list that names the scene, the field and the change. Overall = weighted mean; **pass = overall >= 85, no stage < 75, no blocker**.

| stage | runs | looks at |
|---|---|---|
| `script` (before voice) | text | hook, specificity, clarity (sentence length, reading level), structure, pacing, honesty (caveat, sourced numbers), repetition, CTA, open loops, jargon |
| `storyboard` (before render) | compile + timing | coverage (every sentence and number has a picture), mute test, overlay budget and bursts, device variety, evidence ratio, layout collisions, text size and contrast, scene length, transition plan, host plan |
| `frames` (after a draft render) | stills at scene key moments + OCR | legibility, clipped text, hierarchy, balance, whitespace, contrast, host/card overlap; produces the contact sheet for the human/LLM look and a rubric to fill |
| `voice` (after audio) | whisper + signal | word error rate, timing agreement, loudness/LRA/true peak, pace variance, pitch variety, silence, music-to-voice ratio, SFX density |
| `motion` (after render) | frames + rig | motion energy, dead stretches, jerk, thrust count, event-to-word lag, transition spacing, host gestures, lip-sync lag |
| `final` | all | merges the stages and the LLM visual review (`review/visual.json`) into one report with a grade |
`build.sh` runs `pre` (script + storyboard) before the voice and render and `post` (frames + voice + motion) after; a failed gate stops the build and prints the fixes.

## 4. Order of work
1. tools in (icons, sounds, OCR, whisper) 2. engine: layers, motion blur, palettes, transitions, devices, character 3. critics + scoring + gates 4. new topic: research, script (critic loop), storyboard (critic loop), draft render (frames critic + my visual review), final render (voice + motion + final) 5. docs, zip, PR.

## Sources
Hook / script structure: [Komet Media short-form template](https://www.kometmedia.com/tutorials/short-form-video-scripting-template), [hook framework](https://www.kometmedia.com/tutorials/hook-writing-framework-for-short-video), [Adwave scripting](https://adwave.com/resources/short-form-video-scripting) (paraphrased: hook, bridge, value, CTA; a job for every line).
Skills read: [haidrrrry/claude-remotion-skill](https://github.com/haidrrrry/claude-remotion-skill/blob/main/remotion-motion-graphics/SKILL.md), [Marwanenoudouar10/motion-explainer](https://github.com/Marwanenoudouar10/motion-explainer), [bestagentkits/motion-video-skill](https://github.com/bestagentkits/motion-video-skill), [goodnight000/cstack animated-video](https://github.com/goodnight000/cstack/blob/main/skills/animated-video/SKILL.md), also seen: PaulLemaistre/explainer-video, dmakam/explainer-video, CK42BB/vox-explainer-skill.
Assets: [Kenney interface sounds mirror](https://github.com/Calinou/kenney-interface-sounds) (CC0), [lucide](https://lucide.dev), [simple-icons](https://simpleicons.org), [RapidOCR](https://github.com/RapidAI/RapidOCR).

## Status (end of v3)
Done: icons (lucide + simple-icons), CC0 UI sounds (Kenney), fuller generated music, 5-layer background with grain and vignette, palettes, 3-sample motion blur, push and wipe transitions, devices clip/code/tiles/flow/chart, whisper as the voice critic, OCR frame critic, script/storyboard/frames/voice/motion critics with scores, gates in `build.sh`, `pronounce`, real clips by running the repo's own tools.
Not done: photo device, timeline, section colour-block backgrounds, shared-element card morph, a second human-grade host look test, a real listening pass, star-history (needs a token), live browser capture (glibc 2.34 here).

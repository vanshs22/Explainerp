# V6 roadmap: what is built, what is not, and the smallest upgrade for each

| roadmap item | status on `feature/explainer-director-v6` | smallest reliable upgrade for the rest |
|---|---|---|
| V6.0 stabilise V5 | done: empty opening frame fixed (it was real, found from pixels), card contrast on dark, tile lighting pulse, blank-frame and balance checks, regression tests (`node tests/run.mjs`, 32 checks, every older project still compiles and renders) | listen to audio (needs a human) |
| V6.1 creative director | partly: narrative analysis (13 beat classes, claim, tone, reaction), 16 visual patterns scored per scene with alternatives and continuity, `scene-direction/1` schema, `tools/autoboard.mjs` (script to storyboard) | a language-model pass that writes `"pattern"` overrides in `script.json` (the hook exists); patterns for physical demonstrations |
| V6.2 character | not extended: Ravi rig v2 is unchanged except wrist channels exposed to the zig-zag check | gesture phases as data (anticipation, contact, follow-through), a second expression layer for blends, finger-level hands, a contact constraint for UI touch |
| V6.3 composition | partly: plain-film compositions (stack, hero, full, statement), vertical centring, type scales with the stage | split screen, perspective, layers with depth and occlusion |
| V6.4 motion and camera | partly: board films get a stronger camera move; tile activation pulse | true pan / tilt / parallax needs per-layer depth in `frame.mjs`; draw-on, assemble, morph primitives |
| V6.5 critic v2 | partly: `render_critic.py` (pixels over time: opening frame, vertical balance, blank frames, character motion, expression visibility, hand jitter, review currency), findings with scene, time, evidence, severity, root cause and module; human approval gate | narrative critic beyond text coverage; contact accuracy once contact exists |
| V6.6 validation | two films from the same script (host cream, plain dark) | tests B and C (a character-driven topic, a cause-and-effect topic) |
| Style system | done as data: 4 presets, WCAG audit, automatic choice per topic | camera and transition rules are carried but only partly read by the engine |
| Sound and voice | not extended | voice presets with a listening pick; per-event sound design review by ear |
| Continuity | not built: object identity across scenes exists only through the `move` tween and shared block ids | a continuity manager that reuses block ids across scenes |

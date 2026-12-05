# Explainer Director

A skill for coding agents that makes short vertical explainer videos (1080x1920, 30-60 s) on a CPU-only machine: no browser, no GPU, no paid API.

```
git clone <this repo> && cd explainer-director
tools/setup.sh && source tools/env.sh
node tests/run.mjs
node tools/produce.mjs init demo --presentation host --background light --topic "How sourdough rises" --script examples/sourdough.txt
node tools/produce.mjs plan demo          # look at projects/demo/preview/contact.jpg, then:
node tools/produce.mjs approve-storyboard demo
node tools/produce.mjs render demo        # about 3 minutes on 8 cores
```

`SKILL.md` is the instruction file for the agent. `docs/V7.md` explains the architecture and what is and is not done. Licences of everything bundled are in `LICENSES.md`.

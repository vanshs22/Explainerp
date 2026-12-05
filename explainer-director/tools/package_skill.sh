#!/usr/bin/env bash
# tools/package_skill.sh [out.zip]: a lean, runnable copy of the skill (no benchmark videos, no caches, no Mixkit music).
# Includes the two benchmark projects as examples (storyboards, reviews and pictures; the finals are rendered again by `produce.mjs render`).
set -euo pipefail; cd "$(dirname "$0")/.."
OUT="${1:-../explainer-director-skill.zip}"; OUT="$(cd "$(dirname "$OUT")" && pwd)/$(basename "$OUT")"; STAGE="$(mktemp -d)/explainer-director"; mkdir -p "$STAGE"
git ls-files -z | grep -zvE '^(projects/(craft-anything|craft-board|phonebox|pixelfx|pixelfx-cream|unslop|unslop5|unslop6|unslop6plain)/|tools/watch/|docs/(cast|watch|PLAN-|ROADMAP|IMPROVEMENT|REVIEW-LOG|WATCH-REVIEW|LEGACY)|assets/music|projects/README)|^projects/.*\.(mp4|wav|mov)$|versions/.*\.jpg$' | xargs -0 -I{} cp --parents {} "$STAGE"/
rm -f "$OUT"; (cd "$(dirname "$STAGE")" && zip -qr "$OUT" explainer-director); echo "$OUT $(du -h "$OUT" | cut -f1) $(unzip -l "$OUT" | tail -1)"

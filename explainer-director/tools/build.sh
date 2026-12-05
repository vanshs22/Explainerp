#!/usr/bin/env bash
# tools/build.sh <project> [--scale 0.5] [--skip-voice] [--force] [--no-critic]
#   voice -> PRE gate (script + storyboard critics) -> render -> mix -> mux -> POST critics (frames, voice, motion) => <project>/final.mp4 + review/report.md
# A failed PRE gate stops the build before any rendering (--force overrides). POST results are printed and written to review/report.md.
# env: FFMPEG, PY (python with the packages from tools/setup.sh), KOKORO_DIR
set -euo pipefail
P=$1; shift; HERE=$(cd "$(dirname "$0")" && pwd); [ -f "$HERE/env.sh" ] && source "$HERE/env.sh"; PY=${PY:-python3}; FF=${FFMPEG:-ffmpeg}; export FFMPEG=$FF
SCALE=1; SKIP=0; FORCE=0; CRIT=1
while [ $# -gt 0 ]; do case $1 in --scale) SCALE=$2; shift 2;; --skip-voice) SKIP=1; shift;; --force) FORCE=1; shift;; --no-critic) CRIT=0; shift;; *) shift;; esac; done
[ $SKIP = 1 ] || $PY "$HERE/voice.py" "$P"
if [ $CRIT = 1 ]; then
  echo "== PRE gate (script + storyboard)"; if ! $PY "$HERE/critic/critic.py" "$P" --pre; then [ $FORCE = 1 ] || { echo "PRE gate failed: fix the list above (or --force)"; exit 1; }; fi
fi
node "$HERE/render.mjs" "$P" --scale "$SCALE"
$PY "$HERE/mix.py" "$P"
$PY "$HERE/loud.py" "$P/mix.wav" "$P/mix_norm.wav"
$FF -y -loglevel error -i "$P/video_silent.mp4" -i "$P/mix_norm.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$P/final.mp4"
echo "wrote $P/final.mp4"
if [ $CRIT = 1 ]; then echo "== POST critics (frames, voice, motion)"; $PY "$HERE/critic/critic.py" "$P" --post || echo "POST gate not passed yet: see $P/review/report.md"; fi

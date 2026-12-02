#!/usr/bin/env bash
# tools/build.sh <project> [--scale 0.5] [--skip-voice]   voice -> render -> mix -> mux  =>  <project>/final.mp4
# env: FFMPEG (path, default ffmpeg), PY (python with kokoro-onnx, faster-whisper, soundfile, scipy), KOKORO_DIR
set -euo pipefail
P=$1; shift; HERE=$(cd "$(dirname "$0")" && pwd); [ -f "$HERE/env.sh" ] && source "$HERE/env.sh"; PY=${PY:-python3}; FF=${FFMPEG:-ffmpeg}; export FFMPEG=$FF
SCALE=1; SKIP=0
while [ $# -gt 0 ]; do case $1 in --scale) SCALE=$2; shift 2;; --skip-voice) SKIP=1; shift;; *) shift;; esac; done
[ $SKIP = 1 ] || $PY "$HERE/voice.py" "$P"
node "$HERE/render.mjs" "$P" --scale "$SCALE"
$PY "$HERE/mix.py" "$P"
$PY "$HERE/loud.py" "$P/mix.wav" "$P/mix_norm.wav"
$FF -y -loglevel error -i "$P/video_silent.mp4" -i "$P/mix_norm.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest "$P/final.mp4"
echo "wrote $P/final.mp4"

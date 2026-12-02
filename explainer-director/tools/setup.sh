#!/usr/bin/env bash
# One-time setup (about 3 minutes, ~0.6 GB). The Kokoro file must be the one from the v1.1 release: it reports phoneme durations (exact word times + lip-sync). Creates .venv, installs node deps, downloads the Kokoro voice model. No account, no API key.
set -euo pipefail; cd "$(dirname "$0")/.."
python3 -m venv .venv && .venv/bin/pip install -q --upgrade pip && .venv/bin/pip install -q kokoro-onnx soundfile scipy numpy pillow opencv-python-headless imageio-ffmpeg faster-whisper rapidocr-onnxruntime pyloudnorm jiwer librosa num2words && .venv/bin/pip install -q --force-reinstall --no-deps opencv-python-headless
npm install --no-audit --no-fund
K=${KOKORO_DIR:-$HOME/.cache/kokoro}; mkdir -p "$K"
[ -f "$K/kokoro.onnx" ] || curl -L -o "$K/kokoro.onnx" https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/kokoro-v1.0.onnx
[ -f "$K/voices.bin" ] || curl -L -o "$K/voices.bin" https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/voices-v1.0.bin
cat > tools/env.sh <<EOF
export PY="$PWD/.venv/bin/python" KOKORO_DIR="$K"
export FFMPEG="\$($PWD/.venv/bin/python -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')"
EOF
echo "ok. Next: source tools/env.sh"

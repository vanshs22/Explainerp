#!/usr/bin/env python3
"""loud.py in.wav out.wav : two-pass EBU R128 loudnorm to -14 LUFS, true peak <= -2 dB (linear, no pumping), then a safety limiter."""
import json, os, re, subprocess, sys
FF = os.environ.get("FFMPEG", "ffmpeg"); src, dst = sys.argv[1:3]
T = "I=-14:TP=-2:LRA=9"
BUS = "acompressor=threshold=0.14:ratio=2.2:attack=12:release=140:makeup=1.6,alimiter=limit=0.72:level=disabled:latency=1"  # a gentle bus compressor + limiter: sound-effect peaks otherwise stop loudnorm short of the target
r = subprocess.run([FF, "-hide_banner", "-i", src, "-af", f"{BUS},loudnorm={T}:print_format=json", "-f", "null", "-"], capture_output=True, text=True).stderr
m = json.loads(re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", r, re.S).group(0))
f = f"{BUS},loudnorm={T}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,alimiter=limit=0.8:level=disabled"
subprocess.run([FF, "-y", "-loglevel", "error", "-i", src, "-af", f, "-ar", "48000", dst], check=True)

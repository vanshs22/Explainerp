#!/usr/bin/env python3
"""sheet.py <out.jpg> <img1> <img2> ...  -> labelled contact sheet (6 columns). Also used by qa to look at a film in one picture."""
import sys, os
from PIL import Image, ImageDraw
out, files = sys.argv[1], sys.argv[2:]
cols = min(len(files), int(os.environ.get("COLS", 6))); W = int(os.environ.get("TILE", 360)); ims = [Image.open(f).convert("RGB") for f in files]
H = int(W * ims[0].height / ims[0].width); rows = (len(ims) + cols - 1) // cols; sh = Image.new("RGB", (cols * W, rows * H), "white"); d = ImageDraw.Draw(sh)
for i, im in enumerate(ims):
    x, y = (i % cols) * W, (i // cols) * H; sh.paste(im.resize((W, H)), (x, y)); d.rectangle([x, y, x + 70, y + 16], fill="black"); d.text((x + 3, y + 2), os.path.basename(files[i])[:-4], fill=(255, 255, 0))
sh.save(out, quality=85)

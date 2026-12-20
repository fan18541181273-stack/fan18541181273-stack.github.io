# -*- coding: utf-8 -*-
"""Auto-crop Onshape shadedview PNGs to the model, upscale, and normalize background."""
import os
import sys
from PIL import Image, ImageChops


def crop_one(path, outdir=None, pad=24, max_side=1800):
    raw = Image.open(path)
    if raw.mode in ("RGBA", "LA", "P"):
        raw = raw.convert("RGBA")
        bg = Image.new("RGBA", raw.size, (255, 255, 255, 255))
        im = Image.alpha_composite(bg, raw).convert("RGB")
    else:
        im = raw.convert("RGB")
    # bbox of anything not near-white
    gray = im.convert("L").point(lambda v: 0 if v > 248 else 255)
    bbox = gray.getbbox()
    if not bbox:
        return None
    l, t, r, b = bbox
    l, t = max(0, l - pad), max(0, t - pad)
    r, b = min(im.width, r + pad), min(im.height, b + pad)
    im = im.crop((l, t, r, b))
    scale = min(max_side / max(im.width, im.height), 6.0)
    if scale > 1.02:
        im = im.resize((int(im.width * scale), int(im.height * scale)), Image.LANCZOS)
    outdir = outdir or os.path.dirname(path)
    base, ext = os.path.splitext(os.path.basename(path))
    out = os.path.join(outdir, base + "_crop.png")
    im.save(out)
    return out, im.size


def main():
    roots = sys.argv[1:] or [r"research\mechanical\data\onshape"]
    n = 0
    for root in roots:
        for dirpath, _dirs, files in os.walk(root):
            for f in files:
                if f.startswith("render") and f.endswith(".png") and not f.endswith("_crop.png"):
                    p = os.path.join(dirpath, f)
                    try:
                        r = crop_one(p)
                        if r:
                            n += 1
                            print("OK", p, "->", r[1])
                    except Exception as e:  # noqa: BLE001
                        print("ERR", p, e)
    print("cropped", n)


if __name__ == "__main__":
    main()

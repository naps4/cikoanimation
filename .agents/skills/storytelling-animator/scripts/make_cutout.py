#!/usr/bin/env python3
"""
Auto background removal + white die-cut sticker outline generator using rembg + Pillow.

Usage:
  python make_cutout.py <input_image> <output_sticker.png> [--outline 14]
"""
import argparse
from pathlib import Path
from PIL import Image, ImageFilter
from rembg import new_session, remove


def make_sticker_cutout(input_path: str, output_path: str, outline_px: int = 14, max_size: int = 760, model_name: str = "u2netp"):
    img = Image.open(input_path).convert("RGBA")
    img.thumbnail((max_size, max_size), Image.LANCZOS)

    # 1. Remove background via lightweight rembg session (u2netp = 4.7MB, fast on CPU)
    session = new_session(model_name)
    cutout = remove(img, session=session)
    if not isinstance(cutout, Image.Image):
        from io import BytesIO
        cutout = Image.open(BytesIO(cutout)).convert("RGBA")

    # 2. Trim empty transparent margin
    bbox = cutout.getbbox()
    if bbox:
        cutout = cutout.crop(bbox)

    # 3. Pad canvas so white sticker outline & soft shadow never clip
    pad = outline_px + 20
    w, h = cutout.size
    canvas = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    canvas.paste(cutout, (pad, pad), cutout)

    # 4. Build crisp white die-cut outline from alpha channel
    alpha = canvas.split()[3]
    # Threshold alpha slightly so faint halo doesn't bloat outline
    clean_alpha = alpha.point(lambda p: 255 if p > 80 else 0)
    dilated = clean_alpha.filter(ImageFilter.MaxFilter(outline_px * 2 + 1))
    # Smooth outer edge
    dilated = dilated.filter(ImageFilter.GaussianBlur(1.2)).point(lambda p: 255 if p > 110 else 0)

    # Dark crisp comic outer rim (3px) behind white die-cut border
    rim_mask = dilated.filter(ImageFilter.MaxFilter(7))
    rim_layer = Image.new("RGBA", canvas.size, (24, 24, 27, 255))
    rim_layer.putalpha(rim_mask)

    white_layer = Image.new("RGBA", canvas.size, (255, 255, 255, 255))
    white_layer.putalpha(dilated)

    # Composite: dark rim -> white die-cut border -> original subject cutout
    result = Image.alpha_composite(rim_layer, white_layer)
    result = Image.alpha_composite(result, canvas)

    out = Path(output_path)
    out.parent.mkdir(parents=True, exist_ok=True)
    result.save(out, "PNG")
    print(f"[rembg] Saved die-cut sticker ({result.size[0]}x{result.size[1]}) -> {out}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("input", help="Input photo path")
    parser.add_argument("output", help="Output transparent PNG sticker path")
    parser.add_argument("--outline", type=int, default=14, help="White die-cut outline thickness in px")
    args = parser.parse_args()
    make_sticker_cutout(args.input, args.output, args.outline)

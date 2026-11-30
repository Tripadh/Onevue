#!/usr/bin/env python3
"""
Generates the placeholder imagery the templates ship with.

Deliberately local: no external image host, no network dependency, and the
media pipeline still works exactly as it does for an owner-supplied upload.
Each image is a two-stop gradient with a light sweep and a little grain, so it
reads as photographic texture rather than as a flat swatch.

    python3 scripts/generate-placeholder-media.py
"""
import os

import numpy as np
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "media")

IMAGES = {
    # name: (width, height, top colour, bottom colour, grain)
    "project-atlas": (1400, 900, (26, 42, 68), (10, 14, 22), 9),
    "project-harbour": (1400, 900, (74, 34, 40), (14, 12, 16), 9),
    "project-lantern": (1400, 900, (30, 52, 48), (9, 14, 14), 9),
    "project-quarry": (1400, 900, (44, 40, 62), (12, 11, 18), 9),
    "about-studio": (1200, 900, (38, 44, 58), (12, 14, 20), 7),
    "gallery-one": (760, 1000, (32, 38, 54), (10, 12, 18), 7),
    "gallery-two": (1000, 760, (62, 40, 36), (16, 12, 12), 7),
    "gallery-three": (760, 760, (28, 48, 44), (10, 14, 13), 7),
    "gallery-four": (760, 1000, (46, 46, 36), (12, 12, 10), 7),
}


def build_image(width, height, top, bottom, grain):
    """A diagonal two-stop gradient with a soft light sweep and film grain."""
    ys = np.linspace(0.0, 1.0, height)[:, None]
    xs = np.linspace(0.0, 1.0, width)[None, :]
    u = np.clip(ys * 0.72 + xs * 0.38, 0.0, 1.0)

    top = np.array(top, dtype=np.float64)
    bottom = np.array(bottom, dtype=np.float64)
    pixels = top + (bottom - top) * u[..., None]

    # A slow light band falling across the surface.
    band = np.sin((ys * 1.9) * np.pi) * 9 - 4
    pixels += band[..., None]

    # Deterministic grain, so the file is reproducible.
    noise = np.random.default_rng(7).normal(0.0, grain * 0.42, size=(height, width, 1))
    pixels += noise

    return Image.fromarray(np.clip(pixels, 0, 255).astype(np.uint8), "RGB")


def main():
    os.makedirs(OUT, exist_ok=True)
    for name, (w, h, top, bottom, grain) in IMAGES.items():
        path = os.path.join(OUT, f"{name}.jpg")
        image = build_image(w, h, top, bottom, grain)
        image.save(path, "JPEG", quality=84, optimize=True, progressive=True)
        print(f"{os.path.relpath(path, ROOT)}  {w}x{h}  {os.path.getsize(path) // 1024} KB")


if __name__ == "__main__":
    main()

"""Crop the supplied artwork into the social preview sizes.

The source image is a square lockup. Both outputs are pure crops: no added
text, borders, or overlays - just the HACKDEV wordmark on its background.
Run from the repository root: python brand/crop-social.py
"""

from PIL import Image
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "assets", "HACKDEV.jpeg")
OUT = os.path.join(ROOT, "assets", "og")
os.makedirs(OUT, exist_ok=True)

# Vertical centre of the wordmark in the 1600x1600 source (bbox y 717-906).
CENTER_Y = 812

source = Image.open(SRC).convert("RGB")


def crop_to_aspect(image, width, height, center_y):
    aspect = width / height
    crop_height = round(image.width / aspect)
    top = max(0, min(image.height - crop_height, center_y - crop_height // 2))
    box = (0, top, image.width, top + crop_height)
    return image.crop(box).resize((width, height), Image.LANCZOS)


crop_to_aspect(source, 1200, 630, CENTER_Y).save(
    os.path.join(OUT, "hackdev-og.png"), optimize=True
)
crop_to_aspect(source, 1500, 500, CENTER_Y).save(
    os.path.join(OUT, "hackdev-banner.png"), optimize=True
)

for name in ("hackdev-og.png", "hackdev-banner.png"):
    img = Image.open(os.path.join(OUT, name))
    print(name, img.size, os.path.getsize(os.path.join(OUT, name)), "bytes")

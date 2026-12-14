"""Regenerate favicon and app icons from the extracted HD letterforms.

Run from the repository root: python brand/build-icons.py
Inputs live in brand/work (letter-h.png, letter-d.png), extracted from the
source wordmark. Outputs go to assets/icons and ./favicon.ico.
"""

from PIL import Image, ImageDraw
import base64
import io
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORK = os.path.join(ROOT, "brand", "work")
ICONS = os.path.join(ROOT, "assets", "icons")
os.makedirs(ICONS, exist_ok=True)

BG = (1, 26, 15, 255)
H = Image.open(os.path.join(WORK, "letter-h.png")).convert("RGBA")
D = Image.open(os.path.join(WORK, "letter-d.png")).convert("RGBA")
RATIO = (H.width + 0.16 * H.height + D.width) / H.height


def lockup_hd(target_width):
    height = int(target_width / RATIO)
    hs = H.resize((round(H.width * height / H.height), height), Image.LANCZOS)
    ds = D.resize((round(D.width * height / D.height), height), Image.LANCZOS)
    gap = int(height * 0.16)
    canvas = Image.new("RGBA", (hs.width + gap + ds.width, height), (0, 0, 0, 0))
    canvas.alpha_composite(hs, (0, 0))
    canvas.alpha_composite(ds, (hs.width + gap, 0))
    return canvas


def compose(size, width_ratio, radius_ratio=0.22, full_bleed=False):
    if full_bleed:
        base = Image.new("RGBA", (size, size), BG)
    else:
        base = Image.new("RGBA", (size, size), (0, 0, 0, 0))
        draw = ImageDraw.Draw(base)
        draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=int(size * radius_ratio), fill=BG)
    content = lockup_hd(int(size * width_ratio))
    base.alpha_composite(content, ((size - content.width) // 2, (size - content.height) // 2))
    return base


for size in (16, 32, 48, 96):
    compose(size, 0.80, 0.20 if size <= 32 else 0.22).save(
        os.path.join(ICONS, f"favicon-{size}.png")
    )

compose(192, 0.80).save(os.path.join(ICONS, "icon-192.png"))
compose(512, 0.80).save(os.path.join(ICONS, "icon-512.png"))
compose(180, 0.72, full_bleed=True).save(os.path.join(ICONS, "apple-touch-icon.png"))
compose(512, 0.62, full_bleed=True).save(os.path.join(ICONS, "icon-maskable-512.png"))
compose(256, 0.80).save(os.path.join(ROOT, "favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)])

buffer = io.BytesIO()
compose(96, 0.80).save(buffer, format="PNG", optimize=True)
encoded = base64.b64encode(buffer.getvalue()).decode("ascii")
with open(os.path.join(ICONS, "favicon.svg"), "w", encoding="utf-8") as handle:
    handle.write(
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 96" role="img" aria-label="HackDev">\n'
        f'  <image width="96" height="96" href="data:image/png;base64,{encoded}"/>\n'
        "</svg>\n"
    )

print("icons written to assets/icons and ./favicon.ico")

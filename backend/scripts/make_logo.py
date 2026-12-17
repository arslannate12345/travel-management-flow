"""Generate the NESPAK block logo (NES / PAK two-row maroon blocks) as PNG.

High-resolution render for use on the official PDF letterhead.
"""
from PIL import Image, ImageDraw, ImageFont
import os

MAROON = (122, 28, 28)        # deep maroon from the official logo
WHITE = (255, 255, 255)

# Canvas: high-res so it stays crisp in the PDF
W, H = 1300, 1100
img = Image.new("RGB", (W, H), WHITE)
draw = ImageDraw.Draw(img)

# Block grid: 2 rows x 3 columns, with gaps
gap = 40
side = 360          # block width/height
x0, y0 = 70, 60
font_path = r"C:\Windows\Fonts\arialbd.ttf"

def find_font(size):
    for p in (r"C:\Windows\Fonts\arialbd.ttf", r"C:\Windows\Fonts\Arial Bold.TTF",
              r"C:\Windows\Fonts\calibrib.ttf", r"C:\Windows\Fonts\segoeuib.ttf"):
        if os.path.exists(p):
            return ImageFont.truetype(p, size)
    return ImageFont.load_default()

letters = [
    ["N", "E", "S"],
    ["P", "A", "K"],
]

f_letter = find_font(230)

for r in range(2):
    for c in range(3):
        bx = x0 + c * (side + gap)
        by = y0 + r * (side + gap)
        # maroon block with slightly rounded corners
        draw.rounded_rectangle([bx, by, bx + side, by + side], radius=26, fill=MAROON)
        # white letter centered on the block (negative-space look)
        ch = letters[r][c]
        bbox = draw.textbbox((0, 0), ch, font=f_letter)
        tw, th = bbox[2] - bbox[0], bbox[3] - bbox[1]
        tx = bx + (side - tw) / 2 - bbox[0]
        ty = by + (side - th) / 2 - bbox[1]
        draw.text((tx, ty), ch, font=f_letter, fill=WHITE)

# Crop tight to content
content_bbox = img.getbbox()
img = img.crop(content_bbox)
# Small white margin around
pad = 20
final = Image.new("RGB", (img.width + 2 * pad, img.height + 2 * pad), WHITE)
final.paste(img, (pad, pad))

out_paths = [
    os.path.join("backend", "static", "nespak-logo.png"),
    os.path.join("frontend", "public", "nespak-logo.png"),
]
for p in out_paths:
    os.makedirs(os.path.dirname(p), exist_ok=True)
    final.save(p, "PNG")

print("saved:", out_paths, final.size)

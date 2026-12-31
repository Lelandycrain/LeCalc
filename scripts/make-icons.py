from PIL import Image, ImageDraw
from pathlib import Path
root = Path(r'E:\workspace\DeepSeek harness workspace\LeCalc')
out = root / 'public' / 'icons'
out.mkdir(parents=True, exist_ok=True)
ACCENT = (179, 65, 19, 255)
CREAM = (255, 247, 237, 255)

def draw_mark(size, maskable=False, transparent=False):
    scale = 4
    S = size * scale
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        d.rectangle([0, 0, S, S], fill=ACCENT)
        inset = S * 0.18
    else:
        radius = int(S * 0.29)
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=radius, fill=ACCENT)
        inset = S * 0.05
    span = S - 2 * inset
    x0, y0 = inset, inset
    w = max(8, int(S * 0.085))
    def line(points):
        d.line(points, fill=CREAM, width=w, joint='curve')
        for px, py in (points[0], points[-1]):
            d.ellipse([px - w/2, py - w/2, px + w/2, py + w/2], fill=CREAM)
    left = x0 + span * 0.26
    top = y0 + span * 0.20
    bottom = y0 + span * 0.80
    line([(left, top), (left, bottom), (x0 + span * 0.52, bottom)])
    rx = x0 + span * 0.62
    line([(rx, y0 + span * 0.40), (x0 + span * 0.88, y0 + span * 0.40)])
    line([(rx, y0 + span * 0.60), (x0 + span * 0.88, y0 + span * 0.60)])
    return img.resize((size, size), Image.LANCZOS)

for name, size in [('icon-192.png', 192), ('icon-512.png', 512)]:
    draw_mark(size).save(out / name)
draw_mark(512, maskable=True).save(out / 'maskable-512.png')
# Android adaptive icon foreground (432x432 with transparent background, mark in safe zone)
fg = Image.new('RGBA', (432, 432), (0, 0, 0, 0))
inner = draw_mark(432, maskable=True)
# Use the full-bleed artwork as foreground too; it fills the adaptive background safely.
inner.save(out / 'adaptive-432.png')
print('icons written', sorted(p.name for p in out.iterdir()))

from PIL import Image, ImageDraw
from pathlib import Path
root = Path(r'E:\workspace\DeepSeek harness workspace\LeCalc')
res = root / 'android' / 'app' / 'src' / 'main' / 'res'
ACCENT = (179, 65, 19, 255)
CREAM = (255, 247, 237, 255)

def mark_image(size, mode='rounded'):
    scale = 4
    S = size * scale
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if mode == 'adaptive':
        d.rectangle([0, 0, S, S], fill=ACCENT)
        inset = S * 0.19
    elif mode == 'circle':
        d.ellipse([0, 0, S - 1, S - 1], fill=ACCENT)
        inset = S * 0.17
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.29), fill=ACCENT)
        inset = S * 0.05
    span = S - 2 * inset
    x0, y0 = inset, inset
    w = max(6, int(S * 0.085))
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

for density, factor in [('mdpi', 1), ('hdpi', 1.5), ('xhdpi', 2), ('xxhdpi', 3), ('xxxhdpi', 4)]:
    folder = res / ('mipmap-' + density)
    mark_image(int(48 * factor), 'rounded').save(folder / 'ic_launcher.png')
    mark_image(int(48 * factor), 'circle').save(folder / 'ic_launcher_round.png')
    mark_image(int(108 * factor), 'adaptive').save(folder / 'ic_launcher_foreground.png')
(root / 'android' / 'app' / 'src' / 'main' / 'res' / 'values' / 'ic_launcher_background.xml').write_text('''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#B34113</color>
</resources>
''', encoding='utf-8')
print('android launcher icons updated')

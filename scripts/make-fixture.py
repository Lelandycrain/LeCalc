from PIL import Image, ImageDraw, ImageFont
root = r'E:\workspace\DeepSeek harness workspace\LeCalc'
font_path = root + r'\node_modules\katex\dist\fonts\KaTeX_Main-Regular.ttf'
font = ImageFont.truetype(font_path, 96)
img = Image.new('RGB', (900, 320), 'white')
d = ImageDraw.Draw(img)
text = 'x + 1 = 2'
bbox = d.textbbox((0, 0), text, font=font)
w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
d.text(((900 - w) / 2, (320 - h) / 2 - bbox[1]), text, fill='black', font=font)
img.save(root + r'\fixtures\scan-xplus1.png')
print('saved', w, h)

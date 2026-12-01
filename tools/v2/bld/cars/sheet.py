# 对照图：上排参考图（前 3/4、后 3/4），下排渲染（前 3/4、后 3/4、侧面、驾驶座）→ docs/img/cars/<key>_对照.jpg
import sys, os
from PIL import Image, ImageDraw, ImageFont
R = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..', '..'))
key = sys.argv[1]; ref = sys.argv[2] if len(sys.argv) > 2 else key
def ld(p, w, h):
    im = Image.open(p).convert('RGB'); im.thumbnail((w, h)); bg = Image.new('RGB', (w, h), 'white'); bg.paste(im, ((w - im.width) // 2, (h - im.height) // 2)); return bg
W, H = 450, 350
top = [os.path.join(R, '参考图', '汽车', f'{ref}_{v}.png') for v in ('前', '后')]
bot = [os.path.join(R, 'docs', 'img', 'cars', f'{key}_{v}.png') for v in ('前', '后', '侧', '驾驶座')]
sh = Image.new('RGB', (W * 4, H * 2 + 30), 'white'); d = ImageDraw.Draw(sh)
try: f = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 18)
except Exception: f = None
for i, p in enumerate(top):
    if os.path.exists(p): sh.paste(ld(p, W * 2 if False else W, H), (W * i, 30))
for i, p in enumerate(bot):
    if os.path.exists(p): sh.paste(ld(p, W, H), (W * i, H + 30))
d.text((8, 4), f'{key}  上：参考图（前 / 后 3/4）  下：Blender 渲染（前 3/4 / 后 3/4 / 侧面 / 驾驶座）', fill='black', font=f)
out = os.path.join(R, 'docs', 'img', 'cars', f'{key}_对照.jpg'); sh.save(out, quality=88); print(out)

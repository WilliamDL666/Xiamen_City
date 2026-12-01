# 叠图：参考图 + Blender 透明底渲染（半透明叠上去，再描一圈渲染的轮廓），左右再并排原图 → docs/img/cars/<key>_叠图_<视角>.jpg
# python overlay.py <参考图 png> <渲染 png> <输出 jpg> [标题]
import sys
from PIL import Image, ImageFilter, ImageChops, ImageDraw, ImageFont
ref = Image.open(sys.argv[1]).convert('RGB'); ren = Image.open(sys.argv[2]).convert('RGBA').resize(ref.size)
a = ren.split()[3]
mix = ref.copy(); mix.paste(Image.blend(ref, ren.convert('RGB'), .55), mask=a)
edge = a.filter(ImageFilter.FIND_EDGES).point(lambda v: 255 if v > 40 else 0)
mix.paste((255, 0, 160), mask=edge.filter(ImageFilter.MaxFilter(3)))
W, H = ref.size; s = .5
out = Image.new('RGB', (int(W * s) * 3, int(H * s) + 30), 'white')
bg = Image.new('RGB', ref.size, (236, 239, 242)); bg.paste(ren.convert('RGB'), mask=a)
for k, im in enumerate((ref, mix, bg)): out.paste(im.resize((int(W * s), int(H * s))), (k * int(W * s), 30))
d = ImageDraw.Draw(out)
try: f = ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', 18)
except Exception: f = None
d.text((8, 4), (sys.argv[4] if len(sys.argv) > 4 else '') + '   左：参考图   中：同机位叠图（粉线 = 模型轮廓）   右：模型渲染', fill='black', font=f)
out.save(sys.argv[3], quality=90)

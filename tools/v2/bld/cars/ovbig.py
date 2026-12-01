# 大图叠图：参考图上画模型轮廓（粉）+ 模型的材质分界（青），方便逐处对
import sys
from PIL import Image, ImageFilter, ImageChops
ref = Image.open(sys.argv[1]).convert('RGB'); ren = Image.open(sys.argv[2]).convert('RGBA').resize(ref.size)
a = ren.split()[3]; rgb = ren.convert('RGB')
mix = Image.blend(ref, rgb, float(sys.argv[4]) if len(sys.argv) > 4 else .35)
mix = Image.composite(mix, ref, a)
edge = a.filter(ImageFilter.FIND_EDGES).point(lambda v: 255 if v > 40 else 0).filter(ImageFilter.MaxFilter(3))
ce = rgb.convert('L').filter(ImageFilter.FIND_EDGES).point(lambda v: 255 if v > 60 else 0)
ce = ImageChops.multiply(ce, a.point(lambda v: 255 if v > 250 else 0))
mix.paste((0, 200, 255), mask=ce); mix.paste((255, 0, 160), mask=edge)
mix.save(sys.argv[3], quality=88)

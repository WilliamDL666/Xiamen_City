# 把 blender_shops.py 渲出来的 16 张店内图（shop_00.png ~ shop_15.png）拼成游戏用的 4×4 大图
# 用法：python tools/v2/stitch_shops.py <渲染输出目录> [输出文件，默认 assets/mall/shop_interiors.jpg]
# 排法和 v2/mall.js 一致：店号 i 放在第 i//4 行（从上往下）、第 i%4 列；每格多大就按渲染图原尺寸拼（S3 高清版每格 2048×1152 → 整图 8192×4608）
import sys, os
from PIL import Image, ImageEnhance
src = sys.argv[1]
out = sys.argv[2] if len(sys.argv) > 2 else os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'mall', 'shop_interiors.jpg')
ims = [Image.open(os.path.join(src, 'shop_%02d.png' % i)).convert('RGB') for i in range(16)]
w, h = ims[0].size
atlas = Image.new('RGB', (w * 4, h * 4))
for i, im in enumerate(ims):
    if im.size != (w, h): im = im.resize((w, h), Image.LANCZOS)
    im = ImageEnhance.Brightness(ImageEnhance.Contrast(ImageEnhance.Color(im).enhance(1.32)).enhance(1.14)).enhance(.93)   # 游戏里橱窗前面有一层玻璃（偏白偏灰），这里先补饱和、对比，亮度压一点
    atlas.paste(im, ((i % 4) * w, (i // 4) * h))
atlas.save(out, quality=86, optimize=True, progressive=True)
print('stitched', atlas.size, os.path.getsize(out) // 1024, 'KB ->', os.path.abspath(out))

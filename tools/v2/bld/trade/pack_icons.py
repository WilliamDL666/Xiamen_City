# 把 trade_icons.py 渲的 512 图缩成 256×256 透明 webp。用法（项目根目录）：python tools/v2/bld/trade/pack_icons.py
import glob, os
from PIL import Image, ImageEnhance
for p in sorted(glob.glob('tools/v2/bld/trade/_out/*.png')):
    k = os.path.basename(p)[:-4]; im = Image.open(p).convert('RGBA')
    im.putalpha(im.getchannel('A').point(lambda v: max(0, min(255, round((v - 190) * 255 / 60)))))      # 早先渲的几张带一片地面影子：影子是半透明的，去掉，只留实物
    if not k.startswith('app_'): b = im.getbbox(); r = 490 / max(b[2] - b[0], b[3] - b[1]); c = im.crop(b); c = c.resize((round(c.width * r), round(c.height * r)), Image.LANCZOS); im = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); im.paste(c, ((512 - c.width) // 2, (512 - c.height) // 2))
    im = im.resize((256, 256), Image.LANCZOS); a = im.getchannel('A')
    im = ImageEnhance.Color(im.convert('RGB')).enhance(1.06).convert('RGBA'); im.putalpha(a); im.save(f'assets/ui/trade/{k}.webp', quality=90, method=6, exact=False); print(k)

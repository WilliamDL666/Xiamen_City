# 总预览图：14 张图标 + 8 件模型（正面、背面）。模型图先由 props_dump.mjs + props_preview.py 出到一个目录
# 用法（项目根目录）：python tools/v2/bld/trade/overview.py <模型预览目录> <三角面清单 txt>
import sys, re
from PIL import Image, ImageDraw, ImageFont
PV, TXT = sys.argv[1:3]; F = lambda s: ImageFont.truetype('C:/Windows/Fonts/msyh.ttc', s)
tris = dict(re.findall(r'(\w+)\s+三角面 (\d+)', open(TXT, encoding='utf-8').read()))
IC = [('haixian', '海鲜干货 · 新画'), ('xianyu', '鲜鱼 · 沿用'), ('tieguanyin', '铁观音 · 沿用'), ('xianbing', '馅饼 · 沿用'), ('niuzhatang', '牛轧糖 · 沿用'), ('mingxinpian', '明信片 · 沿用'), ('shuma', '数码配件 · 沿用'),
      ('chaowan', '童装潮玩 · 沿用'), ('shuiguo', '水果 · 沿用'), ('heijiao', '黑胶旧物 · 沿用'), ('cart', '小推车 · 新画'), ('crate', '货箱 · 新画'), ('app_trade', '行情 App · 新画'), ('app_news', '早报 App · 新画')]
MD = [('board', '行情牌'), ('stall', '掌柜摊位'), ('cart', '小推车'), ('crate_fish', '鲜鱼箱'), ('crate_dry', '干货箱'), ('crate_fruit', '水果箱'), ('crate_box', '纸箱'), ('crate_old', '旧物箱')]
W = 1680; o = Image.new('RGB', (W, 1330), (241, 235, 224)); d = ImageDraw.Draw(o); ink = (70, 56, 44); sub = (130, 112, 94)
d.text((30, 18), '交易行第一批：图标和摊位模型', font=F(30), fill=ink)
for i, (k, n) in enumerate(IC):
    x, y = 30 + i % 7 * 232, 74 + i // 7 * 262; d.rounded_rectangle((x, y, x + 220, y + 250), 14, fill=(252, 249, 242)); im = Image.open(f'assets/ui/trade/{k}.webp').convert('RGBA'); assert im.size == (256, 256), k
    s = im.resize((176, 176), Image.LANCZOS); o.paste(s, (x + 22, y + 10), s); d.text((x + 110, y + 198), n, font=F(17), fill=ink, anchor='mm'); d.text((x + 110, y + 226), k + '.webp', font=F(15), fill=sub, anchor='mm')
def cell(k, n, x, y, w, vs):
    d.rounded_rectangle((x, y, x + w - 12, y + 340), 14, fill=(252, 249, 242)); s = (w - 12) // len(vs) if len(vs) > 1 else min(w - 12, 310)
    for j, v in enumerate(vs): im = Image.open(f'{PV}/pv_{k}_{v}.png').resize((s, s), Image.LANCZOS); o.paste(im, (x + j * s + (w - 12 - s * len(vs)) // 2, y + max(0, (310 - s) // 2)), im)
    d.text((x + (w - 12) // 2, y + 318), f'{n}  {k} · {tris[k]} 面', font=F(17), fill=ink, anchor='mm')
for i, (k, n) in enumerate(MD[:3]): cell(k, n, 30 + i * 541, 606, 541, 'ab')
for i, (k, n) in enumerate(MD[3:]): cell(k, n, 30 + i * 324, 960, 324, 'a')
o.save('docs/img/trade/交易行第一批_总预览.jpg', quality=88)

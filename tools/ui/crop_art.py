# 从 参考图/UI 的效果图里裁插画素材 → assets/ui/img/（边缘做羽化，贴在奶油色卡片上不显框）
from PIL import Image, ImageDraw, ImageFilter
R = '参考图/UI/'
JOBS = [  # 文件, (x0,y0,x1,y1), 输出名, 羽化方式, 输出宽
  ('UI_00_风格板.png', (640, 0, 1672, 228), 'banner', 'bottom', 900),
  ('UI_00_风格板.png', (1392, 412, 1615, 635), 'stamp', 'circle', 220),
  ('UI_03c_手机钱包.png', (40, 365, 312, 622), 'purse', 'ellipse', 240),
  ('UI_05_小店.png', (218, 288, 440, 498), 'f_scm', 'ellipse', 220),
  ('UI_05_小店.png', (652, 296, 866, 486), 'f_hst', 'ellipse', 220),
  ('UI_05_小店.png', (1092, 300, 1308, 486), 'f_tsd', 'ellipse', 220),
  ('UI_05_小店.png', (208, 586, 444, 786), 'f_hlj', 'ellipse', 220),
  ('UI_05_小店.png', (652, 586, 868, 790), 'f_ywt', 'ellipse', 220),
  ('UI_05_小店.png', (1086, 580, 1306, 794), 'f_rz', 'ellipse', 220),
  ('UI_08_奖励弹窗.png', (1120, 250, 1628, 592), 'newday', 'round', 420),
  ('UI_02_开车HUD.png', (1256, 372, 1348, 462), 'rider', 'circle', 96),
  ('UI_03b_手机打卡.png', (78, 440, 272, 672), 'cat_gly', 'round', 300),   # 导览分类配图：鼓浪屿
  ('UI_03b_手机打卡.png', (78, 916, 272, 1146), 'cat_lc', 'round', 300),    # 老城 · 鹭江
  ('UI_03b_手机打卡.png', (78, 1380, 272, 1606), 'cat_xd', 'round', 300),   # 厦大 · 环岛路
  ('UI_11_导览.png', (1096, 190, 1620, 494), 'spot_rgy', 'round', 520),    # 日光岩
]
# 整张背景：加载画面（只要上半截，进度条那块不要）、开始界面
for f, box, name in [('UI_12_加载.png', (0, 0, 1672, 610), 'bg_load'), ('UI_13_开始.png', (0, 0, 1672, 941), 'bg_title')]:
    Image.open(R + f).convert('RGB').crop(box).save(f'assets/ui/img/{name}.jpg', quality=86, optimize=True); print(name)
for f, box, name, mode, W in JOBS:
    im = Image.open(R + f).convert('RGBA').crop(box)
    w, h = im.size; m = Image.new('L', (w, h), 0); d = ImageDraw.Draw(m)
    if mode == 'ellipse': d.ellipse((w * .06, h * .06, w * .94, h * .94), 255); blur = min(w, h) * .06
    elif mode == 'circle': d.ellipse((2, 2, w - 3, h - 3), 255); blur = 1.2
    elif mode == 'round': d.rounded_rectangle((0, 0, w - 1, h - 1), radius=int(min(w, h) * .12), fill=255); blur = 1
    else: d.rectangle((0, 0, w, h * .8), 255); blur = h * .12
    if name in ('f_scm', 'f_tsd', 'f_rz'): d.polygon([(0, 0), (w * .5, 0), (0, h * .42)], 0)   # 去掉左上角「新」字角标
    m = m.filter(ImageFilter.GaussianBlur(blur)); im.putalpha(m)
    im = im.resize((W, round(h * W / w)), Image.LANCZOS)
    im.save(f'assets/ui/img/{name}.png', optimize=True)
    print(name, im.size)

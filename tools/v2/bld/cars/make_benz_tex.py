# 奔驰内饰贴图（生图建模 2026-12-03，总策划：「奔驰车内饰要豪华一些」）—— 系统 Python + PIL 画，输出 tools/v2/bld/cars/tex/
# 参考：Wikimedia Commons「Mercedes-AMG S 63 E PERFORMANCE (W223) interior」「Mercedes-AMG G 63 (W463A) interior」
#   仪表：两个圆表（左速度、右功率）+ 中间车况；导航：浅色底图色块（路、水、绿地）+ 蓝色路线；木纹：深胡桃木开放纹；菱格：真皮绗缝
# python tools/v2/bld/cars/make_benz_tex.py
import os, math, random
from PIL import Image, ImageDraw, ImageFilter
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'tex'); os.makedirs(OUT, exist_ok=True)
random.seed(7)


def gauge(d, cx, cy, r, val, col, label_col='#cfe6ff'):
    d.ellipse((cx - r, cy - r, cx + r, cy + r), outline='#2c3e52', width=max(2, r // 14))
    for k in range(41):                                      # 刻度 240°
        a = math.radians(150 + 240 * k / 40); r0 = r * (.86 if k % 5 else .78)
        d.line((cx + math.cos(a) * r0, cy + math.sin(a) * r0, cx + math.cos(a) * r * .95, cy + math.sin(a) * r * .95), fill=label_col if k % 5 == 0 else '#5f7a96', width=3 if k % 5 == 0 else 1)
    a1 = 150 + 240 * val                                     # 发光的弧（已到的那段）
    d.arc((cx - r * .97, cy - r * .97, cx + r * .97, cy + r * .97), 150, a1, fill=col, width=max(3, r // 10))
    a = math.radians(a1); d.line((cx, cy, cx + math.cos(a) * r * .8, cy + math.sin(a) * r * .8), fill='#ff6a3d', width=max(3, r // 18))
    d.ellipse((cx - r * .12, cy - r * .12, cx + r * .12, cy + r * .12), fill='#1b2633', outline='#8fb4d8', width=2)


def cluster(w, h, fn):
    im = Image.new('RGB', (w, h), '#070b12'); d = ImageDraw.Draw(im)
    for y in range(h): d.line((0, y, w, y), fill=(7 + y * 10 // h, 11 + y * 14 // h, 20 + y * 22 // h))
    r = int(h * .4)
    gauge(d, int(w * .2), h // 2, r, .42, '#59c3ff'); gauge(d, int(w * .8), h // 2, r, .25, '#7fe0b0')
    # 中间：车况小图（车的俯视轮廓 + 档位 D）
    cx = w // 2; d.rounded_rectangle((cx - w * .07, h * .22, cx + w * .07, h * .78), radius=int(h * .12), outline='#9fc4e8', width=3)
    for sx in (-1, 1):
        d.rectangle((cx + sx * w * .075 - 4, h * .3, cx + sx * w * .075 + 4, h * .4), fill='#9fc4e8'); d.rectangle((cx + sx * w * .075 - 4, h * .6, cx + sx * w * .075 + 4, h * .7), fill='#9fc4e8')
    d.text((cx - 6, int(h * .05)), 'D', fill='#ffffff')
    d.line((w * .36, h * .9, w * .64, h * .9), fill='#2c3e52', width=3); d.line((w * .36, h * .9, w * .52, h * .9), fill='#59c3ff', width=3)
    im.save(os.path.join(OUT, fn)); return im


def navmap(w, h, fn, vertical=True):
    """导航：浅色底 + 绿地、水面、街道网格 + 蓝色路线 + 当前位置箭头；下面一条黑底菜单栏（奔驰 MBUX 风格）"""
    im = Image.new('RGB', (w, h), '#ece7dc'); d = ImageDraw.Draw(im)
    for _ in range(9): x, y = random.randint(0, w), random.randint(0, h); d.ellipse((x - 60, y - 40, x + 70, y + 50), fill='#cfe3b8')
    d.polygon([(0, h * .55), (w * .35, h * .48), (w * .5, h * .7), (w * .2, h), (0, h)], fill='#a9cfe8')    # 海
    for k in range(-2, 14):
        d.line((k * w / 9, 0, k * w / 9 + w * .25, h), fill='#ffffff', width=7); d.line((0, k * h / 10, w, k * h / 10 - h * .08), fill='#ffffff', width=5)
    d.line((w * .15, h * .05, w * .85, h * .95), fill='#f5c560', width=12)                                   # 高架（黄）
    pts = [(w * .5, h * .78), (w * .5, h * .55), (w * .68, h * .45), (w * .7, h * .2), (w * .85, h * .1)]
    d.line(pts, fill='#2f7df6', width=14, joint='curve')                                                    # 路线
    cx, cy = pts[0]; d.polygon([(cx, cy - 26), (cx - 18, cy + 16), (cx, cy + 6), (cx + 18, cy + 16)], fill='#1f2b3a')
    bar = int(h * (.12 if vertical else .2)); d.rectangle((0, h - bar, w, h), fill='#101318')
    for k in range(5): d.rounded_rectangle((w * (.06 + k * .19), h - bar * .8, w * (.18 + k * .19), h - bar * .2), radius=8, fill=['#2f7df6', '#3a3f48', '#3a3f48', '#3a3f48', '#3a3f48'][k])
    d.rectangle((0, 0, w, int(h * .06)), fill='#101318'); d.text((10, 4), '12:30   23°C   Xiamen', fill='#dfe8f2')
    im = im.filter(ImageFilter.SMOOTH); im.save(os.path.join(OUT, fn)); return im


def wood(fn, base=(74, 44, 28), n=512):
    """深胡桃木开放纹（可平铺）：顺 x 方向的波浪纹理 + 细孔"""
    im = Image.new('RGB', (n, n)); px = im.load()
    ph = [random.uniform(0, 6.28) for _ in range(6)]
    for y in range(n):
        for x in range(n):
            t = y / n * 6.28; u = x / n * 6.28
            g = math.sin(t * 9 + 1.6 * math.sin(u * 2 + ph[0]) + .8 * math.sin(u * 5 + t * 2 + ph[1])) * .5 + .5
            g2 = math.sin(t * 37 + 3 * math.sin(u * 3 + ph[2])) * .5 + .5
            k = .62 + .3 * g + .1 * g2
            px[x, y] = tuple(int(c * k) for c in base)
    d = ImageDraw.Draw(im)
    for _ in range(900): x, y = random.randint(0, n - 1), random.randint(0, n - 1); d.line((x, y, x + random.randint(3, 9), y), fill=tuple(int(c * .55) for c in base))
    im.save(os.path.join(OUT, fn))


def quilt(fn, base, line, stitch=None, n=256, cells=4):
    """菱格绗缝（可平铺）：菱形格子，格线是凹下去的深色缝，每格中间亮一点（鼓起来）；stitch：对比色缝线（虚线）"""
    im = Image.new('RGB', (n, n), base); px = im.load(); c = n / cells
    for y in range(n):
        for x in range(n):
            u, v = (x + y) / c, (x - y) / c                    # 45° 菱格
            fu, fv = u - math.floor(u), v - math.floor(v)
            e = min(fu, 1 - fu, fv, 1 - fv)                    # 离格线的距离（0 ~ 0.5）
            k = .78 + .3 * min(1, e * 4)
            px[x, y] = tuple(min(255, int(ch * k)) for ch in base)
    d = ImageDraw.Draw(im)
    for k in range(-cells, cells * 2 + 1):
        for s in (1, -1):
            x0 = k * c if s > 0 else k * c; pts = [(x0 + t * s, t) for t in (0, n)] if s > 0 else [(x0 - t, t) for t in (0, n)]
            d.line(pts, fill=line, width=3)
            if stitch:
                for t in range(0, n, 8):
                    a = (x0 + (t + 3) * s if s > 0 else x0 - (t + 3), t + 3); b = (x0 + (t + 7) * s if s > 0 else x0 - (t + 7), t + 7)
                    d.line((a[0] + 4, a[1], b[0] + 4, b[1]), fill=stitch, width=1)
    im.save(os.path.join(OUT, fn))


if __name__ == '__main__':
    cluster(768, 256, 'benz_cluster.png')                                         # S 级仪表屏（3:1）
    navmap(384, 512, 'benz_nav_v.png', True)                                      # S 级中控竖屏
    # G 级：横贯双联屏 = 左边仪表 + 右边导航
    a = cluster(640, 200, '_g_l.png'); b = navmap(640, 200, '_g_r.png', False)
    g = Image.new('RGB', (1300, 200), '#050608'); g.paste(a, (0, 0)); g.paste(b, (660, 0)); g.save(os.path.join(OUT, 'benz_wide.png'))
    for f in ('_g_l.png', '_g_r.png'): os.remove(os.path.join(OUT, f))
    wood('benz_wood.png')
    quilt('benz_quilt_beige.png', (214, 196, 166), (150, 132, 104))                # S 级玛奇朵米色
    quilt('benz_quilt_black.png', (46, 48, 52), (20, 21, 23), stitch=(170, 175, 182))   # G 级黑皮 + 浅灰对比缝线
    print('ok', os.listdir(OUT))

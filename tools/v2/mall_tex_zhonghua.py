# 中华城外壳的贴图（地编 12-24 风格统一）：老厦门骑楼——红砖席纹、奶白窗套、墨绿木窗、花砖腰线、宝瓶栏杆、斜铺地砖、内院圆拼花
# 主色红砖橙加奶白，配墨绿、花砖蓝、金。海浪纹是宝龙的，彩带和灯笼格是万达的，这里都不用
# 预览：python -X utf8 -B tools/v2/mall_tex_zhonghua.py 输出.png
import numpy as np, math
from mall_front_tex import Pen, Cl, CREAM, GOLD, INK, f_win, f_door
BR, BR2, BR3, JO, GREEN, DG, TB, OR, YE = '#c8593a', '#d56a45', '#b94e33', '#e6a67e', '#2f6b58', '#1f4d40', '#3f7fa6', '#e8873f', '#ffc84f'
def weave(p, mw, mh, cell=.8):       # 席纹红砖：一格 0.8 米，三横三竖交替；整格数，左右无缝
    x, y = (p.xx + .5) / p.W * mw / cell, (p.yy + .5) / p.H * mh / cell; i, j = np.floor(x), np.floor(y); fx, fy = x - i, y - j; h = (i + j) % 2 == 0
    k = np.floor(np.where(h, fy, fx) * 3); e = np.where(h, fy, fx) * 3 - k; g = np.where(h, fx, fy); s = (i * 5 + j * 3 + k * 7) % 5
    for q, c in enumerate((BR, BR2, BR, BR3, BR2)): p.a[s == q, :3] = Cl(c)
    p.a[(e < .1) | (e > .92) | (g < .035) | (g > .97), :3] = Cl(JO)
def flower(p, cx, cy, r, c, asp):    # 八瓣花砖
    x, y = ((p.xx + .5) / p.W - cx) * asp / r, ((p.yy + .5) / p.H - cy) / r; d = np.hypot(x, y); t = np.arctan2(y, x)
    m = d < .52 + .36 * np.abs(np.cos(t * 4)); p.a[m, :3] = Cl(c); m = d < .3 + .3 * np.abs(np.cos(t * 4)); p.a[m, :3] = Cl(CREAM); m = d < .22 + .24 * np.abs(np.cos(t * 4)); p.a[m, :3] = Cl(c); p.a[d < .2, :3] = Cl(YE)
def f_tiles(a):                      # 花砖腰线：一格 3 × 0.75 米，四块砖，蓝、绿、橙、蓝轮换（长边无缝）
    p = Pen(a); asp = p.W / p.H; p.bx(0, 0, 1, 1, CREAM)
    for k, c in enumerate((TB, GREEN, OR, BR)):
        cx = (k + .5) / 4; flower(p, cx, .5, .42, c, asp)
        for sx in (-1, 1):
            for sy in (-1, 1): p.poly([(cx + sx * .125, .5 + sy * .42), (cx + sx * .125, .5 + sy * .2), (cx + sx * .07, .5 + sy * .42)], c)
        p.bx(cx - .125 - .003, 0, cx - .125 + .003, 1, '#d8b98a')
    p.bx(0, 0, 1, .07, GOLD); p.bx(0, .93, 1, 1, GOLD)
def f_tile(a):                       # 单块花砖 0.6 米：柱脚、池沿
    p = Pen(a); p.bx(0, 0, 1, 1, CREAM); flower(p, .5, .5, .46, TB, 1)
    for x, y in ((0, 0), (1, 0), (0, 1), (1, 1)): p.el(x, y, .22, .22, OR); p.el(x, y, .12, .12, CREAM)
    for q in (0, .965): p.bx(q, 0, q + .035, 1, '#d8b98a'); p.bx(0, q, 1, q + .035, '#d8b98a')
def _glass(p, x0, y0, x1, y1, nx=2, ny=3, arch=False):
    p.grad(x0, y0, x1, y1, '#a9e0e6', '#4fa3b8'); p.sheen(x0, y0, x1, y1, .3)
    w = .014
    for i in range(nx + 1): x = x0 + (x1 - x0) * i / nx; p.bx(x - w / 2, y0, x + w / 2, y1, GREEN)
    for j in range(ny + 1): y = y0 + (y1 - y0) * j / ny; p.bx(x0, y - w / 2 * p.W / p.H, x1, y + w / 2 * p.W / p.H, GREEN)
def _shutter(p, x0, x1, y0, y1):     # 墨绿百叶
    p.bx(x0, y0, x1, y1, DG); n = max(4, round((y1 - y0) * p.H / 9))
    for k in range(n): y = y0 + (y1 - y0) * (k + .2) / n; p.bx(x0 + .012, y, x1 - .012, y + (y1 - y0) / n * .55, '#3f8a70')
    p.bx(x0, (y0 + y1) / 2 - .008, x1, (y0 + y1) / 2 + .008, GREEN)
def f_win2(a):                       # 二楼一格 3.2 × 3.7 米：落地窗、奶白窗套、拱心石、两扇百叶
    p = Pen(a); weave(p, 3.2, 3.7); bx = p.bx
    bx(.17, .14, .83, 1, CREAM); bx(.13, .1, .87, .17, CREAM); bx(.13, .17, .87, .185, GOLD); p.poly([(.45, .06), (.55, .06), (.53, .19), (.47, .19)], '#fff8e4'); bx(.45, .055, .55, .065, GOLD)
    _glass(p, .3, .24, .7, .98, 2, 3); _shutter(p, .205, .3, .24, .98); _shutter(p, .7, .795, .24, .98)
def f_win3(a):                       # 三、四楼一格 3.2 × 8.5 米：下面方窗带小花台，上面拱窗，中间一条花砖板
    p = Pen(a); weave(p, 3.2, 8.5); bx, el = p.bx, p.el; asp = p.W / p.H
    r = .27; cy = .16; bx(.5 - r - .07, cy, .5 + r + .07, .47, CREAM); el(.5, cy, r + .07, (r + .07) * asp, CREAM); el(.5, cy, r + .035, (r + .035) * asp, GOLD); el(.5, cy, r + .02, (r + .02) * asp, CREAM)
    el(.5, cy, r, r * asp, GREEN); el(.5, cy, r - .025, (r - .025) * asp, '#a9e0e6')
    for t in (math.pi / 4, math.pi / 2, math.pi * 3 / 4): p.poly([(.5 - .012, cy), (.5 + .012, cy), (.5 + math.cos(t) * r + .01, cy - math.sin(t) * r * asp), (.5 + math.cos(t) * r - .01, cy - math.sin(t) * r * asp)], GREEN)
    _glass(p, .5 - r, cy, .5 + r, .455, 2, 3); p.poly([(.45, .015), (.55, .015), (.53, .065), (.47, .065)], '#fff8e4'); bx(.12, .465, .88, .482, CREAM); bx(.12, .482, .88, .487, GOLD)
    bx(.17, .505, .83, .565, CREAM); bx(.17, .505, .83, .51, GOLD); bx(.17, .56, .83, .565, GOLD)
    for k, c in enumerate((TB, OR, TB)): x = .28 + k * .22; el(x, .535, .066, .066 * asp, c); el(x, .535, .036, .036 * asp, CREAM); el(x, .535, .018, .018 * asp, YE)
    bx(.17, .6, .83, .93, CREAM); bx(.13, .585, .87, .605, CREAM); bx(.13, .605, .87, .61, GOLD); _glass(p, .3, .63, .7, .925, 2, 3); _shutter(p, .205, .3, .63, .925); _shutter(p, .7, .795, .63, .925)
    bx(.15, .925, .85, .952, BR2); bx(.13, .92, .87, .927, GOLD); rr = np.random.default_rng(3)
    for k in range(17): x = .18 + k * .04; el(x, .915 - .008 * (k % 3), .034, .014, ['#4e8847', '#6fae4f', '#38624e'][k % 3])
    for k in range(9): el(.2 + k * .075, .903 - .008 * (k % 2), .024, .0095, ['#e0608a', '#ff8fb0', '#e0608a'][k % 3])          # 三角梅
def f_balu(a):                       # 宝瓶栏杆一格 0.9 × 0.95 米：奶白瓶柱，后面透出墨绿
    p = Pen(a); p.bx(0, 0, 1, 1, GREEN); H, W = p.H, p.W; p.bx(0, 0, 1, .13, CREAM); p.bx(0, .13, 1, .16, GOLD); p.bx(0, .87, 1, 1, CREAM)
    for c in (.25, .75):
        for y in range(int(H * .16), int(H * .87)):
            t = (y / H - .16) / .71; r = .055 + .1 * max(0, math.sin(math.pi * min(1, t * 1.3))) ** 1.4 if t < .77 else .06 + .07 * (t - .77) / .23
            a[y, int((c - r) * W):int((c + r) * W), :3] = Cl('#fff6e0'); a[y, int((c + r * .45) * W):int((c + r) * W), :3] = Cl('#e8cfa2')
def f_pave(a):                       # 骑楼地面一格 1.7 × 1.7 米：红橙、奶白斜铺，小蓝块压角
    p = Pen(a); x, y = (p.xx + .5) / p.W, (p.yy + .5) / p.H; u, v = (x + y) * 1, (x - y) * 1; i, j = np.floor(u * 1), np.floor(v * 1)
    a[..., :3] = Cl('#f8e4ba'); a[(i + j) % 2 == 0, :3] = Cl('#d97a50'); fu, fv = u - i, v - j; e = np.minimum(np.minimum(fu, 1 - fu), np.minimum(fv, 1 - fv)); a[e < .012, :3] = Cl('#c99a68')
    a[np.maximum(np.abs(fu - np.round(fu)), np.abs(fv - np.round(fv))) < .1, :3] = Cl(TB)
def f_brick(a):                      # 内院地面一格 2.4 米：亮一点的红砖席纹
    p = Pen(a); weave(p, 2.4, 2.4, .6); a[..., :3] = a[..., :3] * .72 + Cl('#ffd2a0') * .28
def f_yard(a):                       # 内院圆拼花：八角星、花瓣圈、小方块镶边（图案照第三轮，颜色提亮）
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W]; u = (xx + .5) / W * 2 - 1; v = (yy + .5) / H * 2 - 1; Q = np.hypot(u, v); A = np.arctan2(v, u)
    a[..., :3] = Cl('#e0885c'); a[Q < .985, :3] = Cl(CREAM); k = np.floor((A + np.pi) / (2 * np.pi) * 72); a[(Q > .88) & (Q < .96) & (k % 2 == 0), :3] = Cl(OR); a[(Q < .985) & (Q > .97), :3] = Cl(GOLD)
    d = np.abs(((A / (np.pi / 8)) % 1) - .5) * 2; a[(Q < .86) & (Q > .84), :3] = Cl(GOLD); a[(Q > .56) & (Q < .82) & (d < 1 - (Q - .56) / .26), :3] = Cl('#4f9a80')
    s8 = np.abs(((A / (np.pi / 4)) % 1) - .5) * 2; a[Q < .8 - .34 * s8, :3] = Cl(TB); a[Q < .74 - .34 * s8, :3] = Cl(CREAM); a[Q < .68 - .34 * s8, :3] = Cl('#5a9fc4'); a[Q < .4, :3] = Cl(CREAM)
def f_lens(a):                       # 采光顶一块：奶白框、浅青玻璃
    p = Pen(a); p.grad(0, 0, 1, 1, '#c3ecef', '#7cc3d2'); p.sheen(0, 0, 1, 1, .3); [p.bx(*q, CREAM) for q in ((0, 0, .05, 1), (.95, 0, 1, 1), (0, 0, 1, .05), (0, .95, 1, 1))]
def f_gable(a):                      # 山花中间的圆花：红砖底、奶白卷草、花砖圆心（一格 3 × 3 米）
    p = Pen(a); weave(p, 3.2, 3.2); el = p.el; el(.5, .5, .46, .46, CREAM); el(.5, .5, .42, .42, GOLD); el(.5, .5, .4, .4, GREEN)
    for k in range(8): t = k * math.pi / 4; el(.5 + .24 * math.cos(t), .5 + .24 * math.sin(t), .1, .1, CREAM); el(.5 + .24 * math.cos(t), .5 + .24 * math.sin(t), .055, .055, OR if k % 2 else TB)
    el(.5, .5, .15, .15, GOLD); el(.5, .5, .11, .11, YE)
def f_tech(frame):                   # 数码店橱窗
    def f(a):
        from mall_tex_shop import _room, _end
        p = Pen(a); _room(p, frame, '#fff0d2', '#f4d7a6'); bx, el = p.bx, p.el
        for k, c in enumerate((TB, OR, GREEN)): x = .08 + k * .3; bx(x, .2, x + .25, .48, INK); bx(x + .01, .215, x + .24, .465, c); el(x + .17, .3, .03, .045, YE); p.poly([(x + .01, .465), (x + .01, .42), (x + .08, .36), (x + .15, .43), (x + .24, .38), (x + .24, .465)], '#ffffff')
        for y in (.66, .86):
            bx(.07, y, .93, y + .025, '#c98a4c')
            for k in range(9): x = .1 + k * .092; bx(x, y - .1, x + .05, y, INK); bx(x + .005, y - .09, x + .045, y - .012, ['#7ed0cc', '#ff9a78', YE, '#f7a7b8'][k % 4])
        _end(p, frame)
    return f
if __name__ == '__main__':
    import sys; from PIL import Image
    T = [(192, 222, f_win2), (192, 512, f_win3), (256, 64, f_tiles), (96, 96, f_tile), (72, 76, f_balu), (160, 160, f_pave), (160, 160, f_brick), (300, 300, f_yard), (64, 64, f_lens), (192, 192, f_gable), (384, 252, f_tech(GREEN))]
    o = Image.new('RGB', (1230, 830), '#888'); x = y = h = 0
    for w, hh, f in T:
        a = np.zeros((hh, w, 4), np.float32); f(a); im = Image.fromarray((np.clip(a[..., :3], 0, 1) * 255).astype(np.uint8))
        if x + w > 1230: x, y, h = 0, y + h + 8, 0
        o.paste(im, (x, y)); x += w + 8; h = max(h, hh)
    o.save(sys.argv[1])

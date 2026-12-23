# 商场外面共用的贴图（地编 12-23 风格统一）：店面橱窗、玻璃门、海浪纹、条纹雨棚、店招图集。只用 numpy / Pillow，Blender 里和普通 python 都能跑
# 颜色照 SM、万象城那套（finish_objects.js、finish_boutique.js 的配色），饱和、干净，不用灰
# 预览：python -X utf8 tools/v2/mall_front_tex.py 输出.png
import numpy as np, math
INK, CREAM, GOLD, WOOD = '#1c3140', '#fff0d2', '#dfa44c', '#b06a3a'
def Cl(h): h = h.lstrip('#'); return np.array([int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)], np.float32)
class Pen:
    # 0..1 坐标画色块，(0,0) 左上
    def __init__(s, a): s.a = a; s.H, s.W = a.shape[:2]; s.yy, s.xx = np.mgrid[0:s.H, 0:s.W].astype(np.float32); s.asp = s.H / s.W
    def bx(s, x0, y0, x1, y1, c): s.a[max(0, round(y0 * s.H)):max(0, round(y1 * s.H)), max(0, round(x0 * s.W)):max(0, round(x1 * s.W)), :3] = Cl(c)
    def el(s, cx, cy, rx, ry, c): s.a[((s.xx / s.W - cx) / rx) ** 2 + ((s.yy / s.H - cy) / ry) ** 2 < 1, :3] = Cl(c)
    def poly(s, P, c):
        m = np.zeros((s.H, s.W), bool); x = (s.xx + .5) / s.W; y = (s.yy + .5) / s.H
        for i in range(len(P)):
            (x0, y0), (x1, y1) = P[i], P[(i + 1) % len(P)]
            if y0 != y1: m ^= ((y0 > y) != (y1 > y)) & (x < (x1 - x0) * (y - y0) / (y1 - y0) + x0)
        s.a[m, :3] = Cl(c)
    def grad(s, x0, y0, x1, y1, c0, c1):
        a, b, c, d = round(y0 * s.H), round(y1 * s.H), round(x0 * s.W), round(x1 * s.W); g = np.linspace(0, 1, max(1, b - a))[:, None, None]; s.a[a:b, c:d, :3] = Cl(c0) * (1 - g) + Cl(c1) * g
    def sheen(s, x0, y0, x1, y1, k=.16):
        # 玻璃上两道斜的亮带，边缘干脆（卡通画风）
        x, y = s.xx / s.W, s.yy / s.H; d = (x - x0) / (x1 - x0) + (y - y0) / (y1 - y0) * .55
        m = (((d > .62) & (d < .8)) | ((d > .85) & (d < .89))) & (x > x0) & (x < x1) & (y > y0) & (y < y1); s.a[m, :3] = s.a[m, :3] * (1 - k) + k
def f_win(kind, frame='#1f6f8b', deep=False):      # deep：只画店里的背景（前面有立体陈列、真窗框的那几间用）
    # 一格 = 一间店面 6.4 × 4.2 米。0 服装、1 鞋包、2 咖啡面包、3 珠宝美妆、4 画廊、5 超市
    WALL = [('#f3c98b', '#e9a766'), ('#8fd0cf', '#5fb0b5'), ('#e98e63', '#cf6b48'), ('#d9788a', '#b9536c'), ('#8fd0cf', '#5fb0b5'), ('#a9d3a0', '#6fae7c')][kind]
    def f(a):
        p = Pen(a); r = np.random.default_rng(kind + 3); bx, el = p.bx, p.el
        bx(0, 0, 1, 1, frame); p.grad(.03, .05, .97, .8, WALL[0], WALL[1]); p.grad(.03, .8, .97, .92, '#d99a5e', '#f0be82'); bx(.03, .795, .97, .805, '#8c5230')
        bx(.03, .05, .97, .1, CREAM); 
        for x in np.linspace(.1, .9, 7): el(x, .1, .022, .018, '#fffdf0')
        if kind == 0:
            bx(.36, .2, .64, .62, GOLD); bx(.37, .215, .63, .605, '#2f8fb0'); p.poly([(.37, .605), (.45, .4), (.52, .5), (.58, .36), (.63, .47), (.63, .605)], '#1f6f8b'); el(.56, .29, .025, .03, '#fff2b8')   # 海景画
            for x0 in (.06, .7):
                bx(x0, .3, x0 + .24, .315, '#8c5230')
                for k in range(8): c = ['#e0563f', '#fff0d2', '#2f7fa8', '#f0b03f', '#3f9a86', '#f6c6b4'][r.integers(6)]; x = x0 + .008 + k * .029; bx(x, .315, x + .024, .54 + .06 * r.random(), c); bx(x, .315, x + .004, .54, INK)
            for x, c, c2 in () if deep else ((.2, '#e0563f', '#23405e'), (.5, '#fff0d2', '#c5503c'), (.8, '#2f7fa8', '#f0dfb8')):                       # 人台
                el(x, .84, .07, .022, CREAM); bx(x - .006, .7, x + .006, .84, WOOD); p.poly([(x - .045, .43), (x + .045, .43), (x + .036, .6), (x + .05, .78), (x - .05, .78), (x - .036, .6)], c2); p.poly([(x - .058, .42), (x - .02, .395), (x + .02, .395), (x + .058, .42), (x + .05, .5), (x + .036, .6), (x - .036, .6), (x - .05, .5)], c); el(x, .355, .022, .038, '#fbe6cf')
        elif kind == 1:
            for y in (.32, .5, .68):
                bx(.07, y, .93, y + .022, CREAM); bx(.07, y + .022, .93, y + .03, '#8c5230')
                for k in range(8):
                    x = .1 + k * .105; c = ['#e0563f', '#f0b03f', '#fff0d2', '#23405e', '#c5503c', '#f7a7a0'][(k * 5 + int(y * 50)) % 6]
                    if (k + int(y * 10)) % 3: el(x + .035, y - .075, .022, .045, c); el(x + .035, y - .075, .014, .03, WALL[0]); bx(x, y - .08, x + .07, y, c); bx(x, y - .05, x + .07, y - .043, GOLD); bx(x + .03, y - .055, x + .04, y - .035, GOLD)
                    else: p.poly([(x, y), (x, y - .035), (x + .04, y - .035), (x + .055, y - .085), (x + .075, y - .085), (x + .075, y)], c); bx(x, y - .01, x + .075, y, CREAM)
            bx(.28, .76, .72, .88, '#8c5230'); bx(.27, .745, .73, .765, CREAM)
            for k in range(4): bx(.32 + k * .1, .69, .37 + k * .1, .745, ['#f0b03f', '#e0563f', '#2f7fa8', '#fff0d2'][k])
        elif kind == 2:
            bx(.08, .16, .92, .36, INK); bx(.085, .167, .915, .353, '#28566b')
            for k in range(3):
                el(.16 + k * .27, .26, .03, .055, ['#f0b03f', '#fff0d2', '#f7a7a0'][k])
                for m in range(3): bx(.21 + k * .27, .205 + m * .045, .21 + k * .27 + .07 + .05 * r.random(), .22 + m * .045, CREAM)
            for x in (.22, .5, .78): bx(x - .003, .1, x + .003, .42, INK); el(x, .45, .045, .045, GOLD); bx(x - .05, .455, x + .05, .5, WALL[0]); el(x, .46, .02, .015, '#fffbe0')
            bx(.06, .62, .94, .9, '#8c3f2c'); bx(.05, .6, .95, .625, CREAM)
            for k in range(11): bx(.075 + k * .08, .66, .13 + k * .08, .87, '#a9523a')
            bx(.1, .48, .62, .6, '#c9ecec'); bx(.1, .54, .62, .546, '#ffffff')
            for k in range(7): el(.145 + k * .072, .53, .026, .022, ['#f0b03f', '#c9793a', '#f7a7a0'][k % 3]); el(.145 + k * .072, .588, .026, .02, ['#c9793a', '#fff0d2', '#f0b03f'][k % 3])
            bx(.7, .48, .86, .6, '#dbe6e8'); bx(.72, .5, .84, .53, INK); bx(.74, .53, .76, .56, INK); bx(.8, .53, .82, .56, INK)
        elif kind == 4:                 # 墙上三幅画：帆船、骑楼、三角梅
            for q, (c0, c1) in enumerate((('#fff0d2', '#1f7f9e'), ('#ffc84f', '#c5503c'), ('#fdd9d0', '#2f8f7c'))):
                x = .08 + q * .3; bx(x, .2, x + .24, .62, GOLD); bx(x + .012, .22, x + .228, .6, c0); p.poly([(x + .012, .6), (x + .012, .5), (x + .08, .45), (x + .15, .52), (x + .228, .46), (x + .228, .6)], c1)
                if q == 0: p.poly([(x + .11, .46), (x + .11, .27), (x + .18, .46)], '#e0563f')
                if q == 1: [bx(x + .04 + k * .045, .34, x + .07 + k * .045, .5, CREAM) for k in range(4)]; bx(x + .03, .31, x + .21, .34, '#8c2f45')
                if q == 2: [el(x + .06 + .03 * k, .36 + .05 * (k % 2), .022, .035, '#c9536c') for k in range(5)]
            bx(.12, .74, .88, .77, CREAM); bx(.14, .77, .86, .88, '#23405e')
        elif kind == 5:                 # 三层货架：罐头、纸盒、果汁瓶
            for y in (.34, .52, .7):
                for k in range(15):
                    x = .075 + k * .057; c = ['#e0563f', '#ffc84f', '#2f7fa8', '#fff0d2', '#2f8f7c', '#f3a25f'][(k // 3 + int(y * 10)) % 6]; h = [.1, .13, .085][(k // 3 + int(y * 50)) % 3]; bx(x, y - h, x + .045, y, c); bx(x, y - h * .65, x + .045, y - h * .35, CREAM if c != '#fff0d2' else '#e0563f')
                bx(.06, y, .94, y + .022, CREAM); bx(.06, y + .022, .94, y + .03, '#8c5230')
            bx(.3, .13, .7, .2, '#c5503c'); bx(.33, .155, .67, .175, CREAM)
        else:
            bx(.36, .2, .64, .56, GOLD); bx(.37, .215, .63, .545, CREAM); el(.5, .38, .08, .12, '#f7a7a0'); el(.5, .36, .03, .05, '#ffffff'); 
            for x0 in (.07, .7):
                for y in (.3, .46, .62):
                    bx(x0, y, x0 + .23, y + .015, CREAM)
                    for k in range(5): x = x0 + .015 + k * .045; h = .05 + .05 * r.random(); bx(x, y - h, x + .028, y, ['#fff0d2', '#f0b03f', '#7ed0cc', '#c9536c', '#ffd9c0'][(k + int(y * 20)) % 5]); bx(x + .007, y - h - .02, x + .021, y - h, GOLD)
            bx(.12, .72, .88, .9, '#8c2f45'); bx(.1, .69, .9, .725, CREAM); bx(.14, .6, .86, .69, '#cdeef0')
            for k in range(7): x = .19 + k * .1; p.poly([(x - .022, .69), (x + .022, .69), (x + .012, .635), (x - .012, .635)], '#23405e'); el(x, .645, .012, .012, '#ffe28a')
            bx(.12, .76, .88, .77, GOLD); bx(.12, .85, .88, .86, GOLD)
        if deep: bx(0, 0, .03, .93, WALL[1]); bx(.97, 0, 1, .93, WALL[1]); bx(0, .92, 1, 1, '#d99a5e'); return
        p.sheen(.03, .05, .97, .92)
        for q in (.0, .323, .667, .985): bx(q, 0, q + .013, .93, frame); bx(q + .013, .05, q + .016, .92, GOLD)
        bx(0, .92, 1, .935, GOLD); bx(0, .935, 1, 1, INK); bx(0, 0, 1, .04, frame); bx(0, .04, 1, .05, GOLD)
    return f
def f_door(a, side='#3aa0b8', bar='#1f6f8b'):                       # 一扇门 1.9 × 4.4 米：里面是暖色门厅，金框、立式拉手、防撞条
    p = Pen(a); bx = p.bx; bx(0, 0, 1, 1, GOLD); p.grad(.05, .02, .95, .72, '#fff3cf', '#ffd793'); p.grad(.05, .72, .95, .98, '#e9b06c', '#f7d39a')
    bx(.05, .3, .3, .72, side); bx(.7, .3, .95, .72, side); bx(.05, .3, .3, .34, CREAM); bx(.7, .3, .95, .34, CREAM); bx(.42, .4, .58, .72, '#f3a86a')
    for x in (.2, .5, .8): p.el(x, .09, .07, .018, '#fffef4')
    p.sheen(.05, .02, .95, .98, .28); bx(.0, .2, 1, .222, GOLD); bx(.05, .6, .95, .612, CREAM); bx(.05, .625, .95, .632, CREAM); bx(.8, .46, .87, .78, bar); bx(.82, .47, .85, .77, GOLD); bx(0, .965, 1, 1, INK)
def f_scale(base='#1f7f9e', c2='#2b98b4', edge=GOLD, light='#bfe9ea'):   # 海浪鳞纹：一格 2 × 1 个浪，重复无缝；和 SM、万象城店里地毯那种花纹一个意思
    def f(a):
        H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); x = xx / W * 2; y = (H - 1 - yy) / H * 2; a[..., :3] = Cl(base); done = np.zeros((H, W), bool)
        for row in range(-1, 5):                    # 从下往上一排压一排：下面一排盖住上面一排
            cy = row * .5; o = .5 if row % 2 else 0; dx = (x - o + .5) % 1 - .5; d = np.hypot(dx * 1.0, (y - cy)) / .56
            m = (d < 1) & (y >= cy - .02) & ~done
            for lo, hi, c in ((.0, .3, light), (.3, .38, edge), (.38, .62, c2), (.62, .7, edge), (.7, .92, base), (.92, 1.0, edge)): a[m & (d >= lo) & (d < hi), :3] = Cl(c)
            done |= m
    return f
def f_wave(a):                       # 楼身大浪花带：一格 12 × 4 米，三层浪 + 白浪头 + 金线，左右无缝
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); x = xx / W; y = 1 - yy / H; a[..., :3] = Cl('#fdeccb')
    for amp, mid, ph, n, c in ((.13, .68, .1, 2, '#8fd6d8'), (.13, .5, .45, 2, '#3aa7c0'), (.12, .3, .0, 3, '#1f7596')):
        h = mid + amp * (np.abs(np.sin((x * n + ph) * math.pi)) ** 1.4 * 2 - 1)
        a[y < h, :3] = Cl(c); a[(y < h) & (y > h - .05), :3] = Cl('#ffffff'); a[(y < h - .075) & (y > h - .095), :3] = Cl(GOLD)
    a[(y > .955) | (y < .045), :3] = Cl(GOLD)
def f_stripe(c='#1f7f9e'):           # 雨棚条纹：一格 1.2 米，下沿一道金线
    def f(a): a[..., :3] = Cl(CREAM); W = a.shape[1]; a[:, :W // 2, :3] = Cl(c); a[int(a.shape[0] * .9):, :, :3] = Cl(GOLD)
    return f
def f_glass(c0='#9fdcea', c1='#4fa9c8', frame='#fff4dc', band='#1f7f9e', nx=1):   # 幕墙一格：蓝玻璃、奶白框、下边一条层间板
    def f(a):
        p = Pen(a); p.grad(0, 0, 1, 1, c0, c1); p.sheen(0, 0, 1, .82, .3); p.bx(0, .82, 1, 1, band); p.bx(0, .8, 1, .825, GOLD)
        p.bx(0, 0, .05, 1, frame); p.bx(.95, 0, 1, 1, frame); p.bx(0, 0, 1, .035, frame); p.bx(0, .97, 1, 1, frame)
    return f
def f_stone(base='#f8e6c2', joint='#e3c795'):   # 暖奶油色石板 3 × 1.5 米，错缝
    def f(a):
        H, W = a.shape[:2]; a[..., :3] = Cl(base); r = np.random.default_rng(4)
        for j in range(2):
            y0, y1 = j * H // 2, (j + 1) * H // 2
            for i in range(-1, 2): x0 = int((i + (.5 if j else 0)) * W); a[y0:y1, max(0, x0):max(0, min(W, x0 + W)), :3] *= .985 + .02 * r.random(); a[y0:y1, max(0, x0):max(0, x0 + 2), :3] = Cl(joint)
            a[y0:y0 + 2, :, :3] = Cl(joint)
    return f
def f_floor(a):                      # 门前铺装一格 6 × 6 米：奶油色方砖、湖蓝压边、金线、四角小浪花
    H, W = a.shape[:2]; p = Pen(a); a[..., :3] = Cl('#f6e2ba'); n = 6
    for i in range(n):
        for j in range(n): p.bx(i / n + .004, j / n + .004, (i + 1) / n - .004, (j + 1) / n - .004, ['#fbecc9', '#f8e5bd', '#fdf0d3'][(i * 2 + j * 5) % 3])
    p.bx(0, 0, 1, .05, '#1f7f9e'); p.bx(0, 0, .05, 1, '#1f7f9e'); p.bx(.05, .05, 1, .062, GOLD); p.bx(.05, .05, .062, 1, GOLD)
def posters():                       # 楼身海报四张（一行，每张 256 × 224，约 4.6 × 4 米）：金框、大色块、一句话
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('RGB', (1024, 224), INK); d = ImageDraw.Draw(im); F = lambda s: ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc', s)
    for k, (t, e, bg, c1, c2) in sorted(enumerate((('海风生活节', 'SEA BREEZE', '#7ed0dc', '#1f7f9e', CREAM), ('鹭岛下午茶', 'AFTERNOON TEA', '#f3a25f', '#8c2f45', CREAM), ('新店开业', 'NOW OPEN', '#c5503c', '#ffc84f', CREAM), ('周末去哪儿', 'WEEKEND', '#2f8f7c', '#ffe2a6', CREAM))), key=lambda q: q[0] != 2):   # 第三张的放射线会画出界，先画它
        x = k * 256; d.rectangle([x, 0, x + 255, 223], fill=GOLD); d.rectangle([x + 7, 7, x + 248, 216], fill=INK); d.rectangle([x + 10, 10, x + 245, 213], fill=bg)
        if k == 0:
            d.ellipse([x + 168, 24, x + 222, 78], fill='#ffc84f')
            for q, (y, c) in enumerate(((120, '#3aa7c0'), (145, '#1f7f9e'), (172, '#1c4d66'))):
                P = [(x + 10, 213)] + [(x + 10 + u, y - 16 * abs(math.sin((u + q * 25) / 235 * math.pi * 2.5))) for u in range(0, 236, 5)] + [(x + 245, 213)]; d.polygon(P, fill=c); d.line(P[1:-1], fill='#ffffff', width=4)
            d.polygon([(x + 60, 118), (x + 128, 118), (x + 114, 136), (x + 74, 136)], fill='#c5503c'); d.polygon([(x + 92, 112), (x + 92, 58), (x + 130, 112)], fill=CREAM); d.polygon([(x + 87, 112), (x + 87, 70), (x + 62, 112)], fill='#ffc84f')
        elif k == 1:
            d.ellipse([x + 40, 150, x + 216, 186], fill=CREAM); d.pieslice([x + 74, 70, x + 162, 178], 0, 180, fill='#1f7f9e'); d.rectangle([x + 74, 112, x + 162, 126], fill='#1f7f9e'); d.ellipse([x + 78, 104, x + 158, 122], fill='#8c5230'); d.arc([x + 146, 118, x + 186, 156], -100, 120, fill='#1f7f9e', width=9)
            for q in (98, 118, 138): d.arc([x + q - 8, 74, x + q + 8, 98], 90, 270, fill=CREAM, width=4)
        elif k == 2:
            for a in range(16): d.pieslice([x - 40, -80, x + 296, 256], a * 22.5, a * 22.5 + 11, fill='#dd6a4e')
            d.rectangle([x + 7, 7, x + 248, 9], fill=INK); d.rectangle([x + 88, 100, x + 168, 176], fill=CREAM); d.rectangle([x + 80, 84, x + 176, 106], fill='#ffc84f'); d.rectangle([x + 121, 84, x + 135, 176], fill='#1f7f9e'); d.ellipse([x + 92, 58, x + 130, 88], outline='#1f7f9e', width=9); d.ellipse([x + 126, 58, x + 164, 88], outline='#1f7f9e', width=9)
        else:
            d.polygon([(x + 10, 213), (x + 90, 90), (x + 160, 213)], fill='#4fb09a'); d.polygon([(x + 100, 213), (x + 176, 110), (x + 245, 213)], fill='#1c6a5c'); d.ellipse([x + 104, 40, x + 156, 100], fill='#c5503c'); d.pieslice([x + 116, 40, x + 144, 100], 0, 360, fill=CREAM); d.rectangle([x + 120, 108, x + 140, 122], fill='#8c5230')
        d.rectangle([x + 10, 166, x + 245, 213], fill=c1 if k != 2 else INK); d.text((x + 128, 184), t, font=F(27), fill=c2 if k not in (3,) else INK, anchor='mm'); d.text((x + 128, 204), ' '.join(e), font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 10), fill=c2 if k != 3 else INK, anchor='mm')
        d.rectangle([x, 0, x + 255, 6], fill=GOLD); d.rectangle([x, 217, x + 255, 223], fill=GOLD); d.rectangle([x, 0, x + 6, 223], fill=GOLD); d.rectangle([x + 249, 0, x + 255, 223], fill=GOLD)
    return np.asarray(im)
def signs(names, cols, W=1024, cw=512, ch=112, en=None):
    # 店招图集：底板描深边、里面一圈金线、店名加英文小字。返回 (数组, {名: uv 盒（v 从下往上）})
    from PIL import Image, ImageDraw, ImageFont
    nc = W // cw; rows = -(-len(names) // nc); H = 2 ** math.ceil(math.log2(rows * ch)); z = ch / 112; im = Image.new('RGB', (W, H), INK); d = ImageDraw.Draw(im); uv = {}
    for k, nm in enumerate(names):
        x, y = k % nc * cw, k // nc * ch; bg, fg = cols[k % len(cols)]; e = (en or {}).get(nm, '')
        d.rectangle([x, y, x + cw - 1, y + ch - 1], fill=INK); g = lambda q: round(q * z); d.rectangle([x + g(5), y + g(5), x + cw - g(6), y + ch - g(6)], fill=bg); d.rectangle([x + g(12), y + g(12), x + cw - g(13), y + ch - g(13)], outline=GOLD, width=max(2, g(4)))
        s = min(g(58), int((cw - g(70)) / max(1, len(nm)))); s = min(s, g(48)) if e else s; f = ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc', s); d.text((x + cw / 2, y + ch * (.42 if e else .5)), nm, font=f, fill=fg, anchor='mm')
        if e: d.text((x + cw / 2, y + ch * .8), ' '.join(e), font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', max(10, g(15))), fill=fg, anchor='mm')
        uv[nm] = (x / W, 1 - (y + ch) / H, (x + cw) / W, 1 - y / H)
    return np.asarray(im, np.float32) / 255, uv
# 各商场外面的店招：店名、配色、英文小字
MALLS = {'powerlong': (['喜茶', '周大福', '优衣库', '鲜芋仙', '宝龙艺术中心', '精品超市', '瑞幸咖啡', '海边书屋', '遇见小面', '花间小铺', '煲仔皇', '童乐玩具', '六福珠宝', '闽南茶庄', '冰淇淋小站', '运动户外', '莲香楼', '明视眼镜',   # 前 6 个是南门两侧，后 24 个沿西、北、东三面排，走一圈大半不重样
    '鞋包工坊', '吃茶三千', '亲子画室', '七欣天', '绿植花房', '沙茶面馆', '美妆集合', '城市书店', '陶乡涮涮锅', '积木乐园', '甜品时光', '鲜果超市'],
    [('#1f7f9e', CREAM), ('#8c2f45', '#ffe2a6'), ('#c5503c', CREAM), ('#fff0d2', '#1c4d66'), ('#1c4d66', '#ffe2a6'), ('#2f8f7c', CREAM)],
    {'喜茶': 'TEA', '周大福': 'JEWELLERY', '优衣库': 'FASHION', '鲜芋仙': 'DESSERT', '宝龙艺术中心': 'ART CENTER', '精品超市': 'MARKET', '六福珠宝': 'JEWELLERY', '瑞幸咖啡': 'COFFEE'})}
if __name__ == '__main__':
    import sys, json
    if sys.argv[1] == 'signs':
        id, OUT = sys.argv[2], 'F:/ZUOPINJI/XiamenToyCity/raw/mall_build/'; n, c, e = MALLS[id]; a, uv = signs(n, c, 1024, 341, 75, en=e) if len(n) > 18 else signs(n, c, en=e)
        np.save(OUT + id + '_signs.npy', (a * 255 + .5).astype(np.uint8)); json.dump(uv, open(OUT + id + '_signs.json', 'w', encoding='utf-8'), ensure_ascii=False); np.save(OUT + 'mall_posters.npy', posters()); print('店招', len(n), '格'); sys.exit()
    from PIL import Image
    T = [(384, 252, f_win(k)) for k in range(4)] + [(128, 296, f_door), (128, 128, f_scale()), (384, 128, f_wave), (64, 64, f_stripe()), (64, 170, f_glass()), (128, 128, f_stone()), (256, 256, f_floor)]
    o = Image.new('RGB', (1200, 900), '#888'); x = y = h = 0
    for w, hh, f in T:
        a = np.zeros((hh, w, 4), np.float32); f(a); im = Image.fromarray((np.clip(a[..., :3], 0, 1) * 255).astype(np.uint8))
        if x + w > 1200: x = 0; y += h + 6; h = 0
        o.paste(im, (x, y)); x += w + 6; h = max(h, hh)
    s, _ = signs(['优衣库', '精品超市', '宝龙艺术中心'], [('#1f7f9e', CREAM), ('#c5503c', CREAM)], en={'优衣库': 'FASHION'}); o.paste(Image.fromarray((s * 255).astype(np.uint8)).resize((512, 128)), (600, 640)); o.paste(Image.fromarray(posters()).resize((768, 168)), (400, 400)); o.save(sys.argv[1])

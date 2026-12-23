# 磐基外面的贴图（地编 12-24）：酒红菱格带、四种两层高的名品大橱窗、竖长窗、写字楼窗、塔楼玻璃。颜色和 L1 室内（finish_gallery.js 的 paji、mall_style.js）一样
# 预览：python -X utf8 -B tools/v2/mall_tex_paji.py 输出.png
import numpy as np, math
import mall_front_tex as FT
WINE, WINE2, DEEP, CREAM, CREAM2, GOLD, INK = '#5d1a2e', '#9a2f48', '#4b1424', '#ffeac6', '#f6dcae', '#e2a84c', '#2a1420'
NAMES = ['星河生活馆', 'COACH', '银杏服饰', 'MICHAEL KORS', 'TORY BURCH', '沙坡珠宝', '松风美妆', '海风护肤', '沙坡咖啡', '筼筜书房', '花时间', '白鹭眼镜', '茶叙', '甜点铺子', '小小积木', '鹭江琴行', '丝巾与帽', '香氛实验室']
COLS = [(WINE, '#ffe2a6'), ('#fff0d8', WINE), (WINE2, '#fff0d8')]
def f_dia(a):                        # 酒红带的菱格暗纹：一格 1.6 米，细金线交叉，交点一颗金钉
    H, W = a.shape[:2]; yy, xx = np.mgrid[0:H, 0:W].astype(np.float32); x, y = (xx + .5) / W, (yy + .5) / H; a[..., :3] = FT.Cl(WINE)
    d = np.abs(((x + y) * 2) % 1 - .5); e = np.abs(((x - y) * 2) % 1 - .5); a[(np.maximum(d, e) < .3), :3] = FT.Cl('#74223a'); a[(np.maximum(d, e) < .14), :3] = FT.Cl('#8a2b45')
    a[(d > .475) | (e > .475), :3] = FT.Cl('#c78f45'); a[(d > .42) & (e > .42), :3] = FT.Cl('#ffd68a')
def _case(p, x0, x1, top, bot, c=CREAM):          # 展台：奶油面、金线、酒红脚
    p.bx(x0, top, x1, bot, c); p.bx(x0 - .004, top - .012, x1 + .004, top + .01, GOLD); p.bx(x0, bot - .03, x1, bot, WINE)
def _bag(p, x, y, w, c, c2=GOLD):                  # 手提包：y 是底
    h = w * 1.35; s = p.asp; q = lambda k: k / s * .56
    p.el(x, y - q(h * .78), w * .3, q(w * .46), c); p.el(x, y - q(h * .76), w * .22, q(w * .34), '#f4d2b0'); p.poly([(x - w * .42, y - q(h * .72)), (x + w * .42, y - q(h * .72)), (x + w * .5, y), (x - w * .5, y)], c)
    p.bx(x - w * .46, y - q(h * .46), x + w * .46, y - q(h * .42), c2); p.bx(x - w * .07, y - q(h * .52), x + w * .07, y - q(h * .34), c2)
def f_grand(kind):                   # 一间名品橱窗 15 × 8.5 米，两层高
    BACK = {'jewel': ('#a83a55', '#6d1f37'), 'bag': ('#ffe1ae', '#f0b878'), 'wear': ('#f8cfc0', '#dc9488'), 'watch': ('#3f8482', '#245457')}[kind]
    def f(a):
        p = FT.Pen(a); bx, el, po = p.bx, p.el, p.poly; bx(0, 0, 1, 1, GOLD); p.grad(.01, .02, .99, .8, *BACK); p.grad(.01, .8, .99, .97, '#d9a868', '#f4cf96'); bx(.01, .795, .99, .806, GOLD)
        light = {'jewel': '#c4566e', 'bag': '#fff2d6', 'wear': '#fde4d6', 'watch': '#5a9f9a'}[kind]
        for i in range(5):                          # 后墙五格护墙板，上面圆拱
            x = .03 + i * .19; bx(x, .22, x + .175, .76, light); el(x + .0875, .22, .0875, .12, light); bx(x + .012, .24, x + .163, .74, BACK[0]); el(x + .0875, .24, .0755, .1, BACK[0])
        for i in range(9): x = .06 + i * .11; bx(x - .002, .02, x + .002, .07 + .03 * (i % 2), GOLD); el(x, .085 + .03 * (i % 2), .012, .02, '#fffbe4')
        if kind == 'watch':
            el(.5, .43, .15, .265, GOLD); el(.5, .43, .14, .247, '#fff6e2'); el(.5, .43, .118, .208, '#f8e3bb'); el(.5, .43, .112, .197, '#fff6e2')
            for h in range(12):
                t = h * math.pi / 6; el(.5 + math.sin(t) * .1, .43 - math.cos(t) * .177, .008, .014, WINE if h % 3 else GOLD)
            po([(.494, .44), (.506, .44), (.503, .29), (.497, .29)], WINE); po([(.497, .42), (.503, .44), (.565, .5), (.57, .485)], WINE); el(.5, .43, .012, .021, GOLD)
            for k, x in enumerate((.09, .21, .33, .67, .79, .91)):
                t = [.62, .56, .66][k % 3]; _case(p, x - .04, x + .04, t, .88); bx(x - .013, t - .19, x + .013, t - .012, ['#8c3f2c', INK, WINE2][k % 3]); el(x, t - .1, .03, .053, GOLD); el(x, t - .1, .024, .043, '#fffaf0'); bx(x - .0015, t - .13, x + .0015, t - .1, INK); bx(x, t - .103, x + .013, t - .097, INK)
        elif kind == 'jewel':
            for k, x in enumerate((.12, .31, .5, .69, .88)):
                t = [.62, .54, .46, .54, .62][k]; _case(p, x - .06, x + .06, t, .88); po([(x - .016, t - .22), (x + .016, t - .22), (x + .02, t - .15), (x + .055, t - .1), (x + .05, t - .012), (x - .05, t - .012), (x - .055, t - .1), (x - .02, t - .15)], '#fff4e2')
                for q in range(9): u = (q / 8 - .5) * 2; el(x + u * .036, t - .125 + .06 * (1 - u * u), .0055, .0098, '#ffd257')
                el(x, t - .048, .011, .02, ['#4fc0d8', '#ffffff', '#e8455f', '#ffffff', '#57c48a'][k]); el(x, t - .048, .0045, .008, '#ffffff')
            for x in (.215, .405, .595, .785): bx(x - .001, .1, x + .001, .3, GOLD); po([(x, .28), (x + .02, .34), (x, .4), (x - .02, .34)], '#fff2c4'); po([(x, .28), (x + .02, .34), (x, .34)], '#ffd98a')
        elif kind == 'bag':
            for k, (x, t, w, c) in enumerate(((.1, .7, .085, WINE2), (.235, .6, .085, '#fff6e6'), (.5, .52, .16, WINE), (.765, .6, .085, '#d98a3a'), (.9, .7, .085, '#2f7f7c'))):
                _case(p, x - w * .72, x + w * .72, t, .88, '#fff6e6' if k != 1 else CREAM2); _bag(p, x, t - .012, w, c)
            for x in (.355, .645): _case(p, x - .035, x + .035, .74, .88); po([(x - .028, .728), (x - .028, .7), (x + .005, .69), (x + .02, .65), (x + .03, .65), (x + .03, .728), (x + .024, .728), (x + .02, .71), (x - .005, .728)], WINE2)
            for x in (.02, .93): bx(x, .05, x + .05, .78, WINE2); [bx(x + .01 + q * .014, .05, x + .013 + q * .014, .78, WINE) for q in range(3)]
        else:
            for s in (0, 1):
                for q in range(5): x = .015 + q * .017; x = 1 - x - .017 if s else x; bx(x, .04, x + .017, .8, [WINE2, WINE][q % 2])
            bx(.12, .74, .88, .8, '#fff2de'); bx(.12, .735, .88, .745, GOLD); bx(.16, .8, .84, .85, CREAM2)
            for k, (c, c2, sk) in enumerate(((WINE, WINE2, 1), ('#fff6e6', '#e9c48c', 0), ('#c33a4d', '#8f2438', 1), ('#2f7f7c', '#235f60', 0), ('#e2a84c', '#b97c2c', 1))):
                x = .2 + k * .15; y = .74; el(x, .3, .013, .027, '#fbe6cf'); bx(x - .004, .32, x + .004, .35, '#fbe6cf'); po([(x - .03, .35), (x + .03, .35), (x + .02, .47), (x - .02, .47)], c); po([(x - .038, .35), (x - .028, .345), (x - .022, .5), (x - .034, .5)], c2); po([(x + .038, .35), (x + .028, .345), (x + .022, .5), (x + .034, .5)], c2)
                if sk: po([(x - .02, .47), (x + .02, .47), (x + .058, y), (x - .058, y)], c); [po([(x + q * .006, .48), (x + q * .006 + .003, .48), (x + q * .02 + .006, y), (x + q * .02, y)], c2) for q in (-2, 0, 2)]
                else: po([(x - .02, .47), (x + .02, .47), (x + .024, y), (x + .004, y), (x, .52), (x - .004, y), (x - .024, y)], c2)
                bx(x - .021, .463, x + .021, .478, GOLD)
        p.sheen(.0, .0, .55, .98, .13); p.sheen(.5, 0, 1.05, .98, .09); bx(0, .97, 1, 1, WINE)
    return f
def _glass(p, x0, y0, x1, y1, nx=1, ny=3, fr=GOLD):
    p.bx(x0, y0, x1, y1, fr); w, h = (x1 - x0) / nx, (y1 - y0) / ny; d = .012 / p.asp
    for i in range(nx):
        for j in range(ny): p.grad(x0 + i * w + .018, y0 + j * h + d * .8, x0 + (i + 1) * w - .018, y0 + (j + 1) * h - d * .8, '#a8dde6', '#66b4c6')
    p.sheen(x0, y0, x1, y1, .3)
def f_tall(a):                       # 楼身竖长窗：一格 3 × 7.4 米；石板底、金窗框、酒红窗台
    FT.f_stone(CREAM, '#ecd09e')(a); p = FT.Pen(a); p.bx(.2, .07, .8, .93, CREAM2); _glass(p, .24, .09, .76, .87, 2, 4); p.bx(.18, .87, .82, .925, WINE); p.bx(.18, .865, .82, .876, GOLD); p.bx(.18, .055, .82, .075, GOLD)
def f_office(a):                     # 宽板写字楼：一格 3.2 × 3.8 米，奶油墙、横长窗、窗下酒红板
    p = FT.Pen(a); p.bx(0, 0, 1, 1, CREAM); p.bx(.1, .12, .9, .9, CREAM2); _glass(p, .13, .14, .87, .68, 2, 1); p.bx(.13, .69, .87, .87, WINE2); p.bx(.13, .685, .87, .705, GOLD); p.bx(0, .97, 1, 1, '#ecd09e')
def f_tower(a):                      # 塔楼：一格 3.5 × 4 米，浅金玻璃、金竖线、酒红层间板
    p = FT.Pen(a); p.bx(0, 0, 1, 1, '#fff2d8'); p.grad(.05, .03, .49, .76, '#bfe4e4', '#74b7c2'); p.grad(.51, .03, .95, .76, '#b4dee0', '#6aafbc'); p.sheen(.05, .03, .95, .76, .3); p.bx(.05, .78, .95, .96, WINE); p.bx(0, .765, 1, .785, GOLD); p.bx(0, .955, 1, .975, GOLD)
def f_lens(a): p = FT.Pen(a); p.bx(0, 0, 1, 1, GOLD); p.grad(.04, .04, .96, .96, '#d9f0ea', '#a8d8d8'); p.sheen(.04, .04, .96, .96, .35)
if __name__ == '__main__':
    import sys
    from PIL import Image
    if sys.argv[1] == 'signs':
        import json; OUT = 'F:/ZUOPINJI/XiamenToyCity/raw/mall_build/'; a, uv = FT.signs(NAMES, COLS); np.save(OUT + 'paji_signs.npy', (a * 255 + .5).astype(np.uint8)); json.dump(uv, open(OUT + 'paji_signs.json', 'w', encoding='utf-8'), ensure_ascii=False); print('店招', len(NAMES)); sys.exit()
    o = Image.new('RGB', (1060, 900), '#888'); x = y = h = 0
    for w, hh, f in [(520, 296, f_grand(k)) for k in ('jewel', 'bag', 'wear', 'watch')] + [(128, 128, f_dia), (128, 316, f_tall), (128, 152, f_office), (128, 146, f_tower), (64, 64, f_lens), (128, 296, lambda a: FT.f_door(a, WINE2, WINE))]:
        a = np.zeros((hh, w, 4), np.float32); f(a); im = Image.fromarray((np.clip(a[..., :3], 0, 1) * 255).astype(np.uint8))
        if x + w > 1060: x = 0; y += h + 6; h = 0
        o.paste(im, (x, y)); x += w + 6; h = max(h, hh)
    o.save(sys.argv[1])

# 商场外面共用的几种橱窗（地编 12-24）：书店、花店、玩具、茶庄、甜品、眼镜。一格 = 一间店面 6.4 × 4.2 米，和 mall_front_tex.f_win 同一套画笔
# frame = 窗框颜色（每座商场用自己的主色）；wood = 踢脚。预览：python -X utf8 -B tools/v2/mall_tex_shop.py 输出.png
import numpy as np, math
from mall_front_tex import Pen, CREAM, GOLD, INK, WOOD
RED, OR, YE, BL, GR, PK = '#e0563f', '#f0a03f', '#ffc84f', '#2f7fa8', '#3f9a86', '#f7a7a0'
def _room(p, frame, w0, w1, f0='#d99a5e', f1='#f0be82'):
    p.bx(0, 0, 1, 1, frame); p.grad(.03, .05, .97, .8, w0, w1); p.grad(.03, .8, .97, .92, f0, f1); p.bx(.03, .795, .97, .805, '#8c5230'); p.bx(.03, .05, .97, .1, CREAM)
    for x in np.linspace(.1, .9, 7): p.el(x, .1, .022, .018, '#fffdf0')
def _end(p, frame):
    p.sheen(.03, .05, .97, .92)
    for q in (.0, .323, .667, .985): p.bx(q, 0, q + .013, .93, frame); p.bx(q + .013, .05, q + .016, .92, GOLD)
    p.bx(0, .92, 1, .935, GOLD); p.bx(0, .935, 1, 1, INK); p.bx(0, 0, 1, .04, frame); p.bx(0, .04, 1, .05, GOLD)
def f_books(frame):
    def f(a):
        p = Pen(a); r = np.random.default_rng(4); _room(p, frame, '#f6dfae', '#e6bd7c'); bx, el = p.bx, p.el
        for x0, x1 in ((.06, .36), (.64, .94)):
            bx(x0, .17, x1, .9, '#8c5230')
            for y in (.33, .5, .67, .84):
                bx(x0 + .012, y - .135, x1 - .012, y, '#c98a4c'); x = x0 + .018
                while x < x1 - .035: w = .012 + .012 * r.random(); h = .085 + .04 * r.random(); bx(x, y - h, x + w, y, [RED, CREAM, BL, YE, GR, '#7a4a78', OR][r.integers(7)]); bx(x, y - h * .8, x + w, y - h * .7, CREAM); x += w + .003
        el(.5, .36, .1, .15, GOLD); el(.5, .36, .088, .132, '#7ec8d8'); p.poly([(.42, .4), (.47, .33), (.52, .39), (.55, .35), (.585, .41), (.55, .46), (.45, .46)], GR)                       # 圆窗看出去的山
        bx(.38, .7, .62, .73, '#8c5230'); bx(.4, .73, .42, .9, '#8c5230'); bx(.58, .73, .6, .9, '#8c5230')
        for k, c in enumerate((RED, BL, YE)): bx(.42 + .01 * k, .675 - k * .025, .52 - .01 * k, .7 - k * .025, c)
        el(.57, .6, .03, .045, YE); bx(.567, .63, .573, .7, GOLD); _end(p, frame)
    return f
def f_flower(frame):
    def f(a):
        p = Pen(a); r = np.random.default_rng(6); _room(p, frame, '#bfe3c9', '#8cc7a2'); bx, el = p.bx, p.el
        for k in range(5):                                                                 # 吊着的绿植
            x = .13 + k * .185; bx(x - .002, .1, x + .002, .22, INK); p.poly([(x - .035, .22), (x + .035, .22), (x + .025, .28), (x - .025, .28)], OR)
            for q in range(5): el(x - .04 + q * .02, .25 + .03 * (q % 3), .015, .05, ['#3f8f5b', '#5fb070'][q % 2])
        for row, (y, s) in enumerate(((.66, .85), (.9, 1.1))):
            bx(.06, y - .02, .94, y + .012, '#c98a4c')
            for k in range(8):
                x = .11 + k * .112 + .02 * (row % 2); c = [RED, PK, YE, '#fff6ea', '#c9536c', OR, '#b48ad0'][(k * 3 + row) % 7]
                p.poly([(x - .03 * s, y - .1 * s), (x + .03 * s, y - .1 * s), (x + .022 * s, y - .02), (x - .022 * s, y - .02)], [CREAM, '#7fb7c9', OR][k % 3])
                for q in range(6): u = x + (q % 3 - 1) * .024 * s; v = y - .13 * s - (q // 3) * .045 * s; el(u, v + .02, .012, .03, '#4f9a5b'); el(u, v, .017 * s, .026 * s, c); el(u, v, .006, .009, YE)
        _end(p, frame)
    return f
def f_toys(frame):
    def f(a):
        p = Pen(a); _room(p, frame, '#ffd98a', '#f7b96a'); bx, el = p.bx, p.el
        for k in range(8): p.poly([(.05 + k * .115, .11), (.15 + k * .115, .11), (.1 + k * .115, .19)], [RED, BL, GR, OR][k % 4])
        for y in (.44, .66):
            bx(.06, y, .94, y + .02, CREAM); bx(.06, y + .02, .94, y + .028, '#8c5230')
            for k in range(6):
                x = .13 + k * .148; t = (k + int(y * 10)) % 3
                if t == 0: el(x, y - .055, .035, .055, OR); el(x, y - .13, .028, .042, OR); [el(x + s * .02, y - .165, .011, .017, OR) for s in (-1, 1)]; el(x, y - .12, .013, .016, CREAM); [el(x + s * .01, y - .138, .004, .006, INK) for s in (-1, 1)]     # 小熊
                elif t == 1: bx(x - .045, y - .06, x + .045, y - .012, RED); bx(x - .02, y - .1, x + .03, y - .06, '#bfe6ef'); [el(x + s * .027, y - .012, .014, .02, INK) for s in (-1, 1)]                                                                       # 小车
                else: [bx(x - .03 + .03 * (q % 2), y - .045 * (q // 2 + 1), x + .03 * (q % 2), y - .045 * (q // 2), [BL, YE, RED, GR][q]) for q in range(4)]                                                                                                 # 积木
        el(.24, .8, .09, .1, BL); el(.24, .8, .055, .1, CREAM); el(.24, .8, .02, .1, RED); bx(.42, .74, .72, .9, RED); bx(.42, .78, .72, .8, YE); bx(.56, .74, .58, .9, YE); el(.85, .81, .06, .09, YE); el(.85, .81, .03, .09, OR); _end(p, frame)
    return f
def f_tea(frame):
    def f(a):
        p = Pen(a); _room(p, frame, '#e9b87a', '#cf8f55', '#8c5230', '#b9784a'); bx, el = p.bx, p.el
        for y in (.32, .48, .64):
            bx(.05, y, .95, y + .018, '#6b3b26')
            for k in range(11):                                                             # 一排排茶叶罐
                x = .085 + k * .083; c = ['#a8362c', '#2f6b58', '#d9a441', '#fff0d2'][(k + int(y * 20)) % 4]; bx(x - .026, y - .1, x + .026, y, c); bx(x - .021, y - .118, x + .021, y - .1, '#6b3b26'); el(x, y - .052, .016, .026, CREAM); el(x, y - .052, .008, .014, '#a8362c')
        bx(.1, .74, .9, .76, '#c98a4c'); bx(.12, .76, .88, .9, '#6b3b26')
        for k in range(6): el(.19 + k * .125, .83, .03, .045, '#d9a441'); el(.19 + k * .125, .83, .02, .03, '#6b3b26')
        el(.5, .7, .04, .04, '#a8362c'); el(.55, .69, .018, .025, '#a8362c'); el(.5, .66, .012, .012, GOLD); [el(.5 + s * .12 + .03 * q, .725, .014, .018, CREAM) for s in (-1, 1) for q in (0, 1)]; _end(p, frame)
    return f
def f_sweet(frame):
    def f(a):
        p = Pen(a); _room(p, frame, '#fbd0c4', '#f2a79c'); bx, el = p.bx, p.el
        for k, c in enumerate(('#fff6ea', '#7ed0cc', YE, PK, '#b48ad0')):                    # 大冰淇淋球
            x = .17 + k * .165; p.poly([(x - .045, .33), (x + .045, .33), (x, .5)], '#d99a4e'); el(x, .28, .055, .075, c); el(x, .215, .018, .027, RED); el(x - .02, .26, .012, .018, '#ffffff')
        bx(.06, .6, .94, .9, '#c9536c'); bx(.05, .575, .95, .605, CREAM); bx(.09, .64, .91, .78, '#dff4f4')
        for k in range(9): x = .13 + k * .092; el(x, .755, .032, .018, CREAM); bx(x - .024, .7, x + .024, .75, [CREAM, '#f7a7a0', '#8c5230', YE][k % 4]); bx(x - .024, .7, x + .024, .713, ['#e0563f', '#fff6ea'][k % 2]); el(x, .692, .009, .013, RED)
        for k in range(10): bx(.075 + k * .087, .8, .125 + k * .087, .88, '#dd6f86')
        _end(p, frame)
    return f
def f_optic(frame):
    def f(a):
        p = Pen(a); _room(p, frame, '#a9dde0', '#6fbcc4'); bx, el = p.bx, p.el
        bx(.38, .16, .62, .48, CREAM); bx(.38, .16, .62, .17, GOLD); [bx(.5 - .02 * (4 - q) * .8, .2 + q * .065, .5 + .02 * (4 - q) * .8, .235 + q * .065, INK) for q in range(4)]
        for x0 in (.06, .67):
            for y in (.27, .41, .55, .69):
                bx(x0, y + .03, x0 + .27, y + .045, CREAM)
                for k in range(3): x = x0 + .045 + k * .09; c = [RED, INK, '#8c5230', BL, OR][(k + int(y * 30)) % 5]; [(el(x + s * .018, y, .017, .025, c), el(x + s * .018, y, .011, .017, '#e6fbff')) for s in (-1, 1)]; bx(x - .004, y - .004, x + .004, y + .004, c)
        bx(.1, .76, .9, .79, CREAM); bx(.12, .79, .88, .9, frame); el(.5, .66, .06, .085, GOLD); el(.5, .66, .05, .07, '#e6fbff'); bx(.495, .73, .505, .76, GOLD); _end(p, frame)
    return f
KINDS = {'book': f_books, 'flower': f_flower, 'toy': f_toys, 'tea': f_tea, 'sweet': f_sweet, 'optic': f_optic}
if __name__ == '__main__':
    import sys; from PIL import Image
    o = Image.new('RGB', (384 * 3 + 20, 252 * 2 + 10), '#888')
    for i, (k, f) in enumerate(KINDS.items()): a = np.zeros((252, 384, 4), np.float32); f('#2f6b58')(a); o.paste(Image.fromarray((np.clip(a[..., :3], 0, 1) * 255).astype(np.uint8)), (i % 3 * 394, i // 3 * 262))
    o.save(sys.argv[1])

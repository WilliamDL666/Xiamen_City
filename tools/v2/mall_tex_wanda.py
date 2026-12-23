# 湖里万达外壳的贴图（地编 12-23 风格统一）：灯笼格、三色彩带、节庆海报、金街小吃铺面、闽南小楼二层、瓦面、店招图集
# 底子（画笔 Pen、f_win、f_door、signs）在 mall_front_tex.py。主色正红加橙；海浪纹是宝龙的，这里不用
# 预览：python -X utf8 -B tools/v2/mall_tex_wanda.py 输出.png    生成店招和海报：python -X utf8 -B tools/v2/mall_tex_wanda.py signs
import numpy as np, math
from mall_front_tex import Pen, Cl, CREAM, GOLD, INK, WOOD, f_win, f_door, f_glass, f_stone, f_stripe, signs
RED, DEEP, OR, YE = '#d8392f', '#96241f', '#f08a35', '#ffc84f'
def f_lattice(a):                    # 灯笼格：一格 2 × 2 米，金色斜方格，格心一只橙灯笼；上下左右都无缝
    p = Pen(a); H, W = a.shape[:2]; a[..., :3] = Cl(RED); x, y = (p.xx + .5) / W, (p.yy + .5) / H
    d = np.abs(np.abs(x - .5) + np.abs(y - .5) - .5); a[d < .075, :3] = Cl(DEEP); a[d < .05, :3] = Cl(GOLD)              # 斜方格
    for cx, cy in ((.5, .5), (0, 0), (1, 0), (0, 1), (1, 1)):
        for r, c in ((.27, DEEP), (.235, GOLD), (.2, RED)):                                                              # 六角小窗
            m = np.maximum(np.abs(x - cx) * 1.0, np.abs(x - cx) * .5 + np.abs(y - cy) * .87) < r; a[m, :3] = Cl(c)
        p.bx(cx - .012, cy - .16, cx + .012, cy + .18, YE); p.el(cx, cy, .12, .1, OR); p.el(cx, cy, .06, .1, '#ffb45a'); p.bx(cx - .055, cy - .115, cx + .055, cy - .085, GOLD); p.bx(cx - .055, cy + .085, cx + .055, cy + .115, GOLD)
def f_ribbon(a):                     # 三色彩带：一格 6 × 4.5 米，红、橙、黄三道，奶白勾边，里面斜着的亮片
    p = Pen(a); H, W = a.shape[:2]; x, y = p.xx / W, p.yy / H
    for k, (c, l) in enumerate(((YE, '#ffe08a'), (OR, '#ffa957'), (RED, '#ef5a45'))):
        m = (y >= k / 3) & (y < (k + 1) / 3); a[m, :3] = Cl(c); s = (x * 2 + y * 1.5 + k * .35) % 1; a[m & (s < .22), :3] = Cl(l)
    for y0 in (0, 1 / 3, 2 / 3): p.bx(0, y0 - .012, 1, y0 + .022, CREAM)
    p.bx(0, .97, 1, 1, CREAM)
def f_game(a):                       # 店面 6.4 × 4.2：电玩城
    p = Pen(a); bx, el = p.bx, p.el; bx(0, 0, 1, 1, RED); p.grad(.03, .05, .97, .8, '#5b3f8f', '#8a4f9c'); p.grad(.03, .8, .97, .92, '#d99a5e', '#f0be82')
    for k in range(9): p.poly([(.08 + k * .1, .12), (.13 + k * .1, .12), (.105 + k * .1, .2)], [YE, '#ff8f6b', '#7ed0cc'][k % 3])
    for k, c in enumerate((RED, '#2f7fa8', OR, '#2f8f7c', '#c9536c')):
        x = .08 + k * .175; bx(x, .34, x + .14, .9, c); bx(x + .01, .3, x + .13, .38, YE); bx(x + .02, .42, x + .12, .6, INK); el(x + .07, .51, .03, .05, ['#ffc84f', '#7ed0cc', '#ff8f6b', '#fff0d2', '#9be07a'][k]); bx(x + .01, .64, x + .13, .69, CREAM); el(x + .045, .655, .012, .016, RED); el(x + .09, .655, .012, .016, '#2f7fa8'); bx(x + .03, .74, x + .11, .85, INK)
    _frame(p, RED)
def f_hall(a, frame=RED):                       # 店面 6.4 × 4.2：酒楼、火锅
    p = Pen(a); bx, el = p.bx, p.el; bx(0, 0, 1, 1, frame); p.grad(.03, .05, .97, .8, '#f6c983', '#eaa35c'); p.grad(.03, .8, .97, .92, '#b9603a', '#d98c55')
    for x in (.2, .5, .8): el(x, .5, .125, .19, WOOD); el(x, .5, .105, .16, '#fff0d2'); bx(x - .004, .34, x + .004, .66, WOOD); bx(x - .105, .496, x + .105, .504, WOOD); bx(x - .055, .37, x - .048, .63, WOOD); bx(x + .048, .37, x + .055, .63, WOOD)     # 圆窗
    for x in (.09, .35, .65, .91): bx(x - .003, .05, x + .003, .2, INK); el(x, .25, .045, .06, RED); el(x, .25, .02, .06, '#f2604b'); bx(x - .022, .19, x + .022, .205, GOLD); bx(x - .022, .295, x + .022, .31, GOLD); bx(x - .004, .31, x + .004, .37, GOLD)
    for x in (.27, .73): el(x, .8, .15, .03, CREAM); el(x, .79, .15, .028, RED); bx(x - .02, .8, x + .02, .9, WOOD); el(x, .765, .05, .03, GOLD); el(x, .75, .04, .02, '#e0563f'); [el(x + q * .09, .775, .024, .012, CREAM) for q in (-1, 1)]; [bx(x + q * .19 - .025, .73, x + q * .19 + .025, .9, DEEP) for q in (-1, 1)]
    _frame(p, frame)
def _frame(p, frame):
    p.sheen(.03, .05, .97, .92)
    for q in (.0, .323, .667, .985): p.bx(q, 0, q + .013, .93, frame); p.bx(q + .013, .05, q + .016, .92, GOLD)
    p.bx(0, .92, 1, .935, GOLD); p.bx(0, .935, 1, 1, INK); p.bx(0, 0, 1, .04, frame); p.bx(0, .04, 1, .05, GOLD)
def f_stall(kind):                   # 金街小吃铺 6.2 × 3.8 米：敞开的灶台，挂菜单布条、灯泡、蒸汽。0 汤锅、1 蒸笼、2 煎锅、3 甜品
    def f(a):
        p = Pen(a); bx, el = p.bx, p.el; w0, w1 = [('#f6c983', '#e59a55'), ('#fbdc9c', '#efb163'), ('#ef9a6a', '#cf6b48'), ('#a6dcd3', '#64b3ac')][kind]
        bx(0, 0, 1, 1, '#8c4a2c'); p.grad(.03, .03, .97, .66, w0, w1)
        for y in (.3, .44): bx(.06, y, .94, y + .018, WOOD); [(bx(.085 + k * .06, y - (.07 + .03 * (k * 7 % 3) / 2), .12 + k * .06, y, [RED, CREAM, '#2f8f7c', YE, '#8c4a2c'][(k * 3 + int(y * 10)) % 5])) for k in range(14)]
        for k in range(7): x = .1 + k * .135; bx(x - .035, .05, x + .035, .2, [RED, YE, CREAM][k % 3]); bx(x - .035, .185, x + .035, .2, GOLD); [bx(x - .008, .075 + q * .035, x + .008, .098 + q * .035, CREAM if k % 3 == 0 else DEEP) for q in range(3)]
        bx(.0, .66, 1, 1, [RED, '#1f6b57', DEEP, '#2f7fa8'][kind]); bx(0, .63, 1, .675, CREAM); bx(0, .675, 1, .69, GOLD); bx(0, .95, 1, 1, INK)
        for k in range(8): x = .0625 + k * .125; p.poly([(x - .045, .82), (x, .73), (x + .045, .82), (x, .91)], GOLD); p.poly([(x - .033, .82), (x, .753), (x + .033, .82), (x, .887)], OR)
        for k in range(4):
            x = .15 + k * .235
            if kind == 0: bx(x - .075, .53, x + .075, .635, '#b9c4c4'); bx(x - .085, .52, x + .085, .54, '#e6ecea'); el(x, .52, .07, .016, ['#e07a3a', '#f0b03f', '#c5503c', '#fbe3a8'][k]); [el(x + o, .5 - q * .035, .03 - q * .007, .02, '#fffaf0') for q, o in ((0, 0), (1, .018), (2, .004))]
            elif kind == 1: [(bx(x - .075, .58 - q * .05, x + .075, .625 - q * .05, '#d9a562'), bx(x - .08, .575 - q * .05, x + .08, .585 - q * .05, '#8c5230')) for q in range(3)]; el(x, .475, .07, .03, '#fff6e4')
            elif kind == 2: bx(x - .085, .59, x + .085, .635, INK); el(x, .585, .085, .02, '#3b4a52'); [el(x + q * .045, .575, .02, .014, [YE, OR][q % 2]) for q in (-1, 0, 1)]; el(x, .52, .03, .03, '#fffaf0')
            else: [(p.poly([(x + q * .05 - .022, .56), (x + q * .05 + .022, .56), (x + q * .05 + .015, .63), (x + q * .05 - .015, .63)], CREAM), el(x + q * .05, .553, .024, .022, ['#f7a7a0', YE, '#8fd0a0'][(q + k) % 3])) for q in (-1, 0, 1)]
        for x in (0, .975): bx(x, 0, x + .025, .66, '#8c4a2c')
        bx(0, 0, 1, .03, '#8c4a2c')
    return f
def f_house(kind):                   # 金街小楼二层 7.4 × 4 米：两扇百叶窗、窗台花、腰线
    w, j, s = [('#ffd98f', '#efbd6a', '#2f8f7c'), ('#f6a06a', '#e28650', CREAM), (CREAM, '#ecd2a0', RED), ('#f2c2a4', '#e0a582', '#2f7fa8')][kind]
    def f(a):
        p = Pen(a); bx, el = p.bx, p.el; bx(0, 0, 1, 1, w)
        for q in range(9): bx(0, q / 9, 1, q / 9 + .008, j)
        for x in (.27, .73):
            bx(x - .17, .2, x + .17, .8, GOLD); bx(x - .155, .22, x + .155, .78, s if s != CREAM else '#8c2f45'); bx(x - .075, .24, x + .075, .76, '#7cc4dc'); bx(x - .075, .24, x + .075, .5, '#a9e0ea'); bx(x - .005, .24, x + .005, .76, CREAM); bx(x - .075, .49, x + .075, .51, CREAM)
            for q in range(9):
                for o in (-.147, .085): bx(x + o, .26 + q * .055, x + o + .062, .285 + q * .055, GOLD if s == RED else '#fff0d2')
            bx(x - .19, .8, x + .19, .84, CREAM); bx(x - .15, .74, x + .15, .8, DEEP); [el(x - .13 + q * .043, .73, .024, .035, [RED, '#4e8847', YE, '#6fae4f'][q % 4]) for q in range(7)]
        bx(0, 0, 1, .05, GOLD); bx(0, .05, 1, .09, DEEP); bx(0, .95, 1, 1, GOLD)
    return f
def f_tile(base='#1f6b57', hi='#2f8f73', lo='#134a3c'):       # 筒瓦：一格 1.2 × 1.2 米，一条条瓦垄加横向接缝
    def f(a):
        p = Pen(a); x = (p.xx / p.W * 4) % 1; y = (p.yy / p.H * 3) % 1; a[..., :3] = Cl(base); a[x < .16, :3] = Cl(lo); a[(x > .4) & (x < .62), :3] = Cl(hi); a[(y < .1) & (x > .16), :3] = Cl(lo)
    return f
def f_paint(a):                      # 牌坊额枋彩画一格 2.4 × .5：墨绿底、金框、橙菱花
    p = Pen(a); bx = p.bx; bx(0, 0, 1, 1, GOLD); bx(.02, .1, .98, .9, '#1f6b57'); bx(.06, .2, .94, .8, '#134a3c')
    for x in (.2, .5, .8): p.poly([(x - .11, .5), (x, .14), (x + .11, .5), (x, .86)], GOLD); p.poly([(x - .08, .5), (x, .24), (x + .08, .5), (x, .76)], RED); p.el(x, .5, .025, .12, YE)
def posters():                       # 节庆海报四张（每张 256 × 224）
    from PIL import Image, ImageDraw, ImageFont
    im = Image.new('RGB', (1024, 224), INK); d = ImageDraw.Draw(im); F = lambda s: ImageFont.truetype('C:/Windows/Fonts/msyhbd.ttc', s)
    for k, (t, e, bg) in enumerate((('金街夜市', 'NIGHT MARKET', '#8c2620'), ('元宵灯会', 'LANTERN SHOW', '#2b4a86'), ('亲子乐园', 'KIDS CLUB', '#ffc84f'), ('周五影城', 'MOVIE NIGHT', '#f08a35'))):
        c = Image.new('RGB', (236, 204), bg); g = ImageDraw.Draw(c)
        if k == 0:
            for q in range(4): x = 32 + q * 58; g.polygon([(x - 27, 92), (x + 27, 92), (x + 20, 66), (x - 20, 66)], fill=[RED, CREAM][q % 2]); g.rectangle([x - 22, 92, x + 22, 150], fill='#ffd98f'); g.rectangle([x - 22, 118, x + 22, 150], fill=['#f08a35', '#2f8f7c'][q % 2]); g.ellipse([x - 9, 100, x + 9, 118], fill=RED)
            for q in range(9): g.ellipse([8 + q * 26, 22 + 14 * math.sin(q * .8), 22 + q * 26, 36 + 14 * math.sin(q * .8)], fill=YE)
        elif k == 1:
            g.ellipse([150, 14, 214, 78], fill='#ffe9a8')
            for x, y, r in ((56, 74, 34), (124, 104, 28), (186, 118, 22)): g.line([(x, 0), (x, y)], fill=GOLD, width=3); g.ellipse([x - r, y - r * .8, x + r, y + r * .8], fill=RED); g.ellipse([x - r * .5, y - r * .8, x + r * .5, y + r * .8], fill='#f2604b'); g.rectangle([x - r * .5, y - r * .95, x + r * .5, y - r * .7], fill=GOLD); g.rectangle([x - r * .5, y + r * .7, x + r * .5, y + r * .95], fill=GOLD); g.line([(x, y + r), (x, y + r * 1.6)], fill=YE, width=5)
        elif k == 2:
            g.pieslice([46, 30, 190, 174], 180, 360, fill=RED); g.pieslice([82, 30, 154, 174], 180, 360, fill=CREAM); g.rectangle([112, 102, 124, 150], fill=WOOD); g.ellipse([20, 104, 62, 146], fill='#2f7fa8'); g.ellipse([176, 96, 216, 136], fill='#2f8f7c')
        else:
            g.ellipse([26, 34, 112, 120], fill=INK); [g.ellipse([69 + 26 * math.cos(q * 1.257) - 10, 77 + 26 * math.sin(q * 1.257) - 10, 69 + 26 * math.cos(q * 1.257) + 10, 77 + 26 * math.sin(q * 1.257) + 10], fill=CREAM) for q in range(5)]; g.polygon([(140, 70), (206, 70), (196, 150), (150, 150)], fill=CREAM); [g.polygon([(144 + q * 17, 70), (152 + q * 17, 70), (152 + q * 13, 150), (150 + q * 14, 150)], fill=RED) for q in range(4)]; [g.ellipse([134 + q * 15, 44 + 8 * (q % 2), 160 + q * 15, 72], fill=YE) for q in range(4)]
        g.rectangle([0, 156, 236, 204], fill=DEEP if k != 0 else OR); g.text((118, 174), t, font=F(27), fill='#ffe9b0' if k else CREAM, anchor='mm'); g.text((118, 194), ' '.join(e), font=ImageFont.truetype('C:/Windows/Fonts/arialbd.ttf', 10), fill=CREAM, anchor='mm')
        x = k * 256; d.rectangle([x, 0, x + 255, 223], fill=GOLD); d.rectangle([x + 6, 6, x + 249, 217], fill=DEEP); im.paste(c, (x + 10, 10))
    return np.asarray(im)
NAMES = ['万达影城', '沃尔玛', '大玩家', '大歌星', '优衣库', '满记甜品', '丙州煎蟹', '国惠大酒楼', '万宁', '儿童城', '国美电器', '咖啡工坊', '鹭岛金店', '潮流鞋包', '鑫客家府第', '书香阁']
KIND = {'万达影城': 'game', '沃尔玛': 5, '大玩家': 'game', '大歌星': 'game', '优衣库': 0, '满记甜品': 2, '丙州煎蟹': 'hall', '国惠大酒楼': 'hall', '万宁': 3, '儿童城': 1, '国美电器': 5, '咖啡工坊': 2, '鹭岛金店': 3, '潮流鞋包': 1, '鑫客家府第': 'hall', '书香阁': 4}
EN = {'万达影城': 'CINEMA', '沃尔玛': 'SUPERMARKET', '大玩家': 'GAME', '大歌星': 'KTV', '优衣库': 'FASHION', '满记甜品': 'DESSERT', '丙州煎蟹': 'SEAFOOD', '国惠大酒楼': 'RESTAURANT', '万宁': 'BEAUTY', '儿童城': 'KIDS', '国美电器': 'ELECTRONICS', '咖啡工坊': 'COFFEE', '鹭岛金店': 'JEWELLERY', '潮流鞋包': 'SHOES', '书香阁': 'BOOKS'}
COLS = [(RED, '#ffe9b0'), (CREAM, DEEP), (OR, '#ffffff'), ('#1f6b57', '#ffe9b0'), (YE, DEEP), ('#8c2f45', '#ffe2a6'), ('#23405e', '#ffe9b0')]
FOOD = ['沙茶面', '海蛎煎', '花生汤', '土笋冻', '姜母鸭', '烧仙草', '满煎糕', '鱼丸汤', '四果汤', '麻糍', '五香卷', '面线糊', '金街茶铺', '手作糖画']
EXTRA = ['金街']
FK = {'沙茶面': 0, '海蛎煎': 2, '花生汤': 0, '土笋冻': 3, '姜母鸭': 0, '烧仙草': 3, '满煎糕': 2, '鱼丸汤': 0, '四果汤': 3, '麻糍': 1, '五香卷': 2, '面线糊': 0, '金街茶铺': 1, '手作糖画': 3}
if __name__ == '__main__':
    import sys, json
    if sys.argv[1] == 'signs':
        OUT = 'F:/ZUOPINJI/XiamenToyCity/raw/mall_build/'; a, uv = signs(NAMES + FOOD[:12] + EXTRA + FOOD[12:], COLS, W=1024, cw=256, ch=64, en=None); np.save(OUT + 'wanda_signs.npy', (a * 255 + .5).astype(np.uint8)); json.dump(uv, open(OUT + 'wanda_signs.json', 'w', encoding='utf-8'), ensure_ascii=False); np.save(OUT + 'wanda_posters.npy', posters()); print('店招', len(uv), a.shape); sys.exit()
    from PIL import Image
    T = [(192, 192, f_lattice), (256, 192, f_ribbon), (320, 210, f_game), (320, 210, f_hall)] + [(320, 196, f_stall(k)) for k in range(4)] + [(256, 140, f_house(k)) for k in range(4)] + [(96, 96, f_tile()), (240, 50, f_paint), (128, 296, lambda a: f_door(a, OR, DEEP)), (64, 140, f_glass('#a5dcea', '#4c9cc4', band=OR))]
    o = Image.new('RGB', (1320, 1080), '#888'); x = y = h = 0
    for w, hh, f in T:
        a = np.zeros((hh, w, 4), np.float32); f(a); im = Image.fromarray((np.clip(a[..., :3], 0, 1) * 255).astype(np.uint8))
        if x + w > 1320: x = 0; y += h + 6; h = 0
        o.paste(im, (x, y)); x += w + 6; h = max(h, hh)
    s, _ = signs(NAMES[:8] + FOOD[:8], COLS, W=1024, cw=256, ch=64); y += h + 6; o.paste(Image.fromarray((s * 255).astype(np.uint8)).resize((640, 160)), (0, y)); o.paste(Image.fromarray(posters()).resize((670, 147)), (646, y)); o.save(sys.argv[1])

# res_r06 城中村握手楼（三栋窄楼并排：曾厝垵、沙坡尾、厦港、湖里城中村那种）
# 依据：参考图/生成参考_居民楼/R06_城中村自建房_正面/背面.png + 居民楼生图提示词.md（类型楼）；尺寸按 README_居民楼.md：
#   每栋宽 4.5–5.5、深 12、缝 0.4，默认 5 / 4 / 6 层 · 3.0（从左到右：白瓷砖、浅粉涂料、浅绿瓷砖）
# 每栋一个开间：前后每层一扇窗 + 不锈钢防盗网（4–6 根竖杆 + 2 根横杆的简化格栅，带斜雨披）+ 晾的衣服 + 一台空调外机
# 一楼：白楼 = 红白条纹雨篷小店，粉楼 = 灰色卷帘门，绿楼 = 杏色雨篷小店；背面一楼是两个百叶通风口
# 屋顶露台：一圈矮女儿墙 + 不锈钢栏杆，后半是蓝色铁皮加建小屋（门 + 带栏小窗），屋顶上水塔 + 太阳能热水器，前半几盆植物
# 和参考图刻意不同：瓷砖分格缝不做（面数），只留每层挑出的线脚；防盗网按规矩简化成竖杆 + 横杆；水塔、太阳能是简单版（R10 小件另有人做）
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, mat, glass
from mathutils import Vector

# ------------------------------------------------------------------ 可调参数
# 每栋：(宽, 层数, 外墙, 一楼)；外墙 white / pink / green，一楼 stripe（条纹雨篷店）/ shutter（卷帘门）/ shop（杏色雨篷店）
BLDS = [(5.0, 5, 'white', 'stripe'), (4.6, 4, 'pink', 'shutter'), (5.4, 6, 'green', 'shop')]
DEPTH = 12.0               # 进深
GAP = 0.4                  # 楼间缝
FH = 3.0                   # 层高

THEME = dict(white=('#f2efe8', '#dcd7cd'), pink=('#f3b4a4', '#e69a89'), green=('#b6dcae', '#9cc994'))
TILE = dict(white='#d6d2ca', green='#93bf8b')                      # 瓷砖楼的砖缝颜色
CLOTH = ['#f5c2d4', '#a8c7f0', '#fbe29c', '#c7b3ec', '#ffffff', '#9fd8c6', '#f6b07a']


def build(blds, key, views=('front', 'back')):
    lib.reset()
    hy = DEPTH / 2
    steel = bevel(mat('r06_steel', '#b7bec4', .35, .55), 0)                # 不锈钢防盗网、栏杆
    hood = bevel(mat('r06_hood', '#9aa3aa', .45, .4), 0)                   # 防盗网雨披
    gl = bevel(glass('r06_glass', '#4f8f8c', rough=.15, metal=.15), 0)     # 窗玻璃（后面墨绿窗帘的颜色）
    acm = bevel(mat('r06_ac', '#f4f4f1', .5), 0)
    fan = bevel(mat('r06_fan', '#7d858c', .6), 0)
    blue = mat('r06_shed', '#3f7fd0', .55)                                 # 蓝色铁皮
    blue_r = bevel(mat('r06_shed_rib', '#3570bd', .55), 0)
    door = bevel(mat('r06_door', '#c9ccce', .6), 0)
    white = bevel(mat('r06_white', '#f6f4ee', .55), 0)
    tankm = mat('r06_tank', '#c6cdd3', .3, .6)
    solar = bevel(mat('r06_solar', '#2f5fa8', .3, .3), 0)
    red = bevel(mat('r06_red', '#d9483c', .55), 0)
    pot = bevel(mat('r06_pot', '#c8774a', .8), 0)
    leaf = mat('r06_leaf', '#5fae5a', .8)
    lit = mat('r06_lit', '#f4dcae', .7, lit=True)
    shelf = bevel(mat('r06_shelf', '#c49a6c', .7), 0)
    shut = bevel(mat('r06_shutter', '#a9adb1', .5, .3), 0)
    vent = bevel(mat('r06_vent', '#8f969c', .6), 0)
    cloth = [bevel(mat(f'r06_cloth{i}', c, .8), 0) for i, c in enumerate(CLOTH)]
    goods = [bevel(mat(f'r06_goods{i}', c, .7), 0) for i, c in enumerate(('#e46b5c', '#f2c14e', '#62b0e8', '#7cc576'))]
    awn = dict(stripe=(bevel(mat('r06_awn_red', '#e2574c', .7), 0), white), shop=(bevel(mat('r06_awn_apricot', '#f4b97a', .7), 0), bevel(mat('r06_awn_cream', '#fbe7c6', .7), 0)))

    class Face:
        def __init__(s, o, t):
            s.o = Vector(o); s.t = Vector(t); s.n = Vector((t[1], -t[0])); s.rz = math.atan2(t[1], t[0])
        def p(s, u, d, z): c = s.o + s.t * u + s.n * d; return (c.x, c.y, z)
        def box(s, u, d, z, w, dep, h, m):
            c = s.o + s.t * u + s.n * d; box(c.x, c.y, z, w, dep, h, m, s.rz)

    def cage(F, u, z, cw, ci):
        """一层：窗 + 防盗网 + 晾衣 + 雨披（z = 层底）"""
        F.box(u, .02, z + .7, cw - .3, .08, 1.6, gl)
        F.box(u, .03, z + .62, cw - .1, .1, .1, white)                     # 窗台
        P = .55; z0, z1 = z + .55, z + 2.45
        F.box(u, P / 2, z0, cw, P, .08, steel)                             # 底板
        for i in range(5): F.box(u - cw / 2 + .04 + i * (cw - .08) / 4, P - .02, z0, .05, .05, z1 - z0, steel)
        for zz in (z0 + .9, z1 - .05): F.box(u, P - .02, zz, cw, .05, .05, steel)
        for s in (-1, 1):
            F.box(u + s * (cw / 2 - .02), P / 2, z1 - .05, .05, P, .05, steel)
        bar(F.p(u, -.02, z1 + .35), F.p(u, P + .15, z1 + .02), cw + .2, .06, hood)   # 斜雨披
        for j, du in enumerate((-.4, .35)):                                # 晾的衣服（挂在上横杆下面）
            c = cloth[(ci + j * 3) % len(cloth)]
            if j == 0: F.box(u + du * cw / 2, P - .2, z1 - .78, .6, .05, .7, c)
            else: F.box(u + du * cw / 2, P - .2, z1 - .92, .4, .05, .85, c)

    def ac(F, u, z):
        F.box(u, .2, z + .75, .82, .36, .58, acm)
        c = F.p(u - .1, .4, z + .75 + .29)
        cyl(c[0] - F.n.x * .02, c[1] - F.n.y * .02, c[2] - .2, .2, .4, fan, seg=8)      # 风扇圆（埋一半在机身里）
        F.box(u, .2, z + .68, .7, .36, .06, steel)

    def awning(F, u, z, w, kind):
        a, b = awn[kind]; n = 6 if kind == 'stripe' else 1
        for i in range(n):
            uu = u - w / 2 + w * (i + .5) / n
            m = a if (i % 2 == 0) else b
            bar(F.p(uu, -.02, z + 2.75), F.p(uu, 1.1, z + 2.25), w / n + .01, .06, m)
        for i in range(8):                                                  # 垂边（锯齿）
            uu = u - w / 2 + w * (i + .5) / 8
            F.box(uu, 1.12, z + 2.0, w / 8 - .05, .05, .28, a if (i % 2 == 0 or kind == 'shop') else b)

    def shopfront(F, u, w, kind):
        F.box(u, .02, .15, w - .8, .06, 2.4, lit)                           # 店里暖光
        for k in range(2):                                                  # 货架（背板 + 两层隔板）+ 彩色货箱
            uu = u + (k - .5) * (w - 1.6) / 2
            F.box(uu, .1, .15, 1.3, .1, 1.7, shelf)
            for zz in (.15, .75, 1.35):
                if zz > .2: F.box(uu, .35, zz - .06, 1.3, .5, .06, shelf)
                for j in range(3):
                    F.box(uu - .4 + j * .4, .38, zz, .32, .36, .3 + .08 * ((j + k) % 2), goods[(j + k + int(zz * 3)) % 4])
        for s in (-1, 1): F.box(u + s * (w / 2 - .25), .08, 0, .35, .16, 2.75, white)
        F.box(u, .08, 2.6, w, .16, .25, white)
        F.box(u, .4, 0, w - .4, .8, .15, white)                             # 台阶
        awning(F, u, 0, w + .1, kind)

    def shutter(F, u, w):
        F.box(u, .05, .05, w - 1.0, .1, 2.45, shut)
        for i in range(10): F.box(u, .1, .2 + i * .24, w - 1.0, .04, .05, door)
        F.box(u, .14, 2.45, w - .7, .28, .35, door)                         # 卷帘盒
        for s in (-1, 1): F.box(u + s * (w / 2 - .45), .08, 0, .1, .16, 2.5, door)

    tot = sum(b[0] for b in blds) + GAP * (len(blds) - 1)
    x = -tot / 2
    for bi, (w, nf, th, g) in enumerate(blds):
        xc = x + w / 2; x += w + GAP
        wc, lc = THEME[th]
        wm = mat(f'r06_wall_{th}', wc, .7); ld = bevel(mat(f'r06_ledge_{th}', lc, .65), 0)
        Hb = nf * FH
        box(xc, 0, 0, w, DEPTH, Hb, wm)
        for k in range(1, nf):                                              # 每层挑出线脚
            box(xc, 0, k * FH - .15, w + .14, DEPTH + .16, .22, ld)
        box(xc, 0, 0, w + .1, DEPTH + .1, .3, ld)                           # 勒脚
        if th in TILE:                                                      # 瓷砖楼：每层两道浅浅的砖缝线（只做横缝）
            gm = bevel(mat(f'r06_grout_{th}', TILE[th], .7), 0)
            for k in range(1, nf):
                for f in (.33, .66): box(xc, 0, k * FH + f * FH, w + .04, DEPTH + .04, .035, gm)
        front = Face((xc, -hy), (1, 0)); back = Face((xc, hy), (-1, 0))
        cw = min(3.0, w - 1.7); uc = (w / 2 - .25 - cw / 2)               # 防盗网靠一侧，空调在另一侧
        for k in range(1, nf):
            z = k * FH
            for fi, F in enumerate((front, back)):
                cage(F, uc, z, cw, bi * 3 + k + fi * 2)
                ac(F, -w / 2 + .6, z)
                if fi == 1: F.box(-w / 2 + .45, .05, z + 1.6, .5, .1, .7, gl)      # 背面小窗（厕所）
        # 一楼
        if g == 'shutter': shutter(front, 0, w)
        else: shopfront(front, 0, w, g)
        for s in (-1, 1):                                                   # 背面一楼百叶通风口
            back.box(s * w / 4, .05, .8, 1.0, .1, .5, vent)
            for j in range(3): back.box(s * w / 4, .12, .85 + j * .15, .95, .05, .05, white)
        front.box(w / 2 - .12, .1, .3, .1, .1, Hb - .3, white)              # 雨水管
        # 两头外侧墙：每层一扇小窗
        for sx in (-1, 1):
            if (sx < 0 and bi == 0) or (sx > 0 and bi == len(blds) - 1):
                for k in range(1, nf):
                    for yy in (-2.5, 2.5):
                        box(xc + sx * (w / 2 + .03), yy, k * FH + 1.0, .1, .7, 1.0, gl)
                        box(xc + sx * (w / 2 + .06), yy, k * FH + .9, .14, .9, .1, white)

        # ---- 屋顶露台：女儿墙 + 不锈钢栏杆 + 蓝铁皮小屋 + 水塔 + 太阳能 + 盆栽
        box(xc, 0, Hb, w + .12, DEPTH + .12, .45, ld)
        box(xc, 0, Hb, w - .4, DEPTH - .4, .5, wm)                          # 露台地面（比女儿墙低一点）
        rx, ry = w / 2 - .12, hy - .12; zr = Hb + .45
        for a, b in (((-rx, -ry), (rx, -ry)), ((rx, -ry), (rx, ry)), ((rx, ry), (-rx, ry)), ((-rx, ry), (-rx, -ry))):
            bar((xc + a[0], a[1], zr + .95), (xc + b[0], b[1], zr + .95), .07, .07, steel)
            bar((xc + a[0], a[1], zr + .5), (xc + b[0], b[1], zr + .5), .05, .05, steel)
            L = (Vector(b) - Vector(a)).length; n = max(1, round(L / 1.6))
            for i in range(n):
                p = Vector(a) + (Vector(b) - Vector(a)) * (i / n)
                box(xc + p.x, p.y, zr, .06, .06, 1.0, steel)
        # 蓝铁皮加建
        sy0, sy1 = -.8, hy - .5; sw = w - .9; zs = Hb + .5; sh = 2.5
        box(xc, (sy0 + sy1) / 2, zs, sw, sy1 - sy0, sh, blue)
        for i in range(int(sw / .32)):                                       # 正面瓦楞竖纹
            box(xc - sw / 2 + .16 + i * .32, sy0 - .02, zs, .07, .06, sh, blue_r)
        bar((xc, sy1 + .35, zs + sh + .45), (xc, sy0 - .45, zs + sh + .05), sw + .5, .1, blue)     # 单坡屋面
        for i in range(int((sw + .4) / .45)):                               # 屋面瓦楞
            xx = xc - sw / 2 - .1 + i * .45
            bar((xx, sy1 + .35, zs + sh + .52), (xx, sy0 - .45, zs + sh + .12), .08, .06, blue_r)
        box(xc + sw / 2 - .7, sy0 - .05, zs, .8, .1, 2.0, door)              # 门
        box(xc - sw / 4 - .2, sy0 - .05, zs + 1.0, 1.1, .08, .8, gl)        # 带栏小窗
        box(xc - sw / 4 - .2, sy0 - .09, zs + .95, 1.25, .08, .08, white)
        box(xc - sw / 4 - .2, sy0 - .09, zs + 1.8, 1.25, .08, .08, white)
        for j in range(4): box(xc - sw / 4 - .65 + j * .3, sy0 - .1, zs + 1.0, .04, .04, .8, steel)
        def zroof(y): return zs + sh + .05 + (y - (sy0 - .45)) / (sy1 + .35 - (sy0 - .45)) * .4 + .1
        # 水塔（不锈钢，圆筒 + 圆顶，四脚架）
        tx, ty = xc - w * .18, sy1 - 1.6; zt = zroof(ty) + .6
        for a in range(4):
            box(tx + math.cos(a * 1.571 + .785) * .45, ty + math.sin(a * 1.571 + .785) * .45, zroof(ty) - .2, .07, .07, .85, steel)
        box(tx, ty, zt - .08, 1.15, 1.15, .1, steel)
        cyl(tx, ty, zt, .55, 1.2, tankm, seg=16)
        sph(tx, ty, zt + 1.2, .55, tankm, seg=12, sz=.4, half=True)
        cyl(tx, ty, zt + .6, .57, .06, steel, seg=16)
        # 太阳能热水器：斜集热板（朝前）+ 白色横水箱（红端盖）+ 支架
        sx_ = xc + w * .15; yb = (sy0 + sy1) / 2 - .2; z0 = zroof(yb - .8)
        bar((sx_, yb - .8, z0 + .1), (sx_, yb + .5, z0 + 1.0), 1.7, .08, solar)
        for i in range(6): bar((sx_ - .7 + i * .28, yb - .78, z0 + .17), (sx_ - .7 + i * .28, yb + .48, z0 + 1.07), .05, .05, steel)
        cyl(sx_ - .95, yb + .65, z0 + 1.15, .28, 1.9, white, seg=12, axis='X')
        for e in (-.97, .89): cyl(sx_ + e, yb + .65, z0 + 1.15, .31, .08, red, seg=12, axis='X')
        for e in (-.75, .75):
            bar((sx_ + e, yb - .8, z0), (sx_ + e, yb + .65, z0 + .9), .06, .06, red)
            box(sx_ + e, yb + .65, z0 - .1, .06, .06, 1.0, red)
        # 盆栽（露台前半）
        for i, (px, py, s) in enumerate(((-.28, -hy + 1.0, 1.5), (.22, -hy + 1.3, 1.2), (.3, -2.1, 1.35))):
            ppx = xc + px * w
            cyl(ppx, py, Hb + .5, .26 * s, .38 * s, pot, seg=8, r2=.2 * s)
            sph(ppx, py, Hb + .5 + .65 * s, .36 * s, leaf, seg=8)
            sph(ppx + .22 * s, py - .1, Hb + .5 + .5 * s, .26 * s, leaf, seg=8)
            sph(ppx - .2 * s, py + .05, Hb + .5 + .52 * s, .24 * s, leaf, seg=8)

    return lib.finish(key, bevel=.05, views=views)


if __name__ == '__main__':
    build(BLDS, 'res_r06')
    build([(5.5, 6, 'green', 'shop'), (4.5, 4, 'white', 'shutter'), (5.0, 7, 'pink', 'stripe')], 'res_r06_b', views=('front',))
    build([(4.8, 4, 'pink', 'stripe'), (5.2, 5, 'green', 'shutter'), (4.6, 7, 'white', 'shop')], 'res_r06_c', views=('front',))
    # 城里接入加的矮款（城里的低层楼大多 3 层上下、进深 8–9 米）：进深 9 米、2–4 层
    import sys as _s; _m = _s.modules[__name__]
    _m.DEPTH = 9.0
    build([(4.6, 3, 'white', 'shutter'), (4.8, 3, 'pink', 'stripe'), (4.6, 4, 'green', 'shop')], 'res_r06_d', views=('front',))
    build([(5.2, 3, 'green', 'stripe'), (5.0, 4, 'white', 'shop')], 'res_r06_e', views=('front',))
    build([(4.8, 2, 'pink', 'shutter'), (5.0, 3, 'white', 'shop'), (4.6, 3, 'green', 'stripe')], 'res_r06_f', views=('front',))

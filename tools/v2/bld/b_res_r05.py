# res_r05 新高层住宅（2010 年后，一梯四户细高塔楼）
# 依据：参考图/生成参考_居民楼/R05_新高层_正面/背面.png + 居民楼生图提示词.md（类型楼）；尺寸按 README_居民楼.md：26 × 18，30 层 · 3.0，底层大堂 6
# 体量：前后两面是退进 1.5 米的阳台区（4 个开间，5 根通高白竖线条分开），两头是浅灰白实墙端块（侧面开小窗）
# 每户每层：白色阳台板 + 浅蓝玻璃栏板，开间一侧是竖向浅灰百叶空调机位；后面是浅蓝玻璃
# 底座：深灰石材两层高大堂，玻璃窗格 + 正门白雨篷；屋顶：白色镂空框架构架，里面机房（百叶）+ 两个不锈钢水罐
# 和参考图刻意不同：参考图前后窗位、百叶位置不完全对应，这里前后统一；参考图屋顶框架有两层梁，这里简化成一层顶梁 + 中间格栅
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, cyl, sph, prism, ring, mat, glass

# ------------------------------------------------------------------ 可调参数
W, D = 26.0, 18.0          # 占地宽（X）× 深（Y）
NF = 30                    # 总层数（含大堂）
LOBBY = 6.0                # 底层大堂高（两层通高）
FH = 3.0                   # 标准层高
END = 2.6                  # 两头实墙端块宽
BD = 1.5                   # 阳台进深（阳台区退进）
BAY = 5.2                  # 目标开间宽（按宽度自动取整）
RF = 6.0                   # 屋顶构架高


def rect(x0, y0, x1, y1): return [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]


def build(W, D, NF, key, views=('front', 'back')):
    lib.reset()
    hx, hy = W / 2, D / 2
    TOP = LOBBY + (NF - 1) * FH
    zw = hx - END                                       # 阳台区半宽
    nb = max(2, round(2 * zw / BAY)); bw = 2 * zw / nb

    wall = mat('r05_wall', '#eeece8', .7)                                   # 浅灰白外墙
    fin = bevel(mat('r05_fin', '#fbfbf9', .5), 0)                           # 通高白竖线条
    slab = bevel(mat('r05_slab', '#f6f6f3', .55), 0)                        # 阳台板、线脚
    core = glass('r05_glass', '#5ea6d4', rough=.12, metal=.2)               # 阳台后面的浅蓝玻璃
    rail = bevel(glass('r05_rail', '#9fd6ef', rough=.08, metal=.05), 0)      # 浅蓝玻璃栏板
    lv = bevel(mat('r05_louver', '#c7ccd0', .6, .1), 0)                     # 浅灰百叶
    lvb = bevel(mat('r05_louver_back', '#9aa2a8', .7), 0)
    win = bevel(glass('r05_win', '#7fb3d0', rough=.12, metal=.2), 0)
    stone = mat('r05_stone', '#5f666d', .75)                                # 深灰石材底座
    stone2 = bevel(mat('r05_stone_frame', '#4c5258', .7), 0)
    lgl = bevel(glass('r05_lobby_glass', '#8fc3de', rough=.08, metal=.15), 0)
    lit = mat('r05_lit', '#f4dcae', .7, lit=True)
    roofm = mat('r05_roof', '#c9cdc9', .85)
    mech = mat('r05_mech', '#d9dcdc', .7)
    steel = mat('r05_steel', '#c4ccd2', .3, .6)

    # ---- 塔身：中间玻璃芯 + 两头实墙端块
    prism(rect(-zw, -hy + BD, zw, hy - BD), LOBBY, TOP, core)
    for sx in (-1, 1):
        prism(rect(min(sx * zw, sx * hx), -hy, max(sx * zw, sx * hx), hy), LOBBY, TOP, wall)
    xs = [-zw + i * bw for i in range(nb + 1)]
    for sy in (-1, 1):
        yf = sy * hy                                                        # 阳台外沿
        # 每个开间一条通高百叶机位背板（靠开间右手边）+ 两根玻璃竖框
        for i in range(nb):
            xa, xb = xs[i], xs[i + 1]; xl = (xb - .7) if sy < 0 else (xa + .7)
            box(xl, sy * (hy - BD / 2 - .1), LOBBY, .9, BD - .3, TOP - LOBBY, lvb)
            for f in (.33, .62):
                xm = xa + (xb - xa) * (f if sy < 0 else 1 - f)
                box(xm, sy * (hy - BD + .04), LOBBY, .1, .14, TOP - LOBBY, slab)
        for k in range(NF - 1):
            z = LOBBY + k * FH
            for i in range(nb):
                xa, xb = xs[i], xs[i + 1]; xc = (xa + xb) / 2; w = xb - xa
                box(xc, sy * (hy - BD / 2), z + FH - .2, w, BD + .15, .2, slab)        # 阳台板（上一层的地面）
                box(xc, yf - sy * .1, z + .05, w - .4, .06, 1.05, rail)               # 玻璃栏板
                box(xc, yf - sy * .1, z + 1.08, w - .4, .1, .06, slab)               # 扶手
                xl = (xb - .7) if sy < 0 else (xa + .7)
                for j in range(3):                                                    # 百叶
                    box(xl, sy * (hy - .35), z + .35 + j * .75, .95, .1, .2, lv)
        for x in xs:                                                                  # 通高白竖线条
            box(x, sy * (hy - BD / 2 + .15), LOBBY, .55, BD + 1.0, TOP + 1.3 - LOBBY, fin)
    # 两头端块：每层一道线脚 + 侧面小窗 + 正面窄窗
    for k in range(NF - 1):
        z = LOBBY + k * FH
        for sx in (-1, 1):
            xc = sx * (zw + hx) / 2
            box(xc + sx * .05, 0, z - .1, END + .2, D + .2, .2, slab)
            for y in (-hy * .55, hy * .55):
                box(sx * (hx + .03), y, z + .9, .1, 1.3, 1.5, win)
                box(sx * (hx + .07), y, z + .78, .16, 1.5, .12, slab)
            for sy in (-1, 1):
                box(xc, sy * (hy + .03), z + .9, .8, .1, 1.5, win)

    # ---- 底座：深灰石材大堂（两层高）
    ox, oy = hx + .3, hy + .3
    prism(rect(-ox, -oy, ox, oy), 0, LOBBY + .4, stone)
    ring(rect(-ox - .15, -oy - .15, ox + .15, oy + .15), rect(-hx, -hy, hx, hy), LOBBY - .2, LOBBY + .6, stone2)
    def panes(p0, p1, sxy, ent):
        """一面石墙上开两排玻璃窗；ent = 正门那一段 (x0, x1)，那段留给门"""
        L = abs(p1 - p0); n = max(1, round(L / 3.4)); st = L / n
        for i in range(n):
            u = -L / 2 + st * (i + .5)
            if ent and ent[0] - 1 < u < ent[1] + 1: continue
            for z0, h in ((.6, 2.3), (3.3, 2.3)):
                yield u, z0, st - 1.1, h
    for sy in (-1, 1):                                                       # 前后
        ent = (-4.5, 4.5) if sy < 0 else (-2.5, 2.5)
        for u, z0, w, h in panes(-ox, ox, sy, ent):
            box(u, sy * (oy + .04), z0, w, .12, h, lgl)
            box(u, sy * (oy + .08), z0 - .12, w + .2, .14, .12, stone2)
            box(u, sy * (oy + .08), z0, .1, .12, h, stone2)
        e0, e1 = ent
        box((e0 + e1) / 2, sy * (oy - .35), 0, e1 - e0, .4, LOBBY - .5, lit)          # 门厅暖光
        for i in range(int(e1 - e0) + 1):
            box(e0 + i * (e1 - e0) / int(e1 - e0), sy * (oy - .1), 0, .14, .2, LOBBY - .5, stone2)
        box((e0 + e1) / 2, sy * (oy - .1), 2.7, e1 - e0, .2, .14, stone2)
        box((e0 + e1) / 2, sy * (oy + 1.3), 3.1, e1 - e0 + 1.6, 3.0, .4, slab)         # 白雨篷
        box((e0 + e1) / 2, sy * (oy + .05), 3.5, e1 - e0 + 1.6, .3, .5, slab)
    for sx in (-1, 1):                                                       # 两侧
        for u, z0, w, h in panes(-oy, oy, sx, None):
            box(sx * (ox + .04), u, z0, .12, w, h, lgl)
            box(sx * (ox + .08), u, z0 - .12, .14, w + .2, .12, stone2)
            box(sx * (ox + .08), u, z0, .12, .1, h, stone2)

    # ---- 屋顶：女儿墙 + 白色镂空框架构架 + 机房 + 水罐
    ring(rect(-hx - .15, -hy - .15, hx + .15, hy + .15), rect(-hx + .4, -hy + .4, hx - .4, hy - .4), TOP, TOP + 1.3, slab)
    prism(rect(-hx + .4, -hy + .4, hx - .4, hy - .4), TOP - .3, TOP + .3, roofm)
    Z0, Z1 = TOP + 1.3, TOP + 1.3 + RF
    fx, fy = hx - .5, hy - .5
    px = xs[:]                                                               # 立柱：接着竖线条往上
    if abs(px[0] + fx) > 1.2: px = [-fx] + px + [fx]
    for x in px:
        for sy in (-1, 1): box(x, sy * fy, TOP + .3, .7, .7, RF + 1.0, fin)
    for sy in (-1, 1): box(0, sy * fy, Z1 - .7, 2 * fx + .7, .7, .7, fin)          # 顶梁（前后）
    for x in px: box(x, 0, Z1 - .7, .7, 2 * fy + .7, .7, fin)                       # 顶梁（横向）
    for sy in (-1, 1): box(0, sy * fy, Z0 + 1.6, 2 * fx, .45, .45, fin)             # 中间一道腰梁
    for i in range(1, 6): box(0, -fy + i * 2 * fy / 6, Z1 - .45, 2 * fx * .62, .3, .3, fin)   # 中间格栅
    # 机房（百叶）+ 水罐 + 小空调机组
    mx = -hx * .25
    box(mx, 0, TOP + .3, hx * .9, D * .5, 3.4, mech)
    box(mx, -D * .25 - .05, TOP + .7, hx * .8, .12, 2.6, lvb)
    for j in range(7): box(mx, -D * .25 - .14, TOP + .9 + j * .34, hx * .8, .1, .1, lv)
    for i, x in enumerate((hx * .45, hx * .7)):
        cyl(x, -hy * .25, TOP + .3, 1.1, 3.0, steel, seg=16)
        sph(x, -hy * .25, TOP + 3.3, 1.1, steel, seg=16, sz=.4, half=True)
        box(x, -hy * .25, TOP + 1.5, 2.3, .2, .12, steel)
    for x in (-hx * .8, hx * .55): box(x, hy * .45, TOP + .3, 1.6, 1.2, 1.4, mech)

    return lib.finish(key, bevel=.08, views=views)


if __name__ == '__main__':
    build(W, D, NF, 'res_r05')
    build(W, D, 24, 'res_r05_b', views=('front',))        # 24 层款
    build(21.0, 16.0, 33, 'res_r05_c', views=('front',))  # 窄一点的 33 层款（三开间）

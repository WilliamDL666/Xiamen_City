# 街边商住楼（res_r03）：九十年代街边商住楼，22×14 米，正面两个角切圆弧 R=3；
# 一层 4.5 米店面（玻璃门面 + 卷帘门交替，米色壁柱分间）、二层 3.9 米通长玻璃橱窗，上面 6 层住宅 · 3.0。
# 临街两面（正面 -Y、右侧 +X，连同两个圆角）：浅粉色马赛克墙，米色竖向壁柱分成几个开间，每开间一扇小窗、
#   一个凸出的小阳台（落地窗 + 铁艺栏杆）、一扇小窗 + 空调外机；窗上下有白色窗套；圆角每层一圈弧形带形窗。
# 另外两面（左侧 -X、背面 +Y）：浅蓝色马赛克，小窗 + 空调外机（靠邻楼 / 后巷的面）。
# 屋顶：一圈宝瓶栏杆女儿墙（方墩 + 栏杆柱 + 扶手），粉色楼梯间小屋（门、窗、百叶），旁边一间米色矮附房，
#   不锈钢水塔（水泥墩座 + 水管接进楼梯间），一台太阳能热水器。
# 依据：
#   1. 实景照片：无（类型楼）
#   2. 居民楼生图提示词.md R03 段（底下两层店面：一层大玻璃门面 + 卷帘门、二层通长玻璃橱窗；上面住宅浅粉 / 浅蓝马赛克、
#      白色窗套、凸出小阳台铁艺栏杆；转角切角或小圆弧；女儿墙、楼梯间小屋、水箱）
#   3. 生成参考图 参考图/生成参考_居民楼/R03_街边商住_正面/背面.png；尺寸按 README_居民楼.md（22×14、R≈3、4.5+3.9+6×3.0）
# 刻意不同：参考图正面图只在左前角有圆弧、背面图只在右前角有圆弧（两张图不一致）；这里两个前角都切圆弧，
#   正面和右侧两面临街做店面，左侧和背面做蓝色邻墙，两张参考图的样子都能对上。
#   马赛克分格不做（不用贴图）；参考图上面是 5 层住宅，这里按 README 做 6 层；屋顶加了一台太阳能热水器。
# 跑法：blender -b -P tools/v2/bld/b_res_r03.py [-- norender] [only=res_r03_b]
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, prism, ring, offset, mat, glass, bm_of
from mathutils import Vector

# ================================================================ 可调参数（默认款）
DEF = dict(
    NBF=3,      # 正面（-Y）直段的住宅开间数
    NBS=2,      # 右侧（+X）直段的住宅开间数
    BW=5.33,    # 正面住宅开间宽（正面总宽 = NBF×BW + 2R）
    BWS=5.5,    # 右侧住宅开间宽（进深 = NBS×BWS + R）
    R=3.0,      # 前角圆弧半径
    NF=6,       # 住宅层数（店面两层另算）
    H1=4.5,     # 一层店面层高
    H2=3.9,     # 二层橱窗层高
    FH=3.0,     # 住宅层高
    round_l=True,   # 左前角是否切圆弧（False = 直角）
    seed=3,
)
# 变体：_b 窄一点、住宅少一层、只有右前角切圆弧；_c 宽一点、住宅 5 层
VARIANTS = [('res_r03', {}),
            ('res_r03_b', dict(NBF=2, NBS=2, BW=5.0, BWS=4.5, NF=5, round_l=False, seed=4)),
            ('res_r03_c', dict(NBF=4, NBS=2, BW=5.0, NF=5, seed=6))]


# ================================================================ 立面小工具（本脚本自用）
def rod(p, q, w, m, sides=4):
    """两点间一根细杆，只有侧面（sides=4 方杆 8 三角面；sides=3 三棱杆 6 三角面），两头不封"""
    p, q = Vector(p), Vector(q); d = q - p; L = d.length
    if L < 1e-6: return
    z = d / L; u = Vector((0, 0, 1)) if abs(z.z) < .99 else Vector((1, 0, 0))
    x = u.cross(z).normalized(); y = z.cross(x)
    bm = bm_of(m); vs = []
    ang = [math.pi / 4 + k * math.tau / sides for k in range(sides)]
    r = w / 2 * (1.414 if sides == 4 else 1.3)
    for c in (p, q):
        for a in ang:
            vs.append(bm.verts.new(c + x * (math.cos(a) * r) + y * (math.sin(a) * r)))
    for i in range(sides):
        j = (i + 1) % sides; bm.faces.new((vs[i], vs[j], vs[sides + j], vs[sides + i]))


class Face:
    """一面墙的局部坐标：u 沿墙（p0→p1），d 朝外（逆时针轮廓的右手外法线），z 向上"""
    def __init__(s, p0, p1):
        s.p0 = Vector((p0[0], p0[1], 0.)); q = Vector((p1[0], p1[1], 0.))
        s.L = (q - s.p0).length; s.t = (q - s.p0) / s.L
        s.n = Vector((s.t.y, -s.t.x, 0.)); s.rz = math.atan2(s.t.y, s.t.x)

    def P(s, u, d, z):
        return s.p0 + s.t * u + s.n * d + Vector((0, 0, z))

    def box(s, u, z, w, h, d0, d1, m):
        c = s.P(u, (d0 + d1) / 2, z); box(c.x, c.y, c.z, w, d1 - d0, h, m, s.rz)

    def rod(s, u0, z0, d0, u1, z1, d1, w, m, sides=4):
        rod(s.P(u0, d0, z0), s.P(u1, d1, z1), w, m, sides)

    def quad(s, u, z, w, h, d, m):
        bm = bm_of(m)
        bm.faces.new([bm.verts.new(s.P(u + a * w / 2, d, z + b)) for a, b in ((-1, 0), (1, 0), (1, h), (-1, h))])

    def frame(s, u, z, w, h, bw, d0, d1, m, sides=True):
        """贴墙的方框（窗套 / 门套）：外框 w×h、框宽 bw，从 d0 凸到 d1；正面 + 外侧面 16 三角面（sides=False 只要正面 8 个）"""
        bm = bm_of(m)
        O = [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)]
        I = [(-w / 2 + bw, bw), (w / 2 - bw, bw), (w / 2 - bw, h - bw), (-w / 2 + bw, h - bw)]
        Of = [bm.verts.new(s.P(u + a, d1, z + b)) for a, b in O]; If = [bm.verts.new(s.P(u + a, d1, z + b)) for a, b in I]
        Ob = [bm.verts.new(s.P(u + a, d0, z + b)) for a, b in O]
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new((Of[i], Of[j], If[j], If[i]))
            if sides: bm.faces.new((Ob[i], Ob[j], Of[j], Of[i]))


def arc_pts(c, r, a0, a1, n):
    return [Vector((c[0] + math.cos(a0 + (a1 - a0) * k / n) * r, c[1] + math.sin(a0 + (a1 - a0) * k / n) * r, 0)) for k in range(n + 1)]


def arc_band(c, r, a0, a1, z0, z1, out, m, n=6):
    """沿圆弧的一道横带（凸出 out）：外表面 + 顶 + 底，各 n 段"""
    bm = bm_of(m)
    po = arc_pts(c, r + out, a0, a1, n); pi = arc_pts(c, r - .05, a0, a1, n)
    oL = [bm.verts.new(p + Vector((0, 0, z0))) for p in po]; oH = [bm.verts.new(p + Vector((0, 0, z1))) for p in po]
    iL = [bm.verts.new(p + Vector((0, 0, z0))) for p in pi]; iH = [bm.verts.new(p + Vector((0, 0, z1))) for p in pi]
    for k in range(n):
        bm.faces.new((oL[k], oL[k + 1], oH[k + 1], oH[k]))
        bm.faces.new((oH[k], oH[k + 1], iH[k + 1], iH[k]))
        bm.faces.new((oL[k + 1], oL[k], iL[k], iL[k + 1]))


def arc_quad(c, r, a0, a1, z0, z1, m, n=6):
    """沿圆弧的一条曲面（玻璃带）"""
    bm = bm_of(m); po = arc_pts(c, r, a0, a1, n)
    L = [bm.verts.new(p + Vector((0, 0, z0))) for p in po]; H = [bm.verts.new(p + Vector((0, 0, z1))) for p in po]
    for k in range(n): bm.faces.new((L[k], L[k + 1], H[k + 1], H[k]))


# ================================================================ 建一栋
def make(key, NBF, NBS, BW, BWS, R, NF, H1, H2, FH, round_l, seed):
    lib.reset()
    rnd = random.Random(seed)
    RL = R if round_l else 0.0
    W = NBF * BW + R + RL; D = NBS * BWS + R
    HX, HY = W / 2, D / 2
    Z2 = H1 + H2                                          # 住宅起点（二层顶）
    ZF = [Z2 + i * FH for i in range(NF)]
    HR = Z2 + NF * FH                                     # 屋面
    cR = (HX - R, -HY + R)                                # 右前角圆心
    cL = (-HX + RL, -HY + RL)                             # 左前角圆心
    SEG = 6
    # 平面轮廓（逆时针）：前面两个角切圆弧
    outline = [tuple(p[:2]) for p in arc_pts(cR, R, -math.pi / 2, 0, SEG)] + [(HX, HY), (-HX, HY)]
    outline += [tuple(p[:2]) for p in arc_pts(cL, RL, math.pi, 1.5 * math.pi, SEG)] if RL > 0 else [(-HX, -HY)]

    # ---- 材质
    pinkM = mat('r03_pink', '#eeaaa6', .7)               # 浅粉马赛克（临街两面）
    blueM = mat('r03_blue', '#a9c6e2', .7)               # 浅蓝马赛克（邻墙两面）
    creamM = bevel(mat('r03_cream', '#f2e3cf', .6), 0)   # 米色线脚、压顶、女儿墙方墩（圈带段数多，不倒角）
    crBM = mat('r03_cream_b', '#f2e3cf', .6)             # 同色竖向壁柱、屋顶小屋压顶（带倒角）
    crM = bevel(mat('r03_cream_s', '#f2e3cf', .6), 0)    # 同色细件（窗套、栏杆柱、阳台板），不倒角
    whM = bevel(mat('r03_white', '#f7f3ec', .55), 0)     # 白色窗框
    winM = glass('r03_glass', '#8bb8c4', rough=.1, metal=.25)
    shopM = glass('r03_shop', '#9cc6d2', rough=.08, metal=.2)
    alM = bevel(mat('r03_alu', '#c9ced2', .4, .5), 0)    # 店面铝框
    shutM = bevel(mat('r03_shutter', '#a3a7ab', .5, .3), 0)
    shut2M = bevel(mat('r03_shutter_d', '#878c91', .5, .3), 0)
    ironM = bevel(mat('r03_iron', '#6d5552', .45, .4), 0)  # 铁艺栏杆（深褐）
    acM = bevel(mat('r03_ac', '#f2f2ee', .5), 0)
    acdM = bevel(mat('r03_ac_dark', '#737981', .6), 0)
    roofM = mat('r03_roof', '#a3a7ab', .88)
    doorM = bevel(mat('r03_door', '#8f969c', .6, .2), 0)
    steelM = mat('r03_steel', '#c8ced3', .25, .7)
    steel2M = bevel(mat('r03_steel_d', '#9ea6ad', .3, .6), 0)
    pipeM = bevel(mat('r03_pipe', '#ece7dc', .5), 0)
    solM = bevel(mat('r03_solar', '#3b6db3', .25, .35), 0)
    sol2M = bevel(mat('r03_solar_tube', '#6f9bd6', .3, .3), 0)
    solTM = mat('r03_solar_tank', '#f2efe9', .4)
    redM = bevel(mat('r03_solar_cap', '#c8664f', .6), 0)

    FF = Face((-HX + RL, -HY), (HX - R, -HY))            # 正面直段
    FR = Face((HX, -HY + R), (HX, HY))                   # 右侧直段（临街）
    FB = Face((HX, HY), (-HX, HY))                       # 背面（蓝）
    FL = Face((-HX, HY), (-HX, -HY + RL))                # 左侧（蓝）
    arcs = [(cR, -math.pi / 2, 0)] + ([(cL, math.pi, 1.5 * math.pi)] if RL > 0 else [])

    # ---- 小构件
    def win(Fc, u, z, w, h, d=0.0, mull=True, hood=True, sill=True, m=None):
        """小窗：玻璃 + 白框 + 中梃 + 上下米色窗套（窗台、窗楣）"""
        Fc.quad(u, z, w, h, d + .03, m or winM)
        Fc.frame(u, z - .07, w + .14, h + .14, .08, d, d + .07, whM, sides=False)
        if mull: Fc.rod(u, z, d + .05, u, z + h, d + .05, .05, whM)
        if sill: Fc.box(u, z - .22, w + .4, .15, d, d + .14, crM)
        if hood: Fc.box(u, z + h + .07, w + .4, .15, d, d + .14, crM)

    def ac(Fc, u, z, d=0.0):
        Fc.box(u, z, .8, .52, d, d + .3, acM)
        Fc.box(u - .12, z + .08, .42, .37, d + .3, d + .32, acdM)

    def balcony(Fc, u, zf):
        """凸出小阳台：落地窗 + 阳台板 + 铁艺栏杆（扶手、下横杆、竖杆、中间一道交叉花饰）"""
        Fc.quad(u, zf + .05, 1.4, 2.1, .03, winM)
        Fc.frame(u, zf - .02, 1.56, 2.24, .08, 0, .07, whM, sides=False)
        Fc.rod(u, zf + .05, .05, u, zf + 2.15, .05, .05, whM)
        Fc.rod(u - .7, zf + 1.6, .05, u + .7, zf + 1.6, .05, .05, whM)
        Fc.box(u, zf + 2.2, 1.9, .16, 0, .16, crM)                                 # 窗楣
        Fc.box(u, zf - .16, 2.2, .18, 0, .85, crM)                                 # 阳台板
        Fc.box(u, zf - .26, 2.0, .1, 0, .72, crM)
        dd = .78; uw = 1.0
        for zz in (zf + .1, zf + 1.0):
            Fc.rod(u - uw, zz, dd, u + uw, zz, dd, .06, ironM, 3)
        for sx in (-1, 1): Fc.rod(u + sx * uw, zf + 1.0, 0, u + sx * uw, zf + 1.0, dd, .05, ironM, 3)
        for k in range(5):
            uu = u - uw + 2 * uw * k / 4
            Fc.rod(uu, zf + .02, dd, uu, zf + 1.0, dd, .045, ironM, 3)
        pts = [(u - uw + 2 * uw * k / 8, zf + (.32 if k % 2 == 0 else .78)) for k in range(9)]   # 花饰：一道波浪折线
        for (a, za), (b, zb) in zip(pts, pts[1:]):
            Fc.rod(a, za, dd, b, zb, dd, .04, ironM, 3)

    def shopdoor(Fc, u, w):
        """玻璃门面：大玻璃 + 铝框 + 中间一对玻璃门（竖梃 + 横档 + 把手）"""
        Fc.quad(u, .15, w, H1 - .75, .06, shopM)
        Fc.frame(u, .1, w + .1, H1 - .6, .1, .02, .14, alM)
        for du in (-w / 4, 0, w / 4):
            Fc.rod(u + du, .15, .1, u + du, H1 - .6, .1, .07, alM)
        Fc.rod(u - w / 2, 2.65, .1, u + w / 2, 2.65, .1, .07, alM)
        for du in (-.12, .12): Fc.rod(u + du, 1.0, .16, u + du, 1.7, .16, .04, steel2M)
        Fc.box(u, 0, w + .3, .15, 0, .3, crM)

    def shutter(Fc, u, w):
        Fc.box(u, 0, w, H1 - .95, .02, .1, shutM)
        for k in range(1, 9):
            zz = (H1 - .95) * k / 9
            Fc.rod(u - w / 2, zz, .11, u + w / 2, zz, .11, .05, shut2M, 3)
        Fc.box(u, H1 - .95, w + .1, .4, 0, .36, shut2M)

    # ================================================================ 楼身
    prism(outline, 0, HR, pinkM)
    FB.box(FB.L / 2, 0, FB.L + .04, HR, 0, .04, blueM)                               # 背面、左侧蓝色马赛克皮
    FL.box(FL.L / 2, 0, FL.L, HR, 0, .04, blueM)
    ring(offset(outline, .08), offset(outline, -.1), 0, .35, bevel(mat('r03_base', '#9b9ea1', .9), 0))  # 勒脚
    ring(offset(outline, .3), offset(outline, -.05), H1 - .25, H1 + .2, creamM)      # 一、二层之间雨檐线脚
    ring(offset(outline, .38), offset(outline, -.05), Z2 - .2, Z2 + .35, creamM)     # 店面顶大线脚
    ring(offset(outline, .32), offset(outline, -.05), HR - .3, HR + .1, creamM)      # 檐口
    prism(offset(outline, -.25), HR, HR + .1, roofM)

    # ================================================================ 店面（临街两面 + 圆角）
    for Fc, nb in ((FF, max(2, round(FF.L / 4.0))), (FR, max(2, round(FR.L / 3.8)))):
        bw = Fc.L / nb
        for k in range(nb):
            u = bw * (k + .5); w = bw - .6
            (shopdoor if (k + (Fc is FR)) % 2 == 0 else shutter)(Fc, u, w)
            Fc.quad(u, H1 + .3, bw - .5, H2 - .55, .03, shopM)                       # 二层橱窗
            for j in range(1, 4):
                Fc.rod(u - (bw - .5) / 2 + (bw - .5) * j / 4, H1 + .2, .08, u - (bw - .5) / 2 + (bw - .5) * j / 4, Z2 - .2, .08, .08, alM)
            Fc.rod(u - (bw - .5) / 2, H1 + 1.0, .08, u + (bw - .5) / 2, H1 + 1.0, .08, .07, alM)
        for k in range(nb + 1):                                                     # 米色壁柱
            Fc.box(bw * k, 0, .5, Z2, 0, .22, crBM)
    for c, a0, a1 in arcs:                                                          # 圆角：弧形玻璃门面 + 弧形橱窗
        arc_quad(c, R + .05, a0, a1, .15, H1 - .3, shopM, 4)
        arc_quad(c, R + .05, a0, a1, H1 + .25, Z2 - .25, shopM, 4)
        for p in arc_pts(c, R + .1, a0, a1, 4)[1:-1]:
            rod((p.x, p.y, .15), (p.x, p.y, Z2 - .2), .08, alM)
        arc_band(c, R, a0, a1, H1 + 1.0, H1 + 1.07, .1, alM, 4)
        arc_band(c, R, a0, a1, 2.6, 2.67, .1, alM, 4)
        arc_band(c, R, a0, a1, 0, .15, .3, crM, 4)

    # ================================================================ 住宅层：临街两面每开间 小窗 + 阳台 + 小窗/空调；圆角每层一圈弧形带窗
    for Fc, nb in ((FF, NBF), (FR, NBS)):
        bw = Fc.L / nb
        for k in range(1, nb):                                                      # 开间之间的米色竖向壁柱
            Fc.box(bw * k, Z2 + .35, .4, HR - Z2 - .65, 0, .12, crBM)
        for i, zf in enumerate(ZF):
            for k in range(nb):
                u0 = bw * k
                win(Fc, u0 + bw * .16, zf + .95, .85, 1.25)
                balcony(Fc, u0 + bw * .5, zf + .02)
                win(Fc, u0 + bw * .84, zf + 1.25, .75, .95, mull=False)
                if rnd.random() < .8: ac(Fc, u0 + bw * .84, zf + .2)
    for c, a0, a1 in arcs:
        for zf in ZF:
            arc_quad(c, R + .03, a0, a1, zf + .95, zf + 2.25, winM, 4)
            for p in arc_pts(c, R + .06, a0, a1, 4):
                rod((p.x, p.y, zf + .95), (p.x, p.y, zf + 2.25), .07, whM)
            arc_band(c, R, a0, a1, zf + .72, zf + .9, .14, crM, 4)                  # 窗台
            arc_band(c, R, a0, a1, zf + 2.28, zf + 2.46, .14, crM, 4)               # 窗楣

    # ================================================================ 蓝色邻墙两面：小窗 + 空调（店面层也有小窗）
    for Fc in (FB, FL):
        nc = max(2, round(Fc.L / 5.0))
        for c in range(nc):
            u = Fc.L * (c + .5) / nc
            win(Fc, u, 1.4, .9, 1.1, d=.04, hood=False)
            win(Fc, u, H1 + 1.3, .9, 1.2, d=.04)
            for zf in ZF:
                if c % 2 == 0:
                    win(Fc, u - .6, zf + 1.0, .9, 1.25, d=.04, mull=False, hood=False)
                    ac(Fc, u + .65, zf + .9, d=.04)
                else:
                    win(Fc, u, zf + 1.0, 1.1, 1.25, d=.04, mull=False, hood=False)
    FB.box(FB.L * .5 / max(2, round(FB.L / 5.0)) + 1.4, .15, 1.0, 2.2, .04, .1, doorM)   # 背面后门

    # ================================================================ 屋顶：宝瓶栏杆女儿墙
    ZR = HR + .1
    par = offset(outline, -.12)
    ring(offset(outline, .1), offset(outline, -.3), HR + .1, HR + .45, creamM)      # 女儿墙下座
    ring(offset(outline, .14), offset(outline, -.34), HR + 1.05, HR + 1.2, creamM)  # 扶手
    for p, t, nrm, s in lib.resample(par, .38):
        rod((p.x, p.y, HR + .45), (p.x, p.y, HR + 1.05), .11, crM, 3)
    for p, t, nrm, s in lib.resample(par, 3.6):
        box(p.x, p.y, HR + .1, .5, .5, 1.25, creamM)
        box(p.x, p.y, HR + 1.35, .62, .62, .12, creamM)
    # 楼梯间小屋（粉）+ 米色矮附房：靠后、偏左
    sx_, sy_ = -HX + W * .42, HY - 2.2
    sw, sd, sh = 3.6, 3.0, 2.9
    box(sx_, sy_, ZR, sw, sd, sh, pinkM)
    box(sx_, sy_, ZR + sh, sw + .5, sd + .5, .2, crBM)
    box(sx_, sy_, ZR + sh + .2, sw + .2, sd + .2, .14, creamM)
    SF = Face((sx_ - sw / 2, sy_ - sd / 2), (sx_ + sw / 2, sy_ - sd / 2))
    SF.box(sw * .32, 0, .9, 2.05, 0, .06, doorM)
    SF.frame(sw * .32, 0, 1.1, 2.15, .1, 0, .1, crM, sides=False)
    win(SF, sw * .74, 1.2, .75, .7, mull=False)
    SL_ = Face((sx_ - sw / 2, sy_ + sd / 2), (sx_ - sw / 2, sy_ - sd / 2))
    SL_.box(sd / 2, 1.9, .5, .45, 0, .04, shut2M)                                     # 百叶
    for k in range(3): SL_.rod(sd / 2 - .25, 1.97 + k * .13, .06, sd / 2 + .25, 1.97 + k * .13, .06, .04, crM, 3)
    box(sx_ - sw / 2 - .9, sy_ + .3, ZR, 1.8, 2.0, 1.3, creamM)
    # 不锈钢水塔：两道水泥墩 + 钢托 + 筒身 + 箍 + 顶盖；水管接进楼梯间
    tx, ty = sx_ + sw / 2 + 2.0, HY - 1.8
    for sy in (-1, 1): box(tx, ty + sy * .55, ZR, 2.0, .35, .7, creamM)
    box(tx, ty, ZR + .7, 1.9, 1.6, .1, steel2M)
    cyl(tx, ty, ZR + .8, .85, 1.6, steelM, seg=18)
    for k in range(3): cyl(tx, ty, ZR + 1.0 + k * .48, .88, .06, steel2M, seg=18)
    sph(tx, ty, ZR + 2.4, .85, steelM, seg=18, sz=.3, half=True)
    rod((tx - .8, ty - .3, ZR + 1.2), (tx - 1.25, ty - .3, ZR + 1.2), .14, pipeM)
    rod((tx - 1.25, ty - .3, ZR + 1.2), (tx - 1.25, ty - .3, ZR + .3), .14, pipeM)
    rod((tx - 1.25, ty - .3, ZR + .3), (sx_ + sw / 2, ty - .3, ZR + .3), .14, pipeM)
    # 太阳能热水器一台：右前方
    hx_, hy_ = HX - 3.2, -HY + 3.6
    p = Vector((hx_, hy_ - .75, ZR + .25)); q = Vector((hx_, hy_ + .45, ZR + 1.25))
    bar(p, q, 1.6, .06, solM)
    dv = (q - p).normalized(); nv = Vector((0, -dv.z, dv.y))
    for j in range(7):
        o = Vector((-.66 + j * .22, 0, 0)) + nv * .05
        rod(p + o + dv * .05, q + o - dv * .05, .07, sol2M)
    cyl(hx_ - .9, hy_ + .75, ZR + 1.42, .3, 1.8, solTM, seg=14, axis='X')
    for ex in (-.98, .9): cyl(hx_ + ex, hy_ + .75, ZR + 1.42, .33, .08, redM, seg=14, axis='X')
    for ex in (-.75, .75):
        rod((hx_ + ex, p.y, ZR), (hx_ + ex, p.y, p.z), .07, steel2M)
        rod((hx_ + ex, hy_ + .75, ZR), (hx_ + ex, hy_ + .75, ZR + 1.15), .07, steel2M)
        rod((hx_ + ex, p.y, ZR + .1), (hx_ + ex, hy_ + .75, ZR + .1), .07, steel2M)

    print(f'{key}: W={W:.1f} D={D:.1f} H={HR + 1.47:.1f} 住宅层={NF}', flush=True)
    return lib.finish(key, bevel=.05)


only = [a.split('=', 1)[1] for a in lib.ARGS if a.startswith('only=')]
for k, v in VARIANTS:
    if only and k not in only: continue
    make(k, **{**DEF, **v})

# res_r04 小区小高层（2000 年代点式塔楼，一梯两户）
# 依据：参考图/生成参考_居民楼/R04_小区小高层_正面/背面.png + 居民楼生图提示词.md（类型楼，不对具体占地）；尺寸按 README_居民楼.md：
#   22 × 16，16 层：底层架空 4.5（浅色石柱 + 玻璃入户大堂），中间 13 层标准层 3.0，顶上两层做成深灰瓦四坡顶（屋脊高 6 米）
# 平面：前后各一个凹口（中间退进 1.5 米），两翼 + 凹口；正面朝 -Y，背面和正面镜像（后面的空调机位在另一侧，和参考图一样）
# 每翼一个飘窗 + 一个半挑阳台（白栏杆）；凹口里一扇窗 + 一列白百叶空调机位；侧面两列窗；每层一道白线脚
# 顶：四坡瓦顶 + 前后凹口上方各一个山花（白线收边）+ 屋脊上一个米白装饰构架（两根方柱 + 镂空矮墙）+ 不锈钢水箱
# 和参考图刻意不同：参考图两翼角上还有小山花、前后窗位不完全对应，这里统一成规整开间；瓦面不做瓦垄，用几道台阶线表示
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, prism, ring, offset, mat, glass, bm_of
from mathutils import Vector

# ------------------------------------------------------------------ 可调参数
W, D = 22.0, 16.0          # 占地宽（X）× 深（Y）
NF = 16                    # 总层数（含底层架空和顶上两层坡顶）
GF = 4.5                   # 底层架空层高
FH = 3.0                   # 标准层高
RECESS = 1.5               # 前后凹口退进深度
CX = 3.5                   # 凹口半宽


def build(W, D, NF, key, views=('front', 'back')):
    lib.reset()
    hx, hy = W / 2, D / 2
    cx, r = min(CX, hx - 5.5), RECESS
    NREG = NF - 3                                   # 标准层数
    EAVE = GF + NREG * FH                           # 檐口高
    RH = 2 * FH                                     # 坡顶高（两层）

    # ---- 材质（重复多的细件一律不倒角）
    wall = mat('r04_wall', '#e6bd8a', .75)                               # 米黄真石漆
    trim = bevel(mat('r04_trim', '#f7f2e6', .55), 0)                     # 白线脚、窗套、栏杆
    trim_b = mat('r04_trim_big', '#f7f2e6', .55)                         # 大块白构件（带倒角）
    gl = bevel(glass('r04_glass', '#7fa9ad', rough=.12, metal=.2), 0)    # 灰绿玻璃
    acb = bevel(mat('r04_acback', '#bdb6aa', .8), 0)                     # 空调机位里面
    stone = mat('r04_stone', '#ece0c8', .7)                              # 架空层石柱
    roofm = bevel(mat('r04_roof', '#4e545b', .7), 0)                     # 深灰瓦
    ridge = bevel(mat('r04_ridge', '#3a3f45', .7), 0)
    course = bevel(mat('r04_course', '#6c737b', .7), 0)                  # 瓦面台阶线（浅一档，看得出一行行瓦）
    lit = mat('r04_lit', '#f4dcae', .7, lit=True)                        # 大堂暖光
    steel = mat('r04_steel', '#c4ccd2', .3, .6)

    plan = [(-hx, -hy), (-cx, -hy), (-cx, -hy + r), (cx, -hy + r), (cx, -hy), (hx, -hy),
            (hx, hy), (cx, hy), (cx, hy - r), (-cx, hy - r), (-cx, hy), (-hx, hy)]

    class Face:
        """一面墙：o 是墙面上 u=0 的点，t 沿墙方向，n 朝外"""
        def __init__(s, o, t):
            s.o = Vector(o); s.t = Vector(t); s.n = Vector((t[1], -t[0])); s.rz = math.atan2(t[1], t[0])
        def box(s, u, d, z, w, dep, h, m):
            c = s.o + s.t * u + s.n * d; box(c.x, c.y, z, w, dep, h, m, s.rz)

    def window(F, u, z0, w, h, mull=True):
        F.box(u, .02, z0, w, .08, h, gl)                                  # 玻璃（比窗套退进 6 厘米）
        F.box(u, .06, z0 + h, w + .3, .12, .14, trim)                     # 窗楣
        F.box(u, .09, z0 - .16, w + .4, .18, .16, trim)                   # 窗台
        for s in (-1, 1): F.box(u + s * (w / 2 + .07), .06, z0, .14, .12, h, trim)
        if mull: F.box(u, .07, z0, .08, .1, h, trim)

    def bay(F, u, z, w=2.8, P=.6):                                        # 飘窗
        F.box(u, P / 2, z + .45, w + .3, P + .1, .18, trim)
        F.box(u, P / 2, z + 2.5, w + .3, P + .1, .18, trim)
        F.box(u, P / 2 - .03, z + .63, w, P - .06, 1.87, gl)
        for k in (-1 / 6, 1 / 6):
            F.box(u + k * w, P - .05, z + .63, .08, .1, 1.87, trim)

    def balcony(F, u, z, w=3.0, B=1.2):                                   # 半挑阳台 + 白栏杆
        F.box(u, B / 2, z - .05, w, B + .02, .2, trim)
        F.box(u, .02, z + .15, w - .9, .08, 2.3, gl)                      # 落地门
        F.box(u, .06, z + 2.45, w - .6, .12, .14, trim)
        F.box(u, B - .06, z + 1.05, w, .12, .1, trim)                     # 扶手
        F.box(u, B - .06, z + .15, w, .12, .12, trim)                     # 地坎
        for i in range(4):
            F.box(u + (i - 1.5) * w / 4.2, B - .06, z + .27, .07, .07, .78, trim)
        for s in (-1, 1):
            F.box(u + s * (w / 2 - .06), B / 2, z + 1.05, .1, B, .1, trim)

    def acgrille(F, u, z):                                                # 空调机位白百叶格栅
        F.box(u, .3, z + .25, .9, .5, 1.1, acb)
        F.box(u, .33, z + 1.35, 1.05, .66, .08, trim)
        F.box(u, .33, z + .17, 1.05, .66, .08, trim)
        for i in range(3): F.box(u, .62, z + .38 + i * .32, .95, .06, .16, trim)

    # ---- 墙面
    front_w = Face((0, -hy), (1, 0)); back_w = Face((0, hy), (-1, 0))         # 两翼
    front_c = Face((0, -hy + r), (1, 0)); back_c = Face((0, hy - r), (-1, 0))   # 凹口
    right = Face((hx, 0), (0, 1)); left = Face((-hx, 0), (0, -1))

    # ---- 塔身
    prism(plan, GF - .3, EAVE, wall, cap_bot=True)
    wing = hx - cx                                                          # 翼宽
    ub, ul = -hx + 1.8, -cx - 1.7                                           # 飘窗、阳台中心（左翼；右翼镜像）
    nside = max(2, int(D / 6))
    for k in range(NREG):
        z = GF + k * FH
        ring(offset(plan, .18), offset(plan, -.1), z - .16, z + .14, trim)  # 每层白线脚
        for F, Fc in ((front_w, front_c), (back_w, back_c)):
            for s in (-1, 1):
                bay(F, s * ub, z)
                balcony(F, s * ul, z)
                if wing > 9.0: window(F, s * (ub + ul) / 2, z + .8, 1.2, 1.5, False)
            window(Fc, -1.0, z + .8, 1.6, 1.6)
            acgrille(Fc, cx - .7, z)
        for F in (left, right):
            for j in range(nside):
                window(F, (j - (nside - 1) / 2) * (D - 6) / max(1, nside - 1), z + .8, 1.5, 1.6, False)
    # 转角白色竖线条（四个外角）
    for sx in (-1, 1):
        for sy in (-1, 1):
            box(sx * (hx - .15), sy * (hy - .15), GF, .5, .5, EAVE - GF, trim)
    ring(offset(plan, .35), offset(plan, -.1), EAVE - .7, EAVE, trim)      # 檐下白线脚（粗）

    # ---- 底层架空：石柱 + 入户大堂 + 石材横梁
    ring(offset(plan, .3), offset(plan, -.2), GF - .75, GF + .15, trim_b)
    pil = [(sx * (hx - .6), sy * (hy - .6)) for sx in (-1, 1) for sy in (-1, 1)]
    pil += [(sx * (cx + .6), sy * (hy - .6)) for sx in (-1, 1) for sy in (-1, 1)]
    pil += [(sx * (hx - .6), 0) for sx in (-1, 1)]
    for x, y in pil:
        box(x, y, 0, 1.4, 1.4, .45, trim_b)
        box(x, y, .45, 1.1, 1.1, GF - 1.35, stone)
        box(x, y, GF - .9, 1.35, 1.35, .3, trim_b)
    LX, LY = cx + .3, hy - r - .8                                          # 大堂（正对凹口）
    prism([(-LX, -LY), (LX, -LY), (LX, LY), (-LX, LY)], 0, GF - .3, wall)
    for sy in (-1, 1):
        y = sy * (LY + .05)
        box(0, y, .1, 2 * LX - 1.0, .12, GF - .7, lit)                     # 大堂玻璃（暖光）
        for i in range(7): box(-LX + .5 + i * (2 * LX - 1) / 6, sy * (LY + .12), .1, .12, .14, GF - .7, trim)
        box(0, sy * (LY + .12), 2.6, 2 * LX - .8, .14, .12, trim)
        box(0, sy * (LY + .1), 0, 2.4, .2, 2.5, gl)                        # 门
        box(0, sy * (LY + 1.0), 2.9, 3.6, 2.0, .25, trim_b)                # 门头雨篷
    box(0, 0, 0, 2 * hx - 1.2, 2 * hy - 1.2, .15, stone)                   # 架空层地坪

    # ---- 坡顶：四坡瓦顶（两层高）
    ox, oy = hx + .7, hy + .7
    bm = bm_of(roofm)
    hr = max(ox - oy, .5)
    V = [bm.verts.new(p) for p in ((-ox, -oy, EAVE), (ox, -oy, EAVE), (ox, oy, EAVE), (-ox, oy, EAVE), (hr, 0, EAVE + RH), (-hr, 0, EAVE + RH))]
    for f in ((V[0], V[1], V[4], V[5]), (V[1], V[2], V[4]), (V[2], V[3], V[5], V[4]), (V[3], V[0], V[5]), (V[3], V[2], V[1], V[0])):
        bm.faces.new(f)
    def rect(a, b): return [(-a, -b), (a, -b), (a, b), (-a, b)]
    for k in range(1, 11):                                                 # 瓦面台阶线（一行行瓦）
        f = k / 11; z = EAVE + RH * f; a, b = ox - oy * f, oy * (1 - f)
        ring(rect(a + .09, b + .09), rect(a - .3, b - .3), z - .2, z, course)
    ring(rect(ox + .05, oy + .05), rect(hx - .3, hy - .3), EAVE - .35, EAVE + .05, trim)   # 檐口白封檐板
    for sx in (-1, 1):                                                     # 斜脊 + 正脊
        for sy in (-1, 1):
            bar((sx * ox, sy * oy, EAVE + .1), (sx * hr, 0, EAVE + RH + .1), .3, .3, ridge)
    bar((-hr - .2, 0, EAVE + RH + .1), (hr + .2, 0, EAVE + RH + .1), .35, .35, ridge)

    # ---- 前后山花（凹口上方）：三角墙 + 白边 + 小坡顶
    PH = 3.6; GW = cx + .7                                                # 山花高、半宽
    def gable(sy):
        bm = bm_of(wall); y0, y1 = sy * (hy + .1), sy * (hy - 6.0)
        prof = [(-GW, EAVE - .7), (GW, EAVE - .7), (GW, EAVE), (0, EAVE + PH), (-GW, EAVE)]
        a = [bm.verts.new((x, y0, z)) for x, z in prof]; b = [bm.verts.new((x, y1, z)) for x, z in prof]
        n = len(prof)
        for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))
        bm.faces.new(a); bm.faces.new(list(reversed(b)))
        yf = sy * (hy + .25)
        for s in (-1, 1):
            bar((0, yf, EAVE + PH + .05), (s * (GW + .2), yf, EAVE - .15), .4, .32, trim, up=(0, 1, 0))   # 白色山花边（粗）
            ya, yb = hy + 1.1, hy - 6.0; yc = sy * (ya + yb) / 2
            p, q = Vector((0, yc, EAVE + PH + .32)), Vector((s * (GW + .8), yc, EAVE - .32))
            bar(p, q, .25, ya - yb, roofm, up=(0, 1, 0))                        # 山花小坡顶（比大屋檐再挑出 0.4）
        bar((0, sy * (hy + 1.1), EAVE + PH + .5), (0, sy * (hy - 5.8), EAVE + PH + .5), .32, .32, ridge)
        box(0, sy * (hy + .15), EAVE - .75, 2 * GW + .4, .3, .45, trim)     # 山花底边线脚
        box(0, sy * (hy + .14), EAVE + .45, 1.2, .12, 1.3, gl)              # 山花小窗
        box(0, sy * (hy + .19), EAVE + .3, 1.6, .16, .15, trim)
        box(0, sy * (hy + .19), EAVE + 1.75, 1.6, .16, .15, trim)
        for s2 in (-1, 1): box(s2 * .66, sy * (hy + .19), EAVE + .3, .12, .16, 1.6, trim)
    gable(-1); gable(1)

    # ---- 屋脊装饰构架 + 水箱
    zt = EAVE + RH
    fw = max(hr + 1.2, 3.0)
    box(0, 0, zt - 1.2, 2 * fw, 2.4, 1.5, trim_b)                          # 平台（下半截埋在坡顶里）
    for sx in (-1, 1):
        box(sx * fw, 0, zt - 1.2, 1.2, 1.2, 4.3, wall)
        box(sx * fw, 0, zt + 3.1, 1.5, 1.5, .35, trim_b)
        box(sx * fw, 0, zt + 3.45, .9, .9, .3, trim_b)
    for sy in (-1, 1):                                                     # 镂空矮墙：上下梁 + 小方柱
        box(0, sy * .9, zt + 2.3, 2 * fw, .4, .45, trim_b)
        box(0, sy * .9, zt + .3, 2 * fw, .4, .3, trim)
        for i in range(1, 5):
            box(-fw + i * 2 * fw / 5, sy * .9, zt + .6, .35, .35, 1.7, trim)
    cyl(-fw * .45, 0, zt + .3, .85, 1.5, steel, seg=16)                    # 不锈钢水箱
    sph(-fw * .45, 0, zt + 1.8, .85, steel, seg=16, sz=.35, half=True)
    for a in range(4):
        box(-fw * .45 + math.cos(a * math.pi / 2 + .78) * .6, math.sin(a * math.pi / 2 + .78) * .6, zt, .12, .12, .35, steel)

    return lib.finish(key, bevel=.07, views=views)


if __name__ == '__main__':
    build(W, D, NF, 'res_r04')
    build(W, D, 11, 'res_r04_b', views=('front',))      # 11 层短款
    build(20.0, 15.0, 13, 'res_r04_c', views=('front',))  # 窄一点的 13 层款

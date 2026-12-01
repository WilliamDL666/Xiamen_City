# 海岸国际酒店（鹭江道 96 号钻石海岸，现外滩美居酒店，110 米）
# 依据（按优先级）：
#   1. 没有实景照片（参考图清单里缺这栋）
#   2. v2/xmmarks.js「海岸国际酒店」注释（百度街景 鹭江道开元路口）：下面四五层米黄石材格子裙楼、底层银行门面；
#      上面一整片朝海鼓出来的弧面蓝玻璃板楼，竖向窄框分格；两头各一道米黄石材竖框通到顶；顶上一圈压顶
#   3. 生成参考图 07（概念）：裙楼底层大玻璃店面 + 三层方格窗、板楼侧面石材开窗 —— 只取细部
# 占地：fp.json 的 coast（OSM，face 已按朝海算，正面 -Y = 朝海）。裙楼按 OSM 轮廓简化成 8 边形；
#   板楼放在轮廓里能放下的最宽的一段（约 42 米宽），比游戏里旧的 frame() 内接圆角矩形（约 37×38）更像「一整片」
# 和概念图刻意不同：概念图只有 15 层，这里按真实高度 110 米做约 27 层；背面不做第二片弧玻璃（注释只说朝海一面鼓出），做石材格子窗
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, prism, ring, offset, mullions, resample, mat, glass, ccw, P
from mathutils import Vector

lib.reset()
FP = json.load(open(os.path.join(os.path.dirname(__file__), 'fp.json'), encoding='utf-8'))['coast']
H = FP['h']                     # 110 米（压顶顶面）
HP = 18.0                       # 裙楼高：首层 5.4 + 四层 × 3.15
G1 = 5.4
FH = 3.3                        # 板楼层高

stone = mat('stone_coast', '#dcc49c', .7)                                # 米黄石材
trim = bevel(mat('trim_coast', '#c9ae84', .7), 0)                         # 石材格子（竖框、层间横带：数量多，不倒角）
cap = mat('cap_coast', '#efe5cf', .6)                                    # 压顶、檐口（浅一点）
gl = glass('glass_coast', '#5c9cd0', rough=.12, metal=.2)                # 朝海弧面蓝玻璃（中段）
gl_lo = glass('glass_coast_lo', '#3f78ab', rough=.12, metal=.2)          # 下段深一点
gl_hi = glass('glass_coast_hi', '#8cc3e6', rough=.12, metal=.2)          # 上段浅一点（下深上浅）
cap0 = bevel(mat('cap0_coast', '#efe5cf', .6), 0)                          # 同压顶色、不倒角：每层窗下线脚（数量多）
steel = bevel(mat('steel_coast', '#8e989f', .45, .4), 0)                  # 雨棚拉杆
win = glass('win_coast', '#86b4d4', rough=.15, metal=.15)                # 石材墙上的窗玻璃
shop = glass('shop_coast', '#a6cde6', rough=.08, metal=.1)               # 首层银行门面大玻璃
lit = mat('lit_coast', '#f4dcae', .7, lit=True)                          # 首层里面的暖色（夜里亮）
mull = bevel(mat('mull_coast', '#e6edf2', .45, .15), 0)                  # 弧面玻璃的竖向窄框（浅银白）
roofm = mat('roof_coast', P['roof'], .85)
dark = mat('dark_coast', '#5a636b', .7)


def edges(pts):
    pts = ccw(pts)
    for i in range(len(pts)):
        yield Vector(pts[i]), Vector(pts[(i + 1) % len(pts)])


def grid(p0, p1, z0, z1, step, fh, m, pw=.7, bh=.7, d=.45, ends=True):
    """石材格子立面：p0→p1 这道墙外面贴竖框（每 step 米一根）+ 每层一道横带；墙芯是玻璃，露出来就是一格格窗"""
    p0, p1 = Vector(p0), Vector(p1); L = (p1 - p0).length
    if L < 1.5: return
    t = (p1 - p0) / L; nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    n = max(1, round(L / step))
    for k in range(0 if ends else 1, n + 1 if ends else n):
        c = p0 + t * (L * k / n) + nrm * (d / 2)
        box(c.x, c.y, z0, pw, d, z1 - z0, m, rz)
    z = z0
    while z < z1 - .2:
        c = (p0 + p1) / 2 + nrm * (d / 2)
        box(c.x, c.y, z, L + pw, d, bh, m, rz); z += fh


# ---------------------------------------------------------------- 裙楼：OSM 轮廓简化成 8 边形，往里收 0.6 米
pod = offset([(-35.9, -27.5), (10.4, -30.3), (38.6, 36.6), (34.4, 39.7), (7.35, 33.8), (-6.67, 23.4), (-20.3, 9.7), (-32.45, -6.8)], -.6)
# 首层（银行门面）：里面暖色、外面大玻璃，宽石墩分隔，墩子之间上沿一道石梁
prism(offset(pod, -1.6), 0, G1, lit)
prism(offset(pod, -.7), 0, G1, shop, cap_top=False)
for a, b in edges(pod):
    L = (b - a).length
    if L < 2: continue
    t = (b - a) / L; nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    n = max(1, round(L / 6.5))
    for k in range(n + 1):
        c = a + t * (L * k / n) - nrm * .1
        box(c.x, c.y, 0, 1.5, 1.0, G1, stone, rz)
    c = (a + b) / 2 + nrm * .2
    box(c.x, c.y, G1 - 1.3, L, .6, 1.3, trim, rz)                         # 门面上沿（招牌位，留空不写字）
# 银行门面雨棚：朝海正面中间一块大的、东侧长边一块小的；薄板 + 两根斜拉杆
def canopy(a, b, u, w, dep):
    a, b = Vector(a), Vector(b); L = (b - a).length; t = (b - a) / L; nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    c = a + t * (L * u) + nrm * (dep / 2 + .3)
    box(c.x, c.y, 4.0, w, dep, .35, cap, rz)                                # 雨棚板
    f = a + t * (L * u) + nrm * (dep + .25)
    box(f.x, f.y, 3.85, w + .1, .2, .65, stone, rz)                          # 前沿一道厚边
    for sgn in (-.4, .4):
        q0 = a + t * (L * u + sgn * w) + nrm * .3; q1 = q0 + nrm * (dep - .2)
        bar((q0.x, q0.y, G1 - .2), (q1.x, q1.y, 4.4), .12, .12, steel)        # 斜拉杆
E = list(edges(pod))
canopy(*E[0], .5, 14, 3.4)
canopy(*E[1], .3, 8, 2.6)
# 二到五层：石材墙芯（窗玻璃色）+ 格子
prism(pod, G1, HP, win)
for a, b in edges(pod):
    grid(a, b, G1, HP - .9, 3.6, 3.15, trim, pw=.9, bh=.9, d=.4)
# 檐口：首层上一道、裙楼顶一道厚的
ring(offset(pod, .45), offset(pod, -.4), G1 - .25, G1 + .35, cap)
ring(offset(pod, .7), offset(pod, -.4), HP - .9, HP + .3, cap)
ring(offset(pod, .35), offset(pod, -.2), HP + .3, HP + 1.3, stone)       # 女儿墙
prism(offset(pod, -.2), HP + .3, HP + .5, roofm)

# ---------------------------------------------------------------- 板楼：背后一条直边，朝海一面是弧（中间鼓出 BULGE 米）
XC, HU = -5.0, 18.6             # 玻璃面中心、半宽
YB, YF, BULGE = -1.0, -16.0, 4.6
PW = 2.3                        # 两头石材竖框宽
ZT = H - 3.0                    # 玻璃到这里，上面是压顶
NA = 20
arc = [(XC + HU - 2 * HU * k / NA, YF - math.sin(math.pi * k / NA) * BULGE) for k in range(NA + 1)]   # 从右到左（逆时针外轮廓的顺序是 右→左 的反面，用 ccw 统一）
slab = [(XC - HU, YB), (XC + HU, YB)] + arc                               # 逆时针：背面左→右，再沿弧从右回到左
Z1, Z2 = HP + FH * 9, HP + FH * 19                                       # 弧面玻璃三段的分界（各约 9–10 层）
prism(slab, HP, Z1, gl_lo); prism(slab, Z1, Z2, gl); prism(slab, Z2, ZT, gl_hi)
# 弧面：竖向窄框（每 1.45 米一根）+ 每层一道细横带
arc_r = list(reversed(arc))                                               # 左→右，外法线（右手）朝 -Y 外面
mullions(arc_r, HP + .4, ZT, 1.45, mull, w=.14, d=.35, closed=False)
z = HP + FH
while z < ZT - 1:
    for i in range(NA):
        a, b = Vector(arc_r[i]), Vector(arc_r[i + 1]); t = (b - a).normalized(); nrm = Vector((t.y, -t.x))
        pa, pb = a + nrm * .12, b + nrm * .12
        bar((pa.x, pa.y, z), (pb.x, pb.y, z), .3, .18, mull)
    z += FH
# 背面、侧面：石材格子窗（墙芯是窗玻璃色，外贴竖框横带）
box(XC, YB + .04, HP, 2 * HU, .08, ZT - HP, win)
grid((XC + HU, YB + .08), (XC - HU, YB + .08), HP, ZT, 2.9, FH, trim, pw=1.2, bh=1.3, d=.5)
for k in range(7):                                                        # 背面竖向石材壁柱（每两开间一根，比格子再凸 0.5 米）
    x = XC - HU + 2 * HU * (k + .5) / 7
    box(x, YB + .55, HP, 1.5, 1.0, ZT - HP, stone)
z = HP + .9
while z < ZT - 1:                                                         # 每层窗下墙一道挑出的线脚
    box(XC, YB + .6, z, 2 * HU, .5, .22, cap0); z += FH
# 两头石材竖框：整片侧墙，通到顶再高出 3 米；侧面开两列窗
for sg in (-1, 1):
    x0 = XC + sg * HU; x1 = x0 + sg * PW
    xa, xb = min(x0, x1), max(x0, x1)
    box((xa + xb) / 2, (YB + YF - 1.4) / 2 + .3, HP, xb - xa, YB - YF + 2.0, H + 3 - HP, stone)
    box((xa + xb) / 2, YF - 1.25, H + 2.6, xb - xa + .5, 1.0, .6, cap)                       # 竖框顶的小帽檐
    box((xa + xb) / 2, (YB + YF - 1.4) / 2 + .3, H + 3, xb - xa + .5, YB - YF + 2.5, .5, cap)
    # 侧墙上一列列窗（窗玻璃贴在侧墙外面一点，石材格子盖在上面）
    xs = xb + .02 if sg > 0 else xa - .02
    p0, p1 = ((xs, YF - .9), (xs, YB + 1.3)) if sg > 0 else ((xs, YB + 1.3), (xs, YF - .9))
    c = (Vector(p0) + Vector(p1)) / 2
    box(c.x, c.y, HP + .6, .08, (Vector(p1) - Vector(p0)).length - 1.2, ZT - HP - 1.2, win)
    grid(p0, p1, HP, ZT, 3.6, FH, trim, pw=1.4, bh=1.4, d=.35)
    xo = xb + .45 if sg > 0 else xa - .45                                  # 侧墙：中间一根竖向壁柱 + 每层窗下线脚
    box(xo, (YB + YF) / 2 - .1, HP, .9, 1.4, ZT - HP, stone)
    z = HP + .9
    while z < ZT - 1:
        box(xb + .3 if sg > 0 else xa - .3, (YB + YF) / 2 - .1, z, .45, YB - YF + 1.4, .22, cap0); z += FH

# 顶：弧面上方一圈石材压顶（跟着弧），里面屋面 + 机房
top_out = offset(slab, .6)
# 压顶两级退台：第一级贴着玻璃面外沿，第二级往里退 1.6 米再高一截
ring(top_out, offset(slab, -.6), ZT, H - 1.4, cap)
ring(offset(slab, .9), offset(slab, .3), ZT - .2, ZT + .5, stone)          # 压顶下沿一道线脚
ring(offset(slab, .8), offset(slab, -.2), H - 1.6, H - 1.3, stone)        # 第一级顶上的小挑檐
ring(offset(slab, -1.0), offset(slab, -2.2), H - 1.4, H + .2, cap)        # 第二级（退进去）
ring(offset(slab, -.8), offset(slab, -2.2), H + .2, H + .5, stone)        # 第二级顶的挑檐
prism(offset(slab, -.6), ZT, H - 1.5, roofm)
prism(offset(slab, -2.1), H - 1.5, H - .2, roofm)
box(XC - 2, (YB + YF) / 2 + 1, H - .2, 14, 5.5, 3.6, cap)                 # 屋顶机房
for k in range(3): box(XC + 9 + k * 2.6, YB - 4.2, H - .2, 2, 2, 1.4, dark)

# 板楼脚下：裙楼屋面上一圈石材收边
ring(offset(slab, 1.0), offset(slab, -.2), HP + .3, HP + 1.0, stone)

# 裙楼屋面（板楼背后）：几盆树 + 空调机组，别让屋面空着
for x, y in ((8, 16), (16, 24), (24, 31), (2, 24), (20, 12)):
    box(x, y, HP + .5, 2.4, 2.4, .7, stone); lib.tree(x, y, HP + 1.2, 1.1)
for k in range(3): box(10 + k * 3, 4, HP + .5, 2.2, 2.2, 1.6, dark)

lib.finish('coast', bevel=.1, res=(1300, 1200))

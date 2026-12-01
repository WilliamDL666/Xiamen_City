# 居民楼 R09 · 鼓浪屿花园别墅（两层）：浅黄抹灰洋楼 + 小花园
# 依据：
#   1. 没有实景照片入库；尺寸按 README_居民楼.md：楼 14 × 11，院子 24 × 22，两层 · 层高 3.8，四坡瓦顶
#   2. 提示词（居民楼生图提示词.md R09）：浅黄抹灰、一二层白色柱廊外廊（简化罗马柱）、四坡红瓦顶 + 老虎窗、墨绿木百叶、
#      白色铁艺矮围墙 + 小门楼、院子里一棵大树（几个绿球）
#   3. 生成参考图 R09 正面 / 背面：正面三跨四柱两层外廊、柱间弓形拱、二层宝瓶栏杆、正中台阶；前坡两个老虎窗；檐下一排齿饰；
#      院子右前角一座四坡小门楼，旁边一扇铁艺门；右后一棵大树；沿围墙一圈灌木
# 坐标：Blender，正面朝 -Y；原点 = 院子中心；院子 X ∈ [-12, 12]，Y ∈ [-11, 11]；楼 X ∈ [-8, 6]，Y ∈ [-3.5, 7.5]（前院 7.5 米）
# 刻意不同：
#   · 参考图外廊右端是敞开的，这里两头都用一段实墙收住（左右对称，摆在城里哪个方向都好看）
#   · 背面参考图和正面不一致（像是正面换了个角度），侧面、背面按「每层 3～4 扇百叶窗」统一
#   · 铁艺花格简化成竖杆 + 每格一道弧形杆；灌木、树冠都是绿球
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, prism, ring, mat, P
from mathutils import Vector

lib.reset()

# ---------------------------------------------------------------- 参数（米）
YX, YY = 12.0, 11.0                       # 院子半宽、半深
HX0, HX1, HY0, HY1 = -8.0, 6.0, -3.5, 7.5  # 楼
PL = .6                                   # 台基
FH = 3.8                                  # 层高
Z1 = PL + FH; Z2 = PL + 2 * FH            # 二层地面 4.4、檐口 8.2
VD = 2.4                                  # 外廊进深
PITCH = math.radians(37)
OV = .6                                   # 出檐

wall = mat('wall_r09', '#f7d888', .8)                              # 浅黄抹灰
white = mat('white_r09', '#f6f0e2', .6)                            # 白（台基、檐口、门楼，带倒角）
white0 = bevel(mat('white0_r09', '#f6f0e2', .6), 0)                # 同色不倒角：围墙墩子、矮墙（数量多）
trim = bevel(mat('trim_r09', '#f6f0e2', .6), 0)                    # 白：柱、栏杆、窗套、齿饰、铁艺（多，不倒角）
shut = bevel(mat('shutter_r09', '#2f6a45', .6), 0)                 # 墨绿百叶
shut_dk = bevel(mat('shutterdk_r09', '#22492f', .65), 0)
tile = bevel(mat('tile_r09', '#e0613f', .7), 0)                    # 红瓦
tile_dk = bevel(mat('tiledk_r09', '#c24c30', .7), 0)               # 瓦垄、脊
lawn = bevel(mat('lawn_r09', '#7cc158', .9), 0)
path_m = bevel(mat('path_r09', '#e6d9c0', .85), 0)
bush = bevel(mat('bush_r09', '#4f9d4f', .85), 0)
bush2 = bevel(mat('bush2_r09', '#67b25a', .85), 0)
flower = bevel(mat('flower_r09', '#ef8f95', .7), 0)
leaf = bevel(mat('leaf_r09', P['tree'], .85), 0)
trunk = bevel(mat('trunk_r09', P['trunk'], .85), 0)
porch_m = bevel(mat('porchfloor_r09', '#e8a184', .8), 0)            # 外廊红地砖


class Face:
    """一面墙的局部坐标：u 沿墙、out 往外法线、z 向上"""
    def __init__(s, p0, p1):
        s.p0 = Vector(p0); p1 = Vector(p1); s.L = (p1 - s.p0).length; s.t = (p1 - s.p0) / s.L
        s.n = Vector((s.t.y, -s.t.x)); s.rz = math.atan2(s.t.y, s.t.x)
    def at(s, u, out=0.0): return s.p0 + s.t * u + s.n * out
    def box(s, u, z, w, d, h, m, out=0.0):
        c = s.at(u, out + d / 2); box(c.x, c.y, z, w, d, h, m, s.rz)
    def prism(s, poly, o0, o1, m):
        bm = lib.bm_of(m); n = len(poly)
        A = [bm.verts.new((*s.at(u, o0), z)) for u, z in poly]; B = [bm.verts.new((*s.at(u, o1), z)) for u, z in poly]
        for i in range(n):
            j = (i + 1) % n; bm.faces.new((A[i], A[j], B[j], B[i]))
        bm.faces.new(A[::-1]); bm.faces.new(B)
    def disc(s, u, z, r, o0, o1, m, seg=12):
        b = s.at(u, o0); cyl(b.x, b.y, z, r, o1 - o0, m, seg=seg, axis='X', rot=math.atan2(s.n.y, s.n.x))


def arc(uc, zc, rx, rz, a0, a1, n):
    return [(uc + math.cos(a0 + (a1 - a0) * k / n) * rx, zc + math.sin(a0 + (a1 - a0) * k / n) * rz) for k in range(n + 1)]


def baluster(p, z, h, m=trim, seg=4):
    bm = lib.bm_of(m); prof = ((.06, 0), (.1, .3), (.045, .66), (.07, 1.0)); rings = []
    for r, f in prof:
        rings.append([bm.verts.new((p.x + math.cos((k + .5) / seg * math.tau) * r * 1.2, p.y + math.sin((k + .5) / seg * math.tau) * r * 1.2, z + f * h)) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            k2 = (k + 1) % seg; bm.faces.new((a[k], a[k2], b[k2], b[k]))


def balustrade(F, u0, u1, z, h=.95, out=0.0, d=.24, step=.34):
    w = u1 - u0
    F.box((u0 + u1) / 2, z, w, d, .13, trim, out)
    F.box((u0 + u1) / 2, z + h - .13, w + .04, d + .06, .13, trim, out - .03)
    n = max(1, int(w / step))
    for k in range(n):
        baluster(F.at(u0 + w * (k + .5) / n, out + d / 2), z + .13, h - .26)


def shutter_window(F, u, z, w=1.1, h=1.9, out=0.0, door=False, hood=True, arch=False):
    """墨绿百叶窗：白窗套 + 两扇百叶（中缝 + 横条）+ 窗台、窗楣；arch=True 顶上半圆"""
    F.box(u, z, w, .08, h, shut, out)
    F.box(u, z, .05, .1, h, shut_dk, out)
    for k in range(1, 4):
        F.box(u, z + h * k / 4, w - .1, .11, .05, shut_dk, out)
    for s_ in (-1, 1): F.box(u + s_ * (w / 2 + .09), z - .05, .18, .14, h + .1, trim, out)
    if arch:
        F.disc(u, z + h, w / 2 + .18, out, out + .12, trim, seg=12)
        F.disc(u, z + h, w / 2, out + .12, out + .14, shut, seg=12)
        F.box(u, z + h + w / 2 + .05, .22, .2, .3, trim, out)                       # 拱心石
        F.box(u, z - .18, w + .4, .2, .13, trim, out)
        return
    F.box(u, z + h + .05, w + .36, .16, .14, trim, out)
    if not door: F.box(u, z - .18, w + .45, .22, .13, trim, out)
    if hood:
        F.box(u, z + h + .19, w + .6, .28, .13, trim, out)
        F.box(u, z + h + .32, w + .3, .2, .1, trim, out)


# ---------------------------------------------------------------- 院子：草地 + 石板路
box(0, 0, 0, 2 * YX, 2 * YY, .06, lawn)
GX0, GX1 = 6.3, 8.7                                     # 铁艺门洞
GHX0, GHX1, GHY0, GHY1 = 9.2, 11.8, -YY, -YY + 2.6      # 门楼
HXC = (HX0 + HX1) / 2
box((GX0 + GX1) / 2, (-YY - 6.1) / 2, .06, GX1 - GX0 - .2, YY - 6.1, .04, path_m)                 # 门口往里一段
box((HXC - 1.2 + GX1 - .1) / 2, -6.1, .06, GX1 - .1 - HXC + 1.2, 1.4, .04, path_m)                  # 横过前院
box(HXC, (-5.4 + HY0 - 1.0) / 2, .06, 2.4, HY0 - 1.0 + 5.4 + .1, .04, path_m)                       # 拐到台阶前
for k in range(4):                                                                                  # 石板分缝
    box((GX0 + GX1) / 2, -YY + 1.2 + k * 1.5, .1, GX1 - GX0 - .2, .05, .01, lawn)

# ---------------------------------------------------------------- 楼：台基 + 墙体
box(HXC, (HY0 + HY1) / 2, 0, HX1 - HX0 + .3, HY1 - HY0 + .3, PL, white)                                # 台基
VY = HY0 + VD                                                                                        # 外廊后墙
box(HXC, (VY + HY1) / 2, PL, HX1 - HX0, HY1 - VY, Z2 - PL, wall)                                    # 楼身（外廊后面）
EW = 1.4                                                                                             # 外廊两头实墙宽
for x0, x1 in ((HX0, HX0 + EW), (HX1 - EW, HX1)):
    box((x0 + x1) / 2, (HY0 + VY) / 2, PL, x1 - x0, VD, Z2 - PL, wall)
VX0, VX1 = HX0 + EW, HX1 - EW
box((VX0 + VX1) / 2, (HY0 + VY) / 2, Z1 - .25, VX1 - VX0, VD, .25, porch_m)                         # 二层外廊地面
box((VX0 + VX1) / 2, (HY0 + VY) / 2, Z1 - .5, VX1 - VX0, VD, .25, trim)                             # 一层外廊白顶棚
box((VX0 + VX1) / 2, (HY0 + VY) / 2, PL, VX1 - VX0, VD, .02, porch_m)                                # 一层外廊地面
# 墙角白壁柱、层间白线脚、檐口 + 齿饰
RECT = [(HX0, HY0), (HX1, HY0), (HX1, HY1), (HX0, HY1)]
for x, y in RECT:
    box(x, y, PL, .7, .7, Z2 - PL, trim)
for x in (VX0, VX1):                                                                                 # 外廊两头实墙的白壁柱
    box(x - (.3 if x == VX0 else -.3), HY0, PL, .55, .2, Z2 - PL, trim)
ring(lib.offset(RECT, .12), lib.offset(RECT, -.3), Z1 - .05, Z1 + .25, trim)
ring(lib.offset(RECT, .3), lib.offset(RECT, -.3), Z2, Z2 + .35, white)                             # 檐口
ring(lib.offset(RECT, .45), lib.offset(RECT, -.3), Z2 + .35, Z2 + .5, trim)
for p, t, nrm, s_ in lib.resample(RECT, .55):                                                       # 齿饰
    c = p + nrm * .2; box(c.x, c.y, Z2 - .22, .2, .2, .22, trim, math.atan2(t.y, t.x))

# ---------------------------------------------------------------- 外廊：四根白柱 × 两层、弓形拱、栏杆
FF = Face((VX0, HY0), (VX1, HY0))                                                     # 外廊立面（外法线 -Y）
NC = 4
CU = [.35 + k * (FF.L - .7) / (NC - 1) for k in range(NC)]
def column(u, z0, z1):
    c = FF.at(u, -.3)
    box(c.x, c.y, z0, .82, .82, .25, trim)                                              # 柱础
    cyl(c.x, c.y, z0 + .25, .34, z1 - z0 - .55, trim, seg=12, r2=.3)                    # 柱身（略收分）
    cyl(c.x, c.y, z1 - .3, .4, .1, trim, seg=12)                                        # 柱头颈圈
    box(c.x, c.y, z1 - .2, .9, .9, .2, trim)                                          # 柱头顶板
for zf, zt in ((PL, Z1 - .5), (Z1 + .45, Z2 - .25)):
    for u in CU: column(u, zf, zt)
FF.box(FF.L / 2, Z1 - .5, FF.L, .7, .95, white, -.62)                                    # 层间额枋
FF.box(FF.L / 2, Z2 - .25, FF.L, .7, .25, white, -.62)                                   # 檐下额枋
for (zf, zt) in ((PL, Z1 - .5), (Z1 + .45, Z2 - .25)):
    for a, b in zip(CU, CU[1:]):                                                          # 柱间弓形拱：黄拱肩 + 白拱圈
        ua, ub = a + .3, b - .3; uc = (ua + ub) / 2; hw = (ub - ua) / 2; rise = .55
        zs = zt - .75
        top = arc(uc, zs, hw, rise, math.pi, 0, 8)
        FF.prism([(ua, zs)] + top + [(ub, zs), (ub, zt), (ua, zt)], -.55, -.15, wall)
        FF.prism(arc(uc, zs, hw, rise + .14, math.pi, 0, 8) + arc(uc, zs, hw, rise, 0, math.pi, 8), -.58, -.1, trim)
for k, (a, b) in enumerate(zip(CU, CU[1:])):                                              # 栏杆：二层三跨，一层两边两跨
    balustrade(FF, a + .38, b - .38, Z1 + .45, out=-.42)
    if k != 1: balustrade(FF, a + .38, b - .38, PL, out=-.42)
for k in range(3):                                                                         # 正门台阶
    w = CU[2] - CU[1] - .5 + k * .3
    FF.box(FF.L / 2, 0, w, .35, PL - k * .2, white, out=.35 * k)
for s_ in (-1, 1):                                                                          # 台阶两边白矮墙
    FF.box(FF.L / 2 + s_ * ((CU[2] - CU[1]) / 2 + .05), 0, .3, 1.05, PL + .35, white, out=0)
# 外廊后墙：门 + 窗
FI = Face((VX0, VY), (VX1, VY))
for zf in (PL, Z1):
    door_h = 2.7 if zf == PL else 2.6
    shutter_window(FI, FI.L / 2, zf + .02, w=1.6, h=door_h, door=True)
    for f in (.16, .84): shutter_window(FI, FI.L * f, zf + .02, w=1.3, h=2.5, door=True)

# ---------------------------------------------------------------- 侧面、背面：百叶窗
FLs = Face((HX0, HY1), (HX0, HY0)); FRs = Face((HX1, HY0), (HX1, HY1)); FBk = Face((HX1, HY1), (HX0, HY1))
for zf in (PL + .9, Z1 + .8):
    for f in (.35, .72): shutter_window(FLs, FLs.L * f, zf)
    for f in (.3, .55, .8): shutter_window(FRs, FRs.L * f, zf)
    for f in (.14, .38, .62, .86): shutter_window(FBk, FBk.L * f, zf)

# ---------------------------------------------------------------- 四坡红瓦顶 + 瓦垄 + 脊 + 老虎窗
ZE = Z2 + .5
EX0, EX1, EY0, EY1 = HX0 - OV, HX1 + OV, HY0 - OV, HY1 + OV
run = (EY1 - EY0) / 2; ZR = ZE + run * math.tan(PITCH); YC = (EY0 + EY1) / 2
RX0, RX1 = EX0 + run, EX1 - run                                         # 正脊两头
bm = lib.bm_of(tile)
e = [bm.verts.new(v) for v in ((EX0, EY0, ZE), (EX1, EY0, ZE), (EX1, EY1, ZE), (EX0, EY1, ZE))]
r0 = bm.verts.new((RX0, YC, ZR)); r1 = bm.verts.new((RX1, YC, ZR))
for f in ((e[0], e[1], r1, r0), (e[1], e[2], r1), (e[2], e[3], r0, r1), (e[3], e[0], r0), (e[3], e[2], e[1], e[0])):
    bm.faces.new(f)
box(HXC, YC, ZE - .2, EX1 - EX0, EY1 - EY0, .2, white)                    # 檐口封檐板（白）
TP = .55                                                                  # 瓦垄间距
def rib(p, q):
    bar((p.x, p.y, p.z + .07), (q.x, q.y, q.z + .07), .15, .1, tile_dk)
# 前后坡：垂直于檐口，碰到斜脊或正脊为止
for sy, ye in ((-1, EY0), (1, EY1)):
    k = 0; x = EX0 + TP / 2
    while x < EX1:
        dx = min(x - EX0, EX1 - x); d = min(dx, run)                     # 能往上走的水平距离
        rib(Vector((x, ye, ZE)), Vector((x, ye - sy * d, ZE + d * math.tan(PITCH))))
        x += TP
for sx, xe in ((-1, EX0), (1, EX1)):
    y = EY0 + TP / 2
    while y < EY1:
        d = min(y - EY0, EY1 - y)
        rib(Vector((xe, y, ZE)), Vector((xe - sx * d, y, ZE + d * math.tan(PITCH))))
        y += TP
for a, b in (((EX0, EY0), (RX0, YC)), ((EX1, EY0), (RX1, YC)), ((EX1, EY1), (RX1, YC)), ((EX0, EY1), (RX0, YC))):
    bar((a[0], a[1], ZE + .1), (b[0], b[1], ZR + .1), .3, .26, tile_dk)  # 斜脊
bar((RX0, YC, ZR + .12), (RX1, YC, ZR + .12), .34, .3, tile_dk)           # 正脊
for x in (RX0, RX1): sph(x, YC, ZR + .35, .2, tile_dk, seg=8)             # 脊头小球
for x, y in ((EX0, EY0), (EX1, EY0), (EX1, EY1), (EX0, EY1)): sph(x, y, ZE + .15, .14, tile_dk, seg=6)

def roof_z(y): return ZE + (y - EY0) * math.tan(PITCH)                    # 前坡高度
def dormer(xc):
    yf = HY0 + 1.2; zb = roof_z(yf) - .1; ww, hh = 1.9, 1.25
    zt = zb + hh; zr = zt + .6
    yb = EY0 + (zr + .5 - ZE) / math.tan(PITCH)                                           # 往后伸到屋脊整个埋进瓦面
    box(xc, (yf + yb) / 2, zb, ww, yb - yf, hh, wall)                                     # 老虎窗墙身
    F = Face((xc - ww / 2, yf), (xc + ww / 2, yf))
    F.prism([(0, zt), (ww, zt), (ww / 2, zr)], -(yb - yf), 0, wall)                       # 山尖
    for s_ in (-1, 1):                                                                    # 两坡小屋面
        a = Vector((xc + s_ * (ww / 2 + .3), yf - .3, zt - .15)); b = Vector((xc, yf - .3, zr + .12))
        slab = [(xc + s_ * (ww / 2 + .2), zt - .1), (xc, zr + .05), (xc, zr + .2), (xc + s_ * (ww / 2 + .2), zt + .05)]
        Fs = Face((0, yf - .2), (1, yf - .2))
        Fs.prism(slab, -(yb - yf + .1), 0, tile)
        bar((xc + s_ * (ww / 2 + .2), yf - .22, zt - .02), (xc, yf - .22, zr + .14), .18, .12, trim, up=(0, -1, 0))   # 白封檐
    bar((xc, yf - .2, zr + .22), (xc, yb, zr + .22), .18, .14, tile_dk)                   # 小屋脊
    shutter_window(F, ww / 2, zb + .3, w=.8, h=.75, arch=True)
for xc in (HXC - 2.2, HXC + 2.2): dormer(xc)                       # 别越过斜脊（屋脊只有 3 米长）

# ---------------------------------------------------------------- 门楼：四坡小亭子
gcx, gcy = (GHX0 + GHX1) / 2, (GHY0 + GHY1) / 2; GW_ = GHX1 - GHX0
box(gcx, gcy, 0, GW_ + .2, GW_ + .2, .3, white)
box(gcx, gcy, .3, GW_, GW_, 2.4, wall)
for sx in (-1, 1):
    for sy in (-1, 1): box(gcx + sx * GW_ / 2, gcy + sy * GW_ / 2, .3, .36, .36, 2.4, trim)
box(gcx, gcy, 2.7, GW_ + .3, GW_ + .3, .3, white)
gz = 3.0; gr = (GW_ + 1.0) / 2
bm = lib.bm_of(tile)
gv = [bm.verts.new((gcx + sx * gr, gcy + sy * gr, gz)) for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
apex = bm.verts.new((gcx, gcy, gz + gr * .9))
for i in range(4): bm.faces.new((gv[i], gv[(i + 1) % 4], apex))
bm.faces.new(gv[::-1])
for sx, sy in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
    bar((gcx + sx * gr, gcy + sy * gr, gz + .08), (gcx, gcy, gz + gr * .9 + .05), .2, .18, tile_dk)
sph(gcx, gcy, gz + gr * .9 + .15, .2, tile_dk, seg=8)
GF = Face((GHX0, GHY0), (GHX1, GHY0)); shutter_window(GF, GW_ / 2, 1.0, w=.8, h=1.0, arch=True)
GR = Face((GHX1, GHY0), (GHX1, GHY1)); shutter_window(GR, GW_ / 2, 1.0, w=.8, h=1.0, arch=True)
GL = Face((GHX0, GHY1), (GHX0, GHY0)); shutter_window(GL, GW_ / 2, .3, w=1.0, h=2.0, door=True, hood=False)

# ---------------------------------------------------------------- 白色铁艺矮围墙：墩子 + 矮墙 + 竖杆 + 一道弧杆
FENCE_H = 1.15
def fence(p0, p1, posts=3.0):
    F = Face(p0, p1); n = max(1, round(F.L / posts)); st = F.L / n
    for k in range(n + 1):
        u = k * st
        F.box(u, 0, .5, .5, FENCE_H + .2, white0, -.25)
        F.box(u, FENCE_H + .2, .62, .62, .1, trim, -.31)
        c = F.at(u, 0); sph(c.x, c.y, FENCE_H + .45, .17, trim, seg=6)
    for k in range(n):
        u0, u1 = k * st + .25, (k + 1) * st - .25; w = u1 - u0; uc = (u0 + u1) / 2
        F.box(uc, 0, w, .3, .4, white0, -.15)                                          # 矮墙
        F.box(uc, FENCE_H - .06, w, .08, .06, trim, -.04)                              # 扶手
        F.box(uc, .55, w, .06, .05, trim, -.03)
        nb = max(2, int(w / .45))
        for j in range(nb):
            F.box(u0 + w * (j + .5) / nb, .4, .045, .045, FENCE_H - .44, trim, -.02)
        pts = arc(uc, FENCE_H - .06, w / 2, -.38, math.pi, 2 * math.pi, 3)              # 每格一道下垂弧杆（铁艺花格的意思）
        for (ua, za), (ub, zb) in zip(pts, pts[1:]):
            a = F.at(ua, 0); b = F.at(ub, 0)
            bar((a.x, a.y, za), (b.x, b.y, zb), .05, .05, trim)
fence((-YX + .25, -YY + .25), (GX0, -YY + .25))
fence((YX - .25, GHY1), (YX - .25, YY - .25))
fence((YX - .25, YY - .25), (-YX + .25, YY - .25))
fence((-YX + .25, YY - .25), (-YX + .25, -YY + .25))
box((GX1 + GHX0) / 2, -YY + .25, 0, GHX0 - GX1, .5, FENCE_H + .2, white)                     # 铁艺门右边的门墩（接到门楼）
box((GX1 + GHX0) / 2, -YY + .25, FENCE_H + .2, GHX0 - GX1 + .12, .62, .1, trim)
# 铁艺门：两扇，顶上一道拱
GF2 = Face((GX0, -YY + .25), (GX1, -YY + .25))
for s_ in (0, 1):
    u0 = .05 + s_ * GF2.L / 2; u1 = u0 + GF2.L / 2 - .1; w = u1 - u0
    GF2.box((u0 + u1) / 2, .1, w, .06, .08, trim)
    GF2.box((u0 + u1) / 2, 1.3, w, .06, .08, trim)
    for j in range(6): GF2.box(u0 + w * (j + .5) / 6, .1, .045, .045, 1.25, trim)
pts = arc(GF2.L / 2, 1.38, GF2.L / 2 - .05, .55, math.pi, 0, 8)
for (ua, za), (ub, zb) in zip(pts, pts[1:]):
    a = GF2.at(ua, 0); b = GF2.at(ub, 0); bar((a.x, a.y, za), (b.x, b.y, zb), .07, .07, trim)

# ---------------------------------------------------------------- 灌木、花、大树
def shrub(x, y, r=.55, flowers=0, m=None):
    sph(x, y, r * .8, r, m or bush, seg=8, sz=.95)
    for k in range(flowers):
        a = k * 2.4 + x; sph(x + math.cos(a) * r * .5, y + math.sin(a) * r * .5, r * 1.55, .17, flower, seg=6)
import random
rnd = random.Random(9)
# 沿围墙里侧一圈
for x in [-10.6 + k * 1.3 for k in range(13)]:
    if x < GX0 - .9: shrub(x, -YY + 1.4, .6 + rnd.random() * .15, flowers=2 if k % 4 == 1 else 0, m=(bush, bush2)[k % 2])
for k, y in enumerate([-9.2 + k * 1.4 for k in range(14)]):
    shrub(-YX + 1.4, y, .6 + rnd.random() * .15, m=(bush, bush2)[k % 2])
for x in [-9.8 + k * 1.6 for k in range(8)]:
    shrub(x, YY - 1.4, .6, m=bush2)
# 楼前花丛（台阶两侧），带粉花
for x, fl in ((HXC - 5.0, 4), (HXC - 3.3, 3), (HXC + 3.3, 3), (HXC + 5.0, 4), (HXC - 6.6, 2), (HXC + 6.4, 2)):
    shrub(x, HY0 - 1.0, .7, flowers=fl)
for y in (-.5, 1.5, 3.5, 5.5):                                     # 楼右侧一排矮灌木
    shrub(HX1 + 1.3, y, .5, m=bush2)
# 大树（右后）：树干 + 两根分杈 + 三个绿球
tx, ty = 9.0, 6.0
cyl(tx, ty, 0, .38, 3.2, trunk, seg=8, r2=.28)
bar((tx, ty, 2.6), (tx - 1.1, ty + .3, 4.2), .3, .3, trunk)
bar((tx, ty, 2.8), (tx + 1.0, ty - .4, 4.3), .28, .28, trunk)
sph(tx, ty, 5.8, 2.1, leaf, seg=14)
sph(tx - 1.6, ty + .4, 4.5, 1.5, leaf, seg=12)
sph(tx + 1.5, ty - .5, 4.6, 1.5, leaf, seg=12)

lib.finish('res_r09', bevel=.05, res=(1500, 1100))

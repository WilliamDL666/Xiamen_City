# 居民楼 R08 · 中西合璧番仔楼（三层）：中山路背街、鼓浪屿、华侨老宅里的那种
# 依据：
#   1. 没有实景照片入库；尺寸按 README_居民楼.md：占地 16 × 12，三层 · 层高 4.0，加女儿墙、山花
#   2. 提示词（居民楼生图提示词.md R08）：红色清水砖墙、每层一排白色连续拱券外廊 + 宝瓶栏杆、白石隅石、平顶四周宝瓶栏杆女儿墙、
#      正中弧形白山花 + 小圆窗、绿色木百叶窗
#   3. 生成参考图 R08 正面 / 背面：正面 5 跨拱廊，右侧（+X）4 跨拱廊、顶上也有山花（街角楼两面临街），左侧和背面是砖墙开单窗
# 坐标：Blender，正面朝 -Y；X ∈ [-8, 8]，Y ∈ [-6, 6]；外廊进深 LD，正面一条、右侧一条，转角相通
# 刻意不同：
#   · 侧面参考图一层只开一扇窗，12 米进深显得太空，统一成每层两扇（背面每层四扇）
#   · 拱廊里的门窗统一成「一跨一樘绿百叶落地窗」，首层正中一樘双扇大门；百叶用几道横条表示，不逐片做
#   · 宝瓶栏杆的瓶身用 5 边形车削，柱头、涡卷简化成方块
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, ring, prism, mat, P
from mathutils import Vector

lib.reset()

# ---------------------------------------------------------------- 参数（米）
W, D = 16.0, 12.0
HX, HY = W / 2, D / 2
NF, FH = 3, 4.0                   # 层数、层高
PL = .35                          # 勒脚 / 首层地坪
LD = 1.2                          # 外廊进深
NB_F, NB_S = 5, 4                 # 正面 / 右侧拱跨数
PW = .75                          # 拱间墩宽
TOP = PL + NF * FH                # 12.35 檐口
PAR = 1.15                        # 女儿墙高

brick = bevel(mat('brick_r08', '#c95a43', .85), .04)
brick0 = bevel(mat('brick0_r08', '#c95a43', .85), 0)              # 同色不倒角：拱肩（带弧线，多）
white = mat('white_r08', '#f4e3cd', .6)                            # 大件白（檐口、墩子，带倒角）
trim = bevel(mat('trim_r08', '#f4e3cd', .6), 0)                    # 同色不倒角：拱圈、线脚、栏杆、隅石、窗套
shut = bevel(mat('shutter_r08', '#3d6e48', .6), 0)                 # 绿色木百叶
shut_dk = bevel(mat('shutterdk_r08', '#2a4f33', .65), 0)           # 百叶横条 / 缝
roofm = mat('roof_r08', '#c9644c', .85)                            # 平顶红地砖
floor_m = bevel(mat('floor_r08', '#d98f70', .8), 0)                # 外廊地面
glassm = bevel(lib.glass('glass_r08', '#7fa9c2'), 0)


class Face:
    """一面墙的局部坐标：u 沿墙、out 往外法线、z 向上"""
    def __init__(s, p0, p1):
        s.p0 = Vector(p0); p1 = Vector(p1); s.L = (p1 - s.p0).length; s.t = (p1 - s.p0) / s.L
        s.n = Vector((s.t.y, -s.t.x)); s.rz = math.atan2(s.t.y, s.t.x)
    def at(s, u, out=0.0): return s.p0 + s.t * u + s.n * out
    def box(s, u, z, w, d, h, m, out=0.0):
        c = s.at(u, out + d / 2); box(c.x, c.y, z, w, d, h, m, s.rz)
    def prism(s, poly, o0, o1, m):
        """墙面内的 (u, z) 多边形，沿法线从 o0 挤到 o1"""
        bm = lib.bm_of(m); n = len(poly)
        A = [bm.verts.new((*s.at(u, o0), z)) for u, z in poly]; B = [bm.verts.new((*s.at(u, o1), z)) for u, z in poly]
        for i in range(n):
            j = (i + 1) % n; bm.faces.new((A[i], A[j], B[j], B[i]))
        bm.faces.new(A[::-1]); bm.faces.new(B)


def fdisc(F, u, z, r, o0, o1, m, seg=16):
    """贴墙的圆盘 / 圆柱：轴沿墙面法线，从 out=o0 长到 o1"""
    b = F.at(u, o0); cyl(b.x, b.y, z, r, o1 - o0, m, seg=seg, axis='X', rot=math.atan2(F.n.y, F.n.x))


def arc(uc, zc, r, a0, a1, n):
    return [(uc + math.cos(a0 + (a1 - a0) * k / n) * r, zc + math.sin(a0 + (a1 - a0) * k / n) * r) for k in range(n + 1)]


def baluster(p, z, h, m=trim, seg=4):
    """宝瓶：4 边形车削（远看就是方宝瓶）（底细、肚大、颈细、顶稍大），上下靠扶手和底座封口"""
    bm = lib.bm_of(m); prof = ((.06, 0), (.1, .3), (.045, .66), (.07, 1.0)); rings = []
    for r, f in prof:
        rings.append([bm.verts.new((p.x + math.cos((k + .5) / seg * math.tau) * r * 1.2, p.y + math.sin((k + .5) / seg * math.tau) * r * 1.2, z + f * h)) for k in range(seg)])
    for a, b in zip(rings, rings[1:]):
        for k in range(seg):
            k2 = (k + 1) % seg; bm.faces.new((a[k], a[k2], b[k2], b[k]))


def balustrade(F, u0, u1, z, h=1.0, out=0.0, d=.26, step=.34, posts=False):
    """一段宝瓶栏杆：底座 + 扶手 + 一排宝瓶"""
    w = u1 - u0
    F.box((u0 + u1) / 2, z, w, d, .14, trim, out)
    F.box((u0 + u1) / 2, z + h - .14, w + .04, d + .06, .14, trim, out - .03)
    n = max(1, int(w / step))
    for k in range(n):
        baluster(F.at(u0 + w * (k + .5) / n, out + d / 2), z + .14, h - .28)


def shutter_window(F, u, z, w=1.3, h=2.5, out=0.0, door=False, hood=True):
    """绿百叶窗：白窗套 + 两扇绿百叶（中缝 + 几道横条）+ 窗台、窗楣"""
    F.box(u, z, w, .08, h, shut, out)
    F.box(u, z, .05, .1, h, shut_dk, out)                                           # 中缝
    for k in range(1, 4):                                                           # 百叶横条
        F.box(u, z + h * k / 4, w - .1, .11, .05, shut_dk, out)
    for s_ in (-1, 1): F.box(u + s_ * (w / 2 + .09), z - .05, .18, .14, h + .1, trim, out)   # 窗套两边
    F.box(u, z + h + .05, w + .36, .16, .16, trim, out)                             # 窗套顶
    if not door: F.box(u, z - .18, w + .5, .22, .14, trim, out)                     # 窗台
    if hood:
        F.box(u, z + h + .21, w + .7, .3, .14, trim, out)                           # 窗楣
        F.box(u, z + h - .1, .26, .2, .36, trim, out)                               # 拱心石


# ---------------------------------------------------------------- 主体：砖墙芯（扣掉正面、右侧外廊）
CX1 = HX - LD; CY0 = -HY + LD
box((-HX + CX1) / 2, (CY0 + HY) / 2, 0, CX1 + HX, HY - CY0, TOP, brick)
ring(lib.offset([(-HX, -HY), (HX, -HY), (HX, HY), (-HX, HY)], .1), lib.offset([(-HX, -HY), (HX, -HY), (HX, HY), (-HX, HY)], -.3), 0, PL, white)   # 勒脚
# 外廊地面 + 各层楼板（外廊里）
for k in range(NF):
    z = PL + k * FH
    box(0, (-HY + CY0) / 2, z - .3, W - .1, LD, .3, floor_m)                        # 正面一条
    box((CX1 + HX) / 2, (CY0 + HY) / 2, z - .3, LD, HY - CY0 - .1, .3, floor_m)      # 右侧一条
    if k > 0:
        box(0, (-HY + CY0) / 2, z - .55, W - .2, LD, .25, trim)                     # 下面一层外廊的白顶棚
        box((CX1 + HX) / 2, (CY0 + HY) / 2, z - .55, LD, HY - CY0 - .2, .25, trim)
box(0, (-HY + CY0) / 2, TOP - .55, W - .2, LD, .25, trim)
box((CX1 + HX) / 2, (CY0 + HY) / 2, TOP - .55, LD, HY - CY0 - .2, .25, trim)
# 外廊两头封墙（左边、后边），开一扇小窗
box(-HX + .17, (-HY + CY0) / 2, 0, .34, LD, TOP, brick)
box((CX1 + HX) / 2, HY - .17, 0, LD, .34, TOP, brick)

# ---------------------------------------------------------------- 拱廊立面（正面、右侧）
def arcade(F, nb, inner):
    """F 是外墙面；nb 跨；inner 是外廊后墙面（开绿百叶落地窗）"""
    bw = F.L / nb
    for k in range(NF):
        zf = PL + k * FH; r = (bw - PW) / 2; zs = zf + 2.15; zt = zf + FH
        for b in range(nb):
            u0, u1 = b * bw, (b + 1) * bw; uc = (u0 + u1) / 2
            # 砖拱肩：一跨一块，下沿挖半圆
            poly = [(u0, zs)] + arc(uc, zs, r, math.pi, 0, 8) + [(u1, zs), (u1, zt), (u0, zt)]
            F.prism(poly, -.36, 0, brick0)
            # 白拱圈（半圆环）+ 拱心石
            ring_ = arc(uc, zs, r + .28, math.pi, 0, 8) + arc(uc, zs, r, 0, math.pi, 8)
            F.prism(ring_, -.05, .07, trim)
            F.box(uc, zs + r - .08, .36, .16, .5, trim)
            # 拱下宝瓶栏杆（首层正中一跨是大门，不做）
            door = (k == 0 and b == nb // 2 and nb % 2 == 1)
            if not door: balustrade(F, u0 + PW / 2, u1 - PW / 2, zf, out=-.3)
            # 外廊后墙：一跨一樘绿百叶落地窗（首层正中是大门）
            iu = inner_u(F, inner, uc)
            if iu is not None:
                if door: shutter_window(inner, iu, zf, w=2.0, h=2.9, door=True)
                else: shutter_window(inner, iu, zf + .05, w=1.7, h=2.55, door=True)
        for b in range(nb + 1):                                                     # 拱间白墩 + 墩头
            u = b * bw; wd = PW + (.3 if b in (0, nb) else 0)
            uu = min(max(u, wd / 2), F.L - wd / 2)
            F.box(uu, zf, wd, .42, zs - zf - .18, trim, -.36)
            F.box(uu, zs - .2, wd + .16, .5, .2, trim, -.4)


def inner_u(F, inner, uc):
    """外墙面上 u=uc 的点投到后墙面上的 u（落在后墙范围外就不开窗）"""
    p = F.at(uc); iu = (p - inner.p0).dot(inner.t)
    return iu if .9 < iu < inner.L - .9 else None


FF = Face((-HX, -HY), (HX, -HY))                                  # 正面（外法线 -Y）
FI = Face((-HX, CY0), (CX1, CY0))                                 # 正面外廊后墙
FS = Face((HX, -HY), (HX, HY))                                    # 右侧（外法线 +X）
FSI = Face((CX1, CY0), (CX1, HY))                                 # 右侧外廊后墙
arcade(FF, NB_F, FI)
arcade(FS, NB_S, FSI)
for k in range(2):                                                # 正门台阶
    FF.box(W / 2, 0, 2.6 - k * .3, .3, .24 - k * .12, white, out=.3 * k)

# 层间白线脚、檐口
RECT = [(-HX, -HY), (HX, -HY), (HX, HY), (-HX, HY)]
for k in range(1, NF):
    z = PL + k * FH
    ring(lib.offset(RECT, .14), lib.offset(RECT, -.36), z - .3, z, trim)
ring(lib.offset(RECT, .3), lib.offset(RECT, -.36), TOP - .3, TOP, white)                # 檐口两层
ring(lib.offset(RECT, .45), lib.offset(RECT, -.36), TOP, TOP + .22, white)
box(0, 0, TOP - .3, W - .6, D - .6, .45, roofm)                                         # 平顶红地砖
for k in range(1, 8):                                                                   # 地砖分缝
    box(-HX + k * W / 8, 0, TOP + .15, .05, D - .8, .02, trim)

# ---------------------------------------------------------------- 隅石：四个角一上一下长短交错的白石块
def quoins(x, y, sx, sy, z0, z1):
    """角点 (x, y)，sx / sy 是两面墙往里的方向（±1）"""
    n = int((z1 - z0) / .55)
    for k in range(n):
        la, lb = (.95, .55) if k % 2 == 0 else (.55, .95)
        xa, xb = sorted((x - sx * .08, x + sx * la)); ya, yb = sorted((y - sy * .08, y + sy * lb))
        box((xa + xb) / 2, (ya + yb) / 2, z0 + k * .55 + .04, xb - xa, yb - ya, .47, trim)
quoins(-HX, -HY, 1, 1, PL, TOP - .35)
quoins(HX, -HY, -1, 1, PL, TOP - .35)
quoins(HX, HY, -1, -1, PL, TOP - .35)
quoins(-HX, HY, 1, -1, PL, TOP - .35)

# ---------------------------------------------------------------- 左侧、背面：砖墙上开绿百叶窗
FL = Face((-HX, HY), (-HX, -HY))                                  # 左侧（外法线 -X）
FB = Face((HX, HY), (-HX, HY))                                    # 背面（外法线 +Y）
for k in range(NF):
    zf = PL + k * FH + .85
    for f in (.36, .72):
        shutter_window(FL, FL.L * f, zf, w=1.15, h=2.2)
    for f in (.14, .38, .62, .86):
        shutter_window(FB, FB.L * f, zf, w=1.15, h=2.2)

# ---------------------------------------------------------------- 女儿墙：宝瓶栏杆 + 方墩 + 角上白球
PZ = TOP + .22
def parapet(F, piers, gap=None):
    """gap = (u0, u1)：山花占住的一段，不做栏杆和墩"""
    if gap: piers = sorted([u for u in piers if not gap[0] <= u <= gap[1]] + list(gap))
    for a, b in zip(piers, piers[1:]):
        if gap and a >= gap[0] and b <= gap[1]: continue
        balustrade(F, a + .3, b - .3, PZ, h=PAR - .1, out=-.4, d=.3, step=.42)
    for u in piers:
        corner = u in (0, F.L)
        uu = min(max(u, .4), F.L - .4)
        F.box(uu, PZ, .8 if corner else .62, .62, PAR + (.2 if corner else 0), white, -.62)
        F.box(uu, PZ + PAR + (.2 if corner else 0), .95 if corner else .76, .76, .14, trim, -.69)
        if corner:
            c = F.at(uu, -.31); cyl(c.x, c.y, PZ + PAR + .34, .16, .14, trim, seg=8)
            sph(c.x, c.y, PZ + PAR + .66, .3, trim, seg=10)
PED_F, PED_S = 2.9, 2.35                                          # 山花半宽（正面 / 右侧）
parapet(FF, [k * W / NB_F for k in range(NB_F + 1)], (W / 2 - PED_F - .3, W / 2 + PED_F + .3))
parapet(FS, [k * D / NB_S for k in range(NB_S + 1)], (D / 2 - PED_S - .3, D / 2 + PED_S + .3))
parapet(FB, [0, W / 3, 2 * W / 3, W])
parapet(FL, [0, D / 2, D])

# ---------------------------------------------------------------- 山花：弧形白山花 + 两侧涡卷 + 小圆窗（正面、右侧各一）
def pediment(F, hw):
    """巴洛克弧形山花：两肩内凹的弧线收到中间一个高起的半圆拱，肩上一对涡卷，正中小圆窗，顶上一个小方台"""
    uc = F.L / 2; z0 = PZ; ci = .52 * hw; zs = z0 + 1.25; hh = .9 + .25 * hw
    half = [(-hw, z0), (-hw, z0 + .55)]
    for k in range(1, 7):                                                           # 内凹肩线（四分之一椭圆）
        a = -math.pi / 2 + k / 6 * math.pi / 2
        half.append((-hw + math.cos(a) * (hw - ci), zs + math.sin(a) * (zs - z0 - .55)))
    top = [(-math.cos(k / 12 * math.pi) * ci, zs + math.sin(k / 12 * math.pi) * hh) for k in range(1, 12)]
    right = [(-u, z) for u, z in half[::-1]]
    outline = half + top + right                                                    # 从左下角绕到右下角
    F.prism([(uc + u, z) for u, z in outline], -.55, -.05, trim)
    for (u1, z1), (u2, z2) in zip(outline[1:], outline[2:-1]):                       # 外沿一道凸线
        p = F.at(uc + u1, -.27); q = F.at(uc + u2, -.27)
        bar((p.x, p.y, z1 + .02), (q.x, q.y, z2 + .02), .22, .62, trim, up=(F.n.x, F.n.y, 0))
    F.box(uc, zs + hh - .05, .8, .5, .5, trim, -.5)                                 # 顶上小方台
    F.box(uc, zs + hh + .42, 1.0, .6, .14, trim, -.55)
    for s_ in (-1, 1):                                                              # 肩上涡卷：大圆盘 + 里面一圈小圆
        fdisc(F, uc + s_ * (hw - .35), z0 + .75, .42, -.55, .02, trim, seg=12)
        fdisc(F, uc + s_ * (hw - .35), z0 + .75, .2, .02, .1, white, seg=8)
        fdisc(F, uc + s_ * ci, zs + .05, .22, -.5, .04, trim, seg=8)
    # 小圆窗：白圆框 + 玻璃 + 十字窗棂
    zc = zs + .2
    fdisc(F, uc, zc, .62, -.05, .1, trim)
    fdisc(F, uc, zc, .44, .1, .12, glassm)
    F.box(uc, zc - .44, .09, .06, .88, shut, .1)
    F.box(uc, zc - .045, .88, .06, .09, shut, .1)
pediment(FF, PED_F)
pediment(FS, PED_S)

lib.finish('res_r08', bevel=.05, res=(1100, 1250), elev=22)

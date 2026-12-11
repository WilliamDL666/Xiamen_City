# 建南大会堂外观（生图建模 2026-12-11，厦大精修第 ① 批）
# 依据：维基共享资源实景照片（正面：中间五层塔楼 + 三重绿琉璃歇山顶、两边四层翼楼各一个山花朝前的歇山顶、底层八根白石柱的柱廊、
#   门前一段台阶；侧面：塔楼后面是橙红瓦两坡顶的大礼堂、一排两层高的拱窗）+ OSM 560033573 占地（和 Esri 卫星图对过，差 2 米内）
# 用法：blender -b -P tools/v2/bld/xmu/b_jiannan.py [-- norender]  → assets/xmu/jn_hall.glb、docs/img/xmu/jn_hall_front.png
# 坐标：原点 = 占地外框中心、地面；正面（朝上弦场）朝 -Y。室内（门厅、观众厅、舞台）在 v2/xmu_jiannan.js 里按同一套尺寸搭
#   门厅：地坪 1.5，x ±20.6、y −30.4（柱廊后墙）～ −16.3；观众厅：x ±21.2、y −16.3～17.5；舞台口在 y = 17.5（x ±10、高到 10.5）
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, C, wall, windows, band, pilasters, column, balustrade, steps, roof_xieshan, roof_gable, lib
from lib import box, bar, cyl, prism, mat

lib.reset()
lib.OUT_GLB = os.path.join(lib.ROOT, 'assets', 'xmu'); lib.OUT_IMG = os.path.join(lib.ROOT, 'docs', 'img', 'xmu')
G, G2, ST, GL = m('granite'), m('granite2'), m('stone'), m('glass')
GR, GR2, TI, TI2, BR = m('green', .55), m('green2', .55), m('tile'), m('tile2'), m('brick')
SOF = mat('jg_soffit', '#8f8676', .9)
for k in (ST, GL, GR2, TI2, SOF, BR): lib.bevel(k, 0)

PZ = 1.5                       # 台基 / 门厅地坪
Y0, Y1 = -33.8, -16.3          # 前楼（塔楼 + 翼楼）
AX, AY1 = 21.2, 17.5           # 观众厅半宽、舞台口
SX, SY1 = 24.8, 27.1           # 舞台楼
TW, TY1 = 8.0, -21.5           # 塔楼半宽、进深
MX = 20.6                      # 翼楼外侧
OX, OY0 = 25.8, -29.4          # 两头矮楼
PX, PY = 11.0, -30.4           # 柱廊半宽、门厅前墙

# ---------------- 台基（前楼底下实心；观众厅、舞台楼的地坪在室内另做，墙身直接落地）
prism([(-MX, Y0), (MX, Y0), (MX, OY0), (OX, OY0), (OX, Y1), (-OX, Y1), (-OX, OY0), (-MX, OY0)], 0, PZ, G2)
steps(0, Y0, PX * 2 + 1.0, 6, PZ / 6, .5, 0, G2)                      # 门前六级台阶（往上弦场那边下去）
for sx in (-1, 1): box(sx * (PX + .9), Y0 - 1.5, 0, .9, 3.0, PZ + .5, G2)   # 台阶两边的垂带石

# ---------------- 一层（门厅，空心）z PZ..8
Z1 = 8.0
segs = []
def W(p0, p1, z0=PZ, z1=Z1, t=.5, gaps=()):
    """带门洞的墙：gaps = [(沿墙位置中心, 宽, 高)]"""
    import mathutils
    a, b = mathutils.Vector(p0), mathutils.Vector(p1); L = (b - a).length; u = (b - a) / L
    cuts = sorted(gaps); s = 0
    for c, w, h in cuts:
        if c - w / 2 > s: wall(tuple(a + u * s), tuple(a + u * (c - w / 2)), z0, z1, G, t)
        wall(tuple(a + u * (c - w / 2)), tuple(a + u * (c + w / 2)), z0 + h, z1, G, t)     # 门楣以上
        q = a + u * c; nrm = mathutils.Vector((u.y, -u.x))
        for sx in (-1, 1):            # 白石门套
            e = q + u * (sx * (w / 2 + .15)) + nrm * .05
            box(e.x, e.y, z0, .3, t + .2, h + .3, ST, rz=math.atan2(u.y, u.x))
        e = q + nrm * .05; box(e.x, e.y, z0 + h, w + .6, t + .2, .35, ST, rz=math.atan2(u.y, u.x))
        s = c + w / 2
    if s < L: wall(tuple(a + u * s), tuple(b), z0, z1, G, t)
# 柱廊后墙（三樘门）
W((-PX, PY), (PX, PY), gaps=[(PX - 6, 2.2, 3.4), (PX, 3.2, 4.2), (PX + 6, 2.2, 3.4)])
for sx in (-1, 1):
    W((sx * PX, Y0), (sx * PX, PY)) if sx < 0 else W((sx * PX, PY), (sx * PX, Y0))      # 柱廊两头的短墙（朝里）
    # 柱廊两边一层的正面墙（窗两排）
    a, b = ((-MX, Y0), (-PX, Y0)) if sx < 0 else ((PX, Y0), (MX, Y0))
    W(a, b); windows(a, b, PZ, 3.2, 2, 3, ww=1.2, wh=2.0, sill=.8)
W((MX, Y0), (MX, Y1)); W((-MX, Y1), (-MX, Y0))
# 门厅后墙 = 观众厅前墙（两樘门对着两条纵走道），一直砌到观众厅屋檐
W((AX, Y1), (-AX, Y1), z1=15.5, gaps=[(AX - 13, 2.4, 3.0), (AX + 13, 2.4, 3.0)])
# 柱廊：八根白石柱 + 额枋
for i in range(8): column(-10.5 + 3 * i, Y0 + .5, PZ, Z1 - PZ, r=.45)
box(0, Y0 + .5, Z1 - .1, PX * 2 + 1.2, 1.3, 1.0, ST)
band((-MX, Y0), (MX, Y0), Z1 + .9, ST, h=.35, out=.3)
band((-MX, Y0), (MX, Y0), Z1 + .9 + 2.9 - .05, BR, h=.3, out=.14)                 # 楼上两层之间的红砖腰线

# ---------------- 楼上（实心体块）
UP = 15.0                    # 翼楼檐口
TZ = 25.0                    # 塔楼檐口（五层，照片里明显高出两翼）
box(0, (Y0 + Y1) / 2, Z1, MX * 2, Y1 - Y0, UP - Z1, G)               # 两翼 + 塔楼后半截到 15 米
box(0, (Y0 + TY1) / 2, UP, TW * 2, TY1 - Y0, TZ - UP, G)             # 塔楼 15～25
for sx in (-1, 1):
    box(sx * (MX + OX) / 2, (OY0 + Y1) / 2, 0, OX - MX, Y1 - OY0, 9.0, G)   # 两头矮楼
# 正面窗：塔楼四层（顶层拱窗），翼楼两层
windows((-TW, Y0), (TW, Y0), Z1 + .9, 3.15, 5, 5, ww=1.3, wh=2.0, arch_top=True, sill=.7)
for sx in (-1, 1):
    a, b = ((-MX, Y0), (-TW, Y0)) if sx < 0 else ((TW, Y0), (MX, Y0))
    windows(a, b, Z1 + .9, 2.9, 2, 4, ww=1.25, wh=1.9, sill=.6)
    pilasters(a, b, Z1 + .9, UP - .3, 1, ST, w=.7, out=.25)
    # 矮楼正面、侧面
    a, b = ((-OX, OY0), (-MX, OY0)) if sx < 0 else ((MX, OY0), (OX, OY0))
    windows(a, b, PZ, 3.4, 2, 2, ww=1.2, wh=2.0, sill=.8)
    a, b = ((-OX, Y1), (-OX, OY0)) if sx < 0 else ((OX, OY0), (OX, Y1))
    windows(a, b, PZ, 3.4, 2, 4, ww=1.2, wh=2.0, sill=.8)
    band(a, b, 9.0, ST, h=.35, out=.25)
    # 矮楼平顶栏杆
    balustrade((sx * MX, OY0 + .3), (sx * (OX - .3), OY0 + .3), 9.0)
    balustrade((sx * (OX - .3), OY0 + .3), (sx * (OX - .3), Y1), 9.0)
    # 塔楼侧面窗、翼楼侧面窗
    a, b = ((-TW, TY1), (-TW, Y0)) if sx < 0 else ((TW, Y0), (TW, TY1))
    windows(a, b, 18.7, 2.9, 2, 3, ww=1.2, wh=1.8, arch_top=True, sill=.6)
    a, b = ((-MX, Y1), (-MX, Y0)) if sx < 0 else ((MX, Y0), (MX, Y1))
    windows(a, b, Z1 + .9, 2.9, 2, 5, ww=1.2, wh=1.9, sill=.6)
    a2 = (a[0], Y0) if sx < 0 else (b[0], Y0)            # 一层侧面只有矮楼前面露出的 4.4 米
    windows((sx * MX, OY0), (sx * MX, Y0), PZ, 3.2, 2, 1, ww=1.1, wh=1.9, sill=.8) if sx < 0 else windows((MX, Y0), (MX, OY0), PZ, 3.2, 2, 1, ww=1.1, wh=1.9, sill=.8)
band((-TW, Y0), (TW, Y0), UP, ST, h=.3, out=.25)
# 腰檐：塔楼正面、两侧一圈绿琉璃单坡檐（照片：塔楼中段一道出挑的檐）
def pent(p0, p1, z, out=1.6, drop=1.0, mt=GR):
    import mathutils
    a, b = mathutils.Vector((*p0, 0)), mathutils.Vector((*p1, 0)); u = (b - a).normalized(); n = mathutils.Vector((u.y, -u.x, 0))
    bm = lib.bm_of(mt)
    q = [a + mathutils.Vector((0, 0, z)), b + mathutils.Vector((0, 0, z)), b + n * out + mathutils.Vector((0, 0, z - drop)), a + n * out + mathutils.Vector((0, 0, z - drop))]
    vs = [bm.verts.new(tuple(p)) for p in q]; bm.faces.new(vs)
    bar(tuple(q[3]), tuple(q[2]), .3, .3, GR2)
pent((-TW - 1.2, Y0), (TW + 1.2, Y0), 18.6, out=1.8, drop=1.1)
for sx in (-1, 1):
    a, b = ((-TW, TY1), (-TW, Y0 - .1)) if sx < 0 else ((TW, Y0 - .1), (TW, TY1))
    pent(a, b, 18.6, out=1.6, drop=1.0)

# ---------------- 屋顶：塔楼大歇山（山花朝前）+ 两翼歇山（山花朝前）
roof_xieshan(0, (Y0 + TY1) / 2, TW * 2, TY1 - Y0, TZ, 7.5, GR, GR2, BR, ov=1.4, lift=1.0, axis='y', soffit=SOF)
for sx in (-1, 1):
    roof_xieshan(sx * (MX + TW) / 2, (Y0 + Y1) / 2, MX - TW, Y1 - Y0, UP, 5.0, GR, GR2, BR, ov=1.1, lift=.8, axis='y', soffit=SOF)
# 塔楼后半截（y TY1..Y1）的平顶 + 栏杆
balustrade((-TW, TY1 + .2), (TW, TY1 + .2), UP)

# ---------------- 观众厅（橙红瓦两坡顶，一排两层高的拱窗）
AZ = 15.5
for sx in (-1, 1):
    a, b = ((-AX, AY1), (-AX, Y1)) if sx < 0 else ((AX, Y1), (AX, AY1))
    wall(a, b, 0, AZ, G, t=.6)
    windows(a, b, PZ, 4.6, 1, 8, ww=1.6, wh=3.0, sill=1.2)                       # 下排方窗
    windows(a, b, PZ + 6.2, 1, 1, 8, ww=1.8, wh=4.6, arch_top=True, sill=.4)     # 上排高拱窗
    pilasters(a, b, PZ, AZ - .4, 8, G2, w=.8, out=.3)
    band(a, b, PZ, G2, h=.4, out=.3); band(a, b, AZ - .5, ST, h=.5, out=.35)
    band(a, b, PZ + 5.75, BR, h=.4, out=.14)                                    # 红砖腰线（上下两排窗中间）
    box(sx * AX, Y1 + 4.2 * 4, 0, .8, 2.6, PZ, G2)       # 侧门台阶（安全出口）
roof_gable(0, (Y1 + AY1) / 2, AX * 2, AY1 - Y1, AZ, 6.5, TI, G, TI2, ov=.9, axis='y', soffit=SOF)

# ---------------- 舞台楼（更高，两坡顶正脊横向）+ 后面的矮附楼
SZ = 19.0
wall((SX, AY1), (SX, SY1), 0, SZ, G, t=.6); wall((SX, SY1), (-SX, SY1), 0, SZ, G, t=.6); wall((-SX, SY1), (-SX, AY1), 0, SZ, G, t=.6)
# 舞台口那堵墙（朝观众厅那面开大口）
wall((-SX, AY1), (-10, AY1), 0, SZ, G, t=.6); wall((10, AY1), (SX, AY1), 0, SZ, G, t=.6); wall((-10, AY1), (10, AY1), 10.5, SZ, G, t=.6)
for a, b in (((SX, AY1), (SX, SY1)), ((-SX, SY1), (-SX, AY1))):
    windows(a, b, PZ, 4.0, 3, 3, ww=1.2, wh=2.0, sill=1.0)
    band(a, b, SZ - .5, ST, h=.5, out=.35); band(a, b, PZ, G2, h=.4, out=.3)
windows((SX, SY1), (-SX, SY1), PZ, 4.0, 3, 7, ww=1.2, wh=2.0, sill=1.0)
for sx in (-1, 1):       # 舞台楼朝前露出来的两小段
    a, b = ((-SX, AY1), (-AX, AY1)) if sx < 0 else ((AX, AY1), (SX, AY1))
    windows(a, b, PZ, 4.0, 3, 1, ww=1.2, wh=2.0, sill=1.0)
roof_gable(0, (AY1 + SY1) / 2, SX * 2, SY1 - AY1, SZ, 5.0, TI, G, TI2, ov=.9, axis='x', soffit=SOF)
box(0, (SY1 + 33.8) / 2, 0, 13.0, 33.8 - SY1, 9.0, G)
windows((6.5, 33.8), (-6.5, 33.8), PZ, 3.5, 2, 4, ww=1.2, wh=2.0, sill=.8)
balustrade((-6.3, 33.5), (6.3, 33.5), 9.0)

n = jg.finish('jn_hall', elev=22)
json.dump({'c': [292.11, 656.26], 'face': -0.192, 'pz': PZ, '备注': 'OSM 560033573 外框中心；正面朝上弦场'},
          open(os.path.join(lib.OUT_GLB, 'jn_hall.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

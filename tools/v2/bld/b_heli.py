# 轻型观光直升机（生图建模 2026-12-11，总策划：直升机精修，替换 Codex 的方块程序模型）
# 比例参照 AS350 / 贝尔 407 这一级：机身连尾梁约 10.2 米、主旋翼直径约 10.4 米（三片桨）、座舱宽约 1.85 米、滑橇间距 2.2 米
# 外观：白机身 + 橙色腰带（沿用游戏里的配色）、大块气泡玻璃座舱（前挡、顶窗、下视窗、两侧大窗）、细窗框、发动机整流罩、尾梁、平尾、垂尾、尾桨、滑橇
# 舱内：两排座椅、仪表台（发光屏）、操纵杆、地板；环岛游舱内视角从 seat 看出去：两侧是大玻璃，只有细框
# 节点（glTF：机头 +Z、原点在地面机身正下方、Y 朝上）：
#   body        机身（按材质分网格）
#   rotor       主旋翼（原点 = 桨毂，绕本地 Y 转）：三片桨 + 桨毂
#   tail_rotor  尾桨（原点 = 尾桨毂，绕本地 X 转）：两片桨
#   seat        空节点：环岛游乘客的眼睛位置
# 跑法："C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b -P tools/v2/bld/b_heli.py → assets/bld/heli.glb + docs/img/bld/heli_front.png
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh
from mathutils import Vector, Matrix
import lib
from lib import mat, glass, box, cyl, bar, sph

KEY = 'heli'
lib.reset()
WH = mat('h_white', '#f3f1ea', .45)
OR = mat('h_orange', '#d2662b', .45)
DK = mat('h_dark', '#30363a', .6)
MT = mat('h_metal', '#9aa3a8', .35, .4)
GL = mat('h_glass', '#6f93a3', .06, .1, alpha=.32, glass=True)
SEAT = mat('h_seat', '#33424b', .85)
FLOOR = mat('h_floor', '#3a3f43', .9)
SCR = mat('h_screen', '#6fd0ff', .2, 0, 1.2, lit=True)
NR = mat('h_nav_r', '#ff3b30', .3, 0, 1.5, lit=True)
NG = mat('h_nav_g', '#35d07f', .3, 0, 1.5, lit=True)
BL = mat('h_blade', '#2f3438', .5)

# ------------------------------------------------------------------ 机身：一串截面（Blender 里机头朝 -Y）
# (y, 截面中心高 zc, 半宽 a, 上半高 bt, 下半高 bb)
ST = [(-2.32, 1.42, .06, .06, .06), (-2.25, 1.43, .34, .36, .30), (-2.08, 1.48, .60, .58, .48), (-1.8, 1.56, .80, .74, .62), (-1.4, 1.62, .90, .84, .70),
      (-.9, 1.66, .93, .90, .74), (-.3, 1.68, .93, .92, .76), (.3, 1.70, .92, .92, .76), (.85, 1.74, .88, .90, .74), (1.35, 1.86, .74, .80, .62),
      (1.85, 2.02, .50, .58, .40), (2.35, 2.16, .26, .30, .20), (3.6, 2.22, .19, .21, .15), (5.0, 2.27, .145, .16, .12), (6.15, 2.32, .11, .12, .09), (6.3, 2.33, .03, .03, .03)]
N = 32

def ring(y, zc, a, bt, bb):
    pts = []
    for k in range(N):
        t = 2 * math.pi * k / N; c, s = math.cos(t), math.sin(t); e = 2.6 if s < 0 else 2.2
        x = a * math.copysign(abs(c) ** (2 / e), c); z = zc + (bt if s > 0 else bb) * math.copysign(abs(s) ** (2 / e), s)
        pts.append((x, y, z))
    return pts

def face_mat(cx, cy, cz, zc, a):
    up = cz - zc
    # 气泡玻璃：前挡 + 顶窗 + 下视窗（机头前下）；两侧大窗（前门、后门）
    if cy < -1.05 and up > -.05: return GL
    if cy < -1.55 and -.42 < up <= -.05 and abs(cx) < .55: return GL           # 下视窗
    if -1.05 <= cy < .72 and -.12 < up < .62 and abs(cx) > .45: return GL      # 侧窗
    if -1.05 <= cy < .72 and up >= .62 and abs(cx) < .4 and cy < -.5: return GL  # 顶窗前段
    if cy < 1.6 and -.5 < up < -.28: return OR                                 # 橙色腰带
    if cy > 2.2 and -.06 < up < .05: return OR                                 # 尾梁腰线
    return WH

rings = [ring(*s) for s in ST]
bms = {}
def bmm(m): return lib.bm_of(m, 0)
verts_cache = {}
for i in range(len(rings) - 1):
    A, B = rings[i], rings[i + 1]; zc = (ST[i][1] + ST[i + 1][1]) / 2; a = (ST[i][2] + ST[i + 1][2]) / 2
    for k in range(N):
        j = (k + 1) % N; q = [A[k], A[j], B[j], B[k]]
        cx = sum(p[0] for p in q) / 4; cy = sum(p[1] for p in q) / 4; cz = sum(p[2] for p in q) / 4
        m = face_mat(cx, cy, cz, zc, a); bm = bmm(m)
        vs = [bm.verts.new(p) for p in q]
        bm.faces.new(vs if True else vs[::-1])
# 机头尖、尾梁末端封口
for idx, rev in ((0, True), (len(rings) - 1, False)):
    bm = bmm(WH); vs = [bm.verts.new(p) for p in rings[idx]]; bm.faces.new(vs[::-1] if rev else vs)

def hull_at(y):
    for i in range(len(ST) - 1):
        if ST[i][0] <= y <= ST[i + 1][0]:
            t = (y - ST[i][0]) / (ST[i + 1][0] - ST[i][0]); return [ST[i][k] + (ST[i + 1][k] - ST[i][k]) * t for k in range(5)]
    return list(ST[-1])

# 窗框：侧窗前后立柱、上下沿，前挡中间一根竖框（细，舱内看出去不挡视线）
def frame_line(pts, w=.045):
    for p, q_ in zip(pts, pts[1:]): bar(p, q_, w, w, DK)
for sd in (1, -1):
    for y in (-1.05, -.15, .72):
        y0, zc, a, bt, bb = hull_at(y); pts = []
        for k in range(9):
            up = -.12 + (.74 * k / 8); s = max(-1, min(1, up / (bt if up > 0 else bb))); e = 2.2 if up > 0 else 2.6
            x = a * (1 - abs(s) ** e) ** (1 / e) + .01; pts.append((sd * x, y, zc + up))
        frame_line(pts)
    for up in (-.12, .62):
        pts = []
        for k in range(12):
            y = -1.05 + 1.77 * k / 11; y0, zc, a, bt, bb = hull_at(y); s = max(-1, min(1, up / (bt if up > 0 else bb))); e = 2.2 if up > 0 else 2.6
            x = a * (1 - abs(s) ** e) ** (1 / e) + .01; pts.append((sd * x, y, zc + up))
        frame_line(pts)
pts = []
for k in range(10):
    y = -2.25 + 1.2 * k / 9; y0, zc, a, bt, bb = hull_at(y); pts.append((0, y, zc + bt + .01))
frame_line(pts, .05)

# 发动机 / 主减速器整流罩：座舱顶上往后的一个流线包；旋翼轴
for (y, z, w, h, l) in ((.15, 2.52, 1.0, .32, 1.5), (.9, 2.48, .86, .3, 1.1), (1.5, 2.36, .6, .26, .9)):
    lib.bevel(WH, 0); P = lib.bm_of(WH)
    bmesh.ops.create_uvsphere(P, u_segments=20, v_segments=10, radius=1, matrix=Matrix.Translation((0, y, z)) @ Matrix.Diagonal((w / 2, l / 2, h / 2, 1)))
cyl(0, .2, 2.6, .12, .55, MT, 16)                                          # 旋翼轴
box(0, 1.6, 2.36, .5, .25, .1, DK)                                         # 排气口
cyl(0, 1.78, 2.42, .11, .2, DK, 14, axis='Y')
# 平尾、垂尾（上下两片）、尾梁下的小尾橇
box(0, 5.0, 2.26, 2.0, .55, .06, WH)
for sd in (1, -1): box(sd * 1.0, 5.0, 2.12, .05, .5, .32, OR)
P = lib.bm_of(WH)
def fin(pts, x=0, th=.06):
    bm = lib.bm_of(OR); a = [bm.verts.new((x - th / 2, y, z)) for y, z in pts]; b = [bm.verts.new((x + th / 2, y, z)) for y, z in pts]
    bm.faces.new(a[::-1]); bm.faces.new(b)
    for i in range(len(pts)):
        j = (i + 1) % len(pts); bm.faces.new((a[i], a[j], b[j], b[i]))
fin([(5.75, 2.32), (6.3, 2.32), (6.55, 3.25), (6.25, 3.25)])
fin([(5.85, 2.25), (6.3, 2.25), (6.4, 1.75), (6.15, 1.75)])
bar((0, 6.3, 1.78), (0, 6.6, 1.62), .03, .03, DK)
# 滑橇：两根长管，前端上翘；两根横管接机腹
for sd in (1, -1):
    x = sd * 1.1
    bar((x, -1.75, .1), (x, 1.35, .1), .07, .07, DK); bar((x, -1.75, .1), (x, -2.05, .3), .07, .07, DK)
    for y in (-.95, .7):
        y0, zc, a, bt, bb = hull_at(y); bar((x, y, .1), (sd * .55, y, zc - bb + .08), .075, .075, DK)
for y in (-.95, .7):
    y0, zc, a, bt, bb = hull_at(y); bar((-.6, y, zc - bb + .1), (.6, y, zc - bb + .1), .07, .07, DK)
# 航行灯（左红右绿；Blender +X = glTF 左侧）、顶上防撞灯
sph(-.95, -.2, 1.5, .06, NG, 10); sph(.95, -.2, 1.5, .06, NR, 10); sph(0, 1.2, 2.66, .07, NR, 10)
# 舱内：地板、前排两座、后排长椅、仪表台（三块发光屏）、操纵杆
box(0, -.25, .98, 1.5, 2.3, .04, FLOOR)
for sd in (1, -1):
    box(sd * .45, -.55, 1.02, .5, .5, .22, SEAT); box(sd * .45, -.27, 1.24, .5, .12, .62, SEAT); box(sd * .45, -.24, 1.86, .3, .1, .18, SEAT)
box(0, .45, 1.02, 1.5, .5, .22, SEAT); box(0, .72, 1.24, 1.5, .12, .62, SEAT)
box(0, -1.45, 1.05, 1.3, .45, .36, DK); box(0, -1.55, 1.38, 1.1, .3, .06, DK)
for x in (-.36, 0, .36): box(x, -1.36, 1.41, .26, .02, .17, SCR)
bar((.45, -.95, 1.02), (.45, -1.0, 1.42), .035, .035, DK)
lib.bevel(DK, 0); lib.bevel(MT, 0); lib.bevel(OR, 0); lib.bevel(SEAT, .02); lib.bevel(FLOOR, 0); lib.bevel(SCR, 0); lib.bevel(GL, 0)
body = lib.build(default_bevel=0, smooth_angle=40)
eb = bpy.data.objects.new('body', None); bpy.context.scene.collection.objects.link(eb)
for o in body: o.parent = eb; o.name = 'body__' + o.name

# ------------------------------------------------------------------ 主旋翼：三片桨 + 桨毂（几何围着原点建，再整体挪到桨毂位置）
HUB = (0, .2, 3.18)
cyl(0, 0, -.06, .26, .14, MT, 20); cyl(0, 0, .08, .1, .16, DK, 12)
for k in range(3):
    a = 2 * math.pi * k / 3; c, s = math.cos(a), math.sin(a)
    bm = lib.bm_of(BL, 0); R0, R1, ch = .22, 5.2, .3
    pts = [(R0, -ch * .3), (R1, -ch * .38), (R1 + .05, 0), (R1, ch * .5), (R0, ch * .45)]
    top = [bm.verts.new((x * c - y * s, x * s + y * c, .02)) for x, y in pts]; bot = [bm.verts.new((x * c - y * s, x * s + y * c, -.02)) for x, y in pts]
    bm.faces.new(top); bm.faces.new(bot[::-1])
    for i in range(len(pts)):
        j = (i + 1) % len(pts); bm.faces.new((top[i], top[j], bot[j], bot[i]))
    bar((.1 * c, .1 * s, 0), (.32 * c, .32 * s, 0), .09, .06, MT)
rot = lib.build(default_bevel=0)
er = bpy.data.objects.new('rotor', None); bpy.context.scene.collection.objects.link(er); er.location = HUB
for o in rot: o.parent = er; o.name = 'rotor__' + o.name

# ------------------------------------------------------------------ 尾桨（机身左侧，绕横轴转）
TR = (-.16, 6.22, 2.85)
cyl(0, 0, 0, .07, .1, MT, 12, axis='X')
for k in range(2):
    a = math.pi * k; c, s = math.cos(a), math.sin(a)
    bm = lib.bm_of(BL, 0); pts = [(.06, -.06), (.9, -.07), (.92, .07), (.06, .08)]
    A_ = [bm.verts.new((-.02, x * c - y * s, x * s + y * c)) for x, y in pts]; B_ = [bm.verts.new((.02, x * c - y * s, x * s + y * c)) for x, y in pts]
    bm.faces.new(A_); bm.faces.new(B_[::-1])
    for i in range(4):
        j = (i + 1) % 4; bm.faces.new((A_[i], A_[j], B_[j], B_[i]))
tr = lib.build(default_bevel=0)
et = bpy.data.objects.new('tail_rotor', None); bpy.context.scene.collection.objects.link(et); et.location = TR
for o in tr: o.parent = et; o.name = 'tail_rotor__' + o.name

# 乘客眼睛：前排左座（Blender +X = glTF 左；机头 -Y），坐高 1.95
se = bpy.data.objects.new('seat', None); bpy.context.scene.collection.objects.link(se); se.location = (.45, -.45, 1.95)

print('TRIS', lib.tri_count(), flush=True)
fp = lib.export(KEY); print('EXPORTED', fp, flush=True)
if '--norender' not in sys.argv:
    lib.render(KEY, views=('front', 'back'), dist=16, elev=22)

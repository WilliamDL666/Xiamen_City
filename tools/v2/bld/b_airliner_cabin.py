# 客机客舱（生图建模 2026-12-05，总策划：用户要「像正常乘客一样看到飞机里的东西」）→ assets/bld/airliner_cabin.glb
# blender -b -P tools/v2/bld/b_airliner_cabin.py [-- norender]
# 和 airliner.glb 同一个坐标（Blender 机头朝 −Y、+X 是飞机左边、原点 = 主起落架正下方地面），游戏里挂在客机 root 下、登机后才显示
# 照 A320 单通道经济舱：
#   · 机身内衬半径 1.88（外皮 1.97），地板高 2.65（地编廊桥地板量的前门门槛 2.8，差一个小台阶）；地板宽约 3.4、天花约 5.0
#   · 24 排 3+3 座（A B C | 过道 0.5 | D E F，A = 左窗 +X），排距 0.78；座套蓝灰、头枕白巾；扶手、椅腿
#   · 前门在 y = −16.5（两侧），第一排在门后（y = −14.9）；门前面是前厨房（两侧不锈钢柜）和一道海军蓝帘子（拉开一半），再往前是驾驶舱隔板和门
#   · 后面 y 4～6.6 是后厨房 / 洗手间隔间，后隔板
#   · 两侧头顶行李架（一长条，按排分格），行李架下面一条服务面板，每排两盏阅读灯（lit = 1，夜里亮）
#   · 内衬在舷窗那一格挖洞（和外面舷窗一一对上：y 从 −15.2 起每 0.76 一个，翼上两个应急出口那格空着），洞里看得到外面（游戏里登机后把机身外皮改成单面、舷窗外板改半透明）
# 节点：cabin（整个客舱），seats 的位置不放节点（太多），座位坐标在 v2/airliner.js 的 seat(row, col) 里按同样的数算
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib, bpy, bmesh
from mathutils import Vector, Matrix
V = Vector
reset()
R, ZC, FL = 1.88, 3.4, 2.8                        # 内衬半径、机身中心高、地板高（12-05 改 2.8 = 前门门槛 = 地编廊桥地板，门口没有台阶）
DZ = FL - 2.65                                    # 行李架这些原来按地板 2.65 写的高度，整体跟着抬
Y0, Y1 = -18.5, 6.6                               # 客舱前后（驾驶舱隔板、后隔板）
ROWS, PITCH, ROW1 = 24, .78, -14.9
SEATX = [1.41, .95, .49, -.49, -.95, -1.41]        # A～F（A 左窗 +X）
LIN = mat('cab_lining', '#ecebe4', .7, 0, .35); CARP = mat('cab_carpet', '#4a5566', .9, 0, .12)
SEAT = mat('cab_seat', '#6b7584', .85, 0, .08); HEAD = mat('cab_headrest', '#f2f1ec', .8, 0, .25); FRAME = mat('cab_frame', '#3a3d42', .5, .3, .05)
BIN = mat('cab_bin', '#f1f0ea', .55, 0, .3); PSU = mat('cab_psu', '#d4d3cc', .6, 0, .2); LAMP = mat('cab_lamp', '#fff3d6', .3, 0, 1.2, lit=True)
GAL = mat('cab_galley', '#c9ccd0', .35, .6, .15); CUR = mat('cab_curtain', '#2f4f7a', .9, 0, .1); BHD = mat('cab_bulkhead', '#e4e2da', .7, 0, .3)
SIGN = mat('cab_exit_sign', '#3fbf6a', .4, 0, 1.0, lit=True)


def quad(bm, a, b, c, d):
    vs = [bm.verts.new(p) for p in (a, b, c, d)]; bm.faces.new(vs)


# ---------------- 内衬：从地板一侧绕过头顶到另一侧，舷窗那格挖洞 ----------------
th0 = math.asin((FL - ZC) / R)
WZ0, WZ1, WHW = 3.745, 4.175, .15                 # 舷窗（和 b_airliner.py 一样：30 × 43 厘米、中心 3.96、窗下沿在坐着的肩膀高）
wa0, wa1 = math.asin((WZ0 - ZC) / R), math.asin((WZ1 - ZC) / R)
DY0, DY1, DZT = -16.95, -16.05, 4.75             # 左前门门洞（+X 一侧）
da1 = math.asin((DZT - ZC) / R)
angs = sorted(set([th0 + (math.pi - 2 * th0) * k / 30 for k in range(31)] + [wa0, wa1, math.pi - wa1, math.pi - wa0, da1]))
wins = []
y = -15.2
while y < 7.8:
    if not (-6.0 < y < -5.0 or 2.2 < y < 3.2) and Y0 < y < Y1: wins.append(y)
    y += .76
ys = sorted(set([Y0, Y1, DY0, DY1] + [w - WHW for w in wins] + [w + WHW for w in wins]))
P = lambda a, y: V((math.cos(a) * R, y, ZC + math.sin(a) * R))
bm = bm_of(LIN)
for ya, yb in zip(ys, ys[1:]):
    win = any(abs((ya + yb) / 2 - w) < WHW for w in wins); door = DY0 < (ya + yb) / 2 < DY1
    for a0, a1 in zip(angs, angs[1:]):
        am = (a0 + a1) / 2
        if win and (wa0 <= am <= wa1 or math.pi - wa1 <= am <= math.pi - wa0): continue
        if door and am <= da1: continue                                                      # 左前门（+X 侧，从地板到门顶）
        quad(bm, P(a0, ya), P(a1, ya), P(a1, yb), P(a0, yb))
# 地板
hw = math.cos(th0) * R
box(0, (Y0 + Y1) / 2, FL - .05, hw * 2, Y1 - Y0, .05, CARP)
# 隔板：驾驶舱（带门）、后隔板
for yb, door in ((Y0, True), (Y1, False)):
    bm2 = bm_of(BHD); ring = [P(a, yb) for a in angs]
    vs = [bm2.verts.new(p) for p in ring]; f = bm2.faces.new(vs); bmesh.ops.triangulate(bm2, faces=[f])
    if door: box(0, yb + .03, FL, .8, .04, 1.95, GAL)                                       # 驾驶舱门

# 舷窗内框：奶白圆角框（盖住内衬方洞的边，看起来是圆角窗）
BEZ = mat('cab_bezel', '#dedcd3', .6, 0, .3)


def rr(cy, cz, hw, hh, r, n=4):
    pts = []
    for (sy, sz, a0) in ((1, 1, 0), (-1, 1, .5), (-1, -1, 1), (1, -1, 1.5)):
        for k in range(n + 1):
            a = (a0 + k / n * .5) * math.pi; pts.append((cy + sy * (hw - r) + math.cos(a) * r, cz + sz * (hh - r) + math.sin(a) * r))
    return pts


lx = lambda z, off=0.0: math.sqrt(max(0.0, R * R - (z - ZC) ** 2)) - off
bmz = bm_of(BEZ)
for wy in wins:
    for s in (-1, 1):
        o = rr(wy, (WZ0 + WZ1) / 2, WHW + .06, (WZ1 - WZ0) / 2 + .07, .12); i = rr(wy, (WZ0 + WZ1) / 2, WHW, (WZ1 - WZ0) / 2, .075)
        vo = [bmz.verts.new(V((s * lx(z, .012), y, z))) for y, z in o]; vi = [bmz.verts.new(V((s * lx(z, .012), y, z))) for y, z in i]
        n = len(o)
        for k in range(n): bmz.faces.new((vo[k], vo[(k + 1) % n], vi[(k + 1) % n], vi[k]))
# 门槛：门洞里从地板接到机身外皮
box(1.86, (DY0 + DY1) / 2, FL - .05, .36, DY1 - DY0, .05, CARP)

# ---------------- 座椅 ----------------
def seat(x, y):
    """一个座位：y 是座位中心（前沿朝 −Y）"""
    box(x, y, FL + .38, .44, .46, .1, SEAT)                                                  # 坐垫
    bm3 = bm_of(SEAT); b0, b1 = FL + .46, FL + 1.12; yb0, yb1 = y + .2, y + .3                # 靠背（往后仰一点）
    for (xa, xb) in ((x - .22, x + .22),):
        pts = [V((xa, yb0, b0)), V((xb, yb0, b0)), V((xb, yb0 + .12, b1)), V((xa, yb0 + .12, b1)), V((xa, yb1, b0)), V((xb, yb1, b0)), V((xb, yb1 + .1, b1)), V((xa, yb1 + .1, b1))]
        vs = [bm3.verts.new(p) for p in pts]
        for fi in ((0, 1, 2, 3), (5, 4, 7, 6), (4, 0, 3, 7), (1, 5, 6, 2), (3, 2, 6, 7), (4, 5, 1, 0)): bm3.faces.new([vs[i] for i in fi])
    box(x, y + .25, FL + .82, .3, .015, .2, HEAD)                                            # 头枕白巾（挂在靠背前面）
    for s in (-1, 1): box(x + s * .23, y + .02, FL + .5, .04, .42, .05, FRAME)              # 扶手
    box(x, y + .05, FL, .3, .06, .33, FRAME)                                                 # 椅腿


for r in range(ROWS):
    y = ROW1 + r * PITCH
    for x in SEATX: seat(x, y)
# 应急出口标志（翼上两格舷窗空着的位置，两侧墙上）
for ye in (-5.5, 2.7):
    for s in (-1, 1): box(s * 1.66, ye, 4.3, .03, .3, .12, SIGN)

# ---------------- 行李架 + 服务面板 + 阅读灯 ----------------
ya, yb = ROW1 - .5, ROW1 + (ROWS - 1) * PITCH + .5
for s in (-1, 1):
    bm4 = bm_of(BIN)   # 截面：外上贴着内衬、里面一个斜面门
    sec = [(1.66, 4.42 + DZ), (1.05, 4.42 + DZ), (1.0, 4.72 + DZ), (1.3, 4.92 + DZ), (1.5, 4.8 + DZ)]
    v0 = [bm4.verts.new(V((s * x, ya, z))) for x, z in sec]; v1 = [bm4.verts.new(V((s * x, yb, z))) for x, z in sec]
    n = len(sec)
    for i in range(n): bm4.faces.new((v0[i], v0[(i + 1) % n], v1[(i + 1) % n], v1[i]))
    bm4.faces.new(v0[::-1]); bm4.faces.new(v1)
    for r in range(0, ROWS + 1, 2):                                                          # 每两排一格：行李架门上一道浅灰缝
        yy = ROW1 - .5 + r * PITCH
        box(s * 1.04, yy, 4.47 + DZ, .02, .025, .26, PSU)
    box(s * 1.2, (ya + yb) / 2, 4.36 + DZ, .42, yb - ya, .06, PSU)                          # 服务面板
    for r in range(ROWS):
        yy = ROW1 + r * PITCH - .05
        for dx in (.12, -.12): box(s * (1.2 + dx), yy, 4.335 + DZ, .06, .06, .03, LAMP)    # 阅读灯
# 中间天花板灯带
box(0, (ya + yb) / 2, 5.12, .26, yb - ya, .03, LAMP)

# ---------------- 前厨房 + 帘子 ----------------
for s in (-1, 1):
    box(s * 1.15, -17.85, FL, .7, 1.1, 1.9, GAL)                                            # 厨房柜（两侧）
    for k in range(3): box(s * 1.15, -17.29, FL + .4 + k * .5, .66, .02, .02, FRAME)        # 柜门把手横条
box(0, -17.2, FL + 2.02, 3.0, .03, .03, FRAME)                                               # 帘杆
for k in range(9):                                                                            # 帘子：拉开一半，挂在左边（褶）
    x = .3 + k * .14
    box(x, -17.2 + (.04 if k % 2 else -.04), FL + .25, .14, .03, 1.77, CUR)
# ---------------- 后厨房 / 洗手间隔间 ----------------
for s in (-1, 1):
    box(s * 1.05, 5.3, FL, 1.0, 2.4, 2.0, BHD); box(s * .56, 4.4, FL + .2, .02, .55, 1.7, FRAME)   # 隔间 + 门缝

build(0.0)
cab = bpy.data.objects.new('cabin', None); bpy.context.scene.collection.objects.link(cab)
for o in [o for o in bpy.data.objects if o.type == 'MESH' and o.parent is None]:
    o.name = 'cabin__' + o.data.materials[0].name; o.parent = cab
n = tri_count(); fp = export('airliner_cabin')
print('EXPORTED cabin', n, fp, 'wins', len(wins), flush=True)
if 'norender' not in ARGS:
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 900, 600
    lib._world()
    cd = bpy.data.cameras.new('cam'); cd.lens = 18; cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    out = os.path.join(ROOT, 'docs', 'img', '客机客舱'); os.makedirs(out, exist_ok=True)
    for nm, loc, tgt in (('aisle', (0, 4.2, FL + 1.6), (0, -12, FL + 1.1)), ('seat', (.95, -9.3, FL + 1.15), (-.6, -12, FL + 1.0)), ('door', (0, -16.4, FL + 1.6), (0, -10, FL + 1.0))):
        cam.location = loc; cam.rotation_euler = (V(tgt) - V(loc)).to_track_quat('-Z', 'Y').to_euler()
        sc.render.filepath = os.path.join(out, f'_b_{nm}.png'); bpy.ops.render.render(write_still=True)
    print('RENDERED', flush=True)

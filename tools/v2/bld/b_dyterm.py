# 第一码头客运站（鹭江道北头）：两层白色长条楼（约 32×11 米），一楼门窗、二楼一排窗；
# 正中一座三角山墙门廊（两根方柱到二楼窗台上一点、柱顶上二楼小阳台、山墙尖不高过女儿墙）朝马路；屋顶一排红色字块支架（字块和字游戏里另做）。
# 依据：
#   1. 实景照片：无（参考图里没有这栋）
#   2. v2/xmmarks.js 约 1034–1076 行注释（维基共享资源 2021 实景照片）：两层白楼、二楼一排窗、正中三角山墙门廊两根柱子 +
#      二楼小阳台朝马路、屋顶一排红字白底字块（南半边「轮渡公司」、北半边「第一码头」）；尺寸也照那段代码：
#      楼高 8.6、门廊宽 9 伸出 3.2、山墙屋脊高 H+3.4、字块 1.9 米见方、底边离屋面 1.65
#   3. 生成参考图 12（概念）：窗分格、石材勒脚、红色钢支架的样子参考它
# 占地：fp.json 的 dyterm（OSM 矩形）。fp.json 的 face=2.2791 是「背向最近海岸点」算的，和楼的长边不垂直（差约 54°），
#   这里改成照 xmmarks.js 的 pcaRect：正面 = 长边的法线、朝东边马路 → face 写进 assets/bld/dyterm.json
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, prism, ring, offset, wall_windows, mat, glass, P, bm_of, railing
from mathutils import Vector

lib.reset()
FP = json.load(open(os.path.join(os.path.dirname(__file__), 'fp.json'), encoding='utf-8'))['dyterm']
f0 = FP['face']; c0, s0_ = math.cos(f0), math.sin(f0)
WP = [(bx * c0 + (-by) * s0_, -bx * s0_ + (-by) * c0) for bx, by in FP['poly']]     # 回到世界偏移（相对 c）
# 最长边 → 长边方向，法线取朝东（x>0）那边，和 xmmarks.js 一样
e = max(((WP[i], WP[(i + 1) % 4]) for i in range(4)), key=lambda q: math.dist(q[0], q[1]))
ux, uz = e[1][0] - e[0][0], e[1][1] - e[0][1]; l = math.hypot(ux, uz); ux, uz = ux / l, uz / l
nx, nz = -uz, ux
if nx < 0: nx, nz = -nx, -nz
FACE = math.atan2(nx, nz)
cs, sn = math.cos(FACE), math.sin(FACE)
BP = [(dx * cs - dz * sn, -(dx * sn + dz * cs)) for dx, dz in WP]
HL = (max(p[0] for p in BP) - min(p[0] for p in BP)) / 2; HW = (max(p[1] for p in BP) - min(p[1] for p in BP)) / 2
# 南（世界 z 大）在 Blender 的哪一头：xmmarks 里「轮渡公司」在南半边
SOUTH = 1 if (-sn) * 1 > 0 else -1            # 世界 +z 方向在 Blender x 上的分量 = -sin(face)
H = 8.6; FL = 4.3

wallM = mat('wall_dy', '#f4f2ec', .6)
trimM = mat('trim_dy', '#e3e0d8', .55)
plinthM = mat('plinth_dy', '#a9aaa6', .85)
winM = glass('glass_dy', '#7fa9c6', rough=.1, metal=.2)
frameM = bevel(mat('frame_dy', '#8e979d', .45, .3), 0)
redM = bevel(mat('red_dy', '#c0392b', .5, .2), 0)            # 字块支架：红色钢
roofM = mat('roof_dy', '#c4c8ca', .8)
tileM = mat('tile_dy', '#7d8a94', .6)                         # 门廊坡屋面：灰蓝
litM = mat('lit_dy', '#f6deb2', .7, lit=True)
pipeM = bevel(mat('pipe_dy', '#d6d8d6', .5), 0)
spandM = bevel(mat('spandrel_dy', '#d9dadb', .7), 0)          # 窗下墙浅灰带
pilM = bevel(mat('pilaster_dy', '#f8f6f1', .6), 0)                    # 竖向壁柱
graniteM = mat('granite_dy', '#8f918e', .9)                   # 花岗岩勒脚
jointM = bevel(mat('joint_dy', '#6f716e', .9), 0)
copeM = bevel(mat('cope_dy', '#e9e7e1', .5), 0)               # 女儿墙压顶

# ---------------------------------------------------------------- 楼身：四面墙开窗（一楼窗大、二楼一排窗）
x0, x1, y0, y1 = -HL, HL, -HW, HW
prism([(x0 + .5, y0 + .5), (x1 - .5, y0 + .5), (x1 - .5, y1 - .5), (x0 + .5, y1 - .5)], 0, H, litM)
for (p0, p1, cols) in (((x0, y0), (x1, y0), 9), ((x1, y0), (x1, y1), 3), ((x1, y1), (x0, y1), 9), ((x0, y1), (x0, y0), 3)):
    wall_windows(p0, p1, .7, H - .2, cols, 2, wallM, winM, frameM, inset=.3, wf=.62, hf=.56, sill=.22)
    # 窗棂：每扇窗一根竖梃 + 一道横档（和 wall_windows 同一套格子算法）
    P0, P1 = Vector(p0), Vector(p1); L = (P1 - P0).length; t = (P1 - P0) / L; nrm = Vector((t.y, -t.x)); cw, rh = L / cols, (H - .2 - .7) / 2
    for r in range(2):
        zw0 = .7 + r * rh + rh * .44 * .55; zw1 = zw0 + rh * .56
        for c in range(cols):
            um = (c + .5) * cw; q = P0 + t * um - nrm * .2
            bar((q.x, q.y, zw0), (q.x, q.y, zw1), .1, .1, frameM)
            a = P0 + t * (um - cw * .31) - nrm * .2; b = P0 + t * (um + cw * .31) - nrm * .2; zt = zw1 - (zw1 - zw0) * .3
            bar((a.x, a.y, zt), (b.x, b.y, zt), .1, .1, frameM)
        # 窗下墙：一道浅灰带（楼层底到窗台下）
        zb_ = .7 + r * rh; zs = zw0 - .32
        if r == 0: zb_ = 1.0                                       # 一楼从勒脚顶起
        c_ = P0 + t * (L / 2) + nrm * .04
        box(c_.x, c_.y, zb_, L, .12, zs - zb_, spandM, rz=math.atan2(t.y, t.x))
    # 竖向壁柱分格：每个开间之间一根（四角也有），从勒脚顶到檐口，带柱头
    for c in range(cols + 1):
        q = P0 + t * (c * cw) + nrm * .14
        box(q.x, q.y, 1.0, .6, .38, H - .7, pilM, rz=math.atan2(t.y, t.x))
        box(q.x, q.y, H - .55, .8, .5, .3, trimM, rz=math.atan2(t.y, t.x))
# 层间线、勒脚、檐口压顶
rect = [(x0, y0), (x1, y0), (x1, y1), (x0, y1)]
box(0, 0, 0, 2 * HL + .5, 2 * HW + .5, 1.0, graniteM)                         # 首层灰色花岗岩勒脚
ring(offset(rect, .32), offset(rect, -.1), .95, 1.12, plinthM)                # 勒脚顶一道压条
for z in (.33, .66):                                                           # 勒脚石缝
    ring(offset(rect, .26), offset(rect, .2), z - .03, z + .03, jointM)
ring(offset(rect, .18), offset(rect, -.2), FL - .1, FL + .2, trimM)
ring(offset(rect, .1), offset(rect, -.2), H - .2, H + .3, wallM)
ring(offset(rect, .45), offset(rect, -.1), H + .3, H + .7, trimM)
prism(offset(rect, -.2), H + .1, H + .35, roofM)
ring(offset(rect, .1), offset(rect, -.25), H + .7, H + 1.05, wallM)          # 女儿墙
ring(offset(rect, .22), offset(rect, -.37), H + 1.05, H + 1.25, copeM)        # 女儿墙压顶（两边各挑出 0.12）
# 落水管
for x in (x0 + .8, x1 - .8):
    for y in (y0 - .15, y1 + .15): box(x, y, 1.0, .18, .18, H - .7, pipeM)

# ---------------------------------------------------------------- 正中门廊：两根方柱（到二楼窗台上一点）、柱顶上二楼小阳台、阳台上三角山墙 + 坡屋面
# 整个门廊压在主楼檐口线（H+0.3）以下：屋脊 8.8 米，比女儿墙顶（H+1.05）低 0.85 米（照生成参考图 12：山墙尖在檐口下面）
PW, PD = 4.5, 3.2; YF = y0 - PD                    # 门廊前沿
CT = 5.7                                           # 柱顶（二楼窗下沿约 5.5）
ZG = 7.3                                           # 山墙底
yr = 8.8                                           # 坡屋面屋脊（檐口底 8.9、女儿墙顶 9.65）
for s in (-1, 1):
    box(s * (PW - .5), YF + .5, 0, .85, .85, CT, wallM)
    box(s * (PW - .5), YF + .5, 0, 1.15, 1.15, 1.0, plinthM)                  # 柱础
    box(s * (PW - .5), YF + .5, CT - .45, 1.1, 1.1, .45, trimM)               # 柱头
    box(s * (PW - .5), YF + .5, CT + .4, .45, .45, ZG - CT - .4, wallM)       # 阳台角上的短柱，托山墙
box(0, YF + PD / 2 - .1, CT, PW * 2 + .4, PD + .6, .4, wallM)                 # 柱顶横板 = 二楼阳台地面
box(0, YF + PD / 2 - .1, CT - .2, PW * 2 + .6, PD + .8, .2, trimM)
box(0, YF + .15, CT + .4, PW * 2 - 1.6, .2, .82, wallM)                        # 阳台栏板
for s in (-1, 1): box(s * (PW - .25), YF + PD / 2, CT + .4, .2, PD - 1.0, .82, wallM)
box(0, YF + .15, CT + 1.18, PW * 2 - 1.4, .32, .1, trimM)
box(0, YF + PD / 2 - .1, ZG - .35, PW * 2 + .6, PD + .6, .35, trimM)          # 山墙下的檐口梁
# 三角山墙（实心三棱柱）+ 两坡屋面板：只盖门廊伸出的 3.2 米，后端收在女儿墙厚度里（y0+0.2）
zb = ZG
bm = bm_of(wallM)
A = [bm.verts.new(v) for v in ((-PW - .1, YF - .1, zb), (PW + .1, YF - .1, zb), (0, YF - .1, yr - .25))]
Bv = [bm.verts.new(v) for v in ((-PW - .1, y0 + .2, zb), (PW + .1, y0 + .2, zb), (0, y0 + .2, yr - .25))]
bm.faces.new(A); bm.faces.new(list(reversed(Bv)))
for i in range(3):
    j = (i + 1) % 3; bm.faces.new((A[i], A[j], Bv[j], Bv[i]))
for s in (-1, 1):
    a = Vector((s * (PW + .5), YF - .4, zb - .05)); b = Vector((0, YF - .4, yr)); a2 = Vector((s * (PW + .5), y0 + .2, zb - .05)); b2 = Vector((0, y0 + .2, yr))
    bmt = bm_of(tileM); vs = [bmt.verts.new(v) for v in (a, b, b2, a2)]; vs2 = [bmt.verts.new(v - Vector((0, 0, .25))) for v in (a, b, b2, a2)]
    bmt.faces.new(vs); bmt.faces.new(list(reversed(vs2)))
    for i in range(4):
        j = (i + 1) % 4; bmt.faces.new((vs[i], vs[j], vs2[j], vs2[i]))
    bar(a + Vector((0, -.05, -.25)), b + Vector((0, -.05, -.25)), .3, .3, trimM)    # 山花压边
# 门：门廊里一楼一排玻璃门
box(0, y0 - .05, .7, PW * 2 - 2.2, .15, 3.0, winM)
for k in range(5): box(-PW + 1.1 + k * (PW * 2 - 2.2) / 4, y0 - .12, .7, .14, .2, 3.0, frameM)
box(0, y0 - .12, 3.6, PW * 2 - 2.0, .2, .16, frameM)
for k in range(3): box(0, YF - .6 - k * .4, 0, PW * 2 + 1.2 - k * .2, .4 + (2 - k) * .4 + k * .4, .7 - k * .22, plinthM)   # 台阶
for sx_ in (-1, 1):                                                            # 台阶两侧矮墙（花岗岩，带压顶）
    box(sx_ * (PW + 1.0), YF - 1.0, 0, .55, 2.4, .95, graniteM)
    box(sx_ * (PW + 1.0), YF - 1.0, .95, .7, 2.55, .12, plinthM)
for x in (-2, 0, 2): cyl(x, YF + 1.2, CT - .35, .3, .15, litM, seg=10)          # 门廊吸顶灯（夜里亮）

# ---------------------------------------------------------------- 屋顶红色字块支架（两组，各 4 个字位；字块本身游戏里另做）
YB = y0 + 1.2                                       # 字块面所在的 y（离正面墙 1.2 米，同 xmmarks.js）
ZB = H + 1.65                                       # 字块底边
for sg in (SOUTH, -SOUTH):
    a, b = sorted((sg * (PW + 1.2), sg * HL * .9))
    xs = [a + (b - a) * (k + .5) / 4 for k in range(4)]
    xa, xb = a - .2, b + .2
    for zz in (ZB - .05, ZB + 1.9 + .05):                                    # 上下两道横杆
        bar((xa, YB + .2, zz), (xb, YB + .2, zz), .14, .14, redM)
    for x in [xa] + [(xs[k] + xs[k + 1]) / 2 for k in range(3)] + [xb]:
        bar((x, YB + .2, H + .35), (x, YB + .2, ZB + 1.95), .14, .14, redM)  # 立杆
        bar((x, YB + .2, ZB + 1.2), (x, YB + 2.0, H + .35), .1, .1, redM)    # 斜撑往后
        box(x, YB + .6, H + .35, .5, 1.6, .2, plinthM)                        # 底座

lib.finish('dyterm', bevel=.06, res=(1500, 1000))
json.dump({'c': FP['c'], 'face': round(FACE, 4), 'g': FP['g'],
           '备注': 'face 按 xmmarks.js pcaRect 重算（正面 = 长边法线、朝东边马路），不是 fp.json 里的 2.2791。字块位置：y = 正面墙往里 1.2 米，底边 H+1.65=10.25 米；南半边 4 个、北半边 4 个'},
          open(os.path.join(lib.OUT_GLB, 'dyterm.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

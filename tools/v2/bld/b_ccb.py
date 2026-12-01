# 建设银行大厦（鹭江道，176.7 米，天线尖顶约 197 米）
# 依据：实景照片 参考图/09_建设银行大厦（2009 年拍）+ 生成参考图 06（和照片一致）：
#   中间一块粉米色石材板楼（满墙方窗），两侧贴着青蓝玻璃体量；顶上是带肋的拱形屋顶；侧面一根竖筒上一串挑出的圆盘，再往上一根细长尖塔；
#   前面一座椭圆玻璃塔（每层白色横线，顶上一圈白柱廊）；底下三层红褐石材裙楼。
#   注意：v2/xmmarks.js 约 613–700 行老注释写的是「椭圆玻璃塔 + 白色圆鼓」，和照片不一致，这里以照片为准（没有白色圆鼓）。
# 平面：tools/v2/bld/fp.json 的 ccb 占地（+X 那边是一段弧 = 椭圆玻璃塔的位置）；正面 -Y 朝海（fp.json face）。高 176.7，地面 g = 11.93。
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, prism, ring, offset, rrect, ellipse, resample, mat, glass, P, bm_of
from mathutils import Vector

lib.reset()
FP = json.load(open(os.path.join(os.path.dirname(__file__), 'fp.json'), encoding='utf-8'))['ccb']
H = FP['h']; TIP = 197.0; PODH = 16.0; FH = 3.6

teal = glass('ccb_glass', '#62a7b6', rough=.12, metal=.25)               # 青蓝玻璃（玩具风：往浅灰蓝靠，不发黑）
win = glass('ccb_win', '#5c97a8', rough=.15, metal=.25)                  # 石材板楼窗洞后面的玻璃
vault = glass('ccb_vault', '#a9b9c3', rough=.3, metal=.35)                # 拱顶（银灰百叶感）
stone = bevel(mat('ccb_stone', '#dcbca2', .7), 0)                        # 粉米色石材
stone2 = bevel(mat('ccb_stone_trim', '#e8d3bd', .6), 0)                # 线脚、檐口（圈多，不倒角）
pod = mat('ccb_podium', '#b9826a', .7)                                   # 红褐石材裙楼（壁柱，带倒角）
podw = bevel(mat('ccb_podium_wall', '#b07a62', .75), 0)                  # 红褐石材墙（窗下墙、勒脚：圈多，不倒角）
podg = glass('ccb_pod_glass', '#8fbccd', rough=.1, metal=.15)
band = bevel(mat('ccb_band', '#eef1f0', .45), 0)                         # 椭圆塔每层白横线
white = bevel(mat('ccb_white', '#f2f1ec', .45), 0)
rib = bevel(mat('ccb_rib', '#d9dde0', .4, .3), 0)                        # 拱顶肋、圆盘、尖塔（银灰）
steel = mat('ccb_steel', '#c9cfd4', .35, .5)
roofm = mat('ccb_roof', '#b8bec2', .8)
lit = mat('ccb_lit', '#f5dcb0', .7, lit=True)

# ------------------------------------------------------------------ 裙楼（三层，0~16 米）：按真实占地，+X 那段弧形
# 第二轮精修（照片 09 + 生成参考图 06）：红褐石材竖向壁柱一通到顶，壁柱之间是退进去的窗洞（玻璃后退 0.9 米），
#   层间一道石材窗下墙；首层是玻璃店面；顶上一道出挑檐口，底下一圈勒脚
POD = offset(FP['poly'], -.4)
prism(offset(POD, -2.4), 0, 6.0, lit)                                    # 首层店堂暖光
prism(offset(POD, -.9), 0, PODH - .2, podg, cap_top=False)               # 退进去的玻璃（首层店面 + 二三层窗）
prism(offset(POD, -.9), PODH - .2, PODH, podw)
ring(offset(POD, .25), offset(POD, -1.0), 0, .7, podw)                     # 勒脚
ring(offset(POD, .1), offset(POD, -1.0), 6.0, 7.9, podw)                   # 一二层之间窗下墙
ring(offset(POD, .1), offset(POD, -1.0), 10.9, 12.0, podw)                 # 二三层之间窗下墙
ring(offset(POD, .1), offset(POD, -1.0), 14.9, PODH, podw)                 # 三层顶上墙
ring(offset(POD, .7), offset(POD, -.4), PODH, PODH + .7, stone2)          # 出挑檐口
ring(offset(POD, .45), offset(POD, -.4), 6.0, 6.35, stone2)               # 首层顶细线脚
prism(offset(POD, -.4), PODH, PODH + .2, roofm)
for p, t, nrm, s_ in resample(POD, 4.2):                                 # 竖向壁柱（0~16 米通高，比墙面凸 0.4 米）
    rz = math.atan2(t.y, t.x); q = p - nrm * .3
    box(q.x, q.y, 0, 1.3, 1.4, PODH, pod, rz)
    c = p + t * 2.1 - nrm * .85                                           # 窗洞中间一根细竖框
    for z0, z1 in ((7.9, 10.9), (12.0, 14.9)): box(c.x, c.y, z0, .16, .18, z1 - z0, stone2, rz)
# 正门：正面 -Y，两层高石材门套 + 雨棚
for sx in (-10.5, 2.5): box(sx, -23.9, 0, 1.4, 1.6, 12.0, pod)
box(-4, -23.9, 10.6, 14.4, 1.6, 1.4, pod)
box(-4, -26.0, 6.2, 13, 4.6, .6, stone2)                                  # 雨棚
box(-4, -26.0, 6.8, 12.4, 4.0, .15, podg)

# ------------------------------------------------------------------ 中间石材板楼（x -12~2，y -18~18，16 ~ 150 米）：玻璃底 + 石材竖墩 + 每层窗下墙
SX0, SX1, SY0, SY1, STOP = -12.0, 2.0, -18.0, 18.0, 150.0
box((SX0 + SX1) / 2, 0, PODH, SX1 - SX0 - .6, SY1 - SY0 - .6, STOP - PODH, win)
def grid(p0, p1, cols):
    p0, p1 = Vector(p0), Vector(p1); L = (p1 - p0).length; t = (p1 - p0) / L; nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    for i in range(cols + 1):                                            # 竖墩
        c = p0 + t * (L * i / cols) + nrm * .1; w = 1.6 if i in (0, cols) else 1.1
        box(c.x, c.y, PODH, w, .8, STOP - PODH, stone, rz)
    z = PODH
    while z < STOP - .5:                                                 # 窗下墙（窗洞 = 竖墩和窗下墙之间露出的玻璃）
        c = p0 + t * (L / 2) + nrm * .1; box(c.x, c.y, z, L, .8, 1.5, stone, rz); z += FH
for a, b, n in (((SX0, SY0), (SX1, SY0), 4), ((SX1, SY1), (SX0, SY1), 4), ((SX0, SY1), (SX0, SY0), 9), ((SX1, SY0), (SX1, SY1), 9)):
    grid(a, b, n)
ring(rrect((SX0 + SX1) / 2, 0, 7.6, 18.6, .5, 1), rrect((SX0 + SX1) / 2, 0, 6.8, 17.8, .5, 1), STOP - 1.0, STOP, stone2)

# 左侧玻璃翼（x -15~-12，到 120 米）、右后玻璃块（x 2~9，y -8~20，到 160 米）：每层一道浅色横框
for x0, x1, y0, y1, zt in ((-15.0, SX0, -15.0, 15.0, 120.0), (SX1, 9.0, -8.0, 20.0, 160.0)):
    box((x0 + x1) / 2, (y0 + y1) / 2, PODH, x1 - x0, y1 - y0, zt - PODH, teal)
    z = PODH + FH
    while z < zt - 1:
        box((x0 + x1) / 2, (y0 + y1) / 2, z, x1 - x0 + .3, y1 - y0 + .3, .3, band); z += FH
    box((x0 + x1) / 2, (y0 + y1) / 2, zt, x1 - x0 + .6, y1 - y0 + .6, 1.0, stone2)

# ------------------------------------------------------------------ 椭圆玻璃塔（前右，+X 那段弧形占地上）：每层白横线，顶上一圈白柱廊
EC = (8.0, -2.0); EA, EB, ETOP = 9.5, 17.0, 115.0
el = ellipse(EC[0], EC[1], EA, EB, n=32)
prism(el, PODH, ETOP, teal)
eo = ellipse(EC[0], EC[1], EA + .35, EB + .35, n=32); ei = ellipse(EC[0], EC[1], EA - .3, EB - .3, n=32)
z = PODH + FH
while z < ETOP - 1:
    ring(eo, ei, z - .18, z + .18, band); z += FH
ring(ellipse(EC[0], EC[1], EA + .6, EB + .6, n=32), ei, ETOP, ETOP + 1.0, white)
# 顶上一圈白柱廊（第二轮精修）：每根柱子带柱础、柱头，上面一道额枋 + 出挑檐口 + 压顶
for p, t, nrm, s_ in resample(ellipse(EC[0], EC[1], EA - .2, EB - .2, n=32), 3.2):
    cyl(p.x, p.y, ETOP + 1.0, .55, .35, white, seg=10)                    # 柱础
    cyl(p.x, p.y, ETOP + 1.35, .3, 5.0, white, seg=10, r2=.26)            # 柱身（略收分）
    cyl(p.x, p.y, ETOP + 6.35, .26, .3, white, seg=10, r2=.5)             # 柱头（往外喇叭）
    cyl(p.x, p.y, ETOP + 6.65, .55, .25, white, seg=10)
ring(ellipse(EC[0], EC[1], EA + .25, EB + .25, n=32), ellipse(EC[0], EC[1], EA - .8, EB - .8, n=32), ETOP + 6.9, ETOP + 7.9, white)    # 额枋
ring(ellipse(EC[0], EC[1], EA + .9, EB + .9, n=32), ellipse(EC[0], EC[1], EA - .8, EB - .8, n=32), ETOP + 7.9, ETOP + 8.4, white)     # 出挑檐口
ring(ellipse(EC[0], EC[1], EA + .5, EB + .5, n=32), ellipse(EC[0], EC[1], EA - .5, EB - .5, n=32), ETOP + 8.4, ETOP + 9.0, white)     # 压顶
prism(ellipse(EC[0], EC[1], EA - .4, EB - .4, n=32), ETOP + .9, ETOP + 1.1, roofm)

# ------------------------------------------------------------------ 顶：板楼上面两层玻璃 + 带肋的拱形屋顶（前低后高，四分之一圆弧）
CX0, CX1, CY0, CY1 = -12.0, 2.0, -16.0, 16.0
box((CX0 + CX1) / 2, 0, STOP, CX1 - CX0, CY1 - CY0, 7.0, teal)
for xx in (CX0, CX1): box(xx, 0, STOP, .8, CY1 - CY0 + .4, 7.5, stone2)
Z0R, R0 = STOP + 7.0, H - (STOP + 7.0)                                   # 拱：从 157 米起，半径 19.7，前沿在 y = -16
prof = [(CY0 + R0 * (1 - math.cos(a)), Z0R + R0 * math.sin(a)) for a in [math.pi / 2 * i / 10 for i in range(11)]]
prof = [(y, z) for y, z in prof if y <= CY1] + [(CY1, H)]
bm = bm_of(win)
for xx in (CX0, CX1):                                                     # 两端山墙：照片 09 里是玻璃 + 方格窗框（不是实心石材）
    bm.faces.new([bm.verts.new((xx, y, z)) for y, z in [(CY0, Z0R)] + prof[1:] + [(CY1, Z0R)]])
gmul = bevel(mat('ccb_gable_mull', '#e8d3bd', .5), 0)
def y_at(z): return CY0 + R0 * (1 - math.cos(math.asin(min(1.0, (z - Z0R) / R0))))
def z_at(y): return Z0R + R0 * math.sin(math.acos(max(-1.0, min(1.0, 1 - (y - CY0) / R0)))) if y < CY0 + R0 else H
for xx, sg in ((CX0, -1), (CX1, 1)):
    x2 = xx + sg * .12
    z = Z0R + FH
    while z < H - 1.0:                                                   # 横框
        bar((x2, y_at(z) + .2, z), (x2, CY1, z), .25, .25, gmul); z += FH
    y = CY0 + 2.6
    while y < CY1 - .5:                                                  # 竖框
        bar((x2, y, Z0R), (x2, y, z_at(y) - .2), .25, .25, gmul); y += 2.6
bm = bm_of(vault)
A = [bm.verts.new((CX0, y, z)) for y, z in prof]; B = [bm.verts.new((CX1, y, z)) for y, z in prof]
for i in range(len(prof) - 1): bm.faces.new((A[i], A[i + 1], B[i + 1], B[i]))
bm.faces.new((A[0], B[0], bm.verts.new((CX1, CY0, Z0R - .01)), bm.verts.new((CX0, CY0, Z0R - .01))))
for k in range(15):                                                      # 顺着拱的肋（第二轮：8 根 → 15 根）
    xx = CX0 + .6 + (CX1 - CX0 - 1.2) * k / 14
    for (y0, z0), (y1, z1) in zip(prof, prof[1:]): bar((xx, y0, z0 + .25), (xx, y1, z1 + .25), .3, .5, rib)
for (y0, z0), (y1, z1) in zip(prof, prof[1:]):
    for xx in (CX0 - .2, CX1 + .2): bar((xx, y0, z0 + .2), (xx, y1, z1 + .2), .7, .7, stone2)

# ------------------------------------------------------------------ 侧面一串挑出的圆盘 + 细长尖塔（右后角：x≈6, y≈12）
DX, DY = 6.5, 12.0
cyl(DX, DY, 150.0, 2.4, H - 150.0 + 2.0, stone2, seg=16)                 # 竖筒
cyl(DX + 1.5, DY - 2.0, 158.0, 7.5, .9, steel, seg=24)                     # 底下一块大圆盘平台
ring(ellipse(DX + 1.5, DY - 2.0, 7.6, 7.6, 24), ellipse(DX + 1.5, DY - 2.0, 7.0, 7.0, 24), 158.9, 159.9, steel)
for k in range(5):
    z = 162.0 + k * 3.3; r = 4.6 - k * .55
    cyl(DX + 1.2, DY, z, r, .55, steel, seg=20)
cyl(DX, DY, H + 2.0, 1.4, 2.0, steel, seg=12)
cyl(DX, DY, H + 4.0, .55, TIP - H - 4.0, steel, seg=8, r2=.12)          # 尖塔到约 197 米
sph(DX, DY, H + 4.0, .9, steel, seg=10)

lib.finish('ccb', bevel=.1)
json.dump({'c': FP['c'], 'face': FP['face'], 'g': FP['g'],
           '备注': '按 fp.json（正面 -Y 朝海）。高 176.7、尖塔约 197。照片里没有老代码说的白色圆鼓，换成拱形屋顶 + 侧面圆盘串 + 尖塔。'},
          open(os.path.join(lib.OUT_GLB, 'ccb.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

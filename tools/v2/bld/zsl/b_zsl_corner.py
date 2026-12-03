# 中山路 × 大中路口东南角的圆弧转角骑楼（生图建模 2026-12-03，玩法设计《中山路中华城片区实景对照》第五节，实景 06）
# 照百度全景 06：奶油黄墙面 + 白色线脚和窗套，四层（底层骑楼廊）+ 屋顶一圈宝瓶栏杆，圆弧转角，转角正中每层一个宝瓶栏杆小阳台，
#   窗间白色壁柱，转角顶上一块凸起的山花；底层店面。用来替换现在那栋窄的明黄色楼（地编摆）
# 单位米，原点 = 占地中心、地面；Z 朝上。占地 16 × 16 米：正面 −Y（导出 glTF 后是 +Z）朝中山路，右侧 +X 朝大中路，
#   圆弧转角在 (+X, −Y) 那个角（半径 6 米）；底层骑楼廊在这两面往里退 3 米，外沿一排方柱
# 输出 assets/bld/zsl_corner.glb（+ docs/img/bld 对照渲染）
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from lib import *
import lib

reset()
cream = mat('zc_cream', '#f3e0aa', .7)
trim = bevel(mat('zc_trim', '#f8f2e2', .6), 0)
glassw = bevel(mat('zc_win', '#4a6378', .3, glass=True), 0)
shop = bevel(mat('zc_shop', '#f3d6a0', .5, lit=True), 0)
roofm = bevel(mat('zc_roof', '#bfc3c1', .85), 0)
H = 8.0; R = 6.0; F = [0, 4.4, 8.0, 11.6, 15.2]   # 层高：底层 4.4，上面三层各 3.6
# 平面：方形，(+X, −Y) 角做成圆弧
def plan(d=0.0):
    h = H + d; r = max(.5, R + d); pts = [(-h, -h)]
    for k in range(13):
        a = -math.pi / 2 + (math.pi / 2) * k / 12
        pts.append((h - r + math.cos(a) * r, -h + r + math.sin(a) * r))
    pts += [(h, h), (-h, h)]
    return ccw(pts)
front = lambda p: p.y < -H + .3 or p.x > H - .3 or (p.x > H - R - .1 and p.y < -H + R + .1)   # 临街两面 + 圆弧
# 底层：店面（退 3 米）+ 骑楼柱 + 廊顶
P0 = plan(); Pin = [(-H if x < -H + 3.2 else x, H if y > H - 3.2 else y) for x, y in plan(-3.0)]   # 只有临街两面（−Y、+X 和圆弧）退 3 米做骑楼廊，背面和左侧贴邻居不退
prism(Pin, 0, F[1], shop)
for p, t, nrm, s_ in resample(P0, 3.4):
    if front(p): box(p.x - nrm.x * .45, p.y - nrm.y * .45, 0, .8, .8, F[1], cream, rz=math.atan2(t.y, t.x))
ring(offset(P0, .1), Pin, F[1] - .35, F[1], cream)                       # 骑楼廊顶板
# 上面三层楼身 + 每层腰线
prism(P0, F[1], F[4], cream)
for z in F[1:]:
    ring(offset(P0, .22), offset(P0, -.05), z - .12, z + .22, trim)
# 窗：临街两面每 2.6 米一扇（白色窗套 + 深色玻璃），窗间白色壁柱
for k in range(1, 4):
    z0 = F[k] + .9
    for p, t, nrm, s_ in resample(P0, 2.6):
        if not front(p): continue
        rz = math.atan2(t.y, t.x)
        box(p.x + nrm.x * .03, p.y + nrm.y * .03, z0 - .15, 1.5, .1, 2.3, trim, rz=rz)
        box(p.x + nrm.x * .08, p.y + nrm.y * .08, z0, 1.1, .06, 2.0, glassw, rz=rz)
    for p, t, nrm, s_ in resample(P0, 5.2):
        if front(p): box(p.x + nrm.x * .1, p.y + nrm.y * .1, F[k], .4, .25, 3.6, trim, rz=math.atan2(t.y, t.x))
# 转角正中的宝瓶栏杆小阳台（二、三、四层）
a = -math.pi / 4; cx, cy = H - R + math.cos(a) * R, -H + R + math.sin(a) * R; nx, ny = math.cos(a), math.sin(a); tz = math.atan2(ny, nx) + math.pi / 2
for k in range(1, 4):
    z = F[k] + .1
    box(cx + nx * .6, cy + ny * .6, z - .2, 2.8, 1.3, .2, trim, rz=tz)
    for i in range(9):
        u = (i - 4) * .3; bx, by = cx + nx * 1.2 + math.cos(tz) * u, cy + ny * 1.2 + math.sin(tz) * u
        cyl(bx, by, z, .07, .85, trim, seg=6, r2=.05)
    box(cx + nx * 1.2, cy + ny * 1.2, z + .85, 2.8, .18, .1, trim, rz=tz)
# 屋顶：女儿墙压顶 + 一圈宝瓶栏杆 + 转角山花
prism(offset(P0, -.3), F[4], F[4] + .1, roofm)
ring(offset(P0, .3), offset(P0, -.05), F[4], F[4] + .45, trim)
for p, t, nrm, s_ in resample(offset(P0, -.15), .45):
    if front(p): cyl(p.x, p.y, F[4] + .45, .07, .7, trim, seg=6, r2=.05)
ring(offset(P0, .02), offset(P0, -.28), F[4] + 1.15, F[4] + 1.3, trim)
box(cx, cy, F[4], 3.6, .45, 2.6, cream, rz=tz)                                              # 山花：转角上凸起一块
box(cx + nx * .05, cy + ny * .05, F[4] + 2.6, 4.0, .55, .22, trim, rz=tz)
sph(cx + nx * .1, cy + ny * .1, F[4] + 3.0, .35, trim, seg=10)
for s2 in (-1, 1): cyl(cx + math.cos(tz) * s2 * 1.8, cy + math.sin(tz) * s2 * 1.8, F[4] + 2.6, .15, .45, trim, seg=8, r2=.08)
n = finish('zsl_corner', bevel=0.0, render_views='norender' not in ARGS, elev=12)
print('CORNER tris', n, flush=True)

# 鼓浪屿钢琴码头：一层白色码头楼（前后一排拱窗、平屋顶带栏杆），中间偏一侧一块弧形「琴盖」屋面——
# 一头高、圆角立边，顺着弧线往另一头压下去，两山面是玻璃 + 横百叶；楼后面海里两座浮码头（深灰蓝船体、下层候船、
# 上层平台带栏杆，各两片白色膜结构拱形雨棚），各一座斜栈桥搭到楼后。
# 依据：
#   1. 实景照片 参考图/15（黄昏）、16（白天，海上拍）：琴盖高的那头在海上看过去的左边 = Blender +X；
#      浮码头比楼宽、两层、每座两片白色拱膜；楼本身很小、一层高
#   2. v2/xmmarks.js 约 141–173 行：put('gangqin', …, 17, 8) 和碰撞 (-15..14, -6..6)，楼体沿用这个大小；
#      fp.json / world.json 的 piers（两座浮码头轮廓）换到模型坐标
#   3. 生成参考图 11 画得又大又复杂（两层楼、四片雨棚连成一片），没照它
# 注意：浮码头放在水面上。旧 put() 把楼放在四角地面最高处（约 2.3 米），水面按世界 y=0 算 → 模型里水面 z = ZW = -2.3
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, prism, ring, offset, mat, glass, P, bm_of, railing
from mathutils import Vector

lib.reset()
FPa = json.load(open(os.path.join(os.path.dirname(__file__), 'fp.json'), encoding='utf-8'))['gangqin']
W = json.load(open(os.path.join(lib.ROOT, 'v2', 'data', 'world.json'), encoding='utf-8'))['lmk']['gangqin']
C = W['c']; F = W['face']; cs, sn = math.cos(F), math.sin(F)
def loc(X, Z):
    dx, dz = X - C[0], Z - C[1]; return (dx * cs - dz * sn, -(dx * sn + dz * cs))
PIERS = [[loc(*p) for p in r] for r in W.get('piers', [])]
ZW = -2.3

whiteM = mat('white_gq', '#f5f3ee', .55)
trimM = bevel(mat('trim_gq', '#e4e2dc', .5), 0)
archM = bevel(mat('arch_gq', '#f7f5f0', .55), 0)                 # 拱圈、细白杆（量多，不倒角）
lidM = mat('lid_gq', '#fbfbf8', .4, .05)                         # 琴盖：亮白
glM = glass('glass_gq', '#8cc0e2', rough=.08, metal=.2)
louM = bevel(mat('louver_gq', '#d6dbde', .4, .3), 0)
litM = mat('lit_gq', '#f6ddb0', .7, lit=True)                    # 候船厅里面暖光，夜里亮（照片 15）
stoneM = mat('stone_gq', '#a9a59b', .85)
hullM = mat('hull_gq', '#4d5d6c', .6)                            # 浮码头船体：深灰蓝（不用死黑）
deckM = mat('deck_gq', '#c9c2b2', .8)
railM = bevel(mat('rail_gq', '#eceeef', .45, .2), 0)
memM = bevel(mat('membrane_gq', '#fdfdfb', .5), 0)               # 白色膜
steelM = bevel(mat('steel_gq', '#bfc6cb', .35, .5), 0)
darkM = mat('dark_gq', '#66727c', .6)
flagM = bevel(mat('flag_gq', '#d8392f', .7), 0)
bollM = bevel(mat('bollard_gq', '#5b6670', .5, .3), 0)                # 系缆桩：深灰
fendM = bevel(mat('fender_gq', '#3f4a55', .8), 0)

def extrude_y(prof, y0, y1, m):
    """XZ 平面里的闭合轮廓沿 Y 挤出（两头封面）"""
    bm = bm_of(m); A = [bm.verts.new((x, y0, z)) for x, z in prof]; Bv = [bm.verts.new((x, y1, z)) for x, z in prof]; n = len(prof)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((A[i], A[j], Bv[j], Bv[i]))
    bm.faces.new(A); bm.faces.new(list(reversed(Bv)))

def sheet(curve, y0, y1, th, m):
    """一条 XZ 曲线（开口）沿 Y 拉成有厚度的板：琴盖、膜雨棚"""
    bm = bm_of(m); n = len(curve)
    L = [[bm.verts.new((x, y, z)) for x, z in curve] for y in (y0, y1)]
    U = [[bm.verts.new((x, y, z - th)) for x, z in curve] for y in (y0, y1)]
    for i in range(n - 1):
        bm.faces.new((L[0][i], L[0][i + 1], L[1][i + 1], L[1][i])); bm.faces.new((U[0][i], U[1][i], U[1][i + 1], U[0][i + 1]))
        bm.faces.new((L[0][i], U[0][i], U[0][i + 1], L[0][i + 1])); bm.faces.new((L[1][i], L[1][i + 1], U[1][i + 1], U[1][i]))
    for i in (0, n - 1):
        bm.faces.new((L[0][i], L[1][i], U[1][i], U[0][i]))

# ================================================================ 码头楼
X0, X1, Y0, Y1 = -15.0, 14.0, -6.0, 6.0; H = 5.2
box(-.5, 0, -2.8, 31.5, 14.5, 2.8, stoneM)                       # 楼下的石砌码头平台（伸到水里）
box(-.5, 0, -.05, 30.6, 13.6, .1, deckM)
prism([(X0 + .6, Y0 + .6), (X1 - .6, Y0 + .6), (X1 - .6, Y1 - .6), (X0 + .6, Y1 - .6)], 0, H, litM)
# 前后两面：窗间白壁柱（带柱头）+ 玻璃 + 每开间一道拱窗，拱有白色窗套和窗台
NB = 8; bw = (X1 - X0) / NB
for y, sg in ((Y0, -1), (Y1, 1)):
    box((X0 + X1) / 2, y - sg * .25, .3, X1 - X0, .12, H - .9, glM)
    for k in range(NB + 1):
        box(X0 + k * bw, y + sg * .1, 0, 1.0, .9, H - .9, whiteM)                 # 壁柱
        box(X0 + k * bw, y + sg * .2, H - 1.5, 1.25, 1.0, .6, trimM)              # 柱头
        box(X0 + k * bw, y + sg * .2, 0, 1.25, 1.0, .45, trimM)                   # 柱础
    box((X0 + X1) / 2, y, 0, X1 - X0 + .7, .8, .3, whiteM)
    box((X0 + X1) / 2, y, H - .9, X1 - X0 + .7, .7, .9, whiteM)
    for k in range(NB):                                          # 拱窗套：一圈 10 段白方杆 + 两条竖边 + 窗台
        cx = X0 + (k + .5) * bw; r = bw / 2 - .75; zc = H - 2.3
        pts = [(cx + math.cos(math.pi * j / 10) * r, zc + math.sin(math.pi * j / 10) * r) for j in range(11)]
        for (xa, za), (xb, zb) in zip(pts, pts[1:]): bar((xa, y + sg * .05, za), (xb, y + sg * .05, zb), .32, .55, archM, up=(0, 1, 0))
        for xx in (cx - r, cx + r): bar((xx, y + sg * .05, zc), (xx, y + sg * .05, .75), .55, .32, archM)
        box(cx, y + sg * .2, .55, 2 * r + .7, .7, .2, trimM)                      # 窗台
        bar((cx, y + sg * .05, zc + r), (cx, y + sg * .05, zc + r + .6), .5, .5, archM)   # 拱顶心石
for x in (X0, X1):                                               # 两头山墙：实墙
    box(x, 0, 0, .7, Y1 - Y0, H, whiteM)
# 平屋顶 + 压檐
prism([(X0 - .6, Y0 - .8), (X1 + .6, Y0 - .8), (X1 + .6, Y1 + .8), (X0 - .6, Y1 + .8)], H, H + .55, whiteM)
ring(offset([(X0 - .6, Y0 - .8), (X1 + .6, Y0 - .8), (X1 + .6, Y1 + .8), (X0 - .6, Y1 + .8)], .1), offset([(X0 - .6, Y0 - .8), (X1 + .6, Y0 - .8), (X1 + .6, Y1 + .8), (X0 - .6, Y1 + .8)], -.3), H + .55, H + .9, trimM)
ZR = H + .55
# ---- 琴盖：一整块平滑的凸弧白屋面——低头贴着屋面（x=LX0），往 +X 鼓起来越来越平，高头一个圆鼻子翻下去；
#      前后檐口各一道 0.9 米高的厚封边，看上去是一整块有厚度的弧壳，不是斜放的平板
LX0, LX1, LZ, RN = -11.0, 5.6, 11.6, 1.3
XT = LX1 - RN; NC = 24
main = []
for k in range(NC + 1):
    u = 1 - k / NC; x = XT - (XT - LX0) * u
    main.append((x, ZR + .3 + (LZ - ZR - .3) * (1 - u ** 1.8)))
nose = [(XT + math.sin(math.pi / 2 * k / 6) * RN, LZ - RN + math.cos(math.pi / 2 * k / 6) * RN) for k in range(1, 7)]
curve = main + nose + [(LX1, ZR + 2.4)]
sheet(curve, Y0 - 1.0, Y1 + 1.0, .7, lidM)
for yy in (Y0 - 1.0, Y1 + 1.0):                                  # 前后檐厚封边（沿弧走的连续厚板，0.9 米高）
    sheet([(x, z + .1) for x, z in curve], yy - .2, yy + .2, 1.0, lidM)
# 琴盖下面的体量：两山面玻璃 + 横百叶，高的那头立面白墙
inner = [(x, max(z - .7, ZR + .05)) for x, z in main[2:]] + [(LX1 - .3, LZ - RN - .3), (LX1 - .3, ZR), (main[2][0], ZR)]
extrude_y(inner, Y0 + .2, Y1 - .2, glM)
box(LX1 - .5, 0, ZR, .6, Y1 - Y0 + .8, LZ - ZR - RN, whiteM)
for y in (Y0 - .1, Y1 + .1):
    z = ZR + .7
    while z < LZ - 1.0:
        xs = [x for x, zz in main if zz - .8 > z]
        if xs: bar((min(xs) + .3, y, z), (LX1 - .7, y, z), .12, .14, louM)
        z += .55
    for xx in (LX0 + 4, LX0 + 8, LX0 + 12):
        zt = [zz for x, zz in main if x >= xx][0] - .75
        bar((xx, y, ZR), (xx, y, zt), .18, .2, louM)
# 平屋顶另一边：栏杆 + 两台空调机
railing([(LX1 + .6, Y0 - .5), (X1 + .3, Y0 - .5), (X1 + .3, Y1 + .5), (LX1 + .6, Y1 + .5)], ZR, 1.0, railM, post=1.6, closed=False)
railing([(X0 - .3, Y0 - .5), (LX0 - .4, Y0 - .5)], ZR, 1.0, railM, post=1.6, closed=False)
for x in (LX1 + 3.0, LX1 + 5.6): box(x, 2.5, ZR, 1.8, 1.2, 1.4, darkM)
# 正门（前面 -Y）：一块白雨棚
box(-2, Y0 - 2.0, 3.4, 6.5, 3.0, .35, whiteM)

# ================================================================ 浮码头 × 2 + 斜栈桥
for poly in PIERS:
    xs = [p[0] for p in poly]; ys = [p[1] for p in poly]
    px0, px1, py0, py1 = min(xs) + .3, max(xs) - .3, min(ys) + .3, max(ys) - .3
    cx, cy, Lx, Ly = (px0 + px1) / 2, (py0 + py1) / 2, px1 - px0, py1 - py0
    box(cx, cy, ZW - .8, Lx, Ly, 1.7, hullM)                                       # 船体
    hr = [(px0, py0), (px1, py0), (px1, py1), (px0, py1)]
    ring(offset(hr, .32), offset(hr, -.05), ZW + .05, ZW + .6, fendM)              # 一圈深灰防撞橡胶条
    ring(offset(hr, .22), offset(hr, -.05), ZW - .55, ZW - .25, fendM)
    for x in (px0 + 1.2, cx - Lx * .25, cx + Lx * .25, px1 - 1.2):                 # 系缆桩（两侧走道上）
        for y in (py0 + .45, py1 - .45):
            cyl(x, y, ZW + 1.05, .2, .5, bollM, seg=10); cyl(x, y, ZW + 1.55, .3, .12, bollM, seg=10)
    box(cx, cy, ZW + .9, Lx - .4, Ly - .4, .15, deckM)
    zd = ZW + 1.05; zu = zd + 3.2
    # 下层：两头白色房间（有窗），中间候船区（栏杆 + 玻璃）
    for x in (px0 + 2.4, px1 - 2.4):
        box(x, cy, zd, 4.4, Ly - 2.2, 3.2, whiteM)
        for y in (py0 + 1.05, py1 - 1.05): box(x, y, zd + 1.2, 2.6, .12, 1.3, glM)
    box(cx, cy, zd, Lx - 9.6, Ly - 3.4, 3.2, litM)
    for y in (py0 + 1.05, py1 - 1.05):
        box(cx, y, zd + .1, Lx - 9.6, .1, 2.9, glM)
        for k in range(int((Lx - 9.6) / 2.2) + 1): box(px0 + 4.6 + k * 2.2, y, zd, .2, .2, 3.2, archM)
    # 上层平台 + 栏杆
    box(cx, cy, zu, Lx, Ly, .35, whiteM)
    box(cx, cy, zu + .35, Lx - .3, Ly - .3, .05, deckM)
    railing([(px0 + .3, py0 + .3), (px1 - .3, py0 + .3), (px1 - .3, py1 - .3), (px0 + .3, py1 - .3)], zu + .4, 1.05, railM, post=1.5)
    # 两片白色膜拱雨棚（拱的轴线沿短边 Y）
    for k in (0, 1):
        ux = cx + (k - .5) * Lx * .44; half = min(4.2, Lx * .19)
        arc = [(ux - half + 2 * half * j / 12, zu + 1.6 + 2.8 * math.sin(math.pi * j / 12)) for j in range(13)]
        sheet(arc, py0 + .8, py1 - .8, .14, memM)
        for x in (ux - half, ux + half):
            for y in (py0 + .9, cy, py1 - .9): bar((x, y, zu + .4), (x, y, zu + 1.6), .18, .18, steelM)
            bar((x, py0 + .9, zu + 1.6), (x, py1 - .9, zu + 1.6), .16, .16, steelM)     # 拱脚纵梁
        for y in (py0 + .9, cy, py1 - .9):                                              # 膜下三道骨架拱杆
            for (xa, za), (xb, zb) in zip(arc, arc[1:]): bar((xa, y, za - .2), (xb, y, zb - .2), .16, .16, steelM, up=(0, 1, 0))
        bar((ux, py0 + .8, zu + 4.25), (ux, py1 - .8, zu + 4.25), .18, .18, steelM)
    # 栏杆上一排小红旗（照片 16；纯红色，不画图案）
    for k in range(4):
        x = px0 + 2 + (Lx - 4) * k / 3; y = py1 - .3
        cyl(x, y, zu + .4, .05, 3.2, steelM, seg=6); box(x + .55, y, zu + 2.75, 1.1, .04, .75, flagM)
    # 斜栈桥：从浮码头靠岸那边中间，斜着搭到楼后面的码头平台
    a = Vector((cx, py0 - .2, zd)); b = Vector((max(X0 + 1.5, min(X1 - 1.5, cx * .35)), Y1 + .8, 0))
    bar(a, b, 2.6, .35, deckM)
    d = (b - a); side = Vector((-d.y, d.x, 0)).normalized()
    for s in (-1.25, 1.25):
        bar(a + side * s + Vector((0, 0, 1.05)), b + side * s + Vector((0, 0, 1.05)), .1, .1, railM)
        n = int(d.length / 3)
        for j in range(n + 1):
            p = a + d * (j / n) + side * s; box(p.x, p.y, p.z, .08, .08, 1.05, railM)
    for j in (1, 2):
        p = a + d * (j / 3); box(p.x, p.y, ZW - 1.5, .6, .6, p.z - ZW + 1.4, stoneM)

lib.finish('gangqin', bevel=.06, res=(1600, 900), elev=26)
json.dump({'c': W['c'], 'face': W['face'], 'g': FPa['g'],
           '备注': '沿用旧 gangqin.glb 的 face；楼体约 -15..14 × -6..6（同旧碰撞）。模型里带了两座浮码头和斜栈桥（世界 piers 换算），水面按模型 z=-2.3（= 楼放在世界 y≈2.29、水面 y=0）'},
          open(os.path.join(lib.OUT_GLB, 'gangqin.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

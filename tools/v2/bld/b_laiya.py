# 莱雅百货（中山路 × 思明南路东北角）：L 形两翼 + 大圆弧转角；乳黄墙配白窗套，圆弧上二三层四根白色通高巨柱，
#   首层一圈店面，檐口白宝瓶栏杆；转角后面一个大白穹顶（鼓座 + 灯笼亭 + 小尖顶），圆弧两头各一个小白穹顶；屋顶露台一排树
# 依据（按优先级）：
#   1. 没有实景照片入库
#   2. v2/xmmarks.js `if (L.laiya)` 段（维基共享资源 2019 年实景照片）：尺寸、层高（首层 5.5 + 三层 × 4.3）、巨柱位置、
#      三个穹顶的位置和大小、屋顶树的位置都照搬那段代码的 loc(s, t)
#   3. 生成参考图 09（概念）：窗套、四层拱窗、栏杆这些细部
# 坐标：world.json lmk.laiya 的 c（圆弧转角的参考点）+ a / b 两个轴向量 → loc(s, t) = c + a·s + b·t（世界 xz）。
#   两翼：s∈[0,42]×t∈[0,18] 和 s∈[0,18]×t∈[0,40]，转角是以 loc(15,15) 为心、R=15 的圆弧（朝 −a−b 方向）。
#   模型局部：原点 = 占地形心，正面（圆弧转角）朝 −Y；最终 c / face 写在 assets/bld/laiya.json
# 刻意不同：概念图巨柱 6 根，这里按代码注释（实景）4 根；概念图里科林斯柱头简化成方块
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, prism, ring, offset, railing, mat, glass, ccw, area2, P
from mathutils import Vector

lib.reset()
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LY = json.load(open(os.path.join(ROOT, 'v2', 'data', 'world.json'), encoding='utf-8'))['lmk']['laiya']
A, B, C0, R = LY['a'], LY['b'], LY['c'], LY['R']
G = LY['g']
G1, FH = 5.5, 4.3
TOP = G1 + FH * 3                        # 18.4 檐口

def world(s, t): return (C0[0] + A[0] * s + B[0] * t, C0[1] + A[1] * s + B[1] * t)
# 正面朝 −(a+b)
fx, fz = -(A[0] + B[0]), -(A[1] + B[1]); FACE = math.atan2(fx, fz)
WP = LY['p']
def centroid(p):
    a_ = X = Z = 0.0
    for i in range(len(p)):
        x1, z1 = p[i]; x2, z2 = p[(i + 1) % len(p)]; c = x1 * z2 - x2 * z1; a_ += c; X += (x1 + x2) * c; Z += (z1 + z2) * c
    return X / (3 * a_), Z / (3 * a_)
CW = centroid(WP)
def loc(s, t):
    X, Z = world(s, t); dx, dz = X - CW[0], Z - CW[1]; cs, sn = math.cos(FACE), math.sin(FACE)
    return Vector((dx * cs - dz * sn, -(dx * sn + dz * cs)))

wall = mat('wall_ly', '#f0d78e', .75)                      # 乳黄墙
white = mat('white_ly', '#f7f4ec', .55)                    # 白（大件：檐口、墩子，带倒角）
white0 = bevel(mat('white0_ly', '#f7f4ec', .55), 0)        # 同色不倒角：穹顶、圆柱这些曲面件和数量多的小件（倒角对它们没用，只加面数）
trim = bevel(mat('trim_ly', '#fbf8f1', .55), 0)            # 白窗套、栏杆、壁柱（多，不倒角）
win = bevel(glass('win_ly', '#6f93ab', rough=.15, metal=.15), 0)
shop = bevel(glass('shop_ly', '#5f8296', rough=.08, metal=.1), 0)          # 店面玻璃（比楼上的窗再深一点）
wood = bevel(mat('wood_ly', '#6e4630', .6), 0)                              # 店面深木色门窗框、横楣
lit = mat('lit_ly', '#f4d7a4', .7, lit=True)               # 店面里的暖光
roofm = mat('roof_ly', '#d4ccbe', .85)                    # 屋面：暖浅灰
metal_ = bevel(mat('spire_ly', '#c9b27a', .4, .5), 0)      # 尖顶（淡金）

# ---------------------------------------------------------------- 平面：L 形 + 圆弧转角（s,t 平面里逆时针，换到局部后再统一）
ARCN = 14
st = [(15, 0, 'st'), (42, 0, 'st'), (42, 18, 'st'), (18, 18, 'in'), (18, 40, 'in'), (0, 40, 'st')]
for k in range(ARCN):                                     # 从 (0,15) 沿圆弧到 (15,0)（终点就是起点 (15,0)，不重复）
    th = math.pi / 2 * k / ARCN
    st.append((R - R * math.cos(th), R - R * math.sin(th), 'arc'))
pts = [tuple(loc(s, t)) for s, t, _ in st]; kinds = [k for _, _, k in st]
if area2(pts) < 0:                                        # 统一成逆时针；边 i 的类型跟着起点走
    pts = pts[::-1]; kinds = [kinds[(len(kinds) - 1 - i - 1) % len(kinds)] for i in range(len(kinds))]
N = len(pts)
OUT = pts

# ---------------------------------------------------------------- 体块
prism(offset(OUT, -.9), 0, G1, lit)                       # 店面里面
prism(offset(OUT, -.4), 0, G1, wood, cap_top=False)       # 店面后墙（深木色，开间里贴门窗）
prism(OUT, G1, TOP, wall)
prism(offset(OUT, -.6), TOP, TOP + .5, roofm)
ring(offset(OUT, .35), offset(OUT, -.3), G1 - .2, G1 + .45, white)          # 首层上沿
ring(offset(OUT, .25), offset(OUT, -.3), G1 + FH * 2 + .05, G1 + FH * 2 + .45, white)   # 四层下线脚
ring(offset(OUT, .7), offset(OUT, -.3), TOP - .2, TOP + .8, white)          # 檐口


def unit(p, t, z, w, h, arch=False, sill=True):
    """一扇窗：白窗套底板 + 玻璃 + 窗台；arch=True 上面加半圆（拱窗）"""
    nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    c = p + nrm * .06; box(c.x, c.y, z - .25, w + .5, .12, h + (.25 if arch else .5), trim, rz)   # 拱窗的窗套顶不封，让半圆露出来
    c = p + nrm * .13; box(c.x, c.y, z, w, .1, h, win, rz)
    if arch:
        # cyl 横放（axis='Y'）时从底面往外法线方向长 h：白底盘 0–0.12，玻璃半圆 0.08–0.18（和方窗玻璃同一面）
        cyl(p.x, p.y, z + h, w / 2 + .25, .12, trim, seg=10, axis='Y', rot=rz)
        q = p + nrm * .08; cyl(q.x, q.y, z + h, w / 2, .1, win, seg=10, axis='Y', rot=rz)
    if sill:
        c = p + nrm * .2; box(c.x, c.y, z - .4, w + .9, .4, .18, trim, rz)


def shopfront(p, t, w):
    """首层一个开间的店面：深木色门窗框底板 + 下面两大块玻璃（中间木竖梃）+ 一道木横楣 + 横楣上的一条亮子玻璃"""
    nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    c = p + nrm * -.05; box(c.x, c.y, .15, w, .2, G1 - .55, wood, rz)                         # 木框底板（贴在店面墙上）
    gw = (w - .65) / 2
    for sgn in (-1, 1):
        c = p + t * (sgn * (gw / 2 + .12)) + nrm * .02; box(c.x, c.y, .45, gw, .1, 2.95, shop, rz)   # 下面两扇大玻璃（门 / 橱窗）
    c = p + nrm * .06; box(c.x, c.y, 3.45, w + .1, .3, .42, wood, rz)                         # 横楣（凸出一点）
    c = p + nrm * .02; box(c.x, c.y, 3.95, w - .4, .1, G1 - 4.75, shop, rz)                   # 横楣上的亮子


def hood(p, t, z, w, kind):
    """窗头：kind='ped' 小三角山花，'flat' 平檐，'key' 拱心石（拱窗顶）"""
    nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    if kind == 'flat':
        c = p + nrm * .2; box(c.x, c.y, z, w + .8, .4, .2, trim, rz)
    elif kind == 'ped':
        c = p + nrm * .2; box(c.x, c.y, z, w + .8, .4, .14, trim, rz)
        for sgn in (-1, 1):
            a0 = p + t * (sgn * (w / 2 + .4)) + nrm * .2; a1 = p + nrm * .2
            bar((a0.x, a0.y, z + .14), (a1.x, a1.y, z + .62), .16, .4, trim, up=(nrm.x, nrm.y, 0))
    else:
        c = p + nrm * .22; box(c.x, c.y, z - .15, .38, .26, .55, trim, rz)


def pier(p, t, z0, z1, w, d, m):
    nrm = Vector((t.y, -t.x)); c = p + nrm * (d / 2 - .1); box(c.x, c.y, z0, w, d, z1 - z0, m, math.atan2(t.y, t.x))


# 直墙：首层白墩分店面，二三层方窗，四层拱窗；墙两头白壁柱
for i in range(N):
    if kinds[i] == 'arc': continue
    a, b = Vector(OUT[i]), Vector(OUT[(i + 1) % N]); L = (b - a).length
    if L < 3: continue
    t = (b - a) / L; street = kinds[i] == 'st'
    nb = max(1, round(L / 3.9)); bw = L / nb
    for k in range(nb + 1):
        pier(a + t * (bw * k), t, 0, G1 - .2, 1.0, .7, trim)                       # 店面之间的白墩
    for k in range(nb):
        p = a + t * (bw * (k + .5))
        shopfront(p, t, bw - 1.0)
        unit(p, t, G1 + 1.2, 1.6, 2.5, sill=street)
        unit(p, t, G1 + FH + 1.0, 1.6, 2.5, sill=street)
        unit(p, t, G1 + FH * 2 + 1.0, 1.4, 1.7, arch=street, sill=False)
        if street:
            hood(p, t, G1 + 1.2 + 2.5 + .25, 1.6, 'ped' if k % 2 == 0 else 'flat')            # 二层窗头：山花 / 平檐交替
            hood(p, t, G1 + FH + 1.0 + 2.5 + .25, 1.6, 'flat')
            hood(p, t, G1 + FH * 2 + 1.0 + 1.7 + .7 + .25, 1.4, 'key')
    for e in (0, L):
        pier(a + t * e, t, G1, TOP - .2, 1.6, .5, trim)                            # 转角白壁柱

# 圆弧：首层白墩 + 二三层四根通高巨柱 + 柱上一道檐 + 四层拱窗
def arcp(th, d=0.0):
    """th 从 0（t 翼那头）到 π/2（s 翼那头），d = 离墙面往外的距离；返回 (位置, 切线)"""
    s_, t_ = R - (R + d) * math.cos(th), R - (R + d) * math.sin(th)
    p = loc(s_, t_); q = loc(R - (R + d) * math.cos(th + 1e-3), R - (R + d) * math.sin(th + 1e-3))
    tt = (q - p).normalized()
    # 切线要让右手法线朝外（离圆心）
    ctr = loc(R, R); nrm = Vector((tt.y, -tt.x))
    if nrm.dot(p - ctr) < 0: tt = -tt
    return p, tt

COLS = (.32, .62, .95, 1.25)
for th in (0.0,) + COLS + (math.pi / 2,):
    p, tt = arcp(th); pier(p, tt, 0, G1 - .2, 1.3, .8, trim)
TH5 = (0.0,) + COLS + (math.pi / 2,)
for k, th in enumerate((.16, .47, .785, 1.1, 1.41)):
    p, tt = arcp(th)
    chord = (arcp(TH5[k + 1])[0] - arcp(TH5[k])[0]).length
    shopfront(p, tt, chord - 1.4)
    unit(p, tt, G1 + 1.2, 1.9, 2.6)
    unit(p, tt, G1 + FH + 1.0, 1.9, 2.6)
    unit(p, tt, G1 + FH * 2 + 1.0, 1.6, 1.8, arch=True, sill=False)
    hood(p, tt, G1 + 1.2 + 2.6 + .25, 1.9, 'ped')
    hood(p, tt, G1 + FH * 2 + 1.0 + 1.8 + .8 + .25, 1.6, 'key')
for th in COLS:
    p, tt = arcp(th, 1.3); rz = math.atan2(tt.y, tt.x)
    box(p.x, p.y, G1 + .45, 1.7, 1.7, .3, white0, rz)                                # 柱础：方座
    box(p.x, p.y, G1 + .75, 1.5, 1.5, .22, trim, rz)                                 #       第二层方台
    cyl(p.x, p.y, G1 + .97, .82, .22, trim, seg=16)                                  #       圆盘（圆环线脚）
    cyl(p.x, p.y, G1 + 1.19, .68, FH * 2 - 1.95, white0, seg=16, r2=.6)              # 巨柱（略收分）
    cyl(p.x, p.y, G1 + FH * 2 - .76, .7, .22, trim, seg=16)                          # 柱头：颈圈
    box(p.x, p.y, G1 + FH * 2 - .54, 1.35, 1.35, .3, trim, rz)                       #       涡卷那层（方块代替）
    box(p.x, p.y, G1 + FH * 2 - .24, 1.75, 1.75, .26, white0, rz)                     #       顶板
ent = []
for k in range(17):
    th = .2 + k / 16 * 1.17; ent.append(arcp(th, 1.3)[0])
for k in range(16):
    bar((ent[k].x, ent[k].y, G1 + FH * 2 + .4), (ent[k + 1].x, ent[k + 1].y, G1 + FH * 2 + .4), 1.6, .75, white0)   # 柱上檐（一段段方杆拼成弧）
for th in (.2, 1.37):                                                                # 檐的两头搭回墙上的白壁柱
    p, tt = arcp(th); pier(p, tt, G1, G1 + FH * 2 + .8, 1.4, 1.5, white)

# ---------------------------------------------------------------- 檐口上的宝瓶栏杆（临街一圈，内院那两段不做）
runs, cur = [], []
for i in range(N):
    if kinds[i] in ('st', 'arc'):
        if not cur: cur = [OUT[i]]
        cur.append(OUT[(i + 1) % N])
    else:
        if cur: runs.append(cur); cur = []
if cur:
    if runs and runs[0][0] == cur[-1]: runs[0] = cur[:-1] + runs[0]
    else: runs.append(cur)
for r_ in runs:
    railing(r_, TOP + .8, 1.0, trim, post=.6, w=.16, closed=False)
    for pp, tt_, nn, ss in lib.resample(r_, 3.6, closed=False):                       # 每隔 3.6 米一个方墩 + 墩帽
        rz = math.atan2(tt_.y, tt_.x)
        box(pp.x, pp.y, TOP + .8, .7, .7, 1.25, white0, rz)
        box(pp.x, pp.y, TOP + 2.05, .9, .9, .18, trim, rz)
    for k in range(len(r_) - 1):
        a, b = Vector(r_[k]), Vector(r_[k + 1])
        bar((a.x, a.y, TOP + .85), (b.x, b.y, TOP + .85), .5, .12, trim)            # 栏杆底座

# ---------------------------------------------------------------- 穹顶（位置、大小照代码 dome(s, t, r, 鼓座高)）
def dome(s, t, r, dh, big=False):
    c = loc(s, t); zb = TOP + .8
    cyl(c.x, c.y, zb, r, dh, wall if big else white0, seg=28 if big else 18)           # 鼓座（大的乳黄，小的白）
    cyl(c.x, c.y, zb + dh, r + .35, .45, white0, seg=28 if big else 18)                # 鼓座顶线脚
    sph(c.x, c.y, zb + dh + .2, r, white0, seg=28 if big else 16, half=True)          # 穹顶
    lh = r * .45
    cyl(c.x, c.y, zb + dh + r * .92, r * .2, lh, white0, seg=12)                      # 灯笼亭
    sph(c.x, c.y, zb + dh + r * .92 + lh, r * .22, white0, seg=12, half=True)
    cyl(c.x, c.y, zb + dh + r * .92 + lh + r * .2, r * .03 + .05, r * .5, metal_, seg=6, r2=.02)   # 小尖顶
    sph(c.x, c.y, zb + dh + r * .92 + lh + r * .32, r * .05 + .06, metal_, seg=8)
    n = 10 if big else 6
    for k in range(n):                                                               # 鼓座一圈拱窗 + 壁柱
        a = (k + .5) / n * math.tau; d = Vector((math.cos(a), math.sin(a))); tt = Vector((-d.y, d.x))
        unit(c + d * r, tt, zb + dh * .25, r * .22, dh * .45, arch=True, sill=False)
        a2 = k / n * math.tau; d2 = Vector((math.cos(a2), math.sin(a2)))
        p2 = c + d2 * (r + .15); box(p2.x, p2.y, zb, .45, .45, dh, trim, math.atan2(d2.y, d2.x))
    if big:                                                                          # 大穹顶鼓座外一圈栏杆平台
        ring([tuple(c + Vector((math.cos(k / 32 * math.tau), math.sin(k / 32 * math.tau))) * (r + 1.6)) for k in range(32)],
             [tuple(c + Vector((math.cos(k / 32 * math.tau), math.sin(k / 32 * math.tau))) * r) for k in range(32)], zb - .3, zb + .1, white)
        railing([tuple(c + Vector((math.cos(k / 24 * math.tau), math.sin(k / 24 * math.tau))) * (r + 1.45)) for k in range(24)], zb + .1, .9, trim, post=.6, w=.14)
    for k in range(8 if big else 0):                                                 # 穹顶上的肋
        a = k / 8 * math.tau; d = Vector((math.cos(a), math.sin(a))); prv = None
        for j in range(7):
            ph = j / 6 * math.pi / 2 * .92; q = c + d * (r + .06) * math.cos(ph); z = zb + dh + .2 + (r + .06) * math.sin(ph)
            if prv: bar(prv, (q.x, q.y, z), .3, .25, trim)
            prv = (q.x, q.y, z)

dome(R * .8, R * .8, 6.2, 4.2, big=True)
dome(1.6, R + 1.8, 2.1, 2.6)
dome(R + 1.8, 1.6, 2.1, 2.6)

# ---------------------------------------------------------------- 屋顶露台：一排树（位置照代码）+ 花池
for s, t in ((R + 6, 4), (R + 11, 4.5), (R + 16, 4), (R + 21, 5), (4, R + 6), (4.5, R + 11), (4, R + 16), (5, R + 21), (R + 4, R + 2)):
    c = loc(s, t); h = 1 + ((s * 7 + t) % 3) * .2
    box(c.x, c.y, TOP + .5, 1.8, 1.8, .6, wall)
    lib.tree(c.x, c.y, TOP + 1.1, 1.5 * h)
# 屋顶楼梯间
ax = loc(1, 0) - loc(0, 0); RZA = math.atan2(ax.y, ax.x)
c = loc(30, 12); box(c.x, c.y, TOP + .5, 5, 4, 2.6, white, RZA)
c = loc(10, 30); box(c.x, c.y, TOP + .5, 4, 5, 2.6, white, RZA)

lib.finish('laiya', bevel=.08, res=(1300, 1100))

# 记录最终摆放（游戏里 position = c，rotation.y = face；局部原点 = 占地形心）
json.dump({'c': [round(CW[0], 2), round(CW[1], 2)], 'face': round(FACE, 4), 'g': G,
           'a': A, 'b': B, 'loc0': C0, 'R': R,
           '备注': '正面（圆弧转角）朝 −(a+b)；局部 = fp.py 的 to_local(世界, c, face)，Blender (bx, by) = (lx, −lz)。'
                 '原 loc(s, t) = loc0 + a·s + b·t（世界 xz）。檐口 18.4 米，大穹顶尖顶约 33 米。店面里的暖光面 lit_ly 带 lit=1。'},
          open(os.path.join(ROOT, 'assets', 'bld', 'laiya.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

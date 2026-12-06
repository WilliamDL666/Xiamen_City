# 观光客机：白色中型窄体双发（生图建模 2026-12-05，总策划第三期第 2 批；机场是地编的 v2/airport.js）
# blender -b -P tools/v2/bld/b_airliner.py   → assets/bld/airliner.glb
# 尺寸照 A320 这一级（不照任何一家的涂装）：机长 37.6 米、翼展 35.8 米、机高 11.8 米、机身直径 3.95 米、后掠 25°、上反 5°；
#   白色机身、机身中部一条海蓝色腰线（不要航空公司标志和文字）、深色舷窗一排、翼尖小翼、两台翼下发动机
# glb 节点（glTF 里机头朝 +Z、+Y 朝上，原点 = 主起落架正下方的地面，起飞抬头就绕这一点转）：
#   body   机身、机翼、尾翼、发动机、航行灯（灯材质名带 light，lit=1）
#   gear   起落架（前轮 + 两组主轮），起飞后收起（游戏里藏掉）
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib, bpy, bmesh
from mathutils import Vector
V = Vector
reset()
WH = mat('air_white', '#f4f5f3', .38); ST = mat('air_stripe', '#1f6fb2', .4)
GR = mat('air_grey', '#b9bec3', .4, .5); DK = mat('air_dark', '#2b2d31', .5); TY = mat('air_tire', '#26282b', .85)
LR, LG, LW = mat('air_light_red', '#ff3a2e', .3, 0, 1.6, lit=True), mat('air_light_green', '#3aff7a', .3, 0, 1.6, lit=True), mat('air_light_white', '#ffffff', .3, 0, 1.6, lit=True)


def group(name, objs):
    emp = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(emp)
    for o in objs: o.name = f'{name}__{o.data.materials[0].name}'; o.parent = emp
    return emp


# ---------------- 机身：沿 Y 放样（机头 −Y），截面圆、尾锥往上翘 ----------------
# 用户要求内外玻璃全部移除：舷窗直接开孔，驾驶舱原风挡区域也不再生成玻璃面。
SEC0 = [(-20.3, .05, 3.0), (-20.05, .55, 3.05), (-19.5, 1.05, 3.12), (-19.0, 1.30, 3.17), (-18.6, 1.48, 3.22), (-18.0, 1.67, 3.27), (-17.3, 1.82, 3.32), (-16.95, 1.851, 3.336), (-16.05, 1.93, 3.379), (-15.6, 1.97, 3.4), (7.5, 1.97, 3.4),
        (10.0, 1.78, 3.62), (12.5, 1.35, 3.98), (15.0, .82, 4.4), (17.3, .26, 4.75)]
# 舷窗尺寸照原模型：30 × 43 厘米，中心高3.96；内侧圆角窗框由客舱模型保留。
WIN_ZC, WIN_HW, WIN_HH = 3.96, .15, .215
WINS = []
y = -15.2
while y < 7.8:
    if not (-6.0 < y < -5.0 or 2.2 < y < 3.2): WINS.append(y)
    y += .76
ys = sorted(set([q[0] for q in SEC0] + [y + d for y in WINS for d in (-WIN_HW, WIN_HW)]))
def section(y):
    for (ya, ra, ca), (yb, rb, cb) in zip(SEC0, SEC0[1:]):
        if ya <= y <= yb:
            t = (y - ya) / (yb - ya); return y, ra + (rb - ra) * t, ca + (cb - ca) * t
SEC = [section(y) for y in ys]
NS = 28
angs = [k / NS * math.tau for k in range(NS)]
for z in (WIN_ZC - WIN_HH, WIN_ZC + WIN_HH):
    a = math.asin((z - 3.4) / (1.97 * 1.03)); angs.extend([a, math.pi - a])
angs = sorted(set(angs)); rings = []
for y, r, zc in SEC:
    rings.append([(V((math.cos(a) * r, y, zc + math.sin(a) * r * 1.03)), zc, r) for a in angs])
for i in range(len(rings) - 1):
    A, B = rings[i], rings[i + 1]
    for k in range(len(angs)):
        kn = (k + 1) % len(angs); p = [A[k][0], B[k][0], B[kn][0], A[kn][0]]
        c = sum(p, V()) / 4; zc = (A[0][1] + B[0][1]) / 2; rr = max(A[0][2], B[0][2]); rel = (c.z - zc) / max(rr, .01)
        if -19.6 < c.y < -18.5 and rel > .3: continue                         # 驾驶舱风挡已去掉，保留开口
        if c.x > .8 and -16.95 < c.y < -16.05 and 2.6 < c.z < 4.8: continue    # 左前门原门洞
        if abs(c.x) > 1.5 and WIN_ZC - WIN_HH < c.z < WIN_ZC + WIN_HH and any(abs(c.y - y) < WIN_HW - 1e-6 for y in WINS): continue
        m = ST if (-.36 < rel < -.12 and -17.6 < c.y < 13 and abs(c.x) > .5) else WH
        bm = bm_of(m); vs = [bm.verts.new(q) for q in p]; bm.faces.new(vs)
# 门框仍使用贴合机身的浅灰面，已取消舷窗玻璃片。

def hull_x(z, off=0.0, R=1.97, zc=3.4):
    return math.sqrt(max(0.0, R ** 2 - ((z - zc) / 1.03) ** 2)) + off


def hull_patch(pts, s, m, off=.012, th=.02, R=1.97, zc=3.4):
    bm = bm_of(m)
    a = [bm.verts.new(V((s * hull_x(z, off, R, zc), y, z))) for y, z in pts]; b = [bm.verts.new(V((s * hull_x(z, off - th, R, zc), y, z))) for y, z in pts]
    bm.faces.new(a); bm.faces.new(b[::-1]); n = len(pts)
    for i in range(n): bm.faces.new((a[i], a[(i + 1) % n], b[(i + 1) % n], b[i]))


# 左前门门框：门洞四周一圈浅灰（门洞 y −16.95～−16.05、z 2.8～4.75）
for (ya, yb, za, zb) in ((-17.02, -16.95, 2.8, 4.8), (-16.05, -15.98, 2.8, 4.8), (-17.02, -15.98, 4.72, 4.8)):
    hull_patch([(ya, za), (yb, za), (yb, zb), (ya, zb)], 1, GR, off=.015, th=.05, R=1.89, zc=3.36)
cyl(0, 17.6, 4.75, .1, .35, GR, 10, axis='Y', r2=.27)                                       # 尾锥 APU 排气口（封住机身尾巴）


# ---------------- 翼面：两头各一个截面（前缘点、弦长、厚度），拉成一块楔形板 ----------------
def slab(root, tip, m=WH):
    """root / tip = (x, y_le, z, chord, thick)：x 横向、y 前缘、z 高度；返回 8 点楔形板"""
    bm = bm_of(m); P = []
    for x, yle, z, c, t in (root, tip):
        P += [V((x, yle, z + t / 2)), V((x, yle + c, z + t * .15)), V((x, yle + c, z - t * .15)), V((x, yle, z - t / 2))]
    vs = [bm.verts.new(p) for p in P]
    for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        bm.faces.new([vs[i] for i in f])


def vslab(root, tip, m=WH):
    """竖着的板（垂尾、翼尖小翼）：root / tip = (x, y_le, z, chord, thick)，厚度沿 x"""
    bm = bm_of(m); P = []
    for x, yle, z, c, t in (root, tip):
        P += [V((x - t / 2, yle, z)), V((x - t * .15, yle + c, z)), V((x + t * .15, yle + c, z)), V((x + t / 2, yle, z))]
    vs = [bm.verts.new(p) for p in P]
    for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        bm.faces.new([vs[i] for i in f])


sw, dh = math.tan(math.radians(25)), math.tan(math.radians(5))
for s in (-1, 1):
    span = 16.1
    slab((s * 1.7, -3.6, 2.15, 6.2, .62), (s * 17.9, -3.6 + span * sw, 2.15 + span * dh, 1.6, .16))                 # 主翼
    vslab((s * 17.95, -3.6 + span * sw + .1, 2.15 + span * dh, 1.4, .14), (s * 18.15, -3.6 + span * sw + 1.0, 2.15 + span * dh + 2.3, .5, .06))   # 翼尖小翼
    sph(s * 17.95, -3.6 + span * sw + .2, 2.15 + span * dh, .12, LR if s > 0 else LG, 8)                            # 航行灯：左红右绿（机头朝 −Y，+X 是左）
    hs = 5.35; slab((s * .9, 12.6, 4.25, 3.6, .3), (s * 6.25, 12.6 + hs * math.tan(math.radians(30)), 4.25 + hs * math.tan(math.radians(6)), 1.4, .1))   # 平尾
    # 发动机：短舱 + 进气口 + 尾锥 + 吊挂
    ex, yi, ez = s * 5.75, -5.6, 1.5                                                       # 短舱从 yi 到 yi+4.3（cyl 横放沿 −Y 伸）
    cyl(ex, yi + 4.3, ez, 1.1, 4.3, WH, 24, axis='Y'); cyl(ex, yi + .1, ez, 1.15, .4, GR, 24, axis='Y')   # 短舱、进气口唇口
    cyl(ex, yi - .02, ez, .98, .08, DK, 20, axis='Y'); cyl(ex, yi + 5.3, ez, .25, 1.0, GR, 16, axis='Y', r2=.7)   # 风扇（往里缩）、尾喷锥
    box(ex, -3.4, 2.45, .3, 3.6, .3, WH)                                              # 吊挂
vslab((0, 11.3, 4.9, 5.6, .5), (0, 14.9, 11.6, 1.9, .2))                                   # 垂尾
sph(0, 17.3, 4.75, .1, LW, 8); sph(0, -1.0, 5.42, .14, LR, 8); sph(0, 0, 1.38, .14, LR, 8)   # 尾灯、背上 / 肚子下的红色防撞灯
build(0.0)
body = group('body', [o for o in bpy.data.objects if o.type == 'MESH' and o.parent is None])

# ---------------- 起落架 ----------------
cyl(0, -12.6, .38, .09, 1.2, GR, 10)                                                       # 前起落架（前后轮距约 12.6 米）
cyl(-.32, -12.6, .38, .37, .24, TY, 14, axis='X'); cyl(.08, -12.6, .38, .37, .24, TY, 14, axis='X')
for s in (-1, 1):
    cyl(s * 3.8, 0, .58, .13, 1.6, GR, 10)                                                 # 主起落架支柱
    for d in (-.5, .5): cyl(s * 3.8 + d - .15, 0, .58, .58, .32, TY, 16, axis='X')
build(0.0)
gear = group('gear', [o for o in bpy.data.objects if o.type == 'MESH' and o.parent is None])
n = tri_count(); fp = export('airliner')
print('EXPORTED airliner', n, fp, flush=True)
if 'norender' not in ARGS: render('airliner', dist=62, elev=22, res=(1400, 900))

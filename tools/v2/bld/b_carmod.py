# 改车小件：轮毂 2 种、白鹭车贴、碳纤尾翼（生图建模 2026-12-05，总策划第三期；商品 id 照 v2/data/content/shop_items.json 的 car）
# blender -b -P tools/v2/bld/b_carmod.py [-- norender]   → assets/bld/carmod_<id>.glb × 4 + docs/img/改车/小件_blender.png
# 都按「单位尺寸」做，v2/carmod.js 按每台车量出来的尺寸缩放、对齐：
#   carmod_wheel_silver / carmod_wheel_bronze：轮毂（不含轮胎），外圈半径 1，轴沿 X，正面（朝车外）在 x = 0、往里到 x = −0.35
#     银色多辐：10 组细双辐 + 抛光唇边；古铜：复古五辐 + 5 颗轮毂螺母
#   carmod_sticker_egret：白鹭展翅（往 +X 飞），平贴在 XY 平面、正面朝 +Z，宽约 1；白色鸟身 + 深海军蓝描边（白车上也看得见）、黄嘴、黑脚
#   carmod_spoiler_carbon：碳纤尾翼，宽 1.4 米（x），原点在两根立柱底面中间，翼面在 0.2 米高，车头方向 +Z
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib, bpy, bmesh
from mathutils import Vector, Matrix
V = Vector


def P(a, r, x):   # 轮毂：轴沿 X，(角度, 半径) 在 YZ 平面
    return V((x, math.cos(a) * r, math.sin(a) * r))


def ring(r0, r1, x0, x1, m, seg=40):
    """环（外半径 r1、内半径 r0），x0..x1 厚"""
    bm = bm_of(m); L = []
    for x in (x0, x1):
        L.append([bm.verts.new(P(k / seg * math.tau, r1, x)) for k in range(seg)]); L.append([bm.verts.new(P(k / seg * math.tau, r0, x)) for k in range(seg)])
    o0, i0, o1, i1 = L
    for k in range(seg):
        n = (k + 1) % seg
        for a, b in ((o0, o1), (i1, i0), (o1, i1), (i0, o0)):
            bm.faces.new((a[k], a[n], b[n], b[k]))


def spoke(a, r0, r1, w0, w1, x, d, m):
    """一根辐条：从 r0 到 r1，宽 w0 → w1（切向），厚 d（沿 X，正面在 x）"""
    bm = bm_of(m); t = V((0, -math.sin(a), math.cos(a))); vs = []
    for xx in (x, x - d):
        for r, w in ((r0, w0), (r1, w1)):
            c = P(a, r, xx); vs += [c - t * w / 2, c + t * w / 2]
    vs = [bm.verts.new(v) for v in vs]
    for f in ((0, 1, 3, 2), (4, 6, 7, 5), (0, 2, 6, 4), (1, 5, 7, 3), (0, 4, 5, 1), (2, 3, 7, 6)):
        bm.faces.new([vs[i] for i in f])


def disc(r, x0, x1, m, seg=32):
    bm = bm_of(m)
    M = Matrix.Translation((x0, 0, 0)) @ Matrix.Rotation(math.pi / 2, 4, 'Y') @ Matrix.Translation((0, 0, (x1 - x0) / 2))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r, depth=x1 - x0, matrix=M)


# ---------------- 银色多辐 ----------------
reset()
SV = mat('mod_silver', '#cfd3d8', .25, .85); DK = mat('mod_barrel', '#2b2d31', .6, .3); SV2 = mat('mod_silver_dark', '#9aa0a6', .35, .8)
disc(.9, -.35, -.06, DK)                                     # 里面的轮辋筒（深色，透过辐条看到）
ring(.86, 1.0, -.08, 0, SV)                                  # 抛光唇边
for k in range(10):
    a = k / 10 * math.tau
    for da in (-.07, .07): spoke(a + da, .2, .88, .07, .05, -.02, .07, SV)
disc(.24, -.1, -.01, SV2, 24); disc(.1, -.02, .015, SV, 16)  # 中心盖
build(0.0); print('EXPORTED', export('carmod_wheel_silver'), tri_count(), flush=True)

# ---------------- 古铜复古五辐 ----------------
reset()
BZ = mat('mod_bronze', '#8a6a3e', .35, .75); DK = mat('mod_barrel', '#2b2d31', .6, .3); NT = mat('mod_nut', '#c9ccd0', .3, .85)
disc(.9, -.35, -.06, DK)
ring(.84, 1.0, -.1, 0, BZ)
for k in range(5):
    a = k / 5 * math.tau + math.pi / 2
    spoke(a, .25, .86, .34, .2, -.03, .1, BZ)
disc(.3, -.12, -.02, BZ, 24); disc(.12, -.03, .01, BZ, 16)
for k in range(5):
    a = (k + .5) / 5 * math.tau + math.pi / 2; c = P(a, .19, 0)
    bm = bm_of(NT); bmesh.ops.create_cone(bm, cap_ends=True, segments=6, radius1=.035, radius2=.035, depth=.05, matrix=Matrix.Translation((-.0, c.y, c.z)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'))
build(0.0); print('EXPORTED', export('carmod_wheel_bronze'), tri_count(), flush=True)

# ---------------- 白鹭车贴：Blender XZ 平面（glTF XY），正面朝 −Y（glTF +Z）----------------
reset()
WT = mat('mod_sticker_white', '#f7f6f1', .5); NV = mat('mod_sticker_navy', '#24405e', .5); YL = mat('mod_sticker_beak', '#e0b030', .5); BK = mat('mod_sticker_leg', '#2b2d31', .5)


def flat(pts, y, m):
    bm = bm_of(m); vs = [bm.verts.new((x, y, z)) for x, z in ccw(pts)]
    f = bm.faces.new(vs); bmesh.ops.triangulate(bm, faces=[f], quad_method='BEAUTY', ngon_method='BEAUTY')


def ell2(cx, cz, a, b, n=28, rot=0.0):
    c, s = math.cos(rot), math.sin(rot)
    return [(cx + math.cos(t) * a * c - math.sin(t) * b * s, cz + math.cos(t) * a * s + math.sin(t) * b * c) for t in (k / n * math.tau for k in range(n))]


def thick(path, w):
    """折线加粗成多边形"""
    L, R = [], []
    for i, p in enumerate(path):
        q0, q1 = V(path[max(0, i - 1)]), V(path[min(len(path) - 1, i + 1)]); d = (q1 - q0).normalized(); n = V((-d.y, d.x)) * (w / 2)
        L.append((p[0] + n.x, p[1] + n.y)); R.append((p[0] - n.x, p[1] - n.y))
    return L + R[::-1]


body = ell2(0, 0, .23, .075, 32, .08)
neck = thick([(.16, .04), (.22, .09), (.25, .14), (.29, .16), (.34, .15)], .055)
head = ell2(.355, .145, .045, .035, 20)
beak = [(.39, .155), (.56, .13), (.39, .125)]
wing_up = [(-.1, .05), (-.2, .2), (-.3, .36), (-.2, .4), (-.06, .43), (.04, .4), (.1, .3), (.12, .1), (.04, .06)]
wing_far = [(-.05, .03), (-.22, .12), (-.36, .2), (-.3, .1), (-.15, .0)]
tail = [(-.2, .02), (-.33, .05), (-.31, -.02), (-.2, -.03)]
legs = [thick([(-.17, -.04), (-.47, -.08)], .016), thick([(-.15, -.05), (-.45, -.11)], .016)]
for shp in (body, head, wing_up, wing_far, tail):
    flat(offset(shp, .022), 0, NV)
flat(offset(neck, .02), 0, NV)
for shp in (body, neck, head, wing_up, wing_far, tail):
    flat(shp, -.002, WT)
for k in range(4):                                           # 翅膀上几道羽毛线（海军蓝细线）
    x0 = -.27 + k * .075; flat(thick([(x0 + .06, .12 + k * .01), (x0, .36 - k * .02)], .008), -.003, NV)
flat(beak, -.003, YL)
for lg in legs: flat(lg, -.001, BK)
flat(ell2(.37, .152, .009, .009, 10), -.004, BK)           # 眼睛
build(0.0); print('EXPORTED', export('carmod_sticker_egret'), tri_count(), flush=True)

# ---------------- 碳纤尾翼 ----------------
reset()
CB = mat('mod_carbon', '#25272b', .32, .35); CB2 = mat('mod_carbon_edge', '#3a3d42', .4, .4)
bm = bm_of(CB)
# 翼面：前缘略高（Blender 前 = −Y），弦长 0.3、厚 0.035
for x0, x1 in ((-.7, .7),):
    vs = []
    for x in (x0, x1):
        vs += [V((x, -.15, .245)), V((x, .15, .215)), V((x, .15, .195)), V((x, -.15, .215))]
    vs = [bm.verts.new(v) for v in vs]
    for f in ((0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)):
        bm.faces.new([vs[i] for i in f])
for s in (-1, 1):
    box(s * .42, .02, 0, .035, .12, .215, CB2)             # 立柱
    box(s * .705, 0, .17, .018, .36, .11, CB)               # 端板
build(0.0); print('EXPORTED', export('carmod_spoiler_carbon'), tri_count(), flush=True)

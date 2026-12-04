# 海上世界摩天轮：转盘 + 吊舱（生图建模 2026-12-05，总策划第三期第 2 批；底座和 A 字架是地编的 v2/seaworld.js）
# blender -b -P tools/v2/bld/b_ferris.py [-- norender]   → assets/bld/ferris.glb
# 尺寸照 seaworld.js 的 FERRIS：半径 R = 40 米（直径 80 米，总策划设计稿「直径约 80 米，36 个吊舱」）、36 个吊舱；
#   A 字架在轮子前后各 6.5 米 → 轮子两圈轮辋前后各 3.5 米（宽 7 米），轮毂罩半径 2.4 米 → 转盘轮毂圈半径 3 米；
#   吊舱挂在轮辋上的横梁下面，舱底比挂点低 3.1 米（最低处舱底 ≈ 站台面 3.8 米）
# glb 里两个节点（glTF：轮子在 XY 平面，绕本地 Z 轴转；+Y 朝上）：
#   wheel  轮辋两圈 + 内圈 + 轮辐（从轮毂两头斜拉到两圈轮辋）+ 两圈之间的横梁和斜撑 + 轮毂圈；原点在轮心
#   cabin  一个吊舱；原点在挂点（横梁中点），舱身往下挂；舱身材质 ferris_cabin 是白色，游戏里按实例染色
# 灯（夜里彩色、会变色）在 v2/ferris.js 里按 R、n 程序生成，方便逐个变色
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib, bpy
from mathutils import Vector
V = Vector
R, N, HW, HUB = 40.0, 36, 3.5, 3.0      # 半径、吊舱数、轮辋前后半宽、轮毂圈半径
CAB_H, CAB_W, CAB_D = 2.6, 2.3, 2.3     # 吊舱高、宽（沿切线）、深（沿轴）


def group(name, objs):
    emp = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(emp)
    for o in objs: o.name = f'{name}__{o.data.materials[0].name}'; o.parent = emp
    return emp


def P(a, r, y):   # Blender 里轮子在 XZ 平面、轴沿 Y：角度 a、半径 r、轴向 y
    return V((math.cos(a) * r, y, math.sin(a) * r))


reset()
# ---------------- 转盘 ----------------
W = mat('ferris_white', '#eef1f4', .45, .2); G = mat('ferris_grey', '#9aa2a8', .45, .4); C = mat('ferris_cable', '#c9ced3', .4, .5)
seg = 108
for y in (-HW, HW):                                             # 两圈轮辋（方截面钢管）
    for k in range(seg):
        a0, a1 = k / seg * math.tau, (k + 1) / seg * math.tau
        bar(P(a0, R, y), P(a1, R, y), .55, .55, W, up=(0, 1, 0))
        bar(P(a0, R - 1.6, y), P(a1, R - 1.6, y), .3, .3, W, up=(0, 1, 0))                     # 内圈（和外圈一起像桁架）
for k in range(N * 2):                                          # 内外圈之间的短撑
    a = k / (N * 2) * math.tau
    for y in (-HW, HW): bar(P(a, R - 1.6, y), P(a, R, y), .22, .22, W, up=(0, 1, 0))
for k in range(N):                                              # 吊舱横梁（挂点）+ 两圈之间的斜撑
    a = k / N * math.tau; a2 = (k + .5) / N * math.tau
    bar(P(a, R, -HW), P(a, R, HW), .35, .35, W)
    bar(P(a, R - .8, -HW), P(a2, R - .8, HW), .18, .18, W); bar(P(a2, R - .8, -HW), P(a, R - .8, HW), .18, .18, W)
for k in range(N):                                              # 轮辐：从轮毂两头斜拉到对面那圈轮辋（交叉，真摩天轮的拉索式）
    a = (k + .5) / N * math.tau
    for y0, y1 in ((-HW - .6, HW), (HW + .6, -HW)):
        bar(P(a, HUB, y0), P(a, R - 1.6, y1), .12, .12, C)
    for y in (-HW, HW): bar(P(a + math.pi / N, HUB, y * 1.15), P(a + math.pi / N, R - 1.6, y), .14, .14, C)
for y in (-HW - .6, HW + .6):                                   # 轮毂两头的圆盘（套在地编的轮毂罩外面）
    cyl(0, y - .3, 0, HUB + .4, .6, G, 32, axis='Y')
build(0.0)
wheel = group('wheel', [o for o in bpy.data.objects if o.type == 'MESH' and o.parent is None])

# ---------------- 吊舱（原点在挂点）----------------
CB = mat('ferris_cabin', '#f4f4f2', .45); GL = mat('ferris_glass', '#9cc4d8', .08, .15, alpha=.4, glass=True); FR = mat('ferris_frame', '#e8ecef', .4, .3)
z0 = -.5 - CAB_H                                                # 舱底
cyl(0, -CAB_D / 2 - .1, 0, .12, CAB_D + .2, FR, 10, axis='Y')   # 挂轴套
for s in (-1, 1): bar(V((s * .5, 0, -.05)), V((s * .7, 0, -.5)), .1, .1, FR)                    # 吊臂
box(0, 0, z0 + CAB_H - .25, CAB_W * .9, CAB_D * .9, .25, CB)    # 顶盖
sph(0, 0, z0 + CAB_H - .02, .32, CB, 12, half=True)             # 顶上的小圆罩
box(0, 0, z0, CAB_W, CAB_D, .7, CB)                             # 下半截（实心舱壁）
box(0, 0, z0 - .12, CAB_W * .8, CAB_D * .8, .12, CB)            # 舱底收一圈
box(0, 0, z0 + .7, CAB_W * .98, CAB_D * .98, CAB_H - .95, GL)   # 一圈玻璃窗
for sx in (-1, 1):                                              # 四根竖框
    for sy in (-1, 1): box(sx * CAB_W * .47, sy * CAB_D * .47, z0 + .7, .1, .1, CAB_H - .95, FR)
build(0.0)
cabin = group('cabin', [o for o in bpy.data.objects if o.type == 'MESH' and o.parent is None])
n = tri_count(); fp = export('ferris')
print('EXPORTED ferris', n, fp, flush=True)

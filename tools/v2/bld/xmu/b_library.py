# 厦门大学图书馆（生图建模 2026-12-11，厦大精修第 ② 批）
# 依据：Esri 卫星图（几块三四层的楼围着中间一个庭院，大部分是平屋顶花园，西边一座高一点的塔楼、
#   中间和南边几块是橙红瓦四坡顶；东边一条斜着的翼楼，两头是橙红瓦的亭子）+ OSM 409154036 对范围
# 体块直接按世界坐标量（X, Z），原点 (176.5, 186.6)，不转角；主入口朝南（南楼正中）
# 用法：blender -b -P tools/v2/bld/xmu/b_library.py [-- norender] → assets/xmu/lib_main.glb
import os, sys, json, math
sys.path.insert(0, os.path.dirname(__file__))
import jg
from jg import m, windows, band, pilasters, balustrade, roof_hip, roof_xieshan, lib
from lib import box, mat

C0 = (176.5, 186.6)
FH, PL = 4.0, .6
COLL = []                         # 碰撞多边形（游戏本地 [lx, lz]）

def L(X, Z): return X - C0[0], -(Z - C0[1])

def setup():
    lib.reset()
    lib.OUT_GLB = os.path.join(lib.ROOT, 'assets', 'xmu'); lib.OUT_IMG = os.path.join(lib.ROOT, 'docs', 'img', 'xmu')
    jg.M.clear()
    for k in ('stone', 'glass', 'tile2', 'brick'): lib.bevel(m(k), 0)
    return mat('jg_soffit', '#8f8676', .9), mat('jg_lawn', '#6f8a4f', .95)

def block(X0, X1, Z0, Z1, nf, roof, SOF, LAWN, colw=3.4, hide=()):
    """一块楼：X0..X1 × Z0..Z1（世界坐标），nf 层；roof='lawn' 屋顶花园 + 女儿墙，'hip' 橙红瓦四坡；hide 里是不贴窗的面（'n','s','e','w'）"""
    G, ST, BR, TI, TI2 = m('granite'), m('stone'), m('brick'), m('tile'), m('tile2')
    x0, y1 = L(X0, Z0); x1, y0 = L(X1, Z1)          # 世界 Z 小 = 北 = Blender y 大
    EV = PL + FH * nf; cx, cy, w, d = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    COLL.append([[x0, -y0], [x1, -y0], [x1, -y1], [x0, -y1]])
    box(cx, cy, 0, w, d, EV, G)
    sides = {'s': ((x0, y0), (x1, y0)), 'n': ((x1, y1), (x0, y1)), 'w': ((x0, y1), (x0, y0)), 'e': ((x1, y0), (x1, y1))}
    for k, (a, b) in sides.items():
        if k in hide: continue
        Ls = math.dist(a, b)
        windows(a, b, PL, FH, nf, max(1, round(Ls / (5.6 if nf < 5 else 4.2))), ww=1.6 if roof == 'hip' else 4.6, wh=2.4, arch_top=roof == 'hip', sill=.7, frame=k == 's' and roof == 'hip', surround=roof == 'hip')   # 平顶楼是后来的现代楼：宽窗、不带红砖窗套
        if roof == 'hip':
            for f in range(1, nf): band(a, b, PL + FH * f - .05, BR, h=.3, out=.1)
        band(a, b, EV - .4, ST, h=.45, out=.3)
        pilasters(a, b, PL, EV - .45, max(1, round(Ls / 8.5)), BR, w=.7, out=.15)     # 红砖壁柱（照片：米黄墙、红砖线条）
        band(a, b, PL, BR, h=.5, out=.15)
    if roof == 'lawn':
        box(cx, cy, EV, w - 1.2, d - 1.2, .15, LAWN)
        for k, (a, b) in sides.items(): band(a, b, EV, ST, h=1.0, out=.0)        # 女儿墙
    else:
        roof_hip(cx, cy, w, d, EV, min(w, d) * .28, TI, TI2, ov=.9, soffit=SOF)
    return EV

SOF, LAWN = setup()
block(112, 140, 135, 235, 4, 'hip', SOF, LAWN, hide='e')                 # 西楼（长条）
block(116, 137, 168, 200, 6, 'hip', SOF, LAWN)                            # 西边塔楼
block(115, 160, 130, 157, 3, 'hip', SOF, LAWN, hide='s')                 # 西北附楼
for X, Z in ((126, 141), (148, 141)): block(X - 6, X + 6, Z - 6, Z + 6, 4, 'hip', SOF, LAWN)   # 西北两个小瓦顶
block(140, 236, 157, 180, 4, 'hip', SOF, LAWN)                           # 北楼
block(175, 206, 180, 230, 4, 'hip', SOF, LAWN, hide='n')                 # 中楼
block(178, 202, 184, 203, 5, 'hip', SOF, LAWN)                            # 中楼的瓦顶阅览大厅
block(206, 231, 180, 214, 3, 'hip', SOF, LAWN, hide='nw')                # 东楼
block(140, 175, 205, 230, 3, 'hip', SOF, LAWN, hide='e')                 # 南楼（西半）
block(179, 201, 206, 224, 4, 'hip', SOF, LAWN, hide='n')                  # 南楼正中瓦顶（主入口）
# 东边斜翼楼 + 两头的瓦顶亭子
ST, G2 = m('stone'), m('granite2')
a = L(240, 182); b = L(223, 226); ux, uy = b[0] - a[0], b[1] - a[1]; Lw = math.hypot(ux, uy); rz = math.atan2(uy, ux)
mx, my = (a[0] + b[0]) / 2, (a[1] + b[1]) / 2
nx, ny = uy / Lw, -ux / Lw
box(mx, my, 0, Lw, 11, PL + FH * 3, m('granite'), rz=rz)
COLL.append([[a[0] + nx * 6 * sg, -(a[1] + ny * 6 * sg)] for sg in (1, -1)] + [[b[0] + nx * 6 * sg, -(b[1] + ny * 6 * sg)] for sg in (-1, 1)])
nx, ny = uy / Lw, -ux / Lw
for sgn in (1, -1):
    p0 = (a[0] + nx * 5.5 * sgn, a[1] + ny * 5.5 * sgn); p1 = (b[0] + nx * 5.5 * sgn, b[1] + ny * 5.5 * sgn)
    if sgn < 0: p0, p1 = p1, p0
    windows(p0, p1, PL, FH, 3, round(Lw / 4.5), ww=1.5, wh=2.3, frame=False)
    band(p0, p1, PL + FH * 3 - .4, ST, h=.45, out=.3)
ex, ey = (math.cos(rz) * Lw / 2, math.sin(rz) * Lw / 2)
for s in (-1, 1):
    px, py = mx + ex * s * .92, my + ey * s * .92
    box(px, py, 0, 14, 14, PL + FH * 4, m('granite'), rz=rz)
    roof_xieshan(px, py, 14, 14, PL + FH * 4, 5.0, m('tile'), m('tile2'), m('brick'), ov=1.0, lift=.8, axis='y', soffit=SOF)
# 斜翼楼的四坡瓦顶：先在原点沿 x 轴做，再把新加的顶点转到翼楼的位置和角度
from mathutils import Matrix as _Mx
_mats = (m('tile'), m('tile2'), SOF); _n0 = [len(lib.bm_of(_mm).verts) for _mm in _mats]
roof_hip(0, 0, Lw, 11, PL + FH * 3, 3.2, m('tile'), m('tile2'), ov=.9, soffit=SOF)
_T = _Mx.Translation((mx, my, 0)) @ _Mx.Rotation(rz, 4, 'Z')
for _mm, _k in zip(_mats, _n0):
    _b = lib.bm_of(_mm); _b.verts.ensure_lookup_table()
    for _v in _b.verts[_k:]: _v.co = _T @ _v.co
# 主入口（南楼正中，朝南）：雨篷 + 四柱 + 台阶 + 玻璃门
ex0, ey0 = L(190, 224)
for dx in (-4.5, -1.5, 1.5, 4.5): jg.column(ex0 + dx, ey0 - 3.2, PL, 5.0, r=.3, seg=8)
box(ex0, ey0 - 1.8, PL + 5.0, 12, 4.4, .4, ST)
box(ex0, ey0 - .05, PL, 4.0, .12, 3.2, m('glass'))
for i in range(3): box(ex0, ey0 - 4.3 - i * .45, 0, 12, .45, PL * (3 - i) / 3, G2)
n = jg.finish('lib_main')
json.dump({'c': list(C0), 'face': 0, 'door': [190, 224 + 4.5], 'coll': [[[round(a, 2), round(b, 2)] for a, b in q] for q in COLL]}, open(os.path.join(lib.OUT_GLB, 'lib_main.json'), 'w'), indent=1)
print('TRIS lib_main', n, flush=True)

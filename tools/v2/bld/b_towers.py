# 世茂海峡大厦双子塔（A 塔 300 米 / B 塔 263 米）+ 三层世茂商场裙楼 + 西侧帆形副楼和顶上圆鼓
# 依据：实景照片 参考图/01_双子塔_远景（侧面看：一边笔直、一边弧线收到尖顶 = 帆形斜切顶，细横带很密）、
#       02_双子塔_黄昏（正面看：子弹头尖顶、立面中间一道竖缝、下半截一道弧线扫到墙角）；生成参考图 01（裙楼米白石材 + 玻璃带、
#       正中弧形雨棚、两塔之间玻璃拱顶中庭、屋顶花园、塔冠银色竖鳍）。尺寸全部从现有 assets/towers/towers.glb、mall.glb 量出来：
#   · A 塔（西，x<0）：平面中心 (-45, 0)，半长 27（沿 X）× 半宽 19（沿 Y）的超椭圆（指数 1.7，比椭圆略尖，和旧模型截面一致），
#     玻璃顶 300 米、尖 302 米；B 塔（东）：中心 (45, 0)，26 × 18.5，尖 263 米
#   · 收分规律照旧模型逐层量出的表：截面整体按系数 s(z) 缩小，并向尖点（A 塔 (-54.2,-17)、B 塔 (35.3,-16.5)）靠拢
#     → -Y 一侧几乎笔直到顶、+Y 一侧弧线收顶（帆形）。tower.js 取塔楼网格各高度的截面做 37/45/55/58 层楼板，所以轮廓、层高（3.3 米）都没动
#   · 商场：圆角矩形 x -98~98、y -46~52（圆角 20），屋面 23 米（mall.js 的 TOP=23）；西翼 x -204~-92、y -12~36、高 10 米
#   · 正门在 +Y 面（mall.js / landmarks.js 里 lz=-55，Blender y=+55），门洞 x -3~13；弧形雨棚中心 (5, 60) 附近
#   · 帆形副楼：沿用旧模型的平面（x -196~-66 一条弯的板楼）和顶部高度曲线（52→167 米）；圆鼓 (-184, 11.4)、53.5~59.5 米
# 坐标系（和 towers.glb / mall.glb 完全一样，可以直接替换）：原点 = 两塔中点、地面（游戏里放在 g0-0.5）；X 沿两塔连线（+X 是 B 塔）；
#   Blender -Y = glTF +Z = 游戏本地 +lz。游戏里摆放：position = (W.towers.x, g0-0.5, W.towers.z)，rotation.y = W.towers.th。
#   注意这栋不走 fp.json 的「正面朝 -Y」约定：正门在 +Y。
# 刻意和生成参考图不同：参考图 B 塔在左边更矮 —— 这里按实景 / 旧模型，A 塔在西（-X）；商场顶上旧模型那圈 24~32 米的第四层盒子没做，
#   按参考图改成两塔之间的玻璃拱顶中庭 + 屋顶花园（商场里能走的只有 0~23 米，不受影响）。
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, prism, ring, loft, offset, rrect, ellipse, resample, mat, glass, P, bm_of, tree
from mathutils import Vector

lib.reset()
TAU = math.pi * 2

# ------------------------------------------------------------------ 材质（物体名 = 材质名；带 fins 的是银色竖鳍，带 drum 的是圆鼓）
gl_w = glass('tw_a_glass', '#5f8fb8', rough=.12, metal=.2)       # A 塔玻璃（单独一个物体：tower.js 取最高的玻璃网格做楼板）
gl_e = glass('tw_b_glass', '#6694bc', rough=.12, metal=.2)       # B 塔玻璃
band = bevel(mat('tw_band', '#dfe6ea', .45, .15), 0)              # 每层细横带
fins = bevel(mat('tw_fins', P['silver'], .3, .55), 0)             # 塔冠银色竖鳍、立面竖缝、弧线
mast = bevel(mat('tw_mast_fins', '#d8dde1', .35, .5), 0)          # 塔顶擦窗机架 / 天线
collar = bevel(mat('tw_collar', '#eef0f0', .5), 0)
stone = mat('mall_stone', '#efe6d4', .7)                          # 米白石材
stone2 = bevel(mat('mall_trim', '#f7f3ea', .55), 0)             # 白色压顶 / 檐口（圈多，不倒角）
mglass = glass('mall_glass', '#8fb9d6', rough=.1, metal=.2)
sglass = glass('mall_shop_glass', '#a9cfe6', rough=.08, metal=.15)
lit = mat('mall_lit', '#f5dcb0', .7, lit=True)                    # 橱窗后面的暖光面，夜里亮
mull = bevel(mat('mall_mull', '#d6dcdf', .45, .2), 0)
col = bevel(mat('mall_col', '#f8f7f3', .45), 0)
roofm = mat('mall_roof', '#c9cdc8', .85)
grass = bevel(mat('mall_grass', '#7cc47a', .9), 0)
bush = bevel(mat('mall_bush', '#5daa66', .85), 0)
planter = bevel(mat('mall_planter', '#d9cdb5', .7), 0)
sailg = glass('sail_glass', '#6492bb', rough=.12, metal=.2)
sailb = bevel(mat('sail_band', '#dfe6ea', .45, .15), 0)
drumg = glass('drum_glass', '#9cc3df', rough=.1, metal=.2)
drumc = mat('drum_cap', '#eef1f3', .35, .4)


# ------------------------------------------------------------------ 工具
def sup(cx, cy, a, b, n, N=1.7, t0=0.0):
    """超椭圆截面（|x/a|^N + |y/b|^N = 1），n 个点，逆时针"""
    o = []
    for k in range(n):
        t = t0 + TAU * k / n; c, s = math.cos(t), math.sin(t)
        o.append((cx + a * math.copysign(abs(c) ** (2 / N), c), cy + b * math.copysign(abs(s) ** (2 / N), s)))
    return o

def sup_pt(cx, cy, a, b, t, N=1.7):
    c, s = math.cos(t), math.sin(t)
    return (cx + a * math.copysign(abs(c) ** (2 / N), c), cy + b * math.copysign(abs(s) ** (2 / N), s))

def interp(tab, z):
    if z <= tab[0][0]: return tab[0][1]
    for (z0, v0), (z1, v1) in zip(tab, tab[1:]):
        if z <= z1: return v0 + (v1 - v0) * (z - z0) / (z1 - z0)
    return tab[-1][1]

def quad_strip(m, A, B):
    """两串 3D 点之间连一条四边形带"""
    bm = bm_of(m); va = [bm.verts.new(p) for p in A]; vb = [bm.verts.new(p) for p in B]
    for i in range(len(A) - 1): bm.faces.new((va[i], va[i + 1], vb[i + 1], vb[i]))

def poly_face(m, pts):
    bm = bm_of(m); bm.faces.new([bm.verts.new(p) for p in pts])


# ------------------------------------------------------------------ 塔楼
# 收分（第二轮精修）：旧模型量出来的表收成尖子弹头；实景照片 02 正面看是圆钝的头，
#   改成椭圆弧 s(z) = s1 + (1-s1)·√(1-t²)（t = 收分段里的相对高度），顶上留 s1 = 0.14 的小平台。
#   收分起点（A 141.9 / B 125.4 米）和顶高不变；同一高度的截面只比旧模型大（tower.js 的楼板、空中步道都按网格截面取，只会更宽松）
def round_tab(z0, top, s1=.14, n=16):
    o = [(z0, 1.0)]
    for i in range(1, n + 1):
        t = math.sin(math.pi / 2 * i / n)                                   # 越往顶取点越密
        o.append((z0 + (top - z0) * t, s1 + (1 - s1) * math.sqrt(max(0.0, 1 - t * t))))
    return o
TOWERS = [
    dict(key='a', cx=-45.0, a=27.0, b=19.0, px=-54.2, py=-17.0, top=300.0, tip=302.0, gl=gl_w, tab=round_tab(141.9, 300.0)),
    dict(key='b', cx=45.0, a=26.0, b=18.5, px=35.3, py=-16.5, top=260.7, tip=263.0, gl=gl_e, tab=round_tab(125.4, 260.7)),
]
FH = 3.3; Z0 = 21.0; NG = 32; NB = 24

def make_tower(T):
    s = lambda z: interp(T['tab'], z)
    def ctr(z):
        k = s(z); return T['px'] + (T['cx'] - T['px']) * k, T['py'] + (0 - T['py']) * k
    def sec(z, grow=0.0, n=NG):
        k = s(z); cx, cy = ctr(z); return sup(cx, cy, max(.05, T['a'] * k + grow), max(.05, T['b'] * k + grow), n)
    def pt(z, t, grow=0.0):
        k = s(z); cx, cy = ctr(z); x, y = sup_pt(cx, cy, T['a'] * k + grow, T['b'] * k + grow, t); return (x, y, z)
    # 玻璃塔身：直段只要两圈，收分段每层（3.3 米）一圈 —— tower.js 按这些圈取楼板轮廓
    zs = {Z0}
    k = 1
    while k * FH < T['top']:
        z = k * FH
        if z >= T['tab'][0][0] - FH: zs.add(round(z, 2))
        k += 1
    for z, _ in T['tab']:
        if z >= T['tab'][0][0] and z <= T['top']: zs.add(z)
    zs = sorted(zs)
    loft([(sec(z), z) for z in zs], T['gl'])
    # 每层一道细横带：楔形截面（往外挑 0.45 米），四边形少一半
    zc = next(z for z in zs if s(z) < .66)               # 塔冠起点
    k = 8
    while k * FH < zc - 1:
        z = k * FH; o = sec(z, .45, NB); iu = sec(z + .32, -.25, NB); il = sec(z - .32, -.25, NB)
        bm = bm_of(band); O = [bm.verts.new((x, y, z)) for x, y in o]; U = [bm.verts.new((x, y, z + .32)) for x, y in iu]; L = [bm.verts.new((x, y, z - .32)) for x, y in il]
        for i in range(NB):
            j = (i + 1) % NB
            bm.faces.new((U[i], U[j], O[j], O[i])); bm.faces.new((O[i], O[j], L[j], L[i]))
        k += 1
    # 塔冠：起点一道粗银环 + 12 根银色竖鳍顺着曲面收到尖顶
    ring(sec(zc, .9, NB), sec(zc, -.3, NB), zc - .6, zc + .6, fins)
    zl = [zc + (T['top'] - zc) * (1 - (1 - i / 9) ** 1.5) for i in range(10)]
    for i in range(12):
        t = TAU * i / 12 + .13
        P_ = [pt(z, t, .5) for z in zl]
        for p, q in zip(P_, P_[1:]): bar(p, q, .5, .9, fins)
    # 立面竖缝：-Y 那条笔直的帆边（从底到尖）、+Y 那条弧线背脊（翻过顶）
    for t in (-math.pi / 2, math.pi / 2):
        zz = [Z0] + [z for z in zs if z > T['tab'][0][0] - 10][::3] + [T['top']]
        P_ = [pt(z, t, .35) for z in zz]
        for p, q in zip(P_, P_[1:]): bar(p, q, .7, .7, fins)
    # 下半截一道弧线：从竖缝（约 150 米）扫到外侧墙角（实景黄昏照片里很明显）
    side = -1 if T['key'] == 'a' else 1
    for face in (-1, 1):
        P_ = []
        for i in range(13):
            u = i / 12; z = 150 * (1 - u) + (Z0 + 3) * u
            t0 = face * math.pi / 2; t1 = face * (.32 if side > 0 else math.pi - .32)      # 扫向外侧（离另一座塔远的那边）
            P_.append(pt(z, t0 + (t1 - t0) * u ** 1.6, .3))
        for p, q in zip(P_, P_[1:]): bar(p, q, .55, .55, fins)
    # 塔顶（第二轮精修，照实景照片 02）：不收成尖，最后 15~20 米收分放缓成圆钝的头，顶上一块小平台托着擦窗机（门式架 + 横担）
    kt = s(T['top']); cx_, cy_ = ctr(T['top'])
    ring(sec(T['top'], .5, NB), sec(T['top'], -.4, NB), T['top'] - .3, T['top'] + .6, fins)       # 顶沿银色收口
    prism(sec(T['top'], -.4, NB), T['top'] - .2, T['top'] + .35, mast)                            # 小平台
    gx = T['a'] * kt * .55
    for sx in (-1, 1): box(cx_ + sx * gx, cy_, T['top'] + .35, .5, .5, 3.2, mast)                 # 擦窗机门架两条腿
    bar((cx_ - gx - .4, cy_, T['top'] + 3.8), (cx_ + gx + .4, cy_, T['top'] + 3.8), .55, .55, mast) # 横梁
    bar((cx_, cy_ - 1.6, T['top'] + 4.3), (cx_, cy_ + 2.6, T['top'] + 4.3), .4, .4, mast)          # 吊臂
    cyl(cx_, cy_, T['top'] + 4.1, .18, T['tip'] - T['top'] + 2.5, mast, seg=6, r2=.08)             # 避雷针
    # 塔脚：出四层屋面（32.3 米）的一圈白色收口 + 环形花槽
    ZR = 32.3
    ring(sec(ZR, 1.2, NB), sec(ZR, -.3, NB), ZR - .8, ZR + 1.6, collar)
    ring(sec(ZR, 6.0, NB), sec(ZR, 4.8, NB), ZR - .1, ZR + 1.0, planter)
    ring(sec(ZR, 4.8, NB), sec(ZR, 1.6, NB), ZR - .1, ZR + .6, grass)
    for k2, (x, y, _) in enumerate(pt(ZR, TAU * i / 9 + .3, 3.2) for i in range(9)):
        if k2 % 3 == 0: tree(x, y, ZR + .6, 2.0)
        else: sph(x, y, ZR + 1.3, 1.1, bush, seg=8)

for T in TOWERS: make_tower(T)


# ------------------------------------------------------------------ 商场（三层，0~23 米）
MO = rrect(0, 3, 98, 49, 20, seg=8)
prism(offset(MO, -3.2), 0, 6.0, lit, cap_top=False)                   # 首层店堂的暖光面（2026-12-03：不要顶盖——顶盖横在商场中庭 6 米高处，挡住中庭往上看和扶梯口，用户截图「中庭看不到上面」）
prism(offset(MO, -1.3), 0, 6.2, sglass, cap_top=False)                # 首层橱窗玻璃（往里收 1.3 米，上面石材挑出来）
for p, t, nrm, s_ in resample(MO, 9.0):
    if 40 < p.y and -4 < p.x < 14: continue                            # 正门门洞
    q = p - nrm * .45; box(q.x, q.y, 0, .9, .9, 6.2, col, rz=math.atan2(t.y, t.x))
prism(MO, 6.2, 23.0, stone)
ring(offset(MO, 1.1), offset(MO, -.4), 6.0, 6.9, stone2)              # 首层上方挑檐
ring(offset(MO, .35), offset(MO, -.4), 11.0, 11.6, stone2)
ring(offset(MO, .35), offset(MO, -.4), 15.6, 16.2, stone2)
ring(offset(MO, .5), offset(MO, -.6), 22.6, 24.2, stone2)             # 女儿墙压顶
prism(offset(MO, -.6), 23.0, 23.25, roofm)

# 二三层玻璃带：只开在四条直边上，圆角是整块石材（参考图）；每 24 米一根石材壁柱分段
RIB = [(7.5, 10.6), (12.0, 15.2), (16.7, 21.6)]
SIDES = [((-78, -46), (78, -46)), ((98, -26), (98, 32)), ((78, 52), (-78, 52)), ((-98, 32), (-98, -26))]
for (x0, y0), (x1, y1) in SIDES:
    p0, p1 = Vector((x0, y0)), Vector((x1, y1)); L = (p1 - p0).length; t = (p1 - p0) / L; nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    nseg = max(1, round(L / 24)); sl = L / nseg
    for k in range(nseg):
        a, b = k * sl + 1.0, (k + 1) * sl - 1.0
        for za, zb in RIB:
            # 正门玻璃门厅那一段跳过
            ca, cb = p0 + t * a, p0 + t * b
            if y0 > 40 and max(ca.x, cb.x) > -12 and min(ca.x, cb.x) < 22:
                # 门厅两侧剩下的部分
                segs = [(a, b)]
                xa, xb = sorted((ca.x, cb.x)); parts = []
                if xa < -12: parts.append((xa, -12))
                if xb > 22: parts.append((22, xb))
                for u0, u1 in parts:
                    c = Vector(((u0 + u1) / 2, y0)) + nrm * .12
                    box(c.x, c.y, za, u1 - u0, .25, zb - za, mglass, 0)
                    n_ = max(1, round((u1 - u0) / 3.2))
                    for i in range(1, n_):
                        u = u0 + (u1 - u0) * i / n_; box(u, y0 + .3, za, .16, .3, zb - za, mull, 0)
                continue
            c = p0 + t * ((a + b) / 2) + nrm * .12
            box(c.x, c.y, za, b - a, .25, zb - za, mglass, rz)
            n_ = max(1, round((b - a) / 4.5))
            for i in range(1, n_):
                q = p0 + t * (a + (b - a) * i / n_) + nrm * .3
                box(q.x, q.y, za, .16, .3, zb - za, mull, rz)

# 正门：通高玻璃门厅（x -11~21）+ 弧形雨棚 + 三根细柱
box(5, 53.2, 0, 32, 2.6, 26.5, mglass)                                # 门厅只到 26.5，不碰四层
for i in range(9):
    x = -11 + 32 * i / 8; box(x, 54.6, 0, .35, .35, 26.5, mull)
for z in (6.9, 11.3, 15.9, 20.5): box(5, 54.6, z, 32, .3, .25, mull)
box(5, 53.2, 26.5, 33.2, 3.4, .9, stone2)
box(5, 52.0, 0, 15, 1.2, 6.8, lit)                                    # 门里面暖光
cp = ellipse(5, 54.5, 19, 10.5, n=28, t0=0, t1=math.pi)
prism(cp, 7.4, 8.1, stone2, cap_bot=True)
ring(offset(cp, .25), offset(cp, -.25), 7.2, 8.4, stone2)
for x, y in ((-7, 61.5), (5, 64.0), (17, 61.5)): cyl(x, y, 0, .3, 7.4, col, seg=10)

# 西翼（帆形副楼底下，一层半，0~10 米）
WO = rrect(-148, 12, 56, 24, 10, seg=6)
prism(offset(WO, -3.0), 0, 6.0, lit)
prism(offset(WO, -1.3), 0, 6.2, sglass, cap_top=False)
for p, t, nrm, s_ in resample(WO, 9.0):
    if p.x > -95: continue
    q = p - nrm * .45; box(q.x, q.y, 0, .9, .9, 6.2, col, rz=math.atan2(t.y, t.x))
prism(WO, 6.2, 9.6, stone)
ring(offset(WO, 1.1), offset(WO, -.4), 6.0, 6.9, stone2)
ring(offset(WO, .5), offset(WO, -.6), 9.4, 10.4, stone2)
prism(offset(WO, -.6), 9.6, 9.85, roofm)

# 四层：往里收的一圈体量（23.9~32.3 米，旧 mall.glb 量的：y -32.4~36.4），大片米白实墙 + 竖向玻璃窄条（百度街景）；
#   +Y 面 x -45~-15、25~55 和 -Y 面 x -15~15 留整块实墙 —— landmarks.js 在那里挂外墙大屏
UO = rrect(0, 2, 80, 34.4, 14, seg=6)
prism(UO, 23.2, 31.6, stone)
ring(offset(UO, .5), offset(UO, -.6), 31.4, 32.4, stone2)
prism(offset(UO, -.6), 31.6, 31.85, roofm)
SCR = [(52, -45, -15), (52, 25, 55), (-46, -15, 15)]
for (x0, y0), (x1, y1) in [((-66, -32.4), (66, -32.4)), ((80, -18), (80, 22)), ((66, 36.4), (-66, 36.4)), ((-80, 22), (-80, -18))]:
    p0, p1 = Vector((x0, y0)), Vector((x1, y1)); L = (p1 - p0).length; t = (p1 - p0) / L; nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    n_ = round(L / 5.5)
    for i in range(n_ + 1):
        c = p0 + t * (L * i / n_)
        if any(abs(c.y - (36.4 if yy > 0 else -32.4)) < 1 and xa - 1 < c.x < xb + 1 for yy, xa, xb in SCR): continue
        q = c + nrm * .1; box(q.x, q.y, 24.6, 1.3, .3, 6.2, mglass, rz)

# 屋顶：两塔之间玻璃拱顶中庭（x -15~15、y -24~28，拱高 8 米）+ 银色拱肋
AX, AZ, AH, Y0_, Y1_ = 15.0, 31.85, 8.0, -24.0, 28.0
arc = [(AX * math.cos(math.pi * i / 14), AZ + AH * math.sin(math.pi * i / 14)) for i in range(15)]
gl_x = glass('mall_atrium_glass', '#a8d0ea', rough=.08, metal=.2)
quad_strip(gl_x, [(x, Y0_, z) for x, z in arc], [(x, Y1_, z) for x, z in arc])
for yy in (Y0_, Y1_): poly_face(gl_x, [(x, yy, z) for x, z in arc])
for i in range(7):
    yy = Y0_ + (Y1_ - Y0_) * i / 6
    for (xa, za), (xb, zb) in zip(arc[::2], arc[2::2]): bar((xa, yy, za + .15), (xb, yy, zb + .15), .35, .35, fins)
for x, z in (arc[0], arc[7], arc[14]): bar((x, Y0_, z + .2), (x, Y1_, z + .2), .4, .4, fins)
# 三层屋面（23 米）东西两头的屋顶花园：草坪花池 + 树 + 灌木
for x0, x1 in ((-95, -83), (83, 95)):
    pts = rrect((x0 + x1) / 2, 3, (x1 - x0) / 2, 30, 5, seg=4)
    prism(offset(pts, .6), 23.2, 24.0, planter); prism(pts, 23.2, 24.1, grass)
    for k in range(6):
        y = -22 + k * 10; x = (x0 + x1) / 2 + (2 if k % 2 else -2)
        if k % 2 == 0: tree(x, y, 24.1, 2.3)
        else: sph(x, y, 24.9, 1.4, bush, seg=8); sph(x + 1.6, y + 1.2, 24.7, 1.0, bush, seg=8)
# 四层屋面机电小房子
for x, y in ((-28, -26), (28, -26), (-28, 30), (28, 30)): box(x, y, 31.85, 7, 4, 2.4, stone2)


# ------------------------------------------------------------------ 帆形副楼（旧模型的平面和高度曲线）
BACK = [(-196.3, 23.4), (-164, 16.3), (-127, 11.1), (-97, 8.4), (-66, 8.0)]
FRONT = [(-196.3, 3.5), (-161, -4.1), (-130, -10.4), (-94, -14.7), (-80, -15.5), (-66, -16.0)]
TOP = [(-196.3, 52.5), (-190, 53.6), (-185, 55.7), (-180, 57.6), (-175, 60.7), (-170, 63.2), (-165, 66.0), (-160, 70.1), (-155, 73.3), (-150, 78.0),
       (-145, 81.7), (-140, 85.5), (-135, 90.9), (-130, 95.2), (-125, 99.5), (-120, 105.6), (-115, 110.4), (-110, 116.9), (-105, 122.0),
       (-100, 127.1), (-95, 134.3), (-90, 139.8), (-85, 145.4), (-80, 153.0), (-75, 158.9), (-70, 164.9), (-66, 167.0)]
yb = lambda x: interp(BACK, x); yf = lambda x: interp(FRONT, x)
# 顶边：一条连续的下凹曲线（第二轮精修：原来一层一级的台阶锯齿太明显，改成平滑曲线）。
#   用 z = 52.5 + 114.5·u^1.45（u = 沿 x 的 0~1）拟合旧模型量出来的 TOP 表，误差 < 2 米
SX0_, SX1_ = -196.3, -66.0
def zt(x): u = max(0.0, min(1.0, (x - SX0_) / (SX1_ - SX0_))); return 52.5 + 114.5 * u ** 1.45
def x_at(zz): u = max(0.0, (zz - 52.5) / 114.5) ** (1 / 1.45); return SX0_ + (SX1_ - SX0_) * min(1.0, u)
XS = [SX0_ + (SX1_ - SX0_) * i / 52 for i in range(53)]
quad_strip(sailg, [(x, yf(x), 9.6) for x in XS], [(x, yf(x), zt(x)) for x in XS])
quad_strip(sailg, [(x, yb(x), zt(x)) for x in XS], [(x, yb(x), 9.6) for x in XS])
quad_strip(sailg, [(x, yf(x), zt(x)) for x in XS], [(x, yb(x), zt(x)) for x in XS])
for x in (XS[0], XS[-1]): poly_face(sailg, [(x, yf(x), 9.6), (x, yb(x), 9.6), (x, yb(x), zt(x)), (x, yf(x), zt(x))])
# 顶边两条银色收边 + 顶面中线一道白脊，顺着曲线
for f, d in ((yf, -.3), (yb, .3)):
    P_ = [(x, f(x) + d, zt(x) + .15) for x in XS[::2]] + [(XS[-1], f(XS[-1]) + d, zt(XS[-1]) + .15)]
    for p, q in zip(P_, P_[1:]): bar(p, q, .7, .7, fins)
# 帆面每三层一道横带（第二轮为压面数从两层一道减到三层一道）：水平走，起点正好收在顶边曲线上（往里让 1 米）
z = 13.2
while z < 166:
    x0 = x_at(z + 1.0) if z + 1.0 > 52.5 else SX0_
    if SX1_ - x0 > 3:
        n = max(2, round((SX1_ - x0) / 5.0)); xs = [x0 + (SX1_ - x0) * i / n for i in range(n + 1)]
        for f, sg in ((yf, -1), (yb, 1)):
            A = [(x, f(x) + sg * .45, z) for x in xs]; U = [(x, f(x) - sg * .2, z + .3) for x in xs]; Lw = [(x, f(x) - sg * .2, z - .3) for x in xs]
            if sg < 0: quad_strip(sailb, U, A); quad_strip(sailb, A, Lw)
            else: quad_strip(sailb, A, U); quad_strip(sailb, Lw, A)
    z += 9.9
# 低头那端顶上的圆鼓（旧模型 drum：中心 (-184.2, 11.4)，53.5~59.5 米）
cyl(-184.2, 11.4, 52.0, 10.6, 4.5, drumg, seg=28)
cyl(-184.2, 11.4, 56.5, 11.2, .7, drumc, seg=28)
sph(-184.2, 11.4, 57.2, 9.6, drumc, seg=28, sz=.24, half=True)

lib.finish('towers', bevel=.1, render_views=False)

# 接入信息（和旧 towers.glb 同一套坐标：W.towers 的 x/z/th，高度 g0-0.5）
json.dump({'c': [-639.0, 522.0], 'face': -0.7853981633974483, 'g': 'g0-0.5（g0 = max(ground(W.towers.x, W.towers.z), 1)）',
           '备注': '坐标原点 = 两塔中点、X 沿两塔连线（+X 是 B 塔），和 assets/towers/towers.glb、mall.glb 一样；rotation.y = W.towers.th。'
                  '一个 glb 里包含双子塔 + 商场 + 帆形副楼 + 圆鼓，替换旧的两个文件。A 塔玻璃 = 物体 tw_a_glass（tower.js 的楼板截面取它），'
                  '名字带 fins 的是银色竖鳍、带 drum 的是圆鼓；mall_lit / 带 glass 的材质夜里按 userData.lit/glass 处理。'},
          open(os.path.join(lib.OUT_GLB, 'towers.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
if 'norender' not in lib.ARGS:
    for o in lib.render('towers'): print('RENDERED', o, flush=True)

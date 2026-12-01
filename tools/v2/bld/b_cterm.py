# 厦门国际邮轮中心航站楼（东渡）：约 330×80 米的长条低楼，屋面是八节银白「贝壳」，一节压一节往南翘起，
# 每节翘起的头底下一道深色玻璃高侧窗；屋檐下一圈深蓝灰玻璃幕墙（二层楼板线一道白带）；陆侧一条长雨棚 + 棕红圆柱；
# 正门一座棕红石材门框（三开间），门前三根旗杆（中间高）。只做外壳，不做候船厅室内和登船廊道。
# 依据：
#   1. 实景照片 参考图/03_邮轮中心_正立面、04_正门、05_沿立面（维基共享资源 2012）：贝壳屋面的翘法、檐口亮白圆边、
#      雨棚和棕红柱子、门框是棕红石材 + 浅色方柱、三根旗杆中间那根高
#   2. v2/cruise.js 开头注释和尺寸：八节屋面、雨棚高 7 米深 9 米、柱距 12 米、二层楼板线 7.8 米、旗杆在雨棚外 14 米
#   3. 生成参考图 02（只看大关系；它把北头第一节画得特别大还开天窗，照片上看不出来，没做）
# 占地：fp.json 的 cterm（OSM 17 点）。fp.json 里 face=0 没法用，这里照 cruise.js 的做法自己算：
#   PCA 长边 = s（朝南为正），正面 = 陆侧（东，背向海）→ face 写进 assets/bld/cterm.json
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, prism, mat, glass, P, bm_of
from mathutils import Vector

lib.reset()
FP = json.load(open(os.path.join(os.path.dirname(__file__), 'fp.json'), encoding='utf-8'))['cterm']
C = FP['c']; f0 = FP['face']

# ---------------------------------------------------------------- 占地：Blender 轮廓 → 世界偏移 → 重新按正面 = 陆侧定 face
def to_world(poly, f):
    cs, sn = math.cos(f), math.sin(f); o = []
    for bx, by in poly:
        lx, lz = bx, -by; o.append((lx * cs + lz * sn, -lx * sn + lz * cs))
    return o
WP = to_world(FP['poly'], f0)
mx_ = sum(p[0] for p in WP) / len(WP); mz_ = sum(p[1] for p in WP) / len(WP)
sxx = sum((x - mx_) ** 2 for x, z in WP); szz = sum((z - mz_) ** 2 for x, z in WP); sxz = sum((x - mx_) * (z - mz_) for x, z in WP)
th = .5 * math.atan2(2 * sxz, sxx - szz); u = (math.cos(th), math.sin(th))
if u[1] < 0: u = (-u[0], -u[1])                       # u：长边，朝南
v = (-u[1], u[0])
if v[0] > 0: v = (u[1], -u[0])                        # v：朝海（西）
FACE = math.atan2(-v[0], -v[1])                       # 正面 = 陆侧
cs, sn = math.cos(FACE), math.sin(FACE)
def loc(dx, dz):
    lx = dx * cs - dz * sn; lz = dx * sn + dz * cs; return (lx, -lz)
BP = [loc(*p) for p in WP]
# 南在 Blender 的 +X 还是 -X
SG = 1 if (u[0] * cs - u[1] * sn) > 0 else -1
# 自己的坐标：s = 沿长边朝南，t = Blender y（负 = 陆侧正面）
LP = [(x * SG, y) for x, y in BP]
s0 = min(p[0] for p in LP); s1 = max(p[0] for p in LP); smid = (s0 + s1) / 2
def B(s, t, z): return Vector((s * SG, t, z))

def tR(s):
    s = max(s0 + .3, min(s1 - .3, s)); lo, hi = 1e9, -1e9
    for i in range(len(LP)):
        (a1, b1), (a2, b2) = LP[i], LP[(i + 1) % len(LP)]
        if (a1 - s) * (a2 - s) <= 0 and a1 != a2:
            t = b1 + (b2 - b1) * (s - a1) / (a2 - a1); lo = min(lo, t); hi = max(hi, t)
    return (lo, hi)

# ---------------------------------------------------------------- 材质
roofM = bevel(mat('roof_cterm', '#e9edf0', .38, .25), 0)                     # 银白贝壳屋面
lipM = bevel(mat('lip_cterm', '#fbfcfc', .3, .1), 0)                         # 檐口一圈亮白圆边
ribM = bevel(mat('rib_cterm', '#a9b4bd', .35, .4), 0)              # 屋面顺坡铝压条
cwM = glass('glass_cterm', '#4f7088', rough=.15, metal=.2)         # 深蓝灰玻璃幕墙（不用死黑）
clerM = glass('cler_cterm', '#5d7f98', rough=.12, metal=.2)        # 高侧窗
aluM = bevel(mat('alu_cterm', '#d3d9dd', .35, .45), 0)             # 幕墙竖框横框
whiteM = bevel(mat('white_cterm', '#f4f4f0', .5), 0)
stoneM = mat('stone_cterm', '#8a5642', .65)                        # 棕红石材（门框、墙脚、柱础）
beigeM = mat('beige_cterm', '#cdb79c', .65)                        # 门框浅色方柱
jointM = bevel(mat('joint_cterm', '#5e372a', .8), 0)               # 石材分缝
baseM = bevel(mat('base_cterm', '#8a5642', .65), 0)                # 墙脚、柱础（量多，不倒角）
colM = bevel(mat('col_cterm', '#a2553a', .5), 0)                             # 雨棚棕红圆柱
ceilM = bevel(mat('ceil_cterm', '#eef0ef', .7), 0)
poleM = bevel(mat('pole_cterm', '#b9c0c5', .35, .6), 0)
doorM = glass('door_cterm', '#9cc4dc', rough=.08, metal=.15)
litM = mat('lit_cterm', '#f7e2b8', .7, lit=True)                   # 门厅里面的暖色墙，夜里亮

# ---------------------------------------------------------------- 小工具：网格板（一张点阵 + 往 d 方向加厚，闭合）
def slab(grid, d, m):
    bm = bm_of(m); d = Vector(d); nr, nc = len(grid), len(grid[0])
    A = [[bm.verts.new(p) for p in row] for row in grid]
    Bv = [[bm.verts.new(p + d) for p in row] for row in grid]
    for i in range(nr - 1):
        for j in range(nc - 1):
            bm.faces.new((A[i][j], A[i][j + 1], A[i + 1][j + 1], A[i + 1][j]))
            bm.faces.new((Bv[i][j], Bv[i + 1][j], Bv[i + 1][j + 1], Bv[i][j + 1]))
    ring = [(0, j) for j in range(nc)] + [(i, nc - 1) for i in range(1, nr)] + [(nr - 1, j) for j in range(nc - 2, -1, -1)] + [(i, 0) for i in range(nr - 2, 0, -1)]
    for k in range(len(ring)):
        (i1, j1), (i2, j2) = ring[k], ring[(k + 1) % len(ring)]
        bm.faces.new((A[i1][j1], A[i2][j2], Bv[i2][j2], Bv[i1][j1]))

# ---------------------------------------------------------------- 贝壳屋面：8 节，每节朝南翘起，横向中间拱一点
NM = 8; ML = (s1 - s0) / NM; mods = []
for k in range(NM):
    a = s0 + k * ML - (3 if k == 0 else 0); b = s0 + (k + 1) * ML + (3 if k == NM - 1 else 0)
    lo, hi = 1e9, -1e9
    for s in (a + .6, (a + b) / 2, b - .6):
        r = tR(s); lo = min(lo, r[0]); hi = max(hi, r[1])
    mods.append(dict(a=a, b=b, T0=lo - 6.5, T1=hi + 4))
def yR(k, s, t):
    m = mods[k]; sp = max(0, min(1, (s - m['a']) / (m['b'] - m['a']))); tp = max(-1, min(1, (t - (m['T0'] + m['T1']) / 2) / ((m['T1'] - m['T0']) / 2)))
    return 11.5 + 6.3 * math.sin(sp * math.pi / 2) ** 1.3 + 3.2 * (1 - tp * tp) ** .8
def modAt(s): return max(0, min(NM - 1, int((s - s0) // ML)))
def roofAt(s, t): return yR(modAt(s), s, t)

NU, NV = 12, 10
for k, m in enumerate(mods):
    ext = 2.0 if k < NM - 1 else 0; sb = m['b'] + ext
    S = [m['a'] + (sb - m['a']) * i / NU for i in range(NU + 1)]; T = [m['T0'] + (m['T1'] - m['T0']) * j / NV for j in range(NV + 1)]
    slab([[B(s, t, yR(k, s, t)) for t in T] for s in S], (0, 0, -.7), roofM)
    # 檐口亮白圆边：沿这一节的三条外沿（两侧 + 翘起的头）
    side0 = [B(s, m['T0'], yR(k, s, m['T0']) - .35) for s in S]; side1 = [B(s, m['T1'], yR(k, s, m['T1']) - .35) for s in S]
    for ed in (side0, side1):
        for p, q in zip(ed, ed[1:]): bar(p, q, .75, .75, lipM)
    # 翘起的头：一道亮白厚檐边（比两侧圆边粗一倍）
    head = [B(sb, t, yR(k, sb, t) - .45) for t in T]
    for p, q in zip(head, head[1:]): bar(p + Vector((SG * .35, 0, 0)), q + Vector((SG * .35, 0, 0)), 1.5, 1.3, lipM)
    # 顺着弧的接缝 / 细肋：每节 5 道（贴着屋面抬高一点，弦线不会钻进曲面）
    for j in (1, 3, 5, 7, 9):
        t = T[j]; S2 = S[::2]
        for p, q in zip(S2, S2[1:]): bar(B(p, t, yR(k, p, t) + .2), B(q, t, yR(k, q, t) + .2), .22, .22, ribM)
    # 高侧窗：这一节翘起的头 和 下一节低的起点之间
    if k < NM - 1:
        n = mods[k + 1]; ta, tb = max(m['T0'], n['T0']) + 1.5, min(m['T1'], n['T1']) - 1.5
        Tc = [ta + (tb - ta) * j / NV for j in range(NV + 1)]
        slab([[B(m['b'], t, yR(k + 1, m['b'], t)) for t in Tc], [B(m['b'], t, yR(k, m['b'], t) - .7) for t in Tc]], (SG * -.25, 0, 0), clerM)
        for t in Tc[1:-1:2]: bar(B(m['b'] - .1, t, yR(k + 1, m['b'], t)), B(m['b'] - .1, t, yR(k, m['b'], t) - .7), .2, .2, aluM)

# ---------------------------------------------------------------- 玻璃幕墙：沿占地一圈，顶到屋面底
WT = []           # 记下每段墙（给竖框横框用）
for i in range(len(LP)):
    p, q = Vector(LP[i]), Vector(LP[(i + 1) % len(LP)]); L = (q - p).length
    if L < .5: continue
    fs = sorted(set([0, 1] + [k / max(1, math.ceil(L / 4)) for k in range(1, math.ceil(L / 4))] +
                    [min(1, max(0, (mods[k]['a'] - p.x) / (q.x - p.x) + e)) for k in range(1, NM) if (p.x - mods[k]['a']) * (q.x - mods[k]['a']) < 0 for e in (-.01 / L, .01 / L)]))
    pts = [p + (q - p) * f for f in fs]
    # 玻璃（单层板，0.2 厚，朝里加厚）
    e = (q - p) / L; nrm = Vector((e.y, -e.x))
    cen = Vector(((s0 + s1) / 2, sum(t for _, t in LP) / len(LP)))
    if ((p + q) / 2 + nrm * 2 - cen).length < ((p + q) / 2 - cen).length: nrm = -nrm         # 外法线
    slab([[B(c.x, c.y, .45) for c in pts], [B(c.x, c.y, roofAt(c.x, c.y) - .8) for c in pts]], B(-nrm.x * .25, -nrm.y * .25, 0) - B(0, 0, 0), cwM)
    WT.append((p, q, L, e, nrm))
for p, q, L, e, nrm in WT:
    n = max(1, round(L / 3.2))
    for k in range(n + 1):
        c = p + (q - p) * (k / n) + nrm * .08; top = roofAt(c.x, c.y) - .8
        bar(B(c.x, c.y, 0), B(c.x, c.y, top), .16, .3, aluM)
    for z, w, hh, mm in ((3.9, .14, .18, aluM), (11.0, .14, .18, aluM), (7.6, .5, .7, whiteM), (0, .3, .45, baseM)):
        a, b = p + nrm * .15, q + nrm * .15
        ok = all(roofAt(c.x, c.y) - .8 > z + .8 for c in (p, q, (p + q) / 2))
        if not ok: continue
        bar(B(a.x, a.y, z + hh / 2), B(b.x, b.y, z + hh / 2), w, hh, mm)

# ---------------------------------------------------------------- 陆侧大雨棚（高 7.9，深 10）+ 棕红圆柱
CANY, CAN = 7.9, 10.0
sa, sb = s0 + 8, s1 - 8; N = 44
lo = lambda s: tR(s)[0]
loS = []
for i in range(N + 1):                                        # 前沿按墙线走，但磨平一下台阶
    s = sa + (sb - sa) * i / N; loS.append(min(lo(s + d) for d in (-4, 0, 4)))
Sx = [sa + (sb - sa) * i / N for i in range(N + 1)]
slab([[B(s, l + .2, CANY), B(s, l - CAN, CANY)] for s, l in zip(Sx, loS)], (0, 0, -.35), ceilM)
for (s, l), (s2, l2) in zip(zip(Sx, loS), zip(Sx[1:], loS[1:])):
    bar(B(s, l - CAN, CANY), B(s2, l2 - CAN, CANY), .4, 1.2, whiteM)           # 雨棚外沿白色封檐
s = sa + 4
while s < sb - 2:
    i = min(N, max(0, round((s - sa) / (sb - sa) * N))); t = loS[i] - CAN + .9
    if abs(s - smid) > 22:
        box(s * SG, t, 0, 1.2, 1.2, .4, baseM)
        cyl(s * SG, t, .4, .42, CANY - .8, colM, seg=12, r2=.34)
        cyl(s * SG, t, CANY - .8, .34, .45, colM, seg=12, r2=.6)
    s += 12

# ---------------------------------------------------------------- 海侧（背面）：二层楼板高度一道通长白色挑檐 + 一排棕红圆柱（照生成参考图 02 背面）
hiS = [max(tR(x + d)[1] for d in (-4, 0, 4)) for x in Sx]
slab([[B(x, h - .2, 7.6), B(x, h + 3.6, 7.6)] for x, h in zip(Sx, hiS)], (0, 0, .55), whiteM)
for (x, h), (x2, h2) in zip(zip(Sx, hiS), zip(Sx[1:], hiS[1:])):
    bar(B(x, h + 3.6, 7.85), B(x2, h2 + 3.6, 7.85), .35, .9, lipM)                  # 檐口亮白封边
    bar(B(x, h + 3.3, 7.45), B(x2, h2 + 3.3, 7.45), .12, .12, aluM)                 # 檐底一道铝线
x = sa + 4
while x < sb - 2:
    i = min(N, max(0, round((x - sa) / (sb - sa) * N))); t = hiS[i] + 2.9
    box(x * SG, t, 0, 1.1, 1.1, .4, baseM)
    cyl(x * SG, t, .4, .4, 7.2, colM, seg=12, r2=.34)
    x += 12

# ---------------------------------------------------------------- 正门：棕红石材门框（浅色方柱 + 横梁 + 右边一段带方洞的矮墙），后面玻璃门厅
ET = min(lo(smid + d) for d in (-20, 0, 20)); TF = ET - CAN - .3          # 门框立在雨棚外沿
for d in (-20, -7, 7):
    box(*B(smid + d, TF, 0)[:], 2.6, 2.6, 9.6, beigeM)
box(*B(smid + 20, TF, 0)[:], 2.6, 2.6, 9.6, stoneM)
box(*B(smid - 6.5, TF, 7.0)[:], 30.4, 3.6, 3.4, stoneM)                    # 横梁加厚（字不做，游戏里另贴）
box(*B(smid - 6.5, TF, 10.4)[:], 31.0, 4.0, .35, beigeM)                   # 横梁顶压顶
box(*B(smid + 13.5, TF, 5.6)[:], 13.0, 2.2, 2.4, stoneM)
# 石材分缝：方柱一圈圈横缝，横梁正反面横缝 + 竖缝（深一号的棕色细条，凸出 2 厘米）
for d in (-20, -7, 7, 20):
    for z in [.9 * k for k in range(1, 8)]: box(*B(smid + d, TF, z)[:], 2.64, 2.64, .07, jointM)
for yy in (TF - 1.81, TF + 1.81):
    for z in (7.85, 8.7, 9.55): box(*B(smid - 6.5, yy, z)[:], 30.4, .04, .07, jointM)
    for k in range(1, 19): box(*B(smid - 21.7 + k * 1.6, yy, 7.0)[:], .07, .04, 3.4, jointM)
for z in (1.5, 3.0, 4.5): box(*B(smid, ET - 2.51, z)[:], 30, .04, .07, jointM)
for d in (11, 16):                                                         # 右边矮墙的方洞之间的墙垛
    box(*B(smid + d, TF, 0)[:], 1.4, 2.0, 5.6, stoneM)
box(*B(smid, ET - 1.4, 0)[:], 30, 2.2, 6.6, stoneM)                       # 门厅那段棕红石墙
box(*B(smid, ET - 2.6, .1)[:], 14, .2, 4.4, doorM)
box(*B(smid, ET - 2.2, .1)[:], 13, .2, 4.2, litM)
for d in (-7, -3.5, 0, 3.5, 7): box(*B(smid + d, ET - 2.75, 0)[:], .16, .25, 4.5, aluM)
box(*B(smid, ET - 2.75, 4.4)[:], 14.3, .3, .2, aluM)
for k in range(3): box(*B(smid, ET - 6 - k * .4, 0)[:], 18, .4, .15 * (3 - k), stoneM)  # 三级台阶
# 门前三根旗杆（中间那根高），旗子由游戏里加（能飘）
for d, h in ((-8, 15.5), (0, 17.5), (8, 15.5)):
    x, y = (smid + d) * SG, ET - CAN - 14
    box(x, y, 0, 1.3, 1.3, .3, stoneM); cyl(x, y, .3, .13, h, poleM, seg=10, r2=.09); lib.sph(x, y, h + .35, .2, poleM, seg=8)
# 门前石材花池（不带植物名，只是盒子 + 绿球）
shrub = bevel(mat('shrub_cterm', '#5fae5f', .85), 0)
s = s0 + 16
while s < s1 - 10:
    if abs(s - smid) > 26:
        i = min(N, max(0, round((s - sa) / (sb - sa) * N))); t = loS[i] - CAN - 1.8
        box(*B(s, t, 0)[:], 3.2, 1.0, .6, baseM)
        for j in range(2): lib.sph((s - .7 + 1.4 * j) * SG, t, .95, .55, shrub, seg=6, sz=.8)
    s += 24

lib.finish('cterm', bevel=.06, res=(1800, 760), elev=14)
json.dump({'c': C, 'face': round(FACE, 4), 'g': FP['g'],
           '备注': 'face 按 cruise.js 的 PCA 长边算：正面（glTF +Z）= 陆侧（东）。fp.json 里 cterm 的 face=0 不能直接用。只有外壳，无候船厅室内、无登船廊道；旗子没做（游戏里动画）'},
          open(os.path.join(lib.OUT_GLB, 'cterm.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

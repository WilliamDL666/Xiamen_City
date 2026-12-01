# 厦门绿发新时代广场（原厦门国际中心，339.9 米，Gensler）
# 依据：实景照片 参考图/06、07（鹭江海面拍）+ v2/xmmarks.js 约 1291 行注释：切角方塔、浅蓝反光玻璃竖向分格、四个切角白色竖鳍、
#   顶下约 30 米朝海一面方形空中开口（里面两根红柱、底下红色阳台）、开口左边角上一段深蓝凹槽、平顶。
#   照片补充：开口在正面偏右、约 18 米见方，上沿离顶约 24 米；左边那段深蓝是包住左前转角的一道深蓝玻璃带（下沿斜弧，后头低前头高），
#   侧面整面是密排白竖鳍（照片左侧那条浅色竖纹带，生成参考图也这样）；正面三处设备层有成排的小百叶。
# 平面：照 xmmarks.js 的 pcaRect（最小外接矩形）算 world.json 的占地：52.6 × 32.3（切角 4 米），中心 (-1972.00, -2714.29)。
# 朝向：fp.json 的 face（-1.9508，朝最近海岸）不和矩形的边平行，这里改成矩形里最朝海的那面（宽 52.6 的面，法线 face = -2.3387）当正面，
#   开口就放这面（照片里开口那面就是宽面）。注意：xmmarks.js 旧代码是挑「最朝鼓浪屿 (-0.79, 0.62)」的面放开口，是窄面，和照片不符。
# 坐标：原点 = 矩形中心、地面；正面（开口）朝 -Y；Blender X = 宽面方向（半宽 26.3），Y = 进深（半深 16.13）。
#   游戏里：position = (-1972.00, g=1.2, -2714.29)，rotation.y = -2.3387（写在 assets/bld/lvfa.json）。
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, prism, ring, offset, chamfer_rect, resample, mat, glass, P, bm_of
from mathutils import Vector

lib.reset()
HX, HY, CH = 26.3, 16.13, 4.0
H = 339.9; FH = 4.25
gl = glass('lvfa_glass', '#7fb0d6', rough=.1, metal=.25)                 # 浅蓝反光玻璃（中段）
gl_lo = glass('lvfa_glass_lo', '#6b9dc8', rough=.1, metal=.25)            # 第二轮：玻璃上浅下深分三段
gl_hi = glass('lvfa_glass_hi', '#95c2e2', rough=.1, metal=.25)
stone = mat('lvfa_stone', '#d9d4cb', .7)                                  # 首层石材基座
navy = glass('lvfa_navy', '#3f6592', rough=.15, metal=.3)                 # 深蓝凹槽（不用死黑）
fin = bevel(mat('lvfa_fin', '#e6eef3', .4, .1), 0)                        # 白竖鳍
mull = bevel(mat('lvfa_mull', '#bcd2e2', .4, .2), 0)                      # 玻璃分格
vent = bevel(mat('lvfa_vent', '#5d7286', .6), 0)                          # 设备层小百叶
red = mat('lvfa_red', '#c8443a', .55)                                     # 红柱、红阳台
inner = mat('lvfa_inner', '#3a4f63', .7)                                  # 开口里面的深色内壁
roofm = mat('lvfa_roof', '#b9bfc3', .8)
cap = mat('lvfa_cap', '#e9edef', .45, .15)
lit = mat('lvfa_lit', '#f5dcb0', .7, lit=True)
lobby = glass('lvfa_lobby', '#b5d4e8', rough=.08, metal=.15)

# ------------------------------------------------------------------ 塔身分三段：凹槽以下 / 凹槽段（左前角挖凹弧）/ 凹槽以上（正面开口）
ZN0, ZN1 = H - 62.0, H - 26.0                                             # 深蓝凹槽
OW, OH, OX, ZO1 = 18.0, 17.0, 8.0, H - 24.0                               # 开口：宽、高、中心偏右、上沿
ZO0 = ZO1 - OH
RX, RY = 15.0, 11.0                                                       # 凹弧在正面 / 侧面上各吃进去多少
base = chamfer_rect(0, 0, HX, HY, CH)
C0 = Vector((-HX, -HY))
ARC = [(C0.x + RX * math.cos(t), C0.y + RY * math.sin(t)) for t in [math.pi / 2 * (1 - i / 10) for i in range(11)]]   # 从侧面 (−HX, −HY+RY) 到正面 (−HX+RX, −HY)
def outline(notch, hole):
    """逆时针外轮廓：notch = 左前角挖凹弧；hole = 正面开口往里挖 10 米"""
    pts = [(-HX + RX, -HY)] if notch else [(-HX + CH, -HY)]
    if hole:
        a, b, d = OX - OW / 2, OX + OW / 2, 10.0
        pts += [(a, -HY), (a, -HY + d), (b, -HY + d), (b, -HY)]
    pts += [(HX - CH, -HY), (HX, -HY + CH), (HX, HY - CH), (HX - CH, HY), (-HX + CH, HY), (-HX, HY - CH)]
    pts += ([(-HX, -HY + RY)] + ARC[1:-1]) if notch else [(-HX, -HY + CH)]
    return pts
ZG1, ZG2 = 120.0, 225.0                                                  # 玻璃颜色分段：下深 / 中 / 上浅
for z0, z1, nt, ho, m in ((14.0, ZG1, 0, 0, gl_lo), (ZG1, ZG2, 0, 0, gl), (ZG2, ZO0, 0, 0, gl_hi), (ZO0, ZO1, 0, 1, gl_hi), (ZO1, H - 1.6, 0, 0, gl_hi)):
    prism(outline(nt, ho), z0, z1, m, cap_bot=(z0 > 14 and ho))
for z in (ZG1, ZG2): ring(offset(base, .3), offset(base, -.2), z - .25, z + .25, mull)   # 分段处一道浅色横线
# 深蓝带（照片 06 + 生成参考图 04）：顶部一段深蓝玻璃盖住左侧面、包到左前切角为止；
# 下沿是斜的——侧面后头低、转到正面高，上沿一道白色收边，整块比玻璃面凸出 0.25 米
BAND = [(-HX + CH, HY), (-HX, HY - CH), (-HX, -HY + CH), (-HX + CH, -HY)]
BL = [0.0]
for p_, q_ in zip(BAND, BAND[1:]): BL.append(BL[-1] + math.dist(p_, q_))
ZB0, ZB1 = ZN0 - 6.0, ZN0 + 10.0                                          # 下沿：后头 → 正面
def band_bot(s_): return ZB0 + (ZB1 - ZB0) * (s_ / BL[-1]) ** 1.4         # 往前越收越快，成一道弧
def band_pt(i, out):
    x, y = BAND[i]; nx = -1 if x < -HX + CH + .01 else 0; ny = -1 if y < -HY + CH + .01 else (1 if y > HY - .01 else 0)
    if i == 0: nx, ny = -1, 0
    if i == len(BAND) - 1: nx, ny = 0, -1
    l = math.hypot(nx, ny) or 1; return (x + nx / l * out, y + ny / l * out)
bm = bm_of(navy)
N = 24; pts = []                                                          # 沿路径细分（下沿是曲线）
for k in range(N + 1):
    s_ = BL[-1] * k / N; i = max(j for j in range(len(BL) - 1) if BL[j] <= s_ + 1e-9) if s_ < BL[-1] else len(BL) - 2
    t = (s_ - BL[i]) / (BL[i + 1] - BL[i]); a_ = band_pt(i, .25); b_ = band_pt(i + 1, .25)
    pts.append(((a_[0] + (b_[0] - a_[0]) * t, a_[1] + (b_[1] - a_[1]) * t), band_bot(s_)))
for k in BL[1:-1]:                                                        # 把转角点也插进去，切角处不走斜线
    pass
lo = [bm.verts.new((x, y, z)) for (x, y), z in pts]; hi = [bm.verts.new((x, y, ZN1)) for (x, y), z in pts]
for k in range(N): bm.faces.new((lo[k], lo[k + 1], hi[k + 1], hi[k]))
for k in range(N):                                                        # 上下白收边
    (p0, z0), (p1, z1) = pts[k], pts[k + 1]
    bar((p0[0], p0[1], z0), (p1[0], p1[1], z1), .7, .7, fin); bar((p0[0], p0[1], ZN1), (p1[0], p1[1], ZN1), .9, .9, fin)
def side_band_bot(y):                                                     # 左侧面上某个 y 处的带子下沿高度
    s_ = CH * math.sqrt(2) + (HY - CH - y) if y <= HY - CH else (HY - y) * math.sqrt(2)
    return band_bot(max(0, min(BL[-1], s_)))

# ------------------------------------------------------------------ 塔顶「帽子」（第二轮，照生成参考图 04）：深蓝带上方（ZN1 ~ 顶）左半边用一圈密排白竖鳍包住——
#   左侧面、两个左切角都换成 0.9 米一根的粗鳍，再往正面 / 背面各包 9 米；鳍凸出 0.7 米，底沿一道白色收边、顶上和压顶齐
HAT = [(-HX + CH + 9.0, -HY), (-HX + CH, -HY), (-HX, -HY + CH), (-HX, HY - CH), (-HX + CH, HY), (-HX + CH + 9.0, HY)]
HL = [0.0]
for p_, q_ in zip(HAT, HAT[1:]): HL.append(HL[-1] + math.dist(p_, q_))
def hat_pt(s_):
    i = min(len(HAT) - 2, max(j for j in range(len(HL) - 1) if HL[j] <= s_ + 1e-9)); t = (s_ - HL[i]) / (HL[i + 1] - HL[i])
    a_, b_ = Vector(HAT[i]), Vector(HAT[i + 1]); d = (b_ - a_).normalized(); return a_ + (b_ - a_) * t, Vector((d.y, -d.x)) * -1
nh = round(HL[-1] / .9)
for k in range(nh + 1):
    p, nrm = hat_pt(HL[-1] * k / nh)
    # 法线：HAT 是顺时针走的，取右手外侧
    nrm = Vector((-nrm.x, -nrm.y)) if (p.x * nrm.x + p.y * nrm.y) < 0 else nrm
    q = p + nrm * .35
    box(q.x, q.y, ZN1 + .6, .3, .7, H - .2 - ZN1 - .6, fin, rz=math.atan2(nrm.y, nrm.x) + math.pi / 2)
P_ = [hat_pt(HL[-1] * k / 24) for k in range(25)]
for (p, n0), (q, n1) in zip(P_, P_[1:]):
    pp = p + (n0 if (p.x * n0.x + p.y * n0.y) > 0 else -n0) * .5; qq = q + (n1 if (q.x * n1.x + q.y * n1.y) > 0 else -n1) * .5
    bar((pp.x, pp.y, ZN1 + .4), (qq.x, qq.y, ZN1 + .4), .9, .9, fin)

# ------------------------------------------------------------------ 首层大堂（第二轮）：石材基座 + 0~14 米玻璃 + 正面挑高门厅（20 米）+ 大雨棚
prism(offset(base, -2.0), 0, 13.5, lit)
prism(offset(base, -.6), 1.2, 14.0, lobby, cap_top=False)
prism(offset(base, .4), 0, 1.2, stone)                                    # 石材基座（勒脚）
ring(offset(base, .8), offset(base, -.6), 13.6, 14.8, cap)
for p, t, nrm, s in resample(offset(base, -.2), 6.0):
    if p.y < -HY + 1 and abs(p.x) < 11.5: continue                       # 门厅那段不放竖框
    box(p.x, p.y, 1.2, .5, .5, 12.4, mull, rz=math.atan2(t.y, t.x))
for sx in (-1, 1):                                                       # 转角石材壁柱
    for sy in (-1, 1):
        box(sx * (HX - CH / 2), sy * (HY - CH / 2), 0, 2.2, 2.2, 14.8, stone, rz=math.pi / 4 * sx * sy)
# 挑高门厅：x -10~10，往外凸 4 米，20 米高；石材门框，玻璃面上竖横框
GX, GD, GH = 10.0, 4.0, 20.0
box(0, -HY - GD / 2 + .3, 0, 2 * GX - 1.6, GD - .6, GH - .8, lobby)
box(0, -HY - GD / 2 + 1.2, 0, 2 * GX - 3, GD - 2.6, GH - 2, lit)
for sx in (-1, 1): box(sx * (GX - .4), -HY - GD / 2, 0, 1.6, GD, GH, stone)   # 两侧石墙
box(0, -HY - GD / 2, GH - .8, 2 * GX + .8, GD + .4, 1.4, stone)              # 顶上石檐
for k in range(1, 6): box(-GX + .8 + (2 * GX - 1.6) * k / 6, -HY - GD + .2, 0, .25, .3, GH - .8, mull)
for z in (6.0, 13.0): box(0, -HY - GD + .2, z, 2 * GX - 1.6, .3, .3, mull)
# 大雨棚：门厅前挑 9 米，厚檐口 + 两根石柱
box(0, -HY - GD - 4.5, 7.6, 24, 9, .5, cap)
box(0, -HY - GD - 9.0 + .3, 7.2, 24, .6, 1.3, cap)                           # 檐口
for sx in (-9.5, 9.5):
    cyl(sx, -HY - GD - 7.8, 0, .55, 7.6, stone, seg=12); box(sx, -HY - GD - 7.8, 0, 1.6, 1.6, .5, stone)

# ------------------------------------------------------------------ 塔顶「帽子」（第二轮，照生成参考图 04）：深蓝带上方（ZN1 ~ 顶）左半边用一圈密排白竖鳍包住——
#   左侧面、两个左切角都换成 0.9 米一根的粗鳍，再往正面 / 背面各包 9 米；鳍凸出 0.7 米，底沿一道白色收边、顶上和压顶齐
HAT = [(-HX + CH + 9.0, -HY), (-HX + CH, -HY), (-HX, -HY + CH), (-HX, HY - CH), (-HX + CH, HY), (-HX + CH + 9.0, HY)]
HL = [0.0]
for p_, q_ in zip(HAT, HAT[1:]): HL.append(HL[-1] + math.dist(p_, q_))
def hat_pt(s_):
    i = min(len(HAT) - 2, max(j for j in range(len(HL) - 1) if HL[j] <= s_ + 1e-9)); t = (s_ - HL[i]) / (HL[i + 1] - HL[i])
    a_, b_ = Vector(HAT[i]), Vector(HAT[i + 1]); d = (b_ - a_).normalized(); return a_ + (b_ - a_) * t, Vector((d.y, -d.x)) * -1
nh = round(HL[-1] / .9)
for k in range(nh + 1):
    p, nrm = hat_pt(HL[-1] * k / nh)
    # 法线：HAT 是顺时针走的，取右手外侧
    nrm = Vector((-nrm.x, -nrm.y)) if (p.x * nrm.x + p.y * nrm.y) < 0 else nrm
    q = p + nrm * .35
    box(q.x, q.y, ZN1 + .6, .3, .7, H - .2 - ZN1 - .6, fin, rz=math.atan2(nrm.y, nrm.x) + math.pi / 2)
P_ = [hat_pt(HL[-1] * k / 24) for k in range(25)]
for (p, n0), (q, n1) in zip(P_, P_[1:]):
    pp = p + (n0 if (p.x * n0.x + p.y * n0.y) > 0 else -n0) * .5; qq = q + (n1 if (q.x * n1.x + q.y * n1.y) > 0 else -n1) * .5
    bar((pp.x, pp.y, ZN1 + .4), (qq.x, qq.y, ZN1 + .4), .9, .9, fin)

# ------------------------------------------------------------------ 白竖鳍：四个切角 + 两个侧面（±X）满排；左侧面/左前切角在凹槽段断开
def fin_col(x, y, rz, notch_cut):
    segs = [(14.8, H - 1.6)] if not notch_cut else [(14.8, side_band_bot(y) - .5)]          # 深蓝带以上归「帽子」
    for z0, z1 in segs: box(x, y, z0, .22, .5, z1 - z0, fin, rz)
for sx in (-1, 1):
    for sy in (-1, 1):                                                   # 切角上 3 根
        a = Vector((sx * (HX - CH), sy * HY)); b = Vector((sx * HX, sy * (HY - CH))); t = (b - a).normalized(); nrm = Vector((sx, sy)).normalized()
        for k in range(3):
            p = a + (b - a) * (k + .5) / 3 + nrm * .3
            fin_col(p.x, p.y, math.atan2(nrm.y, nrm.x) + math.pi / 2, sx < 0)
    n = 18                                                               # 侧面
    for k in range(n + 1):
        y = -(HY - CH) + 2 * (HY - CH) * k / n
        fin_col(sx * (HX + .3), y, math.pi / 2, sx < 0)

# ------------------------------------------------------------------ 塔顶「帽子」（第二轮，照生成参考图 04）：深蓝带上方（ZN1 ~ 顶）左半边用一圈密排白竖鳍包住——
#   左侧面、两个左切角都换成 0.9 米一根的粗鳍，再往正面 / 背面各包 9 米；鳍凸出 0.7 米，底沿一道白色收边、顶上和压顶齐
HAT = [(-HX + CH + 9.0, -HY), (-HX + CH, -HY), (-HX, -HY + CH), (-HX, HY - CH), (-HX + CH, HY), (-HX + CH + 9.0, HY)]
HL = [0.0]
for p_, q_ in zip(HAT, HAT[1:]): HL.append(HL[-1] + math.dist(p_, q_))
def hat_pt(s_):
    i = min(len(HAT) - 2, max(j for j in range(len(HL) - 1) if HL[j] <= s_ + 1e-9)); t = (s_ - HL[i]) / (HL[i + 1] - HL[i])
    a_, b_ = Vector(HAT[i]), Vector(HAT[i + 1]); d = (b_ - a_).normalized(); return a_ + (b_ - a_) * t, Vector((d.y, -d.x)) * -1
nh = round(HL[-1] / .9)
for k in range(nh + 1):
    p, nrm = hat_pt(HL[-1] * k / nh)
    # 法线：HAT 是顺时针走的，取右手外侧
    nrm = Vector((-nrm.x, -nrm.y)) if (p.x * nrm.x + p.y * nrm.y) < 0 else nrm
    q = p + nrm * .35
    box(q.x, q.y, ZN1 + .6, .3, .7, H - .2 - ZN1 - .6, fin, rz=math.atan2(nrm.y, nrm.x) + math.pi / 2)
P_ = [hat_pt(HL[-1] * k / 24) for k in range(25)]
for (p, n0), (q, n1) in zip(P_, P_[1:]):
    pp = p + (n0 if (p.x * n0.x + p.y * n0.y) > 0 else -n0) * .5; qq = q + (n1 if (q.x * n1.x + q.y * n1.y) > 0 else -n1) * .5
    bar((pp.x, pp.y, ZN1 + .4), (qq.x, qq.y, ZN1 + .4), .9, .9, fin)

# ------------------------------------------------------------------ 塔顶「帽子」（第二轮，照生成参考图 04）：深蓝带上方（ZN1 ~ 顶）左半边用一圈密排白竖鳍包住——
#   左侧面、两个左切角都换成 0.9 米一根的粗鳍，再往正面 / 背面各包 9 米；鳍凸出 0.7 米，底沿一道白色收边、顶上和压顶齐
HAT = [(-HX + CH + 9.0, -HY), (-HX + CH, -HY), (-HX, -HY + CH), (-HX, HY - CH), (-HX + CH, HY), (-HX + CH + 9.0, HY)]
HL = [0.0]
for p_, q_ in zip(HAT, HAT[1:]): HL.append(HL[-1] + math.dist(p_, q_))
def hat_pt(s_):
    i = min(len(HAT) - 2, max(j for j in range(len(HL) - 1) if HL[j] <= s_ + 1e-9)); t = (s_ - HL[i]) / (HL[i + 1] - HL[i])
    a_, b_ = Vector(HAT[i]), Vector(HAT[i + 1]); d = (b_ - a_).normalized(); return a_ + (b_ - a_) * t, Vector((d.y, -d.x)) * -1
nh = round(HL[-1] / .9)
for k in range(nh + 1):
    p, nrm = hat_pt(HL[-1] * k / nh)
    # 法线：HAT 是顺时针走的，取右手外侧
    nrm = Vector((-nrm.x, -nrm.y)) if (p.x * nrm.x + p.y * nrm.y) < 0 else nrm
    q = p + nrm * .35
    box(q.x, q.y, ZN1 + .6, .3, .7, H - .2 - ZN1 - .6, fin, rz=math.atan2(nrm.y, nrm.x) + math.pi / 2)
P_ = [hat_pt(HL[-1] * k / 24) for k in range(25)]
for (p, n0), (q, n1) in zip(P_, P_[1:]):
    pp = p + (n0 if (p.x * n0.x + p.y * n0.y) > 0 else -n0) * .5; qq = q + (n1 if (q.x * n1.x + q.y * n1.y) > 0 else -n1) * .5
    bar((pp.x, pp.y, ZN1 + .4), (qq.x, qq.y, ZN1 + .4), .9, .9, fin)

# ------------------------------------------------------------------ 正面 / 背面：每层一道细横框 + 竖框（4.5 米一格）
for sy in (-1, 1):
    y = sy * (HY + .08)
    z = 14.8 + FH
    while z < H - 2:
        if sy < 0 and ZO0 - .5 < z < ZO1 + .5:                          # 开口那几层：横框在开口处断开
            for a, b in ((-HX + CH, OX - OW / 2), (OX + OW / 2, HX - CH)): box((a + b) / 2, y, z, b - a, .15, .16, mull)
        else:
            box(0, y, z, 2 * (HX - CH), .15, .16, mull)
        z += FH
    n = round(2 * (HX - CH) / 4.5)
    for k in range(1, n):
        x = -(HX - CH) + 2 * (HX - CH) * k / n
        if sy < 0 and OX - OW / 2 - .5 < x < OX + OW / 2 + .5: segs = [(14.8, ZO0), (ZO1, H - 1.6)]
        elif False: segs = []
        else: segs = [(14.8, H - 1.6)]
        for z0, z1 in segs: box(x, y, z0, .2, .2, z1 - z0, mull)
# 设备层的小百叶（照片里正面三处、每处左右各一组）
for zf in (H * .27, H * .52, H * .79):
    for xc in (-13.0, 13.0):
        for k in range(4): box(xc - 2.4 + k * 1.6, -HY - .05, zf, .7, .2, 2.2, vent)

# ------------------------------------------------------------------ 塔顶「帽子」（第二轮，照生成参考图 04）：深蓝带上方（ZN1 ~ 顶）左半边用一圈密排白竖鳍包住——
#   左侧面、两个左切角都换成 0.9 米一根的粗鳍，再往正面 / 背面各包 9 米；鳍凸出 0.7 米，底沿一道白色收边、顶上和压顶齐
HAT = [(-HX + CH + 9.0, -HY), (-HX + CH, -HY), (-HX, -HY + CH), (-HX, HY - CH), (-HX + CH, HY), (-HX + CH + 9.0, HY)]
HL = [0.0]
for p_, q_ in zip(HAT, HAT[1:]): HL.append(HL[-1] + math.dist(p_, q_))
def hat_pt(s_):
    i = min(len(HAT) - 2, max(j for j in range(len(HL) - 1) if HL[j] <= s_ + 1e-9)); t = (s_ - HL[i]) / (HL[i + 1] - HL[i])
    a_, b_ = Vector(HAT[i]), Vector(HAT[i + 1]); d = (b_ - a_).normalized(); return a_ + (b_ - a_) * t, Vector((d.y, -d.x)) * -1
nh = round(HL[-1] / .9)
for k in range(nh + 1):
    p, nrm = hat_pt(HL[-1] * k / nh)
    # 法线：HAT 是顺时针走的，取右手外侧
    nrm = Vector((-nrm.x, -nrm.y)) if (p.x * nrm.x + p.y * nrm.y) < 0 else nrm
    q = p + nrm * .35
    box(q.x, q.y, ZN1 + .6, .3, .7, H - .2 - ZN1 - .6, fin, rz=math.atan2(nrm.y, nrm.x) + math.pi / 2)
P_ = [hat_pt(HL[-1] * k / 24) for k in range(25)]
for (p, n0), (q, n1) in zip(P_, P_[1:]):
    pp = p + (n0 if (p.x * n0.x + p.y * n0.y) > 0 else -n0) * .5; qq = q + (n1 if (q.x * n1.x + q.y * n1.y) > 0 else -n1) * .5
    bar((pp.x, pp.y, ZN1 + .4), (qq.x, qq.y, ZN1 + .4), .9, .9, fin)

# ------------------------------------------------------------------ 空中开口：深色内壁、白框、两根红柱、红阳台 + 玻璃栏板
a, b, yb = OX - OW / 2, OX + OW / 2, -HY + 10.0
box(OX, yb - .1, ZO0, OW, .2, OH, inner)                                  # 后墙
for x in (a + .1, b - .1): box(x, -HY + 5, ZO0, .2, 10, OH, inner)          # 两侧内壁
box(OX, -HY + 5, ZO1 - .3, OW, 10, .3, inner)                             # 顶板
box(OX, -HY + 6, ZO0 - .4, OW - .4, 8, .4, roofm)                         # 地板（往里）
for x0, x1, z0, z1 in ((a - .5, b + .5, ZO1, ZO1 + 1.0), (a - .5, a + .5, ZO0, ZO1), (b - .5, b + .5, ZO0, ZO1)):
    box((x0 + x1) / 2, -HY - .35, z0, x1 - x0, .7, z1 - z0, cap)            # 白框
for f in (.22, .78): box(a + OW * f, -HY - .2, ZO0, 1.6, 1.6, OH, red)     # 两根红柱
box(OX, -HY - 1.0, ZO0 - .9, OW + 1.2, 3.0, .9, red)                      # 红阳台（挑出来）
box(OX, -HY - 2.4, ZO0, OW + .8, .12, 1.2, glass('lvfa_rail', '#cfe3ef', rough=.08, metal=.1))

# ------------------------------------------------------------------ 塔顶「帽子」（第二轮，照生成参考图 04）：深蓝带上方（ZN1 ~ 顶）左半边用一圈密排白竖鳍包住——
#   左侧面、两个左切角都换成 0.9 米一根的粗鳍，再往正面 / 背面各包 9 米；鳍凸出 0.7 米，底沿一道白色收边、顶上和压顶齐
HAT = [(-HX + CH + 9.0, -HY), (-HX + CH, -HY), (-HX, -HY + CH), (-HX, HY - CH), (-HX + CH, HY), (-HX + CH + 9.0, HY)]
HL = [0.0]
for p_, q_ in zip(HAT, HAT[1:]): HL.append(HL[-1] + math.dist(p_, q_))
def hat_pt(s_):
    i = min(len(HAT) - 2, max(j for j in range(len(HL) - 1) if HL[j] <= s_ + 1e-9)); t = (s_ - HL[i]) / (HL[i + 1] - HL[i])
    a_, b_ = Vector(HAT[i]), Vector(HAT[i + 1]); d = (b_ - a_).normalized(); return a_ + (b_ - a_) * t, Vector((d.y, -d.x)) * -1
nh = round(HL[-1] / .9)
for k in range(nh + 1):
    p, nrm = hat_pt(HL[-1] * k / nh)
    # 法线：HAT 是顺时针走的，取右手外侧
    nrm = Vector((-nrm.x, -nrm.y)) if (p.x * nrm.x + p.y * nrm.y) < 0 else nrm
    q = p + nrm * .35
    box(q.x, q.y, ZN1 + .6, .3, .7, H - .2 - ZN1 - .6, fin, rz=math.atan2(nrm.y, nrm.x) + math.pi / 2)
P_ = [hat_pt(HL[-1] * k / 24) for k in range(25)]
for (p, n0), (q, n1) in zip(P_, P_[1:]):
    pp = p + (n0 if (p.x * n0.x + p.y * n0.y) > 0 else -n0) * .5; qq = q + (n1 if (q.x * n1.x + q.y * n1.y) > 0 else -n1) * .5
    bar((pp.x, pp.y, ZN1 + .4), (qq.x, qq.y, ZN1 + .4), .9, .9, fin)

# ------------------------------------------------------------------ 平顶：压顶 + 屋面 + 几根小天线 + 机房
ring(offset(base, .6), offset(base, -.6), H - 1.6, H, cap)
prism(offset(base, -.6), H - 1.6, H - .8, roofm)
box(4, 4, H - .8, 22, 14, 3.0, cap)
for x, y in ((-HX * .5, -HY * .4), (HX * .4, HY * .3), (0, 0)): cyl(x, y, H + 2.2, .2, 8, mull, seg=6, r2=.1)

lib.finish('lvfa', bevel=.1)
json.dump({'c': [-1972.0, -2714.29], 'face': -2.3387, 'g': 1.2,
           '备注': 'c/face 按 xmmarks.js 的 pcaRect 和「最朝海的宽面当正面」重算（不是 fp.json 的 face）；正面 = 空中开口那面；平面 52.6×32.3，高 339.9。'},
          open(os.path.join(lib.OUT_GLB, 'lvfa.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

# 帝景苑塔楼（只做一栋 = 五栋里最高那栋，251.1 米；游戏里复制五次、按各自占地和高度缩放）
# 依据（没有实景照片，参考图 03 是概念图）：以 v2/xmmarks.js `if (L.dijing)` 那段注释为准（百度地图相册实景照片 + 效果图）：
#   香槟白立面密排白色竖线条、每层一圈圆角挑出的阳台、顶上深灰色两级退台塔冠、底下一圈白石材裙楼（14 米）
# 尺寸：照 xmmarks.js 的拆分逻辑（frame() 主轴外框 → 长边 > 短边 1.3 倍就拆两栋）复算 world.json 的三块地，最高那栋是方的那块地上的单栋：
#   塔身圆角矩形 半宽 hu=18.47（frame 的 u 方向）× 半深 hw=22.85（frame 的 f/w 方向），圆角 r = min(hu,hw)·0.42 = 7.76；
#   裙楼 = 那块地的外框 42.9 × 51.7（圆角 4），高 14；塔身 14 ~ H-18，白檐 H-18 ~ H-16.6，塔冠两级 H-16.6 ~ H+3，压顶到 H+3.8
# 坐标：原点 = 塔中心、地面；Blender X = frame 的 u 方向，Blender -Y（glTF +Z）= frame 的 f 方向（F.fx, F.fz）。
#   游戏里：position = F.P(um, wm)、y = g；rotation.y = atan2(F.fx, F.fz)；其他四栋 scale = (hu/18.47, H/251.1, hw/22.85)
# 大平层：penthouse.js 在最高那栋 Yf = g+H-28 ~ Yt = Yf+10.2（模型里 223.1 ~ 233.3 米）自己做两层通高玻璃、地板和泳池（泳池往下挖）。
#   所以这一段（220.1 ~ 233.3 米）的玻璃、阳台、竖线条全放在名字以 dj_ph_ 开头的物体里，最高那栋接入时把 dj_ph_* 隐藏即可；
#   下面塔身在 220.1 米封顶（给泳池留 3 米），上面塔身从 233.3 米开始且带底板。其他四栋照常显示 dj_ph_*（就是普通楼层）。
# 正面（-Y）放裙楼大堂门；塔身四面一样。
import sys, os, json, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, prism, ring, offset, rrect, resample, mat, glass, P, bm_of
from mathutils import Vector

lib.reset()
HU, HW, R = 18.47, 22.85, 7.76
H = 251.1; PH = 14.0; FH = 3.2
YF = H - 28.0; YT = YF + 10.2; YCUT = YF - 3.0          # 大平层段
TOP0 = H - 18.0                                          # 塔身顶（白檐下沿）

body = rrect(0, 0, HU, HW, R, seg=5)

# ------------------------------------------------------------------ 材质（dj_ph_* = 大平层那一段）
def mats(pre):
    return dict(
        gl=glass(pre + 'glass', '#a3b3bf', rough=.2, metal=.15),                   # 阳台后面的浅灰蓝玻璃
        slab=bevel(mat(pre + 'slab', '#e8cb96', .5), 0),                          # 香槟色阳台板（第二轮：比竖线条深一档，拉开层次）
        rail=glass(pre + 'rail', '#d3e0e6', rough=.12, metal=.05),                 # 玻璃栏板
        fin=bevel(mat(pre + 'fin', '#fdfbf6', .4), 0),                            # 白色竖线条（更白）
    )
M0 = mats('dj_'); MP = mats('dj_ph_')
stone = mat('dj_stone', '#efe6d6', .7)
cap = bevel(mat('dj_cap', '#f7f3ea', .5), 0)
crown = glass('dj_crown', '#6a7b8c', rough=.25, metal=.3)                         # 深灰（偏灰蓝，不用死黑）塔冠玻璃
cmul = bevel(mat('dj_crown_mull', '#46525e', .45, .25), 0)                      # 塔冠深灰竖肋
lit = mat('dj_lit', '#f5dcb0', .7, lit=True)
podg = glass('dj_pod_glass', '#b7d0dc', rough=.08, metal=.1)
roofm = mat('dj_roof', '#c9cdc8', .85)
dark = mat('dj_mech', '#6f7880', .7)

def M(z):  # 这一层归哪套材质
    return MP if YCUT - .01 <= z < YT - .01 else M0

# ------------------------------------------------------------------ 裙楼（14 米白石材）：首层通高石柱 + 玻璃店面，上半截石材墙开窗，正门雨棚
PO = rrect(0, 0, 21.45, 25.85, 4.0, seg=4)
ZG = 7.6                                                                  # 首层（店面）高度
prism(offset(PO, -3.2), 0, ZG - .2, lit)                                  # 店堂暖光
prism(offset(PO, -1.6), 0, ZG, podg, cap_top=False)                       # 退进去 1.6 米的玻璃店面
for p, t, nrm, s_ in resample(offset(PO, -1.5), 2.6):                     # 店面竖框
    box(p.x, p.y, 0, .14, .2, ZG, cap, rz=math.atan2(t.y, t.x))
ring(offset(PO, -1.45), offset(PO, -1.75), 3.6, 3.8, cap)                 # 店面中间横框（门楣）
prism(PO, ZG, PH, stone)                                                  # 上半截石材墙
for p, t, nrm, s_ in resample(PO, 5.2):
    rz = math.atan2(t.y, t.x); q = p - nrm * .6
    w = p + t * 2.6 + nrm * .05
    if abs(w.x) < 21.45 - 4.6 or abs(w.y) < 25.85 - 4.6:                  # 上半截竖窗（错开半格，落在两柱之间；圆角上不开）
        box(w.x, w.y, ZG + 1.3, 2.4, .2, 3.8, podg, rz)
    if p.y < -25 and abs(p.x) < 6.5: continue                             # 正门那里不放柱
    box(q.x, q.y, 0, 1.5, 1.5, .5, cap, rz)                               # 柱础
    box(q.x, q.y, .5, 1.2, 1.2, ZG - 1.1, stone, rz)                      # 通高石柱（首层）
    box(q.x, q.y, ZG - .6, 1.5, 1.5, .6, cap, rz)                         # 柱头
ring(offset(PO, .35), offset(PO, -.3), ZG - .1, ZG + .5, cap)            # 首层顶横檐
ring(offset(PO, .7), offset(PO, -.5), PH - .2, PH + 1.2, cap)            # 裙楼顶白檐
prism(offset(PO, -.5), PH, PH + .3, roofm)
# 正门（-Y 正中）：两层高石材门框 + 玻璃挑檐雨棚 + 两根柱
for sx in (-1, 1): box(sx * 4.9, -26.25, 0, 1.2, 1.0, 10.6, cap)          # 门框两侧
box(0, -26.25, 9.4, 11.0, 1.0, 1.6, cap)                                  # 门楣
box(0, -24.9, 0, 8.6, 1.2, 9.4, lit)                                      # 门洞里暖光（退在店面线以里）
box(0, -25.75, 0, 8.6, .15, 9.4, podg)                                    # 门厅玻璃
box(0, -25.85 - 3.4, 6.6, 14.0, 6.4, .45, cap)                            # 雨棚板
box(0, -25.85 - 3.4, 7.05, 13.0, 5.6, .15, podg)                          # 雨棚顶玻璃
for sx in (-6.2, 6.2):
    box(sx, -25.85 - 6.0, 0, .7, .7, 6.6, stone); box(sx, -25.85 - 6.0, 0, 1.0, 1.0, .4, cap)

# ------------------------------------------------------------------ 塔身：灰蓝玻璃芯 + 每层圆角阳台板 + 玻璃栏板 + 白竖线条
prism(body, PH, YCUT, M0['gl'])
prism(body, YCUT, YT, MP['gl'], cap_top=False)
prism(body, YT, TOP0 + .2, M0['gl'], cap_bot=True)
SL_O = offset(body, 1.35); SL_I = offset(body, -.2); RL = offset(body, 1.2)
z = PH + FH
while z < TOP0 - .5:
    m = M(z)
    if True:                                                              # 大平层段的阳台归 dj_ph_*：最高那栋隐藏后就是 xmmarks.js 那样的通高玻璃
        ring(SL_O, SL_I, z - .55, z, m['slab'])
        # 玻璃栏板：只做外面一圈薄带（内外两面）
        bm = bm_of(m['rail']); lo = [bm.verts.new((x, y, z)) for x, y in RL]; hi = [bm.verts.new((x, y, z + 1.0)) for x, y in RL]
        n = len(RL)
        for i in range(n): bm.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i]))
    z += FH
# 白色竖线条：长边每面 4 组双线、短边 3 组（效果图：成对的细竖线），只在直边上；分三段（大平层段单独）
def fins_on(p0, p1, groups):
    p0, p1 = Vector(p0), Vector(p1); L = (p1 - p0).length; t = (p1 - p0) / L; nrm = Vector((t.y, -t.x)); rz = math.atan2(t.y, t.x)
    for g in range(groups):
        u = L * (g + .5) / groups
        for du in (-.55, .55):
            c = p0 + t * (u + du) + nrm * 1.45
            for z0, z1, m in ((PH + .5, YCUT, M0), (YCUT, YT, MP), (YT, TOP0, M0)):
                box(c.x, c.y, z0, .5, .55, z1 - z0, m['fin'], rz)                  # 外皮比阳台板边再凸 0.375 米
fins_on((-HU + R, -HW), (HU - R, -HW), 3)
fins_on((HU, -HW + R), (HU, HW - R), 4)
fins_on((HU - R, HW), (-HU + R, HW), 3)
fins_on((-HU, HW - R), (-HU, -HW + R), 4)
# 四个圆角各一根粗白竖线（效果图转角那条白边）
for sx in (-1, 1):
    for sy in (-1, 1):
        a = math.atan2(sy, sx); c = Vector((sx * (HU - R) + math.cos(a) * (R + 1.45), sy * (HW - R) + math.sin(a) * (R + 1.45)))
        for z0, z1, m in ((PH + .5, YCUT, M0), (YCUT, YT, MP), (YT, TOP0, M0)):
            box(c.x, c.y, z0, .5, .5, z1 - z0, m['fin'], a)

# ------------------------------------------------------------------ 顶：白檐 + 深灰两级退台塔冠
ring(offset(body, 1.55), offset(body, -.3), TOP0, H - 16.6, cap)
prism(offset(body, -.3), TOP0, H - 16.4, roofm)
c1 = rrect(0, 0, HU * .9, HW * .9, R * .9, seg=5); c2 = rrect(0, 0, HU * .68, HW * .68, R * .7, seg=5)
prism(c1, H - 16.6, H - 6.0, crown)
ring(offset(c1, .35), offset(c1, -.2), H - 6.6, H - 6.0, cap)
prism(c2, H - 6.0, H + 3.0, crown)
ring(offset(c2, .5), offset(c2, -.2), H + 3.0, H + 3.8, cap)
prism(offset(c2, -.2), H + 3.0, H + 3.6, roofm)
for pts, z0, z1, st in ((c1, H - 16.6, H - 6.6, 1.9), (c2, H - 6.0, H + 3.0, 1.9)):     # 塔冠深灰竖肋（第二轮：密一点、凸 0.45 米）
    for p, t, nrm, s_ in resample(pts, st):
        q = p + nrm * .2; box(q.x, q.y, z0, .35, .45, z1 - z0, cmul, rz=math.atan2(t.y, t.x))
ring(offset(c1, .55), offset(c1, -.2), H - 16.6, H - 16.0, cap)           # 第一级下沿白线
# 顶上一圈矮女儿墙（代替原来三个方块），里面放机房 + 冷却塔
c3 = offset(c2, -.6)
ring(c3, offset(c3, -.4), H + 3.6, H + 5.0, cap)
box(0, 2.0, H + 3.6, 12.0, 9.0, 3.2, dark)                                # 机房
box(0, 2.0, H + 6.8, 12.6, 9.6, .3, cap)
for x in (-4.0, 0.0, 4.0): cyl(x, -9.0, H + 3.6, 1.3, 1.8, roofm, seg=10)  # 冷却塔
lib.finish('dijing', bevel=.08)
json.dump({'c': None, 'face': None, 'g': None,
           '备注': '一栋模型给五栋用：位置/朝向/缩放按 xmmarks.js 的 frame() 和拆分逻辑逐栋算（c = F.P(um, wm)，rotation.y = atan2(F.fx, F.fz)，'
                  'scale = (hu/18.47, H/251.1, hw/22.85)，y = g）。裙楼（dj_stone/dj_pod_glass/dj_lit/dj_cap 里 14 米以下的部分）只配最高那栋的方地块；'
                  '两栋一块地的长地块裙楼要另做或把裙楼物体单独拉伸。最高那栋把 dj_ph_* 隐藏，让 penthouse.js 的大平层（Yf=g+H-28 ~ Yf+10.2）露出来。',
           'hu': HU, 'hw': HW, 'r': R, 'H': H, 'PH': PH, 'Yf_local': YF, 'Yt_local': YT, 'ph_band': [YCUT, YT]},
          open(os.path.join(lib.OUT_GLB, 'dijing.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)

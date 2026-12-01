# 老城多层住宅（res_r01）：八九十年代六层砖混板楼，24×11 米，底层 3.6、上面每层 2.9。
# 正面：楼梯间在中间，是一条凸出的浅色竖条，每层一扇小窗，底下是入口 + 小雨棚；两边每个开间一扇窗，外面罩不锈钢防盗网笼，
#   窗下挂白色空调外机；右半边隔层有一个封闭阳台（白铝框玻璃）；底层浅灰水刷石，两间小店的灰色卷帘门。
# 背面：中间一列小阳台（栏杆 + 门 + 小窗）夹两根落水管，两边同样是防盗网窗 + 空调；底层小窗带铁栅。
# 两端山墙：每层一扇小窗带窄防盗网。
# 屋顶：女儿墙 + 压顶，方形水泥水箱（四脚 + 水管），两台太阳能热水器，蓝色铁皮加建棚（门窗 + 竖肋），晾衣架挂衣服。
# 依据：
#   1. 实景照片：无（类型楼，不对具体某栋）
#   2. 居民楼生图提示词.md R01 段（白 / 米色小瓷砖、水刷石底层、不锈钢防盗网笼、蓝绿色玻璃白铝框、竖条楼梯间、空调外机、
#      水泥水箱、太阳能、蓝色铁皮棚、晾衣架、两间卷帘门店面）
#   3. 生成参考图 参考图/生成参考_居民楼/R01_老城多层_正面/背面.png；尺寸按 README_居民楼.md（24×11、6 层）
# 刻意不同：瓷砖分格不做（不用贴图，面数也不够）；正面、背面的开间按「开间 × 层」统一成规整重复单元；
#   参考图背面没有店面、正面有，照参考图做（店面只在正面）。
# 跑法：blender -b -P tools/v2/bld/b_res_r01.py [-- norender] [only=res_r01_b]
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, prism, ring, offset, mat, glass, bm_of
from mathutils import Vector

# ================================================================ 可调参数（默认款）
DEF = dict(
    NB=2,       # 楼梯间每一侧的开间数（总宽 = NB×UW×2 + SW）
    UW=5.25,    # 开间宽（米）
    SW=3.0,     # 楼梯间宽
    D=11.0,     # 进深
    NF=6,       # 层数（含底层）
    H1=3.6,     # 底层层高
    FH=2.9,     # 标准层层高
    seed=1,     # 空调、封闭阳台的随机分布
)
# 变体：_b 短一点、少一层；_c 长一点、多一层、进深大一点
VARIANTS = [('res_r01', {}), ('res_r01_b', dict(NB=1, NF=5)), ('res_r01_c', dict(NB=3, NF=7, D=12.0, seed=3)),
            # 城里接入加的矮款：3–4 层、进深 9–10 米
            ('res_r01_d', dict(NB=1, NF=4, D=10.0, seed=5)), ('res_r01_e', dict(NB=2, NF=4, D=10.0, seed=6)), ('res_r01_f', dict(NB=1, NF=3, D=9.0, seed=7))]


# ================================================================ 立面小工具（本脚本自用）
def rod(p, q, w, m, sides=4):
    """两点间一根细杆，只有侧面（sides=4 方杆 8 三角面；sides=3 三棱杆 6 三角面），两头不封"""
    p, q = Vector(p), Vector(q); d = q - p; L = d.length
    if L < 1e-6: return
    z = d / L; u = Vector((0, 0, 1)) if abs(z.z) < .99 else Vector((1, 0, 0))
    x = u.cross(z).normalized(); y = z.cross(x)
    bm = bm_of(m); vs = []
    ang = [math.pi / 4 + k * math.tau / sides for k in range(sides)]
    r = w / 2 * (1.414 if sides == 4 else 1.3)
    for c in (p, q):
        for a in ang:
            vs.append(bm.verts.new(c + x * (math.cos(a) * r) + y * (math.sin(a) * r)))
    for i in range(sides):
        j = (i + 1) % sides; bm.faces.new((vs[i], vs[j], vs[sides + j], vs[sides + i]))


class Face:
    """一面墙的局部坐标：u 沿墙（p0→p1），d 朝外（逆时针轮廓的右手外法线），z 向上"""
    def __init__(s, p0, p1):
        s.p0 = Vector((p0[0], p0[1], 0.)); q = Vector((p1[0], p1[1], 0.))
        s.L = (q - s.p0).length; s.t = (q - s.p0) / s.L
        s.n = Vector((s.t.y, -s.t.x, 0.)); s.rz = math.atan2(s.t.y, s.t.x)

    def P(s, u, d, z):
        return s.p0 + s.t * u + s.n * d + Vector((0, 0, z))

    def box(s, u, z, w, h, d0, d1, m):
        c = s.P(u, (d0 + d1) / 2, z); box(c.x, c.y, c.z, w, d1 - d0, h, m, s.rz)

    def rod(s, u0, z0, d0, u1, z1, d1, w, m, sides=4):
        rod(s.P(u0, d0, z0), s.P(u1, d1, z1), w, m, sides)

    def quad(s, u, z, w, h, d, m):
        bm = bm_of(m)
        bm.faces.new([bm.verts.new(s.P(u + a * w / 2, d, z + b)) for a, b in ((-1, 0), (1, 0), (1, h), (-1, h))])

    def frame(s, u, z, w, h, bw, d0, d1, m, sides=True):
        """贴墙的方框（窗套 / 门套）：外框 w×h、框宽 bw，从 d0 凸到 d1；正面 + 内外侧面 24 三角面（sides=False 只要正面 8 个）"""
        bm = bm_of(m)
        O = [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)]
        I = [(-w / 2 + bw, bw), (w / 2 - bw, bw), (w / 2 - bw, h - bw), (-w / 2 + bw, h - bw)]
        Of = [bm.verts.new(s.P(u + a, d1, z + b)) for a, b in O]; If = [bm.verts.new(s.P(u + a, d1, z + b)) for a, b in I]
        Ob = [bm.verts.new(s.P(u + a, d0, z + b)) for a, b in O]; Ib = [bm.verts.new(s.P(u + a, d0, z + b)) for a, b in I]
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new((Of[i], Of[j], If[j], If[i]))
            if sides:
                bm.faces.new((Ob[i], Ob[j], Of[j], Of[i]))
                bm.faces.new((If[i], If[j], Ib[j], Ib[i]))


# ================================================================ 建一栋
def make(key, NB, UW, SW, D, NF, H1, FH, seed):
    lib.reset()
    rnd = random.Random(seed)
    W = NB * UW * 2 + SW; HX, HY = W / 2, D / 2
    HR = H1 + (NF - 1) * FH                                  # 屋面
    ZF = [0.0] + [H1 + i * FH for i in range(NF - 1)]        # 每层楼面
    ZR = HR + .1                                             # 屋面板顶

    # ---- 材质
    wallM = mat('r01_wall', '#f1e3c6', .72)                  # 米色小瓷砖（不做分格）
    wall2M = bevel(mat('r01_wall2', '#f6eddb', .7), 0)       # 阳台栏板、封闭阳台：浅一档（数量多，不倒角）
    stairM = mat('r01_stair', '#f6eddb', .7)                 # 楼梯间竖条（同色、带倒角）
    baseM = mat('r01_base', '#b6b5b0', .92)                  # 底层水刷石
    bandM = bevel(mat('r01_band', '#e8b585', .6), 0)         # 层间线脚（浅橙）
    capM = bevel(mat('r01_cap', '#efd6ae', .6), 0)           # 门套、阳台挑板（数量多，不倒角）
    capBM = mat('r01_cap_b', '#efd6ae', .6)                  # 檐口、女儿墙压顶、雨棚（带倒角）
    winM = glass('r01_glass', '#5f9f9b', rough=.12, metal=.2)  # 蓝绿色玻璃
    frmM = bevel(mat('r01_frame', '#f4f2ec', .5), 0)         # 白铝窗框、窗套
    cageM = bevel(mat('r01_cage', '#b8b2a7', .36, .45), 0)    # 一楼铁栅、扶手、晾衣架
    steelM = bevel(mat('r01_cage_steel', '#c9d0d6', .3, .55), 0)  # 防盗网笼：偏亮的银灰，和米色墙拉开
    acM = bevel(mat('r01_ac', '#f2f2ee', .5), 0)
    acdM = bevel(mat('r01_ac_dark', '#737981', .6), 0)
    shutM = bevel(mat('r01_shutter', '#a7abaf', .5, .3), 0)  # 卷帘门
    shut2M = bevel(mat('r01_shutter_box', '#8e9398', .5, .3), 0)
    darkM = mat('r01_dark', '#5d646d', .85)                  # 楼梯口里面的暗面
    doorM = bevel(mat('r01_door', '#e9e1d2', .6), 0)
    roofM = mat('r01_roof', '#a9adb0', .88)
    pipeM = bevel(mat('r01_pipe', '#ece7dc', .5), 0)
    tankM = mat('r01_tank', '#c3c4c1', .85)
    tinM = mat('r01_tin', '#3d79c3', .55, .1)                # 蓝色铁皮
    tin2M = bevel(mat('r01_tin_rib', '#2f64a8', .55, .1), 0)
    solM = bevel(mat('r01_solar', '#3b6db3', .25, .35), 0)
    sol2M = bevel(mat('r01_solar_tube', '#6f9bd6', .3, .3), 0)
    solTM = mat('r01_solar_tank', '#f2efe9', .4)
    rustM = bevel(mat('r01_rust', '#b5573e', .6), 0)
    cloth = [bevel(mat(f'r01_cloth{i}', c, .85), 0) for i, c in enumerate(('#f7f7f3', '#8cc4ec', '#f3a8ba', '#f2d36b', '#9fd49a'))]

    rect = [(-HX, -HY), (HX, -HY), (HX, HY), (-HX, HY)]
    F = Face((-HX, -HY), (HX, -HY))          # 正面（-Y）
    B = Face((HX, HY), (-HX, HY))            # 背面（+Y）
    SL = Face((-HX, HY), (-HX, -HY))         # 左山墙（-X）
    SR = Face((HX, -HY), (HX, HY))           # 右山墙（+X）

    # ---- 小构件
    def win(Fc, u, z, w, h, d=0.0, mull=True, sill=True, sides=True):
        """窗：玻璃 + 白窗套 + 中梃 + 窗台（罩在防盗网里的窗不要中梃、窗台和窗套侧面，看不见）"""
        Fc.quad(u, z, w, h, d + .03, winM)
        Fc.frame(u, z - .1, w + .2, h + .2, .12, d, d + .1, frmM, sides=sides)
        if mull: Fc.rod(u, z, d + .06, u, z + h, d + .06, .06, frmM)
        if sill: Fc.box(u, z - .18, w + .4, .08, d, d + .16, frmM)

    def cage(Fc, u, z, w, h, dep=.55, nv=4, d=0.0):
        """不锈钢防盗网笼（凸出 dep 米）：底托板 + 顶上小斜雨披 + 正面 nv 根粗竖杆 + 两道横杆 +
        两侧各一根竖杆一道横杆（约 96 三角面）"""
        Fc.box(u, z - .07, w + .1, .07, d, d + dep + .05, steelM)                     # 托板
        bar(Fc.P(u, d, z + h + .24), Fc.P(u, d + dep + .14, z + h + .02), w + .24, .05, steelM)   # 斜雨披
        for k in range(nv):
            uu = u - w / 2 + w * k / (nv - 1)
            Fc.rod(uu, z, d + dep, uu, z + h + .06, d + dep, .058, steelM)
        for zz in (z + h * .36, z + h * .76):
            Fc.rod(u - w / 2, zz, d + dep, u + w / 2, zz, d + dep, .045, steelM, 3)
        for sx in (-1, 1):
            uu = u + sx * w / 2
            Fc.rod(uu, z, d + dep * .45, uu, z + h + .12, d + dep * .45, .05, steelM)
            Fc.rod(uu, z + h * .56, d, uu, z + h * .56, d + dep, .045, steelM, 3)

    def ac(Fc, u, z, d=0.0):
        """空调外机：机身 + 风扇格栅 + 托架"""
        Fc.box(u, z, .82, .54, d, d + .3, acM)
        Fc.box(u - .12, z + .08, .42, .38, d + .3, d + .32, acdM)
        Fc.box(u, z - .05, .72, .05, d, d + .32, cageM)

    def shutter(Fc, u, w, h=2.75, d=.06):
        """底层店面卷帘门：门套 + 帘面 + 横肋 + 卷帘盒"""
        Fc.frame(u, 0, w + .5, h + .55, .25, d, d + .14, capM)
        Fc.box(u, 0, w, h, d - .02, d + .05, shutM)
        for k in range(1, 9):
            Fc.rod(u - w / 2, h * k / 9, d + .06, u + w / 2, h * k / 9, d + .06, .05, shut2M)
        Fc.box(u, h - .05, w + .25, .4, d, d + .38, shut2M)

    def sunroom(Fc, u, zf, w, dep=.9):
        """封闭阳台：实心栏板 + 白铝框玻璃 + 顶板 + 前面挂一台空调"""
        Fc.box(u, zf, w, .95, 0, dep, wall2M)
        Fc.box(u, zf + .95, w + .06, .08, 0, dep + .04, frmM)
        gz, gh = zf + 1.03, 1.42
        Fc.quad(u, gz, w - .08, gh, dep - .05, winM)
        for sx in (-1, 1):
            Fc.box(u + sx * (w / 2 - .04), gz, .04, gh, 0, dep - .05, winM)
        n = max(2, round(w / .95))
        for k in range(n + 1):
            uu = u - w / 2 + .04 + (w - .08) * k / n
            Fc.rod(uu, gz, dep - .02, uu, gz + gh, dep - .02, .07, frmM)
        Fc.rod(u - w / 2, gz + gh * .62, dep - .02, u + w / 2, gz + gh * .62, dep - .02, .06, frmM)
        for sx in (-1, 1):
            Fc.rod(u + sx * (w / 2 - .04), gz + gh * .62, 0, u + sx * (w / 2 - .04), gz + gh * .62, dep - .02, .06, frmM)
        Fc.box(u, gz + gh, w + .22, .14, 0, dep + .12, wall2M)
        ac(Fc, u + w / 2 - .9, zf + .22, d=dep)

    # ================================================================ 楼身
    prism(rect, 0, HR, wallM)
    ring(offset(rect, .06), offset(rect, -.1), 0, H1 - .1, baseM)                 # 底层水刷石外皮（凸 6 厘米）
    for z in ZF[1:]:                                                               # 层间线脚
        ring(offset(rect, .13), offset(rect, -.05), z - .12, z + .1, bandM)
    ring(offset(rect, .17), offset(rect, -.05), HR - .25, HR + .1, capBM)          # 檐口
    prism(offset(rect, -.2), HR, ZR, roofM)                                        # 屋面板
    ring(offset(rect, .08), offset(rect, -.22), HR + .1, HR + 1.0, wallM)         # 女儿墙
    ring(offset(rect, .2), offset(rect, -.32), HR + 1.0, HR + 1.16, capBM)         # 压顶

    # ================================================================ 正面
    us_l = [UW * (k + .5) for k in range(NB)]                     # 左半边各开间中心
    us_r = [NB * UW + SW + UW * (k + .5) for k in range(NB)]      # 右半边
    uc = W / 2
    # 楼梯间竖条：凸出 0.22，一直到女儿墙顶，自带压顶
    F.box(uc, H1 - .4, SW, HR + 1.0 - (H1 - .4), 0, .22, stairM)
    F.box(uc, HR + 1.0, SW + .3, .16, -.2, .36, capBM)
    for i in range(1, NF):                                        # 楼梯间每层一扇小窗（休息平台高度）
        win(F, uc, ZF[i] + .95, 1.15, .9, d=.22)
    # 入口：门洞（暗面）+ 门套 + 台阶 + 雨棚
    F.box(uc, 0, SW - 1.0, H1 - .9, .02, .08, darkM)
    F.frame(uc, 0, SW - .5, H1 - .65, .25, .06, .24, capM)
    for k in range(3):
        F.box(uc, 0, SW - .8 - k * .2, .48 - k * .15, .06, .5 + (2 - k) * .3, baseM)
    for k in range(5):                                            # 门洞里看得见的楼梯扶手
        F.rod(uc + .55, .45 + k * .45, .1, uc + .55, .45 + k * .45 + .9, .1, .05, cageM)
    F.rod(uc + .55, 1.35, .1, uc + .55, 2.9, .1, .06, cageM)
    F.box(uc, H1 - .62, SW + .6, .2, 0, 1.25, capBM)
    # 底层店面：每半边 1～2 间卷帘门
    for half in (us_l, us_r):
        a, b = half[0] - UW / 2, half[-1] + UW / 2
        ns = max(1, round(NB / 2)); sw = min(4.6, (b - a) / ns - 1.1)
        for k in range(ns): shutter(F, a + (b - a) * (k + .5) / ns, sw)
    # 标准层：防盗网窗 + 空调；右半边靠楼梯间那一间隔层做封闭阳台；正面、背面各随机留约一成的窗不装网（至少一扇）
    cells = [(i, k) for i in range(1, NF) for k in range(2 * NB)]
    nbare = max(1, len(cells) // 10)
    bare_f = set(rnd.sample(cells, nbare)); bare_b = set(rnd.sample(cells, nbare))
    for i in range(1, NF):
        zf = ZF[i]
        for side, us in ((-1, us_l), (1, us_r)):
            for k, u in enumerate(us):
                inner = (k == NB - 1) if side < 0 else (k == 0)
                if side > 0 and inner and i % 2 == 0 and i < NF - 1:
                    sunroom(F, u, zf, UW - .6); continue
                if (i, k + (NB if side > 0 else 0)) in bare_f:          # 少数窗不装网
                    win(F, u, zf + .88, 2.9, 1.38)
                else:
                    win(F, u, zf + .88, 2.9, 1.38, mull=False, sill=False, sides=False)
                    cage(F, u, zf + .74, 3.35, 1.68)
                if inner or rnd.random() < .35:
                    ac(F, u + .62 * (1 if side < 0 else -1) * (1 if inner else -1), zf + .12)

    # ================================================================ 背面（u 从 +X 端往 -X 走；楼梯间仍在正中）
    for i in range(1, NF):
        zf = ZF[i]
        # 中间一列小阳台：门 + 小窗 + 挑板 + 栏板 + 栏杆
        B.box(uc + .55, zf, .85, 2.05, 0, .06, doorM)
        B.frame(uc + .55, zf, 1.05, 2.15, .1, 0, .1, frmM)
        win(B, uc - .6, zf + 1.0, .9, .95)
        B.box(uc, zf - .14, 2.8, .14, 0, 1.15, capM)
        B.box(uc, zf, 2.8, .3, .98, 1.12, wall2M)
        for sx in (-1, 1): B.box(uc + sx * 1.33, zf, .14, .3, 0, 1.12, wall2M)
        B.rod(uc - 1.38, zf + 1.02, 1.05, uc + 1.38, zf + 1.02, 1.05, .07, frmM)
        for sx in (-1, 1): B.rod(uc + sx * 1.33, zf + 1.02, 0, uc + sx * 1.33, zf + 1.02, 1.05, .07, frmM)
        for k in range(7):
            uu = uc - 1.2 + 2.4 * k / 6
            B.rod(uu, zf + .3, 1.05, uu, zf + 1.02, 1.05, .045, frmM)
        # 两边：防盗网窗 + 空调
        for side, us in ((-1, us_l), (1, us_r)):
            for k, u in enumerate(us):
                if (i, k + (NB if side > 0 else 0)) in bare_b:
                    win(B, u, zf + .88, 2.9, 1.38)
                else:
                    win(B, u, zf + .88, 2.9, 1.38, mull=False, sill=False, sides=False)
                    cage(B, u, zf + .74, 3.35, 1.68)
                if rnd.random() < .6: ac(B, u - .55, zf + .12)
    # 两根落水管：贴着阳台两边，从地到女儿墙顶，弯进屋面；每层一根横支管
    for sx in (-1, 1):
        u = uc + sx * 1.75
        B.rod(u, 0, .14, u, HR + 1.3, .14, .15, pipeM)
        B.rod(u, HR + 1.3, .14, u, HR + 1.3, -.6, .15, pipeM)
        B.box(u, 0, .45, .5, 0, .45, pipeM)
        for i in range(1, NF):
            B.rod(u, ZF[i] + .5, .14, uc + sx * 1.42, ZF[i] + .5, .6, .09, pipeM)
    # 底层：每个开间一扇带铁栅的小窗，中间一扇小门
    for u in us_l + us_r:
        win(B, u, 1.35, 1.5, 1.05, d=.06, mull=False)
        for k in range(5): B.rod(u - .6 + .3 * k, 1.35, .22, u - .6 + .3 * k, 2.4, .22, .045, cageM)
        B.rod(u - .7, 1.88, .22, u + .7, 1.88, .22, .04, cageM)
    B.box(uc, 0, 1.0, 2.2, .02, .1, doorM)
    B.frame(uc, 0, 1.25, 2.35, .12, .06, .18, capM)

    # ================================================================ 两端山墙：每层一扇窄防盗网小窗
    for S in (SL, SR):
        ncol = max(1, round(D / 9))
        for c in range(ncol):
            u = S.L * (c + .5) / ncol
            for i in range(NF):
                zf = ZF[i]; z = zf + (1.2 if i == 0 else .9)
                win(S, u, z, 1.0, 1.2, d=.06 if i == 0 else 0.0, sill=i == 0, sides=i == 0)
                if i == 0:
                    for k in range(4): S.rod(u - .36 + .24 * k, z, .2, u - .36 + .24 * k, z + 1.2, .2, .045, cageM)
                else:
                    cage(S, u, z - .12, 1.3, 1.48, dep=.45, nv=3)

    # ================================================================ 屋顶
    xb = -HX + .45; yb = HY - .45                     # 屋面左后角（女儿墙里面）
    # 方形水泥水箱：四脚 + 箱体 + 箱盖缝 + 进出水管
    tx, ty = xb + 1.65, yb - 1.3
    for sx in (-1, 1):
        for sy in (-1, 1): box(tx + sx * 1.15, ty + sy * .8, ZR, .3, .3, .55, tankM)
    box(tx, ty, ZR + .55, 3.0, 2.2, 1.6, tankM)
    box(tx, ty, ZR + 1.9, 3.06, 2.26, .07, bevel(mat('r01_tank_seam', '#a9aba8', .85), 0))
    px = tx + 1.65
    rod((tx + .7, ty - .5, ZR + 2.15), (tx + .7, ty - .5, ZR + 2.5), .14, pipeM)
    rod((tx + .7, ty - .5, ZR + 2.5), (px, ty - .5, ZR + 2.5), .14, pipeM)
    rod((px, ty - .5, ZR + 2.5), (px, ty - .5, ZR), .14, pipeM)
    rod((px, ty - .5, ZR + .3), (px + .5, ty - .5, ZR + .3), .14, pipeM)
    # 太阳能热水器：斜放蓝色集热板（朝前）+ 白色横水箱（红褐端盖）+ 支架
    nsol = 2 if W >= 17 else 1
    x = tx + 2.6
    for k in range(nsol):
        sx_ = x + .95 + k * 2.1; sy_ = yb - 1.6
        p = Vector((sx_, sy_ - .75, ZR + .25)); q = Vector((sx_, sy_ + .45, ZR + 1.25))
        bar(p, q, 1.6, .06, solM)
        dv = (q - p).normalized(); nv = Vector((0, -dv.z, dv.y))
        for j in range(7):
            o = Vector((-.66 + j * .22, 0, 0)) + nv * .05
            rod(p + o + dv * .05, q + o - dv * .05, .07, sol2M)
        cyl(sx_ - .9, sy_ + .75, ZR + 1.42, .3, 1.8, solTM, seg=14, axis='X')
        for ex in (-.98, .9): cyl(sx_ + ex, sy_ + .75, ZR + 1.42, .33, .08, rustM, seg=14, axis='X')
        for ex in (-.75, .75):
            rod((sx_ + ex, p.y, ZR), (sx_ + ex, p.y, p.z), .07, rustM)
            rod((sx_ + ex, sy_ + .75, ZR), (sx_ + ex, sy_ + .75, ZR + 1.15), .07, rustM)
            rod((sx_ + ex, p.y, ZR + .1), (sx_ + ex, sy_ + .75, ZR + .1), .07, rustM)
    xs_end = x + nsol * 2.1 + .3
    # 蓝色铁皮加建棚：箱体 + 一圈竖肋 + 略挑出的屋面板 + 横肋 + 正面门窗 + 背面小窗
    sw_, sd_, sh_ = 4.4, 3.0, 2.3
    scx = max(xs_end + sw_ / 2 + .2, HX * .15); scy = yb - sd_ / 2 - .1
    rx0, rx1, ry = HX - 3.4, HX - .9, -HY + 2.2                  # 晾衣架默认在右前方
    if scx + sw_ / 2 > HX - 3.2:                                  # 后排放不下（楼短）：棚挪到右前方，晾衣架挪到左前方
        scx, scy = HX - .45 - sw_ / 2 - .3, -HY + .45 + sd_ / 2 + .5
        rx0, rx1 = -HX + 1.2, -HX + 3.7
    box(scx, scy, ZR, sw_, sd_, sh_, tinM)
    box(scx, scy - .2, ZR + sh_, sw_ + .4, sd_ + .8, .12, tinM)
    SF = Face((scx - sw_ / 2, scy - sd_ / 2), (scx + sw_ / 2, scy - sd_ / 2))
    SB = Face((scx + sw_ / 2, scy + sd_ / 2), (scx - sw_ / 2, scy + sd_ / 2))
    SLs = Face((scx - sw_ / 2, scy + sd_ / 2), (scx - sw_ / 2, scy - sd_ / 2))
    SRs = Face((scx + sw_ / 2, scy - sd_ / 2), (scx + sw_ / 2, scy + sd_ / 2))
    for S in (SF, SB, SLs, SRs):
        n = int(S.L / .36)
        for k in range(1, n):
            S.rod(S.L * k / n, 0, .03, S.L * k / n, sh_, .03, .07, tin2M)
    for k in range(9):
        xx = scx - sw_ / 2 - .1 + (sw_ + .2) * k / 8
        rod((xx, scy - sd_ / 2 - .58, ZR + sh_ + .14), (xx, scy + sd_ / 2 + .18, ZR + sh_ + .14), .08, tin2M)
    win(SF, 1.4, 1.05, 1.1, .8, d=.06)
    SF.box(3.2, 0, .8, 1.95, .02, .1, doorM)
    SF.frame(3.2, 0, .96, 2.03, .08, .02, .14, frmM)
    win(SB, 2.2, 1.05, 1.1, .8, d=.06)
    # 晾衣架：右前方，两根立柱 + 两道横杆 + 几件衣服
    for xx in (rx0, rx1):
        rod((xx, ry, ZR), (xx, ry, ZR + 1.8), .07, cageM)
        rod((xx, ry - .5, ZR + 1.8), (xx, ry + .5, ZR + 1.8), .06, cageM)
    for yy in (ry - .45, ry + .45): rod((rx0, yy, ZR + 1.8), (rx1, yy, ZR + 1.8), .045, cageM)
    for k in range(4):
        cx = rx0 + .4 + k * .55
        box(cx, ry - .45, ZR + 1.05, .42, .04, .72, cloth[(k + seed) % 5])
        box(cx, ry - .45, ZR + 1.5, .56, .04, .25, cloth[(k + seed) % 5])
    for k in range(3):
        box(rx0 + .6 + k * .7, ry + .45, ZR + 1.3, .5, .04, .48, cloth[(k + seed + 2) % 5])
    # 楼梯间出屋面的检修口
    box(uc, yb - 1.6, ZR, 1.3, 1.3, .5, capBM)

    print(f'{key}: W={W:.1f} D={D:.1f} H={HR + 1.16:.1f} 层={NF}', flush=True)
    return lib.finish(key, bevel=.05)


only = [a.split('=', 1)[1] for a in lib.ARGS if a.startswith('only=')]
for k, v in VARIANTS:
    if only and k not in only: continue
    make(k, **{**DEF, **v})

# 外廊式宿舍楼（res_r02）：单位宿舍长条板楼，42×9 米（正面外廊 1.6 已含），5 层 · 3.0。
# 正面：每层一条通长开敞外走廊，白色水泥栏板（下槛 + 栏杆柱 + 扶手），栏板上方伸出晾衣竿挂彩色衣服、栏板上搭被子；
#   每户一扇木色门、一扇小窗，窗上挂空调外机；每两户一根落地方柱；一楼门窗直接对着走廊下的地坪，窗带铁栅。
# 两端：各一部开敞双跑楼梯（从侧面、正面都看得见斜梯段和栏板），楼梯后半截是一间小杂物间。
# 背面：每户两扇窗，隔两户一个小阳台（栏杆 + 空调），每层一道白色横线脚；一楼门和铁栅窗交替。
# 屋顶：女儿墙 + 压顶 + 一排小方墩，不锈钢圆水塔（钢架 + 水管），太阳能热水器。
# 依据：
#   1. 实景照片：无（类型楼）
#   2. 居民楼生图提示词.md R02 段（通长外廊、白色水泥栏板、晾衣竿和彩色衣服被子、木色门、小窗、浅黄涂料、白色层间线脚、
#      两端开敞楼梯、水箱和太阳能）
#   3. 生成参考图 参考图/生成参考_居民楼/R02_外廊宿舍_正面/背面.png；尺寸按 README_居民楼.md（42×9、5 层 · 3.0）
# 刻意不同：参考图两端的楼梯间是满进深的开敞梯；这里梯段只占前半截（双跑梯一跑 2.6 米就够），后半截做成小杂物间，
#   不然 9 米进深里的梯段会缓得像坡道；栏杆用稀一点的方柱代替密的宝瓶，控制面数。
# 跑法：blender -b -P tools/v2/bld/b_res_r02.py [-- norender] [only=res_r02_b]
import sys, os, math, random
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, prism, ring, offset, mat, glass, bm_of
from mathutils import Vector

# ================================================================ 可调参数（默认款）
DEF = dict(
    NU=10,      # 户数（开间数），中间房间段长 = NU×UW
    UW=3.6,     # 开间宽
    ST=3.0,     # 两端楼梯间宽
    D=9.0,      # 总进深（含外廊）
    CW=1.6,     # 外廊宽
    NF=5,       # 层数
    FH=3.0,     # 层高
    seed=2,     # 衣服、空调、阳台的随机分布
)
# 变体：_b 短一点、少一层；_c 更长、只有 4 层
VARIANTS = [('res_r02', {}), ('res_r02_b', dict(NU=6, NF=4, seed=5)), ('res_r02_c', dict(NU=12, NF=4, seed=7)),
            ('res_r02_d', dict(NU=5, NF=3, seed=9))]   # 城里接入加的矮款：3 层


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

    def frame(s, u, z, w, h, bw, d0, d1, m, inner=False, sides=True):
        """贴墙的方框（窗套 / 门套）：外框 w×h、框宽 bw，从 d0 凸到 d1；只做正面和外侧面（16 三角面），inner=True 再加内侧面"""
        bm = bm_of(m)
        O = [(-w / 2, 0), (w / 2, 0), (w / 2, h), (-w / 2, h)]
        I = [(-w / 2 + bw, bw), (w / 2 - bw, bw), (w / 2 - bw, h - bw), (-w / 2 + bw, h - bw)]
        Of = [bm.verts.new(s.P(u + a, d1, z + b)) for a, b in O]; If = [bm.verts.new(s.P(u + a, d1, z + b)) for a, b in I]
        Ob = [bm.verts.new(s.P(u + a, d0, z + b)) for a, b in O]; Ib = [bm.verts.new(s.P(u + a, d0, z + b)) for a, b in I]
        for i in range(4):
            j = (i + 1) % 4
            bm.faces.new((Of[i], Of[j], If[j], If[i]))
            if sides: bm.faces.new((Ob[i], Ob[j], Of[j], Of[i]))
            if inner: bm.faces.new((If[i], If[j], Ib[j], Ib[i]))


def steps(x0, x1, y0, y1, z0, z1, n, m):
    """一跑楼梯：x0..x1 宽，从 (y0, z0) 走到 (y1, z1)，n 级踏步（锯齿侧面挤出，底下一块斜板）"""
    bm = bm_of(m); sy = (y1 - y0) / n; sz = (z1 - z0) / n
    prof = [(y0, z0 - .18)]
    for k in range(n):
        prof += [(y0 + sy * k, z0 + sz * (k + 1)), (y0 + sy * (k + 1), z0 + sz * (k + 1))]
    prof += [(y1, z1 - .18 - sz)]
    A = [bm.verts.new((x0, y, z)) for y, z in prof]; Bv = [bm.verts.new((x1, y, z)) for y, z in prof]
    bm.faces.new(A); bm.faces.new(list(reversed(Bv)))
    N = len(prof)
    for i in range(N):
        j = (i + 1) % N; bm.faces.new((A[i], A[j], Bv[j], Bv[i]))


# ================================================================ 建一栋
def make(key, NU, UW, ST, D, CW, NF, FH, seed):
    lib.reset()
    rnd = random.Random(seed)
    LR = NU * UW; L = LR + 2 * ST; HX, HY = L / 2, D / 2
    HR = NF * FH                                         # 屋面
    YW = -HY + CW                                        # 房间正面墙的 y
    xr0, xr1 = -LR / 2, LR / 2                           # 房间段两端

    # ---- 材质
    wallM = mat('r02_wall', '#f3d991', .72)              # 浅黄涂料
    whiteM = bevel(mat('r02_white', '#f7f4ec', .6), 0)   # 白色楼板、栏板、线脚（数量多，不倒角）
    whBM = mat('r02_white_b', '#f7f4ec', .6)             # 同色大件：檐口、压顶（带倒角）
    pierM = mat('r02_pier', '#f0d184', .72)              # 外廊落地方柱：墙色深一点（带倒角）
    whM = bevel(mat('r02_white_s', '#f7f4ec', .6), 0)    # 同色细件（栏杆柱、扶手、窗套），不倒角
    baseM = mat('r02_base', '#a2a5a8', .9)               # 勒脚、地坪
    winM = glass('r02_glass', '#4f9a8f', rough=.12, metal=.2)
    doorM = bevel(mat('r02_door', '#a9562f', .65), 0)    # 木色门
    acM = bevel(mat('r02_ac', '#f2f2ee', .5), 0)
    acdM = bevel(mat('r02_ac_dark', '#737981', .6), 0)
    ironM = bevel(mat('r02_iron', '#8d9499', .4, .45), 0)  # 铁栅、晾衣竿
    roofM = mat('r02_roof', '#9fa4a8', .88)
    stepM = bevel(mat('r02_step', '#d9d4c8', .75), 0)
    steelM = mat('r02_steel', '#c8ced3', .25, .7)        # 不锈钢水塔
    steel2M = bevel(mat('r02_steel_d', '#9ea6ad', .3, .6), 0)
    pipeM = bevel(mat('r02_pipe', '#ece7dc', .5), 0)
    solM = bevel(mat('r02_solar', '#3b6db3', .25, .35), 0)
    sol2M = bevel(mat('r02_solar_tube', '#6f9bd6', .3, .3), 0)
    solTM = mat('r02_solar_tank', '#f2efe9', .4)
    redM = bevel(mat('r02_solar_cap', '#e0675a', .6), 0)
    cols = ('#f6a7b5', '#8ec8f0', '#f4d25e', '#a6d98f', '#c9a2e6', '#f7f7f3', '#f59a62', '#7fb0e8')
    cloth = [bevel(mat(f'r02_cloth{i}', c, .85), 0) for i, c in enumerate(cols)]

    full = [(-HX, -HY), (HX, -HY), (HX, HY), (-HX, HY)]
    F = Face((xr0, YW), (xr1, YW))                       # 房间正面墙（外廊里）
    B = Face((xr1, HY), (xr0, HY))                       # 背面
    ZF = [i * FH for i in range(NF)]

    # ---- 小构件
    def win(Fc, u, z, w, h, d=0.0, mull=True, sill=True, sides=True):
        Fc.quad(u, z, w, h, d + .03, winM)
        Fc.frame(u, z - .1, w + .2, h + .2, .11, d, d + .1, whM, sides=sides)
        if mull: Fc.rod(u, z, d + .06, u, z + h, d + .06, .06, whM)
        if sill: Fc.box(u, z - .17, w + .34, .07, d, d + .15, whM)

    def door(Fc, u, z, d=0.0):
        Fc.box(u, z, .9, 2.1, d, d + .06, doorM)
        Fc.frame(u, z, 1.12, 2.22, .11, d, d + .1, whM, sides=False)
        Fc.box(u - .3, z + 1.0, .08, .14, d + .06, d + .1, ironM)          # 门把手

    def grille(Fc, u, z, w, h, d=0.0, n=4):
        for k in range(n):
            uu = u - w / 2 + .1 + (w - .2) * k / (n - 1)
            Fc.rod(uu, z, d + .14, uu, z + h, d + .14, .045, ironM, 3)
        Fc.rod(u - w / 2, z + h / 2, d + .14, u + w / 2, z + h / 2, d + .14, .04, ironM, 3)

    def ac(Fc, u, z, d=0.0):
        Fc.box(u, z, .8, .52, d, d + .3, acM)
        Fc.box(u - .12, z + .08, .42, .37, d + .3, d + .32, acdM)

    # ================================================================ 楼身
    # 房间段：正面墙退在外廊后面
    prism([(xr0, YW), (xr1, YW), (xr1, HY), (xr0, HY)], 0, HR, wallM)
    box(0, (YW + HY) / 2, 0, LR + .12, HY - YW + .12, .45, baseM)                    # 勒脚
    box(0, -HY + CW / 2 - .05, 0, L + .2, CW + .3, .15, baseM)                       # 外廊下的地坪
    # 屋面板（盖住外廊和两端楼梯）+ 檐口 + 女儿墙 + 压顶 + 小方墩
    box(0, 0, HR - .3, L, D, .3, whiteM)
    ring(offset(full, .15), offset(full, -.05), HR - .35, HR + .05, whBM)
    prism(offset(full, -.2), HR, HR + .08, roofM)
    ring(offset(full, .02), offset(full, -.2), HR + .05, HR + .85, wallM)
    ring(offset(full, .12), offset(full, -.3), HR + .85, HR + 1.0, whBM)
    for p in lib.resample(full, 3.6):
        box(p[0].x, p[0].y, HR + 1.0, .42, .42, .28, whiteM)

    # ================================================================ 外廊（每层楼板 + 白栏板 + 方柱）
    for i in range(1, NF):
        z = ZF[i]
        box(0, -HY + CW / 2, z - .22, L, CW, .22, whiteM)                             # 楼板
        box(0, -HY + .03, z - .32, L + .06, .12, .42, whiteM)                         # 板边线脚
    for i in range(1, NF):                                                            # 栏板：下槛 + 柱 + 扶手
        z = ZF[i]; y = -HY + .1
        box(0, y, z, L - .1, .16, .28, whM)
        bar((-HX + .05, y, z + 1.0), (HX - .05, y, z + 1.0), .2, .12, whM)
        n = int(L / .7)
        for k in range(n + 1):
            x = -HX + .1 + (L - .2) * k / n
            rod((x, y, z + .28), (x, y, z + .94), .08, whM, 3)
    # 落地方柱：每两户一根（两端楼梯间外角也有），从地到女儿墙
    pxs = [xr0 + UW * 2 * k for k in range(NU // 2 + 1)] + [xr1, -HX + .22, HX - .22]
    for x in sorted(set(round(v, 3) for v in pxs)):
        box(x, -HY + .22, 0, .45, .45, HR, pierM)
    # 外廊天花和房间墙交界的白线 + 背面每层横线脚
    for i in range(1, NF):
        box(0, YW - .04, ZF[i] - .1, LR, .1, .2, whM)
        box(0, HY + .04, ZF[i] - .12, LR + .1, .1, .22, whM)

    # ================================================================ 正面：每户门 + 窗 + 空调；二层以上晾衣服
    for i in range(NF):
        zf = ZF[i]
        for k in range(NU):
            u = UW * (k + .5)
            door(F, u - .75, zf + .02 if i else .15)
            if i == 0:
                win(F, u + .78, 1.05, 1.15, 1.05, mull=False); grille(F, u + .78, 1.05, 1.15, 1.05)
            else:
                win(F, u + .78, zf + 1.0, 1.15, 1.1, sill=False, sides=False)
                if rnd.random() < .75: ac(F, u + .78, zf + 2.28)
    for i in range(1, NF):
        zf = ZF[i]
        for k in range(NU):
            r = rnd.random(); x0 = xr0 + UW * k
            if r < .45:                                                               # 晾衣竿 + 2～3 件衣服
                y = -HY - .5; z = zf + 1.78
                for dx in (.35, UW - .35):
                    rod((x0 + dx, -HY + .1, zf + 1.05), (x0 + dx, y, z), .05, ironM, 3)
                rod((x0 + .2, y, z), (x0 + UW - .2, y, z), .045, ironM, 3)
                for j in range(rnd.choice((2, 3))):
                    cx = x0 + .75 + j * 1.0 + rnd.uniform(-.1, .1); cm = cloth[rnd.randrange(len(cloth))]
                    if rnd.random() < .7:                                             # T 恤
                        box(cx, y, z - .62, .4, .04, .58, cm); box(cx, y, z - .26, .62, .04, .2, cm)
                    else:                                                             # 裤子
                        box(cx - .1, y, z - .85, .16, .04, .8, cm); box(cx + .1, y, z - .85, .16, .04, .8, cm)
                        box(cx, y, z - .2, .38, .04, .16, cm)
            elif r < .68:                                                             # 被子搭在栏板上
                cm = cloth[rnd.randrange(len(cloth))]; cx = x0 + UW * rnd.uniform(.35, .65)
                box(cx, -HY - .05, zf + .35, 1.15, .05, .78, cm)
                box(cx, -HY + .1, zf + 1.06, 1.15, .34, .06, cm)
                box(cx, -HY + .26, zf + .7, 1.15, .05, .4, cm)
                for j in range(3):                                                    # 格子纹：两道浅色横条
                    box(cx, -HY - .08, zf + .48 + j * .22, 1.16, .03, .06, cloth[5])

    # ================================================================ 背面：每户两扇窗，隔几户一个小阳台
    bal = set(k for k in range(NU) if k % 3 == 1)
    for i in range(NF):
        zf = ZF[i]
        for k in range(NU):
            u = UW * (k + .5)
            if i == 0:
                if k % 2 == 0: door(B, u - .6, .3)
                else:
                    win(B, u - .6, 1.0, 1.2, 1.1, mull=False); grille(B, u - .6, 1.0, 1.2, 1.1)
                win(B, u + .85, 1.0, 1.1, 1.1, mull=False); grille(B, u + .85, 1.0, 1.1, 1.1, n=4)
                continue
            if k in bal:
                B.box(u, zf, .9, 2.1, 0, .05, winM)                                   # 阳台门（玻璃）
                B.frame(u, zf, 1.1, 2.2, .1, 0, .1, whM)
                B.box(u, zf - .15, 2.3, .15, 0, .95, whiteM)                          # 挑板
                B.box(u, zf, 2.3, .25, .82, .95, whM)                                 # 下槛
                B.rod(u - 1.15, zf + .98, .88, u + 1.15, zf + .98, .88, .12, whM)    # 扶手
                for sx in (-1, 1):
                    B.rod(u + sx * 1.1, zf + .98, 0, u + sx * 1.1, zf + .98, .88, .1, whM)
                    B.box(u + sx * 1.1, zf, .12, .98, 0, .95, whM)
                for j in range(7):
                    uu = u - .95 + 1.9 * j / 6
                    B.rod(uu, zf + .25, .88, uu, zf + .98, .88, .07, whM, 3)
                ac(B, u, zf + 2.25)
            else:
                for du in (-.85, .85): win(B, u + du, zf + .95, 1.1, 1.2, mull=False, sill=False, sides=False)

    # ================================================================ 两端开敞楼梯（双跑：外侧一跑往后上到休息平台，内侧一跑折回前面上到上一层外廊）
    RUN = 2.6; LD = 1.3                                   # 一跑水平长度、休息平台深
    ym = -HY + CW + RUN                                   # 休息平台前沿
    yr = ym + LD                                          # 杂物间前墙
    for sg in (-1, 1):
        xo = sg * HX; xi = sg * (HX - ST)                 # 外侧、内侧
        xa, xb = min(xo, xi), max(xo, xi)
        xm = (xo + xi) / 2
        # 后半截杂物间（到屋面）：外墙开小窗
        prism([(xa, yr), (xb, yr), (xb, HY), (xa, HY)], 0, HR, wallM)
        box((xa + xb) / 2, (yr + HY) / 2, 0, ST + .12, HY - yr + .12, .45, baseM)
        SE = Face((xo, HY), (xo, yr)) if sg < 0 else Face((xo, yr), (xo, HY))
        SBk = Face((xb, HY), (xa, HY))
        for i in range(NF):
            win(SE, SE.L / 2, ZF[i] + 1.1, .8, .9, mull=False, sill=False)
            win(SBk, ST / 2, ZF[i] + 1.1, .8, .9, mull=False, sill=False)
            box((xa + xb) / 2, HY + .04, ZF[i] - .12, ST + .1, .1, .22, whM) if i else None
            box(xo + sg * .04, (yr + HY) / 2, ZF[i] - .12, .1, HY - yr + .1, .22, whM) if i else None
        # 角柱（外侧前角已有；补外侧中间柱、杂物间前角）
        box(xo - sg * .22, yr - .2, 0, .45, .45, HR, whiteM)
        for i in range(NF - 1):
            z0 = ZF[i]; zm = z0 + FH / 2; z1 = z0 + FH
            xo_in = xo - sg * .25; xmid = xm
            # 外侧一跑：外廊 → 休息平台
            steps(min(xo_in, xmid), max(xo_in, xmid), -HY + CW, ym, z0, zm, 9, stepM)
            # 内侧一跑：休息平台 → 上一层外廊
            steps(min(xmid, xi), max(xmid, xi), ym, -HY + CW, zm, z1, 9, stepM)
            box(xm, ym + LD / 2, zm - .2, ST, LD, .2, whiteM)                         # 休息平台
            box(xm, ym + LD / 2, zm - .3, ST + .04, LD + .04, .1, whM)
            # 外侧斜栏板 + 休息平台外沿栏板 + 两跑之间的斜栏板
            xr_ = xo - sg * .3
            bar((xr_, -HY + CW, z0 + .55), (xr_, ym, zm + .55), .1, .95 * .86, whiteM)
            bar((xr_, -HY + CW, z0 + 1.05), (xr_, ym, zm + 1.05), .16, .12, whM)
            box(xr_, ym + LD / 2, zm, .1, LD, 1.0, whiteM)
            bar((xmid, ym, zm + .55), (xmid, -HY + CW, z1 + .55), .1, .95 * .86, whiteM)
            bar((xmid, ym, zm + 1.05), (xmid, -HY + CW, z1 + 1.05), .16, .12, whM)
            # 楼梯间外侧，外廊楼板下方的小栏板（挡住楼板端头）
            box(xo - sg * .05, -HY + CW / 2, z1 - .32, .1, CW, .42, whiteM)
    # 两端外廊口的栏板（楼梯间外侧，接着正面栏板）
    for sg in (-1, 1):
        for i in range(1, NF):
            z = ZF[i]; x = sg * (HX - .1)
            box(x, -HY + CW / 2, z, .16, CW - .1, .28, whM)
            bar((x, -HY + .1, z + 1.0), (x, -HY + CW, z + 1.0), .2, .12, whM)

    # ================================================================ 屋顶：不锈钢圆水塔 + 太阳能
    ZR = HR + .08
    tx, ty = -HX + L * .24, HY - 2.3
    for sx in (-1, 1):
        for sy in (-1, 1):
            rod((tx + sx * .9, ty + sy * .9, ZR), (tx + sx * .9, ty + sy * .9, ZR + .9), .12, steel2M)
    box(tx, ty, ZR + .9, 2.1, 2.1, .12, steel2M)
    for sx in (-1, 1):
        rod((tx + sx * .9, ty - .9, ZR + .2), (tx + sx * .9, ty + .9, ZR + .2), .08, steel2M)
        rod((tx - .9, ty + sx * .9, ZR + .2), (tx + .9, ty + sx * .9, ZR + .2), .08, steel2M)
    cyl(tx, ty, ZR + 1.02, 1.0, 1.9, steelM, seg=20)
    for k in range(4): cyl(tx, ty, ZR + 1.2 + k * .44, 1.03, .07, steel2M, seg=20)
    sph(tx, ty, ZR + 2.92, 1.0, steelM, seg=20, sz=.28, half=True)
    cyl(tx, ty, ZR + 3.18, .18, .15, steel2M, seg=10)
    px = tx + 1.15
    rod((tx + .7, ty - .7, ZR + 1.3), (px, ty - .9, ZR + 1.3), .14, pipeM)
    rod((px, ty - .9, ZR + 1.3), (px, ty - .9, ZR), .14, pipeM)
    rod((tx - .95, ty, ZR + 1.5), (tx - 1.6, ty, ZR + 1.5), .14, pipeM)
    rod((tx - 1.6, ty, ZR + 1.5), (tx - 1.6, ty, ZR), .14, pipeM)
    nsol = 2 if L >= 38 else 1
    for k in range(nsol):
        sx_ = L * .12 + k * 2.2; sy_ = .3
        p = Vector((sx_, sy_ - .8, ZR + .25)); q = Vector((sx_, sy_ + .5, ZR + 1.3))
        bar(p, q, 1.7, .06, solM)
        dv = (q - p).normalized(); nv = Vector((0, -dv.z, dv.y))
        for j in range(8):
            o = Vector((-.72 + j * .206, 0, 0)) + nv * .05
            rod(p + o + dv * .05, q + o - dv * .05, .08, sol2M)
        cyl(sx_ - .95, sy_ + .8, ZR + 1.48, .32, 1.9, solTM, seg=14, axis='X')
        for ex in (-1.03, .95): cyl(sx_ + ex, sy_ + .8, ZR + 1.48, .34, .08, redM, seg=14, axis='X')
        for ex in (-.8, .8):
            rod((sx_ + ex, p.y, ZR), (sx_ + ex, p.y, p.z), .07, steel2M)
            rod((sx_ + ex, sy_ + .8, ZR), (sx_ + ex, sy_ + .8, ZR + 1.2), .07, steel2M)
            rod((sx_ + ex, p.y, ZR + .1), (sx_ + ex, sy_ + .8, ZR + .1), .07, steel2M)
    # 楼梯通屋面的检修口
    box(HX - ST / 2, HY - 1.6, ZR, 1.2, 1.2, .45, whiteM)

    print(f'{key}: L={L:.1f} D={D:.1f} H={HR + 1.0:.1f} 层={NF} 户/层={NU}', flush=True)
    return lib.finish(key, bevel=.05, res=(1500, 900))


only = [a.split('=', 1)[1] for a in lib.ARGS if a.startswith('only=')]
for k, v in VARIANTS:
    if only and k not in only: continue
    make(k, **{**DEF, **v})

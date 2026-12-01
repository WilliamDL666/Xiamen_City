# 居民楼 R07 · 闽南红砖古厝（三合院，一层带一座两层角楼）：曾厝垵、海沧、同安老村子里的那种
# 依据：
#   1. 没有实景照片入库；尺寸按 README_居民楼.md：占地 22 × 20，一层，檐口约 4，屋脊约 6.5，角楼两层
#   2. 提示词（居民楼生图提示词.md R07）：红砖墙、白花岗岩墙基、正面门廊两根白石柱、红瓦坡屋面、燕尾脊、彩色剪瓷、深红木门、石框窗、红砖白石围墙
#   3. 生成参考图 R07 正面 / 背面：后面一座正厅（正中门廊）+ 左右两条护厝（山墙朝前）+ 右后角一座两层角楼 + 前面一道围墙带门楼，院子铺石
# 平面（Blender，正面朝 -Y）：X ∈ [-11, 11]，Y ∈ [-10, 10]
#   正厅 X ∈ [-11, 6.5] × Y ∈ [3, 10]（前墙退到 4.2，留出门廊）；角楼 X ∈ [6.5, 11] × Y ∈ [4, 10]
#   左右护厝 X ∈ ±[6.5, 11] × Y ∈ [-10, 4.2]；围墙在 Y = -10，正中门楼
# 刻意不同：
#   · 背面参考图里角楼跑到了左后角（AI 图左右镜像了），按正面图统一放右后角
#   · 剪瓷简化：正脊中段一对彩凤（方块 + 球拼的身、翅、尾）护着红黄花球，两边一串蓝绿黄卷草块；燕尾翘尖下蓝白相间；
#     山墙规带 = 白宽带嵌蓝底黄边卷云块 + 山尖下圆花饰（蓝底红花）；门楼门楣、正厅额枋雀替彩绘（蓝 / 绿 / 金）
#   · 瓦面做成一条条起伏的瓦垄（真几何，间距 1 米），不逐片做瓦
#   · 角楼参考图是两重檐，简化成一重硬山顶 + 层间白石腰线
import sys, os, math
sys.path.insert(0, os.path.dirname(__file__))
import lib
from lib import bevel, box, bar, cyl, sph, mat, P
from mathutils import Vector

lib.reset()

# ---------------------------------------------------------------- 参数（米）
W, D = 22.0, 20.0                 # 占地宽 × 深
HX, HY = W / 2, D / 2
WING = 4.5                        # 护厝进深（X 方向）
HALL_Y0, HALL_Y1 = 3.0, HY        # 正厅屋面前后（含门廊）
HALL_WALL = 4.1                   # 正厅前墙（门廊后墙）
TOWER_Y0 = 4.0                    # 角楼前墙
EAVE, RIDGE = 4.0, 6.5            # 正厅檐口外沿、屋脊
WEAVE, WRIDGE = 3.5, 5.0          # 护厝
TEAVE, TRIDGE = 7.2, 9.2          # 角楼
FENCE_H = 2.7                     # 围墙高
BASE = .9                         # 白石墙基高

brick = mat('brick_r07', '#d24c36', .85)
granite = mat('granite_r07', '#ece3d1', .75)                       # 白花岗岩：墙基、隅石、围墙（大件，倒角）
granite0 = bevel(mat('granite0_r07', '#ece3d1', .75), 0)          # 同色不倒角：窗框、门框、石柱、台阶这些多的小件
pave = mat('pave_r07', '#ddd3bf', .85)                             # 院子铺石
tile = bevel(mat('tile_r07', '#ec5530', .7), 0)                    # 红瓦（比砖墙亮、偏橙）
tile_dk = bevel(mat('tiledk_r07', '#bb3d2a', .7), 0)               # 脊身、檐口瓦头
cream = bevel(mat('cream_r07', '#f4e5c4', .6), 0)                  # 脊顶、垂脊、窗框、线脚（多，不倒角）
door = mat('door_r07', '#962a28', .6)                              # 深红木门
dkwin = bevel(mat('dkwin_r07', '#4c2b25', .7), 0)                  # 石窗里面的暗色
j_blue = bevel(mat('jblue_r07', '#3f7fc4', .5), 0)                 # 剪瓷：蓝
j_green = bevel(mat('jgreen_r07', '#4fa868', .5), 0)               #       绿
j_yel = bevel(mat('jyel_r07', '#f0c23e', .5), 0)                   #       黄
j_pink = bevel(mat('jpink_r07', '#ec6f8f', .5), 0)                 #       粉
j_red = bevel(mat('jred_r07', '#e2343a', .5), 0)                   #       红（花球、凤头、山花）
gold = bevel(mat('gold_r07', P['gold'], .4, .4), 0)
JC = (j_blue, j_green, j_yel, j_blue, j_pink, j_green)


# ---------------------------------------------------------------- 工具：一面墙的局部坐标（s 沿墙、out 往外、z 向上）
class Face:
    def __init__(s, p0, p1):
        s.p0 = Vector(p0); p1 = Vector(p1); s.L = (p1 - s.p0).length; s.t = (p1 - s.p0) / s.L
        s.n = Vector((s.t.y, -s.t.x)); s.rz = math.atan2(s.t.y, s.t.x)
    def at(s, u, out=0.0): return s.p0 + s.t * u + s.n * out
    def box(s, u, z, w, d, h, m, out=0.0):
        c = s.at(u, out + d / 2); box(c.x, c.y, z, w, d, h, m, s.rz)

def window(F, u, z, w=1.0, h=1.15, bars=3):
    """石框窗：四边白石框 + 里面暗色 + 几根白石直棂"""
    F.box(u, z, w, .06, h, dkwin, out=0)
    F.box(u, z - .18, w + .5, .16, .18, granite0)                   # 窗台
    F.box(u, z + h, w + .5, .16, .2, granite0)                      # 窗楣
    for s_ in (-1, 1): F.box(u + s_ * (w / 2 + .1), z, .2, .14, h, granite0)
    for k in range(bars):
        F.box(u - w / 2 + w * (k + .5) / bars, z, .09, .1, h, cream)

def doorway(F, u, w=1.5, h=2.4, z=0.0, knock=True):
    """深红双扇木门 + 白石门框"""
    F.box(u, z, w, .08, h, door, out=0)
    F.box(u, z, .05, .1, h, dkwin)                                  # 两扇门的中缝
    F.box(u, z + h, w + .7, .2, .35, granite0)                      # 门楣石
    for s_ in (-1, 1): F.box(u + s_ * (w / 2 + .18), z, .36, .18, h, granite0)
    if knock:
        for s_ in (-1, 1):
            c = F.at(u + s_ * .2, .1); cyl(c.x, c.y, z + h * .5, .07, .05, gold, seg=8, axis='Y', rot=F.rz)


# ---------------------------------------------------------------- 工具：红瓦硬山屋面（u 沿屋脊、v 横过屋脊）
class Roof:
    """硬山两坡屋面：断面下凹（檐口平、近脊陡），屋脊和檐角往两头翘（flare）。
    cx, cy 屋面中心；rz=0 屋脊沿 X，rz=π/2 屋脊沿 Y；hl / hw 半长 / 半宽（含出檐）"""
    def __init__(s, cx, cy, rz, hl, hw, z0, z1, flare=.55):
        s.c = Vector((cx, cy)); s.rz = rz; s.hl, s.hw, s.z0, s.z1, s.fl = hl, hw, z0, z1, flare
        s.U = Vector((math.cos(rz), math.sin(rz))); s.V = Vector((-math.sin(rz), math.cos(rz)))
    def p(s, u, v): return s.c + s.U * u + s.V * v
    def z(s, u, v):
        t = max(0.0, 1 - abs(v) / s.hw)
        return s.z0 + (s.z1 - s.z0) * t ** 1.6 + s.fl * (min(1, abs(u) / s.hl)) ** 2.6 * (.4 + .6 * t)

    def build(s, tails=(True, True), ridge=True, period=1.0, amp=.17, nv=4, ornament=False, barge=(True, True)):
        bm = lib.bm_of(tile)
        nper = max(2, round(2 * s.hl / period)); nu = nper * 4
        for sg in (-1, 1):
            rows = []
            for i in range(nv + 1):
                tt = i / nv; v = sg * s.hw * (1 - tt); row = []
                for j in range(nu + 1):
                    u = -s.hl + 2 * s.hl * j / nu
                    cor = amp * (.5 - .5 * math.cos(math.tau * j / 4)) * (1 - .6 * tt)     # 瓦垄：越近屋脊越平
                    q = s.p(u, v); row.append(bm.verts.new((q.x, q.y, s.z(u, v) + cor)))
                rows.append(row)
            for i in range(nv):
                for j in range(nu):
                    f = (rows[i][j], rows[i][j + 1], rows[i + 1][j + 1], rows[i + 1][j])
                    bm.faces.new(f if sg < 0 else f[::-1])
            # 檐口一排瓦头（暗红）
            NE = 8
            pts = [s.p(-s.hl + 2 * s.hl * j / NE, sg * (s.hw + .02)) for j in range(NE + 1)]
            for j in range(NE):
                u0, u1 = -s.hl + 2 * s.hl * j / NE, -s.hl + 2 * s.hl * (j + 1) / NE
                bar((pts[j].x, pts[j].y, s.z(u0, s.hw) - .02), (pts[j + 1].x, pts[j + 1].y, s.z(u1, s.hw) - .02), .2, .22, tile_dk)
            # 两头的垂脊（白）+ 下面一道蓝色剪瓷带
            for k, su in enumerate((-1, 1)):
                if not barge[k]: continue
                prv = None
                for i in range(nv + 1):
                    tt = i / nv; v = sg * s.hw * (1 - tt); u = su * (s.hl + .05)
                    q = s.p(u, v); cur = (q.x, q.y, s.z(u, v) + .2)
                    if prv: bar(prv, cur, .32, .26, cream)
                    prv = cur
        if ridge: s.ridge(tails, ornament)

    def rz_(s, u): return s.z(u, 0) + .12
    def ridge(s, tails, ornament):
        n = 10; pts = []
        for j in range(n + 1):
            u = -s.hl + 2 * s.hl * j / n; q = s.p(u, 0); pts.append((q, s.rz_(u)))
        for j in range(n):
            (a, za), (b, zb) = pts[j], pts[j + 1]
            bar((a.x, a.y, za + .25), (b.x, b.y, zb + .25), .42, .55, tile_dk)          # 脊身
            bar((a.x, a.y, za + .3), (b.x, b.y, zb + .3), .48, .22, j_blue)             # 脊身两侧一道蓝剪瓷带
            bar((a.x, a.y, za + .58), (b.x, b.y, zb + .58), .52, .12, cream)            # 脊顶白线
        # 屋脊两边一串卷草（蓝 / 绿 / 黄小块，隔一个顶一个圆卷），中段留给凤凰花球
        u_in = 2.75 if ornament else .4
        for su in (-1, 1):
            u = u_in; k = 0
            while u < s.hl - 1.25:
                q = s.p(su * u, 0); z = s.rz_(su * u) + .64; m = (j_blue, j_green, j_yel)[k % 3]
                box(q.x, q.y, z, .36, .3, .2, m, s.rz)
                if k % 2 == 0:
                    c = s.p(su * u, -.17); cyl(c.x, c.y, z + .3, .13, .34, m, seg=6, axis='Y', rot=s.rz)   # 圆卷（轴横过屋脊）
                u += .55; k += 1
        # 燕尾：屋脊两头顺势往外、往上翘，末端分成两叉；翘起来之前一段蓝白相间的脊身
        for k, su in enumerate((-1, 1)):
            if not tails[k]: continue
            u0 = su * s.hl; z0 = s.rz_(u0) + .3
            for j in range(4):                                                          # 蓝白相间（压在脊身外面）
                ua = su * (s.hl - 1.2 + j * .3); ub = su * (s.hl - .9 + j * .3)
                pa, pb = s.p(ua, 0), s.p(ub, 0)
                bar((pa.x, pa.y, s.rz_(ua) + .35), (pb.x, pb.y, s.rz_(ub) + .35), .5, .3, (j_blue, cream)[j % 2])
            c0 = s.p(u0 + su * .4, 0)
            bar((s.p(u0, 0).x, s.p(u0, 0).y, z0), (c0.x, c0.y, z0 + .28), .42, .55, tile_dk)
            bar((s.p(u0, 0).x, s.p(u0, 0).y, z0 + .05), (c0.x, c0.y, z0 + .33), .5, .26, j_blue)
            bar((s.p(u0, 0).x, s.p(u0, 0).y, z0 + .33), (c0.x, c0.y, z0 + .61), .52, .12, cream)
            for sv in (-1, 1):
                p1 = s.p(u0 + su * .85, sv * .2); p2 = s.p(u0 + su * 1.15, sv * .36)
                bar((c0.x, c0.y, z0 + .28), (p1.x, p1.y, z0 + .8), .3, .4, tile_dk)
                bar((p1.x, p1.y, z0 + .8), (p2.x, p2.y, z0 + 1.45), .2, .3, tile_dk)
                bar((c0.x, c0.y, z0 + .55), (p1.x, p1.y, z0 + 1.05), .3, .1, cream)
                for j in range(3):                                                      # 翘尖下面一段蓝白箍
                    f0, f1 = j / 3, (j + .8) / 3
                    qa = c0.lerp(p1, f0); qb = c0.lerp(p1, f1)
                    bar((qa.x, qa.y, z0 + .28 + .52 * f0), (qb.x, qb.y, z0 + .28 + .52 * f1), .36, .46, (j_blue, cream, j_blue)[j])
                box(p2.x, p2.y, z0 + 1.38, .22, .22, .24, j_blue, s.rz)                 # 尾尖一点蓝
                box(p2.x, p2.y, z0 + 1.6, .16, .16, .12, j_yel, s.rz)
        if ornament: s.ornament()

    def ornament(s):
        """正脊正中：一对彩凤（身、胸、颈、头、喙、冠、双翅、三根长尾）护着一朵大花球（红球 + 一圈黄花瓣）"""
        z = s.rz_(0) + .64; q = s.p(0, 0)
        box(q.x, q.y, z, 1.0, .42, .14, j_green, s.rz)                                  # 花座
        sph(q.x, q.y, z + .62, .46, j_red, seg=12)
        for k in range(8):                                                              # 黄花瓣：竖在屋脊方向的一圈
            a = k / 8 * math.tau; c = s.p(math.cos(a) * .46, 0)
            sph(c.x, c.y, z + .62 + math.sin(a) * .46, .17, j_yel, seg=6)
        for sv in (-1, 1):                                                              # 正反两面的黄花心
            c = s.p(0, sv * .4); sph(c.x, c.y, z + .62, .17, j_yel, seg=8)
        for su in (-1, 1):
            def f(du, dv, dz):                                                          # du 往花球方向为正
                c = s.p(su * (1.55 - du), dv); return (c.x, c.y, z + dz)
            c = s.p(su * 1.55, 0); box(c.x, c.y, z, .5, .3, .1, j_blue, s.rz)           # 凤脚下的座
            bar(f(-.05, 0, .1), f(-.05, 0, .3), .07, .07, j_red)                         # 腿
            bar(f(-.4, 0, .3), f(.3, 0, .5), .34, .32, j_yel)                            # 凤身（前高后低）
            sph(*f(.32, 0, .52), .21, j_red, seg=8)                                     # 胸
            bar(f(.36, 0, .55), f(.46, 0, .82), .13, .13, j_green)                       # 颈
            sph(*f(.48, 0, .9), .14, j_red, seg=8)                                      # 头
            bar(f(.58, 0, .9), f(.72, 0, .86), .07, .07, j_yel)                          # 喙
            bar(f(.46, 0, 1.0), f(.36, 0, 1.12), .05, .1, j_blue)                        # 冠
            for sv in (-1, 1):                                                          # 双翅：绿、蓝两层往后上扬
                bar(f(.05, sv * .17, .5), f(-.3, sv * .32, .92), .32, .07, j_green, up=(0, 0, 1))
                bar(f(-.05, sv * .2, .48), f(-.4, sv * .36, .8), .26, .06, j_blue, up=(0, 0, 1))
            for dv, dz, m in ((0, .95, j_blue), (.13, .75, j_green), (-.13, .62, j_red)):   # 三根长尾往后翘
                bar(f(-.35, 0, .35), f(-1.05, dv, dz), .1, .13, m)

    def body(s, ua, ub, va, vb, m=None, under=.14):
        """屋面下的房身：断面 = 墙 + 贴着屋面底的山尖，沿 u 从 ua 挤到 ub（取屋面中段不翘的断面，两头另加山墙）"""
        m = m or brick
        def section(u):
            n = 10; top = []
            for k in range(n + 1):
                v = va + (vb - va) * k / n; top.append((v, s.z(u, v) - under))
            if va < 0 < vb: top.insert(next(i for i, (v, _) in enumerate(top) if v > 0), (0.0, s.z(u, 0) - under))
            return [(va, 0.0)] + top + [(vb, 0.0)]
        bm = lib.bm_of(m)
        def ext(sec, u0, u1):
            a = []; b = []
            for v, z in sec:
                q0 = s.p(u0, v); q1 = s.p(u1, v)
                a.append(bm.verts.new((q0.x, q0.y, z))); b.append(bm.verts.new((q1.x, q1.y, z)))
            n = len(sec)
            for i in range(n):
                j = (i + 1) % n; bm.faces.new((a[i], a[j], b[j], b[i]))
            bm.faces.new(a); bm.faces.new(b[::-1])
        ext(section(0), ua + .3, ub - .3)
        ext(section(ua), ua, ua + .3)                     # 两头山墙（跟着翘起来的屋面）
        ext(section(ub), ub - .3, ub)

    def gable_deco(s, su, big=True, va=None, vb=None):
        """山墙装饰：沿山墙斜边一条白色宽「规带」，里面嵌蓝底黄边的卷云块；山尖下面一个圆花饰（蓝底、红花、黄心）"""
        wu = su * (s.hl - .3); out = s.U * su; o3 = Vector((out.x, out.y, 0.0)); ax = 'X' if abs(s.U.x) > .5 else 'Y'
        ext = Vector((1, 0)) if ax == 'X' else Vector((0, -1))                 # lib.cyl 横放时往哪边长
        va = -s.hw + .45 if va is None else va; vb = s.hw - .45 if vb is None else vb
        bw = .6 if big else .46
        for ve in (va, vb):                                                    # 规带：每边 4 段
            N = 4; pts = []
            for k in range(N + 1):
                v = ve * (1 - k / N); c = s.p(wu, v)
                pts.append(Vector((c.x, c.y, s.z(wu, v) - .14 - bw / 2 - .02)))
            for k in range(N):
                a_, b_ = pts[k], pts[k + 1]
                bar(a_ + o3 * .04, b_ + o3 * .04, bw, .08, cream, up=tuple(o3))
                m_ = (a_ + b_) / 2; d = (b_ - a_).normalized()
                bar(m_ - d * .26 + o3 * .07, m_ + d * .26 + o3 * .07, bw - .16, .1, j_yel, up=tuple(o3))    # 黄边
                bar(m_ - d * .19 + o3 * .09, m_ + d * .19 + o3 * .09, bw - .28, .12, j_blue, up=tuple(o3))  # 蓝底卷云
        r = .5 if big else .36; zc = s.z(wu, 0) - (1.6 if big else 1.35)
        for rr, h, m in ((r + .2, .06, j_blue), (r, .11, j_red), (r * .4, .17, j_yel)):
            b = s.p(wu, 0) + (Vector((0, 0)) if ext.dot(out) > 0 else out * h)
            cyl(b.x, b.y, zc, rr, h, m, seg=14, axis=ax)
        for k in range(6 if big else 0):                                       # 一圈红花瓣（只做正厅大山墙）
            a_ = k / 6 * math.tau; c = s.p(wu, math.cos(a_) * r * .75) + out * .1
            sph(c.x, c.y, zc + math.sin(a_) * r * .75, r * .28, j_red, seg=6)
        thin = (.1, .3) if ax == 'X' else (.3, .1)
        for sv in (-1, 1):
            for k in range(2 if not big else 3):
                q = s.p(wu, sv * (r + .3 + k * .3)) + out * .05
                box(q.x, q.y, zc - .12 - k * .1, thin[0], thin[1], .24, (j_blue, j_green, j_yel)[k])


def quoin(x, y, z1):
    box(x, y, BASE, .5, .5, z1 - BASE, granite)


def corner_quoins(x0, y0, x1, y1, z1):
    """一个方块四角的白石竖条（隅石）"""
    for x, y in ((x0, y0), (x1, y0), (x0, y1), (x1, y1)):
        box(x, y, BASE, .5, .5, z1 - BASE, granite)


def base_course(x0, y0, x1, y1, h=BASE):
    box((x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0 + .14, y1 - y0 + .14, h, granite)
    box((x0 + x1) / 2, (y0 + y1) / 2, h, x1 - x0 + .18, y1 - y0 + .18, .1, granite)   # 墙基上沿压顶


# ---------------------------------------------------------------- 院子铺石 + 正厅台基
IX = HX - WING
box(0, (-HY + .4 + HALL_WALL) / 2, 0, 2 * IX, HALL_WALL + HY - .4, .12, pave)
box(0, (HALL_Y0 - .2 + HALL_WALL) / 2, 0, 2 * IX, HALL_WALL - HALL_Y0 + .2, .45, granite0)        # 门廊台基
for k in range(2):
    box(0, HALL_Y0 - .2 - .3 * (k + .5), 0, 3.6, .3, .45 - .15 * (k + 1), granite0)                    # 台阶
for k in range(1, 8):                                                                                 # 铺石分缝：浅一点的横线
    y = -HY + .4 + k * (HALL_Y0 - .2 + HY - .4) / 8
    box(0, y, .12, 2 * IX - .1, .05, .015, cream)

# ---------------------------------------------------------------- 正厅
hall = Roof((-HX + 6.5) / 2, (HALL_Y0 + HALL_Y1) / 2, 0, (6.5 + HX) / 2 + .3, (HALL_Y1 - HALL_Y0) / 2 + .5, EAVE, RIDGE, flare=.8)
hall.build(tails=(True, False), ornament=True, barge=(True, False))
hcy = hall.c.y
hall.body(-hall.hl + .3, hall.hl - .3, HALL_WALL - hcy, HALL_Y1 - hcy - .0)
base_course(-HX, HALL_WALL, 6.5, HALL_Y1)
quoin(-HX, HALL_Y1, EAVE - .1)
hall.gable_deco(-1, True, HALL_WALL - hcy, HALL_Y1 - hcy)
# 门廊：两根白石圆柱 + 柱础 + 额枋；后墙正中深红大门，两侧石窗
FH_ = Face((6.5, HALL_WALL), (-HX, HALL_WALL))                        # 正厅前墙（外法线朝 -Y）
fz = .45
for x in (-2.3, 2.3):
    box(x, HALL_Y0 + .55, fz, .7, .7, .35, granite0)
    cyl(x, HALL_Y0 + .55, fz + .35, .26, 3.35 - fz - .35, granite0, seg=12)
    box(x, HALL_Y0 + .55, 3.35, .62, .62, .15, gold)                                       # 柱头上的金斗
    for sv in (-1, 1):                                                                     # 彩绘木雀替：金 / 绿 / 蓝三层往外收短
        for L_, z_, m_ in ((1.0, 3.33, gold), (.72, 3.16, j_green), (.44, 2.99, j_blue)):
            box(x + sv * (L_ / 2 + .1), HALL_Y0 + .55, z_, L_, .24, .17, m_)
        cyl(x + sv * .86, HALL_Y0 + .41, 3.2, .1, .04, j_red, seg=8, axis='Y')            # 雀替头一点红卷
EB_Y = HALL_Y0 + .55
box(0, EB_Y, 3.5, 2 * IX - .6, .32, .55, j_blue)                                          # 彩绘额枋（蓝底）
for x_, w_, m_ in ((0, 1.5, gold), (-1.25, .9, j_green), (1.25, .9, j_green), (-2.3, .34, gold), (2.3, .34, gold),
                   (-3.55, 1.6, j_green), (3.55, 1.6, j_green), (-IX + .6, .3, gold), (IX - .6, .3, gold)):
    box(x_, EB_Y - .17, 3.58, w_, .04, .39, m_)                                            # 额枋正面：金 / 绿分段彩画
cyl(0, EB_Y - .19, 3.775, .16, .03, j_red, seg=10, axis='Y')                              # 正中一点红
box(0, EB_Y, 4.05, 2 * IX - .6, .36, .1, gold)                                            # 额枋上沿金线
bar((-IX + .3, EB_Y, EAVE + .2), (IX - .3, EB_Y, EAVE + .2), .3, .3, tile_dk)             # 檩
u0 = 6.5
doorway(FH_, u0 - 0, w=1.8, h=2.7, z=fz)
for x in (-3.9, 3.9):
    window(FH_, u0 - x, fz + 1.0, w=1.1, h=1.2)
for x in (-8.8,):
    window(FH_, u0 - x, fz + .9, w=1.0, h=1.1)
box(0, HALL_WALL + .05, fz, 2 * IX, .2, .55, granite0)                                     # 门廊后墙脚白石
# 正厅背面：三扇石窗
FB = Face((-HX, HALL_Y1), (6.5, HALL_Y1))
for x in (-8.5, -3.0, 2.5):
    window(FB, x + HX, 1.6, w=1.0, h=1.1)

# ---------------------------------------------------------------- 角楼（右后角，两层）
TX0, TX1 = 6.5, HX
tw = Roof((TX0 + TX1) / 2, (TOWER_Y0 + HALL_Y1) / 2, math.pi / 2, (HALL_Y1 - TOWER_Y0) / 2 + .3, (TX1 - TX0) / 2 + .45, TEAVE, TRIDGE, flare=.7)
tw.build(ornament=False)
tw.body(-tw.hl + .3, tw.hl - .3, -(TX1 - TX0) / 2, (TX1 - TX0) / 2)
tcx = tw.c.x
base_course(TX0, TOWER_Y0, TX1, HALL_Y1)
corner_quoins(TX0, TOWER_Y0, TX1, HALL_Y1, TEAVE + .1)
box(tcx, tw.c.y, 3.9, TX1 - TX0 + .2, HALL_Y1 - TOWER_Y0 + .2, .3, granite)             # 层间白石腰线
tw.gable_deco(-1, False, -(TX1 - TX0) / 2, (TX1 - TX0) / 2); tw.gable_deco(1, False, -(TX1 - TX0) / 2, (TX1 - TX0) / 2)
FT = Face((TX0, TOWER_Y0), (TX1, TOWER_Y0))                          # 角楼正面（朝 -Y）
window(FT, (TX1 - TX0) / 2, 4.9, w=1.1, h=1.25)
FTR = Face((TX1, TOWER_Y0), (TX1, HALL_Y1))                          # 角楼右侧（朝 +X）
for z in (1.6, 4.9):
    window(FTR, (HALL_Y1 - TOWER_Y0) / 2, z, w=1.1, h=1.2)
FTB = Face((TX1, HALL_Y1), (TX0, HALL_Y1))
for z in (1.6, 4.9):
    window(FTB, (TX1 - TX0) / 2, z, w=1.0, h=1.15)

# ---------------------------------------------------------------- 左右护厝（山墙朝前）
WY0, WY1 = -HY, HALL_WALL
for side in (-1, 1):
    x0, x1 = (-HX, -IX) if side < 0 else (IX, HX)
    yb = WY1 if side < 0 else TOWER_Y0
    cxw = (x0 + x1) / 2
    yend = yb + .5 if side < 0 else yb                       # 左护厝屋面伸进正厅屋面底下；右护厝顶到角楼墙为止
    wr = Roof(cxw, (WY0 - .3 + yend) / 2, math.pi / 2, (yend - WY0 + .3) / 2, WING / 2 + .45, WEAVE, WRIDGE, flare=.7)
    wr.build(tails=(True, False), barge=(True, False))
    wr.body(-wr.hl + .3, wr.hl - (yend - yb), -WING / 2, WING / 2)
    wr.gable_deco(-1, False, -WING / 2, WING / 2)
    base_course(x0, WY0, x1, yb)
    quoin(x0, WY0, WEAVE - .1); quoin(x1, WY0, WEAVE - .1)
    # 朝院子的墙：两扇石窗 + 一扇门
    xi = x1 if side < 0 else x0; xo = x0 if side < 0 else x1
    FI = Face((xi, WY0), (xi, yb)) if side < 0 else Face((xi, yb), (xi, WY0))
    L = yb - WY0
    for f, kind in ((.2, 'w'), (.45, 'd'), (.7, 'w'), (.9, 'w')):
        u = L * f if side < 0 else L * (1 - f)
        if kind == 'd': doorway(FI, u, w=1.2, h=2.2, z=.12, knock=False)
        else: window(FI, u, 1.25, w=.9, h=1.05)
    # 朝外的墙：三扇石窗
    FO = Face((xo, yb), (xo, WY0)) if side < 0 else Face((xo, WY0), (xo, yb))
    for f in (.2, .5, .8):
        window(FO, L * f, 1.4, w=.9, h=1.0)
    # 山墙正面：一道白石框的长方形线脚（照参考图）
    FF = Face((x0, WY0), (x1, WY0))
    FF.box(WING / 2, 1.5, WING - 1.4, .06, .12, cream)
    FF.box(WING / 2, 2.7, WING - 1.4, .06, .12, cream)
    for uu in (.7, WING - .7): FF.box(uu, 1.5, .12, .06, 1.32, cream)

# ---------------------------------------------------------------- 正面围墙 + 门楼
GW = 1.4                                                    # 门洞半宽
for sx in (-1, 1):
    xa, xb = sx * GW, sx * IX
    xm, ln = (xa + xb) / 2, abs(xb - xa)
    box(xm, -HY + .2, 0, ln, .4, BASE, granite)                                    # 白石墙基
    box(xm, -HY + .2, BASE, ln, .36, FENCE_H - BASE - .2, brick)                   # 红砖墙身
    box(xm, -HY + .2, FENCE_H - .2, ln + .1, .5, .22, granite)                     # 白石压顶
    box(xm, -HY + .2, FENCE_H, ln + .1, .3, .14, tile_dk)                          # 压顶上一道瓦
    F = Face((min(xa, xb), -HY), (max(xa, xb), -HY))
    pw = ln - 1.6
    for z, h in ((1.15, .08), (2.05, .08)):
        F.box(ln / 2, z, pw, .05, h, cream)
    for uu in (ln / 2 - pw / 2, ln / 2 + pw / 2):
        F.box(uu, 1.15, .08, .05, .98, cream)
    # 围墙里侧也压一道白
    Fi = Face((max(xa, xb), -HY + .4), (min(xa, xb), -HY + .4))
    Fi.box(ln / 2, 1.6, ln - .6, .04, .08, cream)
for sx in (-1, 1):                                                                 # 门楼两根白石门柱
    box(sx * (GW - .3), -HY + .2, 0, .6, .7, 3.0, granite0)
FG = Face((-GW + .6, -HY), (GW - .6, -HY))
FG.box(FG.L / 2, 0, FG.L, .2, 2.2, door, out=-.15)
FG.box(FG.L / 2, 0, .05, .1, 2.2, dkwin, out=0)
for s_ in (-1, 1):
    c = FG.at(FG.L / 2 + s_ * .2, .08); cyl(c.x, c.y, 1.15, .07, .05, gold, seg=8, axis='Y', rot=FG.rz)
box(0, -HY + .2, 2.2, 2 * GW, .7, .75, granite0)                                    # 门楣
FGi = Face((GW - .6, -HY + .4), (-GW + .6, -HY + .4))                              # 门楼里侧也是一樘红门
FGi.box(FGi.L / 2, 0, FGi.L, .1, 2.2, door, out=-.05)
box(0, -HY - .19, 2.22, 2 * GW - .2, .08, .36, cream)                               # 门楼门楣：白规带
for x_ in (-.75, .75):
    box(x_, -HY - .25, 2.27, .6, .06, .26, j_yel); box(x_, -HY - .29, 2.31, .46, .06, .18, j_blue)   # 蓝底黄边卷云
cyl(0, -HY - .19, 2.4, .3, .06, j_blue, seg=12, axis='Y')                         # 正中小圆花：蓝底红花黄心
cyl(0, -HY - .25, 2.4, .2, .06, j_red, seg=12, axis='Y')
cyl(0, -HY - .31, 2.4, .08, .06, j_yel, seg=8, axis='Y')
gr = Roof(0, -HY + .2, 0, GW + .1, .85, 3.0, 3.6, flare=.35)
gr.build(ridge=True, period=.5, nv=4)
gr.body(-GW + .2, GW - .2, -.05, .15, m=granite0, under=.08)               # 门洞里的门板墙（前后都比门扇退进去）
for k in range(3):                                                                 # 门前台阶
    box(0, -HY - .25 - .3 * k, 0, 2 * GW + .2 - .3 * k, .3, .15 * (3 - k), granite0)

lib.finish('res_r07', bevel=.05, res=(1500, 1050))

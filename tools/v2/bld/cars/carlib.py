# 汽车建模公共库（生图建模 2026-11-30）—— 玩具风：真实车型比例 + 哑光糖果色 + 小圆角
# 每款车一个脚本 tools/v2/bld/cars/c_<id>.py：填一份参数 spec，调 build_car(spec) → 导出 assets/cars/<id>.glb + 渲染对照图
# 坐标（和 12 栋地标同一套）：Blender 里车头朝 -Y（导出 glTF 后朝 +Z），原点 = 车底面中心（地面），Z 朝上，单位米；左舵：驾驶座在 +X 一侧
# glb 里的节点：
#   body            车身外壳（车身 / 车顶 / 立柱 / 玻璃 / 灯 / 小件，按材质分网格）
#   wheel-front-left / wheel-front-right / wheel-back-left / wheel-back-right   轮子（原点 = 轮心，绕本地 X 轴转；前轮再绕 Y 轴打方向）
#   interior        内饰组（只在车内视角显示）：仪表台、座椅、门板、顶棚、后视镜……
#   steer           方向盘（interior 的子节点；原点 = 方向盘中心，绕本地 Z 轴转 = 打方向）
#   eye             驾驶员眼睛位置（空物体，给第一人称镜头用）
# 材质：自定义属性 toy=1；玻璃 glass=1；夜里亮的灯 lit=1（车头灯 / 尾灯 / 仪表）
import bpy, bmesh, math, os, sys, random
from mathutils import Vector, Matrix
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.dirname(HERE))
import lib
from lib import mat, box, cyl, sph, bar

ROOT = lib.ROOT
OUT = os.path.join(ROOT, 'assets', 'cars')
IMG = os.path.join(ROOT, 'docs', 'img', 'cars')
TAU = math.tau

def sgn(v): return -1.0 if v < 0 else 1.0

def plin(pts, x):
    """分段线性插值 pts=[(x,z)...]（x 递增）"""
    if x <= pts[0][0]: return pts[0][1]
    for (x0, z0), (x1, z1) in zip(pts, pts[1:]):
        if x <= x1: t = (x - x0) / max(x1 - x0, 1e-9); return z0 + (z1 - z0) * t
    return pts[-1][1]

def psmooth(pts, x, r=.12):
    """分段线性再做一点平均，拐角变圆（r = 平均半宽）"""
    n = 7; return sum(plin(pts, x + r * (k / (n - 1) * 2 - 1)) for k in range(n)) / n


# ------------------------------------------------------------------ 网格：自己攒四边面，每个面按位置挑材质
class Grid:
    def __init__(self): self.bms = {}
    def bm(self, m):
        return lib.bm_of(m)
    def quad(self, m, a, b, c, d):
        bm = lib.bm_of(m); vs = [bm.verts.new(p) for p in (a, b, c, d)]
        try: bm.faces.new(vs)
        except ValueError: pass
    def tri(self, m, a, b, c):
        bm = lib.bm_of(m); vs = [bm.verts.new(p) for p in (a, b, c)]
        try: bm.faces.new(vs)
        except ValueError: pass

G = Grid()


# ------------------------------------------------------------------ 车身
class Car:
    def __init__(s, sp):
        s.sp = sp; s.L = sp['L']; s.W = sp['W']; s.H = sp['H']
        s.y0 = -s.L / 2                       # 车头（Blender -Y）
        s.wb = sp['wb']; s.wr = sp['wr']; s.ww = sp.get('ww', .2)
        s.ax_f = sp.get('ax_f', (s.L - s.wb) / 2)   # 前轴离车头多远
        s.ax_r = s.ax_f + s.wb
        s.track = sp.get('track', s.W - s.ww - .12)
        s.p_plan = sp.get('plan', 5.0)       # 俯视圆角：超椭圆指数，越大越方
        s.n_sec = sp.get('sec', 3.2)          # 截面圆角
        s.top = sp['top']; s.bot = sp['bot']  # 侧视轮廓：上沿（引擎盖 / 腰线 / 尾箱）、下沿
        s.cab = sp['cab']                     # 车舱：ws 前挡底、rf 车顶前、rr 车顶后、rw 后挡底、roof 车顶高、tumble 顶宽比
        s.ra = s.wr + sp.get('arch_gap', .045)
        s.e_top = sp.get('e_top', s.n_sec); s.zc_k = sp.get('zc_k', .5)   # 截面最宽处在下沿往上 zc_k 的位置
    def zcen(s, zt, zb): return zb + (zt - zb) * s.zc_k

    # 车身某一截（离车头 x 米）的上下沿、半宽
    def zt(s, x): return psmooth(s.top, x, s.sp.get('round_top', .1))
    def zb(s, x): return psmooth(s.bot, x, .1)
    def hw(s, x):
        u = abs((x - s.L / 2) / (s.L / 2)); u = min(u, 1.0)
        f = (1 - u ** s.p_plan) ** (1 / s.p_plan)
        w = s.W / 2 * f
        for (xa, xb, k) in s.sp.get('waist', []):   # 局部收窄 / 放宽（宽体轮拱）
            if xa <= x <= xb: w *= 1 + k * math.sin((x - xa) / (xb - xa) * math.pi)
        return w
    def Y(s, x): return s.y0 + x

    # 截面：从下中间开始逆时针一圈（只画半边再镜像），返回 [(y, z)]（这里 y 是横向 = Blender X）
    def section(s, x, n=28):
        zt, zb, w = s.zt(x), s.zb(x), s.hw(x)
        zc, hz = s.zcen(zt, zb), None
        pts = []
        for k in range(n + 1):
            a = -math.pi / 2 + math.pi * k / n           # 右半边：从底到顶（上半截用 e_top 更平，下半截 e 更圆）
            ca, sa = math.cos(a), math.sin(a); e = s.e_top if sa > 0 else s.n_sec; hz = (zt - zc) if sa > 0 else (zc - zb)
            px = w * sgn(ca) * abs(ca) ** (2 / e); pz = zc + max(hz, .001) * sgn(sa) * abs(sa) ** (2 / e)
            pts.append((px, pz))
        return pts   # 右半边（x≥0），左半边镜像

    def section_u(s, x, n=28):
        """同上，但按弧长均匀取点（侧面不会出现特别高的面片）；有两色分界的车把最近一个点吸到分界线上"""
        d = s.section(x, 160); acc = [0.0]
        for (a, b), (c_, e_) in zip(d, d[1:]): acc.append(acc[-1] + math.hypot(c_ - a, e_ - b))
        T = acc[-1]; out = []; j = 0
        for k in range(n + 1):
            t = T * k / n
            while j < len(acc) - 2 and acc[j + 1] < t: j += 1
            u = (t - acc[j]) / max(acc[j + 1] - acc[j], 1e-9); out.append((d[j][0] + (d[j + 1][0] - d[j][0]) * u, d[j][1] + (d[j + 1][1] - d[j][1]) * u))
        sz = s.split_at(x)
        if sz is not None and s.zb(x) + .05 < sz < s.zt(x) - .02:
            k = min(range(1, n), key=lambda i: abs(out[i][1] - sz) + (0 if out[i][0] > s.hw(x) * .5 else 9))
            out[k] = (s.surf_y(x, sz), sz)
        return out
    def split_at(s, x):
        f = s.sp.get('split')
        if f is None: return None
        return f(x) if callable(f) else f

    def surf_y(s, x, z):
        """车身外表面在 (x, z) 处的半宽（侧面贴小件用）"""
        zt, zb, w = s.zt(x), s.zb(x), s.hw(x); zc = s.zcen(zt, zb); up = z > zc; hz = max((zt - zc) if up else (zc - zb), .002); t = min(1, abs((z - zc) / hz)); e = s.e_top if up else s.n_sec
        return w * max(0, (1 - t ** e)) ** (1 / e)

    def in_arch(s, x, z, lat, w):
        for ax in (s.ax_f, s.ax_r):
            if (x - ax) ** 2 + (z - s.wr) ** 2 < s.ra ** 2 and lat > w - .42: return True
        return False

    def body(s, col_fn, step=.055, n=26):
        """下车身放样：col_fn(x, lat, z, nrm) → 材质（两色车身、底盘黑）"""
        xs = []; x = 0.0
        while x < s.L: xs.append(x); x += step
        xs.append(s.L)
        secs = [s.section_u(x, n) for x in xs]
        for i in range(len(xs) - 1):
            x0, x1 = xs[i], xs[i + 1]; A, B = secs[i], secs[i + 1]
            for j in range(len(A) - 1):
                for side in (1, -1):
                    p = [(side * A[j][0], s.Y(x0), A[j][1]), (side * B[j][0], s.Y(x1), B[j][1]), (side * B[j + 1][0], s.Y(x1), B[j + 1][1]), (side * A[j + 1][0], s.Y(x0), A[j + 1][1])]
                    cx = (x0 + x1) / 2; cz = (A[j][1] + A[j + 1][1] + B[j][1] + B[j + 1][1]) / 4; lat = abs(A[j][0] + B[j][0]) / 2
                    if s.in_arch(cx, cz, lat, s.hw(cx)): continue
                    m = col_fn(cx, lat, cz, j / (len(A) - 1))
                    if m is None: continue
                    if side < 0: p = p[::-1]
                    G.quad(m, *[Vector(q) for q in p])
        # 车头、车尾封口（截面很小，扇形补上）
        for x, sec, flip in ((xs[0], secs[0], True), (xs[-1], secs[-1], False)):
            c = Vector((0, s.Y(x), (s.zt(x) + s.zb(x)) / 2))
            for j in range(len(sec) - 1):
                for side in (1, -1):
                    a = Vector((side * sec[j][0], s.Y(x), sec[j][1])); b = Vector((side * sec[j + 1][0], s.Y(x), sec[j + 1][1]))
                    m = col_fn(x, abs(a.x), (a.z + b.z) / 2, j / (len(sec) - 1))
                    if m is None: continue
                    if (side > 0) == flip: G.tri(m, c, b, a)
                    else: G.tri(m, c, a, b)

    def arches(s, liner, lip=None, lip_w=.05):
        """轮拱：内衬（黑色半圆筒 + 内壁），可选外沿护板（SUV 黑塑料轮眉）"""
        for ax in (s.ax_f, s.ax_r):
            for side in (1, -1):
                w = s.hw(ax); yc = s.Y(ax); n = 20; inner = w - .42
                pts = []
                for k in range(n + 1):
                    a = math.pi * k / n; pts.append((math.cos(a) * s.ra, s.wr + math.sin(a) * s.ra))
                for k in range(n):
                    (u0, z0), (u1, z1) = pts[k], pts[k + 1]
                    if z0 < s.zb(ax) - .02 and z1 < s.zb(ax) - .02: continue
                    a = Vector((side * w, yc + u0, z0)); b = Vector((side * w, yc + u1, z1)); c_ = Vector((side * inner, yc + u1, z1)); d = Vector((side * inner, yc + u0, z0))
                    if side > 0: G.quad(liner, a, d, c_, b)
                    else: G.quad(liner, a, b, c_, d)
                    # 内壁（挡住看进车身）
                    ce = Vector((side * inner, yc, s.wr))
                    if side > 0: G.tri(liner, ce, c_, d)
                    else: G.tri(liner, ce, d, c_)
                if lip:
                    for k in range(n):
                        (u0, z0), (u1, z1) = pts[k], pts[k + 1]
                        if z1 < s.zb(ax) - .02: continue
                        r0 = s.ra - .035; r1 = s.ra + lip_w
                        for (ua, za, ub, zb) in ((u0, z0, u1, z1),):
                            ka = math.atan2(za - s.wr, ua); kb = math.atan2(zb - s.wr, ub)
                            wa = s.surf_y(ax + ua, za); wb = s.surf_y(ax + ub, zb)
                            P = [Vector((side * (wa + .012), yc + math.cos(ka) * r0, s.wr + math.sin(ka) * r0)), Vector((side * (wb + .012), yc + math.cos(kb) * r0, s.wr + math.sin(kb) * r0)),
                                 Vector((side * (wb + .03), yc + math.cos(kb) * r1, s.wr + math.sin(kb) * r1)), Vector((side * (wa + .03), yc + math.cos(ka) * r1, s.wr + math.sin(ka) * r1))]
                            if side < 0: P = P[::-1]
                            G.quad(lip, *P)

    def belt_z(s, x):
        """肩线高度：从车身上沿往下找，宽度到了半宽的 shoulder 倍（默认 0.9）就是车窗下沿"""
        k = s.cab.get('shoulder', .9); hw = s.hw(x); z = s.zt(x) - .005
        while z > s.zb(x) + .1 and s.surf_y(x, z) < hw * k: z -= .005
        return z
    # 车舱（玻璃罩）：前挡、侧窗、后挡用玻璃，立柱 / 窗框 / 车顶用各自材质
    def roof_z(s, x):
        c = s.cab
        return psmooth([(c['ws'], s.zt(c['ws'])), (c['rf'], c['roof']), (c['rr'], c['roof']), (c['rw'], s.zt(c['rw']))], x, c.get('rr_round', .1))
    def cabin(s, M_glass, M_frame, M_roof, step=.06, n=14, inner=None):
        c = s.cab; xs = []; x = c['ws'] + .005
        while x < c['rw'] - .005: xs.append(x); x += step
        xs.append(c['rw'] - .005)
        tb = c.get('tumble', .82)
        secs = []
        for x in xs:
            z0 = s.belt_z(x); z1 = max(s.roof_z(x), z0 + .004); w0 = s.surf_y(x, z0) - .012; w1 = w0 * tb
            pts = []; rc = min(c.get('rc', .12), (z1 - z0) * .45 + .001, w1 * .5)
            ns, nc = int(n * .5), int(n * .3); nt = n - ns - nc
            for k in range(ns):          # 侧窗：窗底 → 圆角起点
                u = k / ns; pts.append((w0 + (w1 - w0) * u, z0 + (z1 - rc - z0) * u, 'side', u))
            for k in range(nc):          # 车顶圆角
                a = k / nc * math.pi / 2; pts.append((w1 - rc + rc * math.cos(a), z1 - rc + rc * math.sin(a), 'corner', k / nc))
            for k in range(nt + 1):      # 车顶
                u = k / nt; pts.append(((w1 - rc) * (1 - u), z1, 'top', u))
            secs.append(pts)
        xb = c.get('b', None); xc = c.get('c', None); fr = c.get('frame', .055)
        def pick(i, j, x0, x1):
            a, b = secs[i][j], secs[i][j + 1]; kind = a[2]; xm = (x0 + x1) / 2
            if xm < c['rf']:                       # 前挡那段：顶面是挡风玻璃，圆角 / 侧面是 A 柱
                if kind == 'top': return M_frame if (xm > c['rf'] - fr or xm < c['ws'] + .03) else M_glass
                if kind == 'side' and .05 < a[3] and xm > c['ws'] + c.get('a_off', .1): return M_glass   # 前门窗一直伸到 A 柱下面
                if kind == 'corner' and a[3] < .5 and xm > c['ws'] + c.get('a_off', .1): return M_glass   # A 柱只留圆角上半那一条（约 6 厘米）
                return M_frame
            if xm > c['rr']:                       # 后挡那段：顶面是后挡玻璃，圆角 / 侧面是 C 柱
                if kind == 'top': return M_frame if (xm < c['rr'] + fr or xm > c['rw'] - .03) else M_glass
                if kind == 'side' and c.get('c') is None and .05 < a[3] and xm < c['rw'] - c.get('c_off', .12): return M_glass
                if kind == 'corner' and c.get('c') is None and a[3] < .5 and xm < c['rw'] - c.get('c_off', .12): return M_glass
                return M_frame
            if kind in ('top', 'corner'): return M_roof
            if a[3] < .05 or a[3] > .9: return M_frame
            if xb is not None and abs(xm - xb) < c.get('bw', .05): return M_frame
            if any(abs(xm - q) < c.get('bw', .05) for q in c.get('pillars', [])): return M_frame
            if xc is not None and xm > xc: return M_frame
            if xm < c['rf'] + fr or xm > c['rr'] - fr: return M_frame
            return M_glass
        for i in range(len(xs) - 1):
            x0, x1 = xs[i], xs[i + 1]
            for j in range(n):
                m = pick(i, j, x0, x1)
                for side in (1, -1):
                    A, B = secs[i], secs[i + 1]
                    p = [Vector((side * A[j][0], s.Y(x0), A[j][1])), Vector((side * B[j][0], s.Y(x1), B[j][1])), Vector((side * B[j + 1][0], s.Y(x1), B[j + 1][1])), Vector((side * A[j + 1][0], s.Y(x0), A[j + 1][1]))]
                    if side < 0: p = p[::-1]
                    G.quad(m, *p)
                    if inner is not None and m is not M_glass:      # 从里面看：立柱 / 顶棚的内表面（反向、往里收 1.5 厘米）
                        q = [v.copy() for v in p]
                        for v in q: v.x -= sgn(v.x) * .015 if abs(v.x) > .02 else 0; v.z -= .015
                        G.quad(inner, *q[::-1])
        s.cab_secs = (xs, secs)

    def roof_cap(s, M_roof, over=.028, skirt=.055, ext=.05):
        """奶油色车顶壳：比车舱顶面往外鼓一层、边上垂一圈裙边，看起来有厚度（双色车顶）"""
        c = s.cab; xs, secs = s.cab_secs
        idx = [i for i, x in enumerate(xs) if c['rf'] - ext <= x <= c['rr'] + ext]
        if len(idx) < 2: return
        def off(pts):
            o = []
            for (px, pz, kind, u) in pts:
                if kind == 'side': continue
                if kind == 'corner':
                    rc = c.get('rc', .12); a = u * math.pi / 2; o.append((px + over * math.cos(a), pz + over * math.sin(a)))
                else: o.append((px, pz + over))
            # 裙边：从第一个圆角点往下垂
            fx, fz = o[0]; o.insert(0, (fx, fz - skirt)); return o
        rows = [(xs[i], off(secs[i])) for i in idx]
        for (x0, A), (x1, B) in zip(rows, rows[1:]):
            for j in range(len(A) - 1):
                for side in (1, -1):
                    p = [Vector((side * A[j][0], s.Y(x0), A[j][1])), Vector((side * B[j][0], s.Y(x1), B[j][1])), Vector((side * B[j + 1][0], s.Y(x1), B[j + 1][1])), Vector((side * A[j + 1][0], s.Y(x0), A[j + 1][1]))]
                    if side < 0: p = p[::-1]
                    G.quad(M_roof, *p)
        for (x, A), flip in ((rows[0], True), (rows[-1], False)):     # 前后端封口（竖的一圈）
            for j in range(len(A) - 1):
                for side in (1, -1):
                    a, b = A[j], A[j + 1]; dy = -.0 if flip else 0
                    p = [Vector((side * a[0], s.Y(x), a[1])), Vector((side * b[0], s.Y(x), b[1])), Vector((side * b[0] * .97, s.Y(x), b[1] - over * 1.2)), Vector((side * a[0] * .97, s.Y(x), a[1] - over * 1.2))]
                    if (side < 0) != flip: p = p[::-1]
                    G.quad(M_roof, *p)

    # ---- 小件 ----
    def side_box(s, x, z, dx, dz, m, out=.01, th=.02):
        """贴在车身侧面的小方块（门把手、腰线、侧灯）：两边都贴"""
        for side in (1, -1):
            w = s.surf_y(x, z) + out
            box(side * (w + th / 2 - .004), s.Y(x), z - dz / 2, th, dx, dz, m)

    def side_band(s, x0, x1, z0, z1, m, step=.08, out=.006):
        """贴着侧面的一条色带（警车蓝腰线、出租车格子）：沿 x 一段段贴"""
        x = x0; Z0, Z1 = z0, z1
        while x < x1 - 1e-6:
            xe = min(x + step, x1); xm = (x + xe) / 2
            z0 = Z0(xm) if callable(Z0) else Z0; z1 = Z1(xm) if callable(Z1) else Z1
            if not any((xm - ax) ** 2 + (z0 - s.wr) ** 2 < (s.ra + .07) ** 2 for ax in (s.ax_f, s.ax_r)):
                for side in (1, -1):
                    for k in range(2):
                        za = z0 + (z1 - z0) * k / 2; zb_ = z0 + (z1 - z0) * (k + 1) / 2; w = s.surf_y(xm, (za + zb_) / 2)
                        box(side * (w + out), s.Y(xm), za, .01, xe - x + .002, zb_ - za + .002, m)
            x = xe

    def seam(s, x, z0, z1, m, n=8):
        """车门缝：沿侧面一根细黑线（两边）"""
        for side in (1, -1):
            for k in range(n):
                za = z0 + (z1 - z0) * k / n; zb_ = z0 + (z1 - z0) * (k + 1) / n; w = s.surf_y(x, (za + zb_) / 2)
                box(side * (w + .003), s.Y(x), za, .008, .012, zb_ - za + .002, m)

    def face_quad(s, x, m, lat0, lat1, z0, z1, front=True, out=.006):
        """贴在车头 / 车尾端面上的板（格栅、灯、车牌框）"""
        y = s.Y(x) + (-out if front else out)
        a = Vector((lat0, y, z0)); b = Vector((lat1, y, z0)); c = Vector((lat1, y, z1)); d = Vector((lat0, y, z1))
        if front: G.quad(m, a, b, c, d)
        else: G.quad(m, a, d, c, b)

    def end_box(s, lat, z, bw, bh, m, front=True, d=.07, out=.012):
        """贴在车头 / 车尾端面的方块（灯、格栅）：按外缘找最靠里的面，往外凸 out，往里埋进车身"""
        d = max(d, .16)
        for sd in ((1, -1) if lat > 0 else (1,)):
            xs_ = [s.end_x(z + dz, front, abs(lat)) for dz in (-bh / 2, 0, bh / 2)]   # 按灯中心那条竖线找面：外缘埋进车身（像嵌进去的灯）
            xo = min(xs_) if front else max(xs_)
            # 别伸出车身侧面：外缘收进该处车身半宽以内
            xi = xo + (.04 if front else -.04); wmax = min(s.surf_y(xi, z - bh / 2), s.surf_y(xi, z + bh / 2), s.surf_y(xi, z)) - .015
            lo_, hi_ = abs(lat) - bw / 2, min(abs(lat) + bw / 2, wmax)
            if lat == 0: lo_, hi_ = -min(bw / 2, wmax), min(bw / 2, wmax)
            if hi_ - lo_ < .02: continue
            yc = s.Y(xo) + ((-out + d / 2) if front else (out - d / 2))
            box(sd * (lo_ + hi_) / 2 if lat != 0 else 0, yc, z - bh / 2, hi_ - lo_, d, bh, m)

    def end_x(s, z, front=True, lat=0.0):
        """车头 / 车尾在高度 z、横向 lat 处的最前 / 最后 x"""
        rng = [i * .005 for i in range(0, int(s.L / .005))]
        if front:
            for x in rng:
                if s.zb(x) <= z <= s.zt(x) and s.surf_y(x, z) >= abs(lat): return x
        else:
            for x in reversed(rng):
                if s.zb(x) <= z <= s.zt(x) and s.surf_y(x, z) >= abs(lat): return x
        return 0 if front else s.L


# ------------------------------------------------------------------ 轮子（单独成物体：原点 = 轮心）
def wheel_geo(R, W, M_tire, M_rim, M_hub, spokes=5, style='spoke', seg=32, rim=.62, side=1):
    """side=+1 轮毂朝 +X（左轮），-1 朝 -X（右轮）：几何直接按朝向建，所有轮子本地 X 轴一致，转起来方向一样"""
    prof = [(R * rim, -W / 2), (R * .9, -W / 2 - .004), (R * .97, -W / 2 + .02), (R, -W / 2 + .05), (R, W / 2 - .05), (R * .97, W / 2 - .02), (R * .9, W / 2 + .004), (R * rim, W / 2)]
    bm = lib.bm_of(M_tire); rings = []
    for k in range(seg):
        a = TAU * k / seg; rings.append([bm.verts.new((ax, math.cos(a) * r, math.sin(a) * r)) for r, ax in prof])
    for k in range(seg):
        A, B = rings[k], rings[(k + 1) % seg]
        for j in range(len(prof) - 1): bm.faces.new((A[j], B[j], B[j + 1], A[j + 1]))
    S = side; xo = S * (W / 2 - .03)                       # 轮毂外表面附近
    def cx(x_out, h): return x_out - h if S > 0 else x_out   # cyl 沿 +X 长 h：外表面在 x_out
    cyl(cx(xo, .06) - S * 0, 0, 0, R * rim, .06, M_rim, seg, axis='X') if S > 0 else cyl(xo, 0, 0, R * rim, .06, M_rim, seg, axis='X')
    face = xo + S * .012
    if style == 'spoke':
        for k in range(spokes):
            a = TAU * k / spokes
            bar(Vector((face, 0, 0)), Vector((face, math.cos(a) * R * rim * .92, math.sin(a) * R * rim * .92)), R * .16, .03, M_hub, up=(1, 0, 0))
        cyl(cx(xo + S * .035, .045), 0, 0, R * .2, .045, M_hub, 16, axis='X')
    elif style == 'disc':
        cyl(cx(xo + S * .01, .02), 0, 0, R * rim * .85, .02, M_hub, seg, axis='X')
        for k in range(spokes):
            a = TAU * k / spokes + .3
            cyl(cx(xo + S * .02, .012), math.cos(a) * R * .34, math.sin(a) * R * .34, R * .085, .012, M_rim, 10, axis='X')
        cyl(cx(xo + S * .035, .03), 0, 0, R * .14, .03, M_rim, 14, axis='X')
    elif style == 'multi':
        for k in range(spokes):
            a = TAU * k / spokes
            for d in (-.06, .06):
                bar(Vector((face, 0, 0)), Vector((face, math.cos(a + d) * R * rim * .93, math.sin(a + d) * R * rim * .93)), R * .06, .028, M_hub, up=(1, 0, 0))
        cyl(cx(xo + S * .035, .045), 0, 0, R * .17, .045, M_hub, 16, axis='X')


# ------------------------------------------------------------------ 内饰（单独一组，车内视角才显示）
def interior(car, M, opt):
    """M：材质表（dash, seat, seat2, trim, floor, head, metal, screen, gauge, belt）；opt：seat_x（前排 H 点离车头）、hip（H 点高）、lhd 驾驶座 +X"""
    s = car; W = s.W; sx = opt['seat_x']; hip = opt['hip']; lat = opt.get('lat', W * .21)
    cz = s.cab; dash_x = opt.get('dash_x', cz['ws'] + .12); dash_z = opt.get('dash_z', s.zt(cz['ws']) + .02)
    inw = s.surf_y(sx, hip + .2) - .07
    # 地板
    box(0, s.Y((dash_x + opt.get('rear_end', cz['rw'])) / 2), opt.get('floor', .3), inw * 2, opt.get('rear_end', cz['rw']) - dash_x + .1, .04, M['floor'])
    # 仪表台：一整条横的圆角台 + 驾驶员面前的仪表罩
    dw = s.surf_y(dash_x + .15, dash_z - .1) * 2 - .1
    box(0, s.Y(dash_x + .17), dash_z - .32, dw, .34, .32, M['dash'])
    box(0, s.Y(dash_x + .05), dash_z - .02, dw - .06, .22, .06, M['dash'])
    box(0, s.Y(dash_x + .36), opt.get('floor', .3), .28, .5, dash_z - .55 - opt.get('floor', .3), M['dash'])       # 中央通道
    box(lat, s.Y(dash_x + .2), dash_z + .02, .36, .12, .1, M['dash'])                                              # 仪表罩
    box(lat, s.Y(dash_x + .26) + .001, dash_z - .02, .3, .01, .1, M['gauge'])                                      # 仪表（发光）
    box(0, s.Y(dash_x + .3), dash_z - .2, .26, .02, .17, M['screen'])                                              # 中控屏
    for sd in (-1, 1): box(sd * dw * .42, s.Y(dash_x + .32), dash_z - .1, .12, .02, .06, M['metal'])              # 出风口
    cyl(0, s.Y(dash_x + .55), opt.get('floor', .3) + .25, .025, .12, M['metal'], 10); sph(0, s.Y(dash_x + .55), opt.get('floor', .3) + .4, .035, M['metal'], 10)   # 档把
    # 前排两座 + 后排长座
    def seat(x, y, z, w, m, head=True):
        box(x, s.Y(y), z - .1, w, .5, .12, m)                       # 坐垫
        bm_ = lib.bm_of(m); back_h = .62
        box(x, s.Y(y + .27), z - .02, w, .12, back_h, m)           # 靠背（这里竖着放，再整体后仰一点不做了：玩具风）
        if head: box(x, s.Y(y + .29), z + back_h + .02, w * .55, .1, .18, M.get('head', m))
    def bucket(x, y, z, w, m):                                       # 包裹式跑车座椅（生图建模 12-13，opt bucket=True）：圆润坐垫、高靠背连头枕、两侧护翼
        import parts2 as P2_
        P2_.superellipsoid((x, s.Y(y), z - .08), (w * .46, .24, .07), .35, m, 14, 6)
        P2_.superellipsoid((x, s.Y(y + .27), z + .34), (w * .44, .07, .44), .35, m, 14, 8)
        for sd2 in (1, -1):
            P2_.superellipsoid((x + sd2 * w * .46, s.Y(y + .22), z + .2), (.06, .1, .3), .4, m, 10, 6)
            P2_.superellipsoid((x + sd2 * w * .44, s.Y(y), z - .02), (.06, .22, .055), .4, m, 10, 6)
    for sd in (1, -1): (bucket if opt.get('bucket') else seat)(sd * lat, sx, hip, .48, M['seat'])
    if opt.get('rear', True):
        rx = opt.get('rear_x', sx + .82); seat(0, rx, hip + .02, inw * 2 - .08, M['seat2'], head=False)
        for sd in (1, -1): box(sd * lat, s.Y(rx + .3), hip + .62, .26, .1, .16, M.get('head', M['seat2']))
    # 安全带：前排两条斜带
    for sd in (1, -1):
        p = Vector((sd * (lat + .22), s.Y(sx + .3), hip + .62)); q = Vector((sd * (lat - .2), s.Y(sx - .05), hip + .05))
        bar(p, q, .045, .008, M['belt'])
    # 车门内饰板（左右两侧，从前挡到后座）
    for sd in (1, -1):
        for (xa, xb) in opt.get('doors', [(dash_x + .15, sx + .55)] + ([(sx + .55, (opt.get('rear_x', sx + .82)) + .5)] if opt.get('rear', True) else [])):
            xm = (xa + xb) / 2; ztop = min(s.zt(xa), s.zt(xm), s.zt(xb)) - .03; fl = opt.get('floor', .3)
            w = min(s.surf_y(x_, z_) for x_ in (xa + .05, xm, xb - .05) for z_ in (fl + .1, hip + .25, ztop)) - .05
            box(sd * w, s.Y(xm), fl + .05, .04, xb - xa - .04, ztop - fl - .05, M['trim'])
            box(sd * (w - .04), s.Y((xa + xb) / 2), hip + .25, .06, (xb - xa) * .6, .05, M['dash'])     # 扶手
    # 车内后视镜 + 遮阳板
    rz = min(s.roof_z(cz['rf'] + .1) - .05, opt.get('visor_z', 9))      # visor_z：精修车给定遮阳板高度，别穿出车顶
    box(0, s.Y(cz['rf'] + .02), rz - .1, .24, .03, .07, M['dash']); bar((0, s.Y(cz['rf'] + .02), rz - .05), (0, s.Y(cz['rf'] + .02), rz), .015, .015, M['dash'])
    for sd in (1, -1): box(sd * lat, s.Y(cz['rf'] + .09), rz - .02, .38, .16, .015, M['trim'])
    # 方向盘（单独成物体，见 steer_geo）
    return dict(steer=(lat, s.Y(dash_x + .42), dash_z - .02), eye=(lat, s.Y(sx + .12), hip + .7))

def steer_geo(M_wheel, M_hub, R=.18):
    """方向盘：本地 XY 平面上一个圈 + 三根辐条 + 中间气囊盖，本地 +Z 朝驾驶员"""
    bm = lib.bm_of(M_wheel); seg, ss = 28, 8; r = .018; rings = []
    for k in range(seg):
        a = TAU * k / seg; c = Vector((math.cos(a) * R, math.sin(a) * R, 0)); nrm = Vector((math.cos(a), math.sin(a), 0))
        rings.append([bm.verts.new(c + nrm * math.cos(TAU * j / ss) * r + Vector((0, 0, 1)) * math.sin(TAU * j / ss) * r) for j in range(ss)])
    for k in range(seg):
        A, B = rings[k], rings[(k + 1) % seg]
        for j in range(ss): bm.faces.new((A[j], B[j], B[(j + 1) % ss], A[(j + 1) % ss]))
    for a in (0, math.pi, -math.pi / 2): bar((0, 0, .01), (math.cos(a) * R, math.sin(a) * R, 0), .035, .014, M_wheel, up=(0, 0, 1))
    cyl(0, 0, -.01, .06, .05, M_hub, 18)


# ------------------------------------------------------------------ 组装、导出、渲染
def group(name, parent=None, loc=(0, 0, 0), rot=None, bevel=.0, smooth=40):
    objs = lib.build(bevel, smooth)
    emp = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(emp); emp.location = loc
    if rot is not None: emp.rotation_euler = rot
    if parent is not None: emp.parent = parent
    for o in objs: o.name = f'{name}__{o.data.materials[0].name}'; o.parent = emp
    return emp, objs

def tris(objs):
    dg = bpy.context.evaluated_depsgraph_get(); n = 0
    for ob in objs:
        if ob.type != 'MESH': continue
        e = ob.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); n += len(me.loop_triangles); e.to_mesh_clear()
    return n

def all_mesh_children(emp):
    out = []
    def rec(o):
        for c in o.children:
            if c.type == 'MESH': out.append(c)
            rec(c)
    rec(emp); return out

def export(key):
    os.makedirs(OUT, exist_ok=True); fp = os.path.join(OUT, key + '.glb')
    bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_apply=True, export_extras=True, export_yup=True, export_texcoords=False, export_normals=True,
                              use_selection=False, export_cameras=False, export_lights=False)
    return fp

def render_views(key, L, eye, look):
    """前 3/4、后 3/4、侧面（透视、玩具风浅色背景）+ 驾驶座视角"""
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 900, 700; sc.render.film_transparent = False
    try: sc.view_settings.view_transform = 'AgX'; sc.view_settings.look = 'AgX - Medium High Contrast'
    except Exception: pass
    try: sc.eevee.taa_render_samples = 32; sc.eevee.use_raytracing = True
    except Exception: pass
    w = bpy.data.worlds.new('w'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (.82, .86, .9, 1); bg.inputs[1].default_value = .9
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.6; sun.angle = math.radians(8)
    so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(48), 0, math.radians(30)); sc.collection.objects.link(so)
    # 地面
    me = bpy.data.meshes.new('gnd'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=12); bm.to_mesh(me); bm.free()
    g = bpy.data.objects.new('gnd', me); sc.collection.objects.link(g); g.data.materials.append(mat('gnd', '#dfe3e6', .9))
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    os.makedirs(IMG, exist_ok=True); outs = []
    inter = bpy.data.objects.get('interior')
    def shoot(name, loc, tgt, lens=50, show_int=False):
        if inter:
            for o in all_mesh_children(inter): o.hide_render = not show_int
        cam.location = loc; cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cd.lens = lens
        fp = os.path.join(IMG, f'{key}_{name}.png'); sc.render.filepath = fp; bpy.ops.render.render(write_still=True); outs.append(fp)
    d = L * 1.55
    shoot('前', (d * .62, -d * .8, d * .38), (0, 0, .62), 50, True)
    shoot('后', (-d * .62, d * .8, d * .38), (0, 0, .62), 50, True)
    shoot('侧', (d * 1.05, 0, .75), (0, 0, .62), 50, True)
    shoot('驾驶座', eye, look, 22, True)
    return outs


# ------------------------------------------------------------------ 一键：参数 → 整车
def build_car(key, sp, details=None, render=True):
    """sp: 车身参数（见 Car）+ col（颜色表）+ cabin_mats + wheel（R、W、style、spokes）+ inner（内饰参数）
    details(car, M)：每款车自己的灯、格栅、后视镜、门缝、顶灯……（画进当前 body 组）"""
    lib.reset(); random.seed(3)
    C = sp['col']
    M = dict(
        body=mat('c_body', C['body'], .55), body2=mat('c_body2', C.get('body2', C['body']), .55), roof=mat('c_roof', C.get('roof', C['body']), .55),
        frame=mat('c_frame', C.get('frame', '#33373b'), .5), glass=mat('c_glass', C.get('glass', '#9cb6c0'), .08, .1, alpha=.38, glass=True),
        under=mat('c_under', '#2f3236', .8), liner=mat('c_liner', '#26282b', .85), grille=mat('c_grille', C.get('grille', '#3a3e42'), .6),
        head=mat('c_headlight', C.get('head', '#fff6dc'), .3, 0, 1.6, lit=True), tail=mat('c_taillight', C.get('tail', '#e2403a'), .35, 0, 1.4, lit=True),
        lens=mat('c_lens', '#d8e2e6', .15), chrome=mat('c_trim', C.get('trim', '#c9ced2'), .4), black=mat('c_black', '#2a2c2f', .6),
        tire=mat('c_tire', '#2b2d30', .9), rim=mat('c_rim', C.get('rim', '#3a3d41'), .5), hub=mat('c_hub', C.get('hub', C.get('rim', '#3a3d41')), .45),
        cladding=mat('c_cladding', '#34373b', .85), accent=mat('c_accent', C.get('accent', '#2e5bd8'), .5),
        # 内饰
        dash=mat('i_dash', C.get('dash', '#3d4146'), .7), seat=mat('i_seat', C.get('seat', '#d9cfbf'), .9), seat2=mat('i_seat2', C.get('seat2', C.get('seat', '#d9cfbf')), .9),
        trim=mat('i_trim', C.get('itrim', '#cfc6b8'), .85), floor=mat('i_floor', '#3a3c40', .95), headm=mat('i_head', C.get('ihead', C.get('seat', '#d9cfbf')), .9),
        metal=mat('i_metal', '#aab2b8', .4), screen=mat('i_screen', '#5fb8e8', .2, 0, 1.2, lit=True), gauge=mat('i_gauge', '#7fe0ff', .2, 0, 1.4, lit=True),
        belt=mat('i_belt', '#2a2c30', .8), liner_in=mat('i_headliner', C.get('headliner', '#e6e0d6'), .95),
        sign=mat('c_sign', C.get('sign', '#f4ecdc'), .5, 0, .6, lit=True), siren_r=mat('c_siren_r', '#ff3a30', .4, 0, 1.2, lit=True), siren_b=mat('c_siren_b', '#2f6bff', .4, 0, 1.2, lit=True),
    )
    car = Car(sp); car.M = M; car.inner_dash_x = sp['inner'].get('dash_x', sp['cab']['ws'] + .12)
    zs = sp.get('split', None)      # 两色车身：腰线以上 / 以下
    def col(x, lat, z, t):
        if z < car.zb(x) + .035 and t < .2: return M['under']
        if zs is not None and z > (zs(x) if callable(zs) else zs): return M['body2']
        return M['body']
    car.body(sp.get('col_fn', col)(M, car) if sp.get('col_fn') else col, step=sp.get('step', .08), n=sp.get('n', 24))
    car.arches(M['liner'], M[sp.get('lip', 'body')] if sp.get('lip', 'body') else None, sp.get('lip_w', .055))   # 轮眉：默认同车身色，盖住开孔的锯齿
    car.cabin(M['glass'], M['frame'], M[sp.get('roof_mat', 'roof')], inner=M['liner_in'])
    if sp.get('roof_cap', True): car.roof_cap(M[sp.get('roof_mat', 'roof')], sp.get('cap_over', .028), sp.get('cap_skirt', .05))
    if details: details(car, M)
    body, bo = group('body', bevel=0)
    # 轮子
    wh = sp.get('wheel', {}); R, Wd = car.wr, car.ww
    for nm, ax, sd in (('wheel-front-left', car.ax_f, 1), ('wheel-front-right', car.ax_f, -1), ('wheel-back-left', car.ax_r, 1), ('wheel-back-right', car.ax_r, -1)):
        wheel_geo(R, Wd, M['tire'], M['rim'], M['hub'], wh.get('spokes', 5), wh.get('style', 'spoke'), wh.get('seg', 24), wh.get('rim', .62), side=sd)
        group(nm, loc=(sd * car.track / 2, car.Y(ax), R), bevel=0)
    # 内饰
    io = sp['inner']; Mi = dict(dash=M['dash'], seat=M['seat'], seat2=M['seat2'], trim=M['trim'], floor=M['floor'], head=M['headm'], metal=M['metal'], screen=M['screen'], gauge=M['gauge'], belt=M['belt'])
    info = interior(car, Mi, io)
    if sp.get('inner_extra'): sp['inner_extra'](car, M, info)
    inter, io_objs = group('interior', bevel=.012)
    lat, sy, sz = info['steer']
    steer_geo(M['black'], M['dash'], io.get('steer_r', .18))
    st, so = group('steer', parent=inter, loc=(lat, sy, sz), rot=(math.radians(-io.get('steer_tilt', 64)), 0, 0), bevel=0)
    eye = bpy.data.objects.new('eye', None); bpy.context.scene.collection.objects.link(eye); eye.location = info['eye']
    nb = tris(bo); nw = tris([o for o in bpy.data.objects if o.type == 'MESH' and o.name.startswith('wheel-')]); ni = tris(io_objs) + tris(so)
    fp = export(key)
    print(f'EXPORTED {key} body={nb} wheels={nw} interior={ni} -> {fp}', flush=True)
    print(f'EYE {key} blender={tuple(round(v, 3) for v in info["eye"])} gltf=({info["eye"][0]:.3f}, {info["eye"][2]:.3f}, {-info["eye"][1]:.3f})', flush=True)
    if render and 'norender' not in lib.ARGS:
        e = info['eye']; look = (e[0] - .05, e[1] - 6, e[2] - .45)
        for o in render_views(key, car.L, e, look): print('RENDERED', o, flush=True)
    return car

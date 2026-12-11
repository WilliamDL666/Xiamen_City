# 嘉庚风格部件库（生图建模 2026-12-11，厦大精修第 ① 批起用）
# 「穿西装戴斗笠」：花岗岩墙身（西式柱廊、拱窗、线脚）+ 闽南大屋顶（绿琉璃 / 橙红瓦歇山、燕尾脊、翘角）+ 红砖山花
# 在 tools/v2/bld/lib.py 上面加：歇山顶、四坡顶、燕尾脊、带窗的墙面、柱廊、栏杆、台阶、荷兰式曲线山墙
# 依据：维基共享资源实景照片（建南大会堂正面 / 侧面、南光楼、上弦场看台）、Esri 卫星图；照片只看不进仓库
# 坐标同 lib：单位米，Z 朝上，正面朝 -Y
import math, os, sys
import bpy
sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
import lib
from lib import box, bar, cyl, mat, glass, bevel, bm_of
from mathutils import Vector

# ---------------------------------------------------------------- 颜色（照片取色，玩具风稍提亮）
C = dict(
    granite='#ddd1b6',      # 米黄花岗岩墙身
    granite2='#c9bb9d',     # 深一档：勒脚、线脚阴面
    stone='#efe9dc',        # 白石：柱子、窗套、栏杆
    green='#2f6c50',        # 绿琉璃瓦
    green2='#235640',       # 脊、檐口
    tile='#c9653d',         # 橙红平瓦
    tile2='#a9502f',
    brick='#b5513a',        # 红砖山花
    glassc='#27353d',       # 窗玻璃（深色；总策划 12-11：别用纯蓝色块）
    red='#a3332a',          # 红漆木柱、木窗（群贤楼顶层）
    void='#24211d',         # 外廊拱洞里的暗处
    inner='#d8cdb8',        # 有进深的外廊里面那面廊墙（浅米色）
    bronze='#5d4b38',       # 铜像
    mgreen='#4a675e',       # 闽南灰绿瓦（群贤楼群，照片）
    mgreen2='#37534b',
    wood='#6a4630',         # 木门
    gold='#c9a45a',
)
M = {}
def m(k, rough=.7):
    if k not in M:
        if k == 'glass': M[k] = bevel(glass('jg_glass', C['glassc'], rough=.15, metal=.2), 0)
        else: M[k] = mat('jg_' + k, C[k], rough)
    return M[k]

def _q(bm, a, b, c, d=None):
    vs = [bm.verts.new(p) for p in ((a, b, c) if d is None else (a, b, c, d))]
    bm.faces.new(vs)

# ---------------------------------------------------------------- 屋顶
def _strip(mt, p0, p1, w, nrm):
    """贴墙的一条（单面片，朝 nrm）：p0→p1 中线，宽 w；拱圈、窗框这种只从正面看的线条用它，比方条省 10 个三角形"""
    p0, p1, nrm = Vector(p0), Vector(p1), Vector(nrm); d = p1 - p0
    if d.length < 1e-6: return
    pp = nrm.cross(d).normalized() * (w / 2)
    _q(bm_of(mt), tuple(p0 - pp), tuple(p1 - pp), tuple(p1 + pp), tuple(p0 + pp))

def _lift(t, lift):        # t：0 = 角上，越往中间越小；翘角曲线
    return lift * max(0.0, 1 - t) ** 2

def roof_xieshan(cx, cy, w, d, ze, rise, mt, mr=None, mg=None, ov=1.2, lift=.9, axis='y', n=6, swallow=True, soffit=None):
    """歇山顶：下半圈四坡（带翘角）+ 上半两坡、两头三角山花（红砖）。
    (cx, cy) 中心；w×d 墙身外包（不含出檐）；ze 檐口高；rise 檐口到正脊的高；axis 正脊方向（'x' 或 'y'）"""
    if axis == 'x':     # 统一按「正脊沿 Y」算，再把 x/y 对调
        _xs(cx, cy, d, w, ze, rise, mt, mr, mg, ov, lift, n, swallow, soffit, True); return
    _xs(cx, cy, w, d, ze, rise, mt, mr, mg, ov, lift, n, swallow, soffit, False)

def _xs(cx, cy, w, d, ze, rise, mt, mr, mg, ov, lift, n, swallow, soffit, sw):
    P = (lambda x, y, z: (cx + y, cy + x, z)) if sw else (lambda x, y, z: (cx + x, cy + y, z))
    bm = bm_of(mt); mr = mr or mt; mg = mg or m('brick')
    W, D = w / 2 + ov, d / 2 + ov            # 檐口外沿半宽（x）、半长（y）
    zb = ze + rise * .42                     # 下坡顶（山花底）
    wi, di = w / 2 * .55, d / 2 - (w / 2 * .45)   # 上坡起点：x 方向收进，y 方向收进同样的水平距离
    zr = ze + rise
    # 下坡四面：檐口线分段（翘角），上沿是收进的矩形
    def eave(u, side):           # u ∈ [-1,1] 沿边；返回檐口点
        if side in ('S', 'N'):
            x = u * W; y = -D if side == 'S' else D; t = (1 - abs(u)) * W / 2.5
        else:
            y = u * D; x = -W if side == 'W' else W; t = (1 - abs(u)) * D / 2.5
        k = 1 + .06 * _lift(t, 1)
        return (x * k, y * k, ze + _lift(t, lift))
    for side in 'SNWE':
        for i in range(n):
            u0, u1 = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
            a, b = eave(u0, side), eave(u1, side)
            def top(u):
                if side in ('S', 'N'): return (u * wi, (-di if side == 'S' else di), zb)
                return ((-wi if side == 'W' else wi), u * di, zb)
            c, e = top(u1), top(u0)
            q = [a, b, c, e]
            if side in ('N', 'W'): q = q[::-1]
            if side == 'E': q = q[::-1]
            if side == 'W': q = q[::-1]
            vs = [bm.verts.new(P(*p)) for p in q]
            try: bm.faces.new(vs)
            except ValueError: pass
            if soffit is not None:     # 檐底（从下面看得见）
                # 只铺檐口往里三成那一圈：整片铺到上沿的话，翘角处坡面不平，檐底会从瓦面上透出来（返修时看到的灰斑）
                lp = lambda p0, p1, t: tuple(p0[j] + (p1[j] - p0[j]) * t for j in range(3))
                q2 = [q[0], q[1], lp(q[1], q[2], .3), lp(q[0], q[3], .3)]
                sb = bm_of(soffit); vs2 = [sb.verts.new(P(p[0], p[1], p[2] - .3)) for p in q2[::-1]]
                try: sb.faces.new(vs2)
                except ValueError: pass
    # 檐口厚度（一圈封檐板）
    for side in 'SNWE':
        for i in range(n):
            u0, u1 = -1 + 2 * i / n, -1 + 2 * (i + 1) / n
            a, b = eave(u0, side), eave(u1, side)
            q = [a, b, (b[0], b[1], b[2] - .3), (a[0], a[1], a[2] - .3)]
            if side in ('S', 'E'): q = q[::-1]
            vs = [bm_of(mr).verts.new(P(*p)) for p in q]
            try: bm_of(mr).faces.new(vs)
            except ValueError: pass
    # 上两坡（沿 Y 长），坡顶在正脊
    ry = di + ov * .15
    for sgn in (-1, 1):
        q = [(sgn * wi, -ry, zb), (sgn * wi, ry, zb), (0, ry, zr), (0, -ry, zr)]
        if sgn < 0: q = q[::-1]
        vs = [bm.verts.new(P(*p)) for p in q]; bm.faces.new(vs)
    # 山花（两头三角，红砖），稍往里收
    gb = bm_of(mg)
    for sgn in (-1, 1):
        y = sgn * (di - .05); q = [(-wi, y, zb), (wi, y, zb), (0, y, zr - .05)]
        if sgn > 0: q = q[::-1]
        vs = [gb.verts.new(P(*p)) for p in q]; gb.faces.new(vs)
        # 山花上的白石圆窗
        cyl(*P(0, y + sgn * .05, zb + (zr - zb) * .38), .35 * min(1.0, wi / 3), .12, m('stone'), seg=10, axis='X' if sw else 'Y')
    # 垂脊（山花两条斜边）
    for sgn in (-1, 1):
        y = sgn * ry
        for sx in (-1, 1): bar(P(sx * wi * 1.05, y, zb - .05), P(0, y, zr + .05), .28, .28, mr)
    # 正脊 + 燕尾
    bar(P(0, -ry - .2, zr + .15), P(0, ry + .2, zr + .15), .45, .5, mr)
    if swallow:
        for sgn in (-1, 1):
            p0 = Vector(P(0, sgn * (ry + .1), zr + .15)); L = min(2.2, .9 + rise * .18)
            prev = p0
            for k in range(1, 5):
                t = k / 4; q = Vector(P(0, sgn * (ry + .1 + L * t), zr + .15 + L * .9 * t * t))
                bar(prev, q, .38 - .06 * k, .42 - .06 * k, mr); prev = q
            for sx in (-1, 1):     # 燕尾分叉
                bar(prev, Vector(P(sx * .35, sgn * (ry + .1 + L * 1.15), zr + .15 + L * 1.1)), .14, .18, mr)
    # 下坡四条戗脊（角上翘起的脊）
    for sx in (-1, 1):
        for sy in (-1, 1):
            a = (sx * W * 1.06, sy * D * 1.06, ze + lift); b = (sx * wi, sy * di, zb)
            bar(P(*a), P(*b), .26, .3, mr)
            bar(P(*a), P(sx * (W * 1.06 + .5), sy * (D * 1.06 + .5), ze + lift + .6), .18, .2, mr)

def roof_hip(cx, cy, w, d, ze, rise, mt, mr=None, ov=.8, soffit=None):
    """四坡顶（配楼的橙红瓦）：w 沿 x、d 沿 y；脊沿长边"""
    bm = bm_of(mt); mr = mr or mt
    W, D = w / 2 + ov, d / 2 + ov; zr = ze + rise
    if W >= D: r0, r1 = (-(W - D), 0), ((W - D), 0)
    else: r0, r1 = (0, -(D - W)), (0, (D - W))
    A, B, Cc, Dd = (cx - W, cy - D, ze), (cx + W, cy - D, ze), (cx + W, cy + D, ze), (cx - W, cy + D, ze)
    R0, R1 = (cx + r0[0], cy + r0[1], zr), (cx + r1[0], cy + r1[1], zr)
    if W >= D:
        faces = [(A, B, R1, R0), (Cc, Dd, R0, R1), (Dd, A, R0), (B, Cc, R1)]
    else:
        faces = [(B, Cc, R1, R0), (Dd, A, R0, R1), (A, B, R0), (Cc, Dd, R1)]
    for f in faces:
        vs = [bm.verts.new(p) for p in f]; bm.faces.new(vs)
        if soffit is not None:
            sb = bm_of(soffit); vs = [sb.verts.new((p[0], p[1], p[2] - .2)) for p in f[::-1]]; sb.faces.new(vs)
    # 封檐 + 脊
    ring_pts = [A, B, Cc, Dd]
    for i in range(4):
        a, b = ring_pts[i], ring_pts[(i + 1) % 4]
        q = [a, b, (b[0], b[1], b[2] - .28), (a[0], a[1], a[2] - .28)]
        vs = [bm_of(mr).verts.new(p) for p in q[::-1]]; bm_of(mr).faces.new(vs)
    bar((R0[0], R0[1], zr + .08), (R1[0], R1[1], zr + .08), .32, .3, mr)
    for p, r in ((A, R0), (Dd, R0), (B, R1), (Cc, R1)):
        bar((p[0], p[1], p[2] + .05), (r[0], r[1], r[2] + .05), .22, .2, mr)

def roof_gable(cx, cy, w, d, ze, rise, mt, mg, mr=None, ov=.8, axis='y', soffit=None):
    """两坡顶（正脊沿 axis），两头山墙用 mg 封"""
    bm = bm_of(mt); mr = mr or mt
    if axis == 'y':
        W, D = w / 2 + ov, d / 2 + ov * .5
        P = lambda x, y, z: (cx + x, cy + y, z)
    else:
        W, D = d / 2 + ov, w / 2 + ov * .5
        P = lambda x, y, z: (cx + y, cy + x, z)
    zr = ze + rise
    for sgn in (-1, 1):
        q = [(sgn * W, -D, ze), (sgn * W, D, ze), (0, D, zr), (0, -D, zr)]
        if sgn < 0: q = q[::-1]
        vs = [bm.verts.new(P(*p)) for p in q]; bm.faces.new(vs)
        if soffit is not None:
            sb = bm_of(soffit); vs = [sb.verts.new(P(p[0], p[1], p[2] - .2)) for p in q[::-1]]; sb.faces.new(vs)
    gb = bm_of(mg); wi = W - ov
    for sgn in (-1, 1):
        y = sgn * (D - ov * .5); q = [(-wi, y, ze), (wi, y, ze), (0, y, ze + rise * wi / W)]
        if sgn > 0: q = q[::-1]
        vs = [gb.verts.new(P(*p)) for p in q]; gb.faces.new(vs)
        for sx in (-1, 1): bar(P(sx * W, sgn * D, ze), P(0, sgn * D, zr + .05), .3, .25, mr)
    bar(P(0, -D, zr + .1), P(0, D, zr + .1), .35, .3, mr)

# ---------------------------------------------------------------- 墙面 + 窗
def wall(p0, p1, z0, z1, mw, t=.5):
    """一段墙（2D 线段 p0→p1，外侧在行进方向的右边）"""
    a, b = Vector((*p0, 0)), Vector((*p1, 0)); d = b - a; L = d.length; u = d / L; nrm = Vector((u.y, -u.x, 0))
    c = (a + b) / 2 - nrm * (t / 2)
    box(c.x, c.y, z0, L, t, z1 - z0, mw, rz=math.atan2(u.y, u.x))
    return u, nrm

def windows(p0, p1, z0, fh, floors, cols, ww=1.3, wh=2.1, arch_top=False, arch_floors=(), sill=.9, frame=True, skip=(), out=0.0, surround=True, transom=True):
    """在墙 p0→p1 外面贴窗：玻璃板 + 白石窗套 + 窗台；arch_floors 里的层做半圆拱顶"""
    a, b = Vector((*p0, 0)), Vector((*p1, 0)); d = b - a; L = d.length; u = d / L; nrm = Vector((u.y, -u.x, 0))
    rz = math.atan2(u.y, u.x); mg, ms = m('glass'), m('stone')
    for f in range(floors):
        if f in skip: continue
        zb = z0 + f * fh + sill; arch = arch_top and (f == floors - 1) or f in arch_floors
        for i in range(cols):
            s = (i + .5) / cols * L; c = a + u * s + nrm * (.03 + out)
            h = wh - (ww / 2 if arch else 0)
            hw = ww / 2; bg = bm_of(mg)                      # 玻璃只要朝外一片（2 个三角形，原来是 12 个的薄盒子）
            _q(bg, tuple(c - u * hw + Vector((0, 0, zb))), tuple(c + u * hw + Vector((0, 0, zb))), tuple(c + u * hw + Vector((0, 0, zb + h))), tuple(c - u * hw + Vector((0, 0, zb + h))))
            if arch:
                cz0 = c + Vector((0, 0, zb + h))                 # 半圆拱玻璃：6 个三角形的扇面（原来是 8 段圆柱，32 个三角形）
                for k in range(6):
                    t0, t1 = math.pi * k / 6, math.pi * (k + 1) / 6
                    _q(bg, tuple(cz0), tuple(cz0 + u * (math.cos(t0) * hw) + Vector((0, 0, math.sin(t0) * hw))), tuple(cz0 + u * (math.cos(t1) * hw) + Vector((0, 0, math.sin(t1) * hw))))
            mw = bm_of(ms); cm = c + nrm * .02           # 白色窗框：一竖一横两根窗棂（各一片）
            _q(mw, tuple(cm - u * .05 + Vector((0, 0, zb))), tuple(cm + u * .05 + Vector((0, 0, zb))), tuple(cm + u * .05 + Vector((0, 0, zb + h + (ww / 2 if arch else 0)))), tuple(cm - u * .05 + Vector((0, 0, zb + h + (ww / 2 if arch else 0)))))
            zt = zb + h * .68
            if transom: _q(mw, tuple(cm - u * hw + Vector((0, 0, zt))), tuple(cm + u * hw + Vector((0, 0, zt))), tuple(cm + u * hw + Vector((0, 0, zt + .1))), tuple(cm - u * hw + Vector((0, 0, zt + .1))))
            if surround:     # 白石窗套（总策划 12-11 第二轮：白色窗框和窗套），比窗大一圈，贴在墙和玻璃之间；surround='brick' 时用红砖
                cb = a + u * s + nrm * (.015 + out)
                sw, z0s, z1s = ww / 2 + .22, zb - .22, zb + h + .22 + (ww / 2 if arch else 0); bb = bm_of(m('brick' if surround == 'brick' else 'stone'))   # 也只要朝外一片
                _q(bb, tuple(cb - u * sw + Vector((0, 0, z0s))), tuple(cb + u * sw + Vector((0, 0, z0s))), tuple(cb + u * sw + Vector((0, 0, z1s))), tuple(cb - u * sw + Vector((0, 0, z1s))))
            if frame:
                cc = c + nrm * .06
                box(cc.x, cc.y, zb - .18, ww + .5, .22, .18, ms, rz=rz)                  # 窗台
                if not surround:
                    for sx in (-1, 1):
                        q = cc + u * (sx * (ww / 2 + .1))
                        box(q.x, q.y, zb, .2, .14, h, ms, rz=rz)                          # 两边窗套
                if arch:
                    for k in range(5):        # 拱券
                        t0, t1 = math.pi * k / 5, math.pi * (k + 1) / 5
                        r = ww / 2 + .1
                        pa = cc + u * (math.cos(t0) * r) + Vector((0, 0, zb + h + math.sin(t0) * r))
                        pb = cc + u * (math.cos(t1) * r) + Vector((0, 0, zb + h + math.sin(t1) * r))
                        _strip(ms, pa, pb, .2, nrm)
                else:
                    box(cc.x, cc.y, zb + h, ww + .4, .16, .22, ms, rz=rz)               # 窗楣

def arcade(p0, p1, z0, fh, floors, cols, aw=2.6, ah=3.3, mw=None, keystone=True, depth=0.0):
    """拱券外廊的立面（嘉庚风格外廊）：沿墙一排半圆拱洞（里面暗色当成廊子深处）+ 白石拱圈 + 拱心石；墙身另外自己砌
    p0→p1 外侧在右边；每层 cols 个拱。
    depth > 0：在墙外 depth 米处立一道带拱洞的外廊墙（mw 材质），拱洞有侧壁和拱腹，近看有进深；暗色只铺在原来的墙面上"""
    a, b = Vector((*p0, 0)), Vector((*p1, 0)); d = b - a; L = d.length; u = d / L; nrm = Vector((u.y, -u.x, 0))
    mv, ms = bm_of(m('void')), m('stone'); sv = nrm * depth
    bw = bm_of(mw or m('granite')) if depth > 0 else None
    Z = lambda z: Vector((0, 0, z))
    for f in range(floors):
        zf0, zf1 = z0 + f * fh, z0 + (f + 1) * fh
        zb = zf0 + .15
        for i in range(cols):
            c = a + u * ((i + .5) / cols * L) + nrm * .03; hw = aw / 2; hs = ah - hw
            mb = bm_of(m('inner')) if depth > 0 else mv          # 有进深的外廊：拱洞后面是浅色廊墙（总策划：别是纯黑的洞），中间开一扇深色门
            _q(mb, tuple(c - u * hw + Z(zb)), tuple(c + u * hw + Z(zb)), tuple(c + u * hw + Z(zb + hs)), tuple(c - u * hw + Z(zb + hs)))
            arc = [c + u * (math.cos(math.pi * k / 6) * hw) + Z(zb + hs + math.sin(math.pi * k / 6) * hw) for k in range(7)]
            for k in range(6): _q(mb, tuple(c + Z(zb + hs)), tuple(arc[k]), tuple(arc[k + 1]))
            if depth > 0:
                cd = c + nrm * .02; dw = min(.55, hw * .5)
                _q(mv, tuple(cd - u * dw + Z(zb)), tuple(cd + u * dw + Z(zb)), tuple(cd + u * dw + Z(zb + min(2.2, hs + hw * .6))), tuple(cd - u * dw + Z(zb + min(2.2, hs + hw * .6))))
                cf = c + Z(zf0 + .02)                              # 廊子地面
                _q(bm_of(m('granite2')), tuple(cf - u * hw), tuple(cf - u * hw + sv), tuple(cf + u * hw + sv), tuple(cf + u * hw))
            if bw is not None:
                cs = c + sv; half = L / cols / 2
                A = [p + sv for p in arc]
                for k in range(6):                      # 拱上的三角墙（拱券到上沿）+ 拱腹
                    _q(bw, tuple(A[k + 1]), tuple(A[k]), tuple(Vector((A[k].x, A[k].y, zf1))), tuple(Vector((A[k + 1].x, A[k + 1].y, zf1))))
                    _q(bw, tuple(arc[k]), tuple(arc[k + 1]), tuple(A[k + 1]), tuple(A[k]))
                for sx in (-1, 1):                      # 拱间墩子正面 + 拱洞侧壁
                    e0, e1 = cs + u * (sx * hw), cs + u * (sx * half)
                    q = [e0 + Z(zf0), e1 + Z(zf0), e1 + Z(zb + hs), e0 + Z(zb + hs)]
                    if sx < 0: q = q[::-1]
                    _q(bw, *map(tuple, q))
                    j0, j1 = c + u * (sx * hw), cs + u * (sx * hw)
                    q = [j0 + Z(zf0), j1 + Z(zf0), j1 + Z(zb + hs), j0 + Z(zb + hs)]
                    if sx > 0: q = q[::-1]
                    _q(bw, *map(tuple, q))
                c = cs                                  # 拱圈、拱心石、壁柱都贴在外廊墙面上
            for k in range(6):            # 白石拱圈
                t0, t1 = math.pi * k / 6, math.pi * (k + 1) / 6
                r = hw + .14; qa = c + nrm * .02 + u * (math.cos(t0) * r) + Z(zb + hs + math.sin(t0) * r); qb = c + nrm * .02 + u * (math.cos(t1) * r) + Z(zb + hs + math.sin(t1) * r)
                _strip(ms, qa, qb, .28, nrm)
            if keystone: cc = c + nrm * .03; _strip(ms, cc + Z(zb + ah - .25), cc + Z(zb + ah + .3), .45, nrm)
            for sx in (-1, 1):                # 拱脚两边的白石壁柱
                q = c + nrm * .02 + u * (sx * (hw + .2)); _strip(ms, q + Z(zb - .15), q + Z(zb + hs), .32, nrm)
    if bw is not None:                        # 两头封边 + 每层外廊墙顶上的白石线脚
        zt = z0 + floors * fh
        for e, sg in ((a, -1), (b, 1)):
            q = [e + Z(z0), e + sv + Z(z0), e + sv + Z(zt), e + Z(zt)]
            if sg > 0: q = q[::-1]
            _q(bw, *map(tuple, q))
        for f in range(1, floors + 1):
            band(tuple(a + sv)[:2], tuple(b + sv)[:2], z0 + f * fh - .3, ms, h=.3, out=.15)

def band(p0, p1, z, mb, h=.3, out=.18):
    """一道水平线脚"""
    a, b = Vector((*p0, 0)), Vector((*p1, 0)); d = b - a; L = d.length; u = d / L; nrm = Vector((u.y, -u.x, 0))
    c = (a + b) / 2 + nrm * (out / 2 - .02)
    box(c.x, c.y, z, L + out * 2, out + .04, h, mb, rz=math.atan2(u.y, u.x))

def pilasters(p0, p1, z0, z1, n, mp, w=.6, out=.2):
    a, b = Vector((*p0, 0)), Vector((*p1, 0)); d = b - a; L = d.length; u = d / L; nrm = Vector((u.y, -u.x, 0))
    for i in range(n + 1):
        c = a + u * (L * i / n) + nrm * (out / 2)
        box(c.x, c.y, z0, w, out + .02, z1 - z0, mp, rz=math.atan2(u.y, u.x))

def column(x, y, z0, h, r=.42, mc=None, seg=12):
    """白石圆柱：方柱础 + 柱身 + 柱头"""
    mc = mc or m('stone')
    box(x, y, z0, r * 2.6, r * 2.6, .35, mc)
    cyl(x, y, z0 + .35, r * 1.02, h - .9, mc, seg=seg, r2=r * .9)
    cyl(x, y, z0 + h - .55, r * .95, .25, mc, seg=seg, r2=r * 1.25)
    box(x, y, z0 + h - .3, r * 2.7, r * 2.7, .3, mc)

def balustrade(p0, p1, z, mb=None, h=1.0, step=.45):
    """西式宝瓶栏杆：扶手 + 底座 + 一排小立柱"""
    mb = mb or m('stone'); a, b = Vector((*p0, z)), Vector((*p1, z)); d = b - a; L = d.length
    if L < .2: return
    u = d / L; rz = math.atan2(u.y, u.x); c = (a + b) / 2
    box(c.x, c.y, z, L, .32, .18, mb, rz=rz); box(c.x, c.y, z + h - .14, L + .1, .36, .14, mb, rz=rz)
    n = max(1, int(L / step))
    for i in range(n):
        q = a + u * ((i + .5) * L / n); box(q.x, q.y, z + .18, .16, .16, h - .32, mb, rz=rz)

def steps(cx, y0, w, n, rise, run, z0, ms, dirn=-1):
    """一段直跑台阶：从 y0（顶）往 dirn 方向一级级下去"""
    for i in range(n):
        h = rise * (n - i); y = y0 + dirn * (i * run + run / 2)
        box(cx, y, z0, w, run, h, ms)

def dutch_gable(cx, cy, w, z0, h, mw, ms, rz=0.0, t=.5):
    """荷兰式曲线山墙（南光楼端头那种）：竖起来的一片墙，两边 S 形曲线，顶上一个小三角压顶"""
    bm = bm_of(mw); pts = []
    for k in range(9):         # 右半边轮廓（从下往上）
        tt = k / 8; x = w / 2 * (1 - .55 * tt - .12 * math.sin(tt * math.pi * 2)); pts.append((x, z0 + h * tt))
    poly = [(-x, z) for x, z in reversed(pts)] + pts
    poly = pts[::-1] + [(-x, z) for x, z in pts]
    ca, sa = math.cos(rz), math.sin(rz)
    def P(x, y, z): return (cx + x * ca - y * sa, cy + x * sa + y * ca, z)
    f = [bm.verts.new(P(x, -t / 2, z)) for x, z in poly]; bk = [bm.verts.new(P(x, t / 2, z)) for x, z in poly]
    bm.faces.new(f[::-1]); bm.faces.new(bk)
    n = len(poly)
    for i in range(n):
        j = (i + 1) % n; bm.faces.new((f[i], f[j], bk[j], bk[i]))
    # 压顶 + 小圆窗
    topx = pts[-1][0]
    bar(P(-topx - .3, -t / 2 - .1, z0 + h), P(0, -t / 2 - .1, z0 + h + .9), .3, .3, ms)
    bar(P(topx + .3, -t / 2 - .1, z0 + h), P(0, -t / 2 - .1, z0 + h + .9), .3, .3, ms)
    cyl(*P(0, -t / 2 - .02, z0 + h * .45), .5, .1, m('glass'), seg=10, axis='Y', rot=rz)
    cyl(*P(0, -t / 2 - .01, z0 + h * .45), .68, .08, ms, seg=10, axis='Y', rot=rz)


# ---------------------------------------------------------------- 收尾：建物体 + 按米展开 UV（游戏里贴石缝、砖、瓦垄贴图用）+ 导出
def add_uv(objs):
    """每个面按自己的朝向投影：u 沿水平方向（墙面沿墙、屋面沿檐口），v 沿面往上（墙面就是高度、屋面沿坡）；单位米"""
    for ob in objs:
        me = ob.data; uvl = me.uv_layers.new(name='UVMap')
        for poly in me.polygons:
            n = poly.normal
            u = Vector((1, 0, 0)) if abs(n.z) > .95 else Vector((0, 0, 1)).cross(n).normalized()
            v = n.cross(u)
            for li in poly.loop_indices:
                p = me.vertices[me.loops[li].vertex_index].co
                uvl.data[li].uv = (p.dot(u), p.dot(v))

def finish(key, elev=24):
    objs = lib.build(0); add_uv(objs); n = lib.tri_count()
    os.makedirs(lib.OUT_GLB, exist_ok=True); fp = os.path.join(lib.OUT_GLB, key + '.glb')
    bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_apply=True, export_extras=True, export_yup=True,
                              export_texcoords=True, export_normals=True, use_selection=False, export_cameras=False, export_lights=False)
    print(f'EXPORTED {key} tris={n} -> {fp}', flush=True)
    if 'norender' not in lib.ARGS:
        for o in lib.render(key, elev=elev): print('RENDERED', o, flush=True)
    return n

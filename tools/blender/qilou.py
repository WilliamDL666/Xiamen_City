"""厦门中山路骑楼模型套件（Blender 脚本），第三版。

用法：
  "C:/Program Files/Blender Foundation/Blender 5.3/blender.exe" -b --factory-startup -P tools/blender/qilou.py -- assets/qilou [变体名...]
每个变体导出一个 GLB，里面三个网格：
  body  —— 楼体：颜色 × 材质纹理（花岗岩砌块、红砖、灰泥颗粒、屋面）× 环境光遮蔽 × 雨水流痕和墙根脏污，用 Cycles 烘焙进贴图
  glow  —— 夜里的金色灯带（檐口、腰线、壁柱边）
  shop  —— 骑楼廊里的店面玻璃位置（游戏里另外贴店内画面）
另写 kit.json：每个变体的宽、深、高、开间位置、招牌横梁高度，游戏里摆楼、挂招牌要用。
坐标（Blender）：X 沿街，Y 往楼里（Y=0 是楼上立面所在的面，骑楼柱子也在这条线上），Z 向上。
导出 glTF 时 Y 朝上，楼的正面朝 +Z。
参考：维基共享资源上中山路步行街的开放授权照片（米黄/橘粉/浅黄灰泥墙、白色线脚、方柱五脚基、拱券廊、
窗楣山花、宝瓶栏杆阳台、木百叶窗、厚檐口、女儿墙山花、屋顶水箱和空调外机）。
"""
import bpy, bmesh, math, os, sys, json, random

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/qilou')
ONLY = set(argv[1:])
os.makedirs(OUT, exist_ok=True)

B = 4.0          # 一个开间宽
GH = 5.2         # 底层（骑楼廊）高
AD = 4.0         # 骑楼廊进深
FH = 3.6         # 楼上层高
D = 16.0         # 楼的进深

# 材质标记（存在顶点色 Mat 的 R 通道里，烘焙时按它生成纹理）
STUCCO, GRANITE, BRICK, TILE, GLASS, CONC = 0.0, .2, .4, .6, .8, 1.0
MATOF = {}


def hexc(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c], a)   # sRGB → 线性


def mcol(h, m):
    """带材质标记的颜色。"""
    c = hexc(h)
    MATOF[c] = m
    return c


class Builder:
    def __init__(self):
        self.bm = bmesh.new()
        self.col = self.bm.loops.layers.color.new('Col')
        self.mat = self.bm.loops.layers.color.new('Mat')

    def poly(self, pts, c):
        vs = [self.bm.verts.new(p) for p in pts]
        f = self.bm.faces.new(vs)
        m = MATOF.get(c, STUCCO)
        for l in f.loops:
            l[self.col] = c
            l[self.mat] = (m, m, m, 1)
        return f

    def box(self, x0, x1, y0, y1, z0, z1, c, skip=()):
        """长方体；skip 里可以写 'back'（+Y 面）、'bottom'、'top'、'left'、'right'、'front'，看不见的面不建。"""
        P = lambda x, y, z: (x, y, z)
        F = {
            'front': [P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)],
            'back': [P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1)],
            'left': [P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1)],
            'right': [P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)],
            'top': [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)],
            'bottom': [P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), P(x0, y0, z0)],
        }
        for k, pts in F.items():
            if k not in skip:
                self.poly(pts, c)

    def cyl(self, cx, cy, z0, r, h, c, n=14, top=True):
        """竖着的圆柱（水箱、管子）。"""
        P = [(cx + r * math.cos(2 * math.pi * k / n), cy + r * math.sin(2 * math.pi * k / n)) for k in range(n)]
        for k in range(n):
            (ax, ay), (bx, by) = P[k], P[(k + 1) % n]
            self.poly([(ax, ay, z0), (bx, by, z0), (bx, by, z0 + h), (ax, ay, z0 + h)], c)
        if top:
            self.poly([(x, y, z0 + h) for x, y in P], c)

    def tri_prism(self, x0, x1, zb, h, y0, y1, c):
        """三角山花：底宽 x0..x1，底高 zb，高 h，前面在 y0，后面 y1。"""
        cx = (x0 + x1) / 2
        self.poly([(x0, y0, zb), (x1, y0, zb), (cx, y0, zb + h)], c)
        self.poly([(x1, y0, zb), (x1, y1, zb), (cx, y1, zb + h), (cx, y0, zb + h)], c)
        self.poly([(cx, y0, zb + h), (cx, y1, zb + h), (x0, y1, zb), (x0, y0, zb)], c)
        self.poly([(x0, y0, zb), (x0, y1, zb), (x1, y1, zb), (x1, y0, zb)], c)

    def arch_panel(self, x0, x1, zt, y0, y1, c, cs, n=12):
        """拱券：x0..x1 之间、顶在 zt 的一块墙，下面挖一个半圆拱洞（拱脚在 zt - 半径）。cs 是拱腹（洞里那圈）的颜色。"""
        r, cx = (x1 - x0) / 2, (x0 + x1) / 2
        sp = zt - r
        pts = [(cx + r * math.cos(math.pi - math.pi * k / n), sp + r * math.sin(math.pi - math.pi * k / n)) for k in range(n + 1)]
        for y, flip in ((y0, False), (y1, True)):
            for k in range(n):
                (ax, az), (bx, bz) = pts[k], pts[k + 1]
                corner = (x0, y, zt) if bx <= cx + 1e-6 else (x1, y, zt)
                tri = [corner, (ax, y, az), (bx, y, bz)]
                self.poly(tri[::-1] if flip else tri, c)
        for k in range(n):
            (ax, az), (bx, bz) = pts[k], pts[k + 1]
            self.poly([(ax, y0, az), (bx, y0, bz), (bx, y1, bz), (ax, y1, az)], cs)
        return sp

    def finish(self, name):
        me = bpy.data.meshes.new(name)
        self.bm.to_mesh(me)
        self.bm.free()
        ob = bpy.data.objects.new(name, me)
        bpy.context.scene.collection.objects.link(ob)
        return ob


def window(b, g, s, cx, zs, ww, wh, arch, C, ped, shut=None):
    """一扇窗：墙面在 y=0，玻璃缩进 0.2；arch=True 是半圆拱窗。ped：'tri' 三角窗楣、'seg' 平窗楣、None。
    shut：木百叶窗的颜色（关着的那半扇盖在玻璃前），None 就是没有。"""
    x0, x1, zt = cx - ww / 2, cx + ww / 2, zs + wh
    R = .2
    if arch:
        r, spring = ww / 2, zt - ww / 2
        pts = [(cx + r * math.cos(math.pi - math.pi * k / 10), spring + r * math.sin(math.pi - math.pi * k / 10)) for k in range(11)]
        b.poly([(x0, R, zs), (x1, R, zs)] + [(px, R, pz) for px, pz in reversed(pts)], C['glass'])
        b.poly([(x0, 0, zs), (x0, R, zs), (x0, R, spring), (x0, 0, spring)], C['reveal'])
        b.poly([(x1, R, zs), (x1, 0, zs), (x1, 0, spring), (x1, R, spring)], C['reveal'])
        for k in range(10):
            (ax, az), (bx, bz) = pts[k], pts[k + 1]
            b.poly([(ax, 0, az), (ax, R, az), (bx, R, bz), (bx, 0, bz)], C['reveal'])
            corner = (x0, 0, zt) if bx <= cx + 1e-6 else (x1, 0, zt)
            b.poly([corner, (ax, 0, az), (bx, 0, bz)], C['wall'])
        for k in range(10):
            (ax, az), (bx, bz) = pts[k], pts[k + 1]
            o = .14
            b.poly([(cx + (ax - cx) * (1 + o / r), -.06, spring + (az - spring) * (1 + o / r)), (ax, -.06, az), (bx, -.06, bz),
                    (cx + (bx - cx) * (1 + o / r), -.06, spring + (bz - spring) * (1 + o / r))], C['trim'])
        b.box(cx - .16, cx + .16, -.12, 0, zt - .05, zt + .3, C['trim'], skip=('back',))
        top_for_ped = zt + .3
        glass_top = spring
    else:
        b.poly([(x0, R, zs), (x1, R, zs), (x1, R, zt), (x0, R, zt)], C['glass'])
        b.poly([(x0, 0, zs), (x0, R, zs), (x0, R, zt), (x0, 0, zt)], C['reveal'])
        b.poly([(x1, R, zs), (x1, 0, zs), (x1, 0, zt), (x1, R, zt)], C['reveal'])
        b.poly([(x0, R, zt), (x1, R, zt), (x1, 0, zt), (x0, 0, zt)], C['reveal'])
        f = .1
        b.box(x0 - f, x0, -.05, 0, zs, zt + f, C['trim'], skip=('back',))
        b.box(x1, x1 + f, -.05, 0, zs, zt + f, C['trim'], skip=('back',))
        b.box(x0 - f, x1 + f, -.05, 0, zt, zt + f, C['trim'], skip=('back',))
        top_for_ped = zt + f
        glass_top = zt
    # 窗格（竖梃、横档）
    b.box(cx - .03, cx + .03, R - .04, R, zs, zt - (ww / 2 if arch else 0), C['frame'], skip=('back',))
    b.box(x0, x1, R - .04, R, zs + wh * .62, zs + wh * .62 + .05, C['frame'], skip=('back',))
    # 木百叶：关着一半（或两半都关），一条条横百叶
    if shut is not None:
        halves = [(x0 + .02, cx - .01)] if (int(cx * 7 + zs * 3) % 3) else [(x0 + .02, cx - .01), (cx + .01, x1 - .02)]
        for hx0, hx1 in halves:
            b.box(hx0, hx1, R - .1, R - .06, zs + .02, glass_top - .02, shut, skip=('back',))
            n = int((glass_top - zs) / .13)
            for q in range(1, n):
                zq = zs + q * (glass_top - zs) / n
                b.box(hx0 + .04, hx1 - .04, R - .13, R - .1, zq - .015, zq + .015, shut, skip=('back',))
    # 窗台
    b.box(x0 - .14, x1 + .14, -.14, .02, zs - .12, zs, C['trim'], skip=('back',))
    # 窗楣
    if ped == 'tri':
        b.box(x0 - .22, x1 + .22, -.2, 0, top_for_ped, top_for_ped + .12, C['trim'], skip=('back',))
        b.tri_prism(x0 - .22, x1 + .22, top_for_ped + .12, .45, -.18, 0, C['trim'])
    elif ped == 'seg':
        b.box(x0 - .25, x1 + .25, -.22, 0, top_for_ped, top_for_ped + .1, C['trim'], skip=('back',))
        b.box(x0 - .18, x1 + .18, -.16, 0, top_for_ped + .1, top_for_ped + .28, C['trim'], skip=('back',))


def balustrade(b, x0, x1, y, z, h, C, along='x', step=.28):
    """宝瓶栏杆：上下扶手 + 一排小方柱（瓶身做成上下两截，粗细不同）。"""
    if along == 'x':
        b.box(x0, x1, y - .1, y + .1, z, z + .1, C['trim'])
        b.box(x0, x1, y - .12, y + .12, z + h - .12, z + h, C['trim'])
        n = max(2, int((x1 - x0) / step))
        for k in range(1, n):
            x = x0 + (x1 - x0) * k / n
            b.box(x - .05, x + .05, y - .05, y + .05, z + .1, z + .1 + (h - .22) * .45, C['trim'], skip=('top', 'bottom'))
            b.box(x - .035, x + .035, y - .035, y + .035, z + .1 + (h - .22) * .45, z + h - .12, C['trim'], skip=('top', 'bottom'))
    else:
        b.box(y - .1, y + .1, x0, x1, z, z + .1, C['trim'])
        b.box(y - .12, y + .12, x0, x1, z + h - .12, z + h, C['trim'])
        n = max(2, int((x1 - x0) / step))
        for k in range(1, n):
            x = x0 + (x1 - x0) * k / n
            b.box(y - .05, y + .05, x - .05, x + .05, z + .1, z + .1 + (h - .22) * .45, C['trim'], skip=('top', 'bottom'))
            b.box(y - .035, y + .035, x - .035, x + .035, z + .1 + (h - .22) * .45, z + h - .12, C['trim'], skip=('top', 'bottom'))


def ac_unit(b, x, y, z, C, face=-1):
    """空调外机：一个灰白盒子，正面一个深色圆风扇口。face=-1 朝街（-Y），+1 朝后（+Y）。"""
    w, h, d = .85, .6, .32
    y0, y1 = (y - d, y) if face < 0 else (y, y + d)
    b.box(x - w / 2, x + w / 2, y0, y1, z, z + h, C['ac'])
    yf = y0 - .005 if face < 0 else y1 + .005
    n = 10
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        p = [(x - .1, yf, z + .3), (x - .1 + .2 * math.cos(a0), yf, z + .3 + .2 * math.sin(a0)), (x - .1 + .2 * math.cos(a1), yf, z + .3 + .2 * math.sin(a1))]
        b.poly(p if face < 0 else p[::-1], C['dark'])


def roof_stuff(b, W, top, rnd, C):
    """屋顶上的东西：水泥地面、四周矮栏杆、楼梯间、不锈钢水箱、空调外机、晾衣杆。"""
    z = top + .45
    b.box(0, W, D - .25, D, z, z + 1.0, C['wall'], skip=('bottom',))                            # 后面和两侧的矮墙
    b.box(0, .25, .2, D, z, z + 1.0, C['wall'], skip=('bottom',))
    b.box(W - .25, W, .2, D, z, z + 1.0, C['wall'], skip=('bottom',))
    sx = rnd.uniform(.5, max(.6, W - 4.2))                                                       # 楼梯间
    b.box(sx, sx + 3.4, D - 5.2, D - .25, z, z + 2.7, C['wall'], skip=('bottom',))
    b.box(sx - .15, sx + 3.55, D - 5.35, D - .1, z + 2.7, z + 2.9, C['trim'], skip=('bottom',))
    b.box(sx + 1.2, sx + 2.1, D - 5.25, D - 5.2, z, z + 2.1, C['door'], skip=('back',))
    for k in range(rnd.randint(1, 2)):                                                           # 水箱：支架 + 卧着的不锈钢罐（用竖罐近似）
        tx = rnd.uniform(1.2, W - 1.2)
        ty = rnd.uniform(D - 9, D - 6)
        b.box(tx - .9, tx + .9, ty - .7, ty + .7, z, z + .5, C['metal'])
        b.cyl(tx, ty, z + .5, .62, 1.5, C['steel'])
    for k in range(rnd.randint(2, 4)):                                                           # 空调外机
        ac_unit(b, rnd.uniform(.8, W - .8), rnd.uniform(4, D - 6), z, C, face=-1)
    if rnd.random() < .7:                                                                        # 晾衣杆
        lx = rnd.uniform(.8, W - 3.5)
        for yy in (6.0, 8.6):
            b.box(lx, lx + .06, yy, yy + .06, z, z + 1.9, C['metal'])
            b.box(lx + 3, lx + 3.06, yy, yy + .06, z, z + 1.9, C['metal'])
            b.box(lx, lx + 3.06, yy, yy + .06, z + 1.85, z + 1.9, C['metal'])
        for q in range(3):                                                                       # 晾着的衣服
            qx = lx + .4 + q * .9
            b.box(qx, qx + .5, 6.0, 6.04, z + .9, z + 1.85, rnd.choice([C['cloth1'], C['cloth2'], C['cloth3']]))

RC = 6.0         # 圆弧转角楼：最外一个开间做成半径 6 米的四分之一圆


def corner_block(b, g, s, C, X0, floors, top, v):
    """路口的圆弧转角（维基共享资源照片：新新百货、蔡高公司、中山路西头临鹭江道那栋）：
    在 x=X0 往右接一段四分之一圆（圆心 (X0, RC)），骑楼廊、楼上各层窗、腰线、檐口、女儿墙都顺着弧面转到侧街；可选顶上一座小穹顶。
    做出来是右手转角；左手转角在导出前整体镜像。"""
    N = 8
    P = lambda t, r, z: (X0 + r * math.sin(t), RC - r * math.cos(t), z)
    T = [math.pi / 2 * k / N for k in range(N + 1)]
    def ring(r, z0, z1, col, tgt=None):
        for k in range(N):
            (tgt or b).poly([P(T[k], r, z0), P(T[k + 1], r, z0), P(T[k + 1], r, z1), P(T[k], r, z1)], col)
    AD_ = AD
    # 底层：骑楼廊（外圈石柱、廊顶、里圈店面玻璃）
    for k in (2, 4, 6, 8):
        x, y, _ = P(T[k], RC - .45, 0)
        b.box(x - .55, x + .55, y - .55, y + .55, 0, .7, C['colb'], skip=('bottom',))
        b.box(x - .45, x + .45, y - .45, y + .45, .7, GH - 1.15, C['col'], skip=('top', 'bottom'))
        b.box(x - .55, x + .55, y - .55, y + .55, GH - 1.15, GH - .8, C['trim'], skip=('bottom',))
    ring(RC, GH - .8, GH, C['wall'])
    ring(RC + .1, GH - .12, GH, C['trim'])
    for k in range(N):                                                                  # 廊顶（朝下）、廊下地面（朝上）
        b.poly([P(T[k], RC, GH - .8), P(T[k], RC - AD_, GH - .8), P(T[k + 1], RC - AD_, GH - .8), P(T[k + 1], RC, GH - .8)], C['ceil'])
        b.poly([P(T[k + 1], RC + .2, .15), P(T[k + 1], RC - AD_, .15), P(T[k], RC - AD_, .15), P(T[k], RC + .2, .15)], C['floor'])
    ring(RC - AD_, 0, GH - .8, C['shopwall'])
    ring(RC - AD_ + .02, .15, 3.9, hexc('#fff2d8'), s)                                  # 店面玻璃（游戏里另贴店内画面时不用；夜里发光）
    # 楼上各层：弧面上隔一段一扇窗；每层一道腰线
    for f in range(floors):
        zf = GH + f * FH
        zs, zt = zf + .9, zf + .9 + 2.2
        for k in range(N):
            if k % 2 == 1:
                b.poly([P(T[k], RC, zf), P(T[k + 1], RC, zf), P(T[k + 1], RC, zs), P(T[k], RC, zs)], C['wall'])
                b.poly([P(T[k], RC, zt), P(T[k + 1], RC, zt), P(T[k + 1], RC, zf + FH), P(T[k], RC, zf + FH)], C['wall'])
                b.poly([P(T[k], RC - .2, zs), P(T[k + 1], RC - .2, zs), P(T[k + 1], RC - .2, zt), P(T[k], RC - .2, zt)], C['glass'])
                b.poly([P(T[k], RC - .2, zt), P(T[k + 1], RC - .2, zt), P(T[k + 1], RC, zt), P(T[k], RC, zt)], C['reveal'])     # 窗洞顶（朝下）
                b.poly([P(T[k], RC, zs), P(T[k + 1], RC, zs), P(T[k + 1], RC - .2, zs), P(T[k], RC - .2, zs)], C['reveal'])     # 窗洞底（朝上）
                b.poly([P(T[k], RC, zs), P(T[k], RC - .2, zs), P(T[k], RC - .2, zt), P(T[k], RC, zt)], C['reveal'])
                b.poly([P(T[k + 1], RC - .2, zs), P(T[k + 1], RC, zs), P(T[k + 1], RC, zt), P(T[k + 1], RC - .2, zt)], C['reveal'])
                ring(RC + .12, zs - .14, zs, C['trim'])                                     # 窗台（整圈一道）
            else:
                b.poly([P(T[k], RC, zf), P(T[k + 1], RC, zf), P(T[k + 1], RC, zf + FH), P(T[k], RC, zf + FH)], C['wall'])
        if f > 0:
            ring(RC + .22, zf - .14, zf + .14, C['trim'])
            ring(RC + .25, zf + .06, zf + .1, hexc('#ffc46b'), g)
    # 檐口、女儿墙（宝瓶栏杆改成实心矮墙 + 压顶）、屋面
    ring(RC + .3, top - .15, top + .1, C['trim'])
    ring(RC + .55, top + .1, top + .35, C['trim'])
    ring(RC + .7, top + .35, top + .5, C['trim'])
    ring(RC + .74, top + .38, top + .44, hexc('#ffc46b'), g)
    for k in range(N):
        b.poly([P(T[k], RC + .7, top + .5), P(T[k + 1], RC + .7, top + .5), P(T[k + 1], 0.01, top + .5), P(T[k], 0.01, top + .5)], C['roof'])
    pz = top + .5
    ring(RC, pz, pz + 1.3, C['wall'])
    ring(RC + .08, pz + 1.3, pz + 1.45, C['trim'])
    for k in range(N):                                                                  # 女儿墙内侧
        b.poly([P(T[k + 1], RC - .25, pz), P(T[k], RC - .25, pz), P(T[k], RC - .25, pz + 1.3), P(T[k + 1], RC - .25, pz + 1.3)], C['wall'])
        b.poly([P(T[k], RC + .08, pz + 1.45), P(T[k + 1], RC + .08, pz + 1.45), P(T[k + 1], RC - .25, pz + 1.45), P(T[k], RC - .25, pz + 1.45)], C['trim'])
    # 侧街那面墙、后墙、侧面屋面
    X1 = X0 + RC
    b.poly([(X1, RC, 0), (X1, D, 0), (X1, D, top + .45), (X1, RC, top + .45)], C['wall'])
    b.poly([(X1, D, 0), (X0, D, 0), (X0, D, top + .45), (X1, D, top + .45)], C['wall'])
    b.poly([(X0, RC, top + .45), (X1, RC, top + .45), (X1, D, top + .45), (X0, D, top + .45)], C['roof'])
    for f in range(floors):
        for yy in (RC + 3.0, RC + 7.0):
            zz = GH + f * FH + .9
            b.poly([(X1 + .01, yy - .7, zz), (X1 + .01, yy + .7, zz), (X1 + .01, yy + .7, zz + 2.0), (X1 + .01, yy - .7, zz + 2.0)], C['glass'])
            b.box(X1, X1 + .08, yy - .8, yy + .8, zz - .12, zz, C['trim'], skip=('left',))
    # 小穹顶（转角正上方）
    if v.get('dome'):
        cx, cy, _ = P(math.pi / 4, RC - 2.6, 0)
        R0 = 2.3
        b.cyl(cx, cy, pz, R0 + .25, .5, C['trim'], n=16)
        b.cyl(cx, cy, pz + .5, R0, 2.2, C['wall'], n=16, top=False)
        for q in range(8):                                                               # 鼓座上一圈小窗
            a = 2 * math.pi * q / 8
            b.poly([(cx + (R0 + .01) * math.cos(a - .18), cy + (R0 + .01) * math.sin(a - .18), pz + 1.0), (cx + (R0 + .01) * math.cos(a + .18), cy + (R0 + .01) * math.sin(a + .18), pz + 1.0),
                    (cx + (R0 + .01) * math.cos(a + .18), cy + (R0 + .01) * math.sin(a + .18), pz + 2.2), (cx + (R0 + .01) * math.cos(a - .18), cy + (R0 + .01) * math.sin(a - .18), pz + 2.2)], C['glass'])
        b.cyl(cx, cy, pz + 2.7, R0 + .3, .3, C['trim'], n=16)
        rings_ = []
        for q in range(7):
            ph = math.pi / 2 * q / 6
            rings_.append([(cx + (R0 + .1) * math.cos(ph) * math.cos(2 * math.pi * k / 16), cy + (R0 + .1) * math.cos(ph) * math.sin(2 * math.pi * k / 16), pz + 3.0 + 2.4 * math.sin(ph)) for k in range(16)])
        for q in range(6):
            A_, B2 = rings_[q], rings_[q + 1]
            for k in range(16):
                b.poly([A_[k], A_[(k + 1) % 16], B2[(k + 1) % 16], B2[k]], C['dome'])
        b.cyl(cx, cy, pz + 5.3, .25, 1.0, C['trim'], n=8)


def mirror_x(ob, W):
    """左手转角：整体沿 x 镜像到 0..W，并翻转面朝向（不用负缩放，游戏里实例化也不出问题）。"""
    me = ob.data
    bm = bmesh.new(); bm.from_mesh(me)
    for vt in bm.verts:
        vt.co.x = W - vt.co.x
    bmesh.ops.reverse_faces(bm, faces=bm.faces[:])
    bm.to_mesh(me); bm.free()


def build(v):
    style, bays, floors, wall = v['style'], v['bays'], v['floors'], v['wall']
    rnd = random.Random(v['name'])
    W = bays * B
    trim = v.get('trim', '#f2ece0')
    C = {'wall': mcol(wall, STUCCO), 'trim': mcol(trim, STUCCO), 'reveal': mcol('#b3aa98', STUCCO), 'glass': mcol('#2c4640', GLASS), 'frame': mcol('#e6e1d6', GLASS),
         'col': mcol(v.get('colc', '#ddd6c8'), GRANITE), 'colb': mcol(v.get('colbc', '#b7afa1'), GRANITE), 'ceil': mcol('#e6dfd1', STUCCO), 'floor': mcol('#c9c5bc', GRANITE),
         'shopwall': mcol('#c9bfae', STUCCO), 'roof': mcol('#8f8a80', CONC), 'ac': mcol('#e9e7e1', GLASS), 'dark': mcol('#33373a', GLASS),
         'door': mcol('#5a4636', GLASS), 'metal': mcol('#6f7275', GLASS), 'steel': mcol('#c9ccd0', GLASS),
         'cloth1': mcol('#c44d3f', GLASS), 'cloth2': mcol('#3e6fb0', GLASS), 'cloth3': mcol('#e8e2cf', GLASS),
         'brick': mcol('#9c4430', BRICK), 'shut': mcol(v.get('shut', '#4e6b52'), GLASS), 'dome': mcol(v.get('domec', '#e9e5dc'), STUCCO)}
    b, g, s = Builder(), Builder(), Builder()
    gold = hexc('#ffc46b')
    # ---------- 底层：骑楼廊 ----------
    b.box(0, W, -.2, AD, 0, .15, C['floor'], skip=('bottom', 'back'))                 # 廊下地面（花岗岩）
    b.poly([(0, AD, GH - .8), (W, AD, GH - .8), (W, 0.6, GH - .8), (0, 0.6, GH - .8)], C['ceil'])   # 廊顶（朝下）
    b.box(0, W, -.12, .6, GH - .8, GH, C['wall'], skip=('top',))                      # 招牌横梁（游戏里在这里挂店招）
    b.box(-.02, W + .02, -.22, .6, GH - .12, GH, C['trim'], skip=('top',))            # 横梁上的线脚
    for k in range(bays + 1):                                                         # 方柱：花岗岩柱础、灰泥柱身、柱头
        x = min(max(k * B, .45), W - .45)
        b.box(x - .55, x + .55, -.15, .95, 0, .7, C['colb'], skip=('bottom',))
        b.box(x - .45, x + .45, -.05, .85, .7, GH - 1.15, C['col'], skip=('top', 'bottom'))
        b.box(x - .55, x + .55, -.15, .95, GH - 1.15, GH - .95, C['trim'], skip=('bottom',))
        b.box(x - .5, x + .5, -.1, .9, GH - .95, GH - .8, C['trim'], skip=('bottom',))
    if style == 'D':                                                                  # 拱券廊：两根柱子之间一道半圆拱
        for k in range(bays):
            x0 = min(max(k * B, .45), W - .45) + .45
            x1 = min(max((k + 1) * B, .45), W - .45) - .45
            sp = b.arch_panel(x0, x1, GH - .8, -.12, .6, C['wall'], C['ceil'])
            b.box((x0 + x1) / 2 - .2, (x0 + x1) / 2 + .2, -.2, -.12, GH - 1.15, GH - .8, C['trim'], skip=('back',))   # 拱心石
    for k in range(bays):                                                             # 廊里的店面：落地玻璃 + 窄石框（玻璃后面游戏里贴店内）
        gx0, gx1, gz0, gz1 = k * B + .4, (k + 1) * B - .4, .15, 3.9
        s.poly([(gx0, AD - .01, gz0), (gx1, AD - .01, gz0), (gx1, AD - .01, gz1), (gx0, AD - .01, gz1)], hexc('#fff2d8'))
        b.poly([(k * B, AD, 0), (gx0, AD, 0), (gx0, AD, GH - .8), (k * B, AD, GH - .8)], C['shopwall'])
        b.poly([(gx1, AD, 0), ((k + 1) * B, AD, 0), ((k + 1) * B, AD, GH - .8), (gx1, AD, GH - .8)], C['shopwall'])
        b.poly([(gx0, AD, gz1), (gx1, AD, gz1), (gx1, AD, GH - .8), (gx0, AD, GH - .8)], C['shopwall'])
        b.poly([(gx0, AD, 0), (gx1, AD, 0), (gx1, AD, gz0), (gx0, AD, gz0)], C['colb'])
        b.box(gx0 - .06, gx1 + .06, AD - .08, AD, gz1, gz1 + .08, C['frame'], skip=('back',))
        b.box(gx0 - .06, gx0, AD - .08, AD, gz0, gz1, C['frame'], skip=('back',))
        b.box(gx1, gx1 + .06, AD - .08, AD, gz0, gz1, C['frame'], skip=('back',))
    # ---------- 楼上 ----------
    top = GH + floors * FH
    pil = .3
    for f in range(floors):
        zf = GH + f * FH
        balcony_floor = (style == 'A' and f == 0) or (style == 'B' and f == 1) or (style == 'D' and f == floors - 1)
        for k in range(bays):
            bx0, bx1, cx = k * B, (k + 1) * B, k * B + B / 2
            ax0, ax1 = bx0 + pil, bx1 - pil
            door = balcony_floor and (k % 2 == (bays % 2 == 0 and 0 or 1) or bays <= 2)
            ww = {'C': 1.7, 'E': 2.1}.get(style, 1.5)
            zs, wh = (zf + .15, 2.75) if door else (zf + .9, {'C': 2.1, 'E': 2.3}.get(style, 2.25))
            arch = style in ('B', 'D') or (style == 'A' and f == floors - 1)
            ped = None if arch else ('tri' if (style == 'A' and f % 2 == 0) else 'seg')
            if style == 'C':
                ped = 'seg' if f == floors - 1 else None
            if style == 'E':
                ped = None
            zt = zs + wh
            shut = C['shut'] if (style in ('A', 'B', 'D') and not door and rnd.random() < .35) else None
            b.poly([(ax0, 0, zf), (cx - ww / 2, 0, zf), (cx - ww / 2, 0, zf + FH), (ax0, 0, zf + FH)], C['wall'])
            b.poly([(cx + ww / 2, 0, zf), (ax1, 0, zf), (ax1, 0, zf + FH), (cx + ww / 2, 0, zf + FH)], C['wall'])
            b.poly([(cx - ww / 2, 0, zf), (cx + ww / 2, 0, zf), (cx + ww / 2, 0, zs), (cx - ww / 2, 0, zs)], C['wall'])
            b.poly([(cx - ww / 2, 0, zt), (cx + ww / 2, 0, zt), (cx + ww / 2, 0, zf + FH), (cx - ww / 2, 0, zf + FH)], C['wall'])
            window(b, g, s, cx, zs, ww, wh, arch, C, ped, shut)
            if style == 'E' and f < floors - 1:                                         # 装饰艺术风：窗下一块深色窗间墙
                b.box(cx - ww / 2, cx + ww / 2, -.04, 0, zf + FH - .05, zf + FH + .85, C['reveal'], skip=('back',))
            if door:                                                                    # 挑出的宝瓶栏杆阳台
                y = -1.0
                b.box(bx0 + .35, bx1 - .35, y, 0, zf - .1, zf + .12, C['trim'])
                for q in range(3):
                    xq = bx0 + .7 + q * (B - 1.4) / 2
                    b.box(xq - .1, xq + .1, -.8, 0, zf - .55, zf - .1, C['trim'], skip=('back',))
                balustrade(b, bx0 + .45, bx1 - .45, y + .1, zf + .12, 1.0, C)
                balustrade(b, y + .1, -.05, bx0 + .45, zf + .12, 1.0, C, along='y')
                balustrade(b, y + .1, -.05, bx1 - .45, zf + .12, 1.0, C, along='y')
                if rnd.random() < .5:                                                   # 阳台上摆的花盆
                    for q in range(rnd.randint(1, 3)):
                        px = rnd.uniform(bx0 + .7, bx1 - .7)
                        b.box(px - .15, px + .15, -.75, -.45, zf + .12, zf + .4, C['brick'])
                        b.box(px - .22, px + .22, -.82, -.38, zf + .4, zf + .75, C['leaf'] if 'leaf' in C else mcol('#4f7a3a', GLASS))
            if style in ('C', 'E') and not door and rnd.random() < .6:                  # 窗边的空调外机
                ac_unit(b, cx + ww / 2 + .65, 0, zs - .75, C)
        if f > 0:                                                                       # 每层的腰线
            b.box(-.05, W + .05, -.22, 0, zf - .14, zf + .14, C['trim'], skip=('back',))
            g.box(-.05, W + .05, -.25, -.22, zf + .06, zf + .1, gold, skip=('back', 'bottom'))
    # 壁柱（开间分界），柱头；装饰艺术风的壁柱做成一直冲出女儿墙的竖鳍
    for k in range(bays + 1):
        x = min(max(k * B, pil), W - pil)
        if style == 'E':
            b.box(x - .22, x + .22, -.45, 0, GH, top + 2.2, C['trim'], skip=('back',))
            b.box(x - .14, x + .14, -.6, -.45, GH + 1, top + 1.6, C['trim'], skip=('back',))
        else:
            b.box(x - pil, x + pil, -.26, 0, GH, top, C['trim'] if style != 'C' else C['wall'], skip=('back',))
            b.box(x - pil - .08, x + pil + .08, -.34, 0, top - .45, top - .15, C['trim'], skip=('back',))
        g.box(x - pil - .01, x - pil + .03, -.3, -.26, GH + .2, top - .45, gold, skip=('back',))
        g.box(x + pil - .03, x + pil + .01, -.3, -.26, GH + .2, top - .45, gold, skip=('back',))
    # 檐口：三层叠出
    b.box(-.1, W + .1, -.3, 0, top - .15, top + .1, C['trim'], skip=('back',))
    b.box(-.2, W + .2, -.55, 0, top + .1, top + .35, C['trim'], skip=('back',))
    b.box(-.25, W + .25, -.7, 0, top + .35, top + .5, C['trim'], skip=('back',))
    for k in range(int(W / .6)):                                                        # 檐口下一排齿形饰（牙子）
        x = .3 + k * .6
        if x < W - .2:
            b.box(x - .12, x + .12, -.42, -.3, top - .32, top - .15, C['trim'], skip=('back',))
    g.box(-.25, W + .25, -.74, -.7, top + .38, top + .44, gold, skip=('back',))
    # 女儿墙
    pz = top + .5
    mid = bays // 2
    x0m, x1m = mid * B - (B / 2 if bays % 2 == 0 else 0), mid * B + (B / 2 if bays % 2 == 0 else B)
    if style in ('A', 'B', 'D'):
        for k in range(bays + 1):
            x = min(max(k * B, .35), W - .35)
            b.box(x - .35, x + .35, -.4, .2, pz, pz + 1.3, C['trim'])
            b.box(x - .42, x + .42, -.47, .27, pz + 1.3, pz + 1.45, C['trim'])
            b.box(x - .2, x + .2, -.32, .12, pz + 1.45, pz + 1.85, C['trim'])          # 柱顶小宝瓶
        for k in range(bays):
            balustrade(b, k * B + .35, (k + 1) * B - .35, -.1, pz, 1.2, C)
        if style == 'A':                                                               # 正中三角山花
            b.box(x0m, x1m, -.3, .2, pz, pz + 1.6, C['wall'])
            b.tri_prism(x0m - .2, x1m + .2, pz + 1.6, 1.3, -.4, .2, C['trim'])
            g.poly([(x0m - .2, -.44, pz + 1.62), ((x0m + x1m) / 2, -.44, pz + 2.92), ((x0m + x1m) / 2, -.44, pz + 2.98), (x0m - .26, -.44, pz + 1.62)], gold)
            g.poly([(x1m + .26, -.44, pz + 1.62), ((x0m + x1m) / 2, -.44, pz + 2.98), ((x0m + x1m) / 2, -.44, pz + 2.92), (x1m + .2, -.44, pz + 1.62)], gold)
        elif style == 'B':                                                             # 阶梯山花 + 圆形浮雕
            for q, (dx, h) in enumerate([(0, 1.5), (.6, 2.2), (1.2, 2.8)]):
                b.box(x0m + dx, x1m - dx, -.3 - q * .07, .2, pz, pz + h, C['wall'] if q < 2 else C['trim'])
                b.box(x0m + dx - .08, x1m - dx + .08, -.38 - q * .07, .2, pz + h - .02, pz + h + .14, C['trim'])
            ccx = (x0m + x1m) / 2
            for q in range(12):
                a0, a1 = 2 * math.pi * q / 12, 2 * math.pi * (q + 1) / 12
                b.poly([(ccx, -.52, pz + 1.7), (ccx + .55 * math.cos(a0), -.52, pz + 1.7 + .55 * math.sin(a0)), (ccx + .55 * math.cos(a1), -.52, pz + 1.7 + .55 * math.sin(a1))], C['trim'])
        else:                                                                          # D：弧形山花，中间一个圆窗、两侧卷涡
            ccx, hw = (x0m + x1m) / 2, (x1m - x0m) / 2 + .3
            n = 14
            arc = [(ccx - hw + 2 * hw * k / n, pz + 1.4 + 1.5 * math.sin(math.pi * k / n)) for k in range(n + 1)]
            for y, flip in ((-.32, False), (.2, True)):
                for k in range(n):
                    (ax, az), (bx_, bz) = arc[k], arc[k + 1]
                    q = [(ax, y, pz), (bx_, y, pz), (bx_, y, bz), (ax, y, az)]
                    b.poly(q[::-1] if flip else q, C['wall'])
            for k in range(n):
                (ax, az), (bx_, bz) = arc[k], arc[k + 1]
                b.poly([(ax, -.42, az), (bx_, -.42, bz), (bx_, .2, bz + .02), (ax, .2, az + .02)], C['trim'])
                b.poly([(ax, -.42, az - .16), (bx_, -.42, bz - .16), (bx_, -.42, bz), (ax, -.42, az)], C['trim'])
            for q in range(14):                                                        # 圆窗（深色）+ 一圈白框
                a0, a1 = 2 * math.pi * q / 14, 2 * math.pi * (q + 1) / 14
                b.poly([(ccx, -.36, pz + 1.75), (ccx + .42 * math.cos(a0), -.36, pz + 1.75 + .42 * math.sin(a0)), (ccx + .42 * math.cos(a1), -.36, pz + 1.75 + .42 * math.sin(a1))], C['glass'])
                b.poly([(ccx + .42 * math.cos(a0), -.4, pz + 1.75 + .42 * math.sin(a0)), (ccx + .58 * math.cos(a0), -.4, pz + 1.75 + .58 * math.sin(a0)),
                        (ccx + .58 * math.cos(a1), -.4, pz + 1.75 + .58 * math.sin(a1)), (ccx + .42 * math.cos(a1), -.4, pz + 1.75 + .42 * math.sin(a1))], C['trim'])
            for sx in (-1, 1):                                                         # 两侧卷涡（用几块叠出来）
                for q in range(4):
                    b.box(ccx + sx * (hw + .1 + q * .18) - .12, ccx + sx * (hw + .1 + q * .18) + .12, -.4, .1, pz + 1.0 - q * .22, pz + 1.3 - q * .2, C['trim'])
    elif style == 'E':                                                                 # 装饰艺术风：素女儿墙 + 正中阶梯塔 + 旗杆
        b.box(0, W, -.2, .2, pz, pz + 1.3, C['wall'])
        b.box(-.05, W + .05, -.3, .25, pz + 1.3, pz + 1.45, C['trim'])
        for q, (dx, h) in enumerate([(0, 2.6), (.5, 3.6), (1.0, 4.6)]):
            b.box(x0m + dx, x1m - dx, -.35 - q * .05, .2, pz, pz + h, C['wall'] if q != 1 else C['trim'])
        b.box((x0m + x1m) / 2 - 1.2, (x0m + x1m) / 2 + 1.2, -.52, -.5, pz + 1.2, pz + 2.2, C['reveal'])   # 正中的名牌（空白，不编字）
        b.box((x0m + x1m) / 2 - .04, (x0m + x1m) / 2 + .04, -.1, -.02, pz + 4.6, pz + 8.2, C['metal'])
    else:                                                                              # C：素面女儿墙 + 竖向线条
        b.box(0, W, -.2, .2, pz, pz + 1.1, C['wall'])
        for k in range(bays * 2 + 1):
            x = min(max(k * B / 2, .15), W - .15)
            b.box(x - .12, x + .12, -.3, -.2, pz, pz + 1.25, C['trim'], skip=('back',))
    # 屋顶、两侧山墙（隔壁楼高矮不一时露出来）
    b.poly([(0, .2, top + .45), (W, .2, top + .45), (W, D, top + .45), (0, D, top + .45)], C['roof'])
    roof_stuff(b, W, top, rnd, C)
    b.poly([(0, D, GH - .8), (0, 0, GH - .8), (0, 0, top + .45), (0, D, top + .45)], C['wall'])
    b.poly([(W, 0, GH - .8), (W, D, GH - .8), (W, D, top + .45), (W, 0, top + .45)], C['wall'])
    b.poly([(W, D, 0), (0, D, 0), (0, D, top + .45), (W, D, top + .45)], C['wall'])          # 后墙
    for f in range(floors):                                                                    # 后墙：带框的窗、空调、落水管
        for k in range(bays):
            zz, cx = GH + f * FH + 1.0, k * B + B / 2
            b.poly([(cx + .6, D + .01, zz), (cx - .6, D + .01, zz), (cx - .6, D + .01, zz + 1.6), (cx + .6, D + .01, zz + 1.6)], C['glass'])
            b.box(cx - .7, cx + .7, D, D + .08, zz - .1, zz, C['trim'], skip=('front',))
            b.box(cx - .7, cx + .7, D, D + .06, zz + 1.6, zz + 1.68, C['trim'], skip=('front',))
            if rnd.random() < .45:
                ac_unit(b, cx + 1.25, D, zz - .2, C, face=1)
    for x in (.35, W - .35):
        b.box(x - .07, x + .07, D, D + .14, 0, top + .45, C['metal'], skip=('front',))
    if v.get('corner'):
        corner_block(b, g, s, C, W, floors, top, v)
    b.poly([(0, D, 0), (0, AD, 0), (0, AD, GH - .8), (0, D, GH - .8)], C['shopwall'])
    b.poly([(W, AD, 0), (W, D, 0), (W, D, GH - .8), (W, AD, GH - .8)], C['shopwall'])
    return b.finish('body'), g.finish('glow'), s.finish('shop'), W, top


def _n(nt, t, **kw):
    n = nt.nodes.new(t)
    for k, v in kw.items():
        setattr(n, k, v)
    return n


def bake_body(ob, res, dirt=1.0):
    """烘焙：顶点色 × 按材质标记生成的纹理 × 环境光遮蔽 × 雨水流痕/墙根脏污 → 一张贴图。"""
    sc = bpy.context.scene
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active = ob
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.003)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new(ob.name + '_bake', res, res)
    mat = bpy.data.materials.new('bake')
    mat.use_nodes = True
    nt = mat.node_tree
    for n in list(nt.nodes):
        nt.nodes.remove(n)
    L = nt.links.new
    vc = _n(nt, 'ShaderNodeVertexColor', layer_name='Col')
    vm = _n(nt, 'ShaderNodeVertexColor', layer_name='Mat')
    sep = _n(nt, 'ShaderNodeSeparateColor'); L(vm.outputs['Color'], sep.inputs['Color'])
    mid = sep.outputs[0]
    # 坐标：u = x + y（立面沿街或沿进深都能用），v = z
    tc = _n(nt, 'ShaderNodeTexCoord')
    sx = _n(nt, 'ShaderNodeSeparateXYZ'); L(tc.outputs['Object'], sx.inputs['Vector'])
    uu = _n(nt, 'ShaderNodeMath', operation='ADD'); L(sx.outputs['X'], uu.inputs[0]); L(sx.outputs['Y'], uu.inputs[1])
    uv2 = _n(nt, 'ShaderNodeCombineXYZ'); L(uu.outputs[0], uv2.inputs['X']); L(sx.outputs['Z'], uv2.inputs['Y'])

    def weight(m):
        """材质标记 == m 时为 1，否则 0。"""
        a = _n(nt, 'ShaderNodeMath', operation='SUBTRACT'); L(mid, a.inputs[0]); a.inputs[1].default_value = m
        b_ = _n(nt, 'ShaderNodeMath', operation='ABSOLUTE'); L(a.outputs[0], b_.inputs[0])
        c = _n(nt, 'ShaderNodeMath', operation='LESS_THAN'); L(b_.outputs[0], c.inputs[0]); c.inputs[1].default_value = .05
        return c.outputs[0]

    def mul(a, bsock=None, bval=None):
        m = _n(nt, 'ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY'); m.inputs['Factor'].default_value = 1
        L(a, m.inputs['A'])
        if bsock is not None:
            L(bsock, m.inputs['B'])
        else:
            m.inputs['B'].default_value = bval
        return m.outputs['Result']

    def mix(fac, a, b_):
        m = _n(nt, 'ShaderNodeMix', data_type='RGBA'); L(fac, m.inputs['Factor']); L(a, m.inputs['A']); L(b_, m.inputs['B'])
        return m.outputs['Result']

    def noise(scale, vec=None, detail=3.0, lo=.9, hi=1.06):
        nz = _n(nt, 'ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = detail
        if vec is not None:
            L(vec, nz.inputs['Vector'])
        else:
            L(tc.outputs['Object'], nz.inputs['Vector'])
        mr = _n(nt, 'ShaderNodeMapRange'); L(nz.outputs['Fac'], mr.inputs['Value']); mr.inputs['To Min'].default_value = lo; mr.inputs['To Max'].default_value = hi
        return mr.outputs['Result']

    col = vc.outputs['Color']
    # 灰泥：细颗粒 + 大片色差
    st = mul(mul(col, noise(9, detail=6, lo=.95, hi=1.04)), noise(.35, lo=.93, hi=1.04))
    # 花岗岩砌块：一块块深浅不一，缝是暗的
    br = _n(nt, 'ShaderNodeTexBrick'); L(uv2.outputs[0], br.inputs['Vector'])
    br.inputs['Scale'].default_value = 1; br.inputs['Brick Width'].default_value = .9; br.inputs['Row Height'].default_value = .42
    br.inputs['Mortar Size'].default_value = .012; br.inputs['Color1'].default_value = (1, 1, 1, 1); br.inputs['Color2'].default_value = (.82, .81, .79, 1)
    br.inputs['Mortar'].default_value = (.55, .54, .52, 1)
    gr = mul(mul(col, br.outputs['Color']), noise(14, detail=8, lo=.86, hi=1.06))
    # 红砖
    rb = _n(nt, 'ShaderNodeTexBrick'); L(uv2.outputs[0], rb.inputs['Vector'])
    rb.inputs['Scale'].default_value = 1; rb.inputs['Brick Width'].default_value = .24; rb.inputs['Row Height'].default_value = .065
    rb.inputs['Mortar Size'].default_value = .008; rb.inputs['Color1'].default_value = hexc('#a44a32'); rb.inputs['Color2'].default_value = hexc('#7f3424')
    rb.inputs['Mortar'].default_value = hexc('#cdbfab')
    bk = mul(rb.outputs['Color'], noise(6, lo=.85, hi=1.08))
    # 瓦屋面：顺着一个方向一垄一垄
    wv = _n(nt, 'ShaderNodeTexWave', wave_type='BANDS'); L(tc.outputs['Object'], wv.inputs['Vector']); wv.inputs['Scale'].default_value = 1.6
    wr = _n(nt, 'ShaderNodeMapRange'); L(wv.outputs['Fac'], wr.inputs['Value']); wr.inputs['To Min'].default_value = .72; wr.inputs['To Max'].default_value = 1.05
    tl = mul(mul(col, wr.outputs['Result']), noise(3, lo=.8, hi=1.08))
    # 水泥屋面：一块块深浅 + 水渍
    cc = mul(col, noise(1.2, detail=5, lo=.7, hi=1.08))
    c1 = mix(weight(GRANITE), st, gr)
    c2 = mix(weight(BRICK), c1, bk)
    c3 = mix(weight(TILE), c2, tl)
    c4 = mix(weight(CONC), c3, cc)
    c5 = mix(weight(GLASS), c4, col)
    # 环境光遮蔽
    ao = _n(nt, 'ShaderNodeAmbientOcclusion'); ao.samples = 16; ao.inputs['Distance'].default_value = 1.6
    amr = _n(nt, 'ShaderNodeMapRange'); L(ao.outputs['AO'], amr.inputs['Value']); amr.inputs['To Min'].default_value = .3
    # 雨水流痕：竖着拉长的噪声（z 方向缩得很扁）
    mp = _n(nt, 'ShaderNodeMapping'); L(tc.outputs['Object'], mp.inputs['Vector']); mp.inputs['Scale'].default_value = (5, 5, .25)
    streak = noise(1.0, vec=mp.outputs['Vector'], detail=2, lo=0, hi=1)
    sm = _n(nt, 'ShaderNodeMapRange', interpolation_type='SMOOTHSTEP'); L(streak, sm.inputs['Value']); sm.inputs['From Min'].default_value = .5; sm.inputs['From Max'].default_value = .75
    sm.inputs['To Min'].default_value = 1; sm.inputs['To Max'].default_value = 1 - .2 * dirt
    # 墙根脏污：离地 2.5 米以内越来越暗
    gm = _n(nt, 'ShaderNodeMapRange'); L(sx.outputs['Z'], gm.inputs['Value']); gm.inputs['From Min'].default_value = 0; gm.inputs['From Max'].default_value = 2.5
    gm.inputs['To Min'].default_value = 1 - .16 * dirt; gm.inputs['To Max'].default_value = 1
    dd = _n(nt, 'ShaderNodeMath', operation='MULTIPLY'); L(sm.outputs['Result'], dd.inputs[0]); L(gm.outputs['Result'], dd.inputs[1])
    # 玻璃、金属不加脏
    dg = _n(nt, 'ShaderNodeMix', data_type='FLOAT'); L(weight(GLASS), dg.inputs['Factor']); L(dd.outputs[0], dg.inputs['A']); dg.inputs['B'].default_value = 1
    dc = _n(nt, 'ShaderNodeCombineColor'); L(dg.outputs['Result'], dc.inputs[0]); L(dg.outputs['Result'], dc.inputs[1]); L(dg.outputs['Result'], dc.inputs[2])
    out_c = mul(mul(c5, amr.outputs['Result']), dc.outputs['Color'])
    em = _n(nt, 'ShaderNodeEmission'); L(out_c, em.inputs['Color'])
    out = _n(nt, 'ShaderNodeOutputMaterial'); L(em.outputs['Emission'], out.inputs['Surface'])
    tex = _n(nt, 'ShaderNodeTexImage'); tex.image = img
    nt.nodes.active = tex
    ob.data.materials.clear(); ob.data.materials.append(mat)
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 24
    sc.cycles.use_denoising = False
    sc.render.bake.margin = 6
    bpy.ops.object.bake(type='EMIT')
    img.filepath_raw = os.path.join(OUT, ob.name + '.png'); img.file_format = 'PNG'
    mat2 = bpy.data.materials.new('qilou_body')
    mat2.use_nodes = True
    bsdf = mat2.node_tree.nodes['Principled BSDF']
    t2 = mat2.node_tree.nodes.new('ShaderNodeTexImage'); t2.image = img
    mat2.node_tree.links.new(t2.outputs['Color'], bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value = .85
    ob.data.materials.clear(); ob.data.materials.append(mat2)
    for nm in ('Col', 'Mat'):
        if nm in ob.data.color_attributes:
            ob.data.color_attributes.remove(ob.data.color_attributes[nm])


def emissive(ob, name, color):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    bs = m.node_tree.nodes['Principled BSDF']
    bs.inputs['Base Color'].default_value = color
    bs.inputs['Emission Color'].default_value = color
    bs.inputs['Emission Strength'].default_value = 1
    ob.data.materials.clear(); ob.data.materials.append(m)
    for nm in ('Col', 'Mat'):
        if nm in ob.data.color_attributes:
            ob.data.color_attributes.remove(ob.data.color_attributes[nm])


# 墙色照中山路实景（维基共享资源上的街景照片，2019–2021 年）：白、象牙白、灰米色、浅灰石材为主（蔡高公司、华侨银行、中兴银行是灰石色，
# 永安堂是奶黄配白线脚），浅粉的很少；骑楼方柱和墙同色（米白、灰白），柱础稍深；楼上多是浅色反光玻璃
VARIANTS = [
    {'name': 'qilou_a3', 'style': 'A', 'bays': 3, 'floors': 3, 'wall': '#efe8d8'},
    {'name': 'qilou_a4', 'style': 'A', 'bays': 4, 'floors': 4, 'wall': '#f0dcd0', 'shut': '#5e7a62'},
    {'name': 'qilou_a2', 'style': 'A', 'bays': 2, 'floors': 4, 'wall': '#ebe6da'},
    {'name': 'qilou_b3', 'style': 'B', 'bays': 3, 'floors': 4, 'wall': '#e8d8aa', 'trim': '#f7f3ea'},
    {'name': 'qilou_b2', 'style': 'B', 'bays': 2, 'floors': 3, 'wall': '#e9e0d2', 'shut': '#4f6f63'},
    {'name': 'qilou_b4', 'style': 'B', 'bays': 4, 'floors': 3, 'wall': '#d9d1c1', 'colc': '#d2cabb'},
    {'name': 'qilou_c3', 'style': 'C', 'bays': 3, 'floors': 5, 'wall': '#cec7b9', 'trim': '#e4dfd4', 'colc': '#c9c2b4'},
    {'name': 'qilou_c2', 'style': 'C', 'bays': 2, 'floors': 4, 'wall': '#e0e2db', 'trim': '#f0f0ea'},
    {'name': 'qilou_d3', 'style': 'D', 'bays': 3, 'floors': 3, 'wall': '#eee2c8'},
    {'name': 'qilou_d2', 'style': 'D', 'bays': 2, 'floors': 3, 'wall': '#eed8cc', 'shut': '#5e7a62'},
    {'name': 'qilou_e3', 'style': 'E', 'bays': 3, 'floors': 4, 'wall': '#e7e0d3', 'trim': '#f1ece2'},
    {'name': 'qilou_e2', 'style': 'E', 'bays': 2, 'floors': 5, 'wall': '#ebe0cf', 'trim': '#f3ede3'},
    {'name': 'qilou_f3', 'style': 'C', 'bays': 3, 'floors': 4, 'wall': '#c4beb2', 'trim': '#dcd7cd', 'colc': '#bfb9ad', 'colbc': '#a39d92'},   # 华侨银行、中兴银行那种浅灰石材
    {'name': 'qilou_f4', 'style': 'A', 'bays': 4, 'floors': 4, 'wall': '#d3cab8', 'trim': '#efe9dd', 'colc': '#cfc6b4'},                          # 蔡高公司那种灰米色
    {'name': 'qilou_g3', 'style': 'B', 'bays': 3, 'floors': 4, 'wall': '#f1eee8', 'trim': '#fbfaf7', 'colc': '#ebe7df'},                          # 白色（新新百货、天仙旅社）
    # 路口的圆弧转角楼（R：转角在楼的右手边，L：左手边）
    {'name': 'qilou_kr2', 'style': 'B', 'bays': 2, 'floors': 4, 'wall': '#f1eee8', 'trim': '#fbfaf7', 'colc': '#ebe7df', 'corner': 'R', 'dome': True},
    {'name': 'qilou_kl2', 'style': 'B', 'bays': 2, 'floors': 4, 'wall': '#f1eee8', 'trim': '#fbfaf7', 'colc': '#ebe7df', 'corner': 'L', 'dome': True},
    {'name': 'qilou_kr3', 'style': 'C', 'bays': 3, 'floors': 4, 'wall': '#d3cab8', 'trim': '#efe9dd', 'colc': '#cfc6b4', 'corner': 'R'},
    {'name': 'qilou_kl3', 'style': 'C', 'bays': 3, 'floors': 4, 'wall': '#d3cab8', 'trim': '#efe9dd', 'colc': '#cfc6b4', 'corner': 'L'},
    {'name': 'qilou_kr1', 'style': 'A', 'bays': 1, 'floors': 3, 'wall': '#e8d8aa', 'trim': '#f7f3ea', 'corner': 'R'},
    {'name': 'qilou_kl1', 'style': 'A', 'bays': 1, 'floors': 3, 'wall': '#e8d8aa', 'trim': '#f7f3ea', 'corner': 'L'},
]


def gpu():
    pass


if __name__ == "__main__":
    try:
        pr = bpy.context.preferences.addons['cycles'].preferences
        for dt in ('OPTIX', 'CUDA'):
            try:
                pr.compute_device_type = dt
                pr.get_devices()
                if any(d.type == dt for d in pr.devices):
                    for d in pr.devices:
                        d.use = d.type == dt
                    bpy.context.scene.cycles.device = 'GPU'
                    print('烘焙设备', dt)
                    break
            except Exception:
                pass
    except Exception as e:
        print('用 CPU 烘焙', e)

    kit = json.load(open(os.path.join(OUT, 'kit.json'))) if os.path.exists(os.path.join(OUT, 'kit.json')) else {}
    for v in VARIANTS:
        if ONLY and v['name'] not in ONLY:
            continue
        for ob in list(bpy.data.objects):
            bpy.data.objects.remove(ob)
        body, glow, shop, W, top = build(v)
        body.name, glow.name, shop.name = 'body', 'glow', 'shop'
        Wt = W + (RC if v.get('corner') else 0)
        if v.get('corner') == 'L':
            for ob in (body, glow, shop):
                mirror_x(ob, Wt)
        bake_body(body, 2048 if v['bays'] >= 3 else 1536)
        emissive(glow, 'qilou_glow', hexc('#ffc46b'))
        emissive(shop, 'qilou_shop', hexc('#fff2d8'))
        bpy.ops.object.select_all(action='DESELECT')
        for ob in (body, glow, shop):
            ob.select_set(True)
        path = os.path.join(OUT, v['name'] + '.glb')
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='JPEG', export_yup=True)
        kit[v['name']] = {'w': Wt, 'd': D, 'h': round(top + 3 + (6 if v.get('dome') else 0), 2), 'bays': v['bays'], 'bay': B, 'fascia': [GH - .8, GH], 'arcade': AD, 'style': v['style'],
                          'floors': v['floors'], 'top': round(top, 2)}
        if v.get('corner'):
            kit[v['name']].update({'corner': v['corner'], 'cr': RC, 'x0': RC if v['corner'] == 'L' else 0})
        print('导出', v['name'], round(os.path.getsize(path) / 1e6, 2), 'MB')
    json.dump(kit, open(os.path.join(OUT, 'kit.json'), 'w'), indent=1)

"""厦门大学的几栋楼（Blender 脚本），第三版，照维基共享资源上的开放授权实景照片做：
  - 颂恩楼（嘉庚主楼，芙蓉湖北岸）：白色瘦高塔楼；正面两侧是开小窗的白色实墙，中间一道青绿玻璃幕墙、顶上收成大拱窗；
    塔顶一层四角各一座小角楼（深色尖顶），最上面一个出挑的红瓦四坡顶和一根旗杆；底座两层，一道暗红砖带，正中青绿色拱门。
  - 嘉庚楼（主楼两侧）：白墙五层；两头是暗红砖的角楼，比屋檐高一层、顶上阶梯山墙；中间橙红瓦四坡顶；顶层青绿玻璃拱窗。
  - 南安楼式（上弦场四周）：黄褐色花岗岩砌块墙，红砖隅石（红白相间），双坡屋顶，山墙朝外、山尖一个小拱窗，四层。
  - 建南大会堂：米黄石墙；中间四层、两侧三层、两端两层逐级降低；正面六根两层高的圆柱柱廊，上面栏杆阳台，正中拱门两旁圆窗；
    屋顶是深灰瓦、屋角高高翘起的闽南大屋顶，中间重檐，屋脊两端燕尾卷起。
用法：blender -b --factory-startup -P tools/blender/jiageng.py -- assets/xmu [songen wing wingjn jiannan]
复用 qilou.py 里的构件（窗、栏杆、拱券、带材质标记的烘焙）。正面朝 -Y（导出后朝 +Z）。
"""
import bpy, math, os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location('qilou', os.path.join(HERE, 'qilou.py'))
Q = importlib.util.module_from_spec(spec)
spec.loader.exec_module(Q)
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/xmu')
ONLY = set(argv[1:])
os.makedirs(OUT, exist_ok=True)
Q.OUT = OUT
mc = Q.mcol


def pal(wall, wm, trim, stone, glass, brick, roof, ridge, soffit, door, reveal):
    return {'wall': mc(wall, wm), 'trim': mc(trim, Q.STUCCO), 'stone': mc(stone, Q.GRANITE), 'glass': mc(glass, Q.GLASS), 'frame': mc('#f2efe7', Q.GLASS),
            'reveal': mc(reveal, Q.STUCCO), 'brick': mc(brick, Q.BRICK), 'roof': mc(roof, Q.TILE), 'ridge': mc(ridge, Q.STUCCO), 'soffit': mc(soffit, Q.STUCCO),
            'door': mc(door, Q.GLASS), 'ceil': mc('#e9e4da', Q.STUCCO), 'dark': mc('#3d4646', Q.GLASS), 'white': mc('#f4f2ec', Q.STUCCO)}


# 颂恩楼、嘉庚楼：白墙、青绿玻璃、暗红砖、橙红瓦
CW0 = pal('#f0eee8', Q.STUCCO, '#fbfaf6', '#c8c4ba', '#2f5d5a', '#8a3026', '#cf5f3a', '#b9502f', '#6b3a2a', '#2f6a5f', '#c9c4b8')
CW = dict(CW0, cw=mc('#4f8d86', Q.GLASS))   # 颂恩楼幕墙：照片里是偏亮的青绿玻璃
# 南安楼式：黄褐花岗岩、红砖隅石、红褐瓦
CN = pal('#ccb895', Q.GRANITE, '#e4d9c3', '#a99777', '#2b3638', '#a2452f', '#a04a36', '#8c3f2e', '#5a3a2a', '#4a3326', '#ad9c7f')
# 建南大会堂：米黄石墙、深灰瓦
CJ = pal('#e3d2ae', Q.GRANITE, '#efe4cb', '#b9a98b', '#283536', '#9a4a33', '#4f5551', '#5d625e', '#3e3b35', '#4a3326', '#b3a58a')


class Frame:
    """在一面墙的局部坐标里建东西：x 沿墙、-y 朝外、z 向上。"""
    def __init__(self, b, ox, oy, ang):
        self.b, self.ox, self.oy, self.c, self.s = b, ox, oy, math.cos(math.radians(ang)), math.sin(math.radians(ang))

    def T(self, p):
        x, y, z = p
        return (self.ox + x * self.c - y * self.s, self.oy + x * self.s + y * self.c, z)

    def poly(self, pts, c):
        return self.b.poly([self.T(p) for p in pts], c)

    box = Q.Builder.box
    tri_prism = Q.Builder.tri_prism
    cyl = Q.Builder.cyl
    arch_panel = Q.Builder.arch_panel


def both(b, pts, c, eps=.003):
    """朝向拿不准的面：正反各建一次（游戏里是单面材质）。两片各沿自己的法线错开几毫米——
    重合的两片面烘焙环境光遮蔽时会互相挡住、整片发黑。"""
    P = [tuple(p) for p in pts]
    if hasattr(b, 'T'):
        P = [b.T(p) for p in P]
        bb = b.b
    else:
        bb = b
    nx = ny = nz = 0.0
    for i in range(len(P)):
        (x0, y0, z0), (x1, y1, z1) = P[i], P[(i + 1) % len(P)]
        nx += (y0 - y1) * (z0 + z1); ny += (z0 - z1) * (x0 + x1); nz += (x0 - x1) * (y0 + y1)
    l = math.sqrt(nx * nx + ny * ny + nz * nz) or 1
    nx, ny, nz = nx / l * eps, ny / l * eps, nz / l * eps
    bb.poly([(x + nx, y + ny, z + nz) for x, y, z in P], c)
    bb.poly([(x - nx, y - ny, z - nz) for x, y, z in P][::-1], c)


def faces(b, x0, x1, y0, y1):
    """盒子四面墙：(Frame, 墙长, 哪面)。"""
    return [(Frame(b, x0, y0, 0), x1 - x0, 'front'), (Frame(b, x1, y0, 90), y1 - y0, 'right'),
            (Frame(b, x1, y1, 180), x1 - x0, 'back'), (Frame(b, x0, y1, 270), y1 - y0, 'left')]


def wall_windows(F, L, z0, floors, fh, bay, P, ww=1.4, wh=2.0, arch=False, top_arch=False, ped=None, quoin=True, x0=0.0):
    """一面墙按开间开窗（窗框、窗台、窗楣），每层一道腰线；quoin=True 墙角砌红砖隅石（一长一短交错）。"""
    n = max(1, int(L / bay))
    bw = L / n
    for f in range(floors):
        zf = z0 + f * fh
        zs = zf + (fh - wh) * .55
        a_ = arch or (top_arch and f == floors - 1)
        for k in range(n):
            cx = x0 + (k + .5) * bw
            a0, a1 = x0 + k * bw, x0 + (k + 1) * bw
            F.poly([(a0, 0, zf), (cx - ww / 2, 0, zf), (cx - ww / 2, 0, zf + fh), (a0, 0, zf + fh)], P['wall'])
            F.poly([(cx + ww / 2, 0, zf), (a1, 0, zf), (a1, 0, zf + fh), (cx + ww / 2, 0, zf + fh)], P['wall'])
            F.poly([(cx - ww / 2, 0, zf), (cx + ww / 2, 0, zf), (cx + ww / 2, 0, zs), (cx - ww / 2, 0, zs)], P['wall'])
            F.poly([(cx - ww / 2, 0, zs + wh), (cx + ww / 2, 0, zs + wh), (cx + ww / 2, 0, zf + fh), (cx - ww / 2, 0, zf + fh)], P['wall'])
            Q.window(F, None, None, cx, zs, ww, wh, a_, P, ped if not a_ else None)
        if f > 0:
            F.box(x0 - .1, x0 + L + .1, -.14, 0, zf - .1, zf + .1, P['trim'], skip=('back',))
    z1 = z0 + floors * fh
    if quoin:
        for a in (x0, x0 + L):
            q = 0
            zz = z0
            while zz < z1 - .05:
                w = .9 if q % 2 == 0 else .55
                F.box(a - w / 2, a + w / 2, -.06, 0, zz, min(z1, zz + .42), P['brick'], skip=('back',))
                zz += .42
                q += 1
    return z1


def curved_hip(b, x0, x1, y0, y1, z, h, over, lift, P, ridge=.35, tail=False, N=20):
    """屋角翘起的四坡屋顶：檐口每条边分成 N 段，越靠角抬得越高（lift）；檐下有檐底和封檐板；屋脊可做燕尾。"""
    X0, X1, Y0, Y1 = x0 - over, x1 + over, y0 - over, y1 + over
    swap = (Y1 - Y0) > (X1 - X0)
    w, d = (Y1 - Y0, X1 - X0) if swap else (X1 - X0, Y1 - Y0)
    if not swap:
        r0, r1, rc = X0 + d * ridge, X1 - d * ridge, (Y0 + Y1) / 2
        R = lambda px, py: (min(max(px, r0), r1), rc, z + h)
    else:
        r0, r1, rc = Y0 + d * ridge, Y1 - d * ridge, (X0 + X1) / 2
        R = lambda px, py: (rc, min(max(py, r0), r1), z + h)
    edges = [((X0, Y0), (X1, Y0)), ((X1, Y0), (X1, Y1)), ((X1, Y1), (X0, Y1)), ((X0, Y1), (X0, Y0))]
    wall = lambda px, py: (min(max(px, x0), x1), min(max(py, y0), y1))
    for (ax, ay), (bx, by) in edges:
        pts = []
        for i in range(N + 1):
            t = i / N
            px, py = ax + (bx - ax) * t, ay + (by - ay) * t
            pts.append((px, py, z + lift * abs(2 * t - 1) ** 3))
        for i in range(N):
            p0, p1 = pts[i], pts[i + 1]
            q0, q1 = R(p0[0], p0[1]), R(p1[0], p1[1])
            if abs(q0[0] - q1[0]) + abs(q0[1] - q1[1]) < 1e-6:
                b.poly([p0, p1, q0], P['roof'])
            else:
                b.poly([p0, p1, q1, q0], P['roof'])
            d0, d1 = (p0[0], p0[1], p0[2] - .32), (p1[0], p1[1], p1[2] - .32)
            b.poly([d0, d1, p1, p0], P['ridge'])                                        # 封檐板
            w0, w1 = wall(p0[0], p0[1]), wall(p1[0], p1[1])
            b.poly([d0, (w0[0], w0[1], z - .3), (w1[0], w1[1], z - .3), d1], P['soffit'])   # 檐底
    # 屋脊
    if not swap:
        A, Bp = (r0, rc), (r1, rc)
    else:
        A, Bp = (rc, r0), (rc, r1)
    if tail:
        swallowtail(b, r0, r1, rc, z + h - .2, P, along='y' if swap else 'x')
    else:
        if not swap:
            b.box(r0 - .2, r1 + .2, rc - .22, rc + .22, z + h - .15, z + h + .3, P['ridge'])
        else:
            b.box(rc - .22, rc + .22, r0 - .2, r1 + .2, z + h - .15, z + h + .3, P['ridge'])
    # 四条垂脊：从翘起的檐角到屋脊两头，一节节小方块
    for (cx_, cy_) in ((X0, Y0), (X1, Y0), (X1, Y1), (X0, Y1)):
        tx, ty, tz = R(cx_, cy_)
        n_ = 24
        for k in range(n_):
            t = (k + .5) / n_
            px, py = cx_ + (tx - cx_) * t, cy_ + (ty - cy_) * t
            pz = (z + lift) + (tz - z - lift) * t
            seg = math.hypot(tx - cx_, ty - cy_) / n_ * .75 + .05
            b.box(px - seg, px + seg, py - seg, py + seg, pz - .02, pz + .18, P['ridge'])


def swallowtail(b, xa, xb, y, z, P, h=.6, along='x'):
    """燕尾脊：屋脊两头一节节往外伸、往上翘，尾巴分两叉。"""
    col = P['ridge']
    Pm = (lambda u, v, zz: (u, v, zz)) if along == 'x' else (lambda u, v, zz: (v, u, zz))

    def bx(u0, u1, v0, v1, z0, z1):
        p0, p1 = Pm(u0, v0, z0), Pm(u1, v1, z1)
        b.box(min(p0[0], p1[0]), max(p0[0], p1[0]), min(p0[1], p1[1]), max(p0[1], p1[1]), z0, z1, col)
    bx(xa, xb, y - .3, y + .3, z, z + h)
    N, LEN, LIFT = 10, 2.2, 1.6
    for sgn, x0 in ((-1, xa), (1, xb)):
        for i in range(N):
            t = (i + 1) / N
            u = x0 + sgn * (t - 1 / N) * LEN
            lift = LIFT * t * t
            w = .3 * (1 - .35 * t)
            bx(min(u, u + sgn * (LEN / N + .08)), max(u, u + sgn * (LEN / N + .08)), y - w, y + w, z + lift * .85, z + lift + h * (1 - .25 * t))
        ut = x0 + sgn * LEN
        for side in (-1, 1):
            for q in range(3):
                uq = ut + sgn * q * .14
                bx(min(uq, uq + sgn * .2), max(uq, uq + sgn * .2), y + side * (.1 + q * .09) - .07, y + side * (.1 + q * .09) + .07,
                   z + LIFT + h * .5 + q * .12, z + LIFT + h * .85 + q * .16)


def gable_roof(b, x0, x1, y0, y1, z, h, over, P):
    """双坡屋顶（屋脊沿 x），两头山墙是墙身材料的三角，山尖开一个小拱窗。"""
    X0, X1, Y0, Y1, yc = x0 - .4, x1 + .4, y0 - over, y1 + over, (y0 + y1) / 2
    b.poly([(X0, Y0, z), (X1, Y0, z), (X1, yc, z + h), (X0, yc, z + h)], P['roof'])
    b.poly([(X1, Y1, z), (X0, Y1, z), (X0, yc, z + h), (X1, yc, z + h)], P['roof'])
    b.poly([(X0, Y0, z - .25), (X1, Y0, z - .25), (X1, Y0, z), (X0, Y0, z)], P['ridge'])
    b.poly([(X1, Y1, z - .25), (X0, Y1, z - .25), (X0, Y1, z), (X1, Y1, z)], P['ridge'])
    b.box(X0, X1, yc - .2, yc + .2, z + h - .1, z + h + .25, P['ridge'])
    hh = h * (y1 - y0) / (Y1 - Y0)
    for xs, flip in ((x0, True), (x1, False)):
        tri = [(xs, y0, z), (xs, y1, z), (xs, yc, z + hh)]
        b.poly(tri[::-1] if flip else tri, P['wall'])
        b.box(xs - .12 if flip else xs, xs if flip else xs + .12, y0 - .3, y1 + .3, z - .2, z, P['trim'])
        # 山尖小拱窗
        r, zc = .6, z + hh * .45
        arc = [(yc + r * math.cos(math.pi * k / 10), zc + r * math.sin(math.pi * k / 10)) for k in range(11)]
        pts = [(xs + (-.02 if flip else .02), yy, zz) for yy, zz in [(yc + r, zc - .9), (yc - r, zc - .9)] + arc[::-1]]
        both(b, pts, P['glass'])


def songen():
    b = Q.Builder()
    P = CW
    W, Dp = 30, 24
    # ---- 底座两层：白墙 + 暗红砖带 + 正中青绿拱门 ----
    PW, PD = W + 22, Dp + 10
    for F, L, side in faces(b, -PW / 2, PW / 2, -PD / 2, PD / 2):
        wall_windows(F, L, 0, 2, 4.2, 4.2, P, ww=1.8, wh=2.6, quoin=False)
        F.box(-.2, L + .2, -.2, 0, 7.3, 8.9, P['brick'], skip=('back',))
        F.box(-.3, L + .3, -.35, 0, 8.9, 9.3, P['trim'], skip=('back',))
    F = Frame(b, -PW / 2, -PD / 2, 0)
    cx = PW / 2
    arc = [(cx + 3.6 * math.cos(math.pi * k / 14), 3.4 + 3.6 * math.sin(math.pi * k / 14)) for k in range(15)]
    F.box(cx - 5.2, cx + 5.2, -.6, 0, 0, 8.2, P['brick'], skip=('back',))
    F.poly([(cx - 3.6, -.62, 0), (cx + 3.6, -.62, 0)] + [(x, -.62, z) for x, z in arc], P['door'])
    b.box(-PW / 2 - .3, PW / 2 + .3, -PD / 2 - .3, PD / 2 + .3, 9.3, 9.5, P['trim'])
    # ---- 塔身 19 层 ----
    z0, fh, fl = 9.5, 3.55, 19
    ztop = z0 + fl * fh
    for F, L, side in faces(b, -W / 2, W / 2, -Dp / 2, Dp / 2):
        gw = 12 if side in ('front', 'back') else 6            # 中间玻璃幕墙宽
        s0, s1 = (L - gw) / 2, (L + gw) / 2
        # 两侧实墙：每层每边两扇小窗
        for (a0, a1) in ((0, s0), (s1, L)):
            sub = Frame(b, *F.T((a0, 0, 0))[:2], math.degrees(math.atan2(F.s, F.c)))
            wall_windows(sub, a1 - a0, z0, fl, fh, (a1 - a0) / 2, P, ww=1.2, wh=1.7, quoin=False)
        # 幕墙：退进 .8 米，青绿玻璃 + 白色竖梃横档；顶上一个大半圆拱
        sp = ztop - gw / 2 - 1.2
        F.poly([(s0, .8, z0), (s1, .8, z0), (s1, .8, sp), (s0, .8, sp)], P['cw'])
        arc = [((s0 + s1) / 2 + gw / 2 * math.cos(math.pi * k / 16), sp + gw / 2 * math.sin(math.pi * k / 16)) for k in range(17)]
        F.poly([(s1, .8, sp)] + [(x, .8, zz) for x, zz in arc[1:-1]] + [(s0, .8, sp)], P['cw'])
        for k in range(16):                                    # 拱上方两角的墙
            (ax, az), (bx_, bz) = arc[k], arc[k + 1]
            corner = (s1, 0, ztop) if ax > (s0 + s1) / 2 else (s0, 0, ztop)
            both(F, [corner, (bx_, 0, bz), (ax, 0, az)], P['wall'])
            both(F, [(ax, 0, az), (bx_, 0, bz), (bx_, .8, bz), (ax, .8, az)], P['reveal'])
        both(F, [(s0, 0, sp), (s0, .8, sp), (s0, .8, z0), (s0, 0, z0)], P['reveal'])
        both(F, [(s1, .8, sp), (s1, 0, sp), (s1, 0, z0), (s1, .8, z0)], P['reveal'])
        for k in range(1, int(gw / 1.5)):                       # 竖梃
            x = s0 + k * gw / int(gw / 1.5)
            F.box(x - .07, x + .07, .66, .8, z0, sp + math.sqrt(max(0, (gw / 2) ** 2 - (x - (s0 + s1) / 2) ** 2)) - .1, P['frame'], skip=('back',))
        for f in range(fl):                                     # 横档（每层）
            F.box(s0, s1, .66, .8, z0 + f * fh - .08, z0 + f * fh + .08, P['frame'], skip=('back',))
        F.box(-.4, L + .4, -.6, 0, ztop, ztop + .9, P['trim'], skip=('back',))   # 塔身顶檐口
    # ---- 塔顶一层：四角小角楼 + 中间退进的一层 + 红瓦四坡顶 ----
    zc = ztop + .9
    for F, L, side in faces(b, -W / 2 + 1.5, W / 2 - 1.5, -Dp / 2 + 1.5, Dp / 2 - 1.5):
        wall_windows(F, L, zc, 2, 3.6, 3.4, P, ww=1.4, wh=2.4, top_arch=True, quoin=False)
    for sx in (-1, 1):
        for sy in (-1, 1):
            cx_, cy_ = sx * (W / 2 - 2.2), sy * (Dp / 2 - 2.2)
            b.box(cx_ - 2.2, cx_ + 2.2, cy_ - 2.2, cy_ + 2.2, zc, zc + 9.6, P['wall'])
            for F, L, side in faces(b, cx_ - 2.2, cx_ + 2.2, cy_ - 2.2, cy_ + 2.2):
                F.poly([(1.4, -.02, zc + 1), (L - 1.4, -.02, zc + 1), (L - 1.4, -.02, zc + 2.8), (1.4, -.02, zc + 2.8)], P['glass'])
                F.poly([(1.4, -.02, zc + 4.6), (L - 1.4, -.02, zc + 4.6), (L - 1.4, -.02, zc + 6.6), (1.4, -.02, zc + 6.6)], P['glass'])
            b.box(cx_ - 2.5, cx_ + 2.5, cy_ - 2.5, cy_ + 2.5, zc + 9.6, zc + 10, P['trim'])
            curved_hip(b, cx_ - 2.2, cx_ + 2.2, cy_ - 2.2, cy_ + 2.2, zc + 10, 2.4, .5, .15, dict(P, roof=P['dark']), ridge=.5, N=6)
    curved_hip(b, -W / 2 + 1.5, W / 2 - 1.5, -Dp / 2 + 1.5, Dp / 2 - 1.5, zc + 7.2, 7.5, 2.4, .6, P, ridge=.32, N=12)
    b.cyl(0, 0, zc + 12.5, .12, 7, P['white'], n=8)
    return b


def wing(floors=5, W=44, Dp=16):
    """嘉庚楼：白墙；两头暗红砖角楼高出一层、阶梯山墙；中间橙红瓦四坡顶。"""
    b = Q.Builder()
    P = CW
    fh, T = 3.6, 6.0                 # 层高、角楼宽
    z = floors * fh
    b.box(-W / 2 - .3, W / 2 + .3, -Dp / 2 - .3, Dp / 2 + .3, -.8, .9, P['stone'], skip=('bottom',))
    for F, L, side in faces(b, -W / 2 + T, W / 2 - T, -Dp / 2, Dp / 2):
        if side in ('front', 'back'):
            wall_windows(F, L, .9, floors, fh, 3.4, P, ww=1.4, wh=2.1, top_arch=True, quoin=False)
    b.box(-W / 2 + T - .1, W / 2 - T + .1, -Dp / 2 - .5, Dp / 2 + .5, z + .9, z + 1.5, P['trim'])
    curved_hip(b, -W / 2 + T, W / 2 - T, -Dp / 2, Dp / 2, z + 1.5, 4.2, 1.0, .25, P, ridge=.42, N=12)
    # 两头角楼：凸出 .8 米，高一层；暗红砖壁柱和砖带，顶上阶梯山墙
    for sx in (-1, 1):
        x0, x1 = (W / 2 - T, W / 2) if sx > 0 else (-W / 2, -W / 2 + T)
        for F, L, side in faces(b, x0, x1, -Dp / 2 - .8, Dp / 2 + .8):
            if (side == 'right' and sx < 0) or (side == 'left' and sx > 0):
                continue
            wall_windows(F, L, .9, floors + 1, fh, L / 2 if side in ('front', 'back') else L / 4, P, ww=1.3, wh=2.1, top_arch=True, quoin=False)
            for a in (0, L):
                F.box(a - .5, a + .5, -.25, 0, .9, z + fh + 2.2, P['brick'], skip=('back',))
            for f in range(floors + 1):
                F.box(-.3, L + .3, -.2, 0, .9 + f * fh - .2, .9 + f * fh + .2, P['brick'], skip=('back',))
        zt = z + .9 + fh
        b.box(x0 - .3, x1 + .3, -Dp / 2 - 1.1, Dp / 2 + 1.1, zt, zt + .5, P['brick'])
        for q, (inset, hgt) in enumerate(((0, 1.2), (1.0, 2.2), (2.0, 3.0))):     # 阶梯山墙（朝前后两面）
            b.box(x0 + inset, x1 - inset, -Dp / 2 - .9 + q * .02, -Dp / 2 - .3, zt + .5, zt + .5 + hgt, P['brick'])
            b.box(x0 + inset, x1 - inset, Dp / 2 + .3, Dp / 2 + .9 - q * .02, zt + .5, zt + .5 + hgt, P['brick'])
            b.box(x0 + inset - .1, x1 - inset + .1, -Dp / 2 - 1.0, -Dp / 2 - .3, zt + .5 + hgt, zt + .5 + hgt + .18, P['trim'])
            b.box(x0 + inset - .1, x1 - inset + .1, Dp / 2 + .3, Dp / 2 + 1.0, zt + .5 + hgt, zt + .5 + hgt + .18, P['trim'])
        curved_hip(b, x0, x1, -Dp / 2 - .3, Dp / 2 + .3, zt + .5, 3.2, .6, .2, P, ridge=.45, N=8)
    # 正中门廊：暗红砖框的青绿拱门
    F = Frame(b, -3.5, -Dp / 2, 0)
    F.box(0, 7, -1.2, 0, .9, 8.6, P['brick'], skip=('back',))
    arc = [(3.5 + 2.2 * math.cos(math.pi * k / 12), 4.4 + 2.2 * math.sin(math.pi * k / 12)) for k in range(13)]
    F.poly([(1.3, -1.22, .9), (5.7, -1.22, .9)] + [(x, -1.22, zz) for x, zz in arc], P['door'])
    F.box(-.2, 7.2, -1.4, 0, 8.6, 9.1, P['trim'], skip=('back',))
    return b


def wingjn(floors=4, W=40, Dp=15):
    """南安楼式：黄褐花岗岩砌块墙、红砖隅石、双坡顶、山尖小拱窗。"""
    b = Q.Builder()
    P = CN
    fh = 3.8
    b.box(-W / 2 - .3, W / 2 + .3, -Dp / 2 - .3, Dp / 2 + .3, -.8, .8, P['stone'], skip=('bottom',))
    for F, L, side in faces(b, -W / 2, W / 2, -Dp / 2, Dp / 2):
        wall_windows(F, L, .8, floors, fh, 3.6 if side in ('front', 'back') else 3.0, P, ww=1.3, wh=2.2, ped='seg')
    z = .8 + floors * fh
    b.box(-W / 2 - .25, W / 2 + .25, -Dp / 2 - .25, Dp / 2 + .25, z, z + .45, P['trim'])
    gable_roof(b, -W / 2, W / 2, -Dp / 2, Dp / 2, z + .45, 4.6, .8, P)
    # 正面中间的入口：石台阶 + 门楣
    F = Frame(b, -2.5, -Dp / 2, 0)
    for k in range(4):
        F.box(-.4 + k * .1, 5.4 - k * .1, -2.0 + k * .45, 0, -.8, -.8 + (k + 1) * .4, P['stone'], skip=('back',))
    F.poly([(1, -.02, .8), (4, -.02, .8), (4, -.02, 3.6), (1, -.02, 3.6)], P['door'])
    F.box(.6, 4.4, -.3, 0, 3.6, 4.1, P['trim'], skip=('back',))
    return b


def jiannan():
    b = Q.Builder()
    P = CJ
    fh = 4.2
    # 花岗岩台基
    b.box(-39, 39, -21, 16, -1.6, 0, P['stone'], skip=('bottom',))
    for k in range(6):                                                                             # 正门台阶
        b.box(-12 + k * .1, 12 - k * .1, -21 - (6 - k) * .45, -21, -1.6, -1.6 + (k + 1) * .27, P['stone'], skip=('bottom', 'back'))
    # 三段体量：两端两层、两侧三层、中间四层
    parts = [((-38, -31, -10, 10), 2), ((31, 38, -10, 10), 2), ((-31, -18, -12, 12), 3), ((18, 31, -12, 12), 3), ((-18, 18, -15, 15), 4)]
    for (x0, x1, y0, y1), fl in parts:
        for F, L, side in faces(b, x0, x1, y0, y1):
            if fl < 4 and side in (('right' if x0 < 0 else 'left'),):
                continue
            wall_windows(F, L, 0, fl, fh, 3.4, P, ww=1.5, wh=2.5, top_arch=(fl == 4), quoin=False)
        z = fl * fh
        b.box(x0 - .3, x1 + .3, y0 - .3, y1 + .3, z, z + .5, P['trim'])
        if fl == 2:                                                                                # 两端：平顶 + 栏杆
            Q.balustrade(b, x0, x1, y0 + .1, z + .5, 1.0, P)
            b.box(x0, x1, y0, y1, z + .5, z + .55, P['stone'])
        elif fl == 3:
            curved_hip(b, x0, x1, y0, y1, z + .5, 4.5, 1.4, 1.0, P, ridge=.42, tail=True, N=16)
    # 中间：重檐——下檐一圈翘角屋面，上面退进一层（一排窗），再一个翘角大屋顶 + 燕尾脊
    z = 4 * fh + .5
    curved_hip(b, -18, 18, -15, 15, z, 3.2, 1.8, 1.2, P, ridge=.2, N=24)
    for F, L, side in faces(b, -12, 12, -9, 9):
        wall_windows(F, L, z + 1.4, 1, 4.0, 2.4, P, ww=1.5, wh=2.4, quoin=False)
    curved_hip(b, -12, 12, -9, 9, z + 5.4, 5.8, 2.0, 1.6, P, ridge=.3, tail=True, N=24)
    # 正面柱廊：六根两层高的圆柱，上面额枋 + 栏杆阳台
    yb = -15
    for k in range(6):
        x = -10 + k * 4
        b.box(x - .9, x + .9, yb - 5.4, yb - 3.6, 0, .7, P['stone'])
        b.cyl(x, yb - 4.5, .7, .62, 7.6, P['wall'], n=18, top=False)
        b.box(x - .9, x + .9, yb - 5.4, yb - 3.6, 8.3, 8.8, P['trim'])
    b.box(-12, 12, yb - 5.8, yb, 8.8, 9.8, P['wall'])
    b.box(-12.2, 12.2, yb - 6.0, yb, 9.8, 10.1, P['trim'])
    both(b, [(-12, yb, 8.8), (12, yb, 8.8), (12, yb - 5.8, 8.8), (-12, yb - 5.8, 8.8)], P['ceil'])
    Q.balustrade(b, -12, 12, yb - 5.7, 10.1, 1.1, P)
    # 正中拱门 + 两旁圆窗
    F = Frame(b, -2.5, yb, 0)
    arc = [(2.5 + 1.9 * math.cos(math.pi * k / 12), 3.3 + 1.9 * math.sin(math.pi * k / 12)) for k in range(13)]
    F.poly([(.6, -.03, 0), (4.4, -.03, 0)] + [(x, -.03, zz) for x, zz in arc], P['door'])
    for k in range(12):
        (ax, az), (bx_, bz) = arc[k + 1], arc[k]
        F.box(min(ax, bx_), max(ax, bx_), -.2, -.03, min(az, bz), max(az, bz) + .3, P['trim'], skip=('back',))
    for ox in (-4.5, 9.5):
        for q in range(16):
            a0, a1 = 2 * math.pi * q / 16, 2 * math.pi * (q + 1) / 16
            F.poly([(ox, -.03, 4.6), (ox + .9 * math.cos(a0), -.03, 4.6 + .9 * math.sin(a0)), (ox + .9 * math.cos(a1), -.03, 4.6 + .9 * math.sin(a1))], P['glass'])
            F.poly([(ox + .9 * math.cos(a0), -.06, 4.6 + .9 * math.sin(a0)), (ox + 1.2 * math.cos(a0), -.06, 4.6 + 1.2 * math.sin(a0)),
                    (ox + 1.2 * math.cos(a1), -.06, 4.6 + 1.2 * math.sin(a1)), (ox + .9 * math.cos(a1), -.06, 4.6 + .9 * math.sin(a1))], P['trim'])
    return b


if __name__ == '__main__':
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
                    break
            except Exception:
                pass
    except Exception:
        pass
    for name, fn in (('songen', songen), ('wing', wing), ('wingjn', wingjn), ('jiannan', jiannan)):
        if ONLY and name not in ONLY:
            continue
        for ob in list(bpy.data.objects):
            bpy.data.objects.remove(ob)
        b = fn()
        body = b.finish('body')
        Q.bake_body(body, 4096 if name in ('songen', 'jiannan') else 2048, dirt=.7)
        bpy.ops.object.select_all(action='DESELECT')
        body.select_set(True)
        path = os.path.join(OUT, name + '.glb')
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='JPEG', export_yup=True)
        print('导出', name, round(os.path.getsize(path) / 1e6, 2), 'MB')

"""厦门地标逐个复刻（Blender 脚本）。每个地标先看维基共享资源上的开放授权实景照片，记下体量、轮廓、颜色和最有辨识度的构件再建。
用法：blender -b --factory-startup -P tools/blender/xmmarks.py -- assets/xmmarks [名字...]
复用 qilou.py（构件、带材质标记的烘焙）和 jiageng.py（墙面开窗、翘角屋顶、燕尾脊）。
坐标：X 横向（立面宽度方向），Y 往里，Z 向上；正面朝 -Y（导出后朝 +Z）。模型原点在占地中心、地面高度。
"""
import bpy, math, os, sys, importlib.util

HERE = os.path.dirname(os.path.abspath(__file__))


def _load(name):
    spec = importlib.util.spec_from_file_location(name, os.path.join(HERE, name + '.py'))
    m = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(m)
    return m


Q = _load('qilou')
J = _load('jiageng')
argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/xmmarks')
ONLY = set(argv[1:])
os.makedirs(OUT, exist_ok=True)
Q.OUT = OUT
mc = Q.mcol
Frame, both = J.Frame, J.both


# =====================================================================
# 厦门站（2015 年新站房）
# 照片：南广场正面——一整片白色波浪大屋顶，像展开的白鹭翅膀，中间拱起、两侧压低、两端再翘起；
#       屋檐下一道白色大拱框 + 两侧斜撑，框住中间一大片青绿竖条玻璃幕墙（上面红字「厦门站」，游戏里另挂）；
#       白檐和拱框之间是一圈竖格栅；底层一排金属雨棚。站台上是一列列白色弧形长雨棚（游戏里按站台位置另做）。
# OSM：站房 190 × 123 米，长边横跨铁轨——南、北两头是进站楼，中间是架在铁轨上的高架候车厅。
# =====================================================================
def station():
    b = Q.Builder()
    C = {'white': mc('#f2f2ee', Q.STUCCO), 'roof': mc('#e9e9e5', Q.STUCCO), 'soff': mc('#d9dbd8', Q.STUCCO), 'glass': mc('#3f8a86', Q.GLASS),
         'glass2': mc('#4a8f8b', Q.GLASS), 'mull': mc('#e4e7e5', Q.GLASS), 'fin': mc('#cfd3d2', Q.GLASS), 'metal': mc('#8d9396', Q.GLASS),
         'dark': mc('#26302f', Q.GLASS), 'stone': mc('#bdb8ae', Q.GRANITE), 'trim': mc('#f2f2ee', Q.STUCCO), 'wall': mc('#ecebe6', Q.STUCCO),
         'reveal': mc('#c8c8c2', Q.STUCCO), 'frame': mc('#e4e7e5', Q.GLASS)}
    W, D, OV = 123.0, 190.0, 9.0            # 宽、深、屋顶出挑
    HD = 34.0                                # 南北进站楼进深
    DECK = 10.0                              # 高架候车厅楼面高
    RW = W / 2 + OV

    def top(u):                              # 屋面顶高：基 19 米，中间拱起 8 米，两端翘起 4 米
        a = abs(u)
        tip = max(0.0, (a - .8) / .2)
        return 19.0 + 8.0 * math.cos(math.pi * min(a, 1) / 2) ** 2 + 4.0 * tip * tip

    def bot(u):                              # 檐底：檐口处厚 1.8 米
        return top(u) - 1.8

    # ---------- 屋顶：沿 Y 拉伸的波浪截面 ----------
    N = 48
    us = [-1 + 2 * k / N for k in range(N + 1)]
    y0, y1 = -D / 2 - OV, D / 2 + OV
    for k in range(N):
        ua, ub = us[k], us[k + 1]
        xa, xb = ua * RW, ub * RW
        b.poly([(xa, y0, top(ua)), (xb, y0, top(ub)), (xb, y1, top(ub)), (xa, y1, top(ua))], C['roof'])                # 屋面（朝上）
        b.poly([(xa, y0, bot(ua)), (xb, y0, bot(ub)), (xb, y1, bot(ub)), (xa, y1, bot(ua))][::-1], C['soff'])          # 檐底（朝下）
        b.poly([(xa, y0, bot(ua)), (xb, y0, bot(ub)), (xb, y0, top(ub)), (xa, y0, top(ua))], C['white'])               # 南檐口
        b.poly([(xb, y1, bot(ub)), (xa, y1, bot(ua)), (xa, y1, top(ua)), (xb, y1, top(ub))], C['white'])               # 北檐口
    for xs, u in ((-RW, -1), (RW, 1)):
        both(b, [(xs, y0, bot(u)), (xs, y1, bot(u)), (xs, y1, top(u)), (xs, y0, top(u))], C['white'])
    # 屋面上几道纵向采光带（从高处看能看出屋面分块）
    for u in (-.42, -.14, .14, .42):
        x = u * RW
        b.box(x - .8, x + .8, y0 + 6, y1 - 6, top(u) - .1, top(u) + .25, C['mull'])

    # ---------- 南、北立面 ----------
    def facade(F):
        """局部坐标：x 从 0 到 W（u = x/(W/2) - 1），立面在 y=0，-y 朝外。"""
        U = lambda x: x / (W / 2) - 1
        AF = .56                               # 大拱的拱脚（u）
        ax = lambda u: (u + 1) * W / 2
        # 大拱：外沿是半椭圆，顶点贴住檐底；拱带宽 2.6 米
        H0 = bot(0) - .2
        M = 32
        outer = [(ax(-AF + 2 * AF * k / M), H0 * math.sqrt(max(0, 1 - ((-AF + 2 * AF * k / M) / AF) ** 2))) for k in range(M + 1)]
        def inner_pt(k):
            u = -AF + 2 * AF * k / M
            a2, h2 = AF - 2.6 / (W / 2), H0 - 2.6
            v = u / a2 if abs(u) < a2 else (1 if u > 0 else -1)
            return (ax(max(-a2, min(a2, u))), max(0, h2 * math.sqrt(max(0, 1 - v * v))))
        inner = [inner_pt(k) for k in range(M + 1)]
        for k in range(M):
            (oa, oz), (ob, ozb) = outer[k], outer[k + 1]
            (ia, iz), (ib, izb) = inner[k], inner[k + 1]
            both(F, [(oa, -.6, oz), (ob, -.6, ozb), (ib, -.6, izb), (ia, -.6, iz)], C['white'])               # 拱带正面
            both(F, [(oa, -.6, oz), (ob, -.6, ozb), (ob, .8, ozb), (oa, .8, oz)], C['white'])                    # 拱带外侧厚度
            both(F, [(ia, -.6, iz), (ib, -.6, izb), (ib, .8, izb), (ia, .8, iz)], C['soff'])                     # 拱带内侧
        # 拱里的玻璃幕墙（退进 1.2 米），竖梃每 1.5 米、横档每 4.5 米
        cx = W / 2
        for k in range(M):
            (ia, iz), (ib, izb) = inner[k], inner[k + 1]
            both(F, [(cx, 1.2, 3.4), (ia, 1.2, max(iz, 3.4)), (ib, 1.2, max(izb, 3.4))], C['glass'])   # 门顶（3.4 米）以上才是玻璃
        x = ax(-AF) + 2.6
        while x < ax(AF) - 2.6:
            uu = U(x)
            zt = max(0, (H0 - 2.6) * math.sqrt(max(0, 1 - (uu / (AF - 2.6 / (W / 2))) ** 2)))
            F.box(x - .08, x + .08, 1.0, 1.2, 3.4 if abs(x - cx) < 12 else 0, zt, C['mull'], skip=('back',))
            x += 1.5
        for z in (4.5, 9.0, 13.5, 18.0):
            if z < H0 - 3:
                half = (AF - 2.6 / (W / 2)) * math.sqrt(max(0, 1 - (z / (H0 - 2.6)) ** 2))
                F.box(ax(-half), ax(half), 1.0, 1.2, z - .1, z + .1, C['mull'], skip=('back',))
        # 门洞两边、门顶以下的玻璃（正中 24 米是大门，留空，游戏里装自动门）
        a2x = ax(-(AF - 2.6 / (W / 2)))
        both(F, [(a2x, 1.21, 0), (cx - 12, 1.21, 0), (cx - 12, 1.21, 3.4), (a2x, 1.21, 3.4)], C['glass'])
        both(F, [(cx + 12, 1.21, 0), (W - a2x, 1.21, 0), (W - a2x, 1.21, 3.4), (cx + 12, 1.21, 3.4)], C['glass'])
        # 拱外沿和檐底之间：一圈竖格栅，后面深色玻璃
        x = ax(-AF) + .6
        while x < ax(AF) - .6:
            uu = U(x)
            zo = H0 * math.sqrt(max(0, 1 - (uu / AF) ** 2))
            zb = bot(uu)
            if zb - zo > .4:
                F.box(x - .18, x + .18, -.4, .4, zo, zb, C['fin'])
                both(F, [(x - .6, 1.0, zo), (x + .6, 1.0, zo), (x + .6, 1.0, zb), (x - .6, 1.0, zb)], C['dark'])
            x += 1.2
        # 两侧斜撑：从拱脚斜着伸到屋檐两头（白色，宽 2.2 米），像翅膀的骨
        for s in (-1, 1):
            fu, tu = s * AF, s * .93
            n2 = 10
            for k in range(n2):
                t0, t1 = k / n2, (k + 1) / n2
                ua, ub = fu + (tu - fu) * t0, fu + (tu - fu) * t1
                za, zb = bot(tu) * t0 ** 1.4, bot(tu) * t1 ** 1.4
                d = 1.1
                both(F, [(ax(ua) - d, -.5, za), (ax(ub) - d, -.5, zb), (ax(ub) + d, -.5, zb), (ax(ua) + d, -.5, za)], C['white'])
                both(F, [(ax(ua) - d, -.5, za), (ax(ub) - d, -.5, zb), (ax(ub) - d, .7, zb), (ax(ua) - d, .7, za)], C['white'])
                both(F, [(ax(ua) + d, -.5, za), (ax(ub) + d, -.5, zb), (ax(ub) + d, .7, zb), (ax(ua) + d, .7, za)], C['white'])
            # 斜撑外侧：一片退进去的玻璃 + 竖梃，到侧墙
            xa, xb = ax(fu), (0 if s < 0 else W)
            lo, hi = min(xa, xb), max(xa, xb)
            x = lo
            while x < hi - .1:
                x2 = min(hi, x + 3)
                uu, uu2 = U(x), U(x2)
                both(F, [(x, 1.4, 0), (x2, 1.4, 0), (x2, 1.4, bot(uu2)), (x, 1.4, bot(uu))], C['glass2'])
                F.box(x - .07, x + .07, 1.2, 1.4, 0, bot(uu), C['mull'], skip=('back',))
                x = x2
        # 底层金属雨棚：伸出 8 米，细柱
        F.box(ax(-.9), ax(.9), -8.5, -.2, 6.2, 6.8, C['metal'])
        F.box(ax(-.9) - .1, ax(.9) + .1, -8.7, -8.4, 6.0, 7.0, C['mull'])
        x = ax(-.9) + 4
        while x < ax(.9) - 3:
            F.cyl(x, -7.8, 0, .22, 6.2, C['mull'], n=10, top=False)
            x += 12
        # 台阶 + 地面
        F.box(-2, W + 2, -14, 0, -.4, .02, C['stone'], skip=('bottom', 'back'))

    facade(Frame(b, -W / 2, -D / 2, 0))
    facade(Frame(b, W / 2, D / 2, 180))
    # ---------- 进站楼两侧墙（白色实墙 + 竖向玻璃条）----------
    for y_a, y_b in ((-D / 2, -D / 2 + HD), (D / 2 - HD, D / 2)):
        for xs, ang in ((W / 2, 90), (-W / 2, 270)):
            F = Frame(b, xs, y_a if ang == 90 else y_b, ang)
            L = y_b - y_a
            zt = bot(1 if xs > 0 else -1) - .3
            F.box(0, L, -.1, .3, 0, zt, C['wall'])                         # 两面都建：从站房里面也看得见墙
            k = 3.0
            while k < L - 2:
                both(F, [(k, -.11, 2), (k + 1.6, -.11, 2), (k + 1.6, -.11, zt - 2), (k, -.11, zt - 2)], C['glass2'])
                k += 4.5
    # ---------- 高架候车厅：楼板 + 两侧玻璃墙（下面留空给铁轨）----------
    ya, yb = -D / 2 + HD, D / 2 - HD
    # 候车厅楼板在游戏里做（要在每个站台上方开楼梯口），这里只做两侧的白色楼板边梁
    for xs, ang in ((W / 2, 90), (-W / 2, 270)):
        F = Frame(b, xs, ya if ang == 90 else yb, ang)
        L = yb - ya
        zt = bot(1 if xs > 0 else -1) - .2
        both(F, [(0, .3, DECK), (L, .3, DECK), (L, .3, zt), (0, .3, zt)], C['glass'])
        k = 0.0
        while k <= L:
            F.box(k - .12, k + .12, -.1, .3, DECK, zt, C['mull'], skip=('back',))
            k += 3.0
        for z in (DECK + 3.5, DECK + 7.0):
            F.box(0, L, -.1, .3, z - .08, z + .08, C['mull'], skip=('back',))
        F.box(0, L, -.4, .3, DECK - 1.6, DECK, C['white'], skip=('back',))
    return b


# =====================================================================
# 闽南佛殿通用构件（南普陀寺）
# 照片：天王殿——灰绿琉璃瓦重檐歇山顶，屋角高高翘起，屋脊两头和正中是彩色剪瓷雕的龙、火珠；
#       花岗岩台基和石栏杆，花岗岩檐柱，红色木构门窗，檐下金色木雕斗拱，挂红灯笼。
# =====================================================================
TP = J.pal('#8e3a26', Q.STUCCO, '#e8dcc0', '#b5b0a6', '#3a2a20', '#9a3b2a', '#5f7466', '#6f8577', '#7a2e20', '#7a2c1e', '#6b2a1e')
TP['col'] = mc('#a9a59c', Q.GRANITE)          # 花岗岩柱
TP['gold'] = mc('#c9a23a', Q.GLASS)          # 金色斗拱
TP['blue'] = mc('#2f6f9a', Q.GLASS)          # 彩绘
TP['grn'] = mc('#3f8f5a', Q.GLASS)
TP['org'] = mc('#d9752b', Q.GLASS)
TP['lan'] = mc('#d0281e', Q.GLASS)           # 红灯笼


def ornaments(b, x0, x1, y, z, P):
    """屋脊上的剪瓷雕：两头各一条龙（一节节彩色块往上卷），正中一颗火珠 + 小塔。"""
    for s, xe in ((-1, x0), (1, x1)):
        for k in range(7):
            t = k / 6
            xx = xe - s * (1.6 - t * 1.6)
            zz = z + .4 + math.sin(t * math.pi) * 1.1 + t * .6
            col = (P['grn'], P['blue'], P['org'])[k % 3]
            b.box(xx - .32, xx + .32, y - .22, y + .22, zz, zz + .45, col)
    xm = (x0 + x1) / 2
    b.box(xm - .5, xm + .5, y - .3, y + .3, z + .3, z + .9, P['gold'])
    b.cyl(xm, y, z + .9, .45, .9, P['org'], n=10)
    b.box(xm - .12, xm + .12, y - .12, y + .12, z + 1.8, z + 2.6, P['gold'])


def hall(b, x0, x1, y0, y1, H, P, eaves=2, base=1.4, porch=2.6, lift=1.3, front_open=True):
    """一座殿：花岗岩台基 + 檐柱廊 + 红木门窗 + 斗拱带 + 翘角歇山顶（重檐时下檐一圈、上面再收一层）。正面朝 -Y。"""
    W, D = x1 - x0, y1 - y0
    b.box(x0 - 3, x1 + 3, y0 - 4, y1 + 2, -1.5, base, P['col'], skip=('bottom',))                     # 台基
    for k in range(5):                                                                                 # 正面台阶
        b.box(x0 + W * .3 + k * .1, x1 - W * .3 - k * .1, y0 - 4 - (5 - k) * .4, y0 - 4, -1.5, -1.5 + (k + 1) * (base + 1.5) / 5, P['col'], skip=('bottom', 'back'))
    Q.balustrade(b, x0 - 3, x0 + W * .3, y0 - 3.9, base, .9, dict(P, trim=P['col']))
    Q.balustrade(b, x1 - W * .3, x1 + 3, y0 - 3.9, base, .9, dict(P, trim=P['col']))
    zb = base
    # 殿身：正面退进一个檐廊
    wy0 = y0 + porch
    for F, L, side in J.faces(b, x0, x1, wy0, y1):
        if side == 'front':
            n = max(3, int(L / 3.6))
            for k in range(n):
                a0, a1 = k * L / n, (k + 1) * L / n
                F.box(a0 + .15, a1 - .15, -.05, 0, zb, zb + H, P['wall'], skip=('back',))
                for q in range(4):                                                                      # 木格扇门
                    xa = a0 + .4 + q * (a1 - a0 - .8) / 4
                    J.both(F, [(xa + .05, -.07, zb + .4), (xa + (a1 - a0 - .8) / 4 - .05, -.07, zb + .4), (xa + (a1 - a0 - .8) / 4 - .05, -.07, zb + H - 1.2), (xa + .05, -.07, zb + H - 1.2)], P['door'])
                F.box(a0 + .15, a1 - .15, -.1, 0, zb + H - 1.1, zb + H - .9, P['gold'], skip=('back',))
        else:
            F.box(0, L, -.05, .25, zb, zb + H, P['wall'] if side != 'back' else P['soffit'])
    # 檐柱（花岗岩）+ 斗拱带
    n = max(3, int(W / 3.6))
    for k in range(n + 1):
        x = x0 + k * W / n
        b.cyl(x, y0 + .4, zb, .32, H, P['col'], n=10)
        b.box(x - .3, x + .3, y0 + .1, y0 + .7, zb + H - .2, zb + H + .3, P['gold'])
        if 0 < k < n and k % 2 == 1:                                                                    # 红灯笼
            b.cyl(x - W / n / 2, y0 + .4, zb + H - 1.6, .38, .7, P['lan'], n=10)
    b.box(x0 - .3, x1 + .3, y0 - .3, y1 + .3, zb + H, zb + H + .7, P['gold'])
    b.box(x0 - .2, x1 + .2, y0 - .2, y1 + .2, zb + H + .7, zb + H + 1.2, P['blue'])
    z = zb + H + 1.2
    if eaves == 2:
        J.curved_hip(b, x0, x1, y0, y1, z, 2.6, 2.2, lift, P, ridge=.2, N=20)                          # 下檐（屋脊藏在上层里）
        ix0, ix1, iy0, iy1 = x0 + W * .14, x1 - W * .14, y0 + D * .16, y1 - D * .12
        for F, L, side in J.faces(b, ix0, ix1, iy0, iy1):
            F.box(0, L, -.05, .2, z + 1.5, z + 4.6, P['wall'])
            k = 1.2
            while k < L - 1:
                J.both(F, [(k, -.07, z + 2.4), (k + 1.2, -.07, z + 2.4), (k + 1.2, -.07, z + 4.0), (k, -.07, z + 4.0)], P['door'])
                k += 2.4
        b.box(ix0 - .2, ix1 + .2, iy0 - .2, iy1 + .2, z + 4.6, z + 5.2, P['gold'])
        z2 = z + 5.2
        J.curved_hip(b, ix0, ix1, iy0, iy1, z2, (iy1 - iy0) * .5, 2.0, lift * 1.1, P, ridge=.3, tail=True, N=20)
        ornaments(b, ix0 + (iy1 - iy0) * .3, ix1 - (iy1 - iy0) * .3, (iy0 + iy1) / 2, z2 + (iy1 - iy0) * .5 + .4, P)
    else:
        J.curved_hip(b, x0, x1, y0, y1, z, D * .42, 2.2, lift, P, ridge=.3, tail=True, N=20)
        ornaments(b, x0 + D * .3, x1 - D * .3, (y0 + y1) / 2, z + D * .42 + .4, P)


def oct_roof(b, r, z, h, over, lift, P, N=8, seg=6):
    """八角攒尖屋面：檐口每边分 seg 段，角上翘起；中间一圈收进、最后收到尖。"""
    R = r + over
    ring = []
    for k in range(N):
        for s in range(seg):
            t = s / seg
            a0, a1 = 2 * math.pi * k / N, 2 * math.pi * (k + 1) / N
            x = R * ((1 - t) * math.cos(a0) + t * math.cos(a1)); y = R * ((1 - t) * math.sin(a0) + t * math.sin(a1))
            ring.append((x, y, z + lift * abs(2 * t - 1) ** 3))
    mid = [(x * .5, y * .5, z + h * .55) for x, y, _ in ring]
    for i in range(len(ring)):
        a, c = ring[i], ring[(i + 1) % len(ring)]
        m0, m1 = mid[i], mid[(i + 1) % len(ring)]
        b.poly([a, c, m1, m0], P['roof'])
        b.poly([m0, m1, (0, 0, z + h)], P['roof'])
        d0, d1 = (a[0], a[1], a[2] - .3), (c[0], c[1], c[2] - .3)
        b.poly([d0, d1, c, a], P['ridge'])
        b.poly([d0, (d0[0] * r / R, d0[1] * r / R, z - .3), (d1[0] * r / R, d1[1] * r / R, z - .3), d1], P['soffit'])


def octagon_body(b, r, z0, z1, P, doors=True):
    for k in range(8):
        a0, a1 = 2 * math.pi * k / 8, 2 * math.pi * (k + 1) / 8
        p0, p1 = (r * math.cos(a0), r * math.sin(a0)), (r * math.cos(a1), r * math.sin(a1))
        J.both(b, [(p0[0], p0[1], z0), (p1[0], p1[1], z0), (p1[0], p1[1], z1), (p0[0], p0[1], z1)], P['wall'])
        if doors:
            mx, my, nx, ny = (p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2, math.cos((a0 + a1) / 2), math.sin((a0 + a1) / 2)
            tx, ty = -ny, nx
            w = r * .3
            J.both(b, [(mx + nx * .06 - tx * w, my + ny * .06 - ty * w, z0 + .3), (mx + nx * .06 + tx * w, my + ny * .06 + ty * w, z0 + .3),
                       (mx + nx * .06 + tx * w, my + ny * .06 + ty * w, z1 - .8), (mx + nx * .06 - tx * w, my + ny * .06 - ty * w, z1 - .8)], P['door'])
        b.cyl(p0[0] * 1.06, p0[1] * 1.06, z0, .3, z1 - z0, P['col'], n=8)
    J.both(b, [(r * 1.08 * math.cos(2 * math.pi * k / 8), r * 1.08 * math.sin(2 * math.pi * k / 8), z1 + .3) for k in range(8)], P['gold'])


def tianwang():
    b = Q.Builder(); hall(b, -13, 13, -8, 8, 6.0, TP, eaves=2); return b


def daxiong():
    b = Q.Builder(); hall(b, -15, 15, -10, 10, 7.0, TP, eaves=2, lift=1.5); return b


def cangjing():
    """藏经阁：两层楼阁，上下两重檐。"""
    b = Q.Builder()
    hall(b, -16, 16, -7, 7, 5.0, TP, eaves=2, lift=1.2)
    return b


def dabei():
    """大悲殿：八角三重檐，坐在高高的花岗岩八角台上。"""
    b = Q.Builder(); P = TP
    for k in range(3):                                                                    # 八角台基（三级）
        r = 13 - k * 1.2
        J.both(b, [(r * math.cos(2 * math.pi * q / 8), r * math.sin(2 * math.pi * q / 8), -1.5 + (k + 1) * 1.0) for q in range(8)], P['col'])
        for q in range(8):
            a0, a1 = 2 * math.pi * q / 8, 2 * math.pi * (q + 1) / 8
            J.both(b, [(r * math.cos(a0), r * math.sin(a0), -1.5), (r * math.cos(a1), r * math.sin(a1), -1.5), (r * math.cos(a1), r * math.sin(a1), -1.5 + (k + 1)), (r * math.cos(a0), r * math.sin(a0), -1.5 + (k + 1))], P['col'])
    z = 1.5
    octagon_body(b, 8, z, z + 6, P); oct_roof(b, 8, z + 6.5, 3.0, 2.4, 1.2, P)
    octagon_body(b, 6, z + 7.5, z + 10.5, P); oct_roof(b, 6, z + 11, 2.6, 2.0, 1.0, P)
    octagon_body(b, 4.2, z + 12, z + 14.5, P, doors=False); oct_roof(b, 4.2, z + 15, 5.5, 1.8, .9, P)
    b.cyl(0, 0, z + 20.3, .5, .8, P['gold'], n=8); b.cyl(0, 0, z + 21.1, .25, 1.6, P['org'], n=8)
    return b


def zhonglou():
    """钟楼/鼓楼：方形两层，下层花岗岩、上层红木，两重翘角屋顶，顶上攒尖。"""
    b = Q.Builder(); P = TP
    b.box(-5.5, 5.5, -5.5, 5.5, -1.5, 4.5, P['col'], skip=('bottom',))
    J.curved_hip(b, -5.5, 5.5, -5.5, 5.5, 4.5, 2.0, 1.8, 1.0, P, ridge=.4, N=10)
    for F, L, side in J.faces(b, -4, 4, -4, 4):
        F.box(0, L, -.05, .2, 5.5, 9.5, P['wall'])
        J.both(F, [(1.6, -.07, 6.2), (L - 1.6, -.07, 6.2), (L - 1.6, -.07, 9.0), (1.6, -.07, 9.0)], P['door'])
    b.box(-4.3, 4.3, -4.3, 4.3, 9.5, 10.1, P['gold'])
    J.curved_hip(b, -4, 4, -4, 4, 10.1, 4.0, 1.8, 1.1, P, ridge=.5, N=10)
    b.cyl(0, 0, 14.0, .3, 1.4, P['org'], n=8)
    return b


# =====================================================================
# 胡里山炮台（清末海防炮台）
# 照片：大门是花岗岩块砌的城门楼，顶上垛口、两门小炮、红匾、旗杆；
#       主炮是克虏伯大炮：深灰长炮管从一个半圆形、前面敞开、顶上出挑的混凝土炮台里伸出去，外面一圈铁链栏杆。
# 正面（-Y）朝海。
# =====================================================================
def tube(b, p0, p1, r0, r1, c, n=14):
    """斜着放的圆管（炮管）：p0 → p1，两头半径 r0、r1。"""
    dx, dy, dz = p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2]
    L = math.sqrt(dx * dx + dy * dy + dz * dz)
    ux, uy, uz = dx / L, dy / L, dz / L
    ax, ay, az = (0, 0, 1) if abs(uz) < .9 else (1, 0, 0)
    vx, vy, vz = uy * az - uz * ay, uz * ax - ux * az, ux * ay - uy * ax
    l = math.sqrt(vx * vx + vy * vy + vz * vz); vx, vy, vz = vx / l, vy / l, vz / l
    wx, wy, wz = uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx
    ring = lambda p, r: [(p[0] + r * (math.cos(a) * vx + math.sin(a) * wx), p[1] + r * (math.cos(a) * vy + math.sin(a) * wy), p[2] + r * (math.cos(a) * vz + math.sin(a) * wz)) for a in [2 * math.pi * k / n for k in range(n)]]
    A, B = ring(p0, r0), ring(p1, r1)
    for k in range(n):
        J.both(b, [A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]], c)
    J.both(b, B, mc('#1a1c1e', Q.GLASS))


def hulishan():
    b = Q.Builder()
    G = mc('#b7b0a2', Q.GRANITE); G2 = mc('#a39c8e', Q.GRANITE); CON = mc('#a8a59c', Q.CONC); IRON = mc('#3a3f43', Q.GLASS)
    RED = mc('#b32a22', Q.GLASS); PAV = mc('#c4bfb4', Q.GRANITE); CH = mc('#2a2a2a', Q.GLASS)
    W, D = 84.0, 58.0
    b.box(-W / 2, W / 2, -D / 2, D / 2, -.3, .05, PAV, skip=('bottom',))
    # 围墙：花岗岩，2 米厚、4 米高，顶上垛口；陆地一侧（+Y）正中开城门
    def wall(x0, y0, x1, y1, gap=None):
        L = math.hypot(x1 - x0, y1 - y0); ux, uy = (x1 - x0) / L, (y1 - y0) / L; nx, ny = -uy, ux
        segs = [(0, L)] if gap is None else [(0, L / 2 - gap), (L / 2 + gap, L)]
        for a, c in segs:
            pa, pc = (x0 + ux * a, y0 + uy * a), (x0 + ux * c, y0 + uy * c)
            pts = [(pa[0] - nx, pa[1] - ny), (pc[0] - nx, pc[1] - ny), (pc[0] + nx, pc[1] + ny), (pa[0] + nx, pa[1] + ny)]
            for i in range(4):
                (qa, qb) = pts[i], pts[(i + 1) % 4]
                J.both(b, [(qa[0], qa[1], 0), (qb[0], qb[1], 0), (qb[0], qb[1], 4), (qa[0], qa[1], 4)], G)
            J.both(b, [(p[0], p[1], 4) for p in pts], G2)
            k = a + 1
            while k < c - 1:
                px, py = x0 + ux * k, y0 + uy * k
                b.box(px - .5, px + .5, py - .5, py + .5, 4, 4.9, G)
                k += 2.2
    wall(-W / 2, -D / 2, W / 2, -D / 2)
    wall(W / 2, -D / 2, W / 2, D / 2)
    wall(W / 2, D / 2, -W / 2, D / 2, gap=6)
    wall(-W / 2, D / 2, -W / 2, -D / 2)
    # 城门楼
    gx0, gx1, gy0, gy1 = -6, 6, D / 2 - 3, D / 2 + 3
    for F, L, side in J.faces(b, gx0, gx1, gy0, gy1):
        F.box(0, L, -.05, .3, 0, 7.5, G)
    b.box(gx0, gx1, gy0, gy1, 7.2, 7.5, G2)
    for x in (-5.2, -3, -.8, 1.4, 3.6, 5.2):
        b.box(x - .5, x + .5, gy1 - .9, gy1 + .05, 7.5, 8.5, G); b.box(x - .5, x + .5, gy0 - .05, gy0 + .9, 7.5, 8.5, G)
    for yy, sgn in ((gy1 + .06, 1), (gy0 - .06, -1)):                                     # 拱门洞（两面）
        arc = [(2.4 * math.cos(math.pi * k / 12), 3.6 + 2.4 * math.sin(math.pi * k / 12)) for k in range(13)]
        pts = [(-2.4, yy, 0), (2.4, yy, 0)] + [(x, yy, z) for x, z in arc]
        J.both(b, pts, CH)
    b.box(-2.6, 2.6, gy1 + .05, gy1 + .2, 6.2, 7.0, RED)                                   # 红匾
    for x in (-4, 4):
        tube(b, (x, gy0 + 1.5, 7.9), (x, gy1 + 1.8, 8.1), .18, .14, IRON, n=10)
    b.cyl(0, gy0 + 1.5, 7.5, .1, 9.0, mc('#d8d8d6', Q.GLASS), n=8)
    b.box(.1, 2.4, gy0 + 1.45, gy0 + 1.55, 14.6, 16.1, mc('#e0482a', Q.GLASS))           # 旗
    # 克虏伯主炮炮台：朝海那面墙里，半圆混凝土墙 + 出挑顶板（中间敞开）+ 长炮管
    cy = -D / 2 + 13
    R0, R1 = 7.5, 9.0
    for k in range(16):
        a0, a1 = math.pi + math.pi * k / 16, math.pi + math.pi * (k + 1) / 16
        for r in (R0, R1):
            J.both(b, [(r * math.cos(a0), cy - r * math.sin(a0) * -1, 0), (r * math.cos(a1), cy - r * math.sin(a1) * -1, 0), (r * math.cos(a1), cy - r * math.sin(a1) * -1, 3.6), (r * math.cos(a0), cy - r * math.sin(a0) * -1, 3.6)], CON)
        J.both(b, [(6.0 * math.cos(a0), cy + 6.0 * math.sin(a0), 3.6), (10.5 * math.cos(a0), cy + 10.5 * math.sin(a0), 3.6), (10.5 * math.cos(a1), cy + 10.5 * math.sin(a1), 3.6), (6.0 * math.cos(a1), cy + 6.0 * math.sin(a1), 3.6)], CON)
        J.both(b, [(6.0 * math.cos(a0), cy + 6.0 * math.sin(a0), 4.3), (10.5 * math.cos(a0), cy + 10.5 * math.sin(a0), 4.3), (10.5 * math.cos(a1), cy + 10.5 * math.sin(a1), 4.3), (6.0 * math.cos(a1), cy + 6.0 * math.sin(a1), 4.3)], CON)
        J.both(b, [(10.5 * math.cos(a0), cy + 10.5 * math.sin(a0), 3.6), (10.5 * math.cos(a1), cy + 10.5 * math.sin(a1), 3.6), (10.5 * math.cos(a1), cy + 10.5 * math.sin(a1), 4.3), (10.5 * math.cos(a0), cy + 10.5 * math.sin(a0), 4.3)], CON)
    b.cyl(0, cy, 0, 2.2, 1.2, IRON, n=16)                                                  # 炮座
    b.box(-1.4, 1.4, cy - 1.8, cy + 1.8, 1.2, 3.0, IRON)
    tube(b, (0, cy + 2.5, 2.4), (0, cy - 12.5, 2.4 + 14.5 * math.sin(math.radians(14))), .55, .38, IRON, n=16)   # 炮管约 14 米，仰 14°
    for k in range(10):                                                                   # 铁链栏杆的柱子
        a = math.pi * (k + .5) / 10
        b.cyl(12 * math.cos(a), cy - 12 * math.sin(a), 0, .12, 1.0, IRON, n=6)
    # 墙头上几门小炮（朝海）
    for x in (-30, -18, 18, 30):
        tube(b, (x, -D / 2 + 1.5, 4.5), (x, -D / 2 - 2.0, 4.7), .22, .18, IRON, n=10)
    # 院子里一栋花岗岩营房（展厅）
    for F, L, side in J.faces(b, -36, -16, 4, 14):
        F.box(0, L, -.05, .3, 0, 4.5, G)
        k = 2
        while k < L - 2:
            J.both(F, [(k, -.07, 1.2), (k + 1.2, -.07, 1.2), (k + 1.2, -.07, 3.2), (k, -.07, 3.2)], CH); k += 3.5
    b.box(-36.3, -15.7, 3.7, 14.3, 4.5, 5.0, G2)
    # ---- 精修：院子里的草地、花岗岩步道、大树和沿墙一排老炮（照片：炮台里绿树成荫，墙边陈列着一门门古炮）----
    GRS, WD = mc('#6d8a4a', Q.CONC), mc('#5b4630', Q.GLASS)
    for x0, x1, y0, y1 in ((-38, -6, -14, 2), (6, 38, -14, 12), (-38, -18, 16, 26), (6, 38, 16, 26)):
        b.box(x0, x1, y0, y1, .05, .12, GRS)
    b.box(-2.2, 2.2, -D / 2 + 22, D / 2 - 1, .05, .14, mc('#cfc7b8', Q.GRANITE))             # 城门到主炮的石板路
    b.box(-36, 36, 13.5, 15.5, .05, .14, mc('#cfc7b8', Q.GRANITE))
    import random as _r
    rg = _r.Random(4)
    for x, y in ((-30, -8), (-22, -10), (-12, -6), (12, -9), (22, -4), (32, -10), (14, 6), (28, 8), (-32, 20), (-24, 22), (12, 20), (24, 22), (34, 18)):
        x += rg.uniform(-1.5, 1.5); y += rg.uniform(-1.5, 1.5); h = rg.uniform(5, 7.5)
        b.cyl(x, y, .1, .35, h, mc('#5e4c3a', Q.CONC), n=7)
        prof = [(.5, h - 1.4), (2.6, h - .8), (3.5, h + .2), (3.7, h + 1.2), (3.3, h + 2.2), (2.3, h + 3.0), (.4, h + 3.6)]
        for k in range(len(prof) - 1):
            (r0, z0), (r1, z1) = prof[k], prof[k + 1]
            eband(b, x, y, (r0, r0 * .9, z0), (r1, r1 * .9, z1), 18, mc(('#3c6631', '#466f37', '#4d7a3d', '#44723a', '#3f6b33', '#38602e')[k], Q.CONC))
    def oldgun(x, y, ang):                                                                  # 木炮架上的铸铁古炮
        ca, sa = math.cos(ang), math.sin(ang)
        T = lambda u, v, z: (x + u * ca - v * sa, y + u * sa + v * ca, z)
        for sx in (-.55, .55):
            J.both(b, [T(sx, -1.2, .1), T(sx, 1.0, .1), T(sx, .6, 1.1), T(sx, -1.0, .9)], WD)
        for sv in (-.8, .7):
            b.cyl(*T(.75, sv, .35)[:2], 0, .38, .12, WD, n=10) if False else None
        tube(b, T(0, 1.3, 1.0), T(0, -2.6, 1.15), .28, .2, IRON, n=12)
    for k in range(7):
        oldgun(-34 + k * 4.2, D / 2 - 5, 0)
    for k in range(5):
        oldgun(-W / 2 + 4, -12 + k * 6, math.pi / 2)
        oldgun(W / 2 - 4, -12 + k * 6, -math.pi / 2)
    return b


# =====================================================================
# 华侨博物院：「穿西装戴斗笠」——浅灰米色花岗岩西式楼身，中央塔楼高高升起，顶上三重翘角屋顶；
# 卫星图（GCJ 偏移改正后）：整栋屋面都是橙红瓦（嘉庚建筑的红瓦），不是灰瓦
# =====================================================================
def qiaobo():
    b = Q.Builder()
    P = J.pal('#d6cfc1', Q.GRANITE, '#ece7dd', '#b3ab9c', '#2b3a3a', '#9a4a33', '#cc6237', '#b4512d', '#5a4232', '#3a2c22', '#c2b9a8')
    W, D = 100.0, 18.0
    for F, L, side in J.faces(b, -W / 2, W / 2, -D / 2, D / 2):
        J.wall_windows(F, L, 0, 4, 3.8, 3.4 if side in ('front', 'back') else 3.0, P, ww=1.5, wh=2.2, quoin=False)
    b.box(-W / 2 - .3, W / 2 + .3, -D / 2 - .3, D / 2 + .3, 15.2, 15.8, P['trim'])
    J.curved_hip(b, -W / 2, W / 2, -D / 2, D / 2, 15.8, 4.2, 1.2, .35, P, ridge=.12, N=30)       # 两翼：红瓦四坡顶（卫星图）
    for sx in (-1, 1):                                                                 # 两翼端头凸出一段，山墙朝前
        cx = sx * (W / 2 - 5)
        b.box(cx - 4.5, cx + 4.5, -D / 2 - 1.5, -D / 2, 0, 15.2, P['wall'])
        J.wall_windows(J.Frame(b, cx - 4.5, -D / 2 - 1.5, 0), 9.0, 0, 4, 3.8, 3.0, P, ww=1.4, wh=2.2, quoin=False)
        b.tri_prism(cx - 4.8, cx + 4.8, 15.2, 3.2, -D / 2 - 1.7, -D / 2 + .5, P['trim'])
    for k in range(6):                                                                 # 正门花岗岩台阶 + 门廊
        b.box(-6 + k * .2, 6 - k * .2, -D / 2 - 3 - 5 + k * .5, -D / 2 - 3, 0, (k + 1) * .2, P['stone'])
    for x in (-4.5, -1.5, 1.5, 4.5):
        b.cyl(x, -D / 2 - 4.6, 1.2, .35, 4.2, P['trim'], n=10)
    b.box(-5.5, 5.5, -D / 2 - 5.4, -D / 2 - 3, 5.4, 6.0, P['trim'])
    # 中央塔楼：凸出 3 米，七层，每层正中一个阳台
    tx0, tx1, ty0, ty1 = -11, 11, -D / 2 - 3, D / 2 - 2
    for F, L, side in J.faces(b, tx0, tx1, ty0, ty1):
        J.wall_windows(F, L, 0, 7, 3.8, 3.6, P, ww=1.6, wh=2.3, top_arch=True, quoin=True)
    for f in range(1, 7):
        Q.balustrade(b, -4, 4, ty0 - 1.2, f * 3.8, .9, P)
        b.box(-4.2, 4.2, ty0 - 1.4, ty0, f * 3.8 - .25, f * 3.8, P['trim'])
    z = 7 * 3.8
    b.box(tx0 - .3, tx1 + .3, ty0 - .3, ty1 + .3, z, z + .6, P['trim'])
    J.curved_hip(b, tx0, tx1, ty0, ty1, z + .6, 2.8, 2.0, 1.0, P, ridge=.2, N=16)
    ix0, ix1, iy0, iy1 = -8, 8, ty0 + 3, ty1 - 3
    for F, L, side in J.faces(b, ix0, ix1, iy0, iy1):
        J.wall_windows(F, L, z + 1.6, 1, 3.6, 2.6, P, ww=1.3, wh=2.2, quoin=False)
    J.curved_hip(b, ix0, ix1, iy0, iy1, z + 5.2, 2.4, 1.8, 1.0, P, ridge=.2, N=16)
    jx0, jx1, jy0, jy1 = -5, 5, iy0 + 2.5, iy1 - 2.5
    for F, L, side in J.faces(b, jx0, jx1, jy0, jy1):
        J.wall_windows(F, L, z + 6.8, 1, 3.4, 2.4, P, ww=1.2, wh=2.0, quoin=False)
    J.curved_hip(b, jx0, jx1, jy0, jy1, z + 10.2, 3.6, 1.6, 1.0, P, ridge=.35, tail=True, N=16)
    return b


# ---------------------------------------------------------------------
# 厦门轮渡码头（鹭江道 15 号）
# 卫星图（GCJ 偏移改正后）：岸边一长条候船楼（约 76 × 12 米，深灰屋面），朝海一侧一排白顶的有盖栈桥斜着伸出去，
#       接到两座白顶长趸船上（约 50 × 14 米），白色渡轮靠在趸船外侧。
# 百度街景（只看不用）：临鹭江道一侧是带大榕树的广场，前面一长溜灰色平顶钢雨棚；候船楼一两层、灰白墙、低调。
# 位置都按 OSM（候船楼、两座趸船、六条栈桥），存在 lundu_fp.json。整个模型放在海平面（y=0），候船楼下半截埋进岸里。
# ---------------------------------------------------------------------
def lundu():
    import json
    fp = json.load(open(os.path.join(HERE, 'lundu_fp.json'), encoding='utf-8'))
    b = Q.Builder()
    WL, WL2, RF, RF2 = mc('#e2e4e2', Q.STUCCO), mc('#c9ccca', Q.STUCCO), mc('#7d8286', Q.CONC), mc('#93989b', Q.CONC)
    GD, HU, DK, WR = mc('#33444c', Q.GLASS), mc('#3e4448', Q.GLASS), mc('#a9aba7', Q.CONC), mc('#f1f2ef', Q.STUCCO)
    ST, FD = mc('#8d9295', Q.GLASS), mc('#1c1c1c', Q.GLASS)
    T = fp['term']; xs = [p[0] for p in T]; ys = [p[1] for p in T]
    x0, x1, y0, y1 = min(xs), max(xs), min(ys), max(ys)
    H1, H2 = 5.6, 9.4
    # 候船楼：两层灰白墙，上下两道玻璃带，深灰屋面，中间一段抬高的屋顶
    b.box(x0, x1, y0, y1, 0, H2, WL)
    for F, L, side in J.faces(b, x0, x1, y0, y1):
        F.box(1.0, L - 1.0, -.08, 0, 2.2, H1 - .6, GD, skip=('back',))
        F.box(1.0, L - 1.0, -.08, 0, H1 + .6, H2 - .9, GD, skip=('back',))
        k = 1.0
        while k < L - .5:
            F.box(k - .25, k + .25, -.14, 0, 2.2, H2 - .9, WL2, skip=('back',)); k += 4.0
        F.box(-.2, L + .2, -.35, 0, H1 - .6, H1 + .6, WL, skip=('back',))
    b.box(x0 - .4, x1 + .4, y0 - .4, y1 + .4, H2, H2 + .5, RF)
    b.box(x0 + 14, x1 - 14, y0 + 2, y1 - 2, H2 + .5, H2 + 2.2, RF2)
    # 朝海一侧的有盖走廊、临街一侧长雨棚（街景：灰色平顶钢棚）
    for ya, yb, z in ((y0 - 4.5, y0, 5.2), (y1, y1 + 9.0, 4.6)):
        b.box(x0, x1, ya, yb, z, z + .35, RF2)
        yp = ya + .5 if ya < y0 else yb - .5
        k = x0 + 1
        while k <= x1:
            b.box(k - .12, k + .12, yp - .12, yp + .12, 0, z, ST); k += 6.0
    # 栈桥：从候船楼朝海那面斜着接到趸船上；有盖（白顶）、两侧栏杆
    for g in fp['gang']:
        (ax, ay), (bx, by) = g[-1], g[0]                                                       # 岸边 → 趸船
        ay = max(ay, y0 - 4.5)
        Lg = math.hypot(bx - ax, by - ay); ang = math.degrees(math.atan2(by - ay, bx - ax))
        F = J.Frame(b, ax, ay, ang)
        za, zb = 2.4, 1.3
        F.poly([(0, -2.0, za), (Lg, -2.0, zb), (Lg, 2.0, zb), (0, 2.0, za)], DK)          # 桥面（朝上）
        F.poly([(0, -2.0, za - .5), (Lg, -2.0, zb - .5), (Lg, -2.0, zb), (0, -2.0, za)], HU)
        F.poly([(Lg, 2.0, zb - .5), (0, 2.0, za - .5), (0, 2.0, za), (Lg, 2.0, zb)], HU)
        J.both(F, [(0, -2.4, za + 3.2), (Lg, -2.4, zb + 3.2), (Lg, 2.4, zb + 3.2), (0, 2.4, za + 3.2)], WR)   # 白色顶棚
        k = 0.0
        while k <= Lg + .01:
            z = za + (zb - za) * k / Lg
            for s in (-1, 1):
                F.box(k - .1, k + .1, s * 2.1 - .1, s * 2.1 + .1, z, z + 3.2, ST)
            k += 4.0
        for s in (-1, 1):
            J.both(F, [(0, s * 2.0, za + .9), (Lg, s * 2.0, zb + .9), (Lg, s * 2.0, zb + 1.1), (0, s * 2.0, za + 1.1)], WR)
    # 两座趸船：深灰船体、浅灰甲板、白色长顶棚、外侧黑色护舷
    for R in fp['pons']:
        R = [tuple(p) for p in R]; n = len(R)
        for i in range(n):
            (ax, ay), (bx, by) = R[i], R[(i + 1) % n]
            b.poly([(ax, ay, -1.2), (bx, by, -1.2), (bx, by, 1.0), (ax, ay, 1.0)], HU)
        b.poly([(x, y, 1.0) for x, y in R], DK)
        I_ = _inset(R, 1.2)
        J.both(b, [(x, y, 4.6) for x, y in I_], WR)
        for i in range(n):
            (ax, ay), (bx, by) = I_[i], I_[(i + 1) % n]
            Lg = math.hypot(bx - ax, by - ay)
            for k in range(int(Lg / 6.0) + 1):
                t = k * 6.0 / max(Lg, 1e-6)
                if t > 1: break
                px, py = ax + (bx - ax) * t, ay + (by - ay) * t
                b.box(px - .12, px + .12, py - .12, py + .12, 1.0, 4.6, ST)
            (ox, oy), (qx, qy) = R[i], R[(i + 1) % n]
            Lo = math.hypot(qx - ox, qy - oy)
            for k in range(1, int(Lo / 3.0)):
                t = k * 3.0 / Lo; px, py = ox + (qx - ox) * t, oy + (qy - oy) * t
                b.cyl(px, py, -.4, .3, .9, FD, n=8)
        cxp = sum(p[0] for p in R) / n; cyp = sum(p[1] for p in R) / n                          # 趸船上的小候船亭
        b.box(cxp - 8, cxp + 8, cyp - 3, cyp + 3, 1.0, 3.8, WL)
        b.box(cxp - 7.6, cxp + 7.6, cyp - 3.05, cyp - 3.0, 1.6, 3.2, GD)
    return b


# =====================================================================
# 第二批（照维基共享资源实景照片）
# =====================================================================
def eband(b, cx, cy, A, B, n, col):
    """椭圆台的一圈侧面：A、B 是 (rx, ry, z)，下圈 A、上圈 B。"""
    p = lambda R, a: (cx + R[0] * math.cos(a), cy + R[1] * math.sin(a), R[2])
    for k in range(n):
        a0, a1 = 2 * math.pi * k / n, 2 * math.pi * (k + 1) / n
        b.poly([p(A, a0), p(A, a1), p(B, a1), p(B, a0)], col)


def ecap(b, cx, cy, R, n, col, down=False):
    pts = [(cx + R[0] * math.cos(2 * math.pi * k / n), cy + R[1] * math.sin(2 * math.pi * k / n), R[2]) for k in range(n)]
    b.poly(pts[::-1] if down else pts, col)


# ---------------------------------------------------------------------
# 厦门国际会议展览中心（1998）
# 照片：正面是一长排白色横向条带的大楼（四层，每层一道深色玻璃带 + 一道白色挑檐），底层一排柱廊和雨棚；
#       正中凸出一段玻璃大厅，顶上是会展中心最有名的「飞碟」——白色的椭圆大屋盖，下小上大往外张开，
#       腰上一圈深色玻璃带，下面托着一圈玻璃鼓座；夜里飞碟整圈打亮。楼后面是一排排筒拱屋顶的展厅。
# OSM：主楼 426 × 171 米。
# ---------------------------------------------------------------------
def huizhan():
    b = Q.Builder()
    WH = mc('#eeeeea', Q.STUCCO); WH2 = mc('#f6f6f2', Q.STUCCO); GL = mc('#34505e', Q.GLASS); GL2 = mc('#557a88', Q.GLASS)
    SOF = mc('#d4d6d3', Q.STUCCO); MET = mc('#aab0b3', Q.GLASS); ROOF = mc('#c9ccca', Q.CONC); DK = mc('#28343a', Q.GLASS)
    L, H, NF = 420.0, 24.0, 4
    wy0, wy1 = -58.0, 30.0                       # 主楼进深
    fh = H / NF
    # 主楼：白色横条带
    b.box(-L / 2, L / 2, wy0, wy1, 0, H, WH, skip=('bottom',))
    for F, Lw, side in J.faces(b, -L / 2, L / 2, wy0, wy1):
        for f in range(NF):
            z = f * fh
            F.box(.5, Lw - .5, -.2, 0, z + fh * .25, z + fh * .8, GL, skip=('back',))                 # 玻璃带
            F.box(0, Lw, -1.1, 0, z + fh * .84, z + fh * .97, WH2, skip=('back',))                  # 白色挑檐
            for k in range(int(Lw / 4.5) + 1):
                xk = min(Lw - .6, .5 + k * 4.5)
                F.box(xk - .1, xk + .1, -.35, 0, z + fh * .25, z + fh * .8, WH2, skip=('back',))   # 竖梃
    b.box(-L / 2 - .3, L / 2 + .3, wy0 - .3, wy1 + .3, H, H + 1.2, WH2)                                # 女儿墙
    for x in range(-207, 208, 9):                                                                      # 竖向白色壁柱（立面上一道道竖线）
        if abs(x) < 64: continue
        for y, sk in ((wy0, ('back',)), (wy1, ('front',))):
            b.box(x - .45, x + .45, y - (1.3 if y == wy0 else 0), y + (0 if y == wy0 else 1.3), 0, H + 1.2, WH2, skip=sk)
    for x in range(-190, 191, 38):                                                                     # 屋顶设备
        if abs(x) < 70: continue
        b.box(x - 6, x + 6, -20, -8, H + 1.2, H + 3.6, mc('#b9bdbe', Q.CONC))
        b.box(x - 3, x + 3, 0, 8, H + 1.2, H + 2.6, mc('#a9aeb0', Q.CONC))
    # 底层柱廊 + 雨棚
    for x in range(-200, 201, 10):
        b.cyl(x, wy0 - 7, 0, .45, 8.5, WH2, n=10)
    b.box(-205, 205, wy0 - 9, wy0, 8.5, 9.2, WH2)
    b.box(-205, 205, wy0 - 9, wy0, 8.3, 8.5, SOF)
    # 后面的展厅：筒拱屋顶
    hy0, hy1, hh, N = wy1, 82.0, 17.0, 16
    for F, Lw, side in J.faces(b, -200, 200, hy0, hy1):
        if side == 'front':
            continue
        F.box(0, Lw, -.05, .2, 0, hh, WH)
        if side == 'back':
            for k in range(int(Lw / 8)):
                F.box(2 + k * 8, 6 + k * 8, -.2, 0, 2, 12, GL2, skip=('back',))
    for x0, x1 in ((-200, -67), (-67, 67), (67, 200)):
        pts = [(hy0 + (hy1 - hy0) * i / N, hh + 7 * math.sin(math.pi * i / N)) for i in range(N + 1)]
        for i in range(N):
            (ya, za), (yb, zb) = pts[i], pts[i + 1]
            b.poly([(x0, ya, za), (x0, yb, zb), (x1, yb, zb), (x1, ya, za)], ROOF)
        for xx, flip in ((x0, True), (x1, False)):
            tri = [(xx, y, z) for y, z in pts]
            b.poly(tri[::-1] if not flip else tri, WH)
        b.box(x1 - .6, x1 + .6, hy0, hy1, hh, hh + 7.6, WH2)                                          # 拱之间的白色分隔
    # 正中凸出的玻璃大厅
    cx0, cx1, cy0 = -62.0, 62.0, -74.0
    b.box(cx0, cx1, cy0, wy0, 0, H + 1.2, WH, skip=('bottom', 'back'))
    b.box(cx0 + 4, cx1 - 4, cy0 - .3, cy0, 1, H - 1, GL, skip=('back',))
    for k in range(41):
        x = cx0 + 4 + k * (cx1 - cx0 - 8) / 40
        b.box(x - .12, x + .12, cy0 - .6, cy0, 1, H - 1, MET, skip=('back',))
    for z in range(4, int(H), 4):
        b.box(cx0 + 4, cx1 - 4, cy0 - .5, cy0, z - .1, z + .1, MET, skip=('back',))
    b.box(-40, 40, cy0 - 16, cy0, 10, 10.8, WH2)                                                       # 大门雨棚
    for x in (-36, -18, 0, 18, 36):
        b.cyl(x, cy0 - 14, 0, .6, 10, WH2, n=12)
    # 飞碟：玻璃鼓座 + 下小上大的白色椭圆屋盖，腰上一圈深色玻璃
    sx, sy, n = 0.0, -22.0, 64
    eband(b, sx, sy, (40, 30, H + 1.2), (40, 30, 31), n, GL2)
    for k in range(32):
        a = 2 * math.pi * k / 32
        b.box(sx + 40.3 * math.cos(a) - .15, sx + 40.3 * math.cos(a) + .15, sy + 30.3 * math.sin(a) - .15, sy + 30.3 * math.sin(a) + .15, H + 1.2, 31, MET)
    ecap(b, sx, sy, (44, 33, 31), n, SOF, down=True)
    eband(b, sx, sy, (44, 33, 31), (56, 40, 36), n, WH)
    eband(b, sx, sy, (56, 40, 36), (64, 44.5, 39), n, DK)
    eband(b, sx, sy, (64, 44.5, 39), (76, 52, 44.5), n, WH)
    eband(b, sx, sy, (76, 52, 44.5), (76, 52, 45.4), n, WH2)
    eband(b, sx, sy, (76, 52, 45.4), (72, 49, 45.6), n, WH2)
    ecap(b, sx, sy, (72, 49, 45.6), n, ROOF)
    eband(b, sx, sy, (36, 22, 45.6), (24, 14, 48.0), n, WH2)
    ecap(b, sx, sy, (24, 14, 48.0), n, WH2)
    return b


# ---------------------------------------------------------------------
# 鼓浪屿钢琴码头
# 照片：两层白色码头楼；左边一段顶上是一道向上弯起的白色弧形屋盖（像掀开的琴盖），下面一排浅色竖向百叶，
#       金色大字「鼓浪屿」挂在百叶上（游戏里另挂）；右边一段平顶，出挑的白色屋檐，窗户是灰色横百叶；底层玻璃门。
#       水上是几条浮码头，上面撑着白色弧形膜结构雨棚；海里礁石上一座红白相间的航标灯塔（游戏里另做）。
# ---------------------------------------------------------------------
def gangqin():
    b = Q.Builder()
    WH = mc('#f3f2ee', Q.STUCCO); WH2 = mc('#fbfbf8', Q.STUCCO); GL = mc('#3e5660', Q.GLASS); LV = mc('#d9d2c0', Q.STUCCO); LVD = mc('#5a5a52', Q.GLASS)
    GRL = mc('#8f9594', Q.GLASS); RL = mc('#c9cdcf', Q.GLASS); PAV = mc('#b9b4aa', Q.GRANITE)
    # 左段：两层，楼上是百叶
    x0, x1, y0, y1 = -15.0, 0.5, -6.0, 6.0
    b.box(x0, x1, y0, y1, 0, 8.2, WH, skip=('bottom',))
    for k in range(6):                                                               # 底层玻璃门
        xa = x0 + 1 + k * 2.3
        b.box(xa, xa + 1.9, y0 - .08, y0, .2, 3.4, GL, skip=('back',))
    b.box(x0 - .3, x1, y0 - .5, y0, 3.8, 4.2, WH2, skip=('back',))
    # 弧形屋盖：从左边檐口往右弯上去，右端翘起出挑
    N = 20
    prof = [(x0 - 1.0 + (x1 + 1.6 - x0) * i / N, 8.2 + 4.4 * math.sin(math.pi * .92 * i / N) + (i / N) ** 6 * 1.2) for i in range(N + 1)]
    for i in range(N):
        (xa, za), (xb, zb) = prof[i], prof[i + 1]
        b.poly([(xa, y0 - 1.0, za + .5), (xa, y1 + 1.0, za + .5), (xb, y1 + 1.0, zb + .5), (xb, y0 - 1.0, zb + .5)], WH2)     # 顶面
        b.poly([(xa, y0 - 1.0, za), (xb, y0 - 1.0, zb), (xb, y1 + 1.0, zb), (xa, y1 + 1.0, za)], WH)                       # 底面
        for yy, fl in ((y0 - 1.0, False), (y1 + 1.0, True)):
            q = [(xa, yy, za), (xb, yy, zb), (xb, yy, zb + .5), (xa, yy, za + .5)]
            b.poly(q[::-1] if fl else q, WH2)
    for yy, fl in ((y0 - .2, False), (y1 + .2, True)):                              # 屋盖下面的山墙：一排竖百叶
        for i in range(N):
            (xa, za), (xb, zb) = prof[i], prof[i + 1]
            if xa < x0 or xb > x1:
                continue
            q = [(xa, yy, 8.2), (xb, yy, 8.2), (xb, yy, zb), (xa, yy, za)]
            b.poly(q[::-1] if fl else q, LVD)
        k = x0 + .3
        while k < x1 - .2:
            xm = k + .11; i = max(0, min(N - 1, int((xm - prof[0][0]) / (prof[1][0] - prof[0][0]))))
            zt = prof[i][1] + (prof[i + 1][1] - prof[i][1]) * (xm - prof[i][0]) / (prof[i + 1][0] - prof[i][0]) - .05
            b.box(k, k + .22, yy - .25, yy + .25, 4.2, zt, LV)
            k += .55
    # 右段：平顶，出挑屋檐，灰色横百叶窗
    rx0, rx1 = 0.5, 14.0
    b.box(rx0, rx1, y0 + .5, y1, 0, 8.0, WH, skip=('bottom',))
    b.box(rx0, rx1 + 1.2, y0 - 1.6, y1 + .5, 8.0, 8.8, WH2)
    for zz in (1.0, 4.8):
        for k in range(4):
            xa = rx0 + 1 + k * 3.2
            b.box(xa, xa + 2.6, y0 + .42, y0 + .5, zz, zz + 2.4, GRL, skip=('back',))
            for s in range(8):
                b.box(xa, xa + 2.6, y0 + .3, y0 + .5, zz + .15 + s * .3, zz + .25 + s * .3, RL, skip=('back',))
    for x in (rx0 + .5, rx1 + 1):                                                      # 楼顶栏杆
        b.box(x - .05, x + .05, y0 - 1.5, y1 + .4, 8.8, 9.9, RL)
    b.box(rx0 + .5, rx1 + 1, y0 - 1.55, y0 - 1.45, 9.8, 9.9, RL)
    for k in range(int((rx1 + .5 - rx0) / 1.2)):
        x = rx0 + .5 + k * 1.2
        b.box(x - .03, x + .03, y0 - 1.53, y0 - 1.47, 8.8, 9.85, RL)
    b.box(x0 - 3, rx1 + 3, y0 - 6, y1 + 2, -.4, .05, PAV, skip=('bottom',))
    return b


def gqpont():
    """浮码头：深灰船体、白色甲板，上面两组白色弧形膜雨棚（每组两跨）。长边沿 X。"""
    b = Q.Builder()
    HU = mc('#3b4246', Q.GLASS); DE = mc('#d9d6cf', Q.CONC); MB = mc('#f7f7f4', Q.STUCCO); PO = mc('#c4c9cb', Q.GLASS); FE = mc('#1c1c1c', Q.GLASS)
    L, W = 24.0, 8.0
    b.box(-L / 2, L / 2, -W / 2, W / 2, -1.4, .7, HU)
    b.box(-L / 2 + .2, L / 2 - .2, -W / 2 + .2, W / 2 - .2, .7, .8, DE)
    for x in range(-11, 12, 2):
        for s in (-1, 1):
            b.cyl(x, s * (W / 2 + .25), -.5, .3, .9, FE, n=8)
    for gx in (-6.0, 6.0):
        for sx in (-1, 1):
            xa, xb = gx + (sx - 1) * 2.8 / 1, gx + (sx + 1) * 2.8 / 1
            xa, xb = (gx - 5.4, gx) if sx < 0 else (gx, gx + 5.4)
            M = 10
            pr = [(xa + (xb - xa) * i / M, 3.0 + 1.9 * math.sin(math.pi * i / M)) for i in range(M + 1)]
            for i in range(M):
                (x_a, z_a), (x_b, z_b) = pr[i], pr[i + 1]
                J.both(b, [(x_a, -W / 2 + .4, z_a + (.5 if i in (0,) else 0)), (x_b, -W / 2 + .4, z_b), (x_b, W / 2 - .4, z_b), (x_a, W / 2 - .4, z_a)], MB)
        for x in (gx - 5.4, gx, gx + 5.4):
            for y in (-W / 2 + .5, W / 2 - .5):
                b.cyl(x, y, .8, .1, 2.3, PO, n=8)
    return b


# ---------------------------------------------------------------------
# 菽庄花园的六角亭（渡月亭、真率亭）：花岗岩台基，六根白色石柱，柱间美人靠，灰瓦六角攒尖顶，角上翘
# ---------------------------------------------------------------------
def pavilion():
    b = Q.Builder()
    P = J.pal('#ebe8e0', Q.GRANITE, '#f4f2ec', '#bdb7aa', '#33413f', '#9a4a33', '#646b6b', '#757c7b', '#5a5248', '#5a3a2a', '#cfc9bd')
    P['col'] = mc('#eeebe4', Q.GRANITE)
    r = 2.6
    hexp = lambda R, z: [(R * math.cos(math.pi / 3 * k), R * math.sin(math.pi / 3 * k), z) for k in range(6)]
    b.poly(hexp(r + .6, .45), P['stone'])
    for k in range(6):
        a, c = hexp(r + .6, 0)[k], hexp(r + .6, 0)[(k + 1) % 6]
        b.poly([a, c, (c[0], c[1], .45), (a[0], a[1], .45)], P['stone'])
    for k, (x, y, _) in enumerate(hexp(r, 0)):
        b.cyl(x, y, .45, .16, 3.1, P['col'], n=10)
        if k != 4:                                                                 # 美人靠（留一边当入口）
            nx_, ny_, _ = hexp(r, 0)[(k + 1) % 6]
            for zz in (.9, 1.35):
                J.both(b, [(x, y, zz), (nx_, ny_, zz), (nx_, ny_, zz + .08), (x, y, zz + .08)], P['trim'])
            J.both(b, [(x * .9, y * .9, .9), (nx_ * .9, ny_ * .9, .9), (nx_, ny_, .95), (x, y, .95)], P['trim'])
    for k in range(6):
        a, c = hexp(r + .15, 3.4)[k], hexp(r + .15, 3.4)[(k + 1) % 6]
        b.poly([(a[0], a[1], 3.4), (c[0], c[1], 3.4), (c[0], c[1], 3.85), (a[0], a[1], 3.85)], P['trim'])
    oct_roof(b, r + .1, 3.9, 2.4, 1.0, 1.1, P, N=6, seg=5)
    b.cyl(0, 0, 6.5, .22, .5, P['stone'], n=8); b.cyl(0, 0, 7.0, .12, .5, P['stone'], n=8)
    return b


# ---------------------------------------------------------------------
# 中山公园南门（1920 年代）
# 照片：米白色花岗岩三拱门——正中一个大拱、两边各一个小拱；拱间立白色壁柱；
#       中间门楼高起，上面两重绿色琉璃瓦翘角屋顶，屋顶下一圈绿色花格栏板和门匾；两翼各一个绿琉璃翘角小屋顶。
# ---------------------------------------------------------------------
def zsgate():
    b = Q.Builder()
    P = J.pal('#e9e3d5', Q.GRANITE, '#f5f2ea', '#cfc8b8', '#2d3b38', '#9a4a33', '#3f7d55', '#4e8f63', '#e3ddcf', '#2d3b38', '#d8d1c1')
    ST, CS, GRN, WHT = P['wall'], P['reveal'], mc('#3f7d55', Q.GLASS), P['trim']
    y0, y1 = -2.6, 2.6
    # 两翼：外侧墩 + 小拱（拱顶 6.4）+ 拱上墙，翼顶 8.6
    for s in (-1, 1):
        xo, xi = s * 14.0, s * 7.0
        a0, a1 = sorted((s * 11.6, s * 7.4))
        b.box(min(xo, s * 11.6), max(xo, s * 11.6), y0, y1, 0, 8.6, ST)
        Q.Builder.arch_panel(b, a0, a1, 6.4, y0, y1, ST, CS, n=12)
        b.box(a0, a1, y0, y1, 6.4, 8.6, ST)
        b.box(min(xo, xi) - .3, max(xo, xi) + .3, y0 - .3, y1 + .3, 8.6, 9.0, WHT)
        for xx in (s * 13.6, s * 7.8):                                                   # 白色壁柱
            b.box(xx - .35, xx + .35, y0 - .35, y0, 0, 8.4, WHT, skip=('back',))
            b.box(xx - .35, xx + .35, y1, y1 + .35, 0, 8.4, WHT, skip=('front',))
        for k in range(5):                                                               # 绿色花格栏板
            xx = min(xo, xi) + .8 + k * 1.3
            b.box(xx, xx + .9, y0 - .12, y0, 7.0, 8.1, GRN, skip=('back',))
        J.curved_hip(b, min(xo, xi), max(xo, xi), y0 + .2, y1 - .2, 9.0, 1.7, 1.0, .6, P, ridge=.3, N=12)
    # 中间门楼：两个内墩 + 大拱（拱顶 9.6）+ 拱上墙到 12.2
    for s in (-1, 1):
        b.box(min(s * 7.0, s * 4.2), max(s * 7.0, s * 4.2), y0 - .4, y1 + .4, 0, 12.2, ST)
        for yy, sk in ((y0 - .75, ('back',)), (y1 + .4, ('front',))):
            b.box(s * 5.6 - .45, s * 5.6 + .45, yy, yy + .35, 0, 11.8, WHT, skip=sk)
    Q.Builder.arch_panel(b, -4.2, 4.2, 9.6, y0, y1, ST, CS, n=16)
    b.box(-4.2, 4.2, y0, y1, 9.6, 12.2, ST)
    b.box(-2.6, 2.6, y0 - .55, y0 - .4, 10.0, 11.6, mc('#2f4a3e', Q.GLASS))              # 门匾（字游戏里另挂）
    b.box(-7.4, 7.4, y0 - .7, y1 + .7, 12.2, 12.7, WHT)
    J.curved_hip(b, -7.0, 7.0, y0 - .2, y1 + .2, 12.7, 1.9, 1.3, .8, P, ridge=.3, N=14)
    # 上层小亭
    b.box(-3.8, 3.8, -1.6, 1.6, 13.8, 15.8, ST)
    for k in range(5):
        xx = -3.4 + k * 1.4
        b.box(xx, xx + 1.0, -1.72, -1.6, 14.1, 15.5, GRN, skip=('back',))
        b.box(xx, xx + 1.0, 1.6, 1.72, 14.1, 15.5, GRN, skip=('front',))
    b.box(-4.1, 4.1, -1.9, 1.9, 15.8, 16.2, WHT)
    J.curved_hip(b, -3.8, 3.8, -1.6, 1.6, 16.2, 2.1, 1.1, .9, P, ridge=.25, N=12)
    return b


# ---------------------------------------------------------------------
# 曾厝垵牌坊
# 照片：巷口两边是红砖楼（镂空花砖墙），中间横架一道门楼——两根红砖门墩、厚红砖横梁嵌砖色匾，
#       上面一排深褐木格栅和深灰瓦小屋顶（2026 年按 2020 年实景照片重做，原来是红瓦燕尾脊）。
# ---------------------------------------------------------------------
def zcagate():
    # 照片（维基共享资源「曾厝垵092633」）：两根素面红砖方墩（底下一圈花岗岩勒脚），墩顶架一道厚红砖横梁，梁正中嵌一块砖色凹进去的匾（深色大字「曾厝垵」，游戏里另挂）；
    # 梁上是一排深褐木格栅（中间一条小横额），最上面一道深灰瓦小屋顶，屋脊两头微微起翘
    b = Q.Builder()
    P = J.pal('#b35e40', Q.BRICK, '#d8d0c0', '#b3ad9f', '#2c3634', '#b35e40', '#55595b', '#4a4d4f', '#3a2c24', '#4a2e22', '#cfc7b6')
    BR, GR, PL, WD = P['brick'], P['stone'], mc('#9a553c', Q.BRICK), mc('#3b2a22', Q.STUCCO)
    for s in (-1, 1):
        x0, x1 = sorted((s * 3.7, s * 5.3))
        b.box(x0 - .05, x1 + .05, -.85, .85, 0, .6, GR)                                # 花岗岩勒脚
        b.box(x0, x1, -.8, .8, .6, 5.6, BR)
        b.box(x0 - .05, x1 + .05, -.85, .85, 5.45, 5.6, GR)                              # 墩顶压一道石条
    b.box(-5.5, 5.5, -.9, .9, 5.6, 7.0, BR)                                             # 红砖横梁
    b.box(-2.9, 2.9, -.95, -.9, 5.85, 6.8, PL)                                          # 匾：砖色凹框（前后各一块）
    b.box(-2.9, 2.9, .9, .95, 5.85, 6.8, PL)
    b.box(-5.5, 5.5, -.92, .92, 7.0, 7.12, GR)
    # 木格栅：上下框 + 竖棂 + 两道横棂，中间一条小横额
    b.box(-5.2, 5.2, -.3, .3, 7.12, 7.25, WD); b.box(-5.2, 5.2, -.3, .3, 8.25, 8.4, WD)
    for k in range(27):
        x = -5.1 + k * 10.2 / 26
        b.box(x - .05, x + .05, -.18, .18, 7.25, 8.25, WD)
    for z in (7.55, 7.95):
        b.box(-5.2, 5.2, -.15, .15, z - .04, z + .04, WD)
    b.box(-1.3, 1.3, -.34, .34, 7.45, 8.05, mc('#2a1e18', Q.STUCCO))
    for s in (-1, 1):
        b.box(s * 5.2 - .2, s * 5.2 + .2, -.4, .4, 7.12, 8.4, BR)
    J.curved_hip(b, -5.4, 5.4, -.55, .55, 8.4, .75, .55, .22, P, ridge=.08, N=14)    # 深灰瓦小屋顶，起翘很小
    return b


# =====================================================================
# 第三批（照维基共享资源实景照片）
# =====================================================================
def slab(b, xa, xb, z0, topf, y0, y1, col, n=12, ends=True, bottom=False):
    """一段墙：x 从 xa 到 xb，底在 z0，顶高按 topf(x) 变（斜顶、弧顶）；前面 y0、后面 y1。"""
    xs = [xa + (xb - xa) * i / n for i in range(n + 1)]
    for i in range(n):
        x0, x1 = xs[i], xs[i + 1]; t0, t1 = topf(x0), topf(x1)
        b.poly([(x0, y0, z0), (x1, y0, z0), (x1, y0, t1), (x0, y0, t0)], col)
        b.poly([(x1, y1, z0), (x0, y1, z0), (x0, y1, t0), (x1, y1, t1)], col)
        b.poly([(x0, y0, t0), (x1, y0, t1), (x1, y1, t1), (x0, y1, t0)], col)
        if bottom:
            b.poly([(x0, y1, z0), (x1, y1, z0), (x1, y0, z0), (x0, y0, z0)], col)
    if ends:
        b.poly([(xa, y1, z0), (xa, y0, z0), (xa, y0, topf(xa)), (xa, y1, topf(xa))], col)
        b.poly([(xb, y0, z0), (xb, y1, z0), (xb, y1, topf(xb)), (xb, y0, topf(xb))], col)


# ---------------------------------------------------------------------
# 厦门大学西校门
# 照片：一整堵粗凿花岗岩大石墙，顶边中间低、两头慢慢翘高；正中开一个宽大的长方形门洞，
#       门洞上方一道横梁，梁上金色大字「厦门大学」（游戏里另挂），梁下伸出一片薄薄的混凝土雨棚。
# ---------------------------------------------------------------------
def xmgate():
    b = Q.Builder()
    G = mc('#a39b8e', Q.GRANITE); G2 = mc('#8f887c', Q.GRANITE); CON = mc('#d8d4cb', Q.CONC); DK = mc('#3a3c3c', Q.GLASS)
    W, Y0, Y1, OW, OH = 22.0, -3.0, 3.0, 8.5, 6.2
    top = lambda x: 9.4 + 2.8 * (abs(x) / W) ** 1.7
    slab(b, -W, -OW, 0, top, Y0, Y1, G, n=10)
    slab(b, OW, W, 0, top, Y0, Y1, G, n=10)
    slab(b, -OW, OW, OH, top, Y0, Y1, G, n=8, ends=False, bottom=True)
    for xx, s in ((-OW, 1), (OW, -1)):                                               # 门洞两侧内壁
        q = [(xx, Y0, 0), (xx, Y1, 0), (xx, Y1, OH), (xx, Y0, OH)]
        b.poly(q if s > 0 else q[::-1], G)
    # 粗凿石块的横缝：一道道浅色/深色的石带
    for z in (1.6, 3.4, 5.2, 7.2, 9.0):
        for xa_, xb_ in ((-W, -OW), (OW, W)):
            b.box(xa_ + .05, xb_ - .05, Y0 - .06, Y0, z - .05, z + .05, G2, skip=('back',))
            b.box(xa_ + .05, xb_ - .05, Y1, Y1 + .06, z - .05, z + .05, G2, skip=('front',))
    b.box(-OW - .2, OW + .2, Y0 - .25, Y0, OH + .3, OH + 2.2, G2, skip=('back',))        # 横梁（字牌底）
    b.box(-OW - .4, OW + .4, Y0 - 2.4, Y1 + 2.4, OH - .35, OH, CON)                       # 薄雨棚
    b.box(-OW, OW, Y0 - .02, Y1 + .02, -.02, .02, DK)
    return b


# ---------------------------------------------------------------------
# 厦门市园林植物园大门
# 照片：一堵白色平顶门墙，顶上一道出挑的灰色薄檐；正中一个大大的红褐色方框，框里两侧是竖条栅栏、中间是通道；
#       方框上方白墙上一行字「厦门市园林植物园」（游戏里另挂）。
# ---------------------------------------------------------------------
def zwgate():
    b = Q.Builder()
    WH = mc('#efede6', Q.STUCCO); RB = mc('#7a3a26', Q.GLASS); GR = mc('#8e9291', Q.CONC); BAR = mc('#5a2c1e', Q.GLASS); ST = mc('#b8b2a6', Q.GRANITE)
    W, Y0, Y1, H = 16.0, -1.6, 1.6, 8.4
    FX, FH = 7.4, 6.4
    b.box(-W, -FX, Y0, Y1, 0, H, WH)
    b.box(FX, W, Y0, Y1, 0, H, WH)
    b.box(-FX, FX, Y0, Y1, FH, H, WH)
    b.box(-W - .9, W + .9, Y0 - 1.1, Y1 + 1.1, H, H + .45, GR)                         # 出挑薄檐
    for x0, x1 in ((-FX, -FX + .9), (FX - .9, FX)):                                     # 红褐色方框
        b.box(x0, x1, Y0 - .35, Y1 + .35, 0, FH, RB)
    b.box(-FX, FX, Y0 - .35, Y1 + .35, FH - .9, FH, RB)
    for s in (-1, 1):                                                                  # 框里两侧的竖条栅栏
        x = s * 3.2
        while abs(x) < FX - .9:
            b.box(x - .06, x + .06, -.06, .06, 0, FH - .9, BAR)
            x += s * .32
        b.box(min(s * 3.2, s * (FX - .9)), max(s * 3.2, s * (FX - .9)), -.08, .08, FH - 1.3, FH - 1.15, BAR)
    for s in (-1, 1):                                                                  # 门口两侧花岗岩花池
        b.box(s * 9 - 2, s * 9 + 2, Y0 - 3, Y0 - 1.6, 0, .7, ST)
    return b


# ---------------------------------------------------------------------
# 白鹭女神像（筼筜湖白鹭洲）
# 照片：一块粗犷的大花岗岩上，坐着一位长发少女，汉白玉白色；腰背挺直、仰着头，
#       左手高高举起，手上停着一只展翅的白鹭；右手放在膝上，双腿侧着收在身旁。
# 人物用变形球（metaball）捏出来，转成网格后再拼进石座。
# ---------------------------------------------------------------------
def goddess():
    b = Q.Builder()
    RK = mc('#9c9283', Q.GRANITE); MB = mc('#f1eee6', Q.STUCCO)
    # 石座：有起伏的大圆石（经纬网格 + 噪声）
    NU, NV, R0, H0 = 44, 18, 3.0, 3.0
    def rp(i, j):
        a = 2 * math.pi * i / NU; v = j / NV
        n = 1 + .12 * math.sin(a * 3 + v * 4) + .08 * math.sin(a * 7 - v * 9) + .05 * math.cos(a * 11 + v * 5)
        r = R0 * n * (math.sin(math.pi * (.15 + .85 * v)) if v > .5 else 1 - .1 * v) * (1 - .55 * max(0, v - .5) ** 1.5)
        return (r * math.cos(a), r * math.sin(a) * .85, -.6 + H0 * v + (.4 * math.sin(a * 2) if v > .8 else 0))
    for j in range(NV):
        for i in range(NU):
            b.poly([rp(i, j), rp(i + 1, j), rp(i + 1, j + 1), rp(i, j + 1)], RK)
    b.poly([rp(i, NV) for i in range(NU)], RK)
    # 人物
    mbd = bpy.data.metaballs.new('fig'); mbd.resolution = .045; mbd.threshold = .6
    RM = 1.4                                   # 变形球半径放大（太细的会断开）
    def ball(x, y, z, r, st=2.0):
        e = mbd.elements.new(); e.type = 'BALL'; e.co = (x, y, z); e.radius = r * RM; e.stiffness = st
    def seg(p, q, r0, r1, n=None, st=2.0):
        L = math.dist(p, q); n = n or max(3, int(L / (min(r0, r1) * .45)))
        for k in range(n + 1):
            t = k / n; ball(*(p[c] + (q[c] - p[c]) * t for c in range(3)), r0 + (r1 - r0) * t, st)
    def ell(x, y, z, rx, ry, rz):
        e = mbd.elements.new(); e.type = 'ELLIPSOID'; e.co = (x, y, z); e.radius = 1.0; e.size_x, e.size_y, e.size_z = rx * RM * 1.35, ry * RM * 1.35, rz * RM * 1.35; e.stiffness = 2.0
    S = 2.6                                     # 整体放大（照片里人像比真人大得多）
    Z = 2.4                                     # 坐在石头顶上
    P = lambda x, y, z: (x * S, y * S, Z + z * S)
    E = lambda c, rx, ry, rz: ell(*P(*c), rx * S, ry * S, rz * S)
    G = lambda a, b_, r0, r1: seg(P(*a), P(*b_), r0 * S, r1 * S)
    B = lambda c, r: ball(*P(*c), r * S)
    # 躯干：臀、腰、胸分开捏，腰收细
    E((0, .06, .30), .34, .27, .2)
    E((0, .07, .66), .2, .16, .2)
    E((0, .03, 1.04), .29, .2, .22)
    B((.12, -.13, 1.02), .085); B((-.12, -.13, 1.02), .085)
    E((0, .07, 1.3), .33, .15, .09)                                         # 肩
    G((0, .07, 1.36), (0, .03, 1.56), .065, .06)                            # 颈
    E((0, -.01, 1.71), .1, .12, .14)                                        # 头（仰着看白鹭）
    B((0, -.12, 1.74), .03)                                                 # 鼻
    E((0, .05, 1.78), .12, .13, .12)                                        # 头发顶
    G((0, .14, 1.72), (0, .2, 1.3), .12, .11)                               # 长发披到腰
    G((0, .2, 1.3), (.02, .2, .85), .11, .07)
    G((-.08, .12, 1.7), (-.14, .17, 1.25), .06, .04)
    # 跪坐：大腿朝前，小腿折回压在身下
    for s_ in (-1, 1):
        G((s_ * .16, .0, .26), (s_ * .2, -.52, .19), .13, .095)
        G((s_ * .2, -.52, .12), (s_ * .17, .24, .07), .085, .055)
        E((s_ * .17, .34, .06), .05, .1, .04)
    # 右手搭在膝上
    G((.31, .07, 1.28), (.4, -.08, .92), .065, .055)
    G((.4, -.08, .92), (.25, -.44, .34), .05, .042)
    B((.23, -.5, .32), .045)
    # 左手高高举起
    G((-.31, .07, 1.3), (-.37, -.01, 1.76), .065, .052)
    G((-.37, -.01, 1.76), (-.33, -.07, 2.16), .05, .04)
    B((-.33, -.08, 2.2), .045)
    # 白鹭：停在手上，翅膀高高张开，S 形长颈
    hx, hy, hz = -.33, -.1, 2.3
    E((hx, hy, hz), .08, .17, .07)
    G((hx, hy - .14, hz + .02), (hx, hy - .2, hz + .16), .03, .026)
    G((hx, hy - .2, hz + .16), (hx, hy - .13, hz + .27), .026, .024)
    B((hx, hy - .16, hz + .31), .036)
    G((hx, hy - .2, hz + .31), (hx, hy - .33, hz + .29), .014, .006)       # 喙
    G((hx, hy + .14, hz - .02), (hx, hy + .26, hz - .05), .03, .01)         # 尾
    for s_ in (-1, 1):
        for k, (a, b_) in enumerate((((hx + s_ * .06, hy - .03, hz + .03), (hx + s_ * .26, hy + .02, hz + .2)), ((hx + s_ * .26, hy + .02, hz + .2), (hx + s_ * .5, hy + .07, hz + .38)))):
            G(a, b_, .045 - k * .015, .03 - k * .015)
            G((a[0], a[1] + .07, a[2] - .02), (b_[0], b_[1] + .08, b_[2] - .03), .03 - k * .01, .018 - k * .008)   # 翅膀后缘，显得是一片
    ob = bpy.data.objects.new('fig', mbd); bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg))
    for poly in me.polygons:
        b.poly([tuple(me.vertices[v].co) for v in poly.vertices], MB)
    bpy.data.objects.remove(ob)
    return b


# =====================================================================
# 第四批：鼓浪屿的几栋老建筑（照维基共享资源实景照片）
# =====================================================================
def colonnade(b, x0, x1, y, z0, z1, n, r, col, cap=None):
    for k in range(n):
        x = x0 + (x1 - x0) * k / (n - 1)
        b.cyl(x, y, z0, r, z1 - z0, col, n=12)
        if cap:
            b.box(x - r * 1.5, x + r * 1.5, y - r * 1.5, y + r * 1.5, z1 - .35, z1, cap)
            b.box(x - r * 1.4, x + r * 1.4, y - r * 1.4, y + r * 1.4, z0, z0 + .3, cap)


def gable_y(b, x0, x1, y0, y1, z, h, over, roof, wall, trim):
    """双坡屋顶，屋脊沿 y（前后方向），前后两头是三角山墙。"""
    xc = (x0 + x1) / 2
    X0, X1 = x0 - over, x1 + over
    b.poly([(X0, y1, z), (X0, y0, z), (xc, y0, z + h), (xc, y1, z + h)], roof)
    b.poly([(X1, y0, z), (X1, y1, z), (xc, y1, z + h), (xc, y0, z + h)], roof)
    hh = h * (x1 - x0) / (X1 - X0)
    b.poly([(x0, y0, z), (x1, y0, z), (xc, y0, z + hh)], wall)
    b.poly([(x1, y1, z), (x0, y1, z), (xc, y1, z + hh)], wall)
    b.box(xc - .2, xc + .2, y0, y1, z + h - .1, z + h + .2, trim)


def win_grid(F, L, z0, floors, fh, bay, P, ww=1.4, wh=2.4, arch=False):
    J.wall_windows(F, L, z0, floors, fh, bay, P, ww=ww, wh=wh, arch=arch, quoin=False)


# ---------------------------------------------------------------------
# 八卦楼（鼓浪屿风琴博物馆）
# 照片：方形大楼坐在花岗岩高台上，四面都是通高的白色巨柱廊，柱子后面是红砖墙、白框窗；
#       屋顶是一圈橙红瓦四坡顶，正中升起一个白色八角形鼓座，上面是红色大圆顶（八道白色肋），顶上一个小灯笼亭。
# ---------------------------------------------------------------------
def bagua():
    b = Q.Builder()
    P = J.pal('#a34a35', Q.BRICK, '#f3f0e8', '#bcb5a6', '#2d3a3a', '#a34a35', '#d77a45', '#c96a3c', '#e6e0d4', '#3a2a20', '#d9d2c4')
    WH, GR, RD = mc('#f2efe7', Q.STUCCO), mc('#b8b1a3', Q.GRANITE), mc('#b3322b', Q.TILE)
    S, BH, H = 19.0, 3.0, 13.0
    b.box(-S - 4, S + 4, -S - 4, S + 4, -1.5, BH, GR, skip=('bottom',))                  # 花岗岩高台
    for k in range(10):                                                                  # 正面大台阶
        b.box(-8 + k * .15, 8 - k * .15, -S - 4 - (10 - k) * .4, -S - 4, -1.5, -1.5 + (k + 1) * (BH + 1.5) / 10, GR, skip=('bottom', 'back'))
    for F, L, side in J.faces(b, -S + 3, S - 3, -S + 3, S - 3):                         # 柱廊后面的红砖墙 + 白框窗
        J.wall_windows(F, L, BH, 3, H / 3, 4.2, P, ww=1.6, wh=2.6, quoin=False)
    for s_ in ('x', 'y'):                                                                 # 四面巨柱廊
        for sg in (-1, 1):
            for k in range(10):
                t = -S + 1 + k * (2 * S - 2) / 9
                x, y = (t, sg * (S - .5)) if s_ == 'x' else (sg * (S - .5), t)
                b.cyl(x, y, BH, .6, H, WH, n=12)
                b.box(x - .85, x + .85, y - .85, y + .85, BH, BH + .5, WH)                     # 柱础
                b.box(x - .9, x + .9, y - .9, y + .9, BH + H - .6, BH + H, WH)                 # 柱头
    for z in (BH + H / 3, BH + 2 * H / 3):                                               # 各层挑台楼板 + 栏杆
        b.box(-S, S, -S, S, z - .3, z, WH, skip=('top',))
        for sg in (-1, 1):
            Q.balustrade(b, -S + 3, S - 3, sg * (S - .5), z, .95, P)
            Q.balustrade(b, -S + 3, S - 3, sg * (S - .5), z, .95, P, along='y') if False else None
    for a, c in ((-S, -S + 3), (S - 3, S)):                                              # 四角红砖墩、白色隅石
        for d, e in ((-S, -S + 3), (S - 3, S)):
            b.box(a, c, d, e, BH, BH + H, P['brick'])
            ox, oy = (a if a < 0 else c), (d if d < 0 else e)                              # 墙角白色隅石：一长一短交错
            zz, q = BH, 0
            while zz < BH + H - .3:
                w = 1.1 if q % 2 == 0 else .6
                sx, sy = (1 if ox < 0 else -1), (1 if oy < 0 else -1)
                b.box(min(ox, ox + sx * w), max(ox, ox + sx * w), min(oy, oy + sy * .5), max(oy, oy + sy * .5), zz, zz + .45, WH)
                b.box(min(ox, ox + sx * .5), max(ox, ox + sx * .5), min(oy, oy + sy * w), max(oy, oy + sy * w), zz, zz + .45, WH)
                zz += .55; q += 1
    b.box(-S - .4, S + .4, -S - .4, S + .4, BH + H, BH + H + 1.2, WH)                    # 檐口
    z = BH + H + 1.2
    J.curved_hip(b, -S + .5, S - .5, -S + .5, S - .5, z, 5.0, 1.2, .15, P, ridge=.5, N=12)
    # 八角鼓座 + 红色大圆顶
    n = 32
    eband(b, 0, 0, (8, 8, z + 2), (8, 8, z + 9), n, WH)
    for k in range(8):
        a = 2 * math.pi * (k + .5) / 8
        b.box(math.cos(a) * 8.05 - .6, math.cos(a) * 8.05 + .6, math.sin(a) * 8.05 - .6, math.sin(a) * 8.05 + .6, z + 3.5, z + 7, mc('#33403f', Q.GLASS))
    eband(b, 0, 0, (8.6, 8.6, z + 9), (8.6, 8.6, z + 9.8), n, WH)
    zd = z + 9.8
    prof = [(8.3 * math.cos(math.pi / 2 * i / 10), zd + 7.5 * math.sin(math.pi / 2 * i / 10)) for i in range(11)]
    for i in range(10):
        (r0, z0), (r1, z1) = prof[i], prof[i + 1]
        eband(b, 0, 0, (r0, r0, z0), (max(r1, .05), max(r1, .05), z1), n, RD)
    for k in range(8):                                                                   # 八道白色肋
        a = 2 * math.pi * k / 8
        for i in range(10):
            (r0, z0), (r1, z1) = prof[i], prof[i + 1]
            rm, zm = (r0 + r1) / 2 + .1, (z0 + z1) / 2
            b.box(math.cos(a) * rm - .14, math.cos(a) * rm + .14, math.sin(a) * rm - .14, math.sin(a) * rm + .14, zm - .45, zm + .45, WH)
    b.cyl(0, 0, zd + 7.3, 1.3, 2.2, WH, n=12)                                             # 灯笼亭
    eband(b, 0, 0, (1.5, 1.5, zd + 9.5), (.1, .1, zd + 11), 12, RD)
    return b


# ---------------------------------------------------------------------
# 协和礼拜堂（1863）
# 照片：浅黄色希腊复兴式小教堂；正面是六根白色多立克柱的门廊，上面三角山花，山花正中一个圆窗；
#       门前一大片台阶；两侧墙上白色壁柱、高窗；灰色双坡屋顶。
# ---------------------------------------------------------------------
def xiehe():
    b = Q.Builder()
    P = J.pal('#e6cf92', Q.STUCCO, '#f6f3ea', '#c3bcad', '#3a4a48', '#9a4a33', '#6f6f6a', '#7d7d78', '#e9e1cc', '#4a3326', '#d6c896')
    WH, GR, RF = mc('#f6f3ea', Q.STUCCO), mc('#c3bcad', Q.GRANITE), mc('#6a6b67', Q.TILE)
    x0, x1, y0, y1, H, base = -7.0, 7.0, -6.0, 13.0, 7.5, 1.2
    b.box(x0 - 1, x1 + 1, y0 - 6, y1 + 1, -1, base, GR, skip=('bottom',))
    for k in range(6):
        b.box(x0 + 1, x1 - 1, y0 - 6 - (6 - k) * .35, y0 - 6, -1, -1 + (k + 1) * (base + 1) / 6, GR, skip=('bottom', 'back'))
    for F, L, side in J.faces(b, x0, x1, y0, y1):
        if side == 'front':
            F.box(0, L, -.05, .2, base, base + H, P['wall'])
            F.box(L / 2 - 1.3, L / 2 + 1.3, -.1, 0, base, base + 4, P['door'], skip=('back',))
            for xx in (2.5, L - 2.5):
                F.box(xx - .7, xx + .7, -.1, 0, base + 1.5, base + 4.5, P['glass'], skip=('back',))
        else:
            J.wall_windows(F, L, base, 1, H, 3.8, P, ww=1.5, wh=4.0, arch=True, quoin=False)
            for k in range(int(L / 3.8) + 1):
                F.box(k * L / int(L / 3.8) - .3, k * L / int(L / 3.8) + .3, -.2, 0, base, base + H, WH, skip=('back',))
    b.box(x0 - .3, x1 + .3, y0 - 6.3, y1 + .3, base + H, base + H + .9, WH)                 # 檐部（连门廊）
    colonnade(b, x0 + .6, x1 - .6, y0 - 5, base, base + H, 6, .45, WH, cap=WH)
    b.box(x0, x1, y0 - 6, y0, base + H - .1, base + H, WH)
    gable_y(b, x0 - .3, x1 + .3, y0 - 6.3, y1 + .3, base + H + .9, 3.4, .5, RF, WH, WH)
    b.cyl(0, y0 - 6.32, base + H + 2.1, .75, .05, mc('#3a4a48', Q.GLASS), n=16) if False else None
    J.both(b, [(.75 * math.cos(2 * math.pi * k / 16), y0 - 6.32, base + H + 2.2 + .75 * math.sin(2 * math.pi * k / 16)) for k in range(16)], mc('#3a4a48', Q.GLASS))   # 山花圆窗
    return b


# ---------------------------------------------------------------------
# 黄荣远堂（1920 年代）
# 照片：白色三层洋楼；正面中间一个半圆形凸出的巨柱廊（通高白柱、上面一圈栏杆），两侧是白墙方窗；平屋顶，顶上一圈宝瓶栏杆和小阁楼。
# ---------------------------------------------------------------------
def huangry():
    b = Q.Builder()
    P = J.pal('#eeeae0', Q.STUCCO, '#faf8f2', '#c4bdae', '#30403e', '#9a4a33', '#6f6f6a', '#7d7d78', '#e9e4da', '#4a3326', '#d9d3c5')
    WH = mc('#faf8f2', Q.STUCCO); GR = mc('#c4bdae', Q.GRANITE)
    x0, x1, y0, y1, fh = -11.0, 11.0, -6.0, 10.0, 4.2
    b.box(x0 - 1, x1 + 1, y0 - 9, y1 + 1, -1, .9, GR, skip=('bottom',))
    for F, L, side in J.faces(b, x0, x1, y0, y1):
        J.wall_windows(F, L, .9, 3, fh, 3.6, P, ww=1.5, wh=2.4, quoin=False)
    z = .9 + 3 * fh
    b.box(x0 - .3, x1 + .3, y0 - .3, y1 + .3, z, z + .7, WH)
    Q.balustrade(b, x0, x1, y0 + .1, z + .7, 1.0, P)
    b.box(-4, 4, -2, 6, z + .7, z + 4, P['wall'])                                         # 小阁楼
    b.box(-4.3, 4.3, -2.3, 6.3, z + 4, z + 4.5, WH)
    # 半圆巨柱廊
    R, cy = 6.5, y0
    for k in range(7):
        a = math.pi + math.pi * k / 6
        b.cyl(math.cos(a) * R, cy + math.sin(a) * R, .9, .5, 3 * fh, WH, n=12)
    for f in (1, 2):
        pts = [(math.cos(math.pi + math.pi * k / 16) * (R + .6), cy + math.sin(math.pi + math.pi * k / 16) * (R + .6)) for k in range(17)]
        for i in range(16):
            (ax, ay), (bx_, by) = pts[i], pts[i + 1]
            b.poly([(ax, ay, .9 + f * fh), (bx_, by, .9 + f * fh), (bx_, by, .9 + f * fh + .3), (ax, ay, .9 + f * fh + .3)], WH)
            b.poly([(0, cy, .9 + f * fh + .3), (bx_, by, .9 + f * fh + .3), (ax, ay, .9 + f * fh + .3)], WH)
    pts = [(math.cos(math.pi + math.pi * k / 16) * (R + .8), cy + math.sin(math.pi + math.pi * k / 16) * (R + .8)) for k in range(17)]
    for i in range(16):
        (ax, ay), (bx_, by) = pts[i], pts[i + 1]
        b.poly([(ax, ay, z), (bx_, by, z), (bx_, by, z + .9), (ax, ay, z + .9)], WH)
        b.poly([(0, cy, z + .9), (bx_, by, z + .9), (ax, ay, z + .9)], WH)
    for k in range(5):                                                                    # 正面台阶
        b.box(-3 + k * .1, 3 - k * .1, y0 - 9 - (5 - k) * .35, y0 - 9, -1, -1 + (k + 1) * 1.9 / 5, GR, skip=('bottom', 'back'))
    return b


# ---------------------------------------------------------------------
# 海天堂构·中楼（1920 年代）
# 照片：灰色石材的两层西式楼身，正面柱廊、二楼一圈宝瓶栏杆；顶上却是一座中式重檐歇山顶，灰瓦，屋角高高翘起，
#       脊上有卷草泥塑——「穿西装戴斗笠」。
# ---------------------------------------------------------------------
def haitian():
    b = Q.Builder()
    P = J.pal('#b8b4aa', Q.GRANITE, '#d8d4ca', '#9e988c', '#2c3634', '#9a4a33', '#5c6163', '#6c7173', '#8c877d', '#3a2a20', '#a9a397')
    WH = mc('#d8d4ca', Q.STUCCO); GR = mc('#9e988c', Q.GRANITE)
    x0, x1, y0, y1, fh = -9.0, 9.0, -6.0, 7.0, 4.5
    b.box(x0 - 2, x1 + 2, y0 - 5, y1 + 1, -1, 1.0, GR, skip=('bottom',))
    for F, L, side in J.faces(b, x0, x1, y0, y1):
        J.wall_windows(F, L, 1.0, 2, fh, 3.4, P, ww=1.4, wh=2.6, arch=side == 'front', quoin=False)
    colonnade(b, x0 + .5, x1 - .5, y0 - 2.6, 1.0, 1.0 + 2 * fh, 6, .42, WH, cap=WH)          # 正面柱廊
    b.box(x0, x1, y0 - 3.2, y0, 1.0 + fh - .3, 1.0 + fh, WH)
    Q.balustrade(b, x0, x1, y0 - 3.1, 1.0 + fh, .9, P)
    z = 1.0 + 2 * fh
    b.box(x0 - .4, x1 + .4, y0 - 3.5, y1 + .4, z, z + .8, WH)
    J.curved_hip(b, x0 - .4, x1 + .4, y0 - 3.5, y1 + .4, z + .8, 2.6, 1.8, 1.3, P, ridge=.2, N=20)
    ix0, ix1, iy0, iy1 = x0 + 3, x1 - 3, y0, y1 - 2
    for F, L, side in J.faces(b, ix0, ix1, iy0, iy1):
        F.box(0, L, -.05, .2, z + 2.2, z + 5.4, P['wall'])
        k = 1.0
        while k < L - 1:
            J.both(F, [(k, -.07, z + 3.0), (k + 1.1, -.07, z + 3.0), (k + 1.1, -.07, z + 4.9), (k, -.07, z + 4.9)], P['glass']); k += 2.2
    J.curved_hip(b, ix0, ix1, iy0, iy1, z + 5.4, 3.2, 1.6, 1.5, P, ridge=.3, tail=True, N=20)
    return b


# =====================================================================
# 第五批：酒店、商场、船（照实景照片）
# =====================================================================
def loft(b, rings, cols, cap=None, capcol=None):
    """一圈圈同样点数的截面（每圈逆时针，z 递增）连成侧面；cols(i, k) 给第 i 层第 k 段的颜色。"""
    n = len(rings[0])
    for i in range(len(rings) - 1):
        A, B = rings[i], rings[i + 1]
        for k in range(n):
            b.poly([A[k], A[(k + 1) % n], B[(k + 1) % n], B[k]], cols(i, k))
    if cap:
        b.poly(rings[-1], capcol)


# ---------------------------------------------------------------------
# 厦门源昌凯宾斯基大酒店
# 照片（网上公开照片，只看不用）：筼筜湖边一座蓝色玻璃高塔，像一片竖起来的帆——一侧笔直、另一侧往上收成尖；
#       玻璃上一道道白色竖肋；后面还有一片矮一些、方向相反的帆。下面是米黄色的欧式裙楼，正中一个弧形柱廊大门。
# ---------------------------------------------------------------------
def kempinski():
    b = Q.Builder()
    P = J.pal('#dccbaa', Q.STUCCO, '#f2ead8', '#c4b393', '#2f4a5a', '#9a4a33', '#6f6f6a', '#7d7d78', '#e9e1cc', '#3a2a20', '#cdbd9c')
    GL, FIN, WH = mc('#3c6c9a', Q.GLASS), mc('#e3e9ec', Q.GLASS), mc('#f2ead8', Q.STUCCO)
    # 裙楼
    x0, x1, y0, y1, fh = -62.0, 62.0, -30.0, 30.0, 4.6
    for F, L, side in J.faces(b, x0, x1, y0, y1):
        J.wall_windows(F, L, 0, 5, fh, 4.4, P, ww=1.8, wh=2.6, top_arch=True, quoin=False)
    b.box(x0 - .5, x1 + .5, y0 - .5, y1 + .5, 5 * fh, 5 * fh + 1.2, WH)
    Q.balustrade(b, x0, x1, y0 + .1, 5 * fh + 1.2, 1.0, P)
    R = 15.0                                                                                # 正中弧形柱廊
    for k in range(9):
        a = math.pi + math.pi * k / 8
        b.cyl(math.cos(a) * R, y0 + math.sin(a) * R * .55, 0, .8, 3 * fh, WH, n=12)
    pts = [(math.cos(math.pi + math.pi * k / 16) * (R + 1), y0 + math.sin(math.pi + math.pi * k / 16) * (R + 1) * .55) for k in range(17)]
    for i in range(16):
        (ax, ay), (bx_, by) = pts[i], pts[i + 1]
        b.poly([(ax, ay, 3 * fh), (bx_, by, 3 * fh), (bx_, by, 3 * fh + 1.5), (ax, ay, 3 * fh + 1.5)], WH)
        b.poly([(0, y0, 3 * fh + 1.5), (bx_, by, 3 * fh + 1.5), (ax, ay, 3 * fh + 1.5)], WH)
    # 两片帆形玻璃塔
    z0 = 5 * fh + 1.2
    def sail(cx, cy, W2, D2, H, flip, M=30, N=36):
        rings = []
        for i in range(N + 1):
            u = i / N; z = z0 + H * u
            xl, xr = -W2, W2 - 2 * W2 * .82 * u ** 2.2                                       # 一侧笔直，另一侧往上收
            if flip: xl, xr = -xr, W2
            up = [(xl + (xr - xl) * t, D2 * math.sqrt(max(0, 1 - ((xl + (xr - xl) * t) / W2) ** 2)) * .98 + .02) for t in [k / M for k in range(M + 1)]]
            ring = [(cx + x, cy - y, z) for x, y in up] + [(cx + x, cy + y, z) for x, y in reversed(up[1:-1])]
            rings.append(ring)
        loft(b, rings, lambda i, k: FIN if k % 5 == 0 else GL, cap=True, capcol=FIN)
    sail(-4, 6, 26, 15, 150, True)
    sail(2, -4, 28, 15, 176, False)
    return b


# ---------------------------------------------------------------------
# 厦门威斯汀酒店
# 照片（网上公开照片，只看不用）：蓝色玻璃塔楼，平面是不规则多边形，越往上越收、略微扭转；
#       顶上一顶斜着的白色大「帽檐」（椭圆环形构架），夜里打亮；下面是玻璃裙楼。
# ---------------------------------------------------------------------
def westin():
    b = Q.Builder()
    GL, GL2, WH, ST = mc('#3d6f9f', Q.GLASS), mc('#2f5878', Q.GLASS), mc('#eef1f2', Q.STUCCO), mc('#c9c4b8', Q.GRANITE)
    b.box(-40, 40, -30, 30, 0, 16, GL2)                                                      # 裙楼
    for z in (4, 8, 12):
        b.box(-40.2, 40.2, -30.2, 30.2, z - .3, z + .3, ST)
    b.box(-41, 41, -31, 31, 16, 17.2, ST)
    base = [(-20, -16), (6, -19), (22, -6), (18, 15), (-6, 18), (-22, 4)]
    H, N = 150.0, 30
    rings = []
    for i in range(N + 1):
        u = i / N; s = 1 - .3 * u; a = math.radians(12 * u); z = 17.2 + H * u
        rings.append([(s * (x * math.cos(a) - y * math.sin(a)), s * (x * math.sin(a) + y * math.cos(a)), z) for x, y in base])
    dense = []
    for r in rings:                                                                         # 每条边再细分，竖向分格
        d = []
        for k in range(len(r)):
            p, q = r[k], r[(k + 1) % len(r)]
            for t in range(5):
                d.append((p[0] + (q[0] - p[0]) * t / 5, p[1] + (q[1] - p[1]) * t / 5, p[2]))
        dense.append(d)
    loft(b, dense, lambda i, k: WH if k % 5 == 0 else (GL if i % 2 else GL2), cap=True, capcol=ST)
    # 帽檐：斜着的椭圆环
    zt = 17.2 + H + 9; tl = math.radians(22)
    ring = lambda rx, ry: [(rx * math.cos(2 * math.pi * k / 40), ry * math.sin(2 * math.pi * k / 40)) for k in range(40)]
    O, I = ring(30, 22), ring(21, 14)
    T = lambda x, y, dz=0: (x, y * math.cos(tl), zt + y * math.sin(tl) + dz)
    for k in range(40):
        a, c = O[k], O[(k + 1) % 40]; e, f = I[k], I[(k + 1) % 40]
        J.both(b, [T(*a), T(*c), T(*f), T(*e)], WH)
        b.poly([T(*a, -.8), T(*c, -.8), T(*c), T(*a)], WH)
    for x, y in ((-12, -8), (12, -8), (12, 8), (-12, 8)):                                   # 撑杆
        tube(b, (x * .65, y * .65, 17.2 + H), T(x, y), .5, .4, WH)
    tube(b, (0, 0, 17.2 + H), (0, 0, zt + 14), .5, .2, WH)                                    # 桅杆
    return b


# ---------------------------------------------------------------------
# 中华城（思明南路，北区 + 南区）
# 卫星图（gditu.net，按 GCJ-02 偏移改正后对上 OSM 占地）：沿思明南路一长条（约 230 × 60 米）；
#       北区屋顶两片橄榄形玻璃顶，西南半边是白色平屋面加一道道采光带；南区是一圈楼围着一个内院；
#       南头转角一个圆形小塔；靠石顶街那边是后街立面，屋顶上有些绿化。
# 百度街景（只看不用）：临思明南路、镇海路的立面是米白色石材：底层约 6 米高的骑楼柱廊（方石柱），上面一道厚檐；
#       二层一排宝瓶栏杆阳台；再往上是通两层的大玻璃窗夹在巨柱之间；顶上檐口 + 宝瓶栏杆。
#       入口上方是家乐福、「C-CITY 中华城」的招牌（游戏里另挂）。
# 占地和屋顶构件的位置都存在 zhonghua_fp.json（模型局部坐标）。
# ---------------------------------------------------------------------
def _inset(poly, d):
    """逆时针多边形往里缩 d 米（相邻两条边各自平移后求交点）。"""
    n, out = len(poly), []
    for i in range(n):
        (ax, ay), (bx, by), (cx, cy) = poly[i - 1], poly[i], poly[(i + 1) % n]
        def nrm(px, py, qx, qy):
            L = math.hypot(qx - px, qy - py); return (-(qy - py) / L, (qx - px) / L)       # 左手边（朝里）
        n1, n2 = nrm(ax, ay, bx, by), nrm(bx, by, cx, cy)
        p1 = (ax + n1[0] * d, ay + n1[1] * d); d1 = (bx - ax, by - ay)
        p2 = (bx + n2[0] * d, by + n2[1] * d); d2 = (cx - bx, cy - by)
        den = d1[0] * d2[1] - d1[1] * d2[0]
        if abs(den) < 1e-6:
            out.append((bx + n1[0] * d, by + n1[1] * d)); continue
        t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den
        out.append((p1[0] + d1[0] * t, p1[1] + d1[1] * t))
    return out


def _holes(F, x0, x1, z0, z1, holes, wall, glass, rev=None, depth=.25):
    """一段墙（x0..x1，z0..z1，y=0 朝外是 -y）上开一排同高的长方形窗洞 holes=[(a0, a1)]，窗洞上下沿 hz=(b0, b1) 共用：
    墙面围着窗洞拼，玻璃退进 depth，四周窗套。"""
    hs, (b0, b1) = holes
    xs = x0
    for a0, a1 in hs:
        F.poly([(xs, 0, z0), (a0, 0, z0), (a0, 0, z1), (xs, 0, z1)], wall)
        F.poly([(a0, 0, z0), (a1, 0, z0), (a1, 0, b0), (a0, 0, b0)], wall)
        F.poly([(a0, 0, b1), (a1, 0, b1), (a1, 0, z1), (a0, 0, z1)], wall)
        F.poly([(a0, depth, b0), (a1, depth, b0), (a1, depth, b1), (a0, depth, b1)], glass)
        r = rev or wall
        F.poly([(a0, 0, b0), (a0, depth, b0), (a0, depth, b1), (a0, 0, b1)], r)
        F.poly([(a1, depth, b0), (a1, 0, b0), (a1, 0, b1), (a1, depth, b1)], r)
        F.poly([(a0, 0, b1), (a0, depth, b1), (a1, depth, b1), (a1, 0, b1)], r)
        F.poly([(a0, depth, b0), (a0, 0, b0), (a1, 0, b0), (a1, depth, b0)], r)
        xs = a1
    F.poly([(xs, 0, z0), (x1, 0, z0), (x1, 0, z1), (xs, 0, z1)], wall)


ZH_EXTRA = {}            # 中华城另外导出的物件：'yard'（内院一圈立面和院子，游戏里室内搭好后藏掉）


def _zh_inward(ax, ay, bx, by, O):
    """一段墙 a→b 的 Frame 角度：让 +y 朝楼里（O 的形心那边）、-y 朝外。"""
    cx = sum(p[0] for p in O) / len(O); cy = sum(p[1] for p in O) / len(O)
    ang = math.degrees(math.atan2(by - ay, bx - ax)); a = math.radians(ang)
    ux, uy = math.cos(a), math.sin(a); mx, my = (ax + bx) / 2, (ay + by) / 2
    if (-uy) * (cx - mx) + ux * (cy - my) < 0:
        return bx, by, ax, ay, ang + 180
    return ax, ay, bx, by, ang


def _zh_door(b, ax, ay, bx, by, O, ST, ST2, ST3):
    """骑楼店面线上的一个大门：两边石门套、门楣 + 拱心石、深色雨棚、四扇暖色玻璃门、门口地垫。"""
    ax, ay, bx, by, ang = _zh_inward(ax, ay, bx, by, O)
    Lg = math.hypot(bx - ax, by - ay); F = J.Frame(b, ax, ay, ang)
    BR, WARM, MAT = mc('#4a3b2c', Q.CONC), mc('#e6cf98', Q.GLASS), mc('#5b3a2c', Q.CONC)
    F.box(-.55, 0, -.45, .05, 0, 4.0, ST2, skip=('back',)); F.box(Lg, Lg + .55, -.45, .05, 0, 4.0, ST2, skip=('back',))     # 门套
    F.box(-.7, Lg + .7, -.55, .05, 3.6, 4.4, ST, skip=('back',))                                                       # 门楣
    F.box(Lg / 2 - .45, Lg / 2 + .45, -.62, .05, 3.5, 4.5, ST3, skip=('back',))                                        # 拱心石
    F.box(-.4, Lg + .4, -1.6, -.45, 3.3, 3.45, BR)                                                                    # 雨棚
    F.poly([(0, -.06, 0), (Lg, -.06, 0), (Lg, -.06, 3.4), (0, -.06, 3.4)], WARM)                                     # 玻璃门（夜里亮）
    for k in range(5):
        x = Lg * k / 4; F.box(x - .06, x + .06, -.12, -.05, 0, 3.4, BR)
    F.box(0, Lg, -.12, -.05, 2.55, 2.67, BR)                                                                          # 门上横档
    F.box(.2, Lg - .2, -2.2, -.15, 0, .03, MAT)                                                                       # 地垫


def _zh_yard(b, fp, tree, HT, ST, ST2, ST3, GW, CEIL, SHOP, PB):
    """露天内院：屋面洞口一圈女儿墙（算在外壳里）；院子一圈立面单独一个物件——L1 拱券廊、L2～L4 楼板边 + 宝瓶栏杆、
    往里 4 米是回廊顶和店面玻璃，院子地面红砖花砖、花坛、喷泉、长椅、几棵树。"""
    YB = [tuple(p) for p in fp['yard']]; GB = [tuple(p) for p in fp['gal']]
    LVL = [0, 6.0, 10.6, 15.5]                                                                # 室内楼层（v2/mall_zhonghua.js）
    for q in range(len(YB)):                                                                  # 洞口女儿墙 + 栏杆（在外壳里，室内搭好也留着）
        (xa, ya), (xb, yb) = YB[q], YB[(q + 1) % len(YB)]
        J.both(b, [(xa, ya, HT - .6), (xb, yb, HT - .6), (xb, yb, HT + .5), (xa, ya, HT + .5)], ST2)
    Y = Q.Builder(); ZH_EXTRA['yard'] = Y
    BRICK, TILE, TILE2 = mc('#b25a43', Q.BRICK), mc('#e3d3b3', Q.TILE), mc('#5f8a86', Q.TILE)
    WOOD, WATER, GN = mc('#8a5a3a', Q.CONC), mc('#6fa3b5', Q.GLASS), mc('#5d8a45', Q.CONC)
    up = YB if sum(YB[i][0] * YB[(i + 1) % 4][1] - YB[(i + 1) % 4][0] * YB[i][1] for i in range(4)) > 0 else YB[::-1]   # 逆时针 = 面朝上
    cx = sum(p[0] for p in YB) / 4; cy = sum(p[1] for p in YB) / 4
    Y.poly([(x, y, .02) for x, y in up], BRICK)
    Y.poly([(cx + (p[0] - cx) * .55, cy + (p[1] - cy) * .55, .04) for p in up], TILE)        # 院心一圈花砖（菱形套菱形）
    Y.poly([(cx + (p[0] - cx) * .3, cy + (p[1] - cy) * .3, .06) for p in up], TILE2)
    Y.cyl(cx, cy, .06, 2.4, .55, ST2, n=16); Y.cyl(cx, cy, .5, 2.1, .08, WATER, n=16); Y.cyl(cx, cy, .06, .35, 1.9, ST, n=8)   # 小喷泉
    for q in range(4):
        (xa, ya), (xb, yb) = YB[q], YB[(q + 1) % 4]
        ang = math.degrees(math.atan2(yb - ya, xb - xa)); ax, ay = xa, ya
        u = (math.cos(math.radians(ang)), math.sin(math.radians(ang)))
        if (-u[1]) * (cx - (xa + xb) / 2) + u[0] * (cy - (ya + yb) / 2) > 0:                 # 要 -y 朝院心
            ax, ay, ang = xb, yb, ang + 180
        Lg = math.hypot(xb - xa, yb - ya); F = J.Frame(Y, ax, ay, ang)
        dep = 4.0                                                                              # 回廊进深（到店面）
        nb = max(3, int(Lg / 4.5)); bw = Lg / nb
        for k in range(nb):                                                                    # L1 拱券廊
            F.arch_panel(k * bw + .35, (k + 1) * bw - .35, 5.0, -.25, .35, ST, ST2)
        for k in range(nb + 1):
            F.box(k * bw - .35, k * bw + .35, -.3, .4, 0, 5.0, ST, skip=('back',)); F.box(k * bw - .45, k * bw + .45, -.4, .5, 0, .45, ST3)
        F.box(0, Lg, -.3, .4, 5.0, LVL[1] + .15, ST2)
        for L0, L1_ in zip(LVL[1:], LVL[2:] + [HT]):                                           # L2～L4：楼板边、栏杆、回廊顶、店面
            F.box(0, Lg, -.3, .3, L0 - .45, L0 + .15, ST2, skip=('back',))
            Q.balustrade(F, 0, Lg, -.05, L0 + .15, .95, PB)
            F.poly([(0, dep, L1_ - .5), (Lg, dep, L1_ - .5), (Lg, 0, L1_ - .5), (0, 0, L1_ - .5)], CEIL)
            F.poly([(0, dep + .3, L0 + .15), (Lg, dep + .3, L0 + .15), (Lg, dep + .3, L1_ - .5), (0, dep + .3, L1_ - .5)], SHOP)
            F.poly([(0, 0, L0 + .15), (Lg, 0, L0 + .15), (Lg, dep, L0 + .15), (0, dep, L0 + .15)][::-1], TILE)
        F.poly([(0, dep, LVL[1] - .5), (Lg, dep, LVL[1] - .5), (Lg, 0, LVL[1] - .5), (0, 0, LVL[1] - .5)], CEIL)   # L1 廊顶
        F.poly([(0, dep + .3, 0), (Lg, dep + .3, 0), (Lg, dep + .3, LVL[1] - .5), (0, dep + .3, LVL[1] - .5)], SHOP)
        F.poly([(0, 0, .03), (Lg, 0, .03), (Lg, dep, .03), (0, dep, .03)][::-1], BRICK)
        for t in (.25, .75):                                                                    # 花坛 + 长椅（院子里贴着廊柱外）
            x = Lg * t; F.box(x - 1.6, x + 1.6, -2.6, -1.4, 0, .55, ST2); F.box(x - 1.45, x + 1.45, -2.45, -1.55, .55, .75, GN)
            F.box(x - 1.0, x + 1.0, -3.4, -3.0, .42, .5, WOOD); F.box(x - 1.0, x + 1.0, -3.0, -2.9, .5, .95, WOOD)
    # 院子里的 6 棵树在 xmmarks.js 里画（这里的树形在游戏里发白）


def zhonghua():
    import json, random as _r
    fp = json.load(open(os.path.join(HERE, 'zhonghua_fp.json'), encoding='utf-8'))
    b = Q.Builder()
    ST, ST2, ST3 = mc('#e3dbca', Q.GRANITE), mc('#d2c8b3', Q.GRANITE), mc('#c4b9a2', Q.GRANITE)          # 街景：暖米白石材
    GW, GD = mc('#62808b', Q.GLASS), mc('#2f3c42', Q.GLASS)                                                 # 街景：偏青灰的反光玻璃
    CEIL, SHOP, SIGN = mc('#ddd5c4', Q.STUCCO), mc('#3e525a', Q.GLASS), mc('#3a3d40', Q.GLASS)
    RF, RF2, STRIPE = mc('#d4d0c8', Q.CONC), mc('#9d968b', Q.CONC), mc('#7b8388', Q.GLASS)
    GL, GLR, RIB = mc('#7393a0', Q.GLASS), mc('#82a0ab', Q.GLASS), mc('#d9dedf', Q.STUCCO)
    SB = mc('#dacbb0', Q.GRANITE)                                                            # 石顶街一面：偏暖的米黄石材（街景）
    TR, TR2, TK, GN = mc('#4a7f3a', Q.CONC), mc('#3f6e35', Q.CONC), mc('#5a4632', Q.CONC), mc('#6a8f4c', Q.CONC)
    PB = {'trim': ST, 'stone': ST, 'wall': ST, 'reveal': ST2}
    O = [tuple(p) for p in fp['outer']]
    n = len(O)
    H0, H1, HT = 6.0, 10.6, 20.4                                                            # 骑楼柱廊顶、二层顶、檐口
    AD = 4.2
    I = _inset(O, AD)
    for i in range(n):
        (ax, ay), (bx, by) = O[i], O[(i + 1) % n]
        Lg = math.hypot(bx - ax, by - ay); ang = math.degrees(math.atan2(by - ay, bx - ax))
        F = J.Frame(b, ax, ay, ang)
        nb = max(1, int(Lg / 6.4)); bw = Lg / nb
        if fp['arc'][i]:
            # 底层骑楼：方石柱、廊顶、廊里店面
            for k in range(nb + 1):
                F.box(k * bw - .6, k * bw + .6, -.6, .6, 0, H0 - .9, ST)
                F.box(k * bw - .75, k * bw + .75, -.75, .75, 0, .5, ST3)                    # 柱础
            F.box(-.2, Lg + .2, -.5, 0, H0 - .9, H0 + .4, ST, skip=('back',))               # 柱廊上一道厚檐
            F.box(-.2, Lg + .2, -.7, 0, H0 + .4, H0 + .7, ST2, skip=('back',))
            (ix, iy), (jx, jy) = I[i], I[(i + 1) % n]
            b.poly([(ax, ay, H0 - .9), (ix, iy, H0 - .9), (jx, jy, H0 - .9), (bx, by, H0 - .9)], CEIL)
            Li = math.hypot(jx - ix, jy - iy)
            if Li > 1:
                G = J.Frame(b, ix, iy, ang)
                G.poly([(0, 0, 0), (Li, 0, 0), (Li, 0, H0 - 2.2), (0, 0, H0 - 2.2)], SHOP)    # 店面玻璃
                G.poly([(0, 0, H0 - 2.2), (Li, 0, H0 - 2.2), (Li, 0, H0 - .9), (0, 0, H0 - .9)], ST2)
                k = 0.0
                while k <= Li + .01:
                    G.box(k - .15, k + .15, -.15, 0, 0, H0 - 2.2, ST3, skip=('back',)); k += bw / 2
        else:
            F.poly([(0, 0, 0), (Lg, 0, 0), (Lg, 0, H0 + .7), (0, 0, H0 + .7)], SB)
            k = bw / 2
            while k < Lg:
                F.box(k - 1.4, k + 1.4, -.05, 0, .3, 3.2, SHOP, skip=('back',)); k += bw
        # 二层：每开间一个大窗，前面一排宝瓶栏杆阳台
        hs = [(k * bw + 1.0, (k + 1) * bw - 1.0) for k in range(nb)]
        WS = ST if fp['arc'][i] else SB
        _holes(F, 0, Lg, H0 + .7, H1, (hs, (H0 + 1.3, H1 - .5)), WS, GW, ST2)
        if fp['arc'][i]:
            F.box(-.2, Lg + .2, -.9, 0, H0 + .7, H0 + .95, ST2, skip=('back',))
            Q.balustrade(F, 0, Lg, -.75, H0 + .95, .95, PB)
        F.box(-.15, Lg + .15, -.35, 0, H1 - .2, H1 + .3, ST2, skip=('back',))
        # 三、四层：巨柱之间通两层的大玻璃窗（每开间两扇）
        hs = []
        for k in range(nb):
            a0, a1 = k * bw + 1.0, (k + 1) * bw - 1.0; m = (a0 + a1) / 2
            hs += [(a0, m - .3), (m + .3, a1)]
        _holes(F, 0, Lg, H1 + .3, HT - 1.0, (hs, (H1 + 1.0, HT - 1.8)), WS, GW, ST2)
        for k in range(nb):                                                                  # 两扇之间的横档（分出两层）
            F.box(k * bw + 1.0, (k + 1) * bw - 1.0, .05, .15, (H1 + HT) / 2 - .25, (H1 + HT) / 2 + .25, ST2)
        for k in range(nb + 1):                                                              # 巨柱（凸出墙面）
            F.box(k * bw - .7, k * bw + .7, -.45, 0, H1 + .3, HT - 1.0, ST, skip=('back',))
            F.box(k * bw - .85, k * bw + .85, -.6, 0, HT - 1.6, HT - 1.0, ST2, skip=('back',))   # 柱头
        F.box(-.3, Lg + .3, -.9, 0, HT - 1.0, HT, ST, skip=('back',))                       # 檐口
        F.box(-.4, Lg + .4, -1.05, 0, HT - .3, HT, ST2, skip=('back',))
        Q.balustrade(F, 0, Lg, -.45, HT, 1.0, PB)
    # 屋面：南区内院那块开口（地编 12-23：中华城室内的露天内院，fp['yard']）。外圈 + 内院洞口连成一个「钥匙孔」多边形
    YB = [tuple(p) for p in fp.get('yard', [])]
    if YB:
        sg = lambda P: sum(P[i][0] * P[(i + 1) % len(P)][1] - P[(i + 1) % len(P)][0] * P[i][1] for i in range(len(P)))
        hole = YB[::-1] if (sg(YB) > 0) == (sg(O) > 0) else YB[:]                       # 洞口和外圈反着绕
        i0, j0 = min(((i, j) for i in range(n) for j in range(len(hole))), key=lambda t: math.hypot(O[t[0]][0] - hole[t[1]][0], O[t[0]][1] - hole[t[1]][1]))
        ring = O[:i0 + 1] + hole[j0:] + hole[:j0 + 1] + O[i0:]
        b.poly([(x, y, HT) for x, y in ring], RF)
    else:
        b.poly([(x, y, HT) for x, y in O], RF)
    # 北区西南半边：白色平屋面上一道道深色采光带
    sx, sy, sL, sW, sa = fp['skylit']
    F = J.Frame(b, sx, sy, math.degrees(sa))
    for k in range(9):
        v = -sW / 2 + (k + .5) * sW / 9
        F.box(-sL / 2, sL / 2, v - .45, v + .45, HT, HT + .5, STRIPE, skip=('bottom',))
    # 两片橄榄形玻璃顶：中间拱起，一道道白色檩条
    def lens(cx, cy, Lh, Wh, a, z0, hr, NT=18, NS=8):
        ux, uy = math.cos(a), math.sin(a); nx, ny = -uy, ux
        def P(t, s):
            w = Wh / 2 * math.sin(math.pi * t) ** .55
            return (cx + ux * (t - .5) * Lh + nx * s * w, cy + uy * (t - .5) * Lh + ny * s * w,
                    z0 + hr * (1 - s * s) * math.sin(math.pi * t) ** .5)
        for i in range(NT):
            for j in range(NS):
                s0, s1 = -1 + 2 * j / NS, -1 + 2 * (j + 1) / NS
                b.poly([P(i / NT, s0), P((i + 1) / NT, s0), P((i + 1) / NT, s1), P(i / NT, s1)], GL if j % 2 else GLR)
        dt = .14 / Lh                                                                          # 细细的白色檩条（贴在玻璃面上方一点）
        for i in range(1, NT * 2):
            t = i / (NT * 2)
            for j in range(NS):
                s0, s1 = -1 + 2 * j / NS, -1 + 2 * (j + 1) / NS
                q = [P(t - dt, s0), P(t + dt, s0), P(t + dt, s1), P(t - dt, s1)]
                b.poly([(x, y, z + .08) for x, y, z in q], RIB)
        for j in range(1, NS):                                                                 # 顺长轴的几道主梁
            s_ = -1 + 2 * j / NS
            for i in range(NT):
                a_, c_ = P(i / NT, s_), P((i + 1) / NT, s_)
                w_ = .2 / max(1e-3, Wh / 2)
                a2, c2 = P(i / NT, s_ + w_), P((i + 1) / NT, s_ + w_)
                b.poly([(x, y, z + .1) for x, y, z in (a_, c_, c2, a2)], RIB)
        for s in (-1, 1):                                                                    # 一圈白色矮墙
            for i in range(NT):
                p0, p1 = P(i / NT, s), P((i + 1) / NT, s)
                J.both(b, [(p0[0], p0[1], HT), (p1[0], p1[1], HT), (p1[0], p1[1], p1[2]), (p0[0], p0[1], p0[2])], ST)
    for cx, cy, Lh, Wh, a in fp['glass']:
        lens(cx, cy, Lh, Wh, a, HT + 1.2, 4.5)
    rg = _r.Random(5)
    def tree(x, y, z, s=1.0, B=None):
        B = B or b
        B.cyl(x, y, z, .3 * s, 2.4 * s, TK, n=6)
        c = TR if rg.random() < .5 else TR2
        eband(B, x, y, (.3, .3, z + 1.8 * s), (2.6 * s, 2.6 * s, z + 3.6 * s), 9, c)
        eband(B, x, y, (2.6 * s, 2.6 * s, z + 3.6 * s), (.3, .3, z + 6.4 * s), 9, c)
    if YB:
        _zh_yard(b, fp, tree, HT, ST, ST2, ST3, GW, CEIL, SHOP, PB)
    else:                                                                                  # 旧样子：屋面上一块灰色平台
        C = [tuple(p) for p in fp['court']]
        b.poly([(x, y, HT + .05) for x, y in C], RF2)
        for q in range(len(C)):
            (xa, ya), (xb, yb) = C[q], C[(q + 1) % len(C)]
            J.both(b, [(xa, ya, HT), (xb, yb, HT), (xb, yb, HT + 1.1), (xa, ya, HT + 1.1)], ST2)
        cx_ = sum(p[0] for p in C) / len(C); cy_ = sum(p[1] for p in C) / len(C)
        for k in range(7):
            tree(cx_ + rg.uniform(-12, 12), cy_ + rg.uniform(-14, 14), HT + .05, rg.uniform(.6, .9))
    # 大门（地编 12-23）：骑楼店面线上 5 个门，门套、门楣、雨棚、玻璃门，一眼看得出是门（fp['doors']，门名字在游戏里挂）
    for ax, ay, bx, by, dn in fp.get('doors', []):
        _zh_door(b, ax, ay, bx, by, O, ST, ST2, ST3)
    # 靠石顶街那边屋顶上的绿化（卫星图上一溜树）
    for i in range(n):
        if fp['arc'][i]: continue
        (ax, ay), (bx, by) = O[i], O[(i + 1) % n]
        Lg = math.hypot(bx - ax, by - ay); ux, uy = (bx - ax) / Lg, (by - ay) / Lg; nx, ny = -uy, ux
        k = 6.0
        while k < Lg - 6:
            px, py = ax + ux * k + nx * 4.5, ay + uy * k + ny * 4.5
            if not any(math.hypot(px - g[0], py - g[1]) < g[2] / 2 + 2 for g in fp['glass']):
                b.box(px - 1.4, px + 1.4, py - 1.4, py + 1.4, HT, HT + .6, GN)
                if rg.random() < .6: tree(px, py, HT + .6, rg.uniform(.6, .9))
            k += rg.uniform(7, 11)
    # 北角圆塔：底层柱廊，上面三层石材竖条夹玻璃，顶层一圈弧形玻璃，再收一个扁玻璃顶
    ox, oy, Rt = fp['tower']
    NS_ = 32
    rp = lambda r, k, z: (ox + r * math.cos(2 * math.pi * k / NS_), oy + r * math.sin(2 * math.pi * k / NS_), z)
    for k in range(0, NS_, 3):
        b.box(rp(Rt, k, 0)[0] - .5, rp(Rt, k, 0)[0] + .5, rp(Rt, k, 0)[1] - .5, rp(Rt, k, 0)[1] + .5, 0, H0 - .9, ST)
    for k in range(NS_):
        b.poly([rp(Rt - 2.6, k, 0), rp(Rt - 2.6, k + 1, 0), rp(Rt - 2.6, k + 1, H0 - .9), rp(Rt - 2.6, k, H0 - .9)], SHOP)
        b.poly([rp(Rt, k, H0 - .9), rp(Rt - 2.6, k, H0 - .9), rp(Rt - 2.6, k + 1, H0 - .9), rp(Rt, k + 1, H0 - .9)], CEIL)
        for z0, z1 in ((H0 - .9, H0 + .7), (H1 - .2, H1 + .3), (HT - 1.0, HT), (HT + 4.0, HT + 4.6)):
            b.poly([rp(Rt + .3, k, z0), rp(Rt + .3, k + 1, z0), rp(Rt + .3, k + 1, z1), rp(Rt + .3, k, z1)], ST2)
        for z0, z1 in ((H0 + .7, H1 - .2), (H1 + .3, HT - 1.0)):
            b.poly([rp(Rt, k, z0), rp(Rt, k + 1, z0), rp(Rt, k + 1, z1), rp(Rt, k, z1)], ST if k % 2 == 0 else GW)
        b.poly([rp(Rt - .4, k, HT), rp(Rt - .4, k + 1, HT), rp(Rt - .4, k + 1, HT + 4.0), rp(Rt - .4, k, HT + 4.0)], GLR if k % 4 else RIB)
        b.poly([rp(Rt + .3, k, HT + 4.6), rp(Rt + .3, k + 1, HT + 4.6), rp(Rt * .55, k + 1, HT + 6.2), rp(Rt * .55, k, HT + 6.2)], GL if k % 4 else RIB)
    b.poly([rp(Rt * .55, k, HT + 6.2) for k in range(NS_)], GL)
    # 南头转角的圆形小塔
    tx, ty = fp['turret']
    b.cyl(tx, ty, H0 + .7, 4.6, HT + 3.0 - H0 - .7, ST, n=24, top=False)
    for zz in (H1, HT - 1.0, HT + 2.4):
        b.cyl(tx, ty, zz - .3, 4.9, .6, ST2, n=24)
    ecap(b, tx, ty, (4.6, 4.6, HT + 3.0), 24, ST)
    for k in range(8):                                                                       # 小穹顶
        z0, z1 = HT + 3.0 + 2.6 * math.sin(math.pi / 2 * k / 8), HT + 3.0 + 2.6 * math.sin(math.pi / 2 * (k + 1) / 8)
        r0, r1 = 4.6 * math.cos(math.pi / 2 * k / 8), 4.6 * math.cos(math.pi / 2 * (k + 1) / 8)
        eband(b, tx, ty, (r0, r0, z0), (max(r1, .2), max(r1, .2), z1), 24, ST)
    # 入口招牌的底板（字在游戏里挂）
    for sxp, syp, sa_, txt in fp['signs']:
        nxp, nyp = math.cos(sa_), math.sin(sa_)
        F = J.Frame(b, sxp + nyp * 6, syp - nxp * 6, math.degrees(sa_) - 90)
        F.box(0, 12, .5, .62, H0 - 1.0, H0 + .3, SIGN if 'C-CITY' in txt else mc('#f4f4f2', Q.STUCCO))
    return b


# ---------------------------------------------------------------------
# 鹭江轮渡（厦鼓线）
# 照片（维基共享资源）：白色双层客渡船；船底深色、吃水线上一道红色宽带；下层是一圈带窗的客舱，
#       上层前半是封闭客舱、后半是带栏杆的露天甲板，顶上一个小驾驶室和旗杆。长约 35 米。长边沿 X，船头朝 +X。
# ---------------------------------------------------------------------
def ferry():
    b = Q.Builder()
    WH, RD, DK, GL, RL = mc('#f4f4f0', Q.STUCCO), mc('#b8261f', Q.GLASS), mc('#2b2f33', Q.GLASS), mc('#2f4656', Q.GLASS), mc('#d9dcdc', Q.GLASS)
    L, B = 34.0, 8.6
    xs = [-L / 2 + L * i / 16 for i in range(17)]
    hw = lambda x: B / 2 * (1 if x < L / 2 - 8 else max(.08, math.sqrt(max(0, 1 - ((x - (L / 2 - 8)) / 8.3) ** 2))))
    for zA, zB, col in ((-1.4, .2, DK), (.2, .8, RD), (.8, 1.6, WH)):
        rings = []
        for x in xs:
            w = hw(x) * (.85 if zA < 0 else 1)
            rings.append([(x, -w, zA), (x, w, zA)])
        for i in range(16):
            (a0, a1), (b0, b1) = rings[i], rings[i + 1]
            wA, wB = hw(xs[i]), hw(xs[i + 1])
            b.poly([(xs[i], -wA, zA), (xs[i + 1], -wB, zA), (xs[i + 1], -wB, zB), (xs[i], -wA, zB)], col)
            b.poly([(xs[i + 1], wB, zA), (xs[i], wA, zA), (xs[i], wA, zB), (xs[i + 1], wB, zB)], col)
    b.poly([(-L / 2, B / 2, -1.4), (-L / 2, -B / 2, -1.4), (-L / 2, -B / 2, 1.6), (-L / 2, B / 2, 1.6)], WH)    # 船尾
    b.poly([(x, -hw(x), 1.6) for x in xs] + [(x, hw(x), 1.6) for x in reversed(xs)], mc('#c9c2b0', Q.CONC))      # 甲板
    # 下层客舱
    b.box(-L / 2 + 1, L / 2 - 7, -B / 2 + .3, B / 2 - .3, 1.6, 4.2, WH)
    for s in (-1, 1):
        b.box(-L / 2 + 2, L / 2 - 8, s * (B / 2 - .32) - .05, s * (B / 2 - .32) + .05, 2.5, 3.6, GL)
    b.box(-L / 2 + .6, L / 2 - 6.5, -B / 2, B / 2, 4.2, 4.5, WH)
    # 上层：前半封闭、后半露天
    b.box(-2, L / 2 - 8, -B / 2 + .6, B / 2 - .6, 4.5, 6.9, WH)
    for s in (-1, 1):
        b.box(-1, L / 2 - 9, s * (B / 2 - .62) - .05, s * (B / 2 - .62) + .05, 5.2, 6.3, GL)
    for x in range(int(-L / 2 + 1), int(L / 2 - 7)):
        for s in (-1, 1):
            b.box(x - .04, x + .04, s * (B / 2 - .1) - .04, s * (B / 2 - .1) + .04, 4.5, 5.5, RL)
    for s in (-1, 1):
        b.box(-L / 2 + 1, L / 2 - 7, s * (B / 2 - .1) - .05, s * (B / 2 - .1) + .05, 5.45, 5.55, RL)
    b.box(-L / 2 + .8, L / 2 - 7.5, -B / 2 + .3, B / 2 - .3, 6.9, 7.15, WH)                   # 顶棚
    b.box(L / 2 - 13, L / 2 - 8.5, -2.2, 2.2, 7.15, 9.0, WH)                                 # 驾驶室
    b.box(L / 2 - 8.6, L / 2 - 8.45, -2, 2, 7.6, 8.6, GL)
    b.cyl(L / 2 - 11, 0, 9.0, .08, 3.0, RL, n=6)
    b.box(L / 2 - 11, L / 2 - 9.8, -.03, .03, 11.2, 12.0, RD)
    return b


# ---------------------------------------------------------------------
# 邮轮（停在东渡邮轮中心码头边）：普通的大型白色邮轮——深蓝船底、白色船身，十来层上层建筑往船尾逐级收，
#       侧面一排排深色阳台窗带，中部挂一排橙色救生艇，船尾一根蓝白烟囱。长边沿 X，船头朝 +X。
# ---------------------------------------------------------------------
def cruise():
    b = Q.Builder()
    WH, NV, GL, OR, BL = mc('#f6f6f3', Q.STUCCO), mc('#1f2f4f', Q.GLASS), mc('#2d4054', Q.GLASS), mc('#e8742a', Q.GLASS), mc('#2a5fa8', Q.GLASS)
    L, B = 250.0, 32.0
    xs = [-L / 2 + L * i / 30 for i in range(31)]
    hw = lambda x: B / 2 * (1 if x < L / 2 - 45 else max(.05, math.sqrt(max(0, 1 - ((x - (L / 2 - 45)) / 46) ** 2))))
    for zA, zB, col in ((-8, 0, NV), (0, 14, WH)):
        for i in range(30):
            wA, wB = hw(xs[i]), hw(xs[i + 1])
            b.poly([(xs[i], -wA, zA), (xs[i + 1], -wB, zA), (xs[i + 1], -wB, zB), (xs[i], -wA, zB)], col)
            b.poly([(xs[i + 1], wB, zA), (xs[i], wA, zA), (xs[i], wA, zB), (xs[i + 1], wB, zB)], col)
    b.poly([(-L / 2, B / 2, -8), (-L / 2, -B / 2, -8), (-L / 2, -B / 2, 14), (-L / 2, B / 2, 14)], WH)
    b.poly([(x, -hw(x), 14) for x in xs] + [(x, hw(x), 14) for x in reversed(xs)], mc('#c8c6c0', Q.CONC))
    for s in (-1, 1):                                                                        # 船身舷窗带
        for z in (4, 8):
            b.box(-L / 2 + 6, L / 2 - 50, s * B / 2 - .05, s * B / 2 + .05, z, z + 1.2, GL)
    # 上层建筑：逐层往后收
    z = 14.0
    for k in range(10):
        xa, xb = -L / 2 + 14 + k * .8, L / 2 - 52 - k * 1.6
        w = B / 2 - 1.5 - (2.5 if k > 6 else 0)
        b.box(xa, xb, -w, w, z, z + 3, WH)
        for s in (-1, 1):
            b.box(xa + 1, xb - 1, s * w - .05, s * w + .05, z + .8, z + 2.3, GL)
        z += 3
    for x in range(-60, 60, 12):                                                             # 救生艇
        for s in (-1, 1):
            b.box(x, x + 9, s * (B / 2 + .2) - 1.3, s * (B / 2 + .2) + 1.3, 17, 19.5, OR)
    b.box(-L / 2 + 30, -L / 2 + 46, -5, 5, z, z + 14, BL)                                     # 烟囱
    b.box(-L / 2 + 30.2, -L / 2 + 45.8, -5.2, 5.2, z + 4, z + 8, WH)
    b.box(L / 2 - 70, L / 2 - 52, -B / 2 + 3, B / 2 - 3, z - 6, z - 3.5, GL)                   # 驾驶台
    return b


# =====================================================================
# 第六批：鹭江道（照维基共享资源实景照片）
# =====================================================================
# ---------------------------------------------------------------------
# 鹭江宾馆（鹭江道 54 号）
# 百度街景（只看不用）：七层，红砖墙配米白石材窗套、壁柱，窗下一块块米白装饰板；一列列白色宝瓶栏杆小阳台；
#       临海一面是直的，转角是一大段圆弧，一直绕到侧街；檐口是一圈深灰绿琉璃瓦的中式坡檐；
#       底层灰色花岗岩，大玻璃窗；正门在直墙转进圆弧的地方：四根米白石柱托着一个翘角瓦顶门廊，挂红灯笼。
# 占地：OSM（一个 C 形，临海直墙 + 大圆弧，后面围出内院），存在 lujiang_fp.json。
# ---------------------------------------------------------------------
def lujiang():
    import json
    fp = json.load(open(os.path.join(HERE, 'lujiang_fp.json'), encoding='utf-8'))
    b = Q.Builder()
    BR, ST, ST2 = mc('#8c4a3a', Q.BRICK), mc('#e4d9c2', Q.STUCCO), mc('#d1c4a9', Q.STUCCO)
    GR, GR2 = mc('#b3ab9c', Q.GRANITE), mc('#9d9585', Q.GRANITE)
    GW, GD = mc('#4d626b', Q.GLASS), mc('#2e3a40', Q.GLASS)
    TL, TL2, RF = mc('#646a67', Q.TILE), mc('#4c5250', Q.TILE), mc('#bdb8ae', Q.CONC)
    RED, WH = mc('#c8281f', Q.GLASS), mc('#f1ede4', Q.STUCCO)
    PB = {'trim': WH, 'stone': WH, 'wall': WH, 'reveal': ST2}
    P = J.pal('#e4d9c2', Q.STUCCO, '#f1ede4', '#b3ab9c', '#2e3a40', '#a2523d', '#55605b', '#434b48', '#d8ccb2', '#3a2a20', '#d1c4a9')
    O = [tuple(p) for p in fp['outer']]; n = len(O)
    G, FH, NF = 5.2, 3.5, 6
    TOP = G + NF * FH                                                                       # 26.2 米
    for i in range(n):
        (ax, ay), (bx, by) = O[i], O[(i + 1) % n]
        Lg = math.hypot(bx - ax, by - ay); ang = math.degrees(math.atan2(by - ay, bx - ax))
        if Lg < .5: continue
        F = J.Frame(b, ax, ay, ang)
        st = fp['street'][i]
        nb = max(1, int(round(Lg / 3.4))); bw = Lg / nb
        # 底层花岗岩 + 大窗
        hs = [(k * bw + .5, (k + 1) * bw - .5) for k in range(nb)] if bw > 1.6 else []
        _holes(F, 0, Lg, 0, G, (hs, (.8, G - .9)), GR, GD, GR2)
        F.box(-.1, Lg + .1, -.3, 0, G - .35, G + .25, ST, skip=('back',))
        # 楼上六层：红砖墙，米白窗套，窗下装饰板
        for f in range(NF):
            zf = G + f * FH
            hs = [(k * bw + .85, (k + 1) * bw - .85) for k in range(nb)] if bw > 2.2 else []
            top = st and f == NF - 1                                                             # 顶层：半圆拱窗（街景）
            _holes(F, 0, Lg, zf, zf + FH, (hs, (zf + .85, zf + FH - (1.25 if top else .45))), BR if st else ST2, GW, ST)
            if top:
                for a0, a1 in hs:
                    r_, c_ = (a1 - a0) / 2, (a0 + a1) / 2; zc = zf + FH - 1.25
                    arc = lambda rr, y: [(c_ + rr * math.cos(math.pi * k / 10), y, zc + rr * math.sin(math.pi * k / 10)) for k in range(11)]
                    F.poly(arc(r_ + .22, -.02), ST); F.poly(arc(r_, -.05), GW)
            if st:
                for a0, a1 in hs:
                    F.box(a0 - .12, a1 + .12, -.1, 0, zf + .2, zf + .7, ST, skip=('back',))           # 窗下装饰板
                    F.box(a0 - .15, a1 + .15, -.14, 0, zf + FH - .45, zf + FH - .25, ST, skip=('back',))   # 窗楣
        if st:
            x = 0.0
            step = bw if Lg < 18 else 2 * bw                                                   # 米白壁柱：圆弧上每开间一根，直墙每两开间
            while x <= Lg + .01:
                F.box(x - .4, x + .4, -.16, 0, G + .25, TOP - .6, ST, skip=('back',)); x += step
            if Lg >= 18:                                                                        # 一列列白色栏杆小阳台（只在直墙上，圆弧上没有）
                for k in range(1, nb - 1, 3):
                    a0, a1 = k * bw + .4, (k + 1) * bw - .4
                    for f in range(1, NF):
                        zf = G + f * FH
                        F.box(a0, a1, -1.0, 0, zf - .18, zf + .05, WH)
                        Q.balustrade(F, a0, a1, -.92, zf + .05, .9, PB)
            # 檐口：米白檐壁 + 一圈深灰绿琉璃瓦坡檐
            F.box(-.2, Lg + .2, -.3, 0, TOP - .6, TOP + .2, ST, skip=('back',))
            F.poly([(-.35, -1.7, TOP + .15), (Lg + .35, -1.7, TOP + .15), (Lg + .35, .8, TOP + 1.55), (-.35, .8, TOP + 1.55)], TL)
            F.poly([(-.35, .8, TOP + 1.25), (Lg + .35, .8, TOP + 1.25), (Lg + .35, -1.7, TOP - .1), (-.35, -1.7, TOP - .1)], TL2)
            F.box(-.35, Lg + .35, -1.8, -1.6, TOP - .15, TOP + .25, TL2)
            F.box(-.35, Lg + .35, .6, 1.0, TOP + 1.45, TOP + 1.9, TL2)
        else:
            F.box(-.2, Lg + .2, -.4, 0, TOP - .5, TOP + .4, ST2, skip=('back',))
    # 檐角起翘：临街两头的转角
    for i in range(n):
        if not (fp['street'][i] and fp['street'][i - 1]): continue
        (ax, ay), (px, py), (qx, qy) = O[i - 1], O[i], O[(i + 1) % n]
        a1 = math.atan2(py - ay, px - ax); a2 = math.atan2(qy - py, qx - px)
        turn = (a2 - a1 + math.pi) % (2 * math.pi) - math.pi
        if turn < math.radians(50): continue                                                   # 只在真正的墙角起翘（圆弧上不翘）
        bis = math.atan2(math.sin(a1 - math.pi / 2) + math.sin(a2 - math.pi / 2), math.cos(a1 - math.pi / 2) + math.cos(a2 - math.pi / 2))
        ox, oy = px + 2.4 * math.cos(bis), py + 2.4 * math.sin(bis)
        J.both(b, [(px, py, TOP + .2), (ox, oy, TOP + 1.3), (px - .8 * math.cos(bis), py - .8 * math.sin(bis), TOP + 1.7)], TL2)
    b.poly([(x, y, TOP + .2) for x, y in O], RF)
    # 屋顶几个机房
    for k, (x, y) in enumerate(((-34, 0), (-30, 15))):
        b.box(x - 3, x + 3, y - 2.5, y + 2.5, TOP + .2, TOP + 3.4, ST2)
    # 正门柱廊 + 翘角瓦顶
    px, py, sa = fp['porch']
    F = J.Frame(b, px, py, math.degrees(sa) + 90)
    F.box(-7, 7, -8.2, 0, -.4, .3, GR)
    for x in (-5.0, -1.8, 1.8, 5.0):
        F.box(x - .65, x + .65, -6.65, -5.35, .3, .9, GR2)
        F.cyl(x, -6.0, .9, .48, 7.3, ST, n=14)
        F.box(x - .62, x + .62, -6.62, -5.38, 8.0, 8.4, ST2)
    F.box(-6.2, 6.2, -6.7, 0, 8.4, 9.4, ST)
    F.box(-2.4, 2.4, -6.85, -6.7, 8.5, 9.3, mc('#7a1d17', Q.GLASS))                             # 匾底（字在游戏里挂）
    J.curved_hip(F, -6.4, 6.4, -6.9, .2, 9.4, 2.6, .9, .7, P, ridge=.3, N=10)
    for x in (-3.4, 3.4):                                                                       # 红灯笼
        F.cyl(x, -6.0, 6.9, .5, .9, RED, n=10)
    return b


# ---------------------------------------------------------------------
# 厦门海关大楼（老海关钟楼，鹭江道 / 海后路口，现在是海关缉私局）
# 百度街景（只看不用）：正面朝鹭江道，一座细高的塔：两侧是白色石材竖墩（方格分缝），正中一条通高的蓝色反光玻璃幕墙；
#       底下三层高的白色裙座，正中石柱门廊 + 一大段台阶；塔顶一圈往外挑的白色铝板“帽子”，四角斜切、底面斜收，正面挂黑色海关关徽；
#       帽子上面再收一小段（一道深色窗带，两根斜伸出来的旗杆），最顶上一块细高的白色板片，挂黑底方框大钟。
# 卫星图（GCJ 偏移改正后）：OSM 那块东西长约 72 米、宽约 22 米：塔在临鹭江道的西头，后面是一段六层的白色楼。
# 正面朝 -Y（海），占地 X ±10.85，Y -36 ~ 36。
# ---------------------------------------------------------------------
def customs():
    b = Q.Builder()
    WH, WH2, WH3 = mc('#eceeed', Q.STUCCO), mc('#d9dcdb', Q.GRANITE), mc('#c6cac9', Q.GRANITE)
    GL, GL2, GD = mc('#6a9ccf', Q.GLASS), mc('#8db6dc', Q.GLASS), mc('#3a4650', Q.GLASS)                # 街景：浅一些的反光蓝
    BK, RED = mc('#1e2226', Q.GLASS), mc('#c8281f', Q.GLASS)
    X, Y0, YT = 10.85, -36.0, -15.0                                                          # 塔：正面宽 21.7，进深 21
    PH, SH, CAP = 13.0, 62.0, 70.0                                                           # 裙座顶、玻璃塔身顶、帽子顶
    # 后面的六层白楼
    for F, L, side in J.faces(b, -X + .6, X - .6, YT, 36.0):
        if side == 'front': continue
        n = max(1, int(L / 3.6)); bw = L / n
        for f in range(6):
            z0 = f * 4.0
            _holes(F, 0, L, z0, z0 + 4.0, ([(k * bw + .7, (k + 1) * bw - .7) for k in range(n)], (z0 + 1.0, z0 + 3.2)), WH2, GD, WH3)
        F.box(-.2, L + .2, -.4, 0, 24.0, 25.0, WH, skip=('back',))
    b.box(-X + .6, X - .6, YT, 36.0, 25.0, 25.1, WH3, skip=('bottom',))
    # 裙座：比塔身两边各宽出一点，白石
    b.box(-X - 1.0, X + 1.0, Y0, YT + 4, 0, PH, WH2)
    for F, L, side in J.faces(b, -X - 1.0, X + 1.0, Y0, YT + 4):
        if side == 'back': continue
        for z in (4.5, 8.8):
            F.box(-.05, L + .05, -.12, 0, z - .12, z + .12, WH3, skip=('back',))
        if side != 'front':
            n = max(1, int(L / 3.4)); bw = L / n
            for k in range(n):
                for z0 in (1.2, 5.4, 9.6):
                    F.box(k * bw + .6, (k + 1) * bw - .6, -.06, 0, z0, z0 + 2.4, GD, skip=('back',))
    b.box(-X - 1.3, X + 1.3, Y0 - .3, YT + 4.3, PH, PH + .8, WH)
    # 正门：四根白石圆柱托一块挑檐，后面玻璃门，前面一大段台阶
    for x in (-4.8, -1.6, 1.6, 4.8):
        b.cyl(x, Y0 - 4.0, 1.8, .55, 7.2, WH, n=14)
    b.box(-6.6, 6.6, Y0 - 5.2, Y0, 9.0, 9.9, WH)
    b.box(-5.5, 5.5, Y0 - .1, Y0, 1.8, 8.6, GD, skip=('back',))
    for k in range(6):
        b.box(-7.5 - k * .2, 7.5 + k * .2, Y0 - 5.2 - (6 - k) * .55, Y0, 0, (k + 1) * .3, WH3, skip=('back',))
    # 玻璃塔身：两侧白石竖墩夹一条通高蓝玻璃（正面、背面），两个侧面白石方格窗
    gx = 5.6
    for s in (-1, 1):
        x0, x1 = sorted((s * gx, s * X))
        b.box(x0, x1, Y0, YT, PH, SH, WH)
        for z in range(int(PH) + 3, int(SH), 3):                                              # 石材横缝
            b.box(x0 - .02, x1 + .02, Y0 - .03, Y0, z - .05, z + .05, WH3, skip=('back',))
    b.box(-gx, gx, Y0 + .6, YT - .6, PH, SH, GL)
    for x in (-3.4, -1.1, 1.1, 3.4):                                                         # 幕墙竖梃
        b.box(x - .08, x + .08, Y0 + .45, Y0 + .6, PH, SH, mc('#cfd8de', Q.GLASS))
    for z in range(int(PH) + 3, int(SH), 3):
        b.box(-gx, gx, Y0 + .5, Y0 + .6, z - .06, z + .06, GL2)
    for F, L, side in J.faces(b, -X, X, Y0, YT):
        if side not in ('left', 'right'): continue
        n = max(1, int(L / 3.0)); bw = L / n
        for f in range(int((SH - PH) / 3.0)):
            z0 = PH + f * 3.0
            for k in range(n):
                F.box(k * bw + .6, (k + 1) * bw - .6, -.05, 0, z0 + .8, z0 + 2.4, GD, skip=('back',))
    # 塔顶“帽子”：往外挑、四角斜切、底面斜收
    def octo(e, c, z):
        return [(-X - e + c, Y0 - e, z), (X + e - c, Y0 - e, z), (X + e, Y0 - e + c, z), (X + e, YT + e - c, z),
                (X + e - c, YT + e, z), (-X - e + c, YT + e, z), (-X - e, YT + e - c, z), (-X - e, Y0 - e + c, z)]
    A, B_, C_ = octo(0, 0, SH), octo(1.4, 3.0, SH + 2.2), octo(1.4, 3.0, CAP)
    loft(b, [A, B_, C_], lambda i, k: WH2 if i == 0 else WH, cap=True, capcol=WH3)
    for z in range(int(SH) + 3, int(CAP), 2):                                                 # 铝板横缝
        J.both(b, [(-X - 1.45 + 3, Y0 - 1.45, z), (X + 1.45 - 3, Y0 - 1.45, z), (X + 1.45 - 3, Y0 - 1.45, z + .08), (-X - 1.45 + 3, Y0 - 1.45, z + .08)], WH3)
    # 关徽（黑色）：一把钥匙和一根双蛇杖交叉
    zc, yf = (SH + 2.2 + CAP) / 2, Y0 - 1.5
    def bar(x0_, z0_, x1_, z1_, w):
        dx, dz = x1_ - x0_, z1_ - z0_; L_ = math.hypot(dx, dz); nx_, nz_ = -dz / L_ * w, dx / L_ * w
        b.poly([(x0_ - nx_, yf, z0_ - nz_), (x1_ - nx_, yf, z1_ - nz_), (x1_ + nx_, yf, z1_ + nz_), (x0_ + nx_, yf, z0_ + nz_)], BK)
    bar(-2.4, zc - 1.6, 2.4, zc + 1.6, .22); bar(-2.4, zc + 1.6, 2.4, zc - 1.6, .22)
    b.poly([(-2.6 + .9 * math.cos(2 * math.pi * k / 12), yf - .01, zc + 1.8 + .9 * math.sin(2 * math.pi * k / 12)) for k in range(12)], BK)
    for s in (-1, 1):
        b.poly([(s * .3, yf - .01, zc + .2), (s * 3.0, yf - .01, zc + 1.3), (s * 2.4, yf - .01, zc - .3)][::(1 if s < 0 else -1)], BK)
    # 帽子上面收一小段：深色窗带 + 两根斜伸的旗杆
    b.box(-X + 2.5, X - 2.5, Y0 + 1.0, YT - 2.0, CAP, CAP + 6.0, WH)
    b.box(-X + 4.0, X - 4.0, Y0 + .9, Y0 + 1.0, CAP + 2.6, CAP + 4.2, GD)
    for s in (-1, 1):
        tube(b, (s * 5.5, Y0 + .8, CAP + 3.0), (s * 7.0, Y0 - 2.5, CAP + 6.5), .08, .06, WH3)
        b.box(s * 7.0 - (0 if s > 0 else 1.6), s * 7.0 + (1.6 if s > 0 else 0), Y0 - 2.55, Y0 - 2.45, CAP + 5.4, CAP + 6.4, RED)
    # 最顶上细高的白板片 + 方框大钟
    z0 = CAP + 6.0
    b.box(-3.6, 3.6, Y0 + 2.0, Y0 + 4.2, z0, z0 + 16.0, WH)
    J.both(b, [(-3.6, Y0 + 2.0, z0 + 16.0), (3.6, Y0 + 2.0, z0 + 16.0), (3.6, Y0 + 2.0, z0 + 18.2)], WH)      # 顶上斜着收尖
    J.both(b, [(3.6, Y0 + 4.2, z0 + 16.0), (-3.6, Y0 + 4.2, z0 + 16.0), (3.6, Y0 + 4.2, z0 + 18.2)], WH)
    J.both(b, [(3.6, Y0 + 2.0, z0 + 18.2), (3.6, Y0 + 4.2, z0 + 18.2), (-3.6, Y0 + 4.2, z0 + 16.0), (-3.6, Y0 + 2.0, z0 + 16.0)], WH)
    for s in (-1, 1):                                                                           # 两侧竖鳍
        b.box(s * 3.6 - .25, s * 3.6 + .25, Y0 + 1.6, Y0 + 6.0, z0, z0 + 15.0, WH2)
    cz = z0 + 12.2
    b.box(-3.0, 3.0, Y0 + 1.8, Y0 + 2.0, cz - 3.0, cz + 3.0, WH3, skip=('back',))
    b.poly([(2.6 * math.cos(2 * math.pi * k / 24), Y0 + 1.75, cz + 2.6 * math.sin(2 * math.pi * k / 24)) for k in range(24)], BK)
    for k in range(12):                                                                          # 刻度
        a = 2 * math.pi * k / 12; r0, r1 = 2.0, 2.45
        J.both(b, [(r0 * math.cos(a) - .08, Y0 + 1.7, cz + r0 * math.sin(a)), (r1 * math.cos(a) - .08, Y0 + 1.7, cz + r1 * math.sin(a)),
                   (r1 * math.cos(a) + .08, Y0 + 1.7, cz + r1 * math.sin(a)), (r0 * math.cos(a) + .08, Y0 + 1.7, cz + r0 * math.sin(a))], WH)
    J.both(b, [(-.1, Y0 + 1.68, cz), (.1, Y0 + 1.68, cz), (.1, Y0 + 1.68, cz + 1.9), (-.1, Y0 + 1.68, cz + 1.9)], WH)      # 指针
    J.both(b, [(0, Y0 + 1.68, cz - .1), (1.3, Y0 + 1.68, cz - .1), (1.3, Y0 + 1.68, cz + .1), (0, Y0 + 1.68, cz + .1)], WH)
    return b


# =====================================================================
# 第七批：海峡大剧院、筼筜书院（网上公开照片，只看不用）
# =====================================================================
# ---------------------------------------------------------------------
# 海峡大剧院（会展中心旁）
# 照片：一个大长方体，四周一圈通高的白色细长柱片，柱片后面是玻璃；顶上一片很大的屋盖，深深出挑，
#       四个角往上翘（现代版的中式庑殿顶），檐口是一层层的横向线条；夜里檐口打成金色。坐在花岗岩台基上。
# ---------------------------------------------------------------------
def theatre():
    b = Q.Builder()
    P = J.pal('#efe8d8', Q.STUCCO, '#f6f1e6', '#c9c1b0', '#2a3d4a', '#9a4a33', '#e4d8bc', '#d6c7a2', '#f1ebdf', '#3a2a20', '#d9d0bd')
    WH, GL, GR = mc('#f3eee2', Q.STUCCO), mc('#2c4352', Q.GLASS), mc('#c5bdad', Q.GRANITE)
    X, Y, H = 96.0, 76.0, 28.0
    b.box(-X - 14, X + 14, -Y - 14, Y + 14, -1, 1.6, GR, skip=('bottom',))                  # 台基
    for k in range(8):
        b.box(-40 + k * .3, 40 - k * .3, -Y - 14 - (8 - k) * .45, -Y - 14, -1, -1 + (k + 1) * 2.6 / 8, GR, skip=('bottom', 'back'))
    b.box(-X, X, -Y, Y, 1.6, H, GL)                                                       # 玻璃体
    for sx, sy, L, along in ((0, -1, X, 'x'), (0, 1, X, 'x'), (-1, 0, Y, 'y'), (1, 0, Y, 'y')):
        n = int(2 * L / 6.5)
        for k in range(n + 1):
            t = -L + 2 * L * k / n
            if along == 'x':
                y = sy * (Y + 5); b.box(t - .7, t + .7, y - 1.6, y + 1.6, 1.6, H + 2, WH)
            else:
                x = sx * (X + 5); b.box(x - 1.6, x + 1.6, t - .7, t + .7, 1.6, H + 2, WH)
    b.box(-X - 7, X + 7, -Y - 7, Y + 7, H + 2, H + 3.2, WH)                                # 檐下一圈横梁
    # 檐口：九层横线一层层往外挑，四个角一起往上翘
    SO, ED = mc('#e9e2d2', Q.STUCCO), mc('#f4efe4', Q.STUCCO)
    NL, N, LIFT = 9, 24, 6.0
    def outline(o, z):
        X1, Y1 = X + o, Y + o
        corners = [(-X1, -Y1), (X1, -Y1), (X1, Y1), (-X1, Y1)]
        pts = []
        for e in range(4):
            (ax, ay), (bx_, by) = corners[e], corners[(e + 1) % 4]
            for i in range(N):
                t = i / N
                pts.append((ax + (bx_ - ax) * t, ay + (by - ay) * t, z + LIFT * abs(2 * t - 1) ** 3))
        return pts
    prev = outline(7, H + 3.2)
    for k in range(NL):
        o, z = 8 + k * .75, H + 3.2 + k * .42
        lo, hi = outline(o, z), outline(o, z + .42)
        n = len(lo)
        for i in range(n):
            j = (i + 1) % n
            b.poly([lo[i], lo[j], hi[j], hi[i]], ED if k % 2 else WH)                  # 侧面
            b.poly([prev[j], prev[i], lo[i], lo[j]], SO) if k == 0 else b.poly([(prev[j][0], prev[j][1], lo[j][2]), (prev[i][0], prev[i][1], lo[i][2]), lo[i], lo[j]], SO)   # 底面
        prev = hi
    zt = H + 3.2 + NL * .42
    J.curved_hip(b, -X - 8 - (NL - 1) * .75, X + 8 + (NL - 1) * .75, -Y - 8 - (NL - 1) * .75, Y + 8 + (NL - 1) * .75, zt, 6.0, 0.0, LIFT, P, ridge=.42, N=N)
    return b


# ---------------------------------------------------------------------
# 筼筜书院（筼筜湖边）
# 照片：闽南式书院：白墙、灰瓦，屋脊两头翘起燕尾；门厅前檐一排深褐色木柱，门楣挂匾「筼筜书院」（游戏里另挂）；
#       进门是红砖铺地的天井，两侧廊屋，后面是正厅；花岗岩台基。正面朝 -Y。
# ---------------------------------------------------------------------
def shuyuan():
    b = Q.Builder()
    P = J.pal('#f3f1ec', Q.STUCCO, '#faf9f6', '#b9b3a6', '#2b2f30', '#a8442e', '#5d6266', '#6b7074', '#e8e4da', '#3a2a20', '#d8d3c8')
    TB, GR, BR = mc('#3b2a20', Q.GLASS), mc('#b9b3a6', Q.GRANITE), mc('#b2523a', Q.BRICK)
    b.box(-25, 25, -24, 24, -.8, .5, GR, skip=('bottom',))
    b.box(-17, 17, -13, 7, .5, .56, BR)                                                    # 天井红砖地
    def hall(x0, x1, y0, y1, H, rh, porch=True):
        for F, L, side in J.faces(b, x0, x1, y0 + (2.2 if porch else 0), y1):
            F.box(0, L, -.05, .25, .5, H, P['wall'])
            if side == 'front':
                F.box(L / 2 - 1.6, L / 2 + 1.6, -.12, 0, .5, H - 1.2, TB, skip=('back',))  # 木门
                for xx in (L / 2 - 5.5, L / 2 + 5.5):
                    F.box(xx - .9, xx + .9, -.1, 0, 1.6, H - 1.6, mc('#5b4334', Q.GLASS), skip=('back',))   # 木格窗
            F.box(-.1, L + .1, -.15, 0, .5, 1.3, GR, skip=('back',))                         # 花岗岩勒脚
        if porch:
            n = max(3, int((x1 - x0) / 3.4))
            for k in range(n + 1):
                b.box(x0 + k * (x1 - x0) / n - .16, x0 + k * (x1 - x0) / n + .16, y0 + .3, y0 + .62, .5, H, TB)
            b.box(x0, x1, y0 + .2, y0 + .7, H - .5, H, TB)
        J.gable_roof(b, x0, x1, y0, y1, H, rh, 1.0, P)
        J.swallowtail(b, x0 - .4, x1 + .4, (y0 + y1) / 2, H + rh * (y1 - y0) / (y1 - y0 + 2) - .1, P, h=.3)
    hall(-14, 14, -22, -13, 5.0, 2.4)                                                       # 门厅
    hall(-15, 15, 7, 21, 6.0, 3.2)                                                          # 正厅
    for s in (-1, 1):                                                                       # 两侧廊屋
        x0, x1 = sorted((s * 17, s * 22))
        b.box(x0, x1, -13, 7, .5, 4.0, P['wall'])
        for k in range(6):
            b.box(s * 17 - .15 - (0 if s > 0 else 0), s * 17 + .15, -13 + k * 4 - .15, -13 + k * 4 + .15, .5, 4.0, TB)
        gable_y(b, x0, x1, -13.6, 7.6, 4.0, 1.6, .7, P['roof'], P['wall'], P['ridge'])
    b.box(-14.5, 14.5, -22.4, -22.2, 3.6, 4.4, TB)                                           # 门楣匾底
    return b


# =====================================================================
# 第八批：鼓浪屿天主堂、前日本驻厦门领事馆
# =====================================================================
def pointed(F, cx, w, z0, h, y, col):
    """尖拱门窗（墙面局部坐标，-y 朝外）：下面长方形，上面一个尖顶。"""
    J.both(F, [(cx - w / 2, y, z0), (cx + w / 2, y, z0), (cx + w / 2, y, z0 + h - w * .7), (cx, y, z0 + h), (cx - w / 2, y, z0 + h - w * .7)], col)


# ---------------------------------------------------------------------
# 鼓浪屿天主堂（鹿礁路，1917）
# 照片（维基共享资源）：白色哥特式小教堂；正面正中一座山墙塔：尖拱大门、上面一个玫瑰圆窗、顶上三角山尖和十字架，
#       两侧矮一点的侧立面带小尖拱门和栏杆，到处是细细的尖塔（小尖柱）；侧墙一排尖拱长窗，后面是多边形的半圆后殿，
#       橙红瓦屋顶。正面朝 -Y。
# ---------------------------------------------------------------------
def catholic():
    b = Q.Builder()
    WH, WH2, DK, RF, GL = mc('#f1efe9', Q.STUCCO), mc('#e3e0d8', Q.STUCCO), mc('#3a3530', Q.GLASS), mc('#c8603e', Q.TILE), mc('#4b5f78', Q.GLASS)
    y0, y1, X, H = -8.0, 12.0, 6.0, 9.0
    b.box(-X - 1, X + 1, y0 - 3, y1 + 7, -.8, .4, mc('#bdb6a8', Q.GRANITE), skip=('bottom',))
    b.box(-X, X, y0, y1, .4, H, WH)
    for F, L, side in J.faces(b, -X, X, y0 + 1, y1):
        if side in ('left', 'right'):
            for k in range(5):
                cx = 2 + k * (L - 4) / 4
                pointed(F, cx, 1.2, 2.2, 5.2, -.05, GL)
                F.box(cx + (L - 4) / 8 - .35, cx + (L - 4) / 8 + .35, -.6, 0, .4, H - .5, WH2, skip=('back',)) if k < 4 else None   # 扶壁
    gable_y(b, -X - .2, X + .2, y0, y1, H, 3.6, .6, RF, WH, WH2)
    # 后殿：半个八边形，矮一点，橙红瓦攒顶
    R = X
    pts = [(R * math.cos(math.pi * k / 4 - math.pi), y1 + R * math.sin(math.pi * k / 4 - math.pi) * -1) for k in range(5)]
    for i in range(4):
        (ax, ay), (bx_, by) = pts[i], pts[i + 1]
        J.both(b, [(ax, ay, .4), (bx_, by, .4), (bx_, by, H - 1), (ax, ay, H - 1)], WH)
        J.both(b, [(ax * 1.08, y1 + (ay - y1) * 1.08, H - 1), (bx_ * 1.08, y1 + (by - y1) * 1.08, H - 1), (0, y1, H + 2.2)], RF)
        mx, my = (ax + bx_) / 2, (ay + by) / 2
        J.both(b, [(mx - .5 * (bx_ - ax) / 4, my - .5 * (by - ay) / 4 + (my - y1) * .02, 2.5), (mx + .5 * (bx_ - ax) / 4, my + .5 * (by - ay) / 4 + (my - y1) * .02, 2.5),
                   (mx + .5 * (bx_ - ax) / 4, my + .5 * (by - ay) / 4 + (my - y1) * .02, 6.5), (mx - .5 * (bx_ - ax) / 4, my - .5 * (by - ay) / 4 + (my - y1) * .02, 6.5)], GL)
    # 正立面
    T = 3.3
    b.box(-T, T, y0 - 1.2, y0 + 2, .4, 17.5, WH)                                          # 中间山墙塔
    b.poly([(-T, y0 - 1.2, 17.5), (T, y0 - 1.2, 17.5), (0, y0 - 1.2, 20.5)], WH)
    b.poly([(T, y0 + 2, 17.5), (-T, y0 + 2, 17.5), (0, y0 + 2, 20.5)], WH)
    b.poly([(T, y0 - 1.2, 17.5), (T, y0 + 2, 17.5), (0, y0 + 2, 20.5), (0, y0 - 1.2, 20.5)], WH2)
    b.poly([(0, y0 - 1.2, 20.5), (0, y0 + 2, 20.5), (-T, y0 + 2, 17.5), (-T, y0 - 1.2, 17.5)], WH2)
    b.box(-.12, .12, y0 + .3, y0 + .5, 20.3, 23.2, DK); b.box(-.8, .8, y0 + .3, y0 + .5, 22.0, 22.25, DK)   # 十字架
    F = J.Frame(b, -T, y0 - 1.2, 0)
    pointed(F, T, 2.8, .4, 5.8, -.06, DK)                                                  # 尖拱大门
    J.both(F, [(T + 1.6 * math.cos(2 * math.pi * k / 20), -.06, 11.5 + 1.6 * math.sin(2 * math.pi * k / 20)) for k in range(20)], GL)   # 玫瑰窗
    J.both(F, [(T + 2.0 * math.cos(2 * math.pi * k / 20), -.04, 11.5 + 2.0 * math.sin(2 * math.pi * k / 20)) for k in range(20)], WH2)
    for zz in (7.2, 14.6):
        b.box(-T - .1, T + .1, y0 - 1.5, y0 - 1.2, zz - .15, zz + .15, WH2)
    for s in (-1, 1):                                                                       # 两侧矮立面 + 小尖拱门 + 栏杆
        x0, x1 = sorted((s * T, s * (X + .4)))
        b.box(x0, x1, y0 - .6, y0 + 1, .4, 11, WH)
        F2 = J.Frame(b, x0, y0 - .6, 0)
        pointed(F2, (x1 - x0) / 2, 1.4, .4, 4.0, -.06, DK)
        pointed(F2, (x1 - x0) / 2, 1.0, 6.0, 3.2, -.06, GL)
        Q.balustrade(b, x0, x1, y0 - .5, 11, .8, {'trim': WH, 'stone': WH, 'wall': WH, 'reveal': WH2})
    for x in (-X - .4, -T, T, X + .4):                                                      # 小尖柱
        top = 18.5 if abs(x) < T + .1 else 13
        b.box(x - .35, x + .35, y0 - 1.6, y0 - .9, .4, top, WH2)
        b.poly([(x - .35, y0 - 1.6, top), (x + .35, y0 - 1.6, top), (x, y0 - 1.25, top + 2)], WH2)
        b.poly([(x + .35, y0 - .9, top), (x - .35, y0 - .9, top), (x, y0 - 1.25, top + 2)], WH2)
        b.poly([(x + .35, y0 - 1.6, top), (x + .35, y0 - .9, top), (x, y0 - 1.25, top + 2)], WH2)
        b.poly([(x - .35, y0 - .9, top), (x - .35, y0 - 1.6, top), (x, y0 - 1.25, top + 2)], WH2)
    return b


# ---------------------------------------------------------------------
# 前日本驻厦门领事馆（鹿礁路）
# 照片（网上公开照片，只看不用）：两层红砖楼，一排排半圆拱窗，拱券和腰线是白色；底层正面是拱廊；
#       橙红瓦四坡顶；正中门楼凸出一点，顶上一个白边的小方塔。正面朝 -Y。
# ---------------------------------------------------------------------
def jpcons():
    b = Q.Builder()
    P = J.pal('#9a4d3c', Q.BRICK, '#efe9dc', '#bdb5a5', '#2c3434', '#9a4d3c', '#cf6a42', '#b9573a', '#e2d9c8', '#3a2a20', '#d6ccb8')
    WH = mc('#efe9dc', Q.STUCCO)
    X, Y, fh = 15.0, 11.0, 4.6
    b.box(-X - 1.2, X + 1.2, -Y - 3.5, Y + 1.2, -1, .8, mc('#b0a898', Q.GRANITE), skip=('bottom',))
    for F, L, side in J.faces(b, -X, X, -Y, Y):
        J.wall_windows(F, L, .8, 2, fh, 3.4, P, ww=1.5, wh=2.6, arch=True, quoin=True)
    for k in range(9):                                                                     # 正面底层拱廊
        x0 = -X + 1 + k * (2 * X - 2) / 9
        Q.Builder.arch_panel(b, x0 + .3, x0 + (2 * X - 2) / 9 - .3, .8 + fh - .3, -Y - 3.0, -Y - 2.4, P['wall'], WH, n=10)
        b.box(x0 - .3, x0 + .3, -Y - 3.0, -Y - 2.4, .8, .8 + fh - .3, P['wall'])
    b.box(X - 1.3, X - .7, -Y - 3.0, -Y - 2.4, .8, .8 + fh - .3, P['wall'])
    b.box(-X, X, -Y - 3.1, -Y, .8 + fh - .3, .8 + fh + .2, WH)
    Q.balustrade(b, -X, X, -Y - 2.9, .8 + fh + .2, 1.0, P)
    z = .8 + 2 * fh
    b.box(-X - .4, X + .4, -Y - .4, Y + .4, z, z + .6, WH)
    J.curved_hip(b, -X, X, -Y, Y, z + .6, 3.6, 1.2, .1, P, ridge=.25, N=10)
    # 门楼：比拱廊再凸出一点，底层一个大拱门，楼上一扇拱窗，顶上一个白边的小方塔
    DK = mc('#2c3434', Q.GLASS)
    for s_ in (-1, 1):
        b.box(min(s_ * 3.4, s_ * 2.0), max(s_ * 3.4, s_ * 2.0), -Y - 4.2, -Y - 2.4, .8, z + 1.4, P['wall'])
        for zz in range(1, int(z + 1), 1):
            b.box(min(s_ * 3.45, s_ * 2.6), max(s_ * 3.45, s_ * 2.6), -Y - 4.25, -Y - 4.15, zz, zz + .3, WH) if zz % 2 else None   # 白色隅石
    Q.Builder.arch_panel(b, -2.0, 2.0, .8 + fh - .2, -Y - 4.2, -Y - 2.4, P['wall'], WH, n=12)
    b.box(-2.0, 2.0, -Y - 4.2, -Y - 2.4, .8 + fh - .2, z + 1.4, P['wall'])
    b.box(-1.9, 1.9, -Y - 2.45, -Y - 2.4, .8, .8 + fh - 1.6, DK)
    b.box(-.9, .9, -Y - 4.25, -Y - 4.2, .8 + fh + 1.0, .8 + fh + 3.4, DK)
    Q.Builder.arch_panel(b, -1.2, 1.2, .8 + fh + 4.2, -Y - 4.3, -Y - 4.2, WH, WH, n=10)
    b.box(-3.7, 3.7, -Y - 4.5, -Y - 2.1, z + 1.4, z + 1.9, WH)
    b.box(-2.0, 2.0, -Y - 3.9, -Y - 1.0, z + 1.9, z + 4.6, P['wall'])                      # 小方塔
    b.box(-2.2, 2.2, -Y - 4.1, -Y - .8, z + 4.6, z + 5.1, WH)
    b.box(-.6, .6, -Y - 3.95, -Y - 3.9, z + 2.5, z + 4.0, DK)
    return b


# =====================================================================
# 精修：日光岩、郑成功像（照维基共享资源实景照片重做）
# =====================================================================
def rockdome(b, cx, cy, z0, rx, ry, h, seed, cols, NU=48, NV=20, p=2.2, q=.55):
    """一块圆滚滚的大花岗岩：经纬网格，截面从底往上收成穹顶，表面加噪声；颜色按竖向条纹在几种岩色间变（雨水冲出的竖纹）。"""
    import random as _r
    rg = _r.Random(seed); ph = [rg.uniform(0, 6.28) for _ in range(6)]
    def pt(i, j):
        a = 2 * math.pi * i / NU; v = j / NV
        n = 1 + .07 * math.sin(a * 3 + ph[0] + v * 3) + .05 * math.sin(a * 7 + ph[1] - v * 5) + .03 * math.sin(a * 13 + ph[2] + v * 9)
        r = (1 - v ** p) ** q * n
        return (cx + rx * r * math.cos(a), cy + ry * r * math.sin(a), z0 + h * v * (1 + .04 * math.sin(a * 2 + ph[3])))
    for j in range(NV):
        for i in range(NU):
            w = math.sin(i * .61 + ph[4]) * .6 + math.sin(i * 1.73 + j * .35 + ph[5]) * .3 + math.sin(j * 1.1 + i * .2) * .25 + rg.uniform(-.25, .25)
            k = min(len(cols) - 1, max(0, int((w + 1.2) / 2.4 * len(cols))))
            b.poly([pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)], cols[k])
    b.poly([pt(i, NV) for i in range(NU)][::-1][::-1], cols[0])
    return lambda v: z0 + h * v


def metafig(b, build, col, res=.06):
    """用变形球捏一个形体：build(ball, seg, ell) 往里加元素，转成网格拼进 b。"""
    mbd = bpy.data.metaballs.new('mf'); mbd.resolution = res; mbd.threshold = .6
    RM = 1.4
    def ball(x, y, z, r, st=2.0):
        e = mbd.elements.new(); e.type = 'BALL'; e.co = (x, y, z); e.radius = r * RM; e.stiffness = st
    def seg(p_, q_, r0, r1, n=None):
        L = math.dist(p_, q_); n = n or max(3, int(L / (min(r0, r1) * .45)))
        for k in range(n + 1):
            t = k / n; ball(*(p_[c] + (q_[c] - p_[c]) * t for c in range(3)), r0 + (r1 - r0) * t)
    def ell(x, y, z, rx, ry, rz):
        e = mbd.elements.new(); e.type = 'ELLIPSOID'; e.co = (x, y, z); e.radius = 1.0; e.size_x, e.size_y, e.size_z = rx * RM * 1.35, ry * RM * 1.35, rz * RM * 1.35; e.stiffness = 2.0
    build(ball, seg, ell)
    ob = bpy.data.objects.new('mf', mbd); bpy.context.scene.collection.objects.link(ob)
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    for poly in me.polygons:
        b.poly([tuple(me.vertices[v].co) for v in poly.vertices], col)
    bpy.data.objects.remove(ob)


# ---------------------------------------------------------------------
# 郑成功像（鼓浪屿皓月园覆鼎岩）
# 照片：海边一块很高的圆顶大礁石（灰褐色、带竖向水痕），顶上一圈栏杆的小平台；平台上一尊灰白花岗岩巨像：
#       披甲戴盔、身后长披风垂到脚，两手在胸前按着一把竖着的长剑，面朝大海。正面朝 -Y。
# ---------------------------------------------------------------------
def koxinga():
    b = Q.Builder()
    RK = [mc('#7f7464', Q.GRANITE), mc('#877b69', Q.GRANITE), mc('#8f8370', Q.GRANITE), mc('#978a75', Q.GRANITE)]
    ST, RL = mc('#d2cdc2', Q.GRANITE), mc('#e9e9e6', Q.GLASS)
    zt = rockdome(b, 0, 0, -3, 15, 12, 20, 3, RK, p=3.0, q=.45)(1) - .6
    for cx, cy, s in ((-12, 8, 6), (10, 10, 5), (14, -6, 4)):                              # 脚下几块小礁石
        rockdome(b, cx, cy, -2, s, s * .8, s * .9, 7 + cx, RK, NU=20, NV=8)
    b.cyl(0, 0, zt - 1, 6.0, 1.4, ST, n=24)                                                # 顶上的小平台
    for k in range(24):
        a = 2 * math.pi * k / 24
        b.box(math.cos(a) * 5.8 - .05, math.cos(a) * 5.8 + .05, math.sin(a) * 5.8 - .05, math.sin(a) * 5.8 + .05, zt + .4, zt + 1.5, RL)
    b.cyl(0, 0, zt + .4, 2.6, 1.6, ST, n=16)                                               # 像座
    Z, S = zt + 2.0, 6.2                                                                    # 人像约 13 米
    def body(ball, seg, ell):
        P = lambda x, y, z: (x * S, y * S, Z + z * S)
        E = lambda c, rx, ry, rz: ell(*P(*c), rx * S, ry * S, rz * S)
        G = lambda a, b_, r0, r1: seg(P(*a), P(*b_), r0 * S, r1 * S)
        B = lambda c, r: ball(*P(*c), r * S)
        E((0, .03, .45), .26, .2, .45)                                                     # 长袍下摆（站立，到脚）
        E((0, .02, 1.05), .24, .17, .3)                                                    # 铠甲胸腹
        E((0, .03, 1.38), .3, .17, .1)                                                     # 肩甲
        E((0, .14, .85), .3, .12, .75)                                                     # 身后披风，垂到脚
        G((0, .03, 1.45), (0, .02, 1.56), .07, .07)                                        # 颈
        E((0, 0, 1.68), .1, .11, .13)                                                      # 头
        E((0, .01, 1.79), .12, .13, .07)                                                   # 盔
        B((0, .02, 1.88), .035)
        for s_ in (-1, 1):                                                                  # 两臂收到胸前按剑
            G((s_ * .27, .03, 1.36), (s_ * .24, -.06, 1.08), .07, .06)
            G((s_ * .24, -.06, 1.08), (s_ * .05, -.17, 1.0), .055, .05)
        B((0, -.19, 1.0), .06)                                                             # 两手
        G((0, -.2, 1.1), (0, -.22, .2), .022, .02)                                         # 竖着的长剑
        E((0, -.2, 1.04), .07, .02, .02)                                                   # 剑格
        for s_ in (-1, 1):
            E((s_ * .1, -.06, .04), .07, .11, .04)                                         # 靴
    metafig(b, body, ST, res=.12)
    return b


# ---------------------------------------------------------------------
# 日光岩（鼓浪屿最高处）
# 照片：一块巨大的圆顶花岗岩独石，灰褐色、满是竖向水痕；顶上一座石砌的小平台（一圈垛口），旗杆上挂国旗；
#       一侧有一道带白色栏杆的石阶沿着岩壁往上爬；脚下一堆小一点的圆石，树木围着。
# ---------------------------------------------------------------------
def riguang():
    b = Q.Builder()
    RK = [mc('#7d7464', Q.GRANITE), mc('#857b6a', Q.GRANITE), mc('#8e8371', Q.GRANITE), mc('#968a77', Q.GRANITE), mc('#9e917d', Q.GRANITE)]
    ST, RL, RD = mc('#b9b2a4', Q.GRANITE), mc('#f0f0ee', Q.GLASS), mc('#d42a20', Q.GLASS)
    zf = rockdome(b, 0, 0, -4, 16, 12, 38, 11, RK, p=2.6, q=.5)
    rockdome(b, -9, 5, -4, 12, 10, 29, 23, RK, p=2.4, q=.5)                              # 旁边贴着的第二块，轮廓不对称
    zt = zf(1) - 1.2
    for cx, cy, s, h in ((-16, 6, 9, 16), (13, 9, 8, 13), (8, -13, 7, 11), (-10, -12, 8, 12), (19, -2, 6, 9), (-20, -6, 6, 8)):
        rockdome(b, cx, cy, -3, s, s * .85, h, int(cx * 3 + cy), RK, NU=28, NV=10)
    # 顶上石砌观景台：一圈垛口
    W2 = 4.2
    b.box(-W2, W2, -W2, W2, zt - 2.5, zt, ST)
    for F, L, side in J.faces(b, -W2, W2, -W2, W2):
        F.box(0, L, -.05, .45, zt, zt + .9, ST)
        k = .2
        while k < L - .5:
            F.box(k, k + .6, -.05, .45, zt + .9, zt + 1.5, ST); k += 1.2
    b.cyl(2.6, 2.6, zt, .09, 10, RL, n=6)
    b.box(2.7, 5.1, 2.55, 2.65, zt + 8.3, zt + 9.9, RD)                                    # 国旗
    # 沿岩壁往上爬的石阶 + 白栏杆（螺旋上升的一条带）
    for k in range(70):
        t = k / 70; a = -1.2 + t * 4.4; v = .08 + t * .86
        r = (1 - v ** 2.6) ** .5
        rx, ry = 16 * r * 1.12 + 1.8, 12 * r * 1.12 + 1.8
        x, y, z = rx * math.cos(a), ry * math.sin(a), zf(v)
        b.box(x - .9, x + .9, y - .9, y + .9, z - .25, z, ST)
        nx, ny = math.cos(a), math.sin(a)
        b.box(x + nx * .9 - .04, x + nx * .9 + .04, y + ny * .9 - .04, y + ny * .9 + .04, z, z + 1.05, RL)
    return b


BUILD = {'station': station, 'tianwang': tianwang, 'daxiong': daxiong, 'dabei': dabei, 'cangjing': cangjing, 'zhonglou': zhonglou,
         'hulishan': hulishan, 'qiaobo': qiaobo, 'lundu': lundu,
         'huizhan': huizhan, 'gangqin': gangqin, 'gqpont': gqpont, 'pavilion': pavilion, 'zsgate': zsgate, 'zcagate': zcagate,
         'xmgate': xmgate, 'zwgate': zwgate, 'goddess': goddess,
         'bagua': bagua, 'xiehe': xiehe, 'huangry': huangry, 'haitian': haitian,
         'kempinski': kempinski, 'westin': westin, 'zhonghua': zhonghua, 'ferry': ferry, 'cruise': cruise,
         'lujiang': lujiang, 'customs': customs,
         'theatre': theatre, 'shuyuan': shuyuan,
         'catholic': catholic, 'jpcons': jpcons,
         'koxinga': koxinga, 'riguang': riguang}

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
    for name, fn in BUILD.items():
        if ONLY and name not in ONLY:
            continue
        for ob in list(bpy.data.objects):
            bpy.data.objects.remove(ob)
        ZH_EXTRA.clear()
        b = fn()
        body = b.finish('body')
        Q.bake_body(body, 4096, dirt=.35)
        extra = []
        for en, eb in ZH_EXTRA.items():                                                     # 中华城：内院立面单独一个物件
            eo = eb.finish(en); Q.bake_body(eo, 2048, dirt=.35); extra.append(eo)
        bpy.ops.object.select_all(action='DESELECT')
        body.select_set(True)
        for eo in extra: eo.select_set(True)
        path = os.path.join(OUT, name + '.glb')
        bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_image_format='JPEG', export_yup=True)
        print('导出', name, round(os.path.getsize(path) / 1e6, 2), 'MB')

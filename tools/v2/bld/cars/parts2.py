# 汽车小件第二版（生图建模 2026-11-30，总策划第二轮意见）：深凹多辐轮毂 + 有厚度的轮胎、圆角后视镜、嵌入式门把手、格栅横条、蜂窝网、前唇
import math
import bmesh
from mathutils import Vector, Matrix
import lib

TAU = math.tau


def _ring(bm, pts):
    return [bm.verts.new(p) for p in pts]


def _bridge(bm, A, B, closed=True):
    n = len(A)
    for k in range(n if closed else n - 1):
        k2 = (k + 1) % n
        try: bm.faces.new((A[k], A[k2], B[k2], B[k]))
        except ValueError: pass


def wheel2(R, W, M_tire, M_rim, M_in, spokes=10, style='spoke', rim=.68, side=1, seg=20, dish=.055, M_cal=None):
    """轮子（本地 X = 轮轴，side=+1 外侧朝 +X）：
    轮胎 = 有鼓出侧壁的回转体（侧壁看得出厚度）；轮辋外圈一道唇；辐条从凹进去 dish 的轮心斜着连到轮辋唇（深凹）；辐条后面是深色内腔 + 刹车盘"""
    S = side; rr = R * rim; hw = W / 2
    # 轮胎截面（r, x）：从外侧胎圈绕胎面到内侧胎圈
    prof = [(rr + .005, hw - .012), (rr + .03, hw + .004), (R - .04, hw + .012), (R - .006, hw - .02),
            (R - .006, -hw + .02), (R - .04, -hw - .012), (rr + .03, -hw - .004), (rr + .005, -hw + .012)]
    bm = lib.bm_of(M_tire); rings = []
    for k in range(seg):
        a = TAU * k / seg; c, s = math.cos(a), math.sin(a)
        rings.append([bm.verts.new((S * x, c * r, s * r)) for r, x in prof])
    for k in range(seg):
        A, B = rings[k], rings[(k + 1) % seg]
        for j in range(len(prof) - 1):
            f = (A[j], B[j], B[j + 1], A[j + 1]) if S > 0 else (A[j], A[j + 1], B[j + 1], B[j])
            bm.faces.new(f)
    # 轮辋：外唇（外侧一圈圆环）+ 筒（往里）
    bm = lib.bm_of(M_rim); xo = hw - .006
    lip = [(rr + .006, xo - .012), (rr + .004, xo + .006), (rr - .02, xo + .002)]
    rings = []
    for k in range(seg):
        a = TAU * k / seg; c, s = math.cos(a), math.sin(a)
        rings.append([bm.verts.new((S * x, c * r, s * r)) for r, x in lip])
    for k in range(seg):
        A, B = rings[k], rings[(k + 1) % seg]
        for j in range(len(lip) - 1):
            f = (A[j], B[j], B[j + 1], A[j + 1]) if S > 0 else (A[j], A[j + 1], B[j + 1], B[j])
            bm.faces.new(f)
    # 内腔：深色的轮辋内筒 + 底（看进去是暗的，显出深度）
    bmi = lib.bm_of(M_in); xi = xo - dish - .06
    A = [bmi.verts.new((S * (xo - .002), math.cos(TAU * k / seg) * (rr - .019), math.sin(TAU * k / seg) * (rr - .019))) for k in range(seg)]
    B = [bmi.verts.new((S * xi, math.cos(TAU * k / seg) * (rr - .03), math.sin(TAU * k / seg) * (rr - .03))) for k in range(seg)]
    _bridge(bmi, A, B)                                                                                  # 轮辋内筒（不封口，辐条看得见）
    try: bmi.faces.new(B)                                                                               # 筒底：深色，显出深度
    except ValueError: pass
    if M_cal is not None:   # 卡钳（轮子转它不转更好，但节点只有一个，玩具风就跟着转）
        lib.box(S * (xi + .03), 0, rr * .55, .04, .12, .1, M_cal)
    # 辐条：从轮心（往里凹 dish）到轮辋唇内侧，截面是梯形，外表面朝外
    bm = lib.bm_of(M_rim); hub_r = R * .14; x_hub = xo - dish; x_rim = xo - .004
    def spoke(a, w0, w1, th):
        ca, sa = math.cos(a), math.sin(a); ta = Vector((0, -sa, ca))      # 圆周切向
        rad = lambda r, x: Vector((S * x, ca * r, sa * r))
        p0, p1 = rad(hub_r, x_hub), rad(rr - .016, x_rim)
        dn = Vector((-S * th, 0, 0))
        q = [p0 - ta * w0, p0 + ta * w0, p1 + ta * w1, p1 - ta * w1]
        top = [bm.verts.new(v) for v in q]; bot = [bm.verts.new(v + dn) for v in q]
        fs = [top, bot[::-1], (top[0], bot[0], bot[1], top[1])[::-1], (top[1], bot[1], bot[2], top[2])[::-1], (top[2], bot[2], bot[3], top[3])[::-1], (top[3], bot[3], bot[0], top[0])[::-1]]
        for f in fs:
            try: bm.faces.new(f if S > 0 else f[::-1])
            except ValueError: pass
    if style == 'spoke':          # 出租车 / 轿车：十辐，辐条中等宽
        for k in range(spokes): spoke(TAU * k / spokes, R * .05, R * .035, .022)
    elif style == 'multi':        # 跑车：细多辐（成对）
        for k in range(spokes):
            a = TAU * k / spokes
            for d in (-.12, .12): spoke(a + d, R * .024, R * .017, .02)
    elif style == 'y':            # SUV：粗 Y 辐
        for k in range(spokes):
            a = TAU * k / spokes; spoke(a, R * .06, R * .03, .026)
            for d in (-.22, .22): spoke(a + d, R * .02, R * .028, .02)
    elif style == 'steel':        # 小车 / 货车：钢圈 + 圆孔（用短粗辐条做出孔间的筋）
        lib.cyl(min(S * (x_hub - .01), S * (x_rim - .02)), 0, 0, rr - .015, abs(x_rim - x_hub) - .01, M_rim, seg, axis='X')
        for k in range(spokes): spoke(TAU * k / spokes, R * .07, R * .07, .02)
    # 轮心盖 + 螺母
    lib.cyl((x_hub - .03) if S > 0 else -(x_hub + .005), 0, 0, hub_r, .035, M_rim, 12, axis='X')
    for k in range(5):
        a = TAU * k / 5; lib.cyl((x_hub - .002) if S > 0 else -(x_hub + .01), math.cos(a) * hub_r * .6, math.sin(a) * hub_r * .6, .011, .012, M_in, 6, axis='X')


def superellipsoid(c, r, e=.5, m=None, seg=16, ring=10, cut=None):
    """圆角盒（超椭球）：e 越小越方（.3~.6 像压成圆角的盒子）；cut=('y', 值, 保留哪边 +1/-1) 切掉一半"""
    bm = lib.bm_of(m)
    def f(w, ex): return math.copysign(abs(w) ** ex, w)
    rows = []
    for i in range(ring + 1):
        v = -math.pi / 2 + math.pi * i / ring; row = []
        for j in range(seg):
            u = TAU * j / seg
            x = f(math.cos(v), e) * f(math.cos(u), e); y = f(math.cos(v), e) * f(math.sin(u), e); z = f(math.sin(v), e)
            row.append(Vector((c[0] + r[0] * x, c[1] + r[1] * y, c[2] + r[2] * z)))
        rows.append(row)
    V = [[bm.verts.new(p) for p in row] for row in rows]
    for i in range(ring):
        for j in range(seg):
            j2 = (j + 1) % seg
            q = [V[i][j], V[i][j2], V[i + 1][j2], V[i + 1][j]]
            uq = []
            for v in q:
                if all((v.co - w.co).length > 1e-6 for w in uq): uq.append(v)
            if len(uq) >= 3:
                try: bm.faces.new(uq)
                except ValueError: pass


def mirror(p, sd, M_shell, M_base, M_glass, size=(.2, .11, .12)):
    """外后视镜：车门上一块黑色三角底座 → 斜伸出去的臂 → 圆角镜壳（前圆后平），后面一块深色镜面。p = 车门上的安装点"""
    sx, sy, sz = size
    lib.box(p.x - sd * .01, p.y, p.z - .03, .03, .14, .07, M_base)                                     # 底座贴门
    c = p + Vector((sd * (.04 + sx / 2), .02, .08))
    lib.bar(p + Vector((sd * .01, 0, .02)), c + Vector((-sd * sx * .3, 0, -.02)), .05, .025, M_base)      # 臂
    superellipsoid((c.x, c.y - sy * .1, c.z), (sx / 2, sy / 2, sz / 2), .7, M_shell, 14, 8)               # 镜壳（圆润）
    lib.box(c.x, c.y + sy * .32, c.z - sz * .4, sx * .86, .006, sz * .8, M_glass)                          # 镜面（朝车尾）


def door_handle(p, n, sd, M_handle, M_pocket, L=.15):
    """嵌入式门把手：车身上一块深色凹槽 + 一根车身色 / 银色把手条"""
    superellipsoid((p.x - sd * .004, p.y, p.z), (.008, L * .6, .022), .35, M_pocket, 10, 6)
    superellipsoid((p.x + sd * .006, p.y, p.z), (.012, L / 2, .014), .4, M_handle, 10, 6)


def bars_on_front(q, lats, zs, w, M, front=True, out=.022, step=.06):
    """格栅横条：在车头（或车尾）表面沿 z 一条条横过去（打射线找表面，往外偏 out）"""
    for z in zs:
        P, N = [], []
        lat = lats[0]
        while lat <= lats[1] + 1e-6:
            y = q.end_y(z, front, lat); P.append(Vector((lat, y + (out if not front else -out) * 0 , z))); N.append(Vector((0, -1 if front else 1, 0)))
            lat += step
        if len(P) > 1:
            import cage as K
            K.ribbon(P, N, w, M, out=out)


def hex_grille(q, lat0, lat1, z0, z1, cell, M, front=True, out=.012, w=.008):
    """蜂窝网：一格格六边形的边做成细条，贴在格栅凹槽里（射线找表面）"""
    import cage as K
    dx = cell * 1.5; dz = cell * math.sqrt(3)
    col = 0; x = lat0
    while x <= lat1:
        zoff = (dz / 2) if col % 2 else 0; z = z0 + zoff
        while z <= z1:
            pts = []
            for k in range(7):
                a = TAU * k / 6; lx, lz = x + math.cos(a) * cell, z + math.sin(a) * cell
                lx = min(max(lx, lat0), lat1); lz = min(max(lz, z0), z1)
                y = q.end_y(lz, front, lx); pts.append(Vector((lx, y, lz)))
            K.ribbon(pts, [Vector((0, -1 if front else 1, 0))] * 7, w, M, out=out)
            z += dz
        x += dx; col += 1


def splitter(q, lat, z, depth, M, th=.025):
    """前唇：沿车头下沿伸出来的一块黑板（俯视顺着保险杠的弧）"""
    bm = lib.bm_of(M); n = 14; prev = None
    for k in range(n + 1):
        l = -lat + 2 * lat * k / n; y = q.end_y(z + .03, True, l)
        a = [bm.verts.new((l, y + .05, z)), bm.verts.new((l, y - depth, z)), bm.verts.new((l, y - depth, z + th)), bm.verts.new((l, y + .05, z + th))]
        if prev:
            for i in range(4):
                try: bm.faces.new((prev[i], prev[(i + 1) % 4], a[(i + 1) % 4], a[i]))
                except ValueError: pass
        prev = a

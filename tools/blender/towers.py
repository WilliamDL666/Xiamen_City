"""厦门双子塔（世茂海峡大厦）——Blender 脚本，照用户实景图包里 03_厦门双子塔 的三张照片建（第二版）。

照片里看到的特征：
  - 两栋玻璃塔，平面是两头略尖的椭圆，越往上越圆润收拢成子弹头，顶端尖
  - 立面正中一道竖缝从底一直通到塔尖；底部还有一道弧线从侧边扫上来，在三分之二高处并进竖缝
  - 西北 A 塔 300 米，东南 B 塔 261 米（OSM）
  - 西塔外侧是帆形裙楼：一级一级的细台阶，台阶轮廓是一条下凹的弧线（贴塔那端最高，往外越来越低），
    最外端顶上有一个圆盘形的构筑物；平面本身也是一段弧
  - 底下一圈浅色的商业裙房
用法：blender -b --factory-startup -P tools/blender/towers.py -- assets/towers
输出 towers.glb，网格：
  tower_e / tower_w / sail  幕墙玻璃（UV 按米：u 沿周长 / 3 米，v 沿高度 / 3.3 米，一格一层）
  fins                      竖缝和弧线的金属肋（夜里发光的轮廓线）
  podium                    裙房（UV 同上，游戏里贴浅色石材 + 玻璃带）
  drum                      帆楼顶上的圆盘
坐标：原点在两塔中点地面，X 沿两塔连线（东为 +X），导出后 Y 朝上。
"""
import bpy, bmesh, math, os, sys

argv = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
OUT = os.path.abspath(argv[0] if argv else 'assets/towers')
os.makedirs(OUT, exist_ok=True)
FLOOR, BAY = 3.3, 3.0
SAIL_N, SAIL_STEP = 88, 1.45


def lens(theta, a, b):
    """两头略尖的椭圆：x 方向两端收尖（立面竖缝就在尖角上）。"""
    c, s = math.cos(theta), math.sin(theta)
    return a * c, b * s * (1 - .26 * c * c)


def prof(h, H):
    """塔身收分系数：45% 高度以下是直的，往上越收越快，到顶收成一个尖。"""
    h0 = H * .45
    t = max(0, (h - h0) / (H - h0))
    return max((1 - t ** 2.2) ** .7, .03)


# 塔尖朝西南偏西（游戏里塔的局部角度）：白城、万石山、日光岩三个方向的照片里，塔顶都是一侧笔直、另一侧往里弯，
# 尖在靠鼓浪屿那一侧——塔身是朝着这个点收的，不是往中心收成对称的子弹头
TIP_TH = math.radians(248)


def ring_pt(cx, a, b, theta, f):
    """收分以后塔面上的点：整圈朝塔尖那一点缩放 f 倍。"""
    tx, ty = lens(TIP_TH, a, b)
    x, y = lens(theta, a, b)
    return cx + tx + (x - tx) * f, ty + (y - ty) * f


def mesh_from(bm, name, smooth=True):
    bm.normal_update()
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    for p in me.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    return ob


def tower(name, cx, H, a, b, seg=96):
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    hs = [k * FLOOR for k in range(int(H / FLOOR) + 1)]
    hs.append(H)
    # 顶上几层再加密，让子弹头圆滑
    hs = sorted(set([round(h, 3) for h in hs] + [round(H * (.9 + .1 * q / 12), 3) for q in range(13)]))
    rings = []
    for h in hs:
        f = prof(h, H)
        rings.append([bm.verts.new((*ring_pt(cx, a, b, 2 * math.pi * j / seg, f), h)) for j in range(seg)])
    apex = bm.verts.new((*ring_pt(cx, a, b, TIP_TH, 0), H + 2.0))
    for k in range(len(hs) - 1):
        r0, r1 = rings[k], rings[k + 1]
        p0, p1 = [0.0], [0.0]
        for j in range(seg):
            p0.append(p0[-1] + (r0[(j + 1) % seg].co - r0[j].co).length)
            p1.append(p1[-1] + (r1[(j + 1) % seg].co - r1[j].co).length)
        for j in range(seg):
            j2 = (j + 1) % seg
            f = bm.faces.new([r0[j], r0[j2], r1[j2], r1[j]])
            for l, (u, v) in zip(f.loops, ((p0[j], hs[k]), (p0[j + 1], hs[k]), (p1[j + 1], hs[k + 1]), (p1[j], hs[k + 1]))):
                l[uvl].uv = (u / BAY, v / FLOOR)
    for j in range(seg):
        f = bm.faces.new([rings[-1][j], rings[-1][(j + 1) % seg], apex])
        for l in f.loops:
            l[uvl].uv = (j / seg * 4, H / FLOOR)
    return mesh_from(bm, name)


def surf(cx, H, a, b, theta, h, out=0.0):
    """塔面上某一点（角度 theta、高度 h），沿径向外推 out 米；同时返回外法线（水平近似）。"""
    f = prof(min(h, H), H)
    x, y = ring_pt(0, a, b, theta, f)
    x0, y0 = lens(theta, a, b)
    L = math.hypot(x0, y0) or 1
    nx, ny = x0 / L, y0 / L
    return (cx + x + nx * out, y + ny * out, h), (nx, ny)


def fin_strip(bm, pts, depth=.9, width=.45):
    """沿一串塔面点做一条凸出的金属肋（一个窄长的 U 形截面：两侧面 + 外面）。"""
    rows = []
    for (p, n) in pts:
        tx, ty = -n[1], n[0]
        rows.append([bm.verts.new((p[0] + tx * width - n[0] * .2, p[1] + ty * width - n[1] * .2, p[2])),
                     bm.verts.new((p[0] + tx * width + n[0] * depth, p[1] + ty * width + n[1] * depth, p[2])),
                     bm.verts.new((p[0] - tx * width + n[0] * depth, p[1] - ty * width + n[1] * depth, p[2])),
                     bm.verts.new((p[0] - tx * width - n[0] * .2, p[1] - ty * width - n[1] * .2, p[2]))])
    for k in range(len(rows) - 1):
        a, b = rows[k], rows[k + 1]
        for i in range(3):
            try:
                bm.faces.new([a[i], a[i + 1], b[i + 1], b[i]])
            except ValueError:
                pass


def fins(towers):
    bm = bmesh.new()
    for (cx, H, a, b) in towers:
        n = 140
        for th in (math.pi / 2, math.pi * 1.5):                                   # 正中竖缝：底到塔尖
            fin_strip(bm, [surf(cx, H, a, b, th, H * k / n) for k in range(n + 1)] + [((cx + ring_pt(0, a, b, TIP_TH, 0)[0], ring_pt(0, a, b, TIP_TH, 0)[1], H + 2.0), (math.cos(th), math.sin(th)))], depth=1.6, width=1.1)
        for side in (1,):                                      # 弧线：从侧面底部扫上来，三分之二高处并进竖缝
            for th0 in (math.pi / 2, math.pi * 1.5):
                pts = []
                for k in range(61):
                    t = k / 60
                    h = H * .66 * t
                    th = th0 + side * (math.pi * .5) * (1 - t) ** 1.6
                    pts.append(surf(cx, H, a, b, th, h))
                fin_strip(bm, pts, depth=1.1, width=.75)
        # 塔顶：尖顶外面几圈细环（照片里塔尖是镂空的钢架）
        for q in range(5):
            h = H * (.93 + .012 * q)
            ring = [surf(cx, H, a, b, 2 * math.pi * j / 48, h, .3) for j in range(49)]
            vs = [bm.verts.new(p) for p, _ in ring[:-1]]
            vs2 = [bm.verts.new((p[0], p[1], p[2] + .5)) for p, _ in ring[:-1]]
            for j in range(48):
                bm.faces.new([vs[j], vs[(j + 1) % 48], vs2[(j + 1) % 48], vs2[j]])
    return mesh_from(bm, 'fins', smooth=False)


def obox(bm, uvl, cx, cy, ang, L, D, z0, z1):
    """转了角的盒子（帆楼的一级台阶）：长 L（沿 ang 方向）、深 D、z0~z1；UV 按米。"""
    ux, uy = math.cos(ang), math.sin(ang)
    vx, vy = -uy, ux
    P = []
    for (s, t) in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
        P.append((cx + ux * L / 2 * s + vx * D / 2 * t, cy + uy * L / 2 * s + vy * D / 2 * t))
    lo = [bm.verts.new((x, y, z0)) for x, y in P]
    hi = [bm.verts.new((x, y, z1)) for x, y in P]
    for i in range(4):
        i2 = (i + 1) % 4
        f = bm.faces.new([lo[i], lo[i2], hi[i2], hi[i]])
        Lr = math.dist(P[i], P[i2])
        for l, (u, v) in zip(f.loops, ((0, z0), (Lr, z0), (Lr, z1), (0, z1))):
            l[uvl].uv = (u / BAY, v / FLOOR)
    f = bm.faces.new(hi)
    for l in f.loops:
        l[uvl].uv = (.02, .02)


def sail():
    """帆形裙楼：88 级细台阶（一层一级，照片里台阶很密）。平面沿一段弧往西北伸，高度沿下凹曲线从 168 米降到 52 米，最外端一刀切下。"""
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    N, step = SAIL_N, SAIL_STEP
    for k in range(N):
        t = (k + .5) / N
        x = -66 - (k + .5) * step
        y = -4 + 18 * t ** 2
        dy = 36 * t / N / step                                   # 弧的切线
        ang = math.atan(dy)
        h = 52 + 116 * (1 - t) ** 1.55
        D = 24 - 4 * t
        obox(bm, uvl, x, y, ang, step + .04, D, 0, h)
        obox(bm, uvl, x, y, ang, step * .55, D + 1.2, h - .55, h - .15)          # 每级台阶边上一道挑出的白色檐线（夜里也是亮线）
    return mesh_from(bm, 'sail', smooth=False)


def drum():
    """帆楼外端顶上的圆盘（照片左边那个扁圆柱）。"""
    bm = bmesh.new()
    k = SAIL_N - 7
    t = (k + .5) / SAIL_N
    x, y = -66 - (k + .5) * SAIL_STEP, -4 + 18 * t ** 2
    h = 52 + 116 * (1 - t) ** 1.55
    bmesh.ops.create_cone(bm, cap_ends=True, segments=40, radius1=10, radius2=10.6, depth=4.5,
                          matrix=__import__('mathutils').Matrix.Translation((x, y, h + 3.2)))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=24, radius1=1.6, radius2=1.6, depth=3,
                          matrix=__import__('mathutils').Matrix.Translation((x, y, h + 1)))
    return mesh_from(bm, 'drum', smooth=True)


def podium():
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new('UVMap')
    for (x0, x1, y0, y1, z0, z1) in [(-92, 92, -46, 40, 0, 13.2), (-62, 70, -32, 30, 13.2, 23.1), (-200, -60, -10, 36, 0, 9.9)]:
        obox(bm, uvl, (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, y1 - y0, z0, z1)
    return mesh_from(bm, 'podium', smooth=False)


for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob)
# 按 OSM：西北的 A 塔 300 米、东南的 B 塔 261 米（之前高矮反了）
TE, TW = (45, 261, 26, 18.5), (-45, 300, 27, 19)
tower('tower_e', *TE)
tower('tower_w', *TW)
fins([TE, TW])
sail()
drum()
podium()
bpy.ops.object.select_all(action='SELECT')
path = os.path.join(OUT, 'towers.glb')
bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_yup=True, export_materials='NONE')
print('导出', path, round(os.path.getsize(path) / 1e6, 2), 'MB')

# 运动道具（生图建模 2026-12-04，总策划《体育运动设计》：生图建模做「地编不方便做的小件」）
# blender -b -P tools/v2/bld/b_sports.py [-- 名字 ...] [norender]
# 每件导出 assets/bld/sport_<名字>.glb；最后摆一排渲染全家福 docs/img/运动道具/全家福.png
# 尺寸照比赛标准：足球 22 厘米（5 号）、篮球 24 厘米（7 号）、网球 6.7 厘米、网球拍长 68.5 厘米；
#   足球门 7.32 × 2.44 米、底部纵深 2 米（网往后斜）；篮球架：篮筐离地 3.05 米、篮板 1.8 × 1.05 米、板底离地 2.9 米、篮筐伸出篮板 0.15 米、直径 0.45 米；
#   泳池分道线 25 米一段（两头各 5 米红色，中间蓝白相间，每 0.5 米一节）；出发台：台面离水面 0.75 米、0.5 × 0.5 米、往前倾 10°
# 坐标：Blender 里正面朝 −Y（导出 glTF 后朝 +Z），Z 朝上，原点在地面
#   球：原点在球心；球门：原点在球门线中点（地面），门口朝 −Y、网往 +Y；篮球架：原点在篮板正下方的地面，篮板朝 −Y，篮筐中心在 (0, −0.375, 3.05)
#   分道线：沿 +X 从 0 到 25 米，原点在一头、绳子中心高 0（贴水面）；出发台：原点在台底前沿中点（池边），台面朝 −Y（朝泳池）
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib, bmesh
from mathutils import Vector, Matrix
V = Vector


def ball_soccer(ox=0, oz=.11):
    """足球：二十面体细分的球，十二个顶点方向的五边形块涂黑（经典黑白足球）"""
    W, K = mat('sp_ball_w', '#f6f5f1', .45), mat('sp_ball_k', '#1f2124', .45)
    tmp = bmesh.new(); bmesh.ops.create_icosphere(tmp, subdivisions=3, radius=.11)
    phi = (1 + 5 ** .5) / 2; D = [V(p).normalized() for p in [(-1, phi, 0), (1, phi, 0), (-1, -phi, 0), (1, -phi, 0), (0, -1, phi), (0, 1, phi), (0, -1, -phi), (0, 1, -phi), (phi, 0, -1), (phi, 0, 1), (-phi, 0, -1), (-phi, 0, 1)]]
    for f in tmp.faces:
        c = f.calc_center_median().normalized(); blk = max(c.dot(d) for d in D) > .935
        bm = bm_of(K if blk else W); vs = [bm.verts.new(v.co + V((ox, 0, oz))) for v in f.verts]; bm.faces.new(vs)
    tmp.free()


def seams(pts, r, m, w=.005, ox=0, oz=0):
    for a, b in zip(pts, pts[1:] + pts[:1]):
        bar(V(a) * r + V((ox, 0, oz)), V(b) * r + V((ox, 0, oz)), w, w * .6, m)


def ball_basket(ox=0, oz=.12):
    """篮球：橙色球 + 黑色缝线（两个大圆 + 两条侧边的弧线）"""
    R = .12; O, K = mat('sp_bb_o', '#d9692a', .7), mat('sp_bb_k', '#1f1b18', .6)
    sph(ox, 0, oz, R, O, 28)
    n = 48
    seams([(math.cos(t), 0, math.sin(t)) for t in [k / n * math.tau for k in range(n)]], R * 1.005, K, ox=ox, oz=oz)          # 竖大圆
    seams([(math.cos(t), math.sin(t), 0) for t in [k / n * math.tau for k in range(n)]], R * 1.005, K, ox=ox, oz=oz)          # 横大圆
    for s in (-1, 1):                                                                                                       # 两条侧弧（平行于竖大圆、偏到两边）
        seams([V((s * .62, math.cos(t) * .785, math.sin(t) * .785)).normalized() for t in [k / n * math.tau for k in range(n)]], R * 1.005, K, ox=ox, oz=oz)


def ball_tennis(ox=0, oz=.0335):
    R = .0335; Y, Wh = mat('sp_tb_y', '#cfe03c', .9), mat('sp_tb_w', '#f2f2ee', .6)
    sph(ox, 0, oz, R, Y, 20)
    a, b = 1.0, .32; n = 60; P = []
    for k in range(n):
        t = k / n * math.tau; P.append(V((a * math.cos(t) + b * math.cos(3 * t), a * math.sin(t) - b * math.sin(3 * t), 2 * math.sqrt(a * b) * math.sin(2 * t))).normalized())
    seams(P, R * 1.01, Wh, w=.003, ox=ox, oz=oz)


def racket(ox=0, oz=.0):
    """网球拍：椭圆拍框（黑 + 红）、V 形拍喉、黑色握把、白色拍线；平放时拍面朝上（Z），长 0.685 米沿 Y，拍头在 −Y"""
    F, A, G, S = mat('sp_rk_f', '#24262a', .4), mat('sp_rk_a', '#c0392f', .4), mat('sp_rk_g', '#2b2d31', .85), mat('sp_rk_s', '#ecebe6', .5)
    hy = -.52 + .17; ax, ay = .135, .17; n = 40; z = oz + .012
    E = [V((ox + ax * math.cos(t), hy + ay * math.sin(t), z)) for t in [k / n * math.tau for k in range(n)]]
    for k, (p, q) in enumerate(zip(E, E[1:] + E[:1])): bar(p, q, .022, .02, A if 8 < k < 13 or 27 < k < 32 else F)
    for xx in [-.1 + i * .025 for i in range(9)]:                                                                                # 竖拍线
        h = ay * math.sqrt(max(0, 1 - (xx / ax) ** 2)) * .97; bar(V((ox + xx, hy - h, z)), V((ox + xx, hy + h, z)), .003, .003, S)
    for yy in [-.14 + i * .028 for i in range(11)]:                                                                              # 横拍线
        w = ax * math.sqrt(max(0, 1 - (yy / ay) ** 2)) * .97; bar(V((ox - w, hy + yy, z)), V((ox + w, hy + yy, z)), .003, .003, S)
    for s in (-1, 1): bar(V((ox + s * .06, hy + ay * .95, z)), V((ox, hy + ay + .12, z)), .02, .018, F)                          # 拍喉
    cyl(ox, hy + ay + .1, z, .016, .22, G, 10, axis='Y'); cyl(ox, hy + ay + .32, z, .019, .012, F, 10, axis='Y')                # 握把 + 尾盖


def goal(ox=0):
    """足球门：白色门柱横梁（直径 12 厘米）+ 后面的支架 + 白网（网眼 0.3 米），门口朝 −Y"""
    Wp, N = mat('sp_goal_post', '#f6f5f1', .4), mat('sp_goal_net', '#eeeeea', .8)
    w, h, d = 7.32, 2.44, 2.0; r = .06
    for s in (-1, 1): cyl(ox + s * (w / 2 + r), 0, 0, r, h + r, Wp, 14)
    cyl(ox - w / 2 - r * 2, 0, h + r, r, w + r * 4, Wp, 14, axis='X')
    # 网的骨架：上面往后伸 1 米、斜下到底部纵深 2 米；地上一圈
    top_d, sk = 1.0, .035
    for s in (-1, 1):
        bar(V((ox + s * w / 2, 0, h)), V((ox + s * w / 2, top_d, h)), sk, sk, Wp); bar(V((ox + s * w / 2, top_d, h)), V((ox + s * w / 2, d, 0)), sk, sk, Wp)
        bar(V((ox + s * w / 2, 0, .02)), V((ox + s * w / 2, d, .02)), sk, sk, Wp)
    bar(V((ox - w / 2, top_d, h)), V((ox + w / 2, top_d, h)), sk, sk, Wp); bar(V((ox - w / 2, d, .02)), V((ox + w / 2, d, .02)), sk, sk, Wp)
    nw = .008; step = .3
    nx = int(w / step)
    for i in range(nx + 1):                                                                                                     # 网：竖线（顶面 → 斜后面）、横线
        x = ox - w / 2 + i * w / nx
        bar(V((x, 0, h)), V((x, top_d, h)), nw, nw, N); bar(V((x, top_d, h)), V((x, d, 0)), nw, nw, N)
    L = math.hypot(d - top_d, h); nb = int(L / step)
    for j in range(1, nb): t = j / nb; bar(V((ox - w / 2, top_d + (d - top_d) * t, h * (1 - t))), V((ox + w / 2, top_d + (d - top_d) * t, h * (1 - t))), nw, nw, N)
    for j in range(1, int(top_d / step) + 1): y = j * step; bar(V((ox - w / 2, y, h)), V((ox + w / 2, y, h)), nw, nw, N)
    for s in (-1, 1):                                                                                                           # 两侧网
        for i in range(1, int(d / step)):
            y = i * step; zt = h if y <= top_d else h * (1 - (y - top_d) / (d - top_d)); bar(V((ox + s * w / 2, y, 0)), V((ox + s * w / 2, y, zt)), nw, nw, N)
        for j in range(1, int(h / step)):
            z = j * step; ye = top_d + (d - top_d) * (1 - z / h); bar(V((ox + s * w / 2, 0, z)), V((ox + s * w / 2, ye, z)), nw, nw, N)


def hoop(ox=0):
    """篮球架（室外单臂）：深灰立柱 + 斜伸的臂 + 玻璃篮板（白边、白框小方块）+ 橙色篮筐 + 白网"""
    P, Gl, Wh, O, N = mat('sp_hoop_pole', '#3a3f47', .5, .4), mat('sp_hoop_glass', '#cfe3ea', .05, .1, alpha=.35, glass=True), mat('sp_hoop_w', '#f6f5f1', .5), mat('sp_hoop_rim', '#e0622a', .4, .3), mat('sp_hoop_net', '#f2f2ee', .8)
    bw, bh, bz = 1.8, 1.05, 2.9; py = 1.25
    cyl(ox, py, 0, .09, 3.6, P, 16); box(ox, py, 0, .5, .5, .06, P)                                                             # 立柱 + 底座
    bar(V((ox, py, 3.45)), V((ox, .12, 3.3)), .1, .12, P); bar(V((ox, py, 2.8)), V((ox, .12, 3.1)), .08, .08, P)              # 两根臂
    box(ox, 0, bz, bw, .03, bh, Gl)                                                                                             # 玻璃篮板
    for (x0, z0, x1, z1) in [(-bw / 2, bz, bw / 2, bz), (-bw / 2, bz + bh, bw / 2, bz + bh), (-bw / 2, bz, -bw / 2, bz + bh), (bw / 2, bz, bw / 2, bz + bh)]:
        bar(V((ox + x0, -.02, z0)), V((ox + x1, -.02, z1)), .05, .02, Wh)                                                      # 白边
    for (x0, z0, x1, z1) in [(-.295, 3.05, .295, 3.05), (-.295, 3.5, .295, 3.5), (-.295, 3.05, -.295, 3.5), (.295, 3.05, .295, 3.5)]:
        bar(V((ox + x0, -.022, z0)), V((ox + x1, -.022, z1)), .05, .02, Wh)                                                    # 小方框（59 × 45 厘米）
    rc = V((ox, -.375, 3.05)); n = 32; R = .225
    ring_pts = [rc + V((math.cos(t) * R, math.sin(t) * R, 0)) for t in [k / n * math.tau for k in range(n)]]
    for p, q in zip(ring_pts, ring_pts[1:] + ring_pts[:1]): bar(p, q, .02, .02, O)                                             # 篮筐
    box(ox, -.1, 3.0, .2, .2, .06, O)                                                                                           # 篮筐底座
    lo = [rc + V((math.cos(t) * R * .6, math.sin(t) * R * .6, -.42)) for t in [k / 12 * math.tau for k in range(12)]]          # 网：12 根斜绳交叉 + 两圈
    top = [rc + V((math.cos(t) * R, math.sin(t) * R, -.01)) for t in [k / 12 * math.tau for k in range(12)]]
    for k in range(12): bar(top[k], lo[(k + 1) % 12], .008, .008, N); bar(top[k], lo[(k - 1) % 12], .008, .008, N)
    mid = [rc + V((math.cos(t) * R * .8, math.sin(t) * R * .8, -.2)) for t in [k / 12 * math.tau for k in range(12)]]
    for ringp in (mid, lo):
        for p, q in zip(ringp, ringp[1:] + ringp[:1]): bar(p, q, .008, .008, N)


def lane_rope(ox=0, oy=0):
    """泳池分道线 25 米：每 0.5 米一节浮标（两头各 5 米红色，中间蓝白相间），中间一根钢缆"""
    R, B, Wh, C = mat('sp_lane_r', '#d23a2e', .45), mat('sp_lane_b', '#2b5fb5', .45), mat('sp_lane_w', '#f2f2ee', .45), mat('sp_lane_c', '#6e747a', .4, .6)
    for k in range(50):
        x = k * .5; m = R if (x < 5 or x >= 20) else (B if k % 2 else Wh)
        cyl(ox + x + .02, oy, 0, .06, .46, m, 8, axis='X')                                                                      # 一节浮标（中心在水面高度；50 米池 9 根 × 2 段，八棱省面）
    cyl(ox, oy, 0, .006, 25, C, 6, axis='X')


def start_block(ox=0):
    """出发台：白色台身 + 往前倾的蓝色防滑台面 + 后脚蹬板 + 两侧仰泳把手 + 正面编号牌（原点在台底前沿中点）"""
    Wb, Tb, Gr, K = mat('sp_blk_w', '#f2f2ee', .5), mat('sp_blk_t', '#2b5fb5', .8), mat('sp_blk_g', '#c9ced2', .3, .7), mat('sp_blk_k', '#2b2d31', .5)
    box(ox, .3, 0, .5, .45, .62, Wb)                                                                                            # 台身
    tilt = math.radians(10); top = .75
    bm = bm_of(Tb); P = [(-.25, 0), (.25, 0), (.25, .55), (-.25, .55)]
    vs = [bm.verts.new(V((ox + x, .02 + y * math.cos(tilt), top - (.55 - y) * math.sin(tilt) + .03))) for x, y in P]           # 台面：前低后高 10°
    vs2 = [bm.verts.new(v.co - V((0, 0, .06))) for v in vs]
    bm.faces.new(vs); bm.faces.new(vs2[::-1])
    for i in range(4): bm.faces.new((vs[i], vs2[i], vs2[(i + 1) % 4], vs[(i + 1) % 4]))
    box(ox, .48, top - .02, .44, .06, .14, Tb, rz=0)                                                                           # 后脚蹬板
    for s in (-1, 1): bar(V((ox + s * .2, .05, .62)), V((ox + s * .2, -.08, .62)), .03, .03, Gr); bar(V((ox + s * .2, -.08, .62)), V((ox + s * .2, -.08, .4)), .03, .03, Gr)   # 仰泳把手
    box(ox, .07, .25, .3, .01, .22, K)                                                                                          # 编号牌（黑底，游戏里贴号码）


PROPS = {'soccer_ball': ball_soccer, 'basketball': ball_basket, 'tennis_ball': ball_tennis, 'tennis_racket': racket,
         'soccer_goal': goal, 'basket_hoop': hoop, 'lane_rope_25m': lane_rope, 'start_block': start_block}

if __name__ == '__main__':
    keys = [a for a in ARGS if a in PROPS] or ([] if 'lineup' in ARGS else list(PROPS))
    for k in keys:
        reset(); PROPS[k](); n = finish('sport_' + k, bevel=0.0, render_views=False); print('PROP', k, n, flush=True)
    if 'norender' not in ARGS:   # 全家福：小件放前排（放大看不清，另摆近景）
        reset()
        goal(ox=-6); hoop(ox=3.5); start_block(ox=6.5); lane_rope(ox=-9, oy=-3.2)
        for i, f in enumerate((ball_soccer, ball_basket, ball_tennis)): f(ox=-1.2 + i * .45)
        racket(ox=.6)
        build(0.0)
        sc = bpy.context.scene
        try: sc.render.engine = 'BLENDER_EEVEE'
        except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
        sc.render.resolution_x, sc.render.resolution_y = 1400, 800
        w = bpy.data.worlds.new('w'); sc.world = w
        try: w.use_nodes = True
        except Exception: pass
        bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (.8, .86, .9, 1); bg.inputs[1].default_value = 1.0
        sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.2; so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(50), 0, math.radians(30)); sc.collection.objects.link(so)
        me = bpy.data.meshes.new('g'); bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30); bm.to_mesh(me); bm.free()
        g = bpy.data.objects.new('g', me); sc.collection.objects.link(g); g.data.materials.append(mat('gnd', '#7fb36a', .9))
        cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
        out = os.path.join(ROOT, 'docs', 'img', '运动道具'); os.makedirs(out, exist_ok=True)
        for nm, loc, tgt, lens in (('全家福', (1, -14, 5), (0, 0, 1.2), 32), ('小件近景', (-.3, -1.6, .55), (-.3, 0, .05), 40)):
            cam.location = loc; cam.rotation_euler = (V(tgt) - V(loc)).to_track_quat('-Z', 'Y').to_euler(); cd.lens = lens
            sc.render.filepath = os.path.join(out, nm + '.png'); bpy.ops.render.render(write_still=True); print('RENDERED', sc.render.filepath, flush=True)

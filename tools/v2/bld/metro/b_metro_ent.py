# 厦门地铁 1 号线地面出入口（生图建模 2026-11-30）——照 Wikimedia Commons 实拍：
#   镇海路站 2 号口（Exit_2_of_Zhenhai_Road_Station.jpg）、文灶站 4 号口（Exit_4_of_Wenzao_Station_(Xiamen_Metro).jpg）、莲坂站 2 号口（Exit_2_of_Lianban_Station,_Xiamen_Metro.jpg），
#   另参考江头站 1 号口（立柱圆灯箱）、体育中心站 3 号口（高立柱 M 灯箱）
# 1 号线出入口的样子很统一：
#   · 橙红色大雨棚，比门口往前伸出 2~3 米；底面是红色横向格栅，嵌长条灯；窄口的雨棚前沿有两道细金线
#   · 雨棚下面深灰金属门框，门头一条深灰灯箱（线路色块、M 标、站名中英文、「N 入口 Entrance」）——字在游戏里画（metro_ent.js 图集）
#   · 两侧玻璃墙，深灰竖框；口外花岗岩铺地、盲道；角上立柱圆灯箱
# 闽南筑韵（和 metro_deco.js 站内主题衔接）：门柱、立柱、花池的底座是「出砖入石」——红砖里嵌白花岗石块
# 尺寸跟地编 metro.js：楼梯宽 4.4 米，玻璃侧墙在 ±2.35、从门口往里 8 米（挡人范围在 metro.js 里，不动）
# 出口 assets/bld/metro_ent.glb，节点：ent_S / ent_M / ent_L（窄 / 标准 / 宽口）+ 各自的 _far（远处简版）+ stair_det（楼梯防滑条、灯带，23 个口共用）
# 局部坐标（游戏）：X 横向、Y 向上、Z 往楼梯里（门口在 z = 0，地面 y = 0）。Blender：X = X，Y = −Z，Z = Y
import bpy, bmesh, math, os, sys
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
import lib
from lib import mat, box, cyl, sph, bar

def G(x, y, z): return (x, -z, y)
def B(m, x0, x1, y0, y1, z0, z1):
    box((x0 + x1) / 2, -(z0 + z1) / 2, min(y0, y1), abs(x1 - x0), abs(z1 - z0), abs(y1 - y0), m)
def CYZ(m, x, y, z, r, th, seg=20):   # 轴沿游戏 Z 的圆柱（圆灯箱）
    cyl(x, -z, y, r, th, m, seg, axis='Y')

lib.reset()
C = dict(red='#e2482c', red2='#b83822', char='#3a3e44', granite='#bdb9b0', brick='#b5462f', stone='#e6e0d4', gold='#d9b24a', steel='#c9cdd1',
         tactile='#e8c234', soil='#5a4632', leaf='#4f9a4a', white='#f2f2ee', back='#2c3035')
M = {k: mat('e_' + k, v, .55) for k, v in C.items()}
M['steel'] = mat('e_steel', C['steel'], .25, .6); M['gold'] = mat('e_gold', C['gold'], .3, .6)
M['glass'] = mat('e_glass', '#8fb3c4', .05, .1, alpha=.32, glass=True)
M['light'] = mat('e_light', '#fff3d8', .3, 0, 1.4, lit=True); M['led'] = mat('e_led', '#ffe9b8', .3, 0, 1.4, lit=True)
M['disc'] = mat('e_disc', '#ffffff', .3, 0, 1.0, lit=True)
for m in M.values(): lib.bevel(m, 0)

HG = 2.35                     # 玻璃侧墙（和 metro.js 挡人的位置一致）
LEN = 8.0                     # 玻璃盒子往里 8 米

def brick_stone(x0, x1, y0, y1, z0, z1):
    """出砖入石：红砖底，外面嵌几块白花岗石（错开）"""
    B(M['brick'], x0, x1, y0, y1, z0, z1)
    w, d, h = x1 - x0, z1 - z0, y1 - y0
    for k, (fx, fy) in enumerate(((.2, .25), (.62, .55), (.35, .8))):
        bw, bh = max(.08, w * .28), h * .2
        cx, cy = x0 + w * fx, y0 + h * fy
        B(M['stone'], cx - bw / 2, cx + bw / 2, cy - bh / 2, cy + bh / 2, z0 - .012, z1 + .012)   # 前后两面
        cz = z0 + d * fx
        B(M['stone'], x0 - .012, x1 + .012, cy - bh / 2, cy + bh / 2, cz - bw / 2, cz + bw / 2)   # 左右两面

def entrance(HW, cant, pillar, gold, planter):
    Z0, Z1 = -cant, LEN + .6
    # ---- 口外：花岗岩铺地 + 盲道 ----
    B(M['granite'], -HW, HW, 0, .02, Z0, 0)
    B(M['tactile'], -1.9, 1.9, .02, .03, -.7, -.4)
    # ---- 玻璃盒子：两侧玻璃墙（底下出砖入石矮墙）、深灰竖框、顶框；后墙 ----
    for sx in (1, -1):
        x = sx * HG
        brick_stone(x - .1, x + .1, 0, .32, .35, LEN)
        B(M['glass'], x - .02, x + .02, .32, 2.95, .35, LEN)
        n = 6
        for k in range(n + 1):
            z = .35 + (LEN - .35) * k / n
            B(M['char'], x - .045, x + .045, .32, 2.95, z - .04, z + .04)
        B(M['char'], x - .06, x + .06, 2.95, 3.32, .35, LEN)          # 顶框
    B(M['char'], -HG - .06, HG + .06, 0, 3.32, LEN, LEN + .12)        # 后墙
    # 后墙往下伸到楼梯顶板底（返修 2026-12-01：metro.js 的楼梯顶板从这里 8.12 米处接着往下，原来露在盒子里像一块斜插的深色板）：朝楼梯那面浅色面板 + 底边灯带
    B(M['char'], -2.2, 2.2, -1.2, 0, LEN, LEN + .12)
    B(M['white'], -2.08, 2.08, -1.2, -.02, LEN - .02, LEN)
    B(M['led'], -2.0, 2.0, -1.2, -1.14, LEN - .04, LEN - .02)
    # ---- 门框：两根门柱（底座出砖入石）+ 门头灯箱（深灰盒子，字在游戏里贴）----
    for sx in (1, -1):
        B(M['char'], sx * HG - .16, sx * HG + .16, .55, 3.32, -.02, .36)
        brick_stone(sx * HG - .2, sx * HG + .2, 0, .55, -.06, .4)
    B(M['char'], -HG - .16, HG + .16, 2.55, 3.32, -.06, .36)           # 门头（前面 z = −0.06 那面贴字）
    B(M['steel'], -HG - .16, HG + .16, 2.53, 2.56, -.08, .36)          # 门头下沿不锈钢收边
    # ---- 雨棚：橙红色，前沿往外伸 cant 米；一圈檐口 + 顶板 + 底面红色横格栅 + 长条灯 ----
    th, yb, yt = .12, 3.32, 3.98
    B(M['red'], -HW, HW, yb, yt, Z0, Z0 + th)                          # 前檐
    B(M['red'], -HW, HW, yb, yt, Z1 - th, Z1)                          # 后檐
    for sx in (1, -1): B(M['red'], sx * HW - th * sx, sx * HW, yb, yt, Z0, Z1)   # 两侧檐
    B(M['red'], -HW, HW, yt - .1, yt, Z0, Z1)                          # 顶板
    B(M['red2'], -HW + th, HW - th, 3.7, 3.72, Z0 + th, Z1 - th)        # 格栅后面的深色底
    z = Z0 + th + .06
    while z < Z1 - th - .05:
        B(M['red'], -HW + th, HW - th, 3.5, 3.6, z, z + .1); z += .24  # 横格栅
    for lx in (-1.25, 1.25):                                            # 长条灯（两列）
        z = Z0 + .7
        while z + 1.5 < Z1 - .3:
            B(M['light'], lx - .07, lx + .07, 3.47, 3.5, z, z + 1.5); z += 2.6
    if gold:                                                            # 前沿两道细金线（莲坂 2 号口）
        for y in (3.6, 3.74): B(M['gold'], -HW - .012, HW + .012, y, y + .025, Z0 - .012, Z0 + .02)
    # ---- 立柱圆灯箱（江头 1 号口、体育中心 3 号口）：深灰方柱 + 顶上圆灯箱（两面 M 标，字图在游戏里贴）----
    if pillar:
        px, pz = HW + .55, Z0 + .5
        brick_stone(px - .3, px + .3, 0, .6, pz - .3, pz + .3)
        B(M['char'], px - .14, px + .14, .6, 3.95, pz - .14, pz + .14)
        CYZ(M['char'], px, 4.45, pz, .56, .2, 28)                       # 灯箱外圈（深灰）
        CYZ(M['disc'], px, 4.45, pz, .5, .22, 28)                       # 发光面（游戏里两面再贴 M 标）
    # ---- 宽口：一侧出砖入石花池 + 灌木 ----
    if planter:
        x0, x1 = -HW + .25, -HG - .35
        if x1 - x0 > .5:
            brick_stone(x0, x1, 0, .55, 1.2, 6.8)
            B(M['soil'], x0 + .08, x1 - .08, .5, .53, 1.28, 6.72)
            for k in range(5):
                sph((x0 + x1) / 2, -(1.8 + k * 1.2), .75, .42, M['leaf'], 10)

def entrance_far(HW, cant, pillar):
    Z0, Z1 = -cant, LEN + .6
    B(M['back'], -HG, HG, 0, 3.3, 0, LEN)                               # 玻璃盒子（远处看是深色）
    B(M['red'], -HW, HW, 3.32, 3.98, Z0, Z1)                            # 雨棚
    B(M['char'], -HG - .16, HG + .16, 2.55, 3.32, -.06, .36)            # 门头
    if pillar:
        px, pz = HW + .55, Z0 + .5
        B(M['char'], px - .15, px + .15, 0, 3.95, pz - .15, pz + .15); CYZ(M['disc'], px, 4.45, pz, .52, .22, 10)

def stair_det():
    """楼梯（metro.js：门口往里 14 米、落差 7 米、28 级、宽 4.4）：每级踏步前沿黄色防滑条、两侧墙上暖白灯带、不锈钢扶手立柱、顶板中线灯带（游戏里按各口落差竖向缩放）"""
    n, LS, HC, W = 28, 14.0, -7.0, 4.4
    bar(G(0, -1.16, 8.2), G(0, HC + 3.18, LS), .16, .02, M['led'], up=(0, -1, 0))                 # 顶板中线灯带（顶板从 8.12 米、底面 −1.13 往下到 −3.8）
    for k in range(n):
        z1 = LS * (k + 1) / n; y = HC * (k + 1) / n
        B(M['tactile'], -(W - .3) / 2 + .05, (W - .3) / 2 - .05, y, y + .006, z1 - .07, z1 - .01)
    for sx in (1, -1):
        x = sx * (W / 2 - .1)
        bar(G(x, .32 + HC / LS, 1.0), G(x, HC + .32, LS), .025, .05, M['led'], up=(sx, 0, 0))   # 踏步上方 0.3 米的灯带（从楼梯里 1 米起，不悬在地面上）
        for k in range(0, 15, 2):
            if k == 0: continue
            z = k * LS / 14; yy = HC * z / LS
            B(M['steel'], sx * (W / 2 - .27), sx * (W / 2 - .23), yy, yy + .95, z - .02, z + .02)   # 扶手立柱（扶手本身 metro.js 有）

VAR = {'S': (2.75, 1.6, False, True, False), 'M': (3.2, 2.4, True, False, False), 'L': (3.8, 3.0, True, True, True)}
parts = []
for k, (HW, cant, pil, gold, pla) in VAR.items():
    lib.BMS.clear(); entrance(HW, cant, pil, gold, pla); parts.append(('ent_' + k, lib.build(0, 40)))
    lib.BMS.clear(); entrance_far(HW, cant, pil); parts.append(('ent_' + k + '_far', lib.build(0, 40)))
lib.BMS.clear(); stair_det(); parts.append(('stair_det', lib.build(0, 40)))

def group(name, objs):
    e = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(e)
    for o in objs: o.name = name + '__' + o.data.materials[0].name; o.parent = e
    return e
for nm, ob in parts: group(nm, ob)
for nm, ob in parts:
    n = 0
    for o in ob: o.data.calc_loop_triangles(); n += len(o.data.loop_triangles)
    print('PART', nm, 'tris', n, 'meshes', len(ob), flush=True)
fp = os.path.join(lib.ROOT, 'assets', 'bld', 'metro_ent.glb')
bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_apply=True, export_extras=True, export_yup=True, export_texcoords=False, export_normals=True, use_selection=False, export_cameras=False, export_lights=False)
print('EXPORTED', fp, os.path.getsize(fp) / 1e6, 'MB', flush=True)
if 'render' in lib.ARGS:
    out = lib.ARGS[lib.ARGS.index('render') + 1]
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x, sc.render.resolution_y = 1200, 700
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[0].default_value = (.85, .88, .92, 1); w.node_tree.nodes['Background'].inputs[1].default_value = .9
    sun = bpy.data.lights.new('s', 'SUN'); sun.energy = 2.5; so = bpy.data.objects.new('s', sun); so.rotation_euler = (.8, 0, -.7); sc.collection.objects.link(so)
    cd = bpy.data.cameras.new('c'); cam = bpy.data.objects.new('c', cd); sc.collection.objects.link(cam); sc.camera = cam
    # 三种并排摆开看：S 在左、M 中、L 右；远处版和楼梯细节藏起来
    for nm, ob in parts:
        e = bpy.data.objects[nm]
        if nm.endswith('_far') or nm == 'stair_det':
            for o in ob: o.hide_render = True
        elif nm == 'ent_S': e.location.x = -10
        elif nm == 'ent_L': e.location.x = 10
    cam.location = G(4, 6.5, -20); cam.rotation_euler = (Vector(G(0, 1.8, 3)) - Vector(cam.location)).to_track_quat('-Z', 'Y').to_euler(); cd.lens = 28
    sc.render.filepath = os.path.join(out, 'ent_three.png'); bpy.ops.render.render(write_still=True)
    cam.location = G(-3, 1.2, -1.5); cam.rotation_euler = (Vector(G(0, 3.6, 3)) - Vector(cam.location)).to_track_quat('-Z', 'Y').to_euler(); cd.lens = 18
    sc.render.filepath = os.path.join(out, 'ent_under.png'); bpy.ops.render.render(write_still=True)

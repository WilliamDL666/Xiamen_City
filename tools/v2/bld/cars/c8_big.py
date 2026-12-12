# 车库其余车型精修 · 第②批大车（生图建模 2026-12-13）：在 c5_special / c3_* 原来的拼装车身上做精修
#   1) 布尔挖空驾驶室 / 车厢（cav），按每块玻璃的位置开窗洞 → 车窗透明，看得见里面
#   2) 车门：按门的范围（doors）把车身切下来，挂到 door_fl / door_fr / door_* 节点上（原点在铰链）
#   3) 驾驶室内饰：地板、仪表台、中控屏、座椅、方向盘（steer 节点）；雨刮、刹车卡钳、示廓灯
#   4) 每款的专属细节写在 EXTRA（消防云梯、搅拌罐分节、洒水喷头……）
# 坐标沿用 c5：Blender，车头朝 −Y，原点在底面中心；驾驶员在 +X 侧（左舵）
# 用法：blender -b -P tools/v2/bld/cars/c8_big.py -- truck_box     → assets/cars/truck_box.glb + truck_box_lo.glb
import os, sys, math
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, bmesh, lib
from lib import mat, box, cyl, bar
from mathutils import Vector, Matrix
import carlib as C
import street_lib as SL
import c5_special as C5

def M(key, col, r=.55): return mat(key, col, r)


def cube(name, b):
    """b = (x0, x1, y0, y1, z0, z1) → 一个方块物体（布尔用的刀）"""
    me = bpy.data.meshes.new(name); bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector(((b[0] + b[1]) / 2 + v.co.x * (b[1] - b[0]), (b[2] + b[3]) / 2 + v.co.y * (b[3] - b[2]), (b[4] + b[5]) / 2 + v.co.z * (b[5] - b[4])))
    bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.hide_render = True
    return o


def bake(o):
    """把修改器（倒角等）应用进网格"""
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); o.modifiers.clear(); old = o.data; o.data = me
    if old.users == 0: bpy.data.meshes.remove(old)


def boolean(o, cutters, op='DIFFERENCE'):
    if not cutters: return
    col = bpy.data.collections.new('cut'); bpy.context.scene.collection.children.link(col)
    for c in cutters:
        for cc in c.users_collection: cc.objects.unlink(c)
        col.objects.link(c)
    m = o.modifiers.new('b', 'BOOLEAN'); m.operation = op; m.operand_type = 'COLLECTION'; m.collection = col; m.solver = 'EXACT'
    bake(o)
    for c in list(col.objects): col.objects.unlink(c); bpy.context.scene.collection.objects.link(c)
    bpy.data.collections.remove(col)


def bbox(o):
    ws = [o.matrix_world @ v.co for v in o.data.vertices]
    return [min(v.x for v in ws), max(v.x for v in ws), min(v.y for v in ws), max(v.y for v in ws), min(v.z for v in ws), max(v.z for v in ws)]


def glass_cutters(go, depth=.16):
    """玻璃物体按连通块拆开，每块往薄的那个方向加厚 → 开窗洞的刀"""
    bm = bmesh.new(); bm.from_mesh(go.data); bm.transform(go.matrix_world); bm.verts.ensure_lookup_table()
    seen, out = set(), []
    for v in bm.verts:
        if v.index in seen: continue
        stack, part = [v], []
        while stack:
            a = stack.pop()
            if a.index in seen: continue
            seen.add(a.index); part.append(a.co.copy())
            for e in a.link_edges: stack.append(e.other_vert(a))
        b = [min(p.x for p in part), max(p.x for p in part), min(p.y for p in part), max(p.y for p in part), min(p.z for p in part), max(p.z for p in part)]
        d = [b[1] - b[0], b[3] - b[2], b[5] - b[4]]; ax = d.index(min(d))
        if max(d) < .25: continue                     # 小块（灯罩之类）不开洞
        g = .01                                        # 洞比玻璃每边小 1 厘米，留一圈窗框压住玻璃
        bb = [b[0] + g, b[1] - g, b[2] + g, b[3] - g, b[4] + g, b[5] - g]
        bb[ax * 2] = b[ax * 2] - depth; bb[ax * 2 + 1] = b[ax * 2 + 1] + depth
        out.append(cube('win', bb))
    bm.free(); return out


def body_objs():
    root = bpy.data.objects.get('body')
    return [o for o in bpy.data.objects if o.type == 'MESH' and o.parent == root]


def refine(spec):
    """在已经拼好的 body 上：挖空 → 开窗 → 拆门"""
    objs = body_objs(); [bake(o) for o in objs]
    glass = [o for o in objs if 'glass' in o.data.materials[0].name]
    solid = [o for o in objs if o not in glass and not o.data.materials[0].name.startswith('i_')]
    cuts = []
    for g in glass: cuts += glass_cutters(g)
    for o in solid:
        cs = [cube('cav', b) for b in spec['cav']] + [c.copy() for c in cuts]
        for c in cs[len(spec['cav']):]: bpy.context.scene.collection.objects.link(c)
        boolean(o, cs)
        for c in cs: bpy.data.objects.remove(c)
    for c in cuts: bpy.data.objects.remove(c)
    # 车门：门的范围切下来挂到节点上
    for name, b, hinge in spec.get('doors', ()):
        emp = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(emp); emp.location = hinge
        for o in body_objs():
            bb = bbox(o)
            if bb[1] < b[0] or bb[0] > b[1] or bb[3] < b[2] or bb[2] > b[3] or bb[5] < b[4] or bb[4] > b[5]: continue
            part = o.copy(); part.data = o.data.copy(); bpy.context.scene.collection.objects.link(part)
            k1 = cube('dk', b); boolean(part, [k1], 'INTERSECT'); bpy.data.objects.remove(k1)
            if len(part.data.polygons) == 0: bpy.data.objects.remove(part); continue
            k2 = cube('dk', b); boolean(o, [k2]); bpy.data.objects.remove(k2)
            part.name = f'{name}__{o.data.materials[0].name}'; mw = part.matrix_world.copy(); part.parent = emp; part.matrix_world = mw
        # 门内衬板（门的里侧一块深灰板）
        sd = 1 if b[0] > 0 else -1; x_in = (b[0] if sd > 0 else b[1]) + sd * .02
        box(x_in - sd * .03, (b[2] + b[3]) / 2, b[4] + .02, .03, b[3] - b[2] - .06, spec['belt'] - b[4] - .04, M('i_door', '#3d4146', .8))
        box(x_in - sd * .07, (b[2] + b[3]) / 2, spec['belt'] - .18, .06, (b[3] - b[2]) * .5, .05, M('i_dash', '#2a2d31', .7))
        objs_ = lib.build(0, 40)
        for o in objs_: o.name = f'{name}__in_{o.data.materials[0].name}'; mw = o.matrix_world.copy(); o.parent = emp; o.matrix_world = mw


def cab_interior(y0, W, zb, ws0, H, crew=False, lat=None, bus=False):
    """驾驶室内饰：地板、仪表台 + 中控屏 + 仪表、座椅（主驾在 +X）、方向盘（steer 节点）"""
    Mi = dict(floor=M('i_floor', '#34373b', .9), dash=M('i_dash', '#2a2d31', .7), seat=M('i_seat', '#3b3f45', .85), seat2=M('i_seat2', '#4a5058', .85),
              screen=mat('i_screen', '#7fd0ff', .3, 0, 1.2, lit=True), gauge=mat('i_gauge', '#ffd27a', .3, 0, 1.0, lit=True), metal=M('i_metal', '#9aa0a6', .4))
    lat = lat or W * .26; zf = zb + .12
    box(0, y0 + 1.0, zf, W - .14, 1.6, .04, Mi['floor'])
    box(0, y0 + .32, ws0 - .34, W - .18, .42, .34, Mi['dash'])                                    # 仪表台
    box(lat, y0 + .5, ws0 - .02, .5, .14, .1, Mi['dash']); box(lat, y0 + .57, ws0 - .04, .4, .01, .08, Mi['gauge'])   # 仪表罩 + 仪表
    box(0, y0 + .54, ws0 - .16, .3, .02, .18, Mi['screen'])                                       # 中控屏
    def seat(x, y, w):
        box(x, y, zf + .36, w, .5, .12, Mi['seat']); box(x, y + .26, zf + .46, w, .12, .66, Mi['seat']); box(x, y + .28, zf + 1.14, w * .55, .1, .18, Mi['seat2'])
    sy = y0 + 1.05
    seat(lat, sy, .52)
    if not bus:
        seat(-lat, sy, .52)
        if crew:
            box(0, sy + 1.0, zf + .36, W - .3, .5, .12, Mi['seat2']); box(0, sy + 1.26, zf + .46, W - .3, .12, .66, Mi['seat2'])
    C.group('interior', bevel=0)
    # 方向盘：大车方向盘大、比较平
    r = .24 if not bus else .26
    cyl(0, 0, -.02, r, .04, Mi['dash'], 22); cyl(0, 0, -.01, r - .04, .03, Mi['metal'], 22)
    for a in (0, 2.1, 4.2): bar((0, 0, 0), (math.cos(a) * (r - .04), math.sin(a) * (r - .04), 0), .04, .02, Mi['dash'])
    cyl(0, 0, -.03, .06, .06, Mi['dash'], 12)
    tilt = math.radians(-38 if not bus else -20)
    C.group('steer', parent=bpy.data.objects['interior'], loc=(lat, y0 + .72, ws0 + .02), rot=(tilt, 0, 0), bevel=0)
    # 方向盘柱
    bar((lat, y0 + .5, ws0 - .2), (lat, y0 + .7, ws0 + .0), .06, .06, Mi['dash']); C.group('steer_col', parent=bpy.data.objects['interior'], bevel=0)


def wipers(y0, W, zw, n=2, front_y=None):
    Mb = M('c_black', '#2a2c2f', .6); yv = (front_y if front_y is not None else y0) - .045
    for k in range(n):
        x = (k - (n - 1) / 2) * W * .42
        bar((x + .05, yv, zw + .04), (x - W * .3, yv, zw + .14), .03, .02, Mb)
    C.group('wipers', parent=bpy.data.objects['body'], bevel=0)


def calipers(axles, TR, R):
    Mc = M('c_caliper', '#55595f', .5)
    for y, _ in axles:
        for sd in (1, -1): box(sd * (TR / 2 - .2), y + R * .3, R + R * .28, .08, .18, .12, Mc)
    C.group('calipers', parent=bpy.data.objects['body'], bevel=0)


# 每款：cav 挖空的范围、doors (节点名, 切门范围, 铰链)、belt 门内衬高度、cab = (y0, W, zb, ws0, H, crew)
def coe(y0, Lc, W, H, crew=False, zb=.55):
    ws0 = H * .5 + .12; dl = Lc * (.42 if not crew else .3) + .2
    d = [('door_fl', (W / 2 - .12, W / 2 + .12, y0 + .1, y0 + .1 + dl, zb + .05, H - .32), (W / 2, y0 + .1, 0)),
         ('door_fr', (-W / 2 - .12, -W / 2 + .12, y0 + .1, y0 + .1 + dl, zb + .05, H - .32), (-W / 2, y0 + .1, 0))]
    if crew:
        d += [('door_rl', (W / 2 - .12, W / 2 + .12, y0 + .14 + dl, y0 + Lc - .08, zb + .05, H - .32), (W / 2, y0 + .14 + dl, 0)),
              ('door_rr', (-W / 2 - .12, -W / 2 + .12, y0 + .14 + dl, y0 + Lc - .08, zb + .05, H - .32), (-W / 2, y0 + .14 + dl, 0))]
    return dict(cav=[(-W / 2 + .06, W / 2 - .06, y0 + .07, y0 + Lc - .07, zb + .08, H - .1)], doors=d, belt=ws0, cab=(y0, W, zb, ws0, H, crew))


def seats_rows(y_a, y_b, step, W, zf, col, aisle=.5, two=(True, True), high=True):
    """客车 / 校车车厢座椅：左右两列，中间过道；high = 高靠背（大巴）"""
    Ms = M('i_seat', col, .85); Mf = M('i_floor', '#4a4e54', .9); Mh = M('i_seat2', '#2f3236', .8)
    box(0, (y_a + y_b) / 2, zf, W - .14, y_b - y_a + .6, .04, Mf)
    w = (W - .14 - aisle) / 2; y = y_a
    while y <= y_b:
        for sd in (1, -1):
            x = sd * (aisle / 2 + w / 2)
            box(x, y, zf + .32, w - .04, .46, .12, Ms); box(x, y + .24, zf + .42, w - .04, .1, .8 if high else .55, Ms)
            if high: box(x, y + .25, zf + 1.24, w - .2, .1, .14, Mh)
        y += step


def bus_extra(key):
    """旅游大巴 / 校车：车厢座椅 + 行李架；驾驶位"""
    if key == 'bus_tour':
        seats_rows(-3.6, 5.0, .86, 2.5, 1.17, '#3a5f9e')
        for sd in (1, -1): box(sd * .95, .6, 2.85, .4, 9.6, .08, M('i_rack', '#9aa0a6', .4))           # 行李架
    else:
        seats_rows(-2.2, 3.9, .8, 2.4, 1.12, '#2f6a4a', aisle=.45, high=False)
    C.group('cabin', bevel=0)


def ambulance_extra():
    """救护车后舱：担架床（白床 + 橙垫）+ 两侧器材柜 + 隔板窗"""
    Mw = M('i_cab', '#e8ecee', .6); Mo = M('i_mat', '#f07a2a', .8); Mm = M('i_metal', '#9aa0a6', .4)
    box(-.25, .9, .78, .6, 1.9, .08, Mo); box(-.25, .9, .6, .55, 1.8, .14, Mm)
    for dy in (-.7, .7):
        for sd in (1, -1): bar((-.25 + sd * .22, .9 + dy, .25), (-.25 + sd * .22, .9 + dy, .55), .04, .04, Mm)
    box(.72, .6, .45, .5, 2.4, 1.5, Mw); box(-.85, 1.6, 1.75, .22, 1.6, .6, Mw)
    box(0, -.68, .45, 1.84, .05, 1.98, Mw)                                                             # 驾驶室和后舱的隔板
    C.group('cabin', bevel=0)


SPEC = {
    'truck_box': dict(coe(-3.5, 2.0, 2.35, 2.8), axles=([(-2.3, 'front'), (1.4, 'back')], 1.95, .45)),
    'truck_fire': dict(coe(-4.5, 2.7, 2.5, 3.0, crew=True), axles=([(-3.0, 'front'), (1.8, 'back')], 2.0, .5)),
    'truck_sanitation': dict(coe(-3.0, 1.8, 2.25, 2.6), axles=([(-1.95, 'front'), (1.35, 'back')], 1.85, .42)),
    'truck_sprinkler': dict(coe(-4.0, 2.0, 2.4, 2.75), axles=([(-2.75, 'front'), (1.65, 'back')], 1.95, .48)),
    'truck_mixer': dict(coe(-4.5, 2.1, 2.5, 2.95), axles=([(-3.15, 'front'), (1.2, 'mid'), (2.55, 'back')], 2.0, .5)),
    'car_ambulance': dict(cav=[(-.94, .94, -1.88, 2.6, .45, 2.45)], belt=1.24, cab=(-2.15, 2.0, .3, 1.24, 2.6, False),
                          doors=[('door_fl', (.88, 1.12, -1.53, -.55, .4, 2.0), (1.0, -1.53, 0)), ('door_fr', (-1.12, -.88, -1.53, -.55, .4, 2.0), (-1.0, -1.53, 0))],
                          axles=([(-1.8, 'front'), (1.8, 'back')], 1.7, .36), extra=ambulance_extra),
    'bus_tour': dict(cav=[(-1.19, 1.19, -5.55, 5.85, 1.15, 3.35), (-1.19, 1.19, -5.9, -5.5, 1.15, 2.9)], belt=1.3, cab=(-5.75, 2.5, 1.05, 1.5, 3.45, False), bus=True,
                     axles=([(-3.4, 'front'), (2.7, 'back')], 2.06, .5), extra=lambda: bus_extra('bus_tour')),
    'bus_school': dict(cav=[(-1.14, 1.14, -2.8, 4.35, 1.1, 2.85)], belt=1.0, cab=(-3.25, 2.4, .98, 1.1, 3.0, False), bus=True,
                       axles=([(-3.55, 'front'), (1.9, 'back')], 1.95, .48), extra=lambda: bus_extra('bus_school')),
}


def make(key, lo):
    lib.reset(); C5.S[key](lo)
    if lo: return
    sp = SPEC[key]; refine(sp)
    y0, W, zb, ws0, H, crew = sp['cab']
    cab_interior(y0, W, zb, ws0, H, crew, bus=sp.get('bus', False))
    wipers(y0, W, ws0, front_y=sp.get('wiper_y'))
    calipers(*sp['axles'])
    if sp.get('extra'): sp['extra']()



def light(key):
    """小货车（truck_light）/ 车库厢式货车（car_van）：照福田祥菱这一级单排平头小卡（驾驶室 s2_box 笼子，真车门 + 内饰走 doors.py），
    小货车后面是蓝色栏板货斗；厢式货车在同一底盘上加白色厢体"""
    import s2_box as B, sedan_parts as SP, c3_truck_light as T
    LT = 5.0 if key == 'truck_light' else 4.8
    P = dict(T.P, Lc=LT); S = B.make(P); T.S = S; T.LT = LT
    body = '#2d6bc9' if key == 'truck_light' else '#4d5fb8'
    COL = dict(T.COL, body=body, body2=body, roof=body, hub='#d8d4c8', grille_bar='#2a2d31', caliper='#55595f', glass='#3c4a52',
               seat='#3a3d42', seat2='#4a4e54', dash='#2a2d31', itrim='#4a4e54', ihead='#3a3d42', headliner='#cfd2d4')
    io = dict(seat_x=1.02, hip=.98, floor=.68, rear=False, lat=.4, dash_x=.36, steer_r=.2, steer_tilt=40, rear_end=1.55, doors=[(.16, 1.4)], visor_z=1.86)
    def det(S_, q, M, sign=False, police=False):
        T.det(S_, q, M)
        if key == 'car_van':                                    # 厢体：白色、两道蓝腰线、后门两扇（门缝 + 竖把手）、顶上示廓灯
            Y = q.Y; x0, x1 = 1.86, LT - .02; zb_, zt = .98, 2.5; hw = .93
            Mw = mat('c_box', '#f1f2ef', .5); lib.bevel(Mw, .03); Mb = mat('c_boxline', body, .5)
            box(0, Y((x0 + x1) / 2), zb_, hw * 2, x1 - x0, zt - zb_, Mw)
            for sd in (1, -1):
                for z, h in ((1.22, .1), (1.38, .03)): box(sd * (hw + .004), Y((x0 + x1) / 2), z, .01, x1 - x0 - .1, h, Mb)
                box(sd * .45, Y(x1) + .006, 1.5, .03, .01, 1.0, M['frame'])
                box(sd * .62, Y(x1 - .02), zt + .03, .12, .06, .06, mat('c_amber', '#f0a030', .3, 0, 1.0, lit=True))
            box(0, Y(x1) + .006, zb_ + .05, .012, .01, zt - zb_ - .1, M['black'])
    SP.build(key, S, COL, spokes=6, style='steel', rim=.6, inner=io, det=det)



def c3bus(key):
    """公交 / BRT：车身、车厢不动（Codex 的 bus_models.js 按这里的坐标切车门、换座椅），只补雨刮和刹车卡钳"""
    city = key == 'bus_city'
    import c3_bus_city as B1, c3_bus_brt as B2
    mod = B1 if city else B2; fn = mod.build if city else mod.make
    for lo in (False, True):
        lib.reset(); fn(lo)
        if not lo:
            wipers(mod.Y0, mod.W, 1.03, front_y=mod.Y0 - .02)
            ax = [(mod.Y0 + mod.AXF, 'front'), (mod.Y0 + mod.AXF + mod.WB, 'back')] if city else [(a, 'x') for a in mod.AX]
            calipers(ax, 2.06, mod.WR)
        objs = [o for o in bpy.data.objects if o.type == 'MESH']
        n = C.tris(objs); C.export(key + ('_lo' if lo else ''))
        print(f'EXPORTED {key}{"_lo" if lo else ""} tris={n}', flush=True)


if __name__ == '__main__':
    for k in [a for a in lib.ARGS if a in ('bus_city', 'bus_brt')]: c3bus(k)
    for k in [a for a in lib.ARGS if a in ('truck_light', 'car_van')]: light(k)
    for k in [a for a in lib.ARGS if a in SPEC]:
        for lo in (False, True):
            make(k, lo)
            objs = [o for o in bpy.data.objects if o.type == 'MESH' and not o.hide_render]
            n = C.tris(objs); fp = C.export(k + ('_lo' if lo else ''))
            print(f'EXPORTED {k}{"_lo" if lo else ""} tris={n}', flush=True)

# 用户的 Tripo 敞篷车（raw/tripo/car_sport_tripo.glb，486 万面；总策划确认它就是第三批的敞篷车 car_convert）→ 游戏用低模，第一步（生图建模 2026-11-30）
# 1. 读入、按零件包围盒分类：四个轮子 / 方向盘（换成我们能转的 steer 节点）/ 前车牌（删）/ 其余 = 车身（含敞篷座舱、座椅）
# 2. 缩放到车长 4.0 米（提示词：两座软顶敞篷小跑车约 4.0 米；Q 版大轮子跟着等比缩）、原点放车底中心（车头朝 -Y，导出后朝 +Z）
# 3. 车身减到 ~1.4 万面、每个轮子 ~700 面；低模一起展 UV，从高模烘焙颜色 + 法线（2048）
# 4. 存 .blend（第二步 tripo_sport_b.py 分材质、接内饰、导出）
# blender -b -P tripo_sport_a.py
import bpy, bmesh, os, sys, math, time
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.dirname(HERE))
import lib
SRC = os.path.join(lib.ROOT, 'raw', 'tripo', 'car_sport_tripo.glb')
WORK = os.path.join(lib.ROOT, 'raw', 'tripo', 'work'); os.makedirs(WORK, exist_ok=True)
L_TARGET = 4.0
T0 = time.time()
def log(*a): print('[%.0fs]' % (time.time() - T0), *a, flush=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=SRC)
parts = [o for o in bpy.data.objects if o.type == 'MESH']
for o in parts:
    o.parent = None
bpy.ops.object.select_all(action='DESELECT')
for o in parts: o.select_set(True)
bpy.context.view_layer.objects.active = parts[0]
bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
log('imported', len(parts))

def bbox(o):
    xs = [v.co for v in o.data.vertices]
    import numpy as np
    a = np.empty(len(o.data.vertices) * 3, dtype='f4'); o.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3)
    return a.min(0), a.max(0)

BB = {o.name: bbox(o) for o in parts}
mn = Vector((min(b[0][0] for b in BB.values()), min(b[0][1] for b in BB.values()), min(b[0][2] for b in BB.values())))
mx = Vector((max(b[1][0] for b in BB.values()), max(b[1][1] for b in BB.values()), max(b[1][2] for b in BB.values())))
log('bounds', tuple(round(v, 3) for v in mn), tuple(round(v, 3) for v in mx))

# 轮子：贴地、|x| 大、高度 < 0.215 的零件，按 前/后 + 左/右 分四组（左 = +X，车头 = -Y）
groups = {'wheel-front-left': [], 'wheel-front-right': [], 'wheel-back-left': [], 'wheel-back-right': []}
drop, body = [], []
for o in parts:
    a, b = BB[o.name]; c = (a + b) / 2
    if b[2] < .215 and min(abs(a[0]), abs(b[0])) > .17 and (b[1] - a[1]) < .24:
        k = ('wheel-front-' if c[1] < 0 else 'wheel-back-') + ('left' if c[0] > 0 else 'right'); groups[k].append(o)
    elif a[0] > -.01 and b[0] < .16 and a[1] > -.08 and b[1] < .03 and a[2] > .2 and b[2] < .35:   # 方向盘（驾驶座 +X 那侧）
        drop.append(o); log('steer part', o.name)
    elif b[1] < -.455 and abs(c[0]) < .05 and (b[0] - a[0]) > .2:                                  # 前车牌
        drop.append(o); log('plate part', o.name)
    else:
        body.append(o)
for k, v in groups.items(): log(k, [o.name for o in v])
# 方向盘位置记下来（给 steer 节点）
import numpy as np
if [o for o in drop if 'steer' or True]:
    pts = np.concatenate([np.array([v.co[:] for v in o.data.vertices]) for o in drop if BB[o.name][0][2] > .2])
    SW = dict(c=list(((pts.min(0) + pts.max(0)) / 2)), size=list(pts.max(0) - pts.min(0)))
else: SW = None
for o in drop: bpy.data.objects.remove(o)

# 缩放 + 原点
S = L_TARGET / (mx[1] - mn[1]); off = Vector((-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2]))
def xf(o):
    me = o.data; a = np.empty(len(me.vertices) * 3, dtype='f4'); me.vertices.foreach_get('co', a); a = a.reshape(-1, 3)
    a = (a + np.array(off[:], dtype='f4')) * S; me.vertices.foreach_set('co', a.ravel()); me.update()
allp = body + [o for v in groups.values() for o in v]
for o in allp: xf(o)
if SW: SW['c'] = [(SW['c'][i] + off[i]) * S for i in range(3)]; SW['size'] = [v * S for v in SW['size']]
log('scaled S=%.3f' % S, 'steer', SW)

def join(objs, name):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join(); o = bpy.context.view_layer.objects.active; o.name = name; o.data.name = name
    return o

hi_body = join(body, 'hi_body')
hi_wheels = {k: join(v, 'hi_' + k) for k, v in groups.items() if v}
# 轮心
WC = {}
for k, o in hi_wheels.items():
    a = np.empty(len(o.data.vertices) * 3, dtype='f4'); o.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3)
    lo, hi = a.min(0), a.max(0); WC[k] = [float((lo[0] + hi[0]) / 2), float((lo[1] + hi[1]) / 2), float((lo[2] + hi[2]) / 2), float((hi[2] - lo[2]) / 2)]
log('wheel centers', WC)

def tris(o):
    o.data.calc_loop_triangles(); return len(o.data.loop_triangles)

def decimated_copy(o, target, name):
    c = o.copy(); c.data = o.data.copy(); c.name = name; bpy.context.scene.collection.objects.link(c)
    # Tripo 网格沿 UV 接缝全是断开的顶点：先去掉 UV（反正要重新烘焙）、合并重合顶点，不然减面减不下去
    for uv in list(c.data.uv_layers): c.data.uv_layers.remove(uv)
    bm = bmesh.new(); bm.from_mesh(c.data); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.0008); bm.to_mesh(c.data); bm.free()
    m = c.modifiers.new('d', 'DECIMATE'); m.decimate_type = 'COLLAPSE'; m.ratio = min(1, target / max(tris(o), 1)); m.use_collapse_triangulate = True
    bpy.context.view_layer.objects.active = c
    dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(c.evaluated_get(dg)); c.modifiers.clear(); c.data = me
    return c

lo_body = decimated_copy(hi_body, 13300, 'lo_body')   # 留 1.7k 给方向盘 + 蜂窝格栅，外壳总数 ≤ 1.5 万; log('lo_body', tris(lo_body))
lo_wheels = {k: decimated_copy(o, 700, 'lo_' + k) for k, o in hi_wheels.items()}
for k, o in lo_wheels.items(): log(k, tris(o))

# 低模合在一起展 UV（面属性 grp 记住是车身还是哪个轮子），从高模烘焙
names = ['lo_body'] + ['lo_' + k for k in groups if k in hi_wheels]
for gi, n in enumerate(names):
    o = bpy.data.objects[n]; at = o.data.attributes.new('grp', 'INT', 'FACE'); at.data.foreach_set('value', [gi] * len(o.data.polygons))
lo = join([bpy.data.objects[n] for n in names], 'lo_all')
for uv in list(lo.data.uv_layers): lo.data.uv_layers.remove(uv)
lo.data.uv_layers.new(name='UVMap')
bpy.context.view_layer.objects.active = lo; bpy.ops.object.select_all(action='DESELECT'); lo.select_set(True)
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(60), island_margin=.004, area_weight=0.0, scale_to_bounds=True)
bpy.ops.object.mode_set(mode='OBJECT')
log('uv done')
hi = join([hi_body] + list(hi_wheels.values()), 'hi_all')

# 烘焙材质：低模用一张空图
RES = 2048
img_c = bpy.data.images.new('sport_basecolor', RES, RES, alpha=False); img_n = bpy.data.images.new('sport_normal', RES, RES, alpha=False); img_n.colorspace_settings.name = 'Non-Color'
mat = bpy.data.materials.new('bake'); mat.use_nodes = True; nt = mat.node_tree
tex = nt.nodes.new('ShaderNodeTexImage'); tex.image = img_c; nt.nodes.active = tex
lo.data.materials.clear(); lo.data.materials.append(mat)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.device = 'CPU'
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.get_devices()
    for t in ('OPTIX', 'CUDA'):
        try:
            prefs.compute_device_type = t; prefs.get_devices()
            if any(d.type == t for d in prefs.devices):
                for d in prefs.devices: d.use = d.type == t
                sc.cycles.device = 'GPU'; log('bake on', t); break
        except Exception: pass
except Exception as e: log('gpu?', e)
bk = sc.render.bake; bk.use_selected_to_active = True; bk.cage_extrusion = .03; bk.max_ray_distance = .15; bk.margin = 8
bpy.ops.object.select_all(action='DESELECT'); hi.select_set(True); lo.select_set(True); bpy.context.view_layer.objects.active = lo
bk.use_pass_direct = False; bk.use_pass_indirect = False; bk.use_pass_color = True
bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'})
log('baked color')
tex.image = img_n; nt.nodes.active = tex
bpy.ops.object.bake(type='NORMAL', normal_space='TANGENT')
log('baked normal')
for im, nm in ((img_c, 'sport_basecolor.png'), (img_n, 'sport_normal.png')):
    im.filepath_raw = os.path.join(WORK, nm); im.file_format = 'PNG'; im.save()
bpy.data.objects.remove(hi)
import json
json.dump(dict(S=S, steer=SW, wheels=WC, groups=names), open(os.path.join(WORK, 'meta.json'), 'w'), indent=1)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(WORK, 'sport_low.blend'))
log('saved', os.path.join(WORK, 'sport_low.blend'))

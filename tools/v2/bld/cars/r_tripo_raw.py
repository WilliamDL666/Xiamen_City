# Tripo 原模型按处理后同样的缩放 / 原点摆好，从参考图机位渲染（透明底），给三方对比用
# blender -b -P r_tripo_raw.py -- <输出目录>
import bpy, os, sys, math, json
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import lib
out = lib.ARGS[0]; os.makedirs(out, exist_ok=True)
CAMS = json.load(open(os.path.join(HERE, 'cams.json'), encoding='utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(lib.ROOT, 'raw', 'tripo', 'car_sport_tripo.glb'))
ms = [o for o in bpy.data.objects if o.type == 'MESH']
A = []
for o in ms:
    a = np.empty(len(o.data.vertices) * 3, dtype='f4'); o.data.vertices.foreach_get('co', a); a = a.reshape(-1, 3)
    M = np.array(o.matrix_world); a = a @ M[:3, :3].T + M[:3, 3]; A.append((a.min(0), a.max(0)))
mn = np.min([a for a, b in A], 0); mx = np.max([b for a, b in A], 0)
S = 4.0 / (mx[1] - mn[1]); off = Vector((-(mn[0] + mx[0]) / 2, -(mn[1] + mx[1]) / 2, -mn[2]))
root = bpy.data.objects.new('root', None); bpy.context.scene.collection.objects.link(root)
for o in bpy.data.objects:
    if o.parent is None and o is not root: o.parent = root
root.scale = (S, S, S); root.location = off * S
sc = bpy.context.scene
try: sc.render.engine = 'BLENDER_EEVEE'
except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
try: sc.view_settings.view_transform = 'Standard'
except Exception: pass
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = .62
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.0; sun.angle = math.radians(30)
so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(35), 0, math.radians(-40)); sc.collection.objects.link(so)
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
sc.render.film_transparent = True
for view in ('前', '后'):
    az, el, d, tx, ty, tz, f = CAMS['car_convert_' + view]['p']
    t = Vector((tx, ty, tz)); c = t + d * Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
    cam.location = c; cam.rotation_euler = (t - c).to_track_quat('-Z', 'Y').to_euler(); cd.lens = f; cd.sensor_width = 36; cd.sensor_fit = 'AUTO'
    sc.render.resolution_x, sc.render.resolution_y = CAMS['car_convert_' + view]['W'], CAMS['car_convert_' + view]['H']
    sc.render.filepath = os.path.join(out, 'tripo_raw_机位_' + view + '.png'); bpy.ops.render.render(write_still=True)
    print('RENDERED', view, flush=True)

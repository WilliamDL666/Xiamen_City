# 读导出的 glb 渲染：参考图同机位（透明底，给 overlay.py 叠图）+ 前 3/4 / 后 3/4 / 侧面 / 驾驶座（浅灰底）
# blender -b -P r_glb.py -- <glb key> <参考图 key> <输出目录>
import os, sys, math, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy
from mathutils import Vector
import lib

key, ref, out = lib.ARGS[:3]
CAMS = json.load(open(os.path.join(HERE, 'cams.json'), encoding='utf-8'))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(lib.ROOT, 'assets', 'cars', key + '.glb'))
sc = bpy.context.scene
try: sc.render.engine = 'BLENDER_EEVEE'
except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
try: sc.view_settings.view_transform = 'Standard'
except Exception: pass
try: sc.eevee.taa_render_samples = 32
except Exception: pass
w = bpy.data.worlds.new('w'); sc.world = w
try: w.use_nodes = True
except Exception: pass
bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .62
sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.0; sun.angle = math.radians(30)
so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(35), 0, math.radians(-40)); sc.collection.objects.link(so)
cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
# 车灯 / 屏：glb 里的自发光强度 1，这里压低一点免得白天渲染糊成一片
for m in bpy.data.materials:
    if m.node_tree:
        b = m.node_tree.nodes.get('Principled BSDF')
        if b and b.inputs['Emission Strength'].default_value > 0: b.inputs['Emission Strength'].default_value = .5
        if m.name.startswith('c_glass') and b:
            b.inputs['Alpha'].default_value = .45
            try: m.surface_render_method = 'BLENDED'
            except Exception: pass

def look(loc, tgt, lens):
    cam.location = loc; cam.rotation_euler = (Vector(tgt) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); cd.lens = lens; cd.sensor_width = 36; cd.sensor_fit = 'AUTO'

def shot(fp, W, H, transparent):
    sc.render.resolution_x, sc.render.resolution_y = W, H; sc.render.film_transparent = transparent
    sc.render.filepath = fp; bpy.ops.render.render(write_still=True); print('RENDERED', fp, flush=True)

os.makedirs(out, exist_ok=True)
for view in ('前', '后'):
    k = f'{ref}_{view}'
    if k not in CAMS: continue
    az, el, d, tx, ty, tz, f = CAMS[k]['p']
    t = Vector((tx, ty, tz)); c = t + d * Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
    look(c, t, f); shot(os.path.join(out, f'{key}_机位_{view}.png'), CAMS[k]['W'], CAMS[k]['H'], True)
# 地面 + 常规视角
me = bpy.data.meshes.new('g'); import bmesh; bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=14); bm.to_mesh(me); bm.free()
g = bpy.data.objects.new('g', me); sc.collection.objects.link(g); gm = bpy.data.materials.new('g'); gm.diffuse_color = (.86, .88, .9, 1); g.data.materials.append(gm)
try:
    gm.use_nodes = True; gm.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (.72, .75, .78, 1)
except Exception: pass
bg.inputs[0].default_value = (.82, .86, .9, 1)
L = float(lib.ARGS[3]) if len(lib.ARGS) > 3 else 4.6
look((-L * .95, -L * 1.25, 1.9), (0, 0, .62), 50); shot(os.path.join(out, f'{key}_前.png'), 900, 700, False)
look((L * .95, L * 1.25, 1.9), (0, 0, .62), 50); shot(os.path.join(out, f'{key}_后.png'), 900, 700, False)
look((-L * 1.7, 0, .8), (0, 0, .62), 50); shot(os.path.join(out, f'{key}_侧.png'), 900, 700, False)
eye = bpy.data.objects.get('eye')
if eye:
    e = eye.matrix_world.translation; look(e, (e.x - .05, e.y - 6, e.z - .45), 22); shot(os.path.join(out, f'{key}_驾驶座.png'), 900, 700, False)

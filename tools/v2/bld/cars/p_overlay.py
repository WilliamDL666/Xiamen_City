# 叠图预览：只建外壳（笼子 → 细分 → 轮拱）+ 轮子，从反推的参考图机位渲染（透明底），再由 overlay.py 叠到参考图上
# blender -b -P p_overlay.py -- <车型模块> <输出前缀>
import os, sys, math, json
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE); sys.path.insert(0, os.path.dirname(HERE))
import bpy, bmesh, importlib
from mathutils import Vector
import lib
import cage as K
import carlib as C

args = lib.ARGS; mod = importlib.import_module(args[0]); out = args[1]
CAMS = json.load(open(os.path.join(HERE, 'cams.json'), encoding='utf-8'))

def cam_set(cam, p, W, H):
    az, el, d, tx, ty, tz, f = p
    t = Vector((tx, ty, tz)); c = t + d * Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
    cam.location = c; cam.rotation_euler = (t - c).to_track_quat('-Z', 'Y').to_euler(); cam.data.lens = f; cam.data.sensor_width = 36; cam.data.sensor_fit = 'AUTO'
    sc = bpy.context.scene; sc.render.resolution_x, sc.render.resolution_y = W, H

def setup_render():
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.film_transparent = True
    try: sc.view_settings.view_transform = 'Standard'
    except Exception: pass
    try: sc.eevee.taa_render_samples = 24
    except Exception: pass
    w = bpy.data.worlds.new('w'); sc.world = w
    try: w.use_nodes = True
    except Exception: pass
    bg = w.node_tree.nodes.get('Background'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .75
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 2.6; sun.angle = math.radians(25)
    so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(35), 0, math.radians(-40)); sc.collection.objects.link(so)
    cd = bpy.data.cameras.new('cam'); cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    return cam

lib.reset()
ob, info = mod.build_shell()
cam = setup_render()
for view in ('前', '后'):
    k = f"{mod.REF}_{view}"
    if k not in CAMS: continue
    c = CAMS[k]; cam_set(cam, c['p'], c['W'], c['H'])
    bpy.context.scene.render.filepath = f'{out}_{view}.png'; bpy.ops.render.render(write_still=True)
    print('RENDERED', f'{out}_{view}.png', flush=True)

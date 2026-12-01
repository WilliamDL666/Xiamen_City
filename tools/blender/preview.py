"""把导出的骑楼 GLB 并排摆成一段街，渲染一张预览图，核对导出结果。
用法：blender -b --factory-startup -P tools/blender/preview.py -- assets/qilou 输出.png [day|night]
"""
import bpy, os, sys, math, glob

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUTP = os.path.abspath(argv[0]), os.path.abspath(argv[1])
NIGHT = len(argv) > 2 and argv[2] == 'night'
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob)
x = 0
files = sorted(glob.glob(os.path.join(SRC, 'qilou_*.glb')))
for f in files:
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    new = [o for o in bpy.data.objects if o not in before]
    w = 0
    for o in new:
        if o.type == 'MESH':
            w = max(w, max(v.co.x for v in o.data.vertices))
    for o in new:
        if o.parent is None:
            o.location.x += x
    x += w + .05
sc = bpy.context.scene
# 地面
bpy.ops.mesh.primitive_plane_add(size=1, location=(x / 2, -8, 0))
g = bpy.context.object; g.scale = (x + 40, 30, 1)
m = bpy.data.materials.new('ground'); m.use_nodes = True; m.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (.35, .34, .32, 1)
g.data.materials.append(m)
# 光
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (.02, .02, .05, 1) if NIGHT else (.55, .7, .95, 1)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = .4 if NIGHT else 1.0
if not NIGHT:
    bpy.ops.object.light_add(type='SUN', rotation=(math.radians(55), 0, math.radians(-35)))
    bpy.context.object.data.energy = 4
else:
    for mat in bpy.data.materials:
        if mat.name.startswith(('qilou_glow', 'qilou_shop')) and mat.use_nodes:
            bs = mat.node_tree.nodes.get('Principled BSDF')
            if bs:
                bs.inputs['Emission Strength'].default_value = 6
# 相机：站在街对面斜着看
cam = bpy.data.cameras.new('cam'); cam.lens = 24
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co)
co.location = (x * .5 - x * .15, -max(30, x * .55), 6)
tgt = bpy.data.objects.new('tgt', None); sc.collection.objects.link(tgt); tgt.location = (x * .5, 0, 11)
tc = co.constraints.new('TRACK_TO'); tc.target = tgt; tc.track_axis = 'TRACK_NEGATIVE_Z'; tc.up_axis = 'UP_Y'
sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1280, 720
sc.render.filepath = OUTP
bpy.ops.render.render(write_still=True)
print('预览', OUTP, '共', len(files), '栋')

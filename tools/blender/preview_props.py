"""预览树（或行人）：导入一个目录下的 GLB 并排摆开，叶片用 leaf.png 的透明通道，渲染一张图。
用法：blender -b --factory-startup -P tools/blender/preview_props.py -- assets/trees 输出.png 间距 相机距离 目标高度
"""
import bpy, os, sys, math, glob

argv = sys.argv[sys.argv.index('--') + 1:]
SRC, OUTP = os.path.abspath(argv[0]), os.path.abspath(argv[1])
GAP, DIST, TH = float(argv[2]), float(argv[3]), float(argv[4])
for ob in list(bpy.data.objects):
    bpy.data.objects.remove(ob)
leafimg = bpy.data.images.load(os.path.join(SRC, 'leaf.png')) if os.path.exists(os.path.join(SRC, 'leaf.png')) else None
files = sorted(glob.glob(os.path.join(SRC, '*.glb')))
for k, f in enumerate(files):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f)
    for o in [o for o in bpy.data.objects if o not in before]:
        if o.parent is None:
            o.location.x += k * GAP
        if o.type != 'MESH':
            continue
        m = bpy.data.materials.new(o.name); m.use_nodes = True
        nt = m.node_tree; bs = nt.nodes['Principled BSDF']
        vc = nt.nodes.new('ShaderNodeVertexColor')
        if 'leaves' in o.name and leafimg:
            tx = nt.nodes.new('ShaderNodeTexImage'); tx.image = leafimg
            mix = nt.nodes.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = 1
            nt.links.new(tx.outputs['Color'], mix.inputs['A']); nt.links.new(vc.outputs['Color'], mix.inputs['B'])
            nt.links.new(mix.outputs['Result'], bs.inputs['Base Color']); nt.links.new(tx.outputs['Alpha'], bs.inputs['Alpha'])
        else:
            nt.links.new(vc.outputs['Color'], bs.inputs['Base Color'])
        o.data.materials.clear(); o.data.materials.append(m)
sc = bpy.context.scene
bpy.ops.mesh.primitive_plane_add(size=200, location=(0, 0, 0))
world = bpy.data.worlds.new('w'); sc.world = world; world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (.55, .7, .95, 1)
bpy.ops.object.light_add(type='SUN', rotation=(math.radians(50), 0, math.radians(-40))); bpy.context.object.data.energy = 4
cx = (len(files) - 1) * GAP / 2
cam = bpy.data.cameras.new('cam'); cam.lens = 35
co = bpy.data.objects.new('cam', cam); sc.collection.objects.link(co); co.location = (cx, -DIST, TH * .8)
tgt = bpy.data.objects.new('t', None); sc.collection.objects.link(tgt); tgt.location = (cx, 0, TH)
c = co.constraints.new('TRACK_TO'); c.target = tgt; c.track_axis = 'TRACK_NEGATIVE_Z'; c.up_axis = 'UP_Y'
sc.camera = co
sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.use_denoising = True
sc.render.resolution_x, sc.render.resolution_y = 1280, 640
sc.render.filepath = OUTP
bpy.ops.render.render(write_still=True)
print('预览', OUTP)

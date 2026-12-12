"""Blender --background --factory-startup --python tools/v2/bld/b_harbour.py
船艏 +X，左舷 +Y，米。轮渡地板高 1.8，通道两端各留 1.9 米。"""
import bpy
from math import sin, cos, tau
from pathlib import Path
from mathutils import Vector
from collections import defaultdict

out = Path(__file__).resolve().parents[3] / 'assets/bld'
colors = dict(hull='123553', trim='15888a', foam='fffbeb', teak='ad714a', oak='e4af74',
              brass='d69446', lamp='ffe5b2', glass='254e60', cloth='287885', red='ed5928')
data = defaultdict(lambda: ([], []))


def shape(m, points, faces):
    v, f = data[m]
    n = len(v)
    v.extend(points)
    f.extend(tuple(i+n for i in face) for face in faces)


def rows(m, rings):
    n = len(rings[0])
    f = [tuple(reversed(range(n)))]
    for i in range(len(rings)-1):
        for j in range(n):
            a, b = i*n+j, i*n+(j+1) % n
            f.append((a, b, b+n, a+n))
    shape(m, sum(rings, []), f+[tuple(range(n*i+n, n*i+2*n))])


def box(m, x, y, z, w, d, h):
    rows(m, [[(x+a*w/2, y+b*d/2, z+c*h/2) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]] for c in [-1,1]])


def pipe(m, p, q, r, n=8):
    axis = (Vector(q)-Vector(p)).normalized()
    u = axis.orthogonal().normalized()*r
    v = axis.cross(u)
    rows(m, [[Vector(t)+u*cos(tau*i/n)+v*sin(tau*i/n) for i in range(n)] for t in (p,q)])


def export(name):
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for m,(v,f) in data.items():
        mesh = bpy.data.meshes.new(m)
        mesh.from_pydata(v, [], f)
        obj = bpy.data.objects.new(m,mesh)
        bpy.context.collection.objects.link(obj)
        mat = bpy.data.materials.new(m)
        mat.use_nodes = True
        bs = mat.node_tree.nodes.get('Principled BSDF')
        color = [pow(int(colors[m][i:i+2],16)/255,2.2) for i in (0,2,4)]+[1]
        bs.inputs['Base Color'].default_value = color
        bs.inputs['Roughness'].default_value = .32 if m in ('brass','glass','hull') else .63
        if m == 'brass':
            bs.inputs['Metallic'].default_value = .48
        if m == 'lamp':
            bs.inputs['Emission Color'].default_value = color
            bs.inputs['Emission Strength'].default_value = 1.5
        mesh.materials.append(mat)
        if m in ('cloth','oak','foam','glass'):
            mod = obj.modifiers.new('soft seams','BEVEL')
            mod.width = .038 if m == 'cloth' else .014
            mod.segments = 2 if m == 'cloth' else 1
            mod.limit_method = 'ANGLE'
            mod.use_clamp_overlap = False
    bpy.ops.export_scene.gltf(filepath=str(out/(name+'.glb')),export_apply=True,export_texcoords=False)
    data.clear()


# 龙骨、护舷、水线、露天甲板
stations = [(-13,2.85),(-12,3.65),(-10,4),(8,4),(10,3.8),(12,3.2),(14,2),(15,.24)]
edge = [(x,-y) for x,y in stations]+list(reversed(stations))
for m,levels in [('hull',[(-1,.76),(.55,.94),(1.27,1)]),('trim',[(1.27,1),(1.61,1)]),
                 ('hull',[(1.61,1.012),(1.73,1.012)]),('teak',[(1.73,1),(1.8,1)])]:
    rows(m, [[(x*s,y*s,z) for x,y in edge] for z,s in levels])
for i,(x,y) in enumerate(edge):
    xx,yy = edge[(i+1)%len(edge)]
    for h in (2.22,2.53,2.87):
        pipe('oak' if h>2.8 else 'foam',(x,y,h),(xx,yy,h),.052 if h>2.8 else .022)
    n = int(((x-xx)**2+(y-yy)**2)**.5/1.4)+1
    for j in range(n):
        a,b = x+(xx-x)*j/n,y+(yy-y)*j/n
        pipe('foam',(a,b,1.8),(a,b,2.87),.036)
for i in range(-17,18):
    box('oak',0,i*.21,1.801,21,.011,.004)
box('hull',0,0,1.812,17.9,1.86,.02)
for s in [-1,1]:
    box('brass',0,s*.83,1.824,17.9,.023,.007)
    y = 3*s
    box('foam',0,y,2.19,18,.14,.78)
    box('oak',0,y,2.58,18,.24,.08)
    box('trim',0,y,2.02,18,.16,.23)
    box('foam',0,y,4.32,18,.14,.31)
    for i in range(-5,6):
        box('foam',i*1.8,y,3.37,.13,.16,1.66)
    for x in [-9,9]:
        box('foam',x,s*1.97,2.21,.16,2.08,.82)
        box('foam',x,s*.96,3.14,.16,.1,2.67)
        box('brass',x,s*1.94,4.18,.17,2,.07)
        for i in range(24):
            def at(j):
                return (x*1.015,s*1.94+.34*cos(tau*j/24),2.46+.34*sin(tau*j/24))
            pipe('foam' if i%6<2 else 'red',at(i),at(i+1),.078)
    for x in range(-7,8,2):
        box('hull',x,s*1.98,2.02,.39,1.34,.42)
        box('oak',x,s*1.98,2.21,.66,1.8,.12)
        for b in [1.54,2.4]:
            box('cloth',x,s*b,2.31,.61,.82,.16)
            box('teak',x-.32,s*b,2.61,.13,.82,.9)
            box('cloth',x-.23,s*b,2.69,.15,.8,.75)
            box('foam',x-.21,s*b,2.98,.16,.55,.2)
        for b in [1.1,1.97,2.84]:
            box('oak',x,s*b,2.58,.59,.079,.09)
            pipe('brass',(x+.2,s*b,2.27),(x+.2,s*b,2.56),.024)
    box('lamp',0,s*.96,4.41,17.8,.11,.06)
    box('teak',0,s*1.12,4.4,18,.17,.12)
    box('foam',0,s*3.1,4.66,19,.15,.44)
    box('trim',0,s*3.18,4.69,19,.04,.19)
    for x in (-6,-3,0):
        pipe('foam',(x-.97,s*2.36,5.15),(x+.97,s*2.36,5.15),.36,16)
        for a in [-.58,.58]:
            box('hull',x+a,s*2.36,5.08,.091,.74,.72)
box('foam',0,0,4.59,19,6.22,.27)
for i in range(-11,12):
    box('oak',0,i*.25,4.443,18,.011,.03)
box('foam',5.9,0,5.14,4.65,5.3,.89)
box('glass',5.9,0,6.07,4.58,5.2,1.02)
for s in [-1,1]:
    for i in range(5):
        box('foam',3.64+1.13*i,2.61*s,6.06,.1,.13,1.05)
        box('foam',5.9+s*2.29,(i-2)*1.29,6.06,.13,.1,1.05)
box('trim',5.9,0,6.68,5.2,5.86,.21)
pipe('foam',(5,0,6.7),(5,0,9.34),.084)
pipe('foam',(5,-1.23,8.1),(5,1.23,8.1),.06)
pipe('lamp',(5,0,9.3),(5,0,9.5),.12)
for z,r,m in [(4.69,.84,'trim'),(5.83,.87,'red'),(6.12,.87,'hull')]:
    pipe(m,(-3,0,z),(-3,0,z+(1.14 if z<5 else .29)),r,20)
export('harbour_ferry')

# 鼓浪屿号，5层。吊灯沿螺旋递降，避开既有灯盘和净空。回廊镂空黄铜栏花。
for i in range(60):
    a = tau*i/60
    for r,z in [(3.8,19.04),(2.6,18.58),(1.46,18.13)]:
        def arc(t):
            return (10+r*cos(t),r*sin(t),z)
        pipe('brass',arc(a),arc(a+tau/60),.045)
        x,y,_ = arc(a)
        h = z-.48+.21*sin(3*a+r)
        pipe('brass',(x,y,19.38),(x,y,h),.012,5)
        pipe('lamp' if i%3 else 'trim',(x,y,h),(x,y,h+.34),.066,6)
for s in [-1,1]:
    for x in (-3,27):
        for z,h,r,m in [(14.1,.33,.54,'hull'),(14.43,.074,.51,'brass'),(16.85,.2,.48,'brass'),(19.22,.32,.6,'oak')]:
            pipe(m,(x,s*9,z),(x,s*9,z+h),r,24)
    for z in (17.04,18.22):
        box('brass',12,s*7.3,z,32,.19,.08)
    box('lamp',12,s*7.29,16.99,32,.12,.03)
    for i in range(40):
        x = -4+i*.8
        for t in (0,.8):
            pipe('teak',(x+t,s*7.26,17.23),(x+.4,s*7.26,18.15),.031)
    for y in (2.2,2.35):
        box('brass',-5,s*y,14.088,19,.05,.009)
export('harbour_atrium')

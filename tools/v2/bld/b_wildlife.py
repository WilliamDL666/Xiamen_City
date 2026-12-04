# 海上生物：海豚、海鸥、白鹭（生图建模 2026-12-05，总策划）→ assets/bld/wildlife.glb
# blender -b -P tools/v2/bld/b_wildlife.py [-- norender]
# 玩具风、低面数（游戏里一次几十只）；头朝 −Y（glTF +Z），原点：海豚在身体中心、鸟在身体中心（落脚时 v2/wildlife.js 往上抬腿长）
#   dolphin  灰背白肚、背鳍、胸鳍、尾鳍横着；身长 2.4 米（中华白海豚成年 2～2.5 米；厦门的白海豚其实是粉白色，这里做常见的灰色宽吻样子更好认）
#   gull     海鸥：白身、浅灰翅膀、黑翅尖、黄嘴；翼展 1.3 米；gull_wl / gull_wr 两只翅膀单独节点（绕身体纵轴扇动，原点在翅根）
#   egret    白鹭：全白、长脖子 S 形、黄嘴、黑长腿；翼展 1.0 米；egret_wl / egret_wr 同上；腿长 0.45（落脚时身体中心离地 0.55）
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib, bpy, bmesh
from mathutils import Vector, Matrix
V = Vector
reset()


def group(name, objs, origin=(0, 0, 0)):
    emp = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(emp); emp.location = origin
    for o in objs: o.name = f'{name}__{o.data.materials[0].name}'; o.parent = emp; o.location = V(o.location) - V(origin)
    return emp


def ellp(c, r, m, seg=14, paint=None, rot=None):
    bm = bmesh.new()
    M = Matrix.Translation(c) @ (rot or Matrix.Identity(4)) @ Matrix.Diagonal((r[0], r[1], r[2], 1))
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=max(6, seg // 2), radius=1, matrix=M)
    for f in bm.faces:
        mm = paint(f.calc_center_median()) if paint else m
        dst = bm_of(mm); dst.faces.new([dst.verts.new(v.co) for v in f.verts])
    bm.free()


def tri_fin(pts, m, th=.03):
    """一片鳍：三角形加厚度（沿 x）"""
    bm = bm_of(m); a = [bm.verts.new(V(p) + V((th, 0, 0))) for p in pts]; b = [bm.verts.new(V(p) - V((th, 0, 0))) for p in pts]
    bm.faces.new(a); bm.faces.new(b[::-1])
    for i in range(3): bm.faces.new((a[i], b[i], b[(i + 1) % 3], a[(i + 1) % 3]))


def flat_wing(pts, m, th=.015, z=0.0):
    bm = bm_of(m); a = [bm.verts.new(V((x, y, z + th))) for x, y in pts]; b = [bm.verts.new(V((x, y, z - th))) for x, y in pts]
    bm.faces.new(a); bm.faces.new(b[::-1]); n = len(pts)
    for i in range(n): bm.faces.new((a[i], b[i], b[(i + 1) % n], a[(i + 1) % n]))


def objs_now():
    build(0.0); return [o for o in bpy.data.objects if o.type == 'MESH' and o.parent is None]


# ---------------- 海豚 ----------------
GR = mat('wl_dolphin_back', '#7d8a96', .5); BE = mat('wl_dolphin_belly', '#dfe3e6', .55); EYE = mat('wl_eye', '#1d1d1f', .3)
ellp((0, 0, 0), (.3, 1.05, .3), GR, 18, paint=lambda c: BE if c.z < -.08 else GR)          # 身子（纺锤）
ellp((0, -1.12, -.04), (.09, .22, .08), GR, 10, paint=lambda c: BE if c.z < -.07 else GR)   # 嘴（吻突）
ellp((0, .95, .02), (.12, .35, .12), GR, 10)                                                  # 尾柄
tri_fin([(0, -.05, .25), (0, .35, .26), (0, .3, .62)], GR)                                    # 背鳍（往后勾）
for s in (-1, 1):
    tri_fin([(s * .22, -.45, -.12), (s * .22, -.15, -.15), (s * .55, -.05, -.3)], GR)        # 胸鳍
    sph(s * .2, -.82, .06, .03, EYE, 6)
bm = bm_of(GR)                                                                                 # 尾鳍（横的）
vs = [bm.verts.new(V(p)) for p in ((0, 1.2, .03), (.42, 1.48, .02), (.12, 1.3, .03), (0, 1.36, .03), (-.12, 1.3, .03), (-.42, 1.48, .02))]
bm.faces.new(vs); vs2 = [bm.verts.new(V(p) - V((0, 0, .05))) for p in ((0, 1.2, .03), (.42, 1.48, .02), (.12, 1.3, .03), (0, 1.36, .03), (-.12, 1.3, .03), (-.42, 1.48, .02))]; bm.faces.new(vs2[::-1])
group('dolphin', objs_now())


# ---------------- 鸟（海鸥、白鹭）----------------
def bird(name, body_c, wing_c, tip_c, beak_c, span, neck_long=False, legs=False):
    B = mat(f'wl_{name}_body', body_c, .6); W = mat(f'wl_{name}_wing', wing_c, .6); T = mat(f'wl_{name}_tip', tip_c, .6); K = mat(f'wl_{name}_beak', beak_c, .5); E = mat('wl_eye', '#1d1d1f', .3)
    L = mat('wl_leg', '#2b2d31', .6)
    ellp((0, 0, 0), (.09, .24, .09), B, 12)                                                    # 身子
    if neck_long:                                                                              # 白鹭：S 形长脖子 + 小头 + 长嘴
        for k, (y, z) in enumerate(((-.2, .06), (-.27, .14), (-.3, .23), (-.33, .3))): ellp((0, y, z), (.035, .045, .05), B, 8)
        ellp((0, -.37, .33), (.045, .06, .045), B, 10); cyl(0, -.42, .33, .012, .16, K, 6, axis='Y', r2=.002)
        for s in (-1, 1): sph(s * .03, -.39, .345, .008, E, 6)
    else:                                                                                      # 海鸥：圆头 + 短粗黄嘴
        ellp((0, -.22, .07), (.07, .08, .07), B, 10); cyl(0, -.29, .06, .016, .08, K, 6, axis='Y', r2=.006)
        for s in (-1, 1): sph(s * .05, -.25, .09, .01, E, 6)
    tri_fin([(0, .18, .0), (0, .4, .03), (0, .36, -.03)], W if not neck_long else B, .04)    # 尾巴（扁的，借三角）
    if legs:
        for s in (-1, 1):
            cyl(s * .03, .02, -.5, .008, .45, L, 6)
            for dx in (-.025, 0, .025): bar((s * .03, .02, -.5), (s * .03 + dx, -.06, -.5), .008, .008, L)   # 三根脚趾
    body = objs_now()
    g = group(name, body)
    half = span / 2
    for s, side in ((1, 'wl'), (-1, 'wr')):                                                    # +X 是鸟的左边
        pts = [(s * .05, -.08), (s * half * .55, -.1), (s * half, .02), (s * half * .92, .1), (s * half * .5, .1), (s * .05, .1)]
        flat_wing(pts, W)
        tip = [(s * half * .7, -.06), (s * half, .02), (s * half * .92, .1), (s * half * .72, .09)]
        flat_wing(tip, T, z=.001)
        w = group(f'{name}_{side}', objs_now(), origin=(s * .05, 0, 0)); w.parent = g; w.location = (s * .05, 0, .03)
    return g


bird('gull', '#f6f6f2', '#b3b9bf', '#2b2d31', '#e8b33a', 1.3)
bird('egret', '#fbfbf8', '#f4f4f0', '#f4f4f0', '#e0b030', 1.0, neck_long=True, legs=True)
n = tri_count(); fp = export('wildlife')
print('EXPORTED wildlife', n, fp, flush=True)
if 'norender' not in ARGS:
    sc = bpy.context.scene
    for nm, x in (('dolphin', -2.2), ('gull', 0), ('egret', 1.6)): bpy.data.objects[nm].location.x += x
    render('wildlife', views=('front',), dist=8, elev=25, res=(1200, 600))

# 家里的猫：圆滚滚的橘白猫（生图建模 2026-12-05，总策划第三期：宠物猫；照 GPT 交的猫图 raw/ui_1203/life/cat/）
# blender -b -P tools/v2/bld/b_cat.py [-- norender]   → assets/bld/cat.glb（带骨骼和动作）+ docs/img/猫/动作_blender.png
# 样子照猫图：大圆头、圆身子；橘色背、深橘条纹（背上一道道、额头三道、尾巴一圈圈）；肚子、胸口、四条腿、口鼻奶白；耳朵里粉色；黑豆眼带一点高光、白胡子
# 尺寸：身长约 0.42 米（不算尾巴）、站着头顶约 0.4 米、坐着约 0.42 米（玩具比例：头比真猫大一圈）
# 骨骼（刚性蒙皮：每块零件整块跟一根骨头）：root → body → hips（后半身、后腿、尾巴 3 节）/ chest（前半身、前腿、neck → head → eyes）
# 动作（glTF animations，名字就是 v2/cat.js 里 play() 的名字）：
#   idle 站着（眨眼、尾巴慢摆）  walk 走  run 跑  sit 坐  lie 趴  sleep 睡（蜷成一团、闭眼、呼吸）
#   eat 吃（低头）  play 玩（坐着挥爪）  rub 蹭腿（侧头蹭、尾巴竖起）  jump 跳上家具（原地动作：蹲 → 起跳 0.35 秒 → 落地 0.68 秒 → 站好 0.9 秒；位移由 cat.js 做）
# 坐标：Blender 里猫头朝 −Y（glTF +Z），+X 是猫的左边；原点 = 身子正下方地面
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib, bpy, bmesh
from mathutils import Vector, Matrix, Euler, Quaternion
V = Vector
reset()
OR = mat('cat_orange', '#e8913a', .78); DS = mat('cat_stripe', '#c4612a', .78); CR = mat('cat_cream', '#f3e7d3', .8)
PK = mat('cat_pink', '#e7a19d', .6); EY = mat('cat_eye', '#2a1d17', .25); WT = mat('cat_white', '#fbf8f2', .4)
FPS = 30

# ---------------- 骨骼 ----------------
BONES = [  # 名字、头、尾、父骨
    ('root', (0, 0, 0), (0, 0, .08), None),
    ('body', (0, 0, .17), (0, -.06, .17), 'root'),
    ('hips', (0, 0, .17), (0, .1, .17), 'body'),
    ('chest', (0, 0, .17), (0, -.1, .17), 'body'),
    ('neck', (0, -.1, .2), (0, -.13, .25), 'chest'),
    ('head', (0, -.13, .25), (0, -.15, .36), 'neck'),
    ('eyes', (0, -.24, .305), (0, -.27, .305), 'head'),
    ('tail1', (0, .15, .17), (0, .21, .23), 'hips'),
    ('tail2', (0, .21, .23), (0, .245, .31), 'tail1'),
    ('tail3', (0, .245, .31), (0, .25, .40), 'tail2'),
]
for s, k in ((1, 'l'), (-1, 'r')):
    BONES += [(f'f{k}_up', (s * .06, -.08, .14), (s * .06, -.08, .07), 'chest'), (f'f{k}_lo', (s * .06, -.08, .07), (s * .06, -.085, 0), f'f{k}_up'),
              (f'b{k}_up', (s * .065, .08, .14), (s * .065, .085, .07), 'hips'), (f'b{k}_lo', (s * .065, .085, .07), (s * .065, .08, 0), f'b{k}_up')]

# ---------------- 零件：每块按面心上色，整块挂一根骨头 ----------------
PARTS = {}


def put(src, bone, paint):
    for f in src.faces:
        m = paint(f.calc_center_median()) if callable(paint) else paint
        dst = PARTS.setdefault((m.name, bone), (m, bmesh.new()))[1]
        dst.faces.new([dst.verts.new(v.co) for v in f.verts])
    src.free()


def ell(c, r, bone, paint, seg=20, rot=None, vseg=None):
    bm = bmesh.new()
    M = Matrix.Translation(c) @ (rot or Matrix.Identity(4)) @ Matrix.Diagonal((r[0], r[1], r[2], 1))
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=vseg or max(6, seg // 2), radius=1, matrix=M)
    put(bm, bone, paint)


def ellY(c, r, bone, paint, seg=24, vseg=28):
    """两极沿 Y（前后）的椭球：一圈圈纬线垂直于身子，条纹按 y 分就是整圈整圈的，边缘不锯齿"""
    ell(c, (r[0], r[2], r[1]), bone, paint, seg, Matrix.Rotation(math.pi / 2, 4, 'X'), vseg)


def ellX(c, r, bone, paint, seg=24, vseg=36):
    """两极沿 X（左右）的椭球：额头竖条纹按 x 分"""
    ell(c, (r[2], r[1], r[0]), bone, paint, seg, Matrix.Rotation(math.pi / 2, 4, 'Y'), vseg)


def cone(base, r, h, bone, m, tx=0.0, ty=0.0, sy=.55, seg=12, r2=.1):
    bm = bmesh.new()
    M = Matrix.Translation(base) @ Matrix.Rotation(ty, 4, 'Y') @ Matrix.Rotation(tx, 4, 'X') @ Matrix.Diagonal((1, sy, 1, 1)) @ Matrix.Translation((0, 0, h / 2))
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r * r2, depth=h, matrix=M)
    put(bm, bone, m)


def rod(p, q, w, bone, m, seg=5):
    p, q = V(p), V(q); d = q - p
    bm = bmesh.new()
    M = Matrix.Translation((p + q) / 2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=w, radius2=w * .6, depth=d.length, matrix=M)
    put(bm, bone, m)


def band(v, step, width, off=0.0):
    return ((v - off) % step) < width


# 身子：后半（hips）+ 前半（chest）两个椭球，肚子奶白、背上一道道深橘条纹（横着绕过背）
def body_paint(zc, r):
    def p(c):
        if c.z < zc - .25 * r: return CR
        if c.z > zc + .05 * r and band(c.y, .055, .024, .01): return DS
        return OR
    return p


ellY((0, .05, .155), (.122, .125, .115), 'hips', body_paint(.155, .115))
ellY((0, -.05, .16), (.12, .115, .118), 'chest', body_paint(.16, .118))
ell((0, -.115, .135), (.08, .05, .085), 'chest', CR, 16)                                   # 胸口奶白
for s, k in ((1, 'l'), (-1, 'r')):
    # 后腿：大腿（橘色、上面两道条纹）+ 奶白小腿 + 脚掌
    ellY((s * .075, .075, .115), (.05, .075, .075), f'b{k}_up', lambda c: DS if c.z > .13 and band(c.y, .045, .016) else OR, 16, 18)
    ell((s * .065, .082, .045), (.032, .034, .05), f'b{k}_lo', CR, 12)
    ell((s * .065, .07, .02), (.036, .048, .022), f'b{k}_lo', CR, 12)
    # 前腿：奶白，上臂外侧一点橘
    ell((s * .06, -.08, .11), (.036, .036, .05), f'f{k}_up', lambda c, s=s: OR if c.z > .12 and c.x * s > .07 else CR, 12)
    ell((s * .06, -.083, .045), (.032, .032, .05), f'f{k}_lo', CR, 12)
    ell((s * .06, -.1, .02), (.036, .046, .022), f'f{k}_lo', CR, 12)
    # 耳朵：橘色外耳 + 粉色内耳（往外斜、稍往后仰）
    cone((s * .062, -.135, .355), .042, .07, 'head', OR, tx=math.radians(8), ty=math.radians(s * 22))
    cone((s * .06, -.147, .358), .027, .05, 'head', PK, tx=math.radians(8), ty=math.radians(s * 22), sy=.3)
    # 眼睛（eyes 骨：睡觉、眨眼时压扁）+ 高光
    ell((s * .046, -.237, .305), (.017, .01, .019), 'eyes', EY, 12)
    ell((s * .041, -.246, .311), (.005, .004, .005), 'eyes', WT, 6)
    # 脸颊奶白（口鼻两团）
    ell((s * .024, -.232, .268), (.034, .026, .026), 'head', CR, 12)
    # 胡子：每边三根
    for dz, ex in ((.006, .118), (-.004, .122), (-.014, .114)):
        rod((s * .045, -.247, .27 + dz), (s * ex, -.235, .27 + dz + (dz * 1.6)), .0022, 'head', WT)


# 头：宽圆头，额头三道竖条纹，下半脸奶白
def head_paint(c):
    if c.y < -.2 and c.z < .272: return CR
    if c.z > .31 and c.y < -.12 and abs(c.x) < .05 and (abs(c.x) < .007 or .018 < abs(c.x) < .03): return DS
    return OR


ellX((0, -.155, .29), (.118, .098, .096), 'head', head_paint)
ell((0, -.238, .262), (.03, .02, .02), 'head', CR, 10)                                     # 下巴
ell((0, -.256, .285), (.011, .007, .008), 'head', PK, 8)                                   # 鼻头
# 尾巴：每节 3 个球，橘 / 深橘一圈圈，越往尖越细
tail_pts = [V((0, .15, .17)), V((0, .21, .23)), V((0, .245, .31)), V((0, .25, .40))]
k = 0
for i, bn in enumerate(('tail1', 'tail2', 'tail3')):
    a, b = tail_pts[i], tail_pts[i + 1]
    for j in range(3):
        u = (j + .5) / 3; r = .036 - (i * 3 + j) * .0018
        ell(a.lerp(b, u), (r, r, r * 1.25), bn, DS if k % 2 else OR, 12, rot=(b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()); k += 1

# ---------------- 骨骼物体 + 蒙皮 ----------------
ad = bpy.data.armatures.new('cat_rig'); arm = bpy.data.objects.new('cat', ad); bpy.context.scene.collection.objects.link(arm)
bpy.context.view_layer.objects.active = arm; arm.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
for n, h, t, p in BONES:
    eb = ad.edit_bones.new(n); eb.head, eb.tail, eb.roll = h, t, 0
    if p: eb.parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
by_mat = {}
for (mn, bone), (m, bm) in PARTS.items():
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    for f in bm.faces: f.smooth = True
    me = bpy.data.meshes.new(f'{mn}_{bone}'); bm.to_mesh(me); bm.free(); me.materials.append(m)
    ob = bpy.data.objects.new(f'{mn}_{bone}', me); bpy.context.scene.collection.objects.link(ob)
    ob.vertex_groups.new(name=bone).add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    by_mat.setdefault(mn, []).append(ob)
for mn, obs in by_mat.items():
    with bpy.context.temp_override(active_object=obs[0], selected_editable_objects=obs, selected_objects=obs, object=obs[0]):
        bpy.ops.object.join()
    o = obs[0]; o.name = 'cat__' + mn; o.parent = arm
    md = o.modifiers.new('arm', 'ARMATURE'); md.object = arm

# ---------------- 动作 ----------------
pb = arm.pose.bones
for b in pb: b.rotation_mode = 'QUATERNION'
BQ = {b.name: b.matrix_local.to_quaternion() for b in ad.bones}
PREV = {}


def set_pose(P):
    """P: {骨名: {r: (x, y, z) 度（绕世界轴，相对父骨）, loc: (x, y, z) 米, s: (x, y, z) 世界轴缩放}}"""
    for b in pb: b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0); b.scale = (1, 1, 1)
    for n, d in P.items():
        B = BQ[n]; Bi = B.inverted()
        if 'r' in d:
            q = Bi @ Euler([math.radians(a) for a in d['r']], 'XYZ').to_quaternion() @ B
            if n in PREV and PREV[n].dot(q) < 0: q.negate()
            pb[n].rotation_quaternion = q
        if 'loc' in d: pb[n].location = Bi @ V(d['loc'])
        if 's' in d:
            M = B.to_matrix(); s = d['s']
            pb[n].scale = [sum(abs(M[j][i]) * s[j] for j in range(3)) for i in range(3)]
    for b in pb: PREV[b.name] = b.rotation_quaternion.copy()


def action(name, keys):
    """keys: [(帧, 姿势)]；推进一条 NLA 轨道（导出时每条是一个 glTF 动画）"""
    a = bpy.data.actions.new(name); a.use_fake_user = True
    arm.animation_data_create(); arm.animation_data.action = a; PREV.clear()
    for f, P in keys:
        set_pose(P)
        for b in pb:
            b.keyframe_insert('rotation_quaternion', frame=f); b.keyframe_insert('location', frame=f); b.keyframe_insert('scale', frame=f)
    tr = arm.animation_data.nla_tracks.new(); tr.name = name; tr.strips.new(name, int(keys[0][0]), a); tr.mute = True
    arm.animation_data.action = None
    return a


def merge(*ps):
    out = {}
    for p in ps:
        for n, d in p.items():
            o = out.setdefault(n, {})
            for k2, v in d.items():
                o[k2] = tuple(x + y for x, y in zip(o[k2], v)) if (k2 in o and k2 != 's') else v
    return out


def cyc(n_frames, n_keys, fn):
    return [(n_frames * i / n_keys, fn(2 * math.pi * i / n_keys)) for i in range(n_keys + 1)]


sin, cos = math.sin, math.cos
TAIL_UP = {'tail1': {'r': (0, 0, 0)}}
# 坐、趴、睡的底姿势
SIT = {'root': {'loc': (0, 0, -.045)}, 'body': {'r': (-32, 0, 0)}, 'neck': {'r': (24, 0, 0)}, 'head': {'r': (8, 0, 0)},
       'fl_up': {'r': (32, 0, 0)}, 'fr_up': {'r': (32, 0, 0)}, 'bl_up': {'r': (-48, 0, 0)}, 'br_up': {'r': (-48, 0, 0)},
       'bl_lo': {'r': (-30, 0, 0)}, 'br_lo': {'r': (-30, 0, 0)}, 'tail1': {'r': (-62, 0, 0)}, 'tail2': {'r': (0, -70, 0)}, 'tail3': {'r': (0, -80, 0)}}
LIE = {'root': {'loc': (0, 0, -.09)}, 'neck': {'r': (-8, 0, 0)}, 'fl_up': {'r': (-72, 0, 0)}, 'fr_up': {'r': (-72, 0, 0)}, 'fl_lo': {'r': (-8, 0, 0)}, 'fr_lo': {'r': (-8, 0, 0)},
       'bl_up': {'r': (-80, 0, 0)}, 'br_up': {'r': (-80, 0, 0)}, 'bl_lo': {'r': (150, 0, 0)}, 'br_lo': {'r': (150, 0, 0)},
       'tail1': {'r': (-95, 0, 0)}, 'tail2': {'r': (0, -70, 0)}, 'tail3': {'r': (0, -75, 0)}}
SLEEP = {'root': {'loc': (0, 0, -.1)}, 'chest': {'r': (0, 0, -40)}, 'hips': {'r': (0, 0, 40)}, 'neck': {'r': (30, 0, -35)}, 'head': {'r': (12, 14, -25)},
         'fl_up': {'r': (-70, 0, 0)}, 'fr_up': {'r': (-70, 0, 0)}, 'fl_lo': {'r': (95, 0, 0)}, 'fr_lo': {'r': (95, 0, 0)},
         'bl_up': {'r': (-80, 0, 0)}, 'br_up': {'r': (-80, 0, 0)}, 'bl_lo': {'r': (150, 0, 0)}, 'br_lo': {'r': (150, 0, 0)},
         'tail1': {'r': (-92, 0, 0)}, 'tail2': {'r': (0, -75, 0)}, 'tail3': {'r': (0, -70, 0)}, 'eyes': {'s': (1, 1, .12)}}
CROUCH = {'root': {'loc': (0, 0, -.035)}, 'bl_up': {'r': (-30, 0, 0)}, 'br_up': {'r': (-30, 0, 0)}, 'bl_lo': {'r': (55, 0, 0)}, 'br_lo': {'r': (55, 0, 0)},
          'fl_up': {'r': (-12, 0, 0)}, 'fr_up': {'r': (-12, 0, 0)}, 'fl_lo': {'r': (25, 0, 0)}, 'fr_lo': {'r': (25, 0, 0)}}


def legs(p, A, lift, pairs):
    out = {}
    for leg, ph in pairs.items():
        q = p + ph
        out[leg + '_up'] = {'r': (A * sin(q), 0, 0)}
        out[leg + '_lo'] = {'r': (lift * max(0, -cos(q)), 0, 0)}
    return out


# idle：站着，尾巴慢摆，90 帧（3 秒）里眨一次眼
idle = []
for i in range(13):
    f = i * 7.5; p = 2 * math.pi * i / 12
    P = {'tail1': {'r': (0, 0, 8 * sin(p))}, 'tail2': {'r': (0, 0, 10 * sin(p - .8))}, 'tail3': {'r': (6, 0, 12 * sin(p - 1.6))}, 'body': {'s': (1 + .015 * sin(2 * p), 1, 1 + .015 * sin(2 * p))}}
    idle.append((f, P))
idle = sorted(idle + [(60, {'eyes': {'s': (1, 1, 1)}}), (62, {'eyes': {'s': (1, 1, .1)}}), (64, {'eyes': {'s': (1, 1, 1)}})], key=lambda k: k[0])
# 眨眼那几帧要带上尾巴的姿势：取前后插值太麻烦，直接按 60/62/64 帧时的尾巴角算
fix = []
for f, P in idle:
    p = 2 * math.pi * f / 90
    base = {'tail1': {'r': (0, 0, 8 * sin(p))}, 'tail2': {'r': (0, 0, 10 * sin(p - .8))}, 'tail3': {'r': (6, 0, 12 * sin(p - 1.6))}, 'body': {'s': (1 + .015 * sin(2 * p), 1, 1 + .015 * sin(2 * p))}}
    base.update({k2: v for k2, v in P.items() if k2 == 'eyes'}); fix.append((f, base))
action('idle', fix)
# walk：对角步（左前 + 右后同相），1 秒一步周期
WALK_PH = {'fl': 0, 'br': 0, 'fr': math.pi, 'bl': math.pi}
action('walk', cyc(30, 12, lambda p: merge(legs(p, 24, 38, WALK_PH), {'root': {'loc': (0, 0, .006 * cos(2 * p))}, 'chest': {'r': (0, 3 * sin(p), 4 * sin(p))}, 'hips': {'r': (0, -3 * sin(p), -4 * sin(p))},
                                                                     'neck': {'r': (2 * cos(2 * p), 0, -3 * sin(p))}, 'tail1': {'r': (-15, 0, 10 * sin(p))}, 'tail2': {'r': (0, 0, 12 * sin(p - .8))}, 'tail3': {'r': (8, 0, 14 * sin(p - 1.6))}})))
# run：跑（前两腿一起、后两腿一起，脊背一弓一伸），0.5 秒一周期
RUN_PH = {'fl': 0, 'fr': .35, 'bl': math.pi, 'br': math.pi + .35}
action('run', cyc(15, 12, lambda p: merge(legs(p, 46, 60, RUN_PH), {'root': {'loc': (0, 0, .018 * max(0, sin(p)) - .01)}, 'chest': {'r': (10 * sin(p), 0, 0)}, 'hips': {'r': (-10 * sin(p), 0, 0)},
                                                                    'neck': {'r': (-6 * sin(p), 0, 0)}, 'tail1': {'r': (-55 + 8 * sin(p), 0, 0)}, 'tail2': {'r': (-10 * sin(p - 1), 0, 0)}})))
# sit：坐着，尾巴绕到身边，呼吸 + 尾尖慢摆
action('sit', cyc(90, 6, lambda p: merge(SIT, {'body': {'s': (1 + .015 * sin(p), 1, 1 + .015 * sin(p))}, 'tail3': {'r': (0, 10 * sin(p), 0)}})))
# lie：趴着（前爪往前伸、后腿收在身子下面）
action('lie', cyc(90, 6, lambda p: merge(LIE, {'body': {'s': (1 + .018 * sin(p), 1, 1 + .018 * sin(p))}, 'tail3': {'r': (0, 14 * sin(p), 0)}, 'head': {'r': (0, 0, 6 * sin(p * .5))}})))
# sleep：蜷成一团、闭眼、慢慢呼吸
action('sleep', cyc(105, 6, lambda p: merge(SLEEP, {'body': {'s': (1 + .03 * sin(p), 1, 1 + .03 * sin(p))}})))
# eat：低头吃碗里的（蹲一点，头一点一点）
action('eat', cyc(30, 8, lambda p: merge(CROUCH, {'neck': {'r': (52, 0, 0)}, 'head': {'r': (22 + 7 * max(0, sin(2 * p)), 0, 0)}, 'tail1': {'r': (-70, 0, 0)}, 'tail2': {'r': (0, -35, 0)}, 'tail3': {'r': (0, -30 + 12 * sin(p), 0)}})))
# play：坐着左右轮流挥爪，头跟着歪，1.2 秒一周期
PLAY_K = []
for f, swat_r, swat_l, tilt in ((0, 0, 0, 0), (9, 1, 0, 1), (14, .25, 0, .6), (18, 0, 0, 0), (27, 0, 1, -1), (32, 0, .25, -.6), (36, 0, 0, 0)):
    P = merge(SIT, {'fr_up': {'r': (-120 * swat_r, 0, -15 * swat_r)}, 'fr_lo': {'r': (45 * swat_r, 0, 0)}, 'fl_up': {'r': (-120 * swat_l, 0, 15 * swat_l)}, 'fl_lo': {'r': (45 * swat_l, 0, 0)},
                    'head': {'r': (-6 * abs(tilt), 16 * tilt, 0)}, 'tail3': {'r': (0, 25 * tilt, 0)}})
    PLAY_K.append((f, P))
action('play', PLAY_K)
# rub：侧头去蹭（脖子、头左右蹭，身子跟着歪），尾巴竖直、尖儿勾着
action('rub', cyc(48, 8, lambda p: {'neck': {'r': (8, 0, 24 * sin(p))}, 'head': {'r': (0, -22 * sin(p), 8 * sin(p))}, 'body': {'r': (0, -9 * sin(p), 0)},
                                     'tail1': {'r': (25, 0, 6 * sin(p))}, 'tail2': {'r': (10, 0, 0)}, 'tail3': {'r': (45, 0, 10 * sin(p))}}))
# jump：蹲（0～7）→ 蹬腿起跳（11）→ 空中伸展（17）→ 落地缓冲（22）→ 站好（27）
action('jump', [(0, {}), (7, merge(CROUCH, {'root': {'loc': (0, 0, -.02)}, 'body': {'r': (8, 0, 0)}, 'tail1': {'r': (-20, 0, 0)}})),
                (11, {'body': {'r': (-28, 0, 0)}, 'neck': {'r': (14, 0, 0)}, 'bl_up': {'r': (55, 0, 0)}, 'br_up': {'r': (55, 0, 0)}, 'bl_lo': {'r': (-10, 0, 0)}, 'br_lo': {'r': (-10, 0, 0)},
                      'fl_up': {'r': (-55, 0, 0)}, 'fr_up': {'r': (-55, 0, 0)}, 'tail1': {'r': (-60, 0, 0)}}),
                (17, {'body': {'r': (4, 0, 0)}, 'fl_up': {'r': (-45, 0, 0)}, 'fr_up': {'r': (-45, 0, 0)}, 'bl_up': {'r': (40, 0, 0)}, 'br_up': {'r': (40, 0, 0)}, 'tail1': {'r': (-50, 0, 0)}}),
                (22, merge(CROUCH, {'body': {'r': (10, 0, 0)}, 'tail1': {'r': (-30, 0, 0)}})), (27, {})])

# ---------------- 导出 ----------------
bpy.context.scene.render.fps = FPS
for o in bpy.data.objects: o.select_set(False)
n = tri_count()
fp = os.path.join(lib.OUT_GLB, 'cat.glb')
bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_apply=False, export_extras=True, export_yup=True, export_texcoords=False, export_normals=True,
                          use_selection=False, export_cameras=False, export_lights=False, export_skins=True, export_animations=True,
                          export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_anim_slide_to_zero=True, export_optimize_animation_size=False)
print('EXPORTED cat', n, fp, [a.name for a in bpy.data.actions], flush=True)

# ---------------- 动作总览（Blender 渲染，给自己对照用）----------------
if 'norender' not in ARGS:
    sc = bpy.context.scene
    try: sc.render.engine = 'BLENDER_EEVEE'
    except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
    sc.render.resolution_x = sc.render.resolution_y = 360; sc.render.film_transparent = False
    lib._world()
    sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.5; so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(45), 0, math.radians(-30)); sc.collection.objects.link(so)
    cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = .78; cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
    cam.location = (-.9, -.9, .55); cam.rotation_euler = (V((0, .03, .17)) - V(cam.location)).to_track_quat('-Z', 'Y').to_euler()
    shots = [('idle', 0), ('walk', 8), ('run', 4), ('sit', 0), ('lie', 0), ('sleep', 0), ('eat', 4), ('play', 9), ('rub', 12), ('jump', 11)]
    out = os.path.join(ROOT, 'docs', 'img', '猫'); os.makedirs(out, exist_ok=True)
    for nm, f in shots:
        arm.animation_data.action = bpy.data.actions[nm]
        for t in arm.animation_data.nla_tracks: t.mute = True
        sc.frame_set(int(f)); sc.render.filepath = os.path.join(out, f'_b_{nm}.png'); bpy.ops.render.render(write_still=True)
    print('RENDERED', flush=True)

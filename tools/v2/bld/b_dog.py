# 宠物狗：7 个品种，每种一个带骨骼动作的低模（地编 2026-12-11，宠物系统第二批）
# blender -b -P tools/v2/bld/b_dog.py [-- corgi shiba ... | norender]   → assets/bld/dog_<品种>.glb + docs/img/狗/_b_<品种>_<动作>.png（只渲第一种）
# 做法照 b_cat.py：椭球、圆锥拼零件，每块整块挂一根骨头（刚性蒙皮），按面心上色；骨骼名字、动作名字跟猫一样，v2/cat.js 直接能用：
#   root → body → hips（后半身、后腿、尾巴 3 节）/ chest（前半身、前腿、neck → head → eyes）
#   动作：idle（摇尾巴、眨眼） walk run sit lie sleep eat play（伏低邀玩） rub（围着人兴奋摇尾巴） jump；另加 bark（仰头叫）
# 品种：柯基（短腿长身子、大立耳、没尾巴）柴犬（立耳、卷尾、白脸颊）金毛（垂耳、蓬尾）哈士奇（灰白面具、蓝眼、立耳）
#       泰迪（小个子、卷毛、垂耳、毛球尾）边牧（黑白、半立耳、白领圈）中华田园犬（黄、立耳、卷尾）
# 坐标：狗头朝 −Y（glTF +Z），原点 = 身子正下方地面；玩具比例（头比真狗大一圈）
import os, sys, math
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import lib, bpy, bmesh
from mathutils import Vector, Matrix, Euler
V = Vector
FPS = 30
sin, cos = math.sin, math.cos

BREEDS = {
    'corgi':    dict(Hl=.075, bl=.50, g=1.08, hs=1.06, ml=.85, ear='up', es=1.35, tail='stub', main='#d98a3d', belly='#fbf3e6', pat='corgi', eye='#2a1d17'),
    'shiba':    dict(Hl=.19, bl=.34, g=.96, hs=1.0, ml=.82, ear='up', es=.95, tail='curl', main='#d4823e', belly='#f6ead6', pat='shiba', eye='#2a1d17'),
    'golden':   dict(Hl=.25, bl=.44, g=1.22, hs=1.12, ml=1.1, ear='flop', es=1.1, tail='bushy', main='#e1aa5c', belly='#efcc8e', pat='plain', eye='#3a2414', fluff=1),
    'husky':    dict(Hl=.24, bl=.38, g=1.05, hs=1.05, ml=1.0, ear='up', es=1.0, tail='bushy', main='#6b7078', belly='#f4f4f2', pat='husky', eye='#5fa8e8'),
    'teddy':    dict(Hl=.15, bl=.26, g=.92, hs=.98, ml=.75, ear='flop', es=.95, tail='pom', main='#9c6238', belly='#a86c40', pat='plain', eye='#1e140e', fluff=2),
    'collie':   dict(Hl=.23, bl=.38, g=1.0, hs=1.0, ml=1.05, ear='semi', es=1.0, tail='bushy', main='#211e1e', belly='#f7f5f0', pat='collie', eye='#4a2c18', fluff=1),
    'tianyuan': dict(Hl=.22, bl=.38, g=.94, hs=.98, ml=1.25, ear='semi', es=1.0, tail='curl', main='#2b2420', belly='#c8843c', pat='blacktan', eye='#3a2414'),   # 黑黄（四眼铁包金）：脸长、半立耳
}


def build(name, B, render):
    reset()
    MA = mat('dog_main', B['main'], .8); BE = mat('dog_belly', B['belly'], .8); DK = mat('dog_dark', '#1c1816', .35)
    EY = mat('dog_eye', B['eye'], .2); WT = mat('dog_white', '#fbf8f2', .4); PK = mat('dog_pink', '#e58a8f', .5)
    Hl, h, g, hs, ml, es = B['Hl'], B['bl'] / 2, B['g'], B['hs'], B['ml'], B['es']
    R = .105 * g; Bz = Hl + R * .92; sx = R * .58
    Hc = V((0, -h * .82 - .075 * hs, Bz + .145 * hs)); rh = .085 * hs
    Mz = Hc + V((0, -(rh * .82 + .04 * ml), -.03 * hs)); tipY = Mz.y - .052 * ml
    PARTS = {}

    def put(src, bone, paint):
        for f in src.faces:
            c = f.calc_center_median(); m = paint(c) if callable(paint) else paint
            dst = PARTS.setdefault((m.name, bone), (m, bmesh.new()))[1]
            dst.faces.new([dst.verts.new(v.co) for v in f.verts])
        src.free()

    def ell(c, r, bone, paint, seg=18, rot=None, vseg=None):
        bm = bmesh.new(); M = Matrix.Translation(V(c)) @ (rot or Matrix.Identity(4)) @ Matrix.Diagonal((r[0], r[1], r[2], 1))
        bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=vseg or max(6, seg // 2), radius=1, matrix=M)
        if B.get('fluff') and paint in (MA, BE) or (B.get('fluff') and callable(paint)):   # 长毛 / 卷毛：表面按位置噪声鼓一点
            k = .006 * B['fluff']
            for v in bm.verts:
                n = (v.co - V(c)); L = n.length or 1; w = abs(sin(v.co.x * 157 + v.co.y * 211 + v.co.z * 97) * 43758.5) % 1
                v.co += n / L * k * (w if B['fluff'] < 2 else (.4 + 1.2 * w))
        put(bm, bone, paint)

    def ellY(c, r, bone, paint, seg=20, vseg=22):
        ell(c, (r[0], r[2], r[1]), bone, paint, seg, Matrix.Rotation(math.pi / 2, 4, 'X'), vseg)

    def cone(base, r, hgt, bone, m, tx=0.0, ty=0.0, sy=.55, seg=10, r2=.12):
        bm = bmesh.new(); M = Matrix.Translation(V(base)) @ Matrix.Rotation(ty, 4, 'Y') @ Matrix.Rotation(tx, 4, 'X') @ Matrix.Diagonal((1, sy, 1, 1)) @ Matrix.Translation((0, 0, hgt / 2))
        bmesh.ops.create_cone(bm, cap_ends=True, segments=seg, radius1=r, radius2=r * r2, depth=hgt, matrix=M); put(bm, bone, m)

    # ---- 花色：按部位和面心决定 main / belly ----
    pat = B['pat']
    def body_p(c):
        under = c.z < Bz - R * .45
        chest = c.y < -h * .55 and c.z < Bz + R * .2
        if pat in ('corgi', 'collie', 'husky', 'shiba', 'blacktan') and (under or chest): return BE
        if pat in ('tianyuan', 'plain') and under: return BE
        return MA
    def neck_p(c):
        if pat == 'collie': return BE
        if pat in ('corgi', 'husky', 'shiba', 'tianyuan', 'blacktan') and c.y < -h * .82 - .02 and c.z < Bz + .08: return BE
        return MA
    def head_p(c):
        d = c - Hc
        if pat == 'husky':   # 面具：脸下半、眉毛两点白，额头中间一道白
            if d.z < -.005 or (d.y < -rh * .55 and abs(d.x) < .02 and d.z < rh * .7) or (d.y < -rh * .6 and .022 < abs(d.x) < .045 and .03 < d.z < .05): return BE
        if pat == 'blacktan' and (d.z < -.02 and d.y < -rh * .3 or (d.y < -rh * .6 and .02 < abs(d.x) < .046 and .03 < d.z < .052)): return BE   # 黄脸颊、两个黄眉点（四眼）
        if pat in ('corgi', 'collie') and d.y < -rh * .4 and abs(d.x) < .016 * hs: return BE   # 额头白条
        if pat in ('corgi', 'collie', 'shiba') and d.z < -.02 and d.y < -rh * .3: return BE    # 脸颊、下巴
        if pat == 'tianyuan' and d.z < -.035 and d.y < -rh * .4: return BE
        return MA
    def muz_p(c):
        if pat in ('corgi', 'collie', 'husky', 'shiba', 'blacktan'): return BE
        if pat == 'tianyuan' and c.z < Mz.z: return BE
        return MA
    def leg_p(c):
        if pat in ('corgi', 'collie', 'husky', 'blacktan'): return BE if c.z < Hl * .55 else MA
        if pat in ('shiba', 'tianyuan'): return BE if c.z < Hl * .3 else MA
        return MA
    def tail_p(tip):
        return (lambda c: BE if (pat in ('collie',) and tip) or pat == 'husky' and c.z < Bz else MA)

    # ---- 身子 ----
    ellY((0, h * .42, Bz), (R * .98, h * .72, R * .95), 'hips', body_p)
    ellY((0, -h * .42, Bz + .005), (R * 1.02, h * .72, R), 'chest', body_p)
    ell((0, -h * .82 - .02, Bz + .07 * hs), (R * .62, R * .62, .085 * hs), 'neck', neck_p, 14, Matrix.Rotation(math.radians(-28), 4, 'X'))
    ell(Hc, (rh * .95, rh, rh * .92), 'head', head_p, 20)
    ellY(Mz, (.046 * hs, .058 * ml, .041 * hs), 'head', muz_p, 14, 12)
    ell((0, tipY + .006, Mz.z + .02 * hs), (.019 * hs, .014, .015 * hs), 'head', DK, 10)                        # 鼻头
    ell((0, Mz.y - .02 * ml, Mz.z - .036 * hs), (.018, .022, .006), 'head', PK, 8)                              # 舌头尖
    for s in (1, -1):
        e = Hc + V((s * .036 * hs, -rh * .84, .022 * hs))
        ell(e, (.015 * hs, .009, .016 * hs), 'eyes', EY, 10); ell(e + V((s * -.004, -.007, .005)), (.004, .003, .004), 'eyes', WT, 6)
        # 耳朵
        if B['ear'] == 'up':
            cone(Hc + V((s * .048 * hs, .005, rh * .72)), .03 * es * hs, .075 * es * hs, 'head', MA, tx=math.radians(-6), ty=math.radians(s * 16))
            cone(Hc + V((s * .048 * hs, -.004, rh * .74)), .018 * es * hs, .05 * es * hs, 'head', PK, tx=math.radians(-6), ty=math.radians(s * 16), sy=.3)
        elif B['ear'] == 'semi':
            cone(Hc + V((s * .05 * hs, .0, rh * .7)), .03 * hs, .045 * hs, 'head', MA, tx=math.radians(-8), ty=math.radians(s * 20))
            cone(Hc + V((s * .062 * hs, -.016, rh * .7 + .04 * hs)), .022 * hs, .035 * hs, 'head', MA, tx=math.radians(-75), ty=math.radians(s * 25))
        else:   # 垂耳：贴着脑袋两边挂下来
            ell(Hc + V((s * (rh * .9), .008, -.01)), (.016 * es, .036 * es, .062 * es), 'head', MA, 12, Matrix.Rotation(math.radians(s * -12), 4, 'Y'))
        # 腿
        for leg, y in (('f', -h * .72), ('b', h * .74)):
            k = f'{leg}{"l" if s > 0 else "r"}'
            th = 1.1 if leg == 'b' else 1.0
            ell((s * sx, y, Hl * .7), (.034 * g * th, .04 * g * th, Hl * .36 + .025), f'{k}_up', leg_p, 12)
            ell((s * sx, y, Hl * .32), (.029 * g, .031 * g, Hl * .3 + .012), f'{k}_lo', leg_p, 10)
            ell((s * sx, y - .012, .016), (.031 * g, .04 * g, .018), f'{k}_lo', leg_p, 10)
    # 尾巴
    t0 = V((0, h * 1.05, Bz + .04))
    if B['tail'] in ('bushy', 'straight'):
        pts = [t0, t0 + V((0, .07, .02)), t0 + V((0, .12, .0)), t0 + V((0, .16, -.04))] if B['tail'] == 'bushy' else [t0, t0 + V((0, .06, .05)), t0 + V((0, .1, .1)), t0 + V((0, .12, .16))]
        k = 0
        for i, bn in enumerate(('tail1', 'tail2', 'tail3')):
            a, b = pts[i], pts[i + 1]
            for j in range(3):
                u = (j + .5) / 3; r = (.038 if B['tail'] == 'bushy' else .022) * (1 - (i * 3 + j) * .05)
                ell(a.lerp(b, u), (r, r, r * 1.3), bn, tail_p(i == 2 and j == 2), 10, (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()); k += 1
    elif B['tail'] == 'curl':   # 卷尾：翻到背上一圈（刚性挂 tail1，摇的时候整圈一起晃）
        C = t0 + V((0, -.03, .07)); rr = .045
        for i in range(10):
            a = math.radians(-40 + i * 30)
            p = C + V((0, cos(a) * rr * .2 + sin(a) * -rr, cos(a) * rr))
            ell(p, (.024 - i * .0009,) * 3, 'tail1', MA if not (pat == 'shiba' and i > 6) else BE, 10)
    elif B['tail'] == 'pom':
        ell(t0 + V((0, .01, .03)), (.014, .014, .03), 'tail1', MA, 8); ell(t0 + V((0, .02, .075)), (.04, .04, .04), 'tail1', MA, 12)
    else:   # stub
        ell(t0 + V((0, -.005, -.005)), (.025, .02, .02), 'tail1', MA, 8)

    # ---- 骨骼 ----
    nb = V((0, -h * .82, Bz + .02)); hb = Hc + V((0, .03, -.06))
    BONES = [('root', (0, 0, 0), (0, 0, .08), None), ('body', (0, 0, Bz), (0, -.06, Bz), 'root'),
             ('hips', (0, 0, Bz), (0, h * .8, Bz), 'body'), ('chest', (0, 0, Bz), (0, -h * .8, Bz), 'body'),
             ('neck', tuple(nb), tuple(hb), 'chest'), ('head', tuple(hb), tuple(Hc + V((0, -.02, .09))), 'neck'),
             ('eyes', tuple(Hc + V((0, -rh * .84, .022 * hs))), tuple(Hc + V((0, -rh * .84 - .03, .022 * hs))), 'head'),
             ('tail1', tuple(t0), tuple(t0 + V((0, .05, .03))), 'hips'), ('tail2', tuple(t0 + V((0, .05, .02))), tuple(t0 + V((0, .1, .01))), 'tail1'),
             ('tail3', tuple(t0 + V((0, .1, .01))), tuple(t0 + V((0, .15, -.02))), 'tail2')]
    for s, k in ((1, 'l'), (-1, 'r')):
        BONES += [(f'f{k}_up', (s * sx, -h * .72, Hl + .01), (s * sx, -h * .72, Hl * .5), 'chest'), (f'f{k}_lo', (s * sx, -h * .72, Hl * .5), (s * sx, -h * .72, 0), f'f{k}_up'),
                  (f'b{k}_up', (s * sx, h * .74, Hl + .01), (s * sx, h * .74, Hl * .5), 'hips'), (f'b{k}_lo', (s * sx, h * .74, Hl * .5), (s * sx, h * .74, 0), f'b{k}_up')]
    ad = bpy.data.armatures.new('dog_rig'); arm = bpy.data.objects.new('dog', ad); bpy.context.scene.collection.objects.link(arm)
    bpy.context.view_layer.objects.active = arm; arm.select_set(True); bpy.ops.object.mode_set(mode='EDIT')
    for n, hd, tl, p in BONES:
        eb = ad.edit_bones.new(n); eb.head, eb.tail, eb.roll = hd, tl, 0
        if p: eb.parent = ad.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    by_mat = {}
    for (mn, bone), (m, bm) in PARTS.items():
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5); bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        for f in bm.faces: f.smooth = True
        me = bpy.data.meshes.new(f'{mn}_{bone}'); bm.to_mesh(me); bm.free(); me.materials.append(m)
        ob = bpy.data.objects.new(f'{mn}_{bone}', me); bpy.context.scene.collection.objects.link(ob)
        ob.vertex_groups.new(name=bone).add(list(range(len(me.vertices))), 1.0, 'REPLACE'); by_mat.setdefault(mn, []).append(ob)
    for mn, obs in by_mat.items():
        with bpy.context.temp_override(active_object=obs[0], selected_editable_objects=obs, selected_objects=obs, object=obs[0]):
            bpy.ops.object.join()
        o = obs[0]; o.name = 'dog__' + mn; o.parent = arm; md = o.modifiers.new('arm', 'ARMATURE'); md.object = arm

    # ---- 动作 ----
    pb = arm.pose.bones
    for b in pb: b.rotation_mode = 'QUATERNION'
    BQ = {b.name: b.matrix_local.to_quaternion() for b in ad.bones}; PREV = {}
    def set_pose(P):
        for b in pb: b.rotation_quaternion = (1, 0, 0, 0); b.location = (0, 0, 0); b.scale = (1, 1, 1)
        for n, d in P.items():
            Bq = BQ[n]; Bi = Bq.inverted()
            if 'r' in d:
                q = Bi @ Euler([math.radians(a) for a in d['r']], 'XYZ').to_quaternion() @ Bq
                if n in PREV and PREV[n].dot(q) < 0: q.negate()
                pb[n].rotation_quaternion = q
            if 'loc' in d: pb[n].location = Bi @ V(d['loc'])
            if 's' in d:
                M = Bq.to_matrix(); s_ = d['s']; pb[n].scale = [sum(abs(M[j][i]) * s_[j] for j in range(3)) for i in range(3)]
        for b in pb: PREV[b.name] = b.rotation_quaternion.copy()
    def action(nm, keys):
        a = bpy.data.actions.new(nm); a.use_fake_user = True; arm.animation_data_create(); arm.animation_data.action = a; PREV.clear()
        for f, P in keys:
            set_pose(P)
            for b in pb: b.keyframe_insert('rotation_quaternion', frame=f); b.keyframe_insert('location', frame=f); b.keyframe_insert('scale', frame=f)
        tr = arm.animation_data.nla_tracks.new(); tr.name = nm; tr.strips.new(nm, int(keys[0][0]), a); tr.mute = True; arm.animation_data.action = None
    def merge(*ps):
        out = {}
        for p in ps:
            for n, d in p.items():
                o = out.setdefault(n, {})
                for k2, v in d.items(): o[k2] = tuple(x + y for x, y in zip(o[k2], v)) if (k2 in o and k2 != 's') else v
        return out
    def cyc(nf, nk, fn): return [(nf * i / nk, fn(2 * math.pi * i / nk)) for i in range(nk + 1)]
    def legs(p, A, lift, pairs):
        out = {}
        for leg, ph in pairs.items():
            q = p + ph; out[leg + '_up'] = {'r': (A * sin(q), 0, 0)}; out[leg + '_lo'] = {'r': (lift * max(0, -cos(q)), 0, 0)}
        return out
    curl = B['tail'] in ('curl', 'pom', 'stub')
    WAG = lambda a, p: {'tail1': {'r': (0 if curl else -20, 0, a * sin(p))}, 'tail2': {'r': (0, 0, a * .6 * sin(p - .7))}, 'tail3': {'r': (0, 0, a * .5 * sin(p - 1.4))}}
    dz = Hl / .2   # 腿越短，坐下趴下降得越少
    # 坐：后腿折起来、屁股着地，前腿撑直
    SIT = {'root': {'loc': (0, -h * .25, -R * .35 - Hl * .32)}, 'body': {'r': (-30, 0, 0)}, 'neck': {'r': (22, 0, 0)}, 'head': {'r': (10, 0, 0)},
           'fl_up': {'r': (30, 0, 0)}, 'fr_up': {'r': (30, 0, 0)}, 'bl_up': {'r': (-60, 0, 0)}, 'br_up': {'r': (-60, 0, 0)}, 'bl_lo': {'r': (100, 0, 0)}, 'br_lo': {'r': (100, 0, 0)},
           'tail1': {'r': (-40 if not curl else 0, 0, 0)}}
    LIE = {'root': {'loc': (0, 0, -Hl * .78 - .01)}, 'neck': {'r': (-5, 0, 0)}, 'fl_up': {'r': (-80, 0, 0)}, 'fr_up': {'r': (-80, 0, 0)}, 'fl_lo': {'r': (-5, 0, 0)}, 'fr_lo': {'r': (-5, 0, 0)},
           'bl_up': {'r': (-80, 0, 18)}, 'br_up': {'r': (-80, 0, -18)}, 'bl_lo': {'r': (150, 0, 0)}, 'br_lo': {'r': (150, 0, 0)}, 'tail1': {'r': (-70 if not curl else 0, 0, 20)}}
    SLEEP = merge(LIE, {'root': {'loc': (0, 0, -.012)}, 'chest': {'r': (0, 0, -20)}, 'hips': {'r': (0, 0, 20)}, 'neck': {'r': (28, 0, -30)}, 'head': {'r': (10, 0, -20)}, 'eyes': {'s': (1, 1, .12)}})
    CROUCH = {'root': {'loc': (0, 0, -.03 * dz)}, 'bl_up': {'r': (-25, 0, 0)}, 'br_up': {'r': (-25, 0, 0)}, 'bl_lo': {'r': (45, 0, 0)}, 'br_lo': {'r': (45, 0, 0)},
              'fl_up': {'r': (-15, 0, 0)}, 'fr_up': {'r': (-15, 0, 0)}, 'fl_lo': {'r': (25, 0, 0)}, 'fr_lo': {'r': (25, 0, 0)}}
    # idle：摇尾巴、喘气（身子一鼓一鼓）、90 帧里眨一次眼
    idle = []
    for i in range(13):
        f = i * 7.5; p = 2 * math.pi * i / 12
        P = merge(WAG(22, 2 * p), {'body': {'s': (1 + .02 * sin(4 * p), 1, 1 + .02 * sin(4 * p))}, 'head': {'r': (0, 0, 5 * sin(p))}})
        if f in (60.0,): P['eyes'] = {'s': (1, 1, .1)}
        idle.append((f, P))
    action('idle', idle)
    WALK_PH = {'fl': 0, 'br': 0, 'fr': math.pi, 'bl': math.pi}
    action('walk', cyc(24, 12, lambda p: merge(legs(p, 26, 40, WALK_PH), WAG(18, 2 * p), {'root': {'loc': (0, 0, .006 * cos(2 * p))}, 'chest': {'r': (0, 3 * sin(p), 3 * sin(p))}, 'hips': {'r': (0, -3 * sin(p), -3 * sin(p))}, 'neck': {'r': (3 * cos(2 * p), 0, 0)}})))
    RUN_PH = {'fl': 0, 'fr': .4, 'bl': math.pi, 'br': math.pi + .4}
    action('run', cyc(14, 12, lambda p: merge(legs(p, 50, 65, RUN_PH), {'root': {'loc': (0, 0, .025 * dz * max(0, sin(p)) - .008)}, 'chest': {'r': (12 * sin(p), 0, 0)}, 'hips': {'r': (-12 * sin(p), 0, 0)},
                                                                     'neck': {'r': (-8 * sin(p), 0, 0)}, 'tail1': {'r': (-30 if not curl else 0, 0, 10 * sin(p))}})))
    action('sit', cyc(90, 6, lambda p: merge(SIT, WAG(12, p * 2), {'body': {'s': (1 + .02 * sin(2 * p), 1, 1 + .02 * sin(2 * p))}})))
    action('lie', cyc(90, 6, lambda p: merge(LIE, {'body': {'s': (1 + .02 * sin(p), 1, 1 + .02 * sin(p))}, 'head': {'r': (0, 0, 6 * sin(p * .5))}})))
    action('sleep', cyc(105, 6, lambda p: merge(SLEEP, {'body': {'s': (1 + .03 * sin(p), 1, 1 + .03 * sin(p))}})))
    action('eat', cyc(30, 8, lambda p: merge(CROUCH, WAG(15, 2 * p), {'neck': {'r': (55, 0, 0)}, 'head': {'r': (25 + 8 * max(0, sin(2 * p)), 0, 0)}})))
    # play：伏低邀玩（前腿趴下、屁股撅起、尾巴快摇），中间往旁边跳一下
    BOW = {'root': {'loc': (0, -.02, -Hl * .35)}, 'body': {'r': (14, 0, 0)}, 'neck': {'r': (-20, 0, 0)}, 'fl_up': {'r': (-75, 0, 0)}, 'fr_up': {'r': (-75, 0, 0)}, 'fl_lo': {'r': (-10, 0, 0)}, 'fr_lo': {'r': (-10, 0, 0)},
           'bl_up': {'r': (-14, 0, 0)}, 'br_up': {'r': (-14, 0, 0)}}
    action('play', cyc(36, 12, lambda p: merge(BOW, WAG(35, 3 * p), {'head': {'r': (0, 14 * sin(p), 0)}, 'root': {'loc': (0, 0, .015 * max(0, sin(2 * p)))}})))
    # rub：围着人转、蹦跶、尾巴摇得飞快、歪头
    action('rub', cyc(24, 12, lambda p: merge(WAG(40, 4 * p), {'root': {'loc': (0, 0, .02 * dz * max(0, sin(2 * p)))}, 'chest': {'r': (-8 * max(0, sin(2 * p)), 0, 0)}, 'head': {'r': (0, 12 * sin(p), 0)}, 'body': {'r': (0, 0, 8 * sin(2 * p))},
                                                     'fl_up': {'r': (-25 * max(0, sin(2 * p)), 0, 0)}, 'fr_up': {'r': (-25 * max(0, sin(2 * p)), 0, 0)}})))
    action('bark', cyc(18, 6, lambda p: merge(WAG(20, 2 * p), {'neck': {'r': (-14 * max(0, sin(p)), 0, 0)}, 'head': {'r': (-10 * max(0, sin(p)), 0, 0)}, 'chest': {'r': (-4 * max(0, sin(p)), 0, 0)}})))
    action('jump', [(0, {}), (7, merge(CROUCH, {'root': {'loc': (0, 0, -.02)}})),
                    (11, {'body': {'r': (-25, 0, 0)}, 'bl_up': {'r': (50, 0, 0)}, 'br_up': {'r': (50, 0, 0)}, 'fl_up': {'r': (-50, 0, 0)}, 'fr_up': {'r': (-50, 0, 0)}}),
                    (17, {'body': {'r': (4, 0, 0)}, 'fl_up': {'r': (-40, 0, 0)}, 'fr_up': {'r': (-40, 0, 0)}, 'bl_up': {'r': (35, 0, 0)}, 'br_up': {'r': (35, 0, 0)}}), (22, CROUCH), (27, {})])

    # ---- 导出 ----
    bpy.context.scene.render.fps = FPS
    for o in bpy.data.objects: o.select_set(False)
    n = tri_count(); fp = os.path.join(lib.OUT_GLB, f'dog_{name}.glb')
    bpy.ops.export_scene.gltf(filepath=fp, export_format='GLB', export_apply=False, export_extras=True, export_yup=True, export_texcoords=False, export_normals=True,
                              use_selection=False, export_cameras=False, export_lights=False, export_skins=True, export_animations=True,
                              export_animation_mode='NLA_TRACKS', export_force_sampling=True, export_anim_slide_to_zero=True, export_optimize_animation_size=False)
    print('EXPORTED', name, n, fp, 'withers %.4f' % (Bz + R * .9), flush=True)
    if render:
        sc = bpy.context.scene
        try: sc.render.engine = 'BLENDER_EEVEE'
        except Exception: sc.render.engine = 'BLENDER_EEVEE_NEXT'
        sc.render.resolution_x = sc.render.resolution_y = 300; lib._world()
        sun = bpy.data.lights.new('sun', 'SUN'); sun.energy = 3.5; so = bpy.data.objects.new('sun', sun); so.rotation_euler = (math.radians(45), 0, math.radians(-30)); sc.collection.objects.link(so)
        cd = bpy.data.cameras.new('cam'); cd.type = 'ORTHO'; cd.ortho_scale = .95 + Hl; cam = bpy.data.objects.new('cam', cd); sc.collection.objects.link(cam); sc.camera = cam
        cam.location = (-1.0, -1.0, .6); cam.rotation_euler = (V((0, 0, Bz * .8)) - V(cam.location)).to_track_quat('-Z', 'Y').to_euler()
        out = os.path.join(ROOT, 'docs', 'img', '狗'); os.makedirs(out, exist_ok=True)
        for nm, f in [('idle', 0), ('walk', 6), ('run', 4), ('sit', 0), ('lie', 0), ('sleep', 0), ('eat', 4), ('play', 9), ('rub', 6), ('bark', 4)]:
            arm.animation_data.action = bpy.data.actions[nm]
            for t in arm.animation_data.nla_tracks: t.mute = True
            sc.frame_set(int(f)); sc.render.filepath = os.path.join(out, f'_b_{name}_{nm}.png'); bpy.ops.render.render(write_still=True)


names = [a for a in ARGS if a in BREEDS] or list(BREEDS)
for i, nm in enumerate(names):
    build(nm, BREEDS[nm], render=('norender' not in ARGS))
print('DONE', names, flush=True)

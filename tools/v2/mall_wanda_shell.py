# 湖里万达广场外壳（地编 12-23 第五轮：风格统一到 SM、万象城；任务书 docs/任务书_1223_商场风格统一.md，方案见 docs/会话笔记/地编-交接.md）
# 主色正红加橙：奶油石墙；灯笼格立柱；一条红橙黄三色彩带折着绕楼一圈，到大门、大屏处拱起来，把屋顶轮廓顶成几个斜肩；一楼一间一间的店面；南边金街朱红牌坊和闽南小楼
# 和宝龙（圆角、海浪纹、湖蓝）分开：这里是直角、斜折、灯笼格
# 坐标：Blender x 右、y 进深、z 上；正面朝 -y（= 北，对仙岳路）。+x 是西（对万达西站），+y 是南（金街，位置是估的，总策划 12-23 定：照现在的做）。占地照 OSM 楼轮廓，形体尺寸不变
# 5 层（1 楼 6 米，2～5 楼各 5.5 米，屋面 28 米），屋顶影城到 37 米。tripo_import 把原点放在外框底面中心，导出后用 mall_wanda_place.py 重算 x, z
# 用法：python -X utf8 -B tools/v2/mall_tex_wanda.py signs → blender -b -P tools/v2/mall_wanda_shell.py → python tools/v2/mall_wanda_place.py → 拷 lm_wanda.glb 到 assets/tripo/ → tripo_import.py -- --only wanda --force
ROOT = 'F:/ZUOPINJI/XiamenToyCity/'
exec(open(ROOT + 'raw/mall_build/mk.py', encoding='utf-8').read())
import sys, json; sys.path.insert(0, ROOT + 'tools/v2'); sys.dont_write_bytecode = True
import mall_front_tex as FT, mall_tex_wanda as WT
reset()
exec(open(OUT + 'detail.py', encoding='utf-8').read()); kit_mats()
RED, DEEP, OR, YE = WT.RED, WT.DEEP, WT.OR, WT.YE
for k in (0, 1, 2, 3, 4, 5): tex(f'wf_win{k}', 304, 200, FT.f_win(k, RED))
[tex(f'wf_wind{k}', 160, 105, FT.f_win(k, RED, deep=True)) for k in (0, 1, 2, 3, 4, 5)]; tex('wf_wing', 320, 210, WT.f_game); tex('wf_winh', 320, 210, WT.f_hall)
for k in range(4): tex(f'wf_stall{k}', 256, 156, WT.f_stall(k)); tex(f'wf_house{k}', 256, 140, WT.f_house(k))
for n, w, h, f, m in (('wf_lat', 192, 192, WT.f_lattice, (2.6, 2.6)), ('wf_rib', 256, 192, WT.f_ribbon, (6, 4.5)), ('wf_door', 128, 296, lambda a: FT.f_door(a, OR, DEEP), (2, 4.4)), ('wf_glass', 64, 140, FT.f_glass('#a5dcea', '#4c9cc4', band=OR), (2.3, 4.1)),
                      ('wf_stone', 128, 64, FT.f_stone(), (3, 1.5)), ('wf_tile', 96, 96, WT.f_tile(), (1.2, 1.2)), ('wf_rtile', 96, 96, WT.f_tile('#d9683a', '#ee8a55', '#a9462a'), (1.2, 1.2)), ('wf_paint', 240, 50, WT.f_paint, (2.4, .5)), ('wf_stripe', 32, 32, FT.f_stripe(RED), (1.2, 1)), ('wf_stripo', 32, 32, FT.f_stripe(OR), (1.2, 1))):
    tex(n, w, h, f); TEXM[n] = m
for n in ('signs', 'posters'): _a = np.load(OUT + f'wanda_{n}.npy'); tex('wf_' + n[:-1], _a.shape[1], _a.shape[0], lambda a: a.__setitem__((Ellipsis, slice(0, 3)), _a / 255.0))
SUV = json.load(open(OUT + 'wanda_signs.json', encoding='utf-8'))
FLAT = dict(red=RED, deep=DEEP, org=OR, yel=YE, gold=FT.GOLD, cream=FT.CREAM, ink=FT.INK, roof='#e8d6b4', lit='#fff3c4', hi='#ffd257', green='#1f6b57', wood='#8c4a2c', cool='#f3e3c4')
for k, c in FLAT.items(): tex('wf_' + k, 8, 8, lambda a: a.__setitem__((Ellipsis, slice(0, 3)), FT.Cl(c))); TEXM['wf_' + k] = (4, 4)
T_flat('screen', '#20324a')
PAL = ['red', 'deep', 'org', 'yel', 'cream', 'ink', 'roof', 'green', 'wood', 'cool']      # 不发光的纯色合成一张色板 wf_pal，少十来次绘制
def _pal(a):
    for i, k in enumerate(PAL): a[:, i * 8:i * 8 + 8, :3] = FT.Cl(FLAT[k])
tex('wf_pal', 80, 8, _pal); PUV = {'wf_' + k: ((i + .5) / 10, .5) for i, k in enumerate(PAL)}
FP = [(-54.6, -124.9), (43.6, -119.6), (75.4, -72.6), (53.4, 92.0), (40.0, 124.2), (-51.7, 124.9), (-69.5, 105.2), (-75.4, -105.4)]
NE, H1, H = len(FP), 6.4, 28.0
def grow(pts, d):     # 逆时针多边形每条边往外平移 d 米，相邻两边求交（斜接）
    n = len(pts); L = []
    for i in range(n):
        (x0, y0), (x1, y1) = pts[i], pts[(i + 1) % n]; l = math.hypot(x1 - x0, y1 - y0); nx, ny = (y1 - y0) / l, -(x1 - x0) / l; L.append(((x0 + nx * d, y0 + ny * d), (x1 - x0, y1 - y0)))
    out = []
    for i in range(n):
        (p, u), (q, v) = L[i - 1], L[i]; den = u[0] * v[1] - u[1] * v[0]; t = ((q[0] - p[0]) * v[1] - (q[1] - p[1]) * v[0]) / den if abs(den) > 1e-9 else 1; out.append((p[0] + u[0] * t, p[1] + u[1] * t))
    return out
prism('podium', FP, 0, H, side='wf_stone', top='wf_roof', bevel=0)
COLL, SCREENS = [[list(p) for p in grow(FP, .6)]], []; COLL.append([[-54.6, -126.6], [43.7, -121.3], [43.6, -119.6], [-54.6, -124.9]])      # 碰撞多边形；大屏正面 [中心 x, y, 底 z, 宽, 高, 法向]，mall_screens.js 贴轮播广告
# ---- 显式 UV 的面、贴墙的盒子 ----
EB = {}
def face(m, pts, uvs, both=False):
    if m in PUV: uvs = [PUV[m]] * len(pts); m = 'wf_pal'
    if m not in EB: bm = bmesh.new(); EB[m] = (bm, bm.loops.layers.uv.new('UVMap'))
    bm, uv = EB[m]
    for P, U in ((pts, uvs),) + (((pts[::-1], uvs[::-1]),) if both else ()):
        f = bm.faces.new([bm.verts.new(p) for p in P])
        for l, q in zip(f.loops, U): l[uv].uv = q
def at(p0, p1, u, d): L_, t, n, a = edge(p0, p1); return (p0[0] + t[0] * u + n[0] * d, p0[1] + t[1] * u + n[1] * d)
def quad(m, p0, p1, u0, u1, z0, z1, d, uv=(0, 0, 1, 1)):
    a, b = at(p0, p1, u0, d), at(p0, p1, u1, d); face(m, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(uv[0], uv[1]), (uv[2], uv[1]), (uv[2], uv[3]), (uv[0], uv[3])])
def bar(m, p0, p1, u0, u1, d0, d1, z0, z1, F='flrtb'):      # 贴墙的盒子：不画背面；F 只画看得见的面（前、左、右、上、下），省顶点
    c, h = TEXM.get(m, (4, 4)); a, b, A, B = at(p0, p1, u0, d1), at(p0, p1, u1, d1), at(p0, p1, u0, d0), at(p0, p1, u1, d0); w = (d1 - d0) / c
    if 'f' in F: face(m, [(*a, z0), (*b, z0), (*b, z1), (*a, z1)], [(u0 / c, z0 / h), (u1 / c, z0 / h), (u1 / c, z1 / h), (u0 / c, z1 / h)])
    if 'l' in F: face(m, [(*A, z0), (*a, z0), (*a, z1), (*A, z1)], [(0, z0 / h), (w, z0 / h), (w, z1 / h), (0, z1 / h)])
    if 'r' in F: face(m, [(*b, z0), (*B, z0), (*B, z1), (*b, z1)], [(0, z0 / h), (w, z0 / h), (w, z1 / h), (0, z1 / h)])
    if 't' in F: face(m, [(*a, z1), (*b, z1), (*B, z1), (*A, z1)], [(u0 / c, 0), (u1 / c, 0), (u1 / c, w), (u0 / c, w)])
    if 'b' in F: face(m, [(*A, z0), (*B, z0), (*b, z0), (*a, z0)], [(u0 / c, 0), (u1 / c, 0), (u1 / c, w), (u0 / c, w)])
def slab(m, p0, p1, P, d0, d1, front=None):                 # (u, z) 平面里的多边形往外挤出：山墙、门头
    F = [(*at(p0, p1, u, d1), z) for u, z in P]; B = [(*at(p0, p1, u, d0), z) for u, z in P]; c, h = TEXM.get(front or m, (4, 4)); face(front or m, F, [(u / c, z / h) for u, z in P])
    for i in range(len(P)): j = (i + 1) % len(P); l = math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]); face(m, [B[i], B[j], F[j], F[i]], [(0, 0), (l / 4, 0), (l / 4, 1), (0, 1)])
def eflush():
    for m, (bm, uv) in EB.items():
        me = bpy.data.meshes.new('e_' + m); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('e_' + m, me); bpy.context.scene.collection.objects.link(o); o.data.materials.append(mat(m))
    EB.clear()
def rect_at(cx, cy, w, d, a):
    c, s = math.cos(a), math.sin(a); return [[cx + u * c - v * s, cy + u * s + v * c] for u, v in ((-w / 2, -d / 2), (w / 2, -d / 2), (w / 2, d / 2), (-w / 2, d / 2))]
def rod(m, p, q, r=.07):
    P, Q = Vector(p), Vector(q); D = Q - P; bm = _bm(m); vs = bmesh.ops.create_cone(bm, cap_ends=False, segments=5, radius1=r, radius2=r, depth=D.length)['verts']
    bmesh.ops.rotate(bm, verts=vs, cent=(0, 0, 0), matrix=Vector((0, 0, 1)).rotation_difference(D.normalized()).to_matrix()); bmesh.ops.translate(bm, vec=(P + Q) / 2, verts=vs)
E = lambda i: (FP[i % NE], FP[(i + 1) % NE])
def turn(i):
    a = edge(*E(i - 1))[3]; b = edge(*E(i))[3]; return math.tan(((b - a + math.pi) % (2 * math.pi) - math.pi) / 2)
def round_bar(m, i, z0, z1, d1, d0=0, u0=None, u1=None):    # 沿一条边的通长线脚，两头按转角补齐
    p0, p1 = E(i); L = edge(p0, p1)[0]; bar(m, p0, p1, -d1 * turn(i) if u0 is None else u0, L + d1 * turn(i + 1) if u1 is None else u1, d0, d1, z0, z1, 'ftb')
# ---- 三色彩带 ----（(u, z) 折线，z = 带子中线，带宽 4.5 米）
RW = 2.25
def ribbon(p0, p1, P, d, th=.4):
    s = P[0][0]
    for (u0, z0), (u1, z1) in zip(P, P[1:]):
        a0, b0, a1, b1 = at(p0, p1, u0, d + th), at(p0, p1, u1, d + th), at(p0, p1, u0, d), at(p0, p1, u1, d); l = u1 - u0
        face('wf_rib', [(*a0, z0 - RW), (*b0, z1 - RW), (*b0, z1 + RW), (*a0, z0 + RW)], [(s / 6, 0), ((s + l) / 6, 0), ((s + l) / 6, 1), (s / 6, 1)]); s += l
        face('wf_cream', [(*a0, z0 + RW), (*b0, z1 + RW), (*b1, z1 + RW), (*a1, z0 + RW)], [(0, 0), (1, 0), (1, 1), (0, 1)]); face('wf_deep', [(*a1, z0 - RW), (*b1, z1 - RW), (*b0, z1 - RW), (*a0, z0 - RW)], [(0, 0), (1, 0), (1, 1), (0, 1)])
def ribbon_side(p0, p1, u, z, d0, d1, sd):                  # 从墙面转到门头上那一小段
    a, b = at(p0, p1, u, d0), at(p0, p1, u, d1); Q = [(*b, z - RW), (*a, z - RW), (*a, z + RW), (*b, z + RW)] if sd > 0 else [(*a, z - RW), (*b, z - RW), (*b, z + RW), (*a, z + RW)]; face('wf_rib', Q, [(0, 0), ((d1 - d0) / 6, 0), ((d1 - d0) / 6, 1), (0, 1)])
RZ, _n = 24.0, [0]
# ---- 一间店 ----
def shop(p0, p1, c, w, off, name, awn=0, deep=False):      # deep：北面八间往外凸 1.6 米，里面留空给立体陈列（mall_wanda_front.js），后墙贴图远看用
    k = WT.KIND.get(name, 2)
    if deep: quad(f'wf_wind{k if isinstance(k, int) else 0}' if k != 'game' else 'wf_wing', p0, p1, c - w / 2, c + w / 2, .35, 4.2, .06); bar('wf_ink', p0, p1, c - w / 2, c + w / 2, 0, off, 0, .35, 'ft')
    else: quad({'game': 'wf_wing', 'hall': 'wf_winh'}.get(k, f'wf_win{k}'), p0, p1, c - w / 2, c + w / 2, 0, 4.2, off)
    sw = min(w - .5, 5.2); bar('wf_ink', p0, p1, c - sw / 2 - .1, c + sw / 2 + .1, off, off + .3, 4.5, 5.96, 'flrb'); bar('wf_gold', p0, p1, c - sw / 2 - .16, c + sw / 2 + .16, off, off + .2, 4.43, 6.03, 'f'); quad('wf_sign', p0, p1, c - sw / 2, c + sw / 2, 4.58, 5.88, off + .32, SUV[name])
    if awn: awning(p0, p1, c, w - .2, off, 4.3, 1.35, 'wf_stripe' if awn == 1 else 'wf_stripo')
def awning(p0, p1, c, w, off, z, d, m):
    a, b, d = c - w / 2, c + w / 2, off + d; r = round(w / 1.2); z1 = z - .58
    face(m, [(*at(p0, p1, a, d), z1), (*at(p0, p1, b, d), z1), (*at(p0, p1, b, off), z), (*at(p0, p1, a, off), z)], [(0, .3), (r, .3), (r, 1), (0, 1)], True); face(m, [(*at(p0, p1, a, d), z1 - .3), (*at(p0, p1, b, d), z1 - .3), (*at(p0, p1, b, d), z1), (*at(p0, p1, a, d), z1)], [(0, 0), (r, 0), (r, .5), (0, .5)], True)
def pylon(p0, p1, c, w, d0, d1, z0, z1):                    # 灯笼格立柱：红格面、金边、奶油顶
    bar('wf_deep', p0, p1, c - w / 2, c + w / 2, d0, d1, z0, z1, 'flr'); n = max(1, round(w / 2.6)); r = (z1 - z0) / 2.6
    quad('wf_lat', p0, p1, c - w / 2 + .12, c + w / 2 - .12, z0, z1, d1 + .02, (0, 0, n, r))
    for s in (-1, 1): bar('wf_gold', p0, p1, c + s * (w / 2 - .1) - .12, c + s * (w / 2 - .1) + .12, d1, d1 + .1, z0, z1, 'f')
    bar('wf_cream', p0, p1, c - w / 2 - .2, c + w / 2 + .2, d0, d1 + .25, z1, z1 + .4); bar('wf_gold', p0, p1, c - w / 2 - .12, c + w / 2 + .12, d0, d1 + .16, z0 - .14, z0, 'flrb')
def big_window(p0, p1, c, w):                               # 楼上一格大窗：奶油框、金线、三层蓝玻璃
    n = round(w / 2.3); quad('wf_glass', p0, p1, c - w / 2, c + w / 2, 8.1, 20.4, .12, (0, 0, n, 3))
    for s in (-1, 1): bar('wf_cream', p0, p1, c + s * w / 2 - .22, c + s * w / 2 + .22, 0, .4, 7.8, 20.8, 'flr')
    bar('wf_cream', p0, p1, c - w / 2, c + w / 2, 0, .5, 7.6, 8.1, 'ft'); bar('wf_cream', p0, p1, c - w / 2, c + w / 2, 0, .4, 20.4, 20.8, 'fb'); bar('wf_gold', p0, p1, c - w / 2 - .3, c + w / 2 + .3, 0, .56, 7.5, 7.6, 'f')
def poster(p0, p1, c, k):
    bar('wf_ink', p0, p1, c - 3.06, c + 3.06, 0, .2, 10.94, 16.46, 'flrtb'); quad('wf_poster', p0, p1, c - 3, c + 3, 11, 16.4, .24, (k / 4, 0, (k + 1) / 4, 1)); bar('wf_gold', p0, p1, c - 2.2, c + 2.2, 0, .06, 18.2, 18.36, 'f'); bar('wf_gold', p0, p1, c - 2.2, c + 2.2, 0, .06, 9.2, 9.36, 'f')
def screen(p0, p1, c, z, w, h):                             # 大屏：红框、金边，框角四只小灯笼格
    n, a = edge(p0, p1)[2:]; x, y = at(p0, p1, c, .9); bar('wf_red', p0, p1, c - w / 2 - .9, c + w / 2 + .9, 0, .75, z - .9, z + h + .9); bar('wf_gold', p0, p1, c - w / 2 - 1.05, c + w / 2 + 1.05, 0, .6, z - 1.05, z + h + 1.05); bar('wf_gold', p0, p1, c - w / 2 - .12, c + w / 2 + .12, .7, .82, z - .12, z + h + .12)
    qbox('screen', x, y, z, w, .3, h, a); q = at(p0, p1, c, 1.07); SCREENS.append([round(q[0], 3), round(q[1], 3), z, w, h, round(n[0], 4), round(n[1], 4)])
def gate(i, c, w, pw, d, title, hs, zt, doors, peak=33.6, shoulder=7, canopy=7.0, cz=6.2, tu=0):      # tu：门头字往一边挪多少
    # 大门：红橙灯笼格门柱、玻璃中庭、深红门头金字、悬挑雨棚（净高 ≥ 4.5 米不落柱）；顶上折起来的彩带。zt = 玻璃顶
    p0, p1 = E(i); a = edge(p0, p1)[3]; h = w / 2; u0, u1 = c - h, c + h
    slab('wf_stone', p0, p1, [(u0, 0), (u1, 0), (u1, RZ + RW + .5), (u1 - shoulder, peak), (u0 + shoulder, peak), (u0, RZ + RW + .5)], -.4, d, 'wf_stone'); COLL.append(rect_at(*at(p0, p1, c, d / 2), w, d + .4, a))
    for s in (-1, 1): pylon(p0, p1, c + s * (h - pw / 2 - .3), pw, d, d + .7, .9, zt + .6); bar('wf_ink', p0, p1, c + s * (h - pw / 2 - .3) - pw / 2 - .1, c + s * (h - pw / 2 - .3) + pw / 2 + .1, d, d + .85, 0, .76)
    g = h - pw - .6; n = round(2 * g / 2.3)
    quad('wf_glass', p0, p1, c - g, c + g, 4.62, zt, d + .16, (0, .05, n, round((zt - 4.62) / 4.1))); bar('wf_gold', p0, p1, c - g, c + g, d, d + .4, 4.4, 4.62)
    for k in range(1, 4): u = c - g + 2 * g * k / 4; bar('wf_cream', p0, p1, u - .22, u + .22, d, d + .5, cz + .5, zt)
    for z in (zt - (zt - 7) / 2,): bar('wf_cream', p0, p1, c - g, c + g, d, d + .45, z, z + .35)
    dw = 2.03; m = min(doors, int(2 * g / dw)); b = m * dw / 2
    for k in range(m): quad('wf_door', p0, p1, c - b + k * dw, c - b + (k + 1) * dw - .02, .02, 4.4, d + .2)
    if g - b > .3: [quad('wf_glass', p0, p1, *((c - g, c - b) if s < 0 else (c + b, c + g)), 0, 4.4, d + .14, (0, 0, max(1, round((g - b) / 2)), 1)) for s in (-1, 1)]
    ht = hs + 2.2; z0 = zt + .5; bar('wf_gold', p0, p1, c - g - .6, c + g + .6, d, d + .75, z0, z0 + ht); bar('wf_deep', p0, p1, c - g - .4, c + g + .4, d, d + .9, z0 + .2, z0 + ht - .2); sign(title, p0, p1, c + tu, z0 + ht / 2, hs, mt='wf_hi', mp=None, off=d + .95)
    top = peak - RW - .35; R = [(u0, RZ), (u0 + shoulder, top), (u1 - shoulder, top), (u1, RZ)]; ribbon(p0, p1, R, d + .02, .5)
    for s in (-1, 1): ribbon_side(p0, p1, u0 if s < 0 else u1, RZ, .5, d + .52, s)
    cw = 2 * g + 1.4; bar('wf_red', p0, p1, c - cw / 2, c + cw / 2, d, d + canopy, cz, cz + .34); bar('wf_gold', p0, p1, c - cw / 2 - .1, c + cw / 2 + .1, d, d + canopy + .1, cz + .34, cz + .44); bar('wf_gold', p0, p1, c - cw / 2 - .06, c + cw / 2 + .06, d, d + canopy + .06, cz - .08, cz); bar('wf_cream', p0, p1, c - cw / 2 + .4, c + cw / 2 - .4, d, d + canopy - .4, cz - .14, cz - .08)
    for k in range(6): x, y = at(p0, p1, c - cw / 2 + cw * (k + .5) / 6, d + canopy * .55); qcyl('wf_lit', x, y, cz - .24, .34, .1, 8)
    for q in (-1, -.35, .35, 1): u = c + q * (cw / 2 - .8); rod('wf_gold', (*at(p0, p1, u, d + .5), cz + 5.4), (*at(p0, p1, u, d + canopy - .5), cz + .4))
def peak(p0, p1, u0, u1, top, sh):                           # 墙顶拱起的一段：彩带后面的山墙
    slab('wf_stone', p0, p1, [(u0, H - .5), (u1, H - .5), (u1 - sh, top), (u0 + sh, top)], -.5, .45)
# ---- 八条边 ----  gates：[中心, 宽]；ban：不开楼上大窗的一段（大屏）；rib：彩带折线
LN = [edge(*E(i))[0] for i in range(NE)]
ZL = 10.5                                                    # 东北斜角：彩带从左下起、往右上走
RIB = {0: None, 1: [(0, RZ), (7, RZ), (13, 30.6), (LN[1] - 13, 30.6), (LN[1] - 7, RZ), (LN[1], RZ)], 6: [(0, RZ), (LN[6] - 24, RZ), (LN[6] - 8, ZL), (LN[6], ZL)], 7: [(0, ZL), (7, ZL), (20.5, RZ), (LN[7], RZ)]}
GATE = {0: [(49.0, 36.0)], 2: [(22.0, 31.0)], 4: [(62.0, 27.0)]}
BAN = {0: [(3.6, 28.4)], 1: [(12.5, 43.9)], 7: [(0, 99)], 6: [(LN[6] - 30, LN[6])]}
def pieces(L, cuts):
    a, out = 0, []
    for u0, u1 in sorted(cuts): out.append((a, u0)); a = u1
    return [q for q in out + [(a, L)] if q[1] - q[0] > 2]
NORTH = ['大玩家', '优衣库', '满记甜品', '鹭岛金店', '咖啡工坊', '潮流鞋包', '沃尔玛', '书香阁']      # 北面从左到右八间，和 mall_wanda_front.js 的橱窗陈列对应
for i in range(NE):
    p0, p1 = E(i); L = LN[i]; O = 1.6 if i == 0 else .45; _k = 0; cuts = [(c - w / 2, c + w / 2) for c, w in GATE.get(i, [])]
    for a, b in pieces(L, cuts):
        nb = max(1, round((b - a) / 7.5)); bw = (b - a) / nb; e0 = None if a == 0 else a; e1 = None if b == L else b
        for m, z0, z1, dd in (('wf_cream', 4.2, 6.1, O), ('wf_gold', 4.2, 4.34, O + .11), ('wf_red', 6.1, 6.45, O + .4), ('wf_gold', 6.45, 6.55, O + .5), ('wf_cream', H - .1, H + 1.0, .5), ('wf_red', H + 1.0, H + 1.3, .62)): round_bar(m, i, z0, z1, dd, -.4 if z0 > 20 else 0, e0, e1)
        for q in range(nb):
            c = a + (q + .5) * bw; nm = NORTH[_k] if i == 0 else WT.NAMES[_n[0] * 5 % 16]; _n[0] += 1; _k += 1; shop(p0, p1, c, bw - 1.1, O, nm, [1, 0, 2, 0][(_k if i == 0 else _n[0]) % 4], i == 0)
            if any(c + 3 > x0 and c - 3 < x1 for x0, x1 in BAN.get(i, [])): continue
            if (_n[0] + i) % 4 == 2: poster(p0, p1, c, _n[0] // 4 % 4)
            else: big_window(p0, p1, c, min(6.6, bw - 1.6))
        for q in range(nb + 1):
            u = a + q * bw; bar('wf_stone', p0, p1, u - .55, u + .55, 0, O + .06, 0, 4.2, 'flr'); bar('wf_red', p0, p1, u - .59, u + .59, 0, O + .12, 0, .6, 'flrt'); bar('wf_gold', p0, p1, u - .58, u + .58, 0, O + .13, .6, .68, 'f')
            if q % 2 == 1 and not any(u + 1.4 > x0 and u - 1.4 < x1 for x0, x1 in BAN.get(i, [])): pylon(p0, p1, u, 1.5, 0, .7, 6.8, 20.8)
    r = RIB.get(i, [(0, RZ), (L, RZ)])
    if i in GATE: S = [[(a, RZ), (b, RZ)] for a, b in pieces(L, cuts)]
    else: S = [r]
    for s in S:
        e = .5; s = list(s)
        if s[0][0] == 0: s[0] = (-e * turn(i), s[0][1])
        if abs(s[-1][0] - L) < .01: s[-1] = (L + e * turn(i + 1), s[-1][1])
        ribbon(p0, p1, s, .1)
peak(*E(1), 5.6, LN[1] - 5.6, 33.2, 6.2)
screen(*E(0), 16, 8.4, 22, 12); screen(*E(1), LN[1] / 2, 8.2, 26, 15)
p0, p1 = E(7); pylon(p0, p1, 23.4, 5.2, 0, .8, 6.8, 20.9); quad('wf_glass', p0, p1, 1.6, 6.2, 14, 22.2, .12, (0, 0, 2, 2))
gate(0, 49.0, 36.0, 5.2, 4.6, '万达广场', 4.2, 20.6, 12)
gate(2, 22.0, 31.0, 5.2, 4.2, '万达广场', 3.2, 19.6, 8, canopy=8.0, cz=5.6, tu=-3.0)
# 西门右边被城市里一栋楼挡住：字往露出来的一侧挪 3 米，那一侧门柱上再竖一块灯箱（12-24）
p0, p1 = E(2); _u = 22.0 - 15.5 + 5.2 / 2 + .3; bar('wf_gold', p0, p1, _u - 1.36, _u + 1.36, 4.9, 5.2, 7.7, 17.5); bar('wf_deep', p0, p1, _u - 1.2, _u + 1.2, 5.2, 5.34, 7.86, 17.34)
for k, ch in enumerate('万达广场'): sign(ch, p0, p1, _u, 16.1 - k * 2.3, 1.75, mt='wf_hi', mp=None, off=5.38)
gate(4, 62.0, 27.0, 2.6, 3.4, '金街', 3.0, 14.6, 8, canopy=5.0, cz=5.4)
# ---- 屋顶：步行街采光带、三个圆中庭穹顶、影城、设备 ----
qbox('wf_glass', -8, -20, H, 12, 150, .8)
def cap(x, y, z, r, h, n=18, m=4):                            # 玻璃穹顶（mk.dome 一个 700 多面，太费）
    P = lambda i, j: (x + r * math.cos(j * math.pi / 2 / m) * math.cos(i * 2 * math.pi / n), y + r * math.cos(j * math.pi / 2 / m) * math.sin(i * 2 * math.pi / n), z + h * math.sin(j * math.pi / 2 / m))
    for i in range(n):
        for j in range(m): face('wf_glass', [P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)] if j < m - 1 else [P(i, j), P(i + 1, j), (x, y, z + h)], [(0, j / 2), (1, j / 2), (1, j / 2 + .5), (0, j / 2 + .5)] if j < m - 1 else [(0, .5), (1, .5), (.5, 1)])
for k, y in enumerate((-78, -12, 52)): cap(-8, y, H + .6, 11, 5); qcyl('wf_red', -8, y, H, 11.7, .9, 18); qcyl('wf_gold', -8, y, H + .9, 11.4, .14, 18)
CX0, CX1, CY0, CY1 = -35, 15, 62, 96; box('cinema', 50, 34, 9, x=-10, y=79, z=H, side='wf_stone', top='wf_roof', bevel=0); CR = [(CX0, CY0), (CX1, CY0), (CX1, CY1), (CX0, CY1)]
for q in range(4): ribbon(CR[q], CR[(q + 1) % 4], [(0, H + 6.4), (edge(CR[q], CR[(q + 1) % 4])[0], H + 6.4)], 0, .3)
quad('wf_sign', (CX1, CY1), (CX0, CY1), 17.8, 32.2, H + .5, H + 4.0, .12, SUV['万达影城']); ledges_poly('wf_gold', CR, [H + 8.8], d=.5, h=.3)
for x, y, w, d in ((38, -95, 16, 10), (40, 30, 14, 9), (-52, -60, 14, 10), (-52, 40, 12, 9)): qbox('wf_stone', x, y, H, w, d, 4.6); qbox('wf_red', x, y, H + 4.6, w + .6, d + .6, .35)
for gx, gy in ((32, -40), (-50, -5)):
    qbox('wf_stone', gx, gy, H, 10.5, 15.5, .8)
    for q in range(2):
        for j in range(3): x, y = gx - 2.6 + q * 5.2, gy - 5.2 + j * 5.2; qcyl('wf_cool', x, y, H + .8, 2.2, 3.6, 10, r2=1.9); qcyl('wf_org', x, y, H + 4.4, 1.7, .3, 10)
# ---- 金街（南门外）：x -46～-4、y 128～171，两排闽南小楼 ----
GX, AY = -22, 170.0; _f = [0]; LANT = []
def stall(p0, p1, c, w, zt):                                 # 一间小吃铺：灶台、店招、条纹棚、二层百叶窗
    k = _f[0]; _f[0] += 1; nm = WT.FOOD[k % len(WT.FOOD)]; quad(f'wf_stall{WT.FK[nm]}', p0, p1, c - w / 2 + .3, c + w / 2 - .3, 0, 3.6, .1)
    sw = min(w - 1.2, 5.0); bar('wf_wood', p0, p1, c - sw / 2 - .16, c + sw / 2 + .16, 0, .3, 3.94, 5.36, 'flrb'); quad('wf_sign', p0, p1, c - sw / 2, c + sw / 2, 4.02, 5.28, .32, SUV[nm]); awning(p0, p1, c, w - .7, .1, 3.86, 1.7, 'wf_stripe' if k % 2 else 'wf_stripo')
    quad(f'wf_house{k % 4}', p0, p1, c - w / 2, c + w / 2, 5.5, zt, .06); bar('wf_gold', p0, p1, c - w / 2, c + w / 2, 0, .22, 5.42, 5.52, 'fb')
    for s in (-1, 1): bar('wf_wood', p0, p1, c + s * w / 2 - .14, c + s * w / 2 + .14, 0, .2, 0, zt, 'flr'); LANT.append([round(v, 2) for v in (*at(p0, p1, c + s * (w / 2 - .55), 1.0), 3.0)])
def hroof(x0, x1, y0, y1, z, h):                             # 屋脊沿街（y 向）的红瓦坡顶、两头山墙、燕尾脊
    e, xm = .7, (x0 + x1) / 2; W = math.hypot(xm - x0 + e, h) / 1.2; N = (y1 - y0) / 1.2
    face('wf_rtile', [(x1 + e, y0, z), (x1 + e, y1, z), (xm, y1, z + h), (xm, y0, z + h)], [(0, 0), (N, 0), (N, W), (0, W)]); face('wf_rtile', [(x0 - e, y1, z), (x0 - e, y0, z), (xm, y0, z + h), (xm, y1, z + h)], [(0, 0), (N, 0), (N, W), (0, W)])
    for y, s in ((y0 + .02, 1), (y1 - .02, -1)): P = [(x0 - e, y, z), (x1 + e, y, z), (xm, y, z + h)]; face('wf_cream', P if s > 0 else [P[1], P[0], P[2]], [(0, 0), (1, 0), (.5, 1)])
    qbox('wf_red', x1 + e, (y0 + y1) / 2, z - .22, .12, y1 - y0, .26); qbox('wf_red', x0 - e, (y0 + y1) / 2, z - .22, .12, y1 - y0, .26); qbox('wf_deep', xm, (y0 + y1) / 2, z + h - .1, .34, y1 - y0 - .4, .34)
    for y, s in ((y0 + .3, -1), (y1 - .3, 1)): qbox('wf_deep', xm, y, z + h + .16, .3, .9, .24); qbox('wf_gold', xm, y + s * .5, z + h + .34, .22, .3, .42)
for x0, x1, fs in ((-46.0, -35.0, 1), (-12.0, -4.0, -1)):
    COLL.append([[x0, 130], [x1, 130], [x1, 168], [x0, 168]])
    for k in range(5):
        y0, y1 = 130 + k * 7.6, 130 + (k + 1) * 7.6; hh = (8.6, 9.6, 8.2, 9.2, 8.8)[(k + (fs < 0)) % 5]; qbox('wf_cream' if k % 2 else 'wf_cool', (x0 + x1) / 2, (y0 + y1) / 2, 0, x1 - x0, 7.6, hh); hroof(x0, x1, y0, y1, hh, 1.7)
        A, B = ((x1, y0), (x1, y1)) if fs > 0 else ((x0, y1), (x0, y0)); stall(A, B, 3.8, 7.6, hh)      # 朝街
        A, B = ((x0, y1), (x0, y0)) if fs > 0 else ((x1, y0), (x1, y1)); quad(f'wf_house{(k + 1) % 4}', A, B, 0, 7.6, 4.6, hh, .05); quad(f'wf_house{(k + 1) % 4}', A, B, 0, 7.6, .5, 4.4, .05); bar('wf_wood', A, B, 0, 7.6, 0, .12, 0, .5, 'ft')      # 背街
    for A, B, z in (((x1, 168), (x0, 168), (8.8, 8.6)[fs < 0]), ((x0, 130), (x1, 130), (8.6, 9.6)[fs < 0])):       # 两头的山墙：从街口就看得到，也做成铺面
        w = x1 - x0; n = 2 if w > 9 else 1; [stall(A, B, w / n * (q + .5), w / n, z) for q in range(n)]
# 牌坊（y = 170，朝南对着路）：四柱三间；朱红柱、墨绿彩画额枋、墨绿筒瓦、金字红匾。形体沿用第三轮（闽南石牌坊、燕尾脊）
def qpoly(m, pts, y0, y1):
    bm = _bm(m); vs = [bm.verts.new((x, y0, z)) for x, z in pts] + [bm.verts.new((x, y1, z)) for x, z in pts]; k = len(pts); bm.faces.new(vs[:k][::-1]); bm.faces.new(vs[k:])
    for i in range(k): bm.faces.new((vs[i], vs[(i + 1) % k], vs[k + (i + 1) % k], vs[k + i]))
def aroof(cx, z, w, d, h):
    x0, x1, r = cx - w / 2, cx + w / 2, math.hypot(d / 2, h) / 1.2; n = w / 1.2
    face('wf_tile', [(x0, AY - d / 2, z), (x1, AY - d / 2, z), (x1 - .3, AY, z + h), (x0 + .3, AY, z + h)], [(0, 0), (n, 0), (n, r), (0, r)]); face('wf_tile', [(x1, AY + d / 2, z), (x0, AY + d / 2, z), (x0 + .3, AY, z + h), (x1 - .3, AY, z + h)], [(0, 0), (n, 0), (n, r), (0, r)])
    for x, s in ((x0, 1), (x1, -1)): P = [(x, AY + d / 2, z), (x, AY - d / 2, z), (x + s * .3, AY, z + h)]; face('wf_red', P if s > 0 else [P[1], P[0], P[2]], [(0, 0), (1, 0), (.5, 1)])
    qbox('wf_gold', cx, AY, z - .14, w + .1, d + .1, .16)
def swallow(cx, z, half):
    qbox('wf_green', cx, AY, z - .05, 2 * half, .3, .35); qbox('wf_gold', cx, AY, z + .3, 2 * half, .34, .08)
    for sd in (-1, 1):
        x0 = cx + sd * half; P = [(0, 0), (.9, .12), (1.6, .55), (2.0, 1.15), (1.82, 1.22), (1.35, .72), (.7, .4), (0, .35)]
        for fy in (-.14, .14): qpoly('wf_green', [(x0 + sd * a_, z - .05 + b_) for a_, b_ in (P if sd > 0 else P[::-1])], AY + fy - .07, AY + fy + .07)
def beam(cx, z, w, h, d=.5):                                  # 彩画额枋：两面贴彩画
    qbox('wf_green', cx, AY, z, w, d, h)
    for A, B in (((cx - w / 2, AY), (cx + w / 2, AY)), ((cx + w / 2, AY), (cx - w / 2, AY))): quad('wf_paint', A, B, 0, w, z + .02, z + h - .02, d / 2 + .02, (0, 0, round(w / 2.6), 1))
for x, hh in ((GX - 10.6, 5.4), (GX - 3.6, 6.9), (GX + 3.6, 6.9), (GX + 10.6, 5.4)):
    qbox('wf_red', x, AY, .5, .8, .8, hh - .5); qbox('wf_cream', x, AY, 0, 1.3, 1.3, .5); qbox('wf_gold', x, AY, .5, .94, .94, .14); qbox('wf_gold', x, AY, hh - .5, .94, .94, .14); COLL.append(rect_at(x, AY, 1.3, 1.3, 0))
    for sy in (-1, 1): qcyl('wf_cream', x, AY + sy * .95, 0, .45, 1.1, 10, r2=.3); qcyl('wf_gold', x, AY + sy * .95, 1.1, .32, .08, 10)
for z_ in (4.9, 6.4): beam(GX, z_, 8.6, .5, .45)
for sd in (-1, 1): beam(GX + sd * 7.1, 4.2, 7.9, .5)
qbox('wf_red', GX, AY, 5.2, 4.8, .9, 1.25); qbox('wf_hi', GX, AY, 5.12, 5.1, .94, .09); qbox('wf_hi', GX, AY, 6.43, 5.1, .94, .09); [qbox('wf_hi', GX + s * 2.5, AY, 5.12, .09, .94, 1.4) for s in (-1, 1)]
quad('wf_sign', (GX + 2.4, AY), (GX - 2.4, AY), 0, 4.8, 5.22, 6.42, .47, SUV['金街']); quad('wf_sign', (GX - 2.4, AY), (GX + 2.4, AY), 0, 4.8, 5.22, 6.42, .47, SUV['金街'])
qbox('wf_red', GX, AY, 6.9, 8.8, 1.3, .3); aroof(GX, 7.2, 9.8, 2.8, 1.25); swallow(GX, 8.45, 4.3)
for sd in (-1, 1): qbox('wf_red', GX + sd * 7.1, AY, 5.4, 7.9, 1.1, .25); aroof(GX + sd * 7.4, 5.65, 7.4, 2.3, .95); swallow(GX + sd * 7.4, 6.6, 3.0)
flush(); eflush()
for o in bpy.context.scene.objects:
    if o.type == 'MESH' and len(o.data.uv_layers) > 1:           # 立体字带进来的第二层 UV，不删会让整栋多一份
        for l in [l.name for l in o.data.uv_layers][1:]: o.data.uv_layers.remove(o.data.uv_layers[l])
    for i, q in enumerate(o.material_slots):
        if q.material and q.material.name in PUV:
            c = PUV[q.material.name]
            for f in o.data.polygons:
                if f.material_index == i:
                    for l in f.loop_indices: o.data.uv_layers.active.data[l].uv = c
            q.material = mat('wf_pal')
do_export('lm_wanda.glb')
# ---- 碰撞、大屏、金街灯笼位（Blender 坐标），摆位脚本换成游戏坐标 ----
sel = [o for o in bpy.context.scene.objects if o.type == 'MESH']; vs = [o.matrix_world @ v.co for o in sel for v in o.data.vertices]
cx = (min(v[0] for v in vs) + max(v[0] for v in vs)) / 2; cy = (min(v[1] for v in vs) + max(v[1] for v in vs)) / 2
json.dump({'center': [round(cx, 3), round(cy, 3)], 'height': round(max(v[2] for v in vs), 2), 'zmin': round(min(v[2] for v in vs), 3), 'coll': [[[round(x, 2), round(y, 2)] for x, y in p] for p in COLL], 'screens': SCREENS, 'lanterns': LANT}, open(OUT + 'lm_wanda_coll.json', 'w', encoding='utf-8'))
TR = {}
for o in sel: o.data.calc_loop_triangles(); TR[o.name] = len(o.data.loop_triangles)
print('碰撞', len(COLL), '最低', min(v[2] for v in vs), '面数大头', sorted(TR.items(), key=lambda kv: -kv[1])[:8])
